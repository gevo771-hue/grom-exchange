import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
// 15.12: SOL was in «Мои активы» and in the portfolio total, but not in the on-chain wallet card;
// a never-activated Tron address kept the card on «Обновлено частично».
const source = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
function fn(name) { const a = source.indexOf(`function ${name}(`); assert.ok(a >= 0, name); return (source.slice(a - 6, a) === 'async ' ? 'async ' : '') + source.slice(a, source.indexOf('\n}', a) + 2); }
const addr = '0x' + '1'.repeat(40), sol = 'So1ana1111111111111111111111111111111111111';
const chain = { chainId: 42161, meta: { label: 'Arbitrum', native: 'ETH' }, data: { nativeEth: 0, tokens: { USDT: 3 } } };
function setup(over = {}) {
  const ctx = vm.createContext({ console, Date, setTimeout, clearTimeout, Map, Set, Promise, Number, Object, Array, Error,
    __gwOcCardSnapshots: new Map(), __gwOcCardRenderId: 0, GW_OC_SOL_SYMS: ['SOL', 'USDC', 'USDT'],
    GW_SOL_TOKENS: { USDC: 'usdc-mint', USDT: 'usdt-mint' },
    gwOcFetchPrices: async () => ({ SOL: 56 }),
    gwOcFetchAllChains: async (a, publish) => { publish(chain); return [chain]; },
    gwTronFetchAllBalances: async () => [],
    gwSolRpc: async (method, params) => method === 'getBalance' ? { value: 4995000 }
      : { value: params[1].mint === 'usdc-mint' ? [{ account: { data: { parsed: { info: { tokenAmount: { uiAmount: 1.5 } } } } } }] : [] },
    gwTkReadWithin: read => read, ...over });
  vm.runInContext(['gwOcCardSnapshotKey', 'gwOcSolFetchBalances', 'gwOcCardRead'].map(fn).join('\n'), ctx);
  return ctx;
}
test('wallet card snapshot reads Solana balances next to EVM', async () => {
  const ctx = setup();
  const read = ctx.gwOcCardRead(addr, '', false, null, sol); await read.done;
  assert.equal(read.entry.sAmts.SOL, 0.004995); assert.equal(read.entry.sAmts.USDC, 1.5); assert.equal(read.entry.sAmts.USDT, 0);
  assert.equal(read.entry.incomplete, false);
});
test('old two-part key is unchanged when no Solana address is bound', () => {
  const ctx = setup();
  assert.equal(ctx.gwOcCardSnapshotKey(addr, ''), addr + '|');
  assert.equal(ctx.gwOcCardSnapshotKey(addr, '', sol), addr + '||' + sol);
});
test('a never-activated Tron address is a real zero, not a partial refresh', async () => {
  const rows = []; rows.unavailable = true; rows.emptyAccount = true;
  const ctx = setup({ gwTronFetchAllBalances: async () => rows });
  const read = ctx.gwOcCardRead(addr, 'Ttest', false); await read.done;
  assert.equal(read.entry.incomplete, false); assert.equal(read.entry.tRows.length, 0);
});
test('Tron that did not answer still reports a partial refresh', async () => {
  const rows = []; rows.unavailable = true;
  const ctx = setup({ gwTronFetchAllBalances: async () => rows });
  const read = ctx.gwOcCardRead(addr, 'Ttest', false); await read.done;
  assert.equal(read.entry.incomplete, true);
});
test('failed Solana read keeps known SOL and is reported partial, never zero', async () => {
  const ctx = setup();
  await ctx.gwOcCardRead(addr, '', false, null, sol).done;
  ctx.gwSolRpc = async () => { throw new Error('rpc down'); };
  const read = ctx.gwOcCardRead(addr, '', true, null, sol); await read.done;
  assert.equal(read.entry.sAmts.SOL, 0.004995); assert.equal(read.entry.incomplete, true);
});
test('card renders a Solana network group and the hero total uses the same snapshot', () => {
  const render = fn('gwRenderOnchainCard');
  assert.match(render, /label: 'Solana'/);
  assert.match(render, /gwOcCardRead\(addr, tronAddr, opts\.force === true, paint, solAddr\)/);
  assert.match(render, /if \(hasSol\) netParts\.push\('Solana'\)/);
  const hero = fn('gwMpDexFetchOnchain');
  assert.match(hero, /gwOcCardRead\(evm, tron, false, null, sol\)/);
  assert.doesNotMatch(hero, /gwSolAvailableAmount/);
});
test('rendered card shows Solana with SOL value and EVM + Solana label; totals match', async () => {
  const ctx = setup();
  let html = '';
  const card = { dataset: {}, removeAttribute() {}, querySelector: () => null, querySelectorAll: () => [], appendChild() {},
    get innerHTML() { return html; }, set innerHTML(v) { html = v; } };
  Object.assign(ctx, {
    gwOcConnectedAddress: () => addr, gwTronSavedAddr: () => '', gwSolPubkey: () => sol, gwInjectOnchainCardCss() {},
    gwOcT: k => k, gwEscHtml: s => String(s), gwUxText: (ru) => ru, gwTokenAddrLogo: () => '', gwChainLogo: () => '',
    gwTkBestLogo: () => '', gwTokenImgHtml: () => '', gwBindSafeImgFallback() {}, gwOcHideSmall: () => false,
    gwOcIsDust: it => (Number(it.usd) || 0) < 1, GW_OC_DUST_USD: 1, GW_OC_CHAIN_META: { 42161: {} },
    gwRefreshCombinedPortfolioTotals: async () => {},
    document: { getElementById: id => id === 'page-wallet' ? { querySelector: () => null } : id === 'gwOnchainCard' ? card : null, createElement: () => ({ style: {} }) },
  });
  vm.runInContext(fn('gwRenderOnchainCard'), ctx);
  await ctx.gwRenderOnchainCard();
  assert.match(html, /gw-oc-chain-name">Solana</);
  assert.match(html, /SOL<\/span>\s*<span class="gw-oc-tok-amt">0\.004995/);
  assert.match(html, /EVM \+ Solana/);
  // USDT 3 on Arbitrum + USDC 1.5 on Solana + 0.004995 SOL × $56 = $4.78
  assert.match(html, /gw-oc-total">\$4\.78</);
  assert.doesNotMatch(html, /Обновлено частично/);
});
