// Owner 17.12: «проверь это и исправь» — the Event-loop card was a tall column that stretched the row of health
// cards; the pulse's own service checks ran all at once on a one-CPU server; a test report sat in «AI монитор».
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { createPulseController, trackProbe } from '../src/activity/diagnostics.js';

const pulseSource = readFileSync(new URL('../src/activity/health-pulse.js', import.meta.url), 'utf8');
const indexHtml = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const adminRoutes = readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../src/db/migrations/047_remove_country_check_test_rows.sql', import.meta.url), 'utf8');
const script = (source) => source.replace(/^import .*;$/gm, '').replace(/^export default .*;$/gm, '').replace(/^export /gm, '');

function chip() {
  const fnSrc = indexHtml.slice(indexHtml.indexOf('function boffHealthChipHtml('), indexHtml.indexOf('var __boffRecheckTimer'));
  const ctx = vm.createContext({ boffMonitorEsc: (s) => String(s).replace(/</g, '&lt;'), Date });
  vm.runInContext(fnSrc, ctx);
  return ctx.boffHealthChipHtml;
}

const pauseMsg = 'Event-loop: пауза 391 мс в 19:11:23 · шли: GET /api/market/stocks (идёт), GET /api/admin/analytics (идёт), '
  + 'POST /api/futures/hl/info (1331мс) · фоновые задачи: графики акций, ликвидность акций · сборка мусора 121 мс · '
  + 'процессор: основной поток 60 мс, другие потоки сервера 192 мс · память 46 МБ';

test('health card: a long Event-loop message keeps a short line, the rest opens under «Подробнее»', () => {
  const html = chip()({ id: 'eventloop', ok: false, severity: 'warn', message: pauseMsg });
  const head = /<div class="boff-health-message">([^<]*)<\/div>/.exec(html)[1];
  assert.equal(head, 'Пауза 391 мс в 19:11:23');
  assert.match(html, /<details class="boff-health-more"><summary>Подробнее<\/summary><ul>/);
  assert.match(html, /<li>шли: GET \/api\/market\/stocks/);
  assert.match(html, /<li>память 46 МБ<\/li>/);
  assert.equal((html.match(/<li>/g) || []).length, 5);
});

test('health card: short messages stay as they are, with no expander', () => {
  const make = chip();
  for (const message of ['DB ok (8ms)', 'HIP-3 ok (кэш) · 156 xyz', 'xStocks ok · каталог из источника 1 мин назад · 1541']) {
    const html = make({ id: 'db', ok: true, severity: 'ok', message });
    assert.ok(html.includes('<div class="boff-health-message">' + message + '</div>'));
    assert.ok(!html.includes('boff-health-more'));
  }
  const escaped = make({ id: 'db', ok: false, severity: 'error', message: '<b>x</b> · ' + 'a'.repeat(80) });
  assert.ok(!escaped.includes('<b>'));
});

test('health grid: cards are not stretched to the tallest one', () => {
  assert.match(indexHtml, /#boffHealthGrid\{[^}]*align-items:start/);
});

test('health pulse: service checks start only when called, and run one after another', async () => {
  let inflight = 0;
  let peak = 0;
  let calls = 0;
  const get = async (url) => {
    calls += 1; inflight += 1; peak = Math.max(peak, inflight);
    await new Promise((r) => setTimeout(r, 5));
    inflight -= 1;
    if (/coins\/|stocks\/logo/.test(url)) return { status: 200, headers: { 'content-type': 'image/png' }, data: '' }; // «Логотипы рынков», 21.12
    if (/chains/.test(url)) return { status: 200, data: { chains: Array(20).fill({}) } };
    if (/quote/.test(url)) return { status: 200, data: { outAmount: '5' } };
    if (/events/.test(url)) return { status: 200, data: [{}] };
    if (/earn/.test(url)) return { status: 200, data: { chains: [1, 2] } };
    return { status: 200, data: { packs: [1] } };
  };
  const context = vm.createContext({ Date, Promise, Map, setTimeout, process: { env: {} },
    config: { hyperliquid: { testnet: false }, liquidity: { squidIntegratorId: 'x' } }, createPulseController, trackProbe,
    axios: { get, post: async () => ({ status: 200, data: {} }) },
    classifyIssue: () => ({ severity: 'error' }), logUserActivity: async () => {}, logger: { warn() {}, info() {} },
    pool: { query: async () => ({ rows: [] }) },
  });
  vm.runInContext(script(pulseSource), context);
  const probes = context.serviceProbes(true);
  assert.ok(probes.length >= 6);
  assert.ok(probes.every((p) => typeof p === 'function'));
  assert.equal(calls, 0, 'nothing starts before the pulse calls it');
  const results = [];
  for (const p of probes) results.push(await p());
  assert.equal(peak, 1);
  assert.ok(results.every((r) => r.ok), JSON.stringify(results));
  const body = pulseSource.slice(pulseSource.indexOf('async function executeHealthPulse('), pulseSource.indexOf('const pulseController'));
  assert.match(body, /for \(const probe of serviceProbes\(force\)\) results\.push\(await probe\(\)\);/);
  assert.ok(!/\.\.\.serviceProbes/.test(body));
  assert.match(body, /results\.splice\(5, 0, xstocks\)/);
});

test('test reports: the 17.12 country check rows are removed, and the admin can check the country without writing', () => {
  assert.match(migration, /DELETE FROM user_activity\s+WHERE action = 'admin_country_check'/);
  assert.match(migration, /created_at >= '2026-12-17T17:00:00Z'/);
  assert.match(migration, /created_at <  '2026-12-17T17:30:00Z'/);
  const route = adminRoutes.slice(adminRoutes.indexOf("r.get('/activity/country-check'"), adminRoutes.indexOf("r.get('/activity/health'"));
  assert.match(route, /countryFromHeader\(req\.headers\['cf-ipcountry'\]\)/);
  assert.ok(!/logUserActivity|INSERT|query\(/.test(route));
});
