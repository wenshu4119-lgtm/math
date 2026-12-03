import assert from 'node:assert/strict';
import test from 'node:test';
import { buildScoreLessonHandoutDocx } from '../art-docx-exports.mjs';
import { hydrateBankQuestionFull } from '../art-light-table.mjs';
import { buildScoreLessonHandout } from '../combat-upgrade-engine.mjs';
import { JUNIOR_MATH_PEP_NODES } from '../junior-math-catalog.mjs';
import { buildJuniorMathPractical } from '../junior-math-practical.mjs';
import { buildPaperDocument } from '../qbank-library.mjs';
import { buildTopicRows } from '../scripts/junior-math-authoring.mjs';
import { TOPICS } from '../scripts/junior-math-topics-24-29.mjs';

test('正式圆周角母题图解高亮同弧，题库与 10/70/30/10 讲义 Word 同构且学生无法读到变式答案', async () => {
  const nodeId='junior_math_pep_c24_s1';
  const rows=buildTopicRows(TOPICS.find(topic=>topic.section==='24.1'),JUNIOR_MATH_PEP_NODES.get(nodeId));
  const [mother,acceptance,homework]=rows;
  assert.equal(mother.q_id,'qb_jmpep_24_1_m');
  const diagram=buildJuniorMathPractical(mother).module2.processDiagram;
  assert.match(diagram.caption,/AOB 与圆周角 ACB 同对劣弧 AB/);
  assert.match(diagram.svg,/stroke="#2563eb"/);
  assert.doesNotMatch(diagram.svg,/Rt△OMA|垂足/);

  const db={prepare:()=>({bind:()=>({all:async()=>({results:rows})})})};
  const lesson={lessonId:'round-test',nodeIds:[nodeId],topics:[{nodeId,acceptanceQuestionIds:[acceptance.q_id]}],
    phaseBindings:{mother:{questionIds:[mother.q_id]},acceptance:{questionIds:[acceptance.q_id]},homework:{questionIds:[homework.q_id]}}};
  const handoutFor=edition=>buildScoreLessonHandout(db,{stage:'junior',subjectKey:'math',displayName:'试讲学员',lesson,edition});
  const student=await handoutFor('student');
  const teacher=await handoutFor('teacher');
  assert.deepEqual(student.segments.map(segment=>segment.minutes),[10,70,30,10]);
  assert.equal(student.units[0].acceptanceQuestions[0].answer,undefined);
  assert.equal(student.units[0].motherQuestions[0].mathStudy.dim8_graphAndVariants.variantQuestion.answer,undefined);
  assert.equal(student.units[0].motherQuestions[0].deepStudy.practical.drawers.variant.answer,'');
  assert.doesNotMatch(student.units[0].motherQuestions[0].deepStudy.sections.at(-2).body,/破题提示|参考解答/);
  assert.ok(teacher.units[0].motherQuestions[0].deepStudy.practical.drawers.variant.answer);
  for (const handout of [student,teacher]) {
    const archive=Buffer.from(buildScoreLessonHandoutDocx({handout}).bytes).toString('utf8');
    assert.match(archive,/0–10 分钟/);
    assert.match(archive,/10–80 分钟/);
    assert.match(archive,/80–110 分钟/);
    assert.match(archive,/110–120 分钟/);
    assert.match(archive,/同源变式过关练/);
    assert.match(archive,/知识关联与前置地基/);
    assert.match(archive,/劣弧 AB/);
    if (handout.edition==='teacher') assert.match(archive,/答案与过程/);
    else assert.doesNotMatch(archive,/答案与过程|授课老师参考答案与讲评/);
  }
  const paper=await buildPaperDocument({}, {questions:[hydrateBankQuestionFull(mother)],stage:'junior',subjectLabel:'数学',paperId:'practical'});
  const reference=Buffer.from(paper.bytes).toString('utf8').split('参考答案与解析')[1];
  assert.match(reference,/同源变式过关练/);
  assert.match(reference,/知识关联与前置地基/);
  assert.match(reference,/答案与过程/);
});
