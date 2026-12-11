import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../../frontend/public/landing-v2.css', import.meta.url), 'utf8');
const js = readFileSync(new URL('../../frontend/public/landing-v2.js', import.meta.url), 'utf8');

test('ticker tape pauses while the hero cards are swiped', () => {
  assert.match(css, /#page-landing\.l3-swiping \.l3-tape-track \{ animation-play-state: paused; \}/);
  assert.match(js, /track\.addEventListener\('touchstart', swipeOn, \{ passive: true \}\)/);
  assert.match(js, /page\.classList\.remove\('l3-swiping'\)/);
});

test('tile hover effects exist only on devices with a mouse', () => {
  assert.doesNotMatch(css, /^html\.lv2-on #page-landing \.l3-tile:hover/m);
  assert.match(css, /@media \(hover: hover\) \{ html\.lv2-on #page-landing \.l3-tile:hover/);
  assert.match(css, /@media \(hover: hover\) \{ html\.lv2-on #page-landing \.l3-tile \{ transition: filter/);
});

test('headline shine is stopped on phones and Safari, cards are contained', () => {
  assert.match(css, /html\.lv2-on\.grom-stable-ui #page-landing \.lp-h1\.lv2-h1-anim \.lv2-accent,/);
  assert.match(css, /html\.lv2-on\.grom-safari #page-landing \.lp-h1\.lv2-h1-anim \.lv2-accent,/);
  assert.match(css, /\.l3-car-card \{ contain: layout paint; \}/);
});
