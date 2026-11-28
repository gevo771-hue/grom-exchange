/* Admin «с чистого листа» (owner, 28.11): every admin list, counter and chart starts at the
 * admin_epoch moment (migration 038). Older rows are kept in the database, only hidden here. */
import { query as dbQuery } from '../db/pool.js';

const TTL_MS = 60_000;
let cached = { at: 0, value: null };

/** Date of the admin start, or null when it is not set (then nothing is hidden). */
export async function adminEpoch(query = dbQuery, now = Date.now()) {
  if (cached.at && now - cached.at < TTL_MS) return cached.value;
  let value = null;
  try {
    const { rows } = await query(`SELECT value->>'at' AS at FROM admin_settings WHERE key = 'admin_epoch'`);
    const d = rows[0]?.at ? new Date(rows[0].at) : null;
    value = d && !Number.isNaN(d.getTime()) ? d : null;
  } catch {
    value = cached.value;
  }
  cached = { at: now, value };
  return value;
}

/** The later of a requested lower bound and the admin start. */
export function clampFrom(from, epoch) {
  if (!epoch) return from || null;
  if (!from) return epoch;
  return from < epoch ? epoch : from;
}

export function resetAdminEpochCache() {
  cached = { at: 0, value: null };
}
