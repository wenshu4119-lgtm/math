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
