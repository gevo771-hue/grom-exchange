/**
 * Pictures of the prediction markets, small and from our own address (owner, 29.12: the first picture stayed empty for
 * more than 10 seconds). The originals weigh up to 1 MB for a 40 px tile and come without a cache lifetime.
 *
 * GET /predict/img/<file name>.webp — only names from Polymarket's picture storage, never an arbitrary address. The
 * storage owner's resizer returns 256 px WebP (3–15 KB). When it is unavailable the browser is sent to the original.
 */
import axios from 'axios';
import rateLimit from 'express-rate-limit';

const SOURCE = 'https://polymarket-upload.s3.us-east-2.amazonaws.com/';
const RESIZER = 'https://polymarket.com/_next/image';
const NAME = /^[A-Za-z0-9 _+().,%'!&=@~-]{1,240}$/;
const HIT_TTL = 7 * 24 * 3600_000;
const MISS_TTL = 10 * 60_000;
const MAX_ITEMS = 800;
const MAX_BYTES = 200 * 1024;

/** The original's address for a file name, or '' when the name is not a plain file of that storage. */
export function predictImageSource(name) {
  const n = String(name || '').replace(/\.webp$/, '');
  return NAME.test(n) && !n.includes('..') ? SOURCE + n : '';
}

async function resized(source) {
  const r = await axios.get(RESIZER, {
    params: { url: source, w: 256, q: 75 },
    responseType: 'arraybuffer', timeout: 7000, maxContentLength: MAX_BYTES, maxRedirects: 0,
    headers: { Accept: 'image/webp' },
  });
  const type = String(r.headers?.['content-type'] || '').split(';')[0].trim().toLowerCase();
  const buf = Buffer.from(r.data);
  if (!/^image\/(webp|png|jpeg|gif|avif)$/.test(type) || !buf.length) throw new Error('not a picture');
  return { buf, type };
}

export function registerPredictImage(router, { load = resized, now = Date.now } = {}) {
  const cache = new Map();
  const inflight = new Map();
  const get = (source) => {
    const hit = cache.get(source);
    if (hit && now() - hit.at < (hit.buf ? HIT_TTL : MISS_TTL)) return Promise.resolve(hit);
    if (inflight.has(source)) return inflight.get(source);
    const p = load(source).then((x) => ({ ...x, at: now() }), () => (hit?.buf ? { ...hit, at: now() - HIT_TTL + MISS_TTL } : { at: now() }))
      .then((x) => {
        cache.delete(source);
        if (cache.size >= MAX_ITEMS) cache.delete(cache.keys().next().value);
        cache.set(source, x);
        return x;
      })
      .finally(() => inflight.delete(source));
    inflight.set(source, p);
    return p;
  };
  const limiter = rateLimit({ windowMs: 60_000, max: 600, standardHeaders: true, legacyHeaders: false, validate: { trustProxy: false } });
  router.get('/predict/img/:name', limiter, async (req, res) => {
    const source = predictImageSource(req.params.name);
    if (!source) return res.status(400).set('Cache-Control', 'public, max-age=3600').end();
    const x = await get(source);
    if (!x.buf) return res.set('Cache-Control', 'public, max-age=300').redirect(302, source);
    return res.set('Content-Type', x.type)
      .set('Cache-Control', 'public, max-age=604800, stale-while-revalidate=2592000')
      .send(x.buf);
  });
}
