CREATE TABLE IF NOT EXISTS gg_chaos (
  id SERIAL PRIMARY KEY,
  option_id TEXT NOT NULL,
  name TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'skipped')),
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  handled_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS gg_chaos_status ON gg_chaos (status, created_at);
CREATE INDEX IF NOT EXISTS gg_chaos_ip ON gg_chaos (ip_hash, created_at DESC);
