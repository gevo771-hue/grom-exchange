/**
 * 11.12: the Settings page is gone. Language lives in the header globe menu,
 * swap slippage moved into the swap panel and keeps the saved value
 * (localStorage gw_dex_prefs.slippage, percent). Old /settings links go home.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { sanitizeAction } from '../src/ai/sanitize.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const index = read('../../frontend/public/index.html');
const wallet = read('../../frontend/public/grom-wallet.js');
const dash = read('../../frontend/public/grom-wallet-dash.js');
const i18n = read('../../frontend/public/grom-i18n.js') + read('../../frontend/public/grom-i18n-extra.js');
const nginx = read('../../frontend/nginx.conf');

const slice = (src, a, b) => {
  const i = src.indexOf(a);
  assert.ok(i >= 0, `missing ${a}`);
  const j = src.indexOf(b, i);
  assert.ok(j > i, `missing ${b}`);
  return src.slice(i, j);
};

test('no Settings page, nav item, page code or translations remain', () => {
  assert.doesNotMatch(index, /id="page-settings"/);
  assert.doesNotMatch(index, /data-page="settings"/);
  assert.doesNotMatch(index, /saveSettings|setLangSeg|grom_set_name|i-settings/);
  assert.doesNotMatch(wallet + dash, /gwRenderDexSettings|page-settings|gwDpSettingsCard/);
  assert.doesNotMatch(i18n, /\bnav_settings\b|\bpg_settings_|\bset_[a-z_]+\s*["']?\s*:|setLangSeg/);
  // Language switching stays in the header globe menu.
  assert.match(index, /<use href="#i-globe"\/>/);
  assert.match(index, /id="langRu"/);
});

test('old #settings links and remembered routes open the home page', () => {
  assert.doesNotMatch(index, /settings: 1,/);
  assert.doesNotMatch(index, /settings: 'settings'/);
  assert.match(index, /if \(page === 'settings'\) \{[\s\S]{0,400}return show\(settingsHome \? 'dashboard' : 'landing'\);/);
  assert.match(index, /if \(fromHash === 'settings'\) fromHash = '';/);
});

test('nginx sends /settings (any locale) to the home page and no longer serves it as the app', () => {
  assert.match(nginx, /location ~ "\^\/\(\(\?:es\|pt-BR\|tr\|ru\|vi\|id\)\/\)\?settings\/\?\$" \{\s*return 301 \/\$1\$is_args\$args;/);
  const spa = slice(nginx, 'location @spa {', 'return 404;');
  assert.doesNotMatch(spa, /settings/);
});

test('the assistant can no longer navigate to Settings', () => {
  const { action } = sanitizeAction({ type: 'navigate', params: { page: 'settings' } });
  assert.equal(action, null);
});

function slipContext(saved) {
  const store = new Map();
  if (saved !== undefined) store.set('gw_dex_prefs', JSON.stringify(saved));
  const c = vm.createContext({
    localStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    window: { addEventListener() {} },
    document: { getElementById: () => null },
  });
  vm.runInContext(
    slice(wallet, 'function gwNormalizeSlippageToFraction(', 'function gwSwapSlippageKyberBps() {')
    + '\nfunction gwDpPrefLoad() { try { return JSON.parse(localStorage.getItem(\'gw_dex_prefs\') || \'{}\'); } catch (_) { return {}; } }'
    + '\nfunction gwDpPrefSave(v) { try { localStorage.setItem(\'gw_dex_prefs\', JSON.stringify(v)); } catch (_) {} }',
    c,
  );
  return { c, store };
}

test('swap panel has the slippage control, wired at build time', () => {
  const build = slice(wallet, 'function gwDsBuildPanel() {', '/** Patch swap panel labels on lang change');
  assert.match(build, /id="gwDsSlipBtn"/);
  assert.match(build, /id="gwDsSlipPanel" hidden/);
  assert.match(build, /gwDsSlipWire\(wrap\)/);
  assert.match(wallet, /<span id="gwDsSimSlip">\$\{gwDsSlipPct\(\)\}%<\/span>/);
});

test('a value saved on the old Settings page keeps working and shows in the swap panel', () => {
  const { c } = slipContext({ slippage: 1.5, other: 'kept' });
  assert.equal(c.gwSwapSlippageFraction(), 0.015);
  assert.equal(c.gwDsSlipPct(), 1.5);
  const fresh = slipContext();
  assert.equal(fresh.c.gwSwapSlippageFraction(), 0.005);
  assert.equal(fresh.c.gwDsSlipPct(), 0.5);
});

test('saving from the swap panel uses the same key, keeps other prefs and the old limits', () => {
  const { c, store } = slipContext({ slippage: 0.5, other: 'kept' });
  assert.equal(c.gwDsSlipSave('1'), 1);
  assert.deepEqual(JSON.parse(store.get('gw_dex_prefs')), { slippage: 1, other: 'kept' });
  assert.equal(c.gwSwapSlippageFraction(), 0.01);
  assert.equal(c.gwDsSlipSave('0,3'), 0.3);
  assert.equal(c.gwDsSlipSave('50'), 10);
  assert.equal(c.gwDsSlipSave('0.01'), 0.05);
  assert.equal(c.gwDsSlipSave('abc'), null);
  assert.equal(c.gwDsSlipSave('-2'), null);
  assert.equal(JSON.parse(store.get('gw_dex_prefs')).slippage, 0.05);
});

test('the ⚙ button gets its label while the swap panel is still detached (build time)', () => {
  const { c } = slipContext({ slippage: 1 });
  const els = {};
  const mk = (id) => (els[id] = { id, hidden: true, innerHTML: '', textContent: '', title: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } });
  mk('gwDsSlipBtn'); mk('gwDsSlipPanel');
  const root = { querySelector: (sel) => els[sel.replace('#', '')] || null };
  c.gwDsSlipRender(root);
  assert.match(els.gwDsSlipBtn.innerHTML, /1%/);
  assert.match(els.gwDsSlipBtn.attrs['aria-label'], /1%/);
  const wire = slice(wallet, 'function gwDsSlipWire(root) {', 'function gwSwapSlippageKyberBps() {');
  assert.match(wire, /gwDsSlipRender\(root\);\n\}/);
});
