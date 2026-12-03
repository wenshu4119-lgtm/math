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

    await page.evaluate(() => planningSession.subscriptions.push({
      scopeType: 'single_subject', allowedBand: 'senior', allowedSubject: 'phys'
    }));
    await mount();
    assert.deepEqual(await scope.locator('option').evaluateAll(options => options.map(option => option.value)), ['math', 'phys']);
    await scope.selectOption('phys');
    assert.equal(await baselines.count(), 1);
    assert.equal(await baselines.first().getAttribute('data-dynamic-baseline'), 'phys');
    assert.equal(await fullScores.count(), 0);
    await page.addScriptTag({ path: 'frontend/modules/module-scene-workspaces.js' });
    await page.evaluate(() => {
      const modules = window.MingshiV2Modules;
      modules.ModuleSceneFoundation = { renderSetup: modules.ModuleDynamicPlan.renderSetup };
      const state = { ...planningState, activeModule: 'planner', activeScene: 'weekend_burst', sceneSubjects: ['math', 'en', 'phys'] };
      modules.ModuleSceneWorkspaces.render(document.querySelector('#planner'), state, 'weekend_burst');
    });
    const weekendScope = page.locator('[data-scene-weekend-subject]');
    assert.deepEqual(await weekendScope.locator('option').evaluateAll(options => options.map(option => option.value)), ['math', 'phys']);
    assert.deepEqual(errors, []);
    console.log('单科爆破规划显示与会员学科锁定通过。');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
