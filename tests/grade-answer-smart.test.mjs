
import assert from 'node:assert/strict';
import test from 'node:test';

import { gradeAnswerSmart, gradeSmartFields, SMART_PASS_HINT } from '../public/shared/grade-answer-smart.mjs';

test('知识背诵第 6、9 卡各空容许输入法差异，保留幂、乘法和集合关系的区别', () => {
  const options = { subject: 'math', questionType: '填空' };
  const subset = '$A\\subseteq B$';
  const keys = ['${2}^{n}$', '${2}^{n}-1$'];
  for (const input of ['A⊆B', '　Ａ ⊆ Ｂ ', 'A\\subseteq B']) {
    assert.equal(gradeSmartFields(['子集', input], ['子集', subset], options).correct, true, input);
  }
  for (const input of ['A∈B', 'B⊆A', 'A⊊B', 'A⊂B', 'A\\subsetneq B', 'a⊆B']) {
    const grade = gradeAnswerSmart(input, subset, options);
    assert.equal(grade.correct, false, input);
    assert.ok(!grade.pendingReview, input);
  }
  for (const pair of [['2^n', '2^n-1'], ['２　＾ ｎ', ' 2＾n—1 '], ['2ⁿ', '２ⁿ － １'], ['2 ^ { n }', '{ 2 } ^ { n } − 1']]) {
    assert.equal(gradeSmartFields(pair, keys, options).correct, true, pair.join(','));
  }
  for (const [actual, key] of [['2n', keys[0]], ['２ｎ—１', keys[1]]]) {
    const grade = gradeAnswerSmart(actual, key, options);
    assert.equal(grade.correct, false);
    assert.match(grade.feedback, /乘以.*次方.*2\^n/u);
  }
  for (const [actual, key] of [['2ⁿ', '2n'], ['2^n', '2n'], ['2^(n-1)', keys[1]], ['2^n+1', keys[1]], ['1 2', '12']]) {
    assert.equal(gradeAnswerSmart(actual, key, options).correct, false, actual);
  }
  for (const [actual, key] of [['x ∈ A', '$x\\in A$'], ['x ≠ y', '$x\\ne y$'], ['√x', '$\\sqrt{x}$']]) {
    assert.equal(gradeAnswerSmart(actual, key, options).correct, true, actual);
  }
});

test('背诵与文科比较忽略中英文标点、漏写逗号和空格换行', () => {
  const expected = '先天下之忧而忧，后天下之乐而乐。';
  for (const answer of [
    '先天下之忧而忧后天下之乐而乐', '先天下之忧而忧,后天下之乐而乐。', '先天下之忧而忧　 后天下之乐而乐',
    '先天下之忧而忧\n后天下之乐而乐', '“先天下之忧而忧”【后天下之乐而乐】'
  ]) {
    const result = gradeAnswerSmart(answer, expected, { subject: 'cn' });
    assert.equal(result.correct, true, answer);
    assert.equal(result.feedback, SMART_PASS_HINT);
  }
  assert.equal(gradeAnswerSmart(expected, expected, { subject: 'cn' }).method, 'exact');
});

test('标点专项须按题意保留标点与全半角', () => {
  const options = { subject: 'cn', questionType: '标点符号专项辨析' };
  assert.equal(gradeAnswerSmart('清清楚楚', '清清，楚楚', options).correct, false);
  assert.equal(gradeAnswerSmart('清清,楚楚', '清清，楚楚', options).correct, false);
  assert.equal(gradeAnswerSmart('　，  ', '，', { prompt: '填入恰当的标点符号' }).correct, true);
  assert.equal(gradeAnswerSmart('。', '，', { prompt: '填入恰当的标点符号' }).correct, false);
});

test('文综合并或调整要点顺序并省略连接词，至少覆盖 80%', () => {
  const expected = '答：首先扩大对外开放；其次完善基础设施；包括增加就业岗位；因此改善民生福祉；此外促进产业升级。';
  const options = { subject: 'politics', questionType: '简答' };
  const four = gradeAnswerSmart('促进产业升级增加就业岗位 改善民生福祉扩大对外开放', expected, options);
  assert.equal(four.correct, true);
  assert.equal(four.method, 'key_points');
  const three = gradeAnswerSmart('改善民生福祉，增加就业岗位，促进产业升级', expected, options);
  assert.equal(three.correct, false);
  assert.deepEqual(three.missing, ['扩大对外开放', '完善基础设施']);
  assert.match(three.feedback, /完善基础设施/);
  assert.equal(gradeAnswerSmart('不扩大对外开放，完善基础设施，增加就业岗位，改善民生福祉，促进产业升级', expected, options).correct, false);
});

test('短句和填空要求完整核心内容，指定依次填空时保留顺序', () => {
  assert.equal(gradeAnswerSmart('赤壁之战', '赤壁之战，奠定三国鼎立基础。', { subject: 'hist', questionType: '填空' }).correct, false);
  assert.equal(gradeAnswerSmart('奠定三国鼎立基础赤壁之战', '赤壁之战，奠定三国鼎立基础。', { subject: 'hist', questionType: '填空' }).correct, false);
  assert.equal(gradeAnswerSmart('赤壁之战奠定三国鼎立基础', '赤壁之战，奠定三国鼎立基础。', { subject: 'hist', ordered: true }).correct, true);
  assert.equal(gradeAnswerSmart('奠定三国鼎立基础赤壁之战', '赤壁之战，奠定三国鼎立基础。', { subject: 'hist', ordered: true }).correct, false);
  assert.match(gradeSmartFields(['赤壁之战', '错误答案'], ['赤壁之战', '三国鼎立'], { subject: 'hist' }).feedback, /第 2 空.*三国鼎立/);
  assert.equal(gradeSmartFields(['赤壁之战'], ['赤壁之战', '三国鼎立']).correct, false);
});

test('文科提取有编号的得分点，兼容短句常见表述并核验谓语和否定', () => {
  const rubric = '①加快交通建设，完善路网②增加就业机会③提升生产效率④促进对外开放⑤改善居民生活';
  const given = '答首先促进对外开放；然后提高了生产效率；改善居民生活增加就业机会';
  const options = { subject: 'geo', questionType: '简答' };
  assert.equal(gradeAnswerSmart(given, rubric, options).correct, true);
  assert.equal(gradeAnswerSmart(given.replace('然后提高了', '并未有效提高'), rubric, options).correct, false);
  const short = '赤壁之战奠定了三国鼎立的基础';
  assert.equal(gradeAnswerSmart('由此可见赤壁之战奠定三国鼎立基础', short, { subject: 'hist' }).correct, true);
  assert.equal(gradeAnswerSmart('赤壁之战三国鼎立基础', short, { subject: 'hist' }).correct, false);
  assert.equal(gradeAnswerSmart('三国鼎立奠定赤壁之战基础', short, { subject: 'hist' }).correct, false);
  assert.equal(gradeAnswerSmart('选择方案②弃用方案①', '选择方案①，弃用方案②', options).correct, false);
});

test('英语兼容空格与撇号字形，保留缩写、大小写和固定搭配', () => {
  const options = { subject: 'en', questionType: '填空' };
  for (const value of ["I don’t,  take part in it!", "I don't take\tpart in it"]) {
    assert.equal(gradeAnswerSmart(value, "I don't take part in it.", options).correct, true, value);
  }
  assert.equal(gradeAnswerSmart('I dont take part in it', "I don't take part in it.", options).correct, false);
  assert.equal(gradeAnswerSmart('US', 'us', options).correct, false);
  assert.equal(gradeAnswerSmart('were', 'we’re', options).correct, false);
  assert.equal(gradeAnswerSmart("we're", 'we’re', options).correct, true);
  assert.equal(gradeAnswerSmart('students', 'students’', options).correct, false);
  assert.equal(gradeAnswerSmart('WORD', 'word', { ...options, ignoreCase: true }).correct, true);
  assert.deepEqual(gradeAnswerSmart("I don't take prat in it", "I don't take part in it.", options).missing, ['part']);
  assert.equal(gradeAnswerSmart('take in part', 'take part in', options).correct, false);
  assert.equal(gradeAnswerSmart('alot of', 'a lot of', options).correct, false);
});

test('物理依据标准答案和分步 JSON 接受关键公式和正确结论，报告错误步骤', () => {
  const expected = '由题意可知，v=v0+at，代入计算得到 v=2+3=5m/s，因此 v=5m/s。';
  const detailAnalysis = JSON.stringify({ step_by_step: [
    { step_title: '公式', action: '使用 v=v0+at。', pitfall: '不能把加号写成减号。' },
    { step_title: '代入', action: '得到 v=2+3=5m/s。' }
  ] });
  const options = { subject: 'phys', detailAnalysis };
  for (const value of ['v=v0+at，v=5m/s', 'v=v0+at v=5m/s', 'v=v0+at\nv=5m/s', 'v=5m/s']) {
    assert.equal(gradeAnswerSmart(value, expected, options).correct, true, value);
  }
  for (const value of ['v=5m/s v=6m/s', 'v=6m/s', 'v=v0-at v=5m/s', 'v=5m']) {
    const result = gradeAnswerSmart(value, expected, options);
    assert.equal(result.correct, false, value);
    assert.ok(result.missing.length || result.feedback.includes('步骤'));
  }
});

test('理科符号归一化保留负号、科学量纲、化学下标和数学幂', () => {
  const math = { subject: 'math' };
  for (const [given, expected] of [['４*２', '4×2'], ['8/2', '８÷２'], ['x<=2', 'x≤2'], ['x>=2', 'x≥2'], ['√(2)', '√2']]) {
    assert.equal(gradeAnswerSmart(given, expected, math).correct, true, given);
  }
  for (const [given, expected, options] of [
    ['15', '-15', math], ['314', '3.14', {}], ['3.14', '-3.14', { subject: 'geo' }],
    ['x2', 'x²', { ...math, juniorMath: true }], ['CO', 'Co', { subject: 'chem' }],
    ['x>2', 'x≥2', math]
  ]) assert.equal(gradeAnswerSmart(given, expected, options).correct, false, given + ' / ' + expected);
});

test('理科漏写公式间逗号仍可过关，明确要求过程时核验关键步骤', () => {
  const answer = '先代入速度公式 v=v0+at，因此 v=5m/s。';
  const options = { subject: 'phys', prompt: '写出关键计算过程。' };
  for (const given of ['（v=v0+at） v=5m/s', 'v=v0+atv=5m/s', 'v=v0+at，v=5m/s']) {
    assert.equal(gradeAnswerSmart(given, answer, options).correct, true, given);
  }
  const result = gradeAnswerSmart('v=5m/s', answer, options);
  assert.equal(result.correct, false);
  assert.match(result.feedback, /关键步骤/);
  assert.equal(gradeAnswerSmart('v=v0-atv=5m/s', answer, options).correct, false);
  assert.equal(gradeAnswerSmart('（3.14）', '3.14', { subject: 'math' }).correct, true);
  assert.equal(gradeAnswerSmart('（2+3）*4', '2+3*4', { subject: 'math' }).correct, false);
  assert.equal(gradeAnswerSmart('【（H₂O）】', 'H2O', { subject: 'chemistry' }).correct, true);
  assert.equal(gradeAnswerSmart('PH', 'pH', { subject: 'chemistry' }).correct, false);
});

test('选项兼容全角、顺序与分隔符，拒绝重复或无效选项', () => {
  const options = { choice: true, maxChoice: 'D' };
  assert.deepEqual(gradeAnswerSmart('Ｂ、a', 'AB', options).missing, []);
  assert.equal(gradeAnswerSmart('Ｂ、a', 'AB', options).correct, true);
  assert.equal(gradeAnswerSmart('ABA', 'AB', options).correct, false);
  assert.equal(gradeAnswerSmart('ABE', 'AB', options).correct, false);
});

test('阶乘、变量大小写在理科、初中兼容与填空入口均不可丢失', () => {
  for (const [given, expected] of [['5', '5!'], ['5!', '5'], ['x', 'x!'], ['A', 'a'],
    ['X=2', 'x=2'], ['X²=4', 'x²=4'], ['Δ', 'δ'], ['n=5!', 'n=5'], ['A+1', 'a+1']]) {
    for (const juniorMath of [true, false]) {
      assert.equal(gradeAnswerSmart(given, expected, { subject: 'math', juniorMath }).correct, false, given + ' versus ' + expected);
    }
  }
  assert.equal(gradeAnswerSmart('５！', '5!', { subject: 'math' }).correct, true);
});

test('单空与多空都要求完整、按序且没有额外内容，主观题保留覆盖率', () => {
  const points = ['扩大对外开放','完善基础设施','增加就业岗位','改善民生福祉','促进产业升级'];
  const four = points.slice(0, 4).join('；');
  const all = points.join('；');
  for (const questionType of ['填空','fill','fill_blank','默写','cloze','blank']) {
    const options = { subject: 'hist', questionType };
    for (const invalid of [four, all + '；无关内容', points.slice().reverse().join('；')]) {
      assert.equal(gradeAnswerSmart(invalid, all, options).correct, false, questionType + ': ' + invalid);
    }
    assert.equal(gradeAnswerSmart(points.join('，'), all, options).correct, true);
  }
  assert.equal(gradeSmartFields([four], [all], { questionType: '简答' }).correct, false);
  assert.equal(gradeSmartFields(points.slice().reverse(), points).correct, false);
  assert.equal(gradeSmartFields([...points, '多余'], points).correct, false);
  assert.equal(gradeAnswerSmart(four, all, { questionType: '主观题' }).correct, true);
  assert.equal(gradeAnswerSmart(four, all).correct, false);
});

test('过程题只有结论时待评，错误步骤和无关算式不能骗过核验', () => {
  const opts = { subject: 'math', requireSteps: true };
  for (const grade of [
    gradeAnswerSmart('4', '4', opts),
    gradeAnswerSmart('４', '4', { subject: 'math', prompt: '写出计算过程。' }),
    gradeAnswerSmart('4', '4', { ...opts, stepByStep: [{ action: '因此结果为4' }] }),
    gradeAnswerSmart('1+1=2；4', '4', opts),
    gradeSmartFields(['4'], ['4'], opts)
  ]) {
    assert.equal(grade.correct, false);
    assert.equal(grade.pendingReview, true);
    assert.equal(grade.conclusionCorrect, true);
    assert.match(grade.feedback, /结论正确、过程待评/);
  }
  assert.equal(gradeAnswerSmart('2+2=4', '4', opts).correct, true);
  assert.equal(gradeAnswerSmart('4', '4', { subject: 'math', prompt: '无需写出计算过程。' }).correct, true);
  for (const wrong of ['5', '2+3=4', '2+3=6；4']) {
    const grade = gradeAnswerSmart(wrong, '4', opts);
    assert.equal(grade.correct, false);
    assert.notEqual(grade.pendingReview, true);
  }
});

test('精品原始 Word 数组集合、分数区间、链式不等式逐一等价，保留所有边界', () => {
  const opts = {subject:'math',questionType:'fill_blank'};
  const set = '\\left \\{ \\begin{array}{l} 1,2 \\end{array} \\right \\}';
  const interval = '\\frac { 1 } { 2 }\\lt a\\le 1';
  for (const x of ['{1,2}', '{2,1}', 'A={２，１}', '{2,2/2}']) assert.equal(gradeAnswerSmart(x,set,opts).correct,true,x);
  for (const x of ['1,2','(1,2)','{1,2,3}','{-1,2}']) assert.equal(gradeAnswerSmart(x,set,opts).correct,false,x);
  for (const x of ['(1/2,1]','(0.5,1]','1/2<a≤1','1>=a>0.50','a∈(.5,1]']) assert.equal(gradeAnswerSmart(x,interval,opts).correct,true,x);
  for (const x of ['[0.5,1]','[0.5,1)','(0.5,1)','(0.500000000000000001,1]','0.5≤a≤1','1/2<b≤1','1/2<a≤1 或 a=3','(1/0,1]'])
    assert.equal(gradeAnswerSmart(x,interval,opts).correct,false,x);
  assert.equal(gradeAnswerSmart('a∈\\unknown{abc}',interval,opts).pendingReview,true);
  assert.equal(gradeAnswerSmart('1/2<a≤1',interval,{...opts,requireSteps:true}).pendingReview,true);
});
