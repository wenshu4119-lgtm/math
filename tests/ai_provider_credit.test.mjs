import test from 'node:test';
import assert from 'node:assert/strict';
import {DatabaseSync} from 'node:sqlite';
import {createAiService} from '../ai-service.mjs';
import {getOrInitPolicyState,getAdminAiStatus,updateAdminAiConfig} from '../ai-budget-store.mjs';

function fixture(t,mode='provider_credit'){
 const sql=new DatabaseSync(':memory:');
 t.after(()=>sql.close());
 const db={batch:stmts=>Promise.all(stmts.map(s=>s.run())),prepare(q){
  const bind=(...args)=>({
   bind,first:async()=>sql.prepare(q).get(...args)??null,all:async()=>({results:sql.prepare(q).all(...args)}),
   run:async()=>({meta:{changes:Number(sql.prepare(q).run(...args).changes)}})
  });
  return bind();
 }};
 let now=Date.parse('2026-12-30T03:00:00Z'),error='',fallback=0;
 const calls=[];
 const env={DB:db,PAPER_AI_ENABLED:'true',OPENAI_API_KEY:'fixture',OPENAI_BUDGET_VERSION:'old',OPENAI_SITE_BUDGET_USD:'136',
 OPENAI_GRANT_EXPIRES_AT:'2026-12-12T00:00:00Z',OPENAI_GRANT_VERIFIED_REMAINING_USD:'136',
 AI:{run:async()=>{fallback++;return {response:'CF'}}}};
 const clock=()=>new Date(now);
 const service=createAiService(env,{nowFn:clock,sleepFn:async()=>{},fetchImpl:async(_,init)=>{
  const body=JSON.parse(init.body);calls.push(body);
  if(error==='stream_quota')return new Response('data: {"type":"error","code":"credit_balance_exhausted"}\n\n');
  if(error)return Response.json({error:{code:error,type:'insufficient_quota',message:'fixture'}},{status:429});
  if(body.stream)return new Response('data: {"type":"response.output_text.delta","delta":"GPT"}\n\ndata: {"type":"response.completed","response":{"usage":{"input_tokens":10,"output_tokens":2}}}\n\n');
  return Response.json({output_text:'GPT',usage:{input_tokens:10,output_tokens:2}});
 }});
 const state=()=>sql.prepare("SELECT * FROM ai_policy_state WHERE id='primary'").get();
 return {sql,db,env,calls,state,clock,cf:()=>fallback,advance:ms=>now+=ms,set:v=>error=v,
  async init(){
   await getOrInitPolicyState(db,env,clock());
   sql.prepare(`UPDATE ai_policy_state SET balance_source=?,site_spent_usd=140,site_reserved_usd=4.333184,
    site_unconfirmed_usd=4.931736 WHERE id='primary'`).run(mode);
  },
  run:(taskType='paper_structure_ocr')=>service.generate({taskType,userText:'test',images:['data:image/png;base64,AAAA']}),
  async stream(){return new Response((await service.generateStream({taskType:'question_solve_complex',userText:'test'})).stream).text()}
 };
}
test('provider credit follows live decisions with stale grant, preserves counters and reports unknown balance',async t=>{
 const f=fixture(t);await f.init();
 for(const type of ['paper_structure_ocr','handwriting_ocr','question_solve_complex'])assert.equal((await f.run(type)).provider,'openai');
 assert.equal(f.cf(),0);assert.equal(f.calls[0].model,'gpt-6-luna');assert.match(JSON.stringify(f.calls[1]),/input_image/);
 const s=f.state();assert.ok(s.site_spent_usd>140);assert.equal(s.site_reserved_usd,4.333184);assert.equal(s.site_unconfirmed_usd,4.931736);
 const status=await getAdminAiStatus(f.db,f.env,f.clock());assert.equal(status.followsProviderCredit,true);assert.equal(status.openAi.estimatedEffectiveRemainingUsd,null);
});
for(const code of ['credit_balance_exhausted','insufficient_quota'])test(code+' falls back immediately, cools down, one request recovers',async t=>{
 const f=fixture(t);await f.init();f.set(code);
 assert.equal((await f.run()).provider,'cloudflare');assert.equal(f.state().openai_status,'quota_exhausted');
 assert.equal(f.state().site_reserved_usd,4.333184);
 f.advance(899999);assert.equal((await f.run()).provider,'cloudflare');assert.equal(f.calls.length,1);
 f.set('');f.advance(1);
 const rr=await Promise.all([f.run(),f.run(),f.run()]);
 assert.equal(rr.filter(r=>r.provider==='openai').length,1);assert.equal(f.calls.length,2);
 assert.equal(f.state().openai_status,'active');assert.equal(f.state().openai_cooldown_until,null);
 assert.equal((await f.run()).provider,'openai');
});
test('stream falls back before content, recovers after timeout',async t=>{
 const f=fixture(t);await f.init();f.set('stream_quota');assert.match(await f.stream(),/"provider":"cloudflare"/);
 assert.equal(f.state().openai_status,'quota_exhausted');f.advance(900001);f.set('');
 assert.match(await f.stream(),/"provider":"openai"/);assert.equal(f.state().openai_status,'active');
});
test('manual funding guard and provider hard limit remain effective',async t=>{
 const m=fixture(t,'admin_manual_override');await m.init();
 assert.equal((await m.run()).provider,'cloudflare');assert.equal(m.calls.length,0);
 const f=fixture(t);await f.init();f.set('project_spend_limit_exceeded');
 assert.equal((await f.run()).provider,'cloudflare');f.advance(1800000);
 assert.equal((await f.run()).provider,'cloudflare');assert.equal(f.calls.length,1);
 assert.equal(f.state().openai_status,'hard_limit_reached');
});
test('administrative disable, Cloudflare only and manual funding decisions are honored',async t=>{
 const f=fixture(t);await f.init();
 const update=b=>updateAdminAiConfig(f.db,f.env,b,f.clock());
 await update({routingMode:'disabled'});await assert.rejects(()=>f.run());assert.equal(f.cf(),0);
 await update({routingMode:'cloudflare_only'});assert.equal((await f.run()).provider,'cloudflare');
 await update({routingMode:'openai_first'});assert.equal((await f.run()).provider,'openai');
 await update({siteAllocatedBudgetUsd:0});assert.equal((await f.run()).provider,'cloudflare');assert.equal(f.calls.length,1);
});
