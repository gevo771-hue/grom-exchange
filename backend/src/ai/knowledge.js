/**
 * Admin-approved knowledge base for the AI assistant (table ai_knowledge).
 *
 * Only rows with status 'live' reach the model. They are written or approved by an admin, so the
 * prompt may treat them as verified GROM facts; drafts (including future Claude-made drafts) never do.
 * The assistant cannot write here: only /api/admin/ai/knowledge changes rows.
 */

export const KNOWLEDGE_STATUSES = ['draft', 'live', 'archived'];
export const KNOWLEDGE_LIMITS = {
  question: 300,
  answer: 2000,
  keyword: 40,
  keywords: 12,
  promptChars: 9000,
  promptItems: 12,
};

const CACHE_MS = 60 * 1000;
const cache = { at: 0, rows: null, promise: null };

const STOP = new Set([
  'the', 'and', 'for', 'how', 'what', 'can', 'you', 'are', 'with', 'this', 'that', 'does', 'have', 'from',
  'как', 'что', 'это', 'где', 'или', 'для', 'мне', 'мой', 'моя', 'можно', 'есть', 'какой', 'какая', 'почему',
  'чтобы', 'если', 'тут', 'там', 'при', 'про', 'вас', 'вы', 'нет',
]);

/** Lower-case word stems (first 6 letters) — cheap match across ru/en word endings. */
export function wordsOf(text) {
  const out = new Set();
  for (const w of String(text || '').toLowerCase().match(/[\p{L}\p{N}]+/gu) || []) {
    if (w.length < 3 || STOP.has(w)) continue;
    out.add(w.slice(0, 6));
  }
  return out;
}

function cleanText(v, max) {
  return String(v == null ? '' : v).replace(/\u0000/g, '').trim().slice(0, max);
}

/** Validate an admin create/update body. Returns { value } or { error }. */
export function normalizeKnowledgeInput(body, { partial = false } = {}) {
  const src = body && typeof body === 'object' ? body : {};
  const value = {};
  if (!partial || src.question !== undefined) {
    value.question = cleanText(src.question, KNOWLEDGE_LIMITS.question);
    if (!value.question) return { error: 'question_required' };
  }
  if (!partial || src.answer !== undefined) {
    value.answer = cleanText(src.answer, KNOWLEDGE_LIMITS.answer);
    if (!value.answer) return { error: 'answer_required' };
  }
  if (!partial || src.keywords !== undefined) {
    const raw = Array.isArray(src.keywords) ? src.keywords : String(src.keywords || '').split(',');
    value.keywords = [...new Set(raw.map((k) => cleanText(k, KNOWLEDGE_LIMITS.keyword).toLowerCase()).filter(Boolean))]
      .slice(0, KNOWLEDGE_LIMITS.keywords);
  }
  if (!partial || src.status !== undefined) {
    const status = String(src.status || 'draft');
    if (!KNOWLEDGE_STATUSES.includes(status)) return { error: 'invalid_status' };
    value.status = status;
  }
  return { value };
}

/**
 * Pick the live entries most related to the question, within a character budget.
 * Entries with no word in common still fill the budget (newest first) — with a small base every
 * answer can be included, which is what the owner expects from «база знаний».
 */
export function selectKnowledge(entries, question, history = [], {
  maxChars = KNOWLEDGE_LIMITS.promptChars,
  maxItems = KNOWLEDGE_LIMITS.promptItems,
} = {}) {
  const list = Array.isArray(entries) ? entries.filter((e) => e && e.question && e.answer) : [];
  if (!list.length) return [];
  const words = wordsOf([question, ...history.slice(-2)].join(' '));
  const scored = list.map((e, i) => {
    const own = wordsOf(`${e.question} ${(e.keywords || []).join(' ')}`);
    let score = 0;
    for (const w of own) if (words.has(w)) score += 1;
    for (const k of e.keywords || []) {
      if (k && String(question || '').toLowerCase().includes(String(k).toLowerCase())) score += 2;
    }
    return { e, score, i };
  });
  scored.sort((a, b) => (b.score - a.score) || (a.i - b.i));
  const out = [];
  let used = 0;
  for (const { e } of scored) {
    const size = e.question.length + e.answer.length + 20;
    if (used + size > maxChars) continue;
    out.push(e);
    used += size;
    if (out.length >= maxItems) break;
  }
  return out;
}

export function knowledgeForPrompt(selected) {
  if (!selected?.length) return '';
  return selected.map((e) => `Q: ${e.question}\nA: ${e.answer}`).join('\n\n');
}

export function invalidateKnowledgeCache() {
  cache.at = 0;
  cache.rows = null;
  cache.promise = null;
}

/** Live entries, cached for a minute. Failure → [] (the chat must keep working). */
export async function loadLiveKnowledge(query) {
  if (cache.rows && Date.now() - cache.at < CACHE_MS) return cache.rows;
  if (!cache.promise) {
    cache.promise = query(
      `SELECT id, question, answer, keywords FROM ai_knowledge WHERE status='live' ORDER BY updated_at DESC LIMIT 200`
    ).then(({ rows }) => {
      cache.rows = rows.map((r) => ({
        id: r.id,
        question: r.question,
        answer: r.answer,
        keywords: Array.isArray(r.keywords) ? r.keywords : [],
      }));
      cache.at = Date.now();
      return cache.rows;
    }).catch(() => cache.rows || []).finally(() => { cache.promise = null; });
  }
  return cache.promise;
}

export default { selectKnowledge, knowledgeForPrompt, loadLiveKnowledge, normalizeKnowledgeInput };
