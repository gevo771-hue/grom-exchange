// 11.12: the Trade chart drew «SHORT LIQ / LONG LIQ» lines that were a random walk around the price, with no
// position open; the leverage marks read «50× 100×» on a 40× market.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const hl = readFileSync(new URL('../../frontend/public/grom-hyperliquid.js', import.meta.url), 'utf8');
function fnSrc(src, name) {
  const s = src.indexOf('function ' + name + '(');
  let d = 0;
  for (let i = src.indexOf('{', s); ; i++) {
    if (src[i] === '{') d++;
    else if (src[i] === '}' && --d === 0) return src.slice(s, i + 1);
  }
}

test('liquidation lines come only from an open position on the shown pair', () => {
  const ctx = { window: {}, isTradeSpot: () => false };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(fnSrc(html, '_gromRealLiqLines'), ctx);
  assert.deepEqual({ ...ctx._gromRealLiqLines('BTC/USDT') }, { top: null, bottom: null });
  ctx.__gromFuturesState = { positions: [
    { status: 'open', contract: 'BTC/USDT', coin: 'BTC', side: 'long', liq_price: 41000 },
    { status: 'open', contract: 'ETH/USDT', coin: 'ETH', side: 'short', liq_price: 5000 },
  ] };
  assert.deepEqual({ ...ctx._gromRealLiqLines('BTC/USDT') }, { top: null, bottom: 41000 });
  assert.deepEqual({ ...ctx._gromRealLiqLines('ETH/USDT') }, { top: 5000, bottom: null });
  ctx.isTradeSpot = () => true;
  assert.deepEqual({ ...ctx._gromRealLiqLines('BTC/USDT') }, { top: null, bottom: null });
});

test('the chart no longer reads the invented price bands', () => {
  const draw = fnSrc(html, 'gromDrawTVChart');
  assert.doesNotMatch(draw, /futState\.liqTop|futState\.liqBottom|resetFuturesPriceBands/);
  assert.match(draw, /_gromRealLiqLines\(pair\)/);
});

test('leverage marks follow the market limit', () => {
  const body = fnSrc(hl, 'maxLeverageForPair') + ';var _meta = null;' + fnSrc(hl, 'syncLeverageCap');
  const marks = { innerHTML: '' };
  const range = { value: '25', max: '100', parentElement: { querySelector: () => marks } };
  const ctx = { window: { futDeskState: { pair: 'BTC/USDT' }, __hlCtx: { BTC: { maxLeverage: 40 } } }, document: { getElementById: () => range }, coinFromPair: () => 'BTC' };
  vm.createContext(ctx);
  vm.runInContext(body + ';syncLeverageCap();', ctx);
  assert.equal(range.max, '40');
  assert.equal(marks.innerHTML, '<span>1×</span><span>11×</span><span>21×</span><span>30×</span><span>40×</span>');
  ctx.window.__hlCtx.BTC.maxLeverage = 3;
  vm.runInContext('syncLeverageCap();', ctx);
  assert.equal(marks.innerHTML, '<span>1×</span><span>2×</span><span>3×</span>');
});

test('empty position texts have translations', () => {
  const tr = readFileSync(new URL('../../frontend/public/grom-i18n-extra.js', import.meta.url), 'utf8');
  assert.match(tr, /"No open positions yet — place a futures order to get started\.": \{"ru": "Открытых позиций пока нет/);
  assert.match(tr, /"No spot balances yet — buy to get started\.": \{"ru": "Спот-балансов пока нет/);
});
