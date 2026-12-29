import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import express from 'express';
import { predictImageSource, registerPredictImage } from '../src/market/predict-image.js';

const S3 = 'https://polymarket-upload.s3.us-east-2.amazonaws.com/';
const html = readFileSync(new URL('../../frontend/public/index.html', import.meta.url), 'utf8');

async function server(load, now) {
  const app = express(); const r = express.Router();
  registerPredictImage(r, { load, ...(now ? { now } : {}) });
  app.use('/api/market', r);
  const s = await new Promise((ok) => { const x = app.listen(0, '127.0.0.1', () => ok(x)); });
  return { get: (p) => fetch('http://127.0.0.1:' + s.address().port + '/api/market/predict/img/' + p, { redirect: 'manual' }), close: () => s.close() };
}

test('only file names of the picture storage are accepted', () => {
  assert.equal(predictImageSource('dota2-7ffacddb21.jpg.webp'), S3 + 'dota2-7ffacddb21.jpg');
  assert.equal(predictImageSource('republicans+2028.png.webp'), S3 + 'republicans+2028.png');
  for (const bad of ['', '../x.png', 'a/b.png', 'http://evil.test/x.png', 'x?y=1', 'a\\b', 'x#y', 'a'.repeat(300)]) assert.equal(predictImageSource(bad), '', bad);
});

test('a small picture is served once from the source and then from memory, kept for a week', async () => {
  let n = 0;
  const s = await server(async (u) => { n++; assert.equal(u, S3 + 'dota2-7ffacddb21.jpg'); return { buf: Buffer.from('pic'), type: 'image/webp' }; });
  try {
    const rs = await Promise.all([1, 2, 3].map(() => s.get('dota2-7ffacddb21.jpg.webp')));
    for (const r of rs) { assert.equal(r.status, 200); assert.equal(r.headers.get('content-type'), 'image/webp'); assert.match(r.headers.get('cache-control'), /max-age=604800/); }
    assert.equal(n, 1);
    assert.equal((await s.get('a%2Fb.png.webp')).status, 400);
  } finally { s.close(); }
});

test('the resizer is down: the browser gets the original, and the next try is not at every request', async () => {
  let n = 0;
  const s = await server(async () => { n++; throw new Error('down'); });
  try {
    for (let i = 0; i < 2; i++) { const r = await s.get('x.png.webp'); assert.equal(r.status, 302); assert.equal(r.headers.get('location'), S3 + 'x.png'); assert.match(r.headers.get('cache-control'), /max-age=300/); }
    assert.equal(n, 1);
  } finally { s.close(); }
});

test('an old picture stays when its renewal fails', async () => {
  let t = 1e12, ok = true;
  const s = await server(async () => { if (!ok) throw new Error('down'); return { buf: Buffer.from('pic'), type: 'image/webp' }; }, () => t);
  try {
    assert.equal((await s.get('x.png.webp')).status, 200);
    t += 8 * 864e5; ok = false;
    assert.equal((await s.get('x.png.webp')).status, 200);
  } finally { s.close(); }
});

test('the page asks for the small picture and falls back to the original once', () => {
  const src = html.slice(html.indexOf('window.gromPredictImg = function'), html.indexOf('/* 29.12: Trade opens with its logos.'));
  const window = {}; vm.runInNewContext(src, { window, encodeURIComponent, String });
  assert.equal(window.gromPredictImg(S3 + 'republicans+2028.png'), '/api/market/predict/img/republicans%2B2028.png.webp');
  assert.equal(window.gromPredictImg('https://other.test/x.png'), 'https://other.test/x.png');
  assert.equal(window.gromPredictImg(S3 + 'a/b.png'), S3 + 'a/b.png');
  const a = { 'data-o': 'orig' }, img = { style: {}, src: 'small', getAttribute: (k) => a[k] || null, removeAttribute: (k) => { delete a[k]; } };
  window.gromPredictImgErr(img); assert.equal(img.src, 'orig'); assert.equal(img.style.display, undefined);
  window.gromPredictImgErr(img); assert.equal(img.style.display, 'none');
});

test('a redraw of the list keeps the pictures, the first ones are not lazy', () => {
  assert.match(html, /if \(old\) \{ delete had\[u\]; im\.replaceWith\(old\); \}/);
  assert.match(html, /predictImgHtml\(m, 'gwx-card-img', i < 4\)/);
  assert.doesNotMatch(html, /class="gwx-card-img" src="' \+ escA\(m\.img\)/);
});
