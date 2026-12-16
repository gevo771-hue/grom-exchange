/**
 * Swap errors by their real cause (owner 16.12: «И как выяснить почему котировка не прошла?» → «Поправить»).
 * Messages are the ones stored on the site between 4 and 11 Dec, plus the codes the swap now sends.
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { classifyIssue, SWAP_RULES, cleanAggAnswers, scrubAggText } from '../src/activity/classify.js';
import { SWAP_ERROR_LABELS } from '../src/admin/analytics.js';

/* What every swap report carries: a route was quoted (aggregator, quote state). */
const detail = { from: 'DRV', to: 'USDC', amt: 1700, mode: 'onchain', kind: 'failed', stage: 'failed', aggregator: 'Paraswap', quoteReady: true, quoteReason: 'no route' };
const swap = (message, code, extra = {}) => classifyIssue({ product: 'swap', action: 'swap_failed', message, code, detail: { ...detail, ...extra } });

test('a failed swap is filed by its own text, not as «no quote»', () => {
  const cases = [
    ['Swap would revert on-chain — try a smaller amount or another pair', null, 'sim_revert'],
    ['Swap would revert on-chain — try a smaller amount or another pair', 'SIM_REVERT', 'sim_revert'],
    ['La dirección receptora no es tu billetera conectada — actualiza la ruta', null, 'dest_mismatch'],
    ['La dirección de recepción no es tu wallet conectada: actualiza la ruta e inténtalo de nuevo.', null, 'dest_mismatch'],
    ['Адрес получения не совпадает с вашим подключённым кошельком — обновите маршрут и попробуйте снова.', null, 'dest_mismatch'],
    ['any language at all', 'DEST_MISMATCH', 'dest_mismatch'],
    ['Blocked: wallet would send 0.0512 ETH (safety cap 0.02). Reject that Trust prompt if it still shows', 'TX_VALUE_CAP', 'safety_cap'],
    ['Quote refresh failed — will not sign stale calldata', null, 'quote_stale'],
    ['Quote refresh returned empty — will not sign stale calldata', 'QUOTE_STALE', 'quote_stale'],
    ['Quote TTL expired after refresh — will not sign stale calldata', null, 'quote_stale'],
    ['No USDC on this network — switch chain chip to where your tokens are', null, 'token_not_on_chain'],
    ['Swap would revert — your DRV may be on Arbitrum. Switch network and retry', null, 'token_not_on_chain'],
  ];
  for (const [msg, code, cause] of cases) {
    const r = swap(msg, code);
    assert.equal(r.cause, cause, msg);
    assert.ok(SWAP_ERROR_LABELS[cause], `label for ${cause}`);
  }
  assert.equal(swap('Blocked: wallet would send 0.05 ETH (safety cap 0.02)', 'TX_VALUE_CAP').severity, 'error');
  assert.equal(swap('Swap would revert on-chain', 'SIM_REVERT').severity, 'warn');
});

test('the earlier sorting still holds for cancels, Phantom and real quote failures', () => {
  assert.equal(classifyIssue({ product: 'swap', action: 'tx_rejected', message: 'You cancelled the transaction', detail }).cause, 'user_rejected');
  assert.equal(swap('Open GROM inside Phantom to connect').cause, 'sol_wallet_missing');
  assert.equal(swap('user rejected the request', '4001').cause, 'user_rejected');
  assert.equal(classifyIssue({ product: 'swap', action: 'quote_rate_limit', message: 'LiFi oc-quote 429' }).cause, 'rate_limit');
  // Other products keep their own rules.
  assert.notEqual(classifyIssue({ product: 'futures', action: 'order_failed', message: 'would revert on-chain' }).cause, 'sim_revert');
});

test('«no route» reports carry each aggregator’s answer, and the answer never decides the cause', () => {
  const answers = [
    { aggregator: 'LiFi', status: 404, err: 'No available quotes for the requested transfer' },
    { aggregator: 'Paraswap', status: 429, err: 'Too many requests' },
  ];
  const r = classifyIssue({ product: 'swap', action: 'quote_no_route', message: 'LiFi: HTTP 404 No available quotes | Paraswap: HTTP 429 Too many requests', detail: { kind: 'no_route', aggAnswers: answers } });
  assert.equal(r.cause, 'quote_fail');
  assert.match(r.ai_summary, /LiFi: HTTP 404/);
  // A 429 inside the kept answers must not turn a revert into a rate limit.
  const rev = swap('Swap would revert on-chain', 'SIM_REVERT', { aggAnswer: 'Paraswap: HTTP 429', aggAnswers: answers });
  assert.equal(rev.cause, 'sim_revert');
  assert.match(rev.ai_summary, /ответ: Paraswap: HTTP 429/);
  const unknown = swap('something odd', null, { aggAnswers: answers, quoteReason: '' });
  assert.equal(unknown.cause, 'swap_other');
});

test('aggregator answers are kept without wallet addresses, ids or URL queries', () => {
  const evm = '0x' + 'ab'.repeat(20);
  const sol = '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU';
  const t = scrubAggText(`Invalid toAddress ${evm} for ${sol} see https://li.quest/v1/quote?fromAddress=${evm}`);
  assert.doesNotMatch(t, new RegExp(evm.slice(2)));
  assert.doesNotMatch(t, new RegExp(sol));
  assert.match(t, /https:\/\/li\.quest\/v1\/quote(?!\?)/);
  const list = cleanAggAnswers([...Array(9)].map((_, i) => ({ aggregator: 'A' + i, status: '404', err: 'no route '.repeat(60), wallet: evm })));
  assert.equal(list.length, 6);
  assert.deepEqual(Object.keys(list[0]), ['aggregator', 'status', 'err']);
  assert.equal(list[0].status, 404);
  assert.equal(list[0].err.length, 200);
  assert.equal(cleanAggAnswers('nope'), undefined);
});

test('the one-off re-sort of stored records covers every new cause', () => {
  const sql = readFileSync(new URL('../src/db/migrations/046_swap_error_causes.sql', import.meta.url), 'utf8');
  for (const r of SWAP_RULES) {
    assert.ok(sql.includes(`'${r.cause}'`), r.cause);
    assert.ok(sql.includes(r.summary), `${r.cause} summary`);
  }
  assert.match(sql, /product = 'swap' AND status = 'error'/);
  assert.match(sql, /cause_was/);
});

test('the swap page sends codes and aggregator answers the admin can read', () => {
  const js = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
  for (const code of ['DEST_MISMATCH', 'QUOTE_STALE', 'SIM_REVERT', 'TOKEN_NOT_ON_CHAIN', 'TX_VALUE_CAP']) {
    assert.ok(js.includes(`'${code}'`), code);
  }
  assert.match(js, /action: 'quote_no_route'/);
  assert.ok(js.includes("aggAnswers: (!rejected && !timedOut && typeof gwAggAnswers === 'function') ? gwAggAnswers("));
  // The aggregator body is read from a copy in the background, never awaited in the quote path.
  assert.match(js, /res\.clone\(\)\.text\(\)/);
});
