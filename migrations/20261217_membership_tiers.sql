CREATE UNIQUE INDEX IF NOT EXISTS membership_plans_code ON membership_plans(plan_code);

INSERT INTO membership_plans
  (plan_id, title, description, duration_days, price_cents, display_order, plan_code, track_band,
   scope_type, default_days, sort_order, badge_text, features_json, is_active)
VALUES
  ('free','免费体验版','浏览全科目录与题干预览，认领拍卷诊断。',0,NULL,0,'free','all','free',0,0,'',
    '["全科目录和题干预览","认领拍卷诊断"]',1),
  ('senior_single','高中单科爆破卡','按所选高中学科集中攻克高频母题。',90,NULL,10,'senior_single','senior','single_subject',90,10,'高频单科提分',
    '["该科全量母题 4+2 解析","靶向消红灯","DeepTutor 拍照答疑","Word 讲义与《避坑手册》导出"]',1),
  ('junior_single','中考单科爆破卡','按所选初中学科使用对应全套消灯训练。',90,NULL,20,'junior_single','junior','single_subject',90,20,'',
    '["360 道压轴母题","原图 SVG 讲义","该科全套消灯与讲义下载"]',1),
  ('art_single','艺考单科爆破卡','按所选艺考文化课学科补齐短板，屏蔽偏难压轴题。',90,NULL,30,'art_single','art','single_subject',90,30,'艺考文化课专用',
    '["低起点专项训练包","高频红灯靶向清零"]',1),
  ('term','全科靶向消灯卡','解锁对应学段全科题库、四色灯盘和讲义。',180,NULL,40,'all_subject_term','all','all_subjects',180,40,'',
    '["对应学段全科题库解析","全科四色灯盘消灯","全科讲义导出"]',1),
  ('exam','全脱产 / 冲刺全包卡','对应学段全科无限消灯，衔接面授与家长督学。',120,NULL,50,'sprint_vip','all','full_sprint',120,50,'含1对1面授派单',
    '["全科无限消灯","1对1 面授派单与 2h 面授攻坚讲义","阶段模考精准计分","家长周报督学"]',1)
ON CONFLICT(plan_id) DO UPDATE SET
  title=excluded.title, description=excluded.description, display_order=excluded.display_order,
  plan_code=excluded.plan_code, track_band=excluded.track_band, scope_type=excluded.scope_type,
  default_days=membership_plans.duration_days, sort_order=excluded.sort_order,
  badge_text=excluded.badge_text, features_json=excluded.features_json, is_active=membership_plans.active
WHERE membership_plans.plan_code IS NULL;

UPDATE membership_plans SET description='按所选高中学科集中攻克高频母题。' WHERE plan_code='senior_single' AND description='锁定一门高中学科，集中攻克高频母题。';
UPDATE membership_plans SET description='按所选初中学科使用对应全套消灯训练。' WHERE plan_code='junior_single' AND description='锁定一门初中学科，使用该科全套消灯训练。';
UPDATE membership_plans SET description='按所选艺考文化课学科补齐短板，屏蔽偏难压轴题。' WHERE plan_code='art_single' AND description='锁定一门艺考文化课短板，屏蔽偏难压轴题。';

UPDATE activation_codes AS c SET
  plan_code=p.plan_code, scope_type=p.scope_type, allowed_band=p.track_band
FROM membership_plans p WHERE p.plan_id=c.plan_id AND c.plan_code IS NULL;
UPDATE user_subscriptions AS s SET
  plan_code=p.plan_code, scope_type=p.scope_type, allowed_band=p.track_band
FROM membership_plans p WHERE p.plan_id=s.plan_id AND s.plan_code IS NULL;
UPDATE membership_opening_requests AS r SET
  plan_code=p.plan_code, scope_type=p.scope_type, allowed_band=p.track_band
FROM membership_plans p WHERE p.plan_id=r.plan_id AND r.plan_code IS NULL;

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
