// 07.12 (owner: «и вот этим тоже займись» — the remaining pauses): with the caller now named in pause records, the
// server showed «пауза 463 мс · шли: GET /api/swap/holdings-tokens · разбор JSON 8839 КБ — 165 мс
// (holdings-tokens.js:85)» — LI.FI's token list of 14 networks for the swap's «You pay» discovery, parsed on the
// main thread at the first visit after a start and every 6 h. It is downloaded and reduced in the worker now.
// These tests: the worker builds exactly what the main thread built; LI.FI failures and an empty catalog are not
// downloaded a second time; without the worker the same build runs on the main thread.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {
  buildHoldingsPayload, holdingsToJson, holdingsFromJson, HOLDINGS_CHAINS,
} from '../src/liquidity/holdings-tokens.js';
import { workerTask, pmParseConfig, pmParseStats, resetPmParseWorker } from '../src/market/pm-events-parse.js';

const DEFAULTS = { ...pmParseConfig };
const hex = (i, pad = '0') => '0x' + i.toString(16).padStart(40, pad);
const tok = (over) => ({
  address: '0x912CE59144191C1204E64559FE8253a0e49E6548', symbol: 'ARB', decimals: 18, priceUSD: '0.31',
  volumeUSD24H: 11_000_000, marketCapUSD: 1_100_000_000, verificationStatus: 'verified',
  logoURI: 'https://example.com/arb.png', ...over,
});
/** LI.FI-like answer: a big chain (volume bar, cap 200), a small chain (verified kept), junk, a chain GROM skips. */
const LIFI = {
  tokens: {
    42161: [
      tok(),
      ...Array.from({ length: 520 }, (_, i) => tok({ address: hex(i + 1), symbol: 'T' + i, volumeUSD24H: i * 100, marketCapUSD: i % 7 ? 0 : 2_000_000, logoURI: i % 3 ? `https://example.com/t${i}.png` : '' })),
      tok({ address: hex(9001), symbol: 'bad sym!' }),
      tok({ address: '0x0000000000000000000000000000000000000000', symbol: 'ETH' }),
    ],
    8453: Array.from({ length: 30 }, (_, i) => tok({ address: hex(i + 10, 'a'), symbol: 'STK' + i, volumeUSD24H: 0, marketCapUSD: 0, verificationStatus: i % 2 ? 'verified' : 'unverified' })),
    56: [tok({ address: hex(77), symbol: 'BNBX', priceUSD: '0' })],
    999999: [tok({ address: hex(5), symbol: 'SKIP' })],
  },
};
const LIFI_TEXT = JSON.stringify(LIFI);

async function startLifi(body = LIFI_TEXT) {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    if (req.url.includes('fail')) { res.statusCode = 500; res.end('{}'); return; }
    res.setHeader('content-type', 'application/json');
    res.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/v1/tokens`, calls, close: () => new Promise((r) => server.close(r)) };
}
const req = (url) => ({ url, params: { chains: HOLDINGS_CHAINS.join(','), extended: true }, headers: {}, timeout: 5000, maxContentLength: 64 * 1024 * 1024, at: 1765000000000 });
const never = async () => { throw new Error('fallback must not run'); };

test('JSON form of the built list round-trips (logos Map ↔ pairs)', () => {
  const built = buildHoldingsPayload(LIFI, 42);
  const back = holdingsFromJson(JSON.parse(JSON.stringify(holdingsToJson(built))));
  assert.deepEqual(back.payload, built.payload);
  assert.deepEqual(back.logos, built.logos);
  assert.ok(built.logos.size > 100);
  assert.deepEqual(Object.keys(built.payload.chains).sort(), ['42161', '8453']);
  assert.deepEqual(holdingsFromJson(null), { payload: null, logos: new Map() });
});

test('the worker builds exactly what the main thread built; failures are not downloaded twice', async (t) => {
  const lifi = await startLifi();
  t.after(async () => { await lifi.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  const j = await workerTask('holdingsTokens', req(lifi.url), { fallback: never });
  const got = holdingsFromJson(j);
  const want = buildHoldingsPayload(LIFI, 1765000000000);
  assert.deepEqual(got.payload, want.payload);
  assert.deepEqual(got.logos, want.logos);
  assert.equal(got.payload.at, 1765000000000);
  assert.ok(decodeURIComponent(lifi.calls[0]).includes('chains=1,42161,') && lifi.calls[0].includes('extended=true'), lifi.calls[0]);
  assert.equal(pmParseStats().tasks, 1);
  // LI.FI answers 500 → rejected, no second download on the main thread, the worker is not blamed
  await assert.rejects(workerTask('holdingsTokens', req(lifi.url + '?fail=1'), { fallback: never }));
  assert.equal(lifi.calls.length, 2);
  assert.equal(pmParseStats().taskFallback, 0);
});

test('an empty catalog is the same error as on the main thread, without a second download', async (t) => {
  const lifi = await startLifi(JSON.stringify({ tokens: {} }));
  t.after(async () => { await lifi.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  await assert.rejects(workerTask('holdingsTokens', req(lifi.url), { fallback: never }), /empty token catalog/);
  assert.throws(() => buildHoldingsPayload({ tokens: {} }), /empty token catalog/);
  assert.equal(lifi.calls.length, 1);
});

test('no worker → the same build on the main thread', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.workerUrl = new URL('./fixtures/predict/worker-throws.mjs', import.meta.url);
  const j = await workerTask('holdingsTokens', req('http://127.0.0.1:9/never'), {
    fallback: async () => holdingsToJson(buildHoldingsPayload(LIFI, 7)),
  });
  assert.deepEqual(holdingsFromJson(j).payload, buildHoldingsPayload(LIFI, 7).payload);
});

test('production path goes through the worker; tests with their own fetcher keep the old path (source check)', () => {
  const src = fs.readFileSync(new URL('../src/liquidity/holdings-tokens.js', import.meta.url), 'utf8');
  assert.match(src, /fetcher \? buildHoldingsPayload\(await fetcher\(\), now\(\)\) : await buildInWorker\(now\(\)\)/);
  assert.match(src, /workerTask\('holdingsTokens', \{ \.\.\.holdingsRequest\(\), at \}/);
  const w = fs.readFileSync(new URL('../src/market/pm-events-worker.js', import.meta.url), 'utf8');
  assert.match(w, /cgPlatforms: cgPlatformsTask, holdingsTokens \};/);
});
