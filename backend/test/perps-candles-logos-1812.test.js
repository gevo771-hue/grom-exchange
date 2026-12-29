import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const stripModule = (src) => src.replace(/^import .*;$/gm, '').replace(/^export default .*;$/gm, '').replace(/^export /gm, '');

// 17.12 check after #479: every load of the perps list asked Hyperliquid for KFLOKI candles and
// got 500 (the market is kFLOKI: candleSnapshot is case-sensitive); Tencent, Xiaomi and natural
// gas had no logo (stock route 404, letters instead).

function proxyHarness() {
  const routes = {};
  const calls = [];
  const router = { get: (p, fn) => { routes['GET ' + p] = fn; }, post: (p, fn) => { routes['POST ' + p] = fn; } };
  const ctx = vm.createContext({
    Date, Map, Set, Number, String, Array, JSON, Math, Promise,
    process: { env: {} },
    config: { hyperliquid: {} },
    express: { Router: () => router },
    axios: { post: async (url, body) => { calls.push(body); return { status: 200, data: [{ ok: body.req && body.req.coin }] }; } },
  });
  vm.runInContext(stripModule(read('backend/src/futures/hl-routes.js')), ctx);
  ctx.createHlFuturesRouter();
  const post = async (body) => {
    let out = null;
    const res = { status(s) { this.s = s; return this; }, set() { return this; }, json(d) { out = { s: this.s, d }; return this; } };
    await routes['POST /info']({ body }, res);
    return out;
  };
  return { ctx, calls, post };
}

test('candle requests use Hyperliquid\'s spelling of the market (KFLOKI → kFLOKI)', async () => {
  const h = proxyHarness();
  // meta cached by an earlier Markets/Trade request
  h.ctx._hlInfoCacheForTest().set('metaAndAssetCtxs|', { at: Date.now(), status: 200, data: [{ universe: [{ name: 'BTC' }, { name: 'kFLOKI' }, { name: 'KAITO' }] }, []] });
  const r = await h.post({ type: 'candleSnapshot', req: { coin: 'KFLOKI', interval: '1h', startTime: 1 } });
  assert.equal(r.s, 200);
  assert.equal(h.calls.at(-1).req.coin, 'kFLOKI');
  // real capitals and HIP-3 / spot names are left alone
  assert.equal(h.ctx.hlCoinSpelling('KAITO'), 'KAITO');
  assert.equal(h.ctx.hlCoinSpelling('xyz:SKHY'), 'xyz:SKHY');
  assert.equal(h.ctx.hlCoinSpelling('@107'), '@107');
  assert.equal(h.ctx.hlCoinSpelling('UNKNOWN'), 'UNKNOWN');
});

test('the trade module keeps Hyperliquid\'s name and asks for candles with it', () => {
  const src = read('frontend/public/grom-hyperliquid.js');
  assert.match(src, /hlName: String\(u\.name\),\n\s+szDecimals,/, 'asset record keeps the original spelling');
  assert.match(src, /hlName: String\(u\.name\),\n\s+type: prelaunch/, 'market entry keeps the original spelling');
  const fn = src.slice(src.indexOf('function candleCoinForPair('), src.indexOf('/* Auto-update waits while a futures order'));
  assert.match(fn, /const rec = map && map\.get\(coin\.toUpperCase\(\)\);\s*if \(rec && rec\.hlName\) return rec\.hlName;/);
});

function discoverHarness(store = {}) {
  const ls = { ...store };
  const win = {
    addEventListener() {},
    GROM_TF_ICON: { NATGAS: { svg: '<svg></svg>', bg: 'linear-gradient(135deg,#1e3a8a,#0b1530)', fg: '#6cc6ff' } },
    GROM_TF_ALIAS: { SKHX: '000660.KS' },
  };
  const ctx = vm.createContext({
    window: win,
    document: { querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, body: { classList: { add() {}, remove() {} } } },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    Image: class { set src(v) { this._src = v; } get src() { return this._src; } },
    setTimeout: () => 0, clearTimeout() {}, Promise, Date, Math, JSON, Object, String, Number, Array, encodeURIComponent,
  });
  ctx.window.window = ctx.window;
  vm.runInContext('var window = this.window;' + read('frontend/public/grom-perps-discover.js'), ctx);
  return { d: win.gromPerpsDiscover, ls };
}

test('natural gas gets its vector badge once no picture is found', () => {
  const now = Date.now();
  const { d, ls } = discoverHarness({
    grom_logo_res_v1: JSON.stringify({ 'XYZ:NATGAS': { u: '', t: now }, 'XYZ:TCNT': { u: '', t: now } }),
    grom_logo_miss_v: '4',
  });
  const gas = d.logo('xyz:NATGAS', 'NATGAS');
  assert.match(gas, /class="gpd-logo gpd-tf"/);
  assert.match(gas, /<svg><\/svg>/);
  assert.match(gas, /background:linear-gradient\(135deg,#1e3a8a,#0b1530\)/);
  // a remembered miss from before the new sources is not forgotten twice
  assert.ok(JSON.parse(ls.grom_logo_res_v1)['XYZ:TCNT']);
});

test('remembered "no picture" results are dropped once so the new sources are tried', () => {
  const now = Date.now();
  const { ls } = discoverHarness({
    grom_logo_res_v1: JSON.stringify({ 'XYZ:TCNT': { u: '', t: now }, NEWCOIN: { u: 'https://app.hyperliquid.xyz/coins/NEWCOIN.svg', t: now, d: 0 } }),
  });
  const kept = JSON.parse(ls.grom_logo_res_v1);
  assert.equal(kept['XYZ:TCNT'], undefined);
  assert.ok(kept.NEWCOIN);
  assert.equal(ls.grom_logo_miss_v, '4');
});

test('logo sources: exchange-ticker picture for Tencent/Xiaomi, no stock-route request for commodities', () => {
  const src = read('frontend/public/grom-perps-discover.js');
  assert.match(src, /var TF_ALIAS_X = \{ TCNT: '0700\.HK', XIAOMI: '1810\.HK',/);
  assert.match(src, /if \(al\) out\.push\(FMP_ICO \+ encodeURIComponent\(al\) \+ '\.png'\);/);
  assert.match(src, /!tfIcon\('x:' \+ base\.toUpperCase\(\)\) && out\.indexOf\(own\) < 0\) out\.push\(own\)/);
  assert.match(src, /logoRes\[k\] = \{ u: '', t: Date\.now\(\) \}; logoSave\(\); missPaint\(k\); tfPaint\(k\);/);
});

test('26.12: new private companies have a picture and a name, the page bar is the system one', () => {
  const src = read('frontend/public/grom-perps-discover.js');
  for (const k of ['STRIPE', 'RAMP', 'KRAKEN', 'POLY', 'OPENAI', 'KALSHI', 'ANDURIL', 'SHEIN']) assert.match(src, new RegExp(`'XYZ:${k}': `));
  for (const f of ['kalshi', 'anduril', 'stripe', 'ramp', 'kraken', 'polymarket', 'openai', 'shein']) assert.ok(readFileSync(new URL(`../../frontend/public/assets/markets/${f}.jpg`, import.meta.url)).length > 3000);
  /* the «k» of kPEPE is a multiplier, the K of KALSHI is not */
  const strip = (s) => s.replace(/^k(?=[A-Z])/, '').replace(/^K(?=(?:PEPE|SHIB|BONK|LUNC|FLOKI|DOGS|NEIRO)$)/, '');
  assert.ok(src.includes(".replace(/^k(?=[A-Z])/, '').replace(/^K(?=(?:PEPE|SHIB|BONK|LUNC|FLOKI|DOGS|NEIRO)$)/, '')"));
  assert.deepEqual(['KALSHI', 'kPEPE', 'KPEPE', 'KRAKEN'].map(strip), ['KALSHI', 'PEPE', 'PEPE', 'KRAKEN']);
  const html = read('frontend/public/index.html');
  assert.doesNotMatch(html, /\n\s*(?:html|:root)?::-webkit-scrollbar/);
  assert.match(html, /html \{ scrollbar-color: #5b6f8c #111820;/);
});
