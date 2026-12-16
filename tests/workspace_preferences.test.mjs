import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {trainingStudent, ORIGIN} from './helpers/training-student.mjs';

const route='/api/auth/preferences';
const migration=readFileSync(new URL('../migrations/20261216_workspace_preferences.sql',import.meta.url),'utf8');

async function fixture(t) {
 const f=await trainingStudent();
 t.after(()=>f.sql.close());
 f.sql.exec(migration);
 f.sql.exec(migration);
 const scope=async cookie=>{
  const who=await f.accepted(f.call('/api/auth/session',cookie));
  assert.equal(who.sessionAccount,true);
  return who.role+'.'+who.accountId;
 };
 const prefs=(cookie,identity,body,more={})=>f.worker.fetch(new Request(ORIGIN+route+(more.query||''),{
   method:more.method||(body?'POST':'GET'),
   headers:{Origin:ORIGIN,Cookie:cookie,'X-Mrxu-Preference-Scope':identity,
    'Content-Type':'application/json',...more.headers},...(body?{body:JSON.stringify(body)}:{})
 }),f.env);
 return {...f,prefs,scope};
}
test('personal settings use the active cookie, protect personal records and never change grades',async t=>{
 const {student,admin,prefs,scope,profile,sql}=await fixture(t);
 const who=await scope(student),other=await scope(admin),before=profile();
 assert.equal((await prefs('',who)).status,401);
 assert.equal((await prefs(student,other)).status,409);
 assert.equal((await prefs(student,who,null,{method:'DELETE'})).status,405);
 assert.equal((await prefs(student,who,null,{query:'?account=other'})).status,400);
 const pref={key:'practiceMinutes',value:'15',revision:0};
 for (const headers of [{Origin:'https://other.invalid'},{'Sec-Fetch-Site':'cross-site'}])
  assert.equal((await prefs(student,who,pref,{headers})).status,403);
 assert.equal((await prefs(student,who,{...pref,studentId:'other'})).status,400);
 assert.equal((await prefs(student,who,{...pref,value:'25'})).status,422);
 assert.equal((await prefs(student,who,{...pref,revision:-1})).status,400);
 assert.equal((await prefs(student,who,{...pref,key:'nodeStats'})).status,403);
 assert.equal((await prefs(admin,other,pref)).status,403);
 assert.equal((await prefs(student,who,{key:'agenda',revision:0,value:'recent'})).status,403);
 const result=await prefs(student,who,pref);
 assert.equal(result.status,200);
 assert.match(result.headers.get('Cache-Control'),/no-store/);
 assert.deepEqual((await result.json()).settings.practiceMinutes,{value:'15',revision:1});
 assert.deepEqual((await (await prefs(admin,other)).json()).settings,{});
 assert.deepEqual(profile(),before);
 assert.equal(sql.prepare('SELECT count(*) n FROM account_workspace_preferences').get().n,1);
});
test('different fields never replace one another, duplicate and stale writes have distinct outcomes',async t=>{
 const {student,prefs,scope,sql}=await fixture(t);
 const who=await scope(student);
 const post=(value,revision=0)=>prefs(student,who,{key:'practiceMinutes',value,revision});
 const two=await Promise.all([post('5'),post('30')]);
 assert.deepEqual(two.map(r=>r.status).sort(),[200,409]);
 const first=(await (await prefs(student,who)).json()).settings.practiceMinutes;
 assert.equal(first.revision,1);
 const twice=await post(first.value);
 assert.equal(twice.status,200);
 assert.equal((await twice.json()).settings.practiceMinutes.revision,1);
 const fold='closed:'+'1'.repeat(64);
 assert.equal((await prefs(student,who,{key:'notices',revision:0,value:fold})).status,200);
 assert.equal((await prefs(student,who,{key:'notices',revision:1,value:'closed:student-name'})).status,422);
 assert.equal((await post('15',1)).status,200);
 const stale=await post(first.value,1);
 assert.equal(stale.status,409);
 const current=await stale.json();
 assert.equal(current.error,'preference_changed');
 assert.deepEqual(current.settings,{practiceMinutes:{value:'15',revision:2},notices:{value:fold,revision:1}});
 assert.equal(sql.prepare('SELECT count(*) n FROM account_workspace_preferences').get().n,2);
});
test('teacher agenda follows the teacher account only and a different login cannot replay an old tab',async t=>{
 const {student,admin,accepted,call,prefs,scope,password}=await fixture(t);
 await accepted(call('/api/admin/accounts',admin,{role:'teacher',username:'prefs-teacher',displayName:'排课测试',password,subjectKeys:['math']}));
 const login=await call('/api/auth/login','',{account:'prefs-teacher',password});
 assert(login.ok);
 const teacher=login.headers.getSetCookie()[0].split(';')[0];
 const who=await scope(teacher);
 const p={key:'agenda',revision:0,value:'recent'};
 assert.equal((await prefs(teacher,who,p)).status,200);
 assert.equal((await prefs(student,who,p)).status,409);
 assert.equal((await prefs(teacher,who,{...p,value:'invalid'})).status,422);
 assert.equal((await prefs(teacher,who,{key:'practiceMinutes',value:'15',revision:0})).status,403);
 const another=await call('/api/auth/login','',{account:'prefs-teacher',password});
 assert(another.ok);
 const next=another.headers.getSetCookie()[0].split(';')[0];
 assert.deepEqual((await(await prefs(next,who)).json()).settings.agenda,{value:'recent',revision:1});
});
