-- Named legacy accounts keep their original account IDs and learning profile IDs.
INSERT INTO users (student_id,id,username,password_hash,role,display_name,grade_band,status,created_at,updated_at,
                   membership_status,membership_expires_at)
SELECT COALESCE(a.student_id,a.account_id),a.account_id,a.login_name,'legacy-sha256:' || a.credential_hash,a.role,
  a.display_name,
  CASE WHEN a.role<>'student' THEN NULL WHEN u.user_scene IN ('art_full','full_time') THEN 'art'
       WHEN p.stage='junior' THEN 'junior' ELSE 'senior' END,
  CASE a.active WHEN 1 THEN 'active' ELSE 'disabled' END,a.created_at,a.updated_at,
  CASE WHEN a.role='student' AND p.member_level NOT IN ('guest','free','trial') THEN
    CASE WHEN julianday(p.expire_at)<=julianday('now') THEN 'archived' ELSE 'active' END ELSE 'free' END,
  strftime('%Y-%m-%dT%H:%M:%fZ',p.expire_at)
FROM rbac_accounts a LEFT JOIN student_profiles p ON p.student_id=a.student_id LEFT JOIN users u ON u.student_id=a.student_id
WHERE 1 ON CONFLICT(student_id) DO UPDATE SET id=excluded.id,username=excluded.username,
  password_hash=excluded.password_hash,role=excluded.role,display_name=excluded.display_name,grade_band=excluded.grade_band,
  status=excluded.status,created_at=excluded.created_at,membership_status=excluded.membership_status,
  membership_expires_at=excluded.membership_expires_at WHERE users.id IS NULL;

INSERT INTO parent_student_links (id,parent_id,student_id,bind_code,relation_label,created_at)
SELECT 'legacy_' || s.id,l.parent_account_id,s.id,upper(hex(randomblob(3))),'家长',l.updated_at
FROM rbac_student_links l JOIN users s ON s.student_id=l.student_id AND s.role='student'
JOIN users g ON g.id=l.parent_account_id AND g.role='parent'
WHERE NOT EXISTS (SELECT 1 FROM parent_student_links p WHERE p.parent_id=g.id AND p.student_id=s.id)
ON CONFLICT DO NOTHING;

INSERT INTO teacher_student_assignments (id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
SELECT 'legacy_' || s.id || '_' || subject.value,t.id,s.id,subject.value,'active',t.id,l.updated_at
FROM rbac_student_links l JOIN users s ON s.student_id=l.student_id AND s.role='student'
JOIN users t ON t.id=l.teacher_account_id AND t.role='teacher'
JOIN json_each(CASE WHEN json_valid(s.subject_keys_json) AND json_array_length(s.subject_keys_json)>0
  THEN s.subject_keys_json WHEN s.user_scene IN ('junior_burst','senior_burst') THEN '["math"]'
  WHEN s.grade_band='junior' THEN '["cn","math","en","phys","chem"]'
  ELSE '["cn","math","en","phys","chem","bio","politics","hist","geo"]' END) subject
WHERE subject.value IN ('cn','math','en','phys','chem','bio','politics','hist','geo')
ON CONFLICT(teacher_id,student_id,subject_key) DO NOTHING;
