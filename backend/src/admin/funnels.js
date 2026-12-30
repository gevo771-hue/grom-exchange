/**
 * Product funnels (owner 16.12: «почему нет сделок вообще на бирже» → «Сделай воронку» → «Это сделай на все продукты»).
 *
 * GET /api/admin/funnels?from&to&tz → for swap, stocks, predictions, futures (with spot), Earn, Gacha and the card purchase
 * («Купить» tab, owner 20.12 «добавь Воронки … что бы мы смогли отследить какой спрос есть на фиат»):
 *   steps from opening the section to a sent deal, where people drop off (the browser's step events and the
 *   server's error records), the deals the server confirmed, and which traffic sources reach each step.
 *
 * Data: site_pageviews only — the section views every browser already sends, plus anonymous step events
 * `evt:f:<product>:<step>` (once per browser session). No new table, no wallet addresses, no third-party
 * scripts. Before the step events existed, a section view, a signed-in view and the old swap events
 * (evt:quote, evt:swap) still give the first steps. Every query fails soft: a failure only empties its block.
 */
import { resolveRange, botVisitorsCte, activitySql, trafficFeatures, notOwnSql, classifySource, SWAP_ERROR_LABELS } from './analytics.js';
import { visibleWalletSql, ACTIVITY_WALLET_SQL } from './user-evidence.js';

/** Steps the browser may send (index.html gromFunnel); main steps first, then drop-off reasons. */
export const FUNNEL_STEP_KEYS = ['wallet', 'amount', 'quote', 'click', 'done', 'quote_fail', 'cancel', 'noconfirm', 'nofunds', 'nomargin', 'notlive', 'fail', 'deposit', 'open', 'copy', 'alt'];

/** Per product: section pages, user_activity products, main steps in order, drop-off reasons shown. */
export const FUNNEL_PRODUCTS = [
  {
    key: 'swap', label: 'Своп', pages: ['dashboard'], activity: ['swap'],
    /* Owner 16.12: amount and quote come before the wallet — a quote shows without a connected wallet. */
    steps: [['open', 'Открыли своп'], ['amount', 'Ввели сумму'], ['quote', 'Получили котировку'], ['wallet', 'Кошелёк подключён'], ['click', 'Нажали «Обменять»'], ['done', 'Своп отправлен']],
    drops: ['quote_fail', 'cancel', 'noconfirm', 'nofunds', 'fail'],
  },
  {
    key: 'stocks', label: 'Акции', pages: ['xstocks'], activity: ['xstocks'],
    steps: [['open', 'Открыли акции'], ['wallet', 'Кошелёк подключён'], ['amount', 'Ввели сумму'], ['quote', 'Получили цену'], ['click', 'Нажали «Купить» или «Продать»'], ['done', 'Сделка отправлена']],
    drops: ['nofunds', 'quote_fail', 'cancel', 'noconfirm', 'fail'],
  },
  {
    key: 'predict', label: 'Прогнозы', pages: ['predict'], activity: ['predict'],
    steps: [['open', 'Открыли прогнозы'], ['amount', 'Выбрали исход'], ['wallet', 'Кошелёк подключён'], ['click', 'Подтвердили ставку'], ['done', 'Ставка принята']],
    drops: ['notlive', 'nofunds', 'cancel', 'noconfirm', 'fail'],
  },
  {
    key: 'futures', label: 'Фьючерсы и спот', pages: ['futures'], activity: ['futures', 'spot'],
    steps: [['open', 'Открыли фьючерсы'], ['wallet', 'Кошелёк подключён'], ['amount', 'Ввели размер'], ['click', 'Нажали «Купить» или «Продать»'], ['done', 'Ордер принят']],
    drops: ['nofunds', 'nomargin', 'cancel', 'fail'],
    extra: ['deposit'],
  },
  {
    key: 'earn', label: 'Earn', pages: ['earn'], activity: ['earn'],
    steps: [['open', 'Открыли Earn'], ['wallet', 'Кошелёк подключён'], ['amount', 'Открыли форму вклада'], ['quote', 'Получили расчёт'], ['click', 'Подтвердили'], ['done', 'Вклад отправлен']],
    drops: ['quote_fail', 'cancel', 'noconfirm', 'fail'],
  },
  {
    key: 'gacha', label: 'Gacha', pages: ['packs', 'gacha'], activity: ['gacha'],
    steps: [['open', 'Открыли Gacha'], ['amount', 'Выбрали пак'], ['wallet', 'Кошелёк подключён'], ['click', 'Нажали «Купить»'], ['done', 'Получили карту']],
    drops: ['nofunds', 'cancel', 'fail'],
  },
  {
    /* Card purchase (20.12): a tab inside the swap card, so «opened» is its own step event, not a section view.
     * The payment happens on the provider's site — GROM cannot see whether it went through (offsite). */
    key: 'fiat', label: 'Покупка картой', pages: [], activity: [], offsite: true,
    steps: [['open', 'Открыли «Купить»'], ['amount', 'Выбрали сеть и монету'], ['click', 'Перешли к оплате картой']],
    drops: [],
    extra: ['wallet', 'copy', 'alt'],
  },
];

/** Card purchase: networks of the «Купить» tab (evt:fb:<net>:<coin>). */
export const FIAT_NETS = { eth: 'Ethereum', trx: 'Tron', sol: 'Solana', pol: 'Polygon', base: 'Base', bsc: 'BNB Chain', arb: 'Arbitrum', op: 'Optimism', avax: 'Avalanche', btc: 'Bitcoin' };

export const DROP_LABELS = {
  quote_fail: 'Котировка не пришла',
  cancel: 'Отменили в кошельке',
  noconfirm: 'Кошелёк не ответил',
  nofunds: 'Не хватило средств',
  nomargin: 'Не хватило маржи',
  notlive: 'Торговля по рынку недоступна',
  fail: 'Ошибка при сделке',
  deposit: 'Пополнили торговый счёт',
  wallet: 'С подключённым кошельком',
  copy: 'Скопировали адрес',
  alt: 'Открыли запасной сервис',
};

const CAUSE_LABELS = {
  ...SWAP_ERROR_LABELS,
  predict_poly: 'Сбой ставки',
  hl_order: 'Ордер не прошёл',
  spot_order: 'Спот-ордер не прошёл',
  xstocks: 'Сбой сделки с акцией',
  siwe_other: 'Сбой входа',
};

/* Records that are about the site, not a deal: health checks, slow pages, stale data, translations. */
const NON_DEAL_CAUSES = ['diagnostic_probe', 'ui_lag', 'markets_stale', 'i18n_drift', 'health_api_slow', 'health_db', 'health_redis',
  'health_prices', 'health_hl', 'health_eventloop', 'health_memory'];
const NON_DEAL_ACTIONS = ['health_api', 'health_api_slow', 'ui_lag', 'xstocks_catalog_slow', 'xstocks_soon_stuck', 'markets_stale'];

export const UNKNOWN_SOURCE = 'Источник не записан';

const EMPTY = { rows: [] };
const soft = (p) => p.then((r) => r).catch(() => EMPTY);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const lit = (s) => `'${String(s).replace(/'/g, "''")}'`;

/** SQL: product key of a site_pageviews row (section view or step event), else NULL. */
function productExpr() {
  const pageCases = FUNNEL_PRODUCTS.filter((p) => p.pages.length)
    .map((p) => `WHEN page IN (${p.pages.map(lit).join(', ')}) THEN ${lit(p.key)}`).join(' ');
  const keys = FUNNEL_PRODUCTS.map((p) => lit(p.key)).join(', ');
  return `(CASE WHEN page LIKE 'evt:f:%' AND split_part(page, ':', 3) IN (${keys}) THEN split_part(page, ':', 3)
                WHEN page IN ('evt:quote', 'evt:swap') THEN 'swap' ${pageCases} END)`;
}

/** SQL: step of that row. A section view while signed in counts as «кошелёк подключён» (data before 16.12). */
function stepExpr() {
  return `(CASE WHEN page LIKE 'evt:f:%' THEN split_part(page, ':', 4)
                WHEN page = 'evt:quote' THEN 'amount'
                WHEN page = 'evt:swap' THEN 'done'
                WHEN user_id IS NOT NULL OR wallet_address IS NOT NULL THEN 'wallet'
                ELSE 'open' END)`;
}

/**
 * SQL: rank of a main step within its product (0 = opened); reasons get NULL. Steps count everyone who got at least
 * that far. «Кошелёк подключён» is apart: the order of picking and connecting differs, so it counts those who
 * connected or pressed the trade button (which needs a wallet), among those who reached the step before it,
 * so the wallet step is never larger than the one above it.
 */
function rankExpr() {
  const parts = [];
  for (const p of FUNNEL_PRODUCTS) {
    p.steps.forEach(([k], i) => { if (i > 0 && k !== 'wallet') parts.push(`WHEN product = ${lit(p.key)} AND step = ${lit(k)} THEN ${i}`); });
  }
  return `(CASE WHEN step = 'open' THEN 0 ${parts.join(' ')} ELSE NULL END)`;
}

/** Campaigns of the period for one product: everyone who came, then opened → entered an amount → sent a deal. */
export function campaignRows(rows, product) {
  const all = new Map();
  for (const r of rows || []) {
    const name = String(r.campaign || '').slice(0, 100);
    if (!name) continue;
    const cur = all.get(name) || { campaign: name, source: r.source || null, visitors: num(r.visitors), opened: 0, amount: 0, done: 0 };
    if (r.product === product) { cur.opened += num(r.opened); cur.amount += num(r.amount); cur.done += num(r.done); }
    all.set(name, cur);
  }
  return [...all.values()].sort((a, b) => b.visitors - a.visitors || b.done - a.done || a.campaign.localeCompare(b.campaign)).slice(0, 12);
}

export async function adminFunnels(query, { from = '', to = '', tz = 'UTC', epoch = null } = {}) {
  const { zone, fromDay, toDay, lo: askedLo, hi, ep } = await resolveRange(query, { from, to, tz, epoch });
  /* 22.12: the detailed steps exist only since `since`; section views are older. Every step is counted over the same
   * period, so «Открыли» never includes days when «Ввели сумму» could not be recorded. */
  const sinceR = await soft(query(`SELECT MIN(created_at) AS since FROM site_pageviews WHERE page LIKE 'evt:f:%'`));
  const since = sinceR.rows[0]?.since || null;
  const clipped = !!since && (!askedLo || new Date(since) > new Date(askedLo)) && (!hi || new Date(since) < new Date(hi));
  const lo = clipped ? new Date(since).toISOString() : askedLo;
  const W = (col = 'created_at') => `${col} >= COALESCE($1::timestamptz, '-infinity'::timestamptz) AND ${col} < COALESCE($2::timestamptz, 'infinity'::timestamptz)`;
  const P = [lo, hi];
  const feat = await trafficFeatures(query);
  const own = notOwnSql(feat.own);
  const visCte = botVisitorsCte(W, own);
  const pages = [...new Set(FUNNEL_PRODUCTS.flatMap((p) => p.pages)), 'evt:quote', 'evt:swap'];
  /* One row per visitor × product × step reached in the period, bots and the owner's browsers left out. */
  const evCte = `${visCte},
    ev AS (
      SELECT DISTINCT visitor_key, product, step FROM (
        SELECT visitor_key, ${productExpr()} AS product, ${stepExpr()} AS step
          FROM site_pageviews
         WHERE ${W()} AND (page LIKE 'evt:f:%' OR page IN (${pages.map(lit).join(', ')}))${own}
           AND NOT EXISTS (SELECT 1 FROM vis WHERE vis.visitor_key = site_pageviews.visitor_key AND vis.bot)
      ) x WHERE product IS NOT NULL),
    reach AS (
      SELECT visitor_key, product, MAX(${rankExpr()}) AS r, BOOL_OR(step = 'wallet') AS w,
             BOOL_OR(step IN ('click', 'done')) AS clicked, BOOL_OR(step = 'done') AS done
        FROM ev GROUP BY visitor_key, product)`;

  const { okV, cancelSql, unknownSql, realErrSql, notDiag, notDup, usdSql } = activitySql();
  const visA = visibleWalletSql(ACTIVITY_WALLET_SQL);
  const actProducts = [...new Set(FUNNEL_PRODUCTS.flatMap((p) => p.activity))];
  const notNonDeal = `NOT (COALESCE(detail->>'cause', '') IN (${NON_DEAL_CAUSES.map(lit).join(', ')}) OR action IN (${NON_DEAL_ACTIONS.map(lit).join(', ')}))`;

  const [reachR, stepsR, sourcesR, serverR, picksR, campaignsR] = await Promise.all([
    soft(query(`WITH ${evCte} SELECT product, r, w, COUNT(*)::int AS n FROM reach GROUP BY 1, 2, 3`, P)),
    soft(query(`WITH ${evCte} SELECT product, step, COUNT(DISTINCT visitor_key)::int AS n FROM ev GROUP BY 1, 2`, P)),
    soft(query(`WITH ${evCte},
                /* The first entry of the period; who came before it (yesterday evening → today) keeps that earlier source (30.12). */
                entry AS (
                  SELECT DISTINCT ON (visitor_key) visitor_key, ref_host, utm_source
                    FROM site_pageviews
                   WHERE is_entry AND created_at < COALESCE($2::timestamptz, 'infinity'::timestamptz)
                     AND visitor_key IN (SELECT visitor_key FROM reach)
                   ORDER BY visitor_key, (created_at >= COALESCE($1::timestamptz, '-infinity'::timestamptz)) DESC,
                            CASE WHEN created_at >= COALESCE($1::timestamptz, '-infinity'::timestamptz) THEN created_at END, created_at DESC)
                SELECT reach.product, entry.visitor_key IS NOT NULL AS known, entry.ref_host, entry.utm_source,
                       COUNT(*)::int AS opened,
                       COUNT(*) FILTER (WHERE reach.clicked)::int AS clicked,
                       COUNT(*) FILTER (WHERE reach.done)::int AS done
                  FROM reach LEFT JOIN entry ON entry.visitor_key = reach.visitor_key
                 GROUP BY 1, 2, 3, 4`, P)),
    soft(query(`SELECT product,
                       CASE WHEN ${okV} THEN 'ok'
                            WHEN ${cancelSql} THEN 'cancelled'
                            WHEN ${unknownSql} THEN 'unknown'
                            WHEN ${realErrSql} THEN 'err:' || COALESCE(NULLIF(detail->>'cause', ''), action)
                            ELSE 'other' END AS kind,
                       COUNT(*)::int AS n,
                       COUNT(DISTINCT lower(wallet_address))::int AS wallets,
                       COALESCE(SUM(${usdSql}), 0)::float AS usd
                  FROM user_activity
                 WHERE ${W()} AND ${visA} AND ${notDiag} AND ${notDup} AND ${notNonDeal}
                   AND product IN (${actProducts.map(lit).join(', ')})
                 GROUP BY 1, 2`, P)),
    /* What people go to pay for with a card: network × coin, once per visitor (evt:fb:<net>:<coin>). */
    soft(query(`WITH ${visCte}
                SELECT split_part(page, ':', 3) AS net, split_part(page, ':', 4) AS coin, COUNT(DISTINCT visitor_key)::int AS n
                  FROM site_pageviews
                 WHERE ${W()} AND page LIKE 'evt:fb:%'${own}
                   AND NOT EXISTS (SELECT 1 FROM vis WHERE vis.visitor_key = site_pageviews.visitor_key AND vis.bot)
                 GROUP BY 1, 2 ORDER BY 3 DESC LIMIT 12`, P)),
    /* 22.12: what a post or an ad brought — utm_campaign of the first page → the product → amount → deal. */
    soft(query(`WITH ${evCte},
                camp AS (
                  SELECT DISTINCT ON (visitor_key) visitor_key, utm_campaign, utm_source
                    FROM site_pageviews WHERE ${W()} AND is_entry AND COALESCE(utm_campaign, '') <> ''${own}
                   ORDER BY visitor_key, created_at),
                came AS (
                  SELECT camp.* FROM camp
                   WHERE NOT EXISTS (SELECT 1 FROM vis WHERE vis.visitor_key = camp.visitor_key AND vis.bot)),
                amt AS (SELECT DISTINCT visitor_key, product FROM ev WHERE step IN ('amount', 'quote', 'click', 'done'))
                SELECT came.utm_campaign AS campaign, MIN(came.utm_source) AS source, reach.product,
                       COUNT(*)::int AS opened,
                       COUNT(amt.visitor_key)::int AS amount,
                       COUNT(*) FILTER (WHERE reach.done)::int AS done,
                       (SELECT COUNT(*)::int FROM came c2 WHERE c2.utm_campaign = came.utm_campaign) AS visitors
                  FROM came
                  LEFT JOIN reach ON reach.visitor_key = came.visitor_key
                  LEFT JOIN amt ON amt.visitor_key = reach.visitor_key AND amt.product = reach.product
                 GROUP BY 1, 3`, P)),
  ]);

  const out = FUNNEL_PRODUCTS.map((p) => {
    const reach = reachR.rows.filter((r) => r.product === p.key);
    const atLeast = (i) => reach.reduce((s, r) => s + (r.r != null && num(r.r) >= i ? num(r.n) : 0), 0);
    const opened = reach.reduce((s, r) => s + num(r.n), 0);
    const stepCount = Object.fromEntries(stepsR.rows.filter((r) => r.product === p.key).map((r) => [r.step, num(r.n)]));
    const clickAt = p.steps.findIndex(([k]) => k === 'click');
    const walletAt = p.steps.findIndex(([k]) => k === 'wallet');
    const before = walletAt > 1 ? walletAt - 1 : 0;
    const reached = (r, i) => r.r != null && num(r.r) >= i;
    const withWallet = reach.reduce((s, r) => s
      + ((r.w === true || reached(r, clickAt)) && (before === 0 || reached(r, before)) ? num(r.n) : 0), 0);
    const steps = p.steps.map(([key, label], i) => ({ key, label, visitors: i === 0 ? opened : key === 'wallet' ? withWallet : atLeast(i) }));
    const drops = [...p.drops, ...(p.extra || [])]
      .map((key) => ({ key, label: DROP_LABELS[key], visitors: stepCount[key] || 0, side: (p.extra || []).includes(key) }))
      .filter((d) => d.visitors > 0 || !d.side);

    const server = { deals: 0, wallets: 0, usd: 0, cancelled: 0, unknown: 0, errors: 0, causes: [] };
    const causes = new Map();
    for (const r of serverR.rows) {
      if (!p.activity.includes(r.product)) continue;
      const k = String(r.kind || '');
      if (k === 'ok') { server.deals += num(r.n); server.wallets += num(r.wallets); server.usd += num(r.usd); }
      else if (k === 'cancelled') server.cancelled += num(r.n);
      else if (k === 'unknown') server.unknown += num(r.n);
      else if (k.startsWith('err:')) {
        const cause = k.slice(4) || 'unknown';
        server.errors += num(r.n);
        causes.set(cause, (causes.get(cause) || 0) + num(r.n));
      }
    }
    server.usd = Math.round(server.usd * 100) / 100;
    server.causes = [...causes.entries()]
      .map(([cause, count]) => ({ cause, label: CAUSE_LABELS[cause] || cause, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const src = new Map();
    for (const r of sourcesR.rows) {
      if (r.product !== p.key) continue;
      const label = r.known ? classifySource(r.ref_host, r.utm_source) : UNKNOWN_SOURCE;
      const cur = src.get(label) || { source: label, opened: 0, clicked: 0, done: 0 };
      cur.opened += num(r.opened);
      cur.clicked += num(r.clicked);
      cur.done += num(r.done);
      src.set(label, cur);
    }
    const sources = [...src.values()].sort((a, b) => b.opened - a.opened || b.done - a.done).slice(0, 8);

    const row = { key: p.key, label: p.label, steps, drops, server, sources, campaigns: campaignRows(campaignsR.rows, p.key) };
    if (p.offsite) {
      row.offsite = true;
      row.picks = picksR.rows
        .filter((r) => FIAT_NETS[r.net] && /^[A-Z]{2,5}$/.test(String(r.coin || '')))
        .map((r) => ({ net: r.net, coin: r.coin, label: `${r.coin} · ${FIAT_NETS[r.net]}`, visitors: num(r.n) }));
    }
    return row;
  });

  return {
    range: { from: fromDay, to: toDay, tz: zone, lo, hi, epoch: ep },
    /* When the browser started sending step events; before it only the first steps are known. */
    since,
    clipped,
    products: out,
  };
}
