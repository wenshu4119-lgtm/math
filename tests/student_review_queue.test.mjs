import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';
import worker from '../paper-worker.mjs';
import { getStudentReviewQueue } from '../src/student-review-queue.mjs';
import { bootstrapAdminAccount } from '../unified-account-store.mjs';

const day = 86_400_000;
const password = 'Review-tests-only!2026';
const reviewPath = '/api/student/review-queue';

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  for (const file of ['schema.sql', 'migrations/20261208_teacher_classroom.sql']) {
    sqlite.exec(readFileSync(new URL('../' + file, import.meta.url), 'utf8'));
  }
  const db = {
    prepare(sql) {
      const bind = (...values) => ({
        first: async () => sqlite.prepare(sql).get(...values),
        all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
        run: async () => ({ meta: sqlite.prepare(sql).run(...values) })
      });
      return { bind, ...bind() };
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
  const progress = sqlite.prepare(`INSERT INTO user_qbank_node_progress
    (user_id,node_id,stage,subject,attempts,correct,wrong,light,last_attempt_at,last_green_at)
    VALUES (?,?,?,?,10,9,1,?,?,?)`);
  const add = (student, node, light, time, { stage = 'senior', subject = 'math', lastGreen = null } = {}) =>
    progress.run(student, node, stage, subject, light, new Date(time).toISOString(), lastGreen);
  const env = { DB: db, RBAC_STRICT_ACCOUNTS: 'true' };
  const call = (path, cookie, body) => worker.fetch(new Request(`https://mrxu.uk${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { ...(cookie ? { Cookie: cookie } : {}), 'Content-Type': 'application/json' },
    ...(body === undefined ? {} : { body: JSON.stringify(body) })
  }), env);
  return { sqlite, db, add, call };
}

test('复盘按实际最后一次练习和严格的天数边界计算', async t => {
  const { sqlite, db, add } = fixture(t);
  const now = Date.parse('2026-11-29T03:15:00Z');
  const owner = 'review-student';
  add(owner, 'senior_math_c1_i1', 'green', now - 14 * day - 1);
  add(owner, 'senior_math_c1_i2', 'green', now - 14 * day);
  add(owner, 'senior_math_c1_i3', 'yellow', now - 3 * day - 1);
  add(owner, 'senior_math_c1_i4', 'yellow', now - 3 * day);
  add(owner, 'senior_math_c1_i5', 'green', now - day, { lastGreen: new Date(now - 30 * day).toISOString() });
  add(owner, 'senior_math_c1_i6', 'red', now - 32 * day);
  add(owner, 'senior_math_c2_i1', 'green', now - 20 * day);
  add(owner, 'senior_en_c26_i1', 'green', now - 35 * day, { subject: 'en' });
  add('other-student', 'senior_phys_c1_i1', 'yellow', now - 6 * day, { subject: 'phys' });
  const assessment = sqlite.prepare(`INSERT INTO teacher_classroom_assessments
    (assessment_id,teacher_account_id,student_id,lesson_id,stage,subject_key,client_submission_id,outcomes_json,recorded_at)
    VALUES ('assessment','teacher',?,'lesson','senior','math','submission',?,?)`);
  assessment.run(owner, JSON.stringify([{ nodeId: 'senior_math_c2_i1', nextLight: 'red' }]), new Date(now - day).toISOString());
  const profile = sqlite.prepare(`INSERT INTO student_profiles
    (student_id,display_alias,stage,grade_label,enrollment_category,province,workspace_state_json)
    VALUES (?,'验收学员','senior','高中','graduation_sprint','湖北省',?)`);
  const lastDailyAt = new Date(now - 17 * day).toISOString();
  profile.run(owner, JSON.stringify({ v2State: { nodeStats: {
    senior_math_c2_i2: { attempts: 10, correct: 9, lastDailyAt, lastUpdatedAt: lastDailyAt }
  } } }));
  const { items, activityByNode } = await getStudentReviewQueue(db, { studentId: owner, stage: 'senior', now });
  assert.deepEqual(items.map(item => [item.nodeId, item.light, item.intervalDays]), [
    ['senior_math_c2_i2', 'green', 14], ['senior_math_c1_i1', 'green', 14], ['senior_math_c1_i3', 'yellow', 3]
  ]);
  assert.equal(items[0].lastPracticedAt, lastDailyAt);
  assert.equal(items[1].daysSinceActivity, 14);
  assert.equal(items[2].daysSinceActivity, 3);
  assert.equal(activityByNode.senior_math_c2_i1, now - day);
  assert.equal(activityByNode.senior_en_c26_i1, undefined);
});

test('学员复盘接口返回 200，只读当前学员与已激活学科', async t => {
  const { sqlite, db, add, call } = fixture(t);
  await bootstrapAdminAccount(db, { username: 'review-admin', password });
  const authenticate = async (route, body) => {
    const response = await call(`/api/auth/${route}`, '', { password, ...body });
    assert.ok(response.ok, await response.clone().text());
    return { cookie: response.headers.getSetCookie()[0].split(';')[0], ...await response.json() };
  };
  const admin = await authenticate('login', { account: 'review-admin' });
  const first = await authenticate('register', { role: 'student', username: 'review-first', gradeBand: 'senior' });
  const second = await authenticate('register', { role: 'student', username: 'review-second', gradeBand: 'senior' });
  const parent = await authenticate('register', { role: 'parent', username: 'review-parent', gradeBand: 'senior' });
  const now = Date.now();
  add(first.studentId, 'senior_math_c1_i1', 'green', now - 16 * day);
  add(first.studentId, 'senior_phys_c1_i1', 'yellow', now - 8 * day, { subject: 'phys' });
  add(second.studentId, 'senior_math_c1_i2', 'green', now - 17 * day);
  const code = await call('/api/v1/membership/admin/codes', admin.cookie, { planCode: 'senior_single', allowedSubject: 'math' });
  assert.equal(code.status, 201, await code.clone().text());
  const redeemed = await call('/api/v1/membership/redeem', first.cookie, { code: (await code.json()).codes[0] });
  assert.equal(redeemed.status, 200, await redeemed.clone().text());

  const response = await call(`${reviewPath}?studentId=${second.studentId}`, first.cookie);
  assert.equal(response.status, 200, await response.clone().text());
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  const result = await response.json();
  assert.deepEqual(result.items.map(item => item.nodeId), ['senior_math_c1_i1']);
  assert.deepEqual(result.allowedSubjects, ['math']);
  assert.equal(result.activityByNode.senior_phys_c1_i1, undefined);
  assert.equal(result.activityByNode.senior_math_c1_i2, undefined);
  assert.deepEqual((await (await call(reviewPath + '?subject=phys', first.cookie)).json()).items, []);
  assert.deepEqual((await (await call(reviewPath, second.cookie)).json()).items.map(item => item.nodeId), ['senior_math_c1_i2']);
  assert.equal((await call(reviewPath)).status, 401);
  assert.equal((await call(reviewPath, admin.cookie)).status, 403);
  assert.equal((await call(reviewPath, parent.cookie)).status, 403);
  const write = await call(reviewPath, first.cookie, { studentId: second.studentId });
  assert.equal(write.status, 405);
  assert.equal(write.headers.get('Allow'), 'GET');
  assert.equal(sqlite.prepare('SELECT COUNT(*) AS count FROM user_qbank_node_progress').get().count, 3);
});

test('学员首页把真正做过的本地记录与云端最近灯色合并', () => {
  const dashboard = readFileSync(new URL('../frontend/modules/module-student-dashboard.js', import.meta.url), 'utf8');
  const close = dashboard.lastIndexOf('})();');
  const now = Date.parse('2026-11-29T03:15:00Z');
  const past = days => new Date(now - days * day).toISOString();
  const nodes = new Map([
    ['local', 'math'], ['local-red', 'math'], ['local-gray', 'math'], ['local-fresh', 'math'],
    ['cloud-fresh', 'math'], ['cloud-only', 'math'], ['phys', 'phys'], ['senior_en_c26_i1', 'en'],
    ['english-oral', 'en'], ['unpracticed', 'math']
  ].map(([nodeId, subjectKey]) => [nodeId, { nodeId, subjectKey, title: nodeId,
    chapterTitle: nodeId === 'english-oral' ? '听说考试' : '章', subjectLabel: subjectKey }]));
  const lights = { local: 'green', 'local-red': 'red', 'local-gray': 'gray', 'local-fresh': 'yellow',
    'cloud-fresh': 'green', 'cloud-only': 'gray', phys: 'yellow', senior_en_c26_i1: 'green',
    'english-oral': 'yellow', unpracticed: 'green' };
  const state = { studentId: 'test-student', nodeStats: {
    local: { history: [{ total: 2, at: past(15) }] },
    'local-red': { lastExamAt: past(9) },
    'local-gray': { lastUpdatedAt: past(5) },
    'local-fresh': { lastDailyAt: past(1) },
    'cloud-fresh': { lastDailyAt: past(19) },
    'cloud-only': { lastDailyAt: past(30) },
    phys: { lastDailyAt: past(10) },
    senior_en_c26_i1: { lastDailyAt: past(30) },
    'english-oral': { lastDailyAt: past(15) },
    unpracticed: { lastUpdatedAt: past(20), baselineLight: 'green' }
  }, qbankNodeProgress: {} };
  const cloud = nodeId => ({ nodeId, light: 'green', dueAt: past(6), intervalDays: 14, daysSinceActivity: 20 });
  const result = {
    allowedSubjects: ['math', 'en'],
    items: ['local-red', 'local-gray', 'local-fresh', 'cloud-only'].map(cloud),
    activityByNode: {
      'local-red': now - 20 * day, 'local-gray': now - 20 * day, 'local-fresh': now - 20 * day,
      'cloud-only': now - 20 * day, 'cloud-fresh': now - day
    }
  };
  const window = { MingshiV2Store: { getNodeLightInfo: id => ({ light: lights[id] }) } };
  vm.runInNewContext(dashboard.slice(0, close) + 'window.testEntries = reviewQueueEntries;\n})();', { window });
  const entries = window.testEntries(result, nodes, state, state.studentId, now);
  assert.deepEqual(Array.from(entries, ({ nodeId, daysSinceActivity }) => [nodeId, daysSinceActivity]), [
    ['cloud-only', 20], ['local', 15]
  ]);
  assert.equal(window.testEntries(result, nodes, state, 'another-student', now).length, 0);
  assert.equal(window.testEntries(result, nodes, { ...state, scenePreview: true }, state.studentId, now).length, 0);
});

const blindMigration = new URL('../migrations/20261222_student_blind_practice.sql', import.meta.url);
test('复盘使用本次有效的变式验收与答题时间', { skip: !existsSync(blindMigration) }, async t => {
  const { sqlite, db, add } = fixture(t);
  sqlite.exec(readFileSync(blindMigration, 'utf8'));
  const now = Date.parse('2026-11-29T03:15:00Z');
  const last = days => new Date(now - days * day).toISOString();
  const studentId = 'blind-review';
  add(studentId, 'senior_math_c1_i1', 'green', now - 20 * day);
  const addMastery = sqlite.prepare(`INSERT INTO student_blind_mastery
    (student_id,node_id,stage,subject_key,source_question_id,challenge_id,state,reviewed_at,passed_at,updated_at)
    VALUES (?,?,'senior','math','source',?,?,?,?,?)`);
  addMastery.run(studentId,'senior_math_c1_i1','green-challenge','green',last(2),last(1),last(1));
  addMastery.run(studentId,'senior_math_c1_i2','old-yellow','yellow',last(5),null,last(1));
  addMastery.run(studentId,'senior_math_c1_i3','current-yellow','yellow',last(5),null,last(5));
  const attempt = sqlite.prepare(`INSERT INTO student_blind_attempts
    (student_id,node_id,challenge_id,question_ids_json,correct_count,submitted_at) VALUES (?,?,?,'["a","b"]',?,?)`);
  attempt.run(studentId,'senior_math_c1_i1','green-challenge',2,last(1));
  attempt.run(studentId,'senior_math_c1_i3','current-yellow',1,last(1));
  const queue = await getStudentReviewQueue(db, { studentId, stage: 'senior', now });
  assert.deepEqual(queue.items, []);
  assert.equal(queue.activityByNode.senior_math_c1_i2, undefined, '看解析不是作答');
  assert.equal(queue.activityByNode.senior_math_c1_i1, now - day);
  assert.equal(queue.activityByNode.senior_math_c1_i3, now - day);
});
