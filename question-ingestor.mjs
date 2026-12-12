// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 第三期模块 5：智能文档切题、知识点归类、难易度三档识别与三级防重拦截引擎

import { FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import { SEED_QUESTION_BANK } from './exam-engine.mjs';

export function stripLeadingQuestionNo(text) {
  return String(text || '')
    .trim()
    .replace(/^(?:第\s*\d+\s*题|【\s*题?\s*\d+\s*】|\(?\d+\)?\s*[、.．:：\)]|\d+\s*[、.．])\s*/, '')
    .trim();
}

export function normalizeQuestionStem(text) {
  return stripLeadingQuestionNo(text)
    .replace(/[A-D]\s*[.．、]\s*[\s\S]*$/g, m => (m.length < 40 ? '' : m)) // 仅保留主题干部分比对或统一归一化
    .replace(/[\s\u3000，。、；：？！“”"'‘’（）()【】\[\]{}<>《》—\-_=+|\\/~`·]+/g, '')
    .toLowerCase();
}

export function normalizeFullTextForHash(text) {
  return stripLeadingQuestionNo(text)
    .replace(/[\s\u3000，。、；：？！“”"'‘’（）()【】\[\]{}<>《》—\-_]+/g, '')
    .toLowerCase();
}

export function computeTextHash(text) {
  const norm = normalizeFullTextForHash(text);
  let h1 = 0x811c9dc5;
  let h2 = 5381;
  for (let i = 0; i < norm.length; i++) {
    const code = norm.charCodeAt(i);
    h1 ^= code;
    h1 = Math.imul(h1, 0x01000193) >>> 0;
    h2 = (((h2 << 5) + h2) ^ code) >>> 0;
  }
  return `fp_${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
}

function getBigrams(str) {
  const s = String(str || '');
  if (s.length < 2) return [s];
  const grams = [];
  for (let i = 0; i < s.length - 1; i++) {
    grams.push(s.slice(i, i + 2));
  }
  return grams;
}

function diceCoefficient(aList, bList) {
  if (!aList.length || !bList.length) return 0;
  const counts = new Map();
  for (const g of aList) counts.set(g, (counts.get(g) || 0) + 1);
  let matches = 0;
  for (const g of bList) {
    const c = counts.get(g) || 0;
    if (c > 0) {
      matches += 1;
      counts.set(g, c - 1);
    }
  }
  return (2 * matches) / (aList.length + bList.length);
}

export function computeSemanticSignature(text) {
  const clean = normalizeFullTextForHash(text);
  const skeleton = clean.replace(/\d+(?:\.\d+)?/g, '#');
  return skeleton.slice(0, 180);
}

export function computeSimilarityScore(textA, textB) {
  const aFull = normalizeFullTextForHash(textA);
  const bFull = normalizeFullTextForHash(textB);
  if (!aFull || !bFull) return 0;
  if (aFull === bFull) return 1.0;

  const rawDice = diceCoefficient(getBigrams(aFull), getBigrams(bFull));
  const aSkel = aFull.replace(/\d+(?:\.\d+)?/g, '#');
  const bSkel = bFull.replace(/\d+(?:\.\d+)?/g, '#');
  const skelDice = diceCoefficient(getBigrams(aSkel), getBigrams(bSkel));

  const lenRatio = Math.min(aFull.length, bFull.length) / Math.max(aFull.length, bFull.length);
  const combined = (0.55 * rawDice + 0.45 * skelDice) * (lenRatio < 0.45 ? 0.6 : 1.0);
  return Number(Math.min(0.999, combined).toFixed(4));
}

function extractAnswerSummaryFromAnalysis(anaTxt, fullQText = '') {
  const s = String(anaTxt || '').trim();
  if (!s) return '';
  const sayMatches = [...s.matchAll(/(?:^|[。；\n])\s*(?:答|答案|故答案为|故选)[:：]?\s*([^\n。；]{1,120})/g)];
  if (sayMatches.length) {
    return sayMatches[sayMatches.length - 1][1].replace(/[。；，,\s]+$/g, '').trim();
  }
  const conclMatches = [...s.matchAll(/(?:综上[,，]?|因此[,，]?|所以[,，]?|故)\s*([^\n。]{2,110})/g)];
  if (conclMatches.length) {
    const cand = conclMatches[conclMatches.length - 1][1].replace(/[。；，,\s]+$/g, '').trim();
    if (cand.length >= 2) return cand;
  }
  if (/证明|求证|得证/.test(`${s} ${fullQText}`)) return '证明过程见解析。';
  const firstLn = s.split('\n')[0].trim();
  return firstLn.length > 110 ? `${firstLn.slice(0, 110)}…` : firstLn;
}

function splitInlineNumberedAnswers(line) {
  const s = String(line || '').trim().replace(/^(?:I|II|III|IV|V|VI|Ⅰ|Ⅱ|Ⅲ|Ⅳ|Ⅴ|Ⅵ)\s*[．.、]\s*/, '');
  if (!s) return [];
  const hits = [...s.matchAll(/(?:^|(?<=\s))(\d{1,3})\s*[.．、]\s*(?=\S)/g)];
  if (hits.length < 2) return [s];
  const nums = hits.map(h => Number(h[1]));
  if (!nums.some((v, idx) => idx + 1 < nums.length && v + 1 === nums[idx + 1])) return [s];
  return hits.map((h, i) => s.slice(h.index, i + 1 < hits.length ? hits[i + 1].index : s.length).trim()).filter(Boolean);
}

function parseEndAnswerEntries(ansPart) {
  const ansMap = new Map();
  const seqEntries = [];
  const text = String(ansPart || '').trim();
  if (!text) return { ansMap, seqEntries };

  const record = (qNo, ansTxt, anaTxt) => {
    let a = String(ansTxt || '').trim().replace(/^(?:【答案】|参考答案[:：]|答案[:：])\s*/, '').trim();
    const b = String(anaTxt || '').trim().replace(/^(?:【解析】|【分析】|【详解】|解析[:：]|分析[:：]|详解[:：])\s*/, '').trim();
    if (!a && b) a = extractAnswerSummaryFromAnalysis(b);
    if (!a && !b) return;
    const key = String(qNo);
    if (!ansMap.has(key)) ansMap.set(key, { answer: a, analysis: b });
    seqEntries.push({ qNo: key, answer: a, analysis: b });
  };

  // 格式 1：【N题答案】...
  const tiBlocks = text.split(/(?=(?:^|\n)\s*【\s*\d{1,3}\s*题答案\s*】)/);
  if (tiBlocks.filter(c => /^\s*【\s*\d{1,3}\s*题答案\s*】/.test(c)).length >= 2) {
    for (const ch of tiBlocks) {
      const m = ch.trim().match(/^\s*【\s*(\d{1,3})\s*题答案\s*】\s*([\s\S]+)$/);
      if (!m) continue;
      const qNo = m[1];
      const rest = m[2].split(/\n\s*[一二三四五六七八九十]+、[^\n]{2,50}/)[0].trim();
      const parts = rest.split(/(?:【(?:解析|分析|详解|思路)】|(?:^|\n)\s*(?:解析|分析|详解)[:：])/);
      record(qNo, parts[0] || '', parts.slice(1).join('\n'));
    }
    if (seqEntries.length) return { ansMap, seqEntries };
  }

  // 格式 2：紧凑字母串 (DDBDA ABABA ...)
  const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
  const compactLetters = [];
  for (const ln of lines) {
    if (/^(?:[A-Da-d]{4,10}(?:\s+|$)){2,}$/.test(ln) || /^[A-D]{6,}$/.test(ln)) {
      compactLetters.push(...ln.replace(/[^A-Da-d]/g, '').toUpperCase().split(''));
    }
  }
  if (compactLetters.length >= 5) {
    compactLetters.forEach((ch, i) => record(String(i + 1), ch, ''));
    return { ansMap, seqEntries };
  }

  // 格式 3：纵列数字+选项表
  let idxLine = 0;
  while (idxLine + 3 < lines.length) {
    if (/^\d{1,3}$/.test(lines[idxLine])) {
      const nums = [];
      let j = idxLine;
      while (j < lines.length && /^\d{1,3}$/.test(lines[j])) {
        nums.push(lines[j]);
        j += 1;
      }
      if (nums.length >= 3 && j + nums.length <= lines.length) {
        const vals = lines.slice(j, j + nums.length);
        if (vals.every(v => /^[A-D]{1,4}$/.test(v))) {
          nums.forEach((nk, kIdx) => record(nk, vals[kIdx], ''));
          idxLine = j + nums.length;
          continue;
        }
      }
    }
    idxLine += 1;
  }

  // 格式 4：标准编号/同行多题/解析块
  const expanded = [];
  for (const ln of lines) {
    if (/^(?:第[一二三四五六七八九十IVX]+卷|[一二三四五六七八九十]+、.{0,50})$/.test(ln)) continue;
    expanded.push(...splitInlineNumberedAnswers(ln));
  }
  const chunks = expanded.join('\n').split(/(?=(?:^|\n)\s*\d{1,3}\s*[.．、])/);
  for (const ch of chunks) {
    const qm = ch.trim().match(/^(\d{1,3})\s*[.．、]\s*([\s\S]+)$/);
    if (!qm) continue;
    const qNo = qm[1];
    const rest = qm[2].trim();
    if (/^(?:【?(?:解析|分析|详解|思路)】?[:：])/.test(rest)) {
      record(qNo, '', rest.replace(/^(?:【?(?:解析|分析|详解|思路)】?[:：])\s*/, ''));
      continue;
    }
    const parts = rest.split(/(?:【(?:解析|分析|详解|思路)】|(?:^|\s|\n)(?:解析|分析|详解)[:：])/);
    let ansTxt = (parts[0] || '').trim();
    let anaTxt = parts.slice(1).join('\n').trim();
    const mChoice = ansTxt.match(/^([A-D]{1,4})\s+([A-D]项[，,].+|[\u4e00-\u9fa5]{4,}[\s\S]+)$/);
    if (mChoice && !anaTxt) {
      ansTxt = mChoice[1];
      anaTxt = mChoice[2];
    }
    record(qNo, ansTxt, anaTxt);
  }
  return { ansMap, seqEntries };
}

function splitEndAnswersSection(rawText) {
  const clean = String(rawText || '').replace(/\r\n/g, '\n').trim();
  const n = clean.length;
  if (n < 60) return { bodyText: clean, ansMap: new Map(), seqEntries: [] };

  let splitPos = -1;
  let ansStart = -1;
  const searchFrom = Math.floor(n * 0.16);
  const sub = clean.slice(searchFrom);

  const hdrMatch = sub.match(/(?:^|\n)\s*(?:参考答案(?:[及与和]解析)?|答案[与和]解析|试题答案|答案详解|［答案］|\[答案\]|[^\n]{2,45}(?:试题卷|模拟卷|测试卷|适应性训练|检测试题)[^\n]{0,16}答案[:：]?|【答案】(?=\s*\n?\s*\d{1,3}\s*[.．、]))\s*[:：]?\s*(?:\n|$)/i);
  if (hdrMatch) {
    splitPos = searchFrom + hdrMatch.index;
    ansStart = searchFrom + hdrMatch.index + hdrMatch[0].length;
  } else {
    const subLate = clean.slice(Math.floor(n * 0.28));
    const tiMatch = subLate.match(/(?:^|\n)\s*【\s*1\s*题答案\s*】/);
    if (tiMatch) {
      const absPos = Math.floor(n * 0.28) + tiMatch.index;
      const pLines = clean.slice(0, absPos).trimEnd().split('\n');
      while (pLines.length && /试题|试卷|检测|单项选择题|答案与解析|注意事项/.test(pLines[pLines.length - 1]) && !/[？?]|（\s*）/.test(pLines[pLines.length - 1])) {
        pLines.pop();
      }
      splitPos = pLines.join('\n').length;
      ansStart = absPos;
    } else {
      const qansMatch = subLate.match(/(?:^|\n)\s*1\s*[.．、]?\s*【答案】/);
      if (qansMatch) {
        const absPos = Math.floor(n * 0.28) + qansMatch.index;
        if (/(?:^|\n)\s*2\s*[.．、]?\s*【答案】/.test(clean.slice(absPos))) {
          splitPos = absPos;
          ansStart = absPos;
        }
      }
    }
  }

  if (splitPos < 0 || ansStart < 0) return { bodyText: clean, ansMap: new Map(), seqEntries: [] };
  const bodyText = clean.slice(0, splitPos).trim();
  const { ansMap, seqEntries } = parseEndAnswerEntries(clean.slice(ansStart).trim());
  return { bodyText, ansMap, seqEntries };
}

function cleanExamNoiseText(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/(?:第\s*\d+\s*页\s*[（(|｜/／]?\s*共\s*\d+\s*页\s*[)）]?|共\s*\d+\s*页\s*[|｜/／]?\s*第\s*\d+\s*页|本试卷共\s*\d+\s*页)/g, ' ')
    .replace(/(?:绝密\s*[★‧·•]?\s*启用前|绝密\s*[★‧·•]?\s*使用完毕前|★\s*祝考试顺利\s*★|注意事项[:：]?|版权所有\s*[·•]?\s*侵权必究|[…\.·○]*[装订线]{1,2}[…\.·○]+(?:[装订线]+[…\.·○]*)?)/g, ' ')
    .replace(/(?:来源\s*[:：]\s*(?:https?:\/\/|www\.)\S+|【?\s*公众号\s*[:：][^】\n]+】?|学科网（北京）股份有限公司|原创精品资源)/g, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .trim();
}

function isPlaceholderAnswerText(ans) {
  const s = String(ans || '').trim();
  if (!s) return true;
  if (/^(?:略|暂无|见解析|参考解析|待教师核校|答案略)(?:$|[\s（(，,。\.：:])/.test(s)) return true;
  return s.includes('待教师核校') || s.includes('暂无标准答案');
}

function isPlaceholderAnalysisText(ana) {
  const s = String(ana || '').trim();
  if (!s) return true;
  if (/^(?:略|暂无|暂无解析|解析略|详见原卷参考解析)(?:$|[\s（(，,。\.：:])/.test(s)) return true;
  return /按《(?:考点)?过关手册》对应通法分步核对|待教师核校/.test(s);
}

function splitRawExamBlocks(rawText) {
  const text = cleanExamNoiseText(rawText);
  if (!text) return [];

  // 优先按换行符前的常见题号切分（如 "1.", "2、", "第3题", "【题4】"）
  const markerRegex = /(?:^|\n)\s*(?=(?:第\s*\d+\s*题|【\s*题?\s*\d+\s*】|\d{1,2}\s*[.．、\)]))/g;
  const parts = text.split(markerRegex).map(s => s.trim()).filter(s => s.length >= 6);
  if (parts.length > 1) return parts;

  // 若用户按空行分段输入
  const byBlank = text.split(/\n{2,}/).map(s => s.trim()).filter(s => s.length >= 6);
  return byBlank.length ? byBlank : [text];
}

function parseSingleQuestionBlock(blockText, endAnsMap = null, seqAnsPair = null) {
  let body = String(blockText || '').trim();
  const numMatch = body.match(/^(?:第\s*(\d{1,3})\s*题|【\s*题?\s*(\d{1,3})\s*】|\(?(\d{1,3})\)?\s*[、.．:：\)])/);
  const qNo = numMatch ? (numMatch[1] || numMatch[2] || numMatch[3]) : '';
  let answer = '';
  let analysis = '';

  const ansMatch = body.match(/(?:^|\n)\s*(?:【答案】|参考答案[:：]|答案[:：])\s*([\s\S]*?)(?=(?:\n\s*(?:【分析】|【详解】|【解答】|【解析】|【点评】|解析[:：]|思路[:：]))|$)/);
  if (ansMatch) {
    answer = ansMatch[1].trim();
  }
  const anaMatch = body.match(/(?:^|\n)\s*(?:【分析】|【详解】|【解析】|解析[:：]|思路[:：])\s*([\s\S]*?)(?=(?:\n\s*(?:【解答】|【点评】))|$)/);
  const solMatch = body.match(/(?:^|\n)\s*(?:【解答】)\s*([\s\S]*?)(?=(?:\n\s*(?:【点评】))|$)/);
  const anaParts = [];
  if (anaMatch && anaMatch[1].trim()) anaParts.push(anaMatch[1].trim());
  if (solMatch && solMatch[1].trim()) anaParts.push(solMatch[1].trim());
  analysis = anaParts.join('\n').trim();

  if (!answer && solMatch) {
    answer = extractAnswerSummaryFromAnalysis(solMatch[1], body);
  }

  // 文末集中答案按题号/顺序自动回填
  const tailPair = seqAnsPair || (endAnsMap && qNo ? endAnsMap.get(String(qNo)) : null);
  if (tailPair) {
    if (!answer && tailPair.answer) answer = tailPair.answer;
    if (!analysis && tailPair.analysis) analysis = tailPair.analysis;
  }

  answer = cleanExamNoiseText(answer);
  analysis = cleanExamNoiseText(analysis);

  // 剥离尾部的答案/解析行，得到干净题干+选项
  const stemAndOpts = cleanExamNoiseText(
    body.replace(/(?:^|\n)\s*(?:【考点】|【难度】|【专题】|【答案】|【分析】|【详解】|【解答】|【解析】|【点评】|参考答案[:：]|答案[:：])[\s\S]*$/m, '')
  );

  let options = [];
  let stem = stemAndOpts;
  const optMatchesAll = [...stemAndOpts.matchAll(/(?:^|\n|\s)A\s*[.．、]\s*/g)];
  for (let i = optMatchesAll.length - 1; i >= 0; i--) {
    const optStart = optMatchesAll[i].index;
    if (optStart <= 4) continue;
    const optBlock = stemAndOpts.slice(optStart).trim();
    if (/^A\s*[、,，.]\s*B(?:\s*[、,，.]\s*C)?/i.test(optBlock)) continue;
    const rawParts = optBlock.split(/(?:^|\n|\s+)(?=[A-D]\s*[.．、]\s*)/);
    const optMatches = rawParts.map(o => o.trim()).filter(o => /^[A-D]\s*[.．、]/.test(o));
    const letters = optMatches.map(o => o[0]).join('');
    if ((letters === 'ABC' || letters === 'ABCD') && !optMatches.some(o => o.replace(/^[A-D]\s*[.．、]\s*/, '').length === 0 || o.length > 280)) {
      options = optMatches.slice(0, 4);
      stem = stemAndOpts.slice(0, optStart).trim();
      break;
    }
  }

  stem = stripLeadingQuestionNo(stem);
  const questionType = options.length >= 3
    ? '选择'
    : (/_{3,}|（\s*）\s*$|填空/.test(stem) ? '填空' : '解答');

  const hasCompleteSolution = !isPlaceholderAnswerText(answer) && !isPlaceholderAnalysisText(analysis);
  return { qNo, stem, options, answer, analysis, questionType, hasCompleteSolution };
}

function inferDifficulty(stem, qType) {
  const s = String(stem || '');
  if (/压轴|恒成立|极值点偏移|存在性|最大值|最小值|动点|分类讨论|综合探究|（2）[\s\S]*（3）/.test(s)) {
    return '压轴';
  }
  if (/取值范围|若.*则|证明|讨论|变式|已知.*求|不等式|方程组|（1）[\s\S]*（2）/.test(s) || qType === '解答' || s.length > 72) {
    return '中等';
  }
  return '基础';
}

// ==================== 16 学科专业特征词/公式信号 + IDF 逐题 Top-15 检索 + Workers AI 精选 ====================
const GENERIC_FILLER_RE = /第\s*\d+\s*[章节讲课]|专题\s*[\d\-]+|题型(?:方法)?\s*\d+\s*[:：]?|知识\s*\d+|拓展\s*\d*|考点\s*\d+|方法\s*\d+|【[^】]*】|（共\d+小题）|\(?\d+题型\)?|\d+\s*[、.．]\s*/g;
const STOP_BIGRAMS = new Set([
  '条件', '方法', '问题', '性质', '判断', '计算', '概念', '定义', '基础', '培优', '扩展',
  '应用', '综合', '练习', '训练', '专题', '章节', '知识', '题型', '小题', '规律', '特征',
  '解析', '答案', '关系', '情况', '步骤', '相关', '常见', '注意', '事项', '及其', '以及',
  '的用', '用法', '基本', '主要', '简单', '一般', '利用', '根据', '已知', '下列', '正确',
  '错误', '说法', '结果', '表示', '图形', '如图', '如果', '那么', '一个', '一种', '什么'
]);

const SUBJECT_SIGNAL_RULES = {
  math: [
    [/×\s*10[⁰¹²³⁴⁵⁶⁷⁸⁹^\-]|科学记数/, ['科学记数法', '近似数']],
    [/相反数|倒数|绝对值|数轴|正数|负数|记作\s*[+\-﹣]|进货.*出货|\d+\s*[×÷]\s*[（(][\-﹣]\d+/, ['有理数', '有理数乘除计算', '有理数混合计算', '正数、负数和0', '相反数', '倒数', '绝对值', '数轴']],
    [/平方根|算术平方根|立方根|无理数|实数大小|\\sqrt/, ['实数', '平方根', '立方根']],
    [/幂的乘方|同底数幂|积的乘方|单项式|多项式|整式|平方差|完全平方|[a-z][²³⁴⁵⁶⁷⁸⁹]|[a-z]\^[234]|[²³⁴]\s*[)）]?\s*[·•⋅×*÷]/i, ['幂的乘除运算', '幂的乘方运算', '整式的乘法', '整式的除法', '同底数幂', '整式', '平方差公式', '完全平方公式']],
    [/因式分解|提公因式|十字相乘|分组分解/, ['因式分解']],
    [/分式|最简分式|分母不为|分式有意义|分式无意义|分式方程|增根|\\frac\{[^}]*[a-z][^}]*\}|\([a-z0-9²³⁴+\-﹣]+\)\s*\/\s*[a-z(]|[a-z0-9²³⁴]+\s*\/\s*\([a-z0-9²³⁴+\-﹣]+\)/i, ['分式', '约分', '分式化简', '分式的乘除', '分式的加减', '最简分式', '分式有意义', '分式方程']],
    [/二次根式|√[a-z0-9(]|\\sqrt\{[^}]*[a-z]|最简二次根式|同类二次根式/, ['二次根式']],
    [/一元一次方程/, ['一元一次方程']],
    [/二元一次方程|消元|加减消元|代入消元/, ['二元一次方程']],
    [/不等式|解集|数轴表示解/, ['不等式']],
    [/一元二次方程|一般形式|二次项系数|一次项系数|常数项|配方法|配方|配成|公式法/, ['一元二次方程', '解法', '配方法', '判断一元二次方程']],
    [/判别式|b²\s*[－-]\s*4ac|有两个不相等|有两个相等|没有实数根|实数根/, ['判别式', '根的情况']],
    [/韦达|根与系数|两根.*和|两根.*积|x₁\s*\+\s*x₂|x₁x₂/, ['韦达定理', '根系关系']],
    [/增长率|握手|送礼物|传染|利润|降价|面积.*方程/, ['增长率', '传播', '利润', '一元二次方程应用']],
    [/坐标|象限|x轴的距离|y轴的距离/, ['平面直角坐标系', '点到坐标轴的距离']],
    [/关于原点对称|关于[xy]轴对称|对称点/, ['点的对称规律', '点的对称']],
    [/点的平移/, ['点的平移规律']],
    [/抛物线.*(?:平移|向左|向右|向上|向下)/, ['二次函数图象变换', '图象变换']],
    [/一次函数|正比例函数|y\s*=\s*kx/, ['一次函数', '正比例函数']],
    [/反比例函数|双曲线|y\s*=\s*k\/x|k的几何意义/, ['反比例函数']],
    [/抛物线|二次函数|y\s*=\s*(?:a|-?\\frac\{[^}]+\}\{[^}]+\})?x(?:\^2|²)|顶点坐标|对称轴|开口/, ['二次函数', '解析式', '图象变换', '图象和性质']],
    [/展开图|三视图|俯视图|主视图|左视图|几何体|钟面/, ['几何体的展开图', '三视图', '投影与视图']],
    [/全等|≌|SSS|SAS|ASA|AAS|HL/, ['全等三角形']],
    [/等腰三角形|等边三角形|垂直平分线|轴对称|三线合一/, ['等腰三角形', '轴对称']],
    [/勾股定理|直角三角形|斜边|Rt(?:△|\\triangle)/, ['勾股定理', '直角三角形']],
    [/平行四边形|矩形|菱形|正方形|中点四边形|梯形|中位线/, ['平行四边形', '矩形', '菱形', '正方形', '中点四边形']],
    [/旋转|顺时针|逆时针|中心对称/, ['旋转', '中心对称']],
    [/⊙|\\odot|圆内接四边形|圆周角|圆心角|垂径定理|弦长|切线|点与圆|直线与圆|弧长|扇形|圆锥侧面积/, ['圆', '圆内接四边形', '垂径', '圆周角', '切线', '位置关系', '弧长']],
    [/相似|∽|位似|平行线分线段成比例/, ['相似三角形', '平行线分线段成比例']],
    [/\\?sin|\\?cos|\\?tan|\\angle|锐角三角|特殊角|仰角|俯角|坡度|解直角三角形/, ['锐角三角函数', '特殊角', '三角函数', '解三角形']],
    [/\\?sin\s*(?:30|45|60)|\\?cos\s*(?:30|45|60)|\\?tan\s*(?:30|45|60)|特殊角/, ['特殊角的三角函数值', '锐角三角函数']],
    [/平均数|中位数|众数|方差|极差|抽样调查|全面调查|必然事件|随机事件|树状图|列表|概率/, ['数据分析', '中位数', '众数', '方差', '统计', '概率']],
    [/集合|∩|∪|∁|子集|真子集/, ['集合']],
    [/充分|必要|充要|全称量词|存在量词|命题的否定/, ['常用逻辑用语', '充分条件', '必要条件']],
    [/复数|虚数|共轭|模长|i²/, ['复数']],
    [/定义域|值域|单调|奇偶|周期|分段函数|抽象函数/, ['函数的概念', '函数的性质', '单调性', '奇偶性']],
    [/指数|对数|\\?ln|\\?log|e\^|幂函数/, ['指数', '对数', '幂函数']],
    [/导数|f'\(|极值|极大值|极小值|恒成立|极值点偏移|切线斜率|零点/, ['导数', '单调性问题', '极值与最值', '不等式恒成立', '极值点偏移', '零点']],
    [/诱导公式|二倍角|辅助角|Asin|ω|解三角形|正弦定理|余弦定理/, ['三角函数', '三角恒等变换', '解三角形']],
    [/向量|数量积|a·b|\\vec|共线|模|外心|内心|重心|垂心/, ['平面向量', '数量积']],
    [/数列|a_?n|S_?n|等差数列|等比数列|前n项和|错位相减|裂项/, ['数列', '等差数列', '等比数列', '数列求和']],
    [/外接球|内切球|二面角|线面平行|线面垂直|面面垂直|棱柱|棱锥|空间向量/, ['空间几何体', '平行', '垂直', '外接球', '空间向量']],
    [/椭圆|双曲线|抛物线|离心率|渐近线|焦点|准线|垂直弦|定点|定值|弦长/, ['椭圆', '双曲线', '抛物线', '离心率', '圆锥曲线']],
    [/排列|组合|二项式|正态分布|超几何|独立性检验|条件概率|全概率|分布列|数学期望/, ['排列与组合', '二项式定理', '分布列', '概率']]
  ],
  en: [
    [/^\s*(?:A\.\s*(?:It['’]?s|It was|Yes|No|Sure|Sorry|Thank|That['’]?s|Never|Sounds|All right|At\s+\d|In\s+|On\s+|By\s+))/i, ['听力', '情景交际', '单项选择']],
    [/^[a-z]{2,15}\s*A\.\s*[a-z]+/i, ['语音', '单词', '词汇', '单项选择']],
    [/\b(?:What|Who|Where|When|Why|How|Which)\b.*\?/i, ['疑问句', '听力', '单项选择']],
    [/\b(?:first|second|third|fourth|fifth|ninth|twelfth|twentieth|hundred|thousand|million|billion|five|ten|twenty|thirty|Page\s*_+|birthday)\b/i, ['数词', '基数词', '序数词']],
    [/A\.\s*(?:a|an|the|\/)\s+B\.\s*(?:a|an|the|\/)|(?:^|\s)_{2,}\s+(?:apple|egg|hour|honest|useful|European|umbrella|university)\b/i, ['冠词', '不定冠词', '定冠词']],
    [/\b(?:myself|himself|herself|themselves|ourselves|yourself|something|anything|nothing|everything|neither|either|both|none|whose|whom)\b/i, ['代词']],
    [/\bA\.\s*(?:in|on|at|from|with|for|of|to|by|about|into|over|between|among)\s+B\.\s*(?:in|on|at|from|with|for|of|to|by|about|into|over|between|among)\b/i, ['介词', '介词短语']],
    [/\b(?:put|look|take|give|turn|get|make|break|bring|call|come|go|pick|set|settle|depend|rely|link|connect|deal|carry)\s+(?:out|away|down|up|off|on|in|for|with|to|into|over|after|back|through)\b/i, ['短语动词', '动词', '介词短语', '词汇']],
    [/\b(?:although|though|unless|until|because|since|so\s*\.\.\.\s*that|as soon as|in order that)\b/i, ['状语从句', '连词']],
    [/\b(?:What\s+a|How\s+(?:nice|great|beautiful|wonderful|interesting))\b.*!/i, ['感叹句']],
    [/\b(?:whether|if|that|what|who|where|when|why|how)\b.*\b(?:wonder|ask|know|tell|say|think)\b|\b(?:wonder|ask|know|tell|say|think)\b.*\b(?:whether|if|that|what|who|where|when|why|how)\b/i, ['宾语从句']],
    [/\b(?:which|that|who|whom|whose|where|when)\b.*\b(?:is|are|was|were|has|have)\b/i, ['定语从句']],
    [/\b(?:was|were|is|are)\s+\w+(?:ed|en)\b|\b(?:have|has|had)\s+been\b/i, ['被动语态', '语态']],
    [/\b(?:yesterday|last\s+(?:week|year|month|Friday)|ago|next\s+(?:week|year|Friday)|will\s+be|since\s+\d{4}|already|yet)\b/i, ['时态']],
    [/\b(?:to\s+[a-z]+|enjoy\s+\w+ing|finish\s+\w+ing|mind\s+\w+ing|devoted\s+to)\b/i, ['非谓语']],
    [/\b(?:wish|if only|would have|had\s+\w+en.*would)\b/i, ['虚拟语气']],
    [/(?:_{2,}|\(\s*\))\s*[（(][a-z]+[)）]/i, ['语法填空', '构词法', '副词', '形容词', '被动语态', '谓语动词的时态', '非谓语']],
    [/[\u4e00-\u9fa5]{4,}.*[（(][A-Za-z.\s…]+[)）]/, ['基本句型', '并列复合句', '主从复合句', '动词', '句子成分']],
    [/\bA\.\s*[a-z]{2,14}\s+B\.\s*[a-z]{2,14}\s+C\.\s*[a-z]{2,14}\s+D\.\s*[a-z]{2,14}/i, ['动词', '名词', '形容词', '完型填空', '单项选择', '词汇']],
    [/_{2,}\s*（[\u4e00-\u9fa5]+）/, ['词汇', '名词', '动词', '形容词', '拼写', '单词']],
    [/完形|阅读|七选五|首字母|书面表达|短文填空|语法填空|Directions:/i, ['完形填空', '阅读理解', '七选五', '首字母填词', '语法填空', '书面表达']]
  ],
  phys: [
    [/刻度尺|停表|秒表|长度.*估测|单位换算|误差|参照物|平均速度|s-t|v-t/, ['长度', '运动的描述', '运动的快慢', '速度']],
    [/声音|音调|响度|音色|超声波|次声波|分贝|噪声/, ['声音', '噪声']],
    [/温度计|熔化|凝固|汽化|液化|升华|凝华|沸腾|蒸发|晶体/, ['温度', '熔化', '汽化', '升华']],
    [/光沿直线传播|小孔成像|光的反射|入射角|反射角|平面镜|光的折射|色散/, ['光的直线传播', '光的反射', '平面镜', '光的折射']],
    [/凸透镜|凹透镜|焦距|倒立.*实像|放大镜|照相机|投影仪|近视眼|远视眼/, ['透镜', '凸透镜']],
    [/天平|量筒|质量|密度|ρ\s*=|空心/, ['质量', '密度']],
    [/重力|弹力|弹簧测力计|摩擦力|力的示意图|牛顿第一定律|惯性|二力平衡|平衡力|相互作用力/, ['力', '摩擦力', '牛顿第一定律', '二力平衡', '运动和力']],
    [/压强|液体压强|大气压|托里拆利|连通器|流体压强|流速/, ['压强', '液体压强', '大气压', '流体压强']],
    [/浮力|阿基米德|F浮|漂浮|悬浮|沉底|潜水艇|密度计|轮船/, ['浮力', '浮沉条件']],
    [/做功|功率|动能|重力势能|弹性势能|机械能/, ['功', '功率', '机械能']],
    [/杠杆|力臂|滑轮|定滑轮|动滑轮|机械效率|有用功|总功/, ['杠杆', '滑轮', '机械效率']],
    [/内能|比热容|热值|热机|内燃机|四冲程|冲程|做功冲程|压缩冲程|热机效率|热力学/, ['内能', '比热容', '热机', '热值', '热力学']],
    [/电荷|摩擦起电|串联|并联|电流表|电压表|电阻|滑动变阻器|欧姆定律|伏安法/, ['电荷', '串联', '并联', '电流', '电压', '电阻', '欧姆定律']],
    [/电功|电功率|额定功率|实际功率|焦耳定律|电热|电能表|千瓦时|kW·h/, ['电功', '电功率', '焦耳定律']],
    [/家庭电路|测电笔|试电笔|火线|零线|漏电|保险丝|安全用电/, ['家庭电路', '安全用电']],
    [/磁感线|磁场|地磁场|奥斯特|通电螺线管|安培定则|电磁铁|电动机|电磁感应|发电机/, ['磁', '通电螺线管', '电磁感应', '电动机']],
    [/粒子|夸克|原子核|质子|电子|宇宙|银河系|微观|尺度/, ['粒子', '宇宙', '分子', '原子']],
    [/导电|导热|绝缘体|导体|半导体|超导|材料/, ['电流', '电阻', '新材料', '物质']],
    [/万有引力|开普勒|第一宇宙速度|同步卫星|动量|冲量|碰撞|电场强度|电势|电容器|洛伦兹力|安培力|楞次定律|变压器|光电效应/, ['万有引力', '动量', '静电场', '洛伦兹力', '电磁感应', '变压器', '光电效应']]
  ],
  chem: [
    [/物理变化|化学变化|物理性质|化学性质/, ['化学变化', '物理变化', '化学性质']],
    [/酒精灯|量筒|试管|广口瓶|滴管|药匙|镊子|过滤|蒸发|加热|实验操作/, ['常见仪器', '基本实验操作']],
    [/空气成分|氧气|红磷|测定空气中氧气|木炭|硫|铁丝|制取氧气|高锰酸钾|过氧化氢/, ['空气', '氧气']],
    [/分子|原子|离子|质子|中子|电子|核电荷数|元素|元素周期表/, ['分子', '原子', '离子', '元素']],
    [/水的净化|明矾|活性炭|硬水|软水|肥皂水|电解水|水的组成/, ['水']],
    [/化学式|化合价|相对分子质量|化学用语/, ['化学式', '化合价']],
    [/质量守恒|化学方程式|配平|微观示意图/, ['质量守恒定律', '化学方程式']],
    [/金刚石|石墨|C₆₀|一氧化碳|二氧化碳|CO₂|CO|温室效应|还原氧化铜/, ['碳和碳的氧化物', '二氧化碳']],
    [/燃烧的条件|着火点|灭火|化石燃料|煤|石油|天然气|新能源/, ['燃烧', '燃料']],
    [/金属活动性|合金|生铁|钢|冶炼|铁生锈|防锈|置换反应/, ['金属', '金属活动性']],
    [/溶解度|饱和溶液|不饱和溶液|结晶|溶质质量分数|配制溶液/, ['溶液', '溶解度']],
    [/酸|碱|pH|指示剂|石蕊|酚酞|浓硫酸|氢氧化钠|氢氧化钙|中和反应/, ['酸', '碱', '中和反应']],
    [/碳酸钠|碳酸氢钠|碳酸钙|化肥|氮肥|磷肥|钾肥|复分解反应/, ['盐', '化肥', '复分解反应']],
    [/鉴别|检验|除杂|杂质|共存|干燥/, ['鉴别', '检验', '除杂', '离子共存']],
    [/物质的量|阿伏加德罗|N_?A|摩尔质量|摩尔体积/, ['物质的量', '气体摩尔体积']],
    [/氧化还原|化合价升降|氧化剂|还原剂|得失电子/, ['氧化还原']],
    [/原电池|电解池|电极反应|盐桥|电化学|化学平衡|平衡常数|水解|电离|Ksp/, ['电化学', '化学平衡', '离子平衡']],
    [/有机|同分异构|官能团|羟基|羧基|酯化|取代|加成|消去/, ['有机', '同分异构', '官能团']]
  ],
  cn: [
    [/字音|读音|加点字|字形|错别字|拼音|正楷|书写/, ['字音', '字形']],
    [/成语|词语|熟语|近义词|选词填空|词语使用/, ['词语', '词义']],
    [/语病|病句|没有语病|有语病|修改病句|搭配不当|成分残缺/, ['语病', '病句']],
    [/排序|衔接|填入横线|语句连贯|得体/, ['语句排序', '衔接', '语言表达']],
    [/标点|引号|顿号|分号|破折号|冒号/, ['标点']],
    [/修辞|比喻|拟人|排比|夸张|仿写|对偶|长句|短句|整句|散句/, ['修辞', '仿用', '变换句式']],
    [/漫画|图表|徽标|图文|流程图/, ['图文', '说明文阅读', '信息类文本阅读', '语言表达', '语句排序']],
    [/看法|谈谈你的|观点|感悟|启示|探究/, ['议论文阅读', '记叙文阅读', '语言表达']],
    [/名著|朝花夕拾|西游记|水浒|三国|红楼梦|红星照耀|钢铁|儒林外史|简·爱|艾青|文学常识|文化常识/, ['名著', '文学文化常识', '古代文化常识']],
    [/默写|名句|上下句|补写出|填空/, ['默写']],
    [/古诗|这首诗|词中|颔联|颈联|意象|炼字|赏析|情感/, ['古诗文阅读', '古代诗歌鉴赏', '意象']],
    [/文言文|断句|翻译|加粗的词|实词|虚词|一词多义|古今异义|通假/, ['文言文']],
    [/小说|散文|环境描写|人物形象|情节|线索|标题作用|艺术效果/, ['记叙文阅读', '文学类文本阅读']],
    [/议论文|论点|论据|论证方法|说明文|说明方法|说明顺序/, ['议论文阅读', '说明文阅读', '信息类文本阅读']],
    [/作文|写作|立意|材料.*自拟题目/, ['作文']]
  ],
  bio: [
    [/显微镜|原核|真核|细胞学说|生命系统|病毒/, ['走近细胞', '细胞']],
    [/糖类|脂质|蛋白质|氨基酸|核酸|DNA|RNA|无机盐|水/, ['组成细胞的分子']],
    [/细胞膜|细胞器|线粒体|叶绿体|核糖体|内质网|高尔基体|细胞核/, ['细胞的基本结构']],
    [/渗透|质壁分离|自由扩散|协助扩散|主动运输|胞吞|胞吐/, ['物质输入和输出']],
    [/酶|ATP|光合作用|光反应|暗反应|呼吸作用|有氧呼吸|无氧呼吸/, ['酶', 'ATP', '光合', '呼吸']],
    [/有丝分裂|减数分裂|细胞分化|衰老|凋亡|癌变/, ['细胞增殖', '细胞的生命历程', '减数分裂']],
    [/孟德尔|分离定律|自由组合|伴性遗传|显性|隐性|基因型|表现型/, ['遗传', '伴性遗传']],
    [/DNA复制|转录|翻译|密码子|中心法则|基因突变|染色体变异|育种|进化|自然选择/, ['基因', '变异', '进化']],
    [/内环境|稳态|神经调节|反射弧|突触|兴奋|激素|体液调节|免疫|抗原|抗体|植物激素|生长素/, ['稳态', '神经', '激素', '免疫', '植物']],
    [/种群|群落|生态系统|能量流动|物质循环|发酵|基因工程|PCR|克隆/, ['种群', '群落', '生态系统', '发酵', '基因工程']]
  ],
  politics: [
    [/青春|情绪|情感|友谊|师长|生命|集体|规则|责任|国家利益|宪法|法治/, ['青春', '情绪', '友谊', '生命', '集体', '规则', '责任', '法治', '宪法']],
    [/商品|价值|供求|价格|消费|所有制|国企|民营|市场经济|宏观调控|新发展理念|分配|社会保障/, ['经济', '所有制', '市场']],
    [/共产党|党的领导|人民代表大会|人大|政协|民族区域|基层群众|依法治国|政府|司法/, ['党的领导', '人民当家作主', '依法治国']],
    [/物质|意识|规律|联系|发展|矛盾|唯物辩证法|认识论|实践|真理|价值观|历史唯物/, ['探索世界', '规律', '矛盾', '认识社会', '价值']],
    [/文化|传统|民族精神|社会主义核心价值观|世界多极化|经济全球化|国际组织|专利|商标|著作权|合同|侵权|婚姻|继承|三段论|逻辑|推理/, ['文化', '国际', '商标', '合同', '逻辑']]
  ],
  hist: [
    [/北京人|河姆渡|半坡|夏商周|分封制|宗法制|百家争鸣|商鞅变法|秦始皇|汉武帝|丝绸之路|孝文帝|科举制|唐太宗|安史之乱|宋太祖|交子|行省|军机处|闭关锁国/, ['史前', '夏商周', '秦汉', '隋唐', '辽宋', '明清', '中华文明']],
    [/鸦片战争|太平天国|洋务运动|甲午|马关条约|戊戌变法|辛亥革命|五四运动|共产党成立|北伐|井冈山|长征|抗日|九一八|七七事变|解放战争/, ['晚清', '辛亥革命', '中国共产党', '抗日战争', '解放战争']],
    [/新中国|一五计划|三大改造|改革开放|十一届三中全会|经济特区|一国两制/, ['新中国', '改革开放']],
    [/文艺复兴|宗教改革|启蒙运动|新航路|英国资产阶级|美国独立|法国大革命|工业革命|马克思主义|巴黎公社|十月革命|凡尔赛|罗斯福新政|二战|冷战|多极化/, ['殖民', '资产阶级革命', '工业革命', '世界大战', '当代世界']]
  ],
  geo: [
    [/经纬网|比例尺|等高线|太阳高度|昼夜长短|正午太阳高度|地方时|区时|黄赤交角/, ['地球', '地图', '等高线', '宇宙中的地球']],
    [/热力环流|风向|气压带|风带|季风|锋面|气旋|反气旋|气候类型|降水/, ['大气', '气候']],
    [/水循环|洋流|厄尔尼诺|拉尼娜|河流补给|汛期|湖泊|咸水/, ['地球上的水', '洋流']],
    [/内力作用|外力作用|断层|褶皱|背斜|向斜|三角洲|喀斯特|风沙|冲积扇|冰川|垂直地带性|自然带/, ['地貌', '自然带', '植被']],
    [/人口迁移|人口增长|城镇化|城市功能区|农业区位|工业区位|交通运输|生态环境|水土流失|荒漠化|区域发展/, ['人口', '城镇', '农业', '工业', '交通', '区域']]
  ]
};

const _NODE_INDEX_CACHE = new Map();

function stripNodeMetaPrefix(text) {
  return String(text || '')
    .replace(GENERIC_FILLER_RE, ' ')
    .replace(/[()（）【】\[\]:：·•—\-_,，。、；;！!？?\s]+/g, ' ')
    .trim();
}

function getBucketIndex(stage, subjectKey) {
  const key = `${stage}:${subjectKey}`;
  if (_NODE_INDEX_CACHE.has(key)) return _NODE_INDEX_CACHE.get(key);

  const subj = FULL_MANUAL_CATALOG?.[stage]?.[subjectKey];
  const nodes = subj?.flatNodes || [];
  const N = nodes.length;
  const df = new Map();
  const enStopSet = new Set([
    'the', 'and', 'for', 'with', 'that', 'this', 'what', 'how', 'who', 'did', 'was',
    'were', 'are', 'you', 'she', 'her', 'his', 'ing', 'from', 'into', 'have', 'has',
    'had', 'not', 'but', 'there', 'be', 'to', 'of', 'in', 'on', 'at', 'an', 'is', 'it'
  ]);
  const entries = nodes.map((n, idx) => {
    const chCore = stripNodeMetaPrefix(n.chapterTitle);
    const titleCore = stripNodeMetaPrefix(n.title);
    const combinedCore = `${chCore} ${titleCore}`.trim();
    const grams = new Set();
    const zhSeqs = combinedCore.match(/[\u4e00-\u9fa5]{2,}/g) || [];
    for (const seq of zhSeqs) {
      for (let i = 0; i < seq.length - 1; i++) {
        const bg = seq.slice(i, i + 2);
        if (!STOP_BIGRAMS.has(bg)) grams.add(bg);
        if (i < seq.length - 2) grams.add(seq.slice(i, i + 3));
      }
    }
    const enTokens = (combinedCore.match(/[A-Za-z]{2,}/g) || []).map(w => w.toLowerCase());
    for (const w of enTokens) {
      if (subjectKey === 'en' && enStopSet.has(w)) continue;
      grams.add(w);
    }
    for (const g of grams) df.set(g, (df.get(g) || 0) + 1);
    const phrases = combinedCore
      .split(/\s+/)
      .map(s => s.replace(/[^\u4e00-\u9fa5A-Za-z0-9]/g, '').toLowerCase())
      .filter(s => s.length >= 2 && !(subjectKey === 'en' && enStopSet.has(s)));
    return {
      node: n,
      idx,
      chCore,
      titleCore,
      combinedCore,
      combinedLower: combinedCore.toLowerCase(),
      grams,
      phrases
    };
  });

  const idf = new Map();
  for (const [g, count] of df.entries()) {
    idf.set(g, Math.log(1 + N / (1 + count)));
  }

  const indexObj = { nodes, entries, idf };
  _NODE_INDEX_CACHE.set(key, indexObj);
  return indexObj;
}

export function cleanQuestionAnalysisForMatching(analysis) {
  let s = String(analysis || '').trim();
  if (!s || /按《(?:考点)?过关手册》/.test(s) || /^略（待教师核校/.test(s)) return '';
  s = s
    .replace(/【(?:铭师解析|答案|分析|详解|解析|考点|点评|点睛)】/g, ' ')
    .replace(/(?:^|\s)(?:解|证明|分析|详解|答案)[:：]/g, ' ')
    .replace(/本题考查(?:了)?/g, ' ')
    .replace(/故选[:：]?\s*[A-D][.．、]?/g, ' ')
    .trim();
  return s;
}

/**
 * 逐题独立检索 Top-K（默认 15 个）最相关《过关手册》细分题型候选节点。
 * 严格只使用单题自身题干+选项+真实解析，绝不混入整卷标题或默认占位解析。
 */
export function retrieveTopKManualNodes(stage, subjectKey, questionInput = {}, k = 15) {
  const safeStage = stage === 'junior' ? 'junior' : 'senior';
  const safeSubj = FULL_MANUAL_CATALOG?.[safeStage]?.[subjectKey] ? subjectKey : 'math';
  const indexObj = getBucketIndex(safeStage, safeSubj);
  const { entries, idf } = indexObj;
  if (!entries.length) return [];

  const normMatchInput = s => String(s || '')
    .replace(/([\u4e00-\u9fa5])\s+(?=[\u4e00-\u9fa5])/g, '$1')
    .replace(/[’‘]/g, "'");
  const stem = normMatchInput(questionInput.stem || questionInput.stem_text || '');
  const opts = normMatchInput(
    Array.isArray(questionInput.options)
      ? questionInput.options.join(' ')
      : String(questionInput.options_json || questionInput.options || '')
  );
  const scope = normMatchInput(questionInput.scope || '');
  const evidence = normMatchInput(questionInput.evidence || '');
  const qType = String(questionInput.questionType || questionInput.question_type || '');
  const cleanedAnalysis = normMatchInput(cleanQuestionAnalysisForMatching(questionInput.analysis || questionInput.analysis_text || ''));

  const primaryText = `${stem} ${opts} ${scope} ${evidence}`.trim();
  const fullText = `${primaryText} ${cleanedAnalysis}`.trim();

  // 1. 提取主文本与解析文本的加权词元
  const extractTokens = txt => {
    const tokens = new Set();
    const zhSeqs = String(txt || '').slice(0, 600).match(/[\u4e00-\u9fa5]{2,}/g) || [];
    for (const seq of zhSeqs) {
      for (let i = 0; i < seq.length - 1; i++) {
        const bg = seq.slice(i, i + 2);
        if (!STOP_BIGRAMS.has(bg)) tokens.add(bg);
        if (i < seq.length - 2) tokens.add(seq.slice(i, i + 3));
      }
    }
    const enStop = new Set([
      'the', 'and', 'for', 'with', 'that', 'this', 'what', 'how', 'who', 'did', 'was',
      'were', 'are', 'you', 'she', 'her', 'his', 'ing', 'from', 'into', 'have', 'has',
      'had', 'not', 'but', 'there', 'be', 'to', 'of', 'in', 'on', 'at', 'an', 'is', 'it'
    ]);
    const enWords = (String(txt || '').match(/[A-Za-z]{2,}/g) || []).map(w => w.toLowerCase());
    for (const w of enWords) {
      if (safeSubj === 'en' && enStop.has(w)) continue;
      tokens.add(w);
    }
    return tokens;
  };

  const primaryTokens = extractTokens(primaryText);
  const analysisTokens = extractTokens(cleanedAnalysis);

  // 2. 运行 16 科专业关键词/公式信号规则
  const rules = SUBJECT_SIGNAL_RULES[safeSubj] || [];
  const boostedTargets = [];
  for (const [regex, keywords] of rules) {
    if (regex.test(primaryText)) {
      boostedTargets.push({ keywords, weight: 14.0 });
    } else if (cleanedAnalysis && regex.test(cleanedAnalysis)) {
      boostedTargets.push({ keywords, weight: 6.5 });
    }
  }

  // 3. 逐节点打分
  const primaryLower = primaryText.replace(/\s+/g, '').toLowerCase();
  const fullLower = fullText.replace(/\s+/g, '').toLowerCase();
  const stemHash = parseInt(computeTextHash(stem || fullText).slice(3, 11), 16) || 0;

  const scored = entries.map(entry => {
    let score = 0;

    // IDF 加权 bigram/trigram 重合度
    for (const t of primaryTokens) {
      if (entry.grams.has(t)) {
        score += (t.length >= 3 ? 2.2 : 1.1) * (idf.get(t) || 1.0);
      }
    }
    for (const t of analysisTokens) {
      if (!primaryTokens.has(t) && entry.grams.has(t)) {
        score += (t.length >= 3 ? 0.9 : 0.45) * (idf.get(t) || 1.0);
      }
    }

    // 节点完整核心短语在题干中的精确命中
    for (const ph of entry.phrases) {
      if (ph.length >= 2 && primaryLower.includes(ph)) {
        score += 5.0 + ph.length * 0.8;
      } else if (ph.length >= 2 && fullLower.includes(ph)) {
        score += 2.2 + ph.length * 0.4;
      }
    }

    // 专业信号规则命中加分（优先匹配节点 title，其次 chapterTitle）
    const titleLower = entry.titleCore.toLowerCase();
    const chLower = entry.chCore.toLowerCase();
    for (const { keywords, weight } of boostedTargets) {
      let hit = false;
      for (const kw of keywords) {
        const kwL = kw.toLowerCase();
        if (titleLower.includes(kwL)) {
          score += weight;
          hit = true;
          break;
        }
        if (chLower.includes(kwL)) {
          score += weight * 0.72;
          hit = true;
          break;
        }
      }
      if (hit && keywords.length > 1) {
        // 如果同时命中更细分的二级关键词，额外微调拉开区分度
        const subHits = keywords.filter(kw => entry.combinedLower.includes(kw.toLowerCase())).length;
        score += subHits * 1.4;
      }
    }

    // 题型标签强约束加减分：先锁题型再选考点，防止几何证明落入纯代数计算、作图落入选择等错位
    if (qType === '写作' && /作文|书面表达|写作/.test(entry.combinedCore)) score += 16;
    if (qType === '实验' && /实验|探究/.test(entry.combinedCore)) score += 9;
    if (qType === '阅读' && /阅读|鉴赏|文言/.test(entry.combinedCore)) score += 9;
    if (qType === '证明') {
      if (/证明|判定|性质|全等|相似|切线|垂直|平行|推论|定理/.test(entry.combinedCore)) score += 10;
      if (/计算|化简求值|混合运算|口算|列式|四则/.test(entry.combinedCore) && !/证明|全等|相似|几何/.test(entry.combinedCore)) {
        score -= 12;
      }
    }
    if (qType === '作图') {
      if (/作图|尺规|画图|对称|平移|旋转|光路|电路图|受力/.test(entry.combinedCore)) score += 14;
    }
    if (qType === '计算') {
      if (/计算|求值|化简|方程|不等式|运算|求解/.test(entry.combinedCore)) score += 8;
      if (/证明|全等判定|尺规作图/.test(entry.combinedCore) && !/计算|求值/.test(entry.combinedCore)) {
        score -= 10;
      }
    }
    if (qType === '压轴') {
      if (entry.node.difficultyTag === '压轴' || /压轴|综合|动点|最值|存在性|培优/.test(entry.combinedCore)) score += 10;
    }

    // 若英语未出现“单词表/短语汇总”，适度降低巨型单词表节点优先级，避免吸走全部普通题
    if (safeSubj === 'en' && /单词表/.test(entry.node.title) && !/单词表/.test(fullText)) {
      score *= 0.25;
    }

    return { entry, score };
  });

  scored.sort((a, b) => {
    if (Math.abs(b.score - a.score) > 1e-6) return b.score - a.score;
    // 平分时使用基于题干的确定性偏移而非固定落入 nodes[0]
    const da = (a.entry.idx + stemHash) % entries.length;
    const db = (b.entry.idx + stemHash) % entries.length;
    return da - db;
  });

  return scored.slice(0, Math.max(1, k)).map(({ entry, score }) => ({
    nodeId: entry.node.nodeId,
    chapterTitle: entry.node.chapterTitle,
    title: entry.node.title,
    difficultyTag: entry.node.difficultyTag,
    score: Number(score.toFixed(2))
  }));
}

function extractJsonArraySafe(rawText) {
  const s = String(rawText || '').trim();
  if (!s) return null;
  try {
    const direct = JSON.parse(s);
    if (Array.isArray(direct)) return direct;
    if (direct && Array.isArray(direct.items)) return direct.items;
    if (direct && Array.isArray(direct.matches)) return direct.matches;
    if (direct && Array.isArray(direct.results)) return direct.results;
  } catch (_) {}
  for (let i = 0; i < s.length; i++) {
    if (s[i] !== '[') continue;
    for (let j = s.length - 1; j > i; j--) {
      if (s[j] !== ']') continue;
      try {
        const parsed = JSON.parse(s.slice(i, j + 1));
        if (Array.isArray(parsed)) return parsed;
      } catch (_) {}
      break;
    }
    // 也尝试逐个匹配的 ']' 防止后面多余文字
    let depth = 0;
    let inStr = false;
    let esc = false;
    for (let k = i; k < s.length; k++) {
      const ch = s[k];
      if (esc) { esc = false; continue; }
      if (ch === '\\') { esc = true; continue; }
      if (ch === '"') { inStr = !inStr; continue; }
      if (inStr) continue;
      if (ch === '[') depth += 1;
      else if (ch === ']') {
        depth -= 1;
        if (depth === 0) {
          try {
            const parsed = JSON.parse(s.slice(i, k + 1));
            if (Array.isArray(parsed) && parsed.length && typeof parsed[0] === 'object') return parsed;
          } catch (_) {}
          break;
        }
      }
    }
  }
  return null;
}

/**
 * 二阶段精选：优先经统一 AI 服务层（OpenAI 优先 + Cloudflare 兜底），从每道题各自的 Top-15 候选细分题型中逐题选出最匹配的唯一节点。
 */
export async function aiSelectBestNodesForQuestions(
  itemsWithCandidates = [],
  aiBinding = null,
  textModel = '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
  options = {}
) {
  const results = new Map();
  if (!Array.isArray(itemsWithCandidates) || !itemsWithCandidates.length) return results;

  // 默认先用 Top-1 候选作为安全基线
  for (const item of itemsWithCandidates) {
    const first = item.candidates?.[0];
    if (first) {
      results.set(item.qIndex, { node: first, method: 'top1_retrieval' });
    }
  }
  if (!aiBinding) return results;

  const isUnifiedService = typeof aiBinding.generate === 'function';
  const CHUNK_SIZE = 6;
  const fallbackModel = '@cf/meta/llama-3.1-8b-instruct-fp8';
  const sysContent = '你是中国中小学教研专家。为每道题从它自己的15个候选中选出最准确的1个nodeId。必须严格遵循每道题已锁定的题型（如“证明”题不得选纯代数“计算”节点，“作图”题优先作图/画图节点），严禁整卷选同一节点，严禁编造nodeId。只输出JSON数组，不要任何解释文字：[{"qIndex":0,"nodeId":"..."}]';

  const runChunkWithModel = async (modelId, promptLines) => {
    if (isUnifiedService) {
      const res = await aiBinding.generate({
        requestId: options.requestId || undefined,
        endpoint: options.endpoint || '/api/v1/admin/match-nodes-ai',
        taskType: 'node_classification',
        role: options.role || 'admin',
        systemPrompt: sysContent,
        userText: promptLines,
        maxOutputTokens: 768,
        temperature: 0.05,
        timeoutMs: 24000,
        payloadSummary: { chunkCount: CHUNK_SIZE }
      });
      return String(res?.text || '');
    }

    let timer;
    try {
      const aiRes = await Promise.race([
        aiBinding.run(modelId, {
          messages: [
            { role: 'system', content: sysContent },
            { role: 'user', content: promptLines }
          ],
          max_tokens: 768,
          temperature: 0.05
        }),
        new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('ai_match_timeout')), 24000); })
      ]);
      const rawText = typeof aiRes?.response === 'string'
        ? aiRes.response
        : (aiRes?.choices?.[0]?.message?.content || JSON.stringify(aiRes?.response ?? aiRes ?? ''));
      return rawText;
    } finally {
      clearTimeout(timer);
    }
  };

  for (let start = 0; start < itemsWithCandidates.length; start += CHUNK_SIZE) {
    const chunk = itemsWithCandidates.slice(start, start + CHUNK_SIZE);
    const promptLines = chunk.map((item, localIdx) => {
      const qText = String(item.questionSummary || '').replace(/\s+/g, ' ').slice(0, 160);
      const candLines = (item.candidates || []).slice(0, 15).map(c =>
        `  ${c.nodeId} | ${c.chapterTitle} - ${c.title}`
      ).join('\n');
      return `Q${localIdx} (${item.questionType || '综合'}): ${qText}\n候选:\n${candLines}`;
    }).join('\n\n');

    let rawText = '';
    try {
      rawText = await runChunkWithModel(textModel, promptLines);
    } catch (primaryErr) {
      if (!isUnifiedService && textModel !== fallbackModel) {
        try {
          rawText = await runChunkWithModel(fallbackModel, promptLines);
        } catch (fallbackErr) {
          results._lastAiError = String(fallbackErr?.message || primaryErr?.message || primaryErr || 'ai_error');
          continue;
        }
      } else {
        results._lastAiError = String(primaryErr?.message || primaryErr || 'ai_error');
        continue;
      }
    }

    const chosen = extractJsonArraySafe(rawText);
    let hitAny = false;
    if (Array.isArray(chosen)) {
      for (const rec of chosen) {
        const qIdx = Number(String(rec?.qIndex ?? '').replace(/^Q/i, ''));
        const chosenId = String(rec?.nodeId || '').trim();
        const item = (Number.isInteger(qIdx) && qIdx >= 0 && qIdx < chunk.length)
          ? chunk[qIdx]
          : chunk.find(x => x.qIndex === qIdx);
        if (!item) continue;
        const validNode = (item.candidates || []).find(c => c.nodeId === chosenId);
        if (validNode) {
          results.set(item.qIndex, { node: validNode, method: 'ai_top15' });
          hitAny = true;
        }
      }
    }
    if (!hitAny && !results._lastAiError) {
      results._lastAiError = `unparsed_ai_resp: ${String(rawText || '').slice(0, 140)}`;
    }
  }
  return results;
}

// ==================== 1. 智能切题 + 难度分类 + 一二级查重预览 ====================
export async function splitAndClassifyDocument({
  rawText = '',
  stage = 'senior',
  subjectKey = 'math',
  aiBinding = null,
  aiService = null,
  role = 'admin',
  endpoint = '/api/v1/admin/ingest-preview',
  requestId = '',
  existingQuestions = []
}) {
  const safeStage = stage === 'junior' ? 'junior' : 'senior';
  const safeSubj = FULL_MANUAL_CATALOG?.[safeStage]?.[subjectKey] ? subjectKey : 'math';

  // 若文本无明显题号且内容较长，并启用 AI 服务，可先尝试让 AI 拆成标准题号段
  let textToSplit = String(rawText || '').trim();
  const endSplit = splitEndAnswersSection(textToSplit);
  textToSplit = endSplit.bodyText;
  let blocks = splitRawExamBlocks(textToSplit);

  const activeService = aiService || (aiBinding && typeof aiBinding.generate === 'function' ? aiBinding : null);
  if (blocks.length === 1 && textToSplit.length > 180 && (activeService || aiBinding)) {
    try {
      const splitSys = '将下面试卷文本按独立题目拆分成严格JSON数组：[{"stem":"题干","options":["A..."],"answer":"...","analysis":"...","difficulty":"基础|中等|压轴"}]。严禁改动题干数值，只输出JSON数组。';
      let rawResp = '';
      if (activeService) {
        const res = await activeService.generate({
          requestId: requestId || undefined,
          endpoint,
          taskType: 'question_split',
          role,
          systemPrompt: splitSys,
          userText: textToSplit.slice(0, 3500),
          maxOutputTokens: 1500,
          temperature: 0.1,
          timeoutMs: 18000,
          payloadSummary: { stage: safeStage, subjectKey: safeSubj, charCount: textToSplit.length }
        });
        rawResp = String(res?.text || '');
      } else {
        let timer;
        const aiRes = await Promise.race([
          aiBinding.run('@cf/meta/llama-3.3-70b-instruct-fp8-fast', {
            messages: [
              { role: 'system', content: splitSys },
              { role: 'user', content: textToSplit.slice(0, 3500) }
            ],
            max_tokens: 1500,
            temperature: 0.1
          }),
          new Promise((_, reject) => { timer = setTimeout(() => reject(new Error('timeout')), 10000); })
        ]).finally(() => clearTimeout(timer));
        rawResp = String(aiRes?.response || '');
      }

      const m = rawResp.match(/\[[\s\S]*\]/);
      if (m) {
        const arr = JSON.parse(m[0]);
        if (Array.isArray(arr) && arr.length >= 2) {
          blocks = arr.map((it, i) => `${i + 1}. ${it.stem || ''}\n${(it.options || []).join('\n')}\n【答案】${it.answer || ''}\n【解析】${it.analysis || ''}`);
        }
      }
    } catch (_) { /* keep rule-based blocks */ }
  }

  // 构建参考防重基准池（D1 题库 + 内置种子真题）
  const referencePool = [
    ...SEED_QUESTION_BANK.filter(q => q.stage === safeStage && q.subjectKey === safeSubj).map(q => ({
      qId: q.qId,
      stem: q.stem,
      textHash: computeTextHash(q.stem)
    })),
    ...(existingQuestions || []).map(q => ({
      qId: q.q_id || q.qId,
      stem: q.stem_text || q.stem,
      textHash: q.text_hash || computeTextHash(q.stem_text || q.stem)
    }))
  ];

  const useSeqDirect = endSplit.seqEntries.length > endSplit.ansMap.size || endSplit.seqEntries.length === blocks.length;
  const parsedEntries = [];
  blocks.slice(0, 60).forEach((blk, idx) => {
    const seqCand = useSeqDirect && idx < endSplit.seqEntries.length ? endSplit.seqEntries[idx] : null;
    const parsed = parseSingleQuestionBlock(blk, endSplit.ansMap, seqCand);
    if (!parsed.stem || !parsed.hasCompleteSolution) return;
    const candidates = retrieveTopKManualNodes(safeStage, safeSubj, parsed, 15);
    parsedEntries.push({
      idx,
      parsed,
      candidates,
      questionType: parsed.questionType,
      questionSummary: `${parsed.stem} ${(parsed.options || []).join(' ')} ${cleanQuestionAnalysisForMatching(parsed.analysis)}`.trim()
    });
  });

  // 二阶段逐题 AI 精选：从每题各自 Top-15 候选中选出最匹配细分题型
  const aiSelectionMap = await aiSelectBestNodesForQuestions(
    parsedEntries.map((e, i) => ({
      qIndex: i,
      questionType: e.questionType,
      questionSummary: e.questionSummary,
      candidates: e.candidates
    })),
    activeService || aiBinding,
    '@cf/meta/llama-3.3-70b-instruct-fp8-fast',
    { requestId, endpoint, role }
  );

  const items = [];
  let cleanCount = 0;
  let semanticWarningCount = 0;
  let exactDuplicateCount = 0;

  parsedEntries.forEach((entry, i) => {
    const { parsed, candidates } = entry;
    const picked = aiSelectionMap.get(i)?.node || candidates[0] || null;
    const difficulty = inferDifficulty(parsed.stem, parsed.questionType);
    const textHash = computeTextHash(parsed.stem);
    const semanticSig = computeSemanticSignature(parsed.stem);

    // 执行一级（指纹精准查重）+ 二级（>=85% 语义相似度比对）
    let bestSim = 0;
    let bestMatch = null;
    let exactHit = referencePool.find(r => r.textHash === textHash) || null;

    if (exactHit) {
      bestSim = 1.0;
      bestMatch = exactHit;
    } else {
      for (const ref of referencePool) {
        const sim = computeSimilarityScore(parsed.stem, ref.stem);
        if (sim > bestSim) {
          bestSim = sim;
          bestMatch = ref;
        }
      }
    }

    // 同一批上传文档内部也互相防重
    for (const prev of items) {
      if (prev.textHash === textHash) {
        exactHit = { qId: prev.tempId, stem: prev.stem };
        bestSim = 1.0;
        bestMatch = exactHit;
        break;
      }
      const sim = computeSimilarityScore(parsed.stem, prev.stem);
      if (sim > bestSim) {
        bestSim = sim;
        bestMatch = { qId: prev.tempId, stem: prev.stem };
      }
    }

    const similarityPct = Math.round(bestSim * 100);
    let dedupStatus = 'clean';
    let defaultDecision = 'approve';
    if (exactHit || bestSim >= 0.995) {
      dedupStatus = 'exact_duplicate';
      defaultDecision = 'discard';
      exactDuplicateCount += 1;
    } else if (bestSim >= 0.85) {
      dedupStatus = 'semantic_warning';
      defaultDecision = 'variant';
      semanticWarningCount += 1;
    } else {
      cleanCount += 1;
    }

    items.push({
      tempId: `tmp_${i + 1}_${textHash.slice(-6)}`,
      seq: i + 1,
      stage: safeStage,
      subjectKey: safeSubj,
      questionType: parsed.questionType,
      difficulty,
      manualNodeId: picked?.nodeId || `${safeStage}_${safeSubj}_c1_i1`,
      manualNodeTitle: picked?.title || '综合题型',
      chapterTitle: picked?.chapterTitle || '',
      candidateNodes: candidates.slice(0, 5),
      stem: parsed.stem,
      options: parsed.options,
      answer: parsed.answer,
      analysis: parsed.analysis,
      textHash,
      semanticSig,
      similarityPct,
      dedupStatus,
      similarTo: bestMatch ? { qId: bestMatch.qId, stem: String(bestMatch.stem || '').slice(0, 80) } : null,
      defaultDecision
    });
  });

  return {
    items,
    summary: {
      total: items.length,
      cleanCount,
      semanticWarningCount,
      exactDuplicateCount
    }
  };
}

// ==================== 2. 三级防重：【全库一键深度查重清理】 ====================
export async function runDeepBankDeduplication(db, { previewOnly = false } = {}) {
  if (!db) {
    return { scannedCount: 0, exactRemovedCount: 0, variantMarkedCount: 0, details: [] };
  }

  const res = await db.prepare(
    `SELECT q_id, stage, subject_key, stem_text, text_hash, is_variant, variant_of_id, review_status
     FROM question_bank WHERE review_status != 'discarded' ORDER BY created_at ASC`
  ).all();
  const rows = res?.results || [];

  const canonicalPool = SEED_QUESTION_BANK.map(q => ({
    qId: q.qId,
    stage: q.stage,
    subjectKey: q.subjectKey,
    stem: q.stem,
    textHash: computeTextHash(q.stem)
  }));

  let exactRemovedCount = 0;
  let variantMarkedCount = 0;
  const details = [];
  const updateStmts = [];

  for (const row of rows) {
    const hash = row.text_hash || computeTextHash(row.stem_text);
    const sameBucket = canonicalPool.filter(c => c.stage === row.stage && c.subjectKey === row.subject_key);

    const exactHit = sameBucket.find(c => c.textHash === hash || computeSimilarityScore(row.stem_text, c.stem) >= 0.995);
    if (exactHit) {
      exactRemovedCount += 1;
      details.push({
        qId: row.q_id,
        action: 'discarded_exact',
        matchedId: exactHit.qId,
        similarityPct: 100,
        stemPreview: String(row.stem_text || '').slice(0, 50)
      });
      updateStmts.push(
        db.prepare(`UPDATE question_bank SET review_status = 'discarded' WHERE q_id = ?`).bind(row.q_id)
      );
      continue;
    }

    let bestSim = 0;
    let bestHit = null;
    for (const c of sameBucket) {
      const sim = computeSimilarityScore(row.stem_text, c.stem);
      if (sim > bestSim) {
        bestSim = sim;
        bestHit = c;
      }
    }

    if (bestSim >= 0.85 && bestHit && Number(row.is_variant) === 0) {
      variantMarkedCount += 1;
      details.push({
        qId: row.q_id,
        action: 'marked_variant',
        matchedId: bestHit.qId,
        similarityPct: Math.round(bestSim * 100),
        stemPreview: String(row.stem_text || '').slice(0, 50)
      });
      updateStmts.push(
        db.prepare(`UPDATE question_bank SET is_variant = 1, variant_of_id = ? WHERE q_id = ?`).bind(bestHit.qId, row.q_id)
      );
    }

    canonicalPool.push({
      qId: row.q_id,
      stage: row.stage,
      subjectKey: row.subject_key,
      stem: row.stem_text,
      textHash: hash
    });
  }

  if (!previewOnly) {
    for (let i = 0; i < updateStmts.length; i += 60) {
      await db.batch(updateStmts.slice(i, i + 60));
    }
  }

  return {
    scannedCount: rows.length,
    exactRemovedCount,
    variantMarkedCount,
    details: details.slice(0, 30)
  };
}
