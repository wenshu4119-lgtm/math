// Run from the repository root with Playwright and Chromium. No live accounts or services.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1180, height: 850 }, hasTouch: true, serviceWorkers: 'block' });
    const issues = [];
    page.setDefaultTimeout(4000);
    page.on('pageerror', error => issues.push(error.message));
    await page.route('**/*', route => { issues.push(route.request().url()); return route.abort(); });
    await page.setContent(`<!doctype html><html data-site="art" lang="zh-CN"><body>
      <div id="v2AppShell" data-student-today><button id="read">先学卡片</button><div id="host"></div></div>
      </body></html>`);
    for (const name of ['app-v2', 'art-100d', 'art-120d', 'student-today', 'site-design']) {
      const file = 'frontend/styles/' + name + '.css';
      await page.addStyleTag({ path: name === 'art-100d' ? path.resolve(__dirname, '..', file) : file });
    }
    await page.addScriptTag({ path: 'frontend/components/site-icons.js' });
    await page.addScriptTag({ path: 'frontend/components/art-quiz.js' });
    await page.addScriptTag({ path: path.resolve(__dirname, '../frontend/components/art-100d.js') });
    await page.evaluate(async () => {
      const slot = { week: 2, dayIndex: 8, date: '2026-12-16' };
      const list = [['cn', '语文', 18, 4], ['math', '数学', 10, 2], ['en', '英语', 9, 1],
        ['hist', '历史', 7, 2], ['geo', '地理', 6, 0], ['politics', '政治', 5, 4]];
      const subjects = list.map(([key, label, count, learned]) => {
        const items = Array.from({ length: count }, (_, i) => ({
          id: key + i, sequence: i + 50, chapter: label + '章节', volume: '上册', blankCount: 1,
          frontContent: label + '第' + (i + 1) + '题 {{blank}}', content: '背面答案' + key + i
        }));
        return { key, label, items, learnedIds: [...items.slice(0, learned).map(item => item.id), 'obsolete'],
          progress: { light: 'pending' },
          workload: { cards: count, blanks: count, teacherLimit: key === 'math' ? 4 : 0,
            required: { count: key === 'math' ? 4 : 3, blanks: 4, minutes: 4 }, short: { count: 3 },
            levels: [{ title: '核心必背', count: 4, blanks: 4, minutes: 4 }] } };
      });
      window.demo = { slot, subjects, count: subjects.length, canGrade: true, reads: [], marks: [], quizzes: [] };
      window.renderMathInElement = () => {};
      window.MingshiV2Api = {
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
        async requestJson(route, { body } = {}) {
          if (route.endsWith('/enroll')) return { current: slot, calendar: [slot], subjects };
          if (route.endsWith('/quiz/active')) return { activeQuiz: null };
          if (route.includes('/day?')) {
            demo.reads.push(route);
            const groups = structuredClone(subjects.slice(0, demo.count));
            if (route.endsWith('stage=test')) groups.forEach(group => group.items.forEach(item => { item.content = item.frontContent; }));
            return { dayIndex: slot.dayIndex, scheduledDate: slot.date, subjects: route.endsWith('stage=test') ? groups.filter(g => g.items.length) : groups, canGrade: demo.canGrade };
          }
          if (!route.endsWith('/study-mark')) throw new Error(route);
          demo.marks.push(body);
          if (body.unmastered) return { itemId: body.itemId, unmastered: true };
          if (demo.pause) {
            demo.pause = false;
            await new Promise(resolve => { demo.resume = resolve; });
          }
          if (demo.fail) { demo.fail = false; throw new Error('模拟失败'); }
          subjects.find(group => group.key === body.subjectKey).learnedIds.push(body.itemId);
          return { itemId: body.itemId, learned: body.learned };
        }
      };
      MingshiV2Components.ArtQuiz.open = config => {
        const { subjectKey, short, page, dayIndex } = config;
        demo.quizzes.push({ subjectKey, short, page, dayIndex });
        config.onReturn();
      };
      const art = MingshiV2Components.Art100d;
      const host = document.querySelector('#host');
      const opener = document.querySelector('#read');
      art.mount(host, {}, { role: 'student', studentId: 'fixture', stage: 'art_culture' }, { compact: true });
      await art.ready(host);
      opener.onclick = () => art.open(host, 'recite', opener);
    });
    const read = () => page.click('#read');
    const close = () => page.keyboard.press('Escape');
    const click = selector => page.click(selector);
    const select = key => click('[data-study-subject="' + key + '"]');
    const face = page.locator('[data-card-face]');
    const mark = () => click('[data-study-mark]');
    const total = () => page.locator('.art100d-study progress').evaluate(el => [el.value, el.max]);
    const current = () => face.getAttribute('aria-label');
    const tabs = page.locator('[data-study-subject]');
    const checkWidth = async width => {
      await page.setViewportSize({ width, height: width < 500 ? 770 : 850 });
      const overflow = await page.evaluate(() =>
        [...document.querySelectorAll('dialog, .art100d-study, [data-study-subject], .art100d-study-controls button')]
          .filter(el => el.scrollWidth > el.clientWidth + 1).map(el => el.outerHTML.slice(0, 80)));
      assert.deepEqual(overflow, [], width + 'px');
    };
    await read();
    assert.equal(await tabs.count(), 7);
    assert.deepEqual(await total(), [13, 55]);
    assert.equal(await current(), '语文第 5 张');
    assert.equal(await face.getByText(/背面答案/).count(), 0);
    for (const width of [1180, 768, 650, 390, 320]) await checkWidth(width);
    await click('[data-study-flip]');
    assert.match(await face.textContent(), /背面答案cn4/);
    await page.locator('[data-study-subject="math"]').press('Enter');
    assert.equal(await current(), '数学第 3 张');
    assert.equal(await face.getByText(/背面答案/).count(), 0);
    await page.keyboard.press('ArrowRight');
    await select('en');
    await select('math');
    assert.equal(await current(), '数学第 4 张');
    await page.keyboard.press('ArrowLeft');
    await click('[data-short="starter"]');
    await click('[data-short="assigned"]');
    await click('[data-study-groups]');
    await click('.art100d-study-practice details summary');
    await click('[data-short="0"][data-part="1"]');
    assert.deepEqual(await page.evaluate(() => demo.quizzes), ['starter', 'assigned', '0'].map(short =>
      ({ subjectKey: 'math', short, page: short === '0' ? 1 : 0, dayIndex: 8 })));
    assert.deepEqual(await page.evaluate(() => [demo.reads.length, demo.marks.length]), [1, 0]);
    await click('[data-unmastered]');
    assert.deepEqual(await page.evaluate(() => demo.marks[0]), { dayIndex: 8, subjectKey: 'math', itemId: 'math2', unmastered: true });
    await page.evaluate(() => { demo.fail = true; });
    await mark();
    await page.getByText(/模拟失败/).waitFor();
    assert.deepEqual(await total(), [13, 55]);
    await mark();
    assert.equal(await current(), '数学第 4 张');
    assert.deepEqual(await total(), [14, 55]);
    await click('[data-study-move="-1"]');
    await click('[data-study-continue]');
    assert.equal(await current(), '数学第 4 张');
    assert.deepEqual(await total(), [14, 55]);
    await select('all');
    assert.equal(await current(), '语文第 5 张');
    await page.evaluate(() => { demo.pause = true; });
    await mark();
    await select('cn');
    assert.equal(await page.isDisabled('[data-study-mark]'), true);
    await select('geo');
    await click('[data-study-flip]');
    await page.evaluate(() => demo.resume());
    assert.equal(await current(), '地理第 1 张');
    assert.match(await face.textContent(), /背面答案geo0/);
    assert.deepEqual(await total(), [15, 55]);
    assert.equal(await page.isDisabled('[data-study-move="-1"]'), true);
    await face.evaluate(el => {
      for (const [type, clientX] of [['touchstart', 230], ['touchend', 50]]) {
        const t = new Touch({ identifier: 1, target: el, clientX, clientY: 60 });
        el.dispatchEvent(new TouchEvent(type, { bubbles: true, touches: type === 'touchstart' ? [t] : [], changedTouches: [t] }));
      }
    });
    assert.equal(await current(), '地理第 2 张');
    await select('politics');
    assert.equal(await page.isDisabled('[data-study-move="1"]'), true);
    await mark();
    assert.equal(await page.locator('[data-study-test]').count(), 0);
    await click('[data-study-next="cn"]');
    assert.equal(await current(), '语文第 6 张');
    await close();
    assert.equal(await page.evaluate(() => document.activeElement.id), 'read');
    await read();
    assert.deepEqual(await total(), [16, 55]);
    await close();
    for (const count of [1, 2, 3, 4, 5]) {
      await page.evaluate(count => { demo.count = count; }, count);
      await read();
      assert.equal(await tabs.count(), count + 1);
      await checkWidth(320);
      await close();
    }
    await page.evaluate(() => {
      demo.slot.dayIndex = 101;
      demo.count = 2;
      demo.subjects[0].items = [];
      const math = demo.subjects[1];
      math.items = math.items.slice(0, 3);
      math.learnedIds = [];
    });
    await read();
    assert.equal(await tabs.count(), 2);
    assert.equal(await page.locator('[data-short]').count(), 0);
    await select('math');
    await page.keyboard.press('ArrowRight');
    await mark();
    assert.equal(await current(), '数学第 3 张');
    await mark();
    assert.equal(await current(), '数学第 1 张');
    await mark();
    assert.deepEqual(await total(), [3, 3]);
    await click('[data-study-test]');
    await page.locator('[data-open-quiz="initial"]').waitFor();
    assert.equal(await page.getByText(/背面答案/).count(), 0);
    await close();
    await page.evaluate(() => { demo.canGrade = false; });
    await read();
    assert.equal(await page.locator('[data-study-test]').count(), 0);
    await close();
    await page.evaluate(() => { demo.count = 0; });
    await read();
    await page.getByText('当天暂无可学习的卡片。').waitFor();
    assert.deepEqual(issues, []);
    console.log('PASS: subject cards, navigation, grouped practice, saved marks, delayed responses, review and exam gates');
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
