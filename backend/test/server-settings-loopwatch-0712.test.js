// 07.12: owner — «как я могу дать тебе доступ к серверу?» → «выкладывай» (GitHub workflow for a few allowed
// settings, no SSH keys in chat) and «разбор пауз сервера … сделай» (name the background job behind a pause).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  bgJob, bgJobStart, notePause, noteGc, noteBigParse, recentPauses, describePause, jobsBetween,
} from '../src/utils/loop-watch.js';

const WF = fs.readFileSync(new URL('../../.github/workflows/server-settings.yml', import.meta.url), 'utf8');

test('settings workflow: manual, same lock as deploy, only the allowed keys (Odos key added 12.12)', () => {
  assert.match(WF, /workflow_dispatch:/);
  assert.doesNotMatch(WF, /\n {2}push:|\n {2}schedule:|pull_request/);
  assert.match(WF, /group: grom-production-deploy/);
  assert.match(WF, /environment: production/);
  assert.match(WF, /flock -w 300 9/);
  const lists = WF.match(/ALLOWED = \[[^\]]+\]/g);
  assert.equal(lists.length, 2, 'runner and server use the same list');
  for (const l of lists) {
    assert.equal(l, "ALLOWED = ['GROM_JUP_FEE_MODE', 'GROM_JUP_FEE_OWNER', 'GROM_JUP_FEE_ACCOUNTS_JSON', 'SOLANA_RPC_URL', 'GROM_ODOS_API_KEY']");
  }
});

test('settings workflow: values are not printed (only the fee mode), refused values stop the run', () => {
  assert.match(WF, /SHOW_VALUE = \{'GROM_JUP_FEE_MODE'\}/);
  assert.match(WF, /set \(\{len\(v\)\} chars\)/);
  assert.doesNotMatch(WF, /echo "\$V_/);
  assert.match(WF, /print\(f'REFUSED \{k\}: \{e\}'\)/);
  assert.match(WF, /must be free or fee/);
  assert.match(WF, /restoring \$BACKUP/);
  assert.match(WF, /curl -fsS http:\/\/127\.0\.0\.1:4000\/health/);
});

test('a pause names the background jobs, GC and large JSON parses around it', async () => {
  const done = bgJobStart('прогнозы (ru)');
  const now = Date.now();
  noteGc(410, now - 200);
  noteBigParse(320, 2_150_000, now - 100);
  notePause(983, now);
  done();
  const b = recentPauses(now - 1000).find((x) => x.at === now);
  assert.deepEqual(b.jobs, ['прогнозы (ru)']);
  const text = describePause(b);
  assert.match(text, /фоновые задачи: прогнозы \(ru\)/);
  assert.match(text, /сборка мусора 410 мс/);
  assert.match(text, /разбор JSON 2100 КБ — 320 мс \(прогнозы \(ru\)\)/);
  assert.doesNotMatch(text, /HTTP-запросов не было/);
  await bgJob('тренды DEX', async () => {});
  assert.ok(jobsBetween(now, Date.now() + 1).includes('тренды DEX'));
});

test('background schedulers are named', () => {
  const routes = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
  assert.match(routes, /bgJob\(`прогнозы \(\$\{loc\}\$\{light \? ', топ' : ''\}\)`/);
  for (const n of ['индексы акций', 'графики акций', 'ликвидность акций', 'новые листинги', 'тренды DEX', 'страницы монет']) {
    assert.ok(routes.includes(`'${n}'`), n);
  }
  assert.match(fs.readFileSync(new URL('../src/activity/health-pulse.js', import.meta.url), 'utf8'), /bgJob\('проверка здоровья'/);
  assert.match(fs.readFileSync(new URL('../src/activity/swap-status-sync.js', import.meta.url), 'utf8'), /bgJobStart\('статусы свопов'\)/);
  assert.match(fs.readFileSync(new URL('../src/liquidity/coingecko.js', import.meta.url), 'utf8'), /bgJob\('цены CoinGecko'/);
  assert.match(fs.readFileSync(new URL('../src/liquidity/defillama.js', import.meta.url), 'utf8'), /bgJob\('цены DefiLlama'/);
});
