#!/usr/bin/env node
/**
 * 许老师工作室 / 铭师学习规划管理平台 (mrxu.uk)
 * 英语语篇拆散残缺题（阅读理解 / 完形填空 / 语法填空 / 七选五）整篇合并重建脚本
 *
 * 用法：
 *   node scripts/merge_english_passages.mjs --dry-run   # 预览待合并短文分组、还原完整度，不写库不调用 AI
 *   node scripts/merge_english_passages.mjs --execute   # 调用 Workers AI 补齐缺失答案与逐空独立解析，标记 approved 重新上架
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { retrieveTopKManualNodes, computeTextHash, computeSemanticSignature } from '../question-ingestor.mjs';
import { inspectEnglishListening, validateQuestionQualityGate, normalizeEnglishStudyPayload } from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');

const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const OUT_REPORT = path.join(ROOT_DIR, '.ingest_state', 'merge_english_plan.json');

function loadAdminCode() {
  try {
    const txt = fs.readFileSync(path.join(ROOT_DIR, '.dev.vars'), 'utf8');
    const m = txt.match(/ADMIN_ACCESS_CODE\s*=\s*"?([^"\r\n]+)"?/);
    return m ? m[1].trim() : '';
  } catch (_) {
    return '';
  }
}

const ADMIN_ACCESS_CODE = loadAdminCode();

function parseArgs(argv) {
  const opts = { dryRun: true, execute: false, limit: 0 };
  for (const a of argv) {
    if (a === '--execute') {
      opts.execute = true;
      opts.dryRun = false;
    } else if (a === '--dry-run') {
      opts.dryRun = true;
      opts.execute = false;
    } else if (a.startsWith('--limit=')) {
      opts.limit = Math.max(0, Number(a.split('=')[1] || 0));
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
  const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
  return {
    results: first?.results || [],
    sizeAfter: Number(last?.meta?.size_after || first?.meta?.size_after || 0)
  };
}

function runD1FileSql(sqlText) {
  const tmpFile = path.join(os.tmpdir(), `mrxu_merge_en_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.sql`);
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

function fetchAllPaged(whereSql, pageSize = 250) {
  const rows = [];
  let offset = 0;
  let lastSize = 0;
  while (true) {
    const sql = `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text, options_json, answer_text, analysis_text, source_file_name, review_status FROM question_bank WHERE ${whereSql} ORDER BY rowid ASC LIMIT ${pageSize} OFFSET ${offset};`;
    const { results, sizeAfter } = runD1Command(sql);
    if (sizeAfter) lastSize = sizeAfter;
    if (!results.length) break;
    rows.push(...results);
    if (results.length < pageSize) break;
    offset += pageSize;
  }
  return { rows, sizeAfter: lastSize };
}

// ==================== 语篇指纹提取与小题拆解 ====================
function stripLeadingInstructions(stem) {
  let s = String(stem || '').replace(/\r\n/g, '\n').trim();
  // 去掉卷首分值、中文导语（允许连续多句中文指导语）
  s = s.replace(/^[;；\s]*每小题\s*[\d.]+\s*分[\s,，]*满分\s*\d+\s*分[）)]?\s*/i, '');
  s = s.replace(/^(?:【[^】]+】\s*)?(?:仔细)?阅读(?:下面|下列)(?:短文|材料)[^。\n]*[。：:]\s*(?:（[^）]*）\s*)?/g, '');
  s = s.replace(/^根据(?:短文|材料)内容[^。\n]*[。：:]\s*/g, '');
  return s.trim();
}

function parseSingleSplitRow(row) {
  let opts = [];
  try { opts = JSON.parse(row.options_json || '[]'); } catch (_) { opts = []; }
  if (!Array.isArray(opts)) opts = [];

  const rawStem = String(row.stem_text || '').replace(/\r\n/g, '\n').trim();
  let noHeaderStem = stripLeadingInstructions(rawStem);

  // 1. 提取被拆散的当前空号或小题号
  let itemNo = null;
  let subQuestionPrompt = '';
  let bodyWithoutTail = noHeaderStem;

  // 形式 A：结尾附带 “请选择适合第 41 空...” / “请写出第 50 空...”
  const blankPromptRe = /(?:\n|\s)*(?:请选择适合|选择适合|请填写|请写出|填入|补全)第\s*(\d{1,3})\s*空[\s\S]*$/;
  const mBlank = noHeaderStem.match(blankPromptRe);
  if (mBlank) {
    itemNo = Number(mBlank[1]);
    bodyWithoutTail = noHeaderStem.slice(0, mBlank.index).trim();
  } else if (opts.length >= 2) {
    // 若选项数组最后一条混入设问尾巴
    const optTail = opts.join(' ').match(/选择适合第\s*(\d{1,3})\s*空/);
    if (optTail) itemNo = Number(optTail[1]);
  }

  // 形式 B：结尾附带阅读理解单个提问（如 "\n21. What did Tom do?" 或 "\nWhat does the author say...?"）
  if (itemNo === null && opts.length >= 3 && !/___\d+___/.test(noHeaderStem)) {
    const lines = noHeaderStem.split('\n').map(l => l.trim()).filter(Boolean);
    const lastLine = lines[lines.length - 1] || '';
    const mNumQ = lastLine.match(/^(\d{1,2})\s*[.．、]\s*(.+)$/);
    if (mNumQ && lastLine.length < 220) {
      itemNo = Number(mNumQ[1]);
      subQuestionPrompt = mNumQ[2].trim();
      bodyWithoutTail = lines.slice(0, -1).join('\n').trim();
    } else if (lines.length >= 2 && /[?？_]\s*$/.test(lastLine) && lastLine.length < 200) {
      subQuestionPrompt = lastLine;
      bodyWithoutTail = lines.slice(0, -1).join('\n').trim();
    }
  }

  // 从选项或答案辅助恢复题号（如 seq 或 "41. A"）
  if (itemNo === null) {
    const qidSeqM = String(row.q_id || '').match(/_(\d{1,3})_[a-z0-9]{4}$/i);
    const ansNoM = String(row.answer_text || '').match(/^(\d{1,3})\s*[.．、:：]/);
    if (ansNoM) itemNo = Number(ansNoM[1]);
    else if (qidSeqM) itemNo = Number(qidSeqM[1]) + 1;
  }

  // 构建归一化语篇指纹（取正文前 20 个真实英文词 + 学段，自动屏蔽截断后缀和中文前缀差异）
  const hasTruncation = /…（材料略）…/.test(bodyWithoutTail);
  const bodyBeforeTrunc = hasTruncation ? bodyWithoutTail.split('…（材料略）…')[0] : bodyWithoutTail;
  const enWords = (bodyBeforeTrunc.toLowerCase().replace(/_{2,}\s*\d*\s*_{0,}/g, ' ').match(/[a-z]{3,}/g) || []);
  const headSig = enWords.slice(0, 16).join('_');

  return {
    row,
    rawStem,
    bodyWithoutTail,
    hasTruncation,
    enWords,
    headSig,
    fingerprint: headSig.length >= 16 ? `${row.stage}::${headSig}` : '',
    itemNo,
    subQuestionPrompt,
    options: opts.filter(o => !/选择适合第\s*\d+\s*空/.test(o)),
    answer: String(row.answer_text || '').trim(),
    analysis: String(row.analysis_text || '').trim()
  };
}

function isCleanUsableAnalysis(ana) {
  const s = String(ana || '').trim();
  if (s.replace(/\s+/g, '').length < 15) return false;
  if (/^(?:略|同上|同前|见前|详见上题|见上题|暂无|详见原卷参考解析|按《(?:考点)?过关手册》)/.test(s)) return false;
  if (/句意同上|解析同上|解释同上|用法同上|见第\s*\d+\s*题|如第\s*\d+\s*题|同第\s*\d+\s*题|超长部分已按 D1 单题 2KB/.test(s)) return false;
  return true;
}

function detectBlankNumbersInPassage(passage) {
  const nums = [];
  const seen = new Set();
  for (const m of String(passage || '').matchAll(/_{2,}\s*(\d{1,3})\s*_{0,}|（\s*(\d{1,3})\s*）|\(\s*(\d{1,3})\s*\)/g)) {
    const n = Number(m[1] || m[2] || m[3]);
    if (n >= 1 && n <= 120 && !seen.has(n)) {
      seen.add(n);
      nums.push(n);
    }
  }
  return nums;
}

function cleanSingleAnswerValue(ans, itemNo) {
  let a = String(ans || '').trim();
  if (/^(?:略|同上|同前|待教师核校|暂无)/.test(a)) return '';
  if (itemNo !== null) {
    a = a.replace(new RegExp(`^${itemNo}\\s*[.．、:：)]\\s*`), '').trim();
  }
  // 如果只有选项字母 + 括号说明，尽量精简规整
  return a.replace(/^\d{1,3}\s*[.．、:：]\s*/, '').trim();
}

async function solveMergedPassageViaAi({ stage, genre, fullStem, expectedNos, existingAnswers }) {
  if (!ADMIN_ACCESS_CODE) {
    throw new Error('缺少 .dev.vars 中的 ADMIN_ACCESS_CODE，无法调用 /api/v1/admin/merge-solve-passage');
  }
  const resp = await fetch(`${WORKER_ORIGIN}/api/v1/admin/merge-solve-passage`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({
      stage,
      genre,
      fullStem,
      expectedNos: expectedNos.map(String),
      existingAnswers
    })
  });
  if (!resp.ok) {
    const txt = await resp.text().catch(() => '');
    throw new Error(`AI 补全接口 HTTP ${resp.status}: ${txt.slice(0, 120)}`);
  }
  const data = await resp.json();
  return {
    items: Array.isArray(data?.items) ? data.items : [],
    translation: String(data?.translation || '').trim(),
    vocabHandout: Array.isArray(data?.vocab_handout) ? data.vocab_handout : []
  };
}

// ==================== 主流程 ====================
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  console.log(`🔧 启动英语拆散语篇整套合并脚本（模式：${opts.dryRun ? 'Dry-Run 预览，不写库不调 AI' : '正式 AI 补全并合并入库 approved'}）...\n`);

  const { rows: brokenEnRows, sizeAfter } = fetchAllPaged("subject_key = 'en' AND review_status = 'invalid_incomplete'", 220);
  const { rows: existingMerged } = fetchAllPaged("q_id LIKE 'qb_en_merged_%' AND review_status NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')", 200);
  const alreadyMergedHashes = new Set(existingMerged.map(r => computeTextHash(r.stem_text)));

  console.log(`📥 拉取到 D1 中 invalid_incomplete 英语题 ${brokenEnRows.length} 条（已合并上架套题 ${existingMerged.length} 篇）。`);

  const parsedItems = [];
  let skippedListening = 0;
  let skippedShortOrNonPassage = 0;

  for (const row of brokenEnRows) {
    if (inspectEnglishListening(row).isListening) {
      skippedListening += 1;
      continue;
    }
    const p = parseSingleSplitRow(row);
    // 至少包含有效英文语篇正文（>= 25 个英文词且能产出语篇指纹）
    if (!p.fingerprint || p.enWords.length < 25) {
      skippedShortOrNonPassage += 1;
      continue;
    }
    parsedItems.push(p);
  }

  // 按语篇指纹聚类分组
  const groupMap = new Map();
  for (const item of parsedItems) {
    if (!groupMap.has(item.fingerprint)) groupMap.set(item.fingerprint, []);
    groupMap.get(item.fingerprint).push(item);
  }

  // 合并短尾截断残片或同源分组（>= 2 条同类小题 或 含 >= 5 个编号空的完整短文）
  const mergePlans = [];
  const ungroupedSingles = [];

  for (const [fp, group] of groupMap.entries()) {
    // 选出最完整且未被 `…（材料略）…` 截断的正文
    const fullBodies = group.filter(g => !g.hasTruncation).sort((a, b) => b.bodyWithoutTail.length - a.bodyWithoutTail.length);
    const bestBodyHolder = fullBodies[0] || group.slice().sort((a, b) => b.bodyWithoutTail.length - a.bodyWithoutTail.length)[0];
    let cleanPassage = bestBodyHolder.bodyWithoutTail;

    // 清理遗留 “…（材料略）…”（如果实在没有完整原文，则无法安全合并）
    if (/…（材料略）…/.test(cleanPassage)) {
      ungroupedSingles.push({ fp, count: group.length, reason: '组内全部碎片均含材料略截断，无法拼出完整原文' });
      continue;
    }

    const blankNumsInText = detectBlankNumbersInPassage(cleanPassage);
    if (group.length < 2 && blankNumsInText.length < 5) {
      ungroupedSingles.push({ fp, count: group.length, reason: `仅提取到 ${group.length} 条记录且空位 ${blankNumsInText.length} < 5，缺同伴小题` });
      continue;
    }

    // 判定体裁与题型
    const hasOptionsInSiblings = group.some(g => g.options.length >= 3);
    const hasWordBox = /用(?:下面|方框)中所给|words\/|方框中有[一二两]个/.test(group.map(g => g.rawStem).join(' '));
    let genre = '阅读理解';
    let qType = '阅读';
    if (blankNumsInText.length >= 4 && hasOptionsInSiblings) {
      const optCountMax = Math.max(...group.map(g => g.options.length));
      if (optCountMax >= 6 || /七选五|从短文后的选项/.test(group[0].rawStem)) {
        genre = '七选五';
        qType = '阅读';
      } else {
        genre = '完形填空';
        qType = '选择';
      }
    } else if (blankNumsInText.length >= 4 && hasWordBox) {
      genre = '选词填空';
      qType = '填空';
    } else if (blankNumsInText.length >= 4) {
      genre = '语法填空';
      qType = '填空';
    } else if (!hasOptionsInSiblings) {
      ungroupedSingles.push({ fp, count: group.length, reason: '非完整语篇选择题且不足 4 空' });
      continue;
    }

    // 按题号汇总所有小题，去重保留最优项
    const byNo = new Map();
    const sortedGroup = group.slice().sort((a, b) => (a.itemNo || 999) - (b.itemNo || 999));
    sortedGroup.forEach((g, idx) => {
      const kNo = g.itemNo || (idx + 1);
      if (!byNo.has(kNo)) byNo.set(kNo, g);
      else {
        const prev = byNo.get(kNo);
        if ((!prev.answer || /^略/.test(prev.answer)) && g.answer) byNo.set(kNo, g);
      }
    });

    let expectedNos = [];
    if (genre === '语法填空' || genre === '选词填空' || genre === '完形填空' || genre === '七选五') {
      expectedNos = blankNumsInText.length >= 2 ? blankNumsInText : [...byNo.keys()].sort((a, b) => a - b);
    } else {
      expectedNos = [...byNo.keys()].sort((a, b) => a - b);
    }

    if (expectedNos.length < 2) {
      ungroupedSingles.push({ fp, count: group.length, reason: '有效小题编号数量不足 2 题' });
      continue;
    }

    // 组装合并后的标准题干（【一篇完整短文】 + 【全部小题】）
    const headerPromptMap = {
      '阅读理解': '【阅读理解 · 整篇合卷精练】阅读下列短文，从每题所给的选项中选出最佳选项。',
      '完形填空': '【完形填空 · 整篇合卷精练】阅读下面短文，掌握其大意，然后从各题所给的四个选项中选出最佳选项。',
      '语法填空': '【语法填空 · 整篇合卷精练】阅读下面短文，在空白处填入1个适当的单词或括号内单词的正确形式。',
      '选词填空': '【短文选词填空 · 整篇合卷精练】仔细阅读下面短文，用所给方框中的单词或短语的适当形式填空。',
      '七选五': '【阅读七选五 · 整篇合卷精练】根据短文内容，从短文后的选项中选出能填入空白处的最佳选项。选项中有两项为多余选项。'
    };

    const stemParts = [headerPromptMap[genre], cleanPassage];
    if (genre === '阅读理解' || genre === '完形填空' || genre === '七选五') {
      const subBlocks = [];
      if (genre === '七选五') {
        const refOpts = [...byNo.values()].find(x => x.options.length >= 5)?.options || [];
        if (refOpts.length) subBlocks.push(refOpts.join('\n'));
      } else {
        for (const no of expectedNos) {
          const item = byNo.get(no);
          if (!item) continue;
          const qLine = item.subQuestionPrompt
            ? `${no}. ${item.subQuestionPrompt}`
            : (genre === '完形填空' ? `${no}. 第 ${no} 空选项：` : `${no}. 请选出第 ${no} 小题最佳选项：`);
          const optLine = item.options.length ? `\n${item.options.join('   ')}` : '';
          subBlocks.push(`${qLine}${optLine}`);
        }
      }
      if (subBlocks.length) {
        stemParts.push('【全部小题】\n' + subBlocks.join('\n\n'));
      }
    }

    const fullStem = stemParts.join('\n\n');
    const fullHash = computeTextHash(fullStem);
    if (alreadyMergedHashes.has(fullHash)) {
      continue;
    }

    // 检查现有答案和解析完整度
    const existingList = expectedNos.map(no => {
      const item = byNo.get(no);
      const ansVal = item ? cleanSingleAnswerValue(item.answer, no) : '';
      const anaVal = item && isCleanUsableAnalysis(item.analysis) ? item.analysis : '';
      return { no: String(no), answer: ansVal, analysis: anaVal };
    });

    const missingAnsCount = existingList.filter(x => !x.answer).length;
    const missingAnaCount = existingList.filter(x => !x.analysis).length;

    const topNode = retrieveTopKManualNodes(
      bestBodyHolder.row.stage,
      'en',
      { stem: fullStem, analysis: existingList.map(x => x.analysis).join(' '), questionType: qType },
      3
    )[0];

    mergePlans.push({
      fp,
      stage: bestBodyHolder.row.stage,
      genre,
      qType,
      sourceFileName: bestBodyHolder.row.source_file_name || '合并重构精品英语语篇',
      manualNodeId: topNode?.nodeId || `${bestBodyHolder.row.stage}_en_c1_i1`,
      manualNodeTitle: topNode?.title || genre,
      difficulty: bestBodyHolder.row.difficulty || '中等',
      rawCount: group.length,
      expectedNos,
      existingList,
      missingAnsCount,
      missingAnaCount,
      fullStem,
      fullHash
    });
  }

  console.log(`🔍 识别可安全合并的完整英语语篇套题：${mergePlans.length} 篇（跳过听力 ${skippedListening} 条，非语篇/缺完整原文碎片 ${ungroupedSingles.length} 组）。`);
  for (let i = 0; i < mergePlans.length; i++) {
    const p = mergePlans[i];
    console.log(
      `  ${i + 1}. [${p.stage === 'junior' ? '初中' : '高中'} · ${p.genre}] 聚合原残片 ${p.rawCount} 条 -> ${p.expectedNos.length} 题/空 (缺答案 ${p.missingAnsCount}, 缺独立解析 ${p.missingAnaCount}) | 节点：${p.manualNodeId} | 文本 ${p.fullStem.length} 字`
    );
  }
  if (ungroupedSingles.length) {
    console.log('\nℹ️ 暂无法合并（材料缺失或孤立碎片）明细（前 10 组）：');
    for (const u of ungroupedSingles.slice(0, 10)) {
      console.log(`  - [${u.fp}] (${u.count} 条): ${u.reason}`);
    }
  }

  fs.mkdirSync(path.dirname(OUT_REPORT), { recursive: true });
  fs.writeFileSync(OUT_REPORT, JSON.stringify({
    generatedAt: new Date().toISOString(),
    mode: opts.dryRun ? 'dry-run' : 'execute',
    brokenEnTotal: brokenEnRows.length,
    skippedListening,
    mergePlanCount: mergePlans.length,
    mergePlans: mergePlans.map(p => ({ ...p, fullStemPreview: p.fullStem.slice(0, 180) })),
    ungroupedSingles
  }, null, 2), 'utf8');

  if (opts.dryRun) {
    console.log(`\n📝 预览计划已保存至 ${OUT_REPORT}（Dry-Run 模式未写库）。确认后请使用 --execute 执行 AI 补全与合并上架。`);
    return;
  }

  // ==================== --execute: AI 补全 + 质量门禁核验 + 写库 approved ====================
  const plansToRun = opts.limit > 0 ? mergePlans.slice(0, opts.limit) : mergePlans;
  const insertSqls = [];
  let aiSolvedCount = 0;
  let gateRejectedCount = 0;

  for (let idx = 0; idx < plansToRun.length; idx++) {
    const plan = plansToRun[idx];
    console.log(`\n⚙️ [${idx + 1}/${plansToRun.length}] 正在补全并校验：${plan.stage}/${plan.genre} (${plan.expectedNos.length} 题/空)...`);

    const finalPerItem = new Map(plan.existingList.map(x => [x.no, { ...x }]));
    let aiTranslation = '';
    let aiVocabHandout = [];

    if (plan.missingAnsCount > 0 || plan.missingAnaCount > 0) {
      try {
        const aiRes = await solveMergedPassageViaAi({
          stage: plan.stage,
          genre: plan.genre,
          fullStem: plan.fullStem,
          expectedNos: plan.expectedNos,
          existingAnswers: plan.existingList.filter(x => x.answer).map(x => ({ no: x.no, answer: x.answer }))
        });
        const aiItems = aiRes.items || [];
        aiTranslation = aiRes.translation || '';
        aiVocabHandout = aiRes.vocabHandout || [];
        for (const ai of aiItems) {
          const noKey = String(ai.no || '').replace(/[^\d]/g, '');
          if (!noKey || !finalPerItem.has(noKey)) continue;
          const cur = finalPerItem.get(noKey);
          if (!cur.answer && ai.answer) cur.answer = String(ai.answer).trim();
          if (!cur.analysis && ai.analysis && isCleanUsableAnalysis(ai.analysis)) {
            cur.analysis = String(ai.analysis).trim();
          }
        }
        aiSolvedCount += 1;
      } catch (err) {
        console.warn(`   ⚠️ AI 补全失败：${err.message}`);
      }
    }

    const answerLines = [];
    const analysisLines = [];
    let incompleteSlot = false;
    for (const no of plan.expectedNos) {
      const rec = finalPerItem.get(String(no));
      if (!rec?.answer || !rec?.analysis) {
        incompleteSlot = true;
        break;
      }
      answerLines.push(`${no}. ${rec.answer}`);
      analysisLines.push(`【第${no}题/空】${rec.analysis}`);
    }

    if (incompleteSlot) {
      console.warn(`   ⏭️ 跳过上架：部分空位答案或独立解析仍不完整。`);
      gateRejectedCount += 1;
      continue;
    }

    const fullAnswer = answerLines.join('\n');
    const fullAnalysis = analysisLines.join('\n');

    const gate = validateQuestionQualityGate({
      stage: plan.stage,
      subjectKey: 'en',
      manualNodeId: plan.manualNodeId,
      questionType: plan.qType,
      stem: plan.fullStem,
      options: [],
      answer: fullAnswer,
      analysis: fullAnalysis,
      sourceFileName: plan.sourceFileName
    });

    if (!gate.ok) {
      console.warn(`   🛡️ 门禁拦截：${gate.reasons.join('；')}`);
      gateRejectedCount += 1;
      continue;
    }

    const qId = `qb_en_merged_${plan.fullHash.slice(-10)}`;
    const sSig = computeSemanticSignature(plan.fullStem);
    const enStudy = normalizeEnglishStudyPayload({
      translation: aiTranslation,
      deepAnalysis: fullAnalysis,
      vocab_handout: aiVocabHandout
    });
    const enStudyJson = (enStudy.translation || enStudy.vocabHandout.length) ? JSON.stringify(enStudy) : '';

    insertSqls.push(
      `INSERT OR REPLACE INTO question_bank (` +
      `q_id, stage, subject_key, manual_node_id, difficulty, question_type, ` +
      `stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url, en_study_json, ` +
      `text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status` +
      `) VALUES (` +
      `${sqlStr(qId)}, ${sqlStr(plan.stage)}, 'en', ${sqlStr(plan.manualNodeId)}, ${sqlStr(plan.difficulty)}, ${sqlStr(plan.qType)}, ` +
      `${sqlStr(plan.fullStem)}, '[]', ${sqlStr(fullAnswer)}, ${sqlStr(fullAnalysis)}, '', '', ${sqlStr(enStudyJson)}, ` +
      `${sqlStr(plan.fullHash)}, ${sqlStr(sSig)}, 0, NULL, ${sqlStr(`${plan.sourceFileName}（合并修复完整版）`)}, 'approved');`
    );
    console.log(`   ✅ 已生成完整套题 [${qId}]（${plan.expectedNos.length} 题/空，答案 ${fullAnswer.length} 字，解析 ${fullAnalysis.length} 字）`);
  }

  if (insertSqls.length) {
    let latestSize = sizeAfter;
    for (let i = 0; i < insertSqls.length; i += 10) {
      latestSize = runD1FileSql(insertSqls.slice(i, i + 10).join('\n')) || latestSize;
    }
    console.log(`\n🎉 合并上架完成：成功写入 ${insertSqls.length} 篇精品完整英语套题（review_status='approved'），AI 调用 ${aiSolvedCount} 次，拦截跳过 ${gateRejectedCount} 篇；D1 已用 ${(latestSize / 1024 / 1024).toFixed(2)} MB。`);
  } else {
    console.log(`\nℹ️ 无可写入的完整套题（拦截/跳过 ${gateRejectedCount} 篇）。`);
  }
}

main().catch(err => {
  console.error('❌ 合并脚本异常：', err?.message || err);
  process.exit(1);
});
