-- Additive index of released, individually scoped basic-training items. Reused question rows stay intact.
CREATE TABLE IF NOT EXISTS art_foundation_items (
  item_id TEXT PRIMARY KEY,
  track TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  q_id TEXT NOT NULL UNIQUE,
  node_id TEXT NOT NULL DEFAULT '',
  topic TEXT NOT NULL CHECK (length(trim(topic)) >= 2),
  sequence INTEGER NOT NULL,
  authored INTEGER NOT NULL DEFAULT 0 CHECK (authored IN (0, 1)),
  UNIQUE(track, subject_key, sequence),
  CHECK (
    (track = 'senior_foundation' AND stage = 'senior' AND subject_key IN ('cn','math','en','hist','geo','politics')
      AND sequence BETWEEN 1 AND 60 AND length(trim(node_id)) > 0) OR
    (track = 'junior_prerequisite' AND stage = 'junior' AND subject_key IN ('en','geo')
      AND sequence BETWEEN 1 AND 20 AND authored = 1)
  )
);

CREATE INDEX IF NOT EXISTS idx_art_foundation_node ON art_foundation_items(stage, subject_key, node_id);

