/**
 * Daily volume index (21.12, task TZ-PUBLIC-VOLUME-API): keeps /api/public/dimensions current without anyone
 * calling the admin sync by hand. LI.FI sync had not run since 15.09, so every day after that answered 503.
 *
 * Leader-only, checks every hour; a UTC day is indexed one hour after it ends (time for the site's swap
 * records to arrive). For each source it starts where its unbroken coverage since indexedFrom ends, so a
 * missed run or a new chain is caught up automatically:
 *   grom_routes    — every swap record created up to then gets an on-chain verdict (route-index.js);
 *   lifi_analytics — LI.FI transfers in windows of at most 30 days (LI.FI refuses > 90).
 * A failed step records nothing for that window, so the public API keeps answering 503 there, never zero.
 * GROM_DIMENSIONS_SYNC=0 turns the job off.
 */
import { query } from '../db/pool.js';
import { CHAIN_KEY_BY_ID, INDEXED_FROM, maxCoverableToSec } from './store.js';
import { syncLifiDimensionFills } from './lifi-sync.js';
import { checkPendingRouteSwaps, recordRoutesCoverage, ROUTES_SOURCE } from './route-index.js';

export const WINDOW_DAYS = 30;
export const SETTLE_MS = 60 * 60_000;
const DAY = 86400;

/** End of the unbroken ok coverage since indexedFrom for `source`, the earliest across ledger chains (unix s). */
export function contiguousEndSec(rows, source, chainIds = Object.keys(CHAIN_KEY_BY_ID).map(Number)) {
  const start = INDEXED_FROM.getTime();
  let minEnd = Infinity;
  for (const cid of chainIds) {
    const iv = (rows || [])
      .filter((r) => r.source === source && Number(r.chain_id) === cid)
      .map((r) => ({ from: new Date(r.covered_from).getTime(), to: new Date(r.covered_to).getTime() }))
      .filter((r) => Number.isFinite(r.from) && Number.isFinite(r.to) && r.to > r.from)
      .sort((a, b) => a.from - b.from);
    let cursor = start;
    for (const r of iv) {
      if (r.from > cursor) break;
      cursor = Math.max(cursor, r.to);
    }
    minEnd = Math.min(minEnd, cursor);
  }
  return Math.floor((Number.isFinite(minEnd) ? minEnd : start) / 1000);
}

/** [from, to) split into windows of at most `days` days. */
export function planWindows(fromSec, toSec, days = WINDOW_DAYS) {
  const out = [];
  for (let a = fromSec; a < toSec; a += days * DAY) out.push([a, Math.min(toSec, a + days * DAY)]);
  return out;
}

/** Last UTC day boundary that is at least SETTLE_MS in the past. */
export function indexTargetSec(nowMs = Date.now()) {
  const dayStart = maxCoverableToSec(nowMs);
  return nowMs >= dayStart * 1000 + SETTLE_MS ? dayStart : dayStart - DAY;
}

export async function runDailyIndex({
  db = query,
  nowMs = Date.now(),
  feeReceiver,
  lifiSync = syncLifiDimensionFills,
  routeCheck = checkPendingRouteSwaps,
  recordRoutes = recordRoutesCoverage,
  logger = null,
} = {}) {
  const target = indexTargetSec(nowMs);
  const { rows } = await db(
    `SELECT source, chain_id, covered_from, covered_to
       FROM dimension_index_coverage
      WHERE product = 'swap' AND status = 'ok'`
  );
  const out = { target: new Date(target * 1000).toISOString(), routes: null, lifi: [] };

  /* 1. Other routes: every swap record up to the target (+1 h for late records) gets a verdict. */
  const routesFrom = contiguousEndSec(rows, ROUTES_SOURCE);
  if (routesFrom < target) {
    if (!/^0x[0-9a-f]{40}$/i.test(String(feeReceiver || ''))) {
      out.routes = { skipped: 'no_fee_receiver' };
    } else {
      const res = await routeCheck({ db, beforeSec: target + SETTLE_MS / 1000, feeReceiver, nowMs });
      out.routes = { from: new Date(routesFrom * 1000).toISOString(), ...res };
      if (res.complete) {
        const cov = await recordRoutes({ fromSec: routesFrom, toSec: target, counts: res.counts, nowMs });
        out.routes.coverageFailures = cov.failures.length;
      }
    }
  }

  /* 2. LI.FI: from the end of its unbroken coverage, 30 days at a time; stop at the first failure. */
  const lifiFrom = contiguousEndSec(rows, 'lifi_analytics');
  for (const [a, b] of planWindows(lifiFrom, target)) {
    try {
      const r = await lifiSync({ fromTimestamp: a, toTimestamp: b, nowMs });
      out.lifi.push({ from: new Date(a * 1000).toISOString(), to: new Date(b * 1000).toISOString(), fetched: r.fetched, upserted: r.upserted });
    } catch (err) {
      out.lifi.push({ from: new Date(a * 1000).toISOString(), to: new Date(b * 1000).toISOString(), error: err.code || err.message });
      logger?.warn?.({ err: err.message, code: err.code, from: a, to: b }, 'dimensions: LI.FI sync window failed');
      break;
    }
  }
  return out;
}

/** Leader-only hourly timer. Returns a stop function. */
export function startDimensionsDailySync({ feeReceiver, logger = null, intervalMs = 60 * 60_000, firstDelayMs = 4 * 60_000 } = {}) {
  let busy = false;
  const tick = async () => {
    if (busy) return;
    busy = true;
    try {
      const r = await runDailyIndex({ feeReceiver, logger });
      if (r.routes || r.lifi.length) logger?.info?.(r, 'dimensions: daily index');
    } catch (err) {
      logger?.warn?.({ err: err.message }, 'dimensions: daily index failed');
    } finally {
      busy = false;
    }
  };
  const first = setTimeout(tick, firstDelayMs);
  const timer = setInterval(tick, intervalMs);
  if (first.unref) first.unref();
  if (timer.unref) timer.unref();
  return () => { clearTimeout(first); clearInterval(timer); };
}
