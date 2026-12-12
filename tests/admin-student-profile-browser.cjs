// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.setContent('<div id="admin" data-active-module="admin"></div>');
    await page.addStyleTag({ path: 'frontend/styles/role-accounts.css' });
    await page.evaluate(() => {
      const profiles = {
        'art-learner': {
          student_id: 'art-learner', name: '艺考测试学员', note: '演示备注', is_art: true, art_full_card: true,
          subject_keys: ['cn', 'math', 'en', 'hist', 'geo', 'politics'], start_date: '2026-10-21',
          baseline_score: 240, target_score: 450, access_code: null, has_access_code: true,
          expires_at: '2027-05-01', access_code_expires_at: '2027-04-01', checkin_days: 13,
          cycle: { phase: 'round1', startDate: '2026-10-20', week: 8, currentLearningDay: 44 }
        },
        peer: { student_id: 'peer', name: '另一位学员', subject_keys: ['math'] }
      };
      function row(student) {
        return { studentId: student.student_id, displayAlias: student.name, subjectKeys: student.subject_keys,
          targetScore: student.target_score, userScene: student.is_art ? 'art_full' : 'senior_burst' };
      }
      window.profileWrites = [];
      window.MingshiV2Api = {
        isLoggedIn: () => true, getRole: () => 'admin', getSessionAuth: () => ({ role: 'admin', accountId: 'admin-test' }),
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        async fetchAdminUsers() { return { users: Object.values(profiles).map(row) }; },
        async fetchAdminLessonBoard(id) { return { student: row(profiles[id]), plans: [], lessons: [] }; },
        async requestJson(path, { method = 'GET', body } = {}) {
          if (path === '/api/v1/combat/admin/workbench') return { placement: [], lessons: [], redLag: [], unsigned: [] };
          if (path === '/api/admin/enrollment') return { tracks: [] };
          if (path !== '/api/admin/students/art-learner') throw new Error('Unexpected route: ' + path);
          const student = profiles['art-learner'];
          if (!student) throw new Error('学员不存在。');
          if (method === 'GET') return { student };
          window.profileWrites.push({ method, body });
          if (method === 'PUT') {
            const { regenerate_access_code, ...fields } = body;
            Object.assign(student, fields);
            if (regenerate_access_code) student.access_code = 'generated-Test_Access01';
            if (fields.start_date) student.cycle = { phase: 'round1', startDate: fields.start_date, week: 2, currentLearningDay: 8 };
            return { ok: true, student };
          }
          if (method === 'DELETE' && body.confirm_name === student.name) {
            delete profiles['art-learner'];
            return { ok: true, student_id: 'art-learner' };
          }
          throw new Error('确认姓名不一致。');
        }
      };
      window.MingshiV2Store = { getState: () => ({}) };
      window.MingshiV2Modules = { ModuleAdminReview: { render() {} } };
    });
    await page.addScriptTag({ path: 'frontend/components/enrolled-subject-picker.js' });
    await page.addStyleTag({ path: 'frontend/styles/staff-console.css' });
    await page.addScriptTag({ path: 'frontend/components/site-icons.js' });
    await page.addScriptTag({ path: 'frontend/components/staff-console.js' });
    await page.addScriptTag({ path: 'frontend/components/admin-student-profile.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-admin.js' });
    await page.evaluate(() => MingshiV2Modules.ModuleAdmin.render(document.querySelector('#admin'), {}));

    await page.locator('[data-adm-tab="users"]').click();
    const row = page.locator('[data-adm-user="art-learner"]');
    await row.getByRole('button', { name: '编辑资料' }).click();
    const edit = page.getByRole('dialog', { name: '编辑学员资料' });
    assert.equal(await edit.getByLabel('学员姓名').inputValue(), '艺考测试学员');
    assert.equal(await edit.getByLabel('备注标识').inputValue(), '演示备注');
    assert.equal(await edit.getByLabel('开班起始日期').inputValue(), '2026-10-21');
    assert.equal(await edit.getByLabel('艺考全包卡有效期至').inputValue(), '2027-05-01');
    assert.equal(await edit.getByLabel('访问码有效期至').inputValue(), '2027-04-01');
    assert.equal(await edit.getByLabel('冷启动摸底分数').inputValue(), '240');
    assert.equal(await edit.getByLabel('目标分数').inputValue(), '450');
    assert.equal(await edit.getByLabel('历史', { exact: true }).isChecked(), true);
    assert.equal(await edit.getByLabel('地理', { exact: true }).isChecked(), true);
    await edit.getByText('教学周期从 2026-10-20（周二）起算。').waitFor();

    await edit.getByLabel('物理', { exact: true }).check();
    await edit.getByLabel('化学', { exact: true }).check();
    await edit.getByRole('button', { name: '保存资料' }).click();
    await edit.getByRole('alert').getByText(/选择两科/).waitFor();
    assert.deepEqual(await page.evaluate(() => window.profileWrites), []);

    await edit.getByLabel('政治', { exact: true }).uncheck();
    await edit.getByLabel('学员姓名').fill('已更名艺考学员');
    await edit.getByLabel('开班起始日期').fill('2026-12-01');
    await edit.getByLabel('冷启动摸底分数').fill('245.5');
    await edit.getByLabel('访问码有效期至').fill('2027-06-01');
    await edit.getByRole('button', { name: '重新生成' }).click();
    await edit.getByRole('button', { name: '保存资料' }).click();
    const codeImpact = page.locator('dialog.site-confirm[open]:not([data-final])');
    const codeFinal = page.locator('dialog.site-confirm[open][data-final]');
    await codeImpact.getByText(/艺考测试学员.*原访问码将失效/).waitFor();
    await codeImpact.getByRole('button', { name: '继续确认' }).click();
    await codeFinal.getByRole('button', { name: '取消' }).click();
    assert.deepEqual(await page.evaluate(() => window.profileWrites), []);
    await edit.getByRole('button', { name: '保存资料' }).click();
    await codeImpact.getByRole('button', { name: '继续确认' }).click();
    await codeFinal.getByRole('button', { name: '确认变更访问码' }).click();
    assert.equal(await edit.getByLabel('已生成新访问码').inputValue(), 'generated-Test_Access01');
    assert.deepEqual(await page.evaluate(() => window.profileWrites), [{ method: 'PUT', body: {
      name: '已更名艺考学员', start_date: '2026-12-01', baseline_score: 245.5, access_code_expires_at: '2027-06-01',
      subject_keys: ['cn', 'math', 'en', 'phys', 'geo', 'chem'], regenerate_access_code: true
    } }]);
    await edit.getByRole('button', { name: '完成' }).click();
    await row.getByText('已更名艺考学员').waitFor();

    await page.locator('[data-adm-tab="lessons"]').click();
    const studentSelector = page.locator('[data-adm-lesson-student]');
    await studentSelector.locator('option[value="art-learner"]').waitFor({ state: 'attached' });
    await studentSelector.selectOption('art-learner');
    await page.getByRole('button', { name: '编辑资料' }).click();
    await edit.getByText('Week 2 · Day 8', { exact: false }).waitFor();
    assert.equal(await edit.getByLabel('物理', { exact: true }).isChecked(), true);
    assert.equal(await edit.getByLabel('化学', { exact: true }).isChecked(), true);
    assert.equal(await edit.getByLabel('访问码有效期至').inputValue(), '2027-06-01');
    await page.keyboard.press('Escape');

    await page.locator('.account-risk-zone summary').first().click();
    const trash = page.getByRole('button', { name: '删除', exact: true });
    assert.equal(await trash.evaluate(button => button.dataset.staffIcon), 'trash-2');
    await trash.hover();
    // The browser may deliver its scroll-into-view notification after pointerover.
    // A delayed scroll event must not dismiss a tooltip that is still anchored.
    await page.evaluate(async()=>{
      document.dispatchEvent(new Event('scroll'));
      await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));
    });
    assert.equal(await page.locator('.staff-tooltip').count(),1);
    // Mouse exit and focus loss on the previous action may arrive together.
    await trash.evaluate(async button=>{
      const prior=document.createElement('button');
      prior.dataset.staffTip='另一个操作';
      prior.style.cssText='position:fixed;top:2px;right:2px';
      document.body.append(prior);
      prior.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
      prior.dispatchEvent(new PointerEvent('pointerout',{bubbles:true,pointerType:'mouse'}));
      prior.dispatchEvent(new FocusEvent('focusout',{bubbles:true}));
      button.dispatchEvent(new PointerEvent('pointerover',{bubbles:true,pointerType:'mouse'}));
      prior.remove();
      await new Promise(resolve=>setTimeout(resolve,180));
    });
    assert.equal(await page.locator('.staff-tooltip').count(),1);
    assert.equal(await page.locator('.staff-tooltip').innerText(), '永久删除学员');
    await trash.click();
    const first = page.getByRole('dialog', { name: '永久删除学员？' });
    await first.getByText(/已更名艺考学员.*学号.*排课.*精品.*云端文件/).waitFor();
    await first.getByRole('button', { name: '取消' }).click();
    await page.locator('.admin-student-profile').waitFor({ state: 'detached' });
    assert.equal(await page.evaluate(() => window.profileWrites.length), 1);
    await trash.click();
    await first.getByRole('button', { name: '继续核对姓名' }).click();
    const remove = page.getByRole('dialog', { name: '删除学员' });
    await remove.getByText('累计打卡 13 天').waitFor();
    await remove.getByText('已更名艺考学员', { exact: true }).waitFor();
    const confirm = remove.getByRole('button', { name: '确认彻底删除' });
    assert.equal(await page.locator('dialog[open]').count(),1);
    await remove.getByLabel('删除原因').selectOption('request');
    assert.equal(await confirm.isDisabled(), true);
    await remove.getByLabel('输入学员姓名确认').fill('艺考测试学员');
    assert.equal(await confirm.isDisabled(), true);
    await remove.locator('form').dispatchEvent('submit');
    assert.equal(await page.evaluate(() => window.profileWrites.length), 1);
    await remove.getByLabel('输入学员姓名确认').fill('已更名艺考学员');
    assert.equal(await confirm.isEnabled(), true);
    await remove.getByLabel('输入学员姓名确认').fill('');
    assert.equal(await confirm.isDisabled(),true);
    await remove.getByRole('button', { name: '取消' }).click();
    await remove.waitFor({ state: 'hidden' });
    assert.equal(await page.evaluate(() => window.profileWrites.length), 1);
    await trash.click();
    await first.getByRole('button', { name: '继续核对姓名' }).click();
    await remove.getByLabel('输入学员姓名确认').fill('已更名艺考学员');
    await remove.getByLabel('删除原因').selectOption('request');
    await confirm.click();
    await remove.waitFor({ state: 'hidden' });
    await studentSelector.locator('option[value="art-learner"]').waitFor({ state: 'detached' });
    assert.equal(await studentSelector.inputValue(), '');
    await page.locator('[data-adm-tab="users"]').click();
    await page.locator('[data-adm-user="peer"]').waitFor();
    assert.equal(await row.count(), 0);
    assert.deepEqual(await page.evaluate(() => window.profileWrites.at(-1)), {
      method: 'DELETE', body: { confirm_name:'已更名艺考学员',reason:'request',confirmed:true }
    });
    assert.deepEqual(errors, []);
    console.log('Admin student profile browser checks passed.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
