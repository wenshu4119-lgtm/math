CREATE TABLE IF NOT EXISTS users_scene_upgrade (
  student_id TEXT PRIMARY KEY,
  user_scene TEXT NOT NULL DEFAULT 'online_member'
    CHECK (user_scene IN (
      'junior_burst','senior_burst','senior_full','art_full','zhongkao_full','online_member','qbank_practice'
    )),
  subject_keys_json TEXT NOT NULL DEFAULT '[]',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

INSERT INTO users_scene_upgrade (student_id,user_scene,subject_keys_json,updated_at)
SELECT student_id,
  CASE user_scene
    WHEN 'weekend_burst' THEN 'senior_burst'
    WHEN 'full_time' THEN 'art_full'
    WHEN 'gaokao_full' THEN 'senior_full'
    ELSE user_scene
  END,
  subject_keys_json,updated_at
FROM users WHERE 1
ON CONFLICT(student_id) DO UPDATE SET
  user_scene=excluded.user_scene,
  subject_keys_json=excluded.subject_keys_json,
  updated_at=excluded.updated_at;

DROP TABLE users;
ALTER TABLE users_scene_upgrade RENAME TO users;

CREATE TABLE IF NOT EXISTS member_activation_scene_presets (
  code TEXT PRIMARY KEY REFERENCES member_activation_codes(code) ON DELETE CASCADE,
  user_scene TEXT NOT NULL CHECK (user_scene IN (
    'junior_burst','senior_burst','senior_full','art_full','zhongkao_full','online_member','qbank_practice'
  )),
  subject_keys_json TEXT NOT NULL DEFAULT '[]'
);
