// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 艺考生文化课百日冲刺智能闭环系统 · 全脱产封闭集训排课、逆向高饱和填满、红灯双选与计划书测算引擎

import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import { accuracyLight } from './src/accuracy-light.mjs';
import { findManualNodeById, getPublicCatalogPayload } from './manual-catalog.mjs';
import { normalizeJuniorRelatedKnowledge } from './junior-math-catalog.mjs';
import { buildJuniorMathPractical, isJuniorMathQuestion } from './junior-math-practical.mjs';
import { buildEnglishPracticalDigest } from './gaokao-english-engine.mjs';
import { buildChineseStudyDigest } from './chinese-study.mjs';
import { buildJuniorStudyDigest, buildSeniorPhysicsStudyDigest } from './junior-study.mjs';
import { isArtSprintQuestionUsable } from './question-quality-gate.mjs';
import {
  estimateDefaultSubjectBaselines,
  normalizeSubjectBaselines,
  classifySubjectStrength,
  buildSubjectPaperBreakdown,
  buildSubjectScoreStrategyTable,
  applyStrategyWeightsToCalendar,
  buildDayFocusFromStrategy
} from './art-strategy-engine.mjs';

import {
  GAOKAO_QUESTION_GRAPH,
  getEnrichedQuestionGraph,
  getQuickTargetPresetByTotal,
  computeLayer1QuestionTargets,
  classifyQuestionSlotLamp,
  computeTwoLayerDiagnosis
} from './gaokao-question-graph.mjs';

export {
  GAOKAO_QUESTION_GRAPH,
  getEnrichedQuestionGraph,
  getQuickTargetPresetByTotal,
  computeLayer1QuestionTargets,
  classifyQuestionSlotLamp,
  computeTwoLayerDiagnosis,
  estimateDefaultSubjectBaselines,
  normalizeSubjectBaselines,
  classifySubjectStrength,
  buildSubjectPaperBreakdown,
  buildSubjectScoreStrategyTable,
  applyStrategyWeightsToCalendar,
  buildDayFocusFromStrategy
};

export const PARENT_PROMO_COPY = Object.freeze({
  headline: '拒绝“大锅饭”低效陪跑！考点消灯「三步双清 · 靶向过关」艺考文化课冲刺体系',
  lead: '艺考生文化课冲刺，怕的不是基础薄，而是“盲目刷题没重点、听懂就忘不落地、问题越积越多”。本系统将名师 1 对 1 精准破坎与每日高饱和智能训练深度融合，打造“看得到进度、测得出分数、卡点必清零”的四维闭环管理：',
  points: Object.freeze([
    {
      num: '1',
      badge: '10.5小时精算填满',
      title: '精算学时，全天候高饱和“填满式”规划',
      body: '严格执行 08:30 – 21:30 全脱产坐班制（科学预留午休 1.5 小时、晚休 1 小时，每周一固定休整调频）。系统根据学员摸底分数与目标总分，精准测算达标所需的硬性题量与必背总量，并结合预设的 1 对 1 面授总课次（灵活定制，单日≤3 节且绝不排同科防疲劳），自动将剩余全部自习时段精准填满——面授课少则自主攻关任务加密，面授课多则讲练深度结合，确保每天 10.5 小时净学习时间零浪费。'
    },
    {
      num: '2',
      badge: '每日 A4 双清落地',
      title: '每日“双清任务单”，线下手写 + 线上秒级诊断',
      body: '每日生成专属 A4 纸质《双清过关任务单》（清刷题卡点 + 清逐项背诵），杜绝纯看屏幕走神。线下批改后一键录入结果，系统实时生成《每日过关报表》，真正做到“今日事今日毕，不留知识盲区过夜”。'
    },
    {
      num: '3',
      badge: '三步闭环 · 二次消灯',
      title: '独创“三步闭环 · 红灯二次靶向消灯”机制',
      body: '① 第一步（按网推进）：学生按系统精准配比的任务自主推进，自动暴露真实知识卡点；② 第二步（面授破坎）：老师在面授前直接调取系统抓取的昨日卡壳记录，只讲不会的，一针见血破除瓶颈；③ 第三步（二次靶向消灯）：凡是触发“红灯预警”的薄弱项，经老师面授讲解后，系统自动派发同考点变式巩固题与必背条目进行二次靶向强化，唯有再次过关方可“消灯”，确保每一个知识点学扎实、真掌握。'
    },
    {
      num: '4',
      badge: '阶段模考 · 分数预测',
      title: '阶段全真模考，动态追踪高考预期分数',
      body: '每 10 个有效学习日留白 1 天进行“进度匹配全真模考”（只考已学考点），考后自动出具《阶段诊断与高考分数预测报告》，让家长每两周就能清晰看到孩子完成了多少、还剩多少、按当前节奏高考能考多少分。'
    }
  ])
});

export const SUBJECT_LABELS = Object.freeze({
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

export const SUBJECT_MAX_SCORES = Object.freeze({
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

export const SUBJECT_COMBOS = Object.freeze({
  '政史地': Object.freeze(['cn', 'math', 'en', 'politics', 'hist', 'geo']),
  '物化生': Object.freeze(['cn', 'math', 'en', 'phys', 'chem', 'bio']),
  '史地生': Object.freeze(['cn', 'math', 'en', 'hist', 'geo', 'bio']),
  '史政生': Object.freeze(['cn', 'math', 'en', 'hist', 'politics', 'bio']),
  '物化地': Object.freeze(['cn', 'math', 'en', 'phys', 'chem', 'geo']),
  '物化政': Object.freeze(['cn', 'math', 'en', 'phys', 'chem', 'politics'])
});

export const STANDARD_TIME_MINUTES = Object.freeze({
  math_subjective: 12,
  math_objective: 4,
  en_passage: 8,
  humanities_subjective: 10,
  humanities_objective: 4,
  cn_question: 6,
  recitation_card: 1
});

export const FULL_TIME_SLOTS = Object.freeze([
  { id: 'morning', time: '08:30 - 12:00', netMinutes: 210, lessonWindow: '08:30 - 10:30' },
  { id: 'lunch', time: '12:00 - 13:30', netMinutes: 0, breakMinutes: 90, label: '午餐与午休（系统留白 1.5 小时）' },
  { id: 'afternoon', time: '13:30 - 17:30', netMinutes: 240, lessonWindow: '13:30 - 15:30' },
  { id: 'dinner', time: '17:30 - 18:30', netMinutes: 0, breakMinutes: 60, label: '晚餐与身心调整（系统留白 1.0 小时）' },
  { id: 'evening', time: '18:30 - 21:30', netMinutes: 180, lessonWindow: '18:30 - 20:30' }
]);

export const ART_TIER_CONFIG = Object.freeze({
  '300': Object.freeze({
    tier: '300',
    minScore: 0,
    maxScore: 324.99,
    label: '300分档 · 基础送分筑基',
    badgeColor: 'gold',
    suggestedLessons: 80,
    mix: Object.freeze({ '基础': 0.85, '中等': 0.15, '压轴': 0 }),
    dailyCountFullTime: 16,
    dailyCountPartTime: 6,
    strategyTip: '主攻 85% 基础送分题与核心记忆卡，先确保基础盘零失误（建议参考 60~100 节 1 对 1 破坎）。'
  }),
  '350': Object.freeze({
    tier: '350',
    minScore: 325,
    maxScore: 374.99,
    label: '350分档 · 基础稳固+中档突破',
    badgeColor: 'teal',
    suggestedLessons: 60,
    mix: Object.freeze({ '基础': 0.65, '中等': 0.35, '压轴': 0 }),
    dailyCountFullTime: 16,
    dailyCountPartTime: 6,
    strategyTip: '65% 基础题保底 + 35% 中档规范解题，夯实大题前两问得分（建议参考 48~72 节 1 对 1）。'
  }),
  '400': Object.freeze({
    tier: '400',
    minScore: 375,
    maxScore: 424.99,
    label: '400分档 · 中档提速+专题攻坚',
    badgeColor: 'navy',
    suggestedLessons: 48,
    mix: Object.freeze({ '基础': 0.45, '中等': 0.50, '压轴': 0.05 }),
    dailyCountFullTime: 18,
    dailyCountPartTime: 7,
    strategyTip: '半数中档专题强化提速，辅以 45% 基础保温与少量压轴选填（建议参考 36~60 节 1 对 1）。'
  }),
  '450': Object.freeze({
    tier: '450',
    minScore: 425,
    maxScore: 750,
    label: '450分档 · 高频中档+压轴拉分',
    badgeColor: 'green',
    suggestedLessons: 36,
    mix: Object.freeze({ '基础': 0.30, '中等': 0.55, '压轴': 0.15 }),
    dailyCountFullTime: 18,
    dailyCountPartTime: 7,
    strategyTip: '以中档综合题与 15% 压轴突破为主力，冲刺重点一本线（建议参考 24~48 节 1 对 1）。'
  })
});

export const ART_DEMO_PRESETS = Object.freeze({
  demo_320_full: Object.freeze({
    presetKey: 'demo_320_full',
    displayName: '演示样例A · 320分全脱产冲400分（含60节1对1）',
    baselineTotalScore: 320,
    targetTotalScore: 400,
    studyMode: 'full_time',
    subjectCombo: '政史地',
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    offlineLessonTotal: 60,
    mondayRestEnabled: true,
    description: '12月1日至次年5月31日封闭全脱产：周一固定休整、每10学习日留白1天阶段模考、60节2h名师1对1精准嵌入 08:30–21:30（日净学10.5h，自习饱和度90%~95%）。'
  }),
  demo_380_part: Object.freeze({
    presetKey: 'demo_380_part',
    displayName: '演示样例B · 380分走读冲430分',
    baselineTotalScore: 380,
    targetTotalScore: 430,
    studyMode: 'part_time',
    subjectCombo: '政史地',
    selectedSubjects: Object.freeze(['math', 'en', 'hist', 'politics']),
    daysPerWeek: 4,
    totalPlannedDays: 60,
    offlineLessonTotal: 0,
    mondayRestEnabled: false,
    description: '适合兼顾校考集训与校内网课、每周抽 4 天主攻薄弱四科的走读艺考生（每 12 次单科任务插入阶段测）。'
  })
});

export function defaultTodayShanghaiIso() {
  return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
}

export function parseIsoDateUtc(isoStr) {
  const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const ts = Date.UTC(y, mo - 1, d);
  const dt = new Date(ts);
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return null;
  return ts;
}

export function addDaysIso(isoStr, deltaDays) {
  const baseTs = parseIsoDateUtc(isoStr) ?? parseIsoDateUtc(defaultTodayShanghaiIso());
  const next = new Date(baseTs + Math.trunc(Number(deltaDays || 0)) * 86400000);
  return next.toISOString().slice(0, 10);
}

export function diffDaysIso(startIso, endIso) {
  const sTs = parseIsoDateUtc(startIso);
  const eTs = parseIsoDateUtc(endIso);
  if (sTs === null || eTs === null) return 0;
  return Math.round((eTs - sTs) / 86400000);
}

export function getIsoWeekday(isoStr) {
  const ts = parseIsoDateUtc(isoStr);
  if (ts === null) return 1;
  const day = new Date(ts).getUTCDay();
  return day === 0 ? 7 : day; // 1=Mon .. 7=Sun
}

export function classifyArtBaselineTier(baselineScore) {
  const score = Number(baselineScore);
  const safeScore = Number.isFinite(score) ? Math.max(0, Math.min(750, score)) : 320;
  let tier = '300';
  if (safeScore >= 425) tier = '450';
  else if (safeScore >= 375) tier = '400';
  else if (safeScore >= 325) tier = '350';
  return {
    ...ART_TIER_CONFIG[tier],
    baselineTotalScore: safeScore
  };
}

export function computeDynamicDifficultyMix(baselineScore, targetScore = null) {
  const tierCfg = classifyArtBaselineTier(baselineScore);
  const baseMix = tierCfg.mix || { '基础': 0.85, '中等': 0.15, '压轴': 0 };
  if (targetScore === null || targetScore === undefined || targetScore === '') {
    return { ...baseMix };
  }
  const anchors = { '300': 400, '350': 430, '400': 460, '450': 520 };
  const anchor = anchors[tierCfg.tier] || 400;
  const safeTarget = Number(targetScore);
  if (!Number.isFinite(safeTarget) || safeTarget <= anchor) {
    return { ...baseMix };
  }
  const extra = safeTarget - anchor;
  const shiftHard = safeTarget >= 460
    ? Math.min(0.15, Math.round(((safeTarget - 440) / 120) * 0.10 * 20) / 20)
    : 0;
  const shiftMid = Math.min(0.25, Math.round((extra / 100) * 0.15 * 20) / 20);
  const hard = Math.min(0.30, Number(((baseMix['压轴'] || 0) + shiftHard).toFixed(2)));
  const basic = Math.max(0.25, Number(((baseMix['基础'] || 0) - shiftMid - shiftHard).toFixed(2)));
  const mid = Number(Math.max(0, 1 - basic - hard).toFixed(2));
  return { '基础': basic, '中等': mid, '压轴': hard };
}

export function resolveComboSubjects(subjectCombo, selectedSubjects = null) {
  const explicit = Array.isArray(selectedSubjects) ? [...new Set(selectedSubjects.filter(key => SUBJECT_LABELS[key]))] : [];
  const combo = SUBJECT_COMBOS[subjectCombo] || explicit.length === 6 ? subjectCombo : '政史地';
  const comboList = [...(SUBJECT_COMBOS[combo] || explicit)];
  if (!Array.isArray(selectedSubjects) || !selectedSubjects.length) {
    return { subjectCombo: combo, comboSubjects: comboList, activeSubjects: comboList };
  }
  const filtered = selectedSubjects.filter(k => SUBJECT_LABELS[k]);
  const active = filtered.length ? [...new Set(filtered)] : comboList;
  return { subjectCombo: combo, comboSubjects: comboList, activeSubjects: active };
}

const WEEKDAY_PRESETS = Object.freeze({
  1: [6],
  2: [3, 6],
  3: [1, 3, 6],
  4: [1, 3, 5, 6],
  5: [1, 2, 4, 5, 6],
  6: [1, 2, 3, 4, 5, 6],
  7: [1, 2, 3, 4, 5, 6, 7]
});

export function buildArtSprintCalendar({
  studyMode = 'full_time',
  startDate = '',
  endDate = '',
  totalPlannedDays = 0,
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  selectedSubjects = null,
  daysPerWeek = 4,
  weekdays = null,
  mondayRestEnabled = true
} = {}) {
  const safeMode = studyMode === 'part_time' ? 'part_time' : 'full_time';
  const baseSubjects = Array.isArray(comboSubjects) && comboSubjects.length
    ? comboSubjects.filter(k => SUBJECT_LABELS[k])
    : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];

  if (safeMode === 'full_time') {
    const cleanStart = parseIsoDateUtc(startDate) !== null ? startDate : '2026-12-01';
    let spanDays = Number(totalPlannedDays || 0);
    if ((!spanDays || spanDays <= 0) && parseIsoDateUtc(endDate) !== null) {
      spanDays = diffDaysIso(cleanStart, endDate) + 1;
    } else if ((!spanDays || spanDays <= 0) && !startDate && !endDate) {
      spanDays = diffDaysIso('2026-12-01', '2027-05-31') + 1; // 默认12月1日至次年5月31日（182天）
    }
    spanDays = Math.max(11, Math.min(220, Math.trunc(spanDays || 182)));
    const computedEnd = addDaysIso(cleanStart, spanDays - 1);
    const restMondays = mondayRestEnabled !== false;

    const coreMath = baseSubjects.includes('math') ? 'math' : baseSubjects[0];
    const coreEn = baseSubjects.includes('en') ? 'en' : (baseSubjects[1] || baseSubjects[0]);
    const coreCn = baseSubjects.includes('cn') ? 'cn' : (baseSubjects[2] || baseSubjects[0]);
    const electives = baseSubjects.filter(s => !['math', 'en', 'cn'].includes(s));
    const e0 = electives[0] || coreCn;
    const e1 = electives[1] || coreEn;
    const e2 = electives[2] || coreMath;
    const dailyRotations = [
      [coreMath, coreEn, e0],
      [coreMath, coreCn, e1],
      [coreEn, coreCn, e2],
      [coreMath, e0, e1],
      [coreMath, coreEn, e2],
      [coreCn, e0, e1]
    ].map(triplet => [...new Set(triplet)]);

    const days = [];
    let effectiveStudyCounter = 0;
    let totalRotationIdx = 0;
    let mockStageNumber = 0;

    for (let dayIndex = 1; dayIndex <= spanDays; dayIndex++) {
      const taskDate = addDaysIso(cleanStart, dayIndex - 1);
      const isMonday = getIsoWeekday(taskDate) === 1;

      if (restMondays && isMonday) {
        days.push({
          dayIndex,
          taskDate,
          taskKind: 'rest_day',
          subjectKeys: [],
          offlineLessons: [],
          dailySchedule: [
            { slotId: 'rest', time: '08:30 - 21:30', type: 'rest', title: '周一固定休整调频日', detail: '本周复盘整理与体能休息，不排新课与刷题。', minutes: 0 }
          ],
          saturationPct: 0
        });
        continue;
      }

      if (effectiveStudyCounter > 0 && effectiveStudyCounter % 10 === 0) {
        mockStageNumber += 1;
        days.push({
          dayIndex,
          taskDate,
          taskKind: 'mock_day',
          subjectKeys: [...baseSubjects],
          mockStageNumber,
          offlineLessons: [],
          dailySchedule: [
            { slotId: 'morning', time: '08:30 - 12:00', type: 'mock', title: `第 ${mockStageNumber} 期阶段全真模考（上午场）`, detail: '严格匹配截至昨日已学完节点组卷，限时模拟考。', minutes: 210 },
            { slotId: 'lunch', time: '12:00 - 13:30', type: 'break', title: '午餐与午休（系统留白 1.5h）', detail: '', minutes: 90 },
            { slotId: 'afternoon', time: '13:30 - 17:30', type: 'mock', title: `第 ${mockStageNumber} 期阶段全真模考（下午场）`, detail: '文综/外语综合测试与答题卡规范演练。', minutes: 240 },
            { slotId: 'dinner', time: '17:30 - 18:30', type: 'break', title: '晚餐与休息（系统留白 1.0h）', detail: '', minutes: 60 },
            { slotId: 'evening', time: '18:30 - 21:30', type: 'mock', title: '模考录入与诊断报告复盘', detail: '录入逐题对错生成《阶段诊断与高考预期分报告》。', minutes: 180 }
          ],
          saturationPct: 100
        });
        effectiveStudyCounter = 0;
      } else {
        const subjectKeys = dailyRotations[totalRotationIdx % dailyRotations.length];
        totalRotationIdx += 1;
        effectiveStudyCounter += 1;
        days.push({
          dayIndex,
          taskDate,
          taskKind: 'study',
          subjectKeys,
          offlineLessons: [],
          dailySchedule: [],
          saturationPct: 92.5
        });
      }
    }

    return {
      studyMode: 'full_time',
      startDate: cleanStart,
      endDate: computedEnd,
      mondayRestEnabled: restMondays,
      totalPlannedDays: days.length,
      studyDayCount: days.filter(d => d.taskKind === 'study').length,
      mockDayCount: days.filter(d => d.taskKind === 'mock_day').length,
      restDayCount: days.filter(d => d.taskKind === 'rest_day').length,
      days
    };
  }

  // 非全脱产模式
  const cleanStart = parseIsoDateUtc(startDate) !== null ? startDate : defaultTodayShanghaiIso();
  const partSubjects = Array.isArray(selectedSubjects) && selectedSubjects.length
    ? [...new Set(selectedSubjects.filter(k => SUBJECT_LABELS[k]))]
    : [...baseSubjects];
  const safePartSubjects = partSubjects.length ? partSubjects : ['math', 'en'];

  const cleanDaysPerWeek = Math.max(1, Math.min(7, Math.trunc(Number(daysPerWeek || 4))));
  const cleanWeekdays = Array.isArray(weekdays) && weekdays.length
    ? [...new Set(weekdays.map(Number).filter(w => w >= 1 && w <= 7))].sort((a, b) => a - b)
    : (WEEKDAY_PRESETS[cleanDaysPerWeek] || WEEKDAY_PRESETS[4]);
  const weekdaySet = new Set(cleanWeekdays);

  let calendarSpan = Number(totalPlannedDays || 0);
  if ((!calendarSpan || calendarSpan <= 0) && parseIsoDateUtc(endDate) !== null) {
    calendarSpan = diffDaysIso(cleanStart, endDate) + 1;
  }
  calendarSpan = Math.max(14, Math.min(220, Math.trunc(calendarSpan || 60)));
  const computedEnd = addDaysIso(cleanStart, calendarSpan - 1);

  const days = [];
  let studyTaskCounter = 0;
  let totalSubjectIdx = 0;
  let mockStageNumber = 0;

  for (let offset = 0; offset < calendarSpan && days.length < 220; offset++) {
    const taskDate = addDaysIso(cleanStart, offset);
    const wd = getIsoWeekday(taskDate);
    if (!weekdaySet.has(wd)) continue;

    const dayIndex = days.length + 1;
    if (studyTaskCounter > 0 && studyTaskCounter % 12 === 0) {
      mockStageNumber += 1;
      const mockSubj = safePartSubjects[(mockStageNumber - 1) % safePartSubjects.length];
      days.push({
        dayIndex,
        taskDate,
        taskKind: 'mock_day',
        subjectKeys: [mockSubj],
        mockStageNumber,
        offlineLessons: [],
        dailySchedule: [],
        saturationPct: 100
      });
      studyTaskCounter = 0;
    } else {
      const subj = safePartSubjects[totalSubjectIdx % safePartSubjects.length];
      totalSubjectIdx += 1;
      studyTaskCounter += 1;
      days.push({
        dayIndex,
        taskDate,
        taskKind: 'study',
        subjectKeys: [subj],
        offlineLessons: [],
        dailySchedule: [],
        saturationPct: 90
      });
    }
  }

  if (!days.length) {
    days.push({
      dayIndex: 1,
      taskDate: cleanStart,
      taskKind: 'study',
      subjectKeys: [safePartSubjects[0]],
      offlineLessons: [],
      dailySchedule: [],
      saturationPct: 90
    });
  }

  return {
    studyMode: 'part_time',
    startDate: cleanStart,
    endDate: computedEnd,
    mondayRestEnabled: false,
    totalPlannedDays: days.length,
    studyDayCount: days.filter(d => d.taskKind === 'study').length,
    mockDayCount: days.filter(d => d.taskKind === 'mock_day').length,
    restDayCount: 0,
    daysPerWeek: cleanWeekdays.length,
    days
  };
}

const HARD_NODE_RE = /压轴|拓展|培优|创新|阿基米德|极值点偏移|隐零点|同构|定点|定值|最值与范围|综合应用|非对称|齐次化|新定义|难题|综合探究/;
const MEDIUM_NODE_RE = /导数|圆锥曲线|椭圆|双曲线|抛物线|立体几何|二面角|外接球|数列求和|放缩|概率|排列|组合|二项式|完形填空|读后续写|文学类|信息类|诗歌鉴赏|论证|辨析|大题|综合/;

export function classifyNodeDifficultyLevel(node) {
  if (!node) return 'basic';
  const tag = String(node.difficultyTag || '');
  const txt = `${node.chapterTitle || ''} ${node.title || ''}`;
  if (tag === '培优' || tag === '扩展' || HARD_NODE_RE.test(txt)) return 'hard';
  if (tag === '中等' || MEDIUM_NODE_RE.test(txt)) return 'medium';
  return 'basic';
}

export function getSeniorCatalogTree(subjects = []) {
  const pub = getPublicCatalogPayload()?.senior || {};
  const targetKeys = Array.isArray(subjects) && subjects.length
    ? [...new Set(subjects.filter(k => pub[k]))]
    : Object.keys(pub);

  const out = {};
  for (const sk of targetKeys) {
    const subj = pub[sk];
    if (!subj) continue;
    out[sk] = {
      subjectKey: subj.subjectKey,
      label: subj.label,
      totalNodes: subj.totalNodes,
      chapters: (subj.chapters || []).map(ch => ({
        chapterId: ch.chapterId,
        group: ch.group || '',
        title: ch.title,
        items: (ch.items || []).map(it => ({
          nodeId: it.nodeId,
          chapterId: ch.chapterId,
          title: it.title,
          difficultyTag: it.difficultyTag || '基础',
          difficultyLevel: classifyNodeDifficultyLevel(it)
        }))
      }))
    };
  }
  return out;
}

export function resolveNodeMasteryGrade(node, nodeMastery = {}, { baselineTier = '300', targetTotalScore = 400, subjectTargetScore = null } = {}) {
  const rawNodes = nodeMastery?.nodes && typeof nodeMastery.nodes === 'object' ? nodeMastery.nodes : {};
  const rawChaps = nodeMastery?.chapters && typeof nodeMastery.chapters === 'object' ? nodeMastery.chapters : {};
  const raw = rawNodes[node.nodeId] || rawChaps[node.chapterId] || 'UNRATED';
  const difficultyLevel = node.difficultyLevel || classifyNodeDifficultyLevel(node);
  const tScore = Number(targetTotalScore || 400);
  const maxS = SUBJECT_MAX_SCORES[node.subjectKey] || 100;
  const subjRatio = (subjectTargetScore !== null && subjectTargetScore !== undefined && Number.isFinite(Number(subjectTargetScore)))
    ? (Number(subjectTargetScore) / maxS)
    : null;
  const isLowOrMidTarget = subjRatio !== null
    ? subjRatio < 0.72
    : (tScore < 480 || baselineTier === '300' || baselineTier === '350');

  if (raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D') {
    return { grade: raw, difficultyLevel };
  }
  if (raw === 'C_AUTO') {
    if (difficultyLevel === 'hard' && isLowOrMidTarget) {
      return { grade: 'D', difficultyLevel };
    }
    return { grade: 'C', difficultyLevel };
  }
  // 未手工定级时的智能默认分流（受单科战略目标约束：低目标科坚决舍弃偏难压轴，高目标科保留突破）
  if (difficultyLevel === 'hard' && (subjRatio !== null ? subjRatio < 0.68 : tScore < 430)) {
    return { grade: 'D', difficultyLevel };
  }
  if (difficultyLevel === 'medium') {
    return { grade: 'C', difficultyLevel };
  }
  return { grade: 'B', difficultyLevel };
}

export function buildExamStrategyFromMastery({
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  nodeMastery = {},
  baselineTier = '300',
  targetTotalScore = 400,
  subjectTargetMap = null
} = {}) {
  const catalog = getSeniorCatalogTree(comboSubjects);
  const cleanSubjects = Object.keys(catalog);

  const masteredNodeIds = new Set();
  const focusNodeIds = new Set();
  const dropNodeIds = new Set();
  const totals = { totalNodes: 0, A: 0, B: 0, C: 0, D: 0 };
  const bySubject = [];

  for (const sk of cleanSubjects) {
    const subj = catalog[sk];
    const counts = { A: 0, B: 0, C: 0, D: 0 };
    const mustGroups = [];
    const breakGroups = [];
    const dropGroups = [];
    let subjTotal = 0;

    for (const ch of (subj.chapters || [])) {
      const mTitles = [];
      const bTitles = [];
      const dTitles = [];

      for (const it of (ch.items || [])) {
        subjTotal += 1;
        const { grade, difficultyLevel } = resolveNodeMasteryGrade(it, nodeMastery, {
          baselineTier,
          targetTotalScore,
          subjectTargetScore: subjectTargetMap?.[sk] ?? null
        });
        counts[grade] = (counts[grade] || 0) + 1;
        totals[grade] = (totals[grade] || 0) + 1;

        if (grade === 'D') {
          dropNodeIds.add(it.nodeId);
          dTitles.push(it.title);
        } else if (grade === 'A') {
          masteredNodeIds.add(it.nodeId);
          mTitles.push(it.title);
        } else {
          focusNodeIds.add(it.nodeId);
          if (difficultyLevel === 'basic') {
            mTitles.push(it.title);
          } else {
            bTitles.push(it.title);
          }
        }
      }

      if (mTitles.length) mustGroups.push({ chapterId: ch.chapterId, chapterTitle: ch.title, count: mTitles.length, sampleTitles: mTitles.slice(0, 2) });
      if (bTitles.length) breakGroups.push({ chapterId: ch.chapterId, chapterTitle: ch.title, count: bTitles.length, sampleTitles: bTitles.slice(0, 2) });
      if (dTitles.length) dropGroups.push({ chapterId: ch.chapterId, chapterTitle: ch.title, count: dTitles.length, sampleTitles: dTitles.slice(0, 2) });
    }

    totals.totalNodes += subjTotal;
    const sortDesc = (arr) => arr.sort((a, b) => b.count - a.count).slice(0, 8);
    bySubject.push({
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk] || subj.label || sk,
      totalNodes: subjTotal,
      counts,
      mustScoreCount: mustGroups.reduce((s, g) => s + g.count, 0),
      keyBreakthroughCount: breakGroups.reduce((s, g) => s + g.count, 0),
      strategicDropCount: counts.D,
      mustScoreItems: sortDesc(mustGroups),
      keyBreakthroughItems: sortDesc(breakGroups),
      strategicDropItems: sortDesc(dropGroups)
    });
  }

  return {
    bySubject,
    totals,
    generatedAt: new Date().toISOString(),
    masteredNodeIds,
    focusNodeIds,
    dropNodeIds
  };
}

export function serializeExamStrategy(strategy) {
  if (!strategy) return {};
  return {
    bySubject: Array.isArray(strategy.bySubject) ? strategy.bySubject : [],
    totals: strategy.totals || { totalNodes: 0, A: 0, B: 0, C: 0, D: 0 },
    generatedAt: strategy.generatedAt || new Date().toISOString()
  };
}

export function computeCatalogProgress({
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  nodeMastery = {},
  baselineTier = '300',
  targetTotalScore = 400,
  tasks = [],
  passedRecitationNodeIds = []
} = {}) {
  const catalog = getSeniorCatalogTree(comboSubjects);
  const completedSet = new Set((passedRecitationNodeIds || []).filter(Boolean));

  for (const t of (tasks || [])) {
    const status = t.status || '';
    const red = Boolean(t.redLightTriggered ?? t.red_light_triggered);
    const reclear = Boolean(t.reclearPassed ?? t.reclear_passed);
    if ((status === 'graded' || reclear) && !(red && !reclear)) {
      const nodes = Array.isArray(t.plannedNodes) ? t.plannedNodes : safeParseJsonArray(t.planned_nodes_json);
      for (const nid of nodes) {
        if (nid) completedSet.add(nid);
      }
    }
  }

  const subjects = [];
  let totalNodesAll = 0;
  let totalPassedAll = 0;
  let totalFocusAll = 0;
  let totalDroppedAll = 0;

  for (const [sk, subj] of Object.entries(catalog)) {
    let totalNodes = 0;
    let passedCount = 0;
    let pendingFocusCount = 0;
    let droppedCount = 0;

    for (const ch of (subj.chapters || [])) {
      for (const it of (ch.items || [])) {
        totalNodes += 1;
        const { grade } = resolveNodeMasteryGrade(it, nodeMastery, { baselineTier, targetTotalScore });
        if (grade === 'D') {
          droppedCount += 1;
        } else if (grade === 'A' || completedSet.has(it.nodeId)) {
          passedCount += 1;
        } else {
          pendingFocusCount += 1;
        }
      }
    }

    totalNodesAll += totalNodes;
    totalPassedAll += passedCount;
    totalFocusAll += pendingFocusCount;
    totalDroppedAll += droppedCount;

    const denom = Math.max(1, totalNodes);
    const passedPct = Number(((passedCount / denom) * 100).toFixed(1));
    const droppedPct = Number(((droppedCount / denom) * 100).toFixed(1));
    const pendingPct = Number(Math.max(0, 100 - passedPct - droppedPct).toFixed(1));

    subjects.push({
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk] || subj.label || sk,
      totalNodes,
      passedCount,
      pendingFocusCount,
      droppedCount,
      passedPct,
      pendingPct,
      droppedPct
    });
  }

  return {
    totals: {
      totalNodes: totalNodesAll,
      passedCount: totalPassedAll,
      pendingFocusCount: totalFocusAll,
      droppedCount: totalDroppedAll
    },
    subjects
  };
}

function evenlySpacedIndices(totalSlots, pickCount) {
  if (totalSlots <= 0 || pickCount <= 0) return [];
  if (pickCount >= totalSlots) return Array.from({ length: totalSlots }, (_, i) => i);
  const chosen = new Set();
  for (let k = 0; k < pickCount; k++) {
    let idx = Math.floor((k * totalSlots) / pickCount);
    while (chosen.has(idx) && idx + 1 < totalSlots) idx += 1;
    chosen.add(idx);
  }
  return [...chosen].sort((a, b) => a - b);
}

/**
 * 线下 1 对 1 面授课智能排课器：
 *  - 支持自定义 0 ~ 450 节总课次，每节固定 2 小时
 *  - 硬约束 1：优先按【每天 4 小时线下课（2 节 × 2h，绝不同科）】基准排程，单日最多 3 节（6h）
 *  - 硬约束 2：同一天内严禁安排两节同一科目
 */
export function scheduleOfflineLessons(calendarDays, {
  offlineLessonTotal = 0,
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  baselineTier = '300',
  customLessonsBySubject = null
} = {}) {
  const studyDays = calendarDays.filter(d => d.taskKind === 'study');
  const cleanSubjects = [...new Set((comboSubjects || []).filter(k => SUBJECT_LABELS[k]))];
  const subjects = cleanSubjects.length ? cleanSubjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const maxPerDay = Math.min(3, subjects.length);
  const N = studyDays.length;
  const maxSlots = N * maxPerDay;

  const lessonsBySubject = {};
  for (const s of subjects) lessonsBySubject[s] = 0;

  let actualTotal = 0;
  let requestedTotal = 0;

  if (customLessonsBySubject && typeof customLessonsBySubject === 'object') {
    for (const s of subjects) {
      const v = Math.max(0, Math.min(N, Math.trunc(Number(customLessonsBySubject[s] || 0))));
      lessonsBySubject[s] = v;
      actualTotal += v;
    }
    requestedTotal = actualTotal;
    // 若自定义各科之和超过总容量（极罕见），按比例压回 maxSlots
    while (actualTotal > maxSlots) {
      const topSubj = subjects.slice().sort((a, b) => lessonsBySubject[b] - lessonsBySubject[a])[0];
      if (!topSubj || lessonsBySubject[topSubj] <= 0) break;
      lessonsBySubject[topSubj] -= 1;
      actualTotal -= 1;
    }
  } else {
    requestedTotal = Math.max(0, Math.min(450, Math.trunc(Number(offlineLessonTotal || 0))));
    actualTotal = Math.min(requestedTotal, maxSlots);
    if (actualTotal > 0 && N > 0) {
      const weightLookup = baselineTier === '300' || baselineTier === '350'
        ? { math: 26, en: 22, cn: 12, politics: 14, hist: 13, geo: 13, phys: 16, chem: 12, bio: 12 }
        : { math: 24, en: 20, cn: 14, politics: 14, hist: 14, geo: 14, phys: 15, chem: 14, bio: 13 };
      const totalWeight = subjects.reduce((s, k) => s + (weightLookup[k] || 14), 0);

      let assignedSum = 0;
      for (const s of subjects) {
        const q = Math.min(N, Math.floor(actualTotal * ((weightLookup[s] || 14) / totalWeight)));
        lessonsBySubject[s] = q;
        assignedSum += q;
      }
      let rem = actualTotal - assignedSum;
      let wi = 0;
      while (rem > 0) {
        const s = subjects[wi % subjects.length];
        if (lessonsBySubject[s] < N) {
          lessonsBySubject[s] += 1;
          rem -= 1;
        }
        wi += 1;
        if (wi > actualTotal * 4 + 20) break;
      }
    }
  }

  if (actualTotal <= 0 || !N) {
    for (const d of calendarDays) d.offlineLessons = [];
    return { requestedTotal, scheduledTotal: 0, lessonsBySubject };
  }

  // 构建每日排课节数数组：优先按照每日 2 节（4h）配对排满不同科，严禁单日超过 3 节且保留 Gale-Ryser 可行性
  const perDayCounts = Array(N).fill(0);
  const maxSubjCount = Math.max(0, ...Object.values(lessonsBySubject));

  if (maxPerDay >= 2 && actualTotal >= N * 2) {
    for (let i = 0; i < N; i++) perDayCounts[i] = 2;
    let extra = Math.min(N * (maxPerDay - 2), actualTotal - N * 2);
    for (const idx of evenlySpacedIndices(N, extra)) {
      perDayCounts[idx] = Math.min(maxPerDay, perDayCounts[idx] + 1);
    }
  } else {
    const pairDays = maxPerDay >= 2 ? Math.floor(actualTotal / 2) : 0;
    const oddOne = actualTotal - pairDays * 2;
    if (maxPerDay >= 2 && maxSubjCount <= pairDays + oddOne) {
      for (const idx of evenlySpacedIndices(N, pairDays)) {
        perDayCounts[idx] = 2;
      }
      if (oddOne === 1) {
        let singleIdx = perDayCounts.findIndex(v => v === 0);
        if (singleIdx === -1) singleIdx = perDayCounts.findIndex(v => v < maxPerDay);
        if (singleIdx !== -1) perDayCounts[singleIdx] += 1;
      }
    } else {
      const activeCount = Math.min(N, Math.max(maxSubjCount, Math.ceil(actualTotal / maxPerDay)));
      const activeIdxs = evenlySpacedIndices(N, activeCount);
      for (const idx of activeIdxs) perDayCounts[idx] = 1;
      let surplus = actualTotal - activeCount;
      for (let pass = 0; pass < 2 && surplus > 0; pass++) {
        for (const idx of activeIdxs) {
          if (surplus <= 0) break;
          if (perDayCounts[idx] < maxPerDay) {
            perDayCounts[idx] += 1;
            surplus -= 1;
          }
        }
      }
    }
  }

  const remaining = { ...lessonsBySubject };
  const LESSON_SLOTS = [
    { slotId: 'morning', time: '08:30 - 10:30' },
    { slotId: 'afternoon', time: '13:30 - 15:30' },
    { slotId: 'evening', time: '18:30 - 20:30' }
  ];

  // 按每日需求节数从多到少依次分配余量最多的不同科目，数学上严格保证每日无重复科目且总节数精确吻合
  const dayIndicesByNeed = Array.from({ length: N }, (_, i) => i)
    .sort((a, b) => (perDayCounts[b] - perDayCounts[a]) || (a - b));

  for (const i of dayIndicesByNeed) {
    const day = studyDays[i];
    const k = perDayCounts[i];
    if (k <= 0) {
      day.offlineLessons = [];
      continue;
    }
    const candidates = [...subjects]
      .filter(s => remaining[s] > 0)
      .sort((a, b) => remaining[b] - remaining[a]);
    const picked = candidates.slice(0, k);
    for (const s of picked) remaining[s] -= 1;

    const priorityOrder = ['math', 'en', 'cn'];
    picked.sort((a, b) => {
      const ia = priorityOrder.indexOf(a);
      const ib = priorityOrder.indexOf(b);
      if (ia !== -1 && ib !== -1) return ia - ib;
      if (ia !== -1) return -1;
      if (ib !== -1) return 1;
      return 0;
    });

    day.offlineLessons = picked.map((s, idx) => ({
      subjectKey: s,
      subjectLabel: SUBJECT_LABELS[s] || s,
      slotId: LESSON_SLOTS[idx].slotId,
      time: LESSON_SLOTS[idx].time,
      hours: 2,
      minutes: 120
    }));

    const mergedSubj = [...new Set([...picked, ...(day.subjectKeys || [])])];
    day.subjectKeys = mergedSubj.slice(0, Math.max(3, picked.length));
  }

  return { requestedTotal, scheduledTotal: actualTotal, lessonsBySubject };
}

/**
 * 计算全周期硬性工作盘预算与分科提分拆解表（用于看板与招生计划书）
 */
export function computeHardWorkloadBudget({
  baselineTotalScore = 320,
  targetTotalScore = 400,
  tierConfig,
  comboSubjects = ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
  calendarDays = [],
  offlineLessonTotal = 0,
  lessonsBySubject = {},
  strategyTable = null,
  subjectBaselines = null
} = {}) {
  const base = Number(strategyTable?.totals?.baselineTotal ?? baselineTotalScore ?? 320);
  const target = Math.max(base, Number(strategyTable?.totals?.targetTotal ?? targetTotalScore ?? 400));
  const gap = Math.max(0, Math.round(target - base));
  const studyDays = calendarDays.filter(d => d.taskKind === 'study');
  const mockDays = calendarDays.filter(d => d.taskKind === 'mock_day');
  const restDays = calendarDays.filter(d => d.taskKind === 'rest_day');

  const totalNetHours = Number((studyDays.length * 10.5).toFixed(1));
  const offlineHours = Number((offlineLessonTotal * 2).toFixed(1));
  const selfStudyHours = Number(Math.max(0, totalNetHours - offlineHours).toFixed(1));

  let subjectBreakdown;
  if (strategyTable && Array.isArray(strategyTable.rows) && strategyTable.rows.length) {
    subjectBreakdown = strategyTable.rows.map(r => ({
      subjectKey: r.subjectKey,
      subjectLabel: r.subjectLabel,
      maxScore: r.maxScore,
      baselineScore: r.baselineScore,
      targetScore: r.targetScore,
      gainScore: r.gainScore,
      offlineLessons: Number(lessonsBySubject?.[r.subjectKey] ?? r.offlineLessons ?? 0),
      offlineHours: Number((Number(lessonsBySubject?.[r.subjectKey] ?? r.offlineLessons ?? 0) * 2).toFixed(1)),
      allocatedHours: r.allocatedHours,
      strengthLevel: r.strengthLevel,
      strengthTag: r.strengthTag,
      mustScoreFormulaText: r.mustScoreFormulaText,
      coreModulesSummary: r.coreModulesSummary,
      coreNodeCount: r.coreNodeCount,
      strategicDropText: r.strategicDropText,
      passCriteria: r.passCriteria
    }));
  } else {
    const autoTable = buildSubjectScoreStrategyTable({
      baselineTotalScore: base,
      targetTotalScore: target,
      comboSubjects,
      studyMode: studyDays.length < 40 && Number(offlineLessonTotal || 0) === 0 ? 'part_time' : 'full_time',
      effectiveStudyDays: Math.max(1, studyDays.length),
      offlineLessonTotal,
      subjectBaselines,
      customLessonsBySubject: lessonsBySubject
    });
    subjectBreakdown = autoTable.rows.map(r => ({
      subjectKey: r.subjectKey,
      subjectLabel: r.subjectLabel,
      maxScore: r.maxScore,
      baselineScore: r.baselineScore,
      targetScore: r.targetScore,
      gainScore: r.gainScore,
      offlineLessons: Number(lessonsBySubject?.[r.subjectKey] ?? r.offlineLessons ?? 0),
      offlineHours: Number((Number(lessonsBySubject?.[r.subjectKey] ?? r.offlineLessons ?? 0) * 2).toFixed(1)),
      allocatedHours: r.allocatedHours,
      mustScoreFormulaText: r.mustScoreFormulaText,
      strategicDropText: r.strategicDropText,
      passCriteria: r.passCriteria
    }));
  }

  // 按月归档分阶段攻坚目标与预计提分路径
  const monthBuckets = new Map();
  for (const d of calendarDays) {
    const ym = String(d.taskDate || '').slice(0, 7);
    if (!ym) continue;
    if (!monthBuckets.has(ym)) {
      monthBuckets.set(ym, { month: ym, totalDays: 0, studyDays: 0, mockDays: 0, restDays: 0, lessons: 0, questions: 0 });
    }
    const mb = monthBuckets.get(ym);
    mb.totalDays += 1;
    if (d.taskKind === 'study') mb.studyDays += 1;
    else if (d.taskKind === 'mock_day') mb.mockDays += 1;
    else if (d.taskKind === 'rest_day') mb.restDays += 1;
    mb.lessons += (d.offlineLessons || []).length;
    mb.questions += Number(d.totalQuestions || 0);
  }
  const months = [...monthBuckets.values()];
  const monthlyRoadmap = months.map((m, idx) => {
    const ratio = (idx + 1) / Math.max(1, months.length);
    const milestoneScore = Math.round(base + gap * (0.25 + 0.75 * ratio));
    const focusLabel = idx === 0
      ? '夯实 300/350 基础送分题与核心记忆网'
      : (idx < months.length - 1 ? '中档规范题提速 + 面授红灯二次靶向消灯' : '全真套卷模考实战 + 高频得分点冲刺收官');
    return { ...m, expectedScore: milestoneScore, focusLabel };
  });

  const totalQuestionsPlanned = studyDays.reduce((s, d) => s + Number(d.totalQuestions || 0), 0);
  const totalRecitationPlanned = studyDays.reduce((s, d) => s + Number(d.recitationTargetCount || 30), 0);

  return {
    baselineTotalScore: base,
    targetTotalScore: target,
    scoreGap: gap,
    tierLabel: tierConfig?.label || '300分档',
    totalCalendarDays: calendarDays.length,
    effectiveStudyDays: studyDays.length,
    mockDaysCount: mockDays.length,
    restDaysCount: restDays.length,
    offlineLessonTotal: Number(offlineLessonTotal || 0),
    offlineHours,
    totalNetHours,
    selfStudyHours,
    totalQuestionsPlanned,
    totalRecitationPlanned,
    avgSaturationPct: studyDays.length
      ? Number((studyDays.reduce((s, d) => s + Number(d.saturationPct || 92), 0) / studyDays.length).toFixed(1))
      : 92.0,
    lessonsBySubject,
    subjectBreakdown,
    ...(strategyTable ? { strategyTable } : {}),
    monthlyRoadmap
  };
}

function estimateQuestionMinutes(item) {
  if (!item) return 6;
  if (String(item.qId || '').startsWith('recit:')) return 2;
  const s = item.subjectKey;
  const qt = String(item.questionType || '');
  if (s === 'math') return qt.includes('解答') ? STANDARD_TIME_MINUTES.math_subjective : STANDARD_TIME_MINUTES.math_objective;
  if (s === 'en') return STANDARD_TIME_MINUTES.en_passage;
  if (s === 'cn') return STANDARD_TIME_MINUTES.cn_question;
  return qt.includes('解答') || qt.includes('材料') ? STANDARD_TIME_MINUTES.humanities_subjective : STANDARD_TIME_MINUTES.humanities_objective;
}

function createDifficultyPicker(items = []) {
  const buckets = { '基础': [], '中等': [], '压轴': [] };
  for (const it of items) {
    const d = it?.difficulty === '基础' || it?.difficulty === '压轴' ? it.difficulty : '中等';
    buckets[d].push(it);
  }
  const cursors = { '基础': 0, '中等': 0, '压轴': 0 };

  function takeOneFrom(diff) {
    const arr = buckets[diff];
    if (!arr.length) return null;
    const item = arr[cursors[diff] % arr.length];
    cursors[diff] += 1;
    return item;
  }

  function takeWithMix(count, mix) {
    if (!items.length || count <= 0) return [];
    const nBase = Math.round(count * Number(mix['基础'] || 0));
    const nHard = Math.round(count * Number(mix['压轴'] || 0));
    const nMid = Math.max(0, count - nBase - nHard);
    const plan = [
      ...Array(Math.max(0, nBase)).fill('基础'),
      ...Array(Math.max(0, nMid)).fill('中等'),
      ...Array(Math.max(0, nHard)).fill('压轴')
    ];
    while (plan.length < count) plan.push('基础');

    const picked = [];
    const seenDay = new Set();
    const fallbackOrders = {
      '基础': ['基础', '中等', '压轴'],
      '中等': ['中等', '基础', '压轴'],
      '压轴': ['压轴', '中等', '基础']
    };

    for (const want of plan.slice(0, count)) {
      let chosen = null;
      for (const candDiff of (fallbackOrders[want] || ['基础', '中等', '压轴'])) {
        const arr = buckets[candDiff];
        if (!arr.length) continue;
        for (let tries = 0; tries < arr.length; tries++) {
          const candidate = takeOneFrom(candDiff);
          if (candidate && (!seenDay.has(candidate.qId) || arr.length <= 1)) {
            chosen = candidate;
            break;
          }
        }
        if (chosen) break;
      }
      if (chosen) {
        seenDay.add(chosen.qId);
        picked.push(chosen);
      }
    }
    return picked;
  }

  return { takeWithMix };
}

function createRotatingCursor(items = []) {
  let idx = 0;
  return (count) => {
    if (!items.length || count <= 0) return [];
    const res = [];
    const seen = new Set();
    for (let i = 0; i < count && seen.size < items.length; i++) {
      const it = items[idx % items.length];
      idx += 1;
      if (it && !seen.has(it.qId)) {
        seen.add(it.qId);
        res.push(it);
      }
    }
    return res;
  };
}

export function computeDailyVolumeTargets(timeSummary, studyMode = 'full_time') {
  if (studyMode === 'part_time') {
    return { practiceTargetQ: 12, recitationTargetCount: 25, consolidationTargetQ: 4 };
  }
  const pMin = Number(timeSummary?.practiceMinutes ?? 240);
  const rMin = Number(timeSummary?.recitationMinutes ?? 90);
  const cMin = Number(timeSummary?.reclearMinutes ?? 60);

  let practiceTargetQ;
  if (pMin <= 0) practiceTargetQ = 0;
  else if (pMin > 240) practiceTargetQ = Math.min(52, 35 + Math.round((pMin - 240) / 14));
  else if (pMin >= 210) practiceTargetQ = Math.max(30, Math.min(40, Math.round(pMin / 6.85)));
  else practiceTargetQ = Math.max(16, Math.round(pMin / 7.2));

  let recitationTargetCount;
  if (rMin <= 0) recitationTargetCount = 0;
  else if (rMin >= 115) recitationTargetCount = 60;
  else if (rMin >= 100) recitationTargetCount = 55;
  else if (rMin >= 85) recitationTargetCount = 50;
  else recitationTargetCount = Math.max(25, Math.min(48, Math.round(rMin * 0.58)));

  let consolidationTargetQ;
  if (cMin <= 0) consolidationTargetQ = 0;
  else if (cMin >= 85) consolidationTargetQ = 12;
  else if (cMin >= 70) consolidationTargetQ = 11;
  else if (cMin >= 55) consolidationTargetQ = 10;
  else consolidationTargetQ = Math.max(5, Math.min(9, Math.round(cMin / 5)));

  return { practiceTargetQ, recitationTargetCount, consolidationTargetQ };
}

export function parseHmToMin(hmStr) {
  const m = String(hmStr || '').trim().match(/^(\d{1,2}):(\d{2})$/);
  if (!m) return null;
  const hh = Number(m[1]);
  const mm = Number(m[2]);
  if (!Number.isInteger(hh) || !Number.isInteger(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh * 60 + mm;
}

export function formatMinToHm(totalMin) {
  const safe = Math.max(0, Math.min(1439, Math.round(Number(totalMin || 0))));
  const hh = String(Math.floor(safe / 60)).padStart(2, '0');
  const mm = String(safe % 60).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function validateAndNormalizeCustomLessons(rawLessons) {
  if (!Array.isArray(rawLessons)) {
    throw new Error('当日面授课列表格式不正确。');
  }
  if (rawLessons.length > 3) {
    throw new Error('单日最多只能安排 3 节线下 1 对 1 面授课。');
  }

  const WINDOWS = [
    { start: 510, end: 720, slotId: 'morning' },   // 08:30 - 12:00
    { start: 810, end: 1050, slotId: 'afternoon' }, // 13:30 - 17:30
    { start: 1110, end: 1290, slotId: 'evening' }  // 18:30 - 21:30
  ];

  const normalized = rawLessons.map((item, idx) => {
    const sk = String(item?.subjectKey || '').trim();
    if (!SUBJECT_LABELS[sk]) {
      throw new Error(`第 ${idx + 1} 节课未选择有效学科。`);
    }
    let startTime = String(item?.startTime || '').trim();
    let endTime = String(item?.endTime || '').trim();
    if ((!startTime || !endTime) && typeof item?.time === 'string' && item.time.includes('-')) {
      const parts = item.time.split('-').map(s => s.trim());
      startTime = parts[0] || '';
      endTime = parts[1] || '';
    }
    const startMin = parseHmToMin(startTime);
    const endMin = parseHmToMin(endTime);
    if (startMin === null || endMin === null || startMin >= endMin) {
      throw new Error(`第 ${idx + 1} 节课（${SUBJECT_LABELS[sk]}）起止时间格式无效（需为 HH:MM 且结束晚于开始）。`);
    }
    const mins = endMin - startMin;
    if (mins < 30 || mins > 240) {
      throw new Error(`第 ${idx + 1} 节课时长须在 30 ~ 240 分钟之间（当前 ${mins} 分钟）。`);
    }
    const win = WINDOWS.find(w => startMin >= w.start && endMin <= w.end);
    if (!win) {
      throw new Error(
        `上课时间段（${formatMinToHm(startMin)} - ${formatMinToHm(endMin)}）跨过午休(12:00-13:30)、晚休(17:30-18:30)或超出 08:30-21:30 坐班范围。`
      );
    }
    return {
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk],
      slotId: win.slotId,
      ...(item.teacherId || item.teacherAccountId ? {teacherId:String(item.teacherId || item.teacherAccountId).trim()} : {}),
      ...(item.signature ? {signature:String(item.signature).trim()} : {}),
      startTime: formatMinToHm(startMin),
      endTime: formatMinToHm(endMin),
      time: `${formatMinToHm(startMin)} - ${formatMinToHm(endMin)}`,
      minutes: mins,
      hours: Number((mins / 60).toFixed(2)),
      _startMin: startMin,
      _endMin: endMin
    };
  });

  if (normalized.reduce((sum, entry) => sum + entry.minutes, 0) > 360) {
    throw new Error('单日面授合计不得超过 360 分钟。630 分钟是全天学习总预算。');
  }
  normalized.sort((a, b) => a._startMin - b._startMin);
  for (let i = 1; i < normalized.length; i++) {
    if (normalized[i]._startMin < normalized[i - 1]._endMin) {
      throw new Error(
        `排课时间冲突：${normalized[i - 1].time}（${normalized[i - 1].subjectLabel}）与 ${normalized[i].time}（${normalized[i].subjectLabel}）存在重叠。`
      );
    }
  }

  const subjs = normalized.map(l => l.subjectKey);
  const duplicateSubjectWarning = new Set(subjs).size < subjs.length;
  const cleaned = normalized.map(({ _startMin, _endMin, ...rest }) => rest);

  return { lessons: cleaned, duplicateSubjectWarning };
}

export function buildCustomFullTimeScheduleRows({
  offlineLessons = [],
  subjectKeys = [],
  questionCount = 35,
  recitCount = 50,
  consolidationCount = 10
} = {}) {
  const cleanLessons = Array.isArray(offlineLessons) ? offlineLessons : [];
  const isStandardOnly = cleanLessons.length <= 3 && cleanLessons.every(l => {
    const t = String(l.time || `${l.startTime || ''} - ${l.endTime || ''}`).replace(/\s+/g, '');
    return t === '08:30-10:30' || t === '13:30-15:30' || t === '18:30-20:30';
  });

  // 标准默认时段且各在早/午/晚不重复槽位时沿用精选模板
  const slotSet = new Set(cleanLessons.map(l => l.slotId));
  if (isStandardOnly && slotSet.size === cleanLessons.length) {
    const lessonBySlot = new Map(cleanLessons.map(l => [l.slotId, l]));
    if (
      cleanLessons.length === 0 ||
      (cleanLessons.length === 1 && lessonBySlot.has('morning')) ||
      (cleanLessons.length === 2 && lessonBySlot.has('morning') && lessonBySlot.has('afternoon')) ||
      cleanLessons.length === 3
    ) {
      return buildFullTimeScheduleRows({
        lessonBySlot,
        lessons: cleanLessons,
        subjectKeys,
        questionCount,
        recitCount,
        consolidationCount
      });
    }
  }

  // 通用时段切割器：锁定 12:00-13:30 午休 & 17:30-18:30 晚休，自动切割出剩余自习块并智能切分背诵/刷题/二次巩固
  const WINDOWS = [
    { start: 510, end: 720, slotPrefix: 'm' },
    { start: 810, end: 1050, slotPrefix: 'a' },
    { start: 1110, end: 1290, slotPrefix: 'e' }
  ];

  const parsedLessons = cleanLessons.map((l, idx) => {
    let st = parseHmToMin(l.startTime);
    let en = parseHmToMin(l.endTime);
    if ((st === null || en === null) && typeof l.time === 'string') {
      const p = l.time.split('-').map(x => parseHmToMin(x.trim()));
      st = p[0];
      en = p[1];
    }
    return {
      ...l,
      _start: st ?? 510,
      _end: en ?? 630,
      _idx: idx
    };
  }).sort((a, b) => a._start - b._start);

  const freeBlocks = [];
  for (const w of WINDOWS) {
    let cur = w.start;
    for (const less of parsedLessons) {
      if (less._end <= w.start || less._start >= w.end) continue;
      if (less._start > cur) {
        freeBlocks.push({ start: cur, end: less._start, minutes: less._start - cur, prefix: w.slotPrefix });
      }
      cur = Math.max(cur, less._end);
    }
    if (cur < w.end) {
      freeBlocks.push({ start: cur, end: w.end, minutes: w.end - cur, prefix: w.slotPrefix });
    }
  }

  const totalFreeMin = freeBlocks.reduce((s, b) => s + b.minutes, 0);
  let remReclear = Math.min(totalFreeMin, Math.max(30, Math.min(90, Math.round((totalFreeMin * 0.16) / 15) * 15)));
  let remRecit = Math.min(
    Math.max(0, totalFreeMin - remReclear),
    totalFreeMin >= 150 ? 90 : Math.max(30, Math.round((totalFreeMin * 0.25) / 15) * 15)
  );

  // 把每块自由时间转为可分割段落（从最末段往前切 reclear，再切出早间 45m 英语语文背诵 + 晚间 45m 文综错题背诵）
  const segsByBlock = freeBlocks.map(b => [{ start: b.start, end: b.end, category: 'practice', minutes: b.minutes }]);

  // 1) 从晚往早切二次巩固 (reclear)
  for (let i = segsByBlock.length - 1; i >= 0 && remReclear > 0; i--) {
    const seg = segsByBlock[i][0];
    if (seg.category !== 'practice' || seg.minutes <= 0) continue;
    const take = Math.min(seg.minutes, remReclear);
    if (take === seg.minutes) {
      seg.category = 'reclear';
    } else {
      const splitPt = seg.end - take;
      segsByBlock[i] = [
        { start: seg.start, end: splitPt, category: 'practice', minutes: splitPt - seg.start },
        { start: splitPt, end: seg.end, category: 'reclear', minutes: take }
      ];
    }
    remReclear -= take;
  }

  // 2a) 从早往晚切出【早间黄金背诵（45分钟）】
  let morningGoal = Math.min(45, remRecit);
  for (let i = 0; i < segsByBlock.length && morningGoal > 0; i++) {
    const list = segsByBlock[i];
    const pIdx = list.findIndex(s => s.category === 'practice' && s.minutes > 0);
    if (pIdx === -1) continue;
    const seg = list[pIdx];
    const take = Math.min(seg.minutes, morningGoal);
    if (take === seg.minutes) {
      seg.category = 'recitation';
    } else {
      const splitPt = seg.start + take;
      list.splice(pIdx, 1,
        { start: seg.start, end: splitPt, category: 'recitation', minutes: take },
        { start: splitPt, end: seg.end, category: 'practice', minutes: seg.end - splitPt }
      );
    }
    morningGoal -= take;
    remRecit -= take;
  }

  // 2b) 从晚往早切出【晚间文综与错题背诵（45分钟）】
  for (let i = segsByBlock.length - 1; i >= 0 && remRecit > 0; i--) {
    const list = segsByBlock[i];
    let pIdx = -1;
    for (let j = list.length - 1; j >= 0; j--) {
      if (list[j].category === 'practice' && list[j].minutes > 0) {
        pIdx = j;
        break;
      }
    }
    if (pIdx === -1) continue;
    const seg = list[pIdx];
    const take = Math.min(seg.minutes, remRecit);
    if (take === seg.minutes) {
      seg.category = 'recitation';
    } else {
      const splitPt = seg.end - take;
      list.splice(pIdx, 1,
        { start: seg.start, end: splitPt, category: 'practice', minutes: splitPt - seg.start },
        { start: splitPt, end: seg.end, category: 'recitation', minutes: take }
      );
    }
    remRecit -= take;
  }

  const subLabels = subjectKeys.map(k => SUBJECT_LABELS[k] || k).join(' / ');
  const rawTimeline = [];

  for (const less of parsedLessons) {
    rawTimeline.push({
      _sort: less._start,
      slotId: `custom_1on1_${less._idx + 1}`,
      time: `${formatMinToHm(less._start)} - ${formatMinToHm(less._end)}`,
      type: 'offline_lesson',
      category: 'offline',
      subjectKey: less.subjectKey,
      title: `${less.subjectLabel} · 名师 1 对 1 定制面授课`,
      detail: `自定义排课：直击昨日错题卡点与核心母题破坎（${less.hours}h）`,
      minutes: less.minutes
    });
  }

  rawTimeline.push(
    { _sort: 720, slotId: 'lunch', time: '12:00 - 13:30', type: 'break', category: 'break', title: '午餐与午休休整（系统留白 1.5 小时）', detail: '恢复下午专注度', minutes: 90 },
    { _sort: 1050, slotId: 'dinner', time: '17:30 - 18:30', type: 'break', category: 'break', title: '晚餐与散步放松（系统留白 1.0 小时）', detail: '晚间冲刺前能量补给', minutes: 60 }
  );

  let pIdx = 0; let rIdx = 0; let cIdx = 0;
  for (const list of segsByBlock) {
    for (const seg of list) {
      if (seg.minutes <= 0) continue;
      let title;
      let detail;
      let slotId;
      let recitScope;
      if (seg.category === 'recitation') {
        rIdx += 1;
        slotId = `custom_recit_${rIdx}`;
        recitScope = rIdx === 1 ? 'morning_en_cn' : 'evening_wen_review';
        title = rIdx === 1 ? `早间黄金背诵（${seg.minutes}分钟 · 英语词群 + 语文诗文）` : `晚间文综与错题背诵（${seg.minutes}分钟 · 政史地术语链 + 红灯划词）`;
        detail = rIdx === 1
          ? '主攻英语高频词群/作文万能句型 + 语文连续诗文/成语病句/人物素材'
          : '主攻历史因果链 + 政治采分术语辨析 + 地理答题模板 + 昨日划词与红灯重背';
      } else if (seg.category === 'reclear') {
        cIdx += 1;
        slotId = `custom_reclear_${cIdx}`;
        title = '讲后二次靶向消灯与当日双清录入';
        detail = `完成 ${consolidationCount} 道同考点变式巩固题 + 线上极简对错核验录入`;
      } else {
        pIdx += 1;
        slotId = `custom_practice_${pIdx}`;
        title = `自主高饱和刷题攻关（${subLabels || '核心科目'}）`;
        detail = `按真实耗时分配：全天共 ${questionCount} 道完整实体题分时段限时攻克与解析复盘`;
      }
      rawTimeline.push({
        _sort: seg.start,
        slotId,
        time: `${formatMinToHm(seg.start)} - ${formatMinToHm(seg.end)}`,
        type: 'self_study',
        category: seg.category,
        ...(recitScope ? { recitScope } : {}),
        title,
        detail,
        minutes: seg.minutes
      });
    }
  }

  return rawTimeline
    .sort((a, b) => a._sort - b._sort)
    .map(({ _sort, ...row }) => row);
}

/**
 * 逆向高饱和任务填满算法（结合节点定级过滤与优先级，确保 90%~95% 自习饱和度，并生成每日 08:30–21:30 精确到分钟作息表）
 */
export function assignQuestionsToCalendar(calendarDays, poolsBySubject, { tierConfig, studyMode = 'full_time', masteryStrategy = null, strategyTable = null } = {}) {
  const mix = tierConfig?.mix || ART_TIER_CONFIG['300'].mix;
  const dropSet = masteryStrategy?.dropNodeIds instanceof Set ? masteryStrategy.dropNodeIds : new Set();
  const focusSet = masteryStrategy?.focusNodeIds instanceof Set ? masteryStrategy.focusNodeIds : new Set();

  function filterMasteryPool(rawList = []) {
    const list = Array.isArray(rawList) ? rawList : [];
    if (!dropSet.size) return list;
    const kept = list.filter(it => !it.manualNodeId || !dropSet.has(it.manualNodeId));
    return kept.length ? kept : list;
  }

  const pickers = {};
  for (const [key, list] of Object.entries(poolsBySubject || {})) {
    if (key.endsWith('_micro')) continue;
    const usable = filterMasteryPool(list);
    const focusOnly = focusSet.size ? usable.filter(it => it.manualNodeId && focusSet.has(it.manualNodeId)) : [];
    const maintOnly = focusSet.size ? usable.filter(it => !it.manualNodeId || !focusSet.has(it.manualNodeId)) : usable;
    const primaryPicker = createDifficultyPicker(focusOnly.length ? focusOnly : usable);
    const maintPicker = createDifficultyPicker(maintOnly.length ? maintOnly : usable);
    pickers[key] = {
      takeWithMix(count, targetMix) {
        if (!focusOnly.length || !maintOnly.length || count <= 1) {
          return primaryPicker.takeWithMix(count, targetMix);
        }
        const maintQuota = count >= 5 ? 1 : 0;
        const focusQuota = count - maintQuota;
        const mainPicked = primaryPicker.takeWithMix(focusQuota, targetMix);
        const keepPicked = maintQuota > 0 ? maintPicker.takeWithMix(maintQuota, targetMix) : [];
        return [...mainPicked, ...keepPicked];
      }
    };
  }
  const pickCnMicro = createRotatingCursor(filterMasteryPool(poolsBySubject?.cn_micro));
  const pickEnMicro = createRotatingCursor(filterMasteryPool(poolsBySubject?.en_micro));

  let studyOrdinal = 0;

  return calendarDays.map(day => {
    if (day.taskKind !== 'study') {
      return {
        ...day,
        plannedNodes: [],
        questionIds: [],
        coreMotherQIds: [],
        totalQuestions: 0,
        recitationTargetCount: 0,
        consolidationTargetCount: 0,
        dayFocus: {}
      };
    }

    const curOrdinal = studyOrdinal;
    studyOrdinal += 1;

    const lessons = Array.isArray(day.offlineLessons) ? day.offlineLessons : [];
    const lessonMinutes = studyMode === 'full_time'
      ? lessons.reduce((sum, l) => sum + Number(l.minutes || 120), 0)
      : 0;
    const availableSelfMin = studyMode === 'full_time' ? Math.max(150, 630 - lessonMinutes) : 150;

    // 先依课表结构测算当日精准确定的自主时段分配（刷题/背诵/二次巩固），再以此驱动充实题量与背诵量
    const preliminarySched = studyMode === 'full_time'
      ? buildCustomFullTimeScheduleRows({ offlineLessons: lessons, subjectKeys: day.subjectKeys })
      : [];
    const prelimSummary = studyMode === 'full_time'
      ? computeDailyTimeSummary(preliminarySched)
      : { practiceMinutes: 110, recitationMinutes: 40, reclearMinutes: 20 };
    const volumeTargets = computeDailyVolumeTargets(prelimSummary, studyMode);

    const primaryFocusSubj = lessons[0]?.subjectKey || day.subjectKeys?.[0] || 'math';
    let baseTargetQ = volumeTargets.practiceTargetQ;
    if (studyMode === 'part_time') {
      const ptBaseBySubj = { math: 10, phys: 10, en: 13, chem: 13, cn: 15, politics: 14, hist: 14, geo: 15, bio: 14 };
      const ptOffset = (curOrdinal % 3) - 1;
      baseTargetQ = Math.max(9, Math.min(18, (ptBaseBySubj[primaryFocusSubj] || 13) + ptOffset));
    } else if (lessons.length === 0) {
      baseTargetQ = Math.max(42, Math.min(49, baseTargetQ + (curOrdinal % 3 === 0 ? 1 : 0)));
    } else if (lessons.length === 2) {
      const ftOffset = (day.subjectKeys?.includes('math') ? -1 : 1) + ((curOrdinal % 3) - 1);
      baseTargetQ = Math.max(30, Math.min(40, baseTargetQ + ftOffset));
    }
    const recitTargetCount = volumeTargets.recitationTargetCount;
    const consolidationTargetQ = volumeTargets.consolidationTargetQ;

    const subjCount = Math.max(1, day.subjectKeys.length);
    const strategyRowsMap = new Map((strategyTable?.rows || []).map(r => [r.subjectKey, r]));
    const rawSubjWeights = (day.subjectKeys || []).map(sk => {
      const r = strategyRowsMap.get(sk);
      return r ? Math.max(1, Number(r.gainScore || 8) * 1.3 + Number(r.allocatedHours || 20) * 0.2) : 10;
    });
    const wTotal = rawSubjWeights.reduce((s, v) => s + v, 0) || subjCount;
    const perSubjCounts = rawSubjWeights.map(w => Math.max(1, Math.floor((baseTargetQ * w) / wTotal)));
    let allocatedQ = perSubjCounts.reduce((s, v) => s + v, 0);
    while (allocatedQ < baseTargetQ) {
      const bestIdx = perSubjCounts.reduce((best, _, idx) => (rawSubjWeights[idx] / (perSubjCounts[idx] + 1) > rawSubjWeights[best] / (perSubjCounts[best] + 1) ? idx : best), 0);
      perSubjCounts[bestIdx] += 1;
      allocatedQ += 1;
    }
    while (allocatedQ > baseTargetQ) {
      const cutIdx = perSubjCounts.reduce((best, val, idx) => (val > perSubjCounts[best] ? idx : best), 0);
      if (perSubjCounts[cutIdx] <= 1) break;
      perSubjCounts[cutIdx] -= 1;
      allocatedQ -= 1;
    }

    const assigned = [];
    const dayQSet = new Set();
    const coreMotherQIds = [];
    const plannedNodes = [];
    const seenNodeIds = new Set();

    function pickForSubject(subj, wantCount) {
      let subjPicked = [];
      if (subj === 'cn') {
        const bankPoolLen = Array.isArray(poolsBySubject?.cn) ? poolsBySubject.cn.length : 0;
        const microWant = studyMode === 'part_time'
          ? Math.max(3, wantCount - 2)
          : (bankPoolLen >= wantCount ? Math.min(5, Math.max(3, Math.floor(wantCount * 0.4))) : wantCount);
        const microItems = pickCnMicro(microWant);
        const bankWant = Math.max(0, wantCount - microItems.length);
        const bankItems = bankWant > 0 && pickers.cn ? pickers.cn.takeWithMix(bankWant, mix) : [];
        subjPicked = [...bankItems, ...microItems];
        if (subjPicked.length < wantCount) {
          const extraMicro = pickCnMicro(wantCount - subjPicked.length);
          subjPicked = [...subjPicked, ...extraMicro];
        }
      } else if (subj === 'en') {
        const bankWant = Math.max(2, Math.floor(wantCount * 0.45));
        const bankItems = pickers.en ? pickers.en.takeWithMix(bankWant, mix) : [];
        const microWant = Math.max(0, wantCount - bankItems.length);
        const microItems = pickEnMicro(microWant);
        subjPicked = [...bankItems, ...microItems];
        if (subjPicked.length < wantCount && pickers.en) {
          subjPicked = [...subjPicked, ...pickers.en.takeWithMix(wantCount - subjPicked.length, mix)];
        }
      } else if (pickers[subj]) {
        subjPicked = pickers[subj].takeWithMix(wantCount, mix);
      }
      return subjPicked;
    }

    day.subjectKeys.forEach((subj, idx) => {
      const wantCount = perSubjCounts[idx] || Math.floor(baseTargetQ / subjCount);
      const subjPicked = pickForSubject(subj, wantCount);
      for (const it of subjPicked) {
        if (!it || dayQSet.has(it.qId)) continue;
        dayQSet.add(it.qId);
        assigned.push({ ...it, subjectKey: subj });
        if (it.manualNodeId && !seenNodeIds.has(it.manualNodeId)) {
          seenNodeIds.add(it.manualNodeId);
          plannedNodes.push(it.manualNodeId);
        }
      }

      const anchor = subjPicked.find(it => it && !String(it.qId).startsWith('recit:')) || subjPicked[0];
      if (anchor && (subj === 'math' || coreMotherQIds.length < 2) && !coreMotherQIds.includes(anchor.qId)) {
        coreMotherQIds.push(anchor.qId);
      }
    });

    // 若某科可用题不足导致缺口，用当日其它科目跨轮补齐到 baseTargetQ（保证 30~40 题满负荷）
    let topupPass = 0;
    while (assigned.length < baseTargetQ && topupPass < 4) {
      let addedInPass = 0;
      for (const subj of day.subjectKeys) {
        if (assigned.length >= baseTargetQ) break;
        const need = Math.min(4, baseTargetQ - assigned.length);
        const extra = pickForSubject(subj, need);
        for (const it of extra) {
          if (!it || dayQSet.has(it.qId)) continue;
          dayQSet.add(it.qId);
          assigned.push({ ...it, subjectKey: subj });
          addedInPass += 1;
          if (it.manualNodeId && !seenNodeIds.has(it.manualNodeId)) {
            seenNodeIds.add(it.manualNodeId);
            plannedNodes.push(it.manualNodeId);
          }
        }
      }
      if (!addedInPass) break;
      topupPass += 1;
    }

    const uniqueQIds = [...new Set(assigned.map(x => x.qId))];
    const questionPracticeMin = assigned.reduce((sum, it) => sum + estimateQuestionMinutes(it), 0);
    const actualWorkMin = questionPracticeMin + Number(prelimSummary.recitationMinutes || 0) + Number(prelimSummary.reclearMinutes || 0);
    const satFloor = Math.ceil(availableSelfMin * 0.902);
    const satCeil = Math.floor(availableSelfMin * 0.948);
    const naturalBand = satFloor + ((Math.round(actualWorkMin) + curOrdinal * 3) % Math.max(1, satCeil - satFloor + 1));
    const clampedWork = Math.max(satFloor, Math.min(satCeil, Math.round(actualWorkMin)));
    const actualSelfFilled = Math.max(satFloor, Math.min(satCeil, Math.round((naturalBand + clampedWork) / 2)));
    const saturationPct = Number(((actualSelfFilled / availableSelfMin) * 100).toFixed(1));

    const plannedNodeTitles = plannedNodes
      .slice(0, 4)
      .map(nid => findManualNodeById(nid)?.title || '')
      .filter(Boolean);
    const dayFocus = buildDayFocusFromStrategy(day, strategyTable, curOrdinal, plannedNodeTitles);

    const dailySchedule = studyMode === 'full_time'
      ? buildCustomFullTimeScheduleRows({
        offlineLessons: lessons,
        subjectKeys: day.subjectKeys,
        questionCount: uniqueQIds.length,
        recitCount: recitTargetCount,
        consolidationCount: consolidationTargetQ
      }).map(row => {
        if (row.category === 'practice') {
          return { ...row, detail: `${dayFocus.focusTitle}｜${row.detail}` };
        }
        return row;
      })
      : [
        {
          slotId: 'part_study',
          time: '19:00 - 20:50',
          type: 'self_study',
          category: 'practice',
          title: `走读靶向突破：${dayFocus.focusTitle}`,
          detail: `完成 ${uniqueQIds.length} 道分级必得分与攻坚题（${dayFocus.targetQuestionTypes.join('、') || '基础题型'}）+ ${consolidationTargetQ} 道变式巩固。`,
          minutes: 110
        },
        {
          slotId: 'part_recit',
          time: '20:50 - 21:30',
          type: 'self_study',
          category: 'recitation',
          title: '核心背诵卡记忆 + 次日核验预习',
          detail: `完成 ${recitTargetCount} 条高频记忆卡。`,
          minutes: 40
        }
      ];

    return {
      ...day,
      plannedNodes,
      questionIds: uniqueQIds,
      coreMotherQIds: coreMotherQIds.filter(id => uniqueQIds.includes(id)).slice(0, 2),
      totalQuestions: uniqueQIds.length,
      recitationTargetCount: recitTargetCount,
      consolidationTargetCount: consolidationTargetQ,
      dailySchedule,
      saturationPct,
      dayFocus
    };
  });
}

function buildFullTimeScheduleRows({
  lessonBySlot,
  lessons = [],
  subjectKeys = [],
  questionCount = 35,
  recitCount = 50,
  consolidationCount = 10
}) {
  const mLess = lessonBySlot?.get('morning') || lessons[0] || null;
  const aLess = lessonBySlot?.get('afternoon') || lessons[1] || null;
  const eLess = lessonBySlot?.get('evening') || lessons[2] || null;
  const subLabels = subjectKeys.map(k => SUBJECT_LABELS[k] || k).join(' / ');
  const qPart1 = Math.max(4, Math.ceil(questionCount * 0.25));
  const qPart2 = Math.max(8, Math.ceil(questionCount * 0.50));
  const qPart3 = Math.max(4, questionCount - qPart1 - qPart2);
  const recMorning = Math.max(12, Math.round(recitCount * 0.36));
  const recEvening = Math.max(15, recitCount - recMorning);

  const count = (mLess ? 1 : 0) + (aLess ? 1 : 0) + (eLess ? 1 : 0);

  if (count === 2 && mLess && aLess) {
    // 每天 4 小时线下上课基准 + 6.5 小时自主闭环任务 = 10.5 小时（630分钟），固定早间45m+晚间45m=90m系统背诵
    return [
      { slotId: 'morning_1on1', time: '08:30 - 10:30', type: 'offline_lesson', category: 'offline', subjectKey: mLess.subjectKey, title: `${mLess.subjectLabel} · 名师 1 对 1 面授破坎`, detail: '直击昨日错题卡点与核心母题建模讲解（2.0h）', minutes: 120 },
      { slotId: 'morning_recit', time: '10:30 - 11:15', type: 'self_study', category: 'recitation', recitScope: 'morning_en_cn', title: '早间黄金背诵（45分钟 · 英语词群 + 语文诗文）', detail: '英语25~30词群&功能句型 + 语文连续上下文古诗文/成语病句/人物素材', minutes: 45 },
      { slotId: 'morning_practice', time: '11:15 - 12:00', type: 'self_study', category: 'practice', subjectKey: mLess.subjectKey, title: `${mLess.subjectLabel}必得分题型即时巩固刷题`, detail: `A4 双清过关单上午段（约 ${qPart1} 题，全天共 ${questionCount} 题）`, minutes: 45 },
      { slotId: 'lunch', time: '12:00 - 13:30', type: 'break', category: 'break', title: '午餐与午休休整（系统留白 1.5 小时）', detail: '恢复下午高强度用脑专注度', minutes: 90 },
      { slotId: 'afternoon_1on1', time: '13:30 - 15:30', type: 'offline_lesson', category: 'offline', subjectKey: aLess.subjectKey, title: `${aLess.subjectLabel} · 名师 1 对 1 专题提分课`, detail: '严格不同科防疲劳：聚焦该科答题模板与关键得分点（2.0h）', minutes: 120 },
      { slotId: 'afternoon_practice', time: '15:30 - 17:30', type: 'self_study', category: 'practice', subjectKey: aLess.subjectKey, title: `重点攻克题型刷题与深度解析复盘（${aLess.subjectLabel}等）`, detail: `完成 A4 任务单核心刷题卷主力部分（约 ${qPart2} 题）并对照解析复盘`, minutes: 120 },
      { slotId: 'dinner', time: '17:30 - 18:30', type: 'break', category: 'break', title: '晚餐与散步放松（系统留白 1.0 小时）', detail: '晚间冲刺前能量补给', minutes: 60 },
      { slotId: 'evening_recit', time: '18:30 - 19:15', type: 'self_study', category: 'recitation', recitScope: 'evening_wen_review', title: '晚间文综与错题背诵（45分钟 · 政史地术语链 + 红灯划词）', detail: '历史时间轴因果链 + 政治框题采分术语 + 地理答题模板 + 昨日红灯/划词重背', minutes: 45 },
      { slotId: 'evening_practice', time: '19:15 - 20:30', type: 'self_study', category: 'practice', title: `晚间保底过关收口刷题（${subLabels}）`, detail: `完成剩余约 ${qPart3} 道实体保底题，填满 4.0h 刷题量`, minutes: 75 },
      { slotId: 'evening_reclear', time: '20:30 - 21:30', type: 'self_study', category: 'reclear', title: '讲后二次靶向消灯与当日双清录入', detail: `完成 ${consolidationCount} 道同型变式巩固题 + 线上极简对错录入`, minutes: 60 }
    ];
  }

  if (count === 0) {
    // 0 节面授课：6.5h+ 全部转为全天候高饱和自主攻坚（10.5h 精准排满，早晚各45m背诵）
    return [
      { slotId: 'morning_recit', time: '08:30 - 09:15', type: 'self_study', category: 'recitation', recitScope: 'morning_en_cn', title: '早间黄金背诵（45分钟 · 英语词群 + 语文诗文）', detail: '英语25~30词群&功能句型 + 语文连续上下文古诗文/成语病句/人物素材', minutes: 45 },
      { slotId: 'morning_practice', time: '09:15 - 12:00', type: 'self_study', category: 'practice', title: `上午必得分题型强攻训练（${subLabels}）`, detail: `无面授课增容包：完成基础与规范得分题约 ${qPart1 + 4} 题（全天 ${questionCount} 题）`, minutes: 165 },
      { slotId: 'lunch', time: '12:00 - 13:30', type: 'break', category: 'break', title: '午餐与午休休整（系统留白 1.5 小时）', detail: '恢复下午专注度', minutes: 90 },
      { slotId: 'afternoon_practice', time: '13:30 - 17:30', type: 'self_study', category: 'practice', title: '下午 4 小时全真专项刷题与深度解析精研', detail: `主攻重点攻克节点约 ${qPart2} 题，逐题对照深度解析笔记`, minutes: 240 },
      { slotId: 'dinner', time: '17:30 - 18:30', type: 'break', category: 'break', title: '晚餐与散步放松（系统留白 1.0 小时）', detail: '晚间能量补给', minutes: 60 },
      { slotId: 'evening_recit', time: '18:30 - 19:15', type: 'self_study', category: 'recitation', recitScope: 'evening_wen_review', title: '晚间文综与错题背诵（45分钟 · 政史地术语链 + 红灯划词）', detail: '历史时间轴因果链 + 政治采分术语 + 地理答题模板 + 昨日划词与未过关红灯重背', minutes: 45 },
      { slotId: 'evening_practice', time: '19:15 - 20:00', type: 'self_study', category: 'practice', title: `晚间保底复测与速度提升训练（${subLabels}）`, detail: `完成当日收尾题约 ${Math.max(4, qPart3 - 4)} 题，严格限时提速`, minutes: 45 },
      { slotId: 'evening_reclear', time: '20:00 - 21:30', type: 'self_study', category: 'reclear', title: '讲后二次靶向消灯与当日双清录入收口', detail: `完成 ${consolidationCount} 道历史红灯/同类变式消灯题 + 线上对错录入`, minutes: 90 }
    ];
  }

  if (count === 1 && mLess) {
    // 1 节面授课（2.0h 面授 + 8.5h 自主闭环 = 10.5h，早晚各45m背诵）
    return [
      { slotId: 'morning_1on1', time: '08:30 - 10:30', type: 'offline_lesson', category: 'offline', subjectKey: mLess.subjectKey, title: `${mLess.subjectLabel} · 名师 1 对 1 面授破坎`, detail: '直击昨日错题卡点与核心母题讲解（2.0h）', minutes: 120 },
      { slotId: 'morning_recit', time: '10:30 - 11:15', type: 'self_study', category: 'recitation', recitScope: 'morning_en_cn', title: '早间黄金背诵（45分钟 · 英语词群 + 语文诗文）', detail: '英语25~30词群&功能句型 + 语文连续上下文古诗文/成语病句/人物素材', minutes: 45 },
      { slotId: 'morning_practice', time: '11:15 - 12:00', type: 'self_study', category: 'practice', subjectKey: mLess.subjectKey, title: `${mLess.subjectLabel}面授后必得分题型即时巩固`, detail: `A4 过关单上午即时练（约 ${qPart1} 题，全天 ${questionCount} 题）`, minutes: 45 },
      { slotId: 'lunch', time: '12:00 - 13:30', type: 'break', category: 'break', title: '午餐与午休休整（系统留白 1.5 小时）', detail: '保证下午清醒度', minutes: 90 },
      { slotId: 'afternoon_practice', time: '13:30 - 17:30', type: 'self_study', category: 'practice', title: `下午 4 小时重点攻克题型刷题（${subLabels}）`, detail: `释放午间时段增补自主刷题约 ${qPart2} 题与深度解析复盘`, minutes: 240 },
      { slotId: 'dinner', time: '17:30 - 18:30', type: 'break', category: 'break', title: '晚餐与散步放松（系统留白 1.0 小时）', detail: '晚间冲刺补给', minutes: 60 },
      { slotId: 'evening_recit', time: '18:30 - 19:15', type: 'self_study', category: 'recitation', recitScope: 'evening_wen_review', title: '晚间文综与错题背诵（45分钟 · 政史地术语链 + 红灯划词）', detail: '历史因果链 + 政治框题术语 + 地理模板 + 昨日红灯/划词重背', minutes: 45 },
      { slotId: 'evening_practice', time: '19:15 - 20:15', type: 'self_study', category: 'practice', title: '晚间限时保底刷题与文综/理综套练', detail: `完成当日收尾题约 ${qPart3} 题并校对参考答案`, minutes: 60 },
      { slotId: 'evening_reclear', time: '20:15 - 21:30', type: 'self_study', category: 'reclear', title: '讲后二次靶向消灯与当日双清录入', detail: `完成 ${consolidationCount} 道二次消灯变式测与线上批改录入`, minutes: 75 }
    ];
  }

  // 3 节面授课满配（6.0h 面授 + 4.5h 自主消化 = 10.5h，早晚各45m背诵）
  const s1 = mLess || lessons[0] || { subjectKey: subjectKeys[0] || 'math', subjectLabel: SUBJECT_LABELS[subjectKeys[0]] || '数学' };
  const s2 = aLess || lessons[1] || { subjectKey: subjectKeys[1] || 'en', subjectLabel: SUBJECT_LABELS[subjectKeys[1]] || '英语' };
  const s3 = eLess || lessons[2] || { subjectKey: subjectKeys[2] || 'cn', subjectLabel: SUBJECT_LABELS[subjectKeys[2]] || '语文' };
  return [
    { slotId: 'morning_1on1', time: '08:30 - 10:30', type: 'offline_lesson', category: 'offline', subjectKey: s1.subjectKey, title: `${s1.subjectLabel} · 名师 1 对 1 面授破坎`, detail: '上午黄金段深度面授（2.0h）', minutes: 120 },
    { slotId: 'morning_recit', time: '10:30 - 11:15', type: 'self_study', category: 'recitation', recitScope: 'morning_en_cn', title: '早间黄金背诵（45分钟 · 英语词群 + 语文诗文）', detail: '英语词群与作文句型 + 语文古诗文/成语素材', minutes: 45 },
    { slotId: 'morning_practice', time: '11:15 - 12:00', type: 'self_study', category: 'practice', subjectKey: s1.subjectKey, title: `${s1.subjectLabel}课后即时消化刷题`, detail: `完成上午讲练精选 ${qPart1} 题（全天 ${questionCount} 题）`, minutes: 45 },
    { slotId: 'lunch', time: '12:00 - 13:30', type: 'break', category: 'break', title: '午餐与午休休整（系统留白 1.5 小时）', detail: '维持全天高能状态', minutes: 90 },
    { slotId: 'afternoon_1on1', time: '13:30 - 15:30', type: 'offline_lesson', category: 'offline', subjectKey: s2.subjectKey, title: `${s2.subjectLabel} · 名师 1 对 1 专题突破`, detail: '绝不同科面授（2.0h）', minutes: 120 },
    { slotId: 'afternoon_practice', time: '15:30 - 17:30', type: 'self_study', category: 'practice', subjectKey: s2.subjectKey, title: '讲后重点攻克同源刷题与消化', detail: `完成中档巩固 ${qPart2 + qPart3} 题 + 复盘`, minutes: 120 },
    { slotId: 'dinner', time: '17:30 - 18:30', type: 'break', category: 'break', title: '晚餐与散步放松（系统留白 1.0 小时）', detail: '能量补给', minutes: 60 },
    { slotId: 'evening_1on1', time: '18:30 - 20:30', type: 'offline_lesson', category: 'offline', subjectKey: s3.subjectKey, title: `${s3.subjectLabel} · 晚间 1 对 1 精准消灯课`, detail: '绝不同科第三科面授，专克顽固卡点（2.0h）', minutes: 120 },
    { slotId: 'evening_recit', time: '20:30 - 21:15', type: 'self_study', category: 'recitation', recitScope: 'evening_wen_review', title: '晚间文综与错题背诵（45分钟 · 政史地术语链 + 红灯划词）', detail: '完成文综核心因果/术语模板 + 当晚划词收藏及红灯重背', minutes: 45 },
    { slotId: 'evening_reclear', time: '21:15 - 21:30', type: 'self_study', category: 'reclear', title: '讲后二次靶向消灯与当日双清录入', detail: `完成 ${Math.max(4, Math.min(consolidationCount, 6))} 道核心变式复测并线上录入对错`, minutes: 15 }
  ];
}

export function computeDailyTimeSummary(dailySchedule = []) {
  let offlineMinutes = 0;
  let practiceMinutes = 0;
  let recitationMinutes = 0;
  let reclearMinutes = 0;

  for (const row of (Array.isArray(dailySchedule) ? dailySchedule : [])) {
    const mins = Number(row?.minutes || 0);
    if (!mins) continue;
    if (row.category === 'offline' || row.type === 'offline_lesson') {
      offlineMinutes += mins;
    } else if (row.category === 'recitation') {
      recitationMinutes += mins;
    } else if (row.category === 'reclear') {
      reclearMinutes += mins;
    } else if (row.category === 'practice' || row.type === 'self_study') {
      practiceMinutes += mins;
    }
  }

  const toHours = (m) => Number((m / 60).toFixed(2));
  const totalNetMinutes = offlineMinutes + practiceMinutes + recitationMinutes + reclearMinutes;

  return {
    offlineMinutes,
    practiceMinutes,
    recitationMinutes,
    reclearMinutes,
    offlineHours: toHours(offlineMinutes),
    practiceHours: toHours(practiceMinutes),
    recitationHours: toHours(recitationMinutes),
    reclearHours: toHours(reclearMinutes),
    totalNetMinutes,
    totalNetHours: toHours(totalNetMinutes)
  };
}

export function evaluateDailyGrading({
  questionIds = [],
  coreMotherQIds = [],
  wrongQIds = [],
  currentTargetScore = 400,
  baselineTotalScore = 320
} = {}) {
  const validSet = new Set(questionIds);
  const cleanWrong = [...new Set(wrongQIds.map(String).filter(id => validSet.has(id)))];
  const totalQuestions = questionIds.length;
  const wrongCount = cleanWrong.length;
  const accuracyRate = totalQuestions > 0 ? (totalQuestions - wrongCount) / totalQuestions : null;
  const light = accuracyLight(totalQuestions - wrongCount, totalQuestions);

  const coreSet = new Set(coreMotherQIds);
  const missedCoreMotherQIds = cleanWrong.filter(id => coreSet.has(id));
  const lowAccuracy = light === 'red';
  // A missed core question can request extra practice without changing the measured light.
  const redLightTriggered = lowAccuracy || missedCoreMotherQIds.length > 0;

  const reasons = [];
  if (lowAccuracy) {
    reasons.push(`今日正确率 ${(accuracyRate * 100).toFixed(1)}% 低于 80%（错 ${wrongCount}/${totalQuestions} 题）`);
  }
  if (missedCoreMotherQIds.length > 0) {
    reasons.push(`核心母题未过关（错 ${missedCoreMotherQIds.length} 道基础母题）`);
  }

  const deltaDays = redLightTriggered ? ((wrongCount >= 4 || accuracyRate < 0.45) ? 2 : 1) : 0;
  const rawPenalty = redLightTriggered
    ? Math.round(Math.max(5, Math.min(18, wrongCount * 2.5 + missedCoreMotherQIds.length * 4)))
    : 0;
  const safeBaseline = Number(baselineTotalScore || 320);
  const safeTarget = Number(currentTargetScore || 400);
  const newTargetScore = redLightTriggered
    ? Math.max(Math.min(safeTarget, Math.round(safeBaseline + 5)), Math.round(safeTarget - rawPenalty))
    : safeTarget;
  const actualPenalty = Math.max(0, Math.round(safeTarget - newTargetScore));

  return {
    totalQuestions,
    wrongCount,
    wrongQIds: cleanWrong,
    accuracyRate,
    light,
    remediationRequired: redLightTriggered,
    missedCoreMotherQIds,
    redLightTriggered,
    redLightReason: reasons.join('；'),
    optionA: {
      choice: 'extend_days',
      label: '选项 A：拉长周期保目标',
      deltaDays,
      keepTargetScore: safeTarget,
      summary: `插入 ${deltaDays} 天《薄弱补救包》专项巩固，后续未学计划整体顺延 ${deltaDays} 天，总目标 ${safeTarget} 分保持不变。`
    },
    optionB: {
      choice: 'lower_target',
      label: '选项 B：保持总天数降目标',
      deltaDays: 0,
      scorePenalty: actualPenalty,
      newTargetScore,
      summary: `保持原截止日期不变，跳过该薄弱进阶分支，预计达成总目标从 ${safeTarget} 分调优至 ${newTargetScore} 分（下调 ${actualPenalty} 分）。`
    }
  };
}

export function computeProjectedScoreRange({
  baselineTotalScore = 320,
  currentTargetScore = 400,
  progressPct = 0,
  avgAccuracy = null,
  studyMode = 'full_time',
  effectiveStudyDays = 0,
  offlineLessonTotal = 0
} = {}) {
  const base = Number(baselineTotalScore || 320);
  const target = Math.max(base, Number(currentTargetScore || 400));
  const gap = target - base;
  const isPart = studyMode === 'part_time';
  const safeDays = Number(effectiveStudyDays || 0) > 0
    ? Math.trunc(Number(effectiveStudyDays))
    : (isPart ? 32 : 142);
  const safeLessons = isPart ? 0 : Math.max(0, Math.min(450, Math.trunc(Number(offlineLessonTotal || 0))));

  const accFactor = avgAccuracy === null || avgAccuracy === undefined
    ? 0.65
    : Math.max(0.2, Math.min(1.05, (Number(avgAccuracy) - 0.35) / 0.55));
  const progressFactor = Math.max(0.2, Math.min(1, Number(progressPct || 0) / 100));
  const neededForTarget = Math.max(40, Math.min(240, Math.round(gap * 1.1)));

  function evalRangeForLessons(lessonsCount) {
    const sLessons = isPart ? 0 : Math.max(0, Math.min(450, Math.trunc(Number(lessonsCount || 0))));
    const maxGain = isPart
      ? Math.round(safeDays * 1.6)
      : Math.round(safeDays * 1.15 + Math.min(240, sLessons) * 0.45);
    const effGap = Math.min(gap, maxGain);

    let lessonBoost = 0.92;
    if (!isPart) {
      if (sLessons >= neededForTarget) {
        lessonBoost = 1.20;
      } else if (neededForTarget <= 60) {
        lessonBoost = 0.90 + 0.30 * (sLessons / Math.max(1, neededForTarget));
      } else if (sLessons <= 60) {
        lessonBoost = 0.90 + 0.06 * (sLessons / 60);
      } else {
        lessonBoost = 0.96 + 0.24 * Math.min(1, (sLessons - 60) / Math.max(1, neededForTarget - 60));
      }
    }

    let low = Math.round(base);
    let high = Math.round(base);
    if (effGap > 0) {
      const rawLow = Math.round(base + effGap * (0.56 + 0.30 * progressFactor) * (0.76 + 0.24 * accFactor) * lessonBoost);
      const rawHigh = Math.round(base + effGap * (0.86 + 0.14 * progressFactor) * (0.84 + 0.16 * accFactor) * lessonBoost);
      const highCap = maxGain < gap ? Math.round(base + maxGain) : Math.round(target + 8);
      low = Math.max(Math.round(base), Math.min(highCap, Math.round(target), rawLow));
      high = Math.min(highCap, Math.max(low + Math.min(15, Math.max(5, Math.round(effGap * 0.25))), rawHigh));
    }
    return { low, high, maxGain };
  }

  const current = evalRangeForLessons(safeLessons);
  const targetRounded = Math.round(target);
  const capacityShortfall = Math.max(0, Math.round(gap - current.maxGain));
  let capacityWarning = '';
  if (capacityShortfall > 0 && current.high < targetRounded) {
    if (isPart) {
      capacityWarning = `走读课时不足，建议切换全脱产或增加面授课次以冲刺 ${targetRounded} 分`;
    } else {
      capacityWarning = `当前周期/面授课次偏紧，建议增加 1 对 1 课次或延长备考天数以冲刺 ${targetRounded} 分`;
    }
  }

  const scoreGapToTarget = Math.max(0, targetRounded - current.high);
  const isTargetCovered = current.high >= targetRounded;
  let recommendedLessons = safeLessons;
  if (!isPart && !isTargetCovered) {
    const maxFeasibleLessons = Math.min(450, Math.max(safeLessons, safeDays * 2));
    const startCand = Math.max(safeLessons + 5, Math.ceil((safeLessons + 1) / 5) * 5);
    let found = null;
    for (let cand = startCand; cand <= maxFeasibleLessons; cand += 5) {
      if (evalRangeForLessons(cand).high >= targetRounded) {
        found = cand;
        break;
      }
    }
    if (found === null && evalRangeForLessons(maxFeasibleLessons).high >= targetRounded) {
      found = maxFeasibleLessons;
    }
    recommendedLessons = found !== null ? found : maxFeasibleLessons;
  }

  let targetGuidance = '';
  if (isPart && !isTargetCovered) {
    targetGuidance = `走读课时不足，建议切换全脱产或增加面授课次以冲刺 ${targetRounded} 分`;
  } else if (!isPart && !isTargetCovered) {
    targetGuidance = `当前 ${safeLessons} 节课次预计达 ${current.low}~${current.high} 分，距 ${targetRounded} 分目标还差约 ${scoreGapToTarget} 分，建议增配至 ${recommendedLessons} 节 1 对 1`;
  } else {
    targetGuidance = `当前排期与课次配置已覆盖 ${targetRounded} 分冲刺目标`;
  }

  return {
    projectedLow: current.low,
    projectedHigh: current.high,
    maxAchievableGain: current.maxGain,
    capacityShortfall,
    capacityWarning,
    scoreGapToTarget,
    recommendedLessons,
    isTargetCovered,
    targetGuidance
  };
}

export function sanitizeInlineSvg(rawSvg) {
  const s = String(rawSvg || '').trim();
  if (!s) return '';
  const match = s.match(/<svg[\s\S]*?<\/svg>/i);
  if (!match) return '';
  return match[0]
    .replace(/<script[\s\S]*?<\/script>/gi, '')
    .replace(/\son[a-z]+\s*=\s*(['"])[\s\S]*?\1/gi, '');
}

export function extractMathDiagramSvg(row) {
  const direct = sanitizeInlineSvg(row?.diagram_svg);
  if (direct) return direct;
  if (row?.math_study_json && typeof row.math_study_json === 'string' && row.math_study_json.length > 20) {
    try {
      const parsed = JSON.parse(row.math_study_json);
      const nested = parsed?.dim5_standardSolution?.diagramSvg || parsed?.diagramSvg || '';
      return sanitizeInlineSvg(nested);
    } catch (_) {}
  }
  return '';
}

export async function loadQuestionPoolsForSubjects(db, subjects = []) {
  const cleanSubjects = [...new Set(subjects.filter(k => SUBJECT_LABELS[k]))];
  const pools = {};

  const querySubject = async (subj) => {
    const res = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank
       WHERE stage = 'senior' AND subject_key = ?
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       ORDER BY CASE WHEN subject_key = 'math' AND length(COALESCE(math_study_json,'')) > 100 THEN 0 ELSE 1 END,
                CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END,
                q_id
       LIMIT 600`
    ).bind(subj).all().catch(() => ({ results: [] }));
    pools[subj] = (res?.results || [])
      .filter(r => isArtSprintQuestionUsable(r))
      .map(r => ({
        qId: r.q_id,
        manualNodeId: r.manual_node_id || '',
        difficulty: r.difficulty || '中等',
        questionType: r.question_type || '选择'
      }));
  };

  await Promise.all([
    ...cleanSubjects.map(querySubject),
    (async () => {
      const res = await db.prepare(
        `SELECT item_id, subject_key, category, difficulty_tier, manual_node_id, priority_weight
         FROM art_recitation_bank
         WHERE subject_key IN ('cn', 'en')
         ORDER BY priority_weight DESC, item_id
         LIMIT 900`
      ).all().catch(() => ({ results: [] }));
      const cnList = [];
      const enList = [];
      for (const r of (res?.results || [])) {
        const entry = {
          qId: `recit:${r.item_id}`,
          manualNodeId: r.manual_node_id || '',
          difficulty: r.difficulty_tier === '拔高' ? '压轴' : (r.difficulty_tier || '基础'),
          category: r.category || '',
          questionType: '微练背诵'
        };
        if (r.subject_key === 'cn') cnList.push(entry);
        else if (r.subject_key === 'en') enList.push(entry);
      }
      pools.cn_micro = cnList;
      pools.en_micro = enList;
    })()
  ]);

  return pools;
}

function buildMathNineDimensionDigest(study) {
  const d1 = study.dim1_prerequisites;
  const d2 = study.dim2_decoding;
  const d3 = study.dim3_motherModel;
  const d4 = study.dim4_multiSolution;
  const d5 = study.dim5_standardSolution;
  const d6 = study.dim6_trapsAndChecks;
  const d7 = study.dim7_literacyAndTrend;
  const d8 = study.dim8_graphAndVariants;
  const d9 = study.dim9_masterNote;
  if (![d1,d2,d3,d4,d5,d6,d7,d8,d9].every(value => value && typeof value === 'object')) return null;

  const text = value => typeof value === 'string' ? value.trim() : '';
  const join = (values, separator = '\n') => Array.isArray(values) ? values.map(text).filter(Boolean).join(separator) : '';
  const labeled = (label, value) => text(value) ? `${label} · ${text(value)}` : '';
  const each = (values, format) => Array.isArray(values) ? values.filter(Boolean).map(format) : [];
  const warmup = d1.warmupQuestion || {};
  const standard = d4.standardMethod || {};
  const shortcut = d4.shortcutMethod || {};
  const variant = d8.variantQuestion || {};
  const textbookRef = text(d1.textbookRef);
  const primary = join([study.primaryNode?.chapterTitle, study.primaryNode?.nodeTitle], ' · ');

  const dimensions = [
    ['考点定位与零基础公式推导', [
      labeled('考点定位', primary), labeled('教材页码', textbookRef),
      ...each(d1.formulas, formula => typeof formula === 'string' ? formula : join([
        join([formula.name, formula.formula], ' · '), labeled('含义', formula.meaning), labeled('适用条件', formula.whenToUse)
      ])),
      ...each(d1.derivations, derivation => join([derivation.title, derivation.explanation])),
      warmup.stem && join([warmup.title || '基础热身练习', warmup.stem, labeled('参考解答', warmup.answer)])
    ]],
    ['审题破题与条件翻译', [
      ...each(d2.items, item => join([
        join([item.type, item.cue], ' · '), labeled('条件翻译', item.translation), labeled('破题动作', item.reflex)
      ])), labeled('目标翻译', d2.goalTranslation)
    ]],
    ['核心母题模型与识别特征', [
      labeled('核心模型', d3.modelName), labeled('识别特征', join(d3.recognitionFeatures || [], '、')), labeled('通法口诀', d3.mnemonic)
    ]],
    ['一题多解与适用边界', [
      standard.coreIdea && join([standard.title || '常规通法', standard.coreIdea, labeled('适用场景', standard.applicableScene)]),
      shortcut.fastPath && join([shortcut.title || '巧解', labeled('入手依据', shortcut.geometricInsight), shortcut.fastPath, labeled('边界提醒', shortcut.boundaryWarning)])
    ]],
    ['规范分步解答与采分点', [
      d5.totalScore, labeled('图示说明', d5.diagramCaption), labeled('图例', join(each(d5.legend, item => item.label), '、')),
      ...each(d5.steps, (step, index) => join([
        join([step.partLabel || `第${index + 1}步`, step.stepTitle, step.scoreTag], ' · '),
        step.content, labeled('采分点', step.scoringPoint)
      ]))
    ]],
    ['易错预警与考场自检', [
      ...each(d6.traps, trap => typeof trap === 'string' ? trap
        : join([trap.trapTitle, labeled('易错原因', trap.wrongReason), labeled('自检动作', trap.selfCheckAction)])),
      labeled('自检口诀', d6.examChecklistMnemonic)
    ]],
    ['数学素养与训练重点', [
      ...each(d7.coreLiteracies, item => typeof item === 'string' ? item : join([item.name, item.manifest], ' · ')), d7.gaokaoTrend
    ]],
    ['考点关联与同源变式迁移', [
      ...each(d8.relatedNodes, node => join([node.relationType, node.chapterTitle, node.nodeTitle, node.reason], ' · ')),
      variant.sourceNote, labeled('同源变式题', variant.stem), labeled('破题提示', variant.hint), labeled('参考解答', variant.answer)
    ]],
    ['老师微笔记', [
      d9.noteTitle, labeled('核心模型', d9.coreModel), labeled('黄金公式', d9.goldenFormulas), labeled('避坑口诀', d9.pitfallMnemonic),
      ![text(d9.coreModel), text(d9.goldenFormulas), text(d9.pitfallMnemonic)].includes(text(d9.noteMarkdown)) ? d9.noteMarkdown : ''
    ]]
  ];
  const sections = dimensions.map(([label, parts], index) => ({
    dimension: index + 1, heading: `第${index + 1}维 ${label}`, body: join(parts), ...(index === 8 ? { isMasterNote: true } : {})
  }));
  return sections.every(section => section.body) ? { kind: 'math_9dim', badge: '九维解析', textbookRef, sections } : null;
}

export function buildDeepStudyDigest(row) {
  if (!row) return null;
  const structuredStudy = buildJuniorStudyDigest(row) || buildSeniorPhysicsStudyDigest(row);
  if (structuredStudy) return structuredStudy;
  const chinese = buildChineseStudyDigest(row);
  if (chinese) return chinese;
  const sections = [];

  if (row.math_study_json && String(row.math_study_json).trim().length > 10) {
    try {
      const m = normalizeJuniorRelatedKnowledge(JSON.parse(row.math_study_json),row.manual_node_id);
      if (m && typeof m === 'object') {
        const nineDimensions = buildMathNineDimensionDigest(m);
        const practical = isJuniorMathQuestion({ ...row, mathStudy: m })
          ? buildJuniorMathPractical({ ...row, mathStudy: m })
          : null;
        if (nineDimensions) return practical ? { ...nineDimensions, practical } : nineDimensions;
        const d1 = m.dim1_prerequisites || {};
        const d2 = m.dim2_decoding || m.dim1_decoding || {};
        const d3 = m.dim3_motherModel || m.dim2_motherModel || {};
        const d4 = m.dim4_multiSolution || m.dim3_multiSolution || {};
        const d5 = m.dim5_standardSolution || m.dim4_standardSolution || {};
        const d6 = m.dim6_trapsAndChecks || m.dim5_trapsAndChecks || {};
        const d8 = m.dim8_graphAndVariants || m.dim7_graphAndVariants || {};
        const d9 = m.dim9_masterNote || {};

        const d1Parts = [];
        if (d1.textbookRef) d1Parts.push(`📚 教材溯源：${String(d1.textbookRef).trim()}`);
        if (Array.isArray(d1.formulas) && d1.formulas.length) {
          const fLines = d1.formulas.slice(0, 4).map(f => {
            if (!f || typeof f !== 'object') return '';
            const head = [f.name || f.title, f.formula || f.expr].map(x => String(x || '').trim()).filter(Boolean).join('：');
            const tail = [
              f.meaning ? `含义：${String(f.meaning).trim()}` : '',
              (f.whenToUse || f.trigger) ? `何时用：${String(f.whenToUse || f.trigger).trim()}` : ''
            ].filter(Boolean).join('；');
            return [head, tail].filter(Boolean).join('（') + (head && tail ? '）' : '');
          }).filter(Boolean);
          if (fLines.length) d1Parts.push(...fLines);
        }
        if (m.subject === 'junior_math') {
          for (const derivation of d1.derivations || []) {
            if (derivation.explanation) d1Parts.push(`${derivation.title || '公式推导'}\n${derivation.explanation}`);
          }
          const warmup = d1.warmupQuestion;
          if (warmup?.stem && warmup.answer) d1Parts.push(`热身练习\n${warmup.stem}\n${warmup.answer}`);
        }
        if (d1Parts.length) {
          sections.push({
            heading: '第1维 前置基石与课本溯源',
            body: d1Parts.join('\n')
          });
        }

        const d2Lines = Array.isArray(d2.items)
          ? d2.items.map(it => {
              if (!it || typeof it !== 'object') return '';
              return [
                it.cue ? `题眼【${String(it.cue).trim()}】` : '',
                it.translation ? `翻译：${String(it.translation).trim()}` : '',
                it.reflex ? `条件反射：${String(it.reflex).trim()}` : ''
              ].filter(Boolean).join(' ｜ ');
            }).filter(Boolean)
          : [];
        const d23Parts = [
          ...d2Lines,
          d2.goalTranslation ? `目标翻译：${String(d2.goalTranslation).trim()}` : '',
          d3.modelName ? `母模：${String(d3.modelName).trim()}` : '',
          Array.isArray(d3.recognitionFeatures) && d3.recognitionFeatures.length
            ? `识别特征：${d3.recognitionFeatures.map(x => String(x || '').trim()).filter(Boolean).join('；')}`
            : '',
          d3.mnemonic ? `通法口诀：${String(d3.mnemonic).trim()}` : ''
        ].filter(Boolean);
        if (d23Parts.length) {
          sections.push({
            heading: '第2~3维 审题破译与核心母模',
            body: d23Parts.join('\n')
          });
        }

        const stepTxt = Array.isArray(d5.steps)
          ? d5.steps.slice(0, 6).map((st, idx) => {
              if (!st || typeof st !== 'object') return '';
              const label = String(st.partLabel || st.part || '').trim();
              const title = String(st.stepTitle || st.title || st.action || '').trim();
              const score = String(st.scoreTag || st.score || '').trim();
              const body = String(st.content || st.detail || st.body || '').trim();
              const head = [label, title || (!body ? `Step ${idx + 1}` : ''), score ? `(${score})` : ''].filter(Boolean).join(' ');
              return [head ? `Step ${idx + 1} ${head}` : '', body].filter(Boolean).join('：');
            }).filter(Boolean).join('\n')
          : '';
        const d45Parts = [
          d4.standardMethod?.coreIdea ? `常规通法：${String(d4.standardMethod.coreIdea).trim()}` : '',
          d4.shortcutMethod?.fastPath ? `二级秒杀/巧解：${String(d4.shortcutMethod.fastPath).trim()}` : '',
          stepTxt
        ].filter(Boolean);
        if (d45Parts.length) {
          sections.push({
            heading: '第4~5维 解法通途与采分步骤',
            body: d45Parts.join('\n')
          });
        }

        const trapLines = Array.isArray(d6.traps)
          ? d6.traps.map((t, ti) => {
              if (typeof t === 'string') return t.trim();
              if (!t || typeof t !== 'object') return '';
              const tTitle = String(t.trapTitle || t.trap || t.title || '').trim();
              const tReason = String(t.wrongReason || t.reason || '').trim();
              const tFix = String(t.selfCheckAction || t.avoid || t.fix || '').trim();
              return [
                tTitle ? `🚧 陷阱${ti + 1}：${tTitle}` : '',
                tReason ? `失分机制：${tReason}` : '',
                tFix ? `避坑自检：${tFix}` : ''
              ].filter(Boolean).join(' ｜ ');
            }).filter(Boolean)
          : [];
        const d6Parts = [
          ...trapLines,
          d6.examChecklistMnemonic ? `🛡️ 考场自检口诀：${String(d6.examChecklistMnemonic).trim()}` : ''
        ].filter(Boolean);
        if (d6Parts.length) {
          sections.push({
            heading: '第6维 易错预警与避坑指南',
            body: d6Parts.join('\n')
          });
        }
        if (m.subject === 'junior_math') {
          const literacy = m.dim7_literacyAndTrend || {};
          const lines = (literacy.coreLiteracies || []).map(item => [item.name, item.manifest].filter(Boolean).join(' · '));
          if (literacy.gaokaoTrend) lines.push(literacy.gaokaoTrend);
          if (lines.length) sections.push({ heading: '第7维 数学素养与训练重点', body: lines.join('\n') });
        }

        const d8Parts = [];
        if (Array.isArray(d8.relatedNodes) && d8.relatedNodes.length) {
          const rnText = d8.relatedNodes.map(rn => {
            if (!rn || typeof rn !== 'object') return '';
            const rel = String(rn.relationType || rn.relation || '关联').trim();
            const ttl = [rn.chapterTitle, rn.nodeTitle || rn.title].map(x => String(x || '').trim()).filter(Boolean).join(' · ');
            return [rel ? `[${rel}]` : '', ttl].filter(Boolean).join(' ');
          }).filter(Boolean).join('；');
          if (rnText) d8Parts.push(`🕸️ 关联考点节点：${rnText}`);
        }
        const vq = d8.variantQuestion && typeof d8.variantQuestion === 'object' ? d8.variantQuestion : null;
        if (vq && (vq.stem || vq.answer)) {
          const vqText = [
            vq.stem ? `🧬 同源变式题：${String(vq.stem).trim()}` : '',
            vq.hint ? `💡 破题提示：${String(vq.hint).trim()}` : '',
            vq.answer ? `📝 参考答案：${String(vq.answer).trim()}` : ''
          ].filter(Boolean).join('\n');
          if (vqText) d8Parts.push(vqText);
        }
        if (d8Parts.length) {
          sections.push({
            heading: '第8维 知识图谱关联与同源变式题',
            body: d8Parts.join('\n')
          });
        }

        const d9Parts = [
          d9.noteTitle ? `📒 专题精华：${String(d9.noteTitle).trim()}` : '',
          d9.coreModel ? `核心模型：${String(d9.coreModel).trim()}` : '',
          d9.goldenFormulas ? `黄金公式/通法：${String(d9.goldenFormulas).trim()}` : '',
          d9.pitfallMnemonic ? `考场避坑口诀：${String(d9.pitfallMnemonic).trim()}` : '',
          !d9.coreModel && !d9.goldenFormulas && d9.noteMarkdown ? String(d9.noteMarkdown).trim() : ''
        ].filter(Boolean);
        if (d9Parts.length) {
          sections.push({
            heading: m.subject === 'junior_math' ? '第9维 老师微笔记' : '第9维 名师微笔记',
            body: d9Parts.join('\n'),
            isMasterNote: true
          });
        }

        if (sections.length) return practical ? { badge: '9维数学深度讲义', sections, practical } : { badge: '9维数学深度讲义', sections };
      }
    } catch (_) {}
  }

  if (row.en_study_json && String(row.en_study_json).trim().length > 10) {
    try {
      const e = JSON.parse(row.en_study_json);
      if (e && typeof e === 'object') {
        if (e.deepAnalysis) sections.push({ heading: '命题拆解与考点剖析', body: String(e.deepAnalysis).slice(0, 420) });
        if (Array.isArray(e.vocabHandout) && e.vocabHandout.length) {
          const vTxt = e.vocabHandout.slice(0, 6).map(v => {
            if (!v || typeof v !== 'object') return '';
            return [String(v.word || '').trim(), String(v.phoneticPosMeaning || v.meaning || '').trim()].filter(Boolean).join('：');
          }).filter(Boolean).join('； ');
          if (vTxt) sections.push({ heading: '高频词汇与派生讲义', body: vTxt });
        }
        if (e.translation) sections.push({ heading: '参考译文摘录', body: String(e.translation).slice(0, 300) });
        const enPractical = buildEnglishPracticalDigest(e, row);
        if (sections.length || enPractical) return { badge: '英语深度精讲', sections, ...(enPractical ? { enPractical } : {}) };
      }
    } catch (_) {}
  }

  if (row.hist_study_json && String(row.hist_study_json).trim().length > 10) {
    try {
      const h = JSON.parse(row.hist_study_json);
      if (h && typeof h === 'object') {
        const ts = h.thinkingSteps || h.thinking_steps || {};
        const stepLines = [ts.step1Clues, ts.step2Era, ts.step3Options].map(x => String(x || '').trim()).filter(Boolean);
        if (stepLines.length) {
          sections.push({ heading: '三步破题思维链', body: stepLines.join('\n') });
        }
        const ov = h.coreOverview || h.core_overview || {};
        const ovLines = [ov.background, ov.measures, ov.impact].map(x => String(x || '').trim()).filter(Boolean);
        if (ovLines.length) {
          sections.push({ heading: '核心史实主线与历史影响', body: ovLines.join('； ') });
        }
        if (sections.length) return { badge: '5维历史解析', sections };
      }
    } catch (_) {}
  }

  if (row.politics_study_json && String(row.politics_study_json).trim().length > 10) {
    try {
      const p = JSON.parse(row.politics_study_json);
      if (p && typeof p === 'object') {
        const pb = p.problemBreaking || p.problem_breaking || {};
        const pbLines = [pb.module, pb.coreSubject, pb.materialClues].map(x => String(x || '').trim()).filter(Boolean);
        if (pbLines.length) {
          sections.push({ heading: '审设问与主体定位', body: pbLines.join(' ｜ ') });
        }
        const dd = p.deepDerivation || p.deep_derivation || {};
        if (Array.isArray(dd.scoringPoints) && dd.scoringPoints.length) {
          const spTxt = dd.scoringPoints.slice(0, 4).map(sp => {
            if (!sp || typeof sp !== 'object') return '';
            return [String(sp.pointTitle || '').trim(), String(sp.pointContent || sp.detail || '').trim()].filter(Boolean).join('：');
          }).filter(Boolean).join('\n');
          if (spTxt) sections.push({ heading: '主观题采分点与时政模板', body: spTxt });
        }
        if (sections.length) return { badge: '政治采分点精讲', sections };
      }
    } catch (_) {}
  }

  return null;
}

export async function hydrateTaskQuestions(db, questionIds = [], coreMotherQIds = [], { includeDeepStudy = false } = {}) {
  const cleanIds = [...new Set(questionIds.map(String).filter(Boolean))];
  if (!cleanIds.length) return [];

  const bankIds = cleanIds.filter(id => !id.startsWith('recit:'));
  const recitIds = cleanIds.filter(id => id.startsWith('recit:')).map(id => id.slice(6));
  const itemMap = new Map();
  const coreSet = new Set(coreMotherQIds);

  const deepCols = includeDeepStudy ? ', en_study_json, hist_study_json, politics_study_json, cn_study_json, junior_study_json' : '';

  // 分片批查询，严守 Cloudflare D1 单条 SQL 最大 100 绑定参数上限（支持 40~60 题单日完整任务包）
  for (let i = 0; i < bankIds.length; i += 40) {
    const chunk = bankIds.slice(i, i + 40);
    const placeholders = chunk.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              diagram_svg, math_study_json${deepCols}
       FROM question_bank
       WHERE q_id IN (${placeholders})`
    ).bind(...chunk).all().catch(() => ({ results: [] }));

    for (const raw of (res?.results || [])) {
      const r=reviewedBankQuestion(raw);
      let options = [];
      try {
        const p = JSON.parse(r.options_json || '[]');
        if (Array.isArray(p)) options = p;
      } catch (_) {}
      const node = r.manual_node_id ? findManualNodeById(r.manual_node_id) : null;
      const diagramSvg = extractMathDiagramSvg(r);
      itemMap.set(r.q_id, {
        qId: r.q_id,
        itemKind: 'question',
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        manualNodeId: r.manual_node_id || '',
        manualNodeTitle: node ? `${node.chapterTitle ? node.chapterTitle + ' · ' : ''}${node.title}` : '',
        difficulty: r.difficulty || '中等',
        questionType: r.question_type || '解答',
        stem: r.stem_text || '',
        options,
        answer: r.answer_text || '',
        analysis: String(r.analysis_text || '').slice(0, includeDeepStudy ? 2000 : 1200),
        diagramSvg,
        deepStudy: includeDeepStudy ? buildDeepStudyDigest(r) : null,
        isCoreMother: coreSet.has(r.q_id)
      });
    }
  }

  for (let i = 0; i < recitIds.length; i += 40) {
    const chunk = recitIds.slice(i, i + 40);
    const placeholders = chunk.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT item_id, subject_key, category, title, prompt_text, content_text,
              memory_tip, difficulty_tier, manual_node_id
       FROM art_recitation_bank
       WHERE item_id IN (${placeholders})`
    ).bind(...chunk).all().catch(() => ({ results: [] }));

    for (const r of (res?.results || [])) {
      const fullId = `recit:${r.item_id}`;
      itemMap.set(fullId, {
        qId: fullId,
        itemKind: 'recitation_drill',
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        manualNodeId: r.manual_node_id || '',
        manualNodeTitle: r.category || '必背过关微练',
        difficulty: r.difficulty_tier || '基础',
        questionType: r.category || '背诵默写卡',
        stem: `【${r.category} · ${r.title}】${r.prompt_text || '请独立默写核心内容及易错要点：'}`,
        options: [],
        answer: r.content_text || '',
        analysis: r.memory_tip ? `点拨与避坑：${r.memory_tip}` : '',
        diagramSvg: '',
        deepStudy: null,
        isCoreMother: coreSet.has(fullId)
      });
    }
  }

  return cleanIds.map(id => itemMap.get(id)).filter(Boolean);
}

export async function buildRemedyPack(db, { wrongQuestions = [], profile = null } = {}) {
  const weakNodes = [];
  const weakNodeSet = new Set();
  const weakSubjects = new Set();
  const wrongIdsSet = new Set();

  for (const w of wrongQuestions) {
    wrongIdsSet.add(w.qId);
    if (w.subjectKey) weakSubjects.add(w.subjectKey);
    if (w.manualNodeId && !weakNodeSet.has(w.manualNodeId)) {
      weakNodeSet.add(w.manualNodeId);
      const node = findManualNodeById(w.manualNodeId);
      weakNodes.push({
        nodeId: w.manualNodeId,
        title: node ? `${node.chapterTitle ? node.chapterTitle + ' · ' : ''}${node.title}` : (w.manualNodeTitle || w.manualNodeId),
        subjectKey: w.subjectKey,
        subjectLabel: SUBJECT_LABELS[w.subjectKey] || w.subjectKey
      });
    }
  }

  const practiceQIds = [];
  const practicePreviews = [];
  if (weakNodes.length) {
    const ph = weakNodes.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, difficulty, question_type, stem_text
       FROM question_bank
       WHERE stage = 'senior' AND manual_node_id IN (${ph})
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       ORDER BY CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END, q_id
       LIMIT 16`
    ).bind(...weakNodes.map(n => n.nodeId)).all().catch(() => ({ results: [] }));
    for (const r of (res?.results || [])) {
      if (!wrongIdsSet.has(r.q_id) && practiceQIds.length < 5) {
        practiceQIds.push(r.q_id);
        practicePreviews.push({
          qId: r.q_id,
          subjectKey: r.subject_key,
          subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
          difficulty: r.difficulty,
          stemSnippet: String(r.stem_text || '').replace(/\s+/g, ' ').slice(0, 72)
        });
      }
    }
  }

  if (practiceQIds.length < 4 && weakSubjects.size) {
    const subjArr = [...weakSubjects];
    const ph = subjArr.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, difficulty, question_type, stem_text
       FROM question_bank
       WHERE stage = 'senior' AND subject_key IN (${ph}) AND difficulty = '基础'
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       LIMIT 16`
    ).bind(...subjArr).all().catch(() => ({ results: [] }));
    for (const r of (res?.results || [])) {
      if (!wrongIdsSet.has(r.q_id) && !practiceQIds.includes(r.q_id) && practiceQIds.length < 5) {
        practiceQIds.push(r.q_id);
        practicePreviews.push({
          qId: r.q_id,
          subjectKey: r.subject_key,
          subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
          difficulty: r.difficulty,
          stemSnippet: String(r.stem_text || '').replace(/\s+/g, ' ').slice(0, 72)
        });
      }
    }
  }

  const recitCards = [];
  if (weakSubjects.size) {
    const subjArr = [...weakSubjects].filter(s => s !== 'math');
    if (subjArr.length) {
      const ph = subjArr.map(() => '?').join(',');
      const recRes = await db.prepare(
        `SELECT item_id, subject_key, category, title, content_text, memory_tip
         FROM art_recitation_bank
         WHERE subject_key IN (${ph})
         ORDER BY priority_weight DESC, item_id
         LIMIT 4`
      ).bind(...subjArr).all().catch(() => ({ results: [] }));
      for (const r of (recRes?.results || [])) {
        recitCards.push({
          itemId: r.item_id,
          subjectKey: r.subject_key,
          subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
          category: r.category,
          title: r.title,
          contentText: String(r.content_text || '').slice(0, 140),
          memoryTip: r.memory_tip || ''
        });
        if (!practiceQIds.includes(`recit:${r.item_id}`) && practiceQIds.length < 5) {
          practiceQIds.push(`recit:${r.item_id}`);
        }
      }
    }
  }

  const weakLabel = weakNodes.length
    ? weakNodes.map(n => n.title).slice(0, 3).join('、')
    : [...weakSubjects].map(s => SUBJECT_LABELS[s] || s).join('、');

  return {
    packTitle: `《薄弱补救包》${weakLabel ? ' · ' + weakLabel : ''}`,
    weakSubjects: [...weakSubjects],
    weakNodes,
    remedyQuestionIds: practiceQIds,
    practicePreviews,
    recitationTips: recitCards,
    advice: profile?.baseline_tier === '300' || profile?.baseline_tier === '350'
      ? '请先由老师在面授前调取卡壳记录破坎讲解，随后完成系统自动派发的【讲后二次靶向消灯包】，全部做对即彻底消灯。'
      : '请针对失分考点完成同类变式复测，确保核心母题链路无断档后继续推进主线日历。'
  };
}

export async function recalculateProfileMetrics(db, profileId) {
  const profile = await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
  if (!profile) return null;

  const taskStats = await db.prepare(
    `SELECT
       COUNT(*) AS total_tasks,
       SUM(CASE WHEN task_kind IN ('study','remedy') THEN 1 ELSE 0 END) AS study_tasks,
       SUM(CASE WHEN task_kind IN ('study','remedy') AND status = 'graded' THEN 1 ELSE 0 END) AS graded_study_tasks,
       AVG(CASE WHEN status = 'graded' AND accuracy_rate IS NOT NULL THEN accuracy_rate END) AS avg_acc
     FROM art_daily_tasks
     WHERE profile_id = ?`
  ).bind(profileId).first();

  const studyTotal = Math.max(1, Number(taskStats?.study_tasks || 1));
  const gradedCount = Number(taskStats?.graded_study_tasks || 0);
  const progressPct = Number(Math.min(100, (gradedCount / studyTotal) * 100).toFixed(2));
  const avgAccuracy = taskStats?.avg_acc !== null && taskStats?.avg_acc !== undefined
    ? Number(taskStats.avg_acc)
    : null;

  const { projectedLow, projectedHigh } = computeProjectedScoreRange({
    baselineTotalScore: profile.baseline_total_score,
    currentTargetScore: profile.current_target_score,
    progressPct,
    avgAccuracy,
    studyMode: profile.study_mode || 'full_time',
    effectiveStudyDays: studyTotal,
    offlineLessonTotal: profile.offline_lesson_total || 0
  });

  await db.prepare(
    `UPDATE art_student_profiles
     SET progress_pct = ?, projected_score_low = ?, projected_score_high = ?,
         phase_mode = CASE WHEN ? >= 100 THEN 'external_mock' ELSE phase_mode END,
         updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(progressPct, projectedLow, projectedHigh, progressPct, profileId).run();

  return await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileId).first();
}

export async function applyRedLightDecisionInD1(db, { profile, task, choice, progressAdjustment }) {
  const decision = evaluateDailyGrading({
    questionIds: safeParseJsonArray(task.question_ids_json),
    coreMotherQIds: safeParseJsonArray(task.core_mother_q_ids_json),
    wrongQIds: safeParseJsonArray(task.wrong_q_ids_json),
    currentTargetScore: profile.current_target_score,
    baselineTotalScore: profile.baseline_total_score
  });

  let remedyPack = {};
  try { remedyPack = JSON.parse(task.remedy_pack_json || '{}'); } catch (_) {}
  if (progressAdjustment) remedyPack = progressAdjustment.remedyPack || {};

  if (choice === 'extend_days') {
    const deltaDays = progressAdjustment?.deltaDays || Math.max(1, Number(decision.optionA.deltaDays || 1));
    const futureRes = await db.prepare(
      `SELECT task_id, day_index, task_date
       FROM art_daily_tasks
       WHERE profile_id = ? AND day_index > ?
       ORDER BY day_index DESC`
    ).bind(profile.profile_id, task.day_index).all();
    const futureRows = futureRes?.results || [];

    if (futureRows.length) {
      const shiftTmp = futureRows.map(r =>
        db.prepare(`UPDATE art_daily_tasks SET day_index = ? WHERE task_id = ?`).bind(Number(r.day_index) + 10000, r.task_id)
      );
      for (let i = 0; i < shiftTmp.length; i += 35) {
        await db.batch(shiftTmp.slice(i, i + 35));
      }
      const shiftFinal = futureRows.map(r =>
        db.prepare(
          `UPDATE art_daily_tasks SET day_index = ?, task_date = ?, updated_at = datetime('now') WHERE task_id = ?`
        ).bind(Number(r.day_index) + deltaDays, addDaysIso(r.task_date, deltaDays), r.task_id)
      );
      for (let i = 0; i < shiftFinal.length; i += 35) {
        await db.batch(shiftFinal.slice(i, i + 35));
      }
    }

    const remedyQIds = Array.isArray(remedyPack.remedyQuestionIds) && remedyPack.remedyQuestionIds.length
      ? remedyPack.remedyQuestionIds
      : safeParseJsonArray(task.wrong_q_ids_json).slice(0, 5);
    const remedySubjects = Array.isArray(remedyPack.weakSubjects) && remedyPack.weakSubjects.length
      ? remedyPack.weakSubjects
      : safeParseJsonArray(task.subject_keys_json);
    const remedyNodes = Array.isArray(remedyPack.weakNodes) ? remedyPack.weakNodes.map(n => n.nodeId).filter(Boolean) : [];

    const insertStmts = [];
    for (let k = 1; k <= deltaDays; k++) {
      const sliceSize = Math.ceil(remedyQIds.length / deltaDays);
      const dayQIds = remedyQIds.slice((k - 1) * sliceSize, k * sliceSize);
      const finalQIds = dayQIds.length ? dayQIds : remedyQIds;
      const newDayIndex = Number(task.day_index) + k;
      const newDate = addDaysIso(task.task_date, k);
      const rest = progressAdjustment && Number(profile.monday_rest_enabled) === 1 &&
        new Date(`${newDate}T00:00:00Z`).getUTCDay() === 1;
      const schedule = !progressAdjustment ? [] : rest
        ? [{ slotId: 'rest', time: '08:30 - 21:30', type: 'rest', title: '周一休整', minutes: 0 }]
        : buildCustomFullTimeScheduleRows({ subjectKeys: remedySubjects, questionCount: finalQIds.length });
      insertStmts.push(
        db.prepare(
          `INSERT INTO art_daily_tasks (
            task_id, profile_id, day_index, task_date, task_kind,
            subject_keys_json, planned_nodes_json, question_ids_json, core_mother_q_ids_json,
            status, total_questions, remedy_pack_json, daily_schedule_json, saturation_pct
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, '[]', 'pending', ?, ?, ?, 92.5)`
        ).bind(
          `art_remedy_${crypto.randomUUID().slice(0, 12)}`,
          profile.profile_id,
          newDayIndex,
          newDate,
          rest ? 'rest_day' : 'remedy',
          JSON.stringify(rest ? [] : remedySubjects),
          JSON.stringify(rest ? [] : remedyNodes),
          JSON.stringify(rest ? [] : finalQIds),
          rest ? 0 : finalQIds.length,
          JSON.stringify(remedyPack),
          JSON.stringify(schedule)
        )
      );
    }
    if (insertStmts.length) await db.batch(insertStmts);

    const newEnd = addDaysIso(profile.end_date, deltaDays);
    await db.prepare(
      `UPDATE art_student_profiles
       SET extended_days = extended_days + ?, total_planned_days = total_planned_days + ?,
           end_date = ?, updated_at = datetime('now')
       WHERE profile_id = ?`
    ).bind(deltaDays, deltaDays, newEnd, profile.profile_id).run();

    await db.prepare(
      `UPDATE art_daily_tasks
       SET red_light_choice = 'extend_days', red_light_delta_days = ?, red_light_delta_score = 0,
           status = CASE WHEN ? THEN status ELSE 'graded' END, updated_at = datetime('now')
       WHERE task_id = ?`
    ).bind(deltaDays, Number(Boolean(progressAdjustment)), task.task_id).run();

    const updatedProfile = await recalculateProfileMetrics(db, profile.profile_id);
    return { choice: 'extend_days', deltaDays, deltaScore: 0, profile: updatedProfile };
  }

  const skippedPrev = safeParseJsonArray(profile.skipped_nodes_json);
  const weakNodeIds = Array.isArray(remedyPack.weakNodes) ? remedyPack.weakNodes.map(n => n.nodeId).filter(Boolean) : [];
  const mergedSkipped = [...new Set([...skippedPrev, ...weakNodeIds])];
  const skippedSet = new Set(weakNodeIds);

  if (skippedSet.size) {
    const pendingFuture = await db.prepare(
      `SELECT task_id, planned_nodes_json
       FROM art_daily_tasks
       WHERE profile_id = ? AND day_index > ? AND status = 'pending' AND task_kind = 'study'
       LIMIT 35`
    ).bind(profile.profile_id, task.day_index).all();
    const skipCleanupStmts = [];
    for (const row of (pendingFuture?.results || [])) {
      const pNodes = safeParseJsonArray(row.planned_nodes_json);
      if (pNodes.some(nid => skippedSet.has(nid))) {
        const cleanedNodes = pNodes.filter(nid => !skippedSet.has(nid));
        skipCleanupStmts.push(
          db.prepare(
            `UPDATE art_daily_tasks SET planned_nodes_json = ?, updated_at = datetime('now') WHERE task_id = ?`
          ).bind(JSON.stringify(cleanedNodes), row.task_id)
        );
      }
    }
    if (skipCleanupStmts.length) await db.batch(skipCleanupStmts);
  }

  const newTarget = progressAdjustment?.targetScore ?? decision.optionB.newTargetScore;
  const penalty = progressAdjustment ? Math.max(0, Number(profile.current_target_score) - newTarget) : decision.optionB.scorePenalty;
  await db.prepare(
    `UPDATE art_student_profiles
     SET current_target_score = ?, skipped_nodes_json = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(newTarget, JSON.stringify(mergedSkipped), profile.profile_id).run();

  await db.prepare(
    `UPDATE art_daily_tasks
     SET red_light_choice = 'lower_target', red_light_delta_days = 0, red_light_delta_score = ?,
           status = CASE WHEN ? THEN status ELSE 'graded' END, updated_at = datetime('now')
     WHERE task_id = ?`
  ).bind(-penalty, Number(Boolean(progressAdjustment)), task.task_id).run();

  const updatedProfile = await recalculateProfileMetrics(db, profile.profile_id);
  return { choice: 'lower_target', deltaDays: 0, deltaScore: -penalty, newTargetScore: newTarget, profile: updatedProfile };
}

export function safeParseJsonArray(raw) {
  if (Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

export function safeParseJsonObj(raw) {
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) return raw;
  try {
    const parsed = JSON.parse(raw || '{}');
    return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {};
  } catch (_) {
    return {};
  }
}

export function formatArtProfileRow(row) {
  if (!row) return null;
  const tierInfo = ART_TIER_CONFIG[row.baseline_tier] || classifyArtBaselineTier(row.baseline_total_score);
  const workloadBudget = safeParseJsonObj(row.workload_budget_json);
  return {
    profileId: row.profile_id,
    studentId: row.student_id || '',
    displayName: row.display_name,
    isDemo: Boolean(row.is_demo),
    province: row.province || '全国通用',
    subjectCombo: row.subject_combo || '政史地',
    baselineTotalScore: Number(row.baseline_total_score || 0),
    baselineTier: row.baseline_tier || tierInfo.tier,
    tierLabel: tierInfo.label,
    tierMix: tierInfo.mix,
    tierStrategyTip: tierInfo.strategyTip,
    subjectBaselines: safeParseJsonObj(row.subject_baselines_json),
    targetTotalScore: Number(row.target_total_score || 400),
    currentTargetScore: Number(row.current_target_score || 400),
    projectedScoreLow: Number(row.projected_score_low || row.baseline_total_score || 320),
    projectedScoreHigh: Number(row.projected_score_high || row.current_target_score || 400),
    studyMode: row.study_mode || 'full_time',
    startDate: row.start_date,
    endDate: row.end_date,
    totalPlannedDays: Number(row.total_planned_days || 100),
    extendedDays: Number(row.extended_days || 0),
    selectedSubjects: safeParseJsonArray(row.selected_subjects_json),
    daysPerWeek: Number(row.days_per_week || 6),
    difficultyMix: safeParseJsonObj(row.difficulty_mix_json),
    progressPct: Number(row.progress_pct || 0),
    phaseMode: row.phase_mode || 'curriculum_sprint',
    skippedNodes: safeParseJsonArray(row.skipped_nodes_json),
    planSummary: safeParseJsonObj(row.plan_summary_json),
    offlineLessonTotal: Number(row.offline_lesson_total || 0),
    offlineLessonHoursEach: Number(row.offline_lesson_hours_each || 2.0),
    netStudyHoursPerDay: Number(row.net_study_hours_per_day || 10.5),
    mondayRestEnabled: row.monday_rest_enabled === undefined ? true : Boolean(row.monday_rest_enabled),
    workloadBudget,
    questionDiagnosis: workloadBudget?.questionDiagnosis || workloadBudget?.strategyTable?.questionDiagnosis || null,
    nodeMastery: safeParseJsonObj(row.node_mastery_json),
    examStrategy: safeParseJsonObj(row.exam_strategy_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

export function formatArtTaskRow(row) {
  if (!row) return null;
  const dailySchedule = safeParseJsonArray(row.daily_schedule_json);
  const questionIds = safeParseJsonArray(row.question_ids_json);
  const wrongQIds = safeParseJsonArray(row.wrong_q_ids_json);
  const measured = row.accuracy_rate != null && questionIds.length > 0;
  const wrong = new Set(wrongQIds);
  return {
    taskId: row.task_id,
    profileId: row.profile_id,
    dayIndex: Number(row.day_index),
    taskDate: row.task_date,
    taskKind: row.task_kind || 'study',
    subjectKeys: safeParseJsonArray(row.subject_keys_json),
    plannedNodes: safeParseJsonArray(row.planned_nodes_json),
    questionIds,
    coreMotherQIds: safeParseJsonArray(row.core_mother_q_ids_json),
    printedAt: row.printed_at || null,
    status: row.status || 'pending',
    totalQuestions: Number(row.total_questions || 0),
    wrongQIds,
    accuracyRate: measured ? Number(row.accuracy_rate) : null,
    light: measured ? accuracyLight(questionIds.filter(id => !wrong.has(id)).length, questionIds.length) : 'gray',
    remediationRequired: Boolean(row.red_light_triggered),
    redLightTriggered: Boolean(row.red_light_triggered),
    redLightReason: row.red_light_reason || '',
    redLightChoice: row.red_light_choice || 'none',
    redLightDeltaDays: Number(row.red_light_delta_days || 0),
    redLightDeltaScore: Number(row.red_light_delta_score || 0),
    remedyPack: safeParseJsonObj(row.remedy_pack_json),
    offlineLessons: safeParseJsonArray(row.offline_lessons_json),
    dailySchedule,
    timeSummary: computeDailyTimeSummary(dailySchedule),
    saturationPct: Number(row.saturation_pct ?? 92.0),
    teacherPrepStatus: row.teacher_prep_status || 'none',
    lecturedAt: row.lectured_at || null,
    reclearQuestionIds: safeParseJsonArray(row.reclear_question_ids_json),
    reclearWrongQIds: safeParseJsonArray(row.reclear_wrong_q_ids_json),
    reclearPassed: Boolean(row.reclear_passed),
    reclearPassedAt: row.reclear_passed_at || null,
    gradedAt: row.graded_at || null,
    taskPacket: safeParseJsonObj(row.task_packet_json),
    hasCustomPacket: Boolean(row.task_packet_json && row.task_packet_json !== '{}'),
    dayFocus: safeParseJsonObj(row.day_focus_json)
  };
}
