import {fixture} from './helpers/cockpit-five.mjs';
import worker from '../paper-worker.mjs';
import {readFileSync as read} from 'node:fs';
import {defaultTodayShanghaiIso,addDaysIso} from '../art-sprint-engine.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

export const image=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW7sAAAAASUVORK5CYII=','base64');
export function demo(t){
 const {env,sql,localRequest}=fixture(t);
 for(const name of ['20270121_cockpit_roi','20270122_math_ledger','20270123_math_mark','20270123_math_mark'])
  sql.exec(read('migrations/'+name+'.sql','utf8'));
 for(let i=0;i<6;i++)sql.prepare(`insert into knowledge_base(kb_id,title,node_id,plain_definition,formula_or_template,subject_key,category,textbook_ref,trap_comparison,source_url)
 values(?,?,?,?,?,'math','math','book','[]','https://example.org')`).run('k'+i,['交集','并集','补集','函数','复数','向量'][i],'senior_math_c1_i'+(i+1),'定义'+i,'公式'+i);
 const objects=new Map();
 const questions=Array.from({length:10},(_,i)=>({label:String(i+1),question_kind:'target',knowledge_tags:[0,1],slot:'1',score:i<8?1:0,max:1}));
 Object.assign(env,{PAPER_AI_ENABLED:'true',AI_ROUTING_MODE:'cloudflare_only',QBANK_PROOF_SECRET:'test-only-fixture',
  AI:{async run(model,input){
   assert.match(JSON.stringify(input.messages),/data:image\/png/);
   return {response:JSON.stringify({complete:true,questions}),usage:{prompt_tokens:1500,completion_tokens:600}};
  }},PAPER_RATE_LIMITER:{limit:async()=>({success:true})},DOWNLOADS_BUCKET:{
   put:async(k,b)=>objects.set(k,b),get:async k=>({arrayBuffer:()=>objects.get(k).buffer}),delete:async keys=>keys.forEach(k=>objects.delete(k))}});
 function request(who,path,body){
  const req=localRequest(who,path,body?{method:'POST',body}:{});
  if(body instanceof FormData){
   req.headers.delete('content-type');
   return worker.fetch(new Request(req.url,{method:'POST',headers:req.headers,body}),env);
  }
  return worker.fetch(req,env);
 }
 return {env,sql,request,questions,objects,localRequest};
}
if(!process.env.ML_PREVIEW)test('photo to review, RBAC, audit, tag and queue projections',async t=>{
 const {sql,request,questions,objects,env}=demo(t);
 const root='/api/v1/math-mark',path=root+'?sid=s1',today=defaultTodayShanghaiIso();
 const call=async(who,url,body,status=200)=>{
  const r=await request(who,url,body),o=await r.json();
  assert.equal(r.status,status,who+' '+url+' '+JSON.stringify(o).slice(0,80));return o;
 };
 const state=()=>call('u1','/api/v1/math-ledger'),teacher=()=>call('t1',path);
 const upload=async()=>{
  const f=new FormData();f.set('image',new Blob([image],{type:'image/png'}),'answer.png');f.set('receipt',crypto.randomUUID());f.set('minutes','12');
  return call('u1',root,f);
 };
 assert.equal((await state()).stats.pending,0);
 assert.deepEqual((await call('u1',root+'?archive=1')).pages,[]);
 await call('u1',root,{action:'archive',archive:'missing_abcdef',receipt:'archive_missing_abcdef',minutes:0},403);
 await call('u1',path,undefined,403);await call('t2',path,undefined,403);
 await call('u1',root,{action:'review',receipt:crypto.randomUUID()},403);
 const result=await upload();
 assert.equal(result.phase,'initial');
 assert.equal(result.questions.length,10);
 const a=await state();
 assert.equal(a.stats.target.correct,8);assert.equal(a.items[0].light,'yellow');
 assert.equal(a.daily[today],12);
 const stable=s=>s.items.filter(t=>!t.locked&&['yellow','green'].includes(t.light)).reduce((a,x)=>a+x.points,0);
 assert.equal(stable(a),5);
 const b=(await teacher()).batches[0],photo=path+'&image='+b.receipt;
 assert.deepEqual(Buffer.from(await (await request('t1',photo)).arrayBuffer()),image);
 assert.notDeepEqual(Buffer.from([...objects.values()][0]),image);
 await call('t2',photo,undefined,403);
 const edit={action:'review',receipt:b.receipt,revision:b.revision,questions:b.questions};
 const save=async()=>{await call('t1',path,edit);edit.revision++};
 edit.questions[7].score=0;
 await save();await call('t1',path,{...edit,revision:1},409);
 const red=await state();
 assert.equal(red.items[0].light,'red');assert.equal(stable(red),0);assert.equal(red.stats.target.correct,7);
 assert.equal(red.stats.queue[0].day,addDaysIso(today,1));assert.equal(red.stats.pending,0);
 assert.equal((await teacher()).batches[0].initial[7].score,1);
 edit.questions[7].score=1;await save();assert.equal((await state()).items[0].light,'yellow');
 edit.questions[8].score=1;await save();assert.equal((await state()).items[0].light,'green');assert.equal((await state()).stats.queue.length,0);
 edit.questions[9].stuck=['k0'];edit.push=true;await save();
 assert.equal((await state()).tasks.find(t=>t.point==='k0').source,0);
 const drill=await call('u1',root+'?point=k0');assert.equal(drill.questions.length,10);
 await call('u1',root,{receipt:crypto.randomUUID(),point:'k0',version:drill.version,minutes:3,action:'drill',answers:Array(10).fill('X'),ids:drill.questions.map(q=>q.id)});
 assert.equal((await call('u1',root+'?point=k0')).questions.length,5);
 edit.push=false;
 Object.assign(edit.questions[9],{question_kind:'single',knowledge_tags:['k1'],stuck:[]});
 await save();
 assert.equal((await state()).stats.singles.find(k=>k.id==='k1').count,1);
 edit.questions[9].knowledge_tags=['k2'];await save();
 const points=(await state()).stats.singles;assert.equal(points.find(k=>k.id==='k1')?.count??0,0);assert.equal(points.find(k=>k.id==='k2').count,1);
 edit.questions[9].knowledge_tags=['fake'];await call('t1',path,edit,422);
 assert.equal(sql.prepare("SELECT count(*) n FROM ml_mark WHERE phase='pending'").get().n,1);
 env.PAPER_AI_ENABLED='false';assert.equal((await upload()).phase,'pending');
 const manual=(await teacher()).batches[0];assert.equal(manual.phase,'pending');
 await call('t1',path,{action:'review',receipt:manual.receipt,revision:0,questions:[{question_kind:'target',slot:'2',knowledge_tags:['k0','k1'],score:7999,max:10000}]});
 assert.equal((await state()).items[1].light,'red');
});
