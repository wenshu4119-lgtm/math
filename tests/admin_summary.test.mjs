import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { SUMMARY_PATH, handleAdminSummary, summarize } from '../src/admin-summary.mjs';
import { artStudyDate } from '../src/art-study-cycle.mjs';

const today='2026-12-16', first='2026-11-10', second='2026-12-08';
const admin={role:'admin',sessionAccount:true};
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
const makeRequest=(query={},method='GET')=>new Request('https://mrxu.invalid'+SUMMARY_PATH+'?'+new URLSearchParams(query),{method});
const zero={n:0,d:0,pass:0,eligible:0,graded:0,right:0};

function readOnly(t,sql) {
  sql.exec('PRAGMA query_only=ON');
  const count=()=>sql.prepare('SELECT total_changes() n').get().n;
  const initial=count();
  t.after(()=>{assert.equal(count(),initial);sql.close();});
  const statement=(query,args=[])=>{
    assert.match(query,/^\s*(SELECT|WITH)\b/i);
    return {bind:(...values)=>statement(query,values),
      first:async()=>sql.prepare(query).get(...args) ?? null,
      all:async()=>({success:true,results:sql.prepare(query).all(...args)})};
  };
  return {prepare:statement,batch:queries=>Promise.all(queries.map(q=>q.all()))};
}

function students(sql) {
  const add=sql.prepare(`INSERT INTO student_profiles(student_id,display_alias,stage,grade_label,enrollment_category,
    province,subject_track,admin_commentary) VALUES (?,?,?,'毕业班','graduation_sprint','湖北',?,'PRIVATE-备注')`);
  const user=sql.prepare(`INSERT INTO users(student_id,id,role,grade_band,status,user_scene,subject_keys_json,password_hash)
    VALUES (?,?,'student',?,?,?,?, 'PRIVATE-认证')`);
  for(const [id,band,stream] of [['a','art','物理类'],['b','art','历史类'],['j','junior','全科'],['s','senior','理科'],
    ['disabled','senior'],['archived','senior'],['demo','art'],['legacy-off','art'],['guest_course_testing','art'],['stu_v2_local','art']]) {
    add.run(id,stream?'学员'+id:'PRIVATE-不可见学员',band==='junior'?'junior':'senior',stream||'');
    user.run(id,'PRIVATE-账号-'+id,band,id==='disabled'?'disabled':'active',band==='art'?'art_full':'online_member',
      band==='art'?'["cn","math","en","hist","geo","politics"]':'["math"]');
  }
  sql.exec(`UPDATE users SET membership_status='archived' WHERE student_id='archived';
    INSERT INTO rbac_accounts(account_id,login_name,display_name,role,student_id,credential_hash,active,created_at,updated_at)
    VALUES ('old','PRIVATE-login','PRIVATE-real','student','legacy-off','PRIVATE-hash',0,'${today}','${today}');
    INSERT INTO art_student_profiles(profile_id,student_id,display_name,is_demo,start_date,end_date) VALUES
      ('d','demo','PRIVATE-示例',1,'${first}','2027-07-01'),('pa','a','PRIVATE-原名',0,'${first}','2027-07-01');
    INSERT INTO student_admin_settings(student_id,art_subjects_json,access_code_hash,note)
      VALUES ('a','["cn","math","en","phys","chem","bio"]','PRIVATE-hash','PRIVATE-note');
    INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('a','${first}'),('b','${second}');
    INSERT INTO art_120d_enrollments(student_id,start_date) VALUES ('a','${first}'),('b','${second}');`);
}

function art(sql,tiers) {
  const card=sql.prepare(`INSERT INTO art_100d_items(item_id,subject_key,sequence,day_index,chapter,
    teacher_recite_content,student_test_content) VALUES (?,'math',?,?,'函数','PRIVATE-答案','PRIVATE-题干')`);
  const question=sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,sequence,day_index,module,stem,
    answer,grading_mode) VALUES (?,?,?,?,'函数','PRIVATE-题干','PRIVATE-参考答案','choice')`);
  const marked=sql.prepare(`INSERT INTO art_100d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on)
    VALUES (?,?,'math',1,?,?,?,?)`);
  const graded=sql.prepare(`INSERT INTO art_120d_progress(student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on,
    review_open_on,submission_hash) VALUES (?,?,'math',1,?,?,?,?,?,printf('%064d',1))`);
  for(let day=1;day<=33;day++) {
    card.run('PRIVATE-c'+day,day,day);
    question.run('PRIVATE-q'+day,'math',day,day);
    if(day>32)continue;
    const date=artStudyDate(first,day);
    marked.run('a',day,day>=31?JSON.stringify(['PRIVATE-c'+day]):'[]',day>=31?'red':'green',date,date);
    graded.run('a',day,day===32?'["PRIVATE-q32"]':'[]',day===32?'red':'green',date,date,date);
  }
  marked.run('b',8,'["PRIVATE-c8"]','red',today,today);
  graded.run('b',8,'[]','green',today,today,today);
  question.run('PRIVATE-phys','physics',1,32);
  // The admin override must exclude this former elective.
  sql.exec(`INSERT INTO art_100d_items(item_id,subject_key,sequence,day_index,teacher_recite_content,student_test_content)
    VALUES ('PRIVATE-geo','geo',1,32,'PRIVATE-教师','PRIVATE-学生')`);
  if(tiers)sql.exec(`CREATE TABLE student_subject_tiers(student_id,subject_key,tier,PRIMARY KEY(student_id,subject_key));
    INSERT INTO student_subject_tiers VALUES ('a','math','foundation'),('a','en','advanced'),('b','math','foundation');`);
  const exam=sql.prepare(`INSERT INTO art_weekly_exams(exam_id,student_id,subject_key,week_index,
    opens_on,practice,status,question_snapshot_json,attempt_items_json,result_json,created_at,submitted_at,graded_at)
    VALUES (?,?,?,?,'2026-12-06',0,'graded','["PRIVATE-卷"]','["PRIVATE-题"]','{}','2026-12-06','2026-12-06',?)`);
  const score=sql.prepare(`INSERT INTO art_weekly_exam_items(exam_id,student_id,subject_key,week_index,item_id,source_type,
    source_day,correct,points,earned,graded_at) VALUES (?,?,?,?,'PRIVATE-题','120d',1,0,?,?,?)`);
  for(const [id,key,week,n,max] of [['a','math',4,9,10],['a','math',5,19,20],['a','en',4,95,100],
    ['a','en',5,90,100],['a','chem',5,98,109],['b','math',1,9,10]]) {
    const token='PRIVATE-'+id+key+week, date=week===4?'2026-12-06':today;
    exam.run(token,id,key,week,date);
    score.run(token,id,key,week,max,n,date);
  }
}

function ordinary(sql) {
  sql.exec(`UPDATE users SET subject_keys_json='[]' WHERE student_id='j';
    INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,
    daily_minutes,started_at,created_at,updated_at,lag_status) VALUES
    ('pj','j','math','junior',20,80,'2027-06-01',60,'${second}','${second}','${second}','warning'),
    ('ps','s','math','senior',30,100,'2027-06-01',60,'${second}','${second}','${second}','normal');
    INSERT INTO user_daily_tasks(user_id,subject,plan_id,plan_date,task_json,updated_at) VALUES
    ('j','math','pj','2026-12-09','[{"taskId":"old","requiredCorrect":1,"nodeId":"junior:old"}]','${today}'),
    ('j','math','pj','${today}','[{"taskId":"current","nodeId":"junior:n","requiredCorrect":1},
      {"taskId":"gray","status":"gray","requiredCorrect":1}]','${today}'),
    ('s','math','ps','2026-12-14','[{"taskId":"activity","workItems":[{"id":"read"}]}]','${today}');
    INSERT INTO user_plan_activity_logs VALUES ('s','activity','read','2026-12-14');
    INSERT INTO user_question_logs(id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id)
    VALUES ('l','j','PRIVATE-q','junior:n','junior','math','online',1,'2026-12-15T16:00:00Z','PRIVATE-作答');
    INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
    VALUES ('node','senior','math','数学',3,'函数');
    INSERT INTO teacher_dispatch_handouts(dispatch_id,subject_key,title,node_ids_json,student_ids_json,created_at)
    VALUES ('PRIVATE-派发','math','PRIVATE-文件名','["node"]','["a","b","disabled"]','2026-12-15T16:00:00Z');
    INSERT INTO knowledge_base_docs(doc_id,stage,subject_key,manual_node_id,kb_category,title,content_markdown,created_at)
    VALUES ('PRIVATE-文档','senior','math','node','基础必掌握类','函数讲义','PRIVATE-正文','${today}');`);
}

function fixture(t,{empty=false,tiers=true}={}) {
  const sql=new DatabaseSync(':memory:'),handouts=new DatabaseSync(':memory:');
  sql.exec(read('schema.sql'));
  for(const name of ['20261210_art_100d_universal','20261210_art_120d_foundation','20261210_art_closed_quiz',
    '20261210_art_recitation_review','20261210_art_weekly_exams','20261210_art_mock_papers',
    '20261230_admin_student_settings','20261220_student_file_archives','20261222_lesson_materials']) {
    sql.exec(read('migrations/'+name+'.sql'));
  }
  handouts.exec(read('migrations/20270101_senior_math_handouts.sql'));
  handouts.exec(`INSERT INTO senior_math_handout_runs(id,status,published_at) VALUES ('v1','published','${today}');
    INSERT INTO senior_math_handout_documents(run_id,id,title,teacher_source) VALUES ('v1','d','数学','PRIVATE-源文件');`);
  if(!empty){students(sql);art(sql,tiers);ordinary(sql);}
  const env={DB:readOnly(t,sql),SENIOR_MATH_HANDOUT_DB:readOnly(t,handouts)};
  return async(query={},status=200)=>{
    const response=await handleAdminSummary(makeRequest(query),env,admin,today);
    assert.equal(response.status,status);
    assert.match(response.headers.get('Cache-Control'),/private.*no-store/);
    const data=await response.json();
    assert.doesNotMatch(JSON.stringify(data),/PRIVATE-|password_hash|access_code_hash|userId|wrong_ids|submission_id|answer_json|r2_key/);
    if(status===200)assert.equal(data.ok,true);
    return data;
  };
}

test('管理员汇总只接受管理员本人只读请求，非法角色和参数在查询前拒绝',async()=>{
  assert.equal(SUMMARY_PATH,'/api/v1/combat/admin/summary');
  for(const actor of [null,{role:'student'},{role:'teacher'},{role:'parent'},{...admin,shared:true},{...admin,trial:true}]) {
    const response=await handleAdminSummary(makeRequest({detail:'a'}),{},actor,today);
    assert.equal(response.status,403);
    assert.match(response.headers.get('Cache-Control'),/no-store/);
  }
  assert.equal((await handleAdminSummary(makeRequest({},'POST'),{},admin,today)).status,405);
  for(const query of [{range:'bogus'},{offset:-1},{offset:1.5},{offset:1000001},{subject:'private'},{id:'x'.repeat(129)}]) {
    assert.equal((await handleAdminSummary(makeRequest(query),{},admin,today)).status,400);
  }
});

test('真实表结构下的混合学员与四个时间窗口，选科、批次、薄弱名单和派发去重保持一致',async t=>{
  const get=fixture(t);
  const view=await get();
  assert.deepEqual(view.warnings,[]);
  assert.deepEqual(view.people.map(p=>p.id).sort(),['a','b','j','s']);
  assert.deepEqual(view.options.map(p=>p.id).sort(),['a','b','j','s']);
  assert.deepEqual(view.current,{n:6,d:5,pass:2,eligible:6,graded:5,right:2});
  assert.equal(view.totals.n,84);
  assert.equal(view.totals.d,68);
  assert.equal(view.plan,20);
  assert.equal(view.actual,16);
  const a=view.people.find(p=>p.id==='a'), b=view.people.find(p=>p.id==='b');
  assert.deepEqual([a.plan,a.actual,a.sealed,a.lag],[32,31,30,1]);
  assert.deepEqual([b.plan,b.actual,b.sealed,b.lag],[8,1,0,7]);
  assert.ok(a.keys.includes('phys')&&!a.keys.includes('geo'));
  assert.deepEqual(view.people.find(p=>p.id==='j').alerts,['math']);
  assert.deepEqual(view.subjects.map(r=>r.key),['math','phys']);
  const math=view.subjects.find(r=>r.key==='math');
  assert.equal(math.n,5);
  assert.equal(math.weak[0].name,'函数');
  assert.deepEqual(math.weak[0].ids.slice().sort(),['a','b']);
  assert.equal(view.materials.length,2);
  assert.equal(view.materials.filter(m=>m.kind==='攻坚讲义派发').length,1);
  assert.ok(view.materials.every(m=>m.linked && m.points.includes('函数')));
  assert.equal(view.stock.find(r=>r.name==='高中数学精品讲义').total,1);
  for(const [range,from,n] of [['today',today,6],['seven','2026-12-10',27],['week','2026-12-14',11],['all','1970-01-01',84]]) {
    const result=await get({range});
    assert.equal(result.from,from);assert.equal(result.current.n,n);
    assert.deepEqual(result.totals,view.totals);
    assert.deepEqual([result.plan,result.actual],[20,16]);
    if(range==='all')assert.deepEqual(result.current,result.totals);
  }
  const junior=await get({stage:'初中'});
  assert.deepEqual(junior.people.map(p=>p.id),['j']);
  assert.equal(junior.current.n,1);assert.equal(junior.plan,null);
  assert.deepEqual(junior.stock,view.stock);assert.deepEqual(junior.materials,[]);
  assert.deepEqual((await get({track:'艺考文化课',cohort:second})).people.map(p=>p.id),['b']);
  assert.deepEqual((await get({stream:'物理类'})).people.map(p=>p.id),['a']);
  assert.equal((await get({id:'a'})).current.n,3);
  for(const id of ['disabled','demo','archived','legacy-off','guest_course_testing','stu_v2_local'])await get({id},404);
});

test('按科连续两次有效周测达到九成才建议基础档升档，未定档不推断',async t=>{
  const view=await fixture(t)({id:'a'});
  const math=view.weekly.find(e=>e.key==='math');
  assert.deepEqual([math.score,math.max,math.prev,math.prevMax,math.high,math.streak,math.promote],[19,20,9,10,true,true,true]);
  const english=view.weekly.find(e=>e.key==='en');
  assert.ok(english.streak && !english.promote);
  assert.equal(view.weekly.find(e=>e.key==='chem').high,false);
  const noTiers=await fixture(t,{tiers:false})();
  assert.ok(noTiers.weekly.some(e=>e.streak));
  assert.ok(noTiers.weekly.every(e=>!e.promote));
  assert.ok(noTiers.people.every(p=>Object.keys(p.tiers).length===0));
  assert.equal(noTiers.weekly.find(e=>e.id==='b').prev,null);
});

test('学员明细先列未交，按科筛选，跨页不重复，越权与跨筛选条件访问失败',async t=>{
  const get=fixture(t),scope={detail:'a',range:'all'};
  const page1=await get(scope),page2=await get({...scope,offset:50});
  assert.equal(page1.count,65);assert.equal(page1.items.length,50);assert.equal(page2.items.length,15);
  const items=[...page1.items,...page2.items];
  assert.equal(new Set(items.map(r=>r.date+r.key+r.kind)).size,65);
  assert.deepEqual(items[0],{key:'phys',kind:'基础训练',day:32,date:today,n:1,done:false,pass:false,graded:0,right:0});
  assert.equal(items.filter(r=>r.done).length,64);
  assert.ok(items.every(r=>!('points' in r)&&!('id' in r)));
  assert.ok(!('stock' in page1)&&!('people' in page1)&&!('options' in page1));
  assert.equal((await get({...scope,subject:'math'})).count,64);
  assert.equal((await get({detail:'a',subject:'math'})).count,2);
  assert.equal((await get({detail:'a',subject:'geo'})).count,0);
  assert.deepEqual((await get({...scope,offset:65})).items,[]);
  await get({...scope,id:'b'},404);
  await get({...scope,stage:'初中'},404);
  await get({detail:'disabled'},404);
});

test('无学员或无匹配时分母为零，排期缺失不误报警',async t=>{
  for(const result of [await fixture(t,{empty:true})(),await fixture(t)({cohort:'未排期'})]) {
    assert.deepEqual(result.current,zero);assert.deepEqual(result.totals,zero);
    assert.equal(result.plan,null);assert.equal(result.actual,null);
    for(const field of ['subjects','people','weekly','materials'])assert.deepEqual(result[field],[]);
  }
  const partial=summarize([{id:'a',name:'甲',keys:['math'],art:true,start120:second}],
    [{id:'a',key:'math',date:today,day:8,done:true,pass:true,graded:1,right:1}],[],[],today,today);
  assert.equal(partial.plan,null);assert.equal(partial.people[0].lag,null);
});
