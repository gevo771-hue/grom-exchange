import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { withCountry } from '../src/activity/routes.js';
import { tradeFacts } from '../src/activity/trade-facts.js';

/* Owner 17.12: country of each record (Cloudflare header only, no IP) and bridges labelled «Бридж». */
test('country comes from CF-IPCountry only; a browser-sent country is dropped', () => {
  assert.deepEqual(withCountry({ from: 'ETH' }, { 'cf-ipcountry': 'ua' }), { from: 'ETH', country: 'UA' });
  assert.deepEqual(withCountry({ country: 'US' }, {}), {});
  assert.deepEqual(withCountry({ country: 'US' }, { 'cf-ipcountry': 'XX' }), {});
  assert.deepEqual(withCountry({ country: 'US' }, { 'cf-ipcountry': 'T1' }), {});
  assert.deepEqual(withCountry(undefined, { 'cf-ipcountry': 'DE' }), { country: 'DE' });
});

const H = '0x61821c7b7105a2ce596c2da51e706580f3f70bb9ba596cbc1afa9a544fccd12e';
test('same coin to another chain is a bridge with chain names', () => {
  const t = tradeFacts({ product: 'swap', action: 'swap', tx_hash: H, wallet_address: '0x' + 'e0'.repeat(20),
    detail: { from: 'ETH', to: 'ETH', fromChainId: 1, toChainId: 4663, lifiStatus: 'DONE', bridge: 'across' } });
  assert.equal(t.kind, 'bridge'); assert.equal(t.pair, 'ETH'); assert.equal(t.pair_label, 'Монета');
  assert.equal(t.network, 'Ethereum → Robinhood Chain');
  const swap = tradeFacts({ product: 'swap', action: 'swap', detail: { from: 'ETH', to: 'USDC', fromChainId: 1, toChainId: 4663 } });
  assert.equal(swap.kind, null); assert.equal(swap.pair, 'ETH → USDC');
  const same = tradeFacts({ product: 'swap', action: 'swap', detail: { from: 'ETH', to: 'ETH', fromChainId: 1, toChainId: 1 } });
  assert.equal(same.kind, null);
  assert.equal(tradeFacts({ product: 'swap', detail: { from: 'USDC', to: 'USDC', fromChainId: 999, toChainId: 5042 } }).network, 'HyperEVM → Arc');
});

const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const extract = (name) => { const a = html.indexOf('function ' + name + '('); assert.ok(a >= 0, name); return html.slice(a, html.indexOf('\n}', a) + 2); };
const ctx = vm.createContext({ boffShortAddr: (x) => x, boffFmtTime: (x) => x });
vm.runInContext(['boffMonitorEsc', 'boffTradeHtml', 'boffEventDetailsHtml', 'boffActionRu', 'boffDetailText', 'boffFeedTitle', 'boffFeedRowHtml'].map(extract).join('\n'), ctx);

test('feed card: «Бридж», country, rounded GROM fee', () => {
  const trade = { kind: 'bridge', verified: true, pair_label: 'Монета', pair: 'ETH', network: 'Ethereum → Robinhood Chain',
    commission: { status: 'confirmed', amount_usd: '0.022177777777777775' }, execution_label: 'ok', fields: [] };
  const out = ctx.boffFeedRowHtml({ product: 'swap', product_label: 'Своп', action: 'swap', wallet: 'w', status: 'done', country: 'UA', trade, detail: {} });
  assert.match(out, /boff-chip">Бридж</); assert.match(out, /boff-event-title">Бридж</);
  assert.match(out, /Страна: UA/); assert.match(out, /\$0\.0222</); assert.doesNotMatch(out, /0\.02217/);
  const old = ctx.boffFeedRowHtml({ product: 'swap', action: 'swap', wallet: 'w', trade: { ...trade, kind: null }, detail: {} });
  assert.doesNotMatch(old, /Страна:/); assert.match(old, /boff-event-title">Своп</);
  assert.equal(ctx.boffFeedTitle({ product: 'swap', action: 'swap', trade: { kind: 'bridge', verified: false, tx: { hash: H } } }), 'Бридж не подтверждён сетью');
  assert.match(ctx.boffTradeHtml({ commission: { status: 'confirmed', amount_usd: '12.3456' }, fields: [] }), /\$12\.35</);
  assert.match(ctx.boffTradeHtml({ commission: { status: 'confirmed', amount_usd: '0.00001234' }, fields: [] }), /\$0\.000012</);
  assert.doesNotMatch(ctx.boffFeedRowHtml({ product: 'swap', action: 'swap', country: '<b>', detail: {} }), /<b>/);
});
