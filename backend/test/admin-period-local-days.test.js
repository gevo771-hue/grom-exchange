// Admin check 11.12 (owner: «проверь админку»): the lists counted UTC days while «Обзор» counted the admin's
// own days, and every admin request went out twice when the page opened.
process.env.TZ = 'Europe/Kyiv';
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const index = read('../../frontend/public/index.html');
const helpers = index.slice(index.indexOf('function boffLocalDayIso('), index.indexOf('function boffUpdatePeriodHint('));

function setup({ from = '', to = '', saved = null } = {}) {
  const nodes = { boffDateFrom: { value: from }, boffDateTo: { value: to } };
  const ctx = vm.createContext({
    window: {},
    document: { getElementById: (id) => nodes[id] || null },
    sessionStorage: { getItem: (k) => (k === 'gadm_range' ? saved : null) },
  });
  vm.runInContext(helpers, ctx);
  return { ctx, nodes };
}

test('period bounds are the admin\'s local midnights, sent as exact times (end exclusive)', () => {
  const { ctx } = setup({ from: '2026-12-11', to: '2026-12-11' });
  const qs = new URLSearchParams(ctx.boffPeriodQs().slice(1));
  assert.equal(qs.get('from'), '2026-12-10T22:00:00.000Z');
  assert.equal(qs.get('to'), '2026-12-11T22:00:00.000Z');
  assert.equal(setup().ctx.boffPeriodQs(), '', 'no dates → all time');
  assert.equal(setup({ from: 'garbage' }).ctx.boffPeriodQs(), '');
});

test('the saved quick period is filled once before the first load; «Всё время» stays empty', () => {
  let x = setup();
  x.ctx.boffEnsureDefaultPeriod();
  assert.match(x.nodes.boffDateFrom.value, /^\d{4}-\d{2}-\d{2}$/);
  const span = (Date.parse(x.nodes.boffDateTo.value) - Date.parse(x.nodes.boffDateFrom.value)) / 86_400_000;
  assert.equal(span, 6, 'default is 7 days including today');
  assert.equal(x.ctx.window.__boffPeriodSet, true);
  x.nodes.boffDateFrom.value = '2026-12-01';
  x.ctx.boffEnsureDefaultPeriod();
  assert.equal(x.nodes.boffDateFrom.value, '2026-12-01', 'a later call never overwrites the admin\'s pick');

  x = setup({ saved: 'today' });
  x.ctx.boffEnsureDefaultPeriod();
  assert.equal(x.nodes.boffDateFrom.value, x.nodes.boffDateTo.value);

  x = setup({ saved: 'all' });
  x.ctx.boffEnsureDefaultPeriod();
  assert.equal(x.nodes.boffDateFrom.value + x.nodes.boffDateTo.value, '');
  assert.equal(x.ctx.window.__boffPeriodSet, true);
});

test('the page sets the period before loading, and the panel script does not reload the lists again', () => {
  const refreshAll = index.slice(index.indexOf('async function boffRefreshAll()'), index.indexOf('async function boffRefreshAll()') + 400);
  assert.ok(refreshAll.indexOf('boffEnsureDefaultPeriod()') < refreshAll.indexOf('loadBoffUsers()'));
  assert.match(read('../../frontend/public/grom-admin.js'), /!f\.value && !t\.value && !window\.__boffPeriodSet/);
});

test('audit log filter by part of an action name uses the %pattern% it builds', () => {
  const routes = read('../src/admin/routes.js');
  const audit = routes.slice(routes.indexOf("r.get('/audit'"), routes.indexOf("r.post('/audit/recent'"));
  assert.match(audit, /params\.unshift\(`%\$\{action\}%`\)/);
  assert.match(audit, /await query\(sql, params\)/);
});
