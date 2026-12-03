import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { identifier, query } from './d1.mjs';

export const prohibited = /(?:兼|\\u517c)(?:职|\\u804c)/iu;

function predicate(sqlValue) {
  const value = `CAST(${sqlValue} AS TEXT)`;
  return `(instr(${value},char(20860,32844))>0 OR (instr(${value},char(92))>0 AND (` +
    `instr(lower(${value}),char(92)||'u517c'||char(92)||'u804c')>0 OR ` +
    `instr(lower(${value}),char(92)||'u517c'||char(32844))>0 OR ` +
    `instr(lower(${value}),char(20860,92)||'u804c')>0)))`;
}

async function retrieveChunks(chunks, run) {
  const results = await Promise.allSettled(chunks.map(run));
  const errors = results.filter(result => result.status === 'rejected').map(result => result.reason);
  if (errors.length) throw new AggregateError(errors, errors.map(error => error.message).join('\n'));
  return results.flatMap(result => result.value);
}

export async function auditDatabase() {
  const [tableRows, schemaHits] = await query(`SELECT name FROM sqlite_schema WHERE type='table'
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name;
    SELECT name FROM sqlite_schema WHERE ${predicate('sql')} OR ${predicate('name')};`);
  const tableBatches = [];
  for (let start = 0; start < tableRows.length; start += 15) tableBatches.push(tableRows.slice(start, start + 15));
  const metadata = await retrieveChunks(tableBatches, async tables => {
    const columnSets = await query(tables.map(({ name }) => `PRAGMA table_xinfo(${identifier(name)});`).join('\n'));
    assert.equal(columnSets.length, tables.length, '审计缺少表的元数据。');
    return tables.map(({ name }, index) => {
      const columns = columnSets[index].map(column => column.name);
      assert.ok(columns.length && columns.every(Boolean), `审计缺少 ${name} 的列信息。`);
      return { name, columns };
    });
  });
  const chunks = [];
  let length = 0;
  for (const { name, columns } of metadata) {
    const aggregates = columns.map(column => `COALESCE(SUM(${predicate(identifier(column))}),0) AS ${identifier(column)}`);
    const sql = `SELECT ${aggregates.join(',')} FROM ${identifier(name)};`;
    if (!chunks.length || length + sql.length > 18_000) {
      chunks.push([]);
      length = 0;
    }
    chunks.at(-1).push({ name, columns, sql });
    length += sql.length;
  }
  const hits = await retrieveChunks(chunks, async batch => {
    const counts = await query(batch.map(item => item.sql).join('\n'));
    assert.equal(counts.length, batch.length, '审计返回的表数不匹配。');
    return batch.flatMap(({ name, columns }, index) => {
      assert.equal(counts[index].length, 1, `${name} 审计缺少计数。`);
      const row = counts[index][0];
      assert.equal(Object.keys(row).length, columns.length, `${name} 审计列数不匹配。`);
      return Object.entries(row).filter(([, n]) => n > 0).map(([column, rows]) => ({ table: name, column, rows }));
    });
  });
  return { tables: metadata.length, columns: metadata.reduce((sum, table) => sum + table.columns.length, 0),
    hits, schemaHits: schemaHits.map(row => row.name) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await auditDatabase();
  console.log(JSON.stringify(result, null, 2));
  if (result.hits.length || result.schemaHits.length) process.exitCode = 1;
}
