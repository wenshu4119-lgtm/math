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
  ip_hash TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_enrollment_attempts_device
  ON enrollment_photo_attempts (quota_day, device_hash);

CREATE INDEX IF NOT EXISTS idx_enrollment_attempts_ip
  ON enrollment_photo_attempts (quota_day, ip_hash);
