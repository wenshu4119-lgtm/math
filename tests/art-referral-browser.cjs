const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { DatabaseSync } = require('node:sqlite');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

const origin = 'https://art.mrxu.uk';
const prefix = '/api/public/referrals/';
const assets = {
  '/': ['public/art-admissions.html', 'text/html; charset=utf-8'],
  '/public/styles/art-referral.css': ['public/styles/art-referral.css', 'text/css'],
  '/public/js/art-referral.js': ['public/js/art-referral.js', 'text/javascript'],
  '/public/styles/site-contact.css': ['public/styles/site-contact.css', 'text/css'],
  '/public/js/site-contact.js': ['public/js/site-contact.js', 'text/javascript'],
  '/public/shared/assets/wechat-contact-qr.png': ['public/shared/assets/wechat-contact-qr.png', 'image/png'],
  '/favicon.svg': ['favicon.svg', 'image/svg+xml']
};

function database(sqlite) {
  return {
    prepare(sql) {
      const bind = (...params) => ({
        first: async () => sqlite.prepare(sql).get(...params),
        all: async () => ({ results: sqlite.prepare(sql).all(...params) }),
        run: async () => ({ meta: sqlite.prepare(sql).run(...params) }),
        runStatement: () => sqlite.prepare(sql).run(...params)
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sqlite.exec('BEGIN');
      try {
        const results = statements.map(statement => ({ meta: statement.runStatement() }));
        sqlite.exec('COMMIT');
        return results;
      } catch (error) {
        sqlite.exec('ROLLBACK');
        throw error;
      }
    }
  };
}

async function main() {
  const { handleArtReferral } = await import('../src/art-referrals.mjs');
  const sqlite = new DatabaseSync(':memory:');
  sqlite.exec(await readFile('migrations/20261211_art_referrals.sql', 'utf8'));
  sqlite.prepare('INSERT INTO referral_channels(id,channel_code,teacher_name,org_name) VALUES(?,?,?,?)')
    .run('local-channel', 'T_BROWSER', '测试老师', '验收画室');
  const DB = database(sqlite);
  const calls = [];
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  async function install(page) {
    await page.addInitScript(() => Object.defineProperty(window.navigator, 'share', { configurable: true, value: undefined }));
    await page.route('**/cdn-cgi/**', route => route.abort());
    await page.route('https://cdnjs.cloudflare.com/**', route => route.abort());
    await page.route(origin + '/**', async route => {
      const req = route.request();
      const url = new URL(req.url());
      const asset = assets[url.pathname];
      if (asset) return route.fulfill({ contentType: asset[1], body: await readFile(asset[0]) });
      if (!url.pathname.startsWith(prefix)) return route.fulfill({ status: 404, body: '' });
      const body = req.postData();
      const request = new Request(url, { method: req.method(), headers: await req.allHeaders(), ...(body && { body }) });
      const response = await handleArtReferral(request, { DB }, url, {
        reply: (data, code, headers) => Response.json(data, { status: code, headers }),
        sameOrigin: () => true, readJsonBody: incoming => incoming.json()
      });
      const text = await response.text();
      calls.push({ action: url.pathname.slice(prefix.length), status: response.status,
        ...(body && { input: JSON.parse(body), reply: JSON.parse(text) }) });
      return route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body: text });
    });
  }

  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 800 }, permissions: ['clipboard-read', 'clipboard-write'] });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await install(page);
    await page.goto(origin + '/?ref=T_BROWSER');
    await page.getByText('特邀学习诊断通道 · 验收画室 推荐').waitFor();
    const signup = new URL(await page.getByRole('link', { name: '创建免费账号' }).getAttribute('href'));
    assert.equal(signup.origin + signup.pathname, 'https://mrxu.uk/register');
    assert.equal(signup.searchParams.get('ref'), 'T_BROWSER');
    assert.equal(signup.searchParams.get('track'), 'art');
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('mrxu-art-referral-v1')).originRef), 'T_BROWSER');
    assert.equal(await page.evaluate(() => document.cookie.includes('__Host-art-referral')), false);
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);

    const diagnose = page.locator('[data-diagnose]');
    await diagnose.getByLabel('首选科目').selectOption('hist');
    await diagnose.getByLabel('再选科目一').selectOption('geo');
    await diagnose.getByLabel('再选科目二').selectOption('geo');
    await diagnose.getByLabel('当前总分').fill('350');
    await diagnose.getByLabel('目标总分').fill('520');
    await diagnose.getByRole('button', { name: '生成专属消灯提分方案' }).click();
    assert.equal(await diagnose.getByLabel('再选科目二').evaluate(field => field.validationMessage), '请选择两门不同的再选科目。');
    assert.equal(calls.filter(call => call.action === 'diagnose').length, 0);
    await diagnose.getByLabel('再选科目二').selectOption('politics');
    await diagnose.getByLabel('还剩多少自然日').fill('90');
    await diagnose.getByLabel('最想补的科目').selectOption('geo');
    await diagnose.getByRole('button', { name: '生成专属消灯提分方案' }).click();
    await page.getByRole('heading', { name: '你的阶段目标' }).waitFor();
    assert.deepEqual(calls.find(call => call.action === 'diagnose').input, { subjects: ['hist', 'geo', 'politics'], currentScore: 350, targetScore: 520, remainingDays:90, dailyMinutes:90, lossSubject:'geo', lossType:'foundation',losses:{} });
    assert.match(await page.locator('[data-plan]').innerText(), /350 → 520 分[\s\S]*90 个自然日[\s\S]*77 天训练[\s\S]*优先补地理/);
    assert.equal(await page.locator('[data-tiers] details').count(),3);
    assert.equal(await page.locator('[data-tiers] details[open] ol li').count(),6);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
    assert.equal(await page.locator('[data-lead]').getByLabel('目标总分（选填）').inputValue(), '520');

    const trial = page.locator('[data-trial]');
    await trial.getByLabel('试做学科').selectOption('geo');
    await trial.getByRole('button', { name: '开始试做' }).click();
    await trial.getByRole('heading', { name: '地理 · 3 道母题' }).waitFor();
    const questionPacket = calls.find(call => call.action === 'trial');
    assert.equal(questionPacket.reply.items.length, 3);
    assert.ok(questionPacket.reply.items.every(item => !('answer' in item) && !('hook' in item) && !('detail' in item)));
    assert.equal(await trial.getByText('查看四维解析').count(), 0);
    for (const field of await trial.locator('[data-quiz] fieldset').all()) await field.getByRole('radio').first().check();
    await trial.getByRole('button', { name: '交卷看解析' }).click();
    await trial.getByRole('heading', { name: /答对 \d \/ 3 题/ }).waitFor();
    await trial.getByText('查看四维解析').first().click();
    assert.equal(await trial.locator('.funnel-dimension:visible h4').count(), 4);
    const reopened = page.waitForResponse(response => response.url().endsWith(prefix + 'trial'));
    await trial.getByRole('button', { name: '开始试做' }).click();
    assert.equal((await (await reopened).json()).result.items.length, 3);
    await trial.getByRole('heading', { name: /答对 \d \/ 3 题/ }).waitFor();
    assert.equal(await trial.getByRole('button', { name: '交卷看解析' }).count(), 0);

    await trial.getByRole('button', { name: '2 张背诵卡' }).click();
    await trial.getByRole('button', { name: '开始翻卡' }).click();
    await trial.getByRole('heading', { name: '先学两张卡' }).waitFor();
    assert.equal(await trial.getByRole('button', { name: '翻到背面' }).count(), 2);
    const flip = trial.getByRole('button', { name: '翻到背面' }).first();
    await flip.focus();
    await page.keyboard.press('Enter');
    assert.equal(await trial.getByRole('button', { name: '翻回正面' }).getAttribute('aria-expanded'), 'true');
    await trial.getByRole('button', { name: '闭卷自测' }).click();
    await trial.getByRole('heading', { name: '两张卡 · 闭卷自测' }).waitFor();
    assert.equal(await trial.getByRole('button', { name: '翻回正面' }).count(), 0);
    for (const field of await trial.locator('[data-quiz] fieldset').all()) await field.getByRole('radio').first().check();
    await trial.getByRole('button', { name: '交卷看解析' }).click();
    await trial.getByRole('heading', { name: /答对 \d \/ 2 题/ }).waitFor();

    await page.getByRole('button', { name: '每周考情周报' }).click();
    await page.getByRole('heading', { name: '教学周示例' }).waitFor();
    assert.equal(await page.getByRole('heading', { name: '训练日示例' }).count(), 0);
    await page.getByRole('button', { name: '发给孩子试做 3 道题' }).click();
    await page.getByText('分享链接已复制。').waitFor();
    const shared = new URL(await page.locator('[data-share-url]').inputValue());
    assert.equal(shared.searchParams.get('ref'), 'T_BROWSER');
    assert.equal(shared.hash, '#trial');
    assert.equal(await page.evaluate(() => navigator.clipboard.readText()), shared.href);
    await page.getByRole('button', { name: '推荐给其他艺考家长' }).click();
    await page.getByText('分享链接已复制。').waitFor();
    const shareToParent = new URL(await page.locator('[data-share-url]').inputValue());
    assert.equal(shareToParent.hash, '');
    assert.equal(shareToParent.searchParams.get('via'), shared.searchParams.get('via'));
    await page.getByRole('button', { name: '复制咨询信息' }).click();
    await page.getByText('咨询信息已复制。').waitFor();
    assert.match(await page.evaluate(() => navigator.clipboard.readText()), /18986280310.*百步亭现代城一区商铺/);

    const friend = await browser.newPage({ viewport: { width: 320, height: 780 } });
    await install(friend);
    await friend.goto(shared.href);
    await friend.getByText('特邀学习诊断通道 · 验收画室 推荐').waitFor();
    assert.ok(calls.find(call => call.action === 'session' && call.input.via === shared.searchParams.get('via')));
    const lead = friend.locator('[data-lead]');
    await lead.getByLabel('学生姓名').fill('本地验收');
    await lead.getByLabel('家长手机号').fill('13800000000');
    await lead.getByLabel('首选科目').selectOption('phys');
    await lead.getByLabel('再选科目一').selectOption('chem');
    await lead.getByLabel('再选科目二').selectOption('bio');
    await lead.getByRole('checkbox').check();
    await lead.getByRole('button', { name: '预约许老师 1 对 1 试卷诊断 & 免费领《艺考高频母题精编》' }).click();
    await lead.getByText(/预约已提交/).waitFor();
    assert.deepEqual(calls.find(call => call.action === 'lead').input, { studentName: '本地验收', parentPhone: '13800000000',
      subjects: ['phys', 'chem', 'bio'], currentScore: null, targetScore: null });
    await lead.getByRole('link', { name: '领取《艺考高频母题精编》' }).waitFor();
    assert.equal(await lead.getByRole('link', { name: '领取《艺考高频母题精编》' }).getAttribute('href'), prefix + 'handout');
    assert.equal(await friend.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
    assert.equal(sqlite.prepare('SELECT COUNT(*) AS n FROM referral_leads WHERE channel_code=? AND via_visitor_id=?')
      .get('T_BROWSER', shared.searchParams.get('via')).n, 1);

    if (process.env.ENROLLMENT_AXE_PATH) {
      await page.addScriptTag({ path: process.env.ENROLLMENT_AXE_PATH });
      const violations = await page.evaluate(async () => (await axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] }
      })).violations.map(violation => [violation.id, violation.nodes.map(node => node.target)]));
      assert.deepEqual(violations, []);
    }
    assert.deepEqual(errors, []);
    console.log('Art referral browser smoke passed.');
  } finally {
    await browser.close();
    sqlite.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
