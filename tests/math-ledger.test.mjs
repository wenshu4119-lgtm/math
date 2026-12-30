// In-memory only. Never use an existing user or persistent binding.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync as read} from 'node:fs';
import {fixture} from './helpers/cockpit-five.mjs';
import worker from '../paper-worker.mjs';
import {defaultTodayShanghaiIso,addDaysIso} from '../art-sprint-engine.mjs';

test('math only: isolation, baseline, rollover, cumulative thresholds, receipt and time', async t=>{
 const {sql,env,localRequest}=fixture(t);
 const today=defaultTodayShanghaiIso();
 const check=(v,name)=>assert.ok(v,name);
 sql.exec(read('migrations/20270121_cockpit_roi.sql','utf8'));
 for(let i=0;i<2;i++)sql.exec(read('migrations/20270122_math_ledger.sql','utf8'));
 sql.exec(read('migrations/20270123_math_mark.sql','utf8'));
 if(!sql.prepare("PRAGMA table_info(question_bank)").all().some(x=>x.name==='tags'))sql.exec("ALTER TABLE question_bank ADD COLUMN tags TEXT DEFAULT '[]'");
 sql.exec(`CREATE TABLE IF NOT EXISTS knowledge_base(title,plain_definition,formula_or_template,node_id,subject_key,kb_id);
  CREATE TABLE senior_math_handout_documents(id,run_id,title,ordinal);
  CREATE TABLE senior_math_handout_runs(id,status);
  CREATE TABLE senior_math_handout_questions(id,ordinal,document_id,run_id,type,stem_json,answer_json,options_json);
  INSERT INTO senior_math_handout_documents VALUES('book','run','fixture',3);
  INSERT INTO senior_math_handout_runs VALUES('run','published');
  INSERT INTO senior_math_handout_questions VALUES('sample',1,'book','run','single_choice','[]','"A"','[1,2,3,4]');`);
 sql.prepare("insert into knowledge_base(title,plain_definition,formula_or_template,node_id,subject_key,kb_id,category,textbook_ref,trap_comparison,source_url) values ('fixture','fixture','fixture','senior_math_c1_i1','math','fixture','math','book','[]','https://example.org')").run();
 for(let i=1;i<=25;i++)sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,answer,grading_mode,images)
 VALUES(?,'math',1,?,'专题一集合与常用逻辑用语 · 考点1集','fixture','A','choice','["sample"]')`).run('ml-test-'+i,9000+i);
 env.SENIOR_MATH_HANDOUT_DB=env.DB;
 async function run(who,admin,body,expected=200,slot=''){
  const path='/api/v1/'+(admin?'math-stage?sid=s1':'math-ledger'+(slot?'?slot='+slot:''));
  const account={u:'u1',a:'acct_'+'0'.repeat(32),other:'u2'}[who];
  const req=localRequest(account,path,body?{method:'POST',body:{day:today,nonce:crypto.randomUUID(),...body}}:{});
  const r=await worker.fetch(req,env);
  const j=await r.json();
  assert.equal(r.status,expected,body?.kind||path);
  return j;
 }
 await run('other',false,null,403);
 await run('u',true,null,403);
 await run('a',false,null,403);
 await run('a',true,{kind:'stage',start:addDaysIso(today,-2),end:addDaysIso(today,11),baseline:70,quantity:10,revision:0});
 await run('a',true,{kind:'push',title:'math',span:2,slot:'1',minutes:20,revision:1});
 sql.prepare('UPDATE ml_assignment SET day=?').run(addDaysIso(today,-2));
 const state=()=>run('u',false);
 let s=await state();
 check(s.items.length===25&&s.items.reduce((n,x)=>n+x.points,0)===150,'25=150');
 check(s.tasks.some(t=>t.span===2&&t.late===2),'late-2');
 const edit=(b,status)=>run('u',false,{seq:s.seq,revision:1,...b},status);
 await edit({kind:'goal',value:65},422);
 for(const [k,total,color] of [[7,10,'red'],[5,15,'yellow'],[9,10,'green']]){
  const p=await run('u',false,null,200,'1');
  const receipt=await edit({kind:'attempt',minutes:6,basicId:p.basic.id,basic:'A',slot:'1',ids:p.questions.map(q=>q.id),answers:p.questions.map((_,i)=>i<k?'A':'X')});
  s=await state();check(receipt.feedback.n===total&&s.items[0].light===color,color+total);
  check(!!s.items[0].errors===(color==='red'),'clear-'+color)
 }
 const key=s.tasks.find(t=>t.source===3).key;
 await edit({kind:'check',key,slot:''});s=await state();
 check(s.items[0].light==='green'&&!s.tasks.some(t=>t.key===key),'check-light');
 await edit({kind:'time',minutes:4});s=await state();
 check(s.daily[today]===22,'daily-22');

 assert.equal(s.items.filter(x=>!x.locked).reduce((n,x)=>n+x.points,0),133);
 await run('u',false,null,422,'19(1)');
 const same={kind:'time',minutes:3,nonce:crypto.randomUUID(),seq:s.seq,revision:s.config.revision};
 await run('u',false,same);
 await run('u',false,same,409);
 assert.equal((await state()).daily[today],25);
});
