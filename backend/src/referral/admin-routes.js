/**
 * Admin «Рефералы» — /api/admin/referral/* (mounted inside the admin router, so JWT role=admin is
 * already checked).
 *
 *   GET  /referral/rewards            switch state + every inviter: invited, trading friends, volume,
 *                                     GROM fee, earned (50 %), paid, pending, ready to pay (>= $50, USDC on Arbitrum)
 *   POST /referral/rewards/toggle     { enabled } — switch rewards on/off. The first switch-on sets the
 *                                     start date, fills before it never count; later toggles keep it.
 *   POST /referral/payouts            { user_id, amount_usd, chain, tx_hash, note } — record a payout the
 *                                     owner already sent from their own wallet. The server sends nothing.
 *
 * Every change is written to the admin audit log.
 */
import {
  REWARDS_SETTING_KEY, loadRewardsConfig, earningsSql, earningsView,
} from './rewards.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const TX_RE = /^(0x[a-f0-9]{64}|[1-9A-HJ-NP-Za-km-z]{43,88}|[a-f0-9]{64})$/i;
const CHAIN_RE = /^[a-z0-9 _-]{2,32}$/i;

export function parsePayoutInput(body) {
  const b = body && typeof body === 'object' ? body : {};
  const userId = String(b.user_id || '').trim();
  const amount = Number(b.amount_usd);
  const chain = String(b.chain || '').trim();
  const tx = String(b.tx_hash || '').trim();
  const note = String(b.note || '').trim().slice(0, 300);
  if (!UUID_RE.test(userId)) return { error: 'invalid_user' };
  if (!Number.isFinite(amount) || amount <= 0 || amount > 1_000_000) return { error: 'invalid_amount' };
  if (!CHAIN_RE.test(chain)) return { error: 'invalid_chain' };
  if (!TX_RE.test(tx)) return { error: 'invalid_tx' };
  return { userId, amount: Math.round(amount * 100) / 100, chain, tx, note };
}

export function registerReferralAdminRoutes(r, { query, logAdminAudit, clientIp }) {
  r.get('/referral/rewards', async (_req, res, next) => {
    try {
      res.set('Cache-Control', 'no-store');
      const cfg = await loadRewardsConfig(query);
      const since = cfg.startedAt || new Date().toISOString();
      const [{ rows }, paid] = await Promise.all([
        query(earningsSql({ oneUser: false }), [since]),
        query('SELECT user_id, COALESCE(SUM(amount_usd), 0)::float AS paid, MAX(created_at) AS last_paid_at FROM referral_payouts GROUP BY user_id'),
      ]);
      const paidBy = new Map(paid.rows.map((p) => [p.user_id, p]));
      const inviters = rows.map((row) => {
        const p = paidBy.get(row.user_id);
        const view = earningsView(row, p?.paid, cfg);
        return {
          user_id: row.user_id,
          wallet: row.wallet,
          invited: Number(row.invited) || 0,
          trading_friends: view.trading_friends,
          fills: Number(row.fills) || 0,
          volume_usd: Math.round((Number(row.volume_usd) || 0) * 100) / 100,
          fee_usd: Math.round((Number(row.fee_usd) || 0) * 10000) / 10000,
          earned_usd: cfg.enabled ? view.earned_usd : 0,
          paid_usd: view.paid_usd,
          pending_usd: cfg.enabled ? view.pending_usd : 0,
          payout_ready: cfg.enabled && view.payout_ready,
          last_paid_at: p?.last_paid_at || null,
        };
      }).sort((a, b) => b.pending_usd - a.pending_usd || b.invited - a.invited);
      const sum = (k) => Math.round(inviters.reduce((s, x) => s + x[k], 0) * 100) / 100;
      res.json({
        enabled: cfg.enabled,
        started_at: cfg.startedAt,
        share: cfg.share,
        min_payout_usd: cfg.minPayoutUsd,
        payout_asset: cfg.payoutAsset,
        payout_network: cfg.payoutNetwork,
        totals: { earned_usd: sum('earned_usd'), paid_usd: sum('paid_usd'), pending_usd: sum('pending_usd'), ready: inviters.filter((x) => x.payout_ready).length },
        inviters,
      });
    } catch (err) { next(err); }
  });

  r.post('/referral/rewards/toggle', async (req, res, next) => {
    try {
      const enabled = req.body?.enabled === true;
      const { rows } = await query('SELECT value FROM admin_settings WHERE key=$1', [REWARDS_SETTING_KEY]);
      const prev = rows[0]?.value && typeof rows[0].value === 'object' ? rows[0].value : {};
      const value = {
        enabled,
        started_at: prev.started_at || (enabled ? new Date().toISOString() : null),
        updated_at: new Date().toISOString(),
      };
      await query(
        `INSERT INTO admin_settings (key, value, updated_at, updated_by)
         VALUES ($1, $2::jsonb, NOW(), $3)
         ON CONFLICT (key) DO UPDATE SET value=EXCLUDED.value, updated_at=NOW(), updated_by=EXCLUDED.updated_by`,
        [REWARDS_SETTING_KEY, JSON.stringify(value), req.user.sub]
      );
      await logAdminAudit({ actorId: req.user.sub, action: enabled ? 'referral_rewards_on' : 'referral_rewards_off', ip: clientIp(req), metadata: value });
      res.json({ ok: true, ...value });
    } catch (err) { next(err); }
  });

  r.post('/referral/payouts', async (req, res, next) => {
    try {
      const input = parsePayoutInput(req.body);
      if (input.error) return res.status(400).json({ error: input.error });
      const cfg = await loadRewardsConfig(query);
      const since = cfg.startedAt || new Date().toISOString();
      const [{ rows }, paid] = await Promise.all([
        query(earningsSql({ oneUser: true }), [since, input.userId]),
        query('SELECT COALESCE(SUM(amount_usd), 0)::float AS paid FROM referral_payouts WHERE user_id=$1', [input.userId]),
      ]);
      const view = earningsView(rows[0], paid.rows[0]?.paid, cfg);
      // Never record more than is owed: a typo would otherwise hide future rewards.
      if (input.amount > view.pending_usd + 0.01) return res.status(400).json({ error: 'amount_above_pending', pending_usd: view.pending_usd });
      let inserted;
      try {
        inserted = await query(
          `INSERT INTO referral_payouts (user_id, amount_usd, chain, tx_hash, note, created_by)
           VALUES ($1, $2, $3, $4, $5, $6) RETURNING id, created_at`,
          [input.userId, input.amount, input.chain, input.tx, input.note || null, req.user.sub]
        );
      } catch (err) {
        if (err?.code === '23505') return res.status(409).json({ error: 'tx_already_recorded' });
        throw err;
      }
      await logAdminAudit({
        actorId: req.user.sub, action: 'referral_payout_recorded', targetId: input.userId, targetType: 'user',
        ip: clientIp(req), metadata: { amount_usd: input.amount, chain: input.chain, tx_hash: input.tx },
      });
      res.json({ ok: true, id: inserted.rows[0].id, created_at: inserted.rows[0].created_at });
    } catch (err) { next(err); }
  });
}
