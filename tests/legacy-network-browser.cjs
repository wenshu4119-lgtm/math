// Exercise real page controls and Chromium's fetch aborts using local fixtures only.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function run(browser, width) {
  const page = await browser.newPage({ viewport: { width, height:840 }, isMobile:width < 600, hasTouch:width < 600 });
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.setDefaultTimeout(7000);
  const documents = {
    '/trial':'public/art-guest-trial.html', '/parent':'public/parent-learning.html', '/quick':'public/enrollment/index.html',
    '/admissions':'public/enrollment/index.html'
  };
  const scripts = ['public/shared/request-deadline.js', 'public/js/art-guest-trial.js', 'public/js/parent-learning-boot.js',
    'frontend/components/parent-study-report.js', 'public/enrollment/quick-assessment.js'];
  await page.route('**/*', async route => {
    const { pathname } = new URL(route.request().url());
    if (documents[pathname]) {
      const allowed = pathname === '/admissions' ? ['public/shared/pwa.js'] : scripts;
      const html = fs.readFileSync(documents[pathname], 'utf8')
        .replace(/<script\b[^>]*>[\s\S]*?<\/script>/ig, tag => allowed.some(path => tag.includes('/' + path)) ? tag : '');
      return route.fulfill({ contentType:'text/html; charset=utf-8', body:html });
    }
    if (scripts.includes(pathname.slice(1))) return route.fulfill({ contentType:'text/javascript', path:pathname.slice(1) });
    if (pathname === '/public/shared/pwa.js') return route.fulfill({ contentType:'text/javascript', path:pathname.slice(1) });
    if (pathname.endsWith('.css') && fs.existsSync('.' + pathname)) return route.fulfill({ contentType:'text/css', path:'.' + pathname });
    if (pathname === '/public/shared/photo-upload.mjs') return route.fulfill({ contentType:'text/javascript', path:pathname.slice(1) });
    if (pathname === '/fixture.png') return route.fulfill({ contentType:'image/png', path:'public/assets/pwa/apple-touch-icon.png' });
    return route.abort();
  });
  await page.addInitScript(() => {
    const timeout = window.setTimeout.bind(window);
    window.setTimeout = (cb, ms, ...args) => timeout(cb, [15000,20000,30000].includes(ms) ? 90 : ms, ...args);
    window.MingshiV2Api = { escapeHtml:String };
    window.MingshiV2Components = {};
    window.requests = [];
    const actualFetch = window.fetch;
    window.fetch = (url, init = {}) => {
      const path = new URL(url, location.href).pathname;
      if (!path.startsWith('/api/')) return actualFetch(url, init);
      const repeat = window.requests.some(row => row.path === path);
      window.requests.push({ path, body:init.body });
      if (!repeat && !path.endsWith('quick-start')) {
        return new Promise((resolve, reject) => init.signal.addEventListener('abort', () => reject(init.signal.reason), { once:true }));
      }
      if (path.endsWith('/session')) return Promise.resolve(Response.json({ ok:true,
        state:{ status:'active', serverNow:Date.now(), expiresAt:Date.now()+7200000, lights:{ gray:9 } } }));
      if (path.endsWith('art-report')) return Promise.resolve(Response.json({ ok:false }, { status:401 }));
      if (path.endsWith('quick-start')) return Promise.resolve(Response.json({ ok:true, proof:'local-proof',
        questions:Array.from({ length:5 }, (_, i) => ({ id:String(i), stem:'题目', difficulty:'基础', options:['甲','乙'] })) }));
      return Promise.resolve(Response.json({ ok:true, bookingProof:'local', report:{ subjectLabel:'数学',
        correctCount:5, questionCount:5, estimatedLessons:0, counts:{ green:5, yellow:0, red:0, gray:0 },
        groups:{ green:['测试'], yellow:[], red:[], gray:[] } } }));
    };
  });
  await page.goto('https://fixture.invalid/trial?view=record');
  await page.locator('#dashboard-status').filter({ hasText:'超时' }).waitFor();
  await page.locator('#retry-connection').click();
  await page.locator('[data-stat=gray]').filter({ hasText:'9' }).waitFor();
  assert.equal(await page.evaluate(() => requests[0].body === requests[1].body), true);
  await page.goto('https://fixture.invalid/parent');
  await page.getByText(/请求超时/).waitFor();
  await page.locator('[data-study-action=retry]').click();
  await page.locator('[data-study-bind]').waitFor();
  await page.goto('https://fixture.invalid/quick?quick=1');
  await page.locator('[data-quick-setup] button[type=submit]').click();
  for (let i = 0; i < 5; i++) {
    await page.locator('[data-quick-question] input[type=radio]').first().check();
    await page.locator('[data-quick-advance]').click();
  }
  await page.locator('[data-quick-status]').filter({ hasText:'超时' }).waitFor();
  assert.equal(await page.locator('[data-quick-question] input[type=radio]').first().isChecked(), true);
  await page.locator('[data-quick-advance]').click();
  await page.locator('[data-quick-report]').filter({ hasText:'5 / 5' }).waitFor();
  assert.equal(await page.evaluate(() => requests.length === 3 && requests[1].body === requests[2].body), true);
  await page.locator('[data-quick-close]').click();
  await page.addScriptTag({ path:'frontend/components/student-today.js' });
  await page.evaluate(() => {
    document.body.innerHTML = '<input id="answer" value="保留作答"><img src="/broken" data-course-image="/fixture.png">';
  });
  await page.getByRole('button', { name:'图片加载失败，重新加载' }).click();
  await page.waitForFunction(() => document.images[0].naturalWidth > 0 && !document.querySelector('button'));
  assert.equal(await page.locator('#answer').inputValue(), '保留作答');
  const photo = await page.evaluate(async () => {
    const { prepareUploadPhoto } = await import('/public/shared/photo-upload.mjs');
    const canvas = document.createElement('canvas');
    canvas.width = 4096;
    canvas.height = 3072;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#222';
    ctx.font = '48px sans-serif';
    ctx.fillText('高三模拟卷 x = 3', 48, 90);
    const png = await new Promise(resolve => canvas.toBlob(resolve));
    canvas.width = canvas.height = 0;
    const { upload, thumbnail } = await prepareUploadPhoto(new File([png], 'exam.png', { type:png.type }), { thumbnail:true });
    const bitmap = await createImageBitmap(upload);
    const dimensions = [bitmap.width, bitmap.height];
    bitmap.close();
    return { dimensions, type:upload.type, size:upload.size, thumb:thumbnail.startsWith('data:image/jpeg;') };
  });
  assert.deepEqual(photo.dimensions, [2200,1650]);
  assert.equal(photo.type, 'image/jpeg');
  assert.equal(photo.thumb, true);
  assert.ok(photo.size > 0 && photo.size <= 2 * 1024 * 1024);
  // Expose the private practice dialog in the isolated fixture without changing the production export.
  await page.addScriptTag({ content:fs.readFileSync('frontend/modules/module-qbank.js', 'utf8')
    .replace('window.MingshiV2Modules.ModuleQbank = {', 'window.MingshiV2Modules.ModuleQbank = { openPractice,') });
  await page.evaluate(async () => {
    window.submissions = [];
    window.MingshiV2Store = {};
    window.MingshiDrillShortcuts = { mount:(_body, actions) => { window.gradeCard = actions.submit; } };
    window.MingshiV2Api.requestJson = async (path, { body } = {}) => {
      if (!path.endsWith('/submit')) return {};
      submissions.push(body);
      if (submissions.length === 1) throw new Error('网络中断');
      if (submissions.length === 3) throw Object.assign(new Error('编号冲突'), { status:409 });
      return { questionResults:body.answers.map(item => ({ questionId:item.questionId, isCorrect:true })) };
    };
    await MingshiV2Modules.ModuleQbank.openPractice({ member:true, owner:'local', stage:'senior', subjectKey:'math' },
      [1,2].map(i => ({ qId:'question' + i, questionType:'单选题', stem:'单选题', options:['甲','乙'], answer:'A' })));
  });
  const cards = page.locator('[data-qb-attempt]');
  await cards.first().locator('input').first().check();
  await cards.first().evaluate(el => window.gradeCard(el));
  await page.locator('[data-qb-retry-one]').click();
  await cards.first().getByText(/作答正确/).waitFor();
  assert.equal(await page.evaluate(() => submissions[0].submissionId === submissions[1].submissionId), true);
  await cards.last().locator('input').first().check();
  await cards.last().evaluate(el => window.gradeCard(el));
  await page.locator('[data-qb-feedback]').filter({ hasText:'编号冲突' }).waitFor();
  assert.equal(await cards.last().locator('input').first().isEnabled(), true);
  await page.locator('[data-qb-submission] button[type=submit]').click();
  await page.locator('[data-qb-result]').first().waitFor();
  assert.equal(await page.evaluate(() => submissions[2].submissionId !== submissions[3].submissionId && submissions[3].answers.length === 1), true);
  await page.goto('https://fixture.invalid/admissions');
  if (width === 390) {
    const install = page.locator('.pwa-install');
    await install.waitFor();
    const geometry = await page.evaluate(() => {
      window.scrollTo({ top:document.documentElement.scrollHeight, behavior:'instant' });
      const guide = document.querySelector('.pwa-install');
      const bar = document.querySelector('.mobile-actions').getBoundingClientRect();
      const rect = guide.getBoundingClientRect();
      return { position:getComputedStyle(guide).position, overlap:Math.max(0, rect.bottom-bar.top), shown:bar.height>0 && rect.height>0 };
    });
    assert.deepEqual(geometry, { position:'static', overlap:0, shown:true });
  } else assert.equal(await page.locator('.pwa-install').count(), 0);
  assert.deepEqual(errors, []);
  console.log('PASS', width, 'timeouts, single-image retry, qbank recovery, PWA layout, 4096px photo', photo);
  await page.close();
}

(async () => {
  const browser = await chromium.launch({ executablePath:process.env.ENROLLMENT_CHROMIUM_PATH });
  try { for (const width of [1440,390]) await run(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
