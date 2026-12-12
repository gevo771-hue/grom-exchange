/**
 * Odos shut down (trading and API offline since 30 Jul 2026), so GROM no longer calls it anywhere.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const root = join(dirname(fileURLToPath(import.meta.url)), '../..');
const read = (p) => readFileSync(join(root, p), 'utf8');

test('the Odos proxy router and its config are gone', () => {
  assert.equal(existsSync(join(root, 'backend/src/liquidity/odos-routes.js')), false);
  assert.doesNotMatch(read('backend/src/server.js'), /odos/i);
  assert.doesNotMatch(read('backend/src/config/index.js'), /odos/i);
  assert.doesNotMatch(read('backend/src/liquidity/dex-aggregator.js'), /odos/i);
});

test('the browser never quotes or assembles through Odos', () => {
  const src = read('frontend/public/grom-wallet.js');
  assert.doesNotMatch(src, /gwAggQuoteOdos|\/api\/swap\/odos|_odosPathId|aggregators\?\.odos/);
  assert.doesNotMatch(read('frontend/public/grom-swap-core.js'), /odos/i);
});

test('the server settings workflow takes no Odos key', () => {
  assert.doesNotMatch(read('.github/workflows/server-settings.yml'), /ODOS/);
});
