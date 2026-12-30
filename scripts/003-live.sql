CREATE TABLE IF NOT EXISTS gg_live_manual (
  platform TEXT PRIMARY KEY CHECK (platform IN ('tiktok', 'instagram')),
  live BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
