#!/usr/bin/env node
/* Read-only post-deploy check of the live site (11.12). Sends no signatures, no transactions, no POSTs.
 * After a deploy the backend restarts and reloads market data; the 11.12 release served stocks with
 * «—» everywhere and empty «Тренды»/«Market map» for minutes. This waits for the data to come back and
 * fails the deploy run loudly if it does not.
 *
 * Usage: node scripts/post-deploy-smoke.mjs https://grom.exchange
 * Env: SMOKE_WAIT_MS (default 360000) — how long to wait for stock data after the restart. */
const BASE = String(process.argv[2] || process.env.BASE_URL || 'https://grom.exchange').replace(/\/+$/, '');
const WAIT_MS = Number(process.env.SMOKE_WAIT_MS || 360_000);
const STEP_MS = 15_000;
const UA = 'grom-post-deploy-smoke';

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function get(path, { json = true, timeout = 20_000 } = {}) {
  const sep = path.includes('?') ? '&' : '?';
  const url = BASE + path + (json ? sep + 'smoke=' + Date.now() : '');
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const r = await fetch(url, { headers: { 'user-agent': UA, accept: json ? 'application/json' : '*/*' }, signal: ctl.signal, cache: 'no-store' });
    const body = json ? await r.json().catch(() => null) : await r.arrayBuffer().catch(() => null);
    return { status: r.status, type: r.headers.get('content-type') || '', body };
  } finally {
    clearTimeout(t);
  }
}

/** Stock list is usable: enough rows, and most have 24h change, market cap and exchange volume. */
export function stocksProblems(j) {
  const items = Array.isArray(j?.items) ? j.items : [];
  const out = [];
  if (items.length < 300) out.push(`only ${items.length} stocks`);
  if (!items.length) return out;
  const share = (f) => items.filter(f).length / items.length;
  const chg = share((r) => r.c != null);
  const mc = share((r) => r.mc > 0);
  const px = share((r) => r.p > 0);
  if (px < 0.1) out.push(`price on ${(px * 100).toFixed(0)}% of stocks`);
  if (chg < 0.5) out.push(`24h change on ${(chg * 100).toFixed(0)}% of stocks`);
  if (mc < 0.3) out.push(`market cap on ${(mc * 100).toFixed(0)}% of stocks`);
  if (items.filter((r) => r.ev > 0 && r.c != null).length < 5 && items.filter((r) => r.mc > 0 && r.c != null).length < 5) {
    out.push('not enough data for «Тренды за 24 ч»');
  }
  if (j.warming) out.push('server still warming');
  return out;
}

async function main() {
  const fails = [];
  const ok = (name, detail = '') => console.log(`OK   ${name}${detail ? ' — ' + detail : ''}`);
  const bad = (name, detail) => { console.log(`FAIL ${name} — ${detail}`); fails.push(name); };

  const h = await get('/health').catch((e) => ({ status: 0, body: String(e) }));
  h.status === 200 ? ok('health') : bad('health', `HTTP ${h.status}`);

  const cfg = await get('/api/swap/public-config').catch(() => ({ status: 0 }));
  cfg.status === 200 ? ok('swap public-config') : bad('swap public-config', `HTTP ${cfg.status}`);

  /* Stocks: wait out the warm-up after the restart. */
  const until = Date.now() + WAIT_MS;
  let last = ['no answer'];
  for (;;) {
    const s = await get('/api/market/stocks').catch((e) => ({ status: 0, body: null, err: String(e) }));
    last = s.status === 200 ? stocksProblems(s.body) : [`HTTP ${s.status}`];
    if (!last.length) break;
    if (Date.now() + STEP_MS > until) break;
    console.log(`wait stocks — ${last.join('; ')}`);
    await sleep(STEP_MS);
  }
  last.length ? bad('stocks list', last.join('; ')) : ok('stocks list', '24h change, market cap, trends');

  const top = await get('/api/market/stocks/top?n=5').catch(() => ({ status: 0 }));
  top.status === 200 && (top.body?.items || []).length >= 3 ? ok('stocks top (home)') : bad('stocks top (home)', `HTTP ${top.status}, ${(top.body?.items || []).length} items`);

  const idx = await get('/api/market/stocks/indices').catch(() => ({ status: 0 }));
  (idx.body?.indices || []).length ? ok('stock indices') : bad('stock indices', `HTTP ${idx.status}, empty`);

  const logo = await get('/api/market/stocks/logo/NVDA.png', { json: false }).catch(() => ({ status: 0 }));
  logo.status === 200 && /^image\//.test(logo.type) ? ok('stock logo') : bad('stock logo', `HTTP ${logo.status} ${logo.type}`);

  const pr = await get('/api/market/predict?limit=5&offset=0').catch(() => ({ status: 0 }));
  (pr.body?.markets || []).length ? ok('predictions') : bad('predictions', `HTTP ${pr.status}, no markets`);

  const fx = await get('/api/futures/hl/config').catch(() => ({ status: 0 }));
  fx.status === 200 ? ok('futures config') : bad('futures config', `HTTP ${fx.status}`);

  if (fails.length) {
    console.log(`\nPost-deploy smoke FAILED: ${fails.join(', ')}`);
    process.exit(1);
  }
  console.log('\nPost-deploy smoke OK');
}

if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch((e) => { console.error(e); process.exit(1); });
}
