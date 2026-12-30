CREATE TABLE IF NOT EXISTS gg_polls (
  id SERIAL PRIMARY KEY,
  question TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  closed_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS gg_polls_one_open ON gg_polls ((status)) WHERE status = 'open';

CREATE TABLE IF NOT EXISTS gg_poll_options (
  id SERIAL PRIMARY KEY,
  poll_id INTEGER NOT NULL REFERENCES gg_polls(id) ON DELETE CASCADE,
  position INTEGER NOT NULL,
  label TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS gg_poll_options_poll ON gg_poll_options (poll_id);

CREATE TABLE IF NOT EXISTS gg_poll_votes (
  poll_id INTEGER NOT NULL REFERENCES gg_polls(id) ON DELETE CASCADE,
  option_id INTEGER NOT NULL REFERENCES gg_poll_options(id) ON DELETE CASCADE,
  voter_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (poll_id, voter_hash)
);
