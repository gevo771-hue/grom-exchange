/**
 * Owner 03.12 «делай»: token lists, prices, bridge status and Bitcoin/stocks quotes go through the GROM server
 * (GROM's LI.FI key, shared cache) instead of each visitor's IP limit at li.quest.
 */
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import vm from 'node:vm';
import { buildReadQuery, lifiRead, _resetReadCache, OPS } from '../src/liquidity/lifi-read-proxy.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const FEE_ADDR = '0xCFeF272536D6E91A4945063d40ac7CbA7Eb657B5';
const txt = (status, body) => ({ status, text: async () => JSON.stringify(body) });
beforeEach(() => _resetReadCache());

test('only whitelisted parameters are forwarded; bad values are refused', () => {
  const t = buildReadQuery('tokens', { chains: '1,42161', evil: 'x', integrator: 'y' });
  assert.equal(t.qs.toString(), 'chains=1%2C42161&extended=true');
  assert.ok(buildReadQuery('tokens', { chains: '1;DROP' }).error);
  assert.equal(buildReadQuery('token', { chain: '56', token: '0x3B4de3c7855C03bB9F50ea252cD2c9FA1125Ab07' }).qs.get('chain'), '56');
  assert.ok(buildReadQuery('token', { chain: '56' }).error, 'token required');
  assert.ok(buildReadQuery('token', { chain: '56', token: '0x12&fee=0' }).error);
  assert.ok(buildReadQuery('status', { txHash: 'abc' }).error);
  assert.equal(buildReadQuery('status', { txHash: '5c135d68390f54e27b2233322975a36c80c22f4c1a56686000ef82044242706e', bridge: 'thorchain' }).qs.get('bridge'), 'thorchain');
  assert.ok(buildReadQuery('nope', {}).error);
  assert.deepEqual(Object.keys(OPS).sort(), ['quote', 'status', 'token', 'tokens']);
});

test('quotes: the server sets integrator and the 0.2 % fee; client values are ignored; THORChain filter kept', () => {
  const q = buildReadQuery('quote', {
    fromChain: '20000000000001', toChain: '42161', fromToken: 'bitcoin', toToken: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831',
    fromAmount: '100000', fromAddress: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh', toAddress: '0x118cbf00dd11bff8f316285cd0d5315db405b120',
    slippage: '0.02', allowBridges: 'thorchain', fee: '0', feeAddress: '0x1111111111111111111111111111111111111111', integrator: 'evil',
  });
  assert.equal(q.qs.get('integrator'), 'grom-exchange');
  assert.equal(q.qs.get('fee'), '0.002');
  assert.equal(q.qs.get('feeAddress').toLowerCase(), FEE_ADDR.toLowerCase());
  assert.equal(q.qs.get('allowBridges'), 'thorchain');
  assert.ok(buildReadQuery('quote', { fromChain: '1', toChain: '1', fromToken: 'a', toToken: 'b', fromAmount: '1', fromAddress: '0x118cbf00dd11bff8f316285cd0d5315db405b120', slippage: '0.9' }).error);
});

test('pass-through, GROM key, one upstream call for many visitors, cache by result', async () => {
  const prev = process.env.LIFI_API_KEY;
  process.env.LIFI_API_KEY = 'k1';
  try {
    let n = 0;
    let key = null;
    let clock = 1_000_000;
    const deps = { fetch: async (u, init) => { n++; key = init.headers['x-lifi-api-key']; return txt(200, { tokens: { 1: [{ symbol: 'USDC' }] } }); }, now: () => clock };
    const [a, b] = await Promise.all([lifiRead('tokens', { chains: '1' }, deps), lifiRead('tokens', { chains: '1' }, deps)]);
    assert.equal(n, 1, 'concurrent visitors share one upstream call');
    assert.equal(a.status, 200);
    assert.equal(JSON.parse(b.text).tokens[1][0].symbol, 'USDC');
    assert.equal(key, 'k1');
    clock += 29 * 60_000;
    await lifiRead('tokens', { chains: '1' }, deps);
    assert.equal(n, 1, 'token list kept 30 min');
    clock += 2 * 60_000;
    await lifiRead('tokens', { chains: '1' }, deps);
    assert.equal(n, 2);
  } finally {
    if (prev === undefined) delete process.env.LIFI_API_KEY; else process.env.LIFI_API_KEY = prev;
  }
});

test('rate limits are not cached, network failure → 502, LI.FI errors passed through', async () => {
  let n = 0;
  const r1 = await lifiRead('token', { chain: '1', token: '0x0000000000000000000000000000000000000000' }, { fetch: async () => { n++; return txt(429, { code: 1005 }); } });
  assert.equal(r1.status, 429);
  await lifiRead('token', { chain: '1', token: '0x0000000000000000000000000000000000000000' }, { fetch: async () => { n++; return txt(200, { priceUSD: '1' }); } });
  assert.equal(n, 2);
  const down = await lifiRead('status', { txHash: '0x' + 'a'.repeat(64) }, { fetch: async () => { throw new Error('ECONNRESET'); } });
  assert.equal(down.status, 502);
  const nq = await lifiRead('quote', { fromChain: '1', toChain: '42161', fromToken: '0x0000000000000000000000000000000000000000', toToken: '0xaf88d065e77c8cC2239327C5EDb3A432268e5831', fromAmount: '1000', fromAddress: '0x118cbf00dd11bff8f316285cd0d5315db405b120' },
    { fetch: async () => txt(404, { code: 1002, message: 'No available quotes' }) });
  assert.equal(nq.status, 404);
  assert.equal(JSON.parse(nq.text).code, 1002);
  const bad = await lifiRead('token', { chain: '1' }, { fetch: async () => { throw new Error('must not call'); } });
  assert.equal(bad.status, 422);
});

test('server route: /api/lifi/:op with per-visitor limits, key required, marked x-grom-lifi', () => {
  const srv = readFileSync(join(__dirname, '../src/server.js'), 'utf8');
  const block = srv.slice(srv.indexOf("app.get('/api/lifi/:op'"), srv.indexOf('/** Public token list the swap picker'));
  assert.match(block, /lifiReadLimiter/);
  assert.match(block, /req\.params\.op === 'quote' \? lifiReadQuoteLimiter/);
  assert.match(block, /res\.set\('x-grom-lifi', '1'\)/);
  assert.match(block, /status\(503\)/);
  assert.match(srv, /max: 400[\s\S]{0,120}keyGenerator: visitorKey/);
});

test('page: gwLifiFetch maps li.quest reads to /api/lifi and falls back only when the server cannot', async () => {
  const src = readFileSync(join(__dirname, '../../frontend/public/grom-wallet.js'), 'utf8');
  const fn = src.slice(src.indexOf('async function gwLifiFetch('), src.indexOf('try { window.gwLifiFetch = gwLifiFetch; } catch (_) {}'));
  const run = async (serverReply, url, init) => {
    const calls = [];
    const ctx = {
      window: {}, URL, URLSearchParams, String, Date, Promise,
      fetch: async (u) => {
        calls.push(String(u));
        if (String(u).startsWith('/api/lifi/')) return serverReply;
        return { status: 200, ok: true, headers: { get: () => null } };
      },
    };
    vm.createContext(ctx);
    vm.runInContext(`${fn}\nthis.f = gwLifiFetch;`, ctx);
    await ctx.f(url, init);
    return { calls, ctx };
  };
  const ok = { status: 200, ok: true, headers: { get: (h) => (h === 'x-grom-lifi' ? '1' : null) } };
  const a = await run(ok, 'https://li.quest/v1/tokens?chains=56');
  assert.deepEqual(a.calls, ['/api/lifi/tokens?chains=56']);
  const q = await run(ok, `https://li.quest/v1/quote?fromChain=1&toChain=42161&integrator=grom-exchange&fee=0.002&feeAddress=${FEE_ADDR}&allowBridges=thorchain`);
  assert.equal(q.calls.length, 1);
  assert.doesNotMatch(q.calls[0], /fee|integrator/, 'the server sets fee and integrator');
  assert.match(q.calls[0], /allowBridges=thorchain/);
  const old = await run({ status: 404, ok: false, headers: { get: () => null } }, 'https://li.quest/v1/token?chain=1&token=0x0000000000000000000000000000000000000000');
  assert.equal(old.calls.length, 2, 'older server → li.quest directly');
  assert.match(old.calls[1], /^https:\/\/li\.quest\/v1\/token\?/);
  const again = await (async () => { const ctx = old.ctx; await ctx.f('https://li.quest/v1/token?chain=1&token=0x0000000000000000000000000000000000000001'); return true; })();
  assert.ok(again);
  const limited = await run({ status: 429, ok: false, headers: { get: () => null } }, 'https://li.quest/v1/status?txHash=' + 'a'.repeat(64));
  assert.equal(limited.calls.length, 1, 'visitor limit → no li.quest call');
  const post = await run(ok, 'https://li.quest/v1/advanced/routes', { method: 'POST' });
  assert.deepEqual(post.calls, ['https://li.quest/v1/advanced/routes'], 'only GET reads are mapped');
  const n = (src.match(/\(typeof gwLifiFetch === 'function' \? gwLifiFetch : fetch\)\(`\$\{(GW_LIFI_ENDPOINT|base|gwLifiEndpoint\(\))\}\/(token|tokens|status|quote)/g) || []).length;
  assert.equal(n, 12, 'all 12 read call sites use gwLifiFetch');
  const html = readFileSync(join(__dirname, '../../frontend/public/index.html'), 'utf8');
  assert.match(html, /\(window\.gwLifiFetch \|\| fetch\)\('https:\/\/li\.quest\/v1\/tokens/);
});

test('route box: no «estimate only · swap unavailable» + rate anywhere; minimum in the paid coin, dollars in brackets', () => {
  const src = readFileSync(join(__dirname, '../../frontend/public/grom-wallet.js'), 'utf8');
  assert.doesNotMatch(src, /swap_estimate_only/);
  const i = src.indexOf('/* Preview-only mid from CoinGecko path');
  const box = src.slice(i, src.indexOf('return;', src.indexOf('routeEl.innerHTML', i)));
  assert.doesNotMatch(box, /gwDsRateLine|mid\.rate\.toFixed/, 'no «1 TRX ≈ …» line in the no-route box');
  assert.match(box, /<span class="v">\$\{badge\}<\/span>/);
  assert.match(box, /gwTx\('swap_min_badge', \{ amt, sym: fromSym \}/);
  assert.match(box, /gwTx\('swap_badge_checking'/);
  const i18n = readFileSync(join(__dirname, '../../frontend/public/grom-i18n-extra.js'), 'utf8');
  assert.doesNotMatch(i18n, /swap_estimate_only|только оценка/);
  assert.match(i18n, /EXTRA\.ru\.swap_bridge_min_known = "Обмен \{from\} → \{to\} доступен от ≈ \{amt\} \{fromSym\} \(≈ \$\{usd\}\)\."/);
  assert.match(i18n, /EXTRA\.ru\.swap_min_badge = "мин\. ≈ \{amt\} \{sym\}"/);
  for (const k of ['swap_min_badge', 'swap_min_badge_above', 'swap_bridge_min_checking', 'swap_badge_checking',
    'swap_badge_searching', 'swap_badge_no_route', 'swap_badge_need_wallet']) {
    for (const l of ['ru', 'en', 'es', 'ar', 'zh', 'hi', 'tr']) assert.match(i18n, new RegExp(`EXTRA\\.${l}\\.${k} = "`), `${l}.${k}`);
  }
});
