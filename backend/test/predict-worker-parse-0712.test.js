// 07.12: after deploy #391 the only server pause left was ~0.4 s — parsing a 5 MB chunk of 20 top prediction events
// on the main thread. Gamma pages are now parsed in a worker thread that keeps only the fields the catalog reads.
// These tests prove the catalog built from the trimmed events is identical, and that any worker problem falls
// back to the old main-thread parse.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isUsElection2026 } from '../src/market/predict-election.js';
import { isPmStubTitle, expandPmStubTitle } from '../src/market/predict-title.js';
import { pmCategory } from '../src/market/predict-category.js';
import { isCurrentPmEnd } from '../src/market/predict-freshness.js';
import {
  slimPmEvents, PM_EVENT_FIELDS, PM_MARKET_FIELDS, PM_FIRST_MARKET_EXTRA_FIELDS, PM_TAG_FIELDS, PM_SERIES_FIELDS,
} from '../src/market/pm-events-slim.js';
import { parsePmEvents, pmParseConfig, pmParseStats, resetPmParseWorker } from '../src/market/pm-events-parse.js';

const SRC = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
const RAW_TEXT = fs.readFileSync(new URL('./fixtures/predict/gamma-events-0712.json', import.meta.url), 'utf8');
const RAW = JSON.parse(RAW_TEXT);
const DEFAULTS = { ...pmParseConfig };

function sliceFn(startMarker) {
  const a = SRC.indexOf(startMarker);
  assert.ok(a >= 0, startMarker);
  return [a, SRC.indexOf('\n}\n', a) + 3];
}

/** normalizePolymarket and its helpers, exactly as in routes.js. */
const NORMALIZE_SRC = SRC.slice(SRC.indexOf('function safeJson('), sliceFn('function normalizePolymarket(')[1]);
const normalizePolymarket = (() => {
  const locales = SRC.slice(SRC.indexOf('const PM_LOCALES'), sliceFn('function pmLocale(')[1]);
  return new Function(
    'isUsElection2026', 'isPmStubTitle', 'expandPmStubTitle', 'pmCategory', 'isCurrentPmEnd',
    'PREDICT_MAX_EVENTS', 'PREDICT_MAX_OUTCOMES',
    `${locales}\n${NORMALIZE_SRC}\nreturn normalizePolymarket;`,
  )(isUsElection2026, isPmStubTitle, expandPmStubTitle, pmCategory, isCurrentPmEnd, 2500, 12);
})();

/** Events go live/expire with the clock — run at the times the samples were taken (and after some ended). */
const NOWS = ['2026-11-15T12:00:00Z', '2026-12-07T07:00:00Z', '2026-12-07T09:00:00Z', '2026-12-31T23:00:00Z'];
function atTime(iso, fn) {
  const real = Date.now;
  Date.now = () => Date.parse(iso);
  try { return fn(); } finally { Date.now = real; }
}

/** Real events plus edge cases the catalog code handles differently. */
function variants() {
  const c = () => JSON.parse(RAW_TEXT);
  const out = c();
  const nba = c().find((e) => String(e.slug).startsWith('nba-'));
  // a non-sports multi-outcome event that makes a card (so the picture/title paths below are reached)
  const multiCards = atTime(NOWS[1], () => normalizePolymarket(c())).filter((m) => m.rows.length > 1 && !m.match);
  const multi = c().find((e) => String(e.id) === multiCards[0].eventId);
  out.push({ ...multi, id: 'v1', image: '', icon: '' }); // picture from the first market
  out.push({ ...multi, id: 'v2', image: '', icon: '', markets: [{ ...multi.markets[0], closed: true }, ...multi.markets.slice(1)] });
  out.push({ ...multi, id: 'v3', title: '' }); // title from market questions
  out.push({ ...multi, id: 'v4', title: '', question: 'Event question?', markets: multi.markets.filter((m) => !m.closed).slice(0, 1) });
  out.push({ ...nba, id: 'v5', markets: nba.markets.map((m) => ({ ...m, sportsMarketType: undefined })) }); // moneyline by slug
  out.push({ ...multi, id: 'v6', tags: [{ label: 'Esports' }, { slug: 'x', label: 'y', id: '5', forceShow: true }], series: [{ slug: 'lol-worlds', title: 'x' }], category: 'Sports' });
  out.push({ ...multi, id: 'v7', tags: [{ slug: 'midterms' }], slug: 'senate-2026-x' });
  out.push({ id: 'v8', slug: 'no-markets', title: 'No markets', endDate: '2027-01-01T00:00:00Z' });
  out.push({ ...multi, id: 'v9', markets: 'not-a-list' });
  out.push(null, 7, 'str', [1, 2]);
  out.push({ ...multi, id: 'v10', active: false });
  out.push({ ...multi, id: 'v11', slug: undefined, id2: 'x', markets: multi.markets.map((m, i) => (i === 1 ? { ...m, enableOrderBook: false } : m)) });
  return JSON.parse(JSON.stringify(out));
}

test('the catalog built from trimmed events is identical to the one built from full Gamma events', () => {
  const raw = variants();
  const slim = slimPmEvents(JSON.parse(JSON.stringify(raw)));
  let cards = 0;
  for (const now of NOWS) {
    for (const locale of ['en', 'ru', 'zh', 'tr']) {
      const a = atTime(now, () => normalizePolymarket(raw, { locale }));
      const b = atTime(now, () => normalizePolymarket(slim, { locale }));
      assert.deepEqual(b, a, `${now} ${locale}`);
      cards += a.length;
    }
  }
  // The comparison actually exercised the catalog: cards, sports match lines, pictures, multi-row events.
  const sample = atTime(NOWS[1], () => normalizePolymarket(raw, { locale: 'en' }));
  assert.ok(cards > 40, `cards ${cards}`);
  assert.ok(sample.some((m) => m.match), 'a sports match card');
  assert.ok(sample.some((m) => m.rows.length > 3), 'a multi-outcome card');
  assert.ok(sample.every((m) => m.img), 'pictures');
  const byId = new Map(sample.map((m) => [m.eventId, m]));
  for (const id of ['v1', 'v2', 'v3', 'v4', 'v5', 'v6', 'v7', 'v11']) assert.ok(byId.has(id), `variant ${id} makes a card`);
  for (const id of ['v8', 'v9', 'v10']) assert.ok(!byId.has(id), `variant ${id} makes no card`);
  const v1 = raw.find((e) => e?.id === 'v1');
  assert.equal(byId.get('v1').img, v1.markets[0].image || v1.markets[0].icon, 'picture from the first market');
  assert.equal(byId.get('v7').usElection, true);
  assert.equal(byId.get('v5').match?.a.length > 0, true, 'moneyline found by slug');
  // id/slug bookkeeping in fillPredictCatalog reads the same values.
  const ids = (list) => list.map((e) => [e?.id, e?.slug, typeof e]);
  assert.deepEqual(ids(slim), ids(raw));
  assert.equal(slim.length, raw.length);
});

test('trimming keeps ~1/4 of the bytes and never invents fields', () => {
  const slim = slimPmEvents(RAW);
  const before = RAW_TEXT.length;
  const after = JSON.stringify(slim).length;
  assert.ok(after < before * 0.4, `${after} of ${before}`);
  for (const ev of slim) {
    for (const k of Object.keys(ev)) assert.ok(PM_EVENT_FIELDS.includes(k), k);
    ev.markets.forEach((m, i) => {
      for (const k of Object.keys(m)) {
        assert.ok(PM_MARKET_FIELDS.includes(k) || (i === 0 && PM_FIRST_MARKET_EXTRA_FIELDS.includes(k)), `${i}:${k}`);
      }
    });
  }
  assert.deepEqual(slimPmEvents({ error: 'x' }), []);
  assert.deepEqual(slimPmEvents(null), []);
  assert.deepEqual(slimPmEvents([{}]), [{}]);
});

test('every field the catalog code reads is kept (static check of routes.js and the helpers)', () => {
  const helpers = ['predict-category.js', 'predict-election.js', 'predict-title.js', 'predict-freshness.js']
    .map((f) => fs.readFileSync(new URL(`../src/market/${f}`, import.meta.url), 'utf8')).join('\n');
  const grab = (src, re) => new Set([...src.matchAll(re)].map((x) => x[1]));
  const evKeys = grab(NORMALIZE_SRC + helpers, /\b(?:ev|event)\??\.(\w+)/g);
  const mKeys = grab(NORMALIZE_SRC, /\bm\??\.(\w+)/g);
  const m0Keys = grab(NORMALIZE_SRC, /\bmk\[0\]\??\.(\w+)/g);
  const tagKeys = grab(helpers, /\bt\??\.(\w+)/g);
  const seriesKeys = grab(helpers, /series\[0\]\??\.(\w+)/g);
  for (const k of evKeys) assert.ok(PM_EVENT_FIELDS.includes(k), `event.${k}`);
  for (const k of mKeys) assert.ok(PM_MARKET_FIELDS.includes(k), `market.${k}`);
  for (const k of m0Keys) assert.ok(PM_MARKET_FIELDS.includes(k) || PM_FIRST_MARKET_EXTRA_FIELDS.includes(k), `markets[0].${k}`);
  for (const k of tagKeys) assert.ok(PM_TAG_FIELDS.includes(k), `tag.${k}`);
  for (const k of seriesKeys) assert.ok(PM_SERIES_FIELDS.includes(k), `series.${k}`);
  assert.ok(evKeys.size >= 12 && mKeys.size >= 12, 'the scan found the reads');
  // The fill code only passes events to normalizePolymarket and reads id/slug; nothing else keeps them.
  const fill = SRC.slice(SRC.indexOf('async function fillPredictCatalog('), SRC.indexOf('function schedulePredictFill('));
  assert.deepEqual([...grab(fill, /\bev\??\.(\w+)/g)].sort(), ['id', 'slug']);
  const merge = SRC.slice(SRC.indexOf('function mergePredictEvents('), SRC.indexOf('/** Progressive fill'));
  assert.ok(!/\bevents\[|events\.(?!length)/.test(merge.replace('normalizePolymarket(events', '')), 'merge only normalizes');
});

test('every field read at run time is kept (recorded on real events)', () => {
  const seen = { event: new Set(), market: new Set(), market0: new Set(), tag: new Set(), series: new Set() };
  const wrap = (level, obj) => (obj && typeof obj === 'object' && !Array.isArray(obj)
    ? new Proxy(obj, {
      get(t, k, r) {
        const v = Reflect.get(t, k, r);
        if (typeof k !== 'string') return v;
        seen[level].add(k);
        if (level === 'event' && Array.isArray(v) && k === 'markets') return v.map((m, i) => wrap(i ? 'market' : 'market0', m));
        if (level === 'event' && Array.isArray(v) && k === 'tags') return v.map((x) => wrap('tag', x));
        if (level === 'event' && Array.isArray(v) && k === 'series') return v.map((x) => wrap('series', x));
        return v;
      },
    })
    : obj);
  for (const now of NOWS) {
    for (const locale of ['en', 'ru']) atTime(now, () => normalizePolymarket(variants().map((e) => wrap('event', e)), { locale }));
  }
  for (const k of seen.event) assert.ok(PM_EVENT_FIELDS.includes(k), `event.${k}`);
  for (const k of seen.market) assert.ok(PM_MARKET_FIELDS.includes(k), `market.${k}`);
  for (const k of seen.market0) assert.ok(PM_MARKET_FIELDS.includes(k) || PM_FIRST_MARKET_EXTRA_FIELDS.includes(k), `markets[0].${k}`);
  for (const k of seen.tag) assert.ok(PM_TAG_FIELDS.includes(k), `tag.${k}`);
  for (const k of seen.series) assert.ok(PM_SERIES_FIELDS.includes(k), `series.${k}`);
  assert.ok(seen.market.size >= 10 && seen.tag.size >= 1, 'the recorder saw the reads');
});

test('the worker parses a Gamma body and returns the trimmed events', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  const buf = Buffer.from(RAW_TEXT);
  assert.ok(buf.length > pmParseConfig.minWorkerBytes, 'fixture is big enough for the worker');
  const out = await parsePmEvents(buf);
  assert.deepEqual(out, slimPmEvents(RAW));
  assert.equal(pmParseStats().worker, 1);
  assert.equal(pmParseStats().fallback, 0);
  assert.equal(buf.length, Buffer.byteLength(RAW_TEXT), 'the caller keeps its bytes');
  // several chunks at once, one worker
  const many = await Promise.all([buf, buf, buf].map((b) => parsePmEvents(b)));
  for (const r of many) assert.equal(r.length, RAW.length);
  assert.equal(pmParseStats().worker, 4);
  // ArrayBuffer input, BOM, bad JSON and non-arrays behave like axios' JSON parsing did
  const ab = new Uint8Array(buf).buffer;
  assert.equal((await parsePmEvents(ab)).length, RAW.length);
  pmParseConfig.minWorkerBytes = 0;
  assert.equal((await parsePmEvents(Buffer.from('﻿' + RAW_TEXT))).length, RAW.length);
  assert.deepEqual(await parsePmEvents(Buffer.from('<html>busy</html>')), []);
  assert.deepEqual(await parsePmEvents(Buffer.from('{"error":"rate"}')), []);
  assert.equal(pmParseStats().fallback, 0);
});

test('small bodies and already-parsed data stay on the main thread', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  assert.deepEqual(await parsePmEvents(Buffer.from('[{"id":"1","description":"x"}]')), [{ id: '1', description: 'x' }]);
  assert.deepEqual(await parsePmEvents('[{"id":"2"}]'), [{ id: '2' }]);
  const arr = [{ id: 3 }];
  assert.equal(await parsePmEvents(arr), arr);
  assert.deepEqual(await parsePmEvents({ a: 1 }), []);
  assert.deepEqual(await parsePmEvents(undefined), []);
  assert.equal(pmParseStats().worker, 0);
  assert.equal(pmParseStats().workerAlive, false, 'no thread started for small bodies');
});

test('a worker that cannot start → the old main-thread parse, then the worker is skipped for a while', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  Object.assign(pmParseConfig, { workerUrl: new URL('./fixtures/predict/worker-throws.mjs', import.meta.url), minWorkerBytes: 0 });
  const warn = console.warn;
  const warned = [];
  console.warn = (...a) => warned.push(a.join(' '));
  try {
    for (let i = 0; i < 3; i++) assert.deepEqual(await parsePmEvents(Buffer.from(RAW_TEXT)), RAW, 'full events, as before');
    assert.equal(pmParseStats().fallback, 3);
    assert.ok(pmParseStats().skippedUntil, 'skipped after 3 failures');
    assert.equal(warned.length, 1);
    assert.deepEqual(await parsePmEvents(Buffer.from(RAW_TEXT)), RAW);
    assert.equal(pmParseStats().fallback, 3, 'no new attempt while skipped');
    assert.equal(pmParseStats().main, 1);
  } finally {
    console.warn = warn;
  }
});

test('a worker that hangs → timeout, main-thread parse, and a fresh worker next time', async (t) => {
  t.after(async () => { Object.assign(pmParseConfig, DEFAULTS); await resetPmParseWorker(); });
  await resetPmParseWorker();
  Object.assign(pmParseConfig, { workerUrl: new URL('./fixtures/predict/worker-silent.mjs', import.meta.url), minWorkerBytes: 0, timeoutMs: 150 });
  const t0 = Date.now();
  const [a, b] = await Promise.all([parsePmEvents(Buffer.from(RAW_TEXT)), parsePmEvents(Buffer.from('[{"id":"x"}]'))]);
  assert.deepEqual(a, RAW);
  assert.deepEqual(b, [{ id: 'x' }]);
  assert.ok(Date.now() - t0 < 3000);
  assert.equal(pmParseStats().fallback, 2);
  assert.equal(pmParseStats().workerAlive, false, 'the stuck worker was stopped');
  pmParseConfig.workerUrl = DEFAULTS.workerUrl;
  assert.deepEqual(await parsePmEvents(Buffer.from(RAW_TEXT)), slimPmEvents(RAW), 'a new worker works');
  assert.equal(pmParseStats().worker, 1);
});

test('the Gamma chunk fetch asks for raw bytes and hands them to the parser', () => {
  const chunk = SRC.slice(...sliceFn('async function fetchPmEventsChunk('));
  assert.match(chunk, /responseType: 'arraybuffer'/);
  assert.match(chunk, /return parsePmEvents\(data\);/);
  assert.match(SRC, /import \{ parsePmEvents \} from '\.\/pm-events-parse\.js';/);
});
