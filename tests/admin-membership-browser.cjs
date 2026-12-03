// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<div id="admin" data-active-module="admin"></div>');
    await page.addStyleTag({ path: 'frontend/styles/role-accounts.css' });
    await page.evaluate(() => {
      const plans = [
        ['free', '免费体验版', 'all', 'free'], ['senior_single', '高中单科爆破卡', 'senior', 'single_subject'],
        ['junior_single', '中考单科爆破卡', 'junior', 'single_subject'], ['art_single', '艺考单科爆破卡', 'art', 'single_subject'],
        ['all_subject_term', '全科靶向消灯卡', 'all', 'all_subjects'], ['sprint_vip', '全脱产 / 冲刺全包卡', 'all', 'full_sprint']
      ].map(([planCode, title, trackBand, scopeType]) => ({ planId: planCode, planCode, title, trackBand, scopeType,
        defaultDays: scopeType === 'free' ? 0 : 60, active: true, features: [] }));
      const subscriptions = [];
      const admin = '/api/v1/membership/admin';
      window.adminWrites = [];
      window.MingshiV2Api = {
        getSessionAuth: () => ({ accountId: 'test-admin', role: 'admin' }), isLoggedIn: () => true, getRole: () => 'admin',
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        listAdminMemberCodes: async () => ({ codes: [] }),
        async requestJson(path, { body } = {}) {
          if (body) window.adminWrites.push({ path, body });
          if (path === '/api/v1/combat/admin/workbench') return { placement: [], lessons: [], redLag: [], unsigned: [] };
          if (path === '/api/admin/enrollment') return { tracks: [] };
          if (path === admin) return { plans, codes: [], requests: [] };
          if (path.startsWith(admin + '/subscriptions?')) return { subscriptions };
          if (path === admin + '/plan') { plans.push({ ...body, planId: body.planCode }); return { ok: true }; }
          if (path === admin + '/codes') return { codes: ['KDXD-AAAA-BBBB-CCCC-DDDD-EEEE-FFFF'] };
          if (path === '/api/admin/accounts/enroll') return {
            student: { studentId: 'new-student', displayName: body.student.displayName, gradeBand: body.gradeBand },
            parentUsername: body.parent?.username
          };
          if (path === admin + '/grant') {
            subscriptions.push({ subscriptionId: 'new-subscription', title: '高中单科爆破卡', allowedBand: 'senior',
              allowedSubject: body.allowedSubject, expiresAt: '2027-03-03' });
            return { subscriptions };
          }
          throw new Error('Unexpected endpoint: ' + path);
        }
      };
      window.MingshiV2Store = { getState: () => ({}) };
      window.WYJMotion = { openDrawer: node => node.showModal(), closeDrawer: node => node.close() };
    });
    await page.addScriptTag({ path: 'frontend/modules/module-admin-accounts.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-admin.js' });
    await page.evaluate(() => MingshiV2Modules.ModuleAdmin.render(document.querySelector('#admin'), {}));

    await page.locator('[data-adm-tab="codes"]').click();
    await page.locator('[data-edit-membership-plan="senior_single"]').waitFor();
    assert.equal(await page.locator('[data-edit-membership-plan]').count(), 6);
    await page.locator('[data-add-membership-plan]').click();
    const planEditor = page.getByRole('dialog', { name: '新增会员等级' });
    await planEditor.locator('[name=planCode]').fill('math_hotspot');
    await planEditor.locator('[name=title]').fill('数学专项卡');
    await planEditor.locator('[name=trackBand]').selectOption('senior');
    await planEditor.getByRole('button', { name: '保存等级' }).click();
    await page.locator('[data-edit-membership-plan="math_hotspot"]').waitFor();

    const codeForm = page.locator('[data-create-membership-code]');
    assert.equal(await codeForm.locator('[name=planCode]').inputValue(), 'free');
    assert.equal(await codeForm.locator('[name=durationDays]').isVisible(), false);
    await codeForm.locator('[name=planCode]').selectOption('senior_single');
    assert.equal(await codeForm.locator('[name=allowedSubject]').inputValue(), 'selectable');
    await codeForm.locator('[name=allowedSubject]').selectOption('math');
    await codeForm.getByRole('button', { name: '生成激活码' }).click();
    assert.equal(await page.locator('textarea[readonly]').inputValue(), 'KDXD-AAAA-BBBB-CCCC-DDDD-EEEE-FFFF');

    await page.locator('[data-adm-tab="today"]').click();
    await page.locator('[data-admin-queue="placement"]').click();
    const drawer = page.getByRole('dialog', { name: '待建档定级新学员' });
    await drawer.getByRole('button', { name: '+ 新增学员' }).click();
    assert.equal(await drawer.locator('[data-enrollment-parent]').isVisible(), false);
    await drawer.locator('[name=studentDisplayName]').fill('建档学员');
    await drawer.locator('[name=studentUsername]').fill('student-local');
    await drawer.locator('[name=studentPassword]').fill('local-student-test');
    await drawer.locator('[name=userScene]').selectOption('senior_burst');
    await drawer.locator('[name=withParent]').check();
    await drawer.locator('[name=parentDisplayName]').fill('建档家长');
    await drawer.locator('[name=parentUsername]').fill('parent-local');
    await drawer.locator('[name=parentPassword]').fill('local-parent-test');
    await drawer.getByRole('button', { name: '创建并进入定级' }).click();
    const grant = drawer.locator('[data-grant-membership]');
    await grant.locator('[name=planCode]').selectOption('senior_single');
    await grant.locator('[name=allowedSubject]').selectOption('math');
    await grant.getByRole('button', { name: '保存会员权益' }).click();
    await drawer.getByText('会员权益已保存。').waitFor();

    const [plan, code, enrollment, assignment] = await page.evaluate(() => window.adminWrites.map(entry => entry.body));
    assert.equal(plan.planCode, 'math_hotspot');
    assert.equal(code.allowedSubject, 'math');
    assert.deepEqual(enrollment.subjectKeys, ['math']);
    assert.equal(enrollment.parent.username, 'parent-local');
    assert.equal(assignment.studentId, 'new-student');
    assert.equal(assignment.allowedSubject, 'math');
    assert.deepEqual(errors, []);
    console.log('Admin membership browser checks passed.');
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
