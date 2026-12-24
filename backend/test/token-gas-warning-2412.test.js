/* 24.12: paying with USDC on Ethereum with hardly any ETH: the site says how much is needed before the wallet refuses. */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const read = (f) => fs.readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const src = read('grom-wallet.js'), st = read('grom-stocks.js');
const cut = (s, a, b) => { const i = s.indexOf(a); const j = s.indexOf(b, i); assert.ok(i > 0 && j > i, a); return s.slice(i, j); };
const A = '0x' + 'a'.repeat(40);
const load = (bal, wei = 0.166e9) => {
  const c = vm.createContext({ Number, String, Promise, Array, window: {}, gwGasLivePriceWei: async () => wei, gwGasNativeBal: async () => bal, gwUxText: (ru, en) => en });
  vm.runInContext(cut(src, 'function gwSwapQuoteGasUnits(', '/** Paid on top of the amount') + cut(src, 'function gwWalletGasWei(', '/** Network coin to keep')
    + cut(src, 'async function gwTokenGasShort(', 'try { window.gwNativeGasNeed'), c);
  return c;
};
const q = { raw: { data: { routeSummary: { gas: '289533' } } } };
test('warns only when the wallet would want more ETH than there is', async () => {
  const x = await load(0.0002).gwTokenGasShort(1, q, A);
  assert.ok(x.need > 0.0005 && x.need < 0.00056); assert.equal(x.have, 0.0002);
  assert.equal(await load(0.001).gwTokenGasShort(1, q, A), null);
  assert.equal(await load(0.0002).gwTokenGasShort(1, q, A, 0.0008), null, 'the planned gas top-up counts');
});
test('silent on other networks and whenever something is unknown', async () => {
  assert.equal(await load(0).gwTokenGasShort(8453, q, A), null);
  assert.equal(await load(0).gwTokenGasShort(1, {}, A), null);
  assert.equal(await load(0, 0).gwTokenGasShort(1, q, A), null);
  assert.equal(await load(undefined).gwTokenGasShort(1, q, A), null);
  assert.equal(await load(0).gwTokenGasShort(1, q, ''), null);
});
test('the line names both amounts, and it never blocks the button', () => {
  assert.match(load(0).gwTokenGasLine({ need: 0.000531, have: 0 }), /0\.00053 ETH.*0 ETH/);
  assert.doesNotMatch(cut(st, '/* CTA */', 'function funnel('), /ethShort/);
  assert.doesNotMatch(cut(src, 'function gwUxCta()', '/* 12.12: Swap only for an amount'), /ethShort/);
});
test('eight dictionaries have it', () => {
  const k = '"Gas on Ethereum needs about {n}, you have {m}. With less the wallet may refuse to send."';
  assert.equal(read('grom-i18n-extra.js').split(k).length - 1, 5); assert.equal(read('grom-i18n-more.js').split(k).length - 1, 3);
});
