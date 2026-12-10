#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 高中数学 9 维深度学习题库 · 通宵无人值守批量生产与断点续跑流水线
 *
 * 两阶段优先级策略：
 *   阶段 1A：存量高中数学题 9 维深度升级 + 目录节点精准纠偏
 *   阶段 1B：《高中数学考点过关目录》93 讲 / 768 个细分节点全覆盖补齐（点点有母题）
 *   阶段 2 ：6 大核心高频模块（函数导数 / 三角解三角形 / 数列 / 立体几何 / 圆锥曲线 / 概率统计）
 *            持续扩充至每节点 2~3 道不同设问角度的典型母题，直到额度用完或阶段目标全部完成。
 *
 * 用法：
 *   node scripts/overnight_senior_math_9dim.mjs --dry-run
 *   node scripts/overnight_senior_math_9dim.mjs --execute --concurrency=2 --batch-size=5
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { retrieveTopKManualNodes } from '../question-ingestor.mjs';
import {
  inspectSeniorMath9DimQuality,
  pickRelatedSeniorMathNodes,
  nodeBenefitsFromSvg
} from '../math-study-9dim.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ORIGIN = (process.env.MRXU_ORIGIN || 'https://mrxu.uk').replace(/\/+$/, '');
const PROGRESS_PATH = path.join(ROOT_DIR, 'progress_senior_math.json');
const ARCHIVE_PATH = path.join(ROOT_DIR, 'senior_math_9dim_archive.ndjson');
const REPORT_PATH = path.join(ROOT_DIR, 'OVERNIGHT_MATH_REPORT.md');
const LOG_PATH = path.join(ROOT_DIR, 'overnight_senior_math.log');

function logLine(msg, level = 'log') {
  if (level === 'warn') console.warn(msg);
  else if (level === 'error') console.error(msg);
  else console.log(msg);
  try {
    fs.appendFileSync(LOG_PATH, `${msg}\n`, 'utf8');
  } catch (_) {}
}

// 阶段 2 重点高频模块（93 讲章号范围）
const CORE_CHAPTER_RANGES = [
  { label: '函数与导数', chapters: rangeNums(6, 27) },
  { label: '三角函数与解三角形', chapters: rangeNums(28, 34) },
  { label: '数列', chapters: rangeNums(40, 45) },
  { label: '立体几何与空间向量', chapters: rangeNums(46, 56) },
  { label: '圆锥曲线', chapters: rangeNums(64, 82) },
  { label: '概率与统计', chapters: [...rangeNums(83, 84), ...rangeNums(88, 93)] }
];

const CORE_CHAPTER_ID_SET = new Set(
  CORE_CHAPTER_RANGES.flatMap(g => g.chapters.map(num => `senior_math_c${num}`))
);

const ANGLE_HINTS = [
  '侧重【新情境应用与逆向参数求解】，命题视角不同于常规直接计算，强调第2维审题条件翻译与第6维易错边界验证。',
  '侧重【多题一解 / 一题多解对比与分类讨论压轴设问】，考察参数范围讨论、数形结合几何直观（带高精度SVG）或综合证明。'
];

function rangeNums(start, end) {
  const arr = [];
  for (let i = start; i <= end; i++) arr.push(i);
  return arr;
}

function loadAdminCode() {
  if (process.env.MRXU_ADMIN_CODE) return String(process.env.MRXU_ADMIN_CODE).trim();
  const devVarsPath = path.join(ROOT_DIR, '.dev.vars');
  if (!fs.existsSync(devVarsPath)) return '';
  const txt = fs.readFileSync(devVarsPath, 'utf8');
  for (const line of txt.split(/\r?\n/)) {
    const m = line.match(/^\s*ADMIN_ACCESS_CODE\s*=\s*(.+?)\s*$/);
    if (m) return m[1].replace(/^["']|["']$/g, '').trim();
  }
  return '';
}

function parseArgs(argv) {
  const opts = {
    execute: false,
    dryRun: true,
    concurrency: 2,
    batchSize: 5,
    maxItems: 0
  };
  for (const a of argv) {
    if (a === '--execute') { opts.execute = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.execute = false; opts.dryRun = true; }
    else if (a.startsWith('--concurrency=')) opts.concurrency = Math.max(1, Math.min(4, Number(a.split('=')[1] || 2)));
    else if (a.startsWith('--batch-size=')) opts.batchSize = Math.max(1, Math.min(10, Number(a.split('=')[1] || 5)));
    else if (a.startsWith('--max-items=')) opts.maxItems = Math.max(0, Number(a.split('=')[1] || 0));
  }
  return opts;
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
}

function shanghaiNowStr() {
  try {
    return new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
  } catch (_) {
    return new Date().toISOString();
  }
}

function writeJsonAtomic(filePath, obj) {
  const tmp = `${filePath}.tmp.${process.pid}`;
  fs.writeFileSync(tmp, JSON.stringify(obj, null, 2), 'utf8');
  fs.renameSync(tmp, filePath);
}

function loadExistingProgress() {
  try {
    if (fs.existsSync(PROGRESS_PATH)) {
      const parsed = JSON.parse(fs.readFileSync(PROGRESS_PATH, 'utf8'));
      if (parsed && typeof parsed === 'object') return parsed;
    }
  } catch (_) {}
  return null;
}

async function apiRequest(adminCode, apiPath, options = {}) {
  const url = `${ORIGIN}${apiPath}`;
  const headers = {
    'X-Paper-Access-Code': adminCode,
    ...(options.body ? { 'Content-Type': 'application/json' } : {})
  };
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs || 110000;
  const timer = setTimeout(() => controller.abort(new Error(`client_timeout_${timeoutMs}ms`)), timeoutMs);
  try {
    const res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: controller.signal
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch (_) { data = { raw: text.slice(0, 400) }; }
    return { status: res.status, ok: res.ok, data };
  } finally {
    clearTimeout(timer);
  }
}

function buildReportMarkdown(state) {
  const totalNodes = state.totalCatalogNodes || 768;
  const covPct = totalNodes ? ((state.coveredNodeCount / totalNodes) * 100).toFixed(2) : '0.00';
  return [
    '# 高中数学 9 维深度学习题库 · 通宵运行汇总报告',
    '',
    `- **最新更新时间**：${shanghaiNowStr()}`,
    `- **运行状态**：${state.status}${state.stopReason ? `（${state.stopReason}）` : ''}`,
    `- **当前阶段**：${state.currentStage}`,
    `- **存量题升级数**：${state.upgradedExistingCount} 题（其中节点自动纠偏 ${state.realignedCount} 题）`,
    `- **空白/拓展新增题数**：${state.createdNewCount} 题`,
    `- **本轮累计落库成功**：${state.totalCommittedThisRun} 题（历史总计含样张共 ${state.totalEnrichedInD1} 题）`,
    `- **768 个考点节点覆盖率**：**${state.coveredNodeCount} / ${totalNodes}（${covPct}%）**`,
    `- **最后处理章节 / 节点**：${state.lastChapterTitle || '--'} · ${state.lastNodeTitle || '--'}（\`${state.lastNodeId || '--'}\`）`,
    `- **累计估算模型花费**：$${Number(state.totalEstimatedCostUsd || 0).toFixed(4)}（模型：${Object.entries(state.providerCounts || {}).map(([k, v]) => `${k}:${v}`).join('，') || '--'}）`,
    `- **失败跳过数**：${(state.failedItems || []).length} 题`,
    '',
    '> 进度文件：`progress_senior_math.json`｜备份归档：`senior_math_9dim_archive.ndjson`',
    ''
  ].join('\n');
}

function summarizeD1Coverage(items, allNodes) {
  const nodeMap = new Map();
  for (const n of allNodes) nodeMap.set(n.nodeId, []);
  let totalEnriched = 0;
  for (const it of items) {
    if (it.hasMathStudy) {
      totalEnriched += 1;
      if (it.manualNodeId && nodeMap.has(it.manualNodeId)) {
        nodeMap.get(it.manualNodeId).push(it);
      }
    }
  }
  let coveredNodeCount = 0;
  for (const arr of nodeMap.values()) {
    if (arr.length >= 1) coveredNodeCount += 1;
  }
  return { nodeMap, totalEnriched, coveredNodeCount };
}

async function generateWithRetries(adminCode, payload, label) {
  let attempt = 0;
  const maxClientRetries = 4;
  while (attempt < maxClientRetries) {
    attempt += 1;
    try {
      const res = await apiRequest(adminCode, '/api/v1/math/generate-9dim', {
        method: 'POST',
        body: payload,
        timeoutMs: 210000
      });
      if (res.ok && res.data?.generated && res.data?.mathStudy) {
        const check = inspectSeniorMath9DimQuality(res.data.mathStudy, { requireSvg: false });
        if (check.pass) {
          return { ok: true, res: res.data };
        }
        console.warn(`[WARN] ${label} 本地复检未通过(attempt ${attempt}): ${check.reasons.join('; ')}`);
        logLine(`[WARN] ${label} 本地复检未通过(attempt ${attempt}): ${check.reasons.join('; ')}`, 'warn');
        await sleep(3000);
        continue;
      }

      const errCode = String(res.data?.error || '');
      const errMsg = String(res.data?.message || '');
      // 鉴权失败直接停
      if (res.status === 401 || res.status === 403) {
        return { fatalAuth: true, errCode, errMsg };
      }
      // 双边均不可用 / 额度全部耗尽
      if (
        ['ai_both_unavailable', 'ai_unavailable', 'cf_budget_exhausted'].includes(errCode) ||
        (errCode === 'openai_quota_exhausted' && res.status === 503) ||
        /双边|不可用|额度已用尽/.test(errMsg)
      ) {
        return { quotaExhausted: true, errCode, errMsg, status: res.status };
      }

      // 瞬时 429 / 5xx / incomplete / timeout：指数退避重试
      const backoffMs = errCode === 'openai_rate_limited' ? 12000 * attempt : 4000 * attempt;
      logLine(`[RETRY ${attempt}/${maxClientRetries}] ${label} status=${res.status} code=${errCode} msg=${errMsg.slice(0, 100)} -> 等待 ${Math.round(backoffMs / 1000)}s`, 'warn');
      await sleep(backoffMs);
    } catch (err) {
      const backoffMs = 5000 * attempt;
      logLine(`[NET RETRY ${attempt}/${maxClientRetries}] ${label} err=${err.message} -> 等待 ${Math.round(backoffMs / 1000)}s`, 'warn');
      await sleep(backoffMs);
    }
  }
  return { failed: true };
}

async function fetchInventoryWithRetry(adminCode, tries = 4) {
  let lastErr = null;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await apiRequest(adminCode, '/api/v1/math/inventory', { timeoutMs: 50000 });
      if (res.ok && Array.isArray(res.data?.items)) return res;
      lastErr = new Error(`HTTP ${res.status}: ${JSON.stringify(res.data).slice(0, 160)}`);
    } catch (err) {
      lastErr = err;
    }
    if (i < tries) await sleep(4000 * i);
  }
  throw lastErr || new Error('fetch_inventory_failed');
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const adminCode = loadAdminCode();
  if (!adminCode) {
    console.error('❌ 未找到 ADMIN_ACCESS_CODE（请在 .dev.vars 或 MRXU_ADMIN_CODE 环境变量配置）');
    process.exit(1);
  }

  const allNodes = FULL_MANUAL_CATALOG?.senior?.math?.flatNodes || [];
  if (allNodes.length !== 768) {
    console.warn(`⚠️ 目录节点数 ${allNodes.length}（预期 768）`);
  }

  logLine(`[${shanghaiNowStr()}] 🚀 拉取远端 D1 高中数学全库清点 (${ORIGIN}/api/v1/math/inventory)...`);
  let invRes;
  try {
    invRes = await fetchInventoryWithRetry(adminCode, 4);
  } catch (err) {
    logLine(`❌ 拉取库存失败: ${err.message}`, 'error');
    process.exit(1);
  }

  let inventoryItems = invRes.data.items || [];
  const cov0 = summarizeD1Coverage(inventoryItems, allNodes);
  logLine(`[${shanghaiNowStr()}] [库存就绪] 存量高中数学共 ${inventoryItems.length} 题，已含9维解析 ${cov0.totalEnriched} 题，待升级 ${inventoryItems.length - cov0.totalEnriched} 题，768节点已覆盖 ${cov0.coveredNodeCount}/${allNodes.length}`);
  if (invRes.data.aiStatus) {
    const st = invRes.data.aiStatus;
    const remUsd = st.openAi?.estimatedEffectiveRemainingUsd ?? '--';
    const cfPlan = st.cloudflare?.planType || 'free';
    logLine(`[AI 策略] mode=${st.routingMode} active=${st.activeProvider} openai=${st.openAi?.status} remaining=$${remUsd} cf=${cfPlan}`);
  }

  if (opts.dryRun) {
    const pendingExisting = inventoryItems.filter(x => !x.hasMathStudy).length;
    const zeroNodes = allNodes.filter(n => (cov0.nodeMap.get(n.nodeId) || []).length === 0).length;
    const coreNodes = allNodes.filter(n => CORE_CHAPTER_ID_SET.has(n.chapterId)).length;
    console.log(JSON.stringify({
      mode: 'dry-run',
      existingTotal: inventoryItems.length,
      stage1A_pendingUpgrade: pendingExisting,
      stage1B_zeroNodesEstimate: zeroNodes,
      stage2_coreChaptersNodes: coreNodes,
      batchSize: opts.batchSize,
      concurrency: opts.concurrency
    }, null, 2));
    return;
  }

  const prev = loadExistingProgress();
  const state = {
    startedAt: prev?.startedAt || shanghaiNowStr(),
    updatedAt: shanghaiNowStr(),
    status: 'running',
    stopReason: '',
    currentStage: '阶段 1A：存量题9维升级与节点纠偏',
    totalCatalogNodes: allNodes.length,
    upgradedExistingCount: Number(prev?.upgradedExistingCount || 0),
    realignedCount: Number(prev?.realignedCount || 0),
    createdNewCount: Number(prev?.createdNewCount || 0),
    totalCommittedThisRun: 0,
    totalEnrichedInD1: cov0.totalEnriched,
    coveredNodeCount: cov0.coveredNodeCount,
    totalEstimatedCostUsd: Number(prev?.totalEstimatedCostUsd || 0),
    providerCounts: prev?.providerCounts && typeof prev.providerCounts === 'object' ? { ...prev.providerCounts } : {},
    lastChapterTitle: prev?.lastChapterTitle || '',
    lastNodeTitle: prev?.lastNodeTitle || '',
    lastNodeId: prev?.lastNodeId || '',
    failedItems: Array.isArray(prev?.failedItems) ? prev.failedItems.slice(-200) : []
  };

  const coveredSet = new Set();
  for (const [nid, arr] of cov0.nodeMap.entries()) {
    if (arr.length >= 1) coveredSet.add(nid);
  }

  let commitBuffer = [];
  let commitChain = Promise.resolve();
  let stopRequested = false;
  let consecutiveQuotaExhausted = 0;
  let cooldownWaitCycles = 0;
  let cooldownLockPromise = null;
  let processedThisRun = 0;

  async function inspectQuotaOrWaitCooldown(out) {
    // 若另一并发协程已在等待冷却，直接复用同一个等待 Promise
    if (cooldownLockPromise) {
      const recovered = await cooldownLockPromise;
      return recovered;
    }
    const statusRes = await apiRequest(adminCode, '/api/v1/admin/ai/status', { timeoutMs: 30000 }).catch(() => ({ ok: false }));
    const st = statusRes.ok ? (statusRes.data?.aiStatus || statusRes.data || {}) : null;
    const oaStatus = String(st?.openAi?.status || '').toLowerCase();
    const remUsd = Number(st?.openAi?.estimatedEffectiveRemainingUsd ?? 0);
    const isTransientOpenAiState = (
      oaStatus === 'circuit_open' ||
      oaStatus === 'cooldown' ||
      (oaStatus === 'active' && remUsd > 1.5)
    );
    if (isTransientOpenAiState && cooldownWaitCycles < 12) {
      cooldownWaitCycles += 1;
      const untilMs = st?.openAi?.cooldownUntilUtc ? Date.parse(st.openAi.cooldownUntilUtc) : 0;
      const waitMs = untilMs > Date.now()
        ? Math.min(180000, Math.max(15000, untilMs - Date.now() + 8000))
        : 68000;
      logLine(
        `[${shanghaiNowStr()}] ⏸️ 检测到主用 OpenAI 处于短暂熔断冷却 (${oaStatus}/${st?.openAi?.pausedReason || out.errCode})，可用余额仍剩 $${remUsd.toFixed(2)}，等待 ${Math.ceil(waitMs / 1000)}s 后自动恢复（第 ${cooldownWaitCycles} 次）...`,
        'warn'
      );
      await flushCommitBuffer(true);
      cooldownLockPromise = sleep(waitMs).then(() => {
        consecutiveQuotaExhausted = 0;
        cooldownLockPromise = null;
        return true;
      });
      return cooldownLockPromise;
    }
    return false;
  }

  const saveProgressAndReport = () => {
    state.updatedAt = shanghaiNowStr();
    writeJsonAtomic(PROGRESS_PATH, state);
    fs.writeFileSync(REPORT_PATH, buildReportMarkdown(state), 'utf8');
  };

  const flushCommitBuffer = (force = false) => {
    commitChain = commitChain.then(async () => {
      while (commitBuffer.length >= (force ? 1 : opts.batchSize)) {
        const takeCount = force ? Math.min(15, commitBuffer.length) : Math.min(15, opts.batchSize);
        const toCommit = commitBuffer.splice(0, takeCount);
        const payloadEntries = toCommit.map(x => x.commitItem);
        let committedOk = false;

        for (let tTry = 1; tTry <= 3; tTry++) {
          try {
            const cRes = await apiRequest(adminCode, '/api/v1/math/commit-batch', {
              method: 'POST',
              body: { entries: payloadEntries },
              timeoutMs: 45000
            });
            if (cRes.ok && cRes.data?.committed > 0) {
              const lines = toCommit.map(x => JSON.stringify({
                ts: shanghaiNowStr(),
                stage: x.stageTag,
                op: x.commitItem.op,
                qId: x.commitItem.qId || '',
                manualNodeId: x.commitItem.manualNodeId,
                provider: x.provider,
                model: x.model,
                costUsd: x.costUsd
              })).join('\n') + '\n';
              fs.appendFileSync(ARCHIVE_PATH, lines, 'utf8');

              for (const x of toCommit) {
                if (x.commitItem.op === 'update_existing') {
                  state.upgradedExistingCount += 1;
                  if (x.realigned) state.realignedCount += 1;
                } else {
                  state.createdNewCount += 1;
                }
                if (x.commitItem.manualNodeId) {
                  coveredSet.add(x.commitItem.manualNodeId);
                  state.coveredNodeCount = coveredSet.size;
                }
                state.totalCommittedThisRun += 1;
                state.totalEnrichedInD1 += 1;
                const pk = `${x.provider}:${x.model}`;
                state.providerCounts[pk] = (state.providerCounts[pk] || 0) + 1;
                state.totalEstimatedCostUsd = Number((state.totalEstimatedCostUsd + Number(x.costUsd || 0)).toFixed(6));
                state.lastChapterTitle = x.chapterTitle || state.lastChapterTitle;
                state.lastNodeTitle = x.nodeTitle || state.lastNodeTitle;
                state.lastNodeId = x.commitItem.manualNodeId || state.lastNodeId;
              }
              saveProgressAndReport();
              logLine(
                `[${shanghaiNowStr()}] ✅ 批量落库 +${cRes.data.committed} 题 | 升级=${state.upgradedExistingCount}(纠偏=${state.realignedCount}) 新增=${state.createdNewCount} | 节点覆盖=${state.coveredNodeCount}/${state.totalCatalogNodes} | 累计花费=$${state.totalEstimatedCostUsd.toFixed(4)} | 最后节点=${state.lastNodeId}`
              );
              committedOk = true;
              break;
            }
            logLine(`[WARN] commit-batch 失败(try ${tTry}/3) status=${cRes.status}: ${JSON.stringify(cRes.data).slice(0, 200)}`, 'warn');
          } catch (err) {
            logLine(`[WARN] commit-batch 网络异常(try ${tTry}/3): ${err.message}`, 'warn');
          }
          await sleep(3000 * tTry);
        }

        if (!committedOk) {
          const fallbackLines = toCommit.map(x => JSON.stringify({ uncommitted: true, ...x.commitItem })).join('\n') + '\n';
          fs.appendFileSync(ARCHIVE_PATH, fallbackLines, 'utf8');
        }
      }
    }).catch(err => {
      logLine(`[ERROR] flushCommitBuffer 异常: ${err?.message || err}`, 'error');
    });
    return commitChain;
  };

  const handleGracefulStop = async (signalName) => {
    if (stopRequested) return;
    stopRequested = true;
    state.status = 'stopped';
    state.stopReason = `收到终止信号 ${signalName}，已保存断点`;
    await flushCommitBuffer(true);
    saveProgressAndReport();
    console.log('\n' + buildReportMarkdown(state));
    process.exit(0);
  };
  process.on('SIGINT', () => handleGracefulStop('SIGINT'));
  process.on('SIGTERM', () => handleGracefulStop('SIGTERM'));

  const runWorkerPool = async (tasks, workerFn) => {
    let cursor = 0;
    const workers = Array.from({ length: opts.concurrency }, async () => {
      while (!stopRequested) {
        if (opts.maxItems > 0 && processedThisRun >= opts.maxItems) {
          stopRequested = true;
          state.stopReason = `已达到单次测试上限 --max-items=${opts.maxItems}`;
          break;
        }
        const idx = cursor++;
        if (idx >= tasks.length) break;
        const task = tasks[idx];
        processedThisRun += 1;
        await workerFn(task);
        if (commitBuffer.length >= opts.batchSize) {
          await flushCommitBuffer(false);
        }
      }
    });
    await Promise.all(workers);
    await flushCommitBuffer(true);
  };

  async function executeGenerateTask(stageTag, label, nodeIdForFail, payload, extraMeta = {}) {
    let out = await generateWithRetries(adminCode, payload, label);
    if (out.quotaExhausted) {
      const recovered = await inspectQuotaOrWaitCooldown(out);
      if (recovered && !stopRequested) {
        out = await generateWithRetries(adminCode, payload, `${label}:after-cooldown`);
      }
    }
    if (out.fatalAuth) {
      stopRequested = true;
      state.status = 'error_stopped';
      state.stopReason = `管理员鉴权失败 (${out.errCode})`;
      return null;
    }
    if (out.quotaExhausted) {
      consecutiveQuotaExhausted += 1;
      if (consecutiveQuotaExhausted >= 3) {
        stopRequested = true;
        state.status = 'quota_exhausted_stopped';
        state.stopReason = `AI 双边可用额度耗尽或上游长期不可用 (${out.errCode}: ${out.errMsg})`;
      }
      return null;
    }
    if (out.failed) {
      state.failedItems.push({ stage: stageTag, ...extraMeta, nodeId: nodeIdForFail, ts: shanghaiNowStr() });
      return null;
    }
    consecutiveQuotaExhausted = 0;
    cooldownWaitCycles = 0;
    return out.res;
  }

  // ==================== 阶段 1A：存量题升级 + 目录纠偏 ====================
  const stage1ATasks = inventoryItems.filter(it => !it.hasMathStudy);
  if (stage1ATasks.length && !stopRequested) {
    state.currentStage = `阶段 1A：存量题9维升级与纠偏（待处理 ${stage1ATasks.length} 题）`;
    saveProgressAndReport();
    logLine(`[${shanghaiNowStr()}] 📦 进入 ${state.currentStage}`);

    await runWorkerPool(stage1ATasks, async item => {
      const cands = retrieveTopKManualNodes('senior', 'math', {
        stem: item.stem,
        options: item.options,
        analysis: item.analysis,
        questionType: item.questionType
      }, 12);
      const currentHit = item.manualNodeId ? allNodes.find(n => n.nodeId === item.manualNodeId) : null;
      if (currentHit && !cands.some(c => c.nodeId === currentHit.nodeId)) {
        cands.unshift({ nodeId: currentHit.nodeId, chapterTitle: currentHit.chapterTitle, title: currentHit.title });
      }
      const relCands = pickRelatedSeniorMathNodes(cands[0]?.nodeId || item.manualNodeId || 'senior_math_c1_i1', 6);
      const g = await executeGenerateTask(
        '1A',
        `1A:${item.qId}`,
        item.manualNodeId,
        {
          mode: 'enrich_existing',
          targetNodeId: item.manualNodeId || cands[0]?.nodeId || '',
          question: item,
          candidateNodes: cands,
          relatedNodeCandidates: relCands
        },
        { qId: item.qId }
      );
      if (!g) return;
      const verifiedNodeId = g.verifiedNodeId || item.manualNodeId;
      const realigned = Boolean(item.manualNodeId && verifiedNodeId && item.manualNodeId !== verifiedNodeId);
      commitBuffer.push({
        stageTag: '1A',
        provider: g.provider,
        model: g.model,
        costUsd: g.estimatedCostUsd || 0,
        realigned,
        chapterTitle: g.finalChapterTitle || g.mathStudy?.primaryNode?.chapterTitle || '',
        nodeTitle: g.finalNodeTitle || g.mathStudy?.primaryNode?.nodeTitle || '',
        commitItem: {
          op: 'update_existing',
          qId: item.qId,
          manualNodeId: verifiedNodeId,
          difficulty: g.difficulty || item.difficulty,
          mathStudy: g.mathStudy
        }
      });
    });
  }

  // ==================== 阶段 1B：768 个考点过关节点全覆盖补齐 ====================
  if (!stopRequested) {
    const freshInv = await fetchInventoryWithRetry(adminCode, 4).catch(() => ({ ok: false }));
    if (freshInv.ok) {
      inventoryItems = freshInv.data.items || inventoryItems;
    }
    const cov1 = summarizeD1Coverage(inventoryItems, allNodes);
    state.totalEnrichedInD1 = cov1.totalEnriched;
    state.coveredNodeCount = cov1.coveredNodeCount;
    const missingNodes = allNodes.filter(n => (cov1.nodeMap.get(n.nodeId) || []).length === 0);

    if (missingNodes.length) {
      state.currentStage = `阶段 1B：768 节点空白补齐（待补 ${missingNodes.length} 个节点）`;
      saveProgressAndReport();
      logLine(`[${shanghaiNowStr()}] 🧩 进入 ${state.currentStage}`);

      await runWorkerPool(missingNodes, async node => {
        const relCands = pickRelatedSeniorMathNodes(node.nodeId, 6);
        const g = await executeGenerateTask('1B', `1B:${node.nodeId}`, node.nodeId, {
          mode: 'create_for_node',
          targetNodeId: node.nodeId,
          requireSvg: nodeBenefitsFromSvg(node),
          relatedNodeCandidates: relCands,
          existingStems: []
        });
        if (!g) return;
        commitBuffer.push({
          stageTag: '1B',
          provider: g.provider,
          model: g.model,
          costUsd: g.estimatedCostUsd || 0,
          realigned: false,
          chapterTitle: node.chapterTitle,
          nodeTitle: node.title,
          commitItem: {
            op: 'insert_new',
            manualNodeId: node.nodeId,
            stem: g.question.stem,
            options: g.question.options,
            answer: g.question.answer,
            analysis: g.question.analysis,
            difficulty: g.question.difficulty,
            questionType: g.question.questionType,
            sourceFileName: g.question.sourceFileName,
            mathStudy: g.mathStudy
          }
        });
      });
    }
  }

  // ==================== 阶段 2：6 大高频核心模块扩充至每节点 2~3 题 ====================
  for (const targetCount of [2, 3]) {
    if (stopRequested) break;
    const freshInv = await fetchInventoryWithRetry(adminCode, 4).catch(() => ({ ok: false }));
    if (freshInv.ok) {
      inventoryItems = freshInv.data.items || inventoryItems;
    }
    const cov2 = summarizeD1Coverage(inventoryItems, allNodes);
    state.totalEnrichedInD1 = cov2.totalEnriched;
    state.coveredNodeCount = cov2.coveredNodeCount;

    const coreExpandNodes = allNodes.filter(
      n => CORE_CHAPTER_ID_SET.has(n.chapterId) && (cov2.nodeMap.get(n.nodeId) || []).length < targetCount
    );
    if (!coreExpandNodes.length) continue;

    state.currentStage = `阶段 2（第 ${targetCount - 1} 轮扩充）：高频核心模块每节点补足 ${targetCount} 题（待补 ${coreExpandNodes.length} 题）`;
    saveProgressAndReport();
    logLine(`[${shanghaiNowStr()}] 🚀 进入 ${state.currentStage}`);

    await runWorkerPool(coreExpandNodes, async node => {
      const existing = (cov2.nodeMap.get(node.nodeId) || []).map(x => x.stem);
      const relCands = pickRelatedSeniorMathNodes(node.nodeId, 6);
      const angleHint = ANGLE_HINTS[(targetCount - 2) % ANGLE_HINTS.length];
      const g = await executeGenerateTask(`2-${targetCount}`, `2-${targetCount}:${node.nodeId}`, node.nodeId, {
        mode: 'create_for_node',
        targetNodeId: node.nodeId,
        requireSvg: nodeBenefitsFromSvg(node),
        relatedNodeCandidates: relCands,
        existingStems: existing,
        angleHint
      });
      if (!g) return;
      commitBuffer.push({
        stageTag: `2-${targetCount}`,
        provider: g.provider,
        model: g.model,
        costUsd: g.estimatedCostUsd || 0,
        realigned: false,
        chapterTitle: node.chapterTitle,
        nodeTitle: node.title,
        commitItem: {
          op: 'insert_new',
          manualNodeId: node.nodeId,
          stem: g.question.stem,
          options: g.question.options,
          answer: g.question.answer,
          analysis: g.question.analysis,
          difficulty: g.question.difficulty,
          questionType: g.question.questionType,
          sourceFileName: g.question.sourceFileName,
          mathStudy: g.mathStudy
        }
      });
    });
  }

  // 最终库存刷新与汇总报告
  await flushCommitBuffer(true);
  const finalInv = await apiRequest(adminCode, '/api/v1/math/inventory', { timeoutMs: 45000 }).catch(() => ({ ok: false }));
  if (finalInv.ok && finalInv.data?.items) {
    const covF = summarizeD1Coverage(finalInv.data.items, allNodes);
    state.totalEnrichedInD1 = covF.totalEnriched;
    state.coveredNodeCount = covF.coveredNodeCount;
  }
  if (state.status === 'running') {
    state.status = 'completed';
    state.stopReason = state.stopReason || '第一阶段 768 节点全覆盖与第二阶段重点高频模块扩充已全部完成！';
  }
  saveProgressAndReport();

  const summaryText = buildReportMarkdown(state);
  logLine('\n' + summaryText);
}

main().catch(err => {
  console.error('❌ 流水线未捕获异常:', err);
  process.exit(1);
});
