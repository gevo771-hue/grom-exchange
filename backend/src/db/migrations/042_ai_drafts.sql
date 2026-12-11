-- Weekly drafts for the assistant's knowledge base (owner 11.12, step 2 of «он сам усовершенствовался»).
-- Once a week Claude reads the questions the assistant could not answer or that got 👎 and writes
-- draft answers. Drafts stay status 'draft' until the admin switches them on in «Ассистент».
BEGIN;

ALTER TABLE ai_knowledge ADD COLUMN IF NOT EXISTS note TEXT;
ALTER TABLE ai_knowledge ADD COLUMN IF NOT EXISTS asked_count INTEGER;

CREATE TABLE IF NOT EXISTS ai_draft_runs (
  id             UUID PRIMARY KEY,
  trigger        TEXT NOT NULL CHECK (trigger IN ('auto', 'admin')),
  started_by     UUID REFERENCES users(id) ON DELETE SET NULL,
  status         TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running', 'done', 'error')),
  questions      INTEGER NOT NULL DEFAULT 0,
  drafts         INTEGER NOT NULL DEFAULT 0,
  model          TEXT,
  input_tokens   INTEGER,
  output_tokens  INTEGER,
  error          TEXT,
  started_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  finished_at    TIMESTAMPTZ
);

-- One run at a time across all backend instances.
CREATE UNIQUE INDEX IF NOT EXISTS uq_ai_draft_runs_running ON ai_draft_runs (status) WHERE status = 'running';
CREATE INDEX IF NOT EXISTS idx_ai_draft_runs_started ON ai_draft_runs (started_at DESC);

COMMIT;
