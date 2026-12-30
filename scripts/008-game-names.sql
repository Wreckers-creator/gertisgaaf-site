ALTER TABLE gg_notify_subs ADD COLUMN IF NOT EXISTS game_name TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS gg_notify_subs_game_name_idx ON gg_notify_subs (lower(game_name)) WHERE game_name IS NOT NULL;

ALTER TABLE gg_game_runs ADD COLUMN IF NOT EXISTS sub_id INTEGER;

ALTER TABLE gg_game_scores ADD COLUMN IF NOT EXISTS sub_id INTEGER REFERENCES gg_notify_subs(id) ON DELETE CASCADE;
CREATE INDEX IF NOT EXISTS gg_game_scores_sub_idx ON gg_game_scores (sub_id);
