import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const src = readFileSync(new URL('../../frontend/public/grom-wallet.js', import.meta.url), 'utf8');
const i18n = readFileSync(new URL('../../frontend/public/grom-i18n-extra.js', import.meta.url), 'utf8');

function loadGuard() {
  const start = src.indexOf('const GW_DS_GAIN_WARN');
  const end = src.indexOf('try { window.gwDsValueGuardPaint');
  assert.ok(start > 0 && end > start, 'value guard present');
  const nodes = {};
  const mk = (id) => ({
    id, textContent: '', className: '', isConnected: true,
    classList: { set: new Set(), add(c) { this.set.add(c); }, remove(c) { this.set.delete(c); }, contains(c) { return this.set.has(c); } },
    setAttribute() {}, remove() { delete nodes[this.id]; },
  });
  nodes.gwDsCta = mk('gwDsCta');
  nodes.gwDsOutUsd = mk('gwDsOutUsd');
  nodes.gwDsCta.parentNode = { insertBefore(el) { nodes[el.id] = el; } };
  const ctx = {
    GW_DS_LOSS_WARN: 0.10, GW_DS_LOSS_RED: 0.30,
    gwUxText: (ru) => ru,
    gwChainLabel: () => 'Tron', gwGetActiveUiChainId: () => 728126428,
    document: {
      getElementById: (id) => nodes[id] || null,
      createElement: () => mk(''),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(src.slice(start, end) + '\nthis.guard = gwDsValueGuardPaint;', ctx);
  return { guard: ctx.guard, nodes };
}

test('TRX → USDC in Tron: received value above what is given is flagged as off-market', () => {
  const { guard, nodes } = loadGuard();
  const r = guard({ inUsd: 4.08, outUsd: 6.93, from: 'TRX', to: 'USDC' });
  assert.equal(r.kind, 'gain');
  assert.equal(r.pct, 70);
  assert.match(nodes.gwDsValueWarn.textContent, /на 70% выше рынка/);
  assert.match(nodes.gwDsValueWarn.textContent, /USDC в сети Tron/);
  assert.ok(nodes.gwDsOutUsd.classList.contains('gw-ds-usd-odd'));
});

test('a normal quote (fees only) shows nothing and clears an old warning', () => {
  const { guard, nodes } = loadGuard();
  guard({ inUsd: 4.08, outUsd: 6.93, from: 'TRX', to: 'USDC' });
  assert.equal(guard({ inUsd: 14.43, outUsd: 14.42, from: 'ETH', to: 'USDC' }), null);
  assert.equal(nodes.gwDsValueWarn, undefined);
  assert.ok(!nodes.gwDsOutUsd.classList.contains('gw-ds-usd-odd'));
});

test('a loss from 10 % on any route (SunSwap, Jupiter) is shown', () => {
  const { guard, nodes } = loadGuard();
  const r = guard({ inUsd: 100, outUsd: 60, from: 'TRX', to: 'JST' });
  assert.equal(r.kind, 'loss');
  assert.match(nodes.gwDsValueWarn.textContent, /Потеря на обмене ≈ 40%/);
  assert.equal(guard({ inUsd: 0.2, outUsd: 0.9, from: 'X', to: 'Y' }), null, 'dust is not judged');
});

test('every route prices both sides; new chains price their own coin; USDT0 is a dollar', () => {
  assert.match(src, /gwDsValueGuardPaint\(\{ inUsd: amt \* \(Number\(inPx\) \|\| 0\), outUsd: outNum \* \(Number\(p\) \|\| 0\)/);
  assert.match(src, /GW_DS_NATIVE_HOME = \{[^}]*HYPE: 999, MON: 143, OKB: 196, XPL: 9745/);
  assert.match(src, /sym === 'DAI' \|\| sym === 'USDT0'\) return 1;/);
});

test('Tron: fee shown without the safety margin; THORChain BSC hint only with a real quote or minimum', () => {
  assert.match(src, /txs: \(approve \? 2 : 1\) \+ 1, margin: 1 \}/);
  assert.doesNotMatch(src, /alts\.push\(gwTx\('swap_tron_alt_bsc', \{/);
  assert.match(i18n, /swap_tron_alt_bsc_out = "\{to\} в другой сети, BSC, через THORChain/);
});
