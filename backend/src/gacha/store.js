/**
 * Packs — pack history per wallet (Postgres) + short-lived session state (memory).
 * A missing table (migration not run yet) never breaks a purchase: history is
 * best-effort, the memory copy covers the open pack.
 */
import { query } from '../db/pool.js';
import logger from '../utils/logger.js';

const SESSION_TTL_MS = 3 * 3600 * 1000;
const sessions = new Map();

export function rememberPack(memo, data) {
  const now = Date.now();
  for (const [k, v] of sessions) if (now - v.at > SESSION_TTL_MS) sessions.delete(k);
  sessions.set(memo, { ...data, at: now });
  if (sessions.size > 5000) sessions.delete(sessions.keys().next().value);
}

export function packSession(memo) {
  const s = sessions.get(memo);
  if (!s) return null;
  if (Date.now() - s.at > SESSION_TTL_MS) { sessions.delete(memo); return null; }
  return s;
}

let warned = false;
async function safe(sql, params) {
  try {
    return await query(sql, params);
  } catch (e) {
    if (!warned) { warned = true; logger.warn({ err: e.message }, '[gacha] history store unavailable'); }
    return null;
  }
}

export async function insertPack(row) {
  await safe(
    `INSERT INTO gacha_packs (memo, wallet, chain, chain_id, network, pack_type, pack_name, price_usd, meta)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9::jsonb)
     ON CONFLICT (memo) DO NOTHING`,
    [row.memo, row.wallet, row.chain, row.chainId || null, row.network, row.packType, row.packName || null, row.priceUsd, JSON.stringify(row.meta || {})],
  );
}

export async function markPaid(memo, payTx) {
  await safe(`UPDATE gacha_packs SET status = CASE WHEN status = 'created' THEN 'paid' ELSE status END, pay_tx = COALESCE($2, pay_tx) WHERE memo = $1`, [memo, payTx || null]);
}

export async function markOpened(memo, card) {
  await safe(
    `UPDATE gacha_packs SET status = CASE WHEN status IN ('created','paid') THEN 'opened' ELSE status END,
       opened_at = COALESCE(opened_at, NOW()), rarity = $2, card_name = $3, card_image = $4,
       insured_value = $5, buyback_usd = $6, nft_address = COALESCE($7, nft_address), evm_token_id = COALESCE($8, evm_token_id)
     WHERE memo = $1`,
    [memo, card.rarity || null, card.name || null, card.imageRaw || card.image || null, card.value ?? null, card.buyback ?? null, card.nftAddress || null, card.tokenId || null],
  );
}

export async function markSold(memo, tx) {
  await safe(`UPDATE gacha_packs SET status = 'sold', sold_at = COALESCE(sold_at, NOW()), sold_tx = COALESCE($2, sold_tx) WHERE memo = $1`, [memo, tx || null]);
}

export async function findPack(memo) {
  const r = await safe(`SELECT * FROM gacha_packs WHERE memo = $1`, [memo]);
  return r?.rows?.[0] || null;
}

export async function listPacks(wallet, limit = 60) {
  const r = await safe(
    `SELECT memo, chain, chain_id, network, pack_type, pack_name, price_usd, status, rarity, card_name, card_image,
            insured_value, buyback_usd, nft_address, evm_token_id, created_at, opened_at, sold_at
       FROM gacha_packs WHERE lower(wallet) = lower($1) AND status <> 'created'
      ORDER BY created_at DESC LIMIT $2`,
    [wallet, limit],
  );
  return r?.rows || [];
}
