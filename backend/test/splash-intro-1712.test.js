import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { externalizeInline } from '../../scripts/externalize-inline.mjs';

const root = new URL('../../', import.meta.url);
const html = readFileSync(new URL('frontend/public/index.html', root), 'utf8');

// 17.12, owner: the splash on the landing was cut at 0.48 s (emblem only, no shockwave,
// no GROM wordmark); it must play like before on every page, and fit 4K and above.
test('splash intro finishes on every page, short only for reduced motion', () => {
  const s = html.slice(html.indexOf('var route = root.getAttribute(\'data-grom-route\')'), html.indexOf('function now() { return Date.now(); }'));
  assert.match(s, /var minMs = reduce \? 480 : 1150;/);
  assert.match(s, /var capMs = 2600;/);
  assert.doesNotMatch(s, /route === 'landing'/);
});

test('splash grows with the 4K UI steps, inline before the main stylesheets', () => {
  const head = html.slice(0, html.indexOf('</head>'));
  const built = externalizeInline(head, () => {});
  const critical = built.match(/<style id="grom-authed-critical">([\s\S]*?)<\/style>/)[1];
  for (const [w, z] of [['2600', '1.4'], ['3400', '1.75'], ['4600', '2.3']]) {
    assert.ok(
      critical.includes(`@media (min-width: ${w}px) and (hover: hover) and (pointer: fine) { #gromSplash .gsp-stage { zoom: ${z}; } }`),
      `${w}px → zoom ${z}`,
    );
    // same steps as the rest of the UI
    assert.ok(html.includes(`@media (min-width: ${w}px) and (hover: hover) and (pointer: fine) { :root { --gx-z: ${z}; } }`));
  }
});
