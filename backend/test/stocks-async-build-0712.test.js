// 07.12 (owner: «и вот этим тоже займись» — the remaining pauses): after #164 the pauses left on the server came
// with «ликвидность акций» / «графики акций» in the record. Both call stocksUniverse.get(); after every catalog
// replacement (5-min refresh, metrics) get() rebuilt the whole universe — ~1 500 catalog items + ~9 500 LI.FI
// tokens, 15–50 ms here (0.2–1 s on the 1-vCPU server) — and the first classification of a LI.FI list ~120 ms
// (1–2 s there), each as one block. Now the same steps run with a turn for the event loop every 250 items.
// These tests: the result is exactly the pre-07.12 golden universe, the build really gives turns, and the
// universe service shares one rebuild between callers and never goes back to an older one.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  buildStocksUniverse, buildStocksUniverseAsync, pickStockLifiTokens, createStocksUniverse, BUILD_EVERY,
} from '../src/market/stocks-universe.js';

const dir = new URL('./fixtures/stocks/', import.meta.url);
const RAW = JSON.parse(fs.readFileSync(new URL('lifi-tokens-raw-0712.json', dir), 'utf8'));
const CATALOG = JSON.parse(fs.readFileSync(new URL('catalog-0712.json', dir), 'utf8'));
const GOLDEN = JSON.parse(fs.readFileSync(new URL('golden-0712.json', dir), 'utf8')); // made with the code before 07.12
const j = (x) => JSON.parse(JSON.stringify(x));
const fresh = () => JSON.parse(JSON.stringify(CATALOG));
const tokenCount = (lifi) => Object.values(lifi).reduce((a, l) => a + l.length, 0);

test('async build = the golden universe of the code before 07.12, with first classification and cached', async () => {
  assert.equal(BUILD_EVERY, 250);
  for (const every of [250, 37, 1]) {
    const picked = pickStockLifiTokens(RAW); // a new object: classified again, in steps
    let pauses = 0;
    const first = await buildStocksUniverseAsync({ catalog: fresh(), lifiTokens: picked }, { every, pause: async () => { pauses += 1; } });
    assert.deepEqual(j(first), GOLDEN.universe, `every ${every}`);
    // catalog + classification + LI.FI merge + final pass, one turn every `every` items
    const units = CATALOG.length + 2 * tokenCount(picked);
    assert.ok(pauses >= Math.floor(units / every), `every ${every}: ${pauses} turns for ≥ ${units} items`);
    let again = 0;
    const second = await buildStocksUniverseAsync({ catalog: fresh(), lifiTokens: picked }, { every, pause: async () => { again += 1; } });
    assert.deepEqual(j(second), GOLDEN.universe, `cached classification, every ${every}`);
    assert.ok(again < pauses, 'the cached classification is not repeated');
  }
  // The sync build (other callers) is unchanged.
  assert.deepEqual(j(buildStocksUniverse({ catalog: fresh(), lifiTokens: pickStockLifiTokens(RAW) })), GOLDEN.universe);
  assert.deepEqual(await buildStocksUniverseAsync({ catalog: [], lifiTokens: null }), []);
  assert.deepEqual(await buildStocksUniverseAsync(), []);
});

test('async build gives the event loop turns (timers and I/O run in between)', async () => {
  const picked = pickStockLifiTokens(RAW);
  let ticks = 0;
  let done = false;
  const tick = () => { if (!done) { ticks += 1; setImmediate(tick); } };
  setImmediate(tick);
  let pauses = 0;
  const pause = () => { pauses += 1; return new Promise((r) => setImmediate(r)); }; // the default pause, counted
  const items = await buildStocksUniverseAsync({ catalog: fresh(), lifiTokens: picked }, { every: 25, pause });
  done = true;
  assert.deepEqual(j(items), GOLDEN.universe);
  assert.ok(pauses >= 50, `${pauses} turns (sample: 261 catalog items, 631 tokens)`);
  assert.ok(ticks >= pauses - 1, `other callbacks ran ${ticks} times during ${pauses} turns`);
});

test('universe: callers during a rebuild share it; a newer catalog wins over an older, slower rebuild', async () => {
  const picked = pickStockLifiTokens(RAW);
  let cat = fresh();
  let lifiCalls = 0;
  const universe = createStocksUniverse({
    getCatalog: async () => cat,
    fetchLifiTokens: async () => { lifiCalls += 1; return picked; },
    coldLifiWaitMs: 1000,
    buildEvery: 1,
  });
  const warm = await universe.get();
  assert.deepEqual(j(warm), GOLDEN.universe);
  assert.equal(lifiCalls, 1);
  // Same catalog → the cached array, no rebuild.
  assert.equal(await universe.get(), warm);

  // Catalog replaced: three concurrent callers get one rebuild (the same array).
  cat = fresh();
  const [a, b, c] = await Promise.all([universe.get(), universe.find('TSLA').then(() => universe.get()), universe.get()]);
  assert.notEqual(a, warm);
  assert.equal(a, c);
  assert.equal(a, b);
  assert.deepEqual(j(a), GOLDEN.universe);

  // A big catalog starts rebuilding, then a small one replaces it before it ends: the small one stays.
  cat = fresh();
  const slow = universe.get();
  cat = fresh().slice(0, 5);
  const quick = await universe.get();
  const old = await slow;
  assert.ok(old.length > quick.length);
  assert.equal(await universe.get(), quick, 'the newer catalog is kept after the older rebuild finished');
  assert.equal(lifiCalls, 1);
});

test('routes use the async build through get() (source check)', () => {
  const src = fs.readFileSync(new URL('../src/market/stocks-universe.js', import.meta.url), 'utf8');
  assert.match(src, /const promise = buildStocksUniverseAsync\(\{ catalog, lifiTokens: lifi\.data \|\| \{\} \}, \{ every: buildEvery \}\)/);
  assert.doesNotMatch(src, /const items = buildStocksUniverse\(\{ catalog, lifiTokens: lifi\.data/);
});
