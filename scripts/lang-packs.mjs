/**
 * One dictionary file per language for the live site (owner 25.12).
 *
 * The sources stay as they are: grom-i18n.js (short dictionary + language code), then grom-i18n-extra.js, -more.js and
 * -referral.js with every language. All of that is ~260 KB compressed and used to load before the code of the buttons.
 * Here the sources are run once, and each language gets a file with what it adds: English (the fallback) and itself.
 * Every pack, and every switch from one language to another, is compared with the full set: a lost line stops the build.
 */
import vm from 'node:vm';
import { isDeepStrictEqual } from 'node:util';

export const LANGS = ['en', 'ru', 'es', 'ar', 'zh', 'hi', 'tr', 'pt', 'vi', 'id'];
const BASE = 'grom-i18n.js';
const DATA = ['grom-i18n-extra.js', 'grom-i18n-more.js', 'grom-i18n-referral.js'];
const plain = (v) => (v === undefined ? undefined : JSON.parse(JSON.stringify(v)));

function sandbox() {
  const el = () => ({ querySelectorAll: () => [], getAttribute: () => null, setAttribute() {}, addEventListener() {}, classList: { toggle() {}, add() {}, remove() {}, contains: () => false } });
  const document = { ...el(), documentElement: el(), readyState: 'loading', getElementById: () => null };
  const window = { document, addEventListener() {}, dispatchEvent() {} };
  window.window = window;
  return vm.createContext(Object.assign(window, {
    navigator: { language: 'en' }, localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    location: { pathname: '/', search: '', hash: '' }, setTimeout() {}, clearTimeout() {}, CustomEvent: function () {}, console,
  }));
}
const run = (files, read) => { const c = sandbox(); for (const f of files) vm.runInContext(read(f), c, { filename: f }); return c; };

/** What a visitor with language l can ever see. */
function view(c, l) {
  const list = (T) => ({
    exact: Object.fromEntries(Object.entries(T?.exact || {}).filter(([, v]) => v[l]).map(([k, v]) => [k, v[l]])),
    patterns: (T?.patterns || []).filter((p) => p[1][l]).map((p) => [p[0], p[1][l]]),
  });
  const refs = c.GROM_REF_REWARDS_STR || {};
  return plain({ en: c.GROM_STR.en, own: c.GROM_STR[l], ux: (c.GROM_UX_TR || {})[l] || {}, toast: list(c.GROM_TOAST_TR), ui: list(c.GROM_UI_TR), ref: [refs.en, refs[l]] });
}

/* Runs in the browser. Texts and patterns are added in the order of the full list: the first match wins there. */
function merge(D) {
  var W = window, S = W.GROM_STR || (W.GROM_STR = {}), l = D.l, k;
  S.en = Object.assign(S.en || {}, D.en);
  if (l !== 'en') {
    S[l] = Object.assign(S[l] || {}, D.own);
    if (D.fill) for (k in S.en) if (!(k in S[l])) S[l][k] = S.en[k];
  }
  (W.GROM_UX_TR || (W.GROM_UX_TR = {}))[l] = D.ux;
  function list(name, d) {
    var T = W[name] || (W[name] = { exact: {}, patterns: [] }), N = W.__gromLangPat || (W.__gromLangPat = {}), m = N[name] || (N[name] = {}), q;
    for (q in d.exact) (T.exact[q] || (T.exact[q] = {}))[l] = d.exact[q];
    d.patterns.forEach(function (p) { (m[p[0]] || (m[p[0]] = [p[1], {}]))[1][l] = p[2]; });
    T.patterns.length = 0;
    Object.keys(m).map(Number).sort(function (a, b) { return a - b; }).forEach(function (i) { T.patterns.push(m[i]); });
  }
  list('GROM_TOAST_TR', D.toast);
  list('GROM_UI_TR', D.ui);
  W.__gwToastRe = null;
  W.GROM_REF_REWARDS_STR = Object.assign(W.GROM_REF_REWARDS_STR || {}, D.ref);
  (W.__gromLangDone || (W.__gromLangDone = {}))[l] = 1;
}

export function buildLangPacks(read) {
  const base = run([BASE], read), full = run([BASE, ...DATA], read);
  const added = (l) => plain(Object.fromEntries(Object.entries(full.GROM_STR[l]).filter(([k, v]) => (base.GROM_STR[l] || {})[k] !== v)));
  const out = {};
  for (const l of LANGS) {
    const list = (T) => ({
      exact: Object.fromEntries(Object.entries(T.exact).filter(([, v]) => v[l]).map(([k, v]) => [k, v[l]])),
      patterns: T.patterns.flatMap((p, i) => (p[1][l] ? [[i, p[0], p[1][l]]] : [])),
    });
    const D = { l, en: added('en'), ux: (full.GROM_UX_TR || {})[l] || {}, toast: list(full.GROM_TOAST_TR), ui: list(full.GROM_UI_TR), ref: { en: full.GROM_REF_REWARDS_STR.en, [l]: full.GROM_REF_REWARDS_STR[l] } };
    if (l !== 'en') {
      D.own = added(l);
      if (!base.GROM_STR[l]) { // pt, vi, id: English fills the gaps, so do not send those lines twice
        D.fill = 1;
        for (const k of Object.keys(D.own)) if (D.own[k] === full.GROM_STR.en[k]) delete D.own[k];
      }
    }
    out[l] = `/* Built by scripts/lang-packs.mjs */\n(${merge.toString()})(${JSON.stringify(D)});\n`;
  }
  const names = [];
  for (const a of LANGS) for (const b of LANGS) names.push([a, b]);
  for (const [a, b] of names) {
    const c = run([BASE], read);
    vm.runInContext(out[a], c);
    if (b !== a) vm.runInContext(out[b], c);
    for (const l of [a, b]) {
      const got = view(c, l), want = view(full, l);
      for (const part of Object.keys(want)) {
        if (!isDeepStrictEqual(got[part], want[part])) throw new Error(`language pack ${a}${b !== a ? ' → ' + b : ''}: «${part}» of ${l} differs from the sources`);
      }
    }
  }
  return out;
}

/* The language before any file has loaded: ?lang= link, saved choice, page language, browser language. */
const PICK = `var l='';try{var L=${JSON.stringify(LANGS)},q=(new URLSearchParams(location.search).get('lang')||'').toLowerCase(),s=localStorage.getItem('grom_lang'),h=localStorage.getItem('grom_lang_src')||'',g=localStorage.getItem('grom_geo_done'),p=(document.documentElement.getAttribute('data-grom-locale')||'').toLowerCase().slice(0,2),n=(navigator.language||'').toLowerCase();`
  + `if(L.indexOf(s)<0)s='';if(L.indexOf(q)>=0&&!(h==='user'&&s))l=q;else if(p&&p!=='en'&&L.indexOf(p)>=0&&!g&&(!s||h==='auto'))l=p;else l=s||(/^(uk|be|kk)/.test(n)?'ru':n.slice(0,2));if(L.indexOf(l)<0)l='en'}catch(e){l='en'}`;

/** index.html: the three all-language files → one file of the visitor's language. */
export function useLangPacks(html, map) {
  const tags = DATA.map((f) => `<script src="/${f}"></script>\n`).join('');
  if (html.split(tags).length !== 2) throw new Error('lang packs: the dictionary tags in index.html have changed');
  const m = JSON.stringify(map);
  html = html.replace(tags, () => `<script id="grom-lang-load">
(function(){var P=${m},D=window.__gromLangDone=window.__gromLangDone||{},C={};
/* true = the file of this language is on its way, cb runs when it is here (or could not load: then the short dictionary and English are used). */
window.gromLangNeed=function(l,cb){if(!P[l]||D[l])return false;(C[l]=C[l]||[]).push(cb);if(C[l].length>1)return true;
var s=document.createElement('script');function end(ok){var q=C[l]||[];C[l]=null;D[l]=1;q.forEach(function(f){try{f&&f()}catch(e){}});if(!ok)delete D[l]}
s.src=P[l];s.onload=function(){end(true)};s.onerror=function(){end(false)};document.head.appendChild(s);return true};
/* The language was changed without setLang (another tab, a ?lang= link). */
function late(){var l=window.getGromLang();window.gromLangNeed(l,function(){['applyI18n','refreshAuthLoginLabel','gromRefreshI18nPages','gromUiTranslate'].forEach(function(f){try{window[f]&&window[f]()}catch(e){}});try{window.dispatchEvent(new CustomEvent('grom:lang-change',{detail:{lang:l}}))}catch(e){}})}
window.addEventListener('grom:lang-change',late);window.addEventListener('storage',function(e){if(e.key==='grom_lang')late()});document.addEventListener('DOMContentLoaded',late);
${PICK}
document.write('<script src="'+P[l]+'"><\\/script>')})();
</script>
`);
  const heal = /(<script id="grom-asset-heal">[\s\S]*?<\/script>\n)/;
  if (!heal.test(html)) throw new Error('lang packs: no place for the preload');
  return html.replace(heal, (x) => `${x}<script id="grom-lang-preload">(function(){${PICK}var k=document.createElement('link');k.rel='preload';k.as='script';k.href=${m}[l];document.head.appendChild(k)})();</script>\n`);
}
