/* 24.12, live test with a real wallet: tabs follow each other, the stocks line, delivery, gas on Ethereum. */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { normalizeSolRpcRequest } from '../src/wallet/sol-rpc.js';

const read = (f) => readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const src = read('grom-wallet.js');
const stocks = read('grom-stocks.js');
const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); assert.ok(i >= 0 && j > i, a); return src.slice(i, j); };
const A = '0xe61E6D7bdC744B2C7d49D42c6b727c988ACeAc79';

function tab({ label = '', out = false, connected = false }) {
  const log = [];
  const c = vm.createContext({ log, currentAccount: null, wcProvider: { accounts: [A] }, sessionStorage: {},
    localStorage: { getItem: (k) => (k === 'grom_wallet_label' ? label : k === 'grom:logged_out' ? (out ? '1' : null) : null) },
    document: { getElementById: () => ({ classList: { contains: () => connected } }), addEventListener() {}, dispatchEvent: (e) => log.push(e.type) },
    window: { GROM_CONN: { connected, label: '' }, addEventListener() {}, dispatchEvent() {}, setWalletLabel: (t) => log.push('label ' + t) },
    CustomEvent: class { constructor(type) { this.type = type; } }, setTimeout: () => log.push('restore'),
    gwLoggedOutNow: () => out, gwAnyChainAddrOk: (a) => /^0x/.test(a), gwAddrOk: (a) => /^0x/.test(a),
    gwShortWalletLabel: (a) => a.slice(0, 6), gwTabSignerRestore() {}, gwClearWalletUiState: () => log.push('cleared') });
  vm.runInContext(cut('function gwTabWalletSync()', 'async function gwTabSignerRestore'), c);
  return { r: c.gwTabWalletSync(), log, c };
}
test('a tab opened earlier takes the wallet connected in another tab', () => {
  const { r, log, c } = tab({ label: A });
  assert.equal(r, 'in');
  assert.equal(c.window.GROM_CONN.connected, true);
  assert.deepEqual(log, ['label 0xe61E', 'grom:wallet-connected', 'restore']);
});
test('a logout in another tab clears this one; nothing happens when both agree', () => {
  assert.equal(tab({ label: '', out: true, connected: true }).r, 'out');
  assert.equal(tab({ label: A, connected: true }).r, '');
  assert.equal(tab({ label: '', out: true }).r, '');
  assert.equal(tab({}).r, '');
});

test('stocks leave the wallet line, the sum stays the same', async () => {
  const MSFT = '0xe93237C50D904957Cf27E7B1133b510C669c2e74';
  const entry = { known: true, prices: {}, chains: [{ chainId: 4663, meta: { native: 'ETH' }, data: { nativeEth: 0.001,
    tokens: { MSFT: 0.003913, USDG: 2 }, tokenMeta: { MSFT: { address: MSFT, priceUSD: 460 }, USDG: { address: '0x' + '1'.repeat(40), priceUSD: 1 } } } }] };
  const c = vm.createContext({ Number, Object, String, Date, Promise, GW_STOCK_BY_CONTRACT: {}, setTimeout,
    window: { __gwTkStockTags: { map: new Map([['4663:e93237c50d90', 'stock']]), tick: new Map([['4663:e93237c50d90', 'MSFT']]) } },
    gwTkStockTags: () => true, gwOcFetchPrices: async () => ({ ETH: 1500 }), gwOcConnectedAddress: () => A, gwMpDexPnl: () => 0,
    gwOcCardRead: () => ({ done: Promise.resolve(entry) }) });
  vm.runInContext(cut('async function gwMpDexFetchOnchain()', 'async function gwMpDexFetchTrade') + cut('function gwStockTicker(', '/** Stocks on Solana live'), c);
  const o = await c.gwMpDexFetchOnchain();
  assert.ok(Math.abs(o.usd - 3.5) < 1e-9);
  assert.ok(Math.abs(o.stocks.usd - 0.003913 * 460) < 1e-9);
  assert.deepEqual([...o.stocks.syms], ['MSFT']);
});

test('a source that did not answer keeps its last figure', async () => {
  const c = vm.createContext({ Date, Number, Set, Promise, GW_MP_DEX_TTL: 1, _gwMpDexCache: { at: 0, data: { pred: { usd: 4, positionsN: 1 }, xst: { solUsd: 7, solSyms: ['TSLA'] } } },
    window: {}, _gwMpDexInflight: null, gwMpDexConnected: () => true, gwMpDexSaveSnap() {}, gwMpDexReadSnap: () => null,
    gwMpDexFetchOnchain: async () => ({ usd: 10, stocks: { usd: 2, syms: ['TSLA'] } }), gwMpDexFetchTrade: async () => ({ usd: 1 }),
    gwMpDexFetchPred: async () => null, gwMpDexFetchSolStocks: async () => null });
  vm.runInContext(cut('async function gwMpDexLoad(', 'function gwMpDexEnsureSlot'), c);
  const d = await c.gwMpDexLoad(true);
  assert.equal(d.total, 24);
  assert.equal(d.xst.usd, 9);
  assert.equal(d.xst.positionsN, 1);
});

test('counts are declined', () => {
  const c = vm.createContext({});
  vm.runInContext(cut('function gwMpDexCount(', 'function gwMpDexFmt('), c);
  const ru = { pos: 'позиций', pos1: 'позиция', pos2: 'позиции' };
  assert.deepEqual([1, 2, 5, 11, 12, 21, 22].map((n) => c.gwMpDexCount(n, ru, 'pos').split(' ')[1]),
    ['позиция', 'позиции', 'позиций', 'позиций', 'позиций', 'позиция', 'позиции']);
  assert.equal(c.gwMpDexCount(1, { pos: 'positions', pos1: 'position' }, 'pos'), '1 position');
  assert.equal(c.gwMpDexCount(21, { pos: 'positions', pos1: 'position' }, 'pos'), '21 positions');
});

test('gas on Ethereum counts the tip a wallet pays, other networks keep the provider figure', () => {
  const c = vm.createContext({ Number, Math, window: { __gwGasWei: { 1: 0.28e9 }, __gwNativePx: { 1: 1529 } }, gwSwapQuoteGasUnits: (q) => q.units });
  vm.runInContext(cut('const GW_ETH_WALLET_TIP_WEI', '/** Units for a reserve'), c);
  const usd = c.gwPaidGasUsd({ units: 153952 }, 1, 0.03);
  assert.ok(Math.abs(usd - 0.3012) < 0.002, String(usd));
  assert.equal(c.gwPaidGasUsd({ units: 153952 }, 56, 0.01), 0.01);
  assert.equal(c.gwPaidGasUsd({}, 1, 0.03), 0.03);
});

test('coins are read again when the wallet adds an address meanwhile', async () => {
  let key = 'evm', n = 0;
  const c = vm.createContext({ Number, window: {}, gwTkHoldingsOwner: () => ({ key }), gwStocksIsSolChain: () => false,
    gwStocksTokenRef: (chainId, sym) => ({ chainId, sym }),
    gwTkLoadHoldings: async () => { if (!n++) { key = 'evm|sol'; return []; } return [{ chainId: 1, sym: 'ETH', amt: 1, usd: 1500 }]; } });
  vm.runInContext(cut('window.gwStocksHoldings = async', '/** Follow a cross-network'), c);
  assert.equal((await c.window.gwStocksHoldings()).length, 1);
});

test('delivery: pending, then done with the real amount', async () => {
  const answers = [{ status: 'PENDING' }, { status: 'DONE', substatus: 'COMPLETED', receiving: { amount: '3913088430798254', token: { decimals: 18, symbol: 'MSFT' } } }];
  const c = vm.createContext({ Date, Number, String, URLSearchParams, window: {}, GW_LIFI_ENDPOINT: 'x', setTimeout: (f) => setImmediate(f),
    gwTkReadWithin: (p) => p, gwLifiFetch: async () => ({ ok: true, json: async () => answers.shift() }) });
  vm.runInContext(cut('function gwNormalizeLifiBridgeStatus', '/** Normalize Squid') + cut('window.gwStocksTrackDelivery', '/** Balance of one stock token'), c);
  const st = await new Promise((r) => c.window.gwStocksTrackDelivery({ hash: '0x1', fromChainId: 1, toChainId: 4663 }, r));
  assert.equal(st.outcome, 'completed');
  assert.ok(Math.abs(st.amount - 0.003913088) < 1e-8);
});

test('Solana reads accept the real Token-2022 program', () => {
  const programId = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb';
  const r = normalizeSolRpcRequest({ method: 'getTokenAccountsByOwner', params: ['AQ6QLSoBvwVZvU2aP3QnaJ8SZ5ZDYFRTWL6QZAzrZDS3', { programId }] });
  assert.equal(r.params[1].programId, programId);
});

test('new texts exist in all languages', () => {
  const extra = read('grom-i18n-extra.js'), more = read('grom-i18n-more.js');
  assert.equal(extra.split('"Scan with your phone camera to open {w}."').length - 1, 5);
  assert.equal(more.split('"Scan with your phone camera to open {w}."').length - 1, 3);
  assert.equal(stocks.split('"x_nodeliv"').length - 1, 10);
  assert.ok(!/ min'|\+ 's'/.test(stocks.slice(stocks.indexOf('function paintTradeState'), stocks.indexOf('function overBalance'))));
});

test('a silent network is read again: one timer, five times at most', async () => {
  const timers = [];
  const c = vm.createContext({ Date, Number, Set, Promise, JSON, GW_MP_DEX_TTL: 1, GW_MP_DEX_SNAP_KEY: 'k', _gwMpDexCache: null, _gwMpDexInflight: null, window: {},
    localStorage: { getItem: () => null }, setTimeout: (f) => { timers.push(f); return timers.length; },
    gwMpDexConnected: () => true, gwMpDexSaveSnap() {}, gwMpDexReadSnap: () => null, gwRefreshCombinedPortfolioTotals: async () => {},
    gwMpDexFetchOnchain: async () => ({ usd: 1, incomplete: true, stocks: { usd: 0, syms: [] } }), gwMpDexFetchTrade: async () => ({ usd: 0 }),
    gwMpDexFetchPred: async () => ({ usd: 0, positionsN: 0 }), gwMpDexFetchSolStocks: async () => ({ usd: 0, syms: [] }) });
  vm.runInContext(cut('async function gwMpDexLoad(', 'function gwMpDexEnsureSlot'), c);
  await c.gwMpDexLoad(true); await c.gwMpDexLoad(true);
  assert.equal(timers.length, 1);
  for (let i = 0; i < 8; i++) { timers[timers.length - 1](); await c.gwMpDexLoad(true); }
  assert.equal(c.window.__gwMpAgain.n >= 5, true);
  assert.equal(timers.length, 5);
});

test('stock price difference: quiet below 5 %, yellow from 5 %, red from 10 %; the guard still stops at 5 %', () => {
  const c = vm.createContext({});
  const i = stocks.indexOf('function vsCls(');
  vm.runInContext(stocks.slice(i, stocks.indexOf('\n', i)), c);
  assert.deepEqual([-0.01, 0.0025, 0.0499, 0.05, 0.0999, 0.1, 0.4].map(c.vsCls), ['gs-mu', 'gs-mu', 'gs-mu', 'gs-wa', 'gs-wa', 'gs-dn', 'gs-dn']);
  assert.match(src, /const GW_XSTOCKS_MAX_IMPACT = 0\.05;/);
  assert.match(stocks, /else if \(!q \|\| tr\.qerr \|\| q\.impactBlocked\) cta\([^\n]*, true\);/);
});
