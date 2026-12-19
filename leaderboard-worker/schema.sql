CREATE TABLE IF NOT EXISTS scores (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  game TEXT NOT NULL CHECK (game IN ('ivy-keys', 'ivy-sparkle')),
  nickname TEXT NOT NULL,
  stage INTEGER NOT NULL DEFAULT 1,
  score INTEGER NOT NULL DEFAULT 0,
  run_id TEXT,
  played_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_scores_game_rank
  ON scores (game, stage DESC, score DESC, played_at DESC);

CREATE INDEX IF NOT EXISTS idx_scores_game_recent
  ON scores (game, played_at DESC);

CREATE UNIQUE INDEX IF NOT EXISTS idx_scores_run_id
  ON scores (run_id) WHERE run_id IS NOT NULL;
