-- 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
-- 艺考生全脱产封闭集训「三步双清 · 靶向消灯」与全闭环扩展字段 (2026-11-25)

ALTER TABLE art_student_profiles ADD COLUMN offline_lesson_total INTEGER NOT NULL DEFAULT 0;
ALTER TABLE art_student_profiles ADD COLUMN offline_lesson_hours_each REAL NOT NULL DEFAULT 2.0;
ALTER TABLE art_student_profiles ADD COLUMN net_study_hours_per_day REAL NOT NULL DEFAULT 10.5;
ALTER TABLE art_student_profiles ADD COLUMN monday_rest_enabled INTEGER NOT NULL DEFAULT 1;
ALTER TABLE art_student_profiles ADD COLUMN workload_budget_json TEXT NOT NULL DEFAULT '{}';

ALTER TABLE art_daily_tasks ADD COLUMN offline_lessons_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE art_daily_tasks ADD COLUMN daily_schedule_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE art_daily_tasks ADD COLUMN saturation_pct REAL NOT NULL DEFAULT 92.0;
ALTER TABLE art_daily_tasks ADD COLUMN teacher_prep_status TEXT NOT NULL DEFAULT 'none';
ALTER TABLE art_daily_tasks ADD COLUMN lectured_at TEXT;
ALTER TABLE art_daily_tasks ADD COLUMN reclear_question_ids_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE art_daily_tasks ADD COLUMN reclear_wrong_q_ids_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE art_daily_tasks ADD COLUMN reclear_passed INTEGER NOT NULL DEFAULT 0;
ALTER TABLE art_daily_tasks ADD COLUMN reclear_passed_at TEXT;
