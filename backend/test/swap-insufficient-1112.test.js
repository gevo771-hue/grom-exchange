// 11.12: owner sent a Uniswap screenshot — «может тоже сделать так при не хватке средств?». Amount above the
// balance → red amount and red balance line, grey disabled button «Недостаточно USDC». Native coin with too little
// left for the network fee → «Недостаточно ETH для комиссии сети». Unknown balance (still loading) → nothing red.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const W = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const body = (name) => {
  const i = W.search(new RegExp(`(async )?function ${name}\\(`));
  assert.ok(i > 0, name);
  return W.slice(i, W.indexOf('\n}\n', i) + 2);
};

test('button label in every interface language', () => {
  const src = body('gwUxShortLabel');
  const run = (lang, fee) => new Function('window', 'localStorage', 'navigator', `${src}; return gwUxShortLabel('USDC', ${fee});`)(
    { getGromLang: () => lang }, { getItem: () => null }, { language: lang },
  );
  assert.equal(run('ru', false), 'Недостаточно USDC');
  assert.equal(run('ru', true), 'Недостаточно USDC для комиссии сети');
  assert.equal(run('en', false), 'Insufficient USDC');
  assert.equal(run('en', true), 'Not enough USDC for network fee');
  for (const l of ['uk', 'es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id']) {
    for (const fee of [false, true]) {
      const s = run(l, fee);
      assert.ok(s.includes('USDC'), `${l} ${fee}`);
      assert.notEqual(s, run('en', fee), `${l} ${fee} is translated`);
    }
  }
  assert.equal(run('de', false), 'Insufficient USDC');
});

const harness = (state) => {
  const src = ['gwDsFromBalCtx', 'gwUxBalShort', 'gwUxFeeKey', 'gwUxFeeCheck'].map(body).join('\n');
  const els = {
    gwDsFrom: { value: state.from }, gwDsTo: { value: state.to || 'USDC' },
  };
  const win = { __gwDsUserPickedFrom: { chainId: state.chainId, nonevm: state.nonevm }, __gwDsUserPickedTo: null,
    __gwDsFromBal: null, __gwDsFeeShort: null };
  const doc = { getElementById: (id) => els[id] || null };
  const synced = [];
  const f = new Function('window', 'document', 'deps', `
    const { gwDsGetMode, gwGetActiveUiChainId, gwOcConnectedAddress, gwDsReadSwapAmt, gwDsReadSwapAmtStr,
      gwResolveEvmToken, gwUsesGasBalance, gwChainGasSymbol, gwGasNativeUsdPrice, gwGasSwapReserveUsd,
      gwReadOnlyAddress, gwTronMaxReserveTrx, gwTronSavedAddr, gwDsSyncCtaState } = deps;
    const GW_TRON_CHAIN_ID = 728126428, GW_LIFI_SOL_CHAIN = 1151111081099710, GW_SOL_MAX_RESERVE_SOL = 0.005;
    ${src}
    return { gwDsFromBalCtx, gwUxBalShort, gwUxFeeCheck };`);
  const deps = {
    gwDsGetMode: () => state.mode || 'onchain',
    gwGetActiveUiChainId: () => state.chainId,
    gwOcConnectedAddress: () => '0xabc',
    gwDsReadSwapAmt: () => Number(state.amt) || 0,
    gwDsReadSwapAmtStr: () => String(state.amt),
    gwResolveEvmToken: (c, s) => ({ isNative: s === 'ETH' }),
    gwUsesGasBalance: (c, t) => !!t?.isNative,
    gwChainGasSymbol: () => 'ETH',
    gwGasNativeUsdPrice: async () => 2000,
    gwGasSwapReserveUsd: () => 0.2,
    gwReadOnlyAddress: () => '0xabc',
    gwTronMaxReserveTrx: async () => 18,
    gwTronSavedAddr: () => 'T',
    gwDsSyncCtaState: () => synced.push(1),
  };
  const fns = f(win, doc, deps);
  return { ...fns, win, state, synced };
};

test('amount above a known balance → balance shortfall; equal or below → none', () => {
  const h = harness({ from: 'USDC', chainId: 1, amt: '50' });
  assert.equal(h.gwUxBalShort(), null, 'balance unknown (loading) → nothing');
  h.win.__gwDsFromBal = { ctx: h.gwDsFromBalCtx(), amt: 3.0058 };
  assert.deepEqual(h.gwUxBalShort(), { kind: 'balance', sym: 'USDC' });
  h.state.amt = '3.0058';
  assert.equal(h.gwUxBalShort(), null, 'exactly the balance is allowed');
  h.state.amt = '3';
  assert.equal(h.gwUxBalShort(), null);
  h.state.amt = '0';
  assert.equal(h.gwUxBalShort(), null);
});

test('a balance read for another token, network or wallet never makes the form red', () => {
  const h = harness({ from: 'USDC', chainId: 1, amt: '50' });
  h.win.__gwDsFromBal = { ctx: 'USDC|56|0xabc', amt: 3 };
  assert.equal(h.gwUxBalShort(), null);
  h.win.__gwDsFromBal = { ctx: h.gwDsFromBalCtx(), amt: 3 };
  h.state.mode = 'paper';
  assert.equal(h.gwUxBalShort(), null, 'on-chain mode only');
});

test('native coin: amount fits but the fee does not → fee shortfall; MAX-sized amount passes', async () => {
  const h = harness({ from: 'ETH', chainId: 1, amt: '0.01' });
  h.win.__gwDsFromBal = { ctx: h.gwDsFromBalCtx(), amt: 0.01 };
  await h.gwUxFeeCheck();
  assert.deepEqual(h.gwUxBalShort(), { kind: 'fee', sym: 'ETH' });
  assert.equal(h.synced.length, 1);
  h.state.amt = '0.0098'; // 0.01 − 0.2 $ × 1.1 / 2000 $ = 0.00989
  await h.gwUxFeeCheck();
  assert.equal(h.gwUxBalShort(), null);
});

test('token input with low gas is not blocked (GROM funds gas before the swap)', async () => {
  const h = harness({ from: 'USDC', chainId: 1, amt: '3' });
  h.win.__gwDsFromBal = { ctx: h.gwDsFromBalCtx(), amt: 3 };
  await h.gwUxFeeCheck();
  assert.equal(h.gwUxBalShort(), null);
});

test('TRX and SOL use the MAX reserves', async () => {
  const t = harness({ from: 'TRX', chainId: 728126428, amt: '100' });
  t.win.__gwDsFromBal = { ctx: t.gwDsFromBalCtx(), amt: 110 };
  await t.gwUxFeeCheck();
  assert.deepEqual(t.gwUxBalShort(), { kind: 'fee', sym: 'TRX' });
  t.state.amt = '50';
  await t.gwUxFeeCheck();
  assert.equal(t.gwUxBalShort(), null);
  const s = harness({ from: 'SOL', chainId: 1151111081099710, amt: '1' });
  s.win.__gwDsFromBal = { ctx: s.gwDsFromBalCtx(), amt: 1.002 };
  await s.gwUxFeeCheck();
  assert.deepEqual(s.gwUxBalShort(), { kind: 'fee', sym: 'SOL' });
});

test('button wiring: grey, disabled, red form, connect state kept, plans button too', () => {
  const cta = body('gwUxCta');
  assert.match(cta, /const short = fundsKey && !zero \? gwUxBalShort\(\) : null;/);
  assert.match(cta, /cta\.textContent = gwUxShortLabel\(short\.sym, short\.kind === 'fee'\); cta\.disabled = true;/);
  assert.match(cta, /gwUxPaintShort\(/);
  assert.match(cta, /gwUxOrderBtnShort\(/);
  assert.ok(!/'connect'/.test(cta.match(/const fundsKey = [^;]+;/)[0]), 'no wallet → connect button stays');
  const bal = body('gwDsRefreshBalances');
  assert.match(bal, /window\.__gwDsFromBal = null;/, 'cleared while a new balance loads');
  assert.match(bal, /window\.__gwDsFromBal = \(v > 0 \|\| zero\) \?/);
  assert.match(W, /#gwDsCard\.gw-ux-nofunds #gwDsAmt/);
  assert.match(W, /\.gw-ds-cta\.gw-ux-nofunds-cta/);
});
