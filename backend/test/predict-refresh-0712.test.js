// 07.12: the server paused 1–2 s every minute or two. The pause recorder showed an 18 MB JSON parse during the
// prediction refresh: one Gamma page of 100 events is ~18 MB, and the refresh fetched up to 61 pages × 4 languages
// every 90 s. Now: chunks of 20 events, top 200 events every 90 s, the full catalog every 10 min.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { fetchPmEventsPageWith } from '../src/market/pm-events-fetch.js';

const SRC = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
const FETCH_SRC = fs.readFileSync(new URL('../src/market/pm-events-fetch.js', import.meta.url), 'utf8');

/** The page fetch (pm-events-fetch.js since 07.12) with a fake Gamma: fakeGet(url, { params }) → { data }. */
function loadFetchPage(fakeGet) {
  const getChunk = async (params, timeout) => {
    const { data } = await fakeGet('https://gamma-api.polymarket.com/events', { params, timeout });
    return Array.isArray(data) ? data : [];
  };
  return (params, timeout) => fetchPmEventsPageWith(getChunk, params, timeout);
}

test('a 100-event request is fetched as five sequential chunks of 20 with the right offsets', async () => {
  const calls = [];
  let running = 0;
  let maxRunning = 0;
  const get = async (_url, { params }) => {
    running += 1; maxRunning = Math.max(maxRunning, running);
    calls.push([params.offset, params.limit, params.locale]);
    await new Promise((r) => setTimeout(r, 2));
    running -= 1;
    return { data: Array.from({ length: params.limit }, (_, i) => ({ id: params.offset + i })) };
  };
  const fetchPage = loadFetchPage(get);
  const out = await fetchPage({ limit: 100, offset: 200, locale: 'ru', order: 'volume24hr' });
  assert.equal(out.length, 100);
  assert.deepEqual(calls, [[200, 20, 'ru'], [220, 20, 'ru'], [240, 20, 'ru'], [260, 20, 'ru'], [280, 20, 'ru']]);
  assert.equal(maxRunning, 1, 'one chunk at a time — each parse happens apart');
  assert.deepEqual(out.map((e) => e.id), Array.from({ length: 100 }, (_, i) => 200 + i));
});

test('stops at a short chunk, keeps what came on an error, small requests stay single', async () => {
  let n = 0;
  const short = loadFetchPage(async (_u, { params }) => { n += 1; return { data: Array.from({ length: params.offset >= 20 ? 5 : 20 }, (_, i) => ({ id: i })) }; });
  assert.equal((await short({ limit: 100, offset: 0 })).length, 25);
  assert.equal(n, 2);
  const failing = loadFetchPage(async (_u, { params }) => { if (params.offset >= 40) throw new Error('timeout'); return { data: Array.from({ length: 20 }, () => ({})) }; });
  assert.equal((await failing({ limit: 100, offset: 0 })).length, 40);
  const one = [];
  const single = loadFetchPage(async (_u, { params }) => { one.push(params.limit); return { data: [{}, {}] }; });
  assert.equal((await single({ limit: 12, offset: 0 })).length, 2);
  assert.deepEqual(one, [12]);
  const err = loadFetchPage(async () => { throw new Error('x'); });
  assert.deepEqual(await err({ limit: 10 }), []);
});

test('top events every 90 s, the full catalog every 10 min', () => {
  assert.match(FETCH_SRC, /export const PREDICT_CHUNK = 20;/);
  assert.match(SRC, /const PREDICT_VOLUME_PAGES_LIGHT = 2;/);
  assert.match(SRC, /const PREDICT_FULL_EVERY_MS = 10 \* 60_000;/);
  const fill = SRC.slice(SRC.indexOf('async function fillPredictCatalog('), SRC.indexOf('function schedulePredictFill('));
  assert.match(fill, /const volPages = light \? PREDICT_VOLUME_PAGES_LIGHT : PREDICT_VOLUME_PAGES_FULL;/);
  assert.match(fill, /for \(const tag of \(light \? \[\] : PREDICT_TAG_SLUGS\)\)/);
  assert.match(fill, /if \(!light\) _predictFullAt\.set\(loc, Date\.now\(\)\);/);
  assert.ok(fill.indexOf('if (light) {') < fill.indexOf('seenIds.size >= 40'), 'no pruning after a light pass');
  const sched = SRC.slice(SRC.indexOf('function schedulePredictRefresh('), SRC.indexOf('async function ensurePredictCatalog('));
  assert.match(sched, /Date\.now\(\) - \(_predictFullAt\.get\(loc\) \|\| 0\) < PREDICT_FULL_EVERY_MS/);
  assert.match(sched, /fillPredictCatalog\(loc, \{ light \}\)/);
  // The 90-second timer still covers the four languages.
  assert.match(SRC, /\['en', 'ru', 'zh', 'es'\]\.forEach\(\(loc, i\) => \{ setTimeout\(\(\) => schedulePredictRefresh\(loc\), i \* 20_000\)\.unref\?\.\(\); \}\);\n\}, 90_000\);/);
});
