import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/* 24.12: three wallet confirmations and $0.50 of costs came as a surprise. The card names the steps and the costs,
 * a permission covers exactly one swap, and a wallet that can do both in one request gets one request. */
const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const cut = (from, to) => { const a = js.indexOf(from); const b = js.indexOf(to, a); assert.ok(a > 0 && b > a, from); return js.slice(a, b); };
const hash = '0x' + 'a'.repeat(64);
const me = '0x' + '1'.repeat(40);
function make(over = {}) {
  const env = {
    window: { __gwLastAggQuotes: null }, provider: null, op: null, allowance: 0n, bal: 1, native: false, updates: [],
    ...over,
  };
  const src = cut('const GW_ETH_WALLET_TIP_WEI', '/** Units for a reserve') + cut('/* ---- Swap plan (owner 24.12', 'try { Object.assign(window, { gwSwapOpGet, gwSwapPlanRefresh') + cut('function gwSwapErrorForUser(', 'try { window.gwSwapErrorForUser');
  const names = ['window', 'gwUxText', 'gwResolveEvmToken', 'GW_OC_SWAP', 'gwAmtToBaseUnits', 'gwChainGasSymbol', 'gwGasNativeBal', 'gwGasNativeUsdPrice',
    'gwGasLivePriceWei', 'gwErc20Allowance', 'gwActiveEvmProvider', 'gwGasSwapReserveUsd', 'gwUsesGasBalance', 'gwGasTokenUsdPrice', 'gwParseTxValueWei',
    'gwGasFindDonors', 'gwSwapOpGet', 'gwSwapOpUpdate', 'gwSwapWalletActionPending', 'gwTx', 'gwConnectedWalletLabel', 'gwUxEsc', 'gwNormalizeEvmTxForWallet',
    'gwGuardProviderTxParams', 'gwAddr', 'gwProviderRequestWithWake', 'document', 'GW_GAS_TOPUP_USD'];
  const api = new Function(...names, `${src};return { gwSwapPlanBuild, gwSwapOpSteps, gwSwapBusyMessage, gwSwapBatchSupported, gwSwapBatchRefused, gwSwapSendBatch, gwSwapErrorForUser };`)(
    env.window, (ru, en) => en, () => ({ address: '0x' + '2'.repeat(40), decimals: 6, isNative: env.native }), { 56: {}, 1: {} },
    (a, d) => BigInt(Math.round(Number(a) * 10 ** d)), () => 'BNB', async () => env.bal, async () => 500,
    async () => 1e9, async () => env.allowance, () => env.provider, () => 0.02, () => env.native, async () => 0,
    (v) => BigInt(v || 0), async () => [{ chainId: 1, px: 1500 }], () => env.op, (p) => { env.updates.push(p); Object.assign(env.op || {}, p); }, (o) => !!o?.walletRequestPending,
    (k, v) => 'Waiting in ' + v.wallet, () => 'Trust Wallet', String, (t) => ({ ...t, value: t.value || '0x0' }),
    (t) => { env.guarded = t; if (env.guardThrows) throw new Error('guard'); }, (a) => a.slice(2).padStart(64, '0'), (p, a) => p.request(a), { getElementById: () => null }, 1.25);
  return { env, api };
}
const quote = (value = '0x0') => ({ approvalAddress: '0x' + '3'.repeat(40), amountInUsd: 5, gasUsd: 0.02, _fromChainId: 56, transactionRequest: { to: '0x' + '3'.repeat(40), data: '0x12', value } });
const ask = { chainId: 56, fromSym: 'IDOL', toSym: 'ETH', amtNum: '10', account: me };

test('the plan names every wallet confirmation', async () => {
  const one = make({ allowance: 10n ** 30n });
  assert.deepEqual((await one.api.gwSwapPlanBuild({ ...ask, quote: quote() })).steps, ['swap']);
  const two = make();
  assert.deepEqual((await two.api.gwSwapPlanBuild({ ...ask, quote: quote() })).steps, ['approve', 'swap']);
  const three = make({ bal: 0 });
  assert.deepEqual((await three.api.gwSwapPlanBuild({ ...ask, quote: quote() })).steps, ['gas', 'approve', 'swap']);
  const native = make({ native: true });
  assert.deepEqual((await native.api.gwSwapPlanBuild({ ...ask, quote: quote('0x' + (10n * 10n ** 6n).toString(16)) })).steps, ['swap']);
});

test('the bridge fee attached to the request is counted in the costs', async () => {
  const { api } = make();
  const p = await api.gwSwapPlanBuild({ ...ask, quote: quote('0x' + (10n ** 15n).toString(16)) });
  assert.deepEqual(p.costs.map((c) => [c.k, Number(c.usd.toFixed(3))]), [['net', 0.02], ['bridge', 0.5]]);
  assert.equal(Math.round(p.pct * 10) / 10, 10.4);
  const gas = await make({ bal: 0 }).api.gwSwapPlanBuild({ ...ask, quote: quote() });
  assert.equal(gas.costs[0].k, 'topup');
});

test('the running swap shows the right step', () => {
  const { api } = make();
  const line = (op) => api.gwSwapOpSteps(op).map((x) => `${x.k}:${x.state}`).join(' ');
  const planSteps = ['gas', 'approve', 'swap'];
  assert.equal(line({ planSteps, purpose: 'gas_topup' }), 'gas:now approve:next swap:next');
  assert.equal(line({ planSteps, gasFunding: {}, signStep: 'approve' }), 'gas:done approve:now swap:next');
  assert.equal(line({ planSteps, gasFunding: {}, approvalHash: hash, approvalConfirmedAt: 1, signStep: 'swap' }), 'gas:done approve:done swap:now');
  assert.equal(line({ planSteps: null, signStep: 'approve' }), 'approve:now swap:next', 'a step the plan missed is added');
  assert.equal(line({ planSteps: ['swap'], hash }), 'swap:now');
});

test('the wallet is mentioned only when a request waits there', () => {
  const { api } = make();
  assert.match(api.gwSwapBusyMessage({ purpose: 'gas_topup', hash }), /Nothing to confirm now/);
  assert.match(api.gwSwapBusyMessage({ approvalPending: true }), /Nothing to confirm now/);
  assert.match(api.gwSwapBusyMessage({ hash }), /Nothing more/);
  assert.equal(api.gwSwapBusyMessage({ walletRequestPending: true }), 'Waiting in Trust Wallet');
});

test('one request only for a wallet that announces it', async () => {
  const caps = (answer) => make({ provider: { request: async () => answer } }).api.gwSwapBatchSupported(56, me);
  assert.equal(await caps({ '0x38': { atomic: { status: 'supported' } } }), true);
  assert.equal(await caps({ '0x38': { atomic: { status: 'ready' } } }), true);
  assert.equal(await caps({ '0x38': { atomic: { status: 'unsupported' } } }), false);
  assert.equal(await caps({ '0x1': { atomic: { status: 'supported' } } }), false);
  assert.equal(await make({ provider: { request: async () => { throw new Error('no'); } } }).api.gwSwapBatchSupported(56, me), false);
  const asked = [];
  const wc = { isWalletConnect: true, session: { namespaces: { eip155: { methods: ['eth_sendTransaction'] } } }, request: async (a) => { asked.push(a); } };
  assert.equal(await make({ provider: wc }).api.gwSwapBatchSupported(56, me), false);
  assert.equal(asked.length, 0, 'a WalletConnect wallet is not asked for a method outside its session');
});

test('the single request is all-or-nothing, permits the exact amount and holds the lock until a hash', async () => {
  const seen = [];
  const { env, api } = make({ op: { id: 1 } });
  const provider = { request: async (a) => { seen.push(a); if (a.method === 'wallet_sendCalls') return { id: '0xid' }; return { status: 200, receipts: [{ status: '0x1', transactionHash: hash }] }; } };
  const tx = { to: '0x' + '3'.repeat(40), data: '0x99', value: '0x0' };
  assert.equal(await api.gwSwapSendBatch(provider, { chainId: 56, account: me, token: '0x' + '2'.repeat(40), spender: tx.to, amount: 1234n, tx }), hash);
  const p = seen[0].params[0];
  assert.equal(p.atomicRequired, true); assert.equal(p.calls.length, 2); assert.equal(p.chainId, '0x38');
  assert.equal(p.calls[0].data, '0x095ea7b3' + tx.to.slice(2).padStart(64, '0') + (1234).toString(16).padStart(64, '0'));
  assert.deepEqual(env.updates, [{ walletResultUnknown: true, batchId: '0xid' }, { walletResultUnknown: false }]);
  const bad = make({ op: { id: 1 }, guardThrows: true });
  let sent = 0;
  await assert.rejects(bad.api.gwSwapSendBatch({ request: async () => { sent++; } }, { chainId: 56, account: me, token: me, spender: me, amount: 1n, tx }));
  assert.equal(sent, 0, 'the amount check runs before the wallet');
  const rev = make({ op: { id: 1 } });
  await assert.rejects(rev.api.gwSwapSendBatch({ request: async (a) => (a.method === 'wallet_sendCalls' ? { id: '1' } : { status: 500 }) }, { chainId: 56, account: me, token: me, spender: me, amount: 1n, tx }), /reverted/);
});

test('a refusal of the format falls back; a refusal by the person does not', () => {
  const { api } = make();
  for (const code of [5750, 5700, 4200, -32601]) assert.equal(api.gwSwapBatchRefused({ code }), true);
  assert.equal(api.gwSwapBatchRefused({ code: 4001, message: 'User rejected the request' }), false);
  assert.match(js, /eth_sendtransaction\|/); assert.match(js, /wallet_sendcalls\|eth_sendtransaction/);
});

test('swap permissions are for the exact amount', () => {
  const calls = js.match(/await gwErc20ApproveMax\([^;]*\);/g);
  assert.ok(calls.length >= 5);
  for (const c of calls) assert.match(c, /, true\);$/, c);
});

test('errors reach the person as one plain sentence', () => {
  const { api } = make();
  const say = (m) => api.gwSwapErrorForUser(m, m, 'BNB');
  assert.match(say('You cancelled the transaction in your wallet'), /Nothing was sent/);
  assert.match(say('Not enough BNB to cover swap + gas'), /Not enough BNB/);
  assert.match(say('Swap failed: Quote refresh failed — will not sign stale calldata'), /price has moved/);
  assert.match(say('Swap failed: Swap would revert on-chain — try a smaller amount or another pair'), /smaller amount/);
  assert.match(say('Refusing to sign: wallet would send 3.5 ETH but swap is 0.003'), /did not match/);
  assert.match(say('Switch your wallet to BSC — fee is paid in BNB, not ETH'), /to BSC and/);
  assert.match(say('Result unknown — check wallet Activity. Do not tap Swap again until confirmed.'), /do not repeat/);
  assert.equal(say('Газ ещё в пути.'), 'Газ ещё в пути.');
});

test('30.12: steps without fees; one confirmation has no block; money warnings keep a line', () => {
  const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  const code = src.slice(src.indexOf('function gwSwapPlanPaint('), src.indexOf('/** Count and price the steps for the quote on screen;'));
  const run = (plan) => {
    let box = null;
    const cost = { textContent: '' };
    const route = { nextSibling: null, parentNode: { insertBefore: (el) => { box = el; } } };
    const document = { getElementById: (id) => (id === 'gwDsRoute' ? route : id === 'gwDsCostVal' ? cost : null), createElement: () => ({}) };
    new Function('document', 'gwSwapOpGet', 'gwPlanUsd', 'gwTrustPreviewNote', 'gwUxEsc', 'gwUxText', 'gwTokenGasLine', 'gwSwapPlanStepName', 'GW_PLAN_WARN_PCT', 'GW_GAS_TOPUP_USD', 'plan',
      code + ';gwSwapPlanPaint(plan);')(document, () => null, (n) => '≈ $' + n.toFixed(2), () => '', String, (_ru, en) => en, () => 'no ETH for gas', (k) => k, 20, 0.5, plan);
    return { html: box?.innerHTML || '', cost: cost.textContent };
  };
  const base = { key: '1|ETH|USDC|1', steps: ['swap'], known: true, total: 0.32, pct: 7.5, gasSym: 'ETH' };
  assert.deepEqual(run(base), { html: '', cost: '≈ $0.32' });
  const two = run({ ...base, steps: ['approve', 'swap'] });
  assert.match(two.html, /<i data-k="approve">1<\/i>approve<em><\/em><i data-k="swap">2<\/i>swap/);
  assert.match(two.html, /Wallet confirmations: 2/);
  assert.doesNotMatch(two.html, /\$|Fees/, 'the fee is only in the details');
  assert.equal(two.cost, '≈ $0.32');
  assert.match(run({ ...base, pct: 28 }).html, /Fees are noticeable/);
  assert.match(run({ ...base, steps: ['gas', 'swap'] }).html, /Gas top-up: ≈ \$0\.50 in ETH/);
  assert.match(run({ ...base, ethShort: {} }).html, /no ETH for gas/);
});

test('30.12: the green check mark stands at the executed route, not at the first answer', () => {
  const at = js.indexOf('const cmp = [');
  const code = js.slice(at, js.indexOf(".join(' · ');", at) + 13);
  const q = (aggregator, toAmount) => ({ aggregator, toAmount });
  const first = q('KyberSwap', 4137335), velora = q('Paraswap', 4192406), lifi = q('LiFi', 4173159);
  const html = new Function('winner', 'useQuotes', 'decFor', code + ';return cmp;')(velora, [first, velora, lifi], () => 6);
  assert.match(html, /^<span class="agg win">✓ Paraswap 4\.192406<\/span> · <span class="agg">KyberSwap/);
  assert.equal(html.match(/✓/g).length, 1);
  assert.equal(html.match(/class="agg/g).length, 3, 'nobody is listed twice');
});

test('30.12: CoWSwap is not asked and not listed: GROM cannot run a swap through it', () => {
  assert.doesNotMatch(js, /cow\.fi|cowswap|gwAggQuoteCow|\/cow\/i/i);
});
