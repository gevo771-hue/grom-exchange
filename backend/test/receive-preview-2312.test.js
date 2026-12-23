import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* 23.12: ETH → POPCAT / BONK / JUP without a Solana wallet said «no route» although the route exists. */
const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const fn = (name) => { const m = src.match(new RegExp(`\\n(?:async )?function ${name}\\(`)); assert.ok(m, name); return src.slice(m.index, src.indexOf('\n}\n', m.index) + 2); };
const SOL = 1151111081099710;
const TRON = 728126428;
const POPCAT = '7GCihgDB8fe6KNjn2MYtkzZcRjQy3t9GHdC8uHYmW2hr';

function ctx({ reply, sol = '' } = {}) {
  const calls = [];
  const names = ['gwLifiEnsureChainTokens', 'gwResolveEvmToken', 'gwSolResolveToken', 'gwTronResolveToken', 'gwAmtToBaseUnits',
    'GW_LIFI_QUOTE_DUMMY', 'gwSwapSlippageFraction', 'GW_META_NATIVE', 'GW_LIFI_SOL_CHAIN', 'GW_TRON_CHAIN_ID', 'fetch', 'window', 'localStorage', 'gwSolPubkey', 'gwTronSavedAddr'];
  const api = new Function(...names, fn('gwDsRecvPreview') + fn('gwLifiCoinOk') + fn('gwDsRecvAddrMissing')
    + 'return { gwDsRecvPreview, gwLifiCoinOk, gwDsRecvAddrMissing };')(
    async () => [], (c) => (c === 1 ? { address: '0x0000000000000000000000000000000000000000', decimals: 18 } : null),
    () => ({ mint: POPCAT, decimals: 9 }), () => ({ address: 'TUPM7K8REVzD2UdV4R5fe5M8XbnR2DdoJ6', decimals: 18 }), () => 100000000000000000n,
    '0x0000000000000000000000000000000000000001', () => 0.005, '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE', SOL, TRON,
    async (u) => { calls.push(String(u)); return reply(); }, {}, { getItem: () => null }, () => sol, () => '');
  return { ...api, calls };
}
const ok = (toToken) => ({ ok: true, status: 200, json: async () => ({ action: { toToken }, estimate: { toAmount: '6579729866690' }, transactionRequest: { data: '0xdead' } }) });

test('price without an address is numbers only — no transaction leaves the function', async () => {
  const c = ctx({ reply: () => ok({ address: POPCAT, decimals: 9 }) });
  const r = await c.gwDsRecvPreview({ fromCid: 1, toCid: SOL, from: 'ETH', to: 'POPCAT', amtStr: '0.1' });
  assert.deepEqual(Object.keys(r), ['out']);
  assert.ok(Math.abs(r.out - 6579.72986669) < 1e-6);
  assert.match(c.calls[0], /^\/api\/swap\/lifi-x\/quote\?/);
});

test('a route that delivers another coin is refused', async () => {
  const c = ctx({ reply: () => ok({ address: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb', decimals: 6 }) });
  assert.deepEqual(await c.gwDsRecvPreview({ fromCid: 1, toCid: TRON, from: 'ETH', to: 'HTX', amtStr: '0.1' }), { out: 0, noRoute: true });
  const q = (address) => ({ action: { toToken: { address } } });
  assert.equal(c.gwLifiCoinOk(q('0xDAC17F958D2ee523a2206206994597C13D831ec7'), '0xdac17f958d2ee523a2206206994597c13d831ec7'), true);
  assert.equal(c.gwLifiCoinOk(q('0x0000000000000000000000000000000000000000'), '0xEeeeeEeeeEeEeeEeEeEeeEEEeeeeEeeeeeeeEEeE'), true);
  assert.equal(c.gwLifiCoinOk(q('T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb'), 'TUPM7K8REVzD2UdV4R5fe5M8XbnR2DdoJ6'), false);
});

test('only an EVM → Solana / Tron pair without an address uses the preview', () => {
  const none = ctx({});
  assert.equal(none.gwDsRecvAddrMissing(1, SOL), true);
  assert.equal(none.gwDsRecvAddrMissing(1, TRON), true);
  assert.equal(none.gwDsRecvAddrMissing(1, 8453), false);
  assert.equal(none.gwDsRecvAddrMissing(SOL, TRON), false);
  assert.equal(ctx({ sol: '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM' }).gwDsRecvAddrMissing(1, SOL), false);
});

test('the preview keeps Swap locked; the signing path still refuses a pair without an address', () => {
  const a = src.indexOf('if (pv.out > 0) {');
  const block = src.slice(a, src.indexOf('recvMissing = !pv.noRoute', a));
  assert.match(block, /gwDsSetQuoteExecReady\(false, hint\)/);
  assert.match(block, /__gwLastAggQuotes = null/);
  assert.match(fn('gwLifiQuote'), /if \(!okDest\) return null;/);
  assert.match(fn('gwLifiQuote'), /if \(!gwLifiCoinOk\(j, outAddr\)\)/);
});

test('search robots are not written to swap errors', () => {
  const routes = readFileSync(new URL('../src/activity/routes.js', import.meta.url), 'utf8');
  assert.match(routes, /deviceFromUa\(req\.headers\?\.\['user-agent'\]\) === 'bot'\) return res\.json/);
});
