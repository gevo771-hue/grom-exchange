import test from 'node:test';
import assert from 'node:assert/strict';
import { queueGuestRecord } from '../src/activity/routes.js';

const ME = '0x' + 'a'.repeat(40);
const H = '0x' + '1'.repeat(64);
const rec = { wallet: ME, product: 'swap', action: 'swap', detail: { from: 'USDT', to: 'ETH' }, txHash: H, amount: 5, asset: 'USDT', status: 'submitted' };
const done = () => { let resolve; const p = new Promise((r) => { resolve = r; }); return { p, resolve }; };

test('guest record: stored only after the chain confirms it, with the checked status', async () => {
  const logged = [];
  const d = done();
  const queued = queueGuestRecord(rec, {
    verify: async () => ({ ok: true, wallet: ME, status: 'failed', chainId: 8453, reason: 'sender_ok' }),
    log: async (row) => { logged.push(row); },
    pending: new Set(),
    onDone: d.resolve,
  });
  assert.equal(queued, true);
  await d.p;
  assert.equal(logged.length, 1);
  assert.equal(logged[0].wallet, ME);
  assert.equal(logged[0].status, 'failed');
  assert.equal(logged[0].detail.verified_chain_id, 8453);
  assert.equal(logged[0].detail.guest_verified, 'sender_ok');
});

test('guest record: a fake hash is never stored', async () => {
  const logged = [];
  const d = done();
  queueGuestRecord(rec, {
    verify: async () => ({ ok: false, reason: 'sender_mismatch' }),
    log: async (row) => { logged.push(row); },
    pending: new Set(),
    onDone: d.resolve,
  });
  const result = await d.p;
  assert.equal(result.ok, false);
  assert.equal(logged.length, 0);
});

test('guest record: walletless result keeps the row out of every History', async () => {
  const logged = [];
  const d = done();
  queueGuestRecord(rec, {
    verify: async () => ({ ok: true, wallet: null, reason: 'signature_ok' }),
    log: async (row) => { logged.push(row); },
    pending: new Set(),
    onDone: d.resolve,
  });
  await d.p;
  assert.equal(logged[0].wallet, null);
  assert.equal(logged[0].detail.unverified_wallet, ME);
});

test('guest record: one check per hash, and a cap on checks at once', () => {
  const pending = new Set([H]);
  assert.equal(queueGuestRecord(rec, { verify: async () => ({ ok: false }), log: async () => {}, pending }), false);
  const full = new Set(['x', 'y']);
  assert.equal(queueGuestRecord({ ...rec, txHash: '0x' + '2'.repeat(64) }, { verify: async () => ({ ok: false }), log: async () => {}, pending: full, max: 2 }), false);
});
