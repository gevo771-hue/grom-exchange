import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { HISTORY_DEALS_ONLY_SQL, buildHistoryItems } from '../src/wallet/routes.js';

/* Owner 19.12: typing an amount to check the rate put «Swap · USDC → LUNA · error» rows in History.
 * Those rows are failure reports (/api/activity/issue). History must show only deals the wallet sent. */

test('both history endpoints use the deals-only filter', () => {
  const routes = readFileSync(new URL('../src/wallet/routes.js', import.meta.url), 'utf8');
  const uses = routes.match(/AND \$\{HISTORY_DEALS_ONLY\}/g) || [];
  assert.equal(uses.length, 2, 'both /history and /history/onchain show deals only');
  assert.match(HISTORY_DEALS_ONLY_SQL, /\? 'reported_at'/, 'failure reports are left out');
});

test('failure reports always carry reported_at (the History filter relies on it)', () => {
  const src = readFileSync(new URL('../src/activity/routes.js', import.meta.url), 'utf8');
  const issue = src.slice(src.indexOf("r.post('/issue'"));
  assert.match(issue, /reported_at: new Date\(\)\.toISOString\(\)/);
  assert.match(issue, /status: 'error'/);
});

const pgUrl = process.env.DATABASE_URL || process.env.GROM_DB_URL;
test('on a real database: History keeps sent deals and drops quote errors', { skip: !pgUrl && !process.env.GROM_REQUIRE_PG }, async (t) => {
  const { query } = await import('../src/db/pool.js');
  const wallet = '0x19c12a0b0c0d0e0f101112131415161718191a1b';
  await query(`DELETE FROM user_activity WHERE wallet_address = $1`, [wallet]);
  t.after(() => query(`DELETE FROM user_activity WHERE wallet_address = $1`, [wallet]));
  const rows = [
    // kept: sent swaps
    { key: 'sent', product: 'swap', action: 'swap', status: 'source_confirmed', tx: '0x' + 'a'.repeat(64), d: { from: 'USDC', to: 'ETH' } },
    { key: 'failed_onchain', product: 'swap', action: 'swap', status: 'failed', tx: '0x' + 'b'.repeat(64), d: { from: 'USDC', to: 'ARB' } },
    { key: 'tron_no_hash', product: 'swap', action: 'swap', status: 'submitted', tx: null, d: { from: 'USDT', to: 'TRX' } },
    { key: 'hl_fill', product: 'futures', action: 'long', status: 'filled', tx: 'hl:123', d: { from: 'BTC', to: 'USDC' } },
    // dropped: failure reports and quotes with no transaction
    { key: 'quote_no_route', product: 'swap', action: 'quote_no_route', status: 'error', tx: null, d: { from: 'USDC', to: 'LUNA', reported_at: '2026-12-19T13:46:00Z' } },
    { key: 'quote_not_ready', product: 'swap', action: 'quote_not_ready', status: 'error', tx: null, d: { fromSym: 'BTC', toSym: 'USDC', reported_at: '2026-12-11T20:06:00Z' } },
    { key: 'tx_rejected', product: 'swap', action: 'tx_rejected', status: 'error', tx: null, d: { from: 'ETH', to: 'USDT', reported_at: '2026-11-06T08:49:00Z' } },
    { key: 'swap_failed_report', product: 'swap', action: 'swap_failed', status: 'error', tx: null, d: { from: 'ETH', to: 'USDT', reported_at: '2026-11-06T08:49:00Z' } },
    { key: 'error_no_hash', product: 'swap', action: 'swap', status: 'error', tx: null, d: { from: 'USDC', to: 'AAOIX' } },
  ];
  let i = 0;
  for (const r of rows) {
    await query(
      `INSERT INTO user_activity (wallet_address, product, action, status, tx_hash, detail, created_at)
       VALUES ($1, $2, $3, $4, $5, $6::jsonb, now() - ($7 || ' minutes')::interval)`,
      [wallet, r.product, r.action, r.status, r.tx, JSON.stringify({ ...r.d, key: r.key }), String(i++)]
    );
  }
  const { rows: got } = await query(
    `SELECT product, action, detail, tx_hash, amount, asset, status, created_at, wallet_address
       FROM user_activity
      WHERE wallet_address = $1 AND product IN ('swap', 'spot', 'futures') AND ${HISTORY_DEALS_ONLY_SQL}
      ORDER BY created_at DESC`,
    [wallet]
  );
  assert.deepEqual(got.map((r) => r.detail.key).sort(), ['failed_onchain', 'hl_fill', 'sent', 'tron_no_hash']);
  const items = buildHistoryItems({ swapActivity: got });
  assert.equal(items.some((it) => /LUNA|AAOIX/.test(it.assetLabel)), false);
  assert.equal(items.find((it) => /ARB/.test(it.assetLabel)).statusTone, 'loss', 'a sent swap that failed still shows, as failed');
});
