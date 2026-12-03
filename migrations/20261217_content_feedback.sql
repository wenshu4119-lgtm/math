CREATE TABLE IF NOT EXISTS user_pitfall_notes (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  target_type TEXT NOT NULL CHECK (target_type IN ('card', 'question')),
  target_id TEXT NOT NULL,
  node_id TEXT NOT NULL DEFAULT '',
  subject_key TEXT NOT NULL,
  note_text TEXT NOT NULL CHECK (length(trim(note_text)) BETWEEN 1 AND 2000),
  updated_at TEXT NOT NULL,
  UNIQUE (user_id, target_type, target_id)
);

CREATE INDEX IF NOT EXISTS idx_pitfall_notes_owner_subject
  ON user_pitfall_notes (user_id, subject_key, node_id, updated_at DESC);

CREATE TABLE IF NOT EXISTS content_errata_reports (
  id TEXT PRIMARY KEY NOT NULL,
  reporter_id TEXT NOT NULL,
  reporter_role TEXT NOT NULL CHECK (reporter_role IN ('student', 'teacher', 'parent')),
  target_type TEXT NOT NULL CHECK (target_type IN ('card', 'question')),
  target_id TEXT NOT NULL,
  issue_type TEXT NOT NULL CHECK (issue_type IN ('公式/排版异常', '答案或解析疑问', '图解显示问题', '其他建议')),
  description TEXT NOT NULL DEFAULT '' CHECK (length(description) <= 1200),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'resolved')),
  resolved_by TEXT,
  created_at TEXT NOT NULL,
  CHECK ((status = 'resolved') = (resolved_by IS NOT NULL))
);

CREATE INDEX IF NOT EXISTS idx_content_errata_queue
  ON content_errata_reports (status, created_at DESC, id DESC);
