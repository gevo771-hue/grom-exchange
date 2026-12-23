/**
 * Owner 03.12: TRON / Solana quotes and the bridge-minimum check moved from the browser (no key, visitor's
 * IP limit) to the GROM server (GROM's LI.FI key, fee set server-side, shared cache).
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseNonEvmQuery, buildQuoteQs, fetchNonEvmQuote, probeBridgeMin, MIN_LADDER_USD, chainKind,
} from '../src/liquidity/lifi-nonevm.js';

const TRON = 'TNPeeaaFB7K9cmo4uQpcU32zGK8G1NYqeL';
const TRX = 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb';
const EVM = '0x118cbf00dd11bff8f316285cd0d5315db405b120';
const ETH = '0x0000000000000000000000000000000000000000';
const SOL = '11111111111111111111111111111111';
const SOL_ADDR = '9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM';
const FEE_ADDR = '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5';
const base = {
  fromChain: '728126428', toChain: '1', fromToken: TRX, toToken: ETH,
  fromAddress: TRON, toAddress: EVM, fromAmount: '20290016', slippage: '0.005',
};

const res = (status, body) => ({ status, json: async () => body });

test('only routes with a TRON or Solana leg, valid addresses for each side', () => {
  assert.equal(chainKind(728126428), 'tron');
  assert.equal(chainKind(1151111081099710), 'sol');
  assert.equal(chainKind(42161), 'evm');
  assert.equal(chainKind(20000000000001), null, 'Bitcoin keeps its own path');
  assert.equal(parseNonEvmQuery(base).ok, true);
  assert.equal(parseNonEvmQuery({ ...base, fromChain: '42161', fromToken: ETH, fromAddress: EVM }).ok, false, 'EVM-only → oc-quote');
  assert.equal(parseNonEvmQuery({ ...base, toAddress: TRON }).ok, false, 'a TRON address cannot receive on Ethereum');
  assert.equal(parseNonEvmQuery({ ...base, fromAddress: EVM }).ok, false);
  assert.equal(parseNonEvmQuery({ ...base, fromAmount: '0' }).ok, false);
  assert.equal(parseNonEvmQuery({ ...base, fromAmount: '1e9' }).ok, false);
  assert.equal(parseNonEvmQuery({ ...base, slippage: '0.9' }).ok, false);
  const sol = parseNonEvmQuery({ fromChain: '1151111081099710', toChain: '42161', fromToken: SOL, toToken: ETH, fromAddress: SOL_ADDR, toAddress: EVM, fromAmount: '100000000' });
  assert.equal(sol.ok, true);
});

test('the server sets integrator and the 0.2 % GROM fee itself — client values are ignored', () => {
  const parsed = parseNonEvmQuery({ ...base, fee: '0', feeAddress: '0x1111111111111111111111111111111111111111', integrator: 'evil' });
  const qs = buildQuoteQs(parsed.params);
  assert.equal(qs.get('integrator'), 'grom-exchange');
  assert.equal(qs.get('fee'), '0.002');
  assert.equal(qs.get('feeAddress').toLowerCase(), FEE_ADDR.toLowerCase());
  assert.equal(qs.get('toAddress'), EVM);
});

test('LI.FI answer is passed through with its status; GROM key is sent', async () => {
  const prev = process.env.LIFI_API_KEY;
  process.env.LIFI_API_KEY = 'test-key';
  try {
    const seen = [];
    const fetch = async (url, init) => { seen.push({ url, key: init.headers['x-lifi-api-key'] }); return res(200, { tool: 'near', estimate: { toAmount: '1' }, action: { toAddress: EVM } }); };
    const out = await fetchNonEvmQuote(parseNonEvmQuery(base).params, { fetch, noCache: true });
    assert.equal(out.status, 200);
    assert.equal(out.body.tool, 'near');
    assert.equal(seen.length, 1);
    assert.match(seen[0].url, /^https:\/\/li\.quest\/v1\/quote\?/);
    assert.match(seen[0].url, /fee=0\.002/);
    assert.equal(seen[0].key, 'test-key');
  } finally {
    if (prev === undefined) delete process.env.LIFI_API_KEY; else process.env.LIFI_API_KEY = prev;
  }
});

test('the first step of a longer route is never returned as the whole swap (23.12: HTX came back as TRX)', async () => {
  let steps = 0;
  const p = parseNonEvmQuery({ fromChain: 1, toChain: 728126428, fromToken: '0x0000000000000000000000000000000000000000',
    toToken: 'TUPM7K8REVzD2UdV4R5fe5M8XbnR2DdoJ6', fromAmount: '100000000000000000',
    fromAddress: '0x552008c0f6870c2f77e5cC1d2eb9bdff03e30Ea0', toAddress: 'T9yD14Nj9j7xAB4dbGeiX9h8unkKHxuWwb' }).params;
  const reply = (status, body) => ({ status, ok: status < 300, json: async () => body });
  const out = await fetchNonEvmQuote(p, { noCache: true, fetch: async (u) => {
    const url = String(u);
    if (url.endsWith('/advanced/routes')) return reply(200, { routes: [{ toAmount: '9', steps: [{ tool: 'near' }, { tool: 'sunswap' }] }] });
    if (url.endsWith('/advanced/stepTransaction')) { steps += 1; return reply(200, { transactionRequest: { data: '0x' }, estimate: { toAmount: '5' } }); }
    return reply(404, { code: 1002, message: 'No available quotes' });
  } });
  assert.equal(out.status, 404);
  assert.equal(steps, 0);
});

test('no route on /quote → the /advanced fallback runs on the server; validation and fee errors do not', async () => {
  const p = parseNonEvmQuery(base).params;
  const calls = [];
  const advOk = async (url) => {
    calls.push(url);
    if (url.includes('/quote?')) return res(404, { code: 1002, message: 'No available quotes' });
    if (url.endsWith('/advanced/routes')) return res(200, { routes: [{ toAmount: '5', steps: [{ tool: 'near', action: {} }] }] });
    if (url.endsWith('/advanced/stepTransaction')) return res(200, { tool: 'near', action: { toAddress: EVM }, transactionRequest: { data: '0x' }, estimate: { toAmount: '5' } });
    return res(500, {});
  };
  const a = await fetchNonEvmQuote(p, { fetch: advOk, noCache: true });
  assert.equal(a.status, 200);
  assert.equal(a.body._lifiAdvanced, true);
  assert.equal(calls.length, 3);

  for (const body of [{ code: 1011, message: 'Invalid toAddress: X' }, { code: 1011, message: "The integrator 'grom-exchange' is not configured for collecting fees" }]) {
    const c2 = [];
    const out = await fetchNonEvmQuote(p, { fetch: async (u) => { c2.push(u); return res(400, body); }, noCache: true });
    assert.equal(out.status, 400);
    assert.equal(out.body.message, body.message);
    assert.equal(c2.length, 1, 'no fallback for ' + body.message);
  }
  const rl = await fetchNonEvmQuote(p, { fetch: async () => res(429, {}), noCache: true });
  assert.equal(rl.status, 429);
  assert.equal(rl.body.code, 1005);
  const down = await fetchNonEvmQuote(p, { fetch: async () => { throw new Error('ECONNRESET'); }, noCache: true });
  assert.equal(down.status, 502);
});

test('cache: a route is kept 15 s, «no route» 30 s, a rate limit never', async () => {
  const store = new Map();
  const cache = { async get(k) { return store.get(k)?.v || null; }, async set(k, v, ttl) { store.set(k, { v, ttl }); } };
  const p = parseNonEvmQuery(base).params;
  let n = 0;
  await fetchNonEvmQuote(p, { fetch: async () => { n++; return res(200, { estimate: { toAmount: '1' } }); }, cache });
  await fetchNonEvmQuote(p, { fetch: async () => { n++; return res(200, { estimate: { toAmount: '1' } }); }, cache });
  assert.equal(n, 1);
  assert.equal([...store.values()][0].ttl, 15);
  const p2 = { ...p, fromAmount: '777' };
  await fetchNonEvmQuote(p2, { fetch: async (u) => (u.includes('/quote?') ? res(404, { code: 1002 }) : res(200, { routes: [] })), cache });
  assert.equal([...store.values()][1].ttl, 30);
  const p3 = { ...p, fromAmount: '888' };
  await fetchNonEvmQuote(p3, { fetch: async () => res(429, {}), cache });
  assert.equal(store.size, 2);
});

test('bridge minimum: first dollar size with a route, from the failed amount up; shared and cached', async () => {
  const store = new Map();
  const cache = { async get(k) { return store.get(k)?.v || null; }, async set(k, v, ttl) { store.set(k, { v, ttl }); } };
  const sizes = [];
  let inFlight = 0;
  let maxInFlight = 0;
  const fetch = async (url) => {
    if (url.includes('/token?')) return res(200, { priceUSD: '0.29', decimals: 6 });
    if (url.includes('/advanced/')) return res(200, { routes: [] });
    const u = new URL(url);
    const usd = Number(u.searchParams.get('fromAmount')) / 1e6 * 0.29;
    sizes.push(Math.round(usd));
    assert.equal(u.searchParams.get('fee'), '0.002');
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    await new Promise((r) => setTimeout(r, 5));
    inFlight -= 1;
    return usd >= 70 ? res(200, { estimate: { toAmount: '1' } }) : res(404, { code: 1002 });
  };
  const p = parseNonEvmQuery(base).params; // 20.29 TRX ≈ $5.88
  const out = await probeBridgeMin(p, { fetch, cache });
  assert.equal(out.usd, 75, '$50 no route, $100 ok → middle step $75 ok');
  assert.ok(Math.abs(out.amount - 75 / 0.29) < 1e-9);
  assert.deepEqual([...sizes].sort((a, b) => a - b), [6, 10, 20, 50, 75, 100, 150]);
  assert.equal(sizes[sizes.length - 1], 75, 'the middle step comes after the ladder');
  assert.ok(maxInFlight >= 6, 'the ladder sizes are asked together, not one after another');
  const again = await probeBridgeMin({ ...p, fromAmount: '1000' }, { fetch: async () => { throw new Error('must be cached'); }, cache });
  assert.equal(again.usd, 75, 'one probe per pair for everyone');
  assert.equal([...store.entries()].find(([k]) => k.startsWith('lifinx:min:'))[1].ttl, 1800);
  assert.deepEqual(MIN_LADDER_USD, [6, 10, 20, 50, 100, 150]);
});

test('bridge minimum: «above $150» only when every size says no route; rate limit → unknown (5 min)', async () => {
  const p = parseNonEvmQuery(base).params;
  const tok = (u) => u.includes('/token?') && res(200, { priceUSD: '0.29', decimals: 6 });
  const all1002 = await probeBridgeMin(p, { fetch: async (u) => tok(u) || (u.includes('/advanced/') ? res(200, { routes: [] }) : res(404, { code: 1002 })), noCache: true });
  assert.equal(all1002.above, 150);
  assert.ok(Math.abs(all1002.amount - 150 / 0.29) < 1e-9, 'the page shows it in the paid coin');
  const store = new Map();
  const cache = { async get(k) { return store.get(k)?.v || null; }, async set(k, v, ttl) { store.set(k, { v, ttl }); } };
  const limited = await probeBridgeMin(p, { fetch: async (u) => tok(u) || res(429, {}), cache });
  assert.deepEqual(limited, { unknown: true });
  assert.equal([...store.entries()].find(([k]) => k.startsWith('lifinx:min:'))[1].ttl, 300);
  const noPrice = await probeBridgeMin(p, { fetch: async () => res(404, {}), noCache: true });
  assert.deepEqual(noPrice, { unknown: true });
});

test('server routes: per-visitor limit, key required, LI.FI status passed through', async () => {
  const { readFileSync } = await import('node:fs');
  const { fileURLToPath } = await import('node:url');
  const { dirname, join } = await import('node:path');
  const srv = readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../src/server.js'), 'utf8');
  const block = srv.slice(srv.indexOf("app.get('/api/swap/lifi-x/quote'"), srv.indexOf('/** Public token list the swap picker'));
  assert.match(srv, /keyGenerator: visitorKey/);
  assert.match(srv, /cf-connecting-ip/);
  assert.match(block, /res\.set\('x-grom-lifi', '1'\)/);
  assert.match(block, /res\.status\(503\)/);
  assert.match(block, /res\.status\(out\.status\)\.json\(out\.body\)/);
  assert.ok(srv.indexOf("app.get('/api/swap/lifi-x/quote'") < srv.indexOf('app.use((err, _req'), 'mounted before the error handler');
});
