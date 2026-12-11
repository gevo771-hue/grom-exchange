/**
 * Live market data for the AI assistant (step 3).
 *
 * When a question is about prices, stocks or prediction markets, the coach route reads GROM's own feeds at question time
 * and adds a short "Live data" block to the prompt, so the model answers with real numbers instead of guessing:
 * - crypto: Hyperliquid perps (the same market data the Trade page uses), through GROM's /api/futures/hl/info proxy;
 * - stocks: GROM's /api/market/stocks list (price, 24h change, market cap);
 * - predictions: GROM's /api/market/predict (Polymarket odds) — search by the question's words, else the top markets.
 *
 * Read-only: nothing here can trade, sign or change anything. Each feed is cached for a short time so a busy chat does
 * not hit the site's own rate limits, and every call has a hard time limit; a feed that fails is left out (the prompt
 * then says that live data could not be read, and the model must not quote a price from memory).
 */

const CRYPTO_ALIASES = {
  BTC: ['btc', 'bitcoin', 'биткоин', 'биткоина', 'биткоину', 'биток', 'битка', 'биткойн', 'біткоїн', 'біткоін'],
  ETH: ['eth', 'ethereum', 'эфир', 'эфира', 'эфириум', 'эфириума', 'ефір', 'ефіріум', 'ether'],
  SOL: ['sol', 'solana', 'солана', 'соланы', 'солани'],
  BNB: ['bnb'],
  XRP: ['xrp', 'ripple', 'рипл'],
  DOGE: ['doge', 'dogecoin', 'доге', 'дожкоин', 'додж'],
  HYPE: ['hyperliquid'],
  ADA: ['ada', 'cardano', 'кардано'],
  AVAX: ['avax', 'avalanche'],
  LINK: ['chainlink'],
  SUI: ['sui'],
  TRX: ['trx', 'tron', 'трон'],
  LTC: ['ltc', 'litecoin', 'лайткоин'],
};

const STOCK_ALIASES = {
  AAPL: ['apple', 'эппл', 'эпл', 'аппл', 'епл'],
  TSLA: ['tesla', 'тесла', 'теслы', 'теслу'],
  NVDA: ['nvidia', 'нвидиа', 'нвидия', 'нвидии', 'нвідіа'],
  MSFT: ['microsoft', 'майкрософт', 'майкрософта'],
  AMZN: ['amazon', 'амазон', 'амазона'],
  GOOGL: ['google', 'alphabet', 'гугл', 'гугла'],
  META: ['facebook', 'фейсбук'],
  NFLX: ['netflix', 'нетфликс'],
  COIN: ['coinbase', 'коинбейс'],
  MSTR: ['microstrategy', 'микростратеджи', 'strategy'],
  AMD: ['amd'],
  PLTR: ['palantir', 'палантир'],
};

const PRICE_WORDS = /(цен|стоит|стоим|курс|котир|price|cost|worth|quote|сколько|скільки|ціна|вартість|funding|фандинг|open interest|растёт|растет|падает|упал|вырос|grow|pump|dump|movers|лидер)/i;
const STOCK_WORDS = /(акци|акцій|stock|share|xstock|equit|nasdaq|s&p|sp500|насдак|фондов)/i;
const CRYPTO_WORDS = /(крипт|crypto|coin|монет|токен|token|перп|perp|фьюч|futur|рынок|рынке|market)/i;
const PREDICT_WORDS = /(прогноз|предсказ|ставк|шанс|вероятн|коэффиц|polymarket|полимаркет|predict|prediction|odds|chance|probabilit|bet on|выбор|election|матч|match|кто выиграет|who will win)/i;

const STOP = new Set([
  'какой', 'какая', 'какие', 'каков', 'какова', 'сколько', 'сейчас', 'сегодня', 'будет', 'есть', 'ли', 'на', 'по', 'про',
  'что', 'это', 'как', 'для', 'или', 'ещё', 'еще', 'мне', 'тебе', 'шанс', 'шансы', 'прогноз', 'прогнозы', 'ставка',
  'ставки', 'вероятность', 'what', 'which', 'when', 'will', 'does', 'with', 'about', 'there', 'the', 'and', 'odds', 'chance',
  'chances', 'prediction', 'predictions', 'market', 'markets', 'polymarket', 'полимаркет', 'рынок', 'рынки', 'покажи', 'show',
  'привет', 'hello', 'please', 'пожалуйста', 'скажи', 'tell', 'current', 'текущий', 'текущие', 'кто', 'who', 'win',
  'выиграет', 'победит', 'grom', 'гром',
]);

function words(text) {
  return String(text || '').toLowerCase().match(/[a-zа-яёіїєґ0-9&]+/gi) || [];
}

/** What live data a question needs. Pure: no network. */
export function detectLiveIntent(message, history = []) {
  const text = String(message || '');
  const recent = Array.isArray(history) ? history.slice(-2).map(String).join(' ') : '';
  const w = new Set(words(text));
  const crypto = Object.keys(CRYPTO_ALIASES).filter((sym) => CRYPTO_ALIASES[sym].some((a) => w.has(a)));
  const stocks = Object.keys(STOCK_ALIASES).filter((sym) => STOCK_ALIASES[sym].some((a) => w.has(a)));
  /* Tickers typed in capitals (NVDA, TSLA, ETH): checked against the live lists later. */
  const tickers = [...new Set((text.match(/\b[A-Z][A-Z0-9]{1,5}\b/g) || []).filter((t) => !['GROM', 'USD', 'USDC', 'USDT', 'AI', 'OK', 'UI', 'API', 'NFT'].includes(t)))].slice(0, 6);
  const priceAsk = PRICE_WORDS.test(text);
  const stockAsk = STOCK_WORDS.test(text) || (!!stocks.length);
  const predictAsk = PREDICT_WORDS.test(text) || (PREDICT_WORDS.test(recent) && priceAsk);
  const cryptoGeneric = priceAsk && CRYPTO_WORDS.test(text) && !stockAsk && !predictAsk;
  return {
    crypto,
    stocks,
    tickers,
    stockAsk,
    cryptoGeneric,
    wantCrypto: !!crypto.length || cryptoGeneric || (!!tickers.length && priceAsk),
    wantStocks: stockAsk || (!!tickers.length && priceAsk),
    wantPredict: predictAsk,
    predictQuery: predictAsk ? predictSearchWords(text) : '',
  };
}

/** Up to four content words for a prediction-market search ("" → show the top markets). */
export function predictSearchWords(text) {
  return words(text)
    .filter((x) => x.length > 2 && !STOP.has(x) && !PREDICT_WORDS.test(x) && !/^\d+$/.test(x))
    .slice(0, 4)
    .join(' ');
}

const num = (x) => (Number.isFinite(Number(x)) ? Number(x) : null);
const round = (x, d = 2) => (x == null ? null : Number(Number(x).toFixed(d)));
function px(p) {
  const v = num(p);
  if (v == null) return null;
  if (v >= 1000) return round(v, 0);
  if (v >= 1) return round(v, 2);
  return Number(v.toPrecision(4));
}

/** Hyperliquid metaAndAssetCtxs → rows for the wanted coins (BTC/ETH/SOL when none named). */
export function pickCrypto(metaAndCtxs, intent, mids = null) {
  if (!Array.isArray(metaAndCtxs) || metaAndCtxs.length < 2) return [];
  const universe = metaAndCtxs[0]?.universe || [];
  const ctxs = metaAndCtxs[1] || [];
  const byName = new Map();
  universe.forEach((u, i) => { if (u?.name && ctxs[i] && !u.isDelisted) byName.set(String(u.name).toUpperCase(), ctxs[i]); });
  let want = [...intent.crypto, ...intent.tickers.filter((t) => byName.has(t) && !intent.stocks.includes(t))];
  want = [...new Set(want)].filter((s) => byName.has(s));
  if (!want.length && intent.cryptoGeneric) want = ['BTC', 'ETH', 'SOL'].filter((s) => byName.has(s));
  return want.slice(0, 5).map((s) => {
    const c = byName.get(s);
    /* allMids is the fresher price (cached 2 s by GROM); the asset contexts (24h base, funding, volume) may be older. */
    const mark = (mids && num(mids[s]) > 0 ? num(mids[s]) : null) ?? num(c.markPx) ?? num(c.midPx);
    const prev = num(c.prevDayPx);
    return {
      coin: s,
      priceUsd: px(mark),
      change24hPct: mark && prev ? round(((mark - prev) / prev) * 100, 2) : null,
      fundingHourlyPct: c.funding != null ? round(Number(c.funding) * 100, 4) : null,
      volume24hUsd: num(c.dayNtlVlm) != null ? Math.round(Number(c.dayNtlVlm)) : null,
    };
  }).filter((r) => r.priceUsd);
}

/** /api/market/stocks rows → the named stocks, else the largest five and the biggest movers. */
export function pickStocks(rows, intent) {
  const list = (Array.isArray(rows) ? rows : []).filter((r) => r && r.s && num(r.p) > 0);
  if (!list.length) return [];
  const bySym = new Map(list.map((r) => [String(r.s).toUpperCase(), r]));
  const want = [...new Set([...intent.stocks, ...intent.tickers])].filter((s) => bySym.has(s));
  const row = (r) => ({
    symbol: r.s,
    name: String(r.n || '').slice(0, 40),
    priceUsd: px(r.p),
    change24hPct: r.c == null ? null : round(r.c, 2),
    marketCapUsd: num(r.mc) ? Math.round(Number(r.mc)) : null,
    halted: r.h ? true : undefined,
  });
  if (want.length) return want.slice(0, 5).map((s) => row(bySym.get(s)));
  if (!intent.stockAsk) return [];
  const withCap = list.filter((r) => num(r.mc) > 0).sort((a, b) => b.mc - a.mc);
  const top = withCap.slice(0, 5);
  const movers = withCap.slice(0, 60).filter((r) => Number.isFinite(Number(r.c)))
    .sort((a, b) => Math.abs(b.c) - Math.abs(a.c)).filter((r) => !top.includes(r)).slice(0, 3);
  return [...top, ...movers].map(row);
}

/** /api/market/predict markets → short cards (question, leading outcomes with %, volume, end date). */
export function pickPredict(markets) {
  return (Array.isArray(markets) ? markets : []).slice(0, 5).map((m) => ({
    question: String(m.q || '').slice(0, 140),
    outcomes: (Array.isArray(m.rows) ? m.rows : []).slice(0, 3).map((r) => ({ name: String(r.n || '').slice(0, 40), pct: num(r.p) })),
    ...(m.match ? { match: m.match } : {}),
    volumeUsd: num(m.vol) ? Math.round(Number(m.vol)) : null,
    ends: m.ends || null,
    live: m.live ? true : undefined,
  })).filter((m) => m.question);
}

/** Locales to try for a prediction search: the query's own script first, then the UI locale, then English. */
export function predictSearchLocales(q, uiLoc = 'en') {
  const text = String(q || '');
  const list = [];
  if (/[а-яё]/i.test(text) || /[іїєґ]/i.test(text)) {
    if (/[іїєґ]/i.test(text)) list.push('uk');
    list.push('ru');
  }
  list.push(String(uiLoc || 'en').slice(0, 2).toLowerCase() || 'en', 'en');
  return [...new Set(list)].slice(0, 3);
}

function cache(ttlMs, { staleMs = 10 * 60_000 } = {}) {
  const store = new Map();
  return async (key, load, now) => {
    const hit = store.get(key);
    if (hit && now - hit.ts < ttlMs) return hit.value;
    try {
      const value = await load();
      store.set(key, { ts: now, value });
      if (store.size > 200) store.delete(store.keys().next().value);
      return value;
    } catch (err) {
      // A slow or failed read (e.g. a cold feed right after a restart) falls back to the
      // last good value for a few minutes rather than telling the user the data is gone.
      if (hit && now - hit.ts < staleMs) return hit.value;
      throw err;
    }
  };
}

const cryptoCache = cache(60_000);
const stocksCache = cache(60_000);
const predictCache = cache(60_000);

export function localBase() {
  const port = Number(process.env.GROM_BACKEND_PORT || 4000);
  return `http://127.0.0.1:${port}`;
}

async function fetchJsonDefault(url, { method = 'GET', body, timeoutMs = 2500 } = {}) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), timeoutMs);
  try {
    const resp = await fetch(url, {
      method,
      signal: ac.signal,
      headers: { accept: 'application/json', ...(body ? { 'content-type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!resp.ok) throw new Error(`http_${resp.status}`);
    return await resp.json();
  } finally {
    clearTimeout(t);
  }
}

/**
 * Reads the feeds a question needs. Returns null when the question needs none, else
 * { asOf, crypto?, stocks?, predictions?, unavailable[] }.
 */
export async function gatherLiveData(message, { history = [], lang = 'en', fetchJson = fetchJsonDefault, base = localBase(), now = Date.now } = {}) {
  const intent = detectLiveIntent(message, history);
  if (!intent.wantCrypto && !intent.wantStocks && !intent.wantPredict) return null;
  const out = { asOf: new Date(now()).toISOString(), unavailable: [] };
  const jobs = [];
  if (intent.wantCrypto) {
    jobs.push((async () => {
      try {
        const [data, mids] = await Promise.all([
          cryptoCache('hl', () => fetchJson(`${base}/api/futures/hl/info`, { method: 'POST', body: { type: 'metaAndAssetCtxs' } }), now()),
          fetchJson(`${base}/api/futures/hl/info`, { method: 'POST', body: { type: 'allMids' }, timeoutMs: 2000 }).catch(() => null),
        ]);
        const rows = pickCrypto(data, intent, mids);
        if (rows.length) out.crypto = rows;
        else if (intent.crypto.length || intent.cryptoGeneric) out.unavailable.push('crypto');
      } catch (_) { out.unavailable.push('crypto'); }
    })());
  }
  if (intent.wantStocks) {
    jobs.push((async () => {
      try {
        // The stocks universe can take several seconds on a cold start (same budget as instrument pages).
        const data = await stocksCache('stocks', () => fetchJson(`${base}/api/market/stocks`, { timeoutMs: 6000 }), now());
        const rows = pickStocks(data?.items, intent);
        if (rows.length) out.stocks = rows;
        else if (intent.stockAsk) out.unavailable.push('stocks');
      } catch (_) { out.unavailable.push('stocks'); }
    })());
  }
  if (intent.wantPredict) {
    jobs.push((async () => {
      const uiLoc = String(lang || 'en').slice(0, 2).toLowerCase();
      const q = intent.predictQuery;
      // Market search matches titles in the requested locale only, so search in the
      // language the question is written in first, then the site's language.
      const locales = q ? predictSearchLocales(q, uiLoc) : [uiLoc];
      let rows = [];
      let failed = 0;
      for (const loc of locales) {
        const url = `${base}/api/market/predict?limit=5&lang=${encodeURIComponent(loc)}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
        try {
          const data = await predictCache(`${loc}|${q}`, () => fetchJson(url, { timeoutMs: 5000 }), now());
          rows = pickPredict(data?.markets);
        } catch (_) { failed += 1; rows = []; }
        if (rows.length) break;
      }
      if (rows.length) out.predictions = { search: q || null, markets: rows };
      else if (q && failed < locales.length) out.predictions = { search: q, markets: [], note: 'no open market matched this search' };
      else out.unavailable.push('predictions');
    })());
  }
  await Promise.all(jobs);
  if (!out.crypto && !out.stocks && !out.predictions && !out.unavailable.length) return null;
  if (!out.unavailable.length) delete out.unavailable;
  return out;
}

export default gatherLiveData;
