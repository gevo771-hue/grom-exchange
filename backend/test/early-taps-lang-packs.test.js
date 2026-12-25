import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { buildLangPacks, useLangPacks, LANGS } from '../../scripts/lang-packs.mjs';

const pub = new URL('../../frontend/public/', import.meta.url);
const read = (f) => readFileSync(new URL(f, pub), 'utf8');
const html = read('index.html');

test('one dictionary per language: every pack and every switch equals the full set', () => {
  const packs = buildLangPacks(read); /* throws when any language loses a line */
  assert.deepEqual(Object.keys(packs), LANGS);
  const all = ['grom-i18n-extra.js', 'grom-i18n-more.js', 'grom-i18n-referral.js'].reduce((n, f) => n + read(f).length, 0);
  for (const l of LANGS) assert.ok(packs[l].length < all / 3, `${l} is not a single-language file`);
});

test('a line missing from a pack stops the build', () => {
  const src = read('grom-i18n-extra.js');
  let n = 0;
  /* the second read of the sources (the full set) gets a different text than the packs are made from */
  assert.throws(() => buildLangPacks((f) => (f === 'grom-i18n.js' && ++n > 2 ? read(f).replace(/window\.GROM_STR\s*=\s*STR/, 'window.GROM_STR = {}') : f === 'grom-i18n-extra.js' ? src : read(f))));
});

test('the live page loads one language, the source page keeps the full files', () => {
  const map = Object.fromEntries(LANGS.map((l) => [l, `/grom-lang-${l}.js`]));
  const out = useLangPacks(html, map);
  assert.doesNotMatch(out, /src="\/grom-i18n-(extra|more|referral)\.js"/);
  assert.ok(out.indexOf('grom-lang-load') < out.indexOf('/grom-i18n-ui.js'), 'the engine runs after the dictionary');
  assert.ok(out.indexOf('src="/grom-i18n.js"') < out.indexOf('grom-lang-load'));
  const loader = /<script id="grom-lang-load">([\s\S]*?)<\/script>\n/.exec(out)[1];
  const pick = ({ search = '', store = {}, nav = 'en-US', page = '' }) => {
    let wrote = '';
    const w = { addEventListener() {}, location: { search }, navigator: { language: nav }, localStorage: { getItem: (k) => store[k] ?? null }, URLSearchParams,
      document: { write: (s) => { wrote = s; }, addEventListener() {}, documentElement: { getAttribute: () => page } } };
    w.window = w;
    vm.runInNewContext(loader, w);
    return /grom-lang-(\w\w)\.js/.exec(wrote)[1];
  };
  assert.equal(pick({}), 'en');
  assert.equal(pick({ nav: 'uk-UA' }), 'ru');
  assert.equal(pick({ nav: 'ja' }), 'en');
  assert.equal(pick({ nav: 'vi-VN' }), 'vi');
  assert.equal(pick({ store: { grom_lang: 'hi' } }), 'hi');
  assert.equal(pick({ store: { grom_lang: 'xx' }, nav: 'de' }), 'en');
  assert.equal(pick({ search: '?lang=es' }), 'es');
  assert.equal(pick({ page: 'pt-BR' }), 'pt');
});

test('taps before the page code: the menu opens, the wallet tap is kept and runs once', () => {
  const code = /<script id="grom-early-taps">([\s\S]*?)<\/script>/.exec(html)[1];
  const set = new Set(), cls = new Set(), log = [];
  let onClick = null;
  const body = { classList: { contains: (c) => set.has(c), add: (c) => set.add(c), remove: (c) => set.delete(c) } };
  const chip = { id: 'walletChip', tagName: 'BUTTON', isConnected: true, matches: () => false, setAttribute() {}, removeAttribute() {}, click: () => log.push('click'), classList: { add: (c) => cls.add(c), remove: (c) => cls.delete(c) } };
  const w = { document: { body, addEventListener: (t, f) => { onClick = f; }, removeEventListener: () => { onClick = null; } } };
  w.window = w;
  vm.runInNewContext(code, w);
  w.toggleDrawer(); assert.ok(set.has('drawer-open'));
  w.toggleDrawer(); assert.ok(!set.has('drawer-open'));
  w.gwWalletChipClick();
  onClick({ target: { closest: () => chip } });
  assert.ok(cls.has('grom-wait'));
  w.gwWalletChipClick = (e) => log.push('connect:' + (e && e.isTrusted));
  w.gromTapsReady();
  assert.deepEqual(log, ['connect:undefined']);
  assert.ok(!cls.has('grom-wait') && onClick === null);
  assert.match(html, /if \(!window\.gromTapsWaiting\) document\.body\.classList\.remove\('drawer-open'\)/, 'the first page render keeps an early menu open');
  assert.ok(html.indexOf('id="grom-early-taps"') < html.indexOf('onclick="toggleDrawer()"'));
  assert.match(html, /if \(window\.gromTapsReady\) window\.gromTapsReady\(\);\n<\/script>/);
});

test('a token the receive network does not have is said at once', async () => {
  const src = read('grom-wallet.js');
  const fn = /async function gwDsTokenMissingOn[\s\S]*?\n}\n/.exec(src)[0];
  const run = (list, known) => vm.runInNewContext(`${fn}; gwDsTokenMissingOn(4663, 'USDC')`, { setTimeout, gwResolveEvmToken: () => known, gwLifiEnsureChainTokens: async () => list });
  assert.equal(await run([{ symbol: 'USDG' }], null), 4663);
  assert.equal(await run([], null), 0, 'an empty or failed list proves nothing');
  assert.equal(await run([{ symbol: 'USDC' }], { address: '0x1' }), 0);
});

test('splash logo: AVIF first, the WebP stays for browsers without AVIF', () => {
  assert.equal(html.split('<picture><source type="image/avif" srcset="/assets/grom-splash-logo-v2.avif" /><img class="grom-splash-mark" src="/assets/grom-splash-logo-v2.webp"').length, 3);
  const avif = readFileSync(new URL('assets/grom-splash-logo-v2.avif', pub));
  assert.ok(avif.length < 90000 && avif.subarray(4, 12).toString() === 'ftypavif');
  assert.ok(readFileSync(new URL('assets/grom-splash-logo-v2.webp', pub)).length > 200000);
});
