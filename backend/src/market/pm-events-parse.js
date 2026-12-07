/**
 * Prediction work in a separate thread (07.12) — main-thread side. The worker is pm-events-worker.js.
 *
 * Why: the server has one CPU and one Node thread. A prediction refresh downloads ~25 MB of Gamma JSON per language
 * every 90 s and far more on a full pass (one page of 100 events is 7–15 MB). Parsing it, and even just receiving,
 * unpacking and copying it, kept the main thread busy and its garbage collector working — the pauses in «Здоровье».
 *
 * - pmCardsPage(): the worker downloads a catalog page, keeps only the fields the catalog reads (pm-events-slim.js)
 *   and makes the cards (predict-normalize.js); the main thread gets { count, seen, cards }.
 * - parsePmEvents(): used when the main thread downloads a page itself — the worker parses the bytes.
 *
 * Safety: the cards are the same as before (tests). If the worker fails, times out or cannot start, the work is done
 * on the main thread exactly as before (after 3 failures in a row the worker is skipped for 10 min). Bodies under
 * 256 KB are parsed on the main thread directly.
 */
import { Worker } from 'node:worker_threads';
import { PM_EVENTS_URL, PREDICT_CHUNK } from './pm-events-fetch.js';

export const pmParseConfig = {
  workerUrl: new URL('./pm-events-worker.js', import.meta.url),
  eventsUrl: PM_EVENTS_URL,
  minWorkerBytes: 256 * 1024,
  timeoutMs: 8000,
  maxFails: 3,
  cooldownMs: 10 * 60_000,
  maxOldGenerationSizeMb: 384,
  /** Lower CPU priority of the worker thread (Linux nice): requests on the main thread go first. */
  nice: 10,
  /** Tests: fixed time limit for a page job (default: from the page size, see pageTimeoutMs). */
  pageTimeoutMs: null,
};

const stats = { worker: 0, main: 0, fallback: 0, pages: 0, pageFallback: 0, pageMain: 0, tasks: 0, taskFallback: 0, taskMain: 0, lastError: '' };
let worker = null;
let seq = 0;
let fails = 0;
let offUntil = 0;
const pending = new Map();

function failPending(w, err) {
  for (const [id, p] of pending) {
    if (p.w !== w) continue;
    pending.delete(id);
    clearTimeout(p.timer);
    p.reject(err);
  }
}

function dropWorker(w, err) {
  if (worker === w) worker = null;
  failPending(w, err);
  w.terminate().catch(() => {});
}

function getWorker() {
  if (worker) return worker;
  const w = new Worker(pmParseConfig.workerUrl, {
    resourceLimits: { maxOldGenerationSizeMb: pmParseConfig.maxOldGenerationSizeMb },
    workerData: { nice: pmParseConfig.nice },
  });
  w.unref(); // never keeps the process alive on its own
  w.on('message', (msg) => {
    const p = pending.get(msg?.id);
    if (!p) return;
    pending.delete(msg.id);
    clearTimeout(p.timer);
    if (typeof msg.json === 'string') p.resolve(msg.json);
    else p.reject(new Error(msg.error || 'parse worker: empty reply'));
  });
  w.on('error', (err) => dropWorker(w, err));
  w.on('exit', (code) => {
    if (worker === w) worker = null;
    failPending(w, new Error(`parse worker exited (${code})`));
  });
  worker = w;
  return w;
}

/** Send one job; resolves with the worker's JSON string. */
function runJob(message, transfer, timeoutMs) {
  return new Promise((resolve, reject) => {
    let w;
    try {
      w = getWorker();
    } catch (e) {
      reject(e);
      return;
    }
    const id = ++seq;
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('parse worker timeout'));
      dropWorker(w, new Error('parse worker restarted after a timeout'));
    }, timeoutMs);
    pending.set(id, { resolve, reject, timer, w });
    try {
      w.postMessage({ ...message, id }, transfer);
    } catch (e) {
      pending.delete(id);
      clearTimeout(timer);
      reject(e);
    }
  });
}

function noteFailure(e) {
  fails += 1;
  stats.lastError = String(e?.message || e).slice(0, 200);
  if (fails >= pmParseConfig.maxFails) {
    fails = 0;
    offUntil = Date.now() + pmParseConfig.cooldownMs;
    console.warn(`[predict] parse worker skipped for ${Math.round(pmParseConfig.cooldownMs / 60000)} min: ${stats.lastError}`);
  }
}

function toBytes(data) {
  if (data instanceof Uint8Array) return data; // Buffer too
  if (data instanceof ArrayBuffer) return new Uint8Array(data);
  return null;
}

/** Main-thread parse with the old semantics: like axios' JSON parsing (BOM stripped), non-array or bad JSON → []. */
function parseText(text) {
  let s = String(text);
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  try {
    const data = JSON.parse(s);
    return Array.isArray(data) ? data : [];
  } catch (_) {
    return [];
  }
}

function parseHere(bytes) {
  return parseText(Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString('utf8'));
}

/**
 * Body of a Gamma `/events` response (fetched with responseType 'arraybuffer') → array of events.
 * Already-parsed input (an array, e.g. from a test double) is returned as is.
 */
export async function parsePmEvents(data) {
  if (Array.isArray(data)) return data;
  const bytes = toBytes(data);
  if (!bytes) return typeof data === 'string' ? parseText(data) : [];
  if (bytes.byteLength < pmParseConfig.minWorkerBytes || Date.now() < offUntil) {
    stats.main += 1;
    return parseHere(bytes);
  }
  try {
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes); // the original stays here for the fallback; the copy is moved, not cloned
    const json = await runJob({ buf: copy }, [copy.buffer], pmParseConfig.timeoutMs);
    fails = 0;
    stats.worker += 1;
    return JSON.parse(json);
  } catch (e) {
    noteFailure(e);
    stats.fallback += 1;
    return parseHere(bytes);
  }
}

/** Time a page may take: its chunks one after another (each up to `timeout`), plus room for the work. */
function pageTimeoutMs(params, timeout) {
  if (pmParseConfig.pageTimeoutMs) return pmParseConfig.pageTimeoutMs;
  const chunks = Math.max(1, Math.ceil((Number(params?.limit) || 0) / PREDICT_CHUNK));
  return chunks * (timeout + 5000) + 10_000;
}

/**
 * One catalog page as cards, made in the worker: { count, seen, cards }.
 * fallback() makes the same page on the main thread; it is used when the worker is unavailable.
 */
export async function pmCardsPage({ params, locale, maxEvents, timeout = 10000, fallback }) {
  if (Date.now() >= offUntil) {
    try {
      const json = await runJob(
        { kind: 'page', url: pmParseConfig.eventsUrl, params, timeout, locale, maxEvents },
        [],
        pageTimeoutMs(params, timeout),
      );
      fails = 0;
      stats.pages += 1;
      return JSON.parse(json);
    } catch (e) {
      noteFailure(e);
      stats.pageFallback += 1;
    }
  } else {
    stats.pageMain += 1;
  }
  return fallback();
}

/**
 * Another big download done in the worker (07.12), e.g. the LI.FI token list of the Stocks section: { result }.
 * fallback() does the same work on the main thread when the worker is unavailable. A failed upstream request
 * inside the worker rejects without a fallback — the same as that request failing on the main thread.
 */
export async function workerTask(kind, payload, { timeoutMs = 60_000, fallback }) {
  if (Date.now() < offUntil) {
    stats.taskMain += 1;
    return fallback();
  }
  let json;
  try {
    json = await runJob({ ...payload, kind }, [], timeoutMs);
    fails = 0;
    stats.tasks += 1;
  } catch (e) {
    noteFailure(e);
    stats.taskFallback += 1;
    return fallback();
  }
  const reply = JSON.parse(json);
  if (reply && reply.upstreamError) throw new Error(reply.upstreamError);
  return reply ? reply.result : undefined;
}

export function pmParseStats() {
  return { ...stats, workerAlive: !!worker, skippedUntil: offUntil > Date.now() ? new Date(offUntil).toISOString() : null };
}

/** Tests: stop the worker and clear counters. */
export async function resetPmParseWorker() {
  const w = worker;
  worker = null;
  fails = 0;
  offUntil = 0;
  for (const k of Object.keys(stats)) stats[k] = k === 'lastError' ? '' : 0;
  if (w) {
    failPending(w, new Error('reset'));
    await w.terminate().catch(() => {});
  }
}
