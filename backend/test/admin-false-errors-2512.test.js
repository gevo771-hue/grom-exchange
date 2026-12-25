import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import axios from 'axios';
import { CoinGeckoSource } from '../src/liquidity/coingecko.js';
import { DefiLlamaSource } from '../src/liquidity/defillama.js';

const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const fn = (name) => {
  const i = js.indexOf('\nfunction ' + name + '(');
  assert.ok(i > 0, name);
  return js.slice(i, js.indexOf('\n}\n', i) + 3);
};

for (const [Source, answer] of [
  [CoinGeckoSource, { bitcoin: { usd: 50000 } }],
  [DefiLlamaSource, { coins: { 'coingecko:bitcoin': { price: 50000 } } }],
]) {
  test(`${Source.name}: a failed first request does not switch the source off`, async (t) => {
    t.mock.timers.enable({ apis: ['setInterval'] });
    let fail = true;
    t.mock.method(axios, 'get', async () => { if (fail) throw new Error('429'); return { data: answer }; });
    const src = new Source({ assets: ['BTC/USDT'] });
    await assert.rejects(src.start());
    assert.equal(src.isHealthy(), false);
    fail = false;
    t.mock.timers.tick(31_000);
    await new Promise((r) => setTimeout(r, 30));
    assert.equal(src.isHealthy(), true);
    assert.equal(src.getPrice('BTC/USDT'), 50000);
    await src.stop();
  });
}

const SOL = 1151111081099710;
function report({ answers = [], sol = '', chainId = SOL }) {
  const sent = [];
  const ctx = vm.createContext({
    window: {}, Date, Object, Number, String,
    setTimeout: (f) => f(),
    localStorage: { getItem: () => '' },
    GW_LIFI_SOL_CHAIN: SOL, GW_TRON_CHAIN_ID: 728126428,
    gwSolPubkey: () => sol,
    gwAggAnswers: () => answers,
    gwDsResolveBridgeDest: () => 1,
    gromReportIssue: (x) => sent.push(x),
  });
  vm.runInContext(fn('gwDsRecvAddrMissing') + fn('gwDsReportNoRoute'), ctx);
  ctx.gwDsReportNoRoute({ chainId, from: 'SOL', to: 'ETH', amt: 0.1 });
  return { sent, seen: ctx.window.__gwNoRouteReported };
}

test('SOL → ETH without a wallet is not reported as an error, and a later real failure still is', () => {
  const r = report({});
  assert.equal(r.sent.length, 0);
  assert.equal(r.seen.n, 0);
  assert.equal(Object.keys(r.seen.keys).length, 0);
});
test('a real failure is still reported', () => {
  assert.equal(report({ sol: 'AQ6QLSoAQ6QLSoAQ6QLSoAQ6QLSoAQ6QLSoAQ6Q' }).sent.length, 1);
  assert.equal(report({ answers: [{ aggregator: 'LI.FI', status: 500, err: 'x' }] }).sent.length, 1);
  assert.equal(report({ chainId: 8453 }).sent.length, 1);
});

test('the admin does not name a wallet the visitor never had', () => {
  const run = (addr, store = {}) => {
    const ctx = vm.createContext({
      window: {}, location: { hash: '' }, navigator: { userAgent: '' },
      document: { documentElement: { getAttribute: () => '', lang: '' }, querySelector: () => null },
      localStorage: { getItem: (k) => store[k] || null }, wcRecommendedForKey: null,
      gwDisplayAddress: () => addr, gwConnectedWalletLabel: () => 'Trust Wallet', gwConnectedWcWalletKey: () => 'trust',
    });
    vm.runInContext(fn('gwIssueHasWallet') + fn('gromIssueBaseContext'), ctx);
    return ctx.gromIssueBaseContext({}).walletLabel;
  };
  assert.equal(run(null), 'кошелёк не подключён');
  assert.equal(run(null, { grom_wc_wallet_key: 'trust' }), 'Trust Wallet (не подключён)');
  assert.equal(run('0x1'), 'Trust Wallet');
});

test('the deals feed hides failed attempts without a wallet; the health list does not', () => {
  const src = readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
  const feed = src.slice(src.indexOf("r.get('/activity/feed'"), src.indexOf("r.get('/activity/issues'"));
  const issues = src.slice(src.indexOf("r.get('/activity/issues'"), src.indexOf("r.get('/activity/user/:id'"));
  const rule = /COALESCE\(status,''\) = 'error' AND tx_hash IS NULL\s+AND COALESCE\(wallet_address,''\) = '' AND COALESCE\(detail->>'sol_wallet',''\) = ''/;
  assert.match(feed, rule);
  assert.doesNotMatch(issues, rule);
});
