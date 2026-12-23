import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
// Site colours approved by the owner on 23.12: graphite-blue page, one primary button, compact swap on desktop.
const read = (p) => readFileSync(new URL('../../frontend/public/' + p, import.meta.url), 'utf8');
const html = read('index.html');
const theme = html.match(/<style id="grom-theme-graphite">([\s\S]*?)<\/style>/)[1];
test('page, browser bar, start screen, offline page and app manifest share one background', () => {
  assert.ok(html.includes('<meta name="theme-color" content="#0f151e" />'));
  for (const f of ['manifest.webmanifest', 'offline.html', 'share/index.html']) assert.ok(read(f).includes('#0f151e'), f);
  for (const f of ['index.html', 'landing-v2.css', 'manifest.webmanifest', 'offline.html', 'share/index.html']) assert.ok(!read(f).includes('#343a46'), f + ' still has the old grey');
});
test('the primary colour never hides the "not enough funds" state of the swap button', () => {
  assert.ok(theme.includes('#gwDsCta:not(.gw-ux-nofunds-cta)'));
  assert.ok(theme.includes('.gw-order-create:not(.gw-ux-nofunds-cta)'));
});
test('the swap card is compact only on desktop', () => {
  assert.match(theme, /@media \(min-width: 901px\) \{\s*html:root:root #page-dashboard #gwDsCard \{[^}]*max-width: calc\(500px/);
});
