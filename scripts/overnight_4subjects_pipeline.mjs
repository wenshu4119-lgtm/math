#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 四科（高中政治 / 地理 / 历史 / 数学）通宵无人值守全自动题库补齐与均衡扩充流水线
 *
 * 第一步：全自动诊断四科覆盖率与薄弱节点占比，按覆盖率从低到高自动排定执行队列；
 * 第二步（阶段 1）：将全部未满覆盖科目推进至 100% 考点目录全覆盖；
 * 第三步（阶段 2）：四科全部 100% 后无缝衔接进入【跨科木桶均衡扩充】，轮询补强单题最少的节点（先全员 >=2 题，再冲 >=3 题）；
 * 安全护栏：小批快跑（每批 5 题即时落库 D1）、断点续传、严守 reserve_buffer_usd 底线、生成晨报 OVERNIGHT_4SUBJECTS_REPORT.md。
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { FULL_MANUAL_CATALOG } from '../manual-catalog.mjs';
import { pickRelatedSeniorMathNodes, nodeBenefitsFromSvg } from '../math-study-9dim.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const ORIGIN = (process.env.MRXU_ORIGIN || 'https://mrxu.uk').replace(/\/+$/, '');
const PROGRESS_PATH = path.join(ROOT_DIR, 'progress_overnight_4subjects.json');
const ARCHIVE_PATH = path.join(ROOT_DIR, 'overnight_4subjects_archive.ndjson');
const REPORT_PATH = path.join(ROOT_DIR, 'OVERNIGHT_4SUBJECTS_REPORT.md');
const LOG_PATH = path.join(ROOT_DIR, 'overnight_4subjects.log');

const SUBJECT_NAMES = {
  politics: '高中政治',
  geo: '高中地理',
  hist: '高中历史',
  math: '高中数学'
};

const ANGLE_HINTS = {
  politics: [
    '切换全新 2025–2026 年国家治理/新质生产力/基层法治或文化强国新情境，考查辨析与因果传导推理，严禁与已收录题干撞车。',
    '从逆向因果验证或主观题深度探究切入，重点凸显跨模块综合思维与易混概念精准排雷。'
  ],
  geo: [
    '更换不同典型气候/地貌/区域产业情境（附完整纯文本经纬度或气象水文数值对比表），重点突出尺度关联与人地协调观。',
    '切换为反常现象归因或工程区位权衡视角，强化自然/人文要素相互作用的递进因果链剖析。'
  ],
  hist: [
    '选用一手文献引文、考古发现或中外横向比较新情境，着重考查时空定位与制度演进因果逻辑。',
    '更换设问视角至“社会转型矛盾剖析”或“历史评价辩证辨析”，杜绝与已有史料角度重复。'
  ],
  math: [
    '侧重【新情境应用与逆向参数求解】，命题视角不同于常规直接计算，强调第2维审题条件翻译与第6维易错边界验证。',
    '侧重【一题多解对比与分类讨论压轴设问】，考察参数范围讨论、数形结合几何直观（带高精度SVG）或综合证明。'
  ]
};

function logLine(msg, level = 'log') {
  if (level === 'warn') console.warn(msg);
  else if (level === 'error') console.error(msg);
  else console.log(msg);
  try {
    fs.appendFileSync(LOG_PATH, `${msg}\n`, 'utf8');
  } catch (_) {}
}

function shanghaiNowStr() {
  try {
    return new Date().toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false });
  } catch (_) {
    return new Date().toISOString();
  }
}

function sleep(ms) {
  return new Promise(r => setTimeout(r, ms));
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
    maxItems: 0,
    minBudgetUsd: 0.40
  };
  for (const a of argv) {
    if (a === '--execute') { opts.execute = true; opts.dryRun = false; }
    else if (a === '--dry-run') { opts.execute = false; opts.dryRun = true; }
    else if (a.startsWith('--concurrency=')) opts.concurrency = Math.max(1, Math.min(4, Number(a.split('=')[1] || 2)));
    else if (a.startsWith('--batch-size=')) opts.batchSize = Math.max(1, Math.min(10, Number(a.split('=')[1] || 5)));
    else if (a.startsWith('--max-items=')) opts.maxItems = Math.max(0, Number(a.split('=')[1] || 0));
    else if (a.startsWith('--min-budget-usd=')) opts.minBudgetUsd = Math.max(0.1, Number(a.split('=')[1] || 0.40));
  }
  return opts;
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
  const timeoutMs = options.timeoutMs || 120000;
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

async function fetch4SubjectsInventory(adminCode, tries = 4) {
  let lastErr = null;
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await apiRequest(adminCode, '/api/v1/admin/bank/4subjects-inventory', { timeoutMs: 60000 });
      if (res.ok && Array.isArray(res.data?.priorityQueue)) return res.data;
      lastErr = new Error(`status=${res.status} ${JSON.stringify(res.data).slice(0, 200)}`);
    } catch (err) {
      lastErr = err;
    }
    logLine(`[WARN] 拉取四科库存诊断失败 (${i}/${tries}): ${lastErr.message}`, 'warn');
    await sleep(3000 * i);
  }
  throw lastErr || new Error('4subjects_inventory_failed');
}

function buildReportMarkdown(state) {
  const baseline = state.originalBaselinePriorityQueue || state.baselinePriorityQueue || [];
  const latest = state.latestPriorityQueue || baseline;
  const bySubjLatest = new Map(latest.map(x => [x.subjectKey, x]));
  const bySubjBase = new Map(baseline.map(x => [x.subjectKey, x]));

  const rows = ['politics', 'geo', 'hist', 'math'].map(sk => {
    const b = bySubjBase.get(sk) || {};
    const c = bySubjLatest.get(sk) || b;
    const cumAdded = Number(state.cumulativeCommittedAllRuns?.[sk] || state.committedThisRun?.[sk] || 0);
    const netDelta = Number(c.totalDeepOnCatalog || 0) - Number(b.totalDeepOnCatalog || 0);
    return `| ${SUBJECT_NAMES[sk]} (\`${sk}\`) | ${c.totalCatalog || 0} | ${b.coveredDeep || 0} (${b.coveragePct || 0}%) → **${c.coveredDeep || 0} (${c.coveragePct || 0}%)** | ${c.blankNodes ?? '--'} | ${b.avgPerCovered || 0} → **${c.avgPerCovered || 0}** | ${b.oneQNodes || 0} (${b.weakRatioPct || 0}%) → **${c.oneQNodes || 0} (${c.weakRatioPct || 0}%)** | +${cumAdded}（D1净增 ${netDelta >= 0 ? '+' + netDelta : netDelta}） |`;
  });

  const cumTotal = Object.values(state.cumulativeCommittedAllRuns || {}).reduce((s, n) => s + Number(n || 0), 0);
  const cumCost = Number(state.priorSessionsCostUsd || 0) + Number(state.totalEstimatedCostUsd || 0);

  return [
    '# 四科（政治 / 地理 / 历史 / 数学）通宵无人值守题库运行战果汇总',
    '',
    `- **最新更新时间**：${shanghaiNowStr()}`,
    `- **运行状态**：${state.status}${state.stopReason ? `（${state.stopReason}）` : ''}`,
    `- **当前阶段**：${state.currentStage}`,
    `- **通宵累计成功落库**：**${cumTotal} 题**（本段 ${state.totalCommittedThisRun} 题｜分批入库 ${state.batchCommitCount || 0} 次｜跳过重题 ${state.skippedDuplicateCount || 0} 题｜失败跳过 ${(state.failedItems || []).length} 题）`,
    `- **通宵累计估算 AI 花费**：$${cumCost.toFixed(4)}（本段 $${Number(state.totalEstimatedCostUsd || 0).toFixed(4)}；模型：${Object.entries(state.providerCounts || {}).map(([k, v]) => `${k}:${v}`).join('，') || '--'}）`,
    `- **最后一次核查可用预算**：\`estimatedEffectiveRemainingUsd\` = **$${Number(state.latestRemainingBudgetUsd ?? 0).toFixed(4)}**（已保留 \`reserve_buffer_usd\` = $${Number(state.reserveBufferUsd ?? 5).toFixed(2)} 安全缓冲底线）`,
    `- **最后处理节点**：\`${state.lastNodeId || '--'}\`（${state.lastSubjectLabel || '--'} · ${state.lastNodeTitle || '--'}）`,
    '',
    '## 四科实时完善度与节点题量分布对比（通宵开跑前基线 → 最新 D1）',
    '',
    '| 学科 | 目录总节点 | 覆盖节点数与覆盖率变化 | 剩余空白节点 | 单节点均题量变化 | 仅1题薄弱节点变化 | 通宵累计新增 |',
    '|---|---:|---|---:|---|---|---:|',
    ...rows,
    '',
    '> 断点进度：`progress_overnight_4subjects.json`｜原始归档：`overnight_4subjects_archive.ndjson`｜日志：`overnight_4subjects.log`',
    ''
  ].join('\n');
}

function classifyFailureKind(res) {
  const errCode = String(res?.data?.error || '');
  const errMsg = String(res?.data?.message || '');
  if (res.status === 401 || res.status === 403) {
    return { fatalAuth: true, errCode, errMsg };
  }
  if (
    ['ai_both_unavailable', 'ai_unavailable', 'cf_budget_exhausted', 'openai_budget_exhausted', 'openai_quota_exhausted'].includes(errCode) ||
    /双边|不可用|额度已用尽|预算已达|budget/i.test(errMsg)
  ) {
    return { quotaExhausted: true, errCode, errMsg, status: res.status };
  }
  return { retryable: true, errCode, errMsg };
}

async function generateOneWithRetry(adminCode, subjectKey, payload, label, minBudgetUsd = 0.40) {
  const maxAttempts = 5;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const endpoint = subjectKey === 'math'
        ? '/api/v1/math/generate-9dim'
        : '/api/v1/admin/bank/generate-subject-question';
      const res = await apiRequest(adminCode, endpoint, {
        method: 'POST',
        body: payload,
        timeoutMs: 180000
      });

      if (subjectKey === 'math' && res.ok && res.data?.generated && res.data?.mathStudy) {
        return { ok: true, res: res.data };
      }
      if (subjectKey !== 'math' && res.ok && res.data?.generated && res.data?.question) {
        return { ok: true, res: res.data };
      }

      const cls = classifyFailureKind(res);
      if (cls.fatalAuth) return { fatalAuth: true, errCode: cls.errCode, errMsg: cls.errMsg };
      if (cls.quotaExhausted) {
        // 先向后端复核实际 OpenAI 状态与余额，避免因单次超时叠加 Cloudflare 免费每日 neurons 用尽而误停
        const stRes = await apiRequest(adminCode, '/api/v1/admin/ai/status', { timeoutMs: 25000 }).catch(() => null);
        const oa = stRes?.data?.openAi;
        const rem = Number(oa?.estimatedEffectiveRemainingUsd ?? 0);
        if (oa && (oa.status === 'active' || oa.status === 'cooldown') && rem > minBudgetUsd) {
          const coolMs = oa.status === 'cooldown' ? 45000 : Math.min(45000, 12000 * attempt);
          logLine(`[TEMP FALLBACK WAIT ${attempt}/${maxAttempts}] ${label} code=${cls.errCode}，但 OpenAI 状态=${oa.status} 且可用余额=$${rem.toFixed(4)} > $${minBudgetUsd} -> 等待 ${Math.round(coolMs / 1000)}s 重试`, 'warn');
          await sleep(coolMs);
          continue;
        }
        return { quotaExhausted: true, errCode: cls.errCode, errMsg: cls.errMsg };
      }

      const waitMs = cls.errCode === 'openai_rate_limited' ? 12000 * attempt : 4000 * attempt;
      logLine(`[RETRY ${attempt}/${maxAttempts}] ${label} status=${res.status} code=${cls.errCode} msg=${cls.errMsg.slice(0, 110)} -> ${Math.round(waitMs / 1000)}s 后重试`, 'warn');
      await sleep(waitMs);
    } catch (err) {
      const waitMs = 5000 * attempt;
      logLine(`[NET RETRY ${attempt}/${maxAttempts}] ${label} err=${err.message} -> ${Math.round(waitMs / 1000)}s 后重试`, 'warn');
      await sleep(waitMs);
    }
  }
  return { failed: true };
}

function printDiagnosticTable(title, priorityQueue, budget) {
  logLine(`\n================ ${title} ================`);
  logLine(`可用有效余额(已扣$${Number(budget?.reserveBufferUsd ?? 5).toFixed(2)}安全底线): $${Number(budget?.estimatedEffectiveRemainingUsd ?? 0).toFixed(4)}`);
  priorityQueue.forEach((s, idx) => {
    logLine(
      `  优先级 #${idx + 1}: ${SUBJECT_NAMES[s.subjectKey]} (${s.subjectKey}) | 覆盖=${s.coveredDeep}/${s.totalCatalog} (${s.coveragePct}%) | 空白=${s.blankNodes} | 总深解题=${s.totalDeepOnCatalog} | 均题=${s.avgPerCovered} | 仅1题=${s.oneQNodes} (${s.weakRatioPct}%)`
    );
  });
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const adminCode = loadAdminCode();
  if (!adminCode) {
    console.error('❌ 未配置管理员访问码（ADMIN_ACCESS_CODE in .dev.vars 或 MRXU_ADMIN_CODE）。');
    process.exit(1);
  }

  logLine(`[${shanghaiNowStr()}] 🚀 启动四科通宵无人值守流水线 mode=${opts.execute ? 'EXECUTE' : 'DRY_RUN'} concurrency=${opts.concurrency} batchSize=${opts.batchSize} minBudget=$${opts.minBudgetUsd}`);

  const initialInv = await fetch4SubjectsInventory(adminCode);
  const initialBudget = initialInv.budget || {};
  printDiagnosticTable('第一步诊断：四科考点覆盖率与优先级动态队列', initialInv.priorityQueue, initialBudget);

  if (opts.dryRun) {
    const needFull = initialInv.priorityQueue.filter(s => s.blankNodes > 0);
    logLine(`\n[DRY-RUN] 阶段 1 待补全空白科目顺序：${needFull.map(s => `${SUBJECT_NAMES[s.subjectKey]}(缺${s.blankNodes}点)`).join(' -> ') || '四科均已100%覆盖！'}`);
    logLine('[DRY-RUN] 诊断校验完成，未执行真实 AI 生成。');
    return;
  }

  const prev = loadExistingProgress();
  const state = {
    startedAt: prev?.startedAt || shanghaiNowStr(),
    updatedAt: shanghaiNowStr(),
    status: 'running',
    stopReason: '',
    currentStage: '继续推进第二阶段：跨科木桶均衡扩充',
    originalBaselinePriorityQueue: prev?.originalBaselinePriorityQueue || prev?.baselinePriorityQueue || initialInv.priorityQueue,
    baselinePriorityQueue: initialInv.priorityQueue,
    latestPriorityQueue: initialInv.priorityQueue,
    committedThisRun: { politics: 0, geo: 0, hist: 0, math: 0 },
    cumulativeCommittedAllRuns: prev?.cumulativeCommittedAllRuns || { politics: 0, geo: 0, hist: 0, math: 0 },
    priorSessionsCostUsd: Number(prev?.priorSessionsCostUsd || 0) + Number(prev?.totalEstimatedCostUsd || 0),
    totalCommittedThisRun: 0,
    batchCommitCount: 0,
    skippedDuplicateCount: 0,
    totalEstimatedCostUsd: 0,
    latestRemainingBudgetUsd: Number(initialBudget.estimatedEffectiveRemainingUsd ?? 0),
    reserveBufferUsd: Number(initialBudget.reserveBufferUsd ?? 5),
    providerCounts: {},
    lastSubjectLabel: '',
    lastNodeId: '',
    lastNodeTitle: '',
    failedItems: []
  };

  function saveStateAndReport() {
    state.updatedAt = shanghaiNowStr();
    writeJsonAtomic(PROGRESS_PATH, state);
    fs.writeFileSync(REPORT_PATH, buildReportMarkdown(state), 'utf8');
  }
  saveStateAndReport();

  const nodeLookup = new Map();
  for (const sk of ['politics', 'geo', 'hist', 'math']) {
    for (const n of (FULL_MANUAL_CATALOG.senior?.[sk]?.flatNodes || [])) {
      nodeLookup.set(n.nodeId, n);
    }
  }

  let subjectBuffer = [];
  let mathBuffer = [];
  let stopRequested = false;
  let commitLock = Promise.resolve();
  let totalGeneratedDispatched = 0;

  async function refreshBudgetFlag() {
    try {
      const stRes = await apiRequest(adminCode, '/api/v1/admin/ai/status', { timeoutMs: 30000 });
      if (stRes.ok && stRes.data?.openAi) {
        const rem = Number(stRes.data.openAi.estimatedEffectiveRemainingUsd ?? 0);
        const buf = Number(stRes.data.openAi.reserveBufferUsd ?? 5);
        state.latestRemainingBudgetUsd = rem;
        state.reserveBufferUsd = buf;
        if (rem <= opts.minBudgetUsd) {
          stopRequested = true;
          state.status = 'budget_guard_stopped';
          state.stopReason = `触及预算安全保护线（可用余额 $${rem.toFixed(4)} <= 设定停止阈值 $${opts.minBudgetUsd.toFixed(2)}，保留 $${buf.toFixed(2)} 安全缓冲底线）`;
          logLine(`[${shanghaiNowStr()}] 🛑 ${state.stopReason}`);
        }
      }
    } catch (_) {}
  }

  async function flushSubjectBuffer(force = false) {
    commitLock = commitLock.then(async () => {
      if (!force && subjectBuffer.length < opts.batchSize) return;
      if (!subjectBuffer.length) return;
      const chunk = subjectBuffer.splice(0, 10);
      try {
        const res = await apiRequest(adminCode, '/api/v1/admin/bank/commit-subject-batch', {
          method: 'POST',
          body: { entries: chunk.map(x => x.entry) },
          timeoutMs: 60000
        });
        if (res.ok && res.data) {
          const added = Number(res.data.committed || 0);
          const skipped = Number(res.data.skippedDuplicate || 0);
          state.batchCommitCount += 1;
          state.skippedDuplicateCount += skipped;
          for (const it of chunk) {
            state.totalEstimatedCostUsd = Number((state.totalEstimatedCostUsd + Number(it.costUsd || 0)).toFixed(6));
            const pk = `${it.provider || 'openai'}:${it.model || 'gpt-6.2-sol'}`;
            state.providerCounts[pk] = (state.providerCounts[pk] || 0) + 1;
            state.lastSubjectLabel = SUBJECT_NAMES[it.subjectKey] || it.subjectKey;
            state.lastNodeId = it.entry.manualNodeId;
            state.lastNodeTitle = it.nodeTitle || '';
          }
          for (const r of (res.data.results || [])) {
            if (r.ok && !r.skippedDuplicate && r.subjectKey) {
              state.committedThisRun[r.subjectKey] = (state.committedThisRun[r.subjectKey] || 0) + 1;
              state.cumulativeCommittedAllRuns[r.subjectKey] = (state.cumulativeCommittedAllRuns[r.subjectKey] || 0) + 1;
              state.totalCommittedThisRun += 1;
            }
          }
          const ndjson = chunk.map(c => JSON.stringify({ savedAt: new Date().toISOString(), ...c.entry })).join('\n') + '\n';
          fs.appendFileSync(ARCHIVE_PATH, ndjson, 'utf8');
          logLine(`[${shanghaiNowStr()}] ✅ 文综批量入库 D1: committed=${added}, dupSkip=${skipped}, 本轮总计=${state.totalCommittedThisRun}, 累计花费=$${state.totalEstimatedCostUsd.toFixed(4)}`);
        } else {
          logLine(`[WARN] commit-subject-batch 失败 status=${res.status}: ${JSON.stringify(res.data).slice(0, 220)}`, 'warn');
        }
      } catch (err) {
        logLine(`[WARN] commit-subject-batch 异常: ${err.message}`, 'warn');
      }
      await refreshBudgetFlag();
      saveStateAndReport();
    });
    await commitLock;
    if (force && subjectBuffer.length > 0) {
      await flushSubjectBuffer(true);
    }
  }

  async function flushMathBuffer(force = false) {
    commitLock = commitLock.then(async () => {
      if (!force && mathBuffer.length < opts.batchSize) return;
      if (!mathBuffer.length) return;
      const chunk = mathBuffer.splice(0, 10);
      try {
        const res = await apiRequest(adminCode, '/api/v1/math/commit-batch', {
          method: 'POST',
          body: { entries: chunk.map(x => x.entry) },
          timeoutMs: 60000
        });
        if (res.ok && res.data) {
          const added = Number(res.data.committed || 0);
          state.batchCommitCount += 1;
          state.committedThisRun.math += added;
          state.cumulativeCommittedAllRuns.math = (state.cumulativeCommittedAllRuns.math || 0) + added;
          state.totalCommittedThisRun += added;
          for (const it of chunk) {
            state.totalEstimatedCostUsd = Number((state.totalEstimatedCostUsd + Number(it.costUsd || 0)).toFixed(6));
            const pk = `${it.provider || 'openai'}:${it.model || 'gpt-6.2-sol'}`;
            state.providerCounts[pk] = (state.providerCounts[pk] || 0) + 1;
            state.lastSubjectLabel = SUBJECT_NAMES.math;
            state.lastNodeId = it.entry.manualNodeId;
            state.lastNodeTitle = it.nodeTitle || '';
          }
          const ndjson = chunk.map(c => JSON.stringify({ savedAt: new Date().toISOString(), subjectKey: 'math', ...c.entry })).join('\n') + '\n';
          fs.appendFileSync(ARCHIVE_PATH, ndjson, 'utf8');
          logLine(`[${shanghaiNowStr()}] ✅ 数学批量入库 D1: committed=${added}, 本轮总计=${state.totalCommittedThisRun}, 累计花费=$${state.totalEstimatedCostUsd.toFixed(4)}`);
        }
      } catch (err) {
        logLine(`[WARN] math commit-batch 异常: ${err.message}`, 'warn');
      }
      await refreshBudgetFlag();
      saveStateAndReport();
    });
    await commitLock;
    if (force && mathBuffer.length > 0) {
      await flushMathBuffer(true);
    }
  }

  async function handleStopSignal(sigName) {
    if (stopRequested) return;
    stopRequested = true;
    state.status = 'interrupted';
    state.stopReason = `收到退出信号 ${sigName}，已抢先落库缓冲批次并保存断点`;
    logLine(`[${shanghaiNowStr()}] ⚠️ ${state.stopReason}`, 'warn');
    await flushSubjectBuffer(true);
    await flushMathBuffer(true);
    saveStateAndReport();
    process.exit(0);
  }
  process.on('SIGINT', () => handleStopSignal('SIGINT'));
  process.on('SIGTERM', () => handleStopSignal('SIGTERM'));

  async function processSingleTask(taskSpec) {
    if (stopRequested) return;
    if (opts.maxItems > 0 && totalGeneratedDispatched >= opts.maxItems) {
      stopRequested = true;
      state.status = 'max_items_reached';
      state.stopReason = `已完成指定的 --max-items=${opts.maxItems} 试跑目标`;
      return;
    }
    totalGeneratedDispatched += 1;

    const { subjectKey, nodeId, existingStems = [], qTypePreference = '选择', angleHint = '', label = '' } = taskSpec;
    const node = nodeLookup.get(nodeId);
    if (!node) return;

    const payload = subjectKey === 'math'
      ? {
          mode: 'create_for_node',
          targetNodeId: node.nodeId,
          requireSvg: nodeBenefitsFromSvg(node),
          relatedNodeCandidates: pickRelatedSeniorMathNodes(node.nodeId, 6),
          existingStems,
          angleHint
        }
      : {
          subjectKey,
          targetNodeId: node.nodeId,
          questionTypePreference: qTypePreference,
          existingStems,
          angleHint
        };

    const gen = await generateOneWithRetry(adminCode, subjectKey, payload, label || `${subjectKey}:${node.nodeId}`, opts.minBudgetUsd);
    if (gen.fatalAuth) {
      stopRequested = true;
      state.status = 'fatal_auth';
      state.stopReason = `鉴权异常：${gen.errCode} ${gen.errMsg}`;
      return;
    }
    if (gen.quotaExhausted) {
      stopRequested = true;
      state.status = 'quota_exhausted_stopped';
      state.stopReason = `可用 AI 额度已耗尽并触发安全停机（${gen.errCode}：${gen.errMsg}）`;
      logLine(`[${shanghaiNowStr()}] 🛑 ${state.stopReason}`);
      return;
    }
    if (gen.failed || !gen.res) {
      state.failedItems.push({ subjectKey, nodeId: node.nodeId, label, at: shanghaiNowStr() });
      saveStateAndReport();
      return;
    }

    if (subjectKey === 'math') {
      const g = gen.res;
      mathBuffer.push({
        provider: g.provider,
        model: g.model,
        costUsd: g.estimatedCostUsd || 0,
        nodeTitle: node.title,
        entry: {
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
      await flushMathBuffer(false);
    } else {
      const g = gen.res;
      subjectBuffer.push({
        subjectKey,
        provider: g.provider,
        model: g.model,
        costUsd: g.estimatedCostUsd || 0,
        nodeTitle: node.title,
        entry: {
          subjectKey,
          manualNodeId: node.nodeId,
          ...g.question
        }
      });
      await flushSubjectBuffer(false);
    }
  }

  async function runWorkerPool(tasksList) {
    let idx = 0;
    const workerCount = Math.min(opts.concurrency, Math.max(1, tasksList.length));
    const workers = Array.from({ length: workerCount }, async () => {
      while (!stopRequested) {
        const myIdx = idx++;
        if (myIdx >= tasksList.length) break;
        await processSingleTask(tasksList[myIdx]);
      }
    });
    await Promise.all(workers);
    await flushSubjectBuffer(true);
    await flushMathBuffer(true);
  }

  // 先确认起始余额是否满足门槛
  await refreshBudgetFlag();

  // ==================== 阶段 1：将全部未满覆盖的科目推进至 100% 考点目录全覆盖 ====================
  if (!stopRequested) {
    const queueOrder = initialInv.priorityQueue.filter(s => s.blankNodes > 0);
    for (const subjDiag of queueOrder) {
      if (stopRequested) break;
      const sk = subjDiag.subjectKey;
      const blankIds = subjDiag.blankNodeIds || [];
      if (!blankIds.length) continue;

      state.currentStage = `阶段 1 · ${SUBJECT_NAMES[sk]} 空白考点全覆盖补齐（待补 ${blankIds.length} 点，原覆盖率 ${subjDiag.coveragePct}%）`;
      saveStateAndReport();
      logLine(`\n[${shanghaiNowStr()}] 🎯 进入 ${state.currentStage}`);

      const tasks = blankIds.map((nid, i) => ({
        subjectKey: sk,
        nodeId: nid,
        // 每 4 题穿插 3 道情景选择 + 1 道材料综合大题
        qTypePreference: (i % 4 === 3) ? '解答' : '选择',
        existingStems: [],
        angleHint: ANGLE_HINTS[sk][0],
        label: `S1:${sk}:${nid}`
      }));

      await runWorkerPool(tasks);

      // 每完成一个学科阶段1立刻复查实时覆盖率并更新战报
      const midInv = await fetch4SubjectsInventory(adminCode).catch(() => null);
      if (midInv?.priorityQueue) {
        state.latestPriorityQueue = midInv.priorityQueue;
        saveStateAndReport();
        printDiagnosticTable(`阶段 1 完成 ${SUBJECT_NAMES[sk]} 后实时盘点`, midInv.priorityQueue, midInv.budget);
      }
    }
  }

  // ==================== 阶段 2：四科 100% 覆盖后自动衔接【跨科木桶均衡扩充】 ====================
  for (const targetCount of [2, 3, 4]) {
    if (stopRequested) break;
    if (opts.maxItems > 0 && totalGeneratedDispatched >= opts.maxItems) break;

    const invNow = await fetch4SubjectsInventory(adminCode);
    state.latestPriorityQueue = invNow.priorityQueue;
    saveStateAndReport();

    // 确认四科仍有未达到 targetCount 的节点，并按“每科各自最少题量节点优先 -> 四科轮询交错”排队（木桶补短板）
    const queuesBySubj = {};
    for (const sk of ['politics', 'geo', 'math', 'hist']) {
      const flat = FULL_MANUAL_CATALOG.senior?.[sk]?.flatNodes || [];
      const statsMap = invNow.nodeMapsBySubject?.[sk] || {};
      const underTarget = [];
      for (const n of flat) {
        const st = statsMap[n.nodeId] || { count: 0, sampleStems: [] };
        if (st.count < targetCount) {
          underTarget.push({ nodeId: n.nodeId, count: st.count, sampleStems: st.sampleStems || [] });
        }
      }
      // 最薄弱的（count=0 或 1）严格排在前面
      underTarget.sort((a, b) => a.count - b.count);
      queuesBySubj[sk] = underTarget;
    }

    const interleavedTasks = [];
    const maxLen = Math.max(...Object.values(queuesBySubj).map(a => a.length), 0);
    for (let i = 0; i < maxLen; i++) {
      for (const sk of ['politics', 'geo', 'math', 'hist']) {
        const item = queuesBySubj[sk][i];
        if (!item) continue;
        interleavedTasks.push({
          subjectKey: sk,
          nodeId: item.nodeId,
          // 若已有题偏少且偶轮补选择/解答错开
          qTypePreference: (i % 3 === 2) ? '解答' : '选择',
          existingStems: item.sampleStems,
          angleHint: ANGLE_HINTS[sk][(targetCount - 2 + i) % ANGLE_HINTS[sk].length],
          label: `S2-T${targetCount}:${sk}:${item.nodeId}`
        });
      }
    }

    if (!interleavedTasks.length) continue;

    state.currentStage = `阶段 2（木桶补短板第 ${targetCount - 1} 轮）：四科轮询均衡补齐至每节点 >= ${targetCount} 题（队列 ${interleavedTasks.length} 题）`;
    saveStateAndReport();
    logLine(`\n[${shanghaiNowStr()}] ⚖️ 进入 ${state.currentStage}`);

    await runWorkerPool(interleavedTasks);
  }

  // ==================== 收尾汇总与晨报生成 ====================
  await flushSubjectBuffer(true);
  await flushMathBuffer(true);
  await refreshBudgetFlag();

  const finalInv = await fetch4SubjectsInventory(adminCode).catch(() => null);
  if (finalInv?.priorityQueue) {
    state.latestPriorityQueue = finalInv.priorityQueue;
  }
  if (state.status === 'running') {
    state.status = 'completed';
    state.stopReason = state.stopReason || '所有阶段既定扩充目标已圆满完成！';
  }
  state.currentStage = '已平稳收尾归档';
  saveStateAndReport();

  if (finalInv?.priorityQueue) {
    printDiagnosticTable('通宵运行最终四科 D1 盘点', finalInv.priorityQueue, finalInv.budget);
  }
  logLine('\n' + buildReportMarkdown(state));
}

main().catch(err => {
  logLine(`❌ 流水线未捕获异常: ${err.stack || err.message}`, 'error');
  process.exit(1);
});
