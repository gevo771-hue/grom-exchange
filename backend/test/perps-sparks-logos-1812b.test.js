import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const stripModule = (src) => src.replace(/^import .*;$/gm, '').replace(/^export default .*;$/gm, '').replace(/^export /gm, '');

// 18.12, owner: "проверь скорость работы этой страницы". The perps list drew its small charts
// ~7 s after the list: 36 candle calls 180 ms apart, almost all going to Hyperliquid.

function harness(reply) {
  const calls = [];
  const routes = {};
  const router = { get: (p, ...fns) => { routes['GET ' + p] = fns.at(-1); }, post: (p, ...fns) => { routes['POST ' + p] = fns.at(-1); } };
  const ctx = vm.createContext({
    Date, Map, Set, Number, String, Array, JSON, Math, Promise, setTimeout,
    process: { env: {} }, config: { hyperliquid: {} },
    express: { Router: () => router },
    axios: { post: async (url, body) => { calls.push(body); return reply(body); } },
  });
  vm.runInContext(stripModule(read('backend/src/futures/hl-routes.js')), ctx);
  ctx.createHlFuturesRouter();
  return { ctx, calls, routes };
}
const candles = (n) => Array.from({ length: n }, (_, i) => ({ c: String(100 + i) }));

test('one request returns 24h lines for many markets and caches them for everyone', async () => {
  const h = harness(() => ({ status: 200, data: candles(24) }));
  h.ctx._hlInfoCacheForTest().set('metaAndAssetCtxs|', { at: Date.now(), status: 200, data: [{ universe: [{ name: 'BTC' }, { name: 'ETH' }, { name: 'kFLOKI' }] }, []] });
  const out = await h.ctx.loadSparks(['BTC', 'ETH', 'KFLOKI', 'BTC', 'MADEUP', 'xyz:SKHY', 'bad name!']);
  assert.deepEqual(Object.keys(out).sort(), ['BTC', 'ETH', 'KFLOKI', 'xyz:SKHY']);
  assert.equal(out.BTC.length, 24);
  assert.equal(out.BTC[0], 100);
  // the k-market is asked for in Hyperliquid's spelling; unknown main-dex names cost nothing
  assert.ok(h.calls.some((b) => b.req.coin === 'kFLOKI'));
  assert.ok(!h.calls.some((b) => b.req.coin === 'MADEUP'));
  const n = h.calls.length;
  await h.ctx.loadSparks(['BTC', 'ETH']);
  assert.equal(h.calls.length, n, 'second visitor is served from the cache');
});

test('a busy moment is retried once; a failed market is not asked again for a minute', async () => {
  let k = 0;
  const h = harness(() => (k++ === 0 ? { status: 429, data: null } : { status: 200, data: candles(3) }));
  const pts = await h.ctx.loadSpark('SOL');
  assert.equal(pts.length, 3);
  assert.equal(h.calls.length, 2);
  const h2 = harness(() => ({ status: 500, data: null }));
  assert.deepEqual([...(await h2.ctx.loadSpark('DOGE'))], []);
  const before = h2.calls.length;
  await h2.ctx.loadSpark('DOGE');
  assert.equal(h2.calls.length, before, 'error remembered for a minute');
});

test('the /sparks route is there and capped at 80 markets per request', async () => {
  const h = harness(() => ({ status: 200, data: candles(2) }));
  assert.equal(typeof h.routes['POST /sparks'], 'function');
  const many = Array.from({ length: 120 }, (_, i) => 'C' + i);
  const out = await h.ctx.loadSparks(many);
  assert.equal(Object.keys(out).length, 80);
});

test('both perps views ask for their lines through one batched request', () => {
  const hl = read('frontend/public/grom-hyperliquid.js');
  assert.match(hl, /function sparkCloses\(coin\)/);
  assert.match(hl, /fetch\('\/api\/futures\/hl\/sparks'/);
  assert.match(hl, /setTimeout\(flushSparks, 40\)/);
  assert.match(hl, /candleSnapshot,\n\s+sparkCloses,/, 'exported on gromHL');
  const disc = read('frontend/public/grom-perps-discover.js');
  assert.match(disc, /if \(batch\) run\(\); else setTimeout\(run, i \* 180\);/);
  const desk = read('frontend/public/grom-perps-desk.js');
  assert.match(desk, /typeof window\.gromHL\.sparkCloses === 'function' \? window\.gromHL\.sparkCloses\(cc\)/);
});

test('remaining markets: CoinGecko / exchange-ticker pictures and vector badges, names', () => {
  const ls = {};
  const win = { addEventListener() {} };
  const ctx = vm.createContext({
    window: win,
    document: { querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, body: { classList: { add() {}, remove() {} } } },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    Image: class {}, setTimeout: () => 0, clearTimeout() {}, Promise, Date, Math, JSON, Object, String, Number, Array, encodeURIComponent,
  });
  ctx.window.window = ctx.window;
  vm.runInContext('var window = this.window;' + read('frontend/public/grom-perps-discover.js'), ctx);
  const d = win.gromPerpsDiscover;
  for (const [coin, re] of [['para:2Y', />2Y</], ['para:10Y', />10Y</], ['mkts:BVIV', /<svg/], ['xyz:SHEIN', />S</], ['PEOPLE', /<svg/]]) {
    const html = d.logo(coin, coin.split(':').pop());
    assert.match(html, /class="gpd-logo gpd-tf"/, coin);
    assert.match(html, re, coin);
  }
  const src = read('frontend/public/grom-perps-discover.js');
  assert.match(src, /'IO:PRL': CG_IMG \+ '102172470\//);
  assert.match(src, /'PARA:HYPE2': HL_ICO \+ 'HYPE\.svg'/);
  assert.match(src, /PURRDAT: 'PURR', KRE: 'KRE', BIRD: 'BIRD'/);
  assert.match(src, /PEOPLE: 'ConstitutionDAO'/);
  assert.match(src, /if \(!k \|\| logoBusy\[k\] \|\| xIcon\(k\)\) return;/, 'no lookups for vector-badge markets');
});
