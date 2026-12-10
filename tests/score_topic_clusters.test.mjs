import assert from 'node:assert/strict';
import test from 'node:test';
import {FULL_MANUAL_CATALOG} from '../manual-catalog.mjs';
import {buildDynamicPlan} from '../dynamic-plan-engine.mjs';
import {JUNIOR_MATH_PEP_NODES} from '../junior-math-catalog.mjs';

const mathInput={delivery:true,stage:'senior',subject:'math',startScore:20,targetScore:90,
  startDate:'2026-12-02',examDate:'2027-06-07',learningAbility:'regular'};
const allMath=FULL_MANUAL_CATALOG.senior.math.flatNodes;
const questionsByNode=Object.fromEntries(allMath.map((node,index) => [node.nodeId,{
  nodeId:node.nodeId,questions:Array.from({length:index%4?3:2},(_,i)=>({qId:node.nodeId+'-bank-item-'+i,isVariant:0}))
}]));
const coverageBySubject={math:Object.values(questionsByNode)};
const countCalendarMinutes=plan=>plan.delivery.dailySchedule.reduce((total,day)=>total+day.usedMinutes,0);

test('高中数学 20→90 选的是 11 组代表考点，加 4 份真实可排的阶段检测', () => {
  const plan=buildDynamicPlan({...mathInput,coverageBySubject});
  const {delivery}=plan;
  const [subject]=plan.subjectPlans;
  assert.ok(plan.feasible);
  assert.equal(delivery.version,2);
  assert.equal(delivery.learningAbilityCoefficient,1.15);
  assert.equal(subject.topicClusters.length,11);
  assert.ok(plan.netNodes>=65&&plan.netNodes<=75);
  const unweighted = subject.frictionMinutes+subject.mockMinutes+subject.prerequisiteMinutes;
  assert.ok(unweighted>=190*60&&unweighted<=225*60);
  assert.equal(delivery.requiredDailyMinutes,Math.ceil(delivery.requiredMinutes/delivery.effectiveDays));
  assert.equal(delivery.lessonCount,Math.ceil(unweighted*.30*1.35*1.05/120));
  assert.equal(delivery.allocation.faceToFaceMinutes,delivery.lessonCount*120);
  assert.equal(delivery.mockCount,4);
  const mocks=delivery.lessons.filter(lesson=>lesson.stageMock);
  assert.ok(mocks.every(lesson=>lesson.stageMock.date>lesson.date&&lesson.stageMock.questionIds.length===12));
  assert.equal(delivery.dailySchedule.flatMap(day=>day.phases).filter(phase=>phase.type==='stage_mock').length,4);
  assert.ok(delivery.prerequisiteMinutes>=360&&delivery.prerequisiteMinutes<=600);
  assert.ok(delivery.prerequisites.every(row=>JUNIOR_MATH_PEP_NODES.has(row.nodeId)));
  assert.equal(delivery.dailySchedule.flatMap(day=>day.phases).filter(phase=>phase.type==='foundation')
    .reduce((total,phase)=>total+phase.minutes,0),
    delivery.prerequisiteMinutes-delivery.lessons.reduce((total,lesson)=>total+lesson.foundationMinutes,0));
  assert.ok(delivery.lessons.every(lesson=>[2,3].includes(lesson.topics.length)));
  assert.equal(countCalendarMinutes(plan),delivery.physicalRequiredMinutes);
  assert.ok(delivery.questionTotals.total.bound>=400&&delivery.questionTotals.total.bound<=480);
  const uniqueIds=new Set(delivery.questionTotals.total.questionIds);
  assert.equal(uniqueIds.size,delivery.questionTotals.total.bound);
  assert.ok(delivery.lessons.flatMap(lesson=>lesson.phaseQuestions).some(question=>
    question.phase==='acceptance'&&question.sourceNodeId&&question.sourceNodeId!==question.nodeId));
  assert.ok(plan.tasks.some(task=>task.workItems.find(item=>item.formulaDrill?.prompt.includes('__'))));
  const strategy=new Map(subject.questionSlots.map(slot=>[slot.slotId,slot.plannedScore]));
  assert.ok(plan.tasks.every(task=>strategy.get(task.slotId)>0));
  assert.equal(strategy.get('math_q8'),0);
  assert.equal(strategy.get('math_q11'),0);
  assert.equal(strategy.get('math_q14'),0);
});

test('接受能力只调整用时和工作节奏，题库缺题和已亮绿灯均不伪造', () => {
  const normal=buildDynamicPlan(mathInput);
  const fast=buildDynamicPlan({...mathInput,learningAbility:'fast'});
  const intensive=buildDynamicPlan({...mathInput,learningAbility:'intensive'});
  assert.equal(fast.delivery.learningAbilityCoefficient,.95);
  assert.equal(intensive.delivery.learningAbilityCoefficient,1.30);
  assert.deepEqual(fast.tasks.map(row=>row.nodeId),intensive.tasks.map(row=>row.nodeId));
  assert.ok(fast.requiredMinutes<normal.requiredMinutes&&normal.requiredMinutes<intensive.requiredMinutes);
  assert.equal(normal.netQuestions,0);
  assert.equal(normal.delivery.questionTotals.total.missing,normal.delivery.questionTotals.total.requested);
  const greenNode=normal.tasks[0].nodeId;
  const green=buildDynamicPlan({...mathInput,greenNodeIds:[greenNode]});
  assert.ok(green.baselineGreenNodeIds.includes(greenNode));
  assert.ok(!green.tasks.some(row=>row.nodeId===greenNode));
  assert.ok(green.requiredMinutes<normal.requiredMinutes);
  const later=buildDynamicPlan({...mathInput,startScore:85});
  assert.equal(later.delivery.prerequisiteMinutes,0);
  assert.ok(later.requiredMinutes<normal.requiredMinutes);
});

test('六科 310→450 各科按面授密度排课并保留每日上限', () => {
  const subjects=['cn','math','en','hist','geo','politics'];
  const initial=[65,20,85,45,50,45];
  const plan=buildDynamicPlan({...mathInput,stage:'art_culture',subject:'total',startScore:310,targetScore:450,studyMode:'full_time',
    subjects:subjects.map((subjectKey,index)=>({subjectKey,startScore:initial[index]}))});
  assert.ok(plan.feasible);
  assert.equal(plan.subjectPlans.length,6);
  assert.equal(plan.subjectPlans.reduce((sum,lane)=>sum+lane.targetScore,0),450);
  assert.deepEqual(Object.fromEntries(plan.subjectPlans.map(lane=>[lane.subjectKey,lane.lessonCount])),
    {cn:5,math:37,en:12,hist:21,geo:19,politics:21});
  assert.equal(plan.delivery.lessonCount,115);
  assert.ok(plan.delivery.dailySchedule.every(day=>day.usedMinutes<=630));
  assert.equal(countCalendarMinutes(plan),plan.delivery.physicalRequiredMinutes);
});

test('艺考数学压轴节点全部筛除时给出最低估算，且不生成待学考点或正式课次', () => {
  const plan = buildDynamicPlan({ ...mathInput, stage: 'art_culture', startScore: 40, learningAbility: 'intensive',
    catalogBySubject: { math: [{ chapterId: 'filtered_art_math', title: '函数压轴', items: [
      { nodeId: 'filtered_art_math_final', title: '压轴证明', difficultyLevel: 'advanced' }
    ] }] }
  });
  const { delivery } = plan;
  assert.equal(plan.netNodes, 1);
  assert.deepEqual(plan.tasks, []);
  assert.deepEqual(delivery.lessons, []);
  assert.equal(delivery.lessonCount, 1);
  assert.ok(delivery.requiredMinutes >= 120);
  assert.ok(delivery.requiredDailyMinutes > 0);
  assert.equal(delivery.requiredDailyMinutes, Math.ceil(delivery.requiredMinutes / delivery.effectiveDays));
  assert.equal(plan.feasible, false);
  assert.equal(plan.feasibility.reason, 'no_eligible_topics');
});

test('同一学员的数学 40→90 与英语 60→100 按学科权重排课且保留自主任务', () => {
  const input = { ...mathInput, startDate:'2026-12-03', examDate:'2027-03-03', studyMode:'full_time' };
  const plan = buildDynamicPlan({ ...input,subject:'total',startScore:100,targetScore:190,
    subjects:[{ subjectKey:'math',startScore:40,targetScore:90 },{ subjectKey:'en',startScore:60,targetScore:100 }] });
  const [math,english] = ['math','en'].map(key => plan.subjectPlans.find(lane => lane.subjectKey===key));
  assert.ok(plan.feasible);
  assert.ok(math.lessonCount >= 34 && math.lessonCount <= 38);
  assert.ok(english.lessonCount >= 18 && english.lessonCount <= 22);
  assert.ok(math.lessonCount > english.lessonCount);
  assert.equal(math.faceToFaceWeight,1.35);
  assert.equal(math.foundationCoefficient,1.05);
  assert.equal(english.faceToFaceWeight,.55);
  assert.equal(english.foundationCoefficient,1);
  assert.equal(plan.delivery.lessonCount, math.lessonCount+english.lessonCount);
  for (const lane of [math,english]) {
    const nominal = lane.frictionMinutes+lane.mockMinutes+lane.prerequisiteMinutes;
    assert.ok(Math.abs(lane.allocation.soloMinutes+lane.allocation.closedBookMinutes-(nominal-Math.ceil(nominal*.30)))<=1);
    assert.equal(lane.allocation.faceToFaceMinutes,lane.lessonCount*120);
    const lessons = plan.delivery.lessons.filter(lesson => lesson.subjectKey===lane.subjectKey);
    assert.ok(lessons.every(lesson => lesson.date && lesson.minutes===120));
    const taught = lessons.flatMap(lesson => lesson.topics.filter(topic => !topic.revisit).map(topic => topic.nodeId));
    assert.deepEqual(taught.sort(),[...lane.requiredNodeIds].sort());
  }
  assert.ok(plan.delivery.lessons.some(lesson => lesson.subjectKey==='en' && lesson.topics.length===4));
  assert.equal(countCalendarMinutes(plan),plan.delivery.requiredMinutes);
  const art = buildDynamicPlan({ ...input,stage:'art_culture',subject:'math',startScore:40,targetScore:90 });
  assert.ok(art.feasible && art.delivery.lessonCount >= 34 && art.delivery.lessonCount <= 38);
  const atThreshold = buildDynamicPlan({ ...input,startScore:55,targetScore:90 });
  assert.equal(atThreshold.subjectPlans[0].foundationCoefficient,1);
});
