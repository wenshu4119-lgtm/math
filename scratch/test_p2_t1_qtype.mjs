import assert from 'node:assert/strict';
import { lockPaperQuestionType, normalizeResult } from '../paper-worker.mjs';
import { retrieveTopKManualNodes } from '../question-ingestor.mjs';

// 1. Even if vision model outputs qtype="计算" on a geometry proof, lockPaperQuestionType forces "证明"
const geoProofQtype = lockPaperQuestionType('计算', '圆的切线与相似三角形', '如图，AB是⊙O直径，CD切⊙O于点C，求证：△ADC∽△ACB', '中档');
assert.equal(geoProofQtype, '证明', `Expected geometry proof to lock as 证明, got ${geoProofQtype}`);

// 2. Drawing problem locks as "作图"
const drawQtype = lockPaperQuestionType('其他', '尺规作图', '请用直尺和圆规作出∠AOB的角平分线，保留作图痕迹', '基础');
assert.equal(drawQtype, '作图', `Expected drawing problem to lock as 作图, got ${drawQtype}`);

// 3. Algebra calculation stays "计算"
const calcQtype = lockPaperQuestionType('计算', '一元二次方程求解', '解方程 x^2 - 5x + 6 = 0 并求值', '基础');
assert.equal(calcQtype, '计算');

// 4. normalizeResult applies type locking BEFORE manual_nodes retrieval
const fakeAiJson = JSON.stringify({
  exam: '武汉中考模拟数学',
  questions: [
    { no: '1', subject: 'math', scope: '集合运算', qtype: '综合', diff: '基础', maxScore: 5, evidence: '下列选项正确的是（ ） A. 1 B. 2 C. 3 D. 4' },
    { no: '2', subject: 'math', scope: '三角形全等与圆切线', qtype: '计算', diff: '中档', maxScore: 8, evidence: '如图，已知AB=AC，AD⊥BC，求证：△ABD≌△ACD' },
    { no: '3', subject: 'math', scope: '尺规作图', qtype: '综合', diff: '基础', maxScore: 6, evidence: '利用尺规作图作出线段AB的垂直平分线，保留作图痕迹' }
  ]
});
const norm = normalizeResult(fakeAiJson);
assert.equal(norm.questions[0].qtype, '选择');
assert.equal(norm.questions[1].qtype, '证明');
assert.equal(norm.questions[2].qtype, '作图');

// 5. retrieveTopKManualNodes with locked qtype="证明" avoids pure calculation nodes at top-1
const proofCands = retrieveTopKManualNodes('junior', 'math', {
  stem: norm.questions[1].evidence,
  scope: norm.questions[1].scope,
  evidence: norm.questions[1].evidence,
  questionType: norm.questions[1].qtype
}, 5);
assert.ok(proofCands.length > 0);
assert.ok(!/混合运算|口算|四则/.test(proofCands[0].title), `Proof candidate should not be pure calculation: ${proofCands[0].title}`);

console.log('✅ Phase 2 Task 1 checks passed:', norm.questions.map(q => `${q.no}:${q.qtype}`).join(', '), '| Top1 proof node:', proofCands[0].title);
