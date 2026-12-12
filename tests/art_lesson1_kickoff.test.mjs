import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { buildArtLesson1Kickoff, buildArtLesson1KickoffDocx, buildArtLesson1KickoffPlan } from '../art-lesson1-kickoff.mjs';
import { buildScoreLessonHandoutDocx } from '../art-docx-exports.mjs';
import worker from '../paper-worker.mjs';
import { writeRbacAccount } from '../rbac-account-store.mjs';
import { buildTeacherLesson, recordTeacherAcceptance } from '../teacher-portal.mjs';

const load = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');
const senior = 'senior_math_c1_i1';
const junior = 'junior_math_pep_c24_s1';
const closedAnswer = '本课闭卷专用答案';

async function fixture(t) {
  const sqlite = new DatabaseSync(':memory:');
  t.after(() => sqlite.close());
  sqlite.exec(load('schema.sql'));
  sqlite.exec(load('migrations/20261204_four_role_accounts.sql'));
  sqlite.exec(load('migrations/20261208_teacher_classroom.sql'));
  sqlite.exec(load('migrations/20261221_teacher_lesson_closure.sql'));
  sqlite.exec(load('migrations/20261211_art_kickoff_en_assessment.sql'));
  sqlite.exec(load('migrations/20261220_student_file_archives.sql'));
  sqlite.exec(`CREATE TABLE art_foundation_items(item_id TEXT, track TEXT, stage TEXT,subject_key TEXT,q_id TEXT,node_id TEXT,
    topic TEXT,sequence INTEGER,authored INTEGER);
    CREATE TABLE art_node_light_table(profile_id TEXT,node_id TEXT,node_title TEXT,subject_key TEXT,locked_gray INTEGER,
      initial_light TEXT,current_light TEXT,red_since_at TEXT,cleared_at TEXT,need_teacher INTEGER,teacher_note TEXT,
      review_queue_status TEXT,variant_passed INTEGER,updated_at TEXT);`);
  const db = {
    prepare(sql) {
      const bind = (...args) => ({ first: async () => sqlite.prepare(sql).get(...args),
        run: async () => ({meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}}),
        all: async () => ({results: sqlite.prepare(sql).all(...args)}) });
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
  const admin = { role: 'admin' };
  const create = async (role, name, extra) => {
    const saved = await writeRbacAccount(db, admin, { role, loginName: name, displayName: name, ...extra });
    return { ...saved.account, accessCode: saved.accessCode };
  };
  const teacher = await create('teacher', 'teacher1');
  const unrelated = await create('teacher', 'teacher2');
  const parent = await create('parent', 'guardian1');
  const student = await create('student', 'student1', { userScene: 'art_full', teacherAccountId: teacher.accountId,
    parentAccountId: parent.accountId });
  const otherScene = await create('student', 'student2', { userScene: 'senior_full', teacherAccountId: teacher.accountId });
  const id = student.studentId;
  sqlite.prepare(`INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,updated_at)
    VALUES('art_fixture',?,'student1','2026-12-01','2027-06-07','2026-12-01')`).run(id);
  sqlite.prepare(`INSERT INTO art_node_light_table(profile_id,node_id,node_title,subject_key,locked_gray,initial_light,current_light,updated_at)
    VALUES('art_fixture',?,'集合表示','math',0,'red','red','2026-12-01')`).run(senior);
  const archivedStudy = { subjectPlan: { questionSlots: [
    { slotId:'gaokao_q8',title:'单选第8题',paperQuestionTitle:'单选第8题',fullScore:5.01,plannedScore:0,use:'locked_gray' },
    { slotId:'q19b',title:'解答题第19题第2问',paperQuestionTitle:'解答题第19题',subLabel:'第2问',fullScore:9,plannedScore:0,difficulty:'压轴难题' },
    { slotId:'q1',title:'单选第1题',fullScore:5,plannedScore:5,use:'reserve' }
  ] }, groupId:'course_group', delivery:{ effectiveDays:100, course:{ subjectKey:'math' } } };
  const addPlan = sqlite.prepare(`INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,
    daily_minutes,plan_json,started_at,created_at,updated_at) VALUES (?,?,?,'senior',?,?,'2027-06-07',120,?,'2026-12-01','2026-12-01','2026-12-01')`);
  for (const subject of ['math','cn','en','hist','geo','politics']) {
    addPlan.run(`plan_${subject}`,id,subject,subject === 'math' ? 27.51 : 56,subject === 'math' ? 91.5 : 72,JSON.stringify(archivedStudy));
  }
  const addQuestion = sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
    VALUES (?,?,'math',?,'基础','填空',? ,? ,'集合须逐项核对条件。',?,?,?,?)`);
  const tag = sqlite.prepare('INSERT INTO art_foundation_items VALUES(?,?,?,?,?,?,?,?,?)');
  const add = ({ qId, stage = 'senior', node = senior, ending = '说明理由', answer = '是', track, index = 0,
    status = 'approved', variant = 0 }) => {
    addQuestion.run(qId,stage,node,`已审课堂配套题 ${qId}，${ending}。`,answer,qId,qId,status,variant);
    if (track) tag.run(`tag_${qId}`,track,stage,'math',qId,node,`主题 ${qId}`,index,1);
  };
  for (let index = 1; index <= 8; index++) add({ qId:`senior_${index}`,track:'senior_foundation',index });
  for (const n of [2,3]) add({ qId:`senior_card_${n}`,node:`senior_math_c1_i${n}`,track:'senior_foundation',index:8+n });
  for (let index = 1; index <= 5; index++) add({ qId:`junior_${index}`,stage:'junior',node:junior,track:'junior_prerequisite',index });
  add({ qId:'accept_first',ending:'验收题一',answer:`${closedAnswer}甲`,variant:1 });
  add({ qId:'accept_second',ending:'验收题二',answer:`${closedAnswer}乙`,variant:1 });
  add({ qId:'fake_review',status:'unreviewed',track:'senior_foundation',index:0 });
  const addCard = sqlite.prepare(`INSERT INTO knowledge_base (kb_id,subject_key,node_id,category,title,plain_definition,
    textbook_ref,formula_or_template,trap_comparison,svg_diagram,updated_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)`);
  addCard.run('example_set','math',senior,'基础知识','集合表示',
    '可以按共同性质说明一个集合中的元素。','人教版 A 版必修第一册第 5 页','x 满足指定条件',
    JSON.stringify([{correct:'逐个检查',trap:'遗漏边界'}]),
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 100"><circle cx="60" cy="40" r="26" fill="none" stroke="black"/></svg>', '2026-12-01');
  for (const n of [2,3]) addCard.run(`example_set_${n}`,'math',
    `senior_math_c1_i${n}`,'基础知识',`集合同章卡 ${n}`,'从题干识别已知集合。','人教版 A 版必修第一册第 5 页','核对各集合的条件','[]','', '2026-12-01');
  const lesson = { nodeIds:[senior], topics:[{nodeId:senior,acceptanceQuestionIds:['accept_first','accept_second']}],
    phaseBindings:{ mother:{questionIds:['senior_1']},acceptance:{questionIds:['accept_first','accept_second']} } };
  const addLesson = sqlite.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,
    lesson_date,lesson_json) VALUES (?,?,'plan_math','course_group','senior','math',?,'2026-12-04',?)`);
  addLesson.run('owned_first',id,6,JSON.stringify(lesson));
  addLesson.run('owned_second',id,12,JSON.stringify(lesson));
  sqlite.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json)
    VALUES ('english_first',?,'plan_en','course_group','senior','en',9,'2026-12-05',?)`).run(id,JSON.stringify({
      nodeIds: ['senior_en_c1_i1','senior_en_c1_i2'], topics: [{nodeId:'senior_en_c1_i1'},{nodeId:'senior_en_c1_i2'}],
      phaseBindings: { acceptance: { questionIds: [] } }
    }));
  return { sqlite,db,teacher,unrelated,student,otherScene,parent,admin,id,lesson };
}

test('英语首课缺题时绑定同一考点的两道验收题，讲义、老师工作台和实际成绩一致', async t => {
  const f = await fixture(t);
  const lessonId = 'english_first';
  const result = await buildArtLesson1Kickoff(f.db, f.teacher, {studentId:f.id,subjectKey:'en',lessonId});
  assert.equal(result.acceptance.canRecord,true);
  assert.equal(result.acceptance.nodeId,'senior_en_c1_i2');
  const ids = result.acceptance.questions.map(question => question.qId);
  const preview = await buildTeacherLesson(f.db, f.teacher, f.id, lessonId);
  assert.deepEqual(preview.handout.units.find(unit => unit.nodeId==='senior_en_c1_i2').acceptanceQuestions.map(q=>q.qId), ids);
  const graded = await recordTeacherAcceptance(f.db, f.teacher, {studentId:f.id,lessonId,submissionId:'proof-en-first',outcomes:[{
    nodeId:'senior_en_c1_i2',questions:ids.map(qId=>({qId,score:95}))
  }]});
  assert.equal(graded.outcomes[0].nextLight,'green');
  const renewed = await buildArtLesson1Kickoff(f.db, f.teacher, {studentId:f.id,subjectKey:'en',lessonId});
  assert.equal(renewed.acceptance.result.nextLight,'green');
});

test('艺考首课严格同节同科权限、出具真实四段 120 分钟任务并保留正式两题验收绑定', async t => {
  const f = await fixture(t);
  const opts = { studentId:f.id,subjectKey:'math',lessonId:'owned_first' };
  const handout = await buildArtLesson1Kickoff(f.db,f.teacher,opts);
  assert.equal(handout.type, 'art_lesson1_kickoff');
  assert.deepEqual(handout.segments.map(item => item.minutes), [20,20,55,25]);
  assert.equal(handout.date,'2026-12-04');
  assert.equal(handout.homework.minutes,25);
  assert.equal(handout.homework.tasks.reduce((sum,item) => sum+item.minutes,0),25);
  assert.equal(handout.orientation.baselineTotal,308);
  assert.equal(handout.orientation.targetTotal,452);
  assert.deepEqual(handout.orientation.slots.map(item => [item.label,item.fullScore]), [['单选第8题',5],['解答题第19题',9]]);
  assert.equal(handout.orientation.redCount,1);
  assert.equal(handout.warmup.passCorrect,4);
  assert.deepEqual(handout.warmup.questions.map(item => item.stage), Array(5).fill('junior'));
  assert.equal(handout.mothers.length,3);
  assert.ok(handout.mothers.every(item => item.knowledgeCard.textbookRef.includes('第 5 页')));
  assert.equal(new Set(handout.mothers.map(item=>item.knowledgeCard.id)).size,3);
  assert.deepEqual(handout.acceptance.questions.map(item => item.qId), ['accept_first','accept_second']);
  assert.equal(handout.acceptance.canRecord,true);
  assert.deepEqual(Object.values(handout.gaps), [0,0,0,0,0]);
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.unrelated,opts), { status:403 });
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.parent,opts), { status:403 });
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.otherScene,opts), { status:403 });
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.admin,{...opts,studentId:f.otherScene.studentId}), { status:403 });
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.teacher,{...opts,lessonId:'owned_second'}), { status:404 });
  await assert.rejects(buildArtLesson1Kickoff(f.db,f.teacher,{...opts,subjectKey:'geo'}), { status:404 });
  const recorded = await recordTeacherAcceptance(f.db, f.teacher, { studentId:f.id,lessonId:'owned_first',
    submissionId:'kickoff-test-attempt',outcomes:[{ nodeId:senior,questions:[{qId:'accept_first',score:100},{qId:'accept_second',score:70}] }] });
  assert.equal(recorded.outcomes[0].nextLight,'yellow');
  const after = await buildArtLesson1Kickoff(f.db,f.teacher,opts);
  assert.equal(after.acceptance.result.accuracy,85);
  assert.equal(after.acceptance.result.nextLight,'yellow');
  assert.equal(after.orientation.redCount,0);
});

test('首课候选题与正式绑定分开，授课老师 Word 有图与独立答案页，学员版闭卷题无答案', async t => {
  const f = await fixture(t);
  const proposed = await buildArtLesson1KickoffPlan(f.db, { subjectKey:'math',lesson:{ nodeIds:[senior] } });
  assert.equal(proposed.acceptance.canRecord,false);
  assert.equal(proposed.acceptanceBinding.nodeId,senior);
  assert.equal(proposed.acceptanceBinding.questionIds.length,2);
  assert.ok(!proposed.acceptanceBinding.questionIds.includes('fake_review'));
  const opts = { studentId:f.id,subjectKey:'math' };
  const teacher = await buildArtLesson1Kickoff(f.db,f.teacher,opts);
  const student = await buildArtLesson1Kickoff(f.db,f.student,opts);
  assert.ok(student.acceptance.questions.every(item => !item.answer && !item.analysis && !item.deepStudy));
  const docx = buildArtLesson1KickoffDocx({ handout:teacher });
  assert.equal(docx.fileType,'art_lesson1_kickoff');
  assert.match(docx.fileName,/艺考生第 1 节 2h 面授开班破冰与定级攻坚讲义.*数学_授课老师用\.docx$/);
  const paper = Buffer.from(docx.bytes).toString('utf8');
  assert.ok(paper.startsWith('PK'));
  assert.match(paper,/20–40 分钟/);
  assert.match(paper,/40–95 分钟/);
  assert.match(paper,/95–120 分钟/);
  assert.match(paper,/当天课后 25 分钟/);
  assert.match(paper,/word\/media\/figure-\d+\.svg/);
  const [questions,answers] = paper.split('授课老师参考答案与讲评');
  assert.match(questions,/验收题一/);
  assert.doesNotMatch(questions,new RegExp(closedAnswer));
  assert.match(answers,new RegExp(closedAnswer));
  assert.doesNotMatch(Buffer.from(buildScoreLessonHandoutDocx({ handout:student }).bytes).toString('utf8'),
    /本课闭卷专用答案|授课老师参考答案与讲评/);
});

test('唤醒优先采用真实初中数学关联节点，允许无细分目录的已审地理地基题', async t => {
  const f = await fixture(t);
  f.sqlite.exec("DELETE FROM art_foundation_items WHERE track='junior_prerequisite'");
  const math = await buildArtLesson1KickoffPlan(f.db, { subjectKey:'math',lesson:{ nodeIds:['senior_math_c60_i1'] } });
  assert.equal(math.warmup.questions.length,5);
  assert.ok(math.warmup.questions.every(question => question.manualNodeId === junior && question.stage === 'junior'));
  const add = f.sqlite.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,
    stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
    VALUES (?,'junior','geo','','基础','填空','地理入门快测题','东','图北向上时，图右指东。',?,?,'approved',0)`);
  const tag = f.sqlite.prepare("INSERT INTO art_foundation_items VALUES(?, 'junior_prerequisite','junior','geo',?,'','地图方向',?,1)");
  for (let index = 1; index <= 5; index++) {
    const id = `geo_wake_${index}`;
    add.run(id,id,id);
    tag.run(`tag_${id}`,id,index);
  }
  const geo = await buildArtLesson1KickoffPlan(f.db, { subjectKey:'geo' });
  assert.equal(geo.gaps.warmup,0);
  assert.ok(geo.warmup.questions.every(question => question.foundationTopic === '地图方向' && question.subjectKey === 'geo'));
});

test('首课导出可从下载中心生成，按老师分配和文件所有者隔离归档', async t => {
  const f = await fixture(t);
  const archived = new Map();
  const env = {
    DB: f.db, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'admin-export-test', VISION_PHOTO_SECRET: 'fixture-kickoff-key',
    DOWNLOADS_BUCKET: {
      put: async (key, body) => archived.set(key, { body, size: body.byteLength, arrayBuffer: () => new Response(body).arrayBuffer() }),
      get: async key => archived.get(key),
      delete: async key => archived.delete(key)
    }
  };
  const request = (path, code, body) => worker.fetch(new Request(`https://mrxu.uk${path}`, {
    method: body ? 'POST' : 'GET',
    headers: { 'X-Paper-Access-Code': code, 'Content-Type': 'application/json', Origin: 'https://mrxu.uk' },
    ...(body ? { body: JSON.stringify(body) } : {})
  }), env);
  const downloads = '/api/v1/downloads';
  const optionsPath = `${downloads}/kickoff-options`;
  const teacherCode = f.teacher.accessCode;
  const teacherSubject = { studentId: f.id, subjectKey: 'math', lessonId: 'owned_first' };
  const docRequest = { ...teacherSubject, docType: 'art_lesson1_kickoff', userId: f.unrelated.accountId };
  const teacherOptions = await request(optionsPath, teacherCode);
  assert.equal(teacherOptions.status, 200);
  assert.deepEqual((await teacherOptions.json()).lessons.map(lesson => lesson.lessonId), ['owned_first', 'english_first']);
  const unrelatedOptions = await request(optionsPath, f.unrelated.accessCode);
  assert.deepEqual((await unrelatedOptions.json()).lessons, []);
  for (const account of [f.student, f.parent]) {
    assert.equal((await request(optionsPath, account.accessCode)).status, 403);
    assert.equal((await request(`${downloads}/generate`, account.accessCode, docRequest)).status, 403);
  }
  assert.equal((await request(`${downloads}/generate`, f.unrelated.accessCode, docRequest)).status, 403);
  assert.equal((await request(`${downloads}/generate`, teacherCode, { docType: 'generic_doc' })).status, 403);
  assert.equal((await request(`${downloads}/generate`, teacherCode, { ...docRequest, lessonId: 'owned_second' })).status, 404);

  const generated = await request(`${downloads}/generate`, teacherCode, docRequest);
  assert.equal(generated.status, 200);
  const { file } = await generated.json();
  assert.equal(file.userId, f.teacher.accountId);
  assert.equal(Object.hasOwn(file, 'r2Key'), false);
  assert.equal([...archived.values()][0].body[0], 1);
  const download = await request(file.downloadUrl, teacherCode);
  assert.match(download.headers.get('Content-Type'), /wordprocessingml/);
  assert.match(Buffer.from(await download.arrayBuffer()).toString('utf8'), /0–20 分钟/);
  assert.equal((await request(file.downloadUrl, f.unrelated.accessCode)).status, 404);
  assert.equal((await request(file.downloadUrl, f.student.accessCode)).status, 404);
  const streamed = await request('/api/teacher/lesson/kickoff/docx', teacherCode, teacherSubject);
  assert.equal(streamed.status, 200);
  assert.equal(Buffer.from(await streamed.arrayBuffer()).subarray(0, 2).toString(), 'PK');
  assert.equal(f.sqlite.prepare('SELECT count(*) AS n FROM student_file_archives').get().n, 0);
  assert.ok([...archived.values()].every(object => object.body[0] === 1));
  const teacherArchive = await request(`${downloads}/list?userId=${f.unrelated.accountId}`, teacherCode);
  assert.equal((await teacherArchive.json()).files.filter(row => row.fileType === docRequest.docType).length, 2);

  const adminOptions = await request(optionsPath, env.ADMIN_ACCESS_CODE);
  assert.equal((await adminOptions.json()).lessons.length, 2);
  const adminExport = await request(`${downloads}/generate`, env.ADMIN_ACCESS_CODE, docRequest);
  assert.equal(adminExport.status, 200);
  const adminFile = (await adminExport.json()).file;
  assert.equal(adminFile.userId, 'admin');
  assert.equal((await request(adminFile.downloadUrl, teacherCode)).status, 404);
  assert.equal(archived.size, 3);
});
