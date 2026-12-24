/* 24.12: notices of a swap must not contradict each other, cover the button, or leave a wallet's «0 HYPE» unexplained. */
import test from 'node:test';
import assert from 'node:assert';
import fs from 'node:fs';
import vm from 'node:vm';
const read = (f) => fs.readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const src = read('grom-wallet.js');
const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); assert.ok(i > 0 && j > i, a); return src.slice(i, j); };

test('«no reply» waits after the return from the wallet, and leaves when the answer comes', () => {
  const w = cut('const armWalletWatchdog = (waitMs = 20000)', 'gwDsSubmit._armWalletWatchdog');
  assert.ok(w.indexOf('gwJustReturned()') > 0 && w.indexOf('gwJustReturned()') < w.indexOf("stage: 'unknown'"));
  assert.match(w, /document\.hidden \|\| gwJustReturned\(\) \|\| Date\.now\(\) - armedAt > waitMs \+ 2000\) \{ armWalletWatchdog\(12000\); return; \}/);
  assert.match(src, /__gwNoReplyToast\?\.remove\?\.\(\)/);
  assert.match(cut('  let answered = false;', 'finally {'), /answered = true/);
  assert.match(read('index.html'), /setTimeout\(\(\) => t\.remove\(\), 4000\);\n  return t;/);
});
test('MAX says what it kept in the card, not in a pop-up', () => {
  const m = cut('async function gwDsFillNativeMax(', 'function gwGasSwapReserveUsd(');
  assert.match(m, /if \(amount > 0\) gwMaxNoteSet\(fromSym, value, balance - amount, /);
  assert.doesNotMatch(src, /MAX: часть/);
});
test('the Trust note is only for HYPE on HyperEVM in Trust, with the real amount', () => {
  const c = vm.createContext({ Number, String, key: 'trust', gwUxText: (ru, en) => en });
  vm.runInContext('function gwConnectedWcWalletKey(){return key}' + cut('function gwTrustPreviewNote(', 'function gwSwapPlanPaint('), c);
  assert.match(c.gwTrustPreviewNote(999, 'HYPE', '0.0234'), /0\.0234 HYPE/);
  assert.equal(c.gwTrustPreviewNote(1, 'ETH', '1'), '');
  assert.equal(c.gwTrustPreviewNote(999, 'USDC', '1'), '');
  c.key = 'metamask'; assert.equal(c.gwTrustPreviewNote(999, 'HYPE', '1'), '');
});
test('both new lines are in the eight dictionaries', () => {
  for (const k of ['Kept for gas: {n}, the rest stays yours', 'Trust Wallet may show “0 HYPE”. The amount that leaves is {n}.']) {
    assert.equal(read('grom-i18n-extra.js').split('"' + k + '"').length - 1, 5);
    assert.equal(read('grom-i18n-more.js').split('"' + k + '"').length - 1, 3);
  }
});
