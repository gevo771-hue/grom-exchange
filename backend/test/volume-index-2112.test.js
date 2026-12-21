/* Public volume index (21.12, task TZ-PUBLIC-VOLUME-API): daily sync, other routes proven on-chain, new chains. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  CHAIN_KEY_BY_ID, INDEXED_FROM, REQUIRED_COVERAGE_SOURCES, coveredByAllSources, buildMetaPayload,
} from '../src/dimensions/store.js';
import { mapLifiTransferToFill, assertSyncWindow } from '../src/dimensions/lifi-sync.js';
import { contiguousEndSec, planWindows, indexTargetSec, runDailyIndex } from '../src/dimensions/daily-sync.js';
import { checkRouteSwap, checkPendingRouteSwaps, gromProof, swapInput } from '../src/dimensions/route-index.js';

const DAY = 86400;
const IDX = Math.floor(INDEXED_FROM.getTime() / 1000);
const FEE = '0xcfef272536d6e91a4945063d40ac7cba7eb657b5';
const WALLET = '0x1111111111111111111111111111111111111111';
const USDC = '0xa0b86991c6218b36c1d19d4a2e9eb0ce3606eb48';
const ROUTER = '0x6131b5fae19ea4f9d964eac0408e4408b66337b5';
const TRANSFER = '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef';
const topic = (a) => '0x' + a.toLowerCase().replace(/^0x/, '').padStart(64, '0');
const word = (n) => '0x' + BigInt(n).toString(16).padStart(64, '0');
const HASH = '0x' + 'ab'.repeat(32);
const BLOCK_TS = 1797508800; // 2026-12-17 12:00 UTC

test('new swap networks are in the ledger map; LI.FI Solana id is stored as 1000001', () => {
  for (const [id, key] of [[59144, 'linea'], [4663, 'robinhood'], [999, 'hyperevm'], [143, 'monad'], [5042, 'arc'], [9745, 'plasma'], [196, 'xlayer'], [728126428, 'tron'], [20000000000001, 'bitcoin']]) {
    assert.equal(CHAIN_KEY_BY_ID[id], key);
  }
  const t = {
    status: 'DONE', metadata: { integrator: 'grom-exchange' }, transactionId: 'x1', tool: 'mayan',
    sending: { chainId: 1151111081099710, txHash: '5Sig', timestamp: BLOCK_TS, amountUSD: '12.5', token: {} },
    receiving: { chainId: 1, token: {} }, feeCosts: [],
  };
  assert.equal(mapLifiTransferToFill(t).chainId, 1000001);
  assert.equal(mapLifiTransferToFill({ ...t, sending: { ...t.sending, chainId: 4663 } }).chainId, 4663);
});

test('LI.FI windows over 90 days are refused before calling LI.FI', () => {
  const nowMs = (IDX + 200 * DAY) * 1000;
  assert.throws(() => assertSyncWindow({ fromTimestamp: IDX, toTimestamp: IDX + 91 * DAY, nowMs }), /sync_window_too_long/);
  assert.doesNotThrow(() => assertSyncWindow({ fromTimestamp: IDX, toTimestamp: IDX + 30 * DAY, nowMs }));
});

test('a day is indexed only when every required source covered it', () => {
  assert.deepEqual([...REQUIRED_COVERAGE_SOURCES], ['lifi_analytics', 'grom_routes']);
  const a = IDX * 1000;
  const b = (IDX + DAY) * 1000;
  const row = (source) => ({ source, covered_from: new Date(a), covered_to: new Date(b) });
  const nowMs = b + DAY * 1000;
  assert.equal(coveredByAllSources([row('lifi_analytics')], a, b, { nowMs }), false);
  assert.equal(coveredByAllSources([row('lifi_analytics'), row('grom_routes')], a, b, { nowMs }), true);
});

test('meta shows a chain as covered only up to where both sources reached', async () => {
  const iso = (s) => new Date(s * 1000).toISOString();
  const rows = [
    { product: 'swap', chain_id: '1', source: 'lifi_analytics', first_from: iso(IDX), watermark: iso(IDX + 10 * DAY), windows: 2 },
    { product: 'swap', chain_id: '1', source: 'grom_routes', first_from: iso(IDX), watermark: iso(IDX + 5 * DAY), windows: 1 },
    { product: 'swap', chain_id: '59144', source: 'lifi_analytics', first_from: iso(IDX), watermark: iso(IDX + 10 * DAY), windows: 1 },
  ];
  const meta = await buildMetaPayload({ dbQuery: async () => ({ rows }), nowMs: (IDX + 40 * DAY) * 1000 });
  assert.equal(meta.chainsCovered.swap.ethereum.watermark, iso(IDX + 5 * DAY));
  assert.equal(meta.chainsCovered.swap.linea, undefined);
  assert.ok(meta.rules.some((r) => /Velora, KyberSwap, Squid/.test(r)));
});

test('daily plan: catch up from the earliest unbroken coverage, 30-day windows, one hour after the UTC day', () => {
  const rows = [
    { source: 'lifi_analytics', chain_id: '1', covered_from: new Date(IDX * 1000), covered_to: new Date((IDX + 24 * DAY) * 1000) },
  ];
  /* Chain 1 is covered to 15.09, every other ledger chain from nothing → start at indexedFrom. */
  assert.equal(contiguousEndSec(rows, 'lifi_analytics'), IDX);
  assert.equal(contiguousEndSec(rows, 'lifi_analytics', [1]), IDX + 24 * DAY);
  /* A gap stops the cursor. */
  const gap = [...rows, { source: 'lifi_analytics', chain_id: '1', covered_from: new Date((IDX + 30 * DAY) * 1000), covered_to: new Date((IDX + 40 * DAY) * 1000) }];
  assert.equal(contiguousEndSec(gap, 'lifi_analytics', [1]), IDX + 24 * DAY);
  assert.deepEqual(planWindows(IDX, IDX + 65 * DAY), [[IDX, IDX + 30 * DAY], [IDX + 30 * DAY, IDX + 60 * DAY], [IDX + 60 * DAY, IDX + 65 * DAY]]);
  const midnight = Date.UTC(2026, 11, 22) / 1000;
  assert.equal(indexTargetSec((midnight + 30 * 60) * 1000), midnight - DAY);
  assert.equal(indexTargetSec((midnight + 61 * 60) * 1000), midnight);
});

test('runDailyIndex: routes checked then covered; LI.FI windows in order, stops at the first failure', async () => {
  const nowMs = (IDX + 70 * DAY + 2 * 3600) * 1000;
  const target = IDX + 70 * DAY;
  const lifiCalls = [];
  let routesCov = null;
  const res = await runDailyIndex({
    db: async () => ({ rows: [] }),
    nowMs,
    feeReceiver: FEE,
    routeCheck: async ({ beforeSec }) => { assert.equal(beforeSec, target + 3600); return { complete: true, counts: { counted: 1 } }; },
    recordRoutes: async (args) => { routesCov = args; return { failures: [] }; },
    lifiSync: async ({ fromTimestamp, toTimestamp }) => {
      lifiCalls.push([fromTimestamp, toTimestamp]);
      if (lifiCalls.length === 2) throw Object.assign(new Error('lifi down'), { code: 'lifi_transfers_http_error' });
      return { fetched: 0, upserted: 0 };
    },
  });
  assert.deepEqual([routesCov.fromSec, routesCov.toSec], [IDX, target]);
  assert.deepEqual(lifiCalls, [[IDX, IDX + 30 * DAY], [IDX + 30 * DAY, IDX + 60 * DAY]]);
  assert.equal(res.lifi[1].error, 'lifi_transfers_http_error');

  /* Routes incomplete (something to retry) → no routes coverage recorded. */
  routesCov = null;
  await runDailyIndex({
    db: async () => ({ rows: [] }), nowMs, feeReceiver: FEE,
    routeCheck: async () => ({ complete: false, counts: { retry: 1 } }),
    recordRoutes: async (args) => { routesCov = args; return { failures: [] }; },
    lifiSync: async () => ({ fetched: 0, upserted: 0 }),
  });
  assert.equal(routesCov, null);
});

/* ── one swap on another route ── */
function chainStub({ input = '0x' + '00'.repeat(4) + FEE.slice(2).padStart(64, '0'), from = WALLET, status = '0x1', logs, value = '0x0', to = ROUTER, missing = false, down = false } = {}) {
  const defaultLogs = [
    { address: USDC, topics: [TRANSFER, topic(WALLET), topic(ROUTER)], data: word(250_000_000n) }, // 250 USDC in
    { address: USDC, topics: [TRANSFER, topic(ROUTER), topic(FEE)], data: word(500_000n) }, // 0.5 USDC fee
  ];
  return async (_url, body) => {
    if (down) throw new Error('rpc down');
    const m = body.method;
    if (m === 'eth_getTransactionByHash') return { result: missing ? null : { from, to, input, value } };
    if (m === 'eth_getTransactionReceipt') return { result: missing ? null : { status, blockNumber: '0x10', logs: logs || defaultLogs } };
    if (m === 'eth_getBlockByNumber') return { result: { timestamp: '0x' + BLOCK_TS.toString(16) } };
    if (m === 'eth_call') return { result: word(6) };
    throw new Error('unexpected ' + m);
  };
}
const prices = (map = {}) => async (ts, keys) => {
  assert.equal(ts, BLOCK_TS); // priced at the block time, never "now"
  const out = new Map();
  for (const k of keys) {
    if (map[k]) out.set(k, map[k]);
    else if (k === `ethereum:${USDC}`) out.set(k, { price: 1, decimals: 6, confidence: 0.99 });
    else if (k === 'coingecko:ethereum') out.set(k, { price: 2000, decimals: null, confidence: 0.99 });
  }
  return out;
};
const rec = (over = {}) => ({ id: 7, wallet_address: WALLET, tx_hash: HASH, created_at: new Date((BLOCK_TS - 60) * 1000).toISOString(), detail: { aggregator: 'KyberSwap', fromChainId: 1 }, ...over });
const opts = (over = {}) => ({ feeReceiver: FEE, post: chainStub(), prices: prices(), nowMs: (BLOCK_TS + 3600) * 1000, ...over });

test('counted: GROM fee receiver in calldata, volume = input × price at block time, fee from the fee transfer', async () => {
  const r = await checkRouteSwap(rec(), opts());
  assert.equal(r.verdict, 'counted');
  assert.equal(r.fill.volumeUsd, 250);
  assert.equal(r.fill.feeUsd, 0.5);
  assert.equal(r.fill.executedAt, new Date(BLOCK_TS * 1000).toISOString());
  assert.equal(r.fill.attribution, 'grom_route:fee_receiver_in_calldata');
  assert.equal(r.fill.status, 'confirmed');
  assert.equal(r.fill.chainId, 1);
});

test('verdicts that are never counted', async () => {
  assert.equal((await checkRouteSwap(rec({ detail: { aggregator: 'LiFi', lifiTool: 'across', fromChainId: 1 } }), opts())).verdict, 'lifi');
  assert.equal((await checkRouteSwap(rec({ tx_hash: '5'.repeat(88) }), opts())).verdict, 'unverifiable');
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ input: '0x1234', logs: [{ address: USDC, topics: [TRANSFER, topic(WALLET), topic(ROUTER)], data: word(1_000_000n) }] }) }))).verdict, 'not_grom');
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ from: '0x2222222222222222222222222222222222222222' }) }))).verdict, 'rejected');
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ status: '0x0' }) }))).verdict, 'rejected');
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ to: '0x1231DEB6f5749EF6cE6943a275A1D3E7486F4EaE' }) }))).verdict, 'lifi');
  const twoTokens = [
    { address: USDC, topics: [TRANSFER, topic(WALLET), topic(ROUTER)], data: word(1n) },
    { address: '0xdac17f958d2ee523a2206206994597c13d831ec7', topics: [TRANSFER, topic(WALLET), topic(ROUTER)], data: word(1n) },
  ];
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ logs: twoTokens }) }))).verdict, 'unverifiable');
  const lowConf = prices({ [`ethereum:${USDC}`]: { price: 1, decimals: 6, confidence: 0.5 } });
  assert.equal((await checkRouteSwap(rec(), opts({ prices: lowConf }))).verdict, 'unverifiable');
});

test('not found: retry within a day, final after; RPC down for 3 days → unverifiable, never blocks forever', async () => {
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ missing: true }) }))).verdict, 'retry');
  const old = rec({ created_at: new Date((BLOCK_TS - 2 * DAY) * 1000).toISOString() });
  assert.equal((await checkRouteSwap(old, opts({ post: chainStub({ missing: true }) }))).verdict, 'rejected');
  assert.equal((await checkRouteSwap(rec(), opts({ post: chainStub({ down: true }) }))).verdict, 'retry');
  const veryOld = rec({ created_at: new Date((BLOCK_TS - 4 * DAY) * 1000).toISOString() });
  const r = await checkRouteSwap(veryOld, opts({ post: chainStub({ down: true }) }));
  assert.equal(r.verdict, 'unverifiable');
  assert.match(r.evidence.reason, /^gave_up:/);
});

test('native input: the recorded amount can only lower it (bridge gas fee in value)', async () => {
  const logs = [{ address: USDC, topics: [TRANSFER, topic(ROUTER), topic(FEE)], data: word(1n) }];
  const r = await checkRouteSwap(rec({ detail: { aggregator: 'Squid (Axelar)', fromChainId: 1, amt: '0.1' } }),
    opts({ post: chainStub({ value: '0x' + (12n * 10n ** 16n).toString(16), logs }) })); // 0.12 ETH sent
  assert.equal(r.verdict, 'counted');
  assert.equal(r.fill.volumeUsd, 200); // 0.1 ETH × 2000, not 0.12
  assert.equal(r.fill.evidence.loweredToRecordedAmount, true);
  assert.equal(gromProof({ input: '0x' }, { logs }, FEE), 'fee_transfer');
  assert.equal(swapInput({ value: '0x0' }, { logs: [] }, WALLET).error, 'no_input_found');
});

test('checkPendingRouteSwaps: one verdict per record, counted once, duplicates never summed', async () => {
  const records = [rec({ id: 1 }), rec({ id: 2 }), rec({ id: 3, tx_hash: '0x' + 'cd'.repeat(32) })];
  const checks = new Map();
  const ledger = new Set();
  const upserts = [];
  const db = async (sql, params) => {
    if (/FROM user_activity/.test(sql)) return { rows: records.filter((r) => !checks.has(String(r.id))).slice(0, params[1]) };
    if (/FROM dimension_fills/.test(sql)) return { rows: ledger.has(params[0].toLowerCase()) ? [{ 1: 1 }] : [] };
    if (/INSERT INTO dimension_route_checks/.test(sql)) { checks.set(String(params[0]), params[3]); return { rows: [] }; }
    throw new Error('unexpected sql ' + sql.slice(0, 60));
  };
  const upsert = async (fill) => { upserts.push(fill); ledger.add(fill.txHash.toLowerCase()); };
  const post = chainStub();
  const r = await checkPendingRouteSwaps({ db, beforeSec: BLOCK_TS + DAY, feeReceiver: FEE, post, prices: prices(), nowMs: (BLOCK_TS + 3600) * 1000, upsert });
  assert.equal(r.complete, true);
  assert.equal(upserts.length, 2); // records 1 and 3; record 2 repeats record 1's transaction
  assert.equal(checks.get('2'), 'rejected');
  assert.deepEqual(r.counts, { counted: 2, lifi: 0, not_grom: 0, rejected: 1, unverifiable: 0, retry: 0 });

  /* Something to retry → not complete, and it is not stored as a verdict. */
  const checks2 = new Map();
  const db2 = async (sql, params) => {
    if (/FROM user_activity/.test(sql)) return { rows: [rec({ id: 9 })].filter((r) => !checks2.has(String(r.id))) };
    if (/INSERT INTO dimension_route_checks/.test(sql)) { checks2.set(String(params[0]), params[3]); return { rows: [] }; }
    return { rows: [] };
  };
  const r2 = await checkPendingRouteSwaps({ db: db2, beforeSec: BLOCK_TS + DAY, feeReceiver: FEE, post: chainStub({ down: true }), prices: prices(), nowMs: (BLOCK_TS + 3600) * 1000, upsert });
  assert.equal(r2.complete, false);
  assert.equal(checks2.size, 0);
});

/* ── public volume feed (CoinGecko / CMC shape) ── */
import { volumeTickers, volumeSummary, units } from '../src/dimensions/market-feed.js';

test('tickers: same-chain pairs only, amounts from the chain, summed per pair', async () => {
  assert.equal(units('2500000', 6), 2.5);
  assert.equal(units('abc', 6), null);
  const nowMs = Date.UTC(2026, 11, 21, 12);
  const at = (h) => new Date(nowMs - h * 3600_000).toISOString();
  const rows = [
    { chain_id: '42161', token_in: USDC, token_out: '0x0000000000000000000000000000000000000000', amount_in: '10000000', amount_out: '5000000000000000', decimals_in: 6, decimals_out: 18, volume_usd: 10, executed_at: at(5), receiving_chain_id: '42161', sym_in: 'USDC', sym_out: 'ETH' },
    { chain_id: '42161', token_in: USDC, token_out: '0x0000000000000000000000000000000000000000', amount_in: '20000000', amount_out: '10000000000000000', decimals_in: 6, decimals_out: 18, volume_usd: 20, executed_at: at(2), receiving_chain_id: '42161', sym_in: 'USDC', sym_out: 'ETH' },
    /* cross-chain transfer: summary only, never a pair */
    { chain_id: '1', token_in: USDC, token_out: USDC, amount_in: '5000000', amount_out: '4990000', decimals_in: 6, decimals_out: 6, volume_usd: 5, executed_at: at(1), receiving_chain_id: '8453' },
  ];
  let params = null;
  const list = await volumeTickers({ db: async (_sql, p) => { params = p; return { rows }; }, nowMs });
  assert.equal(params[0], new Date(nowMs - 86400_000).toISOString());
  assert.equal(list.length, 1);
  const t = list[0];
  assert.equal(t.ticker_id, `arbitrum:${USDC}_arbitrum:0x0000000000000000000000000000000000000000`);
  assert.equal(t.base_volume, '30');
  assert.equal(t.target_volume, '0.015');
  assert.equal(t.volume_usd, '30');
  assert.equal(t.trades, 2);
  assert.equal(t.pool_id, null);
  assert.equal(Number(t.last_price), 0.0005);
});

test('summary: confirmed totals by chain for 24 h / 7 d / 30 d', async () => {
  const s = await volumeSummary({
    db: async () => ({ rows: [
      { chain_id: '1', v24: 11.08, n24: 1, v7: 20, v30: 40.5, n30: 4 },
      { chain_id: '4663', v24: 0, n24: 0, v7: 0, v30: 12.25, n30: 2 },
    ] }),
    nowMs: Date.UTC(2026, 11, 21, 12),
  });
  assert.equal(s.volumeUsd24h, 11.08);
  assert.equal(s.volumeUsd30d, 52.75);
  assert.equal(s.byChain[1].chainKey, 'robinhood');
  assert.equal(s.type, 'dex_aggregator');
});
