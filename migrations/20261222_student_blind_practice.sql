CREATE TABLE IF NOT EXISTS student_blind_mastery (
  student_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('junior','senior')),
  subject_key TEXT NOT NULL,
  source_question_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  question_ids_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(question_ids_json)),
  state TEXT NOT NULL CHECK (state IN ('review','yellow','green')),
  reviewed_at TEXT,
  passed_at TEXT,
  authority_updated_at TEXT NOT NULL DEFAULT '',
  authority_light TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (student_id,node_id)
);

CREATE TABLE IF NOT EXISTS student_blind_attempts (
  student_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  challenge_id TEXT NOT NULL,
  question_ids_json TEXT NOT NULL CHECK (json_valid(question_ids_json)),
  correct_count INTEGER NOT NULL,
  submitted_at TEXT NOT NULL,
  PRIMARY KEY (student_id,challenge_id)
);
CREATE INDEX IF NOT EXISTS student_blind_attempts_node
  ON student_blind_attempts(student_id,node_id);
