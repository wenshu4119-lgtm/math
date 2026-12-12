const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const { readFile } = require('node:fs/promises');
const { extname } = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

const types = { '.html': 'text/html', '.js': 'application/javascript', '.mjs': 'application/javascript',
  '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png' };

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const password = randomUUID();
    const page = await browser.newPage({ viewport: { width: 320, height: 690 }, serviceWorkers: 'block' });
    const submissions = [];
    const errors = [];
    const account = { ok: true, role: 'student', verified: true, redirectTo: '/student',
      accountId: 'acct_fixture', studentId: 'stu_fixture', displayName: '移动端验收', gradeBand: 'senior' };
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== 'https://mrxu.uk') return route.abort();
      if (url.pathname === '/api/auth/register') {
        submissions.push(request.postDataJSON());
        if (submissions.length === 1) {
          return route.fulfill({ status: 409, json: { error: 'account_already_exists', message: '手机号已注册。' } });
        }
        return route.fulfill({ status: 201, json: account,
          headers: { 'Set-Cookie': 'mrxu_session=fixture; Path=/; HttpOnly; Secure; SameSite=Lax' } });
      }
      if (url.pathname === '/api/auth/session') {
        const cookie = await request.headerValue('cookie');
        return cookie?.includes('mrxu_session=fixture')
          ? route.fulfill({ status: 200, json: account })
          : route.fulfill({ status: 401, json: { error: 'login_required' } });
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 404, json: {} });
      const asset = url.pathname === '/' ? 'public/site-home.html'
        : ['/register', '/student'].includes(url.pathname) ? 'index.html' : url.pathname.slice(1);
      const body = await readFile(asset).catch(() => null);
      return body ? route.fulfill({ body, contentType: types[extname(asset)] }) : route.fulfill({ status: 404 });
    });

    await page.goto('https://mrxu.uk/');
    await page.getByRole('link', { name: '创建免费账号' }).click();
    const dialog = page.getByRole('dialog', { name: '创建免费账号' });
    await dialog.waitFor();
    const phone = dialog.getByLabel('11位手机号');
    const grade = dialog.locator('select[name="gradeLabel"]');
    const subjects = dialog.locator('fieldset.account-register-subjects');
    const subjectPanel = dialog.locator('[data-register-subjects]');
    const subjectOptions = subjects.locator('input[type="checkbox"]');
    assert.deepEqual(await dialog.locator('form > label, form > fieldset > legend').evaluateAll(nodes =>
      nodes.map(node => node.firstChild.textContent.trim())), ['姓名', '学段', '11位手机号', '密码']);
    assert.equal(await phone.getAttribute('inputmode'), 'numeric');
    assert.equal(await grade.isEnabled(), false);
    assert.equal(await subjectPanel.getAttribute('inert'), '');
    assert.equal(await subjectOptions.first().isEnabled(), false);

    await dialog.getByText('初中', { exact: true }).click();
    assert.deepEqual(await grade.locator('option').allTextContents(), ['请选择年级', '初一', '初二', '初三']);
    assert.equal(await subjectPanel.getAttribute('inert'), '');
    await dialog.getByText('艺考生文化课', { exact: true }).click();
    assert.deepEqual(await grade.locator('option').allTextContents(), ['请选择年级', '高一', '高二', '高三', '复读']);
    assert.equal(await subjectPanel.getAttribute('inert'), '');
    assert.ok(await dialog.locator('[data-art-registration-note]').isVisible());
    await dialog.getByText('高中', { exact: true }).click();
    assert.ok(await dialog.locator('[data-art-registration-note]').isHidden());
    assert.ok(await subjects.isVisible());
    assert.equal(await subjectPanel.getAttribute('inert'), null);
    assert.equal(await subjectOptions.count(), 9);
    await page.setViewportSize({width:390,height:500});
    const close=dialog.locator('[data-account-close]');
    const save=dialog.getByRole('button',{name:'创建账号'});
    for(const position of [0,1,.5]){
      await dialog.evaluate((d,frac)=>{d.scrollTop=(d.scrollHeight-d.clientHeight)*frac;},position);
      const [top,exit,confirm]=await Promise.all([dialog.locator('h2').boundingBox(),close.boundingBox(),save.boundingBox()]);
      assert.ok(top.y>=0&&top.y+top.height<100&&exit.y>=0&&exit.height>=44&&exit.y+exit.height<100,JSON.stringify({top,exit}));
      assert.ok(confirm.y>=top.y+top.height&&confirm.y+confirm.height<=500&&confirm.height>=44,JSON.stringify(confirm));
      assert.ok(await dialog.evaluate(n=>n.scrollWidth===n.clientWidth));
    }
    console.log('PASS 390x500 registration header, close and submit visible across all scroll positions');
    await page.setViewportSize({width:320,height:690});
    await dialog.getByText('数学', { exact: true }).click();
    await dialog.getByText('物理', { exact: true }).click();
    await grade.selectOption('高二');
    await dialog.getByLabel('姓名').fill('移动端验收');
    await dialog.getByLabel('密码', { exact: true }).fill(password);
    await phone.fill('12900000000');
    await dialog.getByRole('button', { name: '创建账号' }).click();
    assert.equal(await phone.evaluate(input => input.validity.patternMismatch), true);
    assert.deepEqual(submissions, []);
    await phone.fill('19900000000');
    await dialog.getByRole('button', { name: '创建账号' }).click();
    await dialog.getByText('手机号已注册。').waitFor();
    const expected = { displayName: '移动端验收', phone: '19900000000', password,
      gradeBand: 'senior', gradeLabel: '高二', subjectKeys: ['math', 'phys'], role: 'student', registrationForm: 'student' };
    assert.deepEqual(submissions, [expected]);
    assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth));
    await phone.fill('19900000001');
    await dialog.getByRole('button', { name: '创建账号' }).click();
    await page.waitForURL('https://mrxu.uk/student');
    await dialog.waitFor({ state: 'hidden' });
    await page.waitForFunction(id => window.MingshiV2Api?.getSessionAuth()?.accountId === id, account.accountId);
    assert.deepEqual(submissions, [expected, { ...expected, phone: '19900000001' }]);
    await page.goto('https://mrxu.uk/student');
    await page.waitForFunction(id => window.MingshiV2Api?.getSessionAuth()?.accountId === id, account.accountId);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log('Playwright: public 320px registration, stage cascades, phone validation, automatic login and session restoration passed.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
