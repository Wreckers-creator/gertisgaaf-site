ALTER TABLE gg_game_runs ADD COLUMN IF NOT EXISTS bonus BOOLEAN NOT NULL DEFAULT false;

CREATE TABLE IF NOT EXISTS gg_bell_devices (
  token_hash TEXT PRIMARY KEY,
  sub_id INTEGER NOT NULL REFERENCES gg_notify_subs(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS gg_bell_devices_sub_idx ON gg_bell_devices (sub_id);
