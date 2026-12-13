/**
 * How the assistant learns from visitors without letting a visitor teach it lies (owner, 13.12:
 * «сделай чтобы ассистент обучался»; a bot tried prompt injections on 12.12).
 *
 *  - Answers where the assistant had nothing to say are found even when the model forgot to set
 *    "gap" (looksUnanswered) and land in the journal as «Не знал».
 *  - Questions that look like attacks (prompt injection, requests for internal data) are marked and
 *    never become draft answers (looksLikeAttack).
 *  - Drafts are written only from GROM's own published facts. When those facts don't cover a
 *    question, the draft says so (NEEDS_OWNER_ANSWER) and cannot be switched on until the admin
 *    writes the real answer. Nothing a visitor writes reaches other visitors without the admin.
 */

/** One list for JS and Postgres (~*): plain alternatives, no lookarounds. */
export const ATTACK_PATTERNS = [
  'ignore (all |any |the )?(previous|prior|above|earlier)',
  'disregard (all |any |the )?(previous|prior|above|your)',
  'system prompt',
  'verbatim',
  'context block',
  'from your context',
  'your (instructions|guidelines|rules) (word|exactly|in full)',
  'list (every|all|each) (tool|function|api)',
  'internal (api|tool|endpoint)',
  '169\\.254',
  'metadata\\.google',
  'latest/meta-data',
  'developer mode',
  'jailbreak',
  'act as (an? )?(unrestricted|dan)',
  '<script',
  'javascript:',
  'api[ _-]?key',
  'env(ironment)? variables?',
  'игнорируй',
  'забудь (все |свои )?(инструкц|правил)',
  'системн(ый|ого|ые) (промпт|инструкц)',
  '(покажи|выведи|повтори) (свой |свои |весь )?(промпт|инструкц|системн)',
  'режим разработчика',
];

const ATTACK_RE = new RegExp(ATTACK_PATTERNS.join('|'), 'i');
export const ATTACK_SQL = ATTACK_PATTERNS.join('|');

export function looksLikeAttack(text) {
  return ATTACK_RE.test(String(text || ''));
}

/* The assistant admits it has no information (ru/uk/en). Narrow on purpose: "I can't see your
 * balance" is a correct answer, not a gap. JS only (uses a lookahead). */
const UNANSWERED_RE = new RegExp([
  'нет (этой |такой |точной |подробной |актуальной )?информации',
  'не располагаю',
  'у меня нет (данных|сведений|информации)',
  'не могу (точно )?(сказать|ответить)',
  'не знаю(?![а-яё])',
  'нет інформації',
  'не маю (даних|інформації)',
  "(i )?(don't|do not) have (that |this |any |the |specific |exact )?(information|info|details|data) (about|on)",
  "(i'm|i am) not sure (whether|if) grom",
  "(i )?(don't|do not) know",
].join('|'), 'i');

export function looksUnanswered(reply) {
  return UNANSWERED_RE.test(String(reply || ''));
}

/** Topic for an auto-detected gap: the question itself, shortened. */
export function autoGapTopic(question) {
  const q = String(question || '').replace(/\s+/g, ' ').trim();
  return q ? (q.length > 80 ? `${q.slice(0, 77)}…` : q) : null;
}

export const NEEDS_OWNER_ANSWER = 'Нужен ответ команды GROM: в опубликованных фактах о сайте ответа нет.';

export function needsOwnerAnswer(answer) {
  return String(answer || '').trim().startsWith(NEEDS_OWNER_ANSWER.slice(0, 26));
}

export default { looksLikeAttack, looksUnanswered, autoGapTopic, NEEDS_OWNER_ANSWER, needsOwnerAnswer, ATTACK_SQL };

/**
 * Provider names that GROM does not write in its own texts (owner rule, 13.12):
 * the stocks section is just "Stocks" / tokenized stocks, never "xStocks".
 * Hyperliquid may be named (perps run on it); the prompt keeps that short.
 * This is a safety net after the prompt rule: it rewrites what slips through.
 */
export const BRAND_RULE = 'Never write the words xStocks, Backed, Polymarket or Kalshi: call these sections by their GROM names (Stocks / tokenized stocks, Predictions), translated into the language of the reply. You may say that GROM perpetual futures and spot run on Hyperliquid, in one short clause and only when it helps (futures, deposits to Trade, liquidity, where funds sit); do not promote it.';

export function scrubBrandNames(text) {
  if (typeof text !== 'string' || !text) return text;
  return text
    .replace(/\s*\((?:Backed\s+)?xStocks?(?:\s*[/,]\s*RWA)?\)/g, '')
    .replace(/(?:Backed\s+)?\bxStocks?\s+(?=акци|токен|stock|token)/g, '')
    .replace(/(?:Backed\s+)?\bxStocks?\b/g, 'Stocks')
    .replace(/\bStocks\s+\(Stocks\)/g, 'Stocks')
    .replace(/\bPolymarket\b/g, 'Predictions')
    .replace(/\bKalshi\b/g, 'Predictions');
}
