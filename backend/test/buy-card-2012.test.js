import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

// Owner 20.12: «делай пункт 2» (a «Buy with card» button that opens a public buy page, no partner
// registration) and «максиму стран добавь». The swap card gets a 4th tab «Купить».
const root = new URL('../../', import.meta.url);
const src = readFileSync(new URL('frontend/public/grom-wallet.js', root), 'utf8');
const block = src.slice(src.indexOf('/* GW_BUY_START'), src.indexOf('/* GW_BUY_END */'));

function harness({ lang = 'en', evm = '', sol = '', trx = '', btc = '', fromChainId = 1, stored = {} } = {}) {
  const ls = { ...stored };
  const ctx = vm.createContext({
    window: { getGromLang: () => lang, isSecureContext: false },
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v); }, removeItem: (k) => { delete ls[k]; } },
    navigator: { language: lang },
    document: { getElementById: () => ({}), createElement: () => ({}), head: { appendChild() {} } },
    gwUxEsc: (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])),
    gwChainLogo: (cid) => (cid ? 'https://icons.test/' + cid + '.svg' : ''),
    gwReadOnlyAddress: () => evm, gwSolPubkey: () => sol, gwIsSolAddr: (a) => /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(a),
    gwTronSavedAddr: () => trx, gwBtcAddrGet: () => btc, gwBtcAddrValid: (a) => /^(bc1|[13])[a-zA-HJ-NP-Z0-9]{25,62}$/.test(a),
    gwUxOrderContext: () => ({ fromChainId }), gwToast() {},
    encodeURIComponent, URLSearchParams, Promise, setTimeout, String, Number, Object,
  });
  vm.runInContext(block, ctx);
  ctx.ls = ls;
  ctx.get = (name) => vm.runInContext(name, ctx);
  return ctx;
}

test('the buy link preselects coin + network on Changelly and lets it detect the country', () => {
  const h = harness();
  const cases = { 'eth/USDT': 'usdt20', 'eth/USDC': 'usdc', 'eth/ETH': 'eth', 'trx/USDT': 'usdtrx', 'trx/TRX': 'trx',
    'sol/USDT': 'usdtsol', 'sol/USDC': 'usdcsol', 'sol/SOL': 'sol', 'pol/USDT': 'usdtpolygon', 'pol/POL': 'pol',
    'base/USDC': 'usdcbase', 'base/ETH': 'ethbase', 'bsc/USDT': 'usdtbsc', 'bsc/BNB': 'bnbbsc', 'arb/USDC': 'usdcarb',
    'op/USDT': 'usdtop', 'avax/USDT': 'usdtavac', 'btc/BTC': 'btc' };
  for (const [k, ticker] of Object.entries(cases)) {
    const [net, coin] = k.split('/');
    assert.equal(h.gwBuyUrl(net, coin), 'https://changelly.com/buy?to=' + ticker, k);
  }
  // A coin a network does not have falls back to its first coin (no USDT on Base).
  assert.equal(h.gwBuyUrl('base', 'USDT'), 'https://changelly.com/buy?to=usdcbase');
  assert.equal(harness({ lang: 'ru' }).gwBuyUrl('trx', 'USDT'), 'https://changelly.com/ru/buy?to=usdtrx');
  assert.equal(harness({ lang: 'uk' }).gwBuyUrl('eth', 'USDT'), 'https://changelly.com/ru/buy?to=usdt20');
  // No fiat / amount in the link: Changelly picks the local currency itself.
  assert.doesNotMatch(src.slice(src.indexOf('function gwBuyUrl'), src.indexOf('function gwBuyAltUrls')), /from=|amount=/);
});

test('fallback services and the removed TON network', () => {
  const h = harness();
  assert.deepEqual({ ...h.gwBuyAltUrls('USDT') }, { guardarian: 'https://guardarian.com/', swapped: 'https://swapped.com/buy/usdt' });
  assert.equal(h.gwBuyAltUrls('BNB').swapped, 'https://swapped.com/buy');
  const nets = [...h.get('GW_BUY_NETS')].map((n) => n.k);
  assert.deepEqual(nets.slice(0, 4), ['eth', 'trx', 'sol', 'pol'], 'most widely sold networks first');
  assert.ok(!nets.includes('ton'));
});

test('receiving address: only a valid address of the chosen network is shown', () => {
  const evm = '0x8f3A1c9E2b7D4e6F1a2B3c4D5e6F7a8B9c0D1e2F';
  const h = harness({ evm, trx: 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE', sol: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' });
  assert.equal(h.gwBuyAddr('evm'), evm);
  assert.equal(h.gwBuyAddr('trx'), 'TQn9Y2khEsLJW1ChVWFMSMeRDow5KcbLSE');
  assert.equal(h.gwBuyAddr('sol'), '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU');
  assert.equal(h.gwBuyAddr('btc'), '');
  assert.equal(harness({ evm: '7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU' }).gwBuyAddr('evm'), '', 'no Solana address on an EVM network');
});

test('default network follows the swap card, then the saved choice', () => {
  assert.equal(harness({ fromChainId: 728126428 }).gwBuyDefaultNet(), 'trx');
  assert.equal(harness({ fromChainId: 8453 }).gwBuyDefaultNet(), 'base');
  assert.equal(harness({ fromChainId: 59144 }).gwBuyDefaultNet(), 'eth', 'Linea is not sold → Ethereum');
  assert.equal(harness({ fromChainId: 1, stored: { grom_buy_net: 'sol' } }).gwBuyDefaultNet(), 'sol');
});

test('texts exist in every site language, with no empty strings', () => {
  const h = harness();
  const TR = h.get('GW_BUY_TR');
  const keys = Object.keys(TR.en);
  for (const l of ['ru', 'uk', 'en', 'es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id']) {
    assert.ok(TR[l], l);
    for (const k of keys) assert.ok(String(TR[l][k] || '').trim(), l + '.' + k);
    assert.match(TR[l].cta, /\{c\}/, l + '.cta has the coin slot');
  }
  assert.equal(harness({ lang: 'de' }).gwBuyLang(), 'en');
});

test('the panel: external links open in a new tab without referrer; the buy button names the coin', () => {
  const evm = '0x8f3A1c9E2b7D4e6F1a2B3c4D5e6F7a8B9c0D1e2F';
  const h = harness({ lang: 'ru', evm });
  const panel = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
  vm.runInContext('gwBuyCss = function () {};', h);
  h.gwBuyRender(panel);
  const html = panel.innerHTML;
  assert.match(html, /class="gw-buy-cta" id="gwBuyGo" href="https:\/\/changelly\.com\/ru\/buy\?to=usdt20" target="_blank" rel="noopener noreferrer"/);
  assert.match(html, />Купить USDT картой</);
  assert.match(html, /0x8f3A1c9E…9c0D1e2F/);
  assert.equal((html.match(/target="_blank" rel="noopener noreferrer"/g) || []).length, 3, 'Changelly + Guardarian + Swapped');
  assert.match(html, /GROM не видит данные карты/);
});

test('the swap card gets a 4th «Купить» tab that hides the swap form while open', () => {
  assert.match(src, /const mode=\['swap','limit','dca','buy'\]\.includes\(window\.__gwOrderMode\)/);
  assert.match(src, /card\.classList\.toggle\('gw-buy-mode',mode==='buy'\)/);
  assert.match(src, /data-mode="buy"[^>]*>\$\{esc\(gwBuyT\(\)\.tab\)\}<\/button>/);
  assert.match(src, /if\(mode==='buy'\)\{gwBuyRender\(panel\);return;\}/);
  assert.match(src, /get\('tab'\)==='buy'/, '/swap?tab=buy opens the tab');
  assert.match(block, /#gwDsCard\.gw-buy-mode \.gw-ds-form>:not\(#gwOrderModePanel\)\{display:none!important\}/);
  assert.match(block, /#gwSwapModeTabs\.gw-swap-modes\{grid-template-columns:repeat\(4,minmax\(0,1fr\)\)\}/);
});
