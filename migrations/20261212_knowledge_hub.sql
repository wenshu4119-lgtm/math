CREATE TABLE IF NOT EXISTS knowledge_card_state (
  owner_id TEXT NOT NULL,
  kb_id TEXT NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  mastered INTEGER NOT NULL DEFAULT 0 CHECK (mastered IN (0, 1)),
  review INTEGER NOT NULL DEFAULT 0 CHECK (review IN (0, 1)),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 3000),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (owner_id, kb_id)
);
