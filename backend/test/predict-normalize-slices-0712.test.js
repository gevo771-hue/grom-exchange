// 07.12 (after deploy #392): with the JSON parse moved to a worker, the prediction refresh still paused the 1-vCPU
// server for ~0.39 s — turning 100 events into cards in one go. Now: one date formatter per language, each category
// keyword pattern built once, and the cards are made 20 events at a time with a pause for other work in between.
// These tests prove the cards are exactly the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { isUsElection2026 } from '../src/market/predict-election.js';
import { isPmStubTitle, expandPmStubTitle } from '../src/market/predict-title.js';
import { pmCategory, keywordMatches } from '../src/market/predict-category.js';
import { isCurrentPmEnd } from '../src/market/predict-freshness.js';

const SRC = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
const CAT_SRC = fs.readFileSync(new URL('../src/market/predict-category.js', import.meta.url), 'utf8');
const RAW_TEXT = fs.readFileSync(new URL('./fixtures/predict/gamma-events-0712.json', import.meta.url), 'utf8');

const fnEnd = (marker) => SRC.indexOf('\n}\n', SRC.indexOf(marker)) + 3;
const { normalizePolymarket, normalizePolymarketSliced, pmEnds, pmTime, pmDateLocale } = new Function(
  'isUsElection2026', 'isPmStubTitle', 'expandPmStubTitle', 'pmCategory', 'isCurrentPmEnd',
  'PREDICT_MAX_EVENTS', 'PREDICT_MAX_OUTCOMES', 'PREDICT_CHUNK',
  `${SRC.slice(SRC.indexOf('const PM_LOCALES'), fnEnd('function pmLocale('))}
   ${SRC.slice(SRC.indexOf('function safeJson('), fnEnd('async function normalizePolymarketSliced('))}
   return { normalizePolymarket, normalizePolymarketSliced, pmEnds, pmTime, pmDateLocale };`,
)(isUsElection2026, isPmStubTitle, expandPmStubTitle, pmCategory, isCurrentPmEnd, 2500, 12, 20);

function atTime(iso, fn) {
  const real = Date.now;
  Date.now = () => Date.parse(iso);
  try { return fn(); } finally { Date.now = real; }
}
async function atTimeAsync(iso, fn) {
  const real = Date.now;
  Date.now = () => Date.parse(iso);
  try { return await fn(); } finally { Date.now = real; }
}

test('dates on the cards are the same text as toLocaleDateString / toLocaleTimeString gave', () => {
  const dates = [
    '2026-12-07T08:00:00Z', '2026-12-31T23:59:59Z', '2027-01-01T00:00:00Z', '2027-01-01T04:59:00Z',
    '2028-02-29T12:30:00Z', '2027-03-28T01:30:00Z', '2027-10-31T00:30:00Z', '2026-06-15T17:05:00Z',
    '2029-01-01T04:59:00.000Z', '2026-12-08T00:00:00Z', '2026-11-15T21:05:00Z', '2027-07-01T03:59:00Z',
  ];
  const locales = ['en', 'es', 'zh', 'ru', 'hi', 'tr', 'pt', 'fr', 'de', 'ar', 'xx', '', undefined, 'ru-RU', 'zh_CN'];
  let n = 0;
  for (const iso of dates) {
    for (const loc of locales) {
      const d = new Date(iso);
      assert.equal(pmEnds(iso, loc), d.toLocaleDateString(pmDateLocale(loc), { day: 'numeric', month: 'short' }), `${iso} ${loc}`);
      assert.equal(pmTime(iso, loc), d.toLocaleTimeString(pmDateLocale(loc), { hour: '2-digit', minute: '2-digit' }), `${iso} ${loc}`);
      n += 2;
    }
  }
  for (const bad of ['', null, undefined, 'not a date', 0]) {
    assert.equal(pmEnds(bad, 'ru'), '');
    assert.equal(pmTime(bad, 'ru'), '');
  }
  // loose strings the Date parser still accepts give the same text as before too
  const lenient = 'garbage-2026';
  assert.equal(pmEnds(lenient, 'ru'), new Date(lenient).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short' }));
  assert.ok(n > 300);
});

test('category keyword check is the same as building the word pattern every time', () => {
  // every keyword literal in predict-category.js
  const body = CAT_SRC.slice(CAT_SRC.indexOf('export function pmCategory('));
  const keywords = [...new Set([...body.matchAll(/'([^'\n]+)'/g)].map((x) => x[1].toLowerCase()))]
    .filter((k) => !['all'].includes(k));
  assert.ok(keywords.length > 150, `${keywords.length} keywords`);
  const old = (text, keyword) => (/^[a-z0-9]{2,4}$/.test(keyword)
    ? new RegExp('(?:^|[^a-z0-9])' + keyword + '(?=$|[^a-z0-9])').test(text)
    : text.includes(keyword));
  const corpus = JSON.parse(RAW_TEXT).flatMap((e) => [
    e.title, e.slug, String(e.slug).replace(/-/g, ' '), ...(e.tags || []).map((t) => `${t.slug} ${t.label}`),
    ...(e.markets || []).map((m) => m.question),
  ]).map((s) => String(s || '').toLowerCase());
  corpus.push('', 'eth', 'eth-usd', 'netherlands', 'lec playoffs', 'elections 2026', 'nba', 'xnba', 'nba2', 'f1 race',
    'ipo', 'hipo', 'sol price', 'solana', 'нба', 'фрс ставка', 'ai', 'mail', 'ai-model', 'up or down', 'tv show');
  let checks = 0;
  for (const text of corpus) {
    for (const k of keywords) {
      assert.equal(keywordMatches(text, k), old(text, k), `${k} in «${text.slice(0, 40)}»`);
      assert.equal(keywordMatches(text, k), old(text, k), 'second call (cached pattern) too');
      checks += 1;
    }
  }
  assert.ok(checks > 20000, `${checks}`);
});

test('categories of real events are unchanged', () => {
  // recorded with the code before 07.12
  const expected = [['1515194', 'esports'], ['1472340', 'esports'], ['79041', 'economy'], ['435099', 'finance'],
    ['1418268', 'esports'], ['1461526', 'finance'], ['333814', 'crypto'], ['1337182', 'politics'],
    ['1491957', 'politics'], ['1471363', 'politics'], ['1258848', 'esports']];
  assert.deepEqual(JSON.parse(RAW_TEXT).map((e) => [String(e.id), pmCategory(e)]), expected);
});

/** 100+ events like a Gamma page: the real ones repeated with new ids, a few duplicates across slices. */
function page() {
  const base = JSON.parse(RAW_TEXT);
  const out = [];
  for (let i = 0; i < 10; i++) for (const e of base) out.push({ ...e, id: `${e.id}_${i}`, slug: `${e.slug}-${i}` });
  out.splice(25, 0, { ...out[3] }); // duplicate of an event in the first slice, inside the second
  out.splice(61, 0, { ...out[44] });
  out.push(null, { id: 'x', endDate: 'bad' });
  return JSON.parse(JSON.stringify(out));
}

test('cards made 20 events at a time are exactly the cards made in one go', async () => {
  const events = page();
  assert.ok(events.length > 100);
  for (const now of ['2026-11-15T12:00:00Z', '2026-12-07T07:00:00Z', '2026-12-31T23:00:00Z']) {
    for (const locale of ['en', 'ru', 'zh']) {
      for (const maxEvents of [2500, 1, 3, 19, 20, 21, 37, 60]) {
        const one = atTime(now, () => normalizePolymarket(events, { locale, maxEvents }));
        const sliced = await atTimeAsync(now, () => normalizePolymarketSliced(events, { locale, maxEvents }));
        assert.deepEqual(sliced, one, `${now} ${locale} max ${maxEvents}`);
      }
    }
  }
  const cards = await atTimeAsync('2026-12-07T07:00:00Z', () => normalizePolymarketSliced(events, { locale: 'ru' }));
  assert.ok(cards.length > 50, `${cards.length} cards`);
  assert.equal(new Set(cards.map((c) => c.id)).size, cards.length, 'no duplicate cards');
  assert.deepEqual(await normalizePolymarketSliced([], {}), []);
  assert.deepEqual(await normalizePolymarketSliced(null, {}), []);
});

test('other work runs between the slices', async () => {
  const events = page();
  let ticks = 0;
  let stop = false;
  const tick = () => { if (!stop) { ticks += 1; setImmediate(tick); } };
  setImmediate(tick);
  await atTimeAsync('2026-12-07T07:00:00Z', () => normalizePolymarketSliced(events, { locale: 'en' }));
  stop = true;
  assert.ok(ticks >= Math.floor(events.length / 20) - 1, `${ticks} ticks during ${events.length} events`);
});

test('the refresh uses the sliced version and waits for each merge', () => {
  const merge = SRC.slice(SRC.indexOf('async function mergePredictEvents('), SRC.indexOf('/** Progressive fill'));
  assert.match(merge, /const fresh = await normalizePolymarketSliced\(events, \{ maxEvents: PREDICT_MAX_EVENTS, locale: loc \}\);/);
  assert.ok(merge.indexOf('await normalizePolymarketSliced') < merge.indexOf('_predictCacheByLocale.get(loc)'),
    'the cache is read after the cards are ready');
  const fill = SRC.slice(SRC.indexOf('async function fillPredictCatalog('), SRC.indexOf('function schedulePredictFill('));
  assert.equal((fill.match(/await mergePredictEvents\(loc, batch, \{ partial: true \}\);/g) || []).length, 2);
  assert.ok(!/[^t] mergePredictEvents\(/.test(fill.replace(/await mergePredictEvents/g, '')), 'no merge without await');
  const rebuild = SRC.slice(SRC.indexOf('async function rebuildPredictCatalog('), SRC.indexOf('function schedulePredictRefresh('));
  assert.match(rebuild, /await normalizePolymarketSliced\(first,/);
  assert.equal((SRC.match(/mergePredictEvents\(/g) || []).length, 3, 'definition + two calls');
});
