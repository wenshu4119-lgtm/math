import {issueBatch,issueNote} from './activation-batches.mjs';
import { validPassword, passwordHint } from '../public/shared/password-policy.mjs';
import { getStudentArtSubjectOverride } from './admin-student-profile.mjs';

const encoder = new TextEncoder();
const studentSessionPrefix = 'MXU5-';
const usernamePattern = /^[a-z0-9][a-z0-9_.-]{2,47}$/;
const activationPattern = /^KDXD-(?:[0-9A-F]{4}-){5}[0-9A-F]{4}$/;
const day = 86_400_000;
const membershipPath = '/api/v1/membership';
const bands = ['all', 'junior', 'senior', 'art'];
const scopes = ['free', 'single_subject', 'all_subjects', 'full_sprint'];
const bandLabels = { junior: '初中', senior: '高中', art: '艺考' };
const subjects = {
  cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学',
  bio: '生物', politics: '政治', hist: '历史', geo: '地理'
};
const subjectsByBand = {
  junior: ['cn','math','en','phys','chem','politics','hist'],
  senior: Object.keys(subjects),
  art: ['cn','math','en','hist','geo','politics','phys','chem','bio']
};
const defaultArtSubjects = subjectsByBand.art.slice(0, 6);
const subjectAliases = {
  chinese: 'cn', english: 'en', physics: 'phys', chemistry: 'chem', biology: 'bio',
  history: 'hist', geography: 'geo', mathematics: 'math', 道法: 'politics'
};

export function normalizeMembershipBand(value) {
  const band = String(value ?? '').trim().toLowerCase();
  if (bands.includes(band)) return band;
  if (/^(?:junior|zhongkao)(?:_|-)/.test(band)) return 'junior';
  if (/^(?:senior|gaokao_culture)(?:_|-|$)/.test(band)) return 'senior';
  if (/^(?:art|gaokao_art)(?:_|-|$)/.test(band)) return 'art';
  return '';
}

export function normalizeMembershipSubject(value) {
  const subject = String(value ?? '').trim().toLowerCase();
  return Object.hasOwn(subjects, subject) ? subject : subjectAliases[subject] ||
    Object.keys(subjects).find(key => subjects[key] === subject) || '';
}

export function membershipGrantLabels(grants = []) {
  return Array.from(new Set(grants.map(grant => {
    const subject = subjects[grant.allowedSubject];
    if (grant.scopeType === 'single_subject' && subject) {
      return `${bandLabels[grant.allowedBand] || ''}${subject}单科爆破卡`;
    }
    return grant.title?.trim();
  }).filter(Boolean)));
}

export function membershipAllows(access, band, subject, { fullSprint = false } = {}) {
  if (access?.unrestricted) return true;
  const track = normalizeMembershipBand(band);
  const key = normalizeMembershipSubject(subject);
  return Boolean(track && track !== 'all' && access?.subscriptions?.some(grant =>
    (grant.allowedBand === 'all' || grant.allowedBand === track) &&
    (fullSprint ? grant.scopeType === 'full_sprint' : ['single_subject','all_subjects','full_sprint'].includes(grant.scopeType)) &&
    (grant.allowedSubject != null ? Boolean(key && grant.allowedSubject === key) : grant.scopeType !== 'single_subject')));
}

// Null denotes an existing stage-wide entitlement. An empty array is a denied stage.
export function membershipSubjectKeys(access, band, options) {
  if (membershipAllows(access, band, '', options)) return null;
  const track = normalizeMembershipBand(band);
  return (subjectsByBand[track] || []).filter(subject => membershipAllows(access, track, subject, options));
}

function fail(status, code, message, details) {
  throw Object.assign(new Error(message), { status, code, details });
}

function hex(bytes) {
  return Array.from(new Uint8Array(bytes), byte => byte.toString(16).padStart(2, '0')).join('');
}

function unhex(value) {
  return Uint8Array.from(value.match(/.{2}/g) || [], byte => Number.parseInt(byte, 16));
}

function randomHex(size) {
  return hex(crypto.getRandomValues(new Uint8Array(size)));
}

async function hash(context, value) {
  return hex(await crypto.subtle.digest('SHA-256', encoder.encode(`mrxu:${context}:${value}`)));
}

async function passwordHash(password, salt) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveBits']);
  return hex(await crypto.subtle.deriveBits({
    name: 'PBKDF2', salt: unhex(salt), iterations: 100_000, hash: 'SHA-256'
  }, key, 256));
}

function constantTimeEqual(left, right) {
  const a = unhex(left);
  const b = unhex(right);
  let mismatch = a.length ^ b.length;
  for (let i = 0; i < a.length; i++) mismatch |= a[i] ^ (b[i] || 0);
  return mismatch === 0;
}

function normalizedUsername(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function requireMainHost(url) {
  if (/^(junior|senior|art)\.mrxu\.uk$/.test(url.hostname)) {
    fail(403, 'main_site_required', '请前往主站注册、登录和办理会员。');
  }
}

async function rateLimit(env, request, scope, key) {
  const ip = request.headers.get('CF-Connecting-IP');
  const group = key || ip;
  if (group && env.PAPER_RATE_LIMITER && !(await env.PAPER_RATE_LIMITER.limit({ key: `membership:${scope}:${group}` })).success) {
    fail(429, 'membership_rate_limited', '请求过于频繁，请稍后重试。');
  }
}

async function newSession(db, accountId, expectedHash) {
  const accessCode = studentSessionPrefix + randomHex(32);
  const statement = db.prepare(`INSERT INTO student_login_sessions (token_hash,account_id,expires_at)
    SELECT ?,c.account_id,? FROM student_registration_credentials c JOIN rbac_accounts a ON a.account_id=c.account_id
    WHERE c.account_id=? AND a.active=1 AND c.password_hash=?`)
    .bind(await hash('student-session', accessCode), new Date(Date.now() + 7 * day).toISOString(), accountId, expectedHash);
  return { accessCode, statement };
}

export function isRegisteredStudentToken(value) {
  return typeof value === 'string' && value.startsWith(studentSessionPrefix);
}

export async function resolveRegisteredStudent(db, accessCode) {
  if (!db || !/^MXU5-[a-f0-9]{64}$/.test(accessCode)) return null;
  const row = await db.prepare(`SELECT a.account_id,a.login_name,a.display_name,a.student_id
    FROM student_login_sessions s JOIN rbac_accounts a ON a.account_id=s.account_id
    WHERE s.token_hash=? AND s.expires_at>? AND a.active=1 AND a.role='student'`)
    .bind(await hash('student-session', accessCode), new Date().toISOString()).first();
  return row ? registeredIdentity(row) : null;
}

function registeredIdentity(row) {
  return { role: 'student', accountId: row.account_id, studentId: row.student_id,
    loginName: row.login_name, displayName: row.display_name, selfRegistered: true };
}

async function hasRegistration(db, identity) {
  if (identity?.selfRegistered) return true;
  if (!db || identity?.role !== 'student' || !identity.accountId) return false;
  try {
    return Boolean(await db.prepare('SELECT 1 FROM student_registration_credentials WHERE account_id=?')
      .bind(identity.accountId).first());
  } catch (error) {
    if (/no such table.*student_registration_credentials/i.test(error.message)) return false;
    throw error;
  }
}

async function activeSubscriptions(db, accountId) {
  if (!db || !accountId) return [];
  try {
    const { results } = await db.prepare(`SELECT s.subscription_id,p.plan_id,p.title,s.granted_at,s.expires_at,
        COALESCE(s.plan_code,p.plan_code,p.plan_id) AS plan_code,
        COALESCE(s.scope_type,p.scope_type,'all_subjects') AS scope_type,
        COALESCE(s.allowed_band,p.track_band,'all') AS allowed_band,s.allowed_subject
      FROM user_subscriptions s JOIN membership_plans p ON p.plan_id=s.plan_id
      WHERE s.account_id=? AND s.expires_at>? AND s.revoked_at IS NULL
        AND COALESCE(s.scope_type,p.scope_type,'all_subjects')<>'free'
      ORDER BY s.expires_at DESC,s.subscription_id`).bind(accountId, new Date().toISOString()).all();
    return results.flatMap(row => (row.allowed_subject == null ? [null] : unpackSubjects(row.allowed_subject)).map(allowedSubject => ({
      subscriptionId: row.subscription_id, planId: row.plan_id, planCode: row.plan_code, title: row.title,
      scopeType: row.scope_type, allowedBand: row.allowed_band, allowedSubject,
      grantedAt: row.granted_at, expiresAt: row.expires_at
    })));
  } catch (error) {
    if (/no such table.*user_subscriptions/i.test(error.message)) return [];
    throw error;
  }
}

async function familyStudents(db, identity) {
  if (!db || !identity?.sessionAccount || identity.role !== 'parent') return [];
  const { results } = await db.prepare(`SELECT s.id,s.student_id,s.display_name,s.grade_band,
      s.membership_status,s.membership_expires_at
    FROM parent_student_links l JOIN users s ON s.id=l.student_id
    WHERE l.parent_id=? AND s.role='student' AND s.status='active' ORDER BY s.display_name,s.id`).bind(identity.accountId).all();
  return results;
}

function accessView(selfRegistered, unrestricted, subscriptions, legacyExpiresAt = null) {
  return { selfRegistered, unrestricted, premium: unrestricted || subscriptions.length > 0,
    subscription: subscriptions[0] || (unrestricted && legacyExpiresAt ? { expiresAt: legacyExpiresAt } : null), subscriptions };
}

export async function getMembershipAccess(db, identity, { studentId, refresh = false } = {}) {
  if (!studentId && !refresh && identity?.membershipAccess) return identity.membershipAccess;
  if (identity?.sessionAccount) {
    const learner = ['student', 'parent'].includes(identity.role);
    if (!learner) return accessView(false, identity.role === 'admin', []);
    const children = identity.role === 'parent' ? await familyStudents(db, identity) : [];
    const child = studentId ? children.find(row => row.student_id === studentId) : children.length === 1 ? children[0] : null;
    if (identity.role === 'parent' && studentId && !child) fail(403, 'student_not_assigned', '当前家长账号未绑定该学员。');
    const legacy = (identity.legacyMembershipStatus ?? identity.membershipStatus) === 'active' ||
      (child?.membership_status === 'active' && (!child.membership_expires_at || child.membership_expires_at > new Date().toISOString()));
    return accessView(true, legacy, await activeSubscriptions(db, identity.role === 'student' ? identity.accountId : child?.id),
      identity.legacyMembershipExpiresAt || identity.membershipExpiresAt || child?.membership_expires_at);
  }
  const selfRegistered = await hasRegistration(db, identity);
  return accessView(selfRegistered, !selfRegistered && !identity?.trial && ['admin', 'student'].includes(identity?.role),
    selfRegistered ? await activeSubscriptions(db, identity.accountId) : []);
}

async function createRegisteredStudent(db, input) {
  const loginName = normalizedUsername(input.loginName);
  const displayName = typeof input.displayName === 'string' ? input.displayName.trim() : '';
  if (!usernamePattern.test(loginName) || !displayName || [...displayName].length > 50 || /[\u0000-\u001f]/.test(displayName)) {
    fail(400, 'invalid_account_name', '账号名须为 3–48 位字母、数字或 ._-，昵称须为 1–50 个字符。');
  }
  if (!validPassword(input.password)) {
    fail(400, 'invalid_password', passwordHint);
  }
  const stage = ['junior', 'senior', 'art_culture'].includes(input.stage) ? input.stage : 'senior';
  const gradeLabel = { junior: '初中', senior: '高中', art_culture: '艺考文化课' }[stage];
  const accountId = 'acct_' + randomHex(16);
  const studentId = 'stu_' + randomHex(16);
  const salt = randomHex(16);
  const now = new Date().toISOString();
  const digest = await passwordHash(input.password, salt);
  const session = await newSession(db, accountId, digest);
  try {
    await db.batch([
      db.prepare(`INSERT INTO student_profiles
        (student_id,display_alias,access_role,stage,grade_label,enrollment_category,province)
        VALUES (?,?,'student',?,?,'graduation_sprint','湖北省')`).bind(studentId, displayName, stage, gradeLabel),
      db.prepare(`INSERT INTO users (student_id,user_scene) VALUES (?,'online_member')`).bind(studentId),
      db.prepare(`INSERT INTO rbac_accounts
        (account_id,login_name,display_name,role,student_id,credential_hash,created_at,updated_at)
        VALUES (?,?,?,'student',?,?,?,?)`).bind(accountId, loginName, displayName, studentId, randomHex(32), now, now),
      db.prepare(`INSERT INTO student_registration_credentials (account_id,password_salt,password_hash)
        VALUES (?,?,?)`).bind(accountId, salt, digest),
      session.statement
    ]);
  } catch (error) {
    if (/UNIQUE constraint.*login_name/i.test(error.message)) fail(409, 'account_already_exists', '该账号名已使用。');
    throw error;
  }
  return { accessCode: session.accessCode, identity: { role: 'student', accountId, studentId,
    loginName, displayName, selfRegistered: true } };
}

async function loginRegisteredStudent(db, input) {
  const loginName = normalizedUsername(input.loginName);
  const password = typeof input.password === 'string' && input.password.length <= 128 ? input.password : '';
  if (!usernamePattern.test(loginName) || !password) fail(401, 'invalid_credentials', '账号或密码错误。');
  const row = await db.prepare(`SELECT a.account_id,a.student_id,a.login_name,a.display_name,c.password_hash,c.password_salt
    FROM student_registration_credentials c JOIN rbac_accounts a ON a.account_id=c.account_id
    WHERE a.login_name=? AND a.role='student' AND a.active=1`).bind(loginName).first();
  const digest = await passwordHash(password, row?.password_salt || '0'.repeat(32));
  if (!constantTimeEqual(digest, row?.password_hash || '0'.repeat(64)) || !row) {
    fail(401, 'invalid_credentials', '账号或密码错误。');
  }
  const session = await newSession(db, row.account_id, digest);
  const [, inserted] = await db.batch([
    db.prepare('DELETE FROM student_login_sessions WHERE account_id=? AND expires_at<=?')
      .bind(row.account_id, new Date().toISOString()),
    session.statement
  ]);
  if (!inserted.meta?.changes) fail(401, 'invalid_credentials', '账号或密码错误。');
  return { accessCode: session.accessCode, identity: registeredIdentity(row) };
}

function requireStudent(identity) {
  if (!identity) fail(401, 'login_required', '请先注册或登录学员账号。');
  if (identity.role !== 'student' || !identity.accountId || identity.trial) {
    fail(403, 'student_account_required', '请使用独立学员账号办理会员。');
  }
}

function requireRedeemer(identity) {
  if (identity?.sessionAccount && identity.role === 'parent') return;
  requireStudent(identity);
}

function requireAdmin(identity) {
  if (!identity) fail(401, 'login_required', '请先登录教务管理员账号。');
  if (identity.role !== 'admin') fail(403, 'admin_required', '只有教务管理员可管理会员。');
}

function planView(row) {
  const active = Boolean(row.is_active ?? row.active);
  const defaultDays = row.default_days ?? row.duration_days;
  return {
    planId: row.plan_id, planCode: row.plan_code || row.plan_id, title: row.title, description: row.description,
    durationDays: defaultDays, defaultDays, priceCents: row.price_cents, active, isActive: active,
    trackBand: row.track_band, scopeType: row.scope_type, sortOrder: row.sort_order, badgeText: row.badge_text,
    features: JSON.parse(row.features_json || '[]')
  };
}

async function listPlans(db) {
  const { results } = await db.prepare('SELECT * FROM membership_plans ORDER BY sort_order,plan_id').all();
  return results.map(planView);
}

async function selectActivePlan(db, id, { allowFree = false } = {}) {
  const plan = await db.prepare(`SELECT * FROM membership_plans
    WHERE (plan_code=?1 OR plan_id=?1) AND is_active=1 ORDER BY plan_code=?1 DESC LIMIT 1`)
    .bind(typeof id === 'string' ? id : '').first();
  if (!plan || (!allowFree && plan.scope_type === 'free')) fail(400, 'invalid_membership_plan', '请选择可办理的会员套餐。');
  return plan;
}

async function studentForIdentity(db, identity, studentId = '') {
  if (identity.role === 'parent') {
    const children = await familyStudents(db, identity);
    const child = studentId ? children.find(row => row.student_id === studentId) : children.length === 1 ? children[0] : null;
    if (!child) fail(studentId ? 403 : 400, studentId ? 'student_not_assigned' : 'student_required',
      studentId ? '当前账号未绑定该学员。' : '请选择要开通会员的学员。');
    return { accountId: child.id, studentId: child.student_id, gradeBand: child.grade_band, unifiedId: child.id };
  }
  if (studentId && studentId !== identity.studentId) fail(403, 'student_not_assigned', '当前账号无权操作此学员。');
  const profile = await db.prepare('SELECT stage FROM student_profiles WHERE student_id=?').bind(identity.studentId).first();
  return { accountId: identity.accountId, studentId: identity.studentId,
    gradeBand: identity.gradeBand || profile?.stage || '', unifiedId: identity.sessionAccount ? identity.accountId : null };
}

async function findStudent(db, identifier, byLogin = false) {
  const sql = byLogin ? 'username=?1 COLLATE NOCASE' : '(student_id=?1 OR id=?1)';
  const unified = await db.prepare(`SELECT id,student_id,grade_band FROM users
    WHERE ${sql} AND role='student' AND status='active' AND id IS NOT NULL`).bind(identifier).first();
  if (unified) return { accountId: unified.id, studentId: unified.student_id, gradeBand: unified.grade_band, unifiedId: unified.id };
  const legacyWhere = byLogin ? 'r.login_name=?1 COLLATE NOCASE' : '(r.student_id=?1 OR r.account_id=?1)';
  const legacy = await db.prepare(`SELECT r.account_id,r.student_id,s.stage FROM rbac_accounts r
    JOIN student_profiles s ON s.student_id=r.student_id
    WHERE ${legacyWhere} AND r.role='student' AND r.active=1
      AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id=r.account_id)`).bind(identifier).first();
  if (legacy) return { accountId: legacy.account_id, studentId: legacy.student_id, gradeBand: legacy.stage, unifiedId: null };
  fail(404, 'student_account_not_found', '未找到该学员账号。');
}

// Membership records still reference the original account registry. Unified-only
// students get a compatibility row with no usable legacy password or token.
function ensureMembershipAccount(db, student, now) {
  return db.prepare(`INSERT INTO rbac_accounts
      (account_id,login_name,display_name,role,student_id,credential_hash,created_at,updated_at)
    SELECT id,'#membership:' || id,display_name,'student',student_id,?,?,? FROM users
    WHERE id=? AND role='student' AND status='active' ON CONFLICT(account_id) DO NOTHING`)
    .bind(randomHex(32), now, now, student.accountId);
}

function requestedMembershipSubjects(input) {
  const array = input.allowed_subjects ?? input.allowedSubjects;
  if (array != null) {
    if (!Array.isArray(array)) fail(400, 'invalid_membership_subject', '请以学科列表提交所选学科。');
    return array;
  }
  const scalar = input.allowedSubject ?? input.subjectKey ?? input.subject;
  return scalar === 'selectable' ? scalar : scalar ? [scalar] : undefined;
}

function normalizeSubjectList(values, band) {
  const available = band === 'all' ? Object.keys(subjects) : subjectsByBand[band] || [];
  const keys = values.map(value => typeof value === 'string' ? normalizeMembershipSubject(value) : '');
  if (!keys.length || new Set(keys).size !== keys.length || keys.some(key => !available.includes(key))) {
    fail(400, 'invalid_membership_subject', '请至少选择一门学段支持的学科，且不要重复选择。');
  }
  return keys;
}

function unpackSubjects(value) {
  if (!value || value === 'selectable') return [];
  if (!value.startsWith('[')) return [value];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function packSubjects(keys) {
  return keys.length > 1 ? JSON.stringify(keys) : keys[0] ?? null;
}

function resolveGrantBand(plan, input, student) {
  const rawBand = input.allowed_band ?? input.allowedBand;
  const requestedBand = normalizeMembershipBand(rawBand);
  const studentBand = normalizeMembershipBand(student?.gradeBand);
  if ((rawBand && !requestedBand) || (plan.track_band !== 'all' && requestedBand && requestedBand !== plan.track_band)) {
    fail(400, 'invalid_membership_band', '请选择与套餐适用范围一致的学段。');
  }
  const allowedBand = plan.track_band === 'all' ? (requestedBand && requestedBand !== 'all' ? requestedBand : studentBand || 'all') : plan.track_band;
  if (studentBand && allowedBand !== 'all' && studentBand !== allowedBand) {
    fail(400, 'membership_band_mismatch', '此套餐的适用学段与学员档案不一致。');
  }
  return allowedBand;
}

function grantScope(plan, input, student, { selectable = false } = {}) {
  const allowedBand = resolveGrantBand(plan, input, student);
  if (plan.scope_type === 'free') return { allowedBand, allowedSubject: null };
  const requested = requestedMembershipSubjects(input);
  if (selectable && (requested === 'selectable' || (requested === undefined && plan.scope_type === 'single_subject'))) {
    return { allowedBand, allowedSubject: 'selectable' };
  }
  if (requested === undefined && plan.scope_type !== 'single_subject') return { allowedBand, allowedSubject: null };
  if (!Array.isArray(requested)) fail(400, 'invalid_membership_subject', '请选择当前学段支持的学科。');
  return { allowedBand, allowedSubject: packSubjects(normalizeSubjectList(requested, allowedBand)) };
}

export async function prepareDirectMembership(db, student, input, { now, renew = false } = {}) {
  const plan = await selectActivePlan(db, input.planCode, { allowFree: true });
  const track = normalizeMembershipBand(student.gradeBand);
  const available = subjectsByBand[track];
  const requested = requestedMembershipSubjects(input);
  const selected = requested === undefined ? [] : Array.isArray(requested) ? normalizeSubjectList(requested, track) : null;
  if (!available || !selected) fail(400, 'invalid_membership_subject', '请选择当前学段支持的学科。');
  const grantInput = selected.length ? { allowedSubjects: selected } : {};
  const { allowedBand, allowedSubject } = grantScope(plan, grantInput, student);
  const chosenScopes = unpackSubjects(allowedSubject);
  const correctedSubjects = track === 'art' && ['all_subjects','full_sprint'].includes(plan.scope_type) && student.studentId
    ? await getStudentArtSubjectOverride(db, student.studentId) : null;
  const scope = correctedSubjects ? [{ allowedBand, allowedSubject: packSubjects(correctedSubjects) }] :
    chosenScopes.length ? chosenScopes.map(subject => ({ allowedBand, allowedSubject: subject })) :
    [{ allowedBand, allowedSubject: null }];
  const validDays = input.validDays ?? plan.default_days;
  const days = plan.scope_type === 'free' && !renew && Number(validDays) === 0 ? 0 : grantDays(plan, { durationDays: validDays });
  const modifier = '+' + days + ' days';
  const expiresAt = new Date(Date.parse(now) + days * day).toISOString();
  const statements = [ensureMembershipAccount(db, student, now)];
  for (const { allowedBand, allowedSubject } of scope) {
    const active = `s.account_id=?1 AND s.plan_id=?2 AND s.allowed_band=?3 AND s.allowed_subject IS ?4
      AND s.revoked_at IS NULL AND s.expires_at>?5`;
    const learner = `EXISTS(SELECT 1 FROM users u WHERE u.id=?1 AND u.role='student' AND u.status='active')`;
    if (renew) statements.push(db.prepare(`UPDATE user_subscriptions SET expires_at=strftime('%Y-%m-%dT%H:%M:%fZ',expires_at,?6)
      WHERE subscription_id=(SELECT s.subscription_id FROM user_subscriptions s WHERE ${active}
        ORDER BY s.expires_at DESC,s.subscription_id DESC LIMIT 1) AND ${learner}`)
      .bind(student.accountId, plan.plan_id, allowedBand, allowedSubject, now, modifier));
    const sourceId = 'direct_' + randomHex(16);
    statements.push(db.prepare(`INSERT INTO user_subscriptions
      (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
      SELECT ?6,?1,?2,'offline',?7,?5,?8,?9,?10,?3,?4 WHERE ${learner}
      AND NOT EXISTS (SELECT 1 FROM user_subscriptions s WHERE ${active})`)
      .bind(student.accountId, plan.plan_id, allowedBand, allowedSubject, now,
        'sub_' + sourceId, sourceId, expiresAt, plan.plan_code, plan.scope_type));
  }
  const preferred = track === 'senior' ? ['cn','math','en','politics','hist','geo'] : track === 'art' ? defaultArtSubjects : available;
  return { plan: planView(plan), planSubjects: correctedSubjects || (selected.length ? selected : preferred), statements, validDays: days };
}

export async function listDirectMembershipSubscriptions(db, accountIds) {
  if (!accountIds.length) return new Map();
  const { results = [] } = await db.prepare(`SELECT s.subscription_id,s.account_id,p.plan_id,p.title,s.granted_at,s.expires_at,
      COALESCE(s.plan_code,p.plan_code,p.plan_id) AS plan_code,COALESCE(s.scope_type,p.scope_type,'all_subjects') AS scope_type,
      COALESCE(s.allowed_band,p.track_band,'all') AS allowed_band,s.allowed_subject
    FROM user_subscriptions s JOIN membership_plans p ON p.plan_id=s.plan_id
    WHERE s.account_id IN (SELECT value FROM json_each(?)) AND s.revoked_at IS NULL
    ORDER BY s.expires_at DESC,s.subscription_id`).bind(JSON.stringify(accountIds)).all();
  const time = new Date().toISOString();
  const memberships = new Map();
  for (const row of results) {
    const grants = memberships.get(row.account_id) || [];
    for (const allowedSubject of row.allowed_subject == null ? [null] : unpackSubjects(row.allowed_subject)) {
      if (grants.some(value => value.planCode === row.plan_code && value.allowedBand === row.allowed_band &&
          value.allowedSubject === allowedSubject)) continue;
      grants.push({ subscriptionId: row.subscription_id, planId: row.plan_id, planCode: row.plan_code, title: row.title,
        scopeType: row.scope_type, allowedBand: row.allowed_band, allowedSubject,
        grantedAt: row.granted_at, expiresAt: row.expires_at, active: row.expires_at > time });
    }
    memberships.set(row.account_id, grants);
  }
  return memberships;
}

export function directMembershipSubjects(band, subscriptions) {
  const available = subjectsByBand[band] || [];
  const grants = subscriptions.filter(item => item.active && item.scopeType !== 'free' && (item.allowedBand === band || item.allowedBand === 'all'));
  return grants.some(item => item.scopeType !== 'single_subject' && item.allowedSubject == null) ? available.slice() :
    available.filter(subject => grants.some(item => item.allowedSubject === subject));
}

async function redeemActivationCode(db, identity, input) {
  const code = typeof input.code === 'string' ? input.code.trim().toUpperCase() : '';
  if (!activationPattern.test(code)) fail(400, 'invalid_activation_code', '请输入有效的套餐激活码。');
  const now = new Date().toISOString();
  const digest = await hash('membership-activation', code);
  const target = await studentForIdentity(db, identity, input.studentId ?? input.student_id);
  const done = async () => ({
    ok: true, studentId: target.studentId,
    ...await getMembershipAccess(db, identity, { studentId: identity.role === 'parent' ? target.studentId : undefined, refresh: true })
  });
  const activation = await db.prepare(`SELECT c.code_id,c.redeemed_by_account_id,c.allowed_subject,
      COALESCE(c.scope_type,p.scope_type) AS scope_type,COALESCE(c.allowed_band,p.track_band) AS allowed_band,
      COALESCE(c.plan_code,p.plan_code) AS plan_code
    FROM activation_codes c JOIN membership_plans p ON p.plan_id=c.plan_id WHERE c.code_hash=?1
      AND (c.redeemed_by_account_id=?2 OR (c.redeemed_at IS NULL AND c.revoked_at IS NULL AND c.status='unused'
        AND c.expires_at>?3 AND (c.assigned_account_id IS NULL OR c.assigned_account_id=?2)))`)
    .bind(digest, target.accountId, now).first();
  if (!activation) fail(409, 'activation_unavailable', '激活码无效、已使用、已作废或已过期。');
  if (activation.redeemed_by_account_id === target.accountId) return done();
  const supplied = requestedMembershipSubjects(input);
  const requested = Array.isArray(supplied) && !supplied.length ? undefined : supplied;
  const plan = { track_band: activation.allowed_band, scope_type: activation.scope_type };
  const allowedBand = resolveGrantBand(plan, {}, target);
  const fixed = unpackSubjects(activation.allowed_subject);
  if (activation.allowed_subject === 'selectable' && requested === undefined) {
    const options = (subjectsByBand[allowedBand] || []).map(value => ({
      value, label: `${bandLabels[allowedBand]} · ${subjects[value]}`
    }));
    fail(409, 'activation_subject_required', '请选择要授权的学科。', { allowedBand, subjects: options, multiple: true });
  }
  if (requested !== undefined && !Array.isArray(requested)) {
    fail(400, 'invalid_membership_subject', '请选择当前学段支持的学科。');
  }
  const selected = requested ? normalizeSubjectList(requested, allowedBand) : undefined;
  if (fixed.length && selected && (selected.length !== fixed.length || selected.some(subject => !fixed.includes(subject)))) {
    fail(400, 'activation_subject_fixed', '该激活码已指定授权学科。');
  }
  const allowed = fixed.length ? fixed : selected;
  const scope = grantScope(plan, { allowedSubjects: allowed }, target);
  const [_, result] = await db.batch([
    ensureMembershipAccount(db, target, now),
    db.prepare(`UPDATE activation_codes SET redeemed_by_account_id=?1,redeemed_at=?2,status='used',used_at=?2,
        used_by_parent_id=?3,used_by_student_id=?4,allowed_band=?5,allowed_subject=?6,
        scope_type=?7,plan_code=?8
      WHERE code_id=?9 AND redeemed_at IS NULL AND revoked_at IS NULL AND status='unused' AND expires_at>?2
        AND (assigned_account_id IS NULL OR assigned_account_id=?1)
        AND (?4 IS NULL OR EXISTS(SELECT 1 FROM users u WHERE u.id=?4 AND u.role='student' AND u.status='active'
          AND (?3 IS NULL OR EXISTS(SELECT 1 FROM parent_student_links l JOIN users p ON p.id=l.parent_id
            WHERE l.student_id=u.id AND l.parent_id=?3 AND p.status='active' AND p.role='parent'))))`)
      .bind(target.accountId, now, identity.role === 'parent' ? identity.accountId : null, target.unifiedId,
        scope.allowedBand, scope.allowedSubject, activation.scope_type, activation.plan_code, activation.code_id)
  ]);
  if (!Number(result?.meta?.changes) && !await db.prepare(`SELECT 1 FROM activation_codes
      WHERE code_id=? AND redeemed_by_account_id=?`).bind(activation.code_id, target.accountId).first()) {
    fail(409, 'activation_unavailable', '激活码无效、已使用、已作废或已过期。');
  }
  return done();
}

function paymentEndpoint(env) {
  if (typeof env.MEMBERSHIP_PAYMENT_SECRET !== 'string' || env.MEMBERSHIP_PAYMENT_SECRET.length < 32) return null;
  try {
    const url = new URL(env.MEMBERSHIP_PAYMENT_URL);
    return url.protocol === 'https:' && !url.username && !url.password ? url : null;
  } catch {
    return null;
  }
}

async function requestOpening(env, identity, input) {
  const db = env.DB;
  const plan = await selectActivePlan(db, input.planCode ?? input.planId);
  const student = await studentForIdentity(db, identity, input.studentId);
  const choice = requestedMembershipSubjects(input);
  if (Array.isArray(choice) && choice.length > 1) {
    fail(400, 'membership_opening_subject_limit', '在线订单一次只能办理一门指定学科，多科请通过激活码办理。');
  }
  const { allowedBand, allowedSubject } = grantScope(plan, input, student);
  if (!['online', 'offline'].includes(input.channel)) fail(400, 'invalid_opening_channel', '请选择办理方式。');
  const online = input.channel === 'online';
  const checkout = online ? paymentEndpoint(env) : null;
  if (online && (!checkout || !plan.price_cents)) fail(503, 'online_payment_unavailable', '此套餐可通过激活码或线下办理。');
  const requestId = 'mem_' + randomHex(16);
  const now = new Date().toISOString();
  await db.batch([ensureMembershipAccount(db, student, now), db.prepare(`INSERT INTO membership_opening_requests
    (request_id,account_id,plan_id,duration_days,channel,amount_cents,created_at,plan_code,scope_type,allowed_band,allowed_subject)
    VALUES (?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT(account_id,plan_id,channel) WHERE status='pending' DO NOTHING`)
    .bind(requestId, student.accountId, plan.plan_id, plan.default_days, input.channel, online ? plan.price_cents : null,
      now, plan.plan_code, plan.scope_type, allowedBand, allowedSubject)]);
  const order = await db.prepare(`SELECT request_id,amount_cents,allowed_subject FROM membership_opening_requests
    WHERE account_id=? AND plan_id=? AND channel=? AND status='pending'`)
    .bind(student.accountId, plan.plan_id, input.channel).first();
  if (!order) fail(409, 'opening_request_changed', '订单状态已更新，请刷新会员状态。');
  if (order.allowed_subject !== allowedSubject) fail(409, 'opening_subject_pending', '已有该套餐待处理订单，请先完成或取消原订单。');
  if (checkout) {
    checkout.searchParams.set('order_id', order.request_id);
    checkout.searchParams.set('amount_cents', String(order.amount_cents));
    checkout.searchParams.set('currency', 'CNY');
  }
  return { ok: true, requestId: order.request_id, ...(checkout ? { paymentUrl: checkout.href } : {}) };
}

async function receivePayment(request, env) {
  const secret = env.MEMBERSHIP_PAYMENT_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) fail(503, 'payment_unconfigured', '支付回调尚未配置。');
  const timestamp = request.headers.get('X-Payment-Timestamp') || '';
  const signature = request.headers.get('X-Payment-Signature') || '';
  if (!/^\d{10}$/.test(timestamp) || Math.abs(Date.now() - Number(timestamp) * 1000) > 300_000 ||
      !/^[a-f0-9]{64}$/i.test(signature)) fail(401, 'invalid_payment_signature', '支付回调签名无效。');
  const reader = request.body?.getReader();
  const chunks = [];
  let bytes = 0;
  while (reader) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > 8192) {
      await reader.cancel();
      fail(413, 'payment_body_too_large', '支付回调请求过长。');
    }
    chunks.push(value);
  }
  const signedBody = new Uint8Array(timestamp.length + 1 + bytes);
  signedBody.set(encoder.encode(timestamp + '.'));
  let offset = timestamp.length + 1;
  for (const chunk of chunks) {
    signedBody.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['verify']);
  if (!await crypto.subtle.verify('HMAC', key, unhex(signature), signedBody)) {
    fail(401, 'invalid_payment_signature', '支付回调签名无效。');
  }
  let event;
  try { event = JSON.parse(new TextDecoder().decode(signedBody.subarray(timestamp.length + 1))); }
  catch { fail(400, 'invalid_payment_event', '支付回调数据无效。'); }
  if (!event || !/^mem_[a-f0-9]{32}$/.test(event.orderId || '') || !/^[a-zA-Z0-9_.:-]{1,128}$/.test(event.eventId || '') ||
      event.currency !== 'CNY' || event.status !== 'paid' || !Number.isSafeInteger(event.amountCents) || event.amountCents < 1) {
    fail(400, 'invalid_payment_event', '支付回调数据无效。');
  }
  const now = new Date().toISOString();
  const changed = await env.DB.prepare(`UPDATE membership_opening_requests SET status='approved',completed_at=?,
    completed_by='payment_callback',provider_event_id=?
    WHERE request_id=? AND channel='online' AND status='pending' AND amount_cents=?
      AND NOT EXISTS (SELECT 1 FROM membership_opening_requests WHERE provider_event_id=?)
    RETURNING request_id`).bind(now, event.eventId, event.orderId, event.amountCents, event.eventId).first();
  if (changed) return { ok: true };
  const duplicate = await env.DB.prepare(`SELECT 1 FROM membership_opening_requests
    WHERE request_id=? AND provider_event_id=? AND amount_cents=? AND status='approved'`)
    .bind(event.orderId, event.eventId, event.amountCents).first();
  if (!duplicate) fail(409, 'payment_order_mismatch', '订单和支付确认信息不匹配。');
  return { ok: true };
}

async function createActivationCodes(db, identity, input) {
  const plan = await selectActivePlan(db, input.plan_code ?? input.planCode ?? input.planId, { allowFree: true });
  const count = Number(input.count ?? 1);
  if (!Number.isInteger(count) || count < 1 || count > 50) fail(400, 'invalid_code_count', '每批请选择 1–50 个激活码。');
  const duration = plan.scope_type === 'free' ? 1 : grantDays(plan, input);
  const loginName = normalizedUsername(input.loginName);
  const studentId = input.studentId ?? input.student_id;
  const assigned = studentId ? await findStudent(db, studentId) : loginName ? await findStudent(db, loginName, true) : null;
  const { allowedBand, allowedSubject } = grantScope(plan, input, assigned, { selectable: true });
  const now = new Date().toISOString();
  const expiry = new Date(Date.now() + 365 * day).toISOString();
  const codes = await Promise.all(Array.from({ length: count }, async () => {
    const groups = randomHex(12).toUpperCase().match(/.{4}/g);
    const code = 'KDXD-' + groups.join('-');
    const codeId='act_'+randomHex(16);
    return { code,codeId, statement: db.prepare(`INSERT INTO activation_codes
      (code_id,code_hash,code_suffix,plan_id,duration_days,assigned_account_id,created_by,created_at,expires_at,
       plan_code,plan_name,scope_type,allowed_band,allowed_subject)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(codeId, await hash('membership-activation', code),
      groups.at(-1), plan.plan_id, duration, assigned?.accountId || null, identity.accountId || 'admin',
      now, expiry, plan.plan_code, plan.title, plan.scope_type, allowedBand, allowedSubject) };
  }));
  const batch=await issueBatch(db,codes.map(c=>c.codeId),input.batchNote);
  await db.batch([...(assigned ? [ensureMembershipAccount(db, assigned, now)] : []), ...codes.map(entry => entry.statement),batch.statement]);
  return { ok: true, batchId:batch.batchId,codes: codes.map(entry => entry.code) };
}

async function issueAdminCodes(db, identity, input, services) {
  const kind = input.kind ?? 'plan';
  issueNote(input.batchNote);
  if (kind === 'plan') return createActivationCodes(db, identity, input);
  const count = Number(input.count ?? 1);
  const durationDays = Number(input.durationDays ?? 90);
  if (!Number.isInteger(count) || count < 1 || count > 50 || !Number.isInteger(durationDays) || durationDays < 1 || durationDays > 1095) {
    fail(400, 'invalid_activation_batch', '请填写 1–50 个码、1–1095 天的有效期。');
  }
  if (kind === 'family') {
    if (!identity.sessionAccount) fail(403, 'admin_session_required', '请使用教务账号登录后再签发家庭码。');
    return services.createFamilyCodes(db, identity, { planName: input.planName, count, durationDays,batchNote:input.batchNote }, true);
  }
  if (kind !== 'access') fail(400, 'invalid_code_kind', '请选择激活码类型。');
  if (!['member', 'camp_member'].includes(input.planLevel) || !input.userScene ||
      !Array.isArray(input.subjectKeys)) fail(400, 'invalid_access_scope', '请核对访问码的会员等级、教学类别和报名学科。');
  await services.ensureD1Tables(db);
  const issued = await services.generateMemberCodes(db, { count, durationDays, planLevel: input.planLevel,
    userScene: input.userScene, subjectKeys: input.subjectKeys, batchNote: input.batchNote }, identity.accountId || 'admin');
  return { ok: true, batchId:issued.batchId, codes: issued.codes.map(row => row.code) };
}

async function revokeActivationCode(db, input) {
  const codeId = typeof input.codeId === 'string' ? input.codeId : '';
  const changed = codeId.startsWith('access_')
    ? await db.prepare(`UPDATE member_activation_codes SET status='revoked'
        WHERE created_by GLOB 'access_*/*' AND substr(created_by,1,instr(created_by,'/')-1)=?
          AND status='unused' RETURNING 1 AS changed`).bind(codeId).first()
    : await db.prepare(`UPDATE activation_codes SET revoked_at=?1,status='revoked'
        WHERE code_id=?2 AND redeemed_at IS NULL AND revoked_at IS NULL AND status='unused'
          AND ((code IS NULL AND expires_at>?1) OR code_id GLOB 'act_family_*') RETURNING code_id`)
      .bind(new Date().toISOString(), codeId).first();
  if (!changed) fail(409, 'activation_unavailable', '该激活码已兑换、已作废或不存在。');
  return { ok: true };
}

function grantDays(plan, input) {
  const duration = Number(input.durationDays ?? input.defaultDays ?? plan.default_days);
  if (!Number.isInteger(duration) || duration < 1 || duration > 1095) {
    fail(400, 'invalid_membership_duration', '有效期应为 1 至 1095 天。');
  }
  return duration;
}

async function editPlan(db, input) {
  const code = typeof (input.planCode ?? input.planId) === 'string' ? (input.planCode ?? input.planId).trim() : '';
  if (!/^[a-z][a-z0-9_]{1,47}$/.test(code)) fail(400, 'invalid_membership_plan', '等级编码须为 2–48 位小写字母、数字或下划线。');
  const existing = await db.prepare('SELECT * FROM membership_plans WHERE plan_code=?1 OR plan_id=?1 ORDER BY plan_code=?1 DESC LIMIT 1')
    .bind(code).first();
  const title = typeof input.title === 'string' ? input.title.trim() : existing?.title;
  const description = typeof input.description === 'string' ? input.description.trim() : existing?.description;
  const scope = existing?.scope_type ?? input.scopeType;
  const band = existing?.track_band ?? input.trackBand;
  const duration = Number(input.defaultDays ?? input.durationDays ?? existing?.default_days);
  const price = Object.hasOwn(input, 'priceCents') ? input.priceCents : existing?.price_cents ?? null;
  const active = input.active ?? input.isActive ?? Boolean(existing?.is_active ?? 1);
  const badge = typeof input.badgeText === 'string' ? input.badgeText.trim() : existing?.badge_text ?? '';
  const features = input.features ?? (existing ? JSON.parse(existing.features_json) : []);
  const sort = Number(input.sortOrder ?? existing?.sort_order ?? 100);
  if (!title || [...title].length > 80 || typeof description !== 'string' || [...description].length > 500 ||
      !scopes.includes(scope) || !bands.includes(band) || (scope === 'single_subject' && band === 'all') ||
      !Number.isInteger(duration) || (scope === 'free' ? duration !== 0 : duration < 1 || duration > 1095) ||
      typeof active !== 'boolean' || !Number.isInteger(sort) || sort < 0 || sort > 10000 || [...badge].length > 40 ||
      !Array.isArray(features) || features.length > 20 ||
      features.some(feature => typeof feature !== 'string' || !feature.trim() || [...feature].length > 100) ||
      [title, description, badge, ...features].some(value => /\u517c\u804c|\u8bb8\u8001\u5e08/.test(value)) ||
      (price !== null && (!Number.isInteger(price) || price < 1 || price > 100_000_000))) {
    fail(400, 'invalid_plan_settings', '请输入有效的套餐天数、金额与启用状态。');
  }
  const row = await db.prepare(`INSERT INTO membership_plans
    (plan_id,title,description,duration_days,price_cents,display_order,active,plan_code,track_band,scope_type,
     default_days,sort_order,badge_text,features_json,is_active)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    ON CONFLICT(plan_id) DO UPDATE SET title=excluded.title,description=excluded.description,
      duration_days=excluded.duration_days,price_cents=excluded.price_cents,display_order=excluded.display_order,
      active=excluded.active,default_days=excluded.default_days,sort_order=excluded.sort_order,
      badge_text=excluded.badge_text,features_json=excluded.features_json,is_active=excluded.is_active
    RETURNING *`).bind(existing?.plan_id || code, title, description, duration, price, sort, Number(active),
    existing?.plan_code || code, band, scope, duration, sort, badge, JSON.stringify(features.map(feature => feature.trim())), Number(active)).first();
  return { ok: true, plan: planView(row) };
}

async function adminSubscriptions(db, studentId) {
  const student = await findStudent(db, studentId);
  return { ok: true, subscriptions: await activeSubscriptions(db, student.accountId) };
}

async function grantMembership(db, identity, input) {
  const student = await findStudent(db, input.studentId || input.accountId || '');
  const planKey = input.planCode ?? input.planId;
  const replacement = typeof input.replacesSubscriptionId === 'string' ? input.replacesSubscriptionId : '';
  const removing = planKey === 'free';
  if (removing && !replacement) fail(400, 'subscription_required', '请选择需要调整的有效订阅。');
  const plan = removing ? null : await selectActivePlan(db, planKey);
  const scope = plan ? grantScope(plan, input, student) : null;
  const current = new Date();
  const now = current.toISOString();
  const source = 'manual_' + randomHex(16);
  const id = 'sub_' + source;
  const statements = [];
  if (plan) statements.push(ensureMembershipAccount(db, student, now), db.prepare(`INSERT INTO user_subscriptions
    (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,plan_code,scope_type,allowed_band,allowed_subject)
    SELECT ?1 || CASE WHEN picked.key=0 THEN '' ELSE ':' || picked.value END,
      ?2,?3,'offline',?4 || CASE WHEN picked.key=0 THEN '' ELSE ':' || picked.value END,
      ?5,?6,?7,?8,?9,picked.value
    FROM json_each(?10) AS picked
    WHERE (?11='' OR EXISTS(SELECT 1 FROM user_subscriptions s WHERE s.subscription_id=?11
      AND s.account_id=?2 AND s.revoked_at IS NULL AND s.expires_at>?5))
      AND EXISTS(SELECT 1 FROM rbac_accounts r WHERE r.account_id=?2 AND r.active=1 AND r.role='student')
      AND (?12 IS NULL OR EXISTS(SELECT 1 FROM users WHERE id=?12 AND status='active' AND role='student'))`)
    .bind(id, student.accountId, plan.plan_id, source, now,
      new Date(current.getTime() + grantDays(plan, input) * day).toISOString(),
      plan.plan_code, plan.scope_type, scope.allowedBand,
      JSON.stringify(scope.allowedSubject == null ? [null] : unpackSubjects(scope.allowedSubject)), replacement, student.unifiedId));
  if (replacement) statements.push(db.prepare(`UPDATE user_subscriptions SET revoked_at=?1
    WHERE subscription_id=?2 AND account_id=?3 AND revoked_at IS NULL AND expires_at>?1
      AND (?4 IS NULL OR EXISTS(SELECT 1 FROM user_subscriptions WHERE subscription_id=?4))`)
    .bind(now, replacement, student.accountId, plan ? id : null));
  statements.push(db.prepare(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
    SELECT ?1,(SELECT id FROM users WHERE id=?2),?3,?4,?5
    WHERE EXISTS (SELECT 1 FROM user_subscriptions WHERE subscription_id=?6 AND account_id=?4
      AND (?7=0 OR revoked_at=?5))`)
    .bind('audit_' + randomHex(16), identity.accountId || null,
      removing ? 'membership_subscription_revoked' : replacement ? 'membership_subscription_changed' : 'membership_subscription_granted',
      student.accountId, now, removing ? replacement : id, Number(removing)));
  const result = await db.batch(statements);
  if (!Number(result[plan ? 1 : 0]?.meta?.changes)) {
    fail(409, 'membership_subscription_unavailable', '学员或订阅状态已发生变化，请刷新后重试。');
  }
  return { ok: true, subscriptions: await activeSubscriptions(db, student.accountId) };
}

async function editOpeningRequest(db, identity, input) {
  const requestId = typeof input.requestId === 'string' ? input.requestId : '';
  const action = input.action;
  if (!['approved', 'cancelled'].includes(action)) fail(400, 'invalid_opening_action', '请选择有效的办理操作。');
  const completed = await db.prepare(`UPDATE membership_opening_requests SET status=?,completed_at=?,completed_by=?
    WHERE request_id=? AND status='pending' AND channel='offline'
      AND (?='cancelled' OR EXISTS (SELECT 1 FROM rbac_accounts
        WHERE rbac_accounts.account_id=membership_opening_requests.account_id AND active=1 AND role='student'))
    RETURNING request_id`).bind(action, new Date().toISOString(), identity.accountId || 'admin', requestId, action).first();
  if (!completed) fail(409, 'opening_request_unavailable', '该线下办理申请已处理或对应账号已停用。');
  return { ok: true };
}

async function adminOverview(db, params) {
  const offset = Math.min(100000, Math.max(0, Math.trunc(Number(params.get('offset')) || 0)));
  const filter = params.get('codeStatus') || 'all';
  if (!['all', 'unused', 'used', 'revoked', 'expired'].includes(filter)) fail(400, 'invalid_code_status', '请核对激活码状态。');
  const suffix=(params.get('suffix')||'').trim().toUpperCase();
  const batch=(params.get('batch')||'').trim(),recipient=(params.get('owner')||'').trim();
  if(!/^[A-Z0-9]{0,6}$/.test(suffix)||batch.length>80||recipient.length>64||
    /(?:KDXD|MXU|MX)-[a-z0-9]{4}/i.test(batch+recipient))
    fail(400,'invalid_ledger_query','可输入 1 至 6 位尾号、批次或归属人。请勿填写完整激活码。');
  const tagged=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='activation_issue_batches'").first();
  const tags=tagged?'activation_issue_batches':'(SELECT NULL AS code_id,NULL AS batch_id,NULL AS note WHERE 0)';
  const [plans, codes, requests] = await Promise.all([
    listPlans(db),
    db.prepare(`WITH ledger AS (
      SELECT c.code_id,c.code_suffix,c.plan_id,c.plan_code,c.scope_type,c.allowed_band,c.allowed_subject,
      CASE WHEN c.revoked_at IS NOT NULL OR c.status='revoked' THEN 'revoked'
        WHEN c.redeemed_at IS NOT NULL OR c.status='used' THEN 'used'
        WHEN c.code IS NULL AND c.expires_at<=?1 THEN 'expired' ELSE 'unused' END AS status,
      c.duration_days,c.created_at,CASE WHEN c.code IS NULL THEN c.expires_at END AS expires_at,c.revoked_at,
      COALESCE(c.redeemed_at,c.used_at) AS redeemed_at,
      CASE WHEN c.code IS NULL THEN 'plan' ELSE 'family' END AS kind, c.plan_name,
      c.code IS NOT NULL AND c.code_id NOT GLOB 'act_family_*' AS read_only, '' AS batch_note,
      COALESCE(assigned_user.username,assigned.login_name) AS assigned_login,
      COALESCE(redeemed_user.username,redeemed.login_name,child.username,parent.username) AS redeemed_login,
      COALESCE(redeemed_user.display_name,redeemed.display_name,child.display_name,parent.display_name,
        assigned_user.display_name,assigned.display_name) AS owner_name,
      COALESCE(creator.display_name,creator.username,'') AS issuer_name
      FROM activation_codes c LEFT JOIN rbac_accounts assigned ON assigned.account_id=c.assigned_account_id
      LEFT JOIN users assigned_user ON assigned_user.id=c.assigned_account_id
      LEFT JOIN rbac_accounts redeemed ON redeemed.account_id=c.redeemed_by_account_id
      LEFT JOIN users redeemed_user ON redeemed_user.id=c.redeemed_by_account_id
      LEFT JOIN users child ON child.id=c.used_by_student_id
      LEFT JOIN users parent ON parent.id=c.used_by_parent_id
      LEFT JOIN users creator ON creator.id=c.created_by
      UNION ALL
      SELECT CASE WHEN a.created_by GLOB 'access_*/*' THEN substr(a.created_by,1,instr(a.created_by,'/')-1) END,
        substr(a.code,-4),NULL,NULL,NULL,s.user_scene,s.subject_keys_json,
        CASE WHEN a.status='redeemed' THEN 'used' ELSE a.status END,a.duration_days,a.created_at,
        NULL,NULL,NULLIF(a.redeemed_at,''),'access',CASE a.plan_level WHEN 'camp_member' THEN '全脱产会员' ELSE '自主提分会员' END,
        a.created_by NOT GLOB 'access_*/*',a.batch_note,NULL,a.redeemed_by_alias,
        NULLIF(a.redeemed_by_alias,''),COALESCE(ac.display_name,ac.username,'')
      FROM member_activation_codes a LEFT JOIN member_activation_scene_presets s ON s.code=a.code
        LEFT JOIN users ac ON ac.id=CASE WHEN a.created_by GLOB 'access_*/*'
          THEN substr(a.created_by,instr(a.created_by,'/')+1) ELSE a.created_by END)
      SELECT l.*,b.batch_id,b.note AS batch_label FROM ledger l LEFT JOIN ${tags} b ON b.code_id=l.code_id
      WHERE (?2='all' OR status=?2)
        AND (?4='' OR substr(upper(l.code_suffix),-length(?4))=?4)
        AND (?5='' OR instr(lower(COALESCE(b.batch_id,'')||' '||COALESCE(b.note,'')||' '||COALESCE(l.batch_note,'')||
          ' '||COALESCE(strftime('%Y-%m-%d %H:%M',l.created_at,'+8 hours'),'')),lower(?5))>0)
        AND (?6='' OR instr(lower(COALESCE(l.owner_name,'')||' '||COALESCE(l.assigned_login,'')||
          ' '||COALESCE(l.redeemed_login,'')||' '||COALESCE(l.issuer_name,'')),lower(?6))>0)
      ORDER BY julianday(l.created_at) DESC,l.code_id DESC,l.code_suffix DESC LIMIT 81 OFFSET ?3`)
      .bind(new Date().toISOString(), filter, offset,suffix,batch,recipient).all(),
    db.prepare(`SELECT r.request_id,r.plan_id,r.plan_code,r.allowed_band,r.allowed_subject,r.channel,r.status,r.amount_cents,r.created_at,r.completed_at,
      COALESCE(u.username,a.login_name) AS login_name,a.display_name
      FROM membership_opening_requests r JOIN rbac_accounts a ON a.account_id=r.account_id
      LEFT JOIN users u ON u.id=a.account_id
      ORDER BY CASE WHEN r.status='pending' THEN 0 ELSE 1 END,r.created_at DESC LIMIT 80`).all()
  ]);
  return { ok: true, plans, hasMore: codes.results.length > 80, codes: codes.results.slice(0,80).map(row => ({
    ...row, readOnly: Boolean(row.read_only), allowed_subjects: unpackSubjects(row.allowed_subject)
  })), requests: requests.results };
}

export async function handleMembershipRequest(request, env, url, services) {
  const { resolveAccessIdentity, getSessionAccount, ensureD1Tables, readJsonBody, sameOrigin, reply,
    claimEnrollmentFromRequest } = services;
  requireMainHost(url);
  if (!env.DB) fail(503, 'd1_not_configured', '账号和会员服务暂不可用。');
  const path = url.pathname;
  const method = request.method;
  if (path === membershipPath + '/payment-callback' && method === 'POST') return reply(await receivePayment(request, env));
  if (method === 'POST' && !sameOrigin(request, url)) fail(403, 'origin_not_allowed', '请从主站发起请求。');
  if (path === '/api/v1/auth/logout' && method === 'POST') {
    const accessCode = request.headers.get('X-Paper-Access-Code') || '';
    if (isRegisteredStudentToken(accessCode) && /^MXU5-[a-f0-9]{64}$/.test(accessCode)) {
      await env.DB.prepare('DELETE FROM student_login_sessions WHERE token_hash=?')
        .bind(await hash('student-session', accessCode)).run();
    }
    return reply({ ok: true });
  }
  if (['/api/v1/auth/register', '/api/v1/auth/login'].includes(path) && method === 'POST') {
    const register = path.endsWith('/register');
    await rateLimit(env, request, register ? 'register' : 'login');
    const input = await readJsonBody(request, 4096);
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_account_input', '请填写账号资料。');
    if (register) await ensureD1Tables(env.DB);
    const result = register ? await createRegisteredStudent(env.DB, input) : await loginRegisteredStudent(env.DB, input);
    const claim = register ? await claimEnrollmentFromRequest(env.DB, request, result.identity.studentId, input.diagId).catch(() => null) : null;
    return reply({ ...await getSessionAccount(env, result.identity), accessCode: result.accessCode,
      ...(claim ? { diagnosisClaimed: claim } : {}) }, register ? 201 : 200, { 'Cache-Control': 'private, no-store' });
  }
  const identity = await resolveAccessIdentity(request, env, url);
  if (path === membershipPath && method === 'GET') {
    const plans = (await listPlans(env.DB)).filter(plan => plan.active);
    const access = await getMembershipAccess(env.DB, identity, { studentId: url.searchParams.get('studentId') || undefined });
    const students = (await familyStudents(env.DB, identity)).map(row => ({
      studentId: row.student_id, displayName: row.display_name, gradeBand: row.grade_band
    }));
    return reply({ ok: true, plans, ...access, students,
      canUpgrade: Boolean(identity?.accountId && !identity.trial && (identity.role === 'student' || students.length)),
      paymentConfigured: Boolean(paymentEndpoint(env)) });
  }
  if (path.startsWith(membershipPath + '/admin')) {
    requireAdmin(identity);
    if (path === membershipPath + '/admin' && method === 'GET') return reply(await adminOverview(env.DB, url.searchParams), 200, { 'Cache-Control': 'private, no-store' });
    if (path === membershipPath + '/admin/subscriptions' && method === 'GET') {
      return reply(await adminSubscriptions(env.DB, url.searchParams.get('studentId') || ''));
    }
    if (method === 'POST') {
      const input = await readJsonBody(request, 4096);
      if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_membership_input', '请输入有效的办理信息。');
      if (path === membershipPath + '/admin/codes') return reply(await issueAdminCodes(env.DB, identity, input, services), 201, { 'Cache-Control': 'private, no-store' });
      if (path === membershipPath + '/admin/revoke') return reply(await revokeActivationCode(env.DB, input));
      if (path === membershipPath + '/admin/plan') return reply(await editPlan(env.DB, input));
      if (path === membershipPath + '/admin/grant') return reply(await grantMembership(env.DB, identity, input));
      if (path === membershipPath + '/admin/opening') return reply(await editOpeningRequest(env.DB, identity, input));
    }
  }
  if (method === 'POST' && [membershipPath + '/redeem', membershipPath + '/opening'].includes(path)) {
    requireRedeemer(identity);
    await rateLimit(env, request, path.endsWith('/redeem') ? 'redeem' : 'opening', identity.accountId);
    const input = await readJsonBody(request, 4096);
    if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_membership_input', '请输入有效的办理信息。');
    try {
      return reply(path.endsWith('/redeem') ? await redeemActivationCode(env.DB, identity, input)
        : await requestOpening(env, identity, input));
    } catch (error) {
      if (error.code === 'activation_subject_required') return reply({ error: error.code, message: error.message, ...error.details }, error.status);
      throw error;
    }
  }
  return reply({ error: 'membership_route_not_found' }, 404);
}

export function membershipRequired(reply, access) {
  const finite = access?.subscriptions?.filter(grant => grant.allowedSubject != null) || [];
  const labels = membershipGrantLabels(finite);
  if (labels.length) {
    return reply({ error: 'membership_subject_locked',
      message: `当前为【${labels.join('、')}】权益，如需学习本学科请增购单科爆破卡或升级全科卡`,
      upgradeUrl: 'https://mrxu.uk/?module=member' }, 403);
  }
  return reply({ error: 'membership_required', message: '开通会员后可查看精细解析、在线练习、使用答疑和下载讲义。',
    upgradeUrl: 'https://mrxu.uk/?module=member' }, 403);
}

export function isMembershipProtectedRoute(path, method) {
  return path.startsWith('/api/v1/deeptutor/') || path === '/api/v1/vision/ocr' ||
    path.startsWith('/api/v1/downloads/') || path.startsWith('/api/v1/exams/') ||
    path.startsWith('/api/v1/packs/') || path === '/api/v1/manual/node-questions' ||
    path.startsWith('/api/v1/combat/scene-handout/') || path.startsWith('/api/v1/combat/wrong-book/') ||
    path === '/api/v1/combat/member/redeem' ||
    /^\/api\/plan\/(?:complete-activity|lesson-|recitation)/.test(path) ||
    /^\/api\/v1\/art-sprint\/(?:question-search|question-study|node-study|targeted-handout|recitation\/verify-item|yesterday-hub\/verify-question)/.test(path) ||
    (path.endsWith('/enrich-question') && method === 'POST') || /\/(?:handout-docx|lesson-handout-docx)$/.test(path) ||
    path === '/api/verify-handwriting';
}
