import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { ident, query } from './d1.mjs';

export const prohibited = String.fromCodePoint(0x517c, 0x804c);
const encoded = /(?:兼|\\u517c)(?:职|\\u804c)/iu;
export const hasProhibited = value => encoded.test(value);

function hasTerm(column) {
  const value = `CAST(${ident(column)} AS TEXT)`;
  return `(instr(${value},char(20860,32844))>0 OR (instr(${value},char(92))>0 AND (`
    + `instr(lower(${value}),char(92)||'u517c'||char(92)||'u804c')>0 OR `
    + `instr(lower(${value}),char(92)||'u517c'||char(32844))>0 OR `
    + `instr(lower(${value}),char(20860,92)||'u804c')>0)))`;
}

export async function auditDatabase() {
  const catalog = await query(`SELECT name FROM sqlite_schema WHERE type='table'
    AND name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name`);
  const batches = Array.from({ length: Math.ceil(catalog.length / 15) }, (_, index) => catalog.slice(index * 15, index * 15 + 15));
  const inspected = await Promise.allSettled(batches.map(async batch => {
    const columns = await query(batch.map(({ name }) => `PRAGMA table_xinfo(${ident(name)});`).join('\n'));
    let index = -1;
    const metadata = columns.map(column => {
      if (column.cid === 0) index += 1;
      return { table_name: batch[index].name, column_name: column.name };
    });
    assert.equal(index + 1, batch.length, '全库审查无法枚举部分表的列');
    return metadata;
  }));
  const metadata = inspected.flatMap(result => {
    if (result.status === 'rejected') throw result.reason;
    return result.value;
  });
  assert.ok(metadata.some(row => row.table_name === 'question_bank' && row.column_name === 'stem_text'), '全库审查未取得表结构');
  const tables = Map.groupBy(metadata, row => row.table_name);
  const statements = [...tables].map(([table, columns]) => ({ table, columns,
    sql: `SELECT ${columns.map(({ column_name }) => `COALESCE(SUM(${hasTerm(column_name)}),0) AS ${ident(column_name)}`).join(',')}
      FROM ${ident(table)};`
  }));
  const chunks = [];
  for (const statement of statements) {
    const last = chunks.at(-1);
    if (!last || last.map(item => item.sql.length).reduce((a,b) => a+b, 0) + statement.sql.length > 22_000) chunks.push([statement]);
    else last.push(statement);
  }

  const completed = await Promise.allSettled(chunks.map(async chunk => {
    const counts = await query(chunk.map(item => item.sql).join('\n'));
    assert.equal(counts.length, chunk.length, '全库审查返回的表数不匹配');
    return counts.flatMap((row, index) => {
      const { table, columns } = chunk[index];
      assert.equal(Object.keys(row).length, columns.length, `${table} 审查列数不匹配`);
      return Object.entries(row).filter(([, n]) => n > 0).map(([column, rows]) => ({ table, column, rows }));
    });
  }));
  const hits = [];
  for (const result of completed) {
    if (result.status === 'rejected') throw result.reason;
    hits.push(...result.value);
  }
  const definitions = await query(`SELECT name FROM sqlite_schema WHERE instr(COALESCE(sql,''),char(20860,32844))>0`);
  return { tables: tables.size, columns: metadata.length, hits, definitions: definitions.map(row => row.name) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = await auditDatabase();
  console.log(JSON.stringify(result, null, 2));
  if (result.hits.length || result.definitions.length) process.exitCode = 1;
}
