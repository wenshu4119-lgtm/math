import assert from 'node:assert/strict';
import test from 'node:test';
import { normalizeQuestionItem } from '../import_gpt_json.mjs';
import { computeSemanticSignature, computeTextHash } from '../question-ingestor.mjs';

const stem = '【完整材料】某沙地出现风蚀。\n【题干】第30D题　（1）比较两地风速。\n（2）选择合适措施。\nA．植树 B．灌溉 C．留茬 D．硬化\n（3）说明学生可以参与的活动。';
const item = { subject: '高中地理', question_type: '综合题', question_text: stem, options: [], answer: '（1）风速较大。\n（2）AC。\n（3）调查风蚀。' };
const normalize = (q, trial = false, meta = {}) => normalizeQuestionItem(q, 0, meta, '试卷.json', trial);

test('a multiple-choice subtask and subsequent prompt stay inside the geography stem', () => {
  for (const trial of [false, true]) {
    const result = normalize(item, trial);
    assert.equal(result.stem, stem);
    assert.deepEqual(result.options, []);
    assert.equal(result.questionType, '解答');
    assert.equal(result.textHash, computeTextHash(stem));
    assert.equal(result.semanticSig, computeSemanticSignature(stem));
  }
});

test('paper metadata and inferred multipart geography questions get the same protection', () => {
  const q = { ...item, subject: undefined, question_type: undefined };
  const result = normalize(q, false, { subject: '高中地理' });
  assert.equal(result.stem, stem);
  assert.deepEqual(result.options, []);
  assert.equal(result.questionType, '解答');
});

test('a whole-question geography choice can still supply embedded options without duplicating them', () => {
  const question = '选出正确的防风措施（　）。';
  const options = ['A. 植树', 'B. 硬化', 'C. 开垦', 'D. 采砂'];
  for (const declaredType of ['多项选择题', undefined]) {
    const result = normalize({ ...item, question_type: declaredType, question_text: [question, ...options].join('\n'), answer: 'A' });
    assert.equal(result.stem, question);
    assert.deepEqual(result.options, options);
    assert.equal(result.questionType, '选择');
  }
  const structured = normalize({ ...item, question_type: '单选题', question_text: question, options, answer: 'A' });
  assert.deepEqual(structured.options, options);
  const combination = normalize({ ...item, question_type: '', question_text: '（1）降低风速；（2）固定流沙。其正确组合是（　）。', options, answer:'A' });
  assert.equal(combination.questionType, '选择');
});

test('other subjects keep their existing embedded-option normalization', () => {
  const result = normalize({ ...item, subject: '高中历史' });
  assert.equal(result.options.length, 4);
  assert.ok(result.stem.endsWith('选择合适措施。'));
});
