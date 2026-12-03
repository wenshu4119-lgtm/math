import { pathToFileURL } from 'node:url';
import { d1Execute, query, sqlName, sqlValue } from './d1.mjs';

export const forbidden = String.fromCodePoint(20860, 32844);

export async function auditForbidden() {
  const schema = await query(`SELECT type, name, sql FROM sqlite_schema
    WHERE name NOT GLOB 'sqlite_*' AND name NOT GLOB '_cf_*' ORDER BY name`);
  const schemaMatches = schema.filter(row => Object.values(row).some(value => value?.includes(forbidden)))
    .map(({ type, name }) => ({ type, name }));
  const tables = schema.filter(row => row.type === 'table');
  const columns = await query(`SELECT s.name AS table_name, p.name AS column_name
    FROM sqlite_schema s JOIN pragma_table_xinfo(s.name) p
    WHERE s.type = 'table' AND s.name NOT GLOB 'sqlite_*' AND s.name NOT GLOB '_cf_*' AND p.hidden <> 1
    ORDER BY s.name,p.cid`);
  const escaped = sqlValue([...forbidden].map(letter => `\\u${letter.charCodeAt(0).toString(16)}`).join(''));
  const statements = tables.map(({ name }) => {
    const fields = columns.filter(column => column.table_name === name).map(column => column.column_name);
    const counts = fields.map((name, index) => {
      const column = sqlName(name);
      return `coalesce(sum(CASE WHEN typeof(${column})='text' AND (instr(${column},char(20860,32844))>0 OR instr(lower(${column}),${escaped})>0) THEN 1 ELSE 0 END),0) AS c${index}`;
    });
    const report = fields.flatMap((name, index) => [sqlValue(name), `c${index}`]).join(',');
    return `SELECT ${sqlValue(name)} AS table_name,json_object(${report}) AS counts FROM (SELECT ${counts.join(',')} FROM ${sqlName(name)})`;
  });
  const batches = [];
  let batch = [];
  for (const statement of statements) {
    if (batch.join('; ').length + statement.length > 11_500) {
      batches.push(batch.join('; '));
      batch = [];
    }
    batch.push(statement);
  }
  if (batch.length) batches.push(batch.join('; '));
  const rows = [];
  for (let i = 0; i < batches.length; i += 3) {
    const checks = await Promise.allSettled(batches.slice(i, i + 3).map(sql => d1Execute('--command', sql)));
    for (const check of checks) {
      if (check.status === 'rejected') throw check.reason;
      rows.push(...check.value.flatMap(set => set.results));
    }
  }
  const hits = rows.flatMap(row => Object.entries(JSON.parse(row.counts))
    .filter(([, count]) => count > 0)
    .map(([column, count]) => ({ table: row.table_name, column, count })));
  return { tablesScanned: tables.length, columnsScanned: columns.length, schemaMatches, hits,
    matchedCells: hits.reduce((total, row) => total + row.count, 0) };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  console.log(JSON.stringify(await auditForbidden(), null, 2));
}
