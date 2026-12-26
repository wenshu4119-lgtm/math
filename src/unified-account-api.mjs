import {deferSignedOutModules} from './guest-workspace.mjs';
import {assignmentImpact,checkIntake,attachIntake} from './staff-intake.mjs';
import {recordEnrollment,enrollmentPeople} from './enrollment-ledger.mjs';
import { saveFollowUp } from './family-followup.mjs';
import { isStudentFileArchivePath } from './student-file-archive.mjs';
import { inspectSystemHealth } from './admin-system-health.mjs';
import { enrollmentFunnelSummary, QUICK_FUNNEL_PATH, recordFunnelRegistration, recordQuickFunnelTouch } from './enrollment-funnel.mjs';
import {
  activateMembership, bindFamilyStudent, getStudentBindCode, listAccountAudit,
  listActivationCodes, listTeacherAssignments, listUnifiedAccounts, loginAccount, registerAccount,
  resolveAccountSession, revokeAccountSession, SESSION_AGE_SECONDS, writeTeacherAssignment, writeUnifiedAccount
} from '../rbac-account-store.mjs';
import { getEnrollmentClaimProof } from './enrollment-api.mjs';
import { listQuickEnrollmentBookings } from './enrollment-quick-assessment.mjs';
import { isDeepTutorStaffRead } from './deeptutor-qa-api.mjs';
import { isContentFeedbackPath } from './content-feedback.mjs';
import { appendDirectStudentGrant, directGrantStudent, enrollUnifiedStudent, listDirectStudents,
  resetStudentBindCode, rotateAccountPassword } from '../unified-account-store.mjs';
import { getAdminStudentProfile, updateAdminStudentProfile } from './admin-student-profile.mjs';
import { deleteAdminStudent } from './admin-student-delete.mjs';
import { activeArtReferralCode } from './art-referrals.mjs';

import {workspacePreferences} from './workspace-preferences.mjs';

const SESSION_COOKIE = 'mrxu_session';
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const ADMIN_STUDENT = /^\/api\/admin\/students\/([^/]+)$/;
const STUDENT_COLLECTION_ACTIONS = new Set(['direct-grant', 'direct-list']);
const ACCOUNT_SITE = /^(?:(?:junior|senior|art)\.)?mrxu\.uk$/i;
const WORKSPACES = new Set(['admin', 'teacher', 'student', 'parent']);
const AUTH_ROUTES = new Map([
  ['/api/auth/login', 'POST'], ['/api/auth/register', 'POST'],
  ['/api/auth/session', 'GET'], ['/api/auth/logout', 'POST'],
  ['/api/membership/activate', 'POST']
]);
const sessionLookups = new WeakMap();
const readOnlySessionLookups = new WeakMap();

export function cookieSession(request, db, { readOnly = false } = {}) {
  const entries = (request.headers.get('Cookie') || '').split(';').map(value => value.trim())
    .filter(value => value.startsWith(SESSION_COOKIE + '='));
  if (!entries.length) return undefined;
  const lookups = readOnly ? readOnlySessionLookups : sessionLookups;
  if (!lookups.has(request)) {
    const token = entries.length === 1 ? entries[0].slice(SESSION_COOKIE.length + 1) : '';
    lookups.set(request, token && db ? resolveAccountSession(db, token, { readOnly }) : Promise.resolve(null));
  }
  return lookups.get(request);
}

export function sessionCookie(url, value = '', maxAge = SESSION_AGE_SECONDS) {
  const domain = ACCOUNT_SITE.test(url.hostname) ? '; Domain=.mrxu.uk' : '';
  const secure = domain || url.protocol === 'https:' ? '; Secure' : '';
  return `${SESSION_COOKIE}=${value}; Path=/; Max-Age=${maxAge}; HttpOnly; SameSite=Lax${domain}${secure}`;
}

function redirect(location) {
  return new Response(null, { status: 302, headers: { Location: location, 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' } });
}

function workspacePath(path) {
  const role = path.split('/')[1];
  return WORKSPACES.has(role) ? role : '';
}

export async function guardWorkspace(request, env, url) {
  if (!['GET', 'HEAD'].includes(request.method)) return null;
  const role = workspacePath(url.pathname);
  const authPage = /^\/(?:login|register)\/?$/.test(url.pathname);
  const mainHost = ACCOUNT_SITE.test(url.hostname) ? 'https://mrxu.uk' : url.origin;
  const authMode = ['login', 'register'].includes(url.searchParams.get('mode')) && ['/', '/index.html'].includes(url.pathname);
  if ((authPage || authMode) && url.origin !== mainHost) {
    const target = new URL(authPage ? url.pathname : '/', mainHost);
    target.search = url.search;
    if (authMode && !target.searchParams.has('from')) target.searchParams.set('from', url.hostname);
    return redirect(target.href);
  }
  if (!role && !authPage) return null;
  const session = cookieSession(request, env.DB);
  const identity = await session;
  const artTask = url.searchParams.get('task');
  const taskEntry = ['art-100d', 'art-120d', 'art-weekly', 'first-practice'].includes(artTask) && (authPage || role === 'student');
  function preserveIntent(target, destination) {
    const source = url.searchParams;
    if (destination === 'admin' && source.get('jingjiang') === '1' && (role === 'admin' || authPage)) {
      target.searchParams.set('jingjiang', '1');
    }
    if (source.get('redeem') === '1' && ['student', 'parent'].includes(destination)) target.searchParams.set('redeem', '1');
    if (destination === 'student' && (role === 'student' || authPage)) {
      if (['report','handouts','resources','review','lights'].includes(source.get('view'))) target.searchParams.set('view',source.get('view'));
      // An intent only, never an authorization. Preserve the complete tuple or none.
      const keys=['cpExam','cpRef','cpSubject'];
      if (keys.every(k=>source.getAll(k).length===1) &&
          /^[A-Za-z0-9_.:-]{1,120}$/.test(source.get('cpExam')) &&
          /^[a-f0-9]{64}$/.test(source.get('cpRef')) &&
          /^(cn|math|en|hist|geo|politics|phys|chem|bio)$/.test(source.get('cpSubject'))) {
        target.searchParams.set('view','resources');
        for(const k of keys)target.searchParams.set(k,source.get(k));
      }
      if (/^diag_[a-f0-9]{32}$/i.test(source.get('diagId') || '')) target.searchParams.set('diagId',source.get('diagId'));
      if (['knowledge','qbank','deeptutor'].includes(source.get('library'))) {
        target.searchParams.set('library',source.get('library'));
        for (const key of ['node','band','sub','card','qid']) {
          const value=source.get(key);
          if (/^[\w.:-]{1,160}$/.test(value||'')) target.searchParams.set(key,value);
        }
        if(source.get('library')==='qbank'&&target.searchParams.has('qid')&&source.get('note')==='1')target.searchParams.set('note','1');
      }
    }
    if (destination !== 'parent' || !(authPage || role === 'parent')) return;
    if (target.pathname === '/login') target.searchParams.set('role', 'parent');
    const codes = source.getAll('code');
    if (codes.length === 1 && /^[a-z0-9]{6}$/i.test(codes[0])) target.searchParams.set('code', codes[0].toUpperCase());
    if (source.get('sign') === 'weekly') {
      target.searchParams.set('sign', 'weekly');
      const student = source.get('studentId');
      if (/^[a-z0-9_-]{1,128}$/i.test(student || '')) target.searchParams.set('studentId', student);
      const start=source.get('periodStart'),version=source.get('reportVersion');
      if (/^\d{4}-\d\d-\d\d$/.test(start||'')) target.searchParams.set('periodStart',start);
      if (/^[a-f0-9]{64}$/.test(version||'')) target.searchParams.set('reportVersion',version);
    }
  }
  // The administrator sign-in shell can restore the tab's verified access-code session.
  const adminSignInShell = role === 'admin' && url.pathname === '/admin' && url.origin === mainHost && session === undefined;
  if (role && !identity && !adminSignInShell) {
    const target = new URL('/login', mainHost);
    if (role === 'admin' || role === 'teacher') target.searchParams.set('role', role);
    if (taskEntry) target.searchParams.set('task', artTask);
    preserveIntent(target, role);
    return redirect(target.href);
  }
  if (identity && (identity.role !== role || url.origin !== mainHost || url.pathname !== '/' + role)) {
    const target = new URL('/' + identity.role, mainHost);
    if (identity.role === 'student' && taskEntry) target.searchParams.set('task', artTask);
    preserveIntent(target, identity.role);
    return redirect(target.href);
  }
  // Keep the same role gate and response policy for both shells. The original
  // index remains usable for local source checkouts and older static deployments.
  const packed = new URL('/frontend/workspace-packs/', url);
  let asset;
  try {
    const candidate = await env.ASSETS.fetch(new Request(packed, request));
    if (candidate.status === 200 && /^text\/html\b/i.test(candidate.headers.get('Content-Type') || '')) asset = candidate;
    else await candidate.body?.cancel().catch(()=>{});
  } catch { /* Fall through to the independent source files. */ }
  if (!asset) asset = await env.ASSETS.fetch(new Request(new URL('/',url), request));
  const headers = new Headers(asset.headers);
  headers.set('Cache-Control', authPage ? 'no-store, no-cache, must-revalidate' : 'private, no-store');
  if (authPage && !identity && session !== undefined && url.hostname === 'mrxu.uk') {
    headers.append('Set-Cookie', sessionCookie(url, '', 0));
    // A stale host-only cookie would shadow the new shared domain cookie after sign-in.
    headers.append('Set-Cookie', `${SESSION_COOKIE}=; Path=/; Max-Age=0; HttpOnly; SameSite=Lax; Secure`);
  }
  if (role === 'parent' || authPage) {
    headers.set('Referrer-Policy', 'no-referrer');
    headers.set('X-Robots-Tag', 'noindex, nofollow');
  }
  if (!identity && (authPage || adminSignInShell) && asset.status === 200 && request.method === 'GET') {
    // Personal data still comes from the same authenticated API. This only changes
    // when the browser evaluates code that isn't needed by the sign-in dialog.
    const source = await asset.text();
    const body = deferSignedOutModules(source, {noCookie:session===undefined && !request.headers.has('Authorization')});
    for (const key of ['content-length','content-encoding','etag','last-modified','content-md5','digest']) headers.delete(key);
    return new Response(body, {status:asset.status,headers});
  }
  return new Response(asset.body, { status: asset.status, headers });
}

const SHARED_KNOWLEDGE = new Set(['/api/v1/knowledge/catalog', '/api/v1/knowledge/list', '/api/v1/knowledge/detail',
  '/api/v1/knowledge/section', '/api/v1/knowledge/question-source']);
const QBANK_PREVIEW = new Set(['/api/qbank/catalog', '/api/qbank/questions', '/api/qbank/question', '/api/qbank/stats', '/api/v1/questions']);
const ART_BANK_PREVIEW = new Set(['/api/v1/art-sprint/mother-bank', '/api/v1/art-sprint/question-study']);
const STUDENT_PREVIEW = new Set([
  '/api/v1/bootstrap', '/api/v1/manual/node-counts', '/api/v1/auth/status', '/api/paper/status',
  '/api/v1/combat/member/status', '/api/v1/enrollment/diagnoses', '/api/plan/progress',
  '/api/v1/art-sprint/overall-progress', '/api/v1/art-sprint/mocks/list', '/api/v1/combat/family-report',
  '/api/v1/combat/family-report/phase-mocks', '/api/v1/cloud/student', '/api/v1/membership'
]);
const STUDENT_RESTRICTED = new Set([
  '/api/plan/lesson-complete', '/api/plan/resolve-lag', '/api/v1/art-sprint/lessons/adjust', '/api/v1/art-sprint/task/update-day-schedule',
  '/api/v1/art-sprint/task-packet/save', '/api/v1/art-sprint/teacher-prep/mark-lectured',
  '/api/v1/art-sprint/teacher-prep/grade-reclear', '/api/v1/art-sprint/recitation/assign',
  '/api/v1/combat/family-report/acknowledge', '/api/v1/combat/family-report/phase-mocks/grade',
  '/api/v1/cloud/student/save', '/api/v1/combat/member/redeem'
]);

export function accountRoleDenied(reply) {
  return reply({ error: 'role_not_allowed', message: '当前角色无权访问该接口。' }, 403);
}

// A failed identity lookup says nothing about the user's credentials.
// Never include the original D1 exception, SQL, cookie or request URL.
export function accountServiceFailure(reply, error) {
  if(error?.status===401)return reply({error:'login_required',message:'请重新登录。'},401,PRIVATE);
  if(error?.status===403)return accountRoleDenied(reply);
  const db=/D1_ERROR|D1_EXEC_ERROR|SQLITE_|database (?:is locked|overloaded)|too many (?:concurrent )?queries/i
    .test(String(error?.message)+' '+String(error?.cause?.message));
  return reply({error:db?'database_temporarily_unavailable':'service_temporarily_unavailable',
    message:'服务暂时繁忙，请稍后重试，无需重复登录。'},503,{...PRIVATE,'Retry-After':'5'});
}

export function unifiedMembershipRequired(reply, identity) {
  return reply({ error: 'membership_required', membershipStatus: identity.membershipStatus,
    message: identity.membershipStatus === 'archived' ? '会员已归档，续期后可继续学习。' : '激活会员后可使用此学习功能。' }, 403);
}

export function guardUnifiedApi(identity, path, method, reply) {
  if (path.startsWith('/api/v1/cockpit/')) {
    return identity?.sessionAccount && !identity.shared && !identity.trial &&
      ['admin','teacher','student'].includes(identity.role) && ['GET','POST','PUT','PATCH'].includes(method)
      ? null : accountRoleDenied(reply);
  }
  if (path === '/api/v1/exams/training-result') {
    if (method !== 'POST' || identity.role !== 'student' || identity.trial || identity.shared || !identity.studentId) return accountRoleDenied(reply);
    return identity.membershipStatus === 'active' ? null : unifiedMembershipRequired(reply, identity);
  }
  const routeRole = workspacePath(path.slice(4));
  if (path === '/api/v1/auth/verify' || path === '/api/v1/auth/register-trial' ||
      (path === '/api/v1/rbac/accounts' && method !== 'GET')) return accountRoleDenied(reply);
  if (routeRole && routeRole !== identity.role) return accountRoleDenied(reply);
  if (identity.role !== 'admin' && (/^\/api\/v1\/(?:combat\/|membership\/)?admin(?:\/|$)/.test(path) || path === '/api/v1/rbac/accounts')) {
    return accountRoleDenied(reply);
  }
  if (identity.role === 'admin') return null;
  const read = method === 'GET';
  const sharedRead = read && (SHARED_KNOWLEDGE.has(path) || path === '/api/v1/auth/status');
  const contentFeedback = method === 'POST' && path === '/api/v1/content/errata';
  if (read && (isStudentFileArchivePath(path) || path === '/api/workbench/notices')) return null;
  const membershipService = (read && path === '/api/v1/membership') ||
    (method === 'POST' && ['/api/v1/membership/redeem', '/api/v1/membership/opening'].includes(path));
  if (membershipService && ['student', 'parent'].includes(identity.role)) return null;
  if (identity.role === 'parent') {
    return routeRole === 'parent' || sharedRead || (read && (QBANK_PREVIEW.has(path) || path === '/api/v1/enrollment/diagnoses')) ||
      contentFeedback ? null : accountRoleDenied(reply);
  }
  if (identity.role === 'teacher') {
    const teacherDownloads = read && (path === '/api/v1/downloads/kickoff-options' || path === '/api/v1/downloads/list' ||
      /^\/api\/v1\/downloads\/file\/[A-Za-z0-9_-]{4,64}$/.test(path));
    const teacherWrites = method === 'POST' && (path === '/api/v1/downloads/generate' || path === '/api/v1/knowledge/state');
    return routeRole === 'teacher' || sharedRead || isDeepTutorStaffRead(path, method) || teacherDownloads || teacherWrites ||
      contentFeedback
      ? null : accountRoleDenied(reply);
  }
  if (!read && STUDENT_RESTRICTED.has(path)) return accountRoleDenied(reply);
  if (routeRole === 'student' || identity.membershipStatus === 'active') return null;
  if (sharedRead || (read && (STUDENT_PREVIEW.has(path) || QBANK_PREVIEW.has(path) || ART_BANK_PREVIEW.has(path)))) return null;
  if (path === '/api/v1/enrollment/claim-diagnosis' && identity.membershipStatus === 'free') return null;
  return unifiedMembershipRequired(reply, identity);
}

export async function rateLimitAccount(request, env, action, reply, accountId = '') {
  if (!env.PAPER_RATE_LIMITER) return null;
  const ip = request.headers.get('CF-Connecting-IP');
  const keys = [...new Set([ip, accountId].filter(Boolean))];
  const limits = await Promise.all(keys.map(key => env.PAPER_RATE_LIMITER.limit({ key: `unified-account:${action}:${key}` })));
  return limits.some(limit => !limit.success)
    ? reply({ error: 'account_rate_limited', message: '请求过于频繁，请稍后再试。' }, 429, { 'Retry-After': '60' })
    : null;
}

function requireSessionRole(identity, role, reply) {
  if (!identity) return reply({ error: 'login_required', message: '请先登录。' }, 401);
  return identity.sessionAccount && identity.role === role ? null : accountRoleDenied(reply);
}

async function enrollmentSummary(db) {
  const { results = [] } = await db.prepare(`SELECT d.subdomain, COUNT(*) AS diagnosed_count,
    COUNT(d.claimed_user_id) AS claimed_count,
    SUM(CASE WHEN student.membership_status IN ('active','archived') THEN 1 ELSE 0 END) AS converted_count
    FROM exam_photo_diagnoses d LEFT JOIN users student ON student.role='student'
      AND (student.student_id=d.claimed_user_id OR student.id=d.claimed_user_id)
    GROUP BY d.subdomain`).all();
  const counts = new Map(results.map(row => [row.subdomain, row]));
  return { ok: true, tracks: ['junior', 'senior', 'art'].map(subdomain => {
    const row = counts.get(subdomain);
    return { subdomain, diagnosedCount: Number(row?.diagnosed_count || 0), claimedCount: Number(row?.claimed_count || 0),
      convertedCount: Number(row?.converted_count || 0), qrUrl: `/public/assets/enrollment-qrs/${subdomain}.png`,
      url: `https://${subdomain}.mrxu.uk/` };
  }) };
}

async function affectedBookings(db,identity,{accountId,studentId}) {
  if (identity.role!=='admin' || !identity.sessionAccount) return {rows:[]};
  const {results=[]}=await db.prepare(`SELECT r.lesson_id lessonId,r.task_id taskId,r.subject,r.lesson_date date,
      r.start_minute start,r.end_minute end,t.display_name teacher,s.display_name student
    FROM lesson_reservations r JOIN users t ON t.id=r.teacher_id LEFT JOIN users s ON s.student_id=r.student_id
      LEFT JOIN user_lesson_plans l ON l.lesson_id=r.lesson_id
    WHERE ((?1<>'' AND (t.id=?1 OR s.id=?1)) OR (?2<>'' AND r.student_id=?2))
      AND (l.status='pending' OR (l.status IS NULL AND r.lesson_date>=date('now','+8 hours')))
    ORDER BY r.lesson_date,r.start_minute`).bind(accountId||'',studentId||'').all();
  return {ok:true,rows:results};
}

const ADMIN_READ = new Map([
  ['/api/admin/assignments/impact',assignmentImpact], ['/api/admin/intake',checkIntake],
  ['/api/admin/enrollment-ledger',enrollmentPeople],
  ['/api/admin/accounts/affected',affectedBookings],
  ['/api/admin/accounts', listUnifiedAccounts], ['/api/admin/assignments', listTeacherAssignments],
  ['/api/admin/students/direct-list', listDirectStudents],
  ['/api/admin/activation-codes', listActivationCodes], ['/api/admin/audit', listAccountAudit]
]);
const ADMIN_WRITE = new Map([
  ['/api/admin/intake',attachIntake],
  ['/api/admin/enrollment-ledger',recordEnrollment],
  ['/api/admin/family-followup',saveFollowUp],
  ['/api/admin/accounts', writeUnifiedAccount], ['/api/admin/assignments', writeTeacherAssignment],
  ['/api/admin/accounts/enroll', enrollUnifiedStudent], ['/api/admin/students/direct-grant', directGrantStudent],
  ['/api/admin/accounts/reset-family-bind-code', resetStudentBindCode]
]);

async function handleAdmin(request, env, url, services) {
  const { reply, readJsonBody, sameOrigin, resolveAccessIdentity } = services;
  const identity = await resolveAccessIdentity(request, env, url);
  const path = url.pathname;
  const append = /^\/api\/admin\/students\/((?:acct|stu)_[a-f0-9]{32})\/append-grant$/.exec(path);
  const directRoute = append || path === '/api/admin/students/direct-grant' || path === '/api/admin/students/direct-list';
  if (directRoute && identity?.role !== 'admin') return accountRoleDenied(reply);
  const denied = requireSessionRole(identity, 'admin', reply);
  if (denied) return denied;
  if (request.method === 'GET') {
    if (path === '/api/admin/enrollment') return reply(await enrollmentSummary(env.DB));
    if (path === '/api/admin/enrollment-funnel') return reply(await enrollmentFunnelSummary(env.DB), 200, { 'Cache-Control': 'private, no-store' });
    if (path === '/api/admin/enrollment/quick-bookings') {
      return reply({ ok: true, bookings: await listQuickEnrollmentBookings(env.DB) }, 200, { 'Cache-Control': 'private, no-store' });
    }
    const query = ADMIN_READ.get(path);
    if (query) return reply(await query(env.DB, identity, Object.fromEntries(url.searchParams)), 200, PRIVATE);
  }
  if (request.method === 'POST') {
    if (!sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
    if (path === '/api/admin/activation-codes' || path === '/api/admin/activation-codes/revoke') {
      return reply({ error: 'legacy_codes_read_only', message: '旧账号台账仅供查询，请使用会员等级与激活码管理。' }, 410, PRIVATE);
    }
    if (path === '/api/admin/system-health') {
      const limited = await rateLimitAccount(request, env, 'system-health', reply, identity.accountId);
      return limited || reply(await inspectSystemHealth(env), 200, { 'Cache-Control': 'private, no-store' });
    }
    const input = await readJsonBody(request, 16 * 1024);
    if (!input || typeof input !== 'object' || Array.isArray(input)) return reply({ error: 'invalid_account_input' }, 400);
    if (append) return reply(await appendDirectStudentGrant(env.DB, identity, append[1], input), 200, PRIVATE);
    const write = ADMIN_WRITE.get(path);
    if (write) return reply(await write(env.DB, identity, input), 200, PRIVATE);
    if (path === '/api/admin/accounts/status' && input.accountId) {
      return reply(await writeUnifiedAccount(env.DB, identity, { accountId: input.accountId, status: input.status, active: input.active,confirm_name:input.confirm_name,reason:input.reason,confirmed:input.confirmed }), 200, PRIVATE);
    }
    if (path === '/api/admin/accounts/reset-password' || path === '/api/admin/password') {
      const self = path === '/api/admin/password';
      const limited = await rateLimitAccount(request, env, self ? 'change-own' : 'reset-other', reply, identity.accountId);
      if (limited) return limited;
      const token = (request.headers.get('Cookie') || '').split(';').map(value => value.trim())
        .find(value => value.startsWith(SESSION_COOKIE + '='))?.slice(SESSION_COOKIE.length + 1);
      const fresh = await rotateAccountPassword(env.DB, identity, input, token, self);
      return reply({ ok: true }, 200, fresh ? { ...PRIVATE, 'Set-Cookie': sessionCookie(url, fresh) } : PRIVATE);
    }
  }
  return reply({ error: 'admin_route_not_found' }, 404);
}

async function handleAdminStudent(request, env, url, id, services) {
  const { reply, readJsonBody, sameOrigin, resolveAccessIdentity, verifyStudentAdminCode, invalidateWorkerReadCache } = services;
  const identity = await resolveAccessIdentity(request, env, url);
  const actor = identity?.sessionAccount && identity.role === 'admin' ? identity :
    await verifyStudentAdminCode?.(request, env) ? { role: 'admin', studentId: 'admin' } : null;
  if (!actor) return reply({ error: 'admin_required', message: '请以管理员身份登录后继续。' }, identity ? 403 : 401, PRIVATE);
  if (request.method === 'GET') {
    const result=await getAdminStudentProfile(env.DB,id);
    const impact=actor.sessionAccount ? await affectedBookings(env.DB,actor,{studentId:result.student.student_id}) : {rows:[]};
    return reply({...result,affected:impact.rows},200,PRIVATE);
  }
  if (!['PUT', 'DELETE'].includes(request.method)) {
    return reply({ error: 'method_not_allowed' }, 405, { ...PRIVATE, Allow: 'GET, PUT, DELETE' });
  }
  if (!sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return reply({ error: 'origin_not_allowed' }, 403, PRIVATE);
  }
  let input;
  try { input = await readJsonBody(request, 16 * 1024); }
  catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    return reply({ error: 'invalid_json', message: '请提交有效的学员资料。' }, 400, PRIVATE);
  }
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return reply({ error: 'invalid_account_input', message: '请提交有效的学员资料。' }, 400, PRIVATE);
  }
  if (request.method === 'PUT') {
    const result = await updateAdminStudentProfile(env.DB, id, input);
    invalidateWorkerReadCache?.(env.DB);
    return reply(result, 200, PRIVATE);
  }
  if (input.confirmed!==true || !['duplicate','withdrawn','request','mistake'].includes(input.reason))
    return reply({error:'student_confirmation_required',message:'请核对学员身份、选择原因并完成两次确认。'},400,PRIVATE);
  const result = await deleteAdminStudent(env.DB, id, input, { actor, env });
  if (result.status === 200 || result.status === 202) invalidateWorkerReadCache?.(env.DB);
  return reply(result.body, result.status, PRIVATE);
}

async function handleStudent(request, env, url, services) {
  const { reply, resolveAccessIdentity } = services;
  const identity = await resolveAccessIdentity(request, env, url);
  const denied = requireSessionRole(identity, 'student', reply);
  if (denied) return denied;
  if (request.method === 'GET' && url.pathname === '/api/student/bind-code') {
    const result = await getStudentBindCode(env.DB, identity);
    return reply(result, 200, PRIVATE);
  }
  return reply({ error: 'student_route_not_found' }, 404);
}

async function handleAuth(request, env, url, method, services) {
  const { reply, readJsonBody, sameOrigin, resolveAccessIdentity, getSessionAccount } = services;
  if (request.method !== method) return reply({ error: 'method_not_allowed' }, 405, { Allow: method });
  if (method === 'POST' && !sameOrigin(request, url)) return reply({ error: 'origin_not_allowed' }, 403);
  const path = url.pathname;
  if (path === '/api/auth/logout') {
    const cookie = (request.headers.get('Cookie') || '').split(';').map(value => value.trim())
      .find(value => value.startsWith(SESSION_COOKIE + '='));
    if (cookie) await revokeAccountSession(env.DB, cookie.slice(SESSION_COOKIE.length + 1));
    return reply({ ok: true }, 200, { 'Set-Cookie': sessionCookie(url, '', 0) });
  }
  if (path === '/api/auth/session' || path === '/api/membership/activate') {
    const identity = await resolveAccessIdentity(request, env, url);
    if (path === '/api/auth/session' && !identity?.sessionAccount &&
        request.headers.get('X-Mrxu-Session-Probe')==='1' && !request.headers.has('Authorization') &&
        !(request.headers.get('Cookie')||'').split(';').some(pair=>pair.trim().startsWith(SESSION_COOKIE+'='))) {
      return reply({ ok:true, authenticated:false },200,{'Cache-Control':'private, no-store','Vary':'Cookie, X-Mrxu-Session-Probe'});
    }
    if (!identity?.sessionAccount) return reply({ ok: false, verified: false, error: 'login_required' }, 401);
    if (path === '/api/auth/session') return reply({ ok: true, ...await getSessionAccount(env, identity) });
    if (!['student', 'parent'].includes(identity.role)) return accountRoleDenied(reply);
    const limited = await rateLimitAccount(request, env, 'activate', reply, identity.accountId);
    if (limited) return limited;
    return reply(await activateMembership(env.DB, identity, await readJsonBody(request, 8192)));
  }
  const register = path.endsWith('/register');
  const input = await readJsonBody(request, 8192);
  if (!input || typeof input !== 'object' || Array.isArray(input)) return reply({ error: 'invalid_account_input' }, 400);
  if (register && ['admin', 'teacher'].includes(input.role)) return accountRoleDenied(reply);
  const limited = await rateLimitAccount(request, env, register ? 'register' : 'login', reply);
  if (limited) return limited;
  const source = typeof input.from === 'string' && /^(junior|senior|art)(?:\.mrxu\.uk)?$/.exec(input.from);
  const enrollmentSource = source ? source[1]+'.mrxu.uk' : null;
  const originRef = register && input.registrationForm === 'student'
    ? await activeArtReferralCode(env.DB, input.originRef) || enrollmentSource : null;
  const result = register ? await registerAccount(env.DB, {
    ...input, childDisplayName: input.childDisplayName ?? input.studentDisplayName,
    ...(enrollmentSource ? { from: enrollmentSource.split('.')[0] } : {})
  }, { diagnosis: await getEnrollmentClaimProof(request, input), originRef }) : await loginAccount(env.DB, {
    ...input, account: input.account ?? input.identifier
  });
  const { identity, token, childCredentials, bindCode, diagnosisClaimed, studentId } = result;
  if (register) await recordFunnelRegistration(env, request, studentId).catch(error => {
    console.warn('Enrollment attribution registration failed', error?.name);
  });
  const session = await getSessionAccount(env, identity);
  return reply({ ok: true, ...session, redirectTo: `/${identity.role}`, ...(register ? {
    ...(childCredentials ? { childCredentials } : {}), ...(bindCode ? { bindCode, familyBindCode: bindCode } : {}),
    ...(studentId ? { studentId } : {}), diagnosisClaimed: Boolean(diagnosisClaimed)
  } : {}) }, register ? 201 : 200, { 'Set-Cookie': sessionCookie(url, token) });
}

export async function handleUnifiedAccountApi(request, env, url, services) {
  const { reply } = services;
  const path = url.pathname;
  const method = AUTH_ROUTES.get(path);
  const admin = path.startsWith('/api/admin/') && !isContentFeedbackPath(path);
  const adminStudent = ADMIN_STUDENT.exec(path)?.[1];
  const student = path.startsWith('/api/student/');
  const quickTouch = path === QUICK_FUNNEL_PATH;
  const preferences = path === '/api/auth/preferences';
  if (!method && !admin && !student && !quickTouch && !preferences) return null;
  if (!env.DB) return reply({ error: 'd1_not_configured' }, 503);
  try {
    if (preferences) return await workspacePreferences(request,env,url,services,
      await cookieSession(request,env.DB,{readOnly:true}));
    if (method) return await handleAuth(request, env, url, method, services);
    if (adminStudent && !STUDENT_COLLECTION_ACTIONS.has(adminStudent)) {
      return await handleAdminStudent(request, env, url, adminStudent, services);
    }
    if (admin) return await handleAdmin(request, env, url, services);
    if (quickTouch) return await recordQuickFunnelTouch(request, env, url, services);
    return await handleStudent(request, env, url, services);
  } catch (error) {
    if (error.status && error.status<500) return reply({ error: error.code || 'account_request_failed', message: error.message }, error.status, PRIVATE);
    return accountServiceFailure(reply,error);
  }
}

export async function bindParentAccount(request, env, identity, services) {
  const { reply, readJsonBody } = services;
  if (!identity.sessionAccount) return accountRoleDenied(reply);
  const limited = await rateLimitAccount(request, env, 'bind', reply, identity.accountId);
  return limited || reply(await bindFamilyStudent(env.DB, identity, await readJsonBody(request, 8192)));
}
