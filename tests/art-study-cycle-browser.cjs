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
      const training = { id: 't', selectionMode: 'single', multipleChoice: false, sequence: 1, stem: '哪一个数字最大？', options: ['A. 1', 'B. 3'], gradingMode: 'choice' };
      const written = { id: 't2', sequence: 2, stem: '说明 3 比 1 大的原因。', gradingMode: 'rubric', question_image_url: image };
      const explanation = { hook_line: '先比较两个数，差为正数说明被减数更大。', formula_or_model: '当 $a-b>0$ 时，$a>b$。',
        step_by_step: [{ step_title: '写出差', action: '计算 $3-1=2$。', pitfall: '减法的顺序会改变正负。' },
          { step_title: '比较正负', action: '差 $2>0$，所以 $3>1$。', pitfall: '' }],
        prerequisite_basics: ['完全平方公式'], linked_cards: [{ id: 'art-100d:demo', title: '基本不等式' },
          { id: 'art-100d:pre', title: '完全平方公式' }], linked_guides: [{ id: 'guide-section-2.2', title: '第2.2节' }] };
      const readyDetail = { detail_analysis_status: 'ready', detail_analysis_json: explanation };
      const detailReady = new Promise(resolve => window.releaseDetail = resolve);
      const submissionAccepted = new Promise(resolve => window.acceptTraining = resolve);
      const trainingAttempt = { attemptId: 'training', dayIndex: 5, subjectKey: 'math', mode: 'initial' };
      const trainingResult = { attemptId: 'training', light: 'green', correct: 1, wrong: 0, total: 2,
        autoGradedCount: 1, pendingCount: 1, autoScore: 1, autoMaxScore: 1, canSelfScore: false, awaitingTeacher: true,
        items: [{ ...training, ...readyDetail, correct: true, graded: true, score: 1, maxScore: 1, gradeSource: '系统已评改', parts: [{ submitted: 'B', expected: 'B', correct: true }] },
          { ...written, detail_analysis_status: 'pending', graded: false, score: null, maxScore: 1, gradeSource: '待老师复核', teacherContent: '差为 2。', analysis: '3 减 1 得 2。', answer_image_url: answerImage,
            parts: [{ submitted: '差为 2', expected: '差为 2。', correct: null, pendingReview: true }] }] };
      const redResult = { attemptId: 'training-red', light: 'red', correct: 0, wrong: 1, total: 1,
        items: [{ ...trainingResult.items[0], correct: false, parts: [{ submitted: 'A', expected: 'B', correct: false }] }] };
      let trainingSubmitted = false;
      let mathStudyReads = 0;
      const progress = { light: 'pending', total: 1, correct: 0, wrongIds: [], version: 0 };
      const group = { learnedIds: [], key: 'math', subjectKey: 'math', label: '数学', progress, dayIndex: 5 };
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
      const dailyReport = { attemptId: 'recite', canRetest: false, nextReviewAt: '2026-12-13', light: 'red', correct: 0, wrong: 1, total: 1, attemptCount: 1,
        items: [{ ...card, correct: false, teacherContent: '二倍的 3 是 6', parts: [{ incorrect: true, submitted: '5', expected: '6', correct: false }] }] };
      window.requests = [];
      window.cycleFixture = cycle;
      window.weekFixture = weekly;
      window.MingshiV2Store = { getState: () => state, getStageOverviewStats: () => ({ green: 2, yellow: 1, red: 1, gray: 10 }) };
      window.MingshiV2App = { renderMath() {} };
      window.renderMathInElement = root => {
        for (const formula of root.querySelectorAll('.art120d-detail-model p, [data-knowledge-content] .art100d-content')) {
          if (formula.textContent.includes('$')) formula.dataset.renderMathCalled = 'true';
        }
      };
      window.MingshiV2Api = {
        getSessionAuth: () => window.artAccount,
        getAccessCode: () => '', getRole: () => window.artAccount?.role,
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;'),
        async requestJson(path, { body, cache } = {}) {
          const url = new URL(path, location.href === 'about:blank' ? 'https://local.test' : location.href);
          const route = url.pathname;
          window.requests.push({ route, search: url.search, body, cache });
          if (route === '/api/student/senior-math-jingjiang/documents') {
            return { documents: [{ completedCount: 3, questionCount: 12 }, { completedCount: 1, questionCount: 18 }] };
          }
          if (route === '/api/v1/art-study-cycle/status') return { cycle, hasTrialProgress: true };
          if (route.endsWith('/art-100d/enroll') || route.endsWith('/art-120d/calendar')) return calendar;
          if (route.endsWith('/study-mark')) {
            if (body.unmastered) {
              window.flaggedCard ||= body.itemId === 'k';
              return { itemId:body.itemId, unmastered:true };
            }
            group.learnedIds = group.learnedIds.filter(key => key !== body.itemId);
            if (body.learned) group.learnedIds.push(body.itemId);
            return { itemId: body.itemId, learned: body.learned };
          }
          if (route.endsWith('/quiz/draft')) return { revision: body.revision + 1, savedAt: new Date().toISOString() };
          if (route.endsWith('/quiz/active')) return { activeQuiz: null };
          if (route.endsWith('/art-100d/day')) return board(url.searchParams.get('stage') === 'recite' ?
            { ...card, frontContent: card.content, frontImages: [], content: '二倍的 3 是 6' } : card);
          if (route === '/api/art/120d/study-guide') {
            if (url.searchParams.get('subject') === 'geo') return { ...board(training), subjects: [{ ...geography,
              items: geography.items.map(item => ({ ...item, ...readyDetail, answer: 'A' })) }] };
            mathStudyReads++;
            return { ...board(training), subjects: [{ ...group, items: [
              { ...training, ...readyDetail, answer: 'B' },
              { ...written, ...(mathStudyReads > 1 ? readyDetail : { detail_analysis_status: 'pending' }),
                answer: '差为 2。', answer_image_url: answerImage }
            ], microGuides: [{ topic: '实数大小比较', points: ['若 $a-b>0$，则 $a>b$。'],
              studyGuide: { id: 'guide-section-2.2', title: '实数微讲义' } }] }] };
          }
          if (route.endsWith('/art-120d/day')) {
            const daily = board(window.compactFixture ? { ...training, images: [image] } : training);
            return { ...daily, subjects: [...daily.subjects, geography] };
          }
          if (route.endsWith('/art-120d/quiz')) {
            if (url.searchParams.get('mode') === 'wrong_only') {
              return { ...trainingAttempt, attemptId: 'training-retry', mode: 'wrong_only', items: [training] };
            }
            if (url.searchParams.get('subject') === 'geo') {
              return { ...trainingAttempt, attemptId: 'pen', subjectKey: 'geo', items: [written] };
            }
            return trainingSubmitted ? { ...trainingAttempt, submitted: true } : { ...trainingAttempt, items: [training, written] };
          }
          if (route.endsWith('/art-120d/submit')) {
            if (body.attemptId === 'pen') {
              return { ...trainingResult, attemptId: 'pen', light: 'pending', correct: 0, total: 1,
                autoGradedCount: 0, pendingCount: 1, autoScore: 0, autoMaxScore: 0, canSelfScore: false, awaitingTeacher: true,
                items: [{ ...trainingResult.items[1], detail_analysis_status: 'unavailable',
                  parts: [{ submitted: '手写作答', expected: '差为 2。', correct: null, pendingReview: true }] }] };
            }
            await submissionAccepted;
            trainingSubmitted = true;
            return structuredClone(trainingResult);
          }
          if (route.endsWith('/art-120d/result')) {
            if (url.searchParams.get('attemptId') === 'training-red') return structuredClone(redResult);
            if (!trainingSubmitted) throw Object.assign(new Error('交卷后才能查看'), { status: 404 });
            await detailReady;
            return { ...structuredClone(trainingResult), items: trainingResult.items.map(item => ({ ...item, ...readyDetail })) };
          }
          if (route.endsWith('/art-120d/knowledge-preview')) {
            if (url.searchParams.get('stage') !== 'learn') assertTrainingSubmitted();
            if (window.failKnowledgeOnce) {
              window.failKnowledgeOnce = false;
              throw new Error('临时读取失败');
            }
            const id = url.searchParams.get('id');
            const link = [...explanation.linked_cards, ...explanation.linked_guides].find(item => item.id === id);
            if (link) return { ...link, chapter: '校本资料', stage: 'junior', textbookRef: '九年级上册',
              content: '原文 $a-b>0$。<script>throw new Error("本行只应作文本")</script>' };
          }
          if (route.endsWith('/art-120d/self-score') && body.itemId) {
            trainingResult.selfDecisions = { [body.itemId]:body.decision };
            return {itemId:body.itemId,decision:body.decision};
          }
          if (route.endsWith('/art-120d/self-score')) return { ...trainingResult, light:'pending', correct:1, canSelfScore:false,
            items: trainingResult.items.map(item => item.id==='t2' ? {...item,correct:null,graded:false,gradeSource:'学生自评'} : item) };
          if (route.endsWith('/art-120d/quiz/abandon')) return { ok: true };
          if (route.endsWith('/art-100d/review') && url.searchParams.get('summary') === '1') return {count:window.flaggedCard ? 1 : 0};
          if (route.endsWith('/art-100d/review')) return { groups: window.flaggedCard ? [{...group,items:[{...card,content:'二倍的 3 是 6'}],
            canGrade:false,progress:{...progress,canRetest:false,nextReviewAt:'2026-12-17',wrongIds:['k']}}] : [] };
          if (route.endsWith('/art-120d/review') && url.searchParams.get('summary') === '1') return { count: 2 };
          if (route.endsWith('/art-120d/review')) return { groups: [{ ...group, attemptId: 'training-red',
            progress: { ...progress, light: 'red' }, items: [{ ...training, ...readyDetail }] },
          { ...group, key: 'cn', label: '语文', subjectKey: 'cn', progress: { ...progress, light: 'red' },
            items: [{ ...written, stem: '找出段落的中心句。', detail_analysis_status: 'unavailable',
              answer: '中心句在首段。', analysis: '先定位首段主旨。', answer_image_url: answerImage,
              detail_analysis_links: { linked_guides: explanation.linked_guides } }] }], canGrade: true };
          if (route.endsWith('/art-100d/quiz')) return { attemptId: 'recite', items: [card] };
          if (route.endsWith('/art-100d/submit')) return dailyReport;
          if (route.endsWith('/art-weekly/calendar')) return { today, currentWeek: 1, weeks: [weekly] };
          if (route.endsWith('/art-weekly/start')) return { exam: body.practice ? attempt : { ...attempt, id: 'official', practice: false } };
          if (route.endsWith('/art-weekly/retry')) return { exam: { ...attempt, id: 'retry', questions: [weeklyQuestions[1]] } };
          if (route.endsWith('/art-weekly/abandon')) return { ok: true };
          if (route.endsWith('/art-weekly/submit')) {
            if (body.attemptId === 'official') {
              return { exam: { ...attempt, id: 'official', practice: false, status: 'awaiting_review', canSelfScore: false },
                result: { ...report, wrong: 0, light: 'green', accuracy: 100, items: [report.items[0], { ...report.items[1], graded: false, correct: null, parts: [{submitted:'B',expected:null,correct:null}] }] } };
            }
            return { exam: { ...attempt, status: 'graded' }, result: report };
          }
          if (route.endsWith('/art-mock/papers')) return { subjects: ['math'], papers: [] };
          if (route.endsWith('/art-mock/assignments')) return { assignments: [] };
          throw new Error('Unexpected request ' + path);
        }
      };
      function assertTrainingSubmitted() {
        if (!trainingSubmitted) throw new Error('Protected detail requested before durable submission');
      }
      window.mountCycle = () => MingshiV2Components.ArtStudyCycle.mount(document.querySelector('#v2ArtCycleRoot'), state, artAccount);
      window.mountCompact = () => {
        trainingSubmitted = false;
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
    await page.getByRole('button', { name: '开始全脱产摸底卷' }).waitFor();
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
    assert.equal(await closed.getByRole('button', { name: /仅重测|全科重新/ }).count(), 0);
    const callsBeforeCorrection = await page.evaluate(() => requests.length);
    await closed.getByRole('button', { name: /当堂即时订正/ }).click();
    await closed.getByRole('textbox', { name: '第 1 卡第 1 空' }).fill('6');
    await closed.getByText('核对参考答案').click();
    await closed.getByRole('button', { name: '返回过关结果' }).click();
    await closed.getByText(/正确率 0%/).waitFor();
    assert.equal(await page.evaluate(() => requests.length), callsBeforeCorrection);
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
    await closed.getByRole('radio', { name: 'A. 1' }).check();
    await closed.getByRole('radio', { name: 'B. 3' }).check();
    assert.equal(await closed.getByRole('radio', { name: 'A. 1' }).isChecked(), false);
    await closed.getByRole('textbox', { name: '第 2 题作答' }).fill('差为 2');
    await closed.locator('img[data-question-image]').waitFor();
    assert.equal(await closed.getByText('标准答案').count(), 0);
    assert.equal(answerImageRequests, 0);
    assert.equal(await closed.locator('[data-detail-question]').count(), 0);
    assert.equal(await page.evaluate(() => requests.filter(item => /art-120d\/(?:result|knowledge-preview)$/.test(item.route)).length), 0);
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await page.waitForFunction(() => requests.some(item => item.route.endsWith('/art-120d/submit')));
    assert.deepEqual(await page.evaluate(() => {
      const exchanged = requests.filter(item => /art-120d\/(?:submit|result)$/.test(item.route));
      return exchanged.map(item => [item.route.split('/').at(-1), item.body?.attemptId || new URLSearchParams(item.search).get('attemptId')]);
    }), [['submit', 'training']]);
    assert.equal(answerImageRequests, 0);
    assert.equal(await closed.locator('img[data-answer-image]').count(), 0);
    assert.equal(await closed.locator('[data-detail-question]').count(), 0);
    assert.equal(await closed.locator('[data-quiz-status][data-error]').count(), 0);
    await page.evaluate(() => acceptTraining());
    const answerCrop = closed.getByRole('img', { name: '标准答案图第 1 段' });
    await answerCrop.scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.images].some(img => img.alt === '标准答案图第 1 段' && img.naturalWidth > 0));
    assert.equal(answerImageRequests, 1);
    await closed.getByText('3 减 1 得 2。', { exact: false }).waitFor();
    await closed.getByRole('heading', { name: '零基础详解与知识关联' }).waitFor();
    await closed.locator('.art120d-detail-model [data-render-math-called]').waitFor();
    await closed.getByText('详解准备中，可先查看教师版答案与解析。').waitFor();
    await page.waitForFunction(() => requests.some(item => item.route.endsWith('/art-120d/result')));
    await closed.getByText(/已自动评改 1 题/).waitFor();
    await closed.getByText('系统已评改').first().waitFor();
    await closed.getByText('待老师复核').first().waitFor();
    await closed.locator('.art-quiz-score').getByText('得分 1/1').waitFor();
    for (const width of [1200,390]) {
      await page.setViewportSize({width,height:850});
      assert.equal(await closed.evaluate(d=>[d,...d.querySelectorAll('.art-quiz-summary,.art-quiz-answer-row,.art-quiz-item,.art-quiz-filters')]
        .every(e=>e.scrollWidth<=e.clientWidth+1)),true);
    }
    assert.equal(await closed.getByRole('button', { name: '提交自评，待复核' }).count(), 0);
    await closed.getByRole('button', { name: '待老师复核（1）' }).click();
    assert.equal(await closed.locator('.art-quiz-item').count(), 1);
    await closed.getByRole('button', { name: '全部明细（2）' }).click();
    await page.evaluate(() => releaseDetail());
    await page.waitForFunction(() => document.querySelectorAll('.art120d-detail h4').length === 2);
    const detailCard = closed.locator('.art120d-detail').first();
    assert.deepEqual(await detailCard.locator('[data-detail-dimension] h5').allTextContents(),
      ['一句话破题', '公式 / 模型 / 答题模板卡', '2–4 步拆解', '前置基础补漏']);
    const cardTag = detailCard.getByRole('button', { name: '关联背诵卡：基本不等式' });
    await cardTag.focus();
    await page.keyboard.press('Enter');
    const preview = closed.getByRole('region', { name: '基本不等式', exact: true });
    await preview.getByText(/原文.*本行只应作文本/).waitFor();
    await preview.locator('[data-render-math-called]').waitFor();
    assert.equal(await preview.locator('script').count(), 0);
    assert.equal(await cardTag.getAttribute('aria-expanded'), 'true');
    assert.equal(new URL(page.url()).pathname, '/');
    await page.keyboard.press('Escape');
    await preview.waitFor({ state: 'hidden' });
    assert.equal(await cardTag.evaluate(element => element === document.activeElement), true);
    assert.equal(await cardTag.getAttribute('aria-expanded'), 'false');
    await page.evaluate(() => { window.failKnowledgeOnce = true; });
    await detailCard.getByRole('button', { name: '关联讲义：第2.2节' }).click();
    const guidePreview = page.getByRole('region', { name: '第2.2节', exact: true });
    await guidePreview.getByText('暂时无法读取关联知识原文。').waitFor();
    await guidePreview.getByRole('button', { name: '重新读取原文' }).click();
    await guidePreview.locator('[data-knowledge-content]').getByText(/原文/).waitFor();
    await guidePreview.getByText('初中前置 · 九年级上册 · 校本资料').waitFor();
    await guidePreview.getByRole('button', { name: '关闭预览' }).click();
    await detailCard.getByRole('button', { name: '前置基础：完全平方公式' }).click();
    const basicsPreview = closed.getByRole('region', { name: '完全平方公式', exact: true });
    await basicsPreview.locator('[data-knowledge-content]').getByText(/原文/).waitFor();
    await basicsPreview.getByRole('button', { name: '关闭预览' }).click();
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await daily.getByRole('button', { name: '开始闭卷作答', exact: true }).click();
    await closed.getByText(/已自动评改 1 题/).waitFor();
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
    await closed.getByRole('radio', { name: 'A. 1' }).check();
    assert.equal(await closed.locator('p.art-quiz-meta').filter({ hasText: /本周已分配 · Day (3|5)/ }).count(), 2);
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await closed.getByText(/正确率 50%/).waitFor();
    await closed.getByRole('button', { name: '只看答对（1）' }).click();
    assert.equal(await closed.locator('.art-quiz-item').count(), 1);
    await closed.getByRole('button', { name: '仅重测本次错题（1 题）' }).click();
    await closed.getByRole('radio', { name: 'B. 3' }).waitFor();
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
    await closed.getByRole('radio', { name: 'B. 3' }).check();
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await closed.getByText(/待老师复核 1 题，暂不计分/).waitFor();
    assert.equal(await closed.getByRole('button', { name: '提交自评，待复核' }).count(), 0);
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
      if (route.request().url().endsWith(`${'b'.repeat(64)}.webp`)) return route.fallback();
      imageRequests++;
      return route.fulfill({ contentType: 'image/webp', body: imageData });
    });
    await page.evaluate(() => {
      window.compactFixture = true;
      artAccount = { ...artAccount, accountId: 'art-compact', studentId: 'art-compact' };
      requests.length = 0;
      history.replaceState(null, '', '/student?task=art-100d');
      mountCompact();
    });
    await knowledge.getByRole('heading', { name: '正面 · 语境提示' }).waitFor();
    await page.evaluate(() => {
      document.addEventListener('click', () => {
        window.artTitlesAtClose = document.querySelectorAll('#art100d-dialog-title').length;
      }, { once: true });
    });
    await knowledge.getByRole('button', { name: '关闭', exact: true }).click();
    assert.equal(await page.evaluate(() => window.artTitlesAtClose), 0);
    await page.evaluate(() => history.replaceState(null, '', '/student'));
    await page.getByRole('heading', { name: '今日学习' }).waitFor();
    assert.equal(await page.locator('#v2ArtCycleRoot').isVisible(), false);
    assert.equal(await page.locator('.student-today-lights li').count(), 4);
    assert.equal(await page.locator('.student-today-card').count(), 4);
    assert.equal(await page.locator('[data-today-step]').count(), 7);
    assert.equal(await page.locator('[data-today-metric="handouts"]').textContent(), '4/30');
    assert.equal(await page.locator('#compact-today nav, #compact-today p:visible:not(.priority-copy p)').count(), 0);
    assert.equal(await page.locator('#compact-today [data-priority] .priority-copy p:visible').count(), 1);
    assert.equal(await page.locator('#compact-today [data-priority-start]').count(), 1);
    assert.match(await page.locator('#compact-today [data-priority]').innerText(),/5 分钟/);
    assert.deepEqual(await page.locator('#compact-today [data-duration]').allTextContents(),['5 分钟','15 分钟','30 分钟']);
    assert.equal(await page.locator('#compact-today .student-handout-count summary').textContent(), '高中数学 · 366份精讲');
    assert.equal(await page.locator('#v2AppShell').evaluate(element => getComputedStyle(element).backgroundColor), 'rgb(250, 249, 246)');
    const artCards = page.locator('.student-today-card');
    assert.deepEqual(await artCards.evaluateAll(cards => cards.map(element => getComputedStyle(element).backgroundColor)),
      Array(4).fill('rgb(255, 255, 255)'));
    for (const index of [0, 1, 3]) {
      const rows = await artCards.nth(index).locator('.student-today-card-actions button')
        .evaluateAll(buttons => buttons.map(element => element.getBoundingClientRect().y));
      assert.equal(rows[0], rows[1]);
    }
    await page.waitForFunction(() => document.querySelector('[data-today-metric="review"]').textContent === '2');
    const trialProgress = artCards.nth(2).getByRole('link', { name: '3 天体验记录' });
    await trialProgress.waitFor();
    assert.equal(await trialProgress.getAttribute('href'), '/art');
    await page.waitForFunction(() => !document.querySelector('[data-today-metric="practice"]').hasAttribute('data-pending'));
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/quiz')).length), 0);
    assert.equal(imageRequests, 1);

    assert.equal(await page.evaluate(() => requests.filter(item => item.route.endsWith('/review') && !item.search).length), 0);
    const reciteCard = page.getByRole('button', { name: '先学卡片', exact: true });
    await reciteCard.focus();
    await page.keyboard.press('Enter');
    await knowledge.getByRole('heading', { name: '正面 · 语境提示' }).waitFor();
    assert.equal(await knowledge.getByText('二倍的 3 是 6').count(), 0);
    assert.equal(await knowledge.getByText('乘法', { exact: true }).count(), 1);
    await knowledge.getByRole('button', { name: '翻到背面' }).click();
    await knowledge.getByText('二倍的 3 是 6').waitFor();
    await knowledge.locator('[data-unmastered="k"]').click();
    await knowledge.getByRole('button',{name:'已加入错题复盘'}).waitFor();
    await page.waitForFunction(() => document.querySelector('[data-today-metric="review"]').textContent === '3');
    await knowledge.getByRole('button', { name: '标记已学' }).click();
    await knowledge.getByRole('button', { name: '我已学完，开始闭卷过关' }).click();
    await page.getByRole('button', { name: '开始闭卷作答', exact: true }).waitFor();
    assert.equal(await knowledge.getByText('二倍的 3 是 6').count(), 0);
    // Opened recitation once by direct link and once by keyboard. Both use the same test prefetch.
    assert.deepEqual(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-100d/day'))
      .map(request => new URLSearchParams(request.search).get('stage')).sort()), ['recite','recite','test']);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-today-step="read"]'));
    await reciteCard.click();
    await knowledge.getByRole('button', { name: '我已学完，开始闭卷过关' }).waitFor();
    await knowledge.getByRole('button', { name: '关闭', exact: true }).click();

    assert.deepEqual(await artCards.nth(1).locator('.student-today-card-actions button').allTextContents()
      .then(labels => labels.map(label => label.trim())), ['先学详解', '直接检测']);
    await artCards.nth(1).getByRole('button', { name: '全科周考', exact: true }).waitFor();
    const entry = page.getByRole('button', { name: /每周所学检测/ });
    await page.evaluate(() => {
      weekFixture.available = false;
      weekFixture.subjects = [{ subjectKey: 'math', status: 'not_started' }];
    });
    assert.equal(await page.evaluate(() => requests.filter(r => r.route.includes('/art-weekly/')).length), 0);
    await entry.press('Enter');
    const weeklyPicker = page.getByRole('dialog', { name: '每周所学检测' });
    await weeklyPicker.getByRole('group', { name: '数学' }).getByRole('button', { name: '本周随练' }).waitFor();
    assert.equal(await weeklyPicker.locator('[data-weekly-action="official"]').count(), 0);
    assert.equal(await page.evaluate(() => requests.filter(r => r.route.endsWith('/art-weekly/start')).length), 0);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.activeElement.matches('[data-today-tool="art-weekly"]'));
    await page.getByRole('button', { name: '先学详解', exact: true }).click();
    const trainingDialog = page.locator('dialog.art120d-dialog');
    await trainingDialog.getByRole('heading', { name: '今日逐题详解' }).waitFor();
    await trainingDialog.getByRole('heading', { name: '今日微讲义' }).waitFor();
    await trainingDialog.getByRole('heading', { name: '实数微讲义' }).waitFor();
    await trainingDialog.getByText('哪一个数字最大？').waitFor();
    await trainingDialog.getByText('说明 3 比 1 大的原因。').waitFor();
    const firstQuestion = trainingDialog.locator('.art120d-study-question').first();
    assert.equal(await firstQuestion.locator('[data-detail-dimension]').count(), 4);
    const secondQuestion = trainingDialog.locator('.art120d-study-question').nth(1);
    await secondQuestion.locator('img[data-answer-image]').scrollIntoViewIfNeeded();
    await page.waitForFunction(() => [...document.querySelectorAll('dialog.art120d-dialog img[data-answer-image]')].some(image => image.naturalWidth > 0));
    await secondQuestion.locator('[data-detail-dimension="step_by_step"]').waitFor();
    await firstQuestion.getByRole('button', { name: '关联背诵卡：基本不等式' }).click();
    const studyPreview = trainingDialog.getByRole('region', { name: '基本不等式', exact: true });
    await studyPreview.locator('[data-knowledge-content]').getByText(/原文/).waitFor();
    assert.equal(await page.evaluate(() => new URLSearchParams(requests.findLast(item => item.route.endsWith('art-120d/knowledge-preview')).search)
      .get('stage')), 'learn');
    await studyPreview.getByRole('button', { name: '关闭预览' }).click();
    await firstQuestion.locator('[data-unmastered="t"]').click();
    await firstQuestion.getByRole('button',{name:'已加入错题复盘'}).waitFor();
    assert.deepEqual(await page.evaluate(() => requests.findLast(item => item.route.endsWith('art-120d/study-mark')).body),
      {dayIndex:5,subjectKey:'math',itemId:'t',unmastered:true});
    await firstQuestion.getByRole('button', { name: '标记已看懂' }).click();
    await trainingDialog.getByText('已学懂 1/2 题').waitFor();
    const cta = trainingDialog.getByRole('button', { name: '直接检测（还有未学题目）' });
    assert.equal(await cta.evaluate(element => element.getBoundingClientRect().bottom <= innerHeight), true);
    await trainingDialog.getByRole('button', { name: '地理', exact: true }).click();
    await trainingDialog.getByText('根据等高线判断坡度。').waitFor();
    await trainingDialog.getByRole('button', { name: '数学', exact: true }).click();
    await trainingDialog.getByText('已学懂 1/2 题').waitFor();
    await cta.click();
    await trainingDialog.waitFor({ state: 'detached' });
    await closed.getByRole('radio', { name: 'B. 3' }).waitFor();
    assert.equal(await page.locator('[data-knowledge-preview], [data-detail-dimension], img[data-answer-image]').count(), 0);
    const cachedImage = closed.getByRole('img', { name: '原题图第 1 段' });
    await cachedImage.waitFor();
    assert.match(await cachedImage.getAttribute('src'), /^blob:/);
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-120d/day')).length), 1);
    assert.deepEqual(await page.evaluate(() => requests.filter(request => request.route.endsWith('/study-guide'))
      .map(request => [new URLSearchParams(request.search).get('subject'), request.cache])),
    [['math', 'no-store'], ['math', 'no-store'], ['geo', 'no-store'], ['math', 'no-store']]);
    assert.equal(imageRequests, 1);
    await closed.getByRole('radio', { name: 'B. 3' }).check();
    await closed.getByRole('textbox', { name: '第 2 题作答' }).fill('差为 2');
    const submitCount = () => page.evaluate(() => requests.filter(item => item.route.endsWith('/art-120d/submit')).length);
    const beforeSubmit = await submitCount();
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    const confirmQuiz = page.getByRole('dialog', { name: '确认提交答卷？' });
    await confirmQuiz.getByText(/已作答 2 \/ 2/).waitFor();
    assert.equal(await submitCount(), beforeSubmit);
    assert.equal(await closed.getByText('标准答案', { exact: true }).count(), 0);
    await confirmQuiz.getByRole('button', { name: '继续作答' }).click();
    assert.equal(await closed.getByRole('textbox', { name: '第 2 题作答' }).inputValue(), '差为 2');
    await closed.getByRole('button', { name: '提交答卷并查看对错' }).click();
    await confirmQuiz.getByRole('button', { name: '确认交卷' }).click();
    await closed.getByText('标准答案', { exact: true }).first().waitFor();
    assert.equal(await submitCount(), beforeSubmit + 1);
    await closed.getByText(/已自动评改 1 题/).waitFor();
    await closed.getByRole('button', { name: '返回今日任务' }).click();
    await trainingDialog.getByRole('button', { name: '关闭', exact: true }).click();

    await page.getByRole('button', { name: '错题复盘', exact: true }).click();
    const chooser = page.getByRole('dialog', {name:'选择复盘任务'});
    await chooser.getByRole('button',{name:'背诵错卡 1'}).click();
    await knowledge.locator('[data-review-subject="math"]').click();
    await knowledge.getByText(/2026-12-17/).first().waitFor();
    assert.equal(await knowledge.getByRole('button',{name:'重测消灯'}).count(),0);
    await knowledge.getByRole('button',{name:'关闭',exact:true}).click();
    await page.getByRole('button', { name: '错题复盘', exact: true }).click();
    await chooser.getByRole('button',{name:'基础错题 2'}).click();
    await trainingDialog.getByRole('button', { name: '重测消灯' }).waitFor();
    assert.equal(await page.evaluate(() => requests.filter(request => request.route.endsWith('/art-120d/review') && request.search === '?queue=1').length), 1);
    assert.equal(await trainingDialog.locator('[data-detail-dimension]:visible').count(), 4);
    await trainingDialog.getByText('四维详解与知识关联', { exact: true }).click();
    assert.equal(await trainingDialog.locator('[data-detail-dimension]:visible').count(), 0);
    await trainingDialog.getByText('四维详解与知识关联', { exact: true }).click();
    await trainingDialog.getByRole('button', { name: '关联背诵卡：基本不等式' }).click();
    const drawerPreview = trainingDialog.getByRole('region', { name: '基本不等式', exact: true });
    await drawerPreview.locator('[data-knowledge-content]').getByText(/原文/).waitFor();
    await drawerPreview.getByRole('button', { name: '关闭预览' }).click();
    await trainingDialog.getByRole('button', { name: '查看错题解析' }).click();
    await closed.getByText('红灯 · 需重测').waitFor();
    assert.equal(await closed.getByRole('button', { name: '只看错题（1）' }).getAttribute('aria-pressed'), 'true');
    await closed.getByRole('heading', { name: '零基础详解与知识关联' }).waitFor();
    await closed.getByRole('button', { name: '仅重测本次错题（1 题）' }).click();
    await closed.getByRole('radio', { name: 'B. 3' }).waitFor();
    assert.equal(await closed.locator('[data-detail-question]').count(), 0);
    assert.equal(await closed.locator('img[data-answer-image]').count(), 0);
    assert.equal(await page.evaluate(() => new URLSearchParams(requests.filter(item => item.route.endsWith('art-120d/quiz')).at(-1).search)
      .get('attemptId')), 'training-red');
    await closed.getByRole('button', { name: '放弃作答' }).click();
    const leave = page.locator('dialog.site-confirm[open]');
    await leave.getByRole('button', { name: '继续确认' }).click();
    await leave.getByRole('button', { name: '放弃作答' }).click();
    await trainingDialog.locator('[data-review-subject="cn"]').click();
    assert.equal(await trainingDialog.locator('[data-group]').count(), 1);
    await trainingDialog.getByText('答案 中心句在首段。').waitFor();
    await trainingDialog.getByRole('button', { name: '关联讲义：第2.2节' }).click();
    await guidePreview.locator('[data-knowledge-content]').getByText(/原文/).waitFor();
    const recordedPreview = await page.evaluate(() => Object.fromEntries(new URLSearchParams(requests
      .filter(item => item.route.endsWith('art-120d/knowledge-preview')).at(-1).search)));
    assert.deepEqual(recordedPreview, { day: '5', subject: 'cn', questionId: 't2', type: 'guide', id: 'guide-section-2.2' });
    await guidePreview.getByRole('button', { name: '关闭预览' }).click();
    await trainingDialog.getByRole('button', { name: '关闭', exact: true }).click();
    assert.equal(await page.locator('.student-today-grid').evaluate(root => getComputedStyle(root).gridTemplateColumns.split(' ').length), 1);
    // P1-10: both queues available, then recitation only. The main action must
    // never route a recitation-only learner into an empty practice list.
    await page.evaluate(() => {
      const original = window.MingshiV2Api.requestJson;
      window.MingshiV2Api.requestJson = async (path, options) => {
        if (path.includes('/art-100d/review?queue=1&summary=1')) return { count:3, groups:[] };
        if (path.includes('/art-120d/review?queue=1&summary=1')) return { count:window.onlyCards ? 0 : 2 };
        return original(path, options);
      };
      artAccount = { ...artAccount, accountId:'two-queues', studentId:'two-queues' };
      mountCompact();
    });
    const mainReview = page.locator('[data-today-step="review"]');
    await page.waitForFunction(() => document.querySelector('[data-today-metric="review"]').textContent === '5');
    await mainReview.click();
    await chooser.getByRole('button',{name:'背诵错卡 3'}).waitFor();
    await chooser.getByRole('button',{name:'基础错题 2'}).waitFor();
    await chooser.getByRole('button',{name:'关闭'}).click();
    await page.evaluate(() => {
      window.onlyCards = true;
      artAccount = { ...artAccount, accountId:'cards-only', studentId:'cards-only' };
      mountCompact();
    });
    await page.waitForFunction(() => document.querySelector('[data-today-metric="review"]').textContent === '3');
    await mainReview.click();
    await knowledge.waitFor();
    await knowledge.getByRole('button',{name:'关闭',exact:true}).click();
    // The weekly picker uses its own calendar, including when training failed to load.
    await page.evaluate(() => {
      const original = MingshiV2Api.requestJson;
      MingshiV2Api.requestJson = async (path, opts) => {
        if (path.includes('/art-120d/calendar')) throw new Error('训练日历不可用');
        return original(path, opts);
      };
      history.replaceState(null, '', '/student?task=art-weekly');
      artAccount = { ...artAccount, accountId:'weekly-link', studentId:'weekly-link' };
      mountCompact();
    });
    await weeklyPicker.getByRole('button', { name: '本周随练' }).waitFor();
    await weeklyPicker.getByRole('button', { name: '关闭' }).click();
    await entry.waitFor();
    assert.equal(await page.locator('[data-today-tool="weekly"]').count(), 0);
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
