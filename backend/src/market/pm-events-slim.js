/**
 * Fields of a Gamma `/events` item that the prediction catalog actually reads (07.12).
 *
 * The catalog refresh (`fetchPmEventsPage` in market/routes.js) only passes events to `normalizePolymarket` and to
 * the id/slug bookkeeping in `fillPredictCatalog`. Those read the fields below — everything else in a Gamma event
 * (descriptions, rewards, team cards, series details, position ids …) is about 3/4 of the bytes and is never used.
 * The parse worker keeps only these fields, so the main thread gets a ~4× smaller result.
 *
 * Adding a new `ev.x` / `m.x` read to normalizePolymarket or its helpers (predict-category, predict-election,
 * predict-title, predict-freshness)? Add the field here too — test/predict-worker-parse-0712.test.js checks this.
 */
export const PM_EVENT_FIELDS = Object.freeze([
  'id', 'slug', 'title', 'question', 'category', 'image', 'icon',
  'active', 'closed', 'archived', 'endDate', 'volume', 'volume24hr',
  'tags', 'seriesSlug', 'series', 'markets',
]);

export const PM_MARKET_FIELDS = Object.freeze([
  'id', 'slug', 'question', 'groupItemTitle',
  'closed', 'archived', 'enableOrderBook', 'sportsMarketType',
  'outcomes', 'outcomePrices', 'clobTokenIds', 'conditionId',
  'orderPriceMinTickSize', 'orderMinSize', 'negRisk',
]);

/** Picture fallback reads only the first market (`mk[0].image || mk[0].icon`), so only it keeps these. */
export const PM_FIRST_MARKET_EXTRA_FIELDS = Object.freeze(['image', 'icon']);
const FIRST_MARKET_FIELDS = Object.freeze([...PM_MARKET_FIELDS, ...PM_FIRST_MARKET_EXTRA_FIELDS]);

export const PM_TAG_FIELDS = Object.freeze(['slug', 'label']);
export const PM_SERIES_FIELDS = Object.freeze(['slug']);

const own = Object.prototype.hasOwnProperty;

function pick(obj, fields) {
  const out = {};
  for (const k of fields) if (own.call(obj, k)) out[k] = obj[k];
  return out;
}

function pickEach(list, fields, firstFields = fields) {
  return list.map((x, i) => (x && typeof x === 'object' && !Array.isArray(x) ? pick(x, i === 0 ? firstFields : fields) : x));
}

function slimEvent(ev) {
  if (!ev || typeof ev !== 'object' || Array.isArray(ev)) return ev;
  const out = pick(ev, PM_EVENT_FIELDS);
  if (Array.isArray(out.markets)) out.markets = pickEach(out.markets, PM_MARKET_FIELDS, FIRST_MARKET_FIELDS);
  if (Array.isArray(out.tags)) out.tags = pickEach(out.tags, PM_TAG_FIELDS);
  if (Array.isArray(out.series)) out.series = pickEach(out.series, PM_SERIES_FIELDS);
  return out;
}

/** Same list the catalog would get from Gamma (non-array → []), with unused fields left out. */
export function slimPmEvents(data) {
  return Array.isArray(data) ? data.map(slimEvent) : [];
}
