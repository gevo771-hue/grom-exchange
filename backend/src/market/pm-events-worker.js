/**
 * Prediction worker thread (07.12). See pm-events-parse.js for the main-thread side.
 *
 * - { kind: 'page', params, url, timeout, locale, maxEvents } → downloads one catalog page from Gamma in chunks of
 *   20 events, keeps only the fields the catalog reads and makes the cards. Replies { json } with
 *   { count, seen, cards }. A refresh downloads ~25 MB per language every 90 s and far more on a full pass; all of
 *   it (TLS, unpacking, parsing, garbage collection) now happens here instead of on the server's main thread.
 * - { buf } → parses one Gamma body already downloaded by the main thread and returns the trimmed events
 *   (used when the main thread fetches a page itself).
 * - { kind: 'stockLifi', … } → the Stocks section's LI.FI token list: downloads, keeps the stock tokens, writes the
 *   disk cache and replies { result } (or { upstreamError } when LI.FI fails).
 * - { kind: 'coinIndex', … } → the token-logo index from LI.FI's token list of 14 networks.
 * - { kind: 'cgList' | 'cgCoins' | 'cgPlatforms', … } → the CoinGecko coin list (cg-coin-list.js), kept here.
 * - { kind: 'holdingsTokens', … } → the swap's «You pay» discovery list from LI.FI's tokens of 14 networks.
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
import { pickStockLifiTokens } from './stocks-universe.js';
import { buildCoinIndex, coinIndexToJson } from '../liquidity/token-logos.js';
import { coinAddrLines, coinsByIds } from './cg-coin-list.js';
import { buildHoldingsPayload, holdingsToJson } from '../liquidity/holdings-tokens.js';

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

/** Stocks: LI.FI /tokens of the stock networks (~7 MB, 22 000 tokens) → only the stock tokens (~2 MB). */
async function stockLifi({ url, params, headers, timeout, maxContentLength, diskPath }) {
  let data;
  try {
    ({ data } = await axios.get(url, { params, timeout, headers, maxContentLength, httpsAgent: agent }));
  } catch (e) {
    return { upstreamError: String(e?.message || e) };
  }
  const result = pickStockLifiTokens(data);
  if (diskPath && Object.keys(result).length) {
    try { fs.writeFileSync(diskPath, JSON.stringify({ ts: Date.now(), tokens: result }), 'utf8'); } catch (_) { /* cache only */ }
  }
  return { result };
}

/** Token logos: LI.FI /tokens of 14 networks (~8 MB) → the contract→coin and coin→logos index. */
async function coinIndex({ url, params, headers, timeout, maxContentLength }) {
  let data;
  try {
    ({ data } = await axios.get(url, { params, timeout, headers, maxContentLength, httpsAgent: agent }));
  } catch (e) {
    return { upstreamError: String(e?.message || e) };
  }
  return { result: coinIndexToJson(buildCoinIndex(data?.tokens)) };
}

/** Swap discovery: LI.FI /tokens of 14 networks with volumes (~8.8 MB) → the picked tokens and their logos. */
async function holdingsTokens({ url, params, headers, timeout, maxContentLength, at }) {
  let data;
  try {
    ({ data } = await axios.get(url, { params, timeout, headers, maxContentLength, httpsAgent: agent }));
  } catch (e) {
    return { upstreamError: String(e?.message || e) };
  }
  try {
    return { result: holdingsToJson(buildHoldingsPayload(data, at)) };
  } catch (e) {
    return { upstreamError: String(e?.message || e) }; // empty catalog: the same error as on the main thread
  }
}

/* CoinGecko coin list, kept here between calls (cg-coin-list.js): { key, at, n, byId } */
let cgList = null;
const cgKey = (url, params) => url + '?' + JSON.stringify(params || {});

async function loadCgList({ url, params, headers, timeout }) {
  const { data } = await axios.get(url, { params, timeout, headers, httpsAgent: agent });
  const list = Array.isArray(data) ? data : [];
  const byId = new Map();
  for (const c of list) if (c && c.id != null) byId.set(String(c.id), c); // last one wins, like new Map(list.map(…))
  cgList = { key: cgKey(url, params), at: Date.now(), n: list.length, byId };
  return list;
}

/** New listings: download the list; reply all ids and the contract → coin lines. */
async function cgListTask(msg) {
  let list;
  try {
    list = await loadCgList(msg);
  } catch (e) {
    return { upstreamError: String(e?.message || e) };
  }
  return { result: { n: list.length, ids: list.map((c) => String(c?.id || '')), addrLines: coinAddrLines(list) } };
}

/** A few coins of the kept list (new listings, promotions). { missing } when the list is not here (worker restarted). */
async function cgCoinsTask({ url, params, ids, skip, nlPlatforms }) {
  if (!cgList || cgList.key !== cgKey(url, params)) return { result: { missing: true } };
  return { result: { coins: coinsByIds(cgList.byId, ids, { skip, nlPlatforms }) } };
}

/** Coin pages: platforms of the given coins, from the kept list when it is fresh enough, else downloaded. */
async function cgPlatformsTask(msg) {
  const fresh = cgList && cgList.key === cgKey(msg.url, msg.params) && Date.now() - cgList.at <= (Number(msg.maxAgeMs) || 0);
  if (!fresh) {
    try {
      await loadCgList(msg);
    } catch (e) {
      return { upstreamError: String(e?.message || e) };
    }
  }
  const found = [];
  for (const raw of msg.ids || []) {
    const c = cgList.byId.get(String(raw));
    if (c && c.platforms && Object.keys(c.platforms).length) found.push([String(raw), c.platforms]);
  }
  return { result: { n: cgList.n, found } };
}

const TASKS = { stockLifi, coinIndex, cgList: cgListTask, cgCoins: cgCoinsTask, cgPlatforms: cgPlatformsTask, holdingsTokens };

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
    const task = TASKS[msg?.kind];
    const out = msg?.kind === 'page' ? await cardsPage(msg) : task ? await task(msg) : parseBody(msg.buf);
    parentPort.postMessage({ id, json: JSON.stringify(out) });
  } catch (e) {
    parentPort.postMessage({ id, error: String(e?.message || e) });
  }
});
