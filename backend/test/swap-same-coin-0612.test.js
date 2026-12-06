// 06.12: USDC → USDC across networks. A user on Trust (WalletConnect, phone) chose Ethereum → Base with 0 USDC on
// Ethereum and 101 USDC on Base and got «No USDC on this network»; the same-network LI.FI leg was asked too and
// the admin showed «LiFi rejected … same token». Squid fee is 20 bps (owner: «сделай 0.2 %»).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const I18N = fs.readFileSync(new URL('../../frontend/public/grom-i18n-extra.js', import.meta.url), 'utf8');
const fnBody = (name) => {
  const i = W.indexOf(`function ${name}(`);
  assert.ok(i > 0, name);
  return W.slice(i, W.indexOf('\n}\n', i));
};

test('best-network search reads balances with the same address fallbacks as the balance reads', () => {
  const best = fnBody('gwDsBestChainForToken');
  assert.match(best, /gwDsBalanceAccount\(opts\?\.account\)/);
  assert.doesNotMatch(best, /const addr = gwOcConnectedAddress\(\);/);
  const acct = fnBody('gwDsBalanceAccount');
  for (const src of ['gwOcConnectedAddress', 'gwDisplayAddress', "grom_wallet_label", 'gwActiveSigningProvider']) {
    assert.ok(acct.includes(src), src);
  }
  assert.match(fnBody('gwDsTokenBalanceOnChain'), /const addr = gwDsBalanceAccount\(opts && opts\.account\);/);
});

test('coin already on the receive network: say so instead of switching to the same network', () => {
  const exec = fnBody('gwOnChainSwapExecMeta');
  assert.match(exec, /gwDsBestChainForToken\(fromSym, \{ prefer: execChain, account \}\)/);
  const i = exec.indexOf('— your ${fromSym} is on ${lbl}');
  const j = exec.indexOf('gwDsSetActiveChain(best)');
  assert.ok(i > 0 && j > i, 'same-coin message comes before the network switch');
});

test('same coin on the same network is never quoted', () => {
  const lifi = fnBody('gwLifiQuote');
  const guard = lifi.indexOf("if (!cross && inAddr && outAddr && String(inAddr).toLowerCase() === String(outAddr).toLowerCase()) return null;");
  assert.ok(guard > 0 && guard < lifi.indexOf('gwTryBackendLifiQuote'), 'guard before any request');
  const meta = fnBody('gwMetaAggQuoteBest');
  assert.match(meta, /let toTokSame = /);
  assert.match(meta, /toTokSame = null;/);
});

test('three short network messages are translated (ru, es, ar, zh, hi, tr); owner asked for short text', () => {
  const start = I18N.indexOf('window.GROM_TOAST_TR = ');
  const end = I18N.indexOf('};\n', start);
  const T = JSON.parse(I18N.slice(start + 'window.GROM_TOAST_TR = '.length, end + 1));
  const msgs = [
    '0 USDC on Ethereum — your USDC is on Base',
    'Your USDC is on Base — network switched, tap Swap again',
    '0 USDC on Ethereum — choose another network',
  ];
  for (const m of msgs) {
    const hit = T.patterns.find(([src]) => new RegExp('^' + src + '$').test(m));
    assert.ok(hit, m);
    for (const l of ['ru', 'es', 'ar', 'zh', 'hi', 'tr']) assert.ok(hit[1][l], `${l}: ${m}`);
  }
});

test('Squid: GROM fee 20 bps everywhere, 45 no longer accepted', async () => {
  assert.match(W, /const GW_SQUID_FEE_BPS = 20;/);
  assert.match(W, /function gwSquidFeeBps\(\) \{ return Number\(_gwFeeCfg\?\.squidFeeBps\) === 20 \? 20 : GW_SQUID_FEE_BPS; \}/);
  assert.doesNotMatch(W, /squidFeeBps\) === 45/);
  const { default: config } = await import('../src/config/index.js');
  assert.equal(config.liquidity.squidFeeBps, 20);
  const server = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(server, /const squidFeeOk = squidFeeBps === 20;/);
});

test('the messages stay short', () => {
  const exec = fnBody('gwOnChainSwapExecMeta');
  assert.ok(exec.includes('`0 ${fromSym} on ${cur} — your ${fromSym} is on ${lbl}`'));
  assert.ok(exec.includes('— choose another network`'));
  assert.doesNotMatch(exec, /switch chain chip to where your tokens are/);
});
