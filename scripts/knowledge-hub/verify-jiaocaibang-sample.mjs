import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { copyFile, mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

import { buildKnowledgeChapterManual, getKnowledgeCatalog, getKnowledgeDetail, getKnowledgeViewer, listKnowledgeCards } from '../../knowledge-hub.mjs';

const headings = ['大白话秒懂（基础帮）','原理图解与方法口诀（方法帮）','左讲右例·教材经典例题精析（例题帮）','常见挖坑对比（易错帮）'];
const read = path => readFile(new URL('../../' + path, import.meta.url), 'utf8');
const [snapshotFile, packFile] = process.argv.slice(2);
assert.ok(snapshotFile && packFile, 'Provide the verified SQLite restore and the locally prepared sample JSON');
const pack = JSON.parse(await readFile(packFile, 'utf8'));
const bytes = await readFile(packFile);
const digest = createHash('sha256').update(bytes).digest('hex');
const checkpoint = JSON.parse(await read('scratch/kb_jiaocaibang_complete_checkpoint.json'));
assert.equal(checkpoint.checksum, digest, 'The sample pack differs from the current preflight output');
assert.equal(checkpoint.status, 'prepared');
const folder = resolve('.wrangler','kb-jiaocaibang-local-smokes');
await mkdir(folder, { recursive: true });
const local = join(folder, 'verification-' + Date.now() + '.sqlite');
await copyFile(resolve(snapshotFile), local);
const sqlite = new DatabaseSync(local);
let browser;

const summarizeIdentity = (table,columns) => {
  const selected = sqlite.prepare('SELECT ' + columns.join(',') + ' FROM ' + table + ' ORDER BY 1').all();
  return selected.map(row => JSON.stringify(columns.map(column => row[column])));
};

const bridge = {
  prepare(sql) {
    const bind = (...args) => ({
      all: async () => ({ results:sqlite.prepare(sql).all(...args) }),
      first: async () => sqlite.prepare(sql).get(...args) || null
    });
    return {...bind(),bind};
  }
};

async function viaChromium(catalog, viewer, rows, documents) {
  const require = createRequire(import.meta.url);
  const bundled = join(process.env.USERPROFILE || '', '.cache','codex-runtimes','codex-primary-runtime','dependencies','node','node_modules','playwright');
  const { chromium } = require(existsSync(bundled) ? bundled : 'playwright');
  const executablePath = [process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH,chromium.executablePath(),
    'C:/Program Files/Google/Chrome/Application/chrome.exe'].find(path => path && existsSync(path));
  assert.ok(executablePath, 'Chromium binary is not available');
  browser = await chromium.launch({ executablePath });
  const [baseCss, hubCss, client, module, links] = await Promise.all([
    read('frontend/styles/app-v2.css'),read('frontend/styles/knowledge-hub.css'),
    read('frontend/services/api-bridge.js'),read('frontend/modules/module-knowledge.js'),read('public/shared/command-palette.js')
  ]);
  const url = 'http://127.0.0.1/knowledge';
  const page = await browser.newPage({ viewport:{width:1360,height:900} });
  await page.route(url + '**', route => route.fulfill({ contentType:'text/html',
    body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><main></main>' }));
  await page.exposeFunction('kbFixtureRead', async path => {
    const target = new URL(path,url);
    if (target.pathname.endsWith('/catalog')) return catalog;
    if (target.pathname.endsWith('/list')) return listKnowledgeCards(bridge,viewer,target.searchParams);
    return getKnowledgeDetail(bridge,viewer,target.searchParams);
  });
  await page.exposeFunction('kbFixtureWord', async payload => {
    assert.equal(payload.docType,'kb_chapter_manual');
    const record = rows.find(row => row.kbId === payload.kbId);
    assert.equal(payload.sectionId,record.sectionId);
    assert.equal(payload.chapterId,record.chapterId);
    assert.equal(payload.bookId,record.bookId);
    assert.ok(documents.has(payload.kbId));
    return true;
  });

  for (const item of rows) {
    const search = new URLSearchParams({band:item.stage,sub:item.subjectKey,bookId:item.bookId,chapterId:item.chapterId,sectionId:item.sectionId});
    await page.setViewportSize({ width:1360,height:900 });
    await page.goto(url + '?' + search);
    await page.addStyleTag({content:baseCss});
    await page.addStyleTag({content:hubCss});
    await page.addScriptTag({content:client});
    await page.evaluate(() => {
      window.MingshiV2App = { getSession: () => ({role:'admin',accountId:'sample-audit'}), renderMath() {} };
      window.MingshiV2Api.requestJson = target => window.kbFixtureRead(target);
      window.MingshiDownloads = { async exportDocx(payload) { window.wordVerified = await window.kbFixtureWord(payload); } };
    });
    await page.addScriptTag({content:links});
    await page.addScriptTag({content:module});
    await page.evaluate(() => window.MingshiV2Modules.ModuleKnowledge.render(document.querySelector('main')));
    await page.locator('[data-kb-action="detail"][data-kb-value="' + item.kbId + '"]').first().click({timeout:7000});
    const drawer = page.getByRole('dialog');
    const body = drawer.locator('[data-kb-study-guide]');
    await body.waitFor({timeout:7000});
    assert.deepEqual(await body.locator('.kb-guide-section > h3').allTextContents(), headings);
    assert.ok(await body.locator('[data-kb-guide-diagram] svg').count(), item.kbId);
    assert.ok(await body.locator('.kb-guide-principle strong, .kb-guide-rules strong').count(), item.kbId + ' keywords');
    const pair = body.locator('.kb-guide-steps .kb-guide-pair').first();
    const boxes = () => Promise.all([pair.locator('.kb-guide-solution').boundingBox(),pair.locator('.kb-guide-comment').boundingBox()]);
    let [left,right] = await boxes();
    assert.ok(left.x < right.x && Math.abs(left.y - right.y) < 3, item.kbId + ' desktop');
    await page.setViewportSize({width:390,height:844});
    [left,right] = await boxes();
    assert.ok(Math.abs(left.x - right.x) < 3 && left.y + left.height <= right.y + 1, item.kbId + ' mobile');
    await drawer.getByRole('button',{ name: /导出本卡 Word/ }).click();
    await page.waitForFunction(() => window.wordVerified === true);
  }
}

try {
  sqlite.exec('PRAGMA foreign_keys=ON');
  const qBefore = summarizeIdentity('question_bank',['q_id','manual_node_id','stage','subject_key']);
  const kBefore = summarizeIdentity('knowledge_base',['kb_id','node_id','subject_key']);
  for (const migration of ['migrations/20261223_knowledge_textbook_tree.sql','migrations/20261223_knowledge_card_supplements.sql']) {
    sqlite.exec(await read(migration));
  }
  for (let iteration=0;iteration<2;iteration++) for (const batch of checkpoint.batches) {
    const sql = await readFile(join('.wrangler','kb-jiaocaibang-batches',digest,batch.filename),'utf8');
    assert.equal(createHash('sha256').update(sql).digest('hex'),batch.sha256);
    sqlite.exec(sql);
  }
  assert.deepEqual(summarizeIdentity('question_bank',['q_id','manual_node_id','stage','subject_key']),qBefore);
  const original = new Set(kBefore.map(line => JSON.parse(line)[0]));
  const current = summarizeIdentity('knowledge_base',['kb_id','node_id','subject_key']);
  assert.deepEqual(current.filter(line => original.has(JSON.parse(line)[0])),kBefore);
  assert.deepEqual(sqlite.prepare('PRAGMA foreign_key_check').all(),[]);
  const viewer = await getKnowledgeViewer(bridge,{role:'admin',studentId:'sample-audit'});
  const catalog = await getKnowledgeCatalog(bridge,viewer,{});
  assert.deepEqual(catalog.stages.map(stage => stage.subjects.length),[9,5]);
  assert.equal(catalog.totalCards,current.length);
  const rows = [];
  const documents = new Set();
  for (const entry of pack.entries) {
    const detail = await getKnowledgeDetail(bridge,viewer,{kbId:entry.kbId});
    assert.ok(detail.deepAccess && detail.card.canExportStudyGuide);
    assert.equal(detail.card.studyGuide.example.origin,'authored');
    assert.equal(detail.card.sectionId,entry.sectionId);
    const section = pack.curriculum.sections.find(item => item.sectionId===entry.sectionId);
    const docx = await buildKnowledgeChapterManual(bridge,viewer,{
      kbId:entry.kbId,stage:entry.stage,subjectKey:entry.subjectKey,bookId:entry.bookId,chapterId:section.chapterId,sectionId:entry.sectionId
    });
    const document = new TextDecoder().decode(docx.bytes);
    for (const heading of headings) assert.ok(document.includes(heading),entry.kbId + ' ' + heading);
    assert.match(document,/word\/media\/figure-\d+\.svg/u);
    const decode = value => value.replace(/&(?:amp|lt|gt|quot|apos);/gu, part =>
      ({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'"})[part]);
    const plain = [...document.matchAll(/<w:t(?:\s[^>]*)?>([\s\S]*?)<\/w:t>/gu)]
      .map(item => decode(item[1])).join(' ').replace(/\s+/gu,' ');
    for (const line of detail.card.studyGuide.example.answer.split(/\r?\n/u).filter(value => value.trim())) {
      assert.ok(plain.includes(line.trim().replace(/\s+/gu,' ')),entry.kbId + ' answer paragraph');
    }
    assert.ok(docx.privateFile);
    rows.push({...detail.card,title:detail.card.title});
    documents.add(entry.kbId);
  }
  await viaChromium(catalog,viewer,rows,documents);
  console.log(JSON.stringify({ local, originalKnowledgeCards:kBefore.length, knowledgeCards:current.length,
    questions:qBefore.length, reviewedSections:checkpoint.preparedSections.length,
    checkedInChromium:rows.length, checkedWordFiles:documents.size,
    scopes:rows.map(row => row.stage + '/' + row.subjectKey) },null,2));
} finally {
  if (browser) await browser.close();
  sqlite.close();
}
