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
import { visibleWalletSql, seenWalletsCte, ownWalletList, ACTIVITY_WALLET_SQL } from './user-evidence.js';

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
const GROM_FEE_RATE = 0.002;

const CHAIN_NAMES = {
  1: 'Ethereum', 10: 'Optimism', 56: 'BNB Chain', 137: 'Polygon', 143: 'Monad', 196: 'X Layer', 324: 'zkSync',
  999: 'HyperEVM', 4663: 'Robinhood Chain', 5042: 'Arc', 8453: 'Base', 9745: 'Plasma', 42161: 'Arbitrum', 43114: 'Avalanche',
  59144: 'Linea', 81457: 'Blast', 534352: 'Scroll', 728126428: 'TRON', 1151111081099710: 'Solana', 20000000000001: 'Bitcoin',
};

export const SWAP_ERROR_LABELS = {
  user_rejected: 'Отменил подпись в кошельке',
  insufficient_funds: 'Не хватило средств',
  quote_fail: 'Не получили котировку',
  sol_wallet_missing: 'Нет Solana-кошелька (нужен Phantom)',
  sim_revert: 'Проверка перед подписью: своп не пройдёт',
  quote_stale: 'Котировка устарела перед подписью',
  dest_mismatch: 'Адрес получения не совпал с кошельком',
  token_not_on_chain: 'Монеты нет в выбранной сети',
  safety_cap: 'Сработала защита суммы',
  quote_not_ready: 'Котировка не успела',
  fee_unavailable: 'Нет маршрута с комиссией GROM',
  route_rejected: 'LiFi отклонил запрос маршрута',
  tx_reverted: 'Транзакция отклонена сетью',
  wrong_network: 'Не та сеть в кошельке',
  wallet_no_confirm: 'Кошелёк не подтвердил',
  wallet_request_timeout: 'Кошелёк не ответил',
  wallet_relay_region_blocked: 'WalletConnect недоступен в регионе',
  network: 'Сеть / интернет',
  server_unavailable: 'Сервер не ответил',
  rate_limit: 'Лимит запросов',
  runtime_error: 'Ошибка на странице',
  swap_other: 'Другая ошибка свопа',
  unknown: 'Причина не определена',
};

const DEVICE_LABELS = { mobile: 'Телефон', tablet: 'Планшет', desktop: 'Компьютер' };

export const AI_LABEL = 'AI-ассистенты';
/* Owner 22.12: which assistant sent the visitor. Site host, phone app (android-app://…) and a bare utm_source word. */
const AI_RULES = [
  ['ChatGPT', /(^|\.)(chatgpt\.com|chat\.openai\.com)$|^com\.openai\.chatgpt$/, ['chatgpt', 'openai']],
  ['Claude', /(^|\.)claude\.(ai|com)$|^com\.anthropic\.claude$/, ['claude', 'anthropic']],
  ['Perplexity', /(^|\.)perplexity\.ai$|^ai\.perplexity\.app\.android$/, ['perplexity']],
  ['Gemini', /^(gemini|bard)\.google\.com$|^com\.google\.android\.apps\.bard$/, ['gemini']],
  ['Copilot', /^copilot\.(microsoft\.com|com|cloud\.microsoft)$|^com\.microsoft\.copilot$/, ['copilot']],
  ['Grok', /(^|\.)grok\.com$|^ai\.x\.grok$/, ['grok']],
  ['DeepSeek', /(^|\.)deepseek\.com$|^com\.deepseek\.chat$/, ['deepseek']],
  ['Meta AI', /(^|\.)meta\.ai$/, []],
  ['Mistral', /^chat\.mistral\.ai$/, ['mistral']],
  ['Kimi', /(^|\.)kimi\.(com|ai)$|^kimi\.moonshot\.cn$/, ['kimi']],
  ['Qwen', /^chat\.qwen\.ai$/, ['qwen']],
  ['Doubao', /(^|\.)doubao\.com$/, ['doubao']],
  ['You.com', /(^|\.)you\.com$/, []],
  ['Poe', /(^|\.)poe\.com$/, []],
];

const SOURCE_RULES = [
  [/(^|\.)google\.[a-z.]+$/, 'Google'],
  [/(^|\.)bing\.com$/, 'Bing'],
  /* Search only: yandex.exchange and other look-alike domains are not Yandex (owner 06.12). */
  [/(^|\.)yandex\.(ru|com|by|kz|ua|uz|az|am|ge|md|tj|tm|kg|ee|lv|lt|fr|eu|net|com\.tr|com\.am|com\.ge|co\.il)$|(^|\.)ya\.ru$/, 'Яндекс'],
  [/(^|\.)duckduckgo\.com$/, 'DuckDuckGo'],
  [/(^|\.)(brave\.com|search\.brave\.com)$/, 'Brave Search'],
  [/^t\.co$|(^|\.)(x\.com|twitter\.com)$/, 'X (Twitter)'],
  [/^t\.me$|(^|\.)(telegram\.org|telegram\.me)$/, 'Telegram'],
  [/(^|\.)github\.com$/, 'GitHub'],
  [/(^|\.)alternativeto\.net$/, 'AlternativeTo'],
  [/(^|\.)producthunt\.com$/, 'Product Hunt'],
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
  producthunt: 'Product Hunt', product_hunt: 'Product Hunt',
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

const hostOfUtm = (utm) => {
  const h = utm.replace(/^https?:\/\//, '').replace(/^www\./, '').split('/')[0];
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h) ? h : null;
};

/** «ChatGPT», «Claude», … or null. utm_source wins over the referrer, as in classifySource. */
export function aiAssistantOf(refHost, utmSource) {
  const utm = String(utmSource || '').trim().toLowerCase();
  const host = utm ? hostOfUtm(utm) : String(refHost || '').trim().toLowerCase();
  for (const [name, re, words] of AI_RULES) if ((host && re.test(host)) || (utm && words.includes(utm))) return name;
  return null;
}

/** «Google», «X (Twitter)», «Telegram», … from utm_source first, then the referrer host. */
export function classifySource(refHost, utmSource) {
  /* Before Google: gemini.google.com. */
  if (aiAssistantOf(refHost, utmSource)) return AI_LABEL;
  const utm = String(utmSource || '').trim().toLowerCase();
  if (utm) {
    if (UTM_LABELS[utm]) return UTM_LABELS[utm];
    /* utm_source=chatgpt.com (ChatGPT adds it to links) → same group as the referrer would be. */
    const uh = hostOfUtm(utm);
    if (uh) for (const [re, label] of SOURCE_RULES) if (re.test(uh)) return label;
    return utm.slice(0, 40);
  }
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
  if (!on) return '';
  /* 22.12: a browser that signed in with one of the owner's trading wallets is his too, for its whole history. */
  const own = ownWalletList();
  const byWallet = own.length
    ? ` AND NOT EXISTS (SELECT 1 FROM site_pageviews own_p WHERE own_p.visitor_key = ${table}.visitor_key
          AND lower(own_p.wallet_address) IN (${own.map((w) => `'${w}'`).join(', ')}))`
    : '';
  return ` AND NOT EXISTS (SELECT 1 FROM analytics_own_visitors own_v WHERE own_v.visitor_key = ${table}.visitor_key)${byWallet}`;
}
const EMPTY = { rows: [] };

/**
 * SQL conditions over user_activity rows shared by the analytics and the product funnels: success, a real error, a
 * cancel in the wallet, an unknown wallet answer, a repeated report, and a swap the server confirmed.
 */
export function activitySql() {
  const okSql = `(COALESCE(status, '') NOT IN ('${ERROR_STATUSES.join("','")}'))`;
  const errSql = `(status IN ('${ERROR_STATUSES.join("','")}'))`;
  /* 18.12: the server's own health checks (Jupiter, LI.FI, Squid, Earn, Gacha… records with source health_pulse)
   * are written under the product they watch, e.g. «Своп», but they are not anyone's deal: no wallet, no attempt.
   * They stay in «Здоровье» and the AI monitor and are left out of deals, errors and funnels. */
  const notDiag = `(action NOT IN ('${DIAG_ACTIONS.join("','")}') AND COALESCE(detail->>'source', '') <> 'health_pulse')`;
  /* Owner 06.12: a cancel in the wallet is the user's choice, and «no wallet answer in 20 s» is an unknown
   * result (the swap may land later) — neither is a site error. An unknown followed by a successful swap of the
   * same wallet within 30 min is that swap and is not counted at all. */
  const cancelSql = `(${errSql} AND (action = 'tx_rejected' OR detail->>'cause' = 'user_rejected'))`;
  const unknownBase = `(${errSql} AND (action = 'wallet_no_confirm' OR detail->>'cause' IN ('wallet_no_confirm', 'wallet_request_timeout')))`;
  const settledLater = `EXISTS (SELECT 1 FROM user_activity later
      WHERE later.product = user_activity.product AND lower(later.wallet_address) = lower(user_activity.wallet_address)
        AND later.created_at >= user_activity.created_at AND later.created_at < user_activity.created_at + INTERVAL '30 minutes'
        AND COALESCE(later.status, '') NOT IN ('${ERROR_STATUSES.join("','")}') AND later.action NOT IN ('${DIAG_ACTIONS.join("','")}'))`;
  /* Owner 11.12: one swap attempt can send the same failure twice (the 20 s watchdog and the swap's own catch,
   * same opId, milliseconds apart) — the repeat is not a second attempt. */
  const dupSql = `(${errSql} AND COALESCE(detail->>'opId', '') <> '' AND EXISTS (SELECT 1 FROM user_activity ua_first
      WHERE ua_first.product = user_activity.product AND ua_first.action = user_activity.action
        AND ua_first.detail->>'opId' = user_activity.detail->>'opId' AND ua_first.id < user_activity.id))`;
  const notDup = `NOT ${dupSql}`;
  const unknownSql = `(${unknownBase} AND NOT ${settledLater})`;
  const realErrSql = `(${errSql} AND NOT ${cancelSql} AND NOT ${unknownBase})`;
  /* Owner 27.12 («ошибок 1», список кошельков пуст): a failed attempt of a visitor without a wallet is nobody's deal.
   * The feed leaves it out (25.12), so the counters do too; it stays in the product funnels and in «Здоровье». */
  const noWalletErr = `(${errSql} AND tx_hash IS NULL AND COALESCE(wallet_address, '') = '' AND COALESCE(detail->>'sol_wallet', '') = '')`;
  /* Dollar amount: LI.FI's own figure for the sent side when the server has it, else the browser's estimate. */
  const usdSql = `(CASE WHEN detail->>'sentUsd' ~ '^[0-9]+(\\.[0-9]+)?$' THEN (detail->>'sentUsd')::numeric
                        WHEN detail->>'usd' ~ '^[0-9]+(\\.[0-9]+)?$' THEN (detail->>'usd')::numeric END)`;
  /* Owner 12.12: a swap record is the browser's message. It counts as a swap only when the server confirmed its
   * transaction: LI.FI DONE, a checked guest record, or the on-chain check (swap-tx-check.js). Records with no hash
   * or a hash that is not on chain stay apart as «без транзакции». Other products are unchanged. */
  const hashSql = `(tx_hash ~ '^(0x[0-9a-fA-F]{64}|[1-9A-HJ-NP-Za-km-z]{64,88})$')`;
  const verifiedSql = `COALESCE(product <> 'swap' OR (${hashSql} AND (detail->>'lifiStatus' = 'DONE'
      OR COALESCE(detail, '{}'::jsonb) ? 'guest_verified' OR detail->>'tx_check' = 'ok')), false)`;
  const okV = `(${okSql} AND ${verifiedSql})`;
  return { okSql, errSql, notDiag, cancelSql, unknownBase, settledLater, dupSql, notDup, unknownSql, realErrSql, usdSql, hashSql, verifiedSql, okV, noWalletErr };
}

/**
 * Period of the panel: the zone Postgres knows, local-midnight bounds (lo/hi) and the admin start (epoch, migration 038)
 * — nothing before it is counted. Shared by the analytics and the product funnels.
 */
export async function resolveRange(query, { from = '', to = '', tz = 'UTC', epoch = null } = {}) {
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
  return { zone, fromDay, toDay, lo, hi, ep };
}

/**
 * Owner 06.12: «похоже на ботов» — one page, no click or other action, no sign-in, no referrer; plus crawlers by
 * user agent. 30.12: also a visitor who opened several pages, touched nothing and never had an entry view: a browser
 * always sends the entry first, a scripted one skipped it. Only for visitors who came after entries are recorded.
 * `vis` CTE over site_pageviews in the period ($1/$2); join it to leave such visitors out.
 */
export function botVisitorsCte(W, own) {
  return `vis AS (
    SELECT visitor_key,
           (BOOL_OR(is_entry AND COALESCE(device, '') = 'bot')
            OR (COUNT(*) FILTER (WHERE page NOT LIKE 'evt:%') <= 1
                AND COUNT(*) FILTER (WHERE page LIKE 'evt:%') = 0
                AND NOT BOOL_OR(user_id IS NOT NULL OR wallet_address IS NOT NULL)
                AND NOT BOOL_OR(is_entry AND (ref_host IS NOT NULL OR utm_source IS NOT NULL)))
            OR (COUNT(*) FILTER (WHERE page LIKE 'evt:%') = 0
                AND NOT BOOL_OR(user_id IS NOT NULL OR wallet_address IS NOT NULL)
                AND visitor_key NOT IN (SELECT e.visitor_key FROM site_pageviews e WHERE e.is_entry AND e.visitor_key IS NOT NULL)
                AND MIN(created_at) > (SELECT MIN(e.created_at) FROM site_pageviews e WHERE e.is_entry))) AS bot
      FROM site_pageviews WHERE ${W()}${own}
     GROUP BY visitor_key)`;
}

/**
 * @param {Function} query  pg query(text, params)
 * @param {{ from?: string, to?: string, tz?: string, now?: number, epoch?: Date|null }} opts  from/to: YYYY-MM-DD in tz (inclusive);
 *   none = all time. epoch: admin start (migration 038) — nothing before it is counted.
 */
export async function adminAnalytics(query, { from = '', to = '', tz = 'UTC', now = Date.now(), epoch = null } = {}) {
  const { zone, fromDay, toDay, lo, hi, ep } = await resolveRange(query, { from, to, tz, epoch });
  const W = (col = 'created_at') => `${col} >= COALESCE($1::timestamptz, '-infinity'::timestamptz) AND ${col} < COALESCE($2::timestamptz, 'infinity'::timestamptz)`;
  const P = [lo, hi];
  const visA = visibleWalletSql(ACTIVITY_WALLET_SQL);
  const { okSql, notDiag, cancelSql, unknownBase, settledLater, notDup, unknownSql, realErrSql, usdSql, hashSql, verifiedSql, okV, noWalletErr } = activitySql();
  const checkingSql = `COALESCE(${hashSql} AND detail->>'tx_check' IS NULL, false)`;
  const dayExpr = (col = 'created_at') => `to_char((${col} AT TIME ZONE $3)::date, 'YYYY-MM-DD')`;
  /* Owner's browsers and the network label (migration 040, owner 01.12). */
  const feat = await trafficFeatures(query);
  const own = notOwnSql(feat.own);
  const visCte = botVisitorsCte(W, own);
  const human = (t = 'site_pageviews') => ` AND NOT EXISTS (SELECT 1 FROM vis WHERE vis.visitor_key = ${t}.visitor_key AND vis.bot)`;
  const netCols = feat.net
    ? `, COUNT(DISTINCT net_hash)::int AS networks, (COUNT(DISTINCT visitor_key) FILTER (WHERE net_hash IS NOT NULL))::int AS with_net`
    : '';

  const [
    visitsR, usersR, activeR, productsR, swapUsdR,
    dVisitsR, dUsersR, dSwapsR,
    funnelR, funnelSinceR,
    sourcesR, countriesR, devicesR, landingR, sectionsR, entriesR, entriesSinceR,
    statusR, swapWalletsR, pairsR, chainsR, errorsR,
    firstR, netSinceR, ownR, botCountriesR, feeR,
  ] = await Promise.all([
    soft(query(`WITH ${visCte}
                SELECT COUNT(DISTINCT site_pageviews.visitor_key) FILTER (WHERE NOT vis.bot)::int AS visitors,
                       COUNT(*) FILTER (WHERE NOT vis.bot)::int AS pageviews,
                       COUNT(DISTINCT site_pageviews.visitor_key) FILTER (WHERE vis.bot)::int AS bots
                  FROM site_pageviews JOIN vis ON vis.visitor_key = site_pageviews.visitor_key
                 WHERE ${W('site_pageviews.created_at')} AND page NOT LIKE 'evt:%'${own}`, P), EMPTY),
    /* New = first seen in the period; total = every wallet seen since the admin start (account rows and
     * activity-only wallets, once each) — so «активные» can never exceed «всего» (owner 06.12). */
    soft(query(`WITH ${seenWalletsCte()}
                SELECT COUNT(*) FILTER (WHERE ${W('first_seen')})::int AS new_wallets,
                       COUNT(*) FILTER (WHERE last_seen >= COALESCE($3::timestamptz, '-infinity'::timestamptz))::int AS total
                  FROM seen`, [lo, hi, ep]), EMPTY),
    soft(query(`SELECT COUNT(DISTINCT lower(wallet_address))::int AS active
                  FROM user_activity WHERE ${W()} AND ${visA} AND ${notDiag}
                   AND COALESCE(wallet_address, '') <> '' AND product <> 'system'`, P), EMPTY),
    soft(query(`SELECT product,
                       COUNT(*) FILTER (WHERE ${okV})::int AS ok,
                       COUNT(*) FILTER (WHERE ${realErrSql})::int AS errors,
                       COUNT(*) FILTER (WHERE ${cancelSql})::int AS cancelled,
                       COUNT(*) FILTER (WHERE ${unknownSql})::int AS unknown,
                       COUNT(*) FILTER (WHERE ${okSql} AND NOT ${verifiedSql} AND NOT ${checkingSql})::int AS unverified,
                       COALESCE(SUM(${usdSql}) FILTER (WHERE ${okV}), 0)::float AS usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND ${notDiag} AND ${notDup} AND NOT ${noWalletErr} AND product NOT IN ('auth', 'system')
                 GROUP BY product`, P), EMPTY),
    soft(query(`SELECT COALESCE(SUM(${usdSql}), 0)::float AS usd, COUNT(${usdSql})::int AS with_usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okV} AND ${notDiag}`, P), EMPTY),

    soft(query(`WITH ${visCte}
                SELECT ${dayExpr()} AS day, COUNT(DISTINCT visitor_key)::int AS visitors, COUNT(*)::int AS pageviews
                  FROM site_pageviews WHERE ${W()} AND page NOT LIKE 'evt:%'${own}${human()} GROUP BY 1`, [lo, hi, zone]), EMPTY),
    soft(query(`WITH ${seenWalletsCte()}
                SELECT ${dayExpr('first_seen')} AS day, COUNT(*)::int AS new_wallets
                  FROM seen WHERE ${W('first_seen')} GROUP BY 1`, [lo, hi, zone]), EMPTY),
    soft(query(`SELECT ${dayExpr()} AS day,
                       COUNT(*) FILTER (WHERE ${okV})::int AS swaps,
                       COUNT(*) FILTER (WHERE ${realErrSql})::int AS errors,
                       COALESCE(SUM(${usdSql}) FILTER (WHERE ${okV}), 0)::float AS usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${notDiag} AND ${notDup} AND NOT ${noWalletErr} GROUP BY 1`, [lo, hi, zone]), EMPTY),

    soft(query(`SELECT page, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND page = ANY($3::text[])${own} GROUP BY page`, [lo, hi, FUNNEL_PAGES]), EMPTY),
    soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE page LIKE 'evt:%'`), EMPTY),

    soft(query(`WITH ${visCte}
                SELECT ref_host, utm_source, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}${human()}
                 GROUP BY 1, 2`, P), EMPTY),
    soft(query(`WITH ${visCte}
                SELECT country, COUNT(DISTINCT visitor_key)::int AS visitors${netCols}
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}${human()}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, P), EMPTY),
    soft(query(`WITH ${visCte}
                SELECT device, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}${human()}
                 GROUP BY 1 ORDER BY 2 DESC`, P), EMPTY),
    soft(query(`WITH ${visCte}
                SELECT path, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND is_entry AND path IS NOT NULL AND COALESCE(device, '') <> 'bot'${own}${human()}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 15`, P), EMPTY),
    soft(query(`WITH ${visCte}
                SELECT page, COUNT(*)::int AS views, COUNT(DISTINCT visitor_key)::int AS visitors
                  FROM site_pageviews WHERE ${W()} AND page NOT LIKE 'evt:%'${own}${human()}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 12`, P), EMPTY),
    soft(query(`WITH ${visCte}
                SELECT COUNT(DISTINCT visitor_key)::int AS visitors${netCols}
                  FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(device, '') <> 'bot'${own}${human()}`, P), EMPTY),
    soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE is_entry`), EMPTY),

    soft(query(`SELECT CASE WHEN ${cancelSql} THEN 'cancelled'
                            WHEN ${unknownBase} THEN (CASE WHEN ${settledLater} THEN 'settled' ELSE 'unknown' END)
                            WHEN ${okSql} AND NOT ${verifiedSql} THEN (CASE WHEN ${checkingSql} THEN 'checking' ELSE 'unverified' END)
                            ELSE COALESCE(status, '') END AS status, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${notDiag} AND ${notDup} AND NOT ${noWalletErr} GROUP BY 1`, P), EMPTY),
    soft(query(`SELECT COUNT(DISTINCT wallet_address)::int AS wallets
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okV} AND ${notDiag}`, P), EMPTY),
    soft(query(`SELECT UPPER(COALESCE(detail->>'from', asset, '?')) AS f, UPPER(COALESCE(detail->>'to', '?')) AS t,
                       COUNT(*)::int AS n, COALESCE(SUM(${usdSql}), 0)::float AS usd
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okV} AND ${notDiag}
                 GROUP BY 1, 2 ORDER BY 3 DESC, 4 DESC LIMIT 10`, P), EMPTY),
    soft(query(`SELECT detail->>'fromChainId' AS fc, detail->>'toChainId' AS tc, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${okV} AND ${notDiag}
                 GROUP BY 1, 2`, P), EMPTY),
    soft(query(`SELECT COALESCE(NULLIF(detail->>'cause', ''), action) AS cause, COUNT(*)::int AS n
                  FROM user_activity WHERE ${W()} AND ${visA} AND product = 'swap' AND ${realErrSql} AND ${notDiag} AND ${notDup} AND NOT ${noWalletErr}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 8`, P), EMPTY),

    soft(query(`SELECT to_char((MIN(created_at) AT TIME ZONE $1)::date, 'YYYY-MM-DD') AS day FROM site_pageviews
                 WHERE created_at >= COALESCE($2::timestamptz, '-infinity'::timestamptz)`, [zone, ep]), EMPTY),
    feat.net ? soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE net_hash IS NOT NULL`), EMPTY) : EMPTY,
    feat.own ? soft(query(`SELECT COUNT(*)::int AS n FROM analytics_own_visitors`), EMPTY) : EMPTY,
    soft(query(`WITH ${visCte}
                SELECT country, COUNT(DISTINCT site_pageviews.visitor_key)::int AS visitors
                  FROM site_pageviews JOIN vis ON vis.visitor_key = site_pageviews.visitor_key AND vis.bot
                 WHERE ${W('site_pageviews.created_at')} AND is_entry${own}
                 GROUP BY 1 ORDER BY 2 DESC LIMIT 5`, P), EMPTY),
    /* Confirmed GROM fee from the fills ledger (integrator fee evidence), not from client reports. */
    soft(query(`SELECT COALESCE(SUM(fee_usd), 0)::float AS fee, COUNT(*)::int AS n
                  FROM dimension_fills WHERE status = 'confirmed' AND ${W('executed_at')}`, P), EMPTY),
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
  for (const r of productsR.rows) {
    products[r.product] = { ok: num(r.ok), errors: num(r.errors), cancelled: num(r.cancelled), unknown: num(r.unknown), unverified: num(r.unverified), usd: num(r.usd) };
  }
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
    const cur = srcMap.get(label) || { source: label, visitors: 0, hosts: new Set(), ai: new Map() };
    cur.visitors += num(r.visitors);
    const ai = aiAssistantOf(r.ref_host, r.utm_source);
    if (ai) cur.ai.set(ai, (cur.ai.get(ai) || 0) + num(r.visitors));
    if (r.ref_host && !r.utm_source) cur.hosts.add(r.ref_host);
    srcMap.set(label, cur);
  }
  const sources = [...srcMap.values()]
    .map((s) => ({ source: s.source, visitors: s.visitors, hosts: [...s.hosts].slice(0, 4),
      ...(s.ai.size ? { ai: [...s.ai].map(([name, visitors]) => ({ name, visitors })).sort((a, b) => b.visitors - a.visitors) } : {}) }))
    .sort((a, b) => b.visitors - a.visitors)
    .slice(0, 12);

  /* ── swaps ── */
  const st = { success: 0, pending: 0, errors: 0, cancelled: 0, unknown: 0, unverified: 0, checking: 0, other: 0 };
  for (const r of statusR.rows) {
    const s = String(r.status || '').toLowerCase();
    const n = num(r.n);
    if (s === 'cancelled') st.cancelled += n;
    else if (s === 'unknown') st.unknown += n;
    else if (s === 'settled') continue;
    else if (s === 'unverified') st.unverified += n;
    else if (s === 'checking') { st.checking += n; st.pending += n; }
    else if (ERROR_STATUSES.includes(s)) st.errors += n;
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
      bots: num(visitsR.rows[0]?.bots),
      swaps: products.swap?.ok || 0,
      swapErrors: products.swap?.errors || 0,
      swapCancelled: products.swap?.cancelled || 0,
      swapUnknown: products.swap?.unknown || 0,
      swapUnverified: products.swap?.unverified || 0,
      swapUsd: num(swapUsdR.rows[0]?.usd),
      swapsWithUsd: num(swapUsdR.rows[0]?.with_usd),
      /* GROM's fee is 0.20 % on swaps and Earn deposits (mandatory, verified before signing): an estimate from
       * the dollar volume that is known; Gacha pays no GROM fee here. */
      feeUsd: Math.round((num(swapUsdR.rows[0]?.usd) + (products.earn?.usd || 0)) * GROM_FEE_RATE * 100) / 100,
      feeRate: GROM_FEE_RATE,
      feeConfirmedUsd: num(feeR.rows[0]?.fee),
      feeConfirmedFills: num(feeR.rows[0]?.n),
      products,
    },
    daily: [...byDay.values()],
    funnel,
    traffic: {
      since: entriesSinceR.rows[0]?.since || null,
      /* Visitors that look like bots (one page, no action, no referrer, or a crawler) — left out of every
       * traffic number; their top countries are shown separately (owner 06.12). */
      bots: { visitors: num(visitsR.rows[0]?.bots), countries: botCountriesR.rows.map((r) => ({ country: r.country || null, visitors: num(r.visitors) })) },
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
