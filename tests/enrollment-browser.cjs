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
(async () => {
 const { serveEnrollmentPage } = await import('../src/enrollment-page.mjs');
 const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH, args: ['--disable-gpu'] });
 try {
  const context = await browser.newContext({ viewport:{ width:375, height:800 }, userAgent:'Mozilla/5.0 Mobile MicroMessenger/8.0' });
  const errors = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  let focus;
  let files;
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (!url.hostname.endsWith('.mrxu.uk')) return route.abort();
    if (url.pathname === '/') {
      const body = await serveEnrollmentPage(new Request(request.url()), { ASSETS:{ fetch:() => new Response(template) } });
      return route.fulfill({ contentType:'text/html; charset=UTF-8', body:await body.text() });
    }
    if (url.pathname.endsWith('/catalog')) return route.fulfill({ json: catalog });
    if (url.pathname.endsWith('/sample')) return route.fulfill({ json: payload });
    if (url.pathname.endsWith('/diagnose')) {
      const body = request.postDataBuffer();
      const parts = await new Response(body, { headers:{ 'content-type':request.headers()['content-type'] } }).formData();
      focus = parts.get('focusQuestions');
      files = parts.getAll('images').map(file => ({ type:file.type, size:file.size }));
      return route.fulfill({ json: { ...payload, sample:false, diagId:'diag_test' } });
    }
    if (url.pathname.startsWith('/public/') || url.pathname === '/favicon.svg') {
      return route.fulfill({ path: '.' + url.pathname });
    }
    return route.abort();
  });
  await page.goto('https://senior.mrxu.uk/');
  await page.waitForSelector('#catalog-content .catalog-card');
  assert.match(await page.title(), /高中九科/);
  assert.match(await page.locator('[data-track-scope]').innerText(), /高中全脱产/);
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 12);
  await page.locator('#expand-catalog').click();
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 18);
  await page.locator('#catalog-search').fill('核心考点 17');
  assert.equal(await page.locator('#catalog-content .catalog-card').count(), 1);
  await page.locator('#catalog-search').fill('');
  await page.getByRole('button', { name: '物化生' }).click();
  assert.deepEqual(await page.locator('#subject-tabs button').allTextContents(), ['物理','化学','生物']);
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
  assert.equal(await page.locator('.diagnosis-metric').count(), 4);
  assert.equal(await page.locator('.trial-solution').getAttribute('open'), null);
  await page.locator('.trial-solution summary').click();
  assert.equal(await page.locator('.trial-solution svg').isVisible(), true);
  await page.locator('#download-handout').click();
  assert.match(await page.locator('#download-handout-status').innerText(), /选择默认浏览器/);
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
  await page.locator('#diagnose-submit').click();
  await page.waitForFunction(() => document.querySelector('#registration-link').href.includes('diag_test'));
  assert.equal(focus, '第8题、第15题');
  assert.equal(files.length, 2);
  assert.ok(files.every(file => file.type === 'image/jpeg' && file.size > 0));
  assert.match(await page.locator('#registration-link').getAttribute('href'), /from=senior.mrxu.uk&diagId=diag_test/);
  const widths = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
  assert.ok(widths[0] <= widths[1]);
  await page.goto('https://art.mrxu.uk/');
  await page.waitForSelector('#art-target');
  await page.locator('#art-target').focus();
  await page.keyboard.press('End');
  assert.match(await page.locator('#art-target-value').innerText(), /480/);
  await page.setViewportSize({ width:320, height:690 });
  let overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
  assert.equal(overflow, false, '320px viewport overflow');
  await page.goto('https://junior.mrxu.uk/');
  await page.waitForSelector('#catalog-content .catalog-card');
  assert.match(await page.locator('[data-track-scope]').innerText(), /武汉/);
  assert.deepEqual(errors, []);
  console.log('Playwright enrollment smoke: 3 hosts, 320/375px layout, catalog, contact, sample, folding, PNG and multipart upload passed');
 } finally {
  await browser.close();
 }
})().catch(error => { console.error(error); process.exitCode=1; });


