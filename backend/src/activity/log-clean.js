/**
 * Cleaning of client trade records (owner, 12.12: «чтобы такое не появлялось в админке»).
 *
 * On 12.12 three fresh wallets (no transactions anywhere) signed in and sent /api/activity/log records of swaps
 * that never happened: ETH → USDT 1 000 000 with no hash, a made-up hash, and «<svg/onload=alert(1)>» as the token.
 * The admin escaped the text, but counted the rows as successful swaps. A record is a browser's message, so:
 *   - action, status and the hash must have a known shape (anything else is refused);
 *   - token symbols, chain ids, amounts and the dollar estimate are kept only when they look real;
 *     anything dropped is listed in detail.cleaned so the admin can show the record was tampered with.
 * Whether the swap happened is decided later by the server (swap-tx-check.js), never by this record.
 */

export const ACTION_RE = /^[a-z0-9][a-z0-9_.:-]{0,63}$/i;
export const STATUS_RE = /^[a-z][a-z_]{0,31}$/i;
export const TX_HASH_RE = /^(?:0x[0-9a-fA-F]{64}|hl:\d{1,20}|[1-9A-HJ-NP-Za-km-z]{64,88})$/;
/* Letters, digits and the signs real tickers use (USDC.e, USD₮0, WBTC-B, $WIF, FDUSD+, PURR/USDC, «1» for unknown);
 * never markup characters such as < > " ' & = or a backtick. */
const SYMBOL_RE = /^[\p{L}\p{N}$][\p{L}\p{N}._+$₮\-/#() ]{0,23}$/u;
const SYMBOL_KEYS = ['from', 'to', 'fromSym', 'toSym', 'amountAsset', 'sizeAsset', 'receivedSym'];
const CHAIN_KEYS = ['fromChainId', 'toChainId', 'chainId', 'chain_id'];
/* detail.chain is a chain id for swaps («1») and a name for Hyperliquid («hyperliquid»). */
const CHAIN_NAME_RE = /^(?:\d{1,20}|[a-z][a-z0-9 _-]{0,31})$/i;
const AMOUNT_KEYS = ['amt', 'amtNum', 'amount', 'size', 'sz', 'price', 'px'];
/* A single swap on GROM above $10M is not believable from a browser message. */
export const MAX_USD = 10_000_000;
const MAX_AMOUNT = 1e15;

const isPlainDecimal = (v) => (typeof v === 'number' && Number.isFinite(v))
  || (typeof v === 'string' && v.length <= 40 && /^(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(v.trim()));

export function cleanSymbol(v) {
  if (v == null || v === '') return { ok: true, value: v };
  const s = String(v).trim();
  return SYMBOL_RE.test(s) ? { ok: true, value: s } : { ok: false };
}

/** → { detail, cleaned: string[] } — never throws; the original object is not changed. */
export function cleanTradeDetail(detail) {
  const out = detail && typeof detail === 'object' && !Array.isArray(detail) ? { ...detail } : {};
  const cleaned = [];
  for (const k of SYMBOL_KEYS) {
    if (!(k in out)) continue;
    if (typeof out[k] !== 'string' && out[k] != null) { delete out[k]; cleaned.push(k); continue; }
    const r = cleanSymbol(out[k]);
    if (!r.ok) { out[k] = '?'; cleaned.push(k); } else if (r.value != null) out[k] = r.value;
  }
  for (const k of CHAIN_KEYS) {
    if (!(k in out) || out[k] == null || out[k] === '') continue;
    const n = Number(out[k]);
    if (!(Number.isSafeInteger(n) && n > 0) || (typeof out[k] === 'string' && !/^\d{1,20}$/.test(out[k].trim()))) {
      delete out[k]; cleaned.push(k);
    }
  }
  if ('chain' in out && out.chain != null && out.chain !== '') {
    const c = String(out.chain).trim();
    if (!(typeof out.chain === 'string' || typeof out.chain === 'number') || !CHAIN_NAME_RE.test(c)) { delete out.chain; cleaned.push('chain'); }
  }
  for (const k of AMOUNT_KEYS) {
    if (!(k in out) || out[k] == null || out[k] === '') continue;
    if (!isPlainDecimal(out[k]) || !(Number(out[k]) >= 0) || Number(out[k]) > MAX_AMOUNT) { delete out[k]; cleaned.push(k); }
  }
  if ('usd' in out && out.usd != null) {
    const n = Number(out.usd);
    if (!isPlainDecimal(out.usd) || !(n >= 0) || n > MAX_USD) { delete out.usd; cleaned.push('usd'); }
  }
  /* Only the server writes these (swap-status-sync.js, guest log, swap-tx-check.js). */
  for (const k of ['lifiStatus', 'lifiCheckedAt', 'sentUsd', 'receivedUsd', 'receivedAmount', 'guest_verified', 'verified_chain_id',
    'tx_check', 'tx_check_at', 'tx_check_tries', 'tx_check_chain', 'sol_wallet', 'cleaned']) {
    if (k in out) { delete out[k]; cleaned.push(k); }
  }
  if (cleaned.length) out.cleaned = cleaned.slice(0, 20);
  return { detail: out, cleaned };
}

const TEXT_MAX = 800;
const DETAIL_KEYS_MAX = 60;
/* Markup never belongs in an error report: < and > become ‹ and ›, control characters go, long text is cut. */
const plainText = (v) => String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').replace(/</g, '‹').replace(/>/g, '›').slice(0, TEXT_MAX);

function plainValue(v, depth) {
  if (v == null || typeof v === 'boolean') return v;
  if (typeof v === 'number') return Number.isFinite(v) ? v : undefined;
  if (typeof v === 'string') return plainText(v);
  if (typeof v !== 'object' || depth >= 3) return undefined;
  if (Array.isArray(v)) return v.slice(0, 20).map((x) => plainValue(x, depth + 1)).filter((x) => x !== undefined);
  return Object.fromEntries(Object.entries(v).slice(0, DETAIL_KEYS_MAX)
    .filter(([k]) => /^[\w.$-]{1,48}$/.test(k) && k !== '__proto__')
    .map(([k, x]) => [k, plainValue(x, depth + 1)]).filter(([, x]) => x !== undefined));
}

/**
 * Error report from a browser (/activity/issue), 22.12: anyone can send one without signing in, so pair, network and
 * amounts follow the same rules as deal records, and every other text is kept as plain text without markup.
 */
export function cleanIssueBody(body) {
  if (!ACTION_RE.test(String(body.action || ''))) return { ok: false, error: 'action' };
  const { detail } = cleanTradeDetail(plainValue(body.detail && typeof body.detail === 'object' ? body.detail : {}, 0));
  const next = { ...body, detail };
  for (const k of ['message', 'page', 'code']) if (typeof next[k] === 'string') next[k] = plainText(next[k]);
  if (next.wallet && !/^(?:0x[0-9a-fA-F]{40}|[1-9A-HJ-NP-Za-km-z]{25,64})$/.test(next.wallet)) delete next.wallet;
  return { ok: true, body: next };
}

/**
 * Whole /log body (already parsed by zod). → { ok: false, error } or { ok: true, body } with a cleaned copy.
 * Top-level amount/asset follow the same rules as the detail.
 */
export function cleanLogBody(body) {
  if (!ACTION_RE.test(String(body.action || ''))) return { ok: false, error: 'action' };
  if (body.status != null && body.status !== '' && !STATUS_RE.test(String(body.status))) return { ok: false, error: 'status' };
  if (body.tx_hash != null && body.tx_hash !== '' && !TX_HASH_RE.test(String(body.tx_hash))) return { ok: false, error: 'tx_hash' };
  const { detail, cleaned } = cleanTradeDetail(body.detail);
  const next = { ...body, detail };
  if (!body.tx_hash) delete next.tx_hash;
  if (next.asset != null) {
    const r = cleanSymbol(next.asset);
    if (!r.ok) { next.asset = '?'; cleaned.push('asset'); detail.cleaned = cleaned.slice(0, 20); } else next.asset = r.value;
  }
  if (next.amount != null && (!(next.amount >= 0) || next.amount > MAX_AMOUNT)) {
    delete next.amount; cleaned.push('amount'); detail.cleaned = cleaned.slice(0, 20);
  }
  return { ok: true, body: next };
}
