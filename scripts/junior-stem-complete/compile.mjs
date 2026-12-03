import assert from 'node:assert/strict';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { buildJuniorMathPractical } from '../../junior-math-practical.mjs';
import { buildJuniorStudyDigest } from '../../junior-study.mjs';
import { getPresetRecitation } from '../../preset-recitation.mjs';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { validateDiagram } from '../art-history-geo-qbank/geo-diagrams.mjs';
import { prohibited } from './audit.mjs';

export const series = 'art_hubei_jun_v1_stem_complete_v1';
export const subjects = { math: { label: '初中数学', count: 200 }, phys: { label: '初中物理', count: 150 },
  chem: { label: '初中化学', count: 150 } };
export const tables = { question_bank: 'q_id', knowledge_base: 'kb_id', recitation_items: 'item_id' };
const knowledgeSvgTags = new Set(['svg', 'title', 'desc', 'g', 'defs', 'marker', 'clipPath', 'path', 'line',
  'polyline', 'polygon', 'rect', 'circle', 'ellipse', 'text', 'tspan']);
const gap = /[＿_]{4,}/gu;
const unavailableText = /待补充|占位草稿|见上题|\bTBD\b/u;

const normalize = value => String(value ?? '').trim();
const compact = value => normalize(value).replace(/\s+/gu, '');
const withoutWrap = value => normalize(value).replace(/^【|】$/gu, '');

const catalog = Object.fromEntries(Object.keys(subjects).map(key => [key,
  new Map(FULL_MANUAL_CATALOG.junior[key].flatNodes.map(node => [node.nodeId, node]))]));

function required(value, label, id, min = 1) {
  assert.ok(typeof value === 'string' && compact(value).length >= min, `${id} 缺少 ${label}`);
  return normalize(value);
}

function checkedId(subject, type, item) {
  assert.match(normalize(item.key), /^[a-z0-9][a-z0-9_\-]{0,69}$/i, `${subject} 编号无效 ${item.key}`);
  return `${series}_${subject}_${type}_${item.key}`;
}

function requireNode(subject, nodeId, id) {
  const node = catalog[subject].get(nodeId);
  assert.ok(node, `${id} 在现有初中目录缺少节点 ${nodeId}`);
  return node;
}

function textbook(value, id) {
  const text = required(value, '册别和页码', id, 8);
  assert.match(text, /人教/u, `${id} 缺人教版版本标记`);
  assert.match(text, /(?:第\s*\d+\s*页|\bp\.?\s*\d+|\d+\s*页)/iu, `${id} 缺有效印刷页码 ${text}`);
  return text;
}

function sourceUrl(value, id) {
  assert.equal(new URL(required(value, '教材来源地址', id)).protocol, 'https:', `${id} 教材链接协议无效`);
  return value;
}

function svgFigure(value, id, knowledge = false) {
  const svg = required(value, '内联 SVG', id, 50);
  assert.doesNotMatch(svg, /\bstyle\s*=|(?:javascript|data):|&(?!amp;|lt;|gt;|quot;|apos;)/iu, `${id} SVG 含不支持的属性或实体`);
  assert.doesNotMatch(svg, /<[^>]*\b(?:NaN|Infinity)\b[^>]*>/u, `${id} SVG 含无效数值`);
  assert.ok(svg.length < 36_000, `${id} SVG 长度超出现有题库图解限制`);
  try {
    validateDiagram(svg);
  } catch (error) {
    throw new Error(`${id} ${error.message}`, { cause: error });
  }
  if (knowledge) {
    const tags = [...svg.matchAll(/<\/?([^\s/>]+)/gu)].map(match => match[1]);
    assert.ok(tags.every(tag => knowledgeSvgTags.has(tag)), `${id} 卡片 SVG 含不支持的标签`);
    const withoutMarkers = svg.replace(/\bmarker-(?:start|mid|end)\s*=\s*(["'])url\(#[A-Za-z_][\w.-]*\)\1/gu, '');
    assert.doesNotMatch(withoutMarkers, /url\s*\(/iu, `${id} 卡片 SVG 含渲染器不支持的引用`);
  }
  return svg;
}

function mathMetadata(item, node, sections, ref, url, svg, topic) {
  const [approach, solution, scoring, traps, shortcut, variant] = sections;
  return {
    subject: 'junior_math', pack: series, sourceUrl: url, sections,
    primaryNode: { nodeId: node.nodeId, nodeTitle: node.title, chapterTitle: node.chapterTitle },
    dim1_prerequisites: { textbookRef: ref, formulas: [{ name: topic, formula: item.formula ?? approach.body }] },
    dim2_decoding: { items: [{ cue: topic, translation: approach.body }] },
    dim3_motherModel: { modelName: topic },
    dim4_multiSolution: { shortcutMethod: { title: shortcut.heading, fastPath: shortcut.body } },
    dim5_standardSolution: { steps: [solution, scoring].map(section => ({ stepTitle: section.heading, content: section.body })), diagramSvg: svg },
    dim6_trapsAndChecks: { traps: [traps.body] },
    dim8_graphAndVariants: { variantQuestion: item.variant ?? { stem: variant.body },
      relatedNodes: [{ nodeId: node.nodeId, relationType: '相关知识点' }] }
  };
}

function question(subject, item) {
  const q_id = checkedId(subject, 'q', item);
  const node = requireNode(subject, item.nodeId, q_id);
  const ref = textbook(item.textbookRef, q_id);
  const url = sourceUrl(item.sourceUrl, q_id);
  const topic = required(item.topic, '考点标签', q_id, 2);
  const stem = required(item.stem, '题干', q_id, 15);
  const answer = required(item.answer, '答案', q_id);
  const difficulty = item.difficulty ?? '中等';
  const type = (item.type ?? '解答').replace(/题$/u, '');
  assert.ok(['基础', '中等', '压轴'].includes(difficulty), `${q_id} 难度无效 ${difficulty}`);
  assert.ok(['选择', '填空', '解答', '实验'].includes(type), `${q_id} 题型无效 ${type}`);
  const options = (item.options ?? []).map((option, index) => `${'ABCD'[index]}. ${normalize(option).replace(/^[A-D][.．、)）]\s*/u, '')}`);
  if (type === '选择') {
    assert.match(answer, /^[A-D]$/u, `${q_id} 选择题答案无效`);
    assert.equal(new Set(options.map(option => option.slice(3))).size, 4, `${q_id} 需要四个不同选项`);
    assert.equal(options.length, 4, `${q_id} 选项数无效`);
  } else {
    assert.equal(options.length, 0, `${q_id} 非选择题不应包含选项`);
  }
  assert.ok(Array.isArray(item.sections) && item.sections.length >= (subject === 'chem' ? 3 : 6), `${q_id} 解析结构缺失`);
  const sections = item.sections.map(({ heading, body, ...rest }) => ({
    heading: required(withoutWrap(heading), '解析标题', q_id, 2), body: required(body, '解析正文', q_id, 5), ...rest
  }));
  assert.equal(new Set(sections.map(section => section.heading)).size, sections.length, `${q_id} 解析标题重复`);
  if (subject !== 'chem') assert.equal(sections.length, 6, `${q_id} 需要六个实战解析环节`);
  if (subject === 'phys' && type === '实验') {
    const analysis = sections.map(section => `${section.heading}${section.body}`).join('\n');
    for (const rubric of [/原理/u, /控制变量|保持.{0,20}(?:不变|相同)/u, /结论|规范话术/u]) {
      assert.match(analysis, rubric, `${q_id} 实验采分字段缺失`);
    }
  }
  const process = item.processSvg ?? item.svg;
  const processSvg = process ? svgFigure(process, q_id) : '';
  const stemSvg = item.stemSvg ? svgFigure(item.stemSvg, `${q_id} 题面`) : '';
  if (subject !== 'chem') assert.ok(processSvg, `${q_id} 缺少过程 SVG`);
  if (subject === 'math' && /^(?:junior_math_pep_c(?:4|5|7|11|12|13|17|18|23|24|27|28|29)_)/u.test(item.nodeId)
    && /辅助线|红色虚线/u.test(processSvg)) {
    assert.match(processSvg, /<[^>]*stroke="(?:#[c-f][\da-f]{5}|red)"[^>]*stroke-dasharray=/iu, `${q_id} 辅助线需要红色虚线`);
  }
  const references = { heading: '人教版教材定位', body: ref };
  const analysis = [...sections, references].map(({ heading, body }) => `【${heading}】\n${body}`).join('\n\n');
  const mathStudy = subject === 'math' ? mathMetadata(item, node, sections, ref, url, processSvg, topic) : null;
  const juniorStudy = { version: 1, pack: series, subject, topic, textbookRef: ref, sourceUrl: url,
    sections: sections.map((section, index) => index ? section : { ...section, body: `${section.body}\n${ref}` }),
    ...(processSvg ? { diagramSvg: processSvg } : {}) };
  const row = {
    q_id, stage: 'junior', subject_key: subject, manual_node_id: item.nodeId,
    difficulty, question_type: type, stem_text: stem, options_json: JSON.stringify(options), answer_text: answer,
    analysis_text: analysis, diagram_svg: stemSvg, source_file_name: `湖北（含武汉）中考原创实战母题·${subjects[subject].label}`,
    paper_region: '湖北（含武汉）原创模拟', junior_study_json: mathStudy ? '' : JSON.stringify(juniorStudy),
    math_study_json: mathStudy ? JSON.stringify(mathStudy) : '', text_hash: computeTextHash(stem),
    semantic_sig: computeSemanticSignature(stem), is_variant: 0, review_status: 'approved'
  };
  const quality = validateQuestionQualityGate(row);
  assert.ok(quality.ok, `${q_id} ${quality.reasons.join('，')}`);
  if (subject === 'math') {
    const digest = buildJuniorMathPractical(row);
    assert.ok(digest?.module3.steps.length && digest.module2.processDiagram.svg, `${q_id} 现有数学解析读取失败`);
  } else {
    const digest = buildJuniorStudyDigest(row);
    assert.equal(digest?.sections.length, sections.length, `${q_id} 现有初中解析读取失败`);
    assert.equal(digest.juniorPracticeSvg || '', processSvg, `${q_id} 过程 SVG 读取失败`);
  }
  return { row, topic, processSvg, stemSvg, model: item.model || topic };
}

function card(subject, item) {
  const kb_id = checkedId(subject, 'k', item);
  requireNode(subject, item.nodeId, kb_id);
  assert.ok(Array.isArray(item.traps) && item.traps.length, `${kb_id} 缺易错对比表`);
  const comparisons = item.traps.map(({ wrong, right, why, trap, correct }) => ({
    trap: required(wrong ?? trap, '错误理解', kb_id, 3), correct: required(right ?? correct, '正确理解', kb_id, 3),
    ...(why ? { why: normalize(why) } : {})
  }));
  const definition = required(item.definition, '大白话概念', kb_id, 8);
  assert.ok(definition.length <= 150, `${kb_id} 概念超过 150 字`);
  return { kb_id, subject_key: subject, node_id: item.nodeId, category: required(item.category, '卡片分类', kb_id, 2),
    title: required(item.title, '卡片标题', kb_id, 2), plain_definition: definition, textbook_ref: textbook(item.textbookRef, kb_id),
    formula_or_template: required(item.template, '口诀、公式或反应模板', kb_id, 5), trap_comparison: JSON.stringify(comparisons),
    svg_diagram: svgFigure(item.svg, kb_id, true), source_url: sourceUrl(item.sourceUrl, kb_id) };
}

function recitation(item, index) {
  const item_id = checkedId('chem', 'r', item);
  const node = requireNode('chem', item.nodeId, item_id);
  const blank = required(item.blank, '挖空条', item_id, 5);
  const moduleTitle = required(item.moduleTitle ?? node.chapterTitle, '模块标题', item_id, 2);
  assert.ok(Array.isArray(item.answers) && item.answers.length, `${item_id} 缺填空答案`);
  const answers = item.answers.map((answer, offset) => ({ no: offset + 1, label: moduleTitle,
    answer: required(typeof answer === 'string' ? answer : answer.answer, '填空答案', item_id) }));
  assert.equal([...blank.matchAll(gap)].length, answers.length, `${item_id} 空格数和答案数不一致`);
  let offset = 0;
  const filled = blank.replace(gap, () => answers[offset++].answer);
  assert.equal(filled, required(item.full, '完整背诵条', item_id, 5), `${item_id} 填空答案无法复原完整文本`);
  const row = { item_id, item_code: item_id, stage: 'junior', subject_key: 'chem', subject_label: '化学',
    module_key: item.nodeId, module_title: moduleTitle, title: required(item.title, '背诵标题', item_id, 2),
    prompt_text: required(item.prompt ?? blank, '挖空提示', item_id, 2), rich_text: item.rich ?? filled, full_text: filled,
    blank_text: blank, blank_answers_json: JSON.stringify(answers), textbook_ref: textbook(item.textbookRef, item_id),
    memory_tip: required(item.memoryTip, '记忆提示', item_id, 4), sort_order: index + 1, target_band: 'zhongkao', edition_tag: series };
  assert.deepEqual(getPresetRecitation(row)?.answers, answers, `${item_id} 现有挖空解析读取失败`);
  return row;
}

function distinct(rows, field, label) {
  const seen = new Map();
  for (const row of rows) {
    const id = row.q_id ?? row.kb_id ?? row.item_id;
    assert.ok(!seen.has(row[field]), `${label} 重复 ${seen.get(row[field])} 和 ${id}`);
    seen.set(row[field], id);
  }
}

export function compile(content, enabledSubjects = Object.keys(subjects)) {
  const rows = { question_bank: [], knowledge_base: [], recitation_items: [] };
  const statistics = {};
  for (const subject of enabledSubjects) {
    const { count } = subjects[subject];
    const data = content[subject];
    assert.equal(data.questions.length, count, `${subject} 题量不符`);
    assert.equal(data.cards.length, 80, `${subject} 知识卡数量不符`);
    const questions = data.questions.map(item => question(subject, item));
    const cards = data.cards.map(item => card(subject, item));
    const recitations = (data.recitations ?? []).map(recitation);
    assert.ok(subject === 'chem' ? recitations.length > 0 : !recitations.length, `${subject} 挖空条数量不符`);
    for (const [list, field, label] of [[questions.map(entry => entry.row), 'text_hash', '题干指纹'],
      [cards, 'title', '卡片标题'], [recitations, 'full_text', '背诵正文']]) distinct(list, field, label);
    rows.question_bank.push(...questions.map(entry => entry.row));
    rows.knowledge_base.push(...cards);
    rows.recitation_items.push(...recitations);
    const processFigures = questions.map(entry => entry.processSvg).filter(Boolean);
    const chapters = ids => new Set(ids.map(id => /^.*?_c(\d+)(?:_|$)/u.exec(id)?.[1])).size;
    statistics[subject] = {
      questions: questions.length, questionProcessSvg: processFigures.length,
      distinctProcessSvg: new Set(processFigures).size, questionStemSvg: questions.filter(entry => entry.stemSvg).length,
      cards: cards.length, cardSvg: cards.filter(entry => entry.svg_diagram).length,
      distinctCardSvg: new Set(cards.map(entry => entry.svg_diagram)).size,
      questionNodes: new Set(questions.map(entry => entry.row.manual_node_id)).size,
      cardNodes: new Set(cards.map(entry => entry.node_id)).size, recitations: recitations.length,
      questionChapters: chapters(questions.map(entry => entry.row.manual_node_id)),
      cardChapters: chapters(cards.map(entry => entry.node_id)),
      byType: Object.fromEntries([...Map.groupBy(questions, entry => entry.row.question_type)].map(([key, list]) => [key, list.length])),
      models: new Set(questions.map(entry => entry.model)).size
    };
  }
  for (const [table, id] of Object.entries(tables)) distinct(rows[table], id, table);
  const payload = JSON.stringify(rows);
  assert.doesNotMatch(payload, prohibited, '本批数据出现禁用字样');
  assert.doesNotMatch(payload, unavailableText, '本批数据存在占位文本');
  return { rows, statistics };
}
