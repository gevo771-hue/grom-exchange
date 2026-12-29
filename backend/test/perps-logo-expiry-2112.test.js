import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// 21.12, owner's screenshots (iPhone app, Safari, Chrome on Mac): every perps / markets logo turned into two
// letters. A found logo is re-checked after 3 days; the re-check kept the old date (#261), so the entry stayed
// expired for good and every list refresh drew letters.
const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
// A market without our own file (29.12): the exchange's picture, remembered for 3 days.
const BTC = 'https://app.hyperliquid.xyz/coins/NEWCOIN.svg';
const DAY = 864e5;
const tick = async () => { for (let i = 0; i < 20; i++) await new Promise((r) => setImmediate(r)); };

function harness(store) {
  const ls = { grom_logo_miss_v: '3', ...store };
  const made = [];
  const good = new Set([BTC]);
  class FakeImage {
    set src(v) { this._src = v; made.push(v); Promise.resolve().then(() => (good.has(v) ? this.onload && this.onload() : this.onerror && this.onerror())); }
    get src() { return this._src; }
  }
  const win = { addEventListener() {} };
  const ctx = vm.createContext({
    window: win,
    document: { querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, body: { classList: { add() {}, remove() {} } } },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    Image: FakeImage,
    setTimeout: (fn, ms) => { if (ms === 800) fn(); return 0; }, clearTimeout() {},
    Promise, Date, Math, JSON, Object, String, Number, Array, encodeURIComponent,
  });
  ctx.window.window = ctx.window;
  vm.runInContext('var window = this.window;' + read('frontend/public/grom-perps-discover.js'), ctx);
  return { d: win.gromPerpsDiscover, ls, made, saved: () => JSON.parse(ls.grom_logo_res_v1 || '{}') };
}

test('a logo found more than 3 days ago is still drawn, re-checked once, and its date renewed', async () => {
  const old = Date.now() - 4 * DAY;
  const h = harness({ grom_logo_res_v1: JSON.stringify({ NEWCOIN: { u: BTC, t: old, d: 0 } }) });
  const first = h.d.logo('NEWCOIN', 'NEWCOIN');
  assert.match(first, new RegExp('<img src="' + BTC.replace(/[.]/g, '\\.') + '"'), 'the known picture is in the badge at once, not only letters');
  await tick();
  const t = h.saved().NEWCOIN.t;
  assert.ok(Date.now() - t < 60e3, 'the re-check renews the date (was kept at ' + new Date(old).toISOString() + ')');
  const again = h.d.logo('NEWCOIN', 'NEWCOIN');
  assert.match(again, /class="gpd-logo ok"/, 'list refresh keeps the picture');
  const n = h.made.length;
  h.d.logo('NEWCOIN', 'NEWCOIN');
  await tick();
  assert.equal(h.made.length, n, 'a fresh, loaded logo is not checked again');
});

test('the look-up frees the market afterwards, so a later expiry is checked again in the same visit', () => {
  const src = read('frontend/public/grom-perps-discover.js');
  assert.match(src, /logoRun--; delete logoBusy\[k\]; logoPump\(\);/);
  assert.doesNotMatch(src, /t: old && old\.u === u \? old\.t : Date\.now\(\)/);
  assert.match(src, /if \(!ready \|\| !r\) logoWant\(k, true\);/);
});
