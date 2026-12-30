CREATE TABLE IF NOT EXISTS gg_notify_manual_log (
  id SERIAL PRIMARY KEY,
  sub_id INTEGER,
  broadcast BOOLEAN NOT NULL DEFAULT false,
  sent INTEGER NOT NULL DEFAULT 0,
  failed INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gg_notify_manual_log_created_idx ON gg_notify_manual_log (created_at);
