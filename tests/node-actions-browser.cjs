// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function install(page, html) {
  await page.setContent(html);
  await page.addStyleTag({ path: 'frontend/styles/compact-lights.css' });
  await page.addScriptTag({ path: 'frontend/components/node-actions.js' });
}

async function desktop(browser) {
  const page = await browser.newPage({ viewport: { width: 1000, height: 650 } });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await install(page, `<main><section id="lights"></section><div id="blank" style="height:28px"></div>
    <section id="knowledge"></section><section id="qbank"></section></main>`);
  await page.addStyleTag({ path: 'frontend/styles/knowledge-hub.css' });
  await page.addStyleTag({ path: 'frontend/styles/qbank.css' });
  await page.evaluate(() => {
    const nodes = [{ nodeId: 'function-model-1', title: '题型一 分段函数', subjectKey: 'math' },
      { nodeId: 'function-model-2', title: '题型二 函数零点', subjectKey: 'math' }];
    const chapter = { chapterId: 'function-model', title: '第13讲 函数模型及其应用', items: nodes };
    const session = { role: 'student', studentId: 'menu-learner', gradeBand: 'senior' };
    const state = { stage: 'senior', activeScene: 'online_member', selectedSubject: 'math', studentId: session.studentId };
    const subjects = [{ key: 'math', label: '高中数学', short: '数学' }];
    const card = { kbId: 'function-card', nodeId: nodes[0].nodeId, stage: 'senior', subjectKey: 'math', chapterId: chapter.chapterId,
      chapterTitle: chapter.title, bookId: 'model-book', bookTitle: '高中数学', title: '分段函数知识卡', category: '核心概念', plainDefinition: '按输入范围选择表达式。' };
    window.testActions = [];
    window.MingshiV2Modules = { ModuleScenePlanning: { openHandout: (_, { node }) => testActions.push(['handout', node.nodeId]) } };
    window.MingshiV2Store = {
      getState: () => state, getStageCatalog: () => ({ math: { chapters: [chapter] } }), getSubjectsForStage: () => subjects,
      getSubjectShortLabel: () => '数学', getCatalogFocus: () => '', getNodeLightInfo: () => ({ light: 'red', accuracy: 0, attempts: 0 }),
      getAllNodesForStage: stage => stage === 'senior' ? nodes : [],
      findNodeById: id => nodes.find(node => node.nodeId === id),
      addSingleNodeToDaily: id => { testActions.push(['add', id]); return { id }; }
    };
    window.MingshiV2Api = {
      escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('"', '&quot;'),
      isLoggedIn: () => true, hasPremiumAccess: () => true,
      requestJson: async path => {
        if (path === '/api/v1/knowledge/catalog') return { stages: [], totalCards: 1 };
        if (path.startsWith('/api/v1/knowledge/list')) return { cards: [card], total: 1 };
        if (path.startsWith('/api/v1/knowledge/detail')) return { card };
        if (path.startsWith('/api/qbank/catalog')) return {
          subjects, volumes: [{ id: 'volume', label: '第一册', chapters: [{ id: chapter.chapterId, label: chapter.title,
            nodes: nodes.map(node => ({ id: node.nodeId, label: node.title, questionCount: 2 })) }] }]
        };
        if (path.startsWith('/api/qbank/questions')) return { items: [], total: 0 };
        if (path.startsWith('/api/qbank/stats')) return new Promise(resolve => {
          window.finishQbankStats = () => resolve({ stats: { total: 17 } });
        });
        throw new Error(`未配置测试请求 ${path}`);
      }
    };
    window.MingshiV2App = { getSession: () => session, toast() {} };
    window.WYJMotion = { openDrawer: dialog => dialog.showModal(), closeDrawer: dialog => dialog.close() };
  });
  for (const file of ['module1-lights.js', 'module-knowledge.js', 'module-qbank.js']) {
    await page.addScriptTag({ path: `frontend/modules/${file}` });
  }
  await page.evaluate(() => {
    const modules = window.MingshiV2Modules;
    const state = window.MingshiV2Store.getState();
    modules.Module1Lights.render(document.querySelector('#lights'), state);
    modules.ModuleKnowledge.render(document.querySelector('#knowledge'), state);
    modules.ModuleQbank.render(document.querySelector('#qbank'), state);
  });

  const lights = page.locator('[data-m1-node="function-model-1"]');
  const next = page.locator('[data-m1-node="function-model-2"]');
  const menu = page.locator('.node-action-popover:visible');
  await lights.hover();
  await menu.waitFor();
  assert.equal(await menu.getAttribute('data-placement'), 'below');
  const popup = await menu.boundingBox();
  const button = await lights.boundingBox();
  assert.ok(popup.y > button.y + button.height, 'menu has a real gap');
  assert.ok(await page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.matches('[data-node-menu]'), {
    x: popup.x + 15, y: (popup.y + button.y + button.height) / 2
  }), 'the transparent pseudo-element bridges the gap');
  await page.mouse.move(popup.x + 15, (popup.y + button.y + button.height) / 2);
  await page.waitForTimeout(240);
  assert.equal(await menu.count(), 1);
  await page.mouse.move(0, 0);
  await page.waitForTimeout(90);
  assert.equal(await menu.count(), 1, 'hover close waits 200 ms');
  await menu.waitFor({ state: 'hidden' });

  await lights.click();
  await next.hover();
  await page.waitForTimeout(240);
  assert.equal(await lights.getAttribute('aria-expanded'), 'true');
  assert.equal(await next.getAttribute('aria-expanded'), 'false');
  await next.click();
  assert.equal(await lights.getAttribute('aria-expanded'), 'false');
  await menu.getByRole('button', { name: '加入今日任务' }).click();
  assert.deepEqual(await page.evaluate(() => testActions), [['add', 'function-model-2']]);
  await menu.waitFor({ state: 'hidden' });

  const card = page.locator('[data-kb-node-menu]');
  await card.click();
  await page.mouse.move(0, 0);
  await page.waitForTimeout(240);
  await menu.getByRole('button', { name: '查看详情' }).click();
  await page.locator('#kbDrawerTitle').waitFor();
  await page.locator('dialog[open]').evaluate(dialog => dialog.close());

  await page.locator('[data-qb-facet="chapterId"]').selectOption('function-model');
  const qbankCard = page.locator('[data-qb-node-menu="function-model-1"]');
  await qbankCard.click();
  await page.mouse.move(0, 0);
  await page.evaluate(() => window.finishQbankStats());
  await page.getByText('17', { exact: true }).waitFor();
  assert.equal(await qbankCard.getAttribute('aria-expanded'), 'true', 'statistics refresh leaves the clicked menu open');
  await menu.getByRole('button', { name: '查看学习讲义' }).click();
  assert.deepEqual(await page.evaluate(() => testActions.at(-1)), ['handout', 'function-model-1']);
  await qbankCard.press('ArrowDown');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.nodeMenuAction), 'details');
  await page.keyboard.press('Escape');
  await menu.waitFor({ state: 'hidden' });
  assert.equal(await page.evaluate(() => document.activeElement.dataset.qbNodeMenu), 'function-model-1');
  await qbankCard.press('Enter');
  assert.equal(await page.evaluate(() => document.activeElement.dataset.nodeMenuAction), 'details');
  await qbankCard.click();
  await menu.waitFor({ state: 'hidden' });
  await qbankCard.click();
  await page.locator('#blank').click();
  await menu.waitFor({ state: 'hidden' });
  assert.deepEqual(errors, []);
  await page.close();
}

async function escapeOverNeighbor(browser) {
  const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
  await install(page, `<div style="padding:40px 60px">
    <div><button id="first" style="width:180px;height:36px">考点一</button></div>
    <div style="margin-top:10px"><button id="second" style="width:180px;height:42px">考点二</button></div></div>`);
  await page.evaluate(() => {
    const menus = window.MingshiV2Components.NodeActions;
    for (const trigger of document.querySelectorAll('button')) {
      trigger.insertAdjacentHTML('afterend', menus.markup(['details', 'practice']));
      menus.bind(trigger, trigger.nextElementSibling, () => {});
    }
    document.querySelector('#second').addEventListener('pointerenter', event => {
      if (event.relatedTarget?.closest?.('[data-node-menu]')?.hidden) window.pointerEnteredUncoveredCard = true;
    });
  });
  const first = page.locator('#first');
  const second = page.locator('#second');
  const menu = page.locator('.node-action-popover:visible');
  await first.click();
  await menu.getByRole('button', { name: '查看详情' }).hover();
  await page.keyboard.press('Escape');
  await page.waitForFunction(() => window.pointerEnteredUncoveredCard);
  assert.equal(await first.getAttribute('aria-expanded'), 'false');
  assert.equal(await second.getAttribute('aria-expanded'), 'false', 'Esc does not re-open the menu of the card uncovered below the pointer');
  assert.equal(await menu.count(), 0);
  await page.mouse.move(0, 0);
  await second.hover();
  assert.equal(await second.getAttribute('aria-expanded'), 'true', 'hover still works after moving to the card');
  await page.close();
}

async function touch(browser) {
  const page = await browser.newPage({ viewport: { width: 380, height: 560 }, hasTouch: true, isMobile: true });
  await install(page, `<meta name="viewport" content="width=device-width, initial-scale=1">
    <div id="clipped" style="position:absolute;top:490px;left:300px;width:76px;height:46px;overflow:hidden">
      <button id="edge" style="height:34px">考点</button></div>`);
  await page.evaluate(() => {
    const trigger = document.querySelector('#edge');
    const menus = window.MingshiV2Components.NodeActions;
    trigger.insertAdjacentHTML('afterend', menus.markup(['details', 'practice', 'add', 'view-handout', 'handout']));
    menus.bind(trigger, trigger.nextElementSibling, action => { window.selectedNodeAction = action; });
  });
  await page.locator('#edge').tap();
  const menu = page.locator('.node-action-popover:visible');
  await menu.waitFor();
  assert.equal(await menu.getAttribute('data-placement'), 'above');
  const bounds = await menu.boundingBox();
  assert.ok(bounds.x >= 0 && bounds.x + bounds.width <= 380 && bounds.y + bounds.height < 490);
  await menu.getByRole('button', { name: '下载讲义' }).tap();
  assert.equal(await page.evaluate(() => window.selectedNodeAction), 'handout');
  await menu.waitFor({ state: 'hidden' });
  await page.close();
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    await desktop(browser);
    await escapeOverNeighbor(browser);
    await touch(browser);
    console.log('Node action menus pass the lights, knowledge, qbank, viewport and touch browser checks.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
