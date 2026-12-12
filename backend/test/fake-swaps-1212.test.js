/**
 * Owner 12.12: «что это за своп» — a signed-in test wallet with no transactions sent «completed» swaps
 * (ETH→USDT 1000000, a $100 swap with a hash that exists on no chain, an <svg onload> token name, an "x'" action).
 * The admin showed them as successful swaps. These tests keep:
 *   - odd actions / statuses / hashes refused, odd token names and amounts dropped and marked;
 *   - a swap counted only once the server confirmed its transaction (LI.FI DONE, guest check or tx_check ok);
 *   - the on-chain check's verdicts;
 *   - the admin feed naming unconfirmed records for what they are.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import createActivityRouter from '../src/activity/routes.js';
import { cleanLogBody, cleanSymbol, cleanTradeDetail } from '../src/activity/log-clean.js';
import { checkSwapRow, checkSwapTxs, NOT_FOUND_AFTER } from '../src/activity/swap-tx-check.js';
import { tradeFacts } from '../src/activity/trade-facts.js';
import { adminAnalytics } from '../src/admin/analytics.js';

const W = '0x82fc5c224d4e0a2d72547e162903e88473caf874';
const H = '0xa41f506fd005ad801c7195940c8a15c6d68d44c919bf0628078eb7cb61b501fe';
const XSS = '<svg/onload=alert(1)>';

test('token names: real symbols pass, markup and quotes do not', () => {
  for (const s of ['ETH', 'USDC.e', 'USD₮0', '$WIF', '1INCH', 'PURR', 'AAPLx']) assert.deepEqual(cleanSymbol(s), { ok: true, value: s });
  for (const s of [XSS, "x'", 'a'.repeat(40)]) assert.equal(cleanSymbol(s).ok, false);
});

test('trade detail: bad symbols become ?, absurd amounts and server-only keys are dropped and listed', () => {
  const { detail: d } = cleanTradeDetail({ from: XSS, to: 'USDT', amt: '7', usd: 100, lifiStatus: 'DONE', tx_check: 'ok', guest_verified: 'x', fromChainId: 1 });
  assert.equal(d.from, '?');
  assert.equal(d.to, 'USDT');
  assert.equal(d.usd, 100);
  assert.equal(d.fromChainId, 1);
  for (const k of ['lifiStatus', 'tx_check', 'guest_verified']) assert.equal(k in d, false, k);
  assert.ok(d.cleaned.includes('from') && d.cleaned.includes('lifiStatus'));
  const { detail: big } = cleanTradeDetail({ from: 'ETH', to: 'USDT', amt: '1e400', usd: 1e12, fromChainId: -3 });
  assert.equal('amt' in big, false);
  assert.equal('usd' in big, false);
  assert.equal('fromChainId' in big, false);
  const { detail: hl } = cleanTradeDetail({ coin: '@107', chain: 'hyperliquid', size: '0.5', px: '20' });
  assert.equal(hl.coin, '@107');
  assert.equal(hl.chain, 'hyperliquid');
  assert.equal(hl.cleaned, undefined);
});

test('record body: a bad action, status or hash is refused', () => {
  const ok = { product: 'swap', action: 'swap', status: 'completed', tx_hash: H, detail: { from: 'ETH', to: 'USDT' } };
  assert.equal(cleanLogBody(ok).ok, true);
  assert.deepEqual(cleanLogBody({ ...ok, action: "x'" }), { ok: false, error: 'action' });
  assert.deepEqual(cleanLogBody({ ...ok, status: '<b>' }), { ok: false, error: 'status' });
  assert.deepEqual(cleanLogBody({ ...ok, tx_hash: 'not-a-hash' }), { ok: false, error: 'tx_hash' });
  assert.equal(cleanLogBody({ ...ok, tx_hash: 'hl:123456' }).ok, true);
});

test('/log refuses a bad action or hash before any sign-in check', async (t) => {
  const app = express();
  app.use(express.json());
  app.use(createActivityRouter({ requireAuth: (_q, _s, next) => next() }));
  app.use((err, _q, res, _n) => res.status(err.name === 'ZodError' ? 400 : 500).json({ error: err.name }));
  const server = await new Promise((r) => { const s = app.listen(0, '127.0.0.1', () => r(s)); });
  t.after(() => new Promise((r) => server.close(r)));
  const post = async (body) => (await fetch('http://127.0.0.1:' + server.address().port + '/log', {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })).status;
  assert.equal(await post({ product: 'swap', action: "x'", detail: {} }), 400);
  assert.equal(await post({ product: 'swap', action: 'swap', tx_hash: 'fake', detail: {} }), 400);
  assert.equal(await post({ product: 'swap', action: 'swap', detail: { from: 'ETH', to: 'USDT' } }), 401);
});

test('on-chain check: verdicts for found, other sender, missing and odd hashes', async () => {
  const row = (detail = {}, extra = {}) => ({ wallet_address: W, tx_hash: H, detail, ...extra });
  const ok = await checkSwapRow(row(), { checkEvm: async () => ({ verdict: 'ok', chainId: 1 }) });
  assert.equal(ok.tx_check, 'ok');
  assert.equal(ok.tx_check_chain, 1);
  const other = await checkSwapRow(row(), { checkEvm: async () => ({ verdict: 'reject', reason: 'sender_mismatch' }) });
  assert.equal(other.tx_check, 'sender_mismatch');
  const missing = async () => ({ verdict: 'retry', reason: 'not_found' });
  const first = await checkSwapRow(row(), { checkEvm: missing });
  assert.equal(first.tx_check, undefined);
  assert.equal(first.tx_check_tries, 1);
  const last = await checkSwapRow(row({ tx_check_tries: NOT_FOUND_AFTER - 1 }), { checkEvm: missing });
  assert.equal(last.tx_check, 'not_found');
  const thrown = await checkSwapRow(row(), { checkEvm: async () => { throw new Error('rpc'); } });
  assert.equal(thrown.tx_check, undefined);
  assert.equal((await checkSwapRow(row({}, { tx_hash: 'hl:1' }))).tx_check, 'unsupported');
  assert.equal((await checkSwapRow(row({}, { wallet_address: null }), { checkEvm: missing })).tx_check, 'no_wallet');
});

test('on-chain check pass: writes the verdict into the row detail only', async () => {
  const calls = [];
  const query = async (sql, params) => {
    calls.push({ sql, params });
    return sql.startsWith('SELECT') ? { rows: [{ id: 7, wallet_address: W, tx_hash: H, detail: {} }] } : { rows: [] };
  };
  const out = await checkSwapTxs({ query, check: async () => ({ tx_check: 'not_found', tx_check_tries: 5 }) });
  assert.deepEqual(out, { checked: 1, ok: 0, fake: 1, waiting: 0, errors: 0 });
  assert.match(calls[1].sql, /^UPDATE user_activity SET detail = COALESCE\(detail, '\{\}'::jsonb\) \|\| \$2::jsonb WHERE id = \$1$/);
  assert.equal(JSON.parse(calls[1].params[1]).tx_check, 'not_found');
  assert.deepEqual(await checkSwapTxs({ query: async () => { throw new Error('db'); } }), { checked: 0, ok: 0, fake: 0, waiting: 0, errors: 1 });
});

test('trade facts: unconfirmed swaps say so; confirmed ones are marked verified', () => {
  const base = { product: 'swap', action: 'swap', wallet_address: W, detail: { from: 'ETH', to: 'USDT', amt: '1000000', fromChainId: 1 } };
  const quote = tradeFacts(base);
  assert.equal(quote.verified, false);
  assert.match(quote.execution_label, /транзакции нет/);
  const fake = tradeFacts({ ...base, tx_hash: H, detail: { ...base.detail, tx_check: 'not_found' } });
  assert.equal(fake.verified, false);
  assert.match(fake.execution_label, /нет в сети/);
  assert.equal(tradeFacts({ ...base, tx_hash: H, detail: { ...base.detail, tx_check: 'ok' } }).verified, true);
  assert.equal(tradeFacts({ ...base, tx_hash: H, detail: { ...base.detail, lifiStatus: 'DONE' } }).verified, true);
});

test('admin feed: an unconfirmed swap is titled as a quote request, payload stays text', () => {
  const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
  const extract = (name) => { const at = html.indexOf('function ' + name + '('); assert.ok(at >= 0, name); return html.slice(at, html.indexOf('\n}', at) + 2); };
  const ctx = vm.createContext({ boffShortAddr: (x) => x, boffFmtTime: (x) => x });
  vm.runInContext(['boffMonitorEsc', 'boffTradeHtml', 'boffEventDetailsHtml', 'boffActionRu', 'boffDetailText', 'boffFeedTitle', 'boffFeedRowHtml'].map(extract).join('\n'), ctx);
  const trade = tradeFacts({ product: 'swap', action: 'swap', wallet_address: W, detail: { from: XSS, to: 'USDT' } });
  const out = ctx.boffFeedRowHtml({ product: 'swap', action: 'swap', wallet: W, status: 'completed', trade, detail: { from: XSS } });
  assert.match(out, /Запрос котировки \(без транзакции\)/);
  assert.equal(out.includes('<svg'), false);
  assert.equal(ctx.boffFeedTitle({ product: 'swap', action: 'swap', trade: { verified: false, tx: { hash: H } } }), 'Своп не подтверждён сетью');
});

const pgUrl = process.env.DATABASE_URL || process.env.GROM_DB_URL;
test('admin numbers on a real database: only confirmed swaps are successful swaps', { skip: !pgUrl && !process.env.GROM_REQUIRE_PG }, async (t) => {
  const { query } = await import('../src/db/pool.js');
  const day = '2026-12-12';
  const rows = [
    // real: LI.FI DONE
    { action: 'swap', status: 'completed', tx: '0x' + '1'.repeat(64), d: { from: 'ETH', to: 'USDC', usd: 25, lifiStatus: 'DONE', sentUsd: 25 } },
    // real: server check found it
    { action: 'swap', status: 'completed', tx: '0x' + '2'.repeat(64), d: { from: 'ETH', to: 'USDC', usd: 10, tx_check: 'ok' } },
    // fake: no hash
    { action: 'swap', status: 'completed', tx: null, d: { from: 'ETH', to: 'USDT', amt: '1000000', usd: 5000 } },
    // fake: hash not on chain
    { action: 'swap', status: 'completed', tx: '0x' + '3'.repeat(64), d: { from: '?', to: 'USDT', usd: 100, tx_check: 'not_found' } },
    // still checking
    { action: 'swap', status: 'completed', tx: '0x' + '4'.repeat(64), d: { from: 'ETH', to: 'USDT', usd: 1 } },
  ];
  const wallet = '0x5a1e0c3b9d7f2e4a6c8b0d1f3e5a7c9b2d4f6e81';
  await query(`DELETE FROM user_activity WHERE wallet_address = $1`, [wallet]);
  t.after(() => query(`DELETE FROM user_activity WHERE wallet_address = $1`, [wallet]));
  for (const r of rows) {
    await query(
      `INSERT INTO user_activity (wallet_address, product, action, status, tx_hash, detail, created_at)
       VALUES ($1, 'swap', $2, $3, $4, $5::jsonb, $6::timestamptz)`,
      [wallet, r.action, r.status, r.tx, JSON.stringify(r.d), day + 'T12:00:00Z']
    );
  }
  const a = await adminAnalytics(query, { from: day, to: day, tz: 'UTC', now: Date.parse(day + 'T20:00:00Z') });
  // 2 confirmed; no hash + hash not on chain = 2 «без транзакции»; 1 still being checked; volume only $25 + $10
  assert.equal(a.overview.swaps, 2);
  assert.equal(a.overview.swapUnverified, 2);
  assert.equal(a.overview.swapUsd, 35);
});

test('one IP: at most a few new wallets and invite links a day', async () => {
  const { takeIpSlot, clientIp } = await import('../src/wallet/ip-gate.js');
  const store = new Map();
  const now = Date.UTC(2026, 11, 12);
  for (let i = 0; i < 3; i++) assert.equal(takeIpSlot('invite', '1.2.3.4', { max: 3, now, store }), true);
  assert.equal(takeIpSlot('invite', '1.2.3.4', { max: 3, now, store }), false);
  assert.equal(takeIpSlot('invite', '5.6.7.8', { max: 3, now, store }), true);
  assert.equal(takeIpSlot('invite', '1.2.3.4', { max: 3, now: now + 25 * 3600e3, store }), true);
  assert.equal(clientIp({ headers: { 'cf-connecting-ip': '9.9.9.9' }, ip: '10.0.0.1' }), '9.9.9.9');
  assert.equal(clientIp({ headers: {}, ip: '10.0.0.1' }), '10.0.0.1');
});
