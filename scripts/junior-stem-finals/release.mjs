import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { setTimeout as delay } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';

import { applyFile, identifier, literal, query } from '../junior-stem-complete/d1.mjs';
import { computeTextHash } from '../../question-ingestor.mjs';
import { compile, generateItems, series } from './bank.mjs';
import { checkRendering, proveLegacyPrefix } from './render-gate.mjs';

import { checkDiagramLayout } from './layout-gate.mjs';

const mode = process.argv[2] || 'check';
assert.ok(['check', 'apply', 'verify'].includes(mode) && process.argv.length <= 3,
  '用法 node scripts/junior-stem-finals/release.mjs [check|apply|verify]');

const release = new URL('./release/', import.meta.url);
const sqlFile = new URL('junior-stem-finals.sql', release);
const receiptFile = new URL(mode + '-receipt.json', release);
await mkdir(release, { recursive: true });

const pattern = "q_id GLOB 'zk_final_*'";
const subjects = "stage='junior' AND subject_key IN ('math','phys','chem')";
const remoteReceipt = {
  database: 'mingshi-planning-db',
  operation: mode,
  series,
  remote: true,
  writesAttempted: 0,
  startedAt: new Date().toISOString()
};

function sha(value) {
  return createHash('sha256').update(value).digest('hex');
}

function makeInsert(row) {
  const columns = Object.keys(row).map(identifier).join(', ');
  const values = Object.values(row).map(literal).join(', ');
  const node = literal(row.manual_node_id);
  const subject = literal(row.subject_key);
  const id = literal(row.q_id);
  const hash = literal(row.text_hash);
  const statement = 'INSERT OR IGNORE INTO question_bank (' + columns + ') SELECT ' + values +
    " WHERE EXISTS (SELECT 1 FROM manual_nodes WHERE node_id=" + node +
    " AND stage='junior' AND subject_key=" + subject + ' AND node_level=3)' +
    ' AND NOT EXISTS (SELECT 1 FROM question_bank WHERE text_hash=' + hash +
    " AND stage='junior' AND subject_key=" + subject + ' AND q_id<>' + id + ');';
  assert.ok(Buffer.byteLength(statement, 'utf8') < 100_000, row.q_id + ' SQL 超过 D1 单条语句限制');
  return statement;
}

async function loadMetadata() {
  const [tables, nodes, columns, prefix, diagramFields] = await query([
    "SELECT name,sql FROM sqlite_master WHERE type='table' AND name IN ('question_bank','manual_nodes');",
    'SELECT node_id,stage,subject_key,parent_id,node_level,title FROM manual_nodes WHERE ' + subjects + ' ORDER BY node_id;',
    'PRAGMA table_info(question_bank);',
    'SELECT COUNT(*) AS prefixRows FROM question_bank WHERE ' + pattern + ';',
    'SELECT subject_key, COUNT(*) AS rows, SUM(substr(ltrim(diagram_svg),1,4)=\'<svg\') AS stem_svg,' +
      ' SUM(COALESCE(CASE WHEN json_valid(junior_study_json) THEN' +
      ' substr(ltrim(json_extract(junior_study_json,\'$.diagramSvg\')),1,4)=\'<svg\' END,0)) AS junior_process_svg' +
      ' FROM question_bank WHERE ' + subjects + ' GROUP BY subject_key;'
  ].join('\n'));
  assert.equal(tables.length, 2, '远端缺少题库或目录表');
  return { tables, nodes, columns, prefixRows: prefix[0].prefixRows, diagramFields };
}

function attachNodes(rows, metadata) {
  const nodeIndex = new Map(metadata.nodes.map(node => [node.node_id, node]));
  const actualColumns = new Set(metadata.columns.map(col => col.name));
  for (const field of Object.keys(rows[0])) assert.ok(actualColumns.has(field), '生产题库缺少字段 ' + field);
  const used = new Map();
  for (const row of rows) {
    const node = nodeIndex.get(row.manual_node_id);
    assert.ok(node?.node_level === 3 && node.stage === row.stage && node.subject_key === row.subject_key,
      row.q_id + ' 存在错误的生产叶节点 ' + row.manual_node_id);
    if (!used.has(node.node_id)) {
      used.set(node.node_id, { ...node, chapterTitle: nodeIndex.get(node.parent_id)?.title ?? null, questions: 0 });
    }
    used.get(node.node_id).questions++;
  }
  return [...used.values()].sort((left, right) => left.node_id.localeCompare(right.node_id));
}

function comparison(expected, actual) {
  const pending = new Map(expected.map(row => [row.q_id, row]));
  const different = [];
  for (const row of actual) {
    const authored = pending.get(row.q_id);
    const fields = authored ? Object.keys(authored).filter(field => row[field] !== authored[field]) : ['unexpected'];
    if (fields.length) different.push({ id: row.q_id, fields });
    pending.delete(row.q_id);
  }
  return { expected: expected.length, present: actual.length, missing: pending.size,
    different: different.length, examples: different.slice(0, 8) };
}

function localReplay(metadata, rows, sql) {
  const db = new DatabaseSync(':memory:');
  try {
    for (const table of metadata.tables) db.exec(table.sql);
    const fill = db.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,parent_id,node_level,title) VALUES (?,?,?,'本地核验',?,?,?)");
    for (const node of metadata.nodes) fill.run(node.node_id, node.stage, node.subject_key, node.parent_id, node.node_level, node.title);
    const fields = Object.keys(rows[0]).map(identifier).join(', ');
    const list = db.prepare('SELECT ' + fields + ' FROM question_bank WHERE ' + pattern);
    db.exec(sql);
    assert.equal(comparison(rows, list.all()).different, 0, '本地入库字段与预期不符');
    const first = db.prepare('SELECT total_changes() AS n').get().n;
    db.exec(sql);
    assert.equal(db.prepare('SELECT total_changes() AS n').get().n, first, '本地重放出现写入');
    assert.equal(list.all().length, 360, '本地重放数量异常');
    const sample = rows[0];
    db.prepare('UPDATE question_bank SET analysis_text=? WHERE q_id=?').run('本地冲突保护探针', sample.q_id);
    db.exec(makeInsert(sample));
    const retained = db.prepare('SELECT analysis_text FROM question_bank WHERE q_id=?').get(sample.q_id);
    assert.equal(retained.analysis_text, '本地冲突保护探针', '幂等导入覆盖了原行');
    return { rowsAfterFirstRun: 360, writesOnSecondRun: 0, conflictingRowRetained: true };
  } finally {
    db.close();
  }
}

async function readExisting(rows) {
  const idStats = (await query('SELECT q_id FROM question_bank WHERE ' + pattern + ' ORDER BY q_id;'))[0];
  if (!idStats.length) return [];
  const expected = new Set(rows.map(row => row.q_id));
  const unexpected = idStats.find(row => !expected.has(row.q_id));
  assert.ok(!unexpected, '生产批次前缀含未预期题号 ' + unexpected?.q_id);
  const result = [];
  const fields = Object.keys(rows[0]).map(identifier).join(', ');
  for (let index = 0; index < idStats.length; index += 36) {
    const ids = idStats.slice(index, index + 36).map(row => literal(row.q_id));
    const [found] = await query('SELECT ' + fields + ' FROM question_bank WHERE q_id IN (' + ids.join(',') + ');');
    result.push(...found);
  }
  return result;
}

async function checkExisting(rows) {
  const actual = comparison(rows, await readExisting(rows));
  assert.equal(actual.different, 0, '生产批次题号已有不一致数据 ' + JSON.stringify(actual.examples));
  const [legacy] = await query('SELECT q_id,subject_key,text_hash,stem_text FROM question_bank WHERE ' + subjects + ' AND NOT (' + pattern + ');');
  const authored = new Map(rows.map(row => [row.subject_key + '/' + row.text_hash, row.q_id]));
  for (const question of legacy) {
    for (const fingerprint of [question.text_hash, computeTextHash(question.stem_text)]) {
      const duplicate = authored.get(question.subject_key + '/' + fingerprint);
      assert.ok(!duplicate, duplicate + ' 与生产已有题干重复 ' + question.q_id);
    }
  }
  return { ...actual, existingJuniorRowsChecked: legacy.length };
}

async function distribution() {
  const filters = 'q.q_id GLOB \'zk_final_*\'';
  const validSvg = "substr(trim(q.diagram_svg),1,4)='<svg' AND substr(trim(q.diagram_svg),-6)='</svg>'";
  const banned = "instr(a, char(20860,32844))>0 OR instr(a, char(35768,32769,24072))>0";
  const publicText = ["q.stem_text","q.options_json","q.answer_text","q.analysis_text","q.diagram_svg","q.tags","q.source_label",
    "q.source_file_name","q.junior_study_json","q.math_study_json"].map(field => "COALESCE(" + field + ",'')").join(' || ');
  const [counts, checks] = await query(
    'SELECT q.subject_key, json_extract(q.tags,\'$[1]\') AS category, COUNT(*) AS rows,' +
    ' SUM(CASE WHEN ' + validSvg + ' THEN 1 ELSE 0 END) AS svg_rows, COUNT(DISTINCT q.manual_node_id) AS nodes' +
    ' FROM question_bank q WHERE ' + filters + ' GROUP BY 1,2 ORDER BY 1,2;' +
    ' WITH batch AS (SELECT q.*, m.node_id AS foundNode, ' + publicText + ' AS a FROM question_bank q' +
    ' LEFT JOIN manual_nodes m ON m.node_id=q.manual_node_id AND m.stage=q.stage AND m.subject_key=q.subject_key AND m.node_level=3 WHERE ' + filters + ')' +
    ' SELECT COUNT(*) AS rows, SUM(CASE WHEN length(trim(analysis_text))=0 OR analysis_text IS NULL THEN 1 ELSE 0 END) AS emptyAnalysis,' +
    ' SUM(CASE WHEN foundNode IS NULL THEN 1 ELSE 0 END) AS invalidNode,' +
    ' SUM(CASE WHEN ' + banned + ' THEN 1 ELSE 0 END) AS forbidden,' +
    " SUM(CASE WHEN difficulty<>'hard' OR NOT json_valid(tags) OR json_extract(tags,'$[0]')<>'zhongkao_final_boss'" +
    " OR json_extract(tags,'$[1]') NOT IN ('选填压轴','大题压轴') THEN 1 ELSE 0 END) AS invalidTagOrDifficulty FROM batch;"
  );
  return { counts, checks: checks[0] };
}

try {
  const baselineSql = await readFile(new URL('./baseline-copy.sql', import.meta.url), 'utf8');
  const [production, legacyProbe, baseline] = await Promise.all([loadMetadata(), proveLegacyPrefix(), query(baselineSql)]);
  remoteReceipt.baselinePublicFields = { fullText: baseline[0], sourceColumns: baseline[1][0] };
  remoteReceipt.before = { prefixRows: production.prefixRows, diagramFields: production.diagramFields };
  remoteReceipt.renderPrefixProbe = legacyProbe;
  const items = await generateItems();
  const { rows, groups, assetGate } = compile(items);
  remoteReceipt.assetGate = assetGate;
  remoteReceipt.groups = groups;
  remoteReceipt.nodes = attachNodes(rows, production);
  const sql = '-- 湖北（武汉）中考原创压轴母题，题库增量导入。\n' + rows.map(makeInsert).join('\n') + '\n';
  remoteReceipt.sql = { rows: rows.length, bytes: Buffer.byteLength(sql), sha256: sha(sql) };
  remoteReceipt.localReplay = localReplay(production, rows, sql);
  [remoteReceipt.rendering, remoteReceipt.layoutGate] = await Promise.all([checkRendering(rows), checkDiagramLayout(items)]);
  assert.equal(remoteReceipt.layoutGate.failedFigures, 0, 'SVG 坐标或标注边界门禁未通过');
  assert.ok(Object.values(remoteReceipt.rendering).every(group =>
    group.hydratedStemSvg === group.rows && group.qbankPaperStemSvg === group.rows), '题库图解与练习卷导出门禁未通过');
  await writeFile(sqlFile, sql, 'utf8');
  remoteReceipt.before.conflicts = await checkExisting(rows);
  const failedHandout = Object.values(remoteReceipt.rendering).filter(group =>
    group.handoutSvg !== group.rows || group.handoutAuthoredStemSvg !== group.rows || group.handoutAuthoredProcessSvg !== group.rows);
  remoteReceipt.handoutPassed = failedHandout.length === 0;
  if (mode === 'apply') {
    assert.ok(remoteReceipt.handoutPassed, '两小时讲义图解未覆盖全批，远端导入已停止');
    assert.equal(assetGate.svg_valid_count, 360, 'SVG 总门禁未通过');
    if (remoteReceipt.before.conflicts.missing > 0) {
      for (let attempt = 1; attempt <= 2; attempt++) {
        remoteReceipt.writesAttempted++;
        try {
          const responses = await applyFile(fileURLToPath(sqlFile));
          remoteReceipt.importMetadata = responses.map(response => ({
            changes: response.meta?.changes, rows_written: response.meta?.rows_written,
            final_bookmark: response.final_bookmark
          }));
          break;
        } catch (error) {
          await delay(1500);
          const recovered = comparison(rows, await readExisting(rows));
          assert.equal(recovered.different, 0, '生产回读发现不一致，终止重试');
          remoteReceipt.recovery = recovered;
          if (!recovered.missing) break;
          if (attempt === 2) throw error;
        }
      }
    }
  }
  if (mode !== 'check') {
    const [matched, assessment] = await Promise.all([readExisting(rows), distribution()]);
    remoteReceipt.production = { comparison: comparison(rows, matched), assessment };
    assert.equal(remoteReceipt.production.comparison.different, 0, '生产回读出现字段差异');
    assert.equal(remoteReceipt.production.comparison.missing, 0, '生产回读缺少本批题目');
    assert.equal(assessment.checks.rows, 360);
    for (const key of ['emptyAnalysis', 'invalidNode', 'forbidden', 'invalidTagOrDifficulty']) {
      assert.equal(assessment.checks[key], 0, '生产验收失败 ' + key);
    }
    assert.equal(assessment.counts.length, 6);
    assert.ok(assessment.counts.every(row => row.rows === row.svg_rows), '生产存在无图题');
  }
  remoteReceipt.status = remoteReceipt.handoutPassed ? 'passed' : 'blocked_by_handout_renderer';
} catch (error) {
  remoteReceipt.status = 'failed';
  remoteReceipt.error = error.message;
  process.exitCode = 1;
} finally {
  remoteReceipt.finishedAt = new Date().toISOString();
  await writeFile(receiptFile, JSON.stringify(remoteReceipt, null, 2) + '\n', 'utf8');
  console.log(JSON.stringify({
    status: remoteReceipt.status,
    before: remoteReceipt.before,
    assetGate: remoteReceipt.assetGate,
    rendering: remoteReceipt.rendering,
    writesAttempted: remoteReceipt.writesAttempted,
    production: remoteReceipt.production,
    error: remoteReceipt.error,
    receiptFile: fileURLToPath(receiptFile)
  }, null, 2));
}




