#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 存量全量题库自动归类至《考点过关手册》5,010 标准节点脚本
 *
 * 用法：
 *   node scripts/classify_questions_to_manual.mjs --dry-run   # 默认预览：统计各科归类计划与成功率，不修改 D1
 *   node scripts/classify_questions_to_manual.mjs --execute   # 正式将匹配结果写回云端 D1 question_bank
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import {
  retrieveTopKManualNodes,
  cleanQuestionAnalysisForMatching
} from '../question-ingestor.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const PLAN_OUT = path.join(ROOT_DIR, '.ingest_state', 'classify_dryrun_plan.json');

const SUBJECT_CN = {
  cn: '语文', math: '数学', en: '英语', phys: '物理',
  chem: '化学', politics: '道德与法治/政治', bio: '生物',
  hist: '历史', geo: '地理'
};

const SEMANTIC_SCORE_THRESHOLD = 2.0;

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
  const tmpFile = path.join(os.tmpdir(), `mrxu_classify_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.sql`);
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
  return `'${String(val).replace(/\0/g, '').replace(/'/g, "''")}'`;
}

function fetchAllValidQuestions(pageSize = 350) {
  const rows = [];
  let offset = 0;
  let lastSize = 0;
  while (true) {
    const sql = `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, analysis_text, source_file_name, review_status FROM question_bank WHERE review_status NOT IN ('discarded', 'invalid_incomplete') ORDER BY rowid ASC LIMIT ${pageSize} OFFSET ${offset};`;
    const { results, sizeAfter } = runD1Command(sql);
    if (sizeAfter) lastSize = sizeAfter;
    if (!results.length) break;
    rows.push(...results);
    if (results.length < pageSize) break;
    offset += pageSize;
  }
  return { rows, sizeAfter: lastSize };
}

// ==================== 构建精确 5,010 节点权威索引 ====================
function buildExactNodeIndex() {
  const validNodeMap = new Map();
  for (const st of ['junior', 'senior']) {
    const stageObj = FULL_MANUAL_CATALOG[st] || {};
    for (const [subjKey, subj] of Object.entries(stageObj)) {
      for (const n of (subj.flatNodes || [])) {
        validNodeMap.set(n.nodeId, n);
      }
    }
  }
  return validNodeMap;
}

function stripNodeDecorations(title) {
  return String(title || '')
    .replace(/^(?:\d+\s+)?题型[一二三四五六七八九十\d]+[：:\s]*/, '')
    .replace(/^题型方法\d+[：:\s]*/, '')
    .replace(/^【[^】]{1,18}】/, '')
    .replace(/知识\d+\s*/, '')
    .replace(/（共\d+小题）|\(\d+题型\)/g, '')
    .replace(/[\s：:、，,。；;（）()]/g, '')
    .toLowerCase()
    .trim();
}

function resolveCatalogBucket(stage, subjectKey) {
  if (FULL_MANUAL_CATALOG?.[stage]?.[subjectKey]) {
    return { stage, subjectKey };
  }
  if (FULL_MANUAL_CATALOG?.senior?.[subjectKey]) {
    return { stage: 'senior', subjectKey };
  }
  if (FULL_MANUAL_CATALOG?.junior?.[subjectKey]) {
    return { stage: 'junior', subjectKey };
  }
  return null;
}

/**
 * 从题干/解析/来源文件名抽取考点提示标签（如【考点】...、本题考查...）
 */
function extractTopicHint(row) {
  const hints = [];
  const src = String(row.source_file_name || '');
  if (src) {
    const cleanSrc = src.replace(/\.(docx?|pdf|json)$/i, '').replace(/\d{4}年?/g, '');
    hints.push(cleanSrc);
  }
  const ana = String(row.analysis_text || '');
  const m1 = ana.match(/(?:本题考查|考查知识点[:：]?|主要考查|考点[:：]|【考点】|【知识点】)([^。；;\n]{2,40})/);
  if (m1) hints.push(m1[1].trim());
  const stem = String(row.stem_text || '');
  const m2 = stem.match(/^【([^】]{2,28})】/);
  if (m2) hints.push(m2[1].trim());
  return hints.join(' ').trim();
}

/**
 * 两阶段归类匹配：
 *   阶段一：精确标题/核心考点短语匹配
 *   阶段二：IDF 语义相似度 + 16 科专业信号词检索
 */
function classifySingleQuestion(row, validNodeMap) {
  const bucket = resolveCatalogBucket(row.stage, row.subject_key);
  if (!bucket) {
    return {
      matched: false,
      tier: 'unmatched',
      reason: `未知学段学科(${row.stage}/${row.subject_key})`
    };
  }

  const catalogSubj = FULL_MANUAL_CATALOG[bucket.stage][bucket.subjectKey];
  const nodes = catalogSubj.flatNodes || [];
  const topicHint = extractTopicHint(row);
  const cleanedAna = cleanQuestionAnalysisForMatching(row.analysis_text || '');
  let opts = [];
  try { opts = JSON.parse(row.options_json || '[]'); } catch (_) {}
  const optText = Array.isArray(opts) ? opts.join(' ') : '';

  const hintNorm = topicHint.replace(/[\s：:、，,。；;（）()]/g, '').toLowerCase();
  const stemAnaNorm = `${row.stem_text || ''} ${cleanedAna}`.replace(/[\s：:、，,。；;（）()]/g, '').toLowerCase();

  // 阶段一：精确标题/考点核心名匹配
  let bestExact = null;
  let bestExactLen = 0;
  for (const n of nodes) {
    const core = stripNodeDecorations(n.title);
    if (core.length < 4) continue;
    if (hintNorm && (hintNorm === core || hintNorm.includes(core))) {
      if (core.length > bestExactLen) {
        bestExact = n;
        bestExactLen = core.length;
      }
    } else if (!bestExact && core.length >= 6 && stemAnaNorm.includes(core)) {
      if (core.length > bestExactLen) {
        bestExact = n;
        bestExactLen = core.length;
      }
    }
  }
  if (bestExact) {
    return {
      matched: true,
      tier: 'exact_title',
      score: 99,
      node: bestExact,
      targetStage: bucket.stage,
      targetSubj: bucket.subjectKey
    };
  }

  // 阶段二：两阶段语义相似度 + 专业关键词检索
  const candidates = retrieveTopKManualNodes(
    bucket.stage,
    bucket.subjectKey,
    {
      stem: row.stem_text || '',
      options: optText,
      analysis: row.analysis_text || '',
      scope: topicHint,
      questionType: row.question_type || ''
    },
    5
  );

  const top1 = candidates[0];
  if (!top1 || Number(top1.score || 0) < SEMANTIC_SCORE_THRESHOLD) {
    return {
      matched: false,
      tier: 'unmatched',
      topScore: top1 ? Number(top1.score) : 0,
      topCandidate: top1 ? `${top1.nodeId} (${top1.title})` : 'none',
      reason: `语义得分低于阈值(${top1 ? top1.score : 0} < ${SEMANTIC_SCORE_THRESHOLD})，建议人工复核`
    };
  }

  return {
    matched: true,
    tier: 'semantic_keyword',
    score: Number(top1.score),
    node: validNodeMap.get(top1.nodeId) || top1,
    targetStage: bucket.stage,
    targetSubj: bucket.subjectKey
  };
}

// ==================== 主流程 ====================
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const validNodeMap = buildExactNodeIndex();
  console.log(`📚 已加载《考点过关手册》权威标准目录：共 ${validNodeMap.size} 个标准题型节点（16 学科）。`);
  console.log(`🔍 启动全量有效题库归类核查（模式：${opts.dryRun ? 'Dry-Run 预览，绝不写库' : '正式写入 D1 更新 manual_node_id'}）...\n`);

  const { rows, sizeAfter } = fetchAllValidQuestions(350);
  console.log(`📊 D1 当前有效题目总数：${rows.length} 条（已排除 discard / invalid_incomplete，D1 已用 ${(sizeAfter / 1024 / 1024).toFixed(2)} MB）。\n`);

  const byBucket = {};
  const ensureBucketStats = (stage, subj) => {
    const k = `${stage}::${subj}`;
    if (!byBucket[k]) {
      byBucket[k] = {
        key: k,
        stageCn: stage === 'junior' ? '初中' : '高中',
        subjCn: SUBJECT_CN[subj] || subj,
        totalValid: 0,
        alreadyValid: 0,
        fallbackC1I1Count: 0,
        needsReclassify: 0,
        invalidReasonCounts: { empty: 0, not_in_catalog: 0, stage_subj_mismatch: 0 },
        matchedExact: 0,
        matchedSemantic: 0,
        unmatched: 0
      };
    }
    return byBucket[k];
  };

  const reclassifyUpdates = [];
  const unmatchedItems = [];
  const sampleMatched = [];

  for (const row of rows) {
    const st = ensureBucketStats(row.stage, row.subject_key);
    st.totalValid += 1;

    const rawNodeId = String(row.manual_node_id || '').trim();
    const expectedBucket = resolveCatalogBucket(row.stage, row.subject_key);
    const exactNode = rawNodeId ? validNodeMap.get(rawNodeId) : null;

    let isCurrentlyValid = false;
    if (!rawNodeId) {
      st.invalidReasonCounts.empty += 1;
    } else if (!exactNode) {
      st.invalidReasonCounts.not_in_catalog += 1;
    } else if (expectedBucket && (exactNode.stage !== expectedBucket.stage || exactNode.subjectKey !== expectedBucket.subjectKey)) {
      st.invalidReasonCounts.stage_subj_mismatch += 1;
    } else {
      isCurrentlyValid = true;
    }

    if (isCurrentlyValid) {
      st.alreadyValid += 1;
      if (/_c1_i1$/.test(rawNodeId)) st.fallbackC1I1Count += 1;
      continue;
    }

    st.needsReclassify += 1;
    const res = classifySingleQuestion(row, validNodeMap);
    if (res.matched) {
      if (res.tier === 'exact_title') st.matchedExact += 1;
      else st.matchedSemantic += 1;

      const rec = {
        qId: row.q_id,
        stage: row.stage,
        subjectKey: row.subject_key,
        oldNodeId: rawNodeId || '(空)',
        newNodeId: res.node.nodeId,
        newNodeTitle: res.node.title,
        chapterTitle: res.node.chapterTitle,
        tier: res.tier,
        score: res.score,
        stemPreview: String(row.stem_text || '').replace(/\s+/g, ' ').slice(0, 48)
      };
      reclassifyUpdates.push(rec);
      if (sampleMatched.length < 15) sampleMatched.push(rec);
    } else {
      st.unmatched += 1;
      unmatchedItems.push({
        qId: row.q_id,
        stage: row.stage,
        subjectKey: row.subject_key,
        oldNodeId: rawNodeId || '(空)',
        reason: res.reason,
        topScore: res.topScore || 0,
        stemPreview: String(row.stem_text || '').replace(/\s+/g, ' ').slice(0, 65)
      });
    }
  }

  // 汇总统计与分科输出
  let sumValid = 0;
  let sumAlready = 0;
  let sumNeed = 0;
  let sumMatchedExact = 0;
  let sumMatchedSem = 0;
  let sumUnmatched = 0;

  console.log('📋 分学段分学科核查与归类预览明细：');
  const sortedStats = Object.values(byBucket).sort((a, b) => a.key.localeCompare(b.key));
  for (const s of sortedStats) {
    sumValid += s.totalValid;
    sumAlready += s.alreadyValid;
    sumNeed += s.needsReclassify;
    sumMatchedExact += s.matchedExact;
    sumMatchedSem += s.matchedSemantic;
    sumUnmatched += s.unmatched;

    const matchedSub = s.matchedExact + s.matchedSemantic;
    const reclassifyRate = s.needsReclassify > 0 ? ((matchedSub / s.needsReclassify) * 100).toFixed(1) : '100.0';
    const overallBoundRate = s.totalValid > 0 ? (((s.alreadyValid + matchedSub) / s.totalValid) * 100).toFixed(1) : '100.0';
    console.log(
      `  • ${s.stageCn}${s.subjCn.padEnd(7, ' ')} | 总有效 ${String(s.totalValid).padStart(4)} | 已绑定有效节点 ${String(s.alreadyValid).padStart(4)} | 待归类/失效 ${String(s.needsReclassify).padStart(4)} -> 拟归类 ${String(matchedSub).padStart(4)} (精确 ${s.matchedExact} + 语义 ${s.matchedSemantic}), 无法匹配 ${String(s.unmatched).padStart(3)} | 待归类成功率 ${reclassifyRate}% | 归类后全科覆盖率 ${overallBoundRate}%`
    );
  }

  const totalMatched = sumMatchedExact + sumMatchedSem;
  const totalRate = sumNeed > 0 ? ((totalMatched / sumNeed) * 100).toFixed(2) : '100.00';
  const finalCoverage = sumValid > 0 ? (((sumAlready + totalMatched) / sumValid) * 100).toFixed(2) : '100.00';

  console.log('\n============================================================');
  console.log(`📦 全库汇总：有效题 ${sumValid} 条 | 已绑定有效节点 ${sumAlready} 条 | 待归类/节点失效 ${sumNeed} 条`);
  console.log(`🎯 归类匹配结果：成功匹配 ${totalMatched} 条（精确标题 ${sumMatchedExact} + 语义关键词 ${sumMatchedSem}，待归类成功率 ${totalRate}%），无法匹配需人工复核 ${sumUnmatched} 条`);
  console.log(`📈 预计执行后全库有效归类覆盖率：${finalCoverage}%（${sumAlready + totalMatched} / ${sumValid}）`);
  console.log('============================================================');

  if (sampleMatched.length) {
    console.log('\n🔎 拟归类结果抽样（前 15 条）：');
    for (const r of sampleMatched) {
      console.log(`  [${r.tier}|score=${r.score}] ${r.qId} (${r.stage}/${r.subjectKey}) ${r.oldNodeId} -> ${r.newNodeId} (${r.chapterTitle} · ${r.newNodeTitle}) | ${r.stemPreview}`);
    }
  }
  if (unmatchedItems.length) {
    console.log(`\n⚠️ 无法自动匹配需人工复核样本（共 ${unmatchedItems.length} 条，展示前 15 条）：`);
    for (const u of unmatchedItems.slice(0, 15)) {
      console.log(`  • ${u.qId} (${u.stage}/${u.subjectKey}) [${u.reason}] | ${u.stemPreview}`);
    }
  }

  fs.mkdirSync(path.dirname(PLAN_OUT), { recursive: true });
  fs.writeFileSync(PLAN_OUT, JSON.stringify({
    generatedAt: new Date().toISOString(),
    summary: { sumValid, sumAlready, sumNeed, sumMatchedExact, sumMatchedSem, sumUnmatched, totalRate, finalCoverage },
    byBucket: sortedStats,
    reclassifyUpdates,
    unmatchedItems
  }, null, 2), 'utf8');
  console.log(`\n📝 完整明细已导出至：${PLAN_OUT}`);

  if (opts.dryRun) {
    console.log('\n⏸️ Dry-Run 预览完成，未修改云端 D1。确认各科成功率与样本无误后，请使用 --execute 参数正式写入数据库。');
    return;
  }

  if (!reclassifyUpdates.length) {
    console.log('\n✅ 全部有效题目均已归类或无新增待写入记录，无需写库。');
    return;
  }

  console.log(`\n🚀 开始写入 D1：共 ${reclassifyUpdates.length} 条 UPDATE 语句（每批 50 条）...`);
  let written = 0;
  let latestBytes = sizeAfter;
  for (let i = 0; i < reclassifyUpdates.length; i += 50) {
    const batch = reclassifyUpdates.slice(i, i + 50);
    const sqlText = batch.map(u =>
      `UPDATE question_bank SET manual_node_id = ${sqlStr(u.newNodeId)} WHERE q_id = ${sqlStr(u.qId)};`
    ).join('\n');
    const after = runD1FileSql(sqlText);
    if (after) latestBytes = after;
    written += batch.length;
  }
  console.log(`🎉 正式写库完成：已更新 ${written} 道题目的 manual_node_id，当前 D1 体积 ${(latestBytes / 1024 / 1024).toFixed(2)} MB / 5120 MB (5 GB)。`);
}

main().catch(err => {
  console.error('❌ 归类脚本执行异常：', err?.message || err);
  process.exit(1);
});
