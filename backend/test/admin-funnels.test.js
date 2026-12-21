import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { adminFunnels, FUNNEL_PRODUCTS, FUNNEL_STEP_KEYS, DROP_LABELS, UNKNOWN_SOURCE } from '../src/admin/funnels.js';
import { classifySource } from '../src/admin/analytics.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('funnels answer every product with empty numbers when every query fails', async () => {
  const failing = async () => { throw new Error('db down'); };
  const d = await adminFunnels(failing, { from: '2026-12-10', to: '2026-12-16', tz: 'Europe/Kyiv' });
  assert.deepEqual(d.products.map((p) => p.key), ['swap', 'stocks', 'predict', 'futures', 'earn', 'gacha', 'fiat']);
  for (const p of d.products) {
    assert.equal(p.steps[0].key, 'open');
    assert.ok(p.steps.every((s) => s.visitors === 0));
    assert.equal(p.server.deals, 0);
    assert.deepEqual(p.sources, []);
  }
  assert.equal(d.since, null);
});

/* Answers by what each query selects, the way analytics tests mock the database. */
function fakeDb(rows) {
  return async (sql) => {
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/AT TIME ZONE \$3 END AS lo/.test(sql)) return { rows: [{ lo: null, hi: null }] };
    if (/to_regclass/.test(sql)) return { rows: [{ own: true, net: false }] };
    if (/SELECT product, r, w, COUNT/.test(sql)) return { rows: rows.reach };
    if (/SELECT product, step, COUNT/.test(sql)) return { rows: rows.steps };
    if (/entry AS \(/.test(sql)) return { rows: rows.sources };
    if (/FROM user_activity/.test(sql)) return { rows: rows.server };
    if (/MIN\(created_at\) AS since/.test(sql)) return { rows: [{ since: '2026-12-16T15:00:00Z' }] };
    return { rows: [] };
  };
}

test('steps count everyone who got at least that far; the wallet step counts connections and trade presses', async () => {
  // Swap order (16.12): open 0 → amount 1 → quote 2 → wallet → click 4 → done 5.
  const d = await adminFunnels(fakeDb({
    reach: [
      { product: 'swap', r: 0, w: false, n: 10 }, // opened only
      { product: 'swap', r: 0, w: true, n: 4 }, // connected, nothing else: not past «Получили котировку»
      { product: 'swap', r: 1, w: true, n: 3 }, // typed an amount
      { product: 'swap', r: 1, w: false, n: 2 }, // typed an amount, no wallet
      { product: 'swap', r: 2, w: true, n: 2 }, // got a quote, then connected
      { product: 'swap', r: 2, w: false, n: 1 }, // got a quote, never connected
      { product: 'swap', r: 5, w: false, n: 1 }, // sent a swap (wallet implied by the press)
      { product: 'swap', r: null, w: false, n: 2 }, // only a reason event
    ],
    steps: [{ product: 'swap', step: 'quote_fail', n: 2 }, { product: 'futures', step: 'deposit', n: 0 }],
    sources: [
      { product: 'swap', known: true, ref_host: 't.co', utm_source: null, opened: 5, clicked: 1, done: 1 },
      { product: 'swap', known: true, ref_host: 'x.com', utm_source: null, opened: 2, clicked: 0, done: 0 },
      { product: 'swap', known: false, ref_host: null, utm_source: null, opened: 1, clicked: 0, done: 0 },
    ],
    server: [
      { product: 'swap', kind: 'ok', n: 1, wallets: 1, usd: 12.5 },
      { product: 'swap', kind: 'cancelled', n: 2, wallets: 1, usd: 0 },
      { product: 'swap', kind: 'err:quote_fail', n: 3, wallets: 2, usd: 0 },
      { product: 'futures', kind: 'err:hl_order', n: 1, wallets: 1, usd: 0 },
      { product: 'spot', kind: 'ok', n: 2, wallets: 1, usd: 0 },
    ],
  }), { tz: 'Europe/Kiev' });
  const swap = d.products.find((p) => p.key === 'swap');
  assert.deepEqual(swap.steps.map((s) => [s.key, s.visitors]), [
    ['open', 25], ['amount', 9], ['quote', 4], ['wallet', 3], ['click', 1], ['done', 1],
  ]);
  assert.equal(swap.drops.find((x) => x.key === 'quote_fail').visitors, 2);
  assert.deepEqual(swap.sources[0], { source: 'X (Twitter)', opened: 7, clicked: 1, done: 1 });
  assert.equal(swap.sources.at(-1).source, UNKNOWN_SOURCE);
  assert.equal(swap.server.deals, 1);
  assert.equal(swap.server.cancelled, 2);
  assert.deepEqual(swap.server.causes, [{ cause: 'quote_fail', label: 'Не получили котировку', count: 3 }]);
  // Spot orders and futures errors land in one product; an unused side step (deposit 0) is hidden.
  const fut = d.products.find((p) => p.key === 'futures');
  assert.equal(fut.server.deals, 2);
  assert.equal(fut.server.errors, 1);
  assert.equal(fut.drops.some((x) => x.key === 'deposit'), false);
  assert.ok(d.since);
});

test('the swap funnel asks for amount and quote before the wallet', () => {
  const swap = FUNNEL_PRODUCTS.find((p) => p.key === 'swap');
  assert.deepEqual(swap.steps.map(([k]) => k), ['open', 'amount', 'quote', 'wallet', 'click', 'done']);
});

test('a wallet step after other steps never shows more people than the step above it', async () => {
  const d = await adminFunnels(fakeDb({
    reach: [
      { product: 'predict', r: 0, w: true, n: 6 }, // connected on the page, picked nothing
      { product: 'predict', r: 1, w: true, n: 2 }, // picked an outcome, connected
      { product: 'predict', r: 1, w: false, n: 3 },
    ],
    steps: [], sources: [], server: [],
  }), { tz: 'UTC' });
  for (const p of d.products) {
    p.steps.forEach((s, i) => { if (i > 0) assert.ok(s.visitors <= p.steps[i - 1].visitors, `${p.key} ${s.key}`); });
  }
  const pr = d.products.find((p) => p.key === 'predict');
  assert.deepEqual(pr.steps.slice(0, 3).map((s) => s.visitors), [11, 5, 2]);
});

test('every step the page can send has a place in the funnels', () => {
  const main = new Set(FUNNEL_PRODUCTS.flatMap((p) => p.steps.map(([k]) => k)));
  for (const k of FUNNEL_STEP_KEYS) assert.ok(main.has(k) || DROP_LABELS[k], `step ${k} has no label`);
  const page = read('../../frontend/public/index.html');
  const sent = page.match(/var GROM_FUNNEL_STEPS = \[([^\]]+)\]/);
  assert.ok(sent, 'index.html lists the steps it may send');
  assert.deepEqual(sent[1].split(',').map((s) => s.trim().replace(/'/g, '')), FUNNEL_STEP_KEYS);
});

test('funnel labels shown to people never name the providers behind the products', () => {
  const text = JSON.stringify([FUNNEL_PRODUCTS.map((p) => [p.label, p.steps.map(([, l]) => l)]), DROP_LABELS]);
  assert.doesNotMatch(text, /Polymarket|Hyperliquid|Kalshi|Backed|xStocks/i);
});

test('Product Hunt visits are named as such', () => {
  assert.equal(classifySource('producthunt.com', null), 'Product Hunt');
  assert.equal(classifySource('www.producthunt.com', null), 'Product Hunt');
  assert.equal(classifySource(null, 'producthunt'), 'Product Hunt');
});

test('server health checks are not counted as deals or deal errors (health_jupiter, 18.12)', async () => {
  const seen = [];
  const db = async (sql, params) => { if (/FROM user_activity/.test(sql)) seen.push(sql); return fakeDb({ reach: [], steps: [], sources: [], server: [] })(sql, params); };
  await adminFunnels(db, { tz: 'Europe/Kyiv' });
  assert.ok(seen.length > 0);
  for (const sql of seen) assert.match(sql, /detail->>'source', ''\) <> 'health_pulse'/);
});
