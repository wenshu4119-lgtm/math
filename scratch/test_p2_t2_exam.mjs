import assert from 'node:assert/strict';
import { assembleManualExam, assembleAiExam, normalizeQuestionTypeBucket } from '../exam-engine.mjs';

const mockD1Questions = [
  { q_id: 'q1', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '基础', question_type: '选择', stem_text: '选择1', options_json: '["A","B"]', answer_text: 'A', analysis_text: '解析123456789012345' },
  { q_id: 'q2', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '中等', question_type: '选择', stem_text: '选择2', options_json: '["A","B"]', answer_text: 'B', analysis_text: '解析123456789012345' },
  { q_id: 'q3', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '基础', question_type: '填空', stem_text: '填空1 ____', options_json: '[]', answer_text: '2', analysis_text: '解析123456789012345' },
  { q_id: 'q4', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '中等', question_type: '证明', stem_text: '证明题1', options_json: '[]', answer_text: '略证', analysis_text: '解析123456789012345' },
  { q_id: 'q5', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '压轴', question_type: '计算', stem_text: '计算大题1', options_json: '[]', answer_text: '10', analysis_text: '解析123456789012345' }
];

// 1. Explicit typeCounts: 3 choice, 2 blank, 4 free -> 9 total
const res1 = assembleManualExam({
  stage: 'senior',
  subjectKey: 'math',
  counts: { basic: 4, medium: 4, hard: 2 },
  typeCounts: { choice: 3, blank: 2, free: 4 },
  d1Questions: mockD1Questions
});
const buckets = res1.exam.questions.map(q => normalizeQuestionTypeBucket(q));
assert.equal(buckets.filter(x => x === '选择').length, 3);
assert.equal(buckets.filter(x => x === '填空').length, 2);
assert.equal(buckets.filter(x => x === '解答').length, 4);
assert.equal(res1.exam.questions.length, 9);
assert.deepEqual(buckets, ['选择', '选择', '选择', '填空', '填空', '解答', '解答', '解答', '解答']);

// 2. Backward compatibility without typeCounts
const res2 = assembleManualExam({
  stage: 'senior',
  subjectKey: 'math',
  counts: { basic: 2, medium: 2, hard: 1 },
  d1Questions: mockD1Questions
});
assert.equal(res2.exam.questions.length, 5);

// 3. AI prompt extraction of explicit type counts
const res3 = await assembleAiExam({
  promptText: '高二数学期中考试，5道选择2道填空2道大题',
  fallbackStage: 'senior',
  fallbackSubjectKey: 'math',
  d1Questions: mockD1Questions
});
assert.deepEqual(res3.blueprint.typeCounts, { choice: 5, blank: 2, free: 2 });
assert.equal(res3.exam.questions.length, 9);

console.log('✅ Phase 2 Task 2 exam assembly tests passed:', {
  explicitTotal: res1.exam.questions.length,
  sections: res1.exam.sections.map(s => `${s.title}(${s.questionNos.length})`),
  aiTypeCounts: res3.blueprint.typeCounts
});
