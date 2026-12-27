import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { activitySql } from '../src/admin/analytics.js';

const read = (p) => readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');
const html = read('frontend/public/index.html');
const start = html.indexOf('(function () {\n  /* baseline');
const head = html.slice(start, html.indexOf('</script>', start)).replace(/var APP_VER = '[^']*'/, "var APP_VER = 'aaaaaa1'");

/** One browser session that is always given the old page while the live version is another one. */
async function staleSession({ loads = 12, storage = true, live = () => 'bbbbbb2' } = {}) {
  const mem = new Map();
  const kinds = [];
  let win = null;
  let gate = null;
  for (let n = 0; n < loads; n += 1) {
    let again = false;
    const cls = new Set();
    const document = { documentElement: { classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c), contains: (c) => cls.has(c), toggle() {} }, style: { setProperty() {} }, setAttribute() {} }, visibilityState: 'visible', addEventListener() {}, querySelector: () => null, getElementById: () => null };
    win = { innerHeight: 800, addEventListener() {}, gromFreshReload: (bust) => { again = true; kinds.push(bust ? 'bust' : 'plain'); } };
    const ss = storage
      ? { getItem: (k) => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)), removeItem: (k) => mem.delete(k) }
      : { getItem: () => null, setItem() { throw new Error('blocked'); }, removeItem() {} };
    const ctx = { window: win, document, navigator: { userAgent: 'test' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, sessionStorage: ss,
      location: { pathname: '/swap', hash: '', reload() { again = true; kinds.push('plain'); }, replace() { again = true; } },
      fetch: async () => ({ json: async () => ({ v: live(n) }) }), setTimeout() {}, setInterval() {}, Date, JSON, Math, String, Number, Promise, console };
    vm.runInContext(head, vm.createContext(ctx));
    for (let i = 0; i < 5; i += 1) await new Promise((r) => setImmediate(r));
    gate = cls.has('grom-ver-pending');
    if (!again) return { kinds, loads: n + 1, win, gate };
  }
  return { kinds, loads, win, gate };
}

test('a browser that keeps getting the old page reloads twice and then works', async () => {
  const r = await staleSession();
  assert.deepEqual(r.kinds, ['plain', 'bust']);
  assert.equal(r.loads, 3);
  assert.equal(r.gate, false, 'the page is shown, not left hidden behind the version gate');
  assert.equal(r.win.APP_VER, 'aaaaaa1');
});

test('no storage: no reloads at all, a loop could not be stopped', async () => {
  const r = await staleSession({ storage: false });
  assert.deepEqual(r.kinds, []);
  assert.equal(r.gate, false);
});

test('the next deploy gets its own two tries', async () => {
  const r = await staleSession({ live: (n) => (n < 3 ? 'bbbbbb2' : 'cccccc3'), loads: 3 });
  assert.equal(r.kinds.length, 2);
});

test('errors without a wallet are left out of the counters, as in the feed', () => {
  const { noWalletErr } = activitySql();
  assert.match(noWalletErr, /tx_hash IS NULL AND COALESCE\(wallet_address, ''\) = '' AND COALESCE\(detail->>'sol_wallet', ''\) = ''/);
  const src = read('backend/src/admin/analytics.js');
  assert.equal(src.split('AND NOT ${noWalletErr}').length - 1, 4);
  assert.match(html, /кошельков онлайн за /);
});
