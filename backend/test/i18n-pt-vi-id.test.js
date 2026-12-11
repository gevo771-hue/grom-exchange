// 11.12: interface in Portuguese (Brazil), Vietnamese and Indonesian (owner: «Да, переведи»). The packs live in
// grom-i18n-more.js; every English string must have all three, and the globe menu, geo default and the
// /pt-BR, /vi, /id SEO pages must open the interface in that language.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const pub = (f) => new URL(`../../frontend/public/${f}`, import.meta.url);
const read = (f) => fs.readFileSync(pub(f), 'utf8');
const NEW = ['pt', 'vi', 'id'];

function boot({ pageLocale = null, navLang = 'en-US' } = {}) {
  const store = {};
  const noop = () => {};
  const el = () => ({ addEventListener: noop, setAttribute: noop, classList: { toggle: noop, add: noop, remove: noop, contains: () => false }, querySelectorAll: () => [], querySelector: () => null, style: {} });
  const document = {
    readyState: 'complete',
    documentElement: { getAttribute: (k) => (k === 'data-grom-locale' ? pageLocale : null), setAttribute: noop, lang: 'en' },
    getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, addEventListener: noop,
    body: el(), createElement: el, createTreeWalker: () => ({ nextNode: () => null }),
  };
  const win = {
    document, console, fetch: undefined,
    localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } },
    navigator: { language: navLang, languages: [navLang] },
    addEventListener: noop, dispatchEvent: noop, CustomEvent: function () {}, setTimeout: () => 0, clearTimeout: noop,
    MutationObserver: function () { this.observe = noop; this.disconnect = noop; },
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 },
    requestAnimationFrame: noop, location: { pathname: '/', search: '', hash: '' },
  };
  win.window = win; win.self = win; win.globalThis = win;
  const ctx = vm.createContext(win);
  for (const f of ['grom-i18n.js', 'grom-i18n-extra.js', 'grom-i18n-more.js']) vm.runInContext(read(f), ctx, { filename: f });
  return win;
}

test('pt / vi / id cover every English interface string', () => {
  const w = boot();
  const en = w.GROM_STR.en;
  for (const l of NEW) {
    const pack = w.GROM_STR[l];
    assert.ok(pack, l);
    const missing = Object.keys(en).filter((k) => !(k in pack));
    assert.deepEqual(missing, [], `${l} misses ${missing.slice(0, 5)}`);
    assert.notEqual(pack.nav_markets, en.nav_markets, `${l} nav_markets is still English`);
    assert.deepEqual(Object.keys(w.GROM_UX_TR.es).filter((k) => !(k in w.GROM_UX_TR[l])), [], `${l} swap UX`);
    for (const T of [w.GROM_TOAST_TR, w.GROM_UI_TR]) {
      assert.deepEqual(Object.keys(T.exact).filter((k) => !T.exact[k][l]), [], `${l} exact`);
      assert.equal(T.patterns.filter((p) => !p[1][l]).length, 0, `${l} patterns`);
    }
  }
});

test('placeholders survive translation', () => {
  const w = boot();
  const marks = (s) => (String(s).match(/\{[a-z_]+\}|\$\{[a-z_]+\}|<\/?[a-z]+/gi) || []).sort().join(' ');
  for (const l of NEW) {
    for (const [k, v] of Object.entries(w.GROM_STR.en)) {
      if (typeof v !== 'string' || !w.GROM_STR.es || typeof w.GROM_STR.es[k] !== 'string') continue;
      if (marks(v) !== marks(w.GROM_STR.es[k])) continue; // es itself differs: nothing to compare
      assert.equal(marks(w.GROM_STR[l][k]), marks(v), `${l}.${k}`);
    }
  }
});

test('language menu, SEO pages and geo pick the new languages', () => {
  const html = read('index.html');
  for (const id of ['langPt', 'langVi', 'langId']) assert.match(html, new RegExp(`id="${id}"`), id);
  assert.ok(html.indexOf('/grom-i18n-more.js') > html.indexOf('/grom-i18n-extra.js'), 'loads after extra');

  assert.equal(boot({ pageLocale: 'pt-BR' }).getGromLang(), 'pt');
  assert.equal(boot({ pageLocale: 'vi' }).getGromLang(), 'vi');
  assert.equal(boot({ pageLocale: 'id' }).getGromLang(), 'id');
  assert.equal(boot({ navLang: 'pt-BR' }).getGromLang(), 'pt');
  assert.equal(boot({ navLang: 'id-ID' }).getGromLang(), 'id');

  const w = boot();
  w.setGromLang('vi');
  assert.equal(w.getGromLang(), 'vi');

  const core = read('grom-i18n.js');
  assert.match(core, /m\.VN = 'vi'/);
  assert.match(core, /m\.ID = 'id'/);
  assert.match(core, /'BR PT AO MZ/);
});

// Dicts built as `X.es = {…};` in page modules: the home hero, the prediction event page and stocks.
test('page-module dicts (home hero, prediction event, stocks) have pt, vi and id for every key', () => {
  const marks = (s) => (String(s).match(/\{[a-z_0-9]+\}|<\/?[a-z]+/gi) || []).sort().join(' ');
  const dict = (src, name, l) => {
    const m = src.match(new RegExp(`^\\s*${name}\\.${l} = (\\{.*\\});\\s*$`, 'm'));
    assert.ok(m, `${name}.${l}`);
    return JSON.parse(m[1]);
  };
  for (const [file, name] of [['grom-home-hero.js', 'I18N'], ['grom-predict-event.js', 'words'], ['grom-stocks.js', 'I18N']]) {
    const src = read(file);
    const es = dict(src, name, 'es');
    for (const l of NEW) {
      const d = dict(src, name, l);
      for (const k of Object.keys(es)) {
        assert.equal(typeof d[k], 'string', `${file} ${l}.${k}`);
        assert.equal(marks(d[k]), marks(es[k]), `${file} ${l}.${k} placeholders`);
        assert.doesNotMatch(d[k], /Polymarket|Hyperliquid|Kalshi|xStocks/, `${file} ${l}.${k}`);
      }
    }
  }
  const wallet = read('grom-wallet.js');
  const mp = wallet.slice(wallet.indexOf('function gwMpDexLang'), wallet.indexOf('function gwMpDexFmt'));
  for (const l of ['es', 'ar', 'zh', 'hi', 'tr', ...NEW]) assert.match(mp, new RegExp(`\\n\\s+${l}: \\{ eye:`), `meta portfolio ${l}`);
});
