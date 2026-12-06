/**
 * Event-loop pause recorder (owner 06.12: «сервер подвисал до 1,2 с, Redis так же — найти задачу»).
 * A 250 ms ticker notices when the process was blocked; each pause is stored with the HTTP requests that were
 * running or had just finished, and the heap size, so «Здоровье» can name the cause next time.
 * Paths only (no query strings, no bodies, no IPs).
 */
import { performance } from 'node:perf_hooks';

const MAX_BLOCKS = 50;
const RECENT_MS = 3000;
const inflight = new Map();
const finished = [];
const blocks = [];
let seq = 0;
let timer = null;

function cleanPath(req) {
  return String(req.originalUrl || req.url || '').split('?')[0].replace(/0x[0-9a-fA-F]{40}/g, '0x…').slice(0, 80);
}

/** Express middleware: remember which requests are running. */
export function trackRequest(req, res, next) {
  const id = ++seq;
  const entry = { m: req.method, p: cleanPath(req), t: Date.now() };
  inflight.set(id, entry);
  let done = false;
  const end = () => {
    if (done) return;
    done = true;
    inflight.delete(id);
    finished.push({ ...entry, end: Date.now() });
    const cut = Date.now() - RECENT_MS;
    while (finished.length && (finished[0].end < cut || finished.length > 200)) finished.shift();
  };
  res.on('finish', end);
  res.on('close', end);
  next();
}

/** Record one pause (exported for tests). */
export function notePause(lagMs, now = Date.now()) {
  const reqs = [...inflight.values(), ...finished.filter((r) => r.end >= now - lagMs - 500)]
    .map((r) => `${r.m} ${r.p}${r.end ? ` (${r.end - r.t}мс)` : ' (идёт)'}`);
  const uniq = [...new Set(reqs)].slice(0, 6);
  blocks.push({ at: now, lagMs: Math.round(lagMs), requests: uniq, heapMb: Math.round(process.memoryUsage().heapUsed / 1048576) });
  while (blocks.length > MAX_BLOCKS) blocks.shift();
}

export function startLoopWatch({ intervalMs = 250, thresholdMs = 300 } = {}) {
  if (timer || process.env.NODE_ENV === 'test') return;
  let last = performance.now();
  timer = setInterval(() => {
    const now = performance.now();
    const lag = now - last - intervalMs;
    last = now;
    if (lag >= thresholdMs) notePause(lag);
  }, intervalMs);
  timer.unref?.();
}

/** Pauses since `sinceMs` (epoch ms), worst first. */
export function recentPauses(sinceMs) {
  return blocks.filter((b) => b.at >= sinceMs).sort((a, b) => b.lagMs - a.lagMs);
}

/** «пауза 1195 мс в 19:10:36 · шли: GET /api/x (1200мс) · память 310 МБ» */
export function describePause(b, tz = 'Europe/Kiev') {
  let time = '';
  try {
    time = new Intl.DateTimeFormat('ru-RU', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(b.at));
  } catch { time = new Date(b.at).toISOString().slice(11, 19); }
  const what = b.requests.length ? `шли: ${b.requests.join(', ')}` : 'HTTP-запросов не было — фоновая задача';
  return `пауза ${b.lagMs} мс в ${time} · ${what} · память ${b.heapMb} МБ`;
}
