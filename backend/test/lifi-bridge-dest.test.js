/**
 * Owner 03.12: a TRX → USDT swap (Tron → Ethereum) failed with «GROM fee not configured».
 * Real cause: the Tron sender address went to LI.FI as toAddress («Invalid toAddress», code 1011) and every
 * 1011 was read as a fee error. These tests run the real quote code from grom-wallet.js with a fake fetch.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';

const __dirname = dirname(fileURLToPath(import.meta.url));
const src = readFileSync(join(__dirname, '../../frontend/public/grom-wallet.js'), 'utf8');
const between = (a, b) => {
  const i = src.indexOf(a);
  const j = src.indexOf(b, i);
  assert.ok(i >= 0 && j > i, `block ${a}`);
  return src.slice(i, j);
};
const feeBlock = between('/** Upstream LI.FI fee-wallet misconfig', '/** Platform fee shared across');
const quoteBlock = between('async function gwLifiQuote(', '/** LiFi /advanced/routes');

const EVM_OK = '0xe61e00000000000000000000000000000000ac79';
const TRON = 'TWDvAbCdEfGhJkLmNpQrStUvWxYz1234P3';
const TRX = 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb';
const USDT_ETH = '0xdAC17F958D2ee523a2206206994597C13D831ec7';
const USDC_ARB = '0xaf88d065e77c8cC2239327C5EDb3A432268e5831';

function makeCtx({ evm = EVM_OK, tron = TRON, reply, server = 'ok' } = {}) {
  const calls = [];
  const reports = [];
  const window = {
    gromWallet: evm ? { state: () => ({ accounts: [], account: evm }) } : undefined,
  };
  const ctx = {
    window,
    console: { warn() {}, log() {} },
    URLSearchParams, AbortController, setTimeout, clearTimeout, Promise, Number, String, JSON, BigInt, Date, Array, Object,
    localStorage: { getItem: () => null },
    location: { origin: 'https://grom.exchange' },
    URL,
    fetch: async (url) => {
      calls.push(String(url));
      const viaGrom = String(url).startsWith('/api/swap/lifi-x/');
      /* server: 'ok' answers like GROM (x-grom-lifi), 'nokey' → 503, 'old' → an older server without the route */
      if (viaGrom && server === 'nokey') return { ok: false, status: 503, headers: { get: (h) => (h === 'x-grom-lifi' ? '1' : null) }, text: async () => '{}', json: async () => ({}) };
      if (viaGrom && server === 'old') return { ok: false, status: 404, headers: { get: () => null }, text: async () => 'Not found', json: async () => ({}) };
      const r = reply ? reply(String(url)) : { status: 200, body: { estimate: { toAmount: '1' }, action: {} } };
      const text = typeof r.body === 'string' ? r.body : JSON.stringify(r.body);
      return {
        ok: r.status >= 200 && r.status < 300, status: r.status,
        headers: { get: (h) => (h === 'x-grom-lifi' && viaGrom ? '1' : null) },
        text: async () => text, json: async () => JSON.parse(text),
      };
    },
    gwTx: (_k, _v, f) => f,
    gwToast() {},
    gromReportIssue: (x) => reports.push(x),
    gwSwapSlippageFraction: () => 0.005,
    gwAmtToBaseUnits: (n, d) => BigInt(Math.round(Number(n) * 10 ** d)),
    gwTronSavedAddr: () => tron,
    gwResolveEvmToken: (cid, sym) => {
      if (Number(cid) === 1 && sym === 'USDT') return { address: USDT_ETH, decimals: 6 };
      if (Number(cid) === 42161 && sym === 'USDC') return { address: USDC_ARB, decimals: 6 };
      return null;
    },
    gwTronResolveToken: (sym) => (sym === 'TRX' ? { address: TRX, decimals: 6, isNative: true } : null),
    gwLifiAdvancedQuote: async () => null,
    gwTryBackendLifiQuote: async () => null,
  };
  vm.createContext(ctx);
  vm.runInContext(`
    const GW_TRON_CHAIN_ID = 728126428;
    const GW_LIFI_SOL_CHAIN = 1151111081099710;
    const GW_LIFI_BTC_CHAIN_ID = 20000000000001;
    const GW_LIFI_QUOTE_DUMMY = '0x0000000000000000000000000000000000000001';
    const GW_LIFI_ZERO = '0x0000000000000000000000000000000000000000';
    const GW_META_NATIVE = '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE';
    const GW_LIFI_ENDPOINT = 'https://li.quest/v1';
    const GW_LIFI_INTEGRATOR = 'grom-exchange';
    const GW_LIFI_FEE_PCT = 0.002;
    const GW_LIFI_FEE_ADDR = '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5';
    const GW_OC_SWAP = { 1: { native: 'ETH', tokens: {}, decimals: {} }, 42161: { native: 'ETH', tokens: {}, decimals: {} } };
    ${feeBlock}
    ${quoteBlock}
    this.gwLifiQuote = gwLifiQuote;
    this.gwLifiIsFeeConfigErr = gwLifiIsFeeConfigErr;
    this.gwBridgeEvmDest = gwBridgeEvmDest;
    this.gwBridgeAssertOwnEvmDest = gwBridgeAssertOwnEvmDest;
  `, ctx);
  return { ctx, calls, reports, window };
}
const qp = (url) => Object.fromEntries(new URL(url, 'https://grom.exchange').searchParams);
const path = (url) => new URL(url, 'https://grom.exchange').pathname;

test('fee error = only LI.FI fee message; other 1011 validation errors are not fee errors', () => {
  const { ctx } = makeCtx();
  const f = ctx.gwLifiIsFeeConfigErr;
  assert.equal(f(400, { code: 1011, message: "The integrator 'x' is not configured for collecting fees" }), true);
  assert.equal(f(400, '{"message":"... not configured for collecting fees ...","code":1011}'), true);
  assert.equal(f(502, { code: 'lifi_fee_unavailable' }), true);
  assert.equal(f(400, { code: 1011, message: 'Invalid toAddress: TWDv…' }), false);
  assert.equal(f(400, '{"message":"Invalid fromAddress: 0x118c…","code":1011}'), false);
  assert.equal(f(404, '{"message":"No available quotes for the requested transfer","code":1002}'), false);
});

test('Tron → Ethereum: asked through the GROM server, coins go to the user’s own EVM wallet', async () => {
  const { ctx, calls } = makeCtx();
  await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 488.759462, account: TRON });
  assert.equal(calls.length, 1);
  assert.equal(path(calls[0]), '/api/swap/lifi-x/quote');
  const p = qp(calls[0]);
  assert.equal(p.fromAddress, TRON);
  assert.equal(p.toAddress, EVM_OK);
  assert.equal(p.fee, undefined, 'the server sets the fee itself');
  assert.equal(p.integrator, undefined);
});

test('server without a LI.FI key or an older server: li.quest directly, fee kept', async () => {
  for (const server of ['nokey', 'old']) {
    const { ctx, calls } = makeCtx({ server });
    await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 488.759462, account: TRON });
    assert.equal(calls.length, 2, server);
    assert.equal(path(calls[0]), '/api/swap/lifi-x/quote');
    assert.match(calls[1], /^https:\/\/li\.quest\/v1\/quote\?/);
    const p = qp(calls[1]);
    assert.equal(p.toAddress, EVM_OK);
    assert.equal(p.fee, '0.002');
    assert.equal(p.feeAddress, '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5');
    assert.equal(p.integrator, 'grom-exchange');
  }
});

test('visitor limit on the GROM server (429): no li.quest call, rate-limit state', async () => {
  const { ctx, calls, window } = makeCtx({ reply: () => ({ status: 429, body: { message: 'Too many requests' } }) });
  const q = await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 10, account: TRON });
  assert.equal(q, null);
  assert.equal(calls.length, 1);
  assert.equal(window.__gwBridgeQuoteErr, 'rate-limit');
});

test('Tron → EVM without a connected EVM wallet: no request, «connect an EVM wallet» flag', async () => {
  const { ctx, calls, window } = makeCtx({ evm: '' });
  const q = await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 10, account: TRON });
  assert.equal(q, null);
  assert.equal(calls.length, 0);
  assert.equal(window.__gwBridgeNeedEvmDest?.toCid, 1);
});

test('LI.FI «Invalid toAddress» (1011) is reported as a rejected route, not as a fee problem', async () => {
  const { ctx, calls, reports, window } = makeCtx({
    reply: () => ({ status: 400, body: { message: 'Invalid toAddress: TWDvX', code: 1011 } }),
  });
  const q = await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 10, account: TRON });
  assert.equal(q, null);
  assert.equal(calls.length, 1);
  assert.notEqual(window.__gwBridgeQuoteErr, 'lifi-fee-unavailable');
  assert.equal(reports.length, 1);
  assert.equal(reports[0].action, 'lifi_quote_rejected');
  assert.match(reports[0].message, /Invalid toAddress/);
});

test('real fee misconfig stays terminal: no second request without the fee', async () => {
  const { ctx, calls, reports, window } = makeCtx({
    reply: () => ({ status: 400, body: { message: "The integrator 'grom-exchange' is not configured for collecting fees", code: 1011 } }),
  });
  const q = await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 10, account: TRON });
  assert.equal(q, null);
  assert.equal(calls.length, 1);
  assert.equal(window.__gwBridgeQuoteErr, 'lifi-fee-unavailable');
  assert.equal(reports[0].action, 'lifi_fee_unavailable');
});

test('«no quotes» (1002) marks the bridge minimum for the hint', async () => {
  const { ctx, window } = makeCtx({
    reply: () => ({ status: 404, body: { message: 'No available quotes for the requested transfer', code: 1002 } }),
  });
  await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 20.29, account: TRON });
  assert.equal(window.__gwBridgeNoRoute?.fromCid, 728126428);
  assert.equal(window.__gwBridgeNoRoute?.toCid, 1);
});

test('Arbitrum → Tron: TRX go to the saved Tron address; without one no request is made', async () => {
  const a = makeCtx();
  await a.ctx.gwLifiQuote({ chainId: 42161, toChainId: 728126428, fromSym: 'USDC', toSym: 'TRX', amtNum: 6, account: EVM_OK });
  assert.equal(qp(a.calls[0]).toAddress, TRON);
  assert.equal(qp(a.calls[0]).fromAddress, EVM_OK);
  const b = makeCtx({ tron: '' });
  const q = await b.ctx.gwLifiQuote({ chainId: 42161, toChainId: 728126428, fromSym: 'USDC', toSym: 'TRX', amtNum: 6, account: EVM_OK });
  assert.equal(q, null);
  assert.equal(b.calls.length, 0);
});

test('before signing a Tron/Solana → EVM bridge the payout must be the user’s own wallet', () => {
  const { ctx } = makeCtx();
  assert.doesNotThrow(() => ctx.gwBridgeAssertOwnEvmDest({ action: { toChainId: 1, toAddress: EVM_OK.toUpperCase().replace('0X', '0x') } }, {}));
  assert.throws(() => ctx.gwBridgeAssertOwnEvmDest({ action: { toChainId: 1, toAddress: '0x1111111111111111111111111111111111111111' } }, {}), /receiving address/i);
  assert.throws(() => ctx.gwBridgeAssertOwnEvmDest({ action: { toChainId: 42161 } }, {}), /receiving address/i);
  assert.doesNotThrow(() => ctx.gwBridgeAssertOwnEvmDest({ action: { toChainId: 728126428, toAddress: TRON } }, {}));
  const none = makeCtx({ evm: '' });
  assert.equal(none.ctx.gwBridgeEvmDest(), '');
  assert.throws(() => none.ctx.gwBridgeAssertOwnEvmDest({ action: { toChainId: 1, toAddress: EVM_OK } }, {}), /receiving address/i);
});

test('the guard runs in both Tron and Solana bridge signing paths', () => {
  const tron = between('async function gwLifiExecTron(', 'window.gwLifiExecSolana = gwLifiExecSolana;');
  assert.ok(tron.indexOf('gwBridgeAssertOwnEvmDest(raw, quote)') > tron.indexOf('LiFi returned no Tron transaction'));
  assert.ok(tron.indexOf('gwBridgeAssertOwnEvmDest(raw, quote)') < tron.indexOf('tw.trx.sign('));
  const sol = between('async function gwLifiExecSolana(', 'async function gwLifiExecTron(');
  assert.ok(sol.indexOf('gwBridgeAssertOwnEvmDest(') > sol.indexOf('LiFi returned no Solana transaction'));
});

test('server: only the LI.FI fee message is a fee error; the admin shows a rejected route separately', async () => {
  const proxySrc = readFileSync(join(__dirname, '../src/liquidity/lifi-proxy.js'), 'utf8');
  const fn = proxySrc.slice(proxySrc.indexOf('const isFeeConfigErr'), proxySrc.indexOf('};', proxySrc.indexOf('const isFeeConfigErr')));
  assert.doesNotMatch(fn, /1011/);
  assert.match(fn, /not configured for collecting fees/);
  const { classifyIssue } = await import('../src/activity/classify.js');
  assert.equal(classifyIssue({ product: 'swap', action: 'lifi_quote_rejected', message: 'LiFi rejected the route (direct-lifi): Invalid toAddress: TWDv' }).cause, 'route_rejected');
  assert.equal(classifyIssue({ product: 'swap', action: 'lifi_fee_unavailable', message: 'GROM fee not configured on this LiFi route (direct-lifi)' }).cause, 'fee_unavailable');
  assert.notEqual(classifyIssue({ product: 'swap', action: 'swap_error', message: 'quote failed amount 10110000' }).cause, 'fee_unavailable');
  const { SWAP_ERROR_LABELS } = await import('../src/admin/analytics.js');
  assert.equal(SWAP_ERROR_LABELS.route_rejected, 'LiFi отклонил запрос маршрута');
});

test('new swap messages exist in all 7 languages', () => {
  const i18n = readFileSync(join(__dirname, '../../frontend/public/grom-i18n-extra.js'), 'utf8');
  for (const k of ['swap_fee_unavailable', 'swap_dest_mismatch', 'swap_bridge_min_amount', 'swap_bridge_wait', 'swap_need_evm_wallet']) {
    for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) assert.match(i18n, new RegExp(`EXTRA\\.${l}\\.${k} = "`), `${l}.${k}`);
  }
  assert.doesNotMatch(src, /No fee-ready bridge/);
});

test('paying with SOL: a network picked in «You receive» lists that network’s tokens (like TRON)', () => {
  const fn = between('function gwTkTargetsFor(', '/* Search across networks:');
  const SOL_CID = 1151111081099710;
  const run = (catalogChain) => {
    const ctx = {
      window: {
        __gwDsUserPickedFrom: { sym: 'SOL', nonevm: 'sol', chainId: SOL_CID },
        __gwLifiCatalog: {
          [SOL_CID]: { list: [{ sym: 'BONK', address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', decimals: 5 }] },
          42161: { list: [{ sym: 'ARB', address: '0x912CE59144191C1204E64559FE8253a0e49E6548', decimals: 18 }] },
        },
      },
      GW_DS_ASSETS: [], GW_NONEVM_CATALOG_CAP: 400, GW_TRON_CHAIN_ID: 728126428, GW_LIFI_SOL_CHAIN: SOL_CID,
      GW_TRON_TOKENS: {}, GW_TRON_DECIMALS: {},
      GW_SOL_TOKENS: { USDC: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v' }, GW_SOL_DECIMALS: { USDC: 6 },
      GW_SIM_SAME_CHAIN: { 42161: ['USDC', 'ETH'] },
      GW_OC_SWAP: { 42161: { native: 'ETH', tokens: { USDC: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831' }, decimals: { USDC: 6 } } },
      gwTkGetFromContext: () => ({ fromSym: 'SOL', chainId: SOL_CID, nonevm: 'sol' }),
      gwIsTronContext: (s, c) => Number(c) === 728126428,
      gwTkChainShort: (c) => String(c), gwTokenPopRank: () => 0, gwTkSortByVolume: () => 0,
      gwLifiPickToken: (c, s) => (Number(c) === 42161 && s === 'USDC' ? { address: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', decimals: 6 } : null),
      gwTkCrossChainRows: () => [],
      Set, Number, String, Object, Array,
    };
    vm.createContext(ctx);
    vm.runInContext(`${fn}\nthis.out = gwTkTargetsFor('SOL', ${catalogChain === null ? 'null' : catalogChain});`, ctx);
    return ctx.out;
  };
  const arb = run(42161);
  assert.ok(arb.same.length > 0);
  assert.ok(arb.same.every((r) => Number(r.chainId) === 42161), 'Arbitrum rows only');
  assert.equal(arb.same.find((r) => r.sym === 'USDC')?.address, '0xaf88d065e77c8cC2239327C5EDb3A432268e5831');
  const sol = run(SOL_CID);
  assert.ok(sol.same.every((r) => Number(r.chainId) === SOL_CID));
  const unknown = run(null);
  assert.ok(unknown.same.every((r) => Number(r.chainId) === SOL_CID), 'no network known → still the Solana list');
});

test('LI.FI 1001 (could not build the tx, e.g. empty wallet) shows a balance hint, not «try a larger amount»', async () => {
  const { ctx, window } = makeCtx({
    reply: () => ({ status: 422, body: { message: 'None of the available routes could successfully generate a tx', code: 1001 } }),
  });
  await ctx.gwLifiQuote({ chainId: 728126428, toChainId: 1, fromSym: 'TRX', toSym: 'USDT', amtNum: 400, account: TRON });
  assert.equal(window.__gwBridgeNoTx?.fromCid, 728126428);
  assert.equal(window.__gwBridgeNoTx?.toCid, 1);
  assert.match(src, /gwTx\('swap_bridge_no_tx'/);
  const i18n = readFileSync(join(__dirname, '../../frontend/public/grom-i18n-extra.js'), 'utf8');
  for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) assert.match(i18n, new RegExp(`EXTRA\\.${l}\\.swap_bridge_no_tx = "`));
});

test('«no route»: the page asks the GROM server for the current minimum once and shows it', async () => {
  const run = async (status, body) => {
    const calls = [];
    let refreshed = 0;
    const ctx = {
      window: {}, console: { warn() {} }, URL, Number, String, JSON, Date, Promise, Math, Object,
      location: { origin: 'https://grom.exchange' },
      setTimeout: (f) => { f(); return 0; }, gwTx: (_k, _v, f) => f, gromReportIssue() {},
      gwDsRefreshRate: () => { refreshed += 1; },
      fetch: async (u) => { calls.push(String(u)); return { ok: status === 200, status, json: async () => body }; },
    };
    vm.createContext(ctx);
    vm.runInContext(`const GW_TRON_CHAIN_ID = 728126428; const GW_LIFI_SOL_CHAIN = 1151111081099710; const GW_LIFI_BTC_CHAIN_ID = 20000000000001;
      const GW_LIFI_QUOTE_DUMMY = '0x0000000000000000000000000000000000000001'; ${feeBlock}
      this.p = gwBridgeProbeMin; this.g = gwBridgeMinGet; this.st = gwBridgeMinState; this.fmt = gwBridgeMinFmt;`, ctx);
    const url = `https://li.quest/v1/quote?fromChain=728126428&toChain=1&fromToken=${TRX}&toToken=0x0000000000000000000000000000000000000000&fromAmount=20290016&fromAddress=${TRON}&toAddress=${EVM_OK}&slippage=0.005&integrator=grom-exchange&order=RECOMMENDED&fee=0.002&feeAddress=0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5`;
    await ctx.p({ url, fromCid: 728126428, toCid: 1, fromSym: 'TRX', toSym: 'ETH' });
    return { ctx, calls, refreshed, url };
  };
  const ok = await run(200, { usd: 100, amount: 344.8275862 });
  assert.equal(ok.calls.length, 1);
  assert.equal(new URL(ok.calls[0], 'https://grom.exchange').pathname, '/api/swap/lifi-x/min');
  const q = new URL(ok.calls[0], 'https://grom.exchange').searchParams;
  assert.equal(q.get('toAddress'), EVM_OK);
  assert.equal(q.get('fromAmount'), '20290016');
  assert.equal(q.get('fee'), null, 'fee is the server’s business');
  assert.equal(ok.ctx.g(728126428, 1, 'trx', 'eth').usd, 100);
  assert.equal(ok.refreshed, 1);
  await ok.ctx.p({ url: ok.url, fromCid: 728126428, toCid: 1, fromSym: 'TRX', toSym: 'ETH' });
  assert.equal(ok.calls.length, 1, 'kept 30 min in the page too');
  const above = await run(200, { above: 150, amount: 517.24 });
  assert.equal(above.ctx.g(728126428, 1, 'TRX', 'ETH').above, 150);
  assert.equal(above.ctx.g(728126428, 1, 'TRX', 'ETH').amount, 517.24);
  const unknown = await run(200, { unknown: true });
  assert.equal(unknown.ctx.g(728126428, 1, 'TRX', 'ETH'), null);
  assert.equal(unknown.refreshed, 1, '«checking…» is repainted even when the minimum stays unknown');
  const limited = await run(429, {});
  assert.equal(limited.ctx.g(728126428, 1, 'TRX', 'ETH'), null);
  await limited.ctx.p({ url: limited.url, fromCid: 728126428, toCid: 1, fromSym: 'TRX', toSym: 'ETH' });
  assert.equal(limited.calls.length, 1, 'no immediate retry');
  const probeFn = feeBlock.slice(feeBlock.indexOf('async function gwBridgeProbeMin('), feeBlock.indexOf('try { window.gwBridgeMinGet'));
  assert.doesNotMatch(probeFn, /GW_LIFI_ENDPOINT|li\.quest|gwDsContractPriceUsd/, 'the page does not run the dollar ladder against li.quest');
  assert.match(src, /gwTx\('swap_bridge_min_known'/);
  const i18n = readFileSync(join(__dirname, '../../frontend/public/grom-i18n-extra.js'), 'utf8');
  for (const k of ['swap_bridge_min_known', 'swap_bridge_min_above']) {
    for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) assert.match(i18n, new RegExp(`EXTRA\\.${l}\\.${k} = ".*\\$\\{usd\\}`), `${l}.${k}`);
  }
});

test('two pairs one after another (Tron → X Layer, then ETH → TRX) are both checked; «checking» shows at once', async () => {
  const calls = [];
  const gates = [];
  const ctx = {
    window: {}, console: { warn() {} }, URL, Number, String, JSON, Date, Promise, Math, Object,
    location: { origin: 'https://grom.exchange' },
    setTimeout: (f) => { f(); return 0; }, gwTx: (_k, _v, f) => f, gromReportIssue() {}, gwDsRefreshRate() {},
    fetch: (u) => { calls.push(String(u)); return new Promise((r) => gates.push(() => r({ ok: true, status: 200, json: async () => ({ usd: 5, amount: 0.00327 }) }))); },
  };
  vm.createContext(ctx);
  vm.runInContext(`const GW_TRON_CHAIN_ID = 728126428; const GW_LIFI_SOL_CHAIN = 1151111081099710; const GW_LIFI_BTC_CHAIN_ID = 20000000000001;
    const GW_LIFI_QUOTE_DUMMY = '0x0000000000000000000000000000000000000001'; ${feeBlock}
    this.p = gwBridgeProbeMin; this.st = gwBridgeMinState; this.fmt = gwBridgeMinFmt;`, ctx);
  const a = ctx.p({ url: `https://li.quest/v1/quote?fromChain=728126428&toChain=196&fromAmount=20290016`, fromCid: 728126428, toCid: 196, fromSym: 'TRX', toSym: 'USDC' });
  assert.equal(ctx.st(728126428, 196, 'TRX', 'USDC').pending, true, 'pending before the first await');
  const b = ctx.p({ url: `https://li.quest/v1/quote?fromChain=1&toChain=728126428&fromAmount=1794280000000000`, fromCid: 1, toCid: 728126428, fromSym: 'ETH', toSym: 'TRX' });
  assert.equal(calls.length, 2, 'the second pair is not skipped while the first one is being checked');
  gates.forEach((g) => g());
  await Promise.all([a, b]);
  assert.equal(ctx.st(1, 728126428, 'ETH', 'TRX').usd, 5);
  assert.equal(ctx.fmt(431.2), '432', 'rounded up: enough to type in');
  assert.equal(ctx.fmt(0.0032689), '0.0033');
  assert.equal(ctx.fmt(1.1), '1.1');
  assert.equal(ctx.fmt(12.34), '12.4');
});
