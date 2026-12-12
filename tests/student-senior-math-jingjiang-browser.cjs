// Local Playwright integration test. Set HANDOUT_SCREENSHOTS for optional PNG captures.
// No external requests. The login form, session, workspace and handout routes run through the Worker.
const assert = require('node:assert/strict');
const { readFileSync, mkdirSync } = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

const project = path.resolve(__dirname, '..');
const origin = 'https://mrxu.uk';
const api = '/api/student/senior-math-jingjiang';
const output = process.env.HANDOUT_SCREENSHOTS;
const password = crypto.randomUUID();
const read = file => readFileSync(path.join(project, file));
const errors = [];
const requests = [];
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jW7sAAAAASUVORK5CYII=', 'base64');

function d1(sql, migrations) {
  for (const file of migrations) sql.exec(read(file).toString());
  return {
    prepare(source) {
      const bind = (...args) => ({
        first: async () => sql.prepare(source).get(...args) ?? null,
        all: async () => ({ results: sql.prepare(source).all(...args) }),
        run: () => /(?:^\s*SELECT|\bRETURNING)\b/i.test(source) ? { results: sql.prepare(source).all(...args) }
          : { meta: { changes: Number(sql.prepare(source).run(...args).changes) } }
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const result = statements.map(s => s.run());
        sql.exec('COMMIT');
        return result;
      } catch (error) { sql.exec('ROLLBACK'); throw error; }
    }
  };
}

function loadQuestions(sql) {
  sql.exec(`INSERT INTO senior_math_handout_runs(id,status,published_at) VALUES ('demo','published',datetime('now'));
    INSERT INTO senior_math_handout_documents(run_id,id,title,chapter,ordinal,teacher_source,student_source) VALUES
      ('demo','doc1','第1讲 集合的概念与运算（学生版）.docx','必修第一册',1,'t.docx','s.docx'),
      ('demo','teacher','第1讲 集合的概念与运算（教师版）.docx','必修第一册',2,'t.docx','s.docx'),
      ('demo','doc2','第2讲 空间向量','选择性必修第一册',3,NULL,NULL);
    INSERT INTO senior_math_handout_assets(run_id,id,object_key,mime_type,view,byte_offset,byte_length) VALUES
      ('demo','problem','senior-math-jingjiang/demo/images.bin','image/png','student',0,${png.length}),
      ('demo','explain','senior-math-jingjiang/demo/images.bin','image/png','teacher',${png.length},${png.length});`);
  const text = text => ({ type: 'text', text });
  const image = assetId => ({ type: 'image', assetId, alt: '原图', inline: true });
  const insert = sql.prepare(`INSERT INTO senior_math_handout_questions
    (run_id,id,document_id,ordinal,type,stem_json,options_json,answer_json,explanation_json)
    VALUES ('demo',?,?,?,?,?,?,?,?)`);
  function add(n, type, stem, answer, choices = []) {
    const options = choices.map((value, i) => ({ label: 'ABCD'[i], runs: [text(value)] }));
    const explanation = ['关联公式与核心知识点', '破题思维引导', '零基础分步推导', '易错点与避坑提醒']
      .map((title, i) => ({ title, runs: [text('第' + n + '题解析步骤' + (i + 1)), ...(i === 2 ? [image('explain')] : [])] }));
    // Only the teacher copy contains answers and explanations. Only the student copy carries the original problem.
    if (n !== 6) insert.run('t' + n, 'teacher', n, type, '[]', '[]', JSON.stringify(answer), JSON.stringify(explanation));
    insert.run('q' + n, n === 6 ? 'doc2' : 'doc1', n, type, JSON.stringify(stem), JSON.stringify(options),
      n === 6 ? JSON.stringify(answer) : null, n === 6 ? JSON.stringify(explanation) : '[]');
  }
  add(1, 'single_choice', [text('已知集合 '), { type: 'latex', latex: 'A=\\{x\\in\\mathbb{N}\\mid 0<x<3\\}' },
    text('，则 A 中元素的个数是（　）。'), image('problem')], 'B', ['1', '2', '3', '4']);
  add(2, 'single_choice', [text('下列集合中，元素个数为 0 的是（　）。')], 'A', ['∅', '{0}', '{1}', '{0,1}']);
  add(3, 'fill_blank', [text('集合 {1, 2, 3} 的子集共有多少个？')], '8');
  add(4, 'multiple_choice', [text('下列哪些是 {1, 2} 的子集？')], 'AC', ['∅', '{0}', '{1}', '{3}']);
  add(5, 'solution', [text('证明每个集合都是自身的子集。')], '任取集合中的元素，显然它也在该集合中。');
  add(6, 'fill_blank', [text('零向量的模是多少？')], '0');
}

function asset(request) {
  const file = new URL(request.url).pathname.slice(1) || 'index.html';
  const mime = { '.css': 'text/css', '.js': 'text/javascript', '.mjs': 'text/javascript', '.html': 'text/html; charset=utf-8',
    '.svg': 'image/svg+xml', '.png': 'image/png', '.woff2': 'font/woff2', '.json': 'application/json' }[path.extname(file)];
  if (!mime || file.includes('..')) return new Response(null, { status: 404 });
  return new Response(read(file), { headers: { 'content-type': mime } });
}

// Only unrelated dashboard data is stubbed.
function overview(pathname) {
  const day = { week: 1, dayIndex: 1, date: new Date().toISOString().slice(0, 10) };
  if (/art-100d\/enroll|art-120d\/calendar/.test(pathname)) return { current: day, calendar: [day], today: day.date, subjects: [] };
  if (pathname.endsWith('/art-study-cycle/status')) return { cycle: { ...day, phase: 'round1' } };
  if (pathname.endsWith('/day')) return { subjects: [{ items: [{}], progress: { light: 'pending' } }] };
  if (pathname.endsWith('/review')) return { groups: [], count: 0 };
  return {};
}

async function login(browser, worker, env, name, mobile) {
  const page = await browser.newPage({ serviceWorkers: 'block', hasTouch: mobile, isMobile: mobile,
    viewport: mobile ? { width: 390, height: 844 } : { width: 1440, height: 960 } });
  page.setDefaultTimeout(8000);
  page.on('pageerror', error => errors.push(error.message));
  await page.context().route('**/*', async route => {
    const incoming = route.request();
    const url = new URL(incoming.url());
    if (url.origin !== origin) return route.abort();
    try {
      const request = new Request(url, { method: incoming.method(), headers: await incoming.allHeaders(), body: incoming.postDataBuffer() });
      const p = url.pathname;
      const response = ['/login', '/student'].includes(p) || p.startsWith('/api/auth/') || p.startsWith(api)
        ? await worker.fetch(request, env) : p.startsWith('/api/') ? Response.json(overview(p)) : asset(request);
      const body = Buffer.from(await response.arrayBuffer());
      if (p.startsWith(api)) requests.push({
        url, status: response.status, body: response.headers.get('content-type')?.includes('json') ? body.toString() : '',
        submitted: p === api + '/submit' ? incoming.postDataJSON().id : null
      });
      await route.fulfill({ status: response.status, headers: Object.fromEntries(response.headers), body });
    } catch (error) { errors.push(String(error)); await route.abort(); }
  });
  await page.goto(origin + '/login');
  const form = page.locator('#accountLoginForm');
  await form.locator('[name=identifier]').fill(name);
  await form.locator('[name=password]').fill(password);
  await form.locator('[type=submit]').click();
  await page.waitForURL('**/student**');
  await page.reload();
  await page.locator('.student-today-grid').waitFor();
  assert.ok((await page.context().cookies()).some(c => c.name === 'mrxu_session' && c.httpOnly));
  return page;
}

async function capture(page, name) {
  if (!output) return;
  mkdirSync(output, { recursive: true });
  await page.screenshot({ path: path.join(output, name + '.png'), animations: 'disabled' });
}

async function verifyGrid(page, width, columns) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
  const grid = page.locator('.student-today-grid');
  const geometry = await grid.evaluate(grid => {
    const cards = [...grid.querySelectorAll('.student-today-card')];
    return {
      titles: cards.map(card => card.querySelector('h2').innerText),
      columns: getComputedStyle(grid).gridTemplateColumns.split(' ').length,
      widths: cards.map(card => card.getBoundingClientRect().width),
      rows: cards.map(card => card.getBoundingClientRect().top),
      styles: cards.map(card => {
        const css = selector => getComputedStyle(card.querySelector(selector));
        return [getComputedStyle(card).backgroundColor, getComputedStyle(card).borderTopWidth, getComputedStyle(card).borderRadius,
          getComputedStyle(card).boxShadow, css('.student-today-card-main').padding, css('h2').fontSize, css('h2').fontWeight,
          css('.student-today-card-icon').width, css('.student-today-card-icon').height, css('.student-today-metric').borderRadius,
          css('[data-primary-action]').height, css('[data-primary-action]').borderRadius];
      }),
      overflow: document.documentElement.scrollWidth - innerWidth
    };
  });
  assert.deepEqual(geometry.titles, ['背诵过关', '基础训练', '错题复盘', '高中数学精品']);
  assert.equal(geometry.columns, columns);
  assert.equal(new Set(geometry.rows).size, 4 / columns);
  assert.ok(Math.max(...geometry.widths) - Math.min(...geometry.widths) < 1);
  assert.ok(geometry.overflow <= 1);
  assert.deepEqual(geometry.styles[0].slice(0, 2), ['rgb(255, 255, 255)', '1px']);
  for (const style of geometry.styles) assert.deepEqual(style, geometry.styles[0]);
  console.log(width + 'px', columns + ' columns', geometry.widths);
}

async function verifyReader(page, handouts) {
  const dialog = page.locator('dialog[data-handouts]');
  const question = n => dialog.locator('article[data-question-id=q' + n + ']');
  const countRevealed = async n => {
    assert.equal(await dialog.locator('[data-answer]:visible').count(), n);
    assert.equal(await dialog.locator('[data-explanation]:visible').count(), 4 * n);
  };
  const submit = async (n, result) => {
    await question(n).locator('[data-submit]').click();
    await question(n).locator('[data-result=' + result + ']').waitFor();
    await question(n).getByText('第' + n + '题解析步骤4').waitFor();
  };
  const close = async () => {
    await dialog.locator('[data-handout-close]').click();
    await dialog.waitFor({ state: 'detached' });
  };

  await page.locator('[data-today-step=handouts]').click();
  await question(5).locator('[data-answer]').waitFor();
  await countRevealed(5);
  for (const title of ['关联公式与核心知识点', '破题思维引导', '零基础分步推导', '易错点与避坑提醒']) {
    assert.equal(await dialog.getByText(title, { exact: true }).count(), 5);
  }
  await question(1).locator('[data-stem] .katex').first().waitFor();
  for (const selector of ['[data-stem] img', '[data-explanation] img']) {
    const img = question(1).locator(selector);
    await img.scrollIntoViewIfNeeded();
    await img.evaluate(image => image.decode());
    assert.ok(await img.evaluate(image => image.naturalWidth > 0));
  }
  await capture(page, 'desktop-browse');

  // Check synchronous removal before the practice round-trip completes.
  const marker = requests.length;
  assert.equal(await dialog.locator('[data-handout-start]').evaluate(btn => {
    btn.click();
    return document.querySelectorAll('dialog[data-handouts] :is([data-answer],[data-explanation])').length;
  }), 0);
  await question(1).locator('[data-choice=A]').waitFor();
  await countRevealed(0);
  assert.ok(requests.slice(marker).some(({ url }) => url.searchParams.get('mode') === 'practice'));
  await capture(page, 'desktop-practice');
  await question(1).locator('[data-choice=A]').focus();
  await page.keyboard.press('2');
  await submit(1, 'correct');
  await countRevealed(1);
  await question(2).locator('[data-choice=A]').focus();
  await page.keyboard.press('b');
  await submit(2, 'wrong');
  await countRevealed(2);
  assert.match(await question(2).innerText(), /回答有误.*B/);
  assert.match(await dialog.locator('[data-handout-counter]').innerText(), /2\s*\/\s*5/);
  assert.equal(await question(3).locator('[data-explanation]').count(), 0);
  await capture(page, 'desktop-wrong');

  await question(2).locator('[data-redo]').click();
  await countRevealed(1);
  assert.equal(await question(1).locator('[data-answer]').count(), 1);
  await question(2).locator('[data-choice=D]').click();
  await submit(2, 'wrong');
  assert.equal(handouts.prepare("SELECT wrong_count FROM senior_math_handout_student_progress WHERE question_id='q2'").get().wrong_count, 1);
  await question(3).getByRole('textbox').fill('8');
  await submit(3, 'correct');
  for (const option of ['C', 'A']) await question(4).locator('[data-choice=' + option + ']').click();
  await submit(4, 'correct');
  await countRevealed(4);
  await dialog.locator('[data-handout-end]').click();
  await question(5).locator('[data-answer]').waitFor();
  await countRevealed(5);
  await close();

  await page.locator('[data-today-tool=handouts-wrong]').click();
  await question(2).locator('[data-answer]').waitFor();
  assert.equal(await dialog.locator('article[data-question-id]').count(), 1);
  await close();

  const direct = requests.length;
  await page.locator('[data-today-step=handouts-practice]').click();
  await question(5).locator('[data-submit]').waitFor();
  await countRevealed(0);
  assert.ok(requests.slice(direct).every(({ body }) => !body.includes('解析步骤')));
  await submit(5, 'check');
  await question(5).locator('[data-self=true]').click();
  await question(5).locator('[data-result=correct]').waitFor();
  await countRevealed(1);
  await dialog.locator('[data-handout-end]').click();
  await dialog.locator('[data-handout-start]').waitFor();
  await close();
  assert.equal(handouts.prepare('SELECT count(*) AS n FROM senior_math_handout_progress').get().n, 0);
}

async function verifyMobile(page) {
  await verifyGrid(page, 390, 1);
  const dialog = page.locator('dialog[data-handouts]');
  await page.locator('[data-today-step=handouts]').click();
  const start = dialog.locator('[data-handout-start]');
  await start.waitFor();
  await dialog.locator('[data-stem] .katex').first().waitFor();
  const bounds = await start.boundingBox();
  assert.ok(bounds.x + bounds.width <= 390 && bounds.x > 180 && bounds.y < 160);
  assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth + 1));
  await capture(page, 'mobile-browse');
  await start.click();
  await dialog.locator('[data-choice=B]').first().waitFor();
  await capture(page, 'mobile-practice');
  await dialog.locator('[data-handout-end]').click();
  await start.waitFor();
  await dialog.locator('[data-handout-close]').click();
  await page.locator('[data-today-tool=handouts-catalog]').click();
  await dialog.locator('input[type=search]').fill('空间向量');
  await capture(page, 'mobile-directory');
  await dialog.locator('[data-handout-doc=doc2]').click();
  await dialog.getByText('零向量的模是多少？').waitFor();
  assert.equal(await dialog.locator('[data-answer]').count(), 1);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function main() {
  const { default: worker } = await import('../paper-worker.mjs');
  const { registerAccount } = await import('../unified-account-store.mjs');
  const account = new DatabaseSync(':memory:');
  const handouts = new DatabaseSync(':memory:');
  const env = {
    DB: d1(account, ['schema.sql', 'migrations/20261204_four_role_accounts.sql', 'migrations/20261216_unified_accounts.sql',
      'migrations/20261230_admin_student_settings.sql', 'migrations/20261231_admin_student_access_expiry.sql']),
    RBAC_STRICT_ACCOUNTS: 'true', ASSETS: { fetch: asset },
    SENIOR_MATH_HANDOUT_DB: d1(handouts, ['migrations/20270101_senior_math_handouts.sql',
      'migrations/20270102_senior_math_handout_students.sql']),
    SENIOR_MATH_HANDOUT_ASSETS: { async get(key, { range }) {
      assert.equal(key, 'senior-math-jingjiang/demo/images.bin');
      return { body: new Response(png).body, size: 2 * png.length, range };
    } }
  };
  loadQuestions(handouts);
  for (const gradeBand of ['art', 'senior']) await registerAccount(env.DB, { role: 'student', username: 'test-' + gradeBand, password, gradeBand });
  account.exec("UPDATE users SET membership_status='active'");
  const browser = await chromium.launch({ executablePath: process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const page = await login(browser, worker, env, 'test-art', false);
    await page.locator('[data-today-metric=handouts]:not([data-pending])').waitFor();
    for (const [width, columns] of [[1200, 4], [1199, 2], [768, 2], [767, 1], [390, 1], [1440, 4]]) {
      await verifyGrid(page, width, columns);
      if ([1440, 768, 390].includes(width)) await capture(page, 'home-' + width);
    }
    await verifyReader(page, handouts);
    const phone = await login(browser, worker, env, 'test-senior', true);
    await phone.locator('[data-today-metric=handouts]:not([data-pending])').waitFor();
    const first = JSON.parse(requests.findLast(({ url }) => url.pathname === api + '/documents').body);
    assert.equal(first.documents.length, 2);
    assert.ok(first.documents.every(doc => !doc.completedCount && !doc.wrongCount));
    await verifyMobile(phone);
    for (const { url, body, status, submitted } of requests) {
      assert.equal(status, 200, url.pathname);
      if (url.searchParams.get('mode') === 'practice') assert.doesNotMatch(body, /"answer"|"explanation"|解析步骤/);
      if (submitted) {
        assert.equal(JSON.parse(body).question.id, submitted);
        assert.deepEqual([...new Set(body.match(/第\d+题解析步骤/g))], ['第' + submitted.slice(1) + '题解析步骤']);
      }
    }
    assert.deepEqual(errors, []);
    console.log('PASS login, student grid, teacher/student merge, KaTeX, packed images, per-question reveal, retry, wrong list, direct practice, self-check and mobile catalog');
  } catch (error) {
    console.log(errors, requests.slice(-5).map(({ url, status }) => [url.pathname, status]));
    for (const context of browser.contexts()) {
      const page = context.pages()[0];
      console.log(page.url(), (await page.locator('body').innerText()).slice(0, 1000));
      await capture(page, 'failure-' + page.viewportSize().width);
    }
    throw error;
  } finally { await browser.close(); handouts.close(); account.close(); }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
