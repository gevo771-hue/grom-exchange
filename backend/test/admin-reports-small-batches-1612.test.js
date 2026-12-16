import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { limitQuery } from '../src/utils/limit-query.js';

const delay = (ms) => new Promise((r) => setTimeout(r, ms));

test('limitQuery runs at most `max` queries at once and keeps results in order', async () => {
  let active = 0;
  let peak = 0;
  const fake = async (text, params) => {
    active++; peak = Math.max(peak, active);
    await delay(5);
    active--;
    return { text, params };
  };
  const q = limitQuery(fake, 2);
  const out = await Promise.all(Array.from({ length: 25 }, (_, i) => q(`SELECT ${i}`, [i])));
  assert.equal(peak, 2);
  assert.deepEqual(out.map((r) => r.params[0]), Array.from({ length: 25 }, (_, i) => i));
  assert.deepEqual(q.stats(), { active: 0, waiting: 0, max: 2 });
});

test('limitQuery passes failures through and keeps going', async () => {
  const fake = async (text) => { await delay(1); if (text === 'bad') throw new Error('boom'); return text; };
  const q = limitQuery(fake, 1);
  const results = await Promise.allSettled([q('a'), q('bad'), q('c')]);
  assert.equal(results[0].value, 'a');
  assert.equal(results[1].status, 'rejected');
  assert.equal(results[2].value, 'c');
  assert.equal(q.stats().active, 0);
});

test('admin analytics and funnels use the limited query', () => {
  const src = readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
  assert.match(src, /const reportQuery = limitQuery\(query, 2\)/);
  assert.match(src, /adminAnalytics\(reportQuery,/);
  assert.match(src, /adminFunnels\(reportQuery,/);
});

test('health pulse repeats a reminder every 45 minutes, not every 7.5 hours', () => {
  const src = readFileSync(new URL('../src/activity/health-pulse.js', import.meta.url), 'utf8');
  assert.match(src, /const REMIND_MS = 45 \* 60_000;/);
});
