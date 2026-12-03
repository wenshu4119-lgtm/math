CREATE TABLE IF NOT EXISTS users_qbank_upgrade (
  student_id TEXT PRIMARY KEY,
  user_scene TEXT NOT NULL DEFAULT 'online_member'
    CHECK (user_scene IN ('full_time','weekend_burst','online_member','qbank_practice')),
  subject_keys_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
INSERT INTO users_qbank_upgrade (student_id,user_scene,subject_keys_json,updated_at)
  SELECT student_id,user_scene,subject_keys_json,updated_at FROM users WHERE 1
  ON CONFLICT(student_id) DO UPDATE SET
    user_scene=excluded.user_scene,subject_keys_json=excluded.subject_keys_json,updated_at=excluded.updated_at;
DROP TABLE users;
ALTER TABLE users_qbank_upgrade RENAME TO users;

CREATE TABLE IF NOT EXISTS user_qbank_submissions (
  user_id TEXT NOT NULL,
  submission_id TEXT NOT NULL,
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('online','offline_fill')),
  payload_hash TEXT NOT NULL,
  commit_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id,submission_id)
);

CREATE TABLE IF NOT EXISTS user_question_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('online','offline_fill')),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  submission_id TEXT NOT NULL,
  grading_method TEXT NOT NULL DEFAULT 'objective',
  UNIQUE (user_id,submission_id,question_id)
);
CREATE INDEX IF NOT EXISTS qbank_logs_user_time ON user_question_logs(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS qbank_logs_user_question_time ON user_question_logs(user_id,question_id,created_at DESC);
CREATE INDEX IF NOT EXISTS qbank_logs_user_node_time ON user_question_logs(user_id,node_id,created_at DESC);

CREATE TABLE IF NOT EXISTS user_qbank_node_progress (
  user_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  wrong INTEGER NOT NULL,
  mastery_accuracy REAL NOT NULL DEFAULT 0,
  light TEXT NOT NULL CHECK (light IN ('red','yellow','green')),
  first_green_at TEXT,
  last_green_at TEXT,
  last_attempt_at TEXT NOT NULL,
  PRIMARY KEY (user_id,node_id)
);

CREATE TABLE IF NOT EXISTS user_qbank_papers (
  paper_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  question_ids_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS qbank_papers_owner ON user_qbank_papers(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS idx_qbank_variant_parent ON question_bank(variant_of_id,stage,subject_key,is_variant);
