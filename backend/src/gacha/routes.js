/**
 * /api/gacha — collectible card packs (Collector Crypt house machines).
 *
 * Read: catalog, pack page, live pulls, the wallet's cards.
 * Buy:  the partner prepares the payment, GROM checks it against pinned
 *       addresses and the catalog price, the user signs in their own wallet.
 * GROM never holds funds or keys; every write here only forwards a request
 * the user's wallet already signed (or asks the partner for a new pack).
 */
import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { gachaBase, gachaEnabled, gachaFetch, gachaPins, upstreamError } from './client.js';
import { checkBuybackTx, checkPurchaseTx, decodeLookupTable, isSolAddress, parseTransaction } from './soltx.js';
import { checkEvmBuyback, checkEvmPurchase, checkEvmSignature, isEvmAddress, usdToUnits } from './evm.js';
import { findPack, insertPack, listPacks, markOpened, markPaid, markSold, packSession, rememberPack } from './store.js';
import { logUserActivity } from '../activity/log.js';

const lc = (a) => String(a || '').toLowerCase();
const round2 = (n) => Math.round(Number(n) * 100) / 100;
const BUYBACK_WINDOW_MS = 72 * 3600 * 1000;
const PACK_CODE = /^[a-z0-9_]{2,40}$/;
const RARITIES = ['common', 'uncommon', 'rare', 'epic'];

/* ---------- small cache with in-flight dedupe; serves stale data on upstream errors ---------- */
const cache = new Map();
async function cached(key, ttlMs, fn) {
  const hit = cache.get(key);
  const now = Date.now();
  if (hit && hit.value !== undefined && now - hit.at < ttlMs) return hit.value;
  if (hit && hit.inflight) return hit.inflight;
  const inflight = (async () => {
    try {
      const value = await fn();
      cache.set(key, { value, at: Date.now() });
      return value;
    } catch (e) {
      if (hit && hit.value !== undefined) { cache.set(key, { value: hit.value, at: hit.at }); return hit.value; }
      cache.delete(key);
      throw e;
    }
  })();
  cache.set(key, { ...(hit || {}), inflight });
  return inflight;
}
export function resetGachaCache() { cache.clear(); feedState.value = null; feedState.at = 0; feedState.inflight = null; feedState.wantedAt = 0; }

/* ---------- «Just pulled» feed: answered from memory at once, rebuilt in the background ----------
   Building it costs the catalog plus up to 5 upstream calls (~3 s). Visitors get the last good list
   straight away; when it is older than FEED_FRESH_MS one rebuild starts behind the answer. While someone
   looked at it in the last FEED_WARM_MS a timer keeps it warm, so the next visitor never waits.
   A new pull here marks it stale and starts a rebuild (owner 17.12: «Сделай кэш»). */
export const FEED_FRESH_MS = 20_000;
const FEED_MAX_STALE_MS = 30 * 60_000;
const FEED_WARM_MS = 10 * 60_000;
const FEED_TICK_MS = 30_000;
const feedState = { value: null, at: 0, inflight: null, wantedAt: 0 };
function rebuildFeed(build) {
  if (feedState.inflight) return feedState.inflight;
  feedState.inflight = (async () => {
    try {
      const value = await build();
      feedState.value = value;
      feedState.at = Date.now();
      return value;
    } finally {
      feedState.inflight = null;
    }
  })();
  return feedState.inflight;
}
/** Feed answer: fresh → as is; stale but recent → as is plus one background rebuild; none or too old → wait. */
export async function feedFromCache(build, now = Date.now()) {
  feedState.wantedAt = now;
  const age = now - feedState.at;
  if (feedState.value && age < FEED_FRESH_MS) return feedState.value;
  if (feedState.value && age < FEED_MAX_STALE_MS) {
    rebuildFeed(build).catch((e) => logger.warn({ err: e?.message }, '[gacha] feed refresh failed'));
    return feedState.value;
  }
  try {
    return await rebuildFeed(build);
  } catch (e) {
    if (feedState.value) return feedState.value;
    throw e;
  }
}
/** A pull just happened: forget that machine's winners and the feed's freshness, rebuild in the background. */
export function feedChanged(packCode, build) {
  if (packCode) cache.delete('win:' + packCode);
  if (feedState.at) feedState.at = Math.min(feedState.at, Date.now() - FEED_FRESH_MS);
  if (build && feedState.value) rebuildFeed(build).catch(() => {});
}
let feedTimer = null;
function keepFeedWarm(build) {
  if (feedTimer) return;
  feedTimer = setInterval(() => {
    if (!gachaEnabled() || !feedState.wantedAt || Date.now() - feedState.wantedAt > FEED_WARM_MS) return;
    if (Date.now() - feedState.at < FEED_TICK_MS - 2_000) return;
    rebuildFeed(build).catch(() => {});
  }, FEED_TICK_MS);
  if (feedTimer.unref) feedTimer.unref();
}

function imgUrl(src, w) {
  const s = String(src || '');
  if (!s) return '';
  if (!/^https:\/\//.test(s) && !s.startsWith('/')) return '';
  return `${gachaBase()}/_next/image?url=${encodeURIComponent(s)}&w=${w}&q=75`;
}
/* Card fronts: nft.collectorcrypt.com/front/<cert> redirects to img/1024/cc/<hash> (~300–570 KB), and their
   image optimizer refuses that host. The same file exists at img/256 (~30 KB) and img/512 (~110 KB), so we learn
   <hash> once per card (one redirect lookup, cached) and hand out the small file (owner 01.12: «проверь скорость»). */
const FRONT_RE = /^https:\/\/nft\.collectorcrypt\.com\/front\/([A-Za-z0-9_-]{4,64})$/;
const CC_IMG_RE = /^https:\/\/nft\.collectorcrypt\.com\/img\/(?:128|256|512|1024)\/cc\/([A-Za-z0-9_-]{16,96})$/;
const frontHash = new Map(); // cert → { h: hash | '', at }
const FRONT_MAX = 5000;
const FRONT_MISS_TTL = 10 * 60_000;
export function frontHashFromLocation(loc) {
  const m = CC_IMG_RE.exec(String(loc || '').trim());
  return m ? m[1] : '';
}
export function sizedCardImage(raw, size) {
  const s = String(raw || '');
  let m = CC_IMG_RE.exec(s);
  if (m) return `https://nft.collectorcrypt.com/img/${size}/cc/${m[1]}`;
  m = FRONT_RE.exec(s);
  if (!m) return '';
  const hit = frontHash.get(m[1]);
  return hit && hit.h ? `https://nft.collectorcrypt.com/img/${size}/cc/${hit.h}` : '';
}
async function learnFront(raw) {
  const m = FRONT_RE.exec(String(raw || ''));
  if (!m) return;
  const hit = frontHash.get(m[1]);
  if (hit && (hit.h || Date.now() - hit.at < FRONT_MISS_TTL)) return;
  let h = '';
  try {
    const r = await fetch(raw, { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(2500) });
    h = frontHashFromLocation(r.headers.get('location'));
  } catch (_) { /* keep the original image */ }
  if (frontHash.size >= FRONT_MAX) frontHash.delete(frontHash.keys().next().value);
  frontHash.set(m[1], { h, at: Date.now() });
}
/** Swap card images for the small files where we can; whatever is not known within the budget stays as it was. */
export async function smallCardImages(items, size, budgetMs = 2500) {
  const list = (items || []).filter(Boolean);
  const todo = [...new Set(list.map((x) => x.imageRaw).filter((u) => FRONT_RE.test(String(u || '')) && !sizedCardImage(u, size)))];
  if (todo.length) {
    await Promise.race([pool(todo, 6, learnFront), new Promise((res) => setTimeout(res, budgetMs))]);
  }
  for (const x of list) {
    const small = sizedCardImage(x.imageRaw, size);
    if (small) x.image = small;
  }
  return items;
}
export function resetFrontCache() { frontHash.clear(); }
function rawUrl(src) {
  const s = String(src || '');
  if (/^https:\/\//.test(s)) return s;
  return s.startsWith('/') ? gachaBase() + s : '';
}

function categoryKey(c) {
  const s = lc(c).replace(/[^a-z]/g, '');
  if (s.startsWith('pokemon')) return 'pokemon';
  if (s.startsWith('onepiece')) return 'onepiece';
  if (s.startsWith('sport')) return 'sports';
  if (s.startsWith('watch')) return 'watch';
  return 'other';
}

/* Upstream names are sometimes raw ("WATCH 500", "Dragonball 50", "PSA 10 ONLY 500"). */
export function prettyName(name, code) {
  let n = String(name || code || '').replace(/\s+/g, ' ').trim();
  n = n.replace(/\b([A-Z]{3,})\b/g, (w) => (/^(PSA|CGC|BGS|TCG|EV)$/.test(w) ? w : w[0] + w.slice(1).toLowerCase()));
  n = n.replace(/\bdragonball\b/i, 'Dragon Ball').replace(/\$\s?(\d+)/g, '$1');
  return n;
}

export function normMachine(m) {
  const stock = m.stock && typeof m.stock === 'object'
    ? Object.values(m.stock).reduce((a, v) => a + (Number(v) || 0), 0)
    : null;
  const odds = {};
  for (const r of RARITIES) odds[r] = Number(m.odds?.[r]) || 0;
  const ranges = {};
  for (const r of RARITIES) {
    const t = m.tierRanges?.[r];
    if (t && Number.isFinite(Number(t.start))) ranges[r] = { from: Number(t.start), to: Number(t.end) };
  }
  /* Cut-out pack art floats on the dark shelf; the thumbnail is the fallback. */
  const thumb = m.imageNobg || m.thumbnailUrl || m.image || '';
  return {
    code: m.code,
    name: prettyName(m.name, m.code),
    category: categoryKey(m.menuCategory),
    categoryLabel: String(m.menuCategory || '').trim(),
    order: Number(m.menuOrder) || 999,
    price: Number(m.price),
    contains: Number(m.contains) || 1,
    buyback: Number(m.instantBuyback) || 0,
    ev: round2(m.ev || 0),
    odds,
    ranges,
    stock,
    low: stock != null && Number(m.lowThreshold) > 0 && stock < Number(m.lowThreshold),
    img: imgUrl(thumb, 640),
    imgSmall: imgUrl(thumb, 256),
    imgRaw: rawUrl(thumb),
  };
}

export function machineAllowed(m) {
  /* Public machines only. Adopted machines (with an owner) are public too and are paid to the same
     pinned Collector Crypt address, so every purchase still passes the same checks. */
  return m && m.public === true && !m.isPartner && PACK_CODE.test(String(m.code || ''))
    && Number(m.price) > 0 && Number(m.price) <= 10000;
}

async function catalog() {
  return cached('catalog', 60_000, async () => {
    const [r, st] = await Promise.all([
      gachaFetch('/api/machines'),
      gachaFetch('/api/status').catch(() => null),
    ]);
    const list = Array.isArray(r.body?.machines) ? r.body.machines : (Array.isArray(r.body) ? r.body : null);
    if (!r.ok || !list) throw new Error('catalog_' + r.status);
    const closed = new Set();
    for (const g of st?.body?.gachas || []) if (g && g.isOpen === false) closed.add(g.code);
    const running = !st?.body || String(st.body.machineStatus || 'running') === 'running';
    const packs = list.filter(machineAllowed).map(normMachine)
      .filter((p) => p.stock !== 0)
      .map((p) => ({ ...p, open: running && !closed.has(p.code) }))
      .sort((a, b) => a.order - b.order || a.price - b.price);
    /* Top cards load in the background; whatever is ready after 4 s goes out now, the rest on the next refresh. */
    const tops = new Array(packs.length);
    await Promise.race([
      pool(packs, 6, (p) => topCards(p.code), tops),
      new Promise((res) => setTimeout(res, 4000)),
    ]);
    packs.forEach((p, k) => {
      const t = tops && tops[k] && tops[k][0];
      p.topHit = t ? t.value : null;
      p.topHitImage = t ? t.thumb : null;
      p.topHitImageRaw = t ? t.imageRaw : null;
    });
    const byCode = Object.fromEntries(packs.map((p) => [p.code, p]));
    return { packs, byCode, at: new Date().toISOString() };
  });
}

const vaultWarnAt = {};
async function networks() {
  const pins = gachaPins();
  return cached('networks', 60_000, async () => {
    const out = [{ id: 'solana', key: 'solana', name: pins.network === 'devnet' ? 'Solana Devnet' : 'Solana', token: 'USDC', ready: true, gasless: true, explorer: 'https://solscan.io' }];
    let live = null;
    try { live = await gachaFetch('/api/evm/chains'); } catch (_) { live = null; }
    const chains = live?.body?.chains || [];
    for (const [cid, pin] of Object.entries(pins.evm)) {
      const c = chains.find((x) => Number(x.chainId) === Number(cid));
      const vaultOk = !!c && lc(c.paymentContract) === lc(pin.vault) && lc(c.vaultContract || c.paymentContract) === lc(pin.vault);
      const tokenOk = !!c && (c.tokens || []).some((t) => lc(t.address) === lc(pin.token));
      if (c && !vaultOk && Date.now() - (vaultWarnAt[cid] || 0) > 3600_000) {
        vaultWarnAt[cid] = Date.now();
        logger.warn({ chainId: cid, vault: c.paymentContract }, '[gacha] partner vault differs from pinned — purchases on this network are off');
      }
      const ready = !!c && c.ready === true && !c.paused && !live?.body?.allPaused
        && !(c.scopesPaused || {}).generatePack && vaultOk && tokenOk;
      out.push({ id: Number(cid), key: pin.key, name: pin.name, token: pin.symbol, ready, gasless: !!c?.gasSponsored, explorer: pin.explorer });
    }
    /* Base, Arbitrum, Robinhood Chain, then Solana. */
    const order = ['base', 'base-sepolia', 'arbitrum', 'robinhood', 'solana'];
    return out.sort((x, y) => order.indexOf(x.key) - order.indexOf(y.key));
  });
}

function cardImage(nft) {
  const c = nft?.content || {};
  return String(c.links?.image || (Array.isArray(c.files) && c.files[0]?.uri) || nft?.image || c.metadata?.image || '');
}

function normWinner(w, pack) {
  const nft = w.nft || {};
  const tierN = Number(w.prize_tier);
  const raw = cardImage(nft);
  return {
    name: String(nft.content?.metadata?.name || nft.name || '').trim().slice(0, 120),
    image: sizedCardImage(raw, 256) || imgUrl(raw, 256) || raw,
    imageRaw: raw,
    rarity: RARITIES[4 - tierN] || 'common',
    value: round2(w.insuredValue || 0),
    at: w.timestamp || null,
    pack: pack?.code || null,
    packName: pack?.name || null,
  };
}

/** The machine's most valuable cards right now (the chase list), cached 10 min. */
async function topCards(code) {
  return cached('top:' + code, 10 * 60_000, async () => {
    const r = await gachaFetch('/api/getNfts?code=' + encodeURIComponent(code) + '&limit=12');
    if (!r.ok || !Array.isArray(r.body?.nfts)) throw new Error('top_' + r.status);
    return r.body.nfts.map((x) => {
      const a = {};
      for (const t of x.attributes || []) if (t && t.trait_type) a[t.trait_type] = t.value;
      const raw = String(x.image || '');
      const grade = [a['Grading Company'], a['The Grade']].filter(Boolean).join(' ').trim();
      return {
        name: String(x.description || x.name || '').trim().slice(0, 140),
        image: sizedCardImage(raw, 512) || imgUrl(raw, 640) || raw,
        thumb: sizedCardImage(raw, 256) || imgUrl(raw, 256) || raw,
        imageRaw: raw,
        value: round2(x.insured_value || a['Insured Value'] || 0),
        rarity: RARITIES.includes(lc(x.rarity)) ? lc(x.rarity) : 'common',
        grade: grade.slice(0, 40),
      };
    }).filter((c) => c.value > 0).sort((a, b) => b.value - a.value);
  });
}

/** Run fn over items with at most `n` requests in flight. */
async function pool(items, n, fn, into) {
  const out = into || new Array(items.length);
  let i = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => {
    while (i < items.length) { const k = i++; try { out[k] = await fn(items[k]); } catch (_) { out[k] = null; } }
  }));
  return out;
}

async function winners(code) {
  return cached('win:' + code, 45_000, async () => {
    const r = await gachaFetch('/api/getRecentWinners?packType=' + encodeURIComponent(code));
    if (!r.ok) throw new Error('winners_' + r.status);
    return Array.isArray(r.body?.data) ? r.body.data : [];
  });
}

/* ---------- Solana RPC (address lookup tables in sell-back transactions) ---------- */
function solRpcUrl() {
  if (gachaPins().network === 'devnet') return 'https://api.devnet.solana.com';
  return String(config.solanaRpcUrl || process.env.SOLANA_RPC_URL || 'https://api.mainnet-beta.solana.com');
}
async function lookupTablesFor(txB64) {
  const tx = parseTransaction(txB64);
  if (!tx.lookups.length) return {};
  const keys = tx.lookups.map((l) => l.key);
  const out = {};
  await Promise.all(keys.map((k) => cached('alt:' + k, 10 * 60_000, async () => {
    const res = await fetch(solRpcUrl(), {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getAccountInfo', params: [k, { encoding: 'base64' }] }),
      signal: AbortSignal.timeout(10_000),
    });
    const j = await res.json();
    const data = j?.result?.value?.data?.[0];
    if (!data) throw new Error('alt_missing');
    return decodeLookupTable(data);
  }).then((addrs) => { out[k] = addrs; })));
  return out;
}

const asyncRoute = (fn) => (req, res) => {
  Promise.resolve(fn(req, res)).catch((e) => {
    if (e instanceof z.ZodError) return res.status(400).json({ error: 'bad_request' });
    logger.warn({ err: e.message, path: req.path }, '[gacha] request failed');
    if (!res.headersSent) res.status(502).json({ error: 'unavailable' });
  });
};

const buyLimiter = rateLimit({ windowMs: 60_000, max: 12, standardHeaders: true, legacyHeaders: false, message: { error: 'rate_limited' }, validate: { trustProxy: false, xForwardedForHeader: false } });
const stepLimiter = rateLimit({ windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false, message: { error: 'rate_limited' }, validate: { trustProxy: false, xForwardedForHeader: false } });

const memoSchema = z.string().trim().min(6).max(80).regex(/^[A-Za-z0-9_-]+$/);
const b64Schema = z.string().trim().min(100).max(4000).regex(/^[A-Za-z0-9+/=]+$/);

/* Admin «Продукты» / «Лента» (owner 06.12: «нет Gacha»): paid packs, opened cards and buybacks in the activity log.
 * Never throws; the tx hash (when known) dedupes repeats. */
function logPack(s, action, { memo, txHash = null, usd = null, extra = {} } = {}) {
  if (!s?.wallet) return;
  logUserActivity({
    wallet: s.wallet,
    product: 'gacha',
    action,
    detail: { memo, pack: s.packType || null, chain: s.chain || null, chainId: s.chainId || null, usd: usd ?? undefined, ...extra },
    txHash,
    amount: usd,
    asset: 'USD',
    status: 'done',
  }).catch(() => {});
}

async function packFor(memo) {
  const s = packSession(memo);
  if (s) return s;
  const row = await findPack(memo);
  if (!row) return null;
  return {
    chain: row.chain, chainId: row.chain_id, wallet: row.wallet, packType: row.pack_type, price: Number(row.price_usd),
    typedData: row.meta?.typedData || null, nftAddress: row.nft_address, tokenId: row.evm_token_id,
    openedAt: row.opened_at ? new Date(row.opened_at).getTime() : null, status: row.status,
  };
}

function cardFromOpen(b, pack, chain) {
  const rarity = lc(b.rarity || b.rarity_label || '') || (RARITIES[4 - Number(b.prize_tier)] || 'common');
  const nft = b.nftWon || {};
  const value = round2(b.insuredValue ?? b.insured_value ?? 0);
  const buyback = b.buyback_amount != null ? round2(b.buyback_amount) : round2(value * (Number(pack?.buyback) || 0) / 100);
  const raw = cardImage(nft);
  return {
    rarity: RARITIES.includes(rarity) ? rarity : 'common',
    name: String(b.card_name || nft.content?.metadata?.name || nft.name || '').trim().slice(0, 160),
    image: sizedCardImage(raw, 512) || imgUrl(raw, 640) || raw,
    imageRaw: raw,
    value,
    buyback,
    nftAddress: chain === 'solana' ? (b.nft_address || null) : null,
    tokenId: b.evm_token_id != null ? String(b.evm_token_id) : null,
    contract: b.evm_contract_address || null,
    tx: b.transactionSignature || null,
    vrf: b.vrfProof || null,
  };
}

async function buildFeed() {
  const cat = await catalog();
  /* One pack per category first, then the next ones in menu order (5 upstream calls at most). */
  const seen = new Set();
  const picks = cat.packs.filter((p) => (seen.has(p.category) ? false : seen.add(p.category))).slice(0, 5);
  for (const p of cat.packs) { if (picks.length >= 5) break; if (!picks.includes(p)) picks.push(p); }
  const lists = await Promise.all(picks.map((p) => winners(p.code).then((ws) => ws.map((w) => normWinner(w, p))).catch(() => [])));
  const items = lists.flat().filter((w) => w.name).sort((a, b) => String(b.at).localeCompare(String(a.at))).slice(0, 14);
  await smallCardImages(items, 256);
  return items;
}

export function createGachaRouter() {
  const r = express.Router();

  r.use((req, res, next) => {
    if (!gachaEnabled()) return res.status(503).json({ error: 'disabled' });
    next();
  });

  r.get('/catalog', asyncRoute(async (_req, res) => {
    const [cat, nets] = await Promise.all([catalog(), networks()]);
    res.set('Cache-Control', 'public, max-age=30');
    res.json({ network: gachaPins().network, packs: cat.packs, networks: nets, at: cat.at, buybackHours: 72 });
  }));

  r.get('/pack/:code', asyncRoute(async (req, res) => {
    const code = String(req.params.code || '');
    if (!PACK_CODE.test(code)) return res.status(400).json({ error: 'bad_request' });
    const cat = await catalog();
    const pack = cat.byCode[code];
    if (!pack) return res.status(404).json({ error: 'unknown_pack' });
    const [wins, top] = await Promise.all([
      winners(code).then((ws) => smallCardImages(ws.map((w) => normWinner(w, pack)), 256)).catch(() => []),
      topCards(code).catch(() => []),
    ]);
    res.set('Cache-Control', 'public, max-age=20');
    res.json({ pack, winners: wins, top });
  }));

  r.get('/feed', asyncRoute(async (_req, res) => {
    const items = await feedFromCache(buildFeed);
    keepFeedWarm(buildFeed);
    res.set('Cache-Control', 'public, max-age=20');
    res.json({ items });
  }));

  r.get('/mine', stepLimiter, asyncRoute(async (req, res) => {
    const wallet = String(req.query.wallet || '').trim();
    if (!isEvmAddress(wallet) && !isSolAddress(wallet)) return res.status(400).json({ error: 'bad_wallet' });
    const rows = await listPacks(wallet);
    const now = Date.now();
    res.set('Cache-Control', 'no-store');
    const items = rows.map((x) => {
        const openedAt = x.opened_at ? new Date(x.opened_at).getTime() : null;
        const until = openedAt ? openedAt + BUYBACK_WINDOW_MS : null;
        return {
          memo: x.memo, chain: x.chain, chainId: x.chain_id, pack: x.pack_type, packName: x.pack_name, price: Number(x.price_usd),
          status: x.status, rarity: x.rarity, name: x.card_name,
          image: x.card_image ? (imgUrl(x.card_image, 256) || x.card_image) : null, imageRaw: x.card_image || null,
          value: x.insured_value != null ? Number(x.insured_value) : null,
          buyback: x.buyback_usd != null ? Number(x.buyback_usd) : null,
          nftAddress: x.nft_address, tokenId: x.evm_token_id,
          createdAt: x.created_at, openedAt: x.opened_at, soldAt: x.sold_at,
          buybackUntil: until && until > now && x.status === 'opened' ? new Date(until).toISOString() : null,
        };
      });
    await smallCardImages(items, 256, 1500);
    res.json({ items });
  }));

  /* ======================= EVM (Base, Arbitrum, Robinhood Chain) ======================= */
  r.post('/evm/generate', buyLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ wallet: z.string(), packType: z.string().regex(PACK_CODE), chainId: z.number().int() }).parse(req.body || {});
    if (!isEvmAddress(body.wallet)) return res.status(400).json({ error: 'bad_wallet' });
    const pins = gachaPins();
    const pin = pins.evm[body.chainId];
    if (!pin) return res.status(400).json({ error: 'unsupported_network' });
    const [cat, nets] = await Promise.all([catalog(), networks()]);
    const pack = cat.byCode[body.packType];
    if (!pack) return res.status(404).json({ error: 'unknown_pack' });
    if (!pack.open) return res.status(503).json({ error: 'paused' });
    const net = nets.find((n) => n.id === body.chainId);
    if (!net || !net.ready) return res.status(503).json({ error: 'network_paused' });
    const up = await gachaFetch('/api/evm/generatePack', { method: 'POST', body: { playerAddress: body.wallet, packType: body.packType, chainId: body.chainId, token: pin.symbol.toLowerCase() } });
    if (!up.ok || !up.body?.memo) return res.status(up.status === 429 ? 429 : 502).json(upstreamError(up));
    const chk = checkEvmPurchase({ gen: up.body, player: body.wallet, chainId: body.chainId, priceUsd: pack.price, pins });
    if (!chk.ok) {
      logger.warn({ reason: chk.reason, chainId: body.chainId, pack: body.packType }, '[gacha] EVM payment check failed');
      return res.status(502).json({ error: 'check_failed', reason: chk.reason });
    }
    const memo = String(up.body.memo);
    rememberPack(memo, { chain: pin.key, chainId: body.chainId, wallet: body.wallet, packType: pack.code, price: pack.price, typedData: chk.typedData });
    await insertPack({ memo, wallet: body.wallet, chain: pin.key, chainId: body.chainId, network: pins.network, packType: pack.code, packName: pack.name, priceUsd: pack.price, meta: { typedData: chk.typedData } });
    res.json({ memo, typedData: chk.typedData, price: pack.price, chainId: body.chainId, payTo: pin.vault, token: pin.symbol, gasless: !!net.gasless });
  }));

  r.post('/evm/pay', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema, signature: z.string().regex(/^0x[0-9a-fA-F]{130}$/) }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s || !s.typedData) return res.status(404).json({ error: 'unknown_pack' });
    const sig = checkEvmSignature({ typedData: s.typedData, signature: body.signature, player: s.wallet });
    if (!sig.ok) return res.status(400).json({ error: 'bad_signature' });
    const m = s.typedData.message;
    const up = await gachaFetch('/api/evm/pay', { method: 'POST', timeoutMs: 45_000, body: { memo: body.memo, signature: body.signature, validAfter: m.validAfter, validBefore: m.validBefore } });
    if (up.status === 202) return res.status(202).json({ pending: true });
    if (up.status === 409) return res.json({ ok: true, alreadyUsed: true });
    if (!up.ok) return res.status(up.status === 400 ? 400 : 502).json(upstreamError(up));
    await markPaid(body.memo, up.body?.txHash || null);
    if (!up.body?.alreadyPaid) logPack(s, 'pack_paid', { memo: body.memo, txHash: up.body?.txHash || null, usd: s.price });
    res.json({ ok: true, txHash: up.body?.txHash || null, alreadyPaid: !!up.body?.alreadyPaid });
  }));

  r.post('/evm/open', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s) return res.status(404).json({ error: 'unknown_pack' });
    const up = await gachaFetch('/api/evm/openPack', { method: 'POST', timeoutMs: 30_000, body: { memo: body.memo } });
    const code = String(up.body?.code || '').toUpperCase();
    if (up.status === 202 && code !== 'MINTING') return res.status(202).json({ waiting: true, code });
    if (up.status === 404) return res.status(202).json({ waiting: true });
    if (!up.ok && up.status !== 202) return res.status(502).json(upstreamError(up));
    const cat = await catalog().catch(() => ({ byCode: {} }));
    const card = cardFromOpen(up.body || {}, cat.byCode[s.packType], 'evm');
    await smallCardImages([card], 512, 1500);
    if (card.tokenId) {
      await markOpened(body.memo, card);
      if (!s.openedAt) feedChanged(s.packType, buildFeed);
      if (!s.openedAt) logPack(s, 'pack_opened', { memo: body.memo, usd: card.value ?? null, extra: { rarity: card.rarity || null, card: card.name || null } });
      rememberPack(body.memo, { ...s, tokenId: card.tokenId, openedAt: Date.now() });
    }
    res.json({ card, minting: code === 'MINTING' && !card.tokenId, retryAfterMs: Number(up.body?.retryAfterMs) || 800 });
  }));

  r.post('/evm/buyback', buyLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s || !s.tokenId || !s.chainId) return res.status(404).json({ error: 'unknown_card' });
    const pins = gachaPins();
    const up = await gachaFetch('/api/evm/buyback', { method: 'POST', body: { playerAddress: s.wallet, evmTokenId: String(s.tokenId), chainId: Number(s.chainId) } });
    if (!up.ok) return res.status(up.status === 404 || up.status === 409 ? 409 : 502).json(upstreamError(up));
    const chk = checkEvmBuyback({ quote: up.body, player: s.wallet, chainId: s.chainId, tokenId: s.tokenId, pins });
    if (!chk.ok) {
      logger.warn({ reason: chk.reason }, '[gacha] EVM buyback check failed');
      return res.status(502).json({ error: 'check_failed', reason: chk.reason });
    }
    res.json({ tx: chk.tx, refundUsd: chk.refundUsd, deadline: chk.deadline });
  }));

  r.post('/evm/buyback/settle', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema, txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/) }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s) return res.status(404).json({ error: 'unknown_card' });
    const up = await gachaFetch('/api/evm/buyback/settle', { method: 'POST', timeoutMs: 30_000, body: { txHash: body.txHash } });
    if (up.ok) {
      await markSold(body.memo, body.txHash);
      logPack(s, 'buyback', { memo: body.memo, txHash: body.txHash });
    }
    res.status(up.ok ? 200 : 202).json({ ok: up.ok, pending: !up.ok });
  }));

  /* ======================= Solana ======================= */
  r.post('/sol/generate', buyLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ wallet: z.string(), packType: z.string().regex(PACK_CODE) }).parse(req.body || {});
    if (!isSolAddress(body.wallet)) return res.status(400).json({ error: 'bad_wallet' });
    const pins = gachaPins();
    const cat = await catalog();
    const pack = cat.byCode[body.packType];
    if (!pack) return res.status(404).json({ error: 'unknown_pack' });
    if (!pack.open) return res.status(503).json({ error: 'paused' });
    const up = await gachaFetch('/api/generatePack', { method: 'POST', body: { playerAddress: body.wallet, packType: body.packType, token: 'USDC' } });
    if (!up.ok || !up.body?.transaction || !up.body?.memo) return res.status(up.status === 429 ? 429 : 502).json(upstreamError(up));
    const memo = String(up.body.memo);
    const priceUnits = usdToUnits(pack.price, pins.solana.usdcDecimals).toString();
    const chk = checkPurchaseTx({ tx: up.body.transaction, player: body.wallet, memo, priceUnits, pins });
    if (!chk.ok) {
      logger.warn({ reason: chk.reason, pack: body.packType }, '[gacha] Solana payment check failed');
      return res.status(502).json({ error: 'check_failed', reason: chk.reason });
    }
    rememberPack(memo, { chain: 'solana', wallet: body.wallet, packType: pack.code, price: pack.price, priceUnits });
    await insertPack({ memo, wallet: body.wallet, chain: 'solana', network: pins.network, packType: pack.code, packName: pack.name, priceUsd: pack.price });
    res.json({ memo, transaction: up.body.transaction, price: pack.price, payTo: chk.payTo });
  }));

  r.post('/sol/submit', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema, signedTransaction: b64Schema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s || s.chain !== 'solana') return res.status(404).json({ error: 'unknown_pack' });
    const pins = gachaPins();
    const priceUnits = usdToUnits(s.price, pins.solana.usdcDecimals).toString();
    const chk = checkPurchaseTx({ tx: body.signedTransaction, player: s.wallet, memo: body.memo, priceUnits, pins, requirePlayerSig: true });
    if (!chk.ok) return res.status(400).json({ error: 'check_failed', reason: chk.reason });
    const up = await gachaFetch('/api/submitTransaction', { method: 'POST', timeoutMs: 60_000, body: { signedTransaction: body.signedTransaction } });
    if (!up.ok || !up.body?.success) return res.status(up.status === 400 ? 400 : 502).json({ ...upstreamError(up), code: up.body?.code || null });
    await markPaid(body.memo, up.body.signature || null);
    logPack(s, 'pack_paid', { memo: body.memo, txHash: up.body.signature || null, usd: s.price });
    res.json({ ok: true, signature: up.body.signature || null, confirmation: up.body.confirmationStatus || null });
  }));

  r.post('/sol/open', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s) return res.status(404).json({ error: 'unknown_pack' });
    const up = await gachaFetch('/api/openPack', { method: 'POST', timeoutMs: 30_000, body: { memo: body.memo } });
    if (up.status === 404 || String(up.body?.code || '') === 'WAITING_FOR_WEBHOOK') return res.status(202).json({ waiting: true });
    if (!up.ok || !up.body?.success) return res.status(502).json(upstreamError(up));
    const cat = await catalog().catch(() => ({ byCode: {} }));
    const card = cardFromOpen(up.body, cat.byCode[s.packType], 'solana');
    await smallCardImages([card], 512, 1500);
    await markOpened(body.memo, card);
    if (!s.openedAt) feedChanged(s.packType, buildFeed);
    if (!s.openedAt) logPack(s, 'pack_opened', { memo: body.memo, usd: card.value ?? null, extra: { rarity: card.rarity || null, card: card.name || null } });
    rememberPack(body.memo, { ...s, nftAddress: card.nftAddress, openedAt: Date.now() });
    res.json({ card });
  }));

  r.post('/sol/buyback', buyLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s || s.chain !== 'solana' || !s.nftAddress) return res.status(404).json({ error: 'unknown_card' });
    const pins = gachaPins();
    const up = await gachaFetch('/api/buyback', { method: 'POST', body: { playerAddress: s.wallet, nftAddress: s.nftAddress } });
    const txB64 = up.body?.serializedTransaction;
    if (!up.ok || !txB64) return res.status(up.status === 404 ? 409 : 502).json(upstreamError(up));
    let tables = {};
    try { tables = await lookupTablesFor(txB64); } catch (_) { return res.status(502).json({ error: 'check_failed', reason: 'alt_unresolved' }); }
    const chk = checkBuybackTx({ tx: txB64, player: s.wallet, nftAddress: s.nftAddress, refundUnits: up.body.refundAmount, pins, tables });
    if (!chk.ok) {
      logger.warn({ reason: chk.reason, program: chk.program }, '[gacha] Solana buyback check failed');
      return res.status(502).json({ error: 'check_failed', reason: chk.reason });
    }
    rememberPack(body.memo, { ...s, buyback: { refundUnits: String(up.body.refundAmount) } });
    res.json({ transaction: txB64, refundUsd: Number(up.body.refundAmount) / 1e6 });
  }));

  r.post('/sol/buyback/submit', stepLimiter, asyncRoute(async (req, res) => {
    const body = z.object({ memo: memoSchema, signedTransaction: b64Schema }).parse(req.body || {});
    const s = await packFor(body.memo);
    if (!s || s.chain !== 'solana' || !s.nftAddress || !s.buyback) return res.status(404).json({ error: 'unknown_card' });
    let tables = {};
    try { tables = await lookupTablesFor(body.signedTransaction); } catch (_) { return res.status(400).json({ error: 'check_failed', reason: 'alt_unresolved' }); }
    const chk = checkBuybackTx({ tx: body.signedTransaction, player: s.wallet, nftAddress: s.nftAddress, refundUnits: s.buyback.refundUnits, pins: gachaPins(), tables, requirePlayerSig: true });
    if (!chk.ok) return res.status(400).json({ error: 'check_failed', reason: chk.reason });
    const up = await gachaFetch('/api/submitTransaction', { method: 'POST', timeoutMs: 60_000, body: { signedTransaction: body.signedTransaction } });
    if (!up.ok || !up.body?.success) return res.status(up.status === 400 ? 400 : 502).json({ ...upstreamError(up), code: up.body?.code || null });
    await markSold(body.memo, up.body.signature || null);
    logPack(s, 'buyback', { memo: body.memo, txHash: up.body.signature || null, usd: Number(s.buyback?.refundUnits) / 1e6 || null });
    res.json({ ok: true, signature: up.body.signature || null });
  }));

  return r;
}

export default createGachaRouter;
