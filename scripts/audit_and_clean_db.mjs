#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * P0 数据库全量巡检与脏数据清洗脚本
 *
 * 用法：
 *   node scripts/audit_and_clean_db.mjs --dry-run   # 默认只读巡检模式，不修改远端 D1
 *   node scripts/audit_and_clean_db.mjs --execute   # 经确认后正式执行 D1 清洗与分离迁移
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import {
  splitAndClassifyDocument,
  computeTextHash,
  computeSemanticSignature
} from '../question-ingestor.mjs';
import {
  SUBJECT_CN_MAP as SUBJECT_CN,
  inspectCrossSubjectQuestion,
  inspectIncompleteQuestion,
  inspectSeniorHistoryQuality,
  inspectEnglishListening
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const REPORT_OUT = path.join(ROOT_DIR, '.ingest_state', 'p0_audit_report.json');

function parseArgs(argv) {
  const opts = { dryRun: true, execute: false };
  for (const a of argv) {
    if (a === '--execute') {
      opts.execute = true;
      opts.dryRun = false;
    } else if (a === '--dry-run') {
      opts.dryRun = true;
      opts.execute = false;
    }
  }
  return opts;
}

function parseWranglerJsonStdout(rawStdout) {
  const s = String(rawStdout || '').trim();
  try { return JSON.parse(s); } catch (_) {}
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '[') continue;
    try { return JSON.parse(s.slice(i)); } catch (_) {}
  }
  const objIdx = s.indexOf('{');
  if (objIdx >= 0) {
    try { return JSON.parse(s.slice(objIdx)); } catch (_) {}
  }
  throw new Error(`无法解析 Wrangler JSON 输出：${s.slice(0, 200)}`);
}

function runD1Command(sql) {
  const stdout = execFileSync(
    process.execPath,
    [WRANGLER_JS, 'd1', 'execute', D1_DB_NAME, '--remote', '--command', sql, '--json'],
    { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  const parsed = parseWranglerJsonStdout(stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
  return {
    results: first?.results || [],
    sizeAfter: Number(last?.meta?.size_after || first?.meta?.size_after || 0)
  };
}

function runD1FileSql(sqlText) {
  const tmpFile = path.join(os.tmpdir(), `mrxu_p0_clean_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.sql`);
  try {
    fs.writeFileSync(tmpFile, sqlText, 'utf8');
    const stdout = execFileSync(
      process.execPath,
      [WRANGLER_JS, 'd1', 'execute', D1_DB_NAME, '--remote', '--file', tmpFile, '--json'],
      { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    );
    const parsed = parseWranglerJsonStdout(stdout);
    const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
    return Number(last?.meta?.size_after || 0);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
}

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  const clean = String(val).replace(/\0/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  const parts = clean.split('\n');
  if (parts.length === 1) return `'${parts[0].replace(/'/g, "''")}'`;
  const exprs = [];
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) exprs.push('char(10)');
    if (parts[i] || i === 0 || i === parts.length - 1) exprs.push(`'${parts[i].replace(/'/g, "''")}'`);
  }
  return balancedConcat(exprs);
}

function balancedConcat(exprs) {
  if (exprs.length === 1) return exprs[0];
  if (exprs.length <= 8) return exprs.join(' || ');
  const mid = Math.floor(exprs.length / 2);
  return `(${balancedConcat(exprs.slice(0, mid))} || ${balancedConcat(exprs.slice(mid))})`;
}

function fetchAllPaged(table, cols, whereSql = '1=1', pageSize = 500) {
  const rows = [];
  let offset = 0;
  let lastSize = 0;
  while (true) {
    const sql = `SELECT ${cols} FROM ${table} WHERE ${whereSql} ORDER BY rowid ASC LIMIT ${pageSize} OFFSET ${offset};`;
    const { results, sizeAfter } = runD1Command(sql);
    if (sizeAfter) lastSize = sizeAfter;
    if (!results.length) break;
    rows.push(...results);
    if (results.length < pageSize) break;
    offset += pageSize;
  }
  return { rows, sizeAfter: lastSize };
}

// ==================== 2. 讲义表夹带题目检测 ====================
function inspectKbDocPollution(doc) {
  const txt = String(doc.content_markdown || '');
  // 检测 A. ... B. ... C. ... (可选 D.) 成组选择题选项
  const hasMcqBlock = /(?:^|\n|\s)A\s*[.．、]\s*[^\n]{1,140}[\s\S]{1,220}?\sB\s*[.．、]\s*[^\n]{1,140}[\s\S]{1,220}?\sC\s*[.．、]\s*[^\n]{1,140}/.test(txt);
  // 检测多道连续试卷题号 + 答案/解析/括号占位结构
  const numberedLines = txt.match(/(?:^|\n)\s*\d{1,2}\s*[.．、]\s*[^\n]{6,}/g) || [];
  const hasAnswerMarker = /【答案】|【解析】|【详解】|参考答案[:：]|故选\s*[A-D]/.test(txt);
  const hasExamSection = /(?:一|二|三)\s*[、.．]\s*(?:单选|多选|选择|填空|解答|非选择|阅读理解|完形填空)/.test(txt);

  if (hasMcqBlock || (numberedLines.length >= 3 && (hasAnswerMarker || hasExamSection))) {
    return {
      isPolluted: true,
      hasMcqBlock,
      hasAnswerMarker,
      hasExamSection,
      numberedLineCount: numberedLines.length,
      reasons: [
        hasMcqBlock ? '含A/B/C/D选项组' : '',
        numberedLines.length >= 3 ? `含${numberedLines.length}条连续题号` : '',
        hasAnswerMarker ? '含【答案】/【解析】标记' : '',
        hasExamSection ? '含试卷大题标题' : ''
      ].filter(Boolean)
    };
  }
  return { isPolluted: false };
}

// ==================== 主流程 ====================
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log(`🔍 启动《铭师学习规划平台》P0 数据库巡检脚本（模式：${opts.dryRun ? '只读扫描 Dry-Run，绝不改动 D1' : '正式执行清洗写入'}）...\n`);

  const { rows: qbRows, sizeAfter: qbSize } = fetchAllPaged(
    'question_bank',
    'q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, review_status',
    "review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')",
    350
  );
  const { rows: kbRows, sizeAfter: kbSize } = fetchAllPaged(
    'knowledge_base_docs',
    'doc_id, stage, subject_key, manual_node_id, kb_category, title, content_markdown, source_file_name',
    '1=1',
    200
  );

  const dbSizeMb = ((kbSize || qbSize) / 1024 / 1024).toFixed(2);
  console.log(`📊 D1 当前快照：question_bank 有效活跃题 ${qbRows.length} 条，knowledge_base_docs 讲义 ${kbRows.length} 条，D1 已用 ${dbSizeMb} MB / 5120 MB (5 GB)。\n`);

  // 1. 跨学科污染
  const crossHits = [];
  const crossByKind = {};
  for (const r of qbRows) {
    const chk = inspectCrossSubjectQuestion(r);
    if (chk.isPolluted) {
      crossHits.push({ q_id: r.q_id, stage: r.stage, subject_key: r.subject_key, source: r.source_file_name, stem_preview: (r.stem_text || '').replace(/\s+/g, ' ').slice(0, 70), ...chk });
      crossByKind[chk.kind] = (crossByKind[chk.kind] || 0) + 1;
    }
  }

  // 2. 讲义夹带题目
  const kbPolluted = [];
  for (const d of kbRows) {
    const chk = inspectKbDocPollution(d);
    if (chk.isPolluted) {
      kbPolluted.push({
        doc_id: d.doc_id,
        stage: d.stage,
        subject_key: d.subject_key,
        kb_category: d.kb_category,
        title: d.title,
        source: d.source_file_name,
        char_count: (d.content_markdown || '').length,
        ...chk
      });
    }
  }

  // 2.5 英语听力专项扫描（暂不上线，统一标记 invalid_listening）
  const listeningHits = [];
  const listeningIdSet = new Set();
  for (const r of qbRows) {
    const lChk = inspectEnglishListening(r);
    if (lChk.isListening) {
      listeningIdSet.add(r.q_id);
      listeningHits.push({
        q_id: r.q_id,
        stage: r.stage,
        subject_key: r.subject_key,
        question_type: r.question_type,
        manual_node_id: r.manual_node_id,
        reason: lChk.reason,
        stem_preview: (r.stem_text || '').replace(/\s+/g, ' ').slice(0, 70)
      });
    }
  }

  // 3. 残缺复合题 / 多空单问 / 语篇拆散单题 / 同上略
  const incompleteHits = [];
  for (const r of qbRows) {
    if (listeningIdSet.has(r.q_id)) continue;
    const chk = inspectIncompleteQuestion(r);
    if (chk.isIncomplete) {
      incompleteHits.push({
        q_id: r.q_id,
        stage: r.stage,
        subject_key: r.subject_key,
        question_type: r.question_type,
        source: r.source_file_name,
        stem_preview: (r.stem_text || '').replace(/\s+/g, ' ').slice(0, 70),
        reasons: chk.reasons
      });
    }
  }

  // 4. 高中历史选择题 5 要素摸底
  let histTotal = 0;
  let histPass = 0;
  const histMissingStats = {};
  for (const r of qbRows) {
    const h = inspectSeniorHistoryQuality(r);
    if (!h) continue;
    histTotal += 1;
    if (h.pass) histPass += 1;
    else {
      for (const m of h.missing) histMissingStats[m] = (histMissingStats[m] || 0) + 1;
    }
  }

  // 5. 学科字数/解析过短辅助巡检 (< 12字)
  const shortAnalysisHits = qbRows.filter(r => (r.analysis_text || '').replace(/\s+/g, '').length < 12).map(r => ({
    q_id: r.q_id, stage: r.stage, subject_key: r.subject_key, source: r.source_file_name, ana: r.analysis_text
  }));

  console.log('==================== P0 只读巡检报告汇总 ====================');
  console.log(`1) 跨学科污染题目总数：${crossHits.length} 条`);
  console.log('   细分类型：', JSON.stringify(crossByKind));
  for (const x of crossHits.slice(0, 12)) {
    console.log(`   - [${x.q_id}] (${x.stage}/${SUBJECT_CN[x.subject_key] || x.subject_key}) ${x.detail} | 题干：${x.stem_preview}`);
  }

  console.log(`\n2) 讲义表夹带选择题/套卷结构总数：${kbPolluted.length} 条`);
  for (const d of kbPolluted.slice(0, 15)) {
    console.log(`   - [${d.doc_id}] (${d.stage}/${SUBJECT_CN[d.subject_key] || d.subject_key}) 《${d.title}》 (${d.char_count}字) -> ${d.reasons.join('、')}`);
  }

  console.log(`\n3) 残缺复合题 / 英语语篇拆散单题 / 同上略 下架候选总数：${incompleteHits.length} 条`);
  for (const x of incompleteHits.slice(0, 15)) {
    console.log(`   - [${x.q_id}] (${x.stage}/${SUBJECT_CN[x.subject_key] || x.subject_key} · ${x.question_type}) ${x.reasons.join('; ')} | 题干：${x.stem_preview}`);
  }

  console.log(`\n3.5) 英语听力下架候选总数（invalid_listening）：${listeningHits.length} 条`);
  for (const x of listeningHits.slice(0, 12)) {
    console.log(`   - [${x.q_id}] (${x.stage}/${x.question_type}) ${x.reason} | 题干：${x.stem_preview}`);
  }

  console.log(`\n4) 高中历史选择题解析 5 要素现状摸底：共 ${histTotal} 题，完全满足 5 要素 ${histPass} 题，待补全 ${histTotal - histPass} 题`);
  console.log('   缺项分布：', JSON.stringify(histMissingStats));

  console.log(`\n5) 解析字数过短(<12字)提示：${shortAnalysisHits.length} 条`);
  for (const x of shortAnalysisHits.slice(0, 8)) {
    console.log(`   - [${x.q_id}] (${x.stage}/${x.subject_key}) 解析="${x.ana}" | 来源：${x.source}`);
  }

  fs.mkdirSync(path.dirname(REPORT_OUT), { recursive: true });
  fs.writeFileSync(REPORT_OUT, JSON.stringify({
    auditedAt: new Date().toISOString(),
    mode: opts.dryRun ? 'dry-run' : 'execute',
    snapshot: { activeQuestions: qbRows.length, kbDocs: kbRows.length, dbSizeMb },
    crossSubjectPollution: crossHits,
    kbDocWithQuestions: kbPolluted,
    listeningQuestions: listeningHits,
    incompleteQuestions: incompleteHits,
    seniorHistoryAudit: { total: histTotal, pass5Elements: histPass, missingStats: histMissingStats },
    shortAnalysisHints: shortAnalysisHits
  }, null, 2), 'utf8');
  console.log(`\n📝 详细逐条清单已写入：${REPORT_OUT}`);

  if (opts.dryRun) {
    console.log('\n🛡️ 当前为 --dry-run 只读巡检模式，未对云端 D1 做任何删除或修改。确认后请使用 --execute 执行清洗。');
    return;
  }

  // ==================== --execute 模式正式执行 ====================
  const sqlStmts = [];

  // A. 标记残缺复合题 & 明显无归属跨科错科题为 invalid_incomplete；英语听力题标记为 invalid_listening
  const listenIdList = listeningHits.map(x => x.q_id);
  for (let i = 0; i < listenIdList.length; i += 60) {
    const chunk = listenIdList.slice(i, i + 60).map(id => sqlStr(id)).join(', ');
    sqlStmts.push(`UPDATE question_bank SET review_status = 'invalid_listening' WHERE q_id IN (${chunk});`);
  }

  const markIds = new Set();
  for (const x of incompleteHits) markIds.add(x.q_id);
  for (const x of crossHits) {
    markIds.add(x.q_id);
  }
  const idList = [...markIds];
  for (let i = 0; i < idList.length; i += 60) {
    const chunk = idList.slice(i, i + 60).map(id => sqlStr(id)).join(', ');
    sqlStmts.push(`UPDATE question_bank SET review_status = 'invalid_incomplete' WHERE q_id IN (${chunk});`);
  }

  // B. 将讲义表中含试题结构的文档剥离提取到待复核题库 (review_status = 'unreviewed')
  let migratedQCount = 0;
  let cleanedKbCount = 0;
  let removedKbCount = 0;
  const docMap = new Map(kbRows.map(d => [d.doc_id, d]));

  for (const kp of kbPolluted) {
    const doc = docMap.get(kp.doc_id);
    if (!doc) continue;
    const rawMd = String(doc.content_markdown || '');
    const splitRes = await splitAndClassifyDocument({
      rawText: rawMd,
      stage: doc.stage,
      subjectKey: doc.subject_key,
      aiBinding: null,
      existingQuestions: []
    });
    const validExtracted = (splitRes.items || []).filter(it => {
      const a = String(it.answer || '').trim();
      const n = String(it.analysis || '').trim();
      return a && n && !/待教师核校|按《(?:考点)?过关手册》对应通法/.test(a + n) && !/^略(?:$|（)/.test(a);
    });

    for (const it of validExtracted) {
      const tHash = it.textHash || computeTextHash(it.stem);
      const sSig = it.semanticSig || computeSemanticSignature(it.stem);
      const qId = `qb_kb_${tHash.slice(-10)}_${migratedQCount}`;
      sqlStmts.push(
        `INSERT OR IGNORE INTO question_bank (` +
        `q_id, stage, subject_key, manual_node_id, difficulty, question_type, ` +
        `stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url, ` +
        `text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status` +
        `) VALUES (` +
        `${sqlStr(qId)}, ${sqlStr(doc.stage)}, ${sqlStr(doc.subject_key)}, ${sqlStr(it.manualNodeId || doc.manual_node_id)}, ` +
        `${sqlStr(it.difficulty || '中等')}, ${sqlStr(it.questionType || '选择')}, ` +
        `${sqlStr(it.stem)}, ${sqlStr(JSON.stringify(it.options || []))}, ${sqlStr(it.answer)}, ${sqlStr(it.analysis)}, ` +
        `'', '', ${sqlStr(tHash)}, ${sqlStr(sSig)}, 0, NULL, ${sqlStr(doc.source_file_name || doc.title)}, 'unreviewed');`
      );
      migratedQCount += 1;
    }

    // 剔除讲义正文中的题号/选项片段，若剩余纯讲义>=150字则保留清理版，否则删除该错放讲义记录
    const nonQuestionLines = rawMd.split(/\r?\n/).filter(ln => {
      const s = ln.trim();
      if (!s) return false;
      if (/^(?:[A-D]\s*[.．、]|\d{1,2}\s*[.．、]|【答案】|【解析】|【详解】|参考答案[:：])/.test(s)) return false;
      return true;
    }).join('\n').trim();

    if (nonQuestionLines.length >= 150 && !kp.hasExamSection) {
      sqlStmts.push(`UPDATE knowledge_base_docs SET content_markdown = ${sqlStr(nonQuestionLines)} WHERE doc_id = ${sqlStr(doc.doc_id)};`);
      cleanedKbCount += 1;
    } else {
      sqlStmts.push(`DELETE FROM knowledge_base_docs WHERE doc_id = ${sqlStr(doc.doc_id)};`);
      removedKbCount += 1;
    }
  }

  console.log(`\n⚙️ 准备提交清洗 SQL ${sqlStmts.length} 条：标记听力下架 ${listenIdList.length} 题、残缺隔离 ${idList.length} 题，讲义剥离迁移 ${migratedQCount} 题（清理保留讲义 ${cleanedKbCount} 篇、删除纯试卷讲义 ${removedKbCount} 篇）...`);
  if (sqlStmts.length) {
    for (let i = 0; i < sqlStmts.length; i += 40) {
      const newSize = runD1FileSql(sqlStmts.slice(i, i + 40).join('\n'));
      console.log(`   已提交 ${Math.min(i + 40, sqlStmts.length)}/${sqlStmts.length} 条${newSize ? ` | D1 已用 ${(newSize / 1024 / 1024).toFixed(2)} MB` : ''}`);
    }
  }
  console.log('✅ --execute 正式清洗完成。');
}

main().catch(err => {
  console.error('❌ 巡检脚本失败：', err);
  process.exit(1);
});
