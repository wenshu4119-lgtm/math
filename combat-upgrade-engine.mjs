// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 四大实战场景增量引擎（零 AI 算力损耗 · 纯 D1 结构化题库与确定性教研规则驱动）

import { findManualNodeById, getPublicCatalogPayload } from './manual-catalog.mjs';
import { getTeacherClassroomLights } from './teacher-classroom-store.mjs';
import { getPresetRecitation,withExplicitRecitationFields } from './preset-recitation.mjs';
import { loadLessonPrerequisiteQuestions } from './art-foundation.mjs';
import {
  SUBJECT_LABELS,
  addDaysIso,
  buildDeepStudyDigest,
  defaultTodayShanghaiIso,
  safeParseJsonArray,
  safeParseJsonObj
} from './art-sprint-engine.mjs';
import {
  hydrateBankQuestionFull,
  buildConceptCardForNode,
  fetchValidQuestionsForNode,
  fetchRecitationItemsForNode
} from './art-light-table.mjs';
import {
  RECITATION_SECTION_ORDER,
  RECITATION_SECTION_META,
  enrichAndOrderRecitationEntry,
  buildClozeForRecitationItem
} from './art-recitation-pack.mjs';
import { sanitizeBrokenLatexText, safeSlicePreservingMath } from './latex-math-utils.mjs';
import { configureLearnerCategory, normalizeUserScene, sceneCategory, NORMALIZED_SCENE_SQL } from './scene-routing.mjs';

export const ALLOWED_HELP_TAGS = Object.freeze([
  '看解析仍不懂',
  '计算步骤卡壳',
  '概念不清'
]);

export const BATTLE_REPORT_FOOTER = '考点消灯｜自主提分规划与学习效果检测系统（mrxu.uk）';
export const OFFLINE_CONTACT_NAME = '授课老师';
export const OFFLINE_CONTACT_PHONE = '18986280310';

export const SUBJECT_SHORT_LABELS = Object.freeze({
  cn: '语文',
  math: '数学',
  en: '英语',
  hist: '历史',
  geo: '地理',
  politics: '政治',
  phys: '物理',
  chem: '化学',
  bio: '生物'
});

function newId(prefix) {
  const rand = typeof crypto !== 'undefined' && crypto.randomUUID
    ? crypto.randomUUID().replace(/-/g, '').slice(0, 14)
    : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  return `${prefix}_${rand}`;
}

function nowIso() {
  return new Date().toISOString();
}

function shanghaiDay(value) {
  const dateText = String(value || '');
  if (/^\d{4}-\d{2}-\d{2}$/.test(dateText)) return dateText;
  const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(dateText) ? `${dateText.replace(' ', 'T')}Z` : dateText;
  const epoch = Date.parse(iso);
  return Number.isFinite(epoch) ? new Date(epoch + 8 * 3600000).toISOString().slice(0, 10) : '';
}

function normalizeReasonTags(rawTags) {
  const arr = Array.isArray(rawTags) ? rawTags : [];
  const filtered = arr.map(t => String(t || '').trim()).filter(t => ALLOWED_HELP_TAGS.includes(t));
  return filtered.length ? [...new Set(filtered)] : ['看解析仍不懂'];
}

// ==================== 模块二：零基础降维保护（战略弃考灰灯锁定） ====================

export function isNodeStrategicLockedGray(node = {}, targetScoreTier = 400) {
  if (node.nodeId?.startsWith('junior_math_pep_')) return false;
  const tier = Number(targetScoreTier || 400);
  const tag = String(node.difficultyTag || node.difficulty_tag || '');
  const title = String(node.title || node.nodeTitle || '');
  const level = String(node.difficultyLevel || node.difficulty_level || '');
  const sortOrder = Number(node.sortOrder ?? node.sort_order ?? 0);

  const isUltraHard = /超纲|竞赛|自主招生|压轴大题|压轴综合/.test(title) || tag === '扩展';
  const isHard = tag === '培优' || level === 'hard' || /压轴|培优|拓展|扩展|创新|导数|圆锥曲线|空间向量|极值|最值|二项式|排列组合/.test(title);
  const isMediumHard = tag === '中等' || /综合|证明|含参|恒成立|零点|放缩|数列求和|概率分布|材料分析|区位因素|辩证/.test(title) || (sortOrder % 5 === 4);

  if (tier <= 350) return isUltraHard || isHard || isMediumHard;
  if (tier <= 400) return isUltraHard || isHard;
  if (tier <= 450) return isUltraHard || tag === '培优' || /压轴|圆锥曲线|导数与/.test(title);
  return isUltraHard;
}

export async function applyTargetScoreTierLock(db, {
  studentId = '',
  profileId = '',
  targetScoreTier = 400,
  targetScore,
  goalPlanning,
  updateArtProfile = true,
  preventDecrease = false
} = {}) {
  const tier = resolveTargetTier(targetScoreTier);
  const score = Number(targetScore);
  const exactTarget = targetScore == null || !Number.isFinite(score) ? tier : Math.min(900, Math.max(0, Math.round(score)));
  if (!db) return { targetScoreTier: tier, lockedCount: 0, effectiveTotal: 0, rawTotal: 0 };

  if (studentId) {
    const result = await db.prepare(
      `UPDATE student_profiles SET target_score_tier = ?,
        workspace_state_json = json_set(
          CASE WHEN json_valid(workspace_state_json) THEN workspace_state_json ELSE '{}' END,
          '$.v2State.targetScoreTier', ?,
          '$.v2State.goalPlanning', json_patch(
            COALESCE(json_extract(CASE WHEN json_valid(workspace_state_json) THEN workspace_state_json ELSE '{}' END, '$.v2State.goalPlanning'), '{}'),
            json(?)
          )
        ),
        updated_at = datetime('now') WHERE student_id = ? AND (?=0 OR COALESCE(CAST(json_extract(
          CASE WHEN json_valid(workspace_state_json) THEN workspace_state_json ELSE '{}' END,
          '$.v2State.goalPlanning.targetScore') AS REAL),0)<=?)`
    ).bind(tier, tier, JSON.stringify({
      ...(goalPlanning && typeof goalPlanning === 'object' && !Array.isArray(goalPlanning) ? goalPlanning : {}),
      targetScore: exactTarget, targetScoreTier: tier
    }), studentId, Number(preventDecrease), exactTarget).run();
    if (preventDecrease && result.meta?.changes === 0) {
      throw Object.assign(new Error('已锁定的目标不能由学员降低。'), { status:403, code:'target_locked' });
    }
  }

  if (!updateArtProfile) return { ok: true, targetScoreTier: tier, targetScore: exactTarget };
  let resolvedPid = String(profileId || '').trim();
  if (!resolvedPid && studentId) {
    const pRow = await db.prepare(
      `SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0
         AND substr(profile_id, 1, 6) <> 'recit_' ORDER BY updated_at DESC LIMIT 1`
    ).bind(studentId).first().catch(() => null);
    resolvedPid = pRow?.profile_id || '';
  }

  let lockedCount = 0;
  let effectiveTotal = 0;
  let rawTotal = 0;

  if (resolvedPid) {
    await db.prepare(
      `UPDATE art_student_profiles SET target_total_score = ?, current_target_score = ?, updated_at = datetime('now') WHERE profile_id = ?`
    ).bind(Math.min(750, exactTarget), Math.min(750, exactTarget), resolvedPid).run();

    const rowsRes = await db.prepare(
      `SELECT node_id, node_title, difficulty_level, sort_order, initial_light, current_light
       FROM art_node_light_table WHERE profile_id = ?`
    ).bind(resolvedPid).all().catch(() => ({ results: [] }));
    const rows = rowsRes?.results || [];
    rawTotal = rows.length;
    const stmts = [];
    for (const r of rows) {
      const catNode = findManualNodeById(r.node_id);
      const locked = isNodeStrategicLockedGray({
        nodeId: r.node_id,
        title: r.node_title || catNode?.title || '',
        difficultyTag: catNode?.difficultyTag || '',
        difficultyLevel: r.difficulty_level,
        sortOrder: r.sort_order
      }, tier);
      if (locked) {
        lockedCount += 1;
        stmts.push(
          db.prepare(
            `UPDATE art_node_light_table
             SET locked_gray = 1, current_light = 'locked_gray', strategy_tag = '战略弃考(免考保护)', updated_at = datetime('now')
             WHERE profile_id = ? AND node_id = ?`
          ).bind(resolvedPid, r.node_id)
        );
      } else {
        effectiveTotal += 1;
        const restoreLight = r.current_light === 'locked_gray' ? (r.initial_light || 'yellow') : r.current_light;
        stmts.push(
          db.prepare(
            `UPDATE art_node_light_table
             SET locked_gray = 0, current_light = ?, updated_at = datetime('now')
             WHERE profile_id = ? AND node_id = ?`
          ).bind(restoreLight, resolvedPid, r.node_id)
        );
      }
    }
    if (stmts.length) {
      for (let i = 0; i < stmts.length; i += 80) {
        await db.batch(stmts.slice(i, i + 80));
      }
    }
  } else {
    const pub = getPublicCatalogPayload();
    const seniorCat = pub?.senior || pub?.catalog?.senior || {};
    for (const subj of Object.values(seniorCat)) {
      for (const ch of (subj.chapters || [])) {
        for (const it of (ch.items || [])) {
          rawTotal += 1;
          if (isNodeStrategicLockedGray(it, tier)) lockedCount += 1;
          else effectiveTotal += 1;
        }
      }
    }
  }

  return {
    ok: true,
    targetScoreTier: tier,
    targetScore: exactTarget,
    lockedCount,
    effectiveTotal,
    rawTotal,
    hint: `已为你屏蔽 ${lockedCount} 个超纲压轴考点，只需攻克核心抢分红灯即可达标`
  };
}

// ==================== 模块一：呼叫老师 & 红灯聚合派单 & 课后变灯验收 ====================

export async function submitTeacherHelpRequest(db, {
  studentId = 'stu_v2_local',
  profileId = '',
  studentName = '学员',
  studyMode = 'full_time',
  subjectKey = 'math',
  nodeId,
  nodeTitle = '',
  chapterTitle = '',
  wrongQIds = [],
  reasonTags = [],
  noteText = ''
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const nid = String(nodeId || '').trim();
  if (!nid) throw new Error('缺少考点 nodeId');

  const catNode = findManualNodeById(nid);
  const resolvedSubject = String(subjectKey || catNode?.subjectKey || 'math').trim();
  const resolvedTitle = String(nodeTitle || catNode?.title || nid).trim();
  const resolvedChapter = String(chapterTitle || catNode?.chapterTitle || '').trim();
  const sid = String(studentId || 'stu_v2_local').trim().slice(0, 64);
  const cleanName = String(studentName || '学员').trim().slice(0, 40) || '学员';
  const tags = normalizeReasonTags(reasonTags);
  const cleanWrongIds = [...new Set((Array.isArray(wrongQIds) ? wrongQIds : []).map(x => String(x || '').trim()).filter(Boolean))].slice(0, 20);
  const cleanNote = String(noteText || '').trim().slice(0, 300);
  const note = cleanNote || tags.join('、');

  const existing = await db.prepare(
    `SELECT * FROM teacher_help_requests WHERE student_id = ? AND node_id = ?`
  ).bind(sid, nid).first().catch(() => null);

  const reqId = existing?.request_id || newId('hlp');
  const mergedWrongIds = [...new Set([
    ...safeParseJsonArray(existing?.wrong_q_ids_json),
    ...cleanWrongIds
  ])].slice(0, 20);

  const saveRequest = db.prepare(
    `INSERT INTO teacher_help_requests (
      request_id, student_id, profile_id, student_name, study_mode,
      subject_key, node_id, node_title, chapter_title,
      wrong_q_ids_json, reason_tags_json, note_text, need_teacher, status, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 'pending', datetime('now'))
    ON CONFLICT(student_id, node_id) DO UPDATE SET
      profile_id = CASE WHEN excluded.profile_id != '' THEN excluded.profile_id ELSE teacher_help_requests.profile_id END,
      student_name = excluded.student_name,
      study_mode = excluded.study_mode,
      subject_key = excluded.subject_key,
      node_title = excluded.node_title,
      chapter_title = excluded.chapter_title,
      wrong_q_ids_json = excluded.wrong_q_ids_json,
      reason_tags_json = excluded.reason_tags_json,
      note_text = excluded.note_text,
      need_teacher = 1,
      status = CASE WHEN teacher_help_requests.status = 'second_review' THEN 'second_review' ELSE 'pending' END,
      updated_at = datetime('now')`
  ).bind(
    reqId,
    sid,
    String(profileId || ''),
    cleanName,
    studyMode === 'part_time' ? 'part_time' : 'full_time',
    resolvedSubject,
    nid,
    resolvedTitle,
    resolvedChapter,
    JSON.stringify(mergedWrongIds),
    JSON.stringify(tags),
    cleanNote
  );

  const markManualProgress = db.prepare(
    `INSERT INTO student_manual_progress (progress_id, student_id, node_id, light_status, need_teacher, teacher_note)
     SELECT ?, student_id, ?, 'red', 1, ? FROM student_profiles WHERE student_id = ?
     ON CONFLICT(student_id, node_id) DO UPDATE SET need_teacher = 1, teacher_note = excluded.teacher_note`
  ).bind(newId('prg'), nid, note, sid);
  const updates = [saveRequest, markManualProgress];

  if (profileId) {
    updates.push(db.prepare(
      `UPDATE art_node_light_table
       SET need_teacher = 1,
           teacher_note = ?,
           teacher_help_tags_json = ?,
           need_teacher_at = datetime('now'),
           updated_at = datetime('now')
       WHERE profile_id = ? AND node_id = ?`
    ).bind(note, JSON.stringify(tags), profileId, nid));
  }
  await db.batch(updates);

  return {
    ok: true,
    requestId: reqId,
    studentId: sid,
    studentName: cleanName,
    subjectKey: resolvedSubject,
    nodeId: nid,
    nodeTitle: resolvedTitle,
    needTeacher: 1,
    reasonTags: tags,
    wrongQIds: mergedWrongIds,
    status: existing?.status === 'second_review' ? 'second_review' : 'pending'
  };
}

export async function getStudentHelpAndDispatches(db, { studentId = '', onlyMine = false } = {}) {
  if (!db) return { requests: [], dispatches: [], secondReviewItems: [] };
  const sid = String(studentId || '').trim();

  const reqRows = sid
    ? (await db.prepare(
      `SELECT * FROM teacher_help_requests WHERE student_id = ? ORDER BY updated_at DESC LIMIT 80`
    ).bind(sid).all().catch(() => ({ results: [] })))?.results || []
    : [];

  const assignedFilter = onlyMine ? `WHERE EXISTS (
    SELECT 1 FROM json_each(teacher_dispatch_handouts.student_ids_json) WHERE value = ?
  )` : '';
  const dispRows = (await db.prepare(
    `SELECT dispatch_id, subject_key, subject_label, title, teacher_name, node_ids_json, student_ids_json,
            docx_file_id, status, effective_delivery_count, second_review_count, created_at
     FROM teacher_dispatch_handouts ${assignedFilter} ORDER BY created_at DESC LIMIT 30`
  ).bind(...(onlyMine ? [sid] : [])).all().catch(() => ({ results: [] })))?.results || [];

  const accRows = sid
    ? (await db.prepare(
      `SELECT dispatch_id, overall_accuracy, delivery_status, submitted_at
       FROM teacher_dispatch_acceptances WHERE student_id = ? ORDER BY submitted_at DESC`
    ).bind(sid).all().catch(() => ({ results: [] })))?.results || []
    : [];

  const accByDisp = new Map();
  for (const a of accRows) {
    if (!accByDisp.has(a.dispatch_id)) accByDisp.set(a.dispatch_id, a);
  }

  const requests = reqRows.map(r => ({
    requestId: r.request_id,
    studentId: r.student_id,
    studentName: r.student_name,
    subjectKey: r.subject_key,
    subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
    nodeId: r.node_id,
    nodeTitle: r.node_title,
    chapterTitle: r.chapter_title,
    wrongQIds: safeParseJsonArray(r.wrong_q_ids_json),
    reasonTags: safeParseJsonArray(r.reason_tags_json),
    noteText: r.note_text || '',
    needTeacher: Number(r.need_teacher) === 1,
    status: r.status || 'pending',
    dispatchId: r.dispatch_id || '',
    lastAccuracy: r.last_accuracy,
    updatedAt: r.updated_at
  }));

  const dispatches = dispRows.map(d => {
    const stuIds = safeParseJsonArray(d.student_ids_json);
    const acc = accByDisp.get(d.dispatch_id);
    return {
      dispatchId: d.dispatch_id,
      subjectKey: d.subject_key,
      subjectLabel: d.subject_label || SUBJECT_LABELS[d.subject_key] || d.subject_key,
      title: d.title,
      teacherName: d.teacher_name || '授课老师',
      nodeIds: safeParseJsonArray(d.node_ids_json),
      studentIds: onlyMine ? [sid] : stuIds,
      isMine: !sid || !stuIds.length || stuIds.includes(sid),
      docxFileId: d.docx_file_id || '',
      status: d.status || 'dispatched',
      effectiveDeliveryCount: Number(d.effective_delivery_count || 0),
      secondReviewCount: Number(d.second_review_count || 0),
      myAcceptance: acc ? {
        overallAccuracy: Number(acc.overall_accuracy || 0),
        deliveryStatus: acc.delivery_status,
        submittedAt: acc.submitted_at
      } : null,
      createdAt: d.created_at
    };
  });

  return {
    ok: true,
    requests,
    secondReviewItems: requests.filter(r => r.status === 'second_review' && r.needTeacher),
    dispatches
  };
}

const IN_PERSON_DISPATCH_FILTER = `(
  ((${NORMALIZED_SCENE_SQL}) = 'zhongkao_full' AND teacher_help_requests.node_id LIKE 'junior_%') OR
  ((${NORMALIZED_SCENE_SQL}) IN ('senior_full','art_full','senior_burst') AND teacher_help_requests.node_id NOT LIKE 'junior_%') OR
  ((${NORMALIZED_SCENE_SQL}) = 'junior_burst' AND teacher_help_requests.node_id LIKE 'junior_%'
    AND teacher_help_requests.subject_key = 'math')
)`;

export async function loadPendingDispatchStudents(db) {
  const { results = [] } = await db.prepare(`
    SELECT teacher_help_requests.student_id AS studentId,MAX(teacher_help_requests.updated_at) AS latest
    FROM teacher_help_requests LEFT JOIN users u ON u.student_id=teacher_help_requests.student_id
    WHERE teacher_help_requests.need_teacher=1 AND teacher_help_requests.status='pending'
      AND ${IN_PERSON_DISPATCH_FILTER}
      AND (u.id IS NULL OR u.status='active')
    GROUP BY teacher_help_requests.student_id
  `).all();
  return results;
}

function dispatchCategoryFilter(raw) {
  const category = raw && raw !== 'all' ? normalizeUserScene(raw) : '';
  if (raw && raw !== 'all' && !category) throw Object.assign(new Error('请选择有效的学员类别。'), { status:400 });
  return category;
}

export async function getAdminRedDispatchBoard(db, { subjectKey = 'all', status = 'all', category = 'all', requireScene = false } = {}) {
  if (!db) return { ok: true, aggregatedNodes: [], dispatches: [], secondReviewQueue: [], summary: {} };

  const subj = String(subjectKey || 'all').trim();
  const selectedCategory = dispatchCategoryFilter(category);
  const whereParts = ['(need_teacher = 1 OR status = \'second_review\')'];
  if (requireScene) whereParts.push(IN_PERSON_DISPATCH_FILTER);
  const binds = [];
  if (subj && subj !== 'all') {
    whereParts.push('subject_key = ?');
    binds.push(subj);
  }
  if (status && status !== 'all') {
    whereParts.push('status = ?');
    binds.push(status);
  }
  if (selectedCategory) {
    whereParts.push(`(${NORMALIZED_SCENE_SQL}) = ?`);
    binds.push(selectedCategory);
  }

  const reqRes = await db.prepare(
    `SELECT teacher_help_requests.*, (${NORMALIZED_SCENE_SQL}) AS learner_category FROM teacher_help_requests
      LEFT JOIN users u ON u.student_id=teacher_help_requests.student_id
      WHERE ${whereParts.join(' AND ')} ORDER BY teacher_help_requests.updated_at DESC`
  ).bind(...binds).all();
  const rows = reqRes?.results || [];

  const nodeMap = new Map();
  const secondReviewQueue = [];

  for (const r of rows) {
    const tags = safeParseJsonArray(r.reason_tags_json);
    const wrongQIds = safeParseJsonArray(r.wrong_q_ids_json);
    const stuEntry = {
      requestId: r.request_id,
      studentId: r.student_id,
      studentName: r.student_name || '学员',
      learnerCategory: r.learner_category, userScene:r.learner_category,
      categoryLabel: sceneCategory(r.learner_category).label,
      studyMode: r.study_mode || 'full_time',
      wrongQIds,
      reasonTags: tags,
      noteText: r.note_text || '',
      status: r.status || 'pending',
      dispatchId: r.dispatch_id || '',
      lastAccuracy: r.last_accuracy,
      updatedAt: r.updated_at
    };

    if (r.status === 'second_review') {
      secondReviewQueue.push({
        ...stuEntry,
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        nodeId: r.node_id,
        nodeTitle: r.node_title,
        chapterTitle: r.chapter_title
      });
    }

    if (!nodeMap.has(r.node_id)) {
      const catNode = findManualNodeById(r.node_id);
      nodeMap.set(r.node_id, {
        nodeId: r.node_id,
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        chapterTitle: r.chapter_title || catNode?.chapterTitle || '',
        nodeTitle: r.node_title || catNode?.title || r.node_id,
        students: [],
        tagCounts: {},
        latestUpdatedAt: r.updated_at || ''
      });
    }
    const bucket = nodeMap.get(r.node_id);
    bucket.students.push(stuEntry);
    for (const tg of tags) {
      bucket.tagCounts[tg] = (bucket.tagCounts[tg] || 0) + 1;
    }
    if (String(r.updated_at || '') > bucket.latestUpdatedAt) {
      bucket.latestUpdatedAt = r.updated_at;
    }
  }

  const aggregatedNodes = [...nodeMap.values()]
    .map(b => ({
      ...b,
      stuckCount: b.students.length,
      allWrongQIds: [...new Set(b.students.flatMap(s => s.wrongQIds))]
    }))
    .sort((a, b) => {
      if (b.stuckCount !== a.stuckCount) return b.stuckCount - a.stuckCount;
      return String(b.latestUpdatedAt).localeCompare(String(a.latestUpdatedAt));
    });

  const dispatchFilters = [];
  const dispatchArgs = [];
  if (subj && subj !== 'all') {
    dispatchFilters.push('subject_key = ?');
    dispatchArgs.push(subj);
  }
  if (selectedCategory) {
    dispatchFilters.push(`EXISTS (SELECT 1 FROM json_each(teacher_dispatch_handouts.student_ids_json) target
      JOIN users u ON u.student_id = target.value WHERE (${NORMALIZED_SCENE_SQL}) = ?)`);
    dispatchArgs.push(selectedCategory);
  }
  const dispRes = await db.prepare(
    `SELECT dispatch_id, subject_key, subject_label, title, teacher_name, node_ids_json, student_ids_json,
            docx_file_id, status, effective_delivery_count, second_review_count, created_at
     FROM teacher_dispatch_handouts
     ${dispatchFilters.length ? `WHERE ${dispatchFilters.join(' AND ')}` : ''}
     ORDER BY created_at DESC LIMIT 30`
  ).bind(...dispatchArgs).all().catch(() => ({ results: [] }));

  const dispatches = (dispRes?.results || []).map(d => ({
    dispatchId: d.dispatch_id,
    subjectKey: d.subject_key,
    subjectLabel: d.subject_label || SUBJECT_LABELS[d.subject_key] || d.subject_key,
    title: d.title,
    teacherName: d.teacher_name || '授课老师',
    nodeIds: safeParseJsonArray(d.node_ids_json),
    studentIds: safeParseJsonArray(d.student_ids_json),
    docxFileId: d.docx_file_id || '',
    status: d.status || 'dispatched',
    effectiveDeliveryCount: Number(d.effective_delivery_count || 0),
    secondReviewCount: Number(d.second_review_count || 0),
    createdAt: d.created_at
  }));

  const subjectBreakdown = {};
  for (const b of aggregatedNodes) {
    subjectBreakdown[b.subjectKey] = (subjectBreakdown[b.subjectKey] || 0) + 1;
  }

  return {
    ok: true,
    aggregatedNodes,
    dispatches,
    secondReviewQueue,
    summary: {
      totalRedNodes: aggregatedNodes.length,
      totalHelpRequests: rows.length,
      secondReviewCount: secondReviewQueue.length,
      dispatchCount: dispatches.length,
      subjectBreakdown
    }
  };
}

function buildFallbackAcceptanceQuestions({ nodeInfo, motherQuestions = [], existingVariants = [] }) {
  const out = [...existingVariants];
  const nodeTitle = nodeInfo.nodeTitle || '核心考点';
  const subjLabel = nodeInfo.subjectLabel || SUBJECT_LABELS[nodeInfo.subjectKey] || '学科';
  const baseQ = motherQuestions[0] || {};
  while (out.length < 2) {
    const idx = out.length + 1;
    out.push({
      qId: `acc_${nodeInfo.nodeId}_${idx}`,
      subjectKey: nodeInfo.subjectKey,
      subjectLabel: subjLabel,
      manualNodeId: nodeInfo.nodeId,
      manualNodeTitle: nodeTitle,
      difficulty: '基础',
      questionType: '同源变式验收题',
      stem: baseQ.stem
        ? `【课后同源变式验收 ${idx} · ${nodeTitle}】请结合母题核心方法完成同类条件迁移作答：针对「${nodeTitle}」，写出关键判定条件或分步求解结论（原母题参照：${String(baseQ.stem).slice(0, 68)}...）。`
        : `【课后同源变式验收 ${idx} · ${nodeTitle}】请独立默写并应用「${nodeTitle}」的核心公式/判定规则完成本道变式核验。`,
      options: [],
      answer: baseQ.answer || `围绕「${nodeTitle}」核心公式与易错限制条件规范作答即可过关`,
      analysis: baseQ.analysis || `课后验收题 ${idx}：检验是否已真正理解老师讲解的破题条件与易错点。`,
      isVariant: true
    });
  }
  return out.slice(0, 2);
}

export async function generateTeacherDispatchHandout(db, {
  subjectKey = 'math',
  nodeIds = [],
  teacherName = '授课老师',
  title = '',
  requireScene = false,
  category = 'all'
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const cleanNodeIds = [...new Set((Array.isArray(nodeIds) ? nodeIds : []).map(x => String(x || '').trim()).filter(Boolean))].slice(0, 10);
  if (!cleanNodeIds.length) throw new Error('请至少勾选 1 个红灯考点后再生成《面授攻坚讲义》');

  const firstCat = findManualNodeById(cleanNodeIds[0]);
  const resolvedSubject = SUBJECT_LABELS[subjectKey] ? subjectKey : (firstCat?.subjectKey || 'math');
  const subjectLabel = SUBJECT_LABELS[resolvedSubject] || resolvedSubject;
  const cleanTeacher = String(teacherName || '授课老师').replace(/\u517c\u804c/g, '').trim() || '授课老师';

  const ph = cleanNodeIds.map(() => '?').join(',');
  const selectedCategory = dispatchCategoryFilter(category);
  const requestFilter = `node_id IN (${ph}) AND need_teacher = 1${requireScene ? ` AND subject_key = ? AND ${IN_PERSON_DISPATCH_FILTER}` : ''}
    ${selectedCategory ? ` AND (${NORMALIZED_SCENE_SQL}) = ?` : ''}`;
  const requestBindings = [...cleanNodeIds, ...(requireScene ? [resolvedSubject] : []), ...(selectedCategory ? [selectedCategory] : [])];
  const helpRes = await db.prepare(
    `SELECT teacher_help_requests.*, (${NORMALIZED_SCENE_SQL}) AS learner_category FROM teacher_help_requests
      LEFT JOIN users u ON u.student_id=teacher_help_requests.student_id WHERE ${requestFilter}`
  ).bind(...requestBindings).all();
  const helpRows = helpRes?.results || [];
  if (requireScene && cleanNodeIds.some(nodeId => !helpRows.some(row => row.node_id === nodeId))) {
    throw Object.assign(new Error('所选考点已有变化，请刷新同一科目的待派单红灯后重试。'), { status: 409 });
  }

  const helpByNode = new Map();
  const involvedStudentIds = new Set();
  for (const hr of helpRows) {
    if (!helpByNode.has(hr.node_id)) helpByNode.set(hr.node_id, []);
    helpByNode.get(hr.node_id).push({
      studentId: hr.student_id,
      studentName: hr.student_name || '学员',
      learnerCategory:hr.learner_category, categoryLabel:sceneCategory(hr.learner_category).label,
      nodeTitle: hr.node_title,
      wrongQIds: safeParseJsonArray(hr.wrong_q_ids_json),
      reasonTags: safeParseJsonArray(hr.reason_tags_json),
      noteText: hr.note_text || ''
    });
    involvedStudentIds.add(hr.student_id);
  }

  const units = [];
  for (const nid of cleanNodeIds) {
    const catNode = findManualNodeById(nid);
    const nodeInfo = {
      nodeId: nid,
      subjectKey: catNode?.subjectKey || resolvedSubject,
      subjectLabel: SUBJECT_LABELS[catNode?.subjectKey || resolvedSubject] || subjectLabel,
      chapterId: catNode?.chapterId || '',
      chapterTitle: catNode?.chapterTitle || '',
      nodeTitle: catNode?.title || helpByNode.get(nid)?.[0]?.nodeTitle || nid
    };

    const pool = await fetchValidQuestionsForNode(db, {
      nodeId: nodeInfo.nodeId,
      subjectKey: nodeInfo.subjectKey,
      chapterId: nodeInfo.chapterId
    });

    const motherQuestions = pool.slice(0, 2);
    const usedIds = new Set(motherQuestions.map(q => q.qId));
    const variantPool = [];

    for (const mq of motherQuestions) {
      const vq = mq?.mathStudy?.dim8_graphAndVariants?.variantQuestion || mq?.mathStudy?.dim7_graphAndVariants?.variantQuestion;
      if (vq && vq.stem && vq.answer && variantPool.length < 2) {
        const vqId = `var_${mq.qId}`;
        if (!usedIds.has(vqId)) {
          usedIds.add(vqId);
          variantPool.push({
            qId: vqId,
            subjectKey: mq.subjectKey,
            subjectLabel: mq.subjectLabel,
            manualNodeId: nodeInfo.nodeId,
            manualNodeTitle: nodeInfo.nodeTitle,
            difficulty: '基础',
            questionType: '同源变式验收题',
            stem: sanitizeBrokenLatexText(String(vq.stem).trim(), { mode: 'display' }),
            options: Array.isArray(vq.options) ? vq.options : [],
            answer: sanitizeBrokenLatexText(String(vq.answer).trim(), { mode: 'display' }),
            analysis: sanitizeBrokenLatexText(String(vq.hint || vq.analysis || '对照上方母题核心通法完成作答。').trim(), { mode: 'display' }),
            isVariant: true
          });
        }
      }
    }

    for (const q of pool) {
      if (variantPool.length >= 2) break;
      if (usedIds.has(q.qId)) continue;
      usedIds.add(q.qId);
      variantPool.push({
        ...q,
        manualNodeId: nodeInfo.nodeId,
        manualNodeTitle: nodeInfo.nodeTitle,
        questionType: '同源变式验收题',
        isVariant: true
      });
    }

    const acceptanceQuestions = buildFallbackAcceptanceQuestions({
      nodeInfo,
      motherQuestions,
      existingVariants: variantPool
    });

    const recitations = await fetchRecitationItemsForNode(db, {
      nodeId: nodeInfo.nodeId,
      subjectKey: nodeInfo.subjectKey,
      nodeTitle: nodeInfo.nodeTitle,
      desiredCount: 3
    });
    const conceptCard = buildConceptCardForNode(nodeInfo, motherQuestions, recitations);
    const stuckStudents = helpByNode.get(nid) || [];

    units.push({
      nodeId: nodeInfo.nodeId,
      subjectKey: nodeInfo.subjectKey,
      subjectLabel: nodeInfo.subjectLabel,
      chapterTitle: nodeInfo.chapterTitle,
      nodeTitle: nodeInfo.nodeTitle,
      stuckStudents,
      stuckCount: stuckStudents.length,
      conceptCard,
      motherQuestions,
      acceptanceQuestions,
      recitations
    });
  }

  const dispatchId = newId('disp');
  const today = defaultTodayShanghaiIso();
  const resolvedTitle = String(title || '').trim() || `《${subjectLabel}面授攻坚讲义 · ${units.length}个核心红灯考点》（${today}）`;
  const studentIdsArr = [...involvedStudentIds];
  const payload = {
    dispatchId,
    subjectKey: resolvedSubject,
    subjectLabel,
    title: resolvedTitle,
    teacherName: cleanTeacher,
    generatedAt: today,
    status: requireScene ? 'awaiting_lecture' : 'dispatched',
    nodeIds: units.map(u => u.nodeId),
    studentIds: studentIdsArr,
    units
  };

  const createHandout = db.prepare(
    `INSERT INTO teacher_dispatch_handouts (
      dispatch_id, subject_key, subject_label, title, teacher_name,
      node_ids_json, student_ids_json, handout_payload_json, status, created_at, updated_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'), datetime('now'))`
  ).bind(
    dispatchId,
    resolvedSubject,
    subjectLabel,
    resolvedTitle,
    cleanTeacher,
    JSON.stringify(payload.nodeIds),
    JSON.stringify(studentIdsArr),
    JSON.stringify(payload),
    payload.status
  );

  const selectedRequests = JSON.stringify(helpRows.map(row => row.request_id));
  const markDispatched = db.prepare(
    `UPDATE teacher_help_requests
     SET status = 'dispatched', dispatch_id = ?, updated_at = datetime('now')
     WHERE request_id IN (SELECT teacher_help_requests.request_id FROM teacher_help_requests
       LEFT JOIN users u ON u.student_id=teacher_help_requests.student_id
       WHERE request_id IN (SELECT value FROM json_each(?)) AND ${requestFilter})`
  ).bind(dispatchId, selectedRequests, ...requestBindings);
  await db.batch([createHandout, markDispatched]);

  return { ok: true, dispatch: payload };
}

export async function getDispatchHandoutById(db, dispatchId) {
  if (!db) return null;
  const row = await db.prepare(
    `SELECT * FROM teacher_dispatch_handouts WHERE dispatch_id = ?`
  ).bind(String(dispatchId || '').trim()).first().catch(() => null);
  if (!row) return null;
  const payload = safeParseJsonObj(row.handout_payload_json);
  return {
    ...payload,
    dispatchId: row.dispatch_id,
    subjectKey: row.subject_key,
    subjectLabel: row.subject_label || SUBJECT_LABELS[row.subject_key] || row.subject_key,
    title: row.title,
    teacherName: row.teacher_name || '授课老师',
    docxFileId: row.docx_file_id || '',
    status: row.status || 'dispatched',
    effectiveDeliveryCount: Number(row.effective_delivery_count || 0),
    secondReviewCount: Number(row.second_review_count || 0),
    createdAt: row.created_at
  };
}

export function scopeDispatchHandoutToStudent(dispatch, studentId) {
  if (!dispatch) return null;
  const units = (dispatch.units || []).flatMap(unit => {
    const stuckStudents = (unit.stuckStudents || []).filter(student => student.studentId === studentId);
    return stuckStudents.length ? [{ ...unit, stuckStudents, stuckCount: stuckStudents.length }] : [];
  });
  if (!units.length) return null;
  return { ...dispatch, studentIds: [studentId], nodeIds: units.map(unit => unit.nodeId), units };
}

export async function submitDispatchAcceptance(db, {
  dispatchId,
  studentId = 'stu_v2_local',
  studentName = '学员',
  mode = 'handwriting',
  answers = [],
  onlyMine = false,
  allowedNodeIds
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const dispatch = await getDispatchHandoutById(db, dispatchId);
  if (!dispatch) throw new Error('未找到对应的《面授攻坚讲义》');

  const sid = String(studentId || 'stu_v2_local').trim().slice(0, 64);
  const units = (dispatch.units || []).filter(unit => (!onlyMine || unit.stuckStudents?.some(student => student.studentId === sid))
    && (!allowedNodeIds || allowedNodeIds.includes(unit.nodeId)));
  if (onlyMine && !units.length) throw Object.assign(new Error('这份讲义没有分配给当前学员。'), { status: 403 });
  const sName = String(studentName || '学员').trim().slice(0, 40) || '学员';
  const ansMap = new Map();
  for (const a of (Array.isArray(answers) ? answers : [])) {
    if (a?.qId) ansMap.set(String(a.qId), Boolean(a.isCorrect));
  }

  const nodeOutcomes = [];
  let totalQ = 0;
  let totalRight = 0;
  let passedNodeCount = 0;
  let secondReviewNodeCount = 0;

  // 查找该学员的 art_student_profiles 以便同步 art_node_light_table
  const profRows = (await db.prepare(
    `SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0`
  ).bind(sid).all().catch(() => ({ results: [] })))?.results || [];
  const profileIds = profRows.map(r => r.profile_id).filter(Boolean);

  for (const unit of units) {
    const qs = Array.isArray(unit.acceptanceQuestions) ? unit.acceptanceQuestions : [];
    const nTotal = qs.length || 2;
    let nRight = 0;
    const itemResults = qs.map(q => {
      const ok = ansMap.has(q.qId) ? ansMap.get(q.qId) : false;
      if (ok) nRight += 1;
      return { qId: q.qId, isCorrect: ok };
    });
    totalQ += nTotal;
    totalRight += nRight;
    const accPct = Math.round((nRight / Math.max(1, nTotal)) * 100);
    const passed = accPct >= 80;
    const nextLight = accPct >= 100 ? 'green' : (passed ? 'yellow' : 'red');

    if (passed) {
      passedNodeCount += 1;
      await db.prepare(
        `UPDATE teacher_help_requests
         SET need_teacher = 0, status = 'passed', last_accuracy = ?, updated_at = datetime('now')
         WHERE student_id = ? AND node_id = ?`
      ).bind(accPct, sid, unit.nodeId).run().catch(() => {});

      await db.prepare(
        `UPDATE student_manual_progress
         SET need_teacher = 0, teacher_note = NULL, light_status = ?, is_passed = ?,
             last_diagnosed_at = datetime('now'), updated_at = datetime('now')
         WHERE student_id = ? AND node_id = ?`
      ).bind(nextLight, Number(nextLight === 'green'), sid, unit.nodeId).run();

      for (const pid of profileIds) {
        await db.prepare(
          `UPDATE art_node_light_table
           SET need_teacher = 0,
               teacher_note = NULL,
               current_light = ?,
               review_queue_status = 'cleared',
               variant_passed = 1,
               cleared_at = CASE WHEN ? = 'green' THEN date('now') ELSE cleared_at END,
               updated_at = datetime('now')
           WHERE profile_id = ? AND node_id = ?`
        ).bind(nextLight, nextLight, pid, unit.nodeId).run().catch(() => {});
      }
    } else {
      secondReviewNodeCount += 1;
      await db.prepare(
        `INSERT INTO teacher_help_requests (
          request_id, student_id, student_name, subject_key, node_id, node_title, chapter_title,
          need_teacher, status, dispatch_id, last_accuracy, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, 'second_review', ?, ?, datetime('now'))
        ON CONFLICT(student_id, node_id) DO UPDATE SET
          need_teacher = 1,
          status = 'second_review',
          dispatch_id = excluded.dispatch_id,
          last_accuracy = excluded.last_accuracy,
          updated_at = datetime('now')`
      ).bind(
        newId('hlp'), sid, sName, unit.subjectKey || dispatch.subjectKey,
        unit.nodeId, unit.nodeTitle, unit.chapterTitle || '', dispatch.dispatchId, accPct
      ).run().catch(() => {});

      for (const pid of profileIds) {
        await db.prepare(
          `UPDATE art_node_light_table
           SET need_teacher = 1,
               current_light = 'red',
               review_queue_status = 'second_review',
               updated_at = datetime('now')
           WHERE profile_id = ? AND node_id = ?`
        ).bind(pid, unit.nodeId).run().catch(() => {});
      }
    }

    nodeOutcomes.push({
      nodeId: unit.nodeId,
      nodeTitle: unit.nodeTitle,
      total: nTotal,
      correct: nRight,
      accuracy: accPct,
      passed,
      nextLight,
      deliveryStatus: passed ? 'effective_delivery' : 'second_review',
      deliveryLabel: passed ? '本节面授有效交付（已变灯）' : '未达80% · 保留红灯并归入待二次复盘',
      items: itemResults
    });
  }

  const overallAccuracy = totalQ > 0 ? Math.round((totalRight / totalQ) * 100) : 0;
  const deliveryStatus = overallAccuracy >= 80 && secondReviewNodeCount === 0 ? 'effective_delivery' : (passedNodeCount > 0 ? 'partial_delivery' : 'second_review');
  const acceptanceId = newId('acc');

  await db.prepare(
    `INSERT INTO teacher_dispatch_acceptances (
      acceptance_id, dispatch_id, student_id, student_name, subject_key,
      results_json, overall_accuracy, delivery_status, mode, submitted_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))`
  ).bind(
    acceptanceId,
    dispatch.dispatchId,
    sid,
    sName,
    dispatch.subjectKey,
    JSON.stringify(nodeOutcomes),
    overallAccuracy,
    deliveryStatus,
    mode === 'print' ? 'print' : 'handwriting'
  ).run();

  await db.prepare(
    `UPDATE teacher_dispatch_handouts
     SET effective_delivery_count = effective_delivery_count + ?,
         second_review_count = second_review_count + ?,
         status = CASE WHEN ? = 0 THEN 'completed' ELSE 'partial_accepted' END,
         updated_at = datetime('now')
     WHERE dispatch_id = ?`
  ).bind(
    passedNodeCount > 0 ? 1 : 0,
    secondReviewNodeCount > 0 ? 1 : 0,
    secondReviewNodeCount,
    dispatch.dispatchId
  ).run().catch(() => {});

  return {
    ok: true,
    acceptanceId,
    dispatchId: dispatch.dispatchId,
    overallAccuracy,
    deliveryStatus,
    deliveryLabel: overallAccuracy >= 80
      ? '本节面授有效交付（已清除呼叫老师标记并完成变灯）'
      : '部分考点正确率低于 80%，已保留红灯并自动归入【待二次复盘】列表',
    passedNodeCount,
    secondReviewNodeCount,
    nodeOutcomes
  };
}

// ==================== 模块二：次日早读 15 分钟强制反刍锁死 ====================

export async function getDailyRuminationStatus(db, {
  studentId = 'stu_v2_local',
  studyMode = 'full_time', stage
} = {}) {
  const today = defaultTodayShanghaiIso();
  const isFullTime = studyMode === 'full_time';
  const bankStage = resolveBankStage(stage);
  if (!db || !isFullTime) {
    return {
      ok: true,
      required: isFullTime,
      unlocked: !isFullTime,
      ruminationDate: today,
      estimatedMinutes: 15,
      wrongQuestions: [],
      recitationClozeItems: []
    };
  }

  const sid = String(studentId || 'stu_v2_local').trim().slice(0, 64);
  const existingLog = await db.prepare(
    `SELECT * FROM rumination_daily_logs WHERE student_id = ? AND rumination_date = ?`
  ).bind(sid, today).first().catch(() => null);

  const loggedStage = resolveBankStage(safeParseJsonObj(existingLog?.payload_json)?.stage);
  if (existingLog && Number(existingLog.unlocked) === 1 && loggedStage === bankStage) {
    return {
      ok: true,
      required: isFullTime,
      unlocked: true,
      ruminationDate: today,
      unlockedAt: existingLog.unlocked_at || existingLog.created_at,
      estimatedMinutes: 15,
      wrongQuestions: [],
      recitationClozeItems: []
    };
  }

  // 1. 抽取昨日错题（优先 art_wrong_book -> student_profiles.workspace_state_json -> D1 基础题兜底）
  const wrongQuestions = [];
  const seenQ = new Set();

  const stuRow = await db.prepare(
    `SELECT workspace_state_json, study_rhythm, last_rumination_date FROM student_profiles WHERE student_id = ?`
  ).bind(sid).first().catch(() => null);

  if (!existingLog && bankStage === 'senior' && stuRow?.last_rumination_date === today) {
    return {
      ok: true,
      required: isFullTime,
      unlocked: true,
      ruminationDate: today,
      estimatedMinutes: 15,
      wrongQuestions: [],
      recitationClozeItems: []
    };
  }

  const yesterday = addDaysIso(today, -1);
  const [wrongRows, assignedRecitations] = await Promise.all([
    db.prepare(
      `SELECT wb.q_id, wb.subject_key, wb.manual_node_id, wb.node_title, wb.last_wrong_date,
              bank.stem_text, bank.options_json, bank.answer_text, bank.analysis_text, bank.question_type
       FROM art_wrong_book AS wb
       JOIN art_student_profiles AS profile ON profile.profile_id = wb.profile_id
       JOIN question_bank AS bank ON bank.q_id = wb.q_id
       WHERE profile.student_id = ? AND profile.is_demo = 0 AND bank.stage = ?
         AND (wb.last_wrong_date = ? OR wb.status = 'stubborn')
       ORDER BY (wb.last_wrong_date = ?) DESC, wb.last_wrong_date DESC, wb.wrong_count DESC, wb.q_id
       LIMIT 12`
    ).bind(sid, bankStage, yesterday, yesterday).all(),
    db.prepare(
      `SELECT logs.log_id AS item_id, logs.subject_key, COALESCE(bank.category, '昨日背诵') AS category,
              logs.title, COALESCE(bank.prompt_text, '') AS prompt_text, logs.content_text,
              COALESCE(bank.memory_tip, '') AS memory_tip, COALESCE(bank.manual_node_id, '') AS manual_node_id
       FROM art_recitation_logs AS logs
       JOIN art_student_profiles AS profile ON profile.profile_id = logs.profile_id
       LEFT JOIN art_recitation_bank AS bank ON bank.item_id = logs.item_id
       WHERE profile.student_id = ? AND profile.is_demo = 0 AND logs.assigned_date = ?
         AND length(trim(logs.content_text)) > 0
         AND (CASE WHEN COALESCE(bank.manual_node_id,'') LIKE 'junior_%' THEN 'junior' ELSE 'senior' END) = ?
       ORDER BY logs.is_red_light DESC, logs.verify_due_date, logs.log_id LIMIT 3`
    ).bind(sid, yesterday, bankStage).all()
  ]);

  const addWrong = ({ qId, subjectKey = 'math', nodeId = '', nodeTitle = '', stem, options = [], answer, analysis, questionType = '' }) => {
    if (!qId || !stem || seenQ.has(qId) || wrongQuestions.length >= 3) return;
    seenQ.add(qId);
    wrongQuestions.push({
      qId, subjectKey,
      stage:bankStage,
      subjectLabel: SUBJECT_LABELS[subjectKey] || subjectKey,
      nodeId,
      nodeTitle: nodeTitle || findManualNodeById(nodeId)?.title || '错题重做',
      stem: sanitizeBrokenLatexText(stem, { mode: 'display' }),
      options: Array.isArray(options) ? options : [],
      answer: sanitizeBrokenLatexText(answer || '', { mode: 'display' }),
      analysis: sanitizeBrokenLatexText(analysis || '', { mode: 'display' }),
      questionType
    });
  };
  const addBankWrong = row => addWrong({
    qId: row.q_id,
    subjectKey: row.subject_key,
    nodeId: row.manual_node_id,
    nodeTitle: row.node_title,
    stem: row.stem_text,
    options: safeParseJsonArray(row.options_json),
    answer: row.answer_text,
    analysis: row.analysis_text,
    questionType: row.question_type
  });
  const actualRows = wrongRows.results || [];
  actualRows.filter(row => row.last_wrong_date === yesterday).forEach(addBankWrong);
  const workspaceWrong = safeParseJsonObj(stuRow?.workspace_state_json)?.v2State?.wrongBank || [];
  const unresolved = Array.isArray(workspaceWrong) ? workspaceWrong.filter(row => {
    const sourceStage = row?.stage || findManualNodeById(row?.nodeId || row?.manualNodeId)?.stage;
    return row && !row.resolved && (sourceStage ? resolveBankStage(sourceStage) === bankStage : bankStage === 'senior');
  }) : [];
  const addWorkspaceWrong = row => addWrong({ ...row, qId: row.qId || row.id });
  unresolved.filter(row => shanghaiDay(row.updatedAt || row.addedAt) === yesterday).forEach(addWorkspaceWrong);
  if (!wrongQuestions.length) {
    actualRows.forEach(addBankWrong);
    unresolved.forEach(addWorkspaceWrong);
  }

  if (wrongQuestions.length < 2) {
    const fallback = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, stem_text, options_json, answer_text, analysis_text, question_type
       FROM question_bank
       WHERE stage = ? AND subject_key IN ('math','en','hist','geo','politics')
         AND difficulty IN ('基础','中等')
         AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
         AND (? <> 'junior' OR review_status = 'approved')
         AND length(trim(COALESCE(stem_text, ''))) >= 12
         AND length(trim(COALESCE(answer_text, ''))) >= 1
       ORDER BY q_id LIMIT 3`
    ).bind(bankStage,bankStage).all();
    (fallback.results || []).slice(0, 3).some(row => {
      addBankWrong(row);
      return wrongQuestions.length >= 2;
    });
  }

  const recRows = assignedRecitations.results || [];
  if (recRows.length < 3) {
    const fallback = await db.prepare(
      `SELECT item_id, subject_key, category, title, prompt_text, content_text, memory_tip, manual_node_id
       FROM art_recitation_bank
       WHERE subject_key IN ('en','cn','hist','politics','geo','phys','chem')
         AND (CASE WHEN COALESCE(manual_node_id,'') LIKE 'junior_%' THEN 'junior' ELSE 'senior' END) = ?
       ORDER BY priority_weight DESC, item_id LIMIT 12`
    ).bind(bankStage).all();
    const seenRecitations = new Set(recRows.map(row => row.content_text));
    for (const row of fallback.results || []) {
      if (recRows.length >= 3) break;
      if (seenRecitations.has(row.content_text)) continue;
      seenRecitations.add(row.content_text);
      recRows.push(row);
    }
  }
  const pickedRec = [];
  const seenSubj = new Set();
  for (const r of await withExplicitRecitationFields(db,recRows.slice(0,3))) {
    if (!seenSubj.has(r.subject_key) || pickedRec.length < 3) {
      seenSubj.add(r.subject_key);
      const enriched = enrichAndOrderRecitationEntry({
        itemId: r.item_id,
        subjectKey: r.subject_key,
        category: r.category,
        title: r.title,
        promptText: r.prompt_text,
        contentText: r.content_text,
        memoryTip: r.memory_tip,
        manualNodeId: r.manual_node_id
      }, pickedRec.length);
      const cloze = getPresetRecitation(r) || buildClozeForRecitationItem(enriched);
      pickedRec.push({
        itemId: r.item_id,
        subjectKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        category: r.category,
        title: r.title,
        contentText: sanitizeBrokenLatexText(r.content_text, { mode: 'display' }),
        clozeText: sanitizeBrokenLatexText(cloze.clozeText || r.content_text, { mode: 'cloze' }),
        clozeAnswers: cloze.answers || []
      });
    }
    if (pickedRec.length >= 3) break;
  }
  if (bankStage === 'junior' && pickedRec.length < 3) {
    const formulas = await db.prepare(`SELECT q_id,manual_node_id,math_study_json FROM question_bank
      WHERE stage='junior' AND subject_key='math' AND review_status='approved' AND is_variant=0
        AND manual_node_id LIKE 'junior_math_pep_%' AND json_valid(math_study_json)
      ORDER BY q_id LIMIT 12`).all();
    const seenFormulas = new Set();
    for (const row of formulas.results || []) {
      const study = safeParseJsonObj(row.math_study_json);
      const formula = study?.dim1_prerequisites?.formulas?.find(item => item.name && item.formula && !seenFormulas.has(item.name));
      if (!formula) continue;
      seenFormulas.add(formula.name);
      pickedRec.push({
        itemId:`junior_formula_${row.q_id}`, subjectKey:'math', subjectLabel:'初中数学', stage:'junior',
        nodeId:row.manual_node_id, category:'前置公式回顾', title:study?.primaryNode?.nodeTitle || '前置公式回顾',
        contentText:`${formula.name} · ${formula.formula}\n${formula.meaning || ''}`,
        clozeText:`${formula.formula}\n写出这条公式或性质的名称：________`,
        clozeAnswers:[{no:1,label:'公式名称',answer:formula.name}]
      });
      if (pickedRec.length >= 3) break;
    }
  }

  return {
    ok: true,
    required: isFullTime,
    unlocked: !isFullTime,
    ruminationDate: today,
    estimatedMinutes: 15,
    wrongQuestions,
    recitationClozeItems: pickedRec
  };
}

export async function completeDailyRumination(db, {
  studentId = 'stu_v2_local',
  wrongQTotal = 0,
  wrongQPassed = 0,
  recitTotal = 0,
  recitPassed = 0,
  payload = {}, stage
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const today = defaultTodayShanghaiIso();
  const sid = String(studentId || 'stu_v2_local').trim().slice(0, 64);
  const ruminationId = newId('rum');

  await db.prepare(
    `INSERT INTO rumination_daily_logs (
      rumination_id, student_id, rumination_date, wrong_q_total, wrong_q_passed,
      recit_total, recit_passed, unlocked, payload_json, unlocked_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, datetime('now'))
    ON CONFLICT(student_id, rumination_date) DO UPDATE SET
      wrong_q_total = excluded.wrong_q_total,
      wrong_q_passed = excluded.wrong_q_passed,
      recit_total = excluded.recit_total,
      recit_passed = excluded.recit_passed,
      unlocked = 1,
      payload_json = excluded.payload_json,
      unlocked_at = datetime('now')`
  ).bind(
    ruminationId,
    sid,
    today,
    Number(wrongQTotal || 0),
    Number(wrongQPassed || 0),
    Number(recitTotal || 0),
    Number(recitPassed || 0),
    JSON.stringify({...(payload || {}),stage:resolveBankStage(stage)})
  ).run();

  await db.prepare(
    `UPDATE student_profiles SET last_rumination_date = ?, updated_at = datetime('now') WHERE student_id = ?`
  ).bind(today, sid).run().catch(() => {});

  return {
    ok: true,
    unlocked: true,
    ruminationDate: today,
    unlockedAt: nowIso()
  };
}

// ==================== 模块三：单次学习 / 消灯效果战报 ====================

function reportPoints(value) {
  const points = Number(value);
  return Number.isFinite(points) ? Math.round(points) : 0;
}

function roundedForecast(rows) {
  return Array.isArray(rows) ? rows.map(row => ({ ...row, estimated: reportPoints(row.estimated),
    maxScore: reportPoints(row.maxScore), targetScore: reportPoints(row.targetScore) })) : [];
}

export async function saveBattleReport(db, {
  studentId = 'stu_v2_local',
  studentAlias = '冲刺学员',
  subjectKey = 'all',
  subjectLabel = '全科',
  beforeCounts = {},
  afterCounts = {},
  masteredNodes = [],
  estimatedGainMin = 0,
  estimatedGainMax = 0,
  remainingFocusTips = [],
  summaryText = '',
  title = '',
  period = '',
  turnedGreenCount = 0,
  offlineContactAlerts = [],
  studyPlanForecast = [],
  learnerCategory = '',
  strict = false
} = {}) {
  const reportId = newId('br');
  const payload = {
    reportId,
    studentId: String(studentId || 'stu_v2_local'),
    studentAlias: String(studentAlias || '冲刺学员').trim() || '冲刺学员',
    subjectKey: String(subjectKey || 'all'),
    subjectLabel: String(subjectLabel || SUBJECT_LABELS[subjectKey] || '全科'),
    beforeCounts: {
      red: Number(beforeCounts.red || 0),
      yellow: Number(beforeCounts.yellow || 0),
      green: Number(beforeCounts.green || 0),
      gray: Number(beforeCounts.gray || 0)
    },
    afterCounts: {
      red: Number(afterCounts.red || 0),
      yellow: Number(afterCounts.yellow || 0),
      green: Number(afterCounts.green || 0),
      gray: Number(afterCounts.gray || 0)
    },
    masteredNodes: Array.isArray(masteredNodes) ? masteredNodes.slice(0, 30) : [],
    estimatedGainMin: reportPoints(estimatedGainMin),
    estimatedGainMax: reportPoints(estimatedGainMax || estimatedGainMin),
    remainingFocusTips: Array.isArray(remainingFocusTips) ? remainingFocusTips.slice(0, 8) : [],
    summaryText: String(summaryText || '').trim(),
    title: String(title || ''),
    period,
    turnedGreenCount,
    offlineContactAlerts,
    ...(learnerCategory ? { learnerCategory, categoryLabel:sceneCategory(learnerCategory).label } : {}),
    ...(studyPlanForecast.length ? { studyPlanForecast: roundedForecast(studyPlanForecast) } : {}),
    brandFooter: BATTLE_REPORT_FOOTER,
    createdAt: nowIso()
  };

  if (db) {
    const persist = db.prepare(
      `INSERT INTO battle_reports (
        report_id, student_id, student_alias, subject_key, subject_label, report_payload_json, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, datetime('now'))`
    ).bind(
      reportId,
      payload.studentId,
      payload.studentAlias,
      payload.subjectKey,
      payload.subjectLabel,
      JSON.stringify(payload)
    ).run();
    if (strict) await persist;
    else await persist.catch(() => {});
  }

  return { ok: true, report: payload };
}

function workspaceNodeLight(record, thresholds) {
  const greenMin = Number(thresholds.greenMin || 90);
  const yellowMin = Number(thresholds.yellowMin || 80);
  if (record.examOverride === 'red') {
    return record.lastDailyAt > record.lastExamAt && Number(record.lastDailyAccuracy) >= greenMin ? 'yellow' : 'red';
  }
  if (record.examOverride === 'green' && (!record.lastDailyAt || record.lastExamAt >= record.lastDailyAt)) return 'green';
  if (Number(record.attempts) > 0) {
    const accuracy = Math.round(100 * Number(record.correct || 0) / Number(record.attempts));
    return accuracy >= greenMin ? 'green' : accuracy >= yellowMin ? 'yellow' : 'red';
  }
  return record.baselineLight || 'gray';
}

export async function loadReportProgress(db, studentId, stage, userScene, storedProfile = null, plannedSubjects = []) {
  const [profile, artRows, passedManualRows, qbankRows, classroomLights, blindLights] = await Promise.all([
    storedProfile || db.prepare(
      'SELECT display_alias, stage, workspace_state_json FROM student_profiles WHERE student_id = ?'
    ).bind(studentId).first(),
    db.prepare(
      `SELECT light.* FROM art_node_light_table AS light WHERE light.profile_id = (
        SELECT profile_id FROM art_student_profiles WHERE student_id = ? AND is_demo = 0 ORDER BY updated_at DESC LIMIT 1)`
    ).bind(studentId).all(),
    (userScene === 'full_time' || userScene === 'weekend_burst') ? db.prepare(
      `SELECT progress.node_id, progress.light_status, progress.last_diagnosed_at, help.updated_at AS accepted_at
       FROM student_manual_progress AS progress
       JOIN teacher_help_requests AS help ON help.student_id = progress.student_id AND help.node_id = progress.node_id
       WHERE progress.student_id = ? AND help.status = 'passed' AND progress.light_status IN ('yellow', 'green')`
    ).bind(studentId).all() : null,
    db.prepare(`SELECT node_id,subject,light,last_attempt_at,last_green_at FROM user_qbank_node_progress
      WHERE user_id = ?`).bind(studentId).all().catch(() => ({ results: [] })),
    getTeacherClassroomLights(db, studentId),
    db.prepare(`SELECT b.node_id,b.subject_key,b.state,b.reviewed_at,b.passed_at,b.updated_at FROM student_blind_mastery b
      LEFT JOIN student_manual_progress m ON m.student_id=b.student_id AND m.node_id=b.node_id
      WHERE b.student_id=? AND b.state IN ('yellow','green')
        AND COALESCE(m.updated_at,'')=b.authority_updated_at
        AND COALESCE(m.light_status,'')=b.authority_light`).bind(studentId).all().catch(error => {
      if (String(error.message).includes('no such table: student_blind_mastery')) return { results: [] };
      throw error;
    })
  ]);
  const workspace = safeParseJsonObj(profile?.workspace_state_json)?.v2State || {};
  const bankStage = resolveBankStage(stage || workspace.stage || profile?.stage);
  const usesLegacyTier = node => !plannedSubjects.includes(node.subjectKey);
  const progress = new Map();
  const events = Array.isArray(workspace.examReports) ? [...workspace.examReports].reverse() : [];
  const changesByNode = new Map();
  for (const exam of events) {
    for (const change of (exam.nodeChanges || [])) {
      if (!changesByNode.has(change.nodeId)) changesByNode.set(change.nodeId, []);
      changesByNode.get(change.nodeId).push({ ...change, date: exam.createdAt, type: exam.type });
    }
  }
  for (const row of artRows.results || []) {
    if (findManualNodeById(row.node_id)?.stage !== bankStage) continue;
    progress.set(row.node_id, {
      nodeId: row.node_id,
      title: row.node_title,
      subjectKey: row.subject_key,
      strategicLocked: Boolean(row.locked_gray && usesLegacyTier(findManualNodeById(row.node_id))),
      before: row.locked_gray ? 'gray' : row.initial_light,
      after: row.locked_gray ? 'gray' : row.current_light,
      redSince: row.red_since_at || row.updated_at,
      transitionAt: row.cleared_at || row.updated_at,
      changes: []
    });
  }
  for (const [nodeId, rec] of Object.entries(workspace.nodeStats || {})) {
    const node = findManualNodeById(nodeId);
    if (!rec || !node || node.stage !== bankStage || (userScene === 'full_time' && progress.has(nodeId))) continue;
    const locked = usesLegacyTier(node) && isNodeStrategicLockedGray(node, workspace.targetScoreTier || 400);
    const changes = locked ? [] : (changesByNode.get(nodeId) || []);
    const after = locked ? 'gray' : workspaceNodeLight(rec, workspace.thresholds || {});
    const before = locked ? 'gray' : (changes[0]?.beforeLight || rec.baselineLight || after);
    progress.set(nodeId, {
      nodeId,
      title: node.title,
      subjectKey: node.subjectKey,
      strategicLocked: locked,
      before,
      after,
      redSince: rec.redSinceAt || (after === 'red' ? rec.lastUpdatedAt : null),
      transitionAt: rec.lastUpdatedAt,
      changes
    });
  }
  for (const row of passedManualRows?.results || []) {
    const node = findManualNodeById(row.node_id);
    if (!node || node.stage !== bankStage) continue;
    const earlier = progress.get(row.node_id);
    const acceptedAt = row.accepted_at?.replace(' ', 'T') + 'Z';
    if (earlier?.transitionAt && Date.parse(earlier.transitionAt) > Date.parse(acceptedAt)) continue;
    progress.set(row.node_id, {
      nodeId: row.node_id, title: node.title, subjectKey: node.subjectKey,
      before: 'red', after: row.light_status, transitionAt: acceptedAt,
      changes: [...(earlier?.changes || []), { beforeLight:earlier?.after || 'red', afterLight:row.light_status,
        type:userScene === 'weekend_burst' ? 'weekend_burst' : 'face_to_face', date:acceptedAt }]
    });
  }
  for (const row of qbankRows.results || []) {
    const node = findManualNodeById(row.node_id);
    if (!node || node.nodeId !== row.node_id || node.stage !== bankStage
      || (usesLegacyTier(node) && isNodeStrategicLockedGray(node, workspace.targetScoreTier || 400))) continue;
    const prior = progress.get(row.node_id);
    const earlierAt = String(prior?.transitionAt || '');
    const previousTime = Date.parse(earlierAt.includes(' ') ? earlierAt.replace(' ', 'T') + 'Z' : earlierAt) || 0;
    const attempted = Date.parse(row.last_attempt_at) || 0;
    if (previousTime > attempted) continue;
    const assessment = workspace.nodeStats?.[row.node_id];
    const vetoed = assessment?.examOverride === 'red';
    const after = vetoed ? (row.light === 'green' && attempted > Date.parse(assessment.lastExamAt || '') ? 'yellow' : 'red') : row.light;
    const before = prior?.after || 'gray';
    progress.set(row.node_id, {
      nodeId: row.node_id, title: node.title, subjectKey: row.subject,
      before: prior?.before || before, after,
      redSince: after === 'red' ? prior?.redSince || row.last_attempt_at : null,
      transitionAt: after === 'green' ? row.last_green_at || row.last_attempt_at : row.last_attempt_at,
      changes: [...(prior?.changes || []), ...(before !== after ? [{
        beforeLight: before, afterLight: after, date: row.last_attempt_at,
        type: userScene === 'weekend_burst' ? 'weekend_burst' : 'qbank_practice'
      }] : [])]
    });
  }
  for (const row of classroomLights) {
    if (row.stage !== bankStage) continue;
    const node = findManualNodeById(row.nodeId);
    if (!node || node.subjectKey !== row.subjectKey || node.stage !== bankStage) continue;
    const prior = progress.get(row.nodeId);
    const earlier = String(prior?.transitionAt || '');
    const earlierTime = Date.parse(earlier.includes(' ') ? earlier.replace(' ', 'T') + 'Z' : earlier) || 0;
    if (earlierTime > Date.parse(row.recordedAt) || prior?.strategicLocked) continue;
    const before = row.beforeLight || prior?.after || 'gray';
    progress.set(row.nodeId,{ nodeId:row.nodeId, title:node.title, subjectKey:row.subjectKey,
      before:prior?.before || before, after:row.nextLight, transitionAt:row.recordedAt,
      redSince:row.nextLight === 'red' ? prior?.redSince || row.recordedAt : null,
      changes:[...(prior?.changes || []), ...(before !== row.nextLight ? [
        { beforeLight:before, afterLight:row.nextLight, date:row.recordedAt, type:'teacher_classroom' }
      ] : [])] });
  }
  for (const row of blindLights.results || []) {
    const node = findManualNodeById(row.node_id);
    if (!node || node.stage !== bankStage || node.subjectKey !== row.subject_key) continue;
    const prior = progress.get(node.nodeId);
    const previous = String(prior?.transitionAt || '');
    const previousTime = Date.parse(previous.includes(' ') ? previous.replace(' ', 'T') + 'Z' : previous) || 0;
    if (prior?.strategicLocked || previousTime > Date.parse(row.updated_at)) continue;
    const blindChanges = [{ beforeLight: 'red', afterLight: 'yellow', date: row.reviewed_at, type: 'blind_review' }];
    if (row.state === 'green') blindChanges.push({ beforeLight: 'yellow', afterLight: 'green', date: row.passed_at, type: 'blind_practice' });
    progress.set(node.nodeId, { nodeId: node.nodeId, title: node.title, subjectKey: node.subjectKey,
      before: prior?.before || 'red', after: row.state, transitionAt: row.passed_at || row.reviewed_at,
      changes: [...(prior?.changes || []), ...blindChanges] });
  }
  return { profile, progress: [...progress.values()] };
}

function makeStuckRedAlerts(progress, now = Date.now()) {
  const cutoff = now - 7 * 86400 * 1000;
  const counts = new Map();
  for (const row of progress) {
    const entry = counts.get(row.subjectKey) || { totalRed: 0, over7Days: 0, clearedRecently: false };
    if (row.after === 'red') {
      entry.totalRed += 1;
      if (row.redSince && Date.parse(row.redSince) <= cutoff) entry.over7Days += 1;
    }
    if (row.changes.some(change => change.beforeLight === 'red' && ['yellow', 'green'].includes(change.afterLight) && Date.parse(change.date) > cutoff)
        || (row.before === 'red' && ['yellow', 'green'].includes(row.after) && Date.parse(row.transitionAt) > cutoff)) {
      entry.clearedRecently = true;
    }
    counts.set(row.subjectKey, entry);
  }
  return [...counts.entries()].flatMap(([subjectKey, count]) => {
    if (count.totalRed <= 15 || !count.over7Days || count.clearedRecently) return [];
    const subjectLabel = SUBJECT_LABELS[subjectKey] || subjectKey;
    return [{
      subjectKey, subjectLabel,
      redCount: count.totalRed,
      over7DaysCount: count.over7Days,
      message: `若希望集中梳理${subjectLabel}卡点，可预约周末单科攻坚。联系${OFFLINE_CONTACT_NAME} ${OFFLINE_CONTACT_PHONE}。`
    }];
  });
}

export async function buildSceneBattleReport(db, {
  studentId, studentAlias, userScene = 'online_member', learnerCategory = '', subjectKey = 'all', period = 'stage', stage, studyPlanForecast = []
} = {}) {
  const { profile, progress } = await loadReportProgress(db, studentId, stage, userScene);
  const nodes = progress.filter(row => subjectKey === 'all' || row.subjectKey === subjectKey);
  if (learnerCategory === 'zhongkao_full') {
    const tracked = new Set(nodes.map(node => node.nodeId));
    for (const [key, subject] of Object.entries(getPublicCatalogPayload().junior || {})) {
      if (subjectKey !== 'all' && subjectKey !== key) continue;
      for (const chapter of subject.chapters || []) {
        for (const node of chapter.items || []) {
          if (!tracked.has(node.nodeId)) nodes.push({nodeId:node.nodeId,title:node.title,subjectKey:key,before:'gray',after:'gray',changes:[]});
        }
      }
    }
  }
  const scenePeriod = period === 'daily' || period === 'weekly' ? period : 'stage';
  const day = defaultTodayShanghaiIso();
  const cutoff = scenePeriod === 'daily' ? day : scenePeriod === 'weekly' ? addDaysIso(day, -6) : '';
  const latestBurstDay = userScene === 'weekend_burst' ? nodes.flatMap(row => row.changes)
    .filter(change => change.type === 'weekend_burst').map(change => shanghaiDay(change.date)).sort().at(-1) : '';
  const beforeCounts = { red: 0, yellow: 0, green: 0, gray: 0 };
  const afterCounts = { ...beforeCounts };
  const masteredNodes = [];
  const remainingFocusTips = [];
  for (const row of nodes) {
    const changes = row.changes.filter(change => userScene === 'weekend_burst'
      ? change.type === 'weekend_burst' && shanghaiDay(change.date) === latestBurstDay
      : shanghaiDay(change.date) >= cutoff);
    const before = changes[0]?.beforeLight || (userScene === 'weekend_burst' || (cutoff && shanghaiDay(row.transitionAt) < cutoff) ? row.after : row.before);
    const after = row.after;
    beforeCounts[Object.hasOwn(beforeCounts, before) ? before : 'gray'] += 1;
    afterCounts[Object.hasOwn(afterCounts, after) ? after : 'gray'] += 1;
    if (before === 'red' && after === 'green') {
      masteredNodes.push({
        nodeId: row.nodeId, title: row.title,
        subjectLabel: SUBJECT_LABELS[row.subjectKey] || row.subjectKey,
        lightLabel: '转绿过关'
      });
    }
    if (after === 'red' && remainingFocusTips.length < 5) remainingFocusTips.push(row.title);
  }
  const categoryLabel = learnerCategory ? sceneCategory(learnerCategory).label : '';
  const reportTitle = userScene === 'weekend_burst' ? (categoryLabel ? `${categoryLabel}消灯战报` : '单科爆破消灯战报')
    : userScene === 'full_time' ? `${categoryLabel}${period === 'weekly' ? '每周学习效果战报' : '每日学习效果战报'}`
      : '阶段学习效果检测报告';
  return saveBattleReport(db, {
    studentId,
    studentAlias: profile?.display_alias || studentAlias,
    subjectKey,
    subjectLabel: SUBJECT_LABELS[subjectKey] || '全科',
    beforeCounts, afterCounts, masteredNodes, remainingFocusTips,
    turnedGreenCount: masteredNodes.length,
    estimatedGainMin: masteredNodes.length * 2,
    estimatedGainMax: masteredNodes.length * 4,
    title: reportTitle,
    period: scenePeriod,
    offlineContactAlerts: userScene === 'online_member' ? makeStuckRedAlerts(nodes) : [],
    studyPlanForecast, learnerCategory,
    strict: true
  });
}

export async function getBattleReportById(db, reportId) {
  if (!db) return null;
  const row = await db.prepare(
    `SELECT * FROM battle_reports WHERE report_id = ?`
  ).bind(String(reportId || '').trim()).first().catch(() => null);
  if (!row) return null;
  const payload = safeParseJsonObj(row.report_payload_json);
  return {
    ...payload,
    estimatedGainMin: reportPoints(payload.estimatedGainMin),
    estimatedGainMax: reportPoints(payload.estimatedGainMax),
    ...(payload.studyPlanForecast ? { studyPlanForecast:roundedForecast(payload.studyPlanForecast) } : {}),
    reportId: row.report_id,
    brandFooter: BATTLE_REPORT_FOOTER,
    createdAt: payload.createdAt || row.created_at
  };
}

// ==================== 模块四：访客极速测灯盘 & 示例九维讲义 & 会员激活码 & 滞留引导 ====================

function formatCodeChunk(len = 4) {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export async function generateMemberCodes(db, {
  count = 10,
  durationDays = 90,
  planLevel = 'member',
  batchNote = '', userScene, learnerCategory, subjectKeys
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const safeCount = Math.max(1, Math.min(100, Number(count || 10)));
  const safeDays = Math.max(1, Math.min(1095, Number(durationDays || 90)));
  const safeLevel = planLevel === 'camp_member' ? 'camp_member' : 'member';
  const note = String(batchNote || '').trim().slice(0, 80);
  const category = learnerCategory || userScene;
  const preset = category ? configureLearnerCategory(category, subjectKeys) : null;

  const created = [];
  for (let i = 0; i < safeCount; i++) {
    const code = `MXU-${formatCodeChunk(4)}-${formatCodeChunk(4)}-${formatCodeChunk(4)}`;
    const activation = db.prepare(
      `INSERT INTO member_activation_codes (
        code, plan_level, duration_days, batch_note, status, created_by, created_at
      ) VALUES (?, ?, ?, ?, 'unused', 'admin', datetime('now'))`
    ).bind(code, safeLevel, safeDays, note);
    if (preset) {
      await db.batch([activation, db.prepare(
        'INSERT INTO member_activation_scene_presets (code,user_scene,subject_keys_json) VALUES (?,?,?)'
      ).bind(code,preset.userScene,JSON.stringify(preset.subjectKeys))]);
    } else {
      await activation.run();
    }
    created.push({
      code,
      planLevel: safeLevel,
      durationDays: safeDays,
      batchNote: note,
      status: 'unused',
      ...(preset || {})
    });
  }
  return { ok: true, codes: created };
}

export async function listMemberCodes(db, { status = 'all', limit = 100 } = {}) {
  if (!db) return { ok: true, codes: [] };
  const st = String(status || 'all').trim();
  const safeLimit = Math.max(1, Math.min(200, Number(limit || 100)));
  const where = st && st !== 'all' ? 'WHERE c.status = ?' : '';
  const sql = `SELECT c.*, s.user_scene, s.subject_keys_json FROM member_activation_codes c
    LEFT JOIN member_activation_scene_presets s ON s.code=c.code ${where} ORDER BY c.created_at DESC LIMIT ?`;
  const res = st && st !== 'all'
    ? await db.prepare(sql).bind(st, safeLimit).all().catch(() => ({ results: [] }))
    : await db.prepare(sql).bind(safeLimit).all().catch(() => ({ results: [] }));
  return {
    ok: true,
    codes: (res?.results || []).map(r => ({
      code: r.code,
      planLevel: r.plan_level,
      durationDays: Number(r.duration_days || 90),
      batchNote: r.batch_note || '',
      status: r.status || 'unused',
      redeemedByStudentId: r.redeemed_by_student_id || '',
      redeemedByAlias: r.redeemed_by_alias || '',
      redeemedAt: r.redeemed_at || '',
      createdAt: r.created_at || '',
      ...(r.user_scene ? configureLearnerCategory(r.user_scene,safeParseJsonArray(r.subject_keys_json)) : {})
    }))
  };
}

export async function revokeMemberCode(db, code) {
  if (!db) throw new Error('数据库未连接');
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) throw new Error('缺少激活码');
  const res = await db.prepare(
    `UPDATE member_activation_codes SET status = 'revoked' WHERE code = ? AND status != 'revoked'`
  ).bind(cleanCode).run();
  return { ok: true, code: cleanCode, changed: Number(res?.meta?.changes || 0) };
}

export async function redeemMemberCode(db, {
  code,
  studentId = '',
  studentAlias = '自主提分学员', upgradeTrial = false
} = {}) {
  if (!db) throw new Error('数据库未连接');
  const cleanCode = String(code || '').trim().toUpperCase();
  if (!cleanCode) throw Object.assign(new Error('请输入会员激活码'), { status: 400 });

  const row = await db.prepare(
    `SELECT c.*, s.user_scene, s.subject_keys_json FROM member_activation_codes c
       LEFT JOIN member_activation_scene_presets s ON s.code=c.code WHERE c.code = ?`
  ).bind(cleanCode).first().catch(() => null);
  if (!row) throw Object.assign(new Error('激活码不存在，请核对后重试'), { status: 404 });
  if (row.status === 'revoked') throw Object.assign(new Error('该激活码已作废'), { status: 400 });
  if (row.status === 'redeemed') throw Object.assign(new Error('该激活码已被使用'), { status: 409 });

  const sid = String(studentId || '').trim() || `stu_${cleanCode.replace(/[^A-Z0-9]/g, '').slice(-10).toLowerCase()}`;
  const alias = String(studentAlias || '自主提分学员').trim().slice(0, 40) || '自主提分学员';

  const nextLevel = row.plan_level === 'camp_member' ? 'camp_member' : 'member';
  const category = configureLearnerCategory(row.user_scene || (nextLevel === 'camp_member' ? 'art_full' : 'online_member'),
    safeParseJsonArray(row.subject_keys_json));
  const stage = category.stage || 'senior';
  const durationDays = Number(row.duration_days || 90);
  const extension = `+${durationDays} days`;
  const claimCode = db.prepare(
    `UPDATE member_activation_codes
     SET status = 'redeemed', redeemed_by_student_id = ?, redeemed_by_alias = ?, redeemed_at = datetime('now')
     WHERE code = ? AND status = 'unused'`
  ).bind(sid, alias, cleanCode);

  // D1 batch runs in one SQLite transaction. changes() is the preceding claim's row count.
  const activateProfile = db.prepare(
    `INSERT INTO student_profiles (
      student_id, display_alias, access_role, stage, grade_label, enrollment_category,
      province, service_mode, member_level, expire_at, updated_at
    )
    SELECT ?, ?, 'student', ?, ?, 'graduation_sprint', '湖北省', 'self_study',
      ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now', ?), datetime('now')
    WHERE changes() = 1
      AND EXISTS (SELECT 1 FROM member_activation_codes WHERE code = ? AND redeemed_by_student_id = ?)
    ON CONFLICT(student_id) DO UPDATE SET
      member_level = excluded.member_level,
      display_alias = excluded.display_alias,
      expire_at = strftime('%Y-%m-%dT%H:%M:%fZ',
        CASE WHEN julianday(student_profiles.expire_at) > julianday('now')
          THEN student_profiles.expire_at ELSE 'now' END, ?),
      updated_at = datetime('now')`
  ).bind(sid, alias, stage, stage === 'junior' ? '初中' : '高中', nextLevel, extension, cleanCode, sid, extension);
  const assignCategory = db.prepare(`INSERT INTO users (student_id,user_scene,subject_keys_json)
    SELECT ?,?,? WHERE changes()=1
    ON CONFLICT(student_id) DO UPDATE SET user_scene=excluded.user_scene, subject_keys_json=excluded.subject_keys_json,
      updated_at=datetime('now') WHERE ?=1 AND users.user_scene='online_member'`)
    .bind(sid,category.userScene,JSON.stringify(category.subjectKeys),Number(upgradeTrial));
  const [claimRes] = await db.batch([claimCode, activateProfile, assignCategory]);

  if (Number(claimRes?.meta?.changes || 0) === 0) {
    throw Object.assign(new Error('该激活码已被使用'), { status: 409 });
  }
  const profile = await db.prepare('SELECT expire_at FROM student_profiles WHERE student_id = ?').bind(sid).first();

  return {
    ok: true,
    verified: true,
    role: 'student',
    studentId: sid,
    studentAlias: alias,
    memberLevel: nextLevel,
    expireAt: profile.expire_at,
    durationDays,
    accessToken: cleanCode
  };
}

export async function verifyMemberCodeAccess(db, suppliedCode) {
  if (!db || !suppliedCode) return null;
  const cleanCode = String(suppliedCode || '').trim().toUpperCase();
  if (!/^MXU-[A-Z0-9]{4}-[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(cleanCode)) return null;

  const row = await db.prepare(
    `SELECT * FROM member_activation_codes WHERE code = ? AND status = 'redeemed'`
  ).bind(cleanCode).first().catch(() => null);
  if (!row || !row.redeemed_by_student_id) return null;

  const stu = await db.prepare(
    `SELECT student_id, member_level, expire_at FROM student_profiles WHERE student_id = ?`
  ).bind(row.redeemed_by_student_id).first().catch(() => null);
  if (!stu) return null;

  if (stu.expire_at && Date.parse(stu.expire_at) < Date.now()) {
    return null;
  }
  return {
    role: 'student',
    studentId: stu.student_id,
    memberLevel: stu.member_level || 'member',
    expireAt: stu.expire_at || ''
  };
}

export async function getMemberStatusAndAlerts(db, {
  studentId = '',
  accessRole = null,
  userScene = 'online_member',
  includeAlerts = true
} = {}) {
  const sid = String(studentId || '').trim();
  let memberLevel = accessRole === 'admin' ? 'admin' : (accessRole ? 'member' : 'guest');
  let expireAt = '';
  let targetScoreTier = 400;
  let stuRow = null;

  if (db && sid) {
    stuRow = await db.prepare(
      `SELECT student_id, display_alias, member_level, expire_at, target_score_tier, stage, workspace_state_json
       FROM student_profiles WHERE student_id = ?`
    ).bind(sid).first().catch(() => null);
    if (stuRow) {
      if (stuRow.member_level && stuRow.member_level !== 'guest') {
        const notExpired = !stuRow.expire_at || Date.parse(stuRow.expire_at) >= Date.now();
        if (notExpired) {
          memberLevel = stuRow.member_level;
          expireAt = stuRow.expire_at || '';
        }
      }
      targetScoreTier = Number(stuRow.target_score_tier || 400);
    }
  }

  const isMember = memberLevel !== 'guest';
  let stuckRedAlerts = [];
  if (db && sid && includeAlerts && userScene === 'online_member' && stuRow) {
    const { progress } = await loadReportProgress(db, sid, '', userScene, stuRow);
    stuckRedAlerts = makeStuckRedAlerts(progress);
  }

  return {
    ok: true,
    studentId: sid,
    displayAlias: stuRow?.display_alias || '体验访客',
    memberLevel,
    isMember,
    expireAt,
    targetScoreTier,
    goalPlanning: safeParseJsonObj(stuRow?.workspace_state_json)?.v2State?.goalPlanning || null,
    positioning: {
      systemTitle: '自主提分规划与学习效果检测系统',
      valueProps: [
        '按薄弱考点安排自学提分计划',
        '客观检测学习效果（让家长和学生对掌握程度有据可查）'
      ]
    },
    stuckRedAlerts
  };
}

function resolveBankStage(stage) {
  return stage === 'junior' ? 'junior' : 'senior';
}

function resolveTargetTier(value) {
  const tier = Number(value);
  return [300, 350, 400, 450, 520].includes(tier) ? tier : 400;
}

export async function getGuestQuickTestQuestions(db, { subjectKey = 'math', count = 6, stage = 'senior', targetScoreTier = 400, allowedNodeIds = null } = {}) {
  const sk = SUBJECT_LABELS[subjectKey] ? subjectKey : 'math';
  const bankStage = resolveBankStage(stage);
  const tier = resolveTargetTier(targetScoreTier);
  const safeCount = Math.max(5, Math.min(8, Math.trunc(Number(count) || 6)));
  const subject = getPublicCatalogPayload()[bankStage]?.[sk];
  const allowed = allowedNodeIds ? new Set(allowedNodeIds) : null;
  const nodes = (subject?.chapters || []).flatMap(chapter => chapter.items || []).filter(node => !allowed || allowed.has(node.nodeId));
  const protectedNodes = new Set(nodes.filter(node => isNodeStrategicLockedGray(node, tier)).map(node => node.nodeId));
  const questions = [];
  const seenNodes = new Set();
  const curatedJuniorMath = bankStage === 'junior' && sk === 'math';

  if (db) {
    const res = await db.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              diagram_svg, image_url, math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank
       WHERE stage = ? AND subject_key = ?
         ${curatedJuniorMath ? "AND manual_node_id LIKE 'junior_math_pep_%' AND review_status = 'approved'" : ''}
         ${allowed ? 'AND manual_node_id IN (SELECT value FROM json_each(?))' : ''}
         AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
         AND length(trim(COALESCE(stem_text, ''))) >= 12
         AND length(trim(COALESCE(answer_text, ''))) >= 1
       ORDER BY ${curatedJuniorMath ? "CASE WHEN options_json != '[]' AND LENGTH(options_json) > 8 THEN 0 ELSE 1 END, CASE WHEN is_variant = 0 THEN 0 ELSE 1 END, LENGTH(answer_text), q_id," : ''}
                (CASE WHEN difficulty IN ('基础','中等') THEN 0 ELSE 1 END) ASC,
                (CASE WHEN options_json != '[]' AND length(options_json) > 8 THEN 0 ELSE 1 END) ASC
       LIMIT 250`
    ).bind(bankStage, sk, ...(allowed ? [JSON.stringify(allowedNodeIds)] : [])).all();

    const rows = (res?.results || []).filter(row => row.manual_node_id && !protectedNodes.has(row.manual_node_id));
    if (curatedJuniorMath) {
      const byVolume = new Map(nodes.map(node => [node.nodeId, node.volumeKey]));
      const volumes = safeCount === 5 ? ['7a','7b','8a','9a','9b'] : ['7a','7b','8a','8b','9a','9b'];
      for (const volume of volumes) {
        const pick = rows.find(row => byVolume.get(row.manual_node_id) === volume);
        if (!pick) continue;
        seenNodes.add(pick.manual_node_id);
        questions.push(hydrateBankQuestionFull(pick));
      }
    }
    const repeats = [];
    for (const r of rows) {
      if (questions.length >= safeCount) break;
      const nid = r.manual_node_id;
      if (seenNodes.has(nid)) {
        repeats.push(r);
        continue;
      }
      seenNodes.add(nid);
      questions.push(hydrateBankQuestionFull(r));
    }
    const pickedIds = new Set(questions.map(question => question.qId));
    questions.push(...repeats.filter(row => !pickedIds.has(row.q_id)).slice(0, safeCount - questions.length).map(hydrateBankQuestionFull));
  }

  return {
    ok: true,
    stage: stage === 'art_culture' ? stage : bankStage,
    targetScoreTier: tier,
    protectedCount: protectedNodes.size,
    catalogNodeCount: nodes.length,
    subjectKey: sk,
    subjectLabel: curatedJuniorMath ? '初中数学' : SUBJECT_LABELS[sk] || sk,
    count: questions.length,
    questions
  };
}

export async function buildGuestSampleNineDimHandout(db, { subjectKey = 'math', stage = 'senior', targetScoreTier = 400, allowedNodeIds = null } = {}) {
  const sk = SUBJECT_LABELS[subjectKey] ? subjectKey : 'math';
  const bankStage = resolveBankStage(stage);
  const tier = resolveTargetTier(targetScoreTier);
  const curatedJuniorMath = bankStage === 'junior' && sk === 'math';
  let picked = [];

  if (db) {
    const res = await db.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              diagram_svg, image_url, math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank
       WHERE stage = ? AND subject_key = ?
         ${curatedJuniorMath ? "AND manual_node_id LIKE 'junior_math_pep_%' AND review_status = 'approved'" : ''}
         ${allowedNodeIds ? 'AND manual_node_id IN (SELECT value FROM json_each(?))' : ''}
         AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
         AND length(trim(COALESCE(stem_text, ''))) >= 12
         AND length(trim(COALESCE(answer_text, ''))) >= 1
       ORDER BY (CASE WHEN length(COALESCE(math_study_json,'')) + length(COALESCE(en_study_json,'')) + length(COALESCE(hist_study_json,'')) + length(COALESCE(politics_study_json,'')) > 80 THEN 0 ELSE 1 END) ASC,
                (CASE WHEN difficulty IN ('基础','中等') THEN 0 ELSE 1 END) ASC
       LIMIT 80`
    ).bind(bankStage, sk, ...(allowedNodeIds ? [JSON.stringify(allowedNodeIds)] : [])).all();
    picked = (res?.results || []).filter(row => {
      const node = findManualNodeById(row.manual_node_id);
      return !node || !isNodeStrategicLockedGray(node, tier);
    }).slice(0, 2).map(hydrateBankQuestionFull);
  }

  const firstNodeId = picked[0]?.manualNodeId || allowedNodeIds?.[0] || `${bankStage}_${sk}_c1_i1`;
  const catNode = findManualNodeById(firstNodeId);
  const nodeInfo = {
    nodeId: firstNodeId,
    subjectKey: sk,
    subjectLabel: curatedJuniorMath ? '初中数学' : SUBJECT_LABELS[sk] || sk,
    chapterTitle: catNode?.chapterTitle || `${SUBJECT_LABELS[sk] || sk}核心专题`,
    nodeTitle: catNode?.title || picked[0]?.manualNodeTitle || '高频核心母题示例'
  };
  const conceptCard = buildConceptCardForNode(nodeInfo, picked, []);

  return {
    ok: true,
    title: `示例《${nodeInfo.subjectLabel}九维母题讲义》· ${nodeInfo.nodeTitle}`,
    subtitle: `${BATTLE_REPORT_FOOTER} ｜ 零 AI 损耗直接调取结构化题库`,
    subjectKey: sk,
    subjectLabel: nodeInfo.subjectLabel,
    nodeInfo,
    conceptCard,
    questions: picked,
    brandFooter: BATTLE_REPORT_FOOTER
  };
}

async function buildCatalogStudyCard(db,node) {
  const rows = await db.prepare(`SELECT title, content_markdown FROM knowledge_base_docs
    WHERE stage=? AND subject_key=? AND manual_node_id=? AND length(trim(content_markdown))>0
    ORDER BY created_at DESC LIMIT 2`).bind(node.stage,node.subjectKey,node.nodeId).all();
  const lines = [
    [node.chapterTitle,node.title].filter(Boolean).join(' · '),
    Number(node.page) > 0 ? `教材第 ${node.page} 页起` : '',
    '阅读教材或课堂讲义后，用自己的话写出本考点的核心概念、适用条件及一个例子。',
    '合上材料复述上述要点，再对照原文订正遗漏，记录一个需要复查的问题。'
  ].filter(Boolean);
  const blocks = [{ label:'教材定位与自检步骤', lines, text:lines.join('\n') }];
  for (const row of rows.results || []) {
    const text = safeSlicePreservingMath(row.content_markdown,1400,'…');
    blocks.push({ label:row.title, lines:[text], text });
  }
  return { title:`${node.title} · 考点学习单`, blocks };
}

const scoreLessonSegments = Object.freeze([
  { key: 'warmup', clock: '0–10 分钟', minutes: 10, title: '课前回顾与卡点定位' },
  { key: 'inClass', clock: '10–80 分钟', minutes: 70, title: '核心母题与九维精讲' },
  { key: 'acceptance', clock: '80–110 分钟', minutes: 30, title: '当堂变式与验收' },
  { key: 'homework', clock: '110–120 分钟', minutes: 10, title: '索引复盘与课后作业布置' }
]);

function foundationLessonSegments(prerequisites) {
  if (!prerequisites.length) return scoreLessonSegments;
  return [
    { key: 'warmup', clock: '0–15 分钟', minutes: 15, title: `课前地基唤醒 · ${prerequisites.map(topic => topic.title).join('、')}` },
    { ...scoreLessonSegments[1], clock: '15–80 分钟', minutes: 65 },
    ...scoreLessonSegments.slice(2)
  ];
}

export async function buildScoreLessonHandout(db, {
  studentId = '', displayName = '', teacherName = '', stage = 'senior', subjectKey = '', lesson = {}, edition = 'student'
} = {}) {
  const bankStage = resolveBankStage(stage);
  const nodeIds = [...new Set(lesson.nodeIds || (lesson.topics || []).map(topic => topic.nodeId))];
  const nodes = nodeIds.map(findManualNodeById);
  if (!nodes.length || nodes.some(node => !node || node.stage !== bankStage || node.subjectKey !== subjectKey)) {
    throw Object.assign(new Error('课堂考点与已保存的学科计划不符。'), { status: 422 });
  }

  const phases = { inClass: lesson.phaseBindings?.inClass && !lesson.phaseBindings?.mother ? 'inClass' : 'mother',
    acceptance: 'acceptance', homework: 'homework', review: 'review' };
  const phaseIds = Object.fromEntries(Object.entries(phases).map(([key, phase]) => [key, [...new Set(
    lesson.phaseBindings?.[phase]?.questionIds ?? (lesson.phaseQuestions || []).filter(item => item.phase === phase).map(item => item.qId)
  )]]));
  const boundIds = [...new Set(Object.values(phaseIds).flat())];
  const attachments = new Map((lesson.phaseQuestions || []).filter(item => item.sourceNodeId && nodeIds.includes(item.nodeId))
    .map(item => [`${item.phase}:${item.qId}`, item]));
  const sourceIds = [...new Set([...nodeIds, ...Array.from(attachments.values(), item => item.sourceNodeId)])];
  const [profile, rows] = await Promise.all([
    !displayName && studentId ? db.prepare('SELECT display_alias FROM student_profiles WHERE student_id=?').bind(studentId).first() : null,
    boundIds.length ? db.prepare(`SELECT q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
        options_json,answer_text,analysis_text,diagram_svg,image_url,source_file_name,paper_year,paper_region,
        math_study_json,en_study_json,cn_study_json,junior_study_json,hist_study_json,politics_study_json,is_variant,variant_of_id
      FROM question_bank WHERE stage=? AND subject_key=? AND review_status IN ('approved','verified')
        AND q_id IN (SELECT value FROM json_each(?)) AND manual_node_id IN (SELECT value FROM json_each(?))
        AND length(trim(stem_text))>0 AND length(trim(answer_text))>0`)
      .bind(bankStage, subjectKey, JSON.stringify(boundIds), JSON.stringify(sourceIds)).all() : null
  ]);
  const questionIndex = new Map((rows?.results || []).map(row => [row.q_id, {
    ...hydrateBankQuestionFull(row), isVariant: Boolean(row.is_variant), variantOfId: row.variant_of_id || '',
    sourceFileName: row.source_file_name || '', paperYear: row.paper_year || '', paperRegion: row.paper_region || ''
  }]));
  const topics = new Map((lesson.topics || []).map(topic => [topic.nodeId, topic]));
  const questionsFor = (phase, nodeId) => phaseIds[phase].flatMap(id => {
    const question = questionIndex.get(id);
    if (!question) return [];
    const attachment = attachments.get(`${phases[phase]}:${id}`);
    if (!attachment) return question.manualNodeId === nodeId ? [question] : [];
    if (attachment.nodeId !== nodeId || attachment.sourceNodeId !== question.manualNodeId) return [];
    return [{ ...question, alignment: attachment.alignment, sourceNodeId: attachment.sourceNodeId }];
  });
  const practiceView = question => {
    if (edition === 'teacher') return question;
    const { qId, stem, options, questionType, difficulty, diagramSvg, imageUrl, manualNodeId, manualNodeTitle, subjectKey, subjectLabel,
      isVariant, variantOfId, sourceFileName, paperYear, paperRegion, alignment, sourceNodeId } = question;
    return { qId, stem, options, questionType, difficulty, diagramSvg, imageUrl, manualNodeId, manualNodeTitle, subjectKey, subjectLabel,
      isVariant, variantOfId, sourceFileName, paperYear, paperRegion, alignment, sourceNodeId };
  };
  const guidedMotherView = question => {
    if (edition==='teacher' || bankStage!=='junior' || subjectKey!=='math') return question;
    const study = question.mathStudy;
    const variants = study?.dim8_graphAndVariants;
    const variant = variants?.variantQuestion;
    if (!variant?.hint && !variant?.answer) return question;
    const { hint,answer,...visibleVariant } = variant;
    const mathStudy = { ...study,dim8_graphAndVariants:{ ...variants,variantQuestion:visibleVariant } };
    const math_study_json = JSON.stringify(mathStudy);
    return { ...question,mathStudy,math_study_json,deepStudy:buildDeepStudyDigest({
      stage:question.stage,subject_key:question.subjectKey,manual_node_id:question.manualNodeId,stem_text:question.stem,
      analysis_text:question.analysis,answer_text:question.answer,diagram_svg:question.diagramSvg,math_study_json
    }) };
  };
  const units = await Promise.all(nodes.map(async node => {
    const topic = topics.get(node.nodeId);
    const inClass = questionsFor('inClass', node.nodeId);
    const mothers = inClass.filter(question => !question.isVariant);
    const acceptance = questionsFor('acceptance', node.nodeId)
      .filter(question => !topic?.acceptanceQuestionIds || topic.acceptanceQuestionIds.includes(question.qId)).slice(0, 2);
    const homework = questionsFor('homework', node.nodeId);
    const review = questionsFor('review', node.nodeId);
    const conceptCard = mothers.length ? buildConceptCardForNode({ ...node, nodeTitle: node.title }, mothers)
      : await buildCatalogStudyCard(db, node);
    return {
      nodeId: node.nodeId, nodeTitle: node.title, chapterTitle: node.chapterTitle, page: node.page ?? null, revisit: Boolean(topic?.revisit),
      conceptCard, motherQuestions: mothers.map(guidedMotherView), inClassVariants: inClass.filter(question => question.isVariant).map(practiceView),
      acceptanceQuestions: acceptance.map(practiceView), homeworkQuestions: homework.map(practiceView), reviewQuestions: review.map(practiceView),
      motherMissing: !topic?.revisit && !mothers.length, nineDimensionMissing: mothers.some(question => question.deepStudy?.sections?.length !== 9),
      acceptanceMissing: topic?.revisit ? 0 : 2 - acceptance.length
    };
  }));
  const actualPhaseCount = {
    inClass: units.reduce((sum, unit) => sum + unit.motherQuestions.length + unit.inClassVariants.length, 0),
    acceptance: units.reduce((sum, unit) => sum + unit.acceptanceQuestions.length, 0),
    homework: units.reduce((sum, unit) => sum + unit.homeworkQuestions.length, 0),
    review: units.reduce((sum, unit) => sum + unit.reviewQuestions.length, 0)
  };
  const holes = Object.fromEntries(Object.entries(phaseIds).map(([phase, ids]) => {
    const bound = actualPhaseCount[phase];
    const requested = Number(lesson.phaseBindings?.[phases[phase]]?.requested ?? (phase === 'acceptance' ? units.filter(unit => !unit.revisit).length * 2 : ids.length));
    return [phase, { bound, requested, missing: Math.max(0, requested - bound) }];
  }));
  const resolvedName = displayName || profile?.display_alias || '学员';
  const subjectLabel = lesson.subjectLabel || SUBJECT_LABELS[subjectKey] || nodes[0].subjectLabel || subjectKey;
  const lessonNumber = lesson.lessonNumber ?? lesson.courseOrder ?? lesson.lessonIndex ?? null;
  const prerequisiteNodes = bankStage === 'senior' && subjectKey === 'math' ? [...new Set((lesson.prerequisites || []).map(row => row.nodeId))]
    .map(findManualNodeById).filter(node => node?.stage === 'junior' && node.subjectKey === 'math').slice(0,3) : [];
  const prerequisites = await Promise.all(prerequisiteNodes.map(async node => ({ nodeId: node.nodeId, title: node.title,
    conceptCard: await buildCatalogStudyCard(db, node) })));
  const subjectLessonNumber = Number(lesson.sequence || lessonNumber);
  const warmup = bankStage === 'senior' ? await loadLessonPrerequisiteQuestions(db, subjectKey, subjectLessonNumber) : [];
  const warmupQuestions = warmup.map(({ qId, title, stem, options, answer, analysis }) => ({
    qId, title, stem, options, ...(edition === 'teacher' ? { answer, analysis } : {})
  }));
  const segments = foundationLessonSegments(prerequisites.concat(warmup.length ? [{ title: '初中关联知识补充' }] : []));
  return {
    title: `${subjectLabel} · 单次 2 小时面授攻坚讲义${lessonNumber == null ? '' : ` · 第 ${lessonNumber} 节`}${subjectKey==='cn'&&lesson.chineseTrack?.label ? ` · ${lesson.chineseTrack.label}` : ''}`,
    studentId, displayName: resolvedName, teacherName: String(teacherName || lesson.teacherName || '').replace(/\u517c\u804c/g, '').trim().slice(0, 70) || '待安排',
    stage, subjectKey, subjectLabel, lessonId: lesson.lessonId || lesson.id || '', lessonNumber, subjectLessonNumber, date: lesson.date || '',
    generatedAt: defaultTodayShanghaiIso(), minutes: 120, edition: edition === 'teacher' ? 'teacher' : 'student', segments,
    prerequisites, warmupQuestions, units, phaseCoverage: holes, completedAt: lesson.completedAt || null
  };
}

export async function buildSceneHandoutData(db, {
  studentId, stage = 'senior', scene = 'online_member', learnerCategory = '', nodeIds = [], subjectKey = '', catalogStudy = false
} = {}) {
  const bankStage = resolveBankStage(stage);
  const selected = [...new Set((Array.isArray(nodeIds) ? nodeIds : []).map(id => String(id).trim()).filter(Boolean))];
  if (!selected.length || selected.length > 10) {
    throw Object.assign(new Error('请选择 1～10 个考点。'), { status: 400 });
  }
  const nodes = selected.map(findManualNodeById);
  if (nodes.some(node => !node || node.stage !== bankStage || (subjectKey && subjectKey !== 'all' && node.subjectKey !== subjectKey))) {
    throw Object.assign(new Error('所选考点与当前学段或科目不符。'), { status: 400 });
  }

  const [profile, ...units] = await Promise.all([
    db.prepare('SELECT display_alias FROM student_profiles WHERE student_id = ?').bind(studentId || '').first(),
    ...nodes.map(async node => {
      const questionRows = await db.prepare(
        `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
                stem_text, options_json, answer_text, analysis_text, diagram_svg, image_url,
                math_study_json, en_study_json, cn_study_json, junior_study_json, hist_study_json, politics_study_json
         FROM question_bank WHERE stage = ? AND subject_key = ? AND manual_node_id = ?
           AND ${catalogStudy ? "review_status IN ('approved', 'verified')" : "COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')"}
           AND length(trim(stem_text)) >= 8 AND length(trim(answer_text)) > 0
         ORDER BY COALESCE(is_variant, 0),
           CASE WHEN length(COALESCE(math_study_json,'')) + length(COALESCE(en_study_json,''))
              + length(COALESCE(hist_study_json,'')) + length(COALESCE(politics_study_json,''))
              + length(COALESCE(cn_study_json,'')) + length(COALESCE(junior_study_json,'')) > 80 THEN 0 ELSE 1 END,
           q_id LIMIT 6`
      ).bind(bankStage, node.subjectKey, node.nodeId).all();
      const questions = (questionRows.results || []).map(hydrateBankQuestionFull);
      const lectureExamples = questions.slice(0, questions.length > 3 ? 2 : 1);
      const variantDrills = questions.slice(lectureExamples.length);
      const recitationItems = node.nodeId.startsWith('junior_math_pep_') ? [] : await fetchRecitationItemsForNode(db, {
        nodeId: node.nodeId, subjectKey: node.subjectKey, nodeTitle: node.title, desiredCount: 3
      });
      const conceptCard = catalogStudy && !lectureExamples.length ? await buildCatalogStudyCard(db,node)
        : buildConceptCardForNode({ ...node, nodeTitle: node.title }, lectureExamples, recitationItems);
      return {
        nodeId: node.nodeId,
        nodeTitle: node.title,
        subjectKey: node.subjectKey,
        subjectLabel: node.stage === 'junior' && node.subjectKey === 'math' ? '初中数学' : SUBJECT_LABELS[node.subjectKey] || node.subjectLabel,
        chapterTitle: node.chapterTitle,
        lectureExamples,
        variantDrills,
        recitationItems,
        conceptCard, catalogStudy
      };
    })
  ]);
  if (!catalogStudy && !units.some(unit => unit.lectureExamples.length)) {
    throw Object.assign(new Error('所选考点暂无可导出的结构化母题，请更换考点。'), { status: 422 });
  }
  const categoryLabel = learnerCategory ? sceneCategory(learnerCategory).label : '';
  const title = catalogStudy ? '考点学习讲义' : (categoryLabel && scene === 'weekend_burst') ? `${bankStage === 'junior' ? '初中' : '高中'}单科靶向爆破讲义`
    : (categoryLabel && scene === 'full_time' ? `${categoryLabel}冲刺作战讲义` : {
    weekend_burst: '单科靶向爆破讲义',
    full_time: '全脱产冲刺作战讲义',
    online_member: '九维母题讲义'
  }[scene] || '九维母题讲义');
  return {
    scene,
    stage, subjectKey,
    learnerCategory, categoryLabel,
    title, catalogStudy,
    displayName: profile?.display_alias || '学员',
    generatedAt: defaultTodayShanghaiIso(),
    nodes: units
  };
}

export async function getFiveSubjectRecitationPack(db, {
  subjectKey = 'all',
  isMember = false,
  limit = 12,
  offset = 0, allowedSubjects = null, stage
} = {}) {
  const stageSubjects = stage==='junior' ? [...RECITATION_SECTION_ORDER,'phys','chem'] : RECITATION_SECTION_ORDER;
  const sk = stageSubjects.includes(subjectKey) ? subjectKey : 'all';
  const safeLimit = isMember ? Math.max(1, Math.min(30, Math.trunc(Number(limit) || 12))) : 3;
  const start = isMember ? Math.max(0, Math.min(100000, Math.trunc(Number(offset) || 0))) : 0;
  const subjects = stageSubjects.filter(subject => !Array.isArray(allowedSubjects) || allowedSubjects.includes(subject));
  const stageFilter = stage === 'junior' ? " AND COALESCE(manual_node_id,'') LIKE 'junior_%'" : stage === 'senior'
    ? " AND COALESCE(manual_node_id,'') NOT LIKE 'junior_%'" : '';
  const bankSubjects = `subject_key IN (SELECT value FROM json_each(?))${stageFilter}`;
  const subjectsJson = JSON.stringify(subjects);
  const items = [];
  let bankCount = 0;
  let subjectCount = 0;

  if (db) {
    const params = [subjectsJson, ...(sk === 'all' ? [] : [sk]), safeLimit, start];
    const [res, sizes] = await Promise.all([
      db.prepare(`SELECT item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, manual_node_id
        FROM art_recitation_bank WHERE ${bankSubjects}${sk === 'all' ? '' : ' AND subject_key = ?'}
        ORDER BY priority_weight DESC, item_id ASC LIMIT ? OFFSET ?`).bind(...params).all(),
      db.prepare(`SELECT subject_key, COUNT(*) AS size FROM art_recitation_bank WHERE ${bankSubjects} GROUP BY subject_key`).bind(subjectsJson).all()
    ]);
    bankCount = sizes.results.reduce((count, row) => count + Number(row.size), 0);
    subjectCount = sk === 'all' ? bankCount : Number(sizes.results.find(row => row.subject_key === sk)?.size || 0);

    for (const r of await withExplicitRecitationFields(db,res?.results || [])) {
      const enriched = enrichAndOrderRecitationEntry({
        itemId: r.item_id,
        subjectKey: r.subject_key,
        category: r.category,
        title: r.title,
        promptText: r.prompt_text,
        contentText: r.content_text,
        memoryTip: r.memory_tip,
        manualNodeId: r.manual_node_id
      }, items.length);
      const cloze = getPresetRecitation(r) || buildClozeForRecitationItem(enriched);
      items.push({
        itemId: r.item_id,
        subjectKey: r.subject_key,
        subjectLabel: RECITATION_SECTION_META[r.subject_key]?.shortLabel || SUBJECT_LABELS[r.subject_key] || r.subject_key,
        category: r.category,
        title: r.title,
        memoryTip: r.memory_tip || '',
        contentText: sanitizeBrokenLatexText(r.content_text, { mode: 'display' }),
        clozeText: sanitizeBrokenLatexText(cloze.clozeText || r.content_text, { mode: 'cloze' }),
        nodeId: r.manual_node_id || '',
        clozeAnswers: cloze.answers || []
      });
    }
  }

  return {
    ok: true,
    isMember: Boolean(isMember),
    previewLimited: !isMember,
    bankCount,
    subjectCount,
    offset: start,
    hasMore: Boolean(isMember && start + items.length < subjectCount),
    subjects: subjects.map(k => ({
      key: k,
      label: RECITATION_SECTION_META[k]?.shortLabel || SUBJECT_LABELS[k]
    })),
    items
  };
}
