import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { pathToFileURL } from 'node:url';
import { findManualNodeById } from '../../manual-catalog.mjs';
import {
  computeSemanticSignature, computeTextHash, normalizeFullTextForHash,
} from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';

export const pack = 'art_foundation_pack';
export const prefix = pack + '_v1_';
export const expectedCounts = { math: 80, en: 60, cn: 60, hist: 60, politics: 50, geo: 50 };
export const sourceFiles = { math: 'math', en: 'english', cn: 'chinese', hist: 'history', politics: 'politics', geo: 'geography' };
export const typeLabels = { single: '选择', fill: '填空', written: '解答' };
export const release = new URL('./release/', import.meta.url);
export const banned = String.fromCodePoint(0x517c, 0x804c);
const headings = ['考点定位', '破题过程', '规范步骤', '易错预警', '同源变式', '微笔记'];
const svgSubjects = new Set(['math', 'geo']);
const sourceName = '艺考文化课·前3周低起点保底60%基础题专项训练包';

export const metadataSchema = `CREATE TABLE IF NOT EXISTS art_foundation_pack_items (
  q_id TEXT NOT NULL PRIMARY KEY REFERENCES question_bank(q_id) ON DELETE CASCADE,
  node_id TEXT NOT NULL REFERENCES manual_nodes(node_id) ON DELETE CASCADE,
  tags TEXT NOT NULL CHECK (json_valid(tags) AND json_type(tags) = 'array' AND json_extract(tags, '$[0]') IS 'art_foundation_pack'),
  week INTEGER NOT NULL CHECK (week BETWEEN 1 AND 3),
  topic TEXT NOT NULL CHECK (length(trim(topic)) >= 2),
  process_svg TEXT NOT NULL DEFAULT ''
);`;

function verifySvg(svg, id) {
  assert.ok(typeof svg === 'string' && svg.startsWith('<svg ') && svg.endsWith('</svg>'), id + ' SVG root');
  assert.match(svg, /xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, id + ' SVG namespace');
  assert.match(svg, /viewBox="0 0 [1-9]\d* [1-9]\d*"/, id + ' SVG viewBox');
  assert.match(svg, /<(?:text|tspan)\b/, id + ' SVG process labels');
  assert.doesNotMatch(svg, /<(?:script|style|foreignObject|image|a)\b|\b(?:on[a-z]+|(?:xlink:)?href)\s*=|<!|<\?/i,
    id + ' SVG contains externally sourced or active content');
  const tags = [];
  for (const match of svg.matchAll(/<(\/?)([A-Za-z][\w:-]*)\b[^>]*?(\/?)>/g)) {
    if (match[1]) assert.equal(tags.pop(), match[2], id + ' SVG closing tag');
    else if (!match[3]) tags.push(match[2]);
  }
  assert.equal(tags.length, 0, id + ' unclosed SVG tags');
  assert.doesNotMatch(svg, /&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[\da-f]+;)/i, id + ' SVG entity');
}

function compileQuestion(source, subject, sequence) {
  const id = prefix + subject + '_' + String(sequence).padStart(3, '0');
  const { nodeId, type, stem, options, answer, explanation, svg, week, topic } = source;
  const actualNode = findManualNodeById(nodeId);
  assert.equal(actualNode?.stage, 'senior', id + ' canonical stage: ' + nodeId);
  assert.equal(actualNode?.subjectKey, subject, id + ' canonical subject: ' + nodeId);
  assert.ok(Object.hasOwn(typeLabels, type), id + ' question type');
  assert.ok([1, 2, 3].includes(week), id + ' week');
  assert.ok(typeof topic === 'string' && topic.trim().length >= 2, id + ' topic');
  assert.ok(typeof stem === 'string' && normalizeFullTextForHash(stem).length >= 12, id + ' stem length');
  assert.ok(typeof answer === 'string' && answer.trim().length > 0, id + ' answer');
  const optionList = options || [];
  if (type === 'single') {
    assert.equal(optionList.length, 4, id + ' four options');
    assert.equal(new Set(optionList.map((value) => value.trim().toLowerCase())).size, 4, id + ' distinct options');
    assert.ok(optionList.every((value) => value.trim()), id + ' nonempty options');
    assert.match(answer, /^[A-D]$/, id + ' option answer');
  } else {
    assert.equal(optionList.length, 0, id + ' non-choice options');
  }
  if (svgSubjects.has(subject)) verifySvg(svg, id);
  if (subject === 'math' || Array.isArray(explanation)) {
    assert.ok(Array.isArray(explanation) && explanation.length === 6, id + ' six explanation sections');
    assert.ok(explanation.every((section) => typeof section === 'string' && section.trim().length >= 6), id + ' section length');
    assert.equal(new Set(explanation).size, 6, id + ' distinct explanation sections');
  } else {
    assert.ok(typeof explanation === 'string' && explanation.trim().length >= 18, id + ' explanation length');
  }
  const analysis = Array.isArray(explanation)
    ? explanation.map((section, index) => '【' + headings[index] + '】' + section.trim()).join('\n')
    : explanation.trim();
  const question = {
    q_id: id, stage: 'senior', subject_key: subject, manual_node_id: nodeId, difficulty: 'foundation',
    question_type: typeLabels[type], stem_text: stem.trim(),
    options_json: JSON.stringify(optionList.map((value, index) => 'ABCD'[index] + '. ' + value.trim())),
    answer_text: answer.trim(), analysis_text: analysis, source_file_name: sourceName,
    text_hash: computeTextHash(stem), semantic_sig: computeSemanticSignature(stem), review_status: 'approved',
  };
  const item = { q_id: id, node_id: nodeId, tags: JSON.stringify([pack]), week, topic: topic.trim(), process_svg: svg || '' };
  assert.ok(!JSON.stringify([question, item]).includes(banned), id + ' forbidden terminology');
  assert.doesNotMatch(JSON.stringify([question, item]), /[\u0000\uFFFD]/u, id + ' invalid text encoding');
  if (subject === 'en') {
    assert.doesNotMatch(stem, /听力|听录音|播放音频|listen(?:ing)? to the (?:audio|recording)/i, id + ' listening content');
  }
  const gate = validateQuestionQualityGate(question);
  assert.ok(gate.ok, id + ' project quality gate: ' + gate.reasons.join(' / ') + '\n' + question.stem_text);
  return { question, item };
}

export function compileSubject(subject, source) {
  assert.equal(source.length, expectedCounts[subject], subject + ' source count');
  const ordered = [...source].sort((a, b) => a.week - b.week);
  const rows = ordered.map((entry, index) => compileQuestion(entry, subject, index + 1));
  const weeks = [1, 2, 3].map((week) => rows.filter((row) => row.item.week === week).length);
  assert.ok(weeks.every((count) => count > 0), subject + ' has coverage in each week');
  return rows;
}

export function verifyUniqueness(rows) {
  for (const key of ['q_id', 'text_hash', 'semantic_sig']) {
    const seen = new Map();
    for (const { question } of rows) {
      const clash = seen.get(question[key]);
      assert.ok(!clash, `${key} collision: ${clash?.q_id} / ${question.q_id}\n${clash?.stem_text}\n${question.stem_text}`);
      seen.set(question[key], question);
    }
  }
  const svgs = rows.map(({ item }) => item.process_svg).filter(Boolean);
  assert.equal(new Set(svgs).size, svgs.length, 'each process graphic is specific to one question');
}

export async function compilePack(subjects = Object.keys(sourceFiles)) {
  const grouped = await Promise.all(subjects.map(async (subject) => {
    const file = sourceFiles[subject];
    assert.ok(file, 'unknown subject: ' + subject);
    const module = await import('./' + file + '.mjs');
    return compileSubject(subject, module[file]);
  }));
  const rows = grouped.flat();
  verifyUniqueness(rows);
  return rows;
}

export function summarize(rows) {
  return Object.fromEntries(Object.keys(expectedCounts).map((subject) => {
    const entries = rows.filter(({ question }) => question.subject_key === subject);
    const weeks = [1, 2, 3].map((week) => entries.filter(({ item }) => item.week === week).length);
    const types = Object.fromEntries(Object.values(typeLabels).map((type) =>
      [type, entries.filter(({ question }) => question.question_type === type).length]));
    return [subject, {
      total: entries.length, weeks, types, nodes: new Set(entries.map(({ item }) => item.node_id)).size,
      svgs: entries.filter(({ item }) => item.process_svg).length,
    }];
  }));
}

export function sql(value) {
  return typeof value === 'number' ? String(value) : "'" + value.replaceAll("'", "''") + "'";
}

function matches(alias, columns) {
  return Object.entries(columns).map(([key, value]) => alias + '.' + key + ' = ' + sql(value)).join(' AND ');
}

export function importSql(rows) {
  const statements = [metadataSchema];
  const selectedIds = rows.map(({ question }) => sql(question.q_id)).join(', ');
  statements.push(`SELECT CASE WHEN EXISTS (SELECT 1 FROM question_bank
  WHERE q_id GLOB '${prefix}*' AND q_id NOT IN (${selectedIds}))
OR EXISTS (SELECT 1 FROM art_foundation_pack_items
  WHERE q_id GLOB '${prefix}*' AND q_id NOT IN (${selectedIds}))
THEN abs(-9223372036854775808) END;`);
  // Check exact collisions in groups so D1 scans legacy semantic signatures once per group.
  for (let start = 0; start < rows.length; start += 40) {
    const group = rows.slice(start, start + 40).map(({ question }) => question);
    const ids = group.map((q) => sql(q.q_id)).join(', ');
    const hashes = group.map((q) => sql(q.text_hash)).join(', ');
    const signatures = group.map((q) => sql(q.semantic_sig)).join(', ');
    statements.push(`SELECT CASE WHEN EXISTS (SELECT 1 FROM question_bank
  WHERE q_id NOT IN (${ids}) AND (text_hash IN (${hashes}) OR semantic_sig IN (${signatures})))
THEN abs(-9223372036854775808) END;`);
  }
  for (const { question: q, item: metadata } of rows) {
    const questionFields = Object.keys(q).join(', ');
    const questionValues = Object.values(q).map(sql).join(', ');
    const metadataFields = Object.keys(metadata).join(', ');
    const metadataValues = Object.values(metadata).map(sql).join(', ');
    statements.push(
      `INSERT INTO question_bank (${questionFields}) SELECT ${questionValues}
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.node_id = ${sql(q.manual_node_id)}
  AND n.stage = 'senior' AND n.subject_key = ${sql(q.subject_key)} AND n.node_level = 3)
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.q_id = ${sql(q.q_id)});`,
      `INSERT INTO art_foundation_pack_items (${metadataFields}) SELECT ${metadataValues}
WHERE EXISTS (SELECT 1 FROM question_bank q WHERE ${matches('q', q)})
AND NOT EXISTS (SELECT 1 FROM art_foundation_pack_items i WHERE i.q_id = ${sql(q.q_id)});`,
      `SELECT CASE WHEN NOT EXISTS (SELECT 1 FROM question_bank q
  JOIN art_foundation_pack_items i ON i.q_id = q.q_id
  JOIN manual_nodes n ON n.node_id = i.node_id AND n.stage = q.stage AND n.subject_key = q.subject_key AND n.node_level = 3
  WHERE ${matches('q', q)} AND ${matches('i', metadata)})
THEN abs(-9223372036854775808) END;`,
    );
  }
  const content = statements.join('\n\n') + '\n';
  assert.ok(!content.includes(banned), 'forbidden terminology in SQL');
  return content;
}

export function rehearseImport(rows, batch) {
  const schema = readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8');
  const db = new DatabaseSync(':memory:', { enableForeignKeyConstraints: true });
  try {
    db.exec(schema);
    const seed = db.prepare(`INSERT INTO manual_nodes (node_id, stage, subject_key, subject_label, node_level, title)
      VALUES (?, 'senior', ?, ?, 3, ?)`);
    for (const nodeId of new Set(rows.map(({ item }) => item.node_id))) {
      const { subjectKey, title } = findManualNodeById(nodeId);
      seed.run(nodeId, subjectKey, subjectKey, title);
    }
    const transaction = (sqlBatch) => {
      db.exec('BEGIN');
      try {
        db.exec(sqlBatch);
        db.exec('COMMIT');
      } catch (error) {
        db.exec('ROLLBACK');
        throw error;
      }
    };
    // A conflicting fingerprint must leave the pre-existing question unchanged.
    const colliding = rows.at(-1).question;
    const fields = Object.keys(colliding);
    db.prepare(`INSERT INTO question_bank (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
      .run(...Object.values({ ...colliding, q_id: 'rehearsal_conflict' }));
    assert.throws(() => transaction(batch), /integer overflow/);
    assert.equal(db.prepare('SELECT count(*) AS total FROM question_bank').get().total, 1);
    db.exec("DELETE FROM question_bank WHERE q_id = 'rehearsal_conflict'");

    // A conflict discovered after earlier writes must roll them back as well.
    const existingId = { ...colliding, answer_text: 'rehearsal collision' };
    db.prepare(`INSERT INTO question_bank (${fields.join(', ')}) VALUES (${fields.map(() => '?').join(', ')})`)
      .run(...Object.values(existingId));
    assert.throws(() => transaction(batch), /integer overflow/);
    assert.equal(db.prepare('SELECT count(*) AS total FROM question_bank').get().total, 1);
    db.prepare('DELETE FROM question_bank WHERE q_id = ?').run(existingId.q_id);

    transaction(batch);
    transaction(batch);
    assert.equal(db.prepare('SELECT count(*) AS total FROM question_bank').get().total, rows.length);
    assert.equal(db.prepare('SELECT count(*) AS total FROM art_foundation_pack_items').get().total, rows.length);
    const question = db.prepare('SELECT * FROM question_bank WHERE q_id = ?');
    const item = db.prepare('SELECT * FROM art_foundation_pack_items WHERE q_id = ?');
    for (const row of rows) {
      const stored = question.get(row.question.q_id);
      for (const [field, value] of Object.entries(row.question)) assert.equal(stored[field], value);
      assert.deepEqual({ ...item.get(row.item.q_id) }, row.item);
    }
    const lastId = rows.at(-1).question.q_id;
    db.prepare('DELETE FROM question_bank WHERE q_id = ?').run(lastId);
    assert.equal(item.get(lastId), undefined, 'question deletion also removes its pack metadata');
  } finally {
    db.close();
  }
}

export async function build() {
  const rows = await compilePack();
  assert.equal(rows.length, 360);
  const batch = importSql(rows);
  rehearseImport(rows, batch);
  mkdirSync(release, { recursive: true });
  writeFileSync(new URL('import.sql', release), batch, 'utf8');
  const summary = summarize(rows);
  writeFileSync(new URL('local-quality.json', release), JSON.stringify({ total: rows.length, subjects: summary }, null, 2) + '\n');
  return rows;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const selected = process.argv.slice(2);
  const rows = selected.length ? await compilePack(selected) : await build();
  console.log(JSON.stringify({ total: rows.length, subjects: summarize(rows) }, null, 2));
}
