-- Public volume index (21.12, task TZ-PUBLIC-VOLUME-API from marketing).
-- 1) LI.FI names Bitcoin 20000000000001, above INTEGER: chain ids become BIGINT in both ledger tables.
-- 2) dimension_route_checks: one final verdict per GROM swap record on another route (Velora, KyberSwap,
--    Squid…), so a day counts as indexed only when every swap recorded that day has been checked on-chain.
--    Only 'counted' swaps reach dimension_fills; the rest stay here with the reason, and are never summed.
BEGIN;

ALTER TABLE dimension_fills ALTER COLUMN chain_id TYPE BIGINT;
ALTER TABLE dimension_index_coverage ALTER COLUMN chain_id TYPE BIGINT;

CREATE TABLE IF NOT EXISTS dimension_route_checks (
  activity_id   BIGINT PRIMARY KEY,
  tx_hash       TEXT NOT NULL,
  chain_id      BIGINT,
  verdict       TEXT NOT NULL CHECK (verdict IN ('counted', 'not_grom', 'rejected', 'unverifiable', 'lifi')),
  evidence      JSONB NOT NULL DEFAULT '{}'::jsonb,
  checked_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_dimension_route_checks_tx ON dimension_route_checks (lower(tx_hash));

COMMIT;
