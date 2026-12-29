/* GROM · Perps discover (mockup, 16.12). A market showcase in front of the trade desk.
 * Reads the live Hyperliquid data the trade module already loads (window.__hlMarkets,
 * __hlMids, __hlCtx) and the earnings markets from /api/market/predict. Opening a
 * market hands over to the existing desk via setFuturesPair(); the desk is untouched. */
(function () {
  'use strict';
  if (window.gromPerpsDiscover) return;

  var TX = {
    ru: {
      eyebrow: 'PERPS · 24/7', title: 'Perps',
      sub: 'Акции, крипта, индексы и сырьё круглосуточно, с плечом до {lev}×. Каждая сделка подписывается в вашем кошельке.',
      kMarkets: 'рынков', kVol: 'объём за 24ч', kLev: 'макс. плечо',
      what: 'Что такое фьючерсы?', search: 'Найти рынок…',
      overview: 'Обзор', all: 'Все', fav: 'Избранное', stock: 'Акции и ETF', crypto: 'Крипта', index: 'Индексы', commodity: 'Сырьё', fx: 'Валюты', preipo: 'Pre-IPO', perShare: 'за акцию', perBn: 'оценка, $ млрд',
      featured: 'Подборка', gainers: 'Лидеры роста', losers: 'Лидеры падения', viewAll: 'Все',
      earnings: 'Ближайшие отчёты', earnHint: 'Торгуйте акцию фьючерсом или сделайте прогноз на отчёт',
      beat: 'Выше прогноза', forecast: 'Прогноз',
      active: 'Самые торгуемые', loading: 'Загружаем рынки…', empty: 'Ничего не нашлось', more: 'Показать ещё',
      colMarket: 'Рынок', colPrice: 'Цена', colChg: '24ч', colVol: 'Объём 24ч', colLev: 'Плечо', trade: 'Торговать',
      back: 'Все рынки', toTrade: 'К торговле', long: 'Long', short: 'Short', levHint: 'Максимальное плечо на этом рынке',
      hintTitle: 'Первый раз здесь? Три шага:', hint1: 'Выберите рынок', hint2: 'Long, если ждёте роста, Short, если падения', hint3: 'Подтвердите сделку в своём кошельке', hintOk: 'Понятно', how: 'Как торговать', howMore: 'Подробнее о фьючерсах', perps247: 'Фьючерсы 24/7', inDay: 'за 24ч', upTo: 'плечо до', mkts: 'рынков', maxLev: 'макс. плечо',
      live: 'Цены в реальном времени',
      whatTitle: 'Что такое фьючерсы',
      whatP1: 'Бессрочный фьючерс (перп) — это контракт на цену актива без даты окончания. Вы открываете Long, если ждёте роста, или Short, если ждёте падения, и можете взять плечо.',
      whatP2: 'На GROM фьючерсы работают через Hyperliquid. Деньги остаются на вашем счёте, GROM их не хранит: каждый ордер подписывается в вашем кошельке. Регистрация и KYC не нужны.',
      faq: 'Частые вопросы',
      q1: 'Чем Long отличается от Short?', a1: 'Long зарабатывает, когда цена растёт, Short — когда падает. Убыток в обоих случаях ограничен залогом позиции.',
      q2: 'Что такое плечо?', a2: 'Плечо умножает размер позиции на ваш залог. При плече 10× залог $10 даёт позицию $100, но и цена ликвидации становится ближе. Максимальное плечо зависит от рынка и указано на карточке.',
      q3: 'Что такое ликвидация?', a3: 'Если цена уходит против позиции и залога не хватает, позиция закрывается автоматически. Цена ликвидации видна в форме до сделки.',
      q4: 'Что такое ставка финансирования?', a4: 'Раз в час Long и Short платят друг другу небольшую сумму, чтобы цена контракта держалась рядом с ценой актива. Ставка видна на экране рынка.',
      q5: 'Можно ли торговать акциями ночью и в выходные?', a5: 'Да, фьючерсы на акции и индексы торгуются 24/7. Когда биржа закрыта, цена может двигаться сильнее обычного.',
      q6: 'Сколько стоит сделка?', a6: 'Комиссия Hyperliquid и комиссия GROM. Точная сумма показана в форме перед подтверждением в кошельке.'
    },
    en: {
      eyebrow: 'PERPS · 24/7', title: 'Perps',
      sub: 'Trade stocks, crypto, indices and commodities around the clock, with up to {lev}× leverage. Every trade is signed in your own wallet.',
      kMarkets: 'markets', kVol: '24h volume', kLev: 'max leverage',
      what: 'What are perps?', search: 'Find a market…',
      overview: 'Overview', all: 'All', fav: 'Watchlist', stock: 'Stocks & ETFs', crypto: 'Crypto', index: 'Indices', commodity: 'Commodities', fx: 'FX', preipo: 'Pre-IPO', perShare: 'per share', perBn: 'valuation, $B',
      featured: 'Featured', gainers: 'Top gainers', losers: 'Top losers', viewAll: 'View all',
      earnings: 'Upcoming earnings', earnHint: 'Trade the stock as a perp, or forecast the report',
      beat: 'Beats', forecast: 'Forecast',
      active: 'Most traded', loading: 'Loading markets…', empty: 'Nothing found', more: 'Show more',
      colMarket: 'Market', colPrice: 'Price', colChg: '24h', colVol: '24h volume', colLev: 'Leverage', trade: 'Trade',
      back: 'All markets', toTrade: 'Trade', long: 'Long', short: 'Short', levHint: 'Maximum leverage on this market',
      hintTitle: 'New here? Three steps:', hint1: 'Pick a market', hint2: 'Long if you expect a rise, Short if you expect a fall', hint3: 'Confirm the trade in your wallet', hintOk: 'Got it', how: 'How it works', howMore: 'More about perps', perps247: 'Perps 24/7', inDay: '24h volume', upTo: 'leverage up to', mkts: 'markets', maxLev: 'max leverage',
      live: 'Live prices',
      whatTitle: 'What are perps',
      whatP1: 'A perpetual future (perp) is a contract on an asset’s price with no expiry date. Go Long if you expect the price to rise, or Short if you expect it to fall, with optional leverage.',
      whatP2: 'On GROM, perps run on Hyperliquid. Your funds stay in your own account and GROM never holds them: every order is signed in your wallet. No sign-up, no KYC.',
      faq: 'FAQ',
      q1: 'Long vs Short?', a1: 'A Long profits when the price rises, a Short when it falls. In both cases the loss is limited to the position’s margin.',
      q2: 'What is leverage?', a2: 'Leverage multiplies your position size. At 10×, $10 of margin opens a $100 position, and the liquidation price moves closer. Each market’s maximum is on its card.',
      q3: 'What is liquidation?', a3: 'If the price moves against you and the margin runs out, the position closes automatically. You see the liquidation price before you trade.',
      q4: 'What is the funding rate?', a4: 'Every hour Longs and Shorts pay each other a small amount that keeps the contract close to the asset’s price. The rate is shown on the market screen.',
      q5: 'Can I trade stocks at night and on weekends?', a5: 'Yes, stock and index perps trade 24/7. While the exchange is closed, prices can move more than usual.',
      q6: 'What does a trade cost?', a6: 'The Hyperliquid fee plus the GROM fee. The exact amount is shown before you confirm in your wallet.'
    }
  };
  function lang() { try { var l = localStorage.getItem('grom_lang') || ''; return l.split('-')[0]; } catch (_) { return 'en'; } }
  function t(k) { var d = TX[lang()] || TX.en; return d[k] != null ? d[k] : TX.en[k]; }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* HIP-3 bases by kind. Everything else on a HIP-3 dex is a stock or an ETF. */
  var COMMODITY = { GOLD: 1, SILVER: 1, PLATINUM: 1, PALLADIUM: 1, COPPER: 1, ALUMINIUM: 1, CL: 1, BRENTOIL: 1, WTI: 1, HO: 1, NATGAS: 1 };
  var INDEX = { XYZ100: 1, SP500: 1, JP225: 1, KR200: 1, NIFTY: 1, OTHERS: 1, TOTAL2: 1, BTCD: 1, BVIV: 1, '2Y': 1, '10Y': 1, '30Y': 1 };
  var FX = { EUR: 1, JPY: 1, GBP: 1 };
  var PREIPO = { ANT: 1, ANTH: 1, OAI: 1, OPENAI: 1, ANDURIL: 1, STRIPE: 1, RAMP: 1, KALSHI: 1, POLY: 1, KRAKEN: 1, SHEIN: 1, KRAK: 1, KLSH: 1, REVOLUT: 1, COGNITION: 1, PERP: 1, SSI: 1, THINK: 1, CRUSOE: 1 };
  var NAMES = { XYZ100: 'Nasdaq 100', SP500: 'S&P 500', JP225: 'Nikkei 225', KR200: 'KOSPI 200', NIFTY: 'Nifty 50', GOLD: 'Gold', SILVER: 'Silver', CL: 'WTI Oil', BRENTOIL: 'Brent Oil', NATGAS: 'Natural Gas', COPPER: 'Copper', PLATINUM: 'Platinum', PALLADIUM: 'Palladium', HO: 'Heating Oil', EUR: 'Euro', JPY: 'Japanese Yen', GBP: 'British Pound', ANT: 'Anthropic', ANTH: 'Anthropic', OAI: 'OpenAI', BTCD: 'BTC dominance', OTHERS: 'Altcoins index', TOTAL2: 'Crypto ex-BTC', '2Y': 'US 2Y yield', '10Y': 'US 10Y yield', '30Y': 'US 30Y yield', SKHX: 'SK hynix', SMSN: 'Samsung',
    MU: 'Micron', AMD: 'AMD', GOOGL: 'Alphabet', META: 'Meta', AMZN: 'Amazon', TSLA: 'Tesla', AAPL: 'Apple', MSTR: 'Strategy', ORCL: 'Oracle', IREN: 'IREN', NBIS: 'Nebius', CRCL: 'Circle', CRWV: 'CoreWeave', INTC: 'Intel', MRVL: 'Marvell', MSFT: 'Microsoft', RKLB: 'Rocket Lab', TSM: 'TSMC', NET: 'Cloudflare', COIN: 'Coinbase', AVGO: 'Broadcom', ARM: 'Arm', BE: 'Bloom Energy', HIMS: 'Hims & Hers', PLTR: 'Palantir', HOOD: 'Robinhood', WDC: 'Western Digital', NFLX: 'Netflix', MRNA: 'Moderna', DELL: 'Dell', PANW: 'Palo Alto Networks', LLY: 'Eli Lilly', TTWO: 'Take-Two', CRWD: 'CrowdStrike', COST: 'Costco', BABA: 'Alibaba', GME: 'GameStop', BMNR: 'BitMine', QCOM: 'Qualcomm', NOK: 'Nokia', ASML: 'ASML', DKNG: 'DraftKings', RIVN: 'Rivian', NOW: 'ServiceNow', IBM: 'IBM', EBAY: 'eBay', AMAT: 'Applied Materials', BX: 'Blackstone', RDDT: 'Reddit', APP: 'AppLovin', WULF: 'TeraWulf', GLW: 'Corning', CRDO: 'Credo', ACN: 'Accenture', LRCX: 'Lam Research', ZM: 'Zoom', CIFR: 'Cipher Mining', COHR: 'Coherent', SMCI: 'Supermicro', IONQ: 'IonQ', RBLX: 'Roblox', CVX: 'Chevron', SOFI: 'SoFi', STX: 'Seagate', MELI: 'MercadoLibre', VST: 'Vistra', TER: 'Teradyne', SNOW: 'Snowflake', CIEN: 'Ciena', SNDK: 'SanDisk', GEV: 'GE Vernova', KIOXIA: 'Kioxia', SOFTBANK: 'SoftBank', XIAOMI: 'Xiaomi', HYUNDAI: 'Hyundai', RELIANCE: 'Reliance', UNITREE: 'Unitree Robotics', MINIMAX: 'MiniMax', ZHIPU: 'Zhipu AI',
    SOXL: 'Semis 3× Bull ETF', SOXS: 'Semis 3× Bear ETF', TQQQ: 'Nasdaq 3× ETF', SMH: 'Semiconductor ETF', TLT: '20Y Treasury ETF', GDX: 'Gold Miners ETF', EWY: 'South Korea ETF', EWJ: 'Japan ETF', EWZ: 'Brazil ETF', EWT: 'Taiwan ETF', XLE: 'Energy ETF', KRE: 'Regional Banks ETF', XBI: 'Biotech ETF',
    /* 18.12 with their logos: names instead of a repeated ticker. */
    REVOLUT: 'Revolut', COGNITION: 'Cognition', PERP: 'Perplexity', SSI: 'Safe Superintelligence', THINK: 'Thinking Machines', CRUSOE: 'Crusoe', KRAK: 'Kraken', KLSH: 'Kalshi',
    STRIPE: 'Stripe', RAMP: 'Ramp', KALSHI: 'Kalshi', POLY: 'Polymarket', KRAKEN: 'Kraken', OPENAI: 'OpenAI', ANDURIL: 'Anduril', ADVANTEST: 'Advantest', AMEC: 'AMEC', IBIDEN: 'Ibiden',
    TCNT: 'Tencent', TENCENT: 'Tencent', PURRDAT: 'Hyperliquid Strategies', BIRD: 'Allbirds', SHEIN: 'Shein', BVIV: 'Bitcoin volatility index',
    PRL: 'Perle', DRV: 'Derive', TREAD: 'Tread.fi', VAR: 'Variational', HYPE2: 'HYPE²', PEOPLE: 'ConstitutionDAO', IGV: 'Software ETF', NVDL: 'NVIDIA 2× ETF', MAGS: 'Magnificent 7 ETF', URNM: 'Uranium Miners ETF' };
  /* Pre-IPO contracts quote in different units: a price per share, or $1 of price per $1B of company value.
     The note under the name says which, with the company value the price implies. */
  var PREIPO_UNIT = { 'XYZ:ANT': 'share', 'PARA:ANTH': 'share', 'IO:ANTH': 'bn', 'IO:OAI': 'bn' };
  var ANT_SHARES = 13086672593;
  function preIpoNote(coin, px) {
    var u = PREIPO_UNIT[String(coin || '').toUpperCase()];
    px = Number(px);
    if (!u || !(px > 0)) return '';
    var v = u === 'share' ? px * ANT_SHARES : px * 1e9;
    var val = v >= 1e12 ? '$' + (v / 1e12).toFixed(2) + 'T' : '$' + Math.round(v / 1e9) + 'B';
    return t(u === 'share' ? 'perShare' : 'perBn') + ' · ≈' + val;
  }
  function noteOf(r) { return r.kind === 'preipo' ? preIpoNote(r.coin, r.px) : ''; }
  function subOf(r) {
    var n = noteOf(r);
    return esc(r.name) + (n ? '<span class="gpd-note"> · ' + esc(n) + '</span>' : '');
  }
  var KINDS = ['stock', 'crypto', 'index', 'commodity', 'fx', 'preipo'];

  var STEP = 60;
  var state = { view: 'overview', q: '', limit: STEP, root: null, timer: 0, spark: Object.create(null), earn: null, earnAt: 0, mode: 'discover', how: false, head: (function () { try { return localStorage.getItem('grom_perps_head') === 'a' ? 'a' : 'b'; } catch (_) { return 'b'; } })() };

  function favs() { try { return JSON.parse(localStorage.getItem('grom_perps_fav') || '[]'); } catch (_) { return []; } }
  function toggleFav(base) {
    var f = favs(), i = f.indexOf(base);
    if (i >= 0) f.splice(i, 1); else f.push(base);
    try { localStorage.setItem('grom_perps_fav', JSON.stringify(f)); } catch (_) {}
  }

  function kindOf(m, base) {
    if (!m.hip3) return 'crypto';
    if (PREIPO[base]) return 'preipo';
    if (COMMODITY[base]) return 'commodity';
    if (INDEX[base]) return 'index';
    if (FX[base]) return 'fx';
    return 'stock';
  }
  function nameOf(base, kind) {
    if (NAMES[base]) return NAMES[base];
    var xs = (window.GROM_XSTOCKS || []).filter(function (x) { return x && x.sym === base; })[0];
    if (xs && xs.name && kind !== 'crypto') return xs.name;
    try {
      var it = window.gromGetInstrument && window.gromGetInstrument(base);
      if (it && it.name && (kind !== 'crypto' || it.type === 'crypto')) return it.name;
    } catch (_) {}
    return base;
  }

  /* One row per base asset: the most traded listing wins (e.g. NVDA on two dexes). */
  function markets() {
    var src = window.__hlMarkets || [];
    if (window.gromHL && typeof window.gromHL.filterListedMarkets === 'function') src = window.gromHL.filterListedMarkets(src, { mode: 'perp' });
    var mids = window.__hlMids || {}, ctx = window.__hlCtx || {};
    var byBase = Object.create(null);
    src.forEach(function (m) {
      if (!m || m.spot) return;
      var coin = String(m.coin || '').toUpperCase();
      var base = coin.indexOf(':') >= 0 ? coin.split(':').pop() : coin;
      var px = Number(mids[coin] || (ctx[coin] && ctx[coin].markPx) || 0);
      if (!(px > 0)) return;
      var c = ctx[coin] || {};
      var prev = Number(c.prevDayPx || 0);
      var chg = prev > 0 ? (px / prev - 1) * 100 : (Number.isFinite(Number(m.chg24)) ? Number(m.chg24) : null);
      var row = { sym: m.sym, coin: coin, base: base, kind: kindOf(m, base), px: px, chg: chg, vol: Number(c.dayNtlVlm || m.dayNtlVlm || 0), lev: Number(m.maxLeverage || c.maxLeverage || 1), pre: !!m.prelaunch, m: m };
      row.name = nameOf(base, row.kind);
      var old = byBase[base];
      if (!old || row.vol > old.vol) byBase[base] = row;
    });
    return Object.keys(byBase).map(function (k) { return byBase[k]; }).sort(function (a, b) { return b.vol - a.vol; });
  }

  function fmtPx(v) {
    if (typeof window.futuresListPriceFmt === 'function') return '$' + window.futuresListPriceFmt(v);
    var a = Math.abs(v); return '$' + Number(v).toLocaleString('en-US', { maximumFractionDigits: a >= 20 ? 2 : a >= 1 ? 4 : 6 });
  }
  function fmtChg(v) { if (v == null || !Number.isFinite(v)) return '<span class="gpd-mu">—</span>'; return '<span class="' + (v >= 0 ? 'gpd-up' : 'gpd-dn') + '">' + (v >= 0 ? '+' : '') + v.toFixed(2) + '%</span>'; }
  function fmtUsd(v) {
    v = Number(v) || 0;
    if (v >= 1e9) return '$' + (v / 1e9).toFixed(2) + 'B';
    if (v >= 1e6) return '$' + (v / 1e6).toFixed(1) + 'M';
    if (v >= 1e3) return '$' + (v / 1e3).toFixed(0) + 'K';
    return '$' + v.toFixed(0);
  }
  /* Market logos: Hyperliquid's own icon set (covers crypto, stocks, indices, commodities),
     then the same ticker on the main xyz dex, then the plain ticker, then (k-tokens) the ticker
     without the k, then (HIP-3 stocks/ETFs) our stock logo route, then a gradient monogram.
     17.12: which picture works is found once in the background and remembered (localStorage),
     every picture is preloaded, so lists and the contract search draw real logos at once instead
     of letters first, and a market with no logo makes no requests at all. */
  var HL_ICO = 'https://app.hyperliquid.xyz/coins/';
  var STOCK_ICO = '/api/market/stocks/logo/';
  /* 18.12: Asian listings the ticker-image service knows under the exchange ticker (Tencent,
     Xiaomi had no picture anywhere); index.html's GROM_TF_ALIAS adds SK Hynix, Samsung… */
  var FMP_ICO = 'https://financialmodelingprep.com/image-stock/';
  var TF_ALIAS_X = { TCNT: '0700.HK', XIAOMI: '1810.HK', PURRDAT: 'PURR', KRE: 'KRE', BIRD: 'BIRD',
    TENCENT: '0700.HK', ADVANTEST: '6857.T', IBIDEN: '4062.T', AMEC: '688012.SS' };
  /* Markets whose own picture lives elsewhere (18.12): crypto tokens listed on HIP-3 dexes take
     their CoinGecko logo, HYPE² the HYPE icon. Tried before anything else. */
  var CG_IMG = 'https://coin-images.coingecko.com/coins/images/';
  var MK_ICO = '/assets/markets/', MK_PAD = MK_ICO + 'c/p-';
  var EXTRA_ICO = {
    'IO:PRL': CG_IMG + '102172470/large/Symbol_-_Mango_%281%29.png?1773500485',
    'PARA:DRV': CG_IMG + '52889/large/Token_Logo.png?1734601695',
    'PARA:TREAD': CG_IMG + '102174405/large/TREAD_token_mark_500x500_black.png?1788233589',
    'PARA:VAR': CG_IMG + '102174412/large/Logo_Black.png?1786377569',
    'PARA:HYPE2': HL_ICO + 'HYPE.svg',
    /* 26.12: private companies have no picture on the exchange. These are the pictures of their own verified X accounts
       (@stripe, @tryramp, @krakenfx, @Polymarket, @OpenAI, @Kalshi, @anduriltech, @SHEIN_Official), kept as our files.
       The tokens called KRAKEN and RAMP on CoinGecko are other projects. */
    'XYZ:STRIPE': MK_ICO + 'stripe.jpg',
    'XYZ:RAMP': MK_ICO + 'ramp.jpg',
    'XYZ:KRAKEN': MK_ICO + 'kraken.jpg',
    'XYZ:POLY': MK_ICO + 'polymarket.jpg',
    'XYZ:OPENAI': MK_ICO + 'openai.jpg',
    'XYZ:KALSHI': MK_ICO + 'kalshi.jpg',
    'IO:KRAK': MK_ICO + 'kraken.jpg',
    'IO:KLSH': MK_ICO + 'kalshi.jpg',
    'XYZ:ANDURIL': MK_ICO + 'anduril.jpg',
    'IO:ANDURIL': MK_ICO + 'anduril.jpg',
    'XYZ:SHEIN': MK_ICO + 'shein.jpg',
    /* 29.12, the same way: @Revolut, @cognition, @perplexity_ai, @ssi, @thinkymachines, @CrusoeAI. */
    'XYZ:REVOLUT': MK_ICO + 'revolut.webp',
    'XYZ:COGNITION': MK_ICO + 'cognition.webp',
    'XYZ:PERP': MK_ICO + 'perplexity.webp',
    'XYZ:SSI': MK_ICO + 'ssi.webp',
    'XYZ:THINK': MK_ICO + 'thinkingmachines.webp',
    'XYZ:CRUSOE': MK_ICO + 'crusoe.webp'
  };
  /* White marks on a transparent background: invisible on the white badge, they get the dark one. */
  var MK_DARK = { IO: 1, S: 1, SAGA: 1, SOPH: 1, STABLE: 1 };
  /* Vector badges for markets with no picture anywhere, drawn at once (no lookups):
     Treasury yields, the Bitcoin volatility index, ConstitutionDAO. */
  var X_ICON = (function () {
    function t(txt, a, b, fg) { return { t: txt, bg: 'linear-gradient(135deg,' + a + ',' + b + ')', fg: fg || '#fff' }; }
    var wave = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 14.5 6 9l3 4.5 4-8 3.5 6.5 2.5-3.5 2.5 3"/></svg>';
    var people = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M2.8 19.2c0-3.4 2.8-6 6.2-6s6.2 2.6 6.2 6c0 .5-.4.8-.8.8H3.6c-.4 0-.8-.3-.8-.8z"/><circle cx="16.6" cy="9" r="2.6" opacity=".75"/><path d="M15.2 13.4c.5-.1 1-.2 1.5-.2 2.7 0 4.6 2 4.6 4.9 0 .4-.3.7-.7.7h-4.3c-.1-2.1-.5-4-1.1-5.4z" opacity=".75"/></svg>';
    return {
      '2Y': t('2Y', '#2a4a8a', '#0d1d40'), '10Y': t('10Y', '#2a4a8a', '#0d1d40'), '30Y': t('30Y', '#2a4a8a', '#0d1d40'),
      BVIV: { svg: wave, bg: 'linear-gradient(135deg,#f7a23a,#b45f06)', fg: '#fff' },
      PEOPLE: { svg: people, bg: 'linear-gradient(135deg,#4f8cff,#1e3a8a)', fg: '#fff' }
    };
  })();
  /* 29.12: the same pictures as our own light files (scripts/market-logos.py writes this list): the exchange's ones
     weigh up to 3 MB and are asked for again at every start. A market not in the list uses the sources above. */
  var MK_SET = { v: '1d97aaed', svg: '0G AAVE ACE ALGO ALT APT AR ARB ATOM AVAX AXS AZTEC BCH BIGTIME BIO BNB BSV BTC CAKE CELO CFX CHIP COMP DASH DOT DYDX EIGEN ENA ENS ETC ETH ETHFI FET FIL FOGO GAS GMX GRAM GRASS GRIFFAIN HBAR HEMI HYPE IMX INJ IO IO:AAPL IO:AMD IO:ANTH IO:CRCL IO:DRAM IO:EWY IO:MSFT IO:MU IO:NVDA IO:POLY IO:SKHX IO:SNDK IO:SOXL IO:SOXS IO:TSLA IO:U KAITO KAS KLUNC LINEA LINK LIT LTC MANTA ME MEGA MERL MET MINA MON MORPHO MOVE NEAR NEO NIL NOT ONDO OP ORDI PARA:AVGO PARA:BTCD PARA:CIEN PARA:COHR PARA:GLW PARA:HYPE2 PARA:LRCX PARA:OTHERS PARA:SMH PARA:TOTAL2 PARA:TTWO PAXG PENDLE POL POLYX PROVE PYTH RENDER REZ RSR RUNE S SAGA SAND SEI SKR SNX SOL SOPH STABLE STBL STRK STX SUI SUSHI SYRUP TAO TNSR TRB TRX USELESS VIRTUAL W WLD WLFI XLM XMR XRP XTEN XYZ:AAOI XYZ:AAPL XYZ:ADVANTEST XYZ:AMAT XYZ:AMD XYZ:AMEC XYZ:AMZN XYZ:ANT XYZ:ASML XYZ:BABA XYZ:BB XYZ:BRENTOIL XYZ:BX XYZ:CAMBRICON XYZ:CL XYZ:COHR XYZ:COIN XYZ:COST XYZ:CRCL XYZ:CRWV XYZ:CVX XYZ:DELL XYZ:DKNG XYZ:DRAM XYZ:EUR XYZ:EWJ XYZ:EWY XYZ:EWZ XYZ:GBP XYZ:GLW XYZ:GME XYZ:GOLD XYZ:HO XYZ:HOOD XYZ:HYUNDAI XYZ:IBM XYZ:ICE XYZ:IREN XYZ:JIO XYZ:JP225 XYZ:JPY XYZ:KRE XYZ:LITE XYZ:LLY XYZ:LRCX XYZ:LYTE XYZ:MAGS XYZ:MRVL XYZ:MSFT XYZ:MSTR XYZ:MU XYZ:MUU XYZ:NBIS XYZ:NCLD XYZ:NET XYZ:NIFTY XYZ:NOK XYZ:NOW XYZ:NU XYZ:NVDA XYZ:ORCL XYZ:PALLADIUM XYZ:PANW XYZ:PLATINUM XYZ:PLTR XYZ:QNT XYZ:RBLX XYZ:RELIANCE XYZ:RIVN XYZ:RKLB XYZ:SHAZ XYZ:SILVER XYZ:SKHX XYZ:SKHY XYZ:SMH XYZ:SMSN XYZ:SNDK XYZ:SNXX XYZ:SOFTBANK XYZ:SOXL XYZ:SOXS XYZ:SPCX XYZ:STRC XYZ:STX XYZ:TENCENT XYZ:TLT XYZ:TSLA XYZ:TTWO XYZ:U XYZ:UMC XYZ:WDC XYZ:XYZ100 XYZ:ZHIPU XYZ:ZM ZEC ZETA ZK ZRO', webp: '2Z ADA AERO AIXBT ANIME APE ASTER AVNT BABY BANANA BERA BLUR BOME BRETT CASHCAT CC CRV DOGE DYM FARTCOIN GALA GMT GOAT HMSTR HYPER ICP INIT IO:GOOGL IO:GPRO IO:INTC IO:META IO:NBIS IO:OAI IO:PRL IOTA JTO JUP KBONK KFLOKI KNEIRO KPEPE KSHIB LAYER LDO MELANIA MEME MNT MOODENG NXPC PARA:AAOI PARA:CRDO PARA:CRWD PARA:DRV PARA:IREN PARA:MELI PARA:NET PARA:RDDT PARA:SMCI PARA:STX PARA:TER PARA:TREAD PARA:UNITREE PARA:VAR PARA:VST PENGU PONS POPCAT PUMP PURR RESOLV SKY SPX SUPER TIA TRUMP TURBO UMA UNI USUAL VVV WCT WIF XAI XPL XYZ:BMNR XYZ:CBRS XYZ:CRWD XYZ:CXMT XYZ:GEV XYZ:GOOGL XYZ:HIMS XYZ:IBIDEN XYZ:INTC XYZ:KIOXIA XYZ:KORU XYZ:KR200 XYZ:MELI XYZ:META XYZ:MINIMAX XYZ:NFLX XYZ:RDDT XYZ:SMCI XYZ:SNOW XYZ:SP500 XYZ:TQQQ XYZ:TSM XYZ:TWST XYZ:UNITREE XYZ:USAR XYZ:WULF XYZ:XLE YGG ZEN ZORA', p: 'IO:BA IO:IONQ IO:LMT IO:NVDL IO:TCNT IO:UVXY IO:XIAOMI PARA:CIFR PARA:GDX PARA:IGV PARA:SOFI XYZ:ACN XYZ:APP XYZ:ARM XYZ:AVGO XYZ:BE XYZ:BIRD XYZ:BOT XYZ:EBAY XYZ:EWT XYZ:GIGADEV XYZ:KSTR XYZ:MRNA XYZ:PURRDAT XYZ:QCOM XYZ:URNM XYZ:XBI', own: 'PARA:ANTH XYZ:COPPER XYZ:NATGAS', dk: 'IO:BA IO:LMT XYZ:APP' };
  var mkUrl = {}, mkOwn = {}, mkBad = {};
  MK_SET.svg.split(' ').forEach(function (k) { if (k) mkUrl[k] = MK_ICO + 'c/' + k.replace(':', '_') + '.svg?v=' + MK_SET.v; });
  MK_SET.webp.split(' ').forEach(function (k) { if (k) mkUrl[k] = MK_ICO + 'c/' + k.replace(':', '_') + '.webp?v=' + MK_SET.v; });
  MK_SET.p.split(' ').forEach(function (k) { if (k) mkUrl[k] = MK_PAD + k.replace(':', '_') + '.webp?v=' + MK_SET.v; });
  Object.keys(EXTRA_ICO).forEach(function (k) { if (EXTRA_ICO[k].indexOf(MK_ICO) === 0) mkUrl[k] = EXTRA_ICO[k]; });
  String(MK_SET.own || '').split(' ').forEach(function (k) { if (k) mkOwn[k] = 1; });
  String(MK_SET.dk || '').split(' ').forEach(function (k) { if (k) MK_DARK[k] = 1; });
  /* Our file of this market, unless it failed to load in this visit. */
  function mkFile(k) { return mkUrl[k] && !mkBad[k] ? mkUrl[k] : ''; }
  var LOGO_KEY = 'grom_logo_res_v1', LOGO_HIT_TTL = 3 * 864e5, LOGO_MISS_TTL = 864e5;
  var logoRes = {}, logoReady = {}, logoKeep = {}, logoBusy = {}, logoQ = [], logoRun = 0, logoSaveT = 0;
  try { logoRes = JSON.parse(localStorage.getItem(LOGO_KEY) || '{}') || {}; } catch (_) { logoRes = {}; }
  /* 26.12: addresses remembered for a day before our own files replaced them. */
  Object.keys(logoRes).forEach(function (k) { if (mkUrl[k]) delete logoRes[k]; });
  /* New sources (18.12): forget the remembered "no picture" results once, so they are looked up again. */
  try {
    if (localStorage.getItem('grom_logo_miss_v') !== '4') {
      Object.keys(logoRes).forEach(function (k) { if (!logoRes[k] || !logoRes[k].u) delete logoRes[k]; });
      localStorage.setItem(LOGO_KEY, JSON.stringify(logoRes));
      localStorage.setItem('grom_logo_miss_v', '4');
    }
  } catch (_) {}
  /* Vector badge (index.html GROM_TF_ICON) for a HIP-3 market that has no picture anywhere:
     natural gas, copper… instead of two letters. */
  function xIcon(k) {
    var p = String(k || '').toUpperCase().split(':');
    return X_ICON[p[1] || p[0]] || null;
  }
  function tfIcon(k) {
    var x = xIcon(k);
    if (x) return x;
    var p = String(k || '').split(':');
    var I = window.GROM_TF_ICON;
    return p[1] && I && I[p[1]] ? I[p[1]] : null;
  }
  function tfBadge(k, tf) {
    return '<span class="gpd-logo gpd-tf" data-lk="' + esc(k) + '" style="background:' + tf.bg + ';color:' + tf.fg + '">'
      + (tf.svg || '<b>' + esc(tf.t) + '</b>') + '</span>';
  }
  function tfPaint(k) {
    var tf = tfIcon(k);
    if (!tf) return;
    var els = document.querySelectorAll('.gpd-logo[data-lk="' + k.replace(/["\\]/g, '') + '"]:not(.gpd-tf)');
    for (var i = 0; i < els.length; i++) { try { els[i].outerHTML = tfBadge(k, tf); } catch (_) {} }
  }
  /* No picture anywhere: only now the letters are shown (29.12: they used to flash before every logo). */
  function missPaint(k) {
    var els = document.querySelectorAll('.gpd-logo[data-lk="' + k.replace(/["\\]/g, '') + '"]:not(.ok)');
    for (var i = 0; i < els.length; i++) els[i].classList.add('miss');
  }
  /* On the Spot tab a pair means the spot token, not the perp of the same name. */
  function spotDesk() {
    try { return !!(window.futDeskState && window.futDeskState.tradeMode === 'spot') && document.documentElement.getAttribute('data-grom-route') === 'futures'; } catch (_) { return false; }
  }
  function logoDark(r) { try { return !!(r && (r.d || window.gromHL.logoIsDark(r.u))); } catch (_) { return !!(r && r.d); } }
  function logoCoin(x) {
    var c = String(x || '');
    if (c.indexOf('/') > 0 && spotDesk()) {
      try { if (window.gromHL.spotLogoUrls(c).length) return 'SPOT@' + c.split('/')[0].toUpperCase(); } catch (_) {}
    }
    if (c.indexOf('/') > 0) {
      try { if (window.gromHL && typeof window.gromHL.coinFromPair === 'function') c = window.gromHL.coinFromPair(c) || c.split('/')[0]; else c = c.split('/')[0]; } catch (_) { c = c.split('/')[0]; }
    }
    return c;
  }
  function logoSrcs(coin) {
    if (coin.indexOf('SPOT@') === 0) { try { return window.gromHL.spotLogoUrls(coin.slice(5)); } catch (_) { return []; } }
    var p = coin.split(':'), base = (p[1] || p[0]).replace(/[^A-Za-z0-9._-]/g, ''), dex = p[1] ? p[0].toLowerCase().replace(/[^a-z0-9]/g, '') : '';
    var out = [], own = STOCK_ICO + encodeURIComponent(base.toUpperCase()) + '.png';
    if (mkFile(String(coin).toUpperCase())) out.push(mkFile(String(coin).toUpperCase()));
    if (mkOwn[String(coin).toUpperCase()] && !tfIcon('x:' + base.toUpperCase())) out.push(own);
    var ex = EXTRA_ICO[String(coin).toUpperCase()];
    if (ex && out.indexOf(ex) < 0) out.push(ex);
    if (dex) { out.push(HL_ICO + dex + ':' + base + '.svg'); if (dex !== 'xyz') out.push(HL_ICO + 'xyz:' + base + '.svg'); }
    out.push(HL_ICO + base + '.svg');
    /* kPEPE, kBONK…: Hyperliquid lists 1000× tokens with a k; the picture is the token's own. */
    if (/^[kK][A-Z0-9]{3,}$/.test(base)) out.push(HL_ICO + base.slice(1).toUpperCase() + '.svg');
    if (dex) {
      var B = base.toUpperCase(), al = TF_ALIAS_X[B] || (window.GROM_TF_ALIAS && window.GROM_TF_ALIAS[B]);
      if (al) out.push(FMP_ICO + encodeURIComponent(al) + '.png');
    }
    /* Commodities / indices / FX with a vector badge are not stocks: no request to the stock route. */
    if (dex && /^[A-Z0-9.]{1,10}$/i.test(base) && !tfIcon('x:' + base.toUpperCase()) && out.indexOf(own) < 0) out.push(own);
    return out;
  }
  function logoKey(coin) { return String(coin || '').toUpperCase(); }
  function logoKnown(k) { var f = mkFile(k); if (f) return logoRes[k] && logoRes[k].u === f ? logoRes[k] : (logoRes[k] = { u: f, t: Date.now(), d: MK_DARK[k] || 0 }); var r = logoRes[k]; return r && typeof r.u === 'string' && (Date.now() - (r.t || 0)) < (r.u ? LOGO_HIT_TTL : LOGO_MISS_TTL) ? r : null; }
  function logoSave() {
    clearTimeout(logoSaveT);
    logoSaveT = setTimeout(function () { try { localStorage.setItem(LOGO_KEY, JSON.stringify(logoRes, function (k, v) { return k && mkUrl[k] ? undefined : v; })); } catch (_) {} }, 800);
  }
  function logoImgHtml(u, ready) {
    var pad = (u.indexOf(STOCK_ICO) === 0 || u.indexOf(FMP_ICO) === 0 || u.indexOf(MK_PAD) === 0) ? ' class="gpd-pad"' : '';
    return '<img' + pad + ' src="' + esc(u) + '" alt=""' + (ready ? '' : ' onload="window.__gpdLogoOk&&window.__gpdLogoOk(this)" onerror="window.__gpdLogoErr&&window.__gpdLogoErr(this)"') + '>';
  }
  /* Draw a found picture into every badge of that market already on screen (no list re-render). */
  function logoPaint(k) {
    var r = logoRes[k];
    if (!r || !r.u || !logoReady[r.u]) return;
    var els = document.querySelectorAll('.gpd-logo[data-lk="' + k.replace(/["\\]/g, '') + '"]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], img = el.querySelector('img');
      el.classList.toggle('dk', logoDark(r));
      if (el.classList.contains('ok') && img && img.getAttribute('src') === r.u) continue;
      if (img) img.remove();
      el.insertAdjacentHTML('beforeend', logoImgHtml(r.u, true));
      el.classList.add('ok');
    }
  }
  function logoLoad(u, low) {
    if (logoReady[u]) return Promise.resolve(true);
    if (logoKeep[u] && logoKeep[u].p) return logoKeep[u].p;
    var im = new Image();
    var p = new Promise(function (res) {
      im.onload = function () { logoReady[u] = true; res(true); };
      im.onerror = function () { delete logoKeep[u]; res(false); };
    });
    logoKeep[u] = { im: im, p: p };
    if (low) { try { im.fetchPriority = 'low'; } catch (_) {} }
    im.decoding = 'async';
    im.src = u;
    return p;
  }
  /* Some stock logos are white marks on a transparent background (AppLovin): invisible on the
     white badge. Sample the picture once (same-origin route) and give that badge a dark background. */
  function logoTone(u) {
    if (u.indexOf(STOCK_ICO) !== 0) return Promise.resolve(0);
    var kept = logoKeep[u] && logoKeep[u].im;
    if (!kept || !kept.complete || !kept.naturalWidth) {
      delete logoReady[u]; delete logoKeep[u];
      return logoLoad(u).then(function (ok) { return ok && logoKeep[u] && logoKeep[u].im.naturalWidth ? logoTone(u) : 0; });
    }
    var sample = function (src) {
      try {
        var n = 24, c = document.createElement('canvas'); c.width = n; c.height = n;
        var x = c.getContext('2d', { willReadFrequently: true });
        x.drawImage(src, 0, 0, n, n);
        var d = x.getImageData(0, 0, n, n).data, op = 0, lum = 0;
        for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 48) { op++; lum += 0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]; }
        return op >= 6 && op / (n * n) < 0.92 && lum / op > 212 ? 1 : 0;
      } catch (_) { return 0; }
    };
    if (typeof createImageBitmap === 'function') {
      return createImageBitmap(kept).then(function (bmp) { var t = sample(bmp); try { bmp.close(); } catch (_) {} return t; }, function () { return sample(kept); });
    }
    return Promise.resolve(sample(kept));
  }
  function logoResolve(k) {
    var known = logoKnown(k);
    var list = known && known.u ? [known.u] : logoSrcs(k);
    var i = 0;
    function next() {
      if (i >= list.length) {
        if (known && known.u) { if (known.u === mkUrl[k]) mkBad[k] = 1; delete logoRes[k]; known = null; list = logoSrcs(k); i = 0; return next(); }
        logoRes[k] = { u: '', t: Date.now() }; logoSave(); missPaint(k); tfPaint(k); return Promise.resolve();
      }
      var u = list[i++];
      return logoLoad(u).then(function (ok) {
        if (!ok) return next();
        var old = logoRes[k];
        if (old && old.u === u && old.d != null) { old.t = Date.now(); logoSave(); logoPaint(k); return; }
        return logoTone(u).then(function (dk) {
          /* 21.12: renew the date — keeping the old one left the entry expired for good after 3 days,
             and every list refresh then drew letters (owner's screenshots, all devices). */
          logoRes[k] = { u: u, t: Date.now(), d: dk };
          logoSave();
          logoPaint(k);
        });
      });
    }
    return next();
  }
  function logoPump() {
    while (logoRun < 8 && logoQ.length) {
      var k = logoQ.shift();
      logoRun++;
      (function (k) { logoResolve(k).then(null, function () {}).then(function () { logoRun--; delete logoBusy[k]; logoPump(); }); })(k);
    }
  }
  function logoWant(k, first) {
    if (!k || logoBusy[k] || xIcon(k)) return;
    var r = logoKnown(k);
    if (r && (!r.u || logoReady[r.u])) return;
    logoBusy[k] = 1;
    if (first) logoQ.unshift(k); else logoQ.push(k);
    logoPump();
  }
  /* All markets at once, in the order the contract search lists them, right after the quotes arrive. */
  var logoWarmed = 0;
  function warmLogos() {
    var ms = markets();
    if (!ms.length || logoWarmed >= ms.length) return;
    logoWarmed = ms.length;
    ms.slice().sort(function (a, b) { return String(a.sym).localeCompare(String(b.sym)); })
      .forEach(function (m) { logoWant(logoKey(m.coin)); });
  }
  function monoHue(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 360; return h; }
  function logoHtml(x, label) {
    var coin = logoCoin(x), base = (coin.split(':')[1] || coin.split(':')[0] || '?').replace(/^SPOT@/, '');
    var txt = String(label || base).replace(/^k(?=[A-Z])/, '').replace(/^K(?=(?:PEPE|SHIB|BONK|LUNC|FLOKI|DOGS|NEIRO)$)/, '').replace(/[^A-Za-z0-9]/g, '').slice(0, 2).toUpperCase() || '?';
    var k = logoKey(coin), h = monoHue(base), r = logoKnown(k), raw = logoRes[k], miss = !!(r && !r.u);
    var hit = raw && raw.u ? raw : null, ready = !!(hit && logoReady[hit.u]);
    var xi = xIcon(k);
    if (xi) return tfBadge(k, xi);
    if (r && !r.u) { var tf = tfIcon(k); if (tf) return tfBadge(k, tf); }
    if (!ready || !r) logoWant(k, true);
    logoHealthArm();
    var img = hit ? logoImgHtml(hit.u, ready) : '';
    return '<span class="gpd-logo' + (ready ? ' ok' : miss ? ' miss' : '') + (logoDark(hit) ? ' dk' : '') + '" data-lk="' + esc(k) + '" style="--gpd-h:' + h + '"><i>' + esc(txt) + '</i>' + img + '</span>';
  }
  /* Admin «Здоровье» → «Логотипы рынков» (owner 21.12: letters instead of logos went unnoticed there).
     Once per visit, 12 s after a market list is on screen, report whether its logos really show:
     bad = many badges still letters although their picture is known (a bug like 21.12), or most of them
     letters (sources down). index.html gromHealthPing sends it once per session; the server sums visitors. */
  var logoHc = { t: 0, tries: 0, done: false };
  function logoHealthArm(ms) {
    if (logoHc.done || logoHc.t || logoHc.tries >= 4) return;
    logoHc.t = setTimeout(function () { logoHc.t = 0; logoHealthRun(); }, ms || 12000);
  }
  function logoHealthRun() {
    if (logoHc.done || typeof window.gromHealthPing !== 'function') return;
    logoHc.tries++;
    if (document.hidden) { logoHealthArm(10000); return; }
    var seen = {}, total = 0, letters = 0, stuck = 0;
    var els = document.querySelectorAll('.gpd-logo[data-lk]:not(.gpd-tf)');
    for (var i = 0; i < els.length && total < 24; i++) {
      var el = els[i], k = el.getAttribute('data-lk');
      if (!k || seen[k] || !el.offsetParent) continue;
      seen[k] = 1; total++;
      if (el.classList.contains('ok')) continue;
      letters++;
      if (logoRes[k] && logoRes[k].u) stuck++;
    }
    if (total < 6) { logoHealthArm(10000); return; }
    logoHc.done = true;
    var bad = (stuck >= 5 && stuck / total >= 0.4) || letters / total >= 0.6;
    window.gromHealthPing('logos', !bad);
  }
  window.__gpdLogoHealth = function () { return { tries: logoHc.tries, done: logoHc.done }; };
  window.__gpdLogoOk = function (img) {
    var box = img.parentNode, k = box && box.getAttribute('data-lk'), u = img.getAttribute('src');
    logoReady[u] = true;
    if (box) box.classList.add('ok');
    if (k) logoPaint(k);
  };
  window.__gpdLogoErr = function (img) {
    var box = img.parentNode, k = box && box.getAttribute('data-lk');
    img.remove();
    if (box) box.classList.remove('ok');
    if (k && mkUrl[k] === img.getAttribute('src')) mkBad[k] = 1;
    if (k && logoRes[k] && logoRes[k].u === img.getAttribute('src')) { delete logoRes[k]; delete logoBusy[k]; logoSave(); logoWant(k, true); }
  };
  function ico(r) { return logoHtml(r.coin || r.sym, r.base); }
  function levBadge(r) { return '<span class="gpd-lev" title="' + esc(t('levHint')) + '">' + r.lev + '×</span>'; }
  function sides(r) {
    return '<div class="gpd-sides"><button type="button" class="gpd-long" data-open="' + esc(r.sym) + '" data-side="buy">▲ ' + esc(t('long')) + '</button>'
      + '<button type="button" class="gpd-short" data-open="' + esc(r.sym) + '" data-side="sell">▼ ' + esc(t('short')) + '</button></div>';
  }
  function star(r) { var on = favs().indexOf(r.base) >= 0; return '<button type="button" class="gpd-star' + (on ? ' on' : '') + '" data-fav="' + esc(r.base) + '" aria-pressed="' + on + '" aria-label="' + esc(t('fav')) + '">' + (on ? '★' : '☆') + '</button>'; }

  /* Real 24h line from hourly candles, cached for five minutes. */
  function sparkSvg(r, w, h) {
    var s = state.spark[r.coin];
    if (!s || !s.pts || s.pts.length < 2) return '<div class="gpd-spark gpd-spark-wait" data-spark="' + esc(r.coin) + '"></div>';
    var min = Math.min.apply(null, s.pts), max = Math.max.apply(null, s.pts), up = s.pts[s.pts.length - 1] >= s.pts[0];
    var d = s.pts.map(function (v, i) { return (i ? 'L' : 'M') + (i * w / (s.pts.length - 1)).toFixed(1) + ' ' + (h - 4 - (v - min) / ((max - min) || 1) * (h - 8)).toFixed(1); }).join(' ');
    var col = up ? 'var(--gpd-up)' : 'var(--gpd-dn)', id = 'gpdg' + r.base.replace(/\W/g, '');
    return '<svg class="gpd-spark" data-spark="' + esc(r.coin) + '" data-w="' + w + '" data-h="' + h + '" viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + col + '" stop-opacity=".28"/><stop offset="1" stop-color="' + col + '" stop-opacity="0"/></linearGradient></defs>'
      + '<path d="' + d + ' L' + w + ' ' + h + ' L0 ' + h + 'Z" fill="url(#' + id + ')"/><path d="' + d + '" fill="none" stroke="' + col + '" stroke-width="1.8" vector-effect="non-scaling-stroke"/></svg>';
  }
  /* 29.12: the lines of the last half hour are kept in this browser: drawn at once at the next start, then replaced by fresh ones. */
  var SPARK_KEY = 'grom_sparks_v1', sparkT = 0;
  try {
    var kept = JSON.parse(localStorage.getItem(SPARK_KEY) || 'null');
    if (kept && kept.m && Date.now() - kept.at < 1800000 && kept.at <= Date.now()) Object.keys(kept.m).forEach(function (c) {
      var a = Array.isArray(kept.m[c]) ? kept.m[c].map(Number).filter(function (v) { return v > 0; }) : [];
      if (a.length > 1) state.spark[c] = { at: 0, pts: a };
    });
  } catch (_) {}
  function sparkSave() {
    clearTimeout(sparkT);
    sparkT = setTimeout(function () {
      var m = {}, now = Date.now();
      Object.keys(state.spark).filter(function (c) { var s = state.spark[c]; return !s.busy && s.pts && s.pts.length > 1 && now - s.at < 600000; })
        .sort(function (a, b) { return state.spark[b].at - state.spark[a].at; }).slice(0, 40).forEach(function (c) { m[c] = state.spark[c].pts; });
      try { localStorage.setItem(SPARK_KEY, JSON.stringify({ at: now, m: m })); } catch (_) {}
    }, 700);
  }
  function loadSparks(rows) {
    if (!window.gromHL || typeof window.gromHL.candleSnapshot !== 'function') return;
    rows.forEach(function (r, i) {
      var s = state.spark[r.coin];
      if (s && (s.busy || Date.now() - s.at < 300000)) return;
      state.spark[r.coin] = { busy: true, at: Date.now(), pts: s && s.pts };
      /* 18.12: one batched request for all lines (gromHL.sparkCloses) instead of a candle call
         per market 180 ms apart; the old path stays for an older trade module. */
      var batch = typeof window.gromHL.sparkCloses === 'function';
      var run = function () {
        var coin = window.gromHL.candleCoinForPair ? window.gromHL.candleCoinForPair(r.sym, false) : r.coin;
        var p = batch ? window.gromHL.sparkCloses(coin)
          : window.gromHL.candleSnapshot(coin, '1h', Date.now() - 24 * 3600000, Date.now()).then(function (c) {
            return c.map(function (k) { return Number(k.c); }).filter(function (v) { return v > 0; });
          });
        p.then(function (pts) {
          var old = state.spark[r.coin], ok = pts && pts.length > 1;
          state.spark[r.coin] = { at: Date.now(), pts: ok ? pts : (old && old.pts) || [] };
          paintSpark(r);
          if (ok) sparkSave();
        }).catch(function () { var old = state.spark[r.coin]; state.spark[r.coin] = { at: Date.now(), pts: (old && old.pts) || [] }; });
      };
      if (batch) run(); else setTimeout(run, i * 180);
    });
  }
  function paintSpark(r) {
    if (!state.root) return;
    state.root.querySelectorAll('[data-spark="' + r.coin + '"]').forEach(function (el) {
      var w = Number(el.dataset.w) || 240, h = Number(el.dataset.h) || 64;
      var tmp = document.createElement('div'); tmp.innerHTML = sparkSvg(r, w, h);
      var svg = tmp.firstChild; if (svg && svg.tagName && svg.tagName.toLowerCase() === 'svg') { el.replaceWith(svg); }
    });
  }
  function sparkSlot(r, w, h) { var html = sparkSvg(r, w, h); return html.indexOf('gpd-spark-wait') >= 0 ? html.replace('data-spark=', 'data-w="' + w + '" data-h="' + h + '" data-spark=') : html; }

  /* Earnings: the predictions catalog has "beat quarterly earnings" markets; keep the ones whose ticker has a perp. */
  function loadEarnings(byBase) {
    if (state.earn && Date.now() - state.earnAt < 600000) return Promise.resolve(state.earn);
    state.earnAt = Date.now();
    return fetch('/api/market/predict?q=' + encodeURIComponent('quarterly earnings') + '&limit=40&lang=' + encodeURIComponent(lang()), { credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : { markets: [] }; })
      .then(function (d) {
        var now = Date.now(), seen = {};
        /* The chance is in the first row in every language; `match` comes only with translated answers, so the block was
           missing in English, Spanish, Arabic, Vietnamese and Indonesian (owner, 23.12). */
        var yes = function (m) { return Number((m.rows && m.rows[0] && m.rows[0].p) || (m.match && m.match.pa)) || 0; };
        state.earn = (d.markets || []).filter(function (m) { return /earnings/i.test(m.slug || '') && yes(m) > 0 && m.endsAt && Date.parse(m.endsAt) > now; })
          .map(function (m) {
            var tk = (String(m.q || '').match(/\(([A-Z]{1,6})\)/) || [])[1] || (String(m.slug || '').match(/(?:^|-)([a-z]{1,6})-(?:quarterly-earnings|beat-)/) || [])[1];
            tk = String(tk || '').toUpperCase();
            return { tk: tk, id: m.eventId || String(m.id || '').replace(/^pm_/, ''), ends: m.endsAt, yes: yes(m) };
          })
          .filter(function (e) { if (!e.tk || seen[e.tk]) return false; seen[e.tk] = 1; return true; })
          .sort(function (a, b) { return Date.parse(a.ends) - Date.parse(b.ends); });
        if (!state.earn.length) state.earnAt = Date.now() - 540000; // an empty answer is asked again in a minute
        return state.earn;
      }).catch(function () { state.earn = []; state.earnAt = Date.now() - 540000; return state.earn; });
  }

  function card(r) {
    return '<article class="gpd-card" data-open="' + esc(r.sym) + '" tabindex="0">'
      + '<header>' + ico(r) + '<div class="gpd-nm"><b>' + esc(r.base) + '</b><small>' + subOf(r) + '</small></div>' + star(r) + '</header>'
      + sparkSlot(r, 240, 70)
      + '<footer><div><b class="num" data-px="' + r.px + '">' + fmtPx(r.px) + '</b> ' + fmtChg(r.chg) + '</div>' + levBadge(r) + '</footer>' + sides(r) + '</article>';
  }
  function moverRow(r) {
    var abs = r.chg != null ? r.px - r.px / (1 + r.chg / 100) : null;
    return '<div class="gpd-row" data-open="' + esc(r.sym) + '" tabindex="0">' + ico(r)
      + '<div class="gpd-nm"><b>' + esc(r.base) + '</b><small>' + subOf(r) + '</small></div>'
      + sparkSlot(r, 96, 30)
      + '<div class="gpd-r"><b class="num" data-px="' + r.px + '">' + fmtPx(r.px) + '</b><small>' + (abs != null ? '<span class="' + (abs >= 0 ? 'gpd-up' : 'gpd-dn') + '">' + (abs >= 0 ? '+' : '−') + fmtPx(Math.abs(abs)).replace('$', '$') + '</span> ' : '') + fmtChg(r.chg) + '</small></div></div>';
  }
  function earnCard(e, r) {
    var d = new Date(e.ends), dd = d.toLocaleDateString(lang() === 'ru' ? 'ru-RU' : 'en-US', { day: 'numeric', month: 'short' });
    return '<article class="gpd-card gpd-earn" data-open="' + esc(r.sym) + '" tabindex="0">'
      + '<header>' + ico(r) + '<div class="gpd-nm"><b>' + esc(r.base) + '</b><small>' + subOf(r) + '</small></div>' + star(r) + '</header>'
      + sparkSlot(r, 240, 56)
      + '<footer><div><b class="num" data-px="' + r.px + '">' + fmtPx(r.px) + '</b> ' + fmtChg(r.chg) + '</div>' + levBadge(r) + '</footer>'
      + '<button type="button" class="gpd-earn-bar" data-event="' + esc(e.id) + '"><span class="gpd-earn-d">' + esc(dd) + '</span><span>' + '<b>' + e.yes + '%</b> ' + esc(t('beat').toLowerCase()) + ' →</span></button>' + sides(r) + '</article>';
  }

  var ICON = {
    overview: '<path d="M12 3l2.2 5.3L20 9.2l-4.4 3.9 1.3 5.7L12 16l-4.9 2.8 1.3-5.7L4 9.2l5.8-.9z"/>',
    all: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
    fav: '<path d="M12 4l2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8z"/>',
    stock: '<path d="M4 20h16M7 16v-5M12 16V7M17 16v-8"/>',
    crypto: '<circle cx="12" cy="12" r="8"/><path d="M10 8h3.2a2 2 0 010 4H10h3.6a2 2 0 010 4H10V8zM11 6.5V8m0 8v1.5"/>',
    index: '<path d="M4 17l5-5 3.5 3.5L20 8M15 8h5v5"/>',
    commodity: '<path d="M12 3.5c3 4 5.5 7 5.5 10a5.5 5.5 0 01-11 0c0-3 2.5-6 5.5-10z"/>',
    fx: '<path d="M7 7h11l-3-3M17 17H6l3 3"/>',
    preipo: '<path d="M13.5 4.5c3 0 6 3 6 6-2 3-5 5-7.5 6l-4.5-4.5c1-2.5 3-5.5 6-7.5zM8 16l-3 3M7 13l-2.5.5M11 17l-.5 2.5"/><circle cx="14.5" cy="9.5" r="1.4"/>'
  };
  function icon(k, cls) { return '<svg class="' + (cls || 'gpd-ico') + '" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICON[k] || '') + '</svg>'; }
  function rail(inner) {
    return '<div class="gpd-railw"><button type="button" class="gpd-arw l" data-arw="-1" aria-label="‹" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button>'
      + '<div class="gpd-rail">' + inner + '</div>'
      + '<button type="button" class="gpd-arw r" data-arw="1" aria-label="›" hidden><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button></div>';
  }
  /* Whole cards only: the rail shows as many full cards as fit, arrows page through the rest (16.12). */
  function fitRails() {
    if (!state.root) return;
    state.root.querySelectorAll('.gpd-railw').forEach(function (w) {
      var r = w.querySelector('.gpd-rail'); if (!r) return;
      var cw = r.clientWidth; if (!cw) return;
      var n = window.innerWidth < 760 ? 0 : Math.max(2, Math.floor((cw + 12) / (236 + 12)));
      if (n) r.style.setProperty('--gpd-n', n); else r.style.removeProperty('--gpd-n');
      arrows(w);
    });
  }
  function arrows(w) {
    var r = w.querySelector('.gpd-rail'); if (!r) return;
    var max = r.scrollWidth - r.clientWidth - 2;
    var l = w.querySelector('.gpd-arw.l'), rr = w.querySelector('.gpd-arw.r');
    if (l) l.hidden = r.scrollLeft <= 2;
    if (rr) rr.hidden = r.scrollLeft >= max;
    w.classList.toggle('more-r', r.scrollLeft < max);
    w.classList.toggle('more-l', r.scrollLeft > 2);
  }
  function chips(all) {
    var counts = { all: all.length, fav: 0 }, f = favs();
    KINDS.forEach(function (k) { counts[k] = 0; });
    all.forEach(function (r) { counts[r.kind]++; if (f.indexOf(r.base) >= 0) counts.fav++; });
    var list = ['overview', 'all', 'fav'].concat(KINDS).filter(function (k) { return k === 'overview' || k === 'fav' || counts[k] > 0; });
    return '<nav class="gpd-chips" role="tablist">' + list.map(function (k) {
      return '<button type="button" role="tab" data-view="' + k + '" data-k="' + k + '" aria-selected="' + (state.view === k) + '" class="' + (state.view === k ? 'on' : '') + '">' + icon(k) + '<span>' + esc(t(k)) + '</span>' + (k === 'overview' ? '' : '<i>' + counts[k] + '</i>') + '</button>';
    }).join('') + '</nav>';
  }

  function searchBox() {
    return '<label class="gpd-search"><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="m21 21-4.3-4.3"/></svg><input type="search" placeholder="' + esc(t('search')) + '" value="' + esc(state.q) + '" data-q></label>';
  }
  /* Beginner steps live behind one small button: open by itself for a first visit, never a full-width banner (16.12). */
  function howBtn() {
    var fresh = true; try { fresh = !localStorage.getItem('grom_perps_hint_ok'); } catch (_) {}
    return '<span class="gpd-howw"><button type="button" class="gpd-how' + (fresh ? ' fresh' : '') + '" data-how aria-expanded="' + state.how + '"><i>?</i><span>' + esc(t('how')) + '</span></button>'
      + '<div class="gpd-howpop"' + (state.how ? '' : ' hidden') + '><b>' + esc(t('hintTitle')) + '</b><ol><li><i>1</i>' + esc(t('hint1')) + '</li><li><i>2</i>' + esc(t('hint2')) + '</li><li><i>3</i>' + esc(t('hint3')) + '</li></ol>'
      + '<div class="gpd-howfoot"><a data-go="what">' + esc(t('howMore')) + ' →</a><button type="button" data-hint-ok>' + esc(t('hintOk')) + '</button></div></div></span>';
  }
  function stats(all) {
    var vol = all.reduce(function (s, r) { return s + r.vol; }, 0);
    var lev = all.reduce(function (s, r) { return Math.max(s, r.lev); }, 0);
    return { n: all.length, vol: fmtUsd(vol), lev: lev };
  }
  function statPills(st) {
    var I = {
      n: '<rect x="4" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1.5"/>',
      v: '<path d="M5 20V12M10 20V6M15 20v-9M20 20V9"/>',
      l: '<path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/>'
    };
    var pill = function (k, val, lbl) {
      return '<span class="gpd-sp gpd-sp-' + k + '"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + I[k] + '</svg><b>' + val + '</b><small>' + esc(lbl) + '</small></span>';
    };
    return pill('n', st.n, t('mkts')) + pill('v', st.vol, t('inDay')) + pill('l', st.lev + '×', t('maxLev'));
  }
  function tapeItem(r) {
    return '<button type="button" class="gpd-tk" data-open="' + esc(r.sym) + '" tabindex="-1">' + ico(r) + '<span class="gpd-tkn">' + esc(r.base) + '</span><b class="num gpd-tkp" data-px="' + r.px + '">' + fmtPx(r.px) + '</b>' + fmtChg(r.chg) + '</button>';
  }
  function hero(all) {
    var st = stats(all);
    if (state.head === 'b') {
      var top = all.filter(function (r) { return r.px > 0; }).slice(0, 18).map(tapeItem).join('');
      return '<div class="gpd-head gpd-head-b"><div class="gpd-tape">'
        + '<div class="gpd-tape-lead"><b class="gpd-wm">' + esc(t('title')) + '</b><span class="gpd-live" title="' + esc(t('live')) + '"></span>'
        + '<span class="gpd-tape-st">' + statPills(st) + '</span></div>'
        + '<div class="gpd-tape-win"><div class="gpd-tape-run">' + top + top + '</div></div></div>'
        + '<div class="gpd-bar">' + chips(all) + searchBox() + howBtn() + '</div></div>';
    }
    return '<div class="gpd-head gpd-head-a"><div class="gpd-ha-top">'
      + '<h1 class="gpd-ha-title"><span class="gpd-wm">' + esc(t('title')) + '</span><span class="gpd-live" title="' + esc(t('live')) + '"></span></h1>'
      + '<div class="gpd-ha-stats">' + statPills(st) + '</div>'
      + '<div class="gpd-ha-tools">' + howBtn() + searchBox() + '</div></div>'
      + '<div class="gpd-bar">' + chips(all) + searchBox() + '</div></div>';
  }

  function featuredRows(all) {
    var pick = [], used = {};
    function take(r) { if (r && !used[r.base]) { used[r.base] = 1; pick.push(r); } }
    take(all.filter(function (r) { return r.base === 'BTC'; })[0]);
    take(all.filter(function (r) { return r.kind === 'index'; })[0]);
    all.filter(function (r) { return r.kind === 'stock'; }).slice(0, 2).forEach(take);
    take(all.filter(function (r) { return r.kind === 'preipo'; })[0]);
    take(all.filter(function (r) { return r.kind === 'commodity'; })[0]);
    take(all.filter(function (r) { return r.base === 'ETH'; })[0]);
    take(all.filter(function (r) { return r.base === 'HYPE'; })[0]);
    return pick.slice(0, 8);
  }

  function overviewRows(all) {
    var feat = featuredRows(all);
    var liquid = all.filter(function (r) { return r.chg != null && r.vol >= 500000; });
    var up = liquid.slice().sort(function (a, b) { return b.chg - a.chg; }).slice(0, 5);
    var dn = liquid.slice().sort(function (a, b) { return a.chg - b.chg; }).slice(0, 5);
    var featSet = {}; feat.forEach(function (r) { featSet[r.base] = 1; });
    return { feat: feat, up: up, dn: dn, active: all.filter(function (r) { return !featSet[r.base]; }).slice(0, 8) };
  }
  function overview(all) {
    var o = overviewRows(all), feat = o.feat, up = o.up, dn = o.dn, active = o.active;
    loadSparks(feat.concat(up, dn, active));
    var html = '<section class="gpd-sec"><h2 class="gpd-h2">' + esc(t('featured')) + '</h2>' + rail(feat.map(card).join('')) + '</section>'
      + '<section class="gpd-movers"><div class="gpd-panel"><h2 class="gpd-h2">' + esc(t('gainers')) + '<button type="button" data-view="all" data-sort="up">' + esc(t('viewAll')) + '</button></h2>' + up.map(moverRow).join('') + '</div>'
      + '<div class="gpd-panel"><h2 class="gpd-h2">' + esc(t('losers')) + '<button type="button" data-view="all" data-sort="dn">' + esc(t('viewAll')) + '</button></h2>' + dn.map(moverRow).join('') + '</div></section>'
      + '<section class="gpd-sec" id="gpdEarn"></section>'
      + '<section class="gpd-sec"><h2 class="gpd-h2">' + esc(t('active')) + '<button type="button" data-view="all">' + esc(t('viewAll')) + '</button></h2>' + rail(active.map(card).join('')) + '</section>'
      + explainer();
    var byBase = Object.create(null); all.forEach(function (r) { byBase[r.base] = r; });
    loadEarnings(byBase).then(function (list) {
      var host = state.root && state.root.querySelector('#gpdEarn'); if (!host) return;
      var rows = list.filter(function (e) { return byBase[e.tk]; }).slice(0, 8);
      if (!rows.length) { host.remove(); return; }
      loadSparks(rows.map(function (e) { return byBase[e.tk]; }));
      host.innerHTML = '<h2 class="gpd-h2">' + esc(t('earnings')) + '<small>' + esc(t('earnHint')) + '</small></h2>' + rail(rows.map(function (e) { return earnCard(e, byBase[e.tk]); }).join('')); fitRails();
    });
    return html;
  }

  function table(all) {
    var f = favs(), q = state.q.trim().toUpperCase();
    var rows = all.filter(function (r) {
      if (state.view === 'fav' && f.indexOf(r.base) < 0) return false;
      if (KINDS.indexOf(state.view) >= 0 && r.kind !== state.view) return false;
      return !q || r.base.indexOf(q) >= 0 || r.name.toUpperCase().indexOf(q) >= 0;
    });
    if (state.col) rows.sort(function (a, b) { var k = state.col; return ((b[k] || 0) - (a[k] || 0)) * (state.dir || 1); });
    if (state.sort === 'up') rows.sort(function (a, b) { return (b.chg || 0) - (a.chg || 0); });
    if (state.sort === 'dn') rows.sort(function (a, b) { return (a.chg || 0) - (b.chg || 0); });
    if (!rows.length) return '<div class="gpd-empty">' + esc(t('empty')) + '</div>';
    return '<div class="gpd-table" role="table"><div class="gpd-tr gpd-th" role="row"><span></span><span>' + esc(t('colMarket')) + '</span>' + th('px', 'colPrice') + th('chg', 'colChg') + th('vol', 'colVol') + th('lev', 'colLev') + '<span></span></div>'
      + rows.slice(0, state.limit).map(trow).join('') + '</div>' + moreBtn(rows.length);
  }
  /* The full list is drawn in steps of 60 rows: more come as you scroll down (16.12). */
  function moreBtn(n) { state.total = n; return n > state.limit ? '<button type="button" class="gpd-more" data-more>' + esc(t('more')) + ' · ' + (n - state.limit) + '</button>' : ''; }
  function trow(r) {
    return '<div class="gpd-tr" role="row" data-open="' + esc(r.sym) + '" tabindex="0">' + star(r) + '<span class="gpd-mk">' + ico(r) + '<span class="gpd-nm"><b>' + esc(r.base) + '</b><small>' + subOf(r) + '</small></span></span>'
      + '<span class="num">' + fmtPx(r.px) + '</span><span class="num">' + fmtChg(r.chg) + '</span><span class="num gpd-mu">' + fmtUsd(r.vol) + '</span><span>' + levBadge(r) + '</span><span class="gpd-tsides">' + sides(r) + '</span>' + (noteOf(r) ? '<span class="gpd-tnote">' + esc(noteOf(r).charAt(0).toUpperCase() + noteOf(r).slice(1)) + '</span>' : '') + '</div>';
  }
  function more() {
    if (!state.root || !(state.total > state.limit)) return;
    state.limit += STEP; render();
  }
  function watchMore() {
    if (state.io) state.io.disconnect();
    var b = state.root && state.root.querySelector('[data-more]'); if (!b || !('IntersectionObserver' in window)) return;
    state.io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) more(); }, { rootMargin: '600px 0px' });
    state.io.observe(b);
  }
  /* Live prices in the list: only the changed price and % cells are rewritten, the rows and logos stay (16.12). */
  function liveRows(by) {
    state.root.querySelectorAll('.gpd-tr[data-open]').forEach(function (el) {
      var r = by[el.dataset.open]; if (!r) return;
      var px = el.children[2], ch = el.children[3]; if (!px || !ch) return;
      var a = fmtPx(r.px); if (px.textContent !== a) { var prev = Number(px.dataset.px || 0); px.textContent = a; px.classList.remove('gpd-fl-up', 'gpd-fl-dn'); void px.offsetWidth; if (prev) px.classList.add(r.px >= prev ? 'gpd-fl-up' : 'gpd-fl-dn'); }
      px.dataset.px = r.px;
      var c = fmtChg(r.chg); if (ch.innerHTML !== c) ch.innerHTML = c;
    });
  }

  function th(k, label) { var on = state.col === k; return '<span><button type="button" class="gpd-sort' + (on ? ' on' : '') + '" data-col="' + k + '">' + esc(t(label)) + (on ? (state.dir > 0 ? ' ↓' : ' ↑') : '') + '</button></span>'; }
  function explainer() {
    var qs = [1, 2, 3, 4, 5, 6].map(function (i) { return '<details class="gpd-faq"><summary>' + esc(t('q' + i)) + '</summary><p>' + esc(t('a' + i)) + '</p></details>'; }).join('');
    return '<section class="gpd-explain" id="gpdWhat"><div class="gpd-panel"><h2 class="gpd-h2">' + esc(t('whatTitle')) + '</h2><p>' + esc(t('whatP1')) + '</p><p>' + esc(t('whatP2')) + '</p></div>'
      + '<div class="gpd-panel"><h2 class="gpd-h2">' + esc(t('faq')) + '</h2>' + qs + '</div></section>';
  }

  /* 29.12: the logos and the small charts of the first screen, loaded while another section is open (index.html gromWarmTrade), so Trade opens with them. */
  function prewarm() {
    ['BTC', 'ETH', 'HYPE', 'XYZ:SP500', 'XYZ:GOLD', 'XYZ:NVDA'].forEach(function (k) { logoWant(k, true); });
    var all = window.__gromHlQuotesReady || window.__gromHlActive ? markets() : []; if (!all.length) return 0;
    var o = overviewRows(all), rows = o.feat.concat(o.up, o.dn, o.active);
    loadSparks(rows); // the small charts too, one request for all
    rows.forEach(function (r) { logoWant(logoKey(logoCoin(r.coin || r.sym)), true); });
    return rows.length;
  }

  function render() {
    if (!state.root || state.mode !== 'discover') return;
    var ready = window.__gromHlQuotesReady || window.__gromHlActive;
    var all = ready ? markets() : [];
    if (!all.length) { state.root.innerHTML = '<div class="gpd-empty">' + esc(t('loading')) + '</div>'; return; }
    var focus = document.activeElement && document.activeElement.matches && document.activeElement.matches('[data-q]');
    state.n = all.length;
    var body = (state.view === 'overview' && !state.q) ? overview(all) : table(all);
    /* Keep the category strip where it was scrolled; move it only to bring a newly picked tab into view (16.12). */
    var oldCh = state.root.querySelector('.gpd-head .gpd-chips'), chX = oldCh ? oldCh.scrollLeft : 0;
    state.root.innerHTML = hero(all) + '<div class="gpd-body">' + body + '</div>';
    var ch = state.root.querySelector('.gpd-head .gpd-chips');
    if (ch) {
      ch.style.scrollBehavior = 'auto'; ch.scrollLeft = chX; void ch.scrollLeft; ch.style.scrollBehavior = '';
      if (state.chipView !== state.view) {
        state.chipView = state.view;
        var on = ch.querySelector('button.on');
        if (on) { var l = on.getBoundingClientRect().left - ch.getBoundingClientRect().left + ch.scrollLeft, r = l + on.offsetWidth; if (l < ch.scrollLeft) ch.scrollTo({ left: Math.max(0, l - 8), behavior: 'smooth' }); else if (r > ch.scrollLeft + ch.clientWidth) ch.scrollTo({ left: r - ch.clientWidth + 8, behavior: 'smooth' }); }
      }
    }
    fitRails(); watchMore();
    if (focus) { var inp = Array.prototype.filter.call(state.root.querySelectorAll('[data-q]'), function (x) { return x.offsetParent; })[0] || state.root.querySelector('[data-q]'); inp.focus(); inp.setSelectionRange(inp.value.length, inp.value.length); }
  }

  /* Page switches inside Perps start at the top. On a phone the page scrolls inside <main>, not the window (16.12). */
  function toTop() {
    try { if (typeof window.gromResetScroll === 'function') { window.gromResetScroll(); return; } } catch (_) {}
    window.scrollTo(0, 0); var m = document.querySelector('main'); if (m) m.scrollTop = 0;
  }
  /* A new category starts at the first row of its list, not in the middle of the old one (16.12). */
  function listTop() {
    var bar = state.root.querySelector('.gpd-head .gpd-bar'), body = state.root.querySelector('.gpd-body');
    if (!bar || !body) return;
    var d = body.getBoundingClientRect().top - bar.getBoundingClientRect().bottom;
    if (d >= 0) return;
    if (typeof window.gromScrollTo === 'function' && typeof window.gromScrollY === 'function') window.gromScrollTo(Math.max(0, window.gromScrollY() + d));
    else window.scrollBy(0, d);
  }
  function setMode(mode) {
    var sec = document.getElementById('page-futures'); if (!sec) return;
    state.mode = mode;
    clearTimeout(window.__gromPerpsBootT); document.documentElement.classList.remove('gpd-boot');
    sec.classList.toggle('gpd-discover', mode === 'discover');
    document.body.classList.toggle('gpd-discover-on', mode === 'discover');
    if (mode === 'discover') { render(); tick(); } else { clearInterval(state.timer); state.timer = 0; }
    if (state.mode !== state.shown) { state.shown = state.mode; toTop(); }
  }
  function tick() {
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      var sec = document.getElementById('page-futures');
      if (!sec || !sec.classList.contains('active') || state.mode !== 'discover') return;
      if (document.activeElement && document.activeElement.closest && document.activeElement.closest('.gpd-root details')) return;
      if (state.view === 'overview' && !state.q) {
        /* Live refresh of prices only, so open FAQ answers and scroll stay put. */
        var all = markets(), by = {}; all.forEach(function (r) { by[r.sym] = r; });
        /* Stock, index and other markets arrive after crypto: redraw once when the set grows (16.12). */
        if (all.length !== state.n) { render(); return; }
        state.root.querySelectorAll('[data-open]').forEach(function (el) {
          var r = by[el.dataset.open]; if (!r) return;
          var b = el.querySelector('footer b.num, .gpd-r b.num, b.gpd-tkp'); if (!b) return;
          var txt = fmtPx(r.px); if (b.textContent === txt) return;
          var prev = Number(b.dataset.px || 0); b.textContent = txt; b.dataset.px = r.px;
          b.classList.remove('gpd-fl-up', 'gpd-fl-dn'); void b.offsetWidth;
          if (prev) b.classList.add(r.px >= prev ? 'gpd-fl-up' : 'gpd-fl-dn');
        });
      } else {
        var all2 = markets(), by2 = {}; all2.forEach(function (r) { by2[r.sym] = r; });
        if (all2.length !== state.n) { render(); return; }
        liveRows(by2);
      }
    }, 3000);
  }

  function openMarket(sym, side) {
    var perp = document.querySelector('#tradeModeSwitch [data-trade-mode="perp"]');
    if (perp && !perp.classList.contains('active')) perp.click();
    setMode('trade');
    try { if (typeof window.setFuturesPair === 'function') window.setFuturesPair(sym, { warn: true }); } catch (e) { console.warn('[gpd] open', e); }
    toTop(); requestAnimationFrame(toTop);
    if (side) setTimeout(function () {
      var btn = document.querySelector('#page-futures .side-toggle button.' + (side === 'sell' ? 'sell' : 'buy'));
      if (btn) btn.click();
      /* On a phone the order form sits under the chart: bring it into view. The order itself is placed only by the user. */
      if (btn && window.innerWidth < 760) btn.scrollIntoView({ block: 'center', behavior: 'smooth' });
    }, 250);
  }

  function setHow(on) {
    state.how = !!on;
    state.root.querySelectorAll('.gpd-howpop').forEach(function (p) { p.hidden = !state.how; });
    state.root.querySelectorAll('[data-how]').forEach(function (x) { x.setAttribute('aria-expanded', String(state.how)); });
  }
  function onClick(e) {
    var b;
    if ((b = e.target.closest('[data-hint-ok]'))) { try { localStorage.setItem('grom_perps_hint_ok', '1'); } catch (_) {} setHow(false); state.root.querySelectorAll('.gpd-how.fresh').forEach(function (x) { x.classList.remove('fresh'); }); return; }
    if ((b = e.target.closest('[data-how]'))) { setHow(!state.how); return; }
    if ((b = e.target.closest('[data-arw]'))) { var rl = b.parentNode.querySelector('.gpd-rail'); if (rl) rl.scrollBy({ left: Number(b.dataset.arw) * (rl.clientWidth + 12), behavior: 'smooth' }); return; }
    if (state.how && !e.target.closest('.gpd-howw')) setHow(false);
    if ((b = e.target.closest('[data-fav]'))) { e.stopPropagation(); toggleFav(b.dataset.fav); render(); return; }
    if ((b = e.target.closest('[data-event]'))) {
      e.stopPropagation();
      try { history.pushState(null, '', '/predict?event=' + encodeURIComponent(b.dataset.event)); } catch (_) {}
      if (typeof window.show === 'function') window.show('predict');
      return;
    }
    if ((b = e.target.closest('[data-col]'))) { if (state.col === b.dataset.col) state.dir = -(state.dir || 1); else { state.col = b.dataset.col; state.dir = 1; } state.sort = ''; render(); return; }
    if ((b = e.target.closest('[data-more]'))) { more(); return; }
    if ((b = e.target.closest('[data-view]'))) { state.limit = STEP; state.view = b.dataset.view; state.sort = b.dataset.sort || ''; state.col = ''; render();
      if (b.closest('.gpd-panel, .gpd-sec')) state.root.scrollIntoView({ block: 'start', behavior: 'smooth' });
      else listTop();
      return; }
    if ((b = e.target.closest('[data-go="what"]'))) { state.how = false; var w = state.root.querySelector('#gpdWhat'); if (!w) { state.view = 'overview'; state.q = ''; render(); w = state.root.querySelector('#gpdWhat'); } w.scrollIntoView({ behavior: 'smooth' }); return; }
    if ((b = e.target.closest('[data-open]'))) openMarket(b.dataset.open, b.dataset.side);
  }

  function mount() {
    var sec = document.getElementById('page-futures');
    if (!sec) return;
    if (!state.root || !state.root.isConnected) {
      state.root = document.createElement('div');
      state.root.className = 'gpd-root';
      sec.insertBefore(state.root, sec.firstChild);
      state.root.addEventListener('click', onClick);
      state.root.addEventListener('scroll', function (e) { var w = e.target.closest && e.target.closest('.gpd-railw'); if (w) arrows(w); }, true);
      window.addEventListener('resize', function () { clearTimeout(state.rz); state.rz = setTimeout(fitRails, 120); });
      state.root.addEventListener('pointermove', function (e) { var c = e.target.closest && e.target.closest('.gpd-card'); if (!c) return; var r = c.getBoundingClientRect(); c.style.setProperty('--mx', (e.clientX - r.left) + 'px'); c.style.setProperty('--my', (e.clientY - r.top) + 'px'); });
      state.root.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.matches('[data-open]')) openMarket(e.target.dataset.open); });
      state.root.addEventListener('input', function (e) { if (e.target.matches('[data-q]')) { state.q = e.target.value; state.limit = STEP; render(); } });
      var title = sec.querySelector('h1.page-title');
      if (title && !title.querySelector('.gpd-back')) {
        var back = document.createElement('button');
        back.type = 'button'; back.className = 'gpd-back'; back.textContent = '← ' + t('back');
        back.addEventListener('click', function () { setMode('discover'); toTop(); });
        title.insertBefore(back, title.firstChild);
      }
    }
    /* Logos: start finding and preloading them as soon as the quotes are in, in either mode (17.12). */
    var wt = 0;
    (function warm() { if (markets().length) { warmLogos(); if (++wt < 4) setTimeout(warm, 6000); return; } if (++wt < 80) setTimeout(warm, 400); })();
    var wantsTrade = /[?&](pair|perp)=/.test(location.search) || !!window.__gromPerpLink; // /futures/btc opens BTC
    window.__gromPerpLink = '';
    setMode(wantsTrade ? 'trade' : 'discover');
    /* Quotes arrive after the desk boots: re-render until markets are in. */
    var tries = 0;
    (function wait() { if (state.mode !== 'discover') return; if (markets().length) { render(); return; } if (++tries < 40) setTimeout(wait, 500); })();
  }

  window.addEventListener('grom:route-change', function (e) { if (e.detail && e.detail.page === 'futures') mount(); else document.body.classList.remove('gpd-discover-on'); });
  if (document.getElementById('page-futures') && document.getElementById('page-futures').classList.contains('active')) mount();
  try {
    if (typeof window.futuresRowIcoHtml === 'function' && !window.futuresRowIcoHtml.__gpd) {
      var siteIco = window.futuresRowIcoHtml;
      var gpdIco = function (sym) {
        try {
          var c = logoCoin(sym), hit = c.indexOf('SPOT@') === 0 || (window.__hlCtx && window.__hlCtx[String(c).toUpperCase()]) || (window.__hlMarkets || []).some(function (m) { return m.sym === sym; });
          if (hit) return logoHtml(sym);
        } catch (_) {}
        return siteIco(sym);
      };
      gpdIco.__gpd = true;
      window.futuresRowIcoHtml = gpdIco;
    }
  } catch (_) {}
  window.gromPerpsDiscover = { prewarm: prewarm, setHead: function (h) { state.head = h === 'a' ? 'a' : 'b'; try { localStorage.setItem('grom_perps_head', state.head); } catch (_) {} render(); }, head: function () { return state.head; }, mount: mount, logo: logoHtml, logoSrcs: function (c) { return logoSrcs(logoKey(c)); }, badge: tfIcon, warmLogos: warmLogos, markets: markets, preIpoNote: preIpoNote, show: function () { setMode('discover'); }, trade: function () { setMode('trade'); } };
})();
