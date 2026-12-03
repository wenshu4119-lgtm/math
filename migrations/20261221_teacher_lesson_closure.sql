CREATE TABLE IF NOT EXISTS teacher_lesson_closures (
  closure_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL UNIQUE,
  teacher_account_id TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('junior', 'senior')),
  subject_key TEXT NOT NULL,
  comment TEXT NOT NULL,
  outcomes_json TEXT NOT NULL CHECK (json_valid(outcomes_json)),
  recorded_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_teacher_closure_student
  ON teacher_lesson_closures(student_id, stage, recorded_at DESC);

CREATE TABLE IF NOT EXISTS teacher_lesson_practice_queue (
  student_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('junior', 'senior')),
  due_date TEXT NOT NULL,
  closure_id TEXT NOT NULL,
  completed_at TEXT,
  PRIMARY KEY(student_id, node_id, due_date)
);

CREATE INDEX IF NOT EXISTS idx_teacher_practice_due
  ON teacher_lesson_practice_queue(student_id, stage, due_date) WHERE completed_at IS NULL;

CREATE TABLE IF NOT EXISTS student_advisor_contacts (
  student_id TEXT PRIMARY KEY,
  attribution_tag TEXT NOT NULL,
  consultation_url TEXT NOT NULL
);
