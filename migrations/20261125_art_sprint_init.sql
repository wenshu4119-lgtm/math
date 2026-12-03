-- 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
-- 艺考生文化课百日冲刺智能闭环系统 · D1 增量迁移 (2026-11-25)

-- 1. 艺考生冲刺档案表（支持四档摸底起点 / 全脱产与非全脱产 / 动态目标调节）
CREATE TABLE IF NOT EXISTS art_student_profiles (
  profile_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL DEFAULT '',
  display_name TEXT NOT NULL,
  is_demo INTEGER NOT NULL DEFAULT 0,
  province TEXT NOT NULL DEFAULT '全国通用',
  subject_combo TEXT NOT NULL DEFAULT '政史地',
  baseline_total_score REAL NOT NULL DEFAULT 320,
  baseline_tier TEXT NOT NULL DEFAULT '300',
  subject_baselines_json TEXT NOT NULL DEFAULT '{}',
  target_total_score REAL NOT NULL DEFAULT 400,
  current_target_score REAL NOT NULL DEFAULT 400,
  projected_score_low REAL NOT NULL DEFAULT 320,
  projected_score_high REAL NOT NULL DEFAULT 350,
  study_mode TEXT NOT NULL DEFAULT 'full_time',
  start_date TEXT NOT NULL,
  end_date TEXT NOT NULL,
  total_planned_days INTEGER NOT NULL DEFAULT 100,
  extended_days INTEGER NOT NULL DEFAULT 0,
  selected_subjects_json TEXT NOT NULL DEFAULT '["cn","math","en","politics","hist","geo"]',
  days_per_week INTEGER NOT NULL DEFAULT 6,
  difficulty_mix_json TEXT NOT NULL DEFAULT '{}',
  progress_pct REAL NOT NULL DEFAULT 0.0,
  phase_mode TEXT NOT NULL DEFAULT 'curriculum_sprint',
  skipped_nodes_json TEXT NOT NULL DEFAULT '[]',
  plan_summary_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_profiles_student
  ON art_student_profiles(student_id, is_demo, created_at DESC);

-- 2. 艺考生每日双清任务表（打印刷题单 + 错题极简录入 + 红灯双选决策记录）
CREATE TABLE IF NOT EXISTS art_daily_tasks (
  task_id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  day_index INTEGER NOT NULL,
  task_date TEXT NOT NULL,
  task_kind TEXT NOT NULL DEFAULT 'study',
  subject_keys_json TEXT NOT NULL DEFAULT '[]',
  planned_nodes_json TEXT NOT NULL DEFAULT '[]',
  question_ids_json TEXT NOT NULL DEFAULT '[]',
  core_mother_q_ids_json TEXT NOT NULL DEFAULT '[]',
  printed_at TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  total_questions INTEGER NOT NULL DEFAULT 0,
  wrong_q_ids_json TEXT NOT NULL DEFAULT '[]',
  accuracy_rate REAL,
  red_light_triggered INTEGER NOT NULL DEFAULT 0,
  red_light_reason TEXT DEFAULT '',
  red_light_choice TEXT NOT NULL DEFAULT 'none',
  red_light_delta_days INTEGER NOT NULL DEFAULT 0,
  red_light_delta_score REAL NOT NULL DEFAULT 0,
  remedy_pack_json TEXT NOT NULL DEFAULT '{}',
  graded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(profile_id, day_index)
);

CREATE INDEX IF NOT EXISTS idx_art_daily_profile_date
  ON art_daily_tasks(profile_id, task_date);

-- 3. 艺考生统一背诵素材库（语文/英语/政治/历史/地理 五科高频必背卡片）
CREATE TABLE IF NOT EXISTS art_recitation_bank (
  item_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  prompt_text TEXT NOT NULL DEFAULT '',
  content_text TEXT NOT NULL,
  memory_tip TEXT NOT NULL DEFAULT '',
  difficulty_tier TEXT NOT NULL DEFAULT '基础',
  priority_weight INTEGER NOT NULL DEFAULT 50,
  manual_node_id TEXT DEFAULT '',
  source_q_id TEXT DEFAULT '',
  source_type TEXT NOT NULL DEFAULT 'extracted_d1',
  content_hash TEXT NOT NULL UNIQUE,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_recit_subj_cat
  ON art_recitation_bank(subject_key, category, priority_weight DESC);

CREATE INDEX IF NOT EXISTS idx_art_recit_node
  ON art_recitation_bank(manual_node_id);

-- 4. 双轨背诵与次日逐项核验打卡表（常规积累轨 + 错题划词衍生轨 + 红灯顺延滚动）
CREATE TABLE IF NOT EXISTS art_recitation_logs (
  log_id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  item_id TEXT DEFAULT '',
  track_type TEXT NOT NULL DEFAULT 'regular',
  title TEXT NOT NULL,
  content_text TEXT NOT NULL,
  source_q_id TEXT DEFAULT '',
  assigned_date TEXT NOT NULL,
  verify_due_date TEXT NOT NULL,
  verify_status TEXT NOT NULL DEFAULT 'pending',
  is_red_light INTEGER NOT NULL DEFAULT 0,
  rollover_count INTEGER NOT NULL DEFAULT 0,
  parent_log_id TEXT DEFAULT '',
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_recit_log_due
  ON art_recitation_logs(profile_id, verify_due_date, verify_status);

CREATE INDEX IF NOT EXISTS idx_art_recit_log_assigned
  ON art_recitation_logs(profile_id, assigned_date, track_type);

-- 5. 阶段性模考与市面/联考实战成绩诊断表
CREATE TABLE IF NOT EXISTS art_mock_exams (
  mock_id TEXT PRIMARY KEY,
  profile_id TEXT NOT NULL,
  exam_mode TEXT NOT NULL DEFAULT 'stage_internal',
  exam_title TEXT NOT NULL,
  subject_scope TEXT NOT NULL DEFAULT 'all',
  scheduled_date TEXT NOT NULL,
  stage_number INTEGER NOT NULL DEFAULT 1,
  completed_nodes_snapshot_json TEXT NOT NULL DEFAULT '[]',
  questions_json TEXT NOT NULL DEFAULT '[]',
  grading_json TEXT NOT NULL DEFAULT '[]',
  total_score REAL DEFAULT 0,
  max_total_score REAL DEFAULT 750,
  subject_scores_json TEXT NOT NULL DEFAULT '{}',
  diagnostic_report_json TEXT NOT NULL DEFAULT '{}',
  predicted_score_low REAL,
  predicted_score_high REAL,
  status TEXT NOT NULL DEFAULT 'scheduled',
  graded_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_mock_profile
  ON art_mock_exams(profile_id, scheduled_date DESC);
