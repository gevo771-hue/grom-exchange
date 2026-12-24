import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* 24.12: «0.02 of any coin» stopped 0.0234 HYPE ($1.6) as if it were ETH. The request is compared with the typed amount instead. */
const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const cut = (from, to) => { const a = js.indexOf(from); const b = js.indexOf(to, a); assert.ok(a > 0 && b > a, from); return js.slice(a, b); };
const src = cut('function gwAssertNativeTxValue({', 'try { window.gwAssertNativeTxValue')
  + cut('const GW_NATIVE_TX_HARD_CAP_WEI', 'try {\n  window.gwParseTxValueWei')
  + cut('function gwGuardProviderTxParams(', 'try {\n  window.gwGuardProviderTxParams')
  + cut('async function gwNativeFeeCapWei(', '\n}\n') + '\n}\n';
const quiet = { warn() {}, error() {}, log() {} };
const make = (px = {}) => {
  const window = {};
  const api = new Function('window', 'console', 'gwUxText', 'gwGasNativeUsdPrice', 'GW_OC_SWAP',
    `${src};return { guard: gwGuardProviderTxParams, check: gwAssertNativeTxValue, feeCap: gwNativeFeeCapWei };`)(
    window, quiet, (ru, en) => en, async (s) => { if (!px[s]) throw new Error('no price'); return px[s]; },
    { 1: { native: 'ETH' }, 56: { native: 'BNB' }, 137: { native: 'POL' }, 999: { native: 'HYPE' } });
  return { window, ...api };
};
const wei = (n) => BigInt(Math.round(n * 1e9)) * 10n ** 9n;
const hex = (n) => '0x' + n.toString(16);

test('a native amount of any size passes when the wallet request carries the typed amount', () => {
  for (const n of [0.001, 0.0234, 0.05, 1, 10, 250]) {
    const { window, guard, check } = make();
    window.__gwExpectedNativeWei = String(wei(n));
    check({ isNative: true, amountIn: wei(n), txValue: hex(wei(n)), amtHumanStr: null, decimals: 18, fromSym: 'HYPE' });
    guard({ value: hex(wei(n)) }, 'test');
  }
});

test('a request that differs from the typed amount is refused, small and large', () => {
  for (const [want, got] of [[0.0031, 3.54], [0.005, 0.37], [0.05, 0.06], [1, 1.2], [1, 0.9], [10, 100]]) {
    const { window, guard, check } = make();
    window.__gwExpectedNativeWei = String(wei(want));
    assert.throws(() => check({ isNative: true, amountIn: wei(want), txValue: hex(wei(got)), decimals: 18 }), { code: 'TX_VALUE_MISMATCH' });
    assert.throws(() => guard({ value: hex(wei(got)) }, 'test'), { code: 'TX_VALUE_CAP' }, `${want} → ${got}`);
  }
});

test('an amount nobody pinned keeps the 0.02 ceiling', () => {
  for (const pinned of [undefined, null, '0', 'junk']) {
    const { window, guard } = make();
    window.__gwExpectedNativeWei = pinned;
    guard({ value: hex(wei(0.019)) }, 'test');
    assert.throws(() => guard({ value: hex(wei(0.021)) }, 'test'), { code: 'TX_VALUE_CAP' });
  }
});

test('selling a token: the bridge fee in the network coin is limited in dollars and pinned exactly', async () => {
  const { window, guard, check, feeCap } = make({ ETH: 1570, BNB: 464, POL: 0.11, HYPE: 69 });
  assert.equal(await feeCap(1), 10n ** 16n);
  assert.equal(await make().feeCap(137), 10n ** 16n, 'no price → the old limit');
  const cap = await feeCap(137);
  assert.ok(cap > wei(45) && cap < wei(46), '$5 in POL');
  check({ isNative: false, amountIn: 5n, txValue: hex(wei(5)), feeCapWei: cap });
  guard({ value: hex(wei(5)) }, 'test');
  assert.throws(() => guard({ value: hex(wei(6)) }, 'test'), { code: 'TX_VALUE_CAP' });
  assert.throws(() => check({ isNative: false, amountIn: 5n, txValue: hex(wei(60)), feeCapWei: cap }), { code: 'TX_VALUE_MISMATCH' });
  assert.throws(() => check({ isNative: false, amountIn: 5n, txValue: hex(wei(0.02)) }), { code: 'TX_VALUE_MISMATCH' });
  assert.equal(window.__gwExpectedNativeWei, String(wei(5)));
});

test('every sender pins its amount before the wallet opens', () => {
  assert.ok(!/__gwAllowLargeNativeTx = true/.test(js));
  assert.match(js, /__gwExpectedNativeWei = String\(gwParseTxValueWei\(txParams\.value\)\);[^\n]*\n\s+const hash = await provider\.request\(\{ method: 'eth_sendTransaction'/);
  assert.match(js, /if \(wakeOpts\.expectedWei != null\) \{ try \{ window\.__gwExpectedNativeWei = String\(wakeOpts\.expectedWei\)/);
});
