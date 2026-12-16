import assert from 'node:assert/strict';
import test from 'node:test';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { getSubjectLevel,teacherSubjectLevel,pendingWeekly } from '../src/art-subject-levels.mjs';
import { handleArtWeekly,materializeArtWeekly } from '../src/art-weekly-exams.mjs';
import { handleArt120d } from '../src/art-120d.mjs';
import { handleArt100d } from '../src/art-100d.mjs';
import { teacherWorkload } from '../src/art-workload.mjs';
import { artStudyAnchorDate } from '../src/art-study-cycle.mjs';
import { highFrequency } from '../src/art-weekly-staff.mjs';
import { artStudyWeek } from '../src/art-study-cycle.mjs';

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const teacher={role:'teacher',sessionAccount:true,accountId:'acct_'+'a'.repeat(32)};
const studentId='student-a',subjectKey='math',target={studentId,subjectKey};
const sunday='2026-12-13',start='2026-12-08';
function fixture(t) {
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(read('schema.sql'));
  sql.exec(read('paper-worker.mjs').match(/CREATE TABLE IF NOT EXISTS art_node_light_table .*?(?=`)/)[0]);
  for(const name of ['20261208_teacher_classroom','20261210_art_100d_universal','20261210_art_120d_foundation',
    '20261210_art_closed_quiz','20261210_art_recitation_review','20261210_art_weekly_exams','20270104_art_study_progress',
    '20261216_art_teacher_materials','20261216_subject_levels','20261216_subject_levels']) sql.exec(read('migrations/'+name+'.sql'));
  const stmt=(query,params=[])=>({
    bind:(...args)=>stmt(query,args),first:async()=>sql.prepare(query).get(...params)||null,
    all:async()=>({results:sql.prepare(query).all(...params)}),run:async()=>({meta:sql.prepare(query).run(...params)}),
    execute(){const q=sql.prepare(query);return q.columns().length?{results:q.all(...params)}:{meta:q.run(...params)};}
  });
  const db={prepare:stmt,async batch(statements){
    sql.exec('BEGIN');
    try {const out=statements.map(s=>s.execute());sql.exec('COMMIT');return out;}
    catch(e){sql.exec('ROLLBACK');throw e;}
  }};
  const user='acct_'+'b'.repeat(32);
  sql.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('student-a','模拟甲','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band) VALUES
      ('student-a','${user}','student','art_full','["math"]','art'),
      ('${teacher.accountId}','${teacher.accountId}','teacher','online_member','[]',NULL);
    INSERT INTO teacher_student_assignments(id,student_id,teacher_id,assigned_by,subject_key,created_at)
      VALUES ('assignment','${user}','${teacher.accountId}','${teacher.accountId}','math',datetime('now'));
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
      VALUES ('p-a','student-a','模拟甲','2026-12-08','2027-07-31','["math"]');
    INSERT INTO art_120d_release(id,question_count,subject_day_count) VALUES(1,120,120);
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('student-a','2026-12-08');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('student-a','2026-12-08');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
      VALUES ('n1','senior','math','数学',3,'集合基础概念'),('n2','senior','math','数学',3,'函数基础概念');
    INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,analysis,grading_mode) VALUES
      ('main1','math',1,1,'集合基础概念','必练甲','["A.可","B.否"]','A','讲解','choice'),
      ('main2','math',2,2,'函数基础概念','未学','["A.可","B.否"]','A','讲解','choice'),
      ('main7','math',7,7,'集合基础概念','必练乙','["A.可","B.否"]','A','讲解','choice');
    INSERT INTO art_study_marks VALUES ('student-a','120d',1,'math','main1','2026-12-08 06:00:00'),
      ('student-a','120d',7,'math','main7','2026-12-15 06:00:00');
    INSERT INTO art_assignment_drafts VALUES ('draft1','${teacher.accountId}','student-a','math','weekly','120d','s','n1','main1','草稿','2026-12-09','');
  `);
  for(let i=1;i<=22;i++) {
    sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      options_json,answer_text,analysis_text,text_hash,semantic_sig,is_variant,review_status)
      VALUES(?,'senior','math',?,?,'选择',?,'["A.可","B.否"]','A','教师讲解',?,?,1,?)`)
      .run('v'+i,i===22?'n2':'n1',i<11?'中等':'基础','变式'+i,'x'+i,'y'+i,i===21?'pending':'approved');
    if(i<5) sql.prepare(`INSERT INTO art_subject_question_tags VALUES ('math','qbank',?,'["n1"]','medium',1,'审核员','2026-12-08',1)`).run('v'+i);
  }
  const services={resolveAccessIdentity:async()=>({role:'student',studentId,gradeBand:'art'}),
    loadSceneAccount:async()=>({learnerCategory:'art_full'}),readJsonBody:r=>r.json(),sameOrigin:()=>true,
    reply:(body,status,headers)=>Response.json(body,{status,headers})};
  async function ask(path,input,today=sunday,flag='1') {
    const variants=path.startsWith('variants');
    const url=new URL('https://example.invalid/api/v1/'+(variants?'art-120d/':'art-weekly/')+path);
    const req=new Request(url,{method:input===undefined?'GET':'POST',body:JSON.stringify(input)});
    const response=await (variants?handleArt120d:handleArtWeekly)(req,{DB:db,ART_COORDINATION:flag},url,services,today);
    const data=await response.json();
    return {...data,http:response.status};
  }
  const set=(level,opts={})=>teacherSubjectLevel(db,teacher,{...target,level,version:0,...opts},true,start);
  return {db,sql,ask,set};
}

function recitation(t) {
  const {db,sql}=fixture(t);
  for(const key of ['20261221_teacher_lesson_closure','20261222_art_workload']) sql.exec(read('migrations/'+key+'.sql'));
  const insert=sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,chapter,student_test_content,
    teacher_recite_content,answers,answer_mode) VALUES(?,?,?,?,?,'选择 {{blank}}','参考甲','["甲"]','auto')`);
  for(const subject of ['math','en']) for(let day=1;day<=3;day++)for(let i=1;i<=5;i++) {
    insert.run(subject+day+i,subject,day,day*10+i,i===5?'函数基础概念':i===4?'单元拓展':'必背知识');
  }
  sql.prepare(`INSERT INTO art_subject_question_tags VALUES('math','100d','math14','["n1"]','medium',0,'教师','2026-12-08',1)`).run();
  const teach=(node='n1',day=start)=>sql.prepare("INSERT INTO art_taught_points VALUES(?,'student-a','math',?,'',?,'',?)")
    .run(teacher.accountId,day,node,day);
  const services={resolveAccessIdentity:async()=>({role:'student',studentId,gradeBand:'art'}),
    loadSceneAccount:async()=>({learnerCategory:'art_full'}),readJsonBody:r=>r.json(),sameOrigin:()=>true,
    reply:(body,status,headers)=>Response.json(body,{status,headers})};
  async function ask(path,body,today=start,flag='1'){
    const url=new URL('https://example.invalid/api/v1/art-100d/'+path);
    const request=new Request(url,{method:body?'POST':'GET',body:JSON.stringify(body)});
    const response=await handleArt100d(request,{DB:db,ART_COORDINATION:flag},url,services,today);
    const data=await response.json();
    assert.equal(response.status,200,JSON.stringify(data));
    return data;
  }
  const day=async (n,date=start,flag='1',stage='recite')=>(await ask('day?day='+n+'&stage='+stage,undefined,date,flag)).subjects;
  return {db,sql,ask,day,teach};
}

test('100d 仅同科已授置顶，已开短练原序续答，纸卷及正式闭卷保留原全量与版本',async t=>{
  const {day,ask,teach,sql}=recitation(t);
  const before=await day(1,start,'0');
  teach();
  const after=await day(1);
  assert.equal(after[0].items[0].id,'math14');
  assert.equal(after[0].workload.queue.selected[0].reason,'当日已讲');
  assert.equal(after[0].workload.queue.selected[0].nodes[0],'n1');
  assert.equal(after[0].workload.required.count,3);
  assert.equal(after[0].worksheetToken,before[0].worksheetToken);
  assert.deepEqual(after[1].items,before[1].items);
  assert.equal((await day(1,start,'1','test'))[0].items[0].id,'math11');
  const quiz=await ask('quiz?day=1&subject=math&short=starter');
  assert.equal(quiz.items[0].id,'part:0:math14');
  const keys=quiz.items.map(q=>q.id);
  assert.equal(keys.length,3);
  assert.ok(quiz.items.every(q=>!q.answers&&!q.teacherContent));
  teach('n2','2026-12-09');
  const resumed=await ask('quiz?day=1&subject=math&short=starter',undefined,'2026-12-09','0');
  assert.deepEqual(resumed.items.map(q=>q.id),keys);
  await ask('submit',{attemptId:quiz.attemptId,answers:Object.fromEntries(keys.map(k=>[k,['甲']]))});
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_100d_progress').get().n,0);
  const full=await ask('quiz?day=1&subject=math');
  assert.deepEqual(full.items.map(q=>q.id),before[0].items.map(q=>q.id));
});

test('100d 到期任务不挤占别科，两日后预留顺延名额并按原学习日补练',async t=>{
  const {day,ask,teach,sql}=recitation(t);
  teach();
  const quiz=await ask('quiz?day=1&subject=math&short=starter');
  await ask('submit',{attemptId:quiz.attemptId,answers:Object.fromEntries(quiz.items.map(q=>[q.id,['甲']]))});
  const date='2026-12-10';
  teach('n2',date);
  sql.exec("INSERT INTO art_workload_adjustments VALUES ('a','student-a','teacher','math',3,1,'2026-12-10')");
  const groups=await day(3,date);
  assert.equal(groups[0].workload.required.count,1);
  const {carry}=groups[0].workload.queue;
  assert.equal(carry.reason,'顺延保护');
  assert.equal(carry.dayIndex,1);
  assert.equal(carry.itemId,'math13');
  assert.equal(groups[0].workload.queue.currentCount,0);
  assert.equal(groups[1].workload.required.count,3);
  const retry=await ask('quiz?day=1&subject=math&short=carry&page='+carry.page,undefined,date);
  assert.deepEqual(retry.items.map(q=>q.id),[carry.piece]);
  await ask('submit',{attemptId:retry.attemptId,answers:{[carry.piece]:['甲']}},date);
  const refreshed=(await day(3,date))[0].workload.queue;
  assert.equal(refreshed.carriedDone,true);
  assert.equal(refreshed.carry,null);
});

test('老师与学生同一顺序，最近课次按唯一标题匹配，不猜测未匹配考点',async t=>{
  const {day,teach,db,sql}=recitation(t);
  const today='2026-12-09';
  const anchor=artStudyAnchorDate(today);
  sql.prepare("UPDATE art_100d_enrollments SET start_date=?").run(anchor);
  teach('n2',anchor);
  teach('missing',anchor);
  const teacherView=await teacherWorkload(db,teacher,{...target,dayIndex:1,limit:1},true,{ART_COORDINATION:'1'},today);
  assert.equal(teacherView.workload.queue.selected[0].itemId,'math15');
  assert.equal(teacherView.workload.queue.selected[0].reason,'最近课次');
  assert.equal(teacherView.workload.queue.unmatchedCount,1);
  const studentView=(await day(1,today))[0].workload;
  assert.deepEqual(studentView.queue,teacherView.workload.queue);
  assert.equal(studentView.required.count,1);
  assert.equal((await day(1,today,'0'))[0].workload.queue,undefined);
});

test('档位按学生、科目和版本隔离，校验任课关系，支持历史查询',async t=>{
  const {db,set}=fixture(t);
  assert.equal((await getSubjectLevel(db,studentId,'math',sunday)).configured,false);
  await assert.rejects(set('basic',{subjectKey:'cn'}),e=>e.status===403);
  assert.equal((await set('advanced')).version,1);
  await assert.rejects(set('basic'),e=>e.status===409);
  assert.equal((await getSubjectLevel(db,studentId,'math','2026-12-07')).configured,false);
  assert.equal((await getSubjectLevel(db,studentId,'en',sunday)).configured,false);
  assert.equal((await getSubjectLevel(db,'guest_course_a','math',sunday)).configured,false);
  assert.equal((await getSubjectLevel(db,studentId,'math',sunday)).level,'advanced');
});

test('所学周测仅取已学内容，老师备选排首位，旧卷冻结，未得分题去重回流，次日复测后消除',async t=>{
  const {sql,db,ask,set}=fixture(t);
  await set('advanced');
  const opened=await ask('start',{subjectKey,week:1});
  assert.equal(opened.http,200,JSON.stringify(opened));
  const {exam}=opened;
  assert.equal(exam.questions[0].id,'main1');
  assert.equal(sql.prepare('SELECT consumed_by FROM art_assignment_drafts').get().consumed_by,exam.id);
  assert.equal(exam.questions.length,10);
  assert.equal(exam.levelPolicy.mediumCount,6);
  assert.equal(exam.levelPolicy.mixedCount,3);
  assert.ok(exam.questions.every(q=>!['v21','v22','main2','main7'].includes(q.id) && !('expected' in q)));
  await set('basic',{version:1});
  const answers=Object.fromEntries(exam.questions.map((q,i)=>[q.id,i<8?'A':'B']));
  const payload={attemptId:exam.id,answers};
  const graded=await ask('submit',payload);
  assert.equal(graded.http,200,JSON.stringify(graded));
  assert.equal(graded.result.metTarget,false);
  assert.equal(graded.result.light,'yellow');
  assert.equal(graded.result.levelPolicy.threshold,90);
  assert.equal((await ask('submit',payload)).http,200);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_weekly_level_items').get().n,9);
  const errors=await highFrequency(db,[{studentId,start100:start,start120:start,studentAlias:'模拟甲'}],subjectKey,artStudyWeek(start,1));
  assert.equal(errors.length,2);
  assert.ok(errors.every(row=>row.course==='qbank' && row.stem.startsWith('变式')));
  assert.equal((await pendingWeekly(db,studentId))[0].count,2);
  const calendar=await ask('calendar');
  assert.equal(calendar.weeks[0].subjects[0].pendingReview.count,2);
  assert.equal(calendar.weeks[0].subjects[0].metTarget,false);
  const sameDay=await ask('retry',{attemptId:exam.id,mode:'wrong_only'});
  assert.equal((await ask('submit',{attemptId:sameDay.exam.id,answers:Object.fromEntries(sameDay.exam.questions.map(q=>[q.id,'A']))})).http,200);
  assert.equal((await pendingWeekly(db,studentId))[0].count,2);
  sql.exec("UPDATE art_weekly_level_reviews SET due_on=date('now','+8 hours','-1 day')");
  const retry=await ask('retry',{attemptId:exam.id,mode:'wrong_only'},'2026-12-14');
  assert.equal(retry.exam.questions.length,2);
  assert.equal((await ask('submit',{attemptId:retry.exam.id,answers:Object.fromEntries(retry.exam.questions.map(q=>[q.id,'A']))})).http,200);
  assert.equal((await pendingWeekly(db,studentId)).length,0);
});

test('变式按已学考点取已审客观题，闭卷前隐藏答案，不影响正式答卷分母',async t=>{
  const {sql,ask,set}=fixture(t);
  await set('advanced');
  const body={subjectKey,dayIndex:1};
  const opening=await ask('variants',body);
  assert.equal(opening.http,200,JSON.stringify(opening));
  assert.equal(opening.items.length,5);
  assert.equal(opening.levelPolicy.mediumCount,3);
  assert.ok(opening.items.every(q=>!['v21','v22'].includes(q.id) && !('analysis' in q) && !('expected' in q)));
  await set('basic',{version:1});
  assert.equal((await ask('variants',body)).levelPolicy.level,'advanced');
  const payload={...body,attemptId:opening.attemptId,answers:Object.fromEntries(opening.items.map(q=>[q.id,'A']))};
  assert.ok((await ask('variants',payload)).result.every(row=>row.correct));
  assert.equal((await ask('variants',payload)).http,200);
  payload.answers[opening.items[0].id]='B';
  assert.equal((await ask('variants',payload)).http,409);
  assert.equal(sql.prepare('SELECT count(*) n FROM art_120d_progress').get().n,0);
  await ask('start',{subjectKey,week:1});
  assert.equal((await ask('variants',body)).http,409);
});

for(const options of [{},{autoPromote:true},{autoPromote:true,locked:true}]) {
  test('连续两周正式首测升档与锁档 '+JSON.stringify(options),async t=>{
    const {db,ask,set}=fixture(t);
    await set('basic',options);
    for(const week of [1,2]) {
      const date=week===1?sunday:'2026-12-20';
      const {exam}=await ask('start',{week,subjectKey},date);
      assert.equal(exam.levelPolicy.mediumCount,3);
      const answer=await ask('submit',{attemptId:exam.id,answers:Object.fromEntries(exam.questions.map(q=>[q.id,'A']))},date);
      assert.equal(answer.http,200,JSON.stringify(answer));
      assert.equal(answer.result.metTarget,true);
    }
    const status=await teacherSubjectLevel(db,teacher,target,false,'2099-12-21');
    assert.equal(status.suggested,!options.autoPromote && !options.locked);
    assert.equal(status.level,options.autoPromote && !options.locked?'advanced':'basic');
  });
}

test('无已学证据不出卷，已讲授后可按同科考点补题',async t=>{
  const {sql,ask,set}=fixture(t);
  await set('advanced');
  sql.exec("DELETE FROM art_study_marks");
  assert.equal((await ask('start',{week:1,subjectKey})).http,409);
  sql.prepare("INSERT INTO art_taught_points VALUES (?,'student-a','math','2026-12-12','','n1','','2026-12-12')").run(teacher.accountId);
  assert.equal((await ask('start',{week:1,subjectKey})).exam.questions.length,10);
});

test('定时组卷不会跨人共享分层卷或错领别人的周测备选',async t=>{
  const {sql,db,set}=fixture(t);
  await set('advanced');
  sql.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('student-b','模拟乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
      VALUES ('p-b','student-b','模拟乙','2026-12-08','2027-07-31','["math"]');
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('student-b','2026-12-08');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('student-b','2026-12-08');`);
  const result=await materializeArtWeekly(db,sunday,{ART_COORDINATION:'1'});
  assert.equal(result.generated,2);
  const rows=sql.prepare('SELECT student_id,question_snapshot_json FROM art_weekly_exams ORDER BY student_id').all();
  assert.equal(JSON.parse(rows[0].question_snapshot_json)[0].levelPolicy.level,'advanced');
  assert.ok(!JSON.parse(rows[1].question_snapshot_json)[0].levelPolicy);
});

test('协调开关关闭后不发新分层题，先前已开题单可续交',async t=>{
  const {ask,set}=fixture(t);
  await set('advanced');
  const pack=await ask('variants',{dayIndex:1,subjectKey});
  assert.equal((await ask('variants',{dayIndex:1,subjectKey},sunday,'0')).http,404);
  assert.equal((await ask('variants',{dayIndex:1,subjectKey,attemptId:pack.attemptId,
    answers:Object.fromEntries(pack.items.map(q=>[q.id,'A']))},sunday,'0')).http,200);
  const opened=await ask('start',{week:1,subjectKey});
  const resumed=await ask('start',{week:1,subjectKey},sunday,'0');
  assert.equal(resumed.exam.id,opened.exam.id);
  assert.equal((await ask('submit',{attemptId:resumed.exam.id,
    answers:Object.fromEntries(resumed.exam.questions.map(q=>[q.id,'A']))},sunday,'0')).http,200);
  const normal=await ask('start',{week:2,subjectKey},'2026-12-20','0');
  assert.equal(normal.exam.levelPolicy,undefined);
  assert.equal(normal.exam.questions.length,1);
});
