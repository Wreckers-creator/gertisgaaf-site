CREATE TABLE IF NOT EXISTS gg_lobby (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'picked', 'done')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  picked_at TIMESTAMPTZ
);

CREATE UNIQUE INDEX IF NOT EXISTS gg_lobby_one_per_viewer ON gg_lobby (ip_hash) WHERE status IN ('waiting', 'picked');
CREATE INDEX IF NOT EXISTS gg_lobby_status ON gg_lobby (status, picked_at DESC);

CREATE TABLE IF NOT EXISTS gg_lobby_state (
  id INT PRIMARY KEY CHECK (id = 1),
  open BOOLEAN NOT NULL DEFAULT false
);

INSERT INTO gg_lobby_state (id, open) VALUES (1, false) ON CONFLICT (id) DO NOTHING;
