// 16.12: owner asked what the «health_eventloop» records are. 116 records since 09.12: pauses of 0.4–0.6 s, most of
// them at the 30-min new-listings run while the prediction refresh of four languages was running; the main thread
// did ~150 ms of work, the other threads of the server ~500 ms, on one CPU core. The two now take turns.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { predictRefreshStart, heavyTurn, heavyGateState } from '../src/utils/heavy-gate.js';

const tick = (ms = 0) => new Promise((r) => setTimeout(r, ms));

test('a heavy run waits for the running prediction refreshes, and none starts while it runs', async () => {
  const doneEn = predictRefreshStart();
  const doneRu = predictRefreshStart();
  assert.ok(doneEn && doneRu);
  const order = [];
  const run = heavyTurn(async () => {
    order.push('heavy start');
    assert.equal(predictRefreshStart(), null, 'no refresh while the heavy run has the CPU');
    await tick(5);
    order.push('heavy end');
    return 42;
  });
  await tick(5);
  assert.deepEqual(order, [], 'still waiting for the refreshes');
  assert.equal(predictRefreshStart(), null, 'a new refresh does not start while the heavy run waits either');
  doneEn();
  await tick(5);
  assert.deepEqual(order, [], 'one refresh is still running');
  doneRu();
  doneRu(); // twice is harmless
  assert.equal(await run, 42);
  assert.deepEqual(order, ['heavy start', 'heavy end']);
  const after = predictRefreshStart();
  assert.ok(after, 'refreshes start again after the heavy run');
  after();
  assert.deepEqual(heavyGateState(), { predictRunning: 0, heavy: 0, waiting: 0 });
});

test('a stuck refresh delays the heavy run at most maxWaitMs; a slow heavy run blocks refreshes at most maxHoldMs', async () => {
  const stuck = predictRefreshStart();
  let started = false;
  let finish;
  const run = heavyTurn(async () => { started = true; await new Promise((r) => { finish = r; }); }, { maxWaitMs: 20, maxHoldMs: 20 });
  await tick(5);
  assert.equal(started, false);
  await tick(30);
  assert.equal(started, true, 'went ahead after maxWaitMs');
  assert.equal(predictRefreshStart(), null);
  await tick(30);
  const late = predictRefreshStart();
  assert.ok(late, 'refreshes allowed again after maxHoldMs although the heavy run is still going');
  late();
  finish();
  await run;
  stuck();
  assert.deepEqual(heavyGateState(), { predictRunning: 0, heavy: 0, waiting: 0 });
});

test('a failing heavy run frees the gate', async () => {
  await assert.rejects(heavyTurn(async () => { throw new Error('coin list too short'); }), /too short/);
  const d = predictRefreshStart();
  assert.ok(d);
  d();
});

test('wired: the prediction refresh asks the gate, the production new-listings run takes its turn', () => {
  const routes = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
  const fn = routes.slice(routes.indexOf('function schedulePredictRefresh'), routes.indexOf('async function ensureOwnPredictCatalog'));
  assert.match(fn, /const gateDone = predictRefreshStart\(\);\s*if \(!gateDone\) return;\s*hit\.refreshing = true;/);
  assert.match(fn, /finally\(\(\) => \{\s*gateDone\(\);/);
  const nl = fs.readFileSync(new URL('../src/market/new-listings.js', import.meta.url), 'utf8');
  assert.match(nl, /listing = \(inWorker \? heavyTurn\(run, \{ name: .новые листинги. \}\) : run\(\)\)\.finally/);
});
