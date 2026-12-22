/**
 * Crawler HTML for /stocks/<ticker>, /futures/<coin>, /predict/<category> (+ /es, /pt-BR, /tr, /ru,
 * /vi, /id) — owner, 02.12. Same model as the coin and swap pages: browsers get the app (nginx →
 * app.html; a head script turns the path into ?sym= / ?perp= / ?cat=), crawlers get this page built
 * on the per-language token template with its own title, description, canonical, hreflang, a
 * collapsed «About» block and JSON-LD. `/sitemap-instruments.xml` lists every page in every language.
 *
 * Live numbers are indicative and cached: stock reference prices from our own /api/market/stocks,
 * perp mark price / funding / open interest from the public perps feed, prediction markets from our
 * own /api/market/predict. A failed fetch only removes the numbers — the page still renders.
 * Never a quote: the exact amount is shown in the app before signing («Модель, не котировка»).
 */
import axios from 'axios';
import config from '../config/index.js';
import { TOKEN_LOCALES, tokenLocale } from './token-pages-i18n.js';
import { INSTRUMENT_COPY } from './instrument-pages-i18n.js';
import { STOCK_PAGE_COPY, STOCK_ISSUERS } from './stock-pages-i18n.js';
import { IP_ALL, IP_STOCKS, IP_PERPS, IP_PREDICT, IP_GACHA, IP_GACHA_HUB, IP_SEGMENT, IP_KIND_BY_SEGMENT, IP_NETWORKS, IP_LASTMOD, ipFind, ipInLocale } from './instrument-pages-data.js';
import { instrumentPath, instrumentLinksNav, instrumentHubLinksHtml } from './instrument-pages-links.js';

export { IP_ALL, IP_STOCKS, IP_PERPS, IP_PREDICT, IP_GACHA, IP_GACHA_HUB, IP_SEGMENT, IP_KIND_BY_SEGMENT, ipFind, ipInLocale, instrumentPath, instrumentHubLinksHtml };

const SITE = 'https://grom.exchange';
const PERPS_INFO = 'https://api.hyperliquid.xyz/info';
const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const locOf = (code) => tokenLocale(code) || TOKEN_LOCALES[0];
/* Stock pages take title, description, lead and FAQ from stock-pages-i18n.js; steps, risks and headings stay. */
const COPY = {};
for (const [code, c] of Object.entries(INSTRUMENT_COPY)) {
  const s = STOCK_PAGE_COPY[code];
  COPY[code] = {
    ...c,
    stock: { ...c.stock, ...s, faq: (p) => [...s.faq(p), ...c.stock.faq(p).slice(1)] },
    perp: { ...c.perp, faq: (p) => [...c.perp.faq(p), s.perpFaq(p)] },
  };
}
const copyOf = (code) => COPY[locOf(code).code] || COPY.en;

const pageUrl = (x, code) => `${SITE}${instrumentPath(x, code)}`;

/* ───────────── number formatting ───────────── */

export function fmtPrice(v, num = 'en-US') {
  const n = Number(v);
  if (!(n > 0) || !Number.isFinite(n)) return null;
  if (n >= 1000) return n.toLocaleString(num, { maximumFractionDigits: 2 });
  if (n >= 1) return n.toLocaleString(num, { maximumFractionDigits: 4 });
  return n.toLocaleString(num, { maximumSignificantDigits: 4 });
}
export function fmtCompact(v, num = 'en-US') {
  const n = Number(v);
  if (!(n > 0) || !Number.isFinite(n)) return null;
  return n.toLocaleString(num, { notation: 'compact', maximumFractionDigits: 2 });
}
export function fmtPct(v, num = 'en-US', digits = 2) {
  const n = Number(v);
  if (!Number.isFinite(n)) return null;
  const s = Math.abs(n).toLocaleString(num, { minimumFractionDigits: digits, maximumFractionDigits: digits });
  return `${n > 0 ? '+' : n < 0 ? '−' : ''}${s}%`;
}
const hhmm = (ms) => new Date(ms).toISOString().slice(11, 16);

/* ───────────── live data (cached, indicative) ───────────── */

export function createInstrumentData({
  get = (url, cfg) => axios.get(url, cfg).then((r) => r.data),
  post = (url, body, cfg) => axios.post(url, body, cfg).then((r) => r.data),
  now = Date.now,
  base = `http://127.0.0.1:${config.ports?.backend || 4000}`,
} = {}) {
  const cache = new Map();
  const cached = async (key, ttl, load) => {
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttl) return hit.value;
    if (hit?.pending) return hit.pending;
    const pending = load()
      .then((value) => { cache.set(key, { value, at: now() }); return value; })
      .catch(() => { const old = cache.get(key); cache.set(key, { value: old?.value ?? null, at: now() - ttl + 60_000 }); return old?.value ?? null; });
    cache.set(key, { ...(hit || {}), pending, at: hit?.at || 0 });
    return pending;
  };
  return {
    /** sym → { p, c, nets, n } from our stocks list (10 min). */
    stocks: () => cached('stocks', 10 * 60_000, async () => {
      const d = await get(`${base}/api/market/stocks`, { timeout: 6000 });
      const map = {};
      for (const r of d?.items || []) if (r?.s) map[String(r.s).toUpperCase()] = r;
      if (!Object.keys(map).length) throw new Error('empty');
      return { map, at: now() };
    }),
    /** One stock with its tokens: issuer, symbol, networks, contracts (30 min). */
    stock: (sym) => cached(`stock:${sym}`, 30 * 60_000, async () => {
      const d = await get(`${base}/api/market/stocks/detail`, { params: { sym }, timeout: 8000 });
      if (!Array.isArray(d?.variants) || !d.variants.length) throw new Error('empty');
      return d;
    }),
    /** Ticker → max leverage of its perpetual on the stock perps venue (1 h). */
    stockPerps: () => cached('stockPerps', 3600_000, async () => {
      const d = await post(PERPS_INFO, { type: 'meta', dex: 'xyz' }, { timeout: 8000, headers: { 'content-type': 'application/json' } });
      const map = {};
      for (const a of d?.universe || []) {
        const s = String(a?.name || '').replace(/^xyz:/, '');
        if (s && !a.isDelisted && Number(a.maxLeverage) > 1) map[s] = Number(a.maxLeverage);
      }
      if (!Object.keys(map).length) throw new Error('empty');
      return map;
    }),
    /** coin → { price, funding, vol, oi, maxLev } (5 min). */
    perps: () => cached('perps', 5 * 60_000, async () => {
      const d = await post(PERPS_INFO, { type: 'metaAndAssetCtxs' }, { timeout: 8000, headers: { 'content-type': 'application/json' } });
      const meta = d?.[0]?.universe || [];
      const ctx = d?.[1] || [];
      const map = {};
      meta.forEach((a, i) => {
        const c = ctx[i] || {};
        const px = Number(c.markPx);
        if (!a?.name || a.isDelisted || !(px > 0)) return;
        map[a.name] = { price: px, funding: Number(c.funding), vol: Number(c.dayNtlVlm), oi: Number(c.openInterest) * px, maxLev: Number(a.maxLeverage) || null };
      });
      if (!Object.keys(map).length) throw new Error('empty');
      return { map, at: now() };
    }),
    /** Gacha packs, networks and buyback window from our own catalog (10 min). */
    gacha: () => cached('gacha', 10 * 60_000, async () => {
      const d = await get(`${base}/api/gacha/catalog`, { timeout: 8000 });
      const packs = (d?.packs || []).filter((p) => p && p.code && Number(p.price) > 0 && !p.low);
      if (!packs.length) throw new Error('empty');
      return { packs, networks: d.networks || [], hours: Number(d.buybackHours) || 72, at: now() };
    }),
    /** Open markets of one category, top by 24h volume (10 min per language). */
    predict: (cat, lang = 'en') => cached(`pm:${cat}:${lang}`, 10 * 60_000, async () => {
      const d = await get(`${base}/api/market/predict`, { params: { cat, lang, limit: 40 }, timeout: 8000 });
      const list = (d?.markets || []).filter((m) => m && m.q && m.live !== false);
      list.sort((a, b) => Number(b.vol24 || 0) - Number(a.vol24 || 0));
      return { markets: list.slice(0, 8), total: Number(d?.total) || list.length, at: now() };
    }),
  };
}

let dataSingleton = null;
export function instrumentData() {
  if (!dataSingleton) dataSingleton = createInstrumentData();
  return dataSingleton;
}

/** Prediction list language: our catalog speaks en, es, ru, tr, pt (pt-BR); vi and id read English titles. */
export const pmLang = (code) => ({ es: 'es', ru: 'ru', tr: 'tr', 'pt-BR': 'pt' }[code] || 'en');

/** Tokens of one stock: [{ kind, issuer, sym, contracts: [{ a, nets }] }], xStocks first, from the live list. */
export function stockTokens(detail) {
  const out = new Map();
  for (const v of Array.isArray(detail?.variants) ? detail.variants : []) {
    const issuer = STOCK_ISSUERS[v?.k];
    const net = IP_NETWORKS[v?.net];
    if (!issuer || !net || !v.s || !v.a) continue;
    const key = `${v.k}:${v.s}`;
    if (!out.has(key)) out.set(key, { kind: v.k, issuer, sym: String(v.s), contracts: [] });
    const t = out.get(key);
    const same = t.contracts.find((c) => c.a.toLowerCase() === String(v.a).toLowerCase() && /^0x/i.test(c.a));
    if (same) { if (!same.nets.includes(net)) same.nets.push(net); } else t.contracts.push({ a: String(v.a), nets: [net] });
  }
  const order = Object.keys(STOCK_ISSUERS);
  return [...out.values()].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind));
}

/* ───────────── copy parameters ───────────── */

export function instrumentParams(x, code = 'en', data = {}) {
  const loc = locOf(code);
  const c = copyOf(loc.code);
  const join = (arr) => (arr.length < 2 ? arr.join('') : `${arr.slice(0, -1).join(', ')} ${c.and} ${arr[arr.length - 1]}`);
  if (x.kind === 'stock') {
    const row = data.stocks?.map?.[x.sym] || null;
    const tokens = stockTokens(data.stock);
    const main = tokens.find((t) => t.kind === 'x');
    /* xStocks names every token «ticker + x»; the live list wins when it is loaded. */
    const xt = main?.sym || `${x.sym}x`;
    const others = tokens.filter((t) => t !== main);
    const ex = Number(row?.f) > 0 ? Number(row.f) : 0;
    const tok = Number(row?.p) > 0 ? Number(row.p) : 0;
    /* On Solana one token can stand for more than one share (dividends, splits). */
    const mult = Number(data.stock?.ref?.solMultiplier) > 0 ? Number(data.stock.ref.solMultiplier) : 1;
    const diff = ex && tok ? (tok / mult / ex - 1) * 100 : null;
    const scaled = Math.abs(mult - 1) > 0.02;
    const usd = (v) => (v >= 1 ? v.toLocaleString(loc.num, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : fmtPrice(v, loc.num));
    const nets = (row?.nets || []).map((k) => IP_NETWORKS[k]).filter(Boolean);
    const list = nets.length ? nets : ['Ethereum', 'Solana', 'BNB Chain', 'Arbitrum', 'Base'];
    return {
      sym: x.sym, name: x.name, nets: join(list), netsN: list.length,
      etf: !!x.etf, xt, tokens, others: others.length ? join(others.map((t) => `${t.sym} (${t.issuer})`)) : '',
      tok: ex && tok ? usd(tok) : null,
      diff: diff == null || scaled || Math.abs(diff) > 5 ? null : fmtPct(diff, loc.num),
      mult: scaled ? mult.toLocaleString(loc.num, { maximumFractionDigits: 2 }) : null,
      tvol: fmtCompact(row?.tv, loc.num),
      lev: data.stockPerps?.[x.sym] || null,
      note: STOCK_PAGE_COPY[loc.code]?.notes?.[x.sym] || '',
      price: ex || tok ? usd(ex || tok) : null, chg: row?.c == null ? null : fmtPct(row.c, loc.num),
      time: hhmm(data.stocks?.at || Date.now()),
    };
  }
  if (x.kind === 'perp') {
    const m = data.perps?.map?.[x.coin] || null;
    return {
      coin: x.coin, name: x.name, lev: m?.maxLev || x.maxLev,
      price: m ? fmtPrice(m.price, loc.num) : null,
      vol: m ? fmtCompact(m.vol, loc.num) : null,
      oi: m ? fmtCompact(m.oi, loc.num) : null,
      fund: m && Number.isFinite(m.funding) ? fmtPct(m.funding * 100, loc.num, 4) : null,
      time: hhmm(data.perps?.at || Date.now()),
    };
  }
  if (x.kind === 'gacha') {
    const g = data.gacha || null;
    const packs = (g?.packs || []).filter((pk) => x.hub || x.prefixes.some((pre) => String(pk.code).startsWith(pre)))
      .sort((a, b) => Number(a.price) - Number(b.price));
    const nets = (g?.networks || []).filter((n) => n && n.ready !== false && n.name).map((n) => `${n.name} (${n.token || 'USDC'})`);
    return {
      hubPage: !!x.hub,
      cat: x.hub ? 'Gacha' : c.gacha.cats[x.slug] || x.slug,
      n: packs.length,
      min: packs.length ? Number(packs[0].price).toLocaleString(loc.num) : null,
      bb: packs.reduce((m, pk) => Math.max(m, Number(pk.buyback) || 0), 0) || 85,
      hours: g?.hours || 72,
      nets: join(nets.length ? nets : ['Base (USDC)', 'Arbitrum (USDC)', 'Robinhood Chain (USDG)', 'Solana (USDC)']),
      packs: packs.slice(0, 12).map((pk) => ({ name: String(pk.name).slice(0, 80), price: Number(pk.price).toLocaleString(loc.num), bb: Number(pk.buyback) || null })),
    };
  }
  const pm = data.predict || null;
  return { cat: c.predict.cats[x.cat] || x.cat, n: pm?.total || 0, markets: pm?.markets || [] };
}

export function instrumentPageMeta(x, code = 'en', data = {}) {
  const c = copyOf(code);
  const p = instrumentParams(x, code, data);
  const k = c[x.kind];
  if (x.kind === 'gacha' && x.hub) return { title: k.hubTitle(p), description: k.hubDesc(p) };
  return { title: k.title(p), description: k.desc(p) };
}

/** «Bitcoin: ↓ 55,000 — 51%», «YES 62%» — the leading outcome of a market, plain text. */
export function marketLead(m, code = 'en') {
  const rows = Array.isArray(m?.rows) ? m.rows.filter((r) => Number.isFinite(Number(r?.p))) : [];
  if (!rows.length) return '';
  const yes = { en: 'YES', es: 'SÍ', 'pt-BR': 'SIM', tr: 'EVET', ru: 'ДА', vi: 'CÓ', id: 'YA' }[code] || 'YES';
  if (rows.every((r) => /^(yes|no|да|нет|sí|si|sim|não|nao|evet|hayır)$/i.test(String(r.n || '')))) {
    const y = rows.find((r) => /^(yes|да|sí|si|sim|evet)$/i.test(String(r.n || ''))) || rows[0];
    return `${yes} ${Math.round(Number(y.p))}%`;
  }
  const top = rows.slice().sort((a, b) => Number(b.p) - Number(a.p))[0];
  return `${String(top.n || '').slice(0, 60)}: ${Math.round(Number(top.p))}%`;
}

export function instrumentArticleHtml(x, { locale = 'en', data = {} } = {}) {
  const loc = locOf(locale);
  const c = copyOf(loc.code);
  const k = c[x.kind];
  const p = instrumentParams(x, loc.code, data);
  const li = (arr) => arr.map((t) => `<li>${esc(t)}</li>`).join('\n        ');
  const navPaths = ['/', '/swap', '/futures', '/predict', '/stocks', '/markets'];
  const nav = navPaths.map((path, i) => `<a href="${esc(loc.prefix ? (path === '/' ? `${loc.prefix}/` : loc.prefix + path) : path)}">${esc(loc.nav[i])}</a>`).join(' ');
  let live;
  if (x.kind === 'stock') {
    const facts = [p.price ? k.price(p) : k.priceNone(p), p.tok ? k.chain(p) : '', p.tok && p.mult ? k.mult(p) : '', p.tvol ? k.tvol(p) : ''].filter(Boolean);
    const rows = p.tokens.map((t) => `<li><strong>${esc(t.sym)}</strong> — ${esc(t.issuer)}: ${t.contracts.map((ct) => `${esc(ct.nets.join(', '))} <code>${esc(ct.a)}</code>`).join('; ')}</li>`);
    live = `${p.note ? `<p>${esc(p.note)}</p>\n      ` : ''}<h2>${esc(k.priceH2(p))}</h2>\n      <p>${esc(facts.join(' '))}</p>`
      + `\n      <h2>${esc(k.tokensH2(p))}</h2>\n      ${rows.length ? `<ul>\n        ${rows.join('\n        ')}\n      </ul>\n      ` : ''}<p>${esc(k.notIssuer)}</p>`;
  }
  else if (x.kind === 'perp') live = `<h2>${esc(k.statsH2(p))}</h2>\n      <p>${esc(p.price && p.vol && p.oi && p.fund ? k.stats(p) : k.statsNone(p))}</p>\n      <p>${esc(STOCK_PAGE_COPY[loc.code].perpVenue(p))}</p>`;
  else if (x.kind === 'gacha' && x.hub) live = `<h2>${esc(k.hubListH2(p))}</h2>\n      ${instrumentLinksNav(IP_GACHA, loc.code, k.hubListH2(p))}`;
  else if (x.kind === 'gacha') {
    const rows = p.packs.map((m) => `<li>${esc(k.row(m))}</li>`);
    live = `<h2>${esc(k.listH2(p))}</h2>\n      ${rows.length ? `<ul>\n        ${rows.join('\n        ')}\n      </ul>` : `<p>${esc(k.listNone(p))}</p>`}`;
  } else {
    const rows = p.markets.map((m) => {
      const lead = marketLead(m, loc.code);
      return `<li>${esc(String(m.q).slice(0, 200))}${lead ? ` — ${esc(lead)}` : ''}</li>`;
    });
    live = `<h2>${esc(k.listH2(p))}</h2>\n      ${rows.length ? `<ul>\n        ${rows.join('\n        ')}\n      </ul>` : `<p>${esc(k.listNone(p))}</p>`}\n      <p>${esc(STOCK_PAGE_COPY[loc.code].predictVenue)}</p>`;
  }
  const others = x.kind === 'gacha'
    ? (x.hub ? [] : [IP_GACHA_HUB, ...IP_GACHA.filter((o) => o.slug !== x.slug)])
    : IP_ALL.filter((o) => o.kind === x.kind && o.slug !== x.slug && ipInLocale(o, loc.code))
      .sort((a, b) => Number(!!x.sec && b.sec === x.sec) - Number(!!x.sec && a.sec === x.sec));
  const h1 = x.kind === 'gacha' && x.hub ? k.hubH1(p) : k.h1(p);
  const lead = x.kind === 'gacha' && x.hub ? k.hubLead(p) : k.lead(p);
  const moreHtml = others.length ? `<h2>${esc(c.more[x.kind])}</h2>\n      ${instrumentLinksNav(others, loc.code, c.more[x.kind])}` : '';
  return `
<section id="gromSeoRouteCopy" class="grom-seo-route" data-seo-route="${esc(x.kind)}" lang="${esc(loc.htmlLang)}">
  <details class="grom-seo-details">
    <summary class="grom-seo-summary">${esc(c.about)} · ${esc(h1)}</summary>
    <article class="grom-seo-article">
      <h1>${esc(h1)}</h1>
      <p class="grom-seo-lead">${esc(lead)}</p>
      ${live}
      <h2>${esc(k.howH2(p))}</h2>
      <ol>
        ${li(k.steps(p))}
      </ol>
      <h2>${esc(c.riskH2)}</h2>
      <ul>
        ${li(k.risks(p))}
      </ul>
      ${moreHtml}
      <h2>${esc(loc.explore)}</h2>
      <nav class="grom-seo-nav" aria-label="Product links">${nav}</nav>
      <h2>${esc(c.faqH2)}</h2>
      <div class="grom-seo-faq">${k.faq(p).map((f) => `<details class="grom-seo-faq-item"><summary>${esc(f.q)}</summary><p>${esc(f.a)}</p></details>`).join('\n')}</div>
    </article>
  </details>
</section>`.trim();
}

export function instrumentJsonLd(x, code = 'en', data = {}) {
  const loc = locOf(code);
  const { title, description } = instrumentPageMeta(x, loc.code, data);
  const url = pageUrl(x, loc.code);
  const home = loc.prefix ? `${SITE}${loc.prefix}/` : `${SITE}/`;
  const hubName = { stock: 'Stocks', perp: 'Trade', predict: 'Predictions', gacha: 'Gacha' }[x.kind];
  const hubUrl = `${SITE}${loc.prefix}/${IP_SEGMENT[x.kind]}`;
  const p = instrumentParams(x, loc.code, data);
  const page = { '@context': 'https://schema.org', '@type': 'WebPage', name: title, url, description, inLanguage: loc.htmlLang,
    publisher: { '@type': 'Organization', name: 'GROM Exchange', url: `${SITE}/` } };
  const crumbs = { '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [
    { '@type': 'ListItem', position: 1, name: 'GROM', item: home },
    { '@type': 'ListItem', position: 2, name: hubName, item: hubUrl },
    ...(x.hub ? [] : [{ '@type': 'ListItem', position: 3, name: copyOf(loc.code)[x.kind].h1(p), item: url }]),
  ] };
  const faq = { '@context': 'https://schema.org', '@type': 'FAQPage', inLanguage: loc.htmlLang,
    mainEntity: copyOf(loc.code)[x.kind].faq(p).map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })) };
  const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');
  return [page, crumbs, faq].map((o) => `<script type="application/ld+json">${json(o)}</script>`).join('\n');
}

export function instrumentHreflang(x) {
  const links = TOKEN_LOCALES.filter((l) => ipInLocale(x, l.code)).map((l) => `<link rel="alternate" hreflang="${l.hreflang}" href="${esc(pageUrl(x, l.code))}" />`);
  links.push(`<link rel="alternate" hreflang="x-default" href="${esc(pageUrl(x, 'en'))}" />`);
  return links.join('\n');
}

/** Fill the build's per-language token template (same placeholders as the coin and swap pages). */
export function renderInstrumentPage(template, x, { locale = 'en', data = {} } = {}) {
  const code = locOf(locale).code;
  const loc = locOf(code);
  const { title, description } = instrumentPageMeta(x, code, data);
  return String(template)
    .split(`${SITE}${loc.prefix}/token/__GROM_TOKEN_ID__`).join(esc(pageUrl(x, code)))
    .split('__GROM_TOKEN_ID__').join(esc(x.slug))
    .split('__GROM_TOKEN_TITLE__').join(esc(title))
    .split('__GROM_TOKEN_DESC__').join(esc(description))
    .replace('<!--GROM_TOKEN_HREFLANG-->', () => instrumentHreflang(x))
    .replace('<!--GROM_TOKEN_ARTICLE-->', () => instrumentArticleHtml(x, { locale: code, data }))
    .replace('<!--GROM_TOKEN_JSONLD-->', () => instrumentJsonLd(x, code, data));
}

/** Live numbers one page needs (never throws). */
export async function instrumentPageData(x, code = 'en', svc = instrumentData()) {
  try {
    if (x.kind === 'stock') {
      const [stocks, stock, stockPerps] = await Promise.all([svc.stocks(), svc.stock(x.sym), svc.stockPerps()]);
      return { stocks, stock, stockPerps };
    }
    if (x.kind === 'perp') return { perps: await svc.perps() };
    if (x.kind === 'gacha') return { gacha: await svc.gacha() };
    return { predict: await svc.predict(x.cat, pmLang(locOf(code).code)) };
  } catch (_) {
    return {};
  }
}

export function instrumentNotFoundHtml(code = 'en') {
  const loc = locOf(code);
  const c = copyOf(loc.code);
  return `<!doctype html><html lang="${esc(loc.htmlLang)}"><head><meta charset="utf-8"><title>${esc(c.notFound.replace(/\.$/, ''))} — GROM</title><meta name="robots" content="noindex"></head><body><p>${esc(c.notFound)} <a href="${esc(loc.prefix)}/">${esc(c.open)}</a></p></body></html>`;
}

/** Every page in every language, each with its full hreflang set. */
export function instrumentSitemapXml({ lastmod = '' } = {}) {
  const urls = [];
  for (const x of [...IP_ALL, IP_GACHA_HUB]) {
    const locales = TOKEN_LOCALES.filter((l) => ipInLocale(x, l.code));
    const alts = locales.map((l) => `    <xhtml:link rel="alternate" hreflang="${l.hreflang}" href="${pageUrl(x, l.code)}" />`)
      .concat(`    <xhtml:link rel="alternate" hreflang="x-default" href="${pageUrl(x, 'en')}" />`)
      .join('\n');
    for (const l of locales) urls.push(`  <url>\n    <loc>${pageUrl(x, l.code)}</loc>\n    <lastmod>${lastmod || IP_LASTMOD[x.kind]}</lastmod>\n${alts}\n  </url>`);
  }
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join('\n')}\n</urlset>\n`;
}
