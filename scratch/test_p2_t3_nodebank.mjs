import assert from 'node:assert/strict';
import { assembleManualExam } from '../exam-engine.mjs';

const d1Questions = [
  { q_id: 'nb_1', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '基础', question_type: '选择', stem_text: '题1', options_json: '["A","B"]', answer_text: 'A', analysis_text: '完整解析文本1234567890' },
  { q_id: 'nb_2', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '中等', question_type: '解答', stem_text: '题2', options_json: '[]', answer_text: '2', analysis_text: '完整解析文本1234567890' },
  { q_id: 'nb_3', stage: 'senior', subject_key: 'math', manual_node_id: 'senior_math_c1_i1', difficulty: '压轴', question_type: '证明', stem_text: '题3', options_json: '[]', answer_text: '证毕', analysis_text: '完整解析文本1234567890' }
];

const res = assembleManualExam({
  stage: 'senior',
  subjectKey: 'math',
  selectedNodeIds: ['senior_math_c1_i1'],
  selectedQuestionIds: ['nb_2', 'nb_1'],
  exactSelectedOnly: true,
  d1Questions
});
assert.equal(res.exam.questions.length, 2);
assert.deepEqual(res.exam.questions.map(q => q.qId), ['nb_1', 'nb_2']); // 选择 before 解答
console.log('✅ Phase 2 Task 3 exactSelectedOnly assembly passed:', res.exam.questions.map(q => q.qId));
