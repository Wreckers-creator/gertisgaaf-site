CREATE TABLE IF NOT EXISTS gg_game_runs (
  token_hash TEXT PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  finished_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS gg_game_runs_ip_idx ON gg_game_runs (ip_hash, started_at);

CREATE TABLE IF NOT EXISTS gg_game_scores (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  score INTEGER NOT NULL CHECK (score >= 0),
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gg_game_scores_score_idx ON gg_game_scores (score DESC, created_at);
