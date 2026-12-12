import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { buildDeepStudyDigest } from '../art-sprint-engine.mjs';
import { hydrateBankQuestionFull } from '../art-light-table.mjs';
import { JUNIOR_MATH_PEP_NODES, JUNIOR_RELATED_KNOWLEDGE_LABEL } from '../junior-math-catalog.mjs';
import { EQUATION_SAMPLE } from '../scripts/junior-math-equation-sample.mjs';
import { compile as compileStemPack } from '../scripts/stem-and-warmup-pack/compile.mjs';
import { compilePack as compileArtPack } from '../scripts/art-foundation-pack/build.mjs';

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

test('高中物理 80 道基础题的过程 SVG 均在规范步骤渲染且保留无障碍描述', async () => {
  const rows = (await compileStemPack()).filter(row => row.q_id.startsWith('stem_warmup_v1_q_phys_'));
  assert.equal(rows.length, 80);
  for (const row of rows) {
    const expected = JSON.parse(row.junior_study_json).figures[0];
    const html = render(hydrateBankQuestionFull(row));
    assert.match(html, /data-structured-study="senior_physics"/);
    assert.match(html, /<h5>规范步骤<\/h5><figure/);
    assert.ok(html.includes(`alt="${escapeHtml(expected.alt)}"`), row.q_id);
    assert.equal(decodeURIComponent(/src="data:image\/svg\+xml,([^"]+)"/.exec(html)?.[1]), expected.svg, row.q_id);
  }
});

test('艺考基础题 130 幅过程 SVG 通过解析组件渲染，拒绝脚本和外部图片', async () => {
  const rows = await compileArtPack(['math', 'geo']);
  assert.equal(rows.length, 130);
  const { renderProcessFigure } = window.MingshiV2NineDimensions;
  for (const { item } of rows) {
    const html = renderProcessFigure({ svg: item.process_svg, alt: item.topic });
    assert.equal(decodeURIComponent(/src="data:image\/svg\+xml,([^"]+)"/.exec(html)?.[1]), item.process_svg, item.q_id);
  }
  for (const svg of ['<svg><script>alert(1)</script></svg>', '<svg><image href="https://example.test/x"/></svg>']) {
    assert.equal(renderProcessFigure({ svg }), '');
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
  assert.deepEqual([...html.matchAll(/data-study-dimension="(\d)" open/g)].map(m=>Number(m[1])),[2,5]);
  assert.match(html,/题意与步骤[\s\S]*方法与易错点[\s\S]*多解与变式[\s\S]*全部展开/);
  assert.equal([...render({deepStudy:{sections}},{print:true}).matchAll(/data-study-dimension="\d" open/g)].length,9);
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
