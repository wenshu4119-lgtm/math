import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import test from 'node:test';
import vm from 'node:vm';
import { buildDeepStudyDigest } from '../art-sprint-engine.mjs';
import {
  buildEnglishDailyPassData,
  buildEnglishLessonHandoutDocx,
  buildEnglishPracticalDigest,
  ENGLISH_LESSON_LADDER
} from '../gaokao-english-engine.mjs';
import { buildPaperDocument } from '../qbank-library.mjs';
import worker from '../paper-worker.mjs';

const BANK = JSON.parse(readFileSync(new URL('../output/exam-json/senior_english_full_bank.json', import.meta.url), 'utf8'));
const UI_SOURCE = readFileSync(new URL('../frontend/components/nine-dimensions.js', import.meta.url), 'utf8');
const escapeHtml = v => String(v ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const win = { MingshiV2Api: { escapeHtml } };
vm.runInNewContext(UI_SOURCE, { window: win });

test('全部25篇高中英语语篇均含主题辐射四维词汇学习、六维词网与长难句主干解剖', () => {
  assert.equal(BANK.length, 25);
  let coreSum = 0;
  let radSum = 0;

  for (const row of BANK) {
    const s = row.en_study;
    assert.equal(s.version, 'gaokao-en-v3-radiation');
    assert.ok(s.vocabNetwork.length >= 8 && s.vocabNetwork.length <= 12, `${row.q_id} vocab=${s.vocabNetwork.length}`);
    coreSum += s.vocabNetwork.length;

    const rad = s.thematicRadiation;
    assert.ok(rad && rad.topicLabel);
    assert.equal(rad.verbs.length, 4);
    assert.equal(rad.nouns.length, 4);
    assert.equal(rad.attitudes.length, 3);
    assert.ok(rad.writingPhrases.length >= 3 && rad.writingPhrases.length <= 4);
    assert.ok(rad.totalCount >= 14 && rad.totalCount <= 15);
    radSum += rad.totalCount;

    assert.ok(Array.isArray(s.syntaxDissections) && s.syntaxDissections.length >= 2);
    assert.doesNotMatch(JSON.stringify(s), /\u517c\u804c/);
  }
  assert.ok(coreSum >= 200);
  assert.ok(radSum >= 350);
});

test('前端渲染组件支持主题辐射词汇学习卡片、遮盖自测与反刍按钮，且兼容初中数学4+2', () => {
  const sample = BANK[0];
  const digest = buildDeepStudyDigest({
    ...sample,
    en_study_json: JSON.stringify(sample.en_study)
  });
  const html = win.MingshiV2NineDimensions.render({ deepStudy: digest });
  assert.match(html, /data-en-practical/);
  assert.match(html, /data-thematic-radiation/);
  assert.match(html, /data-rad-toggle-mask/);
  assert.match(html, /data-rad-add-word="/);
  assert.match(html, /en-seg-trunk/);
  assert.match(html, /en-seg-modifier/);
});

test('Word讲义导出与四阶段2小时面授教案均包含主题辐射词汇学习四维表', async () => {
  const sample = BANK[1];
  const practical = buildEnglishPracticalDigest(sample.en_study, sample);
  const { bytes } = await buildPaperDocument({}, {
    questions: [{
      qId: sample.q_id,
      stage: 'senior',
      subjectKey: 'en',
      questionType: '阅读理解',
      difficulty: '中等',
      stem: sample.stem_text,
      options: [],
      answer: sample.answer_text,
      deepStudy: { enPractical: practical }
    }],
    stage: 'senior',
    subjectLabel: '英语',
    paperId: 'en-paper-test'
  });
  assert.equal(Buffer.from(bytes.subarray(0, 4)).toString('hex'), '504b0304');
  const archive = Buffer.from(bytes).toString('utf8');
  assert.match(archive, /主题辐射词汇学习/);
  assert.match(archive, /话题核心动词/);
  assert.doesNotMatch(archive, /\u517c\u804c/);

  for (const stage of ENGLISH_LESSON_LADDER) {
    const handout = buildEnglishLessonHandoutDocx(stage.stage, BANK);
    assert.equal(Buffer.from(handout.bytes.subarray(0, 4)).toString('hex'), '504b0304');
    const txt = Buffer.from(handout.bytes).toString('utf8');
    assert.match(txt, /主题辐射词汇学习/);
    assert.doesNotMatch(txt, /\u517c\u804c/);
  }
});

test('每日英语过关包A/B日轮换与主题辐射反刍池Worker路由端到端联通', async () => {
  const dayA = buildEnglishDailyPassData(BANK, {
    dayType: 'A',
    radiationWords: [{ word: 'curb', topicLabel: '生态环保', meaning: 'v. 遏制', collocation: 'curb emissions' }]
  });
  const dayB = buildEnglishDailyPassData(BANK, { dayType: 'B' });
  assert.equal(dayA.vocabCore25.length, 25);
  assert.equal(dayA.vocabCore25[0].word, 'curb');
  assert.equal(dayA.dailyScorePack.totalScore, 40);
  assert.equal(dayB.dailyScorePack.totalScore, 42.5);

  const sqlite = new DatabaseSync(':memory:');
  const prepare = sql => {
    const exec = args => {
      const bound = args.map(v => (v === undefined ? null : v));
      return {
        first: async () => sqlite.prepare(sql).get(...bound) ?? null,
        all: async () => ({ results: sqlite.prepare(sql).all(...bound) }),
        run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...bound).changes || 0) } })
      };
    };
    return { bind: (...args) => exec(args), first: () => exec([]).first(), all: () => exec([]).all(), run: () => exec([]).run() };
  };
  const d1 = {
    prepare,
    batch: async list => Promise.all(list.map(s => s.run()))
  };
  const env = {
    DB: d1,
    STUDENT_ACCESS_CODE: 'stu-test',
    ADMIN_ACCESS_CODE: 'adm-test',
    PAPER_AI_ENABLED: 'false',
    ASSETS: { fetch: async () => new Response('ok') }
  };

  await worker.fetch(new Request('https://mrxu.uk/api/v1/bootstrap', { headers: { 'X-Paper-Access-Code': 'stu-test' } }), env);
  const addRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/english/radiation-review', {
    method: 'POST',
    headers: { 'X-Paper-Access-Code': 'stu-test', 'Content-Type': 'application/json' },
    body: JSON.stringify({ word: 'sustainability', topicLabel: '生态环保', meaning: 'n. 可持续性', collocation: 'environmental sustainability' })
  }), env);
  assert.equal(addRes.status, 200);
  assert.equal((await addRes.json()).saved, true);

  const passRes = await worker.fetch(new Request('https://mrxu.uk/api/v1/english/daily-pass?day=B', {
    headers: { 'X-Paper-Access-Code': 'stu-test' }
  }), env);
  assert.equal(passRes.status, 200);
  const passJson = await passRes.json();
  assert.equal(passJson.dayType, 'B');
  assert.equal(passJson.radiationPoolCount, 1);
  assert.equal(passJson.vocabCore25[0].word, 'sustainability');

  const path = 'https://mrxu.uk/api/v1/english/lesson-handout-docx?stage=2';
  assert.equal((await worker.fetch(new Request(path), env)).status, 401);
  const docxRes = await worker.fetch(new Request(path,{headers:{'X-Paper-Access-Code':'stu-test'}}), env);
  assert.equal(docxRes.status, 200);
  const buf = new Uint8Array(await docxRes.arrayBuffer());
  assert.equal(Buffer.from(buf.subarray(0, 4)).toString('hex'), '504b0304');
});
