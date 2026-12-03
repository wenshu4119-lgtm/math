import { sanitizeDocxFileName } from '../docx-builder.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { getMembershipAccess, membershipAllows } from './membership-api.mjs';
import { archiveCipher, openArchivedExamPhoto } from './vision-ocr-api.mjs';

const ROOT = '/api/v1/student-file-archives';
const KEY_PREFIX = 'student-file-archives/v1/';
const ID = /^[a-zA-Z0-9_-]{4,80}$/u;
const STUDENT = /^[a-zA-Z0-9_.-]{2,64}$/u;
const CATEGORIES = new Set(['lesson_handout', 'practice_paper', 'pitfall_handbook', 'photo_diagnosis']);
const SUBJECTS = ['cn', 'math', 'en', 'phys', 'chem', 'bio', 'politics', 'hist', 'geo'];
const STAGES = ['junior', 'senior', 'art_culture'];
const ROLES = new Set(['student', 'parent', 'teacher', 'admin']);
const WORD = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const MIME_TYPES = { docx: WORD, jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };
const encoder = new TextEncoder();

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

export function isStudentFileArchivePath(path) {
  if (path === ROOT) return true;
  const parts = path.slice(ROOT.length + 1).split('/');
  return path.startsWith(ROOT + '/') && parts.length === 2 && ID.test(parts[0]) && parts[1] === 'download';
}

export function canArchiveForStudent(actor) {
  return Boolean(actor?.role === 'student' && STUDENT.test(actor.studentId || '') &&
    (actor.accountId || actor.memberLevel) && !actor.trial && !actor.shared);
}

function allowedActor(actor) {
  if (!actor) fail(401, 'login_required', '请先登录个人账号。');
  if (!ROLES.has(actor.role) || (actor.role === 'student' && !canArchiveForStudent(actor)) ||
      (['parent', 'teacher'].includes(actor.role) && !actor.accountId)) {
    fail(403, 'archive_forbidden', '当前账号无权访问学员档案。');
  }
}

async function learnerAccess(db, actor, studentId, learner) {
  if (actor.role === 'student') return getMembershipAccess(db, actor);
  if (actor.sessionAccount) {
    // The child's own entitlement determines access, including when a family has multiple packages.
    const row = await db.prepare(`SELECT id, membership_status, membership_expires_at FROM users
      WHERE id=? AND student_id=? AND role='student' AND status='active'`).bind(learner.accountId, studentId).first();
    if (!row) fail(403, 'archive_forbidden', '当前账号无权访问此学员档案。');
    const active = row.membership_status === 'active' &&
      (!row.membership_expires_at || row.membership_expires_at > new Date().toISOString());
    return getMembershipAccess(db, { sessionAccount: true, role: 'student', accountId: row.id,
      studentId, membershipStatus: active ? 'active' : row.membership_status === 'active' ? 'archived' : row.membership_status });
  }
  const row = await db.prepare("SELECT account_id FROM rbac_accounts WHERE role='student' AND active=1 AND student_id=?")
    .bind(studentId).first();
  return getMembershipAccess(db, { role: 'student', accountId: row?.account_id, studentId });
}

async function archiveScope(db, actor, studentId) {
  allowedActor(actor);
  const target = studentId || (actor.role === 'student' ? actor.studentId : '');
  if (!STUDENT.test(target)) fail(400, 'archive_student_required', '请选择要查看档案的学员。');
  if (actor.role === 'student' && actor.studentId !== target) {
    fail(403, 'archive_forbidden', '当前账号无权访问此学员档案。');
  }
  if (actor.role === 'admin') return { studentId: target, allowed: () => true };
  const learner = ['teacher', 'parent'].includes(actor.role) ? await requireRoleStudent(db, actor, target, actor.role) : null;
  if (actor.role === 'teacher') {
    const subjects = learner.assignedSubjectKeys;
    return { studentId: target, allowed: (_, subject) => !subjects || subjects.includes(subject) };
  }
  const access = await learnerAccess(db, actor, target, learner);
  return { studentId: target, allowed: (stage, subject) => Boolean(access.premium && membershipAllows(access, stage, subject)) };
}

function publicFile(row) {
  return { id: row.id, studentId: row.student_id, subject: row.subject, category: row.category, title: row.title,
    fileExt: row.file_ext, fileSize: row.file_size, createdByRole: row.created_by_role, createdAt: row.created_at,
    source: row.source, downloadUrl: ROOT + '/' + encodeURIComponent(row.id) + '/download' };
}

function recordScopes(metadata) {
  const scopes = metadata.scopes || [{ stage: metadata.stage, subject: metadata.subject }];
  const keys = new Set(scopes.map(({ stage, subject }) => stage + ':' + subject));
  if (!keys.size || scopes.some(({ stage, subject }) => !STAGES.includes(stage) || !SUBJECTS.includes(subject))) {
    throw new Error('Invalid archive scope.');
  }
  return [...keys];
}

export function archiveIndexStatement(db, metadata) {
  const { id, studentId, category, title, r2Key, fileExt = 'docx', fileSize, createdByRole,
    createdAt = new Date().toISOString(), source, guard } = metadata;
  const scopes = recordScopes(metadata);
  const subjects = new Set(scopes.map(scope => scope.split(':')[1]));
  const subject = subjects.size === 1 ? [...subjects][0] : 'all';
  if (!ID.test(id) || !STUDENT.test(studentId) || !CATEGORIES.has(category) || !ROLES.has(createdByRole) ||
      !Object.hasOwn(MIME_TYPES, fileExt) || !(fileSize > 0)) throw new Error('Invalid student archive metadata.');
  return db.prepare(`INSERT INTO student_file_archives
    (id,student_id,subject,category,title,r2_key,file_ext,file_size,created_by_role,created_at,source,scopes_json)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,?${guard ? ' WHERE ' + guard.sql : ''}`)
    .bind(id, studentId, subject, category, Array.from(String(title)).slice(0, 240).join(''), r2Key, fileExt, fileSize, createdByRole,
      createdAt, source, JSON.stringify(scopes), ...(guard?.args || []));
}

export function privateStudentFileKey(id) {
  if (!ID.test(id)) throw new Error('Invalid private document identifier.');
  return KEY_PREFIX + id + '.bin';
}

export function isPrivateStudentFileKey(key) {
  return typeof key === 'string' && key.startsWith(KEY_PREFIX);
}

export async function putPrivateStudentFile(env, r2Key, bytes) {
  const bucket = env.DOWNLOADS_BUCKET;
  if (!bucket?.put || !bucket?.delete) fail(503, 'archive_storage_unavailable', '档案存储暂不可用，请稍后重试。');
  const cipher = await archiveCipher(env, 'student-file-archive');
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encrypted = new Uint8Array(await crypto.subtle.encrypt({
    name: 'AES-GCM', iv, additionalData: encoder.encode(r2Key)
  }, cipher, bytes));
  const payload = new Uint8Array(1 + iv.length + encrypted.length);
  payload[0] = 1;
  payload.set(iv, 1);
  payload.set(encrypted, 13);
  const cleanup = () => bucket.delete(r2Key);
  try {
    await bucket.put(r2Key, payload, { httpMetadata: { contentType: 'application/octet-stream', cacheControl: 'private, no-store' } });
  } catch {
    await cleanup().catch(() => {});
    fail(503, 'archive_storage_unavailable', '档案存储暂不可用，请稍后重试。');
  }
  return cleanup;
}

export async function readPrivateStudentFile(env, r2Key, object) {
  const payload = new Uint8Array(await object.arrayBuffer());
  if (payload[0] !== 1 || payload.length < 30) throw new Error('Invalid archive payload.');
  const cipher = await archiveCipher(env, 'student-file-archive');
  return crypto.subtle.decrypt({ name: 'AES-GCM', iv: payload.subarray(1, 13),
    additionalData: encoder.encode(r2Key) }, cipher, payload.subarray(13));
}

export async function prepareStudentFileArchive(env, { bytes, fileName, ...metadata }) {
  if (!env.DB) fail(503, 'archive_storage_unavailable', '档案存储暂不可用，请稍后重试。');
  const id = crypto.randomUUID();
  const r2Key = privateStudentFileKey(id);
  const fileExt = metadata.fileExt || 'docx';
  const title = metadata.title || fileName?.replace(/\.docx$/iu, '');
  const statement = archiveIndexStatement(env.DB, {
    ...metadata, id, title, r2Key, fileExt, fileSize: bytes.byteLength
  });
  const cleanup = await putPrivateStudentFile(env, r2Key, bytes);
  return { id, statement, cleanup };
}

export async function archiveStudentFile(env, file) {
  const archive = await prepareStudentFileArchive(env, file);
  try {
    await archive.statement.run();
  } catch (error) {
    await archive.cleanup().catch(() => {});
    throw error;
  }
  return archive.id;
}

export async function listStudentFileArchives(db, actor, studentId, filters) {
  return listScopedArchives(db, await archiveScope(db, actor, studentId), filters);
}

async function listScopedArchives(db, scope, { category, categories = [], subject, offset = 0, fileId, limit = 20 } = {}) {
  if ((category && !CATEGORIES.has(category)) || categories.some(item => !CATEGORIES.has(item)) ||
      (subject && subject !== 'all' && !SUBJECTS.includes(subject)) ||
      (fileId && !ID.test(fileId)) || !Number.isSafeInteger(offset) || offset < 0 || offset > 1_000_000) {
    fail(400, 'invalid_archive_filter', '档案筛选参数不正确。');
  }
  const scopes = STAGES.flatMap(stage => SUBJECTS.filter(key => scope.allowed(stage, key)).map(key => stage + ':' + key));
  const { results = [] } = await db.prepare(`SELECT id,student_id,subject,category,title,file_ext,file_size,created_by_role,created_at,source
    FROM student_file_archives a WHERE student_id=?1 AND (?2='' OR category=?2) AND (?3='' OR id=?3)
    AND NOT EXISTS (SELECT 1 FROM json_each(a.scopes_json) WHERE value NOT IN (SELECT value FROM json_each(?4)))
    AND (?5='' OR (?5='all' AND a.subject='all') OR EXISTS (SELECT 1 FROM json_each(a.scopes_json) WHERE value LIKE '%:' || ?5))
    AND (?8='[]' OR category IN (SELECT value FROM json_each(?8)))
    ORDER BY created_at DESC,id DESC LIMIT ?6 OFFSET ?7`)
    .bind(scope.studentId, category || '', fileId || '', JSON.stringify(scopes), subject || '', limit + 1, offset, JSON.stringify(categories)).all();
  return { ok: true, files: results.slice(0, limit).map(publicFile), nextOffset: results.length > limit ? offset + limit : null };
}

async function downloadStudentArchive(env, actor, id) {
  allowedActor(actor);
  const row = await env.DB.prepare('SELECT * FROM student_file_archives WHERE id=?').bind(id).first();
  if (!row) fail(404, 'archive_not_found', '未找到该档案。');
  const scope = await archiveScope(env.DB, actor, row.student_id);
  if (!withinScope(scope, row)) {
    fail(403, 'archive_subject_forbidden', '当前账号没有该档案的科目权限。');
  }
  return downloadArchiveFile(env, row);
}

function withinScope(scope, row) {
  const scopes = JSON.parse(row.scopes_json);
  return scopes.length > 0 && scopes.every(entry => scope.allowed(...entry.split(':')));
}

async function downloadArchiveFile(env, row) {
  if (!env.DOWNLOADS_BUCKET?.get) fail(503, 'archive_storage_unavailable', '档案下载暂不可用。');
  let bytes;
  if (isPrivateStudentFileKey(row.r2_key)) {
    const object = await env.DOWNLOADS_BUCKET.get(row.r2_key);
    if (object) bytes = await readPrivateStudentFile(env, row.r2_key, object);
  } else if (row.category === 'photo_diagnosis' && row.file_ext !== 'docx') {
    bytes = await openArchivedExamPhoto(env, row.r2_key);
  }
  if (!bytes) fail(404, 'archive_file_not_found', '档案文件暂不可用。');
  const ext = row.file_ext;
  const fileName = sanitizeDocxFileName(row.title).replace(/\.docx$/iu, '') + '.' + ext;
  return new Response(bytes, { headers: { 'Content-Type': MIME_TYPES[ext], 'Content-Length': String(bytes.byteLength),
    'Content-Disposition': 'attachment; filename="student-file.' + ext + '"; filename*=UTF-8\'\'' + encodeURIComponent(fileName).replace(/['()*]/gu, char => '%' + char.charCodeAt(0).toString(16).toUpperCase()),
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' } });
}

export async function listSharedParentHandouts(db, scope, offset = 0) {
  const result = await listScopedArchives(db, scope, { category: 'lesson_handout', offset });
  return { files: result.files.map(({ id, subject, title, fileExt, createdAt }) =>
    ({ id, subject, title, fileExt, createdAt })), nextOffset: result.nextOffset };
}

export async function downloadSharedParentHandout(env, scope, id) {
  const row = await env.DB.prepare(`SELECT * FROM student_file_archives
    WHERE id=? AND student_id=? AND category='lesson_handout'`).bind(id, scope.studentId).first();
  if (!row || !isPrivateStudentFileKey(row.r2_key) || !withinScope(scope, row)) {
    fail(404, 'archive_not_found', '未找到该讲义。');
  }
  return downloadArchiveFile(env, row);
}

export async function handleStudentFileArchive(request, env, url, { resolveAccessIdentity, reply }) {
  if (request.method !== 'GET') return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET' });
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  try {
    const actor = await resolveAccessIdentity(request, env, url);
    if (url.pathname !== ROOT) return await downloadStudentArchive(env, actor, url.pathname.split('/').at(-2));
    const params = url.searchParams;
    const payload = await listStudentFileArchives(env.DB, actor, params.get('studentId'), {
      category: params.get('category'), subject: params.get('subject'), offset: Number(params.get('offset') || 0),
      fileId: params.get('fileId')
    });
    return reply(payload, 200, { 'Cache-Control': 'private, no-store' });
  } catch (error) {
    if (!error.status) console.error('Student file archive failed', error?.name || 'Error');
    return reply({ error: error.code || 'archive_unavailable', message: error.status ? error.message : '档案服务暂不可用，请稍后重试。' },
      error.status || 503, { 'Cache-Control': 'private, no-store' });
  }
}
