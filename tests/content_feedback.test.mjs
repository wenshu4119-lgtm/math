import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { writeRbacAccount } from '../rbac-account-store.mjs';

const SITE = 'https://mrxu.uk';
const CARD = { targetType: 'card', targetId: 'kb_204' };
const QUESTION = { targetType: 'question', targetId: 'question_204' };
const NOTE = '/api/v1/content/pitfall-note';
const REPORT = '/api/v1/content/errata';
const EXPORT = '/api/v1/content/pitfall-handbook/docx';
const TEACHER_EXPORT = '/api/teacher/pitfall-handbook/docx';
const QUEUE = '/api/admin/content-errata';
const ADMIN = 'test-content-admin';
const load = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');

async function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const path of ['schema.sql', 'migrations/20261204_four_role_accounts.sql',
    'migrations/20261217_content_feedback.sql', 'migrations/20261217_content_feedback.sql', 'migrations/20261220_student_file_archives.sql']) {
    sqlite.exec(load(path));
  }
  const DB = {
    prepare(sql) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(sql).get(...args) ?? null,
        all: async () => ({ results: sqlite.prepare(sql).all(...args) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...args).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const create = (role, loginName, extra = {}) => writeRbacAccount(DB, { role: 'admin' }, {
    role, loginName, displayName: loginName, ...extra
  });
  const teacher = await create('teacher', 'notes_teacher');
  const parent = await create('parent', 'notes_parent');
  const student = await create('student', 'notes_student', { userScene: 'senior_full', teacherAccountId: teacher.account.accountId });
  const stranger = await create('student', 'notes_stranger', { userScene: 'senior_full' });
  const unpaid = await create('student', 'notes_unpaid', { userScene: 'online_member' });
  sqlite.prepare("INSERT INTO student_registration_credentials(account_id,password_salt,password_hash) VALUES (?,'salt','hash')")
    .run(unpaid.account.accountId);
  sqlite.exec(`INSERT INTO knowledge_base (kb_id, subject_key, node_id, category, title, plain_definition,
      textbook_ref, formula_or_template, trap_comparison)
    VALUES ('kb_204','math','senior_math_c1_i1','核心概念','集合','集合的元素具有互异性。',
      '人教A版 · 必修第一册 P12','元素无序','[]');
    INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      answer_text,analysis_text,text_hash,semantic_sig,review_status)
    VALUES ('question_204','senior','math','senior_math_c1_i1','基础','选择','求集合的交集。',
      '绝密试题答案','绝密试题解析','hashq','sigq','approved'),
      ('audio_204','senior','en','senior_en_c36_i1','基础','选择','听录音后选择正确的回答。',
      'A','播放后继续','hashen','sigen','approved');`);

  const objects = new Map();
  const DOWNLOADS_BUCKET = { put: async (key, bytes) => objects.set(key, bytes), delete: async key => objects.delete(key) };
  function call(path, { code, cookie, body, method = body ? 'POST' : 'GET', origin = SITE, base = SITE } = {}) {
    return worker.fetch(new Request(base + path, {
      method, headers: { Origin: origin, ...(code ? { 'X-Paper-Access-Code': code } : {}), ...(cookie ? { Cookie: cookie } : {}),
        ...(body ? { 'Content-Type': 'application/json' } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    }), { DB, ADMIN_ACCESS_CODE: ADMIN, RBAC_STRICT_ACCOUNTS: 'true', VISION_PHOTO_SECRET: 'test-only-content-archive', DOWNLOADS_BUCKET });
  }
  const put = (actor, target, value, extra = {}) => call(NOTE, {
    code: actor.accessCode, method: 'PUT', body: { ...target, noteText: value, ...extra }
  });
  const get = (actor, target) => call(NOTE + '?' + new URLSearchParams(target), { code: actor?.accessCode });
  return { call, put, get, student, stranger, teacher, parent, unpaid, sqlite };
}

test('避坑笔记按身份隔离，覆盖知识卡与题目、更新和清空', async t => {
  const { put, get, student, stranger, unpaid, teacher, sqlite } = await fixture(t);
  assert.equal((await get(null, CARD)).status, 401);
  assert.equal((await get(teacher, CARD)).status, 403);
  assert.equal((await put(unpaid, QUESTION, '未激活')).status, 403);
  const first = await put(student, CARD, '先检查集合。', { userId: stranger.account.studentId, nodeId: 'fake', subjectKey: 'geo' });
  assert.equal(first.status, 200);
  assert.equal((await first.json()).note.text, '先检查集合。');
  assert.equal((await put(student, CARD, '检查元素是否重复。')).status, 200);
  assert.equal((await put(student, QUESTION, '写出共同元素。')).status, 200);
  assert.equal((await get(stranger, CARD).then(response => response.json())).note, null);
  assert.equal((await get(student, CARD).then(response => response.json())).note.text, '检查元素是否重复。');
  assert.equal(sqlite.prepare("SELECT COUNT(*) AS count FROM user_pitfall_notes WHERE node_id='senior_math_c1_i1' AND subject_key='math'").get().count, 2);
  assert.equal((await put(student, CARD, 'x'.repeat(2001))).status, 400);
  assert.equal((await put(student, CARD, '  ').then(response => response.json())).note, null);
  assert.equal((await get(student, CARD).then(response => response.json())).note, null);
});

test('统一账号会话校验会员和授课学科，并支持跨招生站反馈', async t => {
  const { call, sqlite, student, teacher, parent } = await fixture(t);
  const studentId = student.account.studentId;
  const cookieFor = ({ account }, letter, membership = 'free') => {
    const token = letter.repeat(64);
    const accountId = account.accountId;
    sqlite.prepare(`INSERT INTO users(student_id,id,username,role,display_name,membership_status,membership_expires_at)
      VALUES (?, ?, ?, ?, ?, ?, '2099-01-01T00:00:00.000Z')
      ON CONFLICT(student_id) DO UPDATE SET id=excluded.id, username=excluded.username, role=excluded.role,
      display_name=excluded.display_name, membership_status=excluded.membership_status,
      membership_expires_at=excluded.membership_expires_at`).run(account.studentId || accountId, accountId, account.loginName,
      account.role, account.displayName, membership);
    sqlite.prepare(`INSERT INTO account_sessions(token_hash,account_id,expires_at)
      VALUES (?, ?, '2099-01-01T00:00:00.000Z')`)
      .run(createHash('sha256').update('account-session:' + token).digest('hex'), accountId);
    return 'mrxu_session=' + token;
  };
  const studentCookie = cookieFor(student, 'd', 'active');
  const teacherCookie = cookieFor(teacher, 'e');
  const parentCookie = cookieFor(parent, 'f');
  const adminId = 'acct_' + 'c'.repeat(32);
  const adminCookie = cookieFor({ account: { accountId: adminId, loginName: 'notes_admin', role: 'admin', displayName: '资料管理员' } }, 'c');
  sqlite.prepare(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,assigned_by,created_at)
    VALUES ('assignment_math',?,?,'math',?,'2026-12-03')`).run(teacher.account.accountId, student.account.accountId, adminId);
  sqlite.exec(`INSERT INTO knowledge_base (kb_id, subject_key, node_id, category, title, plain_definition, textbook_ref, formula_or_template,
    trap_comparison) VALUES ('kb_phys','phys','senior_phys_c1_i1','核心概念','位移','位移具有方向。','人教版 P18','末位置减初位置','[]');`);
  assert.equal((await call(NOTE, { method: 'PUT', cookie: studentCookie, body: {
    ...CARD, noteText: '检查集合条件 x_1。', ownerId: studentId
  } })).status, 200);
  assert.equal((await call(NOTE, { method: 'PUT', cookie: studentCookie, body: {
    targetType: 'card', targetId: 'kb_phys', noteText: '物理专项易错提醒'
  } })).status, 200);
  assert.equal((await call(NOTE, { method: 'PUT', cookie: studentCookie, body: {
    ...CARD, noteText: '切换账号后待保存的旧笔记', ownerId: 'not-my-account'
  } })).status, 403);
  assert.equal((await call(TEACHER_EXPORT, { cookie: teacherCookie, body: { studentId, subjectKey: 'phys' } })).status, 403);
  const exportResponse = await call(TEACHER_EXPORT, { cookie: teacherCookie, body: { studentId } });
  assert.equal(exportResponse.status, 200);
  const xml = Buffer.from(await exportResponse.arrayBuffer()).toString();
  assert.match(xml, /检查集合条件 x_1/);
  assert.doesNotMatch(xml, /物理专项易错提醒/);
  sqlite.prepare("UPDATE users SET membership_status='free', membership_expires_at=NULL WHERE student_id=?").run(studentId);
  assert.equal((await call(EXPORT, { cookie: studentCookie, body: {} })).status, 403);
  const enrollment = 'https://junior.mrxu.uk';
  assert.equal((await call(REPORT, { cookie: parentCookie, origin: enrollment, base: enrollment, body: {
    ...CARD, issueType: '其他建议', reporterAccountId: parent.account.accountId, description: '教材来源希望更详细。'
  } })).status, 201);
  const queue = await call(QUEUE, { cookie: adminCookie });
  assert.equal(queue.status, 200);
  assert.equal((await queue.json()).pendingCount, 1);
});

test('手册按学科导出私人笔记与教材页码，老师可看所带学员', async t => {
  const { call, put, student, stranger, teacher, parent, unpaid } = await fixture(t);
  await put(student, QUESTION, '先找共同元素，最后检查互异性。');
  await put(stranger, CARD, '其他人的笔记');
  const studentId = student.account.studentId;
  assert.equal((await call(EXPORT, { code: unpaid.accessCode, body: {} })).status, 403);
  assert.equal((await call(EXPORT, { code: student.accessCode, body: { subjectKey: 'en' } })).status, 409);
  assert.equal((await call(EXPORT, { code: stranger.accessCode, body: { studentId } })).status, 403);
  assert.equal((await call(TEACHER_EXPORT, { code: parent.accessCode, body: { studentId } })).status, 403);
  assert.equal((await call(TEACHER_EXPORT, { code: teacher.accessCode, body: { studentId: stranger.account.studentId } })).status, 403);
  for (const response of await Promise.all([
    call(EXPORT, { code: student.accessCode, body: { subjectKey: 'math' } }),
    call(TEACHER_EXPORT, { code: teacher.accessCode, body: { studentId, subjectKey: 'math' } })
  ])) {
    assert.equal(response.status, 200);
    assert.match(response.headers.get('Content-Type'), /wordprocessingml/);
    assert.match(response.headers.get('Cache-Control'), /private/);
    const document = Buffer.from(await response.arrayBuffer()).toString();
    assert.match(document, /^PK/);
    assert.match(document, /考前个人避坑手册/);
    assert.match(document, /先找共同元素，最后检查互异性/);
    assert.match(document, /集合的元素具有互异性/);
    assert.match(document, /人教A版 · 必修第一册 P12/);
    assert.doesNotMatch(document, /其他人的笔记|绝密试题答案|绝密试题解析/);
  }
});

test('三种账号可反馈审核内容，管理员查看勘误队列并幂等消号', async t => {
  const { call, student, teacher, parent, sqlite } = await fixture(t);
  const body = { ...CARD, issueType: '公式/排版异常', description: '上标位置偏移' };
  assert.equal((await call(REPORT, { body })).status, 401);
  assert.equal((await call(REPORT, { code: student.accessCode, body, origin: 'https://other.invalid' })).status, 403);
  assert.equal((await call(REPORT, { code: student.accessCode, body: { ...body, issueType: '不支持的类型' } })).status, 400);
  assert.equal((await call(REPORT, { code: parent.accessCode, body: { ...body,
    targetType: 'question', targetId: 'audio_204' } })).status, 404);
  for (const actor of [student, teacher, parent]) {
    assert.equal((await call(REPORT, { code: actor.accessCode, body })).status, 201);
    assert.equal((await call(QUEUE, { code: actor.accessCode })).status, 403);
  }
  const queueResponse = await call(QUEUE, { code: ADMIN });
  const queue = await queueResponse.json();
  assert.equal(queueResponse.status, 200, JSON.stringify(queue));
  assert.equal(queue.pendingCount, 3, JSON.stringify(queue));
  assert.equal(queue.reports.length, 3);
  assert.equal(queue.reports[0].title, '集合');
  assert.deepEqual(new Set(queue.reports.map(report => report.reporterRole)), new Set(['student', 'teacher', 'parent']));
  const id = queue.reports[0].id;
  for (let i = 0; i < 2; i++) {
    const response = await call(QUEUE + '/resolve', { code: ADMIN, body: { id } });
    assert.equal(response.status, 200);
    assert.equal((await response.json()).status, 'resolved');
  }
  assert.equal((await call(QUEUE + '?countOnly=1', { code: ADMIN }).then(response => response.json())).pendingCount, 2);
  assert.equal(sqlite.prepare('SELECT resolved_by FROM content_errata_reports WHERE id=?').get(id).resolved_by, 'admin');
});
