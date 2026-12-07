/**
 * Gamma `/events` responses are parsed in a separate thread (07.12).
 *
 * Why: the server has one CPU and one Node thread. A chunk of 20 top prediction events is ~5 MB of JSON, and
 * parsing it on the main thread paused every request for ~0.4 s (pause recorder, deploy #391). The worker
 * (pm-events-worker.js) parses the bytes, keeps only the fields the catalog reads (pm-events-slim.js) and returns
 * a ~4× smaller JSON string, so the main thread does a fraction of the work.
 *
 * Safety: the result feeds the same code as before and gives the same catalog. If the worker fails, times out or
 * cannot start, this falls back to parsing on the main thread exactly as before (after 3 failures in a row the
 * worker is skipped for 10 min). Small responses (< 256 KB) are parsed on the main thread directly.
 */
import { Worker } from 'node:worker_threads';

export const pmParseConfig = {
  workerUrl: new URL('./pm-events-worker.js', import.meta.url),
  minWorkerBytes: 256 * 1024,
  timeoutMs: 8000,
  maxFails: 3,
  cooldownMs: 10 * 60_000,
  maxOldGenerationSizeMb: 256,
};

const stats = { worker: 0, main: 0, fallback: 0, lastError: '' };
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

function viaWorker(bytes) {
  return new Promise((resolve, reject) => {
    let w;
    try {
      w = getWorker();
    } catch (e) {
      reject(e);
      return;
    }
    const id = ++seq;
    const copy = new Uint8Array(bytes.byteLength);
    copy.set(bytes); // the original stays here for the fallback; the copy is moved, not cloned
    const timer = setTimeout(() => {
      pending.delete(id);
      reject(new Error('parse worker timeout'));
      dropWorker(w, new Error('parse worker restarted after a timeout'));
    }, pmParseConfig.timeoutMs);
    pending.set(id, { resolve, reject, timer, w });
    try {
      w.postMessage({ id, buf: copy }, [copy.buffer]);
    } catch (e) {
      pending.delete(id);
      clearTimeout(timer);
      reject(e);
    }
  });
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
    const json = await viaWorker(bytes);
    fails = 0;
    stats.worker += 1;
    return JSON.parse(json);
  } catch (e) {
    fails += 1;
    stats.fallback += 1;
    stats.lastError = String(e?.message || e).slice(0, 200);
    if (fails >= pmParseConfig.maxFails) {
      fails = 0;
      offUntil = Date.now() + pmParseConfig.cooldownMs;
      console.warn(`[predict] parse worker skipped for ${Math.round(pmParseConfig.cooldownMs / 60000)} min: ${stats.lastError}`);
    }
    return parseHere(bytes);
  }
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
  stats.worker = 0; stats.main = 0; stats.fallback = 0; stats.lastError = '';
  if (w) {
    failPending(w, new Error('reset'));
    await w.terminate().catch(() => {});
  }
}
