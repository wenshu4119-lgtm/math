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
import { defaultTodayShanghaiIso, addDaysIso } from '../art-sprint-engine.mjs';
import { cleanupFixtures } from './helpers/student-cleanup.mjs';
import { artStudyAnchorDate } from '../src/art-study-cycle.mjs';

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
  sql.exec(read('migrations/20261210_art_100d_universal.sql'));
  sql.exec(read('migrations/20261210_art_120d_foundation.sql'));
  sql.exec(read('migrations/20261210_art_closed_quiz.sql'));
  sql.exec(read('migrations/20270104_art_study_progress.sql'));
  sql.exec(read('migrations/20261210_art_recitation_review.sql'));
  sql.exec(read('migrations/20261230_admin_student_settings.sql'));
  sql.exec(read('migrations/20261231_admin_student_access_expiry.sql'));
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
        run: async () => /(?:^\s*SELECT|\bRETURNING)\b/i.test(source) ? { results: sql.prepare(source).all(...args) } :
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
  const env = { DB, RBAC_STRICT_ACCOUNTS: 'true', TRIAL_QUOTA_SECRET: crypto.randomUUID() + crypto.randomUUID(),
    ASSETS: { fetch: async () => new Response('静态工作台') } };
  async function call(path, { body, cookie, accessCode, base = origin, requestOrigin = base,
    method = body === undefined ? 'GET' : 'POST' } = {}) {
    const res = await worker.fetch(new Request(new URL(path, base), {
      method,
      headers: { ...(cookie ? { Cookie: cookie } : {}), ...(accessCode ? { 'X-Paper-Access-Code': accessCode } : {}), ...(body === undefined ? {} : {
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
  const activateArt = account => sql.prepare("UPDATE users SET membership_status='active' WHERE id=?").run(account.json.accountId);
  return { sql, call, login, register, activateArt, env };
}

function successful(result) {
  assert.ok(result.res.ok, result.text);
  assert.equal(result.json?.ok, true, result.text);
  return result.json;
}

test('手机免费注册使用手机号登录并保存年级、高中选科及已验证渠道', async t => {
  const { call, login, sql } = fixture(t);
  sql.exec(read('migrations/20261211_art_referrals.sql'));
  sql.exec(read('migrations/20261211_free_signup_origin.sql'));
  sql.prepare("INSERT INTO referral_channels(id,channel_code,teacher_name,org_name) VALUES('source','T_SIGNUP','老师','验收机构')").run();
  const body = { registrationForm: 'student', role: 'student', password, displayName: '手机验收',
    phone: '19900000000', gradeBand: 'senior', gradeLabel: '高二', subjectKeys: ['math', 'phys'],
    originRef: 't_signup', from: 'art.mrxu.uk', username: 'ignored-username' };
  for (const invalid of [{ displayName: ' ' }, { phone: '1990000000' }, { gradeBand: 'junior' }, { subjectKeys: ['invalid'] }]) {
    assert.equal((await call('/api/auth/register', { body: { ...body, ...invalid } })).res.status, 400);
  }
  const registration = await call('/api/auth/register', { body });
  const account = successful(registration);
  assert.equal(registration.res.status, 201);
  assert.equal(account.redirectTo, '/student');
  assert.match(registration.setCookie[0], /mrxu_session=[a-f0-9]{64}.*HttpOnly/);
  assert.equal(successful(await call('/api/auth/session', { cookie: registration.cookie })).studentId, account.studentId);
  assert.equal(successful(await login(body.phone)).studentId, account.studentId);
  const saved = sql.prepare(`SELECT username,origin_ref,subject_keys_json,grade_label FROM users
    JOIN student_profiles USING(student_id) WHERE student_id=?`).get(account.studentId);
  assert.deepEqual({ ...saved }, { username: body.phone, origin_ref: 'T_SIGNUP', subject_keys_json: '["math","phys"]', grade_label: '高二' });
  assert.equal((await call('/api/auth/register', { body })).res.status, 409);

  sql.prepare("UPDATE referral_channels SET status='disabled' WHERE id='source'").run();
  const fallback = successful(await call('/api/auth/register', { body: { ...body, phone: '19900000001',
    gradeBand: 'art', gradeLabel: '高三', subjectKeys: [] } }));
  assert.equal(sql.prepare('SELECT origin_ref FROM users WHERE student_id=?').get(fallback.studentId).origin_ref, 'art.mrxu.uk');
});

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
  const setStatus = status => call('/api/admin/accounts/status', { cookie: sessions.admin,
    body: { accountId: student.id,status,confirmed:true,reason:'request',
      confirm_name:sql.prepare("SELECT display_name FROM users WHERE id=?").get(student.id).display_name } });
  successful(await setStatus('disabled'));
  assert.equal((await call('/api/auth/session', { cookie: sessions.student })).res.status, 401);
  successful(await setStatus('active'));
  assert.equal((await call('/api/auth/session', { cookie: sessions.student })).res.status, 401);
  successful(await login('suite-student', password));
  assert.equal((await call('/api/parent/bind', { cookie: sessions.parent, body: {}, requestOrigin: 'https://other.example' })).res.status, 403);
});

test('家长端按会话分流，跨域保留登录后的绑定、兑换和周报催签，分享令牌仍只读', async t => {
  const { env, call, register } = fixture(t);
  const parent = await register('parent', 'parent-route');
  const student = await register('student', 'student-route');
  env.ASSETS.fetch = async request => new Response(new URL(request.url).pathname);
  assert.equal((await call('/parent?code=AB1CD2')).text, '/public/parent-learning');
  const signed = await call('/parent?code=AB1CD2&redeem=1', { cookie: parent.cookie });
  assert.equal(signed.text, '/');
  assert.equal(signed.res.headers.get('Referrer-Policy'), 'no-referrer');
  const login = await call('/parent?redeem=1&code=ab1cd2&next=https://example.invalid');
  assert.equal(login.res.headers.get('Location'), origin + '/login?redeem=1&role=parent&code=AB1CD2');
  const auth = await call('/login?role=parent&code=AB1CD2&redeem=1', { cookie: parent.cookie });
  assert.equal(auth.res.headers.get('Location'), origin + '/parent?redeem=1&code=AB1CD2');
  const cross = await call('/parent?sign=weekly&studentId=child-1', { cookie: parent.cookie, base: junior });
  assert.equal(cross.res.headers.get('Location'), origin + '/parent?sign=weekly&studentId=child-1');
  const other = await call('/parent?code=AB1CD2&sign=weekly&studentId=child-1', { cookie: student.cookie });
  assert.equal(other.res.headers.get('Location'), origin + '/student');
  const readOnly = await call('/parent?token=fake&redeem=1&code=AB1CD2', { cookie: parent.cookie });
  assert.equal(readOnly.res.status, 200);
  assert.doesNotMatch(readOnly.text, /data-parent-sign|parent-learning|module-parent-portal|api\/parent\/bind/);
});

test('从孩子链接注册的家长不生成重复学员，确认前没有访问权，绑定后只增加家庭关系', async t => {
  const { sql, call, register } = fixture(t);
  const child = successful(await register('student', 'family-existing-child'));
  const bad = await register('parent', 'family-new-parent', { body: { registrationForm: 'parent-bind', bindCode: '000000' } });
  assert.equal(bad.res.status, 400);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM users WHERE role='parent'").get().n, 0);
  const parent = await register('parent', 'family-new-parent', { body: { registrationForm: 'parent-bind', bindCode: child.bindCode } });
  assert.equal(successful(parent).childCredentials, undefined);
  assert.equal(successful(await call('/api/parent/students', { cookie: parent.cookie })).students.length, 0);
  assert.equal((await call('/api/parent/report?studentId=' + child.studentId, { cookie: parent.cookie })).res.status, 403);
  const link = successful(await call('/api/parent/bind', { cookie: parent.cookie, body: { bindCode: child.bindCode } }));
  assert.equal(link.student.studentId, child.studentId);
  const used = await register('parent', 'family-other-parent', { body: { registrationForm: 'parent-bind', bindCode: child.bindCode } });
  assert.equal(used.res.status, 400);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM users WHERE role='parent'").get().n, 1);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM users WHERE role='student'").get().n, 1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM parent_student_links').get().n, 1);
});

test('艺考旧拍卷与样卷链接单独转发到主站阅读器，普通转介绍留在试学页', async t => {
  const { env, call } = fixture(t);
  const base = 'https://art.mrxu.uk';
  env.ASSETS.fetch = async request => new Response(new URL(request.url).pathname);
  for (const pair of ['report=diag_x.y.z', 'sample=math']) {
    for (const method of ['GET', 'HEAD']) {
      const { res } = await call('/?' + pair + '&ref=A&via=B&track=junior', { base, method });
      assert.equal(res.status, 302);
      assert.equal(res.headers.get('Location'), origin + '/exam-photo-diagnosis?track=art&' + pair);
      assert.equal(res.headers.get('Referrer-Policy'), 'no-referrer');
    }
  }
  assert.match((await call('/?ref=TEST&via=fake', { base })).text, /art-guest-trial/);
});

test('艺考 100 天通过主站账号访问，招生域只跳转并保全旧题库', async t => {
  const { call, sql, register, activateArt } = fixture(t);
  const art = 'https://art.mrxu.uk';
  const prefix = '/api/v1/art-100d/';
  sql.exec(`INSERT INTO question_bank (q_id,stage,subject_key,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig)
    VALUES ('art100d_legacy_q','senior','en','基础','填空','题干','答案','讲解','原题指纹','语义指纹');
    INSERT INTO knowledge_base (kb_id,subject_key,node_id,category,title,plain_definition,textbook_ref,formula_or_template,trap_comparison)
    VALUES ('art100d_legacy_k','en','senior_en','卡片','标题','释义','教材','表达','[]');
    INSERT INTO art_recitation_bank (item_id,subject_key,category,title,content_text,content_hash)
    VALUES ('art100d_legacy_r','en','英语','回忆','旧背诵','旧背诵指纹');`);
  const legacyRows = () => ['question_bank', 'knowledge_base', 'art_recitation_bank', 'recitation_items']
    .map(table => sql.prepare('SELECT * FROM ' + table).all());
  const baseline = legacyRows();
  sql.exec(read('migrations/20261210_art_100d_universal.sql'));
  assert.deepEqual(legacyRows(), baseline);
  const artStudent = await register('student', 'art100d-eligible', { body: { gradeBand: 'art' } });
  assert.ok(artStudent.cookie, artStudent.text);
  const otherStudent = await register('student', 'art100d-other', { body: { gradeBand: 'senior' } });
  assert.ok(otherStudent.cookie, otherStudent.text);
  const parent = await register('parent', 'art100d-parent', { body: { gradeBand: 'art' } });
  assert.ok(parent.cookie, parent.text);
  const asArt = { cookie: artStudent.cookie };
  const oldApi = await call(prefix + 'calendar', { base: art, cookie: artStudent.cookie });
  assert.equal(oldApi.res.status, 302);
  assert.equal(oldApi.res.headers.get('Location'), origin + prefix + 'calendar');
  for (const route of ['view=handouts','view=report','task=first-practice','library=qbank&band=senior&qid=mock-09']) {
    assert.equal((await call('/student?'+route+'&next=https%3A%2F%2Finvalid.local')).res.headers.get('location'),origin+'/login?'+route);
    assert.equal((await call('/login?'+route, asArt)).res.headers.get('location'),origin+'/student?'+route);
  }
  const oldLogin = await call('/login?task=art-100d', { base: art, cookie: artStudent.cookie });
  assert.equal(oldLogin.res.headers.get('Location'), origin + '/login?task=art-100d');
  for (const task of ['art-100d', 'art-120d', 'art-weekly']) {
    assert.equal((await call('/login?task=' + task, asArt)).res.headers.get('Location'), origin + '/student?task=' + task);
    assert.equal((await call('/student?task=' + task)).res.headers.get('Location'), origin + '/login?task=' + task);
  }
  assert.equal((await call(prefix + 'calendar')).res.status, 401);
  assert.equal((await call(prefix + 'calendar', { cookie: parent.cookie })).res.status, 403);
  assert.equal((await call(prefix + 'calendar', { cookie: otherStudent.cookie })).json.error, 'art_scene_required');
  assert.equal((await call(prefix + 'enroll', { ...asArt, body: {} })).json.error, 'art_scene_required');
  activateArt(artStudent);
  assert.equal((await call(prefix + 'enroll', { ...asArt, body: {} })).json.error, 'curriculum_unavailable');

  sql.exec(`WITH RECURSIVE days(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM days WHERE n < 100),
    subjects(k) AS (VALUES ('cn'),('math'),('en'),('hist'),('geo'),('politics'))
    INSERT INTO art_100d_items (item_id,subject_key,day_index,sequence,teacher_recite_content,student_test_content,answers,answer_mode)
    SELECT subjects.k || '-' || days.n, subjects.k, days.n, days.n, '标准答案', '{{blank}}', '["标准答案"]', 'auto'
    FROM days CROSS JOIN subjects;`);
  const readCalendar = await call(prefix + 'calendar', asArt);
  assert.equal(readCalendar.json.active, false);
  const activation = await call(prefix + 'enroll', { ...asArt, body: {} });
  assert.ok(activation.res.ok, activation.text);
  assert.equal(activation.json.calendar.length, 140);
  assert.equal(activation.json.subjects.length, 6);
  // Keep the study day and grading test open even when this suite runs on Monday.
  const firstStudyDate = Date.parse(activation.json.calendar[0].date + 'T04:00:00Z');
  let activeToday = firstStudyDate;
  t.mock.method(Date, 'now', () => activeToday);
  for (const n of [1, 50, 100]) {
    activeToday = Date.parse(activation.json.calendar.find(entry => entry.dayIndex === n).date + 'T04:00:00Z');
    const teacher = await call(prefix + 'day?day=' + n + '&stage=recite', asArt);
    const student = await call(prefix + 'day?day=' + n + '&stage=test', { cookie: artStudent.cookie });
    assert.equal(teacher.json.subjects[0].items[0].content, '标准答案');
    assert.equal(teacher.json.subjects[0].items[0].frontContent, '{{blank}}');
    assert.deepEqual(teacher.json.subjects[0].items[0].frontImages, []);
    assert.equal(student.json.subjects[0].items[0].content, '{{blank}}');
    assert.equal(teacher.json.subjects[0].items[0].id, student.json.subjects[0].items[0].id);
    assert.equal(student.json.subjects[0].progress.light, 'pending');
    assert.doesNotMatch(student.text, /标准答案|highlights|frontContent|frontImages/);
  }
  activeToday = firstStudyDate;

  const closed = await call('/api/art/100d/quiz?day=1&subject=cn', asArt);
  assert.equal(closed.res.status, 200, closed.text);
  assert.equal(closed.json.items.length, 1);
  assert.doesNotMatch(closed.text, /标准答案|teacherContent|analysis|answers/);
  assert.match(closed.res.headers.get('Cache-Control'), /no-store/);
  assert.equal((await call(prefix + 'day?day=1&stage=recite', asArt)).res.status, 409);
  assert.equal((await call('/api/art/100d/quiz/abandon', {
    ...asArt, body: { attemptId: closed.json.attemptId }
  })).res.status, 200);

  const worksheet = await call(prefix + 'day?day=1&stage=test', asArt);
  assert.equal((await call(prefix + 'grade', { ...asArt, body: { dayIndex: 1, subjectKey: 'cn', wrongIds: [] } })).res.status, 403);
  for (const subject of worksheet.json.subjects) {
    const quiz = await call(prefix + 'quiz?day=1&subject=' + subject.key, asArt);
    assert.ok(quiz.res.ok, quiz.text);
    const grade = await call(prefix + 'submit', { ...asArt, body: { attemptId: quiz.json.attemptId,
      answers: Object.fromEntries(quiz.json.items.map(item => [item.id, ['标准答案']])) } });
    assert.ok(grade.res.ok, grade.text);
    assert.equal(grade.json.light, 'green');
    assert.equal(grade.json.items[0].teacherContent, '标准答案');
  }
  assert.equal((await call(prefix + 'calendar', { cookie: artStudent.cookie })).json.calendar[0].sealed, true);
  const secondArt = await register('student', 'art100d-eligible-2', { body: { gradeBand: 'art' } });
  activateArt(secondArt);
  const other = await call(prefix + 'enroll', { cookie: secondArt.cookie, body: {} });
  assert.ok(other.res.ok, other.text);
  assert.equal(other.json.calendar[0].sealed, false);
  assert.deepEqual(other.json.subjects, activation.json.subjects);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_student_profiles').get().n, 0);
  assert.deepEqual(legacyRows(), baseline);
});

test('艺考基础题由主站会话自动挂载，发布前隐藏并与 100 天课程隔离', async t => {
  const { call, sql, register, activateArt } = fixture(t);
  const course = '/api/v1/art-120d/';
  const art = await register('student', 'art120d-main', { body: { gradeBand: 'art' } });
  const senior = await register('student', 'art120d-senior', { body: { gradeBand: 'senior' } });
  const main = { cookie: art.cookie };
  sql.exec(read('migrations/20261210_art_120d_foundation.sql'));
  assert.equal((await call(course + 'calendar', main)).res.status, 403);
  activateArt(art);
  assert.equal((await call(course + 'calendar', main)).res.status, 503);
  assert.equal((await call(course + 'calendar')).res.status, 401);
  assert.equal((await call(course + 'calendar', { cookie: senior.cookie })).res.status, 403);
  assert.equal(sql.prepare('SELECT COUNT(*) FROM art_120d_enrollments').get()['COUNT(*)'], 0);

  sql.exec(`WITH RECURSIVE days(n) AS (SELECT 1 UNION ALL SELECT n + 1 FROM days WHERE n < 120),
    subjects(k) AS (VALUES ('cn'),('math'),('en'),('physics'),('chemistry'),('biology'),('hist'),('politics'))
    INSERT INTO art_120d_questions (question_id,subject_key,day_index,sequence,stem,answer,grading_mode)
    SELECT 'foundation-' || k || '-' || n, k, n, n, '基础练习', '参考答案', 'exact' FROM days CROSS JOIN subjects;
    INSERT INTO art_120d_release (id,question_count,subject_day_count) VALUES (1,960,960);`);
  const calendar = await call(course + 'calendar', main);
  assert.equal(calendar.res.status, 200, calendar.text);
  assert.equal(calendar.json.calendar.filter(entry => entry.dayIndex).length, 120);
  assert.equal(calendar.json.calendar.filter(entry => entry.rest).length, 20);
  const trainingDay = await call(course + 'day?day=60', main);
  assert.equal(trainingDay.res.status, 200, trainingDay.text);
  assert.equal(trainingDay.json.subjects.length, 8);
  assert.doesNotMatch(trainingDay.text, /参考答案/);
  const oldOrigin = await call(course + 'day?day=60', { base: 'https://art.mrxu.uk', cookie: art.cookie });
  assert.equal(oldOrigin.res.status, 302);
  assert.equal(oldOrigin.res.headers.get('Location'), origin + course + 'day?day=60');
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_120d_enrollments').get().n, 1);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_100d_items').get().n, 0);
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
  assert.match(result.student.familyBindCode, /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{6}$/);
  assert.equal(result.familyBindCode, result.student.familyBindCode);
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

test('家庭绑定码随建档生成，只有管理员可重置，旧码不可复用且正式家长绑定保留', async t => {
  const { call, login, register, sql, env } = fixture(t);
  sql.exec(read('migrations/20261210_art_parent_reports.sql'));
  sql.exec(read('migrations/20261228_family_binding_rotation.sql'));
  env.PARENT_REPORT_LINK_SECRET = 'test-family-binding-signing-key-only-2026';
  const admin = await login('suite-admin', adminPassword);
  const { student } = successful(await call('/api/admin/accounts/enroll', { cookie: admin.cookie, body: {
    gradeBand: 'senior', student: { username: 'binding-child', displayName: '绑定码学员', password },
    parent: { username: 'binding-parent', displayName: '绑定码家长', password }
  } }));
  const parent = await login('binding-parent');
  const child = await login('binding-child');
  const bearer = await call('/api/parent/art-bind', { body: { code: student.familyBindCode } });
  successful(bearer);
  assert.ok(bearer.cookie);
  assert.equal((await call('/api/parent/art-report', { cookie: bearer.cookie })).res.status, 200);
  const reset = '/api/admin/accounts/reset-family-bind-code';
  const body = { accountId: student.accountId };
  assert.equal((await call(reset, { body })).res.status, 401);
  assert.equal((await call(reset, { body, cookie: child.cookie })).res.status, 403);
  assert.equal((await call(reset, { body, cookie: parent.cookie })).res.status, 403);
  assert.equal((await call(reset, { body, cookie: admin.cookie, requestOrigin: 'https://unrelated.invalid' })).res.status, 403);
  const rotated = await call(reset, { body, cookie: admin.cookie });
  assert.equal(rotated.res.headers.get('cache-control'), 'private, no-store');
  const nextCode = successful(rotated).familyBindCode;
  assert.match(nextCode, /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{6}$/);
  assert.notEqual(nextCode, student.familyBindCode);
  assert.equal((await call('/api/parent/art-report', { cookie: bearer.cookie })).res.status, 401);
  assert.equal((await call('/api/parent/art-bind', { body: { code: student.familyBindCode } })).res.status, 401);
  assert.equal((await call('/api/parent/bind', { cookie: parent.cookie, body: { bindCode: student.familyBindCode } })).res.status, 404);
  assert.equal((await call('/api/parent/bind', { cookie: parent.cookie, body: { bindCode: nextCode } })).res.status, 200);
  assert.equal((await call('/api/parent/art-bind', { body: { code: nextCode } })).res.status, 200);
  const family = successful(await call('/api/parent/students', { cookie: parent.cookie }));
  assert.deepEqual(family.students.map(row => row.studentId), [student.studentId]);
  assert.equal(family.students[0].familyBindCode, undefined);
  const self = await call('/api/student/bind-code', { cookie: child.cookie });
  assert.equal(self.res.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(successful(self), { ok: true, bindCode: nextCode, familyBindCode: nextCode, alreadyLinked: true });
  const accounts = await call('/api/admin/accounts?query=binding-child', { cookie: admin.cookie });
  assert.equal(accounts.res.headers.get('cache-control'), 'private, no-store');
  assert.equal(successful(accounts).accounts[0].familyBindCode, nextCode);
  const profiles = successful(await call('/api/v1/combat/admin/users?q=' + encodeURIComponent('绑定码学员'), { cookie: admin.cookie }));
  assert.equal(profiles.users[0].accountId, student.accountId);
  assert.equal(profiles.users[0].familyBindCode, nextCode);
  assert.equal(sql.prepare('SELECT bind_code FROM parent_student_links WHERE student_id=?').get(student.accountId).bind_code, student.familyBindCode);
  assert.throws(() => sql.prepare('UPDATE users SET bind_code=? WHERE id=?').run(student.familyBindCode, student.accountId), /family_bind_code_reserved/);
  assert.equal(sql.prepare('SELECT bind_code FROM family_retired_bind_codes').get().bind_code, student.familyBindCode);
  assert.equal(sql.prepare("SELECT target_id FROM account_audit_log WHERE action='family_bind_code_reset'").get().target_id, student.accountId);

  const oldAccount = await register('student', 'binding-old-no-code');
  const legacyId = successful(oldAccount).accountId;
  sql.prepare('UPDATE users SET bind_code=NULL WHERE id=?').run(legacyId);
  const generated = successful(await call(reset, { body: { accountId: legacyId }, cookie: admin.cookie })).familyBindCode;
  assert.match(generated, /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{6}$/);

  const sharedView = { body: { ...body, expectedFamilyBindCode: nextCode }, cookie: admin.cookie };
  const concurrent = await Promise.all([call(reset, sharedView), call(reset, sharedView)]);
  assert.deepEqual(concurrent.map(result => result.res.status).sort(), [200,409]);
  const committed = successful(concurrent.find(result => result.res.ok)).familyBindCode;
  assert.equal(sql.prepare('SELECT bind_code FROM users WHERE id=?').get(student.accountId).bind_code, committed);
  assert.equal(sql.prepare('SELECT bind_code FROM family_retired_bind_codes WHERE bind_code=?').get(nextCode).bind_code, nextCode);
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
  const makeCode = () => call('/api/v1/membership/admin/codes', { cookie: admin.cookie, body: {
    kind: 'family', planName: '学期靶向消灯卡', durationDays: 30, count: 1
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

test('统一会员台只读旧台账、保留旧码核销并可签发和作废三种新码', async t => {
  const { env, call, login, register, sql } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  const student = await register('student', 'family-code-archive', { body: { gradeBand: 'senior' } });
  const request = (path, body) => call(path, { cookie: admin.cookie, body });
  const center = '/api/v1/membership/admin';
  const legacy = '/api/admin/activation-codes';
  for (const path of [legacy, legacy + '/revoke']) assert.equal((await request(path, {})).res.status, 410);
  const { createActivationCodes } = await import('../unified-account-store.mjs');
  const original = await createActivationCodes(env.DB, { role: 'admin', accountId: adminId, sessionAccount: true },
    { count: 1, durationDays: 30, planName: '历史家庭卡' });
  const issued = [];
  for (const details of [
    { kind: 'family', planName: '家庭权益', durationDays: 30 }, { kind: 'plan', planCode: 'senior_single', allowedSubject: 'math' },
    { kind: 'access', planLevel: 'camp_member', userScene: 'art_full', subjectKeys: ['math'] }
  ]) issued.push(successful(await request(center + '/codes', details)).codes[0]);
  assert.deepEqual(issued.map(code => code.split('-')[0]), ['MX','KDXD','MXU']);
  const data = successful(await request(center));
  assert.equal(data.codes.length, 4);
  const older = data.codes.find(code => code.readOnly);
  assert.equal(older.plan_name, '历史家庭卡');
  assert.equal((await request(center + '/revoke', { codeId: older.code_id })).res.status, 409);
  assert.equal(successful(await request(legacy)).codes.length, 1);
  for (const code of issued.concat(original.codes)) assert.equal(JSON.stringify(data.codes).includes(code), false);
  for (const row of data.codes.filter(code => !code.readOnly)) {
    successful(await request(center + '/revoke', { codeId: row.code_id }));
    assert.equal((await request(center + '/revoke', { codeId: row.code_id })).res.status, 409);
  }
  assert.equal(successful(await request(center + '?codeStatus=revoked')).codes.length, 3);
  assert.equal(sql.prepare("SELECT count(*) n FROM member_activation_codes WHERE status='revoked'").get().n, 1);
  assert.equal((await call('/api/membership/activate', { cookie: student.cookie, body: { code: issued[0] } })).res.status, 409);
  successful(await call('/api/membership/activate', { cookie: student.cookie, body: { code: original.codes[0] } }));
});

test('统一登录只有账号和密码，公开文案合规，英文学科题型只含笔试', () => {
  const html = read('index.html');
  const login = html.match(/<dialog\b[^>]*id="authModalBackdrop"[\s\S]*?<\/dialog>/i)?.[0];
  assert.ok(login, '登录弹窗应存在');
  assert.equal([...login.matchAll(/<form\b/gi)].length, 1);
  assert.deepEqual([...login.matchAll(/<input\b[^>]+name="([^"]+)"/gi)].map(match => match[1]).sort(), ['identifier', 'password']);
  assert.doesNotMatch(login, /<select\b|name="role"|专属访问码/);
  assert.doesNotMatch(html, /accessCodeLogin|data-account-legacy/);
  const published = ['index.html', 'tests/prototype-archive/app.js', 'tests/prototype-archive/art-sprint-ui.js', 'public/enrollment/index.html', 'public/enrollment/enrollment.js',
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
    const catalog = successful(await call('/api/public/enrollment/catalog?subjectKey=math&track=' + subdomain, {
      base: subdomain === 'art' ? origin : 'https://senior.mrxu.uk'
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
  assert.match(student.familyBindCode, /^(?=.*[A-Z])(?=.*\d)[A-Z0-9]{6}$/);
  assert.equal(created.familyBindCode, student.familyBindCode);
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
  assert.equal(roster.students[0].familyBindCode, student.familyBindCode);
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

test('管理员修改艺考学员资料，更新周历与选科，保留成绩及打卡日期', async t => {
  const { sql, call, login, env } = fixture(t);
  env.MRXU_ADMIN_CODE = 'test-local-admin-secret';
  sql.exec(read('migrations/20261227_art_gaokao_weekly.sql'));
  const admin = await login('suite-admin', adminPassword);
  const oldSubjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];
  const { student } = successful(await call('/api/admin/students/direct-grant', { cookie: admin.cookie, body: {
    student_name: '艺考资料回归', username: 'art-profile-regression', password, band: 'art', study_mode: 'art_full',
    plan_code: 'sprint_vip', allowed_subjects: oldSubjects, valid_days: 120, current_score: 308, target_score: 418,
    remark: '原始备注'
  } }));
  const path = `/api/admin/students/${student.studentId}`;
  const learner = await login('art-profile-regression');
  assert.equal((await call(path)).res.status, 401);
  assert.equal((await call(path, { cookie: learner.cookie, method: 'PUT', body: { name: '越权' } })).res.status, 403);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'PUT', body: { name: '越权' }, requestOrigin: junior })).res.status, 403);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'PUT', body: { subject_keys: {} } })).res.status, 400);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'PUT', body: { start_date: '2026-02-30' } })).res.status, 400);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'PUT', body: { access_code_expires_at: '2026-02-30' } })).res.status, 400);

  const today = defaultTodayShanghaiIso();
  const thisWeek = artStudyAnchorDate(today);
  for (const table of ['art_100d_enrollments', 'art_120d_enrollments']) {
    sql.prepare(`INSERT INTO ${table}(student_id,start_date) VALUES (?,?)`).run(student.studentId, thisWeek);
  }
  sql.prepare(`INSERT INTO art_100d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES (?,1,'hist',1,'[]','green',?,?)`).run(student.studentId, thisWeek, thisWeek);
  sql.prepare(`INSERT INTO art_120d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on,review_open_on,submission_hash)
    VALUES (?,1,'hist',1,'[]','green',?,?,?,?)`).run(student.studentId, thisWeek, thisWeek, thisWeek, 'a'.repeat(64));
  sql.exec(`INSERT INTO art_120d_release(id,question_count,subject_day_count) VALUES(1,120,120);
    INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,stem,answer,grading_mode)
    VALUES('hist-edit','hist',1,1,'历史测试','A','choice'),('phys-edit','physics',1,1,'物理测试','A','choice');`);
  const before = successful(await call(path, { accessCode: env.MRXU_ADMIN_CODE })).student;
  assert.equal(before.note, '原始备注');
  assert.equal(before.checkin_days, 1);
  assert.equal(before.cycle.week, 1);
  assert.deepEqual(before.subject_keys, oldSubjects);
  const subjects = ['cn', 'math', 'en', 'phys', 'chem', 'bio'];
  const newStart = addDaysIso(thisWeek, -13);
  const newExpiry = addDaysIso(today, 60);
  const newCodeExpiry = addDaysIso(today, 1);
  const edit = await call(path, { accessCode: env.MRXU_ADMIN_CODE, method: 'PUT', body: {
    name: '艺考资料已改', note: '更正备注', subject_keys: subjects, start_date: newStart,
    baseline_score: 320, target_score: 455, regenerate_access_code: true, expires_at: newExpiry, access_code_expires_at: newCodeExpiry
  } });
  assert.match(edit.res.headers.get('Cache-Control'), /no-store/);
  const saved = successful(edit).student;
  assert.equal(saved.name, '艺考资料已改');
  assert.equal(saved.start_date, newStart);
  assert.equal(saved.cycle.startDate, addDaysIso(thisWeek, -14));
  assert.equal(saved.cycle.week, 3);
  assert.equal(saved.cycle.currentLearningDay, before.cycle.currentLearningDay + 12);
  assert.equal(saved.checkin_days, 1);
  assert.equal(saved.baseline_score, 320);
  assert.equal(saved.target_score, 455);
  assert.equal(saved.expires_at, newExpiry);
  assert.equal(saved.access_code_expires_at, newCodeExpiry);
  assert.deepEqual(saved.subject_keys, subjects);
  const codeLogin = await login('art-profile-regression', saved.access_code);
  assert.equal(codeLogin.res.status, 200, codeLogin.text);
  assert.equal(sql.prepare('SELECT expires_at FROM account_sessions WHERE account_id=? AND managed_student_code=1').get(student.accountId).expires_at,
    `${newCodeExpiry}T15:59:59.999Z`);
  assert.deepEqual(new Set(codeLogin.json.subscriptions.map(grant => grant.allowedSubject)), new Set(subjects));
  assert.equal(successful(await call(path, { cookie: admin.cookie })).student.access_code, null);
  const hundredCalendar = await call('/api/v1/art-100d/calendar', { cookie: learner.cookie });
  assert.equal(hundredCalendar.res.status, 200);
  const hundred = hundredCalendar.json;
  assert.deepEqual(hundred.subjects.map(subject => subject.key), ['cn', 'math', 'en']);
  const basicsCalendar = await call('/api/v1/art-120d/calendar', { cookie: learner.cookie });
  assert.equal(basicsCalendar.res.status, 200);
  const basics = basicsCalendar.json;
  assert.deepEqual(basics.subjects.map(subject => subject.key), ['cn', 'math', 'en', 'physics', 'chemistry', 'biology']);
  assert.equal(basics.startDate, hundred.startDate);
  const weeklyCalendar = await call('/api/v1/art-gaokao-weekly/calendar', { cookie: learner.cookie });
  assert.equal(weeklyCalendar.res.status, 200);
  const weekly = weeklyCalendar.json;
  assert.deepEqual(weekly.subjects.map(subject => subject.subjectKey), subjects);
  const savedCheckin = sql.prepare('SELECT * FROM art_100d_progress WHERE student_id=?').get(student.studentId);
  assert.equal(savedCheckin.graded_on, thisWeek);
  assert.equal(savedCheckin.light, 'green');
  const rotate = await call(path, { cookie: admin.cookie, method: 'PUT', body: { access_code: 'Manual-edit-code-2026' } });
  assert.equal(rotate.res.status, 200, rotate.text);
  assert.equal((await login('art-profile-regression', saved.access_code)).res.status, 401);
  assert.equal((await call('/api/auth/session', { cookie: codeLogin.cookie })).res.status, 401);
  const currentCode = await login('art-profile-regression', 'Manual-edit-code-2026');
  assert.equal(currentCode.res.status, 200);
  const expired = successful(await call(path, { cookie: admin.cookie, method: 'PUT', body: {
    access_code_expires_at: addDaysIso(today, -1)
  } })).student;
  assert.equal(expired.expires_at, newExpiry);
  assert.equal((await call('/api/auth/session', { cookie: currentCode.cookie })).res.status, 401);
  assert.equal((await call('/api/auth/session', { cookie: learner.cookie })).res.status, 200);
  assert.equal((await login('art-profile-regression', 'Manual-edit-code-2026')).res.status, 401);
  assert.equal(successful(await call(path, { cookie: admin.cookie, method: 'PUT', body: {
    access_code_expires_at: null
  } })).student.access_code_expires_at, null);
  assert.equal((await login('art-profile-regression', 'Manual-edit-code-2026')).res.status, 200);
  const confirmed = { confirm_name:saved.name,reason:'request',confirmed:true };
  const old = await call('/api/v1/cloud/student?studentId=' + student.studentId,
    { cookie: admin.cookie, method: 'DELETE', body: {} });
  assert.equal(old.res.status, 410);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'DELETE', body: confirmed })).res.status, 503);
  Object.assign(env, cleanupFixtures(t).env);
  assert.equal((await call(path, { cookie: learner.cookie, method: 'DELETE', body: confirmed })).res.status, 403);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'DELETE', body: confirmed, requestOrigin: junior })).res.status, 403);
  assert.equal((await call(path, { cookie: admin.cookie, method: 'DELETE', body: { confirm_name: '错误姓名' } })).res.status, 400);
  assert.equal(successful(await call(path, { cookie: admin.cookie, method: 'DELETE', body: confirmed })).student_id, student.studentId);
  assert.equal((await call('/api/auth/session', { cookie: learner.cookie })).res.status, 401);
});

test('legacy member and managed access codes share the separate lifetime without changing paid access dates', async t => {
  const { sql, call, login } = fixture(t);
  const admin = await login('suite-admin', adminPassword);
  const id = 'stu_legacy_code_expiry';
  const original = 'MXU-TEST-KEEP-2701';
  const replacement = 'MXU-TEST-EDIT-2702';
  const today = defaultTodayShanghaiIso();
  const valid = addDaysIso(today, 3);
  const expired = addDaysIso(today, -1);
  const entitlement = addDaysIso(today, 30) + 'T16:00:00Z';
  sql.prepare(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province,expire_at)
    VALUES(?, '旧版访问码学员', 'senior', '高三', 'graduation_sprint', '湖北', ?)`).run(id, entitlement);
  sql.prepare(`INSERT INTO member_activation_codes(code,status,redeemed_by_student_id) VALUES(?, 'redeemed', ?)`).run(original, id);
  const profile = `/api/admin/students/${id}`;
  const change = (body) => call(profile, { cookie: admin.cookie, method: 'PUT', body });
  const verify = (accessCode) => call('/api/v1/auth/verify', { body: { accessCode, role: 'student' } });
  assert.equal((await verify(original)).res.status, 200);
  assert.equal(successful(await change({ access_code_expires_at: expired })).student.access_code_expires_at, expired);
  assert.equal((await verify(original)).res.status, 401);
  assert.equal((await change({ access_code: replacement, access_code_expires_at: valid })).res.status, 200);
  assert.equal((await verify(replacement)).res.status, 200);
  assert.equal((await verify(original)).res.status, 401);
  assert.equal((await change({ access_code_expires_at: expired })).res.status, 200);
  assert.equal((await verify(replacement)).res.status, 401);
  assert.equal(sql.prepare('SELECT expire_at FROM student_profiles WHERE student_id=?').get(id).expire_at, entitlement);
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
  const site = 'https://mrxu.uk';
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

test('管理员改密验证旧密码、更新本次 Cookie、撤销其他设备并原子记录审计', async t => {
  const { call, login, sql } = fixture(t);
  const [first, other] = await Promise.all([login('suite-admin',adminPassword),login('suite-admin',adminPassword)]);
  const change = (body, cookie=first.cookie) => call('/api/admin/password',{cookie,body});
  const next = 'NewPwd73';
  for (const bad of ['12345678','password','Passw12','1A'+'文'.repeat(90)]) {
    const rejected = await change({currentPassword:adminPassword,newPassword:bad});
    assert.equal(rejected.json.error,'invalid_password');
  }
  assert.equal((await change({currentPassword:'wrong',newPassword:next})).json.error,'current_password_required');
  assert.equal((await change({currentPassword:adminPassword,newPassword:next,confirmPassword:next+'x'})).json.error,'password_mismatch');
  assert.equal((await call('/api/admin/accounts/reset-password',{cookie:first.cookie,body:{accountId:adminId,newPassword:next}})).res.status,403);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM account_sessions').get().n,2);
  const results = await Promise.all([first,other].map(v=>change({currentPassword:adminPassword,newPassword:next,confirmPassword:next},v.cookie)));
  const ok = results.filter(v=>v.res.ok);
  assert.equal(ok.length,1);
  assert.match(ok[0].setCookie[0],/HttpOnly.*SameSite=Lax.*Secure/);
  assert.deepEqual(ok[0].json,{ok:true});
  assert.match(ok[0].res.headers.get('Cache-Control'),/no-store/);
  for (const {cookie} of [first,other]) assert.equal((await call('/api/auth/session',{cookie})).res.status,401);
  successful(await call('/api/auth/session',{cookie:ok[0].cookie}));
  assert.equal((await login('suite-admin',adminPassword)).res.status,401);
  successful(await login('suite-admin',next));
  const rows=sql.prepare('SELECT action,actor_id,target_id FROM account_audit_log').all();
  assert.deepEqual(rows.map(r=>[r.action,r.actor_id,r.target_id]),[['password_changed',adminId,adminId]]);
});

test('重置学生、教师、家长及直属子管理员密码，禁止反向越权，旧密码与 Cookie 失效', async t => {
  const { call, login, register, sql } = fixture(t);
  const admin = await login('suite-admin',adminPassword);
  const setup = async (name,role) => {
    const result = await register('student',name);
    successful(result);
    const id=result.json.accountId;
    sql.prepare('UPDATE users SET role=?,created_by=? WHERE id=?').run(role,adminId,id);
    return id;
  };
  const reset = (cookie,accountId,newPassword) => call('/api/admin/accounts/reset-password',{cookie,body:{accountId,newPassword}});
  for (const role of ['student','teacher','parent','admin']) {
    const username = 'reset-'+role;
    const accountId = await setup(username,role);
    const old=await login(username);
    successful(old);
    assert.equal((await reset(old.cookie,adminId,'Strong19')).res.status,403);
    const fresh='ResetPwd9'+role;
    assert.equal((await reset(admin.cookie,accountId,'abcdefgh')).res.status,400);
    assert.equal((await reset(admin.cookie,accountId,password)).res.status,400);
    assert.deepEqual(successful(await reset(admin.cookie,accountId,fresh)),{ok:true});
    assert.equal((await call('/api/auth/session',{cookie:old.cookie})).res.status,401);
    assert.equal((await login(username)).res.status,401);
    successful(await login(username,fresh));
  }
  assert.equal(sql.prepare("SELECT count(*) AS n FROM account_audit_log WHERE action='password_reset'").get().n,4);
  successful(await call('/api/auth/session',{cookie:admin.cookie}));
});

test('失效 Cookie 进入教务登录保留角色，注册和改密共用八位字母数字规则',async t=>{
  const {call,register}=fixture(t);
  for (const cookie of ['mrxu_session=bad','mrxu_session='+'a'.repeat(64)]) {
    const result=await call('/admin',{cookie});
    assert.equal(result.res.headers.get('location'),origin+'/login?role=admin');
  }
  for (const value of ['12345678','abcdefgh','abc1234']) assert.equal((await register('student','short-test',{body:{password:value}})).json.error,'invalid_password');
  successful(await register('student','short-test',{body:{password:'Test1234'}}));
});


test('摸底预约带入、同人查重、多科一次派师、换师预览和排课端名单同步',async t=>{
  const {sql,login,call}=fixture(t);
  const {cookie}=await login('suite-admin',adminPassword);
  const exec=async(path,body)=>successful(await call('/api/admin/'+path,{cookie,...(body?{body}:{})}));
  sql.exec(read('migrations/20261221_enrollment_quick_assessment.sql'));
  sql.exec(`INSERT INTO enrollment_quick_assessments(assessment_id,track,subject_key,origin_host,answer_hash,report_json,contact_name,contact_phone,booked_at)
    VALUES ('demo-source','senior','math','senior.mrxu.uk','hash','{}','转入同学','13900000001',datetime('now'))`);
  const lead=(await exec('intake?sourceKey=quick%3Ademo-source')).source;
  assert.equal(lead.name,'转入同学');assert.deepEqual(lead.subjects,['math']);assert.ok(!Object.hasOwn(lead,'phone'));
  const teach=async(username,subject)=>(await exec('accounts',{role:'teacher',username,displayName:'同名老师',password,subjectKeys:[subject]})).account.accountId;
  const a=await teach('math-intake','math'),b=await teach('en-intake','en'),c=await teach('math-next','math');
  const base={username:'linked-learner',student_name:lead.name,password,band:'senior',study_mode:'senior_burst',
    current_score:50,target_score:75,plan_code:'senior_single',allowed_subjects:['en','math'],valid_days:60,
    teachersBySubject:{math:a,en:b},sourceKey:lead.key};
  const direct='/api/admin/students/direct-grant';
  assert.equal((await call(direct,{cookie,body:{...base,teachersBySubject:{math:b,en:a}}})).res.status,400);
  assert.equal(sql.prepare("SELECT COUNT(*) n FROM users WHERE username='linked-learner'").get().n,0);
  const {student,teacherAssignments}=await exec('students/direct-grant',base);
  assert.equal(teacherAssignments.length,2);
  assert.equal((await call(direct,{cookie,body:{...base,username:'second-record',distinctPerson:true}})).res.status,409);
  const matches=(await exec('intake?sourceKey=quick%3Ademo-source')).matches;
  assert.equal(matches[0].reason,'linked');assert.equal(matches[0].studentId,student.studentId);
  const people=(await exec('accounts?role=teacher&teaches=math&schedule=1&query='+a.slice(-6))).accounts;
  assert.equal(people[0].accountId,a);
  assert.equal(people[0].assignmentCount,1);assert.equal(people[0].weekLoad,0);
  const plan=sql.prepare("SELECT plan_id FROM user_subject_plans WHERE user_id=? AND subject='math'").get(student.studentId);
  sql.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json)
    VALUES('manual-booking',?,?,'fixture','senior','math',799,'2026-12-11','{}')`).run(student.studentId,plan.plan_id);
  const booking=async data=>call('/api/v1/combat/admin/lesson-reservations',{cookie,body:{studentId:student.studentId,...data}});
  const register=successful(await booking({action:'register'}));
  assert.deepEqual(register.assignments.map(a=>a.subjectKey).sort(),['en','math']);
  const slot={action:'save',lessonId:'manual-booking',teacherId:a,startTime:'16:00',endTime:'18:00'};
  successful(await booking(slot));
  const change={studentId:student.studentId,subjectKey:'math',teacherId:c};
  const preview=await exec('assignments/impact?'+new URLSearchParams(change));
  assert.equal(preview.affected[0].lessonId,'manual-booking');
  assert.equal((await call('/api/admin/assignments',{cookie,body:{...change,replace:true}})).res.status,409);
  await exec('assignments',{...change,replace:true,confirmed:true,version:preview.version});
  const result=successful(await booking({action:'register'}));
  assert.deepEqual(result.assignments.map(r=>r.teacherId).sort(),[b,c].sort());
  assert.equal(sql.prepare("SELECT count(*) n FROM lesson_reservations WHERE lesson_id='manual-booking'").get().n,0);
  assert.equal((await booking(slot)).res.status,409);
});

test('教务按尾号、批次、状态、领取账号组合查码，跨页筛选不泄露原码，签发失败整批回滚',async t=>{
  const {call,login,register,sql}=fixture(t);
  const admin=await login('suite-admin',adminPassword);
  const pupil=await register('student','batch-owner-test',{body:{gradeBand:'senior'}});
  const path='/api/v1/membership/admin';
  const query=async filters=>successful(await call(path+'?'+new URLSearchParams(filters),{cookie:admin.cookie}));
  const issue=async details=>call(path+'/codes',{cookie:admin.cookie,body:details});
  assert.deepEqual((await query({})).codes,[]);
  const first={kind:'plan',planCode:'senior_single',allowedSubject:'math',batchNote:'十二月集训第一组',count:3,loginName:'batch-owner-test'};
  const main=successful(await issue(first));
  const family=successful(await issue({kind:'family',planName:'家庭权益',durationDays:30,batchNote:'十二月家庭组'}));
  const access=successful(await issue({kind:'access',planLevel:'camp_member',userScene:'art_full',subjectKeys:['math'],batchNote:'十二月访问组'}));
  for(const r of [main,family,access]){
    assert.match(r.batchId,/^B[A-F0-9]{16}$/);
    const history=await query({batch:r.batchId});
    assert.equal(history.codes.length,r.codes.length);
    assert.equal(history.codes.every(c=>c.batch_id===r.batchId),true);
    for(const code of r.codes)assert.equal(JSON.stringify(history).includes(code),false);
  }
  await issue({...first,loginName:'',count:50,batchNote:'后续发放'});
  await issue({...first,loginName:'',count:50,batchNote:'后续发放'});
  const page=await query({batch:'后续发放'});
  assert.equal(page.codes.length,80);assert.equal(page.hasMore,true);
  assert.equal((await query({batch:'后续发放',offset:80})).codes.length,20);
  const target={batch:'集训第一组',owner:'batch-owner',codeStatus:'unused',suffix:main.codes[0].slice(-4).toLowerCase()};
  const selected=await query(target);
  assert.ok(selected.codes.length>=1&&selected.codes.every(c=>c.assigned_login==='batch-owner-test'&&c.batch_id===main.batchId));
  assert.equal((await query({...target,owner:'non-existent-person'})).codes.length,0);
  assert.equal((await query({...target,batch:'家庭'})).codes.length,0);
  assert.equal((await query({...target,codeStatus:'used'})).codes.length,0);
  assert.equal((await query({owner:'%'})).codes.length,0);
  assert.equal((await call(path+'?suffix=1234567',{cookie:admin.cookie})).res.status,400);
  assert.equal((await call(path,{cookie:pupil.cookie})).res.status,403);
  const tally=()=>sql.prepare('SELECT COUNT(*) n FROM activation_codes').get().n;
  const count=tally();
  assert.equal((await issue({...first,batchNote:main.codes[0]})).res.status,400);
  sql.exec("CREATE TRIGGER stop_issue BEFORE INSERT ON activation_issue_batches BEGIN SELECT RAISE(ABORT,'test');END");
  assert.ok((await issue(first)).res.status>=400);
  assert.equal(tally(),count);
});
