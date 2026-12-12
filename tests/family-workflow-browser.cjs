// Run from the repository root. Chromium is offline and all requests go to an in-memory Worker.
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve, extname } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { d1, loadQuestions } = require('./helpers/senior-math-d1.cjs');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const root = resolve(__dirname, '..');
const origin = 'https://mrxu.uk';
const art = 'https://art.mrxu.uk';

function assets(request) {
  let path = new URL(request.url).pathname;
  if (path.endsWith('/')) path += 'index.html';
  if (!extname(path)) path += '.html';
  const file = resolve(root, '.' + path);
  const type = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.css': 'text/css',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.json': 'application/json' }[extname(path)];
  if (!type || !file.startsWith(root + require('node:path').sep) || !existsSync(file)) return new Response('', { status: 404 });
  return new Response(readFileSync(file), { headers: { 'Content-Type': type + '; charset=utf-8' } });
}

async function fixture() {
  const { trainingStudent, NODE } = await import('./helpers/training-student.mjs');
  const f = await trainingStudent();
  const { sql, env, studentId, password, student, accepted, call } = f;
  f.handouts = new DatabaseSync(':memory:');
  env.SENIOR_MATH_HANDOUT_DB = d1(f.handouts, ['migrations/20270101_senior_math_handouts.sql',
    'migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']);
  loadQuestions(f.handouts);
  Object.assign(env, { ASSETS: { fetch: assets }, ENROLLMENT_RATE_LIMIT_SECRET: crypto.randomUUID(),
    TRIAL_QUOTA_SECRET: crypto.randomUUID(), PARENT_REPORT_LINK_SECRET: crypto.randomUUID() });
  for (const name of ['20261210_art_100d_universal', '20261210_art_120d_foundation', '20261210_art_closed_quiz','20270104_art_study_progress',
    '20261210_art_recitation_review', '20261210_art_parent_reports', '20261227_art_gaokao_weekly',
    '20261214_exam_photo_diagnoses', '20261220_student_file_archives', '20261220_teacher_lesson_notice_reads',
    '20261222_student_blind_practice']) {
    sql.exec(readFileSync(resolve(root, 'migrations/' + name + '.sql'), 'utf8'));
  }
  // This table is provisioned by the application on production D1, outside schema.sql.
  const ddl=readFileSync(resolve(root,'paper-worker.mjs'),'utf8').match(/CREATE TABLE IF NOT EXISTS art_node_light_table .*?(?=`)/);
  assert.ok(ddl,'Missing production art light schema');
  sql.exec(ddl[0]);
  const guardian = await accepted(call('/api/auth/register', '', { role: 'parent', username: 'family-test',
    displayName: '验收家长', studentDisplayName: '第一位孩子', gradeBand: 'junior', password }));
  const { bindCode } = await accepted(call('/api/student/bind-code', student));
  sql.exec("UPDATE question_bank SET source_file_name='验收母题' WHERE q_id='tr-multi'");
  sql.prepare("UPDATE student_profiles SET display_alias='第二位孩子' WHERE student_id=?").run(studentId);
  sql.prepare("INSERT OR IGNORE INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'senior','math','数学',1,'集合练习')").run(NODE);
  sql.prepare("INSERT INTO user_qbank_node_progress(user_id,node_id,stage,subject,attempts,correct,wrong,mastery_accuracy,light,last_attempt_at) VALUES (?,?,'senior','math',1,1,0,100,'green',datetime('now'))").run(studentId, NODE);
  const diagId = 'diag_' + 'a'.repeat(32);
  const topic = { nodeId: NODE, title: '集合练习', light: 'red' };
  sql.prepare("INSERT INTO exam_photo_diagnoses(diag_id,device_fingerprint,subdomain,subject_key,image_keys_json,recognized_items_json,four_color_summary_json,trial_handout_json,claimed_user_id,claimed_at,claim_token_hash) VALUES (?, 'device', 'art', 'math', '[]', '[]', ?, '{}', ?, datetime('now'),lower(hex(randomblob(32))))")
    .run(diagId, JSON.stringify({ topics: [topic], red: [topic], counts: { red: 1 } }), studentId);
  const share = await accepted(call('/api/public/enrollment/share', student, { diagId }));
  assert.ok(share.url.startsWith(origin + '/exam-photo-diagnosis?track=art&report='));
  return { ...f, guardian, bindCode, share };
}

async function run(browser, width) {
  const f = await fixture();
  const { sql, env, worker, studentId, student, password, guardian, bindCode, share, accepted, call, admin } = f;
  const context = await browser.newContext({ viewport: { width, height: width === 390 ? 844 : 960 },
    isMobile: width === 390, hasTouch: width === 390, serviceWorkers: 'block' });
  const errors = [];
  await context.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async value => { window.copied = value; } } });
  });
  await context.route('**/*', async route => {
    const item = route.request();
    const url = new URL(item.url());
    if (![origin, art].includes(url.origin)) return route.abort();
    try {
      const request = new Request(item.url(), {
        method: item.method(), headers: await item.allHeaders(), body: item.postDataBuffer() || undefined
      });
      const result = await worker.fetch(request, env);
      const headers = Object.fromEntries(result.headers);
      const body = Buffer.from(await result.arrayBuffer());
      // Playwright bypasses route handlers on HTTP redirect hops. Follow only validated local
      // Worker destinations through a new navigation, keeping DNS blocked throughout.
      if (result.status === 302 && item.isNavigationRequest()) {
        const target = new URL(headers.location, url);
        assert.equal(target.origin, origin);
        return route.fulfill({ contentType: 'text/html', body: '<script>location.replace(' +
          JSON.stringify(target.href) + ')</script>' });
      }
      if (process.env.DEBUG_FAMILY && (url.pathname.startsWith('/api/') || result.status >= 400)) {
        console.log(item.method(), url.pathname, result.status, result.status >= 400 ? body.toString().slice(0, 100) : '');
      }
      await route.fulfill({ status: result.status, headers, body });
    } catch (error) {
      if (!String(error).includes('closed')) errors.push(String(error));
      await route.abort().catch(() => {});
    }
  });
  const page = await context.newPage();
  page.on('pageerror', e => errors.push(e.stack));
  page.setDefaultTimeout(45000);
  const visible = async selector => page.locator(selector).first().waitFor({ state: 'visible' });
  const fit = async label => {
    const actual = await page.evaluate(() => [document.documentElement.scrollWidth, innerWidth]);
    assert.ok(actual[0] <= actual[1] + 1 && actual[1] === width, label + ': ' + actual.join('/'));
  };
  const count = () => sql.prepare("SELECT COUNT(*) AS n FROM parent_report_signatures WHERE student_id=? AND kind='weekly'").get(studentId).n;
  const pending = async () => (await accepted(call('/api/v1/combat/admin/workbench', admin))).unsigned.some(row => row.studentId === studentId);
  try {
    const token = new URL(share.url).searchParams.get('report');
    for (const query of ['report=' + token, 'sample=math']) {
      await page.goto(art + '/?' + query);
      await page.waitForURL(origin + '/exam-photo-diagnosis*');
      await visible('#diagnosis-results');
      const canonical = origin + '/exam-photo-diagnosis?track=art&' + query;
      assert.equal(page.url(), canonical);
      assert.equal(await page.locator('[data-enrollment-view="diagnosis"]').count(), 1);
      await page.locator('#copy-diagnosis').click();
      await page.waitForFunction(expected => window.copied === expected, canonical);
      await fit('diagnosis');
    }
    await page.goto(art + '/?report=' + token.replace(/\.\d{10}\./, '.1000000000.'));
    await page.getByText(/链接无效或已过期/).waitFor();
    await page.getByRole('link', { name: '返回主站' }).first().waitFor();
    console.log(width, 'art signed report, sample, forwarding and expiry passed');

    await page.goto(origin + '/parent?code=' + bindCode);
    await visible('.report-compact [role=tab]');
    assert.equal(await page.locator('[data-parent-sign]').count(), 0);
    assert.equal(new URL(page.url()).search, '');
    await fit('compact');
    const login = await page.getByRole('link', { name: /登录家长账号/ }).getAttribute('href');
    assert.equal(new URL(login, origin).searchParams.get('code'), bindCode);
    await page.goto(origin + '/parent?code=' + bindCode + '&redeem=1');
    await page.locator('#accountLoginForm [name=identifier]').fill('family-test');
    await page.locator('#accountLoginForm [name=password]').fill(password);
    await page.locator('#accountLoginForm button[type=submit]').click();
    await visible('#parentBindTitle');
    assert.equal(await page.locator('dialog[open] input[name=bindCode]').inputValue(), bindCode);
    assert.equal(await page.locator('[data-parent-student] option').count(), 1);
    await page.getByRole('button', { name: '绑定孩子', exact: true }).click();
    await visible('[data-membership-form] select:enabled');
    assert.equal(await page.locator('[data-membership-form] select[name=studentId]').inputValue(), studentId);
    await page.locator('[data-membership-close]').click();
    await visible('[data-parent-weekly-open]');
    assert.equal(await page.locator('[data-parent-student] option').count(), 2);
    assert.ok(await pending());
    await page.locator('[data-parent-student]').selectOption(guardian.studentId);
    await page.waitForFunction(() => document.querySelector('.parent-portal h1 + p')?.textContent.includes('第一位孩子'));
    await page.goto(origin + '/parent?sign=weekly&studentId=' + studentId);
    await visible('[data-parent-sign="weekly"]');
    assert.equal(await page.locator('[data-parent-student]').inputValue(), studentId);
    await fit('weekly signature');
    assert.equal(count(), 0);
    await page.locator('[data-parent-sign="weekly"] input').check();
    await page.locator('[data-parent-sign="weekly"] button').click();
    await visible('[data-parent-receipt="weekly"]');
    assert.equal(count(), 1);
    assert.equal(await pending(), false);
    await page.reload();
    await page.locator('[data-parent-student]').selectOption(studentId);
    await visible('[data-parent-receipt="weekly"]');
    await page.locator('[data-parent-study-back]').click();
    await visible('[data-study-action=daily]');
    await page.locator('[data-study-action=weekly]').click();
    assert.equal(await page.locator('[data-study-action=weekly]').getAttribute('aria-selected'), 'true');
    await fit('daily weekly');
    await page.locator('[data-study-action=classic]').click();
    await visible('[data-parent-receipt="weekly"]');
    await page.goto(origin + '/parent?token=expired&code=' + bindCode + '&redeem=1');
    assert.equal(await page.locator('[data-parent-sign], [data-membership-form], [data-parent-bind]').count(), 0);
    assert.equal(count(), 1);
    await visible('#sharing-help');
    assert.equal(page.url(), origin + '/parent?shared=1');
    assert.match(await page.locator('#sharing-help').innerText(), /原始链接/);
    assert.equal(await page.getByRole('link', { name: '返回家长入口' }).getAttribute('href'), '/parent');
    assert.match(await page.getByRole('link', { name: '联系教务' }).getAttribute('href'), /^tel:/);
    const duplicate = await context.newPage();
    await duplicate.goto(page.url());
    await duplicate.getByText(/这个地址不含查看凭证/).waitFor();
    assert.equal(await duplicate.locator('[data-parent-sign], [data-membership-form], [data-parent-bind]').count(), 0);
    await duplicate.getByRole('link', { name: '返回家长入口' }).click();
    await duplicate.locator('[data-parent-student]').waitFor();
    assert.equal(await duplicate.locator('[data-parent-student] option').count(), 2);
    await duplicate.close();
    console.log(width, 'compact reader, login, binding, redemption picker, child switch, signature persisted, reminder cleared, read-only token passed');

    await context.clearCookies();
    const unbound = await accepted(call('/api/auth/register', '', { role: 'student', username: 'unbound-child', gradeBand: 'junior', password }));
    await page.goto(origin + '/register?role=parent&code=' + unbound.bindCode + '&redeem=1');
    const registration = page.locator('#parentRegisterForm');
    await registration.locator('[name=displayName]').fill('新家长');
    await registration.locator('[name=username]').fill('another-parent');
    await registration.locator('[name=password]').fill(password);
    assert.equal(await registration.locator('[name=familyCode]').inputValue(), unbound.bindCode);
    const studentCount = () => sql.prepare("SELECT COUNT(*) AS n FROM users WHERE role='student'").get().n;
    const before = studentCount();
    await registration.locator('button[type=submit]').click();
    await visible('#parentBindTitle');
    assert.equal(studentCount(), before);
    const dialog = page.locator('dialog[aria-labelledby=parentBindTitle]');
    assert.equal(await dialog.locator('[name=bindCode]').inputValue(), unbound.bindCode);
    await dialog.locator('button[type=submit]').click();
    await visible('[data-membership-form] select:enabled');
    assert.equal(await page.locator('[data-membership-form] select[name=studentId]').inputValue(), unbound.studentId);
    assert.equal(studentCount(), before);
    console.log(width, 'new parent signup, explicit binding and redemption without duplicate child passed');

    await context.clearCookies();
    await context.addCookies([{ name: 'mrxu_session', value: student.split('=')[1], url: origin, httpOnly: true, secure: true }]);
    await page.goto(origin + '/student');
    await page.locator('[data-student-bind-code]').click();
    await page.locator('.family-bind-code').getByText(bindCode).waitFor();
    await page.locator('.family-bind-dialog .account-dismiss').click();
    await page.locator('[data-student-records]').click();
    await visible('[data-student-notices]');
    await visible('[data-workbench-archive] summary');
    await visible('[data-diag-id]');
    await fit('student archive');
    assert.deepEqual(errors, []);
    console.log(width, 'student family code, notices, file archive and diagnosis passed');
  } catch (error) {
    console.error(new URL(page.url()).pathname, (await page.locator('body').innerText()).slice(0, 650), errors);
    throw error;
  } finally {
    await context.close();
    f.handouts.close();
    sql.close();
  }
}

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH,
    args: ['--host-resolver-rules=MAP * ~NOTFOUND'] });
  try { for (const width of [1440, 390]) await run(browser, width); }
  finally { await browser.close(); }
})().catch(error => { console.error(error); process.exitCode = 1; });

