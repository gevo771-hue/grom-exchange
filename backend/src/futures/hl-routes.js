/**
 * Hyperliquid Builder Codes — public config + CORS-safe proxy.
 * Mounted at /api/futures/hl
 *
 * Orders are signed in the browser; this proxy only forwards info/exchange
 * payloads and exposes GROM's builder address + fee (safe to publish).
 *
 * Read-only info responses are short-cached to avoid HL IP rate-limits (429)
 * when Markets/Trade + health pulse share the droplet egress IP.
 */
import express from 'express';
import axios from 'axios';
import rateLimit from 'express-rate-limit';
import config from '../config/index.js';

const HL_API = 'https://api.hyperliquid.xyz';
const HL_TESTNET_API = 'https://api.hyperliquid-testnet.xyz';

const INFO_CACHE_TTL_MS = 90_000;
/** allMids must stay hot — 90s cache freezes HIP-3 chart tips until hard refresh. */
const MIDS_CACHE_TTL_MS = 2_000;
/** Candles are the heaviest chart traffic; 30s keeps the last bar fresh enough. */
const CANDLE_CACHE_TTL_MS = 30_000;
const INFO_CACHE_MAX_ENTRIES = 800;
const infoCache = new Map(); // key -> { at, status, data }

function infoCacheTtlMs(type) {
  const t = String(type || '');
  if (t === 'allMids') return MIDS_CACHE_TTL_MS;
  if (t === 'candleSnapshot') return CANDLE_CACHE_TTL_MS;
  return INFO_CACHE_TTL_MS;
}

function infoCacheSet(key, entry) {
  infoCache.set(key, entry);
  /* Hundreds of coins × intervals would grow unbounded otherwise. */
  while (infoCache.size > INFO_CACHE_MAX_ENTRIES) {
    const oldest = infoCache.keys().next();
    if (oldest.done) break;
    infoCache.delete(oldest.value);
  }
}

/**
 * Hyperliquid's own spelling of a main-dex perp for candleSnapshot, which is case-sensitive:
 * pages that keyed markets in capitals asked for KFLOKI and got 500 on every load (17.12);
 * the market is kFLOKI. Uses the meta already cached here; unknown names pass through.
 * HIP-3 (dex:COIN) and spot (@N) names are spelled by the client.
 */
export function hlCoinSpelling(coin) {
  const c = String(coin || '');
  if (!c || c.includes(':') || c.startsWith('@')) return c;
  const up = c.toUpperCase();
  for (const k of ['meta|', 'metaAndAssetCtxs|']) {
    const hit = infoCache.get(k);
    const data = hit && hit.data;
    const uni = Array.isArray(data) ? data[0] && data[0].universe : data && data.universe;
    if (!Array.isArray(uni)) continue;
    const m = uni.find((u) => u && u.name && String(u.name).toUpperCase() === up);
    if (m) return String(m.name);
  }
  return c;
}

/** Test hook: seed / clear the info cache. */
export function _hlInfoCacheForTest() { return infoCache; }

/*
 * 24h sparklines for many markets in one request (18.12). The perps list asked for every
 * market's hourly candles one by one, about 36 calls staggered by 180 ms: the small charts
 * appeared ~7 s after the list. Closes are cached here for 5 minutes per market and shared by
 * every visitor; a failed market is retried after a minute, a 429 keeps the last good line.
 */
const SPARK_TTL_MS = 5 * 60_000;
const SPARK_ERR_TTL_MS = 60_000;
const SPARK_MAX_COINS = 80;
const SPARK_CONCURRENCY = 6;
const SPARK_CACHE_MAX = 1500;
const SPARK_COIN = /^[A-Za-z0-9@:._-]{1,40}$/;
const sparkCache = new Map(); // coin -> { at, pts, err }
const sparkInflight = new Map();

function sparkCacheSet(coin, entry) {
  sparkCache.delete(coin);
  sparkCache.set(coin, entry);
  while (sparkCache.size > SPARK_CACHE_MAX) {
    const oldest = sparkCache.keys().next();
    if (oldest.done) break;
    sparkCache.delete(oldest.value);
  }
}

export async function loadSpark(coin) {
  const hit = sparkCache.get(coin);
  if (hit && Date.now() - hit.at < (hit.err ? SPARK_ERR_TTL_MS : SPARK_TTL_MS)) return hit.pts;
  if (sparkInflight.has(coin)) return sparkInflight.get(coin);
  const ask = () => {
    const now = Date.now();
    return axios.post(hlBase() + '/info', {
      type: 'candleSnapshot',
      req: { coin, interval: '1h', startTime: now - 24 * 3_600_000, endTime: now },
    }, {
      timeout: 8000,
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      validateStatus: () => true,
    }).catch(() => ({ status: 0, data: null }));
  };
  const p = (async () => {
    try {
      let up = await ask();
      /* One quick retry for a busy moment (429 / 5xx / network), not for an unknown market. */
      if (up.status === 0 || up.status === 429 || up.status >= 500) {
        await new Promise((r) => setTimeout(r, 500));
        up = await ask();
      }
      if (up.status === 200 && Array.isArray(up.data)) {
        const pts = up.data.map((k) => Number(k && k.c)).filter((v) => v > 0);
        sparkCacheSet(coin, { at: Date.now(), pts });
        return pts;
      }
      if (hit && !hit.err) return hit.pts;
      sparkCacheSet(coin, { at: Date.now(), pts: [], err: true });
      return [];
    } catch (_) {
      if (hit && !hit.err) return hit.pts;
      sparkCacheSet(coin, { at: Date.now(), pts: [], err: true });
      return [];
    } finally {
      sparkInflight.delete(coin);
    }
  })();
  sparkInflight.set(coin, p);
  return p;
}

/** Perp names from the meta already cached here (main and HIP-3 dexes), in capitals, and
 *  which dexes that covers ('' = main). */
function knownHlCoins() {
  const known = new Set();
  const dexes = new Set();
  for (const [k, hit] of infoCache) {
    const m = /^(?:meta|metaAndAssetCtxs)\|(.*)$/.exec(k);
    if (!m) continue;
    const data = hit && hit.data;
    const uni = Array.isArray(data) ? data[0] && data[0].universe : data && data.universe;
    if (!Array.isArray(uni)) continue;
    dexes.add(String(m[1] || '').toLowerCase());
    uni.forEach((u) => { if (u && u.name) known.add(String(u.name).toUpperCase()); });
  }
  return { known, dexes };
}

/** coins → { coin: [closes] }, at most 80 markets, 6 upstream calls at a time. Only listed
 *  markets are asked for once the meta is cached, so made-up names cost no upstream calls. */
export async function loadSparks(list) {
  const { known, dexes } = knownHlCoins();
  const listed = (c) => {
    const dex = c.includes(':') ? c.split(':')[0].toLowerCase() : '';
    return !dexes.has(dex) || known.has(c.toUpperCase());
  };
  const coins = [...new Set((Array.isArray(list) ? list : []).map(String).filter((c) => SPARK_COIN.test(c)))]
    .filter(listed)
    .slice(0, SPARK_MAX_COINS);
  const out = {};
  let i = 0;
  async function worker() {
    while (i < coins.length) {
      const c = coins[i++];
      out[c] = await loadSpark(hlCoinSpelling(c));
    }
  }
  await Promise.all(Array.from({ length: Math.min(SPARK_CONCURRENCY, coins.length) }, worker));
  return out;
}

/** Test hook. */
export function _hlSparkCacheForTest() { return sparkCache; }

function hlBase() {
  return config.hyperliquid?.testnet ? HL_TESTNET_API : HL_API;
}

function infoCacheKey(body) {
  try {
    const t = body && body.type != null ? String(body.type) : '';
    // Cache only anonymous/public catalog calls — never user clearinghouse/state.
    const cacheable = new Set([
      'meta', 'metaAndAssetCtxs', 'perpDexs', 'allMids', 'spotMeta', 'spotMetaAndAssetCtxs',
      'candleSnapshot',
    ]);
    if (!cacheable.has(t)) return null;
    if (t === 'candleSnapshot') {
      const q = body.req || {};
      /* Requests differ only by a drifting endTime — bucket the window so every
       * user and every pair switch shares one upstream call (HL rate-limits by IP). */
      const startBucket = Math.floor((Number(q.startTime) || 0) / 3_600_000);
      return 'candleSnapshot|' + String(q.coin || '') + '|' + String(q.interval || '') + '|' + startBucket;
    }
    const dex = body.dex != null ? String(body.dex) : '';
    return t + '|' + dex;
  } catch (_) {
    return null;
  }
}

export function createHlFuturesRouter() {
  const r = express.Router();

  r.get('/config', (_req, res) => {
    const builder = String(config.hyperliquid?.builderAddress || process.env.GROM_HL_BUILDER_ADDRESS || '').trim();
    const feeTenthsBp = Number(config.hyperliquid?.builderFeeTenthsBp ?? process.env.GROM_HL_BUILDER_FEE_TENTHS_BP ?? 50);
    // 50 tenths-of-bp = 5 bp = 0.05%
    const enabled = /^0x[a-fA-F0-9]{40}$/.test(builder) && feeTenthsBp > 0 && feeTenthsBp <= 100;
    res.json({
      enabled,
      builder: enabled ? builder : '',
      /** Builder fee charged per order fill, in tenths of a basis point (50 = 0.05%). */
      builderFeeTenthsBp: enabled ? feeTenthsBp : 0,
      builderFeePct: enabled ? feeTenthsBp / 1000 : 0,
      /** Ask user to approve at least this max (recommend 0.1% headroom). */
      maxApproveFeePct: String(config.hyperliquid?.maxApproveFeePct || '0.1%'),
      testnet: !!config.hyperliquid?.testnet,
      apiHost: '/api/futures/hl',
      docs: 'https://hyperliquid.gitbook.io/hyperliquid-docs/trading/builder-codes',
      note: 'Non-custodial · stakes & margin live on Hyperliquid · GROM earns builder fee only',
    });
  });

  // Proxy Info API (meta, allMids, clearinghouseState, …)
  r.post('/info', async (req, res) => {
    try {
      const body = req.body ?? {};
      if (body && body.type === 'candleSnapshot' && body.req && body.req.coin) {
        body.req = { ...body.req, coin: hlCoinSpelling(body.req.coin) };
      }
      const key = infoCacheKey(body);
      if (key) {
        const hit = infoCache.get(key);
        const ttl = infoCacheTtlMs(body && body.type);
        if (hit && (Date.now() - hit.at) < ttl && hit.status < 400) {
          return res.status(hit.status)
            .set('cache-control', body?.type === 'allMids' ? 'public, max-age=1' : 'public, max-age=15')
            .set('x-grom-hl-cache', 'hit')
            .set('x-grom-hl-observed-at', new Date(hit.at).toISOString())
            .json(hit.data);
        }
      }

      const upstream = await axios.post(hlBase() + '/info', body, {
        timeout: 20000,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        validateStatus: () => true,
      });

      // On 429, serve last good cache if present (better than empty Markets).
      if (upstream.status === 429 && key) {
        const stale = infoCache.get(key);
        if (stale && stale.status < 400) {
          return res.status(200)
            .set('cache-control', 'public, max-age=5')
            .set('x-grom-hl-cache', 'stale-on-429')
            .set('x-grom-hl-observed-at', new Date(stale.at).toISOString())
            .json(stale.data);
        }
      }

      const observedAt = Date.now();
      if (key && upstream.status < 400) {
        infoCacheSet(key, { at: observedAt, status: upstream.status, data: upstream.data });
      }

      res.status(upstream.status)
        .set('cache-control', key ? 'public, max-age=15' : 'no-store')
        .set('x-grom-hl-cache', 'miss')
        .set('x-grom-hl-observed-at', new Date(observedAt).toISOString())
        .json(upstream.data);
    } catch (e) {
      res.status(502).json({ error: String(e?.message || e) });
    }
  });

  // Sparklines for the perps list (see loadSparks)
  const sparksLimiter = typeof rateLimit === 'function'
    ? rateLimit({ windowMs: 60_000, max: 90, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false } })
    : (_req, _res, next) => next();
  r.post('/sparks', sparksLimiter, async (req, res) => {
    try {
      const sparks = await loadSparks(req.body && req.body.coins);
      res.set('cache-control', 'no-store').json({ at: Date.now(), sparks });
    } catch (e) {
      res.status(502).json({ error: String(e?.message || e) });
    }
  });

  // Proxy Exchange API (already-signed payloads from the browser SDK)
  r.post('/exchange', async (req, res) => {
    try {
      const upstream = await axios.post(hlBase() + '/exchange', req.body ?? {}, {
        timeout: 30000,
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        validateStatus: () => true,
      });
      res.status(upstream.status).set('cache-control', 'no-store').json(upstream.data);
    } catch (e) {
      res.status(502).json({ error: String(e?.message || e) });
    }
  });

  return r;
}

export default createHlFuturesRouter;
