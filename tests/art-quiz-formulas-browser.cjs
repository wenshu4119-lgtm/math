// Isolated quiz UI with the project's own KaTeX build, fonts and handwriting pad.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const vendor = 'public/vendor/katex-0.19.1';
const styles = [vendor + '/katex.min.css', 'frontend/styles/site-design.css',
  'frontend/styles/art-quiz.css', 'frontend/styles/art-100d.css'];
const scripts = [vendor + '/katex.min.js', 'handwriting-pad.js', 'frontend/components/art-quiz.js'];

async function check(browser, viewport) {
  const page = await browser.newPage({ viewport, hasTouch: true, isMobile: true });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(8000);
  await page.route('**/*', route => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file) return route.fulfill({ contentType: 'text/html', body:
      '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><main></main>' });
    if (![...styles, ...scripts].includes(file) && !file.startsWith(vendor + '/fonts/')) return route.abort();
    return route.fulfill({ path: path.resolve(__dirname, '..', file) });
  });
  await page.goto('https://isolated.invalid/');
  for (const file of styles) await page.addStyleTag({ url: '/' + file });
  await page.evaluate(async url => { window.katex = (await import(url)).default; }, '/' + scripts[0]);
  for (const file of scripts.slice(1)) await page.addScriptTag({ url: '/' + file });
  await page.evaluate(() => {
    window.MingshiV2Api = { escapeHtml: String };
    window.openQuiz = (subjectKey, result = false, draft) => {
      const items = [{ id: 'powers', sequence: 9, blankCount: 2 },
        { id: 'choice', sequence: 10, gradingMode: 'choice', selectionMode: 'single' }];
      window.MingshiV2Components.ArtQuiz.open({
        owner: 'local', course: '100d', dayIndex: 1, subjectKey, subjectLabel: subjectKey,
        title: '知识背诵闭卷过关', unit: '卡', submitInk: true, inputMode: 'type',
        renderQuestion: (item, index, typing) => !typing ? '' : item.gradingMode === 'choice'
          ? '<input type="radio" data-option value="A">A'
          : '<input type="text" data-blank="0" maxlength="4096"><input type="text" data-blank="1" maxlength="4096">',
        readAnswer: row => Array.from(row.querySelectorAll('[data-blank]'), input => input.value),
        renderReference: () => '',
        renderMath(body) {
          for (const value of body.querySelectorAll('.art-quiz-answer-value')) {
            const match = value.textContent.match(/^\$(.+)\$$/);
            if (match) window.katex.render(match[1], value);
          }
        },
        request: async (route, data) => {
          if (route === 'quiz/draft') {
            window.saved = structuredClone(data);
            return { revision: data.revision + 1, savedAt: new Date().toISOString() };
          }
          if (route.startsWith('result?')) {
            const parts = ['A \\subseteq B', '2^n-1', '2^n', 'x+'.repeat(50) + '1']
              .map(tex => ({ submitted: '$' + tex + '$', expected: '$' + tex + '$', correct: true }));
            return { attemptId: 'local-report', total: 1, correct: 1, wrong: 0, items: [{ ...items[0], correct: true, parts }] };
          }
          throw Error('Unexpected quiz request ' + route);
        }
      }, result ? { result } : { activeQuiz: { attemptId: 'local-' + subjectKey, items, draft } });
    };
    window.openQuiz('math', true);
  });

  const values = page.locator('.art-quiz-answer-value .katex-html');
  await values.first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  // Compare actual glyph positions in both submitted and expected answers.
  const glyphs = await values.evaluateAll(nodes => nodes.map(node => [...node.querySelectorAll('span')]
    .filter(span => !span.children.length && span.textContent)
    .map(span => {
      const { left, top, height } = span.getBoundingClientRect();
      return { text: span.textContent, x: left, y: top + height / 2 };
    })));
  assert.equal(glyphs.length, 8);
  for (const [index, line] of glyphs.entries()) {
    const formula = line.map(g => g.text).join('');
    assert.equal(formula, ['A⊆B', '2n−1', '2n', 'x+'.repeat(50) + '1'][Math.floor(index / 2)]);
    for (const [i, glyph] of line.entries()) {
      if (i) assert.ok(glyph.x > line[i - 1].x, formula + ' must run left to right');
      if (glyph.text === 'n') assert.ok(glyph.y < line[0].y - 2, 'n must be a superscript');
      else assert.ok(Math.abs(glyph.y - line[0].y) < 3, formula + ' must stay on one line');
    }
  }
  const dialog = page.locator('dialog.art-quiz-dialog');
  const close = async () => {
    await dialog.evaluate(node => node.close());
    await dialog.waitFor({ state: 'detached' });
  };
  assert.equal(await dialog.evaluate(node => node.scrollWidth - node.clientWidth), 0);
  await close();
  await page.evaluate(() => window.openQuiz('math'));
  const card = page.locator('[data-quiz-question="0"]');
  const toolbar = card.locator('.art-quiz-symbols');
  const symbol = key => toolbar.locator('button[data-quiz-symbol="' + key + '"]');
  for (const key of ['^', '⊆', '∈', '≠', '√']) assert.ok(await symbol(key).isVisible(), key);
  assert.match(await toolbar.innerText(), /次方.*x\^2/);
  assert.doesNotMatch(await toolbar.innerText(), /2\^n/);
  assert.equal(await page.locator('[data-quiz-question="1"] .art-quiz-symbols:visible').count(), 0);
  const first = card.locator('[data-blank="0"]'), second = card.locator('[data-blank="1"]');
  await first.fill('AB');
  await first.evaluate(input => input.setSelectionRange(1, 1));
  await symbol('⊆').tap();
  await second.fill('2?n-1');
  await second.evaluate(input => input.setSelectionRange(1, 2));
  await page.waitForFunction(() => window.saved?.answers.powers[1] === '2?n-1');
  await symbol('^').tap();
  assert.deepEqual(await second.evaluate(input =>
    [document.activeElement === input, input.selectionStart, input.selectionEnd]), [true, 2, 2]);
  await page.waitForFunction(() => window.saved?.answers.powers[1] === '2^n-1');
  assert.deepEqual(await page.evaluate(() => window.saved.answers.powers), ['A⊆B', '2^n-1']);
  await close();
  await page.evaluate(() => window.openQuiz('math', false, window.saved));
  assert.equal(await second.getAttribute('data-current'), '');
  await symbol('≠').tap();
  assert.equal(await first.inputValue(), 'A⊆B');
  assert.ok((await second.inputValue()).includes('≠'));
  await second.fill('2^n-1');
  await card.locator('button[data-channel="pen"]').tap();
  assert.ok(await toolbar.isHidden());
  await card.locator('button[data-channel="type"]').tap();
  assert.ok(await toolbar.isVisible());
  assert.equal(await second.inputValue(), '2^n-1');
  await card.locator('button[data-quiz-slot="0"]').tap();
  await first.fill('x');
  await symbol('∈').tap();
  assert.equal(await first.inputValue(), 'x∈');
  assert.equal(await second.inputValue(), '2^n-1');
  await close();
  await page.evaluate(() => window.openQuiz('cn'));
  assert.equal(await page.locator('.art-quiz-symbols:visible').count(), 0);
  assert.deepEqual(errors, []);
  await page.close();
  console.log('PASS', viewport.width, 'formula layout, symbol insertion, saved draft and input modes');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    for (const viewport of [{ width: 390, height: 844 }, { width: 820, height: 1180 }]) await check(browser, viewport);
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
