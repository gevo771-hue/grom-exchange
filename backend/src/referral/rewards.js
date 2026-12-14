/**
 * Referral rewards (owner, 12.12): 50 % of every GROM fee paid by invited wallets (swaps, stocks,
 * Earn, futures), with no time limit, paid by the owner from their own wallet (monthly, in USDC on Arbitrum, from $50;
 * owner 14.12: «выплата … давай сделаем 50usdc а arbitrume»).
 *
 * Fees come from two proven sources:
 *   - dimension_fills, status 'confirmed' (LI.FI routes: swaps, stocks, Earn deposits), the same rows
 *     that make GROM's own confirmed fee;
 *   - referral_fee_events, status 'counted' (other swap routes proven on-chain, Hyperliquid builder
 *     fees), filled by fee-capture.js; a transaction already in dimension_fills is never counted twice.
 * A fee counts when:
 *   - its wallet is a wallet the inviter invited (users.referred_by / referred_by_wallet),
 *   - the invited wallet is not the inviter's own wallet,
 *   - it happened after the invite was attributed and after rewards were switched on.
 * The server never sends money: payouts are recorded by the admin after the owner paid.
 */

export const REFERRAL_SHARE = 0.5;
export const MIN_PAYOUT_USD = 50;
export const PAYOUT_ASSET = 'USDC';
export const PAYOUT_NETWORK = 'Arbitrum';
export const REWARDS_SETTING_KEY = 'referral_rewards';

/** EVM addresses compare case-insensitively; Solana / Tron addresses are case-sensitive. */
export const walletKeySql = (col) => `(CASE WHEN ${col} ILIKE '0x%' THEN lower(${col}) ELSE ${col} END)`;

// Round down to cents; the small epsilon absorbs float noise such as 8.2 * 0.5 = 4.0999999.
const round2 = (n) => Math.floor((Number(n) || 0) * 100 + 1e-6) / 100;

/** Normalize the stored setting. Rewards are off unless the owner switched them on in admin. */
export function rewardsConfig(value) {
  const v = value && typeof value === 'object' ? value : {};
  const started = v.started_at ? new Date(v.started_at) : null;
  const startedOk = started && !Number.isNaN(started.getTime());
  return {
    enabled: v.enabled === true && !!startedOk,
    startedAt: startedOk ? started.toISOString() : null,
    share: REFERRAL_SHARE,
    minPayoutUsd: MIN_PAYOUT_USD,
    payoutAsset: PAYOUT_ASSET,
    payoutNetwork: PAYOUT_NETWORK,
  };
}

export async function loadRewardsConfig(db) {
  try {
    const { rows } = await db('SELECT value FROM admin_settings WHERE key=$1', [REWARDS_SETTING_KEY]);
    return rewardsConfig(rows[0]?.value);
  } catch (_) {
    return rewardsConfig(null);
  }
}

/** One inviter's (or, with userId null, every inviter's) earned fee base. */
export function earningsSql({ oneUser }) {
  const invited = walletKeySql('inv.wallet_address');
  const inviterW = walletKeySql('inviter.wallet_address');
  const fillW = walletKeySql('f.wallet_address');
  return `
    SELECT inviter.id AS user_id,
           inviter.wallet_address AS wallet,
           COUNT(DISTINCT inv.id)::int AS invited,
           COUNT(DISTINCT inv.id) FILTER (WHERE f.fid IS NOT NULL)::int AS trading,
           COUNT(f.fid)::int AS fills,
           COALESCE(SUM(f.volume_usd), 0)::float AS volume_usd,
           COALESCE(SUM(f.fee_usd), 0)::float AS fee_usd
      FROM users inviter
      JOIN users inv
        ON (inv.referred_by = inviter.id OR inv.referred_by_wallet = inviter.wallet_address)
       AND ${invited} <> ${inviterW}
      LEFT JOIN (
        SELECT 'd' || d.id AS fid, d.wallet_address, d.executed_at, d.volume_usd, d.fee_usd
          FROM dimension_fills d
         WHERE d.status = 'confirmed'
        UNION ALL
        SELECT 'r' || e.id AS fid, e.wallet_address, e.executed_at, e.volume_usd, e.fee_usd
          FROM referral_fee_events e
         WHERE e.status = 'counted'
           AND NOT (e.source = 'swap_onchain' AND EXISTS (
                 SELECT 1 FROM dimension_fills dd WHERE lower(dd.tx_hash) = lower(e.ref)))
      ) f
        ON ${fillW} = ${invited}
       AND f.executed_at >= COALESCE(inv.referred_at, inv.created_at)
       AND f.executed_at >= $1::timestamptz
     WHERE ${oneUser ? 'inviter.id = $2' : 'TRUE'}
     GROUP BY inviter.id, inviter.wallet_address`;
}

export function earningsView(row, paidUsd, cfg) {
  const fee = Number(row?.fee_usd) || 0;
  const earned = fee * cfg.share;
  const paid = Number(paidUsd) || 0;
  const pending = Math.max(0, earned - paid);
  return {
    share: cfg.share,
    min_payout_usd: cfg.minPayoutUsd,
    earned_usd: round2(earned),
    paid_usd: round2(paid),
    pending_usd: round2(pending),
    payout_ready: pending >= cfg.minPayoutUsd,
    trading_friends: Number(row?.trading) || 0,
  };
}

/** Earnings for one inviter. Returns null when rewards are off. */
export async function inviterEarnings(db, userId, cfg) {
  if (!cfg?.enabled) return null;
  const [{ rows }, paid] = await Promise.all([
    db(earningsSql({ oneUser: true }), [cfg.startedAt, userId]),
    db('SELECT COALESCE(SUM(amount_usd), 0)::float AS paid FROM referral_payouts WHERE user_id=$1', [userId]),
  ]);
  return earningsView(rows[0], paid.rows[0]?.paid, cfg);
}
