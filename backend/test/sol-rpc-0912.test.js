// 09.12 (owner, Phantom connected: «баланс не потягивает сол»): the public Solana node answers requests with a
// browser Origin «403 Access forbidden» (without Origin: 200), so every Solana read from the site returned 0 /
// failed — SOL/USDC/USDT balances, xStocks on Solana, a Solana swap's status. The site now reads through
// POST /api/wallet/sol-rpc. These tests: only three read methods with checked parameters, the next upstream on
// 403/429/5xx/busy, the answer shape the site already parses, a short cache and shared requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  normalizeSolRpcRequest, solRpcCall, handleSolRpc, resetSolRpcCache, solRpcUpstreams, PUBLIC_UPSTREAMS, TOKEN_PROGRAMS,
} from '../src/wallet/sol-rpc.js';

const PK = '54pTRRjQJoe613gCAKZB34dKjTJrpFgJzmkmPJvtYeT2';
const USDC = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const SIG = '5'.repeat(40) + 'A'.repeat(48);

test('only reads, with checked parameters; commitment and encoding are set by the server', () => {
  assert.deepEqual(normalizeSolRpcRequest({ method: 'getBalance', params: [PK] }),
    { method: 'getBalance', params: [PK, { commitment: 'confirmed' }], ttlMs: 10_000 });
  assert.deepEqual(normalizeSolRpcRequest({ method: 'getBalance', params: [PK, { commitment: 'finalized', extra: 1 }] }).params,
    [PK, { commitment: 'finalized' }]);
  assert.deepEqual(normalizeSolRpcRequest({ method: 'getTokenAccountsByOwner', params: [PK, { mint: USDC }, { encoding: 'base64' }] }).params,
    [PK, { mint: USDC }, { encoding: 'jsonParsed', commitment: 'confirmed' }]);
  const prog = [...TOKEN_PROGRAMS][1];
  assert.deepEqual(normalizeSolRpcRequest({ method: 'getTokenAccountsByOwner', params: [PK, { programId: prog }] }).params[1], { programId: prog });
  assert.deepEqual(normalizeSolRpcRequest({ method: 'getSignatureStatuses', params: [[SIG], { searchTransactionHistory: true }] }),
    { method: 'getSignatureStatuses', params: [[SIG], { searchTransactionHistory: true }], ttlMs: 1500 });

  const bad = [
    { method: 'sendTransaction', params: ['AAAA'] },
    { method: 'getAccountInfo', params: [PK] },
    { method: 'getBalance', params: ['0x95fb5b2f31a583d1b08be21f50efbdf8685eac8c'] },
    { method: 'getBalance', params: [] },
    { method: 'getTokenAccountsByOwner', params: [PK, { mint: USDC, programId: prog }] },
    { method: 'getTokenAccountsByOwner', params: [PK, { programId: PK }] },
    { method: 'getTokenAccountsByOwner', params: [PK] },
    { method: 'getSignatureStatuses', params: [[]] },
    { method: 'getSignatureStatuses', params: [Array(21).fill(SIG)] },
    { method: 'getSignatureStatuses', params: [['short']] },
    {},
  ];
  for (const b of bad) assert.throws(() => normalizeSolRpcRequest(b), (e) => e.status === 400, JSON.stringify(b));
});

function fakeFetch(answers) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    const a = answers[url];
    if (a instanceof Error) throw a;
    const { status = 200, json } = typeof a === 'function' ? a() : a;
    return { status, json: async () => json };
  };
  fn.calls = calls;
  return fn;
}

test('next upstream on 403 / 429 / 5xx / busy JSON-RPC error / network error; a real RPC error is returned', async () => {
  const ok = { json: { jsonrpc: '2.0', id: 1, result: { context: { slot: 1 }, value: 13069053 } } };
  for (const first of [{ status: 403, json: {} }, { status: 429, json: {} }, { status: 502, json: {} },
    { json: { error: { code: 429, message: 'Too many requests' } } }, new Error('ECONNRESET')]) {
    const f = fakeFetch({ a: first, b: ok });
    const out = await solRpcCall('getBalance', [PK, { commitment: 'confirmed' }], { upstreams: ['a', 'b'], fetchImpl: f });
    assert.deepEqual(out, { result: { context: { slot: 1 }, value: 13069053 } });
    assert.deepEqual(f.calls.map((c) => c.url), ['a', 'b']);
  }
  // A genuine RPC error (bad params) is an answer, not a reason to ask another node.
  const f2 = fakeFetch({ a: { json: { error: { code: -32602, message: 'Invalid param: WrongSize' } } }, b: ok });
  assert.deepEqual(await solRpcCall('getBalance', [PK], { upstreams: ['a', 'b'], fetchImpl: f2 }),
    { error: { code: -32602, message: 'Invalid param: WrongSize' } });
  assert.equal(f2.calls.length, 1);
  // All fail → 502.
  const f3 = fakeFetch({ a: { status: 403, json: {} }, b: new Error('timeout') });
  await assert.rejects(solRpcCall('getBalance', [PK], { upstreams: ['a', 'b'], fetchImpl: f3 }), (e) => e.status === 502);
  // The server never sends a browser Origin; only the JSON-RPC body.
  const f4 = fakeFetch({ a: ok });
  await solRpcCall('getBalance', [PK], { upstreams: ['a'], fetchImpl: f4 });
  assert.equal(Object.keys(f4.calls[0].init.headers).some((h) => /origin|cookie|authorization/i.test(h)), false);
  assert.deepEqual(f4.calls[0].body, { jsonrpc: '2.0', id: 1, method: 'getBalance', params: [PK] });
});

test('answers in the JSON-RPC shape the site parses; cached 10 s, shared while in flight, errors not cached', async () => {
  resetSolRpcCache();
  let n = 0;
  const f = fakeFetch({ a: () => { n += 1; return { json: { result: { value: n } } }; } });
  const opts = { upstreams: ['a'], fetchImpl: f };
  const [x, y] = await Promise.all([
    handleSolRpc({ method: 'getBalance', params: [PK], id: 7 }, opts),
    handleSolRpc({ method: 'getBalance', params: [PK] }, opts),
  ]);
  assert.deepEqual(x, { jsonrpc: '2.0', id: 7, result: { value: 1 } });
  assert.deepEqual(y, { jsonrpc: '2.0', id: 1, result: { value: 1 } });
  assert.equal(n, 1, 'one upstream call for two equal requests');
  assert.deepEqual((await handleSolRpc({ method: 'getBalance', params: [PK] }, opts)).result, { value: 1 }, 'cached');
  assert.equal(n, 1);
  // Parsers on the site: result.value for balances, result.value[0] for statuses.
  const s = await handleSolRpc({ method: 'getSignatureStatuses', params: [[SIG], { searchTransactionHistory: true }] },
    { upstreams: ['a'], fetchImpl: fakeFetch({ a: { json: { result: { value: [{ confirmationStatus: 'confirmed', err: null }] } } } }) });
  assert.equal(s.result.value[0].confirmationStatus, 'confirmed');
  // Errors are not cached.
  resetSolRpcCache();
  let m = 0;
  const g = fakeFetch({ a: () => { m += 1; return { json: { error: { code: -32602, message: 'bad' } } }; } });
  await handleSolRpc({ method: 'getBalance', params: [PK] }, { upstreams: ['a'], fetchImpl: g });
  await handleSolRpc({ method: 'getBalance', params: [PK] }, { upstreams: ['a'], fetchImpl: g });
  assert.equal(m, 2);
});

test('upstreams: own RPC first when configured, then the public ones', () => {
  assert.deepEqual(solRpcUpstreams({ liquidity: { solanaRpcUrl: '' } }), PUBLIC_UPSTREAMS);
  assert.deepEqual(solRpcUpstreams({ liquidity: { solanaRpcUrl: 'https://rpc.example' } }), ['https://rpc.example', ...PUBLIC_UPSTREAMS]);
});

test('route: POST /api/wallet/sol-rpc with its own rate limit (source check)', () => {
  const src = fs.readFileSync(new URL('../src/server.js', import.meta.url), 'utf8');
  assert.match(src, /app\.post\('\/api\/wallet\/sol-rpc', solRpcLimiter, async \(req, res\) => \{\n\s+const \{ solRpcRoute \} = await import\('\.\/wallet\/sol-rpc\.js'\);/);
  assert.doesNotMatch(src, /app\.get\('\/api\/wallet\/sol-rpc'/);
});

test('site: no Solana read goes to the public node from the browser; all through /api/wallet/sol-rpc (source check)', () => {
  const w = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  assert.doesNotMatch(w, /fetch\('https:\/\/api\.mainnet-beta\.solana\.com'/);
  assert.match(w, /async function gwSolRpcRaw\(method, params\) \{\n\s+const r = await fetch\('\/api\/wallet\/sol-rpc'/);
  assert.match(w, /const j = await gwSolRpcRaw\('getSignatureStatuses', \[\[sig\], \{ searchTransactionHistory: true \}\]\);/);
  assert.match(w, /document\.addEventListener\('grom:solana-connected', \(\) => \{ gwInvalidateMpCache\(\); run\(\); \}\);/);
});

test('site: Phantom / Trust / OKX / Bitget — Solana of the same wallet, asked once on an explicit connect (source check)', () => {
  const w = fs.readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  assert.match(w, /if \(s\.isPhantom\) return window\.phantom\?\.solana \|\| null;/);
  assert.match(w, /return gwSolProviderOfSigner\(\)\n\s+\|\| window\.trustwallet\?\.solana/);
  // 11.12: userAction marks the explicit connect, so the silent Solana probe may run there (not on page load).
  assert.match(w, /await gwFanOutSideChains\(\{ toast: true, userAction: true, interactiveSol: !!gwSolProviderOfSigner\(provider\) \}\);/);
  assert.match(w, /if \(!s && opts\.interactiveSol\) s = \(await gwSolInteractiveConnect\(\)\) \|\| '';/);
  // The Phantom row connects Phantom's EVM first (then Solana); Solana-only only without Phantom EVM.
  assert.match(w, /if \(phEth\?\.isPhantom && typeof phEth\.request === 'function'\) \{\n\s+try \{\n\s+return await connectWithProvider\(phEth, 'Phantom'\);/);
  // Disconnect ends the Solana side too.
  assert.match(w, /if \(oldSol\?\.isConnected && typeof oldSol\.disconnect === 'function'\) Promise\.resolve\(oldSol\.disconnect\(\)\)/);
  const html = fs.readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
  assert.match(html, /class="gw-chip-side"/);
  assert.match(html, /if \(evm && \/\^\[1-9A-HJ-NP-Za-km-z\]\{32,44\}\$\/\.test\(sol\)\) rows\.push\(\['Solana', sol\]\);/);
  assert.match(html, /act === 'copy-side' \? btn\.getAttribute\('data-side-addr'\)/);
});
