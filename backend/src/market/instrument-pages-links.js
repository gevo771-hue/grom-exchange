/**
 * Link blocks for the stock / perp / prediction-category pages — pure (no network, no config), so the
 * frontend build can import it: hub pages (/stocks, /futures, /predict in every language) link to
 * every page of their kind (owner, 02.12).
 */
import { TOKEN_LOCALES, tokenLocale } from './token-pages-i18n.js';
import { INSTRUMENT_COPY } from './instrument-pages-i18n.js';
import { IP_ALL, IP_SEGMENT, IP_GACHA_HUB, ipInLocale } from './instrument-pages-data.js';

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const locOf = (code) => tokenLocale(code) || TOKEN_LOCALES[0];
const copyOf = (code) => INSTRUMENT_COPY[locOf(code).code] || INSTRUMENT_COPY.en;

export function instrumentPath(x, code = 'en') {
  return `${locOf(code).prefix}/${IP_SEGMENT[x.kind]}${x.hub ? '' : `/${x.slug}`}`;
}

export function instrumentLinkLabel(x, code = 'en') {
  if (x.kind === 'stock') return `${x.name} (${x.sym})`;
  if (x.kind === 'perp') return `${x.coin} perp`;
  if (x.kind === 'gacha') return x.hub ? 'Gacha' : copyOf(code).gacha.cats[x.slug] || x.slug;
  return copyOf(code).predict.cats[x.cat] || x.cat;
}

export function instrumentLinksNav(list, code, label) {
  return `<nav class="grom-seo-nav" aria-label="${esc(label)}">${list.map((x) => `<a href="${esc(instrumentPath(x, code))}">${esc(instrumentLinkLabel(x, code))}</a>`).join('\n')}</nav>`;
}

/** Home page block (22.12): the stock pages people search for most, in one language. */
export const HOME_STOCKS = ['NVDA', 'TSLA', 'AAPL', 'MSTR', 'CRCL', 'SPY', 'GOOGL', 'META'];
export function homeStockLinksHtml(code = 'en') {
  const c = copyOf(code);
  const list = HOME_STOCKS.map((s) => IP_ALL.find((x) => x.kind === 'stock' && x.sym === s)).filter((x) => x && ipInLocale(x, locOf(code).code));
  return `<h2>${esc(c.hub.stock)}</h2>\n${instrumentLinksNav(list, code, c.hub.stock)}`;
}

/** Hub block: every page of one kind in one language. */
export function instrumentHubLinksHtml(kind, code = 'en') {
  const c = copyOf(code);
  const list = kind === 'gacha' ? [IP_GACHA_HUB, ...IP_ALL.filter((x) => x.kind === kind)] : IP_ALL.filter((x) => x.kind === kind && ipInLocale(x, locOf(code).code));
  return `<h2>${esc(c.hub[kind])}</h2>\n${instrumentLinksNav(list, code, c.hub[kind])}`;
}
