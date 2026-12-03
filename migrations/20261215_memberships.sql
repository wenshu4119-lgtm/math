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
  active INTEGER NOT NULL DEFAULT 1 CHECK(active IN (0, 1))
);
INSERT OR IGNORE INTO membership_plans
  (plan_id, title, description, duration_days, price_cents, display_order)
VALUES
  ('free', '免费体验版', '浏览全科题库目录与题干，保存拍卷诊断报告。', 0, NULL, 0),
  ('term', '学期靶向消灯卡', '按考点学解析、练母题、做复测，持续记录一学期进步。', 180, NULL, 1),
  ('exam', '中高考冲刺全包卡', '冲刺周期内使用全科练习、DeepTutor 答疑和 Word 讲义。', 120, NULL, 2);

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
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS user_subscriptions_account_expiry
  ON user_subscriptions(account_id, expires_at DESC);

CREATE TRIGGER IF NOT EXISTS membership_activate_redemption
AFTER UPDATE OF redeemed_at ON activation_codes
WHEN OLD.redeemed_at IS NULL AND NEW.redeemed_at IS NOT NULL
BEGIN
  INSERT INTO user_subscriptions (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at)
  VALUES ('sub_' || NEW.code_id, NEW.redeemed_by_account_id, NEW.plan_id, 'activation',
    NEW.code_id, NEW.redeemed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.redeemed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.redeemed_by_account_id), NEW.redeemed_at)),
      '+' || NEW.duration_days || ' days'));
END;

CREATE TRIGGER IF NOT EXISTS membership_activate_approved_order
AFTER UPDATE OF status ON membership_opening_requests
WHEN OLD.status='pending' AND NEW.status='approved'
BEGIN
  INSERT INTO user_subscriptions (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at)
  VALUES ('sub_' || NEW.request_id, NEW.account_id, NEW.plan_id, NEW.channel, NEW.request_id, NEW.completed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.completed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.account_id), NEW.completed_at)),
      '+' || NEW.duration_days || ' days'));
END;
