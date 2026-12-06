// «More wallets» (WalletConnect catalog) — owner 06.12: THORWallet opened from GROM but never showed the connect
// request; «проверь все кошельки, чтобы подключались к бирже». Links must follow the WalletConnect / Reown format
// `<app link>/wc?uri=<encoded wc: URI>`; wallets that cannot connect here are not listed.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';

const src = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i + 1);
  assert.ok(i >= 0 && j > i, `slice ${a}`);
  return src.slice(i, j);
};

function load({ phone = false, listings = [] } = {}) {
  const ctx = {
    window: {}, console, Object, String, Array, Set, Number, JSON, encodeURIComponent,
    WC_PROJECT_ID: 'pid', WC_WALLET_IDS: {}, GW_WALLET_WC: {},
    gwExplorerIcon: (id) => 'icon:' + id, rdnsProvider: () => null,
    isPhoneUA: () => phone, isMobileUA: () => phone,
    fetch: async (url) => {
      const page = Number(new URL(url).searchParams.get('page'));
      const chunk = page === 1 ? listings : [];
      return { ok: true, json: async () => ({ listings: Object.fromEntries(chunk.map((w) => [w.id, w])) }) };
    },
  };
  vm.createContext(ctx);
  vm.runInContext(between('const GW_EXTRA_WALLETS = {', 'function gwRenderExplorerGrid(')
    + '\nthis.api = { gwWcUriLink, gwCfgFromWcListing, gwLoadExplorerWalletItems, GW_EXTRA_WALLETS };', ctx);
  return ctx.api;
}

const WC = 'wc:7f6e@2?relay-protocol=irn&symKey=abc';
const ENC = encodeURIComponent(WC);

test('app links use <link>/wc?uri=<encoded wc:> like WalletConnect / Reown', () => {
  const { gwWcUriLink } = load();
  assert.equal(gwWcUriLink('thorwallet://', WC), 'thorwallet://wc?uri=' + ENC, 'THORWallet (was thorwallet://wc%3A…)');
  assert.equal(gwWcUriLink('okex://main', WC), 'okex://main/wc?uri=' + ENC);
  assert.equal(gwWcUriLink('celo://wallet', WC), 'celo://wallet/wc?uri=' + ENC);
  assert.equal(gwWcUriLink('https://gemwallet.com', WC), 'https://gemwallet.com/wc?uri=' + ENC);
  assert.equal(gwWcUriLink('https://backpack.app/ul/v1/', WC), 'https://backpack.app/ul/v1/wc?uri=' + ENC);
  assert.equal(gwWcUriLink('joey', WC), 'joey://wc?uri=' + ENC, 'bare scheme gets ://');
  // A wallet's own template is kept.
  assert.equal(gwWcUriLink('https://x.app/connect?uri=', WC), 'https://x.app/connect?uri=' + ENC);
  assert.equal(gwWcUriLink('foo://open?u={uri}', WC), 'foo://open?u=' + ENC);
  assert.equal(gwWcUriLink('', WC), null);
});

const L = (id, name, chains, mobile) => ({ id, name, chains, mobile });
const catalog = [
  L('thor', 'THORWallet', ['eip155:1', 'eip155:42161', 'cosmos:thorchain-mainnet-v1'], { native: 'thorwallet://', universal: null }),
  L('joey', 'Joey Wallet', ['xrpl:0'], { native: 'joey://settings', universal: null }),
  L('jup', 'Jupiter', ['solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp'], { native: 'jupiter://', universal: null }),
  L('phan', 'Phantom', ['eip155:1', 'solana:5eykt4UsFv8P8NJdTREpY1vzqKqZKvdp'], { native: '', universal: null }),
  L('gem', 'Gem Wallet', ['eip155:1'], { native: '', universal: 'https://gemwallet.com' }),
];

test('phone: wallets without an EVM chain or without an app link are not listed; THORWallet opens with the request', async () => {
  const api = load({ phone: true, listings: catalog });
  const items = (await api.gwLoadExplorerWalletItems()).filter((x) => x.key.startsWith('wcl_'));
  const names = items.map((x) => x.cfg.label);
  assert.deepEqual([...names], ['THORWallet', 'Gem Wallet']);
  const thor = items.find((x) => x.cfg.label === 'THORWallet').cfg;
  assert.equal(thor.mobileScheme(WC), 'thorwallet://wc?uri=' + ENC);
  assert.equal(items.find((x) => x.cfg.label === 'Gem Wallet').cfg.mobileScheme(WC), 'https://gemwallet.com/wc?uri=' + ENC);
});

test('desktop: wallets without an app link stay (QR scan), non-EVM wallets do not', async () => {
  const api = load({ phone: false, listings: catalog });
  const all = await api.gwLoadExplorerWalletItems();
  assert.ok(all.some((x) => x.cfg.label === 'SafePal'), 'curated wallets stay first');
  const names = all.filter((x) => x.key.startsWith('wcl_')).map((x) => x.cfg.label);
  assert.deepEqual([...names], ['THORWallet', 'Phantom', 'Gem Wallet']);
});
