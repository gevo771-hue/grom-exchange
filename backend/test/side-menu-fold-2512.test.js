import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const html = read('index.html');
const js = read('grom-side-menu.js');
const css = read('grom-side-menu.css');

test('the saved choice is applied before the menu is drawn', () => {
  const early = html.indexOf("localStorage.getItem('grom_menu') === 'icons'");
  assert.ok(early > 0 && early < html.indexOf('<aside class="sidebar gsm">'));
});
test('the button is in the menu and has texts in 10 languages', () => {
  assert.match(html, /<button type="button" class="gsm-t" aria-label="[^"]+" aria-expanded="true">/);
  const fold = new Function('return ' + js.match(/var FOLD = (\{[\s\S]*?\n {2}\});/)[1])();
  assert.deepEqual(Object.keys(fold).sort(), ['ar', 'en', 'es', 'hi', 'id', 'pt', 'ru', 'tr', 'vi', 'zh']);
  for (const l of Object.keys(fold)) assert.equal(fold[l].filter(Boolean).length, 2, l);
});
test('folding is for a computer only: the phone drawer keeps its names', () => {
  const at = css.indexOf('html.gsm-mini');
  assert.ok(css.lastIndexOf('@media (min-width: 901px)', at) > css.indexOf('/* Icons only'));
  assert.doesNotMatch(css.slice(css.indexOf('@media (max-width: 900px)')), /gsm-mini/);
});
test('folded: the capped sections take the freed width', () => {
  const rule = css.match(/([^}]*)\{ max-width: 1440px !important; \}/)[1];
  for (const p of ['#page-referral', '#page-futures .gpd-root', '#page-predict .gwx-wrap', '#gpRoot']) assert.ok(rule.includes('html.gsm-mini') && rule.includes(p), p);
});
