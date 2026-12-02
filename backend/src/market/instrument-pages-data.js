/**
 * Stock, perp and prediction-category pages (owner, 02.12: «расширить SEO на своп, перпс, акции и
 * прогнозы по такому же принципу»): /stocks/nvda, /futures/btc, /predict/crypto and the same under
 * /es, /pt-BR, /tr, /ru, /vi, /id. Pure data — imported by the backend pages and by the build
 * (hub pages link to every page in their language).
 *
 * Kept short on purpose: the domain has 40 indexed pages and ~1 900 «discovered, not indexed», so
 * only instruments with real search demand get a page.
 * Brand policy: no Hyperliquid / Polymarket / Kalshi / Backed / xStocks names anywhere here.
 */

/** Tokenized stocks: slug = lower-case ticker. */
export const IP_STOCKS = [
  ['AAPL', 'Apple'], ['NVDA', 'NVIDIA'], ['MSFT', 'Microsoft'], ['GOOGL', 'Alphabet (Google)'], ['AMZN', 'Amazon'],
  ['META', 'Meta'], ['TSLA', 'Tesla'], ['AVGO', 'Broadcom'], ['TSM', 'TSMC'], ['AMD', 'AMD'],
  ['PLTR', 'Palantir'], ['MU', 'Micron'], ['INTC', 'Intel'], ['ORCL', 'Oracle'], ['NFLX', 'Netflix'],
  ['COIN', 'Coinbase'], ['MSTR', 'Strategy (MicroStrategy)'], ['HOOD', 'Robinhood'], ['JPM', 'JPMorgan Chase'], ['V', 'Visa'],
  ['MA', 'Mastercard'], ['WMT', 'Walmart'], ['COST', 'Costco'], ['LLY', 'Eli Lilly'], ['KO', 'Coca-Cola'],
].map(([sym, name]) => ({ kind: 'stock', slug: sym.toLowerCase(), sym, name }));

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
