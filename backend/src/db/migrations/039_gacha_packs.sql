-- Packs (collectible card packs): one row per pack a wallet started on GROM.
-- Written by the backend only after the partner API answered; used for
-- «Мои карты» and admin stats.
CREATE TABLE IF NOT EXISTS gacha_packs (
  memo           TEXT PRIMARY KEY,
  wallet         TEXT NOT NULL,
  chain          TEXT NOT NULL,
  chain_id       INTEGER,
  network        TEXT NOT NULL DEFAULT 'mainnet',
  pack_type      TEXT NOT NULL,
  pack_name      TEXT,
  price_usd      NUMERIC(12, 2) NOT NULL,
  status         TEXT NOT NULL DEFAULT 'created',
  pay_tx         TEXT,
  rarity         TEXT,
  card_name      TEXT,
  card_image     TEXT,
  insured_value  NUMERIC(12, 2),
  buyback_usd    NUMERIC(12, 2),
  nft_address    TEXT,
  evm_token_id   TEXT,
  meta           JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  opened_at      TIMESTAMPTZ,
  sold_at        TIMESTAMPTZ,
  sold_tx        TEXT
);

CREATE INDEX IF NOT EXISTS gacha_packs_wallet_idx ON gacha_packs (lower(wallet), created_at DESC);
CREATE INDEX IF NOT EXISTS gacha_packs_created_idx ON gacha_packs (created_at DESC);
