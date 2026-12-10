import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { JUNIOR_MATH_TEXTBOOK } from '../junior-math-textbook.mjs';
import { JUNIOR_MATH_PEP_CATALOG, JUNIOR_MATH_PEP_NODES } from '../junior-math-catalog.mjs';
import { EQUATION_SAMPLE, verifyEquationSample } from './junior-math-equation-sample.mjs';
import { buildTopicRows } from './junior-math-authoring.mjs';
import { validateJuniorMathRows } from './validate-junior-math.mjs';

const sampleOnly = process.argv.includes('--sample');
const validateOnly = process.argv.includes('--validate-only');
const directoryIndex = process.argv.indexOf('--out');
const out = directoryIndex === -1 ? '' : resolve(process.argv[directoryIndex + 1]);
const select = sampleOnly ? [JUNIOR_MATH_PEP_NODES.get('junior_math_pep_c3_s3')] : JUNIOR_MATH_PEP_CATALOG.flatNodes;
const bySection = new Map(select.map(node => [node.section, node]));
const sampleCheck = verifyEquationSample();
if (!sampleCheck.pass) throw new Error(sampleCheck.reasons.join('\n'));
const rows = [...EQUATION_SAMPLE];
if (!sampleOnly) {
  const files = await Promise.all([
    import('./junior-math-topics-1-8.mjs'),
    import('./junior-math-topics-9-16.mjs'),
    import('./junior-math-topics-17-23.mjs'),
    import('./junior-math-topics-24-29.mjs')
  ]);
  const seen = new Set(['3.3']);
  for (const topic of files.flatMap(file => file.TOPICS)) {
    if (seen.has(topic.section)) throw new Error('重复章节 ' + topic.section);
    seen.add(topic.section);
    const node = bySection.get(topic.section);
    if (!node) throw new Error('找不到考点 ' + topic.section);
    rows.push(...buildTopicRows(topic, node));
  }
}

function canonicalTex(text) {
  return String(text).replace(/\$\$([\s\S]*?)\$\$|(?<!\$)\$([^$\r\n]+)\$(?!\$)/g, (whole, block, inline) => {
    const original = block ?? inline;
    const revised = original
      .replace(/\\([dt]?frac)\s*([A-Za-z0-9])\s*([A-Za-z0-9])(?!\d)/g, '\\$1{$2}{$3}')
      .replace(/\\([dt]?frac)\s*([A-Za-z0-9])\s*(\{[^{}]+\})/g, '\\$1{$2}$3')
      .replace(/\\([dt]?frac)\s*(\{[^{}]+\})\s*([A-Za-z0-9])(?!\d)/g, '\\$1$2{$3}')
      .replace(/\\sqrt\s*([A-Za-z0-9])(?![A-Za-z0-9])/g, '\\sqrt{$1}')
      .replace(/\\ne(?![A-Za-z])/g, '\\neq ');
    const delimiter = block == null ? '$' : '$$';
    return delimiter + revised + delimiter;
  });
}

function canonicalTree(value, key) {
  if (key === 'diagramSvg' || key === 'diagramPng') return value;
  if (typeof value === 'string') return canonicalTex(value);
  if (Array.isArray(value)) return value.map(item => canonicalTree(item, key));
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([name, item]) => [name, canonicalTree(item, name)]));
  return value;
}

for (const row of rows) {
  const originalStem = row.stem_text;
  const originalAnswer = row.answer_text;
  row.stem_text = canonicalTex(originalStem);
  row.answer_text = canonicalTex(originalAnswer);
  row.analysis_text = canonicalTex(row.analysis_text);
  row.options_json = JSON.stringify(canonicalTree(JSON.parse(row.options_json)));
  row.math_study_json = JSON.stringify(canonicalTree(JSON.parse(row.math_study_json)));
  if (row.stem_text !== originalStem || row.answer_text !== originalAnswer) {
    row.text_hash = createHash('sha256').update(row.stem_text.normalize('NFKC').replace(/\s/g, '')).digest('hex');
    row.semantic_sig = createHash('sha256').update([row.manual_node_id, row.stem_text, row.answer_text].join(':')).digest('hex');
  }
}

function mustPass(report) {
  if (!report.pass) {
    console.error(report.failures.join('\n'));
    throw new Error('初中数学质量校验失败，共 ' + report.failures.length + ' 项');
  }
  return report;
}
const sourceCheck = mustPass(validateJuniorMathRows(rows, select));
if (validateOnly) {
  console.log(JSON.stringify(sourceCheck, null, 2));
  process.exit(0);
}
if (!out) throw new Error('请用 --out 指定本地 SQL 与检查报告目录。');

const withRasters = rows.some(row => row.diagram_svg);
const require = createRequire(import.meta.url);
if (withRasters && !process.env.JUNIOR_SHARP_PATH) throw new Error('请设 JUNIOR_SHARP_PATH 为本机 sharp 模块目录。');
const sharp = withRasters ? require(process.env.JUNIOR_SHARP_PATH) : null;
const rasterCache = new Map();
for (const row of rows) {
  if (!row.diagram_svg) continue;
  if (!rasterCache.has(row.diagram_svg)) {
    const data = await sharp(Buffer.from(row.diagram_svg), { density: 148 })
      .resize({ width: 680, withoutEnlargement: true }).png({ compressionLevel: 9 }).toBuffer();
    rasterCache.set(row.diagram_svg, data.toString('base64'));
  }
  const study = JSON.parse(row.math_study_json);
  study.dim5_standardSolution.diagramPng = rasterCache.get(row.diagram_svg);
  row.math_study_json = JSON.stringify(study);
}
const report = mustPass(validateJuniorMathRows(rows, select, { requireRasters: true }));
const textValue = value => value === null || value === undefined ? 'NULL'
  : typeof value === 'number' ? String(value) : "'" + String(value).replace(/'/g, "''") + "'";

function insert(table, columns, record, keys) {
  const values = columns.map(key => textValue(record[key]));
  const update = columns.filter(key => !keys.includes(key)).map(key => key + ' = excluded.' + key);
  return 'INSERT INTO ' + table + ' (' + columns.join(', ') + ') VALUES (' + values.join(', ') +
    ') ON CONFLICT(' + keys.join(', ') + ') DO UPDATE SET ' + update.join(', ') + ';';
}

const nodeColumns = ['node_id','stage','subject_key','subject_label','parent_id','node_level','sort_order',
  'code','title','difficulty_tag','default_planned_count'];
const refColumns = ['node_id','edition','volume_key','chapter_number','section_number','print_page','source_url','bridge_label',
  'senior_bridge_ids_json','foundation_bridge'];
const questionColumns = ['q_id','stage','subject_key','manual_node_id','difficulty','question_type','stem_text','options_json',
  'answer_text','analysis_text','text_hash','semantic_sig','is_variant','variant_of_id','diagram_svg','source_file_name',
  'math_study_json','review_status'];
const schema = [
  'CREATE TABLE IF NOT EXISTS junior_math_textbook_refs (node_id TEXT PRIMARY KEY, edition TEXT NOT NULL, volume_key TEXT NOT NULL, chapter_number INTEGER NOT NULL, section_number TEXT NOT NULL, print_page INTEGER NOT NULL CHECK (print_page > 0), source_url TEXT NOT NULL, bridge_label TEXT NOT NULL, senior_bridge_ids_json TEXT NOT NULL, foundation_bridge INTEGER NOT NULL DEFAULT 0);',
  'CREATE INDEX IF NOT EXISTS idx_junior_math_textbook_print ON junior_math_textbook_refs(volume_key, chapter_number, print_page);'
];
const statements = [...schema];
const metadata = { stage: 'junior', subject_key: 'math', subject_label: '初中数学' };
const volumeKeyOf = node => 'junior_math_pep_v' + node.volumeKey;
for (const [index, volume] of JUNIOR_MATH_TEXTBOOK.entries()) {
  if (!select.some(node => node.volumeKey === volume.volumeKey)) continue;
  statements.push(insert('manual_nodes', nodeColumns, { ...metadata,
    node_id: volumeKeyOf(volume), node_level: 1, sort_order: index + 1, code: 'PEP-' + volume.volumeKey,
    title: volume.label, difficulty_tag: '基础', default_planned_count: 3
  }, ['node_id']));
}
for (const chapter of JUNIOR_MATH_PEP_CATALOG.chapters) {
  if (!select.some(node => node.chapterId === chapter.chapterId)) continue;
  statements.push(insert('manual_nodes', nodeColumns, { ...metadata,
    node_id: chapter.chapterId, parent_id: volumeKeyOf(chapter), node_level: 2, sort_order: chapter.chapterNumber,
    code: 'PEP-' + chapter.chapterNumber, title: chapter.title, difficulty_tag: '基础', default_planned_count: 3
  }, ['node_id']));
}
for (const node of select) {
  statements.push(insert('manual_nodes', nodeColumns, { ...metadata,
    node_id: node.nodeId, parent_id: node.chapterId, node_level: 3, sort_order: node.sortOrder,
    code: 'PEP-' + node.section, title: node.title, difficulty_tag: node.difficultyTag, default_planned_count: 3
  }, ['node_id']));
  statements.push(insert('junior_math_textbook_refs', refColumns, {
    node_id: node.nodeId, edition: node.edition, volume_key: node.volumeKey, chapter_number: node.chapterNumber,
    section_number: node.section, print_page: node.page, source_url: node.textbookSource,
    bridge_label: node.bridge.label, senior_bridge_ids_json: JSON.stringify(node.seniorBridgeNodeIds),
    foundation_bridge: Number(node.foundationBridge)
  }, ['node_id']));
}
const sorted = [...rows].sort((a, b) => a.is_variant - b.is_variant);
for (const row of sorted) statements.push(insert('question_bank', questionColumns, row, ['q_id']));
await mkdir(out, { recursive: true });
await writeFile(join(out, sampleOnly ? 'sample.sql' : 'bank.sql'), statements.join('\n') + '\n', 'utf8');
await writeFile(join(out, sampleOnly ? 'sample-check.json' : 'bank-check.json'), JSON.stringify(report, null, 2), 'utf8');
console.log(JSON.stringify(report, null, 2));
