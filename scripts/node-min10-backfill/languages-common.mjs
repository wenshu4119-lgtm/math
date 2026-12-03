import assert from 'node:assert/strict';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';

const smartedu = 'https://r3-ndr.ykt.cbern.com.cn/edu_product/esp';
const cnUpper = `${smartedu}/assets/b8e9a3fe-dae7-49c0-86cb-d146f883fd8e.pkg/pdf.pdf`;
const cnLower = `${smartedu}/assets/9085151a-b698-4b28-8c00-2c4aaf0c91ad.pkg/pdf.pdf`;
const enOne = `${smartedu}/assets_document/8e62f140-1990-411e-8831-59a69bb53c1d.pkg/pdf.pdf`;
const enTwo = 'https://sun.bdfz.net/files/pdf/cn-144425f4-87a0-4a3a-82b7-ea7be112856c-52ec9f7b5e7e/52ec9f7b5e7e/%E6%99%AE%E9%80%9A%E9%AB%98%E4%B8%AD%E6%95%99%E7%A7%91%E4%B9%A6%C2%B7%E8%8B%B1%E8%AF%AD%E5%BF%85%E4%BF%AE%20%E7%AC%AC%E4%BA%8C%E5%86%8C%EF%BC%88%E4%BA%BA%E6%95%99%E7%89%88%EF%BC%89.pdf?download=1';
const enThree = `${smartedu}/assets_document/bf54b36f-4c75-4c91-8b9c-53ce15e4f903.pkg/pdf.pdf`;

function ref(edition, volume, url, page, section, offset = 7) {
  return { edition, volume, page, section, source_url: `${url}#page=${page + offset}` };
}

export const cnUp = (page, section) => ref('统编版', '语文必修上册', cnUpper, page, section);
export const cnDown = (page, section) => ref('统编版', '语文必修下册', cnLower, page, section);
export const en1 = (page, section) => ref('人教版', '英语必修第一册', enOne, page, section);
export const en2 = (page, section) => ref('人教版', '英语必修第二册', enTwo, page, section);
export const en3 = (page, section) => ref('人教版', '英语必修第三册', enThree, page, section);

const citation = ({ edition, volume, page, section }) => `${edition}《${volume}》第${page}页·${section}`;
const labels = 'ABCD';
const formatOptions = options => options.map((text, i) => ({ label: labels[i], text }));

export function chinese({ id, difficulty, textbook, material, ask, signal, evidence, scoring, answer, translation = [], options = [], reasons = [] }) {
  const question_type = options.length ? '选择' : '解答';
  const points = scoring.reduce((sum, row) => sum + row[0], 0);
  const optionDiagnostics = reasons.map((why, i) => ({ option: labels[i], correct: labels[i] === answer, why }));
  const translationRows = translation.map(([original, plain, notes]) => ({ original, plain, notes }));
  const chapter = id.split('_')[0];
  const groupLabels = { c10: '文言文阅读', c11: '文言文阅读', c12: '古代诗歌阅读', c15: '文学类文本阅读' };
  const analysis_text = [
    `【教材定位】${citation(textbook)}`,
    `【题型信号】${signal}`,
    `【原文定位】${evidence}`,
    ...(translation.length ? [`【逐句白话直译与实虚词采分】\n${translation.map(([original, plain, notes]) => `${original}\n直译：${plain}\n采分词：${notes}`).join('\n')}`] : []),
    `【三步踩分公式】\n${scoring.map(([n, text], i) => `${i + 1}. ${text}（${n}分）`).join('\n')}`,
    ...optionDiagnostics.map(({ option, why }) => `${option}项：${why}`)
  ].join('\n\n');
  return {
    subject: 'senior_chinese', node_id: `senior_cn_${id}`, difficulty, question_type, textbook,
    stem_text: `${material}\n\n${ask}（${points}分）`, options: formatOptions(options), answer_text: answer, analysis_text,
    cn_study: {
      version: 1,
      textbookTrace: textbook,
      group: { key: groupLabels[chapter] || '语言文字运用', text: material, translation: translationRows },
      question: { points, ask, signal, evidence, scoring: scoring.map(([points, text]) => ({ points, text })), optionDiagnostics }
    }
  };
}

export function english({ id, difficulty, textbook, context = '', sentences, vocabulary, syntax, ask, answer, reasoning, options = [], reasons = [], type = '阅读理解', score = 2.5, writing = false, mask = -1, blank }) {
  const paragraphPairs = sentences.map(([en, zh]) => ({ en, zh }));
  const vocabHandout = vocabulary.map(([word, phoneticPosMeaning, wordFamily, vocabularyPage = textbook, polysemy = '']) => ({
    word, phoneticPosMeaning, wordFamily, etymology: citation(vocabularyPage), polysemy
  }));
  const longSentences = syntax.map(([i, trunk, modifiers, grammarTip]) => ({
    sentence: sentences[i][0], trunk, modifiers, grammarTip, translation: sentences[i][1]
  }));
  const fullTranslation = sentences.map(([en, zh]) => `${en}\n${zh}`).join('\n');
  const diagnoses = reasons.map((reason, index) => `${labels[index]}项：${reason}`).join('\n');
  const essay = sentences.map(([en]) => en).join(' ');
  const analysis_text = [
    `【教材定位】${citation(textbook)}`, `【解题定位】${reasoning}`,
    ...(diagnoses ? [`【逐项辨析】\n${diagnoses}`] : []),
    `【逐句对照精译】\n${fullTranslation}`,
    `【核心词汇与派生】\n${vocabHandout.map(v => `${v.word} ${v.phoneticPosMeaning}；${v.wordFamily}。课内对应：${v.etymology}`).join('\n')}`,
    `【长难句主干解剖】\n${longSentences.map(s => `${s.sentence}\n主干：${s.trunk}。修饰：${s.modifiers}。考点：${s.grammarTip}。`).join('\n')}`
  ].join('\n\n');
  const passage = sentences.map(([en], index) => {
    if (index === mask) return '_____';
    if (blank?.sentence !== index) return en;
    assert.ok(en.includes(blank.from), `${id}: target is missing from its completed sentence`);
    return en.replace(blank.from, `_____ (${blank.cue})`);
  }).join(' ');
  const stem_text = writing ? `${context}\n${ask}（${score}分）` : `${context ? context + '\n' : ''}${passage}\n\n${ask}`;
  return {
    subject: 'senior_english', node_id: `senior_en_${id}`, difficulty, question_type: type, textbook,
    stem_text, options: formatOptions(options), answer_text: writing ? answer || essay : answer, analysis_text,
    en_study: {
      textbookTrace: textbook,
      deepAnalysis: reasoning,
      translation: sentences.map(([, zh]) => zh).join(' '), fullTranslation, paragraphPairs, vocabHandout, longSentences,
      questionAnalyses: [{ no: '1', score, stem: ask, answer: writing ? answer || essay : answer, analysis: reasoning, locate: longSentences[0].sentence, distractors: diagnoses }],
      ...(writing ? { modelEssay: { en: answer || essay, zh: sentences.map(([, zh]) => zh).join(' ') } } : {})
    }
  };
}

export function validateLanguageRows(rows) {
  const seen = new Set();
  for (const row of rows) {
    const english = row.subject === 'senior_english';
    const candidate = { ...row, stage: 'senior', subject_key: english ? 'en' : 'cn', manual_node_id: row.node_id, options_json: JSON.stringify(row.options) };
    const check = validateQuestionQualityGate(candidate);
    assert.equal(check.ok, true, `${row.node_id}: ${check.reasons.join('；')}`);
    assert.ok(!seen.has(row.stem_text), `${row.node_id}: duplicated stem`);
    assert.ok(!/\u517c\u804c/.test(JSON.stringify(row)), `${row.node_id}: forbidden copy`);
    assert.match(row.textbook.source_url, /^https:\/\/.+#page=\d+$/);
    if (english) {
      assert.ok(row.en_study.paragraphPairs.length >= 2 && row.en_study.vocabHandout.length && row.en_study.longSentences.length);
      assert.ok(row.en_study.paragraphPairs.every(p => p.en.trim() && p.zh.trim()));
    }
    if (row.options.length) {
      assert.equal(row.options.length, 4);
      assert.ok(row.options.some(option => option.label === row.answer_text));
    }
    seen.add(row.stem_text);
  }
}
