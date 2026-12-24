/* 24.12: the best route is what is left after gas and the fee paid on top, not the largest printed amount. */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const src = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); assert.ok(i > 0 && j > i, a); return src.slice(i, j); };
const NATIVE = '0x' + '0'.repeat(40);

function load({ isNative = false, px } = {}) {
  const c = vm.createContext({
    window: { __gwNativePx: px ? { 56: px, 1: px } : {} }, Number, Math, BigInt, Map, String, console,
    gwResolveEvmToken: () => ({ address: '0x1', decimals: 18, isNative }),
    gwAmtToBaseUnits: (a, d) => BigInt(Math.round(Number(a) * 1e6)) * 10n ** BigInt(d - 6),
    gwParseTxValueWei: (v) => BigInt(v || 0),
  });
  vm.runInContext(cut('const GW_ETH_WALLET_TIP_WEI', '/** Units for a reserve') + cut('function gwSwapQuoteGasUsd(', 'async function gwSwapPlanBuild(')
    + cut('function gwQuoteOutHuman(', '/** Price of the network coin and of gas'), c);
  return c;
}
const eth = (n) => BigInt(Math.round(n * 1e9)) * 10n ** 9n;
const quote = (aggregator, out, { gas, extra = 0, usd, dec = 18, base = 0 } = {}) => ({
  aggregator, toAmount: eth(out), outDecimals: dec, amountOutUsd: usd,
  transactionRequest: { value: String(eth(base + extra)) },
  raw: { estimate: { gasCosts: gas == null ? undefined : [{ amountUSD: String(gas), token: { address: NATIVE, chainId: 56, priceUSD: '870' } }] } },
});
const args = { chainId: 56, fromSym: 'IDOL', amtNum: 189 };
const names = (c, list, a = args) => Array.from(c.gwQuotesRank(list, a), (q) => q.aggregator);

test('owner swap: the bridge that prints more but charges $0.55 on top loses to the one with the fee inside', () => {
  const list = () => [quote('Squid · Bridge', 0.002835, { gas: 0.02, extra: 0.000632, usd: 4.43 }), quote('LiFi · Bridge', 0.002783, { gas: 0.02, usd: 4.35 })];
  assert.deepEqual(names(load({ px: 870 }), list()), ['LiFi · Bridge', 'Squid · Bridge']);
  assert.deepEqual(names(load(), list()), ['LiFi · Bridge', 'Squid · Bridge'], 'the coin price also comes from the quotes');
});
test('a small fee on top does not beat a clearly larger payout', () => {
  const c = load({ px: 870 });
  assert.deepEqual(names(c, [quote('LiFi · Bridge', 1, { gas: 0.02, usd: 1560 }), quote('Squid · Bridge', 1.01, { gas: 0.02, extra: 0.000632, usd: 1575 })]), ['Squid · Bridge', 'LiFi · Bridge']);
});
test('dollars of gas are turned into the received coin, not taken from it one for one', () => {
  const c = load({ px: 3000 });
  /* 1 ETH against 0.9 ETH: $1 more gas must not cost a tenth of an ETH. */
  assert.deepEqual(names(c, [quote('A', 0.9, { gas: 0.5, usd: 2700 }), quote('B', 1, { gas: 1.5, usd: 3000 })], { ...args, chainId: 1 }), ['B', 'A']);
});
test('native input: the amount itself is not counted as a fee', () => {
  const c = load({ isNative: true, px: 870 });
  const r = c.gwQuotesRank([quote('Squid · Bridge', 2, { gas: 0.02, usd: 100, base: 0.1 })], { ...args, amtNum: 0.1 });
  assert.equal(r[0]._gromExtraUsd, 0);
});
test('unknown gas counts as the dearest known, and a provider price does not move the order', () => {
  const c = load({ px: 870 });
  assert.deepEqual(names(c, [quote('NoGas', 100, { usd: 100 }), quote('Told', 100.1, { gas: 1, usd: 100 })]), ['Told', 'NoGas']);
  assert.deepEqual(names(c, [quote('Boast', 100, { gas: 0.1, usd: 900 }), quote('Plain', 101, { gas: 0.1, usd: 101 })]), ['Plain', 'Boast']);
});
test('no price at all: the larger payout wins; empty quotes are dropped', () => {
  const c = load();
  assert.deepEqual(names(c, [quote('A', 1), quote('B', 2), { aggregator: 'E', toAmount: 0n }, null]), ['B', 'A']);
});
test('both quote runs use the same comparison', () => {
  assert.match(cut('async function gwMetaAggQuoteAll(', 'async function gwMetaAggQuoteBest('), /gwQuotesRank\(quotes/);
  assert.match(cut('async function gwMetaAggQuoteBest(', 'window.__gromLastBestRoute'), /quotes = mergeRank\(quotes\);/);
});

test('gas is compared in units at one price: a provider with an old gas price gets no advantage', () => {
  const c = load({ px: 1600 });
  c.window.__gwGasWei = { 1: 1e9 };
  const q = (n, out, usd, units) => { const x = quote(n, out, { gas: usd, usd: 50 }); Object.assign(x.raw.estimate.gasCosts[0], { estimate: String(units), token: { address: NATIVE, chainId: 1 } }); return x; };
  /* 872783 units priced at 0.42 gwei ($0.58) against 209750 units at 1.03 gwei ($0.34 → $0.34). */
  const r = c.gwQuotesRank([q('LiFi', 50, 0.3, 872783), q('Paraswap', 49.9, 0.34, 209750)], { ...args, chainId: 1 });
  assert.equal(r[0].aggregator, 'Paraswap');
});
test('the shown route is the signed one; a backup never pays less than the slippage allows', () => {
  const exec = cut('Venue fund: never execute a route to the wrong chain', 'No fee-verified route available');
  assert.doesNotMatch(exec, /0\.996|prefer LiFi/i);
  assert.match(exec, /const winner = tryQuotes\[0\]/);
  assert.match(exec, /1 - gwQuoteOutHuman\(q\) \/ gwQuoteOutHuman\(winner\) <= slip/);
});
test('a server that asks for a key is not a failed swap, and a real revert is never hidden by it', async () => {
  const run = async (answers) => {
    const c = vm.createContext({ String, Number, Error, BigInt, ONCHAIN_RPC: { 137: 'a' }, ONCHAIN_RPC_FALLBACK: { 137: ['b'] },
      rpcCall: async (url) => { const x = answers[url]; if (x instanceof Error) throw x; return x; } });
    vm.runInContext(cut('async function gwRpcTry(', '/* ----') + cut('async function gwSimulateSwapTx(', '/**\n * Execute a meta-aggregator winner'), c);
    return c.gwSimulateSwapTx(137, { from: '0x1', to: '0x2', data: '0x' });
  };
  const key = new Error('Unauthorized: You must authenticate your request with an API key.');
  const rev = new Error('execution reverted: Too little received');
  assert.equal((await run({ a: new Error('timeout'), b: key })).ok, true);
  assert.equal((await run({ a: rev, b: key })).ok, false);
  assert.match((await run({ a: rev, b: key })).err, /Too little received/);
  assert.equal((await run({ a: rev, b: '0x' })).ok, true, 'a server that lags behind the approval');
  assert.doesNotMatch(cut('const ONCHAIN_RPC_FALLBACK = {', '};\n'), /https:\/\/(rpc\.ankr|eth\.llamarpc|polygon-rpc)/);
});

test('the check before the signature sends the value in hex, whatever the provider wrote', async () => {
  let got; const c = vm.createContext({ String, Number, BigInt, gwRpcTry: async (id, m, p) => { got = p[0].value; return '0x'; } });
  vm.runInContext(cut('async function gwSimulateSwapTx(', '/**\n * Execute a meta-aggregator winner'), c);
  await c.gwSimulateSwapTx(43114, { value: '100000000000000000' }); assert.equal(got, '0x16345785d8a0000');
  await c.gwSimulateSwapTx(43114, { value: '0x10' }); assert.equal(got, '0x10');
  await c.gwSimulateSwapTx(43114, {}); assert.equal(got, '0x0');
});

test('gas kept back from a native coin: the live price is the floor, a cheap provider figure cannot lower it', () => {
  const c = vm.createContext({ Number, Math, String, Array, Date, GW_GAS_MIN_USD: 0.2, GW_GAS_FALLBACK_UNITS: 600000, gwAggCanExec: () => true,
    window: { __gwGasWei: { 1: 1e9 }, __gwNativePx: { 1: 1600 }, __gwLastAggQuotes: { chainId: 1, fromSym: 'ETH', toSym: 'USDC', amtNum: 1, account: '0xa', at: Date.now(),
      quotes: [{ raw: { estimate: { gasCosts: [{ amountUSD: '0.13', estimate: '400000' }] } } }] } } });
  vm.runInContext(cut('function gwSwapQuoteGasUnits(', '/** Paid on top of the amount') + cut('function gwWalletGasWei(', '/** Network coin to keep') + cut('function gwGasQuoteUnits(', '/** Check source gas before asking'), c);
  const usd = c.gwGasSwapReserveUsd({ chainId: 1, fromSym: 'ETH', toSym: 'USDC', amtNum: 1, account: '0xa', nativeInput: true });
  assert.ok(Math.abs(usd - 400000 * 1.15 * 3.5e-9 * 1600) < 1e-9, String(usd));
  assert.match(cut('async function gwDsFillNativeMax(', 'gwDsRefreshRate();'), /units \* 1\.4 \* gwWalletGasWei\(chainId, gasWei\)/);
});
