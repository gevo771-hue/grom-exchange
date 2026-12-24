/* 25.12 (owner): the first buttons of the landing open a product instead of asking for a wallet. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const read = (f) => readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const js = read('landing-v2.js');
test('hero buttons: stocks and swap, in every language of the landing', () => {
  const at = js.indexOf('var L3TX = {');
  const pairs = [...js.slice(0, at).matchAll(/cta1: "([^"]+)", cta2: "([^"]+)",/g)];
  assert.equal(pairs.length, 11);
  assert.equal(new Set(pairs.map((m) => m[1])).size, 11);
  assert.equal((js.slice(at).match(/^ {6}trust_m: \["10\+/gm) || []).length, 11);
  assert.match(js, /go\('xstocks'\); \/\* owner 25\.12/);
  assert.match(js, /connect: 'lp_final_cta1'/);
  const html = read('index.html');
  assert.match(html, /class="lp-btn-primary" onclick="show\('xstocks'\)" data-i18n="lp_hero_cta1"/);
});

test('hero buttons keep the old shape and have no blue fill; motion can be switched off', () => {
  const html = read('index.html');
  const at = html.indexOf('/* Landing, the two main buttons (owner 25.12)');
  const css = html.slice(at, html.indexOf('/* Phone home: install buttons', at));
  assert.ok(at > 0 && css.length > 500);
  assert.ok(!/border-radius|font-size|padding:|#5cd2f3/.test(css));
  assert.match(css, /prefers-reduced-motion: reduce/);
});
