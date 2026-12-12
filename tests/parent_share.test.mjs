import assert from 'node:assert/strict';
import { createHash, createHmac } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { archiveStudentFile } from '../src/student-file-archive.mjs';

const ROOT = 'https://mrxu.uk';
const ISSUE = '/api/admin/parent-report-link';
const SHARE = '/api/parent/shared-report';
const ADMIN_CODE = 'test-admin-access-code-not-a-production-secret';
const ADMIN_ACCOUNT = 'acct_' + 'd'.repeat(32);
const ADMIN_COOKIE = 'mrxu_session=' + 'd'.repeat(64);
const STUDENT_COOKIE = 'mrxu_session=' + 'a'.repeat(64);
const SECRET = 'test-hmac-value-not-used-in-production-45451';
const CHILD = 'stu_' + 'a'.repeat(32);
const OTHER = 'stu_' + 'b'.repeat(32);
const CHILD_ACCOUNT = 'acct_' + 'a'.repeat(32);
const OTHER_ACCOUNT = 'acct_' + 'b'.repeat(32);
const TEACHER = 'acct_' + 'c'.repeat(32);
const note = '今天能独立画出函数图像。';
const bytes = new TextEncoder().encode('private lesson handout');

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(() => sql.close());
  for (const name of ['schema.sql', 'migrations/20261204_four_role_accounts.sql', 'migrations/20261220_student_file_archives.sql',
    'migrations/20261221_teacher_lesson_closure.sql', 'migrations/20261222_student_blind_practice.sql']) {
    sql.exec(readFileSync(new URL('../' + name, import.meta.url), 'utf8'));
  }
  sql.exec('CREATE TABLE art_node_light_table (profile_id TEXT NOT NULL)');
  const DB = {
    prepare(statement) {
      const query = sql.prepare(statement);
      const bind = (...args) => ({
        first: async () => query.get(...args) ?? null,
        all: async () => ({ results: query.all(...args) }),
        run: async () => ({ meta: { changes: Number(query.run(...args).changes) } })
      });
      return { ...bind(), bind };
    }
  };
  const objects = new Map();
  const DOWNLOADS_BUCKET = {
    async put(key, data) { objects.set(key, Uint8Array.from(data)); },
    async get(key) {
      const object = objects.get(key);
      return object ? { arrayBuffer: async () => object.buffer } : null;
    },
    async delete(key) { objects.delete(key); }
  };
  const env = { DB, DOWNLOADS_BUCKET, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: ADMIN_CODE,
    QBANK_PROOF_SECRET: SECRET, PARENT_REPORT_LINK_TTL_HOURS: '2' };
  const createProfile = sql.prepare("INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province) VALUES (?,?,'junior','初中','graduation_sprint','湖北省')");
  const createUser = sql.prepare("INSERT INTO users(student_id,id,role,membership_status,grade_band) VALUES (?,?,'student','active','junior')");
  for (const [student, account, alias] of [[CHILD, CHILD_ACCOUNT, '本方孩子'], [OTHER, OTHER_ACCOUNT, '另一名孩子']]) {
    createProfile.run(student, alias);
    createUser.run(student, account);
  }
  sql.prepare("INSERT INTO users(student_id,id,role) VALUES (?,?,'teacher')").run(TEACHER, TEACHER);
  sql.prepare("INSERT INTO users(student_id,id,role) VALUES (?,?,'admin')").run(ADMIN_ACCOUNT, ADMIN_ACCOUNT);
  const session = sql.prepare('INSERT INTO account_sessions(token_hash,account_id,expires_at) VALUES (?,?,?)');
  for (const [cookie, account] of [[ADMIN_COOKIE, ADMIN_ACCOUNT], [STUDENT_COOKIE, CHILD_ACCOUNT]]) {
    const digest = createHash('sha256').update('account-session:' + cookie.split('=')[1]).digest('hex');
    session.run(digest, account, new Date(Date.now() + 3600000).toISOString());
  }
  const addFeedback = sql.prepare("INSERT INTO teacher_lesson_feedback VALUES (?,?,?,'math',?,?)");
  addFeedback.run('feedback-one', TEACHER, CHILD_ACCOUNT, note, new Date().toISOString());
  addFeedback.run('feedback-two', TEACHER, OTHER_ACCOUNT, '另一名学员的私有课评', new Date().toISOString());
  sql.prepare("INSERT INTO teacher_lesson_closures VALUES ('closure',?,'lesson',?,'junior','math',?,'[]',?)")
    .run(CHILD, TEACHER, '结束前完成了新题迁移。', new Date(Date.now() - 60000).toISOString());

  function call(path, { method = 'GET', credential, token, body, origin, cookie } = {}) {
    return worker.fetch(new Request(new URL(path, ROOT), { method,
      headers: { ...(credential ? { 'X-Paper-Access-Code': credential } : {}), ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(origin ? { Origin: origin } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(cookie ? { Cookie: cookie } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {}) }), env);
  }
  const issue = (cookie, studentId = CHILD, origin = ROOT) => call(ISSUE, {
    method: 'POST', cookie, body: { studentId }, origin
  });
  return { env, sql, call, issue };
}

test('管理员签发家长链接，免登查看报表课评和本人的讲义，所有读取在 D1 只读模式成功', async t => {
  const { env, sql, call, issue } = fixture(t);
  const archive = (studentId, category, title) => archiveStudentFile(env, {
    studentId, category, title, bytes, subject: 'math', stage: 'junior', createdByRole: 'teacher', source: '老师派发'
  });
  const own = await archive(CHILD, 'lesson_handout', '函数讲义');
  const other = await archive(OTHER, 'lesson_handout', '私有的其他档案');
  const practice = await archive(CHILD, 'practice_paper', '自己的练习卷');

  assert.equal((await issue()).status, 401);
  assert.equal((await call(ISSUE, { method: 'POST', credential: ADMIN_CODE, body: { studentId: CHILD } })).status, 403);
  assert.equal((await issue(STUDENT_COOKIE)).status, 403);
  assert.equal((await issue(ADMIN_COOKIE, 'missing')).status, 404);
  assert.equal((await issue(ADMIN_COOKIE, CHILD, 'https://other.invalid')).status, 403);
  const now = Date.now();
  const issued = await issue(ADMIN_COOKIE);
  assert.equal(issued.status, 200);
  assert.match(issued.headers.get('Cache-Control'), /\bno-store\b/);
  const { url, expiresAt } = await issued.json();
  assert.ok(Math.abs(Date.parse(expiresAt) - now - 2 * 3600000) < 2000);
  const link = new URL(url);
  assert.equal(link.pathname, '/parent');
  const token = link.searchParams.get('token');
  assert.ok(token);

  const page = await call(link, { cookie: 'mrxu_session=unknown' });
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('Referrer-Policy'), 'no-referrer');
  assert.equal(page.headers.get('Cache-Control'), 'private, no-store, no-transform');
  assert.match(page.headers.get('Content-Security-Policy'), /default-src 'none'/u);
  const html = await page.text();
  for (const text of ['四色灯盘', '大白话提分战报', '老师课后简评', '档案柜讲义', 'history.replaceState']) assert.ok(html.includes(text));
  assert.ok(!html.includes(token));
  assert.equal((await call('/parent')).status, 302);
  assert.equal((await call('/parent?shared=1')).status, 200);

  sql.exec('PRAGMA query_only = ON');
  const report = await call(SHARE, { token, cookie: 'mrxu_session=unknown' });
  assert.equal(report.status, 200);
  assert.match(report.headers.get('Cache-Control'), /\bno-store\b/);
  const data = (await report.json()).report;
  assert.equal(data.alias, '本方孩子');
  assert.ok(data.lights.some(subject => subject.label === '数学'));
  assert.equal(data.weekly.completed, 0);
  assert.match(data.weekly.summary, /近 7 天/u);
  assert.deepEqual(data.comments.map(item => item.text), [note, '结束前完成了新题迁移。']);
  assert.equal(data.tokens, undefined);
  assert.equal(data.studentId, undefined);

  const listing = await call(SHARE + '/files', { token });
  assert.equal(listing.status, 200);
  const { files } = await listing.json();
  assert.deepEqual(files.map(({ id }) => id), [own]);
  assert.equal(files[0].r2Key, undefined);
  const file = await call(SHARE + '/files/' + own, { token });
  assert.equal(file.status, 200);
  assert.match(file.headers.get('Content-Disposition'), /attachment/u);
  assert.deepEqual(new Uint8Array(await file.arrayBuffer()), bytes);
  assert.equal((await call(SHARE + '/files/' + other, { token })).status, 404);
  assert.equal((await call(SHARE + '/files/' + practice, { token })).status, 404);
  assert.equal((await call('/api/v1/student-file-archives/' + own + '/download', { token })).status, 401);
});

test('家长免密签名防篡改、过期和跨账号传参，不能签字或获得会话', async t => {
  const { sql, call, issue } = fixture(t);
  const { url } = await (await issue(ADMIN_COOKIE)).json();
  const token = new URL(url).searchParams.get('token');
  const [version, account, expiration, signature] = token.split('.');
  const modifiedTime = [version, account, Number(expiration) + 10, signature].join('.');
  const modifiedChild = [version, OTHER_ACCOUNT, expiration, signature].join('.');
  const modifiedSignature = token.slice(0, -1) + (token.endsWith('a') ? 'b' : 'a');
  const expiredClaim = [version, account, Math.floor(Date.now() / 1000) - 1].join('.');
  const signedExpired = expiredClaim + '.' +
    createHmac('sha256', SECRET).update('mrxu:parent-report:read-only:' + expiredClaim).digest('hex');
  for (const candidate of ['', modifiedTime, modifiedChild, modifiedSignature, signedExpired]) {
    assert.equal((await call(SHARE, { token: candidate })).status, 401);
  }
  assert.equal((await call(SHARE + '?studentId=' + OTHER, { token })).status, 400);
  assert.equal((await call(SHARE + '?token=' + token)).status, 401);
  assert.equal((await call(SHARE, { method: 'POST', token })).status, 405);
  assert.equal((await call('/api/parent/sign-report', { method: 'POST', token, body: { studentId: CHILD } })).status, 401);
  const session = await call('/api/auth/session', { token });
  const sessionBody = await session.json();
  assert.equal(sessionBody.authenticated ?? Boolean(sessionBody.account), false);
  assert.equal(session.headers.get('Set-Cookie'), null);

  sql.prepare("UPDATE users SET status='disabled' WHERE id=?").run(CHILD_ACCOUNT);
  assert.equal((await call(SHARE, { token })).status, 401);
  assert.equal((await issue(ADMIN_COOKIE)).status, 404);
});



test('单科权益约束战报灯盘、老师简评及讲义，禁止读取其他科目', async t => {
  const { env, sql, call, issue } = fixture(t);
  const now = new Date().toISOString();
  sql.prepare("UPDATE users SET membership_status='free' WHERE id=?").run(CHILD_ACCOUNT);
  sql.prepare(`INSERT INTO rbac_accounts (account_id,login_name,display_name,role,student_id,credential_hash,created_at,updated_at)
    VALUES (?,'child','学员','student',?,?,?,?)`).run(CHILD_ACCOUNT, CHILD, 'test-fixture', now, now);
  sql.prepare(`INSERT INTO user_subscriptions (subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at,allowed_subject)
    VALUES ('math-sub',?,'junior_single','offline','operator',?,?,'math')`).run(CHILD_ACCOUNT, now,
    new Date(Date.now() + 3600000).toISOString());
  sql.prepare("INSERT INTO teacher_lesson_feedback VALUES ('english-note',?,?,'en',?,?)")
    .run(TEACHER, CHILD_ACCOUNT, '未开通科目简评', now);
  const english = await archiveStudentFile(env, { studentId: CHILD, category: 'lesson_handout', title: '英语讲义',
    bytes, subject: 'en', stage: 'junior', createdByRole: 'teacher', source: '老师派发' });
  const { url } = await (await issue(ADMIN_COOKIE)).json();
  const token = new URL(url).searchParams.get('token');

  sql.exec('PRAGMA query_only = ON');
  const report = await call(SHARE, { token });
  assert.equal(report.status, 200);
  const data = (await report.json()).report;
  assert.deepEqual(data.lights.map(item => item.label), ['数学']);
  assert.deepEqual(data.comments.map(item => item.text), [note, '结束前完成了新题迁移。']);
  assert.equal((await call(SHARE + '/files/' + english, { token })).status, 404);
});
