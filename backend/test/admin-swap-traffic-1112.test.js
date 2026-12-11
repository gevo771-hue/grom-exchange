// Admin check 11.12 (owner: «проверь почему свап не удался», «проверь трафик правильно считает»).
import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { classifyIssue } from '../src/activity/classify.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

test('a Solana swap with no Solana wallet is not «Не получили котировку»', () => {
  const detail = {
    from: 'SOL', to: 'USDC', kind: 'failed', stage: 'failed', aggregator: '', quoteReady: true,
    walletKey: 'trust', wcRemote: true, mobile: true, message: 'Open GROM inside Phantom to connect',
  };
  const r = classifyIssue({ product: 'swap', action: 'swap_failed', message: 'Open GROM inside Phantom to connect', detail });
  assert.equal(r.cause, 'sol_wallet_missing');
});

test('the aggregator key of a swap report alone does not mean a quote failure', () => {
  const r = classifyIssue({ product: 'swap', action: 'swap_failed', message: 'Something odd', detail: { aggregator: 'LiFi', kind: 'failed' } });
  assert.notEqual(r.cause, 'quote_fail');
  const q = classifyIssue({ product: 'swap', action: 'swap_failed', message: 'aggregator error 500', detail: {} });
  assert.equal(q.cause, 'quote_fail');
});

test('the admin labels the new cause and counts a repeated report of one attempt once', () => {
  const src = read('../src/admin/analytics.js');
  assert.match(src, /sol_wallet_missing: 'Нет Solana-кошелька/);
  assert.match(src, /const dupSql = /);
  assert.match(src, /ua_first\.detail->>'opId' = user_activity\.detail->>'opId' AND ua_first\.id < user_activity\.id/);
  // products, daily swaps, swap statuses and error causes all skip the repeat
  assert.equal((src.match(/AND \$\{notDup\}/g) || []).length, 4);
});

test('a page view is sent once per move to a section, not on every show() of the same page', () => {
  const index = read('../../frontend/public/index.html');
  const start = index.indexOf('window.gromTrackPageView = function (page) {');
  const end = index.indexOf('function gromPresencePing()', start);
  const sent = [];
  const ctx = vm.createContext({
    window: {},
    localStorage: { getItem: () => null },
    gromEntrySource: () => null,
    gromVisitorId: () => 'v1',
    fetch: (url, opts) => { sent.push(JSON.parse(opts.body).page); return Promise.resolve(); },
  });
  vm.runInContext(index.slice(start, end), ctx);
  const track = ctx.window.gromTrackPageView;
  track('futures'); track('futures'); track('futures');
  track('dashboard'); track('futures');
  assert.deepEqual(sent, ['futures', 'dashboard', 'futures']);
});

test('the traffic panel says what «Разделы сайта» count and labels views', () => {
  const admin = read('../../frontend/public/grom-admin.js');
  assert.match(admin, /по первому заходу за период/);
  assert.match(admin, /plural\(r\.views, 'просмотр', 'просмотра', 'просмотров'\)/);
});
