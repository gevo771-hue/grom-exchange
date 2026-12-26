import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { msToHalfHourMinute, HALF_HOUR_MS } from '../src/utils/half-hour.js';
import { predictRefreshStart, heavyTurn } from '../src/utils/heavy-gate.js';
import { bgJob, jobsBetween } from '../src/utils/loop-watch.js';

const read = (p) => fs.readFileSync(new URL(`../../${p}`, import.meta.url), 'utf8');

test('half-hour jobs never land on the first minutes of an hour or half hour', () => {
  const t0 = Date.UTC(2026, 11, 26, 10, 0, 2);
  for (let i = 0; i < 400; i += 1) {
    const now = t0 + i * 37_123;
    for (const m of [11, 19]) {
      const wait = msToHalfHourMinute(m, now);
      assert.ok(wait >= 1000 && wait <= HALF_HOUR_MS + 1000);
      assert.equal(new Date(now + wait).getUTCMinutes() % 30, m);
    }
  }
  /* a timer that fires a few ms early does not run twice */
  assert.ok(msToHalfHourMinute(11, Date.UTC(2026, 11, 26, 10, 10, 59, 995)) > 29 * 60_000);
});

test('a job waiting for its turn is not named as the cause of a pause', async () => {
  const done = predictRefreshStart();
  let go;
  const work = new Promise((r) => { go = r; });
  const p = bgJob('листинги-тест', () => heavyTurn(() => work, { name: 'листинги-тест' }));
  await new Promise((r) => setTimeout(r, 5));
  assert.ok(!jobsBetween(Date.now() - 100, Date.now()).includes('листинги-тест'));
  done();
  await new Promise((r) => setTimeout(r, 5));
  assert.ok(jobsBetween(Date.now() - 100, Date.now()).includes('листинги-тест'));
  go();
  await p;
});

test('prediction languages start one after another', () => {
  const src = read('backend/src/market/routes.js');
  assert.match(src, /\['en', 'ru', 'zh', 'es'\]\.forEach\(\(loc, i\) => \{ setTimeout\(\(\) => schedulePredictRefresh\(loc\), i \* 20_000\)/);
  assert.match(src, /everyHalfHourAt\(11, .*новые листинги/);
  assert.match(src, /everyHalfHourAt\(19, .*страницы монет/);
});

test('admin: a pause is explained in plain words, text is escaped, the search field fits the phone', () => {
  const html = read('frontend/public/index.html');
  const fn = /  function boffPauseHtml\(p\) \{[\s\S]*?\n  \}\n/.exec(html)[0];
  const f = vm.runInNewContext(`${fn}; boffPauseHtml`, { boffMonitorEsc: (s) => String(s).replace(/</g, '&lt;') });
  const out = f({ lagMs: 1527, at: Date.now(), requests: [], jobs: ['прогнозы (zh, топ)', '<b>'], cpu: { cpus: 1, mainMs: 240, stealMs: 620, othersMs: 337, threadsMs: 593 } });
  assert.match(out, /Пауза:<\/strong> 1,5 с в /);
  assert.match(out, /Главная причина:<\/strong> хостинг забрал процессор/);
  assert.match(out, /хостинг 0,6 с, фоновая обработка 0,6 с, другие программы сервера 0,3 с, основной код сайта 0,2 с/);
  assert.match(out, /Запросы посетителей:<\/strong> не было/);
  assert.ok(!out.includes('<b>'));
  assert.equal(f(undefined), '');
  assert.match(f({ lagMs: 400 }), /0,4 с/);
  assert.match(html, /#page-backoffice \.boff-monitor-search\{width:calc\(100% - 28px\)!important/);
});
