import { configureLearnerCategory, sceneAccount, sceneCategory } from './scene-routing.mjs';
import { readUnifiedRoleStudents } from './unified-account-store.mjs';

export {
  activateMembership, archiveExpiredMemberships, bindFamilyStudent, bootstrapAdminAccount, createActivationCodes,
  getStudentBindCode, listAccountAudit, listActivationCodes, listTeacherAssignments, listUnifiedAccounts, loginAccount,
  registerAccount, resolveAccountSession, revokeAccountSession, revokeActivationCode, SESSION_AGE_SECONDS,
  teacherAssignmentExistsSql, writeTeacherAssignment, writeUnifiedAccount
} from './unified-account-store.mjs';

const ROLES = ['admin', 'teacher', 'student', 'parent'];
const TOKEN = /^MXU4-([a-f0-9]{32})-([a-f0-9]{64})$/;
const ACCOUNT_ID = /^acct_[a-f0-9]{32}$/;
const STUDENT_ID = /^[a-zA-Z0-9_.-]{2,64}$/;
const SCOPE_COLUMNS = { teacher: 'teacher_account_id', parent: 'parent_account_id' };
const ACCOUNT_SELECT = `SELECT a.account_id, a.login_name, a.display_name, a.role, a.student_id, a.active, a.created_at, a.updated_at,
    u.user_scene, u.subject_keys_json, p.stage, p.target_score_tier,
    link.teacher_account_id, link.parent_account_id, teacher.display_name teacher_name, parent.display_name parent_name
  FROM rbac_accounts a LEFT JOIN student_profiles p ON p.student_id=a.student_id
  LEFT JOIN users u ON u.student_id=p.student_id LEFT JOIN rbac_student_links link ON link.student_id=p.student_id
  LEFT JOIN rbac_accounts teacher ON teacher.account_id=link.teacher_account_id
  LEFT JOIN rbac_accounts parent ON parent.account_id=link.parent_account_id`;
const STUDENT_SELECT = `SELECT p.student_id,p.display_alias,p.stage,p.target_score_tier,u.user_scene,u.subject_keys_json,
    json_extract(CASE WHEN json_valid(p.workspace_state_json) THEN p.workspace_state_json ELSE '{}' END,
      '$.v2State.goalPlanning.targetScore') AS goal_target
  FROM rbac_student_links link JOIN student_profiles p ON p.student_id=link.student_id
  LEFT JOIN users u ON u.student_id=p.student_id`;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function hex(bytes) {
  return Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
}

async function credentialHash(code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`mrxu-account-v1:${code}`));
  return hex(new Uint8Array(digest));
}

export function isRbacAccessCode(code) { return typeof code === 'string' && code.startsWith('MXU4-'); }

export async function resolveRbacAccount(db, code) {
  const match = TOKEN.exec(code || '');
  if (!db || !match) return null;
  const accountId = 'acct_' + match[1];
  const row = await db.prepare(`SELECT account_id,login_name,display_name,role,student_id FROM rbac_accounts
    WHERE account_id=? AND credential_hash=? AND active=1`).bind(accountId, await credentialHash(code)).first();
  if (!row || !ROLES.includes(row.role)) return null;
  return { role: row.role, accountId, loginName: row.login_name, displayName: row.display_name,
    studentId: row.role === 'admin' ? 'admin' : row.student_id || accountId };
}

export async function legacyStudentHasNamedAccount(db, studentId) {
  if (!studentId) return false;
  const row = await db.prepare("SELECT 1 FROM rbac_accounts WHERE role='student' AND student_id=?").bind(studentId).first();
  return Boolean(row);
}

function studentView(row) {
  return { ...sceneAccount(row), displayAlias: row.display_alias };
}

function roleColumn(identity, role) {
  const column = SCOPE_COLUMNS[role];
  if (!column || identity?.role !== role || !ACCOUNT_ID.test(identity.accountId || '')) {
    fail(403, 'role_required', '当前账号无权访问此工作台。');
  }
  return column;
}

export async function listRoleStudents(db, identity, role) {
  if (identity?.sessionAccount) return readUnifiedRoleStudents(db, identity, role);
  const column = roleColumn(identity, role);
  const { results } = await db.prepare(`${STUDENT_SELECT}
    JOIN rbac_accounts actor ON actor.account_id=link.${column} AND actor.role=? AND actor.active=1
    LEFT JOIN rbac_accounts learner ON learner.student_id=p.student_id
    WHERE actor.account_id=? AND COALESCE(learner.active,1)=1 ORDER BY p.display_alias,p.student_id`)
    .bind(role, identity.accountId).all();
  return (results || []).map(studentView);
}

export async function requireRoleStudent(db, identity, studentId, role, subjectKey = '') {
  const id = typeof studentId === 'string' ? studentId : '';
  if (!STUDENT_ID.test(id)) fail(400, 'student_selection_required', '请选择已绑定的学员。');
  if (identity?.sessionAccount) {
    const [student] = await readUnifiedRoleStudents(db, identity, role, id, subjectKey);
    if (!student) fail(403, 'student_not_assigned', '当前账号无权访问此学员或科目。');
    return student;
  }
  const column = roleColumn(identity, role);
  const row = await db.prepare(`${STUDENT_SELECT}
    JOIN rbac_accounts actor ON actor.account_id=link.${column} AND actor.role=? AND actor.active=1
    LEFT JOIN rbac_accounts learner ON learner.student_id=p.student_id
    WHERE actor.account_id=? AND p.student_id=? AND COALESCE(learner.active,1)=1`)
    .bind(role, identity.accountId, id).first();
  if (!row) fail(403, 'student_not_assigned', '当前账号无权访问此学员。');
  return studentView(row);
}

function publicAccount(row) {
  const scene = row.role === 'student' ? sceneAccount(row) : null;
  return { accountId: row.account_id, loginName: row.login_name, displayName: row.display_name, role: row.role,
    studentId: row.student_id || '', active: row.active === 1, createdAt: row.created_at, updatedAt: row.updated_at,
    ...(scene ? { userScene: scene.userScene, learnerCategory: scene.learnerCategory, categoryLabel: scene.categoryLabel,
      subjectKeys: scene.subjectKeys, teacherAccountId: row.teacher_account_id || '', teacherName: row.teacher_name || '',
      guardianAccountId: row.parent_account_id || '', parentAccountId: row.parent_account_id || '', parentName: row.parent_name || '' } : {}) };
}

function requireAdmin(actor) {
  if (actor?.role !== 'admin') fail(403, 'admin_required', '只有教务管理员可管理账号。');
}

export async function listRbacAccounts(db, actor, { query, role, offset } = {}) {
  requireAdmin(actor);
  const roleFilter = role === 'all' ? '' : role || '';
  if (roleFilter && !ROLES.includes(roleFilter)) fail(400, 'invalid_role', '请选择有效的账号角色。');
  const term = typeof query === 'string' ? query.trim().slice(0,80) : '';
  const start = Math.min(100000, Math.max(0, Math.trunc(Number(offset) || 0)));
  const rows = await db.prepare(`${ACCOUNT_SELECT}
    WHERE (?='' OR a.role=?) AND (?='' OR instr(lower(a.login_name),lower(?))>0
      OR instr(a.display_name,?)>0 OR instr(COALESCE(a.student_id,''),?)>0)
    ORDER BY a.active DESC,a.role,a.login_name LIMIT 31 OFFSET ?`)
    .bind(roleFilter, roleFilter, term, term, term, term, start).all();
  return { ok: true, accounts: (rows.results || []).slice(0,30).map(publicAccount), hasMore: (rows.results || []).length > 30 };
}

async function readAssignment(db, input, role) {
  if (!input) return null;
  if (typeof input !== 'string' || !ACCOUNT_ID.test(input)) fail(400, 'invalid_assigned_account', '请选择有效的关联账号。');
  const row = await db.prepare('SELECT account_id FROM rbac_accounts WHERE account_id=? AND role=? AND active=1').bind(input, role).first();
  if (!row) fail(400, 'invalid_assigned_account', '请选择已启用且角色匹配的关联账号。');
  return row.account_id;
}

export async function writeRbacAccount(db, actor, input = {}) {
  requireAdmin(actor);
  if (!input || typeof input !== 'object' || Array.isArray(input)) fail(400, 'invalid_account_input', '请提交有效的账号资料。');
  const editId = input.accountId === '' ? undefined : input.accountId;
  if (editId !== undefined && (typeof editId !== 'string' || !ACCOUNT_ID.test(editId))) fail(400, 'invalid_account_id', '请选择有效的账号。');
  const current = editId ? await db.prepare(`${ACCOUNT_SELECT} WHERE a.account_id=?`).bind(editId).first() : null;
  if (editId && !current) fail(404, 'account_not_found', '指定账号不存在。');
  const role = input.role ?? current?.role;
  if (!ROLES.includes(role)) fail(400, 'invalid_role', '请选择有效的账号角色。');
  if (current && role !== current.role) fail(400, 'account_role_immutable', '如需更换角色，请为该角色创建独立账号。');
  const loginName = String(input.loginName ?? current?.login_name ?? '').trim().toLowerCase();
  const displayName = String(input.displayName ?? current?.display_name ?? '').trim();
  if (!/^[a-z0-9][a-z0-9_.-]{2,47}$/.test(loginName) || !displayName || [...displayName].length > 50) {
    fail(400, 'invalid_account_name', '账号名须为 3–48 位字母、数字或 ._-，显示名须为 1–50 个字符。');
  }
  if (input.active !== undefined && typeof input.active !== 'boolean') fail(400, 'invalid_account_state', '请选择启用或停用。');
  const active = input.active ?? Boolean(current?.active ?? 1);
  if (editId === actor.accountId && !active) fail(409, 'cannot_disable_self', '请由另一位教务管理员停用此账号。');
  const accountId = editId || 'acct_' + crypto.randomUUID().replace(/-/g, '');
  const accessCode = !current || input.rotateAccessCode === true
    ? 'MXU4-' + accountId.slice(5) + '-' + hex(crypto.getRandomValues(new Uint8Array(32))) : '';
  const hash = accessCode ? await credentialHash(accessCode) : null;
  const timestamp = new Date().toISOString();
  const initialStudentId = input.studentId || current?.student_id || '';
  if (role === 'student' && initialStudentId && (typeof initialStudentId !== 'string' || !STUDENT_ID.test(initialStudentId) || initialStudentId === 'admin' || initialStudentId.startsWith('acct_'))) {
    fail(400, 'invalid_student_id', '请选择有效的学员档案。');
  }
  if (current && role === 'student' && initialStudentId !== current.student_id) fail(409, 'student_identity_immutable', '该账号已绑定独立学员档案。');
  const studentId = role === 'student' ? initialStudentId || 'stu_' + crypto.randomUUID().replace(/-/g, '') : null;
  const teacherSet = Object.hasOwn(input,'teacherAccountId');
  const parentSet = Object.hasOwn(input,'guardianAccountId') || Object.hasOwn(input,'parentAccountId');
  if (role !== 'student' && (input.studentId || input.userScene || teacherSet || parentSet)) {
    fail(400, 'invalid_account_binding', '请从学员账号分配授课老师和家长。');
  }
  let teacherId = null;
  let parentId = null;
  const statements = [];
  if (role === 'student') {
    const oldStudent = initialStudentId ? await db.prepare(`SELECT p.student_id,p.stage,u.user_scene,u.subject_keys_json
      FROM student_profiles p LEFT JOIN users u ON u.student_id=p.student_id WHERE p.student_id=?`).bind(studentId).first() : null;
    if (initialStudentId && !oldStudent) fail(404, 'account_student_not_found', '指定学员档案不存在。');
    const preferred = oldStudent ? sceneAccount(oldStudent).subjectKeys : [];
    const preset = configureLearnerCategory(input.userScene ?? oldStudent?.user_scene ?? 'online_member', input.subjectKeys ?? preferred);
    const category = sceneCategory(preset.userScene);
    const stage = preset.stage || oldStudent?.stage || 'senior';
    const full = category.mode === 'full_time';
    const [aTeacher,aParent] = await Promise.all([
      teacherSet ? readAssignment(db,input.teacherAccountId,'teacher') : null,
      parentSet ? readAssignment(db,input.guardianAccountId ?? input.parentAccountId,'parent') : null
    ]);
    teacherId = aTeacher;
    parentId = aParent;
    statements.push(db.prepare(`INSERT INTO student_profiles
      (student_id,display_alias,access_role,stage,grade_label,enrollment_category,province,study_rhythm,member_level,updated_at)
      VALUES(?,?,'student',?,?,'graduation_sprint','湖北省',?,?,?)
      ON CONFLICT(student_id) DO UPDATE SET display_alias=excluded.display_alias,stage=excluded.stage,
        grade_label=CASE WHEN student_profiles.stage<>excluded.stage THEN excluded.grade_label ELSE student_profiles.grade_label END,
        study_rhythm=excluded.study_rhythm,updated_at=excluded.updated_at`)
      .bind(studentId,displayName,stage,stage === 'junior' ? '初中' : '高中',full ? 'full_time' : 'part_time',full ? 'camp_member' : 'member',timestamp));
    statements.push(db.prepare(`INSERT INTO users (student_id,user_scene,subject_keys_json,updated_at) VALUES(?,?,?,?)
      ON CONFLICT(student_id) DO UPDATE SET user_scene=excluded.user_scene,subject_keys_json=excluded.subject_keys_json,updated_at=excluded.updated_at`)
      .bind(studentId,preset.userScene,JSON.stringify(preset.subjectKeys),timestamp));
  }
  statements.push(current
    ? db.prepare(`UPDATE rbac_accounts SET login_name=?,display_name=?,active=?,updated_at=?,credential_hash=COALESCE(?,credential_hash)
        WHERE account_id=?`).bind(loginName,displayName,Number(active),timestamp,hash,accountId)
    : db.prepare(`INSERT INTO rbac_accounts (account_id,login_name,display_name,role,student_id,credential_hash,active,created_at,updated_at)
        VALUES(?,?,?,?,?,?,?,?,?)`).bind(accountId,loginName,displayName,role,studentId,hash,Number(active),timestamp,timestamp));
  if (studentId && (teacherSet || parentSet)) statements.push(db.prepare(`INSERT INTO rbac_student_links
      (student_id,teacher_account_id,parent_account_id,updated_at) VALUES(?,?,?,?)
      ON CONFLICT(student_id) DO UPDATE SET
        teacher_account_id=CASE WHEN ?=1 THEN excluded.teacher_account_id ELSE rbac_student_links.teacher_account_id END,
        parent_account_id=CASE WHEN ?=1 THEN excluded.parent_account_id ELSE rbac_student_links.parent_account_id END,
        updated_at=excluded.updated_at`).bind(studentId,teacherId,parentId,timestamp,Number(teacherSet),Number(parentSet)));
  try { await db.batch(statements); }
  catch (error) {
    if (/UNIQUE constraint|SQLITE_CONSTRAINT_UNIQUE/i.test(error.message)) {
      fail(409,'account_already_exists','该账号名已使用或学员已绑定独立账号。');
    }
    throw error;
  }
  const saved = await db.prepare(`${ACCOUNT_SELECT} WHERE a.account_id=?`).bind(accountId).first();
  return { ok: true, account: publicAccount(saved), ...(accessCode ? { accessCode } : {}) };
}
