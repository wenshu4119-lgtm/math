import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const source = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const noticeSource = source('frontend/components/workbench-notices.js');
const archiveSource = source('frontend/components/student-file-archive.js');
const flush = () => new Promise(resolve => setImmediate(resolve));
const studentId = 'learner-1';
const fileId = 'archive-file-1';

class Element {
  constructor() {
    this.children = new Map();
    this.attributes = new Map();
    this.dataset = {};
    this.listeners = new Map();
    this.focused = false;
  }

  set innerHTML(markup) {
    this.markup = markup;
    this.children.clear();
    for (const [, name, value] of markup.matchAll(/ (data-[\w-]+)(?:="([^"]*)")?/g)) {
      const child = new Element();
      const key = name.slice(5).replaceAll(/-([a-z])/g, (_, letter) => letter.toUpperCase());
      child.dataset[key] = value ?? '';
      const matches = this.children.get('[' + name + ']') || [];
      matches.push(child);
      this.children.set('[' + name + ']', matches);
    }
    if (markup.includes('<summary>')) this.children.set('summary', [new Element()]);
  }

  get innerHTML() { return this.markup; }
  querySelector(selector) { return this.querySelectorAll(selector)[0]; }
  querySelectorAll(selector) {
    const direct = this.children.get(selector);
    return direct || [...this.children.values()].flatMap(children => children.flatMap(child => child.querySelectorAll(selector)));
  }
  setAttribute(name, value) { this.attributes.set(name, value); }
  replaceChildren(child) { this.child = child; }
  addEventListener(event, listener) { this.listeners.set(event, listener); }
  trigger(event = 'click') { return this.listeners.get(event)?.({ currentTarget: this }); }
  focus() { this.focused = true; }
  scrollIntoView() { this.scrolled = true; }
}

const escapeHtml = value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');

function boot(source, api = {}, local = new Map()) {
  const updates = new Map();
  const window = {
    MingshiV2Api: { escapeHtml, ...api },
    localStorage: { getItem: key => local.get(key) ?? null, setItem: (key, value) => local.set(key, value) },
    setInterval() { return 1; },
    clearInterval() {},
    addEventListener(event, listener) { updates.set(event, listener); }
  };
  const document = { createElement: () => new Element(), addEventListener() {}, visibilityState: 'visible' };
  vm.runInNewContext(source, { window, document, URLSearchParams });
  return { window, updates };
}

test('保留工作台教学通知和处理动作，家长视图隐藏商业提醒', async () => {
  const fixtures = [
    ['teacher', 'teacher', '您有 2 条新教学派单待查看', { kind: 'lesson', studentId, lessonId: 'lesson-2' }, 'teacher'],
    ['student', 'dashboard', '新讲义已归档：《高中数学函数模型攻坚讲义》，点击前往下载', { kind: 'archive', studentId, fileId }, 'student'],
    ['parent', 'parent', '您的【高中数学单科爆破】权益将在 3 天后到期，如需续期请联系老师', { kind: 'membership', studentId }, null],
    ['admin', 'admin', '有 2 名学员待建档', { kind: 'admin', panel: 'placement' }, 'admin']
  ];
  for (const [role, activeModule, message, target, expected] of fixtures) {
    const actions = [];
    const { window } = boot(noticeSource, {
      async requestJson(url) {
        assert.equal(url, '/api/workbench/notices');
        return { scope: role + ':1', notices: [{ id: role, message, target }] };
      }
    });
    window.MingshiV2Modules = {
      ModuleTeacherPortal: { openNoticeLesson: (...args) => actions.push(['teacher', ...args]) },
      ModuleStudentDashboard: { openArchive: (...args) => actions.push(['student', ...args]) },
      ModuleAdmin: { openNotice: data => actions.push(['admin', data]) }
    };
    window.MingshiV2App = { openMembership: data => actions.push(['membership', data.studentId]) };
    const root = new Element();
    window.MingshiV2Components.WorkbenchNotices.render(root, { verified: true, role, accountId: '1' }, { activeModule });
    await flush();
    if (!expected) {
      assert.equal(root.hidden, true);
      assert.doesNotMatch(root.innerHTML, /续期/);
      assert.equal(actions.length, 0);
      continue;
    }
    assert.equal(root.hidden, false);
    assert.ok(root.innerHTML.includes(message));
    await root.querySelector('[data-notice-action]').trigger();
    assert.equal(actions[0][0], expected);
    if (role === 'teacher') assert.deepEqual(actions[0].slice(1), [studentId, 'lesson-2']);
    if (role === 'student') assert.deepEqual(actions[0].slice(1), [fileId, studentId]);
    if (role === 'admin') assert.equal(actions[0][1].panel, 'placement');
  }
});

test('收起状态按账号保存，新增的重要通知重新展开并能切换消息', async () => {
  const storage = new Map();
  const account = { role: 'parent', verified: true, accountId: '1' };
  const state = { activeModule: 'parent' };
  const target = { kind: 'archive', studentId, fileId };
  let notices = [{ id: 'original', message: '新讲义已归档', target }];
  const api = { requestJson: async () => ({ scope: 'parent:1', notices }) };
  const first = boot(noticeSource, api, storage);
  const initial = new Element();
  first.window.MingshiV2Components.WorkbenchNotices.render(initial, account, state);
  await flush();
  initial.querySelector('[data-notice-collapse]').trigger();
  assert.match(initial.innerHTML, /通知已收起（点击展开）/);
  assert.equal(initial.querySelector('[data-notice-expand]').focused, true);

  const second = boot(noticeSource, api, storage);
  const root = new Element();
  second.window.MingshiV2Modules = {
    ModuleParentPortal: { openArchive: (selectedFile, selectedStudent) => {
      assert.equal(selectedFile, fileId);
      assert.equal(selectedStudent, studentId);
    } }
  };
  const component = second.window.MingshiV2Components.WorkbenchNotices;
  component.render(root, account, state);
  await flush();
  assert.match(root.innerHTML, /通知已收起（点击展开）/);
  second.updates.get('mrxu-workbench-update')();
  await flush();
  assert.equal(root.dataset.collapsed, 'true');
  notices = [{ id: 'latest', message: '拍卷巩固讲义已归档', target }, ...notices];
  second.updates.get('mrxu-workbench-update')();
  await flush();
  assert.equal(root.dataset.collapsed, 'false');
  assert.match(root.innerHTML, /拍卷巩固讲义已归档/);
  await root.querySelector('[data-notice-action]').trigger();
  root.querySelector('[data-notice-next]').trigger();
  assert.match(root.innerHTML, /新讲义已归档/);
  root.querySelector('[data-notice-collapse]').trigger();
  root.querySelector('[data-notice-expand]').trigger();
  assert.equal(root.dataset.collapsed, 'false');
  component.render(root, null, { activeModule: 'home' });
  assert.equal(root.hidden, true);
  assert.equal(root.innerHTML, '');
});

test('档案柜分类与学科联动，通知直达指定档案，下载保留授权接口', async () => {
  const file = { id: fileId, title: '函数<综合>', fileExt: 'docx', subject: 'math',
    createdAt: '2026-12-03T06:15:00Z', source: '授课老师派发' };
  const requests = [];
  const downloads = [];
  const { window } = boot(archiveSource, {
    async requestJson(url) { requests.push(url); return { files: [file], nextOffset: null }; },
    async downloadBinaryFile(url, options) {
      downloads.push([url, options.fileName]);
    }
  });
  const box = new Element();
  const archive = window.MingshiV2Components.FileArchive;
  const panel = archive.mount(box, { studentId });
  assert.match(panel.innerHTML, /讲义与原卷档案柜/);
  assert.ok(panel.innerHTML.includes('<option value="all">全科</option>'));
  const chip = panel.querySelectorAll('[data-archive-category]').find(node => node.dataset.archiveCategory === 'lesson_handout');
  chip.trigger();
  await flush();
  const select = panel.querySelector('[data-archive-subject]');
  select.value = 'math';
  select.trigger('change');
  await flush();
  assert.equal(requests.at(-1), '/api/v1/student-file-archives?studentId=learner-1&category=lesson_handout&subject=math');
  assert.equal(chip.attributes.get('aria-pressed'), 'true');
  select.value = 'all';
  select.trigger('change');
  await flush();
  assert.ok(requests.at(-1).endsWith('&subject=all'));
  await archive.open(panel, fileId);
  assert.equal(requests.at(-1), '/api/v1/student-file-archives?studentId=learner-1&fileId=archive-file-1');
  assert.equal(panel.scrolled, true);
  assert.match(panel.querySelector('[data-archive-files]').innerHTML, /函数&lt;综合&gt;[\s\S]*授课老师派发/);
  await panel.querySelector('[data-archive-download]').trigger();
  assert.deepEqual(downloads, [['/api/v1/student-file-archives/archive-file-1/download', '函数_综合_.docx']]);
  const html = source('index.html');
  assert.ok(html.indexOf('v2TopNavRoot') < html.indexOf('v2WorkbenchNoticeRoot'));
  assert.ok(html.indexOf('v2WorkbenchNoticeRoot') < html.indexOf('v2StatusBarRoot'));
});
