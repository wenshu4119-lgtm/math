import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { deflateSync } from 'node:zlib';

const uiRoot = resolve(fileURLToPath(new URL('..', import.meta.url)));
const pwPath = 'C:/Users/Administrator/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright/index.mjs';
const chromePath = 'C:/Program Files/Google/Chrome/Application/chrome.exe';

const { chromium } = await import(pathToFileURL(pwPath).href);
const { startLiveServer } = await import(pathToFileURL(join(uiRoot, 'scripts', 'dev-live.mjs')).href);

const TEST_PASSWORD = 'IsolatedTestPass!2026';
const outPdfDir = join(uiRoot, 'output', 'pdfs');
const outResultsDir = join(uiRoot, 'test-results');
mkdirSync(outPdfDir, { recursive: true });
mkdirSync(outResultsDir, { recursive: true });

const server = await startLiveServer({
  port: 0,
  memory: true,
  fixedTestPassword: TEST_PASSWORD,
  writeAccountsFile: false
});

const browser = await chromium.launch({
  executablePath: chromePath,
  headless: true,
  args: ['--no-sandbox', '--disable-dev-shm-usage']
});

const summary = {
  origin: server.origin,
  startedAt: new Date().toISOString(),
  desktopViewport: '1440x1000',
  mobileViewport: '390x844',
  checks: [],
  pdfs: [],
  downloads: [],
  consoleErrors: [],
  pageErrors: []
};

function recordCheck(name, detail) {
  summary.checks.push({ name, ok: true, detail });
}

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i += 1) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

function makeTestPngBuffer(width = 64, height = 64) {
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  const rowSize = 1 + width * 4;
  const raw = Buffer.alloc(rowSize * height);
  for (let y = 0; y < height; y += 1) {
    const rowStart = y * rowSize;
    raw[rowStart] = 0;
    for (let x = 0; x < width; x += 1) {
      const px = rowStart + 1 + x * 4;
      raw[px] = (x * 4) & 0xff;
      raw[px + 1] = (y * 4) & 0xff;
      raw[px + 2] = 200;
      raw[px + 3] = 255;
    }
  }
  const compressed = deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', compressed),
    pngChunk('IEND', Buffer.alloc(0))
  ]);
}

async function loginViaUi(page, username, password) {
  await page.waitForSelector('#login-username', { timeout: 10000 });
  await page.fill('#login-username', username);
  await page.fill('#login-password', password);
  await Promise.all([
    page.waitForSelector('#session-role-badge:not(.hidden)', { timeout: 10000 }),
    page.click('#btn-login-submit')
  ]);
}

async function logoutViaUi(page) {
  await page.click('#btn-logout');
  await page.waitForSelector('#login-username', { timeout: 10000 });
}

async function assertNoHorizontalOverflow(page, label) {
  const dims = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    innerWidth: window.innerWidth
  }));
  assert(dims.scrollWidth <= dims.innerWidth + 1, `${label} overflow: scrollWidth=${dims.scrollWidth} > innerWidth=${dims.innerWidth}`);
  recordCheck(`responsive_${label}`, dims);
}

async function exportProtectedPdf(context, relativeUrl, filename, expectation) {
  const pdfPage = await context.newPage();
  const pageErrors = [];
  pdfPage.on('pageerror', (e) => pageErrors.push(e.message));
  await pdfPage.goto(`${server.origin}${relativeUrl}`, { waitUntil: 'networkidle' });

  // Wait until print.js finishes loading (status is no longer "正在" / empty)
  await pdfPage.waitForFunction(() => {
    const btn = document.getElementById('print') || document.querySelector('button');
    const st = document.getElementById('status');
    const txt = (st ? st.textContent : document.body.innerText) || '';
    return txt && !txt.includes('正在加载') && btn !== null;
  }, null, { timeout: 10000 });

  if (expectation === 'ready') {
    const confirmBox = pdfPage.locator('input[type="checkbox"]').first();
    if ((await confirmBox.count()) > 0) {
      await confirmBox.check();
    }
    await pdfPage.waitForFunction(() => {
      const btn = document.getElementById('print') || document.querySelector('button');
      return btn && btn.disabled === false;
    }, null, { timeout: 5000 });
  }

  const stateInfo = await pdfPage.evaluate(() => {
    const btn = document.getElementById('print') || document.querySelector('button');
    const st = document.getElementById('status');
    const ck = document.getElementById('checklist');
    return {
      printDisabled: btn ? btn.disabled : null,
      statusText: st ? st.textContent.trim() : '',
      checklistText: ck ? ck.textContent.trim() : '',
      bodyText: document.body.innerText.slice(0, 600)
    };
  });

  if (expectation === 'ready') {
    assert.equal(stateInfo.printDisabled, false, `${filename}: expected #print enabled, status=${stateInfo.statusText}`);
  } else if (expectation === 'blocked_empty') {
    assert.equal(stateInfo.printDisabled, true, `${filename}: expected #print disabled on empty data`);
  } else if (expectation === 'blocked_unauth') {
    assert.equal(stateInfo.printDisabled, true, `${filename}: expected #print disabled on unauthorized/404`);
  }

  const pdfPath = join(outPdfDir, filename);
  await pdfPage.emulateMedia({ media: 'print' });
  await pdfPage.pdf({
    path: pdfPath,
    format: 'A4',
    printBackground: true
  });
  await pdfPage.close();
  assert.equal(pageErrors.length, 0, `${filename} pageErrors: ${pageErrors.join('; ')}`);
  summary.pdfs.push({
    filename,
    relativeUrl,
    expectation,
    ...stateInfo,
    path: pdfPath
  });
}

try {
  // 1) Static blocking + unauthenticated login portal + mobile overflow + non-401 error test
  const desktopCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const dPage = await desktopCtx.newPage();
  summary.httpErrorResponses = [];
  dPage.on('response', async (res) => {
    if (res.status() >= 400) {
      let bodyText = '';
      try { bodyText = await res.text(); } catch { bodyText = ''; }
      summary.httpErrorResponses.push({
        afterCheck: summary.checks.length,
        url: res.url(),
        status: res.status(),
        bodyText
      });
    }
  });
  dPage.on('console', (m) => {
    if (m.type() === 'error') {
      const txt = m.text();
      if (!txt.startsWith('Failed to load resource:')) {
        summary.consoleErrors.push(txt);
      }
    }
  });
  dPage.on('pageerror', (e) => summary.pageErrors.push(e.message));

  // Verify blocked static paths return 404
  for (const blockedPath of ['/question-bank/draft-question-bank.json', '/scripts/dev-live.mjs', '/codex-dropin/teacher-coaching-workspace.js']) {
    const res = await desktopCtx.request.get(`${server.origin}${blockedPath}`);
    assert.equal(res.status(), 404, `Expected 404 for ${blockedPath}`);
  }
  recordCheck('static_isolation_404', { blockedPaths: 3 });

  // Inject legacy preview localStorage key before visiting index.html; app boot must remove it
  await dPage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await dPage.evaluate(() => localStorage.setItem('edu_platform_ui_preview_v1', '{"stale":1}'));
  await dPage.reload({ waitUntil: 'networkidle' });

  const portalCheck = await dPage.evaluate(() => ({
    lsLength: localStorage.length,
    roleSwitcher: document.getElementById('role-switcher'),
    uiStateSelect: document.getElementById('select-ui-state'),
    resetDemoBtn: document.getElementById('btn-reset-demo'),
    hasLoginBtn: Boolean(document.getElementById('btn-login-submit')),
    bodyHasPass: document.body.innerText.includes('IsolatedTestPass')
  }));
  assert.equal(portalCheck.lsLength, 0, 'localStorage must remain cleared and empty');
  assert.equal(portalCheck.roleSwitcher, null, '#role-switcher must be removed');
  assert.equal(portalCheck.uiStateSelect, null, '#select-ui-state must be removed');
  assert.equal(portalCheck.resetDemoBtn, null, '#btn-reset-demo must be removed');
  assert.equal(portalCheck.hasLoginBtn, true);
  assert.equal(portalCheck.bodyHasPass, false);
  await assertNoHorizontalOverflow(dPage, 'desktop_login');

  // Verify Sources & Credits page on desktop: content, public URLs, markdown docs HTTP 200, zero sensitive leakage, A4 print PDF
  await dPage.click('[data-testid="login-open-credits"]');
  await dPage.waitForSelector('[data-testid="btn-print-credits"]', { timeout: 10000 });
  const creditsCheck = await dPage.evaluate(() => {
    const stage = document.getElementById('stage-container');
    const txt = stage ? stage.innerText : '';
    const hrefs = Array.from(stage ? stage.querySelectorAll('a[href]') : []).map((a) => a.getAttribute('href'));
    return { txt, hrefs };
  });
  for (const needle of [
    'Antigravity',
    'Codex',
    '4fc025a044e5e39d742166df9510d488413f7043',
    '60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db',
    'Apache License 2.0',
    'Data Intelligence Lab, The University of Hong Kong',
    'Chart.js',
    '@kurkle/color',
    'Tesseract.js',
    'PyMuPDF',
    '待核实 / 待确认',
    '已核实'
  ]) {
    assert(creditsCheck.txt.includes(needle), `Credits view missing required text: ${needle}`);
  }
  for (const forbidden of ['IsolatedTestPass', '127.0.0.1', 'SESSION_SECRET', 'accounts.txt']) {
    assert(!creditsCheck.txt.includes(forbidden), `Credits view leaked sensitive token: ${forbidden}`);
  }
  for (const expectedHref of [
    'https://github.com/WYJ0904/thewyj.uk',
    'https://github.com/HKUDS/DeepTutor',
    'https://github.com/wenshu4119-lgtm/math',
    'SOURCES-AND-CREDITS.md',
    'THIRD-PARTY-LICENSES.md'
  ]) {
    assert(creditsCheck.hrefs.includes(expectedHref), `Credits view missing link: ${expectedHref}`);
  }
  const mdSourcesRes = await desktopCtx.request.get(`${server.origin}/SOURCES-AND-CREDITS.md`);
  assert.equal(mdSourcesRes.status(), 200, 'Expected HTTP 200 for SOURCES-AND-CREDITS.md');
  const mdSourcesText = await mdSourcesRes.text();
  assert(mdSourcesText.includes('Apache License 2.0') && !mdSourcesText.includes('IsolatedTestPass') && !mdSourcesText.includes('127.0.0.1'));
  const mdLicRes = await desktopCtx.request.get(`${server.origin}/THIRD-PARTY-LICENSES.md`);
  assert.equal(mdLicRes.status(), 200, 'Expected HTTP 200 for THIRD-PARTY-LICENSES.md');
  const mdLicText = await mdLicRes.text();
  assert(mdLicText.includes('Copyright 2025 Data Intelligence Lab, The University of Hong Kong') && mdLicText.includes('Chart.js v4.4.1'));

  await assertNoHorizontalOverflow(dPage, 'desktop_credits');
  const creditsPdfPath = join(outPdfDir, 'sources-and-credits.pdf');
  await dPage.emulateMedia({ media: 'print' });
  await dPage.pdf({ path: creditsPdfPath, format: 'A4', printBackground: true });
  await dPage.emulateMedia({ media: 'screen' });
  summary.pdfs.push({
    filename: 'sources-and-credits.pdf',
    relativeUrl: '/index.html#credits',
    expectation: 'ready_credits',
    printDisabled: false,
    statusText: 'A4 print layout',
    checklistText: '',
    bodyText: creditsCheck.txt.slice(0, 600),
    path: creditsPdfPath
  });
  await dPage.click('[data-testid="btn-close-credits"]');
  await dPage.waitForSelector('#login-username', { timeout: 10000 });
  recordCheck('sources_and_credits_portal_links_and_pdf', { linksCount: creditsCheck.hrefs.length });

  // Verify non-401 backend unavailable banner without falling back to mock data
  const errCtx = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const errPage = await errCtx.newPage();
  await errPage.route('**/api/v1/auth/session', (route) => route.fulfill({
    status: 503,
    contentType: 'application/json',
    body: JSON.stringify({ error: { code: 'SERVICE_UNAVAILABLE', message: 'Backend down test', requestId: 'test' } })
  }));
  await errPage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  const unavailBanner = await errPage.locator('.notice-banner.bad').textContent();
  assert(unavailBanner && unavailBanner.includes('后端会话接口暂不可用'), 'Expected explicit API unavailable banner');
  await errCtx.close();
  recordCheck('backend_unavailable_explicit_error', { unavailBanner });

  // 2) Teacher reviews content queue ONLY in isolated memory DB, checks unavailable panels
  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  const teacherOvText = await dPage.locator('#stage-container').textContent();
  assert(teacherOvText.includes('classWeakDistribution') && teacherOvText.includes('接口未接通'), 'Expected explicit unavailable panel for classWeakDistribution');
  assert(teacherOvText.includes('offlineSlot'), 'Expected explicit unavailable panel for offlineSlot');
  recordCheck('teacher_unavailable_panels', true);

  await dPage.click('[data-route="t_reviews"]');
  await dPage.waitForSelector('h1', { timeout: 10000 });
  let reviewedCount = 0;
  while (true) {
    const btn = dPage.locator('button:has-text("人工审核并确认发布"):not([disabled])').first();
    if ((await btn.count()) === 0) break;
    await btn.click();
    reviewedCount += 1;
    await dPage.waitForTimeout(200);
  }
  recordCheck('teacher_isolated_content_review', { clicked: reviewedCount });

  // Teacher uploads PNG image + formula manual review + exports protected upload A4 PDF
  await dPage.waitForSelector('#upload-image-file', { timeout: 10000 });
  await dPage.locator('#upload-image-file').setInputFiles({
    name: 'math-formula-proof.png',
    mimeType: 'image/png',
    buffer: makeTestPngBuffer(64, 64)
  });
  await dPage.click('#btn-upload-image');
  await dPage.waitForSelector('.paper-preview-img', { timeout: 10000 });
  await dPage.waitForFunction(() => {
    const img = document.querySelector('.paper-preview-img');
    return Boolean(img && img.complete && img.naturalWidth === 64);
  }, null, { timeout: 10000 });
  const uploadReviewText = '手写卷面核对：解方程 1/2 x + 3/4 = 2，两边同乘 4 得 2x + 3 = 8，解得 x = 5/2；二次根式 √16 = 4。';
  await dPage.locator('#stage-container textarea.textarea').first().fill(uploadReviewText);
  await dPage.click('button:has-text("保存并确认人工核对文本")');
  await dPage.waitForSelector('.badge-real:has-text("confirmed")', { timeout: 10000 });
  const uploadPdfHref = await dPage.locator('a[href*="kind=upload&"]').first().getAttribute('href');
  assert(uploadPdfHref, 'Expected upload export link after upload confirmation');
  await exportProtectedPdf(desktopCtx, uploadPdfHref, 'teacher-upload-image.pdf', 'ready');
  const uploadPdfEntry = summary.pdfs[summary.pdfs.length - 1];
  assert(uploadPdfEntry.checklistText.includes('图片 1 张'), `Expected checklist image count 1, got: ${uploadPdfEntry.checklistText}`);
  recordCheck('teacher_upload_image_and_formula_review', { uploadPdfHref });

  await logoutViaUi(dPage);

  // 3) Student full closed loop: scoped diagnostic (real 0% & no zero-padding) -> pack tabs & flashcards -> create homework prep
  await loginViaUi(dPage, 'student', TEST_PASSWORD);
  await dPage.click('[data-route="screening"]');
  await dPage.waitForSelector('[data-testid="scope-topic-math-equation"]', { timeout: 10000 });
  await dPage.check('[data-testid="scope-topic-math-equation"]');
  await dPage.click('#btn-start-diagnostic');
  await dPage.waitForSelector('#btn-submit-attempt', { timeout: 10000 });

  // Pick wrong answer deliberately using isolated test DB ground truth so score = 0/1 (0%)
  const diagAttemptInfo = await dPage.evaluate(async () => {
    const list = await window.EduPlatform.LiveService.listAttempts(window.EduPlatform.LiveService.getAuthState().user.id);
    const openAtt = await window.EduPlatform.LiveService.getAttempt(list[0].id);
    return { id: openAtt.id, questions: openAtt.questions };
  });
  const q0Row = server.db.sqlite.prepare('SELECT correct_option FROM questions WHERE id = ?').get(diagAttemptInfo.questions[0].id);
  const wrongOpt = (Number(q0Row.correct_option) + 1) % 4;
  await dPage.click(`[data-testid="attempt-q0-opt${wrongOpt}"]`);
  await dPage.click('#btn-submit-attempt');
  await dPage.waitForSelector('#btn-create-pack-from-diag', { timeout: 10000 });
  recordCheck('student_scoped_diagnostic_zero_score', { wrongOpt, topic: diagAttemptInfo.questions[0].knowledgeId });

  // Verify growth shows real 0/1 (0%) and does NOT zero-pad untested math-fraction/english topics
  await dPage.click('[data-route="s_home"]');
  await dPage.waitForSelector('h1', { timeout: 10000 });
  const sHomeText = await dPage.locator('#stage-container').textContent();
  assert(sHomeText.includes('0 / 1') && sHomeText.includes('0%'), 'Real 0% diagnostic sample must appear');
  assert(!sHomeText.includes('一般现在时'), 'Untested knowledge must NOT be zero-padded');

  // Verify retest screen before practice/retest refuses fake improvement %
  await dPage.click('[data-route="retest"]');
  await dPage.waitForSelector('h1', { timeout: 10000 });
  const retestBeforeText = await dPage.locator('#stage-container').textContent();
  assert(retestBeforeText.includes('暂无同范围可比复测记录，不展示虚构进步百分比'), 'Expected explicit no-fake-progress notice before retest');
  recordCheck('no_comparable_retest_no_fake_progress', true);

  // Create pack from diagnostic
  await dPage.click('[data-route="screening"]');
  await dPage.waitForSelector('#btn-create-pack-from-diag', { timeout: 10000 });
  await dPage.click('#btn-create-pack-from-diag');
  await dPage.waitForSelector('[data-testid="pack-tab-flashcards"]', { timeout: 10000 });

  // Test Flashcards keyboard interaction & confirm no localStorage or mastery mutation
  await dPage.click('[data-testid="pack-tab-flashcards"]');
  await dPage.waitForSelector('[data-testid="flashcard-stage"]', { timeout: 10000 });
  await dPage.locator('[data-testid="flashcard-stage"]').focus();
  await dPage.keyboard.press('Space');
  const flashText = await dPage.locator('[data-testid="flashcard-stage"]').textContent();
  assert(flashText.includes('记忆卡背面：'), 'Flashcard space flip must reveal memory card');
  assert.equal(await dPage.evaluate(() => localStorage.length), 0);
  recordCheck('student_pack_flashcards_keyboard_no_storage', true);

  // Capture pack ID for PDF export later
  const studentPackExportHref = await dPage.locator('a[data-export-kind="pack"]').getAttribute('href');
  await logoutViaUi(dPage);

  // 4) Teacher Pack review + 409 VERSION_CONFLICT draft preservation + Homework + Scored Paper + Ability Observation
  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  await dPage.click('[data-route="t_dispatch"]');
  await dPage.waitForSelector('#pack-teacher-note', { timeout: 10000 });
  const unsavedNoteDraft = '线下面批重点：注意移项变号（409冲突后必须保留此草稿）';
  await dPage.fill('#pack-teacher-note', unsavedNoteDraft);

  // Simulate concurrent modification bumping pack revision in backend before teacher saves
  await dPage.evaluate(async () => {
    const students = await window.EduPlatform.LiveService.getStudents();
    const packs = await window.EduPlatform.LiveService.listPacks(students[0].id);
    const p = await window.EduPlatform.LiveService.getPack(packs[0].id);
    await window.EduPlatform.LiveService.patchPack(p.id, {
      revision: p.revision,
      knowledgeIds: p.knowledgeIds,
      teacherNote: '并发写入占用旧revision',
      approve: false
    });
  });

  await dPage.click('[data-testid="btn-pack-approve"]');
  await dPage.waitForSelector('.notice-banner.bad', { timeout: 10000 });
  const conflictNotice = await dPage.locator('.notice-banner.bad').textContent();
  assert(conflictNotice.includes('冲突') || conflictNotice.includes('409'), `Expected 409 conflict banner, got: ${conflictNotice}`);
  assert.equal(await dPage.inputValue('#pack-teacher-note'), unsavedNoteDraft, '409 must preserve unsaved teacherNote draft!');
  await dPage.click('[data-testid="btn-pack-reload-latest"]');
  assert.equal(await dPage.inputValue('#pack-teacher-note'), unsavedNoteDraft, 'Reload revision check must still preserve typed draft');
  await dPage.click('[data-testid="btn-pack-approve"]');
  await dPage.waitForSelector('.badge-real:has-text("approved")', { timeout: 10000 });
  recordCheck('teacher_pack_409_draft_preserved_and_approved', true);

  // Jump from approved pack into homework creation
  await dPage.click('[data-testid="btn-pack-to-homework"]');
  await dPage.waitForSelector('#hw-create-title', { timeout: 10000 });
  await dPage.fill('#hw-create-title', 'E2E数学巩固独立作业');
  const hwItemCheckboxes = await dPage.locator('input[type="checkbox"]').all();
  assert(hwItemCheckboxes.length >= 1, 'Expected homework catalog items');
  await hwItemCheckboxes[0].check();
  await dPage.click('#btn-hw-create');
  await dPage.waitForSelector('#btn-hw-publish', { timeout: 10000 });
  await dPage.click('#btn-hw-publish');
  await dPage.waitForFunction(() => document.body.innerText.includes('等待学生提交作答'), null, { timeout: 10000 });
  recordCheck('teacher_homework_create_and_publish', true);

  // Switch to Papers tab -> create scored_paper & ability_observation (0-3)
  await dPage.click('[data-testid="tab-teacher-papers"]');
  await dPage.waitForSelector('#paper-create-title', { timeout: 10000 });
  await dPage.fill('#paper-create-title', '期中线下纸卷评分A');
  await dPage.selectOption('#paper-create-kind', 'scored_paper');
  await dPage.click('#btn-paper-create');
  await dPage.waitForSelector('#btn-paper-add-item', { timeout: 10000 });
  await dPage.click('#btn-paper-add-item');
  await dPage.fill('[data-testid="paper-item-prompt-0"]', '线下解答：解方程 2x + 3 = 7');
  await dPage.fill('[data-testid="paper-item-earned-0"]', '2.5');
  await dPage.fill('[data-testid="paper-item-note-0"]', '移项正确，计算粗心扣一半分');
  await dPage.click('#btn-paper-confirm');
  await dPage.waitForFunction(() => document.body.innerText.includes('已确认归档（不可修改）'), null, { timeout: 10000 });
  const paperReportHref = await dPage.locator('a[data-export-kind="paper-report"]').getAttribute('href');
  const confirmedPaperId = new URL(paperReportHref, server.origin).searchParams.get('id');

  // Create ability_observation (0-3 bands)
  await dPage.fill('#paper-create-title', '课堂口述观察0-3');
  await dPage.selectOption('#paper-create-kind', 'ability_observation');
  await dPage.click('#btn-paper-create');
  await dPage.waitForSelector('h2:has-text("课堂口述观察0-3")', { timeout: 10000 });
  await dPage.waitForSelector('#btn-paper-add-item', { timeout: 10000 });
  await dPage.click('#btn-paper-add-item');
  await dPage.fill('[data-testid="paper-item-prompt-0"]', '独立口述等式性质依据');
  await dPage.selectOption('[data-testid="paper-item-obs-0"]', '2');
  await dPage.click('#btn-paper-add-item');
  await dPage.fill('[data-testid="paper-item-prompt-1"]', '迁移变式题自主验算');
  await dPage.selectOption('[data-testid="paper-item-obs-1"]', '0');
  await dPage.click('#btn-paper-confirm');
  await dPage.waitForFunction(() => document.body.innerText.includes('0级: 1项') && document.body.innerText.includes('2级: 1项'), null, { timeout: 10000 });
  recordCheck('teacher_papers_scored_and_observation_confirmed', true);
  await logoutViaUi(dPage);

  // 5) Student: Pack Practice with network error draft preservation -> Submit Retest -> Submit Homework with workText
  await loginViaUi(dPage, 'student', TEST_PASSWORD);
  await dPage.click('[data-route="pack"]');
  await dPage.waitForSelector('#btn-start-pack-practice', { timeout: 10000 });
  await dPage.click('#btn-start-pack-practice');
  await dPage.waitForSelector('#btn-submit-attempt', { timeout: 10000 });
  await dPage.click('[data-testid="attempt-q0-opt0"]');

  // Abort submit once -> answer radio must stay checked!
  let abortedOnce = false;
  await dPage.route('**/api/v1/attempts/*/submit', (route) => {
    if (!abortedOnce) {
      abortedOnce = true;
      return route.abort('failed');
    }
    return route.continue();
  });
  await dPage.click('#btn-submit-attempt');
  await dPage.waitForSelector('.notice-banner.bad', { timeout: 10000 });
  assert.equal(await dPage.isChecked('[data-testid="attempt-q0-opt0"]'), true, 'Practice answer radio must stay selected after network failure');
  await dPage.unroute('**/api/v1/attempts/*/submit');
  await dPage.click('#btn-submit-attempt');
  await dPage.waitForFunction(() => document.body.innerText.includes('正确答案：'), null, { timeout: 10000 });
  recordCheck('student_practice_failure_recovery', true);

  // Retest (solve correctly!)
  await dPage.click('[data-route="retest"]');
  await dPage.waitForSelector('#btn-start-retest', { timeout: 10000 });
  await dPage.click('#btn-start-retest');
  await dPage.waitForSelector('#btn-submit-attempt', { timeout: 10000 });
  const retestInfo = await dPage.evaluate(async () => {
    const list = await window.EduPlatform.LiveService.listAttempts(window.EduPlatform.LiveService.getAuthState().user.id);
    const openAtt = await window.EduPlatform.LiveService.getAttempt(list.find((x) => x.phase === 'retest').id);
    return openAtt.questions;
  });
  const r0 = server.db.sqlite.prepare('SELECT correct_option FROM questions WHERE id = ?').get(retestInfo[0].id);
  await dPage.click(`[data-testid="attempt-q0-opt${r0.correct_option}"]`);
  await dPage.click('#btn-submit-attempt');
  await dPage.waitForFunction(() => document.body.innerText.includes('同范围真实对比'), null, { timeout: 10000 });
  recordCheck('student_retest_and_comparison', true);

  // Submit independent homework with student workText
  await dPage.click('[data-route="s_homeworks"]');
  await dPage.waitForSelector('[data-testid="s-hw-q0-opt0"]', { timeout: 10000 });
  await dPage.click('[data-testid="s-hw-q0-opt0"]');
  await dPage.fill('[data-testid="s-hw-q0-worktext"]', 'UNIQUE_STUDENT_WORKTEXT_移项与验算详细步骤');
  await dPage.click('#btn-student-hw-submit');
  await dPage.waitForFunction(() => document.body.innerText.includes('老师批改前仅可核对本人填写记录'), null, { timeout: 10000 });
  recordCheck('student_homework_submitted', true);

  // Negative checks: duplicate attempt submit & duplicate homework submit MUST be rejected with 409
  const studentDupChecks = await dPage.evaluate(async ({ attemptId, studentId }) => {
    const auth = window.EduPlatform.LiveService.getAuthState();
    const csrf = auth.csrfToken;
    const att = await window.EduPlatform.LiveService.getAttempt(attemptId);
    const dupAttRes = await fetch(`/api/v1/attempts/${encodeURIComponent(attemptId)}/submit`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({ answers: [{ questionId: att.questions[0].id, selectedOption: 0 }] })
    });
    const hws = await window.EduPlatform.LiveService.listHomeworks(studentId);
    const hwDetail = await window.EduPlatform.LiveService.getHomework(hws[0].id);
    const dupHwRes = await fetch(`/api/v1/homeworks/${encodeURIComponent(hwDetail.id)}/submit`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({
        revision: hwDetail.revision,
        requestId: window.EduPlatform.LiveService.makeUuid().toLowerCase(),
        answers: [{ questionId: hwDetail.questions[0].id, selectedOption: 0, workText: 'dup' }]
      })
    });
    return { dupAttStatus: dupAttRes.status, dupHwStatus: dupHwRes.status };
  }, { attemptId: diagAttemptInfo.id, studentId: server.seeded.users.student.id });
  assert.equal(studentDupChecks.dupAttStatus, 409, `Duplicate attempt submit must return 409, got ${studentDupChecks.dupAttStatus}`);
  assert.equal(studentDupChecks.dupHwStatus, 409, `Duplicate homework submit must return 409, got ${studentDupChecks.dupHwStatus}`);

  await logoutViaUi(dPage);

  // 6) Teacher Grades Homework (network abort draft preservation + CSV/JSON download + PDFs)
  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  await dPage.click('[data-route="t_dispatch"]');
  await dPage.click('[data-testid="tab-teacher-homeworks"]');
  await dPage.waitForSelector('#hw-grade-feedback', { timeout: 10000 });

  const privateFeedback = 'UNIQUE_TEACHER_PRIVATE_FEEDBACK_内部易错归因详情';
  const publicFamilySummary = 'UNIQUE_PARENT_PUBLIC_SUMMARY_本周移项练习规范有明显起色';
  await dPage.fill('[data-testid="hw-mark-score-0"]', '2.5');
  await dPage.fill('#hw-grade-feedback', privateFeedback);
  await dPage.fill('#hw-grade-family-summary', publicFamilySummary);

  // Simulate network failure on grade -> typed feedback & familySummary MUST stay preserved!
  let abortedGrade = false;
  await dPage.route('**/api/v1/homeworks/*/grade', (route) => {
    if (!abortedGrade) {
      abortedGrade = true;
      return route.abort('failed');
    }
    return route.continue();
  });
  await dPage.click('#btn-hw-grade-submit');
  await dPage.waitForSelector('.notice-banner.bad', { timeout: 10000 });
  assert.equal(await dPage.inputValue('#hw-grade-feedback'), privateFeedback);
  assert.equal(await dPage.inputValue('#hw-grade-family-summary'), publicFamilySummary);
  await dPage.unroute('**/api/v1/homeworks/*/grade');
  await dPage.click('#btn-hw-grade-submit');
  await dPage.waitForFunction(() => document.body.innerText.includes('总分：'), null, { timeout: 10000 });
  recordCheck('teacher_homework_grade_failure_preserved_and_committed', true);

  // Test CSV/JSON download on homework
  const [csvDownload] = await Promise.all([
    dPage.waitForEvent('download'),
    dPage.click('button:has-text("导出作业 CSV")')
  ]);
  const csvPath = await csvDownload.path();
  const csvContent = readFileSync(csvPath, 'utf8');
  assert(csvContent.includes('E2E数学巩固独立作业'), 'CSV must contain homework title');
  summary.downloads.push({ filename: csvDownload.suggestedFilename(), size: csvContent.length });

  const hwFeedbackHref = await dPage.locator('a[data-export-kind="homework-feedback"]').getAttribute('href');
  const teacherGrowthHref = `/print.html?kind=growth&studentId=${server.seeded.users.student.id}`;
  await exportProtectedPdf(desktopCtx, teacherGrowthHref, 'teacher-growth.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, hwFeedbackHref, 'teacher-homework-feedback.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, paperReportHref, 'teacher-paper-report.pdf', 'ready');

  // Negative check: duplicate paper confirm MUST return 409
  const dupPaperStatus = await dPage.evaluate(async (pid) => {
    const auth = window.EduPlatform.LiveService.getAuthState();
    const p = await window.EduPlatform.LiveService.getPaper(pid);
    const res = await fetch(`/api/v1/papers/${encodeURIComponent(pid)}/confirm`, {
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': auth.csrfToken },
      body: JSON.stringify({ revision: p.revision, confirmed: true })
    });
    return res.status;
  }, confirmedPaperId);
  assert.equal(dupPaperStatus, 409, `Duplicate paper confirm must return 409, got ${dupPaperStatus}`);
  recordCheck('duplicate_submission_rejected_409', {
    attemptDupStatus: studentDupChecks.dupAttStatus,
    homeworkDupStatus: studentDupChecks.dupHwStatus,
    paperDupConfirmStatus: dupPaperStatus
  });

  // Cross-account identityEpoch stale-response guard: delay GET /knowledge until logout completes
  let releaseDelayedKnowledge;
  let notifyKnowledgeIntercepted;
  const knowledgeIntercepted = new Promise((r) => { notifyKnowledgeIntercepted = r; });
  const knowledgeRelease = new Promise((r) => { releaseDelayedKnowledge = r; });
  await dPage.route('**/api/v1/knowledge*', async (route) => {
    const response = await route.fetch();
    assert.equal(response.status(), 200, `Expected real 200 before logout, got ${response.status()}`);
    notifyKnowledgeIntercepted();
    await knowledgeRelease;
    await route.fulfill({ response });
  });
  const stalePromise = dPage.evaluate(() => window.EduPlatform.LiveService.getKnowledge('math').then(
    () => ({ ok: true }),
    (e) => ({ ok: false, code: e && e.code, status: e && e.status })
  ));
  await knowledgeIntercepted;
  await logoutViaUi(dPage);
  releaseDelayedKnowledge();
  const staleResult = await stalePromise;
  await dPage.unroute('**/api/v1/knowledge*');
  assert.equal(staleResult.ok, false, 'Stale in-flight response across logout must be rejected');
  assert.equal(staleResult.code, 'STALE_IDENTITY_EPOCH', `Expected STALE_IDENTITY_EPOCH, got ${JSON.stringify(staleResult)}`);
  recordCheck('cross_account_stale_epoch_guard', staleResult);

  // 7) Parent Strict Privacy Boundary Verification + Mobile Layout + Parent PDFs
  await loginViaUi(dPage, 'parent', TEST_PASSWORD);
  const pOverviewText = await dPage.locator('#stage-container').textContent();
  assert(pOverviewText.includes(publicFamilySummary), 'Parent MUST see public familySummary');
  assert(!pOverviewText.includes('UNIQUE_STUDENT_WORKTEXT'), 'Parent MUST NOT see student workText');
  assert(!pOverviewText.includes('UNIQUE_TEACHER_PRIVATE_FEEDBACK'), 'Parent MUST NOT see teacher private feedback');
  await assertNoHorizontalOverflow(dPage, 'desktop_parent_overview');

  await dPage.click('[data-route="p_records"]');
  await dPage.waitForSelector('h1', { timeout: 10000 });
  const pRecordsText = await dPage.locator('#stage-container').textContent();
  assert(pRecordsText.includes('期中线下纸卷评分A') && pRecordsText.includes('0级: 1项'), 'Parent MUST see paper summaries');
  assert(!pRecordsText.includes('UNIQUE_STUDENT_WORKTEXT') && !pRecordsText.includes('UNIQUE_TEACHER_PRIVATE_FEEDBACK'));

  // Direct API probe as logged-in parent against forbidden feedback route -> 403
  const parentForbiddenStatus = await dPage.evaluate(async (fbUrl) => {
    const id = new URL(fbUrl, location.origin).searchParams.get('id');
    const res = await fetch(`/api/v1/homeworks/${encodeURIComponent(id)}/feedback`, { credentials: 'same-origin' });
    return res.status;
  }, hwFeedbackHref);
  assert.equal(parentForbiddenStatus, 403, 'Parent direct feedback API access MUST return 403');
  recordCheck('parent_privacy_and_403_verified', true);

  await exportProtectedPdf(desktopCtx, `/print.html?kind=growth&studentId=${server.seeded.users.student.id}`, 'parent-growth.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, `/print.html?kind=homework-summaries&studentId=${server.seeded.users.student.id}`, 'parent-homework-summaries.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, `/print.html?kind=paper-summaries&studentId=${server.seeded.users.student.id}`, 'parent-paper-summaries.pdf', 'ready');
  // Parent attempting unauthorized homework-feedback & teacher upload print exports -> blocked_unauth (#print disabled)
  await exportProtectedPdf(desktopCtx, hwFeedbackHref, 'unauth-parent-hw-feedback.pdf', 'blocked_unauth');
  await exportProtectedPdf(desktopCtx, uploadPdfHref, 'unauth-parent-upload-image.pdf', 'blocked_unauth');
  await logoutViaUi(dPage);

  // Mobile viewport check as parent + teacher (after logging out desktop parent because login invalidates old sessions)
  const mobileCtx = await browser.newContext({ viewport: { width: 390, height: 844 } });
  const mPage = await mobileCtx.newPage();
  await mPage.goto(`${server.origin}/index.html`, { waitUntil: 'networkidle' });
  await assertNoHorizontalOverflow(mPage, 'mobile_login');
  await mPage.click('[data-testid="login-open-credits"]');
  await mPage.waitForSelector('[data-testid="btn-print-credits"]', { timeout: 10000 });
  await assertNoHorizontalOverflow(mPage, 'mobile_credits_guest');
  await mPage.click('[data-testid="btn-close-credits"]');
  await mPage.waitForSelector('#login-username', { timeout: 10000 });
  await loginViaUi(mPage, 'parent', TEST_PASSWORD);
  await assertNoHorizontalOverflow(mPage, 'mobile_parent_overview');
  await mPage.click('#bottom-nav [data-route="p_records"]');
  await mPage.waitForSelector('h1:has-text("家校摘要档案")', { timeout: 10000 });
  await assertNoHorizontalOverflow(mPage, 'mobile_parent_records');
  await logoutViaUi(mPage);
  await loginViaUi(mPage, 'teacher', TEST_PASSWORD);
  await assertNoHorizontalOverflow(mPage, 'mobile_teacher_overview');
  await mPage.click('#btn-mobile-menu');
  await mPage.waitForSelector('#sidebar-menu [data-route="credits"]', { timeout: 10000 });
  await mPage.click('#sidebar-menu [data-route="credits"]');
  await mPage.waitForSelector('[data-testid="btn-print-credits"]', { timeout: 10000 });
  await assertNoHorizontalOverflow(mPage, 'mobile_credits_teacher');
  await mPage.click('[data-testid="btn-close-credits"]');
  await mPage.waitForSelector('#bottom-nav [data-route="t_dispatch"]', { timeout: 10000 });
  await mPage.click('#bottom-nav [data-route="t_dispatch"]');
  await mPage.waitForSelector('[data-testid="tab-teacher-homeworks"]', { timeout: 10000 });
  await assertNoHorizontalOverflow(mPage, 'mobile_teacher_dispatch');
  await logoutViaUi(mPage);
  await mobileCtx.close();

  // 8) Admin user/relationship management + Admin Audit PDF + Empty Student-B PDF + Cross-Student Unauthorized PDF
  await loginViaUi(dPage, 'admin', TEST_PASSWORD);
  await dPage.fill('input[placeholder*="登录用户名"]', 'demo_stu_created');
  await dPage.fill('input[placeholder*="显示别名"]', '临时测试生');
  await dPage.click('button:has-text("创建账号并生成随机口令")');
  await dPage.waitForSelector('.password-box', { timeout: 10000 });
  await exportProtectedPdf(desktopCtx, '/print.html?kind=admin-audit', 'admin-audit.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, `/print.html?kind=growth&studentId=${server.seeded.users['student-b'].id}`, 'unauth-admin-reads-student-growth.pdf', 'blocked_unauth');
  recordCheck('admin_user_create_and_audit_pdf', true);
  await logoutViaUi(dPage);

  // Verify teacher <-> student relationship binding and immediate revocation boundary (404 -> 200 -> 404)
  const studentBId = server.seeded.users['student-b'].id;
  const teacherId = server.seeded.users.teacher.id;
  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  const beforeBindStatus = await dPage.evaluate(async (sid) => {
    const r = await fetch(`/api/v1/students/${encodeURIComponent(sid)}/growth`, { credentials: 'same-origin' });
    return r.status;
  }, studentBId);
  assert.equal(beforeBindStatus, 404, `Unbound teacher must get 404 for student-b growth, got ${beforeBindStatus}`);
  await logoutViaUi(dPage);

  await loginViaUi(dPage, 'admin', TEST_PASSWORD);
  const relCreated = await dPage.evaluate(async ({ adultId, studentId }) => {
    return window.EduPlatform.LiveService.createAdminRelationship({ adultId, studentId });
  }, { adultId: teacherId, studentId: studentBId });
  assert(relCreated && relCreated.id, 'Expected created relationship id');
  await logoutViaUi(dPage);

  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  const afterBindStatus = await dPage.evaluate(async (sid) => {
    const r = await fetch(`/api/v1/students/${encodeURIComponent(sid)}/growth`, { credentials: 'same-origin' });
    return r.status;
  }, studentBId);
  assert.equal(afterBindStatus, 200, `Bound teacher must get 200 for student-b growth, got ${afterBindStatus}`);
  await logoutViaUi(dPage);

  await loginViaUi(dPage, 'admin', TEST_PASSWORD);
  await dPage.evaluate(async (relId) => {
    await window.EduPlatform.LiveService.deleteAdminRelationship(relId);
  }, relCreated.id);
  await logoutViaUi(dPage);

  await loginViaUi(dPage, 'teacher', TEST_PASSWORD);
  const afterRevokeStatus = await dPage.evaluate(async (sid) => {
    const r = await fetch(`/api/v1/students/${encodeURIComponent(sid)}/growth`, { credentials: 'same-origin' });
    return r.status;
  }, studentBId);
  assert.equal(afterRevokeStatus, 404, `Revoked teacher must immediately get 404 for student-b growth, got ${afterRevokeStatus}`);
  await logoutViaUi(dPage);
  recordCheck('relationship_binding_and_revocation_permissions', {
    beforeBindStatus,
    afterBindStatus,
    afterRevokeStatus
  });

  // Empty student-b opens own growth print preview -> blocked_empty (#print disabled)
  await loginViaUi(dPage, 'student-b', TEST_PASSWORD);
  await exportProtectedPdf(desktopCtx, `/print.html?kind=growth&studentId=${server.seeded.users['student-b'].id}`, 'empty-student-b-growth.pdf', 'blocked_empty');
  await logoutViaUi(dPage);

  // Student A PDF checks: own pack ready, accessing student B blocked
  await loginViaUi(dPage, 'student', TEST_PASSWORD);
  await exportProtectedPdf(desktopCtx, studentPackExportHref, 'student-pack.pdf', 'ready');
  await exportProtectedPdf(desktopCtx, `/print.html?kind=growth&studentId=${server.seeded.users['student-b'].id}`, 'unauth-student-a-reads-b.pdf', 'blocked_unauth');
  await desktopCtx.close();

  // Verify every >=400 HTTP response on desktop page was intentional negative-test traffic
  for (const item of summary.httpErrorResponses) {
    const allowed =
      (item.status === 401 && item.url.includes('/api/v1/auth/session')) ||
      (item.status === 409 && (item.url.includes('/api/v1/packs/') || item.url.includes('/submit') || item.url.includes('/confirm'))) ||
      (item.status === 403 && (item.url.includes('/api/v1/homeworks/') || item.url.includes('/growth'))) ||
      (item.status === 404 && item.url.includes('/growth'));
    assert(allowed, `Unexpected HTTP error on desktop page: ${JSON.stringify(item)}`);
  }
  assert.equal(summary.consoleErrors.length, 0, `Console errors: ${summary.consoleErrors.join('; ')}`);
  assert.equal(summary.pageErrors.length, 0, `Page errors: ${summary.pageErrors.join('; ')}`);

  summary.finishedAt = new Date().toISOString();
  writeFileSync(join(outResultsDir, 'live-e2e-summary.json'), JSON.stringify(summary, null, 2));
  console.log(JSON.stringify({ ok: true, checks: summary.checks.length, pdfs: summary.pdfs.length, downloads: summary.downloads.length }, null, 2));
} finally {
  await browser.close();
  await server.close();
}
