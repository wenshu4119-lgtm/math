import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { chinese01 } from './languages-cn-01.mjs';
import { chinese02 } from './languages-cn-02.mjs';
import { chinese03 } from './languages-cn-03.mjs';
import { english01 } from './languages-en-01.mjs';
import { english02 } from './languages-en-02.mjs';
import { english03 } from './languages-en-03.mjs';
import { validateLanguageRows } from './languages-common.mjs';

const baseline = JSON.parse(readFileSync(new URL('./audit-gap-report.json', import.meta.url), 'utf8'));

for (const [subject, rows, file] of [
  ['senior_chinese', chinese01, 'languages-cn-01.ndjson'],
  ['senior_chinese', chinese02, 'languages-cn-02.ndjson'],
  ['senior_chinese', chinese03, 'languages-cn-03.ndjson'],
  ['senior_english', english01, 'languages-en-01.ndjson'],
  ['senior_english', english02, 'languages-en-02.ndjson'],
  ['senior_english', english03, 'languages-en-03.ndjson']
]) {
  validateLanguageRows(rows);
  const coverage = new Map();
  for (const row of rows) {
    assert.equal(row.subject, subject);
    coverage.set(row.node_id, (coverage.get(row.node_id) || 0) + 1);
  }
  for (const [id, count] of coverage) {
    const leaf = baseline.subjects[subject].gaps.find(leaf => leaf.node_id === id);
    assert.equal(count, leaf?.gap, `${id}: supplemental group must match the baseline gap`);
  }
  writeFileSync(new URL(file, import.meta.url), `${rows.map(row => JSON.stringify(row)).join('\n')}\n`, { encoding: 'utf8' });
  console.log(`${subject}: ${rows.length} rows for ${coverage.size} leaves`);
}
