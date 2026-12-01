-- Admin «Трафик» (owner, 01.12): «7 из США и 8 из Украины — с одного IP или с разных?» and
-- «не считать мои устройства и автотесты».
--   net_hash: keyed hash of the visitor's network (IPv4 address or IPv6 /64), written on the first
--             view of a browser session. The address itself is never stored.
--   analytics_own_visitors: browsers of the owner (signed in with an admin wallet). Their visits stay
--             in site_pageviews but are left out of the admin counters.
BEGIN;

ALTER TABLE site_pageviews
  ADD COLUMN IF NOT EXISTS net_hash TEXT;

CREATE TABLE IF NOT EXISTS analytics_own_visitors (
  visitor_key TEXT PRIMARY KEY,
  reason      TEXT NOT NULL DEFAULT 'admin',
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

COMMIT;
