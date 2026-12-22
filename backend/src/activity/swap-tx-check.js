/**
 * Server check of swap transaction hashes (owner, 12.12: «поддельные свопы в админке»).
 *
 * A signed-in wallet's swap record carries whatever hash its browser sent; on 12.12 a wallet with no
 * transactions sent a «completed» $100 swap with a hash that exists on no chain. Every 2 minutes (leader only,
 * from swap-status-sync.js) swap rows with a hash that nothing has confirmed yet (no LI.FI DONE, no guest
 * check) are looked up on chain:
 *   EVM 0x…64     → the transaction exists and its sender is the row's wallet (any chain we swap on)
 *                   → tx_check 'ok' (or 'reverted' when the receipt failed); another sender → 'sender_mismatch';
 *                   not found after 5 looks ≥ 2 min apart → 'not_found'.
 *   Solana sig    → exists and succeeded → 'ok' (an EVM wallet cannot be proven from a Solana signature);
 *                   failed → 'reverted'; not found after 5 looks → 'not_found'.
 *   anything else → 'unsupported'.
 * The admin counts a swap as done only with LI.FI DONE, a verified guest record or tx_check 'ok' (analytics.js).
 * Read-only: public RPCs only, it never signs or sends; it writes detail.tx_check* on the row and nothing else.
 */
import { query as dbQuery } from '../db/pool.js';
import logger from '../utils/logger.js';
import { checkEvmTx, checkSolanaSig, guestHashKind, solanaSigner } from './guest-tx-verify.js';

const BATCH = 10;
export const NOT_FOUND_AFTER = 5;
/* RPCs down: keep trying for a day of ticks, then leave the row unchecked (still not counted). */
export const GIVE_UP_AFTER = 60;
const EVM_ADDR = /^0x[0-9a-f]{40}$/;

/** One row → patch for detail (tx_check final, or only the try counter). */
export async function checkSwapRow(row, { checkEvm = checkEvmTx, checkSol = checkSolanaSig, nowIso = new Date().toISOString() } = {}) {
  const tries = (Number(row.detail?.tx_check_tries) || 0) + 1;
  const base = { tx_check_at: nowIso, tx_check_tries: tries };
  const hash = String(row.tx_hash || '').trim();
  const wallet = String(row.wallet_address || '').toLowerCase();
  const kind = guestHashKind(hash);
  let r;
  try {
    if (kind === 'evm') {
      if (!EVM_ADDR.test(wallet)) return { ...base, tx_check: 'no_wallet' };
      r = await checkEvm({ wallet, txHash: hash, detail: row.detail || {} }, { maxAgeMs: Infinity });
    } else if (kind === 'solana') {
      r = await checkSol({ txHash: hash }, { maxAgeMs: Infinity });
      if (r.verdict === 'reject' && r.reason === 'failed') r = { verdict: 'ok', failed: true };
    } else {
      return { ...base, tx_check: 'unsupported' };
    }
  } catch (_) {
    r = { verdict: 'retry', reason: 'error' };
  }
  if (r.verdict === 'ok') {
    const patch = { ...base, tx_check: r.failed ? 'reverted' : 'ok' };
    if (r.chainId) patch.tx_check_chain = r.chainId;
    if (r.signer) patch.sol_wallet = r.signer;
    return patch;
  }
  if (r.verdict === 'reject') return { ...base, tx_check: r.reason === 'sender_mismatch' ? 'sender_mismatch' : 'rejected' };
  if (r.reason === 'not_found' && tries >= NOT_FOUND_AFTER) return { ...base, tx_check: 'not_found' };
  if (tries >= GIVE_UP_AFTER) return { ...base, tx_check: 'unchecked' };
  return base;
}

/** Solana deals saved before 22.12 without an address: read the signer from the chain, once per row (up to 3 looks). */
export async function fillSolanaSigners({ query = dbQuery, signerOf = solanaSigner } = {}) {
  let rows = [];
  try {
    ({ rows } = await query(
      `SELECT id, tx_hash, detail FROM user_activity
        WHERE product IN ('swap', 'xstocks', 'earn') AND wallet_address IS NULL
          AND tx_hash ~ '^[1-9A-HJ-NP-Za-km-z]{64,88}$'
          AND detail->>'sol_wallet' IS NULL
          AND COALESCE((detail->>'sol_wallet_tries')::int, 0) < 3
        ORDER BY created_at DESC LIMIT 5`));
  } catch (_) { return 0; }
  let filled = 0;
  for (const row of rows) {
    const signer = await signerOf(String(row.tx_hash));
    const patch = signer ? { sol_wallet: signer } : { sol_wallet_tries: (Number(row.detail?.sol_wallet_tries) || 0) + 1 };
    try {
      await query(`UPDATE user_activity SET detail = COALESCE(detail, '{}'::jsonb) || $2::jsonb WHERE id = $1`, [row.id, JSON.stringify(patch)]);
      if (signer) filled += 1;
    } catch (_) { /* next pass */ }
  }
  return filled;
}

/** One pass. Returns counts; never throws. */
export async function checkSwapTxs({ query = dbQuery, check = checkSwapRow, now = () => new Date() } = {}) {
  const out = { checked: 0, ok: 0, fake: 0, waiting: 0, errors: 0 };
  let rows = [];
  try {
    ({ rows } = await query(
      `SELECT id, wallet_address, tx_hash, detail
         FROM user_activity
        WHERE product = 'swap'
          AND tx_hash IS NOT NULL
          AND detail->>'tx_check' IS NULL
          AND COALESCE(detail->>'lifiStatus', '') <> 'DONE'
          AND NOT (COALESCE(detail, '{}'::jsonb) ? 'guest_verified')
          AND created_at > NOW() - INTERVAL '60 days'
          AND (detail->>'tx_check_at' IS NULL OR (detail->>'tx_check_at')::timestamptz < NOW() - INTERVAL '110 seconds')
        ORDER BY created_at DESC
        LIMIT ${BATCH}`
    ));
  } catch (err) {
    logger.warn({ err: err.message }, 'swap tx check: select failed');
    return { ...out, errors: 1 };
  }
  for (const row of rows) {
    let patch;
    try {
      patch = await check(row, { nowIso: now().toISOString() });
    } catch (_) {
      out.errors += 1;
      continue;
    }
    out.checked += 1;
    if (patch.tx_check === 'ok' || patch.tx_check === 'reverted') out.ok += 1;
    else if (patch.tx_check) out.fake += 1;
    else out.waiting += 1;
    try {
      await query(`UPDATE user_activity SET detail = COALESCE(detail, '{}'::jsonb) || $2::jsonb WHERE id = $1`, [row.id, JSON.stringify(patch)]);
    } catch (err) {
      out.errors += 1;
      logger.warn({ err: err.message }, 'swap tx check: update failed');
    }
  }
  return out;
}
