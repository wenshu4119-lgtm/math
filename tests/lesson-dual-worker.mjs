// Run separately with the two projects as siblings: node tests/lesson-dual-worker.mjs
// Both production request handlers run locally. Only the transport, D1 and DO
// storage are substituted. Do not allow an accidental outgoing request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { fixture, date } from './helpers/lesson-fixture.mjs';
import { d1 } from './helpers/senior-math-d1.cjs';
import { registerAccount } from '../unified-account-store.mjs';
import main from '../paper-worker.mjs';

const hooks = registerHooks({ resolve(name, context, next) {
  if (name === 'cloudflare:workers') return {shortCircuit:true,url:'data:text/javascript,' +
    'export class WorkerEntrypoint {constructor(ctx,env){this.env=env}} export class DurableObject {constructor(ctx){this.ctx=ctx}}'};
  return next(name, context);
}});
const {default:lesson,LessonSyncSpace,LessonBusyReader}=await import('../../lesson-mrxu-uk/worker.mjs');
hooks.deregister();

async function setup(t) {
  t.mock.method(globalThis,'fetch',async()=>assert.fail('Network is prohibited'));
  const {db,sql}=fixture(t);
  const admin=await registerAccount(db,{role:'student',username:'bookingadmin',displayName:'教务测试',
    password:crypto.randomUUID(),gradeBand:'senior'});
  sql.prepare("UPDATE users SET role='admin' WHERE id=?").run(admin.identity.accountId);
  const asAsync=s=>({...s,bind:(...args)=>asAsync(s.bind(...args)),run:async()=>s.run()});
  const env={DB:{prepare:q=>asAsync(db.prepare(q)),async batch(statements){
    sql.exec('BEGIN');
    try {
      const results=[];
      for (const stmt of statements) results.push(await stmt.run());
      sql.exec('COMMIT');
      return results;
    } catch(error) {
      sql.exec('ROLLBACK');
      throw error;
    }
  }},RBAC_STRICT_ACCOUNTS:'true'};
  const instances=new Map();
  let barrier;
  const independent={SYNC_SPACES:{getByName(key){
    if (!instances.has(key)) {
      const kv=new Map();
      kv.put=kv.set;
      instances.set(key,new LessonSyncSpace({storage:{kv,transactionSync:fn=>fn()}}));
    }
    return instances.get(key);
  }},SCHOOL:{async fetch(request){
    assert.equal(request.headers.get('Authorization'),null);
    const res=await main.fetch(request,env);
    if (request.url.endsWith('/lesson-occupancy')) await barrier?.('lesson');
    return res;
  }}};
  const reader=new LessonBusyReader({},independent);
  env.LESSON_BUSY={hold:reader.hold.bind(reader),unlock:reader.unlock.bind(reader),preview:reader.preview.bind(reader),async check(slots) {
    const result=await reader.check(slots);
    await barrier?.('main');
    return result;
  }};
  const headers={Cookie:'mrxu_session='+admin.token,'Content-Type':'application/json'};
  const state={teachers:[{id:'tLocal',accountId:'tA'}],students:[{id:'sLocal',schoolStudentId:'s1'}],
    pairings:[{id:'p',teacherId:'tLocal',studentId:'sLocal'}],
    schedule:[{id:'class',teacherId:'tLocal',studentId:'sLocal',pairingId:'p',weekStart:'2026-12-07',day:2,start:510,end:630}]};
  async function sync(version) {
    const res=await lesson.fetch(new Request('https://lesson.mrxu.uk/api/sync',{method:'PUT',
      headers:{...headers,Origin:'https://lesson.mrxu.uk',Authorization:'Bearer '+'B'.repeat(43)},
      body:JSON.stringify({state,version})}),independent);
    return {status:res.status,...await res.json()};
  }
  async function book(input={},art=false) {
    const path=art?'/api/v1/art-sprint/task/update-day-schedule':'/api/v1/combat/admin/lesson-reservations';
    const body=art?{taskId:'day',refreshQuestions:false,offlineLessons:[{subjectKey:'math',startTime:'08:30',endTime:'10:30'}]}:
      {action:'save',studentId:'s1',teacherId:'tA',lessonId:'L1',date,startTime:'08:30',endTime:'10:30',...input};
    const res=await main.fetch(new Request('https://mrxu.uk'+path,{method:'POST',headers:{...headers,Origin:'https://mrxu.uk'},
      body:JSON.stringify(body)}),env);
    return {status:res.status,...await res.json()};
  }
  return {sync,book,state,sql,env,adminCookie:headers.Cookie,setBarrier:value=>{barrier=value;}};
}

test('双 Worker 和内存 D1 联合验收，双向互查不改主库，预约、艺考、相邻、释放按同一时段生效',async t=>{
  const {sync,book,state,sql}=await setup(t);
  const changes=()=>sql.prepare('SELECT total_changes() n').get().n;
  async function push(version) {
    const before=changes();
    const result=await sync(version);
    assert.equal(changes(),before);
    return result;
  }
  assert.equal((await push(0)).status,200);
  for (const [input,art,role] of [[{studentId:'s2',lessonId:'L2'},false,'teacher'],
    [{teacherId:'tB',lessonId:'L3'},false,'student'],[{},true,'teacher']]) {
    const result=await book(input,art);
    assert.equal(result.status,409);
    assert.equal(result.error,'lesson_peer_'+role);
  }
  assert.equal((await book({startTime:'10:30',endTime:'12:30'})).status,200);
  state.schedule[0].end=631;
  assert.equal((await push(1)).status,422);
  delete state.teachers[0].accountId;
  assert.equal((await push(1)).error,'school_student_conflict');
  state.schedule=[];
  assert.equal((await push(1)).status,200);
  assert.equal((await book({studentId:'s2',lessonId:'L2'})).status,200);
});

test('双端并发预检均空闲，同师生同一时段只能成功一笔', {timeout:10000}, async t=>{
  const {sync,book,setBarrier}=await setup(t);
  const arriving=new Set();
  const gate=Promise.withResolvers();
  setBarrier(async side=>{
    arriving.add(side);
    if(arriving.size===2) gate.resolve();
    await gate.promise;
  });
  const responses=await Promise.all([sync(0),book()]);
  assert.deepEqual(responses.map(r=>r.status).sort(),[200,409],JSON.stringify(responses).slice(0,300));
  assert.ok(responses.some(r=>/busy|peer/.test(r.error)));
  assert.equal(responses.filter(r=>r.crossScheduleWarning).length,0);
});

test('同一线索注册、逐科派师、课窗及跨站并发、正式预约、师生查课、消课和授权冲正', {timeout:30000}, async t=>{
  const {sql,env,state,sync,adminCookie,setBarrier}=await setup(t);
  d1(sql,['20261204_four_role_accounts','20261216_unified_accounts','20261230_admin_student_settings',
    '20261231_admin_student_access_expiry','20261221_enrollment_quick_assessment','20261220_teacher_lesson_notice_reads',
    '20261208_teacher_classroom','20261221_teacher_lesson_closure','20261222_student_blind_practice'].map(n=>'migrations/'+n+'.sql'));
  const password='P4'+crypto.randomUUID();
  async function call(path,input,cookie=adminCookie,expected=200){
    const res=await main.fetch(new Request('https://mrxu.uk/api/'+path,{method:input?'POST':'GET',
      headers:{Cookie:cookie,'Content-Type':'application/json',Origin:'https://mrxu.uk'},
      body:input?JSON.stringify(input):undefined}),env);
    const data=await res.json();
    assert.ok([expected].flat().includes(res.status),[path,res.status,data.code||data.error,data.message].join(' '));
    data.httpStatus=res.status;
    return path==='auth/login'?res.headers.getSetCookie()[0].split(';')[0]:data;
  }
  const teacher=async (subject,username)=>(await call('admin/accounts',{
    role:'teacher',username,password,subjectKeys:[subject],displayName:'同名老师'})).account.accountId;
  const math=await teacher('math','school-math'),en=await teacher('en','school-en');
  sql.exec(`INSERT INTO enrollment_quick_assessments(assessment_id,track,subject_key,origin_host,answer_hash,report_json,contact_name,contact_phone,booked_at)
    VALUES ('from-screen','senior','math','senior.mrxu.uk','hash','{}','多科同学','13900000003',datetime('now'))`);
  const source=(await call('admin/intake?sourceKey=quick%3Afrom-screen')).source;
  const grant={username:'school-student',student_name:source.name,password,band:'senior',study_mode:'senior_burst',
    current_score:50,target_score:75,plan_code:'senior_single',allowed_subjects:['en','math'],valid_days:60,
    teachersBySubject:{math,en},sourceKey:source.key};
  const {student:{studentId},teacherAssignments}=await call('admin/students/direct-grant',grant);
  assert.equal(teacherAssignments.length,2);
  await call('admin/students/direct-grant',{...grant,username:'duplicate-pupil'},adminCookie,409);
  const reserve=(options={},status=200,cookie=adminCookie)=>call('v1/combat/admin/lesson-reservations',
    {studentId,teacherId:math,...options},cookie,status);
  const ledger=()=>reserve({action:'register'});
  const start=await ledger();
  assert.deepEqual(start.assignments.map(x=>x.teacherId).sort(),[math,en].sort());
  assert.equal(start.summary.reserved,0);
  const plan={stage:'senior',scope:'enrolled_subjects',subject:'total',startScore:132,targetScore:156,studentId,
    examDate:new Date(Date.now()+95*86400000).toISOString().slice(0,10),learningAbility:'regular',delivery:true,
    subjects:[{subjectKey:'math',startScore:60,targetScore:72},{subjectKey:'en',startScore:72,targetScore:84}]};
  const preview=await call('plan/generate',plan);
  const saved=await call('plan/generate',{...plan,confirm:true,previewToken:preview.previewToken,expectedRevisions:preview.currentRevisions});
  const planned=await ledger();
  const active=planned.lessons.filter(r=>r.subjectKey==='math').find(r=>r.date>saved.today);
  assert.equal(active.minutes,120);
  const count=planned.summary.planned;
  assert.ok(count>1);
  const summary=(reserved,completed=0)=>({planned:count,awaiting:count-reserved-completed,reserved,completed});
  assert.deepEqual(planned.summary,summary(0));
  const {lessonId,date:day}=active;
  const slot={action:'save',lessonId,date:day,startTime:'08:30',endTime:'10:30'};
  const hours=[{start:'18:30',end:'20:30'}];
  const one=await reserve({action:'availability',role:'student',windows:{5:hours}});
  const choices=()=>reserve({action:'preview',date:day,ranges:[{startTime:'08:30',endTime:'10:30'}]});
  assert.equal((await choices()).conflicts[0].code,'student_outside_window');
  await reserve(slot,409);
  assert.deepEqual((await ledger()).summary,summary(0));
  await reserve({action:'availability',role:'student',windows:{5:hours,[day]:[{start:'08:30',end:'10:30'}]},
    confirmed:true,version:one.windows[0].version});
  assert.deepEqual((await choices()).conflicts,[]);
  const weekday=new Date(day+'T00:00:00Z').getUTCDay()||7;
  const monday=new Date(Date.parse(day+'T00:00:00Z')-(weekday-1)*86400000).toISOString().slice(0,10);
  state.teachers[0].accountId=math;state.students[0].schoolStudentId=studentId;
  Object.assign(state.schedule[0],{day:weekday,weekStart:monday});
  const arriving=new Set(),gate=Promise.withResolvers();
  setBarrier(async side=>{arriving.add(side);if(arriving.size===2)gate.resolve();await gate.promise;});
  const [calendar,school]=await Promise.all([sync(0),reserve(slot,[200,409])]);
  setBarrier(null);
  assert.deepEqual([calendar.status,school.httpStatus].sort(),[200,409]);
  if(calendar.status===200){
    assert.deepEqual((await ledger()).summary,summary(0));
    assert.ok((await choices()).conflicts.length);
    state.schedule=[];assert.equal((await sync(1)).status,200);
    await reserve(slot);
  }
  const booking=await ledger();
  assert.deepEqual(booking.summary,summary(1));
  const lesson=booking.lessons.find(r=>r.lessonId===lessonId);
  assert.equal(lesson.fulfilment,'已约');
  assert.equal(lesson.teacherId,math);
  assert.deepEqual([lesson.startTime,lesson.endTime],['08:30','10:30']);
  const login=account=>call('auth/login',{account,password},'');
  const staff=await login('school-math'),pupil=await login('school-student');
  const teachView=cookie=>call('teacher/roster',undefined,cookie).then(d=>d.lessons.find(l=>l.lessonId===lessonId));
  const learnView=cookie=>call('plan/progress?stage=senior&subject=math',undefined,cookie).then(d=>d.plan.delivery.lessons.find(l=>l.lessonId===lessonId));
  for (const v of [await teachView(staff),await learnView(pupil)])
    assert.deepEqual([v.lessonId,v.date,v.startTime,v.endTime],[lessonId,day,'08:30','10:30']);
  const receipt={studentId,lessonId,bookingVersion:lesson.bookingVersion,confirmUsage:true};
  await call('teacher/lesson/complete',receipt,staff,409);
  await call('teacher/lesson/complete',receipt,pupil,403);
  assert.equal((await reserve({action:'check-completion',lessonId})).usage.eligible,false);
  assert.deepEqual((await ledger()).summary,summary(1));
  // Move this test's JavaScript clock, never the machine clock or the server's database.
  t.mock.timers.enable({apis:['Date'],now:Date.parse(day+'T10:31:00+08:00')});
  const check=(await reserve({action:'check-completion',lessonId})).usage;
  assert.deepEqual([check.eligible,check.before,check.after,check.minutes],[true,0,1,120]);
  const done=await call('teacher/lesson/complete',receipt,staff);
  const again=await call('teacher/lesson/complete',receipt,staff);
  assert.equal(again.completedAt,done.completedAt);
  assert.deepEqual((await ledger()).summary,summary(0,1));
  assert.equal((await learnView(pupil)).fulfilment,'完成');
  assert.equal((await teachView(staff)).status,'done');
  const reversal={action:'reverse',studentId,lessonId,confirmed:true,completedAt:done.completedAt,reason:'依据签到单撤回误消课'};
  await reserve(reversal,403,staff);
  const reversed=await reserve(reversal);
  assert.ok(reversed.receipt);assert.equal(reversed.deltaMinutes,-120);
  await reserve(reversal,409);
  assert.deepEqual((await ledger()).summary,summary(1));
  assert.equal((await learnView(pupil)).fulfilment,'已约');
  assert.equal((await teachView(staff)).status,'pending');
  const entries=sql.prepare('SELECT delta_minutes FROM lesson_usage_events WHERE lesson_id=? ORDER BY rowid').all(lessonId);
  assert.deepEqual(entries.map(row=>row.delta_minutes),[120,-120]);
  console.log('One pupil, two subjects, one lesson ID shared by admin, calendar, teacher and pupil.',
    'Plans/awaiting/booked/done',count+'/'+count+'/0/0 → '+count+'/'+(count-1)+'/1/0 → '+count+'/'+(count-1)+'/0/1 → '+count+'/'+(count-1)+'/1/0. Concurrent statuses 200/409. Minutes +120 −120.');
});
