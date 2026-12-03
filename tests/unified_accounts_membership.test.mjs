import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import worker from '../paper-worker.mjs';
import { getPublicCatalogPayload } from '../manual-catalog.mjs';
import { GAOKAO_QUESTION_GRAPH } from '../gaokao-question-graph.mjs';
import { GAOKAO_PAPER_BLUEPRINTS } from '../art-strategy-engine.mjs';

const origin = 'https://mrxu.uk';
const junior = 'https://junior.mrxu.uk';
const password = 'Local-suite-strong-2026!';
const adminId = `acct_${'a'.repeat(32)}`;
const adminPassword = `MXU4-${'a'.repeat(32)}-${'b'.repeat(64)}`;
const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const hash = value => createHash('sha256').update(value).digest('hex');

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  sql.exec(read('schema.sql'));
  sql.exec(read('migrations/20261204_four_role_accounts.sql'));
  sql.exec(read('migrations/20261214_exam_photo_diagnoses.sql'));
  sql.exec(read('migrations/20261216_unified_accounts.sql'));
  sql.prepare(`INSERT INTO rbac_accounts (account_id,login_name,display_name,role,credential_hash,created_at,updated_at)
    VALUES (?, 'suite-admin', '教务管理员', 'admin', ?, datetime('now'), datetime('now'))`)
    .run(adminId, hash(`mrxu-account-v1:${adminPassword}`));
  const backfill = read('migrations/20261216_unified_accounts_backfill.sql');
  sql.exec(backfill);
  sql.exec(backfill);
  let pendingBatch = Promise.resolve();
  const DB = {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sql.prepare(source).get(...args) ?? null,
        all: async () => ({ results: sql.prepare(source).all(...args) }),
        run: async () => /^\s*SELECT\b/i.test(source) ? { results: sql.prepare(source).all(...args) } :
          { meta: { changes: Number(sql.prepare(source).run(...args).changes) } }
      });
      return { ...bind(), bind };
    },
    batch(statements) {
      const operation = pendingBatch.then(async () => {
        const results = [];
        sql.exec('BEGIN');
        try {
          for (const statement of statements) results.push(await statement.run());
          sql.exec('COMMIT');
          return results;
        } catch (error) {
          sql.exec('ROLLBACK');
          throw error;
        }
      });
      pendingBatch = operation.catch(() => {});
      return operation;
    }
  };
  const env = { DB, RBAC_STRICT_ACCOUNTS: 'true', ASSETS: { fetch: async () => new Response('静态工作台') } };
  async function call(path, { body, cookie, base = origin, requestOrigin = base } = {}) {
    const res = await worker.fetch(new Request(new URL(path, base), {
      method: body === undefined ? 'GET' : 'POST',
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(body === undefined ? {} : {
        Origin: requestOrigin, 'Content-Type': 'application/json'
      }) },
      body: body === undefined ? undefined : JSON.stringify(body),
      redirect: 'manual'
    }), env);
    const text = await res.text();
    let json;
    if (res.headers.get('Content-Type')?.includes('application/json')) json = JSON.parse(text);
    const setCookie = res.headers.getSetCookie();
    return { res, text, json, setCookie, cookie: setCookie[0]?.split(';')[0] };
  }
  const login = (account, inputPassword = password, extra = {}) => call('/api/auth/login', {
    body: { account, password: inputPassword }, ...extra
  });
  const register = (role, username, extra = {}) => call('/api/auth/register', {
    body: { role, username, password, displayName: `验收 ${username}`, gradeBand: 'junior', ...extra.body },
    cookie: extra.cookie
  });
  return { sql, call, login, register };
}

function successful(result) {
  assert.ok(result.res.ok, result.text);
  assert.equal(result.json?.ok, true, result.text);
  return result.json;
}

test('教务登录外壳支持旧会话恢复，仍拒绝访客读取教务数据', async t => {
  const { call, login, register } = fixture(t);
  const shell = await call('/admin');
  assert.equal(shell.res.status, 200);
  assert.match(shell.res.headers.get('cache-control'), /private, no-store/);
  assert.equal((await call('/api/admin/accounts')).res.status, 401);
  assert.equal((await call('/student')).res.status, 302);
  await register('student', 'shell-student');
  const student = await login('shell-student');
  const admin = await call('/admin', { cookie: student.cookie });
  assert.equal(new URL(admin.res.headers.get('location')).pathname, '/student');
  assert.equal((await call('/api/admin/accounts', { cookie: student.cookie })).res.status, 403);
});

test('统一登录由 D1 决定四类工作台，跨子域识别会话并拒绝越权页面与 API', async t => {
  const { call, login, register, sql } = fixture(t);
  for (const role of ['teacher', 'admin']) assert.equal((await register(role, `forbidden-${role}`)).res.status, 403);
  const admin = await login('suite-admin', adminPassword);
  successful(admin);
  const teacher = await call('/api/admin/accounts', { cookie: admin.cookie, body: {
    role: 'teacher', username: 'suite-teacher', displayName: '授课老师', password, subjects: ['math'], subjectKeys: ['math']
  } });
  successful(teacher);
  successful(await register('student', 'suite-student', { body: { phone: '18900000001' } }));
  successful(await register('parent', 'suite-parent'));

  const sessions = {};
  for (const [role, username, inputPassword] of [
    ['admin', 'suite-admin', adminPassword], ['teacher', 'suite-teacher', password],
    ['student', '18900000001', password], ['parent', 'suite-parent', password]
  ]) {
    const signed = await login(username, inputPassword);
    const result = successful(signed);
    assert.equal(result.role, role);
    assert.equal(result.redirectTo, `/${role}`);
    assert.match(signed.setCookie[0], /;\s*Domain=\.?mrxu\.uk\b/i);
    for (const flag of [/;\s*Path=\//i, /;\s*HttpOnly/i, /;\s*SameSite=Lax/i, /;\s*Secure/i]) {
      assert.match(signed.setCookie[0], flag);
    }
    sessions[role] = signed.cookie;
    const page = await call(`/${role}`, { cookie: signed.cookie });
    assert.equal(page.res.status, 200, page.text);
    const crossDomain = await call('/api/auth/session', { base: junior, cookie: signed.cookie });
    assert.equal(crossDomain.json.role, role, crossDomain.text);
    assert.doesNotMatch(JSON.stringify(result), /password_hash|token_hash/i);
  }

  const wrongPage = await call('/admin', { cookie: sessions.teacher });
  assert.ok([302, 303, 307, 308].includes(wrongPage.res.status));
  assert.equal(new URL(wrongPage.res.headers.get('Location'), origin).pathname, '/teacher');
  assert.equal((await call('/api/admin/activation-codes', { cookie: sessions.teacher })).res.status, 403);
  assert.equal((await call('/api/parent/sign-report', { body: {}, cookie: sessions.student })).res.status, 403);
  const student = sql.prepare("SELECT id,student_id FROM users WHERE username='suite-student'").get();
  assert.equal((await call(`/api/teacher/student?studentId=${student.student_id}`, { cookie: sessions.teacher })).res.status, 403);
  const teacherId = sql.prepare("SELECT id FROM users WHERE username='suite-teacher'").get().id;
  successful(await call('/api/admin/assignments', { cookie: sessions.admin, body: {
    teacherId, studentId: student.id, subjectKey: 'math', status: 'active'
  } }));
  assert.match((await call('/api/teacher/roster', { cookie: sessions.teacher })).text, new RegExp(student.student_id));
  assert.equal((await call('/api/parent/bind', { cookie: sessions.parent, body: {}, requestOrigin: 'https://other.example' })).res.status, 403);
});

test('教务快速建档原子创建学员、可选家长和待定级档案，严格限制角色', async t => {
  const { call, login, register, sql } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  const outsider = await register('student', 'enrollment-outsider');
  const path = '/api/admin/accounts/enroll';
  const body = { gradeBand: 'senior', userScene: 'senior_burst', subjectKeys: ['math'],
    student: { username: 'enrolled-child', displayName: '建档学员', password },
    parent: { username: 'enrolled-parent', displayName: '建档家长', password } };
  assert.equal((await call(path, { cookie: outsider.cookie, body })).res.status, 403);
  assert.equal((await call(path, { cookie: admin.cookie, body: { ...body, gradeBand: 'junior' } })).res.status, 400);
  assert.equal((await call(path, { cookie: admin.cookie, body: { ...body,
    parent: { ...body.parent, username: 'enrollment-outsider' } } })).res.status, 409);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM student_profiles WHERE display_alias='建档学员'").get().n, 0);

  const result = successful(await call(path, { cookie: admin.cookie, body }));
  assert.equal(result.student.username, body.student.username);
  assert.equal(result.student.role, 'student');
  assert.equal(result.parentUsername, body.parent.username);
  assert.doesNotMatch(JSON.stringify(result), /password/i);
  const enrolled = sql.prepare('SELECT user_scene,subject_keys_json FROM users WHERE id=?').get(result.student.accountId);
  assert.equal(enrolled.user_scene, 'senior_burst');
  assert.deepEqual(JSON.parse(enrolled.subject_keys_json), ['math']);
  assert.equal(successful(await login(body.student.username)).redirectTo, '/student');
  const parent = await login(body.parent.username);
  assert.equal(successful(parent).redirectTo, '/parent');
  const family = successful(await call('/api/parent/students', { cookie: parent.cookie }));
  assert.ok(family.students.some(student => student.studentId === result.student.studentId));
  const workbench = await call('/api/v1/combat/admin/workbench', { cookie: admin.cookie });
  assert.equal(workbench.res.status, 200, workbench.text);
  assert.ok(workbench.json.placement.some(student => student.studentId === result.student.studentId));
  const membershipAdmin = '/api/v1/membership/admin';
  const overview = successful(await call(membershipAdmin, { cookie: admin.cookie }));
  assert.deepEqual(overview.plans.map(plan => plan.planCode), ['free', 'senior_single', 'junior_single', 'art_single', 'all_subject_term', 'sprint_vip']);
  const custom = successful(await call(`${membershipAdmin}/plan`, { cookie: admin.cookie, body: {
    planCode: 'junior_math_45', title: '初中数学 45 天', description: '分科定级专项套餐', trackBand: 'junior',
    scopeType: 'single_subject', defaultDays: 45, sortOrder: 80, features: ['数学专项讲义']
  } }));
  assert.equal(custom.plan.planCode, 'junior_math_45');
  const assignment = successful(await call(`${membershipAdmin}/grant`, { cookie: admin.cookie, body: {
    studentId: result.student.studentId, planCode: 'senior_single', allowedSubject: 'math'
  } }));
  assert.equal(assignment.subscriptions[0].allowedSubject, 'math');
  const member = successful(await call('/api/admin/accounts?query=enrolled-child&role=student', { cookie: admin.cookie }));
  assert.equal(member.accounts[0].membershipStatus, 'active');
  const currentFamily = successful(await call('/api/parent/students', { cookie: parent.cookie }));
  assert.equal(currentFamily.students[0].membershipStatus, 'active');
  assert.equal(sql.prepare('SELECT membership_status FROM users WHERE id=?').get(result.student.accountId).membership_status, 'free');
  assert.equal((await call(path, { cookie: admin.cookie, body })).res.status, 409);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM student_profiles WHERE display_alias='建档学员'").get().n, 1);
});

test('报名诊断归入孩子档案，多个绑定孩子同时激活，到期后恢复只读并可续期', async t => {
  const { call, login, register, sql } = fixture(t);
  const diagId = `diag_${'e'.repeat(32)}`;
  const claimToken = 'f'.repeat(64);
  const diagCookie = `__Secure-mrxu_enrollment_claim=${diagId}.${claimToken}`;
  sql.prepare(`INSERT INTO exam_photo_diagnoses (diag_id,device_fingerprint,subdomain,subject_key,
    image_keys_json,recognized_items_json,four_color_summary_json,trial_handout_json,claim_token_hash)
    VALUES (?, 'fixture', 'junior', 'math', '[]', '[]', '{"counts":{"red":1}}', '{"sections":[]}', ?)`)
    .run(diagId, hash(`enrollment-claim:${claimToken}`));

  const parent = await register('parent', 'family-parent', { cookie: diagCookie, body: { diagId, from: 'junior' } });
  const signup = successful(parent);
  const child = signup.childCredentials || signup.studentCredentials || signup.child || signup.student;
  assert.ok(child?.username && child?.password, parent.text);
  const childLogin = await login(child.username, child.password, { base: junior });
  assert.equal(successful(childLogin).role, 'student');
  const childId = sql.prepare('SELECT student_id FROM users WHERE username=?').get(child.username).student_id;
  assert.equal(sql.prepare('SELECT claimed_user_id FROM exam_photo_diagnoses WHERE diag_id=?').get(diagId).claimed_user_id, childId);
  const archive = await call(`/api/v1/enrollment/diagnoses?diagId=${diagId}`, { cookie: childLogin.cookie });
  assert.equal(successful(archive).diagnosis.diagId, diagId);

  const second = successful(await register('student', 'family-second', { body: { gradeBand: 'senior' } }));
  assert.match(second.bindCode, /^[A-Z0-9]{6}$/);
  successful(await call('/api/parent/bind', { cookie: parent.cookie, body: { bindCode: second.bindCode } }));
  assert.equal(successful(await call('/api/parent/students', { cookie: parent.cookie })).students.length, 2);
  const freeExport = await call('/api/qbank/export', { cookie: childLogin.cookie, body: { stage: 'junior', subjectKey: 'math' } });
  assert.equal(freeExport.res.status, 403);
  assert.equal(freeExport.json.error, 'membership_required');

  const admin = await login('suite-admin', adminPassword);
  const makeCode = () => call('/api/admin/activation-codes', { cookie: admin.cookie, body: {
    planName: '学期靶向消灯卡', durationDays: 30, count: 1
  } });
  const issued = successful(await makeCode()).codes[0];
  const code = typeof issued === 'string' ? issued : issued.code;
  assert.ok(code);
  const redeem = (activationCode, cookie = parent.cookie) => call('/api/membership/activate', { cookie, body: { code: activationCode } });
  const attempted = await Promise.all([redeem(code), redeem(code)]);
  assert.equal(attempted.filter(entry => entry.res.ok).length, 1);
  assert.equal(sql.prepare("SELECT COUNT(*) AS total FROM users WHERE membership_status='active' AND role IN ('parent','student')").get().total, 3);
  assert.equal(successful(await call('/api/auth/session', { cookie: childLogin.cookie })).membershipStatus, 'active');
  assert.notEqual((await call('/api/qbank/export', { cookie: childLogin.cookie, body: { stage: 'junior', subjectKey: 'math' } })).json.error, 'membership_required');

  sql.prepare("UPDATE users SET membership_expires_at='2000-01-01T00:00:00Z' WHERE username=?").run(child.username);
  assert.equal(successful(await call('/api/auth/session', { cookie: childLogin.cookie })).membershipStatus, 'archived');
  sql.prepare(`INSERT INTO user_qbank_node_progress (user_id,node_id,stage,subject,attempts,correct,wrong,light,mastery_accuracy,last_attempt_at)
    VALUES (?, 'junior_math_c1_i1', 'junior', 'math', 2, 2, 0, 'green', 1, datetime('now'))`).run(childId);
  const history = successful(await call('/api/qbank/stats?stage=junior&subjectKey=math', { cookie: childLogin.cookie }));
  assert.equal(history.nodeStats.junior_math_c1_i1.light, 'green');
  assert.deepEqual(history.wrongQuestions, []);
  assert.equal((await call('/api/qbank/submit', { cookie: childLogin.cookie, body: {} })).res.status, 403);
  assert.equal(successful(await call(`/api/v1/enrollment/diagnoses?diagId=${diagId}`, { cookie: childLogin.cookie })).diagnosis.diagId, diagId);
  const renewed = successful(await makeCode()).codes[0];
  successful(await redeem(typeof renewed === 'string' ? renewed : renewed.code, childLogin.cookie));
  assert.equal(successful(await call('/api/auth/session', { cookie: childLogin.cookie })).membershipStatus, 'active');
});

test('统一登录只有账号和密码，公开文案合规，英文学科题型只含笔试', () => {
  const html = read('index.html');
  const login = html.match(/<dialog\b[^>]*id="authModalBackdrop"[\s\S]*?<\/dialog>/i)?.[0];
  assert.ok(login, '登录弹窗应存在');
  assert.equal([...login.matchAll(/<form\b/gi)].length, 1);
  assert.deepEqual([...login.matchAll(/<input\b[^>]+name="([^"]+)"/gi)].map(match => match[1]).sort(), ['identifier', 'password']);
  assert.doesNotMatch(login, /<select\b|name="role"|专属访问码/);
  assert.doesNotMatch(html, /accessCodeLogin|data-account-legacy/);
  const published = ['index.html', 'app.js', 'art-sprint-ui.js', 'public/enrollment/index.html', 'public/enrollment/enrollment.js',
    'public/js/wyj-home.js', 'brochure/index.html', 'brochure/brochure-data.js', 'src/enrollment-page.mjs'];
  for (const path of published) assert.doesNotMatch(read(path), /兼职|许老师|高考中全脱产|初中衔接/, path);
  assert.match(published.map(read).join('\n'), /高中全脱产/);
  const catalog = getPublicCatalogPayload();
  const english = [catalog.junior.en, catalog.senior.en, GAOKAO_QUESTION_GRAPH.en, GAOKAO_PAPER_BLUEPRINTS.en];
  assert.doesNotMatch(JSON.stringify(english), /听力|听说考试|en_listen_/i);
  assert.equal(GAOKAO_QUESTION_GRAPH.en.reduce((sum, q) => sum + q.fullScore, 0), 120);
});

test('高中和艺考招生目录共享题库并为考点优先返回母题预览', async t => {
  const { sql, call } = fixture(t);
  const add = sql.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant,variant_of_id)
    VALUES (?, 'senior', 'math', 'senior_math_c1_i1', '基础', '填空', ?, '1', '分步解析', ?, ?, 'approved', ?, ?)`);
  for (const [id, variant, source] of [['a-plain', 0, null], ['b-mother', 0, null], ['c-variant', 1, 'b-mother']]) {
    add.run(id, `题干 ${id}`, id, id, variant, source);
  }
  for (const subdomain of ['senior', 'art']) {
    const catalog = successful(await call('/api/public/enrollment/catalog?subjectKey=math', {
      base: `https://${subdomain}.mrxu.uk`
    }));
    assert.equal(catalog.subdomain, subdomain);
    const chapter = catalog.subjects[0].nodes.find(node => node.nodeId === 'senior_math_c1');
    const node = chapter.children.find(child => child.nodeId === 'senior_math_c1_i1');
    assert.equal(node.motherQuestionCount, 1);
    assert.equal(node.questionPreview.questionId, 'b-mother');
  }
});

test('后台可直接为新学员开通单科、建学习计划并派单，追加与续期不覆盖原学科', async t => {
  const { sql, call, login, register } = fixture(t);
  const direct = '/api/admin/students/direct-grant';
  const list = '/api/admin/students/direct-list';
  const admin = await login('suite-admin', adminPassword);
  const teacher = successful(await call('/api/admin/accounts', { cookie: admin.cookie,
    body: { role: 'teacher', username: 'grant-teacher', displayName: '授课老师', password, subjectKeys: ['math'] } })).account;
  const unprivileged = await register('student', 'direct-view-blocked');
  assert.equal((await call(list)).res.status, 403);
  assert.equal((await call(list, { cookie: unprivileged.cookie })).res.status, 403);
  const input = { student_name: '直开学员', username: 'direct-test', password, band: 'senior',
    study_mode: '高中全脱产', plan_code: 'senior_single', allowed_subjects: ['math'], valid_days: 60,
    current_score: 80, target_score: 115, teacher_id: teacher.accountId, remark: '仅教务可见' };

  assert.equal((await call(direct, { cookie: unprivileged.cookie, body: input })).res.status, 403);
  assert.equal((await call(direct, { cookie: admin.cookie,
    body: { ...input, allowed_subjects: ['math','phys'] } })).res.status, 400);
  assert.equal((await call(direct, { cookie: admin.cookie,
    body: { ...input, allowed_subjects: ['phys'] } })).res.status, 400);
  const beforeFailure = sql.prepare('SELECT count(*) AS count FROM users').get().count;
  sql.exec("CREATE TRIGGER test_deny_initial_plan BEFORE INSERT ON user_subject_plans BEGIN SELECT RAISE(ABORT,'blocked test plan'); END;");
  assert.equal((await call(direct, { cookie: admin.cookie, body: input })).res.status, 503);
  sql.exec('DROP TRIGGER test_deny_initial_plan');
  assert.equal(sql.prepare('SELECT count(*) AS count FROM users').get().count, beforeFailure);
  assert.equal(sql.prepare('SELECT count(*) AS count FROM user_subscriptions').get().count, 0);
  assert.equal(sql.prepare('SELECT count(*) AS count FROM teacher_student_assignments').get().count, 0);

  const created = successful(await call(direct, { cookie: admin.cookie, body: input }));
  const student = created.student;
  assert.equal(student.username, input.username);
  assert.equal(student.validDays, 60);
  assert.deepEqual(student.allowedSubjects, ['math']);
  assert.deepEqual(created.studyPlan.subjects, ['math']);
  assert.equal(created.teacherAssignment.teacherId, teacher.accountId);
  assert.equal(student.remark, input.remark);
  assert.equal(Object.hasOwn(student, 'password'), false);
  const stored = sql.prepare('SELECT password_hash,membership_status FROM users WHERE id=?').get(student.accountId);
  assert.match(stored.password_hash, /^pbkdf2-sha256:[a-f0-9]{32}:[a-f0-9]{64}$/);
  assert.equal(stored.membership_status, 'free');
  const planned = sql.prepare('SELECT user_id,subject,stage,start_score,target_score FROM user_subject_plans WHERE user_id=?').get(student.studentId);
  assert.equal(planned.subject, 'math');
  assert.equal(planned.start_score, 80);
  assert.equal(planned.target_score, 115);
  assert.equal(sql.prepare('SELECT subject_key FROM teacher_student_assignments WHERE student_id=?').get(student.accountId).subject_key, 'math');
  assert.equal((await call(direct, { cookie: admin.cookie, body: input })).res.status, 409);
  const roster = successful(await call(list + '?q=direct-test', { cookie: admin.cookie }));
  assert.deepEqual(roster.students.map(row => row.accountId), [student.accountId]);
  const loggedIn = await login(input.username, password);
  assert.equal(loggedIn.res.status, 200);
  assert.equal(loggedIn.json.membershipStatus, 'active');
  assert.doesNotMatch(loggedIn.text, /仅教务可见/);

  const route = '/api/admin/students/' + student.studentId + '/append-grant';
  const amended = successful(await call(route, { cookie: admin.cookie,
    body: { plan_code: 'senior_single', allowed_subjects: ['math', 'physics'], valid_days: 30 } })).student;
  assert.deepEqual(amended.allowedSubjects, ['math','phys']);
  assert.equal(amended.subscriptions.length, 2);
  const math = amended.subscriptions.find(item => item.allowedSubject === 'math');
  assert.equal(math.subscriptionId, student.subscriptions[0].subscriptionId);
  assert.equal(Date.parse(math.expiresAt) - Date.parse(student.expiresAt), 30 * 86400000);
  const changed = await call('/api/admin/accounts/reset-password', { cookie: admin.cookie,
    body: { accountId: student.accountId, newPassword: 'Fresh-test-password-11!' } });
  assert.equal(changed.res.status, 200, changed.text);
  assert.equal((await call('/api/auth/session', { cookie: loggedIn.cookie })).res.status, 401);
  assert.equal((await login(input.username, 'Fresh-test-password-11!')).res.status, 200);
});

test('极速建档支持手机号账号和零天免费体验，免费建档不升级学习权限', async t => {
  const { call, login, sql } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  const free = successful(await call('/api/admin/students/direct-grant', { cookie: admin.cookie, body: {
    student_name: '免费测试学员', username: '13911112222', password, band: 'junior', study_mode: 'junior_burst',
    plan_code: 'free', allowed_subjects: ['math'], valid_days: 0, current_score: 55, target_score: 80
  } }));
  assert.equal(free.student.phone, '13911112222');
  assert.equal(free.student.validDays, 0);
  assert.equal(free.student.expiresAt, null);
  assert.deepEqual(free.student.allowedSubjects, []);
  assert.equal(sql.prepare('SELECT subject FROM user_subject_plans WHERE user_id=?').get(free.student.studentId).subject, 'math');
  const learner = await login('+86 13911112222');
  assert.equal(learner.res.status, 200, learner.text);
  assert.equal(learner.json.membershipStatus, 'free');
  assert.equal((await call('/api/plan/lesson-handout/docx', { cookie: learner.cookie, body: { subject: 'math' } })).res.status, 403);
});
