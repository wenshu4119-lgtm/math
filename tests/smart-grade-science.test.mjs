import test from 'node:test';
import assert from 'node:assert/strict';
import { gradeScienceAnswer, normalizeScienceAnswer } from '../public/shared/smart-grade-science.mjs';

const physics = { subject: 'physics', stepByStep: [
  { step_title: '求速度', action: '根据公式 $v=s/t$。', pitfall: '不要写成 $v=t/s$。' },
  { step_title: '代入', action: String.raw`将位移和时间代入，$10÷2=5$，故 $v=5\,\mathrm{m/s}$。` }
] };

test('science grading accepts key expressions and the final without punctuation or connective prose', () => {
  const expected = String.raw`先算平均速度 $v=s/t$，因此 $v=5\,\mathrm{m/s}$。`;
  for (const answer of ['v=s/t v=5m/s', 'ｖ＝ｓ÷ｔ\nv=5 m/s', 'v=s/t　10/2=5，v=5m/s', 'v=s/t; v=5m/s', 'v=5m/s', '5m/s']) {
    assert.equal(gradeScienceAnswer(answer, expected, physics)?.correct, true, answer);
  }
});

test('the final result does not excuse a wrong formula, arithmetic step, unit, or conflicting final', () => {
  for (const answer of ['v=t/s v=5m/s', '10/2=4 v=5m/s', '10/2=4=5 v=5m/s', 'v=5km/s',
    'v=5m/s v=6m/s', 'v=6m/s v=5m/s', 'v=5m/s不是正确答案', 'v=50m/s', 'v=-5m/s', 'v=5m/s v=5',
    'v=5m/s v=99 k m', 'v=10/2=4=5m/s']) {
    const result = gradeScienceAnswer(answer, 'v=5m/s', physics);
    assert.equal(result.correct, false, answer);
    assert.ok(result.missingPoints.includes('v=5m/s'), answer);
  }
});

test('verified arithmetic chains and scientific unit powers can substantiate the final', () => {
  assert.equal(gradeScienceAnswer('v=10/2=5m/s', 'v=5m/s', physics).correct, true);
  assert.equal(gradeScienceAnswer('a=(10-2)/2=4m·s⁻²', 'a=4m/s²', physics).correct, true);
  assert.equal(gradeScienceAnswer('3+4=7 7', '7', { subject: 'math' }).correct, true);
  const context = { ...physics, stepByStep: [...physics.stepByStep, { action: '前一段的速度 $v=4m/s$。' }] };
  assert.equal(gradeScienceAnswer('v=4m/s v=5m/s', 'v=5m/s', context).correct, true);
  assert.equal(gradeScienceAnswer('v=5m/s v=4m/s', 'v=5m/s', context).correct, false);
});

test('restricts legacy unit omission to single junior math values', () => {
  const options = { subject: 'math', allowUnitless: true };
  assert.equal(gradeScienceAnswer('2', 'x=2米', options).correct, true);
  assert.equal(gradeScienceAnswer('2', '2件', options).correct, true);
  assert.equal(gradeScienceAnswer('2cm', 'x=2米', options).correct, false);
  assert.equal(gradeScienceAnswer('30', '∠A=30°', options).correct, false);
  assert.equal(gradeScienceAnswer('s=2', 's=2m', physics).correct, false);
});

test('signs, decimals, grouping, units, and the identities of variables remain significant', () => {
  for (const [answer, expected] of [['x=-2', 'x=2'], ['x=22', 'x=2.2'], ['x=3 .4', 'x=3.4'], ['x>2', 'x≥2'],
    ['(0,1]', '[0,1]'], ['1,2', '12'], ['y=2', 'x=2'], ['x=2 x=3', 'x=2'], ['v=2m/s', 'v=2m/s²'],
    ['v=2m/s2', 'v=2m/s²']]) {
    const result = gradeScienceAnswer(answer, expected, { subject: 'math' });
    assert.equal(result?.correct, false, answer + ' versus ' + expected);
    assert.notEqual(normalizeScienceAnswer(answer, { subject: 'math' }), normalizeScienceAnswer(expected, { subject: 'math' }));
  }
});

test('scientific equivalents handle LaTeX, Unicode superscripts, roots and inequality operators', () => {
  for (const [answer, expected] of [
    ['ｘ＞＝２', 'x≥2'], ['x≤2', 'x\\leq 2'], ['2≥x', 'x≤2'], ['x=√2', 'x=\\sqrt{2}'], ['x=根号2', 'x=sqrt(2)'],
    ['x²=4', 'x^2=4'], ['x=0.5', 'x=\\frac{1}{2}'], ['x=2×10⁻³', 'x=0.002'],
    ['a=2m/s²', 'a=2m/s^2'], ['x_1≤α', String.raw`${'{'}x}_{1}\le \alpha$`]
  ]) {
    assert.equal(gradeScienceAnswer(answer, expected, { subject: 'math' })?.correct, true, answer + ' versus ' + expected);
  }
  const options = { subject: 'math' };
  assert.equal(normalizeScienceAnswer('N^*', options), normalizeScienceAnswer(String.raw`\mathbb{N}^{*}`, options));
});

test('several independent results remain mandatory', () => {
  const opts = { subject: 'math' };
  assert.equal(gradeScienceAnswer('x=2\ny=3', 'x=2，y=3', opts).correct, true);
  assert.equal(gradeScienceAnswer('x=2 y=3', 'x=2，y=3', opts).correct, true);
  assert.equal(gradeScienceAnswer('x=2 y=30', 'x=2，y=3', opts).correct, false);
  assert.equal(gradeScienceAnswer('x=2', 'x=2 或 x=-2', opts).correct, false);
  assert.equal(gradeScienceAnswer('x=2 x=-2', 'x=2 或 x=-2', opts).correct, true);
  assert.equal(gradeScienceAnswer('2', '2，2', opts).correct, false);
  assert.equal(gradeScienceAnswer('2 2', '2，2', opts).correct, true);
  assert.equal(gradeScienceAnswer('位移向东4m 平均速度向东1m/s', '位移向东4m，平均速度向东1m/s。', physics).correct, true);
  assert.equal(gradeScienceAnswer('位移向东1m/s 平均速度向东4m', '位移向东4m，平均速度向东1m/s。', physics).correct, false);
  assert.deepEqual(gradeScienceAnswer('x=2', 'x=2，y=3', opts).missingPoints, ['y=3']);
});

test('chemistry keeps element case, formula coefficients, and ion charges', () => {
  const opts = { subject: 'chemistry' };
  assert.equal(gradeScienceAnswer('２Ｈ₂＋Ｏ₂→２Ｈ₂Ｏ', '2H2+O2->2H2O', opts).correct, true);
  assert.equal(gradeScienceAnswer('CO', 'Co', opts).correct, false);
  assert.equal(gradeScienceAnswer('Al2O3', 'Al₂O₃', opts).correct, true);
  assert.equal(gradeScienceAnswer('Al2O3', 'Al3O2', opts).correct, false);
  assert.notEqual(normalizeScienceAnswer('Fe²⁺', opts), normalizeScienceAnswer('Fe³⁺', opts));
});

test('a prose-only reference is delegated to the common key-point grader', () => {
  assert.equal(gradeScienceAnswer('甲是原核细胞乙是真核细胞', '甲是原核细胞，乙是真核细胞。', { subject: 'biology' }), null);
  assert.equal(gradeScienceAnswer('aa', 'Aa', { subject: 'biology' }).correct, false);
});
