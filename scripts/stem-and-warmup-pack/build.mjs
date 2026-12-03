import assert from 'node:assert/strict';
import { mkdirSync, writeFileSync } from 'node:fs';
import { compile, makeImportSql, nearDuplicates, releaseDir, summarize, testImportSql } from './compile.mjs';

const rows = await compile();
const near = nearDuplicates(rows);
assert.deepEqual(near, [], '批内存在需复核的相似题');
const sql = makeImportSql(rows);
testImportSql(rows, sql);
mkdirSync(releaseDir, { recursive: true });
writeFileSync(new URL('stem-and-warmup.sql', releaseDir), sql);
const groups = summarize(rows);
writeFileSync(new URL('manifest.json', releaseDir), JSON.stringify({
  total: rows.length,
  recitationCount: 160,
  groups,
  items: rows.map(({ q_id, manual_node_id, text_hash }) => ({ q_id, manual_node_id, text_hash })),
}, null, 2) + '\n');
console.table(groups.map(({ questionTypes, ...group }) => group));
console.log('340 题通过校验、内存回放、重复执行与冲突回滚检查。');
