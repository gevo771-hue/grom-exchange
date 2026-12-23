/**
 * LI.FI quotes for routes with a TRON or Solana leg, asked by the server (owner 03.12).
 *
 * The swap page used to call li.quest straight from the browser for these routes, without a key, so every
 * visitor spent the limit of their own IP (03.12: 429 «retry in 56 minutes» after a morning of tests), and the
 * bridge-minimum check added more requests. Here the server asks with GROM's LI.FI key, always sets the GROM
 * integrator and fee itself (never from the client), keeps a short shared cache, retries the /advanced
 * fallback the browser used to run, and finds a bridge minimum once for everyone.
 *
 * Responses keep LI.FI's own status and body, so the swap page reads them exactly like a direct answer.
 */
import { createHash } from 'node:crypto';
import config from '../config/index.js';
import logger from '../utils/logger.js';
import { getRedis } from '../utils/redis.js';

const LIFI = 'https://li.quest/v1';
export const TRON_CHAIN = 728126428;
export const SOL_CHAIN = 1151111081099710;
const BTC_CHAIN = 20000000000001;
const INTEGRATOR = 'grom-exchange';
/** Same value as the frontend GW_LIFI_FEE_PCT and the EVM proxy: 0.20 %. */
const FEE_PCT = String(process.env.GROM_LIFI_FEE_PCT || '0.002');
const FEE_ADDR_DEFAULT = '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5';
function feeAddr() {
  const pick = [process.env.GROM_LIFI_FEE_ADDR, config.liquidity?.feeReceiver, FEE_ADDR_DEFAULT]
    .map((v) => String(v || '').trim()).find((v) => /^0x[0-9a-fA-F]{40}$/.test(v));
  return pick || FEE_ADDR_DEFAULT;
}
function apiKey() {
  return String(config.liquidity?.lifiApiKey || process.env.LIFI_API_KEY || '').trim();
}

const EVM_ADDR = /^0x[0-9a-fA-F]{40}$/;
const TRON_ADDR = /^T[1-9A-HJ-NP-Za-km-z]{33}$/;
const SOL_ADDR = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
const ORDERS = new Set(['RECOMMENDED', 'FASTEST', 'CHEAPEST']);

export function chainKind(cid) {
  const n = Number(cid);
  if (n === TRON_CHAIN) return 'tron';
  if (n === SOL_CHAIN) return 'sol';
  if (!Number.isSafeInteger(n) || n <= 0 || n === BTC_CHAIN) return null;
  return 'evm';
}
function addrOk(kind, a) {
  const s = String(a || '');
  if (kind === 'evm') return EVM_ADDR.test(s);
  if (kind === 'tron') return TRON_ADDR.test(s);
  if (kind === 'sol') return SOL_ADDR.test(s);
  return false;
}

/** Validates the client query. Fee and integrator are not read from it: the server sets them. */
export function parseNonEvmQuery(q = {}) {
  const fromChain = Number(q.fromChain);
  const toChain = Number(q.toChain);
  const fk = chainKind(fromChain);
  const tk = chainKind(toChain);
  if (!fk || !tk) return { ok: false, error: 'unsupported chain' };
  if (fk === 'evm' && tk === 'evm') return { ok: false, error: 'EVM-only routes use /api/swap/oc-quote' };
  const p = {
    fromChain, toChain,
    fromToken: String(q.fromToken || ''), toToken: String(q.toToken || ''),
    fromAddress: String(q.fromAddress || ''), toAddress: String(q.toAddress || ''),
    fromAmount: String(q.fromAmount || ''),
  };
  if (!addrOk(fk, p.fromToken) || !addrOk(tk, p.toToken)) return { ok: false, error: 'bad token address' };
  if (!addrOk(fk, p.fromAddress)) return { ok: false, error: 'bad fromAddress' };
  if (!addrOk(tk, p.toAddress)) return { ok: false, error: 'bad toAddress' };
  if (!/^[1-9]\d{0,39}$/.test(p.fromAmount)) return { ok: false, error: 'bad fromAmount' };
  const slip = q.slippage == null || q.slippage === '' ? 0.005 : Number(q.slippage);
  if (!(slip > 0 && slip <= 0.5)) return { ok: false, error: 'bad slippage' };
  p.slippage = String(slip);
  const order = String(q.order || 'RECOMMENDED').toUpperCase();
  if (!ORDERS.has(order)) return { ok: false, error: 'bad order' };
  p.order = order;
  return { ok: true, params: p };
}

export function buildQuoteQs(p) {
  return new URLSearchParams({
    fromChain: String(p.fromChain), toChain: String(p.toChain),
    fromToken: p.fromToken, toToken: p.toToken, fromAmount: p.fromAmount,
    fromAddress: p.fromAddress, toAddress: p.toAddress,
    slippage: p.slippage || '0.005', integrator: INTEGRATOR, order: p.order || 'RECOMMENDED',
    fee: FEE_PCT, feeAddress: feeAddr(),
  });
}

const redisCache = {
  async get(key) {
    try { const v = await getRedis().get(key); return v ? JSON.parse(v) : null; } catch (_) { return null; }
  },
  async set(key, val, ttlSec) {
    try { await getRedis().setex(key, ttlSec, JSON.stringify(val)); } catch (_) { /* cache is optional */ }
  },
};
const noopCache = { async get() { return null; }, async set() {} };
const cacheOf = (deps) => (deps.noCache ? noopCache : (deps.cache || redisCache));

async function lifiFetch(fetchImpl, url, init = {}, timeoutMs = 15000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), timeoutMs);
  try {
    const key = apiKey();
    const r = await fetchImpl(url, {
      ...init,
      headers: { accept: 'application/json', ...(key ? { 'x-lifi-api-key': key } : {}), ...(init.headers || {}) },
      signal: ctrl.signal,
    });
    let body = {};
    try { body = await r.json(); } catch (_) { body = {}; }
    return { status: r.status, body };
  } finally {
    clearTimeout(t);
  }
}

const isFeeMsg = (b) => /not configured for collecting fees/i.test(String(b?.message || ''));

/** Same fallback the browser ran: /advanced/routes, then stepTransaction of the best routes. */
async function advancedFallback(p, fetchImpl) {
  const body = {
    fromChainId: p.fromChain, toChainId: p.toChain,
    fromTokenAddress: p.fromToken, toTokenAddress: p.toToken,
    fromAmount: p.fromAmount, fromAddress: p.fromAddress, toAddress: p.toAddress,
    options: { slippage: Number(p.slippage) || 0.005, integrator: INTEGRATOR, order: 'RECOMMENDED', fee: Number(FEE_PCT), feeAddress: feeAddr() },
  };
  const rr = await lifiFetch(fetchImpl, `${LIFI}/advanced/routes`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
  const routes = Array.isArray(rr.body?.routes) ? rr.body.routes : [];
  if (rr.status !== 200 || !routes.length) return null;
  routes.sort((a, b) => Number(b.toAmount || 0) - Number(a.toAmount || 0));
  /* Only one-step routes: the page signs one transaction. The first step of a longer route delivers another coin
   * (ETH → HTX came back as ETH → TRX, 23.12). */
  for (const route of routes.filter((x) => x?.steps?.length === 1).slice(0, 4)) {
    const step = route.steps[0];
    const sr = await lifiFetch(fetchImpl, `${LIFI}/advanced/stepTransaction`, {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(step),
    });
    const st = sr.body;
    if (sr.status !== 200 || (!st?.transactionRequest && !st?.estimate?.toAmount)) continue;
    if (!st.estimate && route.toAmount) {
      st.estimate = {
        toAmount: String(route.toAmount), toAmountMin: String(route.toAmountMin || route.toAmount),
        fromAmountUSD: route.fromAmountUSD, toAmountUSD: route.toAmountUSD,
        gasCosts: [{ amountUSD: route.gasCostUSD || 0 }],
      };
    }
    st.tool = st.tool || step.tool;
    st._lifiAdvanced = true;
    return st;
  }
  return null;
}

/**
 * One quote: { status, body } with LI.FI's own status/body. Cached 15 s (route) / 30 s (no route / bad
 * request); rate limits are never cached.
 */
export async function fetchNonEvmQuote(p, deps = {}) {
  const fetchImpl = deps.fetch || fetch;
  const qs = buildQuoteQs(p);
  const key = 'lifinx:q:v2:' + createHash('sha256').update(qs.toString()).digest('hex');
  const cache = cacheOf(deps);
  const cached = await cache.get(key);
  if (cached) return cached;
  let out;
  try {
    out = await lifiFetch(fetchImpl, `${LIFI}/quote?${qs}`);
  } catch (err) {
    logger.warn({ err: err.message }, 'lifi non-evm quote upstream failed');
    return { status: 502, body: { message: 'LI.FI unreachable', code: 'upstream' } };
  }
  if (out.status === 429) return { status: 429, body: { message: 'Rate limit exceeded', code: 1005 } };
  const definitive = isFeeMsg(out.body) || (out.status === 400 && Number(out.body?.code) === 1011);
  if (out.status !== 200 && !definitive) {
    try {
      const adv = await advancedFallback(p, fetchImpl);
      if (adv) out = { status: 200, body: adv };
    } catch (_) { /* keep the /quote answer */ }
  }
  await cache.set(key, out, out.status === 200 ? 15 : 30);
  return out;
}

/* Bridge minimum (owner 03.12: «напиши мин 5 $ или 6 $»): the same quote at a few dollar sizes (asked together),
 * the smallest one with a route wins. Shared by everyone for 30 min per pair (5 min when unknown); one probe per
 * pair at a time. The answer carries the amount in the paid coin too. */
export const MIN_LADDER_USD = [6, 10, 20, 50, 100, 150];
const MIN_TTL = 30 * 60;
const MIN_UNKNOWN_TTL = 5 * 60;
const inflight = new Map();

async function tokenInfo(chain, token, fetchImpl, cache) {
  const key = `lifinx:tok:v1:${chain}:${String(token).toLowerCase()}`;
  const hit = await cache.get(key);
  if (hit) return hit;
  const r = await lifiFetch(fetchImpl, `${LIFI}/token?chain=${Number(chain)}&token=${encodeURIComponent(token)}`, {}, 8000);
  const info = { price: Number(r.body?.priceUSD) || 0, decimals: Number(r.body?.decimals) };
  if (r.status === 200 && info.price > 0 && Number.isFinite(info.decimals)) await cache.set(key, info, 120);
  return info;
}

function minKey(p) {
  const t = (cid, a) => (chainKind(cid) === 'evm' ? String(a).toLowerCase() : String(a));
  return `lifinx:min:v2:${p.fromChain}>${p.toChain}:${t(p.fromChain, p.fromToken)}>${t(p.toChain, p.toToken)}`;
}

export async function probeBridgeMin(p, deps = {}) {
  const key = minKey(p);
  const cache = cacheOf(deps);
  const cached = await cache.get(key);
  if (cached) return cached;
  if (inflight.has(key)) return inflight.get(key);
  const job = (async () => {
    const fetchImpl = deps.fetch || fetch;
    let result = { unknown: true };
    try {
      const tok = await tokenInfo(p.fromChain, p.fromToken, fetchImpl, cache);
      if (!(tok.price > 0) || !Number.isFinite(tok.decimals)) return result;
      const curUsd = Number(p.fromAmount) / 10 ** tok.decimals * tok.price;
      const unitsFor = (usd) => BigInt(Math.round(usd / tok.price * 10 ** Math.min(tok.decimals, 12)))
        * 10n ** BigInt(Math.max(0, tok.decimals - 12));
      /* 'ok' | 'none' (no route at this size) | 'stop' (rate limit, address, balance…: not a size question) */
      const tryUsd = async (usd) => {
        const units = unitsFor(usd);
        if (units <= 0n) return 'stop';
        const r = await fetchNonEvmQuote({ ...p, fromAmount: units.toString() }, { fetch: fetchImpl, noCache: true });
        if (r.status === 200 && r.body?.estimate?.toAmount) return 'ok';
        return Number(r.body?.code) === 1002 ? 'none' : 'stop';
      };
      /* All sizes at once (03.12: one after another took ≈ 7 s while the page showed the old warning). */
      const steps = MIN_LADDER_USD.filter((usd) => usd > curUsd);
      const verdicts = await Promise.all(steps.map((usd) => tryUsd(usd).catch(() => 'stop')));
      let complete = true;
      let found = null;
      let lastNone = curUsd;
      for (let i = 0; i < steps.length; i += 1) {
        if (verdicts[i] === 'ok') { found = steps[i]; break; }
        if (verdicts[i] === 'stop') complete = false;
        else lastNone = steps[i];
      }
      /* One middle step when the ladder gap is wide ($100 → $150 said «$150» for a ≈ $101 minimum, 03.12). */
      if (found && lastNone > 0 && found / lastNone > 1.3) {
        const mid = Math.round((found + lastNone) / 2 / 5) * 5 || Math.round((found + lastNone) / 2);
        if (mid > lastNone && mid < found && await tryUsd(mid) === 'ok') found = mid;
      }
      const top = Math.max(MIN_LADDER_USD[MIN_LADDER_USD.length - 1], Math.ceil(curUsd));
      /* amount = the same minimum in the coin being paid: the page says «from ≈ 432 TRX (≈ $125)». */
      result = found
        ? { usd: found, amount: found / tok.price }
        : (complete ? { above: top, amount: top / tok.price } : { unknown: true });
    } catch (err) {
      logger.warn({ err: err.message }, 'lifi bridge-min probe failed');
      result = { unknown: true };
    }
    await cache.set(key, result, result.unknown ? MIN_UNKNOWN_TTL : MIN_TTL);
    return result;
  })();
  inflight.set(key, job);
  try { return await job; } finally { inflight.delete(key); }
}
