/**
 * LI.FI read proxy for the swap page (owner 03.12, after #146): token lists, token prices, bridge status and
 * the remaining quotes (Bitcoin via THORChain, tokenized stocks) are asked by the server with GROM's LI.FI key
 * and a shared cache, instead of from each visitor's browser — the browser calls spent the visitor's own IP
 * limit at li.quest (a page with the swap open made 20+ of them).
 *
 * Only whitelisted parameters are forwarded. On quotes the GROM integrator and the 0.20 % fee are set here,
 * never taken from the client. LI.FI's status and body are passed through unchanged.
 */
import logger from '../utils/logger.js';
import config from '../config/index.js';

const LIFI = 'https://li.quest/v1';
const INTEGRATOR = 'grom-exchange';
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

const NUM = /^\d{1,20}$/;
const LIST = /^[a-z0-9-]{2,40}(,[a-z0-9-]{2,40}){0,20}$/;
/* Per operation: allowed parameters (anything else is dropped), required ones, cache seconds by result. */
export const OPS = {
  tokens: {
    params: { chains: /^\d{1,20}(,\d{1,20}){0,29}$/, chainTypes: /^[A-Z]{2,5}(,[A-Z]{2,5}){0,5}$/ },
    required: [], ttlOk: 1800, ttlErr: 60, timeoutMs: 25000,
  },
  token: {
    params: { chain: /^(\d{1,20}|[a-z]{2,12})$/i, token: /^[A-Za-z0-9]{1,64}$/ },
    required: ['chain', 'token'], ttlOk: 120, ttlErr: 120, timeoutMs: 10000,
  },
  status: {
    params: { txHash: /^[A-Za-z0-9]{20,140}$/, bridge: /^[a-z0-9-]{2,40}$/, fromChain: NUM, toChain: NUM },
    required: ['txHash'], ttlOk: 10, ttlErr: 10, timeoutMs: 12000,
  },
  quote: {
    params: {
      fromChain: NUM, toChain: NUM,
      fromToken: /^[A-Za-z0-9]{1,64}$/, toToken: /^[A-Za-z0-9]{1,64}$/,
      fromAmount: /^[1-9]\d{0,39}$/,
      fromAddress: /^[A-Za-z0-9]{20,100}$/, toAddress: /^[A-Za-z0-9]{20,100}$/,
      slippage: /^(0(\.\d{1,6})?|0?\.\d{1,6})$/,
      order: /^(RECOMMENDED|FASTEST|CHEAPEST)$/,
      allowBridges: LIST, denyBridges: LIST, allowExchanges: LIST, denyExchanges: LIST,
    },
    required: ['fromChain', 'toChain', 'fromToken', 'toToken', 'fromAmount', 'fromAddress'],
    ttlOk: 15, ttlErr: 30, timeoutMs: 20000, fee: true,
  },
};

/** Whitelisted query for LI.FI, or { error }. */
export function buildReadQuery(op, query = {}) {
  const spec = OPS[op];
  if (!spec) return { error: 'unknown operation' };
  const qs = new URLSearchParams();
  for (const [k, re] of Object.entries(spec.params)) {
    const v = query[k];
    if (v == null || v === '') continue;
    const s = String(Array.isArray(v) ? v[0] : v);
    if (!re.test(s)) return { error: `bad ${k}` };
    qs.set(k, s);
  }
  for (const k of spec.required) if (!qs.has(k)) return { error: `missing ${k}` };
  /* Without it LI.FI sends no 24h volume, and the token list had nothing to be sorted by (owner, 23.12). */
  if (op === 'tokens') qs.set('extended', 'true');
  if (op === 'quote') {
    const slip = Number(qs.get('slippage') || 0.005);
    if (!(slip > 0 && slip <= 0.5)) return { error: 'bad slippage' };
    qs.set('integrator', INTEGRATOR);
    qs.set('fee', FEE_PCT);
    qs.set('feeAddress', feeAddr());
  }
  return { qs };
}

/* In-process cache (the API runs as one process): serialized bodies, so a 1–2 MB token list is not
 * re-stringified per visitor. Token lists are few but large → their own small cap. */
const cache = new Map();
const inflight = new Map();
const MAX_ENTRIES = 800;
const MAX_TOKEN_LISTS = 40;
function cacheGet(key, now) {
  const hit = cache.get(key);
  if (!hit) return null;
  if (hit.exp <= now) { cache.delete(key); return null; }
  return hit;
}
function cacheSet(key, val, ttlSec, now) {
  if (!(ttlSec > 0)) return;
  if (key.startsWith('tokens?')) {
    const lists = [...cache.keys()].filter((k) => k.startsWith('tokens?'));
    if (lists.length >= MAX_TOKEN_LISTS) cache.delete(lists[0]);
  }
  if (cache.size >= MAX_ENTRIES) cache.delete(cache.keys().next().value);
  cache.set(key, { ...val, exp: now + ttlSec * 1000 });
}
export function _resetReadCache() { cache.clear(); inflight.clear(); }

/**
 * { status, text } — LI.FI's status and raw JSON text. Rate limits (429) and network failures are not cached;
 * a network failure answers 502.
 */
export async function lifiRead(op, query, deps = {}) {
  const built = buildReadQuery(op, query);
  if (built.error) return { status: 422, text: JSON.stringify({ message: built.error, code: 'bad_request' }) };
  const spec = OPS[op];
  const key = `${op}?${built.qs}`;
  const now = (deps.now || Date.now)();
  const hit = cacheGet(key, now);
  if (hit) return { status: hit.status, text: hit.text, cached: true };
  if (inflight.has(key)) return inflight.get(key);
  const fetchImpl = deps.fetch || fetch;
  const job = (async () => {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), spec.timeoutMs);
    try {
      const k = apiKey();
      const r = await fetchImpl(`${LIFI}/${op}?${built.qs}`, {
        headers: { accept: 'application/json', ...(k ? { 'x-lifi-api-key': k } : {}) },
        signal: ctrl.signal,
      });
      const text = await r.text();
      const out = { status: r.status, text: text || '{}' };
      if (r.status !== 429) cacheSet(key, out, r.status === 200 ? spec.ttlOk : spec.ttlErr, (deps.now || Date.now)());
      return out;
    } catch (err) {
      logger.warn({ err: err.message, op }, 'lifi read upstream failed');
      return { status: 502, text: JSON.stringify({ message: 'LI.FI unreachable', code: 'upstream' }) };
    } finally {
      clearTimeout(t);
    }
  })();
  inflight.set(key, job);
  try { return await job; } finally { inflight.delete(key); }
}
