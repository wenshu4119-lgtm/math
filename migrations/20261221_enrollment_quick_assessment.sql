CREATE TABLE IF NOT EXISTS enrollment_quick_assessments (
  assessment_id TEXT PRIMARY KEY,
  track TEXT NOT NULL CHECK (track IN ('junior', 'senior', 'art')),
  subject_key TEXT NOT NULL,
  origin_host TEXT NOT NULL,
  answer_hash TEXT NOT NULL,
  report_json TEXT NOT NULL,
  submitted_at TEXT NOT NULL DEFAULT (datetime('now')),
  contact_name TEXT,
  contact_phone TEXT,
  booked_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_enrollment_quick_bookings
  ON enrollment_quick_assessments(booked_at DESC) WHERE booked_at IS NOT NULL;
