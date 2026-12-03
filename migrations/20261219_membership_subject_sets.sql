-- Refresh only the membership triggers on databases that already have the six-tier schema.
DROP TRIGGER IF EXISTS membership_activate_redemption;
CREATE TRIGGER IF NOT EXISTS membership_activate_redemption
AFTER UPDATE OF redeemed_at ON activation_codes
WHEN OLD.redeemed_at IS NULL AND NEW.redeemed_at IS NOT NULL
BEGIN
  INSERT INTO user_subscriptions
    (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
  SELECT 'sub_' || NEW.code_id || CASE WHEN substr(NEW.allowed_subject,1,1)='[' THEN ':' || picked.value ELSE '' END,
    NEW.redeemed_by_account_id,NEW.plan_id,'activation',
    NEW.code_id || CASE WHEN substr(NEW.allowed_subject,1,1)='[' THEN ':' || picked.value ELSE '' END,NEW.redeemed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.redeemed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.redeemed_by_account_id AND s.revoked_at IS NULL
          AND s.allowed_band IN ('all',COALESCE(NEW.allowed_band,p.track_band))
          AND ((picked.value IS NULL AND s.allowed_subject IS NULL
            AND COALESCE(NEW.scope_type,p.scope_type) IN ('all_subjects','full_sprint')
            AND s.scope_type IN ('all_subjects','full_sprint'))
            OR (picked.value IS NOT NULL AND s.allowed_subject=picked.value AND s.scope_type<>'free'))),
        NEW.redeemed_at)), '+' || NEW.duration_days || ' days'),
    COALESCE(NEW.plan_code,p.plan_code), COALESCE(NEW.scope_type,p.scope_type),
    COALESCE(NEW.allowed_band,p.track_band),picked.value
  FROM membership_plans p CROSS JOIN json_each(CASE
    WHEN substr(NEW.allowed_subject,1,1)='[' AND json_valid(NEW.allowed_subject) THEN NEW.allowed_subject
    ELSE json_array(NEW.allowed_subject) END) AS picked
  WHERE p.plan_id=NEW.plan_id AND picked.type IN ('text','null');
END;

DROP TRIGGER IF EXISTS membership_activate_approved_order;
CREATE TRIGGER IF NOT EXISTS membership_activate_approved_order
AFTER UPDATE OF status ON membership_opening_requests
WHEN OLD.status='pending' AND NEW.status='approved'
BEGIN
  INSERT INTO user_subscriptions
    (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
  SELECT 'sub_' || NEW.request_id, NEW.account_id, NEW.plan_id, NEW.channel, NEW.request_id, NEW.completed_at,
    strftime('%Y-%m-%dT%H:%M:%fZ',
      max(NEW.completed_at, COALESCE((SELECT max(s.expires_at) FROM user_subscriptions s
        WHERE s.account_id=NEW.account_id AND s.revoked_at IS NULL
          AND s.allowed_band IN ('all',COALESCE(NEW.allowed_band,p.track_band))
          AND ((NEW.allowed_subject IS NULL AND s.allowed_subject IS NULL
            AND COALESCE(NEW.scope_type,p.scope_type) IN ('all_subjects','full_sprint')
            AND s.scope_type IN ('all_subjects','full_sprint'))
            OR (NEW.allowed_subject IS NOT NULL AND s.allowed_subject=NEW.allowed_subject AND s.scope_type<>'free'))),
        NEW.completed_at)), '+' || NEW.duration_days || ' days'),
    COALESCE(NEW.plan_code,p.plan_code), COALESCE(NEW.scope_type,p.scope_type),
    COALESCE(NEW.allowed_band,p.track_band), NEW.allowed_subject
  FROM membership_plans p WHERE p.plan_id=NEW.plan_id;
END;
