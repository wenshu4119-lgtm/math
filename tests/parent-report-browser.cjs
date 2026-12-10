// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function checkReport(browser, wechat) {
  const context = await browser.newContext(wechat ? {
    userAgent: 'Mozilla/5.0 MicroMessenger/8.0.58', hasTouch: true, viewport: { width: 390, height: 800 }
  } : { acceptDownloads: true });
  try {
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<main id="parent" data-active-module="parent"></main>');
    await page.addStyleTag({ path: 'frontend/styles/family-report.css' });
    await page.addStyleTag({ path: 'frontend/styles/role-accounts.css' });
    await page.addScriptTag({ path: 'downloads-center.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-family-report.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-parent-portal.js' });
    await page.evaluate(() => {
      const account = { role: 'parent', accountId: 'fixture-family', membershipStatus: 'active' };
      const student = { studentId: 'fixture-child', gradeBand: 'senior', displayName: '测试学员' };
      const nativeFillText = CanvasRenderingContext2D.prototype.fillText;
      window.posterText = [];
      CanvasRenderingContext2D.prototype.fillText = function (value, ...args) {
        window.posterText.push(value);
        return nativeFillText.call(this, value, ...args);
      };
      window.MingshiV2Store = { todayShanghaiIso: () => '2026-12-03' };
      window.MingshiV2App = { getSession: () => account };
      const report = { ...MingshiV2Modules.ModuleFamilyReport.demoReport(), alias: student.displayName,
        weeklyClearedRedCount: 4, targetProgress: [{ subject: '数学', currentScore: 84, targetScore: 90 }],
        phaseScores: [], parentAcknowledgement: {}, pendingReplan: [], signatureHistory: [], completedLessons: [] };
      window.MingshiV2Api = {
        getSessionAuth: () => account, isLoggedIn: () => true,
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        async requestJson(path) {
          if (path === '/api/parent/students') return { students: [student] };
          if (path.startsWith('/api/parent/report?')) return { report };
          if (path.startsWith('/api/parent/diagnoses?')) return { diagnoses: [] };
          throw new Error('Unexpected request ' + path);
        }
      };
      MingshiV2Modules.ModuleParentPortal.render(document.querySelector('main'), {});
    });
    await page.getByText('本周有 4 个原来薄弱的考点通过了练习。').waitFor();
    await page.getByText('数学预计 84 分，目标 90 分，还差 6 分。').waitFor();
    await page.getByRole('button', { name: '查看和保存战报长图' }).click();
    const poster = page.getByRole('dialog', { name: '提分战报长图' });
    await poster.getByRole('img', { name: '本周提分战报长图' }).waitFor();
    const text = (await page.evaluate(() => posterText)).join(' ');
    assert.match(text, /本周有 4 个原来薄弱的考点通过了练习/);
    assert.match(text, /数学预计 84 分，目标 90 分，还差 6 分/);
    assert.doesNotMatch(text, /兼职|许老师|高中脱产|初中知识补充/);
    if (wechat) {
      await poster.getByText('微信内可以长按图片保存或转发。').waitFor();
      assert.equal(await poster.getByRole('link', { name: '下载 PNG 长图' }).count(), 0);
    } else {
      const download = page.waitForEvent('download');
      await poster.getByRole('link', { name: '下载 PNG 长图' }).click();
      assert.match((await download).suggestedFilename(), /\.png$/);
    }
    await poster.getByRole('button', { name: '关闭' }).click();
    await poster.waitFor({ state: 'hidden' });
    if (wechat) {
      assert.equal(await page.evaluate(() => MingshiDownloads.triggerBrowserDownload('https://mrxu.uk/guide.docx')), false);
      const guide = page.getByRole('dialog', { name: '在浏览器中下载' });
      await guide.getByText('点击微信右上角的「···」，选择「在浏览器打开」，回到此页面后再点下载。').waitFor();
      await guide.getByRole('button', { name: '知道了' }).click();
      await guide.waitFor({ state: 'hidden' });
    }
    assert.deepEqual(errors, []);
  } finally {
    await context.close();
  }
}

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    await checkReport(browser, false);
    await checkReport(browser, true);
    console.log('Parent reports, PNG downloads and WeChat guidance passed.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
