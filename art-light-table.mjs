import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
// 考点消灯 | 艺考生文化课靶向过关规划系统 (mrxu.uk)
// 全科考点目录消灯总表引擎 + 重点攻克靶向讲义与过关习题自动生成（零 AI 额度消耗）

import { accuracyLight } from './src/accuracy-light.mjs';
import { isPlannedOnly } from './src/art-measured-lights.mjs';
import { findManualNodeById, getPublicCatalogPayload } from './manual-catalog.mjs';
import { normalizeJuniorRelatedKnowledge } from './junior-math-catalog.mjs';
import { parseChineseStudy } from './chinese-study.mjs';
import { parseJuniorStudy } from './junior-study.mjs';
import {
  SUBJECT_LABELS,
  ART_TIER_CONFIG,
  classifyArtBaselineTier,
  resolveComboSubjects,
  getSeniorCatalogTree,
  resolveNodeMasteryGrade,
  defaultTodayShanghaiIso,
  addDaysIso,
  safeParseJsonArray,
  safeParseJsonObj,
  extractMathDiagramSvg,
  buildDeepStudyDigest,
  formatArtProfileRow,
  formatArtTaskRow,
  computeDailyTimeSummary,
  computeDailyVolumeTargets,
  buildExamStrategyFromMastery
} from './art-sprint-engine.mjs';
import { isArtSprintQuestionUsable } from './question-quality-gate.mjs';
import { loadPassedRecitationNodeIds } from './art-sprint-loops.mjs';
import {
  RECITATION_SECTION_ORDER,
  enrichAndOrderRecitationEntry,
  buildClozeForRecitationItem
} from './art-recitation-pack.mjs';
import {
  safeSlicePreservingMath,
  sanitizeBrokenLatexText,
  splitFirstColonOutsideMath,
  hasBrokenLatexOrOddDollar
} from './latex-math-utils.mjs';

export const CANONICAL_LIGHT_SUBJECT_ORDER = Object.freeze(['cn', 'math', 'en', 'politics', 'hist', 'geo']);

export const GRADE_TO_LIGHT_STRATEGY = Object.freeze({
  A: { light: 'green', strategyTag: '巩固保分' },
  B: { light: 'yellow', strategyTag: '强化抢分' },
  C: { light: 'red', strategyTag: '重点攻克' },
  D: { light: 'gray', strategyTag: '战略放弃' }
});

export const LIGHT_ICONS = Object.freeze({
  green: '🟢',
  yellow: '🟡',
  red: '🔴',
  gray: '⚪'
});

export const STRATEGIC_DROP_TIME_LABEL = '—（战略舍弃，不占冲刺时间）';

export function orderSubjectsCanonically(subjects = []) {
  const input = [...new Set((subjects || []).filter(k => SUBJECT_LABELS[k]))];
  const base = input.length ? input : [...CANONICAL_LIGHT_SUBJECT_ORDER];
  const rank = new Map(CANONICAL_LIGHT_SUBJECT_ORDER.map((k, i) => [k, i]));
  return [...base].sort((a, b) => {
    const ra = rank.has(a) ? rank.get(a) : 99;
    const rb = rank.has(b) ? rank.get(b) : 99;
    return ra - rb;
  });
}

export function formatShortCnDate(isoStr = '') {
  const m = String(isoStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return String(isoStr || '--');
  return `${m[2]}月${m[3]}日`;
}

export function formatMmDd(dateStr = '') {
  const m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return '';
  return `${m[2]}-${m[3]}`;
}

export function buildPlannedSlotLabel(task, subjectKey, { nodeLight = 'yellow', slotMode = '' } = {}) {
  if (!task || !task.taskDate) return '';
  const shortDate = formatShortCnDate(task.taskDate);
  if (task.taskKind === 'remedy') {
    return `${shortDate} · 红灯补救`;
  }
  if (slotMode === 'offline_lesson') {
    return `${shortDate} · 面授正课`;
  }
  if (slotMode === 'focused_drill') {
    return `${shortDate} · 专项攻坚`;
  }
  if (slotMode === 'self_practice') {
    return `${shortDate} · 自主刷题`;
  }
  const lessons = Array.isArray(task.offlineLessons) ? task.offlineLessons : [];
  const hasLesson = lessons.some(l => l && l.subjectKey === subjectKey);
  if (nodeLight === 'red') {
    return hasLesson ? `${shortDate} · 面授正课` : `${shortDate} · 专项攻坚`;
  }
  return `${shortDate} · 自主刷题`;
}

export function formatLightNodeRow(r) {
  if (!r) return null;
  const light = ['red','yellow','green'].includes(r.current_light) ? r.current_light : 'gray';
  return {
    profileId: r.profile_id,
    nodeId: r.node_id,
    subjectKey: r.subject_key,
    subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
    chapterId: r.chapter_id || '',
    chapterTitle: r.chapter_title || '',
    nodeTitle: r.node_title || '',
    difficultyLevel: r.difficulty_level || 'basic',
    sortOrder: Number(r.sort_order || 0),
    initialGrade: r.initial_grade || 'B',
    initialLight: r.initial_light || 'yellow',
    // currentLight remains the legacy scheduling priority for old planners.
    // Only measured results are eligible for learner mastery displays.
    masteryLight: isPlannedOnly(r) ? 'gray' : light,
    planningPriority: r.initial_grade || 'B',
    currentLight: light,
    strategicLocked: Boolean(r.locked_gray || r.current_light === 'locked_gray' || r.initial_grade === 'D'),
    lightIcon: LIGHT_ICONS[light] || '🟡',
    strategyTag: r.strategy_tag || '强化抢分',
    plannedTaskId: r.planned_task_id || '',
    plannedDate: r.planned_date || '',
    plannedSlotLabel: r.planned_slot_label || '',
    clearedAt: r.cleared_at || '',
    variantPassed: Boolean(r.variant_passed),
    recitationPassed: Boolean(r.recitation_passed),
    updatedAt: r.updated_at || ''
  };
}

function safeJsonParseNull(raw) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

/**
 * 持久化全科《考点目录消灯表》并与总计划/每日排课联动
 */
export async function syncProfileLightTable(db, {
  profileRow,
  tasks = null,
  preserveCleared = true
} = {}) {
  if (!db || !profileRow?.profile_id) return null;

  const profileId = profileRow.profile_id;
  const today = defaultTodayShanghaiIso();
  const rawSelected = safeParseJsonArray(profileRow.selected_subjects_json);
  const { comboSubjects } = resolveComboSubjects(profileRow.subject_combo, rawSelected);
  // 若有额外选中科目，合并后按六科标准顺序排列
  const allTargetSubjects = orderSubjectsCanonically(
    rawSelected.length ? [...new Set([...comboSubjects, ...rawSelected])] : comboSubjects
  );
  const rawNodeMastery = safeParseJsonObj(profileRow.node_mastery_json);
  const workloadBudgetObj = safeParseJsonObj(profileRow.workload_budget_json);
  const qDiag = workloadBudgetObj?.questionDiagnosis || workloadBudgetObj?.strategyTable?.questionDiagnosis || null;
  const hasQDiagDrive = Boolean(qDiag && (qDiag.hasDetailedStart || qDiag.hasPersonalTargetOverrides));
  const nodeMastery = hasQDiagDrive
    ? {
      chapters: { ...(qDiag.derivedNodeMastery?.chapters || {}), ...(rawNodeMastery.chapters || {}) },
      nodes: { ...(rawNodeMastery.nodes || {}) }
    }
    : rawNodeMastery;
  const tierConfig = ART_TIER_CONFIG[profileRow.baseline_tier] || classifyArtBaselineTier(profileRow.baseline_total_score);
  const targetScore = Number(profileRow.current_target_score || profileRow.target_total_score || 400);
  const skippedSet = new Set(safeParseJsonArray(profileRow.skipped_nodes_json));
  const subjectTargetMap = workloadBudgetObj?.strategyTable?.targetMap || null;

  const taskRows = Array.isArray(tasks)
    ? tasks.map(t => (t && t.taskId ? t : formatArtTaskRow(t))).filter(Boolean)
    : await db.prepare(
      `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
    ).bind(profileId).all().then(r => (r?.results || []).map(formatArtTaskRow)).catch(() => []);

  const prevMap = new Map();
  const prevRes = await db.prepare(
    `SELECT * FROM art_node_light_table WHERE profile_id = ? AND (?=1 OR strategy_tag IN ('大考核验','周测核验'))`
  ).bind(profileId, Number(preserveCleared)).all().catch(() => ({ results: [] }));
  for (const r of (prevRes?.results || [])) {
    prevMap.set(r.node_id, r);
  }

  // 从已批改通过/二次消灯通过的任务以及核验通过的背诵记录同步过关时间
  const implicitlyClearedAt = new Map();
  for (const t of taskRows) {
    const total = t.questionIds?.length || 0;
    const passedTask = t.reclearPassed || (t.status === 'graded' && !t.redLightTriggered &&
      accuracyLight(total - (t.wrongQIds?.length || 0), total) === 'green');
    if (!passedTask) continue;
    const clearDate = formatMmDd(t.reclearPassedAt || t.gradedAt || t.taskDate || today)
      ? (String(t.reclearPassedAt || t.gradedAt || t.taskDate || today).slice(0, 10))
      : today;
    for (const nid of (t.plannedNodes || [])) {
      if (nid && !implicitlyClearedAt.has(nid)) {
        implicitlyClearedAt.set(nid, clearDate);
      }
    }
  }
  const passedRecitNodes = await loadPassedRecitationNodeIds(db, profileId).catch(() => []);
  for (const nid of passedRecitNodes) {
    if (nid && !implicitlyClearedAt.has(nid)) {
      implicitlyClearedAt.set(nid, today);
    }
  }

  // 严格锁定当前冲刺方案的起止日期窗口，禁止排入周期外日期（如 11月27日）
  const profileStart = /^\d{4}-\d{2}-\d{2}$/.test(String(profileRow.start_date || '')) ? String(profileRow.start_date) : '';
  const profileEnd = /^\d{4}-\d{2}-\d{2}$/.test(String(profileRow.end_date || '')) ? String(profileRow.end_date) : '';
  const isInPlanRange = (iso) => {
    const d = String(iso || '').trim();
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false;
    if (profileStart && d < profileStart) return false;
    if (profileEnd && d > profileEnd) return false;
    return true;
  };
  const byChronoOrder = (a, b) => (a.taskDate || '').localeCompare(b.taskDate || '') || (a.dayIndex - b.dayIndex);

  const rawStudyOnly = taskRows.filter(t => t.taskKind === 'study');
  const inRangeStudyOnly = rawStudyOnly.filter(t => isInPlanRange(t.taskDate));
  const onlyStudyTasks = (inRangeStudyOnly.length ? inRangeStudyOnly : rawStudyOnly).slice().sort(byChronoOrder);

  const rawActiveAll = taskRows.filter(t => t.taskKind === 'study' || t.taskKind === 'remedy');
  const inRangeActiveAll = rawActiveAll.filter(t => isInPlanRange(t.taskDate));
  const activeStudyTasks = (inRangeActiveAll.length ? inRangeActiveAll : rawActiveAll).slice().sort(byChronoOrder);

  const directTaskBind = new Map();
  for (const t of activeStudyTasks) {
    for (const nid of (t.plannedNodes || [])) {
      if (!nid) continue;
      const existing = directTaskBind.get(nid);
      if (!existing) {
        directTaskBind.set(nid, t);
      } else if (existing.redLightTriggered && !existing.reclearPassed && t.status === 'pending') {
        directTaskBind.set(nid, t);
      }
    }
  }

  const lessonDaysBySubj = new Map();
  const practiceDaysBySubj = new Map();
  for (const sk of allTargetSubjects) {
    lessonDaysBySubj.set(sk, []);
    practiceDaysBySubj.set(sk, []);
  }
  for (const t of onlyStudyTasks) {
    const lessons = Array.isArray(t.offlineLessons) ? t.offlineLessons : [];
    const lessonSubjs = new Set(lessons.map(l => l.subjectKey).filter(Boolean));
    const daySubjs = new Set([...(t.subjectKeys || []), ...lessonSubjs]);
    for (const sk of lessonSubjs) {
      if (!lessonDaysBySubj.has(sk)) lessonDaysBySubj.set(sk, []);
      lessonDaysBySubj.get(sk).push(t);
    }
    for (const sk of daySubjs) {
      if (!practiceDaysBySubj.has(sk)) practiceDaysBySubj.set(sk, []);
      practiceDaysBySubj.get(sk).push(t);
    }
  }
  for (const list of lessonDaysBySubj.values()) list.sort(byChronoOrder);
  for (const list of practiceDaysBySubj.values()) list.sort(byChronoOrder);

  const catalog = getSeniorCatalogTree(allTargetSubjects);
  const rowsToInsert = [];

  let globalOrder = 0;
  for (const sk of allTargetSubjects) {
    const subj = catalog[sk];
    if (!subj) continue;

    // 按目录章节自然顺序 (chapterOrder ASC, nodeOrder ASC) 收集并锁定排序
    const subjNodes = [];
    const chapters = Array.isArray(subj.chapters) ? subj.chapters : [];
    for (let chIdx = 0; chIdx < chapters.length; chIdx += 1) {
      const ch = chapters[chIdx];
      const items = Array.isArray(ch.items) ? ch.items : [];
      for (let itemIdx = 0; itemIdx < items.length; itemIdx += 1) {
        const it = items[itemIdx];
        globalOrder += 1;
        const { grade, difficultyLevel } = resolveNodeMasteryGrade(it, nodeMastery, {
          baselineTier: tierConfig.tier,
          targetTotalScore: targetScore,
          subjectTargetScore: subjectTargetMap?.[sk] ?? null
        });
        const effGrade = skippedSet.has(it.nodeId) ? 'D' : grade;
        const baseMapping = GRADE_TO_LIGHT_STRATEGY[effGrade] || GRADE_TO_LIGHT_STRATEGY.B;

        const prev = prevMap.get(it.nodeId);
        const implicitDate = implicitlyClearedAt.get(it.nodeId) || '';
        const wasManuallyCleared = Boolean(
          prev && (prev.current_light === 'green' && (prev.cleared_at || prev.variant_passed || prev.recitation_passed))
        );
        const isClearedNow = effGrade !== 'D' && (effGrade === 'A' || wasManuallyCleared || Boolean(implicitDate));

        let currentLight = baseMapping.light;
        let strategyTag = baseMapping.strategyTag;
        let clearedAt = '';
        let variantPassed = prev?.variant_passed ? 1 : 0;
        let recitationPassed = prev?.recitation_passed ? 1 : 0;

        if (isClearedNow) {
          currentLight = 'green';
          strategyTag = '巩固保分';
          if (effGrade !== 'A') {
            clearedAt = (prev?.cleared_at || implicitDate || today).slice(0, 10);
          }
        }
        const major = ['大考核验', '周测核验'].includes(prev?.strategy_tag) ? prev : null;
        if (major) {
          currentLight = major.current_light;
          strategyTag = major.strategy_tag;
          clearedAt = major.cleared_at;
          variantPassed = major.variant_passed;
        }

        subjNodes.push({
          profileId,
          nodeId: it.nodeId,
          subjectKey: sk,
          chapterId: ch.chapterId || it.chapterId || '',
          chapterTitle: ch.title || '',
          nodeTitle: it.title || '',
          difficultyLevel: difficultyLevel || it.difficultyLevel || 'basic',
          chapterOrder: Number(ch.sortOrder ?? chIdx),
          nodeOrder: Number(it.sortOrder ?? itemIdx),
          sortOrder: globalOrder,
          initialGrade: effGrade,
          initialLight: baseMapping.light,
          currentLight,
          strategyTag,
          clearedAt,
          variantPassed,
          recitationPassed,
          redSinceAt: major?.red_since_at || '',
          reviewQueueStatus: major?.review_queue_status || 'none'
        });
      }
    }

    subjNodes.sort((a, b) => (a.chapterOrder - b.chapterOrder) || (a.nodeOrder - b.nodeOrder) || (a.sortOrder - b.sortOrder));

    // 严格按章节自然正序 × 时间轴锚点插值排期：确保计划日期随章节进度单调递增，红灯优先占正课，黄灯绑自主刷题
    const lessonTasks = lessonDaysBySubj.get(sk) || [];
    const subjPracticeTasks = practiceDaysBySubj.get(sk) || [];
    const rawPool = subjPracticeTasks.length
      ? subjPracticeTasks
      : (onlyStudyTasks.length ? onlyStudyTasks : activeStudyTasks);
    const mergedTimelineMap = new Map();
    for (const t of rawPool) mergedTimelineMap.set(t.taskId, t);
    for (const t of lessonTasks) mergedTimelineMap.set(t.taskId, t);
    const timelineTasks = [...mergedTimelineMap.values()].sort(byChronoOrder);
    const taskToTimelineIdx = new Map(timelineTasks.map((t, idx) => [t.taskId, idx]));

    const activeNodes = subjNodes.filter(n => n.currentLight === 'red' || n.currentLight === 'yellow');
    const scheduledPlanByNodeId = new Map();

    if (timelineTasks.length > 0 && activeNodes.length > 0) {
      const M = activeNodes.length;
      const redPositions = [];
      for (let i = 0; i < M; i += 1) {
        if (activeNodes[i].currentLight === 'red') redPositions.push(i);
      }
      const R = redPositions.length;
      const L = lessonTasks.length;
      const K = Math.min(R, L);

      const anchors = [];
      const anchorByPos = new Map();
      for (let j = 0; j < K; j += 1) {
        const pos = redPositions[Math.floor((j * R) / K)];
        const lTask = lessonTasks[Math.floor((j * L) / K)];
        const tIdx = taskToTimelineIdx.get(lTask.taskId) ?? 0;
        anchors.push({ pos, tIdx, task: lTask });
        anchorByPos.set(pos, lTask);
      }

      const endTIdx = timelineTasks.length - 1;
      let aPtr = 0;
      for (let i = 0; i < M; i += 1) {
        const node = activeNodes[i];
        while (aPtr < anchors.length && anchors[aPtr].pos < i) aPtr += 1;

        if (anchorByPos.has(i)) {
          const lTask = anchorByPos.get(i);
          scheduledPlanByNodeId.set(node.nodeId, { task: lTask, slotMode: 'offline_lesson' });
          continue;
        }

        const prevAnchor = aPtr > 0 ? anchors[aPtr - 1] : { pos: -1, tIdx: 0 };
        const nextAnchor = aPtr < anchors.length ? anchors[aPtr] : { pos: M, tIdx: endTIdx };
        const posSpan = Math.max(1, nextAnchor.pos - prevAnchor.pos);
        const posOffset = i - prevAnchor.pos;
        const rawTIdx = prevAnchor.tIdx + Math.floor(((nextAnchor.tIdx - prevAnchor.tIdx) * posOffset) / posSpan);
        const clampedTIdx = Math.min(nextAnchor.tIdx, Math.max(prevAnchor.tIdx, rawTIdx));
        const chosenTask = timelineTasks[clampedTIdx] || timelineTasks[timelineTasks.length - 1];
        const slotMode = node.currentLight === 'red' ? 'focused_drill' : 'self_practice';
        scheduledPlanByNodeId.set(node.nodeId, { task: chosenTask, slotMode });
      }
    }

    for (const n of subjNodes) {
      let plannedTaskId = '';
      let plannedDate = '';
      let plannedSlotLabel = '';

      if (n.currentLight === 'gray') {
        plannedSlotLabel = STRATEGIC_DROP_TIME_LABEL;
      } else if (n.currentLight === 'green') {
        if (n.clearedAt) {
          plannedDate = n.clearedAt;
          plannedSlotLabel = `已于 ${formatMmDd(n.clearedAt)} 消灯过关`;
        } else {
          const bound = directTaskBind.get(n.nodeId);
          plannedTaskId = bound?.taskId || '';
          plannedDate = bound?.taskDate || '';
          plannedSlotLabel = '起步已掌握（定期保温）';
        }
      } else {
        const planInfo = scheduledPlanByNodeId.get(n.nodeId) || null;
        if (planInfo?.task) {
          plannedTaskId = planInfo.task.taskId;
          plannedDate = planInfo.task.taskDate;
          plannedSlotLabel = buildPlannedSlotLabel(planInfo.task, sk, {
            nodeLight: n.currentLight,
            slotMode: planInfo.slotMode
          });
        } else {
          plannedSlotLabel = '待排入冲刺周计划';
        }
      }

      rowsToInsert.push({
        ...n,
        plannedTaskId,
        plannedDate,
        plannedSlotLabel
      });
    }
  }

  // 删除已切换组合后多余的科目记录
  if (allTargetSubjects.length) {
    const ph = allTargetSubjects.map(() => '?').join(',');
    await db.prepare(
      `DELETE FROM art_node_light_table WHERE profile_id = ? AND subject_key NOT IN (${ph})`
    ).bind(profileId, ...allTargetSubjects).run().catch(() => {});
  }

  // 遵守 D1 100 绑定参数限制：每条 SQL 插入 5 行（5 × 20 = 100）。
  const stmts = [];
  for (let i = 0; i < rowsToInsert.length; i += 5) {
    const chunk = rowsToInsert.slice(i, i + 5);
    const valuesSql = chunk
      .map(() => `(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`)
      .join(', ');
    const binds = [];
    for (const r of chunk) {
      binds.push(
        r.profileId, r.nodeId, r.subjectKey, r.chapterId, r.chapterTitle,
        r.nodeTitle, r.difficultyLevel, r.sortOrder,
        r.initialGrade, r.initialLight, r.currentLight, r.strategyTag,
        r.plannedTaskId, r.plannedDate, r.plannedSlotLabel, r.clearedAt,
        r.variantPassed, r.recitationPassed, r.redSinceAt, r.reviewQueueStatus
      );
    }
    stmts.push(
      db.prepare(
        `INSERT OR REPLACE INTO art_node_light_table (
          profile_id, node_id, subject_key, chapter_id, chapter_title,
          node_title, difficulty_level, sort_order,
          initial_grade, initial_light, current_light, strategy_tag,
          planned_task_id, planned_date, planned_slot_label, cleared_at,
          variant_passed, recitation_passed, red_since_at, review_queue_status, updated_at
        ) VALUES ${valuesSql}`
      ).bind(...binds)
    );
  }

  for (let i = 0; i < stmts.length; i += 60) {
    await db.batch(stmts.slice(i, i + 60));
  }

  return await getProfileLightSummary(db, profileRow, { tasks: taskRows, ensureInit: false });
}

export function computeExpectedScoreSummary({
  baselineScore = 320,
  targetScore = 400,
  initialActiveCount = 0,
  clearedActiveCount = 0
} = {}) {
  const base = Math.round(Number(baselineScore || 320));
  const target = Math.max(base, Math.round(Number(targetScore || 400)));
  const ratio = initialActiveCount > 0 ? Math.min(1, Math.max(0, clearedActiveCount / initialActiveCount)) : 0;
  const maxGain = Math.max(0, target - base);
  const rawGain = maxGain * ratio;
  // 哪怕只消掉 1 个红/黄灯卡点，只要存在提分空间就给予至少 +1 分正反馈，上限严格封顶 target
  const scoreGain = clearedActiveCount > 0 && maxGain > 0
    ? Math.min(maxGain, Math.max(1, Math.ceil(rawGain)))
    : 0;
  const currentExpectedScore = base + scoreGain;
  const clearPct = initialActiveCount > 0
    ? (clearedActiveCount > 0 ? Math.max(0.1, Number((ratio * 100).toFixed(1))) : 0)
    : 0;
  return {
    baselineScore: base,
    targetScore: target,
    currentExpectedScore,
    scoreGain,
    clearPct
  };
}

export async function getProfileLightSummary(db, profileRow, {
  tasks = null,
  ensureInit = true
} = {}) {
  if (!db || !profileRow?.profile_id) return null;
  const profileId = profileRow.profile_id;

  let statsRes = await db.prepare(
    `SELECT subject_key, initial_light, current_light, COUNT(*) AS cnt
     FROM art_node_light_table
     WHERE profile_id = ?
     GROUP BY subject_key, initial_light, current_light`
  ).bind(profileId).all().catch(() => ({ results: [] }));

  if (!(statsRes?.results || []).length && ensureInit) {
    return await syncProfileLightTable(db, { profileRow, tasks, preserveCleared: false });
  }

  if (ensureInit) {
    const pStart = /^\d{4}-\d{2}-\d{2}$/.test(String(profileRow.start_date || '')) ? String(profileRow.start_date) : '';
    const pEnd = /^\d{4}-\d{2}-\d{2}$/.test(String(profileRow.end_date || '')) ? String(profileRow.end_date) : '';
    const staleRow = await db.prepare(
      `SELECT node_id FROM art_node_light_table
       WHERE profile_id = ?
         AND current_light IN ('red', 'yellow')
         AND (
           planned_slot_label LIKE '%（%'
           OR planned_slot_label LIKE '%上午%'
           OR planned_slot_label LIKE '%下午%'
           OR planned_slot_label LIKE '%晚间%'
           OR (? != '' AND planned_date != '' AND planned_date < ?)
           OR (? != '' AND planned_date != '' AND planned_date > ?)
         )
       LIMIT 1`
    ).bind(profileId, pStart, pStart, pEnd, pEnd).first().catch(() => null);
    if (staleRow) {
      return await syncProfileLightTable(db, { profileRow, tasks, preserveCleared: true });
    }
  }

  const rawSelected = safeParseJsonArray(profileRow.selected_subjects_json);
  const { comboSubjects } = resolveComboSubjects(profileRow.subject_combo, rawSelected);
  const subjOrder = orderSubjectsCanonically(
    rawSelected.length ? [...new Set([...comboSubjects, ...rawSelected])] : comboSubjects
  );

  const bySubj = new Map();
  for (const sk of subjOrder) {
    bySubj.set(sk, {
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk] || sk,
      totalNodes: 0,
      greenCount: 0,
      yellowCount: 0,
      redCount: 0,
      grayCount: 0,
      initialRedCount: 0,
      initialYellowCount: 0,
      clearedFromActiveCount: 0
    });
  }

  for (const r of (statsRes?.results || [])) {
    if (!bySubj.has(r.subject_key)) {
      bySubj.set(r.subject_key, {
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        totalNodes: 0,
        greenCount: 0,
        yellowCount: 0,
        redCount: 0,
        grayCount: 0,
        initialRedCount: 0,
        initialYellowCount: 0,
        clearedFromActiveCount: 0
      });
    }
    const s = bySubj.get(r.subject_key);
    const cnt = Number(r.cnt || 0);
    s.totalNodes += cnt;
    if (r.current_light === 'green') s.greenCount += cnt;
    else if (r.current_light === 'yellow') s.yellowCount += cnt;
    else if (r.current_light === 'red') s.redCount += cnt;
    else if (r.current_light === 'gray') s.grayCount += cnt;

    if (r.initial_light === 'red') s.initialRedCount += cnt;
    if (r.initial_light === 'yellow') s.initialYellowCount += cnt;
    if ((r.initial_light === 'red' || r.initial_light === 'yellow') && r.current_light === 'green') {
      s.clearedFromActiveCount += cnt;
    }
  }

  const totals = {
    totalNodes: 0,
    greenCount: 0,
    yellowCount: 0,
    redCount: 0,
    grayCount: 0,
    initialRedCount: 0,
    initialYellowCount: 0,
    initialActiveCount: 0,
    clearedFromActiveCount: 0
  };

  const subjects = [];
  for (const sk of subjOrder) {
    const s = bySubj.get(sk);
    if (!s) continue;
    totals.totalNodes += s.totalNodes;
    totals.greenCount += s.greenCount;
    totals.yellowCount += s.yellowCount;
    totals.redCount += s.redCount;
    totals.grayCount += s.grayCount;
    totals.initialRedCount += s.initialRedCount;
    totals.initialYellowCount += s.initialYellowCount;
    totals.clearedFromActiveCount += s.clearedFromActiveCount;

    const denom = Math.max(1, s.totalNodes);
    const greenPct = Number(((s.greenCount / denom) * 100).toFixed(1));
    const yellowPct = Number(((s.yellowCount / denom) * 100).toFixed(1));
    const redPct = Number(((s.redCount / denom) * 100).toFixed(1));
    const grayPct = Number(Math.max(0, 100 - greenPct - yellowPct - redPct).toFixed(1));
    const subjActive = s.initialRedCount + s.initialYellowCount;

    subjects.push({
      ...s,
      greenPct,
      yellowPct,
      redPct,
      grayPct,
      clearPct: subjActive > 0 ? Number(((s.clearedFromActiveCount / subjActive) * 100).toFixed(1)) : 0
    });
  }

  totals.initialActiveCount = totals.initialRedCount + totals.initialYellowCount;

  const scoreSummary = computeExpectedScoreSummary({
    baselineScore: profileRow.baseline_total_score,
    targetScore: profileRow.current_target_score || profileRow.target_total_score,
    initialActiveCount: totals.initialActiveCount,
    clearedActiveCount: totals.clearedFromActiveCount
  });

  return {
    ...scoreSummary,
    totals,
    subjects
  };
}

export async function queryProfileLightNodes(db, {
  profileRow,
  subjectKey = '',
  filter = 'all',
  search = '',
  page = 1,
  pageSize = 50,
  todayDate = ''
} = {}) {
  if (!db || !profileRow?.profile_id) {
    return { summary: null, nodes: [], totalFiltered: 0, page: 1, pageSize: 50, totalPages: 1 };
  }

  const summary = await getProfileLightSummary(db, profileRow, { ensureInit: true });
  const profileId = profileRow.profile_id;
  const cleanSubj = SUBJECT_LABELS[subjectKey] ? subjectKey : '';
  const safePage = Math.max(1, Math.trunc(Number(page || 1)));
  const safePageSize = Math.max(10, Math.min(200, Math.trunc(Number(pageSize || 50))));
  const normFilter = filter === 'upcoming' ? 'upcoming_week' : filter;
  const cleanFilter = ['all', 'pending', 'red_yellow', 'red', 'yellow', 'green', 'gray', 'upcoming_week'].includes(normFilter) ? normFilter : 'all';
  const cleanSearch = String(search || '').trim();

  const whereClauses = ['profile_id = ?'];
  const binds = [profileId];

  if (cleanSubj) {
    whereClauses.push('subject_key = ?');
    binds.push(cleanSubj);
  }

  if (['red', 'yellow', 'green', 'gray'].includes(cleanFilter)) {
    whereClauses.push('current_light = ?');
    binds.push(cleanFilter);
  } else if (cleanFilter === 'pending' || cleanFilter === 'red_yellow') {
    whereClauses.push(`current_light IN ('red', 'yellow')`);
  } else if (cleanFilter === 'upcoming_week') {
    const baseToday = todayDate || defaultTodayShanghaiIso();
    const startWindow = (profileRow.start_date && profileRow.start_date > baseToday)
      ? profileRow.start_date
      : baseToday;
    const endWindow = addDaysIso(startWindow, 7);
    whereClauses.push(`current_light IN ('red', 'yellow') AND planned_date != '' AND planned_date >= ? AND planned_date <= ?`);
    binds.push(startWindow, endWindow);
  }

  if (cleanSearch) {
    whereClauses.push(`(chapter_title LIKE ? OR node_title LIKE ?)`);
    const pat = `%${cleanSearch}%`;
    binds.push(pat, pat);
  }

  const whereSql = whereClauses.join(' AND ');
  const countRow = await db.prepare(
    `SELECT COUNT(*) AS cnt FROM art_node_light_table WHERE ${whereSql}`
  ).bind(...binds).first().catch(() => ({ cnt: 0 }));
  const totalFiltered = Number(countRow?.cnt || 0);
  const totalPages = Math.max(1, Math.ceil(totalFiltered / safePageSize));
  const clampedPage = Math.min(safePage, totalPages);
  const offset = (clampedPage - 1) * safePageSize;

  const orderSql = cleanFilter === 'upcoming_week'
    ? `ORDER BY planned_date ASC, sort_order ASC`
    : ((cleanFilter === 'pending' || cleanFilter === 'red_yellow')
      ? `ORDER BY CASE WHEN current_light = 'red' THEN 0 ELSE 1 END, sort_order ASC`
      : `ORDER BY sort_order ASC`);

  const rowsRes = await db.prepare(
    `SELECT * FROM art_node_light_table WHERE ${whereSql} ${orderSql} LIMIT ? OFFSET ?`
  ).bind(...binds, safePageSize, offset).all().catch(() => ({ results: [] }));

  const lockedMap = await getStubbornLockedNodeMap(db, profileId);
  const annotatedNodes = (rowsRes?.results || []).map(r => {
    const fmt = formatLightNodeRow(r);
    const lk = lockedMap.get(fmt.nodeId);
    return {
      ...fmt,
      stubbornLocked: Boolean(lk),
      stubbornCount: Number(lk?.totalLocked || 0)
    };
  });

  return {
    summary,
    nodes: annotatedNodes,
    totalFiltered,
    page: clampedPage,
    pageSize: safePageSize,
    totalPages
  };
}

/**
 * 统计处于【特别死磕专区】尚未通关（错题或红灯背诵未清零）的考点锁定状态
 */
export async function getStubbornLockedNodeMap(db, profileId) {
  const locked = new Map();
  if (!db || !profileId) return locked;

  const wrongRes = await db.prepare(
    `SELECT manual_node_id, COUNT(*) AS cnt
     FROM art_wrong_book
     WHERE profile_id = ? AND status = 'stubborn' AND manual_node_id != ''
     GROUP BY manual_node_id`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  for (const r of (wrongRes?.results || [])) {
    const nid = String(r.manual_node_id || '').trim();
    const cnt = Number(r.cnt || 0);
    if (!nid || cnt <= 0) continue;
    const prev = locked.get(nid) || { wrongCount: 0, recitCount: 0, totalLocked: 0 };
    prev.wrongCount += cnt;
    prev.totalLocked += cnt;
    locked.set(nid, prev);
  }

  const recRes = await db.prepare(
    `SELECT b.manual_node_id AS node_id, COUNT(*) AS cnt
     FROM art_recitation_logs l
     LEFT JOIN art_recitation_bank b ON b.item_id = l.item_id
     WHERE l.profile_id = ? AND l.is_red_light = 1 AND l.verify_status = 'pending'
       AND COALESCE(b.manual_node_id, '') != ''
     GROUP BY b.manual_node_id`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  for (const r of (recRes?.results || [])) {
    const nid = String(r.node_id || '').trim();
    const cnt = Number(r.cnt || 0);
    if (!nid || cnt <= 0) continue;
    const prev = locked.get(nid) || { wrongCount: 0, recitCount: 0, totalLocked: 0 };
    prev.recitCount += cnt;
    prev.totalLocked += cnt;
    locked.set(nid, prev);
  }

  return locked;
}

/**
 * 错题或背诵未过关触发时，将对应考点降级/保持为 🔴 红灯并可置顶挂载至面授优先讲评日
 */
export async function demoteNodesToRedInD1(db, {
  profileRow,
  nodeIds = [],
  reasonLabel = '重点攻克（死磕锁定）',
  priorityTaskRow = null,
  preserveLockedGray = false
} = {}) {
  if (!db || !profileRow?.profile_id) return { demotedCount: 0 };
  const cleanIds = [...new Set((nodeIds || []).map(String).filter(Boolean))];
  if (!cleanIds.length) return { demotedCount: 0 };

  await getProfileLightSummary(db, profileRow, { ensureInit: true });
  const mmdd = priorityTaskRow?.task_date ? formatMmDd(priorityTaskRow.task_date) : '';
  const hasPriorityOffline = Boolean(priorityTaskRow?.task_id && safeParseJsonArray(priorityTaskRow.offline_lessons_json).length > 0);
  const slotLbl = hasPriorityOffline && mmdd ? `${mmdd} · 面授正课（优先讲评）` : '';

  let demotedCount = 0;
  for (let i = 0; i < cleanIds.length; i += 40) {
    const chunk = cleanIds.slice(i, i + 40);
    const ph = chunk.map(() => '?').join(',');
    const protectedFilter = preserveLockedGray ? ' AND COALESCE(locked_gray,0) = 0' : '';
    const sql = slotLbl
      ? `UPDATE art_node_light_table
         SET current_light = 'red',
             strategy_tag = ?,
             cleared_at = '',
             variant_passed = 0,
             planned_task_id = ?,
             planned_date = ?,
             planned_slot_label = ?,
             updated_at = datetime('now')
         WHERE profile_id = ? AND node_id IN (${ph})${protectedFilter}`
      : `UPDATE art_node_light_table
         SET current_light = 'red',
             strategy_tag = ?,
             cleared_at = '',
             variant_passed = 0,
             updated_at = datetime('now')
         WHERE profile_id = ? AND node_id IN (${ph})${protectedFilter}`;
    const binds = slotLbl
      ? [reasonLabel, priorityTaskRow.task_id, priorityTaskRow.task_date, slotLbl, profileRow.profile_id, ...chunk]
      : [reasonLabel, profileRow.profile_id, ...chunk];
    const res = await db.prepare(sql).bind(...binds).run().catch(() => ({ meta: { changes: 0 } }));
    demotedCount += Number(res?.meta?.changes || 0);
  }
  return { demotedCount };
}

export async function clearLightNodesInD1(db, {
  profileRow,
  nodeIds = [],
  variantPassed = true,
  recitationPassed = true,
  clearedDate = ''
} = {}) {
  if (!db || !profileRow?.profile_id) {
    throw new Error('缺少冲刺档案 profileId。');
  }
  const cleanIds = [...new Set((nodeIds || []).map(String).filter(Boolean))];
  if (!cleanIds.length) {
    throw new Error('请至少选择 1 个已达标考点节点进行消灯。');
  }

  // 确保消灯表已初始化
  await getProfileLightSummary(db, profileRow, { ensureInit: true });

  // 特别死磕锁定校验：只要考点下仍有未移出死磕专区的错题/红灯背诵，严禁手动强行点绿！
  const lockedMap = await getStubbornLockedNodeMap(db, profileRow.profile_id);
  const lockedBlockedNodeIds = cleanIds.filter(nid => lockedMap.has(nid));
  const allowedIds = cleanIds.filter(nid => !lockedMap.has(nid));
  if (!allowedIds.length && lockedBlockedNodeIds.length) {
    const lockErr = new Error('该考点下仍有未清零的【特别死磕专区】错题或红灯背诵项，已锁定红灯状态，请先完成2轮过关再消灯！');
    lockErr.code = 'stubborn_locked';
    throw lockErr;
  }

  const today = (clearedDate || defaultTodayShanghaiIso()).slice(0, 10);
  const mmdd = formatMmDd(today) || today.slice(5, 10);
  const slotLabel = `已于 ${mmdd} 消灯过关`;

  let clearedCount = 0;
  for (let i = 0; i < allowedIds.length; i += 40) {
    const chunk = allowedIds.slice(i, i + 40);
    const ph = chunk.map(() => '?').join(',');
    const res = await db.prepare(
      `UPDATE art_node_light_table
       SET current_light = 'green',
           strategy_tag = '巩固保分',
           cleared_at = CASE WHEN cleared_at = '' THEN ? ELSE cleared_at END,
           planned_date = CASE WHEN cleared_at = '' THEN ? ELSE planned_date END,
           planned_slot_label = ?,
           variant_passed = CASE WHEN ? THEN 1 ELSE variant_passed END,
           recitation_passed = CASE WHEN ? THEN 1 ELSE recitation_passed END,
           updated_at = datetime('now')
       WHERE profile_id = ? AND current_light IN ('red', 'yellow') AND node_id IN (${ph})`
    ).bind(
      today,
      today,
      slotLabel,
      variantPassed ? 1 : 0,
      recitationPassed ? 1 : 0,
      profileRow.profile_id,
      ...chunk
    ).run();
    clearedCount += Number(res?.meta?.changes || 0);
  }

  const summary = await getProfileLightSummary(db, profileRow, { ensureInit: false });
  if (summary) {
    const expected = Number(summary.currentExpectedScore || profileRow.baseline_total_score || 320);
    const prevLow = Number(profileRow.projected_score_low || profileRow.baseline_total_score || 320);
    const nextLow = Math.max(prevLow, Math.max(summary.baselineScore, expected - 10));
    const nextHigh = Math.max(nextLow + 15, Math.min(750, expected + 12));
    const nextPct = Math.max(Number(profileRow.progress_pct || 0), Number(summary.clearPct || 0));

    await db.prepare(
      `UPDATE art_student_profiles
       SET progress_pct = ?,
           projected_score_low = ?,
           projected_score_high = ?,
           updated_at = datetime('now')
       WHERE profile_id = ?`
    ).bind(nextPct, nextLow, nextHigh, profileRow.profile_id).run().catch(() => {});
  }

  const updatedProfRow = await db.prepare(
    `SELECT * FROM art_student_profiles WHERE profile_id = ?`
  ).bind(profileRow.profile_id).first();

  return {
    clearedCount,
    lockedBlockedNodeIds,
    summary,
    profile: formatArtProfileRow(updatedProfRow || profileRow)
  };
}

export async function getLessonNodeTagsForTask(db, {
  profileRow,
  taskRow
} = {}) {
  if (!db || !profileRow?.profile_id || !taskRow) {
    return { bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] };
  }
  await getProfileLightSummary(db, profileRow, { ensureInit: true });

  const taskId = taskRow.task_id || taskRow.taskId || '';
  const taskDate = taskRow.task_date || taskRow.taskDate || '';
  const pkt = safeParseJsonObj(taskRow.task_packet_json);
  const priorityIdsArr = [...new Set((pkt.priorityLectureNodeIds || []).map(String).filter(Boolean))];
  const priorityNodeSet = new Set(priorityIdsArr);
  const priorityRowsBySubj = new Map();
  if (priorityIdsArr.length) {
    for (let i = 0; i < priorityIdsArr.length; i += 40) {
      const ch = priorityIdsArr.slice(i, i + 40);
      const ph = ch.map(() => '?').join(',');
      const pRes = await db.prepare(
        `SELECT * FROM art_node_light_table WHERE profile_id = ? AND node_id IN (${ph})`
      ).bind(profileRow.profile_id, ...ch).all().catch(() => ({ results: [] }));
      for (const r of (pRes?.results || [])) {
        if (!priorityRowsBySubj.has(r.subject_key)) priorityRowsBySubj.set(r.subject_key, []);
        priorityRowsBySubj.get(r.subject_key).push(r);
      }
    }
  }

  const lessons = safeParseJsonArray(taskRow.offline_lessons_json ?? taskRow.offlineLessons);
  const subjs = [...new Set(lessons.map(l => l?.subjectKey).filter(Boolean))];
  const fallbackSubjs = safeParseJsonArray(taskRow.subject_keys_json ?? taskRow.subjectKeys);
  const allSubj = [...new Set([...subjs, ...fallbackSubjs, ...priorityRowsBySubj.keys()])];
  if (!allSubj.length) {
    return { bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] };
  }

  const lockedMap = await getStubbornLockedNodeMap(db, profileRow.profile_id).catch(() => new Map());
  const bySubject = {};
  const targetNodeIdsBySubject = {};
  const targetNodeIds = [];
  const globalSeenIds = new Set();

  for (const sk of allSubj) {
    // 优先抽取已排入本学习日任务、且处于红/黄灯的节点；若有昨日错题优先讲评节点则置顶；严格按 node_id 与规范化节点标题去重
    const rowsRes = await db.prepare(
      `SELECT * FROM art_node_light_table
       WHERE profile_id = ? AND subject_key = ? AND current_light IN ('red', 'yellow')
       ORDER BY
         (CASE WHEN planned_task_id = ? THEN 0 WHEN planned_date = ? THEN 1 ELSE 2 END) ASC,
         (CASE WHEN current_light = 'red' THEN 0 ELSE 1 END) ASC,
         sort_order ASC
       LIMIT 20`
    ).bind(profileRow.profile_id, sk, taskId, taskDate).all().catch(() => ({ results: [] }));

    const mergedRaw = [...(priorityRowsBySubj.get(sk) || []), ...(rowsRes?.results || [])];
    const formattedList = mergedRaw.map(raw => {
      const fmt = formatLightNodeRow(raw);
      const isPrio = priorityNodeSet.has(fmt.nodeId) || String(fmt.plannedSlotLabel || '').includes('优先讲评');
      const lk = lockedMap.get(fmt.nodeId);
      return {
        ...fmt,
        isPriorityWrongPoint: Boolean(isPrio),
        stubbornLocked: Boolean(lk),
        stubbornCount: Number(lk?.totalLocked || 0)
      };
    });
    formattedList.sort((a, b) => {
      if (a.isPriorityWrongPoint !== b.isPriorityWrongPoint) return a.isPriorityWrongPoint ? -1 : 1;
      if ((a.plannedTaskId === taskId) !== (b.plannedTaskId === taskId)) return a.plannedTaskId === taskId ? -1 : 1;
      if ((a.currentLight === 'red') !== (b.currentLight === 'red')) return a.currentLight === 'red' ? -1 : 1;
      return Number(a.sortOrder || 0) - Number(b.sortOrder || 0);
    });

    const dedupMap = new Map();
    const seenTitleSet = new Set();
    for (const formatted of formattedList) {
      if (!formatted.nodeId || dedupMap.has(formatted.nodeId)) continue;
      const normTitle = String(formatted.nodeTitle || '').replace(/\s+/g, ' ').trim();
      if (normTitle && seenTitleSet.has(normTitle)) continue;
      if (normTitle) seenTitleSet.add(normTitle);
      dedupMap.set(formatted.nodeId, formatted);
      if (dedupMap.size >= 4) break;
    }

    const subjNodes = Array.from(dedupMap.values());
    bySubject[sk] = subjNodes;
    targetNodeIdsBySubject[sk] = subjNodes.map(n => n.nodeId);
    for (const n of subjNodes) {
      if (!globalSeenIds.has(n.nodeId)) {
        globalSeenIds.add(n.nodeId);
        targetNodeIds.push(n.nodeId);
      }
    }
  }

  const bySlotId = {};
  for (const l of lessons) {
    if (!l || !l.subjectKey) continue;
    const key = l.slotId || l.time || l.subjectKey;
    const list = bySubject[l.subjectKey] || [];
    const slotMap = new Map();
    for (const n of list) {
      if (n?.nodeId && !slotMap.has(n.nodeId)) slotMap.set(n.nodeId, n);
    }
    bySlotId[key] = Array.from(slotMap.values());
  }

  return { bySubject, bySlotId, targetNodeIdsBySubject, targetNodeIds };
}

/**
 * 严格按当日挂载的靶向考点 targetNodeIds 同步并抽配《过关训练试卷》题目，
 * 确保试卷题目 100% 紧扣本节靶向考点、按考点分组排列且经过残缺题干门禁过滤。
 */
export async function syncTaskQuestionsToTargetNodes(db, {
  profileRow,
  taskRow,
  lessonNodeTags = null,
  forceRefresh = false
} = {}) {
  if (!db || !profileRow?.profile_id || !taskRow) {
    return { taskRow, synced: false, lessonNodeTags: lessonNodeTags || { bySubject: {}, bySlotId: {}, targetNodeIdsBySubject: {}, targetNodeIds: [] } };
  }
  const tags = lessonNodeTags || await getLessonNodeTagsForTask(db, { profileRow, taskRow });
  const taskKind = taskRow.task_kind || taskRow.taskKind || 'study';
  if (taskKind !== 'study' && taskKind !== 'remedy') {
    return { taskRow, synced: false, lessonNodeTags: tags };
  }
  if ((taskRow.status || 'pending') !== 'pending') {
    return { taskRow, synced: false, lessonNodeTags: tags };
  }

  const savedPacket = safeParseJsonObj(taskRow.task_packet_json);
  if (savedPacket.manualEditedPractice) {
    return { taskRow, synced: false, lessonNodeTags: tags };
  }

  const lessons = safeParseJsonArray(taskRow.offline_lessons_json ?? taskRow.offlineLessons);
  const rawSubjs = safeParseJsonArray(taskRow.subject_keys_json ?? taskRow.subjectKeys);
  const orderedSubjs = [...new Set([
    ...lessons.map(l => l?.subjectKey).filter(Boolean),
    ...rawSubjs,
    ...Object.keys(tags.bySubject || {})
  ])].filter(k => SUBJECT_LABELS[k]);

  if (!orderedSubjs.length) {
    return { taskRow, synced: false, lessonNodeTags: tags };
  }

  const existingQIds = safeParseJsonArray(taskRow.question_ids_json);
  const existingPlanned = safeParseJsonArray(taskRow.planned_nodes_json);
  const targetIdsAll = Array.isArray(tags.targetNodeIds) ? tags.targetNodeIds : [];

  // 快速对齐校验：当 planned_nodes 已经与当前 targetNodeIds 一致且题库题干均通过完整性门禁、命中挂载节点时免重复重写
  if (!forceRefresh && existingQIds.length > 0 && targetIdsAll.length > 0) {
    const plannedAligned = existingPlanned.length === targetIdsAll.length
      && existingPlanned.every((id, idx) => id === targetIdsAll[idx]);
    if (plannedAligned) {
      const bankIds = existingQIds.filter(id => !String(id).startsWith('recit:'));
      let allUsableAndTargeted = true;
      for (let i = 0; i < bankIds.length; i += 40) {
        const chunk = bankIds.slice(i, i + 40);
        const ph = chunk.map(() => '?').join(',');
        const chkRes = await db.prepare(
          `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
                  math_study_json, en_study_json, hist_study_json, politics_study_json
           FROM question_bank WHERE q_id IN (${ph})`
        ).bind(...chunk).all().catch(() => ({ results: [] }));
        const foundMap = new Map((chkRes?.results || []).map(r => [r.q_id, r]));
        for (const qId of chunk) {
          const row = foundMap.get(qId);
          if (!row || !isArtSprintQuestionUsable(row)) {
            allUsableAndTargeted = false;
            break;
          }
        }
        if (!allUsableAndTargeted) break;
      }
      if (allUsableAndTargeted) {
        return { taskRow, synced: false, lessonNodeTags: tags };
      }
    }
  }

  // 计算每科题目配额（保持原有高饱和总题量与汇总表学科权重）
  const sched = safeParseJsonArray(taskRow.daily_schedule_json);
  const timeSummary = sched.length
    ? computeDailyTimeSummary(sched)
    : { practiceMinutes: 270, recitationMinutes: 90, reclearMinutes: 30 };
  const studyMode = profileRow.study_mode || 'full_time';
  const volTargets = computeDailyVolumeTargets(timeSummary, studyMode);
  const customQs = Array.isArray(savedPacket.customQuestions) ? savedPacket.customQuestions : [];
  const desiredBankTotal = Math.max(
    orderedSubjs.length * 2,
    Math.max(Number(taskRow.total_questions || 0) - customQs.length, volTargets.practiceTargetQ || 24)
  );

  const wb = safeParseJsonObj(profileRow.workload_budget_json);
  const stratRowsMap = new Map((wb?.strategyTable?.rows || []).map(r => [r.subjectKey, r]));
  const weights = orderedSubjs.map(sk => {
    const hasLesson = lessons.some(l => l?.subjectKey === sk) ? 1.25 : 1;
    const sr = stratRowsMap.get(sk);
    const baseW = sr ? Math.max(2, Number(sr.gainScore || 8) * 1.3 + Number(sr.allocatedHours || 20) * 0.2) : 10;
    return baseW * hasLesson;
  });
  const wSum = weights.reduce((s, v) => s + v, 0) || orderedSubjs.length;
  const perSubjQuota = weights.map(w => Math.max(1, Math.floor((desiredBankTotal * w) / wSum)));
  let allocTotal = perSubjQuota.reduce((s, v) => s + v, 0);
  while (allocTotal < desiredBankTotal) {
    const bestIdx = perSubjQuota.reduce((best, _, idx) => (weights[idx] / (perSubjQuota[idx] + 1) > weights[best] / (perSubjQuota[best] + 1) ? idx : best), 0);
    perSubjQuota[bestIdx] += 1;
    allocTotal += 1;
  }
  while (allocTotal > desiredBankTotal) {
    const cutIdx = perSubjQuota.reduce((best, val, idx) => (val > perSubjQuota[best] ? idx : best), 0);
    if (perSubjQuota[cutIdx] <= 1) break;
    perSubjQuota[cutIdx] -= 1;
    allocTotal -= 1;
  }

  const nodeMastery = safeParseJsonObj(profileRow.node_mastery_json);
  const dropSet = buildExamStrategyFromMastery({
    comboSubjects: orderedSubjs,
    nodeMastery,
    baselineTier: profileRow.baseline_tier || '300',
    targetTotalScore: profileRow.current_target_score || 400
  }).dropNodeIds;

  const pickedQIds = [];
  const coreMotherQIds = [];
  const syncedPlannedNodes = [];
  const usedQSet = new Set();
  const seenNodeSet = new Set();

  for (let sIdx = 0; sIdx < orderedSubjs.length; sIdx++) {
    const sk = orderedSubjs[sIdx];
    const wantCount = perSubjQuota[sIdx] || 2;
    let targetNodes = Array.isArray(tags.bySubject?.[sk]) ? tags.bySubject[sk] : [];
    if (!targetNodes.length) {
      const fbNodesRes = await db.prepare(
        `SELECT * FROM art_node_light_table
         WHERE profile_id = ? AND subject_key = ? AND current_light != 'gray'
         ORDER BY sort_order ASC LIMIT 4`
      ).bind(profileRow.profile_id, sk).all().catch(() => ({ results: [] }));
      targetNodes = (fbNodesRes?.results || []).map(formatLightNodeRow);
    }
    const targetNodeIds = targetNodes.map(n => n.nodeId).filter(Boolean);
    const subjPicked = [];

    // 1. 严格优先抽取挂载靶向考点下的合法母题与变式题，并按靶向考点顺序分组
    if (targetNodeIds.length) {
      const ph = targetNodeIds.map(() => '?').join(',');
      const qRes = await db.prepare(
        `SELECT q_id, subject_key, manual_node_id, difficulty, question_type,
                stem_text, options_json, answer_text, analysis_text,
                math_study_json, en_study_json, hist_study_json, politics_study_json
         FROM question_bank
         WHERE stage = 'senior' AND subject_key = ? AND manual_node_id IN (${ph})
           AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
         ORDER BY CASE WHEN length(COALESCE(math_study_json,'')) > 100 OR length(COALESCE(hist_study_json,'')) > 100 OR length(COALESCE(politics_study_json,'')) > 100 OR length(COALESCE(en_study_json,'')) > 100 THEN 0 ELSE 1 END,
                  CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END,
                  q_id ASC
         LIMIT 120`
      ).bind(sk, ...targetNodeIds).all().catch(() => ({ results: [] }));

      const byNode = new Map(targetNodeIds.map(id => [id, []]));
      for (const r of (qRes?.results || [])) {
        if (!isArtSprintQuestionUsable(r)) continue;
        if (byNode.has(r.manual_node_id)) byNode.get(r.manual_node_id).push(r);
      }

      // 先给每个有题的靶向考点配 1 道基础/精讲核心母题，再按节点顺序补足同型变式题（同节点题聚拢展示）
      const perNodeBuckets = new Map(targetNodeIds.map(id => [id, []]));
      const totalAvail = targetNodeIds.reduce((sum, id) => sum + (byNode.get(id)?.length || 0), 0);
      const nonEmptyNodes = targetNodeIds.filter(id => (byNode.get(id)?.length || 0) > 0);
      if (totalAvail > 0 && nonEmptyNodes.length > 0) {
        let taken = 0;
        let round = 0;
        while (taken < wantCount && taken < totalAvail) {
          let progressed = false;
          for (const nid of nonEmptyNodes) {
            if (taken >= wantCount) break;
            const pool = byNode.get(nid) || [];
            if (round < pool.length) {
              const row = pool[round];
              if (!usedQSet.has(row.q_id)) {
                usedQSet.add(row.q_id);
                perNodeBuckets.get(nid).push(row);
                if (round === 0 && coreMotherQIds.length < 6 && !coreMotherQIds.includes(row.q_id)) {
                  coreMotherQIds.push(row.q_id);
                }
                taken += 1;
                progressed = true;
              }
            }
          }
          if (!progressed) break;
          round += 1;
        }
        // 按 targetNodeIds 顺序依次展开入卷，自然实现按靶向考点分组排列
        for (const nid of targetNodeIds) {
          for (const row of (perNodeBuckets.get(nid) || [])) {
            subjPicked.push({ qId: row.q_id, nodeId: row.manual_node_id });
          }
        }
      }
    }

    // 2. 同章节非放弃兄弟节点补齐（仅当挂载节点本身题库不足时触发）
    if (subjPicked.length < wantCount && targetNodes.length) {
      const subjTree = getSeniorCatalogTree([sk])?.[sk];
      const targetChapSet = new Set(targetNodes.map(n => n.chapterId).filter(Boolean));
      const siblingIds = [];
      for (const ch of (subjTree?.chapters || [])) {
        if (!targetChapSet.has(ch.chapterId)) continue;
        for (const it of (ch.items || [])) {
          if (it.nodeId && !targetNodeIds.includes(it.nodeId) && !dropSet.has(it.nodeId)) {
            siblingIds.push(it.nodeId);
          }
        }
      }
      if (siblingIds.length) {
        const ph = siblingIds.slice(0, 30).map(() => '?').join(',');
        const sibRes = await db.prepare(
          `SELECT q_id, subject_key, manual_node_id, difficulty, question_type,
                  stem_text, options_json, answer_text, analysis_text,
                  math_study_json, en_study_json, hist_study_json, politics_study_json
           FROM question_bank
           WHERE stage = 'senior' AND subject_key = ? AND manual_node_id IN (${ph})
             AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
           ORDER BY CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END, q_id ASC
           LIMIT 60`
        ).bind(sk, ...siblingIds.slice(0, 30)).all().catch(() => ({ results: [] }));
        for (const r of (sibRes?.results || [])) {
          if (subjPicked.length >= wantCount) break;
          if (!usedQSet.has(r.q_id) && isArtSprintQuestionUsable(r)) {
            usedQSet.add(r.q_id);
            subjPicked.push({ qId: r.q_id, nodeId: r.manual_node_id });
          }
        }
      }
    }

    // 3. 语/英优先从靶向节点微练背诵卡补足
    if (subjPicked.length < wantCount && (sk === 'cn' || sk === 'en')) {
      const recRes = await db.prepare(
        `SELECT item_id, manual_node_id, content_text FROM art_recitation_bank
         WHERE subject_key = ?
         ORDER BY priority_weight DESC, item_id ASC LIMIT 40`
      ).bind(sk).all().catch(() => ({ results: [] }));
      const allRecs = recRes?.results || [];
      const targetRecs = targetNodeIds.length ? allRecs.filter(r => targetNodeIds.includes(r.manual_node_id)) : [];
      const orderedRecs = [...targetRecs, ...allRecs];
      for (const r of orderedRecs) {
        if (subjPicked.length >= wantCount) break;
        const fid = `recit:${r.item_id}`;
        if (!usedQSet.has(fid) && (!r.manual_node_id || !dropSet.has(r.manual_node_id))) {
          usedQSet.add(fid);
          subjPicked.push({ qId: fid, nodeId: r.manual_node_id || targetNodeIds[0] || '' });
        }
      }
    }

    // 4. 极简测试库最终兜底（同科非放弃可用题）
    if (subjPicked.length < wantCount) {
      const fbRes = await db.prepare(
        `SELECT q_id, subject_key, manual_node_id, difficulty, question_type,
                stem_text, options_json, answer_text, analysis_text,
                math_study_json, en_study_json, hist_study_json, politics_study_json
         FROM question_bank
         WHERE stage = 'senior' AND subject_key = ?
           AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
         ORDER BY CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END, q_id ASC
         LIMIT 60`
      ).bind(sk).all().catch(() => ({ results: [] }));
      for (const r of (fbRes?.results || [])) {
        if (subjPicked.length >= wantCount) break;
        if (!usedQSet.has(r.q_id) && (!r.manual_node_id || !dropSet.has(r.manual_node_id)) && isArtSprintQuestionUsable(r)) {
          usedQSet.add(r.q_id);
          subjPicked.push({ qId: r.q_id, nodeId: r.manual_node_id });
        }
      }
    }

    for (const nid of targetNodeIds) {
      if (!seenNodeSet.has(nid)) {
        seenNodeSet.add(nid);
        syncedPlannedNodes.push(nid);
      }
    }
    for (const p of subjPicked) {
      pickedQIds.push(p.qId);
      if (p.nodeId && !seenNodeSet.has(p.nodeId)) {
        seenNodeSet.add(p.nodeId);
        syncedPlannedNodes.push(p.nodeId);
      }
    }
  }

  const finalNodes = targetIdsAll.length ? targetIdsAll : syncedPlannedNodes;
  const totalCount = pickedQIds.length + customQs.length;
  const nextPacket = { ...savedPacket };
  delete nextPacket.consolidationQuestionIds;
  delete nextPacket.lectureGroups;

  await db.prepare(
    `UPDATE art_daily_tasks
     SET planned_nodes_json = ?, question_ids_json = ?, core_mother_q_ids_json = ?,
         total_questions = ?, task_packet_json = ?, updated_at = datetime('now')
     WHERE task_id = ?`
  ).bind(
    JSON.stringify(finalNodes),
    JSON.stringify(pickedQIds),
    JSON.stringify(coreMotherQIds),
    totalCount,
    JSON.stringify(nextPacket),
    taskRow.task_id
  ).run();

  const updatedRow = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE task_id = ?`
  ).bind(taskRow.task_id).first().catch(() => taskRow);

  return { taskRow: updatedRow || taskRow, synced: true, lessonNodeTags: tags };
}

export function hydrateBankQuestionFull(r) {
  r = reviewedBankQuestion(r);
  let options = [];
  try {
    const p = JSON.parse(r.options_json || '[]');
    if (Array.isArray(p)) options = p;
  } catch (_) {}
  const node = r.manual_node_id ? findManualNodeById(r.manual_node_id) : null;
  const rawMath = safeJsonParseNull(r.math_study_json);
  const mathStudy = normalizeJuniorRelatedKnowledge(rawMath,r.manual_node_id);
  return {
    qId: r.q_id,
    stage: r.stage || 'senior',
    itemKind: 'question',
    subjectKey: r.subject_key,
    subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
    manualNodeId: r.manual_node_id || '',
    manualNodeTitle: node ? `${node.chapterTitle ? node.chapterTitle + ' · ' : ''}${node.title}` : '',
    difficulty: r.difficulty || '中等',
    questionType: r.question_type || '解答',
    stem: sanitizeBrokenLatexText(r.stem_text || '', { mode: 'display' }),
    options,
    answer: sanitizeBrokenLatexText(r.answer_text || '', { mode: 'display' }),
    analysis: sanitizeBrokenLatexText(r.analysis_text || '', { mode: 'display' }),
    diagramSvg: extractMathDiagramSvg(r),
    imageUrl: r.image_url || '',
    math_study_json: mathStudy === rawMath ? r.math_study_json || '' : JSON.stringify(mathStudy),
    en_study_json: r.en_study_json || '',
    hist_study_json: r.hist_study_json || '',
    politics_study_json: r.politics_study_json || '',
    mathStudy,
    enStudy: safeJsonParseNull(r.en_study_json),
    histStudy: safeJsonParseNull(r.hist_study_json),
    politicsStudy: safeJsonParseNull(r.politics_study_json),
    ...(r.cn_study_json ? { cnStudy:parseChineseStudy(r) } : {}),
    ...(r.junior_study_json ? { juniorStudy:parseJuniorStudy(r) } : {}),
    deepStudy: buildDeepStudyDigest(r)
  };
}

function extractGeoSection(text = '', headerName = '') {
  const s = String(text || '').trim();
  if (!s || !headerName) return '';
  const escaped = headerName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`【${escaped}[^】]*】([\\s\\S]*?)(?=\\n?【|$)`);
  const m = s.match(re);
  return m && m[1] ? m[1].trim() : '';
}

export function buildConceptCardForNode(nodeInfo, questions = [], recitItems = []) {
  const sk = nodeInfo.subjectKey;
  const blocks = [];
  const pushBlock = (label, rawLines = []) => {
    const lines = (Array.isArray(rawLines) ? rawLines : [rawLines])
      .map(x => sanitizeBrokenLatexText(String(x ?? '').trim(), { mode: 'display' }))
      .filter(Boolean);
    if (!lines.length) return;
    blocks.push({ label: String(label || '').trim(), lines, text: lines.join('\n') });
  };

  if (sk === 'math') {
    const withMs = questions.find(q => q.mathStudy) || null;
    const ms = withMs?.mathStudy || null;
    const d1 = ms?.dim1_prerequisites || {};
    const d3 = ms?.dim3_motherModel || ms?.dim2_motherModel || {};
    const d5 = ms?.dim5_standardSolution || {};
    const d6 = ms?.dim6_trapsAndChecks || ms?.dim5_trapsAndChecks || {};
    const d9 = ms?.dim9_masterNote || {};

    const formulaLines = [];
    if (d1.textbookRef) formulaLines.push(`教材溯源：${String(d1.textbookRef).trim()}`);
    if (Array.isArray(d1.formulas)) {
      for (const f of d1.formulas.slice(0, 4)) {
        if (typeof f === 'string' && f.trim()) {
          formulaLines.push(f.trim());
          continue;
        }
        if (!f || typeof f !== 'object') continue;
        const head = [f.name || f.title, f.formula || f.expr].map(x => String(x || '').trim()).filter(Boolean).join('：');
        const when = String(f.whenToUse || f.trigger || f.meaning || '').trim();
        if (head) formulaLines.push(when ? `${head}（${when}）` : head);
      }
    }
    if (!formulaLines.length && Array.isArray(d5.steps)) {
      for (const st of d5.steps.slice(0, 2)) {
        const line = [st.stepTitle || st.partLabel, st.content].map(x => String(x || '').trim()).filter(Boolean).join('：');
        if (line) formulaLines.push(line);
      }
    }
    pushBlock('零基础公式与定理溯源', formulaLines);

    const modelLines = [
      d3.modelName ? `核心母模：${String(d3.modelName).trim()}` : '',
      d3.mnemonic ? `破题口诀：${String(d3.mnemonic).trim()}` : '',
      Array.isArray(d3.recognitionFeatures) && d3.recognitionFeatures.length
        ? `识别特征：${d3.recognitionFeatures.map(x => String(x || '').trim()).filter(Boolean).join('；')}`
        : ''
    ];
    pushBlock('破题口诀与母模识别', modelLines);

    const trapLines = [];
    if (Array.isArray(d6.traps)) {
      for (const tp of d6.traps.slice(0, 3)) {
        if (typeof tp === 'string' && tp.trim()) trapLines.push(tp.trim());
        else if (tp && typeof tp === 'object') {
          const line = [
            String(tp.trapTitle || tp.trap || tp.title || '').trim(),
            String(tp.selfCheckAction || tp.avoid || tp.wrongReason || '').trim()
          ].filter(Boolean).join(' → ');
          if (line) trapLines.push(line);
        }
      }
    }
    if (d6.examChecklistMnemonic) trapLines.push(`自检口诀：${String(d6.examChecklistMnemonic).trim()}`);
    if (d9.goldenFormulas) trapLines.push(`黄金通法：${String(d9.goldenFormulas).trim()}`);
    pushBlock('高频易错雷区与避坑提示', trapLines);
  } else if (sk === 'cn' && questions.some(question=>question.cnStudy)) {
    const parts=questions.find(question=>question.cnStudy).cnStudy.question;
    pushBlock('识别题型与定位原文',[parts.signal,parts.evidence]);
    pushBlock('授课老师采分提纲',(parts.scoring || []).map(row=>`【${row.points}分】${row.text}`));
  } else if (sk === 'hist') {
    const hq = questions.find(q => q.histStudy) || null;
    const h = hq?.histStudy || null;
    if (h) {
      const tb = h.textbookTrace || h.textbook_trace || {};
      const tbText = [tb.book, tb.unit, tb.lesson, tb.subheading, tb.approxPage].map(x => String(x || '').trim()).filter(Boolean).join(' · ');
      pushBlock('统编历史教材定位', [
        tbText ? `人教版教材：${tbText}` : '',
        tb.quote ? `教材核心句：${String(tb.quote).trim()}` : ''
      ]);

      if (Array.isArray(h.timeline) && h.timeline.length) {
        pushBlock(
          '核心历史时间轴',
          h.timeline.slice(0, 4).map(t => {
            if (typeof t === 'string') return t;
            if (!t || typeof t !== 'object') return '';
            const tm = String(t.year || t.time || t.period || '').trim();
            const ev = String(t.event || t.content || t.title || '').trim();
            const sig = String(t.significance || t.impact || '').trim();
            if (!tm && !ev && !sig) return '';
            return `${tm || '--'}｜${ev}${sig ? `（${sig}）` : ''}`;
          })
        );
      }
      const ov = h.coreOverview || h.core_overview || {};
      pushBlock('核心观点与史实主线', [
        ov.background ? `背景动因：${String(ov.background).trim()}` : '',
        (ov.measures || ov.content) ? `核心举措：${String(ov.measures || ov.content).trim()}` : '',
        (ov.impact || ov.viewpoint) ? `历史影响：${String(ov.impact || ov.viewpoint).trim()}` : ''
      ]);
    }
  } else if (sk === 'politics') {
    const pq = questions.find(q => q.politicsStudy) || null;
    const p = pq?.politicsStudy || null;
    if (p) {
      const tb = p.textbookTrace || p.textbook_trace || {};
      const tbLine = [tb.book, tb.unit, tb.lesson, tb.frame, tb.approxPage].map(x => String(x || '').trim()).filter(Boolean).join(' · ');
      pushBlock('教材页码与主干原理', [
        tbLine ? `统编教材定位：${tbLine}` : '',
        (tb.corePrinciples || tb.core_principles) ? `核心原理：${String(tb.corePrinciples || tb.core_principles).trim()}` : ''
      ]);

      const cf = Array.isArray(p.confusableAndRelated) ? p.confusableAndRelated : [];
      if (cf.length) {
        pushBlock(
          '易混概念辨析与规范术语',
          cf.slice(0, 3).map(c => {
            if (typeof c === 'string') return c;
            if (!c || typeof c !== 'object') return '';
            return [c.title, c.distinction || c.detail].map(x => String(x || '').trim()).filter(Boolean).join('：');
          })
        );
      }
    }
  } else if (sk === 'geo') {
    const gq = questions.find(q => String(q.analysis || '').length > 60) || questions[0] || null;
    if (gq?.analysis) {
      const tb = extractGeoSection(gq.analysis, '人教版高中地理教材溯源');
      const proc = extractGeoSection(gq.analysis, '地理过程与因果链推演');
      const tmpl = extractGeoSection(gq.analysis, '高考名师延展与思维升华');
      pushBlock('人教版地理教材与答题模板', [
        tb ? `教材溯源：${safeSlicePreservingMath(tb, 220, '…')}` : '',
        proc ? `地理因果链：${safeSlicePreservingMath(proc, 260, '…')}` : '',
        tmpl ? `答题模板：${safeSlicePreservingMath(tmpl, 260, '…')}` : ''
      ]);
    }
  } else if (sk === 'en') {
    const eq = questions.find(q => q.enStudy) || null;
    const e = eq?.enStudy || null;
    if (e) {
      if (Array.isArray(e.vocabHandout) && e.vocabHandout.length) {
        pushBlock(
          '高频词汇拓展（词性 / 派生 / 同反义）',
          e.vocabHandout.slice(0, 6).map(v => {
            if (!v || typeof v !== 'object') return '';
            return [
              `${String(v.word || '').trim()} ${String(v.phoneticPosMeaning || v.meaning || '').trim()}`.trim(),
              v.derivatives ? `派生/搭配：${String(v.derivatives).trim()}` : ''
            ].filter(Boolean).join(' ｜ ');
          })
        );
      }
      pushBlock('长难句结构与语篇精讲', [
        e.deepAnalysis ? `长难句与考点精讲：${safeSlicePreservingMath(e.deepAnalysis, 280, '…')}` : '',
        e.translation ? `语境参考译文：${safeSlicePreservingMath(e.translation, 220, '…')}` : '',
        Array.isArray(e.grammarPoints) && e.grammarPoints.length
          ? `核心语法：${e.grammarPoints.slice(0, 3).map(g => typeof g === 'string' ? g : [g.point, g.rule].filter(Boolean).join('：')).filter(Boolean).join('；')}`
          : ''
      ]);
    }
  } else if (sk === 'cn') {
    const cq = questions.find(q => String(q.analysis || '').length > 30) || questions[0] || null;
    if (cq?.analysis) {
      pushBlock('语文核心答题规范与得分点', [safeSlicePreservingMath(cq.analysis, 320, '…')]);
    }
  }

  if (!blocks.length) {
    const firstAna = questions.find(q => String(q.analysis || '').trim())?.analysis || '';
    const fallbackLines = [
      `考点目标：彻底攻克【${nodeInfo.chapterTitle ? `${nodeInfo.chapterTitle} · ` : ''}${nodeInfo.nodeTitle}】核心得分题型。`,
      firstAna ? `核心思路摘要：${safeSlicePreservingMath(firstAna, 240, '…')}` : '课堂过关准则：先搞懂前置概念与母题通法，再当堂完成 3 题同型变式检测。'
    ];
    if (recitItems.length) {
      fallbackLines.push(`配套记忆锚点：${recitItems.slice(0, 2).map(r => r.title || r.contentText).filter(Boolean).join('；')}`);
    }
    pushBlock('零基础前置概念与通法点拨', fallbackLines);
  }

  return {
    title: `【零基础前置概念卡】${nodeInfo.subjectLabel} · ${nodeInfo.nodeTitle}`,
    blocks
  };
}

export async function fetchValidQuestionsForNode(db, { nodeId, subjectKey, chapterId }) {
  const stage = findManualNodeById(nodeId)?.stage === 'junior' ? 'junior' : 'senior';
  const review = stage === 'junior' && subjectKey === 'math'
    ? "review_status = 'approved'" : "COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')";
  const seen = new Set();
  const rows = [];

  const appendRows = (resRows = [], tierRank = 0) => {
    for (const r of resRows) {
      if (!r || !r.q_id || seen.has(r.q_id)) continue;
      if (String(r.stem_text || '').trim().length < 8) continue;
      if (!String(r.answer_text || '').trim()) continue;
      seen.add(r.q_id);
      rows.push({ row: r, tierRank });
    }
  };

  // 1. 精确同节点题
  const exactRes = await db.prepare(
    `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
            stem_text, options_json, answer_text, analysis_text,
            diagram_svg, image_url, math_study_json, en_study_json, cn_study_json, junior_study_json, hist_study_json, politics_study_json
     FROM question_bank
     WHERE stage = ? AND subject_key = ? AND manual_node_id = ?
       AND ${review}
       AND length(trim(COALESCE(stem_text, ''))) >= 8
       AND length(trim(COALESCE(answer_text, ''))) >= 1
     LIMIT 30`
  ).bind(stage,subjectKey,nodeId).all().catch(() => ({ results: [] }));
  appendRows(exactRes?.results, 0);

  // 2. 不足 6 题则同章节点补足
  if (rows.length < 6 && chapterId) {
    const subjTree = stage === 'junior' ? getPublicCatalogPayload().junior?.[subjectKey] : getSeniorCatalogTree([subjectKey])?.[subjectKey];
    const chapObj = (subjTree?.chapters || []).find(c => c.chapterId === chapterId);
    const chapNodeIds = (chapObj?.items || []).map(it => it.nodeId).filter(id => id && id !== nodeId).slice(0, 25);
    if (chapNodeIds.length) {
      const ph = chapNodeIds.map(() => '?').join(',');
      const chapRes = await db.prepare(
        `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                stem_text, options_json, answer_text, analysis_text,
                diagram_svg, image_url, math_study_json, en_study_json, cn_study_json, junior_study_json, hist_study_json, politics_study_json
         FROM question_bank
         WHERE stage = ? AND subject_key = ? AND manual_node_id IN (${ph})
           AND ${review}
           AND length(trim(COALESCE(stem_text, ''))) >= 8
           AND length(trim(COALESCE(answer_text, ''))) >= 1
         LIMIT 24`
      ).bind(stage,subjectKey,...chapNodeIds).all().catch(() => ({ results: [] }));
      appendRows(chapRes?.results, 1);
    }
  }

  // 3. 仍不足 6 题则同科基础/中档补齐
  if (rows.length < 6) {
    const subjRes = await db.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              diagram_svg, image_url, math_study_json, en_study_json, cn_study_json, junior_study_json, hist_study_json, politics_study_json
       FROM question_bank
         WHERE stage = ? AND subject_key = ?
         AND ${review}
         AND length(trim(COALESCE(stem_text, ''))) >= 8
         AND length(trim(COALESCE(answer_text, ''))) >= 1
       ORDER BY (CASE WHEN difficulty IN ('基础', '中等') THEN 0 ELSE 1 END) ASC
       LIMIT 24`
    ).bind(stage,subjectKey).all().catch(() => ({ results: [] }));
    appendRows(subjRes?.results, 2);
  }

  // 过滤压轴题（除非整池完全没有非压轴题），并拦截所有残缺空白等号等不合格题目
  const usableQuality = rows.filter(x => isArtSprintQuestionUsable(x.row));
  const nonHard = usableQuality.filter(x => x.row.difficulty !== '压轴');
  const usable = nonHard.length >= 2 ? nonHard : usableQuality;

  usable.sort((a, b) => {
    if (a.tierRank !== b.tierRank) return a.tierRank - b.tierRank;
    const diffScore = d => (d === '基础' ? 0 : (d === '中等' ? 1 : (d === '压轴' ? 3 : 2)));
    const da = diffScore(a.row.difficulty);
    const dbScore = diffScore(b.row.difficulty);
    const richA = (a.row.math_study_json || a.row.hist_study_json || a.row.politics_study_json || a.row.en_study_json || '').length > 50 ? 0 : 1;
    const richB = (b.row.math_study_json || b.row.hist_study_json || b.row.politics_study_json || b.row.en_study_json || '').length > 50 ? 0 : 1;
    if (richA !== richB) return richA - richB;
    if (da !== dbScore) return da - dbScore;
    return String(a.row.q_id).localeCompare(String(b.row.q_id));
  });

  return usable.map(x => hydrateBankQuestionFull(x.row));
}

export async function fetchRecitationItemsForNode(db, {
  nodeId,
  subjectKey,
  nodeTitle,
  conceptCard = null,
  desiredCount = 4
} = {}) {
  const collected = [];
  const seenKey = new Set();
  const juniorClause = findManualNodeById(nodeId)?.stage === 'junior' ? " AND manual_node_id LIKE 'junior_%'" : '';

  const pushRecit = raw => {
    const contentText = String(raw.content_text ?? raw.contentText ?? '').trim();
    const title = String(raw.title || '').trim();
    if (!contentText && !title) return;
    const dedupKey = `${title}::${contentText.slice(0, 40)}`;
    if (seenKey.has(dedupKey)) return;
    seenKey.add(dedupKey);

    const cleanContent = sanitizeBrokenLatexText(contentText, { mode: 'display' });
    let item = null;
    if (RECITATION_SECTION_ORDER.includes(subjectKey)) {
      item = enrichAndOrderRecitationEntry({
        itemId: raw.item_id || raw.itemId || `hl_${collected.length + 1}`,
        subjectKey,
        category: raw.category || `${SUBJECT_LABELS[subjectKey] || ''}核心背诵`,
        title,
        promptText: raw.prompt_text || raw.promptText || '',
        contentText: cleanContent,
        memoryTip: raw.memory_tip || raw.memoryTip || '',
        manualNodeId: raw.manual_node_id || nodeId || ''
      }, collected.length);
    }
    if (!item) {
      item = {
        itemId: raw.item_id || raw.itemId || `math_r_${collected.length + 1}`,
        subjectKey,
        subjectLabel: SUBJECT_LABELS[subjectKey] || subjectKey,
        blockType: 'math_formula_card',
        category: raw.category || '核心公式与破题口诀',
        title,
        promptText: raw.prompt_text || '请独立默写公式推导与防踩坑自检要点：',
        contentText: cleanContent,
        memoryTip: raw.memory_tip || ''
      };
    }
    const cloze = buildClozeForRecitationItem(item);
    const healedCloze = sanitizeBrokenLatexText(cloze.clozeText || item.contentText, { mode: 'cloze' });
    collected.push({
      ...item,
      clozeText: hasBrokenLatexOrOddDollar(healedCloze) ? buildClozeForRecitationItem({ ...item, blockType: 'math_formula_card' }).clozeText : healedCloze,
      clozeAnswers: cloze.answers || [],
      hintText: cloze.hintText || ''
    });
  };

  if (subjectKey !== 'math') {
    const exactRes = await db.prepare(
      `SELECT * FROM art_recitation_bank WHERE manual_node_id = ? ORDER BY priority_weight DESC LIMIT 5`
    ).bind(nodeId).all().catch(() => ({ results: [] }));
    (exactRes?.results || []).forEach(pushRecit);

    if (collected.length < 3 && nodeTitle) {
      const kw = nodeTitle.replace(/【[^】]+】/g, '').replace(/[（）()]/g, '').trim().slice(0, 6);
      if (kw.length >= 2) {
        const kwRes = await db.prepare(
          `SELECT * FROM art_recitation_bank
           WHERE subject_key = ?${juniorClause} AND (title LIKE ? OR content_text LIKE ? OR category LIKE ?)
           ORDER BY priority_weight DESC LIMIT 5`
        ).bind(subjectKey, `%${kw}%`, `%${kw}%`, `%${kw}%`).all().catch(() => ({ results: [] }));
        (kwRes?.results || []).forEach(pushRecit);
      }
    }

    if (collected.length < 3) {
      const fallbackRes = await db.prepare(
        `SELECT * FROM art_recitation_bank WHERE subject_key = ?${juniorClause} ORDER BY priority_weight DESC LIMIT 5`
      ).bind(subjectKey).all().catch(() => ({ results: [] }));
      (fallbackRes?.results || []).forEach(pushRecit);
    }
  } else {
    // 数学将前置概念卡内的核心公式、口诀与雷区转为 3~4 条闭环背诵+挖空自查卡
    for (const blk of (conceptCard?.blocks || [])) {
      for (const ln of (blk.lines || [])) {
        if (collected.length >= 4) break;
        const clean = sanitizeBrokenLatexText(String(ln || '').trim(), { mode: 'display' });
        if (clean.length < 6) continue;
        const { head, body } = splitFirstColonOutsideMath(clean);
        pushRecit({
          itemId: `math_rec_${nodeId}_${collected.length + 1}`,
          category: blk.label,
          title: body ? head : `${nodeTitle} · 核心要点${collected.length + 1}`,
          contentText: clean,
          memoryTip: `对应节点：${nodeTitle}`
        });
      }
    }
    if (collected.length < 3) {
      const fillers = [
        { title: `${nodeTitle} · 条件翻译步`, contentText: `读题先标出未知量与约束条件，避免漏掉定义域或特殊边界情况。` },
        { title: `${nodeTitle} · 常规通法步`, contentText: `列出核心恒等变形或函数关系式后，先化简再代入数值计算，确保步步踩分。` },
        { title: `${nodeTitle} · 考场复核步`, contentText: `算完最后一步务必回代原题检验等号是否成立、分类讨论是否完整无遗漏。` }
      ];
      for (const f of fillers) {
        if (collected.length >= 3) break;
        pushRecit(f);
      }
    }
  }

  return collected.slice(0, Math.min(5, Math.max(3, desiredCount)));
}

/**
 * 重点攻克考点联动：零 AI 额度自动生成四段式【面授讲义与过关习题】
 */
export async function generateTargetedHandoutData(db, {
  profileRow,
  nodeIds = [],
  taskRow = null,
  slotId = '',
  subjectKey = '',
  customTitle = ''
} = {}) {
  if (!db || !profileRow?.profile_id) {
    throw new Error('缺少冲刺档案 profileId。');
  }

  await getProfileLightSummary(db, profileRow, { ensureInit: true });
  let cleanNodeIds = [...new Set((nodeIds || []).map(String).filter(Boolean))];
  let resolvedSubjectKey = SUBJECT_LABELS[subjectKey] ? subjectKey : '';
  let contextLabel = '';

  if (!cleanNodeIds.length && taskRow) {
    const lessons = safeParseJsonArray(taskRow.offline_lessons_json ?? taskRow.offlineLessons);
    if (!resolvedSubjectKey && slotId) {
      const matched = lessons.find(l => l && (l.slotId === slotId || l.time === slotId));
      if (matched?.subjectKey) resolvedSubjectKey = matched.subjectKey;
    }
    if (!resolvedSubjectKey && lessons.length) {
      resolvedSubjectKey = lessons[0].subjectKey;
    }
    const taskSubjs = safeParseJsonArray(taskRow.subject_keys_json ?? taskRow.subjectKeys);
    if (!resolvedSubjectKey && taskSubjs.length) resolvedSubjectKey = taskSubjs[0];

    const slotLabel = buildPlannedSlotLabel(formatArtTaskRow(taskRow), resolvedSubjectKey || 'math');
    if (slotLabel) contextLabel = slotLabel;

    const tagMap = await getLessonNodeTagsForTask(db, { profileRow, taskRow });
    const candNodes = (resolvedSubjectKey && tagMap.bySubject[resolvedSubjectKey]?.length)
      ? tagMap.bySubject[resolvedSubjectKey]
      : Object.values(tagMap.bySubject).flat();
    cleanNodeIds = candNodes.slice(0, 3).map(n => n.nodeId);
  }

  if (!cleanNodeIds.length) {
    // 兜底选取该生排在最前的 2 个红/黄灯考点
    const fbRes = await db.prepare(
      `SELECT node_id FROM art_node_light_table
       WHERE profile_id = ? AND current_light IN ('red', 'yellow')
       ${resolvedSubjectKey ? 'AND subject_key = ?' : ''}
       ORDER BY (CASE WHEN current_light = 'red' THEN 0 ELSE 1 END) ASC, sort_order ASC
       LIMIT 3`
    ).bind(...(resolvedSubjectKey ? [profileRow.profile_id, resolvedSubjectKey] : [profileRow.profile_id]))
      .all().catch(() => ({ results: [] }));
    cleanNodeIds = (fbRes?.results || []).map(r => r.node_id).filter(Boolean);
  }

  cleanNodeIds = [...new Set(cleanNodeIds)].slice(0, 8);
  if (!cleanNodeIds.length) {
    throw new Error('当前暂无可生成讲义的重点攻克/强化抢分考点，请先检查消灯总表定级。');
  }

  const ph = cleanNodeIds.map(() => '?').join(',');
  const lightRowsRes = await db.prepare(
    `SELECT * FROM art_node_light_table WHERE profile_id = ? AND node_id IN (${ph})`
  ).bind(profileRow.profile_id, ...cleanNodeIds).all().catch(() => ({ results: [] }));
  const lightRowMap = new Map((lightRowsRes?.results || []).map(r => [r.node_id, formatLightNodeRow(r)]));

  const nodeUnits = [];
  for (const nid of cleanNodeIds) {
    let info = lightRowMap.get(nid);
    if (!info) {
      const catNode = findManualNodeById(nid);
      if (!catNode) continue;
      info = {
        profileId: profileRow.profile_id,
        nodeId: nid,
        subjectKey: catNode.subjectKey,
        subjectLabel: SUBJECT_LABELS[catNode.subjectKey] || catNode.subjectLabel || catNode.subjectKey,
        chapterId: catNode.chapterId || '',
        chapterTitle: catNode.chapterTitle || '',
        nodeTitle: catNode.title || '',
        currentLight: 'red',
        lightIcon: '🔴',
        strategyTag: '重点攻克',
        plannedSlotLabel: contextLabel || ''
      };
    }

    const pool = await fetchValidQuestionsForNode(db, {
      nodeId: info.nodeId,
      subjectKey: info.subjectKey,
      chapterId: info.chapterId
    });

    // ① 教师当堂精讲母题：每考点 2 题
    const lectureExamples = pool.slice(0, 2).map(q => ({ ...q, sourceReason: '当堂精讲母题' }));
    const usedIds = new Set(lectureExamples.map(q => q.qId));

    // ② 同型变式过关练习：每考点 3~4 题，严禁与精讲母题重复
    const variantDrills = [];
    for (const lex of lectureExamples) {
      const vq = lex?.mathStudy?.dim8_graphAndVariants?.variantQuestion || lex?.mathStudy?.dim7_graphAndVariants?.variantQuestion;
      if (vq && vq.stem && vq.answer && variantDrills.length < 2) {
        const vqId = `var_${lex.qId}`;
        if (!usedIds.has(vqId)) {
          usedIds.add(vqId);
          variantDrills.push({
            qId: vqId,
            subjectKey: lex.subjectKey,
            subjectLabel: lex.subjectLabel,
            manualNodeId: lex.manualNodeId,
            manualNodeTitle: lex.manualNodeTitle,
            difficulty: '基础',
            questionType: '同源变式',
            stem: String(vq.stem).trim(),
            options: Array.isArray(vq.options) ? vq.options : [],
            answer: String(vq.answer).trim(),
            analysis: String(vq.hint || vq.analysis || '对照上方精讲母题同一通法独立完成解答。').trim(),
            diagramSvg: '',
            isVariant: true,
            sourceReason: '同型变式过关题'
          });
        }
      }
    }
    for (const q of pool) {
      if (variantDrills.length >= 4) break;
      if (usedIds.has(q.qId)) continue;
      usedIds.add(q.qId);
      variantDrills.push({ ...q, isVariant: true, sourceReason: '同型变式过关题' });
    }

    const conceptCard = buildConceptCardForNode(info, lectureExamples, []);
    const recitationItems = await fetchRecitationItemsForNode(db, {
      nodeId: info.nodeId,
      subjectKey: info.subjectKey,
      nodeTitle: info.nodeTitle,
      conceptCard,
      desiredCount: 4
    });

    nodeUnits.push({
      nodeId: info.nodeId,
      subjectKey: info.subjectKey,
      subjectLabel: info.subjectLabel,
      chapterId: info.chapterId,
      chapterTitle: info.chapterTitle,
      nodeTitle: info.nodeTitle,
      currentLight: info.currentLight,
      lightIcon: info.lightIcon,
      strategyTag: info.strategyTag,
      plannedDate: info.plannedDate || '',
      plannedSlotLabel: info.plannedSlotLabel || contextLabel || '',
      conceptCard,
      lectureExamples,
      variantDrills,
      recitationItems
    });
  }

  const titleSubjs = [...new Set(nodeUnits.map(u => u.subjectLabel))].join(' · ');
  const resolvedTitle = customTitle
    || (contextLabel ? `${contextLabel}｜靶向消灯讲义与过关卷` : `${titleSubjs}（${nodeUnits.length}个重点考点）靶向消灯讲义与过关卷`);

  return {
    title: resolvedTitle,
    subtitle: `零 AI 额度直出 · 覆盖 ${nodeUnits.length} 个靶向考点 ｜ 四段式闭环（零基础概念卡 + 精讲母题 + 同型变式 + 双轨背诵）`,
    profileId: profileRow.profile_id,
    displayName: profileRow.display_name || '艺考冲刺学员',
    generatedAt: defaultTodayShanghaiIso(),
    contextLabel,
    nodeIds: nodeUnits.map(u => u.nodeId),
    nodes: nodeUnits
  };
}

/**
 * 消灯总表点击任意考点名：零额度调起母题与零基础解析预览
 */
export async function getNodeStudyPreview(db, nodeId, { questionFilter } = {}) {
  const cleanId = String(nodeId || '').trim();
  const node = cleanId ? findManualNodeById(cleanId) : null;
  if (!node) throw new Error('未找到对应的考点目录节点。');

  const isJuniorTextbook = node.nodeId.startsWith('junior_math_pep_');
  const juniorRows = isJuniorTextbook ? await db.prepare(
    `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type, stem_text,
        options_json, answer_text, analysis_text, diagram_svg, image_url, math_study_json
      FROM question_bank WHERE stage = 'junior' AND subject_key = 'math' AND manual_node_id = ?
        AND review_status = 'approved' ORDER BY is_variant, q_id LIMIT 5`
  ).bind(node.nodeId).all() : null;
  const pool = isJuniorTextbook ? juniorRows.results.map(hydrateBankQuestionFull) : await fetchValidQuestionsForNode(db, {
    nodeId: node.nodeId,
    subjectKey: node.subjectKey,
    chapterId: node.chapterId
  });
  const questions = (questionFilter ? pool.filter(questionFilter) : pool).slice(0, 3);
  const nodeInfo = {
    subjectKey: node.subjectKey,
    subjectLabel: isJuniorTextbook ? node.subjectLabel : SUBJECT_LABELS[node.subjectKey] || node.subjectLabel || node.subjectKey,
    chapterTitle: node.chapterTitle || '',
    nodeTitle: node.title || ''
  };
  let conceptCard = buildConceptCardForNode(nodeInfo, questions, []);
  const recitations = await fetchRecitationItemsForNode(db, {
    nodeId: node.nodeId,
    subjectKey: node.subjectKey,
    nodeTitle: node.title,
    conceptCard,
    desiredCount: 4
  });
  if (recitations.length && conceptCard?.blocks?.length === 1 && conceptCard.blocks[0].label === '零基础前置概念与通法点拨') {
    conceptCard = buildConceptCardForNode(nodeInfo, questions, recitations);
  }

  return {
    node: {
      nodeId: node.nodeId,
      subjectKey: node.subjectKey,
      subjectLabel: nodeInfo.subjectLabel,
      chapterId: node.chapterId,
      chapterTitle: node.chapterTitle,
      title: node.title
    },
    questions,
    conceptCard,
    recitations
  };
}

export async function buildLightProgressReportPayload(db, { profileRow } = {}) {
  const lightSummary = await getProfileLightSummary(db, profileRow, { ensureInit: true });
  const profileId = profileRow.profile_id;

  const clearedRes = await db.prepare(
    `SELECT * FROM art_node_light_table
     WHERE profile_id = ? AND current_light = 'green' AND cleared_at != ''
     ORDER BY cleared_at DESC, sort_order ASC
     LIMIT 80`
  ).bind(profileId).all().catch(() => ({ results: [] }));

  const today = defaultTodayShanghaiIso();
  const startWindow = (profileRow.start_date && profileRow.start_date > today) ? profileRow.start_date : today;
  const endWindow = addDaysIso(startWindow, 7);

  const upcomingRes = await db.prepare(
    `SELECT * FROM art_node_light_table
     WHERE profile_id = ? AND current_light IN ('red', 'yellow')
       AND planned_date != '' AND planned_date >= ? AND planned_date <= ?
     ORDER BY planned_date ASC, (CASE WHEN current_light = 'red' THEN 0 ELSE 1 END) ASC, sort_order ASC
     LIMIT 60`
  ).bind(profileId, startWindow, endWindow).all().catch(() => ({ results: [] }));

  const droppedRes = await db.prepare(
    `SELECT subject_key, chapter_title, COUNT(*) AS cnt, GROUP_CONCAT(node_title, '、') AS samples
     FROM art_node_light_table
     WHERE profile_id = ? AND current_light = 'gray'
     GROUP BY subject_key, chapter_title
     ORDER BY cnt DESC
     LIMIT 36`
  ).bind(profileId).all().catch(() => ({ results: [] }));

  const droppedSummary = (droppedRes?.results || []).map(r => ({
    subjectKey: r.subject_key,
    subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
    chapterTitle: r.chapter_title || '',
    count: Number(r.cnt || 0),
    sampleTitles: String(r.samples || '').split('、').filter(Boolean).slice(0, 3)
  }));

  return {
    lightSummary,
    clearedNodes: (clearedRes?.results || []).map(formatLightNodeRow),
    upcomingNodes: (upcomingRes?.results || []).map(formatLightNodeRow),
    droppedSummary
  };
}

export async function buildLightCategoryListPayload(db, {
  profileRow,
  filter = 'all',
  subjectKey = '',
  search = '',
  maxRows = 500
} = {}) {
  if (!db || !profileRow?.profile_id) {
    return { lightSummary: null, filter: 'all', subjectKey: '', search: '', nodes: [], totalFiltered: 0, truncated: false };
  }
  const lightSummary = await getProfileLightSummary(db, profileRow, { ensureInit: true });
  const profileId = profileRow.profile_id;
  const cleanSubj = SUBJECT_LABELS[subjectKey] ? subjectKey : '';
  const cleanFilter = ['all', 'red', 'yellow', 'green', 'gray'].includes(filter) ? filter : 'all';
  const cleanSearch = String(search || '').trim();
  const safeLimit = Math.max(1, Math.min(600, Math.trunc(Number(maxRows || 500))));

  const whereClauses = ['profile_id = ?'];
  const binds = [profileId];
  if (cleanSubj) {
    whereClauses.push('subject_key = ?');
    binds.push(cleanSubj);
  }
  if (['red', 'yellow', 'green', 'gray'].includes(cleanFilter)) {
    whereClauses.push('current_light = ?');
    binds.push(cleanFilter);
  }
  if (cleanSearch) {
    whereClauses.push(`(chapter_title LIKE ? OR node_title LIKE ?)`);
    const pat = `%${cleanSearch}%`;
    binds.push(pat, pat);
  }

  const whereSql = whereClauses.join(' AND ');
  const countRow = await db.prepare(
    `SELECT COUNT(*) AS cnt FROM art_node_light_table WHERE ${whereSql}`
  ).bind(...binds).first().catch(() => ({ cnt: 0 }));
  const totalFiltered = Number(countRow?.cnt || 0);

  const rowsRes = await db.prepare(
    `SELECT * FROM art_node_light_table WHERE ${whereSql} ORDER BY sort_order ASC LIMIT ?`
  ).bind(...binds, safeLimit).all().catch(() => ({ results: [] }));
  const nodes = (rowsRes?.results || []).map(formatLightNodeRow);

  return {
    lightSummary,
    filter: cleanFilter,
    subjectKey: cleanSubj,
    search: cleanSearch,
    nodes,
    totalFiltered,
    truncated: totalFiltered > nodes.length
  };
}

// ==================== 总体作战进度与量化掉分预警指挥舱聚合引擎 ====================

const BENCHMARK_DEADLINE_MAP = Object.freeze({
  cn: { nodeDeadline: '2027-05-18', questionDeadline: '2027-05-20', recitationDeadline: '2027-05-22' },
  math: { nodeDeadline: '2027-05-24', questionDeadline: '2027-05-25', recitationDeadline: '' },
  en: { nodeDeadline: '2027-05-21', questionDeadline: '2027-05-23', recitationDeadline: '2027-05-25' },
  politics: { nodeDeadline: '2027-05-19', questionDeadline: '2027-05-21', recitationDeadline: '2027-05-24' },
  hist: { nodeDeadline: '2027-05-20', questionDeadline: '2027-05-22', recitationDeadline: '2027-05-25' },
  geo: { nodeDeadline: '2027-05-17', questionDeadline: '2027-05-19', recitationDeadline: '2027-05-22' }
});

function buildDropWarningSnapshot({
  subjects = [],
  timeProgressPct = 42.5,
  targetTotal = 500,
  baselineTotal = 345
} = {}) {
  const warnings = [];
  let totalDropLow = 0;
  let totalDropHigh = 0;
  for (const s of subjects) {
    if (s.status !== 'warning') continue;
    const lagPct = Math.max(0, Number((timeProgressPct - s.completionPct).toFixed(1)));
    const gainRoom = Math.max(18, Number(s.targetScore || 80) - Number(s.baselineScore || 45));
    const dropMid = Math.max(4, Math.round(gainRoom * Math.min(0.45, (lagPct + s.backlogNodes * 0.08) / 55)));
    const dropLow = Math.max(3, dropMid - 2);
    const dropHigh = dropLow + Math.max(3, Math.round(dropMid * 0.28));
    totalDropLow += dropLow;
    totalDropHigh += dropHigh;
    const detailParts = [];
    if (s.backlogNodes > 0) detailParts.push(`积压 ${s.backlogNodes} 个考点`);
    if (s.backlogQuestions > 0) detailParts.push(`${s.backlogQuestions} 题未清`);
    if (s.recitPlanned > 0 && s.backlogRecitations > 0) detailParts.push(`${s.backlogRecitations} 条背诵未核验`);
    const impactModule = s.affectedModules || (s.subjectKey === 'math'
      ? '《数列与立体几何大题》'
      : (s.subjectKey === 'hist' ? '《中国近现代史材料踩分术语与时间轴》' : `《${s.subjectLabel}核心高分母题》`));
    warnings.push({
      subjectKey: s.subjectKey,
      subjectLabel: s.subjectLabel,
      lagPct,
      backlogNodes: s.backlogNodes,
      backlogQuestions: s.backlogQuestions,
      backlogRecitations: s.backlogRecitations,
      dropLow,
      dropHigh,
      affectedModules: impactModule,
      message: `${s.subjectLabel}进度滞后 ${lagPct}%（${detailParts.join(' / ') || '节奏落后时间线'}）：将挤占后期${impactModule}专项时间，预计导致${s.subjectLabel}单科比原计划低 ${dropLow}~${dropHigh} 分`
    });
  }
  return {
    hasWarning: warnings.length > 0,
    warnings,
    totalScoreDropLow: totalDropLow,
    totalScoreDropHigh: totalDropHigh,
    projectedSlipLow: Math.max(baselineTotal, targetTotal - totalDropHigh),
    projectedSlipHigh: Math.max(baselineTotal, targetTotal - totalDropLow),
    chainSummary: warnings.length
      ? `若不及时补齐积压，文化课预计总分将从原定目标 ${targetTotal} 分下滑约 ${totalDropLow}~${totalDropHigh} 分（落至 ${Math.max(baselineTotal, targetTotal - totalDropHigh)}~${Math.max(baselineTotal, targetTotal - totalDropLow)} 分）`
      : `当前各科实际消灯与刷题进度均领先/紧贴时间线，预计稳定冲刺 ${targetTotal} 分目标！`
  };
}

function calcDaysRemaining(refDateIso, endDateIso) {
  const parseMs = iso => {
    const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : 0;
  };
  const r = parseMs(refDateIso || defaultTodayShanghaiIso());
  const e = parseMs(endDateIso || '2027-05-31');
  if (!r || !e) return 0;
  return Math.max(0, Math.round((e - r) / 86400000));
}

function finalizeCombatPayload({
  isBenchmarkDemo = true,
  badgeLabel = '标杆演示 · 登录后自动同步您的实时数据',
  profileId = '',
  displayName = '495~510分艺考冲刺标杆生',
  baselineTotal = 345,
  targetTotal = 500,
  currentExpectedScore = null,
  studyMode = 'full_time',
  studyModeLabel = '',
  offlineLessonTotal = 120,
  startDate = '2026-12-01',
  endDate = '2027-05-31',
  refDate = '',
  redDeadline = '',
  yellowDeadline = '',
  elapsedStudyDays = 60,
  totalStudyDays = 142,
  timeProgressPct = 42.5,
  subjectRows = [],
  stubbornCount = 0,
  nextTargetNode = null
} = {}) {
  const mustAttackTotal = subjectRows.reduce((s, r) => s + r.nodesPlanned, 0);
  const clearedNodesTotal = subjectRows.reduce((s, r) => s + r.nodesCleared, 0);
  const questionsPlannedTotal = subjectRows.reduce((s, r) => s + r.questionsPlanned, 0);
  const questionsDoneTotal = subjectRows.reduce((s, r) => s + r.questionsDone, 0);
  const recitPlannedTotal = subjectRows.reduce((s, r) => s + r.recitPlanned, 0);
  const recitDoneTotal = subjectRows.reduce((s, r) => s + r.recitDone, 0);

  const nodeRate = mustAttackTotal ? (clearedNodesTotal / mustAttackTotal) : 0;
  const qRate = questionsPlannedTotal ? (questionsDoneTotal / questionsPlannedTotal) : 0;
  const rRate = recitPlannedTotal ? (recitDoneTotal / recitPlannedTotal) : qRate;
  const overallCompletionPct = Number(((nodeRate * 0.42 + qRate * 0.36 + rRate * 0.22) * 100).toFixed(1));
  const nodeCompletionPct = Number(((mustAttackTotal ? clearedNodesTotal / mustAttackTotal : 0) * 100).toFixed(1));

  const enrichedSubjs = subjectRows.map(r => {
    const greenCnt = Math.max(0, Math.min(r.nodesPlanned, Number(r.nodesCleared || 0)));
    const remNodes = Math.max(0, r.nodesPlanned - greenCnt);
    const hasExplicitLights = Number.isFinite(Number(r.redCount)) && Number.isFinite(Number(r.yellowCount));
    const redCnt = hasExplicitLights
      ? Math.max(0, Math.min(remNodes, Number(r.redCount)))
      : Math.min(remNodes, Math.round(remNodes * 0.34));
    const yellowCnt = Math.max(0, remNodes - redCnt);
    const grayCnt = Math.max(0, Number(r.grayCount || 0));

    const nPct = r.nodesPlanned ? (greenCnt / r.nodesPlanned) * 100 : 100;
    const qPct = r.questionsPlanned ? (r.questionsDone / r.questionsPlanned) * 100 : 100;
    const rPct = r.recitPlanned ? (r.recitDone / r.recitPlanned) * 100 : qPct;
    const completionPct = Number(((nPct * 0.45 + qPct * 0.35 + (r.recitPlanned ? rPct * 0.20 : qPct * 0.20))).toFixed(1));
    const deltaPct = Number((completionPct - timeProgressPct).toFixed(1));
    const backlogNodes = Math.max(0, Math.round(r.nodesPlanned * Math.max(0, timeProgressPct - nPct) / 100));
    const backlogQuestions = Math.max(0, Math.round(r.questionsPlanned * Math.max(0, timeProgressPct - qPct) / 100));
    const backlogRecitations = r.recitPlanned ? Math.max(0, Math.round(r.recitPlanned * Math.max(0, timeProgressPct - rPct) / 100)) : 0;
    let status = 'steady';
    let statusLabel = '🔵 稳步推进';
    if (deltaPct >= 2.5) { status = 'ahead'; statusLabel = '🟢 进度超前'; }
    else if (deltaPct <= -4.0 || (r.forceWarning)) { status = 'warning'; statusLabel = '🔴 拖拉预警'; }

    const netGain = Math.max(0, Number(r.targetScore || 0) - Number(r.baselineScore || 0));
    const curSubjScore = Number.isFinite(Number(r.currentScore))
      ? Number(r.currentScore)
      : Math.min(
          Number(r.targetScore || 0),
          Math.round(Number(r.baselineScore || 0) + netGain * (r.nodesPlanned ? greenCnt / r.nodesPlanned : 0))
        );

    return {
      ...r,
      nodesCleared: greenCnt,
      greenCount: greenCnt,
      yellowCount: yellowCnt,
      redCount: redCnt,
      grayCount: grayCnt,
      netGain,
      currentScore: curSubjScore,
      completionPct,
      nodePct: Number(nPct.toFixed(1)),
      questionPct: Number(qPct.toFixed(1)),
      recitPct: r.recitPlanned ? Number(rPct.toFixed(1)) : null,
      deltaPct,
      backlogNodes,
      backlogQuestions,
      backlogRecitations,
      status,
      statusLabel
    };
  });

  const grayNodesCount = enrichedSubjs.reduce((s, r) => s + r.grayCount, 0);
  const totalCatalogNodes = mustAttackTotal + grayNodesCount;
  const yellowTotal = enrichedSubjs.reduce((s, r) => s + r.yellowCount, 0);
  const redTotal = enrichedSubjs.reduce((s, r) => s + r.redCount, 0);
  const sumCurScore = enrichedSubjs.reduce((s, r) => s + r.currentScore, 0);
  const resolvedCurrentScore = (currentExpectedScore !== null && Number.isFinite(Number(currentExpectedScore)))
    ? Math.max(baselineTotal, Math.min(targetTotal, Math.round(Number(currentExpectedScore))))
    : Math.max(baselineTotal, Math.min(targetTotal, sumCurScore));

  const undergradLine = 350;
  const resolvedModeLabel = studyModeLabel || (studyMode === 'part_time' ? '非全脱产走读冲刺' : '全脱产封闭冲刺');
  const daysRemaining = calcDaysRemaining(refDate || defaultTodayShanghaiIso(), endDate);
  const resolvedRedDeadline = redDeadline || endDate || '2027-04-20';
  const resolvedYellowDeadline = yellowDeadline || endDate || '2027-05-15';
  const resolvedNextTarget = nextTargetNode || (() => {
    const pick = enrichedSubjs.find(s => s.redCount > 0 || s.yellowCount > 0);
    return pick
      ? { nodeId: `${pick.subjectKey}_next`, subjectKey: pick.subjectKey, subjectLabel: pick.subjectLabel, nodeTitle: (pick.affectedModules || `${pick.subjectLabel}核心考点`).replace(/[《》]/g, '') }
      : { nodeId: '', subjectKey: 'math', subjectLabel: '全科', nodeTitle: '全科已全部消灯通关' };
  })();

  const lightBreakdown = {
    greenCount: clearedNodesTotal,
    greenDeadline: endDate,
    yellowCount: yellowTotal,
    yellowDeadline: resolvedYellowDeadline,
    redCount: redTotal,
    redDeadline: resolvedRedDeadline,
    grayCount: grayNodesCount
  };

  const warningSummary = buildDropWarningSnapshot({
    subjects: enrichedSubjs,
    timeProgressPct,
    targetTotal,
    baselineTotal
  });

  // 构造同结构的“正常达标切换快照”供首页一键对比体验（保持三色守恒）
  const normalSubjects = enrichedSubjs.map(s => {
    const targetPct = Math.max(timeProgressPct + 3.2, s.completionPct);
    const nextNC = Math.min(s.nodesPlanned, Math.max(s.nodesCleared, Math.round((s.nodesPlanned * targetPct) / 100)));
    const nextQC = Math.min(s.questionsPlanned, Math.max(s.questionsDone, Math.round((s.questionsPlanned * targetPct) / 100)));
    const nextRC = s.recitPlanned ? Math.min(s.recitPlanned, Math.max(s.recitDone, Math.round((s.recitPlanned * targetPct) / 100))) : 0;
    const remN = Math.max(0, s.nodesPlanned - nextNC);
    const nextRed = Math.min(remN, Math.round(remN * 0.25));
    const nextYellow = Math.max(0, remN - nextRed);
    return {
      ...s,
      nodesCleared: nextNC,
      greenCount: nextNC,
      redCount: nextRed,
      yellowCount: nextYellow,
      currentScore: Math.min(s.targetScore, Math.round(s.baselineScore + s.netGain * (s.nodesPlanned ? nextNC / s.nodesPlanned : 0))),
      questionsDone: nextQC,
      recitDone: nextRC,
      completionPct: Number(targetPct.toFixed(1)),
      nodePct: Number(((s.nodesPlanned ? nextNC / s.nodesPlanned : 1) * 100).toFixed(1)),
      questionPct: Number(((s.questionsPlanned ? nextQC / s.questionsPlanned : 1) * 100).toFixed(1)),
      recitPct: s.recitPlanned ? Number(((nextRC / s.recitPlanned) * 100).toFixed(1)) : null,
      deltaPct: Number((targetPct - timeProgressPct).toFixed(1)),
      backlogNodes: 0,
      backlogQuestions: 0,
      backlogRecitations: 0,
      status: 'ahead',
      statusLabel: '🟢 进度超前'
    };
  });
  const normCleared = normalSubjects.reduce((s, r) => s + r.nodesCleared, 0);
  const normYellow = normalSubjects.reduce((s, r) => s + r.yellowCount, 0);
  const normRed = normalSubjects.reduce((s, r) => s + r.redCount, 0);
  const normCurScore = Math.max(baselineTotal, Math.min(targetTotal, normalSubjects.reduce((s, r) => s + r.currentScore, 0)));

  return {
    isBenchmarkDemo,
    badgeLabel,
    profileId,
    displayName,
    baselineTotal,
    targetTotal,
    currentExpectedScore: resolvedCurrentScore,
    totalNetGain: Math.max(0, targetTotal - baselineTotal),
    undergradLine,
    undergradLineDelta: targetTotal - undergradLine,
    studyMode,
    studyModeLabel: resolvedModeLabel,
    offlineLessonTotal: Math.max(0, Number(offlineLessonTotal || 0)),
    grayNodesCount,
    totalCatalogNodes,
    startDate,
    endDate,
    daysRemaining,
    elapsedStudyDays,
    totalStudyDays,
    timeProgressPct,
    overallCompletionPct,
    nodeCompletionPct,
    stubbornCount,
    nextTargetNode: resolvedNextTarget,
    lightBreakdown,
    totals: {
      mustAttackTotal,
      clearedNodesTotal,
      nodesDeadline: endDate,
      questionsPlannedTotal,
      questionsDoneTotal,
      questionsDeadline: endDate,
      recitPlannedTotal,
      recitDoneTotal,
      recitDeadline: endDate
    },
    subjects: enrichedSubjs,
    warningSummary,
    normalSnapshot: {
      badgeLabel: '正常达标对照视图 · 各科紧贴时间线',
      overallCompletionPct: Number(Math.max(timeProgressPct + 3.2, overallCompletionPct).toFixed(1)),
      nodeCompletionPct: Number(((mustAttackTotal ? normCleared / mustAttackTotal : 0) * 100).toFixed(1)),
      currentExpectedScore: normCurScore,
      lightBreakdown: {
        greenCount: normCleared,
        greenDeadline: endDate,
        yellowCount: normYellow,
        yellowDeadline: resolvedYellowDeadline,
        redCount: normRed,
        redDeadline: resolvedRedDeadline,
        grayCount: grayNodesCount
      },
      totals: {
        mustAttackTotal,
        clearedNodesTotal: normCleared,
        nodesDeadline: endDate,
        questionsPlannedTotal,
        questionsDoneTotal: normalSubjects.reduce((s, r) => s + r.questionsDone, 0),
        questionsDeadline: endDate,
        recitPlannedTotal,
        recitDoneTotal: normalSubjects.reduce((s, r) => s + r.recitDone, 0),
        recitDeadline: endDate
      },
      subjects: normalSubjects,
      warningSummary: buildDropWarningSnapshot({ subjects: normalSubjects, timeProgressPct, targetTotal, baselineTotal })
    }
  };
}

export function buildBenchmarkOverallProgress({ simulateLag = true } = {}) {
  // 严格数学守恒：六科必攻考点 = 2,006（+ 战略放弃 461 = 2,467）；六科总题数 = 3,480；六科总背诵 = 3,072
  const rows = [
    {
      subjectKey: 'cn', subjectLabel: '语文', baselineScore: 86, targetScore: 105,
      nodesPlanned: 142, nodesCleared: 64, redCount: 24, yellowCount: 54, grayCount: 11,
      questionsPlanned: 420, questionsDone: 188,
      recitPlanned: 620, recitDone: 278,
      affectedModules: '《文言实词与名篇理解默写》',
      ...BENCHMARK_DEADLINE_MAP.cn
    },
    {
      subjectKey: 'math', subjectLabel: '数学', baselineScore: 36, targetScore: 76,
      nodesPlanned: 526, nodesCleared: simulateLag ? 138 : 234,
      redCount: simulateLag ? 176 : 112, yellowCount: simulateLag ? 212 : 180, grayCount: 242,
      questionsPlanned: 960, questionsDone: simulateLag ? 258 : 422,
      recitPlanned: 0, recitDone: 0, recitationNote: '无硬性背诵 / 仅公式口诀',
      affectedModules: '《数列与立体几何大题》',
      forceWarning: simulateLag,
      ...BENCHMARK_DEADLINE_MAP.math
    },
    {
      subjectKey: 'en', subjectLabel: '英语', baselineScore: 54, targetScore: 90,
      nodesPlanned: 168, nodesCleared: 78, redCount: 32, yellowCount: 58, grayCount: 10,
      questionsPlanned: 540, questionsDone: 248,
      recitPlanned: 980, recitDone: 446,
      affectedModules: '《高频词群与七选五完形》',
      ...BENCHMARK_DEADLINE_MAP.en
    },
    {
      subjectKey: 'politics', subjectLabel: '政治', baselineScore: 58, targetScore: 80,
      nodesPlanned: 442, nodesCleared: 202, redCount: 84, yellowCount: 156, grayCount: 70,
      questionsPlanned: 580, questionsDone: 262,
      recitPlanned: 540, recitDone: 244,
      affectedModules: '《哲学与政治生活主观题模板》',
      ...BENCHMARK_DEADLINE_MAP.politics
    },
    {
      subjectKey: 'hist', subjectLabel: '历史', baselineScore: 56, targetScore: 76,
      nodesPlanned: 406, nodesCleared: simulateLag ? 136 : 182,
      redCount: simulateLag ? 128 : 96, yellowCount: simulateLag ? 142 : 128, grayCount: 64,
      questionsPlanned: 520, questionsDone: simulateLag ? 186 : 232,
      recitPlanned: 532, recitDone: simulateLag ? 174 : 238,
      affectedModules: '《中国近现代史材料踩分术语与时间轴》',
      forceWarning: simulateLag,
      ...BENCHMARK_DEADLINE_MAP.hist
    },
    {
      subjectKey: 'geo', subjectLabel: '地理', baselineScore: 55, targetScore: 73,
      nodesPlanned: 322, nodesCleared: 148, redCount: 62, yellowCount: 112, grayCount: 64,
      questionsPlanned: 460, questionsDone: 210,
      recitPlanned: 400, recitDone: 182,
      affectedModules: '《大气受热过程与区位因果链》',
      ...BENCHMARK_DEADLINE_MAP.geo
    }
  ];

  const payload = finalizeCombatPayload({
    isBenchmarkDemo: true,
    badgeLabel: '标杆演示 · 登录后自动同步您的实时数据',
    profileId: '',
    displayName: '艺考标杆冲刺生（500分档示范）',
    baselineTotal: 345,
    targetTotal: 500,
    studyMode: 'full_time',
    studyModeLabel: '全脱产封闭冲刺',
    offlineLessonTotal: 120,
    startDate: '2026-12-01',
    endDate: '2027-05-31',
    refDate: '2027-02-08',
    redDeadline: '2027-04-20',
    yellowDeadline: '2027-05-15',
    elapsedStudyDays: 60,
    totalStudyDays: 142,
    timeProgressPct: 42.5,
    subjectRows: rows,
    stubbornCount: 2,
    nextTargetNode: {
      nodeId: 'senior_math_c32_i1',
      subjectKey: 'math',
      subjectLabel: '数学',
      nodeTitle: '数列求通项与错位相减法'
    }
  });

  // 补充一条默认演示的模拟拖拉场景给切换按钮复用（浅拷贝防循环引用导致 JSON 序列化报错）
  payload.simulatedLagSnapshot = {
    badgeLabel: '模拟拖拉掉分预警演示',
    overallCompletionPct: payload.overallCompletionPct,
    nodeCompletionPct: payload.nodeCompletionPct,
    currentExpectedScore: payload.currentExpectedScore,
    lightBreakdown: payload.lightBreakdown,
    totals: payload.totals,
    subjects: payload.subjects,
    warningSummary: payload.warningSummary
  };
  return payload;
}

export async function computeOverallCombatProgress(db, {
  profileRow = null,
  todayDate = ''
} = {}) {
  if (!db || !profileRow?.profile_id) {
    return buildBenchmarkOverallProgress({ simulateLag: true });
  }

  const profile = formatArtProfileRow(profileRow);
  const summary = await getProfileLightSummary(db, profileRow, { ensureInit: true });
  const profileId = profileRow.profile_id;
  const today = (todayDate || defaultTodayShanghaiIso()).slice(0, 10);

  const [tasksRes, nodeDatesRes, recStatsRes, stubbornCntRow, nextTargetRow, lightMaxDates] = await Promise.all([
    db.prepare(
      `SELECT task_id, task_kind, task_date, subject_keys_json, total_questions, status, wrong_q_ids_json
       FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
    ).bind(profileId).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT subject_key, MAX(CASE WHEN current_light IN ('red','yellow') AND planned_date != '' THEN planned_date ELSE '' END) AS max_node_date,
              GROUP_CONCAT(CASE WHEN current_light = 'red' THEN chapter_title ELSE NULL END) AS red_chaps
       FROM art_node_light_table WHERE profile_id = ? GROUP BY subject_key`
    ).bind(profileId).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT subject_key, COUNT(*) AS total_cnt, SUM(CASE WHEN verify_status = 'passed' THEN 1 ELSE 0 END) AS pass_cnt,
              MAX(verify_due_date) AS max_due
       FROM art_recitation_logs WHERE profile_id = ? GROUP BY subject_key`
    ).bind(profileId).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT COUNT(*) AS cnt FROM art_wrong_book WHERE profile_id = ? AND status = 'stubborn'`
    ).bind(profileId).first().catch(() => ({ cnt: 0 })),
    db.prepare(
      `SELECT node_id, subject_key, node_title
       FROM art_node_light_table
       WHERE profile_id = ? AND current_light IN ('red', 'yellow')
       ORDER BY (CASE WHEN current_light = 'red' THEN 0 ELSE 1 END) ASC,
                (CASE WHEN planned_date != '' THEN planned_date ELSE '9999-12-31' END) ASC,
                sort_order ASC
       LIMIT 1`
    ).bind(profileId).first().catch(() => null),
    db.prepare(
      `SELECT MAX(CASE WHEN current_light = 'red' AND planned_date != '' THEN planned_date ELSE '' END) AS red_max,
              MAX(CASE WHEN current_light = 'yellow' AND planned_date != '' THEN planned_date ELSE '' END) AS yellow_max
       FROM art_node_light_table WHERE profile_id = ?`
    ).bind(profileId).first().catch(() => null)
  ]);

  const tasks = tasksRes?.results || [];
  const studyTasks = tasks.filter(t => (t.task_kind || 'study') === 'study' || t.task_kind === 'remedy');
  const totalStudyDays = Math.max(1, studyTasks.length);
  const elapsedStudyDays = Math.max(
    1,
    studyTasks.filter(t => t.task_date <= today || t.status === 'graded' || t.status === 'completed').length || Math.min(totalStudyDays, 1)
  );
  const timeProgressPct = Number(Math.min(100, Math.max(5, (elapsedStudyDays / totalStudyDays) * 100)).toFixed(1));

  // 从日历学习任务聚合每科总刷题数与已完成题数，保证严格等于总计划题数
  const qBySubj = new Map();
  const qDoneBySubj = new Map();
  const qLastDateBySubj = new Map();
  const subjs = orderSubjectsCanonically(profile.selectedSubjects?.length ? profile.selectedSubjects : CANONICAL_LIGHT_SUBJECT_ORDER);
  for (const sk of subjs) {
    qBySubj.set(sk, 0);
    qDoneBySubj.set(sk, 0);
    qLastDateBySubj.set(sk, profile.endDate || '2027-05-31');
  }

  for (const t of studyTasks) {
    const tSubjs = safeParseJsonArray(t.subject_keys_json).filter(k => SUBJECT_LABELS[k]);
    const useSubjs = tSubjs.length ? tSubjs : [subjs[0]];
    const totalQ = Math.max(0, Number(t.total_questions || 0));
    const isDone = t.status === 'graded' || t.status === 'completed';
    const baseEach = Math.floor(totalQ / useSubjs.length);
    let rem = totalQ - baseEach * useSubjs.length;
    for (const sk of useSubjs) {
      const share = baseEach + (rem > 0 ? 1 : 0);
      if (rem > 0) rem -= 1;
      qBySubj.set(sk, (qBySubj.get(sk) || 0) + share);
      if (isDone) qDoneBySubj.set(sk, (qDoneBySubj.get(sk) || 0) + share);
      if (t.task_date && t.task_date > (qLastDateBySubj.get(sk) || '')) qLastDateBySubj.set(sk, t.task_date);
    }
  }

  const nodeMetaMap = new Map((nodeDatesRes?.results || []).map(r => [r.subject_key, r]));
  const recMap = new Map((recStatsRes?.results || []).map(r => [r.subject_key, r]));
  const wbStratMap = new Map((profile.workloadBudget?.strategyTable?.rows || []).map(r => [r.subjectKey, r]));
  const totalRecitPlannedWb = Math.max(0, Number(profile.workloadBudget?.totalRecitationPlanned || studyTasks.length * 40));
  const recitSubjs = subjs.filter(sk => sk !== 'math');

  const summaryMap = new Map((summary?.bySubject || []).map(s => [s.subjectKey, s]));
  const subjectRows = subjs.map((sk, idx) => {
    const ls = summaryMap.get(sk) || { totalNodes: 0, greenCount: 0, yellowCount: 0, redCount: 0, grayCount: 0 };
    const grayCnt = Number(ls.grayCount || 0);
    const mustAttack = Math.max(0, Number(ls.totalNodes || 0) - grayCnt);
    const cleared = Math.min(mustAttack, Number(ls.greenCount || 0));
    const remMust = Math.max(0, mustAttack - cleared);
    const redCnt = Math.min(remMust, Math.max(0, Number(ls.redCount || 0)));
    const yellowCnt = Math.max(0, remMust - redCnt);
    const nMeta = nodeMetaMap.get(sk) || {};
    const recRow = recMap.get(sk);
    const wbRecDefault = sk === 'math'
      ? 0
      : Math.floor(totalRecitPlannedWb / Math.max(1, recitSubjs.length)) + (recitSubjs.indexOf(sk) === 0 ? totalRecitPlannedWb % Math.max(1, recitSubjs.length) : 0);
    const recitPlanned = sk === 'math' ? 0 : Math.max(Number(recRow?.total_cnt || 0), wbRecDefault);
    const recitDone = sk === 'math' ? 0 : Number(recRow?.pass_cnt || 0);
    const strat = wbStratMap.get(sk);
    const redChapSample = String(nMeta.red_chaps || '').split(',').filter(Boolean)[0] || '';
    return {
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk] || sk,
      baselineScore: Number(strat?.baselineScore ?? profile.subjectBaselines?.[sk] ?? 50),
      targetScore: Number(strat?.targetScore ?? profile.workloadBudget?.strategyTable?.targetMap?.[sk] ?? 75),
      nodesPlanned: mustAttack,
      nodesCleared: cleared,
      redCount: redCnt,
      yellowCount: yellowCnt,
      grayCount: grayCnt,
      questionsPlanned: qBySubj.get(sk) || 0,
      questionsDone: qDoneBySubj.get(sk) || 0,
      recitPlanned,
      recitDone,
      recitationNote: sk === 'math' ? '无硬性背诵 / 仅公式口诀' : '',
      nodeDeadline: (nMeta.max_node_date && nMeta.max_node_date.length === 10) ? nMeta.max_node_date : (profile.endDate || '2027-05-31'),
      questionDeadline: qLastDateBySubj.get(sk) || profile.endDate || '2027-05-31',
      recitationDeadline: sk === 'math' ? '' : ((recRow?.max_due && recRow.max_due.length === 10) ? recRow.max_due : (profile.endDate || '2027-05-31')),
      affectedModules: redChapSample ? `《${redChapSample}》` : `《${SUBJECT_LABELS[sk] || sk}核心高分专题》`
    };
  });

  const nextTargetObj = nextTargetRow
    ? {
        nodeId: nextTargetRow.node_id || '',
        subjectKey: nextTargetRow.subject_key || 'math',
        subjectLabel: SUBJECT_LABELS[nextTargetRow.subject_key] || nextTargetRow.subject_key || '重点学科',
        nodeTitle: nextTargetRow.node_title || '核心考点攻克'
      }
    : null;

  const payload = finalizeCombatPayload({
    isBenchmarkDemo: false,
    badgeLabel: `实时云端战报 · ${profile.displayName || '当前学员'}`,
    profileId,
    displayName: profile.displayName || '艺考冲刺学员',
    baselineTotal: Number(profile.baselineTotalScore || 320),
    targetTotal: Number(profile.currentTargetScore || profile.targetTotalScore || 450),
    currentExpectedScore: Number.isFinite(Number(summary?.currentExpectedScore)) ? Number(summary.currentExpectedScore) : null,
    studyMode: profile.studyMode || 'full_time',
    offlineLessonTotal: Number(profile.offlineLessonTotal || 0),
    startDate: profile.startDate || '2026-12-01',
    endDate: profile.endDate || '2027-05-31',
    refDate: today,
    redDeadline: (lightMaxDates?.red_max && lightMaxDates.red_max.length === 10) ? lightMaxDates.red_max : (profile.endDate || '2027-05-31'),
    yellowDeadline: (lightMaxDates?.yellow_max && lightMaxDates.yellow_max.length === 10) ? lightMaxDates.yellow_max : (profile.endDate || '2027-05-31'),
    elapsedStudyDays,
    totalStudyDays,
    timeProgressPct,
    subjectRows,
    stubbornCount: Number(stubbornCntRow?.cnt || 0),
    nextTargetNode: nextTargetObj
  });

  // 同时提供一个模拟滞后快照以便用户演示切换预警效果
  const demoLagRows = payload.subjects.map((s, idx) => {
    const forceLag = idx === 1 || idx === 4;
    return {
      ...s,
      nodesCleared: forceLag ? Math.floor(s.nodesPlanned * Math.max(0.05, (timeProgressPct - 15) / 100)) : s.nodesCleared,
      questionsDone: forceLag ? Math.floor(s.questionsPlanned * Math.max(0.05, (timeProgressPct - 14) / 100)) : s.questionsDone,
      recitDone: (forceLag && s.recitPlanned > 0) ? Math.floor(s.recitPlanned * Math.max(0.05, (timeProgressPct - 12) / 100)) : s.recitDone,
      forceWarning: forceLag
    };
  });
  payload.simulatedLagSnapshot = finalizeCombatPayload({
    isBenchmarkDemo: payload.isBenchmarkDemo,
    badgeLabel: '模拟拖拉掉分预警演示',
    profileId,
    displayName: payload.displayName,
    baselineTotal: payload.baselineTotal,
    targetTotal: payload.targetTotal,
    studyMode: payload.studyMode,
    offlineLessonTotal: payload.offlineLessonTotal,
    startDate: payload.startDate,
    endDate: payload.endDate,
    refDate: today,
    redDeadline: payload.lightBreakdown?.redDeadline,
    yellowDeadline: payload.lightBreakdown?.yellowDeadline,
    elapsedStudyDays,
    totalStudyDays,
    timeProgressPct,
    subjectRows: demoLagRows,
    stubbornCount: payload.stubbornCount,
    nextTargetNode: nextTargetObj
  });

  return payload;
}
