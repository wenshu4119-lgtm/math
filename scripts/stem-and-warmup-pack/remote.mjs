import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';
import { computeTextHash } from '../../question-ingestor.mjs';
import { compile, compileRecitations, forbidden, makeImportSql, nearDuplicates, packId, releaseDir, sqlValue, summarize } from './compile.mjs';

const run = promisify(execFile);
const database = 'mingshi-planning-db';
const [mode, wrangler] = process.argv.slice(2);
assert.ok(['check', 'apply', 'verify'].includes(mode) && wrangler, '用法 node remote.mjs <check|apply|verify> <Wrangler bin/wrangler.js>');
const repo = fileURLToPath(new URL('../../', import.meta.url));
const releaseSql = new URL('stem-and-warmup.sql', releaseDir);
const rowScope = `q_id GLOB '${packId}_*'`;

function runWrangler(args) {
  return run(process.execPath, [wrangler, 'd1', 'execute', database, '--remote', ...args], {
    cwd: repo, maxBuffer: 32 * 1024 * 1024, env: { ...process.env, WRANGLER_SEND_METRICS: 'false' },
  });
}

async function query(command) {
  const { stdout } = await runWrangler(['--json', '--command', command]);
  const result = JSON.parse(stdout);
  assert.ok(Array.isArray(result) && result.every(item => item.success), '远端 D1 命令未成功');
  return result[0].results;
}

function checkCurrent(existing, expected, key) {
  const expectedRows = new Map(expected.map(row => [row[key], row]));
  for (const row of existing) {
    assert.ok(expectedRows.has(row[key]), `远端批次存在未知编号 ${row[key]}`);
    assert.deepEqual(row, expectedRows.get(row[key]), `远端批次存在同编号异内容 ${row[key]}`);
  }
}

const questions = await compile();
const { bank, presets } = compileRecitations(questions);
const tables = [
  ['question_bank', questions, 'q_id', rowScope],
  ['art_recitation_bank', bank, 'item_id', `item_id GLOB '${packId}_recite_*'`],
  ['recitation_items', presets, 'item_id', `item_id GLOB '${packId}_recite_*'`],
];
async function current() {
  const results = await Promise.allSettled(tables.map(([table, rows, key, filter]) =>
    query(`SELECT ${Object.keys(rows[0]).join(', ')} FROM ${table} WHERE ${filter} ORDER BY ${key}`)));
  for (const result of results) if (result.status === 'rejected') throw result.reason;
  return results.map((result, index) => {
    const [, rows, key] = tables[index];
    checkCurrent(result.value, rows, key);
    return result.value;
  });
}
const requiredNodes = new Map(questions.map(row => [row.manual_node_id, row.subject_key]));
const existing = await current();

if (mode !== 'verify') {
  const subjects = [...new Set(questions.map(row => row.subject_key))];
  const hashes = questions.map(row => sqlValue(row.text_hash)).join(',');
  const nodes = [...requiredNodes.keys()].map(sqlValue).join(',');
  const clozeConflicts = bank.map(row => sqlValue(row.content_hash)).join(',');
  const clozeTexts = bank.map(row => sqlValue(row.content_text)).join(',');
  const checks = await Promise.allSettled([
    query(`SELECT node_id, stage, subject_key FROM manual_nodes WHERE node_id IN (${nodes})`),
    query(`SELECT q_id, text_hash FROM question_bank WHERE NOT (${rowScope}) AND text_hash IN (${hashes})`),
    query(`SELECT item_id FROM art_recitation_bank WHERE source_type <> '${packId}' AND content_hash IN (${clozeConflicts})`),
    query(`SELECT item_id FROM art_recitation_bank WHERE source_type <> '${packId}' AND content_text IN (${clozeTexts})`),
    ...subjects.map(subject => query(`SELECT q_id, subject_key, stem_text FROM question_bank WHERE subject_key = ${sqlValue(subject)}
      AND NOT (${rowScope}) AND length(trim(stem_text)) > 0`)),
  ]);
  for (const check of checks) if (check.status === 'rejected') throw check.reason;
  const [actualNodes, hashConflicts, clozeHashConflicts, clozeTextConflicts, ...data] = checks.map(check => check.value);
  assert.deepEqual(hashConflicts, [], '题干指纹与远端已有题冲突');
  assert.deepEqual([...clozeHashConflicts, ...clozeTextConflicts], [], '挖空条与远端已有条目冲突');
  assert.equal(actualNodes.length, requiredNodes.size, '远端目录有缺失的节点');
  for (const node of actualNodes) {
    assert.equal(node.stage, 'senior', `${node.node_id} 远端学段不符`);
    assert.equal(node.subject_key, requiredNodes.get(node.node_id), `${node.node_id} 远端学科不符`);
  }
  const prior = data.flat();
  const questionHashes = new Map(questions.map(row => [row.text_hash, row.q_id]));
  const recomputed = prior.flatMap(row => {
    const qId = questionHashes.get(computeTextHash(row.stem_text));
    return qId ? [{ qId, existingId: row.q_id }] : [];
  });
  assert.deepEqual(recomputed, [], '重新计算远端题干指纹时发现重复题');
  const near = nearDuplicates(questions, prior);
  assert.deepEqual(near, [], '远端存在需复核的相似题');
  console.log(`远端预查通过。${requiredNodes.size} 个目录节点有效，与 ${prior.length} 道相关学科既有题比对无冲突。批次已存在 ${existing[0].length} 题。`);
  if (mode === 'apply') {
    assert.equal(readFileSync(releaseSql, 'utf8'), makeImportSql(questions), '发布 SQL 与当前题目不一致');
    await runWrangler(['--file', fileURLToPath(releaseSql), '--yes']);
  }
}

if (mode !== 'check') {
  const [verified, bankRows, presetRows] = mode === 'verify' ? existing : await current();
  assert.equal(verified.length, questions.length, '远端回查总数不符');
  assert.equal(bankRows.length, bank.length, '远端背诵索引数量不符');
  assert.equal(presetRows.length, presets.length, '远端预设挖空条数量不符');
  assert.ok([...verified, ...bankRows, ...presetRows].every(row => !JSON.stringify(row).includes(forbidden)), '远端回查发现禁用字样');
  const nodes = await query(`SELECT q.q_id FROM question_bank q LEFT JOIN manual_nodes n
    ON n.node_id = q.manual_node_id AND n.stage = q.stage AND n.subject_key = q.subject_key
    WHERE q.${rowScope} AND n.node_id IS NULL`);
  assert.equal(nodes.length, 0, '远端回查发现目录关联丢失');
  const conflicts = await query(`SELECT q.q_id, old.q_id AS existing_id FROM question_bank q JOIN question_bank old
    ON old.text_hash = q.text_hash AND old.q_id <> q.q_id WHERE q.${rowScope}`);
  assert.equal(conflicts.length, 0, '远端回查发现指纹冲突');
  const groups = summarize(questions);
  writeFileSync(new URL('remote-receipt.json', releaseDir), JSON.stringify({
    database, remote: true, total: verified.length, nodeCount: requiredNodes.size, recitationCount: presetRows.length,
    invalidNodes: nodes.length, hashConflicts: conflicts.length, forbiddenTextCount: 0,
    inserted: mode === 'apply' ? verified.length - existing[0].length : null,
    verifiedAt: new Date().toISOString(), groups,
  }, null, 2) + '\n');
  console.table(groups.map(({ questionTypes, ...group }) => group));
  console.log(`远端 D1 ${database} 已逐行回查 ${verified.length} 题和 ${presetRows.length} 条配套挖空条。`);
}
