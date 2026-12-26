import {issueBatch} from './src/activation-batches.mjs';
import {assignmentImpact,validateLead,intakeWrites,scheduleHints} from './src/staff-intake.mjs';
import {handoverEnabled} from './src/cockpit-live/handover.mjs';
import { linkTrialStatements } from './src/trial-ownership.mjs';
import { validPassword, passwordHint } from './public/shared/password-policy.mjs';
import { configureLearnerCategory, LEARNER_CATEGORIES, sceneAccount, sceneCategory } from './scene-routing.mjs';
import { prepareInitialStudyPlan } from './dynamic-plan-store.mjs';
import { directMembershipSubjects, listDirectMembershipSubscriptions, prepareDirectMembership } from './src/membership-api.mjs';
import { MANAGED_ACCESS_CODE, studentAccessHash } from './src/admin-student-profile.mjs';

const ROLES = ['admin', 'teacher', 'student', 'parent'];
const GRADES = ['junior', 'senior', 'art'];
const REGISTRATION_GRADES = Object.freeze({ junior: ['初一', '初二', '初三'], senior: ['高一', '高二', '高三', '复读'], art: ['高一', '高二', '高三', '复读'] });
const SUBJECTS = ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'];
export const SESSION_AGE_SECONDS = 60 * 60 * 24 * 14;
const PASSWORD_ITERATIONS = 100_000;
const ENCODER = new TextEncoder();
const ID = /^acct_[a-f0-9]{32}$/;
const TOKEN = /^[a-f0-9]{64}$/;
const BIND_CODE = /^[A-Z0-9]{6}$/;
const ACTIVATE_CODE = /^MX-[0-9A-F]{24}$/;
const PHONE = /^1[3-9]\d{9}$/;
const USERNAME = /^[a-z0-9][a-z0-9_.-]{2,47}$/;
const MEMBERSHIP_PLANS = Object.freeze({ term: '学期靶向消灯卡', exam: '中高考冲刺全包卡' });

const accountFields = `id, student_id, role, username, phone, display_name, status, grade_band, created_by,
  membership_status, membership_expires_at, created_at, updated_at, teaching_subjects_json, bind_code`;
const accountSql = `SELECT ${accountFields} FROM users`;

const scopedStudentSelect = `SELECT p.student_id,p.display_alias,p.stage,p.target_score_tier,u.id,u.grade_band,
  u.membership_status,u.membership_expires_at,u.user_scene,u.subject_keys_json,
  json_extract(CASE WHEN json_valid(p.workspace_state_json) THEN p.workspace_state_json ELSE '{}' END,
    '$.v2State.goalPlanning.targetScore') AS goal_target`;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function text(value) { return typeof value === 'string' ? value.trim() : ''; }
function now() { return new Date().toISOString(); }
function newId(prefix) { return prefix + crypto.randomUUID().replaceAll('-', ''); }
function hex(bytes) { return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join(''); }
function randomHex(size) { return hex(crypto.getRandomValues(new Uint8Array(size))); }
function changes(result) { return Number(result?.meta?.changes || 0); }
function uniqueViolation(error) { return /UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(error?.message || ''); }
function bindingCollision(error) {
  return /family_bind_code_reserved|users\.bind_code|parent_student_links\.bind_code/i.test(error?.message || '');
}

async function hash(value) {
  return hex(new Uint8Array(await crypto.subtle.digest('SHA-256', ENCODER.encode(value))));
}

async function passwordDigest(password, salt, hexSalt = false) {
  const key = await crypto.subtle.importKey('raw', ENCODER.encode(password), 'PBKDF2', false, ['deriveBits']);
  const bytes = hexSalt ? Uint8Array.from(salt.match(/../g), byte => Number.parseInt(byte, 16)) : ENCODER.encode(salt);
  const value = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: bytes,
    iterations: PASSWORD_ITERATIONS }, key, 256);
  return hex(new Uint8Array(value));
}

async function newPassword(value) {
  if (!validPassword(value)) fail(400, 'invalid_password', passwordHint);
  const salt = randomHex(16);
  return `pbkdf2-sha256:${salt}:${await passwordDigest(value, salt)}`;
}

function equalHash(left, right) {
  let difference = left.length ^ right.length;
  for (let index = 0; index < left.length; index++) difference |= left.charCodeAt(index) ^ right.charCodeAt(index);
  return difference === 0;
}

async function passwordMatches(password, encoded) {
  const [, scheme, salt, digest] = /^(pbkdf2-sha256|pbkdf2-hex-salt):([a-f0-9]{32}):([a-f0-9]{64})$/.exec(encoded || '') || [];
  const legacy = /^legacy-sha256:([a-f0-9]{64})$/.exec(encoded || '');
  const derived = await passwordDigest(password, salt || '00000000000000000000000000000000', scheme === 'pbkdf2-hex-salt');
  if (legacy) return equalHash(await hash(`mrxu-account-v1:${password}`), legacy[1]);
  return Boolean(digest && equalHash(derived, digest));
}

function normalizedPhone(value) { return text(value).replace(/^(?:\+86|0086)[ -]?/, ''); }

function normalizeAccount(input) {
  const phone = normalizedPhone(input.phone);
  const supplied = text(input.username ?? input.loginName ?? input.account).toLowerCase();
  const username = supplied ? normalizedPhone(supplied) : phone;
  const displayName = text(input.displayName || input.name) || username;
  if (!USERNAME.test(username) || (phone && !PHONE.test(phone)) || [...displayName].length > 50 || /[\u0000-\u001f\u007f]/.test(displayName)) {
    fail(400, 'invalid_account_name', '请输入有效的手机号或 3 至 48 位登录账号，姓名最多 50 个字符。');
  }
  if (PHONE.test(username) && phone && phone !== username) fail(400, 'invalid_phone', '登录手机号与联系手机号不一致。');
  return { username, phone: phone || (PHONE.test(username) ? username : null), displayName };
}

function bindingCode() {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let code;
  do {
    code = '';
    while (code.length < 6) {
      const bytes = crypto.getRandomValues(new Uint8Array(8));
      for (const byte of bytes) if (byte < 252 && code.length < 6) code += alphabet[byte % alphabet.length];
    }
  } while (!/[A-Z]/.test(code) || !/\d/.test(code));
  return code;
}

function currentMembership(row, time = now()) {
  if (row.membership_status === 'active' && row.membership_expires_at && row.membership_expires_at <= time) return 'archived';
  return row.membership_status || 'free';
}

async function subscriptionExpiries(db, accountIds) {
  if (!accountIds.length) return new Map();
  try {
    const { results = [] } = await db.prepare(`SELECT s.account_id,MAX(s.expires_at) AS expires_at
      FROM user_subscriptions s JOIN membership_plans p ON p.plan_id=s.plan_id
      WHERE s.account_id IN (SELECT value FROM json_each(?)) AND s.expires_at>? AND s.revoked_at IS NULL
        AND COALESCE(s.scope_type,p.scope_type,'all_subjects')<>'free' GROUP BY s.account_id`)
      .bind(JSON.stringify(accountIds), now()).all();
    return new Map(results.map(row => [row.account_id, row.expires_at]));
  } catch (error) {
    if (/no such (?:table|column).*\b(?:user_subscriptions|revoked_at|scope_type)\b/i.test(error.message)) return new Map();
    throw error;
  }
}

function withSubscriptionExpiry(row, expiries) {
  const expiry = expiries.get(row.id);
  if (!expiry || (row.membership_status === 'active' && (!row.membership_expires_at || row.membership_expires_at >= expiry))) return row;
  return { ...row, membership_status: 'active', membership_expires_at: expiry };
}

export function unifiedIdentity(row) {
  const membershipStatus = currentMembership(row);
  return { sessionAccount: true, accountId: row.id, studentId: row.role === 'admin' ? 'admin' : row.student_id,
    role: row.role === 'teacher' && row.student_id?.startsWith('mkt_') ? 'market' : row.role,
    loginName: row.username, username: row.username, displayName: row.display_name,
    gradeBand: row.grade_band, membershipStatus, membershipExpiresAt: row.membership_expires_at,
    memberLevel: membershipStatus === 'active' ? 'member' : 'guest' };
}

function publicAccount(row) {
  const { accountId, studentId, role, username, loginName, displayName, membershipStatus, membershipExpiresAt, gradeBand } = unifiedIdentity(row);
  return { accountId, studentId: role === 'student' ? studentId : '', role, username, loginName, displayName,
    membershipStatus, membershipExpiresAt, gradeBand, phone: row.phone, status: row.status, active: row.status === 'active',
    subjectKeys: JSON.parse(row.teaching_subjects_json || '[]'), createdAt: row.created_at, updatedAt: row.updated_at,
    ...(role === 'student' ? { familyBindCode: row.bind_code || null } : {}) };
}

function requireActor(actor, roles) {
  if (!actor?.sessionAccount || !ID.test(actor.accountId || '') || !roles.includes(actor.role)) {
    fail(403, 'role_required', '当前账号无权执行此操作。');
  }
}

export async function readUnifiedRoleStudents(db, actor, role, studentId = '', subjectKey = '') {
  requireActor(actor, [role]);
  if (!['teacher','parent'].includes(role)) fail(403, 'role_required', '当前账号无权访问此工作台。');
  const teacher = role === 'teacher';
  const relationship = teacher
    ? `FROM teacher_student_assignments l JOIN users a ON a.id=l.teacher_id WHERE l.status='active'`
    : `FROM parent_student_links l JOIN users a ON a.id=l.parent_id WHERE 1`;
  const scoped = `SELECT l.student_id,${teacher ? 'json_group_array(l.subject_key)' : "'[]'"} AS assigned_subjects
    ${relationship} AND a.id=?1 AND a.role=?2 AND a.status='active'
    ${teacher ? 'AND (?4=\'\' OR l.subject_key=?4)' : ''} GROUP BY l.student_id`;
  const { results = [] } = await db.prepare(`${scopedStudentSelect},link.assigned_subjects FROM (${scoped}) link
    JOIN users u ON u.id=link.student_id AND u.role='student' AND u.status='active'
    JOIN student_profiles p ON p.student_id=u.student_id
    WHERE (?3='' OR p.student_id=?3) ORDER BY p.display_alias,p.student_id`)
    .bind(actor.accountId, role, studentId, ...(teacher ? [subjectKey] : [])).all();
  const expiries = await subscriptionExpiries(db, results.map(row => row.id));
  return results.map(item => {
    const row = withSubscriptionExpiry(item, expiries);
    const assignedSubjectKeys = JSON.parse(row.assigned_subjects);
    const account = sceneAccount(row);
    return { ...account, accountId: row.id, displayAlias: row.display_alias, gradeBand: row.grade_band,
      membershipStatus: currentMembership(row), membershipExpiresAt: row.membership_expires_at,
      ...(teacher ? { subjectKeys: assignedSubjectKeys, assignedSubjectKeys, allowedSubjectKeys: assignedSubjectKeys } : {}) };
  });
}

export function teacherAssignmentExistsSql(student, subject) {
  return `EXISTS (SELECT 1 FROM teacher_student_assignments assignment
    JOIN users teacher ON teacher.id=assignment.teacher_id AND teacher.role='teacher' AND teacher.status='active'
    JOIN users student ON student.id=assignment.student_id AND student.role='student' AND student.status='active'
    WHERE assignment.teacher_id=? AND assignment.status='active' AND student.student_id=${student}
      AND assignment.subject_key=${subject})`;
}

async function newSession(db, id, time, expectedPasswordHash, managedHash) {
  const token = randomHex(32);
  const expires = new Date(Date.parse(time) + SESSION_AGE_SECONDS * 1000).toISOString();
  const digest = await hash(`account-session:${token}`);
  const statement = managedHash ? db.prepare(`INSERT INTO account_sessions(token_hash,account_id,expires_at,managed_student_code)
    SELECT ?,u.id,MIN(?,COALESCE(a.access_code_expires_at,?)),1 FROM users u JOIN student_admin_settings a USING(student_id)
    WHERE u.id=? AND u.status='active' AND u.role='student' AND a.access_code_hash=?
      AND (a.access_code_expires_at IS NULL OR a.access_code_expires_at>?)`)
    .bind(digest, expires, expires, id, managedHash, time) : expectedPasswordHash
    ? db.prepare(`INSERT INTO account_sessions(token_hash,account_id,expires_at)
      SELECT ?,id,? FROM users WHERE id=? AND status='active' AND password_hash=?`).bind(digest, expires, id, expectedPasswordHash)
    : db.prepare('INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES(?,?,?)').bind(digest, id, expires);
  return { token, statement };
}

export async function archiveExpiredMemberships(db) {
  const time = now();
  await db.batch([
    db.prepare(`UPDATE users SET membership_status='archived',updated_at=?
      WHERE membership_status='active' AND membership_expires_at<=?`).bind(time, time),
    db.prepare('DELETE FROM account_sessions WHERE expires_at<=?').bind(time)
  ]);
}

async function archiveIfExpired(db, row, time) {
  if (row.membership_status !== 'active' || currentMembership(row, time) !== 'archived') return row;
  const updated = await db.prepare(`UPDATE users SET membership_status='archived',updated_at=?
    WHERE id=? AND membership_status='active' AND membership_expires_at<=? RETURNING ${accountFields}`).bind(time, row.id, time).first();
  return updated || await db.prepare(`${accountSql} WHERE id=?`).bind(row.id).first();
}

export async function resolveAccountSession(db, token, { readOnly = false } = {}) {
  if (!db || !TOKEN.test(token || '')) return null;
  const time = now();
  const row = await db.prepare(`${accountSql} WHERE status='active' AND role IS NOT NULL
    AND id=(SELECT account_id FROM account_sessions WHERE token_hash=? AND expires_at>?)`)
    .bind(await hash(`account-session:${token}`), time).first();
  return row ? unifiedIdentity(readOnly ? row : await archiveIfExpired(db, row, time)) : null;
}

export async function revokeAccountSession(db, token) {
  if (db && TOKEN.test(token || '')) {
    await db.prepare('DELETE FROM account_sessions WHERE token_hash=?').bind(await hash(`account-session:${token}`)).run();
  }
}

export async function loginAccount(db, input = {}) {
  const key = normalizedPhone(text(input.username) || text(input.account) || text(input.loginName) || input.phone).toLowerCase();
  const password = typeof input.password === 'string' ? input.password : '';
  if (!USERNAME.test(key) || !password || ENCODER.encode(password).length > 256) {
    fail(401, 'invalid_credentials', '账号或密码不正确。');
  }
  const account = await db.prepare(`SELECT ${accountFields},password_hash FROM users
    WHERE username=? COLLATE NOCASE OR phone=? ORDER BY CASE WHEN username=? COLLATE NOCASE THEN 0 ELSE 1 END LIMIT 1`)
    .bind(key, key, key).first();
  const passwordValid = await passwordMatches(password, account?.password_hash);
  let managedHash = null;
  if (!passwordValid && account?.role === 'student' && account.status === 'active' && MANAGED_ACCESS_CODE.test(password)) {
    const hash = await studentAccessHash(password);
    const matching = await db.prepare('SELECT 1 FROM student_admin_settings WHERE student_id=? AND access_code_hash=?')
      .bind(account.student_id, hash).first().catch(error => {
        if (/no such table.*student_admin_settings/.test(error.message)) return null;
        throw error;
      });
    if (matching) managedHash = hash;
  }
  if (passwordValid && account?.status === 'disabled') {
    fail(403, 'account_disabled', '该账号已停用，请联系管理员。');
  }
  if ((!passwordValid && !managedHash) || account?.status !== 'active' || !ROLES.includes(account.role)) {
    fail(401, 'invalid_credentials', '账号或密码不正确。');
  }
  const time = now();
  const session = await newSession(db, account.id, time, account.password_hash, managedHash);
  if (!changes(await session.statement.run())) fail(401, 'invalid_credentials', '账号或密码不正确。');
  return { identity: unifiedIdentity(await archiveIfExpired(db, account, time)), token: session.token };
}

function profileStatement(db, account, time) {
  const junior = account.gradeBand === 'junior';
  return db.prepare(`INSERT INTO student_profiles
    (student_id,display_alias,stage,grade_label,enrollment_category,province,sprint_sub_type,created_at,updated_at)
    VALUES (?,?,?,?,'graduation_sprint','湖北省',?,?,?)`)
    .bind(account.studentId, account.displayName, junior ? 'junior' : 'senior', account.gradeLabel || (junior ? '初中' : '高中'),
      junior ? 'zhongkao' : account.gradeBand === 'art' ? 'gaokao_art' : 'gaokao_culture', time, time);
}

function createAccountStatement(db, account, time) {
  return db.prepare(`INSERT INTO users
    (student_id,id,username,phone,password_hash,role,display_name,grade_band,bind_code,created_by,created_at,updated_at,teaching_subjects_json)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(account.studentId, account.id, account.username, account.phone,
    account.passwordHash, account.role, account.displayName, account.gradeBand || null, account.bindCode || null,
    account.createdBy || null, time, time, JSON.stringify(account.subjectKeys || []));
}

async function diagnosisProof(db, diagnosis) {
  const id = text(diagnosis?.diagId);
  const token = text(diagnosis?.claimToken);
  const suppliedHash = text(diagnosis?.claimTokenHash);
  if (!/^diag_[a-f0-9]{32}$/.test(id) || (!TOKEN.test(token) && !TOKEN.test(suppliedHash))) return null;
  const proof = TOKEN.test(token) ? await hash(`enrollment-claim:${token}`) : suppliedHash;
  const cutoff = new Date(Date.now() - 7 * 864e5).toISOString();
  const row = await db.prepare(`SELECT subdomain FROM exam_photo_diagnoses
    WHERE diag_id=? AND claim_token_hash=? AND claimed_user_id IS NULL AND created_at>=?`).bind(id, proof, cutoff).first();
  return row ? { id, proof, cutoff, gradeBand: row.subdomain } : null;
}

export async function registerAccount(db, input = {}, options = {}) {
  const role = text(input.role);
  if (!['student', 'parent'].includes(role)) fail(403, 'registration_role_forbidden', '公开注册仅支持学生和家长。');
  const artTrial = role === 'student' ? options.artTrial : null;
  const studentForm = input.registrationForm === 'student';
  if (studentForm && role !== 'student') fail(403, 'registration_role_forbidden', '请使用学生账号注册。');
  const gradeLabel = text(input.gradeLabel);
  const requestedBand = text(input.gradeBand);
  const subjectKeys = input.subjectKeys ?? [];
  if (studentForm) {
    if (!text(input.displayName)) fail(400, 'invalid_account_name', '请输入姓名。');
    if (!PHONE.test(text(input.phone))) fail(400, 'invalid_phone', '请输入有效的11位手机号。');
    if (!GRADES.includes(requestedBand) || !REGISTRATION_GRADES[requestedBand].includes(gradeLabel)) {
      fail(400, 'invalid_grade_band', '请选择对应学段与年级。');
    }
    if (!Array.isArray(subjectKeys) || subjectKeys.length > SUBJECTS.length || subjectKeys.some(key => !SUBJECTS.includes(key)) ||
        (requestedBand !== 'senior' && subjectKeys.length)) fail(400, 'invalid_subjects', '请选择高中科目。');
  }
  const profile = studentForm ? { displayName: input.displayName, phone: input.phone } : input;
  const account = { ...normalizeAccount(profile), role, id: newId('acct_'), passwordHash: await newPassword(input.password) };
  const time = now();
  if (role === 'parent' && input.registrationForm === 'parent-bind') {
    // Reject stale codes before registration. /api/parent/bind rechecks the code and grants
    // access only after the guardian has explicitly confirmed the proposed link.
    const code = text(input.bindCode).toUpperCase();
    if (!BIND_CODE.test(code) || !await db.prepare(`SELECT 1 FROM users u
      WHERE u.bind_code=? AND u.role='student' AND u.status='active'
      AND NOT EXISTS (SELECT 1 FROM parent_student_links l WHERE l.bind_code=u.bind_code)`
    ).bind(code).first()) fail(400, 'invalid_bind_code', '家庭绑定码无效或已使用，请登录原家长账号或向教务确认。');
    account.studentId = account.id;
    const session = await newSession(db, account.id, time);
    try {
      await db.batch([createAccountStatement(db, account, time), session.statement]);
    } catch (error) {
      if (uniqueViolation(error)) fail(409, 'account_already_exists', '账号或手机号已注册。');
      throw error;
    }
    const saved = await db.prepare(`${accountSql} WHERE id=?`).bind(account.id).first();
    return { identity: unifiedIdentity(saved), token: session.token };
  }
  const diagnosis = await diagnosisProof(db, options.diagnosis);
  const gradeBand = studentForm ? requestedBand : diagnosis?.gradeBand || text(input.gradeBand || input.from) || 'senior';
  if (!GRADES.includes(gradeBand)) fail(400, 'invalid_grade_band', '请选择初中、高中或艺考文化课。');
  const childName = text(input.childDisplayName ?? input.studentDisplayName) || '我的孩子';
  if ([...childName].length > 50 || /[\u0000-\u001f\u007f]/.test(childName)) fail(400, 'invalid_child_name', '请输入有效的孩子姓名，最多 50 个字符。');
  const childPassword = role === 'parent' ? 'Q7' + randomHex(9) : '';
  const child = role === 'parent'
    ? { id: newId('acct_'), role: 'student', phone: null, displayName: childName,
      passwordHash: await newPassword(childPassword), createdBy: account.id }
    : account;
  child.gradeBand = gradeBand;
  if (studentForm || artTrial) child.gradeLabel = artTrial ? '高三' : gradeLabel;
  child.studentId = newId('stu_');
  if (role === 'parent') account.studentId = account.id;
  const session = await newSession(db, account.id, time);
  for (let attempt = 0; attempt < 5; attempt++) {
    child.bindCode = bindingCode();
    if (role === 'parent') child.username = `stu_${(account.phone || '').slice(-4)}${randomHex(4)}`;
    const statements = role === 'parent' ? [createAccountStatement(db, account, time)] : [];
    statements.push(profileStatement(db, child, time), createAccountStatement(db, child, time), session.statement);
    if (studentForm) statements.push(db.prepare('UPDATE users SET origin_ref=?,subject_keys_json=? WHERE id=?')
      .bind(options.originRef ?? null, JSON.stringify([...new Set(subjectKeys)]), account.id));
    if (artTrial?.early) {
      statements.push(...linkTrialStatements(db,artTrial,account.id),
        db.prepare(`UPDATE users SET origin_ref=(SELECT channel_code FROM guest_trial_sessions WHERE trial_id=?),
          subject_keys_json=? WHERE id=?`).bind(artTrial.trialId,JSON.stringify(artTrial.subjectKeys),account.id));
    } else if (artTrial) {
      statements.push(db.prepare(`UPDATE guest_trial_sessions SET account_id=?,registered_at=?,selected_subjects=?,revision=revision+1,
        progress_json=json_set(progress_json,'$.registeredDay',COALESCE(json_extract(progress_json,'$.lastDay'),1)) WHERE trial_id=?`).bind(account.id, artTrial.now, JSON.stringify(artTrial.selectedSubjects), artTrial.trialId),
      db.prepare(`UPDATE users SET origin_ref=(SELECT channel_code FROM guest_trial_sessions WHERE account_id=?),
        subject_keys_json=? WHERE id=?`).bind(account.id, JSON.stringify(artTrial.subjectKeys), account.id));
    }
    if (role === 'parent') statements.push(db.prepare(`INSERT INTO parent_student_links
      (id,parent_id,student_id,bind_code,relation_label,created_at) VALUES (?,?,?,?,'家长',?)`)
      .bind(newId('link_'), account.id, child.id, child.bindCode, time));
    if (diagnosis) statements.push(db.prepare(`UPDATE exam_photo_diagnoses SET claimed_user_id=?,claimed_at=?
      WHERE diag_id=? AND claim_token_hash=? AND claimed_user_id IS NULL AND created_at>=?`)
      .bind(child.studentId, time, diagnosis.id, diagnosis.proof, diagnosis.cutoff));
    try {
      const results = await db.batch(statements);
      const saved = await db.prepare(`${accountSql} WHERE id=?`).bind(account.id).first();
      return { identity: unifiedIdentity(saved), token: session.token, studentId: child.studentId,
        diagnosisClaimed: Boolean(diagnosis && changes(results.at(-1))),
        ...(role === 'parent' ? { childCredentials: { username: child.username, loginName: child.username,
          password: childPassword, studentId: child.studentId, displayName: child.displayName } } : { bindCode: child.bindCode }) };
    } catch (error) {
      if (!uniqueViolation(error) && !bindingCollision(error)) throw error;
      const duplicate = await db.prepare(`SELECT 1 FROM users WHERE username=? COLLATE NOCASE OR phone=?
        OR username=? COLLATE NOCASE OR phone=?`).bind(account.username, account.phone, account.phone, account.username).first();
      if (duplicate) fail(409, 'account_already_exists', '账号或手机号已注册。');
    }
  }
  fail(503, 'account_creation_retry', '暂时无法生成账号，请稍后重试。');
}

export async function getStudentBindCode(db, actor) {
  requireActor(actor, ['student']);
  const selected = db.prepare("SELECT bind_code FROM users WHERE id=? AND role='student' AND status='active'").bind(actor.accountId);
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const row = await selected.first();
      if (!row) fail(403, 'role_required', '当前账号无权查看绑定码。');
      const bindCode = row.bind_code || (await db.prepare(`UPDATE users SET bind_code=?
        WHERE id=? AND role='student' AND status='active' AND bind_code IS NULL RETURNING bind_code`)
        .bind(bindingCode(), actor.accountId).first())?.bind_code;
      if (!bindCode) continue;
      const linked = await db.prepare('SELECT 1 FROM parent_student_links WHERE student_id=?').bind(actor.accountId).first();
      return { ok: true, bindCode, familyBindCode: bindCode, alreadyLinked: Boolean(linked) };
    } catch (error) { if (!bindingCollision(error)) throw error; }
  }
  fail(503, 'bind_code_retry', '暂时无法生成绑定码，请稍后重试。');
}

export async function resetStudentBindCode(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const accountId = text(input.accountId);
  if (!ID.test(accountId)) fail(400, 'invalid_account_id', '账号编号无效。');
  const expected = input.expectedFamilyBindCode;
  if (expected !== undefined && expected !== null && (typeof expected !== 'string' || !BIND_CODE.test(expected))) {
    fail(400, 'invalid_bind_code', '当前绑定码格式不正确，请刷新列表。');
  }
  const selected = db.prepare("SELECT student_id,bind_code,status FROM users WHERE id=? AND role='student'").bind(accountId);
  const student = await selected.first();
  if (!student) fail(404, 'student_account_not_found', '未找到该学员。');
  if (student.status !== 'active') fail(409, 'student_account_inactive', '请先启用学员账号。');
  if (expected !== undefined && expected !== student.bind_code) {
    fail(409, 'family_bind_code_changed', '绑定码状态已变化，请刷新后重试。');
  }
  for (let attempt = 0; attempt < 5; attempt++) {
    const code = bindingCode();
    if (code === student.bind_code) continue;
    const time = now();
    try {
      const [update] = await db.batch([
        db.prepare(`UPDATE users SET bind_code=?,updated_at=? WHERE id=? AND role='student' AND status='active' AND bind_code IS ?`)
          .bind(code,time,accountId,student.bind_code),
        db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
          SELECT ?,?,'family_bind_code_reset',?,? WHERE changes()=1`)
          .bind(newId('audit_'),actor.accountId,accountId,time)
      ]);
      if (!changes(update)) fail(409, 'family_bind_code_changed', '绑定码状态已变化，请刷新后重试。');
      return { ok: true, accountId, studentId: student.student_id, familyBindCode: code, bindCode: code };
    } catch (error) { if (!bindingCollision(error)) throw error; }
  }
  fail(503, 'bind_code_retry', '暂时无法生成绑定码，请稍后重试。');
}

export async function bindFamilyStudent(db, actor, input = {}) {
  requireActor(actor, ['parent']);
  const code = text(input?.bindCode || input?.code).toUpperCase();
  const label = text(input?.relationLabel) || '家长';
  if (!BIND_CODE.test(code) || [...label].length > 30) fail(400, 'invalid_bind_code', '请输入六位字母或数字绑定码。');
  const row = await db.prepare(`INSERT INTO parent_student_links(id,parent_id,student_id,bind_code,relation_label,created_at)
    SELECT ?,g.id,s.id,?,?,? FROM users g JOIN users s ON s.bind_code=?
    WHERE g.id=? AND g.role='parent' AND g.status='active' AND s.role='student' AND s.status='active'
    ON CONFLICT DO NOTHING RETURNING student_id`).bind(newId('link_'), code, label, now(), code, actor.accountId).first();
  const matched = row || await db.prepare(`SELECT l.student_id FROM parent_student_links l
    JOIN users s ON s.id=l.student_id AND s.bind_code=? AND s.role='student' AND s.status='active'
    WHERE l.parent_id=?`).bind(code, actor.accountId).first();
  if (!matched) fail(404, 'bind_code_unavailable', '该绑定码不可用，请向孩子确认。');
  const student = await db.prepare(`${accountSql} WHERE id=?`).bind(matched.student_id).first();
  return { ok: true, student: { studentId: student.student_id, displayName: student.display_name, gradeBand: student.grade_band,
    membershipStatus: currentMembership(student) } };
}

const familyScope = `WITH actor AS (SELECT id,role FROM users WHERE id=?1 AND status='active' AND role IN ('parent','student')),
  parents AS (SELECT id FROM actor WHERE role='parent' UNION SELECT l.parent_id FROM parent_student_links l
    JOIN actor a ON a.role='student' AND a.id=l.student_id JOIN users g ON g.id=l.parent_id AND g.status='active'),
  students AS (SELECT id FROM actor WHERE role='student' UNION SELECT l.student_id FROM parent_student_links l JOIN parents g ON g.id=l.parent_id),
  family AS (SELECT id FROM parents UNION SELECT id FROM students)`;

export async function activateMembership(db, actor, input = {}) {
  requireActor(actor, ['parent', 'student']);
  const code = text(input?.code).toUpperCase();
  const studentId = text(input?.studentId);
  if (!ACTIVATE_CODE.test(code)) fail(400, 'invalid_activation_code', '请输入有效的会员激活码。');
  const codeHash = await hash(`membership-activation:${code}`);
  const redemptionId = newId('redeem_');
  const time = now();
  const beneficiary = actor.role === 'student' ? actor.studentId : studentId;
  if (actor.role === 'student' && studentId && studentId !== actor.studentId) fail(403, 'student_not_assigned', '当前账号无权操作此学员。');
  if (beneficiary) {
    const student = await db.prepare(`${familyScope} SELECT 1 FROM users u JOIN students s ON s.id=u.id
      WHERE u.student_id=?2 AND u.role='student' AND u.status='active'`).bind(actor.accountId, beneficiary).first();
    if (!student) fail(403, 'student_not_assigned', '当前账号无权操作此学员。');
  }
  const redeem = db.prepare(`${familyScope} UPDATE activation_codes SET status='used',used_at=?2,redemption_id=?3,
    used_by_parent_id=(SELECT id FROM parents ORDER BY id LIMIT 1),
    used_by_student_id=(SELECT u.id FROM users u JOIN students s ON s.id=u.id WHERE u.status='active'
      AND (?5='' OR u.student_id=?5) ORDER BY u.created_at,u.id LIMIT 1)
    WHERE code=?4 AND status='unused' AND EXISTS (SELECT 1 FROM actor)
      AND (?5='' OR EXISTS (SELECT 1 FROM users u JOIN students s ON s.id=u.id WHERE u.student_id=?5 AND u.status='active'))`)
    .bind(actor.accountId, time, redemptionId, codeHash, beneficiary);
  const grant = db.prepare(`${familyScope},
    renewal AS (SELECT strftime('%Y-%m-%dT%H:%M:%fZ', MAX(?2,COALESCE(
      (SELECT MAX(u.membership_expires_at) FROM users u JOIN family f ON f.id=u.id WHERE u.membership_status='active'),?2)),
      '+' || c.duration_days || ' days') AS expires FROM activation_codes c WHERE c.redemption_id=?3)
    UPDATE users SET membership_status='active',updated_at=?2,
      membership_expires_at=CASE WHEN membership_status='active' AND membership_expires_at IS NULL THEN NULL
        ELSE (SELECT expires FROM renewal) END
    WHERE id IN (SELECT id FROM family) AND EXISTS (SELECT 1 FROM renewal)`)
    .bind(actor.accountId, time, redemptionId);
  const [result] = await db.batch([redeem, grant,
    db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
      SELECT ?,?,'membership_activated',code_suffix,? FROM activation_codes WHERE redemption_id=?`)
      .bind(newId('audit_'), actor.accountId, time, redemptionId)]);
  if (!changes(result)) fail(409, 'activation_code_unavailable', '该激活码不可用，或已经核销。');
  const { results = [] } = await db.prepare(`${familyScope} SELECT u.* FROM users u JOIN family f ON f.id=u.id`)
    .bind(actor.accountId).all();
  const account = results.find(row => row.id === actor.accountId);
  return { ok: true, membershipStatus: 'active', membershipExpiresAt: account?.membership_expires_at ?? null,
    studentIds: results.filter(row => row.role === 'student').map(row => row.student_id) };
}

function audit(db, actorId, action, target, time = now()) {
  return db.prepare('INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at) VALUES(?,?,?,?,?)')
    .bind(newId('audit_'), actorId, action, target, time);
}

export async function bootstrapAdminAccount(db, input = {}) {
  const credentials = normalizeAccount({ ...input, displayName: input.displayName || '教务管理员' });
  const time = now();
  const id = newId('acct_');
  const password = await newPassword(input.password);
  await db.prepare(`INSERT INTO users(student_id,id,username,phone,password_hash,role,display_name,created_at,updated_at)
    SELECT ?,?,?,?,?,'admin',?,?,? WHERE NOT EXISTS(SELECT 1 FROM users WHERE role='admin')
    ON CONFLICT DO NOTHING`).bind(id, id, credentials.username, credentials.phone, password, credentials.displayName, time, time).run();
}

export async function listUnifiedAccounts(db, actor, filters = {}) {
  requireActor(actor, ['admin']);
  const role = text(filters.role);
  const term = text(filters.query || filters.q).slice(0, 80);
  if (role && role !== 'all' && !ROLES.includes(role)) fail(400, 'invalid_role', '请选择有效的账号角色。');
  const offset = Math.min(100_000, Math.max(0, Math.trunc(Number(filters.offset) || 0)));
  const { results = [] } = await db.prepare(`${accountSql} WHERE id IS NOT NULL AND (?1 IN ('','all') OR role=?1)
    AND (?2='' OR instr(lower(username),lower(?2))>0 OR instr(COALESCE(phone,''),?2)>0
      OR instr(display_name,?2)>0 OR instr(student_id,?2)>0 OR instr(id,?2)>0)
    AND (?4='' OR (role='teacher' AND (json_array_length(teaching_subjects_json)=0
      OR EXISTS (SELECT 1 FROM json_each(teaching_subjects_json) WHERE value=?4))))
    ORDER BY status,role,username LIMIT 31 OFFSET ?3`).bind(role,term,offset,role==='teacher'?text(filters.teaches):'').all();
  const page = results.slice(0, 30);
  const expiries = await subscriptionExpiries(db, page.filter(row => row.role === 'student').map(row => row.id));
  const accounts = page.map(row => ({ ...publicAccount(withSubscriptionExpiry(row, expiries)),
    ...(row.role === 'admin' ? { canResetPassword: row.id !== actor.accountId && row.created_by === actor.accountId } : {}) }));
  if(filters.schedule==='1')await scheduleHints(db,accounts);
  const accountIds = JSON.stringify(accounts.map(account => account.accountId));
  const { results: links = [] } = await db.prepare(`SELECT l.parent_id,l.student_id,l.relation_label,p.display_name AS parent_name,
    s.display_name AS student_name,s.student_id AS profile_id FROM parent_student_links l
    JOIN users p ON p.id=l.parent_id JOIN users s ON s.id=l.student_id
    WHERE l.parent_id IN (SELECT value FROM json_each(?1)) OR l.student_id IN (SELECT value FROM json_each(?1))
    ORDER BY p.display_name,s.display_name`).bind(accountIds).all();
  return { ok: true, accounts, links: links.map(row => ({ parentId: row.parent_id, studentAccountId: row.student_id,
    studentId: row.profile_id, relationLabel: row.relation_label, parentName: row.parent_name, studentName: row.student_name })),
    hasMore: results.length > 30 };
}

export async function enrollUnifiedStudent(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const gradeBand = text(input.gradeBand);
  if (!GRADES.includes(gradeBand)) fail(400, 'invalid_grade_band', '请选择初中、高中或艺考文化课。');
  const placement = configureLearnerCategory(text(input.userScene) || 'online_member', input.subjectKeys);
  const stage = sceneCategory(placement.userScene).stage;
  if (stage && stage !== (gradeBand === 'art' ? 'art_culture' : gradeBand)) {
    fail(400, 'invalid_grade_band', '教学类别必须与所选学段一致。');
  }
  if (!input.student || typeof input.student !== 'object' || Array.isArray(input.student) ||
    (input.parent != null && (typeof input.parent !== 'object' || Array.isArray(input.parent)))) {
    fail(400, 'invalid_enrollment_accounts', '请填写学员账号与所需的家长账号资料。');
  }
  const student = { ...normalizeAccount(input.student), role: 'student', id: newId('acct_'),
    studentId: newId('stu_'), gradeBand, createdBy: actor.accountId };
  const parent = input.parent ? { ...normalizeAccount(input.parent), role: 'parent', id: newId('acct_'),
    createdBy: actor.accountId } : null;
  if (parent) {
    parent.studentId = parent.id;
    if ([student.username, student.phone].filter(Boolean).some(value => value === parent.username || value === parent.phone)) {
      fail(409, 'account_already_exists', '学员与家长须使用不同的账号和手机号。');
    }
  }
  const accounts = [student, ...(parent ? [parent] : [])];
  const logins = JSON.stringify(accounts.flatMap(account => [account.username, account.phone]).filter(Boolean));
  const alreadyRegistered = () => db.prepare(`SELECT 1 FROM users WHERE username IN (SELECT value FROM json_each(?1))
    OR phone IN (SELECT value FROM json_each(?1)) LIMIT 1`).bind(logins).first();
  if (await alreadyRegistered()) fail(409, 'account_already_exists', '账号或手机号已注册。');
  const [studentHash, parentHash] = await Promise.all([
    newPassword(input.student.password), ...(parent ? [newPassword(input.parent.password)] : [])
  ]);
  student.passwordHash = studentHash;
  if (parent) parent.passwordHash = parentHash;
  const time = now();
  for (let attempt = 0; attempt < 5; attempt++) {
    student.bindCode = bindingCode();
    const statements = [profileStatement(db, student, time), createAccountStatement(db, student, time),
      db.prepare('UPDATE users SET user_scene=?,subject_keys_json=? WHERE id=?')
        .bind(placement.userScene, JSON.stringify(placement.subjectKeys), student.id),
      audit(db, actor.accountId, 'student_created', student.id, time)];
    if (parent) statements.push(createAccountStatement(db, parent, time), db.prepare(`INSERT INTO parent_student_links
      (id,parent_id,student_id,bind_code,relation_label,created_at) VALUES (?,?,?,?,'家长',?)`)
      .bind(newId('link_'), parent.id, student.id, student.bindCode, time),
      audit(db, actor.accountId, 'parent_created', parent.id, time));
    try {
      await db.batch(statements);
      const saved = await db.prepare(`${accountSql} WHERE id=?`).bind(student.id).first();
      return { ok: true, student: publicAccount(saved), familyBindCode: student.bindCode,
        ...(parent ? { parentUsername: parent.username } : {}) };
    } catch (error) {
      if (!uniqueViolation(error) && !bindingCollision(error)) throw error;
      if (await alreadyRegistered()) fail(409, 'account_already_exists', '账号或手机号已注册。');
    }
  }
  fail(503, 'account_creation_retry', '暂时无法生成账号，请稍后重试。');
}

const directModeAliases = {
  中考全脱产: 'zhongkao_full', 中考单科爆破: 'junior_burst',
  艺考文化课全脱产: 'art_full'
};

function directMode(value, band, planSubjects) {
  const selected = text(value);
  const scene = Object.hasOwn(LEARNER_CATEGORIES, selected) ? selected :
    directModeAliases[selected] || Object.keys(LEARNER_CATEGORIES).find(key => LEARNER_CATEGORIES[key].label === selected);
  if (!scene) fail(400, 'invalid_study_mode', '请选择有效的学习模式。');
  const category = LEARNER_CATEGORIES[scene];
  const stage = band === 'art' ? 'art_culture' : band;
  if (category.stage && category.stage !== stage) fail(400, 'invalid_study_mode', '学习模式须与学段一致。');
  return { ...configureLearnerCategory(scene, planSubjects),
    studyMode: category.mode === 'full_time' ? 'full_time' : 'part_time', stage };
}

const directGrantRows = `WITH direct_grants AS MATERIALIZED (
  SELECT json_extract(target_id,'$.accountId') account_id,json_extract(target_id,'$.remark') remark
  FROM account_audit_log WHERE action='student_direct_granted' AND json_valid(target_id)
)
SELECT u.id,u.student_id,u.username,u.phone,u.display_name,u.status,u.grade_band,u.user_scene,
  u.created_at,u.bind_code,p.baseline_score,p.target_score_tier,d.remark,d.account_id AS direct_account_id
FROM users u JOIN student_profiles p ON p.student_id=u.student_id
LEFT JOIN direct_grants d ON d.account_id=u.id WHERE u.role='student' AND u.id IS NOT NULL`;

async function directStudentViews(db, rows) {
  const grants = await listDirectMembershipSubscriptions(db, rows.map(row => row.id));
  return rows.map(row => {
    const subscriptions = grants.get(row.id) || [];
    const current = subscriptions.find(grant => grant.active && grant.scopeType !== 'free') ||
      subscriptions.find(grant => grant.scopeType !== 'free') || subscriptions[0];
    return {
      accountId: row.id, studentId: row.student_id, username: row.username, phone: row.phone,
      displayName: row.display_name, studentName: row.display_name, status: row.status,
      band: row.grade_band, studyMode: sceneCategory(row.user_scene).label, userScene: row.user_scene,
      currentScore: row.baseline_score, targetScore: row.target_score_tier, remark: row.remark || '',
      planCode: current?.planCode || 'free', planName: current?.title || '免费体验版',
      allowedSubjects: row.status === 'active' ? directMembershipSubjects(row.grade_band, subscriptions) : [],
      validDays: current ? Math.round((Date.parse(current.expiresAt) - Date.parse(current.grantedAt)) / 86400000) : null,
      expiresAt: current?.scopeType === 'free' ? null : current?.expiresAt || null,
      active: row.status === 'active' && Boolean(current?.active && current.scopeType !== 'free'),
      subscriptions, createdAt: row.created_at, familyBindCode: row.bind_code || null
    };
  });
}

export async function listDirectStudents(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const q = text(input.q || input.query || input.search).slice(0, 80);
  const offset = Math.min(100000, Math.max(0, Number.parseInt(input.offset, 10) || 0));
  const { results = [] } = await db.prepare(`${directGrantRows}
    AND d.account_id IS NOT NULL AND (?1='' OR instr(lower(u.username),lower(?1))>0 OR instr(u.display_name,?1)>0
    OR instr(COALESCE(u.phone,''),?1)>0 OR instr(u.student_id,?1)>0)
    ORDER BY u.created_at DESC,u.id LIMIT 31 OFFSET ?2`).bind(q, offset).all();
  const students = await directStudentViews(db, results.slice(0, 30));
  return { ok: true, students, hasMore: results.length > 30 };
}

async function directStudentView(db, id) {
  const row = await db.prepare(`${directGrantRows} AND (u.id=?1 OR u.student_id=?1) LIMIT 1`).bind(id).first();
  if (!row) fail(404, 'student_account_not_found', '未找到该学员。');
  return (await directStudentViews(db, [row]))[0];
}

function submittedGrant(input) {
  return {
    planCode: text(input.plan_code ?? input.planCode),
    allowedSubjects: input.allowed_subjects ?? input.allowedSubjects,
    validDays: input.valid_days ?? input.validDays ?? input.durationDays
  };
}

export async function directGrantStudent(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const band = text(input.band ?? input.gradeBand);
  const name = text(input.student_name ?? input.studentName ?? input.displayName);
  const remark = text(input.remark);
  if (!GRADES.includes(band)) fail(400, 'invalid_grade_band', '请选择初中、高中或艺考文化课。');
  if (!name || [...remark].length > 500) fail(400, 'invalid_student_profile', '请填写学员姓名，备注最多 500 个字符。');
  const currentValue = input.current_score ?? input.currentScore;
  const targetValue = input.target_score ?? input.targetScore;
  const scores = [currentValue, targetValue].map(value =>
    typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN);
  const [currentScore, targetScore] = scores;
  if (!scores.every(Number.isFinite) || currentScore < 0 || targetScore <= currentScore) {
    fail(400, 'invalid_score', '请填写有效的当前分与更高的目标分。');
  }
  const student = { ...normalizeAccount({ displayName: name, username: input.username, phone: input.phone }),
    role: 'student', id: newId('acct_'), studentId: newId('stu_'), gradeBand: band, createdBy: actor.accountId };
  if (!text(input.username) && !text(input.phone)) fail(400, 'invalid_account_name', '请输入账号或手机号。');
  const accountTaken = () => db.prepare(`SELECT 1 FROM users WHERE username=?1 COLLATE NOCASE OR phone=?1
    OR (?2 IS NOT NULL AND (username=?2 COLLATE NOCASE OR phone=?2))`).bind(student.username, student.phone).first();
  if (await accountTaken()) fail(409, 'account_already_exists', '账号或手机号已注册。');
  const time = now();
  const target = { accountId: student.id, gradeBand: band };
  const grant = await prepareDirectMembership(db, target, submittedGrant(input), { now: time });
  const placement = directMode(input.study_mode ?? input.studyMode, band, grant.planSubjects);
  const lead=await validateLead(db,actor,input,student);
  const firstSubject = grant.planSubjects[0];
  const legacyTeacher=text(input.teacher_id??input.teacherId);
  const map=input.teachersBySubject??(legacyTeacher?{[firstSubject]:legacyTeacher}:{});
  if(!map||Array.isArray(map)||typeof map!=='object'||Object.keys(map).some(k=>!grant.planSubjects.includes(k))){
    fail(400,'invalid_teacher_assignment','只能为当前授权的学科选择老师。');
  }
  const picks=[];
  for(const [subjectKey,teacherId] of Object.entries(map)) {
    if(!teacherId)continue;
    const teacher=ID.test(teacherId)&&await db.prepare(`SELECT 1 FROM users
      WHERE id=?1 AND role='teacher' AND status='active' AND (json_array_length(teaching_subjects_json)=0
        OR EXISTS(SELECT 1 FROM json_each(teaching_subjects_json) WHERE value=?2))`).bind(teacherId,subjectKey).first();
    if(!teacher)fail(400,'invalid_teacher_assignment','所选老师不在岗或没有该科授课范围，请重新核对。');
    picks.push({id:newId('assign_'),teacherId,subjectKey});
  }
  const [passwordHash, study] = await Promise.all([
    newPassword(input.password),
    prepareInitialStudyPlan(db, { userId: student.studentId, stage: placement.stage, subjects: grant.planSubjects,
      startScore: currentScore, targetScore, studyMode: placement.studyMode, now: Date.parse(time) })
  ]);
  student.passwordHash = passwordHash;
  for (let attempt = 0; attempt < 5; attempt++) {
    student.bindCode = bindingCode();
    const statements = [
      profileStatement(db, student, time), createAccountStatement(db, student, time),
      db.prepare('UPDATE users SET user_scene=?,subject_keys_json=? WHERE id=?')
        .bind(placement.userScene, JSON.stringify(placement.subjectKeys), student.id),
      db.prepare(`UPDATE student_profiles SET baseline_score=?,target_score_tier=?,study_rhythm=?,available_hours_per_day=?
        WHERE student_id=?`).bind(currentScore, targetScore, placement.studyMode, placement.studyMode === 'full_time' ? 10.5 : 2, student.studentId),
      ...grant.statements, ...study.statements,...intakeWrites(db,actor,lead,student.studentId,time)
    ];
    for (const picked of picks) statements.push(db.prepare(`INSERT INTO teacher_student_assignments
      (id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
      VALUES (?1,(SELECT id FROM users WHERE id=?2 AND role='teacher' AND status='active'
        AND (json_array_length(teaching_subjects_json)=0
        OR EXISTS(SELECT 1 FROM json_each(teaching_subjects_json) WHERE value=?4))),?3,?4,'active',?5,?6)`)
      .bind(picked.id, picked.teacherId, student.id, picked.subjectKey, actor.accountId, time));
    statements.push(db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
      VALUES (?1,?2,CASE WHEN EXISTS(SELECT 1 FROM user_subscriptions WHERE account_id=?3)
        AND (SELECT count(*) FROM user_subject_plans WHERE user_id=?4)=?5 THEN 'student_direct_granted' END,?6,?7)`)
      .bind(newId('audit_'), actor.accountId, student.id, student.studentId, study.subjectCount,
        JSON.stringify({ accountId: student.id, remark }), time));
    try {
      await db.batch(statements);
      return { ok: true, student: await directStudentView(db, student.id),
        familyBindCode: student.bindCode,
        studyPlan: { planId: study.planId, subjects: grant.planSubjects, feasible: study.feasible },
        teacherAssignments:picks,...(picks.length?{teacherAssignment:picks[0]}:{}) };
    } catch (error) {
      if (/student_intake_sources\.source_key/.test(error?.message||''))fail(409,'lead_linked','该线索已经建档，请重新读取。');
      if (/teacher_student_assignments\.teacher_id/.test(error?.message || '')) {
        fail(409, 'invalid_teacher_assignment', '老师的派单资格已变化，请重新选择。');
      }
      if (!uniqueViolation(error) && !bindingCollision(error)) throw error;
      if (await accountTaken()) fail(409, 'account_already_exists', '账号或手机号已注册。');
    }
  }
  fail(503, 'account_creation_retry', '暂时无法生成学员账号，请稍后重试。');
}

export async function appendDirectStudentGrant(db, actor, id, input = {}) {
  requireActor(actor, ['admin']);
  const student = await directStudentView(db, id);
  if (student.status !== 'active') fail(409, 'student_account_inactive', '请先启用学员账号。');
  const grantInput = submittedGrant(input);
  grantInput.planCode ||= student.subscriptions.length ? student.planCode : '';
  if (grantInput.allowedSubjects == null || (Array.isArray(grantInput.allowedSubjects) && !grantInput.allowedSubjects.length)) {
    const matching = student.subscriptions.filter(value => value.planCode === grantInput.planCode && value.allowedSubject);
    const active = matching.filter(value => value.active);
    const subjects = (active.length ? active : matching.slice(0, 1)).map(value => value.allowedSubject);
    grantInput.allowedSubjects = subjects.length ? [...new Set(subjects)] : undefined;
  }
  const time = now();
  const grant = await prepareDirectMembership(db, { accountId: student.accountId, studentId: student.studentId, gradeBand: student.band },
    grantInput, { now: time, renew: true });
  const subjects = grantInput.allowedSubjects?.length ? grant.planSubjects : [];
  const rememberSelected = subjects.length ? [db.prepare(`UPDATE users SET subject_keys_json=(
      SELECT json_group_array(value) FROM (
        SELECT value FROM (
          SELECT value,key AS seq FROM json_each(CASE WHEN json_valid(subject_keys_json) THEN subject_keys_json ELSE '[]' END)
          UNION ALL SELECT value,key+100 AS seq FROM json_each(?1)
        ) GROUP BY value ORDER BY MIN(seq)
      )
    ) WHERE id=?2 AND role='student' AND status='active'`).bind(JSON.stringify(subjects), student.accountId)] : [];
  const results = await db.batch([...grant.statements, ...rememberSelected, db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
    SELECT ?1,?2,'student_direct_grant_appended',?3,?4
    WHERE EXISTS(SELECT 1 FROM users WHERE id=?3 AND role='student' AND status='active')`)
    .bind(newId('audit_'), actor.accountId, student.accountId, time)]);
  if (!results.slice(1, grant.statements.length).some(changes)) fail(409, 'membership_subscription_unavailable', '学员状态已变化，请刷新后重试。');
  return { ok: true, student: await directStudentView(db, student.accountId) };
}

// This endpoint is only for authenticated account sessions, never the shared access code.
// A fresh random salt ties all effects in this D1 batch to the winning conditional UPDATE.
export async function rotateAccountPassword(db, actor, input, sessionToken, self) {
  requireActor(actor, ['admin']);
  const id = self ? actor.accountId : text(input.accountId);
  if (!TOKEN.test(sessionToken || '')) fail(401, 'login_required', '请先使用管理员账号登录。');
  if (!ID.test(id)) fail(400, 'invalid_account_id', '请选择要重置的账号。');
  if (!self && id === actor.accountId) fail(403, 'self_reset_forbidden', '请使用「修改管理员密码」并验证原密码。');
  const password = input.newPassword ?? input.password;
  if (!validPassword(password)) fail(400, 'invalid_password', passwordHint);
  if (input.confirmPassword != null && input.confirmPassword !== password) fail(400, 'password_mismatch', '两次输入的新密码不一致。');
  const row = await db.prepare('SELECT id,role,created_by,password_hash FROM users WHERE id=?').bind(id).first();
  if (!row) fail(404, 'account_not_found', '指定账号不存在。');
  if (row.role === 'admin' && !self && row.created_by !== actor.accountId) {
    fail(403, 'admin_account_locked', '只能重置本人创建的子管理员账号。');
  }
  if (self) {
    const current = input.currentPassword;
    if (typeof current !== 'string' || !current || ENCODER.encode(current).length > 256 || !await passwordMatches(current, row.password_hash)) {
      fail(400, 'current_password_required', '当前原密码不正确，请重新输入。');
    }
    if (current === password) fail(400, 'password_unchanged', '新密码不能与原密码相同。');
  } else if (await passwordMatches(password, row.password_hash)) {
    fail(400, 'password_unchanged', '请使用与原密码不同的新密码。');
  }
  const next = await newPassword(password);
  const sessionHash = await hash('account-session:' + sessionToken);
  const time = now();
  const changed = 'EXISTS (SELECT 1 FROM users WHERE id=? AND password_hash=?)';
  const statements = [
    db.prepare(`UPDATE users SET password_hash=?,updated_at=? WHERE id=? AND password_hash IS ? AND role=?
      AND (role<>'admin' OR id=? OR created_by=?)
      AND EXISTS (SELECT 1 FROM account_sessions s JOIN users a ON s.account_id=a.id
        WHERE s.token_hash=? AND s.account_id=? AND s.expires_at>? AND a.role='admin' AND a.status='active')`)
      .bind(next, time, id, row.password_hash, row.role, actor.accountId, actor.accountId, sessionHash, actor.accountId, time),
    db.prepare(`UPDATE rbac_accounts SET credential_hash=?,updated_at=? WHERE account_id=? AND ${changed}`)
      .bind(randomHex(32), time, id, id, next),
    db.prepare(`DELETE FROM account_sessions WHERE account_id=? AND ${changed}`).bind(id, id, next),
    db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at) SELECT ?,?,?,?,? WHERE ${changed}`)
      .bind(newId('audit_'), actor.accountId, self ? 'password_changed' : 'password_reset', id, time, id, next)
  ];
  if (row.role === 'student') {
    // Older membership logins use a separate PBKDF2 record with a binary salt.
    const salt = randomHex(16);
    statements.push(
      db.prepare(`UPDATE student_registration_credentials SET password_salt=?,password_hash=? WHERE account_id=? AND ${changed}`)
        .bind(salt, await passwordDigest(password, salt, true), id, id, next),
      db.prepare(`DELETE FROM student_login_sessions WHERE account_id=? AND ${changed}`).bind(id, id, next)
    );
  }
  const fresh = self ? await newSession(db, id, time, next) : null;
  if (fresh) statements.push(fresh.statement);
  const [update] = await db.batch(statements);
  if (!changes(update)) fail(409, 'account_changed', '账号或会话已变更，请重新登录后核对。');
  return fresh?.token;
}

// Dedicated promotion principals reuse password hashing and session expiry. The
// sentinel is never a teaching subject, including in assignment and schedule SQL.
export async function createLibraryMarket(db, actorId, input) {
  const actor = {sessionAccount:true, role:'admin',accountId:actorId};
  requireActor(actor,['admin']);
  if(!await db.prepare("SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active'").bind(actorId).first())fail(403,'staff_required','需要有效的管理员账号。');
  const accountId=newId('acct_'), time=now();
  const account={...normalizeAccount(input),id:accountId,studentId:newId('mkt_'),role:'teacher',
    passwordHash:await newPassword(input.password),subjectKeys:['__market__'],createdBy:actorId};
  try{
    await db.batch([createAccountStatement(db,account,time),
      db.prepare("INSERT INTO content_library_access(account_id,role,updated_at,updated_by) VALUES(?,'market',?,?)").bind(accountId,time,actorId),
      audit(db,actorId,'library_market_created',accountId,time)]);
  }catch(error){if(uniqueViolation(error))fail(409,'account_already_exists','该账号已存在。');throw error}
  return {ok:true};
}

export async function writeUnifiedAccount(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const id = text(input.accountId || input.id);
  if (id && !ID.test(id)) fail(400, 'invalid_account_id', '账号编号无效。');
  const row = id ? await db.prepare(`SELECT ${accountFields},password_hash FROM users WHERE id=?`).bind(id).first() : null;
  if (id && !row) fail(404, 'account_not_found', '指定账号不存在。');
  const password = input.newPassword ?? input.password ?? input.initialPassword;
  const selectedSubjects = input.subjectKeys ?? input.teachingSubjects ?? input.subjectKey ?? input.subject;
  const time = now();
  if (!row) {
    if (input.role !== 'teacher') fail(403, 'account_creation_forbidden', '后台只支持新增授课老师账号。');
    const subjects = [...new Set(Array.isArray(selectedSubjects) ? selectedSubjects : [selectedSubjects])];
    if (!subjects.length || subjects.some(subject => !SUBJECTS.includes(subject))) fail(400, 'invalid_subject', '请选择有效的任教学科。');
    const accountId = newId('acct_');
    const account = { ...normalizeAccount(input), role: 'teacher', id: accountId, studentId: accountId,
      subjectKeys: subjects, passwordHash: await newPassword(password), createdBy: actor.accountId };
    try { await db.batch([createAccountStatement(db, account, time), audit(db, actor.accountId, 'teacher_created', accountId, time)]); }
    catch (error) {
      if (uniqueViolation(error)) fail(409, 'account_already_exists', '账号或手机号已注册。');
      throw error;
    }
    const saved = await db.prepare(`${accountSql} WHERE id=?`).bind(accountId).first();
    return { ok: true, account: publicAccount(saved) };
  }
  if (input.role && input.role !== row.role) fail(400, 'account_role_immutable', '账号角色已锁定。');
  const status = input.status ?? (typeof input.active === 'boolean' ? (input.active ? 'active' : 'disabled') : row.status);
  if (!['active', 'disabled'].includes(status)) fail(400, 'invalid_account_state', '请选择启用或停用。');
  if (row.role === 'admin') fail(403, 'admin_account_locked', '管理员账号不可停用，请使用专用密码入口。');
  if (password != null) fail(400, 'reset_endpoint_required', '请使用「修改/重置密码」入口。');
  if (status==='disabled' && (input.confirmed!==true || text(input.confirm_name)!==(row.display_name||row.username||id) ||
      !['withdrawn','request','security','transfer'].includes(input.reason))) {
    fail(400,'account_confirmation_required','请核对姓名、选择停用原因并完成两次确认。');
  }
  if (row.status === status) return { ok: true, account: publicAccount(row) };
  const statements = [
    db.prepare(`UPDATE users SET status=?,updated_at=? WHERE id=? AND status=? AND role=? AND
      COALESCE(NULLIF(display_name,''),NULLIF(username,''),id)=? AND EXISTS(SELECT 1 FROM users a WHERE a.id=? AND a.status='active' AND a.role='admin')`)
      .bind(status,time,id,row.status,row.role,row.display_name||row.username||id,actor.accountId),
    db.prepare('UPDATE rbac_accounts SET active=?,updated_at=? WHERE account_id=? AND changes()=1').bind(status === 'active' ? 1 : 0, time, id)
  ];
  if (status === 'disabled') {
    const disabled=" AND EXISTS(SELECT 1 FROM users WHERE id=? AND status='disabled' AND updated_at=?)";
    statements.push(db.prepare('DELETE FROM account_sessions WHERE account_id=?'+disabled).bind(id,id,time));
    if (row.role === 'student') statements.push(db.prepare('DELETE FROM student_login_sessions WHERE account_id=?'+disabled).bind(id,id,time));
  }
  const target=status==='disabled'?JSON.stringify({accountId:id,reason:input.reason}):id;
  statements.push(db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
    SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND status=? AND updated_at=?)`)
    .bind(newId('audit_'),actor.accountId,status==='active'?'account_enabled':'account_disabled',target,time,id,status,time));
  const [changed]=await db.batch(statements);
  if (!changes(changed)) fail(409,'account_changed','账号状态或姓名已更改，请重新读取。');
  const saved = await db.prepare(`${accountSql} WHERE id=?`).bind(id).first();
  return { ok: true, account: publicAccount(saved) };
}

export async function listAccountAudit(db, actor) {
  requireActor(actor, ['admin']);
  const { results = [] } = await db.prepare(`SELECT a.id,a.actor_id,u.display_name AS actor_name,a.action,a.target_id,a.created_at
    FROM account_audit_log a LEFT JOIN users u ON u.id=a.actor_id ORDER BY a.created_at DESC,a.id LIMIT 100`).all();
  return { ok: true, entries: results.map(row => ({ id: row.id, actorId: row.actor_id, actorName: row.actor_name,
    action: row.action, targetId: row.target_id, createdAt: row.created_at })) };
}

export async function listTeacherAssignments(db, actor, filters = {}) {
  requireActor(actor, ['admin']);
  const teacherId = text(filters.teacherId);
  const studentId = text(filters.studentId);
  const { results = [] } = await db.prepare(`SELECT a.*,t.display_name teacher_name,s.display_name student_name,s.student_id profile_id
    FROM teacher_student_assignments a JOIN users t ON t.id=a.teacher_id JOIN users s ON s.id=a.student_id
    WHERE (?1='' OR a.teacher_id=?1) AND (?2='' OR a.student_id=?2 OR s.student_id=?2)
    ORDER BY a.status,a.created_at DESC,a.id LIMIT 100`).bind(teacherId, studentId).all();
  return { ok: true, assignments: results.map(row => ({ id: row.id, teacherId: row.teacher_id, studentId: row.profile_id,
    studentAccountId: row.student_id, teacherName: row.teacher_name, studentName: row.student_name,
    subjectKey: row.subject_key, status: row.status, assignedBy: row.assigned_by, createdAt: row.created_at })) };
}

export async function writeTeacherAssignment(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const teacherId = text(input.teacherId || input.teacherAccountId);
  const studentId = text(input.studentId || input.studentAccountId);
  const subjectKey = text(input.subjectKey);
  const status = text(input.status) || 'active';
  if (!ID.test(teacherId) || !studentId || !SUBJECTS.includes(subjectKey) || !['active', 'completed'].includes(status)) {
    fail(400, 'invalid_assignment', '请选择有效的学员、老师、科目和派单状态。');
  }
  const time = now();
  const id = newId('assign_');
  const replace=input.replace===true&&status==='active';
  let impact;
  if(replace||status==='completed'){
    impact=await assignmentImpact(db,actor,{studentId,teacherId:replace?teacherId:'',subjectKey});
    const affected=impact.affected.filter(r=>replace||r.teacherId===teacherId);
    if((replace||affected.length)&&(input.confirmed!==true||input.version!==impact.version)){
      fail(409,'assignment_guard','请先核对换师或结束派单影响的课次，再确认操作。');
    }
  }
  if (replace && impact.assignments.length && await handoverEnabled(db,actor,impact,teacherId,subjectKey)) {
    const list=await listTeacherAssignments(db,actor,{teacherId,studentId:impact.studentId});
    return {ok:true,assignment:list.assignments.find(item=>item.subjectKey===subjectKey)};
  }
  const assignment = db.prepare(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
    SELECT ?1,t.id,s.id,?4,?5,?6,?7 FROM users t JOIN users s ON (s.id=?3 OR s.student_id=?3) AND s.role='student'
    WHERE t.id=?2 AND t.role='teacher' AND (?5='completed' OR (t.status='active' AND s.status='active'
       AND (json_array_length(t.teaching_subjects_json)=0 OR EXISTS (SELECT 1 FROM json_each(t.teaching_subjects_json) WHERE value=?4))
       AND (s.grade_band<>'junior' OR ?4 IN ('cn','math','en','phys','chem'))))
       AND (?5='active' OR EXISTS (SELECT 1 FROM teacher_student_assignments
         WHERE teacher_id=t.id AND student_id=s.id AND subject_key=?4))
    ON CONFLICT(teacher_id,student_id,subject_key) DO UPDATE SET status=excluded.status,assigned_by=excluded.assigned_by`)
    .bind(id, teacherId, studentId, subjectKey, status, actor.accountId, time);
  const statements=[assignment];
  if(replace){
    // End the old assignment only in the transaction that persisted a valid
    // new teacher. The existing reservation triggers release its obsolete slots.
    statements.push(db.prepare(`UPDATE teacher_student_assignments SET status='completed',assigned_by=?
      WHERE changes()=1 AND student_id=? AND subject_key=? AND teacher_id<>? AND status='active'
      AND id IN (SELECT value FROM json_each(?))`).bind(actor.accountId,impact.accountId,subjectKey,teacherId,
        JSON.stringify(impact.assignments.map(row=>row.id))));
  }
  statements.push(db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
    SELECT ?,?,?,?,? WHERE EXISTS(SELECT 1 FROM teacher_student_assignments a JOIN users u ON u.id=a.student_id
      WHERE a.teacher_id=? AND (u.id=? OR u.student_id=?) AND a.subject_key=? AND a.status=? AND a.assigned_by=?)`)
    .bind(newId('audit_'),actor.accountId,replace?'teacher_reassigned':status==='active'?'teacher_assigned':'teacher_assignment_completed',
      replace?JSON.stringify({teacherId,studentId,subjectKey,from:impact.assignments.map(a=>a.teacherId),
        lessons:impact.affected.map(r=>r.lessonId||r.taskId)}):`${teacherId}/${studentId}/${subjectKey}`,
      time,teacherId,studentId,studentId,subjectKey,status,actor.accountId));
  const [result]=await db.batch(statements);
  if (!changes(result)) fail(400, 'invalid_assignment', '账号或科目不符合教学派单条件。');
  const list = await listTeacherAssignments(db, actor, { teacherId, studentId });
  return { ok: true, assignment: list.assignments.find(item => item.subjectKey === subjectKey) };
}

export async function createActivationCodes(db, actor, input = {}, managed = false) {
  requireActor(actor, ['admin']);
  const planName = text(input.planName || MEMBERSHIP_PLANS[input.planId] || input.plan);
  const days = Number(input.durationDays);
  const count = Number(input.count ?? input.quantity ?? 1);
  if (!planName || [...planName].length > 50 || !Number.isInteger(days) || days < 1 || days > 1095 ||
      !Number.isInteger(count) || count < 1 || count > 50) fail(400, 'invalid_activation_batch', '请输入有效的权益名称、天数和生成数量。');
  const time = now();
  const codes = Array.from({ length: count }, () => 'MX-' + randomHex(12).toUpperCase());
  const { results = [] } = await db.prepare('PRAGMA table_info(activation_codes)').all();
  const legacyLayout = results.some(row => row.name === 'code_id');
  const ids=[];
  const statements = await Promise.all(codes.map(async code => {
    const digest = await hash(`membership-activation:${code}`);
    const suffix = code.slice(-6);
    const codeId=newId(managed?'act_family_':'familycode_');
    if(legacyLayout)ids.push(codeId);
    if (legacyLayout) return db.prepare(`INSERT INTO activation_codes
      (code_id,code_hash,code,code_suffix,plan_id,plan_name,duration_days,created_by,created_at,expires_at)
      VALUES(?,?,?,?,?,?,?,?,?,?)`).bind(codeId, randomHex(32), digest, suffix, planName === MEMBERSHIP_PLANS.exam ? 'exam' : 'term',
      planName, days, actor.accountId, time, time);
    return db.prepare(`INSERT INTO activation_codes
      (code,code_suffix,plan_name,duration_days,created_by,created_at) VALUES(?,?,?,?,?,?)`)
      .bind(digest, suffix, planName, days, actor.accountId, time);
  }));
  const batch=managed&&ids.length?await issueBatch(db,ids,input.batchNote):null;
  if(batch)statements.push(batch.statement);
  await db.batch([...statements, audit(db, actor.accountId, 'activation_codes_created', `${planName}/${count}`, time)]);
  return { ok: true, codes, planName, durationDays: days,...(batch?{batchId:batch.batchId}:{}) };
}

export async function listActivationCodes(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const status = text(input.status);
  const offset = Math.min(100_000, Math.max(0, Math.trunc(Number(input.offset) || 0)));
  if (status && status !== 'all' && !['unused', 'used', 'revoked'].includes(status)) fail(400, 'invalid_code_state', '激活码状态无效。');
  const { results = [] } = await db.prepare(`SELECT code_id,code_suffix,plan_name,duration_days,status,created_by,
    used_by_parent_id,used_by_student_id,used_at,created_at FROM activation_codes
    WHERE code IS NOT NULL AND code_id NOT GLOB 'act_family_*' AND (?1 IN ('','all') OR status=?1)
    ORDER BY created_at DESC,code_id LIMIT 31 OFFSET ?2`).bind(status, offset).all();
  return { ok: true, codes: results.slice(0, 30).map(row => ({ id: row.code_id, codeId: row.code_id, readOnly: true, suffix: row.code_suffix,
    planName: row.plan_name, durationDays: row.duration_days, status: row.status, createdBy: row.created_by,
    usedByParentId: row.used_by_parent_id, usedByStudentId: row.used_by_student_id, usedAt: row.used_at,
    createdAt: row.created_at })), hasMore: results.length > 30 };
}

export async function revokeActivationCode(db, actor, input = {}) {
  requireActor(actor, ['admin']);
  const id = text(input.codeId || input.id || input.code);
  const codeHash = TOKEN.test(id) ? id : ACTIVATE_CODE.test(id.toUpperCase()) ? await hash(`membership-activation:${id.toUpperCase()}`) : '';
  if (!codeHash) fail(400, 'invalid_activation_code', '请选择有效的激活码。');
  const time = now();
  const [result] = await db.batch([
    db.prepare(`UPDATE activation_codes SET status='revoked' WHERE code=? AND status='unused'`).bind(codeHash),
    db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
      SELECT ?,?,'activation_code_revoked',code_suffix,? FROM activation_codes WHERE code=? AND changes()>0`)
      .bind(newId('audit_'), actor.accountId, time, codeHash)
  ]);
  if (!changes(result)) fail(409, 'activation_code_unavailable', '仅未核销的激活码可作废。');
  return { ok: true };
}
