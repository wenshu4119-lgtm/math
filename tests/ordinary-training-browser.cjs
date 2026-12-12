// Isolated Chromium + real Worker requests and SQLite-backed D1. No network or third-party AI.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, extname } = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

function asset(request) {
  const file = decodeURIComponent(new URL(request.url).pathname).slice(1) || 'index.html';
  const type = { '.css':'text/css', '.js':'text/javascript', '.mjs':'text/javascript', '.html':'text/html; charset=utf-8',
    '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json' }[extname(file)];
  if (!type || /\.\./.test(file)) return new Response(null,{status:404});
  return new Response(readFileSync(join(__dirname, '..', file)), { headers:{ 'content-type':type } });
}

async function main() {
  const { trainingStudent, NODE, RESULT_PATH, ORIGIN } = await import('./helpers/training-student.mjs');
  const { sql, env, username, password, worker, profile } = await trainingStudent();
  env.ASSETS = { fetch:asset };
  const browser = await chromium.launch(process.env.ENROLLMENT_CHROMIUM_PATH
    ? { executablePath:process.env.ENROLLMENT_CHROMIUM_PATH } : { channel:'chrome' });
  const errors = [], submissions = [], routes = [];
  let dropReceipt = false, noBank = false;
  const questionPaths = ['/api/v1/exams/assemble-manual','/api/v1/manual/node-questions'];
  async function device(width) {
    const page = await browser.newPage({ serviceWorkers:'block', isMobile:width < 600,
      hasTouch:width < 600, viewport:{width, height:900} });
    page.setDefaultTimeout(15000);
    page.on('pageerror', error => errors.push(error.stack || error.message));
    await page.context().route('**/*', async route => {
      const incoming = route.request();
      const url = new URL(incoming.url());
      if (url.origin !== ORIGIN) return route.abort();
      const p = url.pathname;
      try {
        const request = new Request(url, { method:incoming.method(), headers:await incoming.allHeaders(), body:incoming.postDataBuffer() });
        const relevant = ['/login','/student',RESULT_PATH,'/api/v1/cloud/student','/api/v1/bootstrap',...questionPaths].includes(p) || p.startsWith('/api/auth/');
        if (noBank && questionPaths.includes(p)) return route.fulfill({status:503, json:{error:'fixture_unavailable'}});
        const result = relevant ? await worker.fetch(request,env)
          : p.startsWith('/api/') ? Response.json({documents:[]}) : asset(request);
        const body = Buffer.from(await result.arrayBuffer());
        if (relevant) routes.push([p,result.status]);
        if (p.endsWith('/cloud/student/save')) errors.push('illegal full profile upload');
        if (p === RESULT_PATH) {
          submissions.push(incoming.postDataJSON());
          if (dropReceipt) {
            dropReceipt = false;
            return route.abort('connectionreset');
          }
        }
        if (relevant && !result.ok && !(p === '/api/auth/session' && result.status === 401)) {
          errors.push([p,result.status,body.toString().slice(0,150)]);
        }
        await route.fulfill({status:result.status, headers:Object.fromEntries(result.headers),body});
      } catch (error) { errors.push(String(error)); await route.abort(); }
    });
    await page.goto(ORIGIN + '/login');
    const form = page.locator('#accountLoginForm');
    await form.locator('[name=identifier]').fill(username);
    await form.locator('[name=password]').fill(password);
    await form.locator('[type=submit]').click();
    await page.waitForURL('**/student**');
    await page.locator('[data-today-step=practice]').click();
    return page;
  }
  const fit = async page => {
    const size = await page.evaluate(() => {
      const dialog = document.querySelector('dialog[open]');
      return [document.documentElement.scrollWidth - innerWidth, dialog ? dialog.scrollWidth - dialog.clientWidth : 0];
    });
    assert.ok(size.every(delta => delta <= 1), 'overflow ' + size);
  };
  async function generate(page) {
    await page.locator('#m4TargetSubjSelect').selectOption('math');
    await page.locator('#m4GeneratePaperBtn').click();
  }
  try {
    const desktop = await device(1440);
    noBank = true;
    await generate(desktop);
    await desktop.getByText(/该考点暂无可用真题/).first().waitFor();
    assert.equal(await desktop.locator('[data-matrix-submit]').count(),0);
    assert.equal(submissions.length,0);
    assert.equal(profile().trainingVersion,undefined);
    noBank = false;
    await generate(desktop);
    const matrix = desktop.locator('#m4TargetedMatrixWrap');
    await matrix.locator('[data-matrix-qid=tr-multi]').waitFor();
    assert.equal(await matrix.locator('[data-matrix-qid]').count(),2);
    assert.ok(await matrix.locator('[data-matrix-submit]').isDisabled());
    await matrix.locator('[data-matrix-checked]').check();
    await matrix.locator('[data-matrix-qid=tr-multi]').click();
    assert.ok(await matrix.locator('[data-matrix-submit]').isDisabled());
    await matrix.locator('[data-matrix-checked]').check();
    dropReceipt = true;
    await matrix.locator('[data-matrix-submit]').click();
    await desktop.getByText(/同步失败待重试/).first().waitFor();
    assert.equal(profile().examReports.length,1);
    await desktop.getByRole('button',{name:'重试同步'}).first().click();
    await desktop.locator('[data-matrix-submit]').waitFor({state:'detached'});
    assert.equal(profile().examReports.length,1);
    assert.equal(profile().wrongBank[0].wrongCount,1);
    assert.equal(submissions[0].attemptId,submissions[1].attemptId);
    await desktop.getByText(/已同步云端/).first().waitFor();
    assert.equal(await desktop.getByRole('button',{name:'修订纸卷回填'}).count(),1);
    await desktop.locator('#m4ReviseMatrixBtn').click();
    const correction = desktop.locator('[data-m4-revision]');
    assert.ok(await correction.locator('[data-matrix-submit]').isDisabled());
    await correction.locator('[data-matrix-qid=tr-multi]').click();
    await correction.locator('[data-matrix-checked]').check();
    await correction.locator('[data-matrix-submit]').click();
    await correction.locator('[data-matrix-submit]').waitFor({state:'detached'});
    assert.equal(submissions[2].attemptId,submissions[0].attemptId);
    assert.equal(submissions[2].revision,2);
    assert.equal(profile().examReports.length,1);
    assert.equal(profile().nodeStats[NODE].attempts,2);
    assert.equal(profile().wrongBank.length,0);
    assert.equal(await desktop.locator('[data-today-metric=practice]').textContent(), '2');
    await fit(desktop);
    const phone = await device(390);
    await phone.waitForFunction(id => window.MingshiV2Store.getState().examReports[0]?.attemptId === id, submissions[0].attemptId);
    await phone.getByText(/已同步云端/).first().waitFor();
    assert.equal(await phone.evaluate(() => window.MingshiV2Store.getState().examReports[0].revision),2);
    assert.equal(await phone.locator('[data-today-metric=practice]').textContent(), '2');
    await generate(phone);
    await phone.locator('[data-m4-tmode=handwriting]').click();
    const canvas = phone.locator('[data-m4-canvas=tr-written]');
    const ink = () => canvas.evaluate(el => el.__hwController.getStrokes());
    async function write() {
      await canvas.scrollIntoViewIfNeeded();
      const box = await canvas.boundingBox();
      await phone.mouse.move(box.x + 12,box.y + 12);
      await phone.mouse.down();
      await phone.mouse.move(box.x + 62,box.y + 30,{steps:5});
      await phone.mouse.up();
    }
    const pick = letter => phone.locator('[data-m4-pick=tr-multi][data-m4-val=' + letter + ']').click();
    const mark = phone.locator('[data-m4-mark=tr-written][data-m4-st=right]');
    await write();
    const first = await ink();
    assert.ok(first.length && first[0].points.length > 1);
    await mark.click();
    for (const letter of ['C','A','D','D']) await pick(letter);
    assert.deepEqual(await ink(),first);
    // Switching a subject discards both kinds of unsaved work. Neither cancellation may rebuild the paper.
    const subject = phone.locator('#m4TargetSubjSelect');
    const alternateSubject = await subject.locator('option:not([value=math])').first().getAttribute('value');
    const decision = phone.locator('dialog.site-confirm[open]');
    for (const final of [false, true]) {
      await subject.selectOption(alternateSubject);
      await decision.getByText(/未提交的答案和笔迹/).waitFor();
      assert.equal(await subject.inputValue(), 'math');
      if (final) {
        await decision.locator('[data-accept]').click();
        await phone.locator('dialog.site-confirm[data-final]').waitFor();
        await phone.keyboard.press('Escape');
      } else await decision.locator('[data-cancel]').click();
      await phone.locator('dialog.site-confirm').waitFor({ state: 'detached' });
      assert.deepEqual(await ink(),first);
      assert.equal(await subject.inputValue(), 'math');
      assert.equal(await phone.locator('[data-m4-pick=tr-multi][aria-pressed=true]').count(),2);
      assert.ok(await subject.evaluate(el => el === document.activeElement));
    }
    await phone.locator('[data-m4-tmode=matrix]').click();
    await phone.locator('[data-m4-tmode=handwriting]').click();
    assert.deepEqual(await ink(),first);
    assert.ok(await mark.evaluate(el => el.classList.contains('v2-btn-success')));
    // A delayed AI response must never grade the next version of the draft.
    const delayed = Promise.withResolvers();
    await phone.route('**/api/verify-handwriting', route => delayed.resolve(route), {times:1});
    await phone.locator('[data-m4-hw-verify=tr-written]').click();
    await write();
    const verification = await delayed.promise;
    await verification.fulfill({status:200,json:{passed:true,feedback:'outdated feedback'}});
    await phone.locator('[data-m4-hw-verify=tr-written]:enabled').waitFor();
    assert.equal(await phone.getByText('outdated feedback').count(),0);
    assert.ok(await mark.evaluate(el => !el.classList.contains('v2-btn-success')));
    await phone.locator('[data-m4-hw-undo=tr-written]').click();
    assert.deepEqual(await ink(),first);
    await mark.click();
    await phone.locator('[data-m4-hw-clear=tr-written]').click();
    const confirm = phone.locator('dialog.site-confirm[open]');
    if (await confirm.isVisible()) {
      await confirm.locator('[data-accept]').click();
      await phone.locator('dialog.site-confirm[open][data-final] [data-accept]').click();
      // Removing the open attribute precedes the asynchronous dialog close callback.
      await phone.locator('dialog.site-confirm').waitFor({ state:'detached' });
    }
    await phone.waitForFunction(() => document.querySelector('[data-m4-canvas=tr-written]')?.__hwController?.isEmpty());
    assert.deepEqual(await ink(),[]);
    assert.ok(await mark.evaluate(el => !el.classList.contains('v2-btn-success')));
    await write();
    await mark.click();
    await fit(phone);
    await phone.locator('#m4SubmitHwExamBtn').evaluate(btn => {btn.click();btn.click();});
    await phone.locator('#m4SubmitHwExamBtn').waitFor({state:'detached'});
    assert.equal(submissions.length,4);
    assert.equal(submissions[3].answers.find(q => q.qId === 'tr-multi').choice,'AC');
    const review = phone.locator('section[aria-label="交卷解析"] details').filter({ hasText:'我的选择' });
    await review.locator('summary').click();
    assert.match(await review.innerText(),/我的选择\s*AC/);
    assert.equal(await review.locator('[data-m4-pick],button[type="submit"]').count(),0);
    assert.notEqual(submissions[3].attemptId,submissions[0].attemptId);
    assert.equal(profile().examReports.length,2);
    assert.equal(profile().examReports[0].scoreRate,100);
    assert.equal(profile().examReports[0].verifiedCount,1);
    assert.equal(profile().examReports[0].pendingCount,1);
    assert.equal(profile().examReports[0].correctCount,1);
    assert.equal(profile().nodeStats[NODE].attempts,4);
    await fit(phone);
    const taskId = await phone.evaluate(async nodeId => {
      const store = window.MingshiV2Store;
      const target = document.querySelector('dialog[open] [data-task-content]');
      const task = await store.addSingleNodeToDaily(nodeId);
      store.setDailyTaskMode(task.taskId, 'print');
      window.MingshiV2Modules.Module3Daily.render(target, store.getState(), { taskId:task.taskId, initial:true });
      return task.taskId;
    }, NODE);
    await phone.locator('[data-m3-open-matrix]').click();
    assert.ok(await phone.locator('[data-matrix-submit]').isDisabled());
    await phone.locator('[data-matrix-qid=tr-written]').click();
    await phone.locator('[data-matrix-checked]').check();
    await phone.locator('[data-matrix-submit]').evaluate(btn => { btn.click(); btn.click(); });
    await phone.locator('[data-matrix-submit]').waitFor({state:'detached'});
    assert.equal(await phone.locator('[data-m3-open-matrix]').count(),0);
    assert.equal(profile().dailyTasks[0].taskId, taskId);
    assert.equal(profile().dailyTasks[0].status,'completed');
    assert.equal(profile().dailyTasks[0].result.wrongCount,1);
    assert.equal(profile().nodeStats[NODE].attempts,6);
    assert.equal(submissions.length,5);
    await fit(phone);
    await phone.locator('[data-task-close]').click();
    await phone.goto(ORIGIN + '/student?view=report');
    await phone.locator('[data-student-reports] #m4ReportSelect').waitFor();
    assert.equal(await phone.locator('[data-student-reports] #m4ReportSelect option').count(),2);
    await phone.locator('[data-student-daily]').getByText(/日常训练 · 已同步云端/).waitFor();
    await fit(phone);
    // P1-15: edits are local until confirmed, and a lost receipt cannot create
    // a second review when the student returns to the dialog.
    await phone.goto(ORIGIN + '/student');
    await phone.locator('[data-today-metric=review]').filter({hasText:'1'}).waitFor();
    await phone.locator('[data-today-step=review]').click();
    const original = phone.locator('[data-study-question]').first();
    await original.locator('input[value="wrong"]').check();
    await original.locator('input[value="right"]').check();
    assert.equal(submissions.length, 5);
    assert.equal(profile().nodeStats[NODE].attempts, 6);
    dropReceipt = true;
    await original.getByRole('button',{name:'确认本题核验结果'}).evaluate(button => { button.click(); button.click(); });
    await original.getByRole('button',{name:'重试同步本题'}).waitFor();
    assert.equal(submissions.length, 6);
    assert.equal(submissions[5].type, 'daily_review');
    assert.equal(await original.locator('input[value="wrong"]').isDisabled(), true);
    await phone.locator('[data-task-close]').click();
    await phone.locator('[data-today-step=review]').click();
    await original.getByRole('button',{name:'重试同步本题'}).click();
    await original.getByText(/已保存本题自评做对，待复核/).waitFor();
    assert.deepEqual(submissions[6], submissions[5]);
    assert.equal(profile().nodeStats[NODE].attempts, 7);
    assert.equal(profile().nodeStats[NODE].history.at(-1).type, 'review_handwriting');
    assert.equal(profile().examReports.filter(row => row.type === 'daily_review').length, 1);
    await fit(phone);
    assert.deepEqual(errors,[]);
    console.log('PASS 1440 + 390 ordinary student, no-bank retry, unchecked matrix, lost receipt, retry, revision, second device, AC toggles, ink, re-mark, daily print, read-only, no overflow.');
  } catch (error) {
    console.log(errors,routes.slice(-16));
    for (const context of browser.contexts()) for (const page of context.pages()) {
      console.log(page.url(), (await page.locator('body').innerText()).slice(0,1150));
    }
    throw error;
  } finally {
    await browser.close();
    sql.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
