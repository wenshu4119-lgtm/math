import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { handleArtMock } from '../src/art-mock.mjs';
import { autoGrade, gradedFillFeedback, validateReadyPaper, loadMockPaper } from '../src/art-mock-data.mjs';
import { getTeacherClassroomLights } from '../teacher-classroom-store.mjs';

const schema = URLpath => readFileSync(new URL(URLpath, import.meta.url), 'utf8');
const student = '/api/v1/art-mock/';
const staff = '/api/v1/admin/art-mock/';
const image = 'jinkaojuan/' + 'a'.repeat(64) + '.webp';
const solution = 'jinkaojuan/' + 'b'.repeat(64) + '.webp';
const teacherId = 'acct_' + 'a'.repeat(32);
const studentAccount = 'acct_' + 'b'.repeat(32);

function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(schema('../schema.sql'));
  const worker = schema('../paper-worker.mjs');
  for (const name of ['art_node_light_table','art_wrong_book']) {
    const sql = worker.match(new RegExp('CREATE TABLE IF NOT EXISTS ' + name + ' .*?(?=\x60)'))[0];
    sqlite.exec(sql);
  }
  sqlite.exec(schema('../migrations/20261210_art_mock_papers.sql'));
  sqlite.exec(schema('../migrations/20261208_teacher_classroom.sql'));
  const actorMap = {
    admin: { role: 'admin', studentId: 'admin' }, studentA: { role: 'student', studentId: 'sa' },
    studentB: { role: 'student', studentId: 'sb' }, teacher: { role: 'teacher', accountId: teacherId, sessionAccount: true }
  };
  const db = { prepare(query) {
    const bind = (...args) => ({
      first: async () => sqlite.prepare(query).get(...args),
      all: async () => ({ results: sqlite.prepare(query).all(...args) }),
      run: async () => ({ meta: sqlite.prepare(query).run(...args) }),
      execute: () => {
        const stmt = sqlite.prepare(query);
        if (stmt.columns().length) return { results: stmt.all(...args) };
        return { meta: stmt.run(...args) };
      }
    });
    return { ...bind(), bind };
  }, async batch(stmts) {
    sqlite.exec('BEGIN');
    try {
      const data = stmts.map(stmt => stmt.execute());
      sqlite.exec('COMMIT');
      return data;
    } catch (error) {
      sqlite.exec('ROLLBACK');
      throw error;
    }
  } };
  const objects = new Map([[image, new Uint8Array([1])], [solution, new Uint8Array([2])]]);
  const imageReads = [];
  const readObject = async key => {
    imageReads.push(key);
    const data = objects.get(key);
    return data ? { body: data, arrayBuffer: async () => data.slice().buffer, size: data.length, httpEtag: '"test"' } : null;
  };
  const env = { DB: db, DOWNLOADS_BUCKET: { get: readObject, head: readObject } };
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: request => !request.headers.has('Cross-Site'),
    readJsonBody: request => request.json(),
    resolveAccessIdentity: request => actorMap[request.headers.get('Actor')]
  };
  sqlite.exec(`INSERT INTO student_profiles (student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('sa','学员甲','senior','高三','graduation_sprint','湖北'),('sb','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date)
    VALUES ('pa','sa','学员甲','2026-10-01','2027-06-07'),('pb','sb','学员乙','2026-10-01','2027-06-07');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('n1','senior','math','数学',3,'考点一'),('n2','senior','math','数学',3,'考点二'),
      ('n3','senior','math','数学',3,'考点三');
    INSERT INTO art_mock_papers(paper_id,year,region,subject_key,title,total_points,duration_minutes,published,student_pages_json,answer_pages_json)
    VALUES ('open',2025,'新课标Ⅰ卷','math','试卷',25,120,1,'["${image}"]','["${solution}"]'),
      ('draft',2025,'待核对','math','待核对',0,0,0,'[]','[]');
    INSERT INTO art_mock_paper_questions(paper_id,question_id,position,question_number,kind,points,stem,choices_json,answer_json,explanation,node_ids_json)
    VALUES ('open','single',1,'1','single',5,'选择题','["A.选项1","B.选项2"]','"A"','解析一','["n1"]'),
      ('open','partial',2,'2','multiple',10,'多选题','["A.选项1","B.选项2","C.选项3","D.选项4"]','["A","C","D"]','解析二','["n2"]'),
      ('open','subjective',3,'3(1)','subjective',10,'解答题','[]','"解答"','主观题解析','["n3"]');
    UPDATE art_mock_paper_questions SET grading_json='{"subsetPointsByCount":{"1":3,"2":6}}' WHERE question_id='partial';
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band) VALUES
      ('sa','${studentAccount}','student','art_full','["math"]','art'),
      ('${teacherId}','${teacherId}','teacher','online_member','[]',NULL);
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment','${studentAccount}','${teacherId}','${teacherId}','math',datetime('now'));
  `);
  return { sqlite, db, objects, imageReads, ask: async (actor, path, data, options = {}) => {
    const url = new URL(path, 'https://example.test');
    const res = await handleArtMock(new Request(url, {
      method: options.method || (data === undefined ? 'GET' : 'POST'),
      body: data === undefined ? undefined : JSON.stringify(data),
      headers: { ...(actor ? { Actor: actor } : {}), ...options.headers }
    }), env, url, services);
    const body = res.headers.get('Content-Type')?.includes('json') ? await res.json() : null;
    return { status: res.status, ...body,
      ...(body === null ? { headers: res.headers, bytes: new Uint8Array(await res.arrayBuffer()) } : {}) };
  } };
}

test('全科周考和线上模考共用逐空判分，并保留多空顺序和人工阅卷', () => {
  const fill = { id: 'fill-1', kind: 'fill', stem: '补写固定搭配 {{blank}}。', answer: ["It's, up to you"], points: 5 };
  const answer = 'It’s up to you';
  assert.equal(autoGrade(fill, 'Its up to you', 'en'), 0);
  const grammar = { ...fill, section: '语法填空' };
  assert.equal(autoGrade({ ...grammar, answer: ['but'] }, 'BUT', 'en'), 5);
  assert.equal(autoGrade({ ...grammar, answer: ['us'] }, 'US', 'en'), 0);
  assert.equal(autoGrade({ ...grammar, answer: ['US'] }, 'us', 'en'), 0);
  assert.equal(autoGrade({ ...grammar, answer: ["we're"] }, 'were', 'en'), 0);
  assert.equal(autoGrade(fill, answer, 'en'), 5);
  assert.equal(autoGrade(fill, 'It’s up for you', 'en'), 0);
  assert.deepEqual(gradedFillFeedback({ questions: [fill], subject: 'en' }, { [fill.id]: answer }, { [fill.id]: 5 }),
    { [fill.id]: ['关键步骤与核心内容正确，已判定过关'] });
  assert.deepEqual(gradedFillFeedback({ questions: [fill], subject: 'en' }, { [fill.id]: answer }, { [fill.id]: 0 }), {});
  const blanks = { ...fill, stem: '第一个 {{blank}} 和第二个 {{blank}}', answer: ['first', 'second'] };
  assert.equal(autoGrade(blanks, 'first； second', 'en'), 5);
  assert.equal(autoGrade(blanks, 'second； first', 'en'), 0);
  assert.equal(autoGrade({ ...blanks, grading: { manual: true } }, 'first; second', 'en'), null);
});

test('whole paper attempt snapshots, deadline, partial choices, self-score and atomic exam evidence', async t => {
  const { ask, sqlite, db } = fixture(t);
  assert.deepEqual((await ask('studentA', student + 'papers')).papers.map(p => p.id), ['open']);
  assert.equal((await ask('studentA', staff + 'papers')).status, 403);
  const { attempt, paper } = await ask('studentA', student + 'attempts', { paperId: 'open', purpose: 'placement' });
  const path = student + 'attempts/' + attempt.id;
  assert.equal(paper.questions[0].answer, undefined);
  assert.equal((await ask('studentB', path)).status, 404);
  assert.equal((await ask('studentA', paper.studentPages[0])).status, 200);
  assert.equal((await ask('studentA', paper.studentPages[0].replace(image, solution))).status, 404);
  const saved = await ask('studentA', path + '/save', { answers: { single: 'A', partial: ['A','C'] },
    handwriting: { subjective: 'data:image/webp;base64,AAAA' } });
  assert.equal(saved.attempt.handwriting.subjective, 'data:image/webp;base64,AAAA');
  const submitted = await ask('studentA', path + '/submit', {});
  assert.deepEqual(submitted.attempt.scores, { single: 5, partial: 6 });
  assert.deepEqual(submitted.attempt.pendingQuestionIds, ['subjective']);
  assert.equal((await ask('studentA', submitted.paper.answerPages[0])).status, 200);
  assert.equal((await ask('studentA', path + '/save', { answers: { single: 'B' } })).status, 409);
  const grade = await ask('studentA', path + '/self-score', { scores: { subjective: 8 } });
  assert.equal(grade.attempt.score,null);
  assert.equal(grade.attempt.gradeSource,'学生自评');
  assert.deepEqual(grade.attempt.nodes,[]);
  await ask('studentA', path + '/self-score', { scores: { subjective: 8 } });
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_node_light_table').get().n,0);
  const {verifyMockAttempt}=await import('../src/art-mock.mjs');
  const teacher={id:'verified-teacher',subject:'math'};
  const scored=await verifyMockAttempt(db,'sa',teacher,grade.attempt.id,{subjective:8});
  assert.equal(scored.score,19);
  assert.equal(scored.gradeSource,'教师复核');
  await assert.rejects(verifyMockAttempt(db,'sa',teacher,grade.attempt.id,{subjective:9}),/复核/);
  assert.deepEqual(sqlite.prepare('SELECT current_light FROM art_node_light_table ORDER BY node_id').all().map(r => r.current_light),
    ['green','red','yellow']);
  assert.deepEqual(sqlite.prepare('SELECT wrong_count,status FROM art_wrong_book ORDER BY status').all()
    .map(r => [r.wrong_count,r.status]), [[1,'exam_review'],[1,'stubborn']]);
  const wrong = await ask('studentA', student + 'wrong-book');
  assert.equal(wrong.questions.length, 2);
  assert.ok(wrong.questions.some(q => q.explanation === '主观题解析'));
  assert.equal((await ask('studentB', student + 'wrong-book')).questions.length, 0);
  assert.equal((await ask('studentA', student + 'placement')).scores.math.current, 19);
  assert.deepEqual((await getTeacherClassroomLights(db,'sa')).map(row => row.nextLight), ['green','red','yellow']);

  assert.equal((await ask('studentB', student + 'attempts', { paperId: 'open' })).error, 'round_two_required');
  const other = await ask('studentB', student + 'attempts', { paperId: 'open', purpose: 'placement' });
  const otherPath = student + 'attempts/' + other.attempt.id;
  sqlite.prepare('UPDATE art_mock_attempts SET deadline_at=? WHERE attempt_id=?').run('2020-01-01T00:00:00.000Z', other.attempt.id);
  assert.equal((await ask('studentB', otherPath + '/save', { answers: { single: 'A' } })).status, 409);
  assert.equal((await ask('studentB', otherPath + '/submit', { answers: { single: 'A' } })).attempt.scores.single, 0);
});

test('staff batch grading, scope, retries and unpublished draft gate', async t => {
  const { ask, sqlite, db } = fixture(t);
  const draftEdit = await ask('admin', staff + 'papers/draft/edit', { paper: { published: true } });
  assert.equal(draftEdit.status, 422);
  assert.equal((await ask('teacher', staff + 'papers/draft')).status, 404);
  assert.equal((await ask('teacher', staff + 'assignments', { paperId: 'open', studentIds: ['sb'],
    scheduledDate: '2024-01-01', mode: 'offline' })).status, 403);
  const input = { paperId: 'open', studentIds: ['sa'], scheduledDate: '2024-01-01', mode: 'offline' };
  const assigned = await ask('teacher', staff + 'assignments', input);
  assert.equal(assigned.status, 200, JSON.stringify(assigned));
  assert.equal((await ask('teacher', staff + 'assignments', input)).assignment.id, assigned.assignment.id);
  assert.equal((await ask('teacher', staff + 'assignments')).assignments.length, 1);
  assert.equal((await ask('studentA', student + 'assignments')).assignments[0].mode, 'offline');
  const gradePath = staff + 'assignments/' + assigned.assignment.id + '/grade';
  const grades = { students: [{ studentId: 'sa', wrongIds: ['single'], deductions: { subjective: 1 } }] };
  assert.equal((await ask('teacher', gradePath, grades)).students[0].score, 19);
  assert.equal((await ask('teacher', gradePath, grades)).status, 200);
  assert.equal((await ask('teacher', gradePath, { students: [{ studentId: 'sa', wrongIds: [] }] })).status, 409);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM art_mock_wrong_questions').get().n, 2);
  assert.equal(sqlite.prepare("SELECT current_light FROM art_node_light_table WHERE node_id='n3'").get().current_light, 'green');
  const edit = await ask('admin', staff + 'papers/open/edit', { revision: 1, paper: { title: '更正标题' }, questions: [
    { id: 'single', stem: '改正题干' }
  ] });
  assert.equal(edit.status, 200, JSON.stringify(edit));
  assert.equal(edit.paper.questions[0].stem, '改正题干');
  assert.equal((await ask('teacher', staff + 'assignments/' + assigned.assignment.id)).paper.questions[0].stem, '选择题');
  const original = await loadMockPaper(db,'open');
  assert.doesNotThrow(() => validateReadyPaper(original));
  assert.equal(autoGrade(original.questions[1], ['A', 'D']), 6);
  assert.equal(autoGrade(original.questions[1], ['A', 'B', 'D']), 0);
});

test('protected answer ciphertext stays behind attempt and role checks for GET and HEAD', async t => {
  const { ask, sqlite, objects, imageReads } = fixture(t);
  const data = new TextEncoder().encode('RIFF0000WEBPimage fixture');
  const rawKey = crypto.getRandomValues(new Uint8Array(32));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const key = await crypto.subtle.importKey('raw', rawKey, 'AES-GCM', false, ['encrypt']);
  const ciphertext = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, data));
  const stored = new Uint8Array(iv.length + ciphertext.length);
  stored.set(iv);
  stored.set(ciphertext, iv.length);
  const privateObject = 'jinkaojuan/private/' + 'c'.repeat(64) + '.bin';
  objects.delete(solution);
  objects.set(privateObject, stored);
  sqlite.prepare('INSERT INTO art_mock_solution_assets VALUES(?,?,?,?)')
    .run(solution, privateObject, Buffer.from(rawKey).toString('base64'), data.length);
  const { paper, attempt } = await ask('studentA', student + 'attempts', { paperId: 'open', purpose: 'placement' });
  const forbiddenUrl = paper.studentPages[0].replace(image, solution);
  assert.equal((await ask('studentA', forbiddenUrl)).status, 404);
  assert.equal((await ask('studentA', forbiddenUrl, undefined, { method: 'HEAD' })).status, 404);
  assert.deepEqual(imageReads, []);
  const staffPaper = (await ask('admin', staff + 'papers/open')).paper;
  const head = await ask('admin', staffPaper.answerPages[0], undefined, { method: 'HEAD' });
  assert.equal(head.status, 200);
  assert.equal(head.headers.get('Content-Length'), String(data.length));
  assert.equal(head.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(head.bytes, new Uint8Array());
  const submitted = await ask('studentA', student + 'attempts/' + attempt.id + '/submit', {});
  assert.deepEqual((await ask('studentA', submitted.paper.answerPages[0])).bytes, data);
  assert.deepEqual(imageReads, [privateObject, privateObject]);
  stored[stored.length - 1] ^= 1;
  assert.equal((await ask('studentA', submitted.paper.answerPages[0])).status, 503);
});
