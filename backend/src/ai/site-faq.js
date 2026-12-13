/**
 * The Help page FAQ (published on grom.exchange/help) as knowledge for the assistant.
 * site-faq.json is generated from the frontend by backend/scripts/build-ai-site-faq.mjs; a test
 * fails when the Help page changes and the file is not rebuilt. These answers were reviewed by the
 * GROM team when the Help page was published, so the assistant may rely on them. Visitors' questions
 * never change this file: it changes only through a reviewed code change.
 */
import fs from 'node:fs';

let cache = null;

function load() {
  if (cache) return cache;
  try {
    cache = JSON.parse(fs.readFileSync(new URL('./site-faq.json', import.meta.url), 'utf8'));
  } catch (_) {
    cache = { en: [], ru: [] };
  }
  return cache;
}

/** Russian for Cyrillic questions or a ru/uk/be/kk interface, English otherwise. */
export function siteFaqLang(question, uiLang) {
  if (/[а-яёіїєґ]/i.test(String(question || ''))) return 'ru';
  return /^(ru|uk|be|kk)/i.test(String(uiLang || '')) ? 'ru' : 'en';
}

/** Entries in the shape selectKnowledge() takes; ids start with "faq:" (never stored as admin KB ids). */
export function siteFaqEntries(lang = 'en') {
  const all = load();
  const list = all[lang] || all.en || [];
  return list.map((e) => ({ id: `faq:${e.key}`, question: e.question, answer: e.answer, keywords: [], site: true }));
}

export function isSiteFaqId(id) {
  return typeof id === 'string' && id.startsWith('faq:');
}

export default { siteFaqEntries, siteFaqLang, isSiteFaqId };
