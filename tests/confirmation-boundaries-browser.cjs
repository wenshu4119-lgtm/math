// Run from the project root. Intercept all network I/O and use only local assets.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function verify(page) {
  const effects = [];
  await page.route('**/*', async route => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.pathname === '/') return route.fulfill({ contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width"><div id="v2AppShell"><main id="draft"></main></div><div id="downloadsCenterModalBackdrop"><div id="downloadsCenterListBody"></div></div><section id="qa"></section>' });
    if (url.pathname === '/public/modules/deeptutor-qa.js') return route.fulfill({ path: 'public/modules/deeptutor-qa.js' });
    if (url.pathname === '/public/shared/photo-upload.mjs') return route.fulfill({ path: 'public/shared/photo-upload.mjs', contentType: 'text/javascript' });
    if (url.pathname === '/api/v1/downloads/list') return route.fulfill({ json: { files: [{
      fileId: 'file001', fileName: '一次函数精讲.docx', fileType: 'generic_doc'
    }] } });
    if (url.pathname.endsWith('/deeptutor/access')) return route.fulfill({ json: { trial: false } });
    if (url.pathname.endsWith('/deeptutor/sessions')) return route.fulfill({ json: {
      sessions: effects.some(v => v.includes('deeptutor')) ? [] : [
        { sessionId: 'local001', title: '集合的交集', updatedAt: '2026-12-10', subjectKey: 'math', stage: 'senior' }
      ]
    } });
    if (req.method() === 'DELETE') {
      effects.push(url.pathname);
      return route.fulfill({ json: { ok: true } });
    }
    return route.abort();
  });
  await page.goto('https://test.invalid/');
  await page.evaluate(() => {
    window.MingshiV2Api = {
      isLoggedIn: () => true,
      getSessionAuth: () => ({ role: 'student', studentId: 'local', membershipStatus: 'active' }),
      requestJson: async (path, opts = {}) => (await fetch(path, { method: opts.method || 'GET' })).json()
    };
  });
  const shell = fs.readFileSync('index.html', 'utf8');
  // Load every global confirmation listener actually installed in the application shell.
  const guards = [...shell.matchAll(/<script.*?src="\/(frontend\/components\/(?:site-icons|[^"?]+confirm[^"?]*)\.js)/g)].map(m => m[1]);
  assert.ok(guards.includes('frontend/components/site-icons.js'));
  for (const path of guards) await page.addScriptTag({ path });
  const first = page.locator('dialog.site-confirm[open]:not([data-final])');
  const final = page.locator('dialog.site-confirm[open][data-final]');
  const clicks = await page.evaluate(() => {
    let count = 0;
    // Use the actual shell selector so capture-phase guards run in this test.
    if (!document.querySelector('#draft').closest('#v2AppShell')) throw Error('missing application shell');
    for (const attr of ['data-confirm-reset="filters" id="m1ClearFiltersBtn"', 'data-confirm-reset="filters" data-kb-action="clear"', 'data-confirm-reset="demo-lamps" data-home-reset', 'data-confirm-reset="demo-plan" id="m2ClearDemoRealBtn"',
      'data-m4-hw-undo="q1"', 'data-m3-hw-undo="q2"', 'data-enrolled-toggle="none"', 'data-qb-action="clear-selection"']) {
      document.querySelector('#draft').innerHTML = '<button ' + attr + '>重置</button>';
      const button = document.querySelector('#draft button');
      button.onclick = () => count++;
      button.click();
    }
    return count;
  });
  assert.equal(clicks, 8);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  // A legacy caller's viewOnly flag cannot bypass an explicit reset.
  for (const kind of ['lights', 'knowledge', 'example', 'plan']) {
    await page.evaluate(operation => {
      const control = document.querySelector('#draft button');
      window.resetChoice = window.MrxuDialogs.confirmReset(control, operation, { viewOnly: true });
    }, kind);
    await first.getByRole('button', { name: '继续确认' }).click();
    await final.getByRole('button', { name: '取消' }).click();
    assert.equal(await page.evaluate(() => window.resetChoice), false);
  }
  // Only the mounted control owns these resets. Check both cancellation points and the final approval.
  const beginReset = kind => page.evaluate(operation => {
    const control = document.querySelector('#draft button');
    window.resetChoice = window.MrxuDialogs.confirmReset(control, operation);
  }, kind);
  for (const kind of ['lights', 'knowledge', 'example', 'plan']) {
    await beginReset(kind);
    await first.getByRole('button', { name: '取消' }).click();
    assert.equal(await page.evaluate(() => window.resetChoice), false);
    await beginReset(kind);
    const detail = await first.locator('p').innerText();
    assert.ok(detail.length >= 12);
    await first.getByRole('button', { name: '继续确认' }).click();
    assert.equal(await final.locator('p').innerText(), detail);
    await final.getByRole('button', { name: '取消' }).click();
    assert.equal(await page.evaluate(() => window.resetChoice), false);
    await beginReset(kind);
    await first.getByRole('button', { name: '继续确认' }).click();
    await final.locator('[data-accept]').click();
    assert.equal(await page.evaluate(() => window.resetChoice), true);
  }
  await beginReset('plan');
  await first.getByRole('button', { name: '继续确认' }).click();
  await page.locator('#draft button').evaluate(button => button.remove());
  await final.locator('[data-accept]').click();
  assert.equal(await page.evaluate(() => window.resetChoice), false);
  assert.equal(await page.locator('dialog[open]').count(), 0);
  await page.evaluate(() => {
    window.choice = MrxuDialogs.revokeCode('尾号 B002');
  });
  await first.getByRole('button', {name:'取消'}).click();
  assert.equal(await page.evaluate(() => window.choice), false);
  await page.evaluate(() => {
    window.choice = MrxuDialogs.replaceSchedule('学员甲', [
      { subjectKey: 'math', subjectLabel: '数学', date: '2026-12-19', lessonNumber: 1 },
      { subjectKey: 'math', subjectLabel: '数学', date: '2026-12-02', lessonNumber: 2, status: 'done' }
    ], 'math');
  });
  await first.getByText(/学员甲.*1 节待授课.*2026-12-19/).waitFor();
  await first.getByText('继续确认').click();
  await final.getByRole('button', { name: '取消' }).click();
  assert.equal(await page.evaluate(() => window.choice), false);
  await page.evaluate(() => { window.choice = MrxuDialogs.revokeCode('尾号 A001'); });
  await first.getByText(/尾号 A001.*失效/).waitFor();
  await first.getByText('继续确认').click();
  await final.getByRole('button', { name: '作废激活码' }).click();
  assert.equal(await page.evaluate(() => window.choice), true);
  await page.addScriptTag({ path: 'downloads-center.js' });
  const removeFile = page.locator('[data-dl-delete]');
  await removeFile.click();
  await first.getByText(/一次函数精讲.*下载记录/).waitFor();
  await first.getByText('继续确认').click();
  await final.getByRole('button', { name: '取消' }).click();
  assert.deepEqual(effects, []);
  await removeFile.click();
  await first.getByText('继续确认').click();
  await final.getByRole('button', { name: '删除云端文件' }).click();
  await removeFile.waitFor({ state: 'detached' });
  assert.deepEqual(effects, ['/api/v1/downloads/file/file001']);
  await page.evaluate(async () => {
    const { mountDeepTutorQA } = await import('/public/modules/deeptutor-qa.js');
    mountDeepTutorQA(document.querySelector('#qa'));
  });
  const show = page.getByRole('button', { name: '展开历史答疑' });
  if (await show.isVisible() && page.viewportSize().width < 720) await show.click();
  const removeChat = async () => {
    await page.locator('.dtqa-history-menu summary').click();
    await page.locator('.dtqa-history-menu').getByText('删除', { exact: true }).click();
    const dialog = page.locator('dialog.dtqa-edit-dialog[open]');
    await dialog.getByText(/集合的交集.*答疑记录/).waitFor();
    await dialog.getByRole('button', { name: '继续确认' }).click();
    await final.getByText(/集合的交集.*全部答疑记录/).waitFor();
  };
  await removeChat();
  await page.keyboard.press('Escape');
  await final.waitFor({ state: 'detached' });
  assert.equal(effects.length, 1);
  await removeChat();
  await final.getByRole('button', { name: '删除会话' }).click();
  await page.getByText('已删除会话。', { exact: true }).waitFor();
  assert.deepEqual(effects, ['/api/v1/downloads/file/file001', '/api/v1/deeptutor/session/local001']);
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    for (const width of [1440,390]) {
      const page = await browser.newPage({ viewport: { width, height: 860 }, isMobile: width < 600, hasTouch: width < 600 });
      const errors = [];
      page.on('pageerror', e => errors.push(e.message));
      page.setDefaultTimeout(15000);
      await verify(page);
      assert.deepEqual(errors, []);
      await page.close();
      console.log('Confirmation and lightweight action checks passed', width);
    }
  } finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });
