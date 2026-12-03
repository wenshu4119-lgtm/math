#!/usr/bin/env node
/**
 * 铭师学习规划平台 (mrxu.uk)
 * 高中历史第二步（6个分册批次）高质量情境真题导入与《六维一体深度解析》门禁入库流水线
 *
 * 严格遵循：
 *   1. 仅从 extract_history_drive_batch.py 提取的真实云盘题源候选 JSON 导入；
 *   2. 前置剔除死记硬背烂题（inspectHistoryRoteMemorization）+ 精确/85%相似防重；
 *   3. 优先填补《考点过关手册》470 节点中的空白节点（均衡配额至 target-per-node）；
 *   4. 先调用 /api/v1/history/generate-study 生成并过 600 字六维硬熔断，未达标绝不写入 D1！
 *
 * 用法：
 *   node scripts/import_history_drive_batch.mjs --batch=1 --include-gaokao --dry-run
 *   node scripts/import_history_drive_batch.mjs --batch=1 --include-gaokao --limit=80 --concurrency=4 --execute
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import {
  retrieveTopKManualNodes,
  computeTextHash,
  computeSemanticSignature,
  computeSimilarityScore
} from '../question-ingestor.mjs';
import {
  inspectHistoryRoteMemorization,
  inspectSeniorHistoryEnrichmentQuality,
  normalizeHistoryStudyPayload,
  computeHistoryStudyCharCount
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const STATE_DIR = path.join(ROOT_DIR, '.ingest_state');
const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const D1_CIRCUIT_BREAKER_BYTES = 4096 * 1024 * 1024;

const BATCH_CHAPTERS = {
  1: { name: '批次1：《纲要上》古代史（先秦至明清）', chapters: [1, 2, 3, 4] },
  2: { name: '批次2：《纲要上》近现代史（晚清至新时代）', chapters: [5, 6, 7, 8, 9, 10, 11] },
  3: { name: '批次3：《纲要下》世界史（古代至当代）', chapters: [12, 13, 14, 15, 16, 17, 18, 19, 20] },
  4: { name: '批次4：《选必1》国家制度与社会治理', chapters: [21, 22, 23, 24, 25, 26] },
  5: { name: '批次5：《选必2》经济与社会生活', chapters: [27, 28, 29, 30, 31, 32] },
  6: { name: '批次6：《选必3》文化交流与高三二轮融通', chapters: [33, 34, 35, 36, 37, 38] }
};

const TIER_PRIORITY = {
  gaokao_real: 1,
  jingyou_gaokao_topic: 2,
  unit_test_parsed: 3,
  sync_lesson: 4,
  after_class_lesson: 5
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

function parseArgs(argv) {
  const opts = {
    batch: 0,
    includeGaokao: false,
    gaokaoOnly: false,
    limit: 0,
    targetPerNode: 8,
    concurrency: 4,
    dryRun: true,
    execute: false
  };
  for (const a of argv) {
    if (a === '--execute') { opts.execute = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.dryRun = true; opts.execute = false; }
    else if (a === '--include-gaokao') opts.includeGaokao = true;
    else if (a === '--gaokao-only') opts.gaokaoOnly = true;
    else if (a.startsWith('--batch=')) opts.batch = Math.max(0, Math.min(6, Number(a.split('=')[1] || 0)));
    else if (a.startsWith('--limit=')) opts.limit = Math.max(0, Number(a.split('=')[1] || 0));
    else if (a.startsWith('--target-per-node=')) opts.targetPerNode = Math.max(1, Number(a.split('=')[1] || 8));
    else if (a.startsWith('--concurrency=')) opts.concurrency = Math.min(6, Math.max(1, Number(a.split('=')[1] || 4)));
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
  const tmpFile = path.join(os.tmpdir(), `mrxu_hist_imp_${Date.now()}_${Math.random().toString(36).slice(2, 6)}.sql`);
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

function getChapterNum(nodeId) {
  const m = String(nodeId || '').match(/^senior_hist_c(\d+)_i\d+$/);
  return m ? Number(m[1]) : 0;
}

function inferDifficulty(cand) {
  const src = `${cand.tier || ''} ${cand.sourceFileName || ''}`;
  if (cand.questionType === '解答' || /压轴|解密|高考真题|gaokao_real/.test(src)) {
    return cand.questionType === '解答' ? '压轴' : '中等';
  }
  if (/基础过关|课后/.test(src)) return '基础';
  return '中等';
}

function fetchExistingSeniorHistIndex() {
  const rows = [];
  const pageSize = 200;
  let offset = 0;
  while (true) {
    const batch = runD1Command(
      `SELECT q_id, manual_node_id, stem_text, text_hash, semantic_sig FROM question_bank WHERE stage='senior' AND subject_key='hist' AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening') LIMIT ${pageSize} OFFSET ${offset};`
    );
    if (!batch.length) break;
    rows.push(...batch);
    if (batch.length < pageSize) break;
    offset += pageSize;
  }
  const hashSet = new Set();
  const sigRows = [];
  const nodeCounts = new Map();
  for (const r of rows) {
    if (r.text_hash) hashSet.add(r.text_hash);
    if (r.stem_text) hashSet.add(computeTextHash(r.stem_text));
    sigRows.push({
      stem: r.stem_text || '',
      sig: r.semantic_sig || computeSemanticSignature(r.stem_text || '')
    });
    const nid = String(r.manual_node_id || '');
    if (nid) nodeCounts.set(nid, (nodeCounts.get(nid) || 0) + 1);
  }
  return { totalActive: rows.length, hashSet, sigRows, nodeCounts };
}

function loadCandidateList(opts) {
  const combined = [];
  if (opts.gaokaoOnly || opts.includeGaokao) {
    const gkPath = path.join(STATE_DIR, 'hist_gaokao_2021_2025_candidates.json');
    if (fs.existsSync(gkPath)) {
      const gk = JSON.parse(fs.readFileSync(gkPath, 'utf8'));
      combined.push(...(gk.questions || []));
    }
  }
  if (!opts.gaokaoOnly && opts.batch > 0) {
    const bPath = path.join(STATE_DIR, `hist_batch_${opts.batch}_candidates.json`);
    if (fs.existsSync(bPath)) {
      const bj = JSON.parse(fs.readFileSync(bPath, 'utf8'));
      combined.push(...(bj.questions || []));
    }
  }
  combined.sort((a, b) => (TIER_PRIORITY[a.tier] || 9) - (TIER_PRIORITY[b.tier] || 9));
  return combined;
}

async function generateStudyViaWorker(cand) {
  const resp = await fetch(`${WORKER_ORIGIN}/api/v1/history/generate-study`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({
      sourceFileName: cand.sourceFileName,
      questionType: cand.questionType,
      stem: cand.stem,
      options: cand.options,
      answer: cand.answer,
      existingAnalysis: cand.existingAnalysis
    })
  });
  const rawText = await resp.text();
  let json = null;
  try { json = JSON.parse(rawText); } catch (_) {}
  return { ok: resp.ok, status: resp.status, json, rawText };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (!opts.gaokaoOnly && !opts.batch) {
    console.error('请指定 --batch=1..6 或 --gaokao-only');
    process.exit(1);
  }
  if (!opts.dryRun && !ADMIN_ACCESS_CODE) {
    console.error('缺少 ADMIN_ACCESS_CODE（请在 .dev.vars 或 MRXU_ADMIN_CODE 中配置）');
    process.exit(1);
  }

  const label = opts.gaokaoOnly ? '2021-2025高考真题全科' : BATCH_CHAPTERS[opts.batch].name;
  console.log(`\n🏛️ 启动高中历史第二步扩充门禁流水线：${label}（模式：${opts.dryRun ? 'Dry-Run 预览' : 'Execute 质检并写库'}）...`);

  const rawCandidates = loadCandidateList(opts);
  const { totalActive, hashSet, sigRows, nodeCounts } = fetchExistingSeniorHistIndex();
  const targetChapterSet = opts.batch > 0 ? new Set(BATCH_CHAPTERS[opts.batch].chapters) : null;

  let roteRejected = 0;
  let dupRejected = 0;
  let outOfBatchSkipped = 0;
  let capSkipped = 0;
  const acceptedQueue = [];
  const projectedCounts = new Map(nodeCounts);
  const localSigCache = [];

  for (const c of rawCandidates) {
    if (/(?:答卷前[，,]?考生|准考证号|填写在答题卡上|贴在条形码区|回答选择题时[，,]?选出)/.test(c.stem)) {
      roteRejected += 1;
      continue;
    }
    if (/(?:^|\n)\s*(?:如图|下图|上图|左图|右图|观察(?:下|右|左)?图|读(?:下|上|右|左)?图|下(?:面|列)?(?:漫画|地图|示意图|图片))/.test(c.stem) && !c.stem.includes('[表格材料]')) {
      roteRejected += 1;
      continue;
    }
    const rote = inspectHistoryRoteMemorization({
      stage: 'senior',
      subject_key: 'hist',
      question_type: c.questionType,
      stem_text: c.stem,
      options: c.options,
      answer_text: c.answer
    });
    if (rote.isRote) {
      roteRejected += 1;
      continue;
    }

    const th = computeTextHash(c.stem);
    if (hashSet.has(th)) {
      dupRejected += 1;
      continue;
    }
    const sig = computeSemanticSignature(c.stem);
    const cLen = c.stem.length;
    const isNearDup = sigRows.some(r => Math.abs(r.stem.length - cLen) <= Math.max(20, cLen * 0.35) && computeSimilarityScore(c.stem, r.stem) >= 0.85)
      || localSigCache.some(r => Math.abs(r.stem.length - cLen) <= Math.max(20, cLen * 0.35) && computeSimilarityScore(c.stem, r.stem) >= 0.85);
    if (isNearDup) {
      dupRejected += 1;
      continue;
    }

    const topNodes = retrieveTopKManualNodes('senior', 'hist', {
      stem: c.stem,
      analysis: `${c.bookHint || ''} ${c.existingAnalysis || ''}`,
      questionType: c.questionType
    }, 5);

    if (targetChapterSet && c.tier === 'gaokao_real') {
      // 全科真题必须 Top-1 主命中本批次，且防止先秦/古代真题因关键词微弱重叠误入中国近现代史
      const top1Ch = getChapterNum(topNodes[0]?.nodeId);
      if (!targetChapterSet.has(top1Ch)) {
        outOfBatchSkipped += 1;
        continue;
      }
      if (opts.batch === 2 && /(?:春秋|战国|秦朝|西汉|东汉|魏晋|隋唐|宋朝|明朝)/.test(c.stem) && !/(?:18\d\d|19\d\d|20\d\d|鸦片|洋务|戊戌|辛亥|五四|中共|国民政府|抗日|解放战争|新中国|改革开放)/.test(c.stem)) {
        outOfBatchSkipped += 1;
        continue;
      }
    }

    const eligibleNodes = targetChapterSet
      ? topNodes.filter(n => targetChapterSet.has(getChapterNum(n.nodeId)))
      : topNodes;
    if (!eligibleNodes.length) {
      outOfBatchSkipped += 1;
      continue;
    }

    // 优先绑定到当前题量尚未达标 targetPerNode 且题量最少的匹配节点，填补空白节点
    const underTarget = eligibleNodes
      .filter(n => (projectedCounts.get(n.nodeId) || 0) < opts.targetPerNode)
      .sort((a, b) => (projectedCounts.get(a.nodeId) || 0) - (projectedCounts.get(b.nodeId) || 0));

    if (!underTarget.length) {
      capSkipped += 1;
      continue;
    }
    const chosenNode = underTarget[0];
    hashSet.add(th);
    localSigCache.push({ stem: c.stem, sig });
    projectedCounts.set(chosenNode.nodeId, (projectedCounts.get(chosenNode.nodeId) || 0) + 1);

    acceptedQueue.push({
      cand: c,
      nodeId: chosenNode.nodeId,
      nodeTitle: chosenNode.title,
      difficulty: inferDifficulty(c),
      textHash: th,
      semanticSig: sig
    });
  }

  const finalQueue = opts.limit > 0 ? acceptedQueue.slice(0, opts.limit) : acceptedQueue;
  const newlyCoveredNodes = new Set(finalQueue.map(x => x.nodeId));
  const blankFilled = [...newlyCoveredNodes].filter(nid => (nodeCounts.get(nid) || 0) === 0).length;
  const byTier = {};
  for (const x of finalQueue) byTier[x.cand.tier] = (byTier[x.cand.tier] || 0) + 1;

  console.log(`📊 候选扫描与防重/防烂题过滤统计（D1 现有 ${totalActive} 题）：`);
  console.log(`   - 候选原始池：${rawCandidates.length} 题`);
  console.log(`   - 🗑️ 拦截低阶死记硬背烂题：${roteRejected} 题`);
  console.log(`   - ♻️ 拦截精确/高相似重复题：${dupRejected} 题`);
  console.log(`   - 🧭 非本批次知识点跳过：${outOfBatchSkipped} 题 | 节点已满额跳过：${capSkipped} 题`);
  console.log(`   - ✅ 待生成六维并入库：${finalQueue.length} 题（覆盖 ${newlyCoveredNodes.size} 个节点，其中填补空白节点 ${blankFilled} 个）`);
  console.log(`   - 题源分布：${JSON.stringify(byTier)}`);

  if (opts.dryRun) {
    console.log('\n📋 待入库样本预览（前 5 题）：');
    for (const item of finalQueue.slice(0, 5)) {
      console.log(`   - [${item.nodeId}] (${item.cand.tier}/${item.cand.questionType}) ${item.cand.stem.replace(/\s+/g, ' ').slice(0, 55)}...`);
    }
    console.log('\n📝 Dry-Run 预览完成，未生成 AI 解析且未写库。');
    return;
  }

  if (!finalQueue.length) {
    console.log('\n✅ 没有需要新入库的题目。');
    return;
  }

  console.log(`\n⚙️ 开始生成 600+ 字六维深解并写入 D1（共 ${finalQueue.length} 题，并发=${opts.concurrency}）...`);
  let nextIdx = 0;
  let quotaStopped = false;
  let quotaMsg = '';
  const pendingWrites = [];
  let insertedCount = 0;
  let failedCount = 0;
  let flushLock = Promise.resolve();

  async function flushBatch(forceAll = false) {
    flushLock = flushLock.then(async () => {
      while (pendingWrites.length >= (forceAll ? 1 : 5)) {
        const chunk = pendingWrites.splice(0, 5);
        const sqlText = chunk.map(x => {
          const qId = `qb_hist_${Date.now().toString(36)}_${x.textHash.slice(0, 8)}`;
          return `INSERT OR IGNORE INTO question_bank (q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, hist_study_json, text_hash, semantic_sig, is_variant, source_file_name, review_status) VALUES (${sqlStr(qId)}, 'senior', 'hist', ${sqlStr(x.nodeId)}, ${sqlStr(x.difficulty)}, ${sqlStr(x.cand.questionType)}, ${sqlStr(x.cand.stem)}, ${sqlStr(JSON.stringify(x.cand.options || []))}, ${sqlStr(x.cand.answer)}, ${sqlStr(x.finalAnalysis)}, ${sqlStr(JSON.stringify(x.histStudy))}, ${sqlStr(x.textHash)}, ${sqlStr(x.semanticSig)}, 0, ${sqlStr(x.cand.sourceFileName)}, 'approved');`;
        }).join('\n');
        const dbSize = runD1FileSql(sqlText);
        insertedCount += chunk.length;
        console.log(`   💾 已质检并写库 ${insertedCount}/${finalQueue.length} 题（D1 占用 ${(dbSize / 1024 / 1024).toFixed(2)} MB）`);
        if (dbSize >= D1_CIRCUIT_BREAKER_BYTES) {
          quotaStopped = true;
          quotaMsg = `D1 空间达到安全熔断线 ${(dbSize / 1024 / 1024).toFixed(1)} MB`;
          break;
        }
      }
    });
    return flushLock;
  }

  async function worker() {
    while (!quotaStopped) {
      const idx = nextIdx++;
      if (idx >= finalQueue.length) break;
      const item = finalQueue[idx];
      try {
        const res = await generateStudyViaWorker(item.cand);
        if (res.ok && res.json?.histStudy) {
          const normStudy = normalizeHistoryStudyPayload(res.json.histStudy);
          const gate = inspectSeniorHistoryEnrichmentQuality({
            stage: 'senior',
            subject_key: 'hist',
            question_type: item.cand.questionType,
            stem_text: item.cand.stem,
            options: item.cand.options,
            answer_text: item.cand.answer,
            histStudy: normStudy
          }, { checkRoteStem: true });
          if (gate.pass) {
            const oldAna = String(item.cand.existingAnalysis || '').trim();
            const finalAnalysis = oldAna.length >= 60
              ? `${res.json.summaryAnalysis}\n【原卷参考解析】\n${oldAna}`
              : res.json.summaryAnalysis;
            pendingWrites.push({ ...item, histStudy: normStudy, finalAnalysis, totalChars: computeHistoryStudyCharCount(normStudy) });
            await flushBatch(false);
          } else {
            failedCount += 1;
          }
        } else if (res.status === 429 || res.json?.error === 'ai_quota_exceeded') {
          quotaStopped = true;
          quotaMsg = res.json?.message || 'AI 额度不足';
          break;
        } else {
          failedCount += 1;
        }
      } catch (_) {
        failedCount += 1;
      }
    }
  }

  await Promise.all(Array.from({ length: opts.concurrency }, () => worker()));
  await flushBatch(true);

  const reportName = opts.gaokaoOnly ? 'import_history_gaokao_report.json' : `import_history_batch_${opts.batch}_report.json`;
  fs.writeFileSync(path.join(STATE_DIR, reportName), JSON.stringify({
    executedAt: new Date().toISOString(),
    label,
    rawCandidates: rawCandidates.length,
    roteRejected,
    dupRejected,
    queued: finalQueue.length,
    insertedCount,
    failedCount,
    quotaStopped,
    quotaMsg
  }, null, 2));

  console.log(`\n🎉 ${label} 导入完毕：通过门禁并写入 ${insertedCount} 题，未过门禁跳过 ${failedCount} 题${quotaStopped ? `（提前停止：${quotaMsg}）` : ''}。`);
}

main().catch(err => {
  console.error('❌ 执行异常:', err);
  process.exit(1);
});
