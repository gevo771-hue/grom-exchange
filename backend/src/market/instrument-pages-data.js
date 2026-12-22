/**
 * Stock, perp and prediction-category pages (owner, 02.12: «расширить SEO на своп, перпс, акции и
 * прогнозы по такому же принципу»): /stocks/nvda, /futures/btc, /predict/crypto and the same under
 * /es, /pt-BR, /tr, /ru, /vi, /id. Pure data — imported by the backend pages and by the build
 * (hub pages link to every page in their language).
 *
 * Kept short on purpose: the domain has 40 indexed pages and ~1 900 «discovered, not indexed», so
 * only instruments with real search demand get a page.
 * Owner, 22.12: xStocks, Hyperliquid and the other venues may be named (facts only, see stock-pages-i18n.js).
 */

/** Sector of each stock page: «More tokenized stocks» lists the same sector first. */
const STOCK_SECTOR = {};
for (const [sec, list] of Object.entries({
  chips: 'NVDA AMD AVGO TSM MU INTC', big: 'AAPL MSFT GOOGL AMZN META ORCL PLTR NFLX TSLA ANT SPCX', crypto: 'COIN MSTR HOOD CRCL STRC BMNR',
  finance: 'JPM V MA BRK.B', consumer: 'WMT COST KO PEP MCD GME', health: 'LLY UNH', etf: 'SPY QQQ TQQQ', metal: 'GLD SLV XOM',
})) for (const s of list.split(' ')) STOCK_SECTOR[s] = sec;

/** Tokenized stocks: slug = lower-case ticker (BRK.B → brk-b). `only`: languages of the page (none = all). */
export const IP_STOCKS = [
  ['AAPL', 'Apple'], ['NVDA', 'NVIDIA'], ['MSFT', 'Microsoft'], ['GOOGL', 'Alphabet (Google)'], ['AMZN', 'Amazon'],
  ['META', 'Meta'], ['TSLA', 'Tesla'], ['AVGO', 'Broadcom'], ['TSM', 'TSMC'], ['AMD', 'AMD'],
  ['PLTR', 'Palantir'], ['MU', 'Micron'], ['INTC', 'Intel'], ['ORCL', 'Oracle'], ['NFLX', 'Netflix'],
  ['COIN', 'Coinbase'], ['MSTR', 'Strategy (MicroStrategy)'], ['HOOD', 'Robinhood'], ['JPM', 'JPMorgan Chase'], ['V', 'Visa'],
  ['MA', 'Mastercard'], ['WMT', 'Walmart'], ['COST', 'Costco'], ['LLY', 'Eli Lilly'], ['KO', 'Coca-Cola'],
  /* 22.12 (TZ-SEO-STOCKS): tokens that trade on-chain and had no page. English only until they get impressions —
     Google has not crawled the pages we already have. */
  ['CRCL', 'Circle', 'en'], ['SPY', 'SPDR S&P 500', 'en', 'etf'], ['STRC', 'Strategy Preferred', 'en'], ['QQQ', 'Invesco QQQ (Nasdaq-100)', 'en', 'etf'],
  ['SPCX', 'SpaceX', 'en'], ['GLD', 'SPDR Gold', 'en', 'etf'], ['ANT', 'Anthropic', 'en'], ['GME', 'GameStop', 'en'],
  ['BRK.B', 'Berkshire Hathaway', 'en'], ['PEP', 'PepsiCo', 'en'], ['TQQQ', 'ProShares UltraPro QQQ', 'en', 'etf'], ['MCD', 'McDonald’s', 'en'],
  ['SLV', 'iShares Silver', 'en', 'etf'], ['BMNR', 'BitMine', 'en'], ['XOM', 'Exxon Mobil', 'en'], ['UNH', 'UnitedHealth', 'en'],
].map(([sym, name, only, type]) => ({
  kind: 'stock', slug: sym.toLowerCase().replace(/\./g, '-'), sym, name, sec: STOCK_SECTOR[sym] || '',
  ...(only ? { only: [only] } : {}), ...(type === 'etf' ? { etf: true } : {}),
}));

/** Perpetual futures: slug = lower-case coin; maxLev is a fallback when live data is unavailable. */
export const IP_PERPS = [
  ['BTC', 'Bitcoin', 40], ['ETH', 'Ethereum', 25], ['SOL', 'Solana', 20], ['XRP', 'XRP', 20], ['DOGE', 'Dogecoin', 10],
  ['BNB', 'BNB', 10], ['SUI', 'Sui', 10], ['LINK', 'Chainlink', 10], ['AVAX', 'Avalanche', 10], ['ADA', 'Cardano', 10],
  ['LTC', 'Litecoin', 10], ['AAVE', 'Aave', 10], ['NEAR', 'NEAR Protocol', 10], ['ENA', 'Ethena', 10], ['TRX', 'TRON', 10],
].map(([coin, name, maxLev]) => ({ kind: 'perp', slug: coin.toLowerCase(), coin, name, maxLev }));

/** Prediction categories: slug in the URL → category of the app's catalog (`cat`). */
export const IP_PREDICT = [
  ['sports', 'sport'], ['crypto', 'crypto'], ['politics', 'politics'], ['esports', 'esports'],
  ['finance', 'finance'], ['economy', 'economy'], ['culture', 'culture'],
].map(([slug, cat]) => ({ kind: 'predict', slug, cat }));

/** Gacha (owner, 02.12): /gacha (hub) and /gacha/<category>. Packs come from the live catalog by code
 * prefix; appCat is the tab of the Gacha page the browser opens. */
export const IP_GACHA = [
  ['pokemon', ['pokemon_', 'e10_'], 'pokemon'], ['one-piece', ['onepiece_'], 'onepiece'],
  ['sports', ['sports_', 'basketball_', 'baseball_', 'football_', 'soccer_'], 'sports'],
  ['basketball', ['basketball_'], 'sports'], ['baseball', ['baseball_'], 'sports'], ['football', ['football_'], 'sports'],
  ['soccer', ['soccer_'], 'sports'], ['lorcana', ['lorcana_'], 'other'], ['dragon-ball', ['dragonball_'], 'other'],
  ['riftbound', ['riftbound_'], 'other'], ['anime', ['anime_'], 'other'],
  /* Watch packs hold watches, not graded cards — no page of their own (the copy speaks of cards). */
].map(([slug, prefixes, appCat]) => ({ kind: 'gacha', slug, prefixes, appCat }));
export const IP_GACHA_HUB = { kind: 'gacha', slug: '', hub: true, prefixes: [''], appCat: 'all' };

/** Is the page published in this language? */
export const ipInLocale = (x, code = 'en') => !x.only || x.only.includes(code);

/** Date the text of a kind last changed (sitemap lastmod); change it only together with the text. */
export const IP_LASTMOD = { stock: '2026-12-22', perp: '2026-12-22', predict: '2026-12-22', gacha: '2026-12-02' };

export const IP_ALL = [...IP_STOCKS, ...IP_PERPS, ...IP_PREDICT, ...IP_GACHA];

/** URL segment per kind, and kind per segment. */
export const IP_SEGMENT = { stock: 'stocks', perp: 'futures', predict: 'predict', gacha: 'gacha' };
export const IP_KIND_BY_SEGMENT = { stocks: 'stock', futures: 'perp', predict: 'predict', gacha: 'gacha' };

export function ipFind(kind, slug) {
  const s = String(slug || '').toLowerCase().replace(/\/$/, '');
  if (kind === 'gacha' && !s) return IP_GACHA_HUB;
  return IP_ALL.find((x) => x.kind === kind && x.slug === s) || null;
}

/** Network keys of the stock list → display names. */
export const IP_NETWORKS = {
  ethereum: 'Ethereum', optimism: 'Optimism', bsc: 'BNB Chain', arbitrum: 'Arbitrum', solana: 'Solana',
  monad: 'Monad', hyperevm: 'HyperEVM', robinhood: 'Robinhood Chain', base: 'Base',
};
