import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { existsSync, readFileSync, statSync } from 'node:fs';

/* 29.12, owner's recording: Trade opened with letters, the logos came a second later. */
const pub = new URL('../../frontend/public/', import.meta.url);
const read = (f) => readFileSync(new URL(f, pub), 'utf8');
const SRC = read('grom-perps-discover.js');
const SET = vm.runInNewContext('(' + /var MK_SET = (\{.*?\});/.exec(SRC)[1] + ')');
const words = (s) => s.split(' ').filter(Boolean);
const tick = async () => { for (let i = 0; i < 40; i++) await new Promise((r) => setImmediate(r)); };

function harness(good) {
  const made = [], ls = {};
  class FakeImage {
    set src(v) { this._src = v; made.push(v); Promise.resolve().then(() => (good(v) ? this.onload && this.onload() : this.onerror && this.onerror())); }
    get src() { return this._src; }
  }
  const win = { addEventListener() {}, GROM_TF_ICON: { NATGAS: { svg: '<svg></svg>', bg: '#000', fg: '#fff' } } };
  const ctx = vm.createContext({
    window: win, document: { querySelectorAll: () => [], getElementById: () => null, addEventListener() {}, body: { classList: { add() {}, remove() {} } } },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    Image: FakeImage, setTimeout: (fn, ms) => { if (ms === 800) fn(); return 0; }, clearTimeout() {},
    Promise, Date, Math, JSON, Object, String, Number, Array, encodeURIComponent,
  });
  win.window = win;
  vm.runInContext('var window = this.window;' + SRC, ctx);
  return { d: win.gromPerpsDiscover, made, ls };
}

test('every market of the list has its own light file, without scripts inside', () => {
  let n = 0;
  for (const [kind, pre, ext] of [['svg', '', '.svg'], ['webp', '', '.webp'], ['p', 'p-', '.webp']]) {
    for (const c of words(SET[kind])) {
      const u = new URL('assets/markets/c/' + pre + c.replace(':', '_') + ext, pub);
      assert.ok(existsSync(u), c);
      assert.ok(statSync(u).size < 25 * 1024, c + ' is too heavy');
      if (ext === '.svg') assert.doesNotMatch(readFileSync(u, 'utf8'), /<script|<foreignObject|\son\w+=/i, c);
      n++;
    }
  }
  assert.ok(n > 300, String(n));
});

test('the badge draws our file at once and asks nobody else', async () => {
  const h = harness((u) => u.startsWith('/assets/'));
  assert.match(h.d.logo('BTC', 'BTC'), /<img src="\/assets\/markets\/c\/BTC\.svg\?v=/);
  await tick();
  assert.match(h.d.logo('BTC', 'BTC'), /class="gpd-logo ok"/);
  assert.deepEqual([...new Set(h.made.map((u) => u.split('?')[0]))], ['/assets/markets/c/BTC.svg']);
  assert.equal(h.ls.grom_logo_res_v1 ? JSON.parse(h.ls.grom_logo_res_v1).BTC : undefined, undefined, 'our files are not remembered, the list is in the code');
});

test('our file is missing: the exchange picture is used, no endless retries', async () => {
  const h = harness((u) => u === 'https://app.hyperliquid.xyz/coins/BTC.svg');
  h.d.logo('BTC', 'BTC');
  await tick();
  assert.match(h.d.logo('BTC', 'BTC'), /class="gpd-logo ok"[^>]*><i>BT<\/i><img src="https:\/\/app\.hyperliquid\.xyz\/coins\/BTC\.svg"/);
  assert.ok(h.made.length < 6, String(h.made.length));
});

test('letters are for markets with no picture at all', async () => {
  const h = harness(() => false);
  assert.doesNotMatch(h.d.logo('NOPIC', 'NOPIC'), /miss/);
  await tick();
  assert.match(h.d.logo('NOPIC', 'NOPIC'), /class="gpd-logo miss"/);
  assert.match(read('grom-perps-discover.css'), /\.gpd-logo:not\(\.ok\):not\(\.miss\):not\(\.gpd-tf\) > i \{ visibility: hidden; \}/);
});

test('a company without an exchange picture asks our stock logo route first', async () => {
  assert.ok(words(SET.own).includes('PARA:ANTH'));
  const h = harness((u) => u.startsWith('/api/market/stocks/logo/'));
  h.d.logo('para:ANTH', 'ANTH');
  await tick();
  assert.equal(h.made[0], '/api/market/stocks/logo/ANTH.png');
});

test('network icons are our files everywhere', () => {
  for (const f of ['grom-home-hero.js', 'grom-packs.js', 'grom-stocks.js', 'grom-swap-networks.js', 'grom-wallet.js', 'landing-v2.js']) {
    assert.doesNotMatch(read(f), /raw\.githubusercontent\.com\/lifinance/, f);
  }
  const nets = ['ethereum', 'bsc', 'arbitrum', 'polygon', 'base', 'optimism', 'avalanche', 'linea', 'solana', 'bitcoin', 'tron',
    ...[...read('grom-swap-networks.js').matchAll(/assets\/chains\/n\/([a-z]+)\.svg/g)].map((m) => m[1])];
  for (const k of nets) assert.match(read('assets/chains/n/' + k + '.svg'), /<svg/, k);
});

test('the swap opens with the logos of its pair', () => {
  const w = read('grom-wallet.js');
  for (const s of ['ETH', 'USDC', 'USDT', 'BTC']) assert.match(w, new RegExp(`\\n  ${s}: "data:image/svg\\+xml,%3Csvg`));
  assert.match(w, /id="gwDsFromBtn">\s*<span class="ico-wrap"><span class="ico">\$\{gwCoreIcoHtml\(mode === 'onchain' \? 'ETH' : 'USDT'\)\}/);
  assert.match(w, /id="gwDsToBtn">\s*<span class="ico-wrap"><span class="ico">\$\{gwCoreIcoHtml\(mode === 'onchain' \? 'USDC' : 'BTC'\)\}/);
});

test('the other sections are prepared in the background, not on the landing and not when traffic is saved', () => {
  const html = read('index.html');
  const b = html.slice(html.indexOf('29.12: Trade opens with its logos.'));
  assert.match(b, /if \(c\.saveData \|\| \/2g\/\.test\(c\.effectiveType \|\| ''\)\) return;\s*if \(route === 'landing'/);
  const ids = /earn: \[([^\]]+)\]/.exec(b)[1].match(/[0-9a-f]{12}/g);
  assert.equal(ids.length, 6);
  for (const id of ids) assert.ok(existsSync(new URL('assets/earn/' + id + '.png', pub)), id);
});

test('the small charts are asked for in the background and kept for the next start', () => {
  assert.match(SRC, /rows = o\.feat\.concat\(o\.up, o\.dn, o\.active\);\s*loadSparks\(rows\);/);
  assert.match(SRC, /Date\.now\(\) - kept\.at < 1800000/);
  assert.match(SRC, /state\.spark\[c\] = \{ at: 0, pts: a \}/, 'a kept line is always refreshed');
  assert.match(SRC, /pts: ok \? pts : \(old && old\.pts\) \|\| \[\]/, 'an empty answer does not wipe the line');
  assert.match(SRC, /<svg class="gpd-spark" data-spark="/, 'a drawn line can be replaced by the fresh one');
});

test('the six private companies listed on 28.12: logo, name, Pre-IPO tab', () => {
  const names = { REVOLUT: 'Revolut', COGNITION: 'Cognition', PERP: 'Perplexity', SSI: 'Safe Superintelligence', THINK: 'Thinking Machines', CRUSOE: 'Crusoe' };
  const h = harness((u) => u.startsWith('/assets/'));
  const html = read('index.html');
  for (const [k, n] of Object.entries(names)) {
    const f = new RegExp(`'XYZ:${k}': MK_ICO \\+ '([a-z]+\\.webp)'`).exec(SRC)[1];
    assert.ok(statSync(new URL('assets/markets/' + f, pub)).size > 500, f);
    assert.match(h.d.logo('xyz:' + k, k), new RegExp('<img src="/assets/markets/' + f + '"'));
    assert.ok(SRC.includes(`${k}: '${n}'`), n);
    for (const src of [/var PREIPO = \{([^}]+)\}/.exec(SRC)[1], /var GROM_PREIPO_BASES = \{([^}]+)\}/.exec(html)[1]]) assert.match(src, new RegExp(`\\b${k}: 1`));
  }
});
