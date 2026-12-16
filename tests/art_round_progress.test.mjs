import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {readFileSync} from 'node:fs';
import {handleArtParentApi} from '../src/art-parent-reports.mjs';
import {getTeacherRoundProgress,summarizeRoundOne} from '../src/art-round-progress.mjs';
import {artStudyDate} from '../src/art-study-cycle.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url),'utf8');
const teacher='acct_'+'e'.repeat(32),parent='acct_'+'b'.repeat(32),account='acct_'+'a'.repeat(32);
const student='stu_round',start='2026-12-08',today='2026-12-16';
const actor={role:'teacher',accountId:teacher,sessionAccount:true};
function setup(t) {
  const sql=new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(read('schema.sql'));
  for (const name of ['art_100d_universal','art_120d_foundation','art_closed_quiz','art_recitation_review',
    'art_parent_reports','art_weekly_exams']) sql.exec(read('migrations/20261210_'+name+'.sql'));
  sql.exec(read('migrations/20261216_art_classic_units.sql'));
  sql.exec(read('migrations/20261216_subject_levels.sql'));
  sql.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('${student}','隔离甲','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band,bind_code) VALUES
    ('${student}','${account}','student','art_full','["cn","math","en","hist","geo","politics"]','art','ABCD01'),
    ('${teacher}','${teacher}','teacher','online_member','[]',NULL,NULL),
    ('${parent}','${parent}','parent','online_member','[]',NULL,NULL);
    INSERT INTO parent_student_links(id,parent_id,student_id,bind_code,relation_label,created_at)
    VALUES ('test-link','${parent}','${account}','ABCD01','家长',datetime('now'));
    INSERT INTO teacher_student_assignments (id,teacher_id,student_id,subject_key,assigned_by,created_at)
    VALUES ('link','${teacher}','${account}','cn','${teacher}',datetime('now'));
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('${student}','${start}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('${student}','${start}');
    INSERT INTO art_subject_levels VALUES ('${student}','cn',1,'advanced',NULL,0,0,'${today}','${today}','${teacher}','私密依据','teacher','[]');
    INSERT INTO art_weekly_exams(exam_id,student_id,week_index,subject_key,opens_on,practice,status,
      question_snapshot_json,attempt_items_json,result_json,created_at,submitted_at,graded_at)
    VALUES('official','${student}',1,'cn','2026-12-13',0,'graded','["隐私"]','["私密"]',
      '{"total":10,"points":8,"metTarget":true,"levelPolicy":{"threshold":80}}','${today}','${today}','${today}');`);
  for (let day=1;day<=8;day++) {
    sql.prepare("INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,teacher_recite_content,student_test_content,answers) VALUES (?,'cn',?,?,'秘密','填空','[1]')").run('s'+day,day,day);
  }
  const put=sql.prepare(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version,state,result_json,submitted_at)
    VALUES (?,'100d','${student}',?,'cn','initial','["id"]',0,'submitted',?,?)`);
  for (const [day,field] of [[1,'valid'],[2,'short'],[3,'queueOnly'],[4,'awaitingTeacher']]) {
    put.run('a'+day,day,JSON.stringify({total:1,light:'green',wrongIds:[],[field]:true}),today+' 03:00:00');
  }
  for (const [id,tier,kind,day] of [['alpha',1,'initial',1],['beta',2,'initial',2],['gamma',1,'retest',3]]) {
    sql.prepare(`INSERT INTO art_classic_units(unit_id,revision,work_key,part,parts,tier,ordinal,title,author,textbook,
      node_id,minutes,payload_json,content_sha256,batch_key) VALUES (?,1,?,1,1,?,1,'样卡','甲','教材','N',6,'{}',?,'L')`)
      .run(id,id,tier,'x'.repeat(64));
    sql.prepare(`INSERT INTO art_classic_assignments(assignment_id,student_id,study_date,day_index,slot,unit_id,revision,level,kind,reason)
      VALUES (?,'${student}',?,?,1,?,1,'basic',?,'秘密')`).run(id,artStudyDate(start,day),day,id,kind);
  }
  function stmt(q,args=[]) {
    const run=()=>({meta:sql.prepare(q).run(...args)});
    return {bind:(...p)=>stmt(q,p),first:async()=>sql.prepare(q).get(...args),all:async()=>({results:sql.prepare(q).all(...args)}),run,
      execute:()=>sql.prepare(q).columns().length?{results:sql.prepare(q).all(...args)}:run()};
  }
  const db={prepare:stmt,batch:async items=>items.map(s=>s.execute())};
  const env={DB:db,PARENT_REPORT_LINK_SECRET:'isolated-art-test-secret-material-1234',ART_COORDINATION:'1'};
  const request=async(path,cookie='')=>{
    const bind=path==='bind';
    const response=await handleArtParentApi(new Request('https://example.test/api/parent/art-'+path,
      {method:bind?'POST':'GET',headers:{Cookie:cookie,'CF-Connecting-IP':'192.0.2.31'},body:bind?'{"code":"ABCD01"}':undefined}),
      env,{sameOrigin:()=>true,readJsonBody:r=>r.json(),resolveAccessIdentity:()=>cookie||bind?null:{role:'parent',accountId:parent,sessionAccount:true}},
      Date.parse(today+'T16:00:00+08:00'));
    return {status:response.status,body:await response.json(),cookie:response.headers.get('Set-Cookie')?.split(';')[0]};
  };
  return {db,sql,request};
}
test('同源进度仅限任教科目，挡住越权、未来周与开课前日期，排除任选、短练、待批和重复复测',async t=>{
  const {db,sql,request}=setup(t);
  const {cookie}=await request('bind');
  assert.ok(cookie);
  const before=sql.prepare('SELECT total_changes() n').get().n;
  const {roundOne}=await getTeacherRoundProgress(db,actor,student,today);
  assert.equal(roundOne.dayIndex,8);
  assert.equal(roundOne.subjects.length,1);
  assert.equal(roundOne.actualDays,.5);
  assert.equal(roundOne.difference,-7.5);
  assert.equal(roundOne.warning,true);
  const path='report?date='+start+'&week=1';
  const result=await request(path),bound=await request(path,cookie);
  assert.equal(result.status,200,JSON.stringify(result.body));
  assert.deepEqual(result.body.roundOne,bound.body.roundOne);
  assert.deepEqual(result.body.roundOne.subjects[0],roundOne.subjects[0]);
  assert.equal(result.body.roundOne.subjects[0].level,'advanced');
  assert.equal(result.body.weekly.studyExam[0].threshold,80);
  assert.equal(result.body.weekly.days.length,7);
  assert.equal(result.body.weekly.days.at(-1).rest,true);
  assert.equal(result.body.daily.planned,2);
  assert.equal(result.body.weekly.days[0].completed,result.body.daily.completed);
  assert.equal(result.body.weekly.days[0].updatedOn,today);
  assert.equal((await request('report',cookie)).body.weekly.days[2].future,true);
  assert.doesNotMatch(JSON.stringify(result.body),/秘密|私密|隐私|teacher_id|answers|payload_json/);
  for(const path of ['report?date=2026-12-07','report?week=3','report?date=2026-12-17']) {
    assert.equal((await request(path)).status,400);
    assert.equal((await request(path,cookie)).status,400);
  }
  await assert.rejects(getTeacherRoundProgress(db,actor,'other_student',today),{status:403});
  assert.equal(sql.prepare('SELECT total_changes() n').get().n,before);
});

test('周一不增天，跨轮封顶，六科等权，免修和提前完成有明确证据',()=>{
  const startDate='2026-10-27';
  const keys=['cn','math','en','hist','geo','politics'];
  const days=new Map(Array.from({length:45},(_,i)=>[i+1,{dayIndex:i+1,subjects:keys.map((subject,n)=>({
    subject,earlyReleased:n===0,foundation:{planned:1,completed:Number(i<[45,38,43,44,40,42][n])}
  }))}]));
  const result=summarizeRoundOne(startDate,today,keys,days);
  assert.equal(result.dayIndex,44);
  assert.equal(result.actualDays,42);
  assert.equal(result.actualPercent,35);
  assert.equal(result.difference,-2);
  assert.equal(result.warning,false);
  assert.equal(result.subjects[1].warning,true);
  days.get(1).subjects[0].exempt=true;
  assert.equal(summarizeRoundOne(startDate,today,keys,days).subjects[0].expectedDays,43);
  assert.equal(summarizeRoundOne(startDate,'2026-12-14',keys,days).dayIndex,42);
  const missing=summarizeRoundOne(startDate,'2027-05-01',keys,days);
  assert.equal(missing.dayIndex,120);
  assert.equal(missing.actualDays,null);
});
