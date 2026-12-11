import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

/* 11.12 (third report, owner's Chrome): with Phantom next to another EVM wallet, window.ethereum is
 * Phantom's wallet picker, and even eth_accounts on it opens Phantom's unlock window. Seen live:
 * futures (getAddress) and predictions (getStatus) asked it on every page load. Unlocking then
 * showed seven identical «Wallet connected» toasts. */
const wallet = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const hl = readFileSync(new URL('../../frontend/public/grom-hyperliquid.js', import.meta.url), 'utf8');
const predict = readFileSync(new URL('../../frontend/public/grom-predict.js', import.meta.url), 'utf8');
function fn(src, name, indent = '') {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  const lead = src.slice(at - 6, at) === 'async ' ? 'async ' : '';
  return lead + src.slice(at, src.indexOf('\n' + indent + '}', at) + 2 + indent.length);
}
const addr = '0x' + '7'.repeat(40);

function guard(win) {
  const ctx = vm.createContext({ window: win });
  vm.runInContext(fn(wallet, 'gwPassiveReadUnsafe'), ctx);
  return ctx.gwPassiveReadUnsafe;
}

test("Phantom's wallet picker in window.ethereum is not read on load", () => {
  const picker = { request() {}, isMetaMask: true };
  const win = { ethereum: picker, phantom: { ethereum: { isPhantom: true, request() {} } } };
  assert.equal(guard(win)(picker), true);
  assert.equal(guard(win)(win.phantom.ethereum), true);
});

test('other wallets and the wallet the site connected are still read', () => {
  const mm = { request() {}, isMetaMask: true };
  assert.equal(guard({ ethereum: mm })(mm), false);
  const picker = { request() {} };
  const win = { ethereum: picker, phantom: { ethereum: { isPhantom: true } }, __gwLiveInjectedProvider: picker };
  assert.equal(guard(win)(picker), false);
  assert.equal(guard({ ethereum: picker, phantom: { ethereum: {} } })({ request() {}, session: { topic: 't' } }), false);
});

test('wallet restore and the silent sign-in skip unsafe wallets before asking', () => {
  const restore = fn(wallet, 'gwRestoreInjectedEthereum');
  assert.ok(restore.indexOf('if (gwPassiveReadUnsafe(eth)) continue;') < restore.indexOf("eth.request({ method: 'eth_accounts' })"));
  assert.match(fn(wallet, 'gwEnsureSignedIn'), /opts\.silentOnly && gwPassiveReadUnsafe\(provider\)/);
});

test('futures reads use the known address; the site-connected wallet is still asked', async () => {
  const calls = [];
  const provider = { request: async ({ method }) => { calls.push(method); return [addr]; } };
  const win = { __gwLiveInjectedProvider: provider };
  const ctx = vm.createContext({ eth: () => provider, window: win, localStorage: { getItem: () => '' } });
  vm.runInContext(fn(hl, 'getAddress', '  '), ctx);
  assert.equal(await ctx.getAddress(), addr);
  assert.deepEqual(calls, ['eth_accounts']);
  win.__gwLiveInjectedProvider = null;
  calls.length = 0;
  await assert.rejects(ctx.getAddress(), /Connect wallet first/);
  assert.deepEqual(calls, []);
});

test('predictions status and positions only ask the site-connected wallet', () => {
  assert.match(fn(predict, 'getStatus', '  '), /provider\?\.request && ownProvider \?/);
  assert.match(fn(predict, 'listPositions', '  '), /if \(siteConnectedProvider\(provider\)\)/);
  const ctx = vm.createContext({ window: {} });
  vm.runInContext(fn(predict, 'siteConnectedProvider', '  '), ctx);
  assert.equal(ctx.siteConnectedProvider({ request() {} }), false);
  assert.equal(ctx.siteConnectedProvider({ session: {} }), true);
});

test('one «Wallet connected» toast per address per page view', () => {
  const shown = [];
  const win = { toast: (m) => shown.push(m) };
  const body = fn(wallet, 'gwNotifyWalletConnected');
  const start = body.indexOf("if (opts?.toast !== false && typeof window.toast === 'function') {");
  const block = body.slice(start, body.lastIndexOf('}'));
  const ctx = vm.createContext({ window: win });
  const run = (address) => vm.runInContext(`(function(address, short, opts){${block}})`, ctx)(address, address.slice(0, 6), {});
  for (let i = 0; i < 7; i++) run(addr);
  assert.equal(shown.length, 1);
  run('0x' + '8'.repeat(40));
  assert.equal(shown.length, 2);
  assert.match(wallet, /window\.__gwForceDisconnect = true; window\.__gwConnToastAddr = '';/);
});
