import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (f) => readFileSync(new URL('../../frontend/public/' + f, import.meta.url), 'utf8');
const js = read('grom-stocks.js');
const html = read('index.html');

test('quick buy: texts exist in all 10 languages', () => {
  const block = js.slice(js.indexOf('/* 25.12: quick buy. */'));
  const add = JSON.parse(block.match(/var add = (\{.*\});/)[1]);
  assert.deepEqual(Object.keys(add).sort(), ['ar', 'en', 'es', 'hi', 'id', 'pt', 'ru', 'tr', 'vi', 'zh']);
  for (const l of Object.keys(add)) assert.ok(add[l].q_h && add[l].q_amt, l);
});

test('quick buy: dollars are turned into units of the pay token', () => {
  const src = js.match(/function quickAmt\(tok\) \{[\s\S]*?\n {2}\}/)[0];
  const run = (usd, tok, h) => new Function('S', 'holdingOf', 'STABLE_RE', 'tok', src + '; return quickAmt(tok);')(
    { tr: { quickUsd: usd } }, () => h, /^USD[CT]$/, tok);
  assert.equal(run(25, { sym: 'USDC' }, null), '25');
  assert.equal(run(10, { sym: 'ETH' }, { priceUsd: 2000 }), '0.005');
  assert.equal(run(10, { sym: 'ETH' }, null), '', 'price unknown: nothing is filled in');
  assert.equal(run(0, { sym: 'USDC' }, null), '');
});

test('quick buy: a typed amount or a chosen share of the balance ends the quick amount', () => {
  assert.match(js, /tr\.amt = val; tr\.maxed = false; tr\.quickUsd = 0;/);
  assert.match(js, /tr\.fitted = ''; tr\.quickUsd = 0;/);
});

test('wallet button is a rounded rectangle, not a pill', () => {
  const css = html.match(/\n {2}\.wallet-chip \{[\s\S]*?\}/)[0];
  assert.match(css, /border-radius: 9px/);
});

test('the list has no «Found: N» line and no network filter (owner 25.12)', () => {
  assert.doesNotMatch(js, /gsCnt|t\('found'|gsNetSel|S\.net\b|n_all/);
});
