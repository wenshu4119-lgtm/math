import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { artStudyAnchorDate, getArtCycle } from './art-study-cycle.mjs';

export const ADMIN_STUDENT_ID = /^[A-Za-z0-9_.-]{2,64}$/;
export const MANAGED_ACCESS_CODE = /^[A-Za-z0-9_-]{12,64}$/;

const CORE = ['cn', 'math', 'en'];
const PRIMARY = ['hist', 'phys'];
const OPTIONS = ['geo', 'politics', 'chem', 'bio'];
const SHORT_NAMES = { hist: '史', phys: '物', geo: '地', politics: '政', chem: '化', bio: '生' };
const PROFILE_FIELDS = ['name', 'note', 'subject_keys', 'start_date', 'baseline_score', 'target_score',
  'access_code', 'regenerate_access_code', 'access_code_expires_at', 'expires_at'];
const ART_GRANTS = `s.account_id IN (
    SELECT id FROM users WHERE student_id=?1 AND role='student'
    UNION SELECT account_id FROM rbac_accounts WHERE student_id=?1 AND role='student'
  ) AND s.revoked_at IS NULL AND COALESCE(s.allowed_band,p.track_band,'all') IN ('art','all')`;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function parseSubjects(raw) {
  try { const keys = JSON.parse(raw); return Array.isArray(keys) ? keys : []; }
  catch { return []; }
}

export async function getStudentArtSubjectOverride(db, studentId) {
  try {
    const row = await db.prepare('SELECT art_subjects_json FROM student_admin_settings WHERE student_id=?').bind(studentId).first();
    return row?.art_subjects_json ? parseSubjects(row.art_subjects_json) : null;
  } catch (error) {
    if (/no such table.*student_admin_settings/.test(error.message)) return null;
    throw error;
  }
}

export async function studentAccessHash(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mrxu-managed-student:${code}`));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

export async function resolveManagedLegacyStudent(db, code) {
  // Managed codes authenticate named students through the normal cookie login.
  // The original MXU access-code format also supports records without a named login.
  if (!db || !/^MXU-(?:[A-Z0-9]{4}-){2}[A-Z0-9]{4}$/.test(code)) return null;
  try {
    const row = await db.prepare(`SELECT p.student_id,p.display_alias,p.member_level,p.expire_at
      FROM student_admin_settings a JOIN student_profiles p USING(student_id)
      LEFT JOIN users u USING(student_id)
      WHERE a.access_code_hash=? AND p.access_role='student' AND u.id IS NULL
        AND (a.access_code_expires_at IS NULL OR a.access_code_expires_at>?)
        AND COALESCE(u.status,'active')='active'
        AND NOT EXISTS (SELECT 1 FROM rbac_accounts r WHERE r.student_id=p.student_id AND r.role='student' AND r.active=0)`)
      .bind(await studentAccessHash(code), new Date().toISOString()).first();
    if (!row || (row.expire_at && Date.parse(row.expire_at) <= Date.now())) return null;
    return { role: 'student', studentId: row.student_id, displayName: row.display_alias, memberLevel: row.member_level };
  } catch (error) {
    if (/no such table.*student_admin_settings/.test(error.message)) return null;
    throw error;
  }
}

export async function memberAccessCodeIsCurrent(db, studentId) {
  try {
    const settings = await db.prepare('SELECT access_code_expires_at FROM student_admin_settings WHERE student_id=?').bind(studentId).first();
    return !settings?.access_code_expires_at || settings.access_code_expires_at > new Date().toISOString();
  } catch (error) {
    if (/no such table.*student_admin_settings/.test(error.message)) return true;
    throw error;
  }
}

async function profileRow(db, id) {
  if (!ADMIN_STUDENT_ID.test(id)) fail(400, 'invalid_student_id', '学员编号无效。');
  const { results } = await db.prepare(`SELECT p.student_id,p.display_alias,p.stage,p.sprint_sub_type,p.baseline_score,
      p.target_score_tier,p.required_culture_target,p.member_level,p.expire_at,
      u.id AS account_id,u.display_name,u.grade_band,u.user_scene,u.subject_keys_json,
      a.note,a.start_date,a.access_code_hash,a.access_code_expires_at,a.art_subjects_json,
      x.start_date AS original_start,x.baseline_total_score,x.target_total_score,x.selected_subjects_json,
      (SELECT start_date FROM art_120d_enrollments WHERE student_id=p.student_id) AS start_120d,
      (SELECT start_date FROM art_100d_enrollments WHERE student_id=p.student_id) AS start_100d,
      (SELECT json_extract(target_id,'$.remark') FROM account_audit_log
        WHERE action='student_direct_granted' AND json_valid(target_id) AND json_extract(target_id,'$.accountId')=u.id
        ORDER BY created_at DESC LIMIT 1) AS original_note,
      (SELECT code FROM member_activation_codes WHERE redeemed_by_student_id=p.student_id AND status='redeemed'
        ORDER BY redeemed_at DESC LIMIT 1) AS original_access_code
    FROM student_profiles p LEFT JOIN users u USING(student_id) LEFT JOIN student_admin_settings a USING(student_id)
    LEFT JOIN art_student_profiles x ON x.profile_id=(SELECT profile_id FROM art_student_profiles
      WHERE student_id=p.student_id AND is_demo=0 ORDER BY updated_at DESC,profile_id DESC LIMIT 1)
    WHERE (p.student_id=?1 OR u.id=?1 OR EXISTS (SELECT 1 FROM rbac_accounts r
      WHERE r.account_id=?1 AND r.student_id=p.student_id AND r.role='student'))
      AND p.access_role='student' AND (u.role IS NULL OR u.role='student')
      AND NOT EXISTS (SELECT 1 FROM rbac_accounts r WHERE r.student_id=p.student_id AND r.role<>'student')
    LIMIT 2`).bind(id).all();
  if (results.length > 1) fail(409, 'student_id_conflict', '学员编号存在冲突，请刷新后重试。');
  const [row] = results;
  if (!row) fail(404, 'student_account_not_found', '未找到该学员。');
  return row;
}

function isArt(row) {
  return row.grade_band === 'art' || row.sprint_sub_type === 'gaokao_art' ||
    row.stage === 'art_culture' || ['art_full', 'full_time'].includes(row.user_scene) || Boolean(row.original_start);
}

function fullCard(db, sid) {
  return db.prepare(`SELECT MAX(s.expires_at) AS expires_at,COUNT(*) AS count
    FROM user_subscriptions s JOIN membership_plans p USING(plan_id)
    WHERE ${ART_GRANTS} AND COALESCE(s.scope_type,p.scope_type)='full_sprint'`).bind(sid).first();
}

function checkinDays(db, sid) {
  return db.prepare(`SELECT COUNT(DISTINCT day) AS days FROM (
    SELECT date(graded_on) AS day FROM art_100d_progress WHERE student_id=?1
    UNION ALL SELECT date(graded_on) FROM art_100d_review_progress WHERE student_id=?1
    UNION ALL SELECT date(graded_on) FROM art_120d_progress WHERE student_id=?1
    UNION ALL SELECT day FROM (
      SELECT date(l.verified_at,'+8 hours') AS day FROM art_recitation_logs l
        JOIN art_student_profiles p USING(profile_id) WHERE p.student_id=?1 AND p.is_demo=0
      UNION ALL SELECT date(t.graded_at,'+8 hours') FROM art_daily_tasks t
        JOIN art_student_profiles p USING(profile_id) WHERE p.student_id=?1 AND p.is_demo=0
      UNION ALL SELECT date(rumination_date) FROM rumination_daily_logs WHERE student_id=?1 AND unlocked=1
    )
  )`).bind(sid).first();
}

function expiresOn(expiry) {
  const date = Date.parse(expiry);
  return Number.isFinite(date) ? new Date(date + 8 * 3600000).toISOString().slice(0, 10) : null;
}

async function view(db, row, issuedCode) {
  const sid = row.student_id;
  const art = isArt(row);
  const [cycle, card, checkins] = await Promise.all([
    art ? getArtCycle(db, sid, defaultTodayShanghaiIso()) : null,
    art ? fullCard(db, sid) : null, checkinDays(db, sid)
  ]);
  const subjects = [row.art_subjects_json, row.subject_keys_json, row.selected_subjects_json].map(parseSubjects).find(keys => keys.length);
  const legacyCard = art && row.member_level === 'camp_member';
  return {
    student_id: sid, account_id: row.account_id, is_art: art, has_named_login: Boolean(row.account_id),
    name: row.display_name || row.display_alias, note: row.note ?? row.original_note ?? '',
    subject_keys: subjects || (art ? [...CORE, 'hist', 'geo', 'politics'] : []),
    start_date: row.start_date ?? row.original_start ?? row.start_120d ?? row.start_100d ?? null,
    baseline_score: row.baseline_score ?? row.baseline_total_score ?? null,
    target_score: row.target_total_score ?? row.target_score_tier ?? null,
    access_code: issuedCode ?? (row.access_code_hash ? null : row.original_access_code),
    has_access_code: Boolean(row.access_code_hash || row.original_access_code),
    access_code_expires_at: expiresOn(row.access_code_expires_at),
    art_full_card: Boolean(card?.count || legacyCard), expires_at: expiresOn(card?.expires_at || (legacyCard && row.expire_at)),
    checkin_days: checkins.days, cycle
  };
}

export async function getAdminStudentProfile(db, id) {
  return { ok: true, student: await view(db, await profileRow(db, id)) };
}

function validDate(value, label) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value) || !artStudyAnchorDate(value) ||
      value < '1900-01-01' || value > '9998-12-31') fail(400, 'invalid_date', `请填写有效的${label}。`);
  return value;
}

function validText(value, max, label, required = false) {
  if (typeof value !== 'string' || [...value.trim()].length > max ||
      (required && (!value.trim() || /[\u0000-\u001f\u007f]/.test(value)))) {
    fail(400, 'invalid_student_profile', `请填写有效的${label}（最多 ${max} 个字）。`);
  }
  return value.trim();
}

function validScore(value, max, minimum) {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < minimum || value > max) {
    fail(400, 'invalid_score', `请填写 ${minimum} 至 ${max} 之间的有效分数。`);
  }
  return value;
}

function artSubjects(input) {
  const keys = new Set(Array.isArray(input) ? input : []);
  const chosenPrimary = PRIMARY.filter(key => keys.has(key));
  const chosenOptions = OPTIONS.filter(key => keys.has(key));
  if (!Array.isArray(input) || input.length !== 6 || !CORE.every(key => keys.has(key)) ||
      chosenPrimary.length !== 1 || chosenOptions.length !== 2) {
    fail(400, 'invalid_subject_combination', '语数英为必选，历史和物理二选一，再从地理、政治、化学、生物中选两科。');
  }
  return [...CORE, ...chosenPrimary, ...chosenOptions];
}

function generateCode(named) {
  const hex = Array.from(crypto.getRandomValues(new Uint8Array(named ? 16 : 6)), n => n.toString(16).padStart(2, '0')).join('');
  return named ? `MS-${hex}` : `MXU-${hex.toUpperCase().match(/.{4}/g).join('-')}`;
}

export async function updateAdminStudentProfile(db, id, input) {
  if (Object.keys(input).some(key => !PROFILE_FIELDS.includes(key))) fail(400, 'invalid_student_profile', '提交了无法编辑的学员字段。');
  const row = await profileRow(db, id);
  const sid = row.student_id;
  const has = key => Object.hasOwn(input, key);
  const art = isArt(row);
  const name = has('name') ? validText(input.name, 50, '姓名', true) : null;
  const note = has('note') ? validText(input.note, 300, '备注') : null;
  if (!art && ['subject_keys', 'start_date', 'expires_at'].some(has)) {
    fail(400, 'art_student_required', '艺考选科、开班日期和全包卡有效期适用于艺考学员。');
  }
  const subjects = has('subject_keys') ? artSubjects(input.subject_keys) : null;
  const subjectJson = subjects && JSON.stringify(subjects);
  const startDate = has('start_date') ? validDate(input.start_date, '开班日期') : null;
  const anchor = startDate && artStudyAnchorDate(startDate);
  const maximum = art ? 750 : 1000;
  const baseline = has('baseline_score') ? validScore(input.baseline_score, maximum, 0) : null;
  const target = has('target_score') ? validScore(input.target_score, maximum, 0.5) : null;
  const expiry = has('expires_at') ? `${validDate(input.expires_at, '全包卡有效期')}T15:59:59.999Z` : null;
  const accessExpiryChanged = has('access_code_expires_at');
  const accessExpiry = accessExpiryChanged && input.access_code_expires_at !== null
    ? `${validDate(input.access_code_expires_at, '访问码有效期')}T15:59:59.999Z` : null;
  const legacyCard = art && row.member_level === 'camp_member';
  if (expiry && !(await fullCard(db, sid)).count && !legacyCard) {
    fail(409, 'art_full_card_required', '该学员尚未开通艺考全包卡。');
  }
  if (has('regenerate_access_code') && typeof input.regenerate_access_code !== 'boolean' ||
      input.regenerate_access_code && has('access_code')) fail(400, 'invalid_access_code', '请选择手动填写或重新生成访问码。');
  let code = input.regenerate_access_code ? generateCode(Boolean(row.account_id)) :
    has('access_code') ? validText(input.access_code, 64, '访问码', true) : null;
  if (code && !row.account_id) code = code.toUpperCase();
  if (code && (!MANAGED_ACCESS_CODE.test(code) || !row.account_id && !/^MXU-(?:[A-Z0-9]{4}-){2}[A-Z0-9]{4}$/.test(code))) {
    fail(400, 'invalid_access_code', row.account_id ? '访问码须为 12–64 位字母、数字、连字符或下划线。' : '旧版学员访问码格式为 MXU-XXXX-XXXX-XXXX。');
  }
  if (code && !row.account_id && await db.prepare('SELECT 1 FROM member_activation_codes WHERE code=?').bind(code).first()) {
    fail(409, 'access_code_taken', '该访问码已被使用，请换一个。');
  }
  if (!accessExpiryChanged && [name, note, subjectJson, startDate, baseline, target, expiry, code].every(value => value === null)) {
    return { ok: true, student: await view(db, row) };
  }

  const statements = [db.prepare(`UPDATE student_profiles SET display_alias=COALESCE(?2,display_alias),
    baseline_score=COALESCE(?3,baseline_score),target_score_tier=COALESCE(?4,target_score_tier),
    required_culture_target=COALESCE(?5,required_culture_target),expire_at=COALESCE(?6,expire_at),
    subject_track=COALESCE(?7,subject_track),updated_at=datetime('now')
    WHERE student_id=?1 AND access_role='student'`)
    .bind(sid, name, baseline, target, art ? target : null, legacyCard ? expiry : null,
      subjects ? (subjects.includes('phys') ? '物理类' : '历史类') : null),
  db.prepare(`INSERT INTO student_admin_settings(student_id,note,start_date,access_code_hash,art_subjects_json,access_code_expires_at)
    SELECT ?1,?2,?3,?4,?5,?6 WHERE EXISTS(SELECT 1 FROM student_profiles WHERE student_id=?1 AND access_role='student')
    ON CONFLICT(student_id) DO UPDATE SET note=COALESCE(excluded.note,note),start_date=COALESCE(excluded.start_date,start_date),
      access_code_hash=COALESCE(excluded.access_code_hash,access_code_hash),art_subjects_json=COALESCE(excluded.art_subjects_json,art_subjects_json),
      access_code_expires_at=CASE WHEN ?7 THEN excluded.access_code_expires_at ELSE access_code_expires_at END`)
    .bind(sid, note, startDate, code ? await studentAccessHash(code) : null, subjectJson, accessExpiry, accessExpiryChanged ? 1 : 0)];
  if (name) statements.push(
    db.prepare("UPDATE users SET display_name=?,updated_at=datetime('now') WHERE student_id=? AND role='student'").bind(name, sid),
    db.prepare("UPDATE rbac_accounts SET display_name=?,updated_at=datetime('now') WHERE student_id=? AND role='student'").bind(name, sid));
  if (subjectJson) statements.push(db.prepare(`INSERT INTO users(student_id,user_scene,subject_keys_json)
    SELECT student_id,'art_full',?2 FROM student_profiles WHERE student_id=?1 AND access_role='student'
    ON CONFLICT(student_id) DO UPDATE SET subject_keys_json=excluded.subject_keys_json,updated_at=datetime('now')
    WHERE users.role IS NULL OR users.role='student'`).bind(sid, subjectJson));
  if (startDate) statements.push(db.prepare(`UPDATE art_daily_tasks AS t
    SET task_date=date(t.task_date,printf('%+d days',julianday(?2)-julianday(p.start_date))),updated_at=datetime('now')
    FROM art_student_profiles p WHERE p.profile_id=t.profile_id AND p.student_id=?1 AND p.is_demo=0
      AND t.status='pending' AND t.graded_at IS NULL AND t.printed_at IS NULL AND t.lectured_at IS NULL
      AND p.start_date<>?2`).bind(sid, startDate));
  if (art && (name || anchor || subjectJson || baseline !== null || target !== null)) statements.push(db.prepare(`UPDATE art_student_profiles
    SET display_name=COALESCE(?2,display_name),selected_subjects_json=COALESCE(?3,selected_subjects_json),
      subject_combo=COALESCE(?4,subject_combo),baseline_total_score=COALESCE(?5,baseline_total_score),
      target_total_score=COALESCE(?6,target_total_score),current_target_score=COALESCE(?6,current_target_score),
      end_date=COALESCE(date(?7,printf('%+d days',julianday(end_date)-julianday(start_date))),end_date),
      start_date=COALESCE(?7,start_date),updated_at=datetime('now') WHERE student_id=?1 AND is_demo=0`)
    .bind(sid, name, subjectJson, subjects ? subjects.slice(3).map(key => SHORT_NAMES[key]).join('') : null, baseline, target, startDate));
  if (anchor) for (const table of ['art_100d_enrollments', 'art_120d_enrollments']) {
    statements.push(db.prepare(`INSERT INTO ${table}(student_id,start_date)
      SELECT student_id,?2 FROM student_profiles WHERE student_id=?1 AND access_role='student'
      ON CONFLICT(student_id) DO UPDATE SET start_date=excluded.start_date`).bind(sid, anchor));
  }
  if (subjectJson || expiry) statements.push(db.prepare(`UPDATE user_subscriptions SET
    allowed_subject=COALESCE(?2,allowed_subject),expires_at=CASE WHEN ?3 IS NOT NULL AND subscription_id IN (
      SELECT s.subscription_id FROM user_subscriptions s JOIN membership_plans p USING(plan_id)
      WHERE ${ART_GRANTS} AND COALESCE(s.scope_type,p.scope_type)='full_sprint'
    ) THEN ?3 ELSE expires_at END
    WHERE subscription_id IN (SELECT s.subscription_id FROM user_subscriptions s JOIN membership_plans p USING(plan_id)
      WHERE ${ART_GRANTS} AND (COALESCE(s.scope_type,p.scope_type)='full_sprint'
        OR (?2 IS NOT NULL AND COALESCE(s.scope_type,p.scope_type)='all_subjects')))`)
    .bind(sid, subjectJson, expiry));
  if (code) statements.push(db.prepare(`UPDATE member_activation_codes SET status='revoked'
    WHERE redeemed_by_student_id=? AND status='redeemed'`).bind(sid));
  if (row.account_id && (code || accessExpiry)) statements.push(db.prepare(`DELETE FROM account_sessions
    WHERE account_id=? AND managed_student_code=1`).bind(row.account_id));

  try {
    const [profile] = await db.batch(statements);
    if (!profile.meta?.changes) fail(409, 'student_profile_changed', '学员档案已变化，请刷新后重试。');
  } catch (error) {
    if (/UNIQUE constraint failed: student_admin_settings\.access_code_hash/.test(error.message)) {
      fail(409, 'access_code_taken', '该访问码已被使用，请换一个。');
    }
    throw error;
  }
  return { ok: true, student: await view(db, await profileRow(db, sid), code) };
}
