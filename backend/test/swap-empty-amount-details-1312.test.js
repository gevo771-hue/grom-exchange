// 13.12: owner screenshot — amount field empty («Введите сумму»), yet «Детали обмена» still showed
// «Минимум получите 42 894 585 OPENAI» and «Расходы ≈ $29.41» from the previous quote.
// Clearing the amount must put the route block back to the idle hint, with no details or sources.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');

test('empty amount resets the whole route block, not only the rate line', () => {
  const fn = W.slice(W.indexOf('async function gwDsRefreshRate('));
  const i = fn.indexOf('if (amt <= 0) {');
  assert.ok(i > 0);
  const branch = fn.slice(i, fn.indexOf('return;', i));
  assert.match(branch, /routeEl\.innerHTML = `<span class="k full" id="gwDsRateLine">\$\{t\.est\}<\/span>`/);
  assert.doesNotMatch(branch, /gw-ux-details|agg-cmp/);
});

test('idle route block draws no slippage details (they need a shown route)', () => {
  const i = W.indexOf('function gwDsSlipEnsureInRoute(');
  const src = W.slice(i, W.indexOf('\n}\n', i));
  assert.match(src, /if \(!routeEl\.querySelector\('\.v'\) \|\| !routeEl\.querySelector\('#gwDsRateLine'\)\) return;/);
});
