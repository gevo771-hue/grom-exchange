// Admin fixes after the 06.12 read-only audit (owner: «проверь сам и почини все»).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { visibleWalletSql, seenWalletsCte, userRecordEvidence, adminWalletList } from '../src/admin/user-evidence.js';
import { classifySource, aiAssistantOf, DIRECT_LABEL } from '../src/admin/analytics.js';
import { connectLogDue } from '../src/wallet/routes.js';
import { notePause, recentPauses, describePause } from '../src/utils/loop-watch.js';
import { probeService } from '../src/activity/health-pulse.js';

const ADMIN = '0xcfef272536d6e91a4945063d40ac7cba7eb657b5';

test('the admin (service) wallet is hidden from every admin list and counter; only validated addresses are inlined', () => {
  assert.deepEqual(adminWalletList([ADMIN.toUpperCase().replace('0X', '0x'), "x'; DROP TABLE users; --", ADMIN]), [ADMIN]);
  const sql = visibleWalletSql('feed.wallet_address', [ADMIN]);
  assert.match(sql, new RegExp(`NOT IN \\('${ADMIN}'\\)`));
  assert.doesNotMatch(visibleWalletSql('x', []), /NOT IN/);
  // «всего» counts account rows and activity-only wallets once each, lower-case, no system rows.
  const cte = seenWalletsCte();
  assert.match(cte, /lower\(u\.wallet_address\) AS addr/);
  assert.match(cte, /NOT EXISTS \(SELECT 1 FROM users ux WHERE lower\(ux\.wallet_address\) = act\.addr\)/);
  assert.match(cte, /FILTER \(WHERE product <> 'system'\)/);
  // One grouped pass over the log — no per-wallet rescan of user_activity (seconds on prod, 06.12).
  assert.match(cte, /GROUP BY lower\(wallet_address\)/);
  assert.doesNotMatch(cte, /\(SELECT MAX\(x\.created_at\) FROM user_activity x/);
  assert.equal(userRecordEvidence({ wallet_address: '0x' + 'ab'.repeat(20), has_account: false }).record_kind, 'activity_only');
});

test('sources: yandex.exchange is not Yandex search; utm_source=chatgpt.com is an AI assistant', () => {
  assert.equal(classifySource('yandex.ru', null), 'Яндекс');
  assert.equal(classifySource('yandex.com.tr', null), 'Яндекс');
  assert.equal(classifySource('yandex.exchange', null), 'yandex.exchange');
  assert.equal(classifySource(null, 'chatgpt.com'), 'AI-ассистенты');
  assert.equal(classifySource(null, 'x'), 'X (Twitter)');
  assert.equal(classifySource(null, null), DIRECT_LABEL);
});

test('AI assistants: each one by name, from the link tag, the site or the phone app (owner 22.12)', () => {
  const by = (h, u) => [aiAssistantOf(h, u), classifySource(h, u)];
  const AI = 'AI-ассистенты';
  assert.deepEqual(by(null, 'chatgpt.com'), ['ChatGPT', AI]);
  assert.deepEqual(by('chat.openai.com', null), ['ChatGPT', AI]);
  assert.deepEqual(by('com.openai.chatgpt', null), ['ChatGPT', AI]);
  assert.deepEqual(by('claude.ai', null), ['Claude', AI]);
  assert.deepEqual(by('perplexity.ai', null), ['Perplexity', AI]);
  assert.deepEqual(by(null, 'perplexity'), ['Perplexity', AI]);
  assert.deepEqual(by('gemini.google.com', null), ['Gemini', AI]);
  assert.deepEqual(by(null, 'copilot.com'), ['Copilot', AI]);
  assert.deepEqual(by('grok.com', null), ['Grok', AI]);
  assert.deepEqual(by('chat.deepseek.com', null), ['DeepSeek', AI]);
  /* Not assistants: search, look-alikes, and a tagged link opened inside an assistant. */
  assert.deepEqual(by('google.com', null), [null, 'Google']);
  assert.deepEqual(by('com.google.android.googlequicksearchbox', null), [null, 'Google']);
  assert.deepEqual(by('notchatgpt.com', null), [null, 'notchatgpt.com']);
  assert.deepEqual(by('chatgpt.com', 'x'), [null, 'X (Twitter)']);
  assert.deepEqual(by(null, null), [null, DIRECT_LABEL]);
});

test('one «connect» per wallet per 10 minutes (3–4 records within seconds before)', () => {
  const seen = new Map();
  const t0 = Date.parse('2026-12-05T00:22:55Z');
  assert.equal(connectLogDue('0xbf', t0, seen), true);
  assert.equal(connectLogDue('0xbf', t0 + 2000, seen), false);
  assert.equal(connectLogDue('0xbf', t0 + 3000, seen), false);
  assert.equal(connectLogDue('0xaa', t0 + 3000, seen), true);
  assert.equal(connectLogDue('0xbf', t0 + 3000 + 10 * 60_000, seen), true);
});

test('an event-loop pause is recorded with what was running and described for «Здоровье»', () => {
  const at = Date.parse('2026-12-06T17:10:36Z');
  notePause(1195, at);
  const p = recentPauses(at - 1000)[0];
  assert.equal(p.lagMs, 1195);
  const text = describePause(p);
  assert.match(text, /пауза 1195 мс в 19:10:36/);
  assert.match(text, /память \d+ МБ/);
  assert.match(text, /HTTP-запросов не было — фоновая задача/);
});

test('service checks: cached while fine, a single failure is not reported to the AI monitor, two in a row are', async () => {
  let clock = 1_000_000;
  const now = () => clock;
  let calls = 0;
  const ok = await probeService({ id: 't-svc', label: 'Test', product: 'swap', now, run: async () => { calls++; return '5 сетей'; } });
  assert.equal(ok.ok, true);
  assert.match(ok.message, /Test ok · 5 сетей/);
  clock += 60_000;
  const cached = await probeService({ id: 't-svc', label: 'Test', product: 'swap', now, run: async () => { calls++; return 'x'; } });
  assert.equal(cached.verification, 'cached');
  assert.equal(calls, 1);
  clock += 11 * 60_000;
  const f1 = await probeService({ id: 't-svc', label: 'Test', product: 'swap', now, run: async () => { throw new Error('HTTP 503'); } });
  assert.equal(f1.ok, false);
  assert.equal(f1.skipIssueLog, true);
  const f2 = await probeService({ id: 't-svc', label: 'Test', product: 'swap', now, run: async () => { throw new Error('HTTP 503'); } });
  assert.equal(f2.skipIssueLog, false);
});

test('page: wallet list keeps one load, Gacha/Earn filters, engagement ping without scroll; Earn and Gacha log activity', () => {
  const html = fs.readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
  assert.match(html, /if \(reqId !== __boffUsersReq\) return;/);
  assert.match(html, /__boffUsersOffset = myOffset \+ rows\.length;/);
  assert.equal((html.match(/<option value="gacha">Gacha<\/option>/g) || []).length, 2);
  assert.match(html, /page: 'evt:engaged'/);
  assert.doesNotMatch(html, /\['pointerdown', 'keydown', 'touchstart', 'wheel', 'scroll'\]/);
  const earn = fs.readFileSync(new URL('../../frontend/public/grom-earn.js', import.meta.url), 'utf8');
  assert.match(earn, /product: 'earn'/);
  assert.match(earn, /logEarn\(reviewed, hash\);/);
  const gacha = fs.readFileSync(new URL('../src/gacha/routes.js', import.meta.url), 'utf8');
  assert.equal((gacha.match(/logPack\(s, 'pack_paid'/g) || []).length, 2);
});

test('admin reads run without JIT; the rest of the site keeps its query path', () => {
  const routes = fs.readFileSync(new URL('../src/admin/routes.js', import.meta.url), 'utf8');
  assert.match(routes, /import \{ queryNoJit as query \} from '\.\.\/db\/pool\.js'/);
  const pool = fs.readFileSync(new URL('../src/db/pool.js', import.meta.url), 'utf8');
  assert.match(pool, /export async function queryNoJit/);
  assert.match(pool, /SET jit = off/);
  assert.match(pool, /RESET jit/);
  // The shared query() is untouched.
  assert.match(pool, /export async function query\(text, params\) \{\n  const start = Date\.now\(\);\n  try \{\n    const res = await pool\.query\(text, params\);/);
});
