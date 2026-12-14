import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import {
  REFERRAL_SHARE, MIN_PAYOUT_USD, rewardsConfig, earningsView, inviterEarnings,
} from '../src/referral/rewards.js';
import { parsePayoutInput } from '../src/referral/admin-routes.js';

const pgEnabled = process.env.GROM_REQUIRE_PG === '1';

test('rewards are off until the owner switches them on with a start date', () => {
  assert.equal(rewardsConfig(null).enabled, false);
  assert.equal(rewardsConfig({ enabled: true }).enabled, false);
  assert.equal(rewardsConfig({ enabled: 'yes', started_at: '2026-12-12T00:00:00Z' }).enabled, false);
  const on = rewardsConfig({ enabled: true, started_at: '2026-12-12T00:00:00Z' });
  assert.equal(on.enabled, true);
  assert.equal(on.share, 0.5);
  assert.equal(REFERRAL_SHARE, 0.5);
  assert.equal(MIN_PAYOUT_USD, 50);
  assert.equal(on.minPayoutUsd, 50);
  assert.equal(on.payoutAsset, 'USDC');
  assert.equal(on.payoutNetwork, 'Arbitrum');
});

test('earned is half of the confirmed GROM fee; pending never goes below zero', () => {
  const cfg = rewardsConfig({ enabled: true, started_at: '2026-12-12T00:00:00Z' });
  const v = earningsView({ fee_usd: 120.5, trading: 2 }, 5, cfg);
  assert.deepEqual(v, {
    share: 0.5, min_payout_usd: 50, earned_usd: 60.25, paid_usd: 5, pending_usd: 55.25, payout_ready: true, trading_friends: 2,
  });
  assert.equal(earningsView({ fee_usd: 99.9 }, 0, cfg).payout_ready, false); // $49.95 is under the $50 minimum
  assert.equal(earningsView({ fee_usd: 100 }, 0, cfg).payout_ready, true);
  const over = earningsView({ fee_usd: 2 }, 5, cfg);
  assert.equal(over.pending_usd, 0);
  assert.equal(over.payout_ready, false);
  // Rounds down to cents so the page never promises a cent that is not earned.
  assert.equal(earningsView({ fee_usd: 0.0199 }, 0, cfg).earned_usd, 0);
});

test('summary earnings are null while rewards are off, without touching the database', async () => {
  let calls = 0;
  const db = async () => { calls++; return { rows: [] }; };
  assert.equal(await inviterEarnings(db, randomUUID(), rewardsConfig(null)), null);
  assert.equal(calls, 0);
});

test('payout input is strict: user id, positive amount, chain and a real tx hash', () => {
  const user_id = randomUUID();
  const tx = '0x' + 'a'.repeat(64);
  assert.deepEqual(parsePayoutInput({ user_id, amount_usd: '5.129', chain: 'base', tx_hash: tx }),
    { userId: user_id, amount: 5.13, chain: 'base', tx, note: '' });
  assert.equal(parsePayoutInput({ user_id: 'x', amount_usd: 5, chain: 'base', tx_hash: tx }).error, 'invalid_user');
  assert.equal(parsePayoutInput({ user_id, amount_usd: -1, chain: 'base', tx_hash: tx }).error, 'invalid_amount');
  assert.equal(parsePayoutInput({ user_id, amount_usd: 5, chain: '<b>', tx_hash: tx }).error, 'invalid_chain');
  assert.equal(parsePayoutInput({ user_id, amount_usd: 5, chain: 'base', tx_hash: 'paid' }).error, 'invalid_tx');
});

test('earnings count only confirmed fills of invited wallets after the invite and the start', { skip: !pgEnabled }, async () => {
  const { pool } = await import('../src/db/pool.js');
  const db = (sql, params) => pool.query(sql, params);
  const hex = () => `0x${randomBytes(20).toString('hex')}`;
  const [inviter, friend, walletFriend, stranger] = [hex(), hex(), hex(), hex()];
  const sol = `So1${randomBytes(16).toString('hex')}Xy`;
  const ids = {};
  const users = [];
  try {
    for (const w of [inviter, friend, walletFriend, stranger, sol]) {
      const { rows } = await db(
        `INSERT INTO users (wallet_address, chain_id, created_at) VALUES ($1, 1, NOW() - interval '10 days') RETURNING id`, [w]);
      ids[w] = rows[0].id; users.push(rows[0].id);
    }
    await db(`UPDATE users SET referred_by=$1, referred_by_wallet=$2, referred_at=NOW() - interval '4 days' WHERE id = ANY($3::uuid[])`,
      [ids[inviter], inviter, [ids[friend], ids[sol]]]);
    await db(`UPDATE users SET referred_by_wallet=$1, referred_at=NOW() - interval '4 days' WHERE id=$2`, [inviter, ids[walletFriend]]);
    const fill = (key, w, ago, fee, status = 'confirmed') => db(
      `INSERT INTO dimension_fills (dedupe_key, product, chain_id, chain_key, tx_hash, executed_at, volume_usd, fee_usd, status, wallet_address)
       VALUES ($1, 'swap', 8453, 'base', $1, NOW() - $2::interval, $3::numeric * 500, $3::numeric, $4, $5)`, [key, ago, fee, status, w]);
    const k = () => `test-${randomBytes(8).toString('hex')}`;
    await fill(k(), friend.toUpperCase().replace('0X', '0x'), '2 days', 2);     // counts (EVM case-insensitive)
    await fill(k(), friend, '6 days', 2);                                       // before the invite
    await fill(k(), friend, '1 day', 1, 'reported');                            // not confirmed
    await fill(k(), sol, '1 day', 6);                                           // counts (exact Solana address)
    await fill(k(), sol.toLowerCase(), '1 day', 6);                             // another Solana address
    await fill(k(), inviter, '1 day', 3);                                       // inviter's own swap
    await fill(k(), walletFriend, '1 day', 0.2);                                // counts (public link attribution)
    await fill(k(), stranger, '1 day', 9);                                      // not invited
    const dupKey = k();
    await fill(dupKey, walletFriend, '1 day', 0);                               // LI.FI row of a tx also seen on-chain
    const ev = (source, ref, w, fee, status = 'counted', ago = '1 day') => db(
      `INSERT INTO referral_fee_events (source, ref, status, wallet_address, fee_usd, executed_at)
       VALUES ($1, $2, $3, $4, $5::numeric, NOW() - $6::interval)`, [source, ref, status, w, fee, ago]);
    await ev('hl_builder', k(), walletFriend, 0.8);                             // counts (other GROM fee)
    await ev('swap_onchain', k(), friend, 5, 'no_fee');                         // checked, carried no GROM fee
    await ev('swap_onchain', dupKey, walletFriend, 7);                          // already in dimension_fills
    await ev('hl_builder', k(), stranger, 4);                                   // not invited
    const cfg = rewardsConfig({ enabled: true, started_at: new Date(Date.now() - 3 * 86400e3).toISOString() });
    const view = await inviterEarnings(db, ids[inviter], cfg);
    assert.equal(view.earned_usd, 4.5);
    assert.equal(view.trading_friends, 3);
    await db(`INSERT INTO referral_payouts (user_id, amount_usd, chain, tx_hash) VALUES ($1, 4, 'base', $2)`, [ids[inviter], '0x' + 'c'.repeat(64)]);
    const after = await inviterEarnings(db, ids[inviter], cfg);
    assert.equal(after.paid_usd, 4);
    assert.equal(after.pending_usd, 0.5);
    assert.equal(after.payout_ready, false);
  } finally {
    await db(`DELETE FROM referral_fee_events WHERE wallet_address = ANY($1::text[])`, [[friend, walletFriend, stranger]]);
    await db(`DELETE FROM dimension_fills WHERE wallet_address = ANY($1::text[]) OR lower(wallet_address) = ANY($2::text[])`,
      [[inviter, friend, walletFriend, stranger, sol, sol.toLowerCase()], [friend]]);
    await db(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [users]);
  }
});
