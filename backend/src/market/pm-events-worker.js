/**
 * Prediction worker thread (07.12). See pm-events-parse.js for the main-thread side.
 *
 * - { kind: 'page', params, url, timeout, locale, maxEvents } → downloads one catalog page from Gamma in chunks of
 *   20 events, keeps only the fields the catalog reads and makes the cards. Replies { json } with
 *   { count, seen, cards }. A refresh downloads ~25 MB per language every 90 s and far more on a full pass; all of
 *   it (TLS, unpacking, parsing, garbage collection) now happens here instead of on the server's main thread.
 * - { buf } → parses one Gamma body already downloaded by the main thread and returns the trimmed events
 *   (used when the main thread fetches a page itself).
 *
 * The thread runs at a lower CPU priority, so on the 1-vCPU server the main thread (requests) goes first.
 */
import { parentPort, workerData } from 'node:worker_threads';
import fs from 'node:fs';
import os from 'node:os';
import https from 'node:https';
import axios from 'axios';
import { slimPmEvents } from './pm-events-slim.js';
import { PM_UA, fetchPmEventsPageWith, pmSeenKeys } from './pm-events-fetch.js';
import { normalizePolymarket } from './predict-normalize.js';

const nice = Number(workerData?.nice);
if (Number.isInteger(nice) && nice > 0) {
  try {
    // Linux: the nice value is per thread; /proc/thread-self → <pid>/task/<tid>.
    const tid = Number(String(fs.readlinkSync('/proc/thread-self')).split('/').pop());
    if (Number.isInteger(tid) && tid > 0) os.setPriority(tid, nice);
  } catch (_) { /* other systems: normal priority */ }
}

const decoder = new TextDecoder('utf-8');
const agent = new https.Agent({ keepAlive: true, maxSockets: 4 });

async function getChunk(url, params, timeout) {
  const { data } = await axios.get(url, { params, timeout, headers: PM_UA, httpsAgent: agent });
  return slimPmEvents(data); // non-array (error body, bad JSON) → []
}

async function cardsPage({ url, params, timeout, locale, maxEvents }) {
  const events = await fetchPmEventsPageWith((p, t) => getChunk(url, p, t), params, timeout);
  return { count: events.length, seen: pmSeenKeys(events), cards: normalizePolymarket(events, { maxEvents, locale }) };
}

function parseBody(buf) {
  let data = null;
  try {
    data = JSON.parse(decoder.decode(buf));
  } catch (_) {
    data = null; // invalid JSON → [] (as before: axios handed back a string, not an array)
  }
  return slimPmEvents(data);
}

parentPort.on('message', async (msg) => {
  const id = msg?.id;
  try {
    const out = msg?.kind === 'page' ? await cardsPage(msg) : parseBody(msg.buf);
    parentPort.postMessage({ id, json: JSON.stringify(out) });
  } catch (e) {
    parentPort.postMessage({ id, error: String(e?.message || e) });
  }
});
