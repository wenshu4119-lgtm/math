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
