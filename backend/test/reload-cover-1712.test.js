import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { externalizeInline } from '../../scripts/externalize-inline.mjs';

const root = new URL('../../', import.meta.url);
const read = (p) => readFileSync(new URL(p, root), 'utf8');
const html = read('frontend/public/index.html');
const head = html.slice(0, html.indexOf('</head>'));
const healSrc = html.match(/<script id="grom-asset-heal">([\s\S]*?)<\/script>/)[1];

// 17.12: on iPhone Safari/Chrome a reload or page hop that starts while the stylesheets
// are still downloading drops them, and the raw page (huge logos, bare menu) shows for
// 5–10 s until the next page arrives. Every such reload now goes under the GROM splash.

function runHeal({ search = '', stylesheetsLoaded = true } = {}) {
  const calls = { reload: 0, replace: [], fetch: [], replaceState: [] };
  const classes = new Set();
  const listeners = {};
  const win = {
    URLSearchParams,
    addEventListener: (t, fn) => { (listeners[t] ||= []).push(fn); },
    fetch: (u, o) => { calls.fetch.push([u, o && o.cache]); return Promise.resolve({ status: 200 }); },
  };
  const ctx = {
    window: win,
    document: {
      readyState: 'loading',
      documentElement: { classList: { add: (c) => classes.add(c), remove: (c) => classes.delete(c), contains: (c) => classes.has(c) } },
      querySelectorAll: () => [{ href: 'https://grom.exchange/x.12345678.css', disabled: false, sheet: stylesheetsLoaded ? {} : null }],
    },
    location: {
      origin: 'https://grom.exchange', pathname: '/', search, hash: '#dashboard',
      reload: () => { calls.reload++; },
      replace: (u) => { calls.replace.push(u); },
    },
    history: { state: null, replaceState: (s, t, u) => { calls.replaceState.push(u); } },
    sessionStorage: { getItem: () => null, setItem: () => {} },
    fetch: (...a) => win.fetch(...a),
    setTimeout: (fn) => { calls.timer = fn; return 1; },
    Date,
    JSON,
    URLSearchParams,
  };
  ctx.window.window = ctx.window;
  vm.createContext(ctx);
  vm.runInContext(`var window = this.window; ${healSrc}`, ctx);
  return { win, calls, classes, listeners };
}

test('reload cover and its styles stay inline after the build (no download needed)', () => {
  const built = externalizeInline(head, () => {});
  assert.match(built, /<script id="grom-asset-heal">[\s\S]*gromCoverPage[\s\S]*gromFreshReload/);
  assert.match(built, /<style id="grom-route-boot-css">[\s\S]*html\.grom-reloading body > :not\(#gromSplash\) \{ visibility: hidden !important; \}/);
  assert.match(built, /html\.grom-reloading #gromSplash \{ display: flex !important; opacity: 1 !important;/);
});

test('missing-file guard and version check reload once, under the splash', async () => {
  const { win, calls, classes } = runHeal();
  win.gromFreshReload(false);
  win.gromFreshReload(true); // the second trigger on the same page does nothing
  assert.ok(classes.has('grom-reloading'), 'splash cover is on before the reload starts');
  await new Promise((r) => setImmediate(r));
  assert.equal(calls.reload, 1);
  assert.equal(calls.replace.length, 0);
  // the saved copy of this address is refreshed before reloading
  assert.deepEqual(calls.fetch[0], ['/', 'reload']);
});

test('cache-busted reload keeps the address and hash', async () => {
  const { win, calls } = runHeal({ search: '?ref=abc' });
  win.gromFreshReload(true);
  await new Promise((r) => setImmediate(r));
  assert.equal(calls.reload, 0);
  assert.match(calls.replace[0], /^\/\?ref=abc&nocache=\d+#dashboard$/);
});

test('a fresh ?nocache page drops the parameter and refreshes the clean address', () => {
  const { calls, listeners } = runHeal({ search: '?ref=abc&nocache=123' });
  assert.deepEqual(calls.replaceState, ['/?ref=abc#dashboard']);
  listeners.load.forEach((fn) => fn());
  assert.deepEqual(calls.fetch.at(-1), ['/?ref=abc', 'reload']);
});

test('stylesheet still downloading is detected', () => {
  assert.equal(runHeal({ stylesheetsLoaded: false }).win.gromStylesPending(), true);
  assert.equal(runHeal({ stylesheetsLoaded: true }).win.gromStylesPending(), false);
});

test('version check, wallet hop and page hop use the cover', () => {
  const gate = html.slice(html.indexOf('function gwVersionCheck('), html.indexOf("try { window.gwVersionCheck = gwVersionCheck; } catch (_) {}\n  if ("));
  assert.match(html, /if \(typeof window\.gromFreshReload === 'function'\) window\.gromFreshReload\(tries > 0\);/);

  const hop = html.slice(html.indexOf('window.__gromBootHop = function'), html.indexOf('}, 8000);'));
  assert.match(hop, /setTimeout\(function \(\) \{\s*if \(hopped\) return;/, 'safety net keeps the splash once the hop started');

  const spa = html.slice(html.indexOf("try { sessionStorage.setItem('grom_spa_page', page); }"), html.indexOf("location.replace('/app.html' + (spaParams.size"));
  assert.match(spa, /gromStylesPending\(\)\) window\.gromCoverPage\(\)/);

  const splash = html.slice(html.indexOf('<div id="gromSplash"'), html.indexOf('window.addEventListener(\'pageshow\', function (e) { if (e.persisted) hide(); });'));
  assert.match(splash, /if \(root\.classList\.contains\('grom-reloading'\)\) return;/, 'splash is not removed under a cover');
  assert.match(splash, /window\.gromShowSplash = function/);
});
