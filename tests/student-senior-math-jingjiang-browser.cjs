// Local Playwright integration test. Set HANDOUT_SCREENSHOTS for optional PNG captures.
// No external requests. The login form, session, workspace and handout routes run through the Worker.
const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const { d1, loadQuestions, png } = require('./helpers/senior-math-d1.cjs');

const project = path.resolve(__dirname, '..');
const origin = 'https://mrxu.uk';
const api = '/api/student/senior-math-jingjiang';
const output = process.env.HANDOUT_SCREENSHOTS;
const password = crypto.randomUUID();
const read = file => readFileSync(path.join(project, file));
const errors = [];
const delayedCatalog = new WeakMap();
const requests = [];

function asset(request) {
  const file = new URL(request.url).pathname.slice(1) || 'index.html';
  const mime = { '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' }[path.extname(file)];
  if (!mime || file.includes('..')) return new Response(null, { status: 404 });
  return new Response(read(file), { headers: { 'content-type': mime } });
}

// Only unrelated dashboard data is stubbed.
function overview(pathname) {
  const day = { week: 1, dayIndex: 1, date: new Date().toISOString().slice(0, 10) };
  if (pathname.endsWith('/recitation/offline/summary')) return { ok: true, total: 1, passed: 0 };
  if (pathname.endsWith('/recitation/offline/pack')) return { ok: true, date: day.date, items: [] };
  if (/art-100d\/enroll|art-120d\/calendar/.test(pathname)) return { current: day, calendar: [day], today: day.date, subjects: [] };
  if (pathname.endsWith('/art-study-cycle/status')) return { cycle: { ...day, phase: 'round1' } };
  if (pathname.endsWith('/day')) return { subjects: [{ items: [{}], progress: { light: 'pending' } }] };
  if (pathname.endsWith('/review')) return { groups: [], count: 0 };
  return {};
}

async function login(browser, worker, env, name, mobile) {
  const context = await browser.newContext({ serviceWorkers: 'block', hasTouch: mobile, isMobile: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 } });
  const page = await context.newPage();
  page.setDefaultTimeout(Number(process.env.HANDOUT_TEST_TIMEOUT)||8000);
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route('**/*', async route => {
    const incoming = route.request();
    const url = new URL(incoming.url());
    if (url.origin !== origin) return route.abort();
    try {
      const request = new Request(url, { method: incoming.method(), headers: await incoming.allHeaders(), body: incoming.postDataBuffer() });
      const p = url.pathname;
      const pending=delayedCatalog.get(incoming.frame().page());
      if(pending && p===api+'/documents'){
        pending.requested.resolve();
        await pending.release.promise;
      }
      const response = ['/login', '/student'].includes(p) || p.startsWith('/api/auth/') || p.startsWith(api)
        ? await worker.fetch(request, env) : p.startsWith('/api/') ? Response.json(overview(p)) : asset(request);
      const body = Buffer.from(await response.arrayBuffer());
      if (p.startsWith(api)) requests.push({
        url, status: response.status, body: response.headers.get('content-type')?.includes('json') ? body.toString() : '',
        submitted: p === api + '/submit' ? incoming.postDataJSON().id : null
      });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body });
    } catch (error) {
      errors.push([url.pathname,String(error)]);
      console.error('Isolated route failed',url.pathname,error.message);
      await route.abort().catch(()=>{});
    }
  });
  await page.goto(origin + '/login');
  const form = page.locator('#accountLoginForm');
  await form.locator('[name=identifier]').fill(name);
  await form.locator('[name=password]').fill(password);
  await form.locator('[type=submit]').click();
  await page.waitForURL('**/student**');
  await page.reload();
  await page.locator('.student-today-grid').waitFor();
  assert.ok((await page.context().cookies()).some(c => c.name === 'mrxu_session' && c.httpOnly));
  return page;
}

async function capture(page, name) {
  if (!output) return;
  mkdirSync(output, { recursive: true });
  await page.screenshot({ path: path.join(output, name + '.png'), timeout:45000,animations: 'disabled', fullPage: name.startsWith('home-') });
}

async function verifyGrid(page, width, columns) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
  const grid = page.locator('.student-today-grid');
  await grid.locator('[data-today-metric][data-pending]').first().waitFor({ state: 'detached' });
  const geometry = await grid.evaluate(grid => {
    const cards = [...grid.querySelectorAll('.student-today-card')];
    return {
      titles: cards.map(card => card.querySelector('h2').innerText),
      columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      widths: cards.map(card => card.getBoundingClientRect().width),
      baselines:cards.map(card=>card.querySelector('[data-primary-action]').getBoundingClientRect().top),
      heights: cards.map(card => card.getBoundingClientRect().height),
      rows: cards.map(card => card.getBoundingClientRect().top),
      styles: cards.map(card => {
        const css = selector => getComputedStyle(card.querySelector(selector));
        return [getComputedStyle(card).backgroundColor, getComputedStyle(card).borderTopWidth, getComputedStyle(card).borderRadius,
          getComputedStyle(card).boxShadow, getComputedStyle(card).padding, css('h2').fontSize, css('h2').fontWeight,
          css('.student-today-card-icon').width, css('.student-today-card-icon').height, css('.student-today-metric').borderRadius,
          css('[data-primary-action]').height, css('[data-primary-action]').borderRadius];
      }),
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  });
  assert.deepEqual(geometry.titles, ['背诵过关', '基础训练', '错题复盘', '高中数学精品']);
  assert.equal(geometry.columns, columns);
  assert.equal(new Set(geometry.rows).size, 4 / columns);
  assert.ok(Math.max(...geometry.widths) - Math.min(...geometry.widths) < 1);
  if (columns === 4) assert.equal(new Set(geometry.heights).size, 1);
  if (columns===4) assert.ok(Math.max(...geometry.baselines)-Math.min(...geometry.baselines)<2,JSON.stringify(geometry.baselines));
  assert.ok(geometry.overflow <= 1);
  assert.deepEqual(geometry.styles[0].slice(0, 2), ['rgb(255, 255, 255)', '1px']);
  for (const style of geometry.styles) assert.deepEqual(style, geometry.styles[0]);
  console.log(width + 'px', columns + ' columns', geometry.widths);
}

async function verifyTabRecovery(page) {
  const context = page.context();
  assert.equal(await page.locator('[data-today-step=handouts] span').last().textContent(), '选学精讲');
  assert.equal(await page.locator('[data-today-step=handouts-practice] span').last().textContent(), '开始自测');
  assert.match(await page.locator('.student-handout-count').textContent(), /正式学生账号均可选学/);
  let attempt = 0;
  await page.route('**/assets/problem?**', route => {
    attempt++;
    if (attempt === 1) return route.abort();
    if (attempt === 2) return route.fulfill({ status:404, body:'' });
    if (attempt === 3) return route.fulfill({ status:200, contentType:'image/png', body:'invalid png' });
    return route.fallback();
  });
  await page.route('**/katex.min.css', route => route.abort(), { times: 1 });
  await page.locator('[data-today-step=handouts-practice]').click();
  await page.locator('[data-question-id=q3] [name=answer]').fill('未交答案');
  await page.getByRole('button', { name:'公式暂以原文显示，重新加载公式' }).click();
  await page.locator('[data-question-id=q1] .katex').first().waitFor();
  for (const name of ['图片加载失败，重新加载', '找不到图片，重试', '图片无法解码，重试']) {
    await page.getByRole('button', { name }).click();
  }
  await page.waitForFunction(()=>{
    const image=document.querySelector('[data-question-id=q1] img');
    return image?.complete && image.naturalWidth>0 && !image.dataset.retrying;
  });
  await page.locator('[data-question-id=q1] img').evaluate(img => img.decode());
  assert.equal(await page.locator('[data-question-id=q3] [name=answer]').inputValue(), '未交答案');
  await page.locator('[data-question-id=q4] [data-choice=C]').click();
  await page.locator('[data-question-id=q4] [data-choice=A]').click();
  await page.locator('.sh-search input').fill('空间向量');
  await page.locator('[data-handout-doc=doc2]').click();
  await page.locator('[data-question-id=q6] [name=answer]').fill('未交第二讲');
  const round = await page.evaluate(() => Object.keys(localStorage).find(key =>
    key.startsWith('student-handouts:v2:') && key.endsWith('["doc2","q6"]')).split('["doc2","q6"]')[0]);
  await page.close();
  const fresh = await context.newPage();
  fresh.setDefaultTimeout(Number(process.env.HANDOUT_TEST_TIMEOUT)||10000);
  fresh.on('pageerror', error => errors.push(error.message));
  await fresh.goto(origin + '/student');
  await fresh.locator('[data-today-step=handouts]').click();
  assert.equal(await fresh.locator('[data-question-id=q6] [name=answer]').inputValue(), '未交第二讲');
  await fresh.locator('.sh-search input').fill('集合');
  await fresh.locator('[data-handout-doc=doc1]').click();
  assert.equal(await fresh.locator('[data-question-id=q3] [name=answer]').inputValue(), '未交答案');
  assert.deepEqual(await fresh.locator('[data-question-id=q4] [aria-pressed=true]').allTextContents(), ['A', 'C']);
  assert.equal(await fresh.locator('article[data-question-id]:focus').getAttribute('data-question-id'), 'q4');
  assert.equal(await fresh.locator('[data-answer],[data-explanation]').count(), 0);
  await fresh.locator('[data-handout-end]').click();
  await finishPractice(fresh);
  await fresh.locator('[data-handout-start]').waitFor();
  assert.ok(await fresh.evaluate(scope => Object.keys(localStorage).every(key => !key.startsWith(scope)), round));
  await fresh.locator('[data-handout-close]').click();
  console.log('PASS closed tab recovery, chapter and question isolation, multiple selection and round cleanup');
  return fresh;
}

async function verifyReader(page, handouts) {
  const dialog = page.locator('dialog[data-handouts]');
  const question = n => dialog.locator('article[data-question-id=q' + n + ']');
  const countRevealed = async n => {
    assert.equal(await dialog.locator('[data-answer]:visible').count(), n);
    assert.equal(await dialog.locator('[data-explanation]:visible').count(), 4 * n);
  };
  const submit = async (n, result) => {
    await question(n).locator('[data-submit]').click();
    await question(n).locator('[data-result=' + result + ']').waitFor();
    await question(n).getByText('第' + n + '题解析步骤4').waitFor();
  };
  const close = async () => {
    await dialog.locator('[data-handout-close]').click();
    await dialog.waitFor({ state: 'detached' });
  };

  await page.locator('[data-today-step=handouts]').click();
  await question(5).locator('[data-answer]').waitFor();
  await countRevealed(5);
  assert.ok(await dialog.locator('[data-handout-end]').isHidden());
  for (const title of ['关联公式与核心知识点', '破题思维引导', '零基础分步推导', '易错点与避坑提醒']) {
    assert.equal(await dialog.getByText(title, { exact: true }).count(), 5);
  }
  await question(1).locator('[data-stem] .katex').first().waitFor();
  for (const selector of ['[data-stem] img', '[data-explanation] img']) {
    const img = question(1).locator(selector);
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(image => image.decode());
    assert.ok(await img.evaluate(image => image.naturalWidth > 0));
  }
  await capture(page, 'desktop-browse');

  // Check synchronous removal before the practice round-trip completes.
  const marker = requests.length;
  await dialog.locator('[data-handout-start]').click({ trial: true });
  assert.equal(await dialog.locator('[data-handout-start]').evaluate(btn => {
    btn.click();
    return document.querySelectorAll('dialog[data-handouts] :is([data-answer],[data-explanation])').length;
  }), 0);
  await question(1).locator('[data-choice=A]').waitFor();
  await countRevealed(0);
  assert.ok(await dialog.locator('[data-handout-start]').isHidden());
  assert.ok(requests.slice(marker).some(({ url }) => url.searchParams.get('mode') === 'practice'));
  await capture(page, 'desktop-practice');
  await question(1).locator('[data-choice=A]').focus();
  await page.keyboard.press('2');
  await submit(1, 'correct');
  await countRevealed(1);
  await question(2).locator('[data-choice=A]').focus();
  await page.keyboard.press('b');
  await submit(2, 'wrong');
  await countRevealed(2);
  assert.match(await question(2).innerText(), /回答有误.*B/);
  assert.match(await dialog.locator('[data-handout-counter]').innerText(), /2\s*\/\s*5/);
  assert.equal(await question(3).locator('[data-explanation]').count(), 0);
  await capture(page, 'desktop-wrong');

  await question(2).locator('[data-redo]').click();
  await countRevealed(1);
  assert.equal(await question(2).locator('[data-choice][aria-pressed=true]').count(), 0);
  assert.equal(await question(1).locator('[data-answer]').count(), 1);
  await question(2).locator('[data-choice=D]').click();
  await submit(2, 'wrong');
  assert.equal(handouts.prepare("SELECT wrong_count FROM senior_math_handout_student_progress WHERE question_id='q2'").get().wrong_count, 1);
  await question(3).getByRole('textbox').fill('8');
  await submit(3, 'correct');
  assert.ok(await page.evaluate(() => Object.keys(localStorage).every(key =>
    !key.startsWith('student-handouts:v2:') || !key.endsWith('["doc1","q3"]'))));
  for (const option of ['C', 'A']) await question(4).locator('[data-choice=' + option + ']').click();
  await submit(4, 'correct');
  await countRevealed(4);
  await dialog.locator('[data-handout-end]').click();
  await finishPractice(page);
  await question(5).locator('[data-answer]').waitFor();
  await countRevealed(5);
  await close();
  await page.locator('[data-today-metric=handouts]').filter({ hasText: '4/6' }).waitFor();
  assert.match(await page.locator('[data-handout-breakdown]').textContent(), /已作答 4 题，最近答对 3 题，精讲错题 1 题/);
  // An unreadable success and a transient HTTP failure must not erase previously marked work.
  let failure=0;
  const failDoc=async route=>{
    if(!route.request().frame().url().includes('view=report'))return route.fallback();
    failure++;
    if(failure===1)return route.fulfill({status:200,json:{}});
    if(failure===2)return route.fulfill({status:503,json:{error:'unavailable'}});
    return route.fallback();
  };
  await page.route('**/api/student/senior-math-jingjiang/documents',failDoc);
  await page.goto(origin+'/student?view=report');
  const report=page.locator('[data-handout-report]');
  await report.getByRole('button',{name:'重新读取'}).waitFor();
  assert.equal(failure,2);
  assert.doesNotMatch(await report.innerText(),/0 题|暂无内容|已作答/);
  await page.unroute('**/api/student/senior-math-jingjiang/documents',failDoc);
  await report.getByRole('button',{name:'重新读取'}).click();
  await report.getByText(/已作答 4 题，最近答对 3 题，精讲错题 1 题/).waitFor();
  assert.match(await report.innerText(),/最近作答.*北京时间/);
  assert.doesNotMatch(await page.locator('body').innerText(),/还没有考评报告/);
  await report.locator('[data-report-handouts=wrong]').click();
  await question(2).locator('[data-answer]').waitFor();
  assert.equal(await dialog.locator('article[data-question-id]').count(),1);
  await close();
  await report.locator('[data-report-handouts=wrong]').waitFor();
  assert.match(page.url(),/view=report/);
  await page.goto(origin+'/student');

  await page.locator('[data-today-tool=handouts-wrong]').click();
  await question(2).locator('[data-answer]').waitFor();
  assert.equal(await dialog.locator('article[data-question-id]').count(), 1);
  await close();

  const direct = requests.length;
  await page.locator('[data-today-step=handouts-practice]').click();
  await question(5).locator('[data-submit]').waitFor();
  await countRevealed(0);
  assert.ok(requests.slice(direct).every(({ body }) => !body.includes('解析步骤')));
  // Leaving the native dialog must not finish this practice on another device.
  const round = () => handouts.prepare('SELECT practice_id FROM senior_math_handout_student_practice').get()?.practice_id;
  const started = round();
  assert.ok(started);
  const finishes = () => requests.filter(({ url }) => url.pathname === api + '/finish').length;
  const before = finishes();
  await question(3).getByRole('textbox').fill('未提交草稿');
  for (const option of ['A', 'C']) await question(4).locator('[data-choice=' + option + ']').click();
  await dialog.locator('.sh-search input').fill('空间向量');
  await dialog.locator('[data-handout-doc=doc2]').click();
  await question(6).getByRole('textbox').fill('0');
  const leave=dialog.getByRole('button',{name:/暂离/});
  assert.equal(await leave.getAttribute('aria-description'),'保留当前位置与未交草稿');
  await leave.click();
  await dialog.waitFor({ state: 'detached' });
  await page.locator('[data-today-step=handouts]').click();
  await question(6).getByRole('textbox').waitFor();
  assert.equal(await question(6).getByRole('textbox').inputValue(), '0');
  assert.equal(round(), started);
  assert.equal(finishes(), before);
  await countRevealed(0);
  await dialog.locator('.sh-search input').fill('集合');
  await dialog.locator('[data-handout-doc=doc1]').click();
  assert.equal(await question(3).getByRole('textbox').inputValue(), '未提交草稿');
  assert.deepEqual(await question(4).locator('[data-choice][aria-pressed=true]').allTextContents(), ['A', 'C']);
  await submit(5, 'check');
  await question(5).locator('[data-self=true]').click();
  await question(5).locator('[data-result=check]').getByText(/待教师复核/).or(question(5).locator('[data-result=check]').filter({hasText:'待教师复核'})).first().waitFor();
  await countRevealed(1);
  await page.keyboard.press('Escape');
  await dialog.waitFor({ state: 'detached' });
  await page.locator('[data-today-step=handouts-practice]').click();
  await question(5).getByText('本轮已提交，可重做').waitFor();
  assert.match(await dialog.locator('[data-handout-counter]').innerText(), /1\s*\/\s*5/);
  assert.equal(round(), started);
  assert.equal(finishes(), before);
  await countRevealed(0);
  await dialog.getByRole('button', { name: /结束本轮自测/ }).click();
  await finishPractice(page);
  await dialog.locator('[data-handout-start]').waitFor();
  assert.equal(round(), undefined);
  assert.equal(finishes(), before + 1);
  await dialog.locator('[data-handout-start]').waitFor();
  await close();
  await page.locator('[data-today-metric=handouts]').filter({ hasText: '5/6' }).waitFor();
  assert.match(await page.locator('[data-handout-breakdown]').textContent(),/1 题待教师复核/);
  await page.goto(origin+'/student?view=report');
  await report.getByText(/待教师复核 1 题/).waitFor();
  await page.goto(origin+'/student');
  await page.locator('[data-today-metric=handouts]').filter({ hasText: '5/6' }).waitFor();
  assert.equal(handouts.prepare('SELECT count(*) AS n FROM senior_math_handout_progress').get().n, 0);
}

async function verifyMobile(page) {
  await verifyGrid(page,390,1);
  const catalog={requested:Promise.withResolvers(),release:Promise.withResolvers()};
  delayedCatalog.set(page,catalog);
  await page.locator('[data-today-step=handouts]').click();
  const loading=page.locator('.sh-paper[aria-busy=true] .sh-message');
  try{
    await Promise.all([loading.waitFor(),catalog.requested.promise]);
    const visible=await loading.evaluate(el=>{
      let opacity=1;
      for(let p=el;p;p=p.parentElement)opacity*=Number(getComputedStyle(p).opacity);
      return [opacity,getComputedStyle(el).color];
    });
    assert.deepEqual(visible,[1,'rgb(52, 68, 90)']);
    console.log('PASS mobile slow handout request, full contrast with no ancestor opacity');
  } finally {delayedCatalog.delete(page);catalog.release.resolve();}
  const dialog = page.locator('dialog[data-handouts]');
  const start = dialog.locator('[data-handout-start]');
  await start.waitFor();
  await dialog.locator('[data-stem] .katex').first().waitFor();
  assert.ok(await dialog.locator('[data-handout-end]').isHidden());
  const bounds = await start.boundingBox();
  assert.ok(bounds.x + bounds.width <= 390 && bounds.x > 180 && bounds.y < 160, JSON.stringify(bounds));
  const title = await dialog.locator('.sh-heading h2').boundingBox();
  assert.ok(title.x + title.width <= bounds.x || title.y + title.height <= bounds.y);
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await capture(page, 'mobile-browse');
  await dialog.locator('[data-question-id=q5]').scrollIntoViewIfNeeded();
  assert.equal((await start.boundingBox()).y, bounds.y);
  await start.click();
  await dialog.locator('[data-choice=B]').first().waitFor();
  assert.ok(await start.isHidden());
  assert.equal(await dialog.locator('[data-handout-end]').textContent(), '结束自测并看解析');
  assert.equal(await dialog.locator('[data-handout-end]').innerText(), '结束自测');
  assert.match(await dialog.locator('[data-handout-end]').getAttribute('aria-label'), /查看全部解析/);
  const header=(await dialog.locator('.sh-paper').boundingBox()).y;
  const topic=await dialog.locator('.sh-scroll-title').boundingBox();
  assert.ok(topic.y>=header&&topic.y+topic.height<150);
  assert.equal(header,56);
  for(const ctrl of ['[data-handout-end]','[data-handout-close]','[data-handout-directory]','.sh-jump']){
    const box=await dialog.locator(ctrl).boundingBox();
    assert.ok(box.height>=44&&box.y>=0&&box.y+box.height<=header+1);
  }
  console.log('mobile practice toolbar',header,'px');
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await capture(page, 'mobile-practice');
  const first = dialog.locator('[data-question-id=q1]');
  await first.locator('.sh-options li').nth(1).locator('.sh-rich').click();
  assert.equal(await first.locator('[data-choice=B]').getAttribute('aria-pressed'),'true');
  await first.locator('[data-submit]').click();
  await first.locator('[data-result=correct]').waitFor();
  assert.equal(await dialog.locator('[data-explanation]').count(), 4);
  await dialog.locator('[data-handout-end]').click();
  await finishPractice(page);
  await start.waitFor();
  await dialog.locator('[data-handout-close]').click();
  await dialog.waitFor({ state: 'detached' });
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }));
  await page.locator('[data-today-tool=handouts-catalog]').click();
  await dialog.locator('input[type=search]').fill('空间向量');
  await capture(page, 'mobile-directory');
  await dialog.locator('[data-handout-doc=doc2]').click();
  await dialog.getByText('零向量的模是多少？').waitFor();
  assert.equal(await dialog.locator('[data-answer]').count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function verifyManual(page, env) {
  const { manualQuestionAction } = await import('../src/manual-question-admin.mjs');
  const store = new Map();
  const packed = env.SENIOR_MATH_HANDOUT_ASSETS;
  env.SENIOR_MATH_HANDOUT_ASSETS = {
    async put(key, data, metadata) { store.set(key, { bytes: await new Response(data).arrayBuffer(), ...metadata }); },
    async head(key) { return store.has(key) ? { size: store.get(key).bytes.byteLength } : null; },
    async get(key, options) {
      if (options) return packed.get(key, options);
      const asset = store.get(key);
      return asset && { ...asset, size: asset.bytes.byteLength, body: new Response(asset.bytes).body };
    },
    async delete(key) { store.delete(key); }
  };
  const draft = {
    requestId: crypto.randomUUID(), target: 'handout', runId: 'demo', docId: 'doc1', afterId: 'q1',
    type: 'multiple', options: ['$1$', '$2$', '$3$', '$4$', '$5$', '$6$'], answers: ['A', 'F'],
    stem: '求方程 $x^2-7x+6=0$ 的根。', knowledge: '一元二次方程', guide: '找两数之积',
    analysis: '因式分解 $$(x-1)(x-6)=0$$', pitfall: '两根都要选', images: {}
  };
  for (const slot of ['stem', 'analysis']) {
    const { image } = await manualQuestionAction(env, 'upload', {
      ...draft, slot, dataUrl: 'data:image/png;base64,' + png.toString('base64')
    });
    draft.images[slot] = image;
  }
  const { id } = await manualQuestionAction(env, 'save', draft);
  assert.equal(store.size, 2);
  await page.locator('[data-today-step=handouts-practice]').click();
  const dialog = page.locator('dialog[data-handouts]');
  const question = dialog.locator('article[data-question-id="' + id + '"]');
  await question.locator('[data-submit]').waitFor();
  assert.equal(await question.locator('h3').innerText(), '第 1-1 题');
  assert.equal(await question.locator('[data-answer],[data-explanation]').count(), 0);
  await question.scrollIntoViewIfNeeded();
  await question.locator('[data-stem] .katex').waitFor();
  assert.equal(await question.locator('.sh-options .katex').count(), 6);
  await question.locator('[data-stem] img').evaluate(img => img.decode());
  await question.locator('[data-choice=F]').focus();
  await page.keyboard.press('f');
  await page.keyboard.press('1');
  await question.locator('[data-submit]').click();
  await question.locator('[data-result=correct]').waitFor();
  await question.locator('[data-explanation] .katex-display').waitFor();
  await question.locator('[data-explanation] img').evaluate(img => img.decode());
  assert.equal(await question.locator('[data-explanation]').count(), 4);
  assert.equal(await dialog.locator('[data-answer]').count(), 1);
  await capture(page, 'desktop-manual-handout');
  await dialog.locator('[data-handout-end]').click();
  await finishPractice(page);
  await dialog.locator('[data-handout-start]').waitFor();
  await dialog.locator('[data-handout-close]').click();
  await dialog.waitFor({ state: 'detached' });
}

async function finishPractice(page) {
  const prompt=page.locator('dialog.site-confirm[open]');
  await prompt.locator('[data-accept]').click();
  await page.locator('dialog.site-confirm[open][data-final] [data-accept]').click();
  await prompt.waitFor({state:'hidden'});
}


async function verifyDeviceDrafts(browser,worker,env,db) {
  const desktop=await login(browser,worker,env,'test-cloud',false);
  const phone=await login(browser,worker,env,'test-cloud',true);
  const sid=await phone.evaluate(()=>window.MingshiV2Api.getSessionAuth().studentId);
  for(const device of [desktop,phone]){
    await device.exposeFunction('readSyncedPage',()=>db.prepare(
      "SELECT json_extract(value_text,'$.documentId') id FROM senior_math_handout_student_sync WHERE slot='@view' AND student_id=?"
    ).get(sid)?.id||'');
  }
  // Poll the saved bookmark. Periodic credential and draft reads may keep
  // the browser busy indefinitely without changing the learner's position.
  const open=async page=>{
    await page.locator('[data-today-step=handouts-practice]').click();
    await page.locator('dialog[data-handouts] [data-question-id] .sh-form').first().waitFor();
  };
  const at=(page,id='q3')=>page.locator('[data-question-id='+id+']');
  const field=(page,id)=>at(page,id).locator('[name=answer]');
  const refresh=page=>page.evaluate(()=>window.dispatchEvent(new Event('online')));
  const dialog=page=>page.locator('dialog[data-handouts]');
  const sync=async (page,id='q3')=>at(page,id).locator('.sh-sync[data-state=saved]').waitFor();
  await open(desktop);
  await field(desktop).fill('先试一个值');
  await sync(desktop);
  await at(desktop,'q4').locator('[data-choice=A]').click();
  await at(desktop,'q4').locator('[data-choice=C]').click();
  await sync(desktop,'q4');
  await desktop.locator('.sh-search input').fill('空间向量');
  await desktop.locator('[data-handout-doc=doc2]').click();
  await field(desktop,'q6').fill('第二讲的位置');
  await sync(desktop,'q6');
  await dialog(desktop).locator('[data-handout-close]').click();
  await dialog(desktop).waitFor({state:'detached'});
  await desktop.waitForFunction(async()=>await readSyncedPage()==='doc2');
  assert.ok(db.prepare("SELECT 1 FROM senior_math_handout_student_sync WHERE slot='@view' AND json_extract(value_text,'$.documentId')='doc2'").get());
  assert.equal(await phone.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('student-handouts:')).length),0);
  await phone.evaluate(()=>{
    const put=Storage.prototype.setItem;
    Storage.prototype.setItem=function(k,v){
      if(k.startsWith('student-handouts:'))throw new DOMException('disk full','QuotaExceededError');
      return put.call(this,k,v);
    };
  });
  await open(phone);
  assert.equal(await field(phone,'q6').inputValue(),'第二讲的位置');
  if(await phone.locator('.sh-search input').isHidden()) await phone.locator('[data-handout-directory]').click();
  await phone.locator('.sh-search input').fill('集合');
  await phone.locator('[data-handout-doc=doc1]').click();
  assert.equal(await field(phone).inputValue(),'先试一个值');
  assert.deepEqual(await at(phone,'q4').locator('[data-choice][aria-pressed=true]').allTextContents(),['A','C']);
  assert.equal(await phone.locator('[data-answer],[data-explanation]').count(),0);
  await phone.waitForFunction(async()=>await readSyncedPage()==='doc1');
  await open(desktop);
  if(await field(desktop).isHidden()) {
    await desktop.locator('.sh-search input').fill('集合');
    await desktop.locator('[data-handout-doc=doc1]').click();
  }
  await field(desktop).waitFor();
  // Freeze the phone's draft link only. All other traffic remains in the test Worker.
  await phone.route('**/continuity',route=>route.abort('internetdisconnected'));
  await field(phone).fill('手机断网草稿');
  await at(phone).locator('.sh-sync[data-state=offline]').waitFor();
  await field(desktop).fill('电脑新改动');
  await sync(desktop);
  await phone.unroute('**/continuity');
  await refresh(phone);
  const panel=at(phone).locator('.sh-sync[data-state=conflict]');
  await panel.waitFor();
  assert.equal(await field(phone).inputValue(),'手机断网草稿');
  await panel.locator('summary').click();
  assert.equal(await panel.locator('.sh-cloud-copy').innerText(),'电脑新改动');
  await panel.getByRole('button',{name:'采用云端'}).click();
  await phone.locator('dialog.site-confirm [data-accept]').click();
  await phone.locator('dialog.site-confirm[data-final] [data-cancel]').click();
  assert.equal(await field(phone).inputValue(),'手机断网草稿');
  assert.ok(await panel.isVisible());
  await panel.getByRole('button',{name:'保留本机'}).click();
  await finishPractice(phone);
  await sync(phone);
  assert.equal(await phone.evaluate(()=>Object.keys(localStorage).filter(k=>k.startsWith('student-handouts:')).length),0);
  await refresh(desktop);
  await desktop.waitForFunction(()=>document.querySelector('[data-question-id=q3] [name=answer]')?.value==='手机断网草稿');
  await field(desktop).fill('8');
  await at(desktop).locator('[data-submit]').click();
  await at(desktop).locator('[data-result=correct]').waitFor();
  await refresh(phone);
  await phone.waitForFunction(()=>document.querySelector('[data-question-id=q3] [name=answer]')?.value==='');
  assert.equal(await at(phone).locator('[data-answer],[data-explanation]').count(),0);
  assert.equal(await dialog(phone).evaluate(el=>el.scrollWidth<=el.clientWidth+1),true);
  await dialog(phone).locator('[data-handout-end]').click();
  await phone.locator('dialog.site-confirm [data-cancel]').click();
  assert.equal(await dialog(phone).locator('[data-handout-end]').isVisible(),true);
  await dialog(phone).locator('[data-handout-end]').click();
  await finishPractice(phone);
  await dialog(phone).locator('[data-handout-start]').waitFor();
  await refresh(desktop);
  await desktop.getByText(/其他页面已切换自测/).waitFor();
  assert.equal(await desktop.locator('[data-answer],[data-explanation]').count(),0);
  await phone.context().close();
  await desktop.context().close();
  console.log('PASS separate browser devices, cloud bookmark, choice/text drafts, offline conflict, both cancels, remote submit and round change');
}

async function main() {
  const { default: worker } = await import('../paper-worker.mjs');
  const { registerAccount } = await import('../unified-account-store.mjs');
  const account = new DatabaseSync(':memory:');
  const handouts = new DatabaseSync(':memory:');
  const env = {
    DB: d1(account, ['schema.sql', 'migrations/20261204_four_role_accounts.sql', 'migrations/20261216_unified_accounts.sql',
      'migrations/20261230_admin_student_settings.sql', 'migrations/20261231_admin_student_access_expiry.sql']),
    RBAC_STRICT_ACCOUNTS: 'true', ASSETS: { fetch: asset },
    SENIOR_MATH_HANDOUT_DB: d1(handouts, ['migrations/20270101_senior_math_handouts.sql',
      'migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']),
    SENIOR_MATH_HANDOUT_ASSETS: { async get(key, { range }) {
      assert.equal(key, 'senior-math-jingjiang/demo/images.bin');
      return { body: new Response(png).body, size: 2 * png.length, range };
    } }
  };
  loadQuestions(handouts);
  for (const gradeBand of ['art', 'senior']) await registerAccount(env.DB, { role: 'student', username: 'test-' + gradeBand, password, gradeBand });
  await registerAccount(env.DB,{role:'student',username:'test-cloud',password,gradeBand:'senior'});
  account.exec("UPDATE users SET membership_status='active'");
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    let page = await login(browser, worker, env, 'test-art', false);
    await page.locator('[data-today-metric=handouts]:not([data-pending])').waitFor();
    for (const [width, columns] of [[1200, 4], [1199, 2], [768, 2], [767, 1], [390, 1], [1440, 4]]) {
      await verifyGrid(page, width, columns);
      if ([1440, 768, 390].includes(width)) await capture(page, 'home-' + width);
    }
    page = await verifyTabRecovery(page);
    await verifyReader(page, handouts);
    const phone = await login(browser, worker, env, 'test-senior', true);
    await phone.locator('[data-today-metric=handouts]').filter({ hasText: '0/6' }).waitFor();
    const first = JSON.parse(requests.findLast(({ url }) => url.pathname === api + '/documents').body);
    assert.equal(first.documents.length, 2);
    assert.ok(first.documents.every(doc => !doc.completedCount && !doc.wrongCount));
    await verifyMobile(phone);
    await verifyManual(page, env);
    await verifyDeviceDrafts(browser,worker,env,handouts);
    for (const { url, body, status, submitted } of requests) {
      assert.equal(status, 200, url.pathname);
      if (url.searchParams.get('mode') === 'practice') assert.doesNotMatch(body, /"answer"|"explanation"|解析步骤/);
      if (submitted) {
        assert.equal(JSON.parse(body).question.id, submitted);
        if (submitted.startsWith('manual_')) assert.match(body, /两根都要选/);
        else assert.deepEqual([...new Set(body.match(/第\d+题解析步骤/g))], ['第' + submitted.slice(1) + '题解析步骤']);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS login, student grid, teacher/student merge, KaTeX, packed images, per-question reveal, retry, wrong list, direct practice, self-check and mobile catalog');
  } catch (error) {
    console.log(errors, requests.slice(-5).map(({ url, status }) => [url.pathname, status]));
    for (const context of browser.contexts()) {
      const page = context.pages()[0];
      console.log(page.url(), (await page.locator('body').innerText()).slice(0, 1000));
      await capture(page, 'failure-' + page.viewportSize().width);
    }
    throw error;
  } finally { await browser.close(); handouts.close(); account.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
