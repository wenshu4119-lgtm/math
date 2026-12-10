#!/usr/bin/env node
/**
 * 考点消灯 (mrxu.uk)
 * GPT 精切 JSON 题库自动匹配 5,010《过关手册》细分题型并安全入库流水线
 *
 * 用法：
 *   node import_gpt_json.mjs                  # 处理项目根目录 ./GPT精切题库/ 全部待入库 .json
 *   node import_gpt_json.mjs --dry-run        # 试跑：解析、查重与 5,010 节点匹配，不写入 D1 且不移动文件
 *   node import_gpt_json.mjs --file xx.json   # 仅处理指定 JSON 文件
 *   node import_gpt_json.mjs --geo-trial --file xx.json [--dry-run]  # 全卷质检并一次提交
 *   node import_gpt_json.mjs --self-test      # 运行内置高考新课标Ⅰ卷 + 武汉中考样本自测（不写库）
 */

import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import explanationFormat from './explanation-format.js';

import {
  retrieveTopKManualNodes,
  computeTextHash,
  computeSemanticSignature,
  computeSimilarityScore,
  cleanQuestionAnalysisForMatching,
  stripLeadingQuestionNo
} from './question-ingestor.mjs';
import { FULL_MANUAL_CATALOG, SUBJECT_ORDER } from './manual-catalog.mjs';
import {
  validateQuestionQualityGate,
  normalizeEnglishStudyPayload,
  normalizeHistoryStudyPayload,
  inspectEnglishListening
} from './question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DEFAULT_INBOX_DIR = path.join(__dirname, 'GPT精切题库');
const PROCESSED_SUBDIR = '已入库';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const ADMIN_ACCESS_CODE = process.env.MRXU_ADMIN_CODE || process.env.ADMIN_ACCESS_CODE || '';
const D1_DB_NAME = 'mingshi-planning-db';
const D1_LIMIT_BYTES = 5120 * 1024 * 1024;
const D1_CIRCUIT_BREAKER_BYTES = 4096 * 1024 * 1024; // 4 GB (4096 MB) = 5 GB (5120 MB) Paid 上限的 80%
const MAX_QUESTION_BYTES = 1980; // 严格控制普通单题体积 < 2 KB
const MAX_SENIOR_GEO_TEXT_BYTES = 10 * 1024;
const MAX_SENIOR_EN_TEXT_BYTES = 100 * 1024; // 100 KB (102400 B)：放宽高中英语整篇题组上限（严禁裁剪逐题解析与语篇精读内容）
const MAX_SENIOR_MATH_TEXT_BYTES = 48 * 1024; // 48 KB：容纳高中数学七维深度解析与高精度SVG矢量图
const { SENIOR_GEO_MODULES, SENIOR_GEO_HEADINGS, GEO_SCORING_HEADING, GEO_RELATED_HEADING, cleanStudentExplanation, splitExplanationMath } = explanationFormat;

const SUBJECT_CN_NAMES = {
  cn: '语文',
  math: '数学',
  en: '英语',
  phys: '物理',
  chem: '化学',
  politics: '道德与法治/政治',
  bio: '生物',
  hist: '历史',
  geo: '地理'
};

// ==================== CLI 参数解析 ====================
function parseArgs(argv) {
  const opts = {
    dir: DEFAULT_INBOX_DIR,
    file: '',
    dryRun: false,
    geoTrial: false,
    geoVerifiedSubset: false,
    selfTest: false,
    noAi: false
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--dry-run') opts.dryRun = true;
    else if (a === '--geo-trial') opts.geoTrial = true;
    else if (a === '--geo-verified-subset') opts.geoVerifiedSubset = true;
    else if (a === '--self-test') opts.selfTest = true;
    else if (a === '--no-ai') opts.noAi = true;
    else if (a === '--dir' && argv[i + 1]) {
      opts.dir = argv[++i];
    } else if (a === '--file' && argv[i + 1]) {
      opts.file = argv[++i];
    }
  }
  if (opts.geoVerifiedSubset && !opts.geoTrial) {
    throw new Error('--geo-verified-subset 仅用于带题目剔除清单的 --geo-trial 单卷导入');
  }
  if (opts.geoTrial && (!opts.file || opts.selfTest)) {
    throw new Error('--geo-trial 必须指定一个试卷 --file 文件');
  }
  if (opts.geoTrial && !argv.includes('--dir')) opts.dir = path.dirname(path.resolve(opts.file));
  return opts;
}

// ==================== 精确节点查找与学科/学段识别 ====================
function findExactManualNode(stage, subjectKey, nodeId) {
  const nodes = FULL_MANUAL_CATALOG?.[stage]?.[subjectKey]?.flatNodes || [];
  return nodes.find(n => n.nodeId === nodeId) || null;
}

function inferDifficultyLocal(stem, qType) {
  const s = String(stem || '');
  if (/压轴|恒成立|极值点偏移|存在性|最大值|最小值|动点|分类讨论|综合探究|（2）[\s\S]*（3）/.test(s)) {
    return '压轴';
  }
  if (/取值范围|若.*则|证明|讨论|变式|已知.*求|不等式|方程组|（1）[\s\S]*（2）/.test(s) || qType === '解答' || s.length > 72) {
    return '中等';
  }
  return '基础';
}

function normalizeDifficulty(rawDiff, stem, qType) {
  const s = String(rawDiff || '').trim();
  if (/^(基础|简单|容易|easy|1)$/i.test(s)) return '基础';
  if (/^(中等|中档|一般|medium|2)$/i.test(s)) return '中等';
  if (/^(压轴|困难|较难|拔高|培优|hard|3)$/i.test(s)) return '压轴';
  if (/压轴|难|培优/.test(s)) return '压轴';
  if (/中/.test(s)) return '中等';
  if (/基|易/.test(s)) return '基础';
  return inferDifficultyLocal(stem, qType);
}

function inferStageFromText(text) {
  const t = String(text || '');
  if (!t) return '';
  if (/junior|初中|中考|初一|初二|初三|七年级|八年级|九年级/i.test(t)) return 'junior';
  if (/senior|高中|高考|新课标|全国[甲乙ⅠⅡI]{1,2}卷|高一|高二|高三/i.test(t)) return 'senior';
  return '';
}

function detectStageAndGrade(q, meta, fileName) {
  // 1. 优先依据显式结构化字段（防止高中英语完形/阅读文本中出现 "junior high" 等词反向覆盖显式高中学段）
  const explicitQ = [
    q.stage,
    q.grade,
    q.gradeLabel,
    q.grade_label,
    q.examType
  ].filter(Boolean).join(' ');

  const explicitMeta = [
    meta.stage,
    meta.grade
  ].filter(Boolean).join(' ');

  const metaLevel = [
    explicitMeta,
    q.source,
    q.source_paper,
    meta.title,
    fileName
  ].filter(Boolean).join(' ');

  let stage = inferStageFromText(explicitQ) || inferStageFromText(explicitMeta);
  if (!stage) {
    const mHasJunior = /junior|初中|中考|初一|初二|初三|七年级|八年级|九年级/i.test(metaLevel);
    const mHasSenior = /senior|高中|高考|新课标|全国[甲乙ⅠⅡI]{1,2}卷|高一|高二|高三/i.test(metaLevel);
    if (mHasSenior && !mHasJunior) stage = 'senior';
    else if (mHasJunior && !mHasSenior) stage = 'junior';
    else if (/导数|极限|积分|圆锥曲线|椭圆|双曲线|离心率|渐近线|数列|空间向量|二项式|洛伦兹力|安培力|楞次定律|动量守恒|氧化还原|化学平衡/.test(`${q.stem || ''} ${q.analysis || ''}`)) {
      stage = 'senior';
    } else if (mHasJunior) {
      stage = 'junior';
    } else {
      stage = inferStageFromText(`${q.stem || ''} ${q.analysis || ''}`);
    }
  }
  if (!stage) stage = 'senior';

  const gradeSource = `${explicitQ} ${metaLevel}`;
  let gradeLabel = '';
  const gm = gradeSource.match(/(高三\/高考|九年级\/中考|高一|高二|高三|高考|初一|初二|初三|七年级|八年级|九年级|中考)/);
  if (gm) {
    const g = gm[1];
    if (g === '高考') gradeLabel = '高三/高考';
    else if (g === '中考') gradeLabel = '九年级/中考';
    else gradeLabel = g;
  }
  if (!gradeLabel) gradeLabel = stage === 'junior' ? '九年级/中考' : '高三/高考';
  return { stage, gradeLabel };
}

function detectSubjectKey(stage, q, meta, fileName, textForSignal) {
  const explicit = [
    q.subjectKey,
    q.subject_key,
    q.subject,
    meta.subjectKey,
    meta.subject_key,
    meta.subject,
    meta.title,
    fileName
  ].filter(Boolean).join(' ').toLowerCase();

  const directMap = [
    [/^(math|mathematics)$|\bmath\b|数学/, 'math'],
    [/^(phys|physics)$|\bphysics\b|物理/, 'phys'],
    [/^(chem|chemistry)$|\bchemistry\b|化学/, 'chem'],
    [/^(en|english)$|\benglish\b|英语/, 'en'],
    [/^(cn|chinese)$|\bchinese\b|语文/, 'cn'],
    [/^(bio|biology)$|\bbiology\b|生物/, 'bio'],
    [/^(politics|daofa)$|\bpolitics\b|道法|道德与法治|思想政治|政治/, 'politics'],
    [/^(hist|history)$|\bhistory\b|历史/, 'hist'],
    [/^(geo|geography)$|\bgeography\b|地理/, 'geo']
  ];

  for (const [re, key] of directMap) {
    if (re.test(explicit)) {
      if (FULL_MANUAL_CATALOG?.[stage]?.[key]) return key;
      if (FULL_MANUAL_CATALOG?.senior?.[key]) return key;
    }
  }

  const s = String(textForSignal || '');
  if (/\\frac|\\sqrt|\\odot|\\triangle|\\angle|\\int|\\vec|抛物线|函数|导数|数列|三角形|圆|方程|不等式/.test(s)) return 'math';
  if (/加速度|牛顿|洛伦兹力|安培力|滑动变阻器|欧姆定律|电阻|磁感应|电功率|浮力|压强|透镜/.test(s)) return 'phys';
  if (/化学方程式|摩尔|氧化还原|溶液中|离子|碳酸|氧气|催化剂|pH/.test(s)) return 'chem';
  if (/细胞|光合作用|呼吸作用|孟德尔|基因|染色体|稳态|反射弧|生态系统/.test(s)) return FULL_MANUAL_CATALOG?.[stage]?.bio ? 'bio' : 'cn';
  if (/经纬网|等高线|洋流|季风|气压带|地质|区位因素|气候类型/.test(s)) return FULL_MANUAL_CATALOG?.[stage]?.geo ? 'geo' : 'cn';
  if (/鸦片战争|辛亥革命|唐朝|宋朝|启蒙运动|工业革命|史料/.test(s)) return 'hist';
  if (/宪法|依法治国|矛盾|辩证法|社会主义|市场经济|人大代表/.test(s)) return 'politics';
  if (/reading|grammar|passage|\bchoose the best\b/i.test(s) && /[a-z]{4,}/i.test(s)) return 'en';
  if (/文言文|古诗|阅读下面的文字|修辞|病句|名著|作文/.test(s)) return 'cn';

  return FULL_MANUAL_CATALOG?.[stage]?.math ? 'math' : (SUBJECT_ORDER[stage]?.[0]?.key || 'math');
}

// ==================== 灵活解析各种 GPT 切题 JSON 格式 ====================
function stringifyRichField(val, sep = '\n') {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (typeof val === 'number' || typeof val === 'boolean') return String(val);
  if (Array.isArray(val)) {
    return val.map(v => stringifyRichField(v, ' ')).filter(Boolean).join(sep);
  }
  if (typeof val === 'object') {
    return Object.entries(val)
      .map(([k, v]) => `${k}: ${stringifyRichField(v, ' ')}`)
      .filter(Boolean)
      .join(sep);
  }
  return '';
}

function normalizeOptionsField(rawOpts) {
  if (!rawOpts) return [];
  if (Array.isArray(rawOpts)) {
    return rawOpts
      .map((item, idx) => {
        if (typeof item === 'string') return item.trim();
        if (item && typeof item === 'object') {
          const label = item.label || item.key || item.option || String.fromCharCode(65 + idx);
          const body = item.text || item.content || item.value || item.body || '';
          const t = String(body).trim();
          return /^[A-H][.．、:\s]/.test(t) ? t : `${label}. ${t}`;
        }
        return String(item || '').trim();
      })
      .filter(Boolean);
  }
  if (typeof rawOpts === 'object') {
    return Object.entries(rawOpts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => {
        const val = stringifyRichField(v, ' ').trim();
        return /^[A-H][.．、:\s]/.test(val) ? val : `${k.trim()}. ${val}`;
      })
      .filter(Boolean);
  }
  if (typeof rawOpts === 'string') {
    return rawOpts
      .split(/\n+/)
      .map(s => s.trim())
      .filter(Boolean);
  }
  return [];
}

function extractRawItemsList(parsed) {
  if (Array.isArray(parsed)) {
    return { items: parsed, meta: {} };
  }
  if (!parsed || typeof parsed !== 'object') {
    return { items: [], meta: {} };
  }

  const root = parsed.paper && typeof parsed.paper === 'object' ? parsed.paper : parsed;
  const meta = {
    title: root.title || root.paperTitle || root.paper_title || root.paperName || root.paper_name || root.name || root.source || parsed.title || '',
    stage: root.stage || parsed.stage || '',
    grade: root.grade || parsed.grade || '',
    subject: root.subject || root.subjectName || parsed.subject || '',
    subjectKey: root.subjectKey || root.subject_key || parsed.subjectKey || parsed.subject_key || ''
  };

  for (const key of ['questions', 'items', 'data', 'list', 'problems', 'records']) {
    if (Array.isArray(root[key])) {
      return { items: root[key], meta };
    }
  }

  if (Array.isArray(root.sections)) {
    const flattened = [];
    for (const sec of root.sections) {
      const secType = sec.type || sec.questionType || sec.title || '';
      const secScope = sec.scope || sec.topic || sec.title || '';
      for (const q of sec.questions || sec.items || []) {
        if (q && typeof q === 'object') {
          flattened.push({
            ...q,
            sectionType: q.questionType || q.question_type || q.type || secType,
            sectionScope: q.scope || secScope
          });
        }
      }
    }
    return { items: flattened, meta };
  }

  if (root.stem || root.stem_text || root.question_text || root.question || root.prompt || root.content) {
    return { items: [root], meta };
  }

  return { items: [], meta };
}

function balanceLatexDelimiters(text) {
  let s = String(text || '');
  // 保护转义的 \$ 不参与奇偶配对统计
  const masked = s.replace(/\\\$/g, '__');
  // 先去掉成对的 $$...$$ 再统计单 $
  const noDisplay = masked.replace(/\$\$/g, '__');
  const singleCount = (noDisplay.match(/\$/g) || []).length;
  if (singleCount % 2 === 1) {
    const lastIdx = s.lastIndexOf('$');
    if (lastIdx >= 0 && (lastIdx === 0 || s[lastIdx - 1] !== '\\')) {
      s = `${s.slice(0, lastIdx)}${s.slice(lastIdx + 1)}`;
    }
  }
  return s;
}

function trimTextMathSafe(text, maxBytes) {
  const s = String(text || '').trim();
  if (Buffer.byteLength(s, 'utf8') <= maxBytes) {
    return balanceLatexDelimiters(s);
  }
  if (maxBytes <= 12) return '';

  // 按换行或句号边界逐步裁切，保证不拆断 $...$ 公式块
  let cur = s;
  while (Buffer.byteLength(cur, 'utf8') > maxBytes && cur.length > 20) {
    const targetLen = Math.max(12, Math.floor(cur.length * (maxBytes / Buffer.byteLength(cur, 'utf8')) * 0.92));
    let cut = cur.slice(0, targetLen);
    // 若末尾落在未闭合的 $...$ 内部，回退到该 $ 之前
    const masked = cut.replace(/\\\$/g, '__').replace(/\$\$/g, '__');
    if (((masked.match(/\$/g) || []).length) % 2 === 1) {
      const openDollar = cut.lastIndexOf('$');
      if (openDollar > 10) cut = cut.slice(0, openDollar);
    }
    const niceSep = Math.max(cut.lastIndexOf('。'), cut.lastIndexOf('\n'), cut.lastIndexOf('；'));
    if (niceSep > targetLen * 0.55) {
      cut = cut.slice(0, niceSep + 1);
    }
    cur = `${cut.trimEnd()}…`;
    if (Buffer.byteLength(cur, 'utf8') <= maxBytes) break;
    cur = cut.slice(0, Math.max(10, cut.length - 20));
  }
  return balanceLatexDelimiters(cur);
}

function trimStemPreservingTail(stem, maxBytes) {
  const s = String(stem || '').trim();
  if (Buffer.byteLength(s, 'utf8') <= maxBytes) return balanceLatexDelimiters(s);
  if (s.length > 500 && maxBytes >= 360) {
    // 针对阅读理解/完形/语法填空共享长材料的题干，保留篇首背景 + 完整尾部设问
    const sep = '\n…（材料略）…\n';
    const sepBytes = Buffer.byteLength(sep, 'utf8');
    const budget = Math.max(120, maxBytes - sepBytes);
    const headBytes = Math.min(260, Math.floor(budget * 0.30));
    const tailBytes = Math.max(120, budget - headBytes - 12);
    const headPart = trimTextMathSafe(s, headBytes).replace(/…$/, '').trimEnd();
    // 从末尾截取 tailBytes 以内的完整内容
    let cutIdx = Math.max(0, s.length - Math.floor(tailBytes * 0.9));
    while (cutIdx < s.length && Buffer.byteLength(s.slice(cutIdx), 'utf8') > tailBytes) {
      cutIdx += Math.max(4, Math.floor((Buffer.byteLength(s.slice(cutIdx), 'utf8') - tailBytes) / 2));
    }
    // 尽量对齐到换行或句号之后
    const nl = s.indexOf('\n', cutIdx);
    if (nl > cutIdx && nl < s.length - 60) {
      cutIdx = nl + 1;
    }
    const candidate = balanceLatexDelimiters(`${headPart}${sep}${s.slice(cutIdx).trimStart()}`);
    if (Buffer.byteLength(candidate, 'utf8') <= maxBytes) {
      return candidate;
    }
  }
  return trimTextMathSafe(s, maxBytes);
}

function isSeniorGeography(q) {
  return q.stage === 'senior' && q.subjectKey === 'geo';
}

function isPublicR2ObjectUrl(value) {
  if (!URL.canParse(value)) return false;
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.username || url.password || url.port || url.pathname.endsWith('/')) return false;
  if (/^pub-[a-z0-9-]+\.r2\.dev$/i.test(url.hostname)) return true;

  // 自定义 R2 公网域名或映射路径由入库环境显式配置。
  const base = process.env.R2_PUBLIC_BASE_URL;
  if (!base) return false;
  const allowed = new URL(base);
  return url.origin === allowed.origin && url.pathname.startsWith(allowed.pathname.replace(/\/$/, '') + '/');
}

function seniorGeographyGateReasons(q, geoTrial) {
  const reasons = [];
  if (!q.stem) reasons.push('缺少题干 question_text');
  if ([q.stem, q.answer, q.analysis].some(text => text.includes('\0'))) reasons.push('题目文本包含不可入库的零字符');
  const chars = Array.from(q.analysis).length;
  const marked = splitExplanationMath(q.analysis).map(part => part.isMath ? ' '.repeat(part.text.length) : part.text).join('');
  const related = marked.includes(GEO_RELATED_HEADING);
  const seven = q.explanationVersion === '3' || (q.explanationVersion === undefined && related);
  if (q.explanationVersion !== undefined && !['2', '3'].includes(q.explanationVersion)) {
    reasons.push(`未知的高中地理解析版本 explanation_version=${q.explanationVersion}`);
  }
  if ((geoTrial || seven) && (chars < 800 || chars > 1200)) reasons.push(`每题解析须为 800–1200 字，本题 ${chars} 字`);
  else if (chars < 350) reasons.push(`explanation 共 ${chars} 字，至少需要 350 字`);
  const required = SENIOR_GEO_MODULES.map((headings, i) =>
    i === 3 && q.questionType !== '选择' ? [GEO_SCORING_HEADING] : headings);
  if (seven) required.push([GEO_RELATED_HEADING]);
  const missing = required.filter(headings => !headings.some(h => marked.includes(h)));
  if (missing.length) reasons.push(`explanation 缺少模块标签 ${missing.map(group => group[0]).join('、')}`);
  if (geoTrial || seven || related) {
    const headers = [...marked.matchAll(/【[^【】\r\n]+】/g)].filter(m => SENIOR_GEO_HEADINGS.includes(m[0]));
    if (headers.length !== required.length || headers.some((m, i) => !required[i].includes(m[0]))) {
      reasons.push(`解析须按该题型的${seven ? '七' : '六'}个模块依次展开`);
    } else if (headers.some((m, i) => {
      const body = q.analysis.slice(m.index + m[0].length, headers[i + 1]?.index);
      return seven ? !/[\p{L}\p{N}]/u.test(body) : !body.replace(/[\s*]/g, '');
    })) {
      reasons.push('解析有标题为空的模块');
    }
    if (seven && [...marked.matchAll(/^\s*(?:\*\*)?(【[^【】\r\n]+】)(?:\*\*)?[ \t]*$/gm)]
      .some(m => !SENIOR_GEO_HEADINGS.includes(m[1]))) reasons.push('七模块解析含未约定的独立模块标题');
  }
  const hasValidSvg = Boolean(
    q.diagramSvg &&
    q.diagramSvg.trim().startsWith('<svg') &&
    q.diagramSvg.trim().endsWith('</svg>') &&
    !/data:image\/[^;\s]+;base64,/i.test(q.diagramSvg)
  );
  if (geoTrial) {
    if (!q.hasImage && !hasValidSvg && /如图所示|如图[\d一二三四]|下图|图中|读图|图\s*\d+\s*(?:示意|为)/.test(q.stem)) reasons.push('题干引用原卷图片，须标记 has_image 并提供 R2 链接');
  }
  if (q.payloadBytes > MAX_SENIOR_GEO_TEXT_BYTES) {
    reasons.push(`单题文本 ${q.payloadBytes} 字节，超过 ${MAX_SENIOR_GEO_TEXT_BYTES} 字节上限`);
  }
  if (q.hasImage && !hasValidSvg && !isPublicR2ObjectUrl(q.imageUrl)) reasons.push('has_image 为 true 时必须提供有效的 R2 公开图片链接 image_url');
  return reasons;
}

async function verifyR2Image(q, webpOnly = false) {
  try {
    const response = await fetch(q.imageUrl, { method: 'HEAD', redirect: 'error', signal: AbortSignal.timeout(15000) });
    const mime = response.headers.get('content-type') || '';
    const validType = webpOnly ? /^image\/webp(?:;|$)/i.test(mime) : /^image\//i.test(mime);
    if (!response.ok || !validType || response.headers.get('content-length') === '0') {
      throw new Error(`HTTP ${response.status}，Content-Type=${mime || '缺失'}`);
    }
  } catch (err) {
    throw new Error(`#${q.seqLabel} R2 图片校验失败（${q.imageUrl}）：${err.message}`);
  }
}

function enforceQuestionSizeLimit(q) {
  if (isSeniorGeography(q)) {
    const textFields = [q.stem, JSON.stringify(q.options), q.answer, q.analysis, q.diagramSvg];
    const payloadBytes = textFields.reduce((sum, field) => sum + Buffer.byteLength(field, 'utf8'), 0);
    return { ...q, payloadBytes };
  }
  const fixedMetaBytes = 80;
  let stem = balanceLatexDelimiters(q.stem);
  let options = (q.options || []).map(o => balanceLatexDelimiters(o));
  let answer = balanceLatexDelimiters(q.answer);
  let analysis = balanceLatexDelimiters(q.analysis);
  let diagramSvg = String(q.diagramSvg || '').trim();
  const isSeniorMath = q.stage === 'senior' && q.subjectKey === 'math';
  const maxSvgBytes = q.subjectKey === 'en' ? 6144 : (isSeniorMath ? 16384 : 1200);
  if (!diagramSvg.startsWith('<svg') || Buffer.byteLength(diagramSvg, 'utf8') > maxSvgBytes) {
    diagramSvg = '';
  }

  // 高中英语整篇题组放宽至 100 KB；高中数学含七维深解与高精度 SVG 放宽至 48 KB；初中合并英语与高中历史六维深解放宽至 24 KB
  const ansMultiCount = (answer.match(/(?:^|\n|\s)\d{1,3}\s*[.．、:：]/g) || []).length;
  const hasEnStudy = q.subjectKey === 'en' && Boolean(q.enStudy?.translation || q.enStudy?.vocabHandout?.length);
  const hasHistStudy = q.subjectKey === 'hist' && Boolean(q.histStudy?.hasRichData);
  const hasMathStudy = isSeniorMath && Boolean(
    q.mathStudyJson ||
    q.mathStudy?.hasRichData ||
    q.mathStudy?.dim1_prerequisites ||
    q.mathStudy?.dim5_standardSolution ||
    q.mathStudy?.dim4_standardSolution ||
    q.mathStudy?.dim9_masterNote
  );
  const mathStudyJson = hasMathStudy && Buffer.byteLength(String(q.mathStudyJson || ''), 'utf8') <= MAX_SENIOR_MATH_TEXT_BYTES
    ? String(q.mathStudyJson || '')
    : '';
  const maxAllowedBytes = (q.stage === 'senior' && q.subjectKey === 'en')
    ? MAX_SENIOR_EN_TEXT_BYTES
    : (isSeniorMath && (hasMathStudy || diagramSvg))
      ? MAX_SENIOR_MATH_TEXT_BYTES
      : (((q.subjectKey === 'en' && (ansMultiCount >= 2 || hasEnStudy)) || (q.subjectKey === 'hist' && (hasHistStudy || q.questionType === '解答')))
          ? 24000
          : MAX_QUESTION_BYTES);

  const calcBytes = () =>
    fixedMetaBytes +
    Buffer.byteLength(stem, 'utf8') +
    Buffer.byteLength(JSON.stringify(options), 'utf8') +
    Buffer.byteLength(answer, 'utf8') +
    Buffer.byteLength(analysis, 'utf8') +
    Buffer.byteLength(diagramSvg, 'utf8');

  if (calcBytes() > maxAllowedBytes && diagramSvg) {
    // 若加轻量 SVG 后仍超限，优先瘦身解析；若仍超则移除 SVG 保全文本
    const availAna = maxAllowedBytes - (calcBytes() - Buffer.byteLength(analysis, 'utf8'));
    if (availAna >= 120) {
      analysis = trimTextMathSafe(analysis, availAna);
    } else {
      diagramSvg = '';
    }
  }

  let oversizeAnalysisTruncated = false;
  if (calcBytes() > maxAllowedBytes) {
    const availForAnalysis = maxAllowedBytes - (calcBytes() - Buffer.byteLength(analysis, 'utf8'));
    if (availForAnalysis >= 60) {
      analysis = trimTextMathSafe(analysis, availForAnalysis);
    } else {
      oversizeAnalysisTruncated = true;
    }
  }

  if (calcBytes() > maxAllowedBytes) {
    const availForAns = maxAllowedBytes - (calcBytes() - Buffer.byteLength(answer, 'utf8'));
    if (availForAns >= 40) {
      answer = trimTextMathSafe(answer, availForAns);
    }
  }

  if (calcBytes() > maxAllowedBytes) {
    const availForStem = maxAllowedBytes - (calcBytes() - Buffer.byteLength(stem, 'utf8'));
    if (availForStem >= 80) {
      stem = trimStemPreservingTail(stem, availForStem);
    }
  }

  return {
    ...q,
    stem,
    options,
    answer,
    analysis,
    diagramSvg,
    mathStudyJson: mathStudyJson || String(q.mathStudyJson || ''),
    oversizeAnalysisTruncated,
    payloadBytes: calcBytes()
  };
}

export function splitEmbeddedOptionsFromStem(stemText) {
  const s = String(stemText || '').trim();
  const matches = [...s.matchAll(/(?:^|\n|\s)A\s*[.．、]\s*/g)];
  if (!matches.length) return { stem: s, options: [] };
  for (let i = matches.length - 1; i >= 0; i--) {
    const m = matches[i];
    const optStart = m.index;
    if (optStart < 4) continue;
    const optBlock = s.slice(optStart).trim();
    // 排除听力/完形导语中的 "A、B、C 三个选项" / "A、B、C、D 四个选项"
    if (/^A\s*[、,，.]\s*B(?:\s*[、,，.]\s*C)?/i.test(optBlock)) continue;
    const rawParts = optBlock.split(/(?:^|\n|\s+)(?=[A-D]\s*[.．、]\s*)/);
    const optMatches = rawParts.map(o => o.replace(/\s+/g, ' ').trim()).filter(o => /^[A-D]\s*[.．、]/.test(o));
    if (optMatches.length < 3 || optMatches.length > 4) continue;
    const letters = optMatches.map(o => o[0]).join('');
    if (letters !== 'ABC' && letters !== 'ABCD') continue;
    if (optMatches.some(o => o.replace(/^[A-D]\s*[.．、]\s*/, '').length === 0 || o.length > 280)) continue;
    return {
      stem: s.slice(0, optStart).trim(),
      options: optMatches.slice(0, 4)
    };
  }
  return { stem: s, options: [] };
}

export function normalizeQuestionItem(raw, idx, meta, fileName, geoTrial = false) {
  const stemRaw = stringifyRichField(
    raw.stem ?? raw.stem_text ?? raw.question_text ?? raw.question ?? raw.prompt ?? raw.content ?? raw.text ?? raw.body ?? raw.title ?? ''
  );

  let stem = stripLeadingQuestionNo(stemRaw) || stemRaw.trim();
  const subs = raw.subQuestions || raw.sub_questions || raw.children;
  if (Array.isArray(subs) && subs.length) {
    const subLines = subs.map((s, si) => {
      const st = typeof s === 'string' ? s.trim() : stringifyRichField(s.stem || s.question || s.content || s.text || s, ' ').trim();
      return st ? `(${si + 1}) ${st}` : '';
    }).filter(Boolean);
    const subJoined = subLines.join('\n');
    if (subJoined && !stem.includes(subLines[0])) {
      stem = `${stem}\n${subJoined}`;
    }
  }

  let options = normalizeOptionsField(raw.options || raw.choices);
  const embedded = options.length ? null : splitEmbeddedOptionsFromStem(stem);
  const answer = stringifyRichField(
    raw.answer ?? raw.answer_text ?? raw.ans ?? raw.correctAnswer ?? raw.correct_answer ?? raw.reference_answer ?? raw.key ?? ''
  );

  let analysis = stringifyRichField(
    raw.analysis ?? raw.analysis_text ?? raw.explanation ?? raw.parse ?? raw.solution_steps ?? raw.steps ?? raw.solution ?? ''
  );

  const rawType = String(raw.questionType || raw.question_type || raw.type || raw.category || raw.sectionType || '').trim();

  const { stage: detectedStage, gradeLabel } = detectStageAndGrade(raw, meta, fileName);
  const scopeParts = [
    raw.topic_hint,
    raw.knowledgePoint,
    raw.knowledge_points,
    raw.knowledge,
    raw.topic,
    raw.topics,
    raw.tags,
    raw.chapter,
    raw.scope,
    raw.sectionScope,
    raw['考点'],
    raw['知识点']
  ].map(v => stringifyRichField(v, ' ')).filter(Boolean);
  const scope = scopeParts.join(' ');

  const signalText = `${embedded?.stem ?? stem} ${scope} ${analysis}`;
  const explicitSeniorGeo = String(raw.subject || meta.subject || '').trim() === '高中地理';
  let subjectKey = explicitSeniorGeo ? 'geo' : detectSubjectKey(detectedStage, raw, meta, fileName, signalText);
  let stage = explicitSeniorGeo ? 'senior' : detectedStage;
  if (!FULL_MANUAL_CATALOG?.[stage]?.[subjectKey]) {
    if (FULL_MANUAL_CATALOG?.senior?.[subjectKey]) {
      stage = 'senior';
    } else if (FULL_MANUAL_CATALOG?.junior?.[subjectKey]) {
      stage = 'junior';
    } else {
      subjectKey = 'math';
    }
  }

  const isGeo = subjectKey === 'geo';
  const declaredChoice = !/非选择/.test(rawType) && /单选|双选|多选|选择/.test(rawType);
  const task = stem.split('【题干】').at(-1);
  const multipart = (Array.isArray(subs) && subs.length > 1) || (/[(（]1[)）]/.test(task) && /[(（]2[)）]/.test(task));
  const answerIsChoice = /^(?:(?:正确)?(?:选项|答案)(?:为|是)?[：:]?\s*)?[A-H](?:[\s,，、和及]*[A-H])*(?:项)?[。.]?$/i.test(answer);
  const geoComposite = isGeo && !declaredChoice &&
    (/综合|解答|简答|问答|非选择|材料题|选做|作图/.test(rawType) || (multipart && !options.length && !answerIsChoice));
  // A comprehensive geography question may pose a multiple-choice subtask followed by other subtasks.
  // Extract options only when they belong to the entire question.
  if (embedded?.options.length && (!isGeo || (!geoComposite && !/填空/.test(rawType) && (declaredChoice || answerIsChoice)))) {
    stem = embedded.stem;
    options = embedded.options;
  }
  let questionType = '解答';
  if (geoComposite || (geoTrial && !options.length && /综合|解答|材料题|非选择/.test(rawType))) questionType = '解答';
  else if (/单选|多选|选择/.test(rawType) || options.length >= 2) questionType = '选择';
  else if (/填空/.test(rawType) || /_{3,}|\\underline|（\s*）\s*$/.test(stem)) questionType = '填空';
  else if (/阅读|完形|七选五|作文|写作|实验|简答|计算|证明|解答/.test(rawType)) {
    questionType = rawType.replace(/题$/, '').slice(0, 8) || '解答';
  }

  let requestedNode;
  const explanationVersion = raw.explanation_version == null ? undefined : String(raw.explanation_version).trim();
  if (isSeniorGeography({ stage, subjectKey })) {
    if (/综合题|非选择/.test(rawType)) questionType = '解答';
    // Legacy trial packages predate the version field. Preserve their accepted six-section text verbatim.
    const original = typeof raw.explanation === 'string' ? raw.explanation : '';
    const frozen = geoTrial && (explanationVersion === '2' ||
      (explanationVersion === undefined && !original.includes(GEO_RELATED_HEADING)));
    analysis = frozen ? original : cleanStudentExplanation(original);
    if (raw.manual_node_id) {
      requestedNode = findExactManualNode(stage, subjectKey, raw.manual_node_id);
      if (!requestedNode) {
        throw new Error(`第 ${idx + 1} 题的 manual_node_id 在高中地理《过关手册》中不存在：${raw.manual_node_id}`);
      }
    }
  } else if (!stemRaw) {
    return null;
  }

  const difficulty = normalizeDifficulty(raw.difficulty || raw.level, stem, questionType);
  const rawSeq = raw.seq ?? raw.no ?? raw.number ?? raw.qNo ?? raw.questionNumber ?? raw.question_number ?? raw.original_number;
  const seqLabel = rawSeq !== undefined && rawSeq !== null && String(rawSeq).trim()
    ? String(rawSeq).trim().replace(/^第|题$/g, '')
    : String(idx + 1);

  const imageUrl = String(raw.imageUrl || raw.image_url || '').trim();
  const diagramSvg = String(raw.diagramSvg || raw.diagram_svg || '').trim();
  // Preserve the official paper title as the identity for stable per-question IDs.
  const sourceTitle = String((geoTrial && raw.paper_title) || raw.source_paper || raw.source || raw.paperTitle || meta.title || path.basename(fileName, path.extname(fileName))).trim();
  const sourceFileName = geoTrial && raw.paper_title && raw.source
    ? path.win32.basename(String(raw.source).trim())
    : sourceTitle;
  const enStudy = subjectKey === 'en'
    ? normalizeEnglishStudyPayload({ ...raw, analysis })
    : { translation: '', deepAnalysis: '', vocabHandout: [] };
  const histStudy = (stage === 'senior' && subjectKey === 'hist')
    ? normalizeHistoryStudyPayload(raw)
    : { hasRichData: false };
  let mathStudy = raw.mathStudy || raw.math_study || raw.math_study_json || null;
  if (typeof mathStudy === 'string' && mathStudy.trim()) {
    try { mathStudy = JSON.parse(mathStudy); } catch (_) { mathStudy = null; }
  } else if (!mathStudy || typeof mathStudy !== 'object') {
    mathStudy = null;
  }

  const normalized = enforceQuestionSizeLimit({
    idx,
    seqLabel,
    stage,
    gradeLabel,
    subjectKey,
    subjectName: SUBJECT_CN_NAMES[subjectKey] || subjectKey,
    questionType,
    difficulty,
    stem,
    options,
    answer,
    analysis,
    enStudy,
    enStudyJson: subjectKey === 'en' && (enStudy.translation || enStudy.vocabHandout.length)
      ? JSON.stringify(enStudy)
      : '',
    histStudy,
    histStudyJson: stage === 'senior' && subjectKey === 'hist' && histStudy.hasRichData
      ? JSON.stringify(histStudy)
      : '',
    mathStudy,
    mathStudyJson: stage === 'senior' && subjectKey === 'math' && mathStudy
      ? JSON.stringify(mathStudy)
      : '',
    scope,
    imageUrl,
    hasImage: raw.has_image === true || raw.hasImage === true,
    explanationVersion,
    diagramSvg,
    sourceFileName: sourceFileName || path.basename(fileName),
    sourceTitle,
    requestedNode,
    existingId: geoTrial ? raw.existing_q_id : undefined,
    existingHash: geoTrial ? raw.existing_text_hash : undefined
  });

  normalized.textHash = computeTextHash(normalized.stem);
  normalized.semanticSig = computeSemanticSignature(normalized.stem);
  const gate = validateQuestionQualityGate(
    {
      ...normalized,
      translation: enStudy.translation,
      vocab_handout: enStudy.vocabHandout,
      histStudy
    },
    { requireEnglishEnrichment: true, requireHistoryEnrichment: true }
  );
  const reasons = isSeniorGeography(normalized) ? [...seniorGeographyGateReasons(normalized, geoTrial), ...gate.reasons] : gate.reasons;
  if (reasons.length) {
    normalized._gateRejected = true;
    normalized._gateReasons = reasons;
  }
  return normalized;
}

// ==================== 5,010 节点双阶段精准匹配 ====================
let _aiQuotaExhausted = false;

function geographyMatchingStem(q) {
  if (!isSeniorGeography(q)) return q.stem;
  const question = q.stem.split('【题干】').at(-1).trim();
  const letters = new Set((q.answer || '').toUpperCase().match(/[A-H]/g) || []);
  const answer = q.questionType === '选择'
    ? q.options.filter(option => letters.has(option.trim()[0])).join(' ')
    : q.answer;
  // For a shared source, give the retriever and the AI the assessed skill before
  // the common passage and distractors. Keep the full original stem for storage.
  const material = question === q.stem ? '' : q.stem.split('【题干】')[0];
  return [q.scope, question, answer, material].filter(Boolean).join('\n');
}

async function matchManualNodesForQuestions(questions, useAi = true) {
  // 第一阶段：每道题独立抽取各自 Top-15《过关手册》细分题型候选
  const staged = questions.map((q, idx) => {
    const matchingStem = geographyMatchingStem(q);
    const candidates = q.requestedNode ? [q.requestedNode] : retrieveTopKManualNodes(
      q.stage,
      q.subjectKey,
      {
        stem: matchingStem,
        options: q.options,
        analysis: q.analysis,
        scope: q.scope,
        questionType: q.questionType
      },
      15
    );
    return { qIndex: idx, q, candidates, matchingStem };
  });

  const selectionMap = new Map();
  for (const item of staged) {
    if (item.candidates[0]) {
      selectionMap.set(item.qIndex, {
        node: item.candidates[0],
        method: item.q.requestedNode ? 'catalog_id' : 'top1_retrieval'
      });
    }
  }

  if (!useAi || _aiQuotaExhausted || !staged.length) {
    return staged.map(item => buildMatchedQuestion(item, selectionMap.get(item.qIndex)));
  }

  // 第二阶段：按 (stage, subjectKey) 分组调用云端 Workers AI 从每题各自 Top-15 中二次精选
  const groups = new Map();
  for (const item of staged) {
    if (item.q.requestedNode) continue;
    const gk = `${item.q.stage}::${item.q.subjectKey}`;
    if (!groups.has(gk)) groups.set(gk, []);
    groups.get(gk).push(item);
  }

  for (const [gk, groupItems] of groups.entries()) {
    const [stage, subjectKey] = gk.split('::');
    for (let start = 0; start < groupItems.length; start += 15) {
      const chunk = groupItems.slice(start, start + 15);
      const payload = {
        stage,
        subjectKey,
        questions: chunk.map(it => ({
          qId: String(it.qIndex),
          questionType: it.q.questionType,
          stem: !isSeniorGeography(it.q) && it.q.scope ? `[知识点: ${it.q.scope}] ${it.q.stem}` : it.matchingStem,
          options: it.q.options,
          analysis: it.q.analysis
        }))
      };

      try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 45000);
        const resp = await fetch(`${WORKER_ORIGIN}/api/v1/admin/match-nodes-ai`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Paper-Access-Code': ADMIN_ACCESS_CODE,
            'User-Agent': 'Mozilla/5.0 (compatible; MRXU-GPT-Ingestor/1.0)'
          },
          body: JSON.stringify(payload),
          signal: controller.signal
        });
        clearTimeout(timer);

        if (!resp.ok) {
          console.warn(`  [AI匹配警告] HTTP ${resp.status} (${gk})，本批次退回本地 Top-1 候选`);
          continue;
        }
        const data = await resp.json();
        if (data?.aiError) {
          console.warn(`  [AI提示] (${gk}) ${data.aiError}，使用本地 Top-1 候选精确匹配`);
          if (/4006|allocation|quota|limit/i.test(data.aiError)) {
            _aiQuotaExhausted = true;
            return staged.map(item => buildMatchedQuestion(item, selectionMap.get(item.qIndex)));
          }
        }
        const matches = Array.isArray(data?.matches) ? data.matches : [];
        for (let i = 0; i < matches.length; i++) {
          const m = matches[i];
          const item = chunk.find(x => String(x.qIndex) === String(m.qId)) || chunk[i];
          if (!item) continue;
          const verified = findExactManualNode(stage, subjectKey, m.manualNodeId);
          if (verified) {
            selectionMap.set(item.qIndex, {
              node: {
                nodeId: verified.nodeId,
                chapterTitle: verified.chapterTitle,
                title: verified.title,
                difficultyTag: verified.difficultyTag
              },
              method: m.method || 'ai_top15'
            });
          }
        }
      } catch (err) {
        console.warn(`  [AI匹配警告] 网络或超时 (${gk}): ${err.message}，退回本地 Top-1 候选`);
      }
    }
  }

  return staged.map(item => buildMatchedQuestion(item, selectionMap.get(item.qIndex)));
}

function buildMatchedQuestion(stagedItem, pickedWrap) {
  const { q, candidates } = stagedItem;
  const picked = pickedWrap?.node || candidates[0];
  const verified = picked ? findExactManualNode(q.stage, q.subjectKey, picked.nodeId) : null;
  const fallbackNode = verified || candidates[0] || (FULL_MANUAL_CATALOG?.[q.stage]?.[q.subjectKey]?.flatNodes?.[0] || null);
  return {
    ...q,
    manualNodeId: fallbackNode?.nodeId || `${q.stage}_${q.subjectKey}_c1_i1`,
    chapterTitle: fallbackNode?.chapterTitle || '',
    manualNodeTitle: fallbackNode?.title || '未匹配细分节点',
    matchMethod: pickedWrap?.method || 'top1_retrieval'
  };
}

// ==================== Cloudflare D1 工具函数 ====================
function parseWranglerJsonStdout(rawStdout) {
  const s = String(rawStdout || '').trim();
  try {
    return JSON.parse(s);
  } catch (_) {}
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '[') continue;
    try {
      return JSON.parse(s.slice(i));
    } catch (_) {}
  }
  const objIdx = s.indexOf('{');
  if (objIdx >= 0) {
    try {
      return JSON.parse(s.slice(objIdx));
    } catch (_) {}
  }
  throw new Error(`无法解析 Wrangler JSON 输出：${s.slice(0, 180)}`);
}

function findWranglerScript() {
  const scriptPath = ['node_modules', 'wrangler', 'bin', 'wrangler.js'];
  const configured = process.env.MRXU_WRANGLER_JS?.trim();
  const npmPrefix = process.env.APPDATA ? path.join(process.env.APPDATA, 'npm') : '';
  const locations = [__dirname, npmPrefix, path.resolve(path.dirname(process.execPath), '..', 'lib')];
  const candidates = configured ? [path.resolve(configured)] : locations.filter(Boolean).map(dir => path.join(dir, ...scriptPath));
  const script = candidates.find(candidate => fs.statSync(candidate, { throwIfNoEntry: false })?.isFile());
  if (!script) throw new Error('未找到 Wrangler，请在项目中或 npm 全局环境安装，或设置 MRXU_WRANGLER_JS。');
  return script;
}

export function runWranglerD1Sql(sqlText, opts = {}) {
  const wranglerScript = findWranglerScript();
  const useCommand = Boolean(opts.useCommand);
  if (useCommand) {
    const stdout = execFileSync(
      process.execPath,
      [wranglerScript, 'd1', 'execute', D1_DB_NAME, '--remote', '--command', sqlText, '--json'],
      { cwd: __dirname, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    );
    const parsed = parseWranglerJsonStdout(stdout);
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
    return {
      results: first?.results || [],
      sizeAfter: Number(last?.meta?.size_after || first?.meta?.size_after || 0)
    };
  }
  const tmpFile = path.join(os.tmpdir(), `mrxu_gpt_d1_${Date.now()}_${Math.random().toString(36).slice(2, 7)}.sql`);
  try {
    fs.writeFileSync(tmpFile, sqlText, 'utf8');
    const stdout = execFileSync(
      process.execPath,
      [wranglerScript, 'd1', 'execute', D1_DB_NAME, '--remote', '--file', tmpFile, '--json'],
      { cwd: __dirname, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }
    );
    const parsed = parseWranglerJsonStdout(stdout);
    const first = Array.isArray(parsed) ? parsed[0] : parsed;
    const last = Array.isArray(parsed) ? parsed[parsed.length - 1] : parsed;
    return {
      results: first?.results || [],
      sizeAfter: Number(last?.meta?.size_after || first?.meta?.size_after || 0)
    };
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
}

function sqlStr(val, preserveLineEndings = false) {
  if (val === null || val === undefined) return 'NULL';
  const clean = String(val).replace(/\0/g, '');
  const value = preserveLineEndings ? clean : clean.replace(/\r\n?/g, '\n');
  if (!value) return "''";
  const exprs = value.split(/([\r\n])/).filter(Boolean).map(part => {
    if (part === '\r') return 'char(13)';
    if (part === '\n') return 'char(10)';
    return `'${part.replace(/'/g, "''")}'`;
  });
  return balancedConcat(exprs);
}

function balancedConcat(exprs) {
  if (exprs.length === 1) return exprs[0];
  if (exprs.length <= 8) return exprs.join(' || ');
  const mid = Math.floor(exprs.length / 2);
  return `(${balancedConcat(exprs.slice(0, mid))} || ${balancedConcat(exprs.slice(mid))})`;
}

function loadExistingD1Pool(bucketKeys) {
  const { sizeAfter } = runWranglerD1Sql('SELECT COUNT(*) AS total FROM question_bank;', { useCommand: true });
  if (sizeAfter >= D1_CIRCUIT_BREAKER_BYTES) {
    throw new Error(`D1_CIRCUIT_BREAKER: 当前 D1 已用空间 ${(sizeAfter / 1024 / 1024).toFixed(2)} MB >= 4096 MB (4 GB) 安全阈值，已中止入库！`);
  }

  const pool = [];
  for (const bk of bucketKeys) {
    const [stage, subjectKey] = bk.split('::');
    // 必须使用 --command 查询，--file 在 wrangler D1 中只返回摘要统计而不返回行数据
    const sql = `SELECT q_id, stage, subject_key, stem_text, text_hash, source_file_name FROM question_bank WHERE stage = ${sqlStr(stage)} AND subject_key = ${sqlStr(subjectKey)} AND review_status != 'discarded';`;
    const { results } = runWranglerD1Sql(sql, { useCommand: true });
    for (const row of results) {
      if (!row || !row.q_id) continue;
      pool.push({
        qId: row.q_id,
        stage: row.stage,
        subjectKey: row.subject_key,
        stem: row.stem_text || '',
        textHash: row.text_hash || computeTextHash(row.stem_text || ''),
        sourceFileName: row.source_file_name || '',
        seqLabel: ''
      });
    }
  }
  return { pool, initialSizeBytes: sizeAfter };
}

function checkDedupAgainstPool(q, pool) {
  const sameBucket = pool.filter(r => r.stage === q.stage && r.subjectKey === q.subjectKey);
  let exactHit = sameBucket.find(r => r.textHash === q.textHash);
  let bestSim = exactHit ? 1.0 : 0;
  let bestHit = exactHit || null;

  const qTail = String(q.stem || '').slice(-140);

  if (!exactHit) {
    for (const ref of sameBucket) {
      // 同卷不同题号共享阅读/听力材料时，不跨题号误判为重复题或变式题
      if (ref.sourceFileName && q.sourceFileName && ref.sourceFileName === q.sourceFileName && ref.seqLabel && ref.seqLabel !== q.seqLabel) {
        continue;
      }
      const sim = computeSimilarityScore(q.stem, ref.stem);
      if (sim >= 0.995) {
        const refTail = String(ref.stem || '').slice(-140);
        const tailSim = computeSimilarityScore(qTail, refTail);
        if (tailSim < 0.94) continue;
      }
      if (sim > bestSim) {
        bestSim = sim;
        bestHit = ref;
      }
      if (sim >= 0.995) {
        exactHit = ref;
        break;
      }
    }
  }

  if (exactHit || bestSim >= 0.995) {
    return { status: 'exact_duplicate', isVariant: 0, variantOfId: bestHit?.qId || null, simPct: 100 };
  }
  if (bestSim >= 0.85 && bestHit) {
    return { status: 'variant', isVariant: 1, variantOfId: bestHit.qId, simPct: Math.round(bestSim * 100) };
  }
  return { status: 'clean', isVariant: 0, variantOfId: null, simPct: Math.round(bestSim * 100) };
}

function buildInsertStatement(q, qId, dedupRes, ignoreConflicts = true) {
  const exactText = isSeniorGeography(q);
  return (
    `INSERT${ignoreConflicts ? ' OR IGNORE' : ''} INTO question_bank (` +
    `q_id, stage, subject_key, manual_node_id, difficulty, question_type, ` +
    `stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url, en_study_json, hist_study_json, math_study_json, ` +
    `text_hash, semantic_sig, is_variant, variant_of_id, source_file_name, review_status` +
    `) VALUES (` +
    `${sqlStr(qId)}, ` +
    `${sqlStr(q.stage)}, ` +
    `${sqlStr(q.subjectKey)}, ` +
    `${sqlStr(q.manualNodeId)}, ` +
    `${sqlStr(q.difficulty)}, ` +
    `${sqlStr(q.questionType)}, ` +
    `${sqlStr(q.stem, exactText)}, ` +
    `${sqlStr(JSON.stringify(q.options || []))}, ` +
    `${sqlStr(q.answer, exactText)}, ` +
    `${sqlStr(q.analysis, exactText)}, ` +
    `${sqlStr(String(q.diagramSvg || ''))}, ` +
    `${sqlStr(q.imageUrl || '')}, ` +
    `${sqlStr(String(q.enStudyJson || ''))}, ` +
    `${sqlStr(String(q.histStudyJson || ''))}, ` +
    `${sqlStr(String(q.mathStudyJson || ''))}, ` +
    `${sqlStr(q.textHash)}, ` +
    `${sqlStr(q.semanticSig)}, ` +
    `${dedupRes.isVariant}, ` +
    `${dedupRes.variantOfId ? sqlStr(dedupRes.variantOfId) : 'NULL'}, ` +
    `${sqlStr(exactText ? q.sourceFileName || '' : String(q.sourceFileName || '').slice(0, 120))}, ` +
    `'unreviewed'` +
    `);`
  );
}

export function trialId(q) {
  return q.existingId || 'qb_geo_' + createHash('sha256')
    .update(JSON.stringify([q.sourceTitle, q.seqLabel])).digest('hex').slice(0, 32);
}

export function trialContent(q) {
  return {
    stem_text: q.stem, options_json: JSON.stringify(q.options), answer_text: q.answer,
    analysis_text: q.analysis, image_url: q.imageUrl, diagram_svg: q.diagramSvg,
    text_hash: q.textHash, semantic_sig: q.semanticSig
  };
}

function loadTrialRows(ids) {
  const { results } = runWranglerD1Sql(
    `SELECT * FROM question_bank WHERE q_id IN (${ids.map(id => sqlStr(id)).join(',')})`,
    { useCommand: true }
  );
  return new Map(results.map(row => [row.q_id, row]));
}

function verifyTrialPaper(questions, items, verifiedSubset) {
  if (!questions.length || questions.length !== items.length || !questions.every(isSeniorGeography) ||
      new Set(questions.map(q => q.sourceTitle)).size !== 1) {
    throw new Error('单套试运行只接受同一试卷的完整高中地理题目');
  }
  if (!verifiedSubset && (!questions.some(q => q.questionType === '选择') || !questions.some(q => q.questionType !== '选择'))) {
    throw new Error('单套试运行须同时包含选择题和综合题');
  }
  if (new Set(questions.map(q => q.seqLabel)).size !== questions.length ||
      new Set(questions.map(trialId)).size !== questions.length) {
    throw new Error('试卷里出现重复原题号或重复的现有 q_id');
  }
  for (const [index, question] of questions.entries()) {
    const raw = items[index];
    if (typeof raw.question_text === 'string' && Array.isArray(raw.options) && raw.options.length === 0 &&
        question.questionType !== '选择' && !(raw.subQuestions || raw.sub_questions || raw.children)?.length) {
      const source = stripLeadingQuestionNo(raw.question_text) || raw.question_text.trim();
      if (question.stem !== source || question.options.length !== 0) {
        throw new Error(`#${question.seqLabel} 非选择题的完整题干或顶层选项与源文件不一致`);
      }
    }
  }
  for (const q of questions) {
    if (Boolean(q.existingId) !== Boolean(q.existingHash)) {
      throw new Error(`#${q.seqLabel} 更新原题需同时提供 existing_q_id 和 existing_text_hash`);
    }
  }
}

function sameChoiceOptions(oldJson, options) {
  const normalize = s => s.normalize('NFKC').replace(/^[A-H]\s*[.、]\s*/i, '').replace(/[\s$]/g, '');
  const oldOptions = JSON.parse(oldJson);
  return oldOptions.length === options.length && oldOptions.every((opt, i) => normalize(opt) === normalize(options[i]));
}

async function runGeoTrial(file, pool, opts, processedDir) {
  const ids = file.questions.map(trialId);
  const oldRows = loadTrialRows(ids);
  const referencePool = pool.filter(q => !oldRows.has(q.qId));
  // 原位更新只替换原题内容；保留题目 ID、手册节点及学习笔记引用。
  for (const q of file.questions) {
    const old = oldRows.get(trialId(q));
    if (!old && !q.existingId) continue;
    if (!old || old.stage !== 'senior' || old.subject_key !== 'geo' ||
        ![q.sourceTitle, q.sourceFileName].includes(old.source_file_name) || old.question_type !== q.questionType) {
      throw new Error(`#${q.seqLabel} 现有记录的身份、卷名或题型不符`);
    }
    if (q.questionType === '选择' && (old.answer_text.trim() !== q.answer.trim() || !sameChoiceOptions(old.options_json, q.options))) {
      throw new Error(`#${q.seqLabel} 与现有记录的答案或选项顺序不符，请核对原题`);
    }
    const node = findExactManualNode(q.stage, q.subjectKey, old.manual_node_id);
    if (!node || (q.requestedNode && q.requestedNode.nodeId !== node.nodeId)) {
      throw new Error(`#${q.seqLabel} 现有手册节点不符`);
    }
    q.requestedNode = node;
  }

  const matched = await matchManualNodesForQuestions(file.questions, !opts.noAi);
  const nodeIds = [...new Set(matched.map(q => q.manualNodeId))];
  const {results: liveNodes} = runWranglerD1Sql(
    `SELECT node_id, title FROM manual_nodes WHERE stage='senior' AND subject_key='geo' AND node_level=3 AND node_id IN (${nodeIds.map(id => sqlStr(id)).join(',')})`,
    {useCommand: true}
  );
  const titles = new Map(liveNodes.map(node => [node.node_id, node.title]));
  for (const q of matched) {
    if (titles.get(q.manualNodeId) !== q.manualNodeTitle) {
      throw new Error(`#${q.seqLabel} 手册节点 ${q.manualNodeId} 与线上高中地理目录不一致`);
    }
  }
  const statements = [];
  let inserted = 0, updated = 0, alreadyPresent = 0;
  for (const q of matched) {
    const id = trialId(q), old = oldRows.get(id), content = trialContent(q);
    const dup = checkDedupAgainstPool(q, referencePool);
    if (dup.status === 'exact_duplicate') throw new Error(`#${q.seqLabel} 与 ${dup.variantOfId} 重复，整套中止`);
    referencePool.push({ qId: id, stage: q.stage, subjectKey: q.subjectKey, stem: q.stem,
      textHash: q.textHash, sourceFileName: q.sourceFileName, seqLabel: q.seqLabel });
    if (old && Object.entries(content).every(([key, value]) => old[key] === value)) {
      if (old.source_file_name !== q.sourceFileName) {
        statements.push(`UPDATE question_bank SET source_file_name=${sqlStr(q.sourceFileName)} WHERE q_id=${sqlStr(id)} AND stage='senior' AND subject_key='geo' AND source_file_name=${sqlStr(old.source_file_name)} AND text_hash=${sqlStr(old.text_hash)};`);
        statements.push(`SELECT json(CASE WHEN EXISTS (SELECT 1 FROM question_bank WHERE q_id=${sqlStr(id)} AND source_file_name=${sqlStr(q.sourceFileName)}) THEN 'true' ELSE 'concurrent source change' END);`);
        updated++;
        continue;
      }
      alreadyPresent++;
      continue;
    }
    if (old) {
      if (!q.existingId || old.text_hash !== q.existingHash) throw new Error(`#${q.seqLabel} 原题指纹不符，不能覆盖`);
      const fields = Object.keys(content);
      const identity = `q_id=${sqlStr(id)} AND stage='senior' AND subject_key='geo' AND manual_node_id=${sqlStr(old.manual_node_id)}`;
      const assignments = fields.map(f => `${f} = ${sqlStr(content[f], true)}`);
      assignments.push(`source_file_name = ${sqlStr(q.sourceFileName)}`);
      const unchanged = fields.map(f => `${f} IS ${sqlStr(old[f], true)}`).join(' AND ');
      statements.push(`UPDATE question_bank SET ${assignments.join(', ')} WHERE ${identity} AND source_file_name=${sqlStr(old.source_file_name)} AND ${unchanged};`);
      // A mismatched postcondition deliberately raises a JSON error, rolling back the entire file.
      // Check the persisted row directly; D1 need not reuse a connection for changes().
      statements.push(`SELECT json(CASE WHEN EXISTS (SELECT 1 FROM question_bank WHERE ${identity} AND ${assignments.join(' AND ')}) THEN 'true' ELSE 'concurrent trial update' END);`);
      updated++;
    } else {
      statements.push(buildInsertStatement(q, id, dup, false));
      inserted++;
    }
  }
  printQuestionAuditList(matched);
  if (!opts.dryRun) {
    // D1's file-import operation rolls back the whole file on failure. Do not chunk a trial paper.
    if (statements.length) runWranglerD1Sql(statements.join('\n'));
    const stored = loadTrialRows(ids);
    for (const q of matched) {
      const row = stored.get(trialId(q));
      if (!row || row.manual_node_id !== q.manualNodeId || row.source_file_name !== q.sourceFileName || !Object.entries(trialContent(q)).every(([k,v]) => row[k] === v)) {
        throw new Error(`#${q.seqLabel} 写后回读不符，保留待导文件以便核查`);
      }
    }
    archiveProcessedFile(file.filePath, processedDir, { reuseIdentical: true });
  }
  console.log(`单套${opts.dryRun ? '试跑' : '回读完成'}：共 ${matched.length} 道，新增 ${inserted}，原位更新 ${updated}，已一致 ${alreadyPresent}。`);
}

function archiveProcessedFile(srcFilePath, processedDir, { reuseIdentical = false } = {}) {
  fs.mkdirSync(processedDir, { recursive: true });
  const baseName = path.basename(srcFilePath);
  let destPath = path.join(processedDir, baseName);
  if (fs.existsSync(destPath)) {
    if (reuseIdentical && fs.readFileSync(destPath).equals(fs.readFileSync(srcFilePath))) {
      fs.unlinkSync(srcFilePath);
      return destPath;
    }
    const ext = path.extname(baseName);
    const stem = path.basename(baseName, ext);
    const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
    destPath = path.join(processedDir, `${stem}_${stamp}${ext}`);
  }
  try {
    fs.renameSync(srcFilePath, destPath);
  } catch (err) {
    if (err.code !== 'EXDEV') throw err;
    const temporary = path.join(processedDir, `.${baseName}.${process.pid}.${Date.now()}.tmp`);
    try {
      fs.copyFileSync(srcFilePath, temporary, fs.constants.COPYFILE_EXCL);
      fs.renameSync(temporary, destPath);
      fs.unlinkSync(srcFilePath);
    } finally {
      fs.rmSync(temporary, { force: true });
    }
  }
  return destPath;
}

function printQuestionAuditList(records) {
  console.log('\n📋 题型匹配与入库逐题验收清单：');
  for (const r of records) {
    const cleanStem = String(r.stem || '').replace(/\s+/g, ' ').trim();
    const stemPreview = cleanStem.length > 52 ? `${cleanStem.slice(0, 52)}...` : cleanStem;
    const chLabel = String(r.chapterTitle || '').replace(/^.*?[:：]\s*/, '').slice(0, 18) || r.chapterTitle;
    const nodeDesc = chLabel ? `${chLabel} · ${r.manualNodeTitle}` : r.manualNodeTitle;
    const statusTag = r.dedupStatus === 'exact_duplicate'
      ? '[一级去重跳过]'
      : (r.dedupStatus === 'variant' ? `[★变式:${r.simPct}%]` : `[${r.matchMethod}]`);
    console.log(
      `  【#${r.seqLabel} · ${r.gradeLabel} · ${r.subjectName} · ${nodeDesc}（${r.manualNodeId}） | 题干：${stemPreview}】 ${statusTag}`
    );
  }
}

// ==================== 内置自测（--self-test，覆盖高考新课标Ⅰ卷 & 武汉中考） ====================
async function runSelfTest(useAi) {
  console.log('🧪 运行内置自测：高考新课标Ⅰ卷 + 武汉中考真题（含 LaTeX 公式与详细解析，不写库）...');
  const samplePayload = {
    paperTitle: '近两年高考新课标Ⅰ卷与武汉中考真题自测集',
    questions: [
      {
        no: 1,
        grade: '高三/高考',
        subject: '数学',
        type: '解答',
        difficulty: '压轴',
        stem: '已知函数 $f(x) = \\ln \\frac{x}{2 - x} + ax + b(x - 1)^3$，若曲线 $y = f(x)$ 在点 $(1, f(1))$ 处的切线方程为 $y = 2x - 1$，求 $a, b$ 的值并讨论 $f(x)$ 的单调区间与极值。',
        answer: '$a = 1$，$b$ 决定三次项符号；具体分 $b \\ge 0$ 与 $b < 0$ 讨论单调性与极值。',
        analysis: '先求定义域 $(0, 2)$，求导得 $f\'(x) = \\frac{2}{x(2-x)} + a + 3b(x-1)^2$，由对称性及切线斜率 $f\'(1)=2$ 解出切点处参数，再通过导函数零点个数分类讨论单调递增递减区间与极值点。'
      },
      {
        no: 2,
        grade: '高三/高考',
        subject: '数学',
        type: '选择',
        difficulty: '中等',
        stem: '已知双曲线 $\\frac{x^2}{a^2} - \\frac{y^2}{b^2} = 1 (a > 0, b > 0)$ 的左、右焦点分别为 $F_1, F_2$，过 $F_2$ 的直线与双曲线右支交于 $A, B$ 两点，若 $\\triangle F_1AB$ 的周长为 $8a$，且渐近线方程为 $y = \\pm \\sqrt{3}x$，求弦长 $|AB|$ 与离心率 $e$。',
        options: ['A. $2$', 'B. $2a$', 'C. $e=2$', 'D. $4a$'],
        answer: 'C',
        analysis: '利用双曲线定义 $|AF_1|-|AF_2|=2a$，$|BF_1|-|BF_2|=2a$，结合渐近线斜率 $\\frac{b}{a}=\\sqrt{3}$ 求离心率 $e=\\sqrt{1+\\frac{b^2}{a^2}}=2$ 与焦点弦长。'
      },
      {
        no: 3,
        grade: '高三/高考',
        subject: '物理',
        type: '解答',
        difficulty: '压轴',
        stem: '如图所示，足够长的光滑平行金属导轨固定在倾角为 $\\theta$ 的斜面上，间距为 $L$，处于垂直斜面向上的匀强磁场 $B$ 中，质量为 $m$、电阻为 $R$ 的导体棒由静止释放，求导体棒运动的最大速度 $v_m$ 与某时刻的安培力冲量。',
        answer: '$v_m = \\frac{mgR\\sin\\theta}{B^2L^2}$',
        analysis: '导体棒切割磁感线产生感应电动势 $E=BLv$，回路感应电流 $I=\\frac{BLv}{R}$，当安培力 $F_A = BIL = mg\\sin\\theta$ 时加速度为零达到最大速度。'
      },
      {
        no: 4,
        grade: '九年级/中考',
        subject: '数学',
        type: '解答',
        difficulty: '压轴',
        stem: '（武汉中考）抛物线 $y = x^2 - 2x - 3$ 与 $x$ 轴交于 $A, B$ 两点，与 $y$ 轴交于点 $C$，点 $P$ 是第四象限抛物线上的动点，当 $\\triangle PBC$ 的面积最大时，求点 $P$ 的坐标及最大面积。',
        answer: '$P\\left(\\frac{3}{2}, -\\frac{15}{4}\\right)$，最大面积为 $\\frac{27}{8}$。',
        analysis: '先求 $A(-1,0), B(3,0), C(0,-3)$，写出直线 $BC: y=x-3$，利用铅垂法设 $P(t, t^2-2t-3)$，通过铅垂高转化二次函数求面积最值。'
      },
      {
        no: 5,
        grade: '九年级/中考',
        subject: '数学',
        type: '解答',
        difficulty: '中等',
        stem: '（武汉中考）如图，$AB$ 是 $\\odot O$ 的直径，$C$ 为 $\\odot O$ 上一点，$CD$ 切 $\\odot O$ 于点 $C$，$AD \\perp CD$ 于 $D$，若 $AD=4$，$AB=5$，求证 $AC$ 平分 $\\angle DAB$ 并求 $CD$ 的长。',
        answer: '$CD = 2$',
        analysis: '连接 $OC$，由切线性质得 $OC \\perp CD$，结合 $AD \\perp CD$ 证得 $OC \\parallel AD$，进而得 $\\triangle ADC \\sim \\triangle ACB$，利用相似比与勾股定理求线段长度。'
      },
      {
        no: 6,
        grade: '高三/高考',
        subject: '历史',
        type: '选择',
        difficulty: '中等',
        stem: '1898年光绪帝颁布“明定国是”诏书，宣布变法维新，推行设学堂、废八股、兴实业等举措，这一运动在当时起到了思想启蒙作用。这反映了当时（  ）',
        options: ['A. 救亡图存成为时代潮流', 'B. 清政府已彻底放弃专制统治', 'C. 民主共和观念已深入人心', 'D. 实业救国取代了政治变革'],
        answer: 'A',
        analysis: '【时空与背景】19世纪末甲午战后民族危机空前严重时期；【人物/举措/影响】康有为、梁启超与光绪帝推动戊戌变法，开办学堂与维新举措起到思想启蒙与救亡图存作用；【关联时间线】承接1895年《马关条约》与公车上书，早于1901年《辛丑条约》及1911年辛亥革命；【人教版教材册次与课名】人教版统编高中历史《中外历史纲要（上）》第17课《挽救民族危亡的斗争》；【思路判定：时间推理】紧扣1898年维新变法节点排除1911年后才普遍确立的“民主共和”等选项。',
        histStudy: {
          reasoningType: '时间推理',
          thinkingSteps: {
            step1Clues: '抓题眼：显性时间“1898年”，制度/人物信号“光绪帝”“明定国是”“设学堂、废八股、兴实业”，指向戊戌维新运动。',
            step2Era: '联时代：19世纪末甲午战后帝国主义掀起瓜分狂潮，挽救民族危亡与近代化探索（救亡图存+思想启蒙）成为时代主题。',
            step3Options: '排干扰：A项契合戊戌变法“救亡图存”与思想启蒙本质；B项“彻底放弃”属绝对化表述且违背史实；C项“民主共和观念深入人心”是1911年辛亥革命后的影响（时间错位）；D项“取代政治变革”属偷换概念（维新本身即为政治制度与文化教育变革）。'
          },
          timeline: [
            { year: '1895年', event: '《马关条约》签订与“公车上书”', significance: '民族危机空前加深，维新思潮由书生清议转为政治运动' },
            { year: '1898年6月', event: '光绪帝颁布“明定国是”诏书', significance: '标志着“百日维新”正式启动，开启政治、经济、文教全面改革' },
            { year: '1898年9月', event: '戊戌政变与“戊戌六君子”就义', significance: '守旧势力反扑导致变法失败，但思想启蒙薪火未熄' },
            { year: '1901年', event: '《辛丑条约》签订与清末“新政”启动', significance: '客观上吸收了部分戊戌维新举措（如废八股、改学堂、兴实业）' },
            { year: '1911年', event: '辛亥革命爆发', significance: '从改良转向革命，推翻君主专制并传播民主共和理念' }
          ],
          coreOverview: {
            background: '甲午中日战争惨败后列强掀起瓜分中国狂潮，民族危机深重；民族资本主义初步发展，民族资产阶级维新派登上历史舞台。',
            figures: '光绪帝；康有为、梁启超、严复、谭嗣同等资产阶级维新派。',
            measures: '政治上准许官民上书言事、精简机构；经济上鼓励兴办实业；文教上废除八股文、改试策论、创办京师大学堂与新式学堂。',
            impact: '积极：是一次爱国救亡的政治运动和思想启蒙运动，冲击封建顽固观念，促进资产阶级思想传播与资本主义发展；局限：未能触动封建专制根本，脱离广大民众，在守旧势力反扑下迅速失败。'
          },
          textbookTrace: {
            book: '人教版统编高中历史《中外历史纲要（上）》',
            unit: '第五单元 晚清时期的内忧外患与救亡图存',
            lesson: '第17课《挽救民族危亡的斗争》',
            subheading: '戊戌维新运动',
            approxPage: '约第103页（以统编版教材为准）',
            quote: '戊戌维新运动对于推动中国民族资本主义的发展和新思想的传播，起到了积极作用，在一定程度上冲击了旧式官僚体制。'
          },
          stickyNotes: [
            { title: '易混辨析 · 戊戌变法 vs 清末新政', content: '二者虽均涉及废科举/八股、办新学堂、兴实业，但领导主体不同：戊戌变法是资产阶级维新派依托光绪帝自上而下的改良（1898年）；清末新政（1901年）是清廷统治危机下由慈禧太后主导的自救举措。' }
          ]
        }
      },
      {
        no: 7,
        grade: '高三/高考',
        subject: '英语',
        type: '选择',
        difficulty: '中等',
        stem: 'Scientists have taken effective measures to ________ the endangered wetland ecosystem from commercial development.',
        options: ['A. preserve', 'B. reserve', 'C. deserve', 'D. observe'],
        answer: 'A',
        translation: '题干译文：科学家们已采取有效措施，保护濒危的湿地生态系统免受商业开发的破坏。\n选项译文：A. preserve 保护，保存；B. reserve 预订，保留；C. deserve 值得，应得；D. observe 观察，遵守。',
        analysis: '本题考查动词词义与固定搭配辨析。句中 preserve ... from ... 为核心搭配，意为“保护……免受……侵害”，符合 endangered ecosystem（濒危生态系统）的语境；B reserve 表“预订房间/保留权利”，C deserve 表“值得”，D observe 表“观察/遵守”，均不符合句意，故选 A。',
        vocab_handout: [
          { word: 'preserve', phoneticPosMeaning: 'preserve /prɪˈzɜːv/ v. 保护，保存，维护', wordFamily: 'preservation n. 保护；preservative n. 防腐剂 / adj. 防腐的', synonyms: 'protect / conserve / safeguard', confusable: 'reserve v. 预订/保留；deserve v. 值得（前缀不同含义截然不同）' },
          { word: 'effective', phoneticPosMeaning: 'effective /ɪˈfektɪv/ adj. 有效的，产生预期效果的', wordFamily: 'effect n. 效果；effectively adv. 有效地；ineffective adj. 无效的', synonyms: 'efficient / productive / helpful', confusable: 'affect v. 影响；effort n. 努力（区分 effect 名词与 affect 动词）' },
          { word: 'measure', phoneticPosMeaning: 'measure /ˈmeʒə(r)/ n. 措施，方法 v. 测量', wordFamily: 'measurement n. 测量尺寸；measurable adj. 可测量的', synonyms: 'step / action / approach', confusable: 'treasure n. 珍宝 v. 珍惜（形近注意首字母与词根）' },
          { word: 'endangered', phoneticPosMeaning: 'endangered /ɪnˈdeɪndʒəd/ adj. 濒危的，面临灭绝危险的', wordFamily: 'danger n. 危险；dangerous adj. 危险的；endanger v. 危及', synonyms: 'threatened / at risk / vulnerable', confusable: 'dangerous adj. 具有危险性的；endangered 指自身处于危险中的' },
          { word: 'development', phoneticPosMeaning: 'development /dɪˈveləpmənt/ n. 发展，开发，研制', wordFamily: 'develop v. 发展；developing adj. 发展中的；developed adj. 发达的', synonyms: 'growth / progress / expansion', confusable: 'environment n. 环境（同属高考高频 -ment 名词）' }
        ]
      }
    ]
  };

  const { items, meta } = extractRawItemsList(samplePayload);
  const parsedItems = items.map((it, i) => normalizeQuestionItem(it, i, meta, 'self_test_gpt.json')).filter(Boolean);
  const normalized = parsedItems.filter(q => !q._gateRejected);
  const rejectedSample = parsedItems.filter(q => q._gateRejected);
  if (rejectedSample.length > 0 || normalized.length !== 7) {
    throw new Error(`自测合格样本误拦截：通过 ${normalized.length}/7，拦截 ${rejectedSample.map(r => r._gateReasons).join('; ')}`);
  }

  // 验证门禁必须拦截 9 类典型脏数据
  const badSamples = [
    { no: 91, grade: '高一', subject: '数学', type: '选择', stem: '已知集合 $A=\\{1,2\\}$，求 $A \\cap B$。', options: ['A. 1', 'B. 2', 'C. 3', 'D. 4'], answer: 'A', analysis: '同上' },
    { no: 92, grade: '高二', subject: '地理', type: '选择', stem: 'Read the passage carefully. The climate change affects local agriculture significantly across northern provinces during winter months.', options: ['A. true', 'B. false', 'C. maybe', 'D. none'], answer: 'A', analysis: 'English passage mistakenly tagged as geography.' },
    { no: 93, grade: '高三', subject: '英语', type: '填空', stem: 'Reading comprehension ___41___ test with ___42___ blanks inside this short sentence without pointer.', answer: 'A', analysis: '考查冠词用法与固定搭配。' },
    { no: 94, grade: '高三', subject: '历史', type: '选择', stem: '辛亥革命推翻了清王朝的统治，建立了中华民国。下列说法正确的是（  ）', options: ['A. a', 'B. b', 'C. c', 'D. d'], answer: 'A', analysis: '本题考查辛亥革命的历史意义与民主共和制度确立。' },
    { no: 95, grade: '高三', subject: '英语', type: '填空', stem: 'The national park ___41___ (visit) by millions last year. Visitors enjoy ___42___ (hike) and ___43___ (watch) wildlife here. 请写出第 43 空的正确答案。', answer: 'watching', analysis: '考查动名词作宾语，enjoy doing sth. 固定用法，后接并列动名词。' },
    { no: 96, grade: '高二', subject: '英语', type: '选择', stem: 'He ___ the prize because he worked hard every single day.', options: ['A. won', 'B. lost', 'C. missed', 'D. forgot'], answer: 'A', analysis: '本题考查动词辨析，句意同上，结合语境应选表示赢得奖项的动词。' },
    { no: 97, grade: '高一', subject: '英语', type: '选择', stem: '听下面一段对话，回答以下小题。What does the man plan to do this weekend?', options: ['A. Go hiking', 'B. Stay home', 'C. Visit a museum', 'D. See a film'], answer: 'A', analysis: '根据对话中男士提到的周末计划直接得出答案。' },
    { no: 98, grade: '高二', subject: '英语', type: '选择', stem: '阅读下列短文，从每题所给的A、B、C、D四个选项中选出最佳选项。One sunny morning, Tom walked into the old bookstore on Main Street and discovered a rare map.\n21. Where did Tom find the rare map?', options: ['A. At school', 'B. In an old bookstore', 'C. In a library', 'D. At home'], answer: 'B', analysis: '细节理解题，定位第一段 Tom walked into the old bookstore 可知答案。' },
    { no: 99, grade: '高二', subject: '英语', type: '选择', stem: 'Students are encouraged to take part in community service activities during summer holidays.', options: ['A. take part in', 'B. give up', 'C. put off', 'D. turn down'], answer: 'A', analysis: '考查动词短语辨析，take part in 意为“参加”，符合社区服务活动语境。' },
    { no: 100, grade: '高三', subject: '历史', type: '选择', stem: '唐朝中后期两税法实行“惟以资产为宗，不以丁身为本”的征税标准，取代了原有的租庸调制。这一变革（ ）', options: ['A. 减轻了政府对农民的人身控制', 'B. 彻底解决了土地兼并问题', 'C. 取消了所有杂税与徭役', 'D. 标志均田制正式确立'], answer: 'A', analysis: '【时空与背景】唐代中期；【人物/举措/影响】杨炎推行两税法；【关联时间线】780年；【人教版教材册次与课名】纲要上第7课；【思路判定：事件推理】A正确。' }
  ];
  for (let i = 0; i < badSamples.length; i++) {
    const res = normalizeQuestionItem(badSamples[i], i, meta, 'bad_gate_test.json');
    if (!res?._gateRejected) {
      throw new Error(`门禁漏检：脏数据样本 #${badSamples[i].no} 未被拦截！`);
    }
    console.log(`   🛡️ 门禁成功拦截样本 #${badSamples[i].no} -> ${res._gateReasons.join(' | ')}`);
  }

  const matched = await matchManualNodesForQuestions(normalized, useAi);
  printQuestionAuditList(matched);

  const uniqueNodes = new Set(matched.map(x => x.manualNodeId));
  const maxBytesSeen = Math.max(...matched.map(x => x.payloadBytes));
  console.log(`\n✅ 自测完成：共测试 ${matched.length} 道合格题（含完整译文+词汇微讲义英语样本）+ ${badSamples.length} 道门禁拦截题，分散命中 ${uniqueNodes.size} 个不同《过关手册》细分题型节点（最大单题体积 ${maxBytesSeen} B）。`);
  if (uniqueNodes.size < matched.length) {
    throw new Error(`自测失败：存在节点扎堆（${uniqueNodes.size}/${matched.length}）`);
  }
}

// ==================== 主入口 ====================
async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.selfTest) {
    await runSelfTest(!opts.noAi);
    return;
  }

  const inboxDir = path.resolve(opts.dir);
  const processedDir = path.join(inboxDir, PROCESSED_SUBDIR);
  fs.mkdirSync(inboxDir, { recursive: true });
  fs.mkdirSync(processedDir, { recursive: true });

  let targetFiles = [];
  if (opts.file) {
    const abs = path.resolve(opts.file);
    if (!fs.existsSync(abs)) {
      console.error(`❌ 找不到指定 JSON 文件：${abs}`);
      process.exit(1);
    }
    targetFiles = [abs];
  } else {
    targetFiles = fs.readdirSync(inboxDir, { withFileTypes: true })
      .filter(d => d.isFile() && d.name.toLowerCase().endsWith('.json'))
      .map(d => path.join(inboxDir, d.name))
      .sort();
  }

  if (!targetFiles.length) {
    console.log(`ℹ️ 文件夹 ${inboxDir} 暂无待入库的 .json 文件（已入库存档目录：${processedDir}）。`);
    return;
  }

  console.log(`📦 发现 ${targetFiles.length} 个待处理 GPT 精切 JSON 文件（模式：${opts.dryRun ? '试跑 Dry-Run，不写库不移动文件' : '正式匹配并写入云端 D1'}）`);

  const filePayloads = [];
  const bucketKeys = new Set();
  const requiredR2Images = new Map();
  for (const fp of targetFiles) {
    const rawText = fs.readFileSync(fp, 'utf8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(rawText);
    const { items, meta } = extractRawItemsList(parsed);
    const rawParsed = items
      .map((it, i) => normalizeQuestionItem(it, i, meta, fp, opts.geoTrial))
      .filter(Boolean);
    const rejectedGate = rawParsed.filter(q => q._gateRejected);
    if (rejectedGate.length) {
      console.warn(`   🛡️ [${path.basename(fp)}] 质量门禁拦截 ${rejectedGate.length} 道不合格题：`);
      for (const rq of rejectedGate.slice(0, 12)) {
        console.warn(`      - #${rq.seqLabel} (${rq.subjectName}): ${rq._gateReasons.join('；')}`);
      }
      if (rejectedGate.length > 12) {
        console.warn(`      ... 其余 ${rejectedGate.length - 12} 条均已拦截`);
      }
      const rejectedGeo = rejectedGate.find(isSeniorGeography);
      if (rejectedGeo) {
        throw new Error(`${path.basename(fp)} #${rejectedGeo.seqLabel} 高中地理质检失败：${rejectedGeo._gateReasons.join('；')}`);
      }
    }
    const normalized = rawParsed.filter(q => !q._gateRejected);
    if (opts.geoTrial) verifyTrialPaper(normalized, items, opts.geoVerifiedSubset);
    for (const q of normalized) {
      bucketKeys.add(`${q.stage}::${q.subjectKey}`);
      if (isSeniorGeography(q) && q.hasImage && q.imageUrl) requiredR2Images.set(q.imageUrl, q);
    }
    filePayloads.push({ filePath: fp, questions: normalized, rejectedCount: rejectedGate.length });
  }

  for (const q of requiredR2Images.values()) await verifyR2Image(q, opts.geoTrial);

  let pool = [];
  let currentDbBytes = 0;
  if (bucketKeys.size > 0) {
    console.log(`🔍 正在核查云端 D1 (${D1_DB_NAME}) 容量与对应科目的去重基准池...`);
    const poolInfo = loadExistingD1Pool([...bucketKeys]);
    pool = poolInfo.pool;
    currentDbBytes = poolInfo.initialSizeBytes;
    console.log(
      `   D1 当前已用 ${(currentDbBytes / 1024 / 1024).toFixed(2)} MB / 5120 MB (5 GB · 4096 MB 安全线），加载去重基准题 ${pool.length} 条。`
    );
  }

  if (opts.geoTrial) {
    await runGeoTrial(filePayloads[0], pool, opts, processedDir);
    return;
  }

  let totalInserted = 0;
  let totalVariants = 0;
  let totalSkippedDup = 0;
  const allAuditRecords = [];

  for (const fpObj of filePayloads) {
    const { filePath, questions } = fpObj;
    const baseName = path.basename(filePath);
    if (!questions.length) {
      console.warn(`⚠️ ${baseName} 未提取到有效题目，跳过。`);
      continue;
    }

    console.log(`\n⚙️ 正在处理：${baseName}（${questions.length} 题）...`);
    const matched = await matchManualNodesForQuestions(questions, !opts.noAi);
    const sqlStmts = [];
    let fileClean = 0;
    let fileVariant = 0;
    let fileDup = 0;

    for (let i = 0; i < matched.length; i++) {
      const q = matched[i];
      const dedupRes = checkDedupAgainstPool(q, pool);
      allAuditRecords.push({
        ...q,
        dedupStatus: dedupRes.status,
        simPct: dedupRes.simPct
      });

      if (dedupRes.status === 'exact_duplicate') {
        fileDup += 1;
        totalSkippedDup += 1;
        continue;
      }

      const qId = `qb_gpt_${Date.now().toString(36)}_${i}_${Math.random().toString(36).slice(2, 6)}`;
      sqlStmts.push(buildInsertStatement(q, qId, dedupRes));
      pool.push({
        qId,
        stage: q.stage,
        subjectKey: q.subjectKey,
        stem: q.stem,
        textHash: q.textHash,
        sourceFileName: q.sourceFileName || '',
        seqLabel: q.seqLabel || ''
      });

      if (dedupRes.status === 'variant') {
        fileVariant += 1;
        totalVariants += 1;
      } else {
        fileClean += 1;
      }
      totalInserted += 1;
    }

    if (!opts.dryRun) {
      for (let sIdx = 0; sIdx < sqlStmts.length; sIdx += 30) {
        const batch = sqlStmts.slice(sIdx, sIdx + 30);
        const { sizeAfter } = runWranglerD1Sql(batch.join('\n'));
        if (sizeAfter > 0) currentDbBytes = sizeAfter;
        if (currentDbBytes >= D1_CIRCUIT_BREAKER_BYTES) {
          throw new Error(`D1_CIRCUIT_BREAKER: 写入期间 D1 已用空间达到 ${(currentDbBytes / 1024 / 1024).toFixed(2)} MB >= 4096 MB (4 GB)，触发熔断保护！`);
        }
      }
      const archivedTo = archiveProcessedFile(filePath, processedDir);
      console.log(`   ✅ 已写入 ${fileClean + fileVariant} 题（标准题 ${fileClean} + 变式 ${fileVariant}，拦截重复 ${fileDup}），文件已移至 ${archivedTo}`);
    } else {
      console.log(`   🧪 [Dry-Run] 拟写入 ${fileClean + fileVariant} 题（标准题 ${fileClean} + 变式 ${fileVariant}，拟跳过重复 ${fileDup}），未写库未移动文件。`);
    }
  }

  printQuestionAuditList(allAuditRecords);
  console.log(
    `\n🎉 全部处理结束：${opts.dryRun ? '试跑预计入库' : '实际入库'} ${totalInserted} 题（其中变式题 ${totalVariants} 题），防重拦截 ${totalSkippedDup} 题，D1 当前已用 ${(currentDbBytes / 1024 / 1024).toFixed(2)} MB / 5120 MB (5 GB)。`
  );
}

if (process.argv[1] && path.resolve(process.argv[1]) === __filename) {
  main().catch(err => {
    console.error('❌ 导入流水线异常中止：', err?.message || err);
    process.exit(1);
  });
}
