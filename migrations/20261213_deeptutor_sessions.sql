CREATE TABLE IF NOT EXISTS deeptutor_sessions (
  session_id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'student' CHECK (role = 'student'),
  stage TEXT NOT NULL CHECK (stage IN ('senior', 'junior')),
  subject_key TEXT NOT NULL,
  node_id TEXT,
  title TEXT NOT NULL,
  messages_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(messages_json) AND json_type(messages_json) = 'array'),
  followup_count INTEGER NOT NULL DEFAULT 0 CHECK (followup_count >= 0),
  is_stuck_hotspot INTEGER NOT NULL DEFAULT 0 CHECK (is_stuck_hotspot IN (0, 1)),
  revision INTEGER NOT NULL DEFAULT 0 CHECK (revision >= 0),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_deeptutor_sessions_user_updated
  ON deeptutor_sessions (user_id, updated_at DESC, session_id);

CREATE INDEX IF NOT EXISTS idx_deeptutor_sessions_user_hotspot
  ON deeptutor_sessions (user_id, is_stuck_hotspot, updated_at DESC, session_id);
