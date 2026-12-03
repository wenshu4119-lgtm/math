import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildUpgradedEnglishStudy } from '../gaokao-english-engine.mjs';
import { inspectEnglishListening, validateQuestionQualityGate } from '../question-quality-gate.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BANK_PATH = join(ROOT, 'output', 'exam-json', 'senior_english_full_bank.json');
const SCRATCH_SQL_DIR = 'C:/Users/Administrator/.gemini/antigravity/brain/cccc6904-b514-47a3-b6b4-673db3c0cc05/scratch/en_sql_batches';

const bank = JSON.parse(readFileSync(BANK_PATH, 'utf8'));
let totalCoreVocab = 0;
let totalRadiationVocab = 0;
let totalSyntax = 0;
const upgradedBank = [];

for (const row of bank) {
  if (inspectEnglishListening(row).isListening) {
    throw new Error(`Listening row leaked into English bank: ${row.q_id}`);
  }
  const upgradedStudy = buildUpgradedEnglishStudy(row, row.en_study);
  const analysisText = upgradedStudy.deepAnalysis || row.analysis_text;
  const nextRow = {
    ...row,
    analysis_text: analysisText,
    en_study: upgradedStudy,
    en_study_json: JSON.stringify(upgradedStudy)
  };
  const gate = validateQuestionQualityGate(nextRow, { requireEnglishEnrichment: true });
  if (!gate.ok) {
    throw new Error(`${row.q_id} failed quality gate: ${gate.reasons.join('; ')}`);
  }
  if ((upgradedStudy.vocabNetwork || []).length < 8 || (upgradedStudy.vocabNetwork || []).length > 12) {
    throw new Error(`${row.q_id} vocabNetwork out of range [8,12]: ${upgradedStudy.vocabNetwork?.length}`);
  }
  if ((upgradedStudy.thematicRadiation?.totalCount || 0) < 12 || (upgradedStudy.thematicRadiation?.totalCount || 0) > 15) {
    throw new Error(`${row.q_id} thematicRadiation out of range [12,15]: ${upgradedStudy.thematicRadiation?.totalCount}`);
  }
  if ((upgradedStudy.syntaxDissections || []).length < 2) {
    throw new Error(`${row.q_id} syntaxDissections < 2`);
  }
  if (/\u517c\u804c/.test(nextRow.en_study_json)) {
    throw new Error(`${row.q_id} contains forbidden wording`);
  }

  totalCoreVocab += upgradedStudy.vocabNetwork.length;
  totalRadiationVocab += upgradedStudy.thematicRadiation.totalCount;
  totalSyntax += upgradedStudy.syntaxDissections.length;
  upgradedBank.push({
    ...row,
    analysis_text: analysisText,
    en_study: upgradedStudy
  });
}

writeFileSync(BANK_PATH, JSON.stringify(upgradedBank, null, 2), 'utf8');

mkdirSync(SCRATCH_SQL_DIR, { recursive: true });
const escapeSql = str => `'${String(str).replace(/'/g, "''")}'`;
const batchSize = 5;
const batchFiles = [];

for (let i = 0; i < upgradedBank.length; i += batchSize) {
  const chunk = upgradedBank.slice(i, i + batchSize);
  const stmts = chunk.map(row =>
    `UPDATE question_bank SET en_study_json = ${escapeSql(JSON.stringify(row.en_study))}, analysis_text = ${escapeSql(row.analysis_text)}, review_status = 'approved' WHERE q_id = ${escapeSql(row.q_id)} AND stage = 'senior' AND subject_key = 'en';`
  );
  const filePath = join(SCRATCH_SQL_DIR, `batch_${Math.floor(i / batchSize) + 1}.sql`);
  writeFileSync(filePath, stmts.join('\n'), 'utf8');
  batchFiles.push(filePath);
}

console.log(JSON.stringify({
  upgradedPassages: upgradedBank.length,
  totalCoreVocab,
  totalRadiationVocab,
  totalSyntax,
  batchFiles
}, null, 2));
