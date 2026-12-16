import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const routes = read('../src/admin/routes.js');
const sync = read('../src/activity/hl-fills-sync.js');

test('16.12: admin stats and feed never wait for the Hyperliquid fills sync', () => {
  assert.doesNotMatch(routes, /await syncHlFillsIntoActivity\(\)/);
  const stats = routes.slice(routes.indexOf("r.get('/activity/stats'"), routes.indexOf("r.get('/activity/stats'") + 400);
  assert.match(stats, /kickHlFillsSync\(\);/);
  const feed = routes.slice(routes.indexOf("r.get('/activity/feed'"), routes.indexOf("r.get('/activity/issues'"));
  assert.match(feed, /kickHlFillsSync\(\);/);
});

test('16.12: the fills sync runs at most every 2 min, as a named background job, one lookup per user', () => {
  assert.match(sync, /const SYNC_TTL_MS = 120_000;/);
  assert.match(sync, /bgJob\('сделки Hyperliquid для админки'/);
  assert.match(sync, /tx_hash = ANY\(\$1::text\[\]\)/);
  assert.match(sync, /known\.has\('hl:' \+ tid\)/);
  assert.match(sync, /export function kickHlFillsSync\(\)/);
});

test('16.12: analytics and funnels go through the 30 s admin cache', () => {
  assert.match(routes, /adminCached\('analytics', req\.query, async \(\) => adminAnalytics\(/);
  assert.match(routes, /adminCached\('funnels', req\.query, async \(\) => adminFunnels\(/);
});

test('16.12: adminCached shares one run per period, expires, and forgets failures', async () => {
  process.env.NODE_ENV = process.env.NODE_ENV || 'test';
  const { _adminCacheForTests } = await import('../src/admin/routes.js');
  const { adminCached, adminCache } = _adminCacheForTests();
  adminCache.clear();
  let runs = 0;
  const q = { from: '2026-12-10', to: '2026-12-16', tz: 'Europe/Kiev' };
  const fn = async () => { runs += 1; return { n: runs }; };
  const [a, b] = await Promise.all([adminCached('x', q, fn), adminCached('x', q, fn)]);
  assert.equal(runs, 1);
  assert.deepEqual(a, b);
  await adminCached('x', { ...q, from: '2026-12-01' }, fn);
  assert.equal(runs, 2, 'another period is its own entry');
  for (const v of adminCache.values()) v.at -= 31_000;
  await adminCached('x', q, fn);
  assert.equal(runs, 3, 'expired after 30 s');
  await assert.rejects(adminCached('y', q, async () => { throw new Error('db'); }));
  await new Promise((r) => setImmediate(r));
  assert.equal([...adminCache.keys()].some((k) => k.startsWith('y|')), false);
  adminCache.clear();
});
