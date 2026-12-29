/* 22.12: phone bottom menu (owner) and the NEW strip staying on top of the swap page. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (p) => readFileSync(new URL('../../frontend/public/' + p, import.meta.url), 'utf8');

test('bottom menu: owner\'s five buttons in order, every page exists, labels translated', () => {
  const html = read('index.html');
  const nav = html.slice(html.indexOf('<nav id="gromBnav"'), html.indexOf('</nav>', html.indexOf('<nav id="gromBnav"')));
  assert.deepEqual([...nav.matchAll(/data-page="(\w+)"/g)].map((m) => m[1]), ['dashboard', 'futures', 'xstocks', 'predict']);
  assert.match(nav, /data-bnav-more/);
  for (const [, id] of nav.matchAll(/href="#([\w-]+)"/g)) assert.ok(html.includes(`<symbol id="${id}"`), id);
  const extra = read('grom-i18n-extra.js');
  for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) for (const k of ['bnav_swap', 'bnav_more']) assert.ok(extra.includes(`EXTRA.${l}.${k} = `), `${l} ${k}`);
  assert.equal(read('grom-i18n-more.js').split('"bnav_more"').length - 1, 3);
});

test('bottom menu: phones only, under dialogs, gives way to the buy/sell bars', () => {
  const css = read('grom-explore.css');
  const at = css.indexOf('.gbn{display:none}');
  assert.ok(at > 0);
  const phone = css.slice(at);
  assert.match(phone, /^\.gbn\{display:none\}\n@media\(max-width:900px\)/);
  assert.match(phone, /z-index:150;/);
  assert.match(phone, /data-grom-route="futures"\]:not\(\.gpd-boot\) body:not\(\.gpd-discover-on\) \.gbn/);
  assert.match(phone, /\.gs-root\.gs-detail\) \.gbn/);
});

test('NEW strip is anchored to the first block of the page', () => {
  assert.match(read('grom-home-hero.js'), /querySelector\(':scope > #gwMpSlot, :scope > \.gw-ds-wrap, :scope > \.dash-banners-wrap'\)/);
});

test('stock page on phones: price on the token level, star and share on the breadcrumb line', () => {
  const css = read('grom-stocks.css');
  const at = css.indexOf("the price stands on the token's level");
  assert.ok(at > css.indexOf('#page-xstocks .gs-dpx{order:3'), 'must come after the older phone rules');
  assert.match(css.slice(at), /\.gs-dpx \.gs-px\{grid-column:3;grid-row:1;/);
  assert.match(css.slice(at), /\.gs-dacts\{position:absolute;/);
});

test('bottom menu: one sliding light, under the lit button, still for reduced motion', () => {
  const html = read('index.html');
  assert.equal(html.split('class="gbn-spot"').length - 1, 1);
  assert.match(html, /setProperty\('--gbn-x', \(b\.offsetLeft \+ b\.offsetWidth \/ 2\) \+ 'px'\)/);
  const css = read('grom-explore.css');
  assert.match(css, /\.gbn-spot\{[^}]*pointer-events:none/);
  assert.match(css, /prefers-reduced-motion:reduce\)\{\.gbn,\.gbn-spot,/);
});
