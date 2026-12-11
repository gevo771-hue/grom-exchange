/**
 * Read-only Solana RPC for the browser (09.12). The public node api.mainnet-beta.solana.com answers requests that
 * carry a browser Origin with 403 «Access forbidden» (the same request without Origin: 200), so every Solana read
 * on the site failed quietly: SOL / USDC / USDT balances in the portfolio and the swap (MAX) showed 0, xStocks on
 * Solana showed 0, and a Solana swap's status could not be confirmed. The site now asks this endpoint, which calls
 * the RPC from the server.
 *
 * Only three read methods, with checked parameters: getBalance, getTokenAccountsByOwner (one mint or the token
 * program), getSignatureStatuses (≤ 20 signatures). 11.12: plus sendTransaction for a transaction the user's own
 * wallet already signed (Trust over WalletConnect signs but does not send): one base64 transaction ≤ 1232 bytes,
 * server-fixed options (preflight on), never cached. Nothing here signs. Upstreams in order: SOLANA_RPC_URL
 * (config.solanaRpcUrl) if set, the public mainnet node, PublicNode; the next one is tried on a network error,
 * a timeout, 403/429/5xx or a JSON-RPC error that says the node is busy. Balances are kept 10 s, statuses 1.5 s;
 * equal requests in flight are shared.
 */
import config from '../config/index.js';

const B58 = /^[1-9A-HJ-NP-Za-km-z]+$/;
const isAddr = (s) => typeof s === 'string' && s.length >= 32 && s.length <= 44 && B58.test(s);
const isSig = (s) => typeof s === 'string' && s.length >= 64 && s.length <= 88 && B58.test(s);

export const TOKEN_PROGRAMS = new Set([
  'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', // SPL Token
  'TokenzQdBNbLqP5VQaH5HNXsxx7ws9StzXFFTqh6BVMb3', // Token-2022
]);
const COMMITMENTS = new Set(['processed', 'confirmed', 'finalized']);
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_TX_BYTES = 1232; // Solana packet limit

/** A signed wire transaction in base64: at least one non-empty signature, within the packet limit. */
function isSignedTxB64(s) {
  if (typeof s !== 'string' || s.length < 140 || s.length > 1644 || s.length % 4 !== 0 || !B64.test(s)) return false;
  const buf = Buffer.from(s, 'base64');
  if (buf.length < 100 || buf.length > MAX_TX_BYTES) return false;
  const nSigs = buf[0];
  if (!nSigs || nSigs & 0x80 || buf.length < 1 + nSigs * 64 + 4) return false;
  return buf.subarray(1, 65).some((b) => b !== 0);
}

export const PUBLIC_UPSTREAMS = ['https://api.mainnet-beta.solana.com', 'https://solana-rpc.publicnode.com'];

export function solRpcUpstreams(cfg = config) {
  const own = String(cfg?.liquidity?.solanaRpcUrl || cfg?.solanaRpcUrl || process.env.SOLANA_RPC_URL || process.env.GROM_SOLANA_RPC || '').trim();
  const list = own ? [own, ...PUBLIC_UPSTREAMS] : [...PUBLIC_UPSTREAMS];
  return [...new Set(list)];
}

class BadRequest extends Error {
  constructor(msg) { super(msg); this.status = 400; }
}

/**
 * Check a request body and return the exact params to forward (or throw BadRequest).
 * @returns {{ method: string, params: any[], ttlMs: number }}
 */
export function normalizeSolRpcRequest(body) {
  const method = String(body?.method || '');
  const p = Array.isArray(body?.params) ? body.params : [];
  const commitmentOf = (o, dflt) => (o && COMMITMENTS.has(o.commitment) ? o.commitment : dflt);
  if (method === 'getBalance') {
    if (!isAddr(p[0])) throw new BadRequest('bad address');
    return { method, params: [p[0], { commitment: commitmentOf(p[1], 'confirmed') }], ttlMs: 10_000 };
  }
  if (method === 'getTokenAccountsByOwner') {
    if (!isAddr(p[0])) throw new BadRequest('bad owner');
    const f = p[1] || {};
    let filter;
    if (isAddr(f.mint) && f.programId == null) filter = { mint: f.mint };
    else if (TOKEN_PROGRAMS.has(f.programId) && f.mint == null) filter = { programId: f.programId };
    else throw new BadRequest('bad filter');
    return {
      method,
      params: [p[0], filter, { encoding: 'jsonParsed', commitment: commitmentOf(p[2], 'confirmed') }],
      ttlMs: 10_000,
    };
  }
  if (method === 'getSignatureStatuses') {
    const sigs = p[0];
    if (!Array.isArray(sigs) || !sigs.length || sigs.length > 20 || !sigs.every(isSig)) throw new BadRequest('bad signatures');
    return { method, params: [sigs, { searchTransactionHistory: !!p[1]?.searchTransactionHistory }], ttlMs: 1500 };
  }
  if (method === 'sendTransaction') {
    if (!isSignedTxB64(p[0])) throw new BadRequest('bad transaction');
    return {
      method,
      params: [p[0], { encoding: 'base64', skipPreflight: false, preflightCommitment: 'confirmed', maxRetries: 3 }],
      ttlMs: 0,
    };
  }
  throw new BadRequest('method not allowed');
}

const RETRY_STATUS = (s) => s === 403 || s === 429 || s >= 500;
/* A send's own error text (e.g. «compute units limit») is the node's answer, not a busy node: codes only. */
const BUSY_CODE = (e) => e && (e.code === 429 || e.code === 403 || e.code === -32005);
const BUSY_RPC = (e) => e && (e.code === 429 || e.code === 403 || e.code === -32005 || /rate|limit|forbidden|busy/i.test(String(e.message || '')));

/** Ask the upstreams in order; returns the JSON-RPC answer of the first one that is usable. */
export async function solRpcCall(method, params, { upstreams = solRpcUpstreams(), fetchImpl = fetch, timeoutMs = 8000 } = {}) {
  let lastErr = null;
  for (const url of upstreams) {
    try {
      const r = await fetchImpl(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json', accept: 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (RETRY_STATUS(r.status)) { lastErr = new Error(`rpc ${r.status}`); continue; }
      const j = await r.json();
      if (j?.error && (method === 'sendTransaction' ? BUSY_CODE(j.error) : BUSY_RPC(j.error))) { lastErr = new Error(`rpc ${j.error.code}`); continue; }
      if (!j || (j.result === undefined && !j.error)) { lastErr = new Error('rpc empty'); continue; }
      return j.error ? { error: { code: j.error.code, message: String(j.error.message || '').slice(0, 300) } } : { result: j.result };
    } catch (e) {
      lastErr = e;
    }
  }
  const err = new Error('solana rpc unavailable' + (lastErr ? `: ${lastErr.message}` : ''));
  err.status = 502;
  throw err;
}

const cache = new Map(); // key → { at, ttl, value }
const inflight = new Map();
const MAX_CACHE = 2000;

export function resetSolRpcCache() { cache.clear(); inflight.clear(); }

/** Checked + cached call for one request body → { jsonrpc, id, result | error }. */
export async function handleSolRpc(body, opts = {}) {
  const { method, params, ttlMs } = normalizeSolRpcRequest(body);
  const id = Number.isSafeInteger(body?.id) ? body.id : 1;
  const key = method + ':' + JSON.stringify(params);
  const now = Date.now();
  const hit = cache.get(key);
  if (hit && now - hit.at < hit.ttl) return { jsonrpc: '2.0', id, ...hit.value };
  let p = inflight.get(key);
  if (!p) {
    p = solRpcCall(method, params, opts).then((value) => {
      if (!value.error && ttlMs > 0) {
        if (cache.size >= MAX_CACHE) {
          for (const [k, v] of cache) if (Date.now() - v.at >= v.ttl) cache.delete(k);
          if (cache.size >= MAX_CACHE) cache.delete(cache.keys().next().value);
        }
        cache.set(key, { at: Date.now(), ttl: ttlMs, value });
      }
      return value;
    }).finally(() => inflight.delete(key));
    inflight.set(key, p);
  }
  const value = await p;
  return { jsonrpc: '2.0', id, ...value };
}

/** Express handler: POST /api/wallet/sol-rpc { method, params } */
export async function solRpcRoute(req, res) {
  try {
    const out = await handleSolRpc(req.body || {});
    res.set('Cache-Control', 'no-store');
    res.json(out);
  } catch (e) {
    const status = Number(e.status) || 500;
    res.status(status).json({ jsonrpc: '2.0', id: 1, error: { code: status, message: status === 400 ? e.message : 'solana rpc unavailable' } });
  }
}
