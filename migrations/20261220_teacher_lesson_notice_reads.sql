CREATE TABLE IF NOT EXISTS teacher_lesson_notice_reads (
  teacher_account_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,
  lesson_version TEXT NOT NULL,
  PRIMARY KEY (teacher_account_id, lesson_id)
);
