import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url));
const origin = 'https://mrxu.uk';
const endpoint = '/api/v1/art-sprint/recitation/offline/';

async function setup() {
  const { default: worker } = await import('../paper-worker.mjs');
  const sql = new DatabaseSync(':memory:');
  sql.exec(read('schema.sql').toString());
  sql.exec(read('migrations/20261204_four_role_accounts.sql').toString());
  const DB = {
    prepare(query) {
      const bind = (...args) => ({
        first: async () => sql.prepare(query).get(...args),
        all: async () => ({ results: sql.prepare(query).all(...args) }),
        run: async () => ({ meta: { changes: Number(sql.prepare(query).run(...args).changes) } })
      });
      return { ...bind(), bind };
    },
    async batch(statements) {
      sql.exec('BEGIN');
      try {
        const results = [];
        for (const statement of statements) results.push(await statement.run());
        sql.exec('COMMIT');
        return results;
      } catch (error) { sql.exec('ROLLBACK'); throw error; }
    }
  };
  const env = { DB, RBAC_STRICT_ACCOUNTS: 'true', ADMIN_ACCESS_CODE: 'fixture-admin', ASSETS: {
    async fetch(request) {
      assert.equal(new URL(request.url).pathname, '/public/sw.js');
      return new Response(read('public/sw.js'), { headers: { 'Content-Type': 'text/javascript; charset=utf-8' } });
    }
  } };
  function call(path, code, body, requestOrigin = origin, expectedAccount) {
    return worker.fetch(new Request(`${origin}${path}`, {
      method: body ? 'POST' : 'GET',
      headers: { ...(code ? { 'X-Paper-Access-Code': code } : {}), ...(body ? { 'Content-Type': 'application/json', Origin: requestOrigin } : {}),
        ...(expectedAccount ? { 'X-Mrxu-Offline-Account': expectedAccount } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    }), env);
  }
  async function account(role, loginName) {
    const response = await call('/api/v1/rbac/accounts', 'fixture-admin', { role, loginName, displayName: loginName,
      ...(role === 'student' ? { userScene: 'senior_burst', subjectKeys: ['en'] } : {}) });
    assert.equal(response.status, 200);
    return response.json();
  }
  return { sql, call, account };
}

test('manifest references install icons and the root service worker aliases the public source', async () => {
  const manifest = JSON.parse(read('public/manifest.json'));
  assert.equal(manifest.name, '考点消灯');
  assert.equal(manifest.display, 'standalone');
  assert.equal(manifest.theme_color, '#0F172A');
  for (const icon of manifest.icons) {
    const png = read(icon.src.slice(1));
    assert.equal(`${png.readUInt32BE(16)}x${png.readUInt32BE(20)}`, icon.sizes);
  }
  for (const page of ['index.html', 'public/enrollment/index.html']) {
    assert.match(read(page).toString(), /rel="manifest" href="\/public\/manifest\.json"/);
    assert.match(read(page).toString(), /rel="apple-touch-icon"/);
  }
  const { sql, call } = await setup();
  try {
    const response = await call('/sw.js');
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('Cache-Control'), 'no-cache');
    assert.equal(response.headers.get('Service-Worker-Allowed'), '/');
    assert.match(await response.text(), /if \(request\.method !== 'GET'.*url\.pathname\.startsWith\('\/api\/'\)/);
  } finally { sql.close(); }
});

test('today’s cloze pack and queued replays use D1 authorization, stage and ownership checks', async () => {
  const { sql, call, account } = await setup();
  try {
    const learner = await account('student', 'offline-learner');
    const other = await account('student', 'offline-other');
    const teacher = await account('teacher', 'offline-teacher');
    const bank = sql.prepare(`INSERT INTO art_recitation_bank (item_id, subject_key, category, title, content_text, manual_node_id, content_hash)
      VALUES (?, ?, ?, ?, ?, ?, ?)`);
    bank.run('english-written', 'en', '短语', '练习写作', '掌握说明理由的衔接短语，精炼地展开段落。', 'senior_en_c01_i1', 'written');
    bank.run('english-audio', 'en', '听力', '材料', '这一条不得打包。', 'senior_en_c01_i1', 'audio');
    bank.run('english-junior', 'en', '短语', '初中短语', '依据语境判断时态。', 'junior_en_c01_i1', 'junior');
    bank.run('math-other', 'math', '定理', '其他学科', '两个三角形全等，能够推出对应边相等。', 'senior_math_c01_i1', 'math');
    assert.equal((await call(endpoint + 'pack')).status, 401);
    assert.equal((await call(endpoint + 'pack', teacher.accessCode)).status, 403);
    assert.equal((await call(endpoint + 'pack', learner.accessCode, undefined, origin, other.account.accountId)).status, 403);
    const response = await call(endpoint + 'pack', learner.accessCode, undefined, origin, learner.account.accountId);
    const pack = await response.json();
    assert.equal(response.status, 200, JSON.stringify(pack));
    assert.equal(response.headers.get('Cache-Control'), 'no-store');
    assert.match(pack.date, /^\d{4}-\d{2}-\d{2}$/);
    assert.deepEqual(pack.items.map(item => item.title), ['练习写作']);
    const [item] = pack.items;
    assert.equal(item.status, 'pending');
    assert.ok(item.answers.length);
    assert.deepEqual((await (await call(endpoint + 'pack', learner.accessCode)).json()).items, pack.items);
    const attempt = { logId: item.logId, answers: item.answers.map(field => field.answer) };
    assert.equal((await call(endpoint + 'sync', other.accessCode, attempt)).status, 404);
    assert.equal((await call(endpoint + 'sync', learner.accessCode, attempt, 'https://unrelated.example')).status, 403);
    assert.equal((await call(endpoint + 'sync', learner.accessCode, { ...attempt, answers: ['错误'] })).status, 422);
    const withPunctuation = { ...attempt, answers: attempt.answers.map(value => value.replace(/。(?!$)/gu, '').replace(/[，,]/gu, '').replace(/^(.{2})/u, '$1，')) };
    const online = await call(endpoint + 'grade', learner.accessCode, withPunctuation);
    const completed = await online.json();
    assert.equal(online.status, 200, JSON.stringify(completed));
    assert.equal(completed.passed, true);
    assert.match(completed.feedback, /关键步骤与核心内容正确/);
    const record = sql.prepare('SELECT verify_status, verified_at FROM art_recitation_logs WHERE log_id=?').get(item.logId);
    assert.ok(record.verified_at);
    assert.equal(record.verify_status, 'passed');
    assert.equal((await call(endpoint + 'sync', learner.accessCode, attempt)).status, 200);
    assert.deepEqual(sql.prepare('SELECT verify_status, verified_at FROM art_recitation_logs WHERE log_id=?').get(item.logId), record);
  } finally { sql.close(); }
});

test('Chromium reopens the installed shell offline, queues an answer, and resyncs on reconnect', async t => {
  const require = createRequire(import.meta.url);
  const bundled = join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'node', 'node_modules', 'playwright');
  let chromium;
  try { ({ chromium } = require(existsSync(bundled) ? bundled : 'playwright')); }
  catch { t.skip('Playwright is unavailable'); return; }
  const executablePath = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, chromium.executablePath(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(path => path && existsSync(path));
  if (!executablePath) { t.skip('Chromium is unavailable'); return; }

  const date = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const run = { synced: [] };
  const pack = { ok: true, date, items: [
    { logId: 'log1', title: '三角形', prompt: '三角形至少有____条边。', subjectKey: 'math', status: 'pending', answers: [{ answer: '三' }] },
    { logId: 'log2', title: '四边形', prompt: '四边形至少有____条边。', subjectKey: 'math', status: 'pending', answers: [{ answer: '四' }] }
  ] };
  const signedInPage = cookie => `<!doctype html><meta charset="utf-8"><title>学生学习台</title>
    <script src="/public/shared/pwa.js" defer></script><script src="/public/shared/offline-recitation.js" defer></script>
    <script>addEventListener('DOMContentLoaded', () => {
      const account = { role: 'student', accountId: 'acct-one', studentId: 'stu-one' };
      if (${cookie}) {
        window.MingshiOfflineRecitation.remember({ ...account, sessionAccount: true, membershipStatus: 'active' });
      } else {
        sessionStorage.setItem('mxu_session_account', JSON.stringify(account));
        sessionStorage.setItem('mxu_session_access_code', 'test-session');
      }
      window.MingshiOfflineRecitation.mount(document.querySelector('main'));
    })</script><main></main>`;
  const types = { '.css': 'text/css', '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript', '.json': 'application/json' };
  const offlineAssets = ['/public/offline-recitation.html', '/public/shared/offline-recitation.js', '/public/styles/pwa.css', '/frontend/styles/site-design.css',
    '/public/shared/grade-answer-smart.mjs', '/public/shared/smart-grade-science.mjs', '/frontend/services/junior-math-answer.js'];
  const fixtureAssets = new Set([...offlineAssets, '/public/shared/pwa.js']);
  const server = createServer(async (req, res) => {
    const url = new URL(req.url, 'http://localhost');
    const path = url.pathname;
    if (path.startsWith(endpoint)) {
      if (req.headers['x-mrxu-offline-account'] !== 'acct-one') return res.writeHead(403).end();
      if (req.headers['x-paper-access-code'] !== 'test-session' && req.headers.cookie !== 'offline_fixture=test-session') {
        return res.writeHead(401).end();
      }
      if (path.endsWith('sync')) {
        const chunks = [];
        for await (const chunk of req) chunks.push(chunk);
        run.synced.push(JSON.parse(Buffer.concat(chunks)));
      }
      res.writeHead(200, { 'content-type': 'application/json', 'cache-control': 'no-store' });
      return res.end(JSON.stringify(path.endsWith('pack') ? pack : { ok: true }));
    }
    if (path === '/student') {
      const cookie = url.searchParams.get('method') !== 'header';
      return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8',
        ...(cookie ? { 'Set-Cookie': 'offline_fixture=test-session; Path=/; HttpOnly; SameSite=Lax' } : {}) }).end(signedInPage(cookie));
    }
    if (path === '/sw.js') return res.writeHead(200, { 'content-type': 'text/javascript' }).end(read('public/sw.js'));
    if (fixtureAssets.has(path)) {
      const content = read(path.slice(1));
      const html = path === '/public/offline-recitation.html';
      return res.writeHead(200, { 'content-type': `${types[path.slice(path.lastIndexOf('.'))]}; charset=utf-8`,
        ...(html ? { 'cache-control': 'no-store, no-cache, must-revalidate' } : {}) })
        .end(html && run.onlineShellMarker ? content.toString().replace('</body>', '<p>在线外壳已更新</p></body>') : content);
    }
    res.writeHead(404).end();
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const browser = await chromium.launch({ executablePath, headless: true });
  try {
    for (const method of ['header', 'cookie', 'installed-cookie']) await t.test(method, async () => {
      const context = await browser.newContext();
      run.synced.length = 0;
      async function newStudentPage() {
        const page = await context.newPage();
        if (method === 'installed-cookie') await page.addInitScript(() => {
          Object.defineProperty(navigator, 'standalone', { value: true });
        });
        return page;
      }
      try {
        let page = await newStudentPage();
        const url = `http://127.0.0.1:${server.address().port}/student?method=${method}`;
        await page.goto(url);
        await page.getByText('数学 · 三角形', { exact: true }).waitFor();
        await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
        if (method === 'header') {
          run.onlineShellMarker = true;
          await page.goto(new URL('/public/offline-recitation.html', url).href);
          await page.getByText('在线外壳已更新').waitFor();
          run.onlineShellMarker = false;
          await page.goto(url);
          await page.getByText('数学 · 三角形', { exact: true }).waitFor();
        }
        await context.setOffline(true);
        if (method === 'installed-cookie') {
          await page.close();
          page = await newStudentPage();
          await page.goto(url);
          assert.equal(await page.evaluate(() => sessionStorage.getItem('mrxu-offline-cookie-profile')), null);
        } else await page.reload();
        await page.getByRole('heading', { name: '离线挖空背诵' }).waitFor();
        await page.getByText('数学 · 三角形', { exact: true }).click();
        await page.getByRole('radio', { name: '三', exact: true }).check();
        await page.getByRole('button', { name: '核验挖空答案' }).click();
        await page.getByText('数学 · 三角形 · 已过关').waitFor();
        assert.deepEqual(run.synced, []);
        const otherTab = await context.newPage();
        await otherTab.goto(url);
        await otherTab.getByText('暂无今日离线包。', { exact: false }).waitFor();
        assert.equal(await otherTab.getByText('数学 · 三角形', { exact: false }).count(), 0);
        await otherTab.close();
        const cachedPaths = await page.evaluate(async () => (await Promise.all((await caches.keys()).map(async key =>
          (await (await caches.open(key)).keys()).map(request => new URL(request.url).pathname)))).flat());
        assert.deepEqual(new Set(cachedPaths), new Set(offlineAssets));
        const replay = page.waitForResponse(response => response.url().endsWith(endpoint + 'sync') && response.ok());
        await context.setOffline(false);
        await replay;
        assert.deepEqual(run.synced, [{ logId: 'log1', answers: ['三'] }]);
        if (method === 'installed-cookie') {
          await page.evaluate(() => window.MingshiOfflineRecitation.forget());
          await page.close();
          await context.setOffline(true);
          page = await newStudentPage();
          await page.goto(url);
          await page.getByText('暂无今日离线包。', { exact: false }).waitFor();
        }
      } finally { await context.close(); }
    });
  } finally { await browser.close(); }
});
