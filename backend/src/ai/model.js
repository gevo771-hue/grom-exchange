/**
 * Which Claude model the assistant uses, and the request settings that model needs.
 *
 * Default: Claude Haiku 5.5 (`claude-haiku-5-5`, $0.10 / $0.50 per million tokens for prompts up to 100K tokens,
 * against $1 / $5 for Haiku 4.5). `GROM_AI_MODEL` still overrides it (and `GROM_AI_DRAFT_MODEL` for weekly drafts).
 *
 * Haiku 5.5 (like every 4.6+ model) thinks by default and takes `output_config.effort`; it rejects assistant prefill
 * and non-default temperature/top_p/top_k, so none of those are ever sent. Older models (Haiku 4.5, Sonnet 4.5…)
 * reject `effort`, so it is added only where the model takes it.
 */
export const DEFAULT_AI_MODEL = 'claude-haiku-5-5';

export function chatModel() {
  return String(process.env.GROM_AI_MODEL || '').trim() || DEFAULT_AI_MODEL;
}

export function supportsEffort(model) {
  return /^claude-(haiku-5|sonnet-5|sonnet-4-6|opus-4-[5-9]|opus-5|fable|mythos)/.test(String(model || ''));
}

const EFFORTS = new Set(['low', 'medium', 'high', 'xhigh', 'max']);

/** Extra request fields for this model. Chat answers use low effort (fast, cheap); drafts use medium. */
export function requestExtras(model, effort) {
  if (!supportsEffort(model)) return {};
  const e = EFFORTS.has(String(effort)) ? String(effort) : 'low';
  return { output_config: { effort: e } };
}

/** The visible text of a Messages API response (thinking blocks are skipped; content is read by type). */
export function responseText(body) {
  return (Array.isArray(body?.content) ? body.content : [])
    .filter((c) => c && c.type === 'text' && typeof c.text === 'string')
    .map((c) => c.text)
    .join('\n')
    .trim();
}
