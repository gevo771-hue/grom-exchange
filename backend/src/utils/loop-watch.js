/**
 * Event-loop pause recorder (owner 06.12: «сервер подвисал до 1,2 с, Redis так же — найти задачу»).
 * A 250 ms ticker notices when the process was blocked; each pause is stored with the HTTP requests that were
 * running or had just finished, and the heap size, so «Здоровье» can name the cause next time.
 * Paths only (no query strings, no bodies, no IPs).
 */
import fs from 'node:fs';
import os from 'node:os';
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
  return [...new Set([...activeJobs.values()].map((j) => j.name))].filter((n) => !waitingJobs.has(n));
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

/* A job that only waits for its turn (utils/heavy-gate.js) uses no CPU: a pause must not name it (26.12). */
const waitingJobs = new Set();
export function bgJobWaiting(name, on) {
  if (!name) return;
  if (on) waitingJobs.add(name); else waitingJobs.delete(name);
}

/** Exported for tests: what was recorded around a window. */
export function jobsBetween(from, to) {
  const names = [];
  for (const j of activeJobs.values()) if (j.t <= to && !waitingJobs.has(j.name)) names.push(j.name);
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

/** Record a GC (exported for tests). 07.12: every GC ≥ 1 ms, not only ≥ 20 ms — a pause made of many short
 * collections showed «сборка мусора 0 мс»; the pulse reads pauses within 90 s, so 5 min is kept. */
export function noteGc(ms, at = Date.now()) {
  gcs.push({ at, ms });
  trim(gcs, 3000, at - 5 * 60_000);
}

/* 07.12: some pauses had no GC, no big parse and no request in the record. Each tick keeps a cheap CPU
   snapshot — this (main) thread, the whole process, the whole machine — so a pause says who had the CPU:
   the main thread itself, other threads of the server (GC helpers, gzip, workers), other programs, or the
   host (steal). Linux; elsewhere only the process total. Times in ms. */
const CLK_MS = 10; // USER_HZ = 100 on Linux

/** /proc/stat «cpu …» line → { busy, idle, steal } ms (all CPUs together). */
export function parseProcStat(text) {
  const m = /^cpu\s+([\d\s]+)$/m.exec(String(text || ''));
  if (!m) return null;
  const v = m[1].trim().split(/\s+/).map(Number);
  if (v.length < 4 || !v.every(Number.isFinite)) return null;
  const [user, nice, system, idle, iowait = 0, irq = 0, softirq = 0, steal = 0] = v;
  return { busy: (user + nice + system + irq + softirq) * CLK_MS, idle: (idle + iowait) * CLK_MS, steal: steal * CLK_MS };
}

/** /proc/…/task/<tid>/stat → utime + stime ms (the name in brackets may contain spaces). */
export function parseTaskStat(text) {
  const s = String(text || '');
  const i = s.lastIndexOf(')');
  if (i < 0) return null;
  const f = s.slice(i + 2).split(' ');
  const ut = Number(f[11]);
  const st = Number(f[12]);
  return Number.isFinite(ut) && Number.isFinite(st) ? (ut + st) * CLK_MS : null;
}

const linux = process.platform === 'linux';
/* 4 reads a second: the files stay open and are re-read from the start (procfs regenerates them at offset 0). */
const procFds = new Map();
const procBuf = Buffer.alloc(4096);
function readProc(path) {
  let fd = procFds.get(path);
  try {
    if (fd == null) { fd = fs.openSync(path, 'r'); procFds.set(path, fd); }
    const n = fs.readSync(fd, procBuf, 0, procBuf.length, 0);
    return procBuf.toString('latin1', 0, n);
  } catch {
    if (fd != null) { try { fs.closeSync(fd); } catch { /* gone */ } procFds.delete(path); }
    return '';
  }
}

function mainThreadCpuMs() {
  if (typeof process.threadCpuUsage === 'function') {
    try { const t = process.threadCpuUsage(); return (t.user + t.system) / 1000; } catch { /* below */ }
  }
  /* Node 20: this thread's line; /proc/thread-self is the calling thread (the main one — the ticker runs there). */
  return linux ? parseTaskStat(readProc('/proc/thread-self/stat')) : null;
}

/** One snapshot (exported for tests). */
export function cpuSnapshot() {
  let proc = null;
  try { const u = process.cpuUsage(); proc = (u.user + u.system) / 1000; } catch { /* none */ }
  const sys = linux ? parseProcStat(readProc('/proc/stat')) : null;
  return { proc, main: mainThreadCpuMs(), sys };
}

let cpuCount = 0;
function cpus() {
  if (!cpuCount) {
    try { cpuCount = typeof os.availableParallelism === 'function' ? os.availableParallelism() : os.cpus().length; } catch { cpuCount = 1; }
  }
  return cpuCount || 1;
}

/** Who had the CPU between two snapshots → { mainMs, threadsMs, othersMs, stealMs, cpus } (exported for tests). */
export function cpuDelta(a, b, ncpu = cpus()) {
  if (!a || !b) return null;
  const d = (x, y) => (x != null && y != null ? Math.max(0, y - x) : null);
  const proc = d(a.proc, b.proc);
  const main = d(a.main, b.main);
  const out = { cpus: ncpu };
  if (main != null) out.mainMs = Math.round(main);
  if (proc != null) {
    if (main != null) out.threadsMs = Math.round(Math.max(0, proc - main));
    else out.procMs = Math.round(proc);
  }
  if (a.sys && b.sys) {
    const busy = d(a.sys.busy, b.sys.busy);
    if (busy != null && proc != null) out.othersMs = Math.round(Math.max(0, busy - proc));
    out.stealMs = Math.round(d(a.sys.steal, b.sys.steal) || 0);
  }
  return out;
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
        if (e.duration >= 1) noteGc(e.duration, Math.round(performance.timeOrigin + e.startTime));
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

/** Record one pause (exported for tests). `cpu`: cpuDelta() over the pause, if known. */
export function notePause(lagMs, now = Date.now(), cpu = null) {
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
    ...(cpu ? { cpu } : {}),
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
  let snap = cpuSnapshot();
  timer = setInterval(() => {
    const now = performance.now();
    const lag = now - last - intervalMs;
    last = now;
    const prev = snap;
    snap = cpuSnapshot();
    if (lag >= thresholdMs) notePause(lag, Date.now(), cpuDelta(prev, snap));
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
  /* Who had the CPU during the pause (07.12): the main thread itself, other threads of the server, other programs, the host. */
  const c = b.cpu;
  if (c) {
    const bits = [];
    if (c.mainMs != null) bits.push(`основной поток ${c.mainMs} мс`);
    if (c.threadsMs >= 10) bits.push(`другие потоки сервера ${c.threadsMs} мс`);
    if (c.procMs != null) bits.push(`сервер ${c.procMs} мс`);
    if (c.othersMs >= 10) bits.push(`другие программы ${c.othersMs} мс`);
    if (c.stealMs >= 10) bits.push(`хостинг забрал ${c.stealMs} мс`);
    if (bits.length) parts.push(`процессор: ${bits.join(', ')}${c.cpus > 1 ? ` (ядер ${c.cpus})` : ''}`);
  }
  parts.push(`память ${b.heapMb} МБ`);
  return parts.join(' · ');
}
