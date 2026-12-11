// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<main>学员工作台</main>');
    await page.evaluate(() => {
      const title = '全脱产 / 冲刺全包卡（艺考文化课）';
      const account = { role: 'student', membershipStatus: 'active', learnerCategory: 'art_full' };
      const plans = [
        ['free', '免费体验版', 'all', 'free'],
        ['art_single', '艺考单科爆破卡', 'art', 'single_subject'],
        ['art_full', title, 'art', 'full_sprint']
      ].map(([planCode, planTitle, trackBand, scopeType]) => ({ planCode, title: planTitle, trackBand, scopeType, defaultDays: 180 }));
      window.grants = ['cn', 'math', 'en', 'hist', 'geo', 'politics'].map((allowedSubject, index) => ({
        title, planCode: 'art_full', scopeType: 'full_sprint', allowedBand: 'art', allowedSubject,
        expiresAt: index === 5 ? '2027-06-18' : '2027-06-17'
      }));
      window.member = account;
      window.MingshiV2Api = {
        getSessionAuth: () => account,
        getArtLearningScope: value => ({ internal: value.learnerCategory === 'art_full' }),
        escapeHtml: value => String(value ?? '').replace(/[&<>"']/g, char => ({
          '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        })[char]),
        requestJson: async () => ({ plans, subscriptions: window.grants })
      };
    });
    await page.addScriptTag({ path: 'frontend/modules/module-member.js' });

    await page.evaluate(() => window.MingshiV2Modules.ModuleMember.open({ message: '后台授权提示' }));
    const dialog = page.getByRole('dialog', { name: '会员权益' });
    const current = dialog.locator('.membership-current-list > li');
    await current.waitFor();
    assert.equal(await current.count(), 1);
    assert.match(await current.innerText(), /语文、数学、英语、历史、地理/);
    assert.match(await current.innerText(), /思想政治/);
    for (const date of ['2027-06-17', '2027-06-18']) assert.match(await current.innerText(), new RegExp(date));
    assert.equal(await dialog.locator('.membership-plan, .membership-lock-note, [data-membership-filters]').count(), 0);
    assert.equal(await dialog.getByLabel('会员激活码').count(), 1);
    await dialog.getByRole('button', { name: '关闭会员窗口' }).click();
    await dialog.waitFor({ state: 'detached' });

    await page.evaluate(() => {
      window.member.learnerCategory = 'senior_full';
      window.MingshiV2Modules.ModuleMember.open({ feature: '讲义' });
    });
    const publicDialog = page.getByRole('dialog', { name: '会员套餐与开通' });
    await publicDialog.getByRole('heading', { name: '免费体验版', exact: true }).first().waitFor();
    assert.equal(await publicDialog.locator('.membership-plan').count(), 3);
    assert.equal(await publicDialog.locator('.membership-lock-note').count(), 1);
    await publicDialog.getByRole('button', { name: '关闭会员窗口' }).click();
    await publicDialog.waitFor({ state: 'detached' });

    await page.setViewportSize({ width: 320, height: 690 });
    await page.addStyleTag({ path: 'public/shared/trial-access.css' });
    await page.addScriptTag({ path: 'public/shared/trial-access.js' });
    await page.evaluate(() => {
      window.member.membershipStatus = 'free';
      window.grants = [];
      Object.defineProperty(navigator, 'clipboard', { value: { async writeText(text) { window.copied = text; } } });
      window.MingshiV2App = { openMembership: options => window.MingshiV2Modules.ModuleMember.open(options) };
      window.MrxuTrialAccess.openForError({ status: 403, data: { code: 'TRIAL_EXHAUSTED', subject: '数学' } }, { trackBand: 'senior' });
    });
    const upgrade = page.locator('dialog.trial-upgrade-dialog');
    await upgrade.getByText(/您已完成【数学】免费体验/).waitFor();
    assert.equal(await upgrade.locator('.membership-plan, [data-membership-filters], [data-trial-login]').count(), 0);
    assert.match(await upgrade.innerText(), /许老师，18986280310（微信同号）/);
    assert.equal(await upgrade.evaluate(node => getComputedStyle(node).backgroundColor), 'rgb(250, 249, 246)');
    assert.ok((await upgrade.boundingBox()).width <= 320);
    await upgrade.getByRole('button', { name: '复制许老师联系方式' }).click();
    await upgrade.getByText('已复制许老师的联系方式。').waitFor();
    assert.equal(await page.evaluate(() => window.copied), '18986280310');
    await upgrade.getByRole('button', { name: '兑换激活码' }).click();
    await publicDialog.getByLabel('会员激活码').waitFor();
    await page.waitForFunction(() => document.activeElement?.name === 'code');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
  console.log('Art membership dialog filters commercial plans and groups equal plan names without losing subject expiry.');
}

main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
