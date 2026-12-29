/* 30.12 (TZ-SWAP-TRC20-PAGE): prices out of Tron / Solana without a wallet, the page's pair is never replaced, /security. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buildLegalPages, LEGAL_LANGS, LEGAL_PATHS, legalUpdated } from '../../scripts/legal-pages.mjs';
import { SECURITY, SECURITY_UPDATED, LINKS } from '../../scripts/security-page.mjs';

const at = (p) => new URL('../../frontend/public/' + p, import.meta.url);
const src = readFileSync(at('grom-wallet.js'), 'utf8');
const fn = (name) => { const m = src.match(new RegExp(`\\n(?:async )?function ${name}\\(`)); assert.ok(m, name); return src.slice(m.index, src.indexOf('\n}\n', m.index) + 2); };
const SOL = 1151111081099710;
const TRON = 728126428;
const USDT_ETH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';

function api({ lifi, thor = null, tron = '', evm = '' }) {
  const calls = [];
  const deps = {
    GW_LIFI_SOL_CHAIN: SOL, GW_TRON_CHAIN_ID: TRON, GW_LIFI_QUOTE_DUMMY: '0x0000000000000000000000000000000000000001',
    GW_META_NATIVE: '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', window: {}, localStorage: { getItem: () => null },
    gwSolPubkey: () => '', gwTronSavedAddr: () => tron, gwBridgeEvmDest: () => evm,
    gwDsRecvHint: (c) => 'need ' + c, gwTx: (k) => k, gwChainLabel: String,
    gwLifiEnsureChainTokens: async () => [], gwSolResolveToken: () => null,
    gwTronResolveToken: () => ({ address: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t', decimals: 6 }),
    gwResolveEvmToken: () => ({ address: USDT_ETH, decimals: 6 }), gwAmtToBaseUnits: () => 100000000n, gwSwapSlippageFraction: () => 0.005,
    gwFetchJson: async (u) => { calls.push(u); return lifi; }, gwAggQuoteThor: async (o) => { calls.push(o); return thor; },
    gwThorNetBetter: async ({ thorOut, otherOut }) => thorOut >= otherOut, gwThorUserGasTrx: () => 1, gwTronCallGasTrx: () => 1,
  };
  const k = Object.keys(deps);
  return { calls, ...new Function(...k, fn('gwLifiCoinOk') + fn('gwDsSendNeeds') + fn('gwDsSendPreview') + 'return { gwDsSendNeeds, gwDsSendPreview };')(...k.map((x) => deps[x])) };
}
const reply = (raw, address = USDT_ETH) => ({ ok: true, status: 200, json: async () => ({ action: { toToken: { address, decimals: 6 } }, estimate: { toAmount: raw }, transactionRequest: { data: '0xdead' } }) });
const ask = { fromCid: TRON, toCid: 1, from: 'USDT', to: 'USDT', amtStr: '100' };

test('100 USDT TRC20 → ERC20 without a wallet: a real price, numbers only', async () => {
  const a = api({ lifi: reply('99185919') });
  assert.deepEqual(await a.gwDsSendPreview(ask), { out: 99.185919 });
  const b = api({ lifi: reply('99185919'), thor: { toAmount: 99299805n, outDecimals: 6 } });
  assert.deepEqual(await b.gwDsSendPreview(ask), { out: 99.299805 });
  assert.equal(b.calls.find((c) => c.previewDest).previewDest, '0x0000000000000000000000000000000000000001');
});

test('no route and a wrong coin give no number at all', async () => {
  assert.equal((await api({ lifi: { ok: false, status: 404 } }).gwDsSendPreview(ask)).out, 0);
  assert.equal((await api({ lifi: { ok: false, status: 404 } }).gwDsSendPreview(ask)).noRoute, true);
  assert.equal((await api({ lifi: reply('99185919', '0x6B175474E89094C44Da98b954EedeAC495271d0F') }).gwDsSendPreview(ask)).out, 0);
});

test('the preview runs only while an address is missing and names every wallet still needed', () => {
  assert.equal(api({}).gwDsSendNeeds(TRON, 1).length, 2);
  assert.equal(api({ tron: 'T' }).gwDsSendNeeds(TRON, 1).length, 1);
  assert.equal(api({ tron: 'T', evm: '0x1' }).gwDsSendNeeds(TRON, 1).length, 0);
  assert.equal(api({}).gwDsSendNeeds(1, SOL).length, 0);
  assert.equal(api({}).gwDsSendNeeds(TRON, TRON).length, 0);
});

test('a THORChain preview leaves the function without memo, vault or anything to sign', () => {
  assert.match(fn('gwAggQuoteThor'), /if \(previewDest\) return \{ toAmount, outDecimals: outDec \};/);
  const uses = src.match(/previewDest: /g) || [];
  assert.equal(uses.length, 1, 'only gwDsSendPreview may ask with a stand-in address');
});

test('another network without a quote shows «—», not the market rate', () => {
  const f = fn('gwDsRefreshRate');
  assert.match(f, /if \(bridgeDestEarly\) \{\s*outEl\.value = '';\s*outEl\.placeholder = '—';/);
  assert.match(f, /\} else applyOut\(mid\.est\);/);
  assert.match(f, /gwDsSetQuoteExecReady\(false, needs\[0\]\)/);
});

test('a connected wallet never replaces the pair of the page address', async () => {
  let loaded = 0;
  const run = async (win, duringLoad) => {
    const el = { value: 'USDT' };
    const deps = {
      window: win, document: { getElementById: (id) => (id === 'gwDsFrom' ? el : { value: '' }) },
      gwDsGetMode: () => 'onchain', gwOcConnectedAddress: () => '0xabc',
      gwTkLoadHoldings: async () => { loaded += 1; duringLoad?.(win); return [{ sym: 'ETH', chainId: 1, usd: 900, amt: 1 }]; },
      gwDsSpendablePayHoldings: (r) => r, gwDsLargestNetworkHolding: (r) => r[0], gwDsEnsureTokenOption() {}, gwDsSetActiveChain() {},
      gwDsAlignReceiveToPayChain() {}, gwTkSyncButton() {}, gwDsInvalidateQuoteUi() {}, gwDsRefreshBalances: async () => {}, gwDsRefreshRate() {},
    };
    const k = Object.keys(deps);
    await new Function(...k, fn('gwDsAutoPickFromToken') + 'return gwDsAutoPickFromToken();')(...k.map((x) => deps[x]));
    return el.value;
  };
  assert.equal(await run({ __gwRoutePair: true }), 'USDT');
  assert.equal(loaded, 0);
  assert.equal(await run({}, (w) => { w.__gwRoutePair = true; }), 'USDT', 'balances answered after the page took its pair');
  assert.equal(await run({}), 'ETH', 'the plain /swap page still pays with the largest coin');
  const boot = fn('gwRoutePageBoot');
  assert.ok(boot.indexOf('__gwRoutePair = m[2]') < boot.indexOf("fetch('/api/market/route-page"), 'set before any answer');
});

test('«Choose different assets» goes through the translations and exists in every language', () => {
  assert.match(fn('gwDsRefreshRate'), /'⚠ ' \+ gwToastLocalize\('Choose different assets'\)/);
  const extra = readFileSync(at('grom-i18n-extra.js'), 'utf8');
  const row = extra.match(/"Choose different assets": (\{[^}]*\})/)[1];
  assert.deepEqual(Object.keys(JSON.parse(row)).sort(), ['ar', 'es', 'hi', 'ru', 'tr', 'zh']);
  assert.equal(readFileSync(at('grom-i18n-more.js'), 'utf8').match(/"Choose different assets"/g).length, 3);
});

test('/security: ten languages of the same shape, the audit line and the official links stay', () => {
  const html = buildLegalPages(new URL('.', at('x')).pathname).security;
  const shape = (l) => SECURITY[l].sections.map(([, ...b]) => b.map((x) => (x === LINKS ? 'links' : Array.isArray(x) ? x.length : 'p')));
  for (const l of LEGAL_LANGS) {
    assert.deepEqual(shape(l), shape('en'), l);
    assert.ok(html.includes(`data-l="${l}"`), l);
  }
  assert.match(html, /GROM has not had an independent security audit yet\./);
  assert.match(html, /GROM пока не проходил независимый аудит безопасности\./);
  assert.match(html, /<link rel="canonical" href="https:\/\/grom\.exchange\/security" \/>/);
  assert.doesNotMatch(html, /\*\*|undefined|Symbol/);
  assert.match(readFileSync(at('index.html'), 'utf8'), /<a href="\/security" data-i18n="foot_security">/);
  assert.ok(LEGAL_PATHS.includes('/security'), 'in sitemap.xml (owner, 30.12)');
  assert.equal(legalUpdated('/security'), SECURITY_UPDATED);
  /* AI assistants read llms.txt: the security page and the public GitHub are named there (owner, 30.12). */
  const llms = readFileSync(at('llms.txt'), 'utf8');
  assert.match(llms, /\(https:\/\/grom\.exchange\/security\)/);
  assert.match(llms, /\(https:\/\/github\.com\/grom-exchange\/docs\)/);
});

test('/security says what the code does: exact approvals, the Tron exception', () => {
  const calls = [...src.matchAll(/gwErc20ApproveMax\((?!provider, token, spender, from)([^;]*?)\)[;,]/g)].map((m) => m[1]);
  assert.ok(calls.length >= 5);
  for (const c of calls) assert.match(c, /, true(, verify)?$/, c);
  assert.equal((src.match(/\.approve\(GW_TRON_ROUTER, \(BigInt\(2\) \*\* 256n - 1n\)/g) || []).length, 1);
});
