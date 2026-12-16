import assert from 'node:assert/strict';
import { fixture } from './helpers/art-materials-fixture.mjs';

import test from 'node:test';
import { isArtMaterialsPath } from '../src/art-teacher-materials.mjs';
import { zipSync, strToU8 } from '../src/vendor/fflate.mjs';



const day='2026-12-08',scope={studentId:'s1',subjectKey:'cn'},pointId='senior_cn_c13_i1';
const teacherPath='/api/teacher/materials',details='/api/teacher/learning-detail',drafts='/api/teacher/assignment-drafts',inbox='/api/art/materials';
const version={...scope,lessonDate:day,pointId,title:'赤壁讲义',body:'朗读上阕',homework:'赏析比喻',action:'save',requestId:'test-request-id-01'};

test('teacher scope and explicit teaching require an authorized learner, subject and completed or absent appointment',async t=>{
  const {sql,call,ok}=fixture(t);
  assert(isArtMaterialsPath(inbox)&&!isArtMaterialsPath(inbox+'/unexpected'));
  assert.equal((await call('parent',teacherPath,scope)).status,403);
  assert.equal((await call('trial',inbox)).status,403);
  assert.equal((await call('teacher',teacherPath,{...scope,subjectKey:'math'})).status,403);
  assert.equal((await call('teacher',teacherPath,{...version,pointId:'other'},true)).status,422);
  assert.equal((await call('teacher',teacherPath,version,true,null,'https://different.invalid')).status,403);
  assert.equal((await ok('teacher',teacherPath,scope)).roster.length,2);
  const mark={...scope,action:'taught',lessonDate:day,pointId,classicKey:'s01'};
  await ok('teacher',teacherPath,mark,true);await ok('teacher',teacherPath,mark,true);
  assert.equal(sql.prepare('SELECT count(*) n FROM art_taught_points').get().n,1);
  sql.exec(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json)
    VALUES('l','s1','plan','group','senior','cn',1,'${day}','{}')`);
  assert.equal((await call('teacher',teacherPath,mark,true)).status,409);
  assert.equal((await call('teacher',teacherPath,{...mark,lessonId:'l'},true)).status,409);
  sql.exec("UPDATE user_lesson_plans SET status='done' WHERE lesson_id='l'");
  await ok('teacher',teacherPath,{...mark,lessonId:'l',classicKey:'w02'},true);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_taught_points').get().n,2);
});

test('class detail, pending drafts, personalized delivery and immutable student submissions',async t=>{
  const {call,ok,sql}=fixture(t);
  const group=await ok('teacher',teacherPath,{...scope,action:'class',name:'晚课',members:['s1','s2']},true);
  const groupScope={...scope,classId:group.classId};
  const data=await ok('teacher',details,{...groupScope,date:day});
  const event=data.events.find(e=>e.kind==='quiz');
  assert.equal(event.answer,'云');
  assert(!JSON.stringify(data).includes('保密的参考答案'));
  assert(data.events.some(e=>e.prompt==='提示题干'&&e.answer==='未留存原答'));
  const ref={...groupScope,date:day,kind:event.kind,ownerId:'s1',sourceId:event.sourceId,pointId:event.pointId,
    questionId:event.questionId,target:'homework',prompt:'绕过校验'};
  const draft=await ok('teacher',drafts,ref,true);
  assert.equal((await ok('teacher',drafts,ref,true)).id,draft.id);
  await ok('teacher',drafts,{...ref,target:'weekly'},true);
  assert.equal((await call('teacher',drafts,{...ref,ownerId:'s2'},true)).status,409);
  const saved=await ok('teacher',teacherPath,{...version,...groupScope},true);
  assert.equal((await ok('teacher',teacherPath,{...version,...groupScope},true)).id,saved.id);
  assert.equal((await call('teacher',teacherPath,{...version,...groupScope,title:'覆盖'},true)).status,409);
  assert.equal((await ok('s1',inbox)).materials.length,0);
  assert.equal((await call('s2',inbox,{id:saved.id,answer:'预交'},true)).status,403);
  const send={...groupScope,id:saved.id,draftIds:[draft.id],action:'publish'};
  await ok('teacher',teacherPath,send,true);await ok('teacher',teacherPath,send,true);
  assert.deepEqual((await ok('s1',inbox)).materials[0].extras,['浪花如什么？']);
  assert.deepEqual((await ok('s2',inbox)).materials[0].extras,[]);
  assert.equal(sql.prepare("SELECT count(*) n FROM art_assignment_drafts WHERE consumed_by=''").get().n,1);
  const answer={id:saved.id,answer:'浪花像雪',studentId:'s2'};
  await ok('s1',inbox,answer,true);await ok('s1',inbox,answer,true);
  assert.equal((await call('s1',inbox,{...answer,answer:'替换'},true)).status,409);
  assert.equal((await ok('s2',inbox)).materials[0].answer,null);
  const date=new Date(Date.now()+28800000).toISOString().slice(0,10);
  assert((await ok('teacher',details,{...scope,date})).events.some(e=>e.answer==='浪花像雪'));
  sql.exec("UPDATE teacher_student_assignments SET status='completed' WHERE id='two'");
  assert.equal((await call('teacher',teacherPath,groupScope)).status,403);
  assert.equal((await ok('teacher',teacherPath,scope)).history.length,0);
});

test('attachment type checks, encrypted object, authorized download, and reference reuse',async t=>{
  const {ok,call,objects,sql,actors}=fixture(t);
  const pdf=new File(['%PDF-1.7\nsample\n%%EOF'],'样例.pdf',{type:'application/pdf'});
  const malformed=new File(['<html>'],'样例.pdf',{type:'application/pdf'});
  assert.equal((await call('teacher',teacherPath,version,true,malformed)).status,415);
  const docx=zipSync({'[Content_Types].xml':strToU8('wordprocessingml.document.main+xml'),'word/document.xml':strToU8('<w:document/>')});
  await ok('teacher',teacherPath,{...version,requestId:'document-id-01'},true,new File([docx],'测试.docx'));
  const saved=await ok('teacher',teacherPath,version,true,pdf);
  assert.equal((await ok('teacher',teacherPath,version,true,pdf)).id,saved.id);
  assert.equal(objects.size,2);
  for(const buffer of objects.values())assert(!new TextDecoder().decode(buffer).includes('sample'));
  assert.equal(sql.prepare('SELECT count(*) n FROM art_taught_points').get().n,0);
  const file={id:saved.id,download:'1'};
  assert.equal((await call('s1',inbox,file)).status,403);
  await ok('teacher',teacherPath,{...scope,id:saved.id,action:'publish'},true);
  assert.deepEqual(await ok('s1',inbox,file),new Uint8Array(await pdf.arrayBuffer()));
  assert.equal((await call('s2',inbox,file)).status,403);
  await ok('teacher',teacherPath,{...version,requestId:'reuse-version',studentId:'s2',parentId:saved.id,keepAttachment:true},true);
  assert.equal(objects.size,2);
  actors.s1.membershipAccess={premium:true,subscriptions:[{scopeType:'single_subject',allowedBand:'art',allowedSubject:'math'}]};
  assert.equal((await call('s1',inbox,file)).status,403);
});



test('the enabled catalog governs taught works, with no write when it is absent, partial or unpublished',async t=>{
  const {sql,ok,call}=fixture(t);
  const list=await ok('teacher',teacherPath,scope);
  assert.deepEqual(list.classics.map(c=>c.id),['s01','w02','s18','x12']);
  const mark={...scope,action:'taught',lessonDate:day,pointId,classicKey:'x12'};
  const submit=(classicKey,pointId=mark.pointId)=>call('teacher',teacherPath,{...mark,classicKey,pointId},true);
  assert.equal((await submit('x12')).status,422);
  assert.equal((await submit('s18','senior_cn_c13_i2')).status,422);
  assert.equal((await submit('s18')).status,200);
  assert.equal((await submit('x12','senior_cn_c13_i2')).status,200);
  assert.equal((await submit('x12','senior_cn_c13_i4')).status,200);
  assert.equal((await submit('x13','senior_cn_c13_i2')).status,422);
  sql.exec("UPDATE art_classic_releases SET enabled=0");
  assert.equal((await submit('s01')).status,422);
  sql.exec("UPDATE art_classic_releases SET enabled=1,unit_count=7");
  assert.equal((await submit('w02')).status,422);
  sql.exec("ALTER TABLE art_classic_releases RENAME TO old_releases");
  assert((await ok('teacher',teacherPath,scope)).classics.every(c=>c.preview));
  assert.equal((await submit('s01')).status,422);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_taught_points').get().n,3);
});

test('an active quiz blocks access to materials, including attachments',async t=>{
  const {sql,call}=fixture(t);
  sql.exec(`INSERT INTO art_quiz_attempts(attempt_id,course,student_id,day_index,subject_key,mode,item_ids_json,progress_version)
    VALUES ('open','100d','s1',1,'cn','initial','["q1"]',0)`);
  assert.equal((await call('s1',inbox)).status,409);
});

