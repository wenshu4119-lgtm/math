// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 艺考冲刺战略拆解核心引擎：分科摸底梯度诊断 + 新课标I卷/湖北高考试卷真实题型拿分拆解 + 课时与日历驱动

import {
  computeTwoLayerDiagnosis,
  getEnrichedQuestionGraph,
  getQuickTargetPresetByTotal
} from './gaokao-question-graph.mjs';

export {
  computeTwoLayerDiagnosis,
  getEnrichedQuestionGraph,
  getQuickTargetPresetByTotal
};

export const STRATEGY_SUBJECT_LABELS = Object.freeze({
  cn: '语文',
  math: '数学',
  en: '英语',
  politics: '政治',
  hist: '历史',
  geo: '地理',
  phys: '物理',
  chem: '化学',
  bio: '生物'
});

export const STRATEGY_SUBJECT_MAX_SCORES = Object.freeze({
  cn: 150,
  math: 150,
  en: 150,
  politics: 100,
  hist: 100,
  geo: 100,
  phys: 100,
  chem: 100,
  bio: 100
});

// 艺考生文化课典型单科摸底占比参考（中文/文综偏稳，数英偏薄弱）
const DEFAULT_BASELINE_WEIGHTS = Object.freeze({
  cn: 0.255,
  math: 0.125,
  en: 0.145,
  politics: 0.165,
  hist: 0.160,
  geo: 0.150,
  phys: 0.120,
  chem: 0.140,
  bio: 0.145
});

export const GAOKAO_PAPER_BLUEPRINTS = Object.freeze({
  cn: Object.freeze({
    maxScore: 150,
    passCriteria: '现代文/文言文选择正答率 ≥ 85% + 必背名篇名句默写 100% 全对 + 作文审题立意达二类文保底',
    dailyFocusTemplates: Object.freeze([
      '语文 · 现代文阅读信息筛选选择 + 名篇名句情境默写',
      '语文 · 文言文高频实词断句与直译踩分专项',
      '语文 · 语言文字运用（成语/病句/衔接）保底刷题',
      '语文 · 古代诗歌鉴赏意象手法与二类文审题立意训练'
    ]),
    dropLow: '现代文阅读主观简答深层意蕴题（最后2题）、文言文冷僻文化常识辨析',
    dropMid: '现代文阅读审美鉴赏探究难点、复杂修辞辨析微小题',
    dropHigh: '仅舍弃极偏开放探究压轴 1 小问，其余全盘覆盖冲高分',
    sections: Object.freeze([
      { name: '现代文阅读基础选择与信息筛选', max: 21, tier: 'must', baselineShare: 0.16 },
      { name: '名篇名句默写', max: 6, tier: 'must', baselineShare: 0.04 },
      { name: '语言文字运用', max: 18, tier: 'must', baselineShare: 0.14 },
      { name: '文言文断句翻译与理解', max: 22, tier: 'must', baselineShare: 0.13 },
      { name: '作文保底与立意提升', max: 60, tier: 'must', baselineShare: 0.45 },
      { name: '古代诗歌鉴赏基础踩分', max: 9, tier: 'breakthrough', baselineShare: 0.04 },
      { name: '现代文主观简答进阶', max: 14, tier: 'drop', baselineShare: 0.04 }
    ])
  }),
  math: Object.freeze({
    maxScore: 150,
    passCriteria: '前 8 道单选/基础填空变式训练正确率 ≥ 85% + 概率/解三角形/数列前两问解答步骤规范拿满',
    dailyFocusTemplates: Object.freeze([
      '数学 · 集合/复数/向量/不等式基础选填前8题专项',
      '数学 · 三角函数与解三角形基础选填 + 大题前两问',
      '数学 · 数列通项求和与立体几何证明保底抢分',
      '数学 · 概率统计规范答题 + 选填中档提速训练'
    ]),
    dropLow: '圆锥曲线第2问硬算、导数含参恒成立压轴、多选第11题/填空第14题高难选项',
    dropMid: '导数双变量极值点偏移压轴、圆锥曲线定点定值复杂消元第2问',
    dropHigh: '仅舍弃导数/解析几何最后一问高强度纯代数计算（约14分），保住第一问及中档全分',
    sections: Object.freeze([
      { name: '集合/复数/向量/三角/数列/立体几何基础选填', max: 45, tier: 'must', baselineShare: 0.56 },
      { name: '概率统计/解三角形/数列解答题前两问', max: 43, tier: 'must', baselineShare: 0.30 },
      { name: '中档选填突破(第7-8/10-11/14题基础项)', max: 22, tier: 'breakthrough', baselineShare: 0.10 },
      { name: '圆锥曲线与导数第1问保底', max: 16, tier: 'breakthrough', baselineShare: 0.04 },
      { name: '圆锥曲线第2问与导数恒成立压轴', max: 24, tier: 'drop', baselineShare: 0.00 }
    ])
  }),
  en: Object.freeze({
    maxScore: 120,
    passCriteria: '3500高频核心词群每日默写 100% 通过 + 阅读A/B/C细节定位正确率 ≥ 85% + 作文模板零语法低级错',
    dailyFocusTemplates: Object.freeze([
      '英语 · 阅读理解A/B/C篇细节定位 + 高频核心词群巩固',
      '英语 · 七选五逻辑衔接 + 语法填空十大必考词性突破',
      '英语 · 完形填空高频词义复现与上下文线索定位',
      '英语 · 应用文高分功能句模板 + 读后续写动作心理描写句套练'
    ]),
    dropLow: '阅读理解D篇高难主旨推理与长难句、完形填空熟词生义偏难空、读后续写高阶修辞扩写',
    dropMid: '阅读D篇学术长难句推断 2 题、完形复杂语境情感辨析偏难题',
    dropHigh: '聚焦阅读D篇生僻选项，巩固笔试读写译各模块',
    sections: Object.freeze([
      { name: '阅读理解A/B/C篇细节题', max: 27.5, tier: 'must', baselineShare: 0.29, halfStep: true },
      { name: '七选五逻辑衔接', max: 12.5, tier: 'must', baselineShare: 0.13, halfStep: true },
      { name: '语法填空高频考点', max: 15, tier: 'must', baselineShare: 0.12, halfStep: true },
      { name: '应用文高分模板', max: 15, tier: 'must', baselineShare: 0.14, halfStep: true },
      { name: '完形填空基础词义复现', max: 15, tier: 'breakthrough', baselineShare: 0.13, halfStep: true },
      { name: '读后续写保底框架', max: 25, tier: 'breakthrough', baselineShare: 0.16, halfStep: true },
      { name: '阅读理解D篇高难推理与长难句', max: 10, tier: 'drop', baselineShare: 0.03, halfStep: true }
    ])
  }),
  politics: Object.freeze({
    maxScore: 100,
    passCriteria: '统编教材核心踩分术语 100% 默写过关 + 选择题正答率 ≥ 85% + 主观题按“教材术语+材料概括”分点作答',
    dailyFocusTemplates: Object.freeze([
      '政治 · 经济与当代国际政治选择题排除法专项',
      '政治 · 必修二/三制度优势与基层治理核心术语默写+材料题',
      '政治 · 哲学唯物论辩证法原理对应与主观题模板套练',
      '政治 · 法律与逻辑生活高频错点辨析与大题踩分演练'
    ]),
    dropLow: '逻辑与思维形式推理复杂辨析、哲学冷僻引言语义推理选择题',
    dropMid: '高难跨模块复合探究开放题微调扣分点',
    dropHigh: '无明显放弃题型，选择题全保底+主观题踩分规范冲高分',
    sections: Object.freeze([
      { name: '选择题高频必拿(排除法+教材原话)', max: 48, tier: 'must', mcqCount: 16, mcqEach: 3, baselineShare: 0.56 },
      { name: '经济/政治材料概括与核心术语踩分', max: 28, tier: 'must', baselineShare: 0.28 },
      { name: '哲学/逻辑/法律主观题模板与原理对应', max: 24, tier: 'breakthrough', baselineShare: 0.16 }
    ])
  }),
  hist: Object.freeze({
    maxScore: 100,
    passCriteria: '核心历史时间轴与阶段特征 100% 过关 + 选择题正答率 ≥ 85% + 材料概括“背景/措施/影响”不丢踩分点',
    dailyFocusTemplates: Object.freeze([
      '历史 · 中国古代史时空定位与制度演变选择题专项',
      '历史 · 中国近现代史主干时间轴 + 材料概括原因影响模板',
      '历史 · 世界史资本主义兴起与冷战格局选择题突破',
      '历史 · 开放性小论文“观点+史实+升华”保底结构演练'
    ]),
    dropLow: '开放性小论文高阶史观深化拔高段（保基本观点+2例史实即可）、冷僻史学考据选择题',
    dropMid: '史学理论辨析冷门选项、小论文高阶跨时空比较得分点',
    dropHigh: '无战略放弃大模块，全面巩固史实链冲刺高分档',
    sections: Object.freeze([
      { name: '选择题高频必拿(时空定位+阶段特征)', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3, baselineShare: 0.54 },
      { name: '材料概括与原因/影响类踩分模板', max: 43, tier: 'must', baselineShare: 0.38 },
      { name: '开放性小论文观点提炼与史论结合', max: 12, tier: 'drop', baselineShare: 0.08 }
    ])
  }),
  geo: Object.freeze({
    maxScore: 100,
    passCriteria: '区位分析与生态保护答题模板 100% 默写通过 + 选择题正答率 ≥ 85% + 图表经纬网判读零失误',
    dailyFocusTemplates: Object.freeze([
      '地理 · 农业/工业/交通区位分析模板 + 选择题读图定位',
      '地理 · 大气环流/气候成因与水循环基础选择题专项',
      '地理 · 区域可持续发展与生态问题措施类主观题过关',
      '地理 · 地质地貌过程推理与等值线图表高频踩分练'
    ]),
    dropLow: '自然地理高难微观地形演变推理、局部偏难太阳视运动/昼夜长短计算',
    dropMid: '复杂地貌演变多环节因果链压轴小问',
    dropHigh: '无战略放弃大模块，自然与人文双线冲刺高分',
    sections: Object.freeze([
      { name: '选择题基础必拿(区位/气候/水文/人文)', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3, baselineShare: 0.54 },
      { name: '人文地理区位与区域可持续发展模板', max: 32, tier: 'must', baselineShare: 0.32 },
      { name: '自然地理过程推理与成因分析', max: 23, tier: 'drop', baselineShare: 0.14 }
    ])
  }),
  phys: Object.freeze({
    maxScore: 100,
    passCriteria: '前7道基础选择与实验基础题正确率 ≥ 85% + 力学计算题第一问公式踩分拿全',
    dailyFocusTemplates: Object.freeze([
      '物理 · 直线运动与受力平衡基础选择专项',
      '物理 · 电学实验读数电路设计与基础大题第一问',
      '物理 · 动能定理与圆周运动中档规范拿分练',
      '物理 · 电磁感应基础模型与选考热学保底分专项'
    ]),
    dropLow: '带电粒子在复合场多阶段运动最后一问、复杂弹簧碰撞多解压轴',
    dropMid: '压轴力学/电磁大题最后一问高维数学消元',
    dropHigh: '仅防多选第10题高难选项与压轴计算最后一问小分',
    sections: Object.freeze([
      { name: '单选与基础多选前排', max: 28, tier: 'must', mcqCount: 7, mcqEach: 4, baselineShare: 0.45 },
      { name: '实验基础读数与常规电路', max: 16, tier: 'must', baselineShare: 0.25 },
      { name: '力学与电磁学中档大题前两问', max: 34, tier: 'breakthrough', baselineShare: 0.25 },
      { name: '带电粒子复合场压轴最后一问', max: 22, tier: 'drop', baselineShare: 0.05 }
    ])
  }),
  chem: Object.freeze({
    maxScore: 100,
    passCriteria: '前12道选择题正确率 ≥ 85% + 工艺流程“酸浸/调pH/除杂”固定术语得分率 ≥ 80%',
    dailyFocusTemplates: Object.freeze([
      '化学 · 元素周期律与阿伏伽德罗常数选择题专项',
      '化学 · 工业流程高频设问（除杂/调节pH）保底模板',
      '化学 · 实验基础制备装置与电化学原理得分练',
      '化学 · 有机基础官能团转化与热化学计算拿分练'
    ]),
    dropLow: '复杂等效平衡定量计算、陌生有机合成逆推压轴与复杂同分异构体全枚举',
    dropMid: '晶胞密度复杂几何计算与陌生多步平衡压轴小问',
    dropHigh: '仅防偏难同分异构体计数与极复杂Ksp多平衡计算',
    sections: Object.freeze([
      { name: '选择题高频必拿', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3, baselineShare: 0.56 },
      { name: '工艺流程与实验基础空', max: 28, tier: 'must', baselineShare: 0.28 },
      { name: '反应原理与有机推断基础问', max: 17, tier: 'breakthrough', baselineShare: 0.14 },
      { name: '复杂平衡定量计算与压轴同分异构体', max: 10, tier: 'drop', baselineShare: 0.02 }
    ])
  }),
  bio: Object.freeze({
    maxScore: 100,
    passCriteria: '教材黑体字核心概念填空 100% 默写通过 + 选择题正答率 ≥ 85%',
    dailyFocusTemplates: Object.freeze([
      '生物 · 细胞结构代谢与光合呼吸必拿选择题专项',
      '生物 · 神经/体液/免疫调节教材术语填空过关',
      '生物 · 种群群落生态与基因工程保底大题套练',
      '生物 · 遗传系谱图基本判断与伴性遗传基础分析'
    ]),
    dropLow: '自由组合致死偏难概率连乘、多对等位基因连锁互换计算最后一问',
    dropMid: '复杂实验设计对照验证全英文/长句严谨表述压轴空',
    dropHigh: '无大块放弃内容，全线稳拿高分',
    sections: Object.freeze([
      { name: '选择题基础必拿', max: 36, tier: 'must', mcqCount: 18, mcqEach: 2, baselineShare: 0.52 },
      { name: '代谢/调节/生态必背术语填空', max: 34, tier: 'must', baselineShare: 0.34 },
      { name: '遗传系谱与生物技术中档分析', max: 20, tier: 'breakthrough', baselineShare: 0.12 },
      { name: '遗传规律高难概率计算最后一问', max: 10, tier: 'drop', baselineShare: 0.02 }
    ])
  })
});

function allocateIntegerTotal(rawValues, minBounds, maxBounds, targetTotal) {
  const keys = Object.keys(rawValues);
  const ints = {};
  const rems = {};
  let sum = 0;

  for (const k of keys) {
    const lo = Number(minBounds[k] ?? 0);
    const hi = Number(maxBounds[k] ?? 999);
    const clamped = Math.max(lo, Math.min(hi, Number(rawValues[k] || 0)));
    ints[k] = Math.floor(clamped);
    rems[k] = clamped - ints[k];
    sum += ints[k];
  }

  let diff = Math.round(targetTotal) - sum;
  if (diff > 0) {
    const order = [...keys].sort((a, b) => rems[b] - rems[a]);
    let guard = 0;
    while (diff > 0 && guard < 2000) {
      let progressed = false;
      for (const k of order) {
        if (diff <= 0) break;
        if (ints[k] < maxBounds[k]) {
          ints[k] += 1;
          diff -= 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      guard += 1;
    }
  } else if (diff < 0) {
    const order = [...keys].sort((a, b) => rems[a] - rems[b]);
    let guard = 0;
    while (diff < 0 && guard < 2000) {
      let progressed = false;
      for (const k of order) {
        if (diff >= 0) break;
        if (ints[k] > minBounds[k]) {
          ints[k] -= 1;
          diff += 1;
          progressed = true;
        }
      }
      if (!progressed) break;
      guard += 1;
    }
  }
  return ints;
}

export function estimateDefaultSubjectBaselines(totalScore = 320, comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
  const subjects = Array.isArray(comboSubjects) && comboSubjects.length
    ? [...new Set(comboSubjects.filter(k => STRATEGY_SUBJECT_MAX_SCORES[k]))]
    : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const maxPossible = subjects.reduce((s, k) => s + (STRATEGY_SUBJECT_MAX_SCORES[k] || 100), 0);
  const safeTotal = Math.max(0, Math.min(maxPossible, Math.round(Number(totalScore || 320))));

  const weightSum = subjects.reduce((s, k) => s + (DEFAULT_BASELINE_WEIGHTS[k] || 0.15), 0) || 1;
  const raw = {};
  const minBounds = {};
  const maxBounds = {};
  for (const k of subjects) {
    minBounds[k] = 0;
    maxBounds[k] = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
    raw[k] = safeTotal * ((DEFAULT_BASELINE_WEIGHTS[k] || 0.15) / weightSum);
  }
  return allocateIntegerTotal(raw, minBounds, maxBounds, safeTotal);
}

export function normalizeSubjectBaselines(rawBaselines, totalScore = 320, comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo']) {
  const subjects = Array.isArray(comboSubjects) && comboSubjects.length
    ? [...new Set(comboSubjects.filter(k => STRATEGY_SUBJECT_MAX_SCORES[k]))]
    : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];

  const obj = rawBaselines && typeof rawBaselines === 'object' ? rawBaselines : {};
  const validKeys = subjects.filter(k => obj[k] !== undefined && obj[k] !== null && obj[k] !== '' && Number.isFinite(Number(obj[k])));

  if (!validKeys.length) {
    const est = estimateDefaultSubjectBaselines(totalScore, subjects);
    const total = subjects.reduce((s, k) => s + Number(est[k] || 0), 0);
    return { subjectBaselines: est, totalBaselineScore: total, isCustom: false };
  }

  if (validKeys.length === subjects.length) {
    const clean = {};
    let total = 0;
    for (const k of subjects) {
      const maxS = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
      clean[k] = Math.max(0, Math.min(maxS, Math.round(Number(obj[k]))));
      total += clean[k];
    }
    return { subjectBaselines: clean, totalBaselineScore: total, isCustom: true };
  }

  // 部分单科填写时，保留已填科，其余科按总分差额估算补齐
  const clean = {};
  let filledSum = 0;
  for (const k of validKeys) {
    const maxS = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
    clean[k] = Math.max(0, Math.min(maxS, Math.round(Number(obj[k]))));
    filledSum += clean[k];
  }
  const missing = subjects.filter(k => clean[k] === undefined);
  const remTarget = Math.max(0, Math.round(Number(totalScore || filledSum) - filledSum));
  const estMissing = estimateDefaultSubjectBaselines(remTarget, missing);
  for (const k of missing) clean[k] = estMissing[k] || 0;
  const total = subjects.reduce((s, k) => s + Number(clean[k] || 0), 0);
  return { subjectBaselines: clean, totalBaselineScore: total, isCustom: true };
}

export function classifySubjectStrength(subjectKey, baselineScore) {
  const maxS = STRATEGY_SUBJECT_MAX_SCORES[subjectKey] || 100;
  const ratio = Number(baselineScore || 0) / maxS;
  if (ratio < 0.30) {
    return { level: 'critical', tag: '严重瘸腿 · 待救火', shortTag: '急需救火', badgeCls: 'is-critical' };
  }
  if (ratio < 0.48) {
    return { level: 'weak', tag: '薄弱急追区', shortTag: '薄弱追分', badgeCls: 'is-weak' };
  }
  if (ratio < 0.66) {
    return { level: 'main', tag: '主力提分区', shortTag: '主力提分', badgeCls: 'is-main' };
  }
  return { level: 'strong', tag: '优势保分区', shortTag: '优势稳保', badgeCls: 'is-strong' };
}

function formatQuarterScore(val) {
  const rounded = Math.round(Number(val || 0) * 2) / 2;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
}

export function buildSubjectPaperBreakdown(subjectKey, targetScore, baselineScore = 0) {
  const bp = GAOKAO_PAPER_BLUEPRINTS[subjectKey] || GAOKAO_PAPER_BLUEPRINTS.politics;
  const maxS = bp.maxScore || STRATEGY_SUBJECT_MAX_SCORES[subjectKey] || 100;
  const safeTarget = Math.max(0, Math.min(maxS, Math.round(Number(targetScore || 0))));
  const safeBase = Math.max(0, Math.min(maxS, Math.round(Number(baselineScore || 0))));
  const isEn = subjectKey === 'en';
  const unit = isEn ? 0.5 : 1;

  // 先把目标分按优先级依次填满 must -> breakthrough -> drop，再按各题型上限和比例微调至精确守恒
  const items = bp.sections.map((sec, idx) => ({
    index: idx + 1,
    name: sec.name,
    maxScore: sec.max,
    tier: sec.tier,
    mcqCount: sec.mcqCount || 0,
    mcqEach: sec.mcqEach || 0,
    currentEstimate: Math.min(sec.max, Math.round((safeBase * (sec.baselineShare || 0)) / unit) * unit),
    targetFloor: 0
  }));

  // 先给保底类按基线能力分档铺底（保底占比随总分提高，不会超出各模块满分，也不会总和超过 safeTarget）
  const mustIndices = items.map((it, i) => (it.tier === 'must' ? i : -1)).filter(i => i >= 0);
  const breakIndices = items.map((it, i) => (it.tier === 'breakthrough' ? i : -1)).filter(i => i >= 0);
  const dropIndices = items.map((it, i) => (it.tier === 'drop' ? i : -1)).filter(i => i >= 0);

  // 第 1 步：分配保底类 (must)
  const mustMaxTotal = mustIndices.reduce((s, i) => s + items[i].maxScore, 0);
  const mustRatio = mustMaxTotal > 0 ? Math.min(1, safeTarget / mustMaxTotal) : 0;
  // 若有 breakthrough，给 breakthrough 预留空间（目标越接近/超过 mustMaxTotal，must 留白给少量高性价比突破）
  let budgetLeft = safeTarget;
  const reserveForBreak = breakIndices.length
    ? Math.max(0, Math.min(Math.round(safeTarget * 0.22), safeTarget - Math.round(mustMaxTotal * 0.72)))
    : 0;
  const mustTargetTotal = Math.min(mustMaxTotal, Math.max(0, safeTarget - reserveForBreak));

  if (mustIndices.length && mustTargetTotal > 0) {
    let allocated = 0;
    for (const idx of mustIndices) {
      const sec = items[idx];
      const share = sec.maxScore / mustMaxTotal;
      let val = Math.min(sec.maxScore, Math.floor((mustTargetTotal * share) / unit) * unit);
      // 选择题按整数题数取整更贴合实战考纲体验
      if (sec.mcqEach && val > 0) {
        const qCnt = Math.min(sec.mcqCount, Math.floor(val / sec.mcqEach));
        val = qCnt * sec.mcqEach;
      }
      sec.targetFloor = val;
      allocated += val;
    }
    let rem = Number((mustTargetTotal - allocated).toFixed(1));
    while (rem >= unit - 1e-6) {
      let moved = false;
      for (const idx of mustIndices) {
        if (rem < unit - 1e-6) break;
        if (items[idx].targetFloor + unit <= items[idx].maxScore + 1e-6) {
          items[idx].targetFloor = Number((items[idx].targetFloor + unit).toFixed(1));
          rem = Number((rem - unit).toFixed(1));
          moved = true;
        }
      }
      if (!moved) break;
    }
    budgetLeft = Number((safeTarget - mustIndices.reduce((s, i) => s + items[i].targetFloor, 0)).toFixed(1));
  }

  // 第 2 步：用剩余分值依次填突破模块 (breakthrough)，仍剩则回填 must 满额，最后才动 drop
  const fillOrder = [...breakIndices, ...mustIndices, ...dropIndices];
  for (const idx of fillOrder) {
    if (budgetLeft <= 1e-6) break;
    const sec = items[idx];
    const room = Number((sec.maxScore - sec.targetFloor).toFixed(1));
    if (room <= 0) continue;
    const add = Math.min(room, Math.floor((budgetLeft + 1e-6) / unit) * unit);
    if (add > 0) {
      sec.targetFloor = Number((sec.targetFloor + add).toFixed(1));
      budgetLeft = Number((budgetLeft - add).toFixed(1));
    }
  }

  // 构建第 3 列公式化人类可读文本（带题数×分值与精确 = 锁定 X+ 分）
  const activeParts = items.filter(it => it.targetFloor > 0).map(it => {
    if (it.mcqCount && it.mcqEach) {
      const exactQ = Math.round((it.targetFloor / it.mcqEach) * 10) / 10;
      if (Number.isInteger(exactQ)) {
        return `${it.name}(${exactQ}题×${it.mcqEach}分=${it.targetFloor}分)`;
      }
    }
    return `${it.name}(${formatQuarterScore(it.targetFloor)}分)`;
  });
  const mustScoreFormulaText = activeParts.length
    ? `${activeParts.join(' + ')} = 锁定 ${safeTarget}+ 分`
    : `基础保底拿分 = 锁定 ${safeTarget} 分`;

  const ratio = safeTarget / maxS;
  const zeroDropItems = items.filter(it => it.targetFloor <= 0).map(it => `${it.name}(${it.maxScore}分)`);
  let strategicDropText;
  if (ratio < 0.65) {
    strategicDropText = bp.dropLow + (zeroDropItems.length ? `；暂不攻坚：${zeroDropItems.slice(0, 2).join('、')}` : '');
  } else if (ratio < 0.80) {
    strategicDropText = bp.dropMid + (zeroDropItems.length ? `（舍弃压轴分：${zeroDropItems.slice(0, 2).join('、')}）` : '');
  } else {
    strategicDropText = bp.dropHigh;
  }

  return {
    items,
    targetTotal: Number(items.reduce((s, it) => s + it.targetFloor, 0).toFixed(1)),
    mustScoreFormulaText,
    strategicDropText,
    passCriteria: bp.passCriteria,
    focusPhases: bp.dailyFocusTemplates
  };
}

function defaultTargetSoftCap(subjectKey, baseScore, totalTargetScore) {
  const maxS = STRATEGY_SUBJECT_MAX_SCORES[subjectKey] || 100;
  const totalT = Number(totalTargetScore || 450);
  if (subjectKey === 'math') {
    if (totalT <= 460) return Math.min(maxS - 5, Math.max(baseScore + 15, 76));
    if (totalT <= 525) return Math.min(maxS - 5, Math.max(baseScore + 25, Math.min(92, baseScore + 56)));
    return Math.min(maxS - 4, Math.max(baseScore + 30, 112));
  }
  if (subjectKey === 'phys') {
    if (totalT <= 500) return Math.min(maxS - 4, Math.max(baseScore + 12, 66));
    return Math.min(maxS - 3, 82);
  }
  if (subjectKey === 'en') {
    if (totalT <= 500) return Math.min(maxS - 5, Math.max(baseScore + 20, 102));
    return Math.min(maxS - 4, 122);
  }
  if (subjectKey === 'cn') {
    return Math.min(maxS - 8, Math.max(baseScore + 12, totalT >= 530 ? 116 : 108));
  }
  // 政史地化生：75~88 为性价比最高的主力提分区
  const highEnd = totalT >= 540 ? 90 : (totalT >= 490 ? 84 : 78);
  return Math.min(maxS - 2, Math.max(baseScore + 10, highEnd));
}

// 各科逆向拆解提分 ROI 权重（文综/英语基础提分性价比高，数学保前8+3大题抢分权重高，语文作文限速）
const GAIN_ROI_WEIGHTS = Object.freeze({
  cn: 0.72,
  math: 1.55,
  en: 1.65,
  politics: 1.35,
  hist: 1.25,
  geo: 1.18,
  phys: 1.28,
  chem: 1.30,
  bio: 1.32
});

export function buildSubjectScoreStrategyTable({
  baselineTotalScore = 320,
  targetTotalScore = 400,
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  selectedSubjects = null,
  studyMode = 'full_time',
  effectiveStudyDays = 142,
  offlineLessonTotal = 60,
  subjectBaselines = null,
  customSubjectTargets = null,
  customLessonsBySubject = null,
  studentQuestionStarts = null,
  studentQuestionTargetOverrides = null,
  catalogTree = null,
  nodeMastery = {}
} = {}) {
  const isPart = studyMode === 'part_time';
  const comboList = Array.isArray(comboSubjects) && comboSubjects.length
    ? [...new Set(comboSubjects.filter(k => STRATEGY_SUBJECT_MAX_SCORES[k]))]
    : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const activeSubjects = isPart && Array.isArray(selectedSubjects) && selectedSubjects.length
    ? [...new Set(selectedSubjects.filter(k => STRATEGY_SUBJECT_MAX_SCORES[k]))]
    : comboList;
  const subjects = activeSubjects.length ? activeSubjects : comboList;

  // 1. 分科摸底基线归一化（六科输入框填入则直接精确求和，未填则智能估算）
  const norm = normalizeSubjectBaselines(subjectBaselines, baselineTotalScore, subjects);
  let baseMap = { ...norm.subjectBaselines };
  let actualBaselineTotal = norm.totalBaselineScore;

  const maxTotalPossible = subjects.reduce((s, k) => s + (STRATEGY_SUBJECT_MAX_SCORES[k] || 100), 0);
  const desiredTotalTarget = Math.max(
    actualBaselineTotal,
    Math.min(maxTotalPossible, Math.round(Number(targetTotalScore || actualBaselineTotal)))
  );

  // 2. 第一层：分科目标分拆解（支持六科直接录入/总分快捷反推/按题号微调）
  const targetMap = {};
  const hasCustomTargets = Boolean(
    customSubjectTargets && typeof customSubjectTargets === 'object'
    && subjects.some(k => Number.isFinite(Number(customSubjectTargets[k])))
  );

  if (hasCustomTargets) {
    for (const k of subjects) {
      const maxS = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
      const baseS = baseMap[k] || 0;
      const rawT = Number(customSubjectTargets[k]);
      targetMap[k] = Number.isFinite(rawT)
        ? Math.max(baseS, Math.min(maxS, Math.round(rawT)))
        : Math.min(maxS, baseS + 10);
    }
  } else {
    const gap = Math.max(0, desiredTotalTarget - actualBaselineTotal);
    const softCaps = {};
    const hardCaps = {};
    const rawTargets = {};
    let capSum = 0;

    for (const k of subjects) {
      const maxS = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
      const b = baseMap[k] || 0;
      const sc = Math.max(b, Math.min(maxS - 2, defaultTargetSoftCap(k, b, desiredTotalTarget)));
      softCaps[k] = sc;
      hardCaps[k] = maxS;
      capSum += Math.max(0, sc - b);
    }

    const roomWeights = {};
    let rwSum = 0;
    for (const k of subjects) {
      const b = baseMap[k] || 0;
      const headroom = Math.max(2, softCaps[k] - b);
      const roi = GAIN_ROI_WEIGHTS[k] || 1.1;
      const ratio = b / (STRATEGY_SUBJECT_MAX_SCORES[k] || 100);
      const weakBoost = ratio < 0.35 ? 1.28 : (ratio < 0.50 ? 1.12 : 1.0);
      roomWeights[k] = headroom * roi * weakBoost;
      rwSum += roomWeights[k];
    }

    const pass1Budget = Math.min(gap, capSum);
    for (const k of subjects) {
      const b = baseMap[k] || 0;
      const shareGain = rwSum > 0 ? pass1Budget * (roomWeights[k] / rwSum) : 0;
      rawTargets[k] = Math.min(softCaps[k], b + shareGain);
    }

    let remainingAfterPass1 = Math.max(0, gap - pass1Budget);
    if (remainingAfterPass1 > 0) {
      let extraRoomSum = 0;
      const extraRooms = {};
      for (const k of subjects) {
        extraRooms[k] = Math.max(0, hardCaps[k] - rawTargets[k]);
        extraRoomSum += extraRooms[k];
      }
      if (extraRoomSum > 0) {
        for (const k of subjects) {
          rawTargets[k] += remainingAfterPass1 * (extraRooms[k] / extraRoomSum);
        }
      }
    }

    Object.assign(targetMap, allocateIntegerTotal(rawTargets, baseMap, hardCaps, desiredTotalTarget));
  }

  // 2.5 运行【两层题号级目标与起步诊断引擎】
  const questionDiagnosis = computeTwoLayerDiagnosis({
    subjects,
    subjectTargets: targetMap,
    subjectBaselines: baseMap,
    studentQuestionStarts,
    studentQuestionTargetOverrides,
    catalogTree
  });

  // 若学生录入了个别题号起步分或微调了个人题号目标分，反哺回科级基线与目标以确保 100% 数学守恒
  if (questionDiagnosis.hasDetailedStart) {
    baseMap = { ...baseMap, ...questionDiagnosis.subjectBaselines };
    actualBaselineTotal = subjects.reduce((s, k) => s + Number(baseMap[k] || 0), 0);
  }
  if (questionDiagnosis.hasPersonalTargetOverrides) {
    for (const k of subjects) {
      if (Number.isFinite(Number(questionDiagnosis.subjectTargets?.[k]))) {
        targetMap[k] = questionDiagnosis.subjectTargets[k];
      }
    }
  }

  const effectiveMastery = (questionDiagnosis.hasDetailedStart || questionDiagnosis.hasPersonalTargetOverrides)
    ? {
      chapters: { ...(questionDiagnosis.derivedNodeMastery?.chapters || {}), ...(nodeMastery?.chapters || {}) },
      nodes: { ...(nodeMastery?.nodes || {}) }
    }
    : (nodeMastery || {});

  const actualTargetTotal = subjects.reduce((s, k) => s + Number(targetMap[k] || 0), 0);

  // 3. 计算有效净学习总学时与线下 1 对 1 课次守恒分配
  const safeStudyDays = Math.max(1, Math.trunc(Number(effectiveStudyDays || (isPart ? 32 : 142))));
  const totalNetHours = Number((safeStudyDays * (isPart ? 2.5 : 10.5)).toFixed(1));
  const rawLessonCap = isPart ? 0 : Math.min(450, safeStudyDays * Math.min(3, subjects.length));
  const requestedLessons = isPart ? 0 : Math.max(0, Math.min(rawLessonCap, Math.trunc(Number(offlineLessonTotal || 0))));

  const rawHourScores = {};
  const rawLessonWeights = {};
  for (const k of subjects) {
    const b = baseMap[k] || 0;
    const t = targetMap[k] || 0;
    const gain = Math.max(0, t - b);
    const strength = classifySubjectStrength(k, b);
    const critMult = strength.level === 'critical' ? 1.38 : (strength.level === 'weak' ? 1.20 : 1.0);
    // 数学与英语面授驱动需求更高，保证弱科/主科拿到有效学时与面授倾斜
    const needTeacherFactor = (k === 'math' || k === 'phys') ? 1.45 : (k === 'en' ? 1.28 : 1.0);
    rawHourScores[k] = Math.max(6, (gain * 1.5 + 8) * critMult * (k === 'math' || k === 'en' ? 1.15 : 1.0));
    rawLessonWeights[k] = Math.max(2, (gain * 1.6 + 6) * critMult * needTeacherFactor);
  }

  const hourSum = Object.values(rawHourScores).reduce((s, v) => s + v, 0) || 1;
  const hoursBySubject = {};
  let allocatedHourRunning = 0;
  subjects.forEach((k, idx) => {
    if (idx === subjects.length - 1) {
      hoursBySubject[k] = Number(Math.max(0, totalNetHours - allocatedHourRunning).toFixed(1));
    } else {
      const h = Number((totalNetHours * (rawHourScores[k] / hourSum)).toFixed(1));
      hoursBySubject[k] = h;
      allocatedHourRunning += h;
    }
  });

  // 线下 1 对 1 课次分配（遵循 customLessonsBySubject 或按策略权重守恒分配，且单科 <= safeStudyDays）
  const lessonsBySubject = {};
  const hasCustomLessons = Boolean(
    !isPart
    && customLessonsBySubject && typeof customLessonsBySubject === 'object'
    && subjects.some(k => Number.isFinite(Number(customLessonsBySubject[k])))
  );
  if (isPart) {
    for (const k of subjects) lessonsBySubject[k] = 0;
  } else if (hasCustomLessons) {
    for (const k of subjects) {
      lessonsBySubject[k] = Math.max(0, Math.min(safeStudyDays, Math.trunc(Number(customLessonsBySubject[k] || 0))));
    }
  } else if (requestedLessons > 0) {
    const lWeightSum = Object.values(rawLessonWeights).reduce((s, v) => s + v, 0) || 1;
    const rawL = {};
    const lMin = {};
    const lMax = {};
    for (const k of subjects) {
      rawL[k] = requestedLessons * (rawLessonWeights[k] / lWeightSum);
      lMin[k] = 0;
      lMax[k] = safeStudyDays;
    }
    Object.assign(lessonsBySubject, allocateIntegerTotal(rawL, lMin, lMax, requestedLessons));
  } else {
    for (const k of subjects) lessonsBySubject[k] = 0;
  }
  const actualLessonsTotal = subjects.reduce((s, k) => s + Number(lessonsBySubject[k] || 0), 0);

  // 4. 关联 D1 2,467 考点目录结构与真实拿分明细，生成 7 列完整行数据
  const rows = subjects.map(k => {
    const maxS = STRATEGY_SUBJECT_MAX_SCORES[k] || 100;
    const baseS = baseMap[k] || 0;
    const targS = targetMap[k] || 0;
    const gainS = Math.max(0, targS - baseS);
    const strength = classifySubjectStrength(k, baseS);
    const paper = buildSubjectPaperBreakdown(k, targS, baseS);

    const subjTree = catalogTree?.[k] || null;
    const subjRatio = targS / maxS;
    let totalNodes = 0;
    let coreNodeCount = 0;
    let dropNodeCount = 0;
    const coreChapters = [];

    if (subjTree && Array.isArray(subjTree.chapters)) {
      const rawNodes = effectiveMastery?.nodes && typeof effectiveMastery.nodes === 'object' ? effectiveMastery.nodes : {};
      const rawChaps = effectiveMastery?.chapters && typeof effectiveMastery.chapters === 'object' ? effectiveMastery.chapters : {};
      for (const ch of subjTree.chapters) {
        let chCore = 0;
        const chSamples = [];
        for (const it of (ch.items || [])) {
          totalNodes += 1;
          const mGrade = rawNodes[it.nodeId] || rawChaps[ch.chapterId] || 'UNRATED';
          const diff = it.difficultyLevel || 'basic';
          let isDrop = false;
          if (mGrade === 'D') isDrop = true;
          else if (mGrade === 'C_AUTO' && diff === 'hard' && subjRatio < 0.72) isDrop = true;
          else if (mGrade === 'UNRATED' && diff === 'hard' && subjRatio < 0.68) isDrop = true;

          if (isDrop) {
            dropNodeCount += 1;
          } else {
            coreNodeCount += 1;
            chCore += 1;
            if (chSamples.length < 2) chSamples.push(it.title);
          }
        }
        if (chCore > 0) {
          coreChapters.push({ chapterId: ch.chapterId, chapterTitle: ch.title, count: chCore, sampleTitles: chSamples });
        }
      }
      coreChapters.sort((a, b) => b.count - a.count);
    }

    const topChapNames = coreChapters.slice(0, 3).map(c => c.chapterTitle).join('、');
    const coreModulesSummary = coreNodeCount > 0
      ? `共锁定 ${coreNodeCount} 个必过关考点${topChapNames ? `：${topChapNames}` : ''}`
      : `${paper.focusPhases[0]?.replace(/^.*?·\s*/, '') || '核心基础过关模块'}`;

    const lessons = Number(lessonsBySubject[k] || 0);
    const offlineHours = Number((lessons * 2).toFixed(1));
    const totalSubjHours = Number(hoursBySubject[k] || 0);
    const selfHours = Number(Math.max(0, totalSubjHours - offlineHours).toFixed(1));
    const qDiagRow = questionDiagnosis?.bySubject?.[k] || null;

    return {
      subjectKey: k,
      subjectLabel: STRATEGY_SUBJECT_LABELS[k] || k,
      maxScore: maxS,
      baselineScore: baseS,
      targetScore: targS,
      gainScore: gainS,
      strengthLevel: strength.level,
      strengthTag: strength.tag,
      strengthShortTag: strength.shortTag,
      strengthBadgeCls: strength.badgeCls,
      paperBreakdown: paper,
      questionPlan: qDiagRow,
      mustScoreFormulaText: qDiagRow?.mustPassFormulaText || paper.mustScoreFormulaText,
      coreNodeCount,
      dropNodeCount,
      totalNodes,
      coreChapters: coreChapters.slice(0, 6),
      coreModulesSummary,
      strategicDropText: qDiagRow?.droppedQuestionText || paper.strategicDropText,
      allocatedHours: totalSubjHours,
      selfHours,
      offlineLessons: lessons,
      offlineHours,
      passCriteria: paper.passCriteria,
      focusPhases: paper.focusPhases
    };
  });

  const hourWeights = {};
  for (const r of rows) {
    hourWeights[r.subjectKey] = Math.max(0.05, r.allocatedHours / Math.max(1, totalNetHours));
  }

  const criticalList = rows.filter(r => r.strengthLevel === 'critical' || r.strengthLevel === 'weak')
    .map(r => `${r.subjectLabel}(${r.baselineScore}分)`);
  const mainList = rows.filter(r => r.strengthLevel === 'main' || r.strengthLevel === 'strong')
    .map(r => `${r.subjectLabel}(${r.baselineScore}分)`);
  const gradientParts = [];
  if (criticalList.length) gradientParts.push(`待救火/追分弱科：${criticalList.join('、')}`);
  if (mainList.length) gradientParts.push(`主力/保分学科：${mainList.join('、')}`);

  return {
    rows,
    totals: {
      maxScoreTotal: maxTotalPossible,
      baselineTotal: actualBaselineTotal,
      targetTotal: actualTargetTotal,
      gainTotal: Math.max(0, actualTargetTotal - actualBaselineTotal),
      allocatedHoursTotal: Number(rows.reduce((s, r) => s + r.allocatedHours, 0).toFixed(1)),
      offlineLessons: actualLessonsTotal,
      offlineHours: Number((actualLessonsTotal * 2).toFixed(1)),
      coreNodeTotal: rows.reduce((s, r) => s + r.coreNodeCount, 0)
    },
    subjectBaselines: baseMap,
    targetMap,
    lessonsBySubject,
    hourWeights,
    questionDiagnosis,
    gradientSummary: gradientParts.join(' ｜ ') || '六科均衡推进冲刺'
  };
}

/**
 * 根据战略汇总表的学科权重动态生成日历主攻科组合（杜绝机械均摊）
 */
export function applyStrategyWeightsToCalendar(calendarDays = [], strategyTable = null, studyMode = 'full_time') {
  if (!Array.isArray(calendarDays) || !strategyTable?.rows?.length) return calendarDays;
  const rows = strategyTable.rows;
  const subjects = rows.map(r => r.subjectKey);
  if (!subjects.length) return calendarDays;

  const weightMap = {};
  let totalW = 0;
  for (const r of rows) {
    const w = Math.max(0.5, Number(r.gainScore || 0) * 1.4 + Number(r.allocatedHours || 10) * 0.15 + (r.offlineLessons || 0) * 0.6);
    weightMap[r.subjectKey] = w;
    totalW += w;
  }
  for (const sk of subjects) weightMap[sk] /= (totalW || 1);

  const studyDays = calendarDays.filter(d => d.taskKind === 'study');
  const slotsPerDay = studyMode === 'part_time' ? 1 : Math.min(3, subjects.length);
  const credits = {};
  for (const sk of subjects) credits[sk] = 0;

  for (const day of studyDays) {
    for (const sk of subjects) credits[sk] += weightMap[sk] * slotsPerDay;
    const picked = [...subjects]
      .sort((a, b) => credits[b] - credits[a])
      .slice(0, slotsPerDay);
    for (const sk of picked) credits[sk] -= 1;
    day.subjectKeys = picked;
  }
  return calendarDays;
}

/**
 * 根据战略汇总表为单个学习日生成具体的【主攻学科 · 高考题型与知识模块聚焦】标签
 */
export function buildDayFocusFromStrategy(day, strategyTable, studyOrdinal = 0, plannedNodeTitles = []) {
  const rows = Array.isArray(strategyTable?.rows) ? strategyTable.rows : [];
  const rowMap = new Map(rows.map(r => [r.subjectKey, r]));
  const lessons = Array.isArray(day?.offlineLessons) ? day.offlineLessons : [];
  const subjs = Array.isArray(day?.subjectKeys) && day.subjectKeys.length
    ? day.subjectKeys
    : (lessons.length ? lessons.map(l => l.subjectKey) : rows.map(r => r.subjectKey));

  // 主聚焦科：若当天有 1 对 1 面授课则优先取第一节面授科，否则取汇总表中提分/学时权重最高的那一科
  let primaryKey = lessons[0]?.subjectKey || '';
  if (!primaryKey || !STRATEGY_SUBJECT_LABELS[primaryKey]) {
    primaryKey = [...subjs].sort((a, b) => {
      const ra = rowMap.get(a);
      const rb = rowMap.get(b);
      return ((rb?.gainScore || 0) * 2 + (rb?.allocatedHours || 0)) - ((ra?.gainScore || 0) * 2 + (ra?.allocatedHours || 0));
    })[0] || 'math';
  }

  const row = rowMap.get(primaryKey);
  const bp = GAOKAO_PAPER_BLUEPRINTS[primaryKey] || GAOKAO_PAPER_BLUEPRINTS.math;
  const phases = row?.focusPhases?.length ? row.focusPhases : bp.dailyFocusTemplates;
  const focusTitle = phases[Math.abs(Number(studyOrdinal || 0)) % phases.length]
    || `${STRATEGY_SUBJECT_LABELS[primaryKey] || primaryKey} · 核心高频题型过关`;

  const secondaryKeys = subjs.filter(k => k !== primaryKey).slice(0, 2);
  const secLabels = secondaryKeys.map(k => STRATEGY_SUBJECT_LABELS[k] || k).join('/');
  const modList = Array.isArray(plannedNodeTitles) && plannedNodeTitles.length
    ? plannedNodeTitles.slice(0, 3)
    : (row?.coreChapters?.slice(0, 2).map(c => c.chapterTitle) || []);

  const targetQTypes = row?.paperBreakdown?.items
    ?.filter(it => it.targetFloor > 0)
    .slice(0, 2)
    .map(it => it.name) || [];

  return {
    primarySubjectKey: primaryKey,
    primarySubjectLabel: STRATEGY_SUBJECT_LABELS[primaryKey] || primaryKey,
    focusTitle,
    secondarySubjectsText: secLabels,
    targetQuestionTypes: targetQTypes,
    moduleTitles: modList
  };
}
