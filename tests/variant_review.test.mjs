import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import test from 'node:test';
import {trainingStudent, NODE, RESULT_PATH} from './helpers/training-student.mjs';
import {teacherVariant,teacherVariantTodos,variantSession} from '../src/variant-review.mjs';
import {readEvidence} from '../src/mastery-evidence.mjs';
import {gradedBlindScores} from '../src/blind-scores.mjs';
import {pendingTeacherReviews,applyTeacherReview} from '../src/teacher-review.mjs';
import {guardLessonAnswers} from '../src/lesson-answer-guard.mjs';

const teacher={accountId:'acct_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',role:'teacher',sessionAccount:true};
const node={stage:'senior',subjectKey:'math',nodeId:NODE};
async function classroom(t) {
  const ctx=await trainingStudent();
  const {sql,env,studentId}=ctx;
  t.after(()=>sql.close());
  for (const file of ['20261213_deeptutor_sessions','20261222_student_blind_practice']) sql.exec(readFileSync(new URL('../migrations/'+file+'.sql',import.meta.url),'utf8'));
  sql.exec(`INSERT INTO users(student_id,id,display_name,role) VALUES ('ts1','acct_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb','模拟数学教师','teacher'),
   ('ts2','acct_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa','模拟其他老师','teacher');`);
  sql.prepare(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
    SELECT 'test-assignment','acct_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb',id,'math','active','acct_bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb','2026-12-01' FROM users WHERE student_id=?`).run(studentId);
  sql.prepare(`INSERT INTO deeptutor_sessions(session_id,user_id,stage,subject_key,node_id,title,messages_json,followup_count,is_stuck_hotspot)
    VALUES('stuck',?,'senior','math',?,'集合反复提问',?,4,1),('private',?,'senior','math',?,'不应出现','[]',1,0)`)
    .run(studentId,NODE,JSON.stringify([{questionText:'重复元素为何只算一次？',nodeId:NODE,attachmentContext:'不展示附件'}]),studentId,NODE);
  const add=sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    options_json,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant,variant_of_id)
    VALUES(?,'senior','math',?,'基础','填空',?,'[]',?,'交卷后可见',?,?,'approved',1,'tr-multi')`);
  for (let i=1;i<=7;i++) add.run('fresh'+i,NODE,'集合 {1,'+(i+5)+'} 的最大元素为？',String(i+5),'hash'+i,'sig'+i);
  const assign=(questionId='tr-multi',actor=teacher)=>teacherVariant(env.DB,actor,{studentId,nodeId:NODE,questionId},true);
  const view=()=>teacherVariant(env.DB,teacher,{studentId,nodeId:NODE});
  const submit=(answers,id)=>ctx.accepted(ctx.call(RESULT_PATH,ctx.student,{studentId,stage:'senior',subjectKey:'math',type:'targeted',
     attemptId:id,mode:'handwriting',checked:true,revision:1,answers}));
  return {...ctx,db:env.DB,view,assign,submit};
}

test('模拟学生两次错答到教师红灯追问，布置、跨设备盲测、再错回流、第七天复测与家长证据',async t=>{
  const {sql,db,submit,assign,view,studentId,accepted,call,student}=await classroom(t);
  await submit([{qId:'tr-multi',nodeId:NODE,choice:'B'}],'wrong-first');
  await submit([{qId:'tr-multi',nodeId:NODE,choice:'D'}],'wrong-second');
  const red=await view();
  assert.equal(red.items.length,1);
  assert.equal(red.items[0].given,'D');assert.equal(red.items[0].times,2);
  assert.match(red.items[0].stem,/集合/);assert.equal(red.items[0].answer,'AC');
  assert.equal(red.frequent[0].count,4);
  assert.doesNotMatch(JSON.stringify(red),/不应出现|不展示附件/);
  assert.match(red.frequent[0].questions[0],/重复元素/);
  await assert.rejects(assign('fresh1'),{status:409});
  await assert.rejects(assign('tr-multi',{...teacher,accountId:'acct_aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa'}),{status:403});
  const [{cycle},dup]=await Promise.all([assign(),assign()]);
  assert.equal(cycle.cycleId,dup.cycle.cycleId);
  assert.ok(cycle.assigned);
  assert.equal(sql.prepare('SELECT COUNT(*) n FROM student_variant_reviews').get().n,1);
  const list=await accepted(call('/api/student/blind-practice?review=1',student));
  assert.equal(list.cycles[0].cycleId,cycle.cycleId);
  const run=(day,action,rest={})=>variantSession(db,{studentId,node,now:day+'T04:00:00Z',body:{cycleId:cycle.cycleId,action,...rest}});
  await assert.rejects(run(cycle.firstOn,'variant-open'),{status:409});
  const [a,b]=await Promise.all([run(cycle.dueOn,'variant-open'),run(cycle.dueOn,'variant-open')]);
  assert.equal(a.packetId,b.packetId);assert.deepEqual(a.questions,b.questions);
  assert.equal(a.questions.length,2);
  assert.doesNotMatch(JSON.stringify(a),/答案|交卷后可见|answer|analysis|tr-multi/);
  await assert.rejects(guardLessonAnswers(db,studentId,[a.questions[0].questionId]),{status:409});
  const answer=(q)=>({questionId:q.questionId,answer:sql.prepare('SELECT answer_text FROM question_bank WHERE q_id=?').get(q.questionId).answer_text});
  const answers=a.questions.map(answer);answers[1].answer='123';
  const packet={packetId:a.packetId,answers};
  const [u,v]=await Promise.all([run(cycle.dueOn,'variant-submit',packet),run(cycle.dueOn,'variant-submit',packet)]);
  assert.equal(u.review.correct,1);assert.equal(v.review.correct,1);assert.equal(u.review.passed,false);
  assert.equal((await teacherVariantTodos(db,teacher,[{studentId}])).length,1);
  assert.equal((await view()).history.length,1);
  await assert.rejects(run(cycle.dueOn,'variant-submit',{...packet,answers:a.questions.map(answer)}),{status:409});
  await assert.rejects(run(cycle.dueOn,'variant-open'),{status:409});
  const mix=await run(cycle.mixOn,'variant-open');
  assert.equal(mix.questions.length,3);assert.ok(mix.questions.every(q=>!a.questions.some(p=>p.questionId===q.questionId)));
  const done=await run(cycle.mixOn,'variant-submit',{answers:mix.questions.map(answer),packetId:mix.packetId});
  assert.equal(done.review.passed,true);
  assert.equal((await readEvidence(db,studentId)).stableCount,1);
  assert.equal((await gradedBlindScores(db,studentId)).find(r=>r.nodeId===NODE).light,'green');
  assert.equal((await teacherVariantTodos(db,teacher,[{studentId}])).length,0);
  assert.equal((await view()).history.length,2);
  sql.exec("UPDATE teacher_student_assignments SET status='completed'");
  await assert.rejects(view(),{status:403});
});

test('主观自评不抵正确率，指定教师复核原卷后才同步，修订不能覆盖已复核得分',async t=>{
  const {db,studentId,submit,env,profile,view}=await classroom(t);
  const packet=[{qId:'tr-multi',nodeId:NODE,choice:'CA'},{qId:'tr-written',nodeId:NODE,selfMark:'right'}];
  await submit(packet,'review-paper');
  assert.deepEqual([profile().nodeStats[NODE].correct,profile().nodeStats[NODE].pending],[1,1]);
  const rows=await pendingTeacherReviews(env,teacher,studentId);
  const paper=rows.items.find(row=>row.source==='training');
  assert.equal(paper.items.length,1);
  const body={studentId,source:'training',id:paper.id,scores:{'tr-written':0}};
  await applyTeacherReview(env,teacher,body);
  const after=profile();
  assert.equal(after.examReports[0].scoreRate,50);
  assert.equal(after.examReports[0].pendingCount,0);
  assert.equal(after.examReports[0].reviewedBy,teacher.accountId);
  assert.equal(after.nodeStats[NODE].correct,1);
  assert.equal(after.nodeStats[NODE].wrong,1);
  assert.equal((await view()).items[0].questionId,'tr-written');
  assert.equal((await readEvidence(db,studentId)).stableCount,0);
  await assert.rejects(applyTeacherReview(env,teacher,body),{status:409});
});
