// 12.12: owner's screenshot — 100 ETH on Ethereum, no balance line on the pay side and a live «Swap» button.
// A native coin's 0 is in nativeEth, not in the token list, so it never counted as a known balance. Now: a 0 that
// was really read is known (native and tokens, every network family); a failed read never leaves Swap live.
// Also: a language the user picked is never replaced by country detection, locale pages or a ?lang= link.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const I = fs.readFileSync(new URL('../../frontend/public/grom-i18n.js', import.meta.url), 'utf8');
const S = fs.readFileSync(new URL('../../frontend/public/grom-seo-i18n.js', import.meta.url), 'utf8');
const body = (src, name) => {
  const i = src.search(new RegExp(`(async )?function ${name}\\(`));
  assert.ok(i > 0, name);
  return src.slice(i, src.indexOf('\n}\n', i) + 2);
};

const META = { 1: { native: 'ETH' }, 56: { native: 'BNB' }, 137: { native: 'MATIC' }, 43114: { native: 'AVAX' }, 42161: { native: 'ETH' }, 5042: { native: 'USDC' } };
const make = (env) => new Function('env', `
  const GW_OC_CHAIN_META = env.META, GW_TRON_CHAIN_ID = 728126428, GW_LIFI_SOL_CHAIN = 1151111081099710;
  const GW_EXTRA_EVM_BY_ID = env.extra || {}, GW_SOL_TOKENS = { USDC: 'mintUSDC' };
  const window = env.win || {};
  const gwDsPickedFromContract = () => env.picked || null;
  const gwDsBalanceAccount = () => env.addr === undefined ? '0xabc' : env.addr;
  const gromFetchOnchainBalances = async () => env.b;
  const gwTronSavedAddr = () => env.tron || '';
  const gwTronFetchAllBalances = async () => env.rows;
  const gwSolPubkey = () => env.sol || '';
  const gwSolRpc = async (m) => { if (env.solFail) throw new Error('rpc'); return m === 'getBalance' ? { value: 0 } : { value: [] }; };
  const gwRpcTry = async () => { if (env.rpcFail) throw new Error('rpc'); return env.rpcHex || '0x0'; };
  const gwResolveEvmToken = (c, s) => ({ isNative: c === 5042 && s === 'USDC', address: '0x' + '1'.repeat(40), decimals: 18 });
  const padAddressData = (a) => a;
  ${['gwDsCheckFromZero', 'gwDsIsNativeOn', 'gwDsFromBalKnown'].map((n) => body(W, n)).join('\n')}
  return { gwDsCheckFromZero, gwDsIsNativeOn, gwDsFromBalKnown };`)({ META, ...env });

test('native ETH 0 on Ethereum is a known zero (the owner case)', async () => {
  const f = make({ b: { nativeEth: 0, tokens: { USDC: 0.006011 }, incomplete: false } });
  assert.equal(await f.gwDsCheckFromZero('ETH', 1), true);
  assert.equal((await f.gwDsFromBalKnown('ETH', 1)).state, 'known');
});

test('BNB, MATIC/POL, AVAX natives read the same way', async () => {
  const f = make({ b: { nativeEth: 0, tokens: {}, incomplete: false } });
  for (const [s, c] of [['BNB', 56], ['MATIC', 137], ['POL', 137], ['AVAX', 43114]]) {
    assert.equal(f.gwDsIsNativeOn(s, c), true, s);
    assert.equal(await f.gwDsCheckFromZero(s, c), true, s);
  }
  assert.equal(f.gwDsIsNativeOn('USDC', 1), false);
});

test('failed native read is not a zero and not known', async () => {
  const f = make({ b: { nativeEth: null, tokens: { USDC: 0 }, incomplete: true } });
  assert.equal(await f.gwDsCheckFromZero('ETH', 1), false);
  assert.equal((await f.gwDsFromBalKnown('ETH', 1)).state, 'failed');
});

test('a token read that worked counts even when another token failed', async () => {
  const f = make({ b: { nativeEth: 1, tokens: { USDC: 0 }, incomplete: true } });
  assert.equal(await f.gwDsCheckFromZero('USDC', 1), true);
  assert.equal((await make({ b: { nativeEth: 1, tokens: { USDC: 0 }, incomplete: true }, rpcFail: true }).gwDsFromBalKnown('DAI', 1)).state, 'failed');
});

test('extra networks and picked contracts: a working RPC read is known, a failed one is not', async () => {
  assert.equal((await make({ extra: { 5042: {} } }).gwDsFromBalKnown('USDC', 5042)).state, 'known');
  assert.equal((await make({ extra: { 5042: {} }, rpcFail: true }).gwDsFromBalKnown('USDC', 5042)).state, 'failed');
  assert.equal((await make({ picked: { address: '0xp', decimals: 18 } }).gwDsFromBalKnown('PEPE', 1)).state, 'known');
});

test('a token outside the network list (ETH on BSC) is read through the contract the swap uses', async () => {
  const f = make({ b: { nativeEth: 1, tokens: { USDT: 0 }, incomplete: false }, rpcHex: '0xde0b6b3a7640000' });
  const r = await f.gwDsFromBalKnown('ETH', 56);
  assert.equal(r.state, 'known');
  assert.equal(r.amt, 1);
  assert.equal((await make({ b: { nativeEth: 1, tokens: {} }, rpcFail: true }).gwDsFromBalKnown('ETH', 56)).state, 'failed');
});

test('Tron and Solana: known / failed / no account yet', async () => {
  const tron = 728126428, sol = 1151111081099710;
  assert.equal((await make({ tron: 'T1', rows: [] }).gwDsFromBalKnown('TRX', tron)).state, 'known');
  const bad = []; bad.unavailable = true;
  assert.equal((await make({ tron: 'T1', rows: bad }).gwDsFromBalKnown('TRX', tron)).state, 'failed');
  assert.equal((await make({}).gwDsFromBalKnown('TRX', tron)).state, 'na');
  const empty = []; empty.unavailable = true; empty.emptyAccount = true;
  assert.equal((await make({ tron: 'T1', rows: empty }).gwDsFromBalKnown('TRX', tron)).state, 'known', 'never-activated Tron address is a real 0');
  const tr = W.slice(W.indexOf('async function gwTronReadAllBalances('), W.indexOf('async function gwTronFetchNativeBalance('));
  assert.match(tr, /if \(answeredEmpty\) out\.emptyAccount = true;/);
  assert.equal((tr.match(/answeredEmpty = true;/g) || []).length, 2);
  const pk = 'x'.repeat(44);
  assert.equal((await make({ sol: pk }).gwDsFromBalKnown('SOL', sol)).state, 'known');
  assert.equal((await make({ sol: pk }).gwDsFromBalKnown('USDC', sol)).state, 'known');
  assert.equal((await make({ sol: pk, solFail: true }).gwDsFromBalKnown('SOL', sol)).state, 'failed');
  assert.equal((await make({}).gwDsFromBalKnown('SOL', sol)).state, 'na');
  assert.equal((await make({ addr: '' }).gwDsFromBalKnown('ETH', 1)).state, 'na');
});

test('swap button: loading / failed balance never leaves a live Swap', () => {
  const cta = body(W, 'gwUxCta');
  assert.match(cta, /const wait = m\.key === 'swap' && amtNow > 0 \? gwUxBalWait\(\) : null;/);
  assert.match(cta, /cta\.disabled = wait !== 'failed';/);
  assert.match(cta, /'balance-refresh'/);
  assert.ok(cta.indexOf('if (zero)') < cta.indexOf('const wait'), 'zero/short labels come first');
  const wait = body(W, 'gwUxBalWait');
  const run = (st, ctx = 'ETH|1|0xabc') => new Function('window', 'deps', `
    const { gwDsGetMode, gwDsFromBalCtx, gwDsRefreshBalancesDebounced } = deps; ${wait}; return gwUxBalWait();`)(
    { __gwDsFromBalState: st }, { gwDsGetMode: () => 'onchain', gwDsFromBalCtx: () => ctx, gwDsRefreshBalancesDebounced: () => {} });
  assert.equal(run(null), 'loading');
  assert.equal(run({ ctx: 'ETH|1|0xabc', state: 'failed' }), 'failed');
  assert.equal(run({ ctx: 'ETH|1|0xabc', state: 'known' }), null);
  assert.equal(run({ ctx: 'ETH|1|0xabc', state: 'na' }), null);
  assert.equal(run({ ctx: 'USDC|42161|0xabc', state: 'known' }), 'loading');
  const lbl = body(W, 'gwUxBalWaitLabel');
  const L = (lang, failed) => new Function('window', 'localStorage', 'navigator', `${lbl}; return gwUxBalWaitLabel(${failed});`)(
    { getGromLang: () => lang }, { getItem: () => null }, { language: lang });
  assert.equal(L('ru', false), 'Проверяем баланс…');
  assert.equal(L('ru', true), 'Баланс не загрузился · обновить');
  for (const l of ['es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id']) {
    assert.notEqual(L(l, false), L('en', false), l);
    assert.notEqual(L(l, true), L('en', true), l);
  }
});

test('balance line shows a read 0 and the state is stored per token/network/wallet', () => {
  const r = body(W, 'gwDsRefreshBalances');
  assert.match(r, /const kr = v > 0 \|\| zero \? \{ state: 'known', amt: 0 \} : await gwDsFromBalKnown\(from, fromCid\);/);
  assert.match(r, /if \(!\(v > 0\) && kr\.amt > 0\) \{\s*v = kr\.amt;/);
  assert.match(r, /window\.__gwDsFromBalState = \{ ctx: fromCtx, state: known \};/);
  assert.match(r, /window\.__gwDsFromBalState = null;/);
  assert.match(W, /cta\.dataset\.uxAction === 'balance-refresh'/);
});

test('the user\'s language pick wins over automatic language', () => {
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } };
  const si = I.indexOf('  function setLang(');
  const setLang = I.slice(si, I.indexOf('\n  }\n', si) + 4);
  const f = new Function('localStorage', 'document', 'window', `
    var SUPPORTED = ['ru','en','id']; function langSrc(){ return localStorage.getItem('grom_lang_src') || ''; }
    function applyI18n(){} function syncLangButtons(){}
    ${setLang}; return setLang;`)(ls, { documentElement: { lang: '', getAttribute: () => null } }, { dispatchEvent() {} });
  f('ru');
  assert.equal(store.grom_lang, 'ru'); assert.equal(store.grom_lang_src, 'user');
  f('id', true);
  assert.equal(store.grom_lang, 'ru', 'country/locale detection does not replace the pick');
  f('id');
  assert.equal(store.grom_lang, 'id', 'the user can still change it');
  const qi = S.indexOf('function applyLangFromQuery(');
  const q = S.slice(qi, S.indexOf('\n  }\n', qi));
  assert.match(q, /grom_lang_src'\) === 'user' && localStorage\.getItem\('grom_lang'\)\) return null;/);
  assert.match(S, /window\.setGromLang = function \(lng, auto\) \{\s*orig\(lng, auto\);/);
});
