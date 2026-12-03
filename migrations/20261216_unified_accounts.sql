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

CREATE TABLE IF NOT EXISTS activation_codes (
  code TEXT PRIMARY KEY NOT NULL,
  code_suffix TEXT NOT NULL,
  plan_name TEXT NOT NULL,
  duration_days INTEGER NOT NULL CHECK(duration_days BETWEEN 1 AND 1095),
  status TEXT NOT NULL DEFAULT 'unused' CHECK(status IN ('unused','used','revoked')),
  created_by TEXT NOT NULL REFERENCES users(id),
  used_by_parent_id TEXT REFERENCES users(id),
  used_by_student_id TEXT REFERENCES users(id),
  used_at TEXT,
  redemption_id TEXT UNIQUE,
  created_at TEXT NOT NULL,
  CHECK ((status='used') = (used_at IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS activation_codes_created ON activation_codes(created_at DESC);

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
