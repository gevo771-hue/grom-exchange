import test from 'node:test';
import assert from 'node:assert/strict';
import {
  guestHashKind, evmChainOrder, checkEvmTx, checkHlOrder, checkSolanaSig, verifyGuestTx, MAX_AGE_MS,
} from '../src/activity/guest-tx-verify.js';

const ME = '0x' + 'a'.repeat(40);
const OTHER = '0x' + 'b'.repeat(40);
const H = '0x' + '1'.repeat(64);
const SIG = '5'.repeat(88);
const NOW = Date.parse('2026-12-11T23:00:00Z');
const hex = (n) => '0x' + Math.floor(n).toString(16);

/** Fake JSON-RPC: base (8453) knows the tx; other chains answer null. */
function evmPost({ from = ME, ageMs = 60_000, status = '0x1', chainUrl = 'base' } = {}) {
  const calls = [];
  const post = async (url, body) => {
    calls.push([url, body.method]);
    const here = url.includes(chainUrl);
    if (body.method === 'eth_getTransactionByHash') return { result: here ? { from, blockNumber: '0x10' } : null };
    if (body.method === 'eth_getBlockByNumber') return { result: { timestamp: hex((NOW - ageMs) / 1000) } };
    if (body.method === 'eth_getTransactionReceipt') return { result: { status } };
    return { result: null };
  };
  return { post, calls };
}

test('guest tx: hash kinds', () => {
  assert.equal(guestHashKind(H), 'evm');
  assert.equal(guestHashKind('hl:123456'), 'hl');
  assert.equal(guestHashKind(SIG), 'solana');
  assert.equal(guestHashKind('abc'), null);
  assert.equal(guestHashKind(''), null);
});

test('guest tx: the stated chain is asked first, then the rest', () => {
  const order = evmChainOrder({ fromChainId: 42161, chain: '8453' });
  assert.deepEqual(order.slice(0, 2), [42161, 8453]);
  assert.ok(order.includes(1) && order.includes(999));
  assert.equal(new Set(order).size, order.length);
  assert.equal(evmChainOrder({ chain: 'hyperliquid' })[0], 1);
});

test('guest tx: EVM — accepted only when the sender is the wallet', async () => {
  const ok = await checkEvmTx({ wallet: ME, txHash: H, detail: { fromChainId: 8453 } }, { post: evmPost().post, now: NOW });
  assert.equal(ok.verdict, 'ok');
  assert.equal(ok.chainId, 8453);
  assert.equal(ok.failed, false);

  const fake = await checkEvmTx({ wallet: ME, txHash: H, detail: {} }, { post: evmPost({ from: OTHER }).post, now: NOW });
  assert.deepEqual([fake.verdict, fake.reason], ['reject', 'sender_mismatch']);
});

test('guest tx: EVM — old transactions are refused, failed ones are stored as failed', async () => {
  const old = await checkEvmTx({ wallet: ME, txHash: H, detail: {} }, { post: evmPost({ ageMs: MAX_AGE_MS + 60_000 }).post, now: NOW });
  assert.deepEqual([old.verdict, old.reason], ['reject', 'too_old']);
  const failed = await checkEvmTx({ wallet: ME, txHash: H, detail: {} }, { post: evmPost({ status: '0x0' }).post, now: NOW });
  assert.equal(failed.verdict, 'ok');
  assert.equal(failed.failed, true);
});

test('guest tx: EVM — not found anywhere means look again, then give up', async () => {
  const post = async () => ({ result: null });
  const r = await checkEvmTx({ wallet: ME, txHash: H, detail: {} }, { post, now: NOW });
  assert.deepEqual([r.verdict, r.reason], ['retry', 'not_found']);
  const down = await checkEvmTx({ wallet: ME, txHash: H, detail: {} }, { post: async () => { throw new Error('down'); }, now: NOW });
  assert.deepEqual([down.verdict, down.reason], ['retry', 'rpc_unavailable']);

  let looks = 0;
  const v = await verifyGuestTx({ wallet: ME, txHash: H, detail: {} }, {
    post: async (u, b) => { if (b.method === 'eth_getTransactionByHash' && u.includes('ethereum')) looks++; return { result: null }; },
    delays: [0, 1, 1], sleep: async () => {}, now: NOW,
  });
  assert.deepEqual(v, { ok: false, reason: 'unverified_not_found' });
  assert.equal(looks, 3);
});

test('guest tx: a transaction that shows up on a later look is accepted', async () => {
  let round = 0;
  const v = await verifyGuestTx({ wallet: ME.toUpperCase().replace('0X', '0x'), txHash: H, detail: { chainId: 8453 } }, {
    post: async (url, body) => {
      if (body.method === 'eth_getTransactionByHash') {
        if (url.includes('ethereum-rpc')) round++;
        return { result: round >= 2 && url.includes('base') ? { from: ME, blockNumber: null } : null };
      }
      return { result: null };
    },
    delays: [0, 1, 1], sleep: async () => {}, now: NOW,
  });
  assert.equal(v.ok, true);
  assert.equal(v.wallet, ME);
  assert.equal(v.chainId, 8453);
});

test('guest tx: Hyperliquid order must be known for this wallet', async () => {
  let asked = null;
  const ok = await checkHlOrder({ wallet: ME, txHash: 'hl:42' }, {
    post: async (_u, body) => { asked = body; return { status: 'order', order: { order: { timestamp: NOW - 1000 }, status: 'filled' } }; },
    now: NOW,
  });
  assert.equal(ok.verdict, 'ok');
  assert.deepEqual(asked, { type: 'orderStatus', user: ME, oid: 42 });

  const unknown = await checkHlOrder({ wallet: ME, txHash: 'hl:42' }, { post: async () => ({ status: 'unknownOid' }), now: NOW });
  assert.equal(unknown.verdict, 'retry');
  const old = await checkHlOrder({ wallet: ME, txHash: 'hl:42' }, {
    post: async () => ({ status: 'order', order: { order: { timestamp: NOW - MAX_AGE_MS - 1 } } }), now: NOW,
  });
  assert.deepEqual([old.verdict, old.reason], ['reject', 'too_old']);
});

test('guest tx: a Solana signature never lands in a wallet History', async () => {
  const post = async (_u, body) => {
    if (body.method === 'getSignatureStatuses') return { result: { value: [{ slot: 100, err: null }] } };
    if (body.method === 'getBlockTime') return { result: Math.floor((NOW - 60_000) / 1000) };
    return { result: null };
  };
  const ok = await checkSolanaSig({ txHash: SIG }, { post, now: NOW });
  assert.equal(ok.verdict, 'ok');
  const v = await verifyGuestTx({ wallet: ME, txHash: SIG, detail: {} }, { post, delays: [0], now: NOW });
  assert.equal(v.ok, true);
  assert.equal(v.wallet, null);

  const failed = await checkSolanaSig({ txHash: SIG }, {
    post: async () => ({ result: { value: [{ slot: 1, err: { InstructionError: [] } }] } }), now: NOW,
  });
  assert.equal(failed.verdict, 'reject');
});

test('guest tx: bad wallet or unknown hash is refused without asking any chain', async () => {
  let calls = 0;
  const post = async () => { calls++; return { result: null }; };
  assert.equal((await verifyGuestTx({ wallet: 'nope', txHash: H }, { post, delays: [0] })).ok, false);
  assert.equal((await verifyGuestTx({ wallet: ME, txHash: 'deadbeef' }, { post, delays: [0] })).reason, 'unsupported_hash');
  assert.equal(calls, 0);
});
