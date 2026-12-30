ALTER TABLE gg_game_runs ADD COLUMN IF NOT EXISTS game TEXT NOT NULL DEFAULT 'bobcat';
ALTER TABLE gg_game_scores ADD COLUMN IF NOT EXISTS game TEXT NOT NULL DEFAULT 'bobcat';
CREATE INDEX IF NOT EXISTS gg_game_scores_game_idx ON gg_game_scores (game, score DESC, created_at);
