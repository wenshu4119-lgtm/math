/** Audit every D1 senior-geography question against its archived package.
 * --apply repairs only rows whose old stem, extracted options and fingerprints
 * exactly reproduce the legacy splitter. Notes are counted, never modified.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  normalizeQuestionItem, runWranglerD1Sql, splitEmbeddedOptionsFromStem, trialContent, trialId
} from '../import_gpt_json.mjs';
import { computeTextHash, computeSemanticSignature } from '../question-ingestor.mjs';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const scope = "stage='senior' AND subject_key='geo'";
const repairedFields = ['stem_text', 'options_json', 'text_hash', 'semantic_sig'];
const own = (obj, keys) => Object.fromEntries(keys.map(k => [k, obj[k]]));
const same = (row, expected) => Object.entries(expected).every(([k, v]) => row[k] === v);
const query = sql => runWranglerD1Sql(sql, {useCommand:true}).results;

function literal(value) {
  if (value == null) return 'NULL';
  const s = String(value);
  return /[\r\n]/.test(s) ? `CAST(X'${Buffer.from(s).toString('hex')}' AS TEXT)` : `'${s.replaceAll("'", "''")}'`;
}

function archiveIndex(base) {
  const index = new Map();
  for (const entry of fs.readdirSync(base, {recursive:true, withFileTypes:true})) {
    const dir = entry.parentPath;
    if (!entry.isFile() || path.basename(dir) !== '已入库' || !entry.name.endsWith('.json')) continue;
    const file = path.join(dir, entry.name);
    const data = JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
    if (!Array.isArray(data)) continue;
    for (const [i, raw] of data.entries()) {
      if (raw.subject !== '高中地理' && !(raw.stage === 'senior' && raw.subject_key === 'geo')) continue;
      const q = normalizeQuestionItem(raw, i, {}, file, true);
      const id = trialId(q);
      const record = { file: path.relative(root, file), no:q.seqLabel, q, raw, expected: {
        ...trialContent(q), stage:q.stage, subject_key:q.subjectKey, source_file_name:q.sourceFileName,
        difficulty:q.difficulty, question_type:q.questionType
      }};
      if (raw.manual_node_id) record.expected.manual_node_id = raw.manual_node_id;
      if (!index.has(id)) index.set(id, []);
      index.get(id).push(record);
    }
  }
  return index;
}

// Require both the physical truncation and the exact pre-repair dedup fingerprints.
function oldFields(record) {
  if (record.q.questionType === '选择' || record.q.options.length || !Array.isArray(record.raw.options) ||
      record.raw.options.length || !record.q.stem) return null;
  const split = splitEmbeddedOptionsFromStem(record.q.stem);
  if (!split.options.length || split.stem === record.q.stem) return null;
  return {
    stem_text:split.stem, options_json:JSON.stringify(split.options),
    text_hash:computeTextHash(split.stem), semantic_sig:computeSemanticSignature(split.stem)
  };
}

function retrieve(ids) {
  const rows = [];
  for (let i = 0; i < ids.length; i += 60) {
    const group = ids.slice(i, i + 60);
    rows.push(...query(`SELECT * FROM question_bank WHERE ${scope} AND q_id IN (${group.map(literal)})`));
  }
  return rows;
}

function applyRepairs(edits) {
  if (!edits.length) return;
  const stmts = [];
  for (const {row, next} of edits) {
    const identity = `${scope} AND q_id=${literal(row.q_id)} AND source_file_name IS ${literal(row.source_file_name)}`;
    const guard = [...repairedFields, 'answer_text', 'question_type'].map(k => `${k} IS ${literal(row[k])}`).join(' AND ');
    const desired = repairedFields.map(k => `${k}=${literal(next[k])}`);
    stmts.push(`UPDATE question_bank SET ${desired.join(',')} WHERE ${identity} AND ${guard};`);
    stmts.push(`SELECT json(CASE WHEN EXISTS (SELECT 1 FROM question_bank WHERE ${identity} AND ${desired.join(' AND ')}) THEN 'true' ELSE 'concurrent content edit' END);`);
  }
  runWranglerD1Sql(stmts.join('\n'));
  const stored = new Map(retrieve(edits.map(e => e.row.q_id)).map(row => [row.q_id, row]));
  for (const {row, next} of edits) {
    if (!stored.has(row.q_id) || !same(stored.get(row.q_id), next)) throw Error('Write readback differs for ' + row.q_id);
  }
}

function main(argv) {
  const base = path.join(root, 'output', 'exam-json');
  const ids = query(`SELECT q_id FROM question_bank WHERE ${scope} ORDER BY q_id`).map(r => r.q_id);
  const index = archiveIndex(base);
  const rows = retrieve(ids);
  if (rows.length !== ids.length) throw Error('The scoped question set changed during the audit; retry.');
  const edits = [], differences = [], missing = [], fingerprints = new Map();
  for (const row of rows) {
    const matches = index.get(row.q_id);
    if (!matches?.length) { missing.push(row.q_id); continue; }
    const versions = matches.map(record => {
      const fields = Object.keys(record.expected).filter(k => row[k] !== record.expected[k]);
      return {record, fields, old:oldFields(record)};
    }).sort((a,b) => a.fields.length - b.fields.length);
    for (const {record, old} of versions) {
      if (old && row.source_file_name === record.expected.source_file_name &&
          row.answer_text === record.expected.answer_text) {
        if (!fingerprints.has(row.q_id)) fingerprints.set(row.q_id, new Set());
        fingerprints.get(row.q_id).add(old.stem_text);
      }
    }
    if (!versions[0].fields.length) continue;
    const historical = versions.find(v => v.old && same(row, v.old) &&
      row.source_file_name === v.record.expected.source_file_name &&
      row.question_type === v.record.expected.question_type && row.answer_text === v.record.expected.answer_text);
    if (historical) {
      const next = own(historical.record.expected, repairedFields);
      edits.push({row, next, no:historical.record.no, file:historical.record.file});
    }
    const chosen = historical || versions[0];
    const unexplained = chosen.fields.filter(k => !historical || !repairedFields.includes(k));
    if (unexplained.length) differences.push({id:row.q_id, no:chosen.record.no, file:chosen.record.file, fields:unexplained});
  }

  const apply = argv.includes('--apply');
  if (apply) applyRepairs(edits);
  const notes = [], noteIds = [...fingerprints.keys()];
  for (let i = 0; i < noteIds.length; i += 100) {
    const group = noteIds.slice(i, i + 100).map(literal);
    const selected = query(`SELECT source_question_id, note_type, content_json FROM student_study_notes WHERE subject='geo' AND source_question_id IN (${group})`);
    for (const note of selected) {
      const content = JSON.parse(note.content_json || '{}');
      if (fingerprints.get(note.source_question_id)?.has((content.geoStudy || content.questionStudy)?.stem)) {
        notes.push({question_id:note.source_question_id, type:note.note_type});
      }
    }
  }
  const summary = {
    checked_at:new Date().toISOString(), total:ids.length, matched:ids.length-missing.length,
    status:apply ? 'applied-and-read-back' : 'audit', repairs:edits.map(({row,next,no,file}) => ({
      id:row.q_id, file, no, stem_before:row.stem_text.length, stem_after:next.stem_text.length,
      options_before:JSON.parse(row.options_json).length, options_after:JSON.parse(next.options_json).length
    })), other_differences:differences, no_archive:missing, stale_note_snapshots:notes
  };
  const reportArg = argv.indexOf('--report');
  if (reportArg >= 0) {
    const report = path.resolve(argv[reportArg+1]);
    fs.mkdirSync(path.dirname(report), {recursive:true});
    fs.writeFileSync(report, JSON.stringify(summary, null, 2)+'\n', 'utf8');
  }
  console.log(JSON.stringify(summary));
}

main(process.argv.slice(2));
