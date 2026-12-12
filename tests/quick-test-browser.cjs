// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    await page.route('https://mrxu.uk/**', route => route.fulfill({
      contentType: 'text/html; charset=UTF-8',
      body: '<main id="quiz"></main>'
    }));
    for (const path of ['public/shared/grade-answer-smart.mjs', 'public/shared/smart-grade-science.mjs',
      'frontend/services/junior-math-answer.js']) {
      await page.route('https://mrxu.uk/' + path, route => route.fulfill({ path, contentType: 'text/javascript' }));
    }
    await page.goto('https://mrxu.uk/?track=junior#/guest_landing/quick-test');
    await page.addScriptTag({ path: 'public/shared/accuracy-light.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-quick-test.js' });
    await page.evaluate(() => {
      const state = { activeModule: 'quick-test', thresholds: { greenMin: 80, yellowMin: 60 } };
      const stats = { rawTotal: 30, lockedGray: 5 };
      window.MingshiV2App = {
        getActiveScene: () => 'guest_landing',
        getSession: () => null,
        renderMath() {}
      };
      window.MingshiV2Store = {
        getState: () => state,
        getSubjectsForStage: () => [{ key: 'math', label: '数学' }],
        getStageOverviewStats: () => stats,
        setTargetScoreTier() {},
        applyQuickQuizResult({ questionResults }) {
          window.quizResults = questionResults.map(question => question.isCorrect);
        }
      };
      window.MingshiV2Api = {
        escapeHtml: value => String(value ?? ''),
        async fetchGuestQuickTest(subject, count, stage) {
          window.quizRequest = { subject, count, stage };
          return { questions: Array.from({ length: count }, (_, index) => ({
            qId: 'question-' + index, manualNodeId: 'node-' + index, stem: '计算 1 + 1',
            options: ['2', '3'], answer: 'A'
          })) };
        }
      };
      window.MingshiV2Modules.ModuleQuickTest.render(document.getElementById('quiz'), state);
    });
    assert.equal(await page.locator('#qtStageSelect').inputValue(), 'junior');
    assert.match(await page.locator('#qtHeading').textContent(), /自主快测/);
    await page.locator('a[href="/exam-photo-diagnosis?quick=1"]').first().waitFor();
    await page.clock.install();
    await page.clock.pauseAt(new Date(Date.now() + 5000));
    await page.locator('#qtStartBtn').evaluate(button => button.click());
    const countdown = page.locator('[data-quiz-countdown]');
    assert.equal(await countdown.textContent(), '03:00');
    assert.deepEqual(await page.evaluate(() => window.quizRequest), { subject: 'math', count: 6, stage: 'junior' });
    await page.locator('input[name="q0"][value="A"]').evaluate(input => input.click());
    await page.clock.runFor(179000);
    assert.equal(await countdown.textContent(), '00:01');
    assert.equal(await page.locator('#qtResult').count(), 0);
    await page.clock.runFor(1000);
    await page.locator('#qtResult').waitFor({ state: 'attached' });
    assert.equal(await page.locator('#qtResult').count(), 1);
    assert.deepEqual(await page.evaluate(() => window.quizResults), [true, false, false, false, false, false]);
  } finally {
    await browser.close();
  }
}

main().then(() => console.log('Three-minute enrollment quiz selects its track and submits at expiry.'))
  .catch(error => { console.error(error); process.exitCode = 1; });
