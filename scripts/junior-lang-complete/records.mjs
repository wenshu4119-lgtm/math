import assert from 'node:assert/strict';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { getPresetRecitation } from '../../preset-recitation.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { hasProhibited } from './audit.mjs';

export const series = 'junior_lang_complete_v1';
export const tables = { question_bank: 'q_id', recitation_items: 'item_id', knowledge_base: 'kb_id' };
export const subjects = { 语文: 'cn', 英语: 'en' };
const listening = /听力|听说考试|听录音|录音原文|\blistening\s+(?:test|comprehension|practice)\b|\baudio\s+(?:file|track|recording)\b/iu;
const unfinished = /待补充|占位草稿|见上题|\bTBD\b/u;
const blank = /[＿_]{4,}/gu;
const englishNodes = {
  完型填空之记叙文: 2, 完形填空之记叙文: 2, 完型填空之说明文: 3, 完形填空之说明文: 3,
  阅读理解之记叙文: 4, 阅读理解之说明文: 5, 阅读理解之议论文: 6, 阅读理解之应用文: 7,
  短文还原: 4, 语法填空: 9, 综合填空: 9,
  书面表达之看图写话: 10, 书面表达之感谢信: 11, 书面表达之建议信: 12,
  书面表达之申请信: 13, 书面表达之邀请信: 14, 书面表达之演讲稿: 15,
  书面表达之提纲作文: 16, 书面表达之图表作文: 17, 书面表达之图画作文: 18
};
const difficulty = { easy: '基础', medium: '中等', hard: '压轴', 基础: '基础', 中等: '中等', 较难: '压轴', 压轴: '压轴' };
const types = { single: '选择', 选择题: '选择', 选择: '选择', fill: '填空', 填空题: '填空', 填空: '填空',
  subjective: '解答', 解答题: '解答', 解答: '解答', writing: '作文', 作文: '作文' };
const catalog = Object.fromEntries(['cn', 'en'].map(subject => [subject, FULL_MANUAL_CATALOG.junior[subject].flatNodes]));
const text = value => String(value ?? '').trim();

function field(value, label) {
  const normalized = Array.isArray(value) ? value.join('\n').trim() : text(value);
  assert.ok(normalized && !normalized.includes('\0'), `${label} 为空或包含无效字符`);
  return normalized;
}

function id(prefix, subject, source) {
  assert.match(source.key, /^[A-Za-z0-9_-]+$/u, '内容标识只能使用 ASCII 字母、数字、短横或下划线');
  return `${series}_${prefix}_${subject}_${source.key.toLowerCase()}`;
}

function nodeFor(source, subject) {
  const nodes = catalog[subject];
  const mapped = subject === 'en' && (englishNodes[source.topic] || (source.kind === 'writing' ? 16 : null));
  const node = source.nodeId ? nodes.find(item => item.nodeId === source.nodeId)
    : nodes.find(item => item.title === source.topic)
      || (mapped && nodes.find(item => item.nodeId === `junior_en_c20_i${mapped}`));
  assert.ok(node && (subject !== 'en' || !listening.test(node.title)), `${source.key} 未映射对应初中考点 ${source.nodeId || source.topic}`);
  return node.nodeId;
}

function englishStudy(source) {
  const { key, study } = source;
  assert.ok(study && study.translations.length >= 4 && study.translations.every(line => line.original && line.plain), `${key} 逐句精译`);
  assert.ok(study.vocab.length >= 6 && study.vocab.length <= 8, `${key} 核心词数量`);
  assert.equal(new Set(study.vocab.map(item => item.word)).size, study.vocab.length, `${key} 核心词重复`);
  for (const word of study.vocab) {
    assert.ok(word.pos && word.wordFamily && word.confusable && word.meaning
      && /人教版.*[上下]册.*P\d+/u.test(word.textbookRef) && word.sourceUrl.startsWith('https://'), `${key} 词汇溯源 ${word.word}`);
  }
  assert.ok(study.sentences.length >= 2 && study.sentences.every(line => line.original && line.structure && line.plain), `${key} 主干解剖`);
  for (const direction of ['enToCn', 'cnToEn']) {
    assert.equal(study.bilingual[direction].length, 2, `${key} ${direction}`);
    assert.ok(study.bilingual[direction].every(item => item.prompt && item.answer), `${key} ${direction} 练习不完整`);
  }
  if (source.kind === 'writing') {
    assert.equal(source.answer.split(/\n\s*\n/u).length, 3, `${key} 范文段数`);
    assert.match(source.analysis, /三段式/u, `${key} 写作模板`);
  }
  return JSON.stringify({ version: 1, subject: 'en', topic: source.topic, kind: source.kind, ...study });
}

export function questionRow(source) {
  const { key, kind, topic } = source;
  const subject = subjects[source.subject];
  assert.ok(subject, `${key} 学科`);
  const raw = field(source.content, `${key} 题干`);
  const title = field(source.title, `${key} 标题`);
  const stem = raw.split('\n', 1)[0].includes(title) ? raw : `【${title}】\n${raw}`;
  const answer = field(source.answer, `${key} 答案`);
  const analysis = field(source.analysis, `${key} 解析`);
  const optionList = Array.isArray(source.options) ? source.options : Object.values(source.options || {});
  const options = optionList.map((option, index) => `${'ABCDEF'[index]}. ${text(option).replace(/^[A-F][.．、)）]\s*/u, '')}`);
  const type = kind === 'writing' ? '作文' : types[source.type];
  assert.ok(type && difficulty[source.difficulty], `${key} 题型或难度无效`);
  if (type === '选择') {
    assert.ok(options.length === 4 && new Set(options.map(option => option.slice(3))).size === 4 && /^[A-D]$/u.test(answer), `${key} 单选格式`);
  }
  if (subject === 'cn' && /古诗文默写|文言文：|古诗词阅读/u.test(topic)) {
    assert.match(analysis, /逐句|白话|直译/u, `${key} 古诗文逐句直译`);
    assert.match(analysis, /实词|虚词|采分/u, `${key} 古诗文采分点`);
  }
  if (subject === 'cn' && /(?:记叙|说明|议论)文阅读/u.test(topic) && type === '解答') {
    for (const part of ['题型信号', '原文定位', '三步踩分公式']) assert.ok(analysis.includes(part), `${key} 现代文缺少${part}`);
  }
  const label = `湖北中考风格原创·初中${source.subject}`;
  const row = {
    q_id: id('q', subject, source), stage: 'junior', subject_key: subject, manual_node_id: nodeFor(source, subject),
    difficulty: difficulty[source.difficulty], question_type: type, stem_text: stem, options_json: JSON.stringify(options),
    answer_text: answer, analysis_text: analysis, source_file_name: label, paper_region: '湖北原创练习',
    source_label: label, tags: JSON.stringify([series, source.category || kind || type, topic,
      ...(kind === 'restoration' ? ['六选五'] : [])]),
    text_hash: computeTextHash(stem), semantic_sig: computeSemanticSignature(stem), review_status: 'approved',
    en_study_json: subject === 'en' ? englishStudy(source) : '',
    cn_study_json: source.cnStudy ? JSON.stringify(source.cnStudy) : '',
    listening_audio_url: '', listening_script: ''
  };
  const sourceText = JSON.stringify(row);
  assert.ok(!hasProhibited(sourceText) && !unfinished.test(sourceText), `${key} 含禁词或未完成内容`);
  if (subject === 'en') assert.ok(!listening.test(sourceText), `${key} 含英语听力内容`);
  const result = validateQuestionQualityGate(row);
  assert.ok(result.ok, `${key} ${result.reasons.join('；')}`);
  return row;
}

export function recitationRow(source, index) {
  const { key } = source;
  assert.equal(source.subject, '语文', `${key} 默写应为语文`);
  const itemId = id('r', 'cn', source);
  const blankText = field(source.blankText || source.content, `${key} 默写题面`).replace(blank, '________');
  const answer = field(source.answer, `${key} 默写答案`);
  const type = { 'famous-lines': '古诗文名句', 'classical-vocabulary': '文言实词' }[source.type];
  assert.ok(type, `${key} 默写类别`);
  assert.equal([...blankText.matchAll(blank)].length, 1, `${key} 默写空数`);
  assert.ok(!/[＿_]{4,}/u.test(answer), `${key} 默写参考答案仍含空格`);
  const full = blankText.replace('________', () => answer);
  if (source.fullText) assert.equal(full, source.fullText, `${key} 完整默写与挖空不符`);
  const row = {
    item_id: itemId, item_code: itemId, stage: 'junior', subject_key: 'cn', subject_label: '语文',
    module_key: nodeFor(source, 'cn'), module_title: type, title: field(source.title, `${key} 默写标题`),
    prompt_text: field(source.prompt || blankText, `${key} 默写情境`), rich_text: full, full_text: full, blank_text: blankText,
    blank_answers_json: JSON.stringify([{ no: 1, label: type, answer }]),
    textbook_ref: field(source.textbookRef, `${key} 默写教材定位`),
    memory_tip: field(source.memoryTip || source.analysis, `${key} 默写提示`),
    sort_order: index + 1, target_band: 'zhongkao', edition_tag: series
  };
  assert.equal(getPresetRecitation(row)?.answers[0]?.answer, answer, `${key} 预设答案不可读`);
  assert.ok(!hasProhibited(JSON.stringify(row)), `${key} 含禁词`);
  return row;
}

export function knowledgeRow(source) {
  const { key, subject: label } = source;
  const subject = subjects[label];
  assert.ok(subject, `${key} 知识卡学科`);
  const title = field(source.title, `${key} 知识卡标题`);
  const summary = field(source.summary, `${key} 知识卡定义`);
  assert.ok([...summary].length <= 150 && Array.isArray(source.traps) && source.traps.length > 0, `${key} 定义或易错对照无效`);
  assert.match(source.sourceUrl, /^https:\/\//iu, `${key} 官方资料链接`);
  const row = {
    kb_id: id('k', subject, source), subject_key: subject, node_id: nodeFor(source, subject),
    category: field(source.type, `${key} 知识卡类别`), title, plain_definition: summary,
    textbook_ref: field(source.textbookRef, `${key} 知识卡教材定位`),
    formula_or_template: field(source.content, `${key} 知识卡内容`),
    trap_comparison: JSON.stringify(source.traps), svg_diagram: text(source.svgDiagram), source_url: source.sourceUrl
  };
  const body = JSON.stringify(row);
  assert.ok(!hasProhibited(body) && !unfinished.test(body) && (subject !== 'en' || !listening.test(body)), `${key} 知识卡含禁用内容`);
  return row;
}
