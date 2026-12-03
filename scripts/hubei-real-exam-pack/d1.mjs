import { access, readFile, writeFile } from 'node:fs/promises';
import { execFile } from 'node:child_process';
import { createRequire } from 'node:module';
import { DatabaseSync } from 'node:sqlite';
import { promisify } from 'node:util';
import { setTimeout as delay } from 'node:timers/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { BLOCKED, PREFIX, SOURCE, SUBJECTS, TAG, exactStem, loadRows } from './build.mjs';

const folder = dirname(fileURLToPath(import.meta.url));
const root = resolve(folder, '../..');
const database = 'mingshi-planning-db';
const databaseId = '4efffa98-afe9-43bd-b6ba-96613f57a81b';
const config = join(root, 'wrangler.jsonc');
const stage = '_hubei_homologous_v1_stage';
const guard = '_hubei_homologous_v1_guard';
const schemaChanges = {
  source_label: "TEXT NOT NULL DEFAULT ''",
  tags: "TEXT NOT NULL DEFAULT '[]'",
  points: 'REAL',
};
const studyColumns = ['math_study_json', 'en_study_json', 'cn_study_json', 'hist_study_json', 'politics_study_json'];
const sqlColumns = [
  'q_id', 'stage', 'subject_key', 'manual_node_id', 'difficulty', 'question_type', 'points', 'stem_text', 'options_json',
  'answer_text', 'analysis_text', 'diagram_svg', 'source_label', 'tags', 'source_file_name', 'paper_region', 'review_status',
  'text_hash', 'semantic_sig', ...studyColumns,
];
const run = promisify(execFile);
const lit = val => val == null ? 'NULL' : typeof val === 'number' ? String(val) : "'" + String(val).replaceAll("'", "''") + "'";
const value = (row, column) => row[column] ?? '';
const prefixMatch = "substr(q_id,1," + PREFIX.length + ")=" + lit(PREFIX);
const nodeJoin = "m.node_id = n.manual_node_id AND m.stage = n.stage AND m.subject_key = n.subject_key AND m.node_level = 3";
const stemFold = col => [' ', '\t', '\r', '\n', '\u3000', '\u00a0'].reduce((sql, ch) => 'replace(' + sql + ',' + lit(ch) + ",'')", 'lower(trim(' + col + '))');
const wantedTypes = { source_label: 'TEXT', tags: 'TEXT', points: 'REAL' };

function schemaSQL(columns) {
  for (const [name, type] of Object.entries(wantedTypes)) {
    if (columns.has(name) && columns.get(name).type.toUpperCase() !== type)
      throw Error('远端字段类型不兼容：' + name);
  }
  return Object.entries(schemaChanges)
    .filter(([column]) => !columns.has(column))
    .map(([column, specification]) => 'ALTER TABLE question_bank ADD COLUMN ' + column + ' ' + specification + ';');
}

function sqlFile(rows, columns) {
  const statements = [...schemaSQL(columns)];
  const keys = sqlColumns.join(',');
  statements.push('CREATE TABLE ' + stage + ' AS SELECT ' + keys + ' FROM question_bank WHERE 0;');
  let pending = [];
  let bytes = 0;
  for (const row of rows) {
    const clause = '(' + sqlColumns.map(column => lit(value(row, column))).join(',') + ')';
    const size = Buffer.byteLength(clause);
    if (size > 85000) throw Error('单题超过导入语句上限：' + row.q_id);
    if (bytes + size > 75000) {
      statements.push('INSERT INTO ' + stage + ' VALUES\n' + pending.join(',\n') + ';');
      pending = [];
      bytes = 0;
    }
    pending.push(clause);
    bytes += size + 2;
  }
  if (pending.length) statements.push('INSERT INTO ' + stage + ' VALUES\n' + pending.join(',\n') + ';');

  // The import is a single Cloudflare D1 operation. The assertion rolls it back
  // if an ID or content collision appears after the read-only preflight.
  statements.push('CREATE TABLE ' + guard + ' (ok INTEGER NOT NULL CHECK(ok=1));');
  const assertions = [
    '(SELECT count(*) FROM ' + stage + ') = 300',
    '(SELECT count(DISTINCT text_hash) FROM ' + stage + ') = 300',
    '(SELECT count(DISTINCT semantic_sig) FROM ' + stage + ') = 300',
    '(SELECT COUNT(*) FROM (SELECT subject_key FROM ' + stage + ' GROUP BY subject_key HAVING COUNT(*)=50)) = 6',
    'NOT EXISTS (SELECT 1 FROM ' + stage + ' n LEFT JOIN manual_nodes m ON ' + nodeJoin + ' WHERE m.node_id IS NULL)',
    'NOT EXISTS (SELECT 1 FROM question_bank WHERE q_id IN (SELECT q_id FROM ' + stage + '))',
    'NOT EXISTS (SELECT 1 FROM question_bank WHERE text_hash IN (SELECT text_hash FROM ' + stage + '))',
    'NOT EXISTS (SELECT 1 FROM question_bank WHERE semantic_sig IN (SELECT semantic_sig FROM ' + stage + '))',
    'NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage=' + lit('senior') +
      ' AND q.subject_key IN (SELECT DISTINCT subject_key FROM ' + stage + ')' +
      ' AND ' + stemFold('q.stem_text') + ' IN (SELECT ' + stemFold('stem_text') + ' FROM ' + stage + '))',
    'NOT EXISTS (SELECT 1 FROM ' + stage + ' WHERE source_label <> ' + lit(SOURCE) + ')',
    'NOT EXISTS (SELECT 1 FROM ' + stage + ' WHERE NOT EXISTS (SELECT 1 FROM json_each(tags) WHERE value=' + lit(TAG) + '))',
    ...sqlColumns.map(column => 'NOT EXISTS (SELECT 1 FROM ' + stage + ' WHERE instr(' + column + ',' + lit(BLOCKED) + ') > 0)'),
  ];
  for (const assertion of assertions) statements.push('INSERT INTO ' + guard + '(ok) SELECT (' + assertion + ');');
  statements.push('INSERT INTO question_bank (' + keys + ') SELECT ' + keys + ' FROM ' + stage + ';');
  statements.push('DROP TABLE ' + stage + ';', 'DROP TABLE ' + guard + ';');
  return statements.join('\n\n') + '\n';
}

function localDryRun(rows, columns, tableSql) {
  const db = new DatabaseSync(':memory:');
  try {
    db.exec(tableSql);
    db.exec('CREATE TABLE manual_nodes(node_id TEXT PRIMARY KEY, stage TEXT, subject_key TEXT, node_level INTEGER)');
    const insert = db.prepare('INSERT OR IGNORE INTO manual_nodes VALUES (?,?,?,3)');
    for (const row of rows) insert.run(row.manual_node_id, row.stage, row.subject_key);
    const sql = sqlFile(rows, columns);
    db.exec('BEGIN');
    try {
      db.exec(sql);
      const counts = db.prepare('SELECT count(*) AS n FROM question_bank').get();
      if (counts.n !== 300) throw Error('暂存库导入校验未得到300题。');
    } finally {
      db.exec('ROLLBACK');
    }
    db.exec('BEGIN');
    try {
      db.prepare('DELETE FROM manual_nodes WHERE node_id=?').run(rows[0].manual_node_id);
      try {
        db.exec(sql);
        throw Error('缺失目录时临时导入未中止');
      } catch (error) {
        if (!String(error.message).includes('CHECK constraint failed')) throw error;
      }
      if (db.prepare('SELECT count(*) AS n FROM question_bank').get().n) throw Error('阻断后发生题目写入');
    } finally {
      db.exec('ROLLBACK');
    }
  } finally {
    db.close();
  }
}

async function wranglerPath() {
  const require = createRequire(import.meta.url);
  let installed;
  try {
    installed = join(dirname(require.resolve('wrangler/package.json')), 'bin/wrangler.js');
  } catch {
    installed = null;
  }
  const candidates = [process.env.HUBEI_PACK_WRANGLER, installed, resolve(root, '../junior-learning-platform/node_modules/wrangler/bin/wrangler.js')];
  for (const candidate of candidates.filter(Boolean)) {
    try {
      await access(candidate);
      return candidate;
    } catch { /* Try an installed workspace copy. */ }
  }
  throw Error('未找到 Wrangler。请把 HUBEI_PACK_WRANGLER 指向已认证安装的 bin/wrangler.js。');
}

async function remoteExecutor() {
  const wrangler = await wranglerPath();
  const conf = await readFile(config, 'utf8');
  if (!new RegExp('"database_name"\\s*:\\s*"' + database + '"\\s*,\\s*"database_id"\\s*:\\s*"' + databaseId + '"').test(conf))
    throw Error('Wrangler 配置中的远端数据库不匹配。');
  return async (mode, argument) => {
    const options = { cwd: root, env: { ...process.env, WRANGLER_SEND_METRICS: 'false', CI: 'true' }, maxBuffer: 16 * 1024 * 1024, timeout: 180000 };
    let output;
    for (let attempt = 0; attempt < 4; attempt++) {
      try {
        const result = await run(process.execPath, [wrangler, 'd1', 'execute', database, '--config', config, '--remote', '--json', mode, argument], options);
        output = result.stdout;
        break;
      } catch (error) {
        const message = String(error.stderr || error.stdout || error.message).slice(0, 12000);
        if (mode !== '--command' || attempt === 3 || !/7429|429|overloaded/i.test(message))
          throw Error('Wrangler D1 调用失败\n' + message);
        await delay(11000 * (attempt + 1));
      }
    }
    // Wrangler can prepend upload progress to the JSON response of --file.
    const jsonStart = output.search(/^\[\s*\{/m);
    const results = JSON.parse(jsonStart === -1 ? output : output.slice(jsonStart));
    if (!Array.isArray(results) || !results.length || results.some(result => !result.success))
      throw Error('无有效 D1 成功回执：' + JSON.stringify(results).slice(0, 1600));
    return results;
  };
}

function bySubject(rows) {
  return Object.keys(SUBJECTS).map(subject => rows.filter(row => row.subject_key === subject));
}

function manifestSQL(rows) {
  const fields = rows.map(row => [row.q_id, row.stage, row.subject_key, row.manual_node_id, row.text_hash, row.semantic_sig]);
  const manifest = 'WITH n(q_id,stage,subject_key,manual_node_id,text_hash,semantic_sig) AS (VALUES ' +
    fields.map(row => '(' + row.map(lit).join(',') + ')').join(',') + ') ';
  return manifest + [
    "SELECT 'missing_node' AS issue, n.q_id AS candidate, n.manual_node_id AS existing FROM n",
    'LEFT JOIN manual_nodes m ON ' + nodeJoin + ' WHERE m.node_id IS NULL',
    "UNION ALL SELECT 'identity', n.q_id, q.q_id FROM n JOIN question_bank q ON q.q_id=n.q_id",
    "UNION ALL SELECT 'text_hash', n.q_id, q.q_id FROM n JOIN question_bank q ON q.text_hash=n.text_hash",
  ].join('\n');
}

async function preflight(command, rows) {
  const allSignatures = rows.map(row => lit(row.semantic_sig)).join(',');
  const [result] = await command('--command',
    "SELECT 'semantic_signature' AS issue, q_id AS existing FROM question_bank WHERE semantic_sig IN (" + allSignatures + ')');
  const conflicts = [...result.results];
  for (const items of bySubject(rows)) {
    const subject = items[0].subject_key;
    const [manifest, legacy] = await command('--command', manifestSQL(items) + '; SELECT q_id,stem_text FROM question_bank WHERE stage=' + lit('senior') +
      ' AND subject_key=' + lit(subject) + ' AND manual_node_id IN (' +
      [...new Set(items.map(row => row.manual_node_id))].map(lit).join(',') + ')');
    conflicts.push(...manifest.results);
    const known = new Map(items.map(row => [exactStem(row.stem_text), row.q_id]));
    for (const row of legacy.results) {
      const candidate = known.get(exactStem(row.stem_text));
      if (candidate) conflicts.push({ issue: 'same_node_same_stem', candidate, existing: row.q_id });
    }
  }
  return conflicts;
}

async function checkContent(command, rows) {
  const errors = [];
  for (const items of bySubject(rows)) {
    for (let start = 0; start < items.length; start += 25) {
      const requested = items.slice(start, start + 25);
      const [result] = await command('--command',
        'SELECT ' + sqlColumns.join(',') + ' FROM question_bank WHERE q_id IN (' + requested.map(row => lit(row.q_id)).join(',') + ')');
      const map = new Map(result.results.map(row => [row.q_id, row]));
      for (const planned of requested) {
        const remote = map.get(planned.q_id);
        const differences = remote ? sqlColumns.filter(column => value(planned, column) !== value(remote, column)) : ['missing'];
        if (differences.length) errors.push([planned.q_id, differences]);
      }
    }
  }
  if (errors.length) throw Error('远端逐题回读不一致：' + JSON.stringify(errors).slice(0, 12000));
}

async function verify(command, rows) {
  await checkContent(command, rows);
  const arr = await command('--command', [
    'SELECT q.subject_key AS subject, q.question_type AS type, COUNT(*) AS questions, COUNT(DISTINCT q.manual_node_id) AS nodes,',
    'SUM(q.points) AS points, SUM(CASE WHEN m.node_id IS NULL THEN 1 ELSE 0 END) AS bad_node,',
    'SUM(CASE WHEN q.source_label <> ' + lit(SOURCE) + ' THEN 1 ELSE 0 END) AS bad_label,',
    'SUM(CASE WHEN NOT EXISTS (SELECT 1 FROM json_each(q.tags) WHERE value=' + lit(TAG) + ') THEN 1 ELSE 0 END) AS missing_tag,',
    'SUM(CASE WHEN ' + sqlColumns.map(column => 'instr(q.' + column + ',' + lit(BLOCKED) + ')>0').join(' OR ') + ' THEN 1 ELSE 0 END) AS blocked_word,',
    "SUM(CASE WHEN length(q.diagram_svg) > 0 THEN 1 ELSE 0 END) AS svg,",
    "SUM(CASE WHEN length(q.listening_audio_url)>0 OR length(q.listening_script)>0 OR q.question_type LIKE '%听力%' THEN 1 ELSE 0 END) AS listening",
    'FROM question_bank q LEFT JOIN manual_nodes m ON m.node_id=q.manual_node_id AND m.stage=q.stage AND m.subject_key=q.subject_key AND m.node_level=3',
    'WHERE ' + prefixMatch + ' GROUP BY q.subject_key,q.question_type ORDER BY q.subject_key,q.question_type;',
    'SELECT COUNT(*) AS n,COUNT(DISTINCT q_id) AS ids,COUNT(DISTINCT text_hash) AS text_hashes,',
    'COUNT(DISTINCT semantic_sig) AS semantic_signatures,COUNT(DISTINCT manual_node_id) AS nodes',
    'FROM question_bank WHERE ' + prefixMatch + ';',
    'SELECT name FROM sqlite_master WHERE name IN (' + lit(stage) + ',' + lit(guard) + ');',
  ].join('\n'));
  const grouped = arr[0].results;
  const totals = arr[1].results[0];
  if (totals.n !== 300 || totals.ids !== 300 || totals.text_hashes !== 300 || totals.semantic_signatures !== 300 ||
      arr[2].results.length || grouped.some(x => x.bad_node || x.bad_label || x.missing_tag || x.blocked_word || x.listening))
    throw Error('远端总量、独立指纹、标签、目录或禁用词校验失败');
  for (const subject of Object.keys(SUBJECTS)) {
    if (grouped.filter(r => r.subject === subject).reduce((n, row) => n + row.questions, 0) !== 50)
      throw Error('远端学科分布错误：' + subject);
  }
  return { totals, grouped, bySubject: Object.keys(SUBJECTS).map(subject => ({
    subject, label: SUBJECTS[subject], rows: rows.filter(row => row.subject_key === subject).length,
    nodes: new Set(rows.filter(row => row.subject_key === subject).map(row => row.manual_node_id)).size,
  })) };
}

const mode = process.argv[2];
if (!['--check', '--apply', '--verify'].includes(mode)) throw Error('用法：node ' + basename(import.meta.url) + ' --check | --apply | --verify');
const rows = await loadRows();
const command = await remoteExecutor();
const [columnsResult, tableResult, identityResult] = await command('--command',
  "PRAGMA table_info(question_bank); SELECT sql FROM sqlite_master WHERE name='question_bank'; " +
  'SELECT count(*) AS n FROM question_bank WHERE ' + prefixMatch + ';');
const columns = new Map(columnsResult.results.map(column => [column.name, column]));
for (const column of sqlColumns) {
  if (!columns.has(column) && !(column in schemaChanges)) throw Error('远端缺少现有必需字段：' + column);
}
const already = identityResult.results[0].n;
let details;
let operation = 'read-only';
let receipt;
if (mode === '--verify' || already === 300) {
  details = await verify(command, rows);
  operation = 'verified-existing';
} else {
  if (already) throw Error('远端已有不完整同批 ID，终止以保护现有记录：' + already);
  const conflicts = await preflight(command, rows);
  if (conflicts.length) throw Error('远端预检发现冲突或缺失节点\n' + JSON.stringify(conflicts).slice(0, 18000));
  const tableSql = tableResult.results[0].sql;
  localDryRun(rows, columns, tableSql);
  details = { localRows: rows.length, missingNodes: 0, conflicts: 0, blockedWord: 0, columnsToAdd: schemaSQL(columns).length };
  if (mode === '--apply') {
    const filename = join(folder, 'import.sql');
    await writeFile(filename, sqlFile(rows, columns), 'utf8');
    const result = await command('--file', filename);
    receipt = result.map(({ success, meta }) => ({ success, meta }));
    details = await verify(command, rows);
    operation = 'inserted-and-verified';
  }
}
const report = { database, databaseId, remote: true, operation, ...details };
if (receipt) report.receipt = receipt;
if (mode !== '--check') await writeFile(join(folder, 'receipt.json'), JSON.stringify(report, null, 2) + '\n', 'utf8');
console.log(JSON.stringify(report, null, 2));
