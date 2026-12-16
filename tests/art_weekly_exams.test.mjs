import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { addDaysIso } from '../art-sprint-engine.mjs';
import { ART_WEEKLY_API_PREFIX as student, ADMIN_ART_WEEKLY_API_PREFIX as staff,
  handleArtWeekly, materializeArtWeekly } from '../src/art-weekly-exams.mjs';
import { artStudyWeek } from '../src/art-study-cycle.mjs';

const sunday = '2026-12-13';
const tuesday = '2026-12-08';
const thursday = '2026-12-10';
const image = 'a'.repeat(64) + '.webp';
const solution = 'b'.repeat(64) + '.webp';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const accountId = 'acct_' + 'a'.repeat(32);
const teacherId = 'acct_' + 'b'.repeat(32);
const forbidden = new Set(['answer','expected','teacher_content','teacherContent','analysis','answer_image_url','solutionImages','parts']);

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  sql.exec(readFileSync(new URL('../migrations/20270104_art_study_progress.sql', import.meta.url), 'utf8'));
  t.after(() => sql.close());
  sql.exec(read('schema.sql'));
  sql.exec(read('paper-worker.mjs').match(/CREATE TABLE IF NOT EXISTS art_node_light_table .*?(?=`)/)[0]);
  for (const migration of ['teacher_classroom', 'art_100d_universal', 'art_120d_foundation', 'art_closed_quiz',
    'art_recitation_review', 'art_weekly_exams']) {
    sql.exec(read('migrations/' + (migration === 'teacher_classroom' ? '20261208_' : '20261210_') + migration + '.sql'));
  }
  const statement = (query, args = []) => ({
    bind: (...args) => statement(query, args),
    first: async () => sql.prepare(query).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(query).all(...args) }),
    run: async () => ({ meta: sql.prepare(query).run(...args) }),
    execute() {
      const stmt = sql.prepare(query);
      return stmt.columns().length ? { results: stmt.all(...args) } : { meta: stmt.run(...args) };
    }
  });
  const db = { prepare: statement, async batch(statements) {
    sql.exec('BEGIN');
    try {
      const data = statements.map(stmt => stmt.execute());
      sql.exec('COMMIT');
      return data;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  } };
  const identities = {
    admin: { role: 'admin', accountId: 'admin' },
    teacher: { role: 'teacher', accountId: teacherId, sessionAccount: true },
    a: { role: 'student', studentId: 'learner-a', gradeBand: 'art' },
    b: { role: 'student', studentId: 'learner-b', gradeBand: 'art' }
  };
  const services = {
    reply: (body, status, headers) => Response.json(body, { status, headers }),
    sameOrigin: () => true, readJsonBody: request => request.json(),
    resolveAccessIdentity: request => identities[request.headers.get('Actor')],
    loadSceneAccount: async () => ({ learnerCategory: 'art_full' })
  };
  const pictures = [];
  const get = async name => {
    pictures.push(name);
    return { body: new Uint8Array(12), size: 12 };
  };
  const env = { DB: db, DOWNLOADS_BUCKET: { get, head: get }, ART_QUIZ_ANSWERS: { get, head: get } };
  sql.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('learner-a','学员甲','senior','高三','graduation_sprint','湖北'),
      ('learner-b','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band) VALUES
      ('learner-a','${accountId}','student','art_full','["math"]','art'),
      ('${teacherId}','${teacherId}','teacher','online_member','[]',NULL);
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment','${accountId}','${teacherId}','${teacherId}','math',datetime('now'));
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
      VALUES ('p-a','learner-a','学员甲','2026-12-08','2027-07-31','["math"]'),
        ('p-b','learner-b','学员乙','2026-12-08','2027-07-31','["math"]');
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('learner-a','${tuesday}'),('learner-b','${tuesday}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('learner-a','${tuesday}'),('learner-b','${tuesday}');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
      VALUES ('set-n','senior','math','数学',3,'集合基础概念'),('func-n','senior','math','数学',3,'函数基础概念');
  `);
  const recite = sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,chapter,teacher_recite_content,
    student_test_content,answers,answer_mode) VALUES (?,'math',?,?,'集合基础概念','老师专用参考','第几项 {{blank}}','["甲"]','auto')`);
  const foundation = sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,
    analysis,images,solution_images,grading_mode) VALUES (?,'math',?,?,'考点1/函数基础概念','题干 {{image:1}}','["A.甲","B.乙"]','A',
    '教师解析',?,?,'choice')`);
  for (let day = 1; day <= 12; day++) {
    recite.run('card-' + day, day, day);
    foundation.run('q-' + day, day, day, JSON.stringify(['art-120d/' + image]), JSON.stringify(['art-120d/' + solution]));
  }
  return {
    db, sql, pictures,
    ask: async (actor, route, input, today = sunday) => {
      const url = new URL(route, 'https://example.test');
      const req = new Request(url, { headers: { Actor: actor }, method: input === undefined ? 'GET' : 'POST',
        body: input === undefined ? undefined : JSON.stringify(input) });
      const response = await handleArtWeekly(req, env, url, services, today);
      return { status: response.status, ...(response.headers.get('Content-Type')?.includes('json') ? await response.json() : {}) };
    }
  };
}

function assertClosed(value) {
  if (!value || typeof value !== 'object') return;
  for (const [key, nested] of Object.entries(value)) {
    assert.equal(forbidden.has(key), false, 'closed response contains ' + key);
    assertClosed(nested);
  }
}

function answersFor(questions) {
  return Object.fromEntries(questions.map(question => [question.id, question.blankCount ? ['甲'] : 'A']));
}

test('周二至次周一每天可随练，仅取已开放内容且不计入正式周测成绩', async t => {
  const { ask, sql } = fixture(t);
  const target = { week: 1, subjectKey: 'math', practice: true };
  for (let offset = 0; offset < 7; offset++) {
    const today = addDaysIso(tuesday, offset);
    const { weeks } = await ask('a', student + 'calendar', undefined, today);
    assert.equal(weeks[0].practiceAvailable, true, today);
    assert.equal(weeks[1].practiceAvailable, false, today);
    const { exam } = await ask('a', student + 'start', target, today);
    assert.equal(exam.questions.length, 2 * Math.min(offset + 1, 5), today);
    assert.ok(exam.questions.every(item => item.sourceDate <= today), today);
    const grade = await ask('a', student + 'submit', { attemptId: exam.id, answers: answersFor(exam.questions) }, today);
    assert.equal(grade.result.accuracy, 100, today);
  }
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_weekly_exams WHERE practice=0').get().n, 0);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_weekly_exam_items').get().n, 0);
  assert.equal(sql.prepare("SELECT COUNT(*) AS n FROM teacher_classroom_assessments WHERE lesson_id='art-weekly:1'").get().n, 0);
});

test('practice only uses released dates, Sunday official excludes day six, and a snapshot cannot be altered or read by siblings', async t => {
  const { ask, sql, pictures } = fixture(t);
  sql.exec(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,grading_mode)
    VALUES ('q-1-alt','math',1,100,'考点1/函数基础概念','同日另一题','["A.甲","B.乙"]','A','choice')`);
  const target = { week: 1, subjectKey: 'math' };
  assert.equal((await ask('a', student + 'calendar', undefined, thursday)).weeks[0].available, false);
  assert.equal((await ask('a', student + 'start', target, thursday)).status, 409);
  const practice = (await ask('a', student + 'start', { ...target, practice: true }, thursday)).exam;
  assert.equal(practice.questions.length, 6);
  assert.ok(practice.questions.every(item => item.sourceDay >= 1 && item.sourceDay <= 3));
  assert.ok(practice.questions.some(item => item.id === 'q-1-alt'));
  assert.ok(practice.questions.every(item => item.id !== 'q-1'));
  assertClosed(practice);
  assert.equal((await ask('a', student + 'abandon', { attemptId: practice.id })).status, 200);
  const chosen = await ask('a', student + 'start', target);
  assert.equal(chosen.status, 200, JSON.stringify(chosen));
  const paper = chosen.exam;
  assert.equal(paper.questions.length, 10);
  assert.ok(paper.questions.filter(q => q.sourceType === '120d').every(q => q.selectionMode === 'single' && q.multipleChoice === false));
  assert.ok(paper.questions.every(item => item.sourceDay >= 1 && item.sourceDay <= 5 && item.sourceDate < sunday));
  assertClosed(chosen);
  assert.equal((await ask('b', student + 'result?attemptId=' + paper.id)).status, 404);
  const src = paper.questions.find(item => item.sourceType === '120d').images[0];
  assert.equal((await ask('a', src)).status, 200);
  assert.equal((await ask('a', src.replace('role=question', 'role=solution'))).status, 404);
  assert.deepEqual(pictures, ['art-120d/' + image]);
  assert.throws(() => sql.exec(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version)
    VALUES ('forbidden','120d','learner-a',1,'math','initial','["q-1"]',0)`), /quiz_in_progress/);

  sql.exec("UPDATE art_120d_questions SET answer='B' WHERE question_id='q-1'");
  const submitted = answersFor(paper.questions);
  submitted['q-5'] = 'B';
  assert.equal((await ask('a', student + 'submit', { attemptId: paper.id, answers: { 'q-6': 'A' } })).status, 400);
  const grade = await ask('a', student + 'submit', { attemptId: paper.id, answers: submitted });
  assert.equal(grade.status, 200, JSON.stringify(grade));
  assert.equal(grade.result.accuracy, 90);
  assert.deepEqual(grade.result.wrongIds, ['q-5']);
  assert.equal(grade.result.items.find(item => item.id === 'q-1').expected, 'A');
  assert.equal(grade.result.items.find(item => item.id === 'q-1').correct, true);
  assert.equal(grade.result.light, 'green');
  assert.equal((await ask('a', src.replace('role=question', 'role=solution'))).status, 200);
  assert.equal(sql.prepare("SELECT COUNT(*) AS c FROM art_weekly_exam_items WHERE exam_id=?").get(paper.id).c, 10);
  assert.equal(sql.prepare("SELECT current_light FROM art_node_light_table WHERE profile_id='p-a' AND node_id='func-n'").get().current_light, 'yellow');
  const retry = (await ask('a', student + 'retry', { attemptId: paper.id, mode: 'wrong_only' })).exam;
  assert.deepEqual(retry.questions.map(question => question.id), ['q-5']);
  const corrected = await ask('a', student + 'submit', { attemptId: retry.id, answers: { 'q-5': 'A' } });
  assert.equal(corrected.result.accuracy, 100);
  assert.equal(corrected.result.total, 10);
  assert.equal(corrected.result.attemptCount, 2);
  assert.equal(sql.prepare("SELECT COUNT(*) AS c FROM art_weekly_exam_items WHERE exam_id=?").get(retry.id).c, 0);
  assert.deepEqual((await ask('a', student + 'result?attemptId=' + paper.id)).result.wrongIds, ['q-5']);
});

test('周测交卷与错题重测忽略默写标点并给出逐空反馈', async t => {
  const { ask, sql } = fixture(t);
  sql.prepare("UPDATE art_100d_items SET answers=? WHERE item_id IN ('card-1','card-2','card-3')")
    .run(JSON.stringify(['任意两个不同元素，不能相等']));
  const exam = (await ask('a', student + 'start', { week: 1, subjectKey: 'math' })).exam;
  const result = await ask('a', student + 'submit', { attemptId: exam.id, answers: {
    ...answersFor(exam.questions), 'card-1': ['任意两个不同元素,不能相等'], 'card-2': ['任意两个不同元素 不能相等'],
    'card-3': ['任意两个不同元素，可以相等']
  } });
  assert.equal(result.status, 200, JSON.stringify(result));
  assert.deepEqual(result.result.wrongIds, ['card-3']);
  for (const id of ['card-1', 'card-2']) {
    const part = result.result.items.find(item => item.id === id).parts[0];
    assert.equal(part.feedback, '关键步骤与核心内容正确，已判定过关');
  }
  assert.ok(result.result.items.find(item => item.id === 'card-3').parts[0].feedback);
  const retry = (await ask('a', student + 'retry', { attemptId: exam.id, mode: 'wrong_only' })).exam;
  assert.deepEqual(retry.questions.map(item => item.id), ['card-3']);
  const corrected = await ask('a', student + 'submit', { attemptId: retry.id, answers: { 'card-3': ['任意两个不同元素不能相等'] } });
  assert.equal(corrected.result.accuracy, 100);
});

test('scheduler materializes each Sunday without opening answers, and linked teacher can batch mark the original paper', async t => {
  const { ask, db, sql } = fixture(t);
  sql.exec(`DELETE FROM art_100d_enrollments WHERE student_id='learner-b';
    DELETE FROM art_120d_enrollments WHERE student_id='learner-b';
    INSERT INTO users(student_id,user_scene,subject_keys_json) VALUES ('learner-b','art_full','["math"]');`);
  const target = { week: 2, subjectKey: 'math' };
  const second = artStudyWeek(tuesday, 2).weeklyDate;
  assert.deepEqual(await materializeArtWeekly(db, '2026-12-19'), { generated: 0 });
  assert.deepEqual(await materializeArtWeekly(db, second), { generated: 2 });
  assert.equal(sql.prepare("SELECT start_date FROM art_100d_enrollments WHERE student_id='learner-b'").get().start_date, tuesday);
  assert.equal(sql.prepare("SELECT start_date FROM art_120d_enrollments WHERE student_id='learner-b'").get().start_date, tuesday);
  assert.deepEqual(await materializeArtWeekly(db, second), { generated: 0 });
  assert.equal((await ask('teacher', staff + 'paper', { ...target, studentId: 'learner-b' }, second)).status, 403);
  const teacher = await ask('teacher', staff + 'paper', { ...target, studentId: 'learner-a' }, second);
  assert.equal(teacher.status, 200, JSON.stringify(teacher));
  assertClosed(teacher);
  assert.ok(teacher.exam.questions.every(item => item.sourceDay >= 7 && item.sourceDay <= 11));
  const entry = { studentId: 'learner-a', attemptId: teacher.exam.id, wrongIds: ['q-7','card-7'], deductions: {} };
  const grade = await ask('teacher', staff + 'grade', { entries: [entry] }, second);
  assert.equal(grade.status, 200, JSON.stringify(grade));
  assert.equal(grade.results[0].result.light, 'yellow');
  assert.equal(grade.results[0].result.accuracy, 80);
  assert.equal((await ask('teacher', staff + 'grade', { entries: [entry] }, second)).status, 200);
  assert.equal((await ask('teacher', staff + 'grade', { entries: [{ ...entry, wrongIds: [] }] }, second)).status, 409);
  assert.equal(sql.prepare('SELECT COUNT(*) AS c FROM teacher_classroom_assessments WHERE student_id=?').get('learner-a').c, 1);
});

test('different legacy enrollments project course assignments onto the same physical teaching week', async t => {
  const { ask, sql } = fixture(t);
  sql.exec("UPDATE art_100d_enrollments SET start_date='2026-12-01' WHERE student_id='learner-a'");
  const opened = await ask('a', student + 'start', { week: 1, subjectKey: 'math' });
  assert.equal(opened.status, 200, JSON.stringify(opened));
  const cards = opened.exam.questions.filter(item => item.sourceType === '100d');
  const foundation = opened.exam.questions.filter(item => item.sourceType === '120d');
  assert.deepEqual(cards.map(item => item.sourceDay), [7, 8, 9, 10, 11]);
  assert.deepEqual(foundation.map(item => item.sourceDay), [1, 2, 3, 4, 5]);
  assert.deepEqual(cards.map(item => item.sourceDate), foundation.map(item => item.sourceDate));
  assert.equal(cards.at(-1).sourceDate, '2026-12-12');
});

test('geography weekly papers draw from both courses on days 1–5 and update the linked geography light', async t => {
  const { ask, sql } = fixture(t);
  sql.exec(read('migrations/20261210_geo_120d.sql'));
  sql.exec(`UPDATE users SET subject_keys_json='["geo"]' WHERE student_id='learner-a';
    UPDATE art_student_profiles SET selected_subjects_json='["geo"]' WHERE student_id='learner-a';
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
      VALUES ('geo-node','senior','geo','地理',3,'等高线地形图');`);
  const card = sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,chapter,teacher_recite_content,
    student_test_content,answers,answer_mode) VALUES (?,'geo',?,?,'等高线地形图','线密坡陡','线密坡{{blank}}','["陡"]','auto')`);
  const exercise = sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,
    answer,analysis,grading_mode,source) VALUES (?,'geo',?,?,'地形图判读','图中坡面较陡的是哪一处？','["A. 甲","B. 乙"]','A',
    '甲处等高线密集。','choice','{"manualNodeId":"geo-node"}')`);
  for (let day = 1; day <= 7; day++) {
    card.run('geo-card-' + day, day, day);
    exercise.run('geo-exercise-' + day, day, day);
  }
  const target = { week: 1, subjectKey: 'geo' };
  assert.equal((await ask('a', student + 'start', target, thursday)).status, 409);
  const opened = await ask('a', student + 'start', target);
  assert.equal(opened.status, 200, JSON.stringify(opened));
  assertClosed(opened);
  const { exam } = opened;
  assert.equal(exam.subjectKey, 'geo');
  assert.deepEqual(exam.questions.filter(item => item.sourceType === '120d').map(item => item.id),
    ['geo-exercise-1','geo-exercise-2','geo-exercise-3','geo-exercise-4','geo-exercise-5']);
  assert.deepEqual(exam.questions.filter(item => item.sourceType === '100d').map(item => item.sourceDay), [1,2,3,4,5]);
  const graded = await ask('a', student + 'submit', { attemptId: exam.id,
    answers: Object.fromEntries(exam.questions.map(item => [item.id, item.blankCount ? ['陡'] : 'A'])) });
  assert.equal(graded.status, 200, JSON.stringify(graded));
  assert.equal(graded.result.light, 'green');
  const light = sql.prepare("SELECT current_light FROM art_node_light_table WHERE profile_id='p-a' AND node_id='geo-node'").get();
  assert.equal(light.current_light, 'green');
});

test('a formal scan-based question can await manual marking while the learner cannot assign their own official score', async t => {
  const { ask, sql } = fixture(t);
  sql.exec("UPDATE art_120d_questions SET grading_mode='rubric' WHERE question_id='q-1'");
  const exam = (await ask('a', student + 'start', { week: 1, subjectKey: 'math' })).exam;
  const answers = answersFor(exam.questions);
  answers['q-1'] = '待阅卷的书面答案';
  const pending = await ask('a', student + 'submit', { attemptId: exam.id, answers });
  assert.equal(pending.status, 200, JSON.stringify(pending));
  assert.equal(pending.exam.status, 'awaiting_review');
  assert.equal(pending.exam.canSelfScore, false);
  assert.equal(pending.result.pendingCount, 1);
  assert.equal((await ask('a', student + 'self-score', { attemptId: exam.id, wrongIds: [] })).status, 403);
  const grade = await ask('teacher', staff + 'grade', {
    entries: [{ studentId: 'learner-a', attemptId: exam.id, wrongIds: ['q-1'] }]
  });
  assert.equal(grade.status, 200, JSON.stringify(grade));
  assert.equal(grade.results[0].result.accuracy, 90);
  assert.deepEqual(grade.results[0].result.wrongIds, ['q-1']);
});

test('旧周测文本草稿按当前考卷校验版本并支持恢复', async t => {
  const { ask } = fixture(t);
  const target = { week: 1, subjectKey: 'math' };
  const { exam } = await ask('a', student + 'start', target);
  const answers = answersFor(exam.questions);
  const draft = { attemptId: exam.id, inputMode: 'online', revision: 0, answers, strokes: {} };
  assert.equal((await ask('a', student + 'quiz/draft', draft)).revision, 1);
  const resumed = await ask('a', student + 'result?attemptId=' + exam.id);
  assert.deepEqual(resumed.exam.draft.answers, answers);
  assert.equal((await ask('a', student + 'submit', { attemptId: exam.id, answers })).error, 'draft_conflict');
  assert.equal((await ask('a', student + 'submit', { attemptId: exam.id, answers, revision: 1 })).status, 200);
});
