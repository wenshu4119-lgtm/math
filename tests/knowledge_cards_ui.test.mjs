import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../frontend/components/art-foundation.js', import.meta.url), 'utf8');
const escapeHtml = value => String(value ?? '').replace(/[&<>"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[char]);

function mountComponent(response) {
  const calls = [];
  const controls = new Map();
  const status = {};
  const events = new Map();
  const practice = { dataset: { knowledgePractice: '0' }, addEventListener(type, action) { this[type] = action; } };
  const results = {
    innerHTML: '', replaceChildren() { this.innerHTML = ''; },
    querySelectorAll() { return [practice]; }
  };
  const dialog = {
    setAttribute() {}, remove() {}, showModal() { this.open = true; },
    close() { this.open = false; events.get('close')(); },
    addEventListener(type, action) { events.set(type, action); },
    querySelector(selector) {
      if (selector === '[data-knowledge-status]') return status;
      if (selector === '[data-knowledge-results]') return results;
      if (!controls.has(selector)) controls.set(selector, { addEventListener(type, action) { this[type] = action; } });
      return controls.get(selector);
    }
  };
  let loggedIn = true;
  const window = {
    MingshiV2Api: { escapeHtml, isLoggedIn: () => loggedIn, requestJson: async path => { calls.push(path); return response; } },
    MingshiV2Store: { getState: () => ({ stage: 'senior' }) },
    MingshiV2Modules: { ModuleQbank: { openScope: scope => calls.push(scope) } }
  };
  const document = { createElement: () => dialog, body: { append() {} } };
  vm.runInNewContext(source, { window, document, URLSearchParams, FormData: class { get() { return '公式'; } } });
  return { knowledge: window.MingshiV2Components.ArtFoundation, calls, controls, results, status, practice, signOut: () => { loggedIn = false; } };
}

test('知识卡对登录后的考点和错题开放，保留访客隔离', () => {
  const { knowledge, signOut } = mountComponent({});
  const node = { nodeId: 'junior_math_fixture', subjectKey: 'math' };
  assert.equal(knowledge.canRead({ stage: 'junior' }, node), true);
  assert.equal(knowledge.canRead({ stage: 'junior', scenePreview: true }, node), false);
  assert.equal(knowledge.canRead({}, { subjectKey: 'math' }), false);
  signOut();
  assert.equal(knowledge.canRead({ stage: 'junior' }, node), false);
});

test('知识卡按当前学段查询与搜索，渲染纯文本陷阱和独立 SVG 图片，并可练习对应考点', async () => {
  const card = { nodeId: 'junior_math_fixture', subjectKey: 'math', title: '<考点>', definition: '例子', template: '公式',
    comparison: ['常见错误 <细节>', { correct: '正确公式', trap: '错用公式' }],
    diagramSvg: '<svg xmlns="http://www.w3.org/2000/svg"><path d="M0 0"/></svg>' };
  const { knowledge, calls, results, controls, status, practice } = mountComponent({ match: 'chapter', cards: [card] });
  let focused = false;
  knowledge.openKnowledge({ ...card, nodeTitle: card.title, stage: 'junior', opener: { isConnected: true, focus() { focused = true; } } });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(calls[0], /\/by-node\?nodeId=junior_math_fixture&stage=junior$/);
  assert.match(status.textContent, /同章节/);
  assert.match(results.innerHTML, /&lt;考点&gt;.*[\s\S]*常见错误 &lt;细节&gt;/);
  assert.match(results.innerHTML, /<img [^>]*src="data:image\/svg\+xml;charset=utf-8,%3Csvg/);
  assert.doesNotMatch(results.innerHTML, /<svg\b/);
  controls.get('[data-knowledge-search]').submit({ preventDefault() {}, currentTarget: {} });
  await new Promise(resolve => setImmediate(resolve));
  assert.match(calls[1], /\/search\?subjectKey=math&q=%E5%85%AC%E5%BC%8F&stage=junior$/);
  practice.click();
  assert.equal(focused, true);
  assert.deepEqual({ ...calls[2] }, { stage: 'junior', subjectKey: 'math', nodeId: 'junior_math_fixture', preferVariants: true });
});
