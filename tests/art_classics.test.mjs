import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {handleClassics,CLASSICS_PREFIX} from '../src/art-classics.mjs';
import {planSubject} from '../src/art-priority-queue.mjs';
import {compile,schema} from '../scripts/classics/compile.mjs';
import cards from '../scripts/classics/data/batch01.mjs';
const day='2026-12-15';
const material=compile('batch01',cards);
function setup(){
 const sql=new DatabaseSync(':memory:');
 sql.exec("CREATE TABLE art_100d_progress (note);INSERT INTO art_100d_progress VALUES ('prior score');"+
 "CREATE TABLE art_100d_enrollments(student_id,start_date);INSERT INTO art_100d_enrollments VALUES ('one','2026-12-15');"+
 "CREATE TABLE art_120d_enrollments(student_id,start_date);CREATE TABLE user_lesson_plans(user_id,lesson_id,subject,status,lesson_date);"+
 "CREATE TABLE teacher_lesson_closures(student_id,lesson_id,subject_key,outcomes_json);");
 for (const script of ['20261216_art_teacher_materials','20261216_subject_levels'])sql.exec(readFileSync(new URL('../migrations/'+script+'.sql',import.meta.url),'utf8'));
 for(let i=0;i<2;i++)sql.exec(schema+'\n'+material.statements.join('\n'));
 const prepare=(q,a=[])=>({bind:(...b)=>prepare(q,b),first:async()=>sql.prepare(q).get(...a)||null,
 all:async()=>({results:sql.prepare(q).all(...a)}),run:async()=>({meta:sql.prepare(q).run(...a)})});
 const db={prepare,batch:async s=>{sql.exec('BEGIN');try{for(const t of s)await t.run();sql.exec('COMMIT')}catch(e){sql.exec('ROLLBACK');throw e}}};
 async function api(path,body=null,date=day,options={}){
 const url=new URL('https://art.mrxu.uk'+CLASSICS_PREFIX+path);
 const services={resolveAccessIdentity:async()=>({role:'student',studentId:'one',gradeBand:'art',membershipAccess:{unrestricted:true,subscriptions:[]},...options}),
 reply:(data,status,headers)=>({data,status,headers}),readJsonBody:async r=>r.json(),sameOrigin:()=>true};
 return handleClassics(new Request(url,{method:body?'POST':'GET',body:body&&JSON.stringify(body)}),{DB:db},url,services,date);
 }
 function enable(){sql.exec("UPDATE art_classic_releases SET enabled=1; INSERT INTO art_classic_settings VALUES ('one',1,'t',2,12,0,'today');"+
 "INSERT INTO art_taught_points VALUES ('t','one','cn','2026-12-15','','senior_cn_c13_i1','s01','today');");}
 return {sql,api,enable};
}
test('additive, conflict-failing release with old scores and no default activation',async()=>{
 const {sql,api}=setup();
 assert.equal(sql.prepare('SELECT count(*) n FROM art_classic_units').get().n,2);
 assert.equal(sql.prepare('SELECT note FROM art_100d_progress').get().note,'prior score');
 const edit=structuredClone(cards);edit[0].title='异文';
 assert.throws(()=>sql.exec(compile('batch01',edit).statements[0]),/CHECK/);
 assert.equal(sql.prepare('SELECT title FROM art_classic_units WHERE unit_id=?').get('s01-1').title,cards[0].title);
 assert.deepEqual((await api('today')).data.catalog,[]);
 assert.equal((await api('start',{})).status,409);
 assert.equal((await api('today',null,day,{courseSandbox:true})).status,403);
 sql.close();
});
test('exact order, immutable on reopen, blind payload, strict characters, day-2 review, replay and owner isolation',async()=>{
 const {sql,api,enable}=setup();enable();
 sql.exec("INSERT INTO art_subject_levels VALUES ('one','cn',1,'advanced',NULL,0,0,'2026-12-15','today','t','','teacher','[]')");
 const today=(await api('today')).data;
 assert.deepEqual(today.next.map(t=>t.id),['s01-1','w02-1']);
 assert.equal(sql.prepare('select count(*) n from art_classic_assignments').get().n,0);
 const req={version:1,date:day,units:today.next.map(t=>t.id)};
 assert.equal((await api('start',{...req,units:req.units.slice().reverse()})).status,409);
 const plan=(await api('start',req)).data;
 assert.equal(plan.assignments.length,2);
 assert.deepEqual((await api('start',req)).data.assignments,plan.assignments);
 const assignmentId=plan.assignments[0].assignment_id;
 assert.equal((await api('study?assignmentId='+assignmentId,null,day,{studentId:'two'})).status,404);
 const quiz=(await api('quiz?assignmentId='+assignmentId)).data;
 assert.equal(quiz.advanced.length,2);
 assert.doesNotMatch(JSON.stringify(quiz),/惊涛拍岸|answers|gist|evidence/);
 const body={assignmentId,answers:['惊滔拍岸','卷起千堆雪。','0']};
 const result=await api('submit',body);assert.equal(result.data.correct,2);assert.equal(result.data.total,3);
 assert.equal((await api('submit',body)).status,200);
 assert.equal((await api('submit',{...body,answers:['惊涛拍岸','卷起千堆雪','0']})).status,409);
 const next=(await api('today',null,'2026-12-16')).data;
 assert.equal(next.backlog.length,1);assert.equal(next.next[0].kind,'retest');
 assert.equal(next.next[0].id,'s01-1');assert.equal((await api('today',null,'2026-12-21')).data.next.length,0);
 assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');sql.close();
});
test('subject, capacity, protected carry, locked unit and earliest review day are respected',()=>{
 const items=['a','b','c','d','e','f'].map((id,i)=>({id,order:i,subject:i===3?'en':'cn',minutes:5,nodes:['n'+i],
   kind:'initial',wait:i===2?2:0,frozen:i===4,available:i===5?'2026-12-17':day}));
 const taught=[{subject_key:'cn',lesson_date:day,point_id:'n1'},{subject_key:'cn',lesson_date:'2026-12-20',point_id:'n0'}];
 const {selected,deferred}=planSubject({items:[...items,items[1]],taught,subject:'cn',today:day,limit:2,minutes:10});
 assert.deepEqual(selected.map(t=>t.id),['b','c']);assert.deepEqual(deferred.map(t=>t.id),['a']);
});
