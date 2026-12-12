import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import test from 'node:test';
import format from '../explanation-format.js';
import { normalizeQuestionItem } from '../import_gpt_json.mjs';

const legacy = format.SENIOR_GEO_MODULES.map(group => group.at(-1));
const related = format.GEO_RELATED_HEADING;
const body = '用图例辨清水流方向，再由材料中的地形起伏推断水流进入村落后如何汇集。'.repeat(4);
const make = (labels, ending = '地表径流与下渗；流域的补给与排水。') =>
  labels.map(label => label + '\n' + (label === related ? ending : body)).join('\n\n');
const normalize = (analysis, version, trial = true, type = '选择题') => normalizeQuestionItem({
  subject:'高中地理', stage:'senior', question_type:type, question_text:'根据材料，判断当地的水文过程。',
  answer: type === '选择题' ? 'A' : '河水经水闸进入水塘。',
  options: type === '选择题' ? ['A. 汇流','B. 蒸发','C. 凝华','D. 升华'] : [],
  explanation:analysis, explanation_version:version
}, 0, {}, '测试卷.json', trial);
const reasons = row => row._gateReasons || [];

test('existing six sections and mixed-version inputs retain their original content', () => {
  const old = make(legacy).replace('辨清', '辨清———').replaceAll('\n', '\r\n');
  const next = make([...legacy, related]);
  for (const [input, version] of [[old, 2], [old, undefined], [next, undefined], [next, 3], [next, '3']]) {
    const row = normalize(input, version);
    assert.deepEqual(reasons(row), []);
    assert.equal(row.analysis, input);
  }
  const comprehensive = [...legacy];
  comprehensive[3] = format.GEO_SCORING_HEADING;
  assert.deepEqual(reasons(normalize(make(comprehensive), 2, true, '综合题')), []);
  assert.deepEqual(reasons(normalize(make([...comprehensive,related]), 3, true, '综合题')), []);
});

test('the v3 final module must occur once, in order and with substantive content', () => {
  const seven = [...legacy, related];
  for (const trial of [false, true]) {
    for (const bad of [
      make(legacy),
      make(seven,''),
      make(seven,'**——**'),
      make([related,...legacy]),
      make([...seven,related]),
      make(seven)+'\n\n【自拟第八模块】\n正文',
      make(legacy)+'\n$\\text{【相关知识点】}$'
    ]) assert.ok(reasons(normalize(bad,3,trial)).length > 0);
  }
  assert.ok(reasons(normalize(make(seven),2)).length > 0);
  assert.ok(reasons(normalize(make(legacy),99)).length > 0);
  assert.ok(reasons(normalize(make(seven),3,true,'综合题')).length > 0);
});

test('the actual web renderer displays six or seven sections and leaves formula delimiters intact', () => {
  const app = fs.readFileSync(new URL('./prototype-archive/app.js', import.meta.url),'utf8');
  const start = app.indexOf('  function escapeHtml(');
  const end = app.indexOf('  function explanationForCanvas(',start);
  assert.ok(start>=0 && end>start);
  const render = vm.runInNewContext(app.slice(start,end)+'\nrenderQuestionExplanation', {window:{MingshiExplanation:format}});
  const math = '$130\\,\\mathrm{m}$';
  const fenced = '$\\text{【相关知识点】}$';
  const oldHtml = render(make(legacy)+'\n'+fenced);
  const newHtml = render(make([...legacy,related],'**比例尺**：'+math+'；'+fenced+' <img src=x>'));
  assert.equal((oldHtml.match(/<section /g)||[]).length,6);
  assert.equal((newHtml.match(/<section /g)||[]).length,7);
  assert.match(newHtml, /<h4[^>]*>相关知识点<\/h4>/);
  assert.ok(newHtml.includes(math) && newHtml.includes(fenced));
  assert.ok(newHtml.includes('<strong>比例尺</strong>') && newHtml.includes('&lt;img src=x&gt;'));
});
