CREATE TABLE IF NOT EXISTS user_lesson_plans (
  lesson_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  group_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  lesson_number INTEGER NOT NULL,
  lesson_date TEXT NOT NULL,
  minutes INTEGER NOT NULL DEFAULT 120 CHECK (minutes = 120),
  lesson_json TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','cancelled')),
  completed_at TEXT,
  completed_by TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_score_lessons_owner_plan ON user_lesson_plans(user_id,plan_id,lesson_date,lesson_number);
