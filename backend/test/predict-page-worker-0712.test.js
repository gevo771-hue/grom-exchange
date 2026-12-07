// 07.12 (owner: «всё в отдельный поток»): a prediction refresh downloads ~25 MB per language every 90 s and far
// more on a full pass. The worker now downloads each catalog page from Gamma, trims it and makes the cards; the main
// thread only merges them. These tests run the real worker against a local Gamma stand-in and prove the page gives
// the same cards, ids and size as making them from the full events; any worker problem falls back to the main thread.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import zlib from 'node:zlib';
import { normalizePolymarket } from '../src/market/predict-normalize.js';
import { pmSeenKeys } from '../src/market/pm-events-fetch.js';
import { pmCardsPage, pmParseConfig, pmParseStats, resetPmParseWorker } from '../src/market/pm-events-parse.js';

const RAW_TEXT = fs.readFileSync(new URL('./fixtures/predict/gamma-events-0712.json', import.meta.url), 'utf8');
const DEFAULTS = { ...pmParseConfig };

/** 55 real events with new ids and a date far ahead (the worker runs on the real clock). */
const EVENTS = (() => {
  const base = JSON.parse(RAW_TEXT);
  const out = [];
  for (let i = 0; i < 5; i++) {
    for (const e of base) out.push({ ...e, id: `${e.id}${i}`, slug: `${e.slug}-${i}`, endDate: '2030-06-01T00:00:00Z', closed: false, active: true });
  }
  return out;
})();

/** Gamma stand-in: /events?offset&limit (&fail=<offset> answers 500 there), gzip when asked. */
async function startGamma() {
  const calls = [];
  const server = http.createServer((req, res) => {
    const u = new URL(req.url, 'http://x');
    const offset = Number(u.searchParams.get('offset')) || 0;
    const limit = Number(u.searchParams.get('limit')) || 20;
    calls.push({ offset, limit, locale: u.searchParams.get('locale'), tag: u.searchParams.get('tag_slug') });
    if (u.searchParams.get('fail') === String(offset)) { res.statusCode = 500; res.end('busy'); return; }
    const body = Buffer.from(JSON.stringify(EVENTS.slice(offset, offset + limit)));
    res.setHeader('content-type', 'application/json');
    if (/gzip/.test(String(req.headers['accept-encoding'] || ''))) {
      res.setHeader('content-encoding', 'gzip');
      res.end(zlib.gzipSync(body));
    } else res.end(body);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  return { url: `http://127.0.0.1:${server.address().port}/events`, calls, close: () => new Promise((r) => server.close(r)) };
}

const PARAMS = { closed: false, active: true, archived: false, order: 'volume24hr', ascending: false, limit: 100, offset: 0, locale: 'ru' };
const neverFallback = async () => { throw new Error('fallback must not run'); };

test('a page made in the worker = cards, ids and size made from the full events', async (t) => {
  const gamma = await startGamma();
  t.after(async () => { await gamma.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.eventsUrl = gamma.url;
  for (const locale of ['ru', 'en']) {
    const page = await pmCardsPage({ params: { ...PARAMS, locale }, locale, maxEvents: 2500, fallback: neverFallback });
    const events = EVENTS.slice(0, 100);
    assert.equal(page.count, events.length);
    assert.deepEqual(page.seen, pmSeenKeys(events));
    assert.deepEqual(page.cards, normalizePolymarket(events, { maxEvents: 2500, locale }));
    assert.ok(page.cards.length > 20, `${page.cards.length} cards`);
  }
  // chunks of 20, one after another, with the page's offset; the last one is short and ends the page
  assert.deepEqual(gamma.calls.slice(0, 3).map((c) => [c.offset, c.limit, c.locale]), [[0, 20, 'ru'], [20, 20, 'ru'], [40, 20, 'ru']]);
  assert.equal(gamma.calls.filter((c) => c.locale === 'ru').length, 3);
  assert.equal(pmParseStats().pages, 2);
  assert.equal(pmParseStats().pageFallback, 0);
});

test('page offset, tags, the event limit and a failing chunk behave as before', async (t) => {
  const gamma = await startGamma();
  t.after(async () => { await gamma.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.eventsUrl = gamma.url;
  const second = await pmCardsPage({ params: { ...PARAMS, offset: 20, limit: 20, tag_slug: 'nba' }, locale: 'ru', maxEvents: 2500, fallback: neverFallback });
  assert.equal(second.count, 20);
  assert.deepEqual(gamma.calls.at(-1), { offset: 20, limit: 20, locale: 'ru', tag: 'nba' });
  assert.deepEqual(second.cards, normalizePolymarket(EVENTS.slice(20, 40), { maxEvents: 2500, locale: 'ru' }));
  const capped = await pmCardsPage({ params: PARAMS, locale: 'en', maxEvents: 3, fallback: neverFallback });
  assert.equal(capped.cards.length, 3);
  assert.deepEqual(capped.cards, normalizePolymarket(EVENTS.slice(0, 100), { maxEvents: 3, locale: 'en' }));
  // a chunk that fails: the page keeps what came before it (the next refresh fills the rest)
  const broken = await pmCardsPage({ params: { ...PARAMS, fail: 40 }, locale: 'ru', maxEvents: 2500, fallback: neverFallback });
  assert.equal(broken.count, 40);
  assert.deepEqual(broken.cards, normalizePolymarket(EVENTS.slice(0, 40), { maxEvents: 2500, locale: 'ru' }));
  // nothing there
  const empty = await pmCardsPage({ params: { ...PARAMS, offset: 500 }, locale: 'ru', maxEvents: 2500, fallback: neverFallback });
  assert.deepEqual(empty, { count: 0, seen: [], cards: [] });
});

test('a worker that cannot start → the page is made on the main thread, then the worker is skipped for a while', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.workerUrl = new URL('./fixtures/predict/worker-throws.mjs', import.meta.url);
  const warn = console.warn;
  console.warn = () => {};
  try {
    let calls = 0;
    const fallback = async () => { calls += 1; return { count: 1, seen: ['a'], cards: [{ id: 'pm_a' }] }; };
    for (let i = 0; i < 3; i++) {
      assert.deepEqual(await pmCardsPage({ params: PARAMS, locale: 'ru', maxEvents: 2500, fallback }), { count: 1, seen: ['a'], cards: [{ id: 'pm_a' }] });
    }
    assert.equal(calls, 3);
    assert.equal(pmParseStats().pageFallback, 3);
    assert.ok(pmParseStats().skippedUntil);
    await pmCardsPage({ params: PARAMS, locale: 'ru', maxEvents: 2500, fallback });
    assert.equal(pmParseStats().pageMain, 1, 'skipped: straight to the main thread');
    assert.equal(calls, 4);
  } finally {
    console.warn = warn;
  }
});

test('a worker that hangs → time limit, main-thread page, and a fresh worker next time', async (t) => {
  const gamma = await startGamma();
  t.after(async () => { await gamma.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  Object.assign(pmParseConfig, { workerUrl: new URL('./fixtures/predict/worker-silent.mjs', import.meta.url), pageTimeoutMs: 200, eventsUrl: gamma.url });
  let calls = 0;
  const page = await pmCardsPage({ params: PARAMS, locale: 'ru', maxEvents: 2500, fallback: async () => { calls += 1; return { count: 0, seen: [], cards: [] }; } });
  assert.deepEqual(page, { count: 0, seen: [], cards: [] });
  assert.equal(calls, 1);
  assert.equal(pmParseStats().workerAlive, false, 'the stuck worker was stopped');
  pmParseConfig.workerUrl = DEFAULTS.workerUrl;
  pmParseConfig.pageTimeoutMs = null;
  const ok = await pmCardsPage({ params: PARAMS, locale: 'ru', maxEvents: 2500, fallback: neverFallback });
  assert.equal(ok.count, EVENTS.length);
});

test('the worker thread runs at a lower CPU priority (Linux)', { skip: !fs.existsSync('/proc/thread-self') }, async (t) => {
  const gamma = await startGamma();
  t.after(async () => { await gamma.close(); Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  pmParseConfig.eventsUrl = gamma.url;
  await pmCardsPage({ params: { ...PARAMS, limit: 20 }, locale: 'en', maxEvents: 2500, fallback: neverFallback });
  const nice = (tid) => {
    const stat = fs.readFileSync(`/proc/self/task/${tid}/stat`, 'utf8');
    return Number(stat.slice(stat.lastIndexOf(')') + 2).split(' ')[16]); // field 19: nice
  };
  const tids = fs.readdirSync('/proc/self/task');
  const values = tids.map(nice);
  assert.ok(values.includes(pmParseConfig.nice), `thread nice values ${values.join(',')}`);
  assert.equal(nice(process.pid), 0, 'the main thread keeps normal priority');
});
