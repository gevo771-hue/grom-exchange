/**
 * Event-loop pause recorder (owner 06.12: «сервер подвисал до 1,2 с, Redis так же — найти задачу»).
 * A 250 ms ticker notices when the process was blocked; each pause is stored with the HTTP requests that were
 * running or had just finished, and the heap size, so «Здоровье» can name the cause next time.
 * Paths only (no query strings, no bodies, no IPs).
 */
import { performance, PerformanceObserver } from 'node:perf_hooks';

const MAX_BLOCKS = 50;
const RECENT_MS = 3000;
const inflight = new Map();
const finished = [];
const blocks = [];
let seq = 0;
let timer = null;

/* Background jobs (07.12: pauses came with no HTTP request in flight — «фоновая задача», but which one?).
 * Schedulers wrap their run in bgJob(name, fn); a pause lists the jobs that were running. */
const activeJobs = new Map();
const doneJobs = [];
let jobSeq = 0;
/* Garbage collection and parsing of large JSON bodies, matched to a pause by time. */
const gcs = [];
const bigParses = [];
let gcObserver = null;
let nativeParse = null;

function trim(arr, max, cutAt) {
  while (arr.length && (arr.length > max || (cutAt != null && (arr[0].end ?? arr[0].at) < cutAt))) arr.shift();
}

function runningJobNames() {
  return [...new Set([...activeJobs.values()].map((j) => j.name))];
}

/** Start a background job; returns done(). */
export function bgJobStart(name) {
  const id = ++jobSeq;
  activeJobs.set(id, { name: String(name || 'задача').slice(0, 60), t: Date.now() });
  let ended = false;
  return () => {
    if (ended) return;
    ended = true;
    const j = activeJobs.get(id);
    activeJobs.delete(id);
    if (j) {
      doneJobs.push({ ...j, end: Date.now() });
      trim(doneJobs, 300, Date.now() - 10 * 60_000);
    }
  };
}

/** Run fn as a named background job (async or sync). */
export async function bgJob(name, fn) {
  const done = bgJobStart(name);
  try { return await fn(); } finally { done(); }
}

/** Exported for tests: what was recorded around a window. */
export function jobsBetween(from, to) {
  const names = [];
  for (const j of activeJobs.values()) if (j.t <= to) names.push(j.name);
  for (const j of doneJobs) if (j.t <= to && j.end >= from) names.push(j.name);
  return [...new Set(names)].slice(0, 6);
}

function gcBetween(from, to) {
  let ms = 0; let n = 0;
  for (const g of gcs) if (g.at + g.ms >= from && g.at <= to) { ms += g.ms; n += 1; }
  return { ms: Math.round(ms), n };
}

function parsesBetween(from, to) {
  return bigParses.filter((x) => x.at >= from && x.at - x.ms <= to)
    .sort((a, b) => b.ms - a.ms).slice(0, 3);
}

/** Record a large JSON.parse (exported for tests). `where`: the code that asked for it, e.g. «token-logos.js:133». */
export function noteBigParse(ms, bytes, now = Date.now(), where = '') {
  bigParses.push({ at: now, ms: Math.round(ms), kb: Math.round(bytes / 1024), jobs: runningJobNames().slice(0, 3), ...(where ? { where } : {}) });
  trim(bigParses, 200, now - 15 * 60_000);
}

/** Record a GC (exported for tests). */
export function noteGc(ms, at = Date.now()) {
  gcs.push({ at, ms });
  trim(gcs, 400, at - 15 * 60_000);
}

/* 07.12: some big parses ran outside any named job («11 713 КБ», no task). For bodies over 1 MB the caller is
   taken from the stack (async frames included) — cheap next to such a parse. */
export function parseCaller(stack) {
  for (const line of String(stack || '').split('\n').slice(1)) {
    const m = line.match(/[\\/]src[\\/]([^():]+?\.js):(\d+)/);
    if (m && !/utils[\\/]loop-watch\.js$/.test(m[1])) return `${m[1].split(/[\\/]/).pop()}:${m[2]}`;
  }
  return '';
}

function watchGcAndParse() {
  try {
    gcObserver = new PerformanceObserver((list) => {
      for (const e of list.getEntries()) {
        if (e.duration >= 20) noteGc(e.duration, Math.round(performance.timeOrigin + e.startTime));
      }
    });
    gcObserver.observe({ entryTypes: ['gc'] });
  } catch (_) { gcObserver = null; }
  if (!nativeParse) {
    nativeParse = JSON.parse;
    const parse = nativeParse;
    /* Only large strings are timed (a length check for the rest). */
    JSON.parse = function gromTimedParse(text, reviver) {
      if (typeof text !== 'string' || text.length < 200_000) return parse(text, reviver);
      const where = text.length >= 1_000_000 ? parseCaller(new Error().stack) : '';
      const t0 = performance.now();
      try { return parse(text, reviver); } finally {
        const ms = performance.now() - t0;
        if (ms >= 50) noteBigParse(ms, text.length, Date.now(), where);
      }
    };
  }
}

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
  const from = now - lagMs - 500;
  blocks.push({
    at: now,
    lagMs: Math.round(lagMs),
    requests: uniq,
    jobs: jobsBetween(from, now),
    heapMb: Math.round(process.memoryUsage().heapUsed / 1048576),
  });
  while (blocks.length > MAX_BLOCKS) blocks.shift();
}

/* GC and parse entries arrive a moment after the pause — attach them when the pause is read. */
function enrich(b) {
  const from = b.at - b.lagMs - 500;
  const gc = gcBetween(from, b.at + 50);
  const parses = parsesBetween(from, b.at + 50).map((x) => ({ ms: x.ms, kb: x.kb, jobs: x.jobs, ...(x.where ? { where: x.where } : {}) }));
  return { ...b, gcMs: gc.ms, gcCount: gc.n, parses };
}

export function startLoopWatch({ intervalMs = 250, thresholdMs = 300 } = {}) {
  if (timer || process.env.NODE_ENV === 'test') return;
  watchGcAndParse();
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
  return blocks.filter((b) => b.at >= sinceMs).sort((a, b) => b.lagMs - a.lagMs).map(enrich);
}

/** «пауза 983 мс в 01:16:03 · фоновые задачи: прогнозы (ru) · сборка мусора 410 мс · разбор JSON 2100 КБ — 320 мс · память 158 МБ» */
export function describePause(b, tz = 'Europe/Kiev') {
  let time = '';
  try {
    time = new Intl.DateTimeFormat('ru-RU', { timeZone: tz, hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(new Date(b.at));
  } catch { time = new Date(b.at).toISOString().slice(11, 19); }
  const parts = [`пауза ${b.lagMs} мс в ${time}`];
  if (b.requests?.length) parts.push(`шли: ${b.requests.join(', ')}`);
  if (b.jobs?.length) parts.push(`фоновые задачи: ${b.jobs.join(', ')}`);
  if (b.gcMs >= 50) parts.push(`сборка мусора ${b.gcMs} мс`);
  for (const x of (b.parses || []).slice(0, 2)) {
    const from = [x.jobs?.[0], x.where].filter(Boolean).join(', ');
    parts.push(`разбор JSON ${x.kb} КБ — ${x.ms} мс${from ? ` (${from})` : ''}`);
  }
  if (!b.requests?.length && !b.jobs?.length && !(b.gcMs >= 50) && !(b.parses || []).length) {
    parts.push('HTTP-запросов не было — фоновая задача');
  }
  parts.push(`память ${b.heapMb} МБ`);
  return parts.join(' · ');
}
