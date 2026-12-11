import test from 'node:test';
import assert from 'node:assert/strict';
import { pmCategory } from '../src/market/predict-category.js';

test('short league and ticker names do not match fragments of political event text', () => {
  assert.equal(pmCategory({ title: 'Democratic Presidential Nominee 2028', tags: [{ label: 'Elections', slug: 'elections' }] }), 'politics');
  assert.equal(pmCategory({ title: 'Netherlands election', tags: [{ label: 'Politics' }] }), 'politics');
  assert.equal(pmCategory({ title: 'Will the Fed cut interest rates?' }), 'economy');
});
test('real esport leagues and crypto tickers still match whole words', () => {
  for (const title of ['LEC winner', 'LCK: T1 vs Gen.G', 'CS2: Spirit vs Vitality', 'League of Legends Worlds']) {
    assert.equal(pmCategory({ title }), 'esports', title);
  }
  assert.equal(pmCategory({ title: 'ETH above $3000?' }), 'crypto');
  assert.equal(pmCategory({ title: 'NFL champion 2027' }), 'sport');
});
test('canonical tag slugs and event slugs preserve classification across translations', () => {
  for (const title of ['Democratic Presidential Nominee 2028', 'Демократический кандидат в президенты 2028 года', 'Nominiert 2028']) {
    assert.equal(pmCategory({ title, tags: [{ label: 'Wahlen', slug: 'elections' }] }), 'politics');
  }
  assert.equal(pmCategory({ title: 'Прогноз', slug: 'fed-decision-in-october' }), 'economy');
});
test('NBA and NFL matches tagged "Games" are sport, not esports', () => {
  const games = { label: 'Games', slug: 'games' };
  assert.equal(pmCategory({ title: 'Heat vs. Pacers', slug: 'nba-mia-ind-2026-12-07',
    tags: [{ label: 'Sports', slug: 'sports' }, { label: 'NBA', slug: 'nba' }, games, { label: 'Basketball', slug: 'basketball' }] }), 'sport');
  assert.equal(pmCategory({ title: 'Seahawks vs. Raiders', slug: 'nfl-sea-lv-2026-11-15',
    tags: [{ label: 'Sports', slug: 'sports' }, { label: 'NFL (All)', slug: 'nfl' }, games] }), 'sport');
  assert.equal(pmCategory({ title: 'Хит против Пэйсерс', slug: 'nba-mia-ind-2026-12-07',
    tags: [{ label: 'Спорт', slug: 'sports' }, { label: 'Игры', slug: 'games' }] }), 'sport');
  assert.equal(pmCategory({ title: 'Counter-Strike: Marsborne vs Detonate (BO3)', slug: 'cs2-mars-dtn1-2026-12-06',
    tags: [{ label: 'Esports', slug: 'esports' }, games, { label: 'Sports', slug: 'sports' }] }), 'esports');
});
test('a soccer match whose slug has a team code like lec (Lecce) is sport, not esports', () => {
  assert.equal(pmCategory({ title: 'US Lecce vs. FC Internazionale Milano', slug: 'sea-lec-int-2026-12-18',
    tags: [{ label: 'Sports', slug: 'sports' }, { label: 'Soccer', slug: 'soccer' }, { label: 'Serie A', slug: 'serie-a' }] }), 'sport');
  assert.equal(pmCategory({ title: 'LEC winner', slug: 'lec-winner-2026' }), 'esports');
});
