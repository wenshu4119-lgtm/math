import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import worker from '../paper-worker.mjs';
import { buildFamilyReportDocx, loadFamilyPhaseMocks, loadFamilyReport, loadParentReport, recordFamilyPhaseGrade, signParentReport } from '../family-report.mjs';
import { getPublicCatalogPayload } from '../manual-catalog.mjs';
import { writeRbacAccount } from '../rbac-account-store.mjs';

const schema = readFileSync(new URL('../schema.sql', import.meta.url), 'utf8');
const migration = readFileSync(new URL('../migrations/20261207_family_report_ack.sql', import.meta.url), 'utf8');
const accountsMigration = readFileSync(new URL('../migrations/20261204_four_role_accounts.sql', import.meta.url), 'utf8');
const parentMigration = readFileSync(new URL('../migrations/20261208_parent_signatures.sql', import.meta.url), 'utf8');
const owner = 'stu_v2_local';
const other = 'unrelated-student';
const seniorNode = getPublicCatalogPayload().senior.math.chapters.flatMap(chapter => chapter.items)[0];
const scope = { userId: owner, stage: 'art_culture', sceneMode: 'full_time', categoryLabel: '艺考生全脱产', targetScoreTier: 400 };
const testTime = Date.parse('2026-12-02T16:05:00Z');

async function setup() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(schema);
  sqlite.exec(migration);
  sqlite.exec(migration);
  sqlite.exec(accountsMigration);
  sqlite.exec(parentMigration);
  sqlite.exec(parentMigration);
  const DB = {
    prepare(sql) {
      const bind = (...values) => ({
        first: async () => sqlite.prepare(sql).get(...values),
        all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = await Promise.all(statements.map(statement => statement.run()));
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const files = new Map();
  const env = { DB, STUDENT_ACCESS_CODE: 'report-test-member', ADMIN_ACCESS_CODE: 'report-test-admin',
    DOWNLOADS_BUCKET: { put: async (key, bytes) => files.set(key, bytes), delete: async key => files.delete(key) } };
  await worker.fetch(new Request('https://mrxu.uk/api/v1/combat/family-report'), env);
  const profile = sqlite.prepare(`INSERT INTO student_profiles (student_id,display_alias,stage,grade_label,enrollment_category,province,workspace_state_json)
    VALUES (?,?,'senior','高三','graduation_sprint','湖北',?)`);
  profile.run(owner, '测试学员', JSON.stringify({ v2State: { stage: 'art_culture', nodeStats: {} } }));
  profile.run(other, '其他学员', '{}');
  sqlite.prepare("INSERT INTO users (student_id,user_scene) VALUES (?,'art_full')").run(owner);
  return { sqlite, DB, env, files };
}

function seedPlan(sqlite, { adjustment = true } = {}) {
  const details = { startDate: '2026-12-01', studyMode: 'full_time', maxScore: 150, subjectPlan: { label: '数学' },
    strategicSkipNodeIds: [], ...(adjustment ? { adjustment: { choice: 'lower', appliedAt: '2026-12-02',
      previousTargetScore: 90.1, targetScore: 82.4, catchupDays: [], deferredNodeCount: 2 } } : {}) };
  sqlite.prepare(`INSERT INTO user_subject_plans (plan_id,user_id,subject,stage,start_score,target_score,exam_date,daily_minutes,
    plan_json,started_at,created_at,updated_at) VALUES ('test-plan',?,'math','senior',60,82,'2027-06-07',120,?,'2026-12-01','2026-12-01','2026-12-01')`)
    .run(owner, JSON.stringify(details));
}

function seedLesson(sqlite, id, { user = owner, subject = 'math', status = 'done', index = 1, stage = 'senior', completedAt = '2026-12-01T16:05:00.000Z' } = {}) {
  const body = { nodeIds: [seniorNode.nodeId], topics: [{ nodeId: seniorNode.nodeId, nodeTitle: seniorNode.title }] };
  sqlite.prepare(`INSERT INTO user_lesson_plans (lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,
    lesson_json,status,completed_at,completed_by) VALUES (?,?,'test-plan','group',?,?,?,'2026-12-02',?,?,?,'teacher')`)
    .run(id, user, stage, subject, index, JSON.stringify(body), status, status === 'done' ? completedAt : null);
}

function seedQuestion(sqlite, id, status = 'approved', variant = 1) {
  sqlite.prepare(`INSERT INTO question_bank (q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,
    text_hash,semantic_sig,review_status,is_variant) VALUES (?,'senior','math',?,'基础','填空','题干','2','解析',?,?,?,?)`)
    .run(id, seniorNode.nodeId, id, id, status, variant);
}

function seedPractice(sqlite) {
  sqlite.prepare(`INSERT INTO user_qbank_node_progress (user_id,node_id,stage,subject,attempts,correct,wrong,mastery_accuracy,light,last_attempt_at)
    VALUES (?,?,'senior','math',1,1,0,100,'green','2026-12-01T23:00:00Z')`).run(owner, seniorNode.nodeId);
}

async function seedParent(DB, sqlite, { linked = true, name = '验收家长', login = 'family-parent' } = {}) {
  const parent = await writeRbacAccount(DB, { role: 'admin' }, { loginName: login, displayName: name, role: 'parent' });
  if (linked) sqlite.prepare('INSERT INTO rbac_student_links (student_id,parent_account_id,updated_at) VALUES (?,?,?)')
    .run(owner, parent.account.accountId, new Date(testTime).toISOString());
  return parent;
}

test('家长周报按北京时间汇总四类灯色、课次与已生效重排，家长账号签字绑定不可改写的快照', async () => {
  const { sqlite, DB } = await setup();
  const parent = await seedParent(DB, sqlite);
  seedPlan(sqlite);
  seedLesson(sqlite, 'done-math');
  seedLesson(sqlite, 'pending-math', { status: 'pending' });
  seedLesson(sqlite, 'hidden-lesson', { user: other });
  seedPractice(sqlite);
  const report = await loadFamilyReport(DB, scope, testTime);
  assert.deepEqual(report.week, { start: '2026-11-30', end: '2026-12-06' });
  assert.equal(report.days.length, 7);
  assert.equal(report.days.find(day => day.date === '2026-12-03').future, false);
  assert.equal(report.days.at(-1).future, true);
  assert.equal(report.subjects.find(row => row.key === 'math').counts.green, 1);
  assert.equal(report.lessonsScheduled, 2);
  assert.equal(report.lessonsCompleted, 1);
  assert.deepEqual(report.weekLessons.map(lesson => [lesson.id, lesson.minutes, lesson.completedDate]), [['done-math', 120, '2026-12-02']]);
  assert.deepEqual(report.adjustments.map(row => [row.before, row.after]), [[90, 82]]);
  assert.equal(Object.keys(report.tokens).length, 2);
  const legacy = sqlite.prepare(`INSERT INTO family_report_acknowledgements
    (user_id,stage,kind,snapshot_id,summary_json,display_name,recorded_by,recorded_at)
    VALUES (?,?,'weekly',?,'{}','历史代录','student_account',?)`);
  legacy.run(owner, scope.stage, report.tokens.weekly, new Date(testTime - 1000).toISOString());
  const body = { kind: 'weekly', displayName: '伪造家长称呼', confirmed: true, snapshotId: report.tokens.weekly };
  const saved = await signParentReport(DB, scope, parent.account, body, testTime);
  assert.equal(saved.recordedBy, 'parent_account');
  assert.equal(saved.parentAccountId, parent.account.accountId);
  assert.equal(saved.recordedAt, new Date(testTime).toISOString());
  assert.equal(saved.displayName, '验收家长');
  const replay = await signParentReport(DB, scope, parent.account, { ...body, displayName: '试图改写' }, testTime + 1000);
  assert.deepEqual(saved, replay);
  const replan = await signParentReport(DB, scope, parent.account, { ...body, kind: 'replan', snapshotId: report.tokens.replan }, testTime);
  assert.equal(replan.snapshotId, report.tokens.replan);
  const persistedReport = await loadFamilyReport(DB, scope, testTime);
  assert.equal(persistedReport.acknowledgement.weekly.displayName, '验收家长');
  assert.equal(persistedReport.acknowledgement.replan.displayName, '验收家长');
  assert.equal(persistedReport.recentConfirmations[0].displayName, '历史代录');
  assert.equal(persistedReport.recentConfirmations[0].recordedBy, 'student_account');
  const doc = Buffer.from(buildFamilyReportDocx(persistedReport).bytes);
  assert.equal(doc.subarray(0, 4).toString('hex'), '504b0304');
  for (const text of ['家长学情周报', '两小时面授课次', '本周每日达标率', '验收家长']) assert.ok(doc.includes(Buffer.from(text)), text);
  seedLesson(sqlite, 'fresh-lesson', { index: 2 });
  await assert.rejects(signParentReport(DB, scope, parent.account, body, testTime), error => error.status === 409);
  assert.deepEqual((await loadFamilyReport(DB, scope, testTime)).recentConfirmations.map(entry => entry.kind), ['weekly']);
  assert.equal((await loadFamilyReport(DB, { ...scope, userId: other }, testTime)).acknowledgement.weekly, undefined);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM parent_report_signatures').get().n, 2);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM family_report_acknowledgements').get().n, 1);
});

test('每四次真实已上两小时课解锁阶段卷，仅采用考点内有效题，校验整卷并持久记录成绩', async () => {
  const { sqlite, DB } = await setup();
  seedPlan(sqlite);
  seedQuestion(sqlite, 'discard-first', 'discarded');
  seedQuestion(sqlite, 'mother', 'approved', 0);
  seedQuestion(sqlite, 'approved-variant');
  for (let i = 1; i <= 3; i++) seedLesson(sqlite, 'lesson-' + i, { index: i });
  seedLesson(sqlite, 'pending', { status: 'pending', index: 4 });
  seedLesson(sqlite, 'other-user', { user: other });
  assert.deepEqual((await loadFamilyPhaseMocks(DB, scope)).checkpoints, []);
  seedLesson(sqlite, 'lesson-4', { index: 4 });
  const phase = await loadFamilyPhaseMocks(DB, scope);
  assert.equal(phase.completedLessons, 4);
  assert.equal(phase.remainingForNext, 4);
  const [checkpoint] = phase.checkpoints;
  assert.deepEqual(checkpoint.parts.map(part => [part.key, part.questionIds]), [['math', ['approved-variant']]]);
  const body = { checkpointId: checkpoint.id, subjectKey: 'math', grades: [{ questionId: 'approved-variant', isCorrect: false }] };
  await assert.rejects(recordFamilyPhaseGrade(DB, scope, { ...body, grades: [{ questionId: 'mother', isCorrect: true }] }),
    error => error.status === 400);
  await assert.rejects(recordFamilyPhaseGrade(DB, { ...scope, userId: other }, body), error => error.status === 404);
  const score = await recordFamilyPhaseGrade(DB, scope, body, testTime);
  assert.equal(score.score, 0);
  assert.equal(score.maxScore, 100);
  assert.deepEqual((await loadFamilyPhaseMocks(DB, scope)).checkpoints[0].parts[0].grade, score);
  assert.equal((await loadFamilyPhaseMocks(DB, { ...scope, allowedSubjects: ['en'] })).completedLessons, 0);
});

test('逾期方案与模考成绩独立留痕，降分选择留给教务且成绩更新需要新签字', async () => {
  const { sqlite, DB } = await setup();
  const { account: parent } = await seedParent(DB, sqlite);
  seedPlan(sqlite, { adjustment: false });
  const task = { taskId: 'overdue', nodeId: seniorNode.nodeId, nodeTitle: seniorNode.title, requiredCorrect: 1, status: 'pending' };
  sqlite.prepare(`INSERT INTO user_daily_tasks(user_id,subject,plan_id,plan_date,planned_questions,task_json,updated_at)
    VALUES (?,'math','test-plan','2026-12-01',1,?,'2026-12-01')`).run(owner, JSON.stringify([task]));
  for (let index = 1; index <= 4; index++) seedLesson(sqlite, `done-${index}`, { index });
  seedQuestion(sqlite, 'phase-question');
  const { checkpoints } = await loadFamilyPhaseMocks(DB, scope);
  const grade = await recordFamilyPhaseGrade(DB, scope, { checkpointId: checkpoints[0].id, subjectKey: 'math',
    grades: [{ questionId: 'phase-question', isCorrect: false }] }, testTime);
  const before = await loadParentReport(DB, scope, parent.accountId, testTime);
  assert.equal(before.phaseScores[0].score, grade.score);
  assert.equal(before.phaseScores[0].number, 1);
  assert.equal(before.pendingReplan[0].planId, 'test-plan');
  assert.ok(before.tokens.lag);
  const lag = await signParentReport(DB, scope, parent, { kind: 'lag', decision: 'lower', confirmed: true, snapshotId: before.tokens.lag }, testTime);
  assert.equal(lag.decision, 'lower');
  assert.equal(sqlite.prepare("SELECT target_score FROM user_subject_plans WHERE plan_id='test-plan'").get().target_score, 82);
  const repeated = await signParentReport(DB, scope, parent,
    { kind: 'lag', decision: 'catchup', confirmed: true, snapshotId: before.tokens.lag }, testTime + 20);
  assert.deepEqual(repeated, lag);
  const phase = { kind: 'phase', confirmed: true, snapshotId: before.phaseScores[0].snapshotId };
  assert.equal((await signParentReport(DB, scope, parent, phase, testTime)).phase.score, 0);
  await recordFamilyPhaseGrade(DB, scope, { checkpointId: checkpoints[0].id, subjectKey: 'math',
    grades: [{ questionId: 'phase-question', isCorrect: true }] }, testTime + 1000);
  await assert.rejects(signParentReport(DB, scope, parent, phase, testTime + 1001), { code: 'family_signature_stale' });
  const changed = await loadParentReport(DB, scope, parent.accountId, testTime + 1001);
  assert.equal(changed.phaseScores[0].score, 100);
  assert.equal(changed.phaseScores[0].acknowledgement, null);
  assert.equal(changed.signatureHistory.find(row => row.kind === 'phase').phase.score, 0);
});

test('家长接口限独立角色及绑定学员，拒绝学员代签、跨账号及跨站请求', async () => {
  const { sqlite, DB, env, files } = await setup();
  const parent = await seedParent(DB, sqlite);
  const stranger = await seedParent(DB, sqlite, { linked: false, login: 'family-stranger' });
  const teacher = await writeRbacAccount(DB, { role: 'admin' }, { role: 'teacher', loginName: 'family-teacher', displayName: '验收老师' });
  seedPlan(sqlite);
  seedPractice(sqlite);
  const call = (path, { code, origin, body } = {}) => worker.fetch(new Request('https://mrxu.uk' + path, {
    method: body ? 'POST' : 'GET', headers: {
      'Content-Type': 'application/json', ...(code ? { 'X-Paper-Access-Code': code } : {}), ...(origin ? { Origin: origin } : {})
    }, ...(body ? { body: JSON.stringify(body) } : {})
  }), env);
  const legacy = '/api/v1/combat/family-report';
  const family = '/api/parent';
  const target = `/report?studentId=${owner}`;
  assert.equal((await call(family + '/students')).status, 401);
  for (const code of [env.ADMIN_ACCESS_CODE, env.STUDENT_ACCESS_CODE, teacher.accessCode]) {
    assert.equal((await call(family + target, { code })).status, 403);
  }
  const listed = await (await call(family + '/students', { code: parent.accessCode })).json();
  assert.deepEqual(listed.students.map(row => row.studentId), [owner]);
  const reportResponse = await call(family + target, { code: parent.accessCode });
  assert.equal(reportResponse.status, 200);
  const { report } = await reportResponse.json();
  assert.equal(report.alias, '测试学员');
  assert.ok(!Object.hasOwn(report, 'snapshots'));
  assert.equal((await call(family + `/report?studentId=${other}`, { code: parent.accessCode })).status, 403);
  assert.equal((await call(family + target, { code: stranger.accessCode })).status, 403);
  assert.equal((await call(legacy, { code: parent.accessCode })).status, 403);
  const legacyResponse = await call(legacy + '?stage=art_culture&studentId=unrelated-student', { code: env.STUDENT_ACCESS_CODE });
  assert.equal(legacyResponse.status, 200);
  const legacyReport = (await legacyResponse.json()).report;
  assert.equal(legacyReport.alias, '测试学员');
  assert.ok(!Object.hasOwn(legacyReport, 'tokens'));
  const note = { studentId: owner, kind: 'weekly', confirmed: true, snapshotId: report.tokens.weekly, displayName: '伪造名字', parentAccountId: stranger.account.accountId };
  assert.equal((await call(legacy + '/acknowledge', { code: env.STUDENT_ACCESS_CODE, body: note })).status, 403);
  assert.equal((await call(family + '/sign', { code: env.STUDENT_ACCESS_CODE, body: note })).status, 403);
  assert.equal((await call(family + '/sign', { code: parent.accessCode, origin: 'https://elsewhere.test', body: note })).status, 403);
  const signed = await call(family + '/sign', { code: parent.accessCode, origin: 'https://mrxu.uk', body: note });
  assert.equal(signed.status, 200);
  const signature = (await signed.json()).signature;
  assert.equal(signature.parentAccountId, parent.account.accountId);
  assert.equal(signature.displayName, parent.account.displayName);
  const row = sqlite.prepare('SELECT student_id,parent_account_id,signed_at FROM parent_report_signatures').get();
  assert.deepEqual([row.student_id, row.parent_account_id, row.signed_at], [owner, parent.account.accountId, signature.recordedAt]);
  assert.equal((await call(family + '/report/docx', { code: parent.accessCode, body: { studentId: other } })).status, 403);
  const doc = await call(family + '/report/docx', { code: parent.accessCode, body: { studentId: owner } });
  assert.equal(doc.status, 200);
  assert.match(doc.headers.get('content-type'), /wordprocessingml/);
  assert.match(doc.headers.get('cache-control'), /private.*no-store/);
  assert.equal(files.size, 0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) count FROM user_download_files').get().count, 0);
  const ownDoc = await call(legacy + '/docx', { code: env.STUDENT_ACCESS_CODE, body: { stage: scope.stage } });
  assert.equal(ownDoc.status, 200);
  assert.equal(files.size, 1);
  assert.deepEqual(sqlite.prepare('SELECT user_id,file_type FROM user_download_files').all().map(Object.values), [[owner, 'family_weekly_report']]);
  sqlite.prepare('UPDATE rbac_student_links SET parent_account_id=? WHERE student_id=?').run(stranger.account.accountId, owner);
  assert.equal((await call(family + '/sign', { code: parent.accessCode, body: note })).status, 403);
  assert.equal((await call(family + '/report/docx', { code: parent.accessCode, body: { studentId: owner } })).status, 403);
  const rebound = await (await call(family + target, { code: stranger.accessCode })).json();
  assert.equal(rebound.report.parentAcknowledgement.weekly, null);
  assert.deepEqual(rebound.report.signatureHistory, []);
});

