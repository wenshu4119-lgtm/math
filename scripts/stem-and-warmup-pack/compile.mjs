import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { FULL_MANUAL_CATALOG } from '../../manual-catalog.mjs';
import { computeSimilarityScore, computeTextHash, computeSemanticSignature } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { warmupQuestions } from './warmups.mjs';

export const packId = 'stem_warmup_v1';
export const warmupTag = 'warmup_prerequisite';
export const foundationTag = 'stem_foundation_60_75';
export const forbidden = '兼' + '职';
const labels = { en: '英语', geo: '地理', phys: '物理', chem: '化学', bio: '生物' };
const choiceLetters = 'ABCD';
const questionTypes = new Set(['选择', '填空', '解答', '实验', '其他']);
const authoredTypes = { 单选题: '选择', 选择题: '选择', 填空题: '填空', 解答题: '解答', 实验题: '实验' };
const physSections = ['考点定位', '破题过程', '规范步骤', '易错预警', '同源变式', '微笔记'];
const blank = /[＿_]{4,}/gu;

export const releaseDir = new URL('./release/', import.meta.url);
export const sqlValue = value => {
  if (value === null) return 'NULL';
  if (typeof value === 'number') return String(value);
  return `'${String(value).replaceAll("'", "''")}'`;
};
const isText = value => typeof value === 'string' && value.trim().length > 0;
const size = value => Array.from(value.trim()).length;

function validateSvg(svg, label) {
  assert.match(svg, /^\s*<svg\b[^>]*\bviewBox=/iu, `${label} 缺少 SVG 视区`);
  assert.match(svg, /<\/svg>\s*$/iu, `${label} SVG 未闭合`);
  assert.doesNotMatch(svg, /<(?:script|foreignObject|iframe|image|use)\b|\son[a-z]+\s*=|\b(?:href|src)\s*=|<!DOCTYPE/iu, `${label} SVG 含不支持的内容`);
}

function textbookLabel(ref, id) {
  assert.equal(ref?.edition, '人教版', `${id} 教材版本`);
  assert.ok(isText(ref.book) && isText(ref.section), `${id} 教材章节目缺失`);
  assert.ok(Number.isInteger(ref.page) && ref.page > 0, `${id} 教材印刷页码缺失`);
  const end = ref.pageEnd ?? ref.page;
  assert.ok(Number.isInteger(end) && end >= ref.page, `${id} 教材印刷页段错误`);
  assert.equal(new URL(ref.sourceUrl).protocol, 'https:', `${id} 教材来源缺失`);
  const pages = end > ref.page ? `${ref.page}–${end}` : ref.page;
  return `${ref.edition}${ref.book} · ${ref.section} · 第 ${pages} 页`;
}

function equationLabel(equation, id) {
  assert.match(equation.text, /→|⇌/u, `${id} 方程式缺反应方向`);
  assert.ok(Object.keys(equation.leftAtoms).length > 0, `${id} 配平记录缺原子计数`);
  assert.deepEqual(equation.leftAtoms, equation.rightAtoms, `${id} 方程式原子不守恒`);
  assert.equal(equation.leftCharge, equation.rightCharge, `${id} 离子方程式电荷不守恒`);
  const atoms = Object.entries(equation.leftAtoms).map(([key, count]) => `${key} ${count}`).join('、');
  return `${equation.text}。两侧原子数均为 ${atoms}，总电荷均为 ${equation.leftCharge}。`;
}

function compileQuestion(item, subject, track, index) {
  const isWarmup = track === warmupTag;
  const code = isWarmup ? 'warm' : 'q';
  const id = `${packId}_${code}_${subject}_${String(index + 1).padStart(3, '0')}`;
  const { nodeId, topic, stem, answer, options, study, figures, stemSvg, equations = [], cloze, textbookRef } = item;
  const questionType = authoredTypes[item.questionType] || item.questionType || (options?.length ? '选择' : '解答');
  const difficulty = item.difficulty || '基础';
  assert.ok(questionTypes.has(questionType), `${id} 题型不符`);
  assert.ok(['基础', '中等'].includes(difficulty), `${id} 难度超出基础抢分范围`);
  const node = FULL_MANUAL_CATALOG.senior[subject].flatNodes.find(entry => entry.nodeId === nodeId);
  assert.ok(node, `${id} 高中目录节点无效 ${nodeId}`);
  assert.ok(isText(stem) && size(stem) >= 18 && isText(answer) && isText(topic), `${id} 题干、答案或考点缺失`);
  assert.ok(Array.isArray(options), `${id} 缺选项字段`);
  if (questionType === '选择') {
    assert.equal(options.length, 4, `${id} 选择题选项数`);
    assert.equal(new Set(options.map(option => option.trim().normalize('NFC'))).size, 4, `${id} 选项重复`);
    assert.ok(options.every(option => isText(option) && !/^[A-D][.．、]\s/.test(option)), `${id} 空选项或重复编号`);
    assert.match(answer, /^[A-D]$/, `${id} 单选答案格式`);
  } else {
    assert.equal(options.length, 0, `${id} 主观题多余选项`);
  }

  assert.ok(isText(item.analysis) && size(item.analysis) >= 24, `${id} 解析不完整`);
  const notes = isWarmup ? [`【前置考点】${topic}`, `【解题说明】${item.analysis}`] : [item.analysis];
  const metadata = {
    ...study,
    pack: packId, track, topic,
    tags: [...new Set([track, ...(item.tags ?? [])])],
    targetNodeId: nodeId,
    ...(isWarmup ? { prerequisiteStage: 'junior' } : { targetScore: [60, 75], scenes: ['senior_full', 'senior_burst'] }),
  };

  if (subject === 'phys' && !isWarmup) {
    assert.deepEqual(study?.sections?.map(section => section.heading), physSections, `${id} 4+2 板块不齐`);
    assert.ok(study.sections.every(section => isText(section.body)), `${id} 4+2 解析内容缺失`);
    assert.ok(Array.isArray(figures) && figures.length > 0, `${id} 缺过程图`);
    for (const figure of figures) {
      assert.ok(isText(figure.alt), `${id} 过程图缺文字描述`);
      validateSvg(figure.svg, id);
    }
    metadata.figures = figures;
    if (stemSvg) validateSvg(stemSvg, id);
  }

  if (subject === 'bio' && !isWarmup) {
    notes.push(`【教材定位】${textbookLabel(textbookRef, id)}`);
    metadata.textbookRef = textbookRef;
  }
  if (subject === 'chem' && !isWarmup) {
    assert.ok(Array.isArray(equations), `${id} 缺方程式校验字段`);
    const checks = equations.map(equation => equationLabel(equation, id));
    if (equations.some(equation => !item.analysis.includes(equation.text))) {
      notes.push('【方程式与守恒校验】' + checks.join('\n'));
    }
    metadata.equations = equations;
  }
  if ((subject === 'chem' || subject === 'bio') && !isWarmup) {
    assert.ok(isText(cloze?.prompt) && Array.isArray(cloze.blanks) && cloze.blanks.length && cloze.blanks.every(isText), `${id} 挖空条缺内容`);
    assert.equal([...cloze.prompt.matchAll(blank)].length, cloze.blanks.length, `${id} 挖空数量与答案不符`);
    notes.push(`【挖空背诵】${cloze.prompt}\n【背诵核对】${cloze.blanks.join('／')}`);
    metadata.cloze = cloze;
  }

  const row = {
    q_id: id,
    stage: 'senior',
    subject_key: subject,
    manual_node_id: nodeId,
    difficulty,
    question_type: questionType,
    stem_text: stem,
    options_json: JSON.stringify(options.map((option, i) => `${choiceLetters[i]}. ${option}`)),
    answer_text: answer,
    analysis_text: notes.join('\n'),
    diagram_svg: stemSvg || '',
    source_file_name: isWarmup ? `初中关联知识前置唤醒·高中${labels[subject]}·原创` : `高中${labels[subject]}60～75分基础抢分·原创`,
    junior_study_json: JSON.stringify(metadata),
    text_hash: computeTextHash(stem),
    semantic_sig: computeSemanticSignature(stem),
    is_variant: 0,
    variant_of_id: null,
    review_status: 'approved',
  };
  assert.ok(!JSON.stringify(row).includes(forbidden), `${id} 含禁用字样`);
  const verdict = validateQuestionQualityGate(row);
  assert.ok(verdict.ok, `${id} 未通过项目题库校验 ${verdict.reasons.join(' / ')}`);
  return row;
}

export async function compile() {
  const [{ physicsQuestions }, { chemistryQuestions }, { biologyQuestions }] = await Promise.all([
    import('./physics.mjs'), import('./chemistry.mjs'), import('./biology.mjs'),
  ]);
  const rows = [];
  for (const [subject, count] of Object.entries({ en: 40, geo: 30, phys: 15, chem: 15 })) {
    const items = warmupQuestions.filter(item => item.subject === subject);
    assert.equal(items.length, count, `${subject} 前置题数量`);
    rows.push(...items.map((item, index) => compileQuestion(item, subject, warmupTag, index)));
  }
  for (const [subject, items] of Object.entries({ phys: physicsQuestions, chem: chemistryQuestions, bio: biologyQuestions })) {
    assert.equal(items.length, 80, `${subject} 基础题数量`);
    rows.push(...items.map((item, index) => compileQuestion(item, subject, foundationTag, index)));
  }
  assert.equal(rows.length, 340);
  for (const key of ['q_id', 'text_hash']) assert.equal(new Set(rows.map(row => row[key])).size, rows.length, `${key} 批内冲突`);
  return rows;
}

export function nearDuplicates(rows, corpus = rows) {
  const sameBatch = rows === corpus;
  return rows.flatMap((row, index) => corpus.slice(sameBatch ? index + 1 : 0)
    .filter(other => row.q_id !== other.q_id && row.subject_key === other.subject_key)
    .flatMap(other => {
      const score = computeSimilarityScore(row.stem_text, other.stem_text);
      return score >= 0.85 ? [{ q_id: row.q_id, other: other.q_id, score, stem: row.stem_text, otherStem: other.stem_text }] : [];
    }));
}

export function summarize(rows) {
  const groups = new Map();
  for (const row of rows) {
    const study = JSON.parse(row.junior_study_json);
    const key = `${study.track}/${row.subject_key}`;
    const group = groups.get(key) ?? {
      track: study.track, subject: row.subject_key, count: 0, nodeIds: new Set(),
      questionTypes: {}, figureCount: 0, stemFigureCount: 0, equationCount: 0, clozeCount: 0, textbookRefCount: 0,
    };
    group.count++;
    group.nodeIds.add(row.manual_node_id);
    group.questionTypes[row.question_type] = (group.questionTypes[row.question_type] ?? 0) + 1;
    group.figureCount += study.figures?.length ?? 0;
    group.stemFigureCount += Number(Boolean(row.diagram_svg));
    group.equationCount += study.equations?.length ?? 0;
    group.clozeCount += Number(Boolean(study.cloze));
    group.textbookRefCount += Number(Boolean(study.textbookRef));
    groups.set(key, group);
  }
  return [...groups.values()].map(({ nodeIds, ...group }) => ({ ...group, nodeCount: nodeIds.size }));
}

export function compileRecitations(rows) {
  const bank = [];
  const presets = [];
  for (const row of rows) {
    const { topic, cloze, textbookRef } = JSON.parse(row.junior_study_json);
    if (!cloze) continue;
    const subject = row.subject_key;
    const id = row.q_id.replace(`${packId}_q_`, `${packId}_recite_`);
    let index = 0;
    const full = cloze.prompt.replace(blank, () => cloze.blanks[index++]);
    const book = textbookRef ? textbookLabel(textbookRef, row.q_id) : '';
    const hash = createHash('sha256').update(full.normalize('NFC').replace(/\s+/gu, '')).digest('hex');
    bank.push({
      item_id: id, subject_key: subject, category: '高中基础抢分', title: topic,
      prompt_text: cloze.prompt, content_text: full, difficulty_tier: row.difficulty, priority_weight: 70,
      manual_node_id: row.manual_node_id, source_q_id: row.q_id, source_type: packId, content_hash: hash,
    });
    presets.push({
      item_id: id, item_code: id, stage: row.stage, subject_key: subject, subject_label: `高考${labels[subject]}`,
      module_key: `${packId}_${subject}`, module_title: '高中基础抢分', title: topic,
      prompt_text: cloze.prompt, rich_text: full, full_text: full, blank_text: cloze.prompt,
      blank_answers_json: JSON.stringify(cloze.blanks.map((answer, i) => ({ no: i + 1, label: topic, answer }))),
      textbook_ref: book, sort_order: Number(row.q_id.slice(-3)), target_band: '60_75', edition_tag: packId,
    });
  }
  assert.equal(bank.length, 160, '挖空条总数不符');
  assert.equal(new Set(bank.map(row => row.content_hash)).size, bank.length, '挖空条内容重复');
  assert.ok(!JSON.stringify({ bank, presets }).includes(forbidden), '挖空条含禁用字样');
  return { bank, presets };
}

function appendRecitationSql(statements, table, rows, invalidKey, sourceCheck) {
  const keys = Object.keys(rows[0]);
  for (let start = 0; start < rows.length; start += 20) {
    const values = rows.slice(start, start + 20).map(row => `  (${keys.map(key => sqlValue(row[key])).join(', ')})`).join(',\n');
    const sameRow = keys.map(key => `r.${key} IS i.${key}`).join(' AND ');
    const select = keys.map(key => key === invalidKey ? `CASE WHEN ${sourceCheck} THEN i.${key} ELSE NULL END` : `i.${key}`).join(', ');
    statements.push(`WITH incoming(${keys.join(', ')}) AS (VALUES\n${values}\n)
INSERT INTO ${table} (${keys.join(', ')})
SELECT ${select} FROM incoming i
WHERE NOT EXISTS (SELECT 1 FROM ${table} r WHERE ${sameRow});`);
  }
}

export function makeImportSql(rows) {
  const keys = Object.keys(rows[0]);
  const statements = [];
  for (let start = 0; start < rows.length; start += 8) {
    const values = rows.slice(start, start + 8).map(row => `  (${keys.map(key => sqlValue(row[key])).join(', ')})`).join(',\n');
    const sameRow = keys.map(key => `q.${key} IS i.${key}`).join(' AND ');
    const selected = keys.map(key => key === 'stage' ? `CASE WHEN n.node_id IS NULL OR EXISTS (
    SELECT 1 FROM question_bank clash WHERE clash.q_id <> i.q_id AND clash.text_hash = i.text_hash
  ) THEN NULL ELSE i.stage END` : `i.${key}`).join(', ');
    statements.push(`WITH incoming(${keys.join(', ')}) AS (VALUES\n${values}\n)
INSERT INTO question_bank (${keys.join(', ')})
SELECT ${selected}
FROM incoming i
LEFT JOIN manual_nodes n ON n.node_id = i.manual_node_id AND n.stage = i.stage AND n.subject_key = i.subject_key
WHERE NOT EXISTS (SELECT 1 FROM question_bank q WHERE ${sameRow});`);
  }
  const { bank, presets } = compileRecitations(rows);
  appendRecitationSql(statements, 'art_recitation_bank', bank, 'source_type', `EXISTS (
    SELECT 1 FROM question_bank q WHERE q.q_id = i.source_q_id AND q.review_status = 'approved'
      AND q.manual_node_id = i.manual_node_id AND q.subject_key = i.subject_key AND q.stage = 'senior')
    AND NOT EXISTS (SELECT 1 FROM art_recitation_bank clash WHERE clash.item_id <> i.item_id
      AND (clash.content_hash = i.content_hash OR clash.content_text = i.content_text))`);
  appendRecitationSql(statements, 'recitation_items', presets, 'edition_tag', `EXISTS (
    SELECT 1 FROM art_recitation_bank r WHERE r.item_id = i.item_id AND r.source_type = i.edition_tag
      AND r.subject_key = i.subject_key AND r.content_text = i.full_text AND r.prompt_text = i.blank_text)`);
  for (const statement of statements) assert.ok(Buffer.byteLength(statement, 'utf8') < 100_000, 'SQL 语句超出 D1 长度限制');
  const sql = statements.join('\n\n') + '\n';
  assert.ok(!sql.includes(forbidden), 'SQL 含禁用字样');
  return sql;
}

export function testImportSql(rows, sql) {
  const db = new DatabaseSync(':memory:');
  const apply = () => {
    db.exec('BEGIN IMMEDIATE');
    try {
      db.exec(sql);
      db.exec('COMMIT');
    } catch (err) {
      db.exec('ROLLBACK');
      throw err;
    }
  };
  try {
    db.exec(readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));
    const insertNode = db.prepare('INSERT INTO manual_nodes (node_id, stage, subject_key, subject_label, node_level, title) VALUES (?, ?, ?, ?, 3, ?)');
    const nodes = new Map(rows.map(row => [row.manual_node_id, row.subject_key]));
    for (const [nodeId, subject] of nodes) {
      const node = FULL_MANUAL_CATALOG.senior[subject].flatNodes.find(entry => entry.nodeId === nodeId);
      insertNode.run(nodeId, node.stage, subject, node.subjectLabel, node.title);
    }
    const expected = Array.from(rows).sort((a, b) => a.q_id.localeCompare(b.q_id));
    const read = db.prepare(`SELECT ${Object.keys(rows[0]).join(', ')} FROM question_bank ORDER BY q_id`);
    const { bank, presets } = compileRecitations(rows);
    for (let repeat = 0; repeat < 2; repeat++) {
      apply();
      assert.deepEqual(read.all().map(row => ({ ...row })), expected);
      for (const [table, items] of [['art_recitation_bank', bank], ['recitation_items', presets]]) {
        const actual = db.prepare(`SELECT ${Object.keys(items[0]).join(', ')} FROM ${table} ORDER BY item_id`).all();
        const sorted = Array.from(items).sort((a, b) => a.item_id.localeCompare(b.item_id));
        assert.deepEqual(actual.map(row => ({ ...row })), sorted);
      }
    }
    db.exec('DELETE FROM recitation_items; DELETE FROM art_recitation_bank');
    db.exec('DELETE FROM question_bank');
    const last = rows.at(-1);
    const colliding = db.prepare(`INSERT INTO question_bank (q_id, stage, subject_key, difficulty, question_type, stem_text, answer_text, analysis_text, text_hash, semantic_sig)
      VALUES ('fixture', 'senior', 'bio', '基础', '解答', ?, '干扰项', '校验用数据', ?, 'fixture')`);
    colliding.run(last.stem_text, last.text_hash);
    assert.throws(apply, /NOT NULL constraint failed/i);
    assert.deepEqual(read.all().map(row => row.q_id), ['fixture']);
    db.exec('DELETE FROM question_bank');
    assert.equal(db.prepare('DELETE FROM manual_nodes WHERE node_id = ?').run(last.manual_node_id).changes, 1);
    assert.throws(apply, /NOT NULL constraint failed/i);
    assert.equal(read.all().length, 0);
  } finally {
    db.close();
  }
}
