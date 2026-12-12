// Run from the math project root. Uses the real Worker, SQLite in memory and local lesson assets.
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function checkNote(page) {
  const { trainingStudent, ORIGIN } = await import('./helpers/training-student.mjs');
  const { sql, student, studentId, worker, env } = await trainingStudent();
  page.once('close', () => sql.close());
  const [name, value] = student.split('=');
  await page.context().addCookies([{ name, value, url: ORIGIN, secure: true, httpOnly: true }]);
  const body = { targetType: 'question', targetId: 'tr-multi', ownerId: studentId };
  const notePath = '/api/v1/content/pitfall-note';
  const insert = await worker.fetch(new Request(ORIGIN + notePath, {
    method: 'PUT', headers: { Origin: ORIGIN, Cookie: student, 'Content-Type': 'application/json' },
    body: JSON.stringify({ ...body, noteText: '先核对条件' })
  }), env);
  assert.equal(insert.status, 200, await insert.text());
  const stored = () => sql.prepare('SELECT note_text AS text, updated_at AS version FROM user_pitfall_notes WHERE user_id=?').get(studentId);
  const log = [];
  await page.route('**/*', async route => {
    const req = route.request();
    const { origin, pathname } = new URL(req.url());
    if (origin !== ORIGIN) return route.abort();
    if (pathname === '/note-test') return route.fulfill({ contentType: 'text/html',
      body: '<meta name="viewport" content="width=device-width"><main></main>' });
    if (![notePath, '/api/auth/session'].includes(pathname)) return route.abort();
    const request = new Request(req.url(), { method: req.method(), headers: await req.allHeaders(), body: req.postDataBuffer() });
    if (req.method() !== 'GET') log.push({ method: req.method(), body: req.postDataJSON() });
    const response = await worker.fetch(request, env);
    await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: await response.text() });
  });
  await page.goto(ORIGIN + '/note-test');
  for (const css of ['frontend/styles/app-v2.css', 'public/styles/content-feedback.css']) await page.addStyleTag({ path: css });
  for (const file of ['frontend/components/site-icons.js', 'public/shared/content-feedback.js']) await page.addScriptTag({ path: file });
  await page.evaluate(() => window.ContentFeedback.mount(document.querySelector('main'), { type: 'question', id: 'tr-multi' }));
  await page.waitForFunction(() => document.querySelector('textarea')?.value === '先核对条件');
  const text = page.getByLabel('个人避坑微笔记');
  const remove = page.getByRole('button', { name: '删除笔记' });
  assert.equal(await text.inputValue(), '先核对条件');
  await text.fill('   ');
  await text.blur();
  await page.getByText(/空白草稿未保存/).waitFor();
  assert.deepEqual(log, []);
  await page.getByRole('button', { name: '保存笔记' }).click();
  await page.getByText(/空白草稿未保存/).waitFor();
  assert.deepEqual(log, []);
  await remove.click();
  const first = page.locator('dialog.site-confirm[open]:not([data-final])');
  await first.getByText(/tr-multi.*先核对条件/).waitFor();
  await first.getByRole('button', { name: '取消' }).click();
  await first.waitFor({ state: 'detached' });
  assert.deepEqual(log, []);
  await remove.click();
  await first.evaluate(node => {
    window.firstPrompt = node;
    // Inspect the guard at dialog open. Slow browser IPC can outlast the 400 ms lock.
    const observer = new MutationObserver(() => {
      const dialog = document.querySelector('dialog.site-confirm[open][data-final]');
      if (!dialog) return;
      window.deleteInitiallyDisabled = [...dialog.querySelectorAll('button')]
        .some(button => button.textContent.trim() === '删除笔记' && button.disabled);
      observer.disconnect();
    });
    observer.observe(document.body, { attributes:true, childList:true, subtree:true });
  });
  await first.getByRole('button', { name: '继续确认' }).click();
  const final = page.locator('dialog.site-confirm[open][data-final]');
  assert.equal(await final.evaluate(node => !window.firstPrompt.isConnected && window.firstPrompt !== node), true);
  assert.equal(await final.evaluate(() => window.deleteInitiallyDisabled), true);
  await page.keyboard.press('Escape');
  await final.waitFor({ state: 'detached' });
  assert.deepEqual(log, []);
  assert.equal(stored().text, '先核对条件');
  await text.focus();
  await text.fill('再次核对条件');
  await text.blur();
  await page.getByText('已保存', { exact: true }).waitFor();
  assert.equal(log.length, 1);
  const { text: updatedText, version } = stored();
  assert.equal(updatedText, '再次核对条件');
  await remove.click();
  await first.getByRole('button', { name: '继续确认' }).click();
  await final.getByRole('button', { name: '删除笔记' }).click();
  await page.getByText('已删除笔记', { exact: true }).waitFor();
  assert.deepEqual(log.map(o => o.method), ['PUT', 'DELETE']);
  assert.deepEqual(log[1].body, { ...body, confirmDelete: true, updatedAt: version });
  assert.equal(stored(), undefined);
  assert.equal(await text.inputValue(), '');
}

async function checkSchedule(page) {
  const root = path.resolve(process.env.LESSON_DIR || '../lesson-mrxu-uk/public');
  await page.route('**/*', route => {
    const { pathname } = new URL(route.request().url());
    const file = ({ '/': 'index.html', '/site-design.css': 'site-design.css', '/schedule.css': 'schedule.css', '/schedule-rules.js': 'schedule-rules.js' })[pathname];
    return file ? route.fulfill({ path: path.join(root, file) }) : route.abort();
  });
  await page.goto('https://schedule.local/');
  const read = () => page.evaluate(() => JSON.parse(localStorage.getItem('smart_scheduler_v4')).schedule.map(s => s.id));
  const ids = await read();
  assert.ok(ids.length > 0, 'missing demo schedule');
  const card = page.locator('[data-session-id]').first();
  const id = await card.getAttribute('data-session-id');
  assert.ok(ids.includes(id));
  if (!await card.isVisible()) {
    const day = await card.evaluate(node => node.closest('.day-col').dataset.day);
    await page.locator('[data-lesson-day="' + day + '"]').click();
  }
  await card.click();
  const remove = page.locator('#manual-delete');
  const prompt = page.locator('dialog.delete-dialog[open]');
  await remove.click();
  await prompt.getByRole('button', { name: '取消' }).click();
  await page.waitForFunction(() => !document.querySelector('.delete-dialog[open]'));
  assert.deepEqual(await read(), ids);
  await remove.click();
  await prompt.evaluate(node => { window.firstPrompt = node; });
  await prompt.getByRole('button', { name: '继续确认' }).click();
  await prompt.getByRole('button', { name: '确认删除' }).waitFor();
  assert.equal(await prompt.evaluate(node => node !== window.firstPrompt && !window.firstPrompt.open), true);
  await page.keyboard.press('Escape');
  await prompt.waitFor({ state: 'hidden' });
  assert.deepEqual(await read(), ids);
  await remove.click();
  await prompt.getByRole('button', { name: '继续确认' }).click();
  await prompt.getByRole('button', { name: '确认删除' }).click();
  await remove.waitFor({ state: 'hidden' });
  assert.deepEqual(await read(), ids.filter(value => value !== id));
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    for (const width of [390, 1440]) {
      for (const test of [checkNote, checkSchedule]) {
        const page = await browser.newPage({ viewport: { width, height: 880 },
          serviceWorkers: 'block', isMobile: width < 600, hasTouch: width < 600 });
        page.setDefaultTimeout(25000);
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await test(page);
        assert.deepEqual(errors, []);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), true);
        console.log(test.name, width, 'passed');
        await page.close();
      }
    }
  } finally { await browser.close(); }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
