#!/usr/bin/env node
/**
 * 铭师学习规划平台 (mrxu.uk)
 * 高中英语样板单卷（仅 1 套）：2025年高考英语试卷（全国Ⅰ卷 / 新课标I卷）
 *
 * 严格遵循：
 *   1. 全量过滤所有英语听力题（1~20），仅构建 9 组完整笔试大题（阅读A/B/C/D、七选五、完形填空15空、语法填空10空、应用文66、读后续写67）；
 *   2. 语篇严禁拆散：每道题保留完整英文原文 + 全部小题/选项，兼容前端固定分栏交互（.en-passage-split）；
 *   3. 调用 https://mrxu.uk/api/v1/english/generate-3d9m 生成【三大维度 · 九大子模块】（单篇 >= 1500 字）+ 全文地道译文 + 7~10 个 4 维核心词汇微讲义；
 *   4. 过 question-quality-gate.mjs 全部硬门禁与 25 KB 载荷上限，保存 JSON 样板并于 --execute 时写入远程 D1。
 *
 * 用法：
 *   node scripts/build_nmet_english_model_2025.mjs --dry-run
 *   node scripts/build_nmet_english_model_2025.mjs --execute
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { computeTextHash, computeSemanticSignature } from '../question-ingestor.mjs';
import {
  normalizeEnglishStudyPayload,
  inspectEnglishEnrichmentQuality,
  inspectSeniorEnglishTwoPartSixModules,
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const MAX_SENIOR_EN_BYTES = 100 * 1024; // 100 KB (102400 B)：高中英语整篇题组单条上限（严禁删减任何逐题精析或精读拓展）
const SOURCE_FILE = '2025年高考英语试卷（全国Ⅰ卷）（解析卷）.docx';
const PAPER_TITLE = '2025年普通高等学校招生全国统一考试（全国Ⅰ卷·英语）';
const ASSETS_DIR = 'C:\\Users\\Administrator\\.gemini\\antigravity\\brain\\f8baa45e-d44c-473c-9b52-6fc7001da8cd\\scratch\\nmet2025_assets';
const OUT_JSON_PATH = path.join(ROOT_DIR, 'output', 'exam-json', '2025年高考新课标I卷（全国I卷）_英语样板.json');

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

function parseWrittenLines() {
  const txtPath = path.join(ASSETS_DIR, 'written_paragraphs.txt');
  const raw = fs.readFileSync(txtPath, 'utf8');
  const map = new Map();
  for (const line of raw.split(/\r?\n/)) {
    const m = line.match(/^\[(\d+)\]\s*(.*)$/);
    if (m) map.set(Number(m[1]), m[2].trim());
  }
  return map;
}

function formatMcqBlock(lines, startId, endId) {
  const blocks = [];
  for (let i = startId; i <= endId; i++) {
    const s = lines.get(i) || '';
    if (!s) continue;
    // Split inline tab-separated options onto clean newlines so parseEnglishPassageGroup handles them crisply
    if (/^\d{1,2}\.\s+/.test(s) && /\t+B\.\s+/.test(s)) {
      blocks.push(s.replace(/\s*\t+\s*(?=[A-D]\.\s+)/g, '\n'));
    } else if (/^A\.\s+/.test(s) && /\t+B\.\s+/.test(s)) {
      blocks.push(s.replace(/\s*\t+\s*(?=[B-D]\.\s+)/g, '\n'));
    } else if (/^C\.\s+/.test(s) && /\t+D\.\s+/.test(s)) {
      blocks.push(s.replace(/\s*\t+\s*(?=[D]\.\s+)/g, '\n'));
    } else {
      blocks.push(s);
    }
  }
  return blocks.join('\n');
}

function buildAuthenticNineGroups() {
  const L = parseWrittenLines();
  const svgA = fs.readFileSync(path.join(ASSETS_DIR, 'passage_a.svg'), 'utf8').trim();

  // 1. Reading A (#21-23) with authentic FUTURE FUELS table text + Passage A SVG
  const futureFuelsBox = [
    'FUTURE FUELS',
    'PLANES — Synthetic hydrocarbons: The hardest sector to decarbonize is aviation. One long-term option for sustainable fuel for planes is to make hydrocarbons from recycled air.',
    'CARS — Batteries: Batteries are energy-efficient and electric cars can plug into existing systems and services. New solid-state batteries will take a car farther on a single charge.',
    'TRUCKS — Hydrogen fuel cells: Hydrogen fuel cells are a lighter choice than batteries for trucks, but making green hydrogen is expensive.',
    'TRAINS — Electricity: Some trains are already electrified through rails or wires; others can be made electric in pretty simple ways.',
    'SHIPS — Liquid ammonia: Liquid ammonia is easy to keep and transport, but it is hard to ignite (点燃) and requires an engine redesign.'
  ].join('\n');

  const group1Stem = [
    '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
    L.get(159), // Title
    L.get(160),
    L.get(161),
    futureFuelsBox,
    L.get(162),
    '',
    formatMcqBlock(L, 163, 169)
  ].join('\n');

  const group2Stem = [
    '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
    L.get(180), L.get(181), L.get(182), L.get(183),
    '',
    formatMcqBlock(L, 184, 194)
  ].join('\n');

  const group3Stem = [
    '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
    L.get(207), L.get(208), L.get(209), L.get(210), L.get(211),
    '',
    formatMcqBlock(L, 212, 223)
  ].join('\n');

  const group4Stem = [
    '阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
    L.get(236), L.get(237), L.get(238), L.get(239), L.get(240),
    '',
    formatMcqBlock(L, 241, 252)
  ].join('\n');

  // 5. 7-choose-5 (#36-40)
  const group5Stem = [
    '阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。',
    L.get(266), // An Unsung Hero
    L.get(267), L.get(268), L.get(269), L.get(270), L.get(271),
    '',
    ...[272, 273, 274, 275, 276, 277, 278].map(id => L.get(id))
  ].join('\n');

  // 6. Cloze (#41-55)
  const clozeOpts = [];
  for (let i = 300; i <= 314; i++) {
    clozeOpts.push(String(L.get(i) || '').replace(/\t+/g, '  '));
  }
  const group6Stem = [
    '阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。',
    L.get(295), L.get(296), L.get(297), L.get(298), L.get(299),
    '',
    ...clozeOpts
  ].join('\n');

  // 7. Grammar Fill (#56-65)
  const group7Stem = [
    '阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。',
    L.get(350), L.get(351), L.get(352), L.get(353), L.get(354), L.get(355)
  ].join('\n');

  // 8. Practical Writing (#66)
  const group8Stem = [
    L.get(387),
    L.get(388),
    L.get(389),
    L.get(390),
    L.get(391),
    L.get(392),
    L.get(393),
    L.get(394),
    '(此处作答正文，约80词)',
    L.get(396),
    L.get(397)
  ].join('\n');

  // 9. Continuation Writing (#67)
  const group9Stem = [
    L.get(419),
    L.get(420), L.get(421), L.get(422), L.get(423), L.get(424), L.get(425),
    L.get(426), L.get(427), L.get(428),
    `Paragraph 1: ${L.get(429)}`,
    `Paragraph 2: ${L.get(431)}`
  ].join('\n');

  const extractRef = (startId, endId) => {
    const out = [];
    for (let i = startId; i <= endId; i++) {
      if (L.get(i)) out.push(L.get(i));
    }
    return out.join('\n');
  };

  return [
    {
      originalNumber: '21-23',
      manualNodeId: 'senior_en_c36_i1',
      questionType: '选择',
      difficulty: '基础',
      topicHint: '阅读理解A篇·应用文(绿色交通燃料与图表情境)',
      stem: group1Stem,
      options: ['21. C', '22. C', '23. B'],
      answer: '21. C  22. C  23. B',
      diagramSvg: svgA,
      existingAnalysis: extractRef(171, 178)
    },
    {
      originalNumber: '24-27',
      manualNodeId: 'senior_en_c36_i2',
      questionType: '选择',
      difficulty: '中等',
      topicHint: '阅读理解B篇·记叙文(九年级写作课教学成长)',
      stem: group2Stem,
      options: ['24. D', '25. D', '26. B', '27. A'],
      answer: '24. D  25. D  26. B  27. A',
      diagramSvg: '',
      existingAnalysis: extractRef(196, 205)
    },
    {
      originalNumber: '28-31',
      manualNodeId: 'senior_en_c36_i4',
      questionType: '选择',
      difficulty: '中等',
      topicHint: '阅读理解C篇·议论文(城市街道功能与行人优先)',
      stem: group3Stem,
      options: ['28. C', '29. A', '30. B', '31. A'],
      answer: '28. C  29. A  30. B  31. A',
      diagramSvg: '',
      existingAnalysis: extractRef(225, 234)
    },
    {
      originalNumber: '32-35',
      manualNodeId: 'senior_en_c36_i3',
      questionType: '选择',
      difficulty: '压轴',
      topicHint: '阅读理解D篇·说明文(沸水沉淀碳酸钙除微塑料研究)',
      stem: group4Stem,
      options: ['32. C', '33. A', '34. B', '35. D'],
      answer: '32. C  33. A  34. B  35. D',
      diagramSvg: '',
      existingAnalysis: extractRef(254, 263)
    },
    {
      originalNumber: '36-40',
      manualNodeId: 'senior_en_c36_i5',
      questionType: '选择',
      difficulty: '中等',
      topicHint: '阅读理解七选五(大学咖啡馆微笑服务者)',
      stem: group5Stem,
      options: ['36. E', '37. D', '38. C', '39. F', '40. G'],
      answer: '36. E  37. D  38. C  39. F  40. G',
      diagramSvg: '',
      existingAnalysis: extractRef(280, 291)
    },
    {
      originalNumber: '41-55',
      manualNodeId: 'senior_en_c36_i6',
      questionType: '选择',
      difficulty: '中等',
      topicHint: '完形填空15空(售房搬家免费赠旧物收获快乐)',
      stem: group6Stem,
      options: ['41. C  42. D  43. A  44. C  45. B', '46. B  47. A  48. C  49. D  50. A', '51. B  52. C  53. D  54. A  55. B'],
      answer: '41-45 CDACB  46-50 BACDA  51-55 BCDAB',
      diagramSvg: '',
      existingAnalysis: extractRef(316, 347)
    },
    {
      originalNumber: '56-65',
      manualNodeId: 'senior_en_c36_i7',
      questionType: '填空',
      difficulty: '中等',
      topicHint: '语法填空10空(上海久事美术馆围棋主题艺术展)',
      stem: group7Stem,
      options: [],
      answer: '56. which  57. the  58. to present  59. guidance  60. are revealed  61. tries  62. by  63. strategic/strategical  64. and  65. digitally',
      diagramSvg: '',
      existingAnalysis: extractRef(363, 384)
    },
    {
      originalNumber: '66',
      manualNodeId: 'senior_en_c34_i2',
      questionType: '写作',
      difficulty: '中等',
      topicHint: '应用文写作(推荐校英文报新栏目书信邮件)',
      stem: group8Stem,
      options: [],
      answer: extractRef(399, 404),
      diagramSvg: '',
      existingAnalysis: extractRef(405, 417)
    },
    {
      originalNumber: '67',
      manualNodeId: 'senior_en_c34_i6',
      questionType: '写作',
      difficulty: '压轴',
      topicHint: '读后续写25分(带狗聚会生隙后兄弟理解与和解)',
      stem: group9Stem,
      options: [],
      answer: extractRef(434, 435),
      diagramSvg: '',
      existingAnalysis: extractRef(436, 452)
    }
  ];
}

async function generate3D9MViaWorker(group) {
  const resp = await fetch(`${WORKER_ORIGIN}/api/v1/english/generate-3d9m`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({
      sourceFileName: SOURCE_FILE,
      groupTitle: `${group.originalNumber} ${group.topicHint}`,
      manualNodeId: group.manualNodeId,
      questionType: group.questionType,
      stem: group.stem,
      options: group.options,
      answer: group.answer,
      existingAnalysis: group.existingAnalysis
    })
  });
  const rawText = await resp.text();
  let json = null;
  try { json = JSON.parse(rawText); } catch (_) {}
  return { ok: resp.ok, status: resp.status, json, rawText };
}

function sqlStr(val) {
  if (val === null || val === undefined) return 'NULL';
  const clean = String(val).replace(/\0/g, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return `'${clean.replace(/'/g, "''")}'`;
}

function runD1FileSql(sqlText) {
  const tmpFile = path.join(os.tmpdir(), `mrxu_en_model_${Date.now()}.sql`);
  try {
    fs.writeFileSync(tmpFile, sqlText, 'utf8');
    const stdout = execFileSync(
      process.execPath,
      [WRANGLER_JS, 'd1', 'execute', D1_DB_NAME, '--remote', '--file', tmpFile, '--json'],
      { cwd: ROOT_DIR, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    );
    const s = String(stdout || '').trim();
    const parsed = JSON.parse(s.slice(s.indexOf('[')));
    const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
    return Number(last?.meta?.size_after || 0);
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
}

async function main() {
  const execute = process.argv.includes('--execute');
  const groups = buildAuthenticNineGroups();
  console.log(`\n📘 [2025全国Ⅰ卷·英语样板单卷] 解析完成，共 ${groups.length} 组笔试题（听力已全部跳过）：`);
  for (const g of groups) {
    console.log(`   - 第 ${g.originalNumber} 题 [${g.manualNodeId}] (${g.questionType}/${g.difficulty}) | 题干 ${g.stem.length} 字 | 配图SVG ${g.diagramSvg.length}B`);
  }

  if (!execute) {
    console.log('\n📝 Dry-Run 结构预检完成；加 --execute 将调用线上 Workers AI 生成三大维度·九大子模块、过全部门禁并入库这 1 套样板卷。');
    return;
  }

  if (!ADMIN_ACCESS_CODE) {
    throw new Error('缺少 ADMIN_ACCESS_CODE（请在 .dev.vars 或 MRXU_ADMIN_CODE 中设置）');
  }

  const onlyArg = process.argv.find(a => a.startsWith('--only='));
  const onlySet = onlyArg
    ? new Set(onlyArg.slice(7).split(',').map(x => Number(x.trim())).filter(n => n >= 1))
    : null;
  const existingMap = new Map();
  if (onlySet && fs.existsSync(OUT_JSON_PATH)) {
    try {
      const prev = JSON.parse(fs.readFileSync(OUT_JSON_PATH, 'utf8'));
      for (const r of (Array.isArray(prev) ? prev : [])) {
        if (r?.original_number) existingMap.set(r.original_number, r);
      }
    } catch (_) {}
  }

  const finalRecords = [];
  for (let i = 0; i < groups.length; i++) {
    const g = groups[i];
    const prevRec = existingMap.get(g.originalNumber);
    let normStudy;
    if (onlySet && !onlySet.has(i + 1) && prevRec) {
      console.log(`\n♻️ [${i + 1}/${groups.length}] 复用已过门禁的【第 ${g.originalNumber} 题 ${g.topicHint}】并恢复完整 en_study...`);
      normStudy = normalizeEnglishStudyPayload({
        translation: prevRec.en_study?.translation || '',
        deepAnalysis: prevRec.en_study?.deepAnalysis || prevRec.explanation || '',
        vocabHandout: prevRec.en_study?.vocabHandout || []
      });
    } else {
      console.log(`\n⚙️ [${i + 1}/${groups.length}] 正在生成【第 ${g.originalNumber} 题 ${g.topicHint}】先逐题全析·后精读拓展（6大子模块 + 词汇表格 + 4维卡片）...`);
      const gen = await generate3D9MViaWorker(g);
      if (!gen.ok || !gen.json?.enStudy) {
        throw new Error(`第 ${g.originalNumber} 题 AI 生成失败 (HTTP ${gen.status}): ${gen.json?.message || gen.rawText?.slice(0, 220)}`);
      }
      normStudy = normalizeEnglishStudyPayload(gen.json.enStudy);
    }

    const gate3d9m = inspectSeniorEnglishTwoPartSixModules({
      stage: 'senior',
      subject_key: 'en',
      stem_text: g.stem,
      deep_analysis: normStudy.deepAnalysis
    }, { minChars: 2200 });

    const gateEnrich = inspectEnglishEnrichmentQuality({
      stage: 'senior',
      subject_key: 'en',
      stem_text: g.stem,
      enStudy: normStudy
    });

    const fullGate = validateQuestionQualityGate({
      stage: 'senior',
      subject_key: 'en',
      manual_node_id: g.manualNodeId,
      question_type: g.questionType,
      stem_text: g.stem,
      options: g.options,
      answer_text: g.answer,
      analysis_text: normStudy.deepAnalysis,
      en_study_json: JSON.stringify(normStudy)
    }, { requireEnglishEnrichment: true });

    const rowPayloadBytes = Buffer.byteLength(
      JSON.stringify([g.stem, g.options, g.answer, normStudy.deepAnalysis, normStudy]),
      'utf8'
    );

    if (!gate3d9m.pass || !gateEnrich.pass || !fullGate.ok) {
      throw new Error(`第 ${g.originalNumber} 题未通过质检门禁：${[...gate3d9m.reasons, ...gateEnrich.reasons, ...fullGate.reasons].join('；')}`);
    }
    if (rowPayloadBytes > MAX_SENIOR_EN_BYTES) {
      throw new Error(`第 ${g.originalNumber} 题载荷 ${rowPayloadBytes} B 超过上限 ${MAX_SENIOR_EN_BYTES} B`);
    }

    const textHash = computeTextHash(g.stem);
    const semanticSig = computeSemanticSignature(g.stem);
    const qId = `qb_en25_${String(i + 1).padStart(2, '0')}_${textHash.slice(0, 8)}`;

    console.log(`   ✅ 通过全部门禁：深解 ${gate3d9m.totalChars} 字 | 词汇卡片 ${normStudy.vocabHandout.length} 个 | 载荷 ${(rowPayloadBytes / 1024).toFixed(1)} KB`);
    finalRecords.push({
      q_id: qId,
      subject: '高中英语',
      stage: '高中',
      year: 2025,
      source: SOURCE_FILE,
      paper_title: PAPER_TITLE,
      original_number: g.originalNumber,
      question_type: g.questionType,
      difficulty: g.difficulty,
      topic_hint: g.topicHint,
      manual_node_id: g.manualNodeId,
      question_text: g.stem,
      options: g.options,
      answer: g.answer,
      explanation: normStudy.deepAnalysis,
      en_study: normStudy,
      diagram_svg: g.diagramSvg,
      text_hash: textHash,
      semantic_sig: semanticSig
    });
    fs.mkdirSync(path.dirname(OUT_JSON_PATH), { recursive: true });
    fs.writeFileSync(OUT_JSON_PATH, JSON.stringify(finalRecords, null, 2), 'utf8');
  }

  console.log(`\n📄 已保存样板全卷 JSON：${OUT_JSON_PATH}`);

  const sqlText = finalRecords.map(r => `INSERT OR REPLACE INTO question_bank (
  q_id, stage, subject_key, manual_node_id, difficulty, question_type,
  stem_text, options_json, answer_text, analysis_text, diagram_svg,
  en_study_json, text_hash, semantic_sig, is_variant, source_file_name, review_status
) VALUES (
  ${sqlStr(r.q_id)}, 'senior', 'en', ${sqlStr(r.manual_node_id)}, ${sqlStr(r.difficulty)}, ${sqlStr(r.question_type)},
  ${sqlStr(r.question_text)}, ${sqlStr(JSON.stringify(r.options))}, ${sqlStr(r.answer)}, ${sqlStr(r.explanation)}, ${sqlStr(r.diagram_svg)},
  ${sqlStr(JSON.stringify(r.en_study))}, ${sqlStr(r.text_hash)}, ${sqlStr(r.semantic_sig)}, 0, ${sqlStr(r.source)}, 'approved'
);`).join('\n');

  const sizeAfter = runD1FileSql(sqlText);
  console.log(`\n🎉 样板单卷 ${finalRecords.length} 组整篇大题已成功写入 D1（review_status='approved'）！D1 当前占用 ${(sizeAfter / 1024 / 1024).toFixed(2)} MB / 5120 MB。`);
}

main().catch(err => {
  console.error('❌ 构建/入库失败:', err);
  process.exit(1);
});
