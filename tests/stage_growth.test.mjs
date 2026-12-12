import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {readFileSync} from 'node:fs';
import {sampleFamily,staffPath,familyPath} from './helpers/stage-growth.mjs';
import {delayedSeries,growthSeries} from '../src/stage-growth.mjs';

test('阶段卷只看本人的任教学科，复核与更正留痕，家长签收对应版本，学生自评不会替代实测',async t=>{
  const f=await sampleFamily();
  t.after(()=>f.sql.close());
  const {studentId,teacher,student,other,parent,call,accepted,history,original,teacherBody,readPaper,report,sql}=f;
  assert.deepEqual(original(0).grades.map(q=>q.questionId),['phase_0_1','phase_1_1']);
  assert.deepEqual(original(1).grades.map(q=>q.questionId),['phase_0_2','phase_1_2']);
  await history(0);await history(1);
  const first=await report();
  const math=r=>r.growth.subjects.find(s=>s.key==='math');
  assert.equal(math(first).latest,null);
  assert.equal(math(first).pending,2);
  assert.equal(math(first).independentTotal,4);assert.equal(math(first).independentCorrect,3);
  assert.ok(first.phaseScores.every(p=>p.gradingMode==='student_recorded'));
  const pending=(await accepted(call(staffPath+'?studentId='+studentId,teacher))).papers;
  assert.equal(pending.length,2);
  const one=await readPaper(0);
  assert.ok(one.questions.every(q=>q.verified===null));
  const submission=teacherBody(0,one);
  for(const forbidden of [student,parent,other])assert.equal((await call(staffPath,forbidden,submission)).status,403);
  assert.equal((await call(staffPath,teacher,{...submission,confirmed:false})).status,422);
  assert.equal((await call(staffPath,teacher,{...submission,grades:submission.grades.slice(1)})).status,422);
  const reviewed=await accepted(call(staffPath,teacher,submission));
  assert.equal(reviewed.score,50);
  assert.equal((await call(staffPath,teacher,submission)).status,409);
  assert.equal((await call(familyPath+'/grade',student,original(0))).status,403);
  const submit={studentId,subjectKey:'math',stage:'senior',expectedVersion:'',checkpointId:original(0).checkpointId,
    marks:original(0).grades.map(g=>({questionId:g.questionId,selfMark:'right'}))};
  assert.equal((await call(familyPath+'/self-check',student,{...submit,studentId:'other'})).status,403);
  assert.equal((await call(familyPath+'/self-check',student,{...submit,score:100})).status,422);
  const blocked=await call(familyPath+'/self-check',student,submit);
  assert.equal(blocked.status,409,await blocked.clone().text());
  assert.equal(math(await report()).comparison,null);
  const detailed=await readPaper(1);
  const final=teacherBody(1,detailed,2);
  await accepted(call(staffPath,teacher,final));
  const signed=await report();
  const data=math(signed);
  assert.equal(data.latest.score,100);
  assert.equal(data.comparison.before.rate,50);
  assert.equal(data.comparison.after.rate,100);
  assert.equal(data.comparison.delta,50);
  assert.equal(data.comparison.before.minutes,20);
  assert.equal(data.comparison.after.count,2);
  const filtered=(await f.get()).checkpoints;
  assert.doesNotMatch(JSON.stringify(filtered),/teacherId|history|fingerprints|marks|reason/);
  const previousGrade=signed.phaseScores.find(p=>p.number===2);
  const body={studentId,kind:'phase',snapshotId:previousGrade.snapshotId,confirmed:true};
  await accepted(call('/api/parent/sign',parent,body));
  const change=teacherBody(1,await readPaper(1),0);
  assert.equal((await call(staffPath,teacher,change)).status,409);
  const corrected=await accepted(call(staffPath,teacher,{...change,confirmCorrection:true,reason:'原卷第二页漏看了答题要求'}));
  assert.equal(corrected.score,0);
  assert.equal((await call('/api/parent/sign',parent,body)).status,409);
  const revised=await report();
  assert.equal(math(revised).comparison.delta,-50);
  const phase=revised.phaseScores.find(p=>p.number===2);
  assert.equal(phase.acknowledgement,null);assert.notEqual(phase.snapshotId,body.snapshotId);
  assert.doesNotMatch(JSON.stringify(revised),/漏看了答题要求|growth-teacher|fingerprints/);
  const trail=JSON.parse(sql.prepare('SELECT result_json FROM family_phase_mock_results WHERE checkpoint_id=?').get(final.checkpointId).result_json);
  assert.equal(trail.history.length,2);
  assert.equal(trail.history.at(-1).score,100);
  assert.match(trail.history.at(-1).reason,/原卷/);
});

test('题目重用、换题不换内容、难度、题型、限时、缺少标定、同日重做和单题都不能作为同难度提升证据',()=>{
  const key='math',subjects=[{key,label:'数学'}];
  const stage=(day,patch={})=>{
    const {stamp=day,shape={},...changes}=patch;
    const source={total:2,correct:day,score:day*50,maxScore:100,questionIds:['q'+day+'a','q'+day+'b'],
      gradingMode:'teacher_verified',review:{known:true,independent:true,minutes:20,
        labels:['基础 · 填空 × 2'],fingerprints:['a'+day,'b'+day],...shape},...changes};
    return {subject_key:key,recorded_at:'2026-12-0'+stamp+'T10:00:00Z',result_json:JSON.stringify(source)};
  };
  for(const patch of [{questionIds:['q1a','q2b']},{shape:{fingerprints:['a1','new']}},
    {shape:{labels:['中等 · 填空 × 2']}},{shape:{labels:['基础 · 选择 × 2']}},{shape:{minutes:45}},
    {shape:{known:false}},{stamp:1},{total:1,correct:1},{gradingMode:'student_recorded'},{maxScore:150}]){
    const result=growthSeries({subjects,stages:[stage(1),stage(2,patch)]});
    assert.equal(result.subjects[0].comparison,null,JSON.stringify(patch));
  }
  const ok=growthSeries({subjects,stages:[stage(1),stage(2)]});
  assert.equal(ok.subjects[0].comparison.delta,50);
});

test('隔日统计不把课堂、同日自评、旧题、不确定、未核对、重复、继承题混入新题',()=>{
  const item=id=>({id,novel:true,correct:true});
  const event=(date,items,kind='independent',source='自动核验')=>({recordedAt:date,kind,source,retestStatus:'delayed',items,nodeId:'math'});
  const values=delayedSeries([event('2026-12-03',[item('early')],'classroom'),event('2026-12-04',[item('guess')],'self','学生自评'),
    event('2026-12-05',[item('early'),item('1'),item('1'),{...item('2'),correct:false},{...item('3'),unsure:true},
      {...item('4'),correct:null},{...item('5'),carriedForward:true},{...item('6'),novel:false}])]);
  assert.deepEqual(values,[{date:'2026-12-05',total:2,correct:1,points:1,rate:50}]);
});

test('导出仅使用固定学科标签与数字，姓名、电话、会话、日期、题目、预测原文不会进入案例',()=>{
  const window={};
  vm.runInNewContext(readFileSync(new URL('../frontend/components/growth-report.js',import.meta.url),'utf8'),{window});
  const secret='模拟姓名甲 18900000000 2026-12-02 原答 <script>1</script>';
  const latest={score:75,max:100,rate:75,title:secret,topics:[secret],studentId:secret,stamp:secret};
  const data={alias:secret,subjects:[{key:'math',label:secret,latest,independentTotal:2,independentCorrect:1,
    projected:{gap:3,estimate:secret},comparison:{before:latest,after:latest,delta:0}},
    {key:secret,label:secret,latest}]};
  const html=window.MrxuGrowth.anonymized(data);
  assert.match(html,/数学/);assert.match(html,/75 \/ 100/);assert.match(html,/1 \/ 2/);assert.match(html,/规划估计距目标约 3 分/);
  assert.doesNotMatch(html,/18900000000|模拟姓名甲|2026-12-02|原答|<script>|https?:|studentId/);
  assert.equal(window.MrxuGrowth.anonymized({subjects:[]}), '');
});
