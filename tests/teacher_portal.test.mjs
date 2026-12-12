import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';
import worker from '../paper-worker.mjs';
import {writeRbacAccount} from '../rbac-account-store.mjs';
import {loadReportProgress} from '../combat-upgrade-engine.mjs';
import {FULL_MANUAL_CATALOG} from '../manual-catalog.mjs';

const load = path => readFileSync(new URL(path, import.meta.url),'utf8');
const senior = FULL_MANUAL_CATALOG.senior.math.flatNodes[0];
const junior = FULL_MANUAL_CATALOG.junior.math.flatNodes.find(node => node.nodeId.startsWith('junior_math_pep_'));

function fixture() {
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(load('../schema.sql'));
  sqlite.exec(load('../migrations/20261204_four_role_accounts.sql'));
  sqlite.exec(load('../migrations/20261208_teacher_classroom.sql'));
  sqlite.exec(load('../migrations/20261221_teacher_lesson_closure.sql'));
  sqlite.exec(load('../migrations/20261208_teacher_classroom.sql'));
  sqlite.exec(load('../migrations/20261220_student_file_archives.sql'));
  sqlite.exec(load('../migrations/20261220_teacher_lesson_notice_reads.sql'));
  const DB = {
    prepare(sql) {
      const bind = (...args) => ({
        first: async () => sqlite.prepare(sql).get(...args),
        all: async () => ({results:sqlite.prepare(sql).all(...args)}),
        run: async () => ({meta:{changes:Number(sqlite.prepare(sql).run(...args).changes)}})
      });
      return {...bind(),bind};
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const values = [];
        for (const stmt of statements) values.push(await stmt.run());
        sqlite.exec('COMMIT');
        return values;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
  const archives = new Map();
  const env = {DB,ADMIN_ACCESS_CODE:'legacy-test-admin',VISION_PHOTO_SECRET:'fixture-archive-key',RBAC_STRICT_ACCOUNTS:'true',DOWNLOADS_BUCKET:{
    put:async (key,bytes) => archives.set(key,bytes),delete:async key => archives.delete(key),
    get:async key => archives.has(key) ? {arrayBuffer:async () => new Response(archives.get(key)).arrayBuffer()} : null
  }};
  const names=new Map(),loggedIn=new Map();
  const create = async(role,loginName,extra={}) => {
    const saved=await writeRbacAccount(DB,{role:'admin'}, {role,loginName,displayName:loginName,...extra});
    names.set(saved.accessCode,loginName);
    return saved;
  };
  const call = async(path,opts={}) => {
    // Backfilled identities must use the real unified session, never a retired access code.
    const username=names.get(opts.code);
    if (username && sqlite.prepare("SELECT 1 FROM users WHERE username=?").get(username)) {
      if (!loggedIn.has(username)) {
        const auth=await call('/api/auth/login',{body:{account:username,password:opts.code}});
        assert.equal(auth.status,200,await auth.clone().text());
        loggedIn.set(username,auth.headers.get('Set-Cookie').split(';')[0]);
      }
      opts={...opts,code:null,cookie:loggedIn.get(username)};
    }
    return worker.fetch(new Request('https://mrxu.uk'+path,{
    method:opts.body?'POST':'GET',
    headers:{...(opts.code?{'X-Paper-Access-Code':opts.code}:{}),...(opts.cookie?{Cookie:opts.cookie}:{}),
      ...(opts.body?{'Content-Type':'application/json',Origin:opts.origin||'https://mrxu.uk'}:{})},
    ...(opts.body?{body:JSON.stringify(opts.body)}:{})
  }),env);
  };
  return { sqlite,DB,env,archives,create,call };
}

function seedQuestions(sqlite, stage, node, ids) {
  const add = sqlite.prepare("INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant) VALUES (?,?,'math',?,'基础','填空','已审核的课堂试题文字','1','本题使用基础公式。',?,?,'approved',?)");
  ids.forEach((id,index) => add.run(id,stage,node.nodeId,id,id,Number(index>0)));
}

function seedLesson(sqlite, studentId, lessonId, ids, extra = []) {
  const planId = 'plan_'+lessonId;
  const items = [[senior, ids], ...extra];
  const topics = items.map(([node, questions]) => ({nodeId:node.nodeId,nodeTitle:node.title,acceptanceQuestionIds:questions.slice(1)}));
  const data = {nodeIds:topics.map(topic => topic.nodeId), topics,
    phaseBindings:{mother:{questionIds:items.map(([, questions]) => questions[0])},acceptance:{questionIds:topics.flatMap(topic => topic.acceptanceQuestionIds)}}};
  sqlite.prepare("INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,daily_minutes,plan_json,started_at,created_at,updated_at) VALUES (?,?,'math','senior',20,90,'2027-06-07',120,?,'2026-12-01','2026-12-01','2026-12-01')").run(planId,studentId,JSON.stringify({startDate:'2026-12-01',studyMode:'full_time',maxScore:150,
    subjectPlan:{label:'数学'},delivery:{effectiveDays:180,course:{subjectKey:'math'}}}));
  sqlite.prepare("INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json) VALUES (?,?,?,?,'senior','math',1,'2026-12-03',?)").run(lessonId,studentId,planId,planId,JSON.stringify(data));
}

function reserveLesson(sqlite,studentId,lessonId) {
  sqlite.exec(load('../migrations/20261216_unified_accounts_backfill.sql'));
  const booking=sqlite.prepare(`INSERT INTO lesson_reservations(id,source,student_id,teacher_id,lesson_id,subject,lesson_date,start_minute,end_minute)
    SELECT 'slot_'||l.lesson_id,'score',l.user_id,a.teacher_id,l.lesson_id,l.subject,l.lesson_date,510,630
    FROM user_lesson_plans l JOIN lesson_active_assignments a ON a.student_id=l.user_id AND a.subject=l.subject
    WHERE l.user_id=? AND l.lesson_id=? RETURNING version`).get(studentId,lessonId);
  return {bookingVersion:booking.version,confirmUsage:true};
}

test('Teacher downloads stay private. An explicit versioned dispatch and timed key have separate access checks', async () => {
  const {sqlite,archives,create,call,DB:fixtureDb} = fixture();
  const t = await create('teacher','teacher_alpha');
  const otherTeacher = await create('teacher','teacher_beta');
  const z = t.account.accountId;
  const parent = await create('parent','parent_alpha');
  const mine = await create('student','student_alpha',{userScene:'senior_full',teacherAccountId:z,parentAccountId:parent.account.accountId});
  const burst = await create('student','student_burst',{userScene:'junior_burst',subjectKeys:['math'],teacherAccountId:z});
  const unrelated = await create('student','student_beta',{userScene:'senior_full',teacherAccountId:otherTeacher.account.accountId});
  seedQuestions(sqlite,'senior',senior,['lesson_m','lesson_a','lesson_b']);
  seedQuestions(sqlite,'junior',junior,['burst_m','burst_a','burst_b']);
  seedLesson(sqlite,mine.account.studentId,'lesson_public',['lesson_m','lesson_a','lesson_b']);
  seedLesson(sqlite,unrelated.account.studentId,'lesson_other',['lesson_m','lesson_a','lesson_b']);
  const roster = await call('/api/teacher/roster',{code:t.accessCode});
  assert.equal(roster.status,200);
  const dto = await roster.json();
  assert.deepEqual(dto.students.map(row=>row.studentAlias),['student_alpha','student_burst']);
  assert.deepEqual(dto.lessons.map(row=>row.lessonId),['lesson_public']);
  assert.equal((await call('/api/teacher/student?studentId='+unrelated.account.studentId,{code:t.accessCode})).status,403);
  assert.equal((await call('/api/teacher/lesson/preview?studentId='+mine.account.studentId+'&lessonId=lesson_other',{code:t.accessCode})).status,404);
  assert.equal((await call('/api/teacher/roster',{code:mine.accessCode})).status,403);
  assert.equal((await call('/api/qbank/stats',{code:t.accessCode})).status,403);
  const lesson = await call('/api/teacher/lesson/docx',{code:t.accessCode,body:{studentId:mine.account.studentId,lessonId:'lesson_public'}});
  assert.equal(lesson.status,200);
  const lessonBytes = Buffer.from(await lesson.arrayBuffer());
  assert.equal(lessonBytes.subarray(0,2).toString(),'PK');
  const burstWord = await call('/api/teacher/burst/docx',{code:t.accessCode,body:{studentId:burst.account.studentId,subjectKey:'math',nodeIds:[junior.nodeId]}});
  assert.equal(burstWord.status,200);
  assert.equal(Buffer.from(await burstWord.arrayBuffer()).subarray(0,2).toString(),'PK');
  assert.equal((await call('/api/teacher/burst/docx',{code:t.accessCode,body:{studentId:burst.account.studentId,subjectKey:'math',nodeIds:[senior.nodeId]}})).status,422);
  assert.match(lessonBytes.toString(),/授课老师参考答案与讲评/);
  assert.equal(archives.size,0);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM student_file_archives').get().n,0);
  const route = '/api/v1/student-file-archives';
  const target = route + '?studentId=' + mine.account.studentId + '&category=lesson_handout&subject=math';
  const notes = () => call('/api/workbench/notices',{code:mine.accessCode}).then(r=>r.json());
  assert.deepEqual((await (await call(target,{code:mine.accessCode})).json()).files,[]);
  assert.doesNotMatch(JSON.stringify(await notes()), /新讲义已归档/);
  const request = {studentId:mine.account.studentId,lessonId:'lesson_public'};
  const operate = (action,body,code=t.accessCode)=>call('/api/teacher/lesson/'+action,{code,body});
  assert.equal((await operate('student-docx',request,mine.accessCode)).status,403);
  const sheet = await operate('student-docx',request);
  const version = sheet.headers.get('X-Worksheet-Version');
  const sheetBytes = Buffer.from(await sheet.arrayBuffer());
  assert.equal(sheet.status,200,sheetBytes.toString().slice(0,120));
  assert.match(version,/^[a-f0-9]{64}$/);
  assert.match(sheetBytes.toString(), /已审核的课堂试题文字/);
  assert.doesNotMatch(sheetBytes.toString(), /参考答案|本题使用基础公式|老师参考|解题通法/);
  assert.equal(archives.size,0);
  const send = {...request,version,recipientId:mine.account.studentId};
  assert.equal((await operate('dispatch',{...send,recipientId:unrelated.account.studentId})).status,409);
  assert.equal((await operate('dispatch',{...send,version:'stale'})).status,409);
  assert.equal((await operate('dispatch',send,otherTeacher.accessCode)).status,403);
  assert.equal((await operate('release',{...send,releaseAt:new Date(Date.now()+3600000).toISOString()})).status,409);
  const sent = await operate('dispatch',send);
  assert.equal(sent.status,200,await sent.clone().text());
  assert.equal((await operate('dispatch',send)).status,200);
  assert.equal(archives.size,1);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM student_file_archives').get().n,1);
  for (const encrypted of archives.values()) assert.equal(encrypted[0],1);
  const own = await call(target,{code:mine.accessCode});
  assert.equal(own.status,200,await own.clone().text());
  const [{downloadUrl, source, ...metadata}] = (await own.json()).files;
  assert.equal(source,'教师派发学生版');
  assert.equal(Object.hasOwn(metadata,'r2Key'),false);
  for (const code of [mine.accessCode,parent.accessCode,t.accessCode,'legacy-test-admin']) {
    const list = await call(target,{code});
    assert.equal(list.status,200,await list.clone().text());
    assert.equal((await list.json()).files.length,1);
    const download = await call(downloadUrl,{code});
    assert.equal(download.status,200,await download.clone().text().catch(() => ''));
    assert.equal(download.headers.get('Cache-Control'),'private, no-store');
    const bytes = Buffer.from(await download.arrayBuffer());
    assert.notDeepEqual(bytes,lessonBytes);
    assert.doesNotMatch(bytes.toString(),/参考答案|本题使用基础公式/);
    assert.match(bytes.toString(), /已审核的课堂试题文字/);
  }
  const key = {...send,releaseAt:new Date(Date.now()+3600000).toISOString()};
  assert.equal((await operate('release',{...send,releaseAt:'2021-01-01T00:00:00Z'})).status,409);
  const scheduled = await operate('release',key);
  assert.equal(scheduled.status,200,await scheduled.clone().text());
  assert.equal((await operate('release',key)).status,200);
  assert.equal(archives.size,2);
  const id = sqlite.prepare('SELECT answer_id FROM lesson_material_deliveries').get().answer_id;
  const keyPath = route+'/'+id+'/download';
  for (const code of [mine.accessCode,parent.accessCode]) {
    assert.equal((await call(keyPath,{code})).status,404);
    assert.equal((await (await call(target,{code})).json()).files.length,1);
  }
  const guard = (await import('../src/lesson-answer-guard.mjs')).guardLessonAnswers;
  await assert.rejects(guard(fixtureDb,send.studentId,['lesson_a']),/当堂验收/);
  sqlite.prepare('UPDATE student_file_archives SET created_at=? WHERE id=?').run('2026-01-01T00:00:00Z',id);
  sqlite.exec("UPDATE lesson_material_deliveries SET release_at='2026-01-01T00:00:00Z'");
  await guard(fixtureDb,send.studentId,['lesson_b']);
  const answers = await call(keyPath,{code:mine.accessCode});
  assert.equal(answers.status,200);
  const keyContents = Buffer.from(await answers.arrayBuffer()).toString();
  assert.match(keyContents,/参考答案/);
  assert.doesNotMatch(keyContents,/授课老师参考答案与讲评/);
  assert.equal((await call(keyPath,{code:unrelated.accessCode})).status,403);
  assert.equal((await call(downloadUrl,{code:unrelated.accessCode})).status,403);
  assert.equal((await call(downloadUrl,{code:otherTeacher.accessCode})).status,403);
  assert.equal((await call(target,{code:unrelated.accessCode})).status,403);
  assert.equal((await call(downloadUrl)).status,401);
  assert.equal(lesson.headers.get('Cache-Control'),'private, no-store');
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM user_download_files WHERE user_id=?').get(mine.account.studentId).n,0);
});

test('Teacher confirmations grade exact two approved lesson IDs, are replay-safe, and respect later reassignment', async () => {
  const {sqlite,create,call,DB} = fixture();
  const t = await create('teacher','teacher_alpha');
  const otherTeacher = await create('teacher','teacher_beta');
  const mine = await create('student','student_alpha',{userScene:'senior_full',teacherAccountId:t.account.accountId});
  const studentId = mine.account.studentId;
  seedQuestions(sqlite,'senior',senior,['lesson_m','lesson_a','lesson_b','unbound_c']);
  seedLesson(sqlite,studentId,'lesson_1',['lesson_m','lesson_a','lesson_b']);
  const body = {studentId,lessonId:'lesson_1',submissionId:'submission-safe-1',outcomes:[{nodeId:senior.nodeId,questions:[
    {qId:'lesson_a',score:89},{qId:'lesson_b',score:90}
  ]}]};
  const route = '/api/teacher/acceptance';
  assert.equal((await call(route,{code:mine.accessCode,body})).status,403);
  assert.equal((await call(route,{code:t.accessCode,body,origin:'https://example.org'})).status,403);
  const changed = {...body,outcomes:[{...body.outcomes[0],questions:[{qId:'lesson_a',score:100},{qId:'unbound_c',score:100}]}]};
  assert.equal((await call(route,{code:t.accessCode,body:changed})).status,422);
  const accepted = await call(route,{code:t.accessCode,body});
  assert.equal(accepted.status,200,await accepted.clone().text());
  const fresh = await accepted.json();
  assert.equal(fresh.outcomes[0].accuracy, 89.5);
  assert.equal(fresh.outcomes[0].nextLight,'yellow');
  assert.equal((await (await call(route,{code:t.accessCode,body})).json()).assessmentId,fresh.assessmentId);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM teacher_classroom_assessments').get().n,1);
  assert.equal(sqlite.prepare('SELECT count(*) AS n FROM user_question_logs').get().n,2);
  const edge = {...body,submissionId:'submission-safe-edge',outcomes:[{...body.outcomes[0],questions:[
    {qId:'lesson_a',score:79},{qId:'lesson_b',score:80}
  ]}]};
  const {outcomes:[red]} = await (await call(route,{code:t.accessCode,body:edge})).json();
  assert.deepEqual([red.accuracy,red.passed,red.nextLight],[79.5,false,'red']);
  assert.equal(sqlite.prepare('SELECT light_status FROM student_manual_progress WHERE student_id=?').get(studentId).light_status,'red');
  const newScore = {...body,submissionId:'submission-safe-2',outcomes:[{...body.outcomes[0],questions:[
    {qId:'lesson_a',score:100},{qId:'lesson_b',score:100}
  ]}]};
  assert.equal((await call(route,{code:t.accessCode,body:newScore})).status,200);
  assert.equal(sqlite.prepare('SELECT light_status FROM student_manual_progress WHERE student_id=?').get(studentId).light_status,'green');
  const report = await loadReportProgress(DB,studentId,'senior','full_time');
  assert.equal(report.progress.find(row=>row.nodeId===senior.nodeId).after,'green');
  const help = await call('/api/v1/combat/help-requests/my',{code:mine.accessCode});
  assert.equal(help.status,200);
  assert.equal((await help.json()).classroomLights[0].nextLight,'green');
  assert.equal((await call('/api/teacher/lesson/complete',{code:t.accessCode,body:{studentId,lessonId:'lesson_1'}})).status,409);
  const usage=reserveLesson(sqlite,studentId,'lesson_1');
  const completed = await call('/api/teacher/lesson/complete',{code:t.accessCode,body:{studentId,lessonId:'lesson_1',...usage}});
  assert.equal((await completed.json()).status,'done');
  sqlite.prepare("UPDATE teacher_student_assignments SET status='completed' WHERE teacher_id=?").run(t.account.accountId);
  sqlite.prepare('UPDATE rbac_student_links SET teacher_account_id=? WHERE student_id=?').run(otherTeacher.account.accountId,studentId);
  sqlite.prepare(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
    VALUES ('switch',?,?,'math','active',?,'2026-12-04')`).run(otherTeacher.account.accountId,mine.account.accountId,otherTeacher.account.accountId);
  assert.equal((await call(route,{code:t.accessCode,body:{...body,submissionId:'submission-safe-3'}})).status,403);
  assert.equal((await call('/api/teacher/lesson/preview?studentId='+studentId+'&lessonId=lesson_1',{code:otherTeacher.accessCode})).status,200);
});


test('批量结课同步家长战报，并仅把黄灯放入次日巩固题队列', async () => {
  const { sqlite, DB, create, call } = fixture();
  const teacher = await create('teacher', 'closure_teacher');
  const unrelatedTeacher = await create('teacher', 'closure_other');
  const parent = await create('parent', 'closure_parent');
  const unrelatedParent = await create('parent', 'closure_stranger');
  const learner = await create('student', 'closure_learner', { userScene: 'senior_full', teacherAccountId: teacher.account.accountId,
    parentAccountId: parent.account.accountId });
  const studentId = learner.account.studentId;
  const lessonId = 'lesson_closure';
  const nodeIds = FULL_MANUAL_CATALOG.senior.math.flatNodes.slice(0, 3).map(node => node.nodeId);
  seedLesson(sqlite, studentId, lessonId, []);
  const data = { nodeIds, topics: nodeIds.map((nodeId, index) => ({ nodeId, scoreGain: 3 - index })) };
  sqlite.prepare('UPDATE user_lesson_plans SET lesson_json=? WHERE lesson_id=?').run(JSON.stringify(data), lessonId);
  const seedLight = sqlite.prepare("INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status) VALUES (?,?,?,'red')");
  for (const nodeId of nodeIds) seedLight.run('red_' + nodeId, studentId, nodeId);
  const contact = 'https://example.com/consultation';
  sqlite.prepare('INSERT INTO student_advisor_contacts(student_id,attribution_tag,consultation_url) VALUES (?,?,?)')
    .run(studentId, 'assignment-1', contact);
  const query = new URLSearchParams({ studentId, lessonId });
  const preview = await call('/api/teacher/lesson/preview?' + query, { code: teacher.accessCode });
  assert.equal(preview.status, 200, await preview.clone().text());
  const { closeLights: panel } = await preview.json();
  assert.deepEqual(panel.nodes.map(node => node.nodeId), nodeIds);
  const detail = await call('/api/teacher/student?' + new URLSearchParams({ studentId }), { code: teacher.accessCode });
  assert.equal((await detail.json()).closeLights.lessonId, lessonId);

  const comment = '核心模型已通，需强化独立演算';
  const route = '/api/teacher/lesson/close-lights';
  const usage=reserveLesson(sqlite,studentId,lessonId);
  const body = { studentId, lessonId,...usage, sourceToken: panel.sourceToken, comment,
    outcomes: nodeIds.map((nodeId, index) => ({ nodeId, nextLight: ['green', 'yellow', 'red'][index] })) };
  assert.equal((await call(route, { code: unrelatedTeacher.accessCode, body })).status, 403);
  assert.equal((await call(route, { code: learner.accessCode, body })).status, 403);
  assert.equal((await call(route, { code: teacher.accessCode, body: { ...body, sourceToken: 'old' } })).status, 409);
  const batch = DB.batch;
  DB.batch = statements => {
    sqlite.prepare("UPDATE student_manual_progress SET updated_at='2025-01-01T00:00:00.000Z' WHERE student_id=? AND node_id=?")
      .run(studentId, nodeIds[0]);
    return batch(statements);
  };
  assert.equal((await call(route, { code: teacher.accessCode, body })).status, 409);
  DB.batch = batch;
  assert.equal(sqlite.prepare('SELECT status FROM user_lesson_plans WHERE lesson_id=?').get(lessonId).status, 'pending');
  assert.equal(sqlite.prepare('SELECT count(*) AS total FROM teacher_lesson_practice_queue').get().total, 0);
  assert.equal(sqlite.prepare('SELECT count(*) AS total FROM teacher_lesson_closures').get().total, 0);
  const updated = await (await call('/api/teacher/lesson/preview?' + query, { code: teacher.accessCode })).json();
  body.sourceToken = updated.closeLights.sourceToken;
  const response = await call(route, { code: teacher.accessCode, body });
  assert.equal(response.status, 200, await response.clone().text());
  const saved = (await response.json()).closeLights;
  assert.equal((await (await call(route, { code: teacher.accessCode, body })).json()).closeLights.closureId, saved.closureId);
  assert.equal(sqlite.prepare('SELECT count(*) AS total FROM teacher_lesson_closures').get().total, 1);
  assert.equal(sqlite.prepare('SELECT status FROM user_lesson_plans WHERE lesson_id=?').get(lessonId).status, 'done');
  const stored = sqlite.prepare('SELECT node_id,light_status FROM student_manual_progress WHERE student_id=?').all(studentId);
  assert.deepEqual(Object.fromEntries(stored.map(item => [item.node_id, item.light_status])),
    Object.fromEntries(body.outcomes.map(item => [item.nodeId, item.nextLight])));
  const queue = sqlite.prepare('SELECT node_id,due_date,completed_at FROM teacher_lesson_practice_queue WHERE student_id=?').all(studentId);
  assert.equal(queue.length, 1);
  assert.equal(queue[0].node_id, nodeIds[1]);
  assert.equal(queue[0].completed_at, null);
  assert.equal(queue[0].due_date, new Date(Date.parse(saved.recordedAt) + 86400000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }));

  const reportUrl = '/api/parent/report?' + new URLSearchParams({ studentId });
  assert.equal((await call(reportUrl, { code: unrelatedParent.accessCode })).status, 403);
  const parentResult = await call(reportUrl, { code: parent.accessCode });
  assert.equal(parentResult.status, 200, await parentResult.clone().text());
  const { report } = await parentResult.json();
  assert.equal(report.weeklyGains.latestComment.text, comment);
  assert.equal(report.weeklyGains.greenCount, 1);
  assert.equal(report.weeklyGains.yellowCount, 1);
  assert.equal(report.weeklyGains.remainingRedCount, 1);
  assert.equal(report.weeklyGains.clearedRedCount, 2);
  assert.equal(report.weeklyGains.estimatedPoints, 4);
  assert.match(report.weeklyGains.summary, /\+4 分/);
  assert.equal(report.weeklyGains.advisor.url, contact);
});

test('Teacher demo grades locally without accessing role APIs', () => {
  const outcome = {};
  const form = {reportValidity:()=>true,elements:{first:{valueAsNumber:90},second:{valueAsNumber:80}},querySelector:()=>outcome};
  const root = {querySelector:()=>form};
  const window = {MingshiV2Api:{requestJson(){throw Error('demo should not contact API');}}};
  const context = vm.createContext({window});
  vm.runInContext(load('../public/shared/accuracy-light.js'),context);
  vm.runInContext(load('../frontend/modules/module-teacher-portal.js'),context);
  window.MingshiV2Modules.ModuleTeacherPortal.render(root,{demo:true});
  assert.match(root.innerHTML,/data-teacher-demo/);
  assert.match(root.innerHTML,/课堂验收/);
  form.onsubmit({preventDefault(){}});
  assert.match(outcome.textContent,/85% · 黄灯/);
  for (const [a,b,color] of [[79,80,'红灯'],[80,80,'黄灯'],[89,90,'黄灯'],[90,90,'绿灯']]) {
    form.elements.first.valueAsNumber = a;
    form.elements.second.valueAsNumber = b;
    form.onsubmit({preventDefault(){}});
    assert.equal(outcome.textContent, '演示结果 ' + (a+b)/2 + '% · ' + color);
  }
});

test('授课老师批量结课原子写入全部已验收考点，并且重试不会重复记录', async () => {
  const {sqlite,create,call} = fixture();
  const teacher = await create('teacher','batch_teacher');
  const other = await create('teacher','other_batch_teacher');
  const student = await create('student','batch_learner',{userScene:'senior_full',teacherAccountId:teacher.account.accountId});
  sqlite.exec(load('../migrations/20261216_unified_accounts_backfill.sql'));
  async function login(account, password) {
    const response = await call('/api/auth/login',{body:{account,password}});
    assert.equal(response.status,200,await response.clone().text());
    return response.headers.get('Set-Cookie').split(';')[0];
  }
  const cookie = await login('batch_teacher',teacher.accessCode);
  const otherCookie = await login('other_batch_teacher',other.accessCode);
  const studentId = student.account.studentId;
  const second = FULL_MANUAL_CATALOG.senior.math.flatNodes.find(node => node.nodeId !== senior.nodeId);
  const firstIds = ['batch_math_one_m','batch_math_one_a','batch_math_one_b'];
  const secondIds = ['batch_math_two_m','batch_math_two_a','batch_math_two_b'];
  seedQuestions(sqlite,'senior',senior,firstIds);
  seedQuestions(sqlite,'senior',second,secondIds);
  seedLesson(sqlite,studentId,'lesson_batch',firstIds,[[second,secondIds]]);
  const body = {studentId,lessonId:'lesson_batch',...reserveLesson(sqlite,studentId,'lesson_batch'),submissionId:'batch-completion-fixture',completeLesson:true,outcomes:[
    {nodeId:senior.nodeId,questions:[{qId:firstIds[1],score:90},{qId:firstIds[2],score:94}]},
    {nodeId:second.nodeId,questions:[{qId:secondIds[1],score:60},{qId:secondIds[2],score:70}]}
  ]};
  const path = '/api/teacher/acceptance';
  assert.equal((await call(path,{cookie:otherCookie,body})).status,403);
  assert.equal((await call(path,{cookie,body:{...body,outcomes:[body.outcomes[0],
    {...body.outcomes[1],questions:body.outcomes[1].questions.slice(0,1)}]}})).status,422);
  const lesson = () => sqlite.prepare('SELECT status,completed_by FROM user_lesson_plans WHERE lesson_id=?').get(body.lessonId);
  const logs = () => sqlite.prepare('SELECT count(*) AS n FROM user_question_logs').get().n;
  assert.equal(lesson().status,'pending');
  assert.equal(logs(),0);
  const accepted = await call(path,{cookie,body});
  assert.equal(accepted.status,200,await accepted.clone().text());
  const result = await accepted.json();
  assert.equal(result.lesson.status,'done');
  assert.equal(lesson().completed_by,'teacher');
  assert.deepEqual(result.outcomes.map(row => row.nextLight),['green','red']);
  assert.equal(logs(),4);
  const replayed = await call(path,{cookie,body});
  assert.equal(replayed.status,200,await replayed.clone().text());
  assert.deepEqual(await replayed.json(),result);
  assert.equal(logs(),4);
  assert.equal(sqlite.prepare('SELECT revision FROM user_subject_plans WHERE user_id=?').get(studentId).revision,2);
});

test('全黄仍可结课，自动与手动共用一条次日复练，更正保留原成绩并使旧周报回执失效',async()=>{
  const {sqlite,create,call}=fixture();
  const teacher=await create('teacher','yellow_teacher');
  const parent=await create('parent','yellow_parent');
  const child=await create('student','yellow_student',{userScene:'senior_full',teacherAccountId:teacher.account.accountId,parentAccountId:parent.account.accountId});
  const studentId=child.account.studentId,lessonId='lesson_all_yellow';
  const ids=['yellow_m','yellow_a','yellow_b'];
  seedQuestions(sqlite,'senior',senior,ids);
  seedLesson(sqlite,studentId,lessonId,ids);
  const post=(route,body)=>call('/api/teacher/'+route,{code:teacher.accessCode,body:{studentId,lessonId,...body}});
  const query=new URLSearchParams({studentId,lessonId});
  const preview=async()=> (await (await call('/api/teacher/lesson/preview?'+query,{code:teacher.accessCode})).json()).closeLights;
  const report=async()=> (await (await call('/api/parent/report?'+query,{code:parent.accessCode})).json()).report;
  const scores=(score,submissionId)=>({submissionId,outcomes:[{nodeId:senior.nodeId,questions:ids.slice(1).map(qId=>({qId,score}))}]});
  const entries=()=>sqlite.prepare('SELECT * FROM teacher_lesson_practice_queue WHERE student_id=? AND completed_at IS NULL').all(studentId);
  const yellow=scores(80,'teacher-all-yellow');
  for (let i=0;i<2;i++) assert.equal((await post('acceptance',yellow)).status,200);
  assert.equal(entries().length,1);
  const panel=await preview();
  assert.equal(panel.nodes[0].nextLight,'yellow');
  const close={...reserveLesson(sqlite,studentId,lessonId),sourceToken:panel.sourceToken,comment:'两题都能列式，明天独立复测。',outcomes:[{nodeId:senior.nodeId,nextLight:'yellow'}]};
  const saved=await post('lesson/close-lights',close);
  assert.equal(saved.status,200,await saved.clone().text());
  assert.equal((await post('lesson/close-lights',close)).status,200);
  assert.equal(entries().length,1);
  const before=await report();
  assert.equal(before.weeklyGains.yellowCount,1);
  assert.equal(before.evidence.stableCount,0);
  assert.equal(before.evidence.events.find(e=>e.sampleSize===2).denominator,200);
  const correction=scores(90,'teacher-revise-green');
  assert.equal((await post('acceptance',correction)).status,409);
  const fixed={...correction,confirmCorrection:true,correctionReason:'核对两道题的步骤分'};
  assert.equal((await post('acceptance',fixed)).status,200);
  assert.equal((await post('acceptance',fixed)).status,200);
  assert.equal(entries().length,0);
  assert.equal((await preview()).nodes[0].nextLight,'green');
  const green=await report();
  assert.equal(green.weeklyGains.greenCount,1);
  assert.notEqual(green.tokens.weekly,before.tokens.weekly);
  assert.equal(sqlite.prepare('SELECT count(*) n FROM lesson_grade_corrections').get().n,1);
  assert.equal(sqlite.prepare("SELECT count(*) n FROM user_question_logs WHERE is_correct=1").get().n,2);
  const red=await post('acceptance',{...scores(0,'teacher-revise-red'),confirmCorrection:true,correctionReason:'收回误录分数'});
  assert.equal(red.status,200);
  assert.equal((await preview()).nodes[0].nextLight,'red');
  assert.equal((await report()).weeklyGains.greenCount,0);
  assert.equal(sqlite.prepare('SELECT COUNT(*) n FROM lesson_grade_corrections').get().n,2);
});

test('小班六人三考点一次提交，越权、分数非法、已改分和中途换课整批回滚，重试不重复',async t=>{
  const {sqlite,create,call,DB}=fixture();t.after(()=>sqlite.close());
  const teacher=await create('teacher','small_group_teacher'),other=await create('teacher','unauthorized_teacher');
  const students=[];
  for(let i=0;i<6;i++){
    const s=await create('student','small_group_learner_'+i,{userScene:'senior_full',teacherAccountId:teacher.account.accountId});
    students.push(s.account.studentId);
  }
  sqlite.exec(load('../migrations/20261216_unified_accounts_backfill.sql'));
  const nodes=FULL_MANUAL_CATALOG.senior.math.flatNodes.slice(0,3);
  const ids=nodes.map((n,i)=>['m','a','b'].map(k=>'group_'+i+'_'+k));
  nodes.forEach((node,i)=>seedQuestions(sqlite,'senior',node,ids[i]));
  const records=students.map((studentId,k)=>{
    const lessonId='small_lesson_'+k;
    seedLesson(sqlite,studentId,lessonId,ids[0],nodes.slice(1).map((node,i)=>[node,ids[i+1]]));
    return {studentId,lessonId,revision:0,bookingVersion:'',date:'2026-12-03',submissionId:crypto.randomUUID(),
      outcomes:nodes.map((node,i)=>({nodeId:node.nodeId,questions:ids[i].slice(1).map((qId,j)=>({qId,score:[79,80,89,90,95,86][i*2+j]}))}))};
  });
  const save=(rows,code=teacher.accessCode)=>call('/api/teacher/acceptance',{code,body:{records:rows}});
  const counts=()=>['teacher_classroom_assessments','user_question_logs','student_manual_progress','teacher_lesson_closures'].map(table=>sqlite.prepare('SELECT COUNT(*) n FROM '+table).get().n);
  assert.equal((await save(records,other.accessCode)).status,403);
  const invalid=structuredClone(records);invalid[5].outcomes[2].questions[1].score=101;
  assert.equal((await save(invalid)).status,422);
  assert.equal((await save([...records,records[1]])).status,422);
  assert.equal((await save([{...records[1],completeLesson:true}])).status,422);
  assert.deepEqual(counts(),[0,0,0,0]);
  const stale=structuredClone(records);stale[5].revision=1;
  assert.equal((await save(stale)).status,409);
  assert.deepEqual(counts(),[0,0,0,0]);
  const batch=DB.batch;let changed=false;
  DB.batch=async statements=>{
    if(!changed&&statements.length>35){
      changed=true;sqlite.exec("UPDATE user_lesson_plans SET lesson_date='2026-12-04' WHERE lesson_id='small_lesson_5'");
    }
    return batch(statements);
  };
  const concurrent=await save(records);
  assert.equal(changed,true);
  assert.equal(concurrent.status,409,await concurrent.clone().text());
  assert.deepEqual(counts(),[0,0,0,0]);
  records[5].date='2026-12-04';
  const first=await save(records);
  assert.equal(first.status,200,await first.clone().text());
  const body=await first.json();
  assert.equal(body.records.length,6);
  for(const entry of body.records)assert.deepEqual(entry.outcomes.map(row=>row.nextLight),['red','yellow','green']);
  assert.deepEqual(counts(),[6,36,18,0]);
  const retry=await (await save(records)).json();
  assert.equal(retry.replayed,true);
  assert.deepEqual(retry.records,body.records);
  assert.deepEqual(counts(),[6,36,18,0]);
  assert.equal((await save(records.map(row=>({...row,submissionId:crypto.randomUUID()})))).status,409);
  assert.deepEqual(counts(),[6,36,18,0]);
});
