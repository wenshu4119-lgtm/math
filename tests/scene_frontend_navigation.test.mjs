import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const teaching = [
  ['junior_burst', '初中单科爆破', '/burst', 'weekend_burst'],
  ['senior_burst', '高中单科爆破', '/burst', 'weekend_burst'],
  ['senior_full', '高中全脱产', '/full-time', 'full_time'],
  ['art_full', '艺考生全脱产', '/full-time', 'full_time'],
  ['zhongkao_full', '中考冲刺全脱产', '/full-time', 'full_time']
];
const categories = [...teaching,
  ['guest_landing', '招生自检首页', '/', 'guest_landing'],
  ['online_member', '自主提分检测', '/', 'online_member'],
  ['qbank_practice', '九维题库刷题', '/', 'qbank_practice']
];

function bootNav() {
  const nodes = new Map();
  let account = null;
  const element = () => ({
    dataset: {}, attributes: {}, innerHTML: '',
    querySelector: () => null, querySelectorAll: () => [],
    classList: { contains: () => false },
    setAttribute(name, value) { this.attributes[name] = value; },
    replaceChildren(...children) {
      for (const child of this.children || []) nodes.delete(child.id);
      this.children = children;
      for (const child of children) nodes.set(child.id, child);
    },
    remove() { nodes.delete(this.id); }
  });
  nodes.set('v2AppShell', element());
  const window = {
    MingshiV2Api: { escapeHtml: String },
    MingshiV2App: {
      scenes: Object.fromEntries(categories.map(([id, label]) => [id, label])),
      getSceneConfig: id => {
        const [, , path, family] = categories.find(category => category[0] === id);
        return { path, family };
      },
      getSession: () => account
    },
    MingshiV2Store: {
      getStageOverviewStats: () => ({ total: 20, red: 4, yellow: 3, green: 9, gray: 4, lockedGray: 2 }),
      getDynamicDeliveryStats: () => ({ scheduled: 4, completed: 1, startScore: 60, targetScore: 90, estimatedScore: 72, progressPercent: 40 })
    }
  };
  const context = vm.createContext({ window, document: { getElementById: id => nodes.get(id), createElement: element } });
  for (const file of ['wyj-home-plan.js', 'wyj-home.js']) {
    vm.runInContext(readFileSync(new URL('../public/js/' + file, import.meta.url), 'utf8'), context);
  }
  for (const file of ['top-nav.js', 'status-bar.js']) {
    vm.runInContext(readFileSync(new URL('../frontend/components/' + file, import.meta.url), 'utf8'), context);
  }
  return { nodes, element, window, setAccount(value) { account = value; } };
}

const links = markup => Array.from(markup.matchAll(/href="([^"]+)" data-v2-scene="([^"]+)"/g), match => [match[2], match[1]]);

test('公开首页展示新版导航、互动沙盘、目标分滑块与三个招生诊断站', () => {
  const { nodes, element, window } = bootNav();
  const { TopNav } = window.MingshiV2Components;
  const moduleRoot = element();
  const header = element();
  const home = { sceneCategory: 'guest_landing', activeModule: 'home' };
  TopNav.render(header, home);
  assert.match(header.innerHTML, /data-wyj-pill/);
  for (const title of ['核心学习逻辑', '题库预览', '知识库体系', '招生诊断端', '联系线下报名', '注册 / 登录']) {
    assert.ok(header.innerHTML.includes(title), title);
  }
  TopNav.renderLandingEntries(moduleRoot, home);
  const entries = nodes.get('v2LandingTeachingEntries');
  assert.deepEqual(Array.from(entries.innerHTML.matchAll(/data-landing-channel="([^"]+)"/g), match => match[1]), ['full-time', 'burst', 'zhongkao']);
  const byName = Object.fromEntries(teaching.map(row => [row[0], row]));
  assert.deepEqual(links(entries.innerHTML), ['art_full', 'senior_full', 'junior_burst', 'senior_burst', 'zhongkao_full'].map(name => byName[name])
    .map(([id, , path]) => [id, `${path}#/${id}`]));
  assert.match(entries.innerHTML, /href="\/#\/guest_landing\/quick-test"[^>]*data-v2-home-quick/);
  assert.match(entries.innerHTML, /href="\/qbank"[^>]*id="v2PublicQbankBtn"/);
  assert.match(entries.innerHTML, /href="\/knowledge"/);
  assert.match(entries.innerHTML, /四色消灯沙盘/);
  assert.match(entries.innerHTML, /data-home-clear/);
  assert.match(entries.innerHTML, /type="range" min="300" max="480"/);
  assert.match(entries.innerHTML, /data-home-stage="art_culture"/);
  for (const host of ['junior.mrxu.uk', 'senior.mrxu.uk', 'art.mrxu.uk']) assert.ok(entries.innerHTML.includes(`https://${host}`));
  for (const count of ['14,969', '2,665+', '2,020', '416 / 416']) assert.ok(entries.innerHTML.includes(count));
  for (const [, label] of teaching) assert.ok(entries.innerHTML.includes(label));
  TopNav.renderLandingEntries(moduleRoot, home);
  assert.equal(nodes.get('v2LandingTeachingEntries'), entries);
  TopNav.renderLandingEntries(moduleRoot, { sceneCategory: 'junior_burst', activeModule: 'quick-test' });
  assert.equal(nodes.has('v2LandingTeachingEntries'), false);
});

test('已登录的公开首页显示对应的四个工作台入口', () => {
  const { element, window, setAccount } = bootNav();
  const root = element();
  const home = { sceneCategory: 'guest_landing', activeModule: 'home' };
  for (const role of ['student', 'teacher', 'admin', 'parent']) {
    setAccount({ role });
    window.MingshiV2Components.TopNav.render(root, home);
    assert.match(root.innerHTML, new RegExp(`href="/${role}">进入工作台`));
  }
});

test('首页精算示例随目标分读取真实引擎快照', () => {
  const { window } = bootNav();
  const at = (mode, score) => JSON.parse(JSON.stringify(window.WYJHome.scorePreview(mode, score)));
  assert.deepEqual(at('art', 300), { lessons: 0, minutes: 0 });
  assert.deepEqual(at('art', 480), { lessons: 134, minutes: 452 });
  assert.deepEqual(at('chinese', 90), { lessons: 5, minutes: 30 });
  assert.deepEqual(at('chinese', 120), { lessons: 9, minutes: 48 });
  assert.equal(window.WYJHome.scorePreview('art', 481), null);
});

test('管理员顶栏常驻七个入口，访客演示可切换五类，学员锁定当前视角', () => {
  const { element, window, setAccount } = bootNav();
  const root = element();
  const { TopNav } = window.MingshiV2Components;
  const base = { stage: 'senior', thresholds: { greenMin: 90, yellowMin: 80 }, selectedSubject: 'math' };
  setAccount({ role: 'admin', studentId: 'admin' });
  for (const [id, , , family] of categories.filter(category => category[0] !== 'guest_landing')) {
    TopNav.render(root, { ...base, sceneCategory: id, activeScene: family, activeModule: id === 'qbank_practice' ? 'qbank' : 'lights' });
    const expected = [...teaching, categories.at(-2), categories.at(-1)].map(([key, , path]) => [key, `${path}#/${key}`]);
    assert.match(root.innerHTML, /data-admin-scene-nav/);
    assert.deepEqual(links(root.innerHTML), expected);
    assert.match(root.innerHTML, new RegExp(`data-v2-scene="${id}"[^>]*aria-current="page"`));
  }
  TopNav.render(root, { ...base, sceneCategory: 'art_full', activeScene: 'full_time', activeModule: 'admin' });
  assert.equal(links(root.innerHTML).length, 7);
  const sceneNavigation = root.innerHTML.match(/<nav[^>]*data-admin-scene-nav>([\s\S]*?)<\/nav>/)[1];
  assert.doesNotMatch(sceneNavigation, /aria-current="page"/);
  assert.match(root.innerHTML, /data-v2-product="home" aria-current="page"/);
  TopNav.render(root, { ...base, sceneCategory: 'art_full', activeScene: 'full_time', activeModule: 'knowledge' });
  assert.match(root.innerHTML, /href="\/knowledge" data-v2-product="knowledge" aria-current="page"/);
  assert.doesNotMatch(root.innerHTML, /data-v2-product="qbank" aria-current="page"/);

  for (const role of ['student', 'parent']) {
    setAccount({ role, studentId: 'assigned-course' });
    TopNav.render(root, { ...base, sceneCategory: 'senior_full', activeScene: 'full_time', activeModule: 'lights' });
    assert.doesNotMatch(root.innerHTML, /data-admin-scene-nav|data-v2-scene=/);
    assert.match(root.innerHTML, /当前视角与账号/);
  }
  setAccount(null);
  TopNav.render(root, { ...base, sceneCategory: 'junior_burst', activeScene: 'weekend_burst', activeModule: 'planner' });
  assert.match(root.innerHTML, /data-demo-scene-nav/);
  assert.equal(links(root.innerHTML).length, 5);
});

test('答疑入口向访客和学员开放，其他工作台保持角色导航', () => {
  const { nodes, element, window, setAccount } = bootNav();
  const sidebar = element();
  nodes.set('v2StudentProductNav', sidebar);
  const root = element();
  const state = { sceneCategory: 'senior_full', activeModule: 'deeptutor' };
  setAccount({ role: 'student', studentId: 'qa-account' });
  window.MingshiV2Components.TopNav.render(root, { ...state, activeModule: 'dashboard' });
  assert.equal(sidebar.hidden, false);
  assert.match(sidebar.innerHTML, /href="\/deeptutor" data-v2-product="deeptutor"/);
  assert.match(sidebar.innerHTML, /aria-controls="v2RoleNavigation" data-sidebar-toggle/);
  window.MingshiV2Components.TopNav.render(root, state);
  assert.equal(sidebar.hidden, true);
  assert.match(root.innerHTML, /href="\/deeptutor" data-v2-product="deeptutor" aria-current="page"[^>]*>.*<span>答疑<\/span>/);
  for (const role of ['teacher', 'parent', 'admin']) {
    setAccount({ role, accountId: 'qa-' + role });
    window.MingshiV2Components.TopNav.render(root, { ...state, activeModule: role });
    assert.equal(sidebar.hidden, false);
    assert.match(sidebar.innerHTML, new RegExp(`href="/${role}" data-v2-product="home" aria-current="page"`));
    assert.doesNotMatch(sidebar.innerHTML, /data-v2-product="deeptutor"/);
  }
  setAccount(null);
  window.MingshiV2Components.TopNav.render(root, { ...state, activeModule: 'home' });
  assert.equal(sidebar.hidden, true);
  assert.equal(sidebar.innerHTML, '');
  assert.match(root.innerHTML, /href="\/deeptutor">答疑/);
  window.MingshiV2Components.TopNav.render(root, state);
  assert.match(root.innerHTML, /data-v2-product="deeptutor" aria-current="page"/);
});

test('各工作台共用唯一四步导航，四色数量、课次和总提分取实时状态', () => {
  const { element, window, setAccount } = bootNav();
  const root = element();
  const { StatusBar } = window.MingshiV2Components;
  setAccount({ role: 'student', studentId: 'assigned-course' });
  StatusBar.render(root, { stage: 'junior', sceneCategory: 'junior_burst', activeScene: 'weekend_burst', activeModule: 'daily' });
  const primary = root.innerHTML.match(/<nav[^>]*data-workspace-steps[^>]*>([\s\S]*?)<\/nav>/)[1];
  assert.deepEqual(Array.from(primary.matchAll(/data-v2-nav="([^"]+)"/g), match => match[1]), ['planner', 'lights', 'daily', 'exam']);
  assert.match(primary, /data-v2-nav="daily"[^>]*aria-current="step"/);
  assert.match(root.innerHTML, /data-v2-status-jump="locked_gray">战略暂缓 2<\/button>/);
  assert.match(root.innerHTML, /未作答灰灯<\/span> <strong>4<\/strong>/);
  assert.match(root.innerHTML, /4 已排 \/ 1 已上/);
  assert.match(root.innerHTML, /<progress max="100" value="40"/);
  assert.match(root.innerHTML, /data-v2-nav="qbank"/);
  for (const activeModule of ['dashboard', 'knowledge', 'deeptutor']) {
    StatusBar.render(root, { stage: 'junior', sceneCategory: 'junior_burst', activeScene: 'weekend_burst', activeModule });
    assert.match(root.innerHTML, /data-workspace-status/);
    assert.match(root.innerHTML, /未作答灰灯<\/span> <strong>4<\/strong>/);
    assert.match(root.innerHTML, /战略暂缓 2<\/button>/);
    assert.doesNotMatch(root.innerHTML, /data-workspace-steps/);
  }
});

test('正式学员从今日学习和子页面共用四项顶栏，选中位置、本人姓名和退出入口明确', () => {
  const { nodes, element, window, setAccount } = bootNav();
  const root = element();
  const sidebar = element();
  nodes.set('v2StudentProductNav', sidebar);
  const account = { role:'student', accountId:'account', studentId:'learner', displayName:'真实姓名', studentAlias:'备用称呼' };
  const urls = ['/student', '/student?view=resources', '/student?view=review', '/student?view=report'];
  const labels = ['今日学习','学习资料','错题复盘','学习报告'];
  for (const membershipStatus of ['active','free']) {
    setAccount({ ...account, membershipStatus });
    for (const [index, [activeModule, studentView]] of [
      ['dashboard', null], ['dashboard','resources'], ['dashboard','review'], ['dashboard','report'], ['dashboard','handouts'], ['knowledge'], ['qbank'], ['deeptutor']
    ].entries()) {
      window.MingshiV2Components.TopNav.render(root, { sceneCategory:'senior_full', activeModule, studentView });
      const nav = root.innerHTML.match(/<nav id="studentSections"[^>]*>([\s\S]*?)<\/nav>/)[1];
      const links = [...nav.matchAll(/<a href="([^"]+)"([^>]*)>([^<]+)<\/a>/g)];
      assert.deepEqual(links.map(m => m[1]), urls);
      assert.deepEqual(links.map(m => m[3]), labels);
      assert.deepEqual(links.filter(m => m[2].includes('aria-current="page"')).map(m => m[3]), [labels[index>3?1:index]]);
      assert.match(root.innerHTML, /考点消灯[\s\S]*学生学习台[\s\S]*真实姓名/);
      assert.equal((root.innerHTML.match(/退出登录/g) || []).length, 1);
      assert.equal(sidebar.hidden, true);
    }
  }
});
