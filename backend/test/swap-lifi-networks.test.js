import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = name => readFileSync(new URL('../../frontend/public/' + name, import.meta.url), 'utf8');
const wallet = read('grom-wallet.js');
const zero = '0x' + '0'.repeat(40), account = '0x' + 'a'.repeat(40);
function setup() {
  const calls = [];
  const c = vm.createContext({
    window: {}, GW_META_NATIVE: '0x' + 'e'.repeat(40), GW_LIFI_ZERO: zero,
    GW_LIFI_SOL_CHAIN: 1151111081099710, GW_TRON_CHAIN_ID: 728126428,
    gwTryBackendLifiQuote: async q => { calls.push(q); return {}; },
    gwSwapSlippageFraction: () => .005, currentChainId: 1,
  });
  vm.runInContext(read('grom-swap-networks.js'), c);
  c.GW_EXTRA_EVM_BY_ID = c.window.GromSwapNetworks.byId;
  c.GW_EXTRA_EVM_CHAINS = c.window.GromSwapNetworks.chains;
  vm.runInContext(wallet.match(/^const GW_OC_SWAP = \{[\s\S]*?^\};/m)[0], c);
  c.GW_EVM_CHAIN_PARAMS = Object.fromEntries(c.GW_EXTRA_EVM_CHAINS.map(v => [v.id, v.wallet]));
  for (const name of ['gwDsNormSym','gwResolveEvmToken','gwParseAmountToUnits','gwAmtToBaseUnits','gwLifiQuote','gwChainGasSymbol','gwEnsureChain','gwOcUiSym','gwUsesGasBalance']) {
    const marker = 'function ' + name + '(';
    const start = wallet.lastIndexOf('\n', wallet.indexOf(marker)) + 1;
    vm.runInContext(wallet.slice(start, wallet.indexOf('\n}', start) + 2), c);
  }
  return {c, calls};
}
test('Robinhood native ETH and explicitly picked WETH have distinct labels and quote addresses', async () => {
  const {c,calls} = setup();
  c.gwGetActiveUiChainId = () => 4663;
  for (const symbol of ['ETH','WETH']) {
    const q = await c.gwLifiQuote({chainId:4663,fromSym:c.gwDsNormSym(symbol),toSym:'USDE',amtNum:'0.01',account});
    assert.equal(q._gromFromAmount, '10000000000000000');
    assert.equal(c.gwOcUiSym(4663, symbol), symbol);
  }
  assert.equal(calls[0].fromToken, zero);
  assert.equal(calls[1].fromToken.toLowerCase(), '0x0bd7d308f8e1639fab988df18a8011f41eacad73');
  c.gwGetActiveUiChainId = () => 1;
  assert.equal(c.gwDsNormSym('WETH'), 'ETH'); // legacy behavior
});
test('Arc USDC uses six decimals for LI.FI while wallet gas has eighteen', async () => {
  const {c,calls} = setup();
  const q = await c.gwLifiQuote({chainId:5042,toChainId:4663,fromSym:'USDC',toSym:'ETH',amtNum:'0.25',account});
  assert.equal(c.GW_EVM_CHAIN_PARAMS[5042].nativeCurrency.decimals, 18);
  assert.equal(calls[0].fromToken.toLowerCase(), '0x3600000000000000000000000000000000000000');
  assert.equal(calls[0].toToken, zero);
  assert.equal(q._gromFromAmount, '250000');
  assert.equal(c.gwUsesGasBalance(5042, c.gwResolveEvmToken(5042,'USDC','from')), true);
});
test('unknown wallet network is added, switched and verified without sending a transaction', async () => {
  const {c} = setup();
  for (const chain of c.GW_EXTRA_EVM_CHAINS) {
    let current = '0x1', added = false;
    const calls = [];
    await c.gwEnsureChain({request: async ({method, params}) => {
      calls.push(method);
      if (method === 'eth_chainId') return current;
      if (method === 'wallet_addEthereumChain') {
        assert.equal(params[0].chainId, '0x'+chain.id.toString(16)); added = true; return;
      }
      assert.equal(method, 'wallet_switchEthereumChain');
      if (!added) throw Object.assign(new Error('unknown chain'), {code:4902});
      current = params[0].chainId;
    }}, chain.id);
    assert.deepEqual(calls, ['eth_chainId','wallet_switchEthereumChain','wallet_addEthereumChain','wallet_switchEthereumChain','eth_chainId']);
  }
});

test('a token selected before catalog hydration does not suppress the network request or renew a stale catalog', async () => {
  const {c} = setup();
  Object.assign(c.window, {__gwLifiCatalog:{}, __gwLifiBySym:{}, __gwLifiByAddr:{}});
  Object.assign(c, {GW_DS_ASSETS:[], gwSafeSym: String, gwSafeName: String, gwSafeLogo: () => '',
    GW_STOCK_BY_CONTRACT: {}, gwTokenPopRank: () => 100, gwTkSortByVolume: () => 0, gwTkVolScore: () => 1, gwLifiEndpoint: () => 'https://unused.test'});
  for (const name of ['gwLifiIndexChain','gwLifiSeedToken','gwLifiNormalizeToken','gwLifiEnsureChainTokens']) {
    const start = wallet.lastIndexOf('\n', wallet.indexOf('function ' + name + '(')) + 1;
    vm.runInContext(wallet.slice(start, wallet.indexOf('\n}', start) + 2), c);
  }
  const extra = {chainId:196, symbol:'USD₮0', name:'USD₮0', address:account, decimals:6, verificationStatus:'verified'};
  c.fetch = async () => ({ok:true, json: async () => ({tokens:{196:[extra]}})});
  c.gwLifiSeedToken(196,{sym:'USDC', address:c.GW_EXTRA_EVM_BY_ID[196].tokens.find(t => t.symbol === 'USDC').address, decimals:6});
  assert.equal(c.window.__gwLifiCatalog[196].at, 0);
  const list = await c.gwLifiEnsureChainTokens(196);
  assert(list.some(t => t.address === account && t.sym === extra.symbol));
  const old = c.window.__gwLifiCatalog[196].at = Date.now() - 90_000_000;
  c.gwLifiSeedToken(196,{sym:'USD₮0', address:account, decimals:6});
  assert.equal(c.window.__gwLifiCatalog[196].at, old);
});

test('token list: 24h volume decides, unchecked unknown coins and flagged ones go down, ANT has its own name (24.12)', () => {
  const src = read('grom-wallet.js');
  const cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b, src.indexOf(a)));
  const c = vm.createContext({ gwTokenPopRank: (s) => ({ ETH: 3, LINK: 16 }[s] || 9000), gwSafeSym: (x) => x, gwSafeName: (x) => x, gwSafeLogo: (x) => x,
    GW_LIFI_ZERO: '0x' + '0'.repeat(40), GW_EXTRA_EVM_BY_ID: {}, GW_STOCK_BY_CONTRACT: { '4663:bbb6c29bcc3a': 'ANT' } });
  vm.runInContext(cut('function gwTkVolScore(', 'function gwLifiNormalizeToken(') + cut('function gwLifiNormalizeToken(', '\n}\n') + '\n}', c);
  const rows = [['FAKE', 20e6, 'unverified'], ['BAD', 9e9, 'flagged'], ['LINK', 0, 'verified'], ['USDT', 5e10, 'verified'], ['UNI', 9e6, 'verified'], ['ETH', 2e8, 'unverified']]
    .map(([symbol, volumeUSD24H, verificationStatus]) => c.gwLifiNormalizeToken({ symbol, volumeUSD24H, verificationStatus, address: '0x1', decimals: 18 }, 1));
  assert.deepEqual(rows.sort(c.gwTkSortByVolume).map((x) => x.sym), ['USDT', 'ETH', 'UNI', 'LINK', 'FAKE', 'BAD']);
  const ant = c.gwLifiNormalizeToken({ symbol: 'PEACH_DEFI_1', name: 'x', address: '0xbbB6c29bCc3a1028A2B54310DF73F4F7A3bcB373', decimals: 18 }, 4663);
  assert.equal(ant.sym + ' ' + ant.name, 'ANT Anthropic');
});
