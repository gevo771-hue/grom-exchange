/**
 * Admin analytics (owner, 28.11 «улучши админку»: трафик и источники, сделки и воронка, графики по дням).
 *
 * GET /api/admin/analytics?from=YYYY-MM-DD&to=YYYY-MM-DD&tz=Europe/Kiev → one payload for the panel:
 *   overview · daily series · funnel · traffic (sources, countries, devices, landing pages, sections) · swaps.
 *
 * Sources: site_pageviews (visits; source columns from migration 037, filled on the first view of a
 * browser session), users (new wallets), user_activity (swaps and their errors). Every query fails
 * soft: a missing column or table only empties its own block.
 */
import { visibleWalletSql } from './user-evidence.js';

const TZ_RE = /^[A-Za-z]+(?:\/[A-Za-z0-9_+\-]+){0,2}$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_SERIES_DAYS = 92;
const TZ_ALIASES = {
  'Europe/Kiev': 'Europe/Kyiv', 'Europe/Kyiv': 'Europe/Kiev',
  'Asia/Calcutta': 'Asia/Kolkata', 'Asia/Kolkata': 'Asia/Calcutta',
  'Asia/Saigon': 'Asia/Ho_Chi_Minh', 'Asia/Ho_Chi_Minh': 'Asia/Saigon',
};

const OK_STATUSES = ['filled', 'source_confirmed', 'confirmed', 'done', 'success', 'completed'];
const PENDING_STATUSES = ['bridging', 'submitted', 'pending'];
const ERROR_STATUSES = ['error', 'failed', 'fail'];
const DIAG_ACTIONS = ['probe', 'probe-canary', 'swap_simbolico_poc'];
const FUNNEL_PAGES = ['evt:wallet', 'evt:quote', 'evt:swap'];

const CHAIN_NAMES = {
  1: 'Ethereum', 10: 'Optimism', 56: 'BNB Chain', 137: 'Polygon', 143: 'Monad', 196: 'X Layer', 324: 'zkSync',
  999: 'HyperEVM', 4663: 'Robinhood Chain', 8453: 'Base', 9745: 'Plasma', 42161: 'Arbitrum', 43114: 'Avalanche',
  59144: 'Linea', 81457: 'Blast', 534352: 'Scroll', 728126428: 'TRON', 1151111081099710: 'Solana', 20000000000001: 'Bitcoin',
};

export const SWAP_ERROR_LABELS = {
  user_rejected: 'Отменил подпись в кошельке',
  insufficient_funds: 'Не хватило средств',
  quote_fail: 'Не получили котировку',
  quote_not_ready: 'Котировка не успела',
  fee_unavailable: 'Нет маршрута с комиссией GROM',
  route_rejected: 'LiFi отклонил запрос маршрута',
  tx_reverted: 'Транзакция отклонена сетью',
  wrong_network: 'Не та сеть в кошельке',
  wallet_no_confirm: 'Кошелёк не подтвердил',
  wallet_request_timeout: 'Кошелёк не ответил',
  wallet_relay_region_blocked: 'WalletConnect недоступен в регионе',
  network: 'Сеть / интернет',
  rate_limit: 'Лимит запросов',
  runtime_error: 'Ошибка на странице',
  swap_other: 'Другая ошибка свопа',
  unknown: 'Причина не определена',
};

const DEVICE_LABELS = { mobile: 'Телефон', tablet: 'Планшет', desktop: 'Компьютер' };

/* Order matters: AI assistants before Google (gemini.google.com). */
const SOURCE_RULES = [
  [/(^|\.)(chatgpt\.com|chat\.openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/, 'AI-ассистенты'],
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  [/(^|\.)yandex\.[a-z.]+$|(^|\.)ya\.ru$/, 'Яндекс'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)(brave\.com|search\.brave\.com)$/, 'Brave Search'],
  [/^t\.co$|(^|\.)(x\.com|twitter\.com)$/, 'X (Twitter)'],
  [/^t\.me$|(^|\.)(telegram\.org|telegram\.me)$/, 'Telegram'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)alternativeto\.net$/, 'AlternativeTo'],
  [/(^|\.)reddit\.com$/, 'Reddit'],
  [/(^|\.)(youtube\.com|youtu\.be)$/, 'YouTube'],
  [/(^|\.)(facebook\.com|fb\.com|instagram\.com|threads\.net)$/, 'Facebook / Instagram'],
  [/(^|\.)coingecko\.com$/, 'CoinGecko'],
  [/(^|\.)geckoterminal\.com$/, 'GeckoTerminal'],
  [/(^|\.)coinmarketcap\.com$/, 'CoinMarketCap'],
  [/(^|\.)dexscreener\.com$/, 'DEX Screener'],
];

const UTM_LABELS = {
  x: 'X (Twitter)', twitter: 'X (Twitter)', tw: 'X (Twitter)',
  telegram: 'Telegram', tg: 'Telegram',
  google: 'Google', bing: 'Bing', github: 'GitHub', reddit: 'Reddit', youtube: 'YouTube', alternativeto: 'AlternativeTo',
};

export const DIRECT_LABEL = 'Прямой заход / закладка';

/** Host of a referrer URL, or null for same-site / invalid. */
export function refHostOf(ref, selfHost = 'grom.exchange') {
  if (!ref) return null;
  try {
    const host = new URL(String(ref)).hostname.toLowerCase().replace(/^www\./, '');
    const self = String(selfHost || '').toLowerCase().replace(/^www\./, '');
    if (!host || host === self || host.endsWith('.' + self) || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return null;
    return host.slice(0, 120);
  } catch {
    return null;
  }
}

/** «Google», «X (Twitter)», «Telegram», … from utm_source first, then the referrer host. */
export function classifySource(refHost, utmSource) {
  const utm = String(utmSource || '').trim().toLowerCase();
  if (utm) return UTM_LABELS[utm] || utm.slice(0, 40);
  const host = String(refHost || '').trim().toLowerCase();
  if (!host) return DIRECT_LABEL;
  for (const [re, label] of SOURCE_RULES) if (re.test(host)) return label;
  return host;
}

export function deviceFromUa(ua) {
  const s = String(ua || '');
  if (/bot|crawl|spider|slurp|headless|lighthouse|preview/i.test(s)) return 'bot';
  if (/iPad|Tablet|PlayBook|Silk|(Android(?!.*Mobile))/i.test(s)) return 'tablet';
  if (/Mobi|iPhone|iPod|Android|Windows Phone/i.test(s)) return 'mobile';
  return 'desktop';
}

/** Cloudflare country header → ISO2 or null (XX = unknown, T1 = Tor). */
export function countryFromHeader(v) {
  const c = String(v || '').trim().toUpperCase();
  return /^[A-Z]{2}$/.test(c) && c !== 'XX' && c !== 'T1' ? c : null;
}

/** /swap/eth-to-sol (no query or hash), or null. */
export function cleanPath(p) {
  const s = String(p || '').trim();
  if (!s.startsWith('/')) return null;
  return s.split(/[?#]/)[0].slice(0, 160) || '/';
}

export function chainName(id) {
  const n = Number(id);
  if (!Number.isFinite(n) || n <= 0) return null;
  return CHAIN_NAMES[n] || `Сеть ${n}`;
}

function num(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** YYYY-MM-DD days from a to b inclusive (strings), at most MAX_SERIES_DAYS (the latest ones). */
export function dayList(fromDay, toDay) {
  const out = [];
  if (!DATE_RE.test(fromDay || '') || !DATE_RE.test(toDay || '')) return out;
  let t = Date.parse(fromDay + 'T00:00:00Z');
  const end = Date.parse(toDay + 'T00:00:00Z');
  while (t <= end && out.length < 2000) {
    out.push(new Date(t).toISOString().slice(0, 10));
    t += 86_400_000;
  }
  return out.slice(-MAX_SERIES_DAYS);
}

function addDays(day, n) {
  return new Date(Date.parse(day + 'T00:00:00Z') + n * 86_400_000).toISOString().slice(0, 10);
}

/** Today in the time zone, YYYY-MM-DD. */
export function todayIn(tz, now = Date.now()) {
  try {
    return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(now));
  } catch {
    return new Date(now).toISOString().slice(0, 10);
  }
}

const soft = (p, fallback) => p.then((r) => r).catch(() => fallback);

/**
 * What migration 040 (01.12) added, if it is applied: the owner's browsers (`own`) and the network
 * label of a visit (`net`). Without them every counter works as before.
 */
export async function trafficFeatures(query) {
  try {
    const { rows } = await query(
      `SELECT to_regclass('analytics_own_visitors') IS NOT NULL AS own,
              EXISTS (SELECT 1 FROM information_schema.columns
                       WHERE table_name = 'site_pageviews' AND column_name = 'net_hash') AS net`
    );
    return { own: rows[0]?.own === true, net: rows[0]?.net === true };
  } catch {
    return { own: false, net: false };
  }
}

/** « AND not one of the owner's browsers» for a site_pageviews query (empty when the table is missing). */
export function notOwnSql(on, table = 'site_pageviews') {
  return on
    ? ` AND NOT EXISTS (SELECT 1 FROM analytics_own_visitors own_v WHERE own_v.visitor_key = ${table}.visitor_key)`
    : '';
}
const EMPTY = { rows: [] };

/**
 * @param {Function} query  pg query(text, params)
 * @param {{ from?: string, to?: string, tz?: string, now?: number, epoch?: Date|null }} opts  from/to: YYYY-MM-DD in tz (inclusive);
 *   none = all time. epoch: admin start (migration 038) — nothing before it is counted.
 */
export async function adminAnalytics(query, { from = '', to = '', tz = 'UTC', now = Date.now(), epoch = null } = {}) {
  /* Postgres builds differ on renamed zones (Europe/Kiev ↔ Europe/Kyiv): take the first one it knows. */
  const want = TZ_RE.test(String(tz || '')) ? String(tz) : 'UTC';
  const candidates = [want, TZ_ALIASES[want], 'UTC'].filter(Boolean);
  let zone = 'UTC';
  try {
    const { rows } = await query('SELECT name FROM pg_timezone_names WHERE name = ANY($1::text[])', [candidates]);
    const known = new Set(rows.map((r) => r.name));
    zone = candidates.find((c) => known.has(c)) || 'UTC';
  } catch {
    zone = 'UTC';
  }
  const fromDay = DATE_RE.test(String(from || '')) ? String(from) : null;
  let toDay = DATE_RE.test(String(to || '')) ? String(to) : null;
  if (fromDay && toDay && toDay < fromDay) toDay = fromDay;

  /* Local-midnight bounds in the panel's time zone; an unknown zone falls back to UTC. */
  let lo = null;
  let hi = null;
  try {
    const { rows } = await query(
      `SELECT CASE WHEN $1::date IS NULL THEN NULL ELSE ($1::date)::timestamp AT TIME ZONE $3 END AS lo,
              CASE WHEN $2::date IS NULL THEN NULL ELSE (($2::date) + 1)::timestamp AT TIME ZONE $3 END AS hi`,
      [fromDay, toDay, zone]
    );
    lo = rows[0]?.lo || null;
    hi = rows[0]?.hi || null;
  } catch {
    zone = 'UTC';
    lo = fromDay ? new Date(fromDay + 'T00:00:00Z') : null;
    hi = toDay ? new Date(Date.parse(toDay + 'T00:00:00Z') + 86_400_000) : null;
  }
  /* «С чистого листа»: nothing before the admin start is counted, whatever period is picked. */
  const ep = epoch instanceof Date && !Number.isNaN(epoch.getTime()) ? epoch : null;
  if (ep && (!lo || new Date(lo) < ep)) lo = ep;
  const W = (col = 'created_at') => `${col} >= COALESCE($1::timestamptz, '-infinity'::timestamptz) AND ${col} < COALESCE($2::timestamptz, 'infinity'::timestamptz)`;
  const P = [lo, hi];
  const visA = visibleWalletSql('user_activity.wallet_address');
  const visU = visibleWalletSql('users.wallet_address');
  const okSql = `(COALESCE(status, '') NOT IN ('${ERROR_STATUSES.join("','")}'))`;
  const errSql = `(status IN ('${ERROR_STATUSES.join("','")}'))`;
  const notDiag = `action NOT IN ('${DIAG_ACTIONS.join("','")}')`;
  const usdSql = `(CASE WHEN detail->>'usd' ~ '^[0-9]+(\\.[0-9]+)?$' THEN (detail->>'usd')::numeric END)`;
  const dayExpr = (col = 'created_at') => `to_char((${col} AT TIME ZONE $3)::date, 'YYYY-MM-DD')`;
  /* Owner's browsers and the network label (migration 040, owner 01.12). */
  const feat = await trafficFeatures(query);
  const own = notOwnSql(feat.own);
  const netCols = feat.net
    ? `, COUNT(DISTINCT net_hash)::int AS networks, (COUNT(DISTINCT visitor_key) FILTER (WHERE net_hash IS NOT NULL))::int AS with_net`
    : '';

  const [
    visitsR, usersR, activeR, productsR, swapUsdR,
    dVisitsR, dUsersR, dSwapsR,
    funnelR, funnelSinceR,
    sourcesR, countriesR, devicesR, landingR, sectionsR, entriesR, entriesSinceR,
    statusR, swapWalletsR, pairsR, chainsR, errorsR,
    firstR, netSinceR, ownR,
  ] = await Promise.all([
    soft(query(`SELECT COUNT(DISTINCT visitor_key)::int AS visitors, COUNT(*)::int AS pageviews
                  FROM site_pageviews WHERE ${W()} AND page NOT LIKE 'evt:%'${own}`, P), EMPTY),
    soft(query(`SELECT COUNT(*) FILTER (WHERE ${W()})::int AS new_wallets,
                       COUNT(*) FILTER (WHERE created_at >= COALESCE($3::timestamptz, '-infinity'::timestamptz))::int AS total
                  FROM users WHERE ${visU}`, [lo, hi, ep]), EMPTY),
    soft(query(`SELECT COUNT(DISTINCT wallet_address)::int AS active
                  FROM user_activity WHERE ${W()} AND ${visA} AND ${notDiag}`, P), EMPTY),
    soft(query(`SELECT product,
                       COUNT(*) FILTER (WHERE ${okSql})::int AS ok,
                       COUNT(*) FILTER (WHERE ${errSql})::int AS errors
                  FROM user_activity WHERE ${W()} AND ${visA} AND ${notDiag} AND product <> 'auth'
                 GROUP BY product`, P), EMPTY),
    soft(query(`SELECT COALESCE(SUM(${usdSql}), 0)::float AS usd, COUNT(${usdSql})::int AS with_usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okSql} AND ${notDiag}`, P), EMPTY),

    soft(query(`SELECT ${dayExpr()} AS day, COUNT(DISTINCT visitor_key)::int AS visitors, COUNT(*)::int AS pageviews
                  FROM site_pageviews WHERE ${W()} AND page NOT LIKE 'evt:%'${own} GROUP BY 1`, [lo, hi, zone]), EMPTY),
    soft(query(`SELECT ${dayExpr()} AS day, COUNT(*)::int AS new_wallets
                  FROM users WHERE ${W()} AND ${visU} GROUP BY 1`, [lo, hi, zone]), EMPTY),
    soft(query(`SELECT ${dayExpr()} AS day,
                       COUNT(*) FILTER (WHERE ${okSql})::int AS swaps,
                       COUNT(*) FILTER (WHERE ${errSql})::int AS errors,
                       COALESCE(SUM(${usdSql}) FILTER (WHERE ${okSql}), 0)::float AS usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${notDiag} GROUP BY 1`, [lo, hi, zone]), EMPTY),

    soft(query(`SELECT page, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND page = ANY($3::text[])${own} GROUP BY page`, [lo, hi, FUNNEL_PAGES]), EMPTY),
    soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE page LIKE 'evt:%'`), EMPTY),

    soft(query(`SELECT ref_host, utm_source, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}
                 GROUP BY 1, 2`, P), EMPTY),
    soft(query(`SELECT country, COUNT(DISTINCT visitor_key)::int AS visitors${netCols}
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, P), EMPTY),
    soft(query(`SELECT device, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}
                 GROUP BY 1 ORDER BY 2 DESC`, P), EMPTY),
    soft(query(`SELECT path, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND path IS NOT NULL AND COALESCE(device, '') <> 'bot'${own}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, P), EMPTY),
    soft(query(`SELECT page, COUNT(*)::int AS views, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND page NOT LIKE 'evt:%'${own}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 12`, P), EMPTY),
    soft(query(`SELECT COUNT(DISTINCT visitor_key)::int AS visitors${netCols}
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}`, P), EMPTY),
    soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE is_entry`), EMPTY),

    soft(query(`SELECT COALESCE(status, '') AS status, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${notDiag} GROUP BY 1`, P), EMPTY),
    soft(query(`SELECT COUNT(DISTINCT wallet_address)::int AS wallets
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okSql} AND ${notDiag}`, P), EMPTY),
    soft(query(`SELECT UPPER(COALESCE(detail->>'from', asset, '?')) AS f, UPPER(COALESCE(detail->>'to', '?')) AS t,
                       COUNT(*)::int AS n, COALESCE(SUM(${usdSql}), 0)::float AS usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okSql} AND ${notDiag}
                 GROUP BY 1, 2 ORDER BY 3 DESC, 4 DESC LIMIT 10`, P), EMPTY),
    soft(query(`SELECT detail->>'fromChainId' AS fc, detail->>'toChainId' AS tc, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okSql} AND ${notDiag}
                 GROUP BY 1, 2`, P), EMPTY),
    soft(query(`SELECT COALESCE(NULLIF(detail->>'cause', ''), action) AS cause, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${errSql}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 8`, P), EMPTY),

    soft(query(`SELECT to_char((MIN(created_at) AT TIME ZONE $1)::date, 'YYYY-MM-DD') AS day FROM site_pageviews
                 WHERE created_at >= COALESCE($2::timestamptz, '-infinity'::timestamptz)`, [zone, ep]), EMPTY),
    feat.net ? soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE net_hash IS NOT NULL`), EMPTY) : EMPTY,
    feat.own ? soft(query(`SELECT COUNT(*)::int AS n FROM analytics_own_visitors`), EMPTY) : EMPTY,
  ]);

  /* ── daily series ── */
  const today = todayIn(zone, now);
  const seriesTo = toDay && toDay < today ? toDay : today;
  const epochDay = ep ? todayIn(zone, ep.getTime()) : null;
  let seriesFrom = fromDay || firstR.rows[0]?.day || epochDay || addDays(seriesTo, -29);
  if (epochDay && seriesFrom < epochDay) seriesFrom = epochDay;
  if (seriesFrom > seriesTo) seriesFrom = seriesTo;
  const days = dayList(seriesFrom, seriesTo);
  const byDay = new Map(days.map((d) => [d, { day: d, visitors: 0, pageviews: 0, newWallets: 0, swaps: 0, errors: 0, usd: 0 }]));
  for (const r of dVisitsR.rows) { const x = byDay.get(r.day); if (x) { x.visitors = num(r.visitors); x.pageviews = num(r.pageviews); } }
  for (const r of dUsersR.rows) { const x = byDay.get(r.day); if (x) x.newWallets = num(r.new_wallets); }
  for (const r of dSwapsR.rows) { const x = byDay.get(r.day); if (x) { x.swaps = num(r.swaps); x.errors = num(r.errors); x.usd = num(r.usd); } }

  /* ── overview ── */
  const products = {};
  for (const r of productsR.rows) products[r.product] = { ok: num(r.ok), errors: num(r.errors) };
  const visitors = num(visitsR.rows[0]?.visitors);

  /* ── funnel ── */
  const fv = Object.fromEntries(funnelR.rows.map((r) => [r.page, num(r.visitors)]));
  const funnel = {
    since: funnelSinceR.rows[0]?.since || null,
    steps: [
      { key: 'visit', label: 'Зашли на сайт', visitors },
      { key: 'wallet', label: 'Подключили кошелёк', visitors: fv['evt:wallet'] || 0 },
      { key: 'quote', label: 'Ввели сумму в свопе', visitors: fv['evt:quote'] || 0 },
      { key: 'swap', label: 'Сделали своп', visitors: fv['evt:swap'] || 0 },
    ],
  };

  /* ── traffic ── */
  const srcMap = new Map();
  for (const r of sourcesR.rows) {
    const label = classifySource(r.ref_host, r.utm_source);
    const cur = srcMap.get(label) || { source: label, visitors: 0, hosts: new Set() };
    cur.visitors += num(r.visitors);
    if (r.ref_host && !r.utm_source) cur.hosts.add(r.ref_host);
    srcMap.set(label, cur);
  }
  const sources = [...srcMap.values()]
    .map((s) => ({ source: s.source, visitors: s.visitors, hosts: [...s.hosts].slice(0, 4) }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 12);

  /* ── swaps ── */
  const st = { success: 0, pending: 0, errors: 0, other: 0 };
  for (const r of statusR.rows) {
    const s = String(r.status || '').toLowerCase();
    const n = num(r.n);
    if (ERROR_STATUSES.includes(s)) st.errors += n;
    else if (PENDING_STATUSES.includes(s)) st.pending += n;
    else if (OK_STATUSES.includes(s) || !s) st.success += n;
    else st.other += n;
  }
  const chainCount = new Map();
  let crossChain = 0;
  for (const r of chainsR.rows) {
    const n = num(r.n);
    const name = chainName(r.fc) || 'Не указана';
    chainCount.set(name, (chainCount.get(name) || 0) + n);
    if (r.fc && r.tc && String(r.fc) !== String(r.tc)) crossChain += n;
  }

  return {
    range: { from: fromDay, to: toDay, tz: zone, lo, hi, epoch: ep },
    overview: {
      visitors,
      pageviews: num(visitsR.rows[0]?.pageviews),
      newWallets: num(usersR.rows[0]?.new_wallets),
      totalWallets: num(usersR.rows[0]?.total),
      activeWallets: num(activeR.rows[0]?.active),
      swaps: products.swap?.ok || 0,
      swapErrors: products.swap?.errors || 0,
      swapUsd: num(swapUsdR.rows[0]?.usd),
      swapsWithUsd: num(swapUsdR.rows[0]?.with_usd),
      products,
    },
    daily: [...byDay.values()],
    funnel,
    traffic: {
      since: entriesSinceR.rows[0]?.since || null,
      entries: num(entriesR.rows[0]?.visitors),
      /* Different connections (network label, migration 040): counted only for visits that have it. */
      networks: feat.net ? { count: num(entriesR.rows[0]?.networks), visitors: num(entriesR.rows[0]?.with_net), since: netSinceR.rows[0]?.since || null } : null,
      /* Owner's browsers left out of every visit counter above and below. */
      ownBrowsers: feat.own ? num(ownR.rows[0]?.n) : null,
      sources,
      countries: countriesR.rows.map((r) => ({
        country: r.country || null,
        visitors: num(r.visitors),
        networks: feat.net ? num(r.networks) : null,
        withNet: feat.net ? num(r.with_net) : null,
      })),
      devices: devicesR.rows.map((r) => ({ device: r.device || null, label: DEVICE_LABELS[r.device] || 'Не определено', visitors: num(r.visitors) })),
      landing: landingR.rows.map((r) => ({ path: r.path, visitors: num(r.visitors) })),
      sections: sectionsR.rows.map((r) => ({ page: r.page, views: num(r.views), visitors: num(r.visitors) })),
    },
    swaps: {
      ...st,
      wallets: num(swapWalletsR.rows[0]?.wallets),
      usd: num(swapUsdR.rows[0]?.usd),
      withUsd: num(swapUsdR.rows[0]?.with_usd),
      crossChain,
      pairs: pairsR.rows.map((r) => ({ pair: `${r.f} → ${r.t}`, count: num(r.n), usd: num(r.usd) })),
      chains: [...chainCount.entries()].map(([chain, count]) => ({ chain, count })).sort((a, b) => b.count - a.count).slice(0, 10),
      errorCauses: errorsR.rows.map((r) => ({ cause: r.cause, label: SWAP_ERROR_LABELS[r.cause] || r.cause, count: num(r.n) })),
    },
  };
}
