/**
 * Journal of assistant conversations (table ai_chat_log) — what visitors ask, what the assistant
 * answered, and the 👍/👎 they gave. Guests included. Feeds the admin tab «Ассистент».
 *
 * Privacy: no user id or wallet is stored. Before saving, text is passed through redactForLog
 * (wallet addresses, tx hashes, Solana keys, e-mails, long digit runs and 12+ word phrases that
 * look like a seed are masked). Rows older than RETENTION_DAYS are deleted.
 * Logging never breaks a chat reply: every function here swallows its own errors.
 */
import crypto from 'crypto';

export const RETENTION_DAYS = 90;
const PURGE_EVERY_MS = 60 * 60 * 1000;
let lastPurge = 0;

const LIMITS = { question: 2000, answer: 4000 };

/** Mask anything that identifies a wallet, a person or a secret. */
export function redactForLog(text) {
  let s = String(text == null ? '' : text);
  s = s.replace(/\b0x[a-fA-F0-9]{64}\b/g, '[хэш]');
  s = s.replace(/\b0x[a-fA-F0-9]{40}\b/g, '[адрес]');
  s = s.replace(/\b0x[a-fA-F0-9]{16,}\b/g, '[hex]');
  s = s.replace(/\b(?:bc1|tb1)[a-z0-9]{20,}\b/gi, '[адрес]');
  s = s.replace(/\bT[1-9A-HJ-NP-Za-km-z]{33}\b/g, '[адрес]');
  s = s.replace(/\b[1-9A-HJ-NP-Za-km-z]{32,88}\b/g, '[адрес]');
  s = s.replace(/[\w.+-]+@[\w-]+\.[\w.-]+/g, '[email]');
  s = s.replace(/\b(?:\d[ -]?){12,}\d\b/g, '[число]');
  // 12+ lowercase words in a row with nothing else — looks like a recovery phrase.
  s = s.replace(/\b(?:[a-z]{3,8}\s+){11,23}[a-z]{3,8}\b/g, '[фраза скрыта]');
  return s;
}

/** The part of a responseId that is safe to store (drops the user id). */
export function responseKey(responseId) {
  const m = /^(?:guest|[0-9a-f-]{36}):([0-9a-f-]{36})$/i.exec(String(responseId || ''));
  return m ? m[1].toLowerCase() : null;
}

/** «No info» marker from the model: payload.gap is a short topic the assistant had no facts for. */
export function gapTopic(raw) {
  if (raw == null || raw === false) return null;
  const s = String(raw).trim().slice(0, 120);
  return s && !/^(null|none|false)$/i.test(s) ? s : null;
}

async function purgeOld(query) {
  if (Date.now() - lastPurge < PURGE_EVERY_MS) return;
  lastPurge = Date.now();
  try {
    await query(`DELETE FROM ai_chat_log WHERE created_at < NOW() - ($1 || ' days')::interval`, [String(RETENTION_DAYS)]);
  } catch (_) {}
}

export async function logChatTurn(query, {
  responseId, isGuest, lang, page, question, answer, actionType, outcome = 'answered', gap,
  knowledgeIds, model, promptVersion, latencyMs, usage,
}) {
  const key = responseKey(responseId);
  if (!key) return false;
  try {
    await query(
      `INSERT INTO ai_chat_log (id, response_key, is_guest, lang, page, question, answer, action_type, outcome,
         gap_topic, knowledge_ids, model, prompt_version, latency_ms, input_tokens, output_tokens)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11::jsonb,$12,$13,$14,$15,$16)
       ON CONFLICT (response_key) DO NOTHING`,
      [
        crypto.randomUUID(),
        key,
        !!isGuest,
        lang ? String(lang).slice(0, 8) : null,
        page ? String(page).slice(0, 60) : null,
        redactForLog(question).slice(0, LIMITS.question),
        answer != null ? redactForLog(answer).slice(0, LIMITS.answer) : null,
        actionType ? String(actionType).slice(0, 40) : null,
        ['answered', 'no_info', 'error'].includes(outcome) ? outcome : 'answered',
        gap ? redactForLog(gap).slice(0, 120) : null,
        JSON.stringify(Array.isArray(knowledgeIds) ? knowledgeIds.slice(0, 20) : []),
        model ? String(model).slice(0, 80) : null,
        promptVersion ? String(promptVersion).slice(0, 64) : null,
        Number.isFinite(Number(latencyMs)) ? Math.floor(Number(latencyMs)) : null,
        Number.isFinite(Number(usage?.input_tokens)) ? Math.floor(Number(usage.input_tokens)) : null,
        Number.isFinite(Number(usage?.output_tokens)) ? Math.floor(Number(usage.output_tokens)) : null,
      ]
    );
    purgeOld(query);
    return true;
  } catch (_) {
    return false;
  }
}

/**
 * Save 👍/👎 on a logged answer. Guests may rate only guest answers; signed-in users only their own
 * (the caller checks the user-id prefix of responseId before calling).
 */
export async function rateChatTurn(query, { responseId, isGuest, rating, reason }) {
  const key = responseKey(responseId);
  if (!key || (rating !== 1 && rating !== -1)) return false;
  try {
    const { rowCount } = await query(
      `UPDATE ai_chat_log SET rating=$1, rating_reason=$2, rated_at=NOW()
        WHERE response_key=$3 AND is_guest=$4`,
      [rating, reason ? String(reason).slice(0, 40) : null, key, !!isGuest]
    );
    return rowCount > 0;
  } catch (_) {
    return false;
  }
}

export default { logChatTurn, rateChatTurn, redactForLog, responseKey, gapTopic, RETENTION_DAYS };
