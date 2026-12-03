CREATE TABLE IF NOT EXISTS user_plan_activity_logs (
  user_id TEXT NOT NULL,
  task_id TEXT NOT NULL,
  activity_id TEXT NOT NULL,
  completed_at TEXT NOT NULL,
  PRIMARY KEY (user_id, task_id, activity_id)
);
