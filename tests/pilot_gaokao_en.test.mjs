import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import {
  PILOT_GAOKAO_EN_SET,
  auditPilotQuality,
  scoreTranslationAnswer
} from '../pilot-gaokao-en/index.mjs';
import { buildLesson1HandoutDocx, buildLesson1PreviewModel } from '../pilot-gaokao-en/lesson1-docx.mjs';
import { generatePilotDocxArtifact } from '../pilot-gaokao-en/preview-server.mjs';

test('单套湖北新高考英语样板覆盖完整笔试6大语篇、82.5分与六维词网/长难句/拆解深度', () => {
  const audit = auditPilotQuality(PILOT_GAOKAO_EN_SET);
  assert.equal(audit.writtenPassages, 6);
  assert.equal(audit.readingCount, 2);
  assert.equal(audit.readingQuestionCount, 10);
  assert.equal(audit.readingScore, 25);
  assert.equal(audit.sevenChooseFiveCount, 5);
  assert.equal(audit.sevenChooseFiveScore, 12.5);
  assert.equal(audit.clozeCount, 15);
  assert.equal(audit.clozeScore, 15);
  assert.equal(audit.grammarClozeCount, 10);
  assert.equal(audit.grammarClozeScore, 15);
  assert.equal(audit.writingScore, 15);
  assert.equal(audit.totalWrittenScore, 82.5);

  assert.deepEqual(audit.hollowHits, []);
  assert.deepEqual(audit.missingTextbookRefs, []);
  assert.ok(audit.vocabTotal >= 48, `Expected >= 48 six-dim vocab entries, got ${audit.vocabTotal}`);
  assert.ok(audit.syntaxTotal >= 12, `Expected >= 12 syntax dissections, got ${audit.syntaxTotal}`);

  for (const passage of PILOT_GAOKAO_EN_SET.passages) {
    assert.ok(passage.sentences.length >= 4, `${passage.id} sentences missing`);
    assert.ok(passage.vocabNetwork.length >= 8 && passage.vocabNetwork.length <= 10, `${passage.id} vocab count=${passage.vocabNetwork.length}`);
    for (const v of passage.vocabNetwork) {
      assert.ok(v.polysemyAndPos && v.wordFamily && v.confusable?.pairs && v.confusable?.mnemonic && v.synonyms && v.antonyms && v.collocations);
    }
    assert.ok(passage.syntaxDissections.length >= 2 && passage.syntaxDissections.length <= 3, `${passage.id} syntax count=${passage.syntaxDissections.length}`);
    for (const syn of passage.syntaxDissections) {
      assert.ok(syn.segments.some(s => s.role === 'trunk') && syn.segments.some(s => s.role === 'modifier'));
      assert.ok(syn.gaokaoGrammarPoint && syn.miniDrill?.answer);
    }
  }
});

test('今日英语四项强制过关包结构精确：25核心词 + 10形似派生 + 3英译汉2汉译英 + 40分训练包', () => {
  const dp = PILOT_GAOKAO_EN_SET.dailyPassPack;
  assert.equal(dp.vocabCore25.length, 25);
  assert.equal(dp.confusableDerived10.length, 10);
  assert.equal(dp.translation5.filter(t => t.direction === 'en_to_zh').length, 3);
  assert.equal(dp.translation5.filter(t => t.direction === 'zh_to_en').length, 2);
  assert.equal(dp.dailyScorePack40.totalScore, 40);
  assert.equal(dp.dailyScorePack40.passages.reduce((s, p) => s + p.scoreTotal, 0), 40);

  // Zero-AI translation auto-scoring check
  const sampleTrans = dp.translation5[0];
  const perfect = scoreTranslationAnswer(sampleTrans, sampleTrans.reference);
  assert.equal(perfect.score, sampleTrans.keyPoints.length);
  const partial = scoreTranslationAnswer(sampleTrans, '年鉴和意义');
  assert.equal(partial.score, 2);
});

test('第1课《句子骨架与语法填空抢分》2小时面授讲义（.docx）包含时间轴、双轨SVG图谱与合规称呼', () => {
  const preview = buildLesson1PreviewModel(PILOT_GAOKAO_EN_SET);
  assert.equal(preview.stage1.quizWords15.length, 15);
  assert.equal(preview.stage1.quizSentences3.length, 3);
  assert.equal(preview.stage3.variantAnswers.length, 10);

  const generated = generatePilotDocxArtifact();
  assert.ok(existsSync(generated.outPath));
  const rawBytes = readFileSync(generated.outPath);
  assert.equal(Buffer.from(rawBytes.subarray(0, 4)).toString('hex'), '504b0304');
  const archive = Buffer.from(rawBytes).toString('utf8');
  assert.match(archive, /第 1 课：句子骨架与语法填空抢分/);
  assert.match(archive, /00–20 分钟/);
  assert.match(archive, /20–90 分钟/);
  assert.match(archive, /90–120 分钟/);
  assert.match(archive, /figure-1\.svg/);
  assert.match(archive, /授课老师/);
  assert.doesNotMatch(archive, /\u517c\u804c/);

  const freshDocx = buildLesson1HandoutDocx(PILOT_GAOKAO_EN_SET);
  assert.ok(freshDocx.bytes.byteLength > 20000);
});
