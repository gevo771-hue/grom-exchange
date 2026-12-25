import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWaitingSwaps, mapLifiStatus, sameChainOutcome, squidOutcome, unitsToDecimal, WAITING_STATUSES } from '../src/activity/swap-status-sync.js';
import { tradeFacts } from '../src/activity/trade-facts.js';

const HASH = '0x' + 'ab'.repeat(32);
const DONE = {
  status: 'DONE', substatus: 'COMPLETED', tool: 'mayan',
  sending: { chainId: 42161, amountUSD: '3.9808' },
  receiving: { chainId: 56, amount: '189370554000000000000', amountUSD: '3.9200', timestamp: 1796206379, token: { symbol: 'IDOL', decimals: 18 } },
};

test('LI.FI amounts are turned into exact decimals', () => {
  assert.equal(unitsToDecimal('189370554000000000000', 18), '189.370554');
  assert.equal(unitsToDecimal('5', 6), '0.000005');
  assert.equal(unitsToDecimal('1000000', 6), '1');
  assert.equal(unitsToDecimal('12', 0), '12');
  assert.equal(unitsToDecimal('abc', 6), null);
  assert.equal(unitsToDecimal('1', 99), null);
});

test('LI.FI DONE / FAILED / PENDING map to admin statuses', () => {
  const done = mapLifiStatus(DONE, '2026-12-02T13:00:00.000Z');
  assert.equal(done.status, 'done');
  assert.deepEqual(done.patch, {
    lifiCheckedAt: '2026-12-02T13:00:00.000Z', lifiStatus: 'DONE', lifiSubstatus: 'COMPLETED', lifiTool: 'mayan',
    receivedSym: 'IDOL', receivedAmount: '189.370554', receivedUsd: '3.9200', receivedChainId: 56,
    receivedAt: '2026-12-02T10:12:59.000Z', sentUsd: '3.9808',
  });
  assert.equal(mapLifiStatus({ status: 'FAILED', substatus: 'REFUNDED' }).status, 'failed');
  const pending = mapLifiStatus({ status: 'PENDING', substatus: 'WAIT_DESTINATION_TRANSACTION' });
  assert.equal(pending.status, null);
  assert.equal(pending.patch.lifiStatus, 'PENDING');
  assert.equal(mapLifiStatus({ status: 'NOT_FOUND' }).status, null);
});

test('waiting swaps: one LI.FI lookup each, DONE rows updated by id, nothing else touched', async () => {
  const calls = [];
  const rows = [
    { id: 7, tx_hash: HASH, status: 'bridging', detail: { fromChainId: 42161 } },
    { id: 8, tx_hash: '0x' + 'cd'.repeat(32), status: 'submitted', detail: {} },
    { id: 9, tx_hash: 'not-a-hash', status: 'bridging', detail: {} },
  ];
  const query = async (sql, params) => {
    calls.push({ sql, params });
    if (/^\s*SELECT/.test(sql)) return { rows };
    return { rowCount: 1 };
  };
  const looked = [];
  const getStatus = async (hash, opts) => {
    looked.push([hash, opts.fromChain]);
    return hash === HASH ? DONE : { status: 'PENDING' };
  };
  const r = await checkWaitingSwaps({ query, getStatus, now: () => new Date('2026-12-02T13:00:00Z') });
  assert.deepEqual(r, { checked: 2, done: 1, failed: 0, partial: 0, waiting: 1, errors: 0 });
  assert.deepEqual(looked, [[HASH, 42161], ['0x' + 'cd'.repeat(32), undefined]]);
  const sel = calls[0];
  assert.match(sel.sql, /product = 'swap'/);
  assert.match(sel.sql, /INTERVAL '7 days'/);
  assert.deepEqual(sel.params, [WAITING_STATUSES]);
  const upd = calls.filter((c) => /^\s*UPDATE/.test(c.sql));
  assert.equal(upd.length, 2);
  assert.match(upd[0].sql, /SET status = \$2, detail = COALESCE\(detail, '\{\}'::jsonb\) \|\| \$3::jsonb WHERE id = \$1/);
  assert.deepEqual(upd[0].params.slice(0, 2), [7, 'done']);
  assert.doesNotMatch(upd[1].sql, /SET status/);
  assert.equal(JSON.parse(upd[1].params[1]).lifiStatus, 'PENDING');
});

test('waiting swaps: rate limit stops the pass, a broken database does not throw', async () => {
  const query = async (sql) => (/SELECT/.test(sql) ? { rows: [{ id: 1, tx_hash: HASH, status: 'bridging', detail: {} }, { id: 2, tx_hash: HASH, status: 'bridging', detail: {} }] } : { rowCount: 1 });
  let n = 0;
  const r = await checkWaitingSwaps({ query, getStatus: async () => { n++; throw Object.assign(new Error('x'), { code: 'rate_limited' }); } });
  assert.equal(n, 1);
  assert.equal(r.errors, 1);
  const broken = await checkWaitingSwaps({ query: async () => { throw new Error('db down'); }, getStatus: async () => DONE });
  assert.equal(broken.errors, 1);
});

test('admin swap card: the server check outranks the browser stage', () => {
  const row = {
    product: 'swap', action: 'swap', status: 'done', tx_hash: HASH, wallet_address: '0x' + '1'.repeat(40), asset: 'USDT',
    detail: { from: 'USDT', to: 'IDOL', amt: '3.984858', fromChainId: 42161, toChainId: 56, stage: 'bridging',
      lifiStatus: 'DONE', receivedAmount: '189.370554', receivedSym: 'IDOL', receivedUsd: '3.9200' },
  };
  const t = tradeFacts(row);
  assert.equal(t.stage, 'Завершено · подтверждено LiFi');
  assert.equal(t.execution_label, 'LiFi подтвердил завершение (проверка сервера)');
  assert.deepEqual(t.fields.find((f) => f.label === 'Получено (LiFi)'), { label: 'Получено (LiFi)', value: '189.370554 IDOL ≈ $3.9200' });
  assert.equal(t.network, 'Arbitrum → BNB Chain');
  const failed = tradeFacts({ ...row, status: 'failed', detail: { ...row.detail, lifiStatus: 'FAILED' } });
  assert.equal(failed.stage, 'Сбой · по данным LiFi');
});

test('the checker is started only on the leader and can be switched off', () => {
  const src = (p) => import('node:fs').then((fs) => fs.readFileSync(new URL(p, import.meta.url), 'utf8'));
  return src('../src/server.js').then((s) => {
    const block = s.slice(s.indexOf('if (isLeader) {'), s.indexOf("app.post('/api/swap/quote'"));
    assert.match(block, /GROM_SWAP_STATUS_SYNC !== '0'/);
    assert.match(block, /startSwapStatusSync\(\)/);
    assert.match(s, /try \{ stopSwapStatus\(\); \} catch \(_\) \{\}/);
  });
});

/* 25.12: IDOL → ETH went through Squid, LI.FI does not know it, and History said «bridging» a day after the ETH arrived. */
const ROUTER = '0xce16f69375520ab01377ce7b88f5ba8c48f8d666';
const DEST = '0x' + '12'.repeat(32);
const PAYLOAD = '0x' + '34'.repeat(32);
const GMP = { found: true, bridgeExecuted: true, sourceTxHash: HASH, destinationChainId: 1, destinationTxHash: DEST, payloadHash: PAYLOAD, routerAddress: ROUTER };
const EV = {
  done: { address: ROUTER, topics: ['0x7c3aa10c5d96985be6de7d2e6fa79bdef95a95a9cb272f4113b3fe1ca89fedae', PAYLOAD], data: '0x' },
  partial: { address: ROUTER, topics: ['0xdd7b1484db8d21f4fbda2407f2920037dc379dd66e18b0851aa9d6c14ef493b9', PAYLOAD, '0x' + '0'.repeat(64)], data: '0x' },
};
const receipt = (...logs) => ({ transactionHash: DEST, to: ROUTER, status: '0x1', logs });
const outcome = (gmp, rcpt) => squidOutcome(HASH, { getGmp: async () => gmp, getReceipt: async () => rcpt });

test('Squid: done only with its own event for this very swap', async () => {
  assert.deepEqual(await outcome(GMP, receipt(EV.done)), { status: 'done', patch: { squidStatus: 'DONE', destTxHash: DEST, receivedChainId: 1 } });
  assert.equal((await outcome(GMP, receipt(EV.partial))).status, 'partial');
  assert.equal((await outcome(GMP, receipt())).status, null);
  assert.equal((await outcome(GMP, null)).status, null);
  assert.equal((await outcome(GMP, receipt({ ...EV.done, address: '0x' + '9'.repeat(40) }))).status, null, 'another contract');
  assert.equal((await outcome(GMP, receipt({ ...EV.done, topics: [EV.done.topics[0], DEST] }))).status, null, 'another swap');
  assert.equal((await outcome(GMP, { ...receipt(EV.done), status: '0x0' })).status, null, 'reverted');
  assert.equal((await outcome({ ...GMP, bridgeExecuted: false }, receipt(EV.done))).status, null, 'still on the way');
  assert.equal(await outcome({ found: false }, receipt(EV.done)), null, 'not a Squid route');
});

test('waiting swaps: Squid is asked only when LI.FI does not know the transaction', async () => {
  const run = async (lifi, getSquid) => {
    const upd = [];
    const query = async (sql, params) => {
      if (/^\s*SELECT/.test(sql)) return { rows: [{ id: 7, tx_hash: HASH, status: 'bridging', detail: {} }] };
      upd.push({ sql, params });
      return { rowCount: 1 };
    };
    return { r: await checkWaitingSwaps({ query, getStatus: async () => lifi, getSquid }), upd };
  };
  const ok = await run({ status: 'NOT_FOUND' }, async () => ({ status: 'done', patch: { squidStatus: 'DONE', destTxHash: DEST } }));
  assert.equal(ok.r.done, 1);
  assert.deepEqual(ok.upd[0].params.slice(0, 2), [7, 'done']);
  assert.equal(JSON.parse(ok.upd[0].params[2]).squidStatus, 'DONE');
  await run(DONE, async () => assert.fail('not needed'));
  await run({ status: 'PENDING' }, async () => assert.fail('not needed'));
  const down = await run({ status: 'NOT_FOUND' }, async () => { throw new Error('axelar down'); });
  assert.equal(down.r.errors, 1);
  assert.doesNotMatch(down.upd[0].sql, /SET status/, 'no guess when nobody answered');
});

test('admin swap card: a Squid swap checked on chain is finished', () => {
  const t = tradeFacts({ product: 'swap', action: 'swap', status: 'done', tx_hash: HASH, asset: 'IDOL', detail: { from: 'IDOL', to: 'ETH', stage: 'bridging', squidStatus: 'DONE', lifiStatus: 'NOT_FOUND' } });
  assert.equal(t.stage, 'Завершено · подтверждено в блокчейне');
});

test('a same-network swap is settled by its own receipt; another network is not', async () => {
  const run = (detail, status, hash = HASH) => sameChainOutcome(HASH, detail, { getReceipt: async () => ({ transactionHash: hash, status }) });
  assert.equal((await run({ fromChainId: 42161, toChainId: 42161 }, '0x1')).status, 'done');
  assert.equal((await run({ fromChainId: 42161, toChainId: 42161 }, '0x0')).status, 'failed');
  assert.equal(await run({ fromChainId: 42161, toChainId: 1 }, '0x1'), null, 'the source receipt does not prove delivery');
  assert.equal(await run({ fromChainId: 42161 }, '0x1'), null, 'destination not recorded');
  assert.equal(await run({ fromChainId: 42161, toChainId: 42161 }, '0x1', DEST), null);
});
