// Owner 11.12: the admin «Кошельки» tab shows which wallet app connected (Trust Wallet, Phantom, MetaMask…).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { cleanWalletApp, walletAppFromMonitor } from '../src/activity/wallet-app.js';
import { walletAppEvidence, walletAppSelectSql } from '../src/admin/user-evidence.js';

test('wallet app names are short display text; generic or empty names are dropped', () => {
  assert.equal(cleanWalletApp('Trust Wallet'), 'Trust Wallet');
  assert.equal(cleanWalletApp('  Phantom  '), 'Phantom');
  assert.equal(cleanWalletApp('<img src=x onerror=alert(1)>MetaMask'), 'img src=x onerror=alert(1)MetaMask');
  assert.equal(cleanWalletApp('x'.repeat(100)).length, 40);
  assert.equal(cleanWalletApp('wallet'), null);
  assert.equal(cleanWalletApp(''), null);
  assert.equal(cleanWalletApp(null), null);
  assert.equal(cleanWalletApp({ toString: () => 'OKX Wallet' }), 'OKX Wallet');
});

test('older wallets: the in-app browser in the monitor report beats the remembered label', () => {
  assert.equal(walletAppFromMonitor({ label: 'MetaMask', ua: 'Mozilla/5.0 (iPhone) TrustWallet/v9' }), 'Trust Wallet');
  assert.equal(walletAppFromMonitor({ label: 'Trust Wallet', ua: 'Mozilla/5.0 Safari' }), 'Trust Wallet');
  assert.equal(walletAppFromMonitor({ label: 'wallet', ua: 'Mozilla/5.0 Safari' }), null);
  assert.equal(walletAppFromMonitor(null), null);
});

test('a recorded wallet app wins over the monitor guess, which is marked as a guess', () => {
  assert.deepEqual(walletAppEvidence({ wallet_app: 'Phantom', wallet_app_monitor: { label: 'MetaMask' } }),
    { wallet_app: 'Phantom', wallet_app_source: 'recorded' });
  assert.deepEqual(walletAppEvidence({ wallet_app: null, wallet_app_monitor: { label: 'MetaMask', ua: '' } }),
    { wallet_app: 'MetaMask', wallet_app_source: 'monitor' });
  assert.deepEqual(walletAppEvidence({}), { wallet_app: null, wallet_app_source: null });
});

test('admin wallet list reads the app by the lower-case wallet index, newest first, one row each', () => {
  const sql = walletAppSelectSql('seen.addr');
  assert.match(sql, /wa\.wallet_address = seen\.addr/);
  assert.match(sql, /wm\.wallet_address = seen\.addr AND wm\.status = 'error'/);
  assert.equal((sql.match(/ORDER BY \w+\.created_at DESC LIMIT 1/g) || []).length, 2);
  const routes = fs.readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
  assert.match(routes, /walletAppSelectSql\('seen\.addr'\)/);
  // The raw monitor report is not sent to the admin page.
  assert.match(routes, /wallet_app_monitor: _monitor, \.\.\.row/);
});

test('connect and SIWE sign-in record the wallet app; the client sends it and logout clears it', () => {
  const wallet = fs.readFileSync(new URL('../src/wallet/routes.js', import.meta.url), 'utf8');
  assert.match(wallet, /cleanWalletApp\(req\.body\?\.wallet_app\)/);
  assert.match(wallet, /wallet_app: walletApp/);
  const siwe = fs.readFileSync(new URL('../src/wallet/siwe.js', import.meta.url), 'utf8');
  assert.match(siwe, /wallet_app: z\.string\(\)\.max\(80\)\.optional\(\)/);
  const client = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  assert.match(client, /wallet_app: walletApp \|\| undefined/);
  assert.match(client, /gwWalletAppName\(provider\)\) \|\| undefined \}\)/);
  assert.match(client, /'grom_wallet_method', 'grom_wallet_app'/);
  const html = fs.readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
  assert.match(html, /<div>Данные входа<\/div><div>Приложение<\/div>/);
  assert.match(html, /boffWalletAppCellHtml\(u\)/);
});
