import assert from 'node:assert/strict';
import test from 'node:test';
import { buildDynamicPlan } from '../dynamic-plan-engine.mjs';
import { computeLayer1QuestionTargets, flattenSubjectQuestionSlots, GAOKAO_QUESTION_GRAPH } from '../gaokao-question-graph.mjs';

const paperMarks = [5, 5, 5, 5, 5, 5, 5, 5, 6, 6, 6, 5, 5, 5, 13, 15, 15, 17, 17];
const total = values => values.reduce((sum, value) => sum + value, 0);

test('新高考数学卷面分值为 150，解答小问与所属题的分值分别保存', () => {
  assert.deepEqual(GAOKAO_QUESTION_GRAPH.math.map(question => question.fullScore), paperMarks);
  const slots = flattenSubjectQuestionSlots('math');
  assert.equal(total(slots.map(slot => slot.fullScore)), 150);
  for (const [index, question] of GAOKAO_QUESTION_GRAPH.math.entries()) {
    const parts = slots.filter(slot => slot.qKey === question.qKey);
    assert.equal(total(parts.map(slot => slot.fullScore)), paperMarks[index]);
    assert.ok(parts.every(slot => slot.questionFullScore === paperMarks[index]));
  }
  assert.equal(slots.find(slot => slot.slotId === 'math_q1').paperTitle, '单选第1题');
  assert.equal(slots.find(slot => slot.slotId === 'math_q15__q1').paperTitle, '解答第15题 · 第(1)问');
});

test('数学所有整数目标都能配平，单选和填空保持全取或暂缓', () => {
  for (let target = 0; target <= 150; target++) {
    const report = computeLayer1QuestionTargets('math', target);
    assert.equal(report.targetScore, target);
    for (const slot of report.slots) {
      assert.ok(slot.layer1Target >= 0 && slot.layer1Target <= slot.fullScore);
      assert.equal(slot.layer1Target % slot.step, 0, `${slot.slotId} 位 / ${target} 分目标`);
    }
  }
});

test('高中数学 20→90 保留固定分值并标明压轴题位及后问暂缓', () => {
  const plan = buildDynamicPlan({ delivery: true, stage: 'senior', subject: 'math', startScore: 20,
    targetScore: 90, startDate: '2026-12-02', examDate: '2027-06-07' });
  const { questionSlots } = plan.subjectPlans[0];
  assert.equal(total(questionSlots.map(row => row.plannedScore)), 90);
  for (const [index, mark] of paperMarks.entries()) {
    const parts = questionSlots.filter(row => row.qKey === `math_q${index + 1}`);
    assert.equal(total(parts.map(row => row.fullScore)), mark);
    assert.ok(parts.every(row => row.questionFullScore === mark));
  }
  assert.deepEqual(questionSlots.slice(0, 4).map(row => [row.title, row.fullScore, row.plannedScore]), [
    ['单选第1题', 5, 5], ['单选第2题', 5, 5], ['单选第3题', 5, 5], ['单选第4题', 5, 5]
  ]);
  const deferred = questionSlots.filter(row => row.use === 'locked_gray');
  assert.ok(deferred.every(row => row.plannedScore === 0));
  assert.ok(['math_q8', 'math_q11', 'math_q14', 'math_q19__q2', 'math_q19__q3']
    .every(slotId => deferred.some(row => row.slotId === slotId)));
});
