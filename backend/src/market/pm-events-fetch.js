/**
 * Gamma `/events` requests of the prediction catalog — shared by the parse worker (pm-events-worker.js), which does
 * them normally, and the main thread, which does them only when the worker is unavailable (07.12).
 */
export const PM_EVENTS_URL = 'https://gamma-api.polymarket.com/events';
export const PM_UA = { Accept: 'application/json', 'User-Agent': 'grom-exchange/1.0' };
/* 07.12: one Gamma page of 100 events is up to ~18 MB (sports games carry hundreds of markets); parsing it on
 * the single Node thread froze the server ~1 s, and the refresh did this for 61 pages × 4 languages every 90 s.
 * Requests are now cut into chunks of 20 events (each parsed separately, I/O in between; the heaviest chunk, the
 * top 20, is ~8 MB), the top 200 events refresh every 90 s and the full catalog (all volume pages + leagues and
 * topics) every 10 min — about 30× less JSON per hour. */
export const PREDICT_CHUNK = 20;

/**
 * Same result as one Gamma request, fetched in chunks of PREDICT_CHUNK events (see PREDICT_CHUNK).
 * getChunk(params, timeout) → events of one chunk (the main thread and the worker each pass their own).
 */
export async function fetchPmEventsPageWith(getChunk, params, timeout = 10000) {
  const limit = Number(params?.limit) || 0;
  if (!(limit > PREDICT_CHUNK)) {
    try { return await getChunk(params, timeout); } catch (_) { return []; }
  }
  const base = Number(params.offset) || 0;
  const out = [];
  for (let off = 0; off < limit; off += PREDICT_CHUNK) {
    const size = Math.min(PREDICT_CHUNK, limit - off);
    let batch;
    try {
      batch = await getChunk({ ...params, limit: size, offset: base + off }, timeout);
    } catch (_) {
      break; // keep what came; the next refresh fills the rest
    }
    out.push(...batch);
    if (batch.length < size) break;
  }
  return out;
}

/** What fillPredictCatalog marks as still listed for each event: id, pm_<id>, slug, pm_<slug>. */
export function pmSeenKeys(events) {
  const out = [];
  for (const ev of Array.isArray(events) ? events : []) {
    const id = String(ev?.id || '');
    const slug = String(ev?.slug || '');
    if (id) out.push(id, 'pm_' + id);
    if (slug) out.push(slug, 'pm_' + slug);
  }
  return out;
}
