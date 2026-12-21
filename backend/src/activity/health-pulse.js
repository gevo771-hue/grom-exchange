/**
 * Continuous exchange health pulse (leader only).
 * Probes DB / Redis / prices / HL / event-loop lag and writes real issues
 * into user_activity so they show up in admin «AI монитор».
 */
import axios from 'axios';
import config from '../config/index.js';
import { pool } from '../db/pool.js';
import { getRedis } from '../utils/redis.js';
import logger from '../utils/logger.js';
import { logUserActivity } from './log.js';
import { classifyIssue } from './classify.js';
import { createPulseController, trackProbe } from './diagnostics.js';
import { recentPauses, describePause, bgJob } from '../utils/loop-watch.js';

const INTERVAL_MS = 90_000;
const REMIND_MS = 45 * 60_000;
const HL_API = config.hyperliquid?.testnet ? 'https://api.hyperliquid-testnet.xyz' : 'https://api.hyperliquid.xyz';

/** @type {null | { at: string, ok: boolean, checks: object[], open: number }} */
let lastSnapshot = null;
/** @type {Map<string, { at: number, severity: string }>} */
const lastLogged = new Map();

export function getHealthSnapshot() {
  return lastSnapshot;
}

function timed(fn) {
  const t0 = Date.now();
  return Promise.resolve()
    .then(fn)
    .then((value) => ({ ok: true, ms: Date.now() - t0, value }))
    .catch((err) => ({ ok: false, ms: Date.now() - t0, error: String(err?.message || err) }));
}

async function probeDb() {
  const r = await timed(() => pool.query({ text: 'SELECT 1', query_timeout: 5000 }));
  if (!r.ok) return { id: 'db', ok: false, severity: 'error', message: `PostgreSQL недоступен: ${r.error}`, ms: r.ms };
  // Occasional 1–2.5s cold queries under load — pulse yellow only, no AI spam.
  if (r.ms > 2500) {
    return {
      id: 'db',
      ok: false,
      severity: 'warn',
      message: `PostgreSQL медленный (${r.ms}ms)`,
      ms: r.ms,
      skipIssueLog: r.ms < 4000,
    };
  }
  return { id: 'db', ok: true, severity: 'ok', message: `DB ok (${r.ms}ms)`, ms: r.ms };
}

async function probeRedis() {
  const r = await timed(async () => {
    const redis = getRedis();
    const pong = await redis.ping();
    if (pong !== 'PONG') throw new Error('unexpected ping: ' + pong);
    return true;
  });
  if (!r.ok) return { id: 'redis', ok: false, severity: 'warn', message: `Redis недоступен: ${r.error}`, ms: r.ms };
  if (r.ms > 900) return { id: 'redis', ok: false, severity: 'warn', message: `Redis медленный (${r.ms}ms)`, ms: r.ms };
  return { id: 'redis', ok: true, severity: 'ok', message: `Redis ok (${r.ms}ms)`, ms: r.ms };
}

async function probePrices(priceAggregator) {
  if (!priceAggregator || typeof priceAggregator.health !== 'function') {
    return { id: 'prices', ok: false, severity: 'warn', message: 'Источники цен не проверены на этом worker', ms: 0, skipIssueLog: true };
  }
  const h = priceAggregator.health();
  const raw = Array.isArray(h) ? h : Object.entries(h || {}).map(([name, v]) => ({
    name,
    healthy: !!(v && (v.healthy ?? v.isHealthy)),
  }));
  const sources = raw.filter(Boolean);
  if (!sources.length) {
    return { id: 'prices', ok: false, severity: 'warn', message: 'Нет данных по источникам цен', ms: 0 };
  }
  const unhealthy = sources.filter((s) => s && s.healthy === false);
  if (unhealthy.length >= sources.length) {
    return {
      id: 'prices',
      ok: false,
      severity: 'error',
      message: `Все источники цен down: ${unhealthy.map((s) => s.name).join(', ')}`,
      ms: 0,
    };
  }
  if (unhealthy.length) {
    // Any single secondary source flap while others still tick — pulse yellow, no AI spam.
    const onlyOne = unhealthy.length === 1;
    return {
      id: 'prices',
      ok: false,
      severity: 'warn',
      message: `Часть источников цен down: ${unhealthy.map((s) => s.name).join(', ')}`,
      ms: 0,
      skipIssueLog: onlyOne,
    };
  }
  return { id: 'prices', ok: true, severity: 'ok', message: `Цены ok (${sources.length} sources)`, ms: 0 };
}

/** Proxy fallback data proves availability, not a fresh upstream success. */
function hlResponseEvidence(response) {
  const cache = String(response.headers?.['x-grom-hl-cache'] || '');
  if (response.status === 429 || cache === 'stale-on-429') throw new Error('HL HTTP 429');
  if (response.status >= 400) throw new Error('HL HTTP ' + response.status);
  if (cache === 'hit') {
    const at = Date.parse(response.headers?.['x-grom-hl-observed-at'] || '');
    const observed_at = Number.isFinite(at) && at > 0 && at <= Date.now() ? new Date(at).toISOString() : null;
    return { verification: 'cached', observed_at };
  }
  return { verification: 'live', observed_at: new Date(Date.now()).toISOString() };
}

/* Owner 29.11: a cached result is shown green while the last real observation is inside the
 * probe's own re-check window (it is not re-asked sooner on purpose — shared HL rate limit).
 * `fresh` only colours the admin card; cached results still never clear a failure streak. */
const FRESH_MS = { hl: 5 * 60_000, hip3: 8 * 60_000, xstocks: 15 * 60_000 };
function isFresh(id, observedAt) {
  const at = Date.parse(observedAt || '');
  if (!Number.isFinite(at) || at > Date.now()) return false;
  return Date.now() - at <= FRESH_MS[id];
}

let lastHlOk = null; // { at, n, ms }

async function probeHyperliquid(force = false) {
  // Scheduled checks share the proxy cache; forced checks read upstream once.
  // Prefer the in-process proxy so the pulse does not
  // burn Hyperliquid's shared droplet IP quota alongside user Trade/Markets.
  const localUrl = `http://127.0.0.1:${Number(process.env.PORT || process.env.GROM_BACKEND_PORT || 4000)}/api/futures/hl/info`;

  if (!force && lastHlOk && (Date.now() - lastHlOk.at) < 5 * 60_000) {
    return {
      id: 'hl',
      ok: true,
      severity: 'ok',
      message: `HL ok (кэш ${Math.round((Date.now() - lastHlOk.at) / 1000)}с) · ${lastHlOk.n} mids`,
      ms: lastHlOk.ms, verification: 'cached', observed_at: new Date(lastHlOk.at).toISOString(), fresh: true,
      product: 'futures',
    };
  }

  const r = await timed(async () => {
    let res;
    try {
      res = await axios.post(
        force ? `${HL_API}/info` : localUrl,
        { type: 'allMids' },
        { timeout: 8000, headers: { 'Content-Type': 'application/json' }, validateStatus: () => true }
      );
    } catch (error) {
      if (force) throw error;
      // Fallback to upstream only if local proxy is down
      res = await axios.post(
        `${HL_API}/info`,
        { type: 'allMids' },
        { timeout: 8000, headers: { 'Content-Type': 'application/json' }, validateStatus: () => true }
      );
    }
    const evidence = hlResponseEvidence(res);
    const data = res.data;
    const n = data && typeof data === 'object' ? Object.keys(data).length : 0;
    if (n < 10) throw new Error('HL allMids empty');
    return { n, ...evidence };
  });

  if (!r.ok) {
    const is429 = /429/.test(String(r.error || ''));
    // A previous success cannot prove a currently rate-limited API is healthy.
    if (is429) {
      if (lastHlOk) {
        return {
          id: 'hl',
          ok: false,
          severity: 'warn',
          message: `HL API: 429 · последний успех ${Math.round((Date.now() - lastHlOk.at) / 1000)}с назад · ${lastHlOk.n} mids`,
          ms: r.ms,
          product: 'futures',
        };
      }
      // No cache yet: soft warn in pulse card only — do NOT write to issues feed
      return {
        id: 'hl',
        ok: false,
        severity: 'warn',
        message: 'HL API: 429 · успешной проверки ещё нет',
        ms: r.ms,
        product: 'futures',
        skipIssueLog: true,
      };
    }
    return {
      id: 'hl',
      ok: false,
      severity: 'error',
      message: `Hyperliquid fail: ${r.error}`,
      ms: r.ms,
      product: 'futures',
    };
  }

  if (r.value.verification === 'cached') {
    return { id: 'hl', ok: true, severity: 'ok', product: 'futures', ms: r.ms,
      ...r.value, fresh: isFresh('hl', r.value.observed_at), message: `HL доступен · кэш прокси · ${r.value.n} mids` };
  }
  lastHlOk = { at: Date.now(), n: r.value.n, ms: r.ms };
  if (r.ms > 3000) {
    return { id: 'hl', ok: false, severity: 'warn', message: `Hyperliquid медленный (${r.ms}ms)`, ms: r.ms, product: 'futures' };
  }
  return { id: 'hl', ok: true, severity: 'ok', message: `HL ok · ${r.value.n} mids (${r.ms}ms)`, ms: r.ms, product: 'futures' };
}

let lastHipOk = null; // { at, n, ms }

/** HIP-3 / TradFi: xyz dex must stay populated (Chrome used to empty it via 429). */
async function probeHip3(force = false) {
  if (!force && lastHipOk && (Date.now() - lastHipOk.at) < 8 * 60_000) {
    return {
      id: 'hip3',
      ok: true,
      severity: 'ok',
      message: `HIP-3 ok (кэш) · ${lastHipOk.n} xyz`,
      ms: lastHipOk.ms, verification: 'cached', observed_at: new Date(lastHipOk.at).toISOString(), fresh: true,
      product: 'markets',
    };
  }
  const localUrl = `http://127.0.0.1:${Number(process.env.PORT || process.env.GROM_BACKEND_PORT || 4000)}/api/futures/hl/info`;
  const r = await timed(async () => {
    const res = await axios.post(
      force ? `${HL_API}/info` : localUrl,
      { type: 'metaAndAssetCtxs', dex: 'xyz' },
      { timeout: 12000, headers: { 'Content-Type': 'application/json' }, validateStatus: () => true },
    );
    const evidence = hlResponseEvidence(res);
    const uni = Array.isArray(res.data) ? res.data[0]?.universe : null;
    const n = Array.isArray(uni) ? uni.length : 0;
    if (n < 20) throw new Error('HIP-3 xyz universe thin (' + n + ')');
    return { n, ...evidence };
  });
  if (!r.ok) {
    if (/429/.test(String(r.error || ''))) {
      if (lastHipOk) {
        return {
          id: 'hip3', ok: false, severity: 'warn', product: 'markets',
          message: `HIP-3 API: 429 · последний успех ${Math.round((Date.now() - lastHipOk.at) / 1000)}с назад (${lastHipOk.n})`,
          ms: r.ms,
        };
      }
      return {
        id: 'hip3', ok: false, severity: 'warn', product: 'markets',
        message: 'HIP-3 API: 429 · успешной проверки ещё нет',
        ms: r.ms,
      };
    }
    return {
      id: 'hip3', ok: false, severity: 'warn', product: 'markets',
      message: `HIP-3/TradFi fail: ${r.error}`,
      ms: r.ms,
    };
  }
  if (r.value.verification === 'cached') {
    return { id: 'hip3', ok: true, severity: 'ok', product: 'markets', ms: r.ms,
      ...r.value, fresh: isFresh('hip3', r.value.observed_at), message: `HIP-3 доступен · кэш прокси · ${r.value.n} xyz` };
  }
  lastHipOk = { at: Date.now(), n: r.value.n, ms: r.ms };
  return {
    id: 'hip3', ok: true, severity: 'ok', product: 'markets',
    message: `HIP-3 ok · ${r.value.n} xyz (${r.ms}ms)`,
    ms: r.ms,
  };
}

let lastXstocksOk = null;

async function probeXstocks(force = false) {
  if (!force && lastXstocksOk && (Date.now() - lastXstocksOk.at) < 10 * 60_000) {
    return {
      id: 'xstocks', ok: true, severity: 'ok', product: 'xstocks',
      message: `xStocks ok (кэш) · ${lastXstocksOk.n}`,
      ms: lastXstocksOk.ms, verification: 'cached', observed_at: new Date(lastXstocksOk.at).toISOString(), fresh: true,
    };
  }
  const localUrl = `http://127.0.0.1:${Number(process.env.PORT || process.env.GROM_BACKEND_PORT || 4000)}/api/market/xstocks`;
  const r = await timed(async () => {
    const res = await axios.get(localUrl, { timeout: 15000, validateStatus: () => true });
    if (res.status >= 400) throw new Error('xstocks HTTP ' + res.status);
    if (res.data?.error) throw new Error('xstocks upstream unavailable');
    const n = Array.isArray(res.data?.items) ? res.data.items.length : 0;
    if (n < 40) throw new Error('xstocks catalog thin (' + n + ')');
    const sample = res.data.items[0] || {};
    if (!sample.solMint && !(sample.addrs && Object.keys(sample.addrs).length)) {
      throw new Error('xstocks items missing routes (Soon stuck)');
    }
    // updatedAt = last successful load from the catalog source (not a metrics refresh).
    const at = Date.parse(res.data?.updatedAt || '');
    const updatedAt = Number.isFinite(at) && at > 0 && at <= Date.now() ? new Date(at).toISOString() : null;
    return { n, cached: res.data?.cached === true, updatedAt };
  });
  if (!r.ok) {
    return {
      id: 'xstocks', ok: false, severity: 'warn', product: 'xstocks',
      message: `Каталог акций fail: ${r.error}`,
      ms: r.ms,
    };
  }
  if (r.value.cached) {
    const updatedAt = r.value.updatedAt;
    if (!updatedAt) {
      return { id: 'xstocks', ok: true, severity: 'ok', product: 'xstocks', ms: r.ms,
        verification: 'cached', observed_at: null, fresh: false,
        message: `Каталог акций доступен из кэша · ${r.value.n} tickers · свежесть источника не подтверждена` };
    }
    const fresh = isFresh('xstocks', updatedAt);
    const mins = Math.round((Date.now() - Date.parse(updatedAt)) / 60_000);
    return { id: 'xstocks', ok: true, severity: 'ok', product: 'xstocks', ms: r.ms,
      verification: 'cached', observed_at: updatedAt, fresh,
      message: fresh
        ? `xStocks ok · каталог из источника ${mins} мин назад · ${r.value.n}`
        : `Каталог акций из кэша · ${r.value.n} · источник не обновлялся ${mins} мин` };
  }
  lastXstocksOk = { at: Date.now(), n: r.value.n, ms: r.ms };
  return {
    id: 'xstocks', ok: true, severity: 'ok', product: 'xstocks',
    message: `xStocks ok · ${r.value.n} tickers (${r.ms}ms)`,
    ms: r.ms,
  };
}

/* Owner 06.12: «Здоровье» also checks the services swaps, prediction markets, Gacha and Earn depend on.
 * One light request each, re-checked every 10 min while it is fine (every pulse while it fails). A single
 * failure only colours the card; two in a row reach the AI monitor. */
const SERVICE_TTL_MS = 10 * 60_000;
const lastService = new Map(); // id → { at, result }
const LOCAL_API = () => `http://127.0.0.1:${Number(process.env.PORT || process.env.GROM_BACKEND_PORT || 4000)}`;

export async function probeService({ id, label, product, run, force = false, now = Date.now }) {
  const prev = lastService.get(id);
  if (!force && prev?.result?.ok && now() - prev.at < SERVICE_TTL_MS) {
    return { ...prev.result, verification: 'cached', observed_at: new Date(prev.at).toISOString(), fresh: true };
  }
  const r = await timed(run);
  const result = r.ok
    ? { id, ok: true, severity: 'ok', product, ms: r.ms, message: `${label} ok · ${r.value} (${r.ms}ms)` }
    : { id, ok: false, severity: 'warn', product, ms: r.ms, message: `${label}: ${String(r.error).slice(0, 140)}`,
      skipIssueLog: !prev || prev.result?.ok === true };
  lastService.set(id, { at: now(), result });
  return result;
}

function ruCount(n, one, few, many) {
  const a = Math.abs(n) % 100;
  const b = a % 10;
  const w = a > 10 && a < 20 ? many : b === 1 ? one : b >= 2 && b <= 4 ? few : many;
  return `${n} ${w}`;
}

async function getJson(url, headers = {}, timeout = 8000) {
  const res = await axios.get(url, { timeout, headers, validateStatus: () => true });
  if (res.status >= 400) throw new Error('HTTP ' + res.status);
  return res.data;
}

/* «Логотипы рынков» (owner 21.12: «в разделе здоровья не показывает эти ошибки, надо что бы показывал» — every
 * perps / markets logo had turned into two letters in his browsers while the panel stayed green).
 * 1) the picture sources answer with images; 2) what visitors' browsers report: once per visit a market list says
 *    whether its logos really show (grom-perps-discover.js → evt:hc:logos:ok|bad). The browser-side bug of 21.12
 *    is only visible through 2). */
export const LOGO_SOURCES = [
  ['иконки монет', 'https://app.hyperliquid.xyz/coins/BTC.svg'],
  ['иконки HIP-3', 'https://app.hyperliquid.xyz/coins/xyz:NVDA.svg'],
  ['логотипы акций', () => LOCAL_API() + '/api/market/stocks/logo/NVDA.png'],
];
export function logoVerdict(rows) {
  let ok = 0; let bad = 0;
  for (const r of rows || []) { if (r.s === 'bad') bad += Number(r.n) || 0; else if (r.s === 'ok') ok += Number(r.n) || 0; }
  const total = ok + bad;
  return { ok, bad, total, failing: bad >= 3 && bad / total >= 0.25 };
}
export async function checkLogos({ get = (url) => axios.get(url, { timeout: 8000, responseType: 'arraybuffer', validateStatus: () => true }), query = (q) => pool.query(q) } = {}) {
  const down = [];
  for (const [name, src] of LOGO_SOURCES) {
    const url = typeof src === 'function' ? src() : src;
    try {
      const res = await get(url);
      const type = String(res?.headers?.['content-type'] || '');
      if (res?.status !== 200 || !/^image\//.test(type)) down.push(`${name} (HTTP ${res?.status}${type && !/^image\//.test(type) ? ', не картинка' : ''})`);
    } catch (e) {
      down.push(`${name} (${String(e?.code || e?.message || e).slice(0, 40)})`);
    }
  }
  if (down.length) throw new Error('не отвечают ' + down.join(', '));
  const r = await query({
    text: `SELECT split_part(page, ':', 4) AS s, COUNT(DISTINCT visitor_key)::int AS n
             FROM site_pageviews
            WHERE created_at > NOW() - INTERVAL '1 hour' AND page IN ('evt:hc:logos:ok', 'evt:hc:logos:bad')
            GROUP BY 1`,
    query_timeout: 5000,
  });
  const v = logoVerdict(r.rows);
  if (v.failing) throw new Error(`у ${ruCount(v.bad, 'посетителя', 'посетителей', 'посетителей')} из ${v.total} за час вместо логотипов буквы`);
  return `источники отвечают · за час ${ruCount(v.total, 'проверка', 'проверки', 'проверок')} у посетителей, буквы у ${v.bad}`;
}

/* 17.12: these return functions, run one after another by executeHealthPulse (see there). */
function serviceProbes(force) {
  const liq = config.liquidity || {};
  const probes = [
    () => probeService({
      id: 'lifi', label: 'LI.FI', product: 'swap', force,
      run: async () => {
        const d = await getJson('https://li.quest/v1/chains?chainTypes=EVM', liq.lifiApiKey ? { 'x-lifi-api-key': liq.lifiApiKey } : {});
        const n = Array.isArray(d?.chains) ? d.chains.length : 0;
        if (n < 10) throw new Error('мало сетей (' + n + ')');
        return ruCount(n, 'сеть', 'сети', 'сетей');
      },
    }),
    () => probeService({
      id: 'squid', label: 'Squid', product: 'swap', force,
      run: async () => {
        if (!liq.squidIntegratorId) throw new Error('не задан GROM_SQUID_INTEGRATOR_ID — маршруты Squid без комиссии GROM');
        const d = await getJson('https://v2.api.squidrouter.com/v2/chains', { 'x-integrator-id': liq.squidIntegratorId });
        const n = Array.isArray(d?.chains) ? d.chains.length : 0;
        if (n < 5) throw new Error('мало сетей (' + n + ')');
        return ruCount(n, 'сеть', 'сети', 'сетей');
      },
    }),
    () => probeService({
      id: 'jupiter', label: 'Jupiter', product: 'swap', force,
      run: async () => {
        const d = await getJson('https://lite-api.jup.ag/swap/v1/quote?inputMint=So11111111111111111111111111111111111111112'
          + '&outputMint=EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v&amount=10000000&slippageBps=50');
        if (!(Number(d?.outAmount) > 0)) throw new Error('нет котировки SOL → USDC');
        return 'котировка SOL → USDC';
      },
    }),
    () => probeService({
      id: 'predict', label: 'Прогнозы (источник рынков)', product: 'predict', force,
      run: async () => {
        const d = await getJson('https://gamma-api.polymarket.com/events?limit=1&active=true&closed=false');
        if (!Array.isArray(d) || !d.length) throw new Error('пустой список событий');
        return 'события есть';
      },
    }),
    () => probeService({
      id: 'earn', label: 'Earn', product: 'earn', force,
      run: async () => {
        const d = await getJson(LOCAL_API() + '/api/earn/filters', {}, 12000);
        const n = Array.isArray(d?.chains) ? d.chains.length : 0;
        if (!n) throw new Error('нет данных хранилищ');
        return ruCount(n, 'сеть', 'сети', 'сетей');
      },
    }),
  ];
  probes.push(() => probeService({ id: 'logos', label: 'Логотипы рынков', product: 'futures', force, run: () => checkLogos() }));
  if (String(process.env.GACHA_ENABLED ?? '1') !== '0') {
    probes.push(() => probeService({
      id: 'gacha', label: 'Gacha (каталог карт)', product: 'gacha', force,
      run: async () => {
        const d = await getJson(LOCAL_API() + '/api/gacha/catalog', {}, 12000);
        const n = Array.isArray(d?.packs) ? d.packs.length : 0;
        if (!n) throw new Error('каталог паков пуст');
        return ruCount(n, 'пак', 'пака', 'паков');
      },
    }));
  }
  return probes;
}

let lastLoopCheckAt = Date.now();
async function probeEventLoop() {
  const since = lastLoopCheckAt;
  lastLoopCheckAt = Date.now();
  const r = await timed(() => new Promise((resolve) => {
    const a = Date.now();
    setImmediate(() => resolve(Date.now() - a));
  }));
  const lag = r.ok ? Number(r.value) : 9999;
  /* The worst pause since the previous pulse, with the requests that were running (utils/loop-watch.js). */
  const worst = recentPauses(since)[0] || null;
  const peak = Math.max(lag, worst?.lagMs || 0);
  if (!r.ok || peak > 350) {
    return {
      id: 'eventloop',
      ok: false,
      severity: peak > 700 ? 'error' : 'warn',
      message: worst
        ? `Event-loop: ${describePause(worst)}`
        : `Event-loop lag ${lag}ms — задержка одного замера; причина требует проверки`,
      ms: peak,
      pause: worst || undefined,
    };
  }
  return { id: 'eventloop', ok: true, severity: 'ok', message: `Event-loop ok (${lag}ms)`, ms: lag };
}

async function probeMem() {
  const used = process.memoryUsage();
  const rssMb = Math.round((used.rss || 0) / (1024 * 1024));
  const heapMb = Math.round((used.heapUsed || 0) / (1024 * 1024));
  if (rssMb > 1400) {
    return { id: 'memory', ok: false, severity: 'error', message: `RSS ${rssMb}MB — память на пределе, нужен scale-out`, ms: 0 };
  }
  if (rssMb > 900) {
    return { id: 'memory', ok: false, severity: 'warn', message: `RSS ${rssMb}MB · heap ${heapMb}MB — следить при росте юзеров`, ms: 0 };
  }
  return { id: 'memory', ok: true, severity: 'ok', message: `Memory ok · RSS ${rssMb}MB`, ms: 0 };
}

async function maybeLogIssue(check) {
  if (check.ok || check.skipIssueLog) {
    if (check.ok && check.verification !== 'cached') lastLogged.delete(check.id);
    return;
  }
  // Rate-limit reports use the same bounded reminder window as other probes.
  const prev = lastLogged.get(check.id);
  const now = Date.now();
  if (prev && prev.severity === check.severity && (now - prev.at) < REMIND_MS) return;

  const product = check.product || 'system';
  const action = `health_${check.id}`;
  const classified = classifyIssue({
    product,
    action,
    message: check.message,
    detail: { source: 'health_pulse', probe: check.id, ms: check.ms },
  });
  // Prefer probe-specific summary over generic classifier when we already know it.
  const ai_summary = check.message
    ? `Система · ${check.message}`
    : classified.ai_summary;
  const severity = check.severity === 'warn' ? 'warn' : (classified.severity || 'error');

  await logUserActivity({
    userId: null,
    wallet: null,
    product,
    action,
    detail: {
      cause: `health_${check.id}`,
      ai_summary,
      severity,
      source: 'health_pulse',
      probe: check.id,
      ms: check.ms,
      pause: check.pause,
      verification: check.verification,
      observed_at: check.observed_at,
      reported_at: new Date().toISOString(),
    },
    status: 'error',
  });
  lastLogged.set(check.id, { at: now, severity: check.severity });
}

async function executeHealthPulse({ priceAggregator, force = false } = {}) {
  const results = await Promise.all([
    probeDb(),
    probeRedis(),
    probePrices(priceAggregator),
    probeHyperliquid(force || lastSnapshot?.checks?.some(check => check.id === 'hl' && !check.ok)),
    probeHip3(force || lastSnapshot?.checks?.some(check => check.id === 'hip3' && !check.ok)),
    probeEventLoop(),
    probeMem(),
  ]);
  /* 17.12: the server has one CPU. Pauses of ~400 ms came while the pulse's own service checks ran all at once
     (GET /api/earn/filters, /api/gacha/catalog and the stocks catalog, each a big JSON built and read back on
     the same thread, plus four outside requests) next to the stock jobs. They now run one after another. */
  const xstocks = await probeXstocks(force || lastSnapshot?.checks?.some(check => check.id === 'xstocks' && !check.ok));
  results.splice(5, 0, xstocks); // same card order as before: … HIP-3, Акции, Event-loop …
  for (const probe of serviceProbes(force)) results.push(await probe());

  /* A slow Redis ping measured during the same process pause is that pause, not Redis (06.12: 1195 ms / 1196 ms). */
  const loop = results.find((c) => c.id === 'eventloop');
  const redis = results.find((c) => c.id === 'redis');
  if (loop && !loop.ok && redis && !redis.ok && /медленный/.test(redis.message || '') && redis.ms <= (loop.ms || 0) + 300) {
    redis.message += ' — во время паузы процесса (см. Event-loop), сам Redis не виноват';
    redis.skipIssueLog = true;
  }
  const checks = results.map(check => trackProbe(check, lastSnapshot?.checks?.find(prev => prev.id === check.id)));
  const open = checks.filter((c) => !c.ok).length;
  lastSnapshot = {
    at: new Date().toISOString(),
    ok: open === 0,
    open,
    checks,
  };

  for (const c of checks) {
    try { await maybeLogIssue(c); } catch (e) {
      logger.warn({ err: e?.message || e, probe: c.id }, 'health pulse log failed');
    }
  }
  return lastSnapshot;
}

const pulseController = createPulseController(executeHealthPulse);
export function runHealthPulse(options) { return pulseController.run(options); }
export function requestHealthRecheck(options) { return pulseController.recheck(options); }
export function isHealthChecking() { return pulseController.running; }

export function startHealthPulse({ priceAggregator, isLeader }) {
  if (!isLeader) return () => {};
  let timer = null;
  const tick = () => {
    bgJob('проверка здоровья', () => runHealthPulse({ priceAggregator })).catch((e) => {
      logger.warn({ err: e?.message || e }, 'health pulse failed');
    });
  };
  // First pass shortly after boot, then every 90s.
  const boot = setTimeout(tick, 25_000);
  timer = setInterval(tick, INTERVAL_MS);
  logger.info({ intervalMs: INTERVAL_MS }, 'health pulse started');
  return () => {
    clearTimeout(boot);
    if (timer) clearInterval(timer);
  };
}

export default startHealthPulse;
