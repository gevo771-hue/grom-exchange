// Tron / Solana network fees before signing (owner 06.12: «проверь, чтобы во всех сетях корректно работала
// оплата газа» → «делай»). Tron fees burn TRX for energy: SunSwap ≈ 157k energy ≈ 15.7 TRX at 100 sun.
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
const consts = between('/* Tron (owner 06.12', 'function gwGasUiRu()');
const tron = between('/** Live TRON costs for `user`', 'try { window.gwEnsureTronGasTopUp');

function harness({ trx = 0, energyLeft = 0, bandwidthLeft = 0, allowance = 10n ** 30n, constEnergy = null, extra = {} } = {}) {
  const calls = { fetch: [] };
  const tw = {
    trx: {
      getChainParameters: async () => [{ key: 'getEnergyFee', value: 100 }, { key: 'getTransactionFee', value: 1000 }, { key: 'getMemoFee', value: 1000000 }],
      getAccountResources: async () => ({ EnergyLimit: energyLeft, EnergyUsed: 0, freeNetLimit: bandwidthLeft, freeNetUsed: 0 }),
      getBalance: async () => trx * 1e6,
    },
    contract: () => ({ at: async () => ({ allowance: () => ({ call: async () => allowance }) }) }),
  };
  const ctx = {
    window: {}, console, Number, String, Math, BigInt, Object, JSON, Date, AbortSignal,
    localStorage: { getItem: () => 'ru' },
    GW_TRON_TOKENS: { USDT: 'TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t' }, GW_TRON_DECIMALS: { USDT: 6 }, GW_TRON_ROUTER: 'TKzxdSv2FZKQrEqkKVgp5DcwEXBEKMg2Ax',
    GW_TRON_FULL_HOSTS: ['https://tron-rpc.publicnode.com'],
    gwTx: (_k, _v, fallback) => fallback,
    gwTronFetchAllBalances: async () => [{ sym: 'TRX', amt: trx }],
    gwTronEnsureReadWeb: async () => tw,
    fetch: async (url, init) => {
      calls.fetch.push({ url, body: JSON.parse(init.body) });
      return { json: async () => (constEnergy ? { result: { result: true }, energy_used: constEnergy } : { result: {} }) };
    },
    ...extra,
  };
  vm.createContext(ctx);
  vm.runInContext(consts + tron + '\nthis.api = { gwTronFeeTrx, gwTronFeeFmt, gwEnsureTronGasTopUp, gwEnsureTronFeeForTx, gwTronMaxReserveTrx, GW_SOL_GAS_MIN_SOL, GW_SOL_MAX_RESERVE_SOL };', ctx);
  return { api: ctx.api, tw, calls };
}

test('energy is paid in TRX after free energy and bandwidth; numbers match TronGrid estimates', () => {
  const { api } = harness();
  const prices = { energyFeeSun: 100, bytesFeeSun: 1000, memoFeeSun: 1000000 };
  assert.equal(api.gwTronFeeTrx({ ...prices, energyLeft: 0, bandwidthLeft: 0 }, { energy: 160000, txs: 1 }), 17.95, '176k energy + 350 bytes');
  assert.equal(api.gwTronFeeTrx({ ...prices, energyLeft: 0, bandwidthLeft: 600 }, { energy: 160000, txs: 1 }), 17.6, 'free bandwidth covers the bytes');
  assert.equal(api.gwTronFeeTrx({ ...prices, energyLeft: 500000, bandwidthLeft: 600 }, { energy: 160000, txs: 1 }), 0, 'staked energy pays it all');
  assert.equal(api.gwTronFeeTrx({ ...prices, energyLeft: 0, bandwidthLeft: 0 }, { energy: 0, txs: 1, memos: 1 }), 1.35, 'TRX transfer with a memo');
  assert.equal(api.gwTronFeeFmt(15.62), '15.7');
  assert.equal(api.gwTronFeeFmt(1.351), '1.36');
});

test('USDT → TRX with 3 TRX stops before the wallet and names the TRX needed (approve + swap ≈ 28.6 TRX)', async () => {
  const { api, tw } = harness({ trx: 3, allowance: 0n });
  await assert.rejects(api.gwEnsureTronGasTopUp({ fromSym: 'USDT', user: 'TUser', tw, amtHuman: 10 }), (e) => {
    assert.equal(e.code, 'GAS_TRON_FEE');
    assert.match(e.message, /About 29\.3 TRX is needed for Tron network fees; the wallet has 3 TRX/);
    return true;
  });
  const ok = harness({ trx: 40, allowance: 0n });
  assert.equal((await ok.api.gwEnsureTronGasTopUp({ fromSym: 'USDT', user: 'TUser', tw: ok.tw, amtHuman: 10 })).ok, true);
  // Allowance already given: swap only.
  const approved = harness({ trx: 18, allowance: 10n ** 12n });
  assert.equal((await approved.api.gwEnsureTronGasTopUp({ fromSym: 'USDT', user: 'TUser', tw: approved.tw, amtHuman: 10 })).ok, true);
});

test('TRX → USDT at full balance asks to lower the amount, keeping the energy on the wallet', async () => {
  const { api, tw } = harness({ trx: 20.29 });
  await assert.rejects(api.gwEnsureTronGasTopUp({ fromSym: 'TRX', user: 'TUser', tw, amtHuman: 20.29 }), (e) => {
    assert.match(e.message, /About 18 TRX is needed for Tron network fees\. Lower the amount to ≈ 2\.34 TRX/);
    return true;
  });
  assert.equal((await api.gwEnsureTronGasTopUp({ fromSym: 'TRX', user: 'TUser', tw, amtHuman: 2 })).ok, true);
});

test('bridge out of Tron: dry run of the prebuilt contract call; a plain transfer + memo needs ≈ 1.35 TRX', async () => {
  const call = { raw_data: { contract: [{ type: 'TriggerSmartContract', parameter: { value: { owner_address: '41aa', contract_address: '41bb', data: 'abcd', call_value: 0 } } }] } };
  const h = harness({ trx: 5, constEnergy: 64285 });
  await assert.rejects(h.api.gwEnsureTronFeeForTx({ tw: h.tw, user: 'TUser', tronTx: call, fromSym: 'USDT', amtNum: 10 }), /About 7\.43 TRX/);
  assert.equal(h.calls.fetch[0].body.data, 'abcd', 'the same calldata is dry-run');
  // LI.FI txs carry base58 addresses: the dry run must say visible: true.
  const lifi = { visible: true, raw_data: { contract: [{ type: 'TriggerSmartContract', parameter: { value: { owner_address: 'TWDv1MQP7eWVJDsTGKrbEt4aXo2wjQP3F1', contract_address: 'TU3ymitEKCWQFtASkEeHbnRdAszHSJpPcU', data: '02631b09', call_value: 450000000 } } }] } };
  const near = harness({ trx: 470, constEnergy: 161490, bandwidthLeft: 600 });
  assert.equal((await near.api.gwEnsureTronFeeForTx({ tw: near.tw, user: 'TUser', tronTx: lifi, fromSym: 'TRX', amtNum: 450 })).needTrx, 17.7639);
  assert.equal(near.calls.fetch[0].body.visible, true);
  // Dry run impossible → measured 200k-energy call, not LI.FI's 715k figure.
  const blind = harness({ trx: 30 });
  assert.equal((await blind.api.gwEnsureTronFeeForTx({ tw: blind.tw, user: 'TUser', tronTx: lifi, fromSym: 'USDT', amtNum: 10, quote: { estimate: { gasCosts: [{ estimate: 715000 }] } } })).needTrx, 22.35);
  const transfer = { raw_data: { data: '3d3a', contract: [{ type: 'TransferContract', parameter: { value: {} } }] } };
  const t = harness({ trx: 400 });
  await assert.rejects(t.api.gwEnsureTronFeeForTx({ tw: t.tw, user: 'TUser', tronTx: transfer, fromSym: 'TRX', amtNum: 400 }), /Lower the amount to ≈ 398\.65 TRX/);
  assert.equal((await t.api.gwEnsureTronFeeForTx({ tw: t.tw, user: 'TUser', tronTx: transfer, fromSym: 'TRX', amtNum: 398 })).ok, true);
});

test('TRX MAX keeps ≈ 1.5 TRX when THORChain takes the amount, else the contract-call budget (SunSwap + fee transfer / LI.FI)', async () => {
  const asked = [];
  const thor = (quote) => ({ GW_TRON_CHAIN_ID: 728126428, gwSwapSlippageFraction: () => 0.005,
    gwAggQuoteThor: async (a) => { asked.push(a); return quote; } });
  const ok = { _thor: { memo: '=:BSC.USDT:0xabc/TUser:1/1/0:thor1x:20', inbound_address: 'TVault' } };
  const h = harness({ trx: 20.29, bandwidthLeft: 600, extra: thor(ok) });
  assert.equal(await h.api.gwTronMaxReserveTrx({ user: 'TUser', toCid: 56, toSym: 'usdt', bal: 20.29 }), 1.5);
  assert.equal(asked[0].fromSym, 'TRX'); assert.equal(asked[0].toSym, 'USDT'); assert.equal(asked[0].toCid, 56);
  assert.ok(Math.abs(Number(asked[0].amtNum) - 18.79) < 2e-6, 'THORChain is asked for the balance minus its own fee');
  // Below THORChain's minimum / no route → SunSwap or LI.FI does the swap: keep the contract-call budget.
  // SunSwap: 176k energy (17.6) + 2 txs of 350 bytes with 600 free (0.1) + GROM 0.2 % of the balance.
  const sun = 17.6 + 0.1 + 20.29 * 0.002;
  const below = harness({ trx: 20.29, bandwidthLeft: 600, extra: thor(null) });
  const r1 = await below.api.gwTronMaxReserveTrx({ user: 'TUser', toCid: 728126428, toSym: 'USDT', bal: 20.29 });
  assert.ok(Math.abs(r1 - sun) < 1e-9, String(r1));
  const noPair = harness({ trx: 20.29, bandwidthLeft: 600, extra: thor(ok) });
  assert.ok(Math.abs((await noPair.api.gwTronMaxReserveTrx({ user: 'TUser', bal: 20.29 })) - sun) < 1e-9);
  // The MAX amount still passes the SunSwap pre-sign check (swap + fee transfer + the fee itself).
  const amt = Math.floor((20.29 - r1) * 1e6) / 1e6;
  const pass = harness({ trx: 20.29, bandwidthLeft: 600 });
  assert.equal((await pass.api.gwEnsureTronGasTopUp({ fromSym: 'TRX', user: 'TUser', tw: pass.tw, amtHuman: amt, extraTrx: amt * 0.002, extraTxs: 1 })).ok, true);
  // Out of Tron without THORChain (LI.FI call, 170k energy budget ≥ the 161k dry run): 18.7 + 0.35 bandwidth.
  const tiny = harness({ trx: 1.2, extra: thor(ok) });
  assert.equal(await tiny.api.gwTronMaxReserveTrx({ user: 'TUser', toCid: 56, toSym: 'USDT', bal: 1.2 }), 19.05);
});

test('no automatic Tron «gas swap» or $2 bridge any more; Solana minimum matches a real swap', () => {
  const fn = between('async function gwEnsureTronGasTopUp(', '/** Energy a prebuilt Tron tx will use');
  assert.doesNotMatch(fn, /gwTronSwapExec|gwOnChainSwapExecLifi/);
  const { api } = harness();
  assert.equal(api.GW_SOL_GAS_MIN_SOL, 0.003);
  assert.equal(api.GW_SOL_MAX_RESERVE_SOL, 0.005);
  assert.match(src, /gwEnsureTronFeeForTx\(\{ tw, user, tronTx, fromSym, amtNum, quote: quote \|\| \{ raw \} \}\)/, 'LI.FI Tron leg checks fees before signing');
  assert.match(src, /gwEnsureTronGasTopUp\(\{ fromSym, user, tw, amtHuman, extraTrx: feeSun \/ 1e6, extraTxs: 1 \}\)/, 'SunSwap passes the amount and the GROM fee transfer');
  const i18n = fs.readFileSync(new URL('../../frontend/public/grom-i18n-extra.js', import.meta.url), 'utf8');
  for (const k of ['swap_tron_fee_need', 'swap_tron_fee_reduce', 'swap_tron_max_reserve', 'swap_sol_fee_need', 'swap_sol_max_reserve', 'swap_fee_balance_low']) {
    for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) assert.match(i18n, new RegExp(`EXTRA\\.${l}\\.${k} = "`), `${l}.${k}`);
  }
});
