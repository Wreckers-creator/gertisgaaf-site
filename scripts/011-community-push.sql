CREATE TABLE IF NOT EXISTS gg_settings (
  key TEXT PRIMARY KEY,
  value JSONB NOT NULL,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gg_questions (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  featured_answer_id INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS gg_questions_one_open ON gg_questions ((status)) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS gg_question_answers (
  id SERIAL PRIMARY KEY,
  question_id INTEGER NOT NULL REFERENCES gg_questions(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (question_id, voter_hash)
);

CREATE INDEX IF NOT EXISTS gg_question_answers_question ON gg_question_answers (question_id, created_at DESC);
