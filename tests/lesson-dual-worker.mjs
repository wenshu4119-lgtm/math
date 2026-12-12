// Run separately with the two projects as siblings: node tests/lesson-dual-worker.mjs
// Both production request handlers run locally. Only the transport, D1 and DO
// storage are substituted. Do not allow an accidental outgoing request.
import test from 'node:test';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { fixture, date } from './helpers/lesson-fixture.mjs';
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
  return {sync,book,state,sql,setBarrier:value=>{barrier=value;}};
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
