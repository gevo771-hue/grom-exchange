import test from 'node:test';
import assert from 'node:assert/strict';
import { checkWaitingSwaps, mapLifiStatus, unitsToDecimal, WAITING_STATUSES } from '../src/activity/swap-status-sync.js';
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
  assert.deepEqual(r, { checked: 2, done: 1, failed: 0, waiting: 1, errors: 0 });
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
