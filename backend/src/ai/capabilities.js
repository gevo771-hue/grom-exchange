/**
 * Capability manifest — live GROM products and every site section.
 * Facts below were checked against the site code (pages + backend routes).
 * Do not invent products (no grid bot, no guaranteed yield).
 */
export const AI_PROMPT_VERSION = 'grom-ai-v2.2026-12-13a';

export const CAPABILITIES = {
  version: AI_PROMPT_VERSION,
  products: {
    swap: {
      id: 'swap',
      label: 'DEX Instant Swap',
      available: true,
      guest: { guide: true, navigate: true, generativeChat: 'limited' },
      auth: { portfolio: true, prepareAction: true },
      rails: ['lifi', 'paraswap', 'kyber', 'cow', 'jupiter'],
      actions: ['navigate', 'swap.buy', 'advise'],
      notes: 'Meta-aggregator. Quote + wallet signature required. No custody autopilot.',
    },
    perps: {
      id: 'perps',
      label: 'Perpetual futures',
      available: true,
      guest: { guide: true, navigate: true, generativeChat: 'limited' },
      auth: { portfolio: true, prepareAction: true },
      rails: ['hyperliquid'],
      actions: ['navigate', 'futures.open', 'futures.close', 'advise'],
      notes: 'HL builder. Leverage magnifies loss; liquidation possible. Form prep ≠ open position.',
    },
    predict: {
      id: 'predict',
      label: 'Prediction markets',
      available: true,
      guest: { guide: true, navigate: true, generativeChat: 'limited' },
      auth: { portfolio: true, prepareAction: true },
      rails: ['polymarket_style_ui'],
      actions: ['navigate', 'predict.bet', 'advise'],
      feeSource: 'window.GROM_FEES.predictTaker / server fee config',
      notes: 'Polygon USDC typical. Probability ≠ guarantee. Need concrete market/outcome to bet.',
    },
    stocks: {
      id: 'stocks',
      label: 'Tokenized stocks (xStocks / RWA)',
      available: true,
      guest: { guide: true, navigate: true, generativeChat: 'limited' },
      auth: { portfolio: true, prepareAction: true },
      rails: ['jupiter_solana', 'evm_meta_agg'],
      actions: ['navigate', 'xstocks.buy', 'xstocks.sell', 'advise'],
      notes: 'Tokenized exposure ≠ identical legal rights to equity. Check issuer terms.',
    },
  },
  /**
   * Every section of the site, with its page id (for the navigate action) and
   * what it really does. Keep in sync with index.html sections #page-<id>.
   */
  sections: {
    dashboard: { page: 'dashboard', name: 'Dashboard', about: 'Home: swap widget, trending tokens, portfolio value, prediction markets, live markets.' },
    swap: { page: 'swap', name: 'Swap', about: 'DEX meta-aggregator swap between tokens and networks; best quote across aggregators, user signs in own wallet. GROM fee shown in the quote. Slippage: the ⚙ button in the swap panel header (default 0.5%, saved in this browser).' },
    trade: { page: 'futures', name: 'Trade (PERPS / SPOT)', about: 'Hyperliquid perpetual futures and Hyperliquid spot (toggle PERPS/SPOT). Deposit USDC from Arbitrum to Hyperliquid, move funds between Perp and Spot, cross or isolated margin. Leverage can liquidate.' },
    markets: { page: 'markets', name: 'Markets', about: 'Live prices and 24h change; filters: Favorites, Gainers, Losers, Crypto, TradFi, HIP-3, Trending, Pre-launch.' },
    predict: { page: 'predict', name: 'Predictions', about: 'Prediction markets (Yes/No outcomes), paid in USDC on Polygon. Probability is not a guarantee.' },
    stocks: { page: 'xstocks', name: 'Stocks', about: 'Tokenized stocks (xStocks) bought and sold with crypto; tokenized exposure is not the same legal rights as the share.' },
    gacha: {
      page: 'packs', name: 'Gacha (card packs)', aliases: ['gacha', 'гача', 'packs', 'паки', 'карты'],
      about: 'Open packs of real graded collectible cards (Pokémon, One Piece, sports, watches and more) from Collector Crypt machines; cards are kept in a vault. Pay the pack price in USDC on Base, Arbitrum or Solana, or USDG on Robinhood Chain; other coins on Ethereum, BNB, Polygon, Optimism, Avalanche or Tron go through a GROM swap to USDC on Base first. On EVM it is one signature and the partner pays gas; on Solana one USDC transfer. The card arrives in the wallet as an NFT: keep it or sell it back within 72 hours for the shown share of its value. "My cards" lists your cards; there is a demo opening. 18+, a game of chance: the card can be worth less than the pack. GROM never holds the funds.',
    },
    earn: { page: 'earn', name: 'Earn', about: 'Over 300 DeFi yield vaults from LI.FI Earn, filter by asset/network, sort by TVL or APY; deposit and withdraw from your own wallet; "My positions" tab. Yield varies; deposits carry protocol and asset risk.' },
    referral: { page: 'referral', name: 'Referrals', about: 'After connecting a wallet you get an invite code and link; a new wallet is linked the first time it signs in through the link. Stats: wallets invited, signups and active in 30 days. Rewards (when the Referral program block says active): 50% of every confirmed GROM fee paid by invited wallets (swaps, stocks, Earn, futures), no time limit; they accrue on the Referrals page and are paid once a month in USDC to the wallet when the balance is $20 or more. Your own wallets do not count; rewards for fake, duplicate or abusive accounts may be withheld.' },
    history: { page: 'history', name: 'History', about: 'On-chain activity for swaps, spot, perpetuals, predictions and stocks; 30-day P&L, filters, CSV export.' },
    portfolio: { page: 'wallet', name: 'Portfolio / Wallet', about: 'Assets across connected networks and total value; swap from wallet. There is no Send/Receive screen: to receive, copy your address from the wallet menu in the header; to send, use your wallet app.' },
    app: {
      page: 'dashboard', name: 'Install app (phone / computer)', aliases: ['app', 'mobile app', 'приложение', 'мобильное приложение', 'android', 'iphone', 'ios'],
      about: 'GROM installs as a web app (PWA) from the browser; the site links to no App Store or Google Play app. "Install app" item in the sidebar and Android / iPhone (and on a computer, "Install on computer") badges on the grom.exchange start page. Android: open grom.exchange in Chrome, tap the ⋮ menu, choose "Install app" or "Add to Home screen". iPhone: open grom.exchange in Safari, tap Share, choose "Add to Home Screen", then "Add". Computer: the start page shows an "Install on computer" badge and the install dialog has a Computer tab. Chrome or Edge: click the install icon at the right end of the address bar (or "Install now" in the dialog when the browser offers it), then "Install"; GROM opens in its own window. Safari on Mac (macOS Sonoma or newer): File → "Add to Dock", then "Add". Firefox cannot install sites as apps; use Chrome, Edge or Safari. The dialog also has a QR code to open GROM on a phone. The installed app is the same site with the same wallet connection.',
    },
    help: { page: 'help', name: 'Help', about: 'Language is switched from the globe menu in the header. Searchable FAQ grouped by topic, and support: email support.grom@gmail.com with the product, public wallet address, network, time (UTC) and transaction hash. The Telegram channel @Grom_DeFi and X @GromExchange are for news; users cannot message the channel. GROM is non-custodial: funds stay in the user wallet.' },
  },
  unavailable: {
    gridBot: false,
    custodialAutopilot: false,
    guaranteedReturns: false,
    robinhoodBook: false,
  },
  guestGenerative: {
    enabled: true,
    note: 'Guest coach allowed with rate limits; address in body is NOT authentication. Portfolio requires JWT.',
  },
};

export function capabilitiesForPrompt() {
  return {
    version: CAPABILITIES.version,
    products: Object.fromEntries(
      Object.entries(CAPABILITIES.products).map(([k, v]) => [k, {
        available: v.available,
        actions: v.actions,
        notes: v.notes,
      }])
    ),
    sections: Object.fromEntries(
      Object.entries(CAPABILITIES.sections).map(([k, v]) => [k, {
        page: v.page,
        name: v.name,
        ...(v.aliases ? { aliases: v.aliases } : {}),
        about: v.about,
      }])
    ),
    unavailable: CAPABILITIES.unavailable,
  };
}

export default CAPABILITIES;
