import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { netHash, netPrefix, visitorIpForStats } from '../src/activity/net-hash.js';
import { isOwnerAuth } from '../src/activity/routes.js';
import { markOwnVisitor } from '../src/activity/views.js';
import { adminAnalytics, notOwnSql, trafficFeatures } from '../src/admin/analytics.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const SECRET = 'test-secret-for-network-labels';

test('network label: same connection → same label, the address itself is not in it', () => {
  const a = netHash('203.0.113.7', SECRET);
  assert.match(a, /^[0-9a-f]{16}$/);
  assert.equal(netHash('203.0.113.7', SECRET), a);
  assert.equal(netHash('::ffff:203.0.113.7', SECRET), a, 'IPv4-mapped IPv6 is the same connection');
  assert.notEqual(netHash('203.0.113.8', SECRET), a);
  assert.notEqual(netHash('203.0.113.7', 'another-secret'), a, 'keyed: without the server key the label means nothing');
  assert.doesNotMatch(a, /203|113/);
  // IPv6: one home / phone connection is a /64.
  assert.equal(netPrefix('2a02:2378:10a:5b00:1c2d:3e4f:5a6b:7c8d'), '2a02:2378:10a:5b00::/64');
  assert.equal(netPrefix('2001:db8::1'), '2001:db8:0:0::/64');
  assert.equal(netHash('2a02:2378:10a:5b00::1', SECRET), netHash('2a02:2378:10a:5b00:ffff::2', SECRET));
  assert.notEqual(netHash('2a02:2378:10a:5b00::1', SECRET), netHash('2a02:2378:10a:5b01::1', SECRET));
  for (const bad of ['', null, 'not-an-ip', '999.1.1.1', 'unknown']) assert.equal(netHash(bad, SECRET), null, String(bad));
  assert.equal(netHash('203.0.113.7', ''), null, 'no secret → nothing is written');
});

test('network label uses the visitor address Cloudflare reports, not the Docker peer', () => {
  assert.equal(visitorIpForStats({ headers: { 'cf-connecting-ip': '198.51.100.4', 'x-forwarded-for': '172.18.0.5' }, ip: '172.18.0.3' }), '198.51.100.4');
  assert.equal(visitorIpForStats({ headers: { 'x-forwarded-for': '198.51.100.9, 172.18.0.5' }, ip: '172.18.0.3' }), '198.51.100.9');
  assert.equal(visitorIpForStats({ headers: {}, ip: '127.0.0.1' }), '127.0.0.1');
  const routes = read('../src/activity/routes.js');
  assert.match(routes, /netHash: netHash\(visitorIpForStats\(req\), config\.auth\?\.jwtSecret\)/);
  assert.doesNotMatch(read('../src/activity/views.js'), /cf-connecting-ip|req\.ip/i, 'the address is never passed to the database layer');
});

test('owner browsers: admin wallet or admin role, only valid visitor ids are marked', async () => {
  const wallets = ['0xcfef272536d6e91a4945063d40ac7cba7eb657b5'];
  assert.equal(isOwnerAuth({ addr: '0xCFeF272536d6e91a4945063d40ac7cba7eb657b5' }, wallets), true);
  assert.equal(isOwnerAuth({ addr: '0x1111111111111111111111111111111111111111' }, wallets), false);
  assert.equal(isOwnerAuth({ role: 'admin' }, wallets), true);
  assert.equal(isOwnerAuth(null, wallets), false);
  assert.equal(await markOwnVisitor('not-a-uuid'), false);
  assert.equal(await markOwnVisitor(''), false);
});

test('automated browsers do not send visits', () => {
  const index = read('../../frontend/public/index.html');
  const fn = index.slice(index.indexOf('function gromSendView'), index.indexOf("fetch('/api/activity/view'"));
  assert.match(fn, /if \(navigator\.webdriver\) return;/);
});

test('admin counters leave out owner browsers and count networks when migration 040 is applied', async () => {
  const seen = [];
  const q = async (sql, params) => {
    seen.push(sql);
    if (/to_regclass\('analytics_own_visitors'\)/.test(sql)) return { rows: [{ own: true, net: true }] };
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/AS lo/.test(sql)) return { rows: [{ lo: new Date('2026-11-01T22:00:00Z'), hi: new Date('2026-12-01T22:00:00Z') }] };
    if (/SELECT country,/.test(sql)) {
      return { rows: [
        { country: 'UA', visitors: 8, networks: 3, with_net: 5 },
        { country: 'US', visitors: 7, networks: 0, with_net: 0 },
      ] };
    }
    if (/SELECT COUNT\(DISTINCT visitor_key\)::int AS visitors, COUNT\(DISTINCT net_hash\)/.test(sql)) return { rows: [{ visitors: 24, networks: 6, with_net: 9 }] };
    if (/net_hash IS NOT NULL`?$/.test(sql.trim()) || /MIN\(created_at\) AS since FROM site_pageviews WHERE net_hash/.test(sql)) return { rows: [{ since: '2026-12-01T10:00:00Z' }] };
    if (/FROM analytics_own_visitors$/.test(sql.trim())) return { rows: [{ n: 2 }] };
    return { rows: [] };
  };
  const d = await adminAnalytics(q, { from: '2026-11-02', to: '2026-12-01', tz: 'Europe/Kyiv' });
  const visitQueries = seen.filter((s) => /FROM site_pageviews WHERE \$\{?|FROM site_pageviews WHERE created_at >= COALESCE\(\$1/.test(s));
  assert.ok(visitQueries.length >= 9, 'all windowed visit queries found: ' + visitQueries.length);
  for (const s of visitQueries) assert.match(s, /NOT EXISTS \(SELECT 1 FROM analytics_own_visitors own_v WHERE own_v\.visitor_key = site_pageviews\.visitor_key\)/, s.slice(0, 90));
  assert.deepEqual(d.traffic.countries[0], { country: 'UA', visitors: 8, networks: 3, withNet: 5 });
  assert.equal(d.traffic.networks.count, 6);
  assert.equal(d.traffic.networks.visitors, 9);
  assert.equal(d.traffic.ownBrowsers, 2);
});

test('before migration 040 every counter works as before', async () => {
  const seen = [];
  const q = async (sql) => {
    seen.push(sql);
    if (/to_regclass/.test(sql)) return { rows: [{ own: false, net: false }] };
    if (/SELECT country,/.test(sql)) return { rows: [{ country: 'UA', visitors: 8 }] };
    return { rows: [] };
  };
  const d = await adminAnalytics(q, { from: '2026-11-02', to: '2026-12-01', tz: 'UTC' });
  assert.ok(!seen.filter((s) => !/to_regclass/.test(s)).some((s) => /analytics_own_visitors|net_hash/.test(s)));
  assert.deepEqual(d.traffic.countries[0], { country: 'UA', visitors: 8, networks: null, withNet: null });
  assert.equal(d.traffic.networks, null);
  assert.equal(d.traffic.ownBrowsers, null);
  assert.deepEqual(await trafficFeatures(async () => { throw new Error('db down'); }), { own: false, net: false });
  assert.equal(notOwnSql(false), '');
});

test('migration 040 adds the label column and the owner list without touching old rows', () => {
  const sql = read('../src/db/migrations/040_traffic_networks_own.sql');
  assert.match(sql, /ADD COLUMN IF NOT EXISTS net_hash TEXT/);
  assert.match(sql, /CREATE TABLE IF NOT EXISTS analytics_own_visitors/);
  const statements = sql.replace(/--[^\n]*/g, '');
  assert.doesNotMatch(statements, /DELETE|DROP|UPDATE|ip_address|\bip\b/i);
});
