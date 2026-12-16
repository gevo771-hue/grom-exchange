import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const index = read('../../frontend/public/index.html');
const admin = read('../../frontend/public/grom-admin.js');

function helperCtx() {
  const start = index.indexOf('var __boffQueueTail');
  const end = index.indexOf('window.boffLoadInTurn = boffLoadInTurn;') + 'window.boffLoadInTurn = boffLoadInTurn;'.length;
  assert.ok(start > 0 && end > start, 'queue helper present');
  const ctx = { window: {}, setTimeout, clearTimeout, Promise };
  vm.createContext(ctx);
  vm.runInContext(index.slice(start, end), ctx);
  return ctx;
}

test('16.12: admin loads run one after another, never two at once', async () => {
  const ctx = helperCtx();
  let running = 0; let peak = 0; const order = [];
  const job = (name, ms) => () => new Promise((resolve) => {
    running += 1; peak = Math.max(peak, running); order.push(name);
    setTimeout(() => { running -= 1; resolve(name); }, ms);
  });
  ctx.boffLoadInTurn([job('stats', 20), job('health', 5), job('issues', 10), job('feed', 5), job('users', 1)]);
  const last = await ctx.boffQueue(job('analytics', 1));
  assert.equal(last, 'analytics');
  assert.equal(peak, 1);
  assert.deepEqual(order, ['stats', 'health', 'issues', 'feed', 'users', 'analytics']);
});

test('16.12: a failing or non-async load does not stop the queue', async () => {
  const ctx = helperCtx();
  const order = [];
  ctx.boffLoadInTurn([
    () => { order.push('sync'); },
    () => { order.push('throws'); throw new Error('x'); },
    () => Promise.reject(new Error('y')).finally(() => order.push('rejects')),
  ]);
  await ctx.boffQueue(() => order.push('after'));
  assert.deepEqual(order, ['sync', 'throws', 'rejects', 'after']);
});

test('16.12: every place that opened the admin lists at once now uses the queue', () => {
  const refresh = index.slice(index.indexOf('async function boffRefreshAll'), index.indexOf('window.boffRefreshAll = boffRefreshAll;'));
  assert.match(refresh, /boffLoadInTurn\(\[loadBoffStats, loadBoffHealth, loadBoffIssues, loadBoffFeed, loadBoffUsers\]\)/);
  assert.doesNotMatch(index, /loadBoffStats\(\);\s*loadBoffIssues\(\);\s*loadBoffFeed\(\);/);
  assert.doesNotMatch(index, /loadBoffStats\(\); loadBoffFeed\(\); loadBoffUsers\(\);/);
  const apply = index.slice(index.indexOf('window.boffApplyPeriod = function'), index.indexOf('window.boffClearPeriod'));
  assert.match(apply, /boffLoadInTurn\(\[/);
  assert.match(index, /boffLoadInTurn\(\[loadBoffStats, loadBoffHealth, function \(\) \{ return loadBoffIssues\('refresh'\); \}\]\)/);
});

test('16.12: analytics and funnels take their turn too, funnels after analytics', () => {
  const load = admin.slice(admin.indexOf('var inTurn'), admin.indexOf('renderFunnels(fx);'));
  assert.ok(load.indexOf("/api/admin/analytics") < load.indexOf("/api/admin/funnels"));
  assert.match(load, /inTurn\(function \(\) \{ return window\.gromApiFetch\('\/api\/admin\/funnels'/);
  assert.doesNotMatch(admin, /var fxP = window\.gromApiFetch/);
});
