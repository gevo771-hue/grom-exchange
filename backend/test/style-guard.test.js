import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');
const m = src.match(/<script id="grom-style-guard">([\s\S]*?)<\/script>/);

function setup() {
  const on = {}, timers = [], attrs = {}, head = [];
  let every;
  const section = id => ({ hasAttribute: k => !!attrs[id]?.[k], setAttribute: (k) => { (attrs[id] ||= {})[k] = 1; }, removeAttribute: (k) => { delete attrs[id]?.[k]; } });
  const pages = { 'page-futures': section('page-futures'), 'page-markets': section('page-markets'), 'page-xstocks': section('page-xstocks'), 'page-packs': section('page-packs') };
  const parent = {
    insertBefore: (el, before) => { el.parentNode = parent; head.splice(head.indexOf(before), 0, el); },
    removeChild: el => { head.splice(head.indexOf(el), 1); el.parentNode = null; },
  };
  const link = (id, href) => { const l = { tagName: 'LINK', rel: 'stylesheet', id, href, sheet: null, parentNode: parent }; head.push(l); return l; };
  let now = 1000;
  const c = vm.createContext({ location: { origin: 'https://grom.exchange' }, Date: { now: () => now },
    setTimeout: (fn, ms) => timers.push({ fn, ms }), setInterval: fn => { every = fn; },
    document: { hidden: false, head: {}, addEventListener: (n, fn) => { on[n] = fn; }, getElementById: id => pages[id] || head.find(l => l.id === id) || null,
      createElement: () => ({ tagName: 'LINK' }), querySelectorAll: () => head.slice() },
    addEventListener: (n, fn) => { on['w:' + n] = fn; } });
  c.window = c;
  vm.runInContext(m[1], c);
  return { on, timers, attrs, head, link, c, tick: ms => { now += ms; every(); } };
}
const CSS = 'https://grom.exchange/grom-perps-discover.f1fa59f1.css';

test('a section waits under the spinner and its failed stylesheet is asked for again until it arrives', () => {
  const f = setup();
  const first = f.link('grom-perps-discover-style', CSS);
  f.c.gromStyleSync();
  assert.ok(f.attrs['page-markets']['data-css-wait'] && f.attrs['page-futures']['data-css-wait']);
  f.on.error({ target: first });
  f.timers.shift().fn();
  assert.equal(f.head.length, 1);
  assert.equal(f.head[0].href, CSS + '?r=1');
  assert.equal(f.head[0].id, 'grom-perps-discover-style');
  f.on.error({ target: f.head[0] });
  f.timers.shift().fn();
  assert.equal(f.head[0].href, 'https://grom.exchange/grom-perps-discover.css?r=2', 'the plain name when the hashed file may be gone');
  assert.ok(f.attrs['page-markets']['data-css-wait']);
  f.head[0].sheet = { cssRules: [1] };
  f.on.load({ target: f.head[0] });
  assert.ok(!f.attrs['page-markets']['data-css-wait'] && !f.attrs['page-futures']['data-css-wait']);
});
test('a stylesheet that hangs or comes back empty counts as failed', () => {
  const f = setup();
  f.link('grom-stocks-style', 'https://grom.exchange/grom-stocks.css');
  f.tick(0); f.tick(5000); assert.equal(f.timers.length, 0);
  f.tick(5000); assert.equal(f.timers.length, 1);
  f.timers.shift().fn();
  f.head[0].sheet = { cssRules: [] };
  f.on.load({ target: f.head[0] });
  assert.equal(f.timers.length, 1);
  assert.ok(f.attrs['page-xstocks']['data-css-wait']);
});
test('other sites stylesheets are left alone; coming back online retries at once', () => {
  const f = setup();
  const alien = f.link('', 'https://fonts.example/x.css');
  f.on.error({ target: alien });
  assert.equal(f.timers.length, 0);
  const own = f.link('grom-packs-style', 'https://grom.exchange/grom-packs.css');
  f.on.error({ target: own });
  f.on['w:online']();
  assert.equal(f.head[1].href, 'https://grom.exchange/grom-packs.css?r=1');
});
test('every stylesheet added by hand for a section is known to the guard', () => {
  const ids = [...src.matchAll(/\.id = '(grom-[a-z-]+-style)'; \w+\.rel = 'stylesheet'/g)].map(x => x[1]);
  assert.ok(ids.length >= 4);
  for (const id of new Set(ids)) if (!['grom-earn-style', 'grom-home-hero-style'].includes(id)) assert.ok(m[1].includes("'" + id + "'"), id);
});
