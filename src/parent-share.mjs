import { loadFamilyReport } from '../family-report.mjs';
import { loadSceneAccount } from '../scene-routing.mjs';
import { getMembershipAccess, membershipAllows, membershipSubjectKeys } from './membership-api.mjs';
import { renderParentSharePage } from './parent-share-page.mjs';
import { downloadSharedParentHandout, listSharedParentHandouts } from './student-file-archive.mjs';

const ISSUE = '/api/admin/parent-report-link';
const REPORT = '/api/parent/shared-report';
const FILES = REPORT + '/files';
const CHILD_ID = /^[A-Za-z0-9_.-]{2,64}$/;
const TOKEN = /^v1\.(acct_[a-f0-9]{32})\.([1-9][0-9]{0,11})\.([a-f0-9]{64})$/;
const FILE_ID = /^[A-Za-z0-9_-]{4,80}$/;
const SITE_HOST = /^(?:(?:junior|senior|art)\.)?mrxu\.uk$/i;
const HOURS = 3600;
const MAX_LINK_HOURS = 30 * 24;
const encoder = new TextEncoder();
const privateHeaders = {
  'Cache-Control': 'private, no-store',
  'Referrer-Policy': 'no-referrer',
  'X-Robots-Tag': 'noindex, nofollow, noarchive'
};

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function invalidLink() {
  fail(401, 'parent_share_invalid', '家长链接无效或已过期，请联系教务获取新链接。');
}

async function signingKey(env) {
  const secret = env.PARENT_REPORT_LINK_SECRET || env.QBANK_PROOF_SECRET;
  if (typeof secret !== 'string' || secret.length < 32) {
    fail(503, 'parent_share_unavailable', '家长免密链接暂不可用。');
  }
  return crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
}

function signedMessage(claims) {
  return encoder.encode('mrxu:parent-report:read-only:' + claims);
}

function expiryHours(env) {
  const value = Number(env.PARENT_REPORT_LINK_TTL_HOURS ?? 168);
  if (!Number.isInteger(value) || value < 1 || value > MAX_LINK_HOURS) {
    fail(503, 'parent_share_unavailable', '家长免密链接有效期配置不可用。');
  }
  return value;
}

async function loadStudent(db, field, id) {
  const condition = field === 'account' ? 'u.id=?' : 'u.student_id=?';
  return db.prepare('SELECT u.id,u.student_id,u.grade_band,u.membership_status,u.membership_expires_at' +
    ' FROM users u JOIN student_profiles p ON p.student_id=u.student_id' +
    " WHERE u.role='student' AND u.status='active' AND " + condition).bind(id).first();
}

async function issueLink(env, url, studentId, now) {
  if (typeof studentId !== 'string' || !CHILD_ID.test(studentId)) {
    fail(400, 'parent_share_student_required', '请选择要分享战报的学员。');
  }
  const row = await loadStudent(env.DB, 'student', studentId);
  if (!row?.id) fail(404, 'student_account_not_found', '未找到已启用的正式学员账号。');
  const expires = Math.floor(now / 1000) + expiryHours(env) * HOURS;
  const claims = 'v1.' + row.id + '.' + expires;
  const signature = await crypto.subtle.sign('HMAC', await signingKey(env), signedMessage(claims));
  const hex = Array.from(new Uint8Array(signature), byte => byte.toString(16).padStart(2, '0')).join('');
  const target = new URL('/parent', SITE_HOST.test(url.hostname) ? 'https://mrxu.uk' : url.origin);
  target.searchParams.set('token', claims + '.' + hex);
  return { ok: true, url: target.href, expiresAt: new Date(expires * 1000).toISOString() };
}

async function verifiedStudent(request, env, now) {
  const authorization = request.headers.get('Authorization') || '';
  if (!authorization.startsWith('Bearer ')) invalidLink();
  const match = TOKEN.exec(authorization.slice(7));
  if (!match || Number(match[2]) <= Math.floor(now / 1000)) invalidLink();
  const [, accountId, expires, signature] = match;
  const bytes = Uint8Array.from(signature.match(/../g), byte => Number.parseInt(byte, 16));
  const claims = 'v1.' + accountId + '.' + expires;
  if (!await crypto.subtle.verify('HMAC', await signingKey(env), bytes, signedMessage(claims))) invalidLink();
  const student = await loadStudent(env.DB, 'account', accountId);
  if (!student) invalidLink();
  return student;
}

function studentMembership(env, student, now) {
  const expired = student.membership_expires_at && student.membership_expires_at <= new Date(now).toISOString();
  const status = expired && student.membership_status === 'active' ? 'archived' : student.membership_status;
  return getMembershipAccess(env.DB, { sessionAccount: true, role: 'student', studentId: student.student_id,
    accountId: student.id, membershipStatus: status });
}

async function shareArchiveScope(env, student, now) {
  const access = await studentMembership(env, student, now);
  return { studentId: student.student_id, allowed: (stage, subject) => access.premium && membershipAllows(access, stage, subject) };
}

async function reportForStudent(env, student, now) {
  const db = env.DB;
  const [scene, access] = await Promise.all([loadSceneAccount(db, student.student_id), studentMembership(env, student, now)]);
  const stage = scene.lockedStage || (student.grade_band === 'art' ? 'art_culture' : scene.stage || student.grade_band) || 'senior';
  const enrolled = scene.enrolledSubjectKeys.length ? scene.enrolledSubjectKeys
    : scene.sceneMode === 'weekend_burst' ? scene.allowedSubjectKeys : null;
  const paidSubjects = access.premium ? membershipSubjectKeys(access, stage) : null;
  const subjects = paidSubjects && enrolled ? paidSubjects.filter(subject => enrolled.includes(subject)) : paidSubjects || enrolled;
  const [{ alias, week, subjects: lights, days, weekLessons, weeklyClearedRedCount, hasLearningData,
    weeklySummary, latestComment }, { results }] = await Promise.all([
    loadFamilyReport(db, { userId: student.student_id, stage, allowedSubjects: subjects,
      sceneMode: scene.sceneMode, studentAlias: scene.studentAlias, categoryLabel: scene.categoryLabel,
      targetScoreTier: scene.targetScoreTier, viewOnly: true }, now),
    db.prepare('SELECT subject_key,feedback,created_at FROM teacher_lesson_feedback' +
      ' WHERE student_id=? AND (? IS NULL OR subject_key IN (SELECT value FROM json_each(?)))' +
      ' ORDER BY created_at DESC,id DESC LIMIT 10')
      .bind(student.id, subjects ? JSON.stringify(subjects) : null, JSON.stringify(subjects || [])).all()
  ]);
  const completedDays = days.filter(day => !day.future);
  const comments = (results || []).map(row => ({ subject: row.subject_key, text: row.feedback, createdAt: row.created_at }));
  if (latestComment && !comments.some(comment => comment.text === latestComment.text)) {
    comments.push({ subject: latestComment.subject, text: latestComment.text, createdAt: latestComment.recordedAt });
    comments.sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }
  return { alias, week, lights: lights.map(({ label, counts }) => ({ label, counts })),
    weekly: { hasLearningData, summary: weeklySummary, planned: completedDays.reduce((total, day) => total + day.planned, 0),
      completed: completedDays.reduce((total, day) => total + day.completed, 0),
      lessons: weekLessons.length, cleared: weeklyClearedRedCount },
    comments: comments.slice(0, 10) };
}

export function isParentSharePage(url) {
  return (url.pathname === '/parent' || url.pathname === '/parent/') &&
    (url.searchParams.has('token') || url.searchParams.get('shared') === '1');
}

export function isParentShareApiPath(path) {
  return path === ISSUE || path === REPORT || path.startsWith(REPORT + '/');
}

export async function handleParentShare(request, env, url, { resolveAccessIdentity, readJsonBody, reply, sameOrigin }) {
  const respond = (payload, status = 200, headers = {}) => reply(payload, status, { ...privateHeaders, ...headers });
  const path = url.pathname;
  const issue = path === ISSUE;
  if (isParentSharePage(url)) {
    if (!['GET', 'HEAD'].includes(request.method)) return respond({ error: 'method_not_allowed' }, 405, { Allow: 'GET, HEAD' });
    return renderParentSharePage(request.method, privateHeaders);
  }
  const allow = issue ? 'POST' : 'GET';
  if (request.method !== allow) return respond({ error: 'method_not_allowed' }, 405, { Allow: allow });
  if (!env.DB) return respond({ error: 'parent_share_unavailable' }, 503);
  const now = Date.now();
  try {
    if (issue) {
      if (!sameOrigin(request, url)) return respond({ error: 'origin_not_allowed' }, 403);
      const admin = await resolveAccessIdentity(request, env, url);
      if (!admin) return respond({ error: 'login_required' }, 401);
      if (!admin.sessionAccount || admin.role !== 'admin') return respond({ error: 'admin_required' }, 403);
      const body = await readJsonBody(request, 4096);
      return respond(await issueLink(env, url, body?.studentId, now));
    }
    const student = await verifiedStudent(request, env, now);
    const offset = url.searchParams.get('offset') || '0';
    if ([...url.searchParams.keys()].some(key => path !== FILES || key !== 'offset') || url.searchParams.getAll('offset').length > 1 ||
        !/^[0-9]{1,7}$/.test(offset) || Number(offset) > 1_000_000) {
      return respond({ error: 'parent_share_query_invalid', message: '家长战报链接参数不正确。' }, 400);
    }
    if (path === REPORT) return respond({ ok: true, report: await reportForStudent(env, student, now) });
    if (path === FILES) return respond({ ok: true, ...await listSharedParentHandouts(env.DB,
      await shareArchiveScope(env, student, now), Number(offset)) });
    const fileId = path.startsWith(FILES + '/') ? path.slice(FILES.length + 1) : '';
    if (!FILE_ID.test(fileId)) return respond({ error: 'parent_share_route_not_found' }, 404);
    const response = await downloadSharedParentHandout(env, await shareArchiveScope(env, student, now), fileId);
    const headers = new Headers(response.headers);
    for (const [name, value] of Object.entries(privateHeaders)) headers.set(name, value);
    return new Response(response.body, { status: response.status, headers });
  } catch (error) {
    if (!error.status) console.error('Parent report link failed', error?.name || 'Error');
    return respond({ error: error.code || 'parent_share_unavailable',
      message: error.status ? error.message : '暂时无法读取家长战报，请稍后重试。' }, error.status || 503);
  }
}
