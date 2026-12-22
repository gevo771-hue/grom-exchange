import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

/* «≈ $» under «You pay» (owner 02.12: 94.68 IDOL showed «≈ $3», real value ≈ $2). The swap code is an
 * ES module with no exports, so the block is run on its own with stand-ins for the page. */
const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const start = src.indexOf('const gwDsContractPx = new Map();');
const fnAt = src.indexOf('function gwDsPaintAmtUsd(amt, fromSym) {');
const end = src.indexOf('\n}\n', fnAt) + 3;
const code = src.slice(start, end);
const IDOL = '0x3B4de3c7855C03bB9F50ea252cD2c9FA1125Ab07';

function setup({ chainId = 56, rows = [], prices = {}, symbolPrice = {} } = {}) {
  const el = { textContent: '', dataset: {}, isConnected: true };
  const fetched = [];
  const ctx = {
    document: { getElementById: (id) => (id === 'gwDsAmtUsd' ? el : null) },
    window: { __gwTkHoldingsCache: { rows } },
    gwGetActiveUiChainId: () => chainId,
    gwDsPickedFromContract: () => null,
    GW_LIFI_ZERO: '0x0000000000000000000000000000000000000000',
    GW_META_NATIVE: '0xeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeeee',
    GW_LIFI_ENDPOINT: 'https://li.quest/v1',
    gwLifiEndpoint: () => 'https://li.quest/v1',
    fetch: async (url) => { fetched.push(url); const a = /token=([^&]+)/.exec(url)?.[1]; return { ok: true, json: async () => ({ priceUSD: prices[decodeURIComponent(a || '').toLowerCase()] ?? null }) }; },
    gwDsPriceCache: new Map(),
    gwDsPriceUsd: async (sym) => symbolPrice[sym] || 0,
    gwTkCatalogPrice: () => 0,
    AbortController, setTimeout, clearTimeout,
  };
  vm.runInNewContext(`${code}\nthis.paint = gwDsPaintAmtUsd;`, ctx);
  return { el, fetched, paint: ctx.paint };
}
const tick = () => new Promise((r) => setTimeout(r, 20));

test('long-tail token on a network: priced by its contract, old number cleared at once', async () => {
  const { el, fetched, paint } = setup({ rows: [{ sym: 'IDOL', chainId: 56, address: IDOL }], prices: { [IDOL.toLowerCase()]: '0.0214609566' } });
  el.textContent = '≈ $3';
  el.dataset.k = 'USDT|56||3';
  paint(94.68527686, 'IDOL');
  assert.equal(el.textContent, '', 'the previous token’s value is not kept');
  await tick();
  assert.equal(el.textContent, '≈ $2.03');
  assert.equal(fetched.length, 1);
  assert.match(fetched[0], /\/token\?chain=56&token=0x3B4de3c7855C03bB9F50ea252cD2c9FA1125Ab07$/);
  paint(189.370554, 'IDOL');
  assert.equal(el.textContent, '≈ $4.06', 'cached contract price, no new request');
  assert.equal(fetched.length, 1);
});

test('no price anywhere: the line is empty instead of a stale number', async () => {
  const { el, paint } = setup({ rows: [] });
  el.textContent = '≈ $3';
  el.dataset.k = 'ETH|1||0.001';
  paint(10, 'ZZZ');
  await tick();
  assert.equal(el.textContent, '');
});

test('majors and stablecoins keep working; a ticker clash on another contract uses the contract', async () => {
  const { el, paint } = setup({ chainId: 1, symbolPrice: { ETH: 1680.9 } });
  paint(2, 'ETH');
  await tick();
  assert.equal(el.textContent, '≈ $3,361.8');
  paint(25, 'USDC');
  assert.equal(el.textContent, '≈ $25');
  const fake = '0x1111111111111111111111111111111111111111';
  const s2 = setup({ chainId: 1, rows: [{ sym: 'ETH', chainId: 1, address: fake }], prices: { [fake]: '0.0001' }, symbolPrice: { ETH: 1680.9 } });
  s2.paint(2, 'ETH');
  await tick();
  assert.equal(s2.el.textContent, '≈ $0', 'a token that only shares the ETH ticker is not priced as ETH');
});

test('swap token button: a token unknown by ticker shows the logo of its own wallet row (picture only)', () => {
  const fn = src.slice(src.indexOf('function gwTkSyncButton(which) {'), src.indexOf("try { window.gwTkSyncButton = gwTkSyncButton; } catch (_) {}"));
  assert.match(fn, /let logoSrc = stockSrc \|\| \(typeof gwTkPickedLogo === 'function' \? gwTkPickedLogo\(which, sym\) : ''\) \|\| asset\.logo/, 'stock logo, then the picked contract, then the list');
  assert.match(fn, /window\.__gwTkHoldingsCache\?\.rows/);
  assert.match(fn, /\(!pc \|\| Number\(r\.chainId\) === pc\)/, 'same network only when the network is known');
  assert.match(fn, /String\(p\.sym \|\| ''\)\.toUpperCase\(\) === up \? p : null/, "a previous token's pick is ignored");
  assert.doesNotMatch(fn.slice(fn.indexOf('if (!logoSrc) {'), fn.indexOf('const wantLogo')), /fetch\(|GW_DS_ASSETS\.(push|unshift)|\.address =/, 'no requests, no change to the token list');
});
