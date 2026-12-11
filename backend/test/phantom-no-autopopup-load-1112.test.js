import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

/* 11.12 (second report, main dashboard): Phantom still opened its unlock window by itself on page load.
 * Two automatic paths asked a locked Phantom: the Solana probe after the wallet restore
 * (connect({ onlyIfTrusted })) and the futures balance reads (eth_requestAccounts). */
const wallet = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const hl = readFileSync(new URL('../../frontend/public/grom-hyperliquid.js', import.meta.url), 'utf8');
function fn(src, name, indent = '') {
  const at = src.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  const lead = src.slice(at - 6, at) === 'async ' ? 'async ' : '';
  return lead + src.slice(at, src.indexOf('\n' + indent + '}', at) + 2 + indent.length);
}
const addr = '0x' + '3'.repeat(40);

function solSetup({ live } = {}) {
  const calls = [];
  const sol = { publicKey: null, connect: async (o) => { calls.push(['connect', o]); sol.publicKey = 'So1Addr'; } };
  const phantomEvm = { isPhantom: true };
  const ctx = vm.createContext({
    window: { phantom: { solana: sol }, __gwLiveInjectedProvider: live ? phantomEvm : undefined },
    gwSolGetInjected: () => sol, setTimeout,
  });
  vm.runInContext(fn(wallet, 'gwSolProviderOfSigner') + fn(wallet, 'gwSolTrySilentConnect'), ctx);
  return { ctx, calls };
}

test('a locked Phantom is not asked for Solana when nobody clicked', async () => {
  const h = solSetup();
  assert.equal(await h.ctx.gwSolTrySilentConnect(), null);
  assert.deepEqual(h.calls, []);
});

test('the same wallet, already unlocked on EVM, is still linked silently', async () => {
  const h = solSetup({ live: true });
  assert.equal(await h.ctx.gwSolTrySilentConnect(), 'So1Addr');
  assert.equal(h.calls[0][1].onlyIfTrusted, true);
});

test('right after the user connects, the silent probe still runs', async () => {
  const h = solSetup();
  assert.equal(await h.ctx.gwSolTrySilentConnect({ userAction: true }), 'So1Addr');
});

test('only user connects pass userAction to the Solana probe', () => {
  const fan = fn(wallet, 'gwFanOutSideChains');
  assert.match(fan, /gwSolTrySilentConnect\(\{ userAction: !!opts\.userAction \}\)/);
  assert.equal((wallet.match(/userAction: true/g) || []).length, 2);
  assert.match(wallet, /gwFanOutSideChains\(\{ toast: false \}\)/);
});

function hlSetup(accounts) {
  const calls = [];
  const provider = { request: async ({ method }) => { calls.push(method); return method === 'eth_requestAccounts' ? [addr] : accounts; } };
  const ctx = vm.createContext({
    eth: () => provider, window: {}, localStorage: { getItem: () => addr },
  });
  vm.runInContext(fn(hl, 'getAddress', '  '), ctx);
  return { ctx, calls };
}

test('futures balance reads never ask a locked wallet to connect', async () => {
  const h = hlSetup([]);
  assert.equal(await h.ctx.getAddress(), addr);
  /* 11.12 (third report): not even eth_accounts — Phantom's wallet picker opens on it. */
  assert.deepEqual(h.calls, []);
});

test('a futures action may still ask the wallet', async () => {
  const h = hlSetup([]);
  assert.equal(await h.ctx.getAddress({ interactive: true }), addr);
  assert.deepEqual(h.calls, ['eth_accounts', 'eth_requestAccounts']);
});

test('every futures action asks interactively, reads do not', () => {
  assert.equal((hl.match(/getAddress\(\{ interactive: true \}\)/g) || []).length, 5);
  for (const name of ['getExchangeClient', 'depositArbUsdcToHl', 'withdrawToWallet', 'placeSpotOrder', 'placeOrder']) {
    assert.match(fn(hl, name, '  '), /getAddress\(\{ interactive: true \}\)/, name);
  }
  for (const name of ['balancesSnapshot', 'listPositions', 'listOpenOrders', 'accountSummary', 'spotAccountSummary', 'syncDeskState']) {
    assert.doesNotMatch(fn(hl, name, '  '), /interactive: true/, name);
  }
});
