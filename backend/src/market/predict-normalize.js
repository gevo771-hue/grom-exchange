/**
 * Prediction cards from Polymarket Gamma events (moved from market/routes.js unchanged, 07.12) — used by the
 * main thread and by the parse worker, which now makes the catalog cards itself.
 */
import { isUsElection2026 } from './predict-election.js';
import { isPmStubTitle, expandPmStubTitle } from './predict-title.js';
import { pmCategory } from './predict-category.js';
import { isCurrentPmEnd } from './predict-freshness.js';
import { PREDICT_CHUNK } from './pm-events-fetch.js';

/** Locales Polymarket Gamma accepts (probe 2026-08). Others fall back to en. */
const PM_LOCALES = new Set(['en', 'es', 'zh', 'ru', 'hi', 'tr', 'pt', 'fr', 'de']);
export function pmLocale(raw) {
  const l = String(raw || 'en').trim().toLowerCase().split(/[-_]/)[0];
  if (!l || l === 'ar') return 'en'; // Arabic unsupported on Gamma → English titles
  return PM_LOCALES.has(l) ? l : 'en';
}
/** Browse catalog limits. */
export const PREDICT_MAX_EVENTS = 2500;
export const PREDICT_MAX_OUTCOMES = 12;

export function safeJson(str, def) { try { return JSON.parse(str); } catch { return def; } }

export function pmEmoji(cat) {
  return { sport: '⚽', crypto: '🪙', esports: '🎮', politics: '🏛️', culture: '🎬', finance: '💹', economy: '📊' }[cat] || '🌐';
}
export function pmDateLocale(locale = 'en') {
  const loc = pmLocale(locale);
  const map = {
    en: 'en-US', es: 'es-ES', zh: 'zh-CN', ru: 'ru-RU',
    hi: 'hi-IN', tr: 'tr-TR', pt: 'pt-BR', fr: 'fr-FR', de: 'de-DE',
  };
  return map[loc] || 'en-US';
}
/* One date formatter per language (07.12): toLocaleDateString/TimeString build a new one on every call, which was
   the largest share of the prediction refresh on the 1-vCPU server. Same formatter, same text. */
const PM_DATE_OPTS = { date: { day: 'numeric', month: 'short' }, time: { hour: '2-digit', minute: '2-digit' } };
const _pmDateFmt = new Map();
function pmDateFmt(locale, kind) {
  const loc = pmDateLocale(locale);
  const key = loc + '|' + kind;
  let f = _pmDateFmt.get(key);
  if (!f) {
    f = new Intl.DateTimeFormat(loc, PM_DATE_OPTS[kind]);
    _pmDateFmt.set(key, f);
  }
  return f;
}
export function pmEnds(iso, locale = 'en') {
  if (!iso) return '';
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  try { return pmDateFmt(locale, 'date').format(d); } catch { return ''; }
}
export function pmTime(iso, locale = 'en') {
  if (!iso) return '';
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return '';
  try { return pmDateFmt(locale, 'time').format(d); } catch { return ''; }
}
export function pmEndsAt(iso) {
  if (!iso) return null;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
/** Polymarket multi-date events often ship stub titles: "… by...?" / "… к...?" */
/**
 * Card title must match Polymarket's EVENT title for multi-outcome markets.
 * Never promote a single strike question (e.g. "…$70,000…") over
 * "What price will Bitcoin hit in August?" — that desyncs title vs rows.
 */
function pickPmTitle(ev, markets, topOutcomeName) {
  const mk = Array.isArray(markets) ? markets : [];
  const openMk = mk.filter((m) => !m?.closed && !m?.archived);
  const multi = openMk.length > 1;
  const evTitle = String(ev?.title || '').trim();
  const fill = String(topOutcomeName || '').trim();

  if (multi && evTitle) {
    if (!isPmStubTitle(evTitle)) return evTitle;
    const expanded = expandPmStubTitle(evTitle, fill);
    if (expanded) return expanded;
    // Keep intentional blanks: "Bitcoin above ___ on August 27?"
    return evTitle;
  }

  const marketQs = openMk.map((m) => String(m?.question || '').trim()).filter(Boolean);
  const candidates = [evTitle, String(ev?.question || '').trim(), ...marketQs]
    .map((s) => String(s || '').trim())
    .filter(Boolean);
  const full = candidates.filter((s) => !isPmStubTitle(s));
  full.sort((a, b) => b.length - a.length);
  if (full[0]) return full[0];
  const stub = candidates.slice().sort((a, b) => b.length - a.length)[0] || '';
  const expanded = expandPmStubTitle(stub, fill);
  if (expanded) return expanded;
  return stub;
}
function pmEventIsLive(ev) {
  if (!ev || ev.closed === true || ev.archived === true) return false;
  if (ev.active === false) return false;
  return isCurrentPmEnd(ev.endDate);
}
/** Unsettled prop markets stuck at exactly 50/50 after the event ended. */
function isPmZombieMarket(m, eventEnded) {
  if (!eventEnded || !m) return false;
  const prices = safeJson(m.outcomePrices, null);
  if (!Array.isArray(prices) || prices.length < 2) return false;
  const yes = Number(prices[0]);
  const no = Number(prices[1]);
  return Number.isFinite(yes) && Number.isFinite(no)
    && Math.abs(yes - 0.5) < 0.0001 && Math.abs(no - 0.5) < 0.0001;
}
/* Outcomes the source lists before the real names are known: «Team A», «Player 3», or bare letters «A / B / C»
   (PGL Major, UEFA league phase, 11.12). They sit at 50% and mean nothing to a user, so they are left out; an event
   left with only «Other» (or nothing) is not shown. A single bare letter counts only when the event has several. */
const PM_PLACEHOLDER_WORD = /^(?:team|player|option|candidate|person|company|club|driver|country|nominee|party|outcome|choice|individual|movie|film|song|artist|album|show|book|coach|manager|city|state)\s+(?:[a-z]{1,2}|\d{1,2})$/i;
export function isPlaceholderOutcome(name, letterCount = 0) {
  const n = String(name || '').trim();
  if (!n) return true;
  if (PM_PLACEHOLDER_WORD.test(n)) return true;
  return letterCount >= 2 && /^[A-Z]$/.test(n);
}
export function dropPlaceholderRows(rows) {
  const list = Array.isArray(rows) ? rows : [];
  const letters = list.filter((r) => /^[A-Z]$/.test(String(r && r.n || '').trim())).length;
  const kept = list.filter((r) => !isPlaceholderOutcome(r && r.n, letters));
  if (kept.length === list.length) return list;
  if (!kept.some((r) => !/^other$/i.test(String(r.n || '').trim()))) return [];
  return kept;
}
export function normalizePolymarket(events, { maxEvents = PREDICT_MAX_EVENTS, maxOutcomes = PREDICT_MAX_OUTCOMES, locale = 'en', seen = new Set() } = {}) {
  const out = [];
  for (const ev of Array.isArray(events) ? events : []) {
    if (!pmEventIsLive(ev)) continue;
    const eid = String(ev.id || ev.slug || '');
    if (eid && seen.has(eid)) continue;
    const mk = Array.isArray(ev.markets) ? ev.markets : [];
    const eventEnded = !!(ev.endDate && !isCurrentPmEnd(ev.endDate));
    let rows = [];
    let match = null;
    for (const m of mk) {
      if (m.closed || m.archived) continue;
      if (m.enableOrderBook === false) continue;
      if (isPmZombieMarket(m, eventEnded)) continue;
      const prices = safeJson(m.outcomePrices, null);
      const outs = safeJson(m.outcomes, null);
      const tokens = safeJson(m.clobTokenIds, null);
      if (!Array.isArray(prices) || !prices.length) continue;
      const yes = Number(prices[0]);
      if (!Number.isFinite(yes)) continue;
      const noRaw = prices.length > 1 ? Number(prices[1]) : NaN;
      const noPx = Number.isFinite(noRaw) ? noRaw : (1 - yes);
      /* Game winner line («Team A vs Team B»): the list keeps only the top-priced rows, which for games are
         totals and props — expose the two sides separately for compact match cards. */
      if (!match && (m.sportsMarketType === 'moneyline' || (m.slug && m.slug === ev.slug))
        && Array.isArray(outs) && outs.length === 2 && prices.length === 2 && Number.isFinite(noRaw)
        && !/^(yes|no)$/i.test(String(outs[0])) && !/^(yes|no)$/i.test(String(outs[1]))) {
        match = {
          a: String(outs[0]).trim().slice(0, 40),
          b: String(outs[1]).trim().slice(0, 40),
          pa: Math.max(1, Math.min(99, Math.round(yes * 100))),
          pb: Math.max(1, Math.min(99, Math.round(noRaw * 100))),
        };
      }
      const tokenYes = Array.isArray(tokens) ? String(tokens[0] || '') : '';
      const tokenNo = Array.isArray(tokens) ? String(tokens[1] || '') : '';
      let name = (m.groupItemTitle && String(m.groupItemTitle).trim())
        || (Array.isArray(outs) && outs[0] && outs[0] !== 'Yes' ? outs[0] : 'Yes');
      rows.push({
        n: String(name).trim(),
        p: Math.max(1, Math.min(99, Math.round(yes * 100))),
        pNo: Math.max(1, Math.min(99, Math.round(noPx * 100))),
        tokenYes,
        tokenNo,
        conditionId: String(m.conditionId || ''),
        marketId: String(m.id || ''),
        slug: String(m.slug || ''),
        tickSize: String(m.orderPriceMinTickSize || '0.01'),
        minSize: Number(m.orderMinSize) || 5,
        negRisk: !!m.negRisk,
        tradeable: !!(tokenYes && tokenNo),
      });
    }
    rows = dropPlaceholderRows(rows);
    if (!rows.length) continue;
    // Multi-outcome: drop near-certain / dust prices (useless for staking UI)
    if (rows.length > 1) {
      const usable = rows.filter((r) => r.p >= 5 && r.p <= 95);
      if (usable.length) rows = usable;
      else continue; // all extremes — skip event
    }
    // Show the top favourites first (multi-outcome events can have dozens of markets).
    if (rows.length > 1) rows.sort((a, b) => b.p - a.p);
    rows = rows.slice(0, maxOutcomes);
    const cat = pmCategory(ev);
    if (eid) seen.add(eid);
    // Prefer full market questions over Polymarket stubs like "by...?" / "к...?"
    const q = pickPmTitle(ev, mk, rows[0] && rows[0].n);
    const img = String(ev.image || ev.icon || (mk[0] && (mk[0].image || mk[0].icon)) || '').trim();
    out.push({
      id: 'pm_' + (ev.id || ev.slug || out.length),
      eventId: String(ev.id || ''),
      usElection: isUsElection2026(ev),
      slug: String(ev.slug || ''),
      cat,
      ico: pmEmoji(cat),
      img,
      q,
      vol: Number(ev.volume || ev.volume24hr || 0) || 0,
      vol24: Number(ev.volume24hr || 0) || 0,
      ends: pmEnds(ev.endDate, locale),
      endsAt: pmEndsAt(ev.endDate),
      time: pmTime(ev.endDate, locale),
      live: pmEventIsLive(ev),
      source: 'polymarket',
      ...(match ? { match } : {}),
      rows,
    });
    if (out.length >= maxEvents) break;
  }
  return out;
}

/**
 * normalizePolymarket in slices of PREDICT_CHUNK events with a pause for other work between them (07.12): 100 events
 * in one go held the 1-vCPU server for ~0.4 s during every prediction refresh. Same cards as one call (shared
 * duplicate check and limit).
 */
export async function normalizePolymarketSliced(events, opts = {}) {
  const list = Array.isArray(events) ? events : [];
  const maxEvents = opts.maxEvents ?? PREDICT_MAX_EVENTS;
  const seen = new Set();
  const out = [];
  for (let i = 0; i < list.length; i += PREDICT_CHUNK) {
    if (i) await new Promise((resolve) => setImmediate(resolve));
    const part = normalizePolymarket(list.slice(i, i + PREDICT_CHUNK), { ...opts, maxEvents: maxEvents - out.length, seen });
    for (const m of part) out.push(m);
    if (out.length >= maxEvents) break;
  }
  return out;
}

/**
 * One card in another language (owner 07.12: «события на всех языках одинаковые; нет перевода — на английском»).
 * The English card decides everything — the event, its odds, rows, category, volume and picture; the same event's
 * card fetched in that language (if there is one yet) gives only the texts: title, outcome names (by market id) and
 * team names. Dates are written in that language. No card in that language → the English texts.
 */
export function localizePredictCard(en, local, locale) {
  const names = new Map();
  for (const r of (local && Array.isArray(local.rows) ? local.rows : [])) {
    if (r && r.marketId && r.n) names.set(String(r.marketId), r.n);
  }
  const card = {
    ...en,
    q: (local && local.q) || en.q,
    ends: pmEnds(en.endsAt, locale),
    time: pmTime(en.endsAt, locale),
    rows: (Array.isArray(en.rows) ? en.rows : []).map((r) => {
      const n = r && names.get(String(r.marketId || ''));
      return n ? { ...r, n } : r;
    }),
  };
  if (en.match) {
    card.match = { ...en.match, a: local?.match?.a || en.match.a, b: local?.match?.b || en.match.b };
  }
  return card;
}

/**
 * What another language's own catalog keeps (07.12): only its texts, plus the fields its refresh needs to merge,
 * prune and expire cards. A full card per event per language (rows with token ids, condition ids …) made the
 * server's main memory ~130 MB, and every garbage collection on the 1-vCPU server walked all of it — the
 * pauses without a named task. The cards shown are always the English ones (localizePredictCard).
 */
export function predictTextsOnly(card) {
  const out = {
    id: card.id,
    eventId: card.eventId,
    slug: card.slug,
    endsAt: card.endsAt,
    vol: card.vol,
    vol24: card.vol24,
    q: card.q,
    ends: card.ends,
    time: card.time,
    rows: (Array.isArray(card.rows) ? card.rows : []).map((r) => ({ marketId: r?.marketId, n: r?.n })),
  };
  if (card.match) out.match = { a: card.match.a, b: card.match.b };
  return out;
}
