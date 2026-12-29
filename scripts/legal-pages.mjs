/**
 * Public /privacy, /terms and (30.12) /security pages (21.12.2026, task TZ-PRIVACY-TERMS-URLS from marketing).
 *
 * App catalogs (Linea Hub, wallet directories) need a privacy-policy URL that opens without
 * signing in. The text is the same as in Help → «Legal & risk» (help_legal_* keys), read at build
 * time from the site's own translation files, so the pages never drift from the Help section.
 * One static page per URL holds every site language; English is shown without JavaScript
 * (crawlers), the visitor's language (?lang= → site language → browser) is shown with it.
 * No SEO copy here: SEO text lives only on the home page (owner's rule).
 */
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { SECURITY, SECURITY_UPDATED, LINKS } from './security-page.mjs';

export const LEGAL_UPDATED = '2026-12-21';
export const LEGAL_LANGS = ['en', 'ru', 'es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id'];
export const LEGAL_PATHS = ['/privacy', '/terms', '/security'];
/** Date of the last text change, for sitemap.xml. */
export const legalUpdated = (path) => (path === '/security' ? SECURITY_UPDATED : LEGAL_UPDATED);

const LANG_NAMES = {
  en: 'English', ru: 'Русский', es: 'Español', ar: 'العربية', zh: '中文', hi: 'हिन्दी',
  tr: 'Türkçe', pt: 'Português', vi: 'Tiếng Việt', id: 'Bahasa Indonesia',
};

/* Page chrome only; the legal text itself comes from the Help translations. */
const UI = {
  en: { updated: 'Updated', contact: 'Contact', open: 'Open GROM', lang: 'Language' },
  ru: { updated: 'Обновлено', contact: 'Связаться с нами', open: 'Открыть GROM', lang: 'Язык' },
  es: { updated: 'Actualizado', contact: 'Contacto', open: 'Abrir GROM', lang: 'Idioma' },
  ar: { updated: 'آخر تحديث', contact: 'التواصل', open: 'افتح GROM', lang: 'اللغة' },
  zh: { updated: '更新于', contact: '联系我们', open: '打开 GROM', lang: '语言' },
  hi: { updated: 'अपडेट', contact: 'संपर्क', open: 'GROM खोलें', lang: 'भाषा' },
  tr: { updated: 'Güncellendi', contact: 'İletişim', open: "GROM'u aç", lang: 'Dil' },
  pt: { updated: 'Atualizado', contact: 'Contato', open: 'Abrir a GROM', lang: 'Idioma' },
  vi: { updated: 'Cập nhật', contact: 'Liên hệ', open: 'Mở GROM', lang: 'Ngôn ngữ' },
  id: { updated: 'Diperbarui', contact: 'Kontak', open: 'Buka GROM', lang: 'Bahasa' },
};

const I18N_FILES = ['grom-i18n.js', 'grom-i18n-extra.js', 'grom-i18n-more.js'];
const KEYS = ['help_legal_priv_q', 'help_legal_priv_a', 'help_legal_terms_q', 'help_legal_terms_a',
  'help_legal_risk_q', 'help_legal_risk_a', 'help_legal_rwa_q', 'help_legal_rwa_a', 'hc_a_contact_html'];

/** Runs the site's translation files in a sandbox and returns window.GROM_STR. */
export function loadSiteStrings(publicDir) {
  const noop = () => {};
  const el = () => ({
    setAttribute: noop, getAttribute: () => null, removeAttribute: noop, appendChild: noop,
    addEventListener: noop, querySelectorAll: () => [], querySelector: () => null, style: {}, dataset: {},
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
  });
  const document = {
    documentElement: el(), body: el(), head: el(), readyState: 'complete', cookie: '',
    addEventListener: noop, querySelectorAll: () => [], querySelector: () => null,
    getElementById: () => null, createElement: el,
  };
  const store = {};
  const storage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } };
  const win = {
    document, localStorage: storage, sessionStorage: storage,
    navigator: { language: 'en', languages: ['en'] },
    location: { search: '', hash: '', pathname: '/', href: 'https://grom.exchange/' },
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    setTimeout: () => 0, clearTimeout: noop, requestAnimationFrame: () => 0,
    matchMedia: () => ({ matches: false, addEventListener: noop }),
    MutationObserver: function () { this.observe = noop; this.disconnect = noop; },
    CustomEvent: function () {},
  };
  win.window = win; win.self = win; win.globalThis = win;
  const ctx = vm.createContext(win);
  for (const f of I18N_FILES) vm.runInContext(readFileSync(join(publicDir, f), 'utf8'), ctx, { filename: f });
  const S = win.GROM_STR;
  if (!S || !S.en) throw new Error('legal pages: site translations did not load');
  return S;
}

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/* The contact answer is our own short HTML (mailto + channel links); anything else is refused. */
function trustedContactHtml(html, lang) {
  const s = String(html || '');
  const tags = s.match(/<[^>]+>/g) || [];
  for (const t of tags) {
    if (!/^<\/a>$|^<a href="(mailto:support\.grom@gmail\.com[^"]*|https:\/\/t\.me\/Grom_DeFi|https:\/\/x\.com\/GromExchange)"( target="_blank")?( rel="noopener")?>$/.test(t)) {
      throw new Error(`legal pages: unexpected markup in hc_a_contact_html (${lang}): ${t}`);
    }
  }
  return s;
}

function updatedText(lang, day = LEGAL_UPDATED) {
  const d = new Date(day + 'T12:00:00Z');
  let txt;
  try { txt = d.toLocaleDateString(lang === 'zh' ? 'zh-CN' : lang, { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' }); } catch (_) { txt = day; }
  return `${UI[lang].updated}: ${txt}`;
}

function sections(kind, t) {
  if (kind === 'privacy') return { title: t.help_legal_priv_q, blocks: [[null, t.help_legal_priv_a]] };
  return {
    title: t.help_legal_terms_q,
    blocks: [[null, t.help_legal_terms_a], [t.help_legal_risk_q, t.help_legal_risk_a], [t.help_legal_rwa_q, t.help_legal_rwa_a]],
  };
}

const PAGE_TITLE = { privacy: 'Privacy Policy — GROM Exchange', terms: 'Terms of Use — GROM Exchange', security: 'Security — GROM Exchange' };

/* /security (30.12.2026): its own text (scripts/security-page.mjs), the same page around it. */
const MAIL = '<a href="mailto:support.grom@gmail.com?subject=Security">support.grom@gmail.com</a>';
const rich = (s) => esc(s).replace(/\*\*([^*]+)\*\*/g, '<b>$1</b>').replace('support.grom@gmail.com', MAIL);
function securityBody(lang) {
  const x = SECURITY[lang];
  const li = (a) => `<ul>${a.map((v) => `<li>${v}</li>`).join('')}</ul>`;
  const links = [`${esc(x.site)}: <a href="https://grom.exchange">https://grom.exchange</a>`,
    'X: <a href="https://x.com/GromExchange" target="_blank" rel="noopener">@GromExchange</a>',
    'Telegram: <a href="https://t.me/Grom_DeFi" target="_blank" rel="noopener">@Grom_DeFi</a>',
    `${esc(x.support)}: ${MAIL.replace('?subject=Security', '')}`];
  return `<p>${rich(x.lead)}</p>\n` + x.sections.map(([h, ...blocks]) => `<h2>${esc(h)}</h2>\n`
    + blocks.map((b) => (b === LINKS ? li(links) : Array.isArray(b) ? li(b.map(rich)) : `<p>${rich(b)}</p>`)).join('\n')).join('\n');
}

function article(kind, lang, S) {
  const t = Object.assign({}, S.en, S[lang] || {});
  for (const k of KEYS) if (!t[k]) throw new Error(`legal pages: missing ${k} (${lang})`);
  const sec = kind === 'security';
  const { title, blocks } = sec ? { title: SECURITY[lang].title, blocks: [] } : sections(kind, t);
  const ui = UI[lang];
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const q = lang === 'en' ? '' : `?lang=${lang}`;
  const body = sec ? securityBody(lang) : blocks.map(([h, p]) => (h ? `<h2>${esc(h)}</h2>\n` : '') + `<p>${esc(p)}</p>`).join('\n');
  return `<article class="doc" data-l="${lang}" lang="${lang}" dir="${dir}" data-title="${esc(lang === 'en' ? PAGE_TITLE[kind] : `${title} — GROM Exchange`)}"${lang === 'en' ? '' : ' hidden'}>
<h1>${esc(title)}</h1>
<p class="upd">${esc(updatedText(lang, sec ? SECURITY_UPDATED : LEGAL_UPDATED))}</p>
${body}${sec ? '' : `
<h2>${esc(ui.contact)}</h2>
<p>${trustedContactHtml(t.hc_a_contact_html, lang)}</p>`}
<nav class="links" aria-label="GROM">
<a href="/terms${q}"${kind === 'terms' ? ' aria-current="page"' : ''}>${esc(t.help_legal_terms_q)}</a>
<a href="/privacy${q}"${kind === 'privacy' ? ' aria-current="page"' : ''}>${esc(t.help_legal_priv_q)}</a>
<a href="/security${q}"${sec ? ' aria-current="page"' : ''}>${esc(SECURITY[lang].nav)}</a>
<a class="home" href="/">${esc(ui.open)}</a>
</nav>
</article>`;
}

const STYLE = `:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;min-height:100vh;font-family:ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;font-size:14px;line-height:1.6;color:#dbe4f0;background:#0b1018;background-image:radial-gradient(ellipse at 30% 0%,#1a2740 0%,transparent 55%),radial-gradient(ellipse at 80% 100%,#122033 0%,transparent 50%);background-attachment:fixed;-webkit-text-size-adjust:100%}
.bar{max-width:720px;margin:0 auto;padding:18px 20px 0;display:flex;align-items:center;justify-content:space-between;gap:12px}
.brand{display:inline-flex;align-items:center;gap:9px;color:#e8eef8;text-decoration:none;font-weight:700;font-size:14px;letter-spacing:.06em}
.brand img{width:28px;height:28px;display:block}
.lang{position:relative;display:inline-flex;align-items:center}
.lang select{appearance:none;-webkit-appearance:none;height:32px;padding:0 30px 0 12px;border-radius:9px;border:1px solid #9bbbd833;background:#121a26;color:#c9d6e6;font:inherit;font-size:12.5px;line-height:30px;cursor:pointer}
.lang::after{content:"";position:absolute;right:12px;top:50%;width:6px;height:6px;margin-top:-5px;border-right:1.5px solid #8fa3bb;border-bottom:1.5px solid #8fa3bb;transform:rotate(45deg);pointer-events:none}
.lang select:focus-visible,.links a:focus-visible,.brand:focus-visible{outline:2px solid #00c2ff;outline-offset:2px}
.sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
main{max-width:720px;margin:0 auto;padding:22px 20px 48px}
.doc{background:#0f1622cc;border:1px solid #9bbbd822;border-radius:14px;padding:26px 28px 22px}
.doc h1{margin:0 0 4px;font-size:22px;line-height:1.3;font-weight:700;letter-spacing:-.01em;color:#f1f5fb}
.doc h2{margin:22px 0 6px;font-size:15px;line-height:1.4;font-weight:650;color:#e8eef8}
.doc p{margin:0 0 10px;color:#b4c2d4}
.doc ul{margin:0 0 10px;padding:0;padding-inline-start:18px;color:#b4c2d4}
.doc li{margin:0 0 5px}
.doc b{font-weight:650;color:#dbe4f0}
.doc .upd{margin:0 0 18px;font-size:12.5px;color:#7f90a6}
.doc a{color:#7ddcff;text-decoration:none}
.doc a:hover{text-decoration:underline}
.links{display:flex;flex-wrap:wrap;gap:8px;margin-top:24px;padding-top:18px;border-top:1px solid #9bbbd81f}
.links a{display:inline-flex;align-items:center;justify-content:center;min-height:34px;padding:0 13px;border-radius:9px;border:1px solid #00c2ff40;background:#00c2ff14;color:#8fe1ff;font-size:12.5px;font-weight:600;line-height:1;text-align:center}
.links a:hover{background:#00c2ff24;text-decoration:none}
.links a[aria-current="page"]{border-color:#9bbbd833;background:transparent;color:#9fb0c5}
.links a.home{background:#00c2ff;border-color:transparent;color:#041018}
.doc[dir="rtl"] .links a.home{margin-right:auto}
.doc[dir="ltr"] .links a.home{margin-left:auto}
@media (max-width:560px){.bar{padding:14px 16px 0}main{padding:16px 12px 36px}.doc{padding:20px 18px 18px;border-radius:12px}.doc h1{font-size:20px}.links{display:grid;grid-template-columns:1fr;gap:8px}.links a{min-height:40px;padding:0 12px}.doc[dir] .links a.home{margin:0;order:-1}}`;

/* Chooses the language: ?lang= → the site language the visitor picked → browser language → English.
   Never writes the site language: switching here only changes this page and its address. */
const SCRIPT = `(function(){var L=${JSON.stringify(LEGAL_LANGS)};var sel=document.getElementById('lang');
function norm(x){x=String(x||'').toLowerCase();if(/^(uk|be|kk)/.test(x))return'ru';if(x.indexOf('pt')===0)return'pt';for(var i=0;i<L.length;i++){if(x.indexOf(L[i])===0)return L[i];}return'';}
function pick(){var q='';try{q=new URLSearchParams(location.search).get('lang')||'';}catch(e){}var s='';try{s=localStorage.getItem('grom_lang')||'';}catch(e){}return norm(q)||(L.indexOf(s)>=0?s:'')||norm(navigator.language)||'en';}
function show(l,push){var arts=document.querySelectorAll('article[data-l]'),hit=null;for(var i=0;i<arts.length;i++){var on=arts[i].getAttribute('data-l')===l;arts[i].hidden=!on;if(on)hit=arts[i];}if(!hit)return;
document.documentElement.lang=l;document.documentElement.dir=hit.dir;document.title=hit.getAttribute('data-title');sel.value=l;
var lab=document.getElementById('langLabel');if(lab)lab.textContent=hit.getAttribute('data-lang-label')||'Language';
if(push){try{var u=new URL(location.href);if(l==='en')u.searchParams.delete('lang');else u.searchParams.set('lang',l);history.replaceState(null,'',u.pathname+u.search+u.hash);}catch(e){}}}
show(pick(),false);sel.addEventListener('change',function(){show(sel.value,true);});})();`;

export function renderLegalPage(kind, S) {
  if (!PAGE_TITLE[kind]) throw new Error('legal pages: unknown page ' + kind);
  const en = Object.assign({}, S.en);
  const title = PAGE_TITLE[kind];
  const desc = kind === 'security' ? SECURITY.en.lead : kind === 'privacy' ? en.help_legal_priv_a : en.help_legal_terms_a;
  const options = LEGAL_LANGS.map((l) => `<option value="${l}"${l === 'en' ? ' selected' : ''}>${esc(LANG_NAMES[l])}</option>`).join('');
  const arts = LEGAL_LANGS.map((l) => article(kind, l, S).replace('<article ', `<article data-lang-label="${esc(UI[l].lang)}" `)).join('\n');
  return `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}" />
<meta name="theme-color" content="#0b1018" />
<link rel="canonical" href="https://grom.exchange/${kind}" />
<link rel="icon" href="/favicon.ico" sizes="48x48" />
<link rel="icon" type="image/png" href="/favicon-96.png" sizes="96x96" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<style>
${STYLE}
</style>
</head>
<body>
<header class="bar">
<a class="brand" href="/"><img src="/assets/grom-brand-mark-clear.webp" width="28" height="28" alt="" onerror="this.onerror=null;this.src='/assets/grom-brand-mark.png'" /><span>GROM</span></a>
<label class="lang"><span class="sr" id="langLabel">Language</span><select id="lang" aria-labelledby="langLabel">${options}</select></label>
</header>
<main>
${arts}
</main>
<script>
${SCRIPT}
</script>
</body>
</html>
`;
}

/** Builds the pages from frontend/public; returns { privacy, terms, security } HTML. */
export function buildLegalPages(publicDir) {
  const S = loadSiteStrings(publicDir);
  return { privacy: renderLegalPage('privacy', S), terms: renderLegalPage('terms', S), security: renderLegalPage('security', S) };
}
