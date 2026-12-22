import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* 22.12 (owner: «графики везде пропали»): a price range fixed by a finger on the axis stayed for every next market. */
const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const desk = readFileSync(new URL('../../frontend/public/grom-perps-desk.js', import.meta.url), 'utf8');
const fn = (name) => { const a = html.indexOf(`function ${name}(`); assert.ok(a > 0, name); return html.slice(a, html.indexOf('\n}\n', a) + 2); };

function chart({ autoScale, range = { from: 0, to: 9 }, y = (p) => p }) {
  const log = { auto: 0, fit: 0 };
  const scale = { options: () => ({ autoScale }), applyOptions: (o) => { if (o.autoScale) log.auto++; } };
  return { log, state: {
    candles: Array.from({ length: 10 }, () => ({ high: 110, low: 90 })),
    series: { priceToCoordinate: y },
    chart: { priceScale: () => scale, timeScale: () => ({ getVisibleLogicalRange: () => range, fitContent: () => { log.fit++; } }) },
  } };
}
const keep = new Function(fn('_gromTVAutoScale') + fn('_gromTVKeepVisible') + 'return _gromTVKeepVisible;')();

test('candles outside the price range bring the automatic range back', () => {
  const off = chart({ autoScale: false, y: () => 2028 });
  keep(off.state, 360);
  assert.equal(off.log.auto, 1);
});

test('a range set by hand is kept while any candle is visible', () => {
  const on = chart({ autoScale: false });
  keep(on.state, 360);
  assert.deepEqual(on.log, { auto: 0, fit: 0 });
});

test('time range without candles shows them all', () => {
  const t = chart({ autoScale: true, range: { from: 40, to: 90 } });
  keep(t.state, 360);
  assert.equal(t.log.fit, 1);
});

test('touch screens: price axis is not draggable, the page scrolls over the chart; mouse keeps both', () => {
  const input = (touch) => new Function('window', fn('_gromTVInput') + 'return _gromTVInput();')({ matchMedia: () => ({ matches: touch }) });
  assert.equal(input(true).handleScale.axisPressedMouseMove.price, false);
  assert.equal(input(true).handleScroll.vertTouchDrag, false);
  assert.equal(input(false).handleScale.axisPressedMouseMove.price, true);
  assert.match(desk, /applyOptions\(window\.gromTVInput \? window\.gromTVInput\(\)/); // dragging TP/SL must not switch it back
});

test('another market or timeframe starts with the automatic price range', () => {
  assert.match(html, /state\._tvShownKey = realKey;\s*_gromTVAutoScale\(state\);/);
});
