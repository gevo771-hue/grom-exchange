import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = (f) => readFileSync(new URL(`../../frontend/public/${f}`, import.meta.url), 'utf8');
const html = read('index.html');

function page() {
  const cl = () => { const s = new Set(); return { add: (c) => s.add(c), remove: (c) => s.delete(c), contains: (c) => s.has(c) }; };
  const timers = [];
  const ctx = { document: { documentElement: { classList: cl() }, body: { classList: cl() } }, clearTimeout() {}, setTimeout: (f, ms) => { timers.push([f, ms]); return 1; } };
  ctx.window = ctx;
  vm.runInNewContext(/function gromPerpsBoot\(on\) \{[\s\S]*?\n\}\n/.exec(html)[0], ctx);
  return { ctx, timers, html: ctx.document.documentElement.classList, body: ctx.document.body.classList };
}

test('Trade: the desk stays hidden until the market overview is here', () => {
  const p = page();
  p.ctx.gromPerpsBoot(true);
  assert.ok(p.html.contains('gpd-boot') && p.body.contains('gpd-discover-on'));
  p.ctx.gromPerpsBoot(false);
  assert.ok(!p.html.contains('gpd-boot') && !p.body.contains('gpd-discover-on'));
});

test('Trade: the desk is shown when the overview does not arrive in 10 s', () => {
  const p = page();
  p.ctx.gromPerpsBoot(true);
  assert.equal(p.timers[0][1], 10000);
  p.timers[0][0]();
  assert.ok(!p.html.contains('gpd-boot') && !p.body.contains('gpd-discover-on'));
});

test('Trade: another section after the overview has loaded keeps its state', () => {
  const p = page();
  p.ctx.gromPerpsDiscover = {};
  p.body.add('gpd-discover-on');
  p.ctx.gromPerpsBoot(false);
  assert.ok(p.body.contains('gpd-discover-on'));
});

test('Trade: wired before the section is shown, links to one market skip it', () => {
  const a = html.indexOf("gromPerpsBoot(page === 'futures'");
  assert.ok(a > 0 && a < html.indexOf("el.classList.add('active');\n  } else {\n    const land", a));
  assert.match(html, /&& !\/\[\?&\]\(pair\|perp\)=\/\.test\(location\.search\) && !window\.__gromPerpLink\)/);
  assert.match(html, /html\.gpd-boot body \.mobile-dock\.mobile-dock--fut, [^{]*\{ visibility: hidden !important/);
  assert.match(read('grom-explore.css'), /html\[data-grom-route="futures"\]:not\(\.gpd-boot\) body:not\(\.gpd-discover-on\) \.gbn/);
  /* in the page itself: the overview's stylesheet can arrive after its code */
  assert.match(html, /body\.gpd-discover-on:has\(#page-futures\.active\) \.mobile-dock\.mobile-dock--fut, [^{]*\{ display: none !important/);
  /* opened by its address: decided in <head>, before the first paint */
  assert.ok(html.indexOf("if (route === 'futures' && !/[?&](pair|perp)=/") < html.indexOf('<body>'));
  assert.match(read('grom-perps-discover.js'), /classList\.remove\('gpd-boot'\)/);
});
