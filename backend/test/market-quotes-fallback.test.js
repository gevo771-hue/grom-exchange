import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import axios from 'axios';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/* Owner 11.12: «≈ $» under «You pay» showed $184 for 0.05 ETH while ETH was ≈ $1 440. When CoinGecko did not
 * answer, /api/market/quotes sent hard-coded prices (ETH 3 684) as live ones. */
test('/quotes never sends a made-up crypto price; a missing coin takes the live mid', async (t) => {
  const setTimeoutReal = globalThis.setTimeout;
  const timeoutMock = t.mock.method(globalThis, 'setTimeout', (fn, ms, ...args) =>
    setTimeoutReal(ms === 1500 ? () => {} : fn, ms === 1500 ? 0 : ms, ...args));
  const intervalMock = t.mock.method(globalThis, 'setInterval', () => setTimeoutReal(() => {}, 0));
  const { createMarketRouter } = await import('../src/market/routes.js');
  timeoutMock.mock.restore();
  intervalMock.mock.restore();

  let cg = null; // CoinGecko answer, or null = fails
  let mids = null; // allMids answer, or null = fails
  t.mock.method(axios, 'get', async (url) => {
    if (String(url).includes('coingecko')) {
      if (!cg) throw new Error('timeout');
      return { data: cg };
    }
    throw new Error('offline');
  });
  t.mock.method(axios, 'post', async (url, body) => {
    assert.equal(url, 'https://api.hyperliquid.xyz/info');
    assert.deepEqual(body, { type: 'allMids' });
    if (!mids) throw new Error('timeout');
    return { data: mids };
  });
  let now = 1_800_000_000_000;
  t.mock.method(Date, 'now', () => now);

  const app = express();
  app.use('/api/market', createMarketRouter());
  const server = await new Promise((resolve) => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const get = async () => (await fetch(`http://127.0.0.1:${server.address().port}/api/market/quotes`)).json();

  const cold = await get();
  assert.deepEqual(cold.crypto, {}, 'both sources down: no price at all instead of ETH 3 684');

  now += 11 * 60_000;
  mids = { ETH: '1439.5', BTC: '46650', kPEPE: '0.0036', SOL: '56.3' };
  const hl = await get();
  assert.equal(hl.crypto.ETH, 1439.5);
  assert.equal(hl.crypto.BTC, 46650);
  assert.equal(hl.crypto.PEPE, undefined, 'kPEPE is per 1 000 coins, never copied as PEPE');

  now += 11 * 60_000;
  cg = { ethereum: { usd: 1441.2, usd_24h_change: -1.7 }, bitcoin: { usd: 46661 } };
  mids = { ETH: '1500', SOL: '57' };
  const mixed = await get();
  assert.equal(mixed.crypto.ETH, 1441.2, 'CoinGecko wins when it answers');
  assert.equal(mixed.crypto.SOL, 57, 'a coin CoinGecko skipped takes the live mid, not the old cache');

  now += 11 * 60_000;
  cg = null;
  mids = null;
  const down = await get();
  assert.equal(down.crypto.ETH, 1441.2, 'both down later: the last real price stays');
});

test('swap: a book with the old made-up prices is read as «no price»; ETH falls back to LI.FI', async () => {
  const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  const fq = src.slice(src.indexOf('async function gwFetchMarketQuotes(opts) {'), src.indexOf('try { window.gwFetchMarketQuotes = gwFetchMarketQuotes;'));
  const pa = src.indexOf('const gwDsPriceCache = new Map();');
  const pu = src.slice(pa, src.indexOf('\n}\n', src.indexOf('async function gwDsPriceUsd(sym) {', pa)) + 3);
  const book = { crypto: { BTC: 104218.4, ETH: 3684.15, SOL: 182.27 }, cryptoChange24h: {} };
  const lifi = [];
  const ctx = {
    __gwQuotesMem: { at: 0, data: null }, __gwQuotesInflight: null, AbortController, setTimeout, clearTimeout,
    fetch: async () => ({ ok: true, json: async () => book }),
    gwDsContractPriceUsd: async (chainId, address) => { lifi.push([chainId, address]); return 1439.8; },
  };
  vm.runInNewContext(`let __gwQuotesMem = { at: 0, data: null }; let __gwQuotesInflight = null;\n${fq}\n${pu}\nthis.q = gwFetchMarketQuotes; this.p = gwDsPriceUsd;`, ctx);
  const j = await ctx.q({ force: true });
  assert.equal(Object.keys(j.crypto).length, 0);
  assert.equal(await ctx.p('ETH'), 1439.8);
  assert.equal(JSON.stringify(lifi), JSON.stringify([[1, '0x0000000000000000000000000000000000000000']]));
  assert.equal(await ctx.p('SOL'), 0, 'no home chain: empty line rather than a wrong number');
  assert.equal(await ctx.p('USDC'), 1);
});

/* Owner 11.12: «У акций остались такие же запасные цены, вписанные вручную (AAPL по $206.8)… Убрать их так же?» — «конечно». */
test('/quotes: no written-in stock or currency prices; stocks fall back to the stocks page price', async () => {
  const src = readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
  const fb = src.slice(src.indexOf('function fallbackQuotes() {'), src.indexOf('\n}\n', src.indexOf('function fallbackQuotes() {')));
  assert.doesNotMatch(fb, /\d+\.\d+/, 'fallbackQuotes holds no price');
  assert.doesNotMatch(src, /206\.8|173\.4|417\.2|922\.4|1\.0842|193\.482/, 'no old made-up stock or fx price left');
  const { fillEquitiesFromStocks } = await import('../src/market/routes.js');
  const eq = fillEquitiesFromStocks({ TSLA: 410 }, [
    { sym: 'AAPL', price: 278.1 }, { sym: 'MSFT', price: 0 }, { sym: 'NVDA', price: 181.5 }, { sym: 'TSLA', price: 999 },
  ], ['AAPL', 'MSFT', 'NVDA']);
  assert.deepEqual(eq, { TSLA: 410, AAPL: 278.1, NVDA: 181.5 }, 'only tickers the close feed missed, only real prices');
});

/* The markets lists read prices from grom-instruments.js: no seeded guesses, no random moves, no random 24h %. */
test('instruments store: only reported prices and changes; everything else reads «no price»', () => {
  const src = readFileSync(new URL('../../frontend/public/grom-instruments.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /seedPrice|mockTickNonCrypto|Math\.random/, 'no seeded or random prices');
  const intervals = [];
  const win = {
    location: { protocol: 'file:' }, addEventListener() {}, dispatchEvent() {},
  };
  const ctx = { window: win, location: win.location, console: { log() {} }, setInterval: (f) => intervals.push(f), setTimeout, CustomEvent: class {} };
  vm.runInNewContext(src, ctx);
  assert.equal(intervals.length, 0, 'no ticking timer that moves prices');
  assert.equal(win.gromLivePrice('AAPL'), null, 'a stock with no feed has no price');
  assert.equal(win.gromLivePrice('EURUSD'), null);
  assert.equal(win.gromLivePrice('BTCUSDT'), null);
  assert.ok(Number.isNaN(win.gromLiveChange('BTCUSDT')), 'no made-up 24h change');
  const res = win.__gromApplyQuotesForTest({
    crypto: { BTC: 46650 }, cryptoChange24h: { BTC: -1.2 }, fx: { EURUSD: 1.17 }, equities: { AAPL: 278.1 },
  });
  assert.equal(res.changed, true);
  assert.equal(res.cryptoChanged, true);
  assert.equal(win.gromLivePrice('BTCUSDT'), 46650);
  assert.equal(win.gromLiveChange('BTCUSDT'), -1.2);
  assert.equal(win.gromLivePrice('EURUSD'), 1.17);
  assert.equal(win.gromLivePrice('AAPL'), 278.1);
  assert.ok(Number.isNaN(win.gromLiveChange('AAPL')), 'no change reported for stocks: none shown');
  assert.equal(win.gromLivePrice('TSLA'), null);
  const stale = win.__gromApplyQuotesForTest({ crypto: { BTC: 104218.4, ETH: 3684.15 } });
  assert.equal(stale.changed, false, 'the old made-up book is ignored');
  assert.equal(win.gromLivePrice('BTCUSDT'), 46650);
});

test('market page and wallet gas: no written-in start prices or random drift', () => {
  const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(html, /let btcPrice = \d/, 'BTC starts with no price');
  assert.doesNotMatch(html, /aaplPrice = 206\.8|nvdaPrice = 922\.4|eurPrice = 1\.0842|xauPrice = 2487/);
  assert.doesNotMatch(html, /(btc|eur|aapl|nvda|xau)Price \+= \(Math\.random\(\)/, 'no random drift on prices');
  const mp = html.slice(html.indexOf('const marketPairs = ['), html.indexOf('];', html.indexOf('const marketPairs = [')));
  assert.doesNotMatch(mp, /price: \d|chg: -?\d/, 'market rows carry no written-in price or change');
  const w = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  const gas = w.slice(w.indexOf('async function gwGasNativeUsdPrice(sym) {'), w.indexOf('async function gwGasNativeBal('));
  assert.doesNotMatch(gas, /fallbacks|2400/, 'gas maths never uses a made-up ETH price');
  assert.match(gas, /GAS_PRICE_UNAVAILABLE/);
});
