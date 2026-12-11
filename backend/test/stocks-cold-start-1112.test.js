import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import express from 'express';
import { createStockLiquidity, createStocksUniverse, registerStocksRoutes, stocksWarming } from '../src/market/stocks-universe.js';
import { stocksProblems } from '../../scripts/post-deploy-smoke.mjs';

/* 11.12: right after a deploy the stock list came without 24h change / market cap and was cached for
   minutes by Cloudflare and the browser — «—» everywhere, empty «Тренды за 24 ч» and «Market map». */
const A = (n) => '0x' + String(n).padStart(40, '0');
const row = (sym, n, extra = {}) => ({ sym, yahooSym: sym, tokenSym: sym + 'x', name: sym + ' xStock', addrs: { 1: A(n) }, chains: [1], solMint: '', decimals: 18, price: 100 + n, ...extra });
const cold = [row('AAA', 1), row('BBB', 2), row('CCC', 3)];
const warm = [row('AAA', 1, { chg: 1.5, mc: '$1.2T' }), row('BBB', 2, { chg: -2, mc: '$30B' }), row('CCC', 3, { chg: 0.4, mc: '$5B' })];

async function serve(catalog) {
  const universe = createStocksUniverse({ getCatalog: async () => catalog, fetchLifiTokens: async () => ({}), coldLifiWaitMs: 10 });
  const liquidity = createStockLiquidity({ fetchPairs: async () => [] });
  const app = express();
  const r = express.Router();
  registerStocksRoutes(r, { universe, liquidity });
  app.use('/api/market', r);
  const server = app.listen(0);
  return { server, base: `http://127.0.0.1:${server.address().port}/api/market` };
}

test('a stock list without 24h change (cold start) is not cached and says it is warming', async () => {
  const { server, base } = await serve(cold);
  try {
    const res = await fetch(`${base}/stocks`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'no-store');
    const j = await res.json();
    assert.equal(j.warming, true);
    const top = await fetch(`${base}/stocks/top?n=3`);
    assert.equal(top.headers.get('cache-control'), 'no-store');
  } finally {
    server.close();
  }
});

test('a warm stock list keeps its normal cache and has no warming flag', async () => {
  const { server, base } = await serve(warm);
  try {
    const res = await fetch(`${base}/stocks`);
    assert.match(res.headers.get('cache-control'), /max-age=60/);
    const j = await res.json();
    assert.equal(j.warming, undefined);
  } finally {
    server.close();
  }
});

test('warming = 24h change missing on almost every stock', () => {
  assert.equal(stocksWarming([]), true);
  assert.equal(stocksWarming([{ c: null }, { c: null }, { c: null }, { c: null }, { c: null }]), true);
  assert.equal(stocksWarming([{ c: 1 }, { c: null }, { c: null }, { c: null }]), false);
});

test('post-deploy smoke flags a stock list with no 24h change or market cap', () => {
  const items = Array.from({ length: 400 }, (_, i) => ({ s: 'S' + i, p: 10, c: null, mc: null, ev: null }));
  const probs = stocksProblems({ items });
  assert.ok(probs.some((p) => /24h change/.test(p)));
  assert.ok(probs.some((p) => /market cap/.test(p)));
  assert.ok(probs.some((p) => /Тренды/.test(p)));
  const good = items.map((r, i) => ({ ...r, c: 1, mc: 1e9 + i, ev: 1e6 }));
  assert.deepEqual(stocksProblems({ items: good }), []);
});

test('stocks page asks again soon while the server is warming', () => {
  const src = readFileSync(new URL('../../frontend/public/grom-stocks.js', import.meta.url), 'utf8');
  assert.match(src, /if \(j && j\.warming\) scheduleWarmRefresh\(\);/);
  assert.match(src, /function scheduleWarmRefresh\(\)[\s\S]{0,400}loadList\(true\)\.then\(repaintList\)/);
});
