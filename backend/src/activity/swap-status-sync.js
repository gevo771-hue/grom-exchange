/**
 * Server-side completion check for swaps (owner, 02.12): the USDT → IDOL swap Arbitrum → BNB Chain
 * finished (LI.FI DONE via Mayan) but the admin kept «bridging», because only the visitor's browser
 * reported progress and it was closed before the bridge finished.
 *
 * Every 2 minutes (leader only) swaps still waiting (submitted / source_confirmed / bridging / pending,
 * last 7 days, with a transaction hash) are looked up in LI.FI GET /v1/status:
 *   DONE   → status 'done', detail.lifiStatus 'DONE' (+ substatus, tool, received token and USD)
 *   FAILED → status 'failed', detail.lifiStatus 'FAILED'
 *   PENDING / NOT_FOUND → only detail.lifiStatus and the check time (NOT_FOUND = not a LI.FI route,
 *            re-checked at most every 30 minutes).
 * Every 15 minutes the LI.FI analytics ledger (DONE transfers of integrator grom-exchange) is synced
 * into dimension_fills with no coverage window, so the admin can show GROM's confirmed fee.
 * Read-only towards the chain: it never signs, sends or changes anything outside our database.
 */
import { query as dbQuery } from '../db/pool.js';
import logger from '../utils/logger.js';
import { bgJobStart } from '../utils/loop-watch.js';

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

/** One pass over waiting swaps. Returns counts; never throws. */
export async function checkWaitingSwaps({ query = dbQuery, getStatus = fetchLifiStatus, now = () => new Date() } = {}) {
  const out = { checked: 0, done: 0, failed: 0, waiting: 0, errors: 0 };
  let rows = [];
  try {
    ({ rows } = await query(
      `SELECT id, tx_hash, status, detail
         FROM user_activity
        WHERE product = 'swap'
          AND lower(coalesce(status, '')) = ANY($1::text[])
          AND tx_hash IS NOT NULL
          AND created_at > NOW() - INTERVAL '7 days'
          AND (detail->>'lifiCheckedAt' IS NULL
               OR (detail->>'lifiCheckedAt')::timestamptz <
                  NOW() - CASE WHEN detail->>'lifiStatus' = 'NOT_FOUND' THEN INTERVAL '30 minutes' ELSE INTERVAL '2 minutes' END)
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
      if (r.done || r.failed) logger.info(r, 'swap status: updated from LI.FI');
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
