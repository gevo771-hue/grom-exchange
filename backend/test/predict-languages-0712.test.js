// 07.12 (owner): «надо чтобы события были на всех языках одинаково; если нет перевода события на арабском, хинди или
// других языках — пусть отображается на английском». Each language had its own catalog (ru 2498, hi 1045, es 345, tr 346
// events). Now the English catalog decides the events, order, odds and categories for every language; the language's
// own catalog only gives texts, and an event without a translation is shown in English.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { localizePredictCard, normalizePolymarket, pmEnds, pmTime, pmLocale, predictTextsOnly } from '../src/market/predict-normalize.js';
import { localizeFeaturedPredictions } from '../src/market/predict-featured.js';

const SRC = fs.readFileSync(new URL('../src/market/routes.js', import.meta.url), 'utf8');
const RAW = JSON.parse(fs.readFileSync(new URL('./fixtures/predict/gamma-events-0712.json', import.meta.url), 'utf8'));

function enCards() {
  const real = Date.now;
  Date.now = () => Date.parse('2026-12-07T07:00:00Z');
  try { return normalizePolymarket(RAW, { locale: 'en' }); } finally { Date.now = real; }
}

/** The same event as Gamma returns it in another language: translated texts, slightly different odds and order. */
function translated(card) {
  return {
    ...card,
    q: `RU: ${card.q}`,
    cat: 'culture',
    vol: 1,
    rows: card.rows.slice().reverse().map((r) => ({ ...r, n: `RU ${r.n}`, p: 50 })),
    ...(card.match ? { match: { ...card.match, a: `RU ${card.match.a}`, b: `RU ${card.match.b}`, pa: 1 } } : {}),
  };
}

test('a translated card: texts from the language, everything else from the English card', () => {
  const cards = enCards();
  assert.ok(cards.length >= 5);
  const withMatch = cards.find((c) => c.match);
  assert.ok(withMatch, 'fixture has a sports card');
  for (const en of cards) {
    const local = translated(en);
    const out = localizePredictCard(en, local, 'ru');
    assert.equal(out.q, local.q);
    assert.deepEqual(out.rows.map((r) => r.n), en.rows.map((r) => `RU ${r.n}`), 'names matched by market id, English order');
    assert.deepEqual(out.rows.map((r) => [r.p, r.pNo, r.tokenYes, r.tokenNo, r.marketId]), en.rows.map((r) => [r.p, r.pNo, r.tokenYes, r.tokenNo, r.marketId]));
    for (const k of ['id', 'eventId', 'slug', 'cat', 'ico', 'img', 'vol', 'vol24', 'endsAt', 'live', 'usElection', 'source']) {
      assert.deepEqual(out[k], en[k], k);
    }
    assert.equal(out.ends, pmEnds(en.endsAt, 'ru'));
    assert.equal(out.time, pmTime(en.endsAt, 'ru'));
    if (en.match) {
      assert.deepEqual(out.match, { ...en.match, a: `RU ${en.match.a}`, b: `RU ${en.match.b}` });
    } else {
      assert.equal(out.match, undefined);
    }
  }
});

test('no translation yet → the English card with dates in that language', () => {
  for (const en of enCards()) {
    const out = localizePredictCard(en, null, 'hi');
    assert.deepEqual({ ...out, ends: en.ends, time: en.time }, en);
    assert.equal(out.ends, pmEnds(en.endsAt, 'hi'));
  }
  // a translation without some rows / names keeps the English ones
  const en = enCards().find((c) => c.rows.length > 1);
  const partial = { ...en, q: '', rows: [{ ...en.rows[0], n: 'Перевод' }, { ...en.rows[1], marketId: '' }] };
  const out = localizePredictCard(en, partial, 'ru');
  assert.equal(out.q, en.q, 'empty translated title → English');
  assert.equal(out.rows[0].n, 'Перевод');
  assert.deepEqual(out.rows.slice(1).map((r) => r.n), en.rows.slice(1).map((r) => r.n));
  assert.equal(localizePredictCard(en, null, 'en').ends, en.ends, 'English dates unchanged');
});

test('other languages keep only texts — the shown cards are the same as with full translated cards', () => {
  for (const en of enCards()) {
    const local = translated(en);
    const slim = predictTextsOnly(local);
    assert.deepEqual(localizePredictCard(en, slim, 'ru'), localizePredictCard(en, local, 'ru'));
    assert.deepEqual(localizeFeaturedPredictions([en], [slim]), localizeFeaturedPredictions([en], [local]), 'featured labels too');
    for (const k of ['tokenYes', 'tokenNo', 'conditionId', 'p']) assert.ok(slim.rows.every((r) => !(k in r)), `no ${k}`);
    for (const k of ['id', 'eventId', 'slug', 'endsAt', 'vol', 'vol24']) assert.deepEqual(slim[k], local[k], k);
    assert.ok(JSON.stringify(slim).length < JSON.stringify(local).length / 2, 'much smaller');
  }
});

test('every language serves the English catalog with its own texts; Arabic is English', () => {
  const ensure = SRC.slice(SRC.indexOf('async function ensurePredictCatalog('), SRC.indexOf('\n}\n', SRC.indexOf('async function ensurePredictCatalog(')));
  assert.match(ensure, /if \(loc === 'en'\) return \{ \.\.\.\(await ensureOwnPredictCatalog\('en'\)\), localize: \(cards\) => cards/);
  assert.match(ensure, /ensureOwnPredictCatalog\(loc\)\.catch\(\(\) => \{\}\);/, 'the language keeps filling for translations, not awaited');
  assert.match(ensure, /const en = await ensureOwnPredictCatalog\('en'\);/);
  assert.match(ensure, /localize: \(cards\) => localizePredictCards\(cards, loc\)/);
  assert.match(ensure, /meta: \{ \.\.\.\(en\.meta \|\| \{\}\), locale: loc \}/);
  const loc = SRC.slice(SRC.indexOf('function localizePredictCards('), SRC.indexOf('\n}\n', SRC.indexOf('function localizePredictCards(')));
  assert.match(loc, /localizePredictCard\(en, byId\.get\(en\.id\) \|\| null, loc\)/);
  // the browse route localises only the page it sends; the fallback uses the English cards too
  const route = SRC.slice(SRC.indexOf("r.get('/predict'"));
  assert.match(route, /const catalog = await ensurePredictCatalog\(locale\);/);
  assert.match(route, /markets: catalog\.localize\(page\.markets\),/);
  assert.match(route, /markets: catalog\.localize\(filtered\),/);
  assert.match(route, /page\.markets = localizePredictCards\(page\.markets, locale\);/);
  assert.ok(!/_predictCacheByLocale\.get\(locale\)/.test(route), 'no language-only cards are ever sent');
  // other languages store texts only
  const merge = SRC.slice(SRC.indexOf('function mergePredictCards('), SRC.indexOf('/** Progressive fill'));
  assert.match(merge, /const fresh = loc === 'en' \? cards : cards\.map\(predictTextsOnly\);/);
  assert.match(SRC, /const markets = loc === 'en' \? first\.cards : first\.cards\.map\(predictTextsOnly\);/);
  assert.match(SRC, /getCatalog: \(\) => ensureOwnPredictCatalog\('en'\),/);
  assert.equal(pmLocale('ar'), 'en');
  for (const l of ['ru', 'es', 'zh', 'hi', 'tr']) assert.equal(pmLocale(l), l);
});
