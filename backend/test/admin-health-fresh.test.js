// Owner 29.11: «почему жёлтое а не зелёное» — cached health results inside their re-check
// window are green (`fresh`), older cache stays yellow; cached data still never clears a failure streak.
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createPulseController, trackProbe } from '../src/activity/diagnostics.js';

const pulseSource = readFileSync(new URL('../src/activity/health-pulse.js', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const script = (source) => source.replace(/^import .*;$/gm, '').replace(/^export default .*;$/gm, '').replace(/^export /gm, '');
const start = Date.parse('2026-11-29T12:00:00Z');
function clock() {
  let now = start;
  return { Date: class extends Date { static now() { return now; } }, advance(ms) { now += ms; } };
}
function harness(response) {
  const time = clock();
  const context = vm.createContext({ Date: time.Date, Promise, Map, process: { env: {} },
    config: { hyperliquid: { testnet: false } }, createPulseController, trackProbe,
    axios: { post: async (_url, body) => response(body) },
    classifyIssue: () => ({ severity: 'error' }), logUserActivity: async () => {}, logger: { warn() {} },
  });
  vm.runInContext(script(pulseSource), context);
  return { context, time };
}
const data = (body) => body.type === 'allMids'
  ? Object.fromEntries(Array.from({ length: 30 }, (_, i) => [i, '1']))
  : [{ universe: Array(30).fill({}) }];
const iso = (ms) => new Date(ms).toISOString();

for (const [name, windowMin] of [['probeHyperliquid', 5], ['probeHip3', 8]]) {
  test(`${name}: last live success is fresh inside its ${windowMin}-minute window`, async () => {
    const h = harness((body) => ({ status: 200, data: data(body), headers: {} }));
    const live = await h.context[name]();
    assert.equal(live.verification, undefined);
    h.time.advance((windowMin - 1) * 60_000);
    const cached = await h.context[name]();
    assert.equal(cached.verification, 'cached');
    assert.equal(cached.fresh, true);
    const tracked = trackProbe(cached, { consecutive_failures: 1 }, start);
    assert.equal(tracked.consecutive_failures, 1, 'cached evidence still cannot clear a failure streak');
  });
  test(`${name}: proxy cache is fresh only while its upstream observation is recent`, async () => {
    for (const [ageMin, fresh] of [[1, true], [windowMin + 2, false]]) {
      const h = harness((body) => ({ status: 200, data: data(body), headers: {
        'x-grom-hl-cache': 'hit', 'x-grom-hl-observed-at': iso(start - ageMin * 60_000) } }));
      const r = await h.context[name]();
      assert.equal(r.verification, 'cached');
      assert.equal(r.fresh, fresh, `${ageMin} min old`);
    }
    const h = harness((body) => ({ status: 200, data: data(body), headers: { 'x-grom-hl-cache': 'hit' } }));
    assert.equal((await h.context[name]()).fresh, false, 'unknown age is never fresh');
  });
}

test('stock catalog: fresh while the source was loaded recently, yellow when it stopped updating', async () => {
  const cases = [
    [iso(start - 3 * 60_000), true, /каталог из источника 3 мин назад/],
    [iso(start - 40 * 60_000), false, /не обновлялся 40 мин/],
    [iso(start + 60_000), false, /свежесть источника не подтверждена/],
    [undefined, false, /свежесть источника не подтверждена/],
  ];
  for (const [updatedAt, fresh, msg] of cases) {
    let requests = 0;
    const h = harness(() => ({}));
    h.context.axios.get = async () => { requests++; return { status: 200,
      data: { items: Array(50).fill({ solMint: 'mint' }), cached: true, updatedAt } }; };
    const r = await h.context.probeXstocks();
    assert.equal(r.ok, true);
    assert.equal(r.verification, 'cached');
    assert.equal(r.fresh, fresh, String(updatedAt));
    assert.match(r.message, msg);
    if (fresh) assert.equal(r.observed_at, updatedAt);
    else if (!updatedAt || Date.parse(updatedAt) > start) assert.equal(r.observed_at, null);
    const tracked = trackProbe(r, { consecutive_failures: 2 }, start);
    assert.equal(tracked.consecutive_failures, 2);
    await h.context.probeXstocks();
    assert.equal(requests, 2, 'cached catalog does not start the live-success timer');
  }
});

test('admin card colours: fresh cache green, old cache yellow, warnings yellow, errors red', () => {
  const fnSrc = indexHtml.slice(indexHtml.indexOf('function boffHealthChipHtml('), indexHtml.indexOf('var __boffRecheckTimer'));
  const ctx = vm.createContext({ boffMonitorEsc: (s) => String(s), Date });
  vm.runInContext(fnSrc, ctx);
  const cls = (c) => /boff-health-chip (\w+)/.exec(ctx.boffHealthChipHtml(c))[1];
  assert.equal(cls({ id: 'hl', ok: true, severity: 'ok', verification: 'live' }), 'ok');
  assert.equal(cls({ id: 'hip3', ok: true, severity: 'ok', verification: 'cached', fresh: true }), 'ok');
  assert.equal(cls({ id: 'xstocks', ok: true, severity: 'ok', verification: 'cached', fresh: false }), 'warn');
  assert.equal(cls({ id: 'xstocks', ok: true, severity: 'ok', verification: 'cached' }), 'warn');
  assert.equal(cls({ id: 'hl', ok: false, severity: 'warn', verification: 'live' }), 'warn');
  assert.equal(cls({ id: 'db', ok: false, severity: 'error', verification: 'live' }), 'err');
  assert.match(ctx.boffHealthChipHtml({ id: 'hip3', ok: true, severity: 'ok', verification: 'cached', fresh: true }), /Кэш/);
});

test('activity lists drop the leftover «Нужен вход в админку» text after login', () => {
  const fn = indexHtml.slice(indexHtml.indexOf('function boffRenderActivity('), indexHtml.indexOf('async function boffLoadActivity('));
  assert.match(fn, /childNodes\)\.forEach\(function \(n\) \{ if \(n\.nodeType === 3/);
});
