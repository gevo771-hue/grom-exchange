-- Referral rewards on every GROM fee (owner, 12.12: «реферал от всего, не только от свопа»).
-- dimension_fills already holds GROM's confirmed fee on LI.FI routes (swaps, stocks, Earn deposits).
-- This table holds the other fees GROM charges, each proven by the source itself:
--   swap_onchain : a swap on another route (Squid, Kyber, Paraswap) whose transaction shows GROM's
--                  fee reaching GROM's fee wallet on-chain;
--   hl_builder   : a Hyperliquid fill of an order placed through GROM that carried GROM's builder fee.
-- Rows with status 'no_fee' mark transactions already checked that carried no GROM fee, so they are
-- not looked up again; only status 'counted' feeds referral rewards. It never feeds DefiLlama numbers.
BEGIN;

CREATE TABLE IF NOT EXISTS referral_fee_events (
  id              BIGSERIAL PRIMARY KEY,
  source          TEXT NOT NULL CHECK (source IN ('swap_onchain', 'hl_builder')),
  ref             TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'counted' CHECK (status IN ('counted', 'no_fee')),
  wallet_address  TEXT NOT NULL,
  chain_id        INTEGER,
  volume_usd      NUMERIC(38, 18) NOT NULL DEFAULT 0 CHECK (volume_usd >= 0),
  fee_usd         NUMERIC(38, 18) NOT NULL DEFAULT 0 CHECK (fee_usd >= 0),
  executed_at     TIMESTAMPTZ NOT NULL,
  evidence        JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT uq_referral_fee_events UNIQUE (source, ref)
);

CREATE INDEX IF NOT EXISTS idx_referral_fee_events_wallet
  ON referral_fee_events (wallet_address, executed_at) WHERE status = 'counted';

COMMIT;
