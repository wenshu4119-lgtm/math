import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import { captureArtParentReports, handleArtParentApi } from '../src/art-parent-reports.mjs';
import { artStudyDate } from '../src/art-study-cycle.mjs';

const tuesday = '2026-12-08';
const wednesday = '2026-12-09';
const thursday = '2026-12-10';
const monday = '2026-12-14';
const childId = 'student-a';
const otherId = 'student-b';
const childAccount = 'acct_' + 'a'.repeat(32);
const otherAccount = 'acct_' + 'b'.repeat(32);
const parentAccount = 'acct_' + 'c'.repeat(32);
const defaultNow = Date.parse(thursday + 'T23:50:00+08:00');
const read = file => readFileSync(new URL('../' + file, import.meta.url),'utf8');

function fixture(t) {
  const sql = new DatabaseSync(':memory:');
  t.after(()=>sql.close());
  sql.exec(read('schema.sql'));
  for (const migration of ['art_100d_universal','art_120d_foundation','art_closed_quiz',
    'art_recitation_review','art_parent_reports']) {
    sql.exec(read('migrations/20261210_' + migration + '.sql'));
  }
  sql.exec(read('migrations/20261227_art_gaokao_weekly.sql'));
  const worker=read('paper-worker.mjs');
  for (const table of ['art_node_light_table','art_wrong_book']) {
    sql.exec(worker.match(new RegExp(`CREATE TABLE IF NOT EXISTS ${table} .*?(?=\`)`))[0]);
  }
  sql.exec(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,province)
    VALUES ('${childId}','学员甲','senior','高三','graduation_sprint','湖北'),
      ('${otherId}','学员乙','senior','高三','graduation_sprint','湖北');
    INSERT INTO users(student_id,id,role,user_scene,subject_keys_json,grade_band,bind_code)
    VALUES ('${childId}','${childAccount}','student','art_full','["cn","math","en","hist","geo","politics"]','art','FIRST1'),
      ('${otherId}','${otherAccount}','student','art_full','["cn","math","en","phys","chem","bio"]','art','OTHER2'),
      ('${parentAccount}','${parentAccount}','parent','online_member','[]',NULL,NULL);
    INSERT INTO parent_student_links(id,parent_id,student_id,bind_code,relation_label,created_at)
    VALUES ('parent-of-b','${parentAccount}','${otherAccount}','OTHER2','家长',datetime('now'));
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,start_date,end_date,selected_subjects_json)
    VALUES ('p-a','${childId}','学员甲','${tuesday}','2027-07-31','["cn","math","en","hist","geo","politics"]'),
      ('p-b','${otherId}','学员乙','${tuesday}','2027-07-31','["cn","math","en","phys","chem","bio"]');
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('${childId}','${tuesday}'),('${otherId}','${tuesday}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('${childId}','${tuesday}'),('${otherId}','${tuesday}');
    INSERT INTO art_node_light_table(profile_id,node_id,subject_key,node_title,current_light,cleared_at,red_since_at,updated_at)
    VALUES ('p-a','g1','math','集合','green','2026-12-08 20:10:00','','2026-12-08 20:10:00'),
      ('p-a','r1','geo','等高线','red','','${wednesday}','2026-12-09 03:25:00'),
      ('p-a','schedule-only','math','尚未做题的排课优先级','red','','','2026-12-09 03:25:00'),
      ('p-b','other-light','geo','另一位学员的私有灯态','red','','${wednesday}','2026-12-09 03:25:00');
    INSERT INTO art_wrong_book(wrong_id,profile_id,q_id,subject_key,first_wrong_date,last_wrong_date,status,updated_at)
    VALUES ('cleared-1','p-a','q-1','math','${tuesday}','${tuesday}','cleared','2026-12-09 03:30:00');
  `);
  const official=sql.prepare(`INSERT INTO art_gaokao_weekly_attempts
    (attempt_id,student_id,week_index,subject_key,status,score,total_points,graded_at,graded_by,submitted_at,
      opens_on,closes_on,started_at,title,duration_minutes,paper_json)
    VALUES (?,?,?,?,?,?,?,?,?,?,? ,date(?,'+6 days'),?,'测试周卷',?,'{"answer":"内部参考"}')`);
  function recordExam(id,week,subject,status,score,total) {
    const date=week===1 ? tuesday : '2026-12-15';
    const at=date+'T14:00:00+08:00';
    official.run(`${id}-${week}-${subject}`,id,week,subject,status,score,total,status==='graded' ? at : null,
      status==='graded' ? parentAccount : null,status==='active' ? null : at,
      date,date,at,total===100 ? 75 : subject==='cn' ? 150 : 120);
  }
  recordExam(childId,1,'math','graded',122,150);
  recordExam(childId,1,'geo','active',null,100);
  recordExam(childId,1,'cn','submitted',null,150);
  recordExam(otherId,1,'math','graded',21,150);
  const recite=sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,day_index,sequence,
    teacher_recite_content,student_test_content,answers) VALUES (?,'math',?,?,'内部教师答案','题目','["秘密"]')`);
  const foundation=sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,
    options,answer,analysis,grading_mode) VALUES (?,'math',?,?,'集合','题目','["A","B"]','A','内部解析','choice')`);
  for (let day=1;day<=6;day++) {
    recite.run('card-'+day,day,day);
    foundation.run('q-'+day,day,day);
  }
  const attempt=sql.prepare(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,
    progress_version,state,result_json,submitted_at) VALUES (?,?,'${childId}',1,'math',?,'["id"]',?,'submitted',?,?)`);
  attempt.run('math-1','120d','initial',0,JSON.stringify({total:1,wrongIds:['q-1'],light:'red'}),
    '2026-12-08 13:00:00');
  attempt.run('math-2','120d','wrong_only',1,JSON.stringify({total:1,wrongIds:[],light:'green'}),
    '2026-12-09 13:30:00');
  sql.exec(`INSERT INTO art_100d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES ('${childId}',1,'math',1,'[]','green','${tuesday}','${tuesday}')`);
  const statement=(query,args=[])=>({
    bind:(...values)=>statement(query,values),
    first:async()=>sql.prepare(query).get(...args) ?? null,
    all:async()=>({results:sql.prepare(query).all(...args)}),
    run:async()=>({meta:sql.prepare(query).run(...args)}),
    execute() {
      const stmt=sql.prepare(query);
      return stmt.columns().length ? {results:stmt.all(...args)} : {meta:stmt.run(...args)};
    }
  });
  const db={prepare:statement,async batch(statements) {
    sql.exec('BEGIN');
    try {
      const data=statements.map(stmt=>stmt.execute());
      sql.exec('COMMIT');
      return data;
    } catch (error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }};
  const env={DB:db,PARENT_REPORT_LINK_SECRET:'study-report-test-signing-value-123456789'};
  const services={resolveAccessIdentity:async request=>request.headers.get('Actor')==='parent'
    ? {role:'parent',accountId:parentAccount,sessionAccount:true} : null,
    readJsonBody:request=>request.json(),
    sameOrigin:(request,url)=>!request.headers.has('Origin') || request.headers.get('Origin')===url.origin};
  const request=async (path,{body, cookie='', now=defaultNow,actor='',headers={}}={})=>{
    const response=await handleArtParentApi(new Request('https://example.test/api/parent/art-'+path,{
      method:body===undefined ? 'GET' : 'POST',
      headers:{Cookie:cookie,Actor:actor,'CF-Connecting-IP':'192.0.2.20',...headers},
      body:body===undefined ? undefined : JSON.stringify(body)
    }),env,services,now);
    return {status:response.status,headers:response.headers,body:await response.json(),
      cookie:response.headers.get('Set-Cookie')?.split(';')[0]};
  };
  return {sql, env, request, recordExam};
}

test('binding issues a scoped private session and revokes it after a code change, unbind, or expiration',async t=>{
  const {sql,request}=fixture(t);
  const unknown=await request('bind',{body:{code:'INVALID'}});
  assert.equal(unknown.status,401);
  assert.equal((await request('report',{cookie:'mrxu_art_parent=FIRST1'})).status,401);
  assert.equal((await request('bind',{body:{code:'FIRST1'},headers:{Origin:'https://different.test'}})).status,403);
  const first=await request('bind',{body:{code:' first1 '}});
  assert.equal(first.status,200,JSON.stringify(first.body));
  assert.deepEqual(first.body,{ok:true,student:{id:childId,alias:'学员甲'}});
  assert.match(first.headers.get('Set-Cookie'),/Path=\/api\/parent; Max-Age=2592000; Secure; HttpOnly; SameSite=Strict/);
  assert.doesNotMatch(first.cookie,/FIRST1|student-a/);
  assert.equal((await request('report?studentId='+otherId,{cookie:first.cookie})).status,403);
  assert.equal((await request('report',{cookie:first.cookie+'a'})).status,401);
  assert.equal((await request('report',{cookie:first.cookie,now:defaultNow+31*86400000})).status,401);
  sql.prepare("UPDATE users SET bind_code='RESET1' WHERE id=?").run(childAccount);
  assert.equal((await request('report',{cookie:first.cookie})).status,401);
  const second=await request('bind',{body:{code:'RESET1'}});
  assert.equal(second.status,200);
  assert.equal((await request('unbind',{body:{},cookie:second.cookie})).status,200);
  assert.equal((await request('report',{cookie:second.cookie})).status,401);
});

test('failed probes are throttled without consuming the shared budget after the per-network cap',async t=>{
  const {sql,request}=fixture(t);
  for (let i=0;i<6;i++) assert.equal((await request('bind',{body:{code:'UNUSED'}})).status,401);
  const limit=await request('bind',{body:{code:'FIRST1'}});
  assert.equal(limit.status,429);
  assert.equal(limit.headers.get('Retry-After'),'900');
  assert.equal(sql.prepare("SELECT attempts FROM art_parent_bind_rates WHERE rate_key='blocking-global'").get().attempts,6);
  assert.equal((await request('bind',{body:{code:'FIRST1'},headers:{'CF-Connecting-IP':'192.0.2.21'}})).status,200);
});

test('linked reports use evidenced date, revisions, scope and grades without exposing answers or other learners',async t=>{
  const {request,recordExam}=fixture(t);
  const {cookie}=await request('bind',{body:{code:'FIRST1'}});
  const first=await request('report?week=1&date='+tuesday,{cookie});
  assert.equal(first.status,200,JSON.stringify(first.body));
  assert.equal(first.headers.get('Cache-Control'),'private, no-store');
  assert.deepEqual(first.body.daily.subjects.find(row=>row.subject==='math').foundation,
    {planned:1,completed:1,correct:0,wrong:1,accuracy:0,light:'red',reviewed:false});
  assert.equal(first.body.daily.percent,100);
  assert.equal(first.body.daily.sealed,false);
  assert.equal(first.body.weekly.daysPlanned,6);
  assert.equal(first.body.weekly.daysCompleted,0);
  assert.equal(first.body.weekly.newGreen,1);
  assert.equal(first.body.weekly.wrongCorrected,1);
  assert.deepEqual(first.body.weekly.weak,[{subject:'geo',label:'地理',title:'等高线'}]);
  assert.equal(first.body.weekly.exam.max,750);
  assert.equal(first.body.weekly.exam.score,122);
  assert.equal(first.body.weekly.exam.completed,1);
  assert.equal(first.body.weekly.exam.subjects.find(row=>row.subject==='cn').score,null);
  assert.equal(first.body.weekly.exam.subjects.find(row=>row.subject==='geo').status,'active');
  assert.doesNotMatch(JSON.stringify(first.body),/内部|秘密|另一位|bind_code|issueTag/);
  const second=await request('report?date='+wednesday,{cookie});
  assert.deepEqual(second.body.daily.reviewed,[{subject:'math',label:'数学',complete:true}]);
  assert.equal((await request('report?date=2026-02-30',{cookie})).status,400);
  assert.equal((await request('report?date=2026-12-11',{cookie})).status,400);
  const rest=await request('report?date='+monday,{cookie,now:Date.parse(monday+'T12:00:00+08:00')});
  assert.equal(rest.body.daily.rest,true);
  assert.equal(rest.body.daily.planned,0);
  assert.equal(first.body.weekly.exam.subjects.find(row=>row.subject==='math').previousScore,null);
  recordExam(childId,2,'math','graded',128,150);
  const next=await request('report?week=2',{cookie,now:Date.parse('2026-12-15T23:00:00+08:00')});
  assert.equal(next.body.weekly.exam.subjects.find(row=>row.subject==='math').delta,6);
  assert.equal(next.body.weekly.exam.delta,null);
  assert.equal((await request('report?week=30',{cookie})).body.weekly.exam,null);
  const genuine=await request('report',{cookie,actor:'parent'});
  assert.equal(genuine.status,200,JSON.stringify(genuine.body));
  assert.deepEqual(genuine.body.students,[{id:otherId,alias:'学员乙'}]);
  assert.equal(genuine.body.mode,'account');
  assert.equal(genuine.body.weekly.exam.score,21);
  assert.equal((await request('report?studentId='+childId,{cookie,actor:'parent'})).status,403);
});

test('scheduled reports archive closed days and weeks idempotently and fall back to matching private snapshots',async t=>{
  const {request,sql,env,recordExam}=fixture(t);
  const {cookie}=await request('bind',{body:{code:'FIRST1'}});
  const time=Date.parse('2026-12-15T03:00:00+08:00');
  assert.deepEqual(await captureArtParentReports(env,time),{daily:2,weekly:2});
  assert.deepEqual(await captureArtParentReports(env,time+3600000),{daily:0,weekly:0});
  const count=sql.prepare('SELECT COUNT(*) AS n FROM art_parent_report_snapshots WHERE student_id=?').get(childId);
  assert.equal(count.n,2);
  recordExam(childId,1,'en','graded',126,150);
  const revised=await request('report?date='+monday+'&week=1',{cookie,now:time});
  assert.equal(revised.body.weekly.exam.score,248);
  sql.exec('DROP TABLE art_node_light_table');
  const fallback=await request('report?date='+monday+'&week=1',{cookie,now:time});
  assert.equal(fallback.status,200,JSON.stringify(fallback.body));
  assert.equal(fallback.body.source,'snapshot');
  assert.equal(fallback.body.weekly.exam.score,122);
  assert.equal((await request('report',{cookie,now:time})).status,503);
});

test('Day 101 shows the planned review even before the learner opens the cards',async t=>{
  const {request,sql}=fixture(t);
  const date=artStudyDate(tuesday,101);
  const now=Date.parse(date+'T10:10:00+08:00');
  const {cookie}=await request('bind',{body:{code:'FIRST1'},now});
  const report=await request('report',{cookie,now});
  assert.equal(report.status,200,JSON.stringify(report.body));
  assert.equal(report.body.daily.dayIndex,101);
  assert.deepEqual(report.body.daily.subjects[0].recitation,
    {planned:5,completed:0,correct:0,wrong:null,accuracy:null,light:'gray',reviewed:false});
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_100d_review_items').get().n,0);
});

test('a configured study plan is visible before the first student login creates course enrollment',async t=>{
  const {request,sql}=fixture(t);
  sql.prepare('DELETE FROM art_100d_progress WHERE student_id=?').run(childId);
  sql.prepare('DELETE FROM art_100d_enrollments WHERE student_id=?').run(childId);
  sql.prepare('DELETE FROM art_120d_enrollments WHERE student_id=?').run(childId);
  sql.prepare("UPDATE art_student_profiles SET start_date='2026-12-09' WHERE student_id=?").run(childId);
  const {cookie}=await request('bind',{body:{code:'FIRST1'}});
  const report=await request('report',{cookie});
  assert.equal(report.status,200,JSON.stringify(report.body));
  assert.equal(report.body.startDate,tuesday);
  assert.equal(report.body.daily.planned,2);
  assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM art_120d_enrollments WHERE student_id=?').get(childId).n,0);
});


test('12 月 7–14 日自然周跨界，教学周、版本、签字与教务状态保持同一孩子，更正要求重签',async t=>{
  const {loadParentReport,signParentReport}=await import('../family-report.mjs');
  const {saveFollowUp,signingStatus}=await import('../src/family-followup.mjs');
  const {familyWindow,scopeForFamily,naturalWindow}=await import('../src/family-week.mjs');
  const {requireRoleStudent}=await import('../rbac-account-store.mjs');
  const {sql,env,request}=fixture(t),db=env.DB;
  for(const name of ['20261204_four_role_accounts','20261207_family_report_ack','20261208_parent_signatures','20261208_teacher_classroom',
    '20261221_teacher_lesson_closure','20261222_student_blind_practice'])sql.exec(read('migrations/'+name+'.sql'));
  sql.prepare("INSERT INTO parent_student_links(id,parent_id,student_id,bind_code,relation_label,created_at) VALUES('parent-of-a',?,?,'FIRST1','家长',datetime('now'))")
    .run(parentAccount,childAccount);
  const parent={role:'parent',displayName:'模拟家长',accountId:parentAccount,sessionAccount:true};
  const admin={role:'admin',displayName:'教务甲',accountId:'acct_'+'a'.repeat(32),sessionAccount:true};
  const scope=scopeForFamily(await requireRoleStudent(db,parent,childId,'parent'));
  const row={studentId:childId,parentId:parentAccount};
  const clock=d=>Date.parse('2026-12-'+String(d).padStart(2,'0')+'T18:00:00+08:00');
  const queue=d=>signingStatus(db,[row],clock(d));
  for(let d=7;d<=14;d++){
    const date='2026-12-'+String(d).padStart(2,'0');
    assert.equal(naturalWindow(date).start,d===14?'2026-12-14':'2026-12-07');
    const period=await familyWindow(db,childId,date);
    assert.deepEqual([period.start,period.end],[tuesday,monday]);
  }
  const viewing=await request('report?week=1&studentId='+childId,{actor:'parent',now:clock(12)});
  const report=await loadParentReport(db,scope,parentAccount,clock(12));
  assert.deepEqual(report.teachingSummary,viewing.body.weekly);
  assert.deepEqual(report.week,{start:tuesday,end:monday});
  assert.deepEqual(report.naturalWeek,{start:'2026-12-07',end:'2026-12-13'});
  const initial=(await queue(12)).unsigned[0];
  assert.equal(initial.reportVersion,report.tokens.weekly);
  for (const [i,action] of ['copied','contacted','replied','copied'].entries()) {
    const stamp={...initial,id:'isolated-step-'+i,action,nextContact:'2026-12-15T08:00:00+08:00'};
    await saveFollowUp(db,admin,stamp,clock(12)+i);
    await saveFollowUp(db,admin,stamp,clock(12)+i);
    const saved=(await queue(12)).unsigned[0].follow;
    assert.equal(saved.action,i===3?'replied':action);
    assert.equal(saved.operator,'教务甲');
    assert.ok(saved.nextContact);
  }
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM family_followup_log').get().n,4);
  const body={kind:'weekly',studentId:childId,periodStart:report.week.start,snapshotId:report.tokens.weekly,confirmed:true};
  await assert.rejects(signParentReport(db,scope,parent,{...body,studentId:otherId},clock(12)),{status:409});
  await assert.rejects(signParentReport(db,scope,parent,{...body,periodStart:'2026-12-07'},clock(12)),{status:409});
  const current=await loadParentReport(db,scope,parentAccount,clock(14));
  assert.equal(current.tokens.weekly,report.tokens.weekly);
  await signParentReport(db,scope,parent,body,clock(14));
  assert.equal((await queue(14)).signed[0].follow.action,'signed');
  assert.equal((await queue(14)).unsigned.length,0);
  sql.prepare('UPDATE art_gaokao_weekly_attempts SET score=130 WHERE student_id=? AND subject_key=? AND week_index=1').run(childId,'math');
  const revised=(await queue(14)).unsigned[0];
  assert.ok(revised.follow.corrected);assert.notEqual(revised.reportVersion,initial.reportVersion);
  await assert.rejects(signParentReport(db,scope,parent,body,clock(14)),{status:409});
  const previous=await loadParentReport(db,{...scope,periodStart:tuesday},parentAccount,clock(15));
  assert.equal(previous.tokens.weekly,revised.reportVersion);
  await signParentReport(db,scope,parent,{...body,snapshotId:previous.tokens.weekly},clock(15));
  assert.equal(sql.prepare('SELECT count(*) n FROM parent_report_signatures').get().n,2);
  assert.equal((await queue(15)).signed.length,0);
});
