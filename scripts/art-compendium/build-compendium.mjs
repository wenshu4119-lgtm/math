// 生成《艺考生五科核心必背合集（完整背诵版）》与《（挖空默写版）》.docx、JSON 归档与 D1 SQL 批处理文件
import crypto from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { SUBJECT_CN_ITEMS } from './subject_cn.mjs';
import { SUBJECT_EN_ITEMS } from './subject_en.mjs';
import { SUBJECT_HIST_ITEMS } from './subject_hist.mjs';
import { SUBJECT_POLITICS_ITEMS } from './subject_politics.mjs';
import { SUBJECT_GEO_ITEMS } from './subject_geo.mjs';
import {
  buildArtCompendiumDocx,
  parseRichTokens,
  renderBlankText,
  stripMarkdownStars
} from './compendium-docx.mjs';

const ROOT = fileURLToPath(new URL('../..', import.meta.url));
const WORD_OUT_DIR = join(ROOT, 'output', 'word-exports');
const JSON_OUT_PATH = join(ROOT, 'output', 'exam-json', 'art_5subject_compendium_870.json');
const SQL_DIR = 'C:/Users/Administrator/.gemini/antigravity/brain/cccc6904-b514-47a3-b6b4-673db3c0cc05/scratch/art_compendium_sql';

const ALL_ITEMS = [
  ...SUBJECT_CN_ITEMS,
  ...SUBJECT_EN_ITEMS,
  ...SUBJECT_HIST_ITEMS,
  ...SUBJECT_POLITICS_ITEMS,
  ...SUBJECT_GEO_ITEMS
];

const FORBIDDEN_RE = /\u517c\u804c/;
const LISTENING_RE = /听下面(?:一|两|\d+)?段?(?:对话|独白|材料)|听力材料|录音文本/;

const seenCodes = new Set();
const bySubject = {};
const normalizedRecords = [];

for (let idx = 0; idx < ALL_ITEMS.length; idx += 1) {
  const it = ALL_ITEMS[idx];
  if (!it.code || seenCodes.has(it.code)) {
    throw new Error(`Invalid or duplicate code: ${it.code}`);
  }
  seenCodes.add(it.code);

  const tokens = parseRichTokens(it.richText);
  const answers = tokens.filter(t => t.bold).map(t => t.text.trim()).filter(Boolean);
  if (!answers.length) {
    throw new Error(`${it.code} has no **...** highlighted tokens`);
  }
  if (it.subjectKey === 'en' && LISTENING_RE.test(`${it.title} ${it.richText}`)) {
    throw new Error(`${it.code} leaked English listening content`);
  }

  const fullText = stripMarkdownStars(it.richText);
  const blankText = renderBlankText(it.richText);
  if (blankText.includes('**') || blankText.includes('*')) {
    // Allow occasional single asterisk only if none existed, but zero ** must remain
    if (blankText.includes('**')) throw new Error(`${it.code} residual ** in blankText`);
  }

  const blob = JSON.stringify({ ...it, fullText, blankText });
  if (FORBIDDEN_RE.test(blob)) {
    throw new Error(`${it.code} contains prohibited wording`);
  }

  bySubject[it.subjectKey] = (bySubject[it.subjectKey] || 0) + 1;
  normalizedRecords.push({
    ...it,
    sortOrder: idx + 1,
    fullText,
    blankText,
    blankAnswers: answers
  });
}

mkdirSync(WORD_OUT_DIR, { recursive: true });
mkdirSync(SQL_DIR, { recursive: true });

const fullDocx = buildArtCompendiumDocx(normalizedRecords, 'full');
const blankDocx = buildArtCompendiumDocx(normalizedRecords, 'blank');

const fullPath = join(WORD_OUT_DIR, fullDocx.fileName);
const blankPath = join(WORD_OUT_DIR, blankDocx.fileName);
writeFileSync(fullPath, fullDocx.bytes);
writeFileSync(blankPath, blankDocx.bytes);
writeFileSync(JSON_OUT_PATH, JSON.stringify(normalizedRecords, null, 2), 'utf8');

const escSql = v => `'${String(v ?? '').replace(/'/g, "''")}'`;

// 00_create_recitation_items.sql
writeFileSync(
  join(SQL_DIR, '00_create_recitation_items.sql'),
  `CREATE TABLE IF NOT EXISTS recitation_items (
  item_id TEXT PRIMARY KEY,
  item_code TEXT NOT NULL UNIQUE,
  stage TEXT NOT NULL DEFAULT 'senior',
  subject_key TEXT NOT NULL,
  subject_label TEXT NOT NULL,
  module_key TEXT NOT NULL,
  module_title TEXT NOT NULL,
  title TEXT NOT NULL,
  prompt_text TEXT NOT NULL DEFAULT '',
  rich_text TEXT NOT NULL,
  full_text TEXT NOT NULL,
  blank_text TEXT NOT NULL,
  blank_answers_json TEXT NOT NULL DEFAULT '[]',
  textbook_ref TEXT NOT NULL DEFAULT '',
  memory_tip TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  target_band TEXT NOT NULL DEFAULT 'art_420_480',
  edition_tag TEXT NOT NULL DEFAULT 'hubei_art_compendium_v1',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_recit_items_subj ON recitation_items(subject_key, sort_order);
CREATE INDEX IF NOT EXISTS idx_recit_items_code ON recitation_items(item_code);
`,
  'utf8'
);

const BATCH_SIZE = 100;
const recitSqlFiles = [];
const bankSqlFiles = [];

for (let i = 0; i < normalizedRecords.length; i += BATCH_SIZE) {
  const chunk = normalizedRecords.slice(i, i + BATCH_SIZE);
  const bNo = String(Math.floor(i / BATCH_SIZE) + 1).padStart(2, '0');

  const stmtsRecit = chunk.map(r => {
    const itemId = `comp_${r.subjectKey}_${String(r.sortOrder).padStart(3, '0')}`;
    return `INSERT OR REPLACE INTO recitation_items (item_id, item_code, stage, subject_key, subject_label, module_key, module_title, title, prompt_text, rich_text, full_text, blank_text, blank_answers_json, textbook_ref, memory_tip, sort_order, target_band, edition_tag) VALUES (${escSql(itemId)}, ${escSql(r.code)}, 'senior', ${escSql(r.subjectKey)}, ${escSql(r.subjectLabel)}, ${escSql(r.moduleKey)}, ${escSql(r.moduleTitle)}, ${escSql(r.title)}, ${escSql(r.prompt)}, ${escSql(r.richText)}, ${escSql(r.fullText)}, ${escSql(r.blankText)}, ${escSql(JSON.stringify(r.blankAnswers))}, ${escSql(r.textbookRef)}, ${escSql(r.memoryTip)}, ${r.sortOrder}, 'art_420_480', 'hubei_art_compendium_v1');`;
  });
  const recitFile = join(SQL_DIR, `recitation_items_${bNo}.sql`);
  writeFileSync(recitFile, stmtsRecit.join('\n'), 'utf8');
  recitSqlFiles.push(recitFile);

  const stmtsBank = chunk.map(r => {
    const bankItemId = `art_comp_${r.subjectKey}_${String(r.sortOrder).padStart(3, '0')}`;
    const contentHash = crypto.createHash('sha256').update(`comp:${r.code}:${r.fullText}`).digest('hex');
    const tip = `${r.textbookRef}｜${r.memoryTip}`;
    return `INSERT OR REPLACE INTO art_recitation_bank (item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, priority_weight, manual_node_id, source_q_id, source_type, content_hash) VALUES (${escSql(bankItemId)}, ${escSql(r.subjectKey)}, ${escSql(r.moduleTitle)}, ${escSql(`${r.code} ${r.title}`)}, ${escSql(r.prompt)}, ${escSql(r.fullText)}, ${escSql(tip)}, '艺考核心', 100, '', '', 'art_compendium_v1', ${escSql(contentHash)});`;
  });
  const bankFile = join(SQL_DIR, `art_bank_${bNo}.sql`);
  writeFileSync(bankFile, stmtsBank.join('\n'), 'utf8');
  bankSqlFiles.push(bankFile);
}

console.log(JSON.stringify({
  ok: true,
  total: normalizedRecords.length,
  bySubject,
  fullDocx: { path: fullPath, bytes: fullDocx.bytes.byteLength },
  blankDocx: { path: blankPath, bytes: blankDocx.bytes.byteLength },
  jsonPath: JSON_OUT_PATH,
  recitSqlCount: recitSqlFiles.length,
  bankSqlCount: bankSqlFiles.length
}, null, 2));
