/**
 * Swap 06.12: DRV → USDC on Optimism failed 5 times with «Swap would revert on-chain». Paraswap quoted a pool that
 * paid more than the coin was worth, and the only backups were LiFi (no route) and Paraswap again, while KyberSwap
 * had a real route. These tests run the backup helpers from grom-wallet.js.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(__dirname, '../../frontend/public/grom-wallet.js'), 'utf8');
const i18n = readFileSync(join(__dirname, '../../frontend/public/grom-i18n-extra.js'), 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `block ${a}`);
  return src.slice(i, j);
};
const helpers = between('const GW_AGG_REVERT_SKIP_MS', 'async function gwMetaAggQuoteAll(');

function ctx() {
  const c = { window: {}, Date, BigInt, Number, String };
  vm.createContext(c);
  vm.runInContext(helpers + '\nthis.h = { gwAggFamily, gwRevertBackupOrder, gwRevertBackupDrop, gwAggRevertRemember, gwAggRevertSkipped };', c);
  return c.h;
}

test('aggregator family ignores the route label', () => {
  const h = ctx();
  assert.equal(h.gwAggFamily('LiFi · Bridge'), 'lifi');
  assert.equal(h.gwAggFamily('KyberSwap'), 'kyberswap');
  assert.equal(h.gwAggFamily('CoWSwap (MEV-safe)'), 'cowswap');
});

test('backups drop the failed aggregator and put the best payout first', () => {
  const h = ctx();
  const list = [
    null,
    { aggregator: 'Paraswap', toAmount: 619580000n },
    { aggregator: 'LiFi', toAmount: 0n },
    { aggregator: 'Odos', toAmount: '372000000' },
    { aggregator: 'KyberSwap', toAmount: 373520000n },
  ];
  const out = h.gwRevertBackupOrder(list, 'Paraswap');
  assert.deepEqual(out.map((q) => q.aggregator), ['KyberSwap', 'Odos']);
});

test('drop is the share the backup pays below the shown quote', () => {
  const h = ctx();
  assert.equal(h.gwRevertBackupDrop(1000n, 1000n), 0);
  assert.equal(h.gwRevertBackupDrop(1000n, 1200n), 0);
  assert.equal(h.gwRevertBackupDrop(1000n, 997n), 0.003);
  assert.ok(h.gwRevertBackupDrop(619580000n, 373520000n) > 0.39);
});

test('a reverted aggregator is skipped for that pair only, for 10 minutes', () => {
  const h = ctx();
  h.gwAggRevertRemember(10, 'drv', 'USDC', 'Paraswap');
  assert.equal(h.gwAggRevertSkipped(10, 'DRV', 'usdc', 'Paraswap'), true);
  assert.equal(h.gwAggRevertSkipped(10, 'DRV', 'USDC', 'KyberSwap'), false);
  assert.equal(h.gwAggRevertSkipped(8453, 'DRV', 'USDC', 'Paraswap'), false);
});

test('the revert path tries KyberSwap and Odos and never signs a much lower backup', () => {
  const block = between('const failedAgg = execQuote.aggregator;', "throw new Error('Swap would revert on-chain");
  assert.match(block, /pickSameChainBackup\(typeof gwAggQuoteKyber/);
  assert.match(block, /pickSameChainBackup\(typeof gwAggQuoteOdos/);
  assert.match(block, /gwRevertBackupDrop\(shownOut, backup\.toAmount\) > slip\) \{ repriced = backup; break; \}/);
  assert.match(block, /ROUTE_REPRICED/);
  const take = between('const take = (q) => {', 'quotes.push(q);');
  assert.match(take, /gwAggRevertSkipped\(chainId, fromSym, toSym, q\.aggregator\)/);
});

test('the repriced message is translated', () => {
  for (const lang of ['ru', 'en', 'es', 'tr']) {
    assert.match(i18n, new RegExp(`EXTRA\\.${lang}\\.swap_route_repriced = "[^"]*\\{via\\}[^"]*\\{amt\\} \\{sym\\}`));
  }
});
