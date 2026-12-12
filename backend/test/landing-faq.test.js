// Landing FAQ block (12.12): #gwLandingFaqHost was always empty, so visitors saw no questions.
// landing-v2.js now renders a short FAQ in every landing language.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = fs.readFileSync(path.join(here, '../../frontend/public/landing-v2.js'), 'utf8');
const css = fs.readFileSync(path.join(here, '../../frontend/public/landing-v2.css'), 'utf8');

function faqData() {
  const start = src.indexOf('var LP_FAQ = {');
  const end = src.indexOf('function renderFaqBlock()');
  assert.ok(start > 0 && end > start, 'LP_FAQ and renderFaqBlock exist');
  const body = src.slice(start + 'var LP_FAQ = '.length, src.lastIndexOf('};', end) + 1);
  return Function('return (' + body + ');')();
}

test('FAQ has 5 questions with answers in every landing language', () => {
  const data = faqData();
  for (const code of ['en', 'ru', 'ua', 'es', 'pt', 'vi', 'id', 'tr', 'zh', 'hi', 'ar']) {
    assert.ok(data[code], `language ${code}`);
    assert.ok(data[code].h.length > 3, `${code} heading`);
    assert.equal(data[code].items.length, 5, `${code} has 5 items`);
    for (const [q, a] of data[code].items) {
      assert.ok(q.length > 5 && a.length > 30, `${code}: ${q}`);
    }
  }
});

test('FAQ text keeps the stock disclosure and names no venue', () => {
  const data = faqData();
  assert.match(data.en.items[4][1], /not shares/);
  const all = JSON.stringify(data);
  assert.doesNotMatch(all, /Polymarket|Hyperliquid|Kalshi|Backed|xStocks/);
});

test('injectFaq renders the block into the landing slot, with styles', () => {
  assert.match(src, /function injectFaq\(\) \{\n    renderFaqBlock\(\);/);
  assert.match(src, /getElementById\('gwLandingFaqHost'\)/);
  assert.match(css, /\.gw-lp-faq-item\.open \.gw-lp-faq-a \{ display: block; \}/);
});
