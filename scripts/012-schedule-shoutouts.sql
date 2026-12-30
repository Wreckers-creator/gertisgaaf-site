CREATE TABLE IF NOT EXISTS gg_shoutouts (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  ip_hash TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  approved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS gg_shoutouts_status ON gg_shoutouts (status, approved_at DESC, created_at DESC);
CREATE INDEX IF NOT EXISTS gg_shoutouts_ip ON gg_shoutouts (ip_hash, created_at DESC);
