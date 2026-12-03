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
