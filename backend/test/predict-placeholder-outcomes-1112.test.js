// 11.12: the source lists stand-in outcomes before the real names are known («A / B / C» at 50% in PGL Major,
// «Team A … Other» in UEFA league phase, NHL conference, «Steph Curry next team»). Users must not see them.
import test from 'node:test';
import assert from 'node:assert/strict';
import { normalizePolymarket, dropPlaceholderRows, isPlaceholderOutcome } from '../src/market/predict-normalize.js';
import { normalizePredictionEvent } from '../src/market/predict-event.js';

const future = new Date(Date.now() + 30 * 86400e3).toISOString();
let mid = 1;
const mk = (name, yes = 0.5) => ({
  id: String(mid++), groupItemTitle: name, outcomes: '["Yes","No"]', outcomePrices: JSON.stringify([String(yes), String(1 - yes)]),
  clobTokenIds: '["11","22"]', conditionId: '0x' + mid, slug: 's' + mid, enableOrderBook: true, active: true, acceptingOrders: true,
});
const ev = (id, title, markets) => ({ id: String(id), slug: 'e' + id, title, endDate: future, active: true, volume: 1000, markets });

test('placeholder names are recognised, real names are not', () => {
  for (const n of ['Team A', 'team b', 'Player 3', 'Option C', 'Candidate 12', 'Club AB']) assert.equal(isPlaceholderOutcome(n), true, n);
  for (const n of ['Team Liquid', 'Team Spirit', 'G2', 'NaVi', 'Real Madrid', 'Other', 'X']) assert.equal(isPlaceholderOutcome(n), false, n);
  assert.equal(isPlaceholderOutcome('A', 5), true);
  assert.equal(isPlaceholderOutcome('A', 1), false);
});

test('bare letters next to real teams: letters go, teams stay', () => {
  const rows = ['Vitality', 'A', 'B', 'C', 'Spirit'].map((n, i) => ({ n, p: 50 + i }));
  assert.deepEqual(dropPlaceholderRows(rows).map((r) => r.n), ['Vitality', 'Spirit']);
});

test('only stand-ins and «Other» left → the event is not listed', () => {
  const out = normalizePolymarket([
    ev(1, 'NHL Western Conference Champion 2027', [mk('Team A'), mk('Team B'), mk('Team C'), mk('Other')]),
    ev(2, 'PGL Major winner', [mk('Vitality', 0.3), mk('A'), mk('B'), mk('C'), mk('Spirit', 0.2)]),
    ev(3, 'Who wins?', [mk('Lakers', 0.6), mk('Other', 0.4)]),
  ]);
  assert.deepEqual(out.map((m) => m.eventId), ['2', '3']);
  assert.deepEqual(out[0].rows.map((r) => r.n).sort(), ['Spirit', 'Vitality']);
  assert.deepEqual(out[1].rows.map((r) => r.n).sort(), ['Lakers', 'Other']);
});

test('event page drops stand-ins too', () => {
  const e = normalizePredictionEvent({ id: '77', title: 'UEFA', markets: [mk('Team A'), mk('Roma', 0.3), mk('Team B')] });
  assert.deepEqual(e.rows.map((r) => r.n), ['Roma']);
});
