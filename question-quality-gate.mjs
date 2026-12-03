/**
 * 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
 * 题库入库与巡检共享质量门禁（跨学科污染 / 残缺题 / 英语听力 / 英语语篇拆散单题 / 高中历史五要素）
 */

import { FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import explanationFormat from './explanation-format.js';

const { SENIOR_EN_HEADINGS = [] } = explanationFormat;

const EXACT_NODE_INFO_MAP = (() => {
  const m = new Map();
  for (const st of ['junior', 'senior']) {
    for (const subj of Object.values(FULL_MANUAL_CATALOG?.[st] || {})) {
      for (const n of (subj.flatNodes || [])) {
        m.set(n.nodeId, n);
      }
    }
  }
  return m;
})();

export const SUBJECT_CN_MAP = {
  cn: '语文', math: '数学', en: '英语', phys: '物理',
  chem: '化学', politics: '道德与法治/政治', bio: '生物',
  hist: '历史', geo: '地理'
};

export const SUBJECT_SIGNALS = {
  math: {
    strong: /函数单调性|极值点|导函数|圆锥曲线|椭圆|双曲线|抛物线|等差数列|等比数列|二项式定理|全等三角形|相似三角形|一次函数|二次函数|反比例函数|一元二次方程|平面向量|正弦定理|余弦定理|立体几何|二面角|概率分布列|复数的模/,
    exclusive: /已知函数\s*\$?f\(x\)|不等式.*恒成立|向量\s*\\?vec|外接圆半径|抛物线的准线|等比数列的公比/
  },
  phys: {
    strong: /牛顿第二定律|动能定理|动量守恒|机械能守恒|洛伦兹力|安培力|法拉第电磁感应|楞次定律|闭合电路欧姆定律|电阻率|光电效应|遏止电压|简谐横波|理想变压器|凸透镜成像|滑动摩擦力|匀速直线运动/,
    exclusive: /光电效应|遏止电压|安培力|洛伦兹力|牛顿第[一二三]定律|热力学第[一二]定律|比热容|托里拆利/
  },
  chem: {
    strong: /化学方程式|离子方程式|氧化还原反应|物质的量|阿伏加德罗|摩尔质量|化学平衡|原电池|电解池|电解质溶液|元素周期律|金属钠|碳酸钠|浓硫酸|高锰酸钾|核素|同位素/,
    exclusive: /化学方程式|离子方程式|阿伏加德罗常数|原电池|电解池|氧化还原反应|元素周期表/
  },
  bio: {
    strong: /有丝分裂|减数分裂|细胞膜|细胞器|线粒体|叶绿体|光合作用|细胞呼吸|基因表达|遗传信息|转录|翻译|自由组合定律|伴性遗传|内环境稳态|体液免疫|细胞免疫|生态系统的稳定性|PCR扩增/,
    exclusive: /线粒体|叶绿体|内环境稳态|自由组合定律|噬菌体侵染细菌|神经递质|抗利尿激素/
  },
  hist: {
    strong: /《南京条约》|《马关条约》|《辛丑条约》|洋务运动|戊戌变法|辛亥革命|五四运动|抗日战争|解放战争|改革开放|文艺复兴|启蒙运动|工业革命|十月革命|冷战|商鞅变法|分封制|郡县制|科举制/,
    exclusive: /《马关条约》|《南京条约》|《辛丑条约》|戊戌变法|商鞅变法|郡县制与分封制|洋务运动/
  },
  politics: {
    strong: /社会主义市场经济|宏观调控|财政政策|货币政策|人民代表大会制度|全过程人民民主|依法治国|矛盾的对立统一|唯物辩证法|实践与认识|价值观|社会主义核心价值观|人类命运共同体|依法维权|遗赠扶养协议|法定继承/,
    exclusive: /人民代表大会制度|全过程人民民主|社会主要矛盾|遗赠扶养协议|基层群众自治制度|宏观调控/
  },
  geo: {
    strong: /等高线|等压线|锋面气旋|气压带|风带|季风气候|地中海气候|洋流|板块构造|热力环流|水循环|区位因素|城市化|产业转移|经纬度|正午太阳高度|昼夜长短/,
    exclusive: /等压线图|锋面气旋|气压带和风带|正午太阳高度角|经纬网|季风环流/
  },
  cn: {
    strong: /下列词语中加点字|没有语病的一句|病句|成语使用|文言文阅读|古代诗歌鉴赏|默写下列名篇名句|名著导读|修辞手法|记叙文阅读|议论文阅读|字音和字形/,
    exclusive: /下列各组词语中.*注音|没有语病的一项|文言实词|通假字|古今异义|名篇名句默写/
  }
};

function stripLatexCommands(text) {
  return String(text || '')
    .replace(/\\(?:frac|sqrt|text|mathrm|mathbf|mathit|left|right|begin|end|cdot|times|div|pm|mp|le|ge|ne|approx|equiv|sim|propto|infty|partial|nabla|sum|prod|int|lim|sin|cos|tan|cot|sec|csc|log|ln|lg|exp|Delta|alpha|beta|gamma|theta|lambda|mu|omega|phi|psi|rho|sigma|tau|pi|varepsilon|rightarrow|longrightarrow|uparrow|downarrow|xrightarrow|xleftarrow|overset|underset|overline|underline|vec|hat|bar|angle|triangle|perp|parallel|odot|degree|circ|quad|qquad|hspace|vspace)\b/g, ' ')
    .replace(/[\u0000-\u001f]/g, ' ');
}

function normalizeQuestionFields(q) {
  let opts = [];
  if (Array.isArray(q.options)) {
    opts = q.options.map(x => String(x || ''));
  } else if (q.options_json) {
    try { opts = JSON.parse(q.options_json || '[]'); } catch (_) {}
  }
  return {
    stage: String(q.stage || 'senior'),
    subjectKey: String(q.subjectKey || q.subject_key || ''),
    manualNodeId: String(q.manualNodeId || q.manual_node_id || ''),
    questionType: String(q.questionType || q.question_type || ''),
    stem: String(q.stem ?? q.stem_text ?? '').trim(),
    options: Array.isArray(opts) ? opts : [],
    answer: String(q.answer ?? q.answer_text ?? '').trim(),
    analysis: String(q.analysis ?? q.analysis_text ?? '').trim(),
    sourceFileName: String(q.sourceFileName || q.source_file_name || ''),
    oversizeAnalysisTruncated: Boolean(q.oversizeAnalysisTruncated)
  };
}

/**
 * 识别英语听力题（节点含“听力”或题干含“听下面对话/独白/听力材料/录音文本”等）
 */
export function inspectEnglishListening(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  if (q.subjectKey !== 'en') return { isListening: false };
  const nodeInfo = q.manualNodeId ? EXACT_NODE_INFO_MAP.get(q.manualNodeId) : null;
  const nodeText = nodeInfo ? `${nodeInfo.chapterTitle || ''} ${nodeInfo.title || ''}` : '';
  const body = `${q.questionType} ${q.stem} ${q.analysis} ${q.sourceFileName}`;

  if (/听力/.test(nodeText)) {
    return { isListening: true, reason: `手册节点含“听力”(${nodeInfo.title})` };
  }
  if (/听力/.test(q.questionType)) {
    return { isListening: true, reason: `题型为听力(${q.questionType})` };
  }
  const m = body.match(/听下面(?:一|两|\d+)?段?(?:对话|独白|材料|短文|小对话|长对话)|听力材料|录音文本|听力原文|听录音|你将听到|听下面句子/);
  if (m) {
    return { isListening: true, reason: `含英语听力文本特征“${m[0]}”` };
  }
  return { isListening: false };
}

/**
 * 统计剔除 LaTeX 指令和几何/物理字母标记后的英文散文占比
 */
export function computeAsciiLetterRatio(text) {
  const noLatex = stripLatexCommands(text).replace(/\\widehat\{[^}]+\}/g, ' ');
  const proseOnly = noLatex
    .replace(/(?:△|∠|⊙|\\odot|\\triangle|\\angle)\s*[A-Za-z]{1,5}\b/g, ' ')
    .replace(/\b[A-Z]{1,3}[₀₁₂₃\d']*\b/g, ' ')
    .replace(/\b(?:O[a-z]{1,4}|[a-z]{1,2}\d*)\b/g, ' ');
  const cleaned = proseOnly.replace(/\s+/g, '');
  if (!cleaned) return { ratio: 0, enLetters: 0, totalChars: 0, enWords: 0 };
  const enLetters = (cleaned.match(/[A-Za-z]/g) || []).length;
  const enWords = (proseOnly.match(/\b(?:[a-z]{4,}|[A-Z][a-z]{3,})\b/g) || []).length;
  return {
    ratio: enLetters / cleaned.length,
    enLetters,
    totalChars: cleaned.length,
    enWords
  };
}

/**
 * 检测跨学科污染
 */
export function inspectCrossSubjectQuestion(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  const subj = q.subjectKey;
  const combined = `${q.stem} ${q.options.join(' ')} ${q.analysis}`;
  const stemOnly = `${q.stem} ${q.options.join(' ')}`;
  const stats = computeAsciiLetterRatio(combined);
  const stemStats = computeAsciiLetterRatio(stemOnly);

  if (subj === 'geo' && stats.ratio > 0.40) {
    return {
      isPolluted: true,
      kind: 'geo_english_over_40pct',
      actualSubj: subj,
      suspectedSubj: 'en',
      detail: `地理题目文本英文字母占比 ${(stats.ratio * 100).toFixed(1)}% (>40%), 英文词 ${stats.enWords} 个`
    };
  }
  if (subj !== 'en' && (stats.ratio > 0.40 || stemStats.ratio > 0.45) && stats.enWords >= 12) {
    return {
      isPolluted: true,
      kind: 'non_en_english_over_40pct',
      actualSubj: subj,
      suspectedSubj: 'en',
      detail: `${SUBJECT_CN_MAP[subj] || subj}题目英文占比 ${(stats.ratio * 100).toFixed(1)}% (题干 ${(stemStats.ratio * 100).toFixed(1)}%), 英文词 ${stats.enWords} 个`
    };
  }

  if (subj === 'en' && stemStats.enWords < 4 && stemStats.enLetters < 15 && stemStats.totalChars > 18) {
    const isTranslationQ = /(?:（[A-Za-z\s,\-'.…]+）|_{4,}|翻译)/.test(stemOnly)
      || (/[A-Za-z]{3,}/.test(q.answer) && /（[^）]{1,20}）/.test(stemOnly));
    if (!isTranslationQ) {
      let bestOther = '';
      for (const [k, sig] of Object.entries(SUBJECT_SIGNALS)) {
        if (sig.strong.test(combined)) { bestOther = k; break; }
      }
      return {
        isPolluted: true,
        kind: 'en_missing_english_text',
        actualSubj: 'en',
        suspectedSubj: bestOther || 'unknown',
        detail: `英语题目题干英文词仅 ${stemStats.enWords} 个/字母 ${stemStats.enLetters} 个${bestOther ? `，疑似 ${SUBJECT_CN_MAP[bestOther]}` : ''}`
      };
    }
  }

  const ownStrong = SUBJECT_SIGNALS[subj]?.strong?.test(combined);
  if (subj !== 'en' && !ownStrong) {
    const src = q.sourceFileName;
    for (const [otherKey, sig] of Object.entries(SUBJECT_SIGNALS)) {
      if (otherKey === subj) continue;
      if ((subj === 'phys' && otherKey === 'chem') || (subj === 'chem' && otherKey === 'phys')) {
        if (/核反应|核素|同位素/.test(combined)) continue;
      }
      if ((subj === 'hist' && otherKey === 'politics') || (subj === 'politics' && otherKey === 'hist')) {
        continue;
      }
      if ((subj === 'geo' && otherKey === 'phys') || (subj === 'phys' && otherKey === 'geo')) {
        if (/大气|气压|光照/.test(combined)) continue;
      }
      const hits = combined.match(new RegExp(sig.exclusive.source, 'g')) || [];
      const srcHitsOther = (
        (otherKey === 'math' && /数学/.test(src)) ||
        (otherKey === 'phys' && /物理/.test(src)) ||
        (otherKey === 'chem' && /化学/.test(src)) ||
        (otherKey === 'bio' && /生物/.test(src)) ||
        (otherKey === 'hist' && /历史/.test(src)) ||
        (otherKey === 'politics' && /政治|道法|道德与法治/.test(src)) ||
        (otherKey === 'geo' && /地理/.test(src)) ||
        (otherKey === 'cn' && /语文/.test(src))
      );
      const srcHitsOwn = (
        (subj === 'math' && /数学/.test(src)) ||
        (subj === 'phys' && /物理/.test(src)) ||
        (subj === 'chem' && /化学/.test(src)) ||
        (subj === 'bio' && /生物/.test(src)) ||
        (subj === 'hist' && /历史/.test(src)) ||
        (subj === 'politics' && /政治|道法|道德与法治/.test(src)) ||
        (subj === 'geo' && /地理/.test(src)) ||
        (subj === 'cn' && /语文/.test(src))
      );
      if ((hits.length >= 2 && !srcHitsOwn) || (hits.length >= 1 && srcHitsOther && !srcHitsOwn)) {
        return {
          isPolluted: true,
          kind: 'cross_subject_mismatch',
          actualSubj: subj,
          suspectedSubj: otherKey,
          detail: `当前归属 ${SUBJECT_CN_MAP[subj] || subj}，但命中 ${SUBJECT_CN_MAP[otherKey]} 独占特征 [${hits.slice(0, 2).join(', ')}]（来源：${src.slice(0, 40)}）`
        };
      }
    }
  }

  return { isPolluted: false };
}

/**
 * 检测残缺题、截断占位、过短/敷衍解析、单空拆散多空题
 */
export function inspectIncompleteQuestion(rawRow, { enforceMinAnalysisLength = false } = {}) {
  const q = normalizeQuestionFields(rawRow);
  const subj = q.subjectKey;
  const stem = q.stem;
  const ans = q.answer;
  const ana = q.analysis;
  const opts = q.options;
  const reasons = [];

  if (q.oversizeAnalysisTruncated) {
    reasons.push('解析因超 2KB 限制被截断清空，禁止带残缺解析入库');
  }

  if (
    !ans ||
    /^(?:略|同上|同前|见解析|详见解析|暂无|待教师核校|如前所述)(?:$|[\s（(，,。\.：:])/.test(ans) ||
    /^(?:同上|如上题|见上题|略|暂无)[。\.！!]?$/.test(ans)
  ) {
    reasons.push(`答案疑似残缺/占位：“${ans.slice(0, 30)}”`);
  }

  const anaCompactLen = ana.replace(/\s+/g, '').length;
  const residualLazyMatch = ana.match(/(?:句意同上|解析同上|解释同上|用法同上|思路同上|考点同上|详见第\s*\d+\s*题|见第\s*\d+\s*题|如第\s*\d+\s*题|同第\s*\d+\s*题|参见第\s*\d+\s*题|与第\s*\d+\s*题相同)/)
    || ana.match(/(?:^|[，,。；;\s])(?:同上|同前)(?:$|[，,。；;\s])/);
  if (
    !ana ||
    /^(?:略|同上|同前|见前|详见上题|见上题|暂无|暂无解析|详见原卷参考解析|按《(?:考点)?过关手册》对应通法)(?:$|[\s（(，,。\.：:])/.test(ana) ||
    /超长部分已按 D1 单题 2KB 上限安全截断/.test(ana) ||
    /^(?:略|同上|详见上题)[。\.！!]?$/.test(ana) ||
    residualLazyMatch ||
    (enforceMinAnalysisLength && anaCompactLen < 15)
  ) {
    reasons.push(`解析疑似“同上/句意同上/见第N题/略/过短占位”（${anaCompactLen}字${residualLazyMatch ? `，命中“${residualLazyMatch[0].trim()}”` : ''}）：“${ana.slice(0, 38)}”`);
  }

  const stemWithoutSchoolHdr = stem.replace(/学校\s*[:：]\s*_+[\s\S]{0,60}?考号\s*[:：]\s*_+/g, ' ');
  const blankNums = new Set();
  for (const m of stemWithoutSchoolHdr.matchAll(/_{2,}\s*(\d{1,3})\s*_{0,}|（\s*(\d{1,3})\s*）|\(\s*(\d{1,3})\s*\)|(?:^|\s)第\s*(\d{1,3})\s*空/g)) {
    const n = m[1] || m[2] || m[3] || m[4];
    if (m[1] || m[4] || Number(n) >= 10 || subj === 'en') blankNums.add(Number(n));
  }
  const underlineMatches = stemWithoutSchoolHdr.match(/_{3,}|_{2,}\s*\d+\s*_{0,}/g) || [];
  const numberedParenMatches = stemWithoutSchoolHdr.match(
    subj === 'en'
      ? /\(\s*\d{1,3}\s*\)|（\s*\d{1,3}\s*）/g
      : /\(\s*(?:[1-9]\d)\s*\)|（\s*(?:[1-9]\d)\s*）/g
  ) || [];
  const totalBlankCount = Math.max(blankNums.size, underlineMatches.length + numberedParenMatches.length);

  const promptBlankM = stem.match(/(?:选择适合|请填写|请写出|填入|请选择适合|补全)第\s*(\d{1,3})\s*空|原卷第\s*(\d{1,3})\s*题/);
  const optJoined = opts.join(' ');
  const promptInOptsM = optJoined.match(/(?:选择适合|请填写|请写出|填入|请选择适合|补全)第\s*(\d{1,3})\s*空|原卷第\s*(\d{1,3})\s*题/);
  const targetBlankNo = promptBlankM
    ? Number(promptBlankM[1] || promptBlankM[2])
    : (promptInOptsM ? Number(promptInOptsM[1] || promptInOptsM[2]) : null);
  const ansBlankLines = (ans.match(/(?:^|\n|\s)\d{1,3}\s*[.．、:：]/g) || []).length;
  const hasMultiAnswerDelim = /[;；\n、,，/]/.test(ans) || (ans.trim().split(/\s+/).length >= 2 && !/^[A-D]$/i.test(ans.trim()));
  const isSingleBlankAnswer = ansBlankLines < 2 && !hasMultiAnswerDelim;
  const isChineseWordSentenceTranslation = subj === 'en' && blankNums.size === 0 && targetBlankNo === null
    && !/阅读下面短文|阅读下列短文|用.*方框/.test(stem)
    && /[\u4e00-\u9fa5]{4,}/.test(stem.slice(0, 60))
    && ans.trim().split(/\s+/).length >= 2;
  const isNonEnSingleMcq = subj !== 'en' && (opts.length >= 3 || q.questionType === '选择') && targetBlankNo === null;

  // 特征 A（多空材料拆散单空设问）：正文 >= 3 个连续或编号填空符，却只提问某 1 空/原卷某 1 题且答案仅单空（排除汉译英逐词填空与理科/语文单一选择题）
  if (
    totalBlankCount >= 3 &&
    !isChineseWordSentenceTranslation &&
    !isNonEnSingleMcq &&
    isSingleBlankAnswer &&
    (targetBlankNo !== null || subj === 'en' || blankNums.size >= 3)
  ) {
    reasons.push(`多空材料单空设问（正文含 ${totalBlankCount} 处填空符，却仅设问单空${targetBlankNo !== null ? `(第${targetBlankNo})` : ''}且答案仅单空）`);
  } else if (subj === 'en' && (blankNums.size >= 2 || targetBlankNo !== null)) {
    if (promptInOptsM) {
      reasons.push('选项数组中混入设问尾巴且与题干错位');
    } else if (targetBlankNo !== null && /…（材料略）…/.test(stem) && !blankNums.has(targetBlankNo)) {
      reasons.push(`被截断省略号切掉了设问对应空位(第${targetBlankNo}空)`);
    } else if (blankNums.size >= 2 && isSingleBlankAnswer) {
      reasons.push(`英语题干含 ${blankNums.size} 个编号空位(${[...blankNums].slice(0, 5).join(',')})，但答案仅单空`);
    } else if (isSingleBlankAnswer && /选择适合第\s*\d+\s*空|请选择适合第\s*\d+\s*空/.test(stem) && opts.length < 3) {
      reasons.push('完形/七选五单空提问但缺少选项数组');
    }
  }
  if (subj === 'en' && /阅读下面短文|阅读下列短文/.test(stem) && !/…（材料略）…/.test(stem) && stem.length < 140) {
    reasons.push('英语阅读/完形缺少短文原文');
  }

  // 英语阅读理解 / 完形 / 七选五 / 语法填空 严禁拆散为仅 1 道小题或仅 1 个空设问
  if (subj === 'en' && !isChineseWordSentenceTranslation) {
    const isEssayPrompt = /假定你是|写一篇|书面表达|作文|词数\s*\d+\s*左右|注意[:：][\s\S]{0,60}写作/.test(stem)
      || /possible version|参考范文/i.test(ans);
    const stemStatsEn = computeAsciiLetterRatio(stem);
    const isExplicitPassage = /阅读下列短文|阅读下面短文|阅读短文|根据短文内容|从短文后的选项|七选五|用(?:方框|下面)中所给的单词|Read the following passage/i.test(stem);
    const isLongEnglishProsePassage = !isEssayPrompt && stem.length >= 580 && stemStatsEn.enWords >= 75;
    if (!isEssayPrompt && (isExplicitPassage || isLongEnglishProsePassage)) {
      const subQHeads = stem.match(/(?:^|\n)\s*(?:第?\s*\d{1,2}\s*(?:题|[.．、])|[（(]\d{1,2}[）)])\s*(?=[A-Za-z\u4e00-\u9fa5“"'])/g) || [];
      const inlineQuestionEnds = stem.match(/(?:^|\n|\s)\d{1,2}\s*[.．、]\s*[A-Z][^\n]{5,240}[?？_]/g) || [];
      const totalSubPrompts = Math.max(subQHeads.length, inlineQuestionEnds.length, totalBlankCount);
      if (ansBlankLines < 2 && !hasMultiAnswerDelim) {
        reasons.push(`英语语篇拆散单题（${isExplicitPassage ? '含阅读/语篇导语' : `长篇英文材料(${stemStatsEn.enWords}词)`}，仅含 ${Math.max(1, totalSubPrompts)} 道小题/单空答案，必须整篇合并）`);
      }
    }
  }

  const subQMatches = stem.match(/(?:^|\n|\s)[（(]([1-5])[）)]/g) || [];
  const subQSet = new Set(subQMatches.map(x => x.replace(/[^\d]/g, '')));
  if (subQSet.has('1') && subQSet.has('2')) {
    const ansHasSub2 = /[（(]2[）)]|②|第2问/.test(ans) || /[（(]2[）)]|②|小问\s*2/.test(ana);
    if (!ansHasSub2 && ans.length < 18 && ana.length < 45) {
      reasons.push(`多问大题(含${subQSet.size}小问)但答案解析疑似缺失后续小问`);
    }
  }

  const brokenMath = inspectBrokenMathStem(stem, subj);
  if (brokenMath.isBroken) {
    reasons.push(...brokenMath.reasons);
  }

  return { isIncomplete: reasons.length > 0, reasons };
}

/**
 * 精准识别 OCR / 扫描丢失公式或数字的残缺题干（例如 `∠A= , a= c, 则 = .`、`+ = `、`已知 =0`）
 * 同时放行正规填空题（如 `则实数a= , b= .`）
 */
export function inspectBrokenMathStem(stemText, subjectKey = '') {
  const stem = String(stemText || '')
    .replace(/学校\s*[:：]\s*_+[\s\S]{0,60}?考号\s*[:：]\s*_+/g, ' ')
    .trim();
  const reasons = [];
  if (!stem) {
    reasons.push('题干为空');
    return { isBroken: true, reasons };
  }

  // 规则 A：等号左侧或二元运算符缺失变量/数字（如 `则 = ．`、`分解因式： = ．`、`且 + = `、`若 +（y-2）^2=0`、`已知 =0`）
  if (/(?:则|求|即|得|且|或|故|有|为|满足|化简|分解因式|已知|若|当|[，,；;。：:])\s*=\s*(?:[，,；;。．.\s]|$)/.test(stem)) {
    reasons.push('题干含左侧缺失的空白等号（疑似扫描丢字）');
  }
  if (/(?:已知|若|当|且|或|，|,|；|;)\s*[+＋\-－×÷]\s*(?:[（(]|=)/.test(stem)) {
    reasons.push('题干运算符前缺失表达式（疑似扫描丢公式）');
  }
  if (/(?:已知|若|当)\s*=\s*-?\d/.test(stem)) {
    reasons.push('条件等式左侧缺失变量（疑似扫描丢字）');
  }

  // 规则 B：在已知条件前半句（设问词之前）中出现空右边等号 `∠A= ，` 或丢失系数的 `a= c`
  const askMatch = stem.match(/(?:[，,。；;]\s*|\s)(?:则|求|证明|试求|那么|下列)/);
  const premisePart = askMatch ? stem.slice(0, askMatch.index) : stem;
  if (premisePart) {
    if (/[A-Za-z0-9∠△)\]]\s*=\s*[，,；;。．]/.test(premisePart)) {
      reasons.push('已知条件中存在右侧空白等号（疑似丢数字或公式）');
    }
    if (/(?<![\s=<>!≠≤≥])=[ \t]+[a-zA-Z](?=[，,；;。．.\s]|$)/.test(premisePart)) {
      reasons.push('已知条件等号右侧疑似丢失系数/根式（如 `a= c`）');
    }
  }

  // 规则 C：中文数学关键词或等号后直接衔接中文正文导致公式脱漏（如 `已知 互为相反数`、`若x1= 是二次方程`）
  if (/(?:已知|若|设)\s+(?:互为|是方程|是函数|与\s+互为|的解|的值为)/.test(stem)) {
    reasons.push('关键词之间缺失数学表达式');
  }
  if (/[A-Za-z0-9)\]]\s*=\s+[\u4e00-\u9fa5]/.test(stem) && subjectKey !== 'en') {
    reasons.push('等号右侧空白后直接接中文正文（疑似丢公式）');
  }

  // 规则 D：多连续空格空白等号
  if (/=\s{2,}[,，.。．;；]|\s{2,}=\s{2,}/.test(stem)) {
    reasons.push('等号两侧含异常多空格空白');
  }

  return { isBroken: reasons.length > 0, reasons };
}

/**
 * 艺考每日过关卷 / 靶向讲义抽题统一完整性门禁
 */
export function isArtSprintQuestionUsable(rawRow) {
  if (!rawRow || typeof rawRow !== 'object') return false;
  const stem = String(rawRow.stem ?? rawRow.stem_text ?? '').trim();
  const ans = String(rawRow.answer ?? rawRow.answer_text ?? '').trim();
  const ana = String(rawRow.analysis ?? rawRow.analysis_text ?? '').trim();
  if (stem.length < 4) return false;
  if (/题干待补充|占位草稿/.test(stem)) return false;
  if (!ans) return false;
  const hasStudyJson = [
    rawRow.math_study_json,
    rawRow.hist_study_json,
    rawRow.politics_study_json,
    rawRow.en_study_json
  ].some(v => typeof v === 'string' && v.trim().length > 20);
  if (!ana && !hasStudyJson) return false;
  const check = inspectIncompleteQuestion(rawRow, { enforceMinAnalysisLength: false });
  return !check.isIncomplete;
}

/**
 * 检验高中历史选择题 5 要素解析模板
 */
export function inspectSeniorHistoryQuality(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  if (q.stage !== 'senior' || q.subjectKey !== 'hist' || q.questionType !== '选择') return null;
  const ana = q.analysis;
  const missing = [];
  if (!/时空|背景|时期|世纪|年代|阶段/.test(ana)) missing.push('时空与背景');
  if (!/人物|举措|影响|意义|作用|表现|特点|标志/.test(ana)) missing.push('人物/举措/影响');
  if (!/时间线|关联|前后|因果|承接|此前|此后|\d{3,4}年/.test(ana)) missing.push('关联时间线');
  if (!/人教版|统编版|必修|选择性必修|纲要|第\s*\d+\s*课|第[一二三四五六七八九十]+单元/.test(ana)) missing.push('人教版教材册次与课名');
  if (!/事件推理|时间推理|思路判定/.test(ana)) missing.push('思路判定(事件/时间推理)');
  return { missing, pass: missing.length === 0 };
}

/**
 * 规范化英语题目的三段式结构化学习扩展（全文/选项译文 + 逐题精讲 + 核心词汇微讲义 4 维度数组）
 */
function flattenTranslationField(val) {
  if (val === null || val === undefined) return '';
  if (typeof val === 'string') return val.trim();
  if (Array.isArray(val)) return val.map(v => flattenTranslationField(v)).filter(Boolean).join('\n');
  if (typeof val === 'object') {
    return Object.entries(val)
      .map(([k, v]) => {
        const inner = flattenTranslationField(v);
        return inner ? `${k}：${inner}` : '';
      })
      .filter(Boolean)
      .join('\n\n');
  }
  return String(val).trim();
}

export function normalizeEnglishStudyPayload(raw = {}) {
  const srcStudy = raw.enStudy || raw.en_study || (() => {
    try { return typeof raw.en_study_json === 'string' && raw.en_study_json ? JSON.parse(raw.en_study_json) : null; } catch (_) { return null; }
  })() || {};

  const translation = flattenTranslationField(
    raw.translation ?? raw.full_translation ?? raw.passage_translation ?? srcStudy.translation ?? ''
  );
  const deepAnalysis = String(
    raw.deepAnalysis ?? raw.deep_analysis ?? srcStudy.deepAnalysis ?? raw.analysis ?? raw.analysis_text ?? ''
  ).trim();

  const rawVocab = Array.isArray(raw.vocab_handout)
    ? raw.vocab_handout
    : (Array.isArray(raw.vocabHandout)
      ? raw.vocabHandout
      : (Array.isArray(srcStudy.vocabHandout)
        ? srcStudy.vocabHandout
        : (Array.isArray(srcStudy.vocab_handout) ? srcStudy.vocab_handout : [])));

  const vocabHandout = rawVocab.map(v => {
    if (!v || typeof v !== 'object') return null;
    const word = String(v.word || v.term || v.entry || '').trim();
    const phoneticPosMeaning = String(
      v.phoneticPosMeaning || v.phonetic_pos_meaning || v.meaning || v.definition ||
      [v.word, v.phonetic, v.pos, v.cn || v.trans].filter(Boolean).join(' ')
    ).trim();
    const wordFamily = String(v.wordFamily || v.word_family || v.derivatives || '').trim();
    const etymology = String(v.etymology || v.affix || v.rootAffix || v.memoryTip || '').trim();
    const synonyms = String(v.synonyms || v.synonym || v.synonymReplacement || '').trim();
    const polysemy = String(v.polysemy || v.secondaryMeaning || v.contextMeaning || '').trim();
    const confusable = String(v.confusable || v.confusableWords || v.confusables || v.distinction || '').trim();
    if (!word && !phoneticPosMeaning) return null;
    const item = {
      word: word || phoneticPosMeaning.split(/\s+/)[0] || '',
      phoneticPosMeaning: phoneticPosMeaning || word,
      wordFamily,
      synonyms,
      confusable
    };
    if (etymology) item.etymology = etymology;
    if (polysemy) item.polysemy = polysemy;
    return item;
  }).filter(Boolean).slice(0, 15);

  const out = { translation, deepAnalysis, vocabHandout };
  const meta = raw.meta ?? srcStudy.meta;
  if (meta && typeof meta === 'object') out.meta = meta;
  const questionAnalyses = raw.questionAnalyses ?? raw.question_analyses ?? srcStudy.questionAnalyses ?? srcStudy.question_analyses;
  if (Array.isArray(questionAnalyses) && questionAnalyses.length) out.questionAnalyses = questionAnalyses;
  const paragraphPairs = raw.paragraphPairs ?? raw.paragraph_pairs ?? srcStudy.paragraphPairs ?? srcStudy.paragraph_pairs;
  if (Array.isArray(paragraphPairs) && paragraphPairs.length) out.paragraphPairs = paragraphPairs;
  const fullTranslation = String(raw.fullTranslation ?? raw.full_translation_prose ?? srcStudy.fullTranslation ?? '').trim();
  if (fullTranslation) out.fullTranslation = fullTranslation;
  const longSentences = raw.longSentences ?? raw.long_sentences ?? srcStudy.longSentences ?? srcStudy.long_sentences;
  if (Array.isArray(longSentences) && longSentences.length) out.longSentences = longSentences;
  const writingAnalysis = raw.writingAnalysis ?? raw.writing_analysis ?? srcStudy.writingAnalysis ?? srcStudy.writing_analysis;
  if (writingAnalysis && typeof writingAnalysis === 'object') out.writingAnalysis = writingAnalysis;

  return out;
}

/**
 * 校验英语入库增强规范（全文/选项译文 + 5~12 个 4 维度核心词汇微讲义词条）
 */
export function inspectEnglishEnrichmentQuality(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  if (q.subjectKey !== 'en') return { pass: true, reasons: [] };
  const study = normalizeEnglishStudyPayload(rawRow);
  const reasons = [];

  if (!study.translation || /\[object Object\]/i.test(study.translation) || study.translation.replace(/\s+/g, '').length < 12) {
    reasons.push('英语题缺少有效的【全文/题干与选项地道翻译】(translation)');
  }
  if (!Array.isArray(study.vocabHandout) || study.vocabHandout.length < 5 || study.vocabHandout.length > 12) {
    reasons.push(`英语题【核心词汇微讲义】(vocab_handout)须包含 5~12 个词条（当前 ${study.vocabHandout?.length || 0} 个）`);
  } else {
    const missingDims = [];
    study.vocabHandout.forEach((v, idx) => {
      const m = [];
      if (!v.word || !v.phoneticPosMeaning) m.push('单词/音标释义');
      if (!v.wordFamily) m.push('词性变形家族');
      if (!v.synonyms) m.push('同义替换');
      if (!v.confusable) m.push('形近易混词辨析');
      if (m.length) missingDims.push(`词条#${idx + 1}(${v.word || '未知'}):缺${m.join('/')}`);
    });
    if (missingDims.length) {
      reasons.push(`词汇微讲义维度不完整：${missingDims.slice(0, 3).join('；')}`);
    }
  }
  return { pass: reasons.length === 0, reasons, study };
}

/**
 * 校验高中英语新高考样板“两大板块 · 六大子模块（先逐题答案全析·后语篇深度精读拓展）”门禁
 */
export function inspectSeniorEnglishTwoPartSixModules(rawRow, { minChars = 2200 } = {}) {
  const q = normalizeQuestionFields(rawRow);
  if (q.stage !== 'senior' || q.subjectKey !== 'en') return { pass: true, reasons: [], totalChars: 0 };
  const study = normalizeEnglishStudyPayload(rawRow);
  const analysis = String(study.deepAnalysis || q.analysis || '').trim();
  const reasons = [];

  const totalChars = Array.from(analysis.replace(/\s+/g, '')).length;
  if (totalChars < minChars) {
    reasons.push(`高中英语精读解析总字数不足（当前 ${totalChars} 字 < ${minChars} 字底线）`);
  }

  const missingHeadings = SENIOR_EN_HEADINGS.filter(h => !analysis.includes(h));
  if (missingHeadings.length) {
    reasons.push(`缺少六大子模块标签：${missingHeadings.slice(0, 4).join('、')}${missingHeadings.length > 4 ? ` 等${missingHeadings.length}项` : ''}`);
  } else {
    const positions = SENIOR_EN_HEADINGS
      .map(h => ({ h, idx: analysis.indexOf(h) }))
      .sort((a, b) => a.idx - b.idx);
    const secMap = new Map();
    for (let i = 0; i < positions.length; i++) {
      const start = positions[i].idx + positions[i].h.length;
      const end = i + 1 < positions.length ? positions[i + 1].idx : analysis.length;
      const rawSec = analysis.slice(start, end);
      secMap.set(positions[i].h, rawSec);
      const secText = rawSec.replace(/[\s*#>-|]/g, '');
      if (secText.length < 60) {
        reasons.push(`子模块 ${positions[i].h} 内容过短（${secText.length} 字 < 60 字）`);
      }
    }

    const transSec = secMap.get('【全篇逐句对照翻译】') || '';
    const gramSec = secMap.get('【逐句语法结构详细剖析】') || '';
    if (!transSec.includes('①') || !transSec.includes('②')) {
      reasons.push('【全篇逐句对照翻译】缺少逐句编号 ①、②……');
    }
    if (!gramSec.includes('①') || !gramSec.includes('②')) {
      reasons.push('【逐句语法结构详细剖析】缺少对应句子编号 ①、②……');
    }

    const vocabSec = secMap.get('【超初中词汇列表精讲】') || '';
    const tableLines = vocabSec
      .split(/\r?\n/)
      .map(l => l.trim())
      .filter(l => l.startsWith('|') && (l.match(/\|/g) || []).length >= 5);
    const hasSeparator = tableLines.some(l => /^\|(?:\s*:?-{2,}:?\s*\|){4,}/.test(l));
    const dataRows = tableLines.filter(l => !/^\|(?:\s*:?-{2,}:?\s*\|){4,}/.test(l));
    if (!hasSeparator || dataRows.length < 5) {
      reasons.push('【超初中词汇列表精讲】必须使用 5 列 Markdown 表格呈现且至少含 4 个有效词条行');
    }
  }

  if (/(?:按小题题号逐题列出|除特别简单的短句外|筛出文中所有超出初中课本范围|严禁平铺成大段文字|严禁复述本指令|例如：$|本模块针对(?:阅读理解|完形填空|语法填空|七选五|写作题)[：:])/m.test(analysis)) {
    reasons.push('解析中包含系统提示词复述残留');
  }

  if (/(?:内部(?:质检|核对|校对|复核)|答案核对依据)[：:]/.test(analysis)) {
    reasons.push('解析中包含禁止对学生输出的内部核对备注');
  }
  return { pass: reasons.length === 0, reasons, totalChars };
}

export const inspectSeniorEnglishThreeDimNineModules = inspectSeniorEnglishTwoPartSixModules;

/**
 * 规范化高中历史《六维一体深度解析》结构化扩展
 * 板块① 破题思维导航（reasoningType + thinkingSteps 三步思维链）
 * 板块② 全景历史时间线（4~6个关键节点）
 * 板块③ 核心考点全景概况四要素（background / figures / measures / impact）
 * 板块④ 人教版统编教材精准溯源（book / unit / lesson / subheading / approxPage / quote）
 * 板块⑤ 高分知识贴（stickyNotes 数组）
 */
export function normalizeHistoryStudyPayload(raw = {}) {
  const srcStudy = raw.histStudy || raw.hist_study || (() => {
    try { return typeof raw.hist_study_json === 'string' && raw.hist_study_json ? JSON.parse(raw.hist_study_json) : null; } catch (_) { return null; }
  })() || {};
  const src = (typeof raw === 'object' && raw) ? { ...srcStudy, ...raw } : srcStudy;

  let reasoningType = String(
    src.reasoningType ?? src.reasoning_type ?? srcStudy.reasoningType ?? srcStudy.reasoning_type ?? ''
  ).trim();
  if (/双维/.test(reasoningType) || (/时间|时空/.test(reasoningType) && /事件|逻辑|因果/.test(reasoningType))) {
    reasoningType = '时空+事件双维推理';
  } else if (/时间|时空/.test(reasoningType)) {
    reasoningType = '时间推理';
  } else if (/事件|逻辑|因果/.test(reasoningType)) {
    reasoningType = '事件推理';
  }

  const rawSteps = src.thinkingSteps || src.thinking_steps || srcStudy.thinkingSteps || srcStudy.thinking_steps || {};
  const thinkingSteps = {
    step1Clues: String(rawSteps.step1Clues ?? rawSteps.step1_clues ?? rawSteps.step1 ?? rawSteps.clues ?? '').trim(),
    step2Era: String(rawSteps.step2Era ?? rawSteps.step2_era ?? rawSteps.step2 ?? rawSteps.era ?? '').trim(),
    step3Options: String(rawSteps.step3Options ?? rawSteps.step3_options ?? rawSteps.step3 ?? rawSteps.options ?? '').trim()
  };

  const rawTimeline = Array.isArray(src.timeline)
    ? src.timeline
    : (Array.isArray(srcStudy.timeline) ? srcStudy.timeline : []);
  const timeline = rawTimeline.map(it => {
    if (!it || typeof it !== 'object') return null;
    const year = String(it.year ?? it.time ?? it.date ?? '').trim();
    const event = String(it.event ?? it.title ?? it.name ?? '').trim();
    const significance = String(it.significance ?? it.impact ?? it.desc ?? it.detail ?? '').trim();
    if (!year && !event) return null;
    return { year, event, significance };
  }).filter(Boolean).slice(0, 10);

  const rawCore = src.coreOverview || src.core_overview || srcStudy.coreOverview || srcStudy.core_overview || {};
  const coreOverview = {
    background: String(rawCore.background ?? rawCore.causes ?? rawCore.reason ?? '').trim(),
    figures: String(rawCore.figures ?? rawCore.people ?? rawCore.factions ?? '').trim(),
    measures: String(rawCore.measures ?? rawCore.content ?? rawCore.actions ?? '').trim(),
    impact: String(rawCore.impact ?? rawCore.evaluation ?? rawCore.significance ?? '').trim()
  };

  const rawTrace = src.textbookTrace || src.textbook_trace || srcStudy.textbookTrace || srcStudy.textbook_trace || {};
  const textbookTrace = {
    book: String(rawTrace.book ?? rawTrace.volume ?? '').trim(),
    unit: String(rawTrace.unit ?? '').trim(),
    lesson: String(rawTrace.lesson ?? rawTrace.chapter ?? '').trim(),
    subheading: String(rawTrace.subheading ?? rawTrace.section ?? '').trim(),
    approxPage: String(rawTrace.approxPage ?? rawTrace.approx_page ?? rawTrace.page ?? '').trim(),
    quote: String(rawTrace.quote ?? rawTrace.originalQuote ?? rawTrace.coreSentence ?? '').trim()
  };

  const rawSticky = Array.isArray(src.stickyNotes)
    ? src.stickyNotes
    : (Array.isArray(src.sticky_notes)
      ? src.sticky_notes
      : (Array.isArray(srcStudy.stickyNotes)
        ? srcStudy.stickyNotes
        : (Array.isArray(srcStudy.sticky_notes) ? srcStudy.sticky_notes : [])));
  const stickyNotes = rawSticky.map(s => {
    if (typeof s === 'string' && s.trim()) return { title: '高分知识贴', content: s.trim() };
    if (!s || typeof s !== 'object') return null;
    const title = String(s.title || s.label || '易混辨析与命题陷阱').trim();
    const content = String(s.content || s.text || s.desc || '').trim();
    if (!content) return null;
    return { title, content };
  }).filter(Boolean).slice(0, 5);

  const hasRichData = Boolean(
    reasoningType ||
    thinkingSteps.step1Clues ||
    timeline.length ||
    coreOverview.background ||
    textbookTrace.book ||
    stickyNotes.length
  );

  return {
    reasoningType,
    thinkingSteps,
    timeline,
    coreOverview,
    textbookTrace,
    stickyNotes,
    hasRichData
  };
}

/**
 * 统计高中历史《六维一体深度解析》结构化总有效字数（去除空白符）
 */
export function computeHistoryStudyCharCount(study = {}) {
  const parts = [
    study.reasoningType || '',
    study.thinkingSteps?.step1Clues || '',
    study.thinkingSteps?.step2Era || '',
    study.thinkingSteps?.step3Options || '',
    ...(Array.isArray(study.timeline) ? study.timeline.map(t => `${t.year || ''}${t.event || ''}${t.significance || ''}`) : []),
    study.coreOverview?.background || '',
    study.coreOverview?.figures || '',
    study.coreOverview?.measures || '',
    study.coreOverview?.impact || '',
    study.textbookTrace?.book || '',
    study.textbookTrace?.unit || '',
    study.textbookTrace?.lesson || '',
    study.textbookTrace?.subheading || '',
    study.textbookTrace?.approxPage || '',
    study.textbookTrace?.quote || '',
    ...(Array.isArray(study.stickyNotes) ? study.stickyNotes.map(s => `${s.title || ''}${s.content || ''}`) : [])
  ];
  return parts.join('').replace(/\s+/g, '').length;
}

/**
 * 识别低阶死记硬背历史烂题或严重错字残题（如“某事件发生在哪一年”“某条约叫什么名字”无史料思维题）
 */
export function inspectHistoryRoteMemorization(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  if (q.subjectKey !== 'hist') return { isRote: false, reason: '' };
  const s = q.stem.replace(/\s+/g, ' ').trim();
  const hasGraphic = Boolean(rawRow.diagram_svg || rawRow.diagramSvg || rawRow.image_url || rawRow.imageUrl || /图|表/.test(s));
  if (/掌握了国家的天星/.test(s)) {
    return { isRote: true, reason: '题干存在明显OCR错字（“国家的天星”）' };
  }
  const bareMemoryMatch = s.match(/(?:发生在哪一年|哪一年爆发|条约叫什么|签订了什么条约|创始人是谁|最早设立.*是在|主要产自|首先提出.*的是|不包括|主要运用|实质是)\s*[（(]?\s*[)）]?\s*[？?：:]?$/);
  if (!hasGraphic && s.length < 38 && bareMemoryMatch) {
    return { isRote: true, reason: `低阶死记硬背题（题干仅${s.length}字且无史料情境：${bareMemoryMatch[0]}）` };
  }
  if (!hasGraphic && s.length <= 24 && !/[“"《]/.test(s) && q.questionType === '选择') {
    return { isRote: true, reason: `过短无情境纯记忆题（题干仅${s.length}字）` };
  }
  return { isRote: false, reason: '' };
}

/**
 * 校验高中历史新入库题目是否满足《六维一体深度解析》硬性防偷懒熔断门禁
 */
export function inspectSeniorHistoryEnrichmentQuality(rawRow, { checkRoteStem = true } = {}) {
  const q = normalizeQuestionFields(rawRow);
  if (q.stage !== 'senior' || q.subjectKey !== 'hist') return { pass: true, reasons: [], totalChars: 0 };
  const study = normalizeHistoryStudyPayload(rawRow);
  const reasons = [];

  if (checkRoteStem && q.stem) {
    const rote = inspectHistoryRoteMemorization(rawRow);
    if (rote.isRote) reasons.push(`拒收低阶记忆烂题: ${rote.reason}`);
  }

  if (!['时间推理', '事件推理', '时空+事件双维推理'].includes(study.reasoningType)) {
    reasons.push('缺少板块①推理路径标签（须为时间推理/事件推理/时空+事件双维推理）');
  }
  if (!study.thinkingSteps.step1Clues || study.thinkingSteps.step1Clues.replace(/\s+/g, '').length < 12 ||
      !study.thinkingSteps.step2Era || study.thinkingSteps.step2Era.replace(/\s+/g, '').length < 12 ||
      !study.thinkingSteps.step3Options || study.thinkingSteps.step3Options.replace(/\s+/g, '').length < 30) {
    reasons.push('板块①【破题思维导航】三步思维链（抓题眼/联时代/排干扰或拆材料）须实质展开');
  }
  if (!Array.isArray(study.timeline) || study.timeline.length < 4 || study.timeline.length > 8) {
    reasons.push(`板块②【全景历史时间线】须包含 4~8 个关键时间节点（当前 ${study.timeline?.length || 0} 个）`);
  } else if (study.timeline.some(t => !t.year || !t.event || !t.significance)) {
    reasons.push('板块②【全景历史时间线】存在缺少时间/事件/意义的空节点');
  }

  const missingCore = [];
  if (!study.coreOverview.background || study.coreOverview.background.replace(/\s+/g, '').length < 10) missingCore.push('历史背景/原因');
  if (!study.coreOverview.figures || study.coreOverview.figures.replace(/\s+/g, '').length < 4) missingCore.push('核心人物/派别');
  if (!study.coreOverview.measures || study.coreOverview.measures.replace(/\s+/g, '').length < 10) missingCore.push('主要举措/内容');
  if (!study.coreOverview.impact || study.coreOverview.impact.replace(/\s+/g, '').length < 12) missingCore.push('历史影响/评价');
  if (missingCore.length) {
    reasons.push(`板块③【四要素结构化笔记】缺少或过短：${missingCore.join('、')}`);
  }

  const missingTrace = [];
  if (!study.textbookTrace.book) missingTrace.push('教材全称');
  if (!study.textbookTrace.unit) missingTrace.push('单元名称');
  if (!study.textbookTrace.lesson) missingTrace.push('课名');
  if (!study.textbookTrace.subheading) missingTrace.push('子目名称');
  if (!study.textbookTrace.approxPage) missingTrace.push('约第XX页标注');
  if (!study.textbookTrace.quote || study.textbookTrace.quote.replace(/\s+/g, '').length < 10) missingTrace.push('教材核心原句');
  if (missingTrace.length) {
    reasons.push(`板块④【人教版统编教材溯源】缺少：${missingTrace.join('、')}`);
  }

  if (!study.stickyNotes.length || study.stickyNotes.some(s => s.content.replace(/\s+/g, '').length < 18)) {
    reasons.push('板块⑤【高分知识贴】须至少包含 1 条内容充实的易混辨析/答题模板');
  }

  const totalChars = computeHistoryStudyCharCount(study);
  if (totalChars < 600) {
    reasons.push(`深度解析总字数不足熔断线（当前 ${totalChars} 字 < 600 字底线）`);
  }

  const combinedRichText = [
    study.thinkingSteps.step1Clues,
    study.thinkingSteps.step2Era,
    study.thinkingSteps.step3Options,
    study.coreOverview.background,
    study.coreOverview.figures,
    study.coreOverview.measures,
    study.coreOverview.impact,
    study.textbookTrace.quote,
    ...study.stickyNotes.map(s => s.content)
  ].join('\n');

  if (/(?:^|[；。\n])(?:略|同上|见上题|见第\s*\d+\s*题|暂无)[；。\n]?$/m.test(combinedRichText) ||
      /(?:结合所学可知|根据所学知识可知)[，,。：:\s]{0,3}(?:$|排除|故选)/.test(combinedRichText)) {
    reasons.push('解析含“略/同上/空洞结合所学可知”等敷衍占位表述');
  }

  // 选择题必须逐一排雷全部3个错误选项；材料大题必须具备【材料拆解】【教材迁移】【标准踩分点】
  const cleanAnsLetter = String(q.answer || '').trim().replace(/[^A-D]/gi, '').toUpperCase();
  if (q.questionType === '选择' && Array.isArray(q.options) && q.options.length === 4 && cleanAnsLetter.length === 1) {
    const wrongLetters = ['A', 'B', 'C', 'D'].filter(l => l !== cleanAnsLetter);
    const step3 = study.thinkingSteps.step3Options || '';
    const unmentioned = wrongLetters.filter(l => !new RegExp(`(?:^|[^A-Za-z])${l}(?:\\s*项|、|：|:|\\.|[^A-Za-z]|$)`).test(step3));
    if (unmentioned.length > 0) {
      reasons.push(`板块①【逐项排雷】未逐一剖析全部错误选项（漏析 ${unmentioned.join('/')} 项）`);
    }
  } else if (q.questionType === '解答') {
    const stepCombined = `${study.thinkingSteps.step1Clues} ${study.thinkingSteps.step2Era} ${study.thinkingSteps.step3Options}`;
    const missingEssayTags = [];
    if (!/材料拆解/.test(stepCombined)) missingEssayTags.push('【材料拆解】');
    if (!/教材迁移/.test(stepCombined)) missingEssayTags.push('【教材迁移】');
    if (!/标准踩分点|踩分点/.test(stepCombined)) missingEssayTags.push('【标准踩分点】');
    if (missingEssayTags.length) {
      reasons.push(`材料大题解析缺少必备结构：${missingEssayTags.join('、')}`);
    }
  }

  return { pass: reasons.length === 0, reasons, study, totalChars };
}

/**
 * 规范化高中政治《四维旗舰深度解析》结构化扩展（对齐历史模块 + 政治学科专属规范）
 * 板块①【设问与材料破题】problemBreaking: { module, questionCategory, coreSubject, materialClues }
 * 板块②【统编版教材精准溯源】textbookTrace: { book, unit, lesson, frame, approxPage, corePrinciples }
 * 板块③【深度解析与逐项/分点推导】deepDerivation: { isSubjective, optionAnalysis, scoringPoints, templateAndHotspot }
 * 板块④【易混易错与关联考点】confusableAndRelated: [{ title, distinction }]
 */
export function normalizePoliticsStudyPayload(raw = {}) {
  const srcStudy = raw.politicsStudy || raw.politics_study || (() => {
    try { return typeof raw.politics_study_json === 'string' && raw.politics_study_json ? JSON.parse(raw.politics_study_json) : null; } catch (_) { return null; }
  })() || {};
  const src = (typeof raw === 'object' && raw) ? { ...srcStudy, ...raw } : srcStudy;

  const rawPb = src.problemBreaking || src.problem_breaking || srcStudy.problemBreaking || srcStudy.problem_breaking || {};
  const problemBreaking = {
    module: String(rawPb.module ?? rawPb.textbookModule ?? '').trim(),
    questionCategory: String(rawPb.questionCategory ?? rawPb.question_category ?? rawPb.askType ?? '').trim(),
    coreSubject: String(rawPb.coreSubject ?? rawPb.core_subject ?? rawPb.actor ?? rawPb.actors ?? '').trim(),
    materialClues: String(rawPb.materialClues ?? rawPb.material_clues ?? rawPb.clues ?? '').trim()
  };

  const rawTrace = src.textbookTrace || src.textbook_trace || srcStudy.textbookTrace || srcStudy.textbook_trace || {};
  const rawPrinciples = rawTrace.corePrinciples ?? rawTrace.core_principles ?? rawTrace.quote ?? rawTrace.principles ?? '';
  const corePrinciples = Array.isArray(rawPrinciples)
    ? rawPrinciples.map(x => String(x || '').trim()).filter(Boolean).join('\n')
    : String(rawPrinciples || '').trim();
  const textbookTrace = {
    book: String(rawTrace.book ?? rawTrace.volume ?? '').trim(),
    unit: String(rawTrace.unit ?? '').trim(),
    lesson: String(rawTrace.lesson ?? rawTrace.chapter ?? '').trim(),
    frame: String(rawTrace.frame ?? rawTrace.section ?? rawTrace.subheading ?? '').trim(),
    approxPage: String(rawTrace.approxPage ?? rawTrace.approx_page ?? rawTrace.page ?? '').trim(),
    corePrinciples
  };

  const rawDeep = src.deepDerivation || src.deep_derivation || srcStudy.deepDerivation || srcStudy.deep_derivation || {};
  const rawOptArr = Array.isArray(rawDeep.optionAnalysis)
    ? rawDeep.optionAnalysis
    : (Array.isArray(rawDeep.option_analysis) ? rawDeep.option_analysis : []);
  const optionAnalysis = rawOptArr.map(item => {
    if (!item || typeof item !== 'object') return null;
    const label = String(item.label ?? item.limb ?? item.option ?? '').trim();
    const rawStatus = String(item.status ?? item.verdict ?? '').trim().toLowerCase();
    const status = /correct|right|true|正确|入选/.test(rawStatus)
      ? 'correct'
      : (/summary|conclusion|结论|综述/.test(rawStatus) ? 'summary' : 'wrong');
    const trapType = String(item.trapType ?? item.trap_type ?? item.trap ?? '').trim();
    const analysis = String(item.analysis ?? item.reason ?? item.detail ?? '').trim();
    if (!label && !analysis) return null;
    return { label, status, trapType, analysis };
  }).filter(Boolean).slice(0, 10);

  const rawScoringArr = Array.isArray(rawDeep.scoringPoints)
    ? rawDeep.scoringPoints
    : (Array.isArray(rawDeep.scoring_points) ? rawDeep.scoring_points : []);
  const scoringPoints = rawScoringArr.map((sp, idx) => {
    if (!sp || typeof sp !== 'object') return null;
    const pointTitle = String(sp.pointTitle ?? sp.point_title ?? sp.title ?? `采分点${idx + 1}`).trim();
    const principle = String(sp.principle ?? sp.theory ?? sp.term ?? '').trim();
    const materialAnalysis = String(sp.materialAnalysis ?? sp.material_analysis ?? sp.material ?? '').trim();
    if (!principle && !materialAnalysis) return null;
    return { pointTitle, principle, materialAnalysis };
  }).filter(Boolean).slice(0, 12);

  const isSubjective = Boolean(
    rawDeep.isSubjective ??
    rawDeep.is_subjective ??
    (scoringPoints.length > 0 && optionAnalysis.length === 0)
  );
  const templateAndHotspot = String(
    rawDeep.templateAndHotspot ?? rawDeep.template_and_hotspot ?? rawDeep.hotspot ?? ''
  ).trim();

  const rawConf = Array.isArray(src.confusableAndRelated)
    ? src.confusableAndRelated
    : (Array.isArray(src.confusable_and_related)
      ? src.confusable_and_related
      : (Array.isArray(srcStudy.confusableAndRelated) ? srcStudy.confusableAndRelated : []));
  const confusableAndRelated = rawConf.map(c => {
    if (typeof c === 'string' && c.trim()) return { title: '易混易错辨析', distinction: c.trim() };
    if (!c || typeof c !== 'object') return null;
    const title = String(c.title ?? c.pair ?? '易混易错辨析').trim();
    const distinction = String(c.distinction ?? c.content ?? c.detail ?? '').trim();
    if (!distinction) return null;
    return { title, distinction };
  }).filter(Boolean).slice(0, 6);

  const rawRecite = Array.isArray(src.recitationSummary)
    ? src.recitationSummary
    : (Array.isArray(src.recitation_summary)
      ? src.recitation_summary
      : (Array.isArray(src.recitationPoints)
        ? src.recitationPoints
        : (Array.isArray(srcStudy.recitationSummary)
          ? srcStudy.recitationSummary
          : (Array.isArray(srcStudy.recitation_summary) ? srcStudy.recitation_summary : []))));
  const recitationSummary = rawRecite.map((r, idx) => {
    if (typeof r === 'string' && r.trim()) return { title: `必背核心原理 ${idx + 1}`, content: r.trim() };
    if (!r || typeof r !== 'object') return null;
    const title = String(r.title ?? r.heading ?? r.topic ?? `必背核心原理 ${idx + 1}`).trim();
    const content = String(r.content ?? r.text ?? r.detail ?? r.summary ?? '').trim();
    if (!content) return null;
    return { title, content };
  }).filter(Boolean).slice(0, 8);

  const hasRichData = Boolean(
    problemBreaking.module ||
    problemBreaking.coreSubject ||
    textbookTrace.book ||
    optionAnalysis.length ||
    scoringPoints.length ||
    confusableAndRelated.length ||
    recitationSummary.length
  );

  return {
    problemBreaking,
    textbookTrace,
    deepDerivation: {
      isSubjective,
      optionAnalysis,
      scoringPoints,
      templateAndHotspot
    },
    confusableAndRelated,
    recitationSummary,
    hasRichData
  };
}

/**
 * 统计高中政治《五维旗舰深度解析》结构化总有效字数（去除空白符）
 */
export function computePoliticsStudyCharCount(study = {}) {
  const parts = [
    study.problemBreaking?.module || '',
    study.problemBreaking?.questionCategory || '',
    study.problemBreaking?.coreSubject || '',
    study.problemBreaking?.materialClues || '',
    study.textbookTrace?.book || '',
    study.textbookTrace?.unit || '',
    study.textbookTrace?.lesson || '',
    study.textbookTrace?.frame || '',
    study.textbookTrace?.approxPage || '',
    study.textbookTrace?.corePrinciples || '',
    ...(Array.isArray(study.deepDerivation?.optionAnalysis)
      ? study.deepDerivation.optionAnalysis.map(o => `${o.label || ''}${o.trapType || ''}${o.analysis || ''}`)
      : []),
    ...(Array.isArray(study.deepDerivation?.scoringPoints)
      ? study.deepDerivation.scoringPoints.map(s => `${s.pointTitle || ''}${s.principle || ''}${s.materialAnalysis || ''}`)
      : []),
    study.deepDerivation?.templateAndHotspot || '',
    ...(Array.isArray(study.confusableAndRelated)
      ? study.confusableAndRelated.map(c => `${c.title || ''}${c.distinction || ''}`)
      : []),
    ...(Array.isArray(study.recitationSummary)
      ? study.recitationSummary.map(r => `${r.title || ''}${r.content || ''}`)
      : [])
  ];
  return parts.join('').replace(/\s+/g, '').length;
}

/**
 * 校验高中政治入库题目是否满足五维旗舰深度解析防偷懒熔断门禁（含板块⑤【相关需背诵知识总结】）
 */
export function inspectSeniorPoliticsEnrichmentQuality(rawRow) {
  const q = normalizeQuestionFields(rawRow);
  if (q.stage !== 'senior' || q.subjectKey !== 'politics') return { pass: true, reasons: [], totalChars: 0 };
  const study = normalizePoliticsStudyPayload(rawRow);
  const reasons = [];

  const pb = study.problemBreaking;
  if (!pb.module || !pb.questionCategory || !pb.coreSubject || pb.materialClues.replace(/\s+/g, '').length < 18) {
    reasons.push('板块①【设问与材料破题】须完整标明教材模块、设问类型、核心行为主体与关键信息逻辑转向');
  }

  const tt = study.textbookTrace;
  const missingTrace = [];
  if (!tt.book || !/统编版|必修|选择性必修/.test(tt.book)) missingTrace.push('统编版教材书名');
  if (!tt.unit) missingTrace.push('单元');
  if (!tt.lesson) missingTrace.push('课名');
  if (!tt.frame) missingTrace.push('框题/目题');
  if (!tt.approxPage || !/\d+/.test(tt.approxPage)) missingTrace.push('准确教材页码范围');
  if (!tt.corePrinciples || tt.corePrinciples.replace(/\s+/g, '').length < 20) missingTrace.push('核心主干原理与规范政治术语');
  if (missingTrace.length) {
    reasons.push(`板块②【统编版教材精准溯源】缺少：${missingTrace.join('、')}`);
  }

  const dd = study.deepDerivation;
  const isChoice = q.questionType === '选择' || (!dd.isSubjective && /^[A-D]$/i.test(String(q.answer || '').trim()));
  if (isChoice) {
    if (!Array.isArray(dd.optionAnalysis) || dd.optionAnalysis.length < 4) {
      reasons.push(`板块③【逐项推导】选择题须逐一剖析全部题肢（至少 4 条，当前 ${dd.optionAnalysis?.length || 0} 条）`);
    } else {
      const wrongItems = dd.optionAnalysis.filter(o => o.status === 'wrong');
      if (wrongItems.length < 1) {
        reasons.push('板块③【逐项推导】须标明错误题肢/干扰项及其设错陷阱');
      } else {
        const missingTrap = wrongItems.filter(o => !o.trapType || o.trapType.replace(/\s+/g, '').length < 3);
        if (missingTrap.length > 0) {
          reasons.push(`板块③错误题肢未明确设错陷阱定性：${missingTrap.map(x => x.label).join('、')}`);
        }
      }
      const shortItems = dd.optionAnalysis.filter(o => o.analysis.replace(/\s+/g, '').length < 15);
      if (shortItems.length > 0) {
        reasons.push(`板块③题肢解析过于简略：${shortItems.map(x => x.label).join('、')}`);
      }
    }
  } else {
    if (!Array.isArray(dd.scoringPoints) || dd.scoringPoints.length < 3) {
      reasons.push(`板块③【主观题分点推导】须提供至少 3 条双维采分点（教材核心原理+结合材料分析），当前 ${dd.scoringPoints?.length || 0} 条`);
    } else {
      const incompleteSp = dd.scoringPoints.filter(sp =>
        sp.principle.replace(/\s+/g, '').length < 12 || sp.materialAnalysis.replace(/\s+/g, '').length < 15
      );
      if (incompleteSp.length > 0) {
        reasons.push('板块③主观题采分点须同时写清“教材核心原理/术语”和“结合材料精准分析”');
      }
    }
    if (!dd.templateAndHotspot || dd.templateAndHotspot.replace(/\s+/g, '').length < 30) {
      reasons.push('板块③主观题须附带【答题思路模板与时政热点升华点拨】（至少 30 字）');
    }
  }

  if (!Array.isArray(study.confusableAndRelated) || study.confusableAndRelated.length < 1 ||
      study.confusableAndRelated.some(c => c.distinction.replace(/\s+/g, '').length < 20)) {
    reasons.push('板块④【易混易错与关联考点】须至少包含 1 组实质性易混概念对比辨析');
  }

  if (!Array.isArray(study.recitationSummary) || study.recitationSummary.length < 2 ||
      study.recitationSummary.some(r => r.content.replace(/\s+/g, '').length < 25)) {
    reasons.push(`板块⑤【相关需背诵知识总结】须包含至少 2 条统编版教材主干必背原理/术语金句且每条不少于 25 字（当前 ${study.recitationSummary?.length || 0} 条）`);
  }

  const totalChars = computePoliticsStudyCharCount(study);
  if (totalChars < 650) {
    reasons.push(`高中政治五维解析总有效字数不足熔断线（当前 ${totalChars} 字 < 650 字底线）`);
  }

  const combinedText = [
    pb.materialClues,
    tt.corePrinciples,
    ...dd.optionAnalysis.map(o => o.analysis),
    ...dd.scoringPoints.map(s => `${s.principle} ${s.materialAnalysis}`),
    dd.templateAndHotspot,
    ...study.confusableAndRelated.map(c => c.distinction),
    ...study.recitationSummary.map(r => `${r.title} ${r.content}`)
  ].join('\n');
  if (/(?:^|[；。\n])(?:略|同上|见上题|见第\s*\d+\s*题|暂无)[；。\n]?$/m.test(combinedText)) {
    reasons.push('解析含“略/同上/见上题”等敷衍占位表述');
  }

  return { pass: reasons.length === 0, reasons, study, totalChars };
}

/**
 * 校验高中地理入库题目是否满足七大核心板块深度解析防偷懒门禁
 */
export function inspectSeniorGeoEnrichmentQuality(rawRow, { minChars = 650 } = {}) {
  const q = normalizeQuestionFields(rawRow);
  if (q.stage !== 'senior' || q.subjectKey !== 'geo') return { pass: true, reasons: [], totalChars: 0 };
  const analysis = String(q.analysis || '').trim();
  const reasons = [];

  const totalChars = analysis.replace(/\s+/g, '').length;
  if (totalChars < minChars) {
    reasons.push(`高中地理深度解析总有效字数不足门禁底线（当前 ${totalChars} 字 < ${minChars} 字）`);
  }

  const isChoice = q.questionType === '选择' || (Array.isArray(q.options) && q.options.length === 4);
  const requiredGroups = [
    ['【区域定位与空间尺度】'],
    ['【图文信息解码（审题破局点）】', '【图文信息解码】'],
    ['【地理过程与因果链推演（综合思维）】', '【地理过程与因果链推演】'],
    isChoice
      ? ['【选项逐一诊断与命题陷阱拆解】', '【选项逐一诊断与陷阱拆解】']
      : ['【评分细则拆解与踩点诊断】'],
    ['【人教版高中地理教材溯源】'],
    ['【高考名师延展与思维升华】'],
    ['【相关知识点】']
  ];

  const foundMarkers = [];
  for (const alts of requiredGroups) {
    const hit = alts.find(h => analysis.includes(h));
    if (!hit) {
      reasons.push(`缺少地理核心板块标签：${alts[0]}`);
    } else {
      foundMarkers.push({ heading: hit, idx: analysis.indexOf(hit) });
    }
  }

  if (foundMarkers.length === requiredGroups.length) {
    foundMarkers.sort((a, b) => a.idx - b.idx);
    for (let i = 0; i < foundMarkers.length; i++) {
      const start = foundMarkers[i].idx + foundMarkers[i].heading.length;
      const end = i + 1 < foundMarkers.length ? foundMarkers[i + 1].idx : analysis.length;
      const bodyLen = analysis.slice(start, end).replace(/[\s*#>-]/g, '').length;
      if (bodyLen < 25) {
        reasons.push(`地理板块 ${foundMarkers[i].heading} 内容过于简略（${bodyLen} 字 < 25 字）`);
      }
    }
  }

  if (!/必修|选择性必修/.test(analysis)) {
    reasons.push('【人教版高中地理教材溯源】须明确标注人教版教材册别（如必修第一册/第二册/选择性必修）');
  }

  if (isChoice && Array.isArray(q.options) && q.options.length === 4) {
    const cleanAns = String(q.answer || '').trim().replace(/[^A-D]/gi, '').toUpperCase();
    const wrongLetters = cleanAns.length === 1 ? ['A', 'B', 'C', 'D'].filter(l => l !== cleanAns) : ['A', 'B', 'C', 'D'];
    const diagStart = Math.max(
      analysis.indexOf('【选项逐一诊断与命题陷阱拆解】'),
      analysis.indexOf('【选项逐一诊断与陷阱拆解】')
    );
    const diagEnd = analysis.indexOf('【人教版高中地理教材溯源】');
    const diagSec = diagStart >= 0 ? analysis.slice(diagStart, diagEnd > diagStart ? diagEnd : undefined) : analysis;
    const missing = wrongLetters.filter(l => !new RegExp(`(?:^|[^A-Za-z])${l}(?:项|、|：|:|\\.|\\s)`).test(diagSec));
    if (missing.length > 0) {
      reasons.push(`【选项逐一诊断与陷阱拆解】未逐项分析选项：${missing.join('/')}`);
    }
  }

  if (/(?:^|[；。\n])(?:略|同上|见上题|见第\s*\d+\s*题|暂无)[；。\n]?$/m.test(analysis) ||
      /(?:内部(?:质检|核对|校对|复核)|答案核对依据)[：:]/.test(analysis)) {
    reasons.push('解析含禁止输出占位词或内部核对备注');
  }

  return { pass: reasons.length === 0, reasons, totalChars };
}

/**
 * 入库强校验总门禁：任一维度不达标直接拦截返回 { ok: false, reasons }
 */
export function validateQuestionQualityGate(rawRow, { requireEnglishEnrichment = false, requireHistoryEnrichment = false, requirePoliticsEnrichment = false, requireGeoEnrichment = false } = {}) {
  const reasons = [];
  const rawBlobForImgGuard = [
    rawRow?.image_url, rawRow?.imageUrl, rawRow?.stem_text, rawRow?.stem,
    rawRow?.analysis_text, rawRow?.analysis, rawRow?.en_study_json
  ].filter(Boolean).join('\n');
  if (/data:image\/[^;\s]+;base64,/i.test(rawBlobForImgGuard)) {
    reasons.push('严禁 base64 原图文本直接入库，所有配图必须走 R2 WebP 外链');
  }
  const listening = inspectEnglishListening(rawRow);
  if (listening.isListening) {
    reasons.push(`英语听力暂不上线: ${listening.reason}`);
  }
  const cross = inspectCrossSubjectQuestion(rawRow);
  if (cross.isPolluted) {
    reasons.push(`跨学科污染[${cross.kind}]: ${cross.detail}`);
  }
  const inc = inspectIncompleteQuestion(rawRow, { enforceMinAnalysisLength: true });
  if (inc.isIncomplete) {
    reasons.push(...inc.reasons);
  }
  const histCheck = inspectSeniorHistoryQuality(rawRow);
  if (histCheck && !histCheck.pass) {
    reasons.push(`高中历史选择题解析缺少必备要素: ${histCheck.missing.join('、')}`);
  }
  if (requireEnglishEnrichment) {
    const enCheck = inspectEnglishEnrichmentQuality(rawRow);
    if (!enCheck.pass) reasons.push(...enCheck.reasons);
  }
  if (requireHistoryEnrichment) {
    const histRichCheck = inspectSeniorHistoryEnrichmentQuality(rawRow);
    if (!histRichCheck.pass) reasons.push(...histRichCheck.reasons);
  }
  if (requirePoliticsEnrichment) {
    const polRichCheck = inspectSeniorPoliticsEnrichmentQuality(rawRow);
    if (!polRichCheck.pass) reasons.push(...polRichCheck.reasons);
  }
  if (requireGeoEnrichment) {
    const geoRichCheck = inspectSeniorGeoEnrichmentQuality(rawRow);
    if (!geoRichCheck.pass) reasons.push(...geoRichCheck.reasons);
  }
  return {
    ok: reasons.length === 0,
    reasons
  };
}

function normVocabNoteItem(it) {
  if (!it || typeof it !== 'object') return null;
  const word = String(it.word || it.term || '').trim();
  const phoneticPosMeaning = String(it.phoneticPosMeaning || it.phonetic_pos_meaning || '').trim();
  if (!word && !phoneticPosMeaning) return null;
  const out = {
    word: word || phoneticPosMeaning.split(/\s+/)[0] || '',
    phoneticPosMeaning: phoneticPosMeaning || word,
    wordFamily: String(it.wordFamily || it.word_family || '').trim(),
    synonyms: String(it.synonyms || '').trim(),
    confusable: String(it.confusable || '').trim()
  };
  const etymology = String(it.etymology || it.affix || '').trim();
  const polysemy = String(it.polysemy || it.secondaryMeaning || '').trim();
  if (etymology) out.etymology = etymology;
  if (polysemy) out.polysemy = polysemy;
  return out;
}

/**
 * 英语专属“局部 + 整题 + 划词”笔记同题组自动归并纯函数（按 sourceQuestionId 统一维护同一张笔记卡片）
 */
export function mergeEnglishNoteContent(existingContent = {}, req = {}) {
  const ex = (existingContent && typeof existingContent === 'object') ? existingContent : {};
  const payload = (req.contentJson && typeof req.contentJson === 'object') ? req.contentJson : req;
  const mode = String(req.mode || (req.saveFullPassage || req.noteType === 'vocab_passage' ? 'save_all' : (req.unitType && req.unitData ? 'toggle' : 'add'))).trim();

  const next = {
    sourceMeta: { ...(ex.sourceMeta && typeof ex.sourceMeta === 'object' ? ex.sourceMeta : {}) },
    fullGroupSaved: Boolean(ex.fullGroupSaved),
    translation: String(ex.translation || '').trim(),
    fullTranslation: String(ex.fullTranslation || '').trim(),
    items: Array.isArray(ex.items) ? ex.items.map(normVocabNoteItem).filter(Boolean) : [],
    questionItems: Array.isArray(ex.questionItems) ? ex.questionItems.filter(Boolean) : [],
    sentenceItems: Array.isArray(ex.sentenceItems) ? ex.sentenceItems.filter(Boolean) : [],
    writingItems: Array.isArray(ex.writingItems) ? ex.writingItems.filter(Boolean) : [],
    excerptItems: Array.isArray(ex.excerptItems) ? ex.excerptItems.filter(Boolean) : []
  };

  const inMeta = req.sourceMeta || payload.sourceMeta;
  if (inMeta && typeof inMeta === 'object') {
    for (const [k, v] of Object.entries(inMeta)) {
      if (v !== undefined && v !== null && String(v).trim()) {
        next.sourceMeta[k] = String(v).trim();
      }
    }
  }

  let changed = false;
  const inTrans = String(payload.translation || '').trim();
  if (inTrans && !next.translation) {
    next.translation = inTrans;
    changed = true;
  }
  const inFullTrans = String(payload.fullTranslation || '').trim();
  if (inFullTrans && !next.fullTranslation) {
    next.fullTranslation = inFullTrans;
    changed = true;
  }

  const getKey = (type, item) => {
    if (!item || typeof item !== 'object') return '';
    if (type === 'vocab') return String(item.word || item.unitId || '').trim().toLowerCase();
    if (type === 'excerpt') return String(item.text || '').replace(/\s+/g, ' ').trim().toLowerCase();
    return String(item.unitId || item.no || item.title || item.sentence || '').trim();
  };

  const normalizeUnit = (type, item) => {
    if (!item || typeof item !== 'object') return null;
    if (type === 'vocab') return normVocabNoteItem(item);
    if (type === 'question') {
      const unitId = String(item.unitId || `q_${item.no || ''}`).trim();
      if (!unitId && !item.analysis) return null;
      return {
        unitId,
        no: String(item.no || '').trim(),
        answer: String(item.answer || '').trim(),
        locate: String(item.locate || '').trim(),
        analysis: String(item.analysis || '').trim(),
        distractors: String(item.distractors || '').trim(),
        strategy: String(item.strategy || '').trim()
      };
    }
    if (type === 'sentence') {
      const sentence = String(item.sentence || '').trim();
      const unitId = String(item.unitId || `s_${item.no || sentence.slice(0, 24)}`).trim();
      if (!sentence && !item.trunk) return null;
      return {
        unitId,
        no: String(item.no || '').trim(),
        sentence,
        trunk: String(item.trunk || '').trim(),
        modifiers: String(item.modifiers || '').trim(),
        grammarTip: String(item.grammarTip || '').trim(),
        translation: String(item.translation || '').trim()
      };
    }
    if (type === 'writing') {
      const unitId = String(item.unitId || item.title || '').trim();
      const content = String(item.sentence || item.content || '').trim();
      if (!unitId && !content) return null;
      return {
        unitId: unitId || `w_${content.slice(0, 24)}`,
        kind: String(item.kind || '范文亮点').trim(),
        title: String(item.title || '').trim(),
        sentence: content,
        translation: String(item.translation || '').trim(),
        analysis: String(item.analysis || '').trim()
      };
    }
    if (type === 'excerpt') {
      const text = String(item.text || '').replace(/\s+/g, ' ').trim().slice(0, 800);
      if (!text) return null;
      return {
        unitId: String(item.unitId || `ex_${Date.now().toString(36)}`).trim(),
        text,
        sourceTag: String(item.sourceTag || '').trim(),
        sectionLabel: String(item.sectionLabel || '').trim(),
        createdAt: String(item.createdAt || new Date().toISOString().slice(0, 16).replace('T', ' '))
      };
    }
    return null;
  };

  const arrayForType = type => {
    if (type === 'vocab') return next.items;
    if (type === 'question') return next.questionItems;
    if (type === 'sentence') return next.sentenceItems;
    if (type === 'writing') return next.writingItems;
    if (type === 'excerpt') return next.excerptItems;
    return null;
  };

  const isAllEmpty = () => (
    !next.fullGroupSaved &&
    next.items.length === 0 &&
    next.questionItems.length === 0 &&
    next.sentenceItems.length === 0 &&
    next.writingItems.length === 0 &&
    next.excerptItems.length === 0
  );

  const unitType = String(req.unitType || '').trim();
  if ((mode === 'toggle' || mode === 'remove') && unitType && req.unitData) {
    const arr = arrayForType(unitType);
    const norm = normalizeUnit(unitType, req.unitData);
    if (!arr || !norm) {
      return { content: next, active: false, removed: false, changed: false, isEmpty: isAllEmpty(), addedCount: 0 };
    }
    const targetKey = getKey(unitType, norm);
    const targetUnitId = String(req.unitData.unitId || norm.unitId || '').trim();
    const existIdx = arr.findIndex(it => {
      const k = getKey(unitType, it);
      if (targetUnitId && it.unitId && String(it.unitId) === targetUnitId) return true;
      return Boolean(targetKey && k && k === targetKey);
    });

    if (existIdx >= 0) {
      arr.splice(existIdx, 1);
      return { content: next, active: false, removed: true, changed: true, isEmpty: isAllEmpty(), addedCount: 0 };
    }
    if (mode === 'remove') {
      return { content: next, active: false, removed: false, changed: false, isEmpty: isAllEmpty(), addedCount: 0 };
    }
    arr.push(norm);
    return { content: next, active: true, removed: false, changed: true, isEmpty: false, addedCount: 1 };
  }

  let addedCount = 0;
  const mergeList = (type, incomingRaw = []) => {
    const arr = arrayForType(type);
    if (!arr || !Array.isArray(incomingRaw)) return;
    const seen = new Map();
    arr.forEach((it, idx) => {
      const k = getKey(type, it);
      if (k) seen.set(k, idx);
    });
    for (const rawItem of incomingRaw) {
      const norm = normalizeUnit(type, rawItem);
      if (!norm) continue;
      const k = getKey(type, norm);
      if (k && seen.has(k)) {
        if (type === 'vocab') {
          const prev = arr[seen.get(k)];
          if ((!prev.etymology && norm.etymology) || (!prev.polysemy && norm.polysemy)) {
            arr[seen.get(k)] = { ...prev, ...norm };
            changed = true;
          }
        }
        continue;
      }
      if (k) seen.set(k, arr.length);
      arr.push(norm);
      addedCount += 1;
      changed = true;
    }
  };

  const incomingVocab = Array.isArray(payload.items)
    ? payload.items
    : (Array.isArray(req.items) ? req.items : (payload.word || payload.phoneticPosMeaning ? [payload] : []));
  mergeList('vocab', incomingVocab);
  mergeList('question', payload.questionItems);
  mergeList('sentence', payload.sentenceItems);
  mergeList('writing', payload.writingItems);
  mergeList('excerpt', payload.excerptItems);

  if (unitType && req.unitData) {
    mergeList(unitType, [req.unitData]);
  }

  if (mode === 'save_all' && !next.fullGroupSaved) {
    next.fullGroupSaved = true;
    changed = true;
  }

  return {
    content: next,
    active: true,
    removed: false,
    changed,
    isEmpty: isAllEmpty(),
    addedCount
  };
}
