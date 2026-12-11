// 11.12: the pulls feed showed «1997 #NA Rocket's…» — the card source writes #NA when a card has no set number.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const src = readFileSync(new URL('../../frontend/public/grom-packs.js', import.meta.url), 'utf8');
const body = src.slice(src.indexOf('function cardName'), src.indexOf('function cleanCard'));
const cardName = new Function(body + ';return cardName')();

test('missing card numbers are left out, real ones stay', () => {
  assert.equal(cardName("1997 #NA Rocket's Mewtwo PSA 10"), "1997 Rocket's Mewtwo PSA 10");
  assert.equal(cardName('2000 #N/A Dark Blastoise'), '2000 Dark Blastoise');
  assert.equal(cardName('1996 #107 Hitmonchan'), '1996 #107 Hitmonchan');
  assert.equal(cardName('Charizard #4'), 'Charizard #4');
});

test('feed, card tiles and the card view use the cleaned name', () => {
  assert.match(src, /gp-pull-n" title="' \+ esc\(cardName\(w\.name\)\) \+ '">' \+ esc\(cardName\(w\.name\)\)/);
  assert.match(src, /gp-cc-n">' \+ esc\(cardName\(c\.name\)\)/);
  assert.match(src, /'<h2>' \+ esc\(cardName\(c\.name\)\) \+ '<\/h2>'/);
});
