-- Admin «Трафик» (28.11): where a visit came from. Filled only on the first page view of a browser
-- session (is_entry); funnel steps are rows with page 'evt:wallet' / 'evt:quote' / 'evt:swap'.
BEGIN;

ALTER TABLE site_pageviews
  ADD COLUMN IF NOT EXISTS path         TEXT,
  ADD COLUMN IF NOT EXISTS ref_host     TEXT,
  ADD COLUMN IF NOT EXISTS utm_source   TEXT,
  ADD COLUMN IF NOT EXISTS utm_medium   TEXT,
  ADD COLUMN IF NOT EXISTS utm_campaign TEXT,
  ADD COLUMN IF NOT EXISTS country      TEXT,
  ADD COLUMN IF NOT EXISTS device       TEXT,
  ADD COLUMN IF NOT EXISTS is_entry     BOOLEAN NOT NULL DEFAULT FALSE;

CREATE INDEX IF NOT EXISTS idx_site_pageviews_entry_created ON site_pageviews (created_at DESC) WHERE is_entry;
CREATE INDEX IF NOT EXISTS idx_site_pageviews_page_created ON site_pageviews (page, created_at DESC);

COMMIT;
