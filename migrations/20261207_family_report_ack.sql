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
