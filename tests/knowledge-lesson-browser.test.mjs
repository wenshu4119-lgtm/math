import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';

const origin = 'http://127.0.0.1';
const read = path => readFileSync(new URL('../' + path, import.meta.url), 'utf8');
const qId = 'art_hubei_jun_v1_stem_complete_v1_phys_q_14a';
const book = { id: 'kbbook_junior_phys_rj24_8a', title: '八年级上册', edition: '人教版（2024年修订）',
  cardCount: 0, coveredChapters: 1, totalChapters: 1, chapterVerification: 'partial' };
const chapter = { id: 'kbchapter_junior_phys_rj24_8a_4', title: '第四章 光现象', cardCount: 0 };
const section = { id: 'kbsection_junior_phys_rj24_8a_4_2', title: '第2节 光的反射', lessonGuideAvailable: true,
  stage: 'junior', subjectKey: 'phys', bookId: book.id, bookTitle: book.title, edition: book.edition,
  chapterId: chapter.id, chapterTitle: chapter.title, textbookRef: '人教版八年级上册 · 第2节 光的反射' };
const pendingBook = { id: 'phys-unverified-volume', title: '八年级下册', edition: book.edition,
  chapterVerification: 'unverified', chapters: [], cardCount: 0 };
const pendingLesson = { ...section, id: 'independent-optics-section-pending', title: '第3节 光的折射', lessonGuideAvailable: false,
  textbookRef: '人教版八年级上册 · 第3节 光的折射', sourceUrl: 'https://www.pep.com.cn/fixture-textbook' };
const pendingCard = { kbId: 'fallback-refraction-card', title: '折射时的量角基准', stage: 'junior',
  subjectKey: 'phys', bookId: book.id, chapterId: chapter.id, sectionId: pendingLesson.id, category: '核心概念',
  plainDefinition: '根据法线确定两侧角度。' };
const pendingQuestion = { questionId: 'verified-fixture-only', sourceKind: 'past_exam', sourceLabel: '真题' };
const pendingVolumes = [
  ['cn', '语文', 'kbbook_junior_cn_tong24_9b'],
  ['math', '数学', 'kbbook_junior_math_rj24_9b'],
  ['en', '英语', 'kbbook_junior_en_rj24_9b']
].map(([key, title, id]) => ({ key, title, books: [], textbookBooks: [{
  id, title: '九年级下册', edition: '人教版', chapterVerification: 'unverified',
  publicationStatus: 'pending_2027_spring', chapters: [], cardCount: 0
}] }));
chapter.sections = [section, pendingLesson];
book.chapters = [chapter];
const catalog = { totalCards: 0, stages: [{ key: 'junior', title: '初中', cardCount: 0,
  subjects: [{ key: 'phys', title: '物理', cardCount: 0, books: [], textbookBooks: [book, pendingBook] }, ...pendingVolumes] }] };
const studyGuide = {
  foundation: { principle: '入射角和反射角都是光线与法线的夹角。', keywords: ['法线'],
    rules: [{ title: '先画法线', body: '法线在入射点与镜面垂直。' }] },
  methods: { explanation: '先从镜面夹角换算到法线。', formula: '反射角等于入射角。', diagramAlt: '镜面与法线互相垂直。' },
  example: { origin: 'authored', stem: '入射光和镜面的夹角是32°，求反射角。',
    steps: [{ title: '改用法线', body: '入射角等于90°减去32°，为58°。', comment: '题给角以镜面为基准。' }],
    answer: '反射角为58°。', scoring: '正确换基准和结果各1分。' },
  pitfalls: [{ trap: '把32°直接作为反射角。', correct: '反射角从法线量起。' }]
};
const topics = [
  { id: 'reflection-angle', title: '反射角的基准', studyGuide,
    svgDiagram: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 120"><title>镜面和法线</title><line x1="25" y1="98" x2="270" y2="98" stroke="#0f172a"/><line x1="150" y1="18" x2="150" y2="98" stroke="#175cad"/><text x="165" y="32">法线</text><text x="229" y="115">镜面</text></svg>' },
  { id: 'reflection-method', title: '换算镜面夹角', studyGuide }
];
const relatedQuestion = { questionId: qId, sourceKind: 'original_practice', sourceLabel: '原创模拟练习',
  stemPreview: '入射光线与镜面成32°角，求反射角。' };
const authoredPractice = { id: 'local-authored-reflection', origin: 'authored', title: '镜面夹角为38°',
  sourceKind: 'original_practice', sourceLabel: '站内原创练习', stem: '当入射光与镜面成38°角时，反射角是多少？',
  steps: [{ title: '先由镜面角换算', body: '入射角为90°−38°=52°。' },
    { title: '再比较两角', body: '反射角与入射角相等。', comment: '两角均从法线量起。' }],
  answer: '反射角为52°。', scoring: '先换算入射角1分，写对反射角1分。'
};
const model = { id: 'reflect-from-normal', title: '从镜面换算入射角',
  triggers: ['图中给出光线与镜面夹角。'], conclusion: '先以法线为基准读取入射角，再确定反射角。',
  method: [{ title: '对齐角度基准', body: '由90°减去光线与镜面的夹角。' }],
  svgDiagram: topics[0].svgDiagram, diagramAlt: topics[0].studyGuide.methods.diagramAlt, questions: [relatedQuestion], relatedQuestionCount: 1,
  authoredPractice: [authoredPractice]
};
const noPracticeModel = { ...model, id: 'trace-angle-only', title: '只画反射方向', questions: [], relatedQuestionCount: 0,
  authoredPractice: [{ ...authoredPractice, id: 'standalone-authored-reflection', title: '先独立判断反射方向' }] };
const question = { qId, subjectKey: 'phys', manualNodeTitle: section.title, stem: relatedQuestion.stemPreview,
  answer: '58°', analysis: '和镜面的夹角换算到法线。' };
const source = { title: '反射角的基准', excerpt: '从法线量反射角。', formula: '反射角等于入射角。',
  svgDiagram: topics[0].svgDiagram, diagramAlt: '镜面与法线示意', pitfalls: studyGuide.pitfalls,
  stage: section.stage, subjectKey: section.subjectKey, bookId: book.id, chapterId: chapter.id, sectionId: section.id,
  edition: book.edition, bookTitle: book.title, chapterTitle: chapter.title, sectionTitle: section.title, models: [model] };
const lessonPath = '/knowledge?' + new URLSearchParams({ band: 'junior', sub: 'phys', bookId: book.id, chapterId: chapter.id, sectionId: section.id });
const modelPath = lessonPath + '&modelId=' + model.id;
const chapterPath = '/knowledge?' + new URLSearchParams({ band: 'junior', sub: 'phys', bookId: book.id, chapterId: chapter.id });
const pendingPath = chapterPath + '&sectionId=' + pendingLesson.id;

function bootFixture() {
  const params = new URLSearchParams(location.search);
  const account = params.has('guest') ? null : { role: 'student', accountId: 'local-browser-fixture', studentId: 'browser-fixture' };
  const subjects = [{ key: 'phys', short: '物理' }];
  const state = { stage: 'junior', selectedSubject: 'phys', activeScene: 'online_member' };
  const main = document.querySelector('main');
  const module = window.MingshiV2Modules;
  window.CommandPalette = {
    readState() {
      const search = new URLSearchParams(location.search);
      return { band: search.get('band') || 'junior', sub: search.get('sub') || 'phys', node: search.get('node') || '' };
    },
    writeState(patch) {
      const url = new URL(location.href);
      for (const [key, value] of Object.entries(patch)) {
        if (value) url.searchParams.set(key, value);
        else url.searchParams.delete(key);
      }
      history.replaceState(history.state, '', url);
    },
    currentTarget: () => null,
    bindDetail() {}
  };
  window.MingshiV2Store = { getState: () => state, getSubjectsForStage: () => subjects, getAllNodesForStage: () => [] };
  window.MingshiV2App = {
    getSession: () => account,
    renderMath() {},
    navigateModule(key) {
      history.pushState(null, '', '/' + key);
      module.ModuleKnowledge.unmount();
      module.ModuleQbank.render(main, state);
    }
  };
  window.MingshiV2Api.isLoggedIn = () => Boolean(account);
  window.MingshiV2Api.hasPremiumAccess = () => Boolean(account);
  window.MingshiV2Api.requestJson = async target => {
    const response = await fetch(target, { headers: { 'X-Browser-Fixture': account ? 'student' : 'guest' } });
    if (!response.ok) throw Object.assign(new Error('读取失败'), { status: response.status });
    return response.json();
  };
  window.MingshiDownloads = { async exportDocx(payload) { window.downloaded = payload; } };
  if (location.pathname === '/knowledge') module.ModuleKnowledge.render(main);
  else module.ModuleQbank.render(main, state);
}

async function assertPinnedLessonActions(page) {
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
  const beforeScroll = await page.locator('.kb-lesson-actionbar').evaluate(nav => {
    const guide = nav.closest('[data-kb-lesson]').querySelector('[data-kb-study-guide]');
    return { y: nav.getBoundingClientRect().top, chromeBottom: document.querySelector('.shell-chrome').getBoundingClientRect().bottom,
      beforeGuide: Boolean(nav.compareDocumentPosition(guide) & Node.DOCUMENT_POSITION_FOLLOWING) };
  });
  assert.equal(beforeScroll.beforeGuide, true);
  assert.ok(beforeScroll.y > beforeScroll.chromeBottom + 10);
  await page.evaluate(top => window.scrollTo({ top: top + 145, behavior: 'instant' }), beforeScroll.y);
  await page.waitForFunction(() => {
    const nav = document.querySelector('.kb-lesson-actionbar');
    const chrome = document.querySelector('.shell-chrome');
    return getComputedStyle(nav).position === 'sticky'
      && Math.abs(nav.getBoundingClientRect().top - chrome.getBoundingClientRect().bottom) <= 1;
  });
}

test('独立教材章节整节呈现、Word 范围、题库溯源与返回讲解', async t => {
  const require = createRequire(import.meta.url);
  const bundled = join(process.env.USERPROFILE || '', '.cache', 'codex-runtimes', 'codex-primary-runtime', 'dependencies', 'node', 'node_modules', 'playwright');
  let chromium;
  try { ({ chromium } = require(existsSync(bundled) ? bundled : 'playwright')); }
  catch { t.skip('Playwright is unavailable'); return; }
  const executablePath = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH, chromium.executablePath(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe']
    .find(path => path && existsSync(path));
  if (!executablePath) { t.skip('Chromium is unavailable'); return; }
  const browser = await chromium.launch({ executablePath });
  t.after(() => browser.close());
  const page = await browser.newPage({ viewport: { width: 1366, height: 900 } });
  const scripts = ['frontend/services/api-bridge.js', 'frontend/modules/module-knowledge.js', 'frontend/modules/module-qbank.js'];
  const styles = ['frontend/styles/app-v2.css', 'frontend/styles/workspace-shell.css', 'frontend/styles/knowledge-hub.css', 'frontend/styles/qbank.css'];
  let sourceReads = 0;
  let receivedQuestionIds = '';
  let reviewedExam = false;
  let pendingMatch = 'curated';
  await page.route(origin + '/**', route => {
    const request = route.request();
    const url = new URL(request.url());
    const resource = url.pathname.slice(1);
    if (scripts.includes(resource) || styles.includes(resource)) return route.fulfill({
      contentType: resource.endsWith('.css') ? 'text/css' : 'application/javascript', body: read(resource)
    });
    if (url.pathname === '/knowledge' || url.pathname === '/qbank') return route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        styles.map(path => '<link rel="stylesheet" href="/' + path + '">').join('') +
        '<style>.fixture-chrome{height:58px}@media(max-width:630px){.fixture-chrome{height:72px}}</style>' +
        '<header class="shell-chrome fixture-chrome"></header><main></main>' +
        scripts.map(path => '<script src="/' + path + '"></script>').join('') + '<script>(' + bootFixture.toString() + ')()</script>'
    });
    const authenticated = request.headers()['x-browser-fixture'] === 'student';
    if (url.pathname === '/api/v1/knowledge/catalog') return route.fulfill({ json: catalog });
    if (url.pathname === '/api/v1/knowledge/list') return route.fulfill({ json: { cards: [], total: 0 } });
    if (url.pathname === '/api/v1/knowledge/section') {
      if (url.searchParams.get('sectionId') === pendingLesson.id) return route.fulfill({ json: {
        section: pendingLesson, deepAccess: authenticated, practiceAllowed: authenticated,
        fallback: { guideStatus: 'pending_review', cards: authenticated ? [pendingCard] : [], chapter: { id: chapter.id, title: chapter.title } },
        practice: { stage: 'junior', match: authenticated ? pendingMatch : 'none' },
        relatedQuestions: authenticated && pendingMatch !== 'none' ? [pendingQuestion] : [],
        relatedQuestionCount: authenticated && pendingMatch !== 'none' ? 1 : 0
      } });
      assert.equal(url.searchParams.get('sectionId'), section.id);
      return route.fulfill({ json: authenticated
        ? { section: { ...section, lessonGuide: { overview: '从法线读懂反射规律。', topics,
            models: [reviewedExam ? { ...model, questions: [{ ...relatedQuestion, sourceKind: 'past_exam', paperYear: 2024, paperRegion: '湖北' }] } : model,
              noPracticeModel] } }, deepAccess: true,
          practiceAllowed: true, relatedQuestions: [reviewedExam ? { ...relatedQuestion, sourceKind: 'past_exam', paperYear: 2024, paperRegion: '湖北' }
            : relatedQuestion], practice: { stage: 'junior', match: 'curated' } }
        : { section, deepAccess: false, practiceAllowed: false } });
    }
    if (url.pathname === '/api/v1/knowledge/detail' && url.searchParams.get('kbId') === pendingCard.kbId) {
      return route.fulfill({ json: { card: pendingCard, deepAccess: authenticated, practiceAllowed: false } });
    }
    if (url.pathname === '/api/v1/knowledge/question-source') {
      ++sourceReads;
      assert.equal(authenticated, true);
      assert.equal(url.searchParams.get('qId'), qId);
      assert.equal(url.searchParams.get('subject'), 'phys');
      return route.fulfill({ json: { sources: [source] } });
    }
    if (url.pathname === '/api/qbank/catalog') return route.fulfill({ json: { subjectKey: 'phys', subjects: [{ key: 'phys', short: '物理' }], volumes: [] } });
    if (url.pathname === '/api/qbank/stats') return route.fulfill({ json: { stats: {} } });
    if (url.pathname === '/api/qbank/questions') {
      receivedQuestionIds = url.searchParams.get('questionIds');
      const item = receivedQuestionIds === pendingQuestion.questionId ? { ...question, qId: pendingQuestion.questionId } : question;
      return route.fulfill({ json: { items: [item], total: 1 } });
    }
    if (url.pathname === '/api/qbank/question') return route.fulfill({ json: { question } });
    return route.fulfill({ status: 404 });
  });

  await page.goto(origin + chapterPath);
  const tree = page.getByRole('navigation', { name: '教材目录' });
  await tree.getByText(book.edition + ' · ' + book.title, { exact: true }).waitFor();
  await page.locator('[data-kb-filter="bookId"]').selectOption(pendingBook.id);
  await page.getByText('该分册的章节目录待核验。').waitFor();
  assert.equal(await page.locator('[data-kb-action="tree-chapter"][data-kb-book="' + pendingBook.id + '"]').count(), 0);
  for (const heading of pendingVolumes) {
    const volume = heading.textbookBooks[0];
    await page.goto(origin + '/knowledge?band=junior&sub=' + heading.key + '&bookId=' + volume.id);
    await page.locator('.kb-results').getByText('2027春季新版待出版（同步跟进中）', { exact: true }).waitFor();
    assert.equal(await page.locator('[data-kb-action="tree-chapter"][data-kb-book="' + volume.id + '"]').count(), 0);
  }
  await page.goto(origin + chapterPath);
  await page.locator('.kb-chapter-lessons').getByRole('button', { name: new RegExp(pendingLesson.title) }).click();
  const pendingPane = page.locator('[data-kb-pending-lesson]');
  await pendingPane.getByText('《教材帮》五维精讲正在按学科分批编审上线', { exact: true }).waitFor();
  await pendingPane.getByText(pendingLesson.textbookRef, { exact: true }).waitFor();
  assert.equal(await pendingPane.getByRole('link', { name: '查看教材来源' }).getAttribute('href'), pendingLesson.sourceUrl);
  assert.equal(await page.locator('[data-kb-card]').count(), 0);
  await pendingPane.getByText(pendingCard.plainDefinition, { exact: true }).waitFor();
  await pendingPane.getByRole('button', { name: pendingCard.title, exact: true }).click();
  const cardDialog = page.getByRole('dialog');
  await cardDialog.getByRole('heading', { name: pendingCard.title, exact: true }).waitFor();
  await cardDialog.getByRole('button', { name: '关闭', exact: true }).click();
  await pendingPane.getByRole('button', { name: '刷本节关联真题', exact: true }).click();
  const fallbackReturn = page.getByRole('link', { name: '返回本节教材帮' });
  await fallbackReturn.waitFor();
  assert.equal(await fallbackReturn.getAttribute('href'), pendingPath);
  assert.equal(receivedQuestionIds, pendingQuestion.questionId);
  pendingMatch = 'chapter';
  await fallbackReturn.click();
  await pendingPane.getByRole('heading', { name: '本章关联题目', exact: true }).waitFor();
  assert.equal(await pendingPane.getByRole('button', { name: '刷本节关联真题', exact: true }).count(), 0);
  await pendingPane.getByRole('button', { name: '刷本章关联真题', exact: true }).click();
  await fallbackReturn.waitFor();
  await page.getByRole('button', { name: question.stem }).waitFor();
  assert.equal(receivedQuestionIds, pendingQuestion.questionId);

  pendingMatch = 'none';
  await fallbackReturn.click();
  await pendingPane.getByText('本节和本章暂未核验到关联题目。', { exact: true }).waitFor();
  const subjectBrowse = pendingPane.getByRole('link', { name: '前往本学科题库', exact: true });
  assert.equal(await subjectBrowse.getAttribute('href'), '/qbank?band=junior&sub=phys');
  assert.equal(await pendingPane.getByRole('button', { name: /刷本[节章]关联/ }).count(), 0);
  await subjectBrowse.click();
  await page.getByRole('button', { name: question.stem }).waitFor();
  assert.equal(receivedQuestionIds, null);
  assert.equal(await page.getByRole('link', { name: '返回本节教材帮' }).count(), 0);
  await page.goto(origin + pendingPath);
  await pendingPane.getByText('《教材帮》五维精讲正在按学科分批编审上线', { exact: true }).waitFor();
  receivedQuestionIds = '';
  assert.equal(await page.getByRole('button', { name: /导出本节讲义/ }).count(), 0);
  await page.getByRole('button', { name: '返回本章' }).click();
  await page.locator('.kb-chapter-lessons').getByRole('button', { name: section.title }).click();

  const lesson = page.locator('[data-kb-lesson]');
  await lesson.getByRole('heading', { name: section.title }).waitFor();
  assert.equal(new URL(page.url()).searchParams.get('sectionId'), section.id);
  assert.deepEqual(await lesson.locator('.kb-guide-section > h3').allTextContents(),
    ['一、知识梳理', '二、重难点突破', '三、知识应用 · 高频常考模型', '四、典型例题精讲', '五、易错易混点拨']);
  assert.equal(await lesson.locator('[data-kb-guide-diagram] svg').count(), 1);
  assert.equal(await lesson.locator('[data-kb-lesson-topic]').count(), 8);
  const selectedModel = lesson.locator('[data-kb-application-model="' + model.id + '"]');
  assert.equal(await selectedModel.locator('[data-kb-model-diagram] svg').count(), 1);
  await selectedModel.getByText(model.triggers[0], { exact: true }).waitFor();
  assert.equal(await selectedModel.getByRole('button', { name: '直刷本模型真题' }).count(), 0);
  const standaloneModel = lesson.locator('[data-kb-application-model="' + noPracticeModel.id + '"]');
  assert.equal(await standaloneModel.locator('[data-kb-action="practice-lesson"]').count(), 0);
  const standaloneExercise = standaloneModel.locator('[data-kb-authored-exercise]');
  await standaloneExercise.getByText(authoredPractice.stem, { exact: true }).waitFor();
  assert.equal(await standaloneExercise.locator('details').getAttribute('open'), null);
  const exerciseStartUrl = page.url();
  await standaloneExercise.locator('summary').press('Enter');
  await standaloneExercise.getByText(authoredPractice.answer, { exact: false }).waitFor();
  assert.equal(page.url(), exerciseStartUrl);
  assert.equal(receivedQuestionIds, '');
  assert.ok(await lesson.getByLabel('四、典型例题精讲').getByText(studyGuide.example.stem, { exact: true }).count());
  assert.equal(await page.locator('[data-kb-card]').count(), 0);
  assert.equal(await lesson.getByRole('button', { name: '刷本节关联真题' }).count(), 0);
  await lesson.getByText('原创模拟练习', { exact: true }).waitFor();
  await assertPinnedLessonActions(page);
  await lesson.getByRole('button', { name: '典型例题精讲' }).press('Enter');
  assert.equal(await page.locator(':focus').textContent(), '四、典型例题精讲');

  await page.setViewportSize({ width: 390, height: 844 });
  const worked = lesson.locator('.kb-guide-solution').first();
  const comment = lesson.locator('.kb-guide-comment').first();
  const top = await worked.boundingBox();
  const bottom = await comment.boundingBox();
  assert.ok(Math.abs(top.x - bottom.x) < 2 && top.y + top.height <= bottom.y);
  assert.equal(await page.locator('html').evaluate(root => root.scrollWidth <= root.clientWidth), true);
  await assertPinnedLessonActions(page);
  const mobileExercise = selectedModel.locator('[data-kb-authored-exercise]');
  await mobileExercise.locator('summary').click();
  await mobileExercise.getByText('两角均从法线量起。', { exact: true }).waitFor();
  assert.equal(await mobileExercise.evaluate(section => section.scrollWidth <= section.clientWidth), true);
  await page.getByRole('button', { name: '导出本节讲义 (.docx)' }).click();
  assert.deepEqual(await page.evaluate(() => window.downloaded), {
    docType: 'kb_chapter_manual', stage: 'junior', subject: 'phys', bookId: book.id, chapterId: chapter.id,
    sectionId: section.id, lessonGuide: true
  });
  await lesson.getByRole('button', { name: '导出整章讲义 (.docx)' }).click();
  assert.equal(await page.evaluate(() => 'sectionId' in window.downloaded), false);

  await lesson.getByRole('button', { name: '刷本节关联题目' }).click();
  await page.getByRole('link', { name: '返回本节教材帮' }).waitFor();
  assert.equal(await page.getByRole('link', { name: '返回本节教材帮' }).getAttribute('href'), lessonPath);
  await page.getByRole('button', { name: question.stem }).click();
  const dialog = page.getByRole('dialog');
  const accordion = dialog.getByText('调用教材帮知识溯源', { exact: true });
  await accordion.waitFor();
  assert.equal(receivedQuestionIds, qId);
  assert.equal(sourceReads, 0);
  await accordion.click();
  await dialog.getByText(source.excerpt, { exact: true }).waitFor();
  await dialog.getByRole('img',{name:source.diagramAlt}).waitFor();
  await dialog.getByRole('table',{name:'易错对比'}).waitFor();
  assert.equal(sourceReads, 1);
  await accordion.click();
  await accordion.click();
  assert.equal(sourceReads, 1);
  const link = dialog.getByRole('link', { name: '查看本节完整讲解' });
  assert.equal(await link.getAttribute('href'), lessonPath);
  const modelLink = dialog.getByRole('link', { name: '查看本节应用模型' });
  assert.equal(await modelLink.getAttribute('href'), modelPath);
  await dialog.getByText(model.conclusion, { exact: false }).waitFor();
  const qbankExercise = dialog.locator('[data-kb-authored-exercise="' + authoredPractice.id + '"]');
  await qbankExercise.getByText(authoredPractice.stem, { exact: true }).waitFor();
  assert.equal(await qbankExercise.locator('details').getAttribute('open'), null);
  const questionUrl = page.url();
  await qbankExercise.locator('summary').press('Enter');
  await qbankExercise.getByText(authoredPractice.answer, { exact: false }).waitFor();
  assert.equal(page.url(), questionUrl);
  assert.equal(sourceReads, 1);
  await modelLink.click();
  await lesson.getByRole('heading', { name: section.title }).waitFor();
  await page.waitForFunction(title => document.activeElement.textContent === title, model.title);
  await selectedModel.getByRole('button', { name: '刷本模型关联练习' }).click();
  const returnLink = page.getByRole('link', { name: '返回本节教材帮' });
  await returnLink.waitFor();
  assert.equal(await returnLink.getAttribute('href'), modelPath);
  assert.equal(receivedQuestionIds, qId);

  reviewedExam = true;
  await returnLink.click();
  await selectedModel.getByRole('button', { name: '直刷本模型真题' }).waitFor();
  await selectedModel.getByText('2024 湖北 真题', { exact: true }).waitFor();
  assert.equal(await selectedModel.getByRole('button', { name: '刷本模型关联练习' }).count(), 0);
  await selectedModel.getByRole('button', { name: '直刷本模型真题' }).click();
  await page.getByRole('link', { name: '返回本节教材帮' }).waitFor();
  assert.equal(receivedQuestionIds, qId);

  await page.goto(origin + lessonPath + '&guest=1');
  await lesson.getByRole('button', { name: '登录查看本节讲解' }).waitFor();
  assert.equal(await lesson.locator('[data-kb-study-guide]').count(), 0);
  assert.equal(await page.getByRole('button', { name: /导出本节讲义|刷本节关联题目/ }).count(), 0);
  await page.goto(origin + pendingPath + '&guest=1');
  await pendingPane.getByText('《教材帮》五维精讲正在按学科分批编审上线', { exact: true }).waitFor();
  await pendingPane.getByText(pendingLesson.textbookRef, { exact: true }).waitFor();
  assert.equal(await pendingPane.getByRole('button', { name: /刷本[节章]关联|折射时的量角基准/ }).count(), 0);
  assert.equal(await pendingPane.getByRole('link', { name: '前往本学科题库' }).count(), 0);
});
