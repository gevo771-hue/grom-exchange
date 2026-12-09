// 09.12 (owner: «нажимаю на Disconnect, кошелёк не выходит, проверь»). Phantom cannot be disconnected by a site
// («There is no way to programmatically disconnect» — Phantom docs), so after Logout window.ethereum.selectedAddress
// is still the user's address. Reproduced on prod with a Phantom-like mock: the chip reset, but the portfolio kept
// the balance (gwDisplayAddress / gwOcConnectedAddress read selectedAddress), and after a reload the boot hook
// updateChip(selectedAddress) logged the user back in. Opening the connect modal also removed the logout flag,
// so the modal did not open (the extension counted as «connected»). Every address reader now honours the logout
// until the user picks a wallet. Local Playwright: logout → hidden portfolio / no address for 15 s and after
// reload → chip opens the modal → Phantom reconnects (balance back).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const H = fs.readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');

function body(src, name) {
  const i = src.indexOf('function ' + name + '(');
  assert.ok(i >= 0, name);
  return src.slice(i, i + 400);
}

test('one logout check, read from the flag the logout sets', () => {
  assert.match(W, /function gwLoggedOutNow\(\) \{\n\s+try \{ return localStorage\.getItem\('grom:logged_out'\) === '1'; \} catch \(_\) \{ return false; \}\n\}/);
  assert.match(H, /try \{ localStorage\.setItem\('grom:logged_out', '1'\); \} catch \(_\) \{\}\n\s+document\.documentElement\.classList\.remove\('grom-authed'\);/);
});

test('every «which address is connected» reader honours the logout', () => {
  assert.match(body(W, 'gwResolvedWalletAddress'), /^function gwResolvedWalletAddress\(\) \{\n\s+if \(gwLoggedOutNow\(\)\) return null;/);
  assert.match(body(W, 'gwDisplayAddressNow'), /^function gwDisplayAddressNow\(\) \{\n\s+if \(gwLoggedOutNow\(\)\) return null;/);
  assert.match(body(W, 'gwOcConnectedAddress'), /^function gwOcConnectedAddress\(\) \{\n\s+if \(gwLoggedOutNow\(\)\) return null;/);
  assert.match(body(W, 'gwSolPubkey'), /^function gwSolPubkey\(\) \{\n\s+try \{\n\s+if \(gwLoggedOutNow\(\)\) return '';/);
  assert.match(body(W, 'gwMpDexConnected'), /^function gwMpDexConnected\(\) \{\n\s+if \(gwLoggedOutNow\(\)\) return false;/);
  assert.match(body(W, 'gwHasInjectedEthAddress'), /^function gwHasInjectedEthAddress\(\) \{\n\s+if \(gwLoggedOutNow\(\)\) return false;/);
  // Boot: the extension's selectedAddress no longer logs the user back in.
  assert.match(W, /if \(addr && !gwLoggedOutNow\(\)\) updateChip\(addr\);/);
  assert.doesNotMatch(W, /\n\s+if \(addr\) updateChip\(addr\);/);
});

test('the flag is removed only when the user picks a wallet / a session is restored, not on opening the modal', () => {
  const i = H.indexOf('function openConnectModal()');
  const open = H.slice(i, H.indexOf('window.openConnectModal = openConnectModal;', i));
  assert.doesNotMatch(open, /removeItem\('grom:logged_out'\)/);
  // gromWalletConnect (every row of the modal) still removes it first.
  const g = W.indexOf('async function gromWalletConnect(kind, name) {');
  assert.match(W.slice(g, g + 1200), /try \{ localStorage\.removeItem\('grom:logged_out'\); \} catch \(_\) \{\}\n\s+window\.__gwCnBusy = true;/);
});
