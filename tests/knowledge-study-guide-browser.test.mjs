import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';
import test from 'node:test';
import { PINHOLE_CARD_ID, pinholeCardDetails } from '../knowledge-pinhole-card.mjs';

const read = relative => readFileSync(new URL('../' + relative, import.meta.url), 'utf8');
const chapter = { id: 'junior_phys_c13', title: '4.1 光的直线传播', chapterGroup: '第四章 光现象', cardCount: 2 };
const book = { id: 'junior_phys_grade8a', title: '人教版物理八年级上册', cardCount: 2, coveredChapters: 1, totalChapters: 2,
  chapters: [chapter, { ...chapter, id: 'junior_phys_c14', title: '4.2 光的反射', cardCount: 0 }] };
const card = { kbId: PINHOLE_CARD_ID, nodeId: 'junior_phys_c13_i6', stage: 'junior', subjectKey: 'phys',
  title: '小孔成像与几何光路', category: '图解模型', textbookRef: '人教版《物理》八年级上册（2024年修订版）第88页',
  bookId: book.id, bookTitle: book.title, chapterId: chapter.id, chapterTitle: chapter.title, canExportStudyGuide: true,
  ...pinholeCardDetails({ kb_id: PINHOLE_CARD_ID, node_id: 'junior_phys_c13_i6', subject_key: 'phys' })
};
const ordinary = { ...card, kbId: 'ordinary-physics-card', title: '普通光学知识卡', studyGuide: null, svgDiagram: '', trapComparison: [] };
const emptyVolume = { id: 'junior_phys_grade8b', title: '人教版物理八年级下册', cardCount: 0, coveredChapters: 0, totalChapters: 1,
  chapters: [{ id: 'junior_phys_c21', title: '运动和力', cardCount: 0 }] };
const languageSection = { id: 'junior_cn_edit1_reading', title: '叙事线索', index: 1, cardCount: 2, relatedQuestionCount: 1 };
const languageChapter = { id: 'junior_cn_edit1', title: '阅读动线', cardCount: 2, sections: [languageSection] };
const languageBook = { id: 'junior_cn_fixture', edition: '统编修订版', title: '七年级上册',
  cardCount: 2, coveredChapters: 1, totalChapters: 1, chapters: [languageChapter] };
const literature = { ...ordinary, kbId: 'literature-reviewed-card', nodeId: '', subjectKey: 'cn', title: '线索与结构', bookId: languageBook.id,
  bookTitle: languageBook.title, chapterId: languageChapter.id, chapterTitle: languageChapter.title,
  sectionId: languageSection.id, sectionTitle: languageSection.title,
  textbookPath: { edition: languageBook.edition, volume: languageBook.title, chapter: languageChapter.title, section: languageSection.title },
  studyGuide: {
    foundation: { principle: '用 <线索+> 串联主要情节。', keywords: ['<线索+>'], rules: [{ title: '回扣全文', body: '检查首尾是否照应。' }] },
    methods: { explanation: '按 <线索> 提取重复出现的事物和情感。' },
    example: { origin: 'authored', stem: '指出反复出现的石桥在结构上的作用。', steps: [{ title: '定位意象', body: '石桥串起开头和结尾。', comment: '答出首尾照应。' }],
      answer: '首尾照应，串联情节。', scoring: '写出照应和串联。' },
    pitfalls: [{ trap: '只描述桥的形状。', correct: '结合相关段落说明结构作用。' }]
  }
};
const linkedLiterature = { ...literature, kbId: 'literature-linked-card', title: '照应与结构' };
const expansion = { questionId: 'reviewed-variant-question', stemPreview: '这道已核验的拓展题。' };
const catalog = { totalCards: 4, stages: [{ key: 'junior', title: '初中', cardCount: 4, coveredChapters: 2, totalChapters: 4, subjects: [
  { key: 'phys', title: '物理', books: [book, emptyVolume], cardCount: 2, coveredChapters: 1, totalChapters: 3, relatedQuestionCount: 2 },
  { key: 'cn', title: '语文', books: [languageBook], cardCount: 2, coveredChapters: 1, totalChapters: 1, relatedQuestionCount: 1 }
] }] };

test('教材帮浏览器详情支持分组章节、逐步批注、单卡导出和既有权限', async t => {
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
  const href = 'http://127.0.0.1/knowledge';
  await page.route(href, route => route.fulfill({ contentType: 'text/html',
    body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>' }));
  await page.goto(href);
  await page.addStyleTag({ content: read('frontend/styles/app-v2.css') });
  await page.addStyleTag({ content: read('frontend/styles/knowledge-hub.css') });
  await page.addScriptTag({ content: read('frontend/services/api-bridge.js') });
  await page.evaluate(({ card, ordinary, literature, linkedLiterature, expansion, emptyVolume, catalog }) => {
    window.account = { role: 'teacher', accountId: 'fixture-teacher' };
    window.MingshiV2App = { getSession: () => window.account, renderMath: root => { root.dataset.mathRendered = 'true'; } };
    window.CommandPalette = {
      readState: () => {
        const params = new URLSearchParams(location.search);
        return { band: params.get('band') || 'junior', sub: params.get('sub') || 'phys', node: params.get('node') || '' };
      },
      writeState(patch) {
        const url = new URL(location.href);
        for (const [key, value] of Object.entries(patch)) {
          if (value) url.searchParams.set(key, value);
          else url.searchParams.delete(key);
        }
        history.replaceState(null, '', url);
      },
      bindDetail() {}
    };
    window.kbReads = [];
    window.MingshiV2Api.requestJson = async target => {
      const url = new URL(target, location.origin);
      window.kbReads.push(url.href);
      if (url.pathname.endsWith('/catalog')) return catalog;
      if (url.pathname.endsWith('/section')) throw Object.assign(new Error('暂无整节讲义'), { status: 404 });
      if (url.pathname.endsWith('/list')) {
        const cards = url.searchParams.get('subject') === 'cn' ? [literature, linkedLiterature]
          : url.searchParams.get('bookId') === emptyVolume.id ? [] : [card, ordinary];
        return { cards, total: cards.length };
      }
      const selected = [card, ordinary, literature, linkedLiterature].find(item => item.kbId === url.searchParams.get('kbId'));
      const linked = selected.kbId === linkedLiterature.kbId;
      return { card: selected, deepAccess: Boolean(window.account), practiceAllowed: window.account?.role === 'student',
        ...(linked ? { practice: { match: 'curated', stage: 'junior' }, relatedQuestions: [expansion], relatedQuestionCount: 1 } : {}) };
    };
    window.MingshiDownloads = { async exportDocx(payload) { window.downloaded = payload; } };
    window.MingshiV2Modules = { ModuleQbank: { openScope(scope) { window.practice = scope; return true; } } };
  }, { card, ordinary, literature, linkedLiterature, expansion, emptyVolume, catalog });
  await page.addScriptTag({ content: read('frontend/modules/module-knowledge.js') });
  await page.evaluate(() => window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main')));

  const tree = page.getByRole('navigation', { name: '教材目录' });
  const metrics = page.locator('.kb-metrics');
  const coverage = metrics.locator('.kb-metric').filter({ hasText: '有知识卡的章节' });
  const counts = metrics.locator('.kb-metric').filter({ hasText: '当前范围知识卡' });
  await counts.getByText('物理 · 全库 4 张').waitFor();
  assert.equal((await coverage.locator('dd').textContent()).trim(), '1 / 3');
  await page.locator('[data-kb-filter="bookId"]').selectOption(emptyVolume.id);
  assert.equal((await counts.locator('dd').textContent()).trim(), '0');
  assert.equal((await coverage.locator('dd').textContent()).trim(), '0 / 1');
  await page.locator('[data-kb-filter="bookId"]').selectOption(book.id);
  assert.equal((await coverage.locator('dd').textContent()).trim(), '1 / 2');
  await tree.getByText('第四章 光现象', { exact: true }).waitFor();
  assert.equal(await tree.getByText('第四章 光现象', { exact: true }).count(), 1);
  await tree.getByRole('button', { name: /^4\.1 光的直线传播/ }).click();
  assert.equal(await tree.getByRole('button', { name: /^4\.1 光的直线传播/ }).getAttribute('aria-current'), 'true');
  await page.getByRole('button', { name: /小孔成像与几何光路/ }).click();
  const drawer = page.getByRole('dialog');
  await drawer.locator('[data-kb-study-guide]').waitFor();
  assert.deepEqual(await drawer.locator('.kb-guide-section > h3').allTextContents(), [
    '教材知识全解（基础帮）', '原理图解与二级结论（方法帮）', '左讲右例·典型母题精析（例题帮）', '易错易混警示（易错帮）'
  ]);
  assert.equal(await drawer.locator('.kb-drawer-body').getAttribute('data-math-rendered'), 'true');
  assert.ok((await drawer.locator('.kb-guide-principle strong').allTextContents()).includes('同种均匀'));
  assert.match(await drawer.locator('.kb-guide-source').textContent(), /第88页.*[\s\S]*第90页/);
  const svg = drawer.locator('[data-kb-guide-diagram] svg');
  assert.equal(await svg.getAttribute('aria-label'), card.studyGuide.methods.diagramAlt);
  assert.match(await svg.textContent(), /u（物距）[\s\S]*v（像距）/);

  await drawer.getByRole('button', { name: '例题帮', exact: true }).press('Enter');
  assert.equal(await page.locator(':focus').textContent(), '左讲右例·典型母题精析（例题帮）');
  const rows = drawer.locator('.kb-guide-steps > li');
  assert.equal(await rows.count(), card.studyGuide.example.steps.length);
  for (const [index, step] of card.studyGuide.example.steps.entries()) {
    const row = rows.nth(index);
    const solution = row.locator('.kb-guide-solution');
    const comment = row.locator('.kb-guide-comment');
    assert.equal(await solution.locator('h4').textContent(), step.title);
    assert.equal(await comment.locator('p').textContent(), step.comment);
    const left = await solution.boundingBox();
    const right = await comment.boundingBox();
    assert.ok(left.x < right.x && Math.abs(left.y - right.y) < 2);
  }
  assert.match(await drawer.locator('.kb-guide-answer').textContent(), /像高 9 cm，倒立，实像/);
  assert.equal(await drawer.locator('.kb-guide-pitfall-analysis dl > div').count(), 2);
  assert.equal(await drawer.getByRole('heading', { name: '错因深度剖析' }).count(), 1);
  assert.equal(await drawer.getByRole('heading', { name: '一句话避坑口诀' }).count(), 1);
  await drawer.getByRole('button', { name: /导出本卡 Word/ }).click();
  assert.deepEqual(await page.evaluate(() => window.downloaded), {
    docType: 'kb_chapter_manual', stage: 'junior', subject: 'phys',
    bookId: book.id, chapterId: chapter.id, kbId: card.kbId
  });

  await page.setViewportSize({ width: 390, height: 844 });
  for (const row of await rows.all()) {
    const top = await row.locator('.kb-guide-solution').boundingBox();
    const bottom = await row.locator('.kb-guide-comment').boundingBox();
    assert.ok(Math.abs(top.x - bottom.x) < 2 && top.y + top.height <= bottom.y);
  }
  assert.equal(await drawer.locator('.kb-drawer-body').evaluate(body => body.scrollWidth <= body.clientWidth), true);
  await drawer.getByRole('button', { name: '关闭', exact: true }).click();
  assert.match(await page.locator(':focus').textContent(), /小孔成像与几何光路/);
  await page.getByRole('button', { name: /普通光学知识卡/ }).click();
  await drawer.getByRole('heading', { name: '大白话秒懂' }).waitFor();
  assert.equal(await drawer.locator('[data-kb-study-guide]').count(), 0);
  await drawer.getByRole('button', { name: '关闭', exact: true }).click();

  await page.setViewportSize({ width: 1366, height: 900 });
  await page.evaluate(() => {
    window.account = { role: 'student', accountId: 'fixture-student' };
    window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main'));
  });
  await page.locator('[data-kb-filter="subject"]').selectOption('cn');
  await tree.getByText('统编修订版 · 七年级上册', { exact: true }).waitFor();
  await tree.getByText(languageChapter.title, { exact: true }).click();
  await tree.getByRole('button', { name: new RegExp(languageSection.title) }).press('Enter');
  assert.equal(new URL(page.url()).searchParams.get('sectionId'), languageSection.id);
  assert.equal(await page.locator('[data-kb-filter="sectionId"]').inputValue(), languageSection.id);
  assert.equal(await page.evaluate(() => {
    const calls = window.kbReads.filter(path => path.includes('/knowledge/list'));
    return new URL(calls.at(-1)).searchParams.get('sectionId');
  }), languageSection.id);
  await page.evaluate(() => {
    window.MingshiV2Modules.ModuleKnowledge.unmount();
    window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main'));
  });
  await tree.getByRole('button', {name: new RegExp(languageSection.title)}).waitFor();
  assert.equal(await tree.getByRole('button', {name: new RegExp(languageSection.title)}).getAttribute('aria-current'), 'true');
  await page.getByRole('button', { name: /线索与结构/ }).click();
  await drawer.locator('[data-kb-study-guide]').waitFor();
  assert.deepEqual(await drawer.locator('.kb-guide-section > h3').allTextContents(), [
    '大白话秒懂（基础帮）', '原理图解与方法口诀（方法帮）', '左讲右例·教材经典例题精析（例题帮）', '常见挖坑对比（易错帮）'
  ]);
  await drawer.getByText('原创例题', { exact: true }).waitFor();
  await drawer.getByText('初中 / 统编修订版 / 七年级上册 / 阅读动线 / 叙事线索', { exact: true }).waitFor();
  assert.deepEqual(await drawer.locator('.kb-guide-principle strong').allTextContents(), ['<线索+>']);
  assert.equal(await drawer.getByRole('button', { name: '关联拓展刷题' }).count(), 0);
  await drawer.getByText('按 <线索> 提取重复出现的事物和情感。', { exact: true }).waitFor();
  assert.equal(await drawer.locator('.kb-guide-formula, [data-kb-guide-diagram]').count(), 0);
  await page.setViewportSize({ width: 390, height: 844 });
  const authoredRow = drawer.locator('.kb-guide-steps > li').first();
  const worked = await authoredRow.locator('.kb-guide-solution').boundingBox();
  const comment = await authoredRow.locator('.kb-guide-comment').boundingBox();
  assert.ok(Math.abs(worked.x - comment.x) < 2 && worked.y + worked.height <= comment.y);
  assert.equal(await drawer.locator('.kb-drawer-body').evaluate(body => body.scrollWidth <= body.clientWidth), true);
  await page.setViewportSize({ width: 1366, height: 900 });
  await drawer.getByRole('button', { name: /导出本卡 Word/ }).click();
  assert.deepEqual(await page.evaluate(() => window.downloaded), {
    docType: 'kb_chapter_manual', stage: 'junior', subject: 'cn',
    bookId: languageBook.id, chapterId: languageChapter.id, sectionId: languageSection.id, kbId: literature.kbId
  });
  await drawer.getByRole('button', { name: '关闭', exact: true }).click();
  await page.getByRole('button', { name: /照应与结构/ }).click();
  await drawer.getByRole('button', { name: '关联拓展刷题' }).click();
  assert.deepEqual(await page.evaluate(() => window.practice), {
    stage: 'junior', subjectKey: 'cn', motherOnly: false, questionIds: [expansion.questionId],
    scopeLabel: '照应与结构 · 关联拓展练习'
  });

  await page.evaluate(() => {
    window.account = { role: 'teacher', accountId: 'fixture-teacher' };
    window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main'));
  });
  await page.getByRole('button', { name: /照应与结构/ }).click();
  await drawer.locator('[data-kb-study-guide]').waitFor();
  assert.equal(await drawer.getByRole('button', { name: '关联拓展刷题' }).count(), 0);
  await drawer.getByRole('button', { name: '关闭', exact: true }).click();
  await page.locator('[data-kb-filter="subject"]').selectOption('phys');

  await page.evaluate(() => {
    window.account = null;
    window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main'));
  });
  await page.getByRole('button', { name: /小孔成像与几何光路/ }).click();
  await drawer.getByRole('button', { name: '登录查看完整知识卡' }).waitFor();
  assert.equal(await drawer.locator('[data-kb-study-guide]').count(), 0);
  assert.equal(await drawer.getByRole('button', { name: /导出本卡 Word/ }).count(), 0);
});
