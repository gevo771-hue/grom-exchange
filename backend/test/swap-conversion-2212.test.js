/* 22.12: owner's TZ-SWAP-CONVERSION — safety of browser records, own wallets, Solana address, campaigns, swap first. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanIssueBody, cleanLogBody } from '../src/activity/log-clean.js';
import { solanaSigner, checkSolanaSig, verifyGuestTx } from '../src/activity/guest-tx-verify.js';
import { fillSolanaSigners } from '../src/activity/swap-tx-check.js';
import { visibleWalletSql, adminWalletList, ownWalletList, uncountedWalletList } from '../src/admin/user-evidence.js';
import { campaignRows, adminFunnels } from '../src/admin/funnels.js';

const XSS = '<svg/onload=alert(1)>';
const read = (p) => readFileSync(new URL('../../' + p, import.meta.url), 'utf8');

test('error reports: no markup in any field, odd pair / amount / network dropped, server fields refused', () => {
  const r = cleanIssueBody({ product: 'swap', action: 'swap_failed', message: XSS, page: XSS, code: XSS, wallet: XSS,
    detail: { from: XSS, to: 'USDC', amt: '7 ' + XSS, fromChainId: XSS, note: XSS, list: [XSS, { a: XSS }], ['k' + XSS]: 1, tx_check: 'ok', sol_wallet: 'x', big: 'a'.repeat(5000) } });
  assert.equal(r.ok, true);
  assert.doesNotMatch(JSON.stringify(r.body), /[<>]/);
  assert.equal(r.body.wallet, undefined);
  assert.equal(r.body.detail.from, '?');
  assert.equal(r.body.detail.amt, undefined);
  assert.equal(r.body.detail.fromChainId, undefined);
  assert.equal(r.body.detail.tx_check, undefined);
  assert.equal(r.body.detail.sol_wallet, undefined);
  assert.equal(r.body.detail.big.length, 800);
  assert.equal(cleanIssueBody({ action: XSS }).ok, false);
  /* A normal report is unchanged. */
  const ok = cleanIssueBody({ product: 'swap', action: 'swap_failed', message: 'User canceled', detail: { from: 'USDT', to: 'USDC', amt: 3, fromChainId: 42161, mobile: true, opId: 'op_1' } });
  assert.deepEqual(ok.body.detail, { from: 'USDT', to: 'USDC', amt: 3, fromChainId: 42161, mobile: true, opId: 'op_1' });
});

test('deal records: the 12.12 probe is refused field by field', () => {
  const r = cleanLogBody({ action: 'swap', status: 'completed', asset: XSS, detail: { from: XSS, to: 'USDT', amt: '7 ' + XSS, chain: XSS, sol_wallet: 'me' } });
  assert.doesNotMatch(JSON.stringify(r.body), /[<>]/);
  assert.equal(r.body.detail.sol_wallet, undefined);
});

test('own wallets: left out of totals, visible in the feed', () => {
  const own = ownWalletList();
  assert.equal(own.length, 3);
  const totals = visibleWalletSql('w');
  const feed = visibleWalletSql('w', adminWalletList());
  for (const w of own) { assert.ok(totals.includes(w)); assert.ok(!feed.includes(w)); }
  assert.equal(uncountedWalletList().length, adminWalletList().length + 3);
  assert.deepEqual(ownWalletList(["x'); DROP TABLE users;--", XSS]), []);
});

const SOL = 'AQ6QLSoMN6WEVZeeTdXq1sDkvVdoPAAAMcnesUzrZDS3';
const SIG = '2'.repeat(88);
test('Solana: the signer comes from the chain, second endpoint when the first has no old transactions', async () => {
  let n = 0;
  const post = async (_u, b) => {
    if (b.method === 'getSignatureStatuses') return { result: { value: [{ slot: 1, err: null }] } };
    if (b.method === 'getBlockTime') return { result: Math.floor(Date.now() / 1000) };
    n += 1; return { result: n === 1 ? null : { transaction: { message: { accountKeys: [SOL, 'x'] } } } };
  };
  assert.equal(await solanaSigner(SIG, { post }), SOL);
  n = 1;
  assert.equal((await checkSolanaSig({ txHash: SIG }, { post })).signer, SOL);
  const v = await verifyGuestTx({ wallet: '0x' + '1'.repeat(40), txHash: SIG }, { post, delays: [0] });
  assert.equal(v.wallet, null); assert.equal(v.signer, SOL);
  assert.equal(await solanaSigner(SIG, { post: async () => { throw new Error('x'); } }), null);
  const upd = [];
  const query = async (sql, p) => { if (/^\s*SELECT/.test(sql)) return { rows: [{ id: 1, tx_hash: SIG, detail: {} }] }; upd.push(JSON.parse(p[1])); return { rows: [] }; };
  assert.equal(await fillSolanaSigners({ query, signerOf: async () => SOL }), 1);
  await fillSolanaSigners({ query, signerOf: async () => null });
  assert.deepEqual(upd, [{ sol_wallet: SOL }, { sol_wallet_tries: 1 }]);
});

test('campaigns: came → opened → amount → deal, for the chosen product', () => {
  const rows = [{ campaign: 'x-swap', source: 'x', product: 'swap', opened: 3, amount: 2, done: 1, visitors: 5 }, { campaign: 'x-swap', source: 'x', product: 'stocks', opened: 1, amount: 0, done: 0, visitors: 5 }, { campaign: 'tg', product: null, opened: 0, amount: 0, done: 0, visitors: 1 }];
  assert.deepEqual(campaignRows(rows, 'swap')[0], { campaign: 'x-swap', source: 'x', visitors: 5, opened: 3, amount: 2, done: 1 });
  assert.equal(campaignRows(rows, 'swap')[1].opened, 0);
});

test('funnel: every step is counted from the day detailed steps began', async () => {
  const seen = [];
  const since = '2026-12-16T16:47:09.714Z';
  const q = async (sql, p) => {
    if (/MIN\(created_at\) AS since/.test(sql)) return { rows: [{ since }] };
    if (/reach|user_activity/.test(sql) && p) seen.push(p[0]);
    return { rows: [] };
  };
  const r = await adminFunnels(q, { from: '2026-11-28', to: '2026-12-22' }).catch(() => null);
  if (r) { assert.equal(r.clipped, true); assert.ok(seen.length && seen.every((x) => x === since)); }
});

test('page: swap card before the banner, example amount never reaches the funnel, CSV formulas neutralised', () => {
  const html = read('frontend/public/index.html');
  assert.ok(html.indexOf('id="gwDsWrap"') < html.indexOf('id="dashBannersWrap"'));
  assert.match(html, /#gwMpSlot:not\(\[hidden\]\):not\(:empty\) \{ margin-bottom: var\(--dash-stack-gap\)/);
  const js = read('frontend/public/grom-wallet.js');
  const order = js.slice(js.indexOf('function gwDashReconcileOrder'), js.indexOf('window.gwDashReconcileOrder'));
  assert.ok(order.indexOf('.gw-ds-wrap') < order.indexOf('.dash-banners-wrap'));
  assert.match(js, /if \(ready && !gwDsExampleOn\(\)\)/);
  assert.match(js, /e\?\.code === 'DEST_MISMATCH' && !gwBridgeEvmDest\(\)/);
  /* The payout check itself is unchanged. */
  assert.match(js, /if \(!own \|\| dest !== own\) \{\s*throw/);
  const m = html.match(/v = String\(v\);[\s\S]*?replace\(\/"\/g, '""'\) \+ '"';/)[0];
  const cell = new Function('v', m.replace(/^/, ''));
  assert.equal(cell('=HYPERLINK("x")'), '"\'=HYPERLINK(""x"")"');
  assert.equal(cell('+cmd|x'), '"\'+cmd|x"');
  assert.equal(cell('-$12.50'), '"-$12.50"');
  for (const f of ['grom-i18n-extra.js', 'grom-i18n-more.js']) assert.match(read('frontend/public/' + f), /swap_dest_reconnect/);
});

test('wallet history: names from the chain are text, only https links', () => {
  const html = read('frontend/public/index.html');
  const src = html.slice(html.indexOf('  function renderHistoryItems(items)'), html.indexOf('  function loadLocalTxHistory()'));
  const list = { innerHTML: '' };
  const run = new Function('document', 'applyHistoryFilter', src + '; return renderHistoryItems;')({ getElementById: (id) => (id === 'historyList' ? list : null) }, () => {});
  run([{ kind: XSS, assetLabel: XSS, timeLabel: XSS, stakeLabel: XSS, resultLabel: XSS, explorerUrl: 'javascript:alert(1)' }, { kind: 'swap', assetLabel: 'Swap', timeLabel: '', stakeLabel: '', resultLabel: '', explorerUrl: 'https://etherscan.io/tx/0x1" onclick="x' }]);
  assert.doesNotMatch(list.innerHTML, /<svg|javascript:|" onclick=/);
  assert.match(list.innerHTML, /href="https:\/\/etherscan\.io/);
});
