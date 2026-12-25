/**
 * Server-side completion check for swaps (owner, 02.12): the USDT → IDOL swap Arbitrum → BNB Chain
 * finished (LI.FI DONE via Mayan) but the admin kept «bridging», because only the visitor's browser
 * reported progress and it was closed before the bridge finished.
 *
 * Every 2 minutes (leader only) swaps still waiting (submitted / source_confirmed / bridging / pending,
 * with a transaction hash) are looked up; after 7 days twice a day, up to 120 days (25.12: swaps left waiting
 * before this check existed stayed «bridging» for good). They are looked up in LI.FI GET /v1/status:
 *   DONE   → status 'done', detail.lifiStatus 'DONE' (+ substatus, tool, received token and USD)
 *   FAILED → status 'failed', detail.lifiStatus 'FAILED'
 *   PENDING / NOT_FOUND → only detail.lifiStatus and the check time (NOT_FOUND = not a LI.FI route,
 *            re-checked at most every 30 minutes).
 * A route LI.FI does not know may be Squid over Axelar (owner, 25.12: IDOL → ETH arrived, History said «bridging»).
 * Axelar names the destination transaction, and Squid's own event in its receipt says how the swap ended:
 *   CrossMulticallExecuted → 'done', CrossMulticallFailed → 'partial' (the bridged token was returned instead).
 * Every 15 minutes the LI.FI analytics ledger (DONE transfers of integrator grom-exchange) is synced
 * into dimension_fills with no coverage window, so the admin can show GROM's confirmed fee.
 * Read-only towards the chain: it never signs, sends or changes anything outside our database.
 */
import { query as dbQuery } from '../db/pool.js';
import logger from '../utils/logger.js';
import { bgJobStart } from '../utils/loop-watch.js';
import { fetchAxelarGmpStatus } from '../market/axelar-gmp.js';
import { EVM_RPC, rpc } from './guest-tx-verify.js';

export const LIFI_STATUS_URL = 'https://li.quest/v1/status';
export const WAITING_STATUSES = ['submitted', 'source_confirmed', 'bridging', 'pending'];
const LIFI_API_KEY = String(process.env.LIFI_API_KEY || '').trim();
const BATCH = 25;

const isTxHash = (h) => /^0x[0-9a-fA-F]{64}$/.test(h) || /^[1-9A-HJ-NP-Za-km-z]{64,88}$/.test(h);
const dec = (v) => (v == null ? null : /^\d+(\.\d+)?$/.test(String(v)) ? String(v) : null);

/** Raw integer token amount → decimal string («3865091380000000000», 18 → «3.86509138»). */
export function unitsToDecimal(raw, decimals) {
  const s = String(raw ?? '');
  const d = Number(decimals);
  if (!/^\d+$/.test(s) || !Number.isInteger(d) || d < 0 || d > 36) return null;
  const pad = s.padStart(d + 1, '0');
  const whole = pad.slice(0, pad.length - d).replace(/^0+(?=\d)/, '');
  const frac = d ? pad.slice(pad.length - d).replace(/0+$/, '') : '';
  return frac ? `${whole}.${frac}` : whole;
}

/** LI.FI /v1/status payload → { status, patch } for user_activity, or null when nothing changes. */
export function mapLifiStatus(j, nowIso = new Date().toISOString()) {
  const st = String(j?.status || '').toUpperCase();
  const base = { lifiCheckedAt: nowIso };
  if (!st) return { status: null, patch: { ...base, lifiStatus: 'UNKNOWN' } };
  const patch = { ...base, lifiStatus: st };
  if (j.substatus) patch.lifiSubstatus = String(j.substatus).slice(0, 40);
  if (j.tool) patch.lifiTool = String(j.tool).slice(0, 40);
  if (st === 'DONE') {
    const rcv = j.receiving || {};
    const tok = rcv.token || {};
    const amount = unitsToDecimal(rcv.amount, tok.decimals);
    if (tok.symbol) patch.receivedSym = String(tok.symbol).slice(0, 40);
    if (amount) patch.receivedAmount = amount;
    if (dec(rcv.amountUSD)) patch.receivedUsd = dec(rcv.amountUSD);
    if (Number(rcv.chainId) > 0) patch.receivedChainId = Number(rcv.chainId);
    if (Number(rcv.timestamp) > 0) patch.receivedAt = new Date(Number(rcv.timestamp) * 1000).toISOString();
    if (dec(j.sending?.amountUSD)) patch.sentUsd = dec(j.sending.amountUSD);
    return { status: 'done', patch };
  }
  if (st === 'FAILED' || st === 'INVALID') return { status: 'failed', patch };
  return { status: null, patch }; // PENDING, NOT_FOUND
}

async function fetchLifiStatus(txHash, { fromChain } = {}) {
  const url = new URL(LIFI_STATUS_URL);
  url.searchParams.set('txHash', txHash);
  if (Number(fromChain) > 0) url.searchParams.set('fromChain', String(Number(fromChain)));
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 12_000);
  try {
    const r = await fetch(url, {
      headers: { accept: 'application/json', 'user-agent': 'GROM-swap-status/1.0', ...(LIFI_API_KEY ? { 'x-lifi-api-key': LIFI_API_KEY } : {}) },
      signal: ctrl.signal,
    });
    if (r.status === 404) return { status: 'NOT_FOUND' };
    if (r.status === 429) throw Object.assign(new Error('lifi_rate_limited'), { code: 'rate_limited' });
    if (!r.ok) throw new Error('lifi_status_http_' + r.status);
    return await r.json();
  } finally {
    clearTimeout(t);
  }
}

const SQUID_DONE = '0x7c3aa10c5d96985be6de7d2e6fa79bdef95a95a9cb272f4113b3fe1ca89fedae'; // CrossMulticallExecuted(bytes32)
const SQUID_PARTIAL = '0xdd7b1484db8d21f4fbda2407f2920037dc379dd66e18b0851aa9d6c14ef493b9'; // CrossMulticallFailed(bytes32,bytes,address)
const same = (a, b) => typeof a === 'string' && typeof b === 'string' && a.toLowerCase() === b.toLowerCase();

/** Destination receipt → 'done' | 'partial' | null. The event must come from Squid's router and carry this swap's payload hash. */
export function classifySquidReceipt(receipt, gmp) {
  if (!receipt || !same(receipt.transactionHash, gmp?.destinationTxHash) || !same(receipt.to, gmp?.routerAddress)
    || receipt.status !== '0x1' || !Array.isArray(receipt.logs)) return null;
  const mine = receipt.logs.filter((l) => l?.removed !== true && same(l?.address, gmp.routerAddress) && same(l?.topics?.[1], gmp.payloadHash));
  const done = mine.some((l) => same(l.topics[0], SQUID_DONE));
  const partial = mine.some((l) => same(l.topics[0], SQUID_PARTIAL));
  return done === partial ? null : done ? 'done' : 'partial';
}

const fetchReceipt = (chainId, txHash) => (EVM_RPC[chainId] ? rpc(EVM_RPC[chainId], 'eth_getTransactionReceipt', [txHash]) : null);

/** Squid over Axelar → { status, patch }, or null when Axelar does not know the transaction. */
export async function squidOutcome(txHash, { getGmp = fetchAxelarGmpStatus, getReceipt = fetchReceipt } = {}) {
  const gmp = await getGmp(txHash);
  if (!gmp?.found) return null;
  const patch = { squidStatus: 'PENDING' };
  if (!gmp.bridgeExecuted || !same(gmp.sourceTxHash, txHash)) return { status: null, patch };
  const status = classifySquidReceipt(await getReceipt(gmp.destinationChainId, gmp.destinationTxHash), gmp);
  if (!status) return { status: null, patch };
  return { status, patch: { squidStatus: status === 'done' ? 'DONE' : 'PARTIAL', destTxHash: gmp.destinationTxHash, receivedChainId: gmp.destinationChainId } };
}

/** Same-network swap through an aggregator LI.FI does not know (KyberSwap, Velora): its own receipt is the result. */
export async function sameChainOutcome(txHash, detail, { getReceipt = fetchReceipt } = {}) {
  const from = Number(detail?.fromChainId || detail?.chainId || detail?.chain);
  if (!(from > 0) || from !== Number(detail?.toChainId)) return null;
  const rc = await getReceipt(from, txHash);
  if (!rc || !same(rc.transactionHash, txHash)) return null;
  return rc.status === '0x1' ? { status: 'done', patch: { receiptStatus: 'ok' } } : rc.status === '0x0' ? { status: 'failed', patch: { receiptStatus: 'reverted' } } : null;
}

/** One pass over waiting swaps. Returns counts; never throws. */
export async function checkWaitingSwaps({ query = dbQuery, getStatus = fetchLifiStatus, getSquid = squidOutcome, getSameChain = sameChainOutcome, now = () => new Date() } = {}) {
  const out = { checked: 0, done: 0, failed: 0, partial: 0, waiting: 0, errors: 0 };
  let rows = [];
  try {
    ({ rows } = await query(
      `SELECT id, tx_hash, status, detail
         FROM user_activity
        WHERE product = 'swap'
          AND lower(coalesce(status, '')) = ANY($1::text[])
          AND tx_hash IS NOT NULL
          AND created_at > NOW() - INTERVAL '120 days'
          AND (detail->>'lifiCheckedAt' IS NULL
               OR (detail->>'lifiCheckedAt')::timestamptz <
                  NOW() - CASE WHEN created_at < NOW() - INTERVAL '7 days' THEN INTERVAL '12 hours'
                                WHEN detail->>'lifiStatus' = 'NOT_FOUND' AND detail->>'squidStatus' IS NULL
                                  AND created_at < NOW() - INTERVAL '20 minutes' THEN INTERVAL '30 minutes' ELSE INTERVAL '2 minutes' END)
        ORDER BY created_at DESC
        LIMIT ${BATCH}`,
      [WAITING_STATUSES]
    ));
  } catch (err) {
    logger.warn({ err: err.message }, 'swap status: select failed');
    return { ...out, errors: 1 };
  }
  for (const row of rows) {
    const hash = String(row.tx_hash || '').trim();
    if (!isTxHash(hash)) continue;
    let j;
    try {
      j = await getStatus(hash, { fromChain: row.detail?.fromChainId });
    } catch (err) {
      out.errors += 1;
      if (err.code === 'rate_limited') break;
      continue;
    }
    const m = mapLifiStatus(j, now().toISOString());
    if (!m.status && m.patch.lifiStatus === 'NOT_FOUND' && /^0x/.test(hash)) {
      try {
        const s = (await getSquid(hash)) || (await getSameChain(hash, row.detail));
        if (s) { m.status = s.status; Object.assign(m.patch, s.patch); }
      } catch (_) { out.errors += 1; } // Axelar or the RPC did not answer: the next pass asks again
    }
    out.checked += 1;
    try {
      if (m.status) {
        await query(
          `UPDATE user_activity SET status = $2, detail = COALESCE(detail, '{}'::jsonb) || $3::jsonb WHERE id = $1`,
          [row.id, m.status, JSON.stringify(m.patch)]
        );
        out[m.status] += 1;
      } else {
        await query(
          `UPDATE user_activity SET detail = COALESCE(detail, '{}'::jsonb) || $2::jsonb WHERE id = $1`,
          [row.id, JSON.stringify(m.patch)]
        );
        out.waiting += 1;
      }
    } catch (err) {
      out.errors += 1;
      logger.warn({ err: err.message }, 'swap status: update failed');
    }
  }
  return out;
}

/** Leader-only timers. Returns a stop function. */
export function startSwapStatusSync({ intervalMs = 120_000, ledgerEveryMs = 15 * 60_000, syncLedger, checkTxs } = {}) {
  let busy = false;
  let lastLedger = 0;
  const tick = async () => {
    if (busy) return;
    busy = true;
    const jobDone = bgJobStart('статусы свопов');
    try {
      const r = await checkWaitingSwaps();
      if (r.done || r.failed || r.partial) logger.info(r, 'swap status: updated');
      /* 12.12: hashes sent by browsers are looked up on chain before the admin counts the swap. */
      try {
        const runCheck = checkTxs || (await import('./swap-tx-check.js')).checkSwapTxs;
        const c = await runCheck();
        if (!checkTxs) await (await import('./swap-tx-check.js')).fillSolanaSigners();
        if (c.ok || c.fake) logger.info(c, 'swap tx check: hashes looked up on chain');
      } catch (err) {
        logger.warn({ err: err.message }, 'swap tx check failed');
      }
      if (Date.now() - lastLedger >= ledgerEveryMs) {
        lastLedger = Date.now();
        try {
          const run = syncLedger || (await import('../dimensions/lifi-sync.js')).syncLifiDimensionFills;
          const res = await run({});
          if (res?.upserted) logger.info({ upserted: res.upserted, fetched: res.fetched }, 'swap status: LI.FI ledger synced');
        } catch (err) {
          logger.warn({ err: err.message }, 'swap status: LI.FI ledger sync failed');
        }
      }
    } finally {
      busy = false;
      jobDone();
    }
  };
  const first = setTimeout(tick, 45_000);
  const timer = setInterval(tick, intervalMs);
  if (first.unref) first.unref();
  if (timer.unref) timer.unref();
  return () => { clearTimeout(first); clearInterval(timer); };
}
