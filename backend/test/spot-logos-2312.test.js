import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
// 23.12, owner's screenshot: Trade → Spot showed two letters instead of a logo for almost every token.
const read = (p) => readFileSync(new URL('../../frontend/public/' + p, import.meta.url), 'utf8');
const hl = read('grom-hyperliquid.js');
const a = hl.indexOf('  const SPOT_LOGO = {'), b = hl.indexOf('  const SPOT_PIN = {', a);
assert.ok(a > 0 && b > a);
const ctx = vm.createContext({ window: {
  __hlSpotCtx: { BTC: { tokenName: 'UBTC' }, SEDA: { tokenName: 'SEDA' }, USDT0: { tokenName: 'USDT0' }, ANT: { tokenName: 'ANT' }, STABLE: { tokenName: 'STABLE' } },
  __hlSpotMids: { ANT: 0.02, STABLE: 0.0118 }, __hlMids: { ANT: 147, STABLE: 0.0118 },
} });
vm.runInContext(hl.slice(a, b) + ';this.urls = spotLogoUrls; this.same = spotMatchesPerp; this.dark = logoIsDark;', ctx);
test('spot tokens get their own picture, bridged coins the picture of the coin', () => {
  assert.deepEqual([...ctx.urls('SEDA/USDC')], ['https://app.hyperliquid.xyz/coins/SEDA_spot.svg']);
  assert.deepEqual([...ctx.urls('BTC/USDC')], ['https://app.hyperliquid.xyz/coins/BTC.svg']);
  assert.match(ctx.urls('USDT0')[0], /^https:\/\/coin-images\.coingecko\.com\/coins\/images\/\d+\/large\//);
  assert.equal(ctx.urls('XYZ/USDT').length, 0);
});
test('a same-named token does not borrow the logo or the 24h line of a known coin', () => {
  assert.deepEqual([...ctx.urls('ANT/USDC')], ['https://app.hyperliquid.xyz/coins/ANT_spot.svg']);
  assert.equal(ctx.same('ANT'), false);
  assert.equal(ctx.same('STABLE'), true);
});
test('white marks are drawn on the dark badge', () => {
  assert.ok(ctx.dark('https://app.hyperliquid.xyz/coins/STABLE_spot.svg'));
  assert.ok(ctx.dark('https://app.hyperliquid.xyz/coins/S.svg'));
  assert.ok(!ctx.dark('https://app.hyperliquid.xyz/coins/SOL.svg'));
});
