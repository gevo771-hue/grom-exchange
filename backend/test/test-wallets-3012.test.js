/* 30.12 (owner: «Проверь тоже кошелки правильно показывает»): the address our checks connect with stood in the list as a
 * visitor's wallet, and 15 wallets of the 12.12 probe were counted. */
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { readFileSync } from 'node:fs';
import config from '../src/config/index.js';
import { visibleWalletSql, hiddenWalletList, uncountedWalletList, ownWalletList, seenWalletsCte } from '../src/admin/user-evidence.js';
import { createWalletRouter } from '../src/wallet/routes.js';

const CHECK = '0xd8da6bf26964af9d7eed9e03e53415d37aa96045';

test('our test address is hidden everywhere; the probe batch and own wallets stay in the feed and out of the totals', () => {
  const feed = visibleWalletSql('w', hiddenWalletList());
  const totals = visibleWalletSql('w');
  assert.ok(feed.includes(CHECK) && totals.includes(CHECK) && seenWalletsCte().includes(CHECK));
  assert.equal(config.admin.probeWallets.length, 15);
  for (const w of [...config.admin.probeWallets, ...ownWalletList()]) {
    assert.ok(uncountedWalletList().includes(w), w);
    assert.ok(!feed.includes(w), w);
  }
});

test('a connection of the test address or of an automated browser is not recorded', async () => {
  const app = express(); app.use(express.json());
  app.use(createWalletRouter({ requireAuth: (_q, _s, n) => n() }));
  const srv = app.listen(0); await new Promise((r) => srv.once('listening', r));
  const post = async (address, ua) => (await fetch(`http://127.0.0.1:${srv.address().port}/wallet/connect`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': ua }, body: JSON.stringify({ address }) })).json();
  try {
    assert.deepEqual(await post(CHECK, 'Mozilla/5.0 (iPhone) Mobile Safari'), { ok: true, ignored: 'check' });
    assert.deepEqual(await post('0x' + 'ab'.repeat(20), 'HeadlessChrome/158'), { ok: true, ignored: 'check' });
    assert.deepEqual(await post('nonsense', 'Mozilla/5.0'), { error: 'bad_address' });
  } finally { srv.close(); }
});

test('the page does not report a wallet from an automated browser', () => {
  const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  const at = js.indexOf("fetch('/api/wallet/connect'");
  assert.match(js.slice(at - 420, at), /if \(isEvm && !navigator\.webdriver\) \{/);
});
