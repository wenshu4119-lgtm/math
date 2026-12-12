import { test } from 'node:test';
import assert from 'node:assert/strict';
import { actor, date, fixture } from './helpers/lesson-fixture.mjs';
import { d1 } from './helpers/senior-math-d1.cjs';
import { listLessonReservations, writeLessonReservation, readSchoolBusy, hasLessonAssignments } from '../src/lesson-reservations.mjs';

const other = { studentId:'s2',lessonId:'L2' };
const chinese = { teacherId:'tB',lessonId:'L3' };
const adjacent = { startTime:'10:30',endTime:'12:30' };

test('主站空分配提示依据生效关系，双方启用、未撤销且教师已授权该科才计入', async t => {
  const { sql, db } = fixture(t);
  const available = () => hasLessonAssignments(db, actor);
  assert.equal(await available(), true);
  sql.exec("UPDATE teacher_student_assignments SET status='completed' WHERE id IN ('2','3')");
  for (const id of ['tA','account_one']) {
    sql.prepare("UPDATE users SET status='disabled' WHERE id=?").run(id);
    assert.equal(await available(), false);
    sql.prepare("UPDATE users SET status='active' WHERE id=?").run(id);
  }
  sql.exec(`UPDATE users SET teaching_subjects_json='["cn"]' WHERE id='tA'`);
  assert.equal(await available(), false);
  sql.exec(`UPDATE users SET teaching_subjects_json='["math"]' WHERE id='tA'`);
  assert.equal(await available(), true);
  await assert.rejects(hasLessonAssignments(db, {...actor,role:'student'}),{status:403});
});

test('独立排课只读核对主站正式预约、艺考改课和禁排，仅返回请求序号和冲突类别', async t => {
  const { db, sql, save, amend } = fixture(t);
  await save();
  amend([{subjectKey:'cn',startTime:'13:30',endTime:'14:30'}]);
  await save({action:'block',date:null,weekday:2,startTime:'14:30',endTime:'15:30'});
  const base = { date,start:630,end:750,teacherId:'tA',studentId:'s1' };
  const count = () => sql.prepare('SELECT total_changes() AS n').get().n;
  const initial = count();
  const check = async props => (await readSchoolBusy(db,actor,{ slots:[base,{...base,...props}] })).conflict;
  assert.equal(await check({start:510,end:630,date:'2026-12-09'}),null);
  assert.deepEqual(await check({start:629,studentId:'s2'}),{index:1,role:'teacher'});
  assert.deepEqual(await check({start:629,teacherId:'tB'}),{index:1,role:'student'});
  assert.deepEqual(await check({start:810,end:870,teacherId:'tB',studentId:null}),{index:1,role:'teacher'});
  assert.deepEqual(await check({start:869,end:870,teacherId:null}),{index:1,role:'student'});
  assert.deepEqual(await check({start:870,end:900,date:'2026-12-15'}),{index:1,role:'teacher'});
  assert.equal(await check({start:930,end:940}),null);
  await assert.rejects(readSchoolBusy(db,{...actor,role:'teacher'},{slots:[base]}),{status:403});
  await assert.rejects(check({date:'2026-02-30'}),{status:400});
  await assert.rejects(check({end:630}),{status:400});
  await assert.rejects(check({teacherId:null,studentId:null}),{status:400});
  assert.equal(count(),initial);
});

test('主站提交前双向核对，远端冲突、故障、异常响应都保留原预约，删除无需远端在线', async t => {
  const {db,read,save} = fixture(t);
  const [original]=(await save()).reservations;
  const change = {action:'save', ...original, ...adjacent,confirmed:true};
  for (const role of ['teacher','student']) {
    await assert.rejects(writeLessonReservation(db,actor,change,{check: async slots=>{
      assert.deepEqual(slots,[{date,start:630,end:750,teacherId:'tA',studentId:'s1'}]);
      return {ok:true,conflict:{index:0,role}};
    }}),{ status:409, code:'lesson_peer_' + role });
  }
  for(const check of [async()=>{throw Error('offline')}, async()=>({ok:true}), async()=>({ok:false})]) {
    await assert.rejects(writeLessonReservation(db,actor,change,{check}),{status:503});
  }
  assert.deepEqual((await read()).reservations,[original]);
  await writeLessonReservation(db,actor,{...original,action:'remove',confirmed:true},{check:()=>assert.fail()});
  assert.deepEqual((await read()).reservations,[]);
});

test('主站写后只读复核独立时段，竞态冲突或失联时提示已保存，不误报提交失败', async t => {
  const {db,read}=fixture(t);
  for(const role of ['teacher','offline']) {
    let calls=0;
    const board=await writeLessonReservation(db,actor,{action:'save', studentId:'s1',lessonId:'L1',
      teacherId:'tA',date,startTime:'08:30',endTime:'10:30'},{
      async check() {
        if (++calls===1) return {ok:true,conflict:null};
        if (role==='offline') throw Error('offline');
        return {ok:true,conflict:{index:0,role}};
      }
    });
    assert.equal(calls,2);
    assert.match(board.crossScheduleWarning,role==='teacher' ? /主站已保存.*老师课程冲突/ : /主站已保存.*未能再次核对/);
    assert.equal((await read()).reservations.length,1);
    await writeLessonReservation(db,actor,{...board.reservations[0],action:'remove',confirmed:true});
  }
});

test('艺考手工改课按唯一生效教师核对独立课表，拒绝时保留原日程及原时段，版本竞争不会覆盖新课', async t => {
  const {sql,db,amend,read}=fixture(t);
  const {updateSingleDayScheduleAndTasks}=await import('../art-sprint-loops.mjs');
  amend([{subjectKey:'cn',startTime:'13:30',endTime:'15:30'}]);
  const initial=(await read()).reservations;
  const taskRow=sql.prepare("SELECT * FROM art_daily_tasks WHERE task_id='day'").get();
  const profileRow=sql.prepare("SELECT * FROM art_student_profiles WHERE profile_id='art1'").get();
  const update = check=>updateSingleDayScheduleAndTasks(db,{taskRow,profileRow,
    offlineLessons:[{subjectKey:'math',time:'08:30 - 10:30'}],refreshQuestions:false,lessonBusy:{check}});
  for(const role of ['teacher','student']) {
    await assert.rejects(update(async slots=>{
      assert.deepEqual(slots,[{teacherId:'tA',studentId:'s1',date,start:510,end:630}]);
      return {ok:true,conflict:{index:0,role}};
    }),{status:409,code:'lesson_peer_'+role});
  }
  assert.deepEqual((await read()).reservations,initial);
  assert.equal(sql.prepare("SELECT offline_lessons_json FROM art_daily_tasks WHERE task_id='day'").get().offline_lessons_json,taskRow.offline_lessons_json);
  await assert.rejects(update(async()=>{
    amend([]);
    return {ok:true,conflict:null};
  }),{status:409,code:'lesson_version_required'});
  assert.deepEqual((await read()).reservations,[]);
});
test('课次抽屉按教师取跨学员占用，不返回其他学员、课次或署名信息', async t=>{
  const {save, read} = fixture(t);
  await save(other);
  const summary = await read();
  assert.equal(summary.fullTime, true);
  assert.deepEqual(summary.teacherBusy,[{teacherId:'tA',date,startTime:'08:30',endTime:'10:30'}]);
  await save(chinese);
  const otherSummary = await read('s2');
  assert.equal(otherSummary.fullTime,false);
  assert.deepEqual(otherSummary.teacherBusy,[]);
});
test('排课只接受正式管理员，按用户账号关联档案学号，教师同名和讲义署名不会改派',async t=>{
  const {db,read,save}=fixture(t);
  await assert.rejects(listLessonReservations(db,{...actor,role:'teacher'},{studentId:'s1'}),{status:403});
  await assert.rejects(writeLessonReservation(db,{role:'admin'},{}),{status:403});
  assert.deepEqual((await read()).assignments.map(a=>[a.teacherId,a.subjectKey]),[['tB','cn'],['tA','math']]);
  await assert.rejects(save({teacherId:'tB'}),{code:'lesson_assignment_missing'});
  await assert.rejects(save({date:'2026-02-30'}),{code:'invalid_lesson_date'});
  await assert.rejects(save({date:'2026-12-09'}),{code:'lesson_plan_changed'});
  await assert.rejects(save({endTime:'10:31'}),{code:'invalid_lesson_duration'});
  const row=(await save()).reservations[0];
  assert.deepEqual([row.teacherId,row.teacherName,row.signature,row.studentId],['tA','王老师','讲义署名','s1']);
  assert.equal((await read('account_one')).reservations.length,0);
});
test('并发预约同一教师只成功一笔，相邻时段可排，同学员跨教师冲突拒绝',async t=>{
  const {read,save}=fixture(t);
  const results=await Promise.allSettled([save(),save(other)]);
  assert.equal(results.filter(x=>x.status==='fulfilled').length,1);
  assert.equal(results.find(x=>x.status==='rejected').reason.code,'lesson_teacher_conflict');
  assert.equal((await read()).reservations.length,1);
  await assert.rejects(save(chinese),{code:'lesson_student_conflict'});
  await save({...other,...adjacent});
  const old=(await read()).reservations[0];
  await assert.rejects(save({...old,...adjacent}),{code:'lesson_confirmation_required'});
  await assert.rejects(save({...old,...adjacent,confirmed:true}),{code:'lesson_teacher_conflict'});
  assert.deepEqual((await read()).reservations,[old]);
  const row=(await save({...old,confirmed:true,startTime:'13:30',endTime:'15:30'})).reservations[0];
  assert.equal(row.id,old.id);
  assert.notEqual(row.version,old.version);
  await assert.rejects(save({...old,confirmed:true}),{code:'lesson_version_required'});
  await assert.rejects(save({...row,action:'remove'}),{code:'lesson_confirmation_required'});
  await assert.rejects(save({...old,action:'remove',confirmed:true}),{code:'lesson_version_required'});
  assert.equal((await save({...row,action:'remove',confirmed:true})).reservations.length,0);
});
test('按周、指定日期禁排双向校验，不可通过替换课次规避',async t=>{
  const {save,read}=fixture(t);
  const blocked = await save({action:'block',weekday:2,date:null});
  const [block] = blocked.unavailable;
  await assert.rejects(save(other),{code:'lesson_teacher_unavailable'});
  await assert.rejects(save({action:'block',weekday:2,date:null}),{code:'lesson_block_duplicate'});
  await assert.rejects(save({...block,action:'unblock'}),{code:'lesson_confirmation_required'});
  await save({...block,action:'unblock',confirmed:true});
  await save({action:'block',date,startTime:'10:29',endTime:'11:30'});
  await assert.rejects(save(other),{code:'lesson_teacher_unavailable'});
  await save({...(await read()).unavailable[0],action:'unblock',confirmed:true});
  await save();
  await assert.rejects(save({action:'block'}),{code:'lesson_teacher_conflict'});
  await assert.rejects(save({action:'block',weekday:2,date:null}),{code:'lesson_teacher_conflict'});
  assert.equal((await read()).unavailable.length,0);
});
test('全脱产面授上限 360 分钟，不能用 630 分钟总预算继续加面授',async t=>{
  const {save,read,amend}=fixture(t);
  await save(); await save({...chinese,...adjacent});
  await save({lessonId:'L4',teacherId:'tB',startTime:'13:30',endTime:'15:30'});
  await assert.rejects(save({lessonId:'L5',startTime:'15:30',endTime:'17:30'}),{code:'lesson_contact_limit'});
  assert.throws(()=>amend([{subjectKey:'cn',startTime:'18:30',endTime:'19:30'}]),{code:'lesson_contact_limit'});
  assert.equal((await read()).reservations.length,3);
});
test('取消、重排、计划换版、变更分配、停用和永久删除不会遗留占用',async t=>{
  const {sql,save,read}=fixture(t);
  for (const [change,restore] of [
    ["UPDATE user_lesson_plans SET status='cancelled' WHERE lesson_id='L1'","UPDATE user_lesson_plans SET status='pending' WHERE lesson_id='L1'"],
    ["UPDATE user_lesson_plans SET lesson_date='2026-12-09' WHERE lesson_id='L1'","UPDATE user_lesson_plans SET lesson_date='2026-12-08' WHERE lesson_id='L1'"],
    ["UPDATE user_subject_plans SET plan_id='next' WHERE plan_id='p1'","UPDATE user_subject_plans SET plan_id='p1' WHERE plan_id='next'"],
    ["UPDATE teacher_student_assignments SET status='completed' WHERE id='1'","UPDATE teacher_student_assignments SET status='active' WHERE id='1'"],
    ["UPDATE teacher_student_assignments SET teacher_id='tB' WHERE id='1'","UPDATE teacher_student_assignments SET teacher_id='tA' WHERE id='1'"],
    ["UPDATE users SET status='disabled' WHERE id='tA'","UPDATE users SET status='active' WHERE id='tA'"],
    ["UPDATE users SET teaching_subjects_json='[\"cn\"]' WHERE id='tA'","UPDATE users SET teaching_subjects_json='[]' WHERE id='tA'"]
  ]) {
    await save();
    sql.exec(change);
    assert.equal((await read()).reservations.length,0,change);
    sql.exec(restore);
  }
  await save(); await save({...other,...adjacent});
  sql.exec("DELETE FROM student_profiles WHERE student_id='s1'");
  assert.equal((await read()).reservations.length,0);
  assert.equal((await read('s2')).reservations.length,1);
  assert.deepEqual(sql.prepare('PRAGMA foreign_key_check').all(),[]);
});
test('艺考改课与正式课次共用占用，冲突整笔回滚，生成计划和演示不自动抢占',async t=>{
  const {sql,read,save,amend}=fixture(t);
  const math = {subjectKey:'math',startTime:'08:30',endTime:'10:30'};
  const cn = {subjectKey:'cn',startTime:'13:30',endTime:'15:30'};
  amend([{subjectKey:'math',time:'08:30 - 10:30'}]);
  amend([math],'demo');
  assert.equal((await read()).reservations.length,0);
  await save(other);
  amend([cn]);
  const initial=(await read()).reservations;
  assert.equal(initial[0].teacherId,'tB');
  assert.equal(initial[0].source,'art');
  assert.throws(()=>amend([cn,math]),{code:'lesson_teacher_conflict'});
  assert.deepEqual((await read()).reservations,initial);
  assert.deepEqual(JSON.parse(sql.prepare("SELECT offline_lessons_json FROM art_daily_tasks WHERE task_id='day'").get().offline_lessons_json),[cn]);
  assert.throws(()=>amend([{...math,teacherId:'tB'}]),{code:'lesson_assignment_missing'});
  amend([]);
  assert.equal((await read()).reservations.length,0);
  sql.exec("INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at) VALUES('4','tB','account_one','math','active','admin','2026-12-01')");
  assert.throws(()=>amend([math]),{code:'lesson_assignment_missing'});
  amend([{...math,teacherId:'tB'}]);
  assert.equal((await read()).reservations[0].teacherId,'tB');
  sql.exec("DELETE FROM art_daily_tasks WHERE task_id='day'");
  assert.equal((await read()).reservations.length,0);
});

test('已预约课次只给该教师，教务同步姓名，课表、通知和讲义署名随调课更新',async t=>{
  const {sql,db,save}=fixture(t);
  const {loadTeacherRoster,listUnviewedTeacherLessons,buildTeacherLesson,teacherLessonWord,markTeacherLessonViewed,confirmTeacherLesson} = await import('../teacher-portal.mjs');
  const {loadAdminWorkbench} = await import('../admin-workbench.mjs');
  const {FULL_MANUAL_CATALOG}=await import('../manual-catalog.mjs');
  d1(sql,['migrations/20261220_teacher_lesson_notice_reads.sql']);
  sql.exec("CREATE TABLE IF NOT EXISTS art_node_light_table (profile_id TEXT,current_light TEXT,red_since_at TEXT)");
  const teacher = suffix => ({sessionAccount:true, role:'teacher',accountId:'acct_'+suffix.repeat(32),displayName:'当前登录教师'});
  const one = teacher('a'), two = teacher('b');
  for (const [n,u] of [one,two].entries()) {
    sql.prepare("INSERT INTO users(student_id,id,display_name,role) VALUES (?,?,?,'teacher')").run('real'+n,u.accountId,'任课'+n);
    sql.prepare("INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at) VALUES(?,?,'account_one','math','active','admin','2026-12-01')").run('a'+n,u.accountId);
  }
  sql.exec("UPDATE users SET user_scene='senior_full' WHERE student_id='s1'");
  sql.prepare('UPDATE user_subject_plans SET plan_json=? WHERE plan_id=?').run(JSON.stringify({startDate:'2026-12-01',studyMode:'full_time',delivery:{course:{subjectKey:'math'}}}),'p1');
  const node=FULL_MANUAL_CATALOG.senior.math.flatNodes[0];
  sql.prepare('UPDATE user_lesson_plans SET lesson_json=? WHERE lesson_id=?').run(JSON.stringify({nodeIds:[node.nodeId],topics:[{nodeId:node.nodeId,nodeTitle:node.title}]}),'L1');
  const initial=(await save({teacherId:one.accountId})).reservations[0];
  const byId = row => row.lessonId==='L1';
  const lessons=(await loadTeacherRoster(db,one)).lessons;
  const row=lessons.find(byId);
  assert.deepEqual([row.teacherName,row.startTime,row.endTime,row.signature],['任课0','08:30','10:30','讲义署名']);
  const adminRow=(await loadAdminWorkbench(db,Date.parse(date+'T03:00Z'))).lessons.find(byId);
  assert.deepEqual([adminRow.teacherId,adminRow.startTime,adminRow.signature],[one.accountId,'08:30','讲义署名']);
  assert.equal((await loadTeacherRoster(db,two)).lessons.some(byId),false);
  assert.equal((await listUnviewedTeacherLessons(db,two)).some(byId),false);
  await assert.rejects(buildTeacherLesson(db,two,'s1','L1'),{status:403});
  await assert.rejects(confirmTeacherLesson(db,two,'s1','L1'),{status:403});
  const preview=await buildTeacherLesson(db,one,'s1','L1');
  assert.equal(preview.lesson.startTime,'08:30');
  assert.equal(preview.handout.teacherName,'讲义署名');
  const doc=await teacherLessonWord(db,one,'s1','L1');
  assert.equal(Buffer.from(doc.bytes).subarray(0,2).toString(),'PK');
  await markTeacherLessonViewed(db,one,preview.row);
  assert.equal((await listUnviewedTeacherLessons(db,one)).some(byId),false);
  const revised=(await save({...initial,...adjacent,confirmed:true})).reservations[0];
  await markTeacherLessonViewed(db,one,preview.row);
  assert.equal((await listUnviewedTeacherLessons(db,one)).some(byId),true);
  await save({...revised,confirmed:true,teacherId:two.accountId,signature:''});
  await assert.rejects(teacherLessonWord(db,one,'s1','L1'),{status:403});
  assert.equal((await buildTeacherLesson(db,two,'s1','L1')).handout.teacherName,'任课1');
});

test('禁排与停用在同一数据库判定，停用后释放本人占用，恢复账号不会恢复已清理的课次',async t=>{
  const {sql,save,read}=fixture(t);
  const [block]=(await save({action:'block',date:null,weekday:2})).unavailable;
  await assert.rejects(save(),{code:'lesson_teacher_unavailable'});
  const [previous]=(await save(adjacent)).reservations;
  sql.exec("UPDATE users SET status='disabled' WHERE id='tA'");
  assert.equal((await read()).assignments.some(row=>row.teacherId==='tA'),false);
  assert.equal((await read()).reservations.length,0);
  await assert.rejects(save({...previous,confirmed:true,signature:'已失效'}),{code:'lesson_version_required'});
  await assert.rejects(save(adjacent),{code:'lesson_assignment_missing'});
  sql.exec("UPDATE users SET status='active' WHERE id='tA'");
  assert.equal((await read()).reservations.length,0);
  assert.deepEqual((await read()).unavailable,[block]);
  await assert.rejects(save(other),{code:'lesson_teacher_unavailable'});
  await save({...block,action:'unblock',confirmed:true});
  await save(other);
  sql.exec("UPDATE users SET status='disabled' WHERE id='account_two'");
  assert.equal((await read('s2')).reservations.length,0);
  assert.equal((await save()).reservations.length,1);
  assert.deepEqual(sql.prepare('PRAGMA foreign_key_check').all(),[]);
});

test('正式管理员通过主 Worker 保存与删除时段，跨源和停用会话不能变更课表',async t=>{
  const {sql,db,read}=fixture(t);
  const {default:worker}=await import('../paper-worker.mjs');
  const {registerAccount}=await import('../unified-account-store.mjs');
  // Match the Worker D1 promise contract while retaining SQLite transactions.
  function asAsync(statement) {
    return {...statement, bind:(...args)=>asAsync(statement.bind(...args)), run:async()=>statement.run()};
  }
  const env={DB:{
    prepare:sqlText=>asAsync(db.prepare(sqlText)),
    async batch(statements){
      sql.exec('BEGIN');
      try {
        const result=[];
        for (const statement of statements) result.push(await statement.run());
        sql.exec('COMMIT');
        return result;
      } catch (error) {
        sql.exec('ROLLBACK');
        throw error;
      }
    }
  },RBAC_STRICT_ACCOUNTS:'true'};
  const account=await registerAccount(db,{role:'student',username:'reserveadmin',displayName:'教务验收',gradeBand:'senior',password:crypto.randomUUID()});
  sql.prepare("UPDATE users SET role='admin' WHERE id=?").run(account.identity.accountId);
  const call=(data,origin='https://mrxu.uk')=>worker.fetch(new Request('https://mrxu.uk/api/v1/combat/admin/lesson-reservations',{
    method:'POST',headers:{Origin:origin,'Content-Type':'application/json',Cookie:'mrxu_session='+account.token},body:JSON.stringify(data)
  }),env);
  const payload={action:'save',studentId:'s1',lessonId:'L1',teacherId:'tA',date,startTime:'08:30',endTime:'10:30'};
  assert.equal((await call(payload,'https://foreign.invalid')).status,403);
  const created=await call(payload);
  assert.equal(created.status,200,await created.clone().text());
  const [slot]=(await created.json()).reservations;
  assert.equal(slot.startTime,'08:30');
  const api='https://mrxu.uk/api/v1/combat/admin/';
  const headers={Cookie:'mrxu_session='+account.token,Origin:'https://mrxu.uk','Content-Type':'application/json'};
  const occupancy=()=>worker.fetch(new Request(api+'lesson-occupancy',{method:'POST',headers,
    body:JSON.stringify({slots:[{teacherId:'tA',date,start:510,end:630}]})}),env);
  const status=()=>worker.fetch(new Request(api+'lesson-assignment-status',{headers}),env);
  assert.deepEqual(await (await status()).json(),{ok:true,available:true});
  assert.deepEqual(await (await occupancy()).json(),{ok:true,conflict:{index:0,role:'teacher'}});
  assert.equal((await call({...payload,...other})).status,409);
  assert.equal((await call({...slot,action:'remove'})).status,400);
  assert.equal((await call({...slot,action:'remove',confirmed:true})).status,200);
  sql.prepare("UPDATE users SET status='disabled' WHERE id=?").run(account.identity.accountId);
  assert.ok([401,403].includes((await call(payload)).status));
  assert.ok([401,403].includes((await status()).status));
  assert.ok([401,403].includes((await occupancy()).status));
  assert.equal((await read()).reservations.length,0);
});

test('主站候选与落库执行同一可用窗、单日例外和特批条件，特批保留操作人',async t=>{
  const {save,read,db}=fixture(t);
  const windows={'5':[{start:'20:30',end:'22:30'}]};
  const result=await save({action:'availability',role:'student',windows});
  const preview=await save({action:'preview',ranges:[{startTime:'08:30',endTime:'10:30'}]});
  assert.equal(preview.conflicts[0].code,'student_outside_window');
  await assert.rejects(save(),{code:'lesson_student_outside_window'});
  await assert.rejects(save({override:true,confirmed:true,reason:' '}),{code:'lesson_student_outside_window'});
  const exception=(await save({override:true,confirmed:true,reason:'家长与老师均确认补课'})).reservations[0];
  assert.equal(exception.risk,true);
  assert.equal(exception.approval.approvedBy,'admin');
  assert.ok((await read()).reservations[0].risk);
  await save({...exception,action:'remove',confirmed:true});
  const ready=await save({action:'availability',role:'student',version:result.windows[0].version,confirmed:true,
    windows:{...windows,[date]:[{start:'08:30',end:'10:30'}]}});
  assert.equal(ready.windows.length,1);
  assert.equal((await save()).reservations.length,1);
  assert.equal((await readSchoolBusy(db,actor,{slots:[{studentId:'s1',date,start:810,end:930}]})).conflict.code,'student_outside_window');
});

test('正式课次计划 2 待约 1 已约 1 完成 0，未来与冲突拦截，消课幂等并可授权冲正',async t=>{
  const {sql,db,save}=fixture(t);
  const {lessonRegister,completionCheck,requireCompletion,reverseCompletion,usageStatement}=await import('../src/lesson-fulfilment.mjs');
  sql.exec("UPDATE user_lesson_plans SET status='cancelled' WHERE lesson_id IN ('L3','L4')");
  const read=()=>sql.prepare("SELECT * FROM user_lesson_plans WHERE lesson_id='L1'").get();
  assert.equal((await completionCheck(db,read())).eligible,false);
  const booking=(await save()).reservations[0];
  assert.deepEqual((await lessonRegister(db,'s1')).summary,{planned:2,awaiting:1,reserved:1,completed:0});
  const stamp=date+'T03:00:00.000Z';
  const args={now:stamp,confirmed:true,expectedVersion:booking.version};
  await assert.rejects(requireCompletion(db,read(),{...args,now:date+'T02:29:59.999Z'}),{code:'lesson_completion_blocked'});
  await assert.rejects(requireCompletion(db,read(),{...args,reader:{check:async()=>({ok:true,conflict:{role:'student',index:0}})}}),{code:'lesson_completion_blocked'});
  const info=await requireCompletion(db,read(),args);
  assert.equal(info.after,1);
  const {confirmTeacherLesson}=await import('../teacher-portal.mjs');
  await assert.rejects(confirmTeacherLesson(db,{role:'student'},'s1','L1'),{status:403});
  sql.prepare("UPDATE user_lesson_plans SET status='done',completed_at=? WHERE lesson_id='L1'").run(stamp);
  await usageStatement(db,info,actor.accountId,stamp).run();
  await usageStatement(db,info,actor.accountId,stamp).run();
  assert.equal(sql.prepare("SELECT sum(delta_minutes) n FROM lesson_usage_events").get().n,120);
  const input={studentId:'s1',lessonId:'L1',confirmed:true,completedAt:stamp,reason:'核对签到单后撤回误记'};
  await assert.rejects(reverseCompletion(db,{...actor,role:'teacher'},input),{status:403});
  assert.equal((await reverseCompletion(db,actor,input)).deltaMinutes,-120);
  await assert.rejects(reverseCompletion(db,actor,input),{status:409});
  assert.equal(read().status,'pending');
  assert.equal(sql.prepare("SELECT sum(delta_minutes) n FROM lesson_usage_events").get().n,0);
});

test('候选取最新占用和禁排，改约只排除同一学员的原版本，双方分别超窗时全天禁排优先',async t=>{
  const {save}=fixture(t);
  const ranges=[{startTime:'08:30',endTime:'10:30'},{startTime:'10:30',endTime:'12:30'},{startTime:'13:30',endTime:'15:30'}];
  const old=(await save()).reservations[0];
  await save({action:'block',...ranges[2]});
  const preview=data=>save({action:'preview',ranges,...data});
  assert.deepEqual((await preview()).conflicts.map(c=>c.index),[0,0,2]);
  assert.deepEqual((await preview(old)).conflicts.map(c=>c.index),[2]);
  await assert.rejects(preview({...old,version:'obsolete'}),{code:'lesson_version_required'});
  await assert.rejects(preview({...old,studentId:'s2'}),{code:'lesson_version_required'});
  await save({...old,action:'remove',confirmed:true});
  await save({action:'availability',role:'teacher',windows:{'5':[{start:'18:30',end:'20:30'}]}});
  await save({action:'availability',role:'student',windows:{[date]:[]}});
  assert.equal((await preview()).conflicts.find(c=>c.index===0)?.hard,true);
  await assert.rejects(save({override:true,confirmed:true,reason:'申请周中临时补课'}),{code:'lesson_student_outside_window'});
});

test('跨站核对期间可用窗变化会回滚新建或替换，保留原有预约',async t=>{
  const {db,sql,save}=fixture(t);
  const old=(await save()).reservations[0];
  const reader={
    check:async()=>({ok:true,conflict:null}),
    async hold(){
      await save({action:'availability',role:'student',windows:{[date]:[{start:'08:30',end:'10:30'}]}});
      return {ok:true,until:Date.now()+30000};
    },
    async unlock(){}
  };
  await assert.rejects(writeLessonReservation(db,actor,{...old,action:'save',confirmed:true,
    startTime:'10:30',endTime:'12:30'},reader),{code:'lesson_version_required'});
  const kept=sql.prepare("SELECT version,start_minute FROM lesson_reservations WHERE lesson_id='L1'").get();
  assert.equal(kept.start_minute,510);assert.equal(kept.version,old.version);
});
