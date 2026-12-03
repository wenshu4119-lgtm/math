CREATE TABLE IF NOT EXISTS users (
  student_id TEXT PRIMARY KEY,
  user_scene TEXT NOT NULL DEFAULT 'online_member'
    CHECK (user_scene IN ('full_time', 'weekend_burst', 'online_member')),
  subject_keys_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS guest_learning_profiles (
  student_id TEXT PRIMARY KEY,
  access_hash TEXT NOT NULL UNIQUE,
  phone TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  target_score INTEGER NOT NULL,
  result_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS scene_handout_trials (
  student_id TEXT PRIMARY KEY,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO users (student_id, user_scene)
SELECT p.student_id,
  CASE
    WHEN p.member_level = 'camp_member' OR EXISTS (
      SELECT 1 FROM art_student_profiles AS a
      WHERE a.student_id = p.student_id AND a.is_demo = 0 AND a.study_mode = 'full_time'
    ) THEN 'full_time'
    ELSE 'online_member'
  END
FROM student_profiles AS p
WHERE p.student_id <> '';
