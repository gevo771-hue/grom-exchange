/* 22.12: TRUMP on Solana had its logo in the coin list and letters on the swap button. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const fn = (name) => { const i = js.indexOf(`function ${name}(`); return js.slice(i, js.indexOf('\n}\n', i) + 3); };

test('the tapped row gives its picture to the button, by network and contract', () => {
  const store = {};
  const window = {};
  const src = "const GW_TK_LOGO_LS='k';" + ['gwTkLogoKey', 'gwTkLogoStore', 'gwTkExtraLogo', 'gwTkLogoSave', 'gwTkRememberRowLogo', 'gwTkPickedLogo'].map(fn).join('\n');
  const api = new Function('window', 'localStorage', 'gwSafeLogo', src + ';return { gwTkRememberRowLogo, gwTkPickedLogo };')(
    window, { getItem: (k) => store[k] || null, setItem: (k, v) => { store[k] = v; } }, (u) => (/^https?:|^\//.test(String(u || '')) ? String(u) : ''));
  const SOL = 1151111081099710;
  const ADDR = '6p6xgHyF7AeE6TZkSmFsko444wqoP15icUSqi2jfGiPN';
  const row = (cid, addr, url) => ({ dataset: { cid: String(cid), addr }, querySelector: () => (url ? { getAttribute: () => url } : null) });
  api.gwTkRememberRowLogo(row(SOL, ADDR, 'https://arweave.net/trump'));
  window.__gwDsUserPickedTo = { sym: 'TRUMP', chainId: SOL, address: ADDR };
  assert.equal(api.gwTkPickedLogo('to', 'TRUMP'), 'https://arweave.net/trump');
  assert.equal(api.gwTkPickedLogo('to', 'ETH'), '');
  /* A namesake on another contract does not get this logo; letters stay letters. */
  window.__gwDsUserPickedTo = { sym: 'TRUMP', chainId: 1, address: '0x' + '6a'.repeat(20) };
  assert.equal(api.gwTkPickedLogo('to', 'TRUMP'), '');
  api.gwTkRememberRowLogo(row(1, '0x' + '6a'.repeat(20), ''));
  assert.equal(api.gwTkPickedLogo('to', 'TRUMP'), '');
  assert.ok(store.k.includes(ADDR));
});
