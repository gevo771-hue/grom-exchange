/**
 * 11.12 — an open tab picks up a new deploy by itself, at a calm moment only:
 * on a move to another section or a return to the tab after a while away.
 * Never while hidden, mid wallet connect, swap, order or signing, or over typed text.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';

const root = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'frontend', 'public');
const html = readFileSync(join(root, 'index.html'), 'utf8');
const start = html.indexOf("(function () {\n  /* baseline");
assert.ok(start > 0, 'head version script found');
const headScript = html.slice(start, html.indexOf('</script>', start))
  .replace(/var APP_VER = '[^']*'/, "var APP_VER = 'aaaaaa1'");

function classList() {
  const set = new Set();
  return {
    add: (...c) => c.forEach((x) => set.add(x)),
    remove: (...c) => c.forEach((x) => set.delete(x)),
    contains: (c) => set.has(c),
    toggle: (c, on) => { if (on === undefined ? !set.has(c) : on) set.add(c); else set.delete(c); },
  };
}

function field(tag, opts = {}) {
  return {
    tagName: tag, type: opts.type || 'text', value: opts.value || '', defaultValue: '',
    disabled: false, readOnly: false, isContentEditable: false, isConnected: true, id: opts.id || '',
    className: '', getAttribute: () => '', closest: () => null,
    getClientRects: () => (opts.hidden ? [] : [{}]),
  };
}

async function boot() {
  const listeners = { doc: {}, win: {} };
  const on = (bag) => (type, fn) => { (bag[type] ||= []).push(fn); };
  const timers = [];
  const intervals = [];
  const state = { live: 'aaaaaa1', reloads: 0, fetches: 0 };
  const store = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
  const document = {
    documentElement: { classList: classList(), style: { setProperty() {} }, setAttribute() {} },
    visibilityState: 'visible',
    activeElement: null,
    addEventListener: on(listeners.doc),
    querySelector: () => null,
    getElementById: () => null,
  };
  const window = { innerHeight: 800, addEventListener: on(listeners.win) };
  const ctx = {
    window, document, navigator: { userAgent: 'test' },
    localStorage: store(), sessionStorage: store(),
    location: { pathname: '/stocks', hash: '', reload() { state.reloads++; }, replace() { state.reloads++; } },
    fetch: async () => { state.fetches++; return { json: async () => ({ v: state.live }) }; },
    setTimeout: (fn) => { timers.push(fn); return timers.length; },
    setInterval: (fn) => { intervals.push(fn); return intervals.length; },
    Date, JSON, Math, String, Number, Promise, console,
  };
  vm.createContext(ctx);
  vm.runInContext(headScript, ctx);
  const flush = async () => {
    for (let i = 0; i < 5; i++) {
      while (timers.length) timers.shift()();
      await new Promise((r) => setImmediate(r));
    }
  };
  await flush();
  const route = async (page) => { (listeners.win['grom:route-change'] || []).forEach((fn) => fn({ detail: { page } })); await flush(); };
  const visibility = async (v) => { document.visibilityState = v; (listeners.doc.visibilitychange || []).forEach((fn) => fn()); await flush(); };
  const tick = async () => { intervals.forEach((fn) => fn()); await flush(); };
  const input = (el) => (listeners.doc.input || []).forEach((fn) => fn({ isTrusted: true, target: el }));
  await route('dashboard'); // first route on load never reloads
  return { ctx, document, window, state, route, visibility, tick, input, flush };
}

test('the load route and an unchanged version never reload', async () => {
  const t = await boot();
  assert.equal(t.state.reloads, 0);
  await t.route('stocks');
  assert.equal(t.state.reloads, 0);
});

test('a move to another section reloads onto the new version', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.route('stocks');
  assert.equal(t.state.reloads, 1);
  assert.equal(t.ctx.sessionStorage.getItem('grom_reloaded_for'), 'bbbbbb2');
});

test('the timer only notices; the next move reloads without another fetch', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.tick();
  assert.equal(t.state.reloads, 0);
  assert.equal(t.window.gwUpdateState().pending, 'bbbbbb2');
  const fetched = t.state.fetches;
  await t.route('futures');
  assert.equal(t.state.reloads, 1);
  assert.equal(t.state.fetches, fetched);
});

test('coming back to the tab reloads only after a real absence', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.visibility('hidden');
  await t.visibility('visible'); // address-bar flicker
  assert.equal(t.state.reloads, 0);
  await t.visibility('hidden');
  const now = Date.now;
  Date.now = () => now() + 11000;
  try { await t.visibility('visible'); } finally { Date.now = now; }
  assert.equal(t.state.reloads, 1);
});

test('never while hidden, mid wallet connect, typing, or with a module busy', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.tick();
  t.document.visibilityState = 'hidden';
  await t.route('stocks');
  t.document.visibilityState = 'visible';
  t.document.documentElement.classList.add('gw-wc-flow');
  await t.route('futures');
  t.document.documentElement.classList.remove('gw-wc-flow');
  t.document.activeElement = field('INPUT');
  await t.route('predict');
  t.document.activeElement = null;
  let busy = true;
  t.window.gwRegisterReloadGuard(() => busy);
  await t.route('stocks');
  assert.equal(t.state.reloads, 0);
  busy = false;
  await t.route('futures');
  assert.equal(t.state.reloads, 1);
});

test('typed text that is not sent keeps the tab; a search box does not', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.tick();
  const note = field('TEXTAREA', { value: 'half a message', hidden: true });
  t.input(note);
  await t.route('stocks');
  assert.equal(t.window.gwUpdateState().blocked, 'unsaved');
  note.value = '';
  const search = field('INPUT', { type: 'search', value: 'btc' });
  t.input(search);
  const amount = field('INPUT', { value: '0.5', hidden: true }); // swap amount in a hidden section
  t.input(amount);
  await t.route('futures');
  assert.equal(t.state.reloads, 1);
});

test('at most two tries per version, so a stale server never loops', async () => {
  const t = await boot();
  t.state.live = 'bbbbbb2';
  await t.tick();
  await t.route('stocks');
  await t.route('futures');
  await t.route('predict');
  await t.route('stocks');
  assert.equal(t.state.reloads, 2);
});

test('swap, predictions, futures, earn and packs register their busy guards', () => {
  const src = (f) => readFileSync(join(root, f), 'utf8');
  assert.match(src('grom-wallet.js'), /gwRegisterReloadGuard\?\.\(\(\) => \{\s*if \(gwDsSubmit\._busy/);
  assert.match(src('grom-predict.js'), /gwRegisterReloadGuard\?\.\(\(\) => _busy\)/);
  assert.match(src('grom-earn.js'), /gwRegisterReloadGuard\?\.\(\(\) => !!state\.busy\)/);
  assert.match(src('grom-packs.js'), /gwRegisterReloadGuard\(function \(\) \{ return !!\(S\.flow && S\.flow\.busy\); \}\)/);
  const hl = src('grom-hyperliquid.js');
  for (const fn of ['placeOrder', 'placeSpotOrder', 'depositArbUsdcToHl', 'withdrawToWallet', 'transferFunds']) {
    assert.match(hl, new RegExp(fn + ' = hlHoldTab\\(' + fn + '\\)'));
  }
});
