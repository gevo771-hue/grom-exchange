import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');

function fnSource(name) {
  const start = html.indexOf('function ' + name + '(');
  assert.ok(start >= 0, name + ' must exist');
  let depth = 0;
  for (let i = html.indexOf('{', start); i < html.length; i++) {
    if (html[i] === '{') depth++;
    else if (html[i] === '}' && --depth === 0) return html.slice(start, i + 1);
  }
  throw new Error('unterminated ' + name);
}

function sandbox(extra) {
  const ctx = vm.createContext({ window: {}, Date, Math, Number, Object, Array, String, Promise, ...extra });
  const ivMap = html.match(/var _GROM_TV_HL_IV = \{[^}]+\};/)[0];
  vm.runInContext([ivMap, 'var _GROM_TV_REAL_REFRESH_MS = 60000;',
    ...['_gromTVBucketTime', '_gromTVT', '_gromTVRealKey', '_gromTVResetLens', '_gromTVParseHlCandles', '_gromTVLoadReal', '_gromTVAggregateReal', '_gromTVRealLivePx'].map(fnSource),
  ].join('\n'), ctx);
  return ctx;
}

test('Trade chart turns Hyperliquid candles into sorted chart rows', () => {
  const c = sandbox();
  const rows = [
    { t: 1797022800000, o: '46700', h: '46800', l: '46600', c: '46750', v: '12.5' },
    { t: 1797021900000, o: '46600', h: '46710', l: '46500', c: '46700', v: '9' },
    { t: 1797022800000, o: '46700', h: '46820', l: '46600', c: '46760', v: '13' }, // duplicate bucket: newest wins
    { t: 1797023700000, o: 'NaN', h: '1', l: '1', c: '1', v: '1' },
  ];
  const out = c._gromTVParseHlCandles(rows);
  assert.equal(out.length, 2);
  assert.deepEqual(JSON.parse(JSON.stringify(out.map((k) => k.time))), [1797021900, 1797022800]);
  assert.equal(out[1].close, 46760);
  assert.equal(out[1].volume, 13);
});

test('live mid only moves the last real candle, with no random wicks or volume', () => {
  const c = sandbox();
  const state = { candles: [{ time: 900, open: 100, high: 101, low: 99, close: 100.5, volume: 7 }] };
  c._gromTVAggregateReal(state, 100.8, 1500 * 1000, 900);
  assert.equal(state.candles.length, 1);
  assert.equal(state.candles[0].close, 100.8);
  assert.equal(state.candles[0].high, 101);
  assert.equal(state.candles[0].volume, 7);
  c._gromTVAggregateReal(state, 102, 1800 * 1000, 900);
  assert.equal(state.candles.length, 2);
  assert.deepEqual({ ...state.candles[1] }, { time: 1800, open: 100.8, high: 102, low: 100.8, close: 102, volume: 0 });
  // A 3% move is the market, not a reason to invent a new history.
  c._gromTVAggregateReal(state, 105, 1900 * 1000, 900);
  assert.equal(state.candles.length, 2);
  assert.equal(state.candles[1].high, 105);
});

test('real history key follows chart, pair, timeframe and Perps/Spot', () => {
  const c = sandbox();
  assert.equal(c._gromTVRealKey('futChart', 'BTC/USDT', 900), 'perp|BTC/USDT|900');
  c.window.futDeskState = { tradeMode: 'spot' };
  assert.equal(c._gromTVRealKey('futChart', 'HYPE/USDC', 3600), 'spot|HYPE/USDC|3600');
  assert.equal(c._gromTVRealKey('retiredBoChart', 'BTC/USDT', 5), null);
  assert.equal(c._gromTVRealKey('futChart', 'BTC/USDT', 7), null);
});

test('loader asks Hyperliquid for the pair and interval and keeps 300 candles', async () => {
  const calls = [];
  const c = sandbox({ scheduleDeskChartDraw: () => {} });
  c.window.gromHL = {
    candleCoinForPair: (pair, spot) => (spot ? '@107' : 'BTC'),
    candleSnapshot: async (coin, iv, start, end) => {
      calls.push({ coin, iv, span: end - start });
      return Array.from({ length: 320 }, (_, i) => ({ t: (i + 1) * 900000, o: 1, h: 2, l: 0.5, c: 1.5, v: 3 }));
    },
  };
  const state = { candles: [] };
  assert.equal(c._gromTVLoadReal('futChart', state, 'BTC/USDT', 900, 'perp|BTC/USDT|900'), true);
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(calls, [{ coin: 'BTC', iv: '15m', span: 300 * 900 * 1000 }]);
  assert.equal(state.realKey, 'perp|BTC/USDT|900');
  assert.equal(state.candles.length, 300);
  assert.equal(state._tvForceFit, true);
});

test('when Hyperliquid has no history the chart starts empty, never with made-up candles', async () => {
  const c = sandbox({ scheduleDeskChartDraw: () => {} });
  c.window.gromHL = { candleCoinForPair: () => 'xyz:NEW', candleSnapshot: async () => [] };
  const state = { candles: [{ time: 1, open: 1, high: 1, low: 1, close: 1 }] };
  c._gromTVLoadReal('futChart', state, 'NEW/USDC', 60, 'perp|NEW/USDC|60');
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(state.realKey, 'perp|NEW/USDC|60');
  assert.equal(state.realEmpty, true);
  assert.equal(state.candles.length, 0);
});

test('chart axis is shifted to the viewer local time', () => {
  const c = sandbox();
  const t = 1797024600;
  assert.equal(c._gromTVT(t), t - new Date(t * 1000).getTimezoneOffset() * 60);
});

test('draw uses the real-history path for Trade charts before any synthetic seed', () => {
  const draw = fnSource('gromDrawTVChart');
  const real = draw.indexOf('_gromTVRealKey(id, pair, intervalSec)');
  const seed = draw.indexOf('_gromTVSeedCandles(state, px, now, intervalSec)');
  assert.ok(real > 0 && seed > real, 'real candles branch must come first');
  assert.match(draw, /if \(realKey\) \{[\s\S]*_gromTVAggregateReal\(state, realPx, now, intervalSec\);[\s\S]*\} else \{/);
  assert.match(draw, /var tvCandles = state\.candles\.map\(function \(k\) \{\s*return \{ time: _gromTVT\(k\.time\)/);
  assert.doesNotMatch(draw, /Number\(k\.volume \|\| 100\)/, 'no invented volume bars');
});

test('history that arrives after a failed first load is fitted, not left zoomed on one candle', async () => {
  let fail = true;
  const c = sandbox({ scheduleDeskChartDraw: () => {} });
  c.window.gromHL = {
    candleCoinForPair: () => 'BTC',
    candleSnapshot: async () => {
      if (fail) throw new Error('signal timed out');
      return Array.from({ length: 300 }, (_, i) => ({ t: (i + 1) * 900000, o: 1, h: 2, l: 0.5, c: 1.5, v: 3 }));
    },
  };
  const key = 'perp|BTC/USDT|900';
  const state = { candles: [] };
  c._gromTVLoadReal('futChart', state, 'BTC/USDT', 900, key);
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(state.realEmpty, true);
  // The draw fitted the one live candle and cleared the flag.
  state.candles = [{ time: 900, open: 1, high: 1, low: 1, close: 1, volume: 0 }];
  state._tvForceFit = false;
  fail = false;
  c._gromTVLoadReal('futChart', state, 'BTC/USDT', 900, key);
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(state.candles.length, 300);
  assert.equal(state.realEmpty, false);
  assert.equal(state._tvForceFit, true, 'first real history must be fitted');
  // A routine refresh of the same history keeps the viewer's zoom.
  state._tvForceFit = false;
  c._gromTVLoadReal('futChart', state, 'BTC/USDT', 900, key);
  await new Promise((r) => setTimeout(r, 0));
  await new Promise((r) => setTimeout(r, 0));
  assert.equal(state._tvForceFit, false);
});

test('live price for real candles comes only from the market feed', () => {
  const c = sandbox();
  c.window.gromHL = { coinFromPair: (p) => String(p).split('/')[0].toUpperCase() };
  c.window.__hlMids = { BTC: '46641.5' };
  c.window.__hlSpotMids = { HYPE: '59.4' };
  assert.ok(Number.isNaN(c._gromTVRealLivePx('BTC/USDT', false)), 'feed not up yet: no live price');
  c.window.__gromHlActive = true;
  assert.equal(c._gromTVRealLivePx('BTC/USDT', false), 46641.5);
  assert.equal(c._gromTVRealLivePx('HYPE/USDC', true), 59.4);
  c.window.__hlCtx = { ETH: { markPx: '1443.2' } };
  assert.equal(c._gromTVRealLivePx('ETH/USDT', false), 1443.2);
  assert.ok(Number.isNaN(c._gromTVRealLivePx('DOGE/USDT', false)));
  const draw = fnSource('gromDrawTVChart');
  assert.match(draw, /var realPx = _gromTVRealLivePx\(pair, realKey\.indexOf\('spot\|'\) === 0\);\s*if \(Number\.isFinite\(realPx\)\) _gromTVAggregateReal/);
  assert.match(draw, /state\.realEmpty \? 5000 : _GROM_TV_REAL_REFRESH_MS/);
});
