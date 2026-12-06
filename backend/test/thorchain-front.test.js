// Swap page side of THORChain out of Tron (owner 06.12) and GROM's 0.20 % on SunSwap taken in TRX.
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
const AFF = 'thor14lk50mxr6s99qxgw0l4tt4rrku0uxt78jl2m7t';
const VAULT = 'TLy6cKtpkVGFT4jKEWnsPpDg41eL48Ci1w';
const TREASURY = 'TXSCoezBL9CJ2jD1cftS1XLV2T243E5jrS';
const USDT = 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t';
const hexOf = (a) => '41' + Buffer.from(a).toString('hex').slice(0, 40); // stable fake base58 → hex for the checks

function load(extra = {}) {
  const ctx = {
    window: {}, console, Number, String, Math, BigInt, Object, JSON, Date, Promise, TextEncoder, Array, URLSearchParams,
    GW_TRON_CHAIN_ID: 728126428, GW_LIFI_SOL_CHAIN: 1151111081099710, GW_LIFI_BTC_CHAIN_ID: 20000000000001,
    GW_TRON_ENERGY: { swap: 160000, approve: 100000, trc20: 65000, trc20New: 131000 }, GW_TRON_ENERGY_MARGIN: 1.1,
    GW_TRON_TOKENS: { TRX: null, USDT }, GW_TRON_DECIMALS: { USDT: 6 }, GW_TREASURY: { tron: TREASURY },
    gwTx: (_k, v, f) => f, gwToast() {}, gwMarkSwapWalletRequestDispatched() {},
    gwGasTokenUsdPrice: async () => 0.26, gwDsPriceUsd: async (s) => ({ USDT: 1, TRX: 0.26, SUN: 0.02 }[s] || 0),
    ...extra,
  };
  vm.createContext(ctx);
  const thor = between('const GW_THOR_AFFILIATE =', 'try {\n  window.gwAggQuoteThor');
  const fee = between('async function gwTronGromFeeSun(', 'async function gwTronWithSigningWeb()');
  vm.runInContext(thor + fee + (extra.__after || '') + '\nthis.api = { gwTronSunFeeWarn, gwVerifyThorFee, gwThorUnits, gwThorAssertTronTx, gwThorNetBetter, gwThorUserGasTrx, gwTronCallGasTrx, gwTronGromFeeSun, gwTronSendFeeTrx, GW_THOR_AFFILIATE, GW_THOR_BPS };', ctx);
  return ctx.api;
}
const tw = (over = {}) => ({ address: { toHex: hexOf }, ...over });
const memoHex = (m) => Buffer.from(m, 'utf8').toString('hex');

test('page and server use the same affiliate; a memo without it (or with another fee) is not executable', () => {
  const api = load();
  assert.equal(api.GW_THOR_AFFILIATE, AFF);
  assert.equal(api.GW_THOR_BPS, 20);
  assert.equal(api.gwVerifyThorFee({ _thor: { memo: `=:BSC.USDT:0xabc:1/1/0:${AFF}:20` } }), true);
  assert.equal(api.gwVerifyThorFee({ _thor: { memo: '=:BSC.USDT:0xabc:1/1/0:thor1other:20' } }), false);
  assert.equal(api.gwVerifyThorFee({ _thor: { memo: `=:BSC.USDT:0xabc:1/1/0:${AFF}:0` } }), false);
  assert.equal(api.gwVerifyThorFee({ _thor: { memo: '=:BSC.USDT:0xabc' } }), false);
  assert.match(src, /if \(\/\^thorchain\$\/i\.test\(name\) && q\._thor && typeof gwVerifyThorFee === 'function'\) return gwVerifyThorFee\(q\);/);
  assert.match(src, /if \(q\._thor\?\.memo && q\._thor\?\.inbound_address\) return true;/);
  const backend = fs.readFileSync(new URL('../src/liquidity/thorchain.js', import.meta.url), 'utf8');
  assert.match(backend, new RegExp(`'${AFF}'`));
});

test('THORChain 1e8 amounts convert to each token\'s decimals', () => {
  const api = load();
  assert.equal(api.gwThorUnits('467975256', 18), 4679752560000000000n, 'BSC USDT has 18 decimals');
  assert.equal(api.gwThorUnits('1889301600', 6), 18893016n, 'TRX 6 decimals');
  assert.equal(api.gwThorUnits('280626', 8), 280626n, 'BTC');
});

test('the built Tron tx must pay exactly the vault, the amount and the memo', () => {
  const api = load();
  const memo = `=:BSC.USDT:0xabc:1/1/0:${AFF}:20`;
  const trx = { raw_data: { data: memoHex(memo), contract: [{ type: 'TransferContract', parameter: { value: { to_address: hexOf(VAULT), amount: 18893016 } } }] } };
  api.gwThorAssertTronTx(tw(), trx, { vault: VAULT, memo, isTrx: true, units: 18893016n });
  assert.throws(() => api.gwThorAssertTronTx(tw(), trx, { vault: VAULT, memo, isTrx: true, units: 18893015n }), /amount/);
  assert.throws(() => api.gwThorAssertTronTx(tw(), trx, { vault: TREASURY, memo, isTrx: true, units: 18893016n }), /vault/);
  assert.throws(() => api.gwThorAssertTronTx(tw(), { ...trx, raw_data: { ...trx.raw_data, data: memoHex(memo + 'x') } }, { vault: VAULT, memo, isTrx: true, units: 18893016n }), /memo/);
  const data = 'a9059cbb' + hexOf(VAULT).slice(2).padStart(64, '0') + (10_000_000n).toString(16).padStart(64, '0');
  const usdt = { raw_data: { data: memoHex(memo), contract: [{ type: 'TriggerSmartContract', parameter: { value: { contract_address: hexOf(USDT), data } } }] } };
  api.gwThorAssertTronTx(tw(), usdt, { vault: VAULT, memo, isTrx: false, units: 10_000_000n, token: USDT });
  assert.throws(() => api.gwThorAssertTronTx(tw(), usdt, { vault: VAULT, memo, isTrx: false, units: 10_000_000n, token: TREASURY }), /token/);
});

test('route choice counts the TRX the wallet burns: THORChain wins a close race, loses a clearly worse one', async () => {
  const api = load();
  assert.equal(api.gwThorUserGasTrx('TRX'), 1.35);
  assert.ok(Math.abs(api.gwThorUserGasTrx('USDT') - 8.5) < 1e-9);
  assert.ok(Math.abs(api.gwTronCallGasTrx() - 17.95) < 1e-9);
  // 50 TRX → USDT: SunSwap 13.10 USDT minus 17.95 TRX ($4.67) vs THORChain 12.20 USDT minus 1.35 TRX ($0.35)
  assert.equal(await api.gwThorNetBetter({ thorOut: 12.2, otherOut: 13.1, thorGasTrx: 1.35, otherGasTrx: 17.95, amt: 50, fromSym: 'TRX', toSym: 'USDT' }), true);
  // 5000 TRX: THORChain 5 % worse — gas no longer decides
  assert.equal(await api.gwThorNetBetter({ thorOut: 1235, otherOut: 1300, thorGasTrx: 1.35, otherGasTrx: 17.95, amt: 5000, fromSym: 'TRX', toSym: 'USDT' }), false);
  assert.equal(await api.gwThorNetBetter({ thorOut: 4.6, otherOut: 0, thorGasTrx: 1.35, otherGasTrx: 17.95, amt: 18, fromSym: 'TRX', toSym: 'USDT' }), true, 'no other route');
});

test('SunSwap: GROM 0.20 % in TRX — of the TRX in, of the TRX out, or by price; sent to the treasury first', async () => {
  const api = load();
  assert.equal(await api.gwTronGromFeeSun({ fromSym: 'TRX', toSym: 'USDT', amtHuman: 100 }), 200000, '0.2 TRX');
  assert.equal(await api.gwTronGromFeeSun({ fromSym: 'USDT', toSym: 'TRX', amtHuman: 10, expectedOut: 38.4 }), 76800);
  assert.equal(await api.gwTronGromFeeSun({ fromSym: 'USDT', toSym: 'SUN', amtHuman: 13 }), 100000, '$13 → 50 TRX → 0.1 TRX');
  const sent = [];
  const wallet = tw({
    transactionBuilder: { sendTrx: async (to, amount) => ({ raw_data: { contract: [{ parameter: { value: { to_address: hexOf(to), amount } } }] } }) },
    trx: { sign: async (tx) => (sent.push(tx), { ...tx, txID: 'f1' }), sendRawTransaction: async () => ({ txid: 'f1' }) },
  });
  assert.equal(await api.gwTronSendFeeTrx({ tw: wallet, user: 'TUser', feeSun: 200000 }), 'f1');
  assert.equal(sent[0].raw_data.contract[0].parameter.value.to_address, hexOf(TREASURY));
  const swap = between('async function gwTronSwapExec(', 'const deadline = Math.floor');
  assert.ok(swap.indexOf('await gwTronSendFeeTrx(') > swap.indexOf('gwEnsureTronGasTopUp('), 'fee after the gas check, before the swap');
  assert.doesNotMatch(src, /async function gwTronSendFee\(/, 'the old never-called TRC-20 fee function is gone');
});

test('exec: a cached THORChain quote goes to THORChain (out of Tron and inside Tron), never to LI.FI or SunSwap', () => {
  assert.match(src, /if \(fromCid === TRX_ID && q0\?\._thor && typeof gwThorExecTron === 'function'\) \{\n\s+return await gwThorExecTron/);
  const same = between('// TRON same-chain — THORChain when the preview chose it', 'return await gwTronSwapExec({ fromSym, toSym, amtHuman: amtNum });');
  assert.match(same, /gwThorExecTron\(\{ quote: tq, fromSym, toSym, amtNum \}\)/);
  const exec = between('async function gwThorExecTron(', 'function gwThorUserGasTrx(');
  for (const step of ['gwThorFetchQuote(', 'gwVerifyThorFee(fq)', 'payout is not your address', 'gwTronAssertFee(', 'addUpdateData(', 'gwThorAssertTronTx(', 'tw.trx.sign(tx)']) {
    assert.ok(exec.includes(step), step);
  }
  assert.ok(exec.indexOf('gwThorAssertTronTx(') < exec.indexOf('tw.trx.sign(tx)'), 'checked before signing');
  assert.match(src, /bridgeName === 'thorchain-direct'\n\s+\? await fetch\(`\/api\/swap\/thor\/status\?txHash=/);
});

test('SunSwap warning: network fee above the swap names THORChain in Tron (from its minimum) and USDT in BSC', async () => {
  const now = Date.now();
  const tronMin = { at: now, fromCid: 728126428, toCid: 728126428, from: 'TRX', to: 'USDT', amount: 30.22 };
  const calls = [];
  const ctxFee = { energyLeft: 0, bandwidthLeft: 600, energyFeeSun: 100, bytesFeeSun: 1000, memoFeeSun: 1e6 };
  const extra = (bscQuote) => ({
    gwTronSavedAddr: () => 'TUser',
    gwTronFeeContext: async () => ctxFee,
    gwTronFeeTrx: (c, { energy = 0, txs = 1, memos = 0 } = {}) => (Math.ceil(energy * 1.1 - 1e-6) * 100
      + Math.max(0, txs * 350 - c.bandwidthLeft) * 1000 + memos * 1e6) / 1e6,
    gwTronFeeFmt: (x) => (x >= 10 ? String(Math.ceil(x * 10 - 1e-9) / 10) : String(Math.ceil(x * 100 - 1e-9) / 100)),
    gwBridgeMinFmt: (x) => (x >= 10 ? String(Math.ceil(x * 10 - 1e-9) / 10) : String(Math.ceil(x * 100 - 1e-9) / 100)),
    gwSwapSlippageFraction: () => 0.005,
    GW_TRON_ROUTER: 'TRouter',
    __bscQuote: bscQuote,
    __calls: calls,
    __after: `
gwThorAssetFor = async (cid, sym) => (Number(cid) === 56 && sym === 'USDT' ? 'BSC.USDT-0X55D3' : null);
gwAggQuoteThor = async (a) => { __calls.push(a); if (__bscQuote) return __bscQuote;
  window.__gwThorMin = { at: Date.now(), fromCid: 728126428, toCid: 56, from: 'TRX', to: 'USDT', amount: 4.42 }; return null; };
gwTronSunApproveNeeded = async () => true;
`,
  });
  // MAX 2.55 TRX → SunSwap: 17.6 TRX energy + 0.1 TRX bandwidth (2 txs, 600 free) + 0.2 % — more than the swap.
  const ctxWin = { __gwThorMin: { ...tronMin } };
  let api = load({ ...extra(null), window: ctxWin });
  const html = await api.gwTronSunFeeWarn({ from: 'TRX', to: 'USDT', amt: 2.549435, outAmt: 0.6678 });
  assert.match(html, /gw-tron-warn/);
  assert.match(html, /Tron network fee ≈ 17\.8 TRX \(\$4\.6\d?\) — more than the swap \(2\.55 TRX ≈ \$0\.66\)/);
  assert.match(html, /USDT in Tron via THORChain — from ≈ 30\.3 TRX, network fee ≈ 1\.35 TRX/);
  assert.match(html, /USDT in BSC via THORChain — from ≈ 4\.42 TRX, network fee ≈ 1\.35 TRX/);
  assert.equal(calls[0].toCid, 56);
  assert.equal(ctxWin.__gwThorMin.toCid, 728126428, 'the BSC probe must not overwrite the Tron minimum');
  // With a BSC quote the line shows what arrives.
  const q = { toAmount: 2368100000000000000n, outDecimals: 18, _thor: { memo: 'x', inbound_address: 'TVault' } };
  api = load({ ...extra(q), window: { __gwThorMin: { ...tronMin } } });
  assert.match(await api.gwTronSunFeeWarn({ from: 'TRX', to: 'USDT', amt: 10, outAmt: 2.6 }), /USDT in BSC via THORChain: ≈ 2\.3681 USDT, network fee ≈ 1\.35 TRX/);
  // Fee below the amount → no warning.
  api = load({ ...extra(q), window: { __gwThorMin: { ...tronMin } } });
  assert.equal(await api.gwTronSunFeeWarn({ from: 'TRX', to: 'USDT', amt: 25, outAmt: 6.5 }), '');
  // USDT → TRX with a first approve: ≈ 29 TRX of energy for 2 USDT (≈ 7.7 TRX) → warning, no BSC option.
  api = load({ ...extra(q), window: {} });
  const u = await api.gwTronSunFeeWarn({ from: 'USDT', to: 'TRX', amt: 2, outAmt: 7.6 });
  assert.match(u, /Tron network fee ≈ 29\.\d TRX/);
  assert.doesNotMatch(u, /BSC/);
});
