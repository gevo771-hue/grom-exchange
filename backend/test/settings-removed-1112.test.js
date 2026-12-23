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

test('slippage sits in «Детали обмена», not in the swap header (12.12)', () => {
  const build = slice(wallet, 'function gwDsBuildPanel() {', '/** Patch swap panel labels on lang change');
  assert.doesNotMatch(build, /gw-ds-slip-btn|gw-ds-slip-panel/);
  assert.match(build, /<h3 class="gw-ds-title" data-no-tr>Swap<\/h3>\s*<span class="gw-ds-badge">LIVE<\/span>/);
  assert.match(build, /gwDsSlipWire\(wrap\)/);
  const details = slice(wallet, 'function gwUxDetails(', 'function gwUxCanDismissWalletRequest(');
  assert.match(details, /Детали обмена[\s\S]*\$\{gwDsSlipRowHtml\(\)\}<span>\$\{gwUxText\('Минимум получите'/);
  assert.match(details, /\$\{gwDsSlipPanelHtml\(\)\}\$\{extra\}<\/details>/);
  // Routes that draw no details of their own get one with the slippage row.
  assert.match(wallet, /new MutationObserver\(\(\) => gwDsSlipEnsureInRoute\(routeEl\)\)/);
  // Limit and DCA hide the swap details, so their panel carries its own.
  assert.match(wallet, /panel\.insertAdjacentHTML\('beforeend',gwDsSlipDetailsHtml\(\)\);gwDsSlipRender\(panel\)/);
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

function fakeEl(cls) {
  return { cls, hidden: true, innerHTML: '', textContent: '', title: '', attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } };
}

test('every slippage button in the details shows the saved value; the panel opens with presets', () => {
  const { c } = slipContext({ slippage: 1 });
  c.gwUxText = (ru) => ru;
  const els = { '.gw-ds-slip-btn': [fakeEl(), fakeEl()], '.gw-ds-slip-panel': [fakeEl()], '.gw-ds-slip-k': [fakeEl()] };
  const root = { querySelectorAll: (sel) => els[sel] || [], querySelector: () => null };
  c.gwDsSlipRender(root);
  for (const b of els['.gw-ds-slip-btn']) {
    assert.match(b.innerHTML, /1%/);
    assert.match(b.attrs['aria-label'], /1%/);
    assert.equal(b.attrs['aria-expanded'], 'false');
  }
  assert.equal(els['.gw-ds-slip-panel'][0].hidden, true);
  assert.match(c.gwDsSlipDetailsHtml(), /<details class="gw-ux-details gw-ds-slip-details"><summary>Детали обмена<\/summary><div class="gw-ux-grid"><span class="gw-ds-slip-k">/);
  // The row arrives with its value: quote details are redrawn as HTML with no render pass.
  assert.match(c.gwDsSlipRowHtml(), /<button type="button" class="gw-ds-slip-btn"[^>]*aria-label="Slippage: 1%"[^>]*><span class="v">1%<\/span>/);
  vm.runInContext('gwDsSlipOpen = true;', c);
  c.gwDsSlipRender(root);
  const panel = els['.gw-ds-slip-panel'][0];
  assert.equal(panel.hidden, false);
  assert.match(panel.innerHTML, /data-slip="1" aria-pressed="true" class="on"/);
  assert.match(panel.innerHTML, /class="gw-ds-slip-inp"/);
  const wire = slice(wallet, 'function gwDsSlipWire(root) {', 'function gwSwapSlippageKyberBps() {');
  assert.match(wire, /gwDsSlipRender\(root\);\n\}/);
});
