import express from 'express';
import { registerPredictionEventRoutes } from './predict-event.js';
import { PM_POSITIONS_URL, normalizeV2Positions } from './pm-positions.js';
import { createFeaturedPredictionLoader } from './predict-featured.js';
import rateLimit from 'express-rate-limit';
import axios from 'axios';
import fs from 'fs';
import config from '../config/index.js';
import { isCurrentPmEnd } from './predict-freshness.js';
import { registerXstocksChartRoute } from './xstocks-chart.js';
import { registerTokenCardRoutes } from './token-card.js';
import { registerXstocksReferenceRoute } from './xstocks-reference.js';
import { createXstocksCatalogLoader, fetchXstocksCatalogPages } from './xstocks-catalog-fetch.js';
import { fetchAxelarGmpStatus } from './axelar-gmp.js';
import { registerPredictImage } from './predict-image.js';
import { createStocksUniverse, createStockLiquidity, createStockQuotes, registerStocksRoutes, LIFI_STOCK_CHAIN_IDS, pickStockLifiTokens } from './stocks-universe.js';
import { currentXstockMultiplier } from './xstocks-reference.js';
import { bgJob } from '../utils/loop-watch.js';
import { predictRefreshStart } from '../utils/heavy-gate.js';
import { everyHalfHourAt } from '../utils/half-hour.js';
import { parsePmEvents, pmCardsPage, workerTask } from './pm-events-parse.js';
import { PM_EVENTS_URL, PM_UA, fetchPmEventsPageWith, pmSeenKeys } from './pm-events-fetch.js';
import { pmLocale, PREDICT_MAX_EVENTS, normalizePolymarket, normalizePolymarketSliced, localizePredictCard, predictTextsOnly } from './predict-normalize.js';

const CG_IDS = {
  BTC: 'bitcoin', ETH: 'ethereum', SOL: 'solana', BNB: 'binancecoin', XRP: 'ripple',
  ADA: 'cardano', DOGE: 'dogecoin', AVAX: 'avalanche-2', LINK: 'chainlink',
TRX: 'tron', DOT: 'polkadot', ATOM: 'cosmos',
  NEAR: 'near', LTC: 'litecoin', BCH: 'bitcoin-cash', SUI: 'sui',
  PEPE: 'pepe', SHIB: 'shiba-inu', APT: 'aptos', UNI: 'uniswap',
  ETC: 'ethereum-classic', ICP: 'internet-computer', ARB: 'arbitrum', OP: 'optimism',
  SUN: 'sun-token',
};

/* Owner 11.12: «≈ $» under «You pay» showed $184 for 0.05 ETH (ETH ≈ $1 440). After a restart CoinGecko did not
 * answer in time and the hard-coded prices below (ETH 3 684, BTC 104 218…) were served and cached as live. A price
 * nobody quoted is never sent: crypto stays empty until a source answers, and the page shows no number instead. */
const QUOTE_EQUITIES = ['AAPL', 'TSLA', 'MSFT', 'NVDA'];

/** Copies a real share price from the stocks catalogue rows ({ sym, price }) for each ticker in `want`. */
export function fillEquitiesFromStocks(equities, items, want) {
  if (!Array.isArray(items) || !want || !want.length) return equities;
  const need = new Set(want);
  for (const it of items) {
    const tk = String(it?.sym || '').toUpperCase();
    const px = Number(it?.price);
    if (need.has(tk) && Number.isFinite(px) && px > 0) equities[tk] = px;
  }
  return equities;
}

function fallbackQuotes() {
  return {
    cryptoChange24h: {},
    crypto: {},
    /* No price is written in here: fx and equities stay empty until a source answers. */
    fx: {},
    equities: {},
  };
}

/** Coins of CG_IDS that Hyperliquid's allMids lists under the same name and unit (PEPE/SHIB are per 1 000 there). */
const HL_MID_SAME_UNIT = ['BTC', 'ETH', 'SOL', 'BNB', 'XRP', 'ADA', 'DOGE', 'AVAX', 'LINK', 'TRX', 'DOT', 'ATOM',
  'NEAR', 'LTC', 'BCH', 'SUI', 'APT', 'UNI', 'ETC', 'ICP', 'ARB', 'OP'];

/** Second source when CoinGecko does not price a coin: fills only the coins still missing. */
export function fillCryptoFromMids(crypto, mids) {
  if (!crypto || !mids || typeof mids !== 'object') return 0;
  let n = 0;
  for (const sym of HL_MID_SAME_UNIT) {
    if (Number(crypto[sym]) > 0) continue;
    const px = Number(mids[sym]);
    if (Number.isFinite(px) && px > 0) { crypto[sym] = px; n += 1; }
  }
  return n;
}

/** Quotes used to await CoinGecko + FX + Stooq serially (~5–15s). Cache + parallel. */
let _quotesCache = { ts: 0, data: null };
let _quotesRefreshPromise = null;
const QUOTES_TTL_MS = 30_000;
const QUOTES_STALE_MS = 10 * 60_000;

// ---- Polymarket prediction-markets proxy (public, cached) ----
/** Per-locale browse catalogs (Polymarket `locale=`). */
const _predictCacheByLocale = new Map(); // locale → { ts, data, meta, refreshing }
const _predictSearchCache = new Map(); // key → { ts, payload }
const PREDICT_TTL = 90_000; // fresh window — keep odds close to Polymarket
const PREDICT_STALE_TTL = 20 * 60_000; // serve stale while revalidating
const PREDICT_SEARCH_TTL = 30_000;
/** Browse catalog — quick volume pages first, then expand via tags. */
const PREDICT_PAGE = 100;
const PREDICT_VOLUME_PAGES_QUICK = 6; // ~600 events, cold path ~1–2s
const PREDICT_VOLUME_PAGES_FULL = 10;
const PREDICT_TAG_PAGES = 3;
const PREDICT_VOLUME_PAGES_LIGHT = 2;
const PREDICT_FULL_EVERY_MS = 10 * 60_000;
const PREDICT_FETCH_CONCURRENCY = 6;
const PREDICT_TAG_SLUGS = [
  // Sports leagues first so «Спорт» fills quickly
  'mlb', 'nba', 'nfl', 'soccer', 'tennis', 'ufc', 'hockey', 'cricket', 'baseball', 'basketball',
  'politics', 'crypto', 'esports', 'finance', 'pop-culture', 'tech', 'ai',
];
const PREDICT_DEFAULT_LIMIT = 60;
const PREDICT_MAX_LIMIT = 120;

const axelarStatusLimiter = rateLimit({
  windowMs: 60_000, max: 60,
  standardHeaders: true, legacyHeaders: false,
  validate: { trustProxy: false },
  message: { error: 'rate_limited' },
});

// ---- Backed xStocks catalog proxy (public, cached) — browser can't call api.backed.fi (no CORS) ----
let _xstocksCache = { ts: 0, data: null };
let _xstocksSourceAt = 0; // last successful load from the catalog source (metrics refresh does not count)
let _xstocksEnrichPromise = null;
const XSTOCKS_TTL = 5 * 60_000;
const XSTOCKS_DISK = '/tmp/grom-xstocks-cache.json';
const GWX_NET = {
  Ethereum: 1, Arbitrum: 42161, Optimism: 10, BinanceSmartChain: 56,
  Base: 8453, Polygon: 137, Avalanche: 43114, Mantle: 5000,
};

function loadXstocksDiskCache() {
  try {
    if (!fs.existsSync(XSTOCKS_DISK)) return;
    const raw = JSON.parse(fs.readFileSync(XSTOCKS_DISK, 'utf8'));
    const items = Array.isArray(raw?.items) ? raw.items : null;
    const ts = Number(raw?.ts) || 0;
    if (items?.length >= 40) {
      _xstocksCache = { ts: ts || Date.now(), data: items };
      _xstocksSourceAt = Number(raw?.sourceAt) || ts || 0;
    }
  } catch (_) {}
}
let _xstocksDiskAt = 0;
function saveXstocksDiskCache(items) {
  /* 07.12: the disk copy only serves a cold start after a restart; turning ~1 500 items into JSON and writing them
     on every 5-min refresh held the 1-vCPU server. At most every 30 min now. */
  if (Date.now() - _xstocksDiskAt < 30 * 60_000) return;
  _xstocksDiskAt = Date.now();
  try {
    fs.writeFileSync(XSTOCKS_DISK, JSON.stringify({ ts: Date.now(), sourceAt: _xstocksSourceAt || Date.now(), items }), 'utf8');
  } catch (_) {}
}
loadXstocksDiskCache();

const xstocksCatalog = createXstocksCatalogLoader({
  readCache: () => _xstocksCache.data,
  fetchCatalog: fetchBackedXstocksCatalog,
  writeCache: (items) => {
    _xstocksCache = { ts: Date.now(), data: items };
    _xstocksSourceAt = Date.now();
    saveXstocksDiskCache(items);
  },
});

function xstocksUpdatedAt() {
  return _xstocksSourceAt > 0 ? new Date(_xstocksSourceAt).toISOString() : null;
}

function xstocksMetricsMostlyBlank(items) {
  const sample = (items || []).slice(0, 50);
  if (!sample.length) return true;
  let blank = 0;
  for (const it of sample) {
    if (!it?.vol24 || it.vol24 === '—' || !it?.mc || it.mc === '—') blank += 1;
  }
  return blank >= Math.ceil(sample.length * 0.6);
}

function scheduleXstocksEnrich(items) {
  if (!items?.length || _xstocksEnrichPromise) return;
  const snap = items;
  _xstocksEnrichPromise = (async () => {
    try {
      const copy = snap.map((it) => ({ ...it, addrs: { ...(it.addrs || {}) }, chains: (it.chains || []).slice() }));
      await enrichXstocksMetrics(copy);
      if (copy.length) {
        _xstocksCache = { ts: Date.now(), data: copy };
        saveXstocksDiskCache(copy);
      }
    } catch (_) {}
    finally { _xstocksEnrichPromise = null; }
  })();
}
/* Disk cache from before vol/mc restore may be all "—" — re-enrich on boot. */
try {
  if (_xstocksCache.data?.length && xstocksMetricsMostlyBlank(_xstocksCache.data)) {
    scheduleXstocksEnrich(_xstocksCache.data);
  }
} catch (_) {}

async function fetchBackedXstocksCatalog() {
  const all = await fetchXstocksCatalogPages(async (page) => {
    const { data } = await axios.get('https://api.backed.fi/api/v2/public/assets', {
      params: { page },
      timeout: 12000,
      headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
    });
    return data;
  });
  const previous = new Map((_xstocksCache.data || []).map((item) => [item.tokenSym, item]));
  const seen = new Set();
  const items = [];
  for (const n of all) {
    const name = String(n?.name || '');
    const tokenSym = String(n?.symbol || '');
    if (!/xStock$/i.test(name)) continue;
    if (!/x$/i.test(tokenSym)) continue;
    const rawUnd = String(n.underlyingSymbol || '').trim();
    // HKEX codes are numeric ("1", "1024") — don't use those as the UI ticker.
    const displaySym = (/^\d+$/.test(rawUnd)
      ? tokenSym.replace(/x$/i, '')
      : (rawUnd || tokenSym.replace(/x$/i, ''))).toUpperCase();
    if (!displaySym || seen.has(displaySym)) continue;
    const addrs = {};
    const chains = [];
    let solMint = '';
    for (const dep of (n.deployments || [])) {
      const addr = dep.address || dep.wrapperAddressV2 || dep.wrapperAddress;
      if (!addr) continue;
      // Solana SPL mint (base58) — primary DEX liquidity for xStocks
      if (String(dep.network) === 'Solana' && !/^0x/i.test(addr) && addr.length >= 32) {
        solMint = String(addr);
        continue;
      }
      const cid = GWX_NET[dep.network];
      if (!cid || !/^0x[a-fA-F0-9]{40}$/i.test(addr)) continue;
      addrs[cid] = addr;
      chains.push(cid);
    }
    // Prefer EVM for UI chain chips; Solana mint kept separately for Jupiter / LiFi bridge
    if (!chains.length && !solMint) continue;
    seen.add(displaySym);
    const pref = [1, 42161, 10, 56, 8453].find((c) => addrs[c]) || chains[0] || null;
    const prior = previous.get(tokenSym);
    items.push({
      sym: displaySym,
      yahooSym: toYahooSymbol(rawUnd || displaySym, n.underlyingIsin),
      tokenSym,
      name,
      logo: n.logo || '',
      addrs,
      chains,
      solMint,
      solDecimals: 8,
      chain: pref || 'solana',
      chainLabel: pref
        ? (Object.keys(GWX_NET).find((k) => GWX_NET[k] === pref) || String(pref))
        : 'Solana',
      decimals: 18,
      tradeable: true,
      halted: !!n.isTradingHalted,
      price: 0,
      fairPrice: 0,
      fairPriceSource: null,
      fairPriceAt: 0,
      chg: null,
      chgSource: null,
      vol24: '—',
      mc: '—',
      // A catalog refresh must not erase already observed prices while the
      // independent metrics refresh runs. Keep their original timestamps.
      ...(prior ? Object.fromEntries(['price', 'fairPrice', 'fairPriceSource', 'fairPriceAt', 'chg', 'chgSource', 'vol24', 'exVol', 'dexVol', 'mc']
        .map((key) => [key, prior[key]])) : {}),
    });
  }
  items.sort((a, b) => String(a.tokenSym || a.sym).localeCompare(String(b.tokenSym || b.sym)));
  // Routes first — Yahoo/Dex enrich runs in background so cold /xstocks is not 30–60s.
  scheduleXstocksEnrich(items);
  return items;
}

// Yahoo Finance session (crumb + cookie) for equity volume / market cap.
let _yfSession = { crumb: '', cookie: '', ts: 0 };
const YF_UA = 'Mozilla/5.0 (compatible; GROMExchange/1.0; +https://grom.exchange)';

function fmtCompactUsd(n) {
  const v = Number(n);
  if (!Number.isFinite(v) || v <= 0) return '—';
  if (v >= 1e12) return `$${(v / 1e12).toFixed(2)}T`;
  if (v >= 1e9) return `$${(v / 1e9).toFixed(2)}B`;
  if (v >= 1e6) return `$${(v / 1e6).toFixed(1)}M`;
  if (v >= 1e3) return `$${(v / 1e3).toFixed(1)}K`;
  return `$${v.toFixed(0)}`;
}

function toYahooSymbol(sym, isin) {
  const s = String(sym || '').toUpperCase().trim();
  // HKEX numeric codes (0001 CK Hutchison, 1024 Kuaishou, …)
  if (/^\d+$/.test(s)) return s.padStart(4, '0') + '.HK';
  const isinS = String(isin || '').toUpperCase();
  if (/^\d+$/.test(s.replace(/^0+/, '') || s) && (isinS.startsWith('HK') || isinS.startsWith('KYG') || isinS.startsWith('CNE'))) {
    return s.replace(/\D/g, '').padStart(4, '0') + '.HK';
  }
  // BRK.B → BRK-B
  return s.replace(/\./g, '-');
}

async function ensureYahooSession() {
  if (_yfSession.crumb && Date.now() - _yfSession.ts < 45 * 60_000) return _yfSession;
  const warm = await axios.get('https://fc.yahoo.com', {
    timeout: 8000,
    maxRedirects: 5,
    validateStatus: () => true,
    headers: { 'User-Agent': YF_UA, Accept: 'text/html' },
  });
  const cookie = []
    .concat(warm.headers['set-cookie'] || [])
    .map((c) => String(c).split(';')[0])
    .filter(Boolean)
    .join('; ');
  const crumbRes = await axios.get('https://query1.finance.yahoo.com/v1/test/getcrumb', {
    timeout: 8000,
    responseType: 'text',
    headers: { 'User-Agent': YF_UA, Cookie: cookie, Accept: 'text/plain' },
  });
  const crumb = String(crumbRes.data || '').trim();
  if (!crumb || /error|html|<!/i.test(crumb)) throw new Error('yahoo crumb unavailable');
  _yfSession = { crumb, cookie, ts: Date.now() };
  return _yfSession;
}

/** Batch Yahoo quotes → Map(item.sym → { vol24, mc, equityPx, chg }) */
async function fetchYahooEquityMetrics(items) {
  const rows = (items || []).map((it) => ({
    key: String(it?.sym || '').toUpperCase(),
    ysym: String(it?.yahooSym || toYahooSymbol(it?.sym, it?.underlyingIsin)).toUpperCase(),
  })).filter((r) => r.key && r.ysym);
  const out = new Map();
  if (!rows.length) return out;
  let session;
  try { session = await ensureYahooSession(); } catch (_) { return out; }

  const chunkSize = 80;
  let authRetried = false;
  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunk = rows.slice(i, i + chunkSize);
    const ysyms = chunk.map((r) => r.ysym);
    try {
      const { data } = await axios.get('https://query1.finance.yahoo.com/v7/finance/quote', {
        timeout: 12000,
        params: { symbols: ysyms.join(','), crumb: session.crumb },
        headers: { 'User-Agent': YF_UA, Cookie: session.cookie, Accept: 'application/json' },
      });
      const quotes = data?.quoteResponse?.result || [];
      const byY = new Map(quotes.map((r) => [String(r.symbol || '').toUpperCase(), r]));
      for (const row of chunk) {
        const r = byY.get(row.ysym);
        if (!r) continue;
        const px = Number(r.regularMarketPrice);
        const shares = Number(r.regularMarketVolume);
        const mc = Number(r.marketCap);
        const rawChg = r.regularMarketChangePercent;
        const chg = rawChg == null ? null : Number(rawChg);
        const dollarVol = (Number.isFinite(px) && Number.isFinite(shares) && px > 0 && shares > 0)
          ? px * shares
          : 0;
        const chgAbs = Number(r.regularMarketChange);
        const pe = Number(r.trailingPE);
        out.set(row.key, {
          vol24: fmtCompactUsd(dollarVol),
          /* Exchange $ turnover kept apart from on-chain pool volume (vol24 is overwritten by DexScreener). */
          exVol: dollarVol > 0 && String(r.currency || '').toUpperCase() === 'USD' ? dollarVol : null,
          mc: fmtCompactUsd(mc),
          mcNum: Number.isFinite(mc) && mc > 0 && String(r.currency || '').toUpperCase() === 'USD' ? mc : null,
          equityPx: Number.isFinite(px) && px > 0 ? px : 0,
          currency: String(r.currency || '').toUpperCase(),
          chg: Number.isFinite(chg) ? chg : null,
          chgSource: Number.isFinite(chg) ? 'yahoo' : null,
          chgAbs: Number.isFinite(chgAbs) ? chgAbs : null,
          pe: Number.isFinite(pe) && pe > 0 && pe < 10000 ? pe : null,
          marketState: String(r.marketState || ''),
          shortName: String(r.shortName || r.longName || ''),
        });
      }
    } catch (e) {
      if (String(e?.response?.status || '') === '401' || String(e?.response?.status || '') === '403') {
        if (authRetried) break;
        authRetried = true;
        _yfSession = { crumb: '', cookie: '', ts: 0 };
        try {
          session = await ensureYahooSession();
          i -= chunkSize;
          continue;
        } catch (_) { break; }
      }
    }
  }
  return out;
}

/** Live xStock *token* mids + 24h pool volume from DexScreener (Solana).
 *  Never use Yahoo equity price here — post-split names (NFLX 10:1) diverge. */
async function fetchDexScreenerTokenPrices(items) {
  if (!Array.isArray(items) || !items.length) return items;
  const mints = [...new Set(items.map((it) => String(it.solMint || '')).filter((m) => m.length >= 32))];
  if (!mints.length) return items;
  const byMint = new Map();
  const chunkSize = 25;
  const chunks = [];
  for (let i = 0; i < mints.length; i += chunkSize) chunks.push(mints.slice(i, i + chunkSize));

  const runChunk = async (part) => {
    try {
      const { data } = await axios.get(
        `https://api.dexscreener.com/tokens/v1/solana/${part.join(',')}`,
        { timeout: 12000, headers: { Accept: 'application/json' } },
      );
      const pairs = Array.isArray(data) ? data : [];
      for (const p of pairs) {
        const mint = String(p?.baseToken?.address || '');
        const px = Number(p?.priceUsd);
        const liq = Number(p?.liquidity?.usd || 0);
        const vol = Number(p?.volume?.h24 || 0);
        if (!mint || !(px > 0)) continue;
        const prev = byMint.get(mint);
        if (!prev || liq > prev.liq) byMint.set(mint, { px, liq, vol });
      }
    } catch (_) { /* keep whatever we already have */ }
  };

  const conc = 4;
  for (let i = 0; i < chunks.length; i += conc) {
    await Promise.all(chunks.slice(i, i + conc).map(runChunk));
  }
  for (const it of items) {
    const hit = byMint.get(String(it.solMint || ''));
    if (hit?.px > 0) it.price = hit.px;
    if (hit?.vol > 0) it._dexVol24 = hit.vol;
  }
  return items;
}

async function enrichXstocksMetrics(items) {
  if (!Array.isArray(items) || !items.length) return items;
  const metrics = await fetchYahooEquityMetrics(items);
  if (metrics.size) {
    for (const it of items) {
      const m = metrics.get(String(it.sym || '').toUpperCase());
      if (!m) continue;
      // Independent share-price reference for trade safety. The DEX mid below
      // remains display/portfolio market data and must never validate itself.
      if (m.equityPx > 0 && m.currency === 'USD' && !/\.HK$/i.test(String(it.yahooSym || ''))) {
        it.fairPrice = m.equityPx;
        it.fairPriceSource = 'yahoo-usd';
        it.fairPriceAt = Date.now();
      }
      if (m.chg != null) {
        it.chg = m.chg;
        it.chgSource = m.chgSource;
      }
      /* Market cap = underlying company (what «КАПИТАЛИЗАЦИЯ» means on Stocks). */
      if (m.mc && m.mc !== '—') it.mc = m.mc;
      if (m.mcNum) it.mcNum = m.mcNum;
      if (m.chgAbs != null) it.chgAbs = m.chgAbs;
      if (m.pe) it.pe = m.pe;
      /* Keep Yahoo equity $ volume as fallback; Dex pool vol preferred below. */
      if (m.vol24 && m.vol24 !== '—') it.vol24 = m.vol24;
      if (m.exVol) it.exVol = m.exVol;
    }
  }
  try { await fetchDexScreenerTokenPrices(items); } catch (_) {}
  for (const it of items) {
    /* Prefer on-chain 24h pool volume when DexScreener has it — honest token depth. */
    if (Number(it._dexVol24) > 0) {
      it.vol24 = fmtCompactUsd(it._dexVol24);
      it.dexVol = Number(it._dexVol24); // on-chain turnover, never mixed with the exchange's (22.12)
    }
    delete it._dexVol24;
  }
  // Dex mid wins (handles NFLX 10:1 vs unsplitted NFLXx). Yahoo equity only if no pool
  // and the quote is USD (skip *.HK — those prints are HKD).
  if (metrics.size) {
    for (const it of items) {
      if (Number(it.price) > 0) continue;
      if (/\.HK$/i.test(String(it.yahooSym || ''))) continue;
      const m = metrics.get(String(it.sym || '').toUpperCase());
      if (m?.equityPx > 0) it.price = m.equityPx;
    }
  }
  return items;
}


async function fetchPmEventsChunk(params, timeout) {
  const { data } = await axios.get(PM_EVENTS_URL, {
    params,
    timeout,
    headers: PM_UA,
    responseType: 'arraybuffer', // parsed off the main thread (pm-events-parse.js, 07.12)
  });
  return parsePmEvents(data);
}

/** Same result as one Gamma request, fetched in chunks of PREDICT_CHUNK events (pm-events-fetch.js). */
function fetchPmEventsPage(params, timeout = 10000) {
  return fetchPmEventsPageWith(fetchPmEventsChunk, params, timeout);
}

/**
 * One catalog page as cards (07.12). The parse worker downloads, unpacks and parses the Gamma chunks and makes the
 * cards itself, so the ~25 MB per language every 90 s (and far more on a full pass) never reach the main thread.
 * Without the worker the same page is made here, as before. → { count: events on the page, seen: id/slug keys, cards }
 */
function fetchPmCardsPage(params, loc) {
  return pmCardsPage({
    params,
    locale: loc,
    maxEvents: PREDICT_MAX_EVENTS,
    fallback: async () => {
      const events = await fetchPmEventsPage(params);
      return {
        count: events.length,
        seen: pmSeenKeys(events),
        cards: await normalizePolymarketSliced(events, { maxEvents: PREDICT_MAX_EVENTS, locale: loc }),
      };
    },
  });
}


async function mapPool(items, concurrency, worker) {
  const out = new Array(items.length);
  let cursor = 0;
  async function run() {
    while (cursor < items.length) {
      const i = cursor++;
      out[i] = await worker(items[i], i);
    }
  }
  const n = Math.min(concurrency, Math.max(1, items.length));
  await Promise.all(Array.from({ length: n }, () => run()));
  return out;
}

function dedupePmEvents(batches) {
  const all = [];
  const seen = new Set();
  for (const batch of batches) {
    for (const ev of batch || []) {
      const id = String(ev?.id || ev?.slug || '');
      if (!id || seen.has(id)) continue;
      seen.add(id);
      all.push(ev);
    }
  }
  all.sort((a, b) => (Number(b.volume24hr) || 0) - (Number(a.volume24hr) || 0));
  return all;
}

/**
 * mode=quick → volume pages only (fast cold start)
 * mode=full  → volume + tag/league pages (background expand)
 */
async function fetchPolymarketEvents(locale = 'en', mode = 'full') {
  const loc = pmLocale(locale);
  const volPages = mode === 'quick' ? PREDICT_VOLUME_PAGES_QUICK : PREDICT_VOLUME_PAGES_FULL;
  const jobs = [];
  for (let page = 0; page < volPages; page++) {
    jobs.push({
      closed: false,
      active: true,
      archived: false,
      order: 'volume24hr',
      ascending: false,
      limit: PREDICT_PAGE,
      offset: page * PREDICT_PAGE,
      locale: loc,
    });
  }
  if (mode === 'full') {
    for (const tag of PREDICT_TAG_SLUGS) {
      for (let page = 0; page < PREDICT_TAG_PAGES; page++) {
        jobs.push({
          tag_slug: tag,
          closed: false,
          active: true,
          archived: false,
          order: 'volume24hr',
          ascending: false,
          limit: PREDICT_PAGE,
          offset: page * PREDICT_PAGE,
          locale: loc,
        });
      }
    }
  }
  const batches = await mapPool(jobs, PREDICT_FETCH_CONCURRENCY, (params) => fetchPmEventsPage(params));
  return dedupePmEvents(batches);
}

/** Re-fetch events by id with locale (public-search ignores locale). */
async function localizePmEvents(events, locale = 'en') {
  const loc = pmLocale(locale);
  const list = Array.isArray(events) ? events : [];
  if (!list.length || loc === 'en') return list;
  const ids = [...new Set(list.map((e) => e?.id).filter(Boolean).map(String))];
  if (!ids.length) return list;
  const byId = new Map();
  for (let i = 0; i < ids.length; i += 40) {
    const chunk = ids.slice(i, i + 40);
    try {
      const qs = chunk.map((id) => 'id=' + encodeURIComponent(id)).join('&')
        + '&locale=' + encodeURIComponent(loc);
      const { data } = await axios.get('https://gamma-api.polymarket.com/events?' + qs, {
        timeout: 14000,
        headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
      });
      for (const ev of (Array.isArray(data) ? data : [])) {
        if (ev?.id != null) byId.set(String(ev.id), ev);
      }
    } catch (_) {}
  }
  if (!byId.size) return list;
  return list.map((e) => byId.get(String(e.id)) || e);
}

function looksLikePmSlug(s) {
  const t = String(s || '').trim();
  return /^[a-z0-9]+(?:-[a-z0-9]+)+$/i.test(t) && t.length >= 6 && t.length <= 160;
}

function extractPmSlug(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  const m = raw.match(/polymarket\.com\/(?:event|market)\/([a-z0-9][a-z0-9-]*)/i);
  if (m) return m[1];
  if (looksLikePmSlug(raw)) return raw.toLowerCase();
  return '';
}

async function fetchPolymarketBySlug(slug, locale = 'en') {
  const s = String(slug || '').trim();
  if (!s) return [];
  const loc = pmLocale(locale);
  const { data } = await axios.get('https://gamma-api.polymarket.com/events', {
    params: { slug: s, locale: loc },
    timeout: 12000,
    headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
  });
  return Array.isArray(data) ? data : [];
}

async function fetchPolymarketSearch(q, page = 1, limitPerType = 40, locale = 'en') {
  const loc = pmLocale(locale);
  const { data } = await axios.get('https://gamma-api.polymarket.com/public-search', {
    params: {
      q: String(q || '').trim().slice(0, 120),
      page: Math.max(1, Number(page) || 1),
      limit_per_type: Math.min(50, Math.max(5, Number(limitPerType) || 40)),
      events_status: 'active',
      locale: loc,
    },
    timeout: 14000,
    headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
  });
  let events = Array.isArray(data?.events) ? data.events : [];
  // public-search often ignores locale — rehydrate titles/questions by id
  if (loc !== 'en' && events.length) {
    events = await localizePmEvents(events, loc);
  }
  const pag = data?.pagination || {};
  return {
    events,
    hasMore: !!pag.hasMore,
    totalResults: Number(pag.totalResults) || events.length,
    page: Math.max(1, Number(page) || 1),
  };
}

function filterStalePredictMarkets(markets) {
  return (markets || []).filter((m) => isCurrentPmEnd(m?.endsAt));
}
/** Merge a page of fresh cards into the locale's catalog (one synchronous step). */
function mergePredictCards(loc, cards, { partial = true } = {}) {
  // Other languages keep only their texts (predictTextsOnly): the cards shown are the English ones.
  const fresh = loc === 'en' ? cards : cards.map(predictTextsOnly);
  const hit = _predictCacheByLocale.get(loc);
  const prevIds = new Set((hit?.data || []).map((m) => m.eventId || m.id));
  if (!fresh.length && hit?.data?.length) return hit.data.length;
  const byId = new Map();
  for (const m of (hit?.data || [])) byId.set(m.id, m);
  for (const m of fresh) byId.set(m.id, m);
  let merged = filterStalePredictMarkets([...byId.values()]);
  merged.sort((a, b) => (b.vol24 || b.vol || 0) - (a.vol24 || a.vol || 0));
  if (merged.length > PREDICT_MAX_EVENTS) merged = merged.slice(0, PREDICT_MAX_EVENTS);
  const added = fresh.filter((m) => !prevIds.has(m.eventId || m.id)).length;
  _predictCacheByLocale.set(loc, {
    ts: Date.now(),
    data: merged,
    meta: {
      upstreamEvents: merged.length,
      capped: merged.length >= PREDICT_MAX_EVENTS,
      maxEvents: PREDICT_MAX_EVENTS,
      locale: loc,
      partial,
    },
    refreshing: hit?.refreshing || false,
    expanding: hit?.expanding || false,
  });
  return { size: merged.length, added };
}

/** Progressive fill: page-by-page so cache grows even if Gamma is slow.
 *  Also re-fetches page 0 and prunes closed events so titles/odds stay in sync. */
const _predictFullAt = new Map();

async function fillPredictCatalog(loc, { light = false } = {}) {
  const hit0 = _predictCacheByLocale.get(loc);
  if (hit0?.expanding) return;
  if (hit0) hit0.expanding = true;
  const seenIds = new Set();
  try {
    // Revalidate from page 0 so top-volume odds/titles don't go stale.
    const volPages = light ? PREDICT_VOLUME_PAGES_LIGHT : PREDICT_VOLUME_PAGES_FULL;
    for (let page = 0; page < volPages; page++) {
      const batch = await fetchPmCardsPage({
        closed: false,
        active: true,
        archived: false,
        order: 'volume24hr',
        ascending: false,
        limit: PREDICT_PAGE,
        offset: page * PREDICT_PAGE,
        locale: loc,
      }, loc);
      if (!batch.count) break;
      for (const k of batch.seen) seenIds.add(k);
      mergePredictCards(loc, batch.cards, { partial: true });
    }
    // League / topic tags (sports leagues first) — full refresh only.
    for (const tag of (light ? [] : PREDICT_TAG_SLUGS)) {
      for (let page = 0; page < PREDICT_TAG_PAGES; page++) {
        const batch = await fetchPmCardsPage({
          tag_slug: tag,
          closed: false,
          active: true,
          archived: false,
          order: 'volume24hr',
          ascending: false,
          limit: PREDICT_PAGE,
          offset: page * PREDICT_PAGE,
          locale: loc,
        }, loc);
        if (!batch.count) break;
        for (const k of batch.seen) seenIds.add(k);
        mergePredictCards(loc, batch.cards, { partial: true });
      }
    }
    const cur = _predictCacheByLocale.get(loc);
    if (!light) _predictFullAt.set(loc, Date.now());
    // Drop closed/expired events that Gamma no longer returns as active (full refresh only — a light one sees
    // just the top events).
    if (light) {
      /* odds of the top events refreshed; the rest waits for the full pass */
    } else if (cur?.data?.length && seenIds.size >= 40) {
      const before = cur.data.length;
      cur.data = cur.data.filter((m) => {
        const eid = String(m.eventId || '');
        const id = String(m.id || '');
        const slug = String(m.slug || '');
        return (eid && seenIds.has(eid))
          || (id && seenIds.has(id))
          || (slug && seenIds.has(slug));
      });
      if (cur.meta) {
        cur.meta.upstreamEvents = cur.data.length;
        cur.meta.pruned = Math.max(0, before - cur.data.length);
        cur.meta.partial = false;
      }
    } else if (cur?.meta) {
      cur.meta.partial = false;
    }
    if (cur) cur.ts = Date.now();
  } catch (_) {
    /* keep whatever we merged */
  } finally {
    const cur = _predictCacheByLocale.get(loc);
    if (cur) cur.expanding = false;
  }
}

function schedulePredictFill(loc) {
  const hit = _predictCacheByLocale.get(loc);
  if (hit?.expanding) return;
  setTimeout(() => { fillPredictCatalog(loc).catch(() => {}); }, 0);
}

async function rebuildPredictCatalog(loc) {
  // Ultra-fast cold path: first volume page only, then progressive fill
  const first = await fetchPmCardsPage({
    closed: false,
    active: true,
    archived: false,
    order: 'volume24hr',
    ascending: false,
    limit: PREDICT_PAGE,
    offset: 0,
    locale: loc,
  }, loc);
  const markets = loc === 'en' ? first.cards : first.cards.map(predictTextsOnly);
  const meta = {
    upstreamEvents: first.count,
    capped: false,
    maxEvents: PREDICT_MAX_EVENTS,
    locale: loc,
    partial: true,
  };
  if (markets.length) {
    _predictCacheByLocale.set(loc, { ts: Date.now(), data: markets, meta, refreshing: false, expanding: false });
  }
  schedulePredictFill(loc);
  return { markets, meta, cached: false, locale: loc };
}

function schedulePredictRefresh(loc) {
  const hit = _predictCacheByLocale.get(loc);
  if (!hit || hit.refreshing || hit.expanding) return;
  /* null while the new-listings run has the CPU (16.12, utils/heavy-gate.js): the next round picks it up. */
  const gateDone = predictRefreshStart();
  if (!gateDone) return;
  hit.refreshing = true;
  /* Named for the pause recorder (07.12). Top events every call (90 s); everything every 10 min. */
  const light = !!hit.data?.length && Date.now() - (_predictFullAt.get(loc) || 0) < PREDICT_FULL_EVERY_MS;
  const p = bgJob(`прогнозы (${loc}${light ? ', топ' : ''})`, () => (hit.data?.length ? fillPredictCatalog(loc, { light }) : rebuildPredictCatalog(loc)));
  Promise.resolve(p)
    .catch(() => {})
    .finally(() => {
      gateDone();
      const cur = _predictCacheByLocale.get(loc);
      if (cur) cur.refreshing = false;
    });
}

/** One language's own catalog (Gamma `locale=`): cached, refreshed in the background, rebuilt when cold. */
async function ensureOwnPredictCatalog(loc) {
  const now = Date.now();
  const hit = _predictCacheByLocale.get(loc);
  const pack = (markets, meta, extra) => ({
    markets: filterStalePredictMarkets(markets),
    meta: meta || {},
    locale: loc,
    ...extra,
  });
  if (hit?.data?.length && now - hit.ts < PREDICT_TTL) {
    if (hit.meta?.partial) schedulePredictFill(loc);
    return pack(hit.data, hit.meta, { cached: true });
  }
  // Stale-while-revalidate: never block the UI for 10–20s on refresh
  if (hit?.data?.length && now - hit.ts < PREDICT_STALE_TTL) {
    schedulePredictRefresh(loc);
    return pack(hit.data, hit.meta, { cached: true, stale: true });
  }
  const rebuilt = await rebuildPredictCatalog(loc);
  return pack(rebuilt.markets, rebuilt.meta, { cached: rebuilt.cached });
}

/* Translations of one language by card id, rebuilt when that language's catalog changes. */
const _predictTexts = new Map(); // loc → { data, byId }

function predictTextsById(loc) {
  const data = _predictCacheByLocale.get(loc)?.data || [];
  let st = _predictTexts.get(loc);
  if (!st || st.data !== data) {
    st = { data, byId: new Map(data.map((m) => [m.id, m])) };
    _predictTexts.set(loc, st);
  }
  return st.byId;
}

/** English cards in another language: same events, odds and categories; texts where translated (cards shown only). */
function localizePredictCards(enCards, loc) {
  if (loc === 'en') return enCards;
  const byId = predictTextsById(loc);
  return enCards.map((en) => localizePredictCard(en, byId.get(en.id) || null, loc));
}

/**
 * The browse catalog for a language (owner 07.12: «события на всех языках одинаковые; нет перевода — на
 * английском»). The English catalog decides which events are shown, their order, odds and categories, so every
 * language shows the same events and counts. The language's own Gamma catalog keeps filling in the background
 * and only supplies translations; an event it does not have yet is shown in English. Arabic has no Gamma
 * translation and is served the English catalog (pmLocale).
 *
 * `markets` are the English cards (filtering and paging use them); `localize(cards)` turns the cards that are
 * actually sent into the language — so a request never copies the whole catalog.
 */
async function ensurePredictCatalog(locale = 'en') {
  const loc = pmLocale(locale);
  if (loc === 'en') return { ...(await ensureOwnPredictCatalog('en')), localize: (cards) => cards, titleOf: (m) => m.q };
  ensureOwnPredictCatalog(loc).catch(() => {}); // translations: warm / refresh without waiting
  const en = await ensureOwnPredictCatalog('en');
  return {
    ...en,
    meta: { ...(en.meta || {}), locale: loc },
    locale: loc,
    localize: (cards) => localizePredictCards(cards, loc),
    titleOf: (m) => predictTextsById(loc).get(m.id)?.q || m.q,
  };
}

// Select once from the canonical catalog. Localization only supplies labels;
// independently filled/translated catalogs must never choose different events.
const loadFeaturedPredictions = createFeaturedPredictionLoader({
  getCatalog: () => ensureOwnPredictCatalog('en'),
  translate: async (selected, locale) => {
    const ids = new Set(selected.map((m) => String(m.id)));
    const cached = (_predictCacheByLocale.get(locale)?.data || []).filter((m) => ids.has(String(m.id)));
    const found = new Set(cached.map((m) => String(m.id)));
    const missing = selected.filter((m) => !found.has(String(m.id)));
    if (!missing.length) return cached;
    const events = await localizePmEvents(missing.map((m) => ({ id: m.eventId })), locale);
    return cached.concat(normalizePolymarket(events, { maxEvents: 4, locale }));
  },
});

/** Warm EN+RU catalogs so first visitor after deploy isn't cold. */
setTimeout(() => {
  ensurePredictCatalog('en').catch(() => {});
  ensurePredictCatalog('ru').catch(() => {});
}, 1500);
setInterval(() => {
  /* One language after another, not four in the same second: on one CPU core they paused the server (26.12). */
  ['en', 'ru', 'zh', 'es'].forEach((loc, i) => { setTimeout(() => schedulePredictRefresh(loc), i * 20_000).unref?.(); });
}, 90_000);

function slicePredictPage(markets, offset, limit) {
  const off = Math.max(0, Number(offset) || 0);
  const lim = Math.min(PREDICT_MAX_LIMIT, Math.max(1, Number(limit) || PREDICT_DEFAULT_LIMIT));
  const slice = markets.slice(off, off + lim);
  return {
    markets: slice,
    offset: off,
    limit: lim,
    count: slice.length,
    total: markets.length,
    hasMore: off + slice.length < markets.length,
  };
}

// ---- Stocks section: every tokenized share across GROM networks (read-only) ----
const STOCK_LIFI_DISK = '/tmp/grom-stock-lifi-tokens.json';
function readStockLifiDisk() {
  try {
    const raw = JSON.parse(fs.readFileSync(STOCK_LIFI_DISK, 'utf8'));
    return raw && typeof raw.tokens === 'object' ? raw.tokens : null;
  } catch (_) { return null; }
}
async function fetchStockLifiTokens() {
  try {
    const headers = { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' };
    const key = String(config.liquidity?.lifiApiKey || '').trim();
    if (key) headers['x-lifi-api-key'] = key;
    const req = {
      url: 'https://li.quest/v1/tokens',
      params: { chains: LIFI_STOCK_CHAIN_IDS.join(',') },
      timeout: 20000,
      headers,
      maxContentLength: 40 * 1024 * 1024,
    };
    /* 07.12: ~7 MB / 22 000 tokens — downloaded, classified and saved to disk in the worker (the start-up pause
       after every deploy); only the stock tokens come back. Without the worker: the same here. */
    const out = await workerTask('stockLifi', { ...req, diskPath: STOCK_LIFI_DISK }, {
      timeoutMs: 60_000,
      fallback: async () => {
        const { data } = await axios.get(req.url, { params: req.params, timeout: req.timeout, headers, maxContentLength: req.maxContentLength });
        const picked = pickStockLifiTokens(data);
        if (Object.keys(picked).length) {
          try { fs.writeFileSync(STOCK_LIFI_DISK, JSON.stringify({ ts: Date.now(), tokens: picked }), 'utf8'); } catch (_) {}
        }
        return picked;
      },
    });
    if (out && Object.keys(out).length) return out;
  } catch (_) {}
  return readStockLifiDisk();
}

const stocksUniverse = createStocksUniverse({
  getCatalog: () => xstocksCatalog.get(),
  fetchLifiTokens: fetchStockLifiTokens,
  fetchMetrics: (rows) => fetchYahooEquityMetrics(rows),
});

const STOCK_DS_QUEUE = { last: 0 };
const stockLiquidity = createStockLiquidity({
  fetchPairs: async (chainSlug, address) => {
    // Gentle spacing for the public DexScreener API (300 req/min).
    const wait = Math.max(0, STOCK_DS_QUEUE.last + 220 - Date.now());
    STOCK_DS_QUEUE.last = Date.now() + wait;
    if (wait) await new Promise((r) => setTimeout(r, wait));
    const { data } = await axios.get(
      `https://api.dexscreener.com/token-pairs/v1/${encodeURIComponent(chainSlug)}/${encodeURIComponent(address)}`,
      { timeout: 10000, headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' } },
    );
    return Array.isArray(data) ? data : [];
  },
});

/* $100 of the network's dollar coin for a stock token without open pools. */
const STOCK_QUOTE_USD = {
  1: ['0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', 6], 10: ['0x0b2C639c533813f4Aa9D7837CAf62653d097Ff85', 6],
  56: ['0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d', 18], 8453: ['0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913', 6],
  42161: ['0xaf88d065e77c8cC2239327C5EDb3A432268e5831', 6], 143: ['0x754704Bc059F8C67012fEd69BC8A327a5aafb603', 6],
  999: ['0xb88339CB7199b77E23DB6E890353E22632Ba630f', 6], 4663: ['0x5fc5360D0400a0Fd4f2af552ADD042D716F1d168', 6],
};
const stockQuotes = createStockQuotes({
  fetchQuote: async (v) => {
    const opt = { timeout: 9000, headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' }, validateStatus: (s) => s === 200 || s === 400 || s === 404 };
    if (v.c === 'solana') {
      const { data } = await axios.get('https://lite-api.jup.ag/swap/v1/quote', { ...opt,
        params: { inputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', outputMint: v.a, amount: '100000000', slippageBps: 100 } });
      return (Number(data?.outAmount) || 0) / 10 ** Number(v.d || 8);
    }
    const usd = STOCK_QUOTE_USD[v.c];
    if (!usd) throw new Error('no_dollar_coin');
    const key = String(config.liquidity?.lifiApiKey || '').trim();
    if (key) opt.headers['x-lifi-api-key'] = key;
    const { data } = await axios.get('https://li.quest/v1/quote', { ...opt, params: { fromChain: v.c, toChain: v.c, fromToken: usd[0], toToken: v.a,
      fromAmount: '100' + '0'.repeat(usd[1]), fromAddress: '0x000000000000000000000000000000000000dEaD' } });
    return (Number(data?.estimate?.toAmount) || 0) / 10 ** Number(v.d || 18);
  },
});

const stockRefCache = new Map();
const stockMultCache = new Map();
/** Solana share multiplier changes rarely (dividends) — cache 30 min per token. */
async function stockSolMultiplier(item) {
  if (!item.solMint || !/x$/i.test(String(item.tokenSym || ''))) return null;
  const key = item.tokenSym;
  const hit = stockMultCache.get(key);
  if (hit && Date.now() - hit.ts < 30 * 60_000) return hit.value;
  const value = await axios.get(`https://api.xstocks.fi/api/v2/public/assets/${encodeURIComponent(item.tokenSym)}/multiplier`,
    { timeout: 8000, params: { network: 'Solana' }, headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' } })
    .then(({ data }) => currentXstockMultiplier(data)).catch(() => null);
  if (value) {
    while (stockMultCache.size >= 1000) stockMultCache.delete(stockMultCache.keys().next().value);
    stockMultCache.set(key, { ts: Date.now(), value });
  }
  return value;
}
/** Independent share price (Yahoo) + Solana share multiplier for the trade guard. */
async function fetchStockReference(item) {
  const sym = item.sym;
  const hit = stockRefCache.get(sym);
  if (hit && Date.now() - hit.ts < 60_000) return hit.value;
  /* The catalog refreshes Yahoo prices every ~5 min; reuse them while ≤6 min old. */
  const at = Number(item.fairPriceAt) || 0;
  const catalogFresh = item.fairPrice > 0 && at > 0 && Date.now() - at < 6 * 60_000;
  const [metrics, mult] = await Promise.all([
    catalogFresh
      ? Promise.resolve(null)
      : fetchYahooEquityMetrics([{ sym, yahooSym: item.yahooSym || sym.replace(/\./g, '-') }]).catch(() => new Map()),
    stockSolMultiplier(item),
  ]);
  const m = metrics ? metrics.get(sym) : null;
  const usd = catalogFresh ? Number(item.fairPrice) : (m && m.currency === 'USD' && m.equityPx > 0 ? m.equityPx : 0);
  const value = {
    price: usd || null,
    source: usd ? 'yahoo-usd' : null,
    at: usd ? (catalogFresh ? at : Date.now()) : null,
    marketState: m?.marketState || null,
    solMultiplier: mult,
  };
  while (stockRefCache.size >= 500) stockRefCache.delete(stockRefCache.keys().next().value);
  stockRefCache.set(sym, { ts: Date.now(), value });
  return value;
}

const stockSparkCache = new Map();
async function fetchStockSpark(rows) {
  const series = {};
  const missing = [];
  for (const row of rows) {
    const hit = stockSparkCache.get(row.sym);
    if (hit && Date.now() - hit.ts < 15 * 60_000) series[row.sym] = hit.value;
    else missing.push(row);
  }
  for (let i = 0; i < missing.length; i += 20) {
    const chunk = missing.slice(i, i + 20);
    try {
      const { data } = await axios.get('https://query1.finance.yahoo.com/v8/finance/spark', {
        timeout: 10000,
        params: { symbols: chunk.map((r) => r.yahooSym).join(','), range: '5d', interval: '1h' },
        headers: { 'User-Agent': YF_UA, Accept: 'application/json' },
      });
      for (const row of chunk) {
        const closes = (data?.[row.yahooSym]?.close || []).map(Number).filter((c) => Number.isFinite(c) && c > 0);
        const value = closes.length >= 3 ? closes.map((c) => Math.round(c * 10000) / 10000) : [];
        series[row.sym] = value;
        while (stockSparkCache.size >= 2000) stockSparkCache.delete(stockSparkCache.keys().next().value);
        stockSparkCache.set(row.sym, { ts: Date.now(), value });
      }
    } catch (_) {}
  }
  return series;
}

const STOCK_INDICES = [
  ['^GSPC', 'S&P 500'], ['^IXIC', 'NASDAQ'], ['^DJI', 'Dow Jones'], ['^RUT', 'Russell 2000'],
  ['^VIX', 'VIX'], ['GC=F', 'Gold'], ['CL=F', 'Oil WTI'], ['^TNX', 'US 10Y'],
];
let stockIndicesCache = { ts: 0, value: null };
async function fetchStockIndices() {
  if (stockIndicesCache.value && Date.now() - stockIndicesCache.ts < 60_000) return stockIndicesCache.value;
  const metrics = await fetchYahooEquityMetrics(STOCK_INDICES.map(([y]) => ({ sym: y, yahooSym: y })));
  const indices = STOCK_INDICES.map(([y, name]) => {
    const m = metrics.get(y);
    return m && m.equityPx > 0 ? { sym: y, name, price: m.equityPx, chg: m.chg, chgAbs: m.chgAbs } : null;
  }).filter(Boolean);
  const state = metrics.get('^GSPC')?.marketState || null;
  const value = { indices, marketState: state, ts: Date.now() };
  if (indices.length) stockIndicesCache = { ts: Date.now(), value };
  return value;
}

/* Keep the Stocks section fast: pre-warm indices, sparklines and pool liquidity of the
 * largest tickers in the background (bounded, unref'd, off in tests). */
let stockWarmersStarted = false;
function startStockWarmers() {
  if (stockWarmersStarted || process.env.NODE_ENV === 'test') return;
  stockWarmersStarted = true;
  /* Each warmer runs as a named background job, so a server pause says which one was running (07.12). */
  const every = (ms, fn, name) => { const t = setInterval(() => { bgJob(name, fn).catch(() => {}); }, ms); t.unref?.(); };
  const top = async (n) => (await stocksUniverse.get())
    .filter((it) => Number(it.mcNum) > 0 || Number(it.price) > 0)
    .sort((a, b) => (Number(b.mcNum) || 0) - (Number(a.mcNum) || 0))
    .slice(0, n);
  const warmIndices = () => fetchStockIndices();
  const warmSpark = async () => {
    const rows = (await top(50)).map((it) => ({ sym: it.sym, yahooSym: it.yahooSym || it.sym.replace(/\./g, '-') }));
    if (rows.length) await fetchStockSpark(rows);
  };
  const warmLiquidity = async () => {
    const set = new Set();
    const all = await stocksUniverse.get();
    for (const it of all) for (const v of it.variants) set.add(v.c === 'solana' ? v.a : String(v.a).toLowerCase());
    for (const it of await top(40)) {
      if (stockLiquidity.peek(it.sym)) continue;
      const got = await stockLiquidity.forItem(it, set, { background: true }).catch(() => null);
      if (!got) break; // request budget used up — continue next round
    }
  };
  const kick = setTimeout(() => {
    bgJob('индексы акций', warmIndices).catch(() => {});
    bgJob('графики акций', warmSpark).catch(() => {});
    bgJob('ликвидность акций', warmLiquidity).catch(() => {});
  }, 20_000);
  kick.unref?.();
  every(55_000, warmIndices, 'индексы акций');
  /* New listings: keep the coin-list snapshot moving even when nobody opens the home page. */
  const warmListings = async () => { const { newListingsService } = await import('./new-listings.js'); await newListingsService().refreshList(); };
  setTimeout(() => { bgJob('новые листинги', warmListings).catch(() => {}); }, 45_000).unref?.();
  everyHalfHourAt(11, () => { bgJob('новые листинги', warmListings).catch(() => {}); });
  /* Trending on DEXs: every network stays fresh even when nobody opens the page, so a visitor after a
     quiet spell or a deploy sees all networks at once, not one and then the rest minutes later (owner, 22.11).
     Each run refreshes only networks older than 3 min — about three GeckoTerminal calls a minute. */
  const warmTrending = async () => { const { getTrending } = await import('./trending.js'); await getTrending.warm(); };
  setTimeout(() => { bgJob('тренды DEX', warmTrending).catch(() => {}); }, 15_000).unref?.();
  every(60_000, warmTrending, 'тренды DEX');
  /* Coin pages (/token/<id>): CoinGecko memes + top coins + pinned + NEW, every 30 min (3 calls). */
  const warmTokens = async () => { const { tokenPagesService } = await import('./token-pages.js'); await tokenPagesService().refresh(); };
  setTimeout(() => { bgJob('страницы монет', warmTokens).catch(() => {}); }, 90_000).unref?.();
  everyHalfHourAt(19, () => { bgJob('страницы монет', warmTokens).catch(() => {}); });
  every(14 * 60_000, warmSpark, 'графики акций');
  every(3 * 60_000, warmLiquidity, 'ликвидность акций');
}

export function createMarketRouter() {
  const r = express.Router();
  startStockWarmers();
  registerPredictionEventRoutes(r);

  // Read-only fixed-host recovery when Squid has not indexed an older route.
  r.get('/bridge/axelar/status', axelarStatusLimiter, async (req, res) => {
    res.set('cache-control', 'no-store');
    const txHash = typeof req.query.txHash === 'string' ? req.query.txHash.trim() : '';
    if (!/^0x[a-fA-F0-9]{64}$/.test(txHash)) {
      return res.status(400).json({ error: 'invalid_transaction_hash' });
    }
    try {
      return res.json(await fetchAxelarGmpStatus(txHash));
    } catch (_) {
      return res.status(502).json({ error: 'axelar_status_unavailable' });
    }
  });


  // Public xStock indicative-price + multiplier proxy. Symbols are resolved
  // only against the canonical Backed catalog before upstream requests.
  registerXstocksReferenceRoute(r, {
    getCatalog: () => xstocksCatalog.get(),
    fetchPriceData: ({ tokenSym }) => axios.get(
      `https://api.xstocks.fi/api/v2/public/assets/${encodeURIComponent(tokenSym)}/price-data`,
      { timeout: 8000, headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' } },
    ).then(({ data }) => data),
    fetchMultiplier: ({ tokenSym, network }) => axios.get(
      `https://api.xstocks.fi/api/v2/public/assets/${encodeURIComponent(tokenSym)}/multiplier`,
      { timeout: 8000, params: { network }, headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' } },
    ).then(({ data }) => data),
  });

  // Public chart proxy is restricted to the canonical xStock catalog and fixed chart presets.
  registerXstocksChartRoute(r, {
    // Any Stocks-section ticker (catalog + other issuers) may load its chart.
    getCatalog: () => stocksUniverse.chartCatalog().catch(() => xstocksCatalog.get()),
    getSession: () => ensureYahooSession(),
    fetchChartData: ({ yahoo, range, interval, session }) => {
      const headers = { 'User-Agent': YF_UA, Accept: 'application/json' };
      if (session?.cookie) headers.Cookie = session.cookie;
      const params = { interval, range, includePrePost: 'false' };
      if (session?.crumb) params.crumb = session.crumb;
      return axios.get(
        `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(yahoo)}`,
        { timeout: 12000, params, headers },
      ).then(({ data }) => data);
    },
  });

  registerStocksRoutes(r, {
    universe: stocksUniverse,
    liquidity: stockLiquidity,
  quotes: stockQuotes,
    fetchReference: fetchStockReference,
    fetchSpark: fetchStockSpark,
    fetchIndices: fetchStockIndices,
  });

  // Backed xStocks catalog (server-side to bypass CORS on api.backed.fi).
  // Only products whose name ends with "xStock" — never the full LiFi token soup.
  r.get('/xstocks', async (_req, res) => {
    const now = Date.now();
    const send = (payload, cacheSec = 60) => res
      .set('Cache-Control', `public, max-age=${cacheSec}, stale-while-revalidate=120`)
      .json(payload);
    if (_xstocksCache.data && now - _xstocksCache.ts < XSTOCKS_TTL) {
      if (xstocksMetricsMostlyBlank(_xstocksCache.data)) {
        try { scheduleXstocksEnrich(_xstocksCache.data); } catch (_) {}
      }
      return send({ items: _xstocksCache.data, cached: true, source: 'backed', updatedAt: xstocksUpdatedAt() }, 90);
    }
    // Stale-while-revalidate: never make mobile wait 20s+ for Backed pagination.
    if (_xstocksCache.data?.length) {
      const stale = _xstocksCache.data;
      if (xstocksMetricsMostlyBlank(stale)) {
        try { scheduleXstocksEnrich(stale); } catch (_) {}
      }
      void xstocksCatalog.refresh().catch(() => {});
      return send({ items: stale, cached: true, source: 'backed', refreshing: true, updatedAt: xstocksUpdatedAt() }, 30);
    }
    // Cold path: coalesce concurrent browsers (landing + stocks + gwx) into one Backed crawl.
    try {
      const items = await xstocksCatalog.get();
      if (items?.length) {
        return send({ items, source: 'backed', count: items.length, updatedAt: xstocksUpdatedAt() }, 60);
      }
      return res.status(502).json({ items: [], error: 'empty' });
    } catch (e) {
      if (_xstocksCache.data?.length) {
        return send({ items: _xstocksCache.data, cached: true, source: 'backed', error: 'upstream', updatedAt: xstocksUpdatedAt() }, 15);
      }
      return res.status(502).json({ items: [], error: String(e?.message || e) });
    }
  });

  // Public builder config (builderCode is attribution id — safe to expose).
  r.get('/predict/config', (_req, res) => {
    const builderCode = String(config.polymarket?.builderCode || process.env.GROM_POLYMARKET_BUILDER_CODE || '').trim();
    const enabled = !!builderCode && /^0x[a-fA-F0-9]{64}$/.test(builderCode);
    res.json({
      enabled,
      builderCode: enabled ? builderCode : '',
      chainId: 137,
      clobHost: '/api/market/clob',
      dataHost: '/api/market/pm-data',
      collateral: 'pUSD',
      docs: 'https://docs.polymarket.com/programs/builders/overview',
    });
  });

  // Live prediction markets from Polymarket (server-side to bypass CORS).
  // Query: ?q= / ?slug= / ?lang= / ?locale= / ?cat= / ?offset=&limit= / ?page=
  const PREDICT_CATS = new Set(['all', 'sport', 'crypto', 'esports', 'politics', 'culture', 'finance', 'economy', 'us-election']);
  function filterPredictCat(markets, cat) {
    const c = String(cat || 'all').toLowerCase();
    if (!c || c === 'all' || !PREDICT_CATS.has(c)) return markets || [];
    return (markets || []).filter((m) => m && (c === 'us-election' ? m.usElection : m.cat === c));
  }

  registerPredictImage(r);

  r.get('/predict', async (req, res) => {
    const qRaw = String(req.query.q || req.query.search || '').trim();
    const slugParam = String(req.query.slug || '').trim() || extractPmSlug(qRaw);
    const locale = pmLocale(req.query.lang || req.query.locale || 'en');
    const catParam = String(req.query.cat || 'all').trim().toLowerCase() || 'all';
    const offset = Math.max(0, parseInt(String(req.query.offset || '0'), 10) || 0);
    const limit = Math.min(
      PREDICT_MAX_LIMIT,
      Math.max(1, parseInt(String(req.query.limit || String(PREDICT_DEFAULT_LIMIT)), 10) || PREDICT_DEFAULT_LIMIT),
    );
    const searchPage = Math.max(1, parseInt(String(req.query.page || '1'), 10) || 1);
    const featured = String(req.query.featured || '') === '1';
    const wantAll = String(req.query.all || '') === '1'; // legacy: return full browse catalog

    try {
      // 1) Exact slug (or polymarket.com/event/<slug> pasted into search)
      if (slugParam && (!qRaw || extractPmSlug(qRaw) === slugParam)) {
        const cacheKey = `slug:${locale}:${slugParam.toLowerCase()}`;
        const hit = _predictSearchCache.get(cacheKey);
        if (hit && Date.now() - hit.ts < PREDICT_SEARCH_TTL) {
          return res.json(hit.payload);
        }
        const events = await fetchPolymarketBySlug(slugParam, locale);
        const markets = normalizePolymarket(events, { maxEvents: 20, locale });
        const payload = {
          markets,
          source: 'polymarket',
          mode: 'slug',
          slug: slugParam,
          locale,
          count: markets.length,
          total: markets.length,
          offset: 0,
          limit,
          hasMore: false,
          page: 1,
        };
        _predictSearchCache.set(cacheKey, { ts: Date.now(), payload });
        return res.json(payload);
      }

      // 2) Free-text / slug search via Polymarket public-search (+ local catalog filter)
      if (qRaw) {
        const cacheKey = `q:${locale}:${qRaw.toLowerCase()}:p${searchPage}:l${limit}`;
        const hit = _predictSearchCache.get(cacheKey);
        if (hit && Date.now() - hit.ts < PREDICT_SEARCH_TTL) {
          return res.json(hit.payload);
        }

        let events = [];
        let hasMore = false;
        let totalResults = 0;
        try {
          const searched = await fetchPolymarketSearch(qRaw, searchPage, Math.min(50, limit), locale);
          events = searched.events;
          hasMore = searched.hasMore;
          totalResults = searched.totalResults;
        } catch (_) {}

        // Also try slug fetch if query looks like a slug and search was thin
        if (looksLikePmSlug(qRaw) && events.length < 3) {
          try {
            const bySlug = await fetchPolymarketBySlug(qRaw.toLowerCase(), locale);
            events = bySlug.concat(events);
          } catch (_) {}
        }

        let markets = normalizePolymarket(events, { maxEvents: PREDICT_MAX_LIMIT, locale });

        // Enrich with catalog matches (volume-ranked) when search is sparse
        if (markets.length < 8) {
          try {
            const cat = await ensurePredictCatalog(locale);
            const ql = qRaw.toLowerCase();
            const extra = cat.localize((cat.markets || []).filter((m) => {
              const blob = ((cat.titleOf(m) || '') + ' ' + (m.slug || '') + ' ' + (m.eventId || '')).toLowerCase();
              return blob.includes(ql);
            }).slice(0, PREDICT_MAX_LIMIT));
            const seen = new Set(markets.map((m) => m.id));
            for (const m of extra) {
              if (seen.has(m.id)) continue;
              markets.push(m);
              seen.add(m.id);
              if (markets.length >= limit) break;
            }
          } catch (_) {}
        }

        markets = markets.slice(0, limit);
        const payload = {
          markets,
          source: 'polymarket',
          mode: 'search',
          q: qRaw,
          locale,
          count: markets.length,
          total: totalResults || markets.length,
          offset: (searchPage - 1) * limit,
          limit,
          hasMore,
          page: searchPage,
        };
        _predictSearchCache.set(cacheKey, { ts: Date.now(), payload });
        return res.json(payload);
      }

      if (featured) {
        const catalog = await loadFeaturedPredictions(locale);
        return res.json({ ...(catalog.meta || {}), markets: catalog.markets, source: 'polymarket',
          mode: 'featured', locale, cached: catalog.cached });
      }
      // 3) Browse catalog (volume-ranked), paginated for mobile-friendly UI
      const catalog = await ensurePredictCatalog(locale);
      const filtered = filterPredictCat(catalog.markets, catParam);
      if (wantAll) {
        return res.json({
          markets: catalog.localize(filtered),
          source: 'polymarket',
          mode: 'browse',
          locale,
          cat: catParam,
          cached: catalog.cached,
          count: filtered.length,
          total: filtered.length,
          offset: 0,
          limit: filtered.length,
          hasMore: false,
          ...(catalog.meta || {}),
        });
      }
      const page = slicePredictPage(filtered, offset, limit);
      return res.json({
        ...page,
        markets: catalog.localize(page.markets),
        source: 'polymarket',
        mode: 'browse',
        locale,
        cat: catParam,
        cached: catalog.cached,
        ...(catalog.meta || {}),
      });
    } catch (e) {
      // Only the English catalog has full cards; other languages keep texts (predictTextsOnly).
      const enFallback = _predictCacheByLocale.get('en');
      const fallback = enFallback?.data?.length ? { ...enFallback, meta: { ...(enFallback.meta || {}), locale } } : null;
      if (fallback?.data?.length && !qRaw && !slugParam) {
        if (featured) {
          return res.status(502).json({ markets: [], source: 'polymarket', mode: 'featured', locale, error: 'upstream' });
        }

        const page = slicePredictPage(filterPredictCat(fallback.data, catParam), offset, limit);
        page.markets = localizePredictCards(page.markets, locale);
        return res.json({
          ...page,
          cached: true,
          source: 'polymarket',
          mode: 'browse',
          locale,
          cat: catParam,
          error: 'upstream',
          ...(fallback.meta || {}),
        });
      }
      return res.status(502).json({ markets: [], error: String(e?.message || e), source: 'polymarket', locale });
    }
  });

  // CLOB proxy — browser SDK hits our origin (avoids CORS / builder-fee 404 issues).
  r.use('/clob', async (req, res) => {
    try {
      const sub = req.url || '/';
      const url = 'https://clob.polymarket.com' + (sub.startsWith('/') ? sub : '/' + sub);
      const headers = { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' };
      for (const h of ['content-type', 'poly_api_key', 'poly_passphrase', 'poly_signature', 'poly_timestamp', 'poly_nonce', 'poly_address']) {
        const v = req.headers[h];
        if (v) headers[h] = v;
      }
      const upstream = await axios({
        method: req.method,
        url,
        data: ['GET', 'HEAD'].includes(req.method) ? undefined : req.body,
        headers,
        timeout: 20000,
        validateStatus: () => true,
        responseType: 'json',
      });
      res.status(upstream.status).set('cache-control', 'no-store');
      return res.send(upstream.data);
    } catch (e) {
      return res.status(502).json({ error: String(e?.message || e) });
    }
  });

  // Data API proxy (positions). v1 was retired (11.12), v2 answers { data, pagination } in snake_case.
  r.get('/pm-data/positions', async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try {
      const user = String(req.query.user || '');
      if (!/^0x[a-fA-F0-9]{40}$/.test(user)) return res.status(400).json({ error: 'bad user' });
      const { data } = await axios.get(PM_POSITIONS_URL, {
        params: { user, sizeThreshold: 0, limit: 100 },
        timeout: 12000,
        maxRedirects: 0,
        headers: { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' },
      });
      return res.json(normalizeV2Positions(data));
    } catch (e) {
      /* 503, not 502: the CDN swaps a 502 for its own page, which hid the reason (11.12). */
      const upstream = Number(e?.response?.status) || null;
      return res.status(503).json({ error: 'positions_unavailable', upstream });
    }
  });

  async function refreshQuotesPayload() {
    const payload = fallbackQuotes();
    if (_quotesCache.data) {
      Object.assign(payload.crypto, _quotesCache.data.crypto || {});
      Object.assign(payload.cryptoChange24h, _quotesCache.data.cryptoChange24h || {});
      Object.assign(payload.fx, _quotesCache.data.fx || {});
      Object.assign(payload.equities, _quotesCache.data.equities || {});
    }

    const jobs = [];
    const freshCg = new Set();
    const freshEq = new Set();

    jobs.push((async () => {
      try {
        const ids = Object.values(CG_IDS).join(',');
        const headers = { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' };
        const cgKey = String(process.env.COINGECKO_API_KEY || process.env.GROM_COINGECKO_API_KEY || '').trim();
        if (cgKey) headers['x-cg-pro-api-key'] = cgKey;
        const base = cgKey ? 'https://pro-api.coingecko.com/api/v3' : 'https://api.coingecko.com/api/v3';
        const { data } = await axios.get(`${base}/simple/price`, {
          params: { ids, vs_currencies: 'usd', include_24hr_change: true },
          timeout: 2500,
          headers,
        });
        for (const [asset, id] of Object.entries(CG_IDS)) {
          const price = Number(data?.[id]?.usd);
          if (Number.isFinite(price) && price > 0) { payload.crypto[asset] = price; freshCg.add(asset); }
          const change24h = Number(data?.[id]?.usd_24h_change);
          if (Number.isFinite(change24h)) payload.cryptoChange24h[asset] = change24h;
        }
      } catch (_) {}
    })());

    jobs.push((async () => {
      try {
        const { data } = await axios.get('https://open.er-api.com/v6/latest/USD', { timeout: 2000 });
        if (data && data.rates) {
          const eur = Number(data.rates.EUR);
          const gbp = Number(data.rates.GBP);
          const jpy = Number(data.rates.JPY);
          if (eur) payload.fx.EURUSD = 1 / eur;
          if (gbp && jpy) payload.fx.GBPJPY = (1 / gbp) * jpy;
          if (jpy) payload.fx.USDJPY = jpy;
        }
      } catch (_) {}
    })());

    jobs.push((async () => {
      try {
        const { data } = await axios.get('https://stooq.com/q/l/?s=aapl.us,tsla.us,msft.us,nvda.us&i=d', { timeout: 2000 });
        String(data || '').split('\n').forEach((line) => {
          const parts = line.split(',');
          if (parts.length < 7 || parts[0] === 'Symbol') return;
          const symbol = String(parts[0]).toUpperCase();
          const close = Number(parts[6]);
          if (!Number.isFinite(close) || close <= 0) return;
          const tk = symbol.replace(/\.US$/, '');
          if (QUOTE_EQUITIES.includes(tk)) { payload.equities[tk] = close; freshEq.add(tk); }
        });
      } catch (_) {}
    })());

    await Promise.all(jobs);
    /* A coin CoinGecko did not price this round takes the live mid; the last cached price stays only if both fail. */
    const missing = HL_MID_SAME_UNIT.filter((sym) => !freshCg.has(sym));
    if (missing.length) {
      try {
        const { data } = await axios.post('https://api.hyperliquid.xyz/info', { type: 'allMids' },
          { timeout: 2500, headers: { 'Content-Type': 'application/json' } });
        const fresh = {};
        fillCryptoFromMids(fresh, data);
        for (const sym of missing) if (Number(fresh[sym]) > 0) payload.crypto[sym] = fresh[sym];
      } catch (_) {}
    }
    /* A stock the daily close feed did not price takes the stocks page's own price; else its last real one stays. */
    fillEquitiesFromStocks(payload.equities, _xstocksCache.data, QUOTE_EQUITIES.filter((tk) => !freshEq.has(tk)));
    _quotesCache = { ts: Date.now(), data: payload };
    return payload;
  }

  r.get('/quotes', async (_req, res) => {
    const now = Date.now();
    if (_quotesCache.data && now - _quotesCache.ts < QUOTES_TTL_MS) {
      return res.json(_quotesCache.data);
    }
    if (_quotesCache.data && now - _quotesCache.ts < QUOTES_STALE_MS) {
      if (!_quotesRefreshPromise) {
        _quotesRefreshPromise = refreshQuotesPayload()
          .catch(() => null)
          .finally(() => { _quotesRefreshPromise = null; });
      }
      return res.json(_quotesCache.data);
    }
    try {
      if (!_quotesRefreshPromise) {
        _quotesRefreshPromise = refreshQuotesPayload()
          .finally(() => { _quotesRefreshPromise = null; });
      }
      const payload = await _quotesRefreshPromise;
      return res.json(payload || fallbackQuotes());
    } catch (_) {
      return res.json(_quotesCache.data || fallbackQuotes());
    }
  });

  /** Home «New listings»: coins listed in the last 24 h that GROM can swap (see new-listings.js). */
  r.get('/new-listings', async (_req, res) => {
    try {
      const { newListingsService } = await import('./new-listings.js');
      const payload = await newListingsService().get();
      res.set('Cache-Control', 'public, max-age=60, stale-while-revalidate=120').json(payload);
    } catch (e) {
      res.status(502).json({ rows: [], count: 0, error: String(e?.message || e) });
    }
  });

  /** Coin page /token/<id> (or /<lang>/token/<id>) in the browser: the coin to preselect in the swap (decimals from LI.FI; null → no preselect) and its title in that language. */
  r.get('/token-page', async (req, res) => {
    try {
      const { tokenPagesService } = await import('./token-pages.js');
      const info = await tokenPagesService().swapInfo(String(req.query.id || '').toLowerCase(), String(req.query.locale || 'en'));
      if (!info) return res.status(404).set('Cache-Control', 'public, max-age=60').json({ error: 'not_found' });
      res.set('Cache-Control', 'public, max-age=300').json(info);
    } catch (e) {
      res.status(502).json({ error: String(e?.message || e) });
    }
  });

  /* Swap / bridge / alternative page → the pair the swap opens with (24.11). */
  r.get('/route-page', async (req, res) => {
    try {
      const { RP_KIND_BY_SEGMENT, rpFind, routeSwapInfo } = await import('./route-pages.js');
      const route = rpFind(RP_KIND_BY_SEGMENT[String(req.query.kind || '')], String(req.query.slug || ''));
      if (!route) return res.status(404).set('Cache-Control', 'public, max-age=60').json({ error: 'not_found' });
      res.set('Cache-Control', 'public, max-age=300').json(routeSwapInfo(route, String(req.query.locale || 'en')));
    } catch (e) {
      res.status(502).json({ error: String(e?.message || e) });
    }
  });

  /* Coin panel beside the swap (owner 23.12): price, volume, liquidity, links and candles of one token. */
  registerTokenCardRoutes(r);

  /** GeckoTerminal trending — cached server proxy (avoids browser 429 bursts). */
  r.get('/trending', async (req, res) => {
    try {
      const { getTrending } = await import('./trending.js');
      const payload = await getTrending(req.query.net);
      res.json(payload);
    } catch (e) {
      res.status(502).json({ net: String(req.query.net || 'all'), rows: [], error: String(e?.message || e) });
    }
  });

  return r;
}

export default createMarketRouter;
