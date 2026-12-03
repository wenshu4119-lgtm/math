import assert from 'node:assert/strict';
import { mkdtemp, readFile, rmdir, unlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
import { auditDatabase } from './audit.mjs';
import { ident, importSql, query, quote } from './d1.mjs';
import { knowledgeRow, questionRow, recitationRow, series, tables } from './records.mjs';
import { buildChinese } from './chinese.mjs';
import { buildEnglish } from './english.mjs';
import { buildKnowledge } from './knowledge.mjs';

const dir = fileURLToPath(new URL('./', import.meta.url));
const tblOrder = Object.keys(tables);
const nodeColumns = { question_bank: 'manual_node_id', recitation_items: 'module_key', knowledge_base: 'node_id' };
const SELECT_COUNTS = tblOrder.map(table => {
  const pk = tables[table];
  const node = nodeColumns[table];
  return `SELECT '${table}' AS table_name,a.subject_key,count(*) AS rows,
      count(DISTINCT a.${node}) AS nodes,
      SUM(CASE WHEN n.node_id IS NULL THEN 1 ELSE 0 END) AS unmatched
    FROM ${table} a LEFT JOIN manual_nodes n
      ON n.node_id=a.${node} AND n.stage='junior' AND n.subject_key=a.subject_key
    WHERE a.${pk} GLOB '${series}_*' GROUP BY a.subject_key`;
}).join('\nUNION ALL\n');

const groupedCounts = (rows, key) => Object.fromEntries([...Map.groupBy(rows, row => row[key])]
  .map(([group, entries]) => [group, entries.length]));
const chineseCategory = row => {
  if (row.question_type === '作文') return '作文';
  const chapter = Number(/^junior_cn_c(\d+)_/u.exec(row.manual_node_id)[1]);
  return ({ 5: '名著导读', 6: '文言文对比阅读', 8: '议论文阅读', 9: '说明文阅读',
    10: '记叙文阅读', 11: '古诗文名句默写' })[chapter] || '字音字形、成语及病句';
};
const chunks = (list, size) => Array.from({ length: Math.ceil(list.length / size) },
  (_, index) => list.slice(index * size, (index + 1) * size));

function assertUnique(rows, key, label = key) {
  const collisions = [...Map.groupBy(rows, key)].filter(([, group]) => group.length > 1).map(([value]) => value);
  assert.deepEqual(collisions, [], `${label} 重复`);
}

function build() {
  const chinese = buildChinese();
  const english = buildEnglish();
  const questionSources = [...chinese.questions, ...english];
  const knowledgeSources = buildKnowledge();
  assert.deepEqual(groupedCounts(questionSources, 'subject'), { 语文: 180, 英语: 120 });
  assert.deepEqual(groupedCounts(knowledgeSources, 'subject'), { 语文: 80, 英语: 80 });
  const englishKinds = groupedCounts(english, 'kind');
  for (const kind of ['reading-a', 'reading-b', 'reading-c', 'cloze', 'restoration', 'grammar', 'word-bank', 'writing']) {
    assert.ok(englishKinds[kind] > 0, `英语题型缺失 ${kind}`);
  }
  assert.ok(chinese.recitations.length && new Set(chinese.recitations.map(row => row.type)).size >= 2, '缺少两类挖空默写');
  const rows = {
    question_bank: questionSources.map(questionRow),
    recitation_items: chinese.recitations.map(recitationRow),
    knowledge_base: knowledgeSources.map(knowledgeRow)
  };
  for (const [table, pk] of Object.entries(tables)) assertUnique(rows[table], row => row[pk], pk);
  assertUnique(rows.question_bank, row => `${row.subject_key}/${row.text_hash}`, '题干指纹');
  assertUnique(rows.recitation_items, row => row.blank_text, '默写题面');
  assertUnique(rows.knowledge_base, row => `${row.subject_key}/${row.title}`, '同科知识卡标题');
  const nodes = new Map(Object.entries(rows).flatMap(([table, entries]) =>
    entries.map(row => [row[nodeColumns[table]], row.subject_key])));
  return { rows, nodes, report: {
    questions: groupedCounts(questionSources, 'subject'),
    chineseTopics: groupedCounts(rows.question_bank.filter(row => row.subject_key === 'cn')
      .map(row => ({ category: chineseCategory(row) })), 'category'),
    englishKinds,
    recitations: groupedCounts(rows.recitation_items, 'module_title'),
    cards: groupedCounts(knowledgeSources, 'subject')
  } };
}

function insert(table, row) {
  const pk = tables[table];
  const fields = Object.keys(row);
  const node = row[nodeColumns[table]];
  const dedupe = table === 'question_bank' ? `AND NOT EXISTS (
    SELECT 1 FROM question_bank WHERE stage='junior' AND subject_key=${quote(row.subject_key)}
      AND text_hash=${quote(row.text_hash)} AND q_id<>${quote(row.q_id)})` : '';
  return `INSERT INTO ${table} (${fields.join(',')}) SELECT ${fields.map(field => quote(row[field])).join(',')}
    WHERE EXISTS (SELECT 1 FROM manual_nodes WHERE node_id=${quote(node)} AND stage='junior' AND subject_key=${quote(row.subject_key)})
    ${dedupe} ON CONFLICT(${pk}) DO NOTHING;`;
}

function importText({ rows }) {
  return tblOrder.flatMap(table => rows[table].map(row => insert(table, row))).join('\n\n') + '\n';
}

function compare(table, local, saved, allowMissing = false) {
  const pk = tables[table];
  const indexed = new Map(saved.map(row => [row[pk], row]));
  if (!allowMissing) assert.equal(indexed.size, local.length, `${table} 远端返回数量`);
  for (const row of local) {
    const actual = indexed.get(row[pk]);
    if (allowMissing && !actual) continue;
    assert.ok(actual, `${row[pk]} 缺失`);
    for (const [field, value] of Object.entries(row)) {
      assert.ok(value === actual[field], `${row[pk]} 字段 ${field} 不一致`);
    }
  }
  return indexed.size;
}

async function checkInMemory(pack, sql) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(await readFile(new URL('../../schema.sql', import.meta.url), 'utf8'));
    db.exec(`ALTER TABLE question_bank ADD COLUMN source_label TEXT NOT NULL DEFAULT '';
      ALTER TABLE question_bank ADD COLUMN tags TEXT NOT NULL DEFAULT '[]';`);
    const add = db.prepare('INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES(?,?,?,?,?,?)');
    for (const [node, subject] of pack.nodes) add.run(node, 'junior', subject, subject, 3, node);
    db.exec(sql);
    db.exec(sql);
    for (const [table, pk] of Object.entries(tables)) {
      compare(table, pack.rows[table], db.prepare(`SELECT * FROM ${table} ORDER BY ${pk}`).all());
    }
    const counts = db.prepare(SELECT_COUNTS).all();
    assert.ok(counts.every(row => row.unmatched === 0), '本地样本存在无效目录关联');
  } finally {
    db.close();
  }
}

async function confirmNodes(pack) {
  const saved = await query(`SELECT node_id,subject_key FROM manual_nodes
    WHERE stage='junior' AND node_id IN (${[...pack.nodes.keys()].map(quote).join(',')})`);
  const index = new Map(saved.map(row => [row.node_id, row.subject_key]));
  for (const [node, subject] of pack.nodes) assert.equal(index.get(node), subject, `生产目录缺失或科目错误 ${node}`);
}

async function verifyContent(pack, allowMissing = false) {
  const jobs = tblOrder.flatMap(table => {
    const pk = tables[table];
    const columns = Object.keys(pack.rows[table][0]);
    return chunks(pack.rows[table], table === 'question_bank' ? 15 : 35).map(entries => ({
      table, entries, sql: `SELECT ${columns.map(ident).join(',')} FROM ${table}
        WHERE ${pk} IN (${entries.map(row => quote(row[pk])).join(',')});`
    }));
  });
  const counts = Object.fromEntries(tblOrder.map(table => [table, 0]));
  for (const batch of chunks(jobs, 4)) {
    const results = await Promise.allSettled(batch.map(async ({ table, entries, sql }) => [table, compare(table, entries, await query(sql), allowMissing)]));
    for (const result of results) {
      if (result.status === 'rejected') throw result.reason;
      const [table, count] = result.value;
      counts[table] += count;
    }
  }
  return counts;
}

async function checkTextConflicts({ rows }) {
  const matches = await query(`WITH batch(q_id,subject_key,text_hash) AS (VALUES
      ${rows.question_bank.map(row => `(${quote(row.q_id)},${quote(row.subject_key)},${quote(row.text_hash)})`).join(',\n')})
    SELECT bank.q_id AS existing_id,batch.q_id AS new_id
    FROM batch JOIN question_bank bank USING(subject_key,text_hash)
    WHERE bank.stage='junior' AND bank.q_id<>batch.q_id`);
  assert.deepEqual(matches, [], '远端题库存在相同题干指纹');
}

async function verifySummary(pack) {
  const counts = await query(SELECT_COUNTS);
  for (const table of tblOrder) {
    const expected = groupedCounts(pack.rows[table], 'subject_key');
    const actual = counts.filter(row => row.table_name === table);
    assert.deepEqual(Object.fromEntries(actual.map(row => [row.subject_key, row.rows])), expected, `${table} 远端批次数量不符`);
    assert.ok(actual.every(row => row.unmatched === 0), `${table} 无效生产目录关联`);
  }
  const listening = await query(`SELECT count(*) AS n FROM question_bank
    WHERE q_id GLOB '${series}_q_en_*' AND (
      COALESCE(listening_audio_url,'')<>'' OR COALESCE(listening_script,'')<>''
      OR instr(stem_text,'听力')>0 OR instr(question_type,'听力')>0
      OR instr(analysis_text,'听力')>0 OR instr(en_study_json,'听力')>0)`);
  assert.equal(listening[0].n, 0, '远端英语批次含听力');
  return counts;
}

async function main() {
  const [mode = '--check'] = process.argv.slice(2);
  assert.ok(['--check', '--apply', '--verify'].includes(mode) && process.argv.length <= 3,
    '用法 node scripts/junior-lang-complete/sync.mjs --check|--apply|--verify');
  const pack = build();
  const sql = importText(pack);
  await checkInMemory(pack, sql);
  if (mode === '--check') {
    console.log(JSON.stringify({ ...pack.report, localReplays: 2, catalogNodes: pack.nodes.size }, null, 2));
    return;
  }
  await confirmNodes(pack);
  let before;
  if (mode === '--apply') {
    await checkTextConflicts(pack);
    if ((await query(SELECT_COUNTS)).length) before = await verifyContent(pack, true);
    else before = Object.fromEntries(tblOrder.map(table => [table, 0]));
    const temp = await mkdtemp(join(dir, '.import-'));
    const file = join(temp, 'junior-lang.sql');
    await writeFile(file, sql, 'utf8');
    try {
      await importSql(file);
    } finally {
      await unlink(file);
      await rmdir(temp);
    }
  }
  const counts = await verifySummary(pack);
  const verified = await verifyContent(pack);
  const audit = await auditDatabase();
  const inserted = before ? Object.fromEntries(tblOrder.map(table => [table, verified[table] - before[table]])) : undefined;
  console.log(JSON.stringify({ database: 'mingshi-planning-db', remote: true, inserted, verified,
    counts, ...pack.report, listeningRows: 0, audit }, null, 2));
  assert.ok(audit.hits.length === 0 && audit.definitions.length === 0, '生产业务库含禁用字样');
}

await main();
