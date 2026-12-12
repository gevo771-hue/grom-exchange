-- Referral rewards (owner, 12.12): the inviter earns 50 % of GROM's confirmed fee on the swaps of the
-- wallets they invited, with no time limit. Rewards are computed from the confirmed fills ledger
-- (dimension_fills); this table only records what the owner has already paid out, so
-- pending = earned - paid. Paying is done by the owner from their own wallet, never by the server.
BEGIN;

CREATE TABLE IF NOT EXISTS referral_payouts (
  id          BIGSERIAL PRIMARY KEY,
  user_id     UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  amount_usd  NUMERIC(20, 6) NOT NULL CHECK (amount_usd > 0),
  chain       TEXT,
  tx_hash     TEXT,
  note        TEXT,
  created_by  UUID,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_referral_payouts_user ON referral_payouts (user_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS uq_referral_payouts_tx
  ON referral_payouts (chain, lower(tx_hash)) WHERE tx_hash IS NOT NULL AND tx_hash <> '';

-- Fills are matched to invitees by wallet.
CREATE INDEX IF NOT EXISTS idx_dimension_fills_wallet_confirmed
  ON dimension_fills (wallet_address, executed_at) WHERE status = 'confirmed';

COMMIT;
