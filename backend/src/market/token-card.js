/**
 * Coin panel beside the swap card (owner 23.12): the coin's price, volume, liquidity, market cap, trades,
 * links and candles. Read-only market data — quotes, routes and fees never read anything from here.
 *
 *  - price, pools, trades, site and X: DexScreener (about 300 calls a minute, no key);
 *  - candles and holders: GeckoTerminal through the shared budget (gt-gate.js);
 *  - a network's own coin (ETH, SOL, BNB…): CoinGecko for price, cap and volume, candles from its wrapped token.
 *
 * Answers are kept in memory; when a source fails, the last good answer is served with stale: true.
 */
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import { LOGO_CHAINS, logoKey } from '../liquidity/token-logos.js';
import { gtGate } from './gt-gate.js';

const DS = 'https://api.dexscreener.com/token-pairs/v1';
const GT = 'https://api.geckoterminal.com/api/v2/networks';
const CG_FREE = 'https://api.coingecko.com/api/v3';
const CG_PRO = 'https://pro-api.coingecko.com/api/v3';
const UA = { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' };
const EVM_ZERO = /^0x(0{40}|e{40})$/i;

const ETH = { chain: 1, address: '0xC02aaA39b223FE8D0A0e5C4F27eAD9083C756Cc2', cg: 'ethereum', sym: 'ETH', name: 'Ethereum' };
/** Swap network → its own coin: where its wrapped token trades and its CoinGecko id. Checked 23.12. */
export const NATIVE_COINS = {
  1: ETH, 10: ETH, 8453: ETH, 42161: ETH, 59144: ETH, 4663: ETH,
  56: { chain: 56, address: '0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c', cg: 'binancecoin', sym: 'BNB', name: 'BNB' },
  137: { chain: 137, address: '0x0d500B1d8E8eF31E21C99d1Db9A6444d3ADf1270', cg: 'polygon-ecosystem-token', sym: 'POL', name: 'Polygon' },
  43114: { chain: 43114, address: '0xB31f66AA3C1e785363F0875A1B74E27b85FD66c7', cg: 'avalanche-2', sym: 'AVAX', name: 'Avalanche' },
  999: { chain: 999, address: '0x5555555555555555555555555555555555555555', cg: 'hyperliquid', sym: 'HYPE', name: 'Hyperliquid' },
  143: { chain: 143, address: '0x3bd359C1119dA7Da1D913D1C4D2B7c461115433A', cg: 'monad', sym: 'MON', name: 'Monad' },
  9745: { chain: 9745, address: '0x6100E367285b01F48D07953803A2d8dCA5D19873', cg: 'plasma', sym: 'XPL', name: 'Plasma' },
  196: { chain: 196, address: '0xe538905cf8410324e03A5A23C1c177a474D59b2b', cg: 'okb', sym: 'OKB', name: 'OKB' },
  728126428: { chain: 728126428, address: 'TNUC9Qb1rRpS5CbWLmNMxXBjyFoydXjWFR', cg: 'tron', sym: 'TRX', name: 'TRON' },
  1151111081099710: { chain: 1151111081099710, address: 'So11111111111111111111111111111111111111112', cg: 'solana', sym: 'SOL', name: 'Solana' },
};

/** Chart ranges: GeckoTerminal candle, how many, how long an answer is fresh, CoinGecko days for the fallback. */
export const CHART_RANGES = {
  h: { tf: 'minute', agg: 1, limit: 60, ttl: 60_000, days: 1, step: 300, span: 3600 },
  d: { tf: 'minute', agg: 15, limit: 96, ttl: 120_000, days: 1, step: 900, span: 86_400 },
  w: { tf: 'hour', agg: 1, limit: 168, ttl: 300_000, days: 7, step: 3600, span: 7 * 86_400 },
  m: { tf: 'hour', agg: 4, limit: 180, ttl: 900_000, days: 30, step: 14_400, span: 30 * 86_400 },
  y: { tf: 'day', agg: 1, limit: 365, ttl: 3_600_000, days: 365, step: 86_400, span: 365 * 86_400 },
};
/** Swap network → CoinGecko platform (backup chart by contract). */
const CG_PLATFORM = { 1: 'ethereum', 56: 'binance-smart-chain', 137: 'polygon-pos', 43114: 'avalanche', 42161: 'arbitrum-one',
  10: 'optimistic-ethereum', 8453: 'base', 59144: 'linea', 999: 'hyperevm', 143: 'monad', 9745: 'plasma', 196: 'x-layer',
  4663: 'robinhood', 728126428: 'tron', 1151111081099710: 'solana' };
/** Swap network → DefiLlama's name (backup chart by contract; no strict limit). Checked 23.12. */
const LLAMA_CHAIN = { 1: 'ethereum', 56: 'bsc', 137: 'polygon', 43114: 'avax', 42161: 'arbitrum', 10: 'optimism', 8453: 'base',
  59144: 'linea', 999: 'hyperliquid', 143: 'monad', 9745: 'plasma', 196: 'xlayer', 4663: 'robinhood', 728126428: 'tron', 1151111081099710: 'solana' };
const LLAMA = 'https://coins.llama.fi/chart';
const CARD_TTL = 45_000;
const INFO_TTL = 24 * 3_600_000;
const STALE_MAX = 6 * 3_600_000;
const MAX_ENTRIES = 600;

const num = (v) => (v == null || v === '' || !Number.isFinite(Number(v)) ? null : Number(v));
const same = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

/** Query → the token to look at, or null. `address=native` is the network's own coin. */
export function resolveCardToken(query) {
  const chain = Number(query?.chain);
  if (!LOGO_CHAINS[chain]) return null;
  const raw = String(query?.address || '').trim();
  const native = NATIVE_COINS[chain];
  if (raw === 'native' || EVM_ZERO.test(raw)) return native ? { ...native, native: true } : null;
  const address = logoKey(raw);
  if (!address) return null;
  /* An EVM address on Solana/TRON (or the other way round) is a mistake, not a token. */
  if (/^0x/.test(address) === (chain === 728126428 || chain === 1151111081099710)) return null;
  return { chain, address, native: false };
}

/** Only plain https links leave the server; the page shows them as they are. */
export function safeLink(raw) {
  try {
    const u = new URL(String(raw || '').trim());
    if (u.protocol === 'http:') u.protocol = 'https:';
    if (u.protocol !== 'https:' || u.username || u.password || !/\.[a-z]{2,}$/i.test(u.hostname)) return '';
    return u.href.slice(0, 300);
  } catch (_) { return ''; }
}
const host = (href) => { try { return new URL(href).hostname.replace(/^www\./, ''); } catch (_) { return ''; } };

/** DexScreener pools of one token → panel fields and the pool its chart is drawn from. */
export function parsePairs(pairs, address) {
  const rows = (Array.isArray(pairs) ? pairs : [])
    .filter((p) => p?.pairAddress && (same(p.baseToken?.address, address) || same(p.quoteToken?.address, address)))
    .map((p) => {
      const base = same(p.baseToken?.address, address);
      const usd = num(p.priceUsd);
      const inQuote = num(p.priceNative);
      return {
        p, base, liq: num(p.liquidity?.usd) || 0, vol: num(p.volume?.h24) || 0,
        price: base ? usd : (usd > 0 && inQuote > 0 ? usd / inQuote : null),
      };
    });
  if (!rows.length) return null;
  const maxLiq = Math.max(...rows.map((r) => r.liq));
  /* The busiest among the deep pools: a huge silent pool draws an empty chart. The token's own pools go first. */
  const deep = rows.filter((r) => r.liq >= maxLiq * 0.1).sort((a, b) => (b.base - a.base) || (b.vol - a.vol) || (b.liq - a.liq));
  const main = deep[0];
  const own = rows.find((r) => r.base && r.p.info) || null;
  const tok = main.base ? main.p.baseToken : main.p.quoteToken;
  const ownCap = rows.filter((r) => r.base).sort((a, b) => b.liq - a.liq)[0] || null;
  const links = { site: '', x: '', tg: '' };
  for (const w of own?.p.info?.websites || []) if (!links.site) links.site = safeLink(w?.url);
  for (const s of own?.p.info?.socials || []) {
    const href = safeLink(s?.url);
    if (!href) continue;
    if (/^(x|twitter)\.com$/.test(host(href))) links.x = links.x || href;
    if (/^(t|telegram)\.me$/.test(host(href))) links.tg = links.tg || href;
  }
  const created = rows.filter((r) => r.base).map((r) => num(r.p.pairCreatedAt)).filter((t) => t > 0);
  return {
    sym: String(tok?.symbol || '').slice(0, 24), name: String(tok?.name || '').slice(0, 60),
    price: main.price, change24h: main.base ? num(main.p.priceChange?.h24) : null,
    volume: rows.reduce((s, r) => s + r.vol, 0), liquidity: rows.reduce((s, r) => s + r.liq, 0),
    cap: num(ownCap?.p.marketCap) || num(ownCap?.p.fdv),
    buys: main.base ? num(main.p.txns?.h24?.buys) : null, sells: main.base ? num(main.p.txns?.h24?.sells) : null,
    since: created.length ? Math.min(...created) : null, links, pool: String(main.p.pairAddress),
  };
}

/** GeckoTerminal candles (newest first) → [time s, open, high, low, close, volume $], oldest first. */
export function parseCandles(json) {
  const list = json?.data?.attributes?.ohlcv_list;
  const seen = new Set();
  return (Array.isArray(list) ? list : [])
    .map((c) => (Array.isArray(c) ? c.map(Number) : []))
    .filter((c) => c.length >= 5 && c.slice(0, 5).every((v) => Number.isFinite(v) && v > 0) && !seen.has(c[0]) && seen.add(c[0]))
    .map((c) => [c[0], c[1], Math.max(c[1], c[2], c[4]), Math.min(c[1], c[3], c[4]), c[4], Number.isFinite(c[5]) ? c[5] : 0])
    .sort((a, b) => a[0] - b[0]);
}

/** DefiLlama points → the same [ms, price] list as CoinGecko's, each on its nearest step. */
export function llamaPoints(json, step) {
  const coin = Object.values(json?.coins || {})[0];
  if (!coin || Number(coin.confidence) < 0.5) return [];
  return (coin.prices || []).map((p) => [Math.round(Number(p?.timestamp) / step) * step * 1000, Number(p?.price)]);
}

/** Price points → candles of `step` seconds; each opens where the previous one closed. */
export function candlesFromPrices(points, { step, span }) {
  const rows = (Array.isArray(points) ? points : []).map((p) => [Number(p?.[0]) / 1000, Number(p?.[1])]).filter((p) => p[0] > 0 && p[1] > 0);
  if (!rows.length) return [];
  const from = rows[rows.length - 1][0] - span;
  const out = [];
  let prev = null;
  for (const [t, v] of rows) {
    if (t < from) { prev = v; continue; }
    const at = Math.floor(t / step) * step;
    const last = out[out.length - 1];
    if (last && last[0] === at) { last[2] = Math.max(last[2], v); last[3] = Math.min(last[3], v); last[4] = v; }
    else { const o = prev ?? v; out.push([at, o, Math.max(o, v), Math.min(o, v), v, 0]); }
    prev = v;
  }
  return out;
}

export function createTokenCards({ get = axios.get, now = Date.now, gate = gtGate, cgKey = () => '' } = {}) {
  const store = new Map(); // key → { at, value }
  const inflight = new Map();
  const put = (key, value) => {
    store.delete(key);
    while (store.size >= MAX_ENTRIES) store.delete(store.keys().next().value);
    store.set(key, { at: now(), value });
    return value;
  };
  /** Fresh → at once; one request per key; a failure falls back to the last good answer. */
  async function cached(key, ttl, load) {
    const hit = store.get(key);
    if (hit && now() - hit.at < ttl) return { value: hit.value, stale: false };
    let p = inflight.get(key);
    if (!p) {
      p = load().then((v) => put(key, v)).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    try { return { value: await p, stale: false }; } catch (e) {
      if (hit && now() - hit.at < STALE_MAX) return { value: hit.value, stale: true };
      throw e;
    }
  }

  const cg = (path, params) => {
    const key = String(cgKey() || '').trim();
    return get(`${key ? CG_PRO : CG_FREE}${path}`, { params, timeout: 6000, headers: key ? { ...UA, 'x-cg-pro-api-key': key } : UA });
  };
  async function gt(path, params, opts) {
    if (gate.cooling() || !(await gate.slot(opts))) throw new Error('chart_busy');
    try { return (await get(`${GT}/${path}`, { params, timeout: 8000, headers: UA })).data; } catch (e) {
      if (e?.response?.status === 429) gate.note429(e);
      throw e;
    }
  }

  const pairs = (t) => cached(`p|${t.chain}|${t.address}`, CARD_TTL, async () => {
    const { data } = await get(`${DS}/${LOGO_CHAINS[t.chain].ds}/${encodeURIComponent(t.address)}`, { timeout: 7000, headers: UA });
    const parsed = parsePairs(data, t.address);
    if (!parsed) throw new Error('not_traded');
    return parsed;
  });
  /** All networks' own coins in one CoinGecko call. */
  const natives = () => cached('natives', 90_000, async () => {
    const ids = [...new Set(Object.values(NATIVE_COINS).map((c) => c.cg))].join(',');
    const { data } = await cg('/coins/markets', { vs_currency: 'usd', ids });
    const out = {};
    for (const x of Array.isArray(data) ? data : []) {
      out[x.id] = { price: num(x.current_price), change24h: num(x.price_change_percentage_24h), volume: num(x.total_volume),
        cap: num(x.market_cap), high: num(x.high_24h), low: num(x.low_24h) };
    }
    if (!Object.keys(out).length) throw new Error('unavailable');
    return out;
  });
  /** Holders and missing links: slow and not vital, so they load in the background for the next refresh. */
  function info(t) {
    const net = LOGO_CHAINS[t.chain].gt;
    const key = `i|${t.chain}|${t.address}`;
    const hit = store.get(key);
    if (!net || (hit && now() - hit.at < INFO_TTL)) return hit?.value || null;
    if (!inflight.has(key)) {
      const p = gt(`${net}/tokens/${encodeURIComponent(t.address)}/info`, {}, { background: true, maxWaitMs: 40_000 }).then((json) => {
        const a = json?.data?.attributes || {};
        const x = String(a.twitter_handle || '');
        put(key, { holders: num(a.holders?.count), site: safeLink((a.websites || [])[0]),
          x: /^\w{1,30}$/.test(x) ? `https://x.com/${x}` : '' });
      }).catch((e) => {
        /* No page for this token: do not ask again for a day; anything else: in five minutes. */
        store.set(key, { at: e?.response?.status === 404 ? now() : now() - INFO_TTL + 300_000, value: hit?.value || {} });
      }).finally(() => inflight.delete(key));
      inflight.set(key, p);
    }
    return hit?.value || null;
  }

  async function card(t) {
    if (t.native) {
      const { value, stale } = await natives();
      const m = value[t.cg];
      if (!m) throw new Error('unavailable');
      return { native: true, sym: t.sym, name: t.name, ...m, stale };
    }
    const { value, stale } = await pairs(t);
    const extra = info(t) || {};
    const { pool, ...rest } = value;
    return { native: false, ...rest, address: t.address, holders: extra.holders ?? null,
      links: { site: rest.links.site || extra.site || '', x: rest.links.x || extra.x || '', tg: rest.links.tg }, stale };
  }

  async function chart(t, range) {
    const r = CHART_RANGES[range];
    const key = `c|${t.chain}|${t.address}|${range}`;
    let backup = false;
    let direct = '';
    const load = async () => {
      let candles = [];
      let error = null;
      const net = LOGO_CHAINS[t.chain].gt;
      if (net) {
        try {
          const path = `${net}/pools/${encodeURIComponent((await pairs(t)).value.pool)}/ohlcv/${r.tf}`;
          const params = { aggregate: r.agg, limit: r.limit, currency: 'usd', token: t.address };
          direct = `${path}?${new URLSearchParams(params)}`;
          candles = parseCandles(await gt(path, params, { burst: true, maxWaitMs: 1200 }));
        } catch (e) { error = e; }
      }
      if (candles.length < 2) {
        /* The DEX source is busy or has no chart. DefiLlama answers first: CoinGecko's free limit is as small. */
        const want = Math.floor(r.span / r.step);
        const coin = t.native ? `coingecko:${t.cg}` : LLAMA_CHAIN[t.chain] ? `${LLAMA_CHAIN[t.chain]}:${t.address}` : '';
        if (coin) try {
          const { data } = await get(`${LLAMA}/${encodeURIComponent(coin)}`, { timeout: 6000, headers: UA,
            params: { start: Math.floor(now() / 1000) - r.span, span: want, period: `${r.step / 60}m`, searchWidth: `${Math.round(r.step / 120)}m` } });
          const alt = candlesFromPrices(llamaPoints(data, r.step), r);
          if (alt.length > 1) { candles = alt; error = null; backup = true; }
        } catch (_) {}
        /* Rarely recorded there (few points) → CoinGecko's prices, by id or by contract. */
        const path = t.native ? `/coins/${t.cg}` : CG_PLATFORM[t.chain] ? `/coins/${CG_PLATFORM[t.chain]}/contract/${encodeURIComponent(t.address)}` : '';
        if (path && candles.length < want * 0.4) try {
          const { data } = await cg(`${path}/market_chart`, { vs_currency: 'usd', days: r.days });
          const alt = candlesFromPrices(data?.prices, r);
          if (alt.length > candles.length && alt.length > 1) { candles = alt; error = null; backup = true; }
        } catch (e) { if (!error) error = candles.length ? null : e; }
      }
      if (error) throw error;
      return candles;
    };
    let hit;
    /* Nobody here has it (a coin of the last hours): the visitor's browser may ask the DEX source itself. */
    try { hit = await cached(key, r.ttl, load); } catch (e) { if (direct) e.direct = direct; throw e; }
    const { value, stale } = hit;
    /* The backup has no volume and coarser prices: ask the DEX again in a minute. */
    if (backup && store.has(key)) store.get(key).at = now() - r.ttl + 60_000;
    return { range, candles: value, stale };
  }
  return { card, chart };
}

export function registerTokenCardRoutes(router, deps = {}) {
  const cards = deps.cards || createTokenCards({ cgKey: () => process.env.COINGECKO_API_KEY || process.env.GROM_COINGECKO_API_KEY || '', ...deps });
  const limiter = rateLimit({ windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false,
    validate: { trustProxy: false }, message: { error: 'rate_limited' } });
  const answer = (load, maxAge) => async (req, res) => {
    const token = resolveCardToken(req.query);
    if (!token) return res.status(400).json({ error: 'bad_token' });
    try {
      const body = await load(token, req);
      if (!body) return res.status(400).json({ error: 'bad_range' });
      return res.set('Cache-Control', `public, max-age=${body.stale ? 5 : maxAge}`).json(body);
    } catch (e) {
      /* 503, not 502: the CDN swaps a 502 for its own page. */
      const gone = e?.message === 'not_traded' || e?.response?.status === 404;
      return res.status(gone ? 404 : 503).set('Cache-Control', gone ? 'public, max-age=60' : 'no-store').json({ error: gone ? 'not_traded' : 'unavailable', ...(!gone && e?.direct ? { direct: e.direct } : {}) });
    }
  };
  router.get('/token-card', limiter, answer((t) => cards.card(t), 20));
  router.get('/token-chart', limiter, answer((t, req) => {
    const range = String(req.query.range || 'w');
    return Object.prototype.hasOwnProperty.call(CHART_RANGES, range) ? cards.chart(t, range) : null;
  }, 30));
  return router;
}
