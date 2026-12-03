CREATE TABLE IF NOT EXISTS deeptutor_messages (
  turn_id TEXT PRIMARY KEY NOT NULL,
  session_id TEXT NOT NULL REFERENCES deeptutor_sessions(session_id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  position INTEGER NOT NULL CHECK (position >= 0),
  data_json TEXT NOT NULL CHECK (json_valid(data_json) AND json_type(data_json) = 'object'),
  created_at TEXT NOT NULL,
  UNIQUE (session_id, position)
);

CREATE INDEX IF NOT EXISTS idx_deeptutor_messages_user_session
  ON deeptutor_messages (user_id, session_id, position);

INSERT OR IGNORE INTO deeptutor_messages (turn_id, session_id, user_id, position, data_json, created_at)
SELECT json_extract(message.value, '$.turnId'), session.session_id, session.user_id, message.key,
  message.value, COALESCE(json_extract(message.value, '$.createdAt'), session.created_at)
FROM deeptutor_sessions session, json_each(session.messages_json) message
WHERE message.type = 'object' AND json_type(message.value, '$.turnId') = 'text';

CREATE TRIGGER IF NOT EXISTS deeptutor_messages_session_insert
AFTER INSERT ON deeptutor_sessions
BEGIN
  INSERT INTO deeptutor_messages (turn_id, session_id, user_id, position, data_json, created_at)
  SELECT json_extract(message.value, '$.turnId'), NEW.session_id, NEW.user_id, message.key,
    message.value, COALESCE(json_extract(message.value, '$.createdAt'), NEW.created_at)
  FROM json_each(NEW.messages_json) message
  WHERE message.type = 'object' AND json_type(message.value, '$.turnId') = 'text';
END;

CREATE TRIGGER IF NOT EXISTS deeptutor_messages_session_update
AFTER UPDATE OF messages_json ON deeptutor_sessions
BEGIN
  INSERT INTO deeptutor_messages (turn_id, session_id, user_id, position, data_json, created_at)
  SELECT json_extract(message.value, '$.turnId'), NEW.session_id, NEW.user_id, message.key,
    message.value, COALESCE(json_extract(message.value, '$.createdAt'), NEW.created_at)
  FROM json_each(NEW.messages_json) message
  WHERE message.type = 'object' AND json_type(message.value, '$.turnId') = 'text'
  ON CONFLICT(turn_id) DO UPDATE SET data_json = excluded.data_json
    WHERE deeptutor_messages.data_json <> excluded.data_json;
END;

CREATE TRIGGER IF NOT EXISTS deeptutor_messages_session_delete
AFTER DELETE ON deeptutor_sessions
BEGIN
  DELETE FROM deeptutor_messages WHERE session_id = OLD.session_id;
END;

CREATE TABLE IF NOT EXISTS deeptutor_trial_quota (
  quota_key TEXT NOT NULL,
  quota_day TEXT NOT NULL,
  turns INTEGER NOT NULL CHECK (turns > 0),
  PRIMARY KEY (quota_key, quota_day)
);

CREATE INDEX IF NOT EXISTS idx_deeptutor_trial_quota_day ON deeptutor_trial_quota (quota_day);
