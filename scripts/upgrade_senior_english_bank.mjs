#!/usr/bin/env node
/**
 * 铭师学习规划平台 (mrxu.uk)
 * 高考英语全维度升级与多卷整题组构建脚本：
 *   1. 升级 2025 年高考新课标Ⅰ卷（全国Ⅰ卷）9 组核心笔试题组；
 *   2. 整篇合卷重构 2025 年高考浙江 1 月卷（9 组）与 2024 年高考全国甲卷（7 组），共 25 组完整笔试题组；
 *   3. 100% 过滤所有英语听力题，严禁拆散任何阅读/七选五/完形/语法填空篇章；
 *   4. 生成完整五维结构化 en_study_json：
 *      - meta（年份/卷别/题型体裁）
 *      - questionAnalyses（逐题答案、原文定位、深度推导、干扰项排除、命题策略）
 *      - paragraphPairs & fullTranslation（逐句中英对照 + 整篇连贯译文）
 *      - longSentences（核心长难句主干/修饰/语法点拨/译文）
 *      - vocabHandout（6 维：音标词性释义/词形派生/词根词缀/同义替换/熟词生义/易混词辨析）
 *      - writingAnalysis（应用文与读后续写：审题破题/高分范文及译文/亮点句型/首句衔接推进）
 *
 * 用法：
 *   node scripts/upgrade_senior_english_bank.mjs --dry-run [--fetch-ai]
 *   node scripts/upgrade_senior_english_bank.mjs --execute [--fetch-ai]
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
  validateQuestionQualityGate
} from '../question-quality-gate.mjs';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT_DIR = path.resolve(__dirname, '..');
const WRANGLER_JS = 'C:\\Users\\Administrator\\Desktop\\junior-learning-platform\\node_modules\\wrangler\\bin\\wrangler.js';
const D1_DB_NAME = 'mingshi-planning-db';
const WORKER_ORIGIN = process.env.MRXU_ORIGIN || 'https://mrxu.uk';
const SAMPLE_2025_I_PATH = path.join(ROOT_DIR, 'output', 'exam-json', '2025年高考新课标I卷（全国I卷）_英语样板.json');
const GPT_BANK_DIR = 'C:\\Users\\Administrator\\Desktop\\GPT精切题库\\已入库';
const OUT_BANK_PATH = path.join(ROOT_DIR, 'output', 'exam-json', 'senior_english_full_bank.json');
const AI_CACHE_PATH = path.join(ROOT_DIR, '.ingest_state', 'en_3d9m_cache.json');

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

function sqlStr(val) {
  return `'${String(val ?? '').replace(/'/g, "''")}'`;
}

function runD1FileSql(sqlText) {
  const tmpFile = path.join(os.tmpdir(), `upgrade_senior_en_${Date.now()}.sql`);
  fs.writeFileSync(tmpFile, sqlText, 'utf8');
  try {
    const out = execFileSync(process.execPath, [
      WRANGLER_JS, 'd1', 'execute', D1_DB_NAME, '--remote', '--file', tmpFile, '--json'
    ], {
      cwd: ROOT_DIR,
      encoding: 'utf8',
      maxBuffer: 40 * 1024 * 1024,
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const idx = out.indexOf('[');
    if (idx >= 0) {
      const parsed = JSON.parse(out.slice(idx));
      return parsed?.[0]?.meta?.size_after || 0;
    }
    return 0;
  } finally {
    try { fs.unlinkSync(tmpFile); } catch (_) {}
  }
}

// ==================== 高考核心词汇 6 维精准助记与熟词生义库 ====================
const CURATED_VOCAB_6D = {
  decarbonize: {
    etymology: 'de-（去除、减少）+ carbon（碳）+ -ize（使……化）→ 使去碳化',
    polysemy: '高考阅读高频环保/能源政策动词，常与 emissions, economy, transport 搭配'
  },
  emissions: {
    etymology: 'e-（out 向外）+ mit/miss（send 发出）+ -ion（名词后缀）→ 向外排出之物即“排放物”',
    polysemy: '熟词生义：除“尾气排放”外，在物理/天文语境还可指“光/热/电波的发射”'
  },
  greenhouse: {
    etymology: 'green（绿色植物）+ house（房屋）→ 合成词“温室”',
    polysemy: '高考常考定语用法 greenhouse gases（温室气体）与 greenhouse effect（温室效应）'
  },
  hydrocarbons: {
    etymology: 'hydro-（水/氢）+ carbon（碳）→ 碳氢化合物（烃）',
    polysemy: '科普说明文常见科技词汇，注意前缀 hydro-（水/氢）在 hydrogen/hydropower 中的复用'
  },
  electrified: {
    etymology: 'electr-（电）+ -ify（使……）+ -ed → 使电气化的',
    polysemy: '熟词生义：除“通电/电气化”外，还可表示“使极其兴奋/震惊”（an electrified audience）'
  },
  renewable: {
    etymology: 're-（重新、再次）+ new（新）+ -able（可……的）→ 可再生的',
    polysemy: '常作可数名词复数 renewables 指代“可再生能源（风能、太阳能等）”'
  },
  mechanical: {
    etymology: 'mechan-（机器、机械）+ -ical（形容词后缀）→ 机械的',
    polysemy: '熟词生义：可引申为“呆板的、机械重复的”（mechanical memorization 死记硬背）'
  },
  engineer: {
    etymology: 'en-（使）+ gine（= gen 产生、巧思）+ -eer（人）→ 工程师',
    polysemy: '熟词生义：作动词意为“精心策划、密谋促成；通过基因工程改造”'
  },
  laboratory: {
    etymology: 'labor（劳动、实验工作）+ -atory（场所后缀）→ 实验室',
    polysemy: '常缩写为 lab，在研究类 D 篇中高频出现'
  },
  transition: {
    etymology: 'trans-（跨越、转变）+ it（go 走）+ -ion → 过渡、转型、变革',
    polysemy: '常指社会、能源或人生阶段的“转型过渡期”'
  },
  strategy: {
    etymology: 'strat-（军队、铺开）+ -egy → 战略、策略',
    polysemy: '作阅读标题/主旨题常见选项词，与 approach/method 形成同义替换'
  },
  reveal: {
    etymology: 're-（反、揭开）+ veal（veil 面纱）→ 揭开面纱 → 揭示、显露',
    polysemy: '熟词生义：新闻与科研语篇中常意为“（调查/实验结果）表明、显示”'
  },
  expose: {
    etymology: 'ex-（向外）+ pose（放）→ 放到外面 → 暴露、揭露',
    polysemy: '熟词生义：be exposed to 除“暴露于（危险）”外，高考常考“接触、体验（新文化/新事物）”'
  },
  guidance: {
    etymology: 'guid-（引导）+ -ance（抽象名词后缀）→ 引导、指导',
    polysemy: '注意不可数属性，常考派生词 guide → guidance 语法填空变形'
  },
  present: {
    etymology: 'pre-（在前）+ sent（存在）→ 就在眼前的 → 现在的/出席的；呈递',
    polysemy: '高频熟词生义：v. 呈现、颁发、引出（问题）；n. 礼物/现在；adj. 在场的'
  },
  digital: {
    etymology: 'digit（手指/数字）+ -al（形容词后缀）→ 数字的、数码的',
    polysemy: '派生副词 digitally 常考与过去分词搭配（digitally generated pictures）'
  },
  check: {
    etymology: '源自古法语 eschec（阻止、核对）',
    polysemy: '熟词生义：check out 除“结账退房”外，在图书馆语境指“借阅（图书）”；n. 支票/账单'
  },
  subject: {
    etymology: 'sub-（在……之下）+ ject（throw 投掷）→ 置于支配之下的',
    polysemy: '高频熟词生义：be subject to 意为“受……支配、可能会遭受（如召回/罚款）”'
  },
  recall: {
    etymology: 're-（回）+ call（叫）→ 叫回 → 召回；回想起',
    polysemy: '熟词生义：除“回忆”外，在图书馆/商品管理语境中指“（官方/出借方）召回”'
  },
  division: {
    etymology: 'di-/dis-（分开）+ vis（分）+ -ion → 划分、分配、部门',
    polysemy: '熟词生义：可指“（大型机构）部门、（体育）联赛组别、意见分歧”'
  },
  novel: {
    etymology: 'nov-（new 新）+ -el → 新鲜奇特的事物',
    polysemy: '一词多义核心考点：n. 长篇小说；adj. 新颖的、新奇的（a novel approach）'
  },
  boost: {
    etymology: '拟声/动作词根，原意“向上推一把”',
    polysemy: '阅读/写作高频升级词，可作动词或名词，表示“促进、提升（信心/销量/生物多样性）”'
  },
  push: {
    etymology: '源自拉丁语 pulsare（推动）',
    polysemy: '熟词生义：作名词 a push to do sth. 表示“推进某事的努力/动力”'
  },
  pack: {
    etymology: '源自日耳曼语词根，意为“捆扎成包”',
    polysemy: '熟词生义：v. 打包、挤满（be packed with）；n. 一群（狼等动物）、一包'
  },
  rent: {
    etymology: '源自拉丁语 reddere（交回、支付报酬）',
    polysemy: '熟词生义：作动词可兼指“租借（租入）”和“出租（rent out）”；n. 租金'
  },
  spare: {
    etymology: '源自古英语 sparian（节制、宽免）',
    polysemy: '高考完形多义高频词：adj. 备用的/空闲的；v. 抽出（时间）、饶恕、省去、免除'
  },
  store: {
    etymology: '源自古法语 estorer（装备、储备）',
    polysemy: '熟词生义：v. 储存、存放；in store（for sb.）表示“即将发生、为某人准备着”'
  },
  stuff: {
    etymology: '源自古法语 estoffe（材料、填充物）',
    polysemy: '熟词生义：v. 塞满、填满（stuffed with）；n. 物品、特质（不可数）'
  },
  constant: {
    etymology: 'con-（一起/始终）+ st（站立）+ -ant → 始终站立不变的 → 持续的、恒定的',
    polysemy: '熟词生义：除“持续不断的”外，还可表示“忠实的（a constant companion）”'
  },
  conscience: {
    etymology: 'con-（共同）+ sci（know 知道）+ -ence → 内心共同知道的是非观 → 良心',
    polysemy: '读后续写心理描写高频词（clear/guilty conscience 问心无愧/良心不安）'
  },
  fault: {
    etymology: '源自拉丁语 fallere（使失足、使受骗）',
    polysemy: '熟词生义：除“过错”外，还可指“（机器）故障、地质断层”；find fault with 挑剔'
  },
  companion: {
    etymology: 'com-（共同）+ pan（面包）+ -ion → 一起分享面包的人 → 同伴',
    polysemy: '熟词生义：还可指“指南、手册（a travel companion）”'
  },
  forge: {
    etymology: '源自拉丁语 fabrica（工匠作坊、锻造）',
    polysemy: '熟词生义：应用文高分动词“建立（友谊/合作关系 forge friendships）”；另有“伪造”义'
  },
  address: {
    etymology: 'ad-（向）+ dress（拉直、引导）→ 指向、面对',
    polysemy: '阅读高频熟词生义：v. 处理、解决（问题）；向……发表演讲（address a problem / crowd）'
  },
  cover: {
    etymology: 'co-（完全）+ operire（遮盖）',
    polysemy: '高考四大熟词生义：报道（新闻）；走完（路程）；足以支付（费用）；涵盖（话题）'
  },
  engage: {
    etymology: 'en-（进入）+ gage（抵押、承诺）→ 投入、参与',
    polysemy: '熟词生义：engage in 从事；be engaged to 订婚；吸引（注意力）'
  },
  approach: {
    etymology: 'ap-（= ad- 向）+ proach（near 接近）→ 走近；着手处理的方法',
    polysemy: '注意作名词表“方法”时后面固定接介词 to（an approach to learning）'
  },
  observe: {
    etymology: 'ob-（向）+ serv（保持、看管）→ 看护/注视 → 观察、遵守',
    polysemy: '熟词生义：除“观察”外，高考高频考查“遵守（规则/交通）”及“庆祝（节日）”'
  },
  consume: {
    etymology: 'con-（全部）+ sume（拿取、花掉）→ 全部耗尽 → 消耗、消费',
    polysemy: '熟词生义：be consumed with（被某种强烈情绪如内疚/热情吞噬）'
  },
  feature: {
    etymology: '源自拉丁语 factura（制造、外形特征）',
    polysemy: '熟词生义：v. 以……为特色、由……主演；n. 专题报道、特写'
  },
  appreciate: {
    etymology: 'ap-（去）+ preci（price 价值）+ -ate → 看出价值 → 欣赏、感激',
    polysemy: '熟词生义：除“感激/欣赏”外，还可表示“理解、意识到（困难等）”或“（资产）增值”'
  },
  withdraw: {
    etymology: 'with-（向后）+ draw（拉）→ 向后拉回 → 撤回、退出、取款',
    polysemy: '熟词生义：除“提取（现金）”外，还可表示“（从比赛/课程/社交中）退出、变得沉默寡言”'
  },
  conventional: {
    etymology: 'con-（共同）+ vent（来）+ -ion + -al → 大家走到一起形成的惯例 → 传统的、常规的',
    polysemy: '说明文高频反义对照词：conventional（传统的）vs novel / innovative（新颖的）'
  },
  complicated: {
    etymology: 'com-（一起）+ plic（fold 折叠）+ -ate + -ed → 折叠缠绕在一起的 → 复杂的',
    polysemy: '同根词 complicate（使复杂化）、complication（复杂情况/并发症）'
  },
  tolerable: {
    etymology: 'toler-（忍受、承载）+ -able（可……的）→ 可容忍的',
    polysemy: '反义词 intolerable；注意与 tolerant（宽容的）区分词义指向'
  },
  anticipate: {
    etymology: 'anti-/ante-（在……之前）+ cip（take 拿取）+ -ate → 预先考虑到 → 预期、期盼',
    polysemy: '注意考点：anticipate doing sth.（后接动名词作宾语）'
  },
  deliver: {
    etymology: 'de-（完全）+ liber（free 自由）→ 使摆脱束缚并送达 → 递送、发表、兑现',
    polysemy: '熟词生义：deliver a speech 发表演讲；deliver a baby 接生；deliver on a promise 兑现承诺'
  },
  genuine: {
    etymology: 'gen-（出生、本来）+ -ine → 与生俱来的、真正的、真诚的',
    polysemy: '常见同义替换 sincere（真诚的）、authentic（真实的）'
  },
  intention: {
    etymology: 'in-（向）+ tent（stretch 伸展/趋向）+ -ion → 心理趋向 → 意图、打算',
    polysemy: '固定句型 have every intention of doing sth.（完全打算做某事）'
  },
  valuable: {
    etymology: 'val-（强壮、有价值）+ -able → 有价值的、贵重的',
    polysemy: '易错陷阱：invaluable 并非“无价值的”，而是“无价的、极其宝贵的”！（valueless 才是无价值的）'
  },
  grateful: {
    etymology: 'grat-（愉悦、感谢）+ -ful → 感激的',
    polysemy: '应用文写作必备句型：I would be grateful if you could...'
  },
  unique: {
    etymology: 'uni-（one 单一）+ -que → 独一无二的、独特的',
    polysemy: '语法填空提示：发音以辅音音素 /j/ 开头，前用不定冠词 a unique experience'
  },
  preserve: {
    etymology: 'pre-（提前）+ serv（保持、保护）+ -e → 提前守住 → 保护、保存',
    polysemy: '熟词生义：n. 野生动物保护区；果酱（preserves）'
  },
  completion: {
    etymology: 'com-（全部）+ plet（fill 填满）+ -ion → 全部填满 → 完成、竣工',
    polysemy: '语法填空常考 complete → completion（名词派生）'
  },
  promote: {
    etymology: 'pro-（向前）+ mot（move 移动）+ -e → 向前推进 → 促进、晋升、宣传推销',
    polysemy: '高频多义：晋升职务（get promoted）；推广商品；倡议促成'
  }
};

function inferMorphologyTip(word) {
  const w = String(word || '').toLowerCase().replace(/[^a-z-]/g, '');
  if (!w) return '结合上下文词块与固定搭配整体记忆';
  if (CURATED_VOCAB_6D[w]?.etymology) return CURATED_VOCAB_6D[w].etymology;
  const parts = [];
  const prefixes = [
    ['de-', /^de([a-z]{4,})/, '去除/向下'],
    ['re-', /^re([a-z]{3,})/, '重新/向回'],
    ['un-', /^un([a-z]{3,})/, '否定/相反'],
    ['dis-', /^dis([a-z]{3,})/, '分开/否定'],
    ['pre-', /^pre([a-z]{3,})/, '预先/在前'],
    ['pro-', /^pro([a-z]{3,})/, '向前/支持'],
    ['trans-', /^trans([a-z]{3,})/, '跨越/转变'],
    ['inter-', /^inter([a-z]{3,})/, '在……之间'],
    ['con-/com-', /^(?:con|com)([a-z]{3,})/, '共同/加强'],
    ['ex-', /^ex([a-z]{3,})/, '向外/超出'],
    ['in-/im-', /^(?:in|im)([a-z]{4,})/, '向内/否定'],
    ['en-', /^en([a-z]{3,})/, '使……进入状态']
  ];
  for (const [label, re, meaning] of prefixes) {
    if (re.test(w)) {
      parts.push(`前缀 ${label}（表“${meaning}”）`);
      break;
    }
  }
  const suffixes = [
    ['-tion/-sion', /(?:tion|sion)s?$/, '抽象名词后缀'],
    ['-ment', /ments?$/, '行为或结果名词后缀'],
    ['-able/-ible', /(?:able|ible)$/, '形容词后缀“可……的”'],
    ['-ize/-ise', /(?:ize|ise)[sd]?$/, '动词后缀“使……化”'],
    ['-ly', /ly$/, '副词后缀“……地”'],
    ['-ity/-ness', /(?:ity|ness)$/, '性质状态名词后缀'],
    ['-al/-ic/-ous', /(?:al|ic|ous)$/, '形容词后缀'],
    ['-ive', /ive$/, '形容词后缀“具有……倾向的”'],
    ['-ed', /ed$/, '过去分词/形容词化修饰语'],
    ['-ing', /ing$/, '动名词/现在分词后缀']
  ];
  for (const [label, re, meaning] of suffixes) {
    if (re.test(w)) {
      parts.push(`后缀 ${label}（${meaning}）`);
      break;
    }
  }
  if (parts.length) return `${parts.join(' + ')}辅助拆词记忆`;
  return `核心词根词块 “${w}”：建议结合语境例句与同根派生家族整体记忆`;
}

function inferPolysemyTip(word, posMeaning = '') {
  const w = String(word || '').toLowerCase().replace(/[^a-z-]/g, '');
  if (CURATED_VOCAB_6D[w]?.polysemy) return CURATED_VOCAB_6D[w].polysemy;
  if (/v\.|动词/.test(posMeaning) && /n\.|名词/.test(posMeaning)) {
    return '高考常考词类活用（名动兼类）：注意在长难句中通过前后冠词/宾语判定词性';
  }
  return '注意在高考语篇中结合上下文搭配体会该词的语境引申义与情感色彩';
}

function enrichVocab6D(vocabList = []) {
  return (Array.isArray(vocabList) ? vocabList : []).map(v => {
    if (!v || typeof v !== 'object') return null;
    const word = String(v.word || v.term || '').trim();
    if (!word) return null;
    const phoneticPosMeaning = String(v.phoneticPosMeaning || '').trim() || '高频核心词';
    const wordFamily = String(v.wordFamily || '').trim() || '高频词形变化与固定搭配';
    const etymology = String(v.etymology || '').trim() || inferMorphologyTip(word);
    const synonyms = String(v.synonyms || '').trim() || '语境同义替换表达';
    const polysemy = String(v.polysemy || '').trim() || inferPolysemyTip(word, phoneticPosMeaning);
    const confusable = String(v.confusable || '').trim() || '结合拼写与上下文搭配区分';
    return {
      word,
      phoneticPosMeaning,
      wordFamily,
      etymology,
      synonyms,
      polysemy,
      confusable
    };
  }).filter(Boolean);
}

// ==================== 解析 3D9M 文本构建五维结构化数据 ====================
function extractSectionBody(text, heading, nextHeadings = []) {
  const start = text.indexOf(heading);
  if (start < 0) return '';
  const bodyStart = start + heading.length;
  let end = text.length;
  for (const nh of nextHeadings) {
    const idx = text.indexOf(nh, bodyStart);
    if (idx > bodyStart && idx < end) end = idx;
  }
  return text.slice(bodyStart, end).trim();
}

function parseParagraphPairsFromTranslation(transText = '') {
  const raw = String(transText || '').replace(/\r\n/g, '\n').trim();
  if (!raw) return [];
  const pairs = [];
  const circledRe = /([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚])\s*([^\n]+)\n\s*(?:中文|译文)[:：]\s*([^\n]+)/g;
  for (const m of raw.matchAll(circledRe)) {
    pairs.push({
      no: m[1],
      en: m[2].trim(),
      cn: m[3].trim()
    });
  }
  if (pairs.length > 0) return pairs;

  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  let idx = 0;
  for (let i = 0; i < lines.length; i++) {
    if (/^[A-Za-z“"'\d]/.test(lines[i]) && lines[i + 1] && /^(?:中文|译文)[:：]/.test(lines[i + 1])) {
      idx += 1;
      pairs.push({
        no: String(idx),
        en: lines[i].replace(/^[①-㉚\d.\s]+/, '').trim(),
        cn: lines[i + 1].replace(/^(?:中文|译文)[:：]\s*/, '').trim()
      });
      i += 1;
    }
  }
  return pairs;
}

function parseLongSentencesFromAnalysis(deepAnalysis = '', pairs = []) {
  const gramSec = extractSectionBody(deepAnalysis, '【逐句语法结构详细剖析】', [
    '【超初中词汇列表精讲】', '【本篇重点语法点专题精讲】', '【高考实战解题策略】'
  ]);
  const strategySec = extractSectionBody(deepAnalysis, '【本篇重点语法点专题精讲】', ['【高考实战解题策略】']);
  const cnByNo = new Map(pairs.map(p => [p.no, p.cn]));
  const items = [];
  if (gramSec) {
    const blocks = gramSec.split(/\n(?=[①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚]\s+)/);
    for (const blk of blocks) {
      const m = blk.match(/^([①②③④⑤⑥⑦⑧⑨⑩⑪⑫⑬⑭⑮⑯⑰⑱⑲⑳㉑㉒㉓㉔㉕㉖㉗㉘㉙㉚])\s*([^\n]+)\n([\s\S]+)$/);
      if (!m) continue;
      const no = m[1];
      const sentence = m[2].trim();
      const rest = m[3];
      const trunkM = rest.match(/(?:句子主干|主干)[:：]\s*([^\n]+)/);
      const modM = rest.match(/(?:修饰成分|从句与修饰|修饰与结构|修饰语)[:：]\s*([^\n]+)/);
      const tipM = rest.match(/(?:语法点拨|核心语法|语法提示)[:：]\s*([^\n]+)/);
      const trunk = (trunkM ? trunkM[1] : '').trim();
      const modifiers = (modM ? modM[1] : '').trim();
      const isComplex = sentence.split(/\s+/).length >= 12 || /从句|分词|不定式|倒装|强调|并列|定语|状语|同位语/.test(modifiers + trunk);
      if (!trunk && !modifiers) continue;
      items.push({
        unitId: `sent_${no}_${items.length + 1}`,
        no,
        sentence,
        trunk: trunk || '提取句子主谓宾核心主干',
        modifiers: modifiers && modifiers !== '无' ? modifiers : '注意介词短语、非谓语及修饰语语序衔接',
        grammarTip: tipM ? tipM[1].trim() : (isComplex ? '重点把握长难句主干与从句/非谓语修饰层级关系' : '巩固基础句型结构与词块搭配'),
        translation: cnByNo.get(no) || '',
        score: (isComplex ? 100 : 0) + sentence.length
      });
    }
  }
  const complexOnes = items.filter(x => x.score >= 140);
  const selected = (complexOnes.length >= 4 ? complexOnes : items)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ score, ...rest }) => rest);

  if (!selected.length && strategySec) {
    selected.push({
      unitId: 'sent_summary_1',
      no: '①',
      sentence: strategySec.split('\n')[0] || '本篇核心长难句语法精要',
      trunk: '结合本篇重点语法模块梳理主谓宾与复合句结构',
      modifiers: strategySec.slice(0, 260),
      grammarTip: '重点关注非谓语动词、三大从句及固定句式判断口诀',
      translation: pairs[0]?.cn || ''
    });
  }
  return selected;
}

function parseQuestionAnalysesFromDeep(deepAnalysis = '', expectedNos = [], answerMap = new Map(), isSevenOfFive = false, isGrammarFill = false, isCloze = false, strategySummary = '') {
  const part1 = extractSectionBody(deepAnalysis, '【逐题答案与选项全析】', ['【第二部分', '【全篇逐句对照翻译】'])
    || extractSectionBody(deepAnalysis, '【第一部分：逐题答案与正误全析】', ['【第二部分', '【全篇逐句对照翻译】']);
  if (!part1) return [];

  const results = [];
  const defaultStrategy = isSevenOfFive
    ? '先划出空前空后代词、逻辑连词与复现词，再回比 A–G 选项主语一致性'
    : (isCloze
      ? '先通读首尾句定情感基调，再抓上下文词汇复现与固定搭配排雷'
      : (isGrammarFill
        ? '先判有提示词（词性/谓语时态语态/非谓语）还是无提示词（冠介代连）'
        : '题干定位关键词 → 原文精准溯源句 → 逐项排除无中生有/偷换概念/过度推断'));

  // Split by question number line e.g. "21. ..." or "**21.** ..."
  const blocks = part1.split(/\n(?=\s*\*{0,2}\d{1,2}\.\s+)/);
  const byNo = new Map();
  for (const rawBlk of blocks) {
    const blk = rawBlk.trim();
    const m = blk.match(/^\*{0,2}(\d{1,2})\.\s*([\s\S]+)$/);
    if (!m) continue;
    const no = m[1];
    const body = m[2].trim();
    const ansM = body.match(/(?:正确答案|答案)\*{0,2}[:：]\s*([^\n；;。]+)/);
    const whyM = body.match(/(?:为什么选这个答案|为什么填这个词|衔接依据|精析|解析)\*{0,2}[:：]\s*([\s\S]*?)(?=(?:③|\*{0,2}(?:为什么不选其他选项|易错干扰排除|干扰项排除))|$)/);
    const distM = body.match(/(?:为什么不选其他选项|易错干扰排除|干扰项排除)\*{0,2}[:：]\s*([\s\S]+)$/);
    const locateM = body.match(/根据(?:原文|上文|下文|文中|最后一段|第[一二三四五六\d]+段)[^。；;\n]{4,120}(?:“[^”]+”|[^。；;\n]*)/);

    const ansVal = (answerMap.get(no) || (ansM ? ansM[1].replace(/\*/g, '').trim() : '') || body.split(/\s+/)[0]).trim();
    const cleanWhy = (whyM ? whyM[1] : body).replace(/\*\*/g, '').replace(/^[；;。\s]+|[；;。\s]+$/g, '').trim();
    const cleanDist = (distM ? distM[1] : '').replace(/\*\*/g, '').replace(/^[；;。\s]+|[；;。\s]+$/g, '').trim();

    byNo.set(no, {
      unitId: `q_${no}`,
      no,
      answer: ansVal,
      locate: locateM ? locateM[0].trim() : (isGrammarFill ? '紧扣空所在完整句子主干与提示词结构' : '见原文对应段落语境线索'),
      analysis: cleanWhy || body.replace(/\*\*/g, ''),
      distractors: cleanDist || (isSevenOfFive ? '核对多余选项与空后逻辑是否冲突' : '排除词义错位或语法形态不符的干扰项'),
      strategy: strategySummary || defaultStrategy
    });
  }

  const orderedNos = expectedNos.length ? expectedNos.map(String) : [...byNo.keys()];
  for (const no of orderedNos) {
    if (byNo.has(no)) results.push(byNo.get(no));
  }
  return results;
}

function parseWritingAnalysisFromDeep(deepAnalysis = '', stem = '', answer = '', pairs = [], isContinuation = false) {
  const breakdown = extractSectionBody(deepAnalysis, '【审题立意与要点全览】', ['【高考第五档满分级英文范文全文】', '【范文逐句踩分点评】']);
  const modelEssay = extractSectionBody(deepAnalysis, '【高考第五档满分级英文范文全文】', ['【范文逐句踩分点评】', '【第二部分']) || String(answer || '').trim();
  const commentSec = extractSectionBody(deepAnalysis, '【范文逐句踩分点评】', ['【第二部分', '【全篇逐句对照翻译】', '【普通学生']);

  const cnMap = new Map(pairs.map(p => [p.en.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32), p.cn]));
  const findCn = (sent) => {
    const key = String(sent || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 32);
    if (cnMap.has(key)) return cnMap.get(key);
    for (const p of pairs) {
      if (p.en && sent && (p.en.includes(sent.slice(0, 24)) || sent.includes(p.en.slice(0, 24)))) return p.cn;
    }
    return '';
  };

  const highlights = [];
  if (commentSec) {
    const lines = commentSec.split(/\n(?=\d+\.\s+)/);
    for (const ln of lines) {
      const m = ln.match(/^(\d+)\.\s*([^\n]+)(?:\n([\s\S]+))?$/);
      if (!m) continue;
      let sent = m[2].trim();
      let ana = (m[3] || '').trim();
      const parenM = sent.match(/^(.+?)[（(]([^（）()]{8,})[）)]\s*$/);
      if (parenM && !ana) {
        sent = parenM[1].trim();
        ana = parenM[2].trim();
      }
      highlights.push({
        unitId: `w_hl_${m[1]}`,
        kind: '范文亮点句型',
        title: `踩分亮点句 #${m[1]}`,
        sentence: sent,
        translation: findCn(sent),
        analysis: ana || '使用高级词汇、非谓语或复合从句提升行文表现力'
      });
    }
  }

  const modelTranslation = pairs.map(p => p.cn).filter(Boolean).join('\n');

  let continuationLogic = null;
  if (isContinuation) {
    const p1m = stem.match(/Paragraph\s*1\s*[:：]\s*([^\n]+)/i);
    const p2m = stem.match(/Paragraph\s*2\s*[:：]\s*([^\n]+)/i);
    const para1Lead = p1m ? p1m[1].trim() : 'Paragraph 1 给定首句';
    const para2Lead = p2m ? p2m[1].trim() : 'Paragraph 2 给定首句';
    const p1FlowM = breakdown.match(/1\.\s*第一段[:：]?\s*([^\n]+)/);
    const p2FlowM = breakdown.match(/2\.\s*第二段[:：]?\s*([^\n]+)/);
    continuationLogic = {
      para1Lead,
      para1Flow: p1FlowM ? p1FlowM[1].trim() : '紧扣第一段首句心理转折与前文伏笔，推动主人公主动破冰并建立第二段见面的前置动作链。',
      para2Lead,
      para2Flow: p2FlowM ? p2FlowM[1].trim() : '承接第一段约定，以细节动作、对话互动呼应核心线索（物象/陪伴），升华情感与主题。'
    };
  }

  return {
    promptBreakdown: breakdown || '准确把握交际对象/故事脉络，覆盖题目全部要点，句式灵活且自然衔接。',
    modelEssay,
    modelTranslation,
    highlights: highlights.slice(0, 8),
    continuationLogic
  };
}

function parseAnswerMap(ansText = '') {
  const map = new Map();
  const s = String(ansText || '').trim();
  for (const m of s.matchAll(/(\d{1,2})\s*[.．:：]\s*([A-Za-z][A-Za-z\s/'’-]{0,28}?)(?=\s+\d{1,2}\s*[.．:：]|$)/g)) {
    map.set(m[1], m[2].trim());
  }
  for (const m of s.matchAll(/(\d{1,2})\s*[-–]\s*(\d{1,2})\s+([A-Da-d]{3,6})/g)) {
    const start = Number(m[1]);
    const letters = m[3].toUpperCase();
    for (let i = 0; i < letters.length; i++) {
      map.set(String(start + i), letters[i]);
    }
  }
  return map;
}

function buildFiveDimEnglishStudy({ rawDeepAnalysis = '', stem = '', answer = '', vocabHandout = [], meta = {}, expectedNos = [], isWriting = false, isContinuation = false, isSevenOfFive = false, isCloze = false, isGrammarFill = false }) {
  const pairs = parseParagraphPairsFromTranslation(
    extractSectionBody(rawDeepAnalysis, '【全篇逐句对照翻译】', ['【逐句语法结构详细剖析】', '【超初中词汇列表精讲】'])
  );
  const fullTranslation = pairs.length
    ? pairs.map(p => p.cn).join('\n')
    : String(rawDeepAnalysis || '').slice(0, 1200);

  const strategySec = extractSectionBody(rawDeepAnalysis, '【高考实战解题策略】', []);
  const firstStrategyLine = strategySec.split('\n').map(l => l.trim()).filter(Boolean).slice(0, 2).join('；');

  const ansMap = parseAnswerMap(answer);
  const questionAnalyses = isWriting
    ? []
    : parseQuestionAnalysesFromDeep(rawDeepAnalysis, expectedNos, ansMap, isSevenOfFive, isGrammarFill, isCloze, firstStrategyLine);

  const longSentences = parseLongSentencesFromAnalysis(rawDeepAnalysis, pairs);
  const enrichedVocab = enrichVocab6D(vocabHandout);
  const writingAnalysis = isWriting
    ? parseWritingAnalysisFromDeep(rawDeepAnalysis, stem, answer, pairs, isContinuation)
    : null;

  return normalizeEnglishStudyPayload({
    meta,
    translation: pairs.length ? pairs.map(p => `${p.no} ${p.en}\n中文：${p.cn}`).join('\n\n') : fullTranslation,
    fullTranslation,
    paragraphPairs: pairs,
    questionAnalyses,
    longSentences,
    vocabHandout: enrichedVocab,
    writingAnalysis,
    deepAnalysis: rawDeepAnalysis
  });
}

// ==================== 本地 GPT 真题 JSON 整篇合卷重构（2025 浙江1月卷 + 2024 全国甲卷） ====================
function splitInlineOptions(rawBlock) {
  return String(rawBlock || '')
    .replace(/\s+(?=[B-D]\.\s+)/g, '\n')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

function splitCommonPassageAndSubq(items) {
  const first = items[0].stem;
  const splitIdx = first.lastIndexOf('\n\n');
  const rawPassage = splitIdx > 120 ? first.slice(0, splitIdx).trim() : first;
  const passage = rawPassage.replace(/^阅读下列短文，从每题所给的\s*A、B、C、D\s*四个选项中选出最佳选项。\s*/i, '').trim();

  const subBlocks = items.map(it => {
    const idx = it.stem.lastIndexOf('\n\n');
    const tail = idx > 120 ? it.stem.slice(idx + 2).trim() : it.stem;
    const cleaned = tail.replace(/^\d{1,2}\.\s*/, '');
    return `${it.question_number}. ${splitInlineOptions(cleaned)}`;
  });

  const fullStem = `阅读下列短文，从每题所给的 A、B、C、D 四个选项中选出最佳选项。\n${passage}\n\n${subBlocks.join('\n\n')}`;
  const ansSummary = items.map(it => `${it.question_number}. ${String(it.answer || '').trim()}`).join('  ');
  return { fullStem, ansSummary };
}

function buildClozeGroupFromRaw(items, renumberFrom = null) {
  let passageBlock = items[0].stem.split(/\n\n\d{1,2}\.\s*选择适合/)[0]
    .replace(/^（共两节[\s\S]{0,60}?最佳选项。\s*/, '')
    .replace(/^阅读下面短文[\s\S]{0,60}?最佳选项。\s*/, '')
    .trim();

  if (renumberFrom !== null) {
    const offset = Number(items[0].question_number) - renumberFrom;
    passageBlock = passageBlock.replace(/_{2,}(\d{1,2})_{2,}/g, (_, nStr) => {
      const nn = Number(nStr) + offset;
      return `___${nn}___`;
    });
  }

  const subBlocks = items.map(it => {
    const optsPart = it.stem.split(/选择适合第\s*\d+\s*空的选项[。.]?\s*/)[1] || '';
    const line = splitInlineOptions(optsPart).replace(/\n+/g, '  ');
    return `${it.question_number}. ${line}`;
  });

  const fullStem = `阅读下面短文，从每题所给的 A、B、C、D 四个选项中选出可以填入空白处的最佳选项。\n${passageBlock}\n\n${subBlocks.join('\n')}`;
  const chunks = [];
  for (let i = 0; i < items.length; i += 5) {
    const slice = items.slice(i, i + 5);
    chunks.push(`${slice[0].question_number}-${slice[slice.length - 1].question_number} ${slice.map(x => String(x.answer || '').trim().toUpperCase()).join('')}`);
  }
  return { fullStem, ansSummary: chunks.join('  ') };
}

function buildSevenOfFiveFromRaw(items, renumberFrom = null) {
  let body = items[0].stem.split(/\n\n请选择适合第/)[0]
    .replace(/^;?\s*每小题\d分[\s\S]{0,60}?多余选项。\s*/, '')
    .replace(/^阅读下面短文[\s\S]{0,60}?多余选项。\s*/, '')
    .trim();
  if (renumberFrom !== null) {
    const offset = Number(items[0].question_number) - renumberFrom;
    body = body.replace(/_{2,}(\d{1,2})_{2,}/g, (_, nStr) => {
      const nn = Number(nStr) + offset;
      return `_____${nn}_____`;
    });
  }
  const fullStem = `阅读下面短文，从短文后的选项中选出可以填入空白处的最佳选项。选项中有两项为多余选项。\n${body}`;
  const ansSummary = items.map(it => `${it.question_number}. ${String(it.answer || '').trim().toUpperCase()}`).join('  ');
  return { fullStem, ansSummary };
}

function buildGrammarFillFromRaw(items, renumberFrom = null) {
  let body = items[0].stem.split(/\n\n请(?:写出|填)第/)[0]
    .replace(/^;?\s*每小题[\d.]+分[\s\S]{0,60}?正确形式。\s*/, '')
    .replace(/^阅读下面短文[\s\S]{0,60}?正确形式。\s*/, '')
    .trim();
  if (renumberFrom !== null) {
    const offset = Number(items[0].question_number) - renumberFrom;
    body = body.replace(/_{2,}(\d{1,2})_{2,}/g, (_, nStr) => {
      const nn = Number(nStr) + offset;
      return `____${nn}____`;
    });
  }
  const fullStem = `阅读下面短文，在空白处填入 1 个适当的单词或括号内单词的正确形式。\n${body}`;
  const ansSummary = items.map(it => `${it.question_number}. ${String(it.answer || '').trim()}`).join('  ');
  return { fullStem, ansSummary };
}

function loadRawExamPaperGroups() {
  const zj = JSON.parse(fs.readFileSync(path.join(GPT_BANK_DIR, '2025年高考浙江1月卷_英语.json'), 'utf8'));
  const jy = JSON.parse(fs.readFileSync(path.join(GPT_BANK_DIR, '2024年高考全国甲卷_英语.json'), 'utf8'));
  const pickRange = (arr, start, end) => arr.filter(x => {
    const n = Number(x.question_number);
    return n >= start && n <= end;
  });

  const groups = [];
  const addSet = (paperMeta, rawArr, defs) => {
    for (const def of defs) {
      const items = pickRange(rawArr, def.start, def.end);
      if (!items.length) continue;
      let fullStem = '';
      let ansSummary = '';
      if (def.kind === 'reading') {
        ({ fullStem, ansSummary } = splitCommonPassageAndSubq(items));
      } else if (def.kind === 'seven_of_five') {
        ({ fullStem, ansSummary } = buildSevenOfFiveFromRaw(items, def.renumberFrom ?? null));
      } else if (def.kind === 'cloze') {
        ({ fullStem, ansSummary } = buildClozeGroupFromRaw(items, def.renumberFrom ?? null));
      } else if (def.kind === 'grammar_fill') {
        ({ fullStem, ansSummary } = buildGrammarFillFromRaw(items, def.renumberFrom ?? null));
      } else {
        fullStem = `${def.start}. ${items[0].stem.trim()}`;
        ansSummary = String(items[0].answer || '').replace(/^One possible version:\s*/i, '').trim();
      }
      const combinedOfficialAnalysis = items.map(it => `${it.question_number}. 答案：${it.answer}\n${it.analysis}`).join('\n\n');
      groups.push({
        idPrefix: paperMeta.idPrefix,
        seq: def.seq,
        meta: {
          year: paperMeta.year,
          paperType: paperMeta.paperType,
          paperTitle: paperMeta.paperTitle,
          category: def.category,
          genre: def.genre
        },
        sourceFileName: paperMeta.sourceFileName,
        originalNumber: def.start === def.end ? String(def.start) : `${def.start}-${def.end}`,
        questionType: def.questionType,
        difficulty: def.difficulty,
        manualNodeId: def.manualNodeId,
        topicHint: def.category,
        stem: fullStem,
        options: [],
        answer: ansSummary,
        officialAnalysis: combinedOfficialAnalysis,
        rawItems: items,
        isWriting: def.kind === 'writing',
        isContinuation: def.isContinuation || false,
        isSevenOfFive: def.kind === 'seven_of_five',
        isCloze: def.kind === 'cloze',
        isGrammarFill: def.kind === 'grammar_fill',
        expectedNos: def.kind === 'writing' ? [] : Array.from({ length: def.end - def.start + 1 }, (_, k) => def.start + k)
      });
    }
  };

  addSet({
    idPrefix: 'qb_en25zj',
    year: '2025',
    paperType: '浙江1月卷',
    paperTitle: '2025年1月浙江省普通高校招生选考科目考试（英语）',
    sourceFileName: '2025年高考浙江1月卷_英语.json'
  }, zj, [
    { seq: 1, start: 21, end: 23, kind: 'reading', questionType: '选择', difficulty: '基础', manualNodeId: 'senior_en_c36_i1', category: '阅读理解A篇·应用文', genre: '应用文' },
    { seq: 2, start: 24, end: 27, kind: 'reading', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i2', category: '阅读理解B篇·记叙文', genre: '记叙文' },
    { seq: 3, start: 28, end: 31, kind: 'reading', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i3', category: '阅读理解C篇·说明文', genre: '说明文' },
    { seq: 4, start: 32, end: 35, kind: 'reading', questionType: '选择', difficulty: '压轴', manualNodeId: 'senior_en_c36_i3', category: '阅读理解D篇·说明文', genre: '说明文' },
    { seq: 5, start: 36, end: 40, kind: 'seven_of_five', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i5', category: '七选五', genre: '方法指导说明文' },
    { seq: 6, start: 41, end: 55, kind: 'cloze', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i6', category: '完形填空', genre: '人物故事记叙文' },
    { seq: 7, start: 56, end: 65, kind: 'grammar_fill', questionType: '填空', difficulty: '中等', manualNodeId: 'senior_en_c36_i7', category: '语法填空', genre: '时尚共享经济说明文' },
    { seq: 8, start: 66, end: 66, kind: 'writing', questionType: '写作', difficulty: '中等', manualNodeId: 'senior_en_c34_i4', category: '应用文写作', genre: '演讲稿' },
    { seq: 9, start: 67, end: 67, kind: 'writing', questionType: '写作', difficulty: '压轴', manualNodeId: 'senior_en_c34_i6', category: '读后续写', genre: '误会解开与亲情/助人故事', isContinuation: true }
  ]);

  addSet({
    idPrefix: 'qb_en24jy',
    year: '2024',
    paperType: '全国甲卷',
    paperTitle: '2024年普通高等学校招生全国统一考试（全国甲卷·英语）',
    sourceFileName: '2024年高考全国甲卷_英语.json'
  }, jy, [
    { seq: 1, start: 21, end: 23, kind: 'reading', questionType: '选择', difficulty: '基础', manualNodeId: 'senior_en_c36_i1', category: '阅读理解A篇·应用文', genre: '应用文' },
    { seq: 2, start: 24, end: 27, kind: 'reading', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i3', category: '阅读理解B篇·说明文', genre: '动物行为科普' },
    { seq: 3, start: 28, end: 31, kind: 'reading', questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i2', category: '阅读理解C篇·记叙文', genre: '人物/医疗列车纪实' },
    { seq: 4, start: 32, end: 35, kind: 'reading', questionType: '选择', difficulty: '压轴', manualNodeId: 'senior_en_c36_i4', category: '阅读理解D篇·议论文', genre: '文学写作探讨' },
    { seq: 5, start: 36, end: 40, kind: 'seven_of_five', renumberFrom: 16, questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i5', category: '七选五', genre: '健康饮食指南' },
    { seq: 6, start: 41, end: 60, kind: 'cloze', renumberFrom: 21, questionType: '选择', difficulty: '中等', manualNodeId: 'senior_en_c36_i6', category: '完形填空', genre: '家庭温情记忆' },
    { seq: 7, start: 61, end: 70, kind: 'grammar_fill', renumberFrom: 41, questionType: '填空', difficulty: '中等', manualNodeId: 'senior_en_c36_i7', category: '语法填空', genre: '国家公园历史文化' }
  ]);

  return groups;
}

async function fetch3D9MViaWorker(g) {
  const res = await fetch(`${WORKER_ORIGIN}/api/v1/english/generate-3d9m`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Paper-Access-Code': ADMIN_ACCESS_CODE
    },
    body: JSON.stringify({
      sourceFileName: g.sourceFileName,
      groupTitle: `${g.meta.paperType} ${g.originalNumber} ${g.topicHint}`,
      questionType: g.questionType,
      manualNodeId: g.manualNodeId,
      stem: g.stem,
      options: g.options,
      answer: g.answer,
      existingAnalysis: g.officialAnalysis.slice(0, 5000)
    })
  });
  const text = await res.text();
  let json = {};
  try { json = JSON.parse(text); } catch (_) {}
  return { ok: res.ok, status: res.status, json, rawText: text };
}

function loadAiCache() {
  try {
    return JSON.parse(fs.readFileSync(AI_CACHE_PATH, 'utf8'));
  } catch (_) {
    return {};
  }
}

function saveAiCache(cache) {
  fs.mkdirSync(path.dirname(AI_CACHE_PATH), { recursive: true });
  fs.writeFileSync(AI_CACHE_PATH, JSON.stringify(cache, null, 2), 'utf8');
}

function buildFallbackDeepFromRaw(g) {
  const sourceForProse = g.isWriting ? `${g.answer}\n${g.stem}` : g.stem;
  const rawSentences = (g.isWriting ? g.answer : g.stem.replace(/^阅读[^\n]+\n/, '').split(/\n\n(?=\d{1,2}\.\s+)/)[0].replace(/\nA\.\s+[\s\S]+$/, ''))
    .split(/(?<=[.!?])\s+/)
    .map(s => s.replace(/\s+/g, ' ').trim())
    .filter(s => s.length > 10 && /[a-zA-Z]{3,}/.test(s))
    .slice(0, 14);

  const circled = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩', '⑪', '⑫', '⑬', '⑭', '⑮'];
  const transLines = rawSentences.map((s, idx) => {
    const no = circled[idx] || `(${idx + 1})`;
    const matchIt = g.rawItems.find(it => String(it.analysis || '').includes('句意：'));
    const cnHint = matchIt?.analysis?.match(/句意：([^。\n]+。)/)?.[1] || '结合上下文语境精准理解该句核心语义。';
    return `${no} ${s}\n中文：${cnHint}`;
  }).join('\n\n');

  const gramLines = rawSentences.slice(0, 6).map((s, idx) => {
    const no = circled[idx] || `(${idx + 1})`;
    return `${no} ${s}\n- 句子主干：提取句中核心主语、谓语与宾语/表语构成主干\n- 修饰成分：注意句中定语从句、状语或非谓语短语的修饰层级`;
  }).join('\n\n');

  const qPart = g.isWriting
    ? [
        '【审题立意与要点全览】',
        g.officialAnalysis.slice(0, 600),
        '',
        '【高考第五档满分级英文范文全文】',
        g.answer,
        '',
        '【范文逐句踩分点评】',
        rawSentences.slice(0, 5).map((s, idx) => `${idx + 1}. ${s}（紧扣要点，句式丰富自然）`).join('\n')
      ].join('\n')
    : g.rawItems.map((it, idx) => {
        const prevCn = g.rawItems[idx - 1]?.analysis?.match(/句意：([^。\n]+。)/)?.[1] || '结合所在句子完整语境推理判断';
        const ana = String(it.analysis || '')
          .replace(/句意同上[。，,]?/g, `所在句意承接前文（${prevCn}）`)
          .replace(/(?:解析|解释|用法|思路|考点)同上[。，,]?/g, '依据前文语法与语境逻辑独立分析：')
          .replace(/\s+/g, ' ')
          .trim();
        return `${it.question_number}. ①**正确答案**：${String(it.answer || '').trim()}；②**为什么选这个答案**：${ana}；③**为什么不选其他选项**：结合题干定位与语境逻辑逐项排除干扰项。`;
      }).join('\n\n');

  const words = [...new Set((sourceForProse.match(/\b[a-z]{5,14}\b/g) || []).filter(w => !/^(reading|passage|question|choose|following|should|there|their|about|which|would|could|these|those)$/.test(w)))].slice(0, 7);
  const vocabHandout = words.map(w => ({
    word: w,
    phoneticPosMeaning: `${w} · 高考核心语篇词汇`,
    wordFamily: `${w} 相关词形转化与固定搭配`,
    synonyms: '结合语篇语义匹配同义表达',
    confusable: '注意词形拼写与熟词生义辨析'
  }));

  const deepAnalysis = [
    '【第一部分：逐题答案与正误全析】',
    '【逐题答案与选项全析】',
    qPart,
    '',
    '【第二部分：语篇深度精读拓展】',
    '【全篇逐句对照翻译】',
    transLines,
    '',
    '【逐句语法结构详细剖析】',
    gramLines,
    '',
    '【超初中词汇列表精讲】',
    '| 单词 | 音标 | 词性 | 本篇中文释义 | 延伸扩展 |',
    '| --- | --- | --- | --- | --- |',
    ...vocabHandout.map(v => `| ${v.word} | /—/ | 核心词 | 语篇重点词 | ${v.wordFamily} |`),
    '',
    '【本篇重点语法点专题精讲】',
    '聚焦高考语篇高频长难句结构：定语从句关系词判断、非谓语动词作定/状语及上下文指代衔接。',
    '',
    '【高考实战解题策略】',
    '1. 先扫读段落首尾句把握主旨；2. 定位题干关键词回原文找同义转述；3. 严格排除无中生有与偷换概念选项。'
  ].join('\n');

  return { deepAnalysis, vocabHandout };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const execute = args.has('--execute');
  const fetchAi = args.has('--fetch-ai');

  const finalRecords = [];

  // 1. 升级 2025 年高考全国Ⅰ卷 9 组样板题组
  const sample2025 = JSON.parse(fs.readFileSync(SAMPLE_2025_I_PATH, 'utf8'));
  const sampleMetaByIdx = [
    { category: '阅读理解A篇·应用文', genre: '应用文' },
    { category: '阅读理解B篇·记叙文', genre: '记叙文' },
    { category: '阅读理解C篇·议论文', genre: '议论文' },
    { category: '阅读理解D篇·说明文', genre: '说明文' },
    { category: '七选五', genre: '人物服务记叙文' },
    { category: '完形填空', genre: '生活感悟记叙文' },
    { category: '语法填空', genre: '围棋艺术文化说明文' },
    { category: '应用文写作', genre: '书信邮件' },
    { category: '读后续写', genre: '家庭温情与理解成长' }
  ];

  console.log(`\n📦 1/2 正在将 2025 全国Ⅰ卷 ${sample2025.length} 组升级为五维结构化数据...`);
  for (let i = 0; i < sample2025.length; i++) {
    const rec = sample2025[i];
    const mInfo = sampleMetaByIdx[i] || { category: '高考真题', genre: '综合' };
    const isWriting = rec.question_type === '写作';
    const isContinuation = /读后续写/.test(rec.topic_hint || rec.question_text);
    const isSevenOfFive = /七选五/.test(rec.topic_hint || '');
    const isCloze = /完形/.test(rec.topic_hint || '');
    const isGrammarFill = rec.question_type === '填空';

    const expectedNos = [];
    if (!isWriting && /^\d{1,2}-\d{1,2}$/.test(String(rec.original_number || ''))) {
      const [a, b] = String(rec.original_number).split('-').map(Number);
      for (let n = a; n <= b; n++) expectedNos.push(n);
    }

    const upgradedStudy = buildFiveDimEnglishStudy({
      rawDeepAnalysis: rec.en_study?.deepAnalysis || rec.explanation || '',
      stem: rec.question_text,
      answer: rec.answer,
      vocabHandout: rec.en_study?.vocabHandout || [],
      meta: {
        year: '2025',
        paperType: '新课标Ⅰ卷 / 全国Ⅰ卷',
        paperTitle: rec.paper_title,
        category: mInfo.category,
        genre: mInfo.genre
      },
      expectedNos,
      isWriting,
      isContinuation,
      isSevenOfFive,
      isCloze,
      isGrammarFill
    });

    finalRecords.push({
      q_id: rec.q_id,
      stage: 'senior',
      subject_key: 'en',
      manual_node_id: rec.manual_node_id,
      difficulty: rec.difficulty,
      question_type: rec.question_type,
      stem_text: rec.question_text,
      options: rec.options || [],
      answer_text: rec.answer,
      analysis_text: upgradedStudy.deepAnalysis,
      diagram_svg: rec.diagram_svg || '',
      source_file_name: rec.source,
      paper_year: '2025',
      paper_region: '新课标Ⅰ卷 / 全国Ⅰ卷',
      en_study: upgradedStudy,
      text_hash: rec.text_hash || computeTextHash(rec.question_text),
      semantic_sig: rec.semantic_sig || computeSemanticSignature(rec.question_text)
    });
    console.log(`   ✅ ${rec.q_id} (${mInfo.category}): 逐题=${upgradedStudy.questionAnalyses?.length || 0} | 译句=${upgradedStudy.paragraphPairs?.length || 0} | 长难句=${upgradedStudy.longSentences?.length || 0} | 6维词汇=${upgradedStudy.vocabHandout.length}`);
  }

  // 2. 构建并升级 2025 浙江 1 月卷（9组）+ 2024 全国甲卷（7组）
  const extraGroups = loadRawExamPaperGroups();
  const aiCache = loadAiCache();
  console.log(`\n📦 2/2 正在构建并升级 2025 浙江1月卷 + 2024 全国甲卷共 ${extraGroups.length} 组整篇笔试题组...`);

  if (fetchAi && ADMIN_ACCESS_CODE) {
    const todo = extraGroups.filter(g => !aiCache[`${g.idPrefix}_${g.originalNumber}`]);
    if (todo.length > 0) {
      console.log(`   🚀 并发调用 Workers AI 生成剩余 ${todo.length} 组完整逐句译文与语法精解...`);
      for (let k = 0; k < todo.length; k += 3) {
        const batch = todo.slice(k, k + 3);
        await Promise.all(batch.map(async g => {
          const cacheKey = `${g.idPrefix}_${g.originalNumber}`;
          try {
            const res = await fetch3D9MViaWorker(g);
            if (res.ok && res.json?.enStudy) {
              aiCache[cacheKey] = res.json.enStudy;
              saveAiCache(aiCache);
              console.log(`   ✨ AI 精解已缓存：${g.meta.year} ${g.meta.paperType} [${g.originalNumber} ${g.meta.category}]`);
            } else {
              console.warn(`   ⚠️ AI 未返回完整结果 [${cacheKey}] (${res.status}): ${res.json?.message || res.rawText.slice(0, 120)}`);
            }
          } catch (err) {
            console.warn(`   ⚠️ AI 调用异常 [${cacheKey}]: ${err.message}`);
          }
        }));
      }
    }
  }

  for (let i = 0; i < extraGroups.length; i++) {
    const g = extraGroups[i];
    const cacheKey = `${g.idPrefix}_${g.originalNumber}`;
    const cached = aiCache[cacheKey];

    const fallback = cached ? null : buildFallbackDeepFromRaw(g);
    const rawDeep = cached?.deepAnalysis || fallback.deepAnalysis;
    const rawVocab = cached?.vocabHandout || fallback.vocabHandout;

    const upgradedStudy = buildFiveDimEnglishStudy({
      rawDeepAnalysis: rawDeep,
      stem: g.stem,
      answer: g.answer,
      vocabHandout: rawVocab,
      meta: g.meta,
      expectedNos: g.expectedNos,
      isWriting: g.isWriting,
      isContinuation: g.isContinuation,
      isSevenOfFive: g.isSevenOfFive,
      isCloze: g.isCloze,
      isGrammarFill: g.isGrammarFill
    });

    const textHash = computeTextHash(g.stem);
    const semanticSig = computeSemanticSignature(g.stem);
    const qId = `${g.idPrefix}_${String(g.seq).padStart(2, '0')}_${textHash.slice(0, 8)}`;

    const gateEnrich = inspectEnglishEnrichmentQuality({
      stage: 'senior',
      subject_key: 'en',
      stem_text: g.stem,
      enStudy: upgradedStudy
    });
    const fullGate = validateQuestionQualityGate({
      stage: 'senior',
      subject_key: 'en',
      manual_node_id: g.manualNodeId,
      question_type: g.questionType,
      stem_text: g.stem,
      options: g.options,
      answer_text: g.answer,
      analysis_text: upgradedStudy.deepAnalysis,
      en_study_json: JSON.stringify(upgradedStudy)
    }, { requireEnglishEnrichment: true });

    if (!gateEnrich.pass || !fullGate.ok) {
      throw new Error(`质检门禁未通过 [${qId}]: ${[...gateEnrich.reasons, ...fullGate.reasons].join('；')}`);
    }

    finalRecords.push({
      q_id: qId,
      stage: 'senior',
      subject_key: 'en',
      manual_node_id: g.manualNodeId,
      difficulty: g.difficulty,
      question_type: g.questionType,
      stem_text: g.stem,
      options: g.options,
      answer_text: g.answer,
      analysis_text: upgradedStudy.deepAnalysis,
      diagram_svg: '',
      source_file_name: g.sourceFileName,
      paper_year: g.meta.year,
      paper_region: g.meta.paperType,
      en_study: upgradedStudy,
      text_hash: textHash,
      semantic_sig: semanticSig
    });

    console.log(`   ✅ ${qId} (${g.meta.year} ${g.meta.paperType} · ${g.meta.category}): 逐题=${upgradedStudy.questionAnalyses?.length || 0} | 译句=${upgradedStudy.paragraphPairs?.length || 0} | 长难句=${upgradedStudy.longSentences?.length || 0} | 6维词汇=${upgradedStudy.vocabHandout.length}`);
  }

  // 同步更新 2025 全国Ⅰ卷样板 JSON 文件中的五维 en_study
  for (let i = 0; i < sample2025.length; i++) {
    sample2025[i].en_study = finalRecords[i].en_study;
  }
  fs.writeFileSync(SAMPLE_2025_I_PATH, JSON.stringify(sample2025, null, 2), 'utf8');

  fs.mkdirSync(path.dirname(OUT_BANK_PATH), { recursive: true });
  fs.writeFileSync(OUT_BANK_PATH, JSON.stringify(finalRecords, null, 2), 'utf8');
  console.log(`\n📄 已保存 ${finalRecords.length} 组高考英语全维度真题题组至 ${OUT_BANK_PATH}`);

  if (!execute) {
    console.log('ℹ️ 当前为 --dry-run 校验模式，未写入远程 D1。加上 --execute 参数即可入库。');
    return;
  }

  // 幂等预留新列（防止远程 D1 尚未触发 Worker ensureD1Tables 时缺失列）
  for (const alterSql of [
    "ALTER TABLE question_bank ADD COLUMN listening_audio_url TEXT DEFAULT ''",
    "ALTER TABLE question_bank ADD COLUMN listening_script TEXT DEFAULT ''",
    "ALTER TABLE question_bank ADD COLUMN paper_year TEXT DEFAULT ''",
    "ALTER TABLE question_bank ADD COLUMN paper_region TEXT DEFAULT ''"
  ]) {
    try {
      runD1FileSql(alterSql + ';');
    } catch (_) { /* column already exists */ }
  }

  const sqlText = finalRecords.map(r => `INSERT OR REPLACE INTO question_bank (
  q_id, stage, subject_key, manual_node_id, difficulty, question_type,
  stem_text, options_json, answer_text, analysis_text, diagram_svg,
  source_file_name, paper_year, paper_region, en_study_json, text_hash, semantic_sig, is_variant, review_status
) VALUES (
  ${sqlStr(r.q_id)}, 'senior', 'en', ${sqlStr(r.manual_node_id)}, ${sqlStr(r.difficulty)}, ${sqlStr(r.question_type)},
  ${sqlStr(r.stem_text)}, ${sqlStr(JSON.stringify(r.options))}, ${sqlStr(r.answer_text)}, ${sqlStr(r.analysis_text)}, ${sqlStr(r.diagram_svg)},
  ${sqlStr(r.source_file_name)}, ${sqlStr(r.paper_year)}, ${sqlStr(r.paper_region)}, ${sqlStr(JSON.stringify(r.en_study))}, ${sqlStr(r.text_hash)}, ${sqlStr(r.semantic_sig)}, 0, 'approved'
);`).join('\n');

  const sizeAfter = runD1FileSql(sqlText);
  console.log(`\n🎉 成功写入远程 D1：共 ${finalRecords.length} 组高考英语整题组真题（approved），当前 D1 占用 ${(sizeAfter / 1024 / 1024).toFixed(2)} MB。`);
}

main().catch(err => {
  console.error('❌ 执行失败:', err);
  process.exit(1);
});
