/* 30.12 (owner: «и еще источники не вычисляет как понять от куда пришли эти 10 пользователей ?»): test browsers were
 * counted as visitors without a source, and yesterday's visitor lost the source today. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { botVisitorsCte } from '../src/admin/analytics.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const index = read('../../frontend/public/index.html');

function browser(webdriver) {
  const sent = [];
  const store = () => { const m = {}; return { getItem: (k) => m[k] ?? null, setItem: (k, v) => { m[k] = String(v); } }; };
  const ctx = vm.createContext({
    window: {}, navigator: { webdriver }, localStorage: store(), sessionStorage: store(), URL, URLSearchParams, crypto,
    location: { pathname: '/', search: '', hash: '', hostname: 'grom.exchange' }, document: { referrer: 'https://t.me/', addEventListener() {} },
    setTimeout() {}, fetch: async (url, o) => { sent.push(JSON.parse(o.body)); },
  });
  const cut = (a, b) => index.slice(index.indexOf(a), index.indexOf(b));
  vm.runInContext(cut('function gromVisitorId()', '/* Funnel steps, once per browser session each') + cut('window.gromTrackPageView = function (page) {', 'function gromPresencePing()'), ctx);
  return { view: ctx.window.gromTrackPageView, sent };
}

test('an automated browser is not a visitor on any page, not only on the first one', () => {
  const bot = browser(true);
  ['landing', 'dashboard', 'futures'].forEach(bot.view);
  assert.deepEqual(bot.sent, []);
  const man = browser(false);
  ['landing', 'dashboard', 'futures'].forEach(man.view);
  assert.deepEqual(man.sent.map((x) => [x.page, x.entry === true, x.ref || '']), [['landing', true, 'https://t.me/'], ['dashboard', false, ''], ['futures', false, '']]);
});

test('the server drops the next pages of a crawler, and still marks its first one as «bot»', () => {
  const src = read('../src/activity/routes.js');
  assert.match(src, /if \(!body\.entry && deviceFromUa\(req\.headers\['user-agent'\]\) === 'bot'\) return res\.json/);
});

test('past records: several pages without an entry and without any action are not people', () => {
  const sql = botVisitorsCte(() => 'TRUE', '');
  assert.match(sql, /visitor_key NOT IN \(SELECT e\.visitor_key FROM site_pageviews e WHERE e\.is_entry AND e\.visitor_key IS NOT NULL\)/);
  assert.match(sql, /COUNT\(\*\) FILTER \(WHERE page LIKE 'evt:%'\) = 0\s+AND NOT BOOL_OR\(user_id IS NOT NULL OR wallet_address IS NOT NULL\)\s+AND visitor_key NOT IN/);
  assert.match(sql, /MIN\(created_at\) > \(SELECT MIN\(e\.created_at\)/, 'visits before entries were recorded stay');
});
