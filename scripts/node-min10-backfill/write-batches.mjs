import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { computeSemanticSignature, computeSimilarityScore, computeTextHash } from '../../question-ingestor.mjs';
import { validateQuestionQualityGate } from '../../question-quality-gate.mjs';
import { database, directory, namespace, quote, remote, subjects, terminal, usable, writtenNode } from './d1.mjs';

const stemSubjects = new Set(['math','phys','chem','bio']);
const studyColumns = { math: 'math_study', en: 'en_study', cn: 'cn_study', hist: 'hist_study', politics: 'politics_study' };
const difficultyKeys = { 基础: 'basic', 中等: 'intermediate', 压轴: 'advanced' };
const targets = { basic: 5, intermediate: 4, advanced: 1 };
const digest = value => createHash('sha256').update(value).digest('hex');
const present = value => typeof value === 'string' && value.trim().length > 0;

function validateSvg(svg) {
  if (!/^<svg\b[\s\S]*<\/svg>$/u.test(svg) || !/\bviewBox\s*=/.test(svg)) return false;
  if (/<!|<\?|\bon[a-z]+\s*=|\b(?:href|src|style)\s*=|url\s*\(\s*(?!#)|@import|javascript:/iu.test(svg)) return false;
  const allowed = new Set(['svg','g','path','line','polyline','polygon','rect','circle','ellipse','text','tspan','title','desc','defs','marker','pattern','clipPath','linearGradient','stop']);
  return [...svg.matchAll(/<\/?([\w:.-]+)/g)].every(tag => allowed.has(tag[1]));
}

function formulaAtoms(formula) {
  const parts = formula.match(/[A-Z][a-z]?|\d+|[()]/g) ?? [];
  if (!parts.length || parts.join('') !== formula) throw new Error(`Unsupported formula ${formula}`);
  const groups = [new Map()];
  for (let index = 0; index < parts.length; index += 1) {
    const part = parts[index];
    if (part === '(') {
      groups.push(new Map());
      continue;
    }
    const next = parts[index + 1];
    const multiplier = /^\d+$/.test(next ?? '') ? Number(next) : 1;
    if (!Number.isSafeInteger(multiplier) || multiplier < 1) throw new Error('Invalid atom multiplicity');
    if (/^\d+$/.test(next ?? '')) index += 1;
    if (part === ')') {
      if (groups.length < 2) throw new Error(`Unmatched parentheses in ${formula}`);
      const group = groups.pop();
      if (!group.size) throw new Error(`Empty group in ${formula}`);
      for (const [element, count] of group) {
        const parent = groups.at(-1);
        parent.set(element, (parent.get(element) ?? 0) + count * multiplier);
      }
    } else {
      if (!/^[A-Z]/.test(part)) throw new Error(`Unexpected formula token ${part}`);
      const group = groups.at(-1);
      group.set(part, (group.get(part) ?? 0) + multiplier);
    }
  }
  if (groups.length !== 1) throw new Error(`Unmatched parentheses in ${formula}`);
  return groups[0];
}

function sideTotals(side) {
  if (!Array.isArray(side) || !side.length) throw new Error('Missing reaction side');
  const counts = new Map();
  let charge = 0;
  for (const { formula, coefficient = 1, ion_charge = 0 } of side) {
    if (!Number.isSafeInteger(coefficient) || coefficient < 1 || !Number.isSafeInteger(ion_charge)) {
      throw new Error('Invalid stoichiometry');
    }
    for (const [atom,count] of formulaAtoms(formula)) counts.set(atom, (counts.get(atom) ?? 0) + coefficient * count);
    charge += coefficient * ion_charge;
  }
  return JSON.stringify([[...counts.entries()].sort(), charge]);
}

function validateChemistry(item) {
  const copy = [item.stem_text, item.answer_text, item.analysis_text, ...item.options.map(option => option.text)].join('\n');
  const formula = String.raw`(?:[A-Z][a-z]?(?:[0-9₂-₉]*))+`;
  const plusEquation = new RegExp(`${formula}\\s*[＋+]\\s*\\d*\\s*${formula}\\s*[=＝]\\s*\\d*\\s*${formula}`, 'u');
  if ((/→|⇌|⟶/.test(copy) || plusEquation.test(copy)) && !item.equations?.length) {
    throw new Error('Chemical equation needs structured atom and charge verification');
  }
  for (const { reactants, products } of item.equations ?? []) {
    if (sideTotals(reactants) !== sideTotals(products)) throw new Error('Conservation of atoms or charge failed');
  }
}

function textbookCitation(ref) {
  if (!ref || !present(ref.edition) || !present(ref.volume) || !/^\d+(?:\s*[-–—至]\s*\d+)?$/.test(String(ref.page))) {
    throw new Error('Missing publisher or edition, volume, or printed page');
  }
  const source = new URL(ref.source_url);
  if (source.protocol !== 'https:' || source.username || source.password) throw new Error('Invalid textbook source URL');
  return `${ref.edition}《${ref.volume}》第 ${ref.page} 页（印刷页码）\n${source.href}`;
}

function prepare(item, leaf) {
  const key = subjects[item.subject];
  if (!key || !leaf) throw new Error('Node absent from production leaf catalog');
  const type = item.question_type?.replace(/题$/u,'');
  if (!Object.hasOwn(difficultyKeys, item.difficulty) || !['选择','单选','多选','填空','解答','实验','作文','阅读理解','语法填空','完形填空','应用文写作','读后续写'].includes(type)) {
    throw new Error('Unsupported difficulty or question type');
  }
  if (![item.stem_text, item.answer_text, item.analysis_text].every(present)) throw new Error('Missing stem, answer, or analysis');
  if (JSON.stringify(item).includes(String.fromCodePoint(20860,32844))) throw new Error('Contains prohibited wording');
  const { options = [] } = item;
  if (!Array.isArray(options)) throw new Error('Invalid options');
  const labels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  for (const [index, option] of options.entries()) {
    if (option.label !== labels[index] || !present(option.text)) throw new Error('Malformed or unordered options');
  }
  if (options.length || /选择|单选|多选/.test(type)) {
    if (options.length !== 4 || new Set(options.map(option => option.text.trim())).size !== options.length) throw new Error('Choice requires four distinct options');
    const answer = item.answer_text.trim();
    if (!/^[A-D]+$/.test(answer) || new Set(answer).size !== answer.length || (type === '多选' ? answer.length < 2 : answer.length !== 1)) {
      throw new Error('Invalid choice answer key');
    }
  }
  const svg = item.diagram_svg?.trim() ?? '';
  const solutionSvg = item.solution_diagram_svg?.trim() ?? '';
  if ((stemSubjects.has(key) || item.natural_geography) && !svg) throw new Error('Process SVG required');
  if ([svg,solutionSvg].some(image => image && !validateSvg(image))) throw new Error('Unsupported or unsafe SVG');
  if (key === 'chem') validateChemistry({ ...item, options });
  const score = { 选择: 5, 单选: 5, 多选: 6, 填空: 5 }[type];
  if (key === 'math' && score !== undefined && item.score !== score) throw new Error(`Expected score ${score}`);

  const cite = textbookCitation(item.textbook);
  const stem = item.stem_text.trim();
  const idSuffix = BigInt(`0x${digest(stem).slice(0,16)}`).toString();
  const qId = `${namespace}${item.subject}_${item.node_id}_${idSuffix}`;
  const row = {
    q_id: qId, stage: 'senior', subject_key: key, manual_node_id: item.node_id, difficulty: item.difficulty,
    question_type: type === '单选' ? '选择' : type,
    stem_text: stem, options_json: JSON.stringify(options.map(option => `${option.label}. ${option.text.trim()}`)),
    answer_text: item.answer_text.trim(), analysis_text: `${item.analysis_text.trim()}${key === 'math' && score !== undefined ? `\n\n【本题分值】${score} 分` : ''}\n\n【教材来源】${cite}`,
    diagram_svg: svg, source_file_name: '高中考点过关手册原创练习',
    text_hash: computeTextHash(stem), semantic_sig: computeSemanticSignature(stem),
    review_status: 'approved'
  };
  const studyKey = studyColumns[key];
  if (studyKey && (item[studyKey] || key === 'math')) {
    const study = { ...item[studyKey] };
    if (key === 'math' && solutionSvg) {
      study.dim5_standardSolution = { ...study.dim5_standardSolution, diagramSvg: solutionSvg, diagramCaption: '解题过程示意图' };
    }
    row[`${studyKey}_json`] = JSON.stringify({ ...study, textbookReference: item.textbook,
      ...(key === 'math' && score !== undefined ? { score } : {}) });
  }
  const gate = validateQuestionQualityGate(row, { requireHistoryEnrichment: true, requirePoliticsEnrichment: true, requireGeoEnrichment: true });
  if (!gate.ok) throw new Error(gate.reasons.join('；'));
  return row;
}

function insert(row) {
  const subject = quote(row.subject_key);
  const node = quote(row.manual_node_id);
  return `INSERT OR IGNORE INTO question_bank (${Object.keys(row).join(',')})
SELECT ${Object.values(row).map(quote).join(',')}
WHERE EXISTS (SELECT 1 FROM manual_nodes n WHERE n.stage='senior' AND n.subject_key=${subject}
  AND n.node_id=${node} AND ${terminal()} AND ${writtenNode()})
AND (SELECT COUNT(*) FROM question_bank q WHERE q.stage='senior' AND q.subject_key=${subject}
  AND q.manual_node_id=${node} AND ${usable()}) < 10
AND NOT EXISTS (SELECT 1 FROM question_bank q WHERE q.stage='senior' AND q.subject_key=${subject}
  AND (q.text_hash=${quote(row.text_hash)} OR trim(q.stem_text)=${quote(row.stem_text)}));`;
}

function testBatch(rows, sql) {
  const connection = new DatabaseSync(':memory:');
  const schema = readFileSync(new URL('../../schema.sql', import.meta.url),'utf8');
  for (const table of ['manual_nodes','question_bank']) {
    const definition = schema.match(new RegExp(`CREATE TABLE IF NOT EXISTS ${table} \\([\\s\\S]*?\\n\\);`))?.[0];
    if (!definition) throw new Error(`Missing test schema for ${table}`);
    connection.exec(definition);
  }
  const seedNode = connection.prepare("INSERT OR IGNORE INTO manual_nodes (node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'senior',?,?,3,?)");
  for (const row of rows) seedNode.run(row.manual_node_id, row.subject_key, row.subject_key, row.manual_node_id);
  connection.exec(sql);
  const count = connection.prepare('SELECT COUNT(*) AS count FROM question_bank');
  if (count.get().count !== rows.length) throw new Error('Batch validation lost input rows');
  connection.exec(sql);
  if (count.get().count !== rows.length) throw new Error('Batch validation violated idempotency');
  connection.close();
}

const [mode, ...sources] = process.argv.slice(2);
if (!['prepare','publish'].includes(mode) || !sources.length) throw new Error('Use prepare or publish followed by candidate NDJSON filenames');
const baseline = JSON.parse(readFileSync(join(directory,'audit-gap-report.json'),'utf8'));
const leaves = new Map(Object.entries(baseline.subjects).flatMap(([subject,{gaps}]) => gaps.map(leaf => [`${subject}/${leaf.node_id}`, leaf])));
const candidates = [];
const failed = [];
const fingerprints = new Set();
for (const source of sources) {
  if (basename(source) !== source || !source.endsWith('.ndjson')) throw new Error('Use a candidate filename within this directory');
  const lines = readFileSync(join(directory, source),'utf8').split(/\r?\n/);
  for (const [index,line] of lines.entries()) {
    if (!line.trim()) continue;
    try {
      const item = JSON.parse(line);
      const leaf = leaves.get(`${item.subject}/${item.node_id}`);
      const row = prepare(item, leaf);
      const fingerprint = `${row.subject_key}/${row.text_hash}`;
      if (fingerprints.has(fingerprint)) throw new Error('Duplicate candidate stem');
      fingerprints.add(fingerprint);
      candidates.push({ row, leaf, subject: item.subject, origin: `${source}:${index + 1}` });
    } catch (error) {
      failed.push({ origin: `${source}:${index + 1}`, message: error.message });
    }
  }
}
if (failed.length) {
  console.error(JSON.stringify(failed,null,2));
  throw new Error(`Fix ${failed.length} rejected candidates before publishing this input`);
}
if (!candidates.length) throw new Error('No candidate questions');

const buckets = Map.groupBy(candidates, candidate => candidate.leaf.node_id);
const selected = [];
for (const items of buckets.values()) {
  const leaf = items[0].leaf;
  const have = { basic: leaf.basic, intermediate: leaf.intermediate, advanced: leaf.advanced };
  const picked = [];
  while (items.length && picked.length < leaf.gap) {
    const best = ['advanced','basic','intermediate'].map(tier => have[tier] < targets[tier]
      ? items.findIndex(item => difficultyKeys[item.row.difficulty] === tier) : -1).find(index => index >= 0) ?? -1;
    const [item] = items.splice(best < 0 ? 0 : best, 1);
    have[difficultyKeys[item.row.difficulty]] += 1;
    picked.push(item);
  }
  for (const item of picked) {
    const near = picked.filter(other => other !== item && computeSimilarityScore(item.row.stem_text,other.row.stem_text) >= 0.85);
    if (near.length) console.warn(`${item.origin} near-match review: ${near.map(other => other.origin).join(', ')}`);
  }
  selected.push(...picked);
}

const output = join(directory,'sql');
mkdirSync(output,{ recursive: true });
for (const [subject,items] of Map.groupBy(selected, item => item.subject)) {
  for (let start = 0; start < items.length; start += 20) {
    const rows = items.slice(start,start + 20).map(item => item.row);
    const sql = rows.map(insert).join('\n\n') + '\n';
    const batch = `${subject}-${digest(sql).slice(0,12)}`;
    const path = join(output,`${batch}.sql`);
    testBatch(rows,sql);
    if (!existsSync(path)) writeFileSync(path,sql,{ encoding:'utf8', flag:'wx' });
    if (readFileSync(path,'utf8') !== sql) throw new Error('Prepared SQL checksum mismatch');
    console.log(`${mode} ${batch}: ${rows.length} questions`);
    if (mode === 'prepare') continue;

    const ids = rows.map(row => quote(row.q_id)).join(',');
    const inventory = () => new Map(remote('--command', `SELECT q_id,text_hash FROM question_bank WHERE q_id IN (${ids});`)[0].results
      .map(row => [row.q_id,row.text_hash]));
    const before = inventory();
    for (const row of rows) {
      if (before.has(row.q_id) && before.get(row.q_id) !== row.text_hash) throw new Error(`Unexpected existing ID ${row.q_id}`);
    }
    const allPresent = rows.every(row => before.has(row.q_id));
    const result = allPresent ? [] : remote('--file',path);
    const after = allPresent ? before : inventory();
    const count = rows.filter(row => after.get(row.q_id) === row.text_hash && !before.has(row.q_id)).length;
    const receipt = { batch, database, remote:true, verified_at_utc: new Date().toISOString(), proposed: rows.length,
      inserted_this_execution: count, confirmed: rows.filter(row => after.get(row.q_id) === row.text_hash).length,
      attempted_ids: rows.map(row => row.q_id), present_ids: rows.filter(row => after.get(row.q_id) === row.text_hash).map(row => row.q_id),
      d1_metadata: result.map(entry => entry.meta) };
    writeFileSync(join(output,`${batch}.receipt-${Date.now()}.json`),JSON.stringify(receipt,null,2)+'\n','utf8');
    console.log(`${batch}: verified ${receipt.confirmed}/${rows.length}, added ${count}`);
  }
}
