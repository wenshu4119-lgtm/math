// Browser module acceptance on local test origin; no production credentials or writes.
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const path = require('node:path');

async function run() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 950 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const files = new Set(['/public/shared/grade-answer-smart.mjs', '/public/shared/smart-grade-science.mjs',
      '/frontend/services/junior-math-answer.js', '/frontend/components/art-quiz.js', '/handwriting-pad.js']);
    await page.route('**/*', route => {
      const name = new URL(route.request().url()).pathname;
      if (name === '/') return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><main></main>' });
      if (!files.has(name)) return route.abort();
      return route.fulfill({ contentType: 'text/javascript', path: path.resolve(__dirname, '..', name.slice(1)) });
    });
    await page.goto('https://study.test/');
    await page.addScriptTag({ url: '/frontend/components/art-quiz.js' });
    await page.addScriptTag({ url: '/handwriting-pad.js' });
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 850 });
      const grades = await page.evaluate(async () => {
        const { gradeAnswerSmart: grade } = await import('/public/shared/grade-answer-smart.mjs');
        const expected = '扩大对外开放；完善基础设施；增加就业岗位；改善民生福祉；促进产业升级';
        const student = expected.split('；').slice(0, 4).join('；');
        const math = { subject: 'math' };
        const en = { subject: 'en' };
        return [grade('5', '5!', math).correct, grade('A', 'a', math).correct, grade("we're", 'were', en).correct,
          grade('we’re', "we're", en).correct, grade('US', 'us', en).correct, grade('4', '4', { ...math, prompt: '写出计算过程' }).pendingReview,
          grade(student, expected, { questionType: '填空' }).correct, grade(student, expected, { questionType: '简答' }).correct];
      });
      assert.deepEqual(grades, [false, false, false, true, false, true, false, true]);
      await page.evaluate(() => {
        window.MingshiV2Api = { escapeHtml: String };
        const cfg = {
          course: '120d', owner: 'demo', title: '闭卷练习', unit: '题', dayIndex: 1, subjectLabel: '数学', subjectKey: 'math',
          inputMode: 'online', submitInk: true, renderMath() {}, renderQuestion: (item, index, typed) => typed ? '<input type="text">' : '',
          readAnswer: el => el.querySelector('input').value,
          request: async (kind, body) => {
            if (kind !== 'quiz/draft') throw new Error('unexpected ' + kind);
            return window.savedDraft = { ...body, revision: body.revision + 1, savedAt: new Date().toISOString() };
          }
        };
        window.show = draft => window.MingshiV2Components.ArtQuiz.open(cfg, { activeQuiz: { attemptId: 'demo', items: [{ id: 'q' }], draft } });
        window.savedDraft = null;
        window.show(null);
      });
      await page.locator('[data-quiz-question] input').fill('3!');
      await page.waitForFunction(() => window.savedDraft?.revision === 1);
      await page.evaluate(() => document.querySelector('dialog').close());
      await page.locator('dialog').waitFor({ state: 'detached' });
      await page.evaluate(() => window.show(window.savedDraft));
      assert.equal(await page.locator('[data-quiz-question] input').inputValue(), '3!');
      await page.evaluate(() => document.querySelector('dialog').close());
      await page.locator('dialog').waitFor({ state: 'detached' });
      await page.evaluate(() => window.show({ ...window.savedDraft, inputMode: 'pen', answers: {},
        strokes: { q: [[[0.2, 0.1, 2], [0.3, 0.4, 2]]] } }));
      assert.equal(await page.locator('canvas').evaluate(canvas => canvas.__hwController.getStrokeCount()), 1);
      await page.evaluate(() => document.querySelector('dialog').close());
      await page.locator('dialog').waitFor({ state: 'detached' });
      console.log(width + ' px grading, text and pen draft recovery passed');
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
