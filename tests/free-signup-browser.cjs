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
    const page = await browser.newPage({ viewport: { width: 320, height: 690 } });
    const submissions = [];
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*', async route => {
      const request = route.request();
      const url = new URL(request.url());
      if (url.origin !== 'https://mrxu.uk') return route.abort();
      if (url.pathname === '/api/auth/register') {
        submissions.push(request.postDataJSON());
        return route.fulfill({ status: 409, json: { error: 'fixture_complete', message: '验证请求已收到' } });
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ status: 404, json: {} });
      const asset = url.pathname === '/' ? 'public/site-home.html' : url.pathname === '/register' ? 'index.html' : url.pathname.slice(1);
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
    await dialog.getByText('高中', { exact: true }).click();
    assert.ok(await subjects.isVisible());
    assert.equal(await subjectPanel.getAttribute('inert'), null);
    assert.equal(await subjectOptions.count(), 9);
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
    await dialog.getByText('验证请求已收到').waitFor();
    assert.deepEqual(submissions, [{ displayName: '移动端验收', phone: '19900000000', password,
      gradeBand: 'senior', gradeLabel: '高二', subjectKeys: ['math', 'phys'], role: 'student', registrationForm: 'student' }]);
    assert.ok(await dialog.evaluate(node => node.scrollWidth <= node.clientWidth));
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log('Playwright: public 320px registration, all stage cascades, high-school subject selection and phone validation passed.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
