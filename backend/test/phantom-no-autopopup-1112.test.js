import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

/* 11.12: Phantom popped its unlock window by itself in desktop Chrome on the admin page.
 * Opening the admin (or a wallet restore after F5) asked the injected wallet for a sign-in signature;
 * a locked Phantom answers eth_accounts with [] and opens its password window instead.
 * Now a sign-in nobody clicked only goes to a wallet that is unlocked and shares the admin account. */
const wallet = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
function fn(name) {
  const at = wallet.indexOf(`function ${name}(`);
  assert.ok(at >= 0, name);
  return (wallet.slice(at - 6, at) === 'async ' ? 'async ' : '') + wallet.slice(at, wallet.indexOf('\n}', at) + 2);
}
const admin = '0xcfef272536d6e91a4945063d40ac7cba7eb657b5';
const other = '0x' + '2'.repeat(40);

function setup(liveAccounts) {
  const calls = [];
  const provider = { request: async ({ method }) => { calls.push(method); if (method === 'eth_accounts') return liveAccounts; return null; } };
  const ctx = vm.createContext({
    window: { gromWallet: { signSiweAndVerify: async (...args) => { calls.push(['siwe', args[0]]); ctx.authed = true; } }, dispatchEvent() {} },
    document: { getElementById: () => { calls.push('connect-modal'); return null; } },
    authed: false, gwJwtValid: () => ctx.authed, gwActiveSigningProvider: () => provider,
    gwAddrOk: (a) => /^0x[a-fA-F0-9]{40}$/.test(String(a || '')), gwIsRemoteWcSigner: () => false,
    gwDisplayAddress: () => admin, gwReadOnlyAddress: () => '', CustomEvent: class {}, gwToast() {}, console,
    gwPassiveReadUnsafe: () => false, /* 11.12: an ordinary wallet; Phantom's picker is covered in phantom-evm-picker-load-1112 */
  });
  vm.runInContext(fn('gwEnsureSignedIn'), ctx);
  return { ctx, calls };
}

test('a locked wallet is not asked to sign in when nobody clicked', async () => {
  const h = setup([]);
  assert.equal(await h.ctx.gwEnsureSignedIn({ allowRemoteSignature: true, silentOnly: true, expectAddress: admin }), false);
  assert.deepEqual(h.calls, ['eth_accounts']);
});

test('an unlocked wallet on another account is not asked either', async () => {
  const h = setup([other]);
  assert.equal(await h.ctx.gwEnsureSignedIn({ allowRemoteSignature: true, silentOnly: true, expectAddress: admin }), false);
  assert.deepEqual(h.calls, ['eth_accounts']);
});

test('the unlocked admin wallet still signs in on its own', async () => {
  const h = setup([admin]);
  assert.equal(await h.ctx.gwEnsureSignedIn({ allowRemoteSignature: true, silentOnly: true, expectAddress: admin }), true);
  assert.deepEqual(h.calls[1], ['siwe', admin]);
});

test('the «Войти» button may still wake a locked wallet', async () => {
  const h = setup([]);
  assert.equal(await h.ctx.gwEnsureSignedIn({ allowRemoteSignature: true }), true);
  assert.deepEqual(h.calls[1], ['siwe', admin]);
});

test('admin auto sign-in passes silentOnly only when not clicked', () => {
  const body = index.slice(index.indexOf('async function boffAutoSignIn'), index.indexOf('window.boffAutoSignIn = boffAutoSignIn;'));
  assert.match(body, /silentOnly: !manual, expectAddress: addr/);
  assert.match(body, /if \(manual\) boffSetAuthStatus\('Подтвердите вход/);
});
