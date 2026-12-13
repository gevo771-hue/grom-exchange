/**
 * Builds backend/src/ai/site-faq.json — the Help page FAQ (page-help) in English and Russian, for
 * the AI assistant. The backend image ships only backend/, so the answers are copied here.
 * The Help texts are reviewed and published by the GROM team, so the assistant may treat them as
 * verified facts. Referral answers are left out: the assistant reads the live program from the server.
 *
 *   node backend/scripts/build-ai-site-faq.mjs          write the file
 *   node backend/scripts/build-ai-site-faq.mjs --check  exit 1 if the file is out of date (tests use this)
 */
import fs from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const pub = (f) => fileURLToPath(new URL(`../../frontend/public/${f}`, import.meta.url));
const OUT = fileURLToPath(new URL('../src/ai/site-faq.json', import.meta.url));
export const SKIP_KEYS = new Set(['hc_q_ref']);
export const LANGS = ['en', 'ru'];

function bootI18n() {
  const noop = () => {};
  const el = () => ({ addEventListener: noop, setAttribute: noop, classList: { toggle: noop, add: noop, remove: noop, contains: () => false }, querySelectorAll: () => [], querySelector: () => null, style: {} });
  const document = {
    readyState: 'complete', documentElement: { getAttribute: () => null, setAttribute: noop, lang: 'en' },
    getElementById: () => null, querySelectorAll: () => [], querySelector: () => null, addEventListener: noop,
    body: el(), createElement: el, createTreeWalker: () => ({ nextNode: () => null }),
  };
  const store = {};
  const win = {
    document, console, localStorage: { getItem: (k) => store[k] ?? null, setItem: (k, v) => { store[k] = String(v); }, removeItem: noop },
    navigator: { language: 'en-US', languages: ['en-US'] }, addEventListener: noop, dispatchEvent: noop, CustomEvent: function () {},
    setTimeout: () => 0, clearTimeout: noop, MutationObserver: function () { this.observe = noop; this.disconnect = noop; },
    Node: { TEXT_NODE: 3, ELEMENT_NODE: 1 }, NodeFilter: { SHOW_TEXT: 4, SHOW_ELEMENT: 1 }, requestAnimationFrame: noop,
    location: { pathname: '/', search: '', hash: '' },
  };
  win.window = win; win.self = win; win.globalThis = win;
  const ctx = vm.createContext(win);
  for (const f of ['grom-i18n.js', 'grom-i18n-extra.js', 'grom-i18n-more.js']) {
    vm.runInContext(fs.readFileSync(pub(f), 'utf8'), ctx, { filename: f });
  }
  return win;
}

const plain = (s) => String(s || '')
  .replace(/<a [^>]*>([^<]*)<\/a>/g, '$1')
  .replace(/<[^>]+>/g, '')
  .replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/\s+/g, ' ')
  .trim();

export function buildSiteFaq() {
  const html = fs.readFileSync(pub('index.html'), 'utf8');
  const help = html.slice(html.indexOf('id="page-help"'), html.indexOf('id="help-responsible-trading"'));
  const pairs = [...help.matchAll(/<summary data-i18n="(hc_q_[a-z0-9_]+)">[\s\S]*?<\/summary>\s*<p[^>]*?\sdata-i18n(?:-html)?="(hc_a_[a-z0-9_]+)"/g)]
    .map((m) => ({ q: m[1], a: m[2] }))
    .filter((p) => !SKIP_KEYS.has(p.q));
  const HC = bootI18n().GROM_HELP_HC;
  const out = {};
  for (const lang of LANGS) {
    out[lang] = pairs.map(({ q, a }) => {
      const question = plain(HC[lang]?.[q]);
      const answer = plain(HC[lang]?.[a]);
      if (!question || !answer) throw new Error(`site FAQ: ${lang}.${q} / ${a} missing`);
      return { key: q.slice(5), question, answer };
    });
  }
  return out;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === fs.realpathSync(process.argv[1]);
if (isMain) {
  const text = `${JSON.stringify(buildSiteFaq(), null, 1)}\n`;
  if (process.argv.includes('--check')) {
    const cur = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
    if (cur !== text) {
      console.error('backend/src/ai/site-faq.json is out of date: run node backend/scripts/build-ai-site-faq.mjs');
      process.exit(1);
    }
    console.log('site-faq.json is up to date');
  } else {
    fs.writeFileSync(OUT, text);
    console.log(`wrote ${OUT}`);
  }
}
