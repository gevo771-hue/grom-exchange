// 07.12: the pause recorder named the last big parse — the CoinGecko coin list (3.7 MB, ~21 000 coins):
// «разбор JSON 3739 КБ — 357 мс (token-pages.js:109)», «… 361 мс (new-listings.js:503)». The worker thread now
// downloads and keeps it; new listings get all ids, contract → coin lines and a few coin entries; coin pages get the
// platforms of their coins. These tests prove the main thread ends up with the same data as before.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import { coinAddrLines, addrMapFromLines, coinsByIds } from '../src/market/cg-coin-list.js';
import { NL_PLATFORMS } from '../src/market/new-listings.js';
import { workerTask, pmParseConfig, resetPmParseWorker } from '../src/market/pm-events-parse.js';

const LIST_TEXT = fs.readFileSync(new URL('./fixtures/cg-coin-list-0712.json', import.meta.url), 'utf8');
const LIST = JSON.parse(LIST_TEXT);
const DEFAULTS = { ...pmParseConfig };
const EVM_ADDR = /^0x[a-fA-F0-9]{40}$/;

/** rememberOldAddrs as it was in new-listings.js before 07.12 (the oracle). */
function rememberOldAddrsBefore(list, fresh) {
  const out = new Map();
  const coins = new Map();
  for (const c of list) {
    const id = String(c.id || '');
    if (!id || fresh.has(id)) continue;
    let mine = false;
    for (const [pid, a] of Object.entries(c.platforms || {})) {
      const v = String(a || '').trim();
      if (!v) continue;
      out.set(EVM_ADDR.test(v) ? v.toLowerCase() : v, id);
      if (NL_PLATFORMS[pid]) mine = true;
    }
    if (mine) coins.set(id, { id, symbol: c.symbol, name: c.name, platforms: c.platforms });
  }
  return { out, coins };
}

test('contract → coin map and «old coins» are the same as rememberOldAddrs made (real CoinGecko sample)', () => {
  assert.ok(LIST.some((c) => c.platforms?.solana) && LIST.some((c) => !Object.keys(c.platforms || {}).length));
  assert.ok(LIST.some((c) => Object.values(c.platforms || {}).some((v) => v === '')), 'empty addresses in the sample');
  const lines = coinAddrLines(LIST);
  for (const freshIds of [[], LIST.slice(0, 5).map((c) => c.id), [LIST.at(-1).id]]) {
    const fresh = new Set(freshIds);
    const want = rememberOldAddrsBefore(LIST, fresh);
    assert.deepEqual(addrMapFromLines(lines, fresh), want.out);
    const byId = new Map(LIST.map((c) => [String(c.id), c]));
    const ids = [...new Set(LIST.map((c) => c.id))];
    const got = coinsByIds(byId, ids, { skip: freshIds, nlPlatforms: NL_PLATFORMS });
    assert.deepEqual(new Map(got.map((c) => [c.id, c])), want.coins);
  }
  // the same address on two coins: the later coin wins, as before
  const dup = LIST.at(-1);
  assert.equal(addrMapFromLines(lines).get(Object.values(dup.platforms)[0].toLowerCase()), dup.id);
  assert.deepEqual(addrMapFromLines(''), new Map());
});

test('coin entries by id keep the request order and leave out unknown ids', () => {
  const byId = new Map(LIST.map((c) => [String(c.id), c]));
  const ids = [LIST[3].id, 'no-such-coin', LIST[1].id];
  assert.deepEqual(coinsByIds(byId, ids).map((c) => c.id), [LIST[3].id, LIST[1].id]);
  assert.deepEqual(coinsByIds(byId, ids)[0], { id: LIST[3].id, symbol: LIST[3].symbol, name: LIST[3].name, platforms: LIST[3].platforms });
});

/** CoinGecko stand-in. */
async function startCg() {
  const calls = [];
  const server = http.createServer((req, res) => {
    calls.push(req.url);
    res.setHeader('content-type', 'application/json');
    res.end(req.url.includes('fail') ? '{"status":{"error_code":429}}' : LIST_TEXT);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/api/v3/coins/list`, calls, close: () => new Promise((r) => server.close(r)) };
}

test('the worker keeps the list: ids + lines, coins by id, platforms (downloaded once while fresh)', async (t) => {
  const cg = await startCg();
  t.after(async () => { await cg.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  const never = async () => { throw new Error('fallback must not run'); };
  const req = { url: cg.url, params: { include_platform: true }, headers: {}, timeout: 5000 };
  const missing = await workerTask('cgCoins', { ...req, ids: ['bitcoin'] }, { fallback: never });
  assert.deepEqual(missing, { missing: true }, 'nothing kept yet');
  const r = await workerTask('cgList', req, { fallback: never });
  assert.equal(r.n, LIST.length);
  assert.deepEqual(r.ids, LIST.map((c) => String(c.id)));
  assert.equal(r.addrLines, coinAddrLines(LIST));
  const ids = [LIST[10].id, LIST[200].id];
  const coins = await workerTask('cgCoins', { ...req, ids }, { fallback: never });
  assert.deepEqual(coins.coins, coinsByIds(new Map(LIST.map((c) => [String(c.id), c])), ids));
  const p = await workerTask('cgPlatforms', { ...req, ids: [...ids, 'no-such-coin'], maxAgeMs: 60_000 }, { fallback: never });
  assert.equal(p.n, LIST.length);
  const withPlatforms = ids.filter((id) => Object.keys(LIST.find((c) => c.id === id).platforms || {}).length);
  assert.deepEqual(p.found.map(([id]) => id), withPlatforms);
  assert.equal(cg.calls.length, 1, 'platforms came from the kept list');
  await workerTask('cgPlatforms', { ...req, ids, maxAgeMs: 0 }, { fallback: never });
  assert.equal(cg.calls.length, 2, 'too old → downloaded again');
  // a different list (other URL/params) is not mixed up
  assert.deepEqual(await workerTask('cgCoins', { ...req, params: { include_platform: false }, ids }, { fallback: never }), { missing: true });
});

test('new listings and coin pages use the worker in production and the old code in tests', () => {
  const nl = fs.readFileSync(new URL('../src/market/new-listings.js', import.meta.url), 'utf8');
  assert.match(nl, /const inWorker = get === axios\.get;/);
  assert.match(nl, /const w = inWorker \? await listFromWorker\(\) : null;/);
  assert.match(nl, /const fresh = w\.ids\.filter\(\(id\) => id && !state\.known\.has\(id\)\);/);
  assert.match(nl, /rememberOldAddrsFromLines\(w\.addrLines\);/);
  assert.match(nl, /const coin = \(oldCoins \|\| remote\)\.get\(String\(m\.id\)\);/);
  const tp = fs.readFileSync(new URL('../src/market/token-pages.js', import.meta.url), 'utf8');
  assert.match(tp, /if \(get !== axios\.get\) return loadPlatforms\(\);/);
  assert.match(tp, /const map = await platformsFor\(/);
});
