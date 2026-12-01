import { randomUUID } from 'node:crypto';
import { query } from '../db/pool.js';
import logger from '../utils/logger.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function normalizeVisitorId(raw) {
  const s = String(raw || '').trim();
  return UUID_RE.test(s) ? s.toLowerCase() : randomUUID();
}

/** Never throws — analytics must not break the app. */
export async function logSitePageview({ visitorKey, page, userId = null, wallet = null, source = null }) {
  if (!visitorKey) return;
  try {
    /* First view of a browser session carries where it came from (admin «Трафик», migration 037).
     * If the columns are missing (migration not applied yet) the plain row below is still written. */
    if (source && source.entry) {
      const base = [
        visitorKey,
        String(page || 'unknown').slice(0, 64),
        userId || null,
        wallet ? String(wallet).toLowerCase() : null,
        source.path || null,
        source.refHost || null,
        source.utmSource || null,
        source.utmMedium || null,
        source.utmCampaign || null,
        source.country || null,
        source.device || null,
      ];
      /* net_hash: migration 040 (01.12). Until it is applied the row is written without it. */
      const attempts = source.netHash
        ? [
          [`INSERT INTO site_pageviews (visitor_key, page, user_id, wallet_address,
                                        path, ref_host, utm_source, utm_medium, utm_campaign, country, device, is_entry, net_hash)
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE, $12)`, [...base, String(source.netHash).slice(0, 32)]],
        ]
        : [];
      attempts.push([`INSERT INTO site_pageviews (visitor_key, page, user_id, wallet_address,
                                       path, ref_host, utm_source, utm_medium, utm_campaign, country, device, is_entry)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, TRUE)`, base]);
      for (const [sql, params] of attempts) {
        try {
          await query(sql, params);
          return;
        } catch (err) {
          logger.warn({ err: err.message, page }, 'site_pageview source log failed');
        }
      }
    }
    await query(
      `INSERT INTO site_pageviews (visitor_key, page, user_id, wallet_address)
       VALUES ($1, $2, $3, $4)`,
      [
        visitorKey,
        String(page || 'unknown').slice(0, 64),
        userId || null,
        wallet ? String(wallet).toLowerCase() : null,
      ]
    );
  } catch (err) {
    logger.warn({ err: err.message, page }, 'site_pageview log failed');
  }
}

/**
 * Owner's browser (signed in with an admin wallet): its visits stay in site_pageviews but the admin
 * counters leave them out (owner, 01.12). Never throws; a missing table (migration 040) is ignored.
 */
export async function markOwnVisitor(visitorKey, reason = 'admin') {
  if (!visitorKey || !UUID_RE.test(String(visitorKey))) return false;
  try {
    await query(
      `INSERT INTO analytics_own_visitors (visitor_key, reason) VALUES ($1, $2)
       ON CONFLICT (visitor_key) DO NOTHING`,
      [String(visitorKey).toLowerCase(), String(reason || 'admin').slice(0, 32)]
    );
    return true;
  } catch (err) {
    logger.warn({ err: err.message }, 'own visitor mark failed');
    return false;
  }
}

export default logSitePageview;
