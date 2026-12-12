// Run from the project root with Node and Playwright available.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const template = readFileSync('public/enrollment/index.html', 'utf8');
const logoImage = readFileSync('public/assets/enrollment-qrs/junior.png');
const topics = Array.from({ length: 18 }, (_, i) => ({
  nodeId: 'math-' + i, title: '核心考点 ' + i, examFrequencyStars: 1 + (i % 5),
  sourceExamCount: i, motherQuestionCount: i, knowledgeCardCount: 2,
  questionPreview: { questionId: i, stemPreview: '计算 $x^2$' }
}));
const catalogReads = [];
const catalog = { ok:true, subjects: ['math','phys','chem','bio','hist','geo','politics','cn','en'].map(subjectKey => ({
  subjectKey, nodes: [{ nodeId:'topic-' + subjectKey, title:'立体几何', children: topics }]
})) };
const section = { title:'立体几何', textbookReferences:['人教版 第 14 页'], lossReasons:['漏写辅助线'], guidance:'复核采分点' };
const diagramSvg = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><title>辅助线</title><line x1="0" y1="20" x2="20" y2="0" stroke="red"/></svg>';
const payload = {
  ok:true, sample:true, subjectKey:'math', docxUrl:'/api/public/enrollment/handout?sample=1', remainingToday: 4,
  fourColorSummary: { red:[section], yellow:[section], green:[section], gray:[section], estimatedRecoverableTotal:4 },
  recommendations: [{ title:'拔高题', questionId:'q2', stemPreview:'计算 $x^2$' }],
  trialHandout: { topics:[{ ...section, knowledgeCards:[{ title:'辅助线', summary:'作两条高', answerTemplate:'三角形大题' }], questions:[
    { stemText:'计算 $x^2$', answerText:'5 分', explanation:{ format:'four_plus_two', sections:[{ heading:'读题', body:'先画图' }], review:[{ heading:'复核', body:'检查单位' }] }, diagramSvg, solutionDiagramSvg:diagramSvg }
  ]}]}
};
const diagId = 'diag_' + 'a'.repeat(32);
const recognizedItems = [{ itemId:'choice-21', questionNumber: '21', stemText: '完整解答题。\n证明 $x^2+y^2=z^2$ 并说明各边之间的关系。',
  studentAnswer: '手写：先作辅助线并标记 D', gradingMarks: ['red_cross'], gradingAnnotations: ['红笔批注：依据不足'],
  subquestions: [
    { questionNumber: '(1)', stemText: '求第一问的长度。', studentAnswer: '手写：第一问作答完整' },
    { questionNumber: '(2)', stemText: '证明第二问的关系。', gradingAnnotations: ['第二问勾掉一步'] },
    { questionNumber: '(3)', stemText: '讨论第三问的所有情况。', gradingMarks: ['blank'] }
  ] }];
(async () => {
 const { serveArtEnrollment, serveEnrollmentPage } = await import('../src/enrollment-page.mjs');
 const enrollmentEnv = {
   ASSETS: {
     fetch(request) {
       const pathname = new URL(request.url).pathname;
       const type = pathname.endsWith('.png') ? 'image/png'
         : pathname.endsWith('.svg') ? 'image/svg+xml' : pathname.endsWith('.js') ? 'text/javascript; charset=UTF-8'
           : pathname.endsWith('.css') ? 'text/css; charset=UTF-8' : 'text/html; charset=UTF-8';
       const file = pathname === '/public/art-admissions' ? 'public/art-admissions.html' : '.' + pathname;
       return new Response(request.method === 'HEAD' ? null
         : pathname === '/public/enrollment/' ? template : readFileSync(file), { headers: { 'Content-Type': type } });
     }
   }
 };
 const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH, args: ['--disable-gpu'] });
 try {
  const context = await browser.newContext({ viewport:{ width:375, height:800 }, userAgent:'Mozilla/5.0 Mobile MicroMessenger/8.0' });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  let focus;
  let files;
  const attempts = [];
  const trialRequests = [];
  const quickRequests = [];
  const docRequests = [];
  let endFirstDiagnosis;
  const firstDiagnosis = new Promise(resolve => { endFirstDiagnosis = resolve; });
  let endHandout;
  const pendingHandout = new Promise(resolve => { endHandout = resolve; });
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.hostname !== 'mrxu.uk' && !url.hostname.endsWith('.mrxu.uk')) return route.abort();
    const enrollmentRequest = new Request(request.url(), { method: request.method() });
    if (url.hostname === 'art.mrxu.uk') {
      if (url.pathname === '/api/public/referrals/session') {
        return route.fulfill({ json: { ok: true, visitorId: 'browser-fixture', originRef: null, channel: null } });
      }
      if (url.pathname === '/api/v1/art-100d/trial') {
        if (!url.searchParams.has('subject')) return route.fulfill({ json: { subjects: [{ key: 'hist', label: '历史' }] } });
        if (!url.searchParams.has('id')) return route.fulfill({ json: { items: [{ id: 'C1', title: '第一张卡' }, { id: 'C2', title: '第二张卡' }] } });
        if (url.searchParams.get('id') === 'C2') return route.fulfill({ status: 403, json: { code: 'TRIAL_EXHAUSTED', subject: '历史', module: 'knowledge_card' } });
        return route.fulfill({ headers: { 'X-Mrxu-Trial': '1' }, json: { item: { title: '第一张卡', content: '完整历史卡内容', frontContent: '试背 {{blank}}' } } });
      }
      const response = await serveArtEnrollment(enrollmentRequest, enrollmentEnv);
      return route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers),
        body: Buffer.from(await response.arrayBuffer()) });
    }
    if (url.hostname === 'mrxu.uk' && url.pathname === '/login') {
      return route.fulfill({ contentType: 'text/html; charset=UTF-8', body: '<title>主站学员入口</title>' });
    }
    if (url.pathname === '/_browser-deeptutor-fixture') {
      return route.fulfill({ contentType: 'text/html; charset=UTF-8', body: `<!doctype html><div id="workspace"></div>
        <script type="module">import { mountDeepTutorQA } from '/public/modules/deeptutor-qa.js';
        mountDeepTutorQA(document.getElementById('workspace'), { context:{ stage:'senior', subjectKey:'math', paperTrack:'art' },
          api:{ requestJson:async () => ({sessions:[]}) } });</script>` });
    }
    if (['/', '/exam-photo-diagnosis'].includes(url.pathname)) {
      const body = await serveEnrollmentPage(enrollmentRequest, enrollmentEnv);
      return route.fulfill({ contentType:'text/html; charset=UTF-8', body:await body.text() });
    }
    if (url.pathname.endsWith('/quick-start')) {
      quickRequests.push(request.postDataJSON());
      return route.fulfill({ json: { ok:true, proof:'fixture-questions', questions:Array.from({ length:5 }, (_, index) => ({
        id:'quick-' + index, stem:'Complete the sentence ' + (index + 1), mode:'single',
        difficulty:index < 3 ? '基础' : '中档', options:['went','goes','going','go']
      })) } });
    }
    if (url.pathname.endsWith('/quick-submit')) {
      quickRequests.push(request.postDataJSON());
      return route.fulfill({ json:{ ok:true, bookingProof:'fixture-booking',
        report:{ subjectLabel:'高考英语', correctCount:3, questionCount:5, estimatedLessons:1,
          counts:{ green:2, yellow:1, red:1, gray:1 },
          groups:{ green:['一般过去时','主谓一致'], yellow:['非谓语'], red:['定语从句'], gray:['语篇推断'] } } } });
    }
    if (url.pathname.endsWith('/quick-lead')) {
      quickRequests.push(request.postDataJSON());
      return route.fulfill({ json:{ ok:true, booked:true } });
    }
    if (url.pathname === '/test-handout.pdf' || url.pathname.endsWith('/handout')) {
      docRequests.push(url.pathname);
      return route.fulfill({ status:200, headers:{
        'Content-Type':url.pathname.endsWith('.pdf') ? 'application/pdf' : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        'Content-Disposition':url.pathname.endsWith('.pdf') ? 'attachment; filename="test-handout.pdf"' : 'attachment; filename="diagnosis.docx"'
      }, body:'test-document' });
    }
    if (url.pathname.endsWith('/catalog')) {
      const key = url.searchParams.get('subjectKey');
      catalogReads.push([url.hostname,key]);
      return route.fulfill({ json:{...catalog, subjects:catalog.subjects.filter(subject => subject.subjectKey === key)} });
    }
    if (url.pathname.endsWith('/sample')) return route.fulfill({ json: payload });
    if (url.pathname.endsWith('/diagnose')) {
      const body = request.postDataBuffer();
      const parts = await new Response(body, { headers:{ 'content-type':request.headers()['content-type'] } }).formData();
      focus = parts.get('focusQuestions');
      files = await Promise.all(parts.getAll('images').map(async file => ({
        type:file.type, size:file.size, bytes:Buffer.from(await file.arrayBuffer())
      })));
      attempts.push({ id:parts.get('requestId'), files });
      if (attempts.length === 1) {
        await firstDiagnosis;
        return route.fulfill({ status:504, json:{ ok:false, error:'recognition_timeout', message:'504 backend stack', quotaCharged:false, remainingToday:5 } });
      }
      if (attempts.length === 2) return route.fulfill({ status:422, json:{ ok:false, error:'unreadable_image', quotaCharged:false, remainingToday:5 } });
      if (attempts.length === 3) return route.abort('failed');
      if (attempts.length === 4) return route.fulfill({ status:503, json:{ ok:false, error:'enrollment_busy', quotaCharged:false, remainingToday:5 } });
      if (attempts.length > 5) return route.fulfill({ status:403, json:{ code:'TRIAL_EXHAUSTED', subject:'数学', module:'exam_diagnose' } });
      const { trialHandout, docxUrl, ...diagnosis } = payload;
      return route.fulfill({ headers: { 'X-Mrxu-Trial': '1' }, json: { ...diagnosis, sample:false, diagId, recognizedItems, focusItemIds:['choice-21'] } });
    }
    if (url.pathname.endsWith('/trial-handout')) {
      trialRequests.push(request.postDataJSON());
      await pendingHandout;
      return route.fulfill({ json: { ok:true, diagId, trialHandout:payload.trialHandout, docxUrl:`/api/public/enrollment/handout?diagId=${diagId}` } });
    }
    if (url.pathname.startsWith('/public/') || url.pathname.startsWith('/frontend/') || url.pathname === '/favicon.svg') {
      return route.fulfill({ path: '.' + url.pathname });
    }
    return route.abort();
  });
  await page.goto('https://mrxu.uk/exam-photo-diagnosis?quick=1');
  assert.equal(await page.locator('.diagnosis-return a').getAttribute('href'), '/');
  assert.equal(await page.locator('.diagnosis-return').isVisible(), true);
  assert.equal(await page.locator('#diagnosis > .button-primary:first-child[data-open-upload]').count(), 1);
  const quick = page.locator('#quick-assessment-dialog');
  await quick.waitFor({ state:'visible' });
  await quick.locator('[name=track]').selectOption('senior');
  await quick.locator('[name=subjectKey]').selectOption('en');
  await quick.getByRole('button', { name:'开始答题' }).click();
  await quick.locator('[data-quick-progress]').getByText('第 1 / 5 题 · 基础').waitFor();
  for (let index = 0; index < 5; index += 1) {
    if (index === 3) {
      await quick.getByRole('button', { name:'暂时跳过' }).click();
      continue;
    }
    await quick.getByRole('radio').nth(index === 1 ? 1 : 0).check();
    if (index === 2) await quick.getByRole('checkbox', { name:'我对这题不确定' }).check();
    await quick.locator('[data-quick-advance]').click();
  }
  await quick.locator('[data-quick-report]').getByText(/预计 1 次 2h 面授课/).waitFor();
  assert.equal(await quick.locator('[data-quick-light]').count(), 4);
  assert.deepEqual(quickRequests[0], { track:'senior', subjectKey:'en' });
  assert.deepEqual(quickRequests[1].answers.map(item => [item.answer, item.unsure]), [['A',false],['B',false],['A',true],['',false],['A',false]]);
  await quick.getByRole('button', { name:'保存摸底报告' }).click();
  await page.waitForFunction(() => document.querySelector('[data-quick-preview] img').naturalWidth === 840);
  await quick.getByRole('button', { name:'预约诊断' }).click();
  await quick.getByLabel('家长称呼').fill('测试家长');
  await quick.getByLabel('手机号码', { exact:true }).fill('13800000000');
  await quick.getByRole('checkbox', { name:/同意老师/ }).check();
  await quick.getByRole('button', { name:'提交预约' }).click();
  await quick.getByText(/已提交预约/).waitFor();
  assert.deepEqual(quickRequests[2], { proof:'fixture-booking', name:'测试家长', phone:'13800000000', consent:true });
  const reset = quick.locator('[data-quick-reset]');
  const firstPrompt = page.locator('dialog.site-confirm[open]:not([data-final])');
  const finalPrompt = page.locator('dialog.site-confirm[open][data-final]');
  const originalReport = await quick.locator('[data-quick-report]').innerText();
  for (const decision of ['cancel-first','cancel-final','accept']) {
    await reset.click();
    await firstPrompt.locator(decision==='cancel-first'?'[data-cancel]':'[data-accept]').click();
    if (decision !== 'cancel-first') {
      await finalPrompt.locator(decision==='cancel-final'?'[data-cancel]':'[data-accept]').click();
    }
    await page.locator('dialog.site-confirm').waitFor({state:'detached'});
    if (decision !== 'accept') {
      assert.equal(await quick.locator('[data-quick-report]').innerText(),originalReport);
      assert.equal(await quick.locator('[data-quick-preview] img').count(),1);
    }
  }
  await quick.locator('[data-quick-setup]').waitFor({state:'visible'});
  assert.equal(await quick.locator('[data-quick-preview] img').count(),0);
  assert.equal(await quick.locator('[data-quick-report]').textContent(),'');
  assert.equal(quickRequests.length,3);

  await page.goto('https://senior.mrxu.uk/');
  await page.waitForSelector('#catalog-content .catalog-card');
  assert.match(await page.title(), /高中九科/);
  assert.match(await page.locator('[data-track-scope]').innerText(), /高中全脱产/);
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 12);
  assert.deepEqual(catalogReads.at(-1), ['senior.mrxu.uk', 'math']);
  const summaryList = page.locator('.catalog-card summary strong');
  const initial = await summaryList.allTextContents();
  await page.locator('#expand-catalog').click();
  assert.deepEqual((await summaryList.allTextContents()).slice(0, 12), initial);
  assert.ok(await page.locator('.catalog-card').nth(12).locator('summary').evaluate(el => el === document.activeElement));
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 18);
  await page.locator('#catalog-search').fill('核心考点 17');
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 1);
  await page.locator('#catalog-search').fill('');
  await page.getByRole('button', { name: '物化生' }).click();
  assert.deepEqual(await page.locator('#subject-tabs button').allTextContents(), ['物理','化学','生物']);
  await page.locator('#catalog-content .catalog-card').first().waitFor();
  assert.deepEqual(catalogReads.at(-1), ['senior.mrxu.uk','phys']);
  const readsBefore = catalogReads.length;
  await page.locator('#subject-tabs [aria-pressed=true]').click();
  assert.equal(catalogReads.length, readsBefore);
  await page.locator('#catalog-jump').click();
  assert.ok(await page.locator('#chapter-directory').evaluate(e=>e.open));
  await page.locator('#chapter-directory > summary').click();
  await page.locator('.track-switcher summary').click();
  assert.equal(await page.getByRole('navigation', { name:'切换招生学段' }).isVisible(), true);
  await page.keyboard.press('Escape');
  await page.locator('.mobile-actions [data-offline-enrollment]').click();
  assert.match(await page.locator('dialog.mrxu-conversion').innerText(), /18986280310/);
  assert.match(await page.locator('dialog.mrxu-conversion').innerText(), /百步亭现代城一区商铺/);
  assert.match(await page.locator('dialog.mrxu-conversion img').getAttribute('src'), /wechat-contact-qr/);
  await page.locator('dialog.mrxu-conversion button[aria-label="关闭弹窗"]').click();
  await page.locator('#try-sample').click();
  await page.waitForSelector('#diagnosis-results');
  await page.waitForFunction(()=>document.querySelector('#result-title').getBoundingClientRect().top>=
    document.querySelector('.site-header').getBoundingClientRect().bottom+8);
  assert.equal(await page.locator('.diagnosis-metric').count(), 4);
  assert.equal(await page.locator('.trial-solution').getAttribute('open'), null);
  await page.locator('.trial-solution summary').click();
  assert.equal(await page.locator('.trial-solution svg').isVisible(), true);
  const openImage=page.locator('.trial-solution .figure-expand');
  await openImage.scrollIntoViewIfNeeded();
  const anchor=await page.evaluate(()=>scrollY);
  await openImage.click();
  const reader=page.locator('[data-figure-reader]');
  await reader.getByRole('button',{name:'放大',exact:true}).click();
  assert.equal(await reader.locator('[data-reset]').textContent(),'150%');
  await reader.getByRole('button',{name:'横屏旋转'}).click();
  await page.keyboard.press('Escape');
  await reader.waitFor({state:'detached'});
  assert.equal(await openImage.evaluate(node=>node===document.activeElement),true);
  assert.ok(Math.abs(await page.evaluate(()=>scrollY)-anchor)<2);

  await page.locator('#download-handout').click();
  const wechatGuide = page.locator('dialog.wechat-doc-download');
  await wechatGuide.getByRole('heading', { name:'在默认浏览器中保存文档' }).waitFor();
  assert.match(await wechatGuide.innerText(), /右上角 ··· 选择「在默认浏览器中打开」/);
  await wechatGuide.getByRole('button', { name:'我知道了' }).click();
  await page.evaluate(() => {
    const pdf = document.createElement('a');
    pdf.href = '/test-handout.pdf';
    pdf.id = 'test-pdf-download';
    pdf.textContent = '下载 PDF 讲义';
    document.body.prepend(pdf);
  });
  await page.locator('#test-pdf-download').click();
  assert.equal(await wechatGuide.isVisible(), true);
  assert.deepEqual(docRequests, []);
  await wechatGuide.getByRole('button', { name:'我知道了' }).click();
  const ordinaryContext = await browser.newContext({ acceptDownloads:true });
  await ordinaryContext.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.pathname === '/plain') return route.fulfill({ contentType:'text/html', body:'<!doctype html><script defer src="/public/shared/wechat-download.js"></script><a href="/test-handout.pdf">PDF</a><a href="/api/public/enrollment/handout">Word</a>' });
    if (url.pathname === '/public/shared/wechat-download.js') return route.fulfill({ path:'.' + url.pathname });
    if (url.pathname === '/test-handout.pdf') return route.fulfill({ headers:{ 'Content-Disposition':'attachment; filename="test.pdf"' }, body:'pdf' });
    if (url.pathname.endsWith('/handout')) return route.fulfill({ headers:{ 'Content-Disposition':'attachment; filename="test.docx"' }, body:'word' });
    return route.abort();
  });
  const plain = await ordinaryContext.newPage();
  await plain.goto('https://senior.mrxu.uk/plain');
  for (const [name, file] of [['PDF','test.pdf'],['Word','test.docx']]) {
    const [download] = await Promise.all([plain.waitForEvent('download'), plain.getByRole('link', { name }).click()]);
    assert.equal(download.suggestedFilename(), file);
  }
  assert.equal(await plain.locator('.wechat-doc-download').count(), 0);
  await ordinaryContext.close();
  await page.locator('#save-diagnosis').click();
  await page.waitForFunction(() => document.querySelector('#share-image').naturalWidth === 1080);
  const png = await page.evaluate(async () => {
    const response = await fetch(document.querySelector('#share-image').src);
    return [...new Uint8Array(await response.arrayBuffer())];
  });
  assert.deepEqual(png.slice(0,8),[137,80,78,71,13,10,26,10]);
  await page.locator('#share-dialog button[aria-label="关闭诊断长图"]').click();
  await page.locator('.mobile-actions [data-open-upload]').click();
  await page.waitForSelector('#upload-dialog[open]');
  await page.locator('#diagnosis-focus').fill('第8题、第15题');
  await page.locator('#gallery-input').setInputFiles([
    { name:'camera1.png', mimeType:'image/png', buffer:logoImage },
    { name:'camera2.png', mimeType:'image/png', buffer:logoImage }
  ]);
  await page.clock.install();
  await page.clock.pauseAt(new Date(Date.now() + 5000));
  await page.locator('#diagnose-submit').evaluate(button => button.click());
  await page.locator('#diagnosis-progress').waitFor();
  assert.match(await page.locator('#diagnosis-phase').innerText(), /正在高清上传完整试卷/);
  await page.clock.runFor(3500);
  assert.match(await page.locator('#diagnosis-phase').innerText(), /逐题完整识别/);
  await page.clock.runFor(5200);
  assert.equal(await page.locator('#diagnosis-phase').innerText(), '正在比对教材页码和题库，查找对应考点。');
  await page.clock.runFor(7200);
  assert.match(await page.locator('#diagnosis-phase').innerText(), /四色灯盘生成/);
  assert.match(await page.locator('#diagnosis-elapsed').innerText(), /已耗时 15 秒/);
  await page.clock.resume();
  endFirstDiagnosis();
  const failure = page.locator('#upload-failure');
  await failure.waitFor();
  assert.match(await failure.innerText(), /网络波动或识图超时/);
  assert.match(await failure.innerText(), /本次未扣减您的免费体验次数/);
  assert.doesNotMatch(await failure.innerText(), /504|backend stack/);
  assert.equal(await page.locator('#upload-status').innerText(), '');
  assert.equal(await page.locator('#selected-images img').count(), 2);
  assert.equal(await page.locator('#diagnosis-progress').isVisible(), false);

  const retry = page.locator('#retry-diagnosis');
  await retry.click();
  await failure.waitFor();
  assert.match(await failure.innerText(), /画面反光或模糊/);
  await page.locator('#sample-after-failure').click();
  await page.locator('#upload-dialog').waitFor({ state:'hidden' });
  assert.match(await page.locator('#result-note').innerText(), /样卷示例/);
  await page.locator('.mobile-actions [data-open-upload]').click();
  assert.equal(await page.locator('#selected-images img').count(), 2);
  await retry.click();
  await failure.waitFor();
  assert.match(await failure.innerText(), /网络波动或识图超时/);
  assert.match(await failure.innerText(), /重试同一份试卷不会重复扣减体验次数/);
  assert.equal(await page.locator('#selected-images img').count(), 2);
  await retry.click();
  await failure.waitFor();
  assert.match(await failure.innerText(), /当前识别人数较多/);
  await failure.getByRole('button', { name:/免费发送试卷给老师人工诊断/ }).click();
  assert.match(await page.locator('dialog.mrxu-conversion').innerText(), /18986280310/);
  assert.match(await page.locator('dialog.mrxu-conversion img').getAttribute('src'), /wechat-contact-qr/);
  await page.locator('dialog.mrxu-conversion button[aria-label="关闭弹窗"]').click();
  const preloading = page.waitForRequest(request => request.url().endsWith('/trial-handout'));
  await retry.click();
  await page.waitForFunction(diagId => document.querySelector('#registration-link').href.includes(diagId), diagId);
  assert.equal(focus, '第8题、第15题');
  assert.equal(files.length, 2);
  assert.ok(files.every(file => file.type === 'image/jpeg' && file.size > 0));
  assert.match(attempts[0].id, /^[a-f0-9-]{36}$/);
  assert.ok(attempts.every(attempt => attempt.id === attempts[0].id));
  assert.deepEqual(attempts[0].files, attempts.at(-1).files);
  assert.match(await page.locator('#registration-link').getAttribute('href'), /from=senior.mrxu.uk&diagId=diag_[a-f0-9]{32}/);
  assert.equal(await page.locator('#diagnosis-results').isVisible(), true);
  await page.locator('#diagnosis-results [data-trial-access-badge]').waitFor();
  assert.equal(await page.locator('#download-handout').isVisible(), false);
  assert.deepEqual((await preloading).postDataJSON(), { diagId });
  await page.locator('#recognized-paper summary').click();
  const recognized = await page.locator('#recognized-items').innerText();
  for (const expected of ['优先查看', '完整解答题。', 'x^2+y^2=z^2', '先作辅助线', '红笔批注', '第一问', '第二问', '第三问', '空白']) {
    assert.ok(recognized.includes(expected), `missing recognition ${expected}`);
  }
  await page.locator('#generate-handout').click();
  await page.locator('#generate-handout').click();
  assert.deepEqual(trialRequests, [{ diagId }]);
  endHandout();
  await page.locator('#download-handout').waitFor();
  assert.equal(await page.locator('#handout-details').isVisible(), true);
  assert.deepEqual(trialRequests, [{ diagId }]);
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(widths[0] <= widths[1]);
  await page.locator('.mobile-actions [data-open-upload]').click();
  await page.locator('#gallery-input').setInputFiles({ name:'second.png', mimeType:'image/png', buffer:logoImage });
  await page.locator('#diagnose-submit').click();
  const upgrade = page.getByRole('dialog', { name: '会员套餐与开通' });
  await upgrade.waitFor();
  assert.match(await upgrade.innerText(), /您已完成【数学】免费体验/);
  assert.match(await upgrade.innerText(), /许老师，18986280310（微信同号）/);
  await upgrade.getByRole('button', { name:'关闭会员窗口' }).click();
  await upgrade.waitFor({ state: 'hidden' });
  const artPage = await context.newPage();
  artPage.on('pageerror', error => errors.push(error.message));
  const artRequests = [];
  artPage.on('request', request => artRequests.push(new URL(request.url()).pathname));
  for (const width of [320, 390, 1280]) {
    await artPage.setViewportSize({ width, height: 800 });
    const response = await artPage.goto('https://art.mrxu.uk/admissions');
    assert.equal(response.status(), 200);
    assert.equal(await artPage.title(), '艺考文化课 · 考点消灯');
    assert.match(await artPage.getByRole('heading', { level: 1 }).innerText(), /艺考文化课\s*全脱产冲刺/);
    assert.match(await artPage.locator('.scoreline').innerText(), /350\s*520/);
    assert.match(await artPage.locator('#schedule').innerText(), /周二至周日训练，周一复盘/);
    assert.deepEqual(await artPage.locator('#lights h3').allTextContents(),
      ['已过关', '待巩固', '薄弱待消', '未开始']);
    assert.match(await artPage.locator('#lights').innerText(), /90%[\s\S]*80%/);
    await artPage.getByRole('link', { name: '咨询', exact: true }).click();
    assert.equal(new URL(artPage.url()).hash, '#contact');
    await artPage.waitForFunction(() => document.querySelector('#contact img').naturalWidth > 0);
    const phone = artPage.locator('a[href="tel:18986280310"]');
    assert.equal(await phone.innerText(), '许老师，18986280310（微信同号）');
    if (width === 390) {
      const location = await artPage.getByRole('heading', { name: '武汉百步亭' }).boundingBox();
      const contact = await phone.boundingBox();
      assert.equal(contact.x, location.x);
      assert.ok(contact.y >= location.y + location.height);
      const cards = artPage.locator('[data-art-trial-library="card"]');
      await cards.locator('summary').click();
      await cards.locator('select[name="item"] option[value="C1"]').waitFor({ state: 'attached', timeout: 8000 }).catch(async error => {
        throw new Error(`Art card catalog did not load: ${await cards.innerText()}; ${artRequests.join(', ')}; ${errors.join(', ')}`, { cause: error });
      });
      await cards.getByRole('button', { name: '学习知识卡' }).click();
      await cards.getByText('完整历史卡内容', { exact: true }).first().waitFor();
      await cards.getByText('开始自测', { exact: true }).click();
      await cards.getByText(/试背/).waitFor();
      await cards.locator('[name="item"]').selectOption('C2');
      await cards.getByRole('button', { name: '学习知识卡' }).click();
      const artUpgrade = artPage.getByRole('dialog', { name: '会员套餐与开通' });
      await artUpgrade.getByText(/您已完成【历史】免费体验/).waitFor();
      await artUpgrade.getByRole('button', { name:'关闭会员窗口' }).click();
    }
    assert.equal(await artPage.locator('[data-diagnose], [data-lead]').count(), 2);
    assert.equal(await artPage.locator('#catalog-content, #upload-dialog, #v2Art100dRoot, #v2Art120dRoot').count(), 0);
    const artLinks = await artPage.locator('a[href^="https:"]').evaluateAll(links => links.map(link => link.href));
    assert.deepEqual(artLinks.map(link => new URL(link).origin), artLinks.map(() => 'https://mrxu.uk'));
    for (const href of ['https://mrxu.uk/qbank?stage=art_culture&filter=mother', 'https://mrxu.uk/exam-photo-diagnosis?track=art']) {
      assert.ok(artLinks.includes(href));
    }
    const layout = await artPage.locator('.hero').evaluate(hero => {
      const [copy, score] = Array.from(hero.children, child => child.getBoundingClientRect());
      return { stacked: score.top >= copy.bottom, sideBySide: score.left >= copy.right,
        overflow: document.documentElement.scrollWidth > innerWidth };
    });
    await artPage.locator('[data-diagnose] [name="primarySubject"]').selectOption('hist');
    await artPage.locator('[data-diagnose] [name="electiveOne"]').selectOption('geo');
    await artPage.locator('[data-diagnose] [name="electiveTwo"]').selectOption('politics');
    assert.match(await artPage.locator('[data-admission-load]').textContent(),/第 37 天.*56 卡、611 空/);
    await artPage.locator('[data-diagnose] [name="primarySubject"]').selectOption('phys');
    assert.doesNotMatch(await artPage.locator('[data-admission-load]').textContent(),/611 空/);
    assert.equal(layout.overflow, false, 'art admissions viewport overflow at ' + width + 'px');
    assert.equal(width < 760 ? layout.stacked : layout.sideBySide, true);
  }
  const extraArtRequests = artRequests.filter(path => !['/admissions', '/favicon.svg', '/public/shared/assets/wechat-contact-qr.png',
    '/public/styles/art-referral.css', '/public/js/art-referral.js', '/public/styles/site-contact.css', '/frontend/styles/site-design.css',
    '/public/js/site-contact.js', '/frontend/components/site-icons.js', '/api/public/referrals/session','/public/shared/art-workload.js',
    '/public/shared/trial-access.css', '/public/shared/trial-access.js', '/public/js/art-trial-library.js', '/api/v1/art-100d/trial'].includes(path));
  assert.deepEqual(extraArtRequests, []);
  await artPage.getByRole('link', { name: '登录', exact: true }).click();
  assert.equal(new URL(artPage.url()).pathname, '/login');
  assert.equal(new URL(artPage.url()).searchParams.get('track'), 'art');
  const legacyPath = '/student?task=art-120d&day=60';
  const redirect = await serveArtEnrollment(new Request('https://art.mrxu.uk' + legacyPath), enrollmentEnv);
  assert.equal(redirect.status, 302);
  assert.equal(redirect.headers.get('Location'), 'https://mrxu.uk' + legacyPath);
  await artPage.close();
  await page.setViewportSize({ width:320, height:690 });
  await page.goto('https://junior.mrxu.uk/');
  await page.waitForSelector('#catalog-content .catalog-card');
  assert.deepEqual(catalogReads.at(-1), ['junior.mrxu.uk','math']);
  assert.match(await page.locator('[data-track-scope]').innerText(), /武汉/);
  await page.goto('https://mrxu.uk/_browser-deeptutor-fixture');
  await page.getByRole('button', { name:/完整试卷诊断/ }).click();
  const embedded = page.frameLocator('.dtqa-paper-dialog iframe');
  await embedded.getByRole('heading', { name:'完整试卷诊断' }).waitFor();
  assert.equal(await embedded.locator('html').getAttribute('data-enrollment-track'), 'art');
  await embedded.getByRole('button', { name:/完整拍卷诊断/ }).first().click();
  assert.match(await embedded.locator('.upload-tip').innerText(), /每科可免费体验首份完整诊断/);
  assert.equal(await embedded.locator('.diagnosis-return').isVisible(), false);
  assert.equal(await embedded.locator('#diagnosis-subject').inputValue(), 'math');
  await page.getByRole('button', { name:'关闭试卷诊断' }).click();
  assert.equal(await page.locator('.dtqa-paper-dialog').isVisible(), false);
  assert.deepEqual(errors, []);
  console.log('Playwright: standalone art admissions at 320/390/1280px, main-site redirects, junior and senior enrollment, WeChat downloads, diagnostics, booking, and DeepTutor passed');
 } finally {
  await browser.close();
 }
})().catch(error => { console.error(error); process.exitCode=1; });


