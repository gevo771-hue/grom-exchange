/* 24.12: MSFT bought for 0.00449563 ETH out of 0.00463467: Trust wanted 0.000327 for gas, the node refused the transaction. */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const read = (f) => fs.readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const src = read('grom-wallet.js'), st = read('grom-stocks.js');
const cut = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i); assert.ok(i > 0 && j > i, a); return s.slice(i, j); };
const ctx = (extra) => vm.createContext({ Number, Math, String, Array, Promise, window: { __gwGasWei: { 1: 0.166e9, 8453: 6e6 }, __gwNativePx: { 1: 1580, 8453: 1580 } },
  GW_OC_SWAP: { 1: {}, 8453: {} }, GW_GAS_MIN_USD: 0.2, GW_GAS_FALLBACK_UNITS: 600000, gwAggCanExec: () => true, gwQuotesNativePxWarm: async () => {}, ...extra });
const code = cut(src, 'function gwSwapQuoteGasUnits(', '/** Paid on top of the amount') + cut(src, 'function gwWalletGasWei(', 'function gwGasSwapReserveUsd(');

test('the reserve covers what Trust asked for on Ethereum', async () => {
  const c = ctx(); vm.runInContext(code, c);
  const need = async (units) => (await c.gwNativeGasNeed(1, { raw: { estimate: { gasCosts: [{ estimate: String(units), token: { chainId: 1 } }] } } }));
  assert.ok((await need(170682)).amt > 0.00032669 && (await need(170682)).amt < 0.00045);
  assert.ok((await need(442390)).amt > 0.00081431);
  assert.equal((await need(170682)).exact, true);
  assert.equal((await c.gwNativeGasNeed(1, null)).exact, false);
  assert.equal((await c.gwNativeGasNeed(1, { _ksSummary: { gas: '500000' } })).exact, true, 'a KyberSwap stock quote tells its gas');
  assert.ok((await c.gwNativeGasNeed(1, { raw: { priceRoute: { gasCost: '163700' } } })).amt > 215114 * 1.83e-9, 'Paraswap tells a quarter less than it takes');
  assert.ok(Math.abs((await c.gwNativeGasNeed(8453, null)).amt - 0.2 / 1580) < 1e-12, 'cheap network: the $0.20 floor');
  assert.equal(await c.gwNativeGasNeed(1151111081099710, null), null);
});
test('stocks: MAX is no longer 97 % of the balance, and a short balance blocks the button', () => {
  assert.doesNotMatch(st, /isNative && f === 1\) val = Math\.max\(0, val \* 0\.97\)/);
  assert.match(st, /set\(n \? max - n\.amt \* 1\.1 : max \* 0\.9\)/);
  const run = (amt, exact = true) => {
    const c = vm.createContext({ Number, isFinite, parseFloat, window: {}, S: { tr: { side: 'buy', amt: String(amt), gas: { k: 'x', amt: 0.000375, exact }, token: { isNative: true, chainId: 1, netKey: 'ethereum' } } }, tokKey: () => 'x', payBalOf: () => 0.00463467 });
    vm.runInContext(cut(st, 'function isEvmPay(', 'function gasLine('), c); return c.gasShort();
  };
  assert.equal(run(0.00449563), 0.000375);
  assert.equal(run(0.0042), 0);
  assert.equal(run(0.00449563, false), 0, 'without the gas of this route nothing is blocked');
  assert.match(cut(st, 'function paintTradeState()', 'function funnel('), /else if \(gasShort\(\)\) cta\(/);
  assert.match(cut(st, 'function afterQuote(', 'function needSolDest('), /tr\.seq\+\+/);
});
test('swap: MAX follows the heaviest route seen: down once, up when needed, bounded', () => {
  let units, filled = [];
  const c = vm.createContext({ Math, Number, window: { __gwMaxNote: { value: '1', tries: 0, args: { chainId: 1, fromSym: 'ETH', toSym: 'USDC', decimals: 18, units: 600000 } } },
    document: { getElementById: (id) => ({ value: id === 'gwDsAmt' ? '1' : 'USDC' }) }, gwSwapOpIsActive: () => false, gwDsSubmit: {}, gwGasQuoteUnits: () => units,
    gwDsFillNativeMax: (a) => { filled.push(a.seen); c.window.__gwMaxNote.args.units = a.seen; } });
  vm.runInContext(cut(src, 'function gwMaxRefine(', 'function gwMaxNotePaint()'), c);
  const see = (n) => { units = n; c.gwMaxRefine(); };
  see(410000); see(300000); see(571000); see(410000); see(848000); see(410000);
  assert.deepEqual(filled, [410000, 571000, 848000]);
  for (let i = 0; i < 9; i++) see(900000 + i * 90000);
  assert.equal(filled.length, 4);
  c.gwDsSubmit._busy = true; c.window.__gwMaxNote.tries = 0; see(9e6); assert.equal(filled.length, 4, 'never while a swap is being sent');
});
