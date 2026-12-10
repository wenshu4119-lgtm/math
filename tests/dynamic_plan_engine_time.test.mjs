import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDynamicPlan, deriveSubjectGoals, reflowDynamicPlan } from '../dynamic-plan-engine.mjs';

const actualTopics = ['一次函数的定义','一次函数的图像','一次函数的性质','一次函数的应用']
  .map((title,index) => ({ nodeId:'junior_math_time_'+index,title,difficultyLevel:'basic' }));
const catalogBySubject = { math:[{chapterId:'junior_math_time',title:'一次函数',items:actualTopics}] };
const dates = { startDate:'2026-12-02',examDate:'2026-12-04' };

test('零核准题也能以真实教材任务排到学科满分，库容量只变化任务类型', () => {
  const input = { stage:'junior',subject:'math',startScore:0,targetScore:120,maxScore:80,dailyMinutes:80, ...dates,catalogBySubject };
  const withoutBank = buildDynamicPlan(input);
  assert.equal(withoutBank.feasible,true);
  assert.equal(withoutBank.maxFeasibleTargetScore,120);
  assert.equal(withoutBank.masteryTasks,4);
  assert.equal(withoutBank.masteryWorkItems,12);
  assert.equal(withoutBank.netQuestions,0);
  assert.ok(withoutBank.tasks.every(task => actualTopics.some(node => node.nodeId === task.nodeId)
    && task.requiredCorrect === 0 && task.questionIds.length === 0 && task.kind === 'mastery'));
  assert.deepEqual(withoutBank.tasks[0].workItems.map(item => item.type),['concept','handout','recitation']);
  assert.equal(withoutBank.tasks[0].workItems.reduce((sum,item) => sum+item.minutes,0),40);
  const withBank = buildDynamicPlan({...input,coverageBySubject:{math:[
    {nodeId:actualTopics[0].nodeId,questionIds:['first-authored','second-authored','third-authored']},
    {nodeId:actualTopics[1].nodeId,questionIds:['one-supporting-problem']}
  ]}});
  assert.equal(withBank.maxFeasibleTargetScore,120);
  assert.equal(withBank.requiredMinutes,withoutBank.requiredMinutes);
  assert.equal(withBank.netQuestions,3);
  assert.equal(withBank.questionTasks,1);
  assert.equal(withBank.masteryTasks,3);
  const supporting = withBank.tasks.find(task => task.nodeId === actualTopics[1].nodeId);
  assert.deepEqual(supporting.supportingQuestionIds,['one-supporting-problem']);
  assert.deepEqual(supporting.questionIds,[]);
});

test('每天七十分钟的两日合计可安排三项，名义目标足够时不强制容错且只在课时不足时报时长上限', () => {
  const input = { stage:'junior',subject:'math',startScore:0,targetScore:90,dailyMinutes:70,...dates,catalogBySubject };
  const assessed = buildDynamicPlan(input);
  assert.equal(assessed.feasible,true);
  assert.equal(assessed.bufferFeasible,false);
  assert.equal(assessed.availableMinutes,140);
  assert.equal(assessed.requiredMinutes,120);
  assert.equal(assessed.tasks.length,3);
  assert.ok(assessed.tasks.some(task => task.timeSlices.length === 2));
  assert.ok(assessed.schedule.every(day => day.usedMinutes <= 70));
  const tooLittleTime = buildDynamicPlan({...input,examDate:'2026-12-03'});
  assert.equal(tooLittleTime.feasible,false);
  assert.equal(tooLittleTime.feasibility.reason,'time_budget');
  assert.equal(tooLittleTime.maxFeasibleTargetScore,30);
  assert.equal(tooLittleTime.feasibility.message,'按当前每日可用时间与剩余天数测算，稳步可达成最高目标约为 30 分，建议适当增加每日学习时间或调整目标分');
  assert.equal(buildDynamicPlan({...input,examDate:'2026-12-03',targetScore:30}).feasible,true);
});

test('重排保留固定跨日时段且补排沿用同一任务编号', () => {
  const slices = [{date:'2026-12-02',minutes:20},{date:'2026-12-03',minutes:20}];
  const scheduled = reflowDynamicPlan({dailyMinutes:20,startDate:'2026-12-02',examDate:'2026-12-06',tasks:[
    {taskId:'retained',minutes:40,status:'done',timeSlices:slices,plannedDate:'2026-12-03'},
    {taskId:'rescheduled',minutes:40,status:'pending'}
  ]});
  assert.deepEqual(scheduled.tasks[0].timeSlices,slices);
  assert.equal(scheduled.tasks[1].plannedDate,'2026-12-05');
  assert.deepEqual(scheduled.tasks[1].timeSlices,[{date:'2026-12-04',minutes:20},{date:'2026-12-05',minutes:20}]);
  assert.ok(scheduled.schedule.every(day => day.usedMinutes === 20));
  assert.deepEqual(scheduled.tasks.map(task => task.taskId),['retained','rescheduled']);
});

test('非题库学科使用官方满分，整数拆分精确保留手填科目目标', () => {
  const starts = [65,20,85,45,50,45];
  const keys = ['cn','math','en','phys','chem','bio'];
  const subjects = keys.map((subjectKey,index) => ({
    subjectKey,startScore:starts[index],...(index === 1 ? {targetScore:80,maxScore:85} : {})
  }));
  const input = { stage:'senior',subject:'total',startScore:310,targetScore:450,subjects,dailyMinutes:630,
    studyMode:'full_time',startDate:'2026-12-02',examDate:'2027-06-06' };
  const suggested = deriveSubjectGoals(input);
  assert.equal(suggested.maxScore,750);
  assert.equal(suggested.subjects[1].maxScore,150);
  assert.equal(suggested.subjects[1].targetScore,80);
  assert.equal(suggested.subjects.reduce((sum,lane) => sum+lane.targetScore,0),450);
  assert.ok(suggested.subjects.every(lane => Number.isInteger(lane.targetScore)));
  const plan = buildDynamicPlan(input);
  assert.equal(plan.feasible,true);
  assert.equal(plan.subjectPlans[1].targetScore,80);
  assert.ok(plan.tasks.some(task => task.subjectKey === 'chem' && task.kind === 'mastery'));
  assert.ok(plan.tasks.every(task => task.kind === 'mastery' && task.questionIds.length === 0));
});
