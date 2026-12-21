import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { checkLogos, logoVerdict, LOGO_SOURCES } from '../src/activity/health-pulse.js';

// Owner 21.12: «в разделе здоровья не показывает эти ошибки, надо что бы показывал» — the perps / markets logos
// had turned into letters in his browsers while «Здоровье» stayed green.
const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const img = { status: 200, headers: { 'content-type': 'image/svg+xml' } };

test('«Логотипы рынков» turns yellow when visitors report letters', async () => {
  assert.deepEqual(logoVerdict([{ s: 'ok', n: 40 }, { s: 'bad', n: 2 }]), { ok: 40, bad: 2, total: 42, failing: false });
  assert.equal(logoVerdict([{ s: 'ok', n: 9 }, { s: 'bad', n: 3 }]).failing, true, '3 of 12 visitors');
  assert.equal(logoVerdict([{ s: 'ok', n: 30 }, { s: 'bad', n: 3 }]).failing, false, 'a few odd browsers are not an incident');
  assert.equal(logoVerdict([]).failing, false);

  const good = await checkLogos({ get: async () => img, query: async () => ({ rows: [{ s: 'ok', n: 21 }, { s: 'bad', n: 1 }] }) });
  assert.equal(good, 'источники отвечают · за час 22 проверки у посетителей, буквы у 1');
  await assert.rejects(
    checkLogos({ get: async () => img, query: async () => ({ rows: [{ s: 'ok', n: 2 }, { s: 'bad', n: 5 }] }) }),
    /у 5 посетителей из 7 за час вместо логотипов буквы/,
  );
});

test('a picture source that does not answer with an image is named', async () => {
  const seen = [];
  const get = async (url) => { seen.push(url); return /BTC/.test(url) ? { status: 403, headers: { 'content-type': 'text/html' } } : img; };
  await assert.rejects(checkLogos({ get, query: async () => ({ rows: [] }) }), /не отвечают иконки монет \(HTTP 403, не картинка\)/);
  assert.equal(seen.length, LOGO_SOURCES.length, 'all sources checked');
  assert.match(seen[2], /^http:\/\/127\.0\.0\.1:\d+\/api\/market\/stocks\/logo\/NVDA\.png$/);
  const src = read('backend/src/activity/health-pulse.js');
  assert.match(src, /probeService\(\{ id: 'logos', label: 'Логотипы рынков', product: 'futures', force, run: \(\) => checkLogos\(\) \}\)/);
});

test('the page sends its logo report once per session; the admin card has a title', () => {
  const page = read('frontend/public/index.html');
  assert.match(page, /earn: 'Earn', logos: 'Логотипы рынков' \}\)\[c\.id\]/);
  const fn = page.slice(page.indexOf('window.gromHealthPing = function'), page.indexOf('function gromFunnelWalletHere'));
  const sent = []; const ss = {};
  const ctx = vm.createContext({ window: {}, location: { hash: '' }, sessionStorage: { getItem: (k) => ss[k] || null, setItem: (k, v) => { ss[k] = v; } }, gromSendView: (p) => sent.push(p.page), gromVisitorId: () => 'v' });
  vm.runInContext(fn, ctx);
  ctx.window.gromHealthPing('logos', false);
  ctx.window.gromHealthPing('logos', true);
  ctx.window.gromHealthPing('Bad Name!', true);
  assert.deepEqual(sent, ['evt:hc:logos:bad']);
});

function discover(store, elsFor) {
  const ls = { grom_logo_miss_v: '3', ...store };
  const timers = []; const pings = [];
  const win = { addEventListener() {}, gromHealthPing: (n, ok) => pings.push([n, ok]) };
  const doc = { hidden: false, querySelectorAll: (sel) => (/data-lk\]:not\(\.gpd-tf\)/.test(sel) ? elsFor() : []), getElementById: () => null, addEventListener() {}, body: { classList: { add() {}, remove() {} } } };
  const ctx = vm.createContext({
    window: win, document: doc,
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    Image: class { set src(v) { this._s = v; } },
    setTimeout: (fn, ms) => { timers.push([fn, ms]); return timers.length; }, clearTimeout() {},
    Promise, Date, Math, JSON, Object, String, Number, Array, encodeURIComponent,
  });
  ctx.window.window = ctx.window;
  vm.runInContext('var window = this.window;' + read('frontend/public/grom-perps-discover.js'), ctx);
  const fire = () => { const i = timers.findIndex(([, ms]) => ms === 12000 || ms === 10000); if (i >= 0) timers.splice(i, 1)[0][0](); };
  return { d: win.gromPerpsDiscover, pings, fire };
}
const badge = (k, ok) => ({ getAttribute: () => k, offsetParent: {}, classList: { contains: (c) => c === 'ok' && ok } });

test('12 s after a list shows, the page reports letters where a picture is known (the 21.12 case)', () => {
  const now = Date.now();
  const keys = ['BTC', 'ETH', 'SOL', 'HYPE', 'XYZ:NVDA', 'XYZ:AMD', 'ONDO', 'EIGEN'];
  const res = Object.fromEntries(keys.map((k) => [k, { u: 'https://app.hyperliquid.xyz/coins/' + k + '.svg', t: now, d: 0 }]));
  const stuck = discover({ grom_logo_res_v1: JSON.stringify(res) }, () => keys.map((k) => badge(k, false)));
  stuck.d.logo('BTC', 'BTC');
  stuck.fire();
  assert.deepEqual(stuck.pings, [['logos', false]]);

  const fine = discover({ grom_logo_res_v1: JSON.stringify(res) }, () => keys.map((k, i) => badge(k, i !== 0)));
  fine.d.logo('BTC', 'BTC');
  fine.fire();
  assert.deepEqual(fine.pings, [['logos', true]], 'one market without a picture is normal');

  const early = discover({}, () => [badge('BTC', false)]);
  early.d.logo('BTC', 'BTC');
  early.fire();
  assert.deepEqual(early.pings, [], 'no report until a list with enough markets is on screen');
});
