-- 考点消灯｜艺考生文化课靶向过关规划系统 (mrxu.uk)
-- 四大实战场景增量升级迁移 (2026-12-01)
-- 1. 呼叫老师 & 红灯聚合派单 & 课后变灯验收
-- 2. 零基础降维保护（战略弃考灰灯锁定） & 次日早读15分钟强制反刍
-- 3. 单次学习/消灯效果战报
-- 4. 线上自主提分会员体系与激活码

-- ==================== 扩展既有表字段 ====================
ALTER TABLE student_profiles ADD COLUMN member_level TEXT NOT NULL DEFAULT 'guest';
ALTER TABLE student_profiles ADD COLUMN expire_at TEXT NOT NULL DEFAULT '';
ALTER TABLE student_profiles ADD COLUMN target_score_tier INTEGER NOT NULL DEFAULT 400;
ALTER TABLE student_profiles ADD COLUMN last_rumination_date TEXT NOT NULL DEFAULT '';

ALTER TABLE art_node_light_table ADD COLUMN need_teacher INTEGER NOT NULL DEFAULT 0;
ALTER TABLE art_node_light_table ADD COLUMN teacher_help_tags_json TEXT NOT NULL DEFAULT '[]';
ALTER TABLE art_node_light_table ADD COLUMN need_teacher_at TEXT NOT NULL DEFAULT '';
ALTER TABLE art_node_light_table ADD COLUMN locked_gray INTEGER NOT NULL DEFAULT 0;
ALTER TABLE art_node_light_table ADD COLUMN red_since_at TEXT NOT NULL DEFAULT '';
ALTER TABLE art_node_light_table ADD COLUMN review_queue_status TEXT NOT NULL DEFAULT 'none';

-- ==================== 新增 6 张核心业务表 ====================

-- 1. 学生端“呼叫老师讲解”疑难红灯请求表
CREATE TABLE IF NOT EXISTS teacher_help_requests (
  request_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  profile_id TEXT NOT NULL DEFAULT '',
  student_name TEXT NOT NULL DEFAULT '学员',
  study_mode TEXT NOT NULL DEFAULT 'full_time',
  subject_key TEXT NOT NULL,
  node_id TEXT NOT NULL,
  node_title TEXT NOT NULL DEFAULT '',
  chapter_title TEXT NOT NULL DEFAULT '',
  wrong_q_ids_json TEXT NOT NULL DEFAULT '[]',
  reason_tags_json TEXT NOT NULL DEFAULT '[]',
  note_text TEXT NOT NULL DEFAULT '',
  need_teacher INTEGER NOT NULL DEFAULT 1,
  status TEXT NOT NULL DEFAULT 'pending', -- pending | dispatched | passed | second_review
  dispatch_id TEXT NOT NULL DEFAULT '',
  last_accuracy REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, node_id)
);

CREATE INDEX IF NOT EXISTS idx_help_req_subject_need
  ON teacher_help_requests(subject_key, need_teacher, status, updated_at DESC);

CREATE INDEX IF NOT EXISTS idx_help_req_student
  ON teacher_help_requests(student_id, need_teacher, updated_at DESC);

-- 2. 老师面授攻坚派单讲义表
CREATE TABLE IF NOT EXISTS teacher_dispatch_handouts (
  dispatch_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL,
  subject_label TEXT NOT NULL DEFAULT '',
  title TEXT NOT NULL,
  teacher_name TEXT NOT NULL DEFAULT '授课老师',
  node_ids_json TEXT NOT NULL DEFAULT '[]',
  student_ids_json TEXT NOT NULL DEFAULT '[]',
  handout_payload_json TEXT NOT NULL DEFAULT '{}',
  docx_file_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'dispatched', -- dispatched | partial_accepted | completed
  effective_delivery_count INTEGER NOT NULL DEFAULT 0,
  second_review_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_dispatch_subject_created
  ON teacher_dispatch_handouts(subject_key, created_at DESC);

-- 3. 课后“变灯验收”提交记录表
CREATE TABLE IF NOT EXISTS teacher_dispatch_acceptances (
  acceptance_id TEXT PRIMARY KEY,
  dispatch_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL DEFAULT '学员',
  subject_key TEXT NOT NULL,
  results_json TEXT NOT NULL DEFAULT '[]',
  overall_accuracy REAL NOT NULL DEFAULT 0,
  delivery_status TEXT NOT NULL DEFAULT 'second_review', -- effective_delivery | second_review
  mode TEXT NOT NULL DEFAULT 'handwriting', -- handwriting | print
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_acceptance_dispatch_stu
  ON teacher_dispatch_acceptances(dispatch_id, student_id, submitted_at DESC);

-- 4. 次日早读15分钟强制反刍解锁日志表
CREATE TABLE IF NOT EXISTS rumination_daily_logs (
  rumination_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  rumination_date TEXT NOT NULL,
  wrong_q_total INTEGER NOT NULL DEFAULT 0,
  wrong_q_passed INTEGER NOT NULL DEFAULT 0,
  recit_total INTEGER NOT NULL DEFAULT 0,
  recit_passed INTEGER NOT NULL DEFAULT 0,
  unlocked INTEGER NOT NULL DEFAULT 0,
  payload_json TEXT NOT NULL DEFAULT '{}',
  unlocked_at TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, rumination_date)
);

CREATE INDEX IF NOT EXISTS idx_rumination_stu_date
  ON rumination_daily_logs(student_id, rumination_date DESC);

-- 5. 线上自主提分会员激活码表
CREATE TABLE IF NOT EXISTS member_activation_codes (
  code TEXT PRIMARY KEY,
  plan_level TEXT NOT NULL DEFAULT 'member', -- member | camp_member
  duration_days INTEGER NOT NULL DEFAULT 90,
  batch_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unused', -- unused | redeemed | revoked
  redeemed_by_student_id TEXT NOT NULL DEFAULT '',
  redeemed_by_alias TEXT NOT NULL DEFAULT '',
  redeemed_at TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_member_codes_status
  ON member_activation_codes(status, created_at DESC);

-- 6. 单次学习/消灯效果战报持久化表
CREATE TABLE IF NOT EXISTS battle_reports (
  report_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_alias TEXT NOT NULL DEFAULT '学员',
  subject_key TEXT NOT NULL DEFAULT 'all',
  subject_label TEXT NOT NULL DEFAULT '全科',
  report_payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_battle_reports_stu
  ON battle_reports(student_id, created_at DESC);
