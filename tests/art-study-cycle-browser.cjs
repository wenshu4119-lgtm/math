// Run with Playwright and a Chromium installation.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 850 } });
    const errors = [];
    let answerImageRequests = 0;
    const imageData = Buffer.from('UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA', 'base64');
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', value => value.accept());
    await page.route(`https://student.test/api/v1/art-120d/images/${'b'.repeat(64)}.webp`, route => {
      answerImageRequests++;
      return route.fulfill({ contentType: 'image/webp', body: imageData });
    });
    await page.route(`https://student.test/api/v1/art-120d/images/${'a'.repeat(64)}.webp`, route =>
      route.fulfill({ contentType: 'image/webp', body: imageData }));
    await page.route('https://student.test/', route => route.fulfill({ contentType: 'text/html', body:
      `<!DOCTYPE html><html lang="zh-CN"><title>今日任务</title><body><div id="v2AppShell"><section id="v2ArtCycleRoot" hidden><div id="v2Art100dRoot" hidden></div>
      <div id="v2Art120dRoot" hidden></div><div data-cycle-review></div></section><main id="compact-today"></main></div></body></html>` }));
    await page.goto('https://student.test/');
    await page.evaluate(() => {
      const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
      window.artAccount = { role: 'student', accountId: 'art-one', studentId: 'art-one', stage: 'art_culture' };
      const state = { activeModule: 'dashboard', stage: 'art_culture', sceneCategory: 'art_full' };
      const slot = { week: 1, weekDay: 5, dayIndex: 5, date: today, restDate: today };
      const calendar = { today, current: slot, calendar: [slot], subjects: [{ key: 'math', label: '数学' }] };
      const cycle = { today, startDate: today, week: 1, dayIndex: 5, phase: 'round1' };
      const card = { id: 'k', sequence: 1, content: '二倍的 3 是 {{blank}}', chapter: '乘法', blankCount: 1 };
      const image = `/api/v1/art-120d/images/${'a'.repeat(64)}.webp`;
      const answerImage = `/api/v1/art-120d/images/${'b'.repeat(64)}.webp`;
      const training = { id: 't', sequence: 1, stem: '哪一个数字最大？', options: ['A. 1', 'B. 3'], gradingMode: 'choice' };
      const written = { id: 't2', sequence: 2, stem: '说明 3 比 1 大的原因。', gradingMode: 'rubric', question_image_url: image };
      const trainingAttempt = { attemptId: 'training', dayIndex: 5, subjectKey: 'math', mode: 'initial' };
      const trainingResult = { attemptId: 'training', light: 'pending', correct: 1, wrong: 0, total: 2, canSelfScore: true,
        items: [{ ...training, correct: true, graded: true, parts: [{ submitted: 'B', expected: 'B', correct: true }] },
          { ...written, graded: false, teacherContent: '差为 2。', analysis: '3 减 1 得 2。', answer_image_url: answerImage,
            parts: [{ submitted: '差为 2', expected: '差为 2。', correct: null }] }] };
      let trainingSubmitted = false;
      const progress = { light: 'pending', total: 1, correct: 0, wrongIds: [], version: 0 };
      const group = { key: 'math', subjectKey: 'math', label: '数学', progress, dayIndex: 5 };
      const board = item => ({ dayIndex: 5, canGrade: true, scheduledDate: today, subjects: [{ ...group, items: [item] }] });
      const geography = { ...group, key: 'geo', subjectKey: 'geo', label: '地理', items: [
        { id: 'geo-day-5', sequence: 2, stem: '根据等高线判断坡度。', options: ['A. 甲', 'B. 乙'], gradingMode: 'choice' }
      ] };
      const weeklyQuestions = [{ ...card, sourceType: '100d', sourceDay: 3 }, { ...training, sequence: 2, sourceType: '120d', sourceDay: 5 }];
      const weekly = { week: 1, opensOn: '周日', available: false, practiceAvailable: true, subjects: [{ subjectKey: 'math', status: 'unstarted' }] };
      const attempt = { id: 'weekly-practice', week: 1, subjectKey: 'math', practice: true, status: 'in_progress', questions: weeklyQuestions };
      const report = { attemptId: attempt.id, light: 'red', attemptCount: 1, correct: 1, wrong: 1, total: 2,
        items: [{ ...weeklyQuestions[0], correct: true, graded: true, submitted: ['6'], expected: ['6'] },
          { ...weeklyQuestions[1], correct: false, graded: true, submitted: 'A', expected: 'B', analysis: '3 最大。' }] };
      const dailyReport = { attemptId: 'recite', light: 'red', correct: 0, wrong: 1, total: 1, attemptCount: 1,
        items: [{ ...card, correct: false, teacherContent: '二倍的 3 是 6', parts: [{ incorrect: true, submitted: '5', expected: '6', correct: false }] }] };
      window.requests = [];
      window.cycleFixture = cycle;
      window.weekFixture = weekly;
      window.MingshiV2Store = { getState: () => state, getStageOverviewStats: () => ({ green: 2, yellow: 1, red: 1, gray: 10 }) };
      window.MingshiV2App = { renderMath() {} };
      window.MingshiV2Api = {
        getSessionAuth: () => window.artAccount,
        getAccessCode: () => '', getRole: () => window.artAccount?.role,
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
        async requestJson(path, { body } = {}) {
          const url = new URL(path, location.href === 'about:blank' ? 'https://local.test' : location.href);
          const route = url.pathname;
          window.requests.push({ route, search: url.search, body });
          if (route === '/api/v1/art-study-cycle/status') return { cycle };
          if (route.endsWith('/art-100d/enroll') || route.endsWith('/art-120d/calendar')) return calendar;
          if (route.endsWith('/quiz/active')) return { activeQuiz: null };
          if (route.endsWith('/art-100d/day')) return board(url.searchParams.get('stage') === 'recite' ? { ...card, content: '二倍的 3 是 6' } : card);
          if (route.endsWith('/art-120d/day')) {
            const daily = board(window.compactFixture ? { ...training, images: [image] } : training);
            return { ...daily, subjects: [...daily.subjects, geography] };
          }
          if (route.endsWith('/art-120d/quiz')) {
            if (url.searchParams.get('subject') === 'geo') {
              return { ...trainingAttempt, attemptId: 'pen', subjectKey: 'geo', items: [written] };
            }
            return trainingSubmitted ? { ...trainingAttempt, submitted: true } : { ...trainingAttempt, items: [training, written] };
          }
          if (route.endsWith('/art-120d/submit')) {
            if (body.attemptId === 'pen') {
              return { ...trainingResult, attemptId: 'pen', correct: 0, total: 1,
                items: [{ ...trainingResult.items[1], parts: [{ submitted: '手写作答', expected: '差为 2。', correct: null }] }] };
            }
            trainingSubmitted = true;
            return trainingResult;
          }
          if (route.endsWith('/art-120d/result')) return trainingResult;
          if (route.endsWith('/art-120d/self-score')) return { ...trainingResult, light: 'green', correct: 2, canSelfScore: false,
            items: trainingResult.items.map(item => ({ ...item, correct: true, graded: true })) };
          if (route.endsWith('/art-120d/quiz/abandon')) return { ok: true };
          if (route.endsWith('/art-100d/review')) return { groups: [] };
          if (route.endsWith('/art-120d/review')) return { groups: [{ ...group, items: [training] }], canGrade: true };
          if (route.endsWith('/art-100d/quiz')) return { attemptId: 'recite', items: [card] };
          if (route.endsWith('/art-100d/submit')) return dailyReport;
          if (route.endsWith('/art-weekly/calendar')) return { today, currentWeek: 1, weeks: [weekly] };
          if (route.endsWith('/art-weekly/start')) return { exam: body.practice ? attempt : { ...attempt, id: 'official', practice: false } };
          if (route.endsWith('/art-weekly/retry')) return { exam: { ...attempt, id: 'retry', questions: [weeklyQuestions[1]] } };
          if (route.endsWith('/art-weekly/abandon')) return { ok: true };
          if (route.endsWith('/art-weekly/submit')) {
            if (body.attemptId === 'official') {
              return { exam: { ...attempt, id: 'official', practice: false, status: 'awaiting_review', canSelfScore: false },
                result: { ...report, wrong: 0, light: 'pending', items: [report.items[0], { ...report.items[1], graded: false }] } };
            }
            return { exam: { ...attempt, status: 'graded' }, result: report };
          }
          if (route.endsWith('/art-mock/papers')) return { subjects: ['math'], papers: [] };
          if (route.endsWith('/art-mock/assignments')) return { assignments: [] };
          throw new Error('Unexpected request ' + path);
        }
      };
      window.mountCycle = () => MingshiV2Components.ArtStudyCycle.mount(document.querySelector('#v2ArtCycleRoot'), state, artAccount);
      window.mountCompact = () => {
        const host = document.querySelector('#v2ArtCycleRoot');
        const root = document.querySelector('#compact-today');
        document.querySelector('#v2AppShell').setAttribute('data-student-today', '');
        MingshiV2Components.ArtStudyCycle.mount(host, state, null);
        const art = MingshiV2Components.ArtStudyCycle.mountToday(host, state, artAccount);
        MingshiV2Components.StudentToday.render(root, state, artAccount, art);
      };
    });
    for (const path of ['frontend/styles/art-100d.css', 'frontend/styles/art-120d.css', 'frontend/styles/art-quiz.css', 'frontend/styles/art-study-cycle.css']) {
      await page.addStyleTag({ path });
    }
    for (const path of ['handwriting-pad.js', 'frontend/components/art-quiz.js', 'frontend/components/art-100d.js', 'frontend/components/art-120d.js',
      'frontend/components/art-mock.js', 'frontend/components/art-mock-student.js', 'frontend/components/art-weekly.js',
      'frontend/components/art-study-cycle.js']) await page.addScriptTag({ path });
    await page.evaluate(() => window.mountCycle());
    await page.getByRole('button', { name: '开始冷启动摸底' }).waitFor();
    assert.equal(await page.locator('#v2ArtCycleRoot > div > section').count(), 3);
    const cycleColumns = () => page.locator('#v2ArtCycleRoot').evaluate(root => getComputedStyle(root).gridTemplateColumns.split(' ').length);
    assert.equal(await cycleColumns(), 3);
    await page.setViewportSize({ width: 390, height: 850 });
    assert.equal(await cycleColumns(), 1);
    await page.getByRole('button', { name: '开始闭卷过关（学生版）', exact: true }).click();
    await page.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: /老师版/ }).filter({ visible: true }).count(), 1); // separate home study entry
    const closed = page.locator('dialog.art-quiz-dialog');
    assert.equal(await closed.getByText('标准答案').count(), 0);
    await closed.getByRole('textbox', { name: '第 1 卡第 1 空' }).fill('5');
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await closed.getByText(/正确率 0%/).waitFor();
    assert.equal(await closed.getByText('你的作答').count(), 1);
    assert.equal(await closed.getByText('标准答案', { exact: true }).count(), 1);
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    const knowledge = page.locator('dialog.art100d-knowledge-dialog');
    await knowledge.getByRole('button', { name: '查看纸卷' }).click();
    assert.equal(await knowledge.getByRole('button', { name: /提交本科.*回填/ }).count(), 0);
    await knowledge.getByRole('button', { name: '关闭', exact: true }).click();
    await page.getByRole('button', { name: '开始今日训练', exact: true }).click();
    const daily = page.locator('dialog.art120d-dialog');
    await daily.getByRole('button', { name: '平板手写' }).click();
    await daily.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    await closed.locator('[data-hw-canvas]').nth(1).waitFor();
    assert.equal(await closed.locator('[data-quiz-status][data-error]').count(), 0);
    assert.equal(await closed.getByRole('button', { name: '提交答卷并查看对错' }).isEnabled(), true);
    assert.equal(answerImageRequests, 0);
    await closed.getByRole('button', { name: '放弃作答' }).click();
    await daily.getByRole('button', { name: '在线作答' }).click();
    await daily.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    await closed.getByRole('checkbox', { name: 'B. 3' }).check();
    await closed.getByRole('textbox', { name: '第 2 题作答' }).fill('差为 2');
    await closed.getByRole('img', { name: '原题图第 1 段' }).waitFor();
    assert.equal(await closed.getByText('标准答案').count(), 0);
    assert.equal(answerImageRequests, 0);
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    const answerCrop = closed.getByRole('img', { name: '标准答案图第 1 段' });
    await answerCrop.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.images].some(img => img.alt === '标准答案图第 1 段' && img.naturalWidth > 0));
    assert.equal(answerImageRequests, 1);
    await closed.getByText('3 减 1 得 2。', { exact: false }).waitFor();
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await daily.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    await closed.getByRole('button', { name: '完成主观题核对并出分' }).click();
    await closed.getByText('绿灯 · 已过关').waitFor();
    assert.deepEqual(await page.evaluate(() => requests.find(item => item.route.endsWith('art-120d/self-score')).body),
      { attemptId: 'training', wrongIds: [] });
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await daily.getByRole('button', { name: /^地理 / }).click();
    await daily.getByRole('button', { name: '查看纸卷' }).click();
    await daily.getByText('根据等高线判断坡度。').waitFor();
    assert.equal(await daily.getByRole('button', { name: /提交本科.*回填/ }).count(), 0);
    assert.equal(await daily.getByText(/查看纸卷答案|打印各科教师版/).count(), 0);
    await daily.getByRole('button', { name: '平板手写' }).click();
    await daily.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    const pad = closed.locator('[data-hw-canvas]');
    await pad.scrollIntoViewIfNeeded();
    const area = await pad.boundingBox();
    await page.mouse.move(area.x + 20, area.y + 30);
    await page.mouse.down();
    await page.mouse.move(area.x + 50, area.y + 45, { steps: 4 });
    await page.mouse.up();
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    const reviewInk = closed.getByRole('img', { name: '你的手写作答' });
    await reviewInk.waitFor();
    assert.match(await reviewInk.getAttribute('src'), /^data:image\/png;base64,/);
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await daily.getByRole('button', { name: '关闭', exact: true }).click();
    await page.getByRole('button', { name: '本周所学周测', exact: true }).click();
    assert.equal(await page.getByRole('button', { name: '开始正式周测' }).count(), 0);
    await page.getByRole('button', { name: '本周随练' }).click();
    await closed.getByRole('textbox', { name: '第 1 题第 1 空' }).fill('6');
    await closed.getByRole('checkbox', { name: 'A. 1' }).check();
    assert.equal(await closed.locator('p.art-quiz-meta').filter({ hasText: /本周已分配 · Day (3|5)/ }).count(), 2);
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await closed.getByText(/正确率 50%/).waitFor();
    await closed.getByRole('button', { name: '只看答对（1）' }).click();
    assert.equal(await closed.locator('.art-quiz-item').count(), 1);
    await closed.getByRole('button', { name: '仅重测本次错题（1 题）' }).click();
    await closed.getByRole('checkbox', { name: 'B. 3' }).waitFor();
    assert.equal(await closed.locator('[data-quiz-question]').count(), 1);
    await closed.getByRole('button', { name: '放弃作答' }).click();
    await page.locator('dialog.art-mock-dialog').getByRole('button', { name: '关闭', exact: true }).click();
    assert.equal(await page.evaluate(() => window.requests.find(item => item.route.endsWith('art-weekly/start')).body.practice), true);
    assert.deepEqual(await page.evaluate(() => window.requests.find(item => item.route.endsWith('art-weekly/retry')).body),
      { mode: 'wrong_only', attemptId: 'weekly-practice' });
    await page.evaluate(() => {
      weekFixture.available = true;
      weekFixture.subjects[0] = { subjectKey: 'math', status: 'graded', practice: true, attemptId: 'weekly-practice', light: 'red', accuracy: 50 };
    });
    await page.getByRole('button', { name: '本周所学周测', exact: true }).click();
    await page.getByRole('button', { name: '开始正式周测' }).click();
    await closed.getByRole('textbox', { name: '第 1 题第 1 空' }).fill('6');
    await closed.getByRole('checkbox', { name: 'B. 3' }).check();
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await closed.getByText(/已交卷，待教师确认主观题/).waitFor();
    assert.equal(await closed.getByRole('button', { name: '完成主观题核对并出分' }).count(), 0);
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await page.locator('dialog.art-mock-dialog').getByRole('button', { name: '关闭', exact: true }).click();
    await page.evaluate(() => {
      cycleFixture.phase = 'round2';
      cycleFixture.dayIndex = 121;
      cycleFixture.week = 21;
      artAccount = { ...artAccount, accountId: 'art-two', studentId: 'art-two' };
      mountCycle();
    });
    await page.getByRole('button', { name: '进入《21–25金考卷》真题考场' }).click();
    await page.getByRole('heading', { name: '真题模拟考场（21–25金考卷）' }).waitFor();
    await page.locator('dialog.art-mock-dialog').getByRole('button', { name: '关闭', exact: true }).click();

    for (const path of ['frontend/styles/site-design.css', 'frontend/styles/student-today.css']) await page.addStyleTag({ path });
    for (const path of ['frontend/components/site-icons.js', 'frontend/components/student-today.js']) await page.addScriptTag({ path });
    let imageRequests = 0;
    await page.route('https://student.test/api/v1/art-120d/images/*.webp', route => {
      imageRequests++;
      return route.fulfill({ contentType: 'image/webp', body: imageData });
    });
    await page.evaluate(() => {
      window.compactFixture = true;
      artAccount = { ...artAccount, accountId: 'art-compact', studentId: 'art-compact' };
      requests.length = 0;
      mountCompact();
    });
    await page.getByRole('heading', { name: '今日任务' }).waitFor();
    assert.equal(await page.locator('#v2ArtCycleRoot').isVisible(), false);
    assert.equal(await page.locator('.student-today-lights li').count(), 4);
    assert.equal(await page.locator('[data-today-step]').count(), 3);
    assert.equal(await page.locator('#compact-today nav, #compact-today p').count(), 0);
    await page.waitForFunction(() => document.querySelector('[data-today-metric="review"]').textContent === '1');
    await page.waitForFunction(() => !document.querySelector('[data-today-metric="practice"]').hasAttribute('data-pending'));
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/quiz')).length), 0);
    assert.equal(imageRequests, 1);

    const reciteCard = page.getByRole('button', { name: '背诵过关 开始', exact: true });
    await reciteCard.focus();
    await page.keyboard.press('Enter');
    await page.getByRole('button', { name: '开始闭卷作答', exact: true }).waitFor();
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-100d/day')).length), 1);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-today-step="recitation"]'));

    await page.getByRole('heading', { name: '基础训练', exact: true }).click({ force: true });
    const trainingDialog = page.locator('dialog.art120d-dialog');
    await trainingDialog.getByRole('button', { name: '查看纸卷' }).click();
    const cachedImage = trainingDialog.getByRole('img', { name: '原题图第 1 段' });
    await cachedImage.waitFor();
    assert.match(await cachedImage.getAttribute('src'), /^blob:/);
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-120d/day')).length), 1);
    assert.equal(imageRequests, 1);
    await trainingDialog.getByRole('button', { name: '关闭', exact: true }).click();

    await page.getByRole('button', { name: '错题复盘 开始', exact: true }).click();
    await trainingDialog.getByRole('button', { name: '开始错题闭卷复测' }).waitFor();
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-120d/review')).length), 1);
    await trainingDialog.getByRole('button', { name: '关闭', exact: true }).click();
    assert.equal(await page.locator('.student-today-grid').evaluate(root => getComputedStyle(root).gridTemplateColumns.split(' ').length), 1);
    if (process.env.ENROLLMENT_AXE_PATH) {
      await page.addScriptTag({ path: process.env.ENROLLMENT_AXE_PATH });
      const violations = await page.evaluate(async () => (await axe.run('#compact-today', {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
      })).violations.map(violation => violation.id));
      assert.deepEqual(violations, []);
    }
    assert.deepEqual(errors, []);
    console.log('Art study cycle browser smoke passed.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
