import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { assemblePassageRow, validateAssembledRow } from './schema-builder.mjs';

const HERE = fileURLToPath(new URL('.', import.meta.url));
const batchArg = process.argv[2];
if (!batchArg) {
  console.error('Usage: node validate-batch.mjs batch_01.mjs');
  process.exit(1);
}

const mod = await import(pathToFileURL(join(HERE, batchArg)).href);
const sets = mod.EXAM_SETS || [];
if (sets.length !== 2) {
  console.error(`Expected 2 sets in ${batchArg}, found ${sets.length}`);
  process.exit(1);
}

let count = 0;
const allErrors = [];
const qids = new Set();

for (const setObj of sets) {
  const passages = setObj.passages || [];
  if (passages.length !== 9) {
    allErrors.push(`${setObj.paper_region}: expected 9 passages, got ${passages.length}`);
  }
  for (const spec of passages) {
    if (qids.has(spec.q_id)) allErrors.push(`Duplicate q_id: ${spec.q_id}`);
    qids.add(spec.q_id);
    const row = assemblePassageRow(spec, setObj);
    const errs = validateAssembledRow(row);
    allErrors.push(...errs);
    count += 1;
  }
}

if (allErrors.length) {
  console.error('VALIDATION FAILED:\n' + allErrors.join('\n'));
  process.exit(1);
}

console.log(JSON.stringify({ ok: true, batch: batchArg, sets: sets.length, passages: count }));
