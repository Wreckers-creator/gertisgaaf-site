CREATE TABLE IF NOT EXISTS gg_challenges (
  id SERIAL PRIMARY KEY,
  viewer_name TEXT NOT NULL,
  text TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'challenge' CHECK (kind IN ('challenge', 'opdracht')),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'done')),
  votes INTEGER NOT NULL DEFAULT 0,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  done_at TIMESTAMPTZ
);
CREATE INDEX IF NOT EXISTS gg_challenges_status_idx ON gg_challenges (status, votes DESC);
CREATE INDEX IF NOT EXISTS gg_challenges_ip_idx ON gg_challenges (ip_hash, created_at);

CREATE TABLE IF NOT EXISTS gg_votes (
  challenge_id INTEGER NOT NULL REFERENCES gg_challenges(id) ON DELETE CASCADE,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (challenge_id, voter_hash)
);

CREATE TABLE IF NOT EXISTS gg_cards (
  id SERIAL PRIMARY KEY,
  title TEXT NOT NULL,
  reward_text TEXT,
  reward_by TEXT,
  active BOOLEAN NOT NULL DEFAULT true,
  bingo_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gg_cells (
  card_id INTEGER NOT NULL REFERENCES gg_cards(id) ON DELETE CASCADE,
  position SMALLINT NOT NULL CHECK (position BETWEEN 0 AND 24),
  text TEXT NOT NULL,
  by_name TEXT,
  challenge_id INTEGER REFERENCES gg_challenges(id) ON DELETE SET NULL,
  done BOOLEAN NOT NULL DEFAULT false,
  done_at TIMESTAMPTZ,
  PRIMARY KEY (card_id, position)
);

CREATE TABLE IF NOT EXISTS gg_admin (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS gg_sessions (
  token_hash TEXT PRIMARY KEY,
  expires_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS gg_login_attempts (
  id SERIAL PRIMARY KEY,
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS gg_login_attempts_ip_idx ON gg_login_attempts (ip_hash, created_at);
