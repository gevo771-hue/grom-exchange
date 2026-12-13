/**
 * Admin tab «Ассистент» — /api/admin/ai/* (mounted inside the admin router, so JWT role=admin is
 * already checked). Reads the conversation journal and edits the knowledge base.
 *
 *   GET    /ai/summary?days=7          totals, most asked questions, topics with no information
 *   GET    /ai/log?filter=&days=&limit=&offset=   journal rows (filter: all | down | no_info | error | suspicious)
 *   GET    /ai/knowledge?status=       knowledge base entries
 *   POST   /ai/knowledge               new entry { question, answer, keywords, status }
 *   PUT    /ai/knowledge/:id           change an entry (status 'live' = approved, reaches the assistant)
 *   DELETE /ai/knowledge/:id           remove an entry
 *   GET    /ai/drafts                  last runs of the weekly drafts
 *   POST   /ai/drafts/run              prepare drafts now (runs in the background)
 *
 * Every knowledge change is written to the admin audit log.
 */
import crypto from 'crypto';
import { normalizeKnowledgeInput, invalidateKnowledgeCache, KNOWLEDGE_STATUSES } from './knowledge.js';
import { RETENTION_DAYS } from './chat-log.js';
import { runDraftJob as defaultRunDraftJob, DRAFT_EVERY_DAYS } from './drafts.js';
import { ATTACK_SQL, needsOwnerAnswer } from './learning.js';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const LOG_FILTERS = {
  all: 'TRUE',
  down: 'rating = -1',
  no_info: "outcome = 'no_info'",
  error: "outcome = 'error'",
  /* Prompt injections and requests for internal data (12.12 a bot tried several). */
  suspicious: `question ~* '${ATTACK_SQL.replace(/'/g, "''")}'`,
};

export function clampDays(raw) {
  const n = Math.floor(Number(raw));
  if (!Number.isFinite(n) || n < 1) return 7;
  return Math.min(n, RETENTION_DAYS);
}

function int(v) {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

function knowledgeRow(r) {
  return {
    id: r.id,
    question: r.question,
    answer: r.answer,
    keywords: Array.isArray(r.keywords) ? r.keywords : [],
    status: r.status,
    source: r.source,
    note: r.note || null,
    askedCount: r.asked_count == null ? null : Number(r.asked_count),
    approvedAt: r.approved_at,
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export function registerAiAdminRoutes(r, { query, logAdminAudit, clientIp, runDraftJob = defaultRunDraftJob }) {
  const audit = (req, action, targetId, metadata) => logAdminAudit({
    actorId: req.user.sub,
    action,
    targetId,
    targetType: 'ai_knowledge',
    ip: clientIp(req),
    metadata,
  }).catch(() => {});

  r.get('/ai/summary', async (req, res, next) => {
    try {
      const days = clampDays(req.query.days);
      const since = `NOW() - ($1 || ' days')::interval`;
      const [tot, top, gaps, kb] = await Promise.all([
        query(
          `SELECT COUNT(*)::int AS questions,
                  COUNT(*) FILTER (WHERE is_guest)::int AS guests,
                  COUNT(*) FILTER (WHERE outcome = 'answered')::int AS answered,
                  COUNT(*) FILTER (WHERE outcome = 'no_info')::int AS no_info,
                  COUNT(*) FILTER (WHERE outcome = 'error')::int AS errors,
                  COUNT(*) FILTER (WHERE rating = 1)::int AS up,
                  COUNT(*) FILTER (WHERE rating = -1)::int AS down,
                  COUNT(*) FILTER (WHERE jsonb_array_length(knowledge_ids) > 0)::int AS with_knowledge,
                  COUNT(*) FILTER (WHERE ${LOG_FILTERS.suspicious})::int AS suspicious
             FROM ai_chat_log WHERE created_at >= ${since}`,
          [String(days)]
        ),
        query(
          `SELECT MIN(question) AS question, COUNT(*)::int AS count,
                  COUNT(*) FILTER (WHERE rating = -1)::int AS down,
                  COUNT(*) FILTER (WHERE outcome = 'no_info')::int AS no_info,
                  MAX(created_at) AS last_at
             FROM ai_chat_log
            WHERE created_at >= ${since} AND outcome <> 'error'
            GROUP BY lower(regexp_replace(btrim(question), '[[:space:][:punct:]]+', ' ', 'g'))
            ORDER BY count DESC, last_at DESC
            LIMIT 15`,
          [String(days)]
        ),
        query(
          `SELECT MIN(gap_topic) AS topic, COUNT(*)::int AS count, MAX(created_at) AS last_at
             FROM ai_chat_log
            WHERE created_at >= ${since} AND gap_topic IS NOT NULL
            GROUP BY lower(btrim(gap_topic))
            ORDER BY count DESC, last_at DESC
            LIMIT 15`,
          [String(days)]
        ),
        query(`SELECT status, COUNT(*)::int AS count FROM ai_knowledge GROUP BY status`),
      ]);
      const t = tot.rows[0] || {};
      const kbCounts = Object.fromEntries(KNOWLEDGE_STATUSES.map((s) => [s, 0]));
      for (const row of kb.rows) kbCounts[row.status] = int(row.count);
      res.json({
        days,
        retentionDays: RETENTION_DAYS,
        totals: {
          questions: int(t.questions),
          guests: int(t.guests),
          answered: int(t.answered),
          noInfo: int(t.no_info),
          errors: int(t.errors),
          up: int(t.up),
          down: int(t.down),
          withKnowledge: int(t.with_knowledge),
          suspicious: int(t.suspicious),
        },
        topQuestions: top.rows.map((x) => ({
          question: x.question, count: int(x.count), down: int(x.down), noInfo: int(x.no_info), lastAt: x.last_at,
        })),
        gaps: gaps.rows.map((x) => ({ topic: x.topic, count: int(x.count), lastAt: x.last_at })),
        knowledge: kbCounts,
      });
    } catch (err) { next(err); }
  });

  r.get('/ai/log', async (req, res, next) => {
    try {
      const days = clampDays(req.query.days);
      const filter = LOG_FILTERS[String(req.query.filter || 'all')] ? String(req.query.filter || 'all') : 'all';
      const limit = Math.min(Math.max(Math.floor(int(req.query.limit)) || 30, 1), 100);
      const offset = Math.max(Math.floor(int(req.query.offset)), 0);
      const { rows } = await query(
        `SELECT id, created_at, is_guest, lang, page, question, answer, action_type, outcome, gap_topic,
                rating, rating_reason, latency_ms, model, jsonb_array_length(knowledge_ids) AS knowledge_used
           FROM ai_chat_log
          WHERE created_at >= NOW() - ($1 || ' days')::interval AND ${LOG_FILTERS[filter]}
          ORDER BY created_at DESC
          LIMIT $2 OFFSET $3`,
        [String(days), limit + 1, offset]
      );
      res.json({
        filter,
        days,
        hasMore: rows.length > limit,
        rows: rows.slice(0, limit).map((x) => ({
          id: x.id,
          at: x.created_at,
          guest: !!x.is_guest,
          lang: x.lang,
          page: x.page,
          question: x.question,
          answer: x.answer,
          action: x.action_type,
          outcome: x.outcome,
          gap: x.gap_topic,
          rating: x.rating,
          reason: x.rating_reason,
          latencyMs: x.latency_ms,
          model: x.model,
          knowledgeUsed: int(x.knowledge_used),
        })),
      });
    } catch (err) { next(err); }
  });

  r.get('/ai/knowledge', async (req, res, next) => {
    try {
      const status = String(req.query.status || '');
      const where = KNOWLEDGE_STATUSES.includes(status) ? 'WHERE status = $1' : '';
      const { rows } = await query(
        `SELECT * FROM ai_knowledge ${where}
          ORDER BY CASE status WHEN 'draft' THEN 0 WHEN 'live' THEN 1 ELSE 2 END, updated_at DESC
          LIMIT 500`,
        where ? [status] : []
      );
      res.json({ rows: rows.map(knowledgeRow) });
    } catch (err) { next(err); }
  });

  r.post('/ai/knowledge', async (req, res, next) => {
    try {
      const { value, error } = normalizeKnowledgeInput(req.body);
      if (error) return res.status(400).json({ error });
      if (value.status === 'live' && needsOwnerAnswer(value.answer)) return res.status(400).json({ error: 'answer_needs_owner' });
      const id = crypto.randomUUID();
      const live = value.status === 'live';
      const { rows } = await query(
        `INSERT INTO ai_knowledge (id, question, answer, keywords, status, source, created_by, updated_by,
           approved_by, approved_at)
         VALUES ($1,$2,$3,$4::jsonb,$5,'admin',$6,$6,$7,$8)
         RETURNING *`,
        [id, value.question, value.answer, JSON.stringify(value.keywords), value.status, req.user.sub,
          live ? req.user.sub : null, live ? new Date() : null]
      );
      invalidateKnowledgeCache();
      await audit(req, 'ai_knowledge_create', id, { status: value.status });
      res.json({ row: knowledgeRow(rows[0]) });
    } catch (err) { next(err); }
  });

  r.put('/ai/knowledge/:id', async (req, res, next) => {
    try {
      if (!UUID_RE.test(req.params.id)) return res.status(400).json({ error: 'invalid_id' });
      const { value, error } = normalizeKnowledgeInput(req.body, { partial: true });
      if (error) return res.status(400).json({ error });
      const { rows: before } = await query(`SELECT status, answer FROM ai_knowledge WHERE id=$1`, [req.params.id]);
      if (!before[0]) return res.status(404).json({ error: 'not_found' });
      /* A draft that only says «нужен ответ команды» cannot reach visitors until the admin writes the answer. */
      const nextStatus = value.status !== undefined ? value.status : before[0].status;
      const nextAnswer = value.answer !== undefined ? value.answer : before[0].answer;
      if (nextStatus === 'live' && needsOwnerAnswer(nextAnswer)) return res.status(400).json({ error: 'answer_needs_owner' });
      const sets = [];
      const args = [req.params.id];
      const add = (col, v, cast = '') => { args.push(v); sets.push(`${col}=$${args.length}${cast}`); };
      if (value.question !== undefined) add('question', value.question);
      if (value.answer !== undefined) add('answer', value.answer);
      if (value.keywords !== undefined) add('keywords', JSON.stringify(value.keywords), '::jsonb');
      if (value.status !== undefined) {
        add('status', value.status);
        if (value.status === 'live' && before[0].status !== 'live') {
          add('approved_by', req.user.sub);
          sets.push('approved_at=NOW()');
        }
      }
      if (!sets.length) return res.status(400).json({ error: 'nothing_to_change' });
      add('updated_by', req.user.sub);
      const { rows } = await query(
        `UPDATE ai_knowledge SET ${sets.join(', ')}, updated_at=NOW() WHERE id=$1 RETURNING *`,
        args
      );
      invalidateKnowledgeCache();
      await audit(req, 'ai_knowledge_update', req.params.id, {
        from: before[0].status,
        to: rows[0].status,
        fields: Object.keys(value),
      });
      res.json({ row: knowledgeRow(rows[0]) });
    } catch (err) { next(err); }
  });

  r.get('/ai/drafts', async (req, res, next) => {
    try {
      const { rows } = await query(
        `SELECT id, trigger, status, questions, drafts, model, error, started_at, finished_at
           FROM ai_draft_runs ORDER BY started_at DESC LIMIT 10`
      );
      const lastDone = rows.find((x) => x.status === 'done');
      res.json({
        everyDays: DRAFT_EVERY_DAYS,
        enabled: process.env.GROM_AI_DRAFTS !== '0' && !!process.env.ANTHROPIC_API_KEY,
        nextAutoAt: lastDone ? new Date(new Date(lastDone.started_at).getTime() + DRAFT_EVERY_DAYS * 86400000) : null,
        runs: rows.map((x) => ({
          id: x.id,
          trigger: x.trigger,
          status: x.status,
          questions: int(x.questions),
          drafts: int(x.drafts),
          model: x.model,
          error: x.error,
          startedAt: x.started_at,
          finishedAt: x.finished_at,
        })),
      });
    } catch (err) { next(err); }
  });

  r.post('/ai/drafts/run', async (req, res, next) => {
    try {
      if (!process.env.ANTHROPIC_API_KEY) return res.status(503).json({ error: 'ai_unavailable' });
      const { rows } = await query(
        `SELECT status, started_at FROM ai_draft_runs ORDER BY started_at DESC LIMIT 1`
      );
      const lastAt = rows[0] ? new Date(rows[0].started_at).getTime() : 0;
      if (rows[0]?.status === 'running' || Date.now() - lastAt < 10 * 60000) {
        return res.status(429).json({ error: 'too_soon' });
      }
      await logAdminAudit({
        actorId: req.user.sub, action: 'ai_drafts_run', targetId: null, targetType: 'ai_knowledge',
        ip: clientIp(req), metadata: {},
      }).catch(() => {});
      runDraftJob({ query, trigger: 'admin', actorId: req.user.sub })
        .then(() => invalidateKnowledgeCache())
        .catch(() => {});
      res.status(202).json({ started: true });
    } catch (err) { next(err); }
  });

  r.delete('/ai/knowledge/:id', async (req, res, next) => {
    try {
      if (!UUID_RE.test(req.params.id)) return res.status(400).json({ error: 'invalid_id' });
      const { rowCount } = await query(`DELETE FROM ai_knowledge WHERE id=$1`, [req.params.id]);
      if (!rowCount) return res.status(404).json({ error: 'not_found' });
      invalidateKnowledgeCache();
      await audit(req, 'ai_knowledge_delete', req.params.id, {});
      res.json({ ok: true });
    } catch (err) { next(err); }
  });
}

export default registerAiAdminRoutes;
