import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  adminAnalytics, classifySource, cleanPath, countryFromHeader, dayList, deviceFromUa, refHostOf, todayIn, DIRECT_LABEL,
} from '../src/admin/analytics.js';
import { adminEpoch, clampFrom, resetAdminEpochCache } from '../src/admin/epoch.js';
import { extractSectionInnerHtml } from '../../scripts/seo-public-html.mjs';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('referrer host ignores the site itself, local hosts and IPs', () => {
  assert.equal(refHostOf('https://www.google.com/search?q=grom', 'grom.exchange'), 'google.com');
  assert.equal(refHostOf('https://grom.exchange/swap', 'grom.exchange'), null);
  assert.equal(refHostOf('https://www.grom.exchange/', 'grom.exchange'), null);
  assert.equal(refHostOf('http://localhost:3000/', 'grom.exchange'), null);
  assert.equal(refHostOf('http://10.0.0.1/', 'grom.exchange'), null);
  assert.equal(refHostOf('not a url'), null);
  assert.equal(refHostOf(''), null);
});

test('traffic sources are named the way the owner reads them', () => {
  assert.equal(classifySource('google.com', null), 'Google');
  assert.equal(classifySource('google.com.ua', null), 'Google');
  assert.equal(classifySource('t.co', null), 'X (Twitter)');
  assert.equal(classifySource('t.me', null), 'Telegram');
  assert.equal(classifySource('chatgpt.com', null), 'AI-ассистенты');
  assert.equal(classifySource('alternativeto.net', null), 'AlternativeTo');
  assert.equal(classifySource(null, null), DIRECT_LABEL);
  assert.equal(classifySource('some-blog.io', null), 'some-blog.io');
  // utm wins over the referrer: a link in a Telegram post opened from Google Discover is still the post.
  assert.equal(classifySource('google.com', 'telegram'), 'Telegram');
});

test('device, country and path are normalised before they are stored', () => {
  assert.equal(deviceFromUa('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148'), 'mobile');
  assert.equal(deviceFromUa('Mozilla/5.0 (Linux; Android 14; SM-X710) AppleWebKit Safari'), 'tablet');
  assert.equal(deviceFromUa('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) Safari/605'), 'desktop');
  assert.equal(deviceFromUa('Googlebot/2.1 (+http://www.google.com/bot.html)'), 'bot');
  assert.equal(countryFromHeader('ua'), 'UA');
  assert.equal(countryFromHeader('XX'), null);
  assert.equal(countryFromHeader('T1'), null);
  assert.equal(countryFromHeader('<script>'), null);
  assert.equal(cleanPath('/swap/eth-to-sol?utm_source=x#top'), '/swap/eth-to-sol');
  assert.equal(cleanPath('https://evil.example/'), null);
  assert.equal(cleanPath('/' + 'a'.repeat(400)).length, 160);
});

test('day series covers the period inclusively and is capped', () => {
  assert.deepEqual(dayList('2026-11-26', '2026-11-28'), ['2026-11-26', '2026-11-27', '2026-11-28']);
  assert.deepEqual(dayList('bad', '2026-11-28'), []);
  const long = dayList('2025-01-01', '2026-11-28');
  assert.ok(long.length <= 92 && long.at(-1) === '2026-11-28');
  // 23:30 UTC on 28.11 is already 29.11 in Kyiv.
  assert.equal(todayIn('Europe/Kyiv', Date.UTC(2026, 10, 28, 23, 30)), '2026-11-29');
});

test('analytics answers with the full shape even when every query fails', async () => {
  const failing = async () => { throw new Error('db down'); };
  const d = await adminAnalytics(failing, { from: '2026-11-22', to: '2026-11-28', tz: 'Europe/Kyiv', now: Date.UTC(2026, 10, 28, 12) });
  assert.equal(d.daily.length, 7);
  assert.equal(d.daily[0].day, '2026-11-22');
  assert.deepEqual(d.funnel.steps.map((s) => s.key), ['visit', 'wallet', 'quote', 'swap']);
  assert.equal(d.overview.visitors, 0);
  assert.ok(Array.isArray(d.traffic.sources) && Array.isArray(d.swaps.pairs));
});

test('analytics turns rows into sources, funnel and swap pairs', async () => {
  const calls = [];
  const q = async (sql, params) => {
    calls.push({ sql, params });
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/AS lo/.test(sql)) return { rows: [{ lo: new Date('2026-11-21T22:00:00Z'), hi: new Date('2026-11-28T22:00:00Z') }] };
    if (/SELECT ref_host, utm_source/.test(sql)) {
      return { rows: [
        { ref_host: 'google.com', utm_source: null, visitors: 30 },
        { ref_host: 'google.de', utm_source: null, visitors: 5 },
        { ref_host: null, utm_source: null, visitors: 20 },
        { ref_host: 'google.com', utm_source: 'telegram', visitors: 4 },
      ] };
    }
    if (/page = ANY\(\$3::text\[\]\)/.test(sql)) {
      return { rows: [{ page: 'evt:wallet', visitors: 12 }, { page: 'evt:quote', visitors: 8 }, { page: 'evt:swap', visitors: 3 }] };
    }
    return { rows: [] };
  };
  const d = await adminAnalytics(q, { from: '2026-11-22', to: '2026-11-28', tz: 'Europe/Kyiv' });
  assert.equal(d.range.tz, 'Europe/Kyiv');
  assert.deepEqual(d.traffic.sources.map((s) => [s.source, s.visitors]), [['Google', 35], [DIRECT_LABEL, 20], ['Telegram', 4]]);
  assert.deepEqual([...d.traffic.sources[0].hosts].sort(), ['google.com', 'google.de']);
  assert.deepEqual(d.traffic.sources[2].hosts, [], 'utm visits do not list the referrer host');
  const steps = Object.fromEntries(d.funnel.steps.map((s) => [s.key, s.visitors]));
  assert.deepEqual([steps.wallet, steps.quote, steps.swap], [12, 8, 3]);
  // Zone and bounds are passed as parameters, never interpolated.
  for (const c of calls) assert.doesNotMatch(c.sql, /Europe\/Kyiv|2026-11-2/);
});

test('admin page: every element the panel script draws into exists once, fragment matches index.html', () => {
  const index = read('../../frontend/public/index.html');
  const admin = read('../../frontend/public/grom-admin.js');
  const section = extractSectionInnerHtml(index, 'page-backoffice');
  assert.equal(read('../../frontend/public/pages/backoffice.html'), section);
  const ids = [...admin.matchAll(/\$\('([\w-]+)'\)/g)].map((m) => m[1]).filter((id) => id !== 'page-backoffice');
  for (const id of new Set(ids)) {
    const n = section.split(`id="${id}"`).length - 1;
    assert.equal(n, 1, `#${id} must exist once in the admin section (found ${n})`);
  }
  const all = [...section.matchAll(/\sid="([^"]+)"/g)].map((m) => m[1]);
  assert.equal(new Set(all).size, all.length, 'duplicate ids in the admin section');
  for (const tab of ['overview', 'traffic', 'trades', 'wallets', 'health', 'assistant']) {
    assert.match(section, new RegExp(`data-tab="${tab}"`));
    assert.match(section, new RegExp(`data-panel="${tab}"`));
  }
  // The legacy loaders still find their targets.
  for (const id of ['boffKpiOnline', 'boffAuthBanner', 'boffDateFrom', 'boffDateTo', 'boffFeedList', 'boffUsersList', 'boffUserDrawer']) {
    assert.match(section, new RegExp(`id="${id}"`));
  }
  assert.match(index, /admin: \{ src: '\/grom-admin\.js'/);
  assert.doesNotMatch(admin, /Polymarket|Hyperliquid|Kalshi|Backed|xStocks/);
});

test('admin starts from a clean slate: nothing before the admin start is counted', async () => {
  const epoch = new Date('2026-11-28T21:10:00Z'); // 23:10 in Kyiv
  assert.equal(clampFrom(null, epoch), epoch);
  assert.equal(clampFrom(new Date('2026-11-01T00:00:00Z'), epoch), epoch);
  const later = new Date('2026-12-02T00:00:00Z');
  assert.equal(clampFrom(later, epoch), later);
  assert.equal(clampFrom(null, null), null);

  const seen = [];
  const q = async (sql, params) => {
    seen.push({ sql, params });
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/AS lo/.test(sql)) return { rows: [{ lo: new Date('2026-11-21T22:00:00Z'), hi: new Date('2026-11-28T22:00:00Z') }] };
    return { rows: [] };
  };
  const d = await adminAnalytics(q, { from: '2026-11-22', to: '2026-11-28', tz: 'Europe/Kyiv', now: Date.UTC(2026, 10, 28, 21, 30), epoch });
  const windowed = seen.filter((c) => /COALESCE\(\$1::timestamptz, '-infinity'/.test(c.sql));
  assert.ok(windowed.length > 10);
  for (const c of windowed) assert.equal(+c.params[0], +epoch, c.sql.slice(0, 60));
  assert.deepEqual(d.daily.map((x) => x.day), ['2026-11-28'], 'the chart starts on the admin start day');
  assert.equal(+d.range.epoch, +epoch);
  const users = seen.find((c) => /AS new_wallets,/.test(c.sql) && /AS total/.test(c.sql));
  assert.equal(+users.params[2], +epoch, 'the wallet total also starts at the admin start');
});

test('admin start is read once a minute and survives a database hiccup', async () => {
  resetAdminEpochCache();
  let calls = 0;
  const q = async () => { calls++; return { rows: [{ at: '2026-11-28T21:10:00.123+00:00' }] }; };
  const t0 = Date.UTC(2026, 10, 28, 22);
  const a = await adminEpoch(q, t0);
  assert.equal(a.toISOString(), '2026-11-28T21:10:00.123Z');
  await adminEpoch(q, t0 + 30_000);
  assert.equal(calls, 1);
  const failing = async () => { throw new Error('db down'); };
  assert.equal((await adminEpoch(failing, t0 + 120_000)).toISOString(), a.toISOString());
  resetAdminEpochCache();
  assert.equal(await adminEpoch(async () => ({ rows: [] }), t0), null);
  resetAdminEpochCache();
});

test('admin wallet signs in by itself once connected; the sign-in is still a signature', () => {
  const index = read('../../frontend/public/index.html');
  const fn = index.slice(index.indexOf('async function boffAutoSignIn'), index.indexOf('window.boffAutoSignIn = boffAutoSignIn;'));
  assert.match(fn, /GROM_ADMIN_WALLETS\.indexOf\(addr\) < 0/);
  assert.match(fn, /gwEnsureSignedIn\(\{ allowRemoteSignature: true/);
  assert.match(fn, /checkAdminAccessFromJwt\(\)/);
  const refresh = index.slice(index.indexOf('async function boffRefreshAll'), index.indexOf('window.boffRefreshAll = boffRefreshAll;'));
  assert.match(refresh, /boffAutoSignIn\(false\)/);
  assert.match(index, /0xcfef272536d6e91a4945063d40ac7cba7eb657b5/);
});

test('server health checks never reach swap numbers or swap error causes (health_jupiter, 18.12)', async () => {
  const seen = [];
  const db = async (sql) => {
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/FROM user_activity WHERE/.test(sql) && /product = 'swap'/.test(sql)) seen.push(sql);
    return { rows: [] };
  };
  await adminAnalytics(db, { tz: 'Europe/Kyiv' });
  assert.ok(seen.length >= 4);
  for (const sql of seen) assert.match(sql, /detail->>'source', ''\) <> 'health_pulse'/);
});
