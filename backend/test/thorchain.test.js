// THORChain native swaps (owner 06.12): server-set affiliate, checked memo / vault / expiry, LI.FI-shaped status.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  parseThorQuoteQuery, fetchThorQuote, checkThorMemo, normalizeThorStatus, fetchThorStatus, getPools,
  GROM_THOR_AFFILIATE, GROM_THOR_BPS,
} from '../src/liquidity/thorchain.js';

const AFF = 'thor14lk50mxr6s99qxgw0l4tt4rrku0uxt78jl2m7t';
const EVM = '0xe61E6D7bdC744B2C7d49D42c6b727c988ACeAc79';
const VAULT = 'TLy6cKtpkVGFT4jKEWnsPpDg41eL48Ci1w';
const res = (status, body) => ({ status, text: async () => JSON.stringify(body) });
const pools = [{ asset: 'TRON.TRX', status: 'Available' }, { asset: 'BSC.USDT-0X55D398326F99059FF775485246999027B3197955', status: 'Available' },
  { asset: 'ETH.ETH', status: 'Available' }, { asset: 'BTC.BTC', status: 'Available' }, { asset: 'DOGE.DOGE', status: 'Staged' }];
const inbound = (over = {}) => [
  { chain: 'TRON', address: VAULT, halted: false, chain_trading_paused: false, dust_threshold: '10000000', ...over.TRON },
  { chain: 'BSC', address: '0xabc', halted: false, ...over.BSC }, { chain: 'ETH', address: '0xdef', halted: false, chain_trading_paused: true },
  { chain: 'BTC', address: 'bc1qvault', halted: false },
];
function deps({ memo, inboundOver, vault = VAULT, expiry = Math.floor(Date.now() / 1000) + 900, quoteStatus = 200 } = {}) {
  const seen = [];
  return {
    seen,
    hosts: ['https://thor.test'],
    fetch: async (url) => {
      seen.push(url);
      if (url.endsWith('/thorchain/pools')) return res(200, pools);
      if (url.endsWith('/thorchain/inbound_addresses')) return res(200, inbound(inboundOver));
      if (url.includes('/thorchain/quote/swap')) {
        const u = new URL(url);
        return res(quoteStatus, quoteStatus !== 200 ? { message: 'amount less than dust threshold' } : {
          inbound_address: vault, expiry, expected_amount_out: '467975256', recommended_min_amount_in: '442673479',
          fees: { total_bps: 518 },
          memo: memo ?? `=:BSC.USDT:${u.searchParams.get('destination')}:463295503/1/0:${u.searchParams.get('affiliate')}:${u.searchParams.get('affiliate_bps')}`,
        });
      }
      return res(404, {});
    },
  };
}
const q = (over = {}) => parseThorQuoteQuery({ from_asset: 'TRON.TRX', to_asset: 'BSC.USDT-0X55D398326F99059FF775485246999027B3197955', amount: '1889301600', destination: EVM, tolerance_bps: '100', ...over });

test('GROM affiliate is the owner\'s thor address at 20 bps, set by the server whatever the client sends', async () => {
  assert.equal(GROM_THOR_AFFILIATE, AFF);
  assert.equal(GROM_THOR_BPS, 20);
  const p = q({ affiliate: 'thor1evil', affiliate_bps: '0' });
  assert.equal(p.ok, true);
  const d = deps();
  const out = await fetchThorQuote(p.params, d);
  assert.equal(out.status, 200);
  const url = new URL(d.seen.find((u) => u.includes('/quote/swap')));
  assert.equal(url.searchParams.get('affiliate'), AFF);
  assert.equal(url.searchParams.get('affiliate_bps'), '20');
  assert.equal(url.searchParams.get('liquidity_tolerance_bps'), '100');
  assert.match(out.body.memo, new RegExp(`:${AFF}:20$`));
  assert.equal(out.body.grom.inboundChecked, true);
});

test('bad input is refused before THORNode is asked', () => {
  assert.equal(q({ destination: 'TWDv1MQP7eWVJDsTGKrbEt4aXo2wjQP3F1' }).ok, false, 'Tron address for a BSC payout');
  assert.equal(q({ to_asset: 'BTC.BTC', destination: EVM }).ok, false, 'EVM address for BTC');
  assert.equal(q({ to_asset: 'BTC.BTC', destination: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh' }).ok, true);
  assert.equal(q({ amount: '-5' }).ok, false);
  assert.equal(q({ amount: '1e9' }).ok, false);
  assert.equal(q({ tolerance_bps: '5000' }).ok, false);
  assert.equal(q({ from_asset: 'TRON.TRX', to_asset: 'TRON.TRX' }).ok, false);
});

test('a memo without GROM\'s affiliate, for another payee, or a stale vault is never returned', async () => {
  for (const memo of [`=:BSC.USDT:${EVM}:1/1/0:thor1someoneelse:20`, `=:BSC.USDT:${EVM}:1/1/0:${AFF}:0`, `=:BSC.USDT:0x0000000000000000000000000000000000000001:1/1/0:${AFF}:20`]) {
    const out = await fetchThorQuote(q().params, deps({ memo }));
    assert.equal(out.status, 502, memo);
    assert.equal(out.body.code, 'thor_quote_rejected');
  }
  assert.equal((await fetchThorQuote(q().params, deps({ vault: 'TOldVaultxxxxxxxxxxxxxxxxxxxxxxxxx' }))).body.code, 'thor_quote_rejected');
  assert.equal((await fetchThorQuote(q().params, deps({ expiry: Math.floor(Date.now() / 1000) + 10 }))).body.code, 'thor_quote_rejected');
  assert.equal(checkThorMemo(`=:BSC.USDT:${EVM}:1/1/0:${AFF}:20`, { dest: EVM }), null);
  // With a refund address THORChain writes DEST/REFUND: both must be the user's.
  const T = 'TWDv1MQP7eWVJDsTGKrbEt4aXo2wjQP3F1';
  assert.equal(checkThorMemo(`=:BSC.USDT:${EVM}/${T}:1/1/0:${AFF}:20`, { dest: EVM, refund: T }), null);
  assert.equal(checkThorMemo(`=:BSC.USDT:${EVM}/TSomeoneElseXXXXXXXXXXXXXXXXXXXXXX:1/1/0:${AFF}:20`, { dest: EVM, refund: T }), 'memo refund address is not the user');
});

test('paused chains and assets without an available pool get no quote', async () => {
  const eth = await fetchThorQuote(q({ to_asset: 'ETH.ETH' }).params, deps());
  assert.equal(eth.status, 409);
  assert.equal(eth.body.code, 'chain_halted');
  const halted = await fetchThorQuote(q().params, deps({ inboundOver: { TRON: { halted: true } } }));
  assert.equal(halted.status, 409);
  assert.equal((await fetchThorQuote(q({ to_asset: 'DOGE.DOGE', destination: 'DH5yaieqoZN36fDVciNyRueRGvGLR3mr7L' }).params, deps())).body.code, 'asset_unavailable');
  const dust = await fetchThorQuote(q().params, deps({ quoteStatus: 400 }));
  assert.equal(dust.status, 400);
  assert.match(dust.body.message, /dust/);
  const list = await getPools(deps());
  assert.ok(list.some((p) => p.asset === 'THOR.RUNE'));
  assert.deepEqual(list.find((p) => p.asset.startsWith('BSC.USDT')), { asset: 'BSC.USDT-0X55D398326F99059FF775485246999027B3197955', chain: 'BSC', symbol: 'USDT', contract: '0X55D398326F99059FF775485246999027B3197955' });
});

test('status: pending stages, delivery with the EVM tx hash, refunds', async () => {
  assert.equal(normalizeThorStatus(null).status, 'PENDING');
  const swapping = normalizeThorStatus({ tx: { id: 'A' }, stages: { inbound_observed: { completed: true }, inbound_finalised: { completed: true }, swap_status: { pending: true } } });
  assert.equal(swapping.status, 'PENDING');
  const done = normalizeThorStatus({ tx: { id: 'A' }, stages: { inbound_observed: { completed: true }, outbound_signed: { completed: true } },
    out_txs: [{ id: 'ABCDEF', chain: 'BSC', coins: [{ asset: 'BSC.USDT-0X55D3', amount: '467975256' }], memo: 'OUT:A' }] });
  assert.deepEqual([done.status, done.substatus, done.receiving.txHash, done.receiving.token.symbol, done.receiving.token.decimals], ['DONE', 'COMPLETED', '0xabcdef', 'USDT', 8]);
  const refunded = normalizeThorStatus({ tx: { id: 'A' }, stages: { inbound_observed: { completed: true }, outbound_signed: { completed: true } },
    out_txs: [{ id: 'T1', chain: 'TRON', coins: [{ asset: 'TRON.TRX', amount: '1' }], memo: 'REFUND:A' }] });
  assert.equal(refunded.substatus, 'REFUNDED');
  assert.equal((await fetchThorStatus('nothex', 'X', deps())).status, 422);
  assert.equal((await fetchThorStatus('ab'.repeat(32), 'X', deps())).body.status, 'PENDING', '404 = not seen yet');
});
