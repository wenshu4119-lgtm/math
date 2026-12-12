// Fully isolated browser test. Requests to unrelated dashboard widgets get empty fixtures.
const { DatabaseSync } = require('node:sqlite');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const { d1 } = require('./helpers/senior-math-d1.cjs');
const origin = 'https://mrxu.uk';
const read = file => fs.readFileSync(path.join(__dirname, '..', file));
const password = crypto.randomUUID();
const sql = new DatabaseSync(':memory:');
const DB = d1(sql, ['schema.sql', 'migrations/20261204_four_role_accounts.sql','migrations/20261216_unified_accounts.sql',
  'migrations/20261230_admin_student_settings.sql', 'migrations/20261231_admin_student_access_expiry.sql']);
const prepare = DB.prepare;
DB.prepare = q => {
  const bind = (...args) => {
    const s = prepare(q).bind(...args);
    return { ...s, run: async () => s.run(), bind };
  };
  return bind();
};
DB.batch = async statements => {
  sql.exec('BEGIN');
  try {
    const results = [];
    for (const s of statements) results.push(await s.run());
    sql.exec('COMMIT');
    return results;
  } catch (error) { sql.exec('ROLLBACK'); throw error; }
};
function asset(request) {
  const pathname = new URL(request.url).pathname;
  const file = pathname === '/public/site-home' ? 'public/site-home.html'
    : ['/', '/knowledge', '/qbank', '/workspace'].includes(pathname) ? 'index.html' : pathname.slice(1);
  const mime = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' }[path.extname(file)];
  if (!mime || file.includes('..')) return new Response(null, { status: 404 });
  return new Response(read(file), { headers: { 'Content-Type': mime } });
}
const env = { DB, RBAC_STRICT_ACCOUNTS:'true', ASSETS: { fetch: asset } };
const errors = [], calls = [];
const base = '/api/v1/art-sprint/recitation/';
async function run(worker, browser, width) {
  const page = await browser.newPage({ viewport: { width, height: width > 400 ? 960 : 844 }, isMobile: width < 400, hasTouch: width < 400, serviceWorkers: 'block' });
  page.setDefaultTimeout(7000);
  page.on('pageerror', e => errors.push(e.message));
  await page.route('**/*', async route => {
    const incoming = route.request(), url = new URL(incoming.url());
    if (url.origin !== origin) return route.abort();
    const p = url.pathname;
    const request = new Request(url, { headers: await incoming.allHeaders(), method: incoming.method(), body: incoming.postDataBuffer() });
    try {
      const response = !p.startsWith('/api/') || p.startsWith('/api/auth/') || p === '/api/v1/combat/recitation/pack' ||
        p.startsWith(base) && p !== base+'today' ? await worker.fetch(request, env) : Response.json({});
      const body = Buffer.from(await response.arrayBuffer());
      if (p.startsWith('/api/')) calls.push([p,response.status, response.status >= 400 ? body.toString().slice(0,120) : '']);
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body });
    } catch (error) { errors.push(error.stack); await route.abort(); }
  });
  const shot = async label => {
    if (process.env.BATCH_ONE_VIEWS) await page.screenshot({ path: path.join(process.env.BATCH_ONE_VIEWS, label + '-' + width + '.png') });
  };
  const fit = async () => assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1), 'horizontal overflow');
  try {
    await page.goto(origin+'/?from=guest');
    const hero = await page.locator('main h1').innerText();
    await fit();
    await page.context().addCookies([{ name:'mrxu_session',value:'stale',domain:'.mrxu.uk', path:'/',secure:true,httpOnly:true }]);
    await page.goto(origin+'/');
    assert.equal(await page.locator('main h1').innerText(), hero);
    assert.equal(await page.locator('.accounts a[href="/login"]').count(),1);
    await page.locator('.accounts a[href="/login"]').click();
    const form = page.locator('#accountLoginForm');
    await form.locator('[name=identifier]').fill('study-'+width);
    await form.locator('[name=password]').fill(password);
    await form.locator('[type=submit]').click();
    await page.waitForURL('**/student**');
    await page.goto(origin+'/?from=auth');
    assert.equal(await page.locator('main h1').innerText(), hero);
    assert.match(await page.locator('.accounts').innerText(), /学生[\s\S]*进入我的工作台/);
    await fit();
    await shot('logged-home');
    await page.locator('.accounts a[href="/student"]').click();
    await page.locator('.student-today-grid').waitFor();
    // P1-11: opening the dashboard alone prepares the encrypted pack.
    const offline = page.locator('[data-offline-status]');
    await offline.locator('summary').filter({ hasText:'可离线背诵' }).waitFor();
    await offline.locator('summary').click();
    assert.match(await offline.innerText(), /最近更新.*待同步 0 条/);
    assert.equal(await offline.locator('a').getAttribute('href'), '/public/offline-recitation.html');
    await offline.locator('summary').click();
    // P2-03: a failed handout request and an empty catalog have different states.
    await page.route('**/api/student/senior-math-jingjiang/documents', route => route.fulfill({ json:{documents:[]} }), {times:1});
    const metric = page.locator('[data-today-metric=handouts]');
    await metric.getByRole('button', { name:'读取失败，重试' }).click();
    await metric.filter({ hasText:'暂无内容' }).waitFor();
    const firstPack = await page.evaluate(() => window.MingshiOfflineRecitation.load({ localOnly:true }));
    assert.equal(firstPack.offlineReady, true);
    assert.equal(firstPack.items.length, 1);
    await shot('student');
    await fit();
    await page.locator('[data-today-step=recitation]').click();
    await page.locator('[data-study-subject=en]').click();
    await page.locator('[data-study-recit] summary').first().click();
    const field = page.locator('[data-study-cloze] input').first();
    const submit = page.locator('[data-study-cloze] button.v2-btn-primary');
    await field.fill('错误');
    await submit.click();
    await page.waitForFunction(() => document.querySelector('[data-study-feedback]')?.textContent.trim());
    await field.fill('表示结果');
    await submit.click();
    await page.locator('[data-study-recit].is-passed').waitFor();
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM art_recitation_logs WHERE item_id='batch-en' AND verify_status='passed'").get().n, width === 1440 ? 1 : 2);
    await page.locator('[data-task-close]').click();
    await page.locator('[data-today-metric=recitation]').filter({ hasText:'1/1' }).waitFor();
    await page.waitForFunction(async () => {
      const pack = await window.MingshiOfflineRecitation.load({ localOnly:true });
      return pack?.items.some(item => item.status === 'passed');
    });
    const send = async (action, body) => page.evaluate(async ({url,body}) => {
      const r = await fetch(url, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
      return {status:r.status, data: await r.json()};
    }, {url: base + action,body});
    const replay = await send('claim',{itemId:'batch-en'});
    assert.equal(replay.data.item.verify_status, 'passed');
    const logId = replay.data.item.log_id;
    assert.equal((await send('offline/grade',{logId,answers:['表示结果']})).data.passed, true);
    assert.equal((await send('claim',{itemId:'batch-en', studentId:'other'})).status,403);
    assert.equal((await send('claim',{itemId:'batch-en',profileId:'foreign'})).status,404);
    assert.equal((await send('claim',{itemId:'batch-jn'})).status,403);
    assert.equal((await send('assign',{itemId:'batch-en'})).status,403);
    if (width === 390) {
      const other = sql.prepare('SELECT log_id FROM art_recitation_logs WHERE item_id=? AND log_id<>?').get('batch-en',logId);
      assert.equal((await send('offline/grade',{logId:other.log_id,answers:['表示结果']})).status,404);
    }
    const top = page.locator('#v2TopNavRoot header');
    assert.equal((await top.boundingBox()).height,56);
    assert.match(await top.textContent(), /核验同学/);
    assert.deepEqual(await top.locator('#studentSections a').allTextContents(),['今日学习','学习资料','错题复盘','学习报告']);
    const count = page.locator('.student-handout-count summary');
    assert.equal(await count.innerText(), '高中数学 · 366份精讲');
    await count.click();
    assert.equal(await page.locator('.student-handout-count strong').innerText(), '学生目录 · 183讲');
    const handoutSubtitle = page.locator('.student-today-grid .student-handout-subtitle');
    await handoutSubtitle.waitFor();
    await fit();
    await count.click();
    assert.equal(await handoutSubtitle.textContent(), '高中数学 · 366份精讲');
    assert.equal(await handoutSubtitle.getAttribute('title'), '高中数学 · 366份精讲（含教师版和学生版）');
    assert.equal(await page.getByRole('button',{name:'退出登录',exact:true}).count(),1);
    if (await top.locator('[data-student-menu]').isVisible()) await top.locator('[data-student-menu]').click();
    await top.locator('a[href="/student?view=report"]').click();
    await page.locator('[data-student-reports]').waitFor();
    await fit();
    assert.equal(await page.locator('.student-today-grid').isVisible(), false);
    for (const dest of ['knowledge','qbank']) {
      if (await top.locator('[data-student-menu]').isVisible()) await top.locator('[data-student-menu]').click();
      await top.locator('[data-student-view=resources]').click();
      await page.locator('[data-resource="'+dest+'"]').click();
      await page.waitForURL('**/'+dest+'**');
      await page.locator('#v2ModuleRoot[data-active-module="'+dest+'"]').waitFor({state:'attached'});
      assert.equal((await top.boundingBox()).height,56);
      await fit();
      if (await top.locator('[data-student-menu]').isVisible()) await top.locator('[data-student-menu]').click();
      await top.locator('#studentSections a[href="/student"]').click();
      await page.locator('.student-today-grid').waitFor();
    }
    await top.locator('#v2SignOutBtn').click();
    await page.waitForFunction(() => !document.querySelector('#studentSections'));
    assert.deepEqual(errors,[]);
    console.log('PASS', width, 'home/session, recitation, retry, ownership, navigation and sign-out');
  } catch (e) {
    console.error(page.url(), (await page.locator('body').innerText()).slice(0,480),calls.slice(-12),errors.slice(0,2));
    await shot('failure');
    throw e;
  } finally { await page.context().close(); }
}
(async () => {
  const { default: worker } = await import('../paper-worker.mjs');
  const { registerAccount } = await import('../unified-account-store.mjs');
  for (const width of [1440,390]) await registerAccount(DB,{ role:'student',username:'study-'+width,displayName:'核验同学',password,gradeBand:'senior' });
  sql.exec("UPDATE users SET membership_status='active',display_name='核验同学'");
  sql.exec(`INSERT INTO recitation_items(item_id,item_code,stage,subject_key,subject_label,module_key,module_title,title,rich_text,full_text,blank_text,blank_answers_json)
    VALUES('batch-en','batch-en','senior','en','英语','test','连词','结果','as a result','as a result','因此________','["as a result"]');
    INSERT INTO art_recitation_bank(item_id,subject_key,category,title,content_text,manual_node_id,content_hash) VALUES
    ('batch-en','en','短语','表示结果','as a result','senior_en_c01_i1','english'), ('batch-jn','en','短语','中考','therefore','junior_en_c01_i1','junior');`);
  const browser = await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try { for (const width of [1440,390]) await run(worker,browser,width); }
  finally { await browser.close(); sql.close(); }
})().catch(error => { console.error(error); process.exitCode=1; });
