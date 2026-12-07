// 07.12 (owner: «и вот этим тоже займись» — the pauses left after #161): the LI.FI token list of the Stocks section
// (~7 MB, the start-up pause after every deploy) and the token-logo index (~8 MB) are now downloaded and reduced in
// the worker thread; the Stocks universe classifies the same tokens once instead of on every rebuild; big JSON parses
// in the pause records name the code that asked for them. These tests prove the results are the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {
  buildStocksUniverse, pickStockLifiTokens, cleanStockName,
} from '../src/market/stocks-universe.js';
import { buildCoinIndex, coinIndexToJson, coinIndexFromJson } from '../src/liquidity/token-logos.js';
import { workerTask, pmParseConfig, pmParseStats, resetPmParseWorker } from '../src/market/pm-events-parse.js';
import { parseCaller } from '../src/utils/loop-watch.js';

const dir = new URL('./fixtures/stocks/', import.meta.url);
const RAW_TEXT = fs.readFileSync(new URL('lifi-tokens-raw-0712.json', dir), 'utf8');
const RAW = JSON.parse(RAW_TEXT);
const CATALOG = JSON.parse(fs.readFileSync(new URL('catalog-0712.json', dir), 'utf8'));
const GOLDEN = JSON.parse(fs.readFileSync(new URL('golden-0712.json', dir), 'utf8')); // made with the code before 07.12
const DEFAULTS = { ...pmParseConfig };
const SRC = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
/** As stored/sent (JSON): the golden file was written the same way. */
const j = (x) => JSON.parse(JSON.stringify(x));

test('stock tokens and the universe are exactly what the code before 07.12 made (real LI.FI + catalog sample)', () => {
  const picked = pickStockLifiTokens(RAW);
  assert.deepEqual(j(picked), GOLDEN.picked);
  const kinds = new Set(GOLDEN.universe.flatMap((u) => u.variants.map((v) => v.k)));
  assert.deepEqual([...kinds].sort(), ['eq', 'on', 'r', 'rh', 'wt', 'x'], 'every kind of tokenized share is covered');
  const first = buildStocksUniverse({ catalog: JSON.parse(JSON.stringify(CATALOG)), lifiTokens: picked });
  assert.deepEqual(j(first), GOLDEN.universe);
  // second build from the same LI.FI object uses the cached classification — same result
  const again = buildStocksUniverse({ catalog: JSON.parse(JSON.stringify(CATALOG)), lifiTokens: picked });
  assert.deepEqual(j(again), GOLDEN.universe);
  // a changed LI.FI list is classified again
  const fewer = { ...picked };
  delete fewer[Object.keys(fewer)[0]];
  const other = buildStocksUniverse({ catalog: JSON.parse(JSON.stringify(CATALOG)), lifiTokens: fewer });
  assert.notDeepEqual(j(other), GOLDEN.universe);
  assert.deepEqual(buildStocksUniverse({ catalog: [], lifiTokens: null }), []);
  assert.deepEqual(pickStockLifiTokens(null), {});
});

test('cleaned names are the same with the name cache', () => {
  for (const n of ['Apple xStock', 'Tesla (Ondo Tokenized)', 'NVIDIA • Robinhood Token', 'Wrapped Coinbase ST0x', 'EQX Tokenized Meta', '', null, undefined, 'Plain Name ']) {
    assert.equal(cleanStockName(n), cleanStockName(n));
  }
  assert.equal(cleanStockName('Apple xStock'), 'Apple');
  assert.equal(cleanStockName('Wrapped Coinbase ST0x'), 'Coinbase');
  assert.equal(cleanStockName(null), '');
});

test('the token-logo index survives the trip from the worker unchanged', () => {
  const ix = buildCoinIndex({ 1: [
    { address: '0x' + 'a'.repeat(40), coinKey: 'USDC', logoURI: 'https://x/usdc.png', verificationStatus: 'verified' },
    { address: '0x' + 'b'.repeat(40), coinKey: 'USDC', logoURI: 'https://y/usdc.png' },
  ], 56: [{ address: '0x' + 'c'.repeat(40), coinKey: 'BNB', logoURI: 'https://z/bnb.png', verificationStatus: 'verified' }] });
  const back = coinIndexFromJson(JSON.parse(JSON.stringify(coinIndexToJson(ix))));
  assert.deepEqual(back, ix);
  assert.equal(coinIndexFromJson(null), null);
});

/** LI.FI stand-in serving the real sample. */
async function startLifi() {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    if (req.url.includes('fail')) { res.statusCode = 500; res.end('{}'); return; }
    res.setHeader('content-type', 'application/json');
    res.end(RAW_TEXT);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/v1/tokens`, calls, close: () => new Promise((r) => server.close(r)) };
}

test('the worker downloads and reduces: same stock tokens, disk cache written; LI.FI failure is not retried here', async (t) => {
  const lifi = await startLifi();
  const disk = `/tmp/grom-stock-lifi-test-${process.pid}.json`;
  t.after(async () => { await lifi.close(); try { fs.unlinkSync(disk); } catch (_) {} Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  const never = async () => { throw new Error('fallback must not run'); };
  const out = await workerTask('stockLifi', { url: lifi.url, params: { chains: '1,56' }, headers: {}, timeout: 5000, maxContentLength: 40 * 1024 * 1024, diskPath: disk }, { fallback: never });
  assert.deepEqual(out, GOLDEN.picked);
  assert.deepEqual(JSON.parse(fs.readFileSync(disk, 'utf8')).tokens, GOLDEN.picked);
  const ix = await workerTask('coinIndex', { url: lifi.url, params: {}, headers: {}, timeout: 5000, maxContentLength: 40 * 1024 * 1024 }, { fallback: never });
  assert.deepEqual(coinIndexFromJson(ix), buildCoinIndex(RAW.tokens));
  assert.equal(pmParseStats().tasks, 2);
  // LI.FI answers 500: rejected like the same request on the main thread (no second download)
  await assert.rejects(workerTask('stockLifi', { url: lifi.url + '?fail=1', params: {}, headers: {}, timeout: 5000 }, { fallback: never }));
  assert.equal(lifi.calls.length, 3);
});

test('no worker → the same work on the main thread', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.workerUrl = new URL('./fixtures/predict/worker-throws.mjs', import.meta.url);
  const out = await workerTask('stockLifi', { url: 'http://127.0.0.1:9/never' }, { fallback: async () => pickStockLifiTokens(RAW) });
  assert.deepEqual(j(out), GOLDEN.picked);
  assert.equal(pmParseStats().taskFallback, 1);
});

test('the server uses them; the stocks disk cache is written at most every 30 min', () => {
  assert.match(SRC, /await workerTask\('stockLifi', \{ \.\.\.req, diskPath: STOCK_LIFI_DISK \}/);
  assert.match(SRC, /const picked = pickStockLifiTokens\(data\);/);
  assert.match(SRC, /if \(Date\.now\(\) - _xstocksDiskAt < 30 \* 60_000\) return;/);
  const logos = fs.readFileSync(new URL('../src/liquidity/token-logos.js', import.meta.url), 'utf8');
  assert.match(logos, /await workerTask\('coinIndex', \{ url: LIFI_TOKENS, \.\.\.req \}/);
  assert.match(logos, /if \(get !== axios\.get\) return here\(\);/);
});

test('big parses name the code that asked for them', () => {
  const stack = 'Error\n    at JSON.gromTimedParse (file:///app/src/utils/loop-watch.js:110:30)\n    at transformData (/app/node_modules/axios/lib/x.js:1:1)\n    at async fetchCoinIndex (file:///app/src/liquidity/token-logos.js:133:20)';
  assert.equal(parseCaller(stack), 'token-logos.js:133');
  assert.equal(parseCaller('Error\n    at x (node:internal/a:1:1)'), '');
  assert.equal(parseCaller('Error\n    at y (C:\\app\\src\\market\\routes.js:12:3)'), 'routes.js:12');
});
