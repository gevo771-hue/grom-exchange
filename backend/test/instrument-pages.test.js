import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  IP_ALL, IP_STOCKS, IP_PERPS, IP_PREDICT, IP_GACHA, IP_GACHA_HUB, ipFind, instrumentPath, createInstrumentData, instrumentPageMeta,
  instrumentArticleHtml, renderInstrumentPage, instrumentSitemapXml, marketLead, fmtPct, pmLang, instrumentPageData,
} from '../src/market/instrument-pages.js';
import { INSTRUMENT_COPY } from '../src/market/instrument-pages-i18n.js';
import { instrumentHubLinksHtml } from '../src/market/instrument-pages-links.js';
import { TOKEN_LOCALES } from '../src/market/token-pages-i18n.js';
import { pickSitemapTokens, PINNED_TOKENS } from '../src/market/token-pages.js';

const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8');
const nginxGacha = () => read('../../frontend/nginx.conf');
/* Owner, 22.12: the venues and xStocks may be named; a partnership may not be claimed. */
const BANNED = /official|partner|kalshi|\bbacked\b/i;
const TEMPLATE = `<!doctype html><html><head><title>__GROM_TOKEN_TITLE__</title><meta name="description" content="__GROM_TOKEN_DESC__"><link rel="canonical" href="https://grom.exchange/token/__GROM_TOKEN_ID__"><!--GROM_TOKEN_HREFLANG--><!--GROM_TOKEN_JSONLD--></head><body><main><section id="gromSeoRouteCopy"></section><!--GROM_TOKEN_ARTICLE--></main></body></html>`;

const DATA = {
  stocks: { at: Date.parse('2026-12-02T12:30:00Z'), map: { NVDA: { s: 'NVDA', p: 154.13, c: -1.234, nets: ['ethereum', 'solana', 'bsc', 'base'] } } },
  perps: { at: Date.parse('2026-12-02T12:30:00Z'), map: { BTC: { price: 59856, funding: 0.0000125, vol: 3.7188e9, oi: 2.1187e9, maxLev: 40 } } },
  gacha: { hours: 72, networks: [{ name: 'Base', token: 'USDC', ready: true }, { name: 'Robinhood Chain', token: 'USDG', ready: true }], packs: [
    { code: 'pokemon_50', name: 'Elite Pokémon Gacha Pack', price: 50, buyback: 85 },
    { code: 'pokemon_25', name: 'Starter Pokémon Gacha Pack', price: 25, buyback: 85 },
    { code: 'soccer_100', name: 'Soccer 100 Pack', price: 100, buyback: 85 },
  ] },
  predict: { total: 254, markets: [
    { q: 'What price will Bitcoin hit in 2026?', rows: [{ n: '↓ 55,000', p: 51 }, { n: '↑ 80,000', p: 33 }] },
    { q: 'Will ETH ETF see inflows this week?', rows: [{ n: 'Yes', p: 62 }, { n: 'No', p: 38 }] },
  ] },
};

test('page list: 41 stocks, 15 perps, 7 prediction and 11 Gacha categories, unique slugs', () => {
  assert.equal(IP_STOCKS.length, 41);
  assert.equal(IP_STOCKS.filter((x) => !x.only).length, 25);
  assert.equal(ipFind('stock', 'brk-b').sym, 'BRK.B');
  assert.equal(IP_PERPS.length, 15);
  assert.equal(IP_PREDICT.length, 7);
  assert.equal(IP_GACHA.length, 11);
  for (const kind of ['stock', 'perp', 'predict', 'gacha']) {
    const slugs = IP_ALL.filter((x) => x.kind === kind).map((x) => x.slug);
    assert.equal(new Set(slugs).size, slugs.length);
    for (const s of slugs) assert.match(s, /^[a-z0-9][a-z0-9-]{0,79}$/);
  }
  assert.equal(ipFind('stock', 'NVDA/').sym, 'NVDA');
  assert.equal(ipFind('perp', 'btc').coin, 'BTC');
  assert.equal(ipFind('predict', 'sports').cat, 'sport');
  assert.equal(ipFind('stock', 'btc'), null);
  assert.equal(instrumentPath(ipFind('stock', 'nvda'), 'pt-BR'), '/pt-BR/stocks/nvda');
  assert.equal(instrumentPath(ipFind('perp', 'eth'), 'en'), '/futures/eth');
  assert.equal(ipFind('gacha', ''), IP_GACHA_HUB);
  assert.equal(instrumentPath(IP_GACHA_HUB, 'ru'), '/ru/gacha');
  assert.equal(instrumentPath(ipFind('gacha', 'one-piece'), 'en'), '/gacha/one-piece');
});

test('copy exists in all 7 languages and claims no partnership', () => {
  const sample = { stock: ipFind('stock', 'nvda'), perp: ipFind('perp', 'btc'), predict: ipFind('predict', 'crypto'), gacha: ipFind('gacha', 'pokemon'), hub: IP_GACHA_HUB };
  for (const l of TOKEN_LOCALES) {
    assert.ok(INSTRUMENT_COPY[l.code], l.code);
    for (const x of Object.values(sample)) {
      const html = instrumentArticleHtml(x, { locale: l.code, data: DATA });
      const meta = instrumentPageMeta(x, l.code, DATA);
      assert.doesNotMatch(html + meta.title + meta.description, BANNED, `${l.code} ${x.kind}`);
      assert.doesNotMatch(html, /undefined|NaN|\[object/, `${l.code} ${x.kind}`);
      assert.ok(meta.title.length <= 95, `${l.code} ${x.kind} title ${meta.title.length}`);
      assert.ok(meta.description.length <= 220, `${l.code} ${x.kind} desc ${meta.description.length}`);
    }
    assert.doesNotMatch(instrumentHubLinksHtml('stock', l.code) + instrumentHubLinksHtml('perp', l.code) + instrumentHubLinksHtml('predict', l.code) + instrumentHubLinksHtml('gacha', l.code), BANNED);
  }
});

test('stock page: reference price, networks, risks; never a quote', () => {
  const html = instrumentArticleHtml(ipFind('stock', 'nvda'), { locale: 'en', data: DATA });
  assert.match(html, /<h1>NVIDIA \(NVDA\) tokenized stock<\/h1>/);
  assert.match(html, /Reference price: \$154\.13 \(−1\.23% over 24 hours\), 12:30 UTC\. The exact amount is shown in the quote before you sign\./);
  assert.match(html, /Ethereum, Solana, BNB Chain and Base/);
  assert.match(html, /not the share/);
  assert.match(html, /including the United States/);
  const none = instrumentArticleHtml(ipFind('stock', 'nvda'), { locale: 'ru', data: {} });
  assert.match(none, /Текущая цена NVDA загружается в приложении/);
});

test('perp page: live market line with leverage from the feed', () => {
  const x = ipFind('perp', 'btc');
  const html = instrumentArticleHtml(x, { locale: 'en', data: DATA });
  assert.match(html, /Mark price: \$59,856\. 24h volume: \$3\.72B\. Open interest: \$2\.12B\. Funding: \+0\.0013% per hour \(12:30 UTC\)\./);
  assert.match(instrumentPageMeta(x, 'en', DATA).title, /up to 40×/);
  assert.match(instrumentArticleHtml(x, { locale: 'es', data: {} }), /El precio, el funding y el interés abierto en vivo se cargan en la app\./);
  assert.match(html, /can be liquidated/);
});

test('prediction category page: popular markets with the leading outcome', () => {
  const x = ipFind('predict', 'crypto');
  const html = instrumentArticleHtml(x, { locale: 'en', data: DATA });
  assert.match(html, /What price will Bitcoin hit in 2026\? — ↓ 55,000: 51%/);
  assert.match(html, /Will ETH ETF see inflows this week\? — YES 62%/);
  assert.match(instrumentPageMeta(x, 'en', DATA).description, /\(254 open\)/);
  assert.equal(marketLead({ rows: [{ n: 'Да', p: 70 }, { n: 'Нет', p: 30 }] }, 'ru'), 'ДА 70%');
  assert.equal(marketLead({ rows: [] }, 'en'), '');
  assert.equal(pmLang('pt-BR'), 'pt');
  assert.equal(pmLang('vi'), 'en');
});

test('gacha: category page lists its packs; hub links every category', () => {
  const html = instrumentArticleHtml(ipFind('gacha', 'pokemon'), { locale: 'en', data: DATA });
  assert.match(html, /<h1>Pokémon gacha packs<\/h1>/);
  assert.match(html, /<li>Starter Pokémon Gacha Pack — \$25, 1 graded card, buyback 85%<\/li>\s*<li>Elite Pokémon Gacha Pack — \$50/);
  assert.doesNotMatch(html, /Soccer 100 Pack/);
  assert.match(html, /stablecoin on Base \(USDC\) and Robinhood Chain \(USDG\)/);
  assert.match(html, /sell it back within 72 hours for up to 85% of its value/);
  assert.match(html, /href="\/gacha">Gacha<\/a>/);
  assert.match(instrumentPageMeta(ipFind('gacha', 'pokemon'), 'en', DATA).description, /from \$25/);
  const hub = instrumentArticleHtml(IP_GACHA_HUB, { locale: 'ru', data: DATA });
  assert.match(hub, /<h1>Gacha: паки с настоящими коллекционными картами<\/h1>/);
  assert.match(hub, /href="\/ru\/gacha\/soccer">Футбольные карточки<\/a>/);
  assert.match(instrumentPageMeta(IP_GACHA_HUB, 'en', DATA).description, /3 packs from \$25/);
  const none = instrumentArticleHtml(ipFind('gacha', 'lorcana'), { locale: 'es', data: {} });
  assert.match(none, /Los sobres y precios actuales se cargan en la app\./);
  assert.match(none, /Base \(USDC\), Arbitrum \(USDC\), Robinhood Chain \(USDG\) y Solana \(USDC\)/);
});

test('full page: own title, canonical, hreflang and JSON-LD on the token template', () => {
  const x = ipFind('stock', 'tsla');
  const page = renderInstrumentPage(TEMPLATE.replace('grom.exchange/token/', 'grom.exchange/tr/token/'), x, { locale: 'tr', data: {} });
  assert.match(page, /<link rel="canonical" href="https:\/\/grom\.exchange\/tr\/stocks\/tsla">/);
  assert.match(page, /hreflang="x-default" href="https:\/\/grom\.exchange\/stocks\/tsla"/);
  assert.match(page, /hreflang="pt-BR" href="https:\/\/grom\.exchange\/pt-BR\/stocks\/tsla"/);
  assert.match(page, /"@type":"FAQPage"/);
  assert.match(page, /"@type":"BreadcrumbList"/);
  assert.doesNotMatch(page, /__GROM_TOKEN_|<!--GROM_TOKEN_/);
});

test('sitemap: every page in every language; coin sitemap keeps the strongest 60', () => {
  const xml = instrumentSitemapXml({ lastmod: '2026-12-02' });
  assert.equal((xml.match(/<loc>/g) || []).length, (IP_ALL.length + 1) * TOKEN_LOCALES.length - 16 * (TOKEN_LOCALES.length - 1));
  assert.match(xml, /<loc>https:\/\/grom\.exchange\/stocks\/brk-b<\/loc>/);
  assert.doesNotMatch(xml, /\/ru\/stocks\/spy/);
  assert.match(instrumentSitemapXml(), /<loc>https:\/\/grom\.exchange\/gacha<\/loc>\s*<lastmod>2026-12-02</); // moves only with the text
  assert.match(xml, /<loc>https:\/\/grom\.exchange\/vi\/gacha<\/loc>/);
  assert.match(xml, /<loc>https:\/\/grom\.exchange\/id\/predict\/sports<\/loc>/);
  const list = [...Array(200)].map((_, i) => ({ id: `coin-${i}`, rank: 200 - i }));
  list.push({ id: 'pepe', rank: 999 }, { id: 'bonk', rank: null });
  const picked = pickSitemapTokens(list);
  assert.equal(picked.length, 60);
  assert.deepEqual(picked.slice(0, 2).map((e) => e.id), PINNED_TOKENS.filter((id) => id === 'pepe' || id === 'bonk'));
  assert.equal(picked[2].id, 'coin-199'); // rank 1 next
});

test('live data: cached, a failing source only removes numbers', async () => {
  let calls = 0;
  const svc = createInstrumentData({
    get: async (url) => { calls++; if (/stocks/.test(url)) return { items: [{ s: 'NVDA', p: 150, nets: ['base'] }] }; throw new Error('down'); },
    post: async () => { throw new Error('down'); },
    base: 'http://x',
  });
  const a = await svc.stocks();
  const b = await svc.stocks();
  assert.equal(a.map.NVDA.p, 150);
  assert.equal(a, b);
  assert.equal(calls, 1);
  assert.equal(await svc.perps(), null);
  assert.deepEqual(await instrumentPageData(ipFind('perp', 'btc'), 'en', svc), { perps: null });
  assert.equal(fmtPct(0, 'en-US'), '0.00%');
});

test('wiring: server routes, nginx crawler routing, sitemap in robots, hubs, app paths', () => {
  const server = read('../src/server.js');
  assert.match(server, /for \(const segment of \['stocks', 'futures', 'predict', 'gacha'\]\)/);
  assert.match(server, /app\.get\('\/gacha', instrumentPage\('gacha'\)\)/);
  assert.match(nginxGacha(), /gacha\(\?:\/\[a-z0-9\]\[a-z0-9-\]\{0,79\}\)\?\/\?\$" \{\s*error_page 418 = @crawler_token;/);
  assert.match(read('../../frontend/public/grom-packs.js'), /sessionStorage\.getItem\('gp_cat'\)/);
  assert.match(read('../../scripts/seo-route-content.mjs'), /landing: 'gacha'/);
  assert.match(server, /app\.get\('\/sitemap-instruments\.xml'/);
  assert.match(server, /tokenSitemapXml\(pickSitemapTokens\(list\)\)/);
  const nginx = read('../../frontend/nginx.conf');
  assert.match(nginx, /\(\?:stocks\|futures\|predict\)\/\[a-z0-9\]\[a-z0-9-\]\{0,79\}\/\?\$" \{\s*error_page 418 = @crawler_token;/);
  assert.match(nginx, /location = \/sitemap-instruments\.xml/);
  assert.match(read('../../frontend/public/robots.txt'), /Sitemap: https:\/\/grom\.exchange\/sitemap-instruments\.xml/);
  assert.match(read('../../scripts/seo-route-content.mjs'), /const HUB_KIND = \{ futures: 'perp', predict: 'predict', xstocks: 'stock', landing: 'gacha' \}/);
  const index = read('../../frontend/public/index.html');
  assert.match(index, /\(stocks\|futures\|predict\)\\\/\(\[a-z0-9\]\[a-z0-9-\]\{0,79\}\)/);
  assert.match(index, /pCat: gromInitialPredictCat\(\)/);
  assert.match(index, /if \(page !== 'predict'\) routeParams\.delete\('cat'\);/);
});

/* ───── 22.12: TZ-SEO-STOCKS ───── */
const DETAIL = { ref: { solMultiplier: 1 }, variants: [
  { k: 'on', s: 'NVDAon', net: 'ethereum', a: '0x2D1F7226Bd1F780AF6B9A49DCC0aE00E8Df4bDEE' },
  { k: 'x', s: 'NVDAx', net: 'ethereum', a: '0xc845b2894dbddd03858fd2d643b4ef725fe0849d' },
  { k: 'x', s: 'NVDAx', net: 'monad', a: '0xc845b2894dBddd03858fd2D643B4eF725fE0849d' },
  { k: 'x', s: 'NVDAx', net: 'solana', a: 'Xsc9qvGR1efVDFGLrVsmkzv3qi45LTBjeUKSPmx9qEh' },
] };
const LIVE = { stocks: { at: Date.parse('2026-12-22T21:00:00Z'), map: { NVDA: { p: 135.76, f: 134.93, c: -4.6, tv: 1.9e6, ev: 26e9, nets: ['ethereum', 'solana'] } } }, stock: DETAIL, stockPerps: { NVDA: 10 } };

test('stock page names the token, its issuer and contracts', () => {
  const x = ipFind('stock', 'nvda');
  assert.equal(instrumentPageMeta(x, 'en', LIVE).title, 'Buy NVDAx — NVIDIA tokenized stock (xStocks) with crypto | GROM');
  assert.equal(instrumentPageMeta(x, 'en', {}).title, instrumentPageMeta(x, 'en', LIVE).title); // the same without live data
  const html = instrumentArticleHtml(x, { locale: 'en', data: LIVE });
  assert.match(html, /<strong>NVDAx<\/strong> — xStocks: Ethereum, Monad <code>0xc845b2894dbddd03858fd2d643b4ef725fe0849d<\/code>; Solana <code>Xsc9/);
  assert.match(html, /<strong>NVDAon<\/strong> — Ondo Tokenized/);
  assert.match(html, /Reference price: \$134\.93/);
  assert.match(html, /NVDAx on-chain: \$135\.76 \(\+0\.62% against the exchange price\)/);
  assert.match(html, /On-chain trading volume over 24 hours: \$1\.9M/);
  assert.match(html, /GROM is not the issuer/);
  assert.match(html, /up to 10× leverage/);
  for (const l of TOKEN_LOCALES) {
    const h = instrumentArticleHtml(x, { locale: l.code, data: LIVE });
    assert.match(h, /NVDAx[\s\S]*xStocks[\s\S]*Hyperliquid/, l.code);
    assert.doesNotMatch(h, BANNED, l.code);
  }
});

test('a token that stands for several shares is explained, not shown as a premium', () => {
  const data = { ...LIVE, stocks: { at: 0, map: { NFLX: { p: 632.68, f: 63.2, nets: ['solana'] } } }, stock: { ref: { solMultiplier: 10 }, variants: [] } };
  const html = instrumentArticleHtml(ipFind('stock', 'nflx'), { locale: 'en', data });
  assert.match(html, /one NFLXx currently stands for about 10 NFLX shares/);
  assert.doesNotMatch(html, /against the exchange price/);
});

test('English-only pages: no other hreflang, not linked from other languages', () => {
  const x = ipFind('stock', 'spy');
  const page = renderInstrumentPage(TEMPLATE, x, { locale: 'en', data: {} });
  assert.match(page, /hreflang="en"/);
  assert.match(page, /hreflang="x-default"/);
  assert.doesNotMatch(page, /hreflang="ru"/);
  assert.match(page, /tokenized ETF/);
  assert.match(instrumentHubLinksHtml('stock', 'en'), /\/stocks\/spy"/);
  assert.doesNotMatch(instrumentHubLinksHtml('stock', 'ru'), /\/stocks\/spy"/);
  assert.match(instrumentArticleHtml(ipFind('stock', 'tqqq'), { locale: 'en', data: {} }), /leveraged ETF/);
});

test('the list of stock pages in the app is the same as on the server', () => {
  const js = read('../../frontend/public/grom-stocks.js');
  const list = (name) => js.match(new RegExp(`var ${name} = '([^']+)'`))[1].trim().split(' ').sort();
  assert.deepEqual(list('PAGE_ALL'), IP_STOCKS.filter((x) => !x.only).map((x) => x.sym).sort());
  assert.deepEqual(list('PAGE_EN'), IP_STOCKS.filter((x) => x.only).map((x) => x.sym).sort());
});
