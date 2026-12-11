import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../../frontend/public/grom-i18n-extra.js', import.meta.url), 'utf8');

test('a failed positions request is not shown as "no open positions"', () => {
  assert.match(html, /renderPredictPosLive\(\)\.catch\(function \(\) \{ renderPredictPosErrorLive\(\); \}\);/);
  assert.doesNotMatch(html, /renderPredictPosLive\(\)\.catch\(function \(\) \{ renderPredictPosEmptyLive\(\); \}\);/);
  const fn = html.slice(html.indexOf('function renderPredictPosErrorLive()'), html.indexOf('async function renderPredictPosLive()'));
  assert.match(fn, /if \(list\.querySelector\('\.gxp-row'\)\) return;/, 'keeps a list already shown');
  assert.match(fn, /tx\('px_pos_unavailable'/);
});

test('error text exists in Russian and English', () => {
  assert.match(i18n, /px_pos_unavailable: 'Не удалось загрузить позиции\. Попробуй через минуту\.'/);
  assert.match(i18n, /px_pos_unavailable: "Couldn't load your positions right now\. Try again in a minute\."/);
});

test('History leaves out diagnostic probe rows on both history endpoints', () => {
  const routes = readFileSync(new URL('../src/wallet/routes.js', import.meta.url), 'utf8');
  assert.match(routes, /const HISTORY_NOT_DIAG = "coalesce\(action,''\) NOT IN \('probe', 'probe-canary', 'swap_simbolico_poc'\)";/);
  const uses = routes.match(/AND \$\{HISTORY_NOT_DIAG\}/g) || [];
  assert.equal(uses.length, 2, 'both /history and /history/onchain filter probes');
});
