import test from 'node:test';
import assert from 'node:assert/strict';
import { createTokenCards, parseCandles, parsePairs, resolveCardToken, safeLink } from '../src/market/token-card.js';
import { createGtGate } from '../src/market/gt-gate.js';

const PEPE = '0x6982508145454ce325ddbe47a25d4ec3d2311933';
const pair = (over = {}) => ({ pairAddress: '0xpool', baseToken: { address: PEPE.toUpperCase().replace('0X', '0x'), symbol: 'PEPE', name: 'Pepe' },
  quoteToken: { address: '0xweth', symbol: 'WETH' }, priceUsd: '0.000004', priceNative: '0.000000002', liquidity: { usd: 1000 }, volume: { h24: 50 },
  priceChange: { h24: -1.5 }, txns: { h24: { buys: 3, sells: 4 } }, marketCap: 99, pairCreatedAt: 1000, ...over });
const free = { cooling: () => false, slot: async () => true, note429() {} };

test('only known networks and real addresses are looked up', () => {
  assert.equal(resolveCardToken({ chain: 1, address: 'native' }).cg, 'ethereum');
  assert.equal(resolveCardToken({ chain: 8453, address: '0x0000000000000000000000000000000000000000' }).chain, 1, 'ETH on Base is ETH');
  assert.equal(resolveCardToken({ chain: 1, address: PEPE }).address, PEPE);
  for (const q of [{ chain: 5, address: PEPE }, { chain: 1, address: '../x' }, { chain: 1151111081099710, address: PEPE }, { chain: 1, address: 'So11111111111111111111111111111111111111112' }, {}]) assert.equal(resolveCardToken(q), null);
});
test('links from the token page are plain https or nothing', () => {
  assert.equal(safeLink('http://pepe.vip'), 'https://pepe.vip/');
  for (const bad of ['javascript:alert(1)', 'data:text/html,x', 'https://a:b@evil.com', 'https://localhost', 'ftp://x.com', '']) assert.equal(safeLink(bad), '');
});
test('volume and liquidity cover all pools, the chart comes from the busiest deep one', () => {
  const r = parsePairs([
    pair({ pairAddress: '0xsilent', liquidity: { usd: 5000 }, volume: { h24: 0 } }),
    pair({ pairAddress: '0xbusy', liquidity: { usd: 4000 }, volume: { h24: 900 }, info: { websites: [{ url: 'https://pepe.vip' }], socials: [{ url: 'https://x.com/pepe' }, { url: 'https://evil.com/x.com' }] } }),
    pair({ pairAddress: '0xtiny', liquidity: { usd: 10 }, volume: { h24: 9999 } }),
  ], PEPE);
  assert.equal(r.pool, '0xbusy');
  assert.equal(r.liquidity, 9010);
  assert.equal(r.volume, 10899);
  assert.deepEqual([r.links.site, r.links.x], ['https://pepe.vip/', 'https://x.com/pepe']);
});
test('a token that is only the other side of a pool gets its own price', () => {
  const r = parsePairs([pair({ baseToken: { address: '0xother', symbol: 'O' }, quoteToken: { address: PEPE, symbol: 'PEPE' }, priceUsd: '10', priceNative: '4' })], PEPE);
  assert.equal(r.price, 2.5);
  assert.equal(r.change24h, null);
  assert.equal(parsePairs([], PEPE), null);
});
test('candles are sorted, broken ones dropped', () => {
  const c = parseCandles({ data: { attributes: { ohlcv_list: [[30, 2, 3, 1, 2, 5], [20, 1, 2, 1, 2, null], [20, 1, 2, 1, 2, 1], [10, 0, 1, 1, 1, 1]] } } });
  assert.deepEqual(c.map((x) => x[0]), [20, 30]);
});
test('one request for many visitors, the last good answer when the source fails', async () => {
  let t = 1e6, calls = 0, fail = false;
  const cards = createTokenCards({ gate: free, now: () => t, get: async (url) => {
    if (/geckoterminal/.test(url)) return { data: { data: { attributes: { holders: { count: 7 }, ohlcv_list: [[2, 1, 1, 1, 1, 1], [1, 1, 1, 1, 1, 1]] } } } };
    calls++;
    if (fail) throw new Error('down');
    return { data: [pair()] };
  } });
  const token = resolveCardToken({ chain: 1, address: PEPE });
  const [a] = await Promise.all([cards.card(token), cards.card(token), cards.card(token)]);
  assert.equal(calls, 1);
  assert.equal(a.pool, undefined);
  await new Promise((r) => setImmediate(r));
  assert.equal((await cards.card(token)).holders, 7, 'holders arrive for the next refresh');
  fail = true; t += 60_000;
  const old = await cards.card(token);
  assert.equal(old.stale, true);
  assert.equal(old.price, 0.000004);
  assert.equal((await cards.chart(token, 'w')).candles.length, 2);
});
test('the chart comes from CoinGecko when the DEX source is busy', async () => {
  const asked = [];
  const cards = createTokenCards({ gate: { ...free, cooling: () => true }, get: async (url) => {
    if (/dexscreener/.test(url)) return { data: [] };
    if (/market_chart/.test(url)) { asked.push(url); return { data: { prices: [[3_600_000, 2], [5_400_000, 5], [7_200_000, 3]] } }; }
    return { data: [{ id: 'ethereum', current_price: 1500, market_cap: 5 }] };
  } });
  const eth = resolveCardToken({ chain: 42161, address: 'native' });
  assert.equal((await cards.card(eth)).price, 1500);
  assert.deepEqual((await cards.chart(eth, 'w')).candles, [[3600, 2, 5, 2, 5, 0], [7200, 5, 5, 3, 3, 0]]);
  assert.equal((await cards.chart(resolveCardToken({ chain: 1, address: PEPE }), 'w')).candles.length, 2);
  assert.ok(asked[0].endsWith('/coins/ethereum/market_chart') && asked[1].endsWith(`/coins/ethereum/contract/${PEPE}/market_chart`));
});
test('a busy DEX source: DefiLlama draws the chart, a brand-new coin gets the address for the browser', async () => {
  let known = true; const asked = [];
  const cards = createTokenCards({ gate: { ...free, cooling: () => true }, now: () => 10_000_000_000, get: async (url, o) => {
    if (/dexscreener/.test(url)) return { data: [{ pairAddress: '0xpool', baseToken: { address: PEPE }, priceUsd: '1', liquidity: { usd: 5 } }] };
    if (/coins\.llama/.test(url)) {
      asked.push([decodeURIComponent(url), o.params]);
      return { data: { coins: known ? { x: { confidence: 0.9, prices: Array.from({ length: 168 }, (_, i) => ({ timestamp: (i + 1) * 3600 - 2, price: i + 1 })) } } : {} } };
    }
    throw new Error('429');
  } });
  const token = resolveCardToken({ chain: 1, address: PEPE });
  const got = await cards.chart(token, 'w');
  assert.equal(got.candles.length, 168);
  assert.deepEqual(got.candles[1], [7200, 1, 2, 1, 2, 0]);
  assert.ok(asked[0][0].endsWith('/chart/ethereum:' + PEPE));
  assert.equal(asked[0][1].period, '60m');
  known = false;
  await assert.rejects(cards.chart(token, 'd'), (e) => /^eth\/pools\/0xpool\/ohlcv\/minute\?aggregate=15&limit=96&currency=usd&token=0x/i.test(e.direct));
});
test('a waiting person skips the 6 s step only while the minute is quiet', async () => {
  let t = 0; const waits = [];
  const g = createGtGate({ now: () => t, pause: async (ms) => { waits.push(ms); t += ms; } });
  for (let i = 0; i < 4; i++) assert.equal(await g.slot({ burst: true }), true);
  assert.equal(waits.length, 0);
  await g.slot({ burst: true });
  assert.ok(waits.length > 0);
});
