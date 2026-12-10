import assert from 'node:assert/strict';
import test from 'node:test';
import { assembleDeliverySchedule, buildDynamicPlan } from '../dynamic-plan-engine.mjs';

const watch = {delivery:true,stage:'junior',startDate:'2026-12-02',examDate:'2026-12-19',studyMode:'full_time'};

function makeTopics(subject,count) {
  return Array.from({length:count},(_,index) => ({nodeId:`junior_${subject}_test_${index}`,
    title:`教材考点 ${index+1}`,difficultyLevel:'basic'}));
}

function build(subject,n,startScore,targetScore,overrides={}) {
  const items=makeTopics(subject,n);
  const catalogBySubject = {[subject]:[{chapterId:'sample_chapter',title:'示例章',items}]};
  return buildDynamicPlan({...watch,subject,startScore,targetScore,catalogBySubject,...overrides});
}

test('先保目标与考点，再计算时间红线。85/90 分钟、摩擦档与 15% 模考机动可验算',() => {
  const math=build('math',8,20,120);
  const folded=build('math',8,20,120,{dailyMinutes:1,examDate:'2026-12-04'});
  const summary=math.delivery.subjectSummaries[0];
  assert.equal(summary.baseTopicMinutes,90);
  assert.equal(summary.friction,1.35);
  const unweighted = Math.ceil(8*90*1.35*1.15);
  assert.equal(math.delivery.mockMinutes,unweighted-972);
  assert.equal(math.delivery.timeLessonCount,Math.ceil(unweighted*.30*1.35*1.05/120));
  assert.equal(math.delivery.allocation.faceToFaceMinutes,math.delivery.lessonCount*120);
  assert.equal(math.delivery.allocation.soloMinutes+math.delivery.allocation.closedBookMinutes,unweighted-Math.ceil(unweighted*.30));
  assert.equal(math.requiredMinutes,Object.values(math.delivery.allocation).reduce((a,b)=>a+b,0));
  assert.equal(math.delivery.effectiveDays,15);
  assert.equal(math.feasible,true);
  assert.equal(folded.feasible,false);
  assert.equal(folded.targetScore,120);
  assert.equal(folded.delivery.workloadWarnings[0].code,'daily_overload');
  assert.deepEqual(folded.tasks.map(task=>task.nodeId),math.tasks.map(task=>task.nodeId));
  assert.equal(build('en',1,48,120).delivery.subjectSummaries[0].baseTopicMinutes,85);
  const english = build('en',1,48,120).delivery;
  const enUnweighted = Math.ceil(85*1.15);
  assert.equal(english.allocation.soloMinutes+english.allocation.closedBookMinutes,enUnweighted-Math.ceil(enUnweighted*.30));
  assert.equal(build('en',1,78,120).delivery.subjectSummaries[0].friction,1);
  const highBaseline = build('en',1,79,120).delivery;
  const highUnweighted = Math.ceil(85*1.25*1.15);
  assert.equal(highBaseline.requiredMinutes,120+highUnweighted-Math.ceil(highUnweighted*.30));
});

test('真实题库阶段 IDs 不重用，缺题实名列缺口，复习在后续有效学习日',() => {
  const [topic] = makeTopics('math',1);
  const questions = Array.from({length:8},(_,index) => ({qId:`approved-${index}`,
    isVariant:index>0,variantOfId:index>0?'approved-0':''}));
  const plan=build('math',1,40,110,{coverageBySubject:{math:[{nodeId:topic.nodeId,questions}]},
    recitationBySubject:{math:[{nodeId:topic.nodeId,itemId:'from-d1-recitation'}]}});
  const [lesson]=plan.delivery.lessons;
  const [task]=plan.tasks;
  const totals=plan.delivery.questionTotals;
  assert.equal(lesson.smallGroup,true);
  assert.equal(lesson.lessonNumber,1);
  assert.equal(lesson.minutes,120);
  assert.deepEqual(totals.mother.questionIds,['approved-0']);
  assert.deepEqual(totals.acceptance.questionIds,['approved-1','approved-2']);
  assert.deepEqual(totals.homework.questionIds,['approved-3','approved-4']);
  assert.deepEqual(totals.review,{requested:5,bound:3,missing:2,questionIds:['approved-5','approved-6','approved-7']});
  assert.equal(new Set(totals.total.questionIds).size,8);
  assert.deepEqual(task.questionIds,['approved-0','approved-3','approved-4','approved-1','approved-2']);
  assert.equal(task.requiredCorrect,2);
  const review=plan.delivery.dailySchedule.find(day=>day.recitations.length);
  assert.ok(review.date>lesson.date);
  assert.equal(review.ruminationMinutes,15);
  assert.deepEqual(review.recitations[0].itemIds,['from-d1-recitation']);
  assert.ok(plan.delivery.dailySchedule.every(day=>day.minutes<=240
    && day.minutes===Object.values(day.subjectMinutes).reduce((a,b)=>a+b,0)));
});

test('绿灯免排，资料空缺仍有真实考点活动，课次复习不重复计入新目标',() => {
  const greenNodeIds=['junior_math_test_0'];
  const plan=build('math',9,10,120,{greenNodeIds});
  const lessons=plan.delivery.lessons;
  assert.ok(plan.baselineGreenNodeIds.includes(greenNodeIds[0]));
  assert.ok(!plan.tasks.some(task=>task.nodeId===greenNodeIds[0]));
  const primary=lessons.flatMap(lesson=>lesson.topics.filter(topic=>!topic.revisit).map(topic=>topic.nodeId));
  assert.equal(new Set(primary).size,plan.netNodes);
  assert.equal(primary.length,plan.netNodes);
  assert.ok(lessons.every(lesson=>new Set(lesson.nodeIds).size===lesson.nodeIds.length
    && [3,4].includes(lesson.nodeIds.length)));
  assert.ok(lessons.some(lesson=>lesson.topics.some(topic=>topic.revisit)));
  assert.equal(plan.delivery.questionTotals.mother.requested,plan.netNodes);
  assert.equal(plan.delivery.questionTotals.total.bound,0);
  const activities=plan.delivery.dailySchedule.flatMap(day=>day.activities);
  assert.ok(activities.some(activity=>activity.type==='handout'));
  assert.ok(activities.some(activity=>activity.type==='recitation'));
  assert.ok(activities.some(activity=>activity.type==='concept'));
  assert.ok(activities.every(activity=>activity.taskId&&activity.activityId&&activity.nodeId&&activity.subjectKey));
});

test('课程重排优先处理补进度课次，保留既有课次与完成作业的标识和证据',() => {
  const plan=build('math',10,25,120);
  const [first,...future]=plan.delivery.lessons;
  const doneIds=new Set(first.topics.map(topic=>topic.taskId));
  const rebuilt=assembleDeliverySchedule({
    tasks:plan.tasks.map(task=>doneIds.has(task.taskId)?{...task,status:'done',completedAt:task.plannedDate}:task),
    lessons:[{...first,status:'delivered'},...future.map((lesson,index)=>({...lesson,catchup:index===future.length-1}))],
    fixedBefore:'2026-12-03',
    studyDates:['2026-12-08','2026-12-09','2026-12-10','2026-12-11','2026-12-12','2026-12-13','2026-12-15','2026-12-16'],
    dailyLimit:240
  });
  assert.equal(rebuilt.lessons[0].date,first.date);
  assert.equal(rebuilt.dailySchedule.find(day=>day.lessonIds.length).lessonIds[0],future.at(-1).lessonId);
  const fixed=rebuilt.tasks.find(task=>doneIds.has(task.taskId));
  assert.deepEqual(fixed.timeSlices,plan.tasks.find(task=>task.taskId===fixed.taskId).timeSlices);
});
