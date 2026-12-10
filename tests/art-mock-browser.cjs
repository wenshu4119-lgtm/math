// Run with Playwright and a Chromium installation.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const context = await browser.newContext();
    await context.route('http://mock.test/', route => route.fulfill({
      contentType: 'text/html', body: '<main id="entry"></main><div id="assets"></div><button id="staff">Staff</button>'
    }));
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', value => value.accept());
    await page.goto('http://mock.test/');
    await page.evaluate(() => {
      const state = { stage: 'art_culture', sceneCategory: 'art_full' };
      const student = { role: 'student', studentId: 'test', enrolledSubjects: ['math'], stage: 'art_culture' };
      const paper = { id: 'p', title: '2025 全国Ⅰ卷', subject: 'math', totalPoints: 10, durationMinutes: 60, published: true, year: 2025, region: '全国Ⅰ卷', revision: 3,
        questions: [
          { id: 'q1', number: '1', points: 5, kind: 'single', stem: '题干一', choices: [{ key: 'A', text: '选项甲' }, { key: 'B', text: '选项乙' }] },
          { id: 'group', number: '2', points: 0, kind: 'group', stem: '请阅读共用材料' },
          { id: 'q2', number: '2(1)', parentNumber: '2', points: 5, kind: 'subjective', stem: '证明题' }
        ]
      };
      const { questions, ...catalog } = paper;
      const solutions = { ...paper, questions: questions.map(q => ({ ...q, answer: q.id === 'q1' ? 'A' : '标准答案', explanation: '核对解析' })) };
      const attempt = { id: 'a', status: 'in_progress', deadlineAt: new Date(Date.now() + 3600000).toISOString(), totalPoints: 10, revision: 0, answers: {}, handwriting: {} };
      const assignment = { id: 's', paperId: 'p', title: paper.title, subject: 'math', durationMinutes: 60, scheduledDate: '2025-01-01', mode: 'offline' };
      const roster = [{ studentId: 's1', studentAlias: '王同学' }, { studentId: 's2', studentAlias: '李同学' }];
      window.currentSession = student;
      window.savedRequests = [];
      window.MingshiV2Store = { getState: () => state };
      window.MingshiV2Api = {
        getAccessCode: () => '',
        getRole: () => currentSession.role,
        getSessionAuth: () => currentSession,
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
        requestJson: async (url, { body } = {}) => {
          const path = url.split('/art-mock/')[1];
          savedRequests.push({ path, body });
          switch (path.split('?')[0]) {
            case 'papers': return { papers: [catalog, { ...catalog, id: 'bio-paper', subject: 'bio', title: '生物卷' }], subjects: ['math'] };
            case 'papers/p': return { paper: solutions };
            case 'papers/p/edit': {
              if (body.revision !== 3) throw new Error('修订号缺失');
              return { paper: { ...solutions, ...body.paper } };
            }
            case 'assignments': return body ? { assignment } : { assignments: currentSession.role === 'student' ? [] : [assignment] };
            case 'assignments/s': return { assignment, students: roster, paper: solutions };
            case 'assignments/s/grade': {
              roster.forEach(row => { row.status = 'graded'; row.score = row.studentId === 's1' ? 3 : 10; });
              return { students: roster };
            }
            case 'roster': return { students: roster };
            case 'attempts': return body ? { attempt, paper } : { attempts: [{ ...attempt, title: paper.title }] };
            case 'attempts/a': return { attempt, paper };
            case 'attempts/a/save':
              Object.assign(attempt, { answers: body.answers, handwriting: body.handwriting, revision: attempt.revision + 1 });
              return { attempt, paper };
            case 'attempts/a/submit':
              Object.assign(attempt, { status: 'submitted', answers: body.answers, handwriting: body.handwriting,
                score: 5, scores: { q1: 5 }, pendingQuestionIds: ['q2'] });
              return { attempt, paper: solutions };
            case 'attempts/a/self-score':
              return { attempt: { ...attempt, status: 'graded', score: 8, scores: { q1: 5, q2: 3 },
                nodes: [
                  { nodeId: 'node-red', earned: 3, max: 5, accuracy: 60, nextLight: 'red' },
                  { nodeId: 'node-yellow', earned: 4, max: 5, accuracy: 80, nextLight: 'yellow' },
                  { nodeId: 'node-green', earned: 5, max: 5, accuracy: 100, nextLight: 'green' }
                ] }, paper: solutions };
            case 'wrong-book': return { questions: [{ ...solutions.questions[2], title: paper.title, score: 3 }] };
            default: throw new Error('Unexpected mock route ' + url);
          }
        }
      };
      window.MingshiV2App = { renderMath() {} };
    });
    for (const path of ['handwriting-pad.js', 'frontend/components/art-mock.js', 'frontend/components/art-mock-student.js',
      'frontend/components/art-mock-staff.js']) await page.addScriptTag({ path });
    await page.evaluate(() => {
      MingshiV2Components.ArtMock.mountStudent(document.querySelector('#entry'), MingshiV2Store.getState(), currentSession);
      document.querySelector('#staff').onclick = event => MingshiV2Components.ArtMock.openStaff(event.currentTarget);
    });
    await page.getByRole('button', { name: '进入考场' }).click();
    await page.getByRole('button', { name: '开始计时' }).waitFor();
    assert.equal(await page.getByText('生物卷').count(), 0);
    await page.getByRole('button', { name: '开始计时' }).click();
    await page.getByRole('radio', { name: /选项甲/ }).check();
    await page.getByText('答题记录已保存。').waitFor();
    assert.equal(await page.locator('.art-mock-matrix button').count(), 2);
    await page.getByRole('button', { name: '下一题' }).click();
    assert.equal(await page.getByText('请阅读共用材料', { exact: true }).isVisible(), true);
    assert.equal(await page.getByText('标准答案', { exact: true }).count(), 0);
    await page.getByRole('button', { name: '打开手写板' }).click();
    const ink = await page.locator('canvas').boundingBox();
    await page.mouse.move(ink.x + 10, ink.y + 10);
    await page.mouse.down();
    await page.mouse.move(ink.x + 100, ink.y + 45, { steps: 10 });
    await page.mouse.up();
    await page.getByRole('button', { name: '保存笔迹' }).click();
    await page.getByText('答题记录已保存。').waitFor();
    assert.equal(await page.evaluate(() => savedRequests.some(call => /^data:image\//.test(call.body?.handwriting?.q2 || ''))), true);
    await page.getByRole('button', { name: '交卷', exact: true }).click();
    await page.getByRole('spinbutton', { name: /实得分/ }).fill('3');
    await page.getByRole('button', { name: '提交自评并出分' }).click();
    await page.getByText('成绩已出分。').waitFor();
    for (const [light, text] of [['red', '红灯'], ['yellow', '黄灯'], ['green', '绿灯']]) {
      assert.equal(await page.locator(`[data-light="${light}"]`).textContent(), text);
    }
    await page.getByRole('button', { name: '返回我的考试' }).click();
    await page.getByRole('button', { name: '真题错题本', exact: true }).click();
    await page.getByText(/第 2\(1\) 题 · 3/).waitFor();
    await page.getByRole('button', { name: '关闭', exact: true }).click();
    await page.evaluate(() => {
      currentSession = { role: 'admin', accountId: 'staff' };
      MingshiV2Components.ArtMock.mountAssets(document.querySelector('#assets'));
      const priorOpen = window.open;
      window.open = (...args) => {
        const popup = priorOpen(...args);
        popup.print = () => { popup.document.body.dataset.printed = '1'; };
        return popup;
      };
    });
    await page.getByRole('button', { name: '预览与修正' }).first().click();
    await page.getByRole('button', { name: '编辑试卷信息' }).click();
    await page.getByLabel('试卷名称').fill('修订后的标题');
    await page.getByRole('button', { name: '保存修正' }).click();
    await page.getByRole('heading', { name: '修订后的标题' }).waitFor();
    await page.getByRole('button', { name: '关闭', exact: true }).click();
    await page.getByRole('button', { name: 'Staff', exact: true }).click();
    await page.getByRole('button', { name: '选卷并布置' }).click();
    await page.getByRole('button', { name: '查看与布置' }).first().click();
    await page.getByRole('button', { name: '布置阶段模考' }).click();
    await page.getByLabel('考试日期').fill('2025-01-01');
    await page.getByRole('button', { name: '布置考试', exact: true }).click();
    await page.getByText('全班成绩极速回填').waitFor();
    const popupEvent = page.waitForEvent('popup');
    await page.getByRole('button', { name: /批量打印具名学生卷/ }).click();
    const popup = await popupEvent;
    await popup.locator('[data-printed="1"]').waitFor();
    assert.equal(await popup.locator('.exam-copy').count(), 2);
    assert.equal(await popup.getByText('标准答案', { exact: true }).count(), 0);
    assert.match(await popup.locator('body').textContent(), /王同学/);
    await popup.close();
    const answerPopupEvent = page.waitForEvent('popup');
    await page.getByRole('button', { name: '打印教师答案解析卷' }).click();
    const answerPopup = await answerPopupEvent;
    await answerPopup.locator('[data-printed="1"]').waitFor();
    assert.match(await answerPopup.locator('body').textContent(), /标准答案/);
    await answerPopup.close();
    await page.getByRole('button', { name: '选中所有待录学员' }).click();
    await page.locator('[data-mock-grade-row="0"] summary').click();
    await page.locator('[data-mock-grade-row="0"] [data-mock-wrong]').check();
    await page.locator('[data-mock-grade-row="0"] [data-mock-deduction]').fill('2');
    await page.getByRole('button', { name: '提交已选成绩' }).click();
    await page.getByText('已提交 2 位学员的成绩。').waitFor();
    const submitted = await page.evaluate(() => savedRequests.find(call => call.path === 'assignments/s/grade').body.students);
    assert.deepEqual(submitted, [{ studentId: 's1', wrongIds: ['q1'], deductions: { q2: 2 } }, { studentId: 's2', wrongIds: [], deductions: {} }]);
    assert.deepEqual(errors, []);
    console.log('Art mock student, teacher, admin assets and A4 printing browser checks passed.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
