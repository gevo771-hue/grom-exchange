import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
// Owner 23.12: swap on the left, the coin's chart and facts on the right; one low portfolio strip.
const read = (p) => readFileSync(new URL('../../frontend/public/' + p, import.meta.url), 'utf8');
const src = read('grom-swap-chart.js'), wallet = read('grom-wallet.js'), index = read('index.html');
const doc = { addEventListener() {}, getElementById: () => null, hidden: true, documentElement: { lang: 'en' } };
const ctx = vm.createContext({ document: doc, localStorage: { getItem: () => null, setItem() {} }, setInterval() {}, addEventListener() {}, innerHeight: 800, fetch() { throw new Error('no requests while the page is hidden'); } });
ctx.window = ctx;
vm.runInContext(src, ctx);
const P = ctx.gromSwapChart;
test('tiny prices stay readable', () => {
  assert.deepEqual([0.000003895, 0.0024, 0.5, 4.5, 151.41, 46322.5, 0].map(P.price), ['$0.0₅3895', '$0.0024', '$0.5', '$4.50', '$151.41', '$46,322.50', '—']);
  assert.deepEqual([184771017800, 25955086, 950, null].map(P.money), ['$184.77B', '$25.96M', '$950', '—']);
});
test('the panel shows the coin that moves, not the dollar', () => {
  const s = (sym) => ({ sym });
  assert.equal(P.choose({ from: s('ETH'), to: s('USDC') }).sym, 'ETH');
  assert.equal(P.choose({ from: s('ETH'), to: s('PEPE') }).sym, 'PEPE');
  assert.equal(P.choose({ from: s('USDT'), to: s('USDC') }).sym, 'USDC');
});
test('every text exists in all ten languages', () => {
  const T = vm.runInNewContext('(' + src.match(/var T = (\{[\s\S]*?\n  \});/)[1] + ')');
  assert.equal(Object.keys(T).length, 10);
  for (const l of Object.keys(T)) assert.deepEqual(Object.keys(T[l]), Object.keys(T.en), l);
});
test('a finger scrolls the page and never drags the price scale', () => {
  assert.match(src, /vertTouchDrag: false/);
  assert.match(src, /axisPressedMouseMove: false/);
});
test('the panel sits inside the swap block and loads with the page', () => {
  assert.match(wallet, /<aside class="gw-tc" id="gwTcPanel"/);
  assert.match(wallet, /gromEnsureProductModule\?\.\('swapChart'\)/);
  assert.match(index, /swapChart: \{ src: '\/grom-swap-chart\.js'/);
});
test('quotes, fees and signing never read the panel', () => {
  assert.equal((wallet.match(/gwDsChartSides/g) || []).length, 2 + 1 - 0);
  /* One reader is allowed: the token list takes the 24h volume for its order, nothing else (24.12). */
  const at = wallet.indexOf('async function gwTkAskMissingVolumes(');
  const reader = wallet.slice(at, wallet.indexOf('\n}', at));
  assert.ok(at > 0 && !/price|quote|toAmount|decimals/i.test(reader));
  assert.ok(!/gromSwapChart|token-card|token-chart/.test(wallet.replace(reader, '')));
});
test('hidden amounts are not left in the hover text', () => {
  assert.match(wallet, /hidden \? '' : \[d\.trade\.perp/);
});
