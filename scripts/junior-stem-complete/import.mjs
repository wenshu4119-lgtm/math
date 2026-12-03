import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { auditDatabase } from './audit.mjs';
import { compile, series, tables } from './compile.mjs';
import { applyFile, identifier, literal, query } from './d1.mjs';
import { computeTextHash } from '../../question-ingestor.mjs';

const mode = process.argv[2] ?? 'check';
assert.ok(['check', 'apply', 'verify'].includes(mode), '用法为 node scripts/junior-stem-complete/import.mjs [check|apply|verify]');
const output = new URL('./release/', import.meta.url);
const sqlFile = new URL('junior-stem.sql', output);
const reportFile = new URL('verification.json', output);

const [math, phys, chem] = await Promise.all([import('./math.mjs'), import('./physics.mjs'), import('./chemistry.mjs')]);
const chemistryValidation = chem.verifyDisplayedEquations();
assert.equal(chem.validateEquations(), chemistryValidation.equations, '方程式登记与展示校验数量不一致');
const { rows, statistics } = compile({ math, phys, chem });

function rowMatch(row) {
  return Object.entries(row).map(([field, value]) => `${identifier(field)} IS ${literal(value)}`).join(' AND ');
}

function rowSql(table, row) {
  const key = tables[table];
  const nodeId = row.manual_node_id ?? row.node_id ?? row.module_key;
  const fields = Object.keys(row);
  const matchingNode = `EXISTS(SELECT 1 FROM manual_nodes WHERE node_id=${literal(nodeId)} AND stage='junior' AND subject_key=${literal(row.subject_key)})`;
  const matchingId = `NOT EXISTS(SELECT 1 FROM ${table} WHERE ${key}=${literal(row[key])} AND NOT (${rowMatch(row)}))`;
  const distinctQuestion = table === 'question_bank' ? ` AND NOT EXISTS(SELECT 1 FROM question_bank
      WHERE text_hash=${literal(row.text_hash)} AND stage='junior' AND subject_key=${literal(row.subject_key)} AND q_id<>${literal(row.q_id)})` : '';
  const requiredField = table === 'knowledge_base' ? 'category' : 'stage';
  // Force a constraint failure on collision or a missing node. Identical rows are replayable.
  const values = fields.map(field => field === requiredField
    ? `CASE WHEN ${matchingNode} AND ${matchingId}${distinctQuestion} THEN ${literal(row[field])} END`
    : literal(row[field]));
  return `INSERT INTO ${table} (${fields.map(identifier).join(', ')}) SELECT ${values.join(', ')} WHERE true ON CONFLICT(${key}) DO NOTHING;`;
}

const inserts = Object.entries(rows).flatMap(([table, entries]) => entries.map(row => rowSql(table, row)));
const sql = `-- ${series}. Original questions, knowledge cards and chemistry recitations.\n${inserts.join('\n')}\n`;
const sqlCommands = [
  `SELECT node_id,stage,subject_key,subject_label,parent_id,title,node_level FROM manual_nodes
    WHERE stage='junior' AND subject_key IN ('math','phys','chem');`,
  ...Object.keys(tables).map(table => `PRAGMA table_info(${table});`)
];

function assertRequiredMetadata(results) {
  const [nodes, ...columns] = results;
  const index = new Map(nodes.map(node => [node.node_id, node]));
  for (const [offset, table] of Object.keys(tables).entries()) {
    const actual = new Set(columns[offset].map(column => column.name));
    for (const field of Object.keys(rows[table][0])) assert.ok(actual.has(field), `生产 ${table} 缺少字段 ${field}`);
    for (const row of rows[table]) {
      const nodeId = row.manual_node_id ?? row.node_id ?? row.module_key;
      const node = index.get(nodeId);
      const key = row[tables[table]];
      assert.ok(node && node.subject_key === row.subject_key, `${key} 无生产初中节点 ${nodeId}`);
      if (table === 'question_bank') assert.equal(node.node_level, 3, `${key} 题干须关联生产叶节点`);
    }
  }
  return nodes;
}

function localReplay(nodes) {
  const exercise = new DatabaseSync(':memory:');
  try {
    exercise.exec(localSchema);
    const seed = exercise.prepare(`INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,parent_id,title,node_level)
      VALUES (?,?,?,?,?,?,?)`);
    for (const node of nodes) seed.run(node.node_id, node.stage, node.subject_key, node.subject_label, node.parent_id, node.title, node.node_level);
    exercise.exec(sql);
    exercise.exec(sql);
    for (const [table, id] of Object.entries(tables)) {
      const actual = exercise.prepare(`SELECT * FROM ${table} ORDER BY ${id}`).all();
      const summary = matchReadback(table, actual);
      assert.equal(summary.missing, 0, `${table} 本地重放漏行`);
      assert.equal(summary.different, 0, `${table} 本地重放不一致`);
    }
    const first = rows.question_bank[0];
    exercise.prepare('UPDATE question_bank SET analysis_text=? WHERE q_id=?').run('collision', first.q_id);
    assert.throws(() => exercise.exec(rowSql('question_bank', first)), /NOT NULL constraint failed/u, '重放覆盖了发生冲突的行');
  } finally {
    exercise.close();
  }
}

function matchReadback(table, actual) {
  const key = tables[table];
  const expected = new Map(rows[table].map(row => [row[key], row]));
  const diff = [];
  for (const row of actual) {
    const authored = expected.get(row[key]);
    const fields = authored ? Object.keys(authored).filter(field => !Object.is(authored[field], row[field])) : ['unexpected'];
    if (fields.length) diff.push({ id: row[key], fields });
    expected.delete(row[key]);
  }
  return { present: actual.length, missing: expected.size, different: diff.length, examples: diff.slice(0, 5) };
}

async function readRemoteRows() {
  const batches = [];
  for (const [table, id] of Object.entries(tables)) {
    for (let offset = 0; offset <= rows[table].length; offset += 75) {
      const fields = Object.keys(rows[table][0]).map(identifier).join(', ');
      batches.push({ table, statement: `SELECT ${fields} FROM ${table} WHERE ${id} GLOB ${literal(`${series}_*`)}
        ORDER BY ${id} LIMIT 75 OFFSET ${offset};` });
    }
  }
  const found = Object.fromEntries(Object.keys(tables).map(table => [table, []]));
  for (let start = 0; start < batches.length; start += 4) {
    const results = await Promise.allSettled(batches.slice(start, start + 4).map(async ({ table, statement }) => {
      const [actual] = await query(statement);
      found[table].push(...actual);
    }));
    for (const result of results) if (result.status === 'rejected') throw result.reason;
  }
  for (const [table, list] of Object.entries(found)) {
    // When there are more matches than expected, one additional row is sufficient to reject the batch.
    const id = tables[table];
    list.sort((left, right) => left[id].localeCompare(right[id]));
  }
  return found;
}

async function verifyProduction() {
  const [found, metadata, audit] = await Promise.all([readRemoteRows(), query(sqlCommands.join('\n')), auditDatabase()]);
  assertRequiredMetadata(metadata);
  const comparison = Object.fromEntries(Object.entries(found).map(([table, actual]) => [table, matchReadback(table, actual)]));
  for (const [table, result] of Object.entries(comparison)) {
    assert.equal(result.missing, 0, `${table} 生产回读缺行 ${JSON.stringify(result)}`);
    assert.equal(result.different, 0, `${table} 生产字段不一致 ${JSON.stringify(result)}`);
    assert.equal(result.present, rows[table].length, `${table} 批次生产数量不符`);
  }
  assert.deepEqual(audit.hits, [], '生产应用表发现禁用字样');
  assert.deepEqual(audit.schemaHits, [], '生产 SQLite 定义发现禁用字样');
  return { comparison, audit };
}

async function checkExisting() {
  const [prefixCounts, hashMatches] = await query(`SELECT (SELECT COUNT(*) FROM question_bank WHERE q_id GLOB ${literal(`${series}_*`)}) AS questions,
    (SELECT COUNT(*) FROM knowledge_base WHERE kb_id GLOB ${literal(`${series}_*`)}) AS cards,
    (SELECT COUNT(*) FROM recitation_items WHERE item_id GLOB ${literal(`${series}_*`)}) AS recitations;
    SELECT q_id,text_hash FROM question_bank WHERE stage='junior' AND subject_key IN ('math','phys','chem')
      AND text_hash IN (${rows.question_bank.map(row => literal(row.text_hash)).join(',')});`);
  const local = new Map(rows.question_bank.map(row => [row.q_id, row.text_hash]));
  const duplicate = hashMatches.find(row => local.get(row.q_id) !== row.text_hash);
  assert.ok(!duplicate, `与生产已有初中题目指纹冲突 ${duplicate?.q_id}`);
  const authored = new Map(rows.question_bank.map(row => [`${row.subject_key}:${row.text_hash}`, row.q_id]));
  const [legacy] = await query(`SELECT q_id,subject_key,stem_text FROM question_bank
    WHERE stage='junior' AND subject_key IN ('math','phys','chem') AND q_id NOT GLOB ${literal(`${series}_*`)};`);
  for (const row of legacy) {
    const collision = authored.get(`${row.subject_key}:${computeTextHash(row.stem_text)}`);
    assert.ok(!collision, `${collision} 与生产已有不同指纹版本的题目 ${row.q_id} 重复`);
  }
  return prefixCounts[0];
}

const localSchema = await readFile(new URL('../../schema.sql', import.meta.url), 'utf8');
const nodes = assertRequiredMetadata(await query(sqlCommands.join('\n')));
localReplay(nodes);
await mkdir(output, { recursive: true });
const report = { database: 'mingshi-planning-db', series, mode, remote: true, statistics, chemistryValidation, localReplays: 2 };

if (mode === 'check' || mode === 'apply') {
  await writeFile(sqlFile, sql, 'utf8');
  report.before = await checkExisting();
}
if (mode === 'apply') {
  try {
    const reply = await applyFile(fileURLToPath(sqlFile));
    report.import = { commands: reply[0]?.results?.[0]?.['Total queries executed'], bookmark: reply[0]?.finalBookmark };
  } catch (error) {
    // Wrangler may lose the response after committing an import. Read back before considering a retry.
    try {
      report.recoveredByReadback = await verifyProduction();
    } catch (verificationError) {
      throw new AggregateError([error, verificationError], `${error.message}\n${verificationError.message}`);
    }
  }
}
if (mode === 'apply' || mode === 'verify') {
  report.production = report.recoveredByReadback || await verifyProduction();
}
if (mode === 'apply') {
  const { questions, cards, recitations } = report.before;
  report.added = { questions: rows.question_bank.length - questions, cards: rows.knowledge_base.length - cards,
    recitations: rows.recitation_items.length - recitations };
}
report.verifiedAt = new Date().toISOString();
await writeFile(reportFile, `${JSON.stringify(report, null, 2)}\n`, 'utf8');
console.log(JSON.stringify(report, null, 2));
