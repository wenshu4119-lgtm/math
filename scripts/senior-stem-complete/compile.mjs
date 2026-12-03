import assert from 'node:assert/strict';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { forbidden } from './audit.mjs';

export const batchId = 'senior_stem_complete_v1';
export const difficultyNames = ['基础', '中等', '压轴'];
export const plans = {
  phys: { name: '物理', difficulties: [90, 72, 18], entry: 'physics' },
  chem: { name: '化学', difficulties: [90, 72, 18], entry: 'chemistry' },
  bio: { name: '生物', difficulties: [100, 80, 20], entry: 'biology' },
};

const gap = /[＿_]{4,}/gu;
const types = new Set(['选择', '填空', '解答', '实验']);
const countChars = value => [...value.trim()].length;
export const chapterOf = nodeId => nodeId.replace(/_i\d+$/, '');

function required(value, field, id, minimum = 1) {
  assert.ok(typeof value === 'string' && countChars(value) >= minimum, `${id} 缺有效${field}`);
  assert.doesNotMatch(value, /[\u0000\u0001-\u0008\u000b\u000c\u000e-\u001f]/u, `${id} ${field}含控制字符`);
  return value.trim();
}

function textbook(value, id) {
  const ref = required(value, '教材页码', id);
  assert.match(ref, /人教版|人民教育出版社/u, `${id} 教材版本缺失`);
  assert.match(ref, /(?:第\s*)?\d+(?:\s*[—–－~～至-]\s*\d+)?\s*页|\b[Pp]\.?\s*\d+/u, `${id} 教材印刷页码缺失`);
  return ref;
}

function nodeFor(value, index, id) {
  const node = index.get(value);
  assert.ok(node, `${id} 无对应高中节点 ${value}`);
  return node;
}

const inlineTags = new Set(['svg', 'title', 'desc', 'g', 'defs', 'marker', 'clipPath', 'mask', 'pattern',
  'line', 'path', 'rect', 'circle', 'ellipse', 'polyline', 'polygon', 'text', 'tspan',
  'linearGradient', 'radialGradient', 'stop']);

export function validateSvg(value, id) {
  const svg = required(value, 'SVG', id);
  assert.match(svg, /^<svg\b[^>]*\bviewBox\s*=.*?>[\s\S]+<\/svg>$/su, `${id} SVG 缺根元素、视区或闭合标记`);
  assert.doesNotMatch(svg, /<\?|<!|\s(?:on[a-z]+|(?:xlink:)?href|src)\s*=|url\s*\(\s*(?!#[\w:.-]+\s*\))/iu, `${id} SVG 引用了可执行或外部内容`);
  const open = [];
  const markup = /<\/?([\w:-]+)(?:\s+[\w:.-]+\s*=\s*(?:"[^"<>]*"|'[^'<>]*'))*\s*\/?>/gu;
  let end = 0;
  for (const match of svg.matchAll(markup)) {
    const [tag, name] = match;
    assert.doesNotMatch(svg.slice(end, match.index), /[<>]/u, `${id} SVG 格式错误`);
    assert.ok(inlineTags.has(name), `${id} SVG 包含不支持的元素 ${name}`);
    if (tag.startsWith('</')) assert.equal(open.pop(), name, `${id} SVG 元素未闭合`);
    else if (tag.endsWith('/>') === false) open.push(name);
    if (name === 'svg' && !tag.startsWith('</')) assert.equal(match.index, 0, `${id} SVG 必须只有一个根元素`);
    end = match.index + tag.length;
  }
  assert.ok(!open.length && end === svg.length, `${id} SVG 元素不完整`);
  assert.doesNotMatch(svg, /&(?!amp;|lt;|gt;|apos;|quot;|#\d+;|#x[\da-f]+;)/iu, `${id} SVG 包含未转义的 &`);
  return svg;
}

function compileQuestion(item, subject, plan, index, nodes) {
  const id = `${batchId}_q_${subject}_${String(index + 1).padStart(3, '0')}`;
  const node = nodeFor(item.nodeId, nodes, id);
  const difficulty = item.difficulty;
  assert.ok(difficultyNames.includes(difficulty), `${id} 难度无效`);
  assert.ok(types.has(item.type), `${id} 题型无效 ${item.type}`);
  const stem = required(item.stem, '题干', id, 16);
  const answer = required(item.answer, '答案', id);
  const analysis = required(item.analysis, '解析', id, 18);
  const ref = textbook(item.textbookRef, id);
  const options = item.options ?? [];
  assert.ok(Array.isArray(options), `${id} 选项格式`);
  assert.equal(options.length, item.type === '选择' ? 4 : 0, `${id} 选项数量`);
  const labels = options.map((option, position) => {
    const letter = 'ABCD'[position];
    const content = required(option, '选项', id).replace(/^[A-D][.．、]\s*/u, '');
    assert.ok(content, `${id} 选项缺正文`);
    return `${letter}. ${content}`;
  });
  assert.equal(new Set(labels.map(label => label.slice(3))).size, labels.length, `${id} 选项重复`);
  if (labels.length) assert.match(answer, /^(?:[A-D]|A?B?C?D?)$/u, `${id} 选择题答案格式`);
  const diagram = item.svg || subject === 'phys' ? validateSvg(item.svg, id) : '';
  const study = item.study ?? {};
  assert.ok(study && typeof study === 'object' && !Array.isArray(study), `${id} 题目结构化信息格式`);
  for (const [figureIndex, figure] of (study.figures ?? []).entries()) {
    validateSvg(figure.svg, `${id} 图${figureIndex + 1}`);
  }
  if (subject === 'phys') {
    const sections = ['考点定位', '破题过程', '规范步骤', '易错预警', '同源变式', '微笔记'];
    const starts = sections.map(heading => analysis.indexOf(`【${heading}】`));
    assert.ok(starts.every((start, index) => start >= 0 && (index === 0 || start > starts[index - 1])), `${id} 缺完整且顺序正确的 4+2 解析`);
    assert.match(analysis, /实验原理采分点/u, `${id} 缺实验原理采分点`);
    assert.match(analysis, /误差分析采分点/u, `${id} 缺误差分析采分点`);
  }
  if (subject === 'chem') assert.match(analysis, /突破口.*推断链/u, `${id} 缺特征推断链`);
  const tags = [batchId, 'senior_full', 'senior_burst', 'hubei_aligned'];
  const row = {
    q_id: id, stage: 'senior', subject_key: subject, manual_node_id: node.nodeId,
    difficulty, question_type: item.type, stem_text: stem, options_json: JSON.stringify(labels),
    answer_text: answer,
    analysis_text: analysis.includes(ref) ? analysis : `${analysis}\n【教材定位】${ref}`,
    diagram_svg: diagram,
    source_file_name: `湖北新高考适配·高中${plan.name}原创母题`,
    source_label: '湖北新高考适配·原创', tags: JSON.stringify(tags),
    junior_study_json: JSON.stringify({ ...study, pack: batchId, tags, textbookRef: ref, targetNodeId: node.nodeId }),
    text_hash: computeTextHash(stem), semantic_sig: computeSemanticSignature(stem),
    is_variant: 0, variant_of_id: null, review_status: 'approved',
  };
  const verdict = validateQuestionQualityGate(row);
  assert.ok(verdict.ok, `${id} 题库校验未通过：${verdict.reasons.join('／')}`);
  return row;
}

function compileCard(item, subject, index, nodes) {
  const id = `${batchId}_kb_${subject}_${String(index + 1).padStart(3, '0')}`;
  const node = nodeFor(item.nodeId, nodes, id);
  const definition = required(item.definition, '秒懂定义', id, 12);
  assert.ok(countChars(definition) <= 150, `${id} 定义超过 150 字`);
  assert.ok(Array.isArray(item.traps) && item.traps.length, `${id} 缺陷阱对比`);
  const comparisons = item.traps.map(pair => {
    const correct = required(pair.correct, '正确理解', id);
    const trap = required(pair.wrong, '错误陷阱', id);
    assert.notEqual(correct, trap, `${id} 对照内容相同`);
    return { correct, trap };
  });
  const source = new URL(required(item.sourceUrl, '教材来源网址', id));
  assert.equal(source.protocol, 'https:', `${id} 教材来源需要 HTTPS`);
  return {
    kb_id: id, subject_key: subject, node_id: node.nodeId, category: required(item.category, '知识分类', id),
    title: required(item.title, '卡片标题', id), plain_definition: definition,
    textbook_ref: textbook(item.textbookRef, id), formula_or_template: required(item.formula, '核心公式或模板', id),
    trap_comparison: JSON.stringify(comparisons), svg_diagram: validateSvg(item.svg, id), source_url: source.href,
  };
}

function compileRecitation(item, subject, plan, index, nodes, questions) {
  const id = `${batchId}_rec_${subject}_${String(index + 1).padStart(3, '0')}`;
  const node = nodeFor(item.nodeId, nodes, id);
  const title = required(item.title, '背诵标题', id);
  const blank = required(item.blank, '挖空文本', id);
  assert.ok(Array.isArray(item.answers) && item.answers.length, `${id} 缺挖空答案`);
  const answers = item.answers.map((answer, i) => ({ no: i + 1, label: title, answer: required(answer, '挖空答案', id) }));
  assert.equal([...blank.matchAll(gap)].length, answers.length, `${id} 挖空数量与答案不符`);
  let place = 0;
  const full = blank.replace(gap, () => answers[place++].answer);
  assert.equal(required(item.full, '完整背诵文本', id), full, `${id} 回填结果与原文不符`);
  if (item.questionIndex != null) {
    const question = questions[item.questionIndex];
    assert.ok(question, `${id} 关联题不存在`);
    assert.equal(chapterOf(question.manual_node_id), node.chapterId, `${id} 关联题章节不一致`);
    const data = JSON.parse(question.junior_study_json);
    data.recitationIds = [...(data.recitationIds ?? []), id];
    question.junior_study_json = JSON.stringify(data);
  }
  return {
    item_id: id, item_code: id, stage: 'senior', subject_key: subject, subject_label: `高考${plan.name}`,
    module_key: node.chapterId, module_title: node.chapterTitle, title,
    prompt_text: required(item.prompt ?? blank, '背诵提示', id), rich_text: full, full_text: full, blank_text: blank,
    blank_answers_json: JSON.stringify(answers), textbook_ref: textbook(item.textbookRef, id),
    memory_tip: required(item.tip, '背诵提示', id), sort_order: index + 1, target_band: 'senior_full', edition_tag: batchId,
  };
}

export function compileSubject(subject, content) {
  const plan = plans[subject];
  assert.ok(plan && content, `缺少学科数据 ${subject}`);
  const catalog = FULL_MANUAL_CATALOG.senior[subject];
  const nodes = new Map(catalog.flatNodes.map(node => [node.nodeId, node]));
  const questions = content.questions.map((item, index) => compileQuestion(item, subject, plan, index, nodes));
  const cards = content.cards.map((item, index) => compileCard(item, subject, index, nodes));
  const recitations = (content.recitations ?? []).map((item, index) => compileRecitation(item, subject, plan, index, nodes, questions));
  assert.deepEqual(difficultyNames.map(level => questions.filter(row => row.difficulty === level).length), plan.difficulties, `${subject} 难度配额不符`);
  assert.equal(questions.length, plan.difficulties.reduce((a, b) => a + b), `${subject} 题量不符`);
  assert.equal(cards.length, 80, `${subject} 知识卡数量不符`);
  assert.equal(new Set(questions.map(row => row.text_hash)).size, questions.length, `${subject} 批内题干重复`);
  assert.equal(new Set(cards.map(row => row.title)).size, cards.length, `${subject} 批内知识卡标题重复`);
  assert.equal(new Set(cards.map(row => `${row.plain_definition}\n${row.formula_or_template}`)).size, cards.length, `${subject} 批内知识卡内容重复`);
  assert.equal(new Set(recitations.map(row => row.full_text)).size, recitations.length, `${subject} 批内挖空正文重复`);
  if (subject !== 'phys') assert.ok(recitations.length, `${subject} 缺配套背诵条`);
  if (subject === 'chem') {
    const practice = new Set(recitations.map(row => row.full_text));
    const used = new Set();
    for (const row of questions) {
      const { equations } = JSON.parse(row.junior_study_json);
      for (const equation of equations) {
        assert.ok(row.analysis_text.includes(equation.text) && practice.has(equation.text), `${row.q_id} 方程式缺解析或配套挖空条`);
        used.add(equation.text);
      }
    }
    assert.equal(used.size, practice.size, '化学挖空条含未关联题目的方程式');
    for (const card of cards) {
      for (const line of card.formula_or_template.split('\n')) {
        if (line.includes('──[')) assert.ok(used.has(line), `${card.kb_id} 卡片方程式未与验证记录对应`);
      }
    }
  }
  for (const [collection, key, label] of [[questions, 'manual_node_id', '题库'], [cards, 'node_id', '知识卡']]) {
    const covered = new Set(collection.map(row => chapterOf(row[key])));
    const missing = catalog.chapters.filter(chapter => !covered.has(chapter.chapterId));
    assert.deepEqual(missing.map(chapter => chapter.chapterTitle ?? chapter.title), [], `${subject} ${label}缺少章节`);
  }
  const serialized = JSON.stringify({ questions, cards, recitations });
  assert.ok(!serialized.includes(forbidden), `${subject} 本批内容含禁用字样`);
  return { questions, cards, recitations };
}

export async function compile() {
  const groups = await Promise.all(Object.entries(plans).map(async ([subject, { entry }]) => {
    const module = await import(`./${entry}.mjs`);
    return compileSubject(subject, module[entry]);
  }));
  const data = Object.fromEntries(['questions', 'cards', 'recitations'].map(key => [key, groups.flatMap(group => group[key])]));
  assert.equal(new Set(data.questions.map(row => row.text_hash)).size, data.questions.length, '不同学科发现重复题干');
  return data;
}
