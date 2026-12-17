// Owner 17.12: «Сделай кэш» — the «Just pulled» feed answers from memory and rebuilds in the background.
import test from 'node:test';
import assert from 'node:assert/strict';
import { feedFromCache, feedChanged, resetGachaCache, FEED_FRESH_MS } from '../src/gacha/routes.js';

const tick = () => new Promise((r) => setImmediate(r));

test('first call waits for the build, then answers from memory', async () => {
  resetGachaCache();
  let builds = 0;
  const build = async () => { builds += 1; return ['a' + builds]; };
  assert.deepEqual(await feedFromCache(build), ['a1']);
  assert.deepEqual(await feedFromCache(build), ['a1']);
  assert.equal(builds, 1);
});

test('stale list is returned at once and one rebuild runs behind it', async () => {
  resetGachaCache();
  let builds = 0;
  let release;
  const build = async () => { builds += 1; if (builds > 1) await new Promise((r) => { release = r; }); return ['v' + builds]; };
  await feedFromCache(build);
  const later = Date.now() + FEED_FRESH_MS + 1000;
  assert.deepEqual(await feedFromCache(build, later), ['v1']);
  assert.deepEqual(await feedFromCache(build, later), ['v1']);
  assert.equal(builds, 2, 'only one background rebuild at a time');
  release();
  await tick(); await tick();
  assert.deepEqual(await feedFromCache(build), ['v2']);
});

test('a failed rebuild keeps the last good list', async () => {
  resetGachaCache();
  let fail = false;
  const build = async () => { if (fail) throw new Error('upstream'); return ['ok']; };
  await feedFromCache(build);
  fail = true;
  assert.deepEqual(await feedFromCache(build, Date.now() + FEED_FRESH_MS + 1000), ['ok']);
  await tick(); await tick();
  assert.deepEqual(await feedFromCache(build, Date.now() + FEED_FRESH_MS + 1000), ['ok']);
});

test('a new pull marks the feed stale and rebuilds it', async () => {
  resetGachaCache();
  let n = 0;
  const build = async () => { n += 1; return ['p' + n]; };
  await feedFromCache(build);
  feedChanged('some_pack', build);
  await tick(); await tick();
  assert.equal(n, 2);
  assert.deepEqual(await feedFromCache(build), ['p2']);
});

test('no list and a failing build throws', async () => {
  resetGachaCache();
  await assert.rejects(feedFromCache(async () => { throw new Error('down'); }), /down/);
});
