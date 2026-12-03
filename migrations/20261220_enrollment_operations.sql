CREATE TABLE IF NOT EXISTS enrollment_funnel_touches (
  touch_id TEXT PRIMARY KEY,
  site TEXT NOT NULL CHECK (site IN ('main', 'junior', 'senior', 'art')),
  sales_tag TEXT NOT NULL DEFAULT '',
  kind TEXT NOT NULL CHECK (kind IN ('photo', 'quick')),
  device_hash TEXT NOT NULL,
  student_id TEXT,
  occurred_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_funnel_touches_date ON enrollment_funnel_touches (occurred_at);
CREATE INDEX IF NOT EXISTS idx_photo_diagnoses_created ON exam_photo_diagnoses (created_at);

CREATE TABLE IF NOT EXISTS enrollment_funnel_registrations (
  device_hash TEXT NOT NULL,
  student_id TEXT NOT NULL,
  registered_at TEXT NOT NULL,
  PRIMARY KEY (device_hash, student_id)
);

CREATE INDEX IF NOT EXISTS idx_funnel_registrations_date ON enrollment_funnel_registrations (registered_at);

CREATE TABLE IF NOT EXISTS enrollment_funnel_guest_leads (
  guest_id TEXT PRIMARY KEY,
  device_hash TEXT NOT NULL,
  lead_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_funnel_guest_leads_date ON enrollment_funnel_guest_leads (lead_at);

CREATE TABLE IF NOT EXISTS system_health_probes (
  probe_id TEXT PRIMARY KEY
);
