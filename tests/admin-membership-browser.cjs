// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('**/*',route=>route.request().isNavigationRequest()?route.fulfill({contentType:'text/html',body:'<!DOCTYPE html><html></html>'}):route.abort());
    await page.goto('https://isolated.invalid/fixture');
    await page.setContent('<div id="admin" data-active-module="admin"></div>');
    await page.addStyleTag({ path: 'frontend/styles/app-v2.css' });
    await page.addStyleTag({ path: 'frontend/styles/role-accounts.css' });
    await page.addStyleTag({ path: 'frontend/styles/family-binding.css' });
    await page.evaluate(() => {
      const plans = [
        ['free', '免费体验版', 'all', 'free'], ['senior_single', '高中单科爆破卡', 'senior', 'single_subject'],
        ['junior_single', '中考单科爆破卡', 'junior', 'single_subject'], ['art_single', '艺考单科爆破卡', 'art', 'single_subject'],
        ['all_subject_term', '全科靶向消灯卡', 'all', 'all_subjects'], ['sprint_vip', '全脱产 / 冲刺全包卡', 'all', 'full_sprint']
      ].map(([planCode, title, trackBand, scopeType]) => ({ planId: planCode, planCode, title, trackBand, scopeType,
        defaultDays: scopeType === 'free' ? 0 : 60, active: true, features: [] }));
      const subscriptions = [];
      const admin = '/api/v1/membership/admin';
      const direct = '/api/admin/students';
      const directStudents = [];
      window.adminWrites = [];
      Object.defineProperty(navigator, 'clipboard', { configurable: true,
        value: { writeText: async value => { window.copiedDirectCredential = value; } } });
      window.MingshiV2Api = {
        getSessionAuth: () => ({ accountId: 'test-admin', role: 'admin' }), isLoggedIn: () => true, getRole: () => 'admin',
        escapeHtml: value => String(value ?? '').replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        listAdminMemberCodes: async () => { throw Error('旧台账不应再被挂载'); },
        async requestJson(path, { body } = {}) {
          if (body) window.adminWrites.push({ path, body });
          if (path === '/api/v1/combat/admin/workbench') return { placement: [], lessons: [], redLag: [], unsigned: [] };
          if (path === '/api/admin/enrollment') return { tracks: [] };
          if (path.startsWith('/api/admin/intake?'))return {matches:[]};
          if (path.startsWith('/api/admin/accounts/affected?')) return {rows:[]};
          if (path.startsWith('/api/admin/accounts?role=teacher')) return { accounts: [
            { accountId: 'math-teacher', displayName: '测试老师', active: true, subjectKeys: ['math'] }
          ] };
          if (path.startsWith(direct + '/direct-list?')) {
            const query = new URL(path, 'https://mrxu.uk').searchParams.get('q');
            return { students: directStudents.filter(student => !query || student.username.includes(query)) };
          }
          if (path === direct + '/direct-grant') {
            const student = { accountId: 'direct-account', displayName: body.student_name, username: body.username,
              band: body.band, planCode: body.plan_code, allowedSubjects: [...body.allowed_subjects], expiresAt: '2027-03-03T12:00:00Z',
              familyBindCode: 'P83921' };
            directStudents.push(student);
            return { ok: true, student };
          }
          if (path === direct + '/direct-account/append-grant') {
            directStudents[0].allowedSubjects.push(...body.allowed_subjects);
            return { ok: true, student: directStudents[0] };
          }
          if (path === '/api/admin/accounts/reset-password') return { ok: true };
          if (path === '/api/admin/accounts/reset-family-bind-code') {
            directStudents[0].familyBindCode = 'P90437';
            return { ok:true, familyBindCode:'P90437' };
          }
          if (path === admin) return { plans, codes: [
            { code_id: 'act_test', kind: 'plan', status: 'unused', code_suffix: '5237' },
            { code_id: 'familycode_historical', kind: 'family', status: 'unused', code_suffix: '9432', readOnly: true }
          ], requests: [] };
          if (path === admin + '/revoke' || path === '/api/admin/accounts/status') return { ok: true };
          if (path.startsWith('/api/admin/accounts?')) return { accounts: [
            { accountId: 'sample-teacher', role: 'teacher', username: 'class-teacher', displayName: '测试赵老师', status: 'active' }
          ] };
          if (path.startsWith(admin + '/subscriptions?')) return { subscriptions };
          if (path === admin + '/plan') { plans.push({ ...body, planId: body.planCode }); return { ok: true }; }
          if (path === admin + '/codes') return { codes: ['KDXD-AAAA-BBBB-CCCC-DDDD-EEEE-FFFF'] };
          if (path === '/api/admin/accounts/enroll') return {
            student: { studentId: 'new-student', displayName: body.student.displayName, username: body.student.username,
              gradeBand: body.gradeBand, familyBindCode:'P25834' },
            parentUsername: body.parent?.username
          };
          if (path === admin + '/grant') {
            subscriptions.push(...body.allowed_subjects.map(subject => ({ subscriptionId: `new-${subject}`, title: '高中单科爆破卡',
              allowedBand: 'senior', allowedSubject: subject, expiresAt: '2027-03-03' })));
            return { subscriptions };
          }
          throw new Error('Unexpected endpoint: ' + path);
        }
      };
      window.MingshiV2Store = { getState: () => ({}) };
      window.WYJMotion = { openDrawer: node => node.showModal(), closeDrawer: node => node.close() };
    });
    await page.addScriptTag({ path: 'frontend/components/site-icons.js' });
    await page.addScriptTag({ path: 'frontend/components/enrolled-subject-picker.js' });
    await page.addScriptTag({ path: 'frontend/components/family-binding.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-admin-accounts.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-admin-direct-grant.js' });
    await page.addScriptTag({ path: 'frontend/modules/module-admin.js' });
    await page.evaluate(() => MingshiV2Modules.ModuleAdmin.render(document.querySelector('#admin'), {}));

    await page.locator('[data-adm-tab="codes"]').click();
    await page.locator('[data-code-view=plans]').click();
    await page.locator('[data-edit-membership-plan="senior_single"]').waitFor();
    assert.equal(await page.locator('[data-edit-membership-plan]').count(), 6);
    await page.locator('[data-add-membership-plan]').click();
    const planEditor = page.getByRole('dialog', { name: '新增会员等级' });
    await planEditor.locator('[name=planCode]').fill('math_hotspot');
    await planEditor.locator('[name=title]').fill('数学专项卡');
    await planEditor.locator('[name=trackBand]').selectOption('senior');
    await planEditor.getByRole('button', { name: '保存等级' }).click();
    await page.locator('[data-edit-membership-plan="math_hotspot"]').waitFor();

    await page.locator('[data-code-view=issue]').click();
    const codeForm = page.locator('[data-create-membership-code]');
    assert.equal(await codeForm.locator('[name=planCode]').inputValue(), 'free');
    assert.equal(await codeForm.locator('[name=durationDays]').isVisible(), false);
    await codeForm.locator('[name=planCode]').selectOption('senior_single');
    assert.equal(await codeForm.locator('[name=subjectMode]').inputValue(), 'selectable');
    await codeForm.locator('[name=subjectMode]').selectOption('fixed');
    await codeForm.getByRole('button', { name: '全选当前学段' }).click();
    assert.equal(await codeForm.locator('[name=allowed_subjects]:checked').count(), 9);
    await codeForm.getByRole('button', { name: '清空' }).click();
    assert.equal(await codeForm.locator('[name=allowed_subjects]:checked').count(), 0);
    for (const key of ['math','en','phys']) await codeForm.locator(`[name=allowed_subjects][value=${key}]`).check();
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
    for (const key of ['en','phys']) await drawer.locator(`[name=allowed_subjects][value=${key}]`).check();
    await drawer.locator('[name=withParent]').check();
    await drawer.locator('[name=parentDisplayName]').fill('建档家长');
    await drawer.locator('[name=parentUsername]').fill('parent-local');
    await drawer.locator('[name=parentPassword]').fill('local-parent-test');
    await drawer.getByRole('button', { name: '创建并进入定级' }).click();
    await drawer.getByRole('heading', { name:'学员登录信息' }).waitFor();
    await drawer.getByRole('link', { name:'https://mrxu.uk/parent?code=P25834' }).waitFor();
    const grant = drawer.locator('[data-grant-membership]');
    await grant.locator('[name=planCode]').selectOption('senior_single');
    for (const key of ['math','en','phys']) await grant.locator(`[name=allowed_subjects][value=${key}]`).check();
    await grant.getByRole('button', { name: '保存会员权益' }).click();
    await drawer.getByText('会员权益已保存。').waitFor();

    const [plan, code, enrollment, assignment] = await page.evaluate(() => window.adminWrites.map(entry => entry.body));
    assert.equal(plan.planCode, 'math_hotspot');
    assert.deepEqual(code.allowed_subjects, ['math','en','phys']);
    assert.deepEqual(enrollment.subjectKeys, ['math','en','phys']);
    assert.equal(enrollment.parent.username, 'parent-local');
    assert.equal(assignment.studentId, 'new-student');
    assert.deepEqual(assignment.allowed_subjects, ['math','en','phys']);
    await page.keyboard.press('Escape');
    await page.locator('[data-adm-tab=direct]').click();
    const direct = page.locator('[data-direct-create]');
    await direct.locator('[name=student_name]').fill('直通验收学员');
    await direct.locator('[name=username]').fill('direct-learner');
    await direct.locator('[name=password]').fill('Local-pass-2026!');
    await direct.locator('[name=current_score]').fill('45');
    await direct.locator('[name=target_score]').fill('90');
    for (const key of ['en','phys']) await direct.locator(`[name=allowed_subjects][value=${key}]`).check();
    await direct.locator('[name=teacher_id]').selectOption('math-teacher');
    await direct.locator('[name=allowed_subjects][value=cn]').check();
    assert.equal(await direct.locator('[data-teacher-subject=math]').inputValue(),'math-teacher');
    await direct.locator('[name=allowed_subjects][value=cn]').uncheck();
    assert.equal(await direct.locator('[data-teacher-subject=math]').inputValue(),'math-teacher');
    const draft=await page.evaluate(()=>sessionStorage.getItem('mrxu.intake.test-admin'));
    assert.ok(draft?.includes('math-teacher'));
    assert.doesNotMatch(draft,/direct-learner|Local-pass|直通验收学员|password/);
    await page.locator('[data-adm-tab=accounts]').click();
    await page.locator('[data-adm-tab=direct]').click();
    await direct.getByText(/老师草稿已恢复/).waitFor();
    assert.equal(await direct.locator('[data-teacher-subject=math]').inputValue(),'math-teacher');
    assert.equal(await direct.locator('[name=password]').inputValue(),'');
    assert.equal(await direct.locator('[name=username]').inputValue(),'');
    await direct.locator('[name=student_name]').fill('直通验收学员');
    await direct.locator('[name=username]').fill('direct-learner');
    await direct.locator('[name=password]').fill('Local-pass-2026!');
    await direct.locator('[name=current_score]').fill('45');
    await direct.locator('[name=target_score]').fill('90');
    await direct.getByRole('button', { name: '确认建档并立即生效授权' }).click();
    await page.locator('[data-copy-direct]').click();
    assert.match(await page.evaluate(() => window.copiedDirectCredential), /direct-learner[\s\S]*Local-pass-2026![\s\S]*高中单科爆破卡 · 数学、英语、物理/);
    assert.doesNotMatch(await page.evaluate(() => window.copiedDirectCredential), /P83921/);
    await page.getByRole('button', { name:'一键复制发给家长' }).click();
    const parentMessage = await page.evaluate(() => window.copiedDirectCredential);
    assert.match(parentMessage, /https:\/\/mrxu\.uk\/parent\?code=P83921/);
    assert.doesNotMatch(parentMessage, /Local-pass-2026!/);
    await page.locator('[data-direct-extend=direct-account]').click();
    const editor = page.locator('[data-direct-editor]');
    await editor.locator('[name=allowed_subjects][value=chem]').check();
    await editor.getByRole('button', { name: '保存授权' }).click();
    await page.locator('[data-direct-rows]').getByText('数学、英语、物理、化学').waitFor();
    await page.locator('[data-direct-password=direct-account]').click();
    const passwordDialog = page.locator('dialog.account-password[open]');
    await passwordDialog.locator('[name=newPassword]').fill('New-local-2026!');
    await passwordDialog.getByRole('button', { name: '重置密码' }).click();
    const passwordCheck = page.locator('dialog.site-confirm[open]');
    await passwordCheck.getByRole('button', { name:'继续确认' }).click();
    await passwordCheck.getByRole('button', { name:'重置密码' }).click();
    await passwordDialog.locator('[data-copy-password]').click();
    assert.equal(await page.evaluate(() => window.copiedDirectCredential), 'New-local-2026!');
    await passwordDialog.locator('[data-done]').click();
    const [, , , , directGrant, appendGrant, reset] = await page.evaluate(() => window.adminWrites.map(entry => entry.body));
    assert.deepEqual(directGrant.allowed_subjects, ['math','en','phys']);
    assert.equal(directGrant.teacher_id, 'math-teacher');
    assert.deepEqual(directGrant.teachersBySubject,{math:'math-teacher'});
    assert.deepEqual(appendGrant.allowed_subjects, ['chem']);
    assert.equal(reset.accountId, 'direct-account');
    const list = page.locator('[data-direct-rows]');
    await list.getByText('P83921', { exact:true }).waitFor();
    await list.getByRole('button', { name:'复制家长链接' }).click();
    assert.equal(await page.evaluate(() => window.copiedDirectCredential), 'https://mrxu.uk/parent?code=P83921');
    const resetCode = list.getByRole('button', { name:'重置绑定码' });
    const first = page.locator('dialog.site-confirm[open]:not([data-final])');
    const final = page.locator('dialog.site-confirm[open][data-final]');
    const beforeReset = await page.evaluate(() => window.adminWrites.length);
    await resetCode.click();
    await first.getByText(/P83921.*将失效/).waitFor();
    await first.getByRole('button', { name:'继续确认' }).click();
    await final.getByRole('button', { name:'取消' }).click();
    assert.equal(await page.evaluate(() => window.adminWrites.length), beforeReset);
    await resetCode.click();
    await first.getByRole('button', { name:'继续确认' }).click();
    await final.getByRole('button', { name:'重置绑定码' }).click();
    await list.getByText('P90437', { exact:true }).waitFor();
    await page.locator('[data-direct-credential]').getByRole('link', { name:'https://mrxu.uk/parent?code=P90437' }).waitFor();
    assert.deepEqual((await page.evaluate(() => window.adminWrites.at(-1))).body, {
      accountId:'direct-account', expectedFamilyBindCode:'P83921'
    });
    await page.locator('[data-adm-tab="codes"]').first().click();
    await page.locator('[data-code-view=lookup]').click();
    const ledger = page.locator('[data-code-ledger]');
    await ledger.getByText('旧版只读').waitFor();
    assert.equal(await ledger.locator('[data-revoke-membership-code]').count(), 1);
    assert.equal(await page.locator('[data-adm-legacy-membership], [data-code-generate], #admGenerateCodesBtn').count(), 0);
    await page.locator('[data-code-view=issue]').click();
    const kind = codeForm.locator('[name=kind]');
    assert.equal(await codeForm.locator('[data-issue]:visible').count(), 1);
    await kind.selectOption('access');
    assert.equal(await codeForm.locator('[data-issue]:visible').count(), 1);
    await codeForm.locator('[name=userScene]').selectOption('senior_burst');
    await codeForm.locator('[data-access-subjects] [value=en]').check();
    await codeForm.getByRole('button', { name: '生成激活码' }).click();
    assert.deepEqual(await page.evaluate(() => window.adminWrites.at(-1).body.subjectKeys), ['math','en']);
    await kind.selectOption('family');
    await codeForm.locator('[name=durationDays]').fill('60');
    await codeForm.getByRole('button', { name: '生成激活码' }).click();
    assert.equal(await page.evaluate(() => window.adminWrites.at(-1).body.kind), 'family');
    const confirm = async (action, label, title, route) => {
      const count = await page.evaluate(() => window.adminWrites.length);
      await action.click();
      await first.getByText(label).waitFor();
      await first.getByRole('button', { name: '取消' }).click();
      await action.click();
      await first.getByRole('button', { name: '继续确认' }).click();
      await final.getByRole('button', { name: '取消' }).click();
      assert.equal(await page.evaluate(() => window.adminWrites.length), count);
      await action.click();
      await first.getByRole('button', { name: '继续确认' }).click();
      if (title==='停用账号') {
        assert.equal(await page.locator('dialog[open]').count(),1);
        await final.getByLabel('停用原因').selectOption('security');
        const name=final.getByLabel('输入姓名确认');
        await name.fill('测试赵老师');
        assert.equal(await final.getByRole('button',{name:title}).isEnabled(),true);
        await name.fill('');
        assert.equal(await final.getByRole('button',{name:title}).isDisabled(),true);
        await name.fill('测试赵老师');
      }
      await final.getByRole('button', { name: title }).click();
      await page.waitForFunction(n => window.adminWrites.length === n + 1, count);
      assert.equal(await page.evaluate(() => window.adminWrites.at(-1).path), route);
    };
    await page.locator('[data-code-view=lookup]').click();
    await confirm(ledger.locator('[data-revoke-membership-code]'), /尾号 5237.*将失效/, '作废激活码', '/api/v1/membership/admin/revoke');
    await page.locator('[data-adm-tab="accounts"]').click();
    await page.locator('.account-risk-zone').filter({has:page.locator('[data-account-status="sample-teacher"]')}).locator('summary').click();
    await confirm(page.locator('[data-account-status="sample-teacher"]'), /测试赵老师.*class-teacher.*将失效/, '停用账号', '/api/admin/accounts/status');
    assert.deepEqual(errors, []);
    console.log('Admin membership browser checks passed.');
  } finally { await browser.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
