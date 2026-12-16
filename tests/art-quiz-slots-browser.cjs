// Real course renderer, handwriting controller and confirmation dialogs on an offline origin.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function check(browser) {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 }, isMobile: true, hasTouch: true });
  const errors = [];
  page.setDefaultTimeout(8000);
  page.on('pageerror', e => errors.push(e.message));
  const styles = ['site-design', 'app-v2', 'art-quiz', 'art-100d'].map(name => 'frontend/styles/' + name + '.css');
  const scripts = ['handwriting-pad.js', 'frontend/components/site-icons.js', 'frontend/components/art-quiz.js', 'frontend/components/art-100d.js'];
  await page.route('**/*', route => {
    const file = new URL(route.request().url()).pathname.slice(1);
    if (!file) return route.fulfill({ contentType: 'text/html', body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>' });
    if (![...scripts, ...styles].includes(file)) return route.abort();
    return route.fulfill({ path: path.resolve(__dirname, '..', file) });
  });
  async function open() {
    await page.goto('https://quiz.invalid/');
    for (const file of styles) await page.addStyleTag({ url: '/' + file });
    for (const file of scripts) await page.addScriptTag({ url: '/' + file });
    await page.evaluate(() => {
      const items = [
        { id: 'part:0:a', sequence: 7, blankCount: 3, content: '（1）霁（{{blank}}）\n（2）**{{blank}}**，再写（{{blank}}）。' },
        { id: 'part:1:a', sequence: 7, blankCount: 2, content: '（3）{{blank}}，{{blank}}。' }
      ];
      window.MingshiV2Api = {
        escapeHtml: x => String(x ?? ''),
        async requestJson(url, { body }) {
          switch (url.slice('/api/v1/art-100d/'.length)) {
            case 'enroll': return { calendar: [], subjects: [{ key: 'cn', label: '语文' }] };
            case 'quiz/active': return { activeQuiz: { attemptId: 'local', subjectKey: 'cn', dayIndex: 1, items,
              draft: JSON.parse(localStorage.getItem('draft')) } };
            case 'quiz/draft': {
              const draft = { ...body, revision: body.revision + 1, savedAt: new Date().toISOString() };
              localStorage.setItem('draft', JSON.stringify(draft));
              return draft;
            }
            case 'submit': window.posted = structuredClone(body); throw Error('模拟交卷失败');
            default: throw Error(url);
          }
        }
      };
      window.MingshiV2Components.Art100d.mount(document.querySelector('main'), {},
        { role: 'student', studentId: 'test', gradeBand: 'art' }, { compact: true });
    });
    await page.locator('[data-quiz-question="0"]').waitFor();
  }
  const row = page.locator('[data-quiz-question="0"]');
  const other = page.locator('[data-quiz-question="1"]');
  const slot = i => row.locator('button[data-quiz-slot="' + i + '"]');
  const blank = i => row.locator('button[data-ink-placeholder="' + i + '"]');
  const mode = type => row.locator('button[data-channel="' + type + '"]').click();
  const canvas = row.locator('canvas');
  const strokes = () => canvas.evaluate(c => c.__hwController.getStrokeCount());
  const tap = x => canvas.tap({ position: { x, y: 65 } });
  const confirm = page.locator('dialog.site-confirm[open]');
  const accept = () => confirm.locator('[data-accept]').click();
  const clear = () => row.locator('[data-quiz-action=clear]').click();
  await open();
  await mode('touch');
  assert.equal(await row.locator('button[data-ink-placeholder]').count(), 3);
  await tap(50);
  await blank(2).click();
  assert.equal(await slot(2).getAttribute('aria-pressed'), 'true');
  assert.match(await row.locator('[data-ink-target]').innerText(), /第\s*3\s*空/);
  assert.match(await slot(0).textContent(), /已手写/);
  assert.match(await slot(1).textContent(), /未作答/);
  assert.equal(await strokes(), 0);
  await tap(100);
  await tap(120);
  await row.locator('[data-quiz-action=undo]').click();
  assert.equal(await strokes(), 1);
  await clear();
  await accept();
  await confirm.locator('[data-cancel]').click();
  assert.equal(await strokes(), 1);
  await clear();
  await accept();
  await confirm.locator('[data-accept]').click();
  assert.equal(await strokes(), 0);
  await slot(0).click();
  assert.equal(await blank(0).getAttribute('aria-pressed'), 'true');
  assert.equal(await strokes(), 1);

  await mode('type');
  await row.locator('input[data-blank="2"]').fill('保留文字草稿');
  assert.equal(await slot(2).getAttribute('aria-pressed'), 'true');
  assert.match(await slot(2).textContent(), /已输入/);
  await mode('pen');
  await canvas.evaluate(c => {
    const { left, top } = c.getBoundingClientRect();
    for (const [type, dx] of [['pointerdown', 0], ['pointermove', 44], ['pointerup', 50]]) {
      c.dispatchEvent(new PointerEvent(type, { pointerId: 8, pointerType: 'pen', bubbles: true,
        clientX: left + 120 + dx, clientY: top + 35 + dx, isPrimary: true }));
    }
  });
  assert.equal(await row.getAttribute('data-filled'), null);
  await other.locator('input[data-blank="0"]').fill('甲');
  await other.locator('input[data-blank="1"]').fill('乙');
  await page.waitForFunction(() => JSON.parse(localStorage.getItem('draft'))?.answers['part:1:a']?.[1] === '乙');
  const draft = await page.evaluate(() => JSON.parse(localStorage.getItem('draft')));
  assert.deepEqual(draft.inkSlots['part:0:a'], { active: 2, counts: [1, 0, 1] });
  assert.equal(draft.strokes['part:0:a'].length, 2);
  assert.equal(draft.answers['part:0:a'][2], '保留文字草稿');
  assert.equal(await page.locator('.art-quiz-dialog').evaluate(el => el.scrollWidth - el.clientWidth), 0);
  await page.setViewportSize({ width: 820, height: 950 });
  await open();
  assert.equal(await blank(2).getAttribute('aria-pressed'), 'true');
  assert.equal(await strokes(), 1);
  assert.equal(await row.locator('input[data-blank="2"]').inputValue(), '保留文字草稿');
  await slot(1).click();
  assert.equal(await strokes(), 0);
  await slot(0).click();
  assert.equal(await strokes(), 1);
  await page.locator('[data-quiz-action=submit]').click();
  await accept();
  await page.waitForFunction(() => window.posted);
  const posted = await page.evaluate(() => window.posted);
  assert.deepEqual(posted.answers, { 'part:1:a': ['甲', '乙'] });
  assert.deepEqual(Object.keys(posted.handwritingImages), ['part:0:a']);
  assert.match(posted.handwritingImages['part:0:a'], /^data:image\/png;base64,/);
  // Check the encoded answer area, excluding automatic labels and separators.
  const ink = await page.evaluate(async () => {
    const img = new Image();
    img.src = window.posted.handwritingImages['part:0:a'];
    await img.decode();
    const sheet = document.createElement('canvas');
    sheet.width = img.width;
    sheet.height = img.height;
    const ctx = sheet.getContext('2d');
    ctx.drawImage(img, 0, 0);
    const height = sheet.height / 3;
    return [0, 1, 2].map(i => ctx.getImageData(56, i * height + 3, sheet.width - 60, height - 6)
      .data.some((value, index) => index % 4 === 0 && value < 100));
  });
  assert.deepEqual(ink, [true, false, true]);
  assert.ok(posted.revision >= draft.revision);
  assert.equal(await strokes(), 1);
  assert.deepEqual(errors, []);
  console.log('PASS multi-blank touch and pen, isolated undo/clear, text, missing middle, resized draft recovery and per-card submission');
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try { await check(browser); } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
