import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes } from 'node:crypto';
import {
  decodeAbiString, feeTransfersInReceipt, checkSwapFee, builderFeesFromFills, captureReferralFees,
} from '../src/referral/fee-capture.js';
import { rewardsConfig, inviterEarnings } from '../src/referral/rewards.js';

const pgEnabled = process.env.GROM_REQUIRE_PG === '1';
const RECV = '0xcfef272536d6e91a4945063d40ac7cba7eb657b5';
const USDC = '0x833589fcd6edb6e08f4c7c32d4f71b54bda02913';
const WETH = '0x4200000000000000000000000000000000000006';
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const pad = (a) => '0x' + a.replace(/^0x/, '').padStart(64, '0');
const abiString = (s) => {
  const hex = Buffer.from(s, 'utf8').toString('hex');
  return '0x' + '20'.padStart(64, '0') + s.length.toString(16).padStart(64, '0') + hex.padEnd(64, '0');
};
const FAKE_USDT = '0x' + '7'.repeat(40);
/* DefiLlama stand-in: real USDC at $1, WETH at $3000, the self-made «USDT» unknown. */
const prices = async (_chain, tokens) => new Map(tokens.flatMap((t) => (t === USDC ? [[t, { price: 1, decimals: 6, confidence: 0.99 }]]
  : t === WETH ? [[t, { price: 3000, decimals: 18, confidence: 0.99 }]] : [])));
const transferLog = (token, to, raw) => ({ address: token, topics: [TRANSFER, pad('0x' + '1'.repeat(40)), pad(to)], data: '0x' + raw.toString(16).padStart(64, '0') });

function fakeChain({ from, status = '0x1', logs = [] }) {
  return async (_url, body) => {
    const { method, params } = body;
    if (method === 'eth_getTransactionByHash') return { result: { from, blockNumber: '0x10' } };
    if (method === 'eth_getTransactionReceipt') return { result: { status, logs, blockNumber: '0x10' } };
    if (method === 'eth_call') {
      const token = params[0].to;
      if (params[0].data === '0x95d89b41') return { result: abiString(token === USDC ? 'USDC' : 'WETH') };
      return { result: '0x' + (token === USDC ? 6 : 18).toString(16).padStart(64, '0') };
    }
    throw new Error('unexpected ' + method);
  };
}

test('ABI strings decode, including old bytes32 symbols', () => {
  assert.equal(decodeAbiString(abiString('USDC')), 'USDC');
  assert.equal(decodeAbiString('0x' + Buffer.from('DAI').toString('hex').padEnd(64, '0')), 'DAI');
  assert.equal(decodeAbiString('0x'), '');
});

test('only token transfers to GROM fee wallet count as fee transfers', () => {
  const r = { logs: [transferLog(USDC, RECV, 2000n), transferLog(USDC, '0x' + '2'.repeat(40), 999n), transferLog(USDC, RECV, 0n)] };
  assert.deepEqual(feeTransfersInReceipt(r, RECV), [{ token: USDC, raw: 2000n }]);
});

test('a real stablecoin fee counts at its on-chain amount', async () => {
  const wallet = '0x' + 'a'.repeat(40);
  const res = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 10 },
    { post: fakeChain({ from: wallet, logs: [transferLog(USDC, RECV, 20000n)] }), feeReceiver: RECV, price: prices });
  assert.equal(res.verdict, 'counted');
  assert.equal(res.feeUsd, 0.02);
  assert.equal(res.evidence.priced, 'onchain_amount_x_price');
});

test('12.12: a self-made token named USDT never counts, whatever amount the browser claims', async () => {
  const wallet = '0x' + 'a'.repeat(40);
  const chain = fakeChain({ from: wallet, logs: [transferLog(FAKE_USDT, RECV, 10n ** 12n)] });
  const res = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 1e6 },
    { post: async (u, b) => (b.method === 'eth_call' && b.params[0].data === '0x95d89b41' ? { result: abiString('USDT') } : chain(u, b)), feeReceiver: RECV, price: prices });
  assert.equal(res.verdict, 'no_fee');
  assert.equal(res.evidence.reason, 'fee_token_unpriced');
  const lowConf = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 10 },
    { post: fakeChain({ from: wallet, logs: [transferLog(USDC, RECV, 20000n)] }), feeReceiver: RECV,
      price: async (_c, t) => new Map(t.map((x) => [x, { price: 1, decimals: 6, confidence: 0.3 }])) });
  assert.equal(lowConf.verdict, 'no_fee');
  const priceDown = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 10 },
    { post: fakeChain({ from: wallet, logs: [transferLog(USDC, RECV, 20000n)] }), feeReceiver: RECV, price: async () => { throw new Error('down'); } });
  assert.equal(priceDown.verdict, 'retry');
});

test('another token fee counts at its on-chain amount × price, and a swap without a GROM transfer never counts', async () => {
  const wallet = '0x' + 'a'.repeat(40);
  const other = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 2000 },
    { post: fakeChain({ from: wallet, logs: [transferLog(WETH, RECV, 10n ** 15n)] }), feeReceiver: RECV, price: prices });
  assert.equal(other.verdict, 'counted');
  assert.equal(other.feeUsd, 3);
  const none = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 50 },
    { post: fakeChain({ from: wallet, logs: [] }), feeReceiver: RECV });
  assert.equal(none.verdict, 'no_fee');
  const stranger = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 50 },
    { post: fakeChain({ from: '0x' + 'c'.repeat(40), logs: [transferLog(USDC, RECV, 1n)] }), feeReceiver: RECV });
  assert.equal(stranger.verdict, 'reject');
  const failed = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 50 },
    { post: fakeChain({ from: wallet, status: '0x0', logs: [transferLog(USDC, RECV, 1n)] }), feeReceiver: RECV });
  assert.equal(failed.verdict, 'reject');
  const offline = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 50 },
    { post: async () => { throw new Error('down'); }, feeReceiver: RECV });
  assert.equal(offline.verdict, 'retry');
});

test('a stablecoin fee far above 0.20 % is capped at 0.20 % of the swap', async () => {
  const wallet = '0x' + 'a'.repeat(40);
  const res = await checkSwapFee({ wallet, txHash: '0x' + 'b'.repeat(64), chainId: 8453, usd: 10 },
    { post: fakeChain({ from: wallet, logs: [transferLog(USDC, RECV, 5_000_000n)] }), feeReceiver: RECV, price: prices });
  assert.equal(res.feeUsd, 0.02);
  assert.equal(res.evidence.priced, 'capped_at_0.20%');
});

test('Hyperliquid builder fees count only on orders placed through GROM, never above 0.1 %', () => {
  const fills = [
    { coin: 'BTC', px: '100000', sz: '0.01', oid: 11, tid: 1, time: 1, builderFee: '0.5', feeToken: 'USDC' },   // ours
    { coin: 'ETH', px: '3000', sz: '1', oid: 99, tid: 2, time: 2, builderFee: '1.5', feeToken: 'USDC' },        // not placed via GROM
    { coin: 'SOL', px: '100', sz: '1', oid: 12, tid: 3, time: 3, feeToken: 'USDC' },                             // no builder fee
    { coin: 'BTC', px: '100000', sz: '0.001', oid: 13, tid: 4, time: 4, builderFee: '9', feeToken: 'USDC' },    // above max → capped
    { coin: '@107', px: '20', sz: '5', oid: 14, tid: 5, time: 5, builderFee: '0.05', feeToken: 'HYPE' },        // spot, fee not in USD
  ];
  const out = builderFeesFromFills(fills, ['11', '12', '13', '14']);
  assert.deepEqual(out.map((f) => [f.tid, f.feeUsd]), [['1', 0.5], ['4', 0.1]]);
});

test('Hyperliquid: no builder fee counts beyond what GROM\'s builder earned, or for a wallet that never approved it', async () => {
  const BUILDER = '0x' + 'b'.repeat(40);
  const W1 = '0x' + '1'.repeat(40);
  const inserted = [];
  const db = async (sql, params) => {
    if (sql.includes('SUM(fee_usd)')) return { rows: [{ fee: 0 }] };
    if (sql.includes('array_agg')) return { rows: [{ wallet: W1, since: new Date(0).toISOString(), oids: ['11'] }] };
    if (sql.startsWith('INSERT')) { inserted.push(params); return { rowCount: 1 }; }
    return { rows: [] };
  };
  const fills = [{ coin: 'BTC', px: '100000', sz: '0.01', oid: 11, tid: 1, time: 1, builderFee: '0.5', feeToken: 'USDC' }];
  const post = (earned, approved) => async (_u, b) => (b.type === 'referral' ? { builderRewards: earned }
    : b.type === 'maxBuilderFee' ? approved : b.type === 'userFillsByTime' ? fills : null);
  const { captureHlBuilderFees } = await import('../src/referral/fee-capture.js');
  const cfg = { startedAt: new Date(0).toISOString() };
  assert.equal((await captureHlBuilderFees({ db, cfg, post: post('0.0', 10), builder: BUILDER })).counted, 0);
  assert.equal((await captureHlBuilderFees({ db, cfg, post: post('100', 0), builder: BUILDER })).counted, 0);
  assert.equal((await captureHlBuilderFees({ db, cfg, post: post('0.2', 10), builder: BUILDER })).counted, 1);
  assert.equal(inserted[0][3], 0.2);
  assert.equal((await captureHlBuilderFees({ db, cfg, post: post('100', 10), builder: '' })).skipped, 'no_builder');
});

test('nothing is looked up while rewards are off', async () => {
  let calls = 0;
  const r = await captureReferralFees({
    db: async () => { calls++; return { rows: [] }; },
    loadCfg: async () => rewardsConfig(null),
    feeReceiver: RECV,
    post: async () => { calls++; return {}; },
  });
  assert.equal(r.skipped, 'rewards_off');
  assert.equal(calls, 0);
});

test('capture records other GROM fees of invited wallets and they count in rewards', { skip: !pgEnabled }, async () => {
  const { pool } = await import('../src/db/pool.js');
  const db = (sql, params) => pool.query(sql, params);
  const hex = () => `0x${randomBytes(20).toString('hex')}`;
  const [inviter, friend, stranger] = [hex(), hex(), hex()];
  const ids = {};
  const swapTx = '0x' + randomBytes(32).toString('hex');
  const lifiTx = '0x' + randomBytes(32).toString('hex');
  const strangerTx = '0x' + randomBytes(32).toString('hex');
  try {
    for (const w of [inviter, friend, stranger]) {
      const { rows } = await db(`INSERT INTO users (wallet_address, chain_id, created_at) VALUES ($1, 1, NOW() - interval '10 days') RETURNING id`, [w]);
      ids[w] = rows[0].id;
    }
    await db(`UPDATE users SET referred_by=$1, referred_by_wallet=$2, referred_at=NOW() - interval '4 days' WHERE id=$3`, [ids[inviter], inviter, ids[friend]]);
    const act = (w, product, action, status, tx, detail) => db(
      `INSERT INTO user_activity (wallet_address, product, action, status, tx_hash, detail, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, NOW() - interval '1 day')`, [w, product, action, status, tx, JSON.stringify(detail)]);
    await act(friend, 'swap', 'swap', 'done', swapTx, { fromChainId: 8453, usd: 10, aggregator: 'Kyber' });
    await act(friend, 'swap', 'swap', 'done', lifiTx, { fromChainId: 8453, usd: 10, lifiTool: 'across', lifiStatus: 'DONE' });
    await act(stranger, 'swap', 'swap', 'done', strangerTx, { fromChainId: 8453, usd: 10 });
    await act(friend, 'futures', 'long', 'filled', 'hl:11', { coin: 'BTC' });
    const chain = fakeChain({ from: friend, logs: [transferLog(USDC, RECV, 20000n)] });
    const tid = Number(BigInt('0x' + randomBytes(6).toString('hex')));
    const fillTime = Date.now() - 3600e3;
    const BUILDER = '0x' + 'b'.repeat(40);
    const post = async (url, body) => {
      if (body.type === 'referral') return { builderRewards: '1000' };
      if (body.type === 'maxBuilderFee') return 10;
      if (body.type === 'userFillsByTime') {
        assert.equal(body.user, friend);
        return [{ coin: 'BTC', px: '100000', sz: '0.01', oid: 11, tid, time: fillTime, builderFee: '0.5', feeToken: 'USDC' }];
      }
      return chain(url, body);
    };
    const cfg = rewardsConfig({ enabled: true, started_at: new Date(Date.now() - 3 * 86400e3).toISOString() });
    await db(`DELETE FROM referral_fee_events WHERE source = 'hl_builder'`);
    const r = await captureReferralFees({ db, loadCfg: async () => cfg, feeReceiver: RECV, builder: BUILDER, post, price: prices });
    assert.equal(r.swaps.counted, 1);
    assert.equal(r.swaps.checked, 1);
    assert.equal(r.hl.counted, 1);
    const again = await captureReferralFees({ db, loadCfg: async () => cfg, feeReceiver: RECV, builder: BUILDER, post, price: prices });
    assert.equal(again.swaps.checked, 0);
    assert.equal(again.hl.counted, 0);
    const view = await inviterEarnings(db, ids[inviter], cfg);
    assert.equal(view.earned_usd, 0.26);
    assert.equal(view.trading_friends, 1);
  } finally {
    await db(`DELETE FROM referral_fee_events WHERE wallet_address = ANY($1::text[])`, [[friend, stranger]]);
    await db(`DELETE FROM user_activity WHERE wallet_address = ANY($1::text[])`, [[friend, stranger]]);
    await db(`DELETE FROM users WHERE id = ANY($1::uuid[])`, [Object.values(ids)]);
  }
});
