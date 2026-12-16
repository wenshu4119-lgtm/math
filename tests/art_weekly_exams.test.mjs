import assert from 'node:assert/strict';
import {handleArtLearning} from '../src/art-learning.mjs';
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
    db, sql, pictures, services,env,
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
  sql.exec("UPDATE art_120d_questions SET grading_mode='rubric',answer='见教师版原书答案' WHERE question_id='q-1'");
  const exam = (await ask('a', student + 'start', { week: 1, subjectKey: 'math' })).exam;
  const answers = answersFor(exam.questions);
  answers['q-1'] = '待阅卷的书面答案';
  const pending = await ask('a', student + 'submit', { attemptId: exam.id, answers });
  assert.equal(pending.status, 200, JSON.stringify(pending));
  assert.equal(pending.exam.status, 'awaiting_review');
  assert.equal(pending.exam.canSelfScore, false);
  assert.equal(pending.result.pendingCount, 1);
  assert.equal(pending.result.items.find(item=>item.id==='q-1').correct,null);
  assert.equal(pending.result.gradedCount,9);
  assert.equal(pending.result.light,'green');
  assert.equal(pending.result.accuracy,100);
  assert.equal((await ask('a', student + 'self-score', { attemptId: exam.id, wrongIds: [] })).status, 403);
  const grade = await ask('teacher', staff + 'grade', {
    entries: [{ studentId: 'learner-a', attemptId: exam.id, wrongIds: ['q-1'] }]
  });
  assert.equal(grade.status, 200, JSON.stringify(grade));
  assert.equal(grade.results[0].result.accuracy, 90);
  assert.deepEqual(grade.results[0].result.wrongIds, ['q-1']);
});

test('随练有标准答案的题目先计分，其余只允许老师复核，仍与正式周测隔离', async t=>{
  const {sql,db,ask}=fixture(t);
  sql.exec("UPDATE art_120d_questions SET grading_mode='rubric',answer='暂无标准答案' WHERE question_id='q-1'");
  const {exam}=await ask('a',student+'start',{week:1,subjectKey:'math',practice:true},thursday);
  const body={attemptId:exam.id,answers:answersFor(exam.questions)};
  const pending=await ask('a',student+'submit',body,thursday);
  assert.equal(pending.result.pendingCount,1);
  assert.equal(pending.result.light,'green');
  assert.equal(pending.exam.canSelfScore,false);
  assert.equal((await ask('a',student+'self-score',{attemptId:exam.id,rightIds:['q-1']},thursday)).status,403);
  const {verifyWeeklyPractice}=await import('../src/art-weekly-exams.mjs');
  const reviewed=await verifyWeeklyPractice(db,'learner-a',exam.id,teacherId,{'q-1':0});
  assert.deepEqual(reviewed.wrongIds,['q-1']);
  assert.equal(reviewed.pendingCount,0);
  assert.equal((await ask('a',student+'submit',body,thursday)).status,200);
  assert.equal(sql.prepare('SELECT count(*) n FROM art_weekly_exam_items').get().n,0);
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
const learningSql=read('migrations/20270105_art_mistakes.sql');
function dashboard(t) {
  const {db,sql,services,env,ask}=fixture(t);
  sql.exec(read('migrations/20261227_art_gaokao_weekly.sql'));
  for(const f of ['20261216_art_classic_units','20261216_subject_levels'])sql.exec(read('migrations/'+f+'.sql'));
  const call=async (actor,path,day,body)=>{
    const url=new URL('/api/v1/art-learning/'+path,'https://example.test');
    const req=new Request(url,{headers:{Actor:actor},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});
    const res=await handleArtLearning(req,env,url,services,day);
    return {status:res.status,...await res.json()};
  };
  return {call,sql,ask,db};
}

test('旧标记迁入、两次隔日复测、错误重计、并发幂等和权限',async t=>{
  const {sql,call}=dashboard(t);
  sql.exec("INSERT INTO art_study_marks VALUES ('learner-a','100d:unmastered',1,'math','card-1','2026-12-08')");
  sql.exec(learningSql);
  sql.exec(learningSql);
  const list=day=>call('a','list?source=recitation&subject=math',day);
  const state=async day=>(await list(day)).items[0];
  const first=await state(tuesday);
  assert.equal(first.occurrences,1);
  assert.equal(first.canCheck,false);
  const answer={id:first.id,version:first.version,answer:['甲']};
  assert.equal((await call('a','check',tuesday,answer)).status,409);
  assert.equal((await call('b','question',thursday,answer)).status,409);
  assert.equal((await call('a','staff',thursday)).status,403);
  const q=await call('a','question',thursday,answer);
  assert.equal(q.status,200);
  assert.ok(!JSON.stringify(q).includes('甲'));
  const replay=await Promise.all([call('a','check',thursday,answer),call('a','check',thursday,answer)]);
  assert.deepEqual(replay.map(r=>r.status).sort(),[200,409]);
  assert.equal((await state(thursday)).streak,1);
  assert.equal((await state(thursday)).canCheck,false);
  const submit=async (day,value)=>call('a','check',day,{...await state(day),answer:[value]});
  assert.equal((await submit('2026-12-11','乙')).streak,0);
  assert.equal((await submit('2026-12-12','甲')).streak,1);
  assert.equal((await submit(sunday,'甲')).streak,2);
  assert.equal((await list(sunday)).items.length,0);
  assert.equal((await call('a','list?state=cleared',sunday)).items.length,1);
  const staff=await call('teacher','staff?studentId=learner-a',sunday);
  assert.equal(staff.status,200,JSON.stringify(staff));
  assert.equal(staff.summary.bySource.recitation.rate,100);
  assert.equal((await call('teacher','staff?studentId=learner-b',sunday)).status,403);
  assert.equal((await call('admin','staff',sunday)).summary.cleared,1);
  sql.exec("UPDATE art_study_marks SET learned_at='2026-12-14' WHERE item_id='card-1'");
  assert.equal((await state('2026-12-14')).streak,0);
  assert.equal(sql.prepare('SELECT count(*) n FROM art_mistake_checks').get().n,4);
});
test('三来源收录、短练还原原卡、提交去重、闭卷保护、周考原卷和讲义保留',async t=>{
  const {sql,call,ask}=dashboard(t);
  const old=sql.prepare('SELECT * FROM art_120d_questions').all();
  sql.exec(learningSql);
  const put=sql.prepare("INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version,state,result_json,submitted_at) VALUES (?,?,'learner-a',1,'math','initial',?,0,'submitted',?,'2026-12-08')");
  for(const [kind,id] of [['100d','part:0:card-1'],['120d','q-1']]){
    put.run('demo-'+kind,kind,JSON.stringify([id]),JSON.stringify({items:[{id,correct:false}]}));
  }
  const {exam}=await ask('a',student+'start',{week:1,subjectKey:'math',practice:true},thursday);
  assert.equal((await call('a','list',thursday)).status,409);
  const input={kind:'weekly',attempt:exam.id,item:'q-1'};
  assert.equal((await call('a','mark',thursday,{...input,item:'q-12'})).status,403);
  assert.equal((await call('a','mark',thursday,input)).status,200);
  assert.equal((await call('a','summary',thursday)).pending,3);
  const answers=answersFor(exam.questions);answers['q-1']='B';
  const done=await ask('a',student+'submit',{attemptId:exam.id,answers},thursday);
  assert.equal(done.status,200,JSON.stringify(done));
  const history=sql.prepare('SELECT * FROM art_weekly_exams').all();
  sql.exec(learningSql);
  const stats=await call('a','summary',sunday);
  for(const k of ['weekly','practice','recitation'])assert.equal(stats.bySource[k].pending,1);
  assert.equal(stats.occurrences,3);
  assert.equal((await call('a','list?subject=math&source=recitation',sunday)).items[0].title,'集合基础概念');
  assert.equal((await call('a','list?subject=phys',sunday)).status,400);
  assert.equal((await call('a','history',sunday)).records.length,1);
  assert.deepEqual(sql.prepare('SELECT * FROM art_weekly_exams').all(),history);
  assert.deepEqual(sql.prepare('SELECT * FROM art_120d_questions').all(),old);
});
test('主观复测必须由已分配老师或教务核验，学生不能自判通过',async t=>{
  const {sql,call}=dashboard(t);
  sql.exec(learningSql);
  sql.exec("UPDATE art_120d_questions SET grading_mode='rubric' WHERE question_id='q-1'; INSERT INTO art_study_marks VALUES ('learner-a','120d:unmastered',1,'math','q-1','2026-12-08')");
  const item=(await call('a','list',thursday)).items[0];
  assert.equal((await call('a','check',thursday,{...item,answer:'过程待核',correct:true})).awaiting,true);
  const held=(await call('teacher','staff?studentId=learner-a',thursday)).pending[0];
  assert.equal(held.answer,'过程待核');
  const input={studentId:'learner-a',id:held.id,version:held.version,correct:true};
  assert.equal((await call('a','grade',thursday,input)).status,403);
  assert.equal((await call('teacher','grade',thursday,input)).streak,1);
  assert.equal((await call('teacher','grade',thursday,input)).status,409);
});

test('全科卷主动标记与判错去重，非本人或未交卷不能拿题，正确重做保留原卷',async t=>{
  const {sql,call}=dashboard(t);
  sql.exec(learningSql);
  const q={id:'one',number:1,kind:'single',points:5,section:'选择题',stem:'2+3=?',choices:['A. 5','B. 6'],answer:'A'};
  sql.prepare("INSERT INTO art_gaokao_weekly_attempts(attempt_id,student_id,week_index,subject_key,opens_on,closes_on,title,total_points,duration_minutes,paper_json,started_at) VALUES('full','learner-a',1,'math','2026-12-08','2026-12-14','数学',150,120,?,'2026-12-08')").run(JSON.stringify({questions:[q]}));
  const input={kind:'gaokao',item:q.id,attempt:'full'};
  assert.equal((await call('b','mark',tuesday,input)).status,409);
  assert.equal((await call('a','mark',tuesday,input)).status,200);
  assert.equal((await call('a','list',thursday)).status,409);
  sql.exec("UPDATE art_gaokao_weekly_attempts SET status='graded',score=0,submitted_at='2026-12-08',graded_at='2026-12-08',graded_by='automatic'");
  sql.prepare("INSERT INTO art_gaokao_weekly_wrongs VALUES ('full','learner-a','math','one','gwk:full:one',?,5,0,'2026-12-08')").run(JSON.stringify(q));
  const item=(await call('a','list?source=weekly',thursday)).items[0];
  assert.equal(item.occurrences,1);
  assert.equal((await call('a','check',thursday,{...item,answer:'A'})).streak,1);
  assert.equal(sql.prepare('SELECT score FROM art_gaokao_weekly_attempts').get().score,0);
});

test('周考摘要与日历独立，正式得分、随练、历史记录和未来题目各自隔离',async t=>{
  const {sql,call,ask}=dashboard(t);
  sql.exec(learningSql);
  const scope=await call('a','week',thursday);
  assert.equal(scope.week,1);
  assert.equal(scope.scope.length,2);
  assert.equal(scope.formal.count,0);
  const {exam}=await ask('a',student+'start',{week:1,subjectKey:'math'},sunday);
  assert.equal((await call('a','week',sunday)).active.attemptId,exam.id);
  const answers=answersFor(exam.questions);
  answers['q-1']='B';
  await ask('a',student+'submit',{attemptId:exam.id,answers},sunday);
  const report=await call('a','week',sunday);
  assert.equal(report.formal.points,9);
  assert.equal(report.formal.total,10);
  assert.equal(report.formal.light,'green');
  assert.equal(report.practice.count,0);
  assert.equal((await call('b','history',sunday)).records.length,0);
});
test('古诗文和同考点加练分别记入背诵与基础，交卷和标记重复收录幂等',async t=>{
  const {sql,call}=dashboard(t);
  sql.exec(learningSql);
  sql.exec(read('migrations/20270106_art_mistake_extensions.sql'));
  sql.exec("UPDATE users SET subject_keys_json='[\"math\",\"cn\"]' WHERE student_id='learner-a'");
  sql.prepare("INSERT INTO art_classic_units VALUES ('u',1,'c',1,1,'cn',1,1,'古文','李白','语文','node',1,?,?,'batch')")
    .run(JSON.stringify({prompt:'示例 {{blank}}',answers:['甲']}),'a'.repeat(64));
  sql.exec("INSERT INTO art_classic_assignments(assignment_id,student_id,study_date,day_index,slot,unit_id,revision,level,kind,reason) VALUES ('a','learner-a','2026-12-08',1,1,'u',1,'basic','initial','测试')");
  assert.equal((await call('a','mark',tuesday,{kind:'classic',attempt:'a',item:'u'})).status,200);
  sql.exec("UPDATE art_classic_assignments SET status='submitted',total=1,correct=0,submitted_at='2026-12-08',answer_json='[]'");
  const q={id:'b',stem:'1+1=?',options:[],expected:'2',gradingMode:'exact'};
  sql.prepare("INSERT INTO art_daily_variants(student_id,subject_key,day_index,attempt_id,created_at,snapshot_json) VALUES ('learner-a','math',1,'s','2026-12-08',?)").run(JSON.stringify({items:[q]}));
  assert.equal((await call('a','mark',tuesday,{kind:'variant',attempt:'s',item:'b'})).status,200);
  sql.prepare("UPDATE art_daily_variants SET result_json=?,submitted_at='2026-12-08'").run(JSON.stringify({items:[{id:'b',correct:false}]}));
  const list=await call('a','list',thursday);
  assert.equal(list.summary.occurrences,2);
  assert.equal(list.summary.bySource.recitation.pending,1);
  assert.equal(list.summary.bySource.practice.pending,1);
  for(const i of list.items)assert.equal((await call('a','check',thursday,{...i,answer:i.kind==='classic'?['甲']:'2'})).streak,1);
});
test('物理基础训练沿用日课权限，不被周测默认六科隐藏，也不会因此放开物理周考',async t=>{
  const {sql,call}=dashboard(t);
  sql.exec(learningSql);
  sql.exec("INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,grading_mode) VALUES ('p1','physics',1,1,'速度','示例','[]','2','exact')");
  sql.exec("INSERT INTO art_study_marks VALUES ('learner-a','120d:unmastered',1,'physics','p1','2026-12-08')");
  sql.exec("INSERT INTO art_mistake_events VALUES ('learner-a','weekly','phys','p1','test','2026-12-08',1)");
  const list=await call('a','list?subject=phys',thursday);
  assert.equal(list.items.length,1);
  assert.equal(list.items[0].source,'practice');
  assert.equal(list.summary.bySource.weekly.pending,0);
  assert.equal((await call('teacher','staff?studentId=learner-a',thursday)).summary.pending,0);
  assert.equal((await call('a','question',thursday,list.items[0])).status,200);
  sql.exec("CREATE TABLE IF NOT EXISTS student_admin_settings(student_id TEXT PRIMARY KEY,art_subjects_json TEXT)");
  sql.exec("INSERT INTO student_admin_settings(student_id,art_subjects_json) VALUES ('learner-a','[\"math\"]')");
  assert.equal((await call('a','summary',thursday)).pending,0);
  assert.equal((await call('a','question',thursday,list.items[0])).status,409);
});
