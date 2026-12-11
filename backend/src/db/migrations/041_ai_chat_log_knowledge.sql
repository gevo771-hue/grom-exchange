-- AI assistant learns from real questions (owner, 11.12 «сделать что бы он сам усовершенствовался»).
--   ai_chat_log:  every question to the assistant and its answer, guests included, so the admin can see
--                 what visitors ask, which answers got 👎 and where the assistant had no information.
--                 No user id or wallet: addresses, hashes, e-mails and long numbers are masked before
--                 the text is stored. Rows older than 90 days are deleted by the backend.
--   ai_knowledge: answers written or approved by the admin. Only status 'live' reaches the assistant;
--                 'draft' waits for approval (step 2 adds drafts prepared by Claude), 'archived' is off.
BEGIN;

CREATE TABLE IF NOT EXISTS ai_chat_log (
  id             UUID PRIMARY KEY,
  response_key   TEXT NOT NULL UNIQUE,
  is_guest       BOOLEAN NOT NULL DEFAULT TRUE,
  lang           TEXT,
  page           TEXT,
  question       TEXT NOT NULL,
  answer         TEXT,
  action_type    TEXT,
  outcome        TEXT NOT NULL DEFAULT 'answered'
                 CHECK (outcome IN ('answered', 'no_info', 'error')),
  gap_topic      TEXT,
  knowledge_ids  JSONB NOT NULL DEFAULT '[]'::jsonb,
  model          TEXT,
  prompt_version TEXT,
  latency_ms     INTEGER,
  input_tokens   INTEGER,
  output_tokens  INTEGER,
  rating         SMALLINT CHECK (rating IN (-1, 1)),
  rating_reason  TEXT,
  rated_at       TIMESTAMPTZ,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_chat_log_created ON ai_chat_log (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_chat_log_bad
  ON ai_chat_log (created_at DESC) WHERE rating = -1 OR outcome <> 'answered';

CREATE TABLE IF NOT EXISTS ai_knowledge (
  id           UUID PRIMARY KEY,
  question     TEXT NOT NULL,
  answer       TEXT NOT NULL,
  keywords     JSONB NOT NULL DEFAULT '[]'::jsonb,
  status       TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'live', 'archived')),
  source       TEXT NOT NULL DEFAULT 'admin' CHECK (source IN ('admin', 'ai_draft')),
  created_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  updated_by   UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_by  UUID REFERENCES users(id) ON DELETE SET NULL,
  approved_at  TIMESTAMPTZ,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_ai_knowledge_status ON ai_knowledge (status, updated_at DESC);

COMMIT;
