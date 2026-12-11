// 11.12: the Help page (page-help) is a searchable FAQ. Every key it uses must exist in every
// interface language, including pt / vi / id from grom-i18n-more.js, and no partner brand may be named.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const read = (f) => fs.readFileSync(new URL(`../../frontend/public/${f}`, import.meta.url), 'utf8');

function boot() {
  const noop = () => {};
  const el = () => ({ addEventListener: noop, setAttribute: noop, classList: { toggle: noop, add: noop, remove: noop, contains: () => false }, querySelectorAll: () => [], querySelector: () => null, style: {} });
  const document = {
    readyState: 'complete', documentElement: { getAttribute: () => null, setAttribute: noop, lang: 'en' },
    getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, addEventListener: noop,
    body: el(), createElement: el, createTreeWalker: () => ({ nextNode: () => null }),
  };
  const store = {};
  const win = {
    document, console, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: noop },
    navigator: { language: 'en-US', languages: ['en-US'] }, addEventListener: noop, dispatchEvent: noop, CustomEvent: function () {},
    setTimeout: () => 0, clearTimeout: noop, MutationObserver: function () { this.observe = noop; this.disconnect = noop; },
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, requestAnimationFrame: noop,
    location: { pathname: '/', search: '', hash: '' },
  };
  win.window = win; win.self = win; win.globalThis = win;
  const ctx = vm.createContext(win);
  for (const f of ['grom-i18n.js', 'grom-i18n-extra.js', 'grom-i18n-more.js']) vm.runInContext(read(f), ctx, { filename: f });
  return win;
}

const html = read('index.html');
const helpHtml = html.slice(html.indexOf('id="page-help"'), html.indexOf('id="help-responsible-trading"'));
const used = [...new Set([...helpHtml.matchAll(/data-i18n(?:-html|-placeholder)?="([a-z_0-9]+)"/g)].map((m) => m[1]))];

test('Help page has its search, topic chips and FAQ answers', () => {
  assert.match(helpHtml, /id="helpSearch"/);
  assert.match(helpHtml, /id="helpCats"/);
  assert.ok((helpHtml.match(/<details class="faq"/g) || []).length >= 30);
  assert.match(helpHtml, /mailto:support\.grom@gmail\.com/);
});

test('every Help key exists in every language with its own pack', () => {
  const w = boot();
  const HC = w.GROM_HELP_HC;
  for (const l of Object.keys(w.GROM_STR)) {
    const missing = used.filter((k) => !(k in w.GROM_STR[l]));
    assert.deepEqual(missing, [], `${l} misses ${missing.slice(0, 5)}`);
    assert.ok(HC[l], `${l} has no Help pack`);
    for (const k of Object.keys(HC[l])) assert.equal(w.GROM_STR[l][k], HC[l][k], `${l}.${k} not applied`);
  }
});

test('Help text names no partner brand', () => {
  const w = boot();
  const all = JSON.stringify(w.GROM_HELP_HC) + helpHtml;
  for (const b of ['Polymarket', 'Hyperliquid', 'Kalshi', 'Backed', 'xStocks']) assert.ok(!all.includes(b), b);
});

test('Telegram card on Help calls @Grom_DeFi a news channel and sends questions to support', () => {
  const src = read('grom-wallet.js');
  const block = src.slice(src.indexOf('const GW_TG_TR = {'), src.indexOf('function gwTgLang'));
  const TR = vm.runInNewContext(`(${block.slice(block.indexOf('{'), block.lastIndexOf('}') + 1)})`);
  const w = boot();
  for (const l of Object.keys(w.GROM_STR)) {
    assert.ok(TR[l], `${l} has no Telegram card text`);
    assert.match(TR[l].sub + TR[l].b3, /support\.grom@gmail\.com/, `${l} card does not point to support email`);
  }
  assert.ok(!/Direct line|team support/i.test(TR.en.sub + TR.en.b1 + TR.en.b2 + TR.en.b3));
});

test('support email shown to users is support.grom@gmail.com (support@grom.exchange bounces)', () => {
  // 11.12: mail to support@grom.exchange is rejected by the domain's mail server; the owner chose the Gmail address.
  for (const f of ['index.html', 'grom-wallet.js', 'grom-i18n.js', 'grom-i18n-extra.js', 'grom-i18n-more.js']) {
    assert.ok(!read(f).includes('support@grom.exchange'), `${f} still shows support@grom.exchange`);
  }
  const caps = fs.readFileSync(new URL('../src/ai/capabilities.js', import.meta.url), 'utf8');
  assert.ok(!caps.includes('support@grom.exchange'));
  assert.match(caps, /support\.grom@gmail\.com/);
});
