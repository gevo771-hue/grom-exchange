import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { adminFunnels, FUNNEL_PRODUCTS, FUNNEL_STEP_KEYS, DROP_LABELS, FIAT_NETS } from '../src/admin/funnels.js';

// Owner 20.12: «давай еще в адмике добавь Воронки по продуктам что бы мы смогли отследить какой спрос есть на фиат».
const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');

function db(picks, seen = []) {
  return async (sql) => {
    seen.push(sql);
    if (/pg_timezone_names/.test(sql)) return { rows: [{ name: 'Europe/Kyiv' }] };
    if (/AT TIME ZONE \$3 END AS lo/.test(sql)) return { rows: [{ lo: null, hi: null }] };
    if (/to_regclass/.test(sql)) return { rows: [{ own: true, net: false }] };
    if (/SELECT product, r, w, COUNT/.test(sql)) return { rows: [{ product: 'fiat', r: 0, w: false, n: 6 }, { product: 'fiat', r: 1, w: true, n: 3 }, { product: 'fiat', r: 2, w: true, n: 2 }, { product: 'fiat', r: 2, w: false, n: 1 }] };
    if (/SELECT product, step, COUNT/.test(sql)) return { rows: [{ product: 'fiat', step: 'wallet', n: 5 }, { product: 'fiat', step: 'alt', n: 1 }, { product: 'fiat', step: 'copy', n: 0 }] };
    if (/evt:fb:/.test(sql)) return { rows: picks };
    return { rows: [] };
  };
}

test('the card purchase is a product of the admin funnels: opened → chose → went to pay', async () => {
  const p = FUNNEL_PRODUCTS.find((x) => x.key === 'fiat');
  assert.ok(p && p.offsite);
  assert.deepEqual(p.steps.map(([k]) => k), ['open', 'amount', 'click']);
  for (const k of ['open', 'copy', 'alt']) assert.ok(FUNNEL_STEP_KEYS.includes(k));
  for (const k of p.extra) assert.ok(DROP_LABELS[k], k);

  const seen = [];
  const d = await adminFunnels(db([
    { net: 'trx', coin: 'USDT', n: 4 }, { net: 'eth', coin: 'USDT', n: 2 }, { net: 'btc', coin: 'BTC', n: 1 },
    { net: 'evil', coin: 'USDT', n: 9 }, { net: 'eth', coin: '<b>', n: 9 },
  ], seen), { tz: 'Europe/Kyiv' });
  const f = d.products.find((x) => x.key === 'fiat');
  assert.deepEqual(f.steps.map((s) => [s.key, s.visitors]), [['open', 12], ['amount', 6], ['click', 3]]);
  assert.equal(f.offsite, true);
  assert.deepEqual(f.picks.map((r) => [r.label, r.visitors]), [['USDT · Tron', 4], ['USDT · Ethereum', 2], ['BTC · Bitcoin', 1]]);
  assert.deepEqual(f.drops.map((x) => [x.key, x.visitors]), [['wallet', 5], ['alt', 1]], 'side steps shown only when someone did them');
  // A product without section pages must not produce an empty «IN ()» in SQL.
  for (const sql of seen) assert.doesNotMatch(sql, /IN \(\s*\)/);
  // Bots and the owner's browsers are left out of the demand list like everywhere else.
  const pickSql = seen.find((s) => /evt:fb:/.test(s));
  assert.match(pickSql, /vis\.bot/);
  assert.deepEqual(Object.keys(FIAT_NETS), ['eth', 'trx', 'sol', 'pol', 'base', 'bsc', 'arb', 'op', 'avax', 'btc']);
});

test('the page sends fiat steps and the network × coin, once per session, nothing else', () => {
  const page = read('../../frontend/public/index.html');
  assert.match(page, /packs: 'gacha', fiat: 'fiat',/);
  const fn = page.slice(page.indexOf('window.gromFiatPick = function'), page.indexOf('function gromFunnelWalletHere'));
  const sent = [];
  const ss = {};
  const ctx = vm.createContext({
    window: {}, location: { hash: '' },
    sessionStorage: { getItem: (k) => ss[k] || null, setItem: (k, v) => { ss[k] = v; } },
    gromSendView: (p) => sent.push(p.page), gromVisitorId: () => 'v1',
  });
  vm.runInContext(fn, ctx);
  ctx.window.gromFiatPick('trx', 'USDT');
  ctx.window.gromFiatPick('trx', 'USDT');
  ctx.window.gromFiatPick('eth', '<script>');
  ctx.window.gromFiatPick('../x', 'USDT');
  assert.deepEqual(sent, ['evt:fb:trx:USDT']);
  assert.ok('evt:fb:avax:USDT'.length <= 64, 'fits the page field');
});

test('the «Купить» tab reports its steps; the admin shows demand instead of deals for it', () => {
  const w = read('../../frontend/public/grom-wallet.js');
  const block = w.slice(w.indexOf('/* GW_BUY_START'), w.indexOf('function gwRenderAdvancedPanel'));
  assert.match(block, /window\.gromFunnel\('fiat', step\)/);
  for (const s of ['open', 'wallet', 'amount', 'copy', 'click', 'alt']) assert.match(block, new RegExp(`gwBuyFunnel\\('${s}'\\)`), s);
  assert.match(block, /window\.gromFiatPick\(net\.k, coin\)/);
  const a = read('../../frontend/public/grom-admin.js');
  assert.match(a, /p\.offsite \? '—' : int\(p\.server\.deals\)/);
  assert.match(a, /'Что хотят купить'/);
  assert.match(a, /GROM не видит, купил ли человек/);
});
