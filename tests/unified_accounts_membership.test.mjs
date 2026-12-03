import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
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
  sql.exec(read('migrations/20261211_art_foundation_items.sql'));
  sql.exec(read('migrations/20261214_exam_photo_diagnoses.sql'));
  sql.exec(read('migrations/20261216_unified_accounts.sql'));
  sql.exec(read('migrations/20261220_student_file_archives.sql'));
  sql.exec(read('migrations/20261220_teacher_lesson_notice_reads.sql'));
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
  return { sql, call, login, register, env };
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
  const body = { gradeBand: 'senior', userScene: 'senior_burst', subjectKeys: ['math', 'en', 'phys'],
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
  assert.deepEqual(JSON.parse(enrolled.subject_keys_json), body.subjectKeys);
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
    studentId: result.student.studentId, planCode: 'senior_single', allowed_subjects: body.subjectKeys
  } }));
  assert.deepEqual(assignment.subscriptions.map(item => item.allowedSubject).sort(), ['en', 'math', 'phys']);
  const member = successful(await call('/api/admin/accounts?query=enrolled-child&role=student', { cookie: admin.cookie }));
  assert.equal(member.accounts[0].membershipStatus, 'active');
  const currentFamily = successful(await call('/api/parent/students', { cookie: parent.cookie }));
  assert.equal(currentFamily.students[0].membershipStatus, 'active');
  assert.equal(sql.prepare('SELECT membership_status FROM users WHERE id=?').get(result.student.accountId).membership_status, 'free');
  const math = assignment.subscriptions.find(item => item.allowedSubject === 'math');
  const remaining = successful(await call(`${membershipAdmin}/grant`, { cookie: admin.cookie, body: {
    studentId: result.student.studentId, planCode: 'free', replacesSubscriptionId: math.subscriptionId
  } }));
  assert.deepEqual(remaining.subscriptions.map(item => item.allowedSubject).sort(), ['en', 'phys']);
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

test('后台可直接为新学员开通多科、建学习计划并派单，追加与续期不覆盖原学科', async t => {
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
    study_mode: 'senior_burst', plan_code: 'senior_single', allowed_subjects: ['math', 'english', 'physics'], valid_days: 60,
    current_score: 80, target_score: 115, teacher_id: teacher.accountId, remark: '仅教务可见' };

  assert.equal((await call(direct, { cookie: unprivileged.cookie, body: input })).res.status, 403);
  assert.equal((await call(direct, { cookie: admin.cookie,
    body: { ...input, allowed_subjects: ['math','mathematics','phys'] } })).res.status, 400);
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
  assert.deepEqual(student.allowedSubjects, ['math','en','phys']);
  assert.deepEqual(created.studyPlan.subjects, ['math','en','phys']);
  assert.equal(created.teacherAssignment.teacherId, teacher.accountId);
  assert.equal(student.remark, input.remark);
  assert.equal(Object.hasOwn(student, 'password'), false);
  const stored = sql.prepare('SELECT password_hash,membership_status FROM users WHERE id=?').get(student.accountId);
  assert.match(stored.password_hash, /^pbkdf2-sha256:[a-f0-9]{32}:[a-f0-9]{64}$/);
  assert.equal(stored.membership_status, 'free');
  const planned = sql.prepare('SELECT user_id,subject,stage,start_score,target_score FROM user_subject_plans WHERE user_id=?').all(student.studentId);
  assert.deepEqual(planned.map(item => item.subject).sort(), ['en','math','phys']);
  assert.equal(planned.reduce((sum, row) => sum + row.start_score, 0), 80);
  assert.equal(planned.reduce((sum, row) => sum + row.target_score, 0), 115);
  assert.deepEqual(JSON.parse(sql.prepare('SELECT subject_keys_json FROM users WHERE id=?').get(student.accountId).subject_keys_json), ['math','en','phys']);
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
    body: { plan_code: 'senior_single', allowed_subjects: ['math', 'chemistry'], valid_days: 30 } })).student;
  assert.deepEqual(amended.allowedSubjects, ['math','en','phys','chem']);
  assert.equal(amended.subscriptions.length, 4);
  const math = amended.subscriptions.find(item => item.allowedSubject === 'math');
  assert.equal(math.subscriptionId, student.subscriptions.find(item => item.allowedSubject === 'math').subscriptionId);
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

test('艺考数学单科 40→90 在管理员沙盘、指定学员和单科会员会话中均能测算', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T04:00:00Z') });
  const { sql, call, login } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  successful(admin);
  const body = {
    stage: 'art_culture', scope: 'single_subject', target_subject: 'math', current_score: 40, target_score: 90,
    exam_date: '2027-03-01', ability_level: 'intensive', delivery: true, confirm: false
  };
  const route = '/api/plan/generate';
  const manage = '/api/v1/combat/admin/plan-manage';
  const sandbox = await call(route, { cookie: admin.cookie, body });
  assert.equal(sandbox.res.status, 200, sandbox.text);
  const { preview, previewToken } = successful(sandbox);
  assert.equal(preview.startScore, 40);
  assert.equal(preview.targetScore, 90);
  assert.equal(preview.examDate, '2027-03-01');
  assert.deepEqual(preview.subjectPlans.map(lane => lane.subjectKey), ['math']);
  assert.equal(preview.netNodes, 55);
  assert.ok(preview.tasks.every(task => task.difficultyTier <= 3));
  const { delivery } = preview;
  assert.equal(delivery.learningAbilityCoefficient, 1.30);
  assert.equal(delivery.requiredMinutes, 12957);
  assert.equal(delivery.requiredDailyMinutes, 148);
  assert.equal(delivery.lessonCount, 41);
  assert.deepEqual(delivery.allocation, { faceToFaceMinutes: 4920, soloMinutes: 5167, closedBookMinutes: 2870 });
  assert.equal(preview.requiredMinutes, delivery.requiredMinutes);
  assert.equal(delivery.requiredMinutes, Object.values(delivery.allocation).reduce((total, minutes) => total + minutes, 0));
  assert.equal(delivery.requiredDailyMinutes, Math.ceil(delivery.requiredMinutes / delivery.effectiveDays));
  assert.equal(delivery.subjectSummaries[0].faceToFaceWeight, 1.35);
  assert.equal(delivery.subjectSummaries[0].foundationCoefficient, 1.05);
  assert.equal(delivery.timeLessonCount, Math.ceil(11482 * 0.30 * 1.35 * 1.05 / 120));
  assert.equal(delivery.lessonCount, delivery.lessons.length);
  assert.ok(delivery.lessonCount >= delivery.timeLessonCount);
  assert.ok(delivery.lessons.every(lesson => lesson.subjectKey === 'math' && lesson.minutes === 120));
  for (const [subject, start, target, lessonCount] of [['math', 40, 90, 37], ['en', 60, 100, 21]]) {
    const regular = successful(await call(route, { cookie: admin.cookie, body: {
      ...body, target_subject: subject, current_score: start, target_score: target, ability_level: 'regular', exam_date: '2027-03-03'
    } })).preview;
    assert.equal(regular.feasible, true);
    assert.equal(regular.delivery.lessonCount, lessonCount);
    assert.equal(regular.delivery.allocation.faceToFaceMinutes, lessonCount * 120);
  }
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM user_subject_plans').get().n, 0);

  const sandboxReview = successful(await call(manage, { cookie: admin.cookie, body: {
    action: 'preview', plan: { ...body, stage: 'art', exam_date: '2027/03/01' }
  } }));
  assert.deepEqual(sandboxReview.preview.delivery, delivery);
  const sandboxWrite = await call(route, { cookie: admin.cookie, body: { ...body, confirm: true, previewToken } });
  assert.equal(sandboxWrite.res.status, 400, sandboxWrite.text);
  assert.equal(sandboxWrite.json.error, 'student_required');

  const { student } = successful(await call('/api/admin/students/direct-grant', { cookie: admin.cookie, body: {
    student_name: '艺考数学测试学员', username: 'art-planner-student', password, band: 'art', study_mode: 'art_full',
    plan_code: 'art_single', allowed_subjects: ['math'], valid_days: 90, current_score: 40, target_score: 85
  } }));
  const studentLogin = await login('art-planner-student');
  successful(studentLogin);
  const selected = successful(await call(route, { cookie: admin.cookie, body: {
    ...body, studentId: student.studentId, subjects: [null, { subjectKey: 'en', startScore: null, targetScore: null }]
  } }));
  assert.deepEqual(selected.preview.subjectPlans.map(lane => lane.subjectKey), ['math']);
  assert.notEqual(selected.previewToken, previewToken);
  assert.deepEqual(selected.currentRevisions, { math: 1 });
  const review = successful(await call(manage, { cookie: admin.cookie, body: { studentId: student.studentId, action: 'preview', plan: body } }));
  assert.deepEqual(review.preview.delivery, selected.preview.delivery);
  const own = successful(await call(route, { cookie: studentLogin.cookie, body }));
  assert.deepEqual(own.preview.delivery, selected.preview.delivery);
  assert.equal((await call(route, { cookie: studentLogin.cookie, body: { ...body, target_subject: 'en' } })).res.status, 403);
  assert.equal((await call(manage, { cookie: studentLogin.cookie, body: { action: 'preview', plan: body } })).res.status, 403);
  assert.deepEqual(sql.prepare('SELECT user_id,subject,revision,target_score FROM user_subject_plans').all().map(row => ({ ...row })), [
    { user_id: student.studentId, subject: 'math', revision: 1, target_score: 85 }
  ]);
  const wrongOwner = await call(route, { cookie: admin.cookie, body: { ...body, confirm: true, studentId: student.studentId, previewToken } });
  assert.equal(wrongOwner.res.status, 409, wrongOwner.text);
  const committed = successful(await call(manage, { cookie: admin.cookie, body: {
    studentId: student.studentId, action: 'commit', plan: {
      ...body, previewToken: review.previewToken, expectedRevisions: review.currentRevisions
    }
  } }));
  assert.equal(committed.plan.delivery.lessons.length, delivery.lessonCount);
  assert.deepEqual(committed.plan.delivery.allocation, delivery.allocation);
  assert.deepEqual(sql.prepare('SELECT user_id,subject,revision,target_score FROM user_subject_plans').all().map(row => ({ ...row })), [
    { user_id: student.studentId, subject: 'math', revision: 2, target_score: 90 }
  ]);

  const badScore = await call(route, { cookie: admin.cookie, body: { ...body, target_score: 40 } });
  assert.equal(badScore.res.status, 400, badScore.text);
  assert.match(badScore.json.message, /目标分.*高于.*起步分/);
  const badDate = await call(route, { cookie: admin.cookie, body: { ...body, exam_date: '2027-02-30' } });
  assert.equal(badDate.res.status, 400, badDate.text);
  assert.match(badDate.json.message, /有效.*考试.*日期|有效.*考试.*截止日/);
  const sameDay = await call(route, { cookie: admin.cookie, body: { ...body, exam_date: '2026-12-03' } });
  assert.equal(sameDay.res.status, 400, sameDay.text);
  assert.equal(sameDay.json.error, 'invalid_exam_date');
});

test('三门报名科目以本科满分合计，未报名空行不参与测算，教务和学员可以保存', async t => {
  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T04:00:00Z') });
  const { sql, call, login, register } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  successful(admin);
  const auth = await register('student', 'three-enrolled', { body: { gradeBand: 'senior' } });
  successful(auth);
  const adminCode = await call('/api/v1/membership/admin/codes', { cookie: admin.cookie, body: {
    planCode: 'senior_single', allowed_subjects: ['math', 'english', 'physics'], durationDays: 90
  } });
  const codes = successful(adminCode).codes;
  successful(await call('/api/v1/membership/redeem', { cookie: auth.cookie, body: { code: codes[0] } }));
  const learner = await login('three-enrolled');
  assert.deepEqual(new Set(successful(learner).enrolledSubjects), new Set(['math', 'en', 'phys']));
  const addQuestion = sql.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,
    question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES (?,'senior',?,?,'基础','选择题','核查题干','A','已授权学科解析',?,?,'approved')`);
  for (const subject of ['math','en','phys','chem']) {
    const id = `enrollment-check-${subject}`;
    const node = `senior_${subject}_c1_i1`;
    addQuestion.run(id, subject, node, id, id);
    const previewPath = `/api/qbank/question?stage=senior&subjectKey=${subject}&nodeId=${node}&qId=${id}`;
    const question = await call(`${previewPath}&analysis=1`, { cookie: learner.cookie });
    if (subject === 'chem') {
      assert.equal(question.res.status, 403, question.text);
      assert.match(question.json.message, /增购/);
      const preview = successful(await call(previewPath, { cookie: learner.cookie }));
      assert.equal(preview.question.analysis, undefined);
    } else {
      assert.equal(successful(question).question.analysis, '已授权学科解析');
    }
  }
  const route = '/api/plan/generate';
  const body = {
    stage: 'senior', scope: 'enrolled_subjects', subject: 'total', startScore: 174, targetScore: 209,
    examDate: '2027-03-01', learningAbility: 'regular', delivery: true,
    subjects: [
      { subjectKey: 'math', startScore: 60, targetScore: 72 },
      { subjectKey: 'en', startScore: 72, targetScore: 84 },
      { subjectKey: 'phys', startScore: 42, targetScore: 53 },
      { subjectKey: 'hist', startScore: '', targetScore: null }
    ]
  };
  const measured = successful(await call(route, { cookie: learner.cookie, body }));
  assert.equal(measured.preview.maxScore, 400);
  assert.equal(measured.preview.startScore, 174);
  assert.equal(measured.preview.targetScore, 209);
  assert.deepEqual(new Set(measured.preview.subjectPlans.map(lane => lane.subjectKey)), new Set(['math','en','phys']));
  const { delivery } = measured.preview;
  assert.ok(delivery.requiredMinutes > 0 && delivery.lessonCount > 0);
  assert.equal(delivery.requiredDailyMinutes, Math.ceil(delivery.requiredMinutes / delivery.effectiveDays));
  assert.ok(delivery.lessons.every(lesson => lesson.minutes === 120));

  const mismatch = await call(route, { cookie: learner.cookie, body: { ...body,
    subjects: [...body.subjects.slice(0, 3), { subjectKey: 'hist', startScore: 40, targetScore: 60 }]
  } });
  assert.equal(mismatch.res.status, 403, mismatch.text);
  assert.match(mismatch.json.message, /已绑定的学科/);
  const saved = await call(route, { cookie: learner.cookie, body: { ...body, confirm: true,
    previewToken: measured.previewToken, expectedRevisions: measured.currentRevisions } });
  successful(saved);
  assert.deepEqual(sql.prepare('SELECT subject FROM user_subject_plans ORDER BY subject').all().map(row => row.subject), ['en','math','phys']);

  const managed = successful(await call(route, { cookie: admin.cookie, body: { ...body, studentId: learner.json.studentId } }));
  assert.equal(managed.preview.maxScore, 400);
  const { plan } = successful(await call(route, { cookie: admin.cookie, body: { ...body, studentId: learner.json.studentId,
    confirm: true, previewToken: managed.previewToken, expectedRevisions: managed.currentRevisions } }));
  assert.equal(sql.prepare('SELECT MIN(revision) AS n FROM user_subject_plans').get().n, 2);

  const handoutRoute = '/api/plan/lesson-handout/preview';
  const mathLesson = plan.delivery.lessons.find(lesson => lesson.subjectKey === 'math');
  const englishLesson = plan.delivery.lessons.find(lesson => lesson.subjectKey === 'en');
  const lessonBody = { stage: 'senior', subject: 'total', planId: plan.planId, lessonId: mathLesson.lessonId };
  assert.ok(successful(await call(handoutRoute, { cookie: learner.cookie, body: lessonBody })).handout);

  const mathGrant = learner.json.subscriptions.find(grant => grant.allowedSubject === 'math');
  successful(await call('/api/v1/membership/admin/grant', { cookie: admin.cookie, body: {
    studentId: learner.json.studentId, planCode: 'free', replacesSubscriptionId: mathGrant.subscriptionId
  } }));
  assert.equal((await call(handoutRoute, { cookie: learner.cookie, body: lessonBody })).res.status, 404);
  assert.equal((await call(handoutRoute, { cookie: learner.cookie, body: { ...lessonBody, subject: 'math' } })).res.status, 403);
  assert.ok(successful(await call(handoutRoute, { cookie: learner.cookie, body: {
    ...lessonBody, lessonId: englishLesson.lessonId
  } })).handout);
});

test('浏览器提交艺考数学单科表单后显示课次与接口业务提示', async t => {
  const require = createRequire(import.meta.url);
  const bundled = join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'node', 'node_modules', 'playwright');
  let chromium;
  try { ({ chromium } = require(existsSync(bundled) ? bundled : 'playwright')); }
  catch { t.skip('Playwright is unavailable'); return; }
  const executablePath = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, chromium.executablePath(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']
    .find(path => path && existsSync(path));
  if (!executablePath) { t.skip('Chromium is unavailable'); return; }

  t.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-03T04:00:00Z') });
  const { env } = fixture(t);
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage();
  const site = 'https://art.mrxu.uk';
  const requests = [];
  let forceDateError = false;
  await page.route(`${site}/**`, async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === '/') {
      await route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><main></main>' });
      return;
    }
    let postData = request.postData();
    if (url.pathname === '/api/plan/generate') {
      const payload = JSON.parse(postData);
      requests.push(payload);
      if (forceDateError) postData = JSON.stringify({ ...payload, exam_date: '2027-02-30' });
    }
    const response = await worker.fetch(new Request(url, {
      method: request.method(), headers: await request.allHeaders(), body: postData ?? undefined
    }), env);
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await page.goto(site);
  for (const path of ['frontend/services/api-bridge.js', 'frontend/modules/module-dynamic-plan.js']) {
    await page.addScriptTag({ content: read(path) });
  }
  await page.evaluate(async ({ inputPassword }) => {
    const session = await window.MingshiV2Api.login({ account: 'suite-admin', password: inputPassword });
    window.MingshiV2App = { getSession: () => session };
    window.MingshiV2Store = {
      todayShanghaiIso: () => '2026-12-03',
      getSubjectsForStage: () => [
        { key: 'math', label: '数学', maxScore: 150 }, { key: 'en', label: '英语', maxScore: 150 }
      ]
    };
    window.MingshiV2Modules.ModuleDynamicPlan.renderSetup(document.querySelector('main'), {
      stage: 'art_culture', activeScene: 'online_member'
    });
  }, { inputPassword: adminPassword });
  await page.locator('[name=subject]').selectOption({ label: '单科爆破（数学）' });
  await page.locator('[data-dynamic-baseline=math]').fill('40');
  await page.locator('[name=targetScore]').fill('90');
  await page.locator('[name=examDate]').fill('2027-03-01');
  await page.locator('[name=learningAbility]').selectOption('intensive');
  const generate = page.getByRole('button', { name: '测算用时与课次' });
  const responsePromise = page.waitForResponse(`${site}/api/plan/generate`);
  await generate.click();
  const response = await responsePromise;
  assert.equal(response.status(), 200, await response.text());
  assert.deepEqual(requests[0], {
    stage: 'art_culture', scope: 'single_subject', target_subject: 'math', current_score: 40, target_score: 90,
    exam_date: '2027-03-01', ability_level: 'intensive', delivery: true, confirm: false
  });
  const { preview: { delivery } } = await response.json();
  const estimate = page.locator('[data-dynamic-delivery-effort]');
  await estimate.waitFor();
  const totalHours = Math.floor(delivery.requiredMinutes / 60);
  const totalRemainder = delivery.requiredMinutes % 60;
  assert.equal(await estimate.getByRole('heading', { name: '总需用小时数' }).locator('..').locator('strong').textContent(),
    `${totalHours} 小时${totalRemainder ? ` ${totalRemainder} 分钟` : ''}`);
  assert.equal(await estimate.locator('[data-dynamic-required-daily] strong').textContent(), `${delivery.requiredDailyMinutes} 分钟`);
  assert.deepEqual(await estimate.locator('.dyn-delivery-split dt span').allTextContents(),
    ['faceToFaceMinutes', 'soloMinutes', 'closedBookMinutes'].map(key =>
      `${Math.round(delivery.allocation[key] * 100 / delivery.requiredMinutes)}%`));
  assert.match(await estimate.locator('[data-dynamic-lesson-count]').textContent(), new RegExp(`${delivery.lessonCount} 节.*2 小时面授`));

  forceDateError = true;
  const invalidResponsePromise = page.waitForResponse(`${site}/api/plan/generate`);
  await generate.click();
  const invalidResponse = await invalidResponsePromise;
  assert.equal(invalidResponse.status(), 400, await invalidResponse.text());
  const { message } = await invalidResponse.json();
  const status = page.locator('[data-dynamic-status]');
  await status.getByText(message, { exact: true }).waitFor();
});

test('workbench notices follow live assignments, cabinet and expiry with four-role scope', async t => {
  const { call, login, register, sql } = fixture(t);
  const path = '/api/workbench/notices';
  assert.equal((await call(path)).res.status, 401);

  const admin = await login('suite-admin', adminPassword);
  const teacher = await call('/api/admin/accounts', { cookie: admin.cookie, body: {
    role: 'teacher', username: 'notice-teacher', displayName: '授课老师', password, subjectKeys: ['math']
  } });
  successful(teacher);
  const teacherLogin = await login('notice-teacher');
  const studentLogin = await register('student', 'notice-student', { body: { gradeBand: 'senior' } });
  const student = successful(studentLogin);
  const unrelated = await register('student', 'notice-unrelated', { body: { gradeBand: 'senior' } });
  const parent = await register('parent', 'notice-parent');
  successful(await call('/api/parent/bind', { cookie: parent.cookie, body: { bindCode: student.bindCode } }));
  const { id: accountId, student_id: studentId } = sql.prepare('SELECT id,student_id FROM users WHERE username=?')
    .get('notice-student');
  const { id: teacherId } = sql.prepare('SELECT id FROM users WHERE username=?').get('notice-teacher');
  const { student_id: otherStudentId } = sql.prepare('SELECT student_id FROM users WHERE username=?').get('notice-unrelated');

  const now = Date.now();
  const time = new Date(now - 60_000).toISOString();
  const shortly = new Date(now + 3 * 86_400_000 - 60_000).toISOString();
  const later = new Date(now + 15 * 86_400_000).toISOString();
  successful(await call('/api/v1/membership/admin/grant', { cookie: admin.cookie, body: {
    studentId, planCode: 'senior_single', allowed_subjects: ['math', 'en']
  } }));
  const setExpiry = sql.prepare('UPDATE user_subscriptions SET expires_at=? WHERE account_id=? AND allowed_subject=?');
  assert.equal(Number(setExpiry.run(shortly, accountId, 'math').changes), 1);
  assert.equal(Number(setExpiry.run(later, accountId, 'en').changes), 1);

  const addFile = sql.prepare(`INSERT INTO student_file_archives
    (id,student_id,subject,category,title,r2_key,file_ext,file_size,created_by_role,created_at,source,scopes_json)
    VALUES (?,?,?,?,?,?,'docx',100,'teacher',?,'teacher_dispatch',?)`);
  function seedFile(id, learner, subject, category, title, stamp = time) {
    addFile.run(id, learner, subject, category, title, 'test/' + id, stamp, JSON.stringify(['senior:' + subject]));
  }
  const fileId = 'archive_notice_math';
  seedFile(fileId, studentId, 'math', 'lesson_handout', '高中数学函数模型攻坚讲义');
  seedFile('archive_notice_phys', studentId, 'phys', 'lesson_handout', '高中物理专属讲义');
  seedFile('archive_notice_other', otherStudentId, 'math', 'lesson_handout', '无关学员讲义');
  for (let index = 0; index < 14; index++) {
    seedFile(`archive_notice_photo_${index}`, studentId, 'math', 'photo_diagnosis',
      '原卷照片', new Date(now).toISOString());
  }

  sql.prepare(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,assigned_by,created_at)
    VALUES ('assignment-notice',?,?,'math',?,?)`).run(teacherId, accountId, adminId, time);
  sql.prepare("UPDATE users SET user_scene='senior_full' WHERE id=?").run(accountId);
  sql.prepare(`INSERT INTO teacher_help_requests (request_id,student_id,subject_key,node_id)
    VALUES ('request-notice',?,'math','senior_math_c1_i1')`).run(studentId);
  sql.prepare(`INSERT INTO user_subject_plans
    (plan_id,user_id,subject,stage,start_score,target_score,exam_date,daily_minutes,plan_json,started_at,created_at,updated_at)
    VALUES ('plan-notice',?,'math','senior',20,100,'2027-06-07',120,'{}',?,?,?)`).run(studentId, time, time, time);
  const lessonId = 'lesson-notice';
  sql.prepare(`INSERT INTO user_lesson_plans
    (lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json,updated_at)
    VALUES (?,?,'plan-notice','plan-notice','senior','math',1,'2027-01-01','{}',?)`).run(lessonId, studentId, time);

  const notices = async session => successful(await call(path, { cookie: session.cookie }));
  for (const session of [studentLogin, parent]) {
    const { notices: items } = await notices(session);
    assert.deepEqual(items.map(item => item.target), [
      { kind: 'archive', studentId, fileId }, { kind: 'membership', studentId }
    ]);
    assert.match(items[0].message, /新讲义已归档：《高中数学函数模型攻坚讲义》/);
    assert.match(items[1].message, /高中数学单科爆破.*3 天后到期/);
  }
  assert.deepEqual((await notices(unrelated)).notices, []);
  const teacherBefore = await notices(teacherLogin);
  assert.match(teacherBefore.notices[0].message, /1 条新教学派单/);
  assert.deepEqual(teacherBefore.notices[0].target, { kind: 'lesson', studentId, lessonId });
  sql.prepare('INSERT INTO teacher_lesson_notice_reads VALUES (?,?,?)').run(teacherId, lessonId, time);
  assert.deepEqual((await notices(teacherLogin)).notices, []);
  sql.prepare('UPDATE user_lesson_plans SET updated_at=? WHERE lesson_id=?').run(new Date(now).toISOString(), lessonId);
  assert.notEqual((await notices(teacherLogin)).notices[0].id, teacherBefore.notices[0].id);

  const adminNotices = (await notices(admin)).notices;
  assert.deepEqual(adminNotices.map(item => item.target.panel), ['placement', 'dispatch', 'expiry']);
  const { placement } = successful(await call('/api/v1/combat/admin/workbench', { cookie: admin.cookie }));
  assert.equal(adminNotices[0].message.match(/\d+ 名学员/)?.[0], `${placement.length} 名学员`);
  assert.deepEqual(adminNotices.slice(1).map(item => item.message.match(/\d+ 名学员/)?.[0]), ['1 名学员', '1 名学员']);
  assert.equal(adminNotices[2].target.students[0].studentId, studentId);

  // Legacy family activation stores the same expiry on the parent and student rows.
  setExpiry.run(later, accountId, 'math');
  sql.prepare(`UPDATE users SET membership_status='active',membership_expires_at=?
    WHERE id=? OR username='notice-parent'`).run(shortly, accountId);
  const familyExpiry = (await notices(parent)).notices.filter(item => item.target.kind === 'membership');
  assert.deepEqual(familyExpiry.map(item => item.target), [{ kind: 'membership', studentId }]);
});
