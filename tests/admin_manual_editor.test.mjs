import { test } from 'node:test';
import assert from 'node:assert/strict';
import { insertSymbol, proposeTeachingNotes, splitPastedQuestion } from '../frontend/components/admin-manual-question.js';
import { splitManualMath } from '../public/shared/manual-question.mjs';

test('Word 全角序号、多选乱序、行内选项、分步解析', () => {
  const parsed = splitPastedQuestion('1. 选择与 $\\frac{1}{2}$ 相等的数（ ）\r\nＡ．0.5  Ｂ．0.3 Ｃ．1/2  Ｄ．1.5\r\n【答案】Ｃ、Ａ【解析】第一步：约分。\n第二步：复核。', 'single');
  assert.deepEqual(parsed, { type: 'multiple', stem: '1. 选择与 $\\frac{1}{2}$ 相等的数（ ）',
    options: ['0.5', '0.3', '1/2', '1.5'], answers: ['A', 'C'], analysis: '第一步：约分。\n第二步：复核。' });
  assert.deepEqual(splitPastedQuestion('A. point A. 1 B. 2 C. 3 D. 4 E. 5 F. 6\n参考答案：F\n详解：理由', 'blank').options,
    ['1', '2', '3', '4', '5', '6']);
});

test('保留解答题原文与数学区间，按分号拆分多空', () => {
  const parsed = splitPastedQuestion('填空：___ 和 ___\n答案：[0,1]；$\\sqrt{2}$\n解析：代入。', 'single');
  assert.equal(parsed.type, 'blank');
  assert.deepEqual(parsed.answers, ['[0,1]', '$\\sqrt{2}$']);
  const solution = splitPastedQuestion('证明 A. 是第一个标记\n【参考答案】见过程\n【详解】第一段【解析】第二段', 'solution');
  assert.deepEqual(solution, { type: 'solution', stem: '证明 A. 是第一个标记', options: [],
    answers: ['见过程'], analysis: '第一段\n第二段' });
});

test('公式插入以选中内容为分子，光标落入分母；在已有公式内不嵌套定界符', () => {
  const inserted = insertSymbol('求x的值', 1, 2, '\\frac{}{}');
  assert.equal(inserted.text, '求$\\frac{x}{}$的值');
  assert.equal(inserted.text.slice(inserted.cursor), '}$的值');
  assert.equal(insertSymbol('$$a+b$$', 4, 5, '\\sqrt{}').text, '$$a+\\sqrt{b}$$');
  assert.equal(insertSymbol('$x$', 2, 2, '\\le ').text, '$x\\le $');
  const empty = insertSymbol('', 0, 0, '\\sqrt{}');
  assert.equal(empty.text.slice(empty.cursor), '}$');
});

test('讲义初稿依据题干和推导，避免截断公式', () => {
  const notes = proposeTeachingNotes('化简 $\\frac{x^2-1}{x-1}$', '先分解分子，再约分。');
  assert.match(notes.knowledge, /\\frac/);
  assert.match(notes.guide, /分母/);
  assert.match(notes.pitfall, /排除/);
  for (const text of Object.values(notes)) assert.ok(splitManualMath(text).every(part => !part.error));
});

test('智能识别区分两空、坐标、集合与区间，草拟以本题要求为准',()=>{
  const split=s=>splitPastedQuestion('填空___【答案】'+s,'single').answers;
  assert.deepEqual(split('2，4'),['2','4']);
  assert.deepEqual(split('(2,4)；[1,3)；{1,2}'),['(2,4)','[1,3)','{1,2}']);
  assert.match(proposeTeachingNotes('求导数 $\\frac1x$','').knowledge,/导数/);
  assert.match(proposeTeachingNotes('集合 $x>2$','分母').knowledge,/集合/);
});
