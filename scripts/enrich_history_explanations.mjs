#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 高中历史存量题目全量《六维一体深度解析》重构、低阶烂题清洗与 470 节点精准对齐脚本
 *
 * 强制遵循《20年新高考历史教研标准》硬性熔断：
 *   1. 结构零缺失（6 大板块齐备，时间线>=4节点，四要素全满，统编教材溯源齐备，知识贴>=1）
 *   2. 字数底线 >= 600 字（去除空白符）
 *   3. 严禁“略/同上/空洞结合所学可知”
 *   4. 选择题必须逐一排雷全部 3 个错误选项；材料大题必须含【材料拆解】【教材迁移】【标准踩分点】
 *   5. 淘汰“某事件发生在哪一年/条约叫什么名字”低阶死记硬背烂题
 *
 * 用法：
 *   node scripts/enrich_history_explanations.mjs --dry-run
 *   node scripts/enrich_history_explanations.mjs --execute [--limit=30] [--concurrency=2] [--batch=1..6]
 *   node scripts/enrich_history_explanations.mjs --purge-rote --execute
 *   node scripts/enrich_history_explanations.mjs --import-file=path/to/enriched.json --execute
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { retrieveTopKManualNodes } from '../question-ingestor.mjs';
import {
  normalizeHistoryStudyPayload,
  inspectHistoryRoteMemorization,
  inspectSeniorHistoryEnrichmentQuality,
  computeHistoryStudyCharCount
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const REPORT_PATH = path.join(ROOT_DIR, '.ingest_state', 'enrich_history_report.json');

const BATCH_DEFS = {
  1: { name: '批次1：《纲要上》古代史（先秦至明清）', chapters: [1, 2, 3, 4] },
  2: { name: '批次2：《纲要上》近现代史（晚清至新时代）', chapters: [5, 6, 7, 8, 9, 10, 11] },
  3: { name: '批次3：《纲要下》世界史（古代至当代）', chapters: [12, 13, 14, 15, 16, 17, 18, 19, 20] },
  4: { name: '批次4：《选必1》国家制度与社会治理', chapters: [21, 22, 23, 24, 25, 26] },
  5: { name: '批次5：《选必2》经济与社会生活', chapters: [27, 28, 29, 30, 31, 32] },
  6: { name: '批次6：《选必3》文化交流与高三二轮融通', chapters: [33, 34, 35, 36, 37, 38] }
};

function loadEnvSecrets() {
  const out = {};
  try {
    const txt = fs.readFileSync(path.join(ROOT_DIR, '.dev.vars'), 'utf8');
    for (const line of txt.split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.+?)\s*$/);
      if (m) out[m[1]] = m[2].replace(/^["']|["']$/g, '').trim();
    }
  } catch (_) {}
  return out;
}

const SECRETS = loadEnvSecrets();
const ADMIN_ACCESS_CODE = process.env.MRXU_ADMIN_CODE || SECRETS.ADMIN_ACCESS_CODE || '';
const LLM_API_KEY = process.env.LLM_API_KEY || process.env.DEEPSEEK_API_KEY || process.env.OPENAI_API_KEY || SECRETS.LLM_API_KEY || SECRETS.DEEPSEEK_API_KEY || SECRETS.OPENAI_API_KEY || '';
const LLM_BASE_URL = (process.env.LLM_BASE_URL || SECRETS.LLM_BASE_URL || (process.env.DEEPSEEK_API_KEY || SECRETS.DEEPSEEK_API_KEY ? 'https://api.deepseek.com/v1' : 'https://api.openai.com/v1')).replace(/\/+$/, '');
const LLM_MODEL = process.env.LLM_MODEL || SECRETS.LLM_MODEL || (LLM_BASE_URL.includes('deepseek') ? 'deepseek-chat' : 'gpt-4o-mini');

function parseArgs(argv) {
  const opts = {
    dryRun: true,
    execute: false,
    purgeRote: false,
    reclassify: true,
    limit: 0,
    concurrency: 2,
    batch: 0,
    importFile: ''
  };
  for (const a of argv) {
    if (a === '--execute') { opts.execute = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.dryRun = true; opts.execute = false; }
    else if (a === '--purge-rote') opts.purgeRote = true;
    else if (a === '--no-reclassify') opts.reclassify = false;
    else if (a.startsWith('--limit=')) opts.limit = Math.max(0, Number(a.split('=')[1] || 0));
    else if (a.startsWith('--concurrency=')) opts.concurrency = Math.min(4, Math.max(1, Number(a.split('=')[1] || 2)));
    else if (a.startsWith('--batch=')) opts.batch = Math.max(0, Math.min(6, Number(a.split('=')[1] || 0)));
    else if (a.startsWith('--import-file=')) opts.importFile = a.slice('--import-file='.length).trim();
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
  throw new Error(`无法解析 Wrangler 输出：${s.slice(0, 200)}`);
}

function runD1Command(sql) {
  const stdout = execFileSync(
    process.execPath,
    [WRANGLER_JS, 'd1', 'execute', D1_DB_NAME, '--remote', '--command', sql, '--json'],
    { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
  );
  const parsed = parseWranglerJsonStdout(stdout);
  const first = Array.isArray(parsed) ? parsed[0] : parsed;
  return first?.results || [];
}

function runD1FileSql(sqlText) {
  const tmpFile = path.join(os.tmpdir(), `mrxu_hist_enrich_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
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
  return `'${clean.replace(/'/g, "''")}'`;
}

function getChapterNumFromNodeId(nodeId) {
  const m = String(nodeId || '').match(/^senior_hist_c(\d+)_i\d+$/);
  return m ? Number(m[1]) : 0;
}

function getBatchNoForNodeId(nodeId) {
  const c = getChapterNumFromNodeId(nodeId);
  for (const [bNo, def] of Object.entries(BATCH_DEFS)) {
    if (def.chapters.includes(c)) return Number(bNo);
  }
  return 0;
}

function fetchActiveSeniorHistory() {
  const rows = [];
  const pageSize = 150;
  let offset = 0;
  while (true) {
    const sql = `
      SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
             stem_text, options_json, answer_text, analysis_text, diagram_svg,
             COALESCE(image_url, '') AS image_url,
             COALESCE(hist_study_json, '') AS hist_study_json,
             source_file_name, review_status
      FROM question_bank
      WHERE stage = 'senior' AND subject_key = 'hist'
        AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
      ORDER BY CASE WHEN q_id LIKE 'qb_gpt_%' THEN 0 ELSE 1 END, created_at DESC
      LIMIT ${pageSize} OFFSET ${offset};
    `;
    const batch = runD1Command(sql);
    if (!batch.length) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }
  return rows;
}

async function callWorkerEnrichHistory(qId) {
  const resp = await fetch(`${WORKER_ORIGIN}/api/v1/history/enrich-question`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({ qId, force: true })
  });
  const text = await resp.text();
  let json = {};
  try { json = JSON.parse(text); } catch (_) {}
  return { status: resp.status, ok: resp.ok, json, rawText: text };
}

async function callExternalLlmEnrich(row, retryHint = '') {
  let opts = [];
  try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
  const sysPrompt =
    '你是拥有20年新高考历史命题与教研经验的资深专家。你将收到一道高中历史真题（严禁篡改原题干史料、选项或标准答案）。\n' +
    '请严格对照人教版统编高中历史5册教材（《中外历史纲要（上/下）》《选择性必修1/2/3》），生成不低于 680 字的高效率提分《六维一体深度解析》JSON：\n' +
    '1. `reasoningType`：必须为 "时间推理"、"事件推理" 或 "时空+事件双维推理"。\n' +
    '2. `thinkingSteps`：`step1Clues`（抓题眼）、`step2Era`（联时代阶段特征）、`step3Options`（选择题必须逐一剖析B、C、D等全部3个错误选项具体错因；材料大题必须按【材料拆解】【教材迁移】【标准踩分点】分条作答）。\n' +
    '3. `timeline`：4~6 个关联时间节点 `[{"year":"...","event":"...","significance":"..."}]`。\n' +
    '4. `coreOverview`：`background`、`figures`、`measures`、`impact`（四要素全部饱满展开）。\n' +
    '5. `textbookTrace`：`book`、`unit`、`lesson`、`subheading`、`approxPage`（“约第XX页（以统编版教材为准）”）、`quote`（教材核心定论原句）。\n' +
    '6. `stickyNotes`：1~2 条高分知识贴 `[{"title":"易混辨析/答题模板","content":"..."}]`。\n' +
    '严禁出现“略”“同上”“结合所学可知”无下文等占位词！必须仅返回严格合法 JSON。';

  const userMsg = JSON.stringify({
    sourceFile: row.source_file_name || '',
    questionType: row.question_type || '选择',
    stem: String(row.stem_text || '').slice(0, 5000),
    options: Array.isArray(opts) ? opts.slice(0, 8) : [],
    answer: String(row.answer_text || '').slice(0, 800),
    existingAnalysis: String(row.analysis_text || '').slice(0, 1200)
  }) + retryHint;

  const resp = await fetch(`${LLM_BASE_URL}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${LLM_API_KEY}`
    },
    body: JSON.stringify({
      model: LLM_MODEL,
      temperature: 0.1,
      messages: [
        { role: 'system', content: sysPrompt },
        { role: 'user', content: userMsg }
      ]
    })
  });
  const data = await resp.json();
  const content = data?.choices?.[0]?.message?.content || '';
  const m = content.match(/\{[\s\S]*\}/);
  if (!m) throw new Error(`外部模型返回非 JSON (${resp.status})`);
  return JSON.parse(m[0]);
}

function buildSummaryAnalysis(normStudy) {
  return [
    `【思路判定：${normStudy.reasoningType}】${normStudy.thinkingSteps.step1Clues}`,
    `【时空与背景】${normStudy.coreOverview.background}`,
    `【人物/举措/影响】${normStudy.coreOverview.figures}；${normStudy.coreOverview.measures}；${normStudy.coreOverview.impact}`,
    `【关联时间线】${normStudy.timeline.map(t => `${t.year} ${t.event}`).join(' → ')}`,
    `【人教版教材溯源】${normStudy.textbookTrace.book}${normStudy.textbookTrace.lesson}（${normStudy.textbookTrace.approxPage}）`,
    `【思维排除】${normStudy.thinkingSteps.step3Options}`
  ].join('\n');
}

async function runImportFileMode(importFile, execute) {
  const abs = path.resolve(importFile);
  const rawList = JSON.parse(fs.readFileSync(abs, 'utf8'));
  const items = Array.isArray(rawList) ? rawList : (rawList.items || rawList.questions || []);
  const d1Rows = fetchActiveSeniorHistory();
  const byQid = new Map(d1Rows.map(r => [r.q_id, r]));
  const validNodeSet = new Set((FULL_MANUAL_CATALOG?.senior?.hist?.flatNodes || []).map(n => n.nodeId));

  const accepted = [];
  const rejected = [];

  for (const item of items) {
    const qId = String(item.qId || item.q_id || '').trim();
    const base = byQid.get(qId);
    if (!base) {
      rejected.push({ qId, reason: 'D1 中未找到对应活跃历史题' });
      continue;
    }
    const normStudy = normalizeHistoryStudyPayload(item.histStudy || item.hist_study || item);
    const gate = inspectSeniorHistoryEnrichmentQuality({ ...base, histStudy: normStudy }, { checkRoteStem: false });
    if (!gate.pass) {
      rejected.push({ qId, reason: gate.reasons.join('；'), totalChars: gate.totalChars });
      continue;
    }
    let nodeId = String(item.manualNodeId || item.manual_node_id || base.manual_node_id || '').trim();
    if (!validNodeSet.has(nodeId)) {
      const top = retrieveTopKManualNodes('senior', 'hist', { stem: base.stem_text, analysis: buildSummaryAnalysis(normStudy), questionType: base.question_type }, 3)[0];
      nodeId = top?.nodeId || 'senior_hist_c1_i1';
    }
    const finalAna = String(base.analysis_text || '').trim().length >= 80
      ? `${buildSummaryAnalysis(normStudy)}\n【原卷补充】${String(base.analysis_text).trim()}`
      : buildSummaryAnalysis(normStudy);
    accepted.push({ qId, nodeId, histStudyJson: JSON.stringify(normStudy), finalAna, totalChars: gate.totalChars });
  }

  console.log(`\n📥 导入校验完成：通过防偷懒熔断 ${accepted.length} 题，拦截不合格 ${rejected.length} 题。`);
  if (rejected.length) {
    for (const r of rejected.slice(0, 10)) console.warn(`   🛡️ 拦截 ${r.qId}: ${r.reason}`);
  }
  if (!execute || !accepted.length) return;

  const stmts = accepted.map(a =>
    `UPDATE question_bank SET manual_node_id = ${sqlStr(a.nodeId)}, hist_study_json = ${sqlStr(a.histStudyJson)}, analysis_text = ${sqlStr(a.finalAna)}, review_status = 'approved' WHERE q_id = ${sqlStr(a.qId)};`
  );
  let dbSize = 0;
  for (let i = 0; i < stmts.length; i += 6) {
    dbSize = runD1FileSql(stmts.slice(i, i + 6).join('\n'));
  }
  console.log(`✅ 已写入 D1 ${accepted.length} 道六维重构历史真题（approved），当前 D1 占用 ${(dbSize / 1024 / 1024).toFixed(2)} MB。`);
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.importFile) {
    await runImportFileMode(opts.importFile, opts.execute);
    return;
  }

  console.log(`\n🏛️ 启动高中历史存量题库《六维一体深度解析》全量重构巡检（模式：${opts.dryRun ? 'Dry-Run 预览' : 'Execute 写库'}）...`);
  const allRows = fetchActiveSeniorHistory();
  const validNodeSet = new Set((FULL_MANUAL_CATALOG?.senior?.hist?.flatNodes || []).map(n => n.nodeId));
  const totalNodes = validNodeSet.size;

  const roteRows = [];
  const compliantRows = [];
  const pendingRows = [];
  const nodeReclassifyUpdates = [];
  const coveredNodes = new Set();
  const batchStats = { 1: { total: 0, ok: 0, pending: 0 }, 2: { total: 0, ok: 0, pending: 0 }, 3: { total: 0, ok: 0, pending: 0 }, 4: { total: 0, ok: 0, pending: 0 }, 5: { total: 0, ok: 0, pending: 0 }, 6: { total: 0, ok: 0, pending: 0 } };

  for (const r of allRows) {
    const rote = inspectHistoryRoteMemorization(r);
    if (rote.isRote) {
      roteRows.push({ row: r, reason: rote.reason });
      continue;
    }

    let effNodeId = r.manual_node_id || '';
    if (opts.reclassify && !validNodeSet.has(effNodeId)) {
      const top = retrieveTopKManualNodes('senior', 'hist', {
        stem: r.stem_text,
        analysis: r.analysis_text,
        questionType: r.question_type
      }, 3)[0];
      if (top?.nodeId && top.nodeId !== effNodeId) {
        effNodeId = top.nodeId;
        nodeReclassifyUpdates.push({ qId: r.q_id, nodeId: effNodeId });
      }
    }
    if (validNodeSet.has(effNodeId)) coveredNodes.add(effNodeId);

    const bNo = getBatchNoForNodeId(effNodeId);
    const gate = inspectSeniorHistoryEnrichmentQuality(r, { checkRoteStem: false });
    if (gate.pass) {
      compliantRows.push({ row: r, totalChars: gate.totalChars, batchNo: bNo });
      if (bNo && batchStats[bNo]) { batchStats[bNo].total += 1; batchStats[bNo].ok += 1; }
    } else {
      pendingRows.push({ row: r, reasons: gate.reasons, batchNo: bNo, nodeId: effNodeId });
      if (bNo && batchStats[bNo]) { batchStats[bNo].total += 1; batchStats[bNo].pending += 1; }
    }
  }

  console.log(`📊 D1 高中历史活跃题目总数：${allRows.length} 道（全科手册共 ${totalNodes} 个节点，当前已绑定覆盖 ${coveredNodes.size} 个节点）`);
  console.log(`   - ✅ 已达标 600+ 字《六维一体深度解析》：${compliantRows.length} 道`);
  console.log(`   - ⏳ 待重构为六维深解的优质真题/模拟题：${pendingRows.length} 道`);
  console.log(`   - 🗑️ 检出低阶死记硬背/OCR错字烂题：${roteRows.length} 道`);
  if (nodeReclassifyUpdates.length) {
    console.log(`   - 🧭 节点失效需重绑定的题目：${nodeReclassifyUpdates.length} 道`);
  }
  console.log('   - 分教材批次存量分布：');
  for (let b = 1; b <= 6; b++) {
    console.log(`     * ${BATCH_DEFS[b].name}：有效 ${batchStats[b].total} 题（已六维 ${batchStats[b].ok} / 待重构 ${batchStats[b].pending}）`);
  }

  if (opts.dryRun) {
    if (roteRows.length) {
      console.log('\n🗑️ 低阶记忆烂题样例（前 8 条）：');
      for (const rr of roteRows.slice(0, 8)) {
        console.log(`   - ${rr.row.q_id} [${rr.row.source_file_name}]: ${rr.reason} | “${String(rr.row.stem_text).replace(/\s+/g, ' ').slice(0, 50)}”`);
      }
    }
    console.log('\n📝 Dry-Run 预览完成，未改库。请使用 --execute 执行清洗与重构。');
    return;
  }

  // Execute: 1) 下架低阶烂题（若指定 --purge-rote 或 --execute 清理）
  let purgedCount = 0;
  if ((opts.purgeRote || roteRows.length > 0) && roteRows.length > 0) {
    const purgeSqls = roteRows.map(rr =>
      `UPDATE question_bank SET review_status = 'invalid_incomplete' WHERE q_id = ${sqlStr(rr.row.q_id)};`
    );
    for (let i = 0; i < purgeSqls.length; i += 25) {
      runD1FileSql(purgeSqls.slice(i, i + 25).join('\n'));
    }
    purgedCount = roteRows.length;
    console.log(`\n🧹 已下架低阶死记硬背/错字烂题 ${purgedCount} 道（标记为 invalid_incomplete）。`);
  }

  // Execute: 2) 修正失效 manual_node_id
  if (nodeReclassifyUpdates.length) {
    const fixSqls = nodeReclassifyUpdates.map(u =>
      `UPDATE question_bank SET manual_node_id = ${sqlStr(u.nodeId)} WHERE q_id = ${sqlStr(u.qId)};`
    );
    for (let i = 0; i < fixSqls.length; i += 25) {
      runD1FileSql(fixSqls.slice(i, i + 25).join('\n'));
    }
    console.log(`🧭 已完成 ${nodeReclassifyUpdates.length} 道题的《考点过关手册》节点校准绑定。`);
  }

  // 若仅清理烂题（--purge-rote 但无可用 AI 额度），允许单独执行
  const filteredPending = opts.batch > 0
    ? pendingRows.filter(p => p.batchNo === opts.batch)
    : pendingRows;
  const targets = opts.limit > 0 ? filteredPending.slice(0, opts.limit) : filteredPending;
  if (!targets.length) {
    console.log('\n✅ 当前筛选范围暂无待 AI 重构的题目。');
    return;
  }

  const useExternal = Boolean(LLM_API_KEY);
  console.log(`\n⚙️ 开始重构 ${targets.length} 道高中历史真题（引擎：${useExternal ? `外部LLM (${LLM_MODEL})` : `Workers AI (${WORKER_ORIGIN})`}，并发=${opts.concurrency}）...`);

  let nextIdx = 0;
  let quotaStopped = false;
  let quotaMsg = '';
  const succeeded = [];
  const failed = [];

  async function workerLoop() {
    while (!quotaStopped) {
      const idx = nextIdx++;
      if (idx >= targets.length) break;
      const { row } = targets[idx];
      let done = false;
      let lastErr = '';

      for (let attempt = 0; attempt < 2 && !done && !quotaStopped; attempt++) {
        try {
          if (useExternal) {
            const hint = attempt === 1 && lastErr ? `\n上次输出未通过质量熔断（${lastErr}），请务必补足至650字以上并逐项排除全部错误选项。` : '';
            const rawObj = await callExternalLlmEnrich(row, hint);
            const normStudy = normalizeHistoryStudyPayload(rawObj);
            const gate = inspectSeniorHistoryEnrichmentQuality({ ...row, histStudy: normStudy }, { checkRoteStem: false });
            if (!gate.pass) {
              lastErr = gate.reasons.join('；');
              continue;
            }
            const finalAna = String(row.analysis_text || '').trim().length >= 80
              ? `${buildSummaryAnalysis(normStudy)}\n【原卷补充】${String(row.analysis_text).trim()}`
              : buildSummaryAnalysis(normStudy);
            runD1FileSql(
              `UPDATE question_bank SET hist_study_json = ${sqlStr(JSON.stringify(normStudy))}, analysis_text = ${sqlStr(finalAna)}, review_status = 'approved' WHERE q_id = ${sqlStr(row.q_id)};`
            );
            succeeded.push({ qId: row.q_id, totalChars: gate.totalChars });
            done = true;
          } else {
            const res = await callWorkerEnrichHistory(row.q_id);
            if (res.ok && res.json?.histStudy) {
              const chars = computeHistoryStudyCharCount(res.json.histStudy);
              succeeded.push({ qId: row.q_id, totalChars: chars });
              done = true;
            } else if (res.status === 429 || res.json?.error === 'ai_quota_exceeded' || /4006|quota|neurons/i.test(res.rawText)) {
              quotaStopped = true;
              quotaMsg = res.json?.message || res.rawText.slice(0, 200);
              failed.push({ qId: row.q_id, error: quotaMsg });
              break;
            } else {
              lastErr = res.json?.message || res.json?.error || `HTTP ${res.status}`;
            }
          }
        } catch (err) {
          lastErr = err.message || 'error';
          if (/429|quota|insufficient_quota/i.test(lastErr)) {
            quotaStopped = true;
            quotaMsg = lastErr;
            failed.push({ qId: row.q_id, error: lastErr });
            break;
          }
        }
      }

      if (done && (succeeded.length <= 5 || succeeded.length % 5 === 0)) {
        console.log(`   ✅ [${succeeded.length}/${targets.length}] ${row.q_id} 重构通过熔断校验 (${succeeded[succeeded.length - 1].totalChars} 字)`);
      } else if (!done && !quotaStopped) {
        failed.push({ qId: row.q_id, error: lastErr || 'incomplete_output' });
        console.warn(`   ⚠️ ${row.q_id} 未通过熔断校验：${lastErr}`);
      }
      await new Promise(r => setTimeout(r, 150));
    }
  }

  await Promise.all(Array.from({ length: opts.concurrency }, () => workerLoop()));

  const report = {
    executedAt: new Date().toISOString(),
    purgedRoteCount: purgedCount,
    reclassifiedCount: nodeReclassifyUpdates.length,
    succeededCount: succeeded.length,
    failedCount: failed.length,
    remainingPendingApprox: Math.max(0, filteredPending.length - succeeded.length),
    quotaStopped,
    quotaMsg,
    failedItems: failed.slice(0, 30)
  };
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n📋 阶段 2 高中历史六维重构执行汇总：');
  console.log(`   - 清理低阶烂题：${purgedCount} 道`);
  console.log(`   - 成功重构并标记 approved：${succeeded.length} 道`);
  console.log(`   - 失败/跳过：${failed.length} 道`);
  if (quotaStopped) console.log(`   - ⚠️ 提前停止原因：${quotaMsg}`);
  console.log(`   - 尚待重构：${report.remainingPendingApprox} 道`);
}

main().catch(err => {
  console.error('❌ 历史批量重构脚本异常：', err);
  process.exit(1);
});
