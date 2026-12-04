-- 考点消灯 / 学习规划管理平台 (mrxu.uk)
-- Cloudflare D1 / SQLite 三期统一数据库架构设计
-- 设计原则：仅存储学习规划、过关指标与结构化题库，严禁将学生真实姓名/学校上传 AI 模型

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  student_id TEXT PRIMARY KEY,
  user_scene TEXT NOT NULL DEFAULT 'online_member'
    CHECK (user_scene IN (
      'junior_burst','senior_burst','senior_full','art_full','zhongkao_full','online_member','qbank_practice'
    )),
  subject_keys_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  id TEXT,
  username TEXT COLLATE NOCASE,
  phone TEXT,
  password_hash TEXT,
  role TEXT CHECK (role IN ('admin','teacher','student','parent')),
  membership_status TEXT NOT NULL DEFAULT 'free' CHECK (membership_status IN ('free','active','archived')),
  membership_expires_at TEXT,
  display_name TEXT,
  grade_band TEXT CHECK (grade_band IN ('junior','senior','art')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','disabled')),
  created_by TEXT,
  created_at TEXT,
  bind_code TEXT CHECK (bind_code GLOB '[A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9]'),
  teaching_subjects_json TEXT NOT NULL DEFAULT '[]' CHECK (json_valid(teaching_subjects_json) AND json_type(teaching_subjects_json)='array')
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

CREATE TABLE IF NOT EXISTS user_qbank_submissions (
  user_id TEXT NOT NULL,
  submission_id TEXT NOT NULL,
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('online','offline_fill')),
  payload_hash TEXT NOT NULL,
  commit_token TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  PRIMARY KEY (user_id,submission_id)
);

CREATE TABLE IF NOT EXISTS user_question_logs (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  practice_mode TEXT NOT NULL CHECK (practice_mode IN ('online','offline_fill')),
  is_correct INTEGER NOT NULL CHECK (is_correct IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  submission_id TEXT NOT NULL,
  grading_method TEXT NOT NULL DEFAULT 'objective',
  UNIQUE (user_id,submission_id,question_id)
);
CREATE INDEX IF NOT EXISTS qbank_logs_user_time ON user_question_logs(user_id,created_at DESC);
CREATE INDEX IF NOT EXISTS qbank_logs_user_question_time ON user_question_logs(user_id,question_id,created_at DESC);
CREATE INDEX IF NOT EXISTS qbank_logs_user_node_time ON user_question_logs(user_id,node_id,created_at DESC);

CREATE TABLE IF NOT EXISTS user_qbank_node_progress (
  user_id TEXT NOT NULL,
  node_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  attempts INTEGER NOT NULL,
  correct INTEGER NOT NULL,
  wrong INTEGER NOT NULL,
  mastery_accuracy REAL NOT NULL DEFAULT 0,
  light TEXT NOT NULL CHECK (light IN ('red','yellow','green')),
  first_green_at TEXT,
  last_green_at TEXT,
  last_attempt_at TEXT NOT NULL,
  PRIMARY KEY (user_id,node_id)
);

CREATE TABLE IF NOT EXISTS user_qbank_papers (
  paper_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  subject TEXT NOT NULL,
  question_ids_json TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS qbank_papers_owner ON user_qbank_papers(user_id,created_at DESC);

CREATE TABLE IF NOT EXISTS user_subject_plans (
  plan_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  stage TEXT NOT NULL,
  revision INTEGER NOT NULL DEFAULT 1,
  write_token TEXT NOT NULL DEFAULT '',
  start_score REAL NOT NULL,
  target_score REAL NOT NULL,
  exam_date TEXT NOT NULL,
  daily_minutes INTEGER NOT NULL,
  required_node_ids TEXT NOT NULL DEFAULT '[]',
  target_question_count INTEGER NOT NULL DEFAULT 0,
  lag_status TEXT NOT NULL DEFAULT 'normal' CHECK (lag_status IN ('normal','warning')),
  plan_json TEXT NOT NULL DEFAULT '{}',
  started_at TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  UNIQUE (user_id,subject)
);
CREATE INDEX IF NOT EXISTS dynamic_plan_owner_stage ON user_subject_plans(user_id,stage,updated_at);

CREATE TABLE IF NOT EXISTS user_daily_tasks (
  user_id TEXT NOT NULL,
  subject TEXT NOT NULL,
  plan_id TEXT NOT NULL,
  plan_date TEXT NOT NULL,
  node_ids TEXT NOT NULL DEFAULT '[]',
  planned_questions INTEGER NOT NULL DEFAULT 0,
  completed_questions INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending','done','overdue')),
  task_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id,subject,plan_date)
);
CREATE INDEX IF NOT EXISTS dynamic_tasks_plan_date ON user_daily_tasks(plan_id,plan_date);

CREATE TABLE IF NOT EXISTS user_plan_activity_logs (
  user_id TEXT NOT NULL,
  task_id TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, task_id, activity_id)
);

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

CREATE TABLE IF NOT EXISTS family_report_acknowledgements (
  user_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('weekly','replan')),
  snapshot_id TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  display_name TEXT NOT NULL,
  recorded_by TEXT NOT NULL CHECK (recorded_by = 'student_account'),
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (user_id, stage, kind, snapshot_id)
);

CREATE TABLE IF NOT EXISTS family_phase_mock_results (
  user_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  checkpoint_id TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  result_json TEXT NOT NULL,
  recorded_at TEXT NOT NULL,
  PRIMARY KEY (user_id, stage, checkpoint_id, subject_key)
);

CREATE TABLE IF NOT EXISTS parent_report_signatures (
  parent_account_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  stage TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('weekly','replan','lag','phase')),
  snapshot_id TEXT NOT NULL,
  summary_json TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('read','catchup','lower')),
  display_name TEXT NOT NULL,
  signed_at TEXT NOT NULL,
  PRIMARY KEY (parent_account_id,student_id,stage,kind,snapshot_id),
  CHECK ((kind='lag' AND decision IN ('catchup','lower')) OR (kind<>'lag' AND decision='read'))
);
CREATE INDEX IF NOT EXISTS idx_parent_report_signatures_student
  ON parent_report_signatures(student_id,stage,signed_at DESC);

CREATE TABLE IF NOT EXISTS user_download_files (
  file_id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  profile_name TEXT NOT NULL DEFAULT '',
  file_type TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL DEFAULT 0,
  r2_key TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  membership_band TEXT,
  membership_subject TEXT
);

-- 1. 系统全局配置表（红黄绿灯阈值、积分计费规则、版权防伪配置）
CREATE TABLE IF NOT EXISTS sys_config_thresholds (
  config_key TEXT PRIMARY KEY,
  red_error_rate REAL NOT NULL DEFAULT 0.40,
  yellow_error_rate REAL NOT NULL DEFAULT 0.15,
  red_consecutive_wrong INTEGER NOT NULL DEFAULT 2,
  watermark_text TEXT NOT NULL DEFAULT '考点消灯｜自主提分规划与学习效果检测系统 · 原创教研',
  points_rules_json TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT OR IGNORE INTO sys_config_thresholds (config_key, points_rules_json)
VALUES (
  'default',
  '{"self_study":{"kb_doc":2,"question_pack":5,"plan_review":3},"qa_tutoring":{"base_package":30,"single_question":8,"grade_factor":{"junior":1.0,"senior":1.2}},"referral":{"register_bonus":20,"consume_rebate_rate":0.10},"withdrawal":{"min_points":200,"yuan_per_point":0.5}}'
);

-- 2. 学员建档与学习模式档案（支持毕业冲刺类 + 非毕业班同步成长类 + 四种服务模式）
CREATE TABLE IF NOT EXISTS student_profiles (
  student_id TEXT PRIMARY KEY,
  display_alias TEXT NOT NULL,                  -- 前台脱敏代号（如：学员-WH2026-01），不送入AI
  access_role TEXT NOT NULL DEFAULT 'student',  -- student | parent | admin
  stage TEXT NOT NULL,                          -- junior | senior
  grade_label TEXT NOT NULL,                    -- 初一..初三 / 高一..高三
  enrollment_category TEXT NOT NULL,            -- graduation_sprint | sync_growth
  sprint_sub_type TEXT,                         -- zhongkao | gaokao_culture | gaokao_art
  growth_sub_type TEXT,                         -- advance | sync_boost | gap_diagnostic
  province TEXT NOT NULL,
  city TEXT,
  subject_track TEXT,                           -- 物理类 | 历史类 | 理科 | 文科 | 全科
  art_formula_preset TEXT,                      -- 50_50 | 60_40 | 40_60 | province_default | custom
  art_culture_weight REAL,
  art_major_weight REAL,
  art_major_score REAL,
  art_major_max REAL DEFAULT 300,
  target_school_name TEXT,
  target_cutoff_score REAL,                     -- 目标校近三年平均线（可手动修正）
  local_max_score REAL,                         -- 当地考试总满分（可手动修正）
  baseline_score REAL,
  required_culture_target REAL,                 -- 艺考自动倒推文化课最低目标分 / 冲刺目标分
  advance_span_weeks INTEGER DEFAULT 0,
  target_difficulty TEXT DEFAULT '中等',         -- 基础 | 中等 | 压轴 / 标准考试难度
  target_mastery_level TEXT DEFAULT '良好',      -- 合格 | 良好 | 优秀
  study_rhythm TEXT NOT NULL DEFAULT 'part_time', -- full_time(全脱产) | part_time(非脱产)
  custom_cycle_days INTEGER NOT NULL DEFAULT 7,
  available_hours_per_day REAL NOT NULL DEFAULT 2.5,
  service_mode TEXT NOT NULL DEFAULT 'self_study', -- self_study | qa_tutoring | periodic_eval | enrolled_course
  eval_frequency TEXT DEFAULT 'biweekly',       -- weekly | biweekly | monthly
  course_enabled INTEGER NOT NULL DEFAULT 0,    -- 报课模式开通标志（1=除答疑外全部畅享）
  points_balance INTEGER NOT NULL DEFAULT 100,
  invite_code TEXT UNIQUE,
  invited_by_code TEXT,
  cleared_red_count INTEGER NOT NULL DEFAULT 0,
  tasks_json TEXT NOT NULL DEFAULT '[]',
  admin_commentary TEXT DEFAULT '',
  workspace_state_json TEXT NOT NULL DEFAULT '{}',
  member_level TEXT NOT NULL DEFAULT 'guest',
  expire_at TEXT NOT NULL DEFAULT '',
  target_score_tier INTEGER NOT NULL DEFAULT 400,
  last_rumination_date TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 3. 地区考试总分与目标校近三年录取线数据库（全国通用兜底 + 年度批量刷新）
CREATE TABLE IF NOT EXISTS region_cutoffs (
  cutoff_id TEXT PRIMARY KEY,
  exam_type TEXT NOT NULL,                      -- zhongkao | gaokao_culture | gaokao_art
  province TEXT NOT NULL,
  city TEXT NOT NULL DEFAULT '',
  subject_track TEXT NOT NULL DEFAULT '全科',
  school_name TEXT NOT NULL,
  school_tier TEXT NOT NULL DEFAULT '重点线',    -- 985 | 211 | 一本 | 重点高中 | 艺术院校 | 自定义
  local_max_score REAL NOT NULL,
  cutoff_year_1 REAL,
  cutoff_year_2 REAL,
  cutoff_year_3 REAL,
  avg_cutoff_score REAL NOT NULL,
  art_formula_json TEXT,                        -- 省份艺考综合分折算规则
  source_type TEXT NOT NULL DEFAULT 'builtin',  -- builtin | ai_estimated | manual
  needs_manual_verify INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_region_cutoffs_lookup
  ON region_cutoffs(exam_type, province, city, subject_track);

-- 4. 考点过关手册目录树（来自 初中（内页）.pdf 与 高中内页)(1).pdf 完整解析）
CREATE TABLE IF NOT EXISTS manual_nodes (
  node_id TEXT PRIMARY KEY,
  stage TEXT NOT NULL,                          -- junior | senior
  subject_key TEXT NOT NULL,                    -- cn | math | en | phys | chem | politics | bio | hist | geo
  subject_label TEXT NOT NULL,
  parent_id TEXT,
  node_level INTEGER NOT NULL,                  -- 1:大类/章/专题 | 2:节/模块/题型组 | 3:最小过关知识点/题型
  sort_order INTEGER NOT NULL DEFAULT 0,
  code TEXT,
  title TEXT NOT NULL,
  difficulty_tag TEXT DEFAULT '基础',            -- 基础 | 培优 | 扩展 | 中等 | 压轴
  default_planned_count INTEGER NOT NULL DEFAULT 5
);

CREATE INDEX IF NOT EXISTS idx_manual_nodes_subject
  ON manual_nodes(stage, subject_key, node_level, sort_order);

CREATE TABLE IF NOT EXISTS junior_math_textbook_refs (
  node_id TEXT PRIMARY KEY,
  edition TEXT NOT NULL,
  volume_key TEXT NOT NULL,
  chapter_number INTEGER NOT NULL,
  section_number TEXT NOT NULL,
  print_page INTEGER NOT NULL CHECK (print_page > 0),
  source_url TEXT NOT NULL,
  bridge_label TEXT NOT NULL,
  senior_bridge_ids_json TEXT NOT NULL,
  foundation_bridge INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_junior_math_textbook_print
  ON junior_math_textbook_refs(volume_key, chapter_number, print_page);

-- 5. 学员考点过关进度表（严格保留 5 项核心统计字段 + 自动红黄绿灯状态）
CREATE TABLE IF NOT EXISTS student_manual_progress (
  progress_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  planned_count INTEGER NOT NULL DEFAULT 5,     -- 计划做题数
  completed_count INTEGER NOT NULL DEFAULT 0,   -- 已完成题数
  wrong_count INTEGER NOT NULL DEFAULT 0,       -- 不会/错误数
  explained_count INTEGER NOT NULL DEFAULT 0,   -- 讲解数
  is_passed INTEGER NOT NULL DEFAULT 0,         -- 是否过关 (0/1)
  consecutive_wrong INTEGER NOT NULL DEFAULT 0, -- 连续错误题数（>=2 触发红灯）
  error_rate REAL NOT NULL DEFAULT 0.0,         -- 错误率 = wrong_count / completed_count
  light_status TEXT NOT NULL DEFAULT 'unstarted', -- unstarted | red | yellow | green
  need_teacher INTEGER NOT NULL DEFAULT 0,
  teacher_note TEXT,
  last_diagnosed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, node_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_light
  ON student_manual_progress(student_id, light_status);

-- 6. DeepTutor 闭环【专属消灯任务包】表
CREATE TABLE IF NOT EXISTS light_clear_packs (
  pack_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  trigger_light TEXT NOT NULL DEFAULT 'red',
  diagnosis_reason TEXT NOT NULL,               -- 薄弱知识原因分析
  advice_text TEXT NOT NULL,                    -- 靶向解决建议
  knowledge_doc_ids_json TEXT NOT NULL DEFAULT '[]',
  practice_question_ids_json TEXT NOT NULL DEFAULT '[]',
  pack_payload_json TEXT NOT NULL,              -- 完整讲义+同题型练习包结构
  pack_status TEXT NOT NULL DEFAULT 'pending',  -- pending | practicing | completed
  post_retest_total INTEGER NOT NULL DEFAULT 0,
  post_retest_wrong INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  completed_at TEXT
);

-- 7. 拍卷测漏记录表（仅存题干结构与人工勾选结果，绝不存学生答案/AI批改结果）
CREATE TABLE IF NOT EXISTS paper_upload_records (
  record_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  exam_title TEXT NOT NULL,
  ai_items_json TEXT NOT NULL,                  -- 仅含题号/科目/题型/难度/分值/建议手册标签
  needs_review INTEGER NOT NULL DEFAULT 1,      -- 强制 1（需人工复核）
  manual_marks_json TEXT NOT NULL DEFAULT '[]', -- 老师人工勾选的对错记录
  synced_to_manual INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 8. 家长录入学校阶段考试成绩与成长轨迹表
CREATE TABLE IF NOT EXISTS school_exam_scores (
  score_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  exam_type TEXT NOT NULL,                      -- 月考 | 期中 | 期末 | 摸底 | 模拟考
  exam_name TEXT NOT NULL,
  exam_date TEXT NOT NULL,
  subject_key TEXT NOT NULL DEFAULT 'total',
  score_obtained REAL NOT NULL,
  max_score REAL NOT NULL,
  target_score REAL,
  rank_note TEXT DEFAULT '',
  entered_by_role TEXT NOT NULL DEFAULT 'parent',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 9. 精装级定制规划计划书档案表（支持管理员人工润色二次生成）
CREATE TABLE IF NOT EXISTS planning_reports (
  report_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  report_title TEXT NOT NULL DEFAULT '考点消灯 · 升学规划与过关诊断报告',
  radar_metrics_json TEXT NOT NULL,
  battle_summary_json TEXT NOT NULL,
  auto_commentary TEXT NOT NULL,
  admin_polished_commentary TEXT,
  seal_label TEXT NOT NULL DEFAULT '考点消灯系统专用章',
  signature_teacher TEXT NOT NULL DEFAULT '规划导师',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 10. 二期/三期：知识库表（基础必掌握类 / 总结归纳类）
CREATE TABLE IF NOT EXISTS knowledge_base_docs (
  doc_id TEXT PRIMARY KEY,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  manual_node_id TEXT,
  kb_category TEXT NOT NULL,                    -- 基础必掌握类 | 总结归纳类
  title TEXT NOT NULL,
  content_markdown TEXT NOT NULL,
  source_file_name TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS knowledge_base (
  kb_id TEXT PRIMARY KEY,
  subject_key TEXT NOT NULL CHECK (subject_key IN ('cn','math','en','phys','chem','politics','bio','hist','geo')),
  node_id TEXT NOT NULL,
  category TEXT NOT NULL CHECK (length(trim(category)) > 0),
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  plain_definition TEXT NOT NULL CHECK (length(trim(plain_definition)) BETWEEN 1 AND 150),
  textbook_ref TEXT NOT NULL CHECK (length(trim(textbook_ref)) > 0),
  formula_or_template TEXT NOT NULL CHECK (length(trim(formula_or_template)) > 0),
  trap_comparison TEXT NOT NULL CHECK (json_valid(trap_comparison)),
  svg_diagram TEXT NOT NULL DEFAULT '',
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_base_subject_node
  ON knowledge_base(subject_key, node_id, kb_id);

CREATE INDEX IF NOT EXISTS idx_knowledge_base_subject_category
  ON knowledge_base(subject_key, category, kb_id);

CREATE TABLE IF NOT EXISTS knowledge_card_supplements (
  kb_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  textbook_ref TEXT NOT NULL DEFAULT '' CHECK (length(textbook_ref) <= 500),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  mother_q_id TEXT,
  mother_fingerprint TEXT NOT NULL DEFAULT '' CHECK (mother_fingerprint = '' OR
    (length(mother_fingerprint) = 64 AND mother_fingerprint NOT GLOB '*[^a-f0-9]*')),
  mother_source_ref TEXT NOT NULL DEFAULT '' CHECK (length(mother_source_ref) <= 500),
  mother_source_url TEXT NOT NULL DEFAULT '' CHECK (mother_source_url = '' OR mother_source_url LIKE 'https://%'),
  svg_diagram TEXT NOT NULL DEFAULT '' CHECK (length(svg_diagram) <= 40000),
  study_guide_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(study_guide_json) AND json_type(study_guide_json) = 'object'),
  review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft', 'approved', 'rejected')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (review_status <> 'approved' OR (
    length(trim(COALESCE(reviewed_by, ''))) > 0 AND datetime(reviewed_at) IS NOT NULL
    AND length(trim(textbook_ref)) > 0 AND length(trim(svg_diagram)) > 0
    AND (
      (mother_q_id IS NULL AND mother_fingerprint = '' AND mother_source_ref = '' AND mother_source_url = ''
        AND COALESCE(json_extract(study_guide_json, '$.example.origin'), '') = 'authored')
      OR (length(trim(COALESCE(mother_q_id, ''))) > 0 AND length(mother_fingerprint) = 64
        AND length(trim(source_url)) > 0 AND length(trim(mother_source_ref)) > 0 AND length(trim(mother_source_url)) > 0)
    )
  ))
);

CREATE INDEX IF NOT EXISTS idx_knowledge_supplement_status
  ON knowledge_card_supplements(review_status, kb_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_books (
  book_id TEXT PRIMARY KEY NOT NULL,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  edition TEXT NOT NULL CHECK (length(trim(edition)) > 0),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  sort_order INTEGER NOT NULL DEFAULT 0,
  CHECK (
    (stage = 'junior' AND subject_key IN ('cn','math','en','phys','chem'))
    OR (stage = 'senior' AND subject_key IN ('cn','math','en','phys','chem','bio','hist','geo','politics'))
  )
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_books_scope ON knowledge_textbook_books(stage, subject_key, sort_order, book_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_chapters (
  chapter_id TEXT PRIMARY KEY NOT NULL,
  book_id TEXT NOT NULL REFERENCES knowledge_textbook_books(book_id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_chapters_book ON knowledge_textbook_chapters(book_id, sort_order, chapter_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_sections (
  section_id TEXT PRIMARY KEY NOT NULL,
  chapter_id TEXT NOT NULL REFERENCES knowledge_textbook_chapters(chapter_id) ON DELETE CASCADE,
  title TEXT NOT NULL CHECK (length(trim(title)) > 0),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_textbook_sections_chapter ON knowledge_textbook_sections(chapter_id, sort_order, section_id);

CREATE TABLE IF NOT EXISTS knowledge_card_placements (
  kb_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_sections(section_id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE INDEX IF NOT EXISTS idx_knowledge_card_placements_section ON knowledge_card_placements(section_id, sort_order, kb_id);

CREATE TABLE IF NOT EXISTS knowledge_card_practice_links (
  kb_id TEXT NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  q_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (kb_id, q_id)
);

CREATE INDEX IF NOT EXISTS idx_knowledge_card_practice_order ON knowledge_card_practice_links(kb_id, sort_order, q_id);

CREATE TABLE IF NOT EXISTS knowledge_textbook_lesson_guides (
  section_id TEXT PRIMARY KEY NOT NULL REFERENCES knowledge_textbook_sections(section_id) ON DELETE CASCADE,
  textbook_ref TEXT NOT NULL DEFAULT '' CHECK (length(textbook_ref) <= 500),
  source_url TEXT NOT NULL DEFAULT '' CHECK (source_url = '' OR source_url LIKE 'https://%'),
  lesson_json TEXT NOT NULL DEFAULT '{}' CHECK (json_valid(lesson_json) AND json_type(lesson_json) = 'object'),
  review_status TEXT NOT NULL DEFAULT 'draft' CHECK (review_status IN ('draft','approved','rejected')),
  reviewed_by TEXT,
  reviewed_at TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK (length(section_id) BETWEEN 1 AND 128 AND section_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (review_status <> 'approved' OR (
    length(trim(COALESCE(reviewed_by,''))) > 0 AND datetime(reviewed_at) IS NOT NULL
    AND length(trim(textbook_ref)) > 0
    AND COALESCE(json_type(lesson_json,'$.topics'),'')='array'
    AND json_array_length(lesson_json,'$.topics') BETWEEN 1 AND 16
    AND length(trim(COALESCE(json_extract(lesson_json,'$.overview'),''))) > 0
  ))
);

CREATE TABLE IF NOT EXISTS knowledge_lesson_node_links (
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_lesson_guides(section_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL,
  topic_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (section_id,node_id,topic_id),
  CHECK (length(node_id) BETWEEN 1 AND 128 AND node_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (length(topic_id) BETWEEN 1 AND 128 AND topic_id NOT GLOB '*[^A-Za-z0-9_:-]*')
);

CREATE INDEX IF NOT EXISTS idx_knowledge_lesson_nodes_reverse ON knowledge_lesson_node_links(node_id,section_id,topic_id);

CREATE TABLE IF NOT EXISTS knowledge_lesson_model_links (
  section_id TEXT NOT NULL REFERENCES knowledge_textbook_lesson_guides(section_id) ON DELETE CASCADE,
  model_id TEXT NOT NULL,
  q_id TEXT NOT NULL,
  sort_order INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (section_id,model_id,q_id),
  CHECK (length(model_id) BETWEEN 1 AND 128 AND model_id NOT GLOB '*[^A-Za-z0-9_:-]*'),
  CHECK (length(q_id) BETWEEN 1 AND 128 AND q_id NOT GLOB '*[^A-Za-z0-9_:-]*')
);

CREATE INDEX IF NOT EXISTS idx_knowledge_lesson_model_question ON knowledge_lesson_model_links(q_id,section_id,model_id);

CREATE TABLE IF NOT EXISTS knowledge_card_state (
  owner_id TEXT NOT NULL,
  kb_id TEXT NOT NULL REFERENCES knowledge_base(kb_id) ON DELETE CASCADE,
  mastered INTEGER NOT NULL DEFAULT 0 CHECK (mastered IN (0, 1)),
  review INTEGER NOT NULL DEFAULT 0 CHECK (review IN (0, 1)),
  note TEXT NOT NULL DEFAULT '' CHECK (length(note) <= 3000),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (owner_id, kb_id)
);

-- 11. 二期/三期：智能题目库表（含难度分档与三级防重字段）
CREATE TABLE IF NOT EXISTS question_bank (
  q_id TEXT PRIMARY KEY,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  manual_node_id TEXT,
  difficulty TEXT NOT NULL,                     -- 基础 | 中等 | 压轴
  question_type TEXT NOT NULL,                  -- 选择 | 填空 | 解答 | 实验 | 作文 | 其他
  stem_text TEXT NOT NULL,
  options_json TEXT DEFAULT '[]',
  answer_text TEXT NOT NULL,
  analysis_text TEXT NOT NULL,
  diagram_svg TEXT DEFAULT '',                  -- 原题矢量 SVG 配图（如有）
  image_url TEXT DEFAULT '',                    -- 试题配图 URL
  source_file_name TEXT DEFAULT '',             -- 原卷来源文件名（含年份/卷别）
  listening_audio_url TEXT DEFAULT '',          -- 预留：英语听力音频地址（前端暂不上架）
  listening_script TEXT DEFAULT '',             -- 预留：英语听力原文文本（前端暂不上架）
  paper_year TEXT DEFAULT '',                   -- 预留：真题年份（如 2025）
  paper_region TEXT DEFAULT '',                 -- 预留：试卷类型/地区（如 全国Ⅰ卷/浙江卷）
  en_study_json TEXT DEFAULT '',                -- 英语全维度深度解析结构化 JSON
  cn_study_json TEXT DEFAULT '',                -- 语文完整语篇定位、逐句精译与双轨作文结构化解析
  junior_study_json TEXT DEFAULT '',            -- 中考三科原创模拟结构化解析
  hist_study_json TEXT DEFAULT '',              -- 历史六维深度解析结构化 JSON
  politics_study_json TEXT DEFAULT '',          -- 高中政治四维旗舰解析结构化 JSON
  math_study_json TEXT DEFAULT '',              -- 高中数学七维深度学习解析结构化 JSON（含精准矢量SVG配图与变式关联）
  text_hash TEXT NOT NULL,                      -- 一级精准文本指纹去重
  semantic_sig TEXT NOT NULL,                   -- 二级 AI 语义相似度签名（>=85% 预警）
  is_variant INTEGER NOT NULL DEFAULT 0,        -- 1=变式训练题
  variant_of_id TEXT,
  review_status TEXT NOT NULL DEFAULT 'pending', -- pending | unreviewed | approved | discarded
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_question_hash ON question_bank(text_hash);
CREATE INDEX IF NOT EXISTS idx_question_manual ON question_bank(stage, subject_key, manual_node_id, difficulty);
CREATE INDEX IF NOT EXISTS idx_qbank_variant_parent ON question_bank(variant_of_id,stage,subject_key,is_variant);

-- 12. 二期：智能组卷档案表
CREATE TABLE IF NOT EXISTS generated_exams (
  exam_id TEXT PRIMARY KEY,
  student_id TEXT,
  title TEXT NOT NULL,
  mode TEXT NOT NULL,                           -- manual | ai_nl
  prompt_text TEXT,
  stage TEXT NOT NULL,
  subject_key TEXT NOT NULL,
  grade_label TEXT DEFAULT '',
  total_score INTEGER NOT NULL DEFAULT 100,
  duration_minutes INTEGER NOT NULL DEFAULT 90,
  question_ids_json TEXT NOT NULL,
  exam_payload_json TEXT NOT NULL DEFAULT '{}',
  insufficient_warnings_json TEXT DEFAULT '[]',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- 13. 三期：积分流水、裂变邀请与现金提现申请表
CREATE TABLE IF NOT EXISTS points_ledger (
  ledger_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  delta INTEGER NOT NULL,
  balance_after INTEGER NOT NULL,
  action_type TEXT NOT NULL,                    -- recharge | self_study_deduct | qa_deduct | referral_bonus | withdraw_freeze | admin_adjust
  description TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS referral_records (
  ref_id TEXT PRIMARY KEY,
  inviter_student_id TEXT NOT NULL,
  invitee_student_id TEXT NOT NULL,
  invite_code TEXT NOT NULL,
  reward_points INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'registered',    -- registered | consumed | settled
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS withdrawal_requests (
  withdraw_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL REFERENCES student_profiles(student_id) ON DELETE CASCADE,
  points_amount INTEGER NOT NULL,
  cash_yuan REAL NOT NULL,
  rules_accepted INTEGER NOT NULL DEFAULT 0,    -- 需勾选《积分与奖励规则》（含未成年人监护提示）
  guardian_confirmed INTEGER NOT NULL DEFAULT 0,
  audit_status TEXT NOT NULL DEFAULT 'pending', -- pending | approved | rejected | paid
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT
);

-- 14. AI 统一路由策略、预算台账、Cloudflare 三桶配额、日志与安全缓存
CREATE TABLE IF NOT EXISTS ai_policy_state (
  id TEXT PRIMARY KEY,
  routing_mode TEXT NOT NULL DEFAULT 'openai_first',
  budget_version TEXT NOT NULL DEFAULT 'unverified-init',
  balance_source TEXT NOT NULL DEFAULT 'unverified',
  grant_nominal_usd REAL NOT NULL DEFAULT 200.0,
  grant_verified_remaining_usd REAL,
  grant_expires_at TEXT,
  verified_at TEXT,
  site_allocated_budget_usd REAL NOT NULL DEFAULT 0.0,
  site_spent_usd REAL NOT NULL DEFAULT 0.0,
  site_spent_at_verify_usd REAL NOT NULL DEFAULT 0.0,
  site_reserved_usd REAL NOT NULL DEFAULT 0.0,
  site_unconfirmed_usd REAL NOT NULL DEFAULT 0.0,
  other_projects_spend_usd REAL NOT NULL DEFAULT 0.0,
  reserve_buffer_usd REAL NOT NULL DEFAULT 5.0,
  allow_astra INTEGER NOT NULL DEFAULT 0,
  astra_allowed_tasks_json TEXT NOT NULL DEFAULT '[]',
  astra_budget_usd REAL NOT NULL DEFAULT 0.0,
  astra_spent_usd REAL NOT NULL DEFAULT 0.0,
  astra_reserved_usd REAL NOT NULL DEFAULT 0.0,
  openai_status TEXT NOT NULL DEFAULT 'active',
  openai_paused_reason TEXT DEFAULT '',
  openai_cooldown_until TEXT,
  consecutive_transient_errors INTEGER NOT NULL DEFAULT 0,
  last_switch_reason TEXT DEFAULT '',
  last_switch_at TEXT,
  last_config_error TEXT DEFAULT '',
  cf_plan_type TEXT NOT NULL DEFAULT 'free',
  cf_daily_free_neurons INTEGER NOT NULL DEFAULT 10000,
  cf_paid_monthly_budget_usd REAL NOT NULL DEFAULT 0.0,
  cf_paid_spent_usd REAL NOT NULL DEFAULT 0.0,
  cf_paid_reserved_usd REAL NOT NULL DEFAULT 0.0,
  cf_paid_period_utc TEXT NOT NULL DEFAULT '',
  cf_gateway_prepaid_budget_usd REAL NOT NULL DEFAULT 0.0,
  cf_gateway_prepaid_spent_usd REAL NOT NULL DEFAULT 0.0,
  cf_gateway_prepaid_reserved_usd REAL NOT NULL DEFAULT 0.0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS ai_budget_reservations (
  attempt_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  budget_version TEXT NOT NULL,
  provider TEXT NOT NULL,
  bucket TEXT NOT NULL,
  task_type TEXT NOT NULL,
  model_id TEXT NOT NULL,
  is_astra INTEGER NOT NULL DEFAULT 0,
  reserved_usd REAL NOT NULL DEFAULT 0.0,
  actual_usd REAL,
  reserved_neurons INTEGER NOT NULL DEFAULT 0,
  actual_neurons INTEGER,
  utc_date TEXT DEFAULT '',
  status TEXT NOT NULL,
  error_category TEXT DEFAULT '',
  http_status INTEGER,
  created_at TEXT NOT NULL,
  settled_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_ai_res_req ON ai_budget_reservations(request_id, status);

CREATE TABLE IF NOT EXISTS ai_cf_daily_usage (
  utc_date TEXT PRIMARY KEY,
  free_neurons_used INTEGER NOT NULL DEFAULT 0,
  free_neurons_reserved INTEGER NOT NULL DEFAULT 0,
  paid_overage_neurons INTEGER NOT NULL DEFAULT 0,
  paid_overage_usd REAL NOT NULL DEFAULT 0.0,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS ai_usage_logs (
  log_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  attempt_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  task_type TEXT NOT NULL,
  provider TEXT NOT NULL,
  model_id TEXT NOT NULL,
  bucket TEXT NOT NULL,
  status TEXT NOT NULL,
  error_category TEXT DEFAULT '',
  switch_reason TEXT DEFAULT '',
  http_status INTEGER,
  input_tokens INTEGER NOT NULL DEFAULT 0,
  cached_input_tokens INTEGER NOT NULL DEFAULT 0,
  output_tokens INTEGER NOT NULL DEFAULT 0,
  reasoning_tokens INTEGER NOT NULL DEFAULT 0,
  estimated_cost_usd REAL NOT NULL DEFAULT 0.0,
  neurons_used INTEGER NOT NULL DEFAULT 0,
  latency_ms INTEGER NOT NULL DEFAULT 0,
  budget_version TEXT DEFAULT '',
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_logs_created ON ai_usage_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ai_logs_provider_status ON ai_usage_logs(provider, status, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_response_cache (
  cache_key TEXT PRIMARY KEY,
  scope TEXT NOT NULL,
  task_type TEXT NOT NULL,
  model_id TEXT NOT NULL,
  prompt_version TEXT NOT NULL,
  response_json TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_cache_exp ON ai_response_cache(expires_at);

CREATE TABLE IF NOT EXISTS ai_pending_tasks (
  task_id TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  task_type TEXT NOT NULL,
  caller_role TEXT NOT NULL DEFAULT 'student',
  reason TEXT NOT NULL,
  payload_summary_json TEXT NOT NULL DEFAULT '{}',
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_pending_status ON ai_pending_tasks(status, created_at DESC);

CREATE TABLE IF NOT EXISTS ai_idempotency_keys (
  idem_key TEXT PRIMARY KEY,
  request_id TEXT NOT NULL,
  endpoint TEXT NOT NULL,
  status TEXT NOT NULL,
  result_json TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ==========================================
-- 艺考生文化课百日冲刺智能闭环系统数据表
-- ==========================================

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
  offline_lesson_total INTEGER NOT NULL DEFAULT 0,
  offline_lesson_hours_each REAL NOT NULL DEFAULT 2.0,
  net_study_hours_per_day REAL NOT NULL DEFAULT 10.5,
  monday_rest_enabled INTEGER NOT NULL DEFAULT 1,
  workload_budget_json TEXT NOT NULL DEFAULT '{}',
  node_mastery_json TEXT NOT NULL DEFAULT '{}',
  exam_strategy_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_art_profiles_student
  ON art_student_profiles(student_id, is_demo, created_at DESC);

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
  offline_lessons_json TEXT NOT NULL DEFAULT '[]',
  daily_schedule_json TEXT NOT NULL DEFAULT '[]',
  saturation_pct REAL NOT NULL DEFAULT 92.0,
  teacher_prep_status TEXT NOT NULL DEFAULT 'none',
  lectured_at TEXT,
  reclear_question_ids_json TEXT NOT NULL DEFAULT '[]',
  reclear_wrong_q_ids_json TEXT NOT NULL DEFAULT '[]',
  reclear_passed INTEGER NOT NULL DEFAULT 0,
  reclear_passed_at TEXT,
  graded_at TEXT,
  task_packet_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(profile_id, day_index)
);

CREATE INDEX IF NOT EXISTS idx_art_daily_profile_date
  ON art_daily_tasks(profile_id, task_date);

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

CREATE TABLE IF NOT EXISTS recitation_items (
  item_id TEXT PRIMARY KEY,
  item_code TEXT NOT NULL UNIQUE,
  stage TEXT NOT NULL DEFAULT 'senior',
  subject_key TEXT NOT NULL,
  subject_label TEXT NOT NULL,
  module_key TEXT NOT NULL,
  module_title TEXT NOT NULL,
  title TEXT NOT NULL,
  prompt_text TEXT NOT NULL DEFAULT '',
  rich_text TEXT NOT NULL,
  full_text TEXT NOT NULL,
  blank_text TEXT NOT NULL,
  blank_answers_json TEXT NOT NULL DEFAULT '[]',
  textbook_ref TEXT NOT NULL DEFAULT '',
  memory_tip TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  target_band TEXT NOT NULL DEFAULT 'art_420_480',
  edition_tag TEXT NOT NULL DEFAULT 'hubei_art_compendium_v1',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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

-- ==========================================
-- 实战闭环升级表 (2026-12-01)
-- ==========================================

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
  status TEXT NOT NULL DEFAULT 'pending',
  dispatch_id TEXT NOT NULL DEFAULT '',
  last_accuracy REAL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  UNIQUE(student_id, node_id)
);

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
  status TEXT NOT NULL DEFAULT 'dispatched',
  effective_delivery_count INTEGER NOT NULL DEFAULT 0,
  second_review_count INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS teacher_dispatch_acceptances (
  acceptance_id TEXT PRIMARY KEY,
  dispatch_id TEXT NOT NULL,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL DEFAULT '学员',
  subject_key TEXT NOT NULL,
  results_json TEXT NOT NULL DEFAULT '[]',
  overall_accuracy REAL NOT NULL DEFAULT 0,
  delivery_status TEXT NOT NULL DEFAULT 'second_review',
  mode TEXT NOT NULL DEFAULT 'handwriting',
  submitted_at TEXT NOT NULL DEFAULT (datetime('now'))
);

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

CREATE TABLE IF NOT EXISTS member_activation_codes (
  code TEXT PRIMARY KEY,
  plan_level TEXT NOT NULL DEFAULT 'member',
  duration_days INTEGER NOT NULL DEFAULT 90,
  batch_note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'unused',
  redeemed_by_student_id TEXT NOT NULL DEFAULT '',
  redeemed_by_alias TEXT NOT NULL DEFAULT '',
  redeemed_at TEXT NOT NULL DEFAULT '',
  created_by TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS member_activation_scene_presets (
  code TEXT PRIMARY KEY REFERENCES member_activation_codes(code) ON DELETE CASCADE,
  user_scene TEXT NOT NULL CHECK (user_scene IN (
    'junior_burst','senior_burst','senior_full','art_full','zhongkao_full','online_member','qbank_practice'
  )),
  subject_keys_json TEXT NOT NULL DEFAULT '[]'
);

CREATE TABLE IF NOT EXISTS battle_reports (
  report_id TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_alias TEXT NOT NULL DEFAULT '学员',
  subject_key TEXT NOT NULL DEFAULT 'all',
  subject_label TEXT NOT NULL DEFAULT '全科',
  report_payload_json TEXT NOT NULL DEFAULT '{}',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS rbac_accounts (
  account_id TEXT PRIMARY KEY,
  login_name TEXT NOT NULL COLLATE NOCASE UNIQUE,
  display_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin','teacher','student','parent')),
  student_id TEXT UNIQUE REFERENCES student_profiles(student_id),
  credential_hash TEXT NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK (active IN (0,1)),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  CHECK ((role = 'student') = (student_id IS NOT NULL))
);

CREATE TABLE IF NOT EXISTS rbac_student_links (
  student_id TEXT PRIMARY KEY REFERENCES student_profiles(student_id),
  teacher_account_id TEXT REFERENCES rbac_accounts(account_id),
  parent_account_id TEXT REFERENCES rbac_accounts(account_id),
  updated_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rbac_teacher_students ON rbac_student_links(teacher_account_id,student_id);
CREATE INDEX IF NOT EXISTS idx_rbac_parent_students ON rbac_student_links(parent_account_id,student_id);

CREATE TABLE IF NOT EXISTS exam_photo_diagnoses (
  diag_id TEXT PRIMARY KEY NOT NULL,
  device_fingerprint TEXT NOT NULL,
  subdomain TEXT NOT NULL CHECK (subdomain IN ('junior', 'senior', 'art')),
  subject_key TEXT NOT NULL,
  grade_level TEXT NOT NULL DEFAULT '',
  image_keys_json TEXT NOT NULL CHECK (json_valid(image_keys_json) AND json_type(image_keys_json) = 'array'),
  recognized_items_json TEXT NOT NULL CHECK (json_valid(recognized_items_json) AND json_type(recognized_items_json) = 'array'),
  four_color_summary_json TEXT NOT NULL CHECK (json_valid(four_color_summary_json) AND json_type(four_color_summary_json) = 'object'),
  trial_handout_json TEXT NOT NULL CHECK (json_valid(trial_handout_json) AND json_type(trial_handout_json) = 'object'),
  claim_token_hash TEXT NOT NULL,
  claimed_user_id TEXT,
  claimed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_exam_photo_diagnoses_owner_created
  ON exam_photo_diagnoses (claimed_user_id, created_at DESC, diag_id DESC)
  WHERE claimed_user_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS enrollment_photo_attempts (
  attempt_id TEXT PRIMARY KEY NOT NULL,
  quota_day TEXT NOT NULL,
  device_hash TEXT NOT NULL,
  ip_hash TEXT NOT NULL,
  reserved_until INTEGER
);

CREATE INDEX IF NOT EXISTS idx_enrollment_attempts_device
  ON enrollment_photo_attempts (quota_day, device_hash);

CREATE INDEX IF NOT EXISTS idx_enrollment_attempts_ip
  ON enrollment_photo_attempts (quota_day, ip_hash);

CREATE UNIQUE INDEX IF NOT EXISTS users_account_id ON users(id);
CREATE UNIQUE INDEX IF NOT EXISTS users_username ON users(username COLLATE NOCASE);
CREATE UNIQUE INDEX IF NOT EXISTS users_phone ON users(phone);
CREATE UNIQUE INDEX IF NOT EXISTS users_bind_code ON users(bind_code);
CREATE INDEX IF NOT EXISTS users_membership_expiry ON users(membership_expires_at) WHERE membership_status='active';

CREATE TABLE IF NOT EXISTS account_sessions (
  token_hash TEXT PRIMARY KEY NOT NULL,
  account_id TEXT NOT NULL REFERENCES users(id),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS account_sessions_owner ON account_sessions(account_id);
CREATE INDEX IF NOT EXISTS account_sessions_expiry ON account_sessions(expires_at);

CREATE TABLE IF NOT EXISTS parent_student_links (
  id TEXT PRIMARY KEY NOT NULL,
  parent_id TEXT NOT NULL REFERENCES users(id),
  student_id TEXT NOT NULL REFERENCES users(id),
  bind_code TEXT NOT NULL UNIQUE CHECK (bind_code GLOB '[A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9][A-Z0-9]'),
  relation_label TEXT NOT NULL DEFAULT '家长',
  created_at TEXT NOT NULL,
  UNIQUE(parent_id, student_id)
);
CREATE INDEX IF NOT EXISTS parent_student_links_student ON parent_student_links(student_id, parent_id);

CREATE TABLE IF NOT EXISTS teacher_student_assignments (
  id TEXT PRIMARY KEY NOT NULL,
  teacher_id TEXT NOT NULL REFERENCES users(id),
  student_id TEXT NOT NULL REFERENCES users(id),
  subject_key TEXT NOT NULL CHECK(subject_key IN ('cn','math','en','phys','chem','bio','politics','hist','geo')),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','completed')),
  assigned_by TEXT NOT NULL REFERENCES users(id),
  created_at TEXT NOT NULL,
  UNIQUE(teacher_id, student_id, subject_key)
);
CREATE INDEX IF NOT EXISTS teacher_assignments_scope ON teacher_student_assignments(teacher_id, status, student_id, subject_key);

CREATE TABLE IF NOT EXISTS student_registration_credentials (
  account_id TEXT PRIMARY KEY REFERENCES rbac_accounts(account_id) ON DELETE CASCADE,
  password_salt TEXT NOT NULL,
  password_hash TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS student_login_sessions (
  token_hash TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES student_registration_credentials(account_id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS student_login_sessions_account_expiry
  ON student_login_sessions(account_id, expires_at);

CREATE TABLE IF NOT EXISTS membership_plans (
  plan_id TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK(duration_days BETWEEN 0 AND 1095),
  price_cents INTEGER CHECK(price_cents IS NULL OR price_cents > 0),
  display_order INTEGER NOT NULL,
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1)),
  plan_code TEXT,
  track_band TEXT NOT NULL DEFAULT 'all' CHECK(track_band IN ('all','junior','senior','art')),
  scope_type TEXT CHECK(scope_type IN ('free','single_subject','all_subjects','full_sprint')),
  default_days INTEGER CHECK(default_days BETWEEN 0 AND 1095),
  sort_order INTEGER,
  badge_text TEXT NOT NULL DEFAULT '',
  features_json TEXT NOT NULL DEFAULT '[]' CHECK(json_valid(features_json) AND json_type(features_json)='array'),
  is_active INTEGER CHECK(is_active IN (0,1))
);
CREATE UNIQUE INDEX IF NOT EXISTS membership_plans_code ON membership_plans(plan_code);

INSERT INTO membership_plans
  (plan_id, title, description, duration_days, price_cents, display_order, plan_code, track_band,
   scope_type, default_days, sort_order, badge_text, features_json, is_active)
VALUES
  ('free','免费体验版','浏览全科目录与题干预览，认领拍卷诊断。',0,NULL,0,'free','all','free',0,0,'',
    '["全科目录和题干预览","认领拍卷诊断"]',1),
  ('senior_single','高中单科爆破卡','按所选高中学科集中攻克高频母题。',90,NULL,10,'senior_single','senior','single_subject',90,10,'高频单科提分',
    '["该科全量母题 4+2 解析","靶向消红灯","DeepTutor 拍照答疑","Word 讲义与《避坑手册》导出"]',1),
  ('junior_single','中考单科爆破卡','按所选初中学科使用对应全套消灯训练。',90,NULL,20,'junior_single','junior','single_subject',90,20,'',
    '["360 道压轴母题","原图 SVG 讲义","该科全套消灯与讲义下载"]',1),
  ('art_single','艺考单科爆破卡','按所选艺考文化课学科补齐短板，屏蔽偏难压轴题。',90,NULL,30,'art_single','art','single_subject',90,30,'艺考文化课专用',
    '["低起点专项训练包","高频红灯靶向清零"]',1),
  ('term','全科靶向消灯卡','解锁对应学段全科题库、四色灯盘和讲义。',180,NULL,40,'all_subject_term','all','all_subjects',180,40,'',
    '["对应学段全科题库解析","全科四色灯盘消灯","全科讲义导出"]',1),
  ('exam','全脱产 / 冲刺全包卡','对应学段全科无限消灯，衔接面授与家长督学。',120,NULL,50,'sprint_vip','all','full_sprint',120,50,'含1对1面授派单',
    '["全科无限消灯","1对1 面授派单与 2h 面授攻坚讲义","阶段模考精准计分","家长周报督学"]',1)
ON CONFLICT(plan_id) DO UPDATE SET
  title=excluded.title, description=excluded.description, display_order=excluded.display_order,
  plan_code=excluded.plan_code, track_band=excluded.track_band, scope_type=excluded.scope_type,
  default_days=membership_plans.duration_days, sort_order=excluded.sort_order,
  badge_text=excluded.badge_text, features_json=excluded.features_json, is_active=membership_plans.active
WHERE membership_plans.plan_code IS NULL;

CREATE TABLE IF NOT EXISTS activation_codes (
  code_id TEXT PRIMARY KEY,
  code_hash TEXT NOT NULL UNIQUE,
  code_suffix TEXT NOT NULL,
  plan_id TEXT NOT NULL REFERENCES membership_plans(plan_id),
  duration_days INTEGER NOT NULL CHECK(duration_days BETWEEN 1 AND 1095),
  assigned_account_id TEXT REFERENCES rbac_accounts(account_id),
  created_by TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  revoked_at TEXT,
  redeemed_by_account_id TEXT REFERENCES rbac_accounts(account_id),
  redeemed_at TEXT,
  code TEXT UNIQUE,
  plan_name TEXT,
  status TEXT NOT NULL DEFAULT 'unused' CHECK(status IN ('unused','used','revoked')),
  used_by_parent_id TEXT REFERENCES users(id),
  used_by_student_id TEXT REFERENCES users(id),
  used_at TEXT,
  redemption_id TEXT UNIQUE,
  plan_code TEXT,
  scope_type TEXT CHECK(scope_type IN ('free','single_subject','all_subjects','full_sprint')),
  allowed_band TEXT CHECK(allowed_band IN ('all','junior','senior','art')),
  allowed_subject TEXT,
  CHECK ((redeemed_by_account_id IS NULL) = (redeemed_at IS NULL))
);
CREATE INDEX IF NOT EXISTS activation_codes_created ON activation_codes(created_at DESC);

CREATE TABLE IF NOT EXISTS membership_opening_requests (
  request_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES rbac_accounts(account_id),
  plan_id TEXT NOT NULL REFERENCES membership_plans(plan_id),
  duration_days INTEGER NOT NULL CHECK(duration_days BETWEEN 1 AND 1095),
  channel TEXT NOT NULL CHECK(channel IN ('online', 'offline')),
  amount_cents INTEGER,
  status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending', 'approved', 'cancelled')),
  created_at TEXT NOT NULL,
  completed_at TEXT,
  completed_by TEXT,
  provider_event_id TEXT UNIQUE,
  plan_code TEXT,
  scope_type TEXT CHECK(scope_type IN ('free','single_subject','all_subjects','full_sprint')),
  allowed_band TEXT CHECK(allowed_band IN ('all','junior','senior','art')),
  allowed_subject TEXT,
  CHECK(channel <> 'online' OR amount_cents > 0)
);
CREATE UNIQUE INDEX IF NOT EXISTS membership_opening_pending
  ON membership_opening_requests(account_id, plan_id, channel) WHERE status='pending';

CREATE TABLE IF NOT EXISTS user_subscriptions (
  subscription_id TEXT PRIMARY KEY,
  account_id TEXT NOT NULL REFERENCES rbac_accounts(account_id),
  plan_id TEXT NOT NULL REFERENCES membership_plans(plan_id),
  source TEXT NOT NULL CHECK(source IN ('activation', 'offline', 'online')),
  source_id TEXT NOT NULL UNIQUE,
  granted_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  plan_code TEXT,
  scope_type TEXT CHECK(scope_type IN ('free','single_subject','all_subjects','full_sprint')),
  allowed_band TEXT CHECK(allowed_band IN ('all','junior','senior','art')),
  allowed_subject TEXT,
  revoked_at TEXT
);
CREATE INDEX IF NOT EXISTS user_subscriptions_account_expiry
  ON user_subscriptions(account_id, expires_at DESC);

CREATE TRIGGER IF NOT EXISTS membership_activate_redemption
AFTER UPDATE OF redeemed_at ON activation_codes
WHEN OLD.redeemed_at IS NULL AND NEW.redeemed_at IS NOT NULL
BEGIN
  INSERT INTO user_subscriptions
    (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
  SELECT 'sub_' || NEW.code_id || CASE WHEN substr(NEW.allowed_subject,1,1)='[' THEN ':' || picked.value ELSE '' END,
    NEW.redeemed_by_account_id,NEW.plan_id,'activation',
    NEW.code_id || CASE WHEN substr(NEW.allowed_subject,1,1)='[' THEN ':' || picked.value ELSE '' END,NEW.redeemed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.redeemed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.redeemed_by_account_id AND s.revoked_at IS NULL
          AND s.allowed_band IN ('all',COALESCE(NEW.allowed_band,p.track_band))
          AND ((picked.value IS NULL AND s.allowed_subject IS NULL
            AND COALESCE(NEW.scope_type,p.scope_type) IN ('all_subjects','full_sprint')
            AND s.scope_type IN ('all_subjects','full_sprint'))
            OR (picked.value IS NOT NULL AND s.allowed_subject=picked.value AND s.scope_type<>'free'))),
        NEW.redeemed_at)), '+' || NEW.duration_days || ' days'),
    COALESCE(NEW.plan_code,p.plan_code), COALESCE(NEW.scope_type,p.scope_type),
    COALESCE(NEW.allowed_band,p.track_band),picked.value
  FROM membership_plans p CROSS JOIN json_each(CASE
    WHEN substr(NEW.allowed_subject,1,1)='[' AND json_valid(NEW.allowed_subject) THEN NEW.allowed_subject
    ELSE json_array(NEW.allowed_subject) END) AS picked
  WHERE p.plan_id=NEW.plan_id AND picked.type IN ('text','null');
END;

CREATE TRIGGER IF NOT EXISTS membership_activate_approved_order
AFTER UPDATE OF status ON membership_opening_requests
WHEN OLD.status='pending' AND NEW.status='approved'
BEGIN
  INSERT INTO user_subscriptions
    (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
  SELECT 'sub_' || NEW.request_id, NEW.account_id, NEW.plan_id, NEW.channel, NEW.request_id, NEW.completed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.completed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.account_id AND s.revoked_at IS NULL
          AND s.allowed_band IN ('all',COALESCE(NEW.allowed_band,p.track_band))
          AND ((NEW.allowed_subject IS NULL AND s.allowed_subject IS NULL
            AND COALESCE(NEW.scope_type,p.scope_type) IN ('all_subjects','full_sprint')
            AND s.scope_type IN ('all_subjects','full_sprint'))
            OR (NEW.allowed_subject IS NOT NULL AND s.allowed_subject=NEW.allowed_subject AND s.scope_type<>'free'))),
        NEW.completed_at)), '+' || NEW.duration_days || ' days'),
    COALESCE(NEW.plan_code,p.plan_code), COALESCE(NEW.scope_type,p.scope_type),
    COALESCE(NEW.allowed_band,p.track_band), NEW.allowed_subject
  FROM membership_plans p WHERE p.plan_id=NEW.plan_id;
END;


CREATE TABLE IF NOT EXISTS account_audit_log (
  id TEXT PRIMARY KEY NOT NULL,
  actor_id TEXT REFERENCES users(id),
  action TEXT NOT NULL,
  target_id TEXT NOT NULL,
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS account_audit_recent ON account_audit_log(created_at DESC, id);

CREATE TABLE IF NOT EXISTS teacher_lesson_feedback (
  id TEXT PRIMARY KEY NOT NULL,
  teacher_id TEXT NOT NULL REFERENCES users(id),
  student_id TEXT NOT NULL REFERENCES users(id),
  subject_key TEXT NOT NULL CHECK(subject_key IN ('cn','math','en','phys','chem','bio','politics','hist','geo')),
  feedback TEXT NOT NULL CHECK (length(feedback) BETWEEN 1 AND 2000),
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS teacher_feedback_scope ON teacher_lesson_feedback(teacher_id, student_id, subject_key, created_at DESC);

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
