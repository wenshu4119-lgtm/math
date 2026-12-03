CREATE TABLE IF NOT EXISTS student_file_archives (
  id TEXT PRIMARY KEY NOT NULL,
  student_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  category TEXT NOT NULL CHECK (category IN ('lesson_handout','practice_paper','pitfall_handbook','photo_diagnosis')),
  title TEXT NOT NULL,
  r2_key TEXT NOT NULL UNIQUE,
  file_ext TEXT NOT NULL,
  file_size INTEGER NOT NULL CHECK (file_size > 0),
  created_by_role TEXT NOT NULL CHECK (created_by_role IN ('student','parent','teacher','admin')),
  created_at TEXT NOT NULL,
  source TEXT NOT NULL,
  scopes_json TEXT NOT NULL CHECK (json_valid(scopes_json) AND json_array_length(scopes_json) > 0)
);

CREATE INDEX IF NOT EXISTS student_file_archives_owner_created
  ON student_file_archives(student_id, created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS student_file_archives_owner_category
  ON student_file_archives(student_id, category, created_at DESC, id DESC);
