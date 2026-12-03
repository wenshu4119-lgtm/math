import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { computeSimilarityScore, computeTextHash } from '../../question-ingestor.mjs';
import { auditForbidden } from './audit.mjs';
import { batchId, chapterOf, compile, difficultyNames, plans } from './compile.mjs';
import { d1Execute, query, database, sqlName, sqlValue } from './d1.mjs';

const releaseDirectory = new URL('release/', import.meta.url);
const sqlFile = new URL('import.sql', releaseDirectory);
const scope = `${batchId}_*`;
const subjectSql = Object.keys(plans).map(sqlValue).join(',');
const tables = {
  questions: { table: 'question_bank', id: 'q_id', node: 'manual_node_id' },
  cards: { table: 'knowledge_base', id: 'kb_id', node: 'node_id' },
  recitations: { table: 'recitation_items', id: 'item_id' },
};

function groups(rows, size) {
  const batches = [];
  for (let i = 0; i < rows.length; i += size) batches.push(rows.slice(i, i + size));
  return batches;
}

function names(values) {
  return values.map(sqlName).join(',');
}

function literals(values) {
  return values.map(sqlValue).join(',');
}

async function all(jobs) {
  const result = await Promise.allSettled(jobs);
  for (const item of result) if (item.status === 'rejected') throw item.reason;
  return result.map(item => item.value);
}

function importSql(data) {
  const statements = [];
  for (const [kind, { table, id, node }] of Object.entries(tables)) {
    const rows = data[kind];
    if (!rows.length) continue;
    const columns = Object.keys(rows[0]);
    const equality = columns.map(key => `old.${sqlName(key)} IS incoming.${sqlName(key)}`).join(' AND ');
    const exists = node ? `EXISTS (SELECT 1 FROM manual_nodes n WHERE n.node_id=incoming.${node}
      AND n.stage='senior' AND n.subject_key=incoming.subject_key AND n.node_level=3
      AND n.parent_id=substr(n.node_id,1,instr(n.node_id,'_i')-1))` : '1';
    const collisionMatch = {
      questions: 'old.text_hash=incoming.text_hash',
      cards: 'old.subject_key=incoming.subject_key AND old.plain_definition=incoming.plain_definition AND old.formula_or_template=incoming.formula_or_template',
      recitations: 'old.subject_key=incoming.subject_key AND old.full_text=incoming.full_text',
    }[kind];
    const validate = `${exists} AND NOT EXISTS (SELECT 1 FROM ${sqlName(table)} old WHERE old.${id}<>incoming.${id} AND ${collisionMatch})`;
    // A failed guard must abort the import. SQLite accepts NULL in legacy text primary keys.
    const guarded = { questions: 'stage', cards: 'node_id', recitations: 'stage' }[kind];
    const select = columns.map(key => key === guarded ? `CASE WHEN ${validate} THEN incoming.${key} END` : `incoming.${sqlName(key)}`);
    for (const batch of groups(rows, 8)) {
      const values = batch.map(row => `(${literals(columns.map(key => row[key]))})`).join(',\n');
      const statement = `WITH incoming(${names(columns)}) AS (VALUES\n${values}\n)
INSERT INTO ${sqlName(table)} (${names(columns)})
SELECT ${select.join(',')} FROM incoming
WHERE NOT EXISTS (SELECT 1 FROM ${sqlName(table)} old WHERE old.${id}=incoming.${id} AND ${equality});`;
      assert.ok(Buffer.byteLength(statement) < 95_000, `${table} 批次 SQL 接近 D1 语句大小限制`);
      statements.push(statement);
    }
  }
  return `${statements.join('\n')}\n`;
}

function sameRow(expected, actual) {
  return Object.keys(expected).every(column => expected[column] === actual[column]);
}

function assertRows(kind, expected, actual, requireComplete) {
  const { id } = tables[kind];
  const byId = new Map(expected.map(row => [row[id], row]));
  for (const row of actual) {
    const planned = byId.get(row[id]);
    assert.ok(planned, `远端存在未知批次行 ${row[id]}`);
    assert.ok(sameRow(planned, row), `远端同编号内容不一致 ${row[id]}`);
  }
  if (requireComplete) assert.equal(actual.length, expected.length, `远端 ${kind} 批次行数不一致`);
}

async function current(data, requireComplete) {
  const reports = await all(Object.entries(tables).map(async ([kind, { table, id }]) => {
    const columns = names(Object.keys(data[kind][0]));
    const actual = await query(`SELECT ${columns} FROM ${sqlName(table)} WHERE ${id} GLOB '${scope}' ORDER BY ${id}`);
    assertRows(kind, data[kind], actual, requireComplete);
    return [kind, actual];
  }));
  return Object.fromEntries(reports);
}

async function realNodes(data) {
  const active = new Map();
  for (const row of data.questions) active.set(row.manual_node_id, row.subject_key);
  for (const row of data.cards) active.set(row.node_id, row.subject_key);
  const batches = groups([...active.keys()], 140);
  const rows = (await all(batches.map(nodes => query(
    `SELECT node_id,stage,subject_key,parent_id,node_level,title FROM manual_nodes WHERE node_id IN (${literals(nodes)})`,
  )))).flat();
  assert.equal(rows.length, active.size, '生产目录存在缺失节点');
  for (const row of rows) {
    assert.equal(row.stage, 'senior', `${row.node_id} 生产学段不符`);
    assert.equal(row.subject_key, active.get(row.node_id), `${row.node_id} 生产学科不符`);
    assert.equal(row.node_level, 3, `${row.node_id} 生产节点层级不符`);
    assert.equal(row.parent_id, chapterOf(row.node_id), `${row.node_id} 生产章节不符`);
  }
  return rows;
}

async function existingConflicts(data) {
  // Recompute old fingerprints as some legacy rows used a different hash format.
  const planned = new Map(data.questions.map(row => [row.text_hash, row.q_id]));
  for (const hashes of groups([...planned.keys()], 230)) {
    const rows = await query(`SELECT q_id FROM question_bank WHERE q_id NOT GLOB '${scope}' AND text_hash IN (${literals(hashes)})`);
    assert.deepEqual(rows, [], '新题题干指纹与生产题库冲突');
  }
  const norm = value => String(value).normalize('NFC').trim().replace(/\s+/gu, '');
  const cardKey = row => [row.subject_key, norm(row.plain_definition), norm(row.formula_or_template)].join('\n');
  const reciteKey = row => [row.subject_key, norm(row.full_text)].join('\n');
  const [priorCards, priorRecitations] = await all([
    query(`SELECT kb_id,subject_key,plain_definition,formula_or_template FROM knowledge_base
      WHERE kb_id NOT GLOB '${scope}' AND subject_key IN (${subjectSql})`),
    query(`SELECT item_id,subject_key,full_text FROM recitation_items
      WHERE item_id NOT GLOB '${scope}' AND subject_key IN (${subjectSql})`),
  ]);
  const knownCards = new Map(priorCards.map(row => [cardKey(row), row.kb_id]));
  const knownRecitations = new Map(priorRecitations.map(row => [reciteKey(row), row.item_id]));
  const cardConflicts = data.cards.flatMap(row => knownCards.has(cardKey(row)) ? [[row.kb_id, knownCards.get(cardKey(row))]] : []);
  const reciteConflicts = data.recitations.flatMap(row => knownRecitations.has(reciteKey(row)) ? [[row.item_id, knownRecitations.get(reciteKey(row))]] : []);
  assert.deepEqual(cardConflicts, [], '新卡与生产知识卡内容重复');
  assert.deepEqual(reciteConflicts, [], '新背诵条与生产挖空条内容重复');

  let comparedExisting = 0;
  const similarities = [];
  for (const subject of Object.keys(plans)) {
    const added = data.questions.filter(row => row.subject_key === subject);
    const existing = await query(`SELECT q_id,manual_node_id,stem_text FROM question_bank
      WHERE stage='senior' AND subject_key=${sqlValue(subject)} AND q_id NOT GLOB '${scope}' AND length(trim(stem_text))>0`);
    const exact = existing.flatMap(row => {
      const match = planned.get(computeTextHash(row.stem_text));
      return match ? [[match, row.q_id]] : [];
    });
    assert.deepEqual(exact, [], '重新计算生产题干发现重复');
    comparedExisting += existing.length;
    const stemsByChapter = new Map();
    for (const row of [...existing, ...added]) {
      const chapter = chapterOf(row.manual_node_id ?? '');
      const group = stemsByChapter.get(chapter) ?? [];
      group.push(row);
      stemsByChapter.set(chapter, group);
    }
    for (const row of added) {
      for (const other of stemsByChapter.get(chapterOf(row.manual_node_id))) {
        if (other.q_id === row.q_id || (other.q_id.startsWith(batchId) && other.q_id < row.q_id)) continue;
        const score = computeSimilarityScore(row.stem_text, other.stem_text);
        if (score >= 0.85) similarities.push({ added: row.q_id, compared: other.q_id, score });
      }
    }
  }
  return { comparedExisting, similarities: similarities.sort((a, b) => b.score - a.score) };
}

async function rehearsal(data, sql, nodes) {
  const required = [...Object.values(tables).map(({ table }) => table), 'manual_nodes'];
  const schemas = await query(`SELECT name,sql FROM sqlite_schema WHERE name IN (${literals(required)})`);
  assert.equal(schemas.length, required.length, '生产表结构不齐');
  const memory = new DatabaseSync(':memory:');
  try {
    for (const { sql } of schemas) memory.exec(sql);
    const populate = memory.prepare(`INSERT INTO manual_nodes
      (node_id,stage,subject_key,subject_label,parent_id,node_level,title) VALUES (?,?,?,?,?,?,?)`);
    for (const row of nodes) populate.run(row.node_id, row.stage, row.subject_key, row.subject_key, row.parent_id, row.node_level, row.title);
    for (let i = 0; i < 2; i += 1) {
      memory.exec(`BEGIN;\n${sql}\nCOMMIT;`);
      for (const [kind, { table, id }] of Object.entries(tables)) {
        const wanted = data[kind];
        const stored = memory.prepare(`SELECT ${names(Object.keys(wanted[0]))} FROM ${sqlName(table)} ORDER BY ${id}`).all();
        assertRows(kind, wanted, stored, true);
      }
    }
  } finally {
    memory.close();
  }
}

async function totals() {
  return query(`SELECT 'question_bank' AS table_name,stage,subject_key,count(*) AS records,
    count(CASE WHEN length(trim(COALESCE(diagram_svg,'')))>0 THEN 1 END) AS inline_svg
    FROM question_bank GROUP BY stage,subject_key
    UNION ALL SELECT 'knowledge_base','',subject_key,count(*),count(CASE WHEN length(trim(svg_diagram))>0 THEN 1 END)
    FROM knowledge_base GROUP BY subject_key
    UNION ALL SELECT 'recitation_items',stage,subject_key,count(*),0
    FROM recitation_items GROUP BY stage,subject_key ORDER BY table_name,stage,subject_key`);
}

function summarize(data) {
  return Object.keys(plans).map(subject => {
    const questions = data.questions.filter(row => row.subject_key === subject);
    const cards = data.cards.filter(row => row.subject_key === subject);
    const recitations = data.recitations.filter(row => row.subject_key === subject);
    const fields = [...questions.map(row => row.diagram_svg), ...cards.map(row => row.svg_diagram)].filter(Boolean);
    const chapters = new Map();
    for (const row of questions) {
      const id = chapterOf(row.manual_node_id);
      const coverage = chapters.get(id) ?? { questions: 0, cards: 0 };
      coverage.questions += 1;
      chapters.set(id, coverage);
    }
    for (const row of cards) chapters.get(chapterOf(row.node_id)).cards += 1;
    return {
      subject,
      questions: questions.length,
      difficulty: Object.fromEntries(difficultyNames.map(level => [level, questions.filter(row => row.difficulty === level).length])),
      experiments: questions.filter(row => row.question_type === '实验').length,
      chapters: chapters.size,
      coverage: Object.fromEntries(chapters),
      questionSvg: questions.filter(row => row.diagram_svg).length,
      cardSvg: cards.filter(row => row.svg_diagram).length,
      distinctSvg: new Set(fields).size,
      cards: cards.length,
      recitations: recitations.length,
      ...(subject === 'chem' ? { validatedEquations: new Set(questions.flatMap(row =>
        JSON.parse(row.junior_study_json).equations.map(equation => equation.text))).size } : {}),
    };
  });
}

function clean(audit) {
  assert.equal(audit.matchedCells, 0, `生产库存在禁用字样，命中列：${JSON.stringify(audit.hits)}`);
  assert.equal(audit.schemaMatches.length, 0, '生产库存在含禁用字样的结构项');
}

function jsonFile(name, data) {
  writeFileSync(new URL(name, releaseDirectory), `${JSON.stringify(data, null, 2)}\n`, 'utf8');
}

const displaySummary = summary => summary.map(({ coverage, ...counts }) => counts);

const [mode = 'build'] = process.argv.slice(2);
assert.ok(['build', 'check', 'apply', 'verify'].includes(mode), '用法：node release.mjs build|check|apply|verify');
const data = await compile();
const sql = importSql(data);
mkdirSync(releaseDirectory, { recursive: true });
writeFileSync(sqlFile, sql, 'utf8');
const planned = summarize(data);
console.log(JSON.stringify({ batchId, planned: displaySummary(planned) }));

if (mode !== 'build') {
  const before = await current(data, mode === 'verify');
  const nodes = await realNodes(data);
  if (mode !== 'verify') {
    const [audit, duplicateChecks] = await all([auditForbidden(), existingConflicts(data)]);
    clean(audit);
    jsonFile('preflight.json', { database, batchId, checkedAt: new Date().toISOString(), audit, duplicateChecks, planned });
    assert.deepEqual(duplicateChecks.similarities, [], '同章发现达到 85% 的相似题，见 preflight.json');
    await rehearsal(data, sql, nodes);
    console.log(`通过生产节点、历史指纹、全库禁用字样和两次内存导入核对。已比对 ${duplicateChecks.comparedExisting} 道历史题。`);
    if (mode === 'apply') {
      try {
        await d1Execute('--file', fileURLToPath(sqlFile));
      } catch (error) {
        // A transport failure can arrive after the import commits. Check before ever retrying.
        const observed = await current(data, false);
        if (Object.keys(tables).some(name => observed[name].length !== data[name].length)) throw error;
      }
    }
  }
  if (mode === 'apply' || mode === 'verify') {
    const after = mode === 'verify' ? before : await current(data, true);
    const [audit, bySubject] = await all([auditForbidden(), totals()]);
    clean(audit);
    const overall = Object.fromEntries(Object.values(tables).map(({ table }) => {
      const rows = bySubject.filter(row => row.table_name === table);
      return [table, { rows: rows.reduce((sum, row) => sum + row.records, 0), inlineSvg: rows.reduce((sum, row) => sum + row.inline_svg, 0) }];
    }));
    const additions = mode === 'apply' ? Object.fromEntries(Object.keys(tables).map(key => [key, after[key].length - before[key].length])) : null;
    const receipt = { database, remote: true, batchId, verifiedAt: new Date().toISOString(), nodes: nodes.length,
      additions, batch: summarize(after), overall, bySubject, audit };
    jsonFile('remote-receipt.json', receipt);
    console.log(JSON.stringify({ verified: displaySummary(receipt.batch), additions, overall, audit }));
  }
}
