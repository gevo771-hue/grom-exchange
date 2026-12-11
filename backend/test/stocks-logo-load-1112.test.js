import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';

/* Stock logos (grom-stocks.js): a logo that loaded must not turn into initials on one blank canvas sample
   (iPhone Safari, first visit, «Тренды за 24 ч», 11.12), and a failed logo request is retried before giving up. */
const src = readFileSync(new URL('../../frontend/public/grom-stocks.js', import.meta.url), 'utf8');
const a = src.indexOf('  var LOGO_ROUTE');
const b = src.indexOf('  var toastT = 0;', a);
assert.ok(a > 0 && b > a, 'logo helpers found');
const helpers = src.slice(a, b);

function classList() {
  const set = new Set(['gs-lg']);
  return {
    add: (c) => set.add(c), remove: (c) => set.delete(c), contains: (c) => set.has(c),
    toggle: (c, on) => (on ? set.add(c) : set.delete(c)), has: (c) => set.has(c),
  };
}
function setup({ blankSamples = 0, blankForever = false } = {}) {
  let samples = 0;
  const timers = [];
  const ctx = {
    Promise,
    setTimeout: (f) => { timers.push(f); return timers.length; },
    requestAnimationFrame: (f) => f(),
    createImageBitmap: async (img) => ({ fromImg: img, close() {} }),
    document: {
      createElement: () => ({
        getContext: () => ({
          drawImage() {},
          getImageData: (_x, _y, w, h) => {
            samples++;
            const blank = blankForever || samples <= blankSamples;
            return { data: new Uint8ClampedArray(w * h * 4).fill(blank ? 0 : 200) };
          },
        }),
      }),
    },
  };
  vm.createContext(ctx);
  vm.runInContext(helpers + '\nthis.onImgLoad = onImgLoad; this.onImgError = onImgError;', ctx);
  const box = { classList: classList(), style: { width: '36px' }, textContent: '', getAttribute: (k) => ({ 'data-ini': 'NV', 'data-h': '120' }[k]) };
  const attrs = { src: '/api/market/stocks/logo/NVDA.png' };
  const img = {
    tagName: 'IMG', parentNode: box, naturalWidth: 250, isConnected: true, style: {},
    get src() { return 'https://grom.exchange' + attrs.src; },
    set src(v) { attrs.src = v; },
    get currentSrc() { return this.src; },
    getAttribute: (k) => (k in attrs ? attrs[k] : null),
    setAttribute: (k, v) => { attrs[k] = String(v); },
    removeAttribute: (k) => { delete attrs[k]; },
    hasAttribute: (k) => k in attrs,
  };
  const flush = async () => {
    for (let i = 0; i < 20; i++) {
      await new Promise((r) => setImmediate(r));
      const f = timers.shift();
      if (f) f();
    }
  };
  return { ctx, img, box, attrs, flush };
}

test('a logo whose first samples come out blank is kept, not replaced by initials', async () => {
  const { ctx, img, box, flush } = setup({ blankSamples: 2 });
  ctx.onImgLoad({ target: img });
  assert.ok(!box.classList.has('ini'), 'no initials on the first blank sample');
  await flush();
  assert.ok(box.classList.has('ok'), 'logo shown after a later sample');
  assert.ok(!box.classList.has('ini'));
  assert.equal(box.textContent, '');
});

test('a picture that stays blank after every re-check still falls back to initials', async () => {
  const { ctx, img, box, flush } = setup({ blankForever: true });
  ctx.onImgLoad({ target: img });
  await flush();
  assert.ok(box.classList.has('ini'));
  assert.equal(box.textContent, 'NV');
});

test('a failed logo request is retried on our route, then the logo host, then without CORS', async () => {
  const { ctx, img, box, attrs, flush } = setup();
  ctx.onImgError({ target: img });
  assert.equal(attrs.src, '/api/market/stocks/logo/NVDA.png', 'retry waits a moment');
  await flush();
  assert.equal(attrs.src, '/api/market/stocks/logo/NVDA.png?r=1');
  ctx.onImgError({ target: img });
  assert.match(attrs.src, /financialmodelingprep\.com\/image-stock\/NVDA\.png$/);
  assert.equal(attrs.crossorigin, 'anonymous');
  ctx.onImgError({ target: img });
  assert.equal(attrs.crossorigin, undefined, 'second try on the logo host without CORS');
  assert.ok(!box.classList.has('ini'));
  ctx.onImgError({ target: img });
  assert.ok(box.classList.has('ini'), 'initials only after every source failed');
});
