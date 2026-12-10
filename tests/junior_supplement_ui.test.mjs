import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';
import { JUNIOR_MATH_PEP_CATALOG, JUNIOR_MATH_PEP_NODES } from '../junior-math-catalog.mjs';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';

const source = readFileSync(new URL('../frontend/modules/module1-lights.js', import.meta.url), 'utf8');
const junior = JUNIOR_MATH_PEP_CATALOG.flatNodes.filter(node => node.foundationBridge);
const senior = FULL_MANUAL_CATALOG.senior.math.chapters.flatMap(chapter => chapter.items.map(node => ({
  ...node, chapterId: chapter.chapterId
})));
const seniorState = { stage: 'senior', lockedStage: 'senior', scenePreset: { allowJuniorMathBridge: true }, studentId: 'fixture' };

function renderPanel(state, { lights = new Map(), linked = senior, clickId = '' } = {}) {
  const selected = [];
  let onClick;
  const controls = clickId ? [{ dataset: { m1BridgeNode: clickId }, addEventListener(type, handler) {
    if (type === 'click') onClick = handler;
  } }] : [];
  const host = { querySelector: () => null,
    querySelectorAll: selector => selector === '[data-m1-bridge-node]' ? controls : [] };
  const window = { MingshiV2Store: {
    getJuniorRelatedNodes: () => junior,
    getAllNodesForStage: stage => stage === 'senior' ? linked : [],
    getNodeLightInfo: nodeId => ({ light: lights.get(nodeId) || 'gray' }),
    openJuniorMathBridge: nodeId => { selected.push(nodeId); return true; }
  } };
  vm.runInNewContext(source, { window, document: { addEventListener() {} } });
  window.MingshiV2Modules.Module1Lights.renderBridge(host, state);
  return { html: host.innerHTML, selected, click: onClick };
}

test('高中红灯章节将关联主题置顶，初中各子考点展示自己的实测灯色', () => {
  const target = JUNIOR_MATH_PEP_NODES.get('junior_math_pep_c3_s3');
  const linkedNode = senior.find(node => target.bridge.nodeIds.includes(node.nodeId));
  const linkedSibling = senior.find(node => node.chapterId === linkedNode.chapterId && node.nodeId !== linkedNode.nodeId);
  assert.ok(linkedSibling);
  const sameTopic = junior.find(node => node.nodeId !== target.nodeId && node.bridge.label === target.bridge.label);
  assert.ok(sameTopic);
  const lights = new Map([[linkedSibling.nodeId, 'red'], [target.nodeId, 'green'], [sameTopic.nodeId, 'yellow']]);
  const { html, click, selected } = renderPanel(seniorState, { lights, clickId: sameTopic.nodeId });
  assert.match(html, /初中关联知识补充/);
  assert.ok(html.includes('优先补充'));
  const groups = [...html.matchAll(/data-m1-bridge-group="([^"]+)" data-m1-bridge-priority="([^"]+)"/g)];
  assert.equal(groups.length,25);
  assert.equal((html.match(/data-m1-bridge-theme-dot/g) || []).length,25);
  assert.equal(groups[0][2], 'true');
  assert.ok(groups.findIndex(([, label]) => label === target.bridge.label) < groups.findIndex(([, , priority]) => priority === 'false'));
  const chip = id => [...html.matchAll(/<button\b[\s\S]*?<\/button>/g)].find(([button]) => button.includes(`data-m1-bridge-node="${id}"`))?.[0];
  assert.match(chip(target.nodeId), /data-m1-bridge-dot data-light="green"/);
  assert.match(chip(sameTopic.nodeId), /data-m1-bridge-dot data-light="yellow"/);
  assert.equal(new Set([...html.matchAll(/data-m1-bridge-node="([^"]+)"/g)].map(([, id]) => id)).size, junior.length);
  click();
  assert.deepEqual(selected, [sameTopic.nodeId]);
});

test('非数学高中爆破仍有可选的初中补充，独立初中页面没有该入口', () => {
  const { html } = renderPanel({ ...seniorState, activeScene: 'weekend_burst', sceneSubjects: ['en'] }, { linked: [] });
  assert.match(html, /初中关联知识补充/);
  assert.doesNotMatch(html, /data-m1-bridge-priority="true"/);
  assert.equal(renderPanel({ ...seniorState, stage: 'junior', lockedStage: 'junior' }).html, '');
});
