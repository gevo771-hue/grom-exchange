import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PM_POSITIONS_URL, normalizeV2Positions } from '../src/market/pm-positions.js';

/* A v2 row as data-api.polymarket.com/v2/positions answered on 11.12 (values shortened). */
const V2 = {
  data: [{
    proxy_wallet: '0x' + '1'.repeat(40), token_id: '2967741344', condition_id: '0x8782', current_size: 10.0, avg_price: 0.42,
    total_cost_usdc: 4.2, current_price: 1.0, current_value: 10.0, total_pnl: 5.8, percent_pnl: 138.1, realized_pnl: 0,
    status: 'REDEEMABLE', redeemable: true, mergeable: false, negative_risk: true, title: 'Will Mark Carney be the next PM?',
    slug: 'will-mark-carney', icon: 'https://example.test/i.png', event_slug: 'next-prime-minister', outcome: 'Yes', outcome_index: 0,
    opposite_outcome: 'No', end_date: '2025-10-20',
  }],
  pagination: { limit: 100, offset: 0, has_more: false, next_cursor: null },
};

test('prediction positions: v2 rows keep the fields the page reads', () => {
  const [p] = normalizeV2Positions(V2);
  assert.equal(p.title, 'Will Mark Carney be the next PM?');
  assert.equal(p.outcome, 'Yes');
  assert.equal(p.size, 10);
  assert.equal(p.currentValue, 10);
  assert.equal(p.initialValue, 4.2);
  assert.equal(p.cashPnl, 5.8);
  assert.equal(p.asset, '2967741344');
  assert.equal(p.redeemable, true);
});

test('prediction positions: empty list, bare array, and a bad payload', () => {
  assert.deepEqual(normalizeV2Positions({ data: [], pagination: {} }), []);
  assert.equal(normalizeV2Positions([V2.data[0]]).length, 1);
  assert.throws(() => normalizeV2Positions({ error: 'Data API v1 has been retired' }), /invalid_positions_payload/);
  assert.equal(normalizeV2Positions({ data: [null, 'x'] }).length, 0);
});

test('prediction positions: the proxy asks v2 and never answers 502 (the CDN hides a 502 body)', () => {
  assert.equal(PM_POSITIONS_URL, 'https://data-api.polymarket.com/v2/positions');
  const src = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
  const start = src.indexOf("r.get('/pm-data/positions'");
  const block = src.slice(start, src.indexOf('});', src.indexOf('catch (e)', start)) + 3);
  assert.ok(block.includes('PM_POSITIONS_URL'));
  assert.ok(block.includes('normalizeV2Positions'));
  assert.ok(!block.includes('status(502)'));
  assert.ok(!src.includes("'https://data-api.polymarket.com/positions'"));
});
