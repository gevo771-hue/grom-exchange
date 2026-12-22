/* 22.12: three live mini cards right of the phone headline — real data only. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../../frontend/public/landing-v2.js', import.meta.url), 'utf8');
const css = readFileSync(new URL('../../frontend/public/landing-v2.css', import.meta.url), 'utf8');
const fn = js.slice(js.indexOf('  function l3HeroCardItems()'), js.indexOf('  function mountHeroCards()'));
const make = (l3, top) => new Function('_l3', 'l3TopBy', 'L3_STOCKS', 'L3_PERPS', 'L3_CAT_ICON', 'esc', 'l3Dir', 'l3Pct', 'l3Logo', 'l3CoinLogo', fn + ';return l3HeroCardItems();')(
  l3, () => top, ['NVDA', 'AAPL'], ['BTC', 'ETH'], {}, (s) => String(s).replace(/[&<>"]/g, (c) => '&#' + c.charCodeAt(0) + ';'),
  (n) => (n > 0 ? 'is-up' : 'is-dn'), (n) => n + '%', () => '', () => '');

test('no data → no cards, nothing invented', () => {
  assert.deepEqual(make({}, {}), { stk: [], prp: [], prd: [] });
  assert.equal(make({}, { NVDA: { s: 'NVDA', c: null } }).stk.length, 0);
});

test('cards show the numbers of the data and escape titles', () => {
  const r = make({ perps: { rows: { BTC: { coin: 'BTC', chg: 1.2 } } }, predict: { cards: [
    { id: 1, q: 'A — B', isMatch: true, cat: 'sport', outs: [{ n: 'A', p: 40 }, { n: 'B', p: 60 }] },
    { id: 2, q: '<img src=x>', cat: 'crypto', outs: [{ n: 'Да', p: 38 }, { n: 'Нет', p: 62 }] }] } }, { NVDA: { s: 'NVDA', c: -4.4 } });
  assert.match(r.stk[0].sub, /-4\.4%/);
  assert.match(r.stk[0].attr, /data-l3-stock="NVDA"/);
  assert.match(r.prp[0].attr, /data-l3-perp="BTC"/);
  assert.equal(r.prd[0].name, 'B');
  assert.match(r.prd[0].sub, />60%/);
  assert.equal(r.prd.length, 1, 'games first: a cut question says nothing');
  const q = make({ predict: { cards: [{ id: 2, q: '<img src=x>', cat: 'crypto', outs: [{ n: 'Да', p: 38 }, { n: 'Нет', p: 62 }] }] } }, {});
  assert.match(q.prd[0].sub, /Нет 62%/);
  assert.doesNotMatch(q.prd[0].attr, /<img/);
});

test('phones only; still for reduced motion; no requests of its own', () => {
  assert.match(css, /#page-landing \.l3-hc \{ display: none; \}\n@media \(max-width: 960px\)/);
  const m = js.slice(js.indexOf('  function mountHeroCards()'), js.indexOf('  /* Hero right: swipeable cards'));
  assert.match(m, /prefers-reduced-motion/);
  assert.doesNotMatch(m, /fetch\(|l3Json|hlInfo/);
});

test('deploy copies hashed styles and scripts before the pages that ask for them', () => {
  const yml = readFileSync(new URL('../../.github/workflows/deploy.yml', import.meta.url), 'utf8');
  const first = yml.indexOf('docker cp .asset-archive/. grom_frontend:');
  assert.ok(first > yml.indexOf("find frontend/dist -maxdepth 1 -type f"), 'after the new build is in the archive');
  assert.ok(first < yml.indexOf('docker cp frontend/dist/. grom_frontend:'));
});
