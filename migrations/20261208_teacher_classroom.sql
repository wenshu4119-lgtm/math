CREATE TABLE IF NOT EXISTS teacher_classroom_assessments (
  assessment_id TEXT PRIMARY KEY,
  teacher_account_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  stage TEXT NOT NULL CHECK (stage IN ('junior', 'senior')),
  subject_key TEXT NOT NULL,
  client_submission_id TEXT NOT NULL,
  outcomes_json TEXT NOT NULL CHECK (json_valid(outcomes_json)),
  recorded_at TEXT NOT NULL,
  UNIQUE (teacher_account_id, client_submission_id)
);

CREATE INDEX IF NOT EXISTS idx_teacher_classroom_student
  ON teacher_classroom_assessments(student_id, stage, recorded_at DESC);
CREATE INDEX IF NOT EXISTS idx_teacher_classroom_lesson
  ON teacher_classroom_assessments(lesson_id, student_id, recorded_at DESC);
