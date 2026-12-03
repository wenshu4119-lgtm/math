#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 存量有效英语题目全量“逐题精讲 + 全文/选项地道翻译 + 核心词汇微讲义”AI 批量补全脚本
 *
 * 用法：
 *   node scripts/enrich_english_explanations.mjs --dry-run      # 扫描 D1 待补全有效英语题目并汇总数量
 *   node scripts/enrich_english_explanations.mjs --execute      # 调用线上 /api/v1/english/enrich-question 批量生成并写库
 *   可选参数：--limit=N  --concurrency=2  --stage=junior|senior
 */

import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { normalizeEnglishStudyPayload } from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const REPORT_PATH = path.join(ROOT_DIR, '.ingest_state', 'enrich_english_report.json');

function loadAccessCode() {
  try {
    const txt = fs.readFileSync(path.join(ROOT_DIR, '.dev.vars'), 'utf8');
    const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
    return m ? m[1].trim() : '';
  } catch (_) {
    return '';
  }
}

const ADMIN_ACCESS_CODE = loadAccessCode();

function parseArgs(argv) {
  const opts = { dryRun: true, execute: false, limit: 0, concurrency: 2, stage: '' };
  for (const a of argv) {
    if (a === '--execute') {
      opts.execute = true;
      opts.dryRun = false;
    } else if (a === '--dry-run') {
      opts.dryRun = true;
      opts.execute = false;
    } else if (a.startsWith('--limit=')) {
      opts.limit = Math.max(0, Number(a.split('=')[1] || 0));
    } else if (a.startsWith('--concurrency=')) {
      opts.concurrency = Math.min(4, Math.max(1, Number(a.split('=')[1] || 2)));
    } else if (a.startsWith('--stage=')) {
      const s = a.split('=')[1];
      if (s === 'junior' || s === 'senior') opts.stage = s;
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

function fetchActiveEnglishQuestions(stageFilter = '') {
  const rows = [];
  const pageSize = 200;
  let offset = 0;
  const stageClause = stageFilter ? `AND stage = '${stageFilter}'` : '';
  while (true) {
    const sql = `
      SELECT q_id, stage, question_type, manual_node_id, COALESCE(en_study_json, '') AS en_study_json,
             review_status, LENGTH(COALESCE(stem_text, '')) AS stem_len
      FROM question_bank
      WHERE subject_key = 'en'
        AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
        ${stageClause}
      ORDER BY CASE WHEN review_status = 'approved' THEN 0 ELSE 1 END, created_at DESC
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

async function callEnrichApi(qId) {
  const resp = await fetch(`${WORKER_ORIGIN}/api/v1/english/enrich-question`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({ qId })
  });
  const text = await resp.text();
  let json = {};
  try { json = JSON.parse(text); } catch (_) {}
  return { status: resp.status, ok: resp.ok, json, rawText: text };
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log(`\n📚 启动存量英语题库全量 AI 精解与词汇微讲义补全脚本（模式：${opts.dryRun ? 'Dry-Run 预览' : 'Execute 写库'}）...`);

  const allActive = fetchActiveEnglishQuestions(opts.stage);
  const pending = [];
  let alreadyEnriched = 0;

  for (const r of allActive) {
    const parsed = normalizeEnglishStudyPayload({ en_study_json: r.en_study_json });
    if (parsed && parsed.translation && Array.isArray(parsed.vocabHandout) && parsed.vocabHandout.length >= 5) {
      alreadyEnriched += 1;
    } else {
      pending.push(r);
    }
  }

  const byStage = { junior: 0, senior: 0 };
  for (const r of pending) {
    if (r.stage === 'junior') byStage.junior += 1;
    else byStage.senior += 1;
  }

  console.log(`📊 D1 有效英语题目总数：${allActive.length} 道`);
  console.log(`   - 已含完整译文与词汇微讲义：${alreadyEnriched} 道`);
  console.log(`   - 待补全译文/词汇微讲义：${pending.length} 道（初中 ${byStage.junior} 道 / 高中 ${byStage.senior} 道）`);

  if (opts.dryRun || pending.length === 0) {
    if (pending.length > 0) {
      console.log(`   - 样例待补全题目：${pending.slice(0, 5).map(x => `${x.q_id}(${x.stage}/${x.question_type})`).join(', ')}`);
      console.log('\n📝 Dry-Run 预览完成，未写库。使用 --execute 开始执行 AI 补全并写回 D1。');
    } else {
      console.log('\n✅ 全部有效英语题目均已配备完整译文与词汇微讲义，无需补全。');
    }
    return;
  }

  if (!ADMIN_ACCESS_CODE) {
    throw new Error('缺少 .dev.vars 中的 ADMIN_ACCESS_CODE，无法调用线上 AI 补全接口。');
  }

  const targets = opts.limit > 0 ? pending.slice(0, opts.limit) : pending;
  let nextIdx = 0;
  let quotaStopped = false;
  let quotaMsg = '';
  const succeeded = [];
  const failed = [];

  async function workerLoop() {
    while (!quotaStopped) {
      const idx = nextIdx++;
      if (idx >= targets.length) break;
      const row = targets[idx];
      let attempt = 0;
      let done = false;
      let lastErr = '';

      while (attempt < 2 && !done && !quotaStopped) {
        attempt += 1;
        try {
          const res = await callEnrichApi(row.q_id);
          if (res.ok && res.json?.enStudy) {
            succeeded.push({
              qId: row.q_id,
              stage: row.stage,
              vocabCount: res.json.enStudy.vocabHandout?.length || 0,
              cached: Boolean(res.json.cached)
            });
            done = true;
            if (succeeded.length % 5 === 0 || succeeded.length <= 3) {
              console.log(`   ✅ [${succeeded.length}/${targets.length}] ${row.q_id} (${row.stage}/${row.question_type}) 补全成功（${res.json.enStudy.vocabHandout?.length || 0} 词）`);
            }
          } else if (res.status === 429 || res.json?.error === 'ai_quota_exceeded' || /4006|quota|neurons/i.test(res.rawText)) {
            quotaStopped = true;
            quotaMsg = res.json?.message || res.rawText.slice(0, 200);
            failed.push({ qId: row.q_id, error: quotaMsg });
            break;
          } else {
            lastErr = res.json?.message || res.json?.error || `HTTP ${res.status}`;
            if (attempt < 2) await new Promise(r => setTimeout(r, 400));
          }
        } catch (err) {
          lastErr = err.message || 'network_error';
          if (attempt < 2) await new Promise(r => setTimeout(r, 400));
        }
      }

      if (!done && !quotaStopped) {
        failed.push({ qId: row.q_id, error: lastErr || 'unknown_error' });
        console.warn(`   ⚠️ ${row.q_id} 补全失败：${lastErr}`);
      }
      await new Promise(r => setTimeout(r, 150));
    }
  }

  const workers = Array.from({ length: opts.concurrency }, () => workerLoop());
  await Promise.all(workers);

  const report = {
    executedAt: new Date().toISOString(),
    activeEnglishTotal: allActive.length,
    alreadyEnrichedBefore: alreadyEnriched,
    attemptedCount: succeeded.length + failed.length,
    succeededCount: succeeded.length,
    failedCount: failed.length,
    remainingPendingApprox: Math.max(0, pending.length - succeeded.length),
    quotaStopped,
    quotaMsg,
    sampleSucceeded: succeeded.slice(0, 15),
    failedItems: failed.slice(0, 30)
  };
  fs.mkdirSync(path.dirname(REPORT_PATH), { recursive: true });
  fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), 'utf8');

  console.log('\n📋 批量补全执行结果汇总：');
  console.log(`   - 本次成功补全并写入 D1：${succeeded.length} 道`);
  console.log(`   - 失败/跳过：${failed.length} 道`);
  if (quotaStopped) {
    console.log(`   - ⚠️ 提前停止原因：${quotaMsg}`);
  }
  console.log(`   - 预计尚待补全：${report.remainingPendingApprox} 道（可随时重跑本脚本断点续跑，已补全题目自动跳过）`);
  console.log(`   - 详细报告已保存：${REPORT_PATH}`);
}

main().catch(err => {
  console.error('❌ 批量补全脚本执行失败：', err);
  process.exit(1);
});
