import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildDeepStudyDigest } from '../art-sprint-engine.mjs';
import { hydrateBankQuestionFull } from '../art-light-table.mjs';
import { JUNIOR_MATH_PEP_NODES, JUNIOR_RELATED_KNOWLEDGE_LABEL } from '../junior-math-catalog.mjs';
import { EQUATION_SAMPLE } from '../scripts/junior-math-equation-sample.mjs';

const source = readFileSync(new URL('../frontend/components/nine-dimensions.js', import.meta.url), 'utf8');
const escapeHtml = value => String(value ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const window = { MingshiV2Api: { escapeHtml } };
vm.runInNewContext(source, { window });
const { render } = window.MingshiV2NineDimensions;

test('初中数学展示 4+2 实战解析（4大核心展开 + 2个默认折叠抽屉，打印态全展开）', () => {
  for (const question of EQUATION_SAMPLE) {
    const study = { deepStudy: buildDeepStudyDigest(question) };
    const html = render(study);
    assert.match(html, /data-practical-explanation="junior_math"/);
    assert.deepEqual([...html.matchAll(/data-practical-module="(\d)"/g)].map(match => Number(match[1])), [1, 2, 3, 4]);
    assert.match(html, /P93/);
    assert.match(html, /\\frac/);
    assert.match(html, /<svg\b[\s\S]*<\/svg>/);
    assert.match(html, /<details class="jm-drawer jm-drawer-variant" data-practical-drawer="variant">/);
    assert.match(html, /<details class="jm-variant-reveal">/);
    assert.match(html, /核对答案与过程/);
    assert.match(html, /<details class="jm-drawer jm-drawer-links" data-practical-drawer="links">/);

    const printHtml = render(study, { print: true });
    assert.match(printHtml, /<details class="jm-drawer jm-drawer-variant" data-practical-drawer="variant" open>/);
    assert.match(printHtml, /<details class="jm-variant-reveal" open>/);
  }
});

test('非初中数学保留九维完整展示兼容', () => {
  const sections = Array.from({ length: 9 }, (_, i) => ({
    dimension: i + 1,
    heading: `第${i + 1}维 标题${i + 1}`,
    body: `内容${i + 1}`,
    ...(i === 8 ? { isMasterNote: true } : {})
  }));
  const html = render({ deepStudy: { kind: 'math_9dim', sections } });
  assert.deepEqual([...html.matchAll(/data-study-dimension="(\d)"/g)].map(match => Number(match[1])), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  assert.match(html, /<details[^>]*data-study-dimension="9">/);
  assert.match(render({ deepStudy: { kind: 'math_9dim', sections } }, { print: true }), /<details[^>]*data-study-dimension="9" open>/);
});

test('历史题库只统一已核验跨学段关系的显示名称，保留题目和章节内关联', () => {
  const original = EQUATION_SAMPLE[0];
  const study = JSON.parse(original.math_study_json);
  const chapterLink = study.dim8_graphAndVariants.relatedNodes[0];
  const authored = JUNIOR_MATH_PEP_NODES.get(original.manual_node_id).relatedNodes[0];
  study.dim8_graphAndVariants.relatedNodes.push({ ...authored, relationType: '旧版关联', chapterTitle: '旧版标题' });
  const output = hydrateBankQuestionFull({ ...original, math_study_json: JSON.stringify(study) });
  assert.equal(output.stem, original.stem_text);
  assert.deepEqual(output.mathStudy.dim8_graphAndVariants.relatedNodes[0], chapterLink);
  assert.deepEqual(output.mathStudy.dim8_graphAndVariants.relatedNodes.at(-1), authored);
  assert.match(render(output), new RegExp(JUNIOR_RELATED_KNOWLEDGE_LABEL));
  assert.doesNotMatch(render(output), /旧版关联|旧版标题/);
});

test('被学习范围拦截的关联入口保留解析，允许跳转时关闭讲义弹层', () => {
  const question = hydrateBankQuestionFull(EQUATION_SAMPLE[0]);
  const document = { addEventListener(type, handler) { if (type === 'click') this.onClick = handler; } };
  const requests = [];
  const warnings = [];
  let allowed = false;
  let closed = 0;
  const other = { MingshiV2Api: { escapeHtml }, MingshiV2App: { toast: message => warnings.push(message) },
    MingshiV2Store: { getState: () => ({ stage: 'senior' }) }, MingshiV2Modules: { ModuleQbank: {
      jumpToNode(input) { requests.push(input); return allowed; }
    } } };
  vm.runInNewContext(source, { window: other, document });
  other.MingshiV2NineDimensions.render(question);
  const targetId = 'senior_math_c12_i1';
  const chip = {
    dataset: { practicalJumpNode: targetId, practicalJumpStage: 'art_culture', practicalJumpSubject: 'math' },
    closest: selector => selector === '[role="dialog"]' ? { querySelector: () => ({ click: () => { closed++; } }) } : null
  };
  const click = () => document.onClick({ target: { closest: () => chip } });
  click();
  assert.equal(closed, 0);
  assert.equal(warnings.length, 1);
  allowed = true;
  click();
  assert.equal(closed, 1);
  assert.deepEqual(requests.map(request => [request.nodeId, request.stage, request.subjectKey]), [[targetId, 'senior', 'math'], [targetId, 'senior', 'math']]);
});
