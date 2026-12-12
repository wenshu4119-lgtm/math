import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test } from 'node:test';
import { cleanupFixtures } from './helpers/student-cleanup.mjs';
import { resumeStudentCleanups } from '../src/student-cleanup.mjs';
import { deleteAdminStudent } from '../src/admin-student-delete.mjs';

const studentId = 'stu_delete';
const adminId = 'acct_admin';
const accountId = 'acct_delete';
const parentId = 'acct_parent';
const otherStudent = 'stu_other';
const otherAccount = 'acct_other';
const bindCode = 'T3ST01';
const date = '2026-12-08';
const name = '待删除学员';
const actor = { role: 'admin', accountId: adminId, studentId: 'admin', sessionAccount: true };
const load = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

function fixtures(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(load('schema.sql'));
  for (const migration of [
    '20261210_art_100d_universal', '20261210_art_120d_foundation', '20261210_art_closed_quiz',
    '20261210_art_recitation_review', '20261210_art_parent_reports', '20261210_art_weekly_exams',
    '20261227_art_gaokao_weekly', '20261210_art_mock_papers', '20261228_family_binding_rotation',
    '20261230_admin_student_settings', '20261231_admin_student_access_expiry'
  ]) sqlite.exec(load(`migrations/${migration}.sql`));

  function insert(table, row) {
    const keys = Object.keys(row);
    sqlite.prepare(`INSERT INTO ${table} (${keys.join(',')}) VALUES (${keys.map(() => '?').join(',')})`)
      .run(...Object.values(row));
  }

  insert('users', { student_id: adminId, id: adminId, role: 'admin', display_name: '管理员' });
  insert('users', { student_id: parentId, id: parentId, role: 'parent', display_name: '家长' });
  insert('art_mock_papers', { paper_id: 'paper', year: 2025, region: '湖北', subject_key: 'cn', title: '共享试卷' });
  insert('art_100d_items', { item_id: 'card', subject_key: 'cn', day_index: 1, sequence: 1,
    teacher_recite_content: '教师内容', student_test_content: '学员内容' });
  insert('art_120d_questions', { question_id: 'foundation', subject_key: 'cn', day_index: 1, sequence: 1,
    stem: '题干', answer: '答案', grading_mode: 'exact' });
  insert('knowledge_base', { kb_id: 'knowledge', subject_key: 'cn', node_id: 'node', category: '文言文',
    title: '共享知识卡', plain_definition: '释义', textbook_ref: '教材', formula_or_template: '例句', trap_comparison: '[]' });
  insert('question_bank', { q_id: 'question', stage: 'senior', subject_key: 'cn', difficulty: '基础', question_type: '单选',
    stem_text: '公共题库', answer_text: 'A', analysis_text: '解析', text_hash: 'hash', semantic_sig: 'sig' });
  insert('art_mock_assignments', { assignment_id: 'shared-assignment', paper_id: 'paper', scheduled_date: date,
    mode: 'either', purpose: 'stage', created_by: adminId, paper_json: '{}',
    student_ids_json: JSON.stringify([studentId, otherStudent]), created_at: date });
  // Removing one member gives all three preserved assignments the same logical roster.
  insert('art_mock_assignments', { assignment_id: 'second-shared-assignment', paper_id: 'paper', scheduled_date: date,
    mode: 'either', purpose: 'stage', created_by: adminId, paper_json: '{}',
    student_ids_json: JSON.stringify([otherStudent, studentId]), created_at: date });
  insert('art_mock_assignments', { assignment_id: 'other-assignment', paper_id: 'paper', scheduled_date: date,
    mode: 'either', purpose: 'stage', created_by: adminId, paper_json: '{}',
    student_ids_json: JSON.stringify([otherStudent]), created_at: date });
  insert('teacher_dispatch_handouts', { dispatch_id: 'handout', subject_key: 'cn', title: '共享讲义',
    docx_file_id: 'shared-docx', student_ids_json: JSON.stringify([studentId, otherStudent]),
    handout_payload_json: JSON.stringify({ units: [{ nodeId: 'node', stuckCount: 2,
      stuckStudents: [{ studentId, studentName: name }, { studentId: otherStudent, studentName: '正常学员' }] }] }) });

  for (const [student, account, displayName, code] of [
    [studentId, accountId, name, bindCode], [otherStudent, otherAccount, '正常学员', '0THER0']
  ]) {
    insert('student_profiles', { student_id: student, display_alias: displayName, stage: 'senior',
      grade_label: '高三', enrollment_category: 'graduation_sprint', province: '湖北' });
    insert('users', { student_id: student, id: account, role: 'student', display_name: displayName, bind_code: code });
    insert('rbac_accounts', { account_id: account, student_id: student, login_name: account, display_name: displayName,
      role: 'student', credential_hash: account, created_at: date, updated_at: date });
    insert('student_admin_settings', { student_id: student, access_code_hash: account, start_date: date });
    insert('student_registration_credentials', { account_id: account, password_salt: 'salt', password_hash: 'hash' });
    insert('student_login_sessions', { account_id: account, token_hash: account, expires_at: date });
    insert('account_sessions', { account_id: account, token_hash: account, expires_at: date });
    insert('parent_student_links', { id: student, parent_id: parentId, student_id: account, bind_code: code, created_at: date });
    insert('art_parent_access_sessions', { session_id: account, student_account_id: account, code_tag: code, expires_at: 123 });
    for (const kind of ['daily', 'weekly']) insert('art_parent_report_snapshots', {
      student_id: student, kind, period: date, payload_json: '{}', captured_at: date
    });
    for (const course of ['100d', '120d']) {
      insert(`art_${course}_enrollments`, { student_id: student, start_date: date });
      insert(`art_${course}_progress`, { student_id: student, day_index: 1, subject_key: 'cn', total: 1,
        wrong_ids: '[]', light: 'green', graded_on: date, last_attempt_on: date,
        ...(course === '120d' ? { review_open_on: date, submission_hash: 'a'.repeat(64) } : {}) });
    }
    insert('art_100d_review_items', { student_id: student, day_index: 101, subject_key: 'cn', item_id: 'card', sequence: 1 });
    insert('art_100d_review_progress', { student_id: student, day_index: 101, subject_key: 'cn', total: 1,
      wrong_ids: '["card"]', light: 'red', graded_on: date, last_attempt_on: date });
    insert('art_100d_review_attempts', { student_id: student, attempt_id: 'review-' + student, course: '100d-review',
      day_index: 101, subject_key: 'cn', mode: 'initial', item_ids_json: '["card"]', progress_version: 0, state: 'abandoned' });
    insert('art_quiz_attempts', { student_id: student, attempt_id: 'quiz-' + student, course: '100d', day_index: 1,
      subject_key: 'cn', mode: 'initial', item_ids_json: '["card"]', progress_version: 0 });
    insert('art_student_profiles', { student_id: student, profile_id: student, display_name: displayName,
      start_date: date, end_date: date });
    insert('art_daily_tasks', { profile_id: student, task_id: student, day_index: 1, task_date: date });
    insert('art_weekly_exams', { exam_id: 'weekly-' + student, student_id: student, week_index: 1,
      subject_key: 'cn', opens_on: date, practice: 0, question_snapshot_json: '[{}]', attempt_items_json: '[{}]', created_at: date });
    insert('art_weekly_exam_items', { exam_id: 'weekly-' + student, student_id: student, week_index: 1, subject_key: 'cn',
      item_id: 'card', source_type: '100d', source_day: 1, correct: 1, points: 5, earned: 5, graded_at: date });
    insert('art_gaokao_weekly_attempts', { attempt_id: 'gaokao-' + student, student_id: student, week_index: 1,
      subject_key: 'cn', opens_on: date, closes_on: date, title: '全科周考', total_points: 150,
      duration_minutes: 150, paper_json: '{}', started_at: date });
    insert('art_gaokao_weekly_wrongs', { attempt_id: 'gaokao-' + student, student_id: student, subject_key: 'cn',
      question_id: 'question', wrong_key: 'gaokao-' + student, question_json: '{}', points: 5, score: 0, graded_at: date });
    insert('art_mock_assignment_students', { assignment_id: 'shared-assignment', student_id: student, student_alias: displayName });
    insert('art_mock_attempts', { attempt_id: student, paper_id: 'paper', assignment_id: 'shared-assignment',
      student_id: student, purpose: 'stage', mode: 'online', status: 'in_progress', total_points: 150,
      started_at: date, deadline_at: date });
    insert('art_mock_attempt_handwriting', { attempt_id: student, images_json: '{}' });
    insert('art_mock_wrong_questions', { attempt_id: student, student_id: student, wrong_key: student, paper_id: 'paper',
      subject_key: 'cn', question_id: 'question', question_json: '{}', score: 0, graded_at: date });
    insert('user_question_logs', { id: student, user_id: student, question_id: 'question', node_id: 'node',
      stage: 'senior', subject: 'cn', practice_mode: 'online', is_correct: 0, submission_id: 'submission' });
    insert('knowledge_card_state', { owner_id: account, kb_id: 'knowledge', mastered: 1 });
    insert('account_audit_log', { id: student, actor_id: adminId, action: 'student_direct_granted',
      target_id: JSON.stringify({ accountId: account, remark: displayName }), created_at: date });
  }
  sqlite.prepare("INSERT INTO user_subscriptions(subscription_id,account_id,plan_id,source,source_id,granted_at,expires_at) SELECT ?,?,plan_id,'offline',?,?,? FROM membership_plans LIMIT 1")
    .run(accountId, accountId, accountId, date, date);
  sqlite.prepare("INSERT INTO activation_codes(code_id,code_hash,code_suffix,plan_id,duration_days,created_by,created_at,expires_at,status,used_by_parent_id,used_by_student_id) SELECT ?,?,? ,plan_id,30,?,?,?,'used',?,? FROM membership_plans LIMIT 1")
    .run('shared-activation', 'shared-code', 'suffix', adminId, date, date, parentId, accountId);
  sqlite.prepare('UPDATE art_weekly_exams SET based_on_exam_id=? WHERE exam_id=?').run('weekly-' + studentId, 'weekly-' + otherStudent);

  const db = {
    beforeBatch: null,
    prepare(query) {
      const bound = (...bindings) => ({
        all: async () => ({ results: sqlite.prepare(query).all(...bindings) }),
        run: () => ({ meta: { changes: Number(sqlite.prepare(query).run(...bindings).changes) } })
      });
      return { ...bound(), bind: bound };
    },
    async batch(statements) {
      db.beforeBatch?.();
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => statement.run());
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  return { sqlite, db, ...cleanupFixtures(t) };
}

function reassignLegacyAccount(sqlite, from, to) {
  sqlite.exec('BEGIN; PRAGMA defer_foreign_keys=ON;');
  for (const table of ['rbac_accounts', 'student_registration_credentials', 'student_login_sessions', 'user_subscriptions']) {
    sqlite.prepare(`UPDATE ${table} SET account_id=? WHERE account_id=?`).run(to, from);
  }
  sqlite.exec('COMMIT');
}

test('DELETE requires an exact confirmation and protects the administrator', async t => {
  const { sqlite, db, env } = fixtures(t);
  const denied = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor: { role: 'student' } });
  const missing = await deleteAdminStudent(db, studentId, {}, { actor, env });
  const wrong = await deleteAdminStudent(db, studentId, { confirm_name: '正常学员' }, { actor, env });
  const self = await deleteAdminStudent(db, adminId, { confirm_name: '管理员' }, { actor, env });
  assert.deepEqual([denied.status, missing.status, wrong.status, self.status], [403, 400, 400, 403]);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM student_profiles').get().count, 2);
  assert.equal(sqlite.prepare('SELECT count(*) AS count FROM parent_student_links WHERE bind_code=?').get(bindCode).count, 1);
});

test('DELETE removes all owned rows and keeps other learners, their grades, and shared assets', async t => {
  const { sqlite, db, env } = fixtures(t);
  const response = await deleteAdminStudent(db, accountId, { confirm_name: name }, { actor, env });
  assert.deepEqual(response, { status: 200, body: { ok: true, student_id: studentId } });
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
  for (const spec of [
    'users:student_id', 'student_profiles:student_id', 'student_admin_settings:student_id', 'rbac_accounts:student_id',
    'account_sessions:account_id', 'student_login_sessions:account_id', 'student_registration_credentials:account_id',
    'art_parent_access_sessions:student_account_id', 'parent_student_links:student_id', 'art_parent_report_snapshots:student_id',
    'art_100d_enrollments:student_id', 'art_100d_progress:student_id', 'art_100d_review_items:student_id',
    'art_100d_review_progress:student_id', 'art_100d_review_attempts:student_id',
    'art_120d_enrollments:student_id', 'art_120d_progress:student_id', 'art_quiz_attempts:student_id',
    'art_student_profiles:student_id', 'art_daily_tasks:profile_id', 'art_weekly_exams:student_id',
    'art_weekly_exam_items:student_id', 'art_gaokao_weekly_attempts:student_id', 'art_gaokao_weekly_wrongs:student_id',
    'art_mock_attempts:student_id', 'art_mock_attempt_handwriting:attempt_id', 'art_mock_wrong_questions:student_id',
    'art_mock_assignment_students:student_id', 'user_question_logs:user_id', 'knowledge_card_state:owner_id', 'account_audit_log:id'
  ]) {
    const [table, column] = spec.split(':');
    const stmt = sqlite.prepare(`SELECT count(*) n FROM ${table} WHERE ${column} IN (?,?)`);
    assert.equal(stmt.get(studentId, accountId).n, 0, table);
    assert.equal(stmt.get(otherStudent, otherAccount).n, table === 'art_parent_report_snapshots' ? 2 : 1, table);
  }
  assert.ok(!sqlite.prepare('SELECT 1 FROM user_subscriptions WHERE account_id=?').get(accountId));
  for (const table of ['users', 'parent_student_links']) {
    assert.ok(!sqlite.prepare(`SELECT 1 FROM ${table} WHERE bind_code=?`).get(bindCode), table);
  }
  assert.ok(sqlite.prepare('SELECT 1 FROM family_retired_bind_codes WHERE bind_code=?').get(bindCode));
  for (const table of ['question_bank', 'knowledge_base', 'art_100d_items', 'art_120d_questions', 'art_mock_papers']) {
    assert.equal(sqlite.prepare(`SELECT count(*) n FROM ${table}`).get().n, 1, table);
  }
  const handout = sqlite.prepare('SELECT * FROM teacher_dispatch_handouts').get();
  assert.equal(handout.docx_file_id, 'shared-docx');
  assert.deepEqual(JSON.parse(handout.student_ids_json), [otherStudent]);
  assert.deepEqual(JSON.parse(handout.handout_payload_json).units[0].stuckStudents.map(s => s.studentId), [otherStudent]);
  const rosters = sqlite.prepare('SELECT student_ids_json FROM art_mock_assignments').all();
  assert.deepEqual(rosters.map(row => JSON.parse(row.student_ids_json)), [[otherStudent], [otherStudent], [otherStudent]]);
  const activation = sqlite.prepare("SELECT used_by_parent_id,used_by_student_id FROM activation_codes WHERE code_id='shared-activation'").get();
  assert.equal(activation.used_by_parent_id, parentId);
  assert.equal(activation.used_by_student_id, null);
  assert.equal(sqlite.prepare('SELECT based_on_exam_id FROM art_weekly_exams WHERE student_id=?').get(otherStudent).based_on_exam_id, null);
});

test('DELETE accepts a distinct legacy ID and clears both sets of account references', async t => {
  const { sqlite, db, env } = fixtures(t);
  const legacyId = 'acct_legacy_delete';
  reassignLegacyAccount(sqlite, accountId, legacyId);
  const response = await deleteAdminStudent(db, legacyId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 200);
  assert.equal(response.body.student_id, studentId);
  for (const table of ['rbac_accounts', 'student_registration_credentials', 'student_login_sessions', 'user_subscriptions']) {
    assert.equal(sqlite.prepare(`SELECT count(*) n FROM ${table} WHERE account_id=?`).get(legacyId).n, 0, table);
  }
  assert.ok(!sqlite.prepare('SELECT 1 FROM account_sessions WHERE account_id=?').get(accountId));
  assert.ok(sqlite.prepare('SELECT 1 FROM users WHERE id=?').get(parentId));
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

test('DELETE leaves progress intact when the legacy identity changes during the request', async t => {
  const { sqlite, db, env } = fixtures(t);
  const legacyId = 'acct_reassigned_delete';
  db.beforeBatch = () => reassignLegacyAccount(sqlite, accountId, legacyId);
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 409);
  assert.ok(sqlite.prepare('SELECT 1 FROM art_120d_progress WHERE student_id=?').get(studentId));
  assert.ok(sqlite.prepare('SELECT 1 FROM art_parent_access_sessions WHERE student_account_id=?').get(accountId));
  assert.ok(sqlite.prepare('SELECT 1 FROM rbac_accounts WHERE account_id=?').get(legacyId));
});

test('DELETE protects student-profile rows which are linked to a legacy staff identity', async t => {
  const { sqlite, db, env } = fixtures(t);
  // Simulate malformed data from a historical database before the role constraint.
  sqlite.exec('PRAGMA ignore_check_constraints=ON');
  sqlite.prepare("UPDATE rbac_accounts SET role='admin' WHERE account_id=?").run(accountId);
  sqlite.exec('PRAGMA ignore_check_constraints=OFF');
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 403);
  assert.ok(sqlite.prepare('SELECT 1 FROM student_profiles WHERE student_id=?').get(studentId));
  assert.ok(sqlite.prepare('SELECT 1 FROM art_100d_progress WHERE student_id=?').get(studentId));
});

test('DELETE rolls back all earlier removals if a later child fails', async t => {
  const { sqlite, db, env } = fixtures(t);
  sqlite.exec("CREATE TRIGGER refuse_delete BEFORE DELETE ON users BEGIN SELECT RAISE(ABORT,'forced_error'); END");
  await assert.rejects(deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env }), /forced_error/);
  assert.ok(sqlite.prepare('SELECT 1 FROM art_100d_progress WHERE student_id=?').get(studentId));
  assert.ok(sqlite.prepare('SELECT 1 FROM art_parent_access_sessions WHERE student_account_id=?').get(accountId));
});

test('DELETE rechecks the name when it changes between confirmation lookup and the write transaction', async t => {
  const { sqlite, db, env } = fixtures(t);
  db.beforeBatch = () => sqlite.prepare('UPDATE users SET display_name=? WHERE id=?').run('刚改名', accountId);
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 409);
  assert.ok(sqlite.prepare('SELECT 1 FROM art_100d_progress WHERE student_id=?').get(studentId));
  assert.ok(sqlite.prepare('SELECT 1 FROM student_profiles WHERE student_id=?').get(studentId));
});
test('跨库删除只清除本人练习、私人文件、认领照片和手写，保留共享资料与最小审计', async t => {
  const { sqlite, db, env, math, objects } = fixtures(t);
  sqlite.exec(load('migrations/20261220_student_file_archives.sql'));
  const photo = 'vision/exam/v1/diagnosis-001/0-photo.bin';
  sqlite.prepare(`INSERT INTO exam_photo_diagnoses(diag_id,device_fingerprint,subdomain,subject_key,image_keys_json,
    recognized_items_json,four_color_summary_json,trial_handout_json,claim_token_hash,claimed_user_id)
    VALUES ('diagnosis-001','device','art','math',?,'[]','{}','{}','hash',?)`).run(JSON.stringify([photo]), accountId);
  objects.set(photo, null);
  math.exec(load('migrations/20261212_handout_student_sync.sql'));
  const shared = 'student-file-archives/v1/shared.bin';
  for (const owner of [studentId, otherStudent]) {
    math.prepare("INSERT INTO senior_math_handout_student_practice VALUES ('demo',?,'p')").run(owner);
    math.prepare("INSERT INTO senior_math_handout_student_sync VALUES('demo',?,'@view','',NULL,0,1,'{}','fixture',datetime('now'))").run(owner);
    math.prepare(`INSERT INTO senior_math_handout_student_attempts
      (run_id,student_id,practice_id,submission_id,id,question_id,answer_json,correct)
      VALUES ('demo',?,'p','submit',?,'q1','{}',1)`).run(owner, owner);
    math.prepare(`INSERT INTO senior_math_handout_student_progress VALUES
      ('demo',?,'q1',1,1,0,1,datetime('now'))`).run(owner);
    const word = 'downloads/' + owner + '/file.docx';
    const file = 'student-file-archives/v1/' + owner + '.bin';
    sqlite.prepare(`INSERT INTO student_file_archives VALUES
      (?,?,'math','lesson_handout','讲义',?,'docx',10,'teacher','2026-12-12','word','[{}]')`).run(owner, owner, file);
    for (const key of [word, shared]) sqlite.prepare(`INSERT INTO user_download_files
      (file_id,user_id,file_type,file_name,r2_key) VALUES (?,?,'word','讲义',?)`).run(owner + key, owner, key);
    for (const key of [word, file, shared]) objects.set(key, null);
    objects.set('handwriting/' + owner, owner);
  }
  objects.set('compendium/art-5subject-recitation-full.docx', null);
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 200);
  for (const table of ['practice','progress','attempts','sync']) {
    const rows = math.prepare('SELECT student_id FROM senior_math_handout_student_' + table).all();
    assert.deepEqual(rows.map(r => r.student_id), [otherStudent]);
  }
  assert.equal(math.prepare('SELECT count(*) n FROM senior_math_handout_assets').get().n, 2);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM exam_photo_diagnoses').get().n, 0);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM student_cleanup_jobs').get().n, 0);
  const audit = sqlite.prepare("SELECT * FROM account_audit_log WHERE action='student_deleted'").get();
  assert.equal(audit.actor_id, adminId);
  assert.match(audit.target_id, /^student:[a-f0-9]{64}$/);
  assert.deepEqual([...objects.keys()].sort(), [shared, 'downloads/' + otherStudent + '/file.docx',
    'student-file-archives/v1/' + otherStudent + '.bin','handwriting/' + otherStudent,
    'compendium/art-5subject-recitation-full.docx'].sort());
});

test('精品库暂不可用或 R2 失败时保留任务，重试完成前不能宣告全部清理', async t => {
  const { sqlite, db, env, math, objects } = fixtures(t);
  math.prepare("INSERT INTO senior_math_handout_student_practice VALUES ('demo',?,'p')").run(studentId);
  const key = 'downloads/' + studentId + '/word.docx';
  objects.set(key, null);
  sqlite.prepare("INSERT INTO user_download_files(file_id,user_id,file_type,file_name,r2_key) VALUES ('doc',?,'word','讲义',?)").run(studentId,key);
  const batch = env.SENIOR_MATH_HANDOUT_DB.batch;
  env.SENIOR_MATH_HANDOUT_DB.batch = async () => { throw new Error('unavailable'); };
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 202);
  assert.ok(response.body.cleanupPending);
  assert.equal(sqlite.prepare("SELECT count(*) n FROM account_audit_log WHERE action='student_cleanup_pending'").get().n, 1);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM student_profiles WHERE student_id=?').get(studentId).n, 0);
  assert.equal(math.prepare('SELECT count(*) n FROM senior_math_handout_student_practice').get().n, 1);
  env.SENIOR_MATH_HANDOUT_DB.batch = batch;
  const remove = env.DOWNLOADS_BUCKET.delete;
  env.DOWNLOADS_BUCKET.delete = async () => { throw new Error('storage'); };
  assert.equal(await resumeStudentCleanups(db, env), false);
  assert.equal(math.prepare('SELECT count(*) n FROM senior_math_handout_student_practice').get().n, 0);
  assert.ok(objects.has(key));
  env.DOWNLOADS_BUCKET.delete = remove;
  assert.equal(await resumeStudentCleanups(db, env), true);
  assert.equal(await resumeStudentCleanups(db, env), true);
  assert.equal(objects.size, 0);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM student_cleanup_jobs').get().n, 0);
  assert.equal(sqlite.prepare("SELECT count(*) n FROM account_audit_log WHERE action='student_deleted'").get().n, 1);
});

test('删除仅追溯当前学员注册前的试学沙箱，保留其他访客与其进度', async t => {
  const { sqlite, db, env } = fixtures(t);
  for (const migration of ['20261211_art_referrals', '20261211_art_guest_trial', '20261211_guest_course_sandbox']) {
    sqlite.exec(load('migrations/' + migration + '.sql'));
  }
  for (const owner of [accountId, otherAccount]) {
    const guest = 'guest_course_' + owner;
    sqlite.prepare('INSERT INTO referral_visitors(visitor_id,token_hash,expires_at) VALUES (?,?,10000)').run(owner, owner);
    sqlite.prepare(`INSERT INTO guest_trial_sessions(trial_id,started_at,expires_at,locked_until,visitor_id,selected_subjects,account_id)
      VALUES (?,0,259200000,259200000,?,'["cn","en","math"]',?)`).run(owner, owner, owner);
    sqlite.prepare(`INSERT INTO guest_course_student_profiles
      (student_id,display_alias,stage,grade_label,enrollment_category,province)
      VALUES (?,'试学','senior','高三','graduation_sprint','湖北')`).run(guest);
    sqlite.prepare(`INSERT INTO guest_course_art_student_profiles
      (profile_id,student_id,display_name,start_date,end_date) VALUES (?,?,'试学',?,?)`).run(guest, guest, date, date);
    sqlite.prepare(`INSERT INTO guest_course_art_daily_tasks(task_id,profile_id,day_index,task_date)
      VALUES (?,?,1,?)`).run(guest, guest, date);
  }
  const result = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(result.status, 200);
  assert.deepEqual(sqlite.prepare('SELECT account_id FROM guest_trial_sessions').all().map(row => row.account_id), [otherAccount]);
  for (const [table, field] of [['student_profiles','student_id'], ['art_student_profiles','student_id'], ['art_daily_tasks','profile_id']]) {
    const rows = sqlite.prepare('SELECT ' + field + ' AS id FROM guest_course_' + table).all();
    assert.deepEqual(rows.map(row => row.id), ['guest_course_' + otherAccount]);
  }
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(), []);
});

test('手写对象跨页清理从保存的游标继续，恢复任务拒绝已重新分配的学号', async t => {
  const { sqlite, db, env, objects, math } = fixtures(t);
  for (let i = 0; i < 24; i++) objects.set('handwriting/page-' + String(i).padStart(2, '0'), i % 2 ? studentId : otherStudent);
  const result = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(result.status, 202);
  assert.equal(result.body.cleanupPending, true);
  assert.ok(sqlite.prepare('SELECT cursor FROM student_cleanup_jobs').get().cursor);
  const before = objects.size;
  sqlite.prepare(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES (?,'新学员','senior','高三','graduation_sprint','湖北')`).run(studentId);
  math.prepare("INSERT INTO senior_math_handout_student_practice VALUES ('demo',?,'new-attempt')").run(studentId);
  assert.equal(await resumeStudentCleanups(db, env), false);
  assert.equal(objects.size, before);
  assert.ok(math.prepare('SELECT 1 FROM senior_math_handout_student_practice WHERE student_id=?').get(studentId));
  sqlite.prepare('DELETE FROM student_profiles WHERE student_id=?').run(studentId);
  assert.equal(await resumeStudentCleanups(db, env), true);
  assert.equal(objects.size, 12);
  assert.ok([...objects.values()].every(owner => owner === otherStudent));
  assert.equal(sqlite.prepare("SELECT count(*) n FROM account_audit_log WHERE action='student_deleted'").get().n, 1);
});

test('重试删档时再次核对关联索引，保留清理排队后新增的合法引用', async t => {
  const { sqlite, db, env, objects } = fixtures(t);
  sqlite.exec(load('migrations/20261220_student_file_archives.sql'));
  const key = 'student-file-archives/v1/linked-later.bin';
  objects.set(key, null);
  sqlite.prepare("INSERT INTO user_download_files(file_id,user_id,file_type,file_name,r2_key) VALUES ('queued',?,'word','归档',?)")
    .run(studentId, key);
  const remove = env.DOWNLOADS_BUCKET.delete;
  env.DOWNLOADS_BUCKET.delete = async () => { throw new Error('unavailable'); };
  const response = await deleteAdminStudent(db, studentId, { confirm_name: name }, { actor, env });
  assert.equal(response.status, 202);
  sqlite.prepare(`INSERT INTO student_file_archives VALUES
    ('new',?,'math','lesson_handout','共享讲义',?,'docx',10,'teacher','2026-12-12','word','[{}]')`).run(otherStudent, key);
  env.DOWNLOADS_BUCKET.delete = remove;
  assert.equal(await resumeStudentCleanups(db, env), true);
  assert.equal(objects.has(key), true);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM student_cleanup_jobs').get().n, 0);
});
