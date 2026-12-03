// Assemble, validate, and emit SQL batches for 126 expansion passages + backfill drills on existing 25 passages
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { assemblePassageRow, validateAssembledRow } from './en-expansion-data/schema-builder.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const DATA_DIR = join(ROOT, 'scripts', 'en-expansion-data');
const OUT_JSON = join(ROOT, 'output', 'exam-json', 'senior_english_expansion_bank.json');
const EXISTING_BANK_PATH = join(ROOT, 'output', 'exam-json', 'senior_english_full_bank.json');
const SQL_DIR = 'C:/Users/Administrator/.gemini/antigravity/brain/cccc6904-b514-47a3-b6b4-673db3c0cc05/scratch/en_expansion_sql';

const BATCH_FILES = [
  'batch_01.mjs',
  'batch_02.mjs',
  'batch_03.mjs',
  'batch_04.mjs',
  'batch_05.mjs',
  'batch_06.mjs',
  'batch_07.mjs'
];

const escapeSql = val => {
  if (val === null || val === undefined) return 'NULL';
  if (typeof val === 'number') return String(val);
  return `'${String(val).replace(/'/g, "''")}'`;
};

const rows = [];
const setsSql = [];
const seenQids = new Set();
const seenHashes = new Set();
const allErrors = [];
const stats = {
  byType: {},
  byTopic: {},
  totalCoreVocab: 0,
  totalRadiationVocab: 0,
  totalSyntax: 0,
  totalSentences: 0
};

for (const file of BATCH_FILES) {
  const mod = await import(pathToFileURL(join(DATA_DIR, file)).href);
  const examSets = mod.EXAM_SETS || [];
  for (const setObj of examSets) {
    const setRows = [];
    for (const spec of setObj.passages || []) {
      const row = assemblePassageRow(spec, setObj);
      const errs = validateAssembledRow(row);
      if (errs.length) allErrors.push(...errs);
      if (seenQids.has(row.q_id)) allErrors.push(`Duplicate q_id across batches: ${row.q_id}`);
      if (seenHashes.has(row.text_hash)) allErrors.push(`Duplicate stem text_hash across batches: ${row.q_id}`);
      seenQids.add(row.q_id);
      seenHashes.add(row.text_hash);

      rows.push(row);
      setRows.push(row);

      stats.byType[row.question_type] = (stats.byType[row.question_type] || 0) + 1;
      stats.byTopic[row.en_study.topicKey] = (stats.byTopic[row.en_study.topicKey] || 0) + 1;
      stats.totalCoreVocab += row.en_study.vocabNetwork.length;
      stats.totalRadiationVocab += row.en_study.thematicRadiation.totalCount;
      stats.totalSyntax += row.en_study.syntaxDissections.length;
      stats.totalSentences += row.en_study.sentences.length;
    }
    setsSql.push({ setObj, setRows });
  }
}

if (allErrors.length) {
  console.error('GLOBAL VALIDATION ERRORS:\n' + allErrors.slice(0, 40).join('\n'));
  process.exit(1);
}

writeFileSync(OUT_JSON, JSON.stringify(rows, null, 2), 'utf8');
mkdirSync(SQL_DIR, { recursive: true });

const sqlFiles = [];
setsSql.forEach((entry, idx) => {
  const setNum = String(idx + 1).padStart(2, '0');
  const stmts = entry.setRows.map(r => (
    `INSERT OR REPLACE INTO question_bank (` +
    `q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, ` +
    `answer_text, analysis_text, text_hash, semantic_sig, is_variant, variant_of_id, review_status, ` +
    `diagram_svg, source_file_name, image_url, en_study_json, paper_year, paper_region` +
    `) VALUES (` +
    `${escapeSql(r.q_id)}, ${escapeSql(r.stage)}, ${escapeSql(r.subject_key)}, ${escapeSql(r.manual_node_id)}, ` +
    `${escapeSql(r.difficulty)}, ${escapeSql(r.question_type)}, ${escapeSql(r.stem_text)}, ${escapeSql(r.options_json)}, ` +
    `${escapeSql(r.answer_text)}, ${escapeSql(r.analysis_text)}, ${escapeSql(r.text_hash)}, ${escapeSql(r.semantic_sig)}, ` +
    `0, NULL, 'approved', '', ${escapeSql(r.source_file_name)}, '', ${escapeSql(r.en_study_json)}, ` +
    `${escapeSql(r.paper_year)}, ${escapeSql(r.paper_region)}` +
    `);`
  ));
  const outPath = join(SQL_DIR, `set_${setNum}.sql`);
  writeFileSync(outPath, stmts.join('\n'), 'utf8');
  sqlFiles.push(outPath);
});

// Read-only read of existing 25 passages to backfill dailyBidirectionalDrill into remote D1 without touching the fixture file
const existing25 = JSON.parse(readFileSync(EXISTING_BANK_PATH, 'utf8'));
const backfillStmts = [];
for (const row of existing25) {
  const study = { ...(row.en_study || {}) };
  const sents = (study.sentences || study.paragraphPairs || []).filter(s => s?.en && s?.zh && s.en.length >= 20);
  const pickedE2c = [];
  for (let i = 0; i < 3; i += 1) {
    const s = sents[i % Math.max(1, sents.length)] || { en: 'Reading helps broaden our horizons.', zh: '阅读有助于拓宽我们的视野。' };
    pickedE2c.push({
      index: i + 1,
      direction: 'en_to_zh',
      directionLabel: `英译汉 · 语篇核心句 ${i + 1}`,
      source: s.en,
      reference: s.zh,
      keyPoints: [
        { label: '核心主干句意', patterns: [s.zh.slice(0, 4), s.zh.slice(Math.floor(s.zh.length / 2), Math.floor(s.zh.length / 2) + 3)].filter(Boolean) },
        { label: '逻辑衔接完整', patterns: ['，', '的', '了', '与', '并'] }
      ]
    });
  }
  const wp = study.thematicRadiation?.writingPhrases || [];
  const topicLabel = study.thematicRadiation?.topicLabel || '高考核心话题';
  const pickedC2e = [0, 1].map(idx => {
    const target = wp[idx % Math.max(1, wp.length)] || { phrase: 'make a positive difference', meaning: '带来积极改变' };
    const kw = target.phrase.split(/\s+/).filter(w => w.length >= 4)[0] || 'positive';
    return {
      index: idx + 4,
      direction: 'zh_to_en',
      directionLabel: `汉译英 · ${topicLabel}表达迁移 ${idx + 1}`,
      source: idx === 0
        ? `我们应当在生活中${target.meaning}，这对${topicLabel}尤为关键。`
        : `越来越多青年学生用实际行动践行“${target.meaning}”。`,
      reference: idx === 0
        ? `We ought to ${target.phrase} in daily life, which plays a vital role here.`
        : `More and more young students take concrete action to ${target.phrase}.`,
      keyPoints: [
        { label: target.phrase, patterns: [target.phrase.toLowerCase(), kw.toLowerCase()] }
      ]
    };
  });
  study.dailyBidirectionalDrill = { e2c: pickedE2c, c2e: pickedC2e };
  const jsonStr = JSON.stringify(study);
  if (/\u517c\u804c/.test(jsonStr)) {
    throw new Error(`Prohibited wording in backfill for ${row.q_id}`);
  }
  backfillStmts.push(
    `UPDATE question_bank SET en_study_json = ${escapeSql(jsonStr)}, review_status = 'approved' WHERE q_id = ${escapeSql(row.q_id)} AND stage = 'senior' AND subject_key = 'en';`
  );
}

const backfillPath = join(SQL_DIR, 'backfill_existing_25_drills.sql');
writeFileSync(backfillPath, backfillStmts.join('\n'), 'utf8');

console.log(JSON.stringify({
  ok: true,
  expansionPassages: rows.length,
  backfillExisting: backfillStmts.length,
  totalExpectedInD1: rows.length + backfillStmts.length,
  stats,
  sqlFilesCount: sqlFiles.length,
  backfillPath
}, null, 2));
