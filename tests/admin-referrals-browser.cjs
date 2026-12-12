// Run from the project root with Node, Playwright and Chromium available.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, acceptDownloads: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.route('https://admin.test/', route => route.fulfill({
      contentType: 'text/html', body: '<!doctype html><html lang="zh-CN"><title>渠道测试</title><main data-active-module="admin"></main></html>'
    }));
    await page.route('https://admin.test/public/membership/qrcode.js', async route => route.fulfill({
      contentType: 'application/javascript', body: await readFile('public/membership/qrcode.js', 'utf8')
    }));
    await page.goto('https://admin.test/');
    for (const path of ['frontend/styles/app-v2.css', 'frontend/styles/workbench.css', 'frontend/styles/role-accounts.css',
      'frontend/styles/site-design.css', 'frontend/styles/staff-console.css']) await page.addStyleTag({ path });
    await page.evaluate(() => {
      const endpoint = '/api/admin/referrals';
      const channels = [{ code: 'T_FIXTURE01', teacherName: '李老师', orgName: '向日画室', remark: '公开课',
        stats: { visit: 19, diagnose: 11, trial_card: 3, trial_question: 5, share_click: 2, secondary: 2, lead_submit: 3, enrolled: 0 } },
      { code: 'DIRECT', isDirect: true, teacherName: '自然到访', orgName: '艺考招生页', stats: { visit: 5 } }];
      const leads = [
        { id: 'demo-lead-one', studentName: '小同学', subjects: ['hist', 'geo', 'chem'], currentScore: 318, targetScore: 460,
          parentPhone: '13800001111', status: 'pending', chain: [{ visitorId: 'v1', name: '临近同学' }, { visitorId: 'v2', name: null }],
          viaSequence: 2, createdAt: '2026-12-11 06:42:00' },
        { id: 'demo-lead-two', studentName: '后排同学', subjects: ['phys', 'chem', 'bio'], status: 'visited', parentPhone: '13800002222' },
        { id: 'demo-lead-three', studentName: '第三位同学', subjects: ['hist', 'geo', 'politics'], status: 'pending' }
      ];
      const writes = [];
      Object.defineProperty(navigator, 'clipboard', { value: {
        writeText: async text => { window.copiedReferralUrl = text; }
      } });
      window.referralWrites = writes;
      window.MingshiV2Store = { getState: () => ({}) };
      window.MingshiV2Api = {
        getSessionAuth: () => ({ role: 'admin', accountId: 'admin-fixture' }), isLoggedIn: () => true, getRole: () => 'admin',
        escapeHtml: value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;'),
        fetchAdminUsers: async () => ({ users: [] }),
        async requestJson(path, { method = 'GET', body } = {}) {
          if (path === '/api/v1/combat/admin/workbench') return { placement: [], lessons: [], redLag: [], unsigned: [] };
          if (path === '/api/admin/enrollment-funnel') return { windows: [] };
          const url = new URL(path, 'https://admin.test');
          if (url.pathname === endpoint) {
            if (method === 'POST') {
              writes.push({ method, body });
              const channel = { ...body, code: 'T_NEWCHANNEL', stats: {} };
              channels.unshift(channel);
              return { ok: true, channel };
            }
            const channel = channels.find(item => item.code === url.searchParams.get('channel'));
            const offset = Number(url.searchParams.get('offset'));
            return { channels, channel, leads: channel?.code === 'T_FIXTURE01' ? leads.slice(offset, offset + 2) : [],
              hasMore: channel?.code === 'T_FIXTURE01' && offset + 2 < leads.length };
          }
          const lead = leads.find(item => path === endpoint + '/leads/' + item.id);
          if (lead && method === 'PATCH') {
            writes.push({ method, path, body });
            lead.status = body.status;
            channels.find(item => item.code === 'T_FIXTURE01').stats.enrolled = leads.filter(item => item.status === 'enrolled').length;
            return { ok: true, status: lead.status };
          }
          throw new Error('Unexpected application request ' + path);
        }
      };
    });
    for (const path of ['frontend/components/site-icons.js', 'frontend/components/staff-console.js',
      'frontend/modules/module-admin-referrals.js', 'frontend/modules/module-admin.js']) await page.addScriptTag({ path });
    await page.evaluate(() => window.MingshiV2Modules.ModuleAdmin.render(document.querySelector('main'), {}));
    await page.getByRole('button', { name: '招生渠道', exact: true }).click();
    await page.getByRole('heading', { name: '招生渠道与裂变追踪' }).waitFor();

    const channel = page.getByRole('row').filter({ hasText: '李老师' });
    assert.equal(await channel.locator('.referral-count').first().innerText(), '19');
    await channel.getByRole('button', { name: '复制专属链接' }).click();
    assert.equal(await page.evaluate(() => window.copiedReferralUrl), 'https://art.mrxu.uk/?ref=T_FIXTURE01');
    const direct = page.getByRole('row').filter({ hasText: '自然到访' });
    assert.equal(await direct.getByRole('button').count(), 1);
    await direct.getByRole('button', { name: '查看渠道详情' }).click();
    await page.getByText('该渠道暂无线索。').waitFor();
    await page.getByRole('button', { name: '返回全部渠道' }).click();

    await channel.getByRole('button', { name: '查看渠道详情' }).click();
    const target = page.locator('[data-referral-lead="demo-lead-one"]');
    assert.deepEqual(await target.locator('.referral-chain li').allTextContents(), ['李老师', '临近同学', '访客', '小同学']);
    await target.getByText('历史、地理、化学').waitFor();
    await target.getByRole('combobox').selectOption('enrolled');
    await target.getByRole('button', { name: '保存线索状态' }).click();
    await target.locator('[data-referral-status-badge]').getByText('已报名').waitFor();
    const enrolled = page.locator('[data-referral-metrics] > div').filter({ has: page.getByText('已报名', { exact: true }) });
    await enrolled.getByText('1', { exact: true }).waitFor();
    await page.getByRole('button', { name: '加载更多线索' }).click();
    await page.getByRole('rowheader', { name: /第三位同学/ }).waitFor();
    assert.equal(await page.locator('[data-referral-lead]').count(), 3);

    await page.setViewportSize({ width: 390, height: 844 });
    const tables = page.locator('.referral-table-wrap');
    assert.ok(await tables.count());
    for (const table of await tables.all()) {
      await table.focus();
      const info = await table.evaluate(el => {
        const cell = el.querySelector('tbody th');
        const start = cell.getBoundingClientRect().left;
        el.scrollLeft = 100;
        return { focused:document.activeElement === el, hint:getComputedStyle(el, '::before').content,
          scrolled:el.scrollLeft > 0, fixed:Math.abs(start - cell.getBoundingClientRect().left) < 1 };
      });
      assert.match(info.hint, /左右滑动/);
      assert.ok(info.focused && info.scrolled && info.fixed, JSON.stringify(info));
    }
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), true);
    await page.getByRole('textbox', { name: '老师姓名' }).fill('生成老师');
    await page.getByRole('textbox', { name: '学校或画室名' }).fill('生成画室');
    await page.getByRole('textbox', { name: '备注' }).fill('渠道测试');
    await page.getByRole('button', { name: '生成渠道码' }).click();
    await page.getByRole('heading', { name: '生成老师' }).waitFor();
    assert.deepEqual(await page.evaluate(() => window.referralWrites), [
      { method: 'PATCH', path: '/api/admin/referrals/leads/demo-lead-one', body: { status: 'enrolled' } },
      { method: 'POST', body: { teacherName: '生成老师', orgName: '生成画室', remark: '渠道测试' } }
    ]);

    await page.getByRole('button', { name: '生成二维码海报' }).click();
    const dialog = page.getByRole('dialog', { name: '渠道二维码海报' });
    const canvas = dialog.locator('canvas');
    await canvas.waitFor();
    await dialog.getByRole('button', { name: '复制专属链接' }).click();
    assert.equal(await page.evaluate(() => window.copiedReferralUrl), 'https://art.mrxu.uk/?ref=T_NEWCHANNEL');
    assert.equal(await canvas.evaluate(async node => {
      const { qrcode } = await import('/public/membership/qrcode.js');
      const qr = qrcode(0, 'M');
      qr.addData('https://art.mrxu.uk/?ref=T_NEWCHANNEL');
      qr.make();
      const moduleCount = qr.getModuleCount();
      const unit = Math.floor(474 / (moduleCount + 8));
      const x = Math.floor((900 - unit * (moduleCount + 8)) / 2);
      const ctx = node.getContext('2d');
      for (let row = 0; row < moduleCount; row += 1) {
        for (let col = 0; col < moduleCount; col += 1) {
          const [red] = ctx.getImageData(x + (col + 4) * unit + 1, 411 + (row + 4) * unit, 1, 1).data;
          if ((red < 128) !== qr.isDark(row, col)) return false;
        }
      }
      return true;
    }), true);
    const [download] = await Promise.all([
      page.waitForEvent('download'), dialog.getByRole('button', { name: '下载 PNG 海报' }).click()
    ]);
    const png = await readFile(await download.path());
    assert.match(download.suggestedFilename(), /T_NEWCHANNEL\.png$/);
    assert.deepEqual([...png.subarray(0, 8)], [137, 80, 78, 71, 13, 10, 26, 10]);
    assert.equal(png.readUInt32BE(16), 900);
    assert.equal(png.readUInt32BE(20), 1200);
    assert.deepEqual(errors, []);
    console.log('Admin referral menu, attribution chain, paging, lead follow-up, and QR poster browser checks passed.');
  } finally {
    await browser.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
