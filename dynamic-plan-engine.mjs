import {
  defaultTodayShanghaiIso, parseIsoDateUtc, addDaysIso, diffDaysIso,
  getIsoWeekday, classifyNodeDifficultyLevel
} from './art-sprint-engine.mjs';
import {
  computeLayer1QuestionTargets, flattenSubjectQuestionSlots, GRAPH_SUBJECT_LABELS, GRAPH_SUBJECT_MAX_SCORES
} from './gaokao-question-graph.mjs';
import { getPublicCatalogPayload } from './manual-catalog.mjs';
import { buildScoreDelivery } from './score-delivery-engine.mjs';
import { selectDeliveryTopics } from './score-topic-clusters.mjs';

export { assembleDeliverySchedule } from './score-delivery-engine.mjs';

export const PLAN_DIFFICULTY_TIERS = Object.freeze(['基础送分', '高频常规', '中档综合', '选拔拉分', '压轴难题']);
export const DYNAMIC_PLAN_BUFFER = 0.09;
export const DYNAMIC_TASK_MINUTES = 40;

const EPSILON = 0.000001;
const CORE_SUBJECTS = ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
const JUNIOR_MAX = { cn: 120, math: 120, en: 120, phys: 70, chem: 50, politics: 60, hist: 60 };
const SENIOR_EXAM_MAX = { ...GRAPH_SUBJECT_MAX_SCORES, en: 150 };
const STAGES = new Set(['junior', 'senior', 'art_culture']);
const TOTAL_KEYS = new Set(['all', 'combined', 'total']);
const GRAPH_TIER = { 基础送分: 1, 中档必争: 2, 压轴拔高: 3 };
const LEVEL_VALUE = { basic: 1, medium: 2, hard: 3 };
const EXAM_HORIZON_DAYS = 3660;
const PUBLIC_CATALOG = getPublicCatalogPayload();
const SCORE_SCALE = 1e6;
const TARGET_ALLOCATION = 'diminishing_returns';
const EXAM_BLUEPRINT_WEIGHT = 0.15;

const precise = value => Math.round(value * SCORE_SCALE) / SCORE_SCALE;
const sum = values => values.reduce((total, value) => total + value, 0);

function planError(code, message) {
  throw Object.assign(new Error(message), { status: 400, code });
}

function numberOrNull(value) {
  if (value === '' || value === null || value === undefined || typeof value === 'boolean') return null;
  const result = Number(value);
  return Number.isFinite(result) ? result : null;
}

function score(value, cap, field) {
  const parsed = numberOrNull(value);
  if (parsed === null || parsed < 0 || parsed > cap + EPSILON) {
    planError('dynamic_score_out_of_range', `${field}须为 0 至 ${cap} 之间的分数。`);
  }
  return Math.round(Math.min(cap, parsed));
}

function maxByStage(stage) {
  return stage === 'junior' ? JUNIOR_MAX : SENIOR_EXAM_MAX;
}

function subjectKeyOf(value) {
  return String(typeof value === 'string' ? value : value?.subjectKey || value?.key || value?.subject || '').trim();
}

function selectedSubjects(input, stage, subject) {
  const maxima = maxByStage(stage);
  const given = Array.isArray(input.subjects) ? input.subjects : [];
  const scores = input.subjectScores && typeof input.subjectScores === 'object' ? input.subjectScores : {};
  const defaults = stage === 'junior' ? Object.keys(JUNIOR_MAX) : CORE_SUBJECTS;
  const source = subject === 'all' ? (given.length ? given : defaults) : [given.find(value => subjectKeyOf(value) === subject) || subject];
  if (subject === 'all' && stage !== 'junior' && source.length > 6) {
    planError('dynamic_combo_too_large', '高中总分计划最多同时包含六门学科。');
  }
  const seen = new Set();
  return source.map(value => {
    const subjectKey = subjectKeyOf(value);
    if (!Object.hasOwn(maxima, subjectKey) || seen.has(subjectKey)) {
      planError('dynamic_invalid_subject', '学科学段不匹配，或选科有重复。');
    }
    seen.add(subjectKey);
    const raw = { ...scores[subjectKey], ...(typeof value === 'object' ? value : {}) };
    const maxScore = stage === 'junior' && subject === 'math' && input.juniorMathMax === 150 ? 150 : maxima[subjectKey];
    return {
      subjectKey, label: GRAPH_SUBJECT_LABELS[subjectKey] || subjectKey, maxScore,
      givenStart: raw.startScore ?? raw.currentScore ?? raw.baselineScore,
      givenTarget: raw.targetScore
    };
  });
}

function checkAllocation(total, bounds) {
  const remaining = total - sum(bounds.map(bound => bound.min));
  if (precise(remaining) < 0 || precise(total - sum(bounds.map(bound => bound.max))) > 0) {
    planError('dynamic_subject_scores_mismatch', '已填各科分数与总分或单科满分不匹配。');
  }
  return remaining;
}

function roundedAllocation(total, bounds, values, preferredQuantum = SCORE_SCALE / 100) {
  const scoreTicks = value => Math.round(value * SCORE_SCALE);
  const fixedValues = [total, ...bounds.flatMap(bound => [bound.min, bound.max])].map(scoreTicks);
  let quantum = preferredQuantum;
  while (fixedValues.some(ticks => ticks % quantum)) quantum /= 10;
  const items = values.map((value, index) => {
    const raw = (value * SCORE_SCALE) / quantum;
    const min = scoreTicks(bounds[index].min) / quantum;
    const max = scoreTicks(bounds[index].max) / quantum;
    const units = Math.min(max, Math.max(min, Math.floor(raw)));
    return { index, min, max, units, fraction: raw - units };
  });
  let remaining = scoreTicks(total) / quantum - sum(items.map(item => item.units));
  if (remaining) {
    const direction = Math.sign(remaining);
    const ranks = [...items].sort((a, b) => direction * (b.fraction - a.fraction) || a.index - b.index);
    for (const item of ranks) {
      if (!remaining) break;
      if (item.units + direction < item.min || item.units + direction > item.max) continue;
      item.units += direction;
      remaining -= direction;
    }
    if (remaining) planError('dynamic_subject_scores_mismatch', '科目分数无法在保留原精度的情况下配平。');
  }
  return items.map(item => (item.units * quantum) / SCORE_SCALE);
}

function apportion(total, bounds, wholeMarks = false) {
  const values = bounds.map(bound => bound.min);
  let remaining = checkAllocation(total, bounds);
  // Each pass either finishes the proportional split or fills at least one capped subject.
  while (remaining > EPSILON) {
    const free = bounds.map((bound, index) => ({ index, room: bound.max - values[index], weight: bound.weight }))
      .filter(item => item.room > EPSILON);
    if (!free.length) break;
    const weights = sum(free.map(item => Math.max(EPSILON, item.weight)));
    const additions = free.map(item => Math.min(item.room, remaining * Math.max(EPSILON, item.weight) / weights));
    free.forEach((item, index) => { values[item.index] += additions[index]; });
    remaining -= sum(additions);
  }
  return roundedAllocation(total, bounds, values, wholeMarks ? SCORE_SCALE : undefined);
}

function initialGainElasticity(startScore, maxScore) {
  return 0.85 + 0.58 * (1 - startScore / maxScore) ** 1.35;
}

function allocateDiminishingReturns(total, bounds, wholeMarks = false) {
  checkAllocation(total, bounds);
  const curves = bounds.map(bound => ({
    ...bound, elasticity: initialGainElasticity(bound.startScore, bound.maxScore),
    gainSlope: 1.1 / Math.max(1, bound.maxScore - bound.startScore)
  }));
  const marginalAt = (curve, mark) => curve.elasticity - curve.gainSlope * (mark - curve.startScore);
  let low = Math.min(...curves.map(curve => marginalAt(curve, curve.max)));
  let high = Math.max(...curves.map(curve => marginalAt(curve, curve.min)));
  const valuesAt = cutoff => curves.map(curve => Math.min(curve.max, Math.max(curve.min,
    curve.startScore + (curve.elasticity - cutoff) / curve.gainSlope)));
  // Equate remaining marginal return across flexible subjects, leaving pinned scores and ceilings untouched.
  for (let i = 0; i < 52; i += 1) {
    const mid = (low + high) / 2;
    if (sum(valuesAt(mid)) > total) low = mid;
    else high = mid;
  }
  return roundedAllocation(total, bounds, valuesAt(high), wholeMarks ? SCORE_SCALE : undefined);
}

export function deriveSubjectGoals(input = {}) {
  const stage = String(input.stage || 'art_culture');
  if (!STAGES.has(stage)) planError('dynamic_invalid_stage', '请选择有效学段。');
  const requestedSubject = String(input.subject || input.subjectKey || 'all');
  const subject = TOTAL_KEYS.has(requestedSubject) ? 'all' : requestedSubject;
  const selected = selectedSubjects(input, stage, subject);
  const maxScore = precise(sum(selected.map(row => row.maxScore)));
  const startScore = score(input.startScore ?? input.baselineScore, maxScore, '起步分');
  const targetScore = score(input.targetScore, maxScore, '目标分');
  const starts = apportion(startScore, selected.map(row => {
    if (row.givenStart == null || subject !== 'all') return { min: 0, max: row.maxScore, weight: row.maxScore };
    const fixed = score(row.givenStart, row.maxScore, `${row.label}起步分`);
    return { min: fixed, max: fixed, weight: 0 };
  }), true);
  const knownTargets = selected.map(row => row.givenTarget == null || subject !== 'all'
    ? null : score(row.givenTarget, row.maxScore, `${row.label}目标分`));
  const unknownBaseline = sum(starts.filter((_, index) => knownTargets[index] === null));
  const unknownTarget = targetScore - sum(knownTargets.filter(value => value !== null));
  const canRetainUnspecifiedStarts = unknownTarget + EPSILON >= unknownBaseline;
  const targets = allocateDiminishingReturns(targetScore, selected.map((row, index) => {
    const baseline = { startScore: starts[index], maxScore: row.maxScore };
    if (knownTargets[index] !== null) return { ...baseline, min: knownTargets[index], max: knownTargets[index] };
    return { ...baseline, min: canRetainUnspecifiedStarts ? starts[index] : 0, max: row.maxScore };
  }), true);
  const bufferedTargetScore = Math.round(Math.min(maxScore, targetScore * (1 + DYNAMIC_PLAN_BUFFER)));
  const buffered = apportion(bufferedTargetScore, selected.map((row, index) => ({
    min: targets[index], max: row.maxScore, weight: targets[index] || row.maxScore
  })), true);
  const needs = targets.map((value, index) => precise(Math.max(0, value - starts[index])));
  const totalNeed = sum(needs);
  const subjects = selected.map(({ subjectKey, label, maxScore: subjectMax }, index) => ({
    subjectKey, label, maxScore: subjectMax,
    startScore: starts[index], targetScore: targets[index], bufferedTargetScore: buffered[index],
    startPinned: subject !== 'all' || selected[index].givenStart != null,
    targetPinned: knownTargets[index] !== null, requiredGain: needs[index], timeWeight: totalNeed ? needs[index] / totalNeed : 0,
    gainElasticity: precise(initialGainElasticity(starts[index], subjectMax))
  }));
  return { stage, subject, startScore, targetScore, maxScore, bufferedTargetScore, bufferPct: DYNAMIC_PLAN_BUFFER,
    allocationMethod: TARGET_ALLOCATION, subjects };
}

export function nextDynamicExamDate(startDate) {
  if (parseIsoDateUtc(startDate) === null) planError('dynamic_invalid_start_date', '计划开始日期无效。');
  const year = Number(startDate.slice(0, 4));
  return `${year + 1}-06-07`;
}

function calendar({ startDate, examDate, deadline, studyMode }) {
  const start = startDate || defaultTodayShanghaiIso();
  const exam = examDate || deadline || nextDynamicExamDate(start);
  if (parseIsoDateUtc(start) === null || parseIsoDateUtc(exam) === null || exam < start) {
    planError('dynamic_invalid_dates', '请填写有效的考试日期，考试日期不能早于计划开始日期。');
  }
  const length = diffDaysIso(start, exam);
  if (length > EXAM_HORIZON_DAYS) planError('dynamic_date_span', '计划日期跨度超过十年，请核对考试日期。');
  const days = Array.from({ length }, (_, index) => addDaysIso(start, index));
  const restDates = studyMode === 'full_time' ? days.filter(date => getIsoWeekday(date) === 1) : [];
  const resting = new Set(restDates);
  return { startDate: start, examDate: exam, days, restDates, studyDates: days.filter(date => !resting.has(date)) };
}

export function workingDays(options = {}) {
  return calendar(options).studyDates;
}

function planMinutes(value) {
  const minutes = numberOrNull(value);
  if (minutes === null || minutes < 0 || minutes > 1440) {
    planError('dynamic_invalid_daily_minutes', '每天可学习时间须在 0 至 1440 分钟之间。');
  }
  return minutes;
}

function minuteLimit(minutes) {
  return Math.floor(minutes);
}

function taskIsPending(task) {
  return !task.status || task.status === 'pending';
}

function balancedCounts(dayCapacities, count) {
  const allocations = dayCapacities.map(() => 0);
  let remaining = count;
  while (remaining > 0) {
    const open = dayCapacities.map((capacity, index) => capacity > allocations[index] ? index : -1)
      .filter(index => index >= 0);
    const take = Math.min(open.length, remaining);
    if (!take) break;
    for (let i = 0; i < take; i += 1) {
      const index = open[Math.floor((i + 0.5) * open.length / take)];
      allocations[index] += 1;
    }
    remaining -= take;
  }
  return allocations;
}

function studyMinutes(task) {
  return Number(task.minutes || task.estimatedMinutes || DYNAMIC_TASK_MINUTES);
}

function remainingDayMinutes(day) {
  return Math.max(0, day.maxMinutes - day.usedMinutes);
}

function reserveFixedTask(byDate, task) {
  const slices = task.timeSlices?.length ? task.timeSlices : [{ date:task.plannedDate, minutes:studyMinutes(task) }];
  for (const { date, minutes } of slices) {
    const day = byDate.get(date);
    if (!day) continue;
    day.usedMinutes += Number(minutes);
    day.taskIds.push(task.taskId);
  }
}

function scheduleAcrossDates(days, tasks) {
  const assigned = new Map();
  const capacities = days.map(remainingDayMinutes);
  const wholeBlocks = capacities.map(minutes => Math.floor(minutes / DYNAMIC_TASK_MINUTES));
  if (tasks.every(task => studyMinutes(task) === DYNAMIC_TASK_MINUTES) && tasks.length <= sum(wholeBlocks)) {
    let index = 0;
    balancedCounts(wholeBlocks, tasks.length).forEach((count, dayIndex) => {
      for (let offset = 0; offset < count; offset += 1) {
        const task = tasks[index++];
        assigned.set(task.taskId,[{ date:days[dayIndex].date, minutes:DYNAMIC_TASK_MINUTES }]);
      }
    });
    return assigned;
  }
  const spare = sum(capacities) - sum(tasks.map(studyMinutes));
  let dayIndex = 0;
  let dayStart = 0;
  let consumed = 0;
  tasks.forEach((task, index) => {
    const duration = studyMinutes(task);
    const start = consumed + Math.floor((spare * (index + 0.5)) / tasks.length);
    const end = start + duration;
    const slices = [];
    while (dayIndex < days.length && dayStart < end) {
      const dayEnd = dayStart + capacities[dayIndex];
      const minutes = Math.min(end,dayEnd) - Math.max(start,dayStart);
      if (minutes > 0) slices.push({ date:days[dayIndex].date,minutes });
      if (dayEnd > end) break;
      dayStart = dayEnd;
      dayIndex += 1;
    }
    assigned.set(task.taskId,slices);
    consumed += duration;
  });
  return assigned;
}

export function reflowDynamicPlan(options = {}) {
  const { studyDates, startDate, examDate, restDates } = calendar(options);
  const dailyMinutes = planMinutes(options.dailyMinutes);
  const tasks = Array.isArray(options.tasks) ? options.tasks : [];
  const byDate = new Map(studyDates.map(date => [date, {
    date, maxMinutes: minuteLimit(options.dayMinutes?.[date] == null ? dailyMinutes : planMinutes(options.dayMinutes[date])),
    usedMinutes: 0, taskIds: []
  }]));
  const fixed = tasks.filter(row => !taskIsPending(row) && !['gray', 'locked_gray', 'cancelled'].includes(row.status));
  for (const task of fixed) reserveFixedTask(byDate,task);
  const days = [...byDate.values()];
  const remaining = sum(days.map(remainingDayMinutes));
  const pending = tasks.filter(taskIsPending);
  let used = 0;
  let count = 0;
  for (const task of pending) {
    used += studyMinutes(task);
    if (used > remaining) break;
    count += 1;
  }
  const scheduled = pending.slice(0,count);
  const assignment = scheduleAcrossDates(days,scheduled);
  for (const task of scheduled) reserveFixedTask(byDate,{...task,timeSlices:assignment.get(task.taskId)});
  const unplacedTaskIds = pending.slice(count).map(task => task.taskId);
  return {
    feasible: unplacedTaskIds.length === 0, startDate, examDate, studyDates, studyDays: studyDates.length, restDates,
    availableMinutes: sum(days.map(day => day.maxMinutes)), schedule: days,
    tasks: tasks.map(task => {
      if (!taskIsPending(task)) return {...task};
      const timeSlices = assignment.get(task.taskId) || [];
      return { ...task, timeSlices, plannedDate:timeSlices.at(-1)?.date || '' };
    }),
    unplacedTaskIds
  };
}

function questionSlots(stage, subject, chapters) {
  const catalog = chapters.filter(chapter => chapter.items?.length);
  if (stage !== 'junior') {
    const chapterIds = new Set(catalog.map(chapter => chapter.chapterId));
    const graph = flattenSubjectQuestionSlots(subject.subjectKey);
    const useGraph = graph.length && graph.every(row => row.catalogChapterIds.some(id => chapterIds.has(id)))
      && sum(catalog.map(chapter => chapter.items.length)) >= graph.length;
    if (useGraph) return graph.map(row => ({
      ...row, fullScore: subject.subjectKey === 'math'
        ? row.fullScore : row.fullScore * subject.maxScore / GRAPH_SUBJECT_MAX_SCORES[subject.subjectKey],
      graphTier: GRAPH_TIER[row.difficultyTier] || 2, source: 'exam_graph', nodes: []
    }));
  }
  const total = sum(catalog.map(chapter => chapter.items.length));
  return catalog.map((chapter, index) => ({
    slotId: chapter.chapterId, questionNo: '', subLabel: '', displayTitle: chapter.title,
    fullScore: subject.maxScore * chapter.items.length / total,
    catalogChapterIds: [chapter.chapterId], graphTier: 1, source: 'catalog_estimate', order: index, nodes: []
  }));
}

function coverageIndex(rows) {
  const byNode = new Map();
  for (const row of Array.isArray(rows) ? rows : []) {
    if (!row?.nodeId) continue;
    const previous = byNode.get(row.nodeId);
    const ids = [...(previous?.questionIds || []), ...(Array.isArray(row.questionIds) ? row.questionIds : [])]
      .filter(id => typeof id === 'string' && id.length > 0);
    const questions = [...(previous?.questions || []),...(Array.isArray(row.questions) ? row.questions : [])];
    byNode.set(row.nodeId, { ...previous, ...row, questionIds: [...new Set(ids)],questions });
  }
  return byNode;
}

function chooseGraphSlot(candidates, difficulty) {
  return [...candidates].sort((a, b) => Math.abs(a.graphTier - difficulty) - Math.abs(b.graphTier - difficulty)
    || a.nodes.length / Math.max(1, a.fullScore) - b.nodes.length / Math.max(1, b.fullScore)
    || a.order - b.order)[0];
}

function fiveTier(node, level, graphTier) {
  if (graphTier === 3 || /压轴|超纲|竞赛/.test(node.title || '')) return 5;
  if (level === 3) return 4;
  if (level === 2 && graphTier === 2) return 3;
  if (level === 2 || graphTier === 2) return 2;
  return 1;
}

function estimateSlotStarts(slots, baseline, maxScore) {
  const topicCount = sum(slots.map(slot => slot.nodes.length));
  for (const slot of slots) {
    const breadth = maxScore * slot.nodes.length / topicCount;
    // A dense paper section still needs the breadth of the curriculum. One topic must not inherit its whole exam mark.
    slot.studyScore = slot.source === 'exam_graph'
      ? slot.fullScore * EXAM_BLUEPRINT_WEIGHT + breadth * (1 - EXAM_BLUEPRINT_WEIGHT)
      : slot.fullScore;
  }
  const known = slots.map(slot => slot.nodes.length
    ? slot.studyScore * slot.nodes.filter(node => node.isGreen).length / slot.nodes.length : 0);
  const totalKnown = sum(known);
  const scale = totalKnown > baseline ? baseline / totalKnown : 1;
  let available = baseline - Math.min(baseline, totalKnown);
  slots.forEach((slot, index) => { slot.startScore = known[index] * scale; });
  for (const slot of [...slots].sort((a, b) => a.graphTier - b.graphTier || a.order - b.order)) {
    const allocated = Math.min(available, slot.studyScore - slot.startScore);
    slot.startScore += allocated;
    available -= allocated;
  }
}

function compareCheap(a, b) {
  return a.difficultyTier - b.difficultyTier || b.scoreGain - a.scoreGain || a.order - b.order
    || a.nodeId.localeCompare(b.nodeId);
}

function fillEmptySlots(slots) {
  for (const empty of slots.filter(slot => !slot.nodes.length)) {
    const donors = slots.filter(slot => slot.nodes.length > 1);
    const relevant = donors.filter(slot => slot.nodes.some(node => empty.catalogChapterIds.includes(node.chapterId)));
    const donor = (relevant.length ? relevant : donors).sort((a,b) =>
      Math.abs(a.graphTier - empty.graphTier) - Math.abs(b.graphTier - empty.graphTier) || b.nodes.length - a.nodes.length)[0];
    if (!donor) continue;
    const related = donor.nodes.findIndex(node => empty.catalogChapterIds.includes(node.chapterId));
    const [node] = donor.nodes.splice(related >= 0 ? related : donor.nodes.length - 1,1);
    node.slotId = empty.slotId;
    empty.nodes.push(node);
  }
}

function masteryWork(unit) {
  const topic = unit.nodeTitle;
  return [
    { id:`${unit.nodeId}:concept`, type:'concept', minutes:15, label:`学习「${topic}」的定义、适用条件与典型情形` },
    { id:`${unit.nodeId}:handout`, type:'handout', minutes:15, label:`对照「${unit.chapterTitle || topic}」的教材或讲义，整理例证或步骤` },
    { id:`${unit.nodeId}:recitation`, type:'recitation', minutes:10, label:`合上资料复述「${topic}」的要点，再逐项核对` }
  ];
}

function buildSubjectPool(subject, options) {
  const sourceStage = options.stage === 'junior' ? 'junior' : 'senior';
  const custom = options.catalogBySubject?.[subject.subjectKey];
  const customChapters = Array.isArray(custom) ? custom : custom?.chapters;
  const chapters = customChapters?.some(chapter => chapter.items?.length)
    ? customChapters : PUBLIC_CATALOG[sourceStage]?.[subject.subjectKey]?.chapters || [];
  const slots = questionSlots(options.stage, subject, chapters);
  const coverage = coverageIndex(options.coverageBySubject?.[subject.subjectKey]);
  const candidatesByChapter = new Map();
  for (const slot of slots) {
    for (const chapterId of slot.catalogChapterIds) {
      if (!candidatesByChapter.has(chapterId)) candidatesByChapter.set(chapterId, []);
      candidatesByChapter.get(chapterId).push(slot);
    }
  }
  const catalogueNodes = [];
  const uncoveredNodes = [];
  let alreadyGreenCount = 0;
  let unmappedNodeCount = 0;
  let order = 0;
  for (const chapter of chapters) {
    for (const raw of chapter.items || []) {
      const approved = coverage.get(raw.nodeId);
      const isGreen = options.greens.has(raw.nodeId) || approved?.light === 'green';
      if (isGreen) alreadyGreenCount += 1;
      const level = LEVEL_VALUE[raw.difficultyLevel]
        || LEVEL_VALUE[classifyNodeDifficultyLevel({ ...raw, chapterTitle: chapter.title })];
      const official = candidatesByChapter.get(chapter.chapterId);
      if (!official?.length) unmappedNodeCount += 1;
      const slot = chooseGraphSlot(official?.length ? official : slots, level);
      const difficultyTier = fiveTier(raw, level, slot?.graphTier || 2);
      const item = {
        nodeId: raw.nodeId, subjectKey: subject.subjectKey, chapterId: chapter.chapterId,
        nodeTitle: raw.title, chapterTitle: chapter.title, difficultyTier, difficultyLabel: PLAN_DIFFICULTY_TIERS[difficultyTier - 1],
        questionIds: (approved?.questionIds || []).slice(0, 4),
        ...(options.delivery===true ? {deliveryQuestions:approved?.questions || []} : {}),
        isGreen, order: order++, slotId: slot?.slotId || ''
      };
      catalogueNodes.push(item);
      if (!slot) continue;
      slot.nodes.push(item);
      if (!isGreen && item.questionIds.length < 3) {
        uncoveredNodes.push({ nodeId: item.nodeId, nodeTitle: item.nodeTitle, usableQuestionCount: item.questionIds.length });
      }
    }
  }
  fillEmptySlots(slots);
  estimateSlotStarts(slots, subject.startScore, subject.maxScore);
  const units = [];
  for (const slot of slots) {
    const unsolved = slot.nodes.filter(node => !node.isGreen);
    const scoreGap = slot.studyScore - slot.startScore;
    if (!slot.nodes.length || scoreGap <= EPSILON) continue;
    const gain = unsolved.length ? Math.min(slot.studyScore / slot.nodes.length, scoreGap / unsolved.length) : 0;
    if (gain > EPSILON) units.push(...unsolved.map(node => ({ ...node,scoreGain:gain })));
    const known = slot.nodes.filter(node => node.isGreen);
    const remaining = scoreGap - gain * unsolved.length;
    // When the measured mark underperforms the green topics, schedule revision of actual topics for that gap.
    if (known.length && remaining > EPSILON) {
      units.push(...known.map(node => ({ ...node, scoreGain:remaining / known.length, review:true })));
    }
  }
  units.sort(compareCheap);
  return { subject, slots, units, catalogueNodes, uncoveredNodes, alreadyGreenCount, unmappedNodeCount, catalogNodeCount: order };
}

function collectPrefix(units, gainRequired) {
  const picked = [];
  let gain = 0;
  for (const item of units) {
    if (gain + EPSILON >= gainRequired) break;
    picked.push(item);
    gain += item.scoreGain;
  }
  return { picked, gain, meets: gain + EPSILON >= gainRequired };
}

function upperBoundUnits(pools, cap) {
  return pools.flatMap(pool => pool.units).sort((a, b) => b.scoreGain - a.scoreGain || compareCheap(a, b)).slice(0, cap);
}

function chooseRequired(pools, cap, buffer = false, efficiencyOnly = false) {
  const demand = subject => buffer ? Math.max(0, subject.bufferedTargetScore - subject.startScore) : subject.requiredGain;
  const cheap = pools.map(pool => collectPrefix(pool.units, demand(pool.subject)));
  const cheapCount = sum(cheap.map(group => group.picked.length));
  if (!efficiencyOnly && cheap.every(group => group.meets) && cheapCount <= cap) {
    return { feasible: true, picked: cheap.flatMap(group => group.picked), priority: 'difficulty', requiredCount: cheapCount };
  }
  // Equal-length time blocks make the largest gain first the exact minimum for each subject.
  const economic = pools.map(pool => collectPrefix([...pool.units].sort((a, b) => b.scoreGain - a.scoreGain || compareCheap(a, b)),
    demand(pool.subject)));
  const coversGoal = economic.every(group => group.meets);
  const requiredCount = coversGoal ? sum(economic.map(group => group.picked.length)) : null;
  if (coversGoal && requiredCount <= cap) {
    return { feasible: true, picked: economic.flatMap(group => group.picked), priority: 'time_efficiency', requiredCount };
  }
  return { feasible: false, picked: upperBoundUnits(pools, cap), priority: 'time_upper_bound', requiredCount };
}

function gainBySubject(units) {
  const result = new Map();
  for (const unit of units) result.set(unit.subjectKey, (result.get(unit.subjectKey) || 0) + unit.scoreGain);
  return result;
}

function scoresAfter(subjects, units) {
  const gains = gainBySubject(units);
  return subjects.map(subject => Math.min(subject.maxScore, subject.startScore + (gains.get(subject.subjectKey) || 0)));
}

function withSubjectTargets(goal, targetScores, bufferedScores = null) {
  const needs = goal.subjects.map((subject, index) => precise(Math.max(0, targetScores[index] - subject.startScore)));
  const total = sum(needs);
  let reserve = bufferedScores;
  if (!reserve) {
    reserve = apportion(goal.bufferedTargetScore, goal.subjects.map((subject, index) => ({
      min: targetScores[index], max: subject.maxScore, weight: targetScores[index] || subject.maxScore
    })), true);
  }
  return {
    ...goal,
    subjects: goal.subjects.map((subject, index) => ({
      ...subject, targetScore: targetScores[index], bufferedTargetScore: reserve[index],
      requiredGain: needs[index], timeWeight: total ? needs[index] / total : 0
    }))
  };
}

function combinedTargets(goal, picked, targetTotal, reserve = false) {
  const scores = scoresAfter(goal.subjects, picked).map(precise);
  const minPinned = sum(goal.subjects.filter(subject => subject.targetPinned).map(subject => subject.targetScore));
  const freeStarts = sum(goal.subjects.filter(subject => !subject.targetPinned).map(subject => subject.startScore));
  const canKeepStart = minPinned + freeStarts <= targetTotal + EPSILON;
  const minima = goal.subjects.map(subject => reserve || subject.targetPinned ? subject.targetScore : canKeepStart ? subject.startScore : 0);
  const wholeMarks = Number.isInteger(targetTotal);
  const maxima = scores.map((value, index) => !reserve && goal.subjects[index].targetPinned ? minima[index]
    : wholeMarks ? Math.floor(value + EPSILON) : value);
  if (minima.some((minimum, index) => minimum > scores[index])
    || precise(sum(minima) - targetTotal) > 0 || precise(targetTotal - sum(maxima)) > 0) return null;
  return allocateDiminishingReturns(targetTotal, goal.subjects.map((subject, index) => ({
    min: minima[index], max: maxima[index], startScore: subject.startScore, maxScore: subject.maxScore
  })), wholeMarks);
}

function rebindPools(pools, subjects) {
  return pools.map((pool, index) => ({ ...pool, subject: subjects[index] }));
}

function timeWeightedAllocation(goal, pools, capacity, reserve = false) {
  // Each lane's own ceiling is an upper bound. Verify the resulting split against shared study time below.
  const ownMaximums = pools.flatMap(pool => upperBoundUnits([pool], capacity));
  const targetTotal = reserve ? goal.bufferedTargetScore : goal.targetScore;
  const scores = combinedTargets(goal, ownMaximums, targetTotal, reserve);
  if (!scores) return null;
  const updated = reserve ? withSubjectTargets(goal, goal.subjects.map(subject => subject.targetScore), scores) : withSubjectTargets(goal, scores);
  const selection = chooseRequired(rebindPools(pools, updated.subjects), capacity, reserve);
  return selection.feasible ? { goal:updated, selection:{ ...selection, priority:'time_rebalanced' } } : null;
}

function fillCombinedTarget(goal, pools, capacity) {
  const flexible = pools.filter(pool => !pool.subject.targetPinned);
  if (!flexible.length) return null;
  const weighted = timeWeightedAllocation(goal,pools,capacity);
  if (weighted) return { goal:weighted.goal,required:weighted.selection };
  const pins = pools.filter(pool => pool.subject.targetPinned);
  const fixed = chooseRequired(pins, capacity, false, true);
  if (!fixed.feasible) return null;
  const needed = Math.max(0, goal.targetScore - sum(pins.map(pool => pool.subject.targetScore))
    - sum(flexible.map(pool => pool.subject.startScore)));
  const spare = capacity - fixed.picked.length;
  const cheap = flexible.flatMap(pool => pool.units).sort(compareCheap).slice(0, spare);
  let flexibleResult = collectPrefix(cheap, needed);
  if (!flexibleResult.meets) flexibleResult = collectPrefix(upperBoundUnits(flexible, spare), needed);
  if (!flexibleResult.meets) return null;
  const picked = fixed.picked.concat(flexibleResult.picked);
  const targets = combinedTargets(goal, picked, goal.targetScore);
  if (!targets) return null;
  return {
    goal: withSubjectTargets(goal, targets),
    required: { feasible: true, picked, priority: 'time_rebalanced', requiredCount: picked.length }
  };
}

function fillCombinedReserve(goal, pools, required, capacity) {
  const weighted = timeWeightedAllocation(goal, pools, capacity, true);
  if (weighted) return weighted;
  const efficient = chooseRequired(pools, capacity, false, true);
  const base = efficient.feasible ? efficient.picked : required.picked;
  const selected = new Set(base.map(unit => unit.nodeId));
  const remaining = pools.map(pool => ({ ...pool, units: pool.units.filter(unit => !selected.has(unit.nodeId)) }));
  const need = goal.bufferedTargetScore - sum(scoresAfter(goal.subjects, base));
  const reserve = collectPrefix(upperBoundUnits(remaining, capacity - base.length), Math.max(0, need));
  if (!reserve.meets) return null;
  const picked = base.concat(reserve.picked);
  const buffered = combinedTargets(goal, picked, goal.bufferedTargetScore, true);
  return buffered ? {
    goal: withSubjectTargets(goal, goal.subjects.map(subject => subject.targetScore), buffered),
    selection: { feasible: true, picked, priority: 'time_rebalanced', requiredCount: picked.length }
  } : null;
}

function addBuffer(pools, selected, cap) {
  const picked = [...selected];
  const kept = new Set(selected.map(unit => unit.nodeId));
  const gain = gainBySubject(selected);
  const queues = pools.map(pool => ({
    key: pool.subject.subjectKey, target: Math.max(0, pool.subject.bufferedTargetScore - pool.subject.startScore),
    units: pool.units.filter(unit => !kept.has(unit.nodeId)), cursor: 0
  }));
  while (picked.length < cap) {
    const canFill = queues.filter(queue => queue.cursor < queue.units.length && (gain.get(queue.key) || 0) + EPSILON < queue.target);
    if (!canFill.length) break;
    canFill.sort((a, b) => a.units[a.cursor].difficultyTier - b.units[b.cursor].difficultyTier
      || (gain.get(a.key) || 0) / a.target - (gain.get(b.key) || 0) / b.target
      || compareCheap(a.units[a.cursor], b.units[b.cursor]));
    const next = canFill[0];
    const unit = next.units[next.cursor++];
    picked.push(unit);
    gain.set(next.key, (gain.get(next.key) || 0) + unit.scoreGain);
  }
  return picked;
}

function spreadSubjects(units, subjects) {
  const queues = subjects.map(subject => units.filter(unit => unit.subjectKey === subject.subjectKey).sort(compareCheap));
  const cursors = queues.map(() => 0);
  const result = [];
  while (result.length < units.length) {
    let chosen = -1;
    for (let index = 0; index < queues.length; index += 1) {
      if (cursors[index] >= queues[index].length) continue;
      if (chosen === -1 || (cursors[index] + 0.5) / queues[index].length < (cursors[chosen] + 0.5) / queues[chosen].length) {
        chosen = index;
      }
    }
    if (chosen === -1) break;
    result.push(queues[chosen][cursors[chosen]++]);
  }
  return result;
}

function practiceCounts(questionCounts) {
  const questionTasks = questionCounts.filter(count => count >= 3);
  const netQuestions = sum(questionTasks);
  const masteryTasks = questionCounts.length - questionTasks.length;
  const masteryWorkItems = masteryTasks * 3;
  return { netQuestions, targetQuestionCount:netQuestions, questionTasks:questionTasks.length,
    masteryTasks, masteryWorkItems, totalWorkItems:netQuestions + masteryWorkItems };
}

function paperMarks(subject, slots, plannedScore, strategicMath) {
  if (!slots.length) return { caps:[], initial:[], planned:[] };
  if (subject.subjectKey === 'math' && slots[0].source === 'exam_graph') {
    const makeTargets = score => new Map(computeLayer1QuestionTargets('math', Math.round(score)).slots
      .map(slot => [slot.slotId, slot.layer1Target]));
    const baseline = makeTargets(subject.startScore);
    const goal = makeTargets(strategicMath ? subject.targetScore : Math.min(plannedScore, subject.targetScore));
    return { caps:slots.map(slot => slot.fullScore), initial:slots.map(slot => baseline.get(slot.slotId) || 0),
      planned:slots.map(slot => goal.get(slot.slotId) || 0), fixedMath: true };
  }
  const caps = apportion(subject.maxScore,slots.map(slot => ({min:0,max:subject.maxScore,weight:slot.fullScore})),true);
  const initial = apportion(subject.startScore,slots.map((slot,index) => ({min:0,max:caps[index],weight:slot.startScore})),true);
  const planned = apportion(Math.round(plannedScore),slots.map((slot,index) => ({min:initial[index],max:caps[index],weight:slot.plannedGain})),true);
  return { caps,initial,planned };
}

function describeSubjects(pools, selected, availableUnits, { strategicMath = false } = {}) {
  return pools.map(pool => {
    const { subject, slots } = pool;
    const units = selected.filter(unit => unit.subjectKey === subject.subjectKey);
    const selectedNodes = new Set(units.map(unit => unit.nodeId));
    const highestTier = units.length ? Math.max(...units.map(unit => unit.difficultyTier)) : 4;
    const lockedGrayNodes = pool.catalogueNodes.filter(node => !node.isGreen && !selectedNodes.has(node.nodeId)
      && (node.difficultyTier === 5 || node.difficultyTier > highestTier)).map(node => ({
      nodeId: node.nodeId, nodeTitle: node.nodeTitle, difficultyTier: node.difficultyTier, reason: node.difficultyLabel
    }));
    const plannedScore = Math.min(subject.maxScore, subject.startScore + sum(units.map(item => item.scoreGain)));
    const ownUpper = sum([...pool.units].sort((a, b) => b.scoreGain - a.scoreGain)
      .slice(0, availableUnits).map(item => item.scoreGain));
    const scoredSlots = slots.map(slot => ({ ...slot, plannedGain:sum(units.filter(node => node.slotId === slot.slotId).map(node => node.scoreGain)) }));
    const marks = paperMarks(subject,scoredSlots,plannedScore,strategicMath);
    return {
      ...subject, scoreSource: slots[0]?.source || 'catalog_estimate',
      plannedScore: Math.round(plannedScore), plannedTaskCount: units.length, plannedMinutes: units.length * DYNAMIC_TASK_MINUTES,
      netNodes: units.length, ...practiceCounts(units.map(unit => unit.questionIds.length)),
      estimatedMinutes: units.length * DYNAMIC_TASK_MINUTES,
      scoreUpperBound: Math.floor(Math.min(subject.maxScore, subject.startScore + ownUpper) + EPSILON),
      coveredNodeCount: pool.units.filter(unit => unit.questionIds.length >= 3).length,
      plannableNodeCount:pool.units.length, catalogNodeCount: pool.catalogNodeCount,
      alreadyGreenCount: pool.alreadyGreenCount, unmappedNodeCount: pool.unmappedNodeCount,
      lockedGrayNodes, strategicSkipNodeIds: lockedGrayNodes.map(node => node.nodeId), uncoveredNodes: pool.uncoveredNodes,
      questionSlots: scoredSlots.map((slot,index) => ({
          slotId: slot.slotId, questionNo: slot.questionNo, subLabel: slot.subLabel,
          title: marks.fixedMath ? slot.paperTitle : slot.displayTitle,
          ...(marks.fixedMath ? { qKey:slot.qKey, subKey:slot.subKey, paperQuestionTitle:slot.paperQuestionTitle,
            questionFullScore:slot.questionFullScore } : {}),
          fullScore:marks.caps[index], estimatedStartScore:marks.initial[index], plannedScore:marks.planned[index],
          difficulty: slot.graphTier === 3 ? '压轴难题' : slot.graphTier === 2 ? '中档综合' : '基础送分',
          use: marks.fixedMath ? (marks.planned[index] === 0 ? 'locked_gray'
            : slot.plannedGain > EPSILON || marks.planned[index] > marks.initial[index] ? 'practice' : 'reserve')
            : slot.plannedGain > EPSILON ? 'practice' : slot.graphTier === 3 ? 'locked_gray' : 'reserve',
          catalogChapterIds: slot.catalogChapterIds
      }))
    };
  });
}

function integerScoreCap(available, maximum) {
  return Math.max(0,Math.floor(Math.min(available,maximum) + EPSILON));
}

function buildRecommendation(goal, pools, capacity, maximum) {
  if (goal.subject !== 'all') {
    const [subject] = goal.subjects;
    const available = scoresAfter(goal.subjects, maximum)[0];
    const targetScore = integerScoreCap(available,goal.maxScore);
    return { targetScore, subjects: [{ ...subject, targetScore }] };
  }
  const pinned = pools.filter(pool => pool.subject.targetPinned);
  const minimum = chooseRequired(pinned, capacity, false, true);
  let allowed = maximum;
  if (pinned.length && minimum.feasible) {
    const remaining = pools.filter(pool => !pool.subject.targetPinned);
    allowed = minimum.picked.concat(upperBoundUnits(remaining, capacity - minimum.picked.length));
  }
  const available = scoresAfter(goal.subjects, allowed);
  const wholeMarks = goal.subjects.every(subject => Number.isInteger(subject.startScore) && (!subject.targetPinned || Number.isInteger(subject.targetScore)));
  const subjectLimit = sum(available.map((value,index) => goal.subjects[index].targetPinned ? goal.subjects[index].targetScore
    : wholeMarks ? Math.floor(value + EPSILON) : value));
  const constrainedCap = integerScoreCap(subjectLimit,goal.maxScore);
  const constrainedScores = minimum.feasible ? combinedTargets(goal,allowed,constrainedCap) : null;
  if (constrainedScores) return { targetScore:constrainedCap,
    subjects:goal.subjects.map((subject,index) => ({ ...subject,targetScore:constrainedScores[index] })) };
  const maximumScores = scoresAfter(goal.subjects,maximum);
  const targetScore = integerScoreCap(sum(goal.subjects.every(subject => Number.isInteger(subject.startScore))
    ? maximumScores.map(value => Math.floor(value + EPSILON)) : maximumScores),goal.maxScore);
  const unlocked = { ...goal,subjects:goal.subjects.map(subject => ({ ...subject,targetPinned:false })) };
  const scores = combinedTargets(unlocked,maximum,targetScore);
  return { targetScore, requiresChangingPinnedTargets:pinned.length > 0,
    subjects:scores ? unlocked.subjects.map((subject,index) => ({ ...subject,targetScore:scores[index] })) : [] };
}

function deliveryForTarget(goal,pools,dates,studyMode,input,greens) {
  const artIntensiveSingle = (input.artSingle || goal.stage === 'art_culture') &&
    goal.subject !== 'all' && input.learningAbility === 'intensive';
  const withinLevel = unit => !artIntensiveSingle || unit.difficultyTier <= 3;
  const cohorts = pools.map(pool => {
    const credits = pool.units.filter(unit => unit.isGreen && withinLevel(unit));
    const remainingGain = Math.max(0,pool.subject.requiredGain-sum(credits.map(unit => unit.scoreGain)));
    return {...pool,subject:{...pool.subject,requiredGain:remainingGain},
      units:pool.units.filter(unit => !unit.isGreen && withinLevel(unit))};
  });
  const topics = selectDeliveryTopics(cohorts, { stage: goal.stage,
    learningAbility: input.learningAbility, greenNodeIds: [...greens, ...(input.prerequisiteGreenNodeIds || [])],
    maxDifficultyTier: artIntensiveSingle ? 3 : undefined });
  const selected = topics?.selected ?? chooseRequired(cohorts,Number.MAX_SAFE_INTEGER).picked;
  const minimumEstimate = artIntensiveSingle && !selected.length;
  if (minimumEstimate) {
    const first = cohorts[0].units[0] || cohorts[0].catalogueNodes.filter(node => !node.isGreen && node.slotId && withinLevel(node)).sort(compareCheap)[0];
    if (first) selected.push({...first,scoreGain:Math.min(goal.subjects[0].requiredGain,first.scoreGain || .1)});
  }
  const subjectPlans = describeSubjects(pools,selected,Number.MAX_SAFE_INTEGER,{strategicMath:true}).map(lane => ({...lane,bufferedTargetScore:lane.targetScore}));
  const result = buildScoreDelivery({goal,selected,subjectPlans,calendar:dates,studyMode,options:{
    taskPrefix:String(input.profileId || 'draft'),recitationBySubject:input.recitationBySubject,
    chineseQuestionBank:input.coverageBySubject?.cn,
    topicProfiles:topics?.bySubject,learningAbility:input.learningAbility,artIntensiveSingle,minimumEstimate
  }});
  const baselineGreenNodeIds = [...new Set([...greens,...pools.flatMap(pool => pool.catalogueNodes.filter(node => node.isGreen).map(node => node.nodeId))])];
  return {...goal,...dates,...result,studyMode,bufferPct:0,bufferedTargetScore:goal.targetScore,
    priority:'delivery_target',rebalanced:false,scoreUpperBound:goal.maxScore,maxFeasibleTargetScore:null,recommendation:null,
    studyDays:dates.studyDates.length,targetFeasible:result.feasible,bufferFeasible:result.feasible,
    baselineGreenNodeIds,strategicSkipNodeIds:subjectPlans.flatMap(lane => lane.strategicSkipNodeIds),
    plannedScore:sum(subjectPlans.map(lane => lane.plannedScore)),
    tierLabel:result.tasks.length ? PLAN_DIFFICULTY_TIERS[Math.max(...result.tasks.map(task => task.difficultyTier))-1] : '起步保分'};
}

export function buildDynamicPlan(input = {}) {
  let goal = deriveSubjectGoals(input);
  const studyMode = input.studyMode === 'full_time' ? 'full_time' : 'part_time';
  const dates = calendar({ ...input, studyMode });
  const greens = new Set(input.greenNodeIds || []);
  let pools = goal.subjects.map(subject => buildSubjectPool(subject, { ...input, stage: goal.stage, greens }));
  if (input.delivery===true) return deliveryForTarget(goal,pools,dates,studyMode,input,greens);
  const dailyMinutes = planMinutes(input.dailyMinutes);
  const totalMinutes = sum(dates.studyDates.map(date => minuteLimit(input.dayMinutes?.[date] == null ? dailyMinutes : planMinutes(input.dayMinutes[date]))));
  const slotBudget = Math.floor(totalMinutes / DYNAMIC_TASK_MINUTES);
  const maximum = upperBoundUnits(pools, slotBudget);
  const upper = integerScoreCap(sum(scoresAfter(goal.subjects,maximum)),goal.maxScore);
  let required = chooseRequired(pools, slotBudget);
  let rebalanced = false;
  if (!required.feasible && goal.subject === 'all') {
    const flexible = fillCombinedTarget(goal, pools, slotBudget);
    if (flexible) {
      goal = flexible.goal;
      pools = rebindPools(pools, goal.subjects);
      required = flexible.required;
      rebalanced = true;
    }
  }
  let buffered = required.feasible ? chooseRequired(pools, slotBudget, true) : null;
  if (required.feasible && !buffered.feasible && goal.subject === 'all') {
    const reserve = fillCombinedReserve(goal, pools, required, slotBudget);
    if (reserve) {
      goal = reserve.goal;
      pools = rebindPools(pools, goal.subjects);
      buffered = reserve.selection;
      rebalanced = true;
    }
  }
  const selection = buffered?.feasible ? buffered : required;
  const selected = required.feasible && !buffered.feasible ? addBuffer(pools, required.picked, slotBudget) : selection.picked;
  const ordered = spreadSubjects(selected, goal.subjects);
  const taskPrefix = String(input.profileId || 'draft');
  const tasks = ordered.map((unit, index) => {
    const kind = unit.questionIds.length >= 3 ? 'question' : 'mastery';
    const questionIds = kind === 'question' ? unit.questionIds : [];
    return {
      taskId: `${taskPrefix}:${unit.nodeId}`, nodeId: unit.nodeId, subjectKey: unit.subjectKey, nodeTitle: unit.nodeTitle,
      chapterId: unit.chapterId, chapterTitle: unit.chapterTitle, slotId: unit.slotId,
      kind, questionIds, workItems:kind === 'mastery' ? masteryWork(unit) : [],
      ...(kind === 'mastery' && unit.questionIds.length ? {supportingQuestionIds:unit.questionIds} : {}),
      ...(unit.review ? {review:true} : {}),
      minutes: DYNAMIC_TASK_MINUTES, estimatedMinutes: DYNAMIC_TASK_MINUTES,
      scoreGain: precise(unit.scoreGain), difficultyTier: unit.difficultyTier, difficultyLabel: unit.difficultyLabel,
      requiredCorrect: Math.ceil(questionIds.length * 0.9), sortOrder: index + 1, status: 'pending'
    };
  });
  const schedule = reflowDynamicPlan({ ...dates, dailyMinutes, studyMode, tasks,dayMinutes:input.dayMinutes });
  const subjectPlans = describeSubjects(pools, selected, slotBudget);
  const bufferFeasible = required.feasible && scoresAfter(goal.subjects,selected).every((mark,index) =>
    mark + EPSILON >= goal.subjects[index].bufferedTargetScore);
  const targetFeasible = required.feasible && schedule.feasible;
  const feasible = targetFeasible;
  const estimatedMinutes = tasks.length * DYNAMIC_TASK_MINUTES;
  const requiredMinutes = required.requiredCount === null ? null
    : required.requiredCount * DYNAMIC_TASK_MINUTES;
  const recommendation = buildRecommendation(goal, pools, slotBudget, maximum);
  const reason = feasible ? 'covered' : 'time_budget';
  const message = feasible ? (bufferFeasible ? '已安排目标与容错余量所需的学习任务。' : '已按目标和可用时间安排学习任务。')
    : `按当前每日可用时间与剩余天数测算，稳步可达成最高目标约为 ${recommendation.targetScore} 分，建议适当增加每日学习时间或调整目标分`;
  const baselineGreenNodeIds = [...new Set([...greens, ...pools.flatMap(pool => pool.catalogueNodes
    .filter(node => node.isGreen).map(node => node.nodeId))])];
  return {
    ...goal, ...schedule, studyMode, dailyMinutes, feasible, targetFeasible, bufferFeasible, rebalanced, priority: selection.priority,
    scoreUpperBound: upper, estimatedMinutes, requiredMinutes,
    maxFeasibleTargetScore: recommendation?.targetScore ?? null, recommendation,
    feasibility: { feasible, targetFeasible, reason, message, requiredMinutes, availableMinutes: schedule.availableMinutes },
    baselineGreenNodeIds, strategicSkipNodeIds: subjectPlans.flatMap(subject => subject.strategicSkipNodeIds),
    netNodes:tasks.length, ...practiceCounts(tasks.map(task => task.questionIds.length)),
    tierLabel: tasks.length ? PLAN_DIFFICULTY_TIERS[Math.max(...tasks.map(task => task.difficultyTier)) - 1] : '起步保分',
    plannedScore: precise(sum(subjectPlans.map(subject => subject.plannedScore))),
    subjectPlans
  };
}
