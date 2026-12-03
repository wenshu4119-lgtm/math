import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { findManualNodeById } from '../../manual-catalog.mjs';
import { computeSemanticSignature, computeTextHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';

export const batches = { math: 75, phys: 55, chem: 50 };
export const categories = { xf: '选填压轴', big: '大题压轴' };
export const labels = { math: '初中数学', phys: '初中物理', chem: '初中化学' };
export const series = 'zk_final';
const types = { choice: '选择', blank: '填空', solution: '解答', experiment: '实验' };
const restricted = /(?:\u517c\u804c|\u8bb8\u8001\u5e08)/u;

export function assertPublicCopy(value, id) {
  const text = typeof value === 'string' ? value : JSON.stringify(value);
  assert.doesNotMatch(text.normalize('NFKC').replace(/[\s\u200b-\u200d\ufeff]/gu, ''), restricted, id + ' 含不合规称谓');
}

export async function generateItems() {
  const [{ generateMath }, { generatePhysics }, { generateChemistry }] = await Promise.all([
    import('./math.mjs'), import('./physics.mjs'), import('./chemistry-questions.mjs')
  ]);
  return [...generateMath(), ...generatePhysics(), ...generateChemistry()].sort((a, b) => a.id.localeCompare(b.id));
}

function pythonCommand() {
  if (process.env.JUNIOR_STEM_FINALS_PYTHON) return process.env.JUNIOR_STEM_FINALS_PYTHON;
  if (process.platform === 'win32' && process.env.USERPROFILE) {
    const python = join(process.env.USERPROFILE, '.cache', 'codex-runtimes', 'codex-primary-runtime',
      'dependencies', 'python', 'python.exe');
    if (existsSync(python)) return python;
  }
  return process.platform === 'win32' ? 'python' : 'python3';
}

function proofSections(explanation, subject, id) {
  const headings = /(?:^|\n)\s*(?:【([①②③④][^】]+)】|(?:\*\*)?([①②③④][^\n]*?)(?:[：:](?:\*\*)?|(?:\*\*)?\n))/gu;
  const matches = [...explanation.matchAll(headings)];
  assert.equal(matches.length, 4, id + ' 必须有四个解析板块');
  const sections = matches.map((match, i) => ({
    heading: (match[1] || match[2]).trim(),
    body: explanation.slice(match.index + match[0].length, matches[i + 1]?.index ?? explanation.length).trim()
  }));
  assert.deepEqual(sections.map(section => section.heading[0]), [...'①②③④'], id + ' 解析顺序错误');
  for (const section of sections) assert.ok(section.body.length >= 10, id + ' 解析板块不完整');
  if (subject !== 'chem') {
    const steps = [...sections[2].body.matchAll(/\bStep\s*([123])\b/gi)].map(match => match[1]);
    assert.deepEqual(steps, ['1', '2', '3'], id + ' 缺少三个顺序推导步骤');
    assert.match(sections[2].body, /\*\*[^*\n]+\*\*/u, id + ' 推导缺少加粗关键结论');
    assert.match(sections[3].body, /(?:复盘|迁移)\s*[①1一]/u, id + ' 缺少第 1 条复盘');
    assert.match(sections[3].body, /(?:复盘|迁移)\s*[②2二]/u, id + ' 缺少第 2 条复盘');
  }
  return sections;
}

function choiceData(item) {
  const options = (item.options ?? []).map(option => String(option).trim().replace(/^[A-D][.．、)\s]\s*/u, ''));
  if (item.questionType !== 'choice') {
    assert.equal(options.length, 0, item.id + ' 非选择题含选项');
    return { answer: item.answer, options };
  }
  assert.equal(options.length, 4, item.id + ' 需要四个选项');
  assert.equal(new Set(options).size, 4, item.id + ' 选项重复');
  assert.ok(options.every(Boolean), item.id + ' 存在空选项');
  const answer = /^[A-D]$/u.test(item.answer) ? item.answer : 'ABCD'[options.indexOf(item.answer)];
  assert.ok(answer, item.id + ' 答案与选项未对应');
  return { answer, options: options.map((option, i) => 'ABCD'[i] + '. ' + option) };
}

function mathStudy(item, sections, node) {
  const [hook, model, ladder, pitfalls] = sections;
  const steps = [...ladder.body.matchAll(/\bStep\s*([123])\b[ .、：:)\-]*([\s\S]+?)(?=\bStep\s*[123]\b|$)/gi)]
    .map(match => ({ stepTitle: '推导 ' + match[1], content: match[2].trim().replace(/\*\*/gu, '') }));
  return {
    subject: 'junior_math',
    pack: series,
    primaryNode: { nodeId: item.nodeId, nodeTitle: node.title, chapterTitle: node.chapterTitle },
    dim1_prerequisites: { textbookRef: [node.chapterTitle, node.title].filter(Boolean).join(' · '),
      formulas: [{ name: item.topic, formula: model.body }] },
    dim2_decoding: { items: [{ cue: '题干条件', translation: hook.body }] },
    dim3_motherModel: { modelName: item.topic },
    dim5_standardSolution: { steps, diagramSvg: item.solutionSvg || item.svg, diagramCaption: item.topic },
    dim6_trapsAndChecks: { traps: [pitfalls.body] }
  };
}

function validateItem(item) {
  assert.ok(Object.hasOwn(batches, item.subject) && Object.hasOwn(categories, item.kind), '批次科目或题组无效');
  assert.match(item.id, new RegExp('^' + series + '_' + item.subject + '_' + item.kind + '_[0-9]{3}$'), '题号无效');
  assert.ok(Object.hasOwn(types, item.questionType), item.id + ' 题型无效');
  assert.ok((item.kind === 'xf') === ['choice', 'blank'].includes(item.questionType), item.id + ' 题组与题型不一致');
  for (const key of ['nodeId', 'topic', 'stem', 'answer', 'explanation', 'svg']) {
    assert.equal(typeof item[key], 'string', item.id + ' ' + key + ' 缺失');
    assert.ok(item[key].length && item[key].trim() === item[key], item.id + ' ' + key + ' 内容无效');
  }
  assert.ok(item.topic.length >= 4 && item.stem.length >= 25 && item.explanation.length >= 100,
    item.id + ' 考点、题干或解析不完整');
  assertPublicCopy(item, item.id);
  const node = findManualNodeById(item.nodeId);
  assert.ok(node && node.stage === 'junior' && node.subjectKey === item.subject, item.id + ' 未关联题库可识别的初中节点 ' + item.nodeId);
  if (item.subject === 'math') {
    assert.ok(item.solutionSvg && item.solutionSvg !== item.svg, item.id + ' 缺少独立过程图');
    assert.match(item.solutionSvg, /stroke="#dc2626"[^>]*stroke-dasharray="5,4"|stroke-dasharray="5,4"[^>]*stroke="#dc2626"/u,
      item.id + ' 缺少指定红色虚线');
  }
  const sections = proofSections(item.explanation, item.subject, item.id);
  const { answer, options } = choiceData(item);
  const source = '湖北（武汉）中考' + labels[item.subject] + '原创压轴母题';
  const row = {
    q_id: item.id,
    stage: 'junior',
    subject_key: item.subject,
    manual_node_id: item.nodeId,
    difficulty: 'hard',
    question_type: types[item.questionType],
    stem_text: item.stem,
    options_json: JSON.stringify(options),
    answer_text: answer,
    analysis_text: item.explanation,
    diagram_svg: item.svg,
    image_url: '',
    source_file_name: source,
    source_label: source,
    paper_region: '湖北武汉原创模拟',
    paper_year: '',
    text_hash: computeTextHash(item.stem),
    semantic_sig: computeSemanticSignature(item.stem),
    is_variant: 0,
    review_status: 'approved',
    tags: JSON.stringify(['zhongkao_final_boss', categories[item.kind], item.topic, '湖北中考', '武汉中考']),
    junior_study_json: JSON.stringify({ version: 1, subject: item.subject, pack: series, topic: item.topic,
      sections, diagramSvg: item.solutionSvg || item.svg,
      ...(item.equations?.length ? { equations: item.equations } : {}) }),
    math_study_json: item.subject === 'math' ? JSON.stringify(mathStudy(item, sections, node)) : ''
  };
  assertPublicCopy(row, row.q_id);
  const checks = validateQuestionQualityGate(row);
  assert.ok(checks.ok, row.q_id + ' 通用题库门禁 ' + checks.reasons.join('，'));
  return row;
}

export function compile(items) {
  const ids = new Set();
  const stems = new Set();
  const rows = [];
  const failures = [];
  const groups = Object.fromEntries(Object.keys(batches).flatMap(subject =>
    Object.keys(categories).map(kind => [subject + '/' + kind, { subject, kind, questions: 0, svg: 0, processSvg: 0, topics: {}, nodes: {}, types: {} }])));
  for (const item of items) {
    try {
      assert.ok(!ids.has(item.id), item.id + ' 批内题号重复');
      const row = validateItem(item);
      assert.ok(!stems.has(row.text_hash), item.id + ' 批内题干指纹重复');
      ids.add(item.id);
      stems.add(row.text_hash);
      rows.push(row);
      const statistics = groups[item.subject + '/' + item.kind];
      statistics.questions++;
      statistics.svg++;
      statistics.processSvg += Number(Boolean(item.solutionSvg));
      statistics.topics[item.topic] = (statistics.topics[item.topic] || 0) + 1;
      statistics.nodes[item.nodeId] = (statistics.nodes[item.nodeId] || 0) + 1;
      statistics.types[row.question_type] = (statistics.types[row.question_type] || 0) + 1;
    } catch (error) {
      failures.push({ id: item.id, error: error.message });
    }
  }
  const assets = spawnSync(pythonCommand(), [fileURLToPath(new URL('./asset-gate.py', import.meta.url))],
    { input: JSON.stringify(items), encoding: 'utf8', windowsHide: true, maxBuffer: 4 * 1024 * 1024 });
  assert.ok(!assets.error, '无法启动 SVG 与方程式门禁 ' + assets.error?.message);
  assert.ok(assets.stdout, 'SVG 与方程式门禁未返回结果 ' + assets.stderr);
  const assetGate = JSON.parse(assets.stdout);
  failures.push(...assetGate.errors);
  if (failures.length) throw new Error('入库门禁失败 ' + failures.length + ' 项\n' + JSON.stringify(failures, null, 2));
  for (const { subject, kind, questions } of Object.values(groups)) {
    assert.equal(questions, batches[subject], subject + '/' + kind + ' 数量不符');
    for (let sequence = 1; sequence <= batches[subject]; sequence++) {
      assert.ok(ids.has([series, subject, kind, String(sequence).padStart(3, '0')].join('_')), '批次题号不连续');
    }
  }
  assert.equal(rows.length, 360, '总题数门禁不通过');
  assert.equal(assetGate.svg_valid_count, 360, '360 道题全配图门禁不通过');
  return { rows, assetGate, groups: Object.values(groups) };
}

