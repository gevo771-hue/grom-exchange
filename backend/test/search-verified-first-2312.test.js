import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { cleanIssueBody } from '../src/activity/log-clean.js';

/* 23.12: «IMX» searched on Base showed an unverified look-alike above the real IMX (Ethereum). */
const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const fn = (name) => { const a = src.indexOf(`\nfunction ${name}(`); assert.ok(a > 0, name); return src.slice(a, src.indexOf('\n}\n', a) + 2); };
const vf = new Function(fn('gwTkVerifiedFirst') + 'return gwTkVerifiedFirst;')();
const fake = { sym: 'IMX', chainId: 8453, verified: false };
const real = { sym: 'IMX', chainId: 1, verified: true };
const other = { sym: 'KIMX', chainId: 1, verified: true };

test('only a look-alike here → the verified coin of another network goes first', () => {
  assert.deepEqual(vf('imx', [fake], [other, real]), { top: [real], rest: [other] });
});

test('a verified coin here, or none at all → the order does not change', () => {
  assert.deepEqual(vf('IMX', [fake, { ...real, chainId: 8453 }], [real]), { top: [], rest: [real] });
  assert.deepEqual(vf('IMX', [], [real]), { top: [], rest: [real] });
  assert.deepEqual(vf('IMX', [fake], [{ ...real, verified: false }]).top, []);
});

test('swap reports carry the contract addresses and the server keeps them', () => {
  const f = fn('gromSwapIssueSnapshot');
  assert.match(f, /d\.fromToken = String\(pf\.address\)/);
  assert.match(f, /d\.toToken = String\(pt\.address\)/);
  const r = cleanIssueBody({ action: 'quote_no_route', detail: { from: 'IMX', fromToken: '0x29a4356fed91027bb66130f6970a25619c99f9ac' } });
  assert.equal(r.body.detail.fromToken, '0x29a4356fed91027bb66130f6970a25619c99f9ac');
});
