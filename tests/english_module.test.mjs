import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import { fileURLToPath } from 'node:url';

import {
  FULL_MANUAL_CATALOG,
  getPublicCatalogPayload,
  findManualNodeById,
  resolveSeniorEnglishRelatedNodeIds
} from '../manual-catalog.mjs';
import {
  inspectEnglishListening,
  normalizeEnglishStudyPayload,
  mergeEnglishNoteContent,
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

test('public catalog hides all English listening chapters while quality gate still detects listening', () => {
  const pub = getPublicCatalogPayload();
  for (const stage of ['junior', 'senior']) {
    const en = pub[stage]?.en;
    assert.ok(en, `missing ${stage}.en in public catalog`);
    for (const ch of en.chapters) {
      assert.equal(/听力/.test(ch.title), false, `listening chapter leaked in ${stage}: ${ch.title}`);
      for (const it of ch.items) {
        assert.equal(/听力/.test(it.title), false, `listening item leaked in ${stage}: ${it.title}`);
      }
    }
  }
  assert.ok(FULL_MANUAL_CATALOG.senior.en.chapters.some(c => /听力/.test(c.title)));
  const listeningCheck = inspectEnglishListening({
    stage: 'senior',
    subject_key: 'en',
    manual_node_id: 'senior_en_c26_i1',
    question_type: '选择',
    stem_text: '听下面一段对话，回答第 1 小题。'
  });
  assert.equal(listeningCheck.isListening, true);
});

test('senior English node mapping & virtual overview nodes work without listening', () => {
  const readingNodes = resolveSeniorEnglishRelatedNodeIds('senior_en_c27_i1');
  assert.ok(readingNodes.includes('senior_en_c36_i1'));
  assert.ok(readingNodes.includes('senior_en_c36_i4'));

  const appliedNodes = resolveSeniorEnglishRelatedNodeIds('senior_en_c34_i1');
  assert.ok(appliedNodes.includes('senior_en_c34_i2'));
  assert.ok(appliedNodes.includes('senior_en_c34_i4'));

  const contNodes = resolveSeniorEnglishRelatedNodeIds('senior_en_c34_i6');
  assert.ok(contNodes.includes('senior_en_c34_i6'));

  const allNodes = resolveSeniorEnglishRelatedNodeIds('all_senior_en');
  assert.equal(allNodes.some(id => id.startsWith('senior_en_c26_')), false);
  assert.equal(findManualNodeById('all_senior_en')?.subjectKey, 'en');
  assert.equal(findManualNodeById('senior_en_reading_all')?.subjectKey, 'en');
});

test('all 25 senior English passage groups keep intact passages, 5-dim analysis, and 6-dim vocab', () => {
  const bankPath = path.join(ROOT_DIR, 'output', 'exam-json', 'senior_english_full_bank.json');
  const bank = JSON.parse(fs.readFileSync(bankPath, 'utf8'));
  assert.equal(bank.length, 25);

  const years = new Set(bank.map(r => r.paper_year));
  const regions = new Set(bank.map(r => r.paper_region));
  assert.ok(years.has('2025') && years.has('2024'));
  assert.ok(regions.size >= 3);

  for (const r of bank) {
    assert.equal(inspectEnglishListening(r).isListening, false);
    const gate = validateQuestionQualityGate(r, { requireEnglishEnrichment: true });
    assert.equal(gate.ok, true, `${r.q_id} failed gate: ${gate.reasons.join('; ')}`);

    const s = r.en_study;
    assert.ok(s.meta?.year && s.meta?.paperType && s.meta?.category);
    assert.ok(Array.isArray(s.paragraphPairs) && s.paragraphPairs.length >= 5, `${r.q_id} missing paragraphPairs`);
    assert.ok(s.fullTranslation && s.fullTranslation.length >= 40, `${r.q_id} missing fullTranslation`);
    assert.ok(Array.isArray(s.longSentences) && s.longSentences.length >= 4, `${r.q_id} missing longSentences`);
    assert.ok(Array.isArray(s.vocabHandout) && s.vocabHandout.length >= 5, `${r.q_id} missing vocabHandout`);

    for (const v of s.vocabHandout) {
      assert.ok(v.word && v.phoneticPosMeaning && v.wordFamily && v.etymology && v.synonyms && v.polysemy && v.confusable);
    }

    if (r.question_type === '写作') {
      assert.ok(s.writingAnalysis?.promptBreakdown && s.writingAnalysis?.modelEssay);
      if (/读后续写/.test(s.meta.category)) {
        assert.ok(s.writingAnalysis.continuationLogic?.para1Lead && s.writingAnalysis.continuationLogic?.para2Lead);
      }
    } else {
      assert.ok(Array.isArray(s.questionAnalyses) && s.questionAnalyses.length >= 3, `${r.q_id} must not split passage questions`);
    }
  }
});

test('mergeEnglishNoteContent merges vocab, question, sentence, writing, excerpt & toggle cleanly under one group', () => {
  const sourceMeta = { qId: 'qb_en25_01', year: '2025', paperType: '新课标Ⅰ卷', questionType: '阅读理解A篇' };
  let state = {};

  // 1. Toggle vocab word
  let res = mergeEnglishNoteContent(state, {
    mode: 'toggle',
    unitType: 'vocab',
    unitData: {
      word: 'decarbonize',
      phoneticPosMeaning: '/diːˈkɑːrbənaɪz/ vt. 去碳化',
      wordFamily: 'decarbonization',
      etymology: 'de- + carbon + -ize',
      synonyms: 'cut carbon',
      polysemy: '环保语境高频',
      confusable: 'decentralize'
    },
    sourceMeta
  });
  assert.equal(res.active, true);
  assert.equal(res.content.items.length, 1);
  state = res.content;

  // 2. Toggle question analysis card
  res = mergeEnglishNoteContent(state, {
    mode: 'toggle',
    unitType: 'question',
    unitData: { unitId: 'q_21', no: '21', answer: 'C', locate: '45.1% + 29.4%', analysis: '相加得 74.5%' },
    sourceMeta
  });
  assert.equal(res.active, true);
  assert.equal(res.content.questionItems.length, 1);
  assert.equal(res.content.items.length, 1);
  state = res.content;

  // 3. Toggle long sentence card
  res = mergeEnglishNoteContent(state, {
    mode: 'toggle',
    unitType: 'sentence',
    unitData: { unitId: 'sent_1', no: '③', sentence: 'As the world races...', trunk: 'it faces problems', modifiers: 'As从句+which从句' },
    sourceMeta
  });
  assert.equal(res.active, true);
  assert.equal(res.content.sentenceItems.length, 1);
  state = res.content;

  // 4. Add text selection excerpt (and test duplicate suppression)
  res = mergeEnglishNoteContent(state, {
    mode: 'add',
    unitType: 'excerpt',
    unitData: { unitId: 'ex_1', text: 'be responsible for a large part of emissions', sourceTag: '2025 新课标Ⅰ卷', sectionLabel: '逐题精析' },
    sourceMeta
  });
  assert.equal(res.addedCount, 1);
  assert.equal(res.content.excerptItems.length, 1);
  state = res.content;

  const dupRes = mergeEnglishNoteContent(state, {
    mode: 'add',
    unitType: 'excerpt',
    unitData: { unitId: 'ex_2', text: 'be   responsible for a large part of emissions', sourceTag: '2025 新课标Ⅰ卷' },
    sourceMeta
  });
  assert.equal(dupRes.addedCount, 0);
  assert.equal(dupRes.content.excerptItems.length, 1);

  // 5. Toggle OFF question card -> removes only questionItems[0]
  res = mergeEnglishNoteContent(state, {
    mode: 'toggle',
    unitType: 'question',
    unitData: { unitId: 'q_21', no: '21' }
  });
  assert.equal(res.active, false);
  assert.equal(res.removed, true);
  assert.equal(res.isEmpty, false);
  assert.equal(res.content.questionItems.length, 0);
  assert.equal(res.content.items.length, 1);
  state = res.content;

  // 6. Save all -> merges and marks fullGroupSaved
  res = mergeEnglishNoteContent(state, {
    mode: 'save_all',
    contentJson: {
      items: [
        { word: 'decarbonize', phoneticPosMeaning: '/diːˈkɑːrbənaɪz/ vt. 去碳化' },
        { word: 'renewable', phoneticPosMeaning: '/rɪˈnjuːəbl/ adj. 可再生的' }
      ],
      questionItems: [{ unitId: 'q_21', no: '21', answer: 'C', analysis: '相加得 74.5%' }],
      translation: '完整译文'
    }
  });
  assert.equal(res.content.fullGroupSaved, true);
  assert.equal(res.content.items.length, 2);
  assert.equal(res.content.questionItems.length, 1);
  assert.equal(res.content.excerptItems.length, 1);

  // 7. normalizeEnglishStudyPayload preserves 6-dim & 5-dim fields
  const norm = normalizeEnglishStudyPayload({
    vocabHandout: [{ word: 'test', phoneticPosMeaning: 'n. 测试', etymology: 'root', polysemy: 'secondary' }],
    longSentences: [{ unitId: 's1', sentence: 'Test.' }],
    translation: '测试'
  });
  assert.equal(norm.vocabHandout[0].etymology, 'root');
  assert.equal(norm.vocabHandout[0].polysemy, 'secondary');
  assert.equal(norm.longSentences.length, 1);
});
