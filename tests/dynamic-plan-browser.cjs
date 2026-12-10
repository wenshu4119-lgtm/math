// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<main id="planner"></main>');
    await page.evaluate(() => {
      const subjects = [
        ['cn', '语文', 150], ['math', '数学', 150], ['en', '英语', 150],
        ['hist', '历史', 100], ['geo', '地理', 100], ['politics', '政治', 100], ['phys', '物理', 100]
      ].map(([key, label, maxScore]) => ({ key, label, maxScore }));
      window.planningSession = { role: 'admin', accountId: 'test-admin', studentId: 'admin' };
      window.planningState = { stage: 'art_culture', sceneCategory: 'art_full' };
      window.MingshiV2App = { getSession: () => planningSession };
      window.MingshiV2Store = {
        todayShanghaiIso: () => '2026-12-03',
        getSubjectsForStage: () => subjects
      };
      window.MingshiV2Api = {
        getSessionAuth: () => planningSession,
        isLoggedIn: () => true,
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        async requestJson(path) {
          if (!path.startsWith('/api/plan/progress?')) throw new Error('Unexpected route ' + path);
          return { plan: null, plans: [] };
        }
      };
    });
    await page.addScriptTag({ path: 'frontend/modules/module-dynamic-plan.js' });
    const mount = subjectKey => page.evaluate(fixed =>
      MingshiV2Modules.ModuleDynamicPlan.renderSetup(document.querySelector('#planner'), planningState, { subjectKey: fixed }),
    subjectKey);
    await mount();

    const scope = page.locator('[name=subject]');
    const baselines = page.locator('[data-dynamic-baseline]');
    assert.equal(await scope.inputValue(), 'total');
    assert.equal(await baselines.count(), 6);
    await scope.selectOption('math');
    assert.equal(await baselines.count(), 1);
    assert.equal(await baselines.first().getAttribute('data-dynamic-baseline'), 'math');
    const fullScores = page.locator('[data-dynamic-lane-target], [name=combo], [data-dynamic-baseline-total], [data-dynamic-target-balance]');
    assert.equal(await fullScores.count(), 0);
    await baselines.first().fill('40');
    await page.locator('[name=targetScore]').fill('90');
    assert.equal(await page.locator('[data-dynamic-net-gain]').textContent(), '50 分');
    await scope.selectOption('total');
    assert.equal(await baselines.count(), 6);
    assert.equal(await page.locator('[data-dynamic-baseline-total]').textContent(), '40 / 750 分');

    await page.evaluate(() => {
      window.planningSession = {
        role: 'student', studentId: 'math-card-student', gradeBand: 'senior', scopedMembership: true,
        subscriptions: [{ scopeType: 'single_subject', allowedBand: 'senior', allowedSubject: 'math' }]
      };
      window.planningState = { stage: 'senior', sceneCategory: 'senior_burst', selectedSubject: 'en' };
    });
    await mount('en');
    assert.equal(await baselines.count(), 1);
    assert.equal(await baselines.first().getAttribute('data-dynamic-baseline'), 'math');
    assert.equal(await scope.count(), 0);
    assert.equal(await page.getByText('单科爆破（数学）', { exact: true }).count(), 1);

    await page.evaluate(() => {
      planningSession.enrolledSubjects = ['math','en','phys'];
      planningSession.subscriptions.push(...['en','phys'].map(allowedSubject => ({
        scopeType: 'single_subject', allowedBand: 'senior', allowedSubject
      })));
    });
    await mount();
    assert.deepEqual(await scope.locator('option').evaluateAll(options => options.map(option => option.value)), ['total','math','en','phys']);
    assert.equal(await scope.inputValue(), 'total');
    for (const [key, start, target] of [['math','60','72'],['en','72','84'],['phys','42','53']]) {
      await page.locator(`[data-dynamic-baseline=${key}]`).fill(start);
      await page.locator(`[data-dynamic-lane-target=${key}]`).fill(target);
    }
    assert.equal(await page.locator('[data-dynamic-enrolled-totals]').textContent(), '报名学科满分 400 分 · 起步合计 174 分 · 目标合计 209 分');
    assert.equal(await page.locator('[data-dynamic-net-gain]').textContent(), '35 分');
    assert.equal(await page.locator('[name=combo], [data-dynamic-baseline-total], [data-dynamic-target-balance]').count(), 0);
    assert.equal(await page.locator('[data-dynamic-evaluate]').isEnabled(), true);
    await scope.selectOption('phys');
    assert.equal(await baselines.count(), 1);
    assert.equal(await baselines.first().getAttribute('data-dynamic-baseline'), 'phys');
    assert.equal(await fullScores.count(), 0);
    await page.addScriptTag({ path: 'frontend/modules/module-scene-workspaces.js' });
    await page.evaluate(() => {
      const modules = window.MingshiV2Modules;
      modules.ModuleSceneFoundation = { renderSetup: modules.ModuleDynamicPlan.renderSetup };
      planningSession.studentId = 'fresh-multi-weekend';
      const state = { ...planningState, activeModule: 'planner', activeScene: 'weekend_burst', sceneSubjects: ['math', 'en', 'phys'] };
      modules.ModuleSceneWorkspaces.render(document.querySelector('#planner'), state, 'weekend_burst');
    });
    assert.equal(await page.locator('[data-scene-weekend-subject]').count(), 0);
    assert.equal(await scope.inputValue(), 'total');
    assert.deepEqual(await baselines.evaluateAll(items => items.map(item => item.dataset.dynamicBaseline)), ['math','en','phys']);
    assert.deepEqual(errors, []);
    console.log('单科测算入口、三科报名小计与会员学科锁定通过。');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
