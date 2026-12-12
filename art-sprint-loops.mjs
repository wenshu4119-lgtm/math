// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 艺考生冲刺系统 · 三步面授二次消灯 + 第二闭环（双轨背诵与次日核验） + 第三闭环（进度匹配阶段模考与预期分诊断）

import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import { findManualNodeById } from './manual-catalog.mjs';
import { accuracyLight } from './src/accuracy-light.mjs';
import { checkIndependentArt, recheckIndependent, withBookingWindow } from './src/lesson-reservations.mjs';
import { isArtSprintQuestionUsable } from './question-quality-gate.mjs';
import { wrongQuestionForReview } from './src/art-mock-data.mjs';
import { gaokaoWeeklyWrongQuestion } from './src/art-gaokao-weekly-review.mjs';
import {
  demoteNodesToRedInD1,
  getStubbornLockedNodeMap,
  clearLightNodesInD1,
  getProfileLightSummary
} from './art-light-table.mjs';
import {
  RECITATION_SECTION_ORDER,
  enrichAndOrderRecitationEntry,
  groupFlatRecitationItemsIntoSections,
  assembleFiveSubjectRecitationPack
} from './art-recitation-pack.mjs';
import {
  SUBJECT_LABELS,
  SUBJECT_MAX_SCORES,
  ART_TIER_CONFIG,
  addDaysIso,
  defaultTodayShanghaiIso,
  classifyArtBaselineTier,
  buildExamStrategyFromMastery,
  serializeExamStrategy,
  computeCatalogProgress,
  computeDailyVolumeTargets,
  computeDailyTimeSummary,
  validateAndNormalizeCustomLessons,
  buildCustomFullTimeScheduleRows,
  scheduleOfflineLessons,
  loadQuestionPoolsForSubjects,
  assignQuestionsToCalendar,
  computeHardWorkloadBudget,
  hydrateTaskQuestions,
  extractMathDiagramSvg,
  computeProjectedScoreRange,
  recalculateProfileMetrics,
  safeParseJsonArray,
  safeParseJsonObj,
  formatArtProfileRow,
  formatArtTaskRow
} from './art-sprint-engine.mjs';

// ==================== 1. 三步闭环：面授备课视图 + 讲后二次靶向消灯 ====================

export async function getTeacherPrepQueue(db, profileId) {
  const res = await db.prepare(
    `SELECT * FROM art_daily_tasks
     WHERE profile_id = ?
       AND (red_light_triggered = 1 OR teacher_prep_status IN ('pending_lecture', 'lectured', 'reclear_passed'))
     ORDER BY CASE WHEN teacher_prep_status = 'pending_lecture' THEN 0 WHEN teacher_prep_status = 'lectured' THEN 1 ELSE 2 END,
              day_index DESC
     LIMIT 30`
  ).bind(profileId).all().catch(() => ({ results: [] }));

  const tasks = (res?.results || []).map(formatArtTaskRow);
  const items = [];
  for (const t of tasks) {
    const [missedQuestions, reclearQuestions] = await Promise.all([
      hydrateTaskQuestions(db, t.wrongQIds || [], t.coreMotherQIds || []),
      hydrateTaskQuestions(db, t.reclearQuestionIds || [], [])
    ]);
    const viewedLog = safeParseJsonObj(t.taskPacket?.viewedStudyLog);
    items.push({
      task: t,
      missedQuestions,
      reclearQuestions,
      viewedStudyQIds: Object.keys(viewedLog)
    });
  }

  const failedRecitRes = await db.prepare(
    `SELECT * FROM art_recitation_logs
     WHERE profile_id = ? AND is_red_light = 1 AND verify_status = 'pending'
     ORDER BY created_at DESC LIMIT 20`
  ).bind(profileId).all().catch(() => ({ results: [] }));

  return {
    items,
    redRecitations: failedRecitRes?.results || []
  };
}

export async function markTaskLecturedAndDispatchReclear(db, { taskRow, profileRow, todayDate = '' } = {}) {
  const today = todayDate || defaultTodayShanghaiIso();
  const wrongQIds = safeParseJsonArray(taskRow.wrong_q_ids_json);
  const existingTaskQIds = safeParseJsonArray(taskRow.question_ids_json);
  const wrongQuestions = await hydrateTaskQuestions(db, wrongQIds, safeParseJsonArray(taskRow.core_mother_q_ids_json));

  const excludeSet = new Set([...existingTaskQIds, ...wrongQIds]);
  const weakNodes = [];
  const weakSubj = new Set();
  for (const q of wrongQuestions) {
    if (q.subjectKey) weakSubj.add(q.subjectKey);
    if (q.manualNodeId && !weakNodes.includes(q.manualNodeId)) weakNodes.push(q.manualNodeId);
  }
  if (!weakSubj.size) {
    for (const sk of safeParseJsonArray(taskRow.subject_keys_json)) weakSubj.add(sk);
  }

  // 从同一薄弱考点节点抽调 1~2 道同型变式巩固题（绝不抽刚做错的原题）
  const reclearIds = [];
  if (weakNodes.length) {
    const ph = weakNodes.map(() => '?').join(',');
    const candRes = await db.prepare(
      `SELECT q_id FROM question_bank
       WHERE stage = 'senior' AND manual_node_id IN (${ph})
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       ORDER BY CASE WHEN difficulty = '中等' THEN 0 WHEN difficulty = '基础' THEN 1 ELSE 2 END, q_id
       LIMIT 14`
    ).bind(...weakNodes).all().catch(() => ({ results: [] }));
    for (const r of (candRes?.results || [])) {
      if (!excludeSet.has(r.q_id) && reclearIds.length < 2) {
        reclearIds.push(r.q_id);
        excludeSet.add(r.q_id);
      }
    }
  }

  // 若节点同型题不足 2 道，从同失分学科补充 1~2 道基础/中档巩固题
  if (reclearIds.length < 2 && weakSubj.size) {
    const subArr = [...weakSubj];
    const ph = subArr.map(() => '?').join(',');
    const candRes = await db.prepare(
      `SELECT q_id FROM question_bank
       WHERE stage = 'senior' AND subject_key IN (${ph})
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       ORDER BY CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END, q_id
       LIMIT 14`
    ).bind(...subArr).all().catch(() => ({ results: [] }));
    for (const r of (candRes?.results || [])) {
      if (!excludeSet.has(r.q_id) && reclearIds.length < 2) {
        reclearIds.push(r.q_id);
        excludeSet.add(r.q_id);
      }
    }
  }

  // 同步派生 1~2 条对应必背条目到当晚/今日错题衍生背诵队列
  const addedRecits = await deriveErrorRecitationForWrongQuestions(db, {
    profileId: profileRow.profile_id,
    wrongQuestions,
    assignedDate: today,
    limit: 2
  });

  // 如果题库无额外非背诵卡（例如全是语文微练），兜底补充一条对应科目 recit: 变式练习
  if (!reclearIds.length && addedRecits.length) {
    reclearIds.push(`recit:${addedRecits[0].item_id}`);
  }

  await db.prepare(
    `UPDATE art_daily_tasks
     SET teacher_prep_status = 'lectured',
         lectured_at = datetime('now'),
         reclear_question_ids_json = ?,
         reclear_wrong_q_ids_json = '[]',
         reclear_passed = 0,
         updated_at = datetime('now')
     WHERE task_id = ?`
  ).bind(JSON.stringify(reclearIds), taskRow.task_id).run();

  const [updatedRow, reclearQuestions] = await Promise.all([
    db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskRow.task_id).first(),
    hydrateTaskQuestions(db, reclearIds, [])
  ]);

  return {
    task: formatArtTaskRow(updatedRow),
    reclearQuestions,
    addedRecitations: addedRecits
  };
}

export async function gradeReclearTask(db, { taskRow, wrongQIds = [] } = {}) {
  const reclearIds = safeParseJsonArray(taskRow.reclear_question_ids_json);
  const validSet = new Set(reclearIds);
  const cleanWrong = [...new Set((wrongQIds || []).map(String).filter(id => validSet.has(id)))];
  const passed = reclearIds.length > 0 && cleanWrong.length === 0;

  if (passed) {
    await db.prepare(
      `UPDATE art_daily_tasks
       SET reclear_wrong_q_ids_json = '[]',
           reclear_passed = 1,
           reclear_passed_at = datetime('now'),
           teacher_prep_status = 'reclear_passed',
           updated_at = datetime('now')
       WHERE task_id = ?`
    ).bind(taskRow.task_id).run();
    await recalculateProfileMetrics(db, taskRow.profile_id);
  } else {
    await db.prepare(
      `UPDATE art_daily_tasks
       SET reclear_wrong_q_ids_json = ?,
           reclear_passed = 0,
           teacher_prep_status = 'lectured',
           updated_at = datetime('now')
       WHERE task_id = ?`
    ).bind(JSON.stringify(cleanWrong), taskRow.task_id).run();
  }

  const [updatedTask, updatedProf] = await Promise.all([
    db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskRow.task_id).first(),
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(taskRow.profile_id).first()
  ]);
  return {
    passed,
    wrongQIds: cleanWrong,
    task: formatArtTaskRow(updatedTask),
    profile: updatedProf
  };
}

// ==================== 2. 第二闭环：双轨背诵清单 + 划词加入明日背诵 + 次日逐项核验 ====================

export async function deriveErrorRecitationForWrongQuestions(db, {
  profileId,
  wrongQuestions = [],
  assignedDate = '',
  limit = 3
} = {}) {
  const today = assignedDate || defaultTodayShanghaiIso();
  const tomorrow = addDaysIso(today, 1);
  if (!wrongQuestions.length) return [];

  const subjs = [...new Set(wrongQuestions.map(q => q.subjectKey).filter(s => s && s !== 'math'))];
  const nodeIds = [...new Set(wrongQuestions.map(q => q.manualNodeId).filter(Boolean))];
  const chosen = [];
  const seenItemId = new Set();

  if (nodeIds.length) {
    const ph = nodeIds.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT * FROM art_recitation_bank
       WHERE manual_node_id IN (${ph})
       ORDER BY priority_weight DESC LIMIT 8`
    ).bind(...nodeIds).all().catch(() => ({ results: [] }));
    for (const r of (res?.results || [])) {
      if (!seenItemId.has(r.item_id) && chosen.length < limit) {
        seenItemId.add(r.item_id);
        chosen.push(r);
      }
    }
  }

  if (chosen.length < limit && subjs.length) {
    const ph = subjs.map(() => '?').join(',');
    const res = await db.prepare(
      `SELECT * FROM art_recitation_bank
       WHERE subject_key IN (${ph})
       ORDER BY priority_weight DESC LIMIT 12`
    ).bind(...subjs).all().catch(() => ({ results: [] }));
    for (const r of (res?.results || [])) {
      if (!seenItemId.has(r.item_id) && chosen.length < limit) {
        seenItemId.add(r.item_id);
        chosen.push(r);
      }
    }
  }

  // 若仅有数学错题，也给配 1 条高频数学思想/语文背诵卡，或跳过（数学主走同型题补救包）
  if (!chosen.length) return [];

  const stmts = [];
  const inserted = [];
  for (const card of chosen) {
    const logId = `art_rec_${crypto.randomUUID().slice(0, 12)}`;
    const sourceQId = wrongQuestions.find(q => q.subjectKey === card.subject_key)?.qId || card.source_q_id || '';
    stmts.push(
      db.prepare(
        `INSERT INTO art_recitation_logs (
          log_id, profile_id, subject_key, item_id, track_type,
          title, content_text, source_q_id, assigned_date, verify_due_date, verify_status, is_red_light
        ) VALUES (?, ?, ?, ?, 'error_derived', ?, ?, ?, ?, ?, 'pending', 0)`
      ).bind(
        logId,
        profileId,
        card.subject_key,
        card.item_id,
        `[错题衍生] ${card.title}`,
        `${card.content_text}${card.memory_tip ? '\n💡 记忆要点：' + card.memory_tip : ''}`,
        sourceQId,
        today,
        tomorrow
      )
    );
    inserted.push({ ...card, log_id: logId, track_type: 'error_derived', assigned_date: today, verify_due_date: tomorrow });
  }
  if (stmts.length) await db.batch(stmts);
  return inserted;
}

export async function getOrSeedDailyRecitation(db, { profile, todayDate = '' } = {}) {
  const today = todayDate || defaultTodayShanghaiIso();
  const tomorrow = addDaysIso(today, 1);
  const yesterday = addDaysIso(today, -1);

  // 检查当日是否已生成常规积累轨（未生成则从 art_recitation_bank 精选 10 条多科高频卡片）
  const existingTodayReg = await db.prepare(
    `SELECT COUNT(*) AS cnt FROM art_recitation_logs
     WHERE profile_id = ? AND assigned_date = ? AND track_type = 'regular'`
  ).bind(profile.profile_id, today).first();

  if (!Number(existingTodayReg?.cnt || 0)) {
    const selectedSubj = safeParseJsonArray(profile.selected_subjects_json);
    const recitSubjs = ['cn', 'en', 'politics', 'hist', 'geo'].filter(
      s => s === 'cn' || s === 'en' || !selectedSubj.length || selectedSubj.includes(s)
    );
    const usedRes = await db.prepare(
      `SELECT item_id FROM art_recitation_logs WHERE profile_id = ? AND item_id != ''`
    ).bind(profile.profile_id).all().catch(() => ({ results: [] }));
    const usedIds = new Set((usedRes?.results || []).map(r => r.item_id));

    const picked = [];
    // 按学科均衡各抽 2 条（总计约 10 条高浓缩必背）
    for (const sk of recitSubjs) {
      const bankRes = await db.prepare(
        `SELECT * FROM art_recitation_bank
         WHERE subject_key = ?
         ORDER BY priority_weight DESC, item_id
         LIMIT 40`
      ).bind(sk).all().catch(() => ({ results: [] }));
      let added = 0;
      for (const r of (bankRes?.results || [])) {
        if (!usedIds.has(r.item_id) && added < 2) {
          picked.push(r);
          usedIds.add(r.item_id);
          added += 1;
        }
      }
    }

    if (picked.length) {
      const seedStmts = picked.map(card =>
        db.prepare(
          `INSERT INTO art_recitation_logs (
            log_id, profile_id, subject_key, item_id, track_type,
            title, content_text, source_q_id, assigned_date, verify_due_date, verify_status, is_red_light
          ) VALUES (?, ?, ?, ?, 'regular', ?, ?, ?, ?, ?, 'pending', 0)`
        ).bind(
          `art_rec_${crypto.randomUUID().slice(0, 12)}`,
          profile.profile_id,
          card.subject_key,
          card.item_id,
          card.title,
          `${card.content_text}${card.memory_tip ? '\n💡 记忆要点：' + card.memory_tip : ''}`,
          card.source_q_id || '',
          today,
          tomorrow
        )
      );
      await db.batch(seedStmts);
    }

    // 如果是招生演示样例且历史上没有昨日待核验条目，贴心预置 3 条昨日任务，方便访客直接点“已过关/未过关”体验次日核验与红灯滚入！
    if (Number(profile.is_demo) === 1) {
      const yCheck = await db.prepare(
        `SELECT COUNT(*) AS cnt FROM art_recitation_logs WHERE profile_id = ? AND verify_due_date <= ?`
      ).bind(profile.profile_id, today).first();
      if (!Number(yCheck?.cnt || 0)) {
        const demoBank = await db.prepare(
          `SELECT * FROM art_recitation_bank WHERE subject_key IN ('cn','en','politics') ORDER BY priority_weight DESC LIMIT 3`
        ).all().catch(() => ({ results: [] }));
        const demoYStmts = (demoBank?.results || []).map(card =>
          db.prepare(
            `INSERT INTO art_recitation_logs (
              log_id, profile_id, subject_key, item_id, track_type,
              title, content_text, source_q_id, assigned_date, verify_due_date, verify_status, is_red_light
            ) VALUES (?, ?, ?, ?, 'regular', ?, ?, '', ?, ?, 'pending', 0)`
          ).bind(
            `art_rec_${crypto.randomUUID().slice(0, 12)}`,
            profile.profile_id,
            card.subject_key,
            card.item_id,
            `[昨日待核验] ${card.title}`,
            `${card.content_text}${card.memory_tip ? '\n💡 点拨：' + card.memory_tip : ''}`,
            yesterday,
            today
          )
        );
        if (demoYStmts.length) await db.batch(demoYStmts);
      }
    }
  }

  const [pendingRes, todayRes, tomorrowRes, verifiedStats] = await Promise.all([
    db.prepare(
      `SELECT * FROM art_recitation_logs
       WHERE profile_id = ? AND verify_due_date <= ? AND verify_status = 'pending'
       ORDER BY is_red_light DESC, created_at ASC`
    ).bind(profile.profile_id, today).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT * FROM art_recitation_logs
       WHERE profile_id = ? AND assigned_date = ?
       ORDER BY is_red_light DESC,
                CASE track_type WHEN 'rollover_red' THEN 0 WHEN 'error_derived' THEN 1 WHEN 'user_highlight' THEN 2 ELSE 3 END,
                created_at ASC`
    ).bind(profile.profile_id, today).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT * FROM art_recitation_logs
       WHERE profile_id = ? AND assigned_date = ?
       ORDER BY created_at DESC`
    ).bind(profile.profile_id, tomorrow).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT
         SUM(CASE WHEN verify_status = 'passed' THEN 1 ELSE 0 END) AS passed_cnt,
         SUM(CASE WHEN verify_status = 'failed' THEN 1 ELSE 0 END) AS failed_cnt
       FROM art_recitation_logs WHERE profile_id = ?`
    ).bind(profile.profile_id).first().catch(() => ({ passed_cnt: 0, failed_cnt: 0 }))
  ]);

  return {
    todayDate: today,
    tomorrowDate: tomorrow,
    pendingVerifications: pendingRes?.results || [],
    todayQueue: todayRes?.results || [],
    tomorrowQueue: tomorrowRes?.results || [],
    stats: {
      passedCount: Number(verifiedStats?.passed_cnt || 0),
      failedCount: Number(verifiedStats?.failed_cnt || 0)
    }
  };
}

export async function addHighlightedRecitationItem(db, {
  profileId,
  subjectKey = 'en',
  selectedText = '',
  sourceQId = '',
  title = '',
  todayDate = ''
} = {}) {
  const cleanText = String(selectedText || '').replace(/\s+/g, ' ').trim().slice(0, 360);
  if (cleanText.length < 2) {
    throw new Error('请先用鼠标划选至少 2 个字的词汇或知识要点。');
  }
  const cleanSubj = SUBJECT_LABELS[subjectKey] ? subjectKey : 'cn';
  const today = todayDate || defaultTodayShanghaiIso();
  const tomorrow = addDaysIso(today, 1);
  const dayAfter = addDaysIso(today, 2);

  const cleanTitle = String(title || '').trim().slice(0, 60)
    || `[划词收藏·${SUBJECT_LABELS[cleanSubj]}] ${cleanText.slice(0, 22)}${cleanText.length > 22 ? '…' : ''}`;

  const logId = `art_hl_${crypto.randomUUID().slice(0, 12)}`;
  await db.prepare(
    `INSERT INTO art_recitation_logs (
      log_id, profile_id, subject_key, item_id, track_type,
      title, content_text, source_q_id, assigned_date, verify_due_date, verify_status, is_red_light
    ) VALUES (?, ?, ?, '', 'user_highlight', ?, ?, ?, ?, ?, 'pending', 0)`
  ).bind(
    logId,
    profileId,
    cleanSubj,
    cleanTitle,
    cleanText,
    String(sourceQId || '').slice(0, 96),
    tomorrow,
    dayAfter
  ).run();

  const row = await db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(logId).first();
  return row;
}

export async function verifySingleRecitationItem(db, { logId, status, todayDate = '', allowOverride = false, idempotentPass = false } = {}) {
  if (!logId || !['passed', 'failed'].includes(status)) {
    throw new Error('必须对单条背诵记录明确勾选 passed（已过关）或 failed（未过关）。');
  }
  const existing = await db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(logId).first();
  if (!existing) throw new Error('未找到该背诵核验记录。');
  if (idempotentPass && status === 'passed' && existing.verify_status !== 'pending') {
    return { status: existing.verify_status, updated: existing, rolledOverItem: null, unlockedNodeId: '' };
  }
  if (existing.verify_status !== 'pending' && !allowOverride) {
    throw new Error('该条目已完成核验，请勿重复提交。');
  }
  if (existing.verify_status === status) {
    return { status, updated: existing, rolledOverItem: null, unlockedNodeId: '' };
  }

  const today = todayDate || defaultTodayShanghaiIso();
  const tomorrow = addDaysIso(today, 1);

  if (status === 'passed') {
    const cleanup = db.prepare(
      `DELETE FROM art_recitation_logs WHERE parent_log_id = ? AND verify_status = 'pending'`
    ).bind(logId);
    if (idempotentPass) {
      const [result] = await db.batch([
        db.prepare(`UPDATE art_recitation_logs SET verify_status = 'passed', is_red_light = 0, verified_at = datetime('now')
          WHERE log_id = ? AND verify_status = 'pending'`).bind(logId),
        db.prepare(`DELETE FROM art_recitation_logs WHERE parent_log_id = ? AND verify_status = 'pending'
          AND EXISTS (SELECT 1 FROM art_recitation_logs WHERE log_id = ? AND verify_status = 'passed')`).bind(logId, logId)
      ]);
      if (!result.meta?.changes) {
        const updated = await db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(logId).first();
        return { status: updated?.verify_status, updated, rolledOverItem: null, unlockedNodeId: '' };
      }
    } else {
      await cleanup.run().catch(() => null);
      await db.prepare(
      `UPDATE art_recitation_logs
       SET verify_status = 'passed', is_red_light = 0, verified_at = datetime('now')
       WHERE log_id = ?`
      ).bind(logId).run();
    }
    const updated = await db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(logId).first();
    let unlockedNodeId = '';
    if (existing.item_id && existing.track_type === 'rollover_red') {
      const bk = await db.prepare(`SELECT manual_node_id FROM art_recitation_bank WHERE item_id = ?`).bind(existing.item_id).first().catch(() => null);
      if (bk?.manual_node_id) {
        const lkMap = await getStubbornLockedNodeMap(db, existing.profile_id).catch(() => new Map());
        if (!lkMap.has(bk.manual_node_id)) {
          const pRow = await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(existing.profile_id).first().catch(() => null);
          if (pRow) {
            await clearLightNodesInD1(db, {
              profileRow: pRow,
              nodeIds: [bk.manual_node_id],
              variantPassed: true,
              recitationPassed: true,
              clearedDate: today
            }).catch(() => null);
            unlockedNodeId = bk.manual_node_id;
          }
        }
      }
    }
    return { status: 'passed', updated, rolledOverItem: null, unlockedNodeId };
  }

  // 未过关：原条目亮红灯，立即生成红灯顺延项滚入今日补充背诵队列，并锁定关联考点为红灯
  await db.prepare(
    `UPDATE art_recitation_logs
     SET verify_status = 'failed', is_red_light = 1, verified_at = datetime('now')
     WHERE log_id = ?`
  ).bind(logId).run();

  const newLogId = `art_roll_${crypto.randomUUID().slice(0, 12)}`;
  const nextRollCount = Number(existing.rollover_count || 0) + 1;
  const rollTitle = existing.title.startsWith('[红灯复背')
    ? existing.title.replace(/^\[红灯复背×\d+\]\s*/, `[红灯复背×${nextRollCount}] `)
    : `[红灯复背×${nextRollCount}] ${existing.title.replace(/^\[昨日待核验\]\s*/, '')}`;

  const existingRoll = await db.prepare(
    `SELECT * FROM art_recitation_logs WHERE parent_log_id = ? AND verify_status = 'pending' LIMIT 1`
  ).bind(existing.log_id).first().catch(() => null);

  if (!existingRoll) {
    await db.prepare(
      `INSERT INTO art_recitation_logs (
        log_id, profile_id, subject_key, item_id, track_type,
        title, content_text, source_q_id, assigned_date, verify_due_date,
        verify_status, is_red_light, rollover_count, parent_log_id
      ) VALUES (?, ?, ?, ?, 'rollover_red', ?, ?, ?, ?, ?, 'pending', 1, ?, ?)`
    ).bind(
      newLogId,
      existing.profile_id,
      existing.subject_key,
      existing.item_id || '',
      rollTitle.slice(0, 90),
      existing.content_text,
      existing.source_q_id || '',
      today,
      tomorrow,
      nextRollCount,
      existing.log_id
    ).run();
  }

  const [updated, rolledOverItem, bkRow, pRow] = await Promise.all([
    db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(logId).first(),
    existingRoll
      ? Promise.resolve(existingRoll)
      : db.prepare(`SELECT * FROM art_recitation_logs WHERE log_id = ?`).bind(newLogId).first(),
    existing.item_id
      ? db.prepare(`SELECT manual_node_id FROM art_recitation_bank WHERE item_id = ?`).bind(existing.item_id).first().catch(() => null)
      : Promise.resolve(null),
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(existing.profile_id).first().catch(() => null)
  ]);

  if (pRow) {
    if (bkRow?.manual_node_id) {
      await demoteNodesToRedInD1(db, {
        profileRow: pRow,
        nodeIds: [bkRow.manual_node_id],
        reasonLabel: '重点攻克（背诵红灯锁定）'
      }).catch(() => null);
    }
    await applyNextStageHandoffInD1(db, { profileRow: pRow, todayDate: today }).catch(() => null);
  }

  return { status: 'failed', updated, rolledOverItem };
}

// ==================== 3. 第三闭环：进度匹配阶段模考 + 预期分诊断报告 + 市面模拟卷模式 ====================

export async function listStageMocks(db, profileId) {
  const res = await db.prepare(
    `SELECT * FROM art_mock_exams WHERE profile_id = ? ORDER BY scheduled_date DESC, created_at DESC LIMIT 30`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  return (res?.results || []).map(formatMockRow);
}

export async function generateStageMockExam(db, { profile, mockTask, subjectScope = 'all' } = {}) {
  const allTasksRes = await db.prepare(
    `SELECT day_index, task_kind, subject_keys_json, planned_nodes_json, status
     FROM art_daily_tasks
     WHERE profile_id = ? AND task_kind IN ('study', 'remedy')
     ORDER BY day_index ASC`
  ).bind(profile.profile_id).all().catch(() => ({ results: [] }));
  const allStudyTasks = allTasksRes?.results || [];

  const targetDayIdx = Number(mockTask?.day_index || 9999);
  const allCatalogPlannedNodes = new Set();
  const completedUpToYesterdayNodes = new Set();

  for (const t of allStudyTasks) {
    const nodes = safeParseJsonArray(t.planned_nodes_json);
    for (const n of nodes) allCatalogPlannedNodes.add(n);
    if (Number(t.day_index) < targetDayIdx) {
      for (const n of nodes) completedUpToYesterdayNodes.add(n);
    }
  }

  // 若暂无前置节点（极罕见边界），退回昨日任务内各科，但绝不引入 day_index >= targetDayIdx 的未来节点
  const nodeIds = [...completedUpToYesterdayNodes];
  const selectedSubj = safeParseJsonArray(profile.selected_subjects_json);
  const scopeSubjects = subjectScope && subjectScope !== 'all' && SUBJECT_LABELS[subjectScope]
    ? [subjectScope]
    : (selectedSubj.length ? selectedSubj : ['cn', 'math', 'en', 'politics', 'hist', 'geo']);

  const pickedQuestions = [];
  const pickedSet = new Set();
  const targetTotalQ = scopeSubjects.length === 1 ? 10 : 18;

  if (nodeIds.length) {
    // The production import added points. Older local banks can still build stage exams.
    const columns = await db.prepare(`PRAGMA table_info(question_bank)`).all();
    const points = columns.results?.some(column => column.name === 'points') ? 'points' : 'NULL';
    const nodePh = nodeIds.slice(0, 80).map(() => '?').join(',');
    const subjPh = scopeSubjects.map(() => '?').join(',');
    const qRes = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, difficulty, question_type, ${points} AS points
       FROM question_bank
       WHERE stage = 'senior' AND manual_node_id IN (${nodePh}) AND subject_key IN (${subjPh})
         AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
       ORDER BY CASE WHEN ${points} > 0 THEN 0
                     WHEN subject_key = 'math' AND length(COALESCE(math_study_json,'')) > 100 THEN 1 ELSE 2 END,
                q_id
       LIMIT 120`
    ).bind(...nodeIds.slice(0, 80), ...scopeSubjects).all().catch(() => ({ results: [] }));

    // 各科均衡抽题
    const bySubj = new Map();
    for (const s of scopeSubjects) bySubj.set(s, []);
    for (const r of (qRes?.results || [])) {
      if (bySubj.has(r.subject_key)) bySubj.get(r.subject_key).push(r);
    }
    const perSubj = Math.max(1, Math.ceil(targetTotalQ / scopeSubjects.length));
    for (const s of scopeSubjects) {
      for (const r of (bySubj.get(s) || []).slice(0, perSubj)) {
        if (!pickedSet.has(r.q_id) && pickedQuestions.length < targetTotalQ) {
          pickedSet.add(r.q_id);
          pickedQuestions.push(r);
        }
      }
    }
  }

  // 对纯语文阶段测或仅含微练节点的科目，从 art_recitation_bank 补足默写题（严格标明微练分值）
  if (pickedQuestions.length < Math.min(8, targetTotalQ) && scopeSubjects.includes('cn')) {
    const recRes = await db.prepare(
      `SELECT item_id, subject_key, category, difficulty_tier, manual_node_id
       FROM art_recitation_bank WHERE subject_key = 'cn' ORDER BY priority_weight DESC LIMIT 6`
    ).all().catch(() => ({ results: [] }));
    for (const r of (recRes?.results || [])) {
      const fullId = `recit:${r.item_id}`;
      if (!pickedSet.has(fullId) && pickedQuestions.length < targetTotalQ) {
        pickedSet.add(fullId);
        pickedQuestions.push({ q_id: fullId, subject_key: 'cn', manual_node_id: r.manual_node_id || '', difficulty: r.difficulty_tier || '基础', question_type: r.category });
      }
    }
  }

  const hydrated = await hydrateTaskQuestions(db, pickedQuestions.map(p => p.q_id), []);
  const storedPoints = new Map(pickedQuestions.map(question => [question.q_id, Number(question.points)]));
  const hasStoredPoints = hydrated.some(question => storedPoints.get(question.qId) > 0);
  const perScore = hydrated.length ? Number((100 / hydrated.length).toFixed(1)) : 10;
  let scoreSum = 0;
  const paperQuestions = hydrated.map((q, idx) => {
    const stored = storedPoints.get(q.qId);
    const pts = Number.isFinite(stored) && stored > 0 ? stored :
      (!hasStoredPoints && idx === hydrated.length - 1 ? Number((100 - scoreSum).toFixed(1)) : perScore);
    scoreSum = Number((scoreSum + pts).toFixed(1));
    return { ...q, maxScore: pts, no: idx + 1 };
  });

  const existingMocksRes = await db.prepare(
    `SELECT COUNT(*) AS cnt FROM art_mock_exams WHERE profile_id = ? AND exam_mode = 'stage_internal'`
  ).bind(profile.profile_id).first().catch(() => ({ cnt: 0 }));
  const stageNum = Number(existingMocksRes?.cnt || 0) + 1;
  const mockId = `art_mock_${crypto.randomUUID().slice(0, 12)}`;
  const scopeLabel = scopeSubjects.length === 1 ? (SUBJECT_LABELS[scopeSubjects[0]] || scopeSubjects[0]) : '全科综合';
  const examTitle = `第 ${stageNum} 期阶段全真模考 · ${scopeLabel}（Day ${mockTask?.day_index || '--'}）`;

  const snapshotPayload = {
    completedNodes: nodeIds,
    completedCount: nodeIds.length,
    totalPlannedNodes: Math.max(nodeIds.length, allCatalogPlannedNodes.size),
    remainingNodes: [...allCatalogPlannedNodes].filter(n => !completedUpToYesterdayNodes.has(n)).slice(0, 60)
  };

  await db.prepare(
    `INSERT INTO art_mock_exams (
      mock_id, profile_id, exam_mode, exam_title, subject_scope, scheduled_date, stage_number,
      completed_nodes_snapshot_json, questions_json, max_total_score, status
    ) VALUES (?, ?, 'stage_internal', ?, ?, ?, ?, ?, ?, ?, 'scheduled')`
  ).bind(
    mockId,
    profile.profile_id,
    examTitle,
    subjectScope || 'all',
    mockTask?.task_date || defaultTodayShanghaiIso(),
    stageNum,
    JSON.stringify(snapshotPayload),
    JSON.stringify(paperQuestions),
    scoreSum
  ).run();

  const row = await db.prepare(`SELECT * FROM art_mock_exams WHERE mock_id = ?`).bind(mockId).first();
  return formatMockRow(row);
}

export async function gradeStageMockExam(db, { mockRow, profile, grading = [] } = {}) {
  const paperQuestions = safeParseJsonArray(mockRow.questions_json);
  const snapshot = safeParseJsonObj(mockRow.completed_nodes_snapshot_json);
  const wrongSet = new Set(Array.isArray(grading) ? grading.map(g => (typeof g === 'string' ? g : (g.correct ? '' : g.qId))).filter(Boolean) : []);
  const customScoreMap = new Map();
  if (Array.isArray(grading)) {
    for (const g of grading) {
      if (g && typeof g === 'object' && g.qId && g.scoreObtained !== undefined) {
        const score = Number(g.scoreObtained);
        if (Number.isFinite(score)) customScoreMap.set(g.qId, score);
      }
    }
  }

  let totalObtained = 0;
  let maxTotal = 0;
  const bySubject = {};
  const missedNodes = [];

  for (const q of paperQuestions) {
    const qMax = Number(q.maxScore || 10);
    maxTotal += qMax;
    let qGot = customScoreMap.has(q.qId)
      ? Math.max(0, Math.min(qMax, customScoreMap.get(q.qId)))
      : (wrongSet.has(q.qId) ? 0 : qMax);
    totalObtained += qGot;

    const sk = q.subjectKey || 'cn';
    if (!bySubject[sk]) {
      bySubject[sk] = { subjectKey: sk, subjectLabel: SUBJECT_LABELS[sk] || sk, obtained: 0, max: 0, count: 0, wrongCount: 0 };
    }
    bySubject[sk].obtained += qGot;
    bySubject[sk].max += qMax;
    bySubject[sk].count += 1;
    if (qGot < qMax * 0.6) {
      bySubject[sk].wrongCount += 1;
      if (q.manualNodeId) {
        const node = findManualNodeById(q.manualNodeId);
        missedNodes.push({
          nodeId: q.manualNodeId,
          subjectKey: sk,
          subjectLabel: SUBJECT_LABELS[sk] || sk,
          title: node ? `${node.chapterTitle ? node.chapterTitle + ' · ' : ''}${node.title}` : (q.manualNodeTitle || q.manualNodeId)
        });
      }
    }
  }

  const subjectScores = Object.values(bySubject).map(s => {
    const light = accuracyLight(s.obtained, s.max);
    return {
      ...s,
      light,
      ratePct: s.max > 0 ? Number((100 * s.obtained / s.max).toFixed(2)) : null,
      isRedZone: light === 'red'
    };
  });

  if (!maxTotal) throw Object.assign(new Error('本卷没有可评分的题目，不能生成成绩。'), { status: 400 });
  const overallRate = totalObtained / maxTotal;
  const base = Number(profile.baseline_total_score || 320);
  const curTarget = Number(profile.current_target_score || 400);
  const progressRatio = Math.max(0.2, Math.min(1, Number(snapshot.completedCount || 1) / Math.max(1, Number(snapshot.totalPlannedNodes || 10))));
  const trendScore = Math.round(base + (curTarget - base) * Math.min(1.08, Math.max(0.2, overallRate * (0.45 + 0.55 * progressRatio) / 0.72)));
  const predictedLow = Math.max(Math.round(base), trendScore - 10);
  const predictedHigh = Math.min(735, Math.max(predictedLow + 14, trendScore + 12));

  const completedCount = Number(snapshot.completedCount || 0);
  const totalNodes = Math.max(completedCount, Number(snapshot.totalPlannedNodes || 1));
  const knowledgeProgressPct = Number(((completedCount / totalNodes) * 100).toFixed(1));
  const remainingNodes = (snapshot.remainingNodes || []).slice(0, 20).map(nid => {
    const n = findManualNodeById(nid);
    return {
      nodeId: nid,
      subjectLabel: n?.subjectLabel || '',
      title: n ? `${n.chapterTitle ? n.chapterTitle + ' · ' : ''}${n.title}` : nid
    };
  });

  const diagnosticReport = {
    examTitle: mockRow.exam_title,
    overallRatePct: Number((overallRate * 100).toFixed(1)),
    knowledgeProgressPct,
    completedNodesCount: completedCount,
    totalPlannedNodesCount: totalNodes,
    remainingNodesCount: Math.max(0, totalNodes - completedCount),
    remainingNodesSample: remainingNodes,
    subjectScores,
    redZones: subjectScores.filter(s => s.isRedZone),
    missedNodes,
    predictedScoreLow: predictedLow,
    predictedScoreHigh: predictedHigh,
    conclusion: `已完成全部规划考点的 ${knowledgeProgressPct}%（剩余 ${Math.max(0, totalNodes - completedCount)} 个节点）。本次阶段卷得分率 ${(overallRate * 100).toFixed(1)}%，按当前斜率推算高考最终预期总分区间为 ${predictedLow} ~ ${predictedHigh} 分。`
  };

  await db.prepare(
    `UPDATE art_mock_exams
     SET grading_json = ?,
         total_score = ?,
         max_total_score = ?,
         subject_scores_json = ?,
         diagnostic_report_json = ?,
         predicted_score_low = ?,
         predicted_score_high = ?,
         status = 'graded',
         graded_at = datetime('now'),
         updated_at = datetime('now')
     WHERE mock_id = ?`
  ).bind(
    JSON.stringify(grading),
    Number(totalObtained.toFixed(1)),
    Number(maxTotal.toFixed(1)),
    JSON.stringify(subjectScores),
    JSON.stringify(diagnosticReport),
    predictedLow,
    predictedHigh,
    mockRow.mock_id
  ).run();

  await db.prepare(
    `UPDATE art_student_profiles
     SET projected_score_low = ?, projected_score_high = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(predictedLow, predictedHigh, profile.profile_id).run();

  const [updatedMock, updatedProf] = await Promise.all([
    db.prepare(`SELECT * FROM art_mock_exams WHERE mock_id = ?`).bind(mockRow.mock_id).first(),
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profile.profile_id).first()
  ]);

  return { mockExam: formatMockRow(updatedMock), profile: updatedProf };
}

export async function recordExternalMockPaper(db, {
  profile,
  examTitle = '市面模拟卷 / 校内联考实战',
  examDate = '',
  subjectScores = {},
  notes = ''
} = {}) {
  const cleanDate = examDate || defaultTodayShanghaiIso();
  const entries = [];
  let sumObtained = 0;
  let sumMax = 0;

  for (const [sk, rawVal] of Object.entries(subjectScores || {})) {
    if (!SUBJECT_LABELS[sk]) continue;
    const cap = rawVal && typeof rawVal === 'object' ? Number(rawVal.maxScore) : 0;
    const maxS = Number.isFinite(cap) && cap > 0 ? Math.min(750, cap) : (SUBJECT_MAX_SCORES[sk] || 100);
    const score = rawVal && typeof rawVal === 'object' ? rawVal.score : rawVal;
    if (score == null || String(score).trim() === '' || !Number.isFinite(Number(score))) continue;
    const val = Math.max(0, Math.min(maxS, Number(score) || 0));
    sumObtained += val;
    sumMax += maxS;
    const rate = val / maxS;
    const light = accuracyLight(val, maxS);
    entries.push({
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk],
      obtained: val,
      max: maxS,
      light,
      ratePct: Number((rate * 100).toFixed(2)),
      isRedZone: light === 'red'
    });
  }

  if (!entries.length) {
    throw new Error('请至少录入 1 科外部试卷实战得分。');
  }

  // 若只录了部分科，按 750 总分等比推算并结合原摸底基础修正波动区间
  const normalized750 = sumMax > 0 ? Math.round((sumObtained / sumMax) * 750) : Math.round(sumObtained);
  const predictedLow = Math.max(150, normalized750 - 12);
  const predictedHigh = Math.min(735, normalized750 + 14);
  const mockId = `art_ext_${crypto.randomUUID().slice(0, 12)}`;

  const diagnosticReport = {
    examTitle,
    examMode: 'external_paper',
    overallRatePct: Number(((sumObtained / Math.max(1, sumMax)) * 100).toFixed(1)),
    knowledgeProgressPct: Number(profile.progress_pct || 100),
    subjectScores: entries,
    redZones: entries.filter(e => e.isRedZone),
    notes: String(notes || '').slice(0, 240),
    predictedScoreLow: predictedLow,
    predictedScoreHigh: predictedHigh,
    conclusion: `【实战模拟卷分析】本套《${examTitle}》实考汇总 ${sumObtained}/${sumMax} 分，结合近阶段考风与得分结构，动态更新高考最终预期区间为 ${predictedLow} ~ ${predictedHigh} 分。`
  };

  await db.prepare(
    `INSERT INTO art_mock_exams (
      mock_id, profile_id, exam_mode, exam_title, subject_scope, scheduled_date, stage_number,
      completed_nodes_snapshot_json, questions_json, grading_json,
      total_score, max_total_score, subject_scores_json, diagnostic_report_json,
      predicted_score_low, predicted_score_high, status, graded_at
    ) VALUES (?, ?, 'external_paper', ?, 'all', ?, 99, '{}', '[]', '[]', ?, ?, ?, ?, ?, ?, 'graded', datetime('now'))`
  ).bind(
    mockId,
    profile.profile_id,
    String(examTitle).slice(0, 80),
    cleanDate,
    Number(sumObtained.toFixed(1)),
    sumMax,
    JSON.stringify(entries),
    JSON.stringify(diagnosticReport),
    predictedLow,
    predictedHigh
  ).run();

  await db.prepare(
    `UPDATE art_student_profiles
     SET projected_score_low = ?, projected_score_high = ?, phase_mode = 'external_mock', updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(predictedLow, predictedHigh, profile.profile_id).run();

  const [savedRow, updatedProf] = await Promise.all([
    db.prepare(`SELECT * FROM art_mock_exams WHERE mock_id = ?`).bind(mockId).first(),
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profile.profile_id).first()
  ]);
  return { mockExam: formatMockRow(savedRow), profile: updatedProf };
}

export function formatMockRow(row) {
  if (!row) return null;
  return {
    mockId: row.mock_id,
    profileId: row.profile_id,
    examMode: row.exam_mode || 'stage_internal',
    examTitle: row.exam_title,
    subjectScope: row.subject_scope || 'all',
    scheduledDate: row.scheduled_date,
    stageNumber: Number(row.stage_number || 1),
    completedNodesSnapshot: safeParseJsonObj(row.completed_nodes_snapshot_json),
    questions: safeParseJsonArray(row.questions_json),
    grading: safeParseJsonArray(row.grading_json),
    totalScore: Number(row.total_score || 0),
    maxTotalScore: Number(row.max_total_score ?? 100),
    subjectScores: safeParseJsonArray(row.subject_scores_json),
    diagnosticReport: safeParseJsonObj(row.diagnostic_report_json),
    predictedScoreLow: row.predicted_score_low !== null ? Number(row.predicted_score_low) : null,
    predictedScoreHigh: row.predicted_score_high !== null ? Number(row.predicted_score_high) : null,
    status: row.status || 'scheduled',
    gradedAt: row.graded_at || null
  };
}

// ==================== 4. 考点掌握度定级联动 & 执行中动态增减课次重排引擎 ====================

export async function loadPassedRecitationNodeIds(db, profileId) {
  if (!db || !profileId) return [];
  const res = await db.prepare(
    `SELECT DISTINCT b.manual_node_id
     FROM art_recitation_logs l
     JOIN art_recitation_bank b ON l.item_id = b.item_id
     WHERE l.profile_id = ? AND l.verify_status = 'passed' AND b.manual_node_id != ''`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  return (res?.results || []).map(r => r.manual_node_id).filter(Boolean);
}

function isTaskLockedForReschedule(task, cutoffDate) {
  const status = task?.status || 'pending';
  const taskDate = task?.taskDate || task?.task_date || '';
  if (status === 'graded' || status === 'red_light_pending') return true;
  if (cutoffDate && taskDate && taskDate <= cutoffDate) return true;
  return false;
}

export function computeLessonInventory(tasks = [], comboSubjects = [], cutoffDate = '') {
  const safeCutoff = cutoffDate || defaultTodayShanghaiIso();
  const cleanSubj = [...new Set((comboSubjects || []).filter(k => SUBJECT_LABELS[k]))];
  const completedBySubj = {};
  const remainingBySubj = {};
  for (const s of cleanSubj) {
    completedBySubj[s] = 0;
    remainingBySubj[s] = 0;
  }

  let remainingStudyDaysCount = 0;
  for (const t of (tasks || [])) {
    const kind = t.taskKind || t.task_kind || 'study';
    if (kind !== 'study') continue;
    const locked = isTaskLockedForReschedule(t, safeCutoff);
    if (!locked) remainingStudyDaysCount += 1;

    const lessons = Array.isArray(t.offlineLessons)
      ? t.offlineLessons
      : safeParseJsonArray(t.offline_lessons_json);
    for (const l of lessons) {
      const sk = l?.subjectKey;
      if (!sk || !SUBJECT_LABELS[sk]) continue;
      if (completedBySubj[sk] === undefined) {
        completedBySubj[sk] = 0;
        remainingBySubj[sk] = 0;
        if (!cleanSubj.includes(sk)) cleanSubj.push(sk);
      }
      if (locked) completedBySubj[sk] += 1;
      else remainingBySubj[sk] += 1;
    }
  }

  let totalCompletedLessons = 0;
  let totalRemainingLessons = 0;
  const subjects = cleanSubj.map(sk => {
    const completedLessons = completedBySubj[sk] || 0;
    const remainingLessons = remainingBySubj[sk] || 0;
    totalCompletedLessons += completedLessons;
    totalRemainingLessons += remainingLessons;
    return {
      subjectKey: sk,
      subjectLabel: SUBJECT_LABELS[sk] || sk,
      completedLessons,
      remainingLessons,
      totalLessons: completedLessons + remainingLessons,
      maxRemaining: remainingStudyDaysCount
    };
  });

  const maxTotalRemaining = remainingStudyDaysCount * Math.min(3, Math.max(1, cleanSubj.length));

  return {
    cutoffDate: safeCutoff,
    remainingStudyDaysCount,
    totalCompletedLessons,
    totalRemainingLessons,
    totalScheduledLessons: totalCompletedLessons + totalRemainingLessons,
    maxTotalRemaining,
    subjects
  };
}

function buildBudgetInputsFromTasks(allRows = []) {
  const out = [];
  const lessonsBySubject = {};
  let totalOffline = 0;
  for (const r of allRows) {
    const kind = r.task_kind || 'study';
    const lessons = safeParseJsonArray(r.offline_lessons_json);
    for (const l of lessons) {
      totalOffline += 1;
      if (l?.subjectKey) {
        lessonsBySubject[l.subjectKey] = (lessonsBySubject[l.subjectKey] || 0) + 1;
      }
    }
    const sched = safeParseJsonArray(r.daily_schedule_json);
    const hasRecitDetail = sched.some(x => x.category === 'recitation');
    out.push({
      taskDate: r.task_date,
      taskKind: kind,
      offlineLessons: lessons,
      totalQuestions: Number(r.total_questions || 0),
      recitationTargetCount: hasRecitDetail ? 35 : 30,
      saturationPct: Number(r.saturation_pct ?? 92.5)
    });
  }
  return { budgetDays: out, lessonsBySubject, totalOffline };
}

export async function saveProfileNodeMastery(db, {
  profileRow,
  nodeMastery = {},
  reallocateFutureTasks = true,
  cutoffDate = ''
} = {}) {
  const safeCutoff = cutoffDate || defaultTodayShanghaiIso();
  const tierConfig = ART_TIER_CONFIG[profileRow.baseline_tier] || classifyArtBaselineTier(profileRow.baseline_total_score);
  const selectedSubjects = safeParseJsonArray(profileRow.selected_subjects_json);
  const comboSubjects = selectedSubjects.length ? selectedSubjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];

  const masteryStrategy = buildExamStrategyFromMastery({
    comboSubjects,
    nodeMastery,
    baselineTier: tierConfig.tier,
    targetTotalScore: profileRow.current_target_score
  });
  const serializedStrategy = serializeExamStrategy(masteryStrategy);

  await db.prepare(
    `UPDATE art_student_profiles
     SET node_mastery_json = ?, exam_strategy_json = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(
    JSON.stringify(nodeMastery || {}),
    JSON.stringify(serializedStrategy),
    profileRow.profile_id
  ).run();

  const allTasksRes = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
  ).bind(profileRow.profile_id).all();
  const allRows = allTasksRes?.results || [];

  if (reallocateFutureTasks) {
    const adjustable = allRows.filter(r => (r.task_kind || 'study') === 'study' && !isTaskLockedForReschedule(r, safeCutoff));
    if (adjustable.length) {
      const pools = await loadQuestionPoolsForSubjects(db, comboSubjects);
      const dayShapes = adjustable.map(r => ({
        _taskId: r.task_id,
        dayIndex: Number(r.day_index),
        taskDate: r.task_date,
        taskKind: 'study',
        subjectKeys: safeParseJsonArray(r.subject_keys_json),
        offlineLessons: safeParseJsonArray(r.offline_lessons_json),
        saturationPct: Number(r.saturation_pct ?? 92.5)
      }));
      const reassigned = assignQuestionsToCalendar(dayShapes, pools, {
        tierConfig,
        studyMode: profileRow.study_mode || 'full_time',
        masteryStrategy
      });
      const stmts = reassigned.map(d =>
        db.prepare(
          `UPDATE art_daily_tasks
           SET planned_nodes_json = ?, question_ids_json = ?, core_mother_q_ids_json = ?,
               total_questions = ?, daily_schedule_json = ?, saturation_pct = ?, updated_at = datetime('now')
           WHERE task_id = ?`
        ).bind(
          JSON.stringify(d.plannedNodes || []),
          JSON.stringify(d.questionIds || []),
          JSON.stringify(d.coreMotherQIds || []),
          Number(d.totalQuestions || 0),
          JSON.stringify(d.dailySchedule || []),
          Number(d.saturationPct ?? 92.5),
          d._taskId
        )
      );
      for (let i = 0; i < stmts.length; i += 35) {
        await db.batch(stmts.slice(i, i + 35));
      }
    }
  }

  const [freshTasksRes, passedRecitNodes] = await Promise.all([
    db.prepare(`SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`).bind(profileRow.profile_id).all(),
    loadPassedRecitationNodeIds(db, profileRow.profile_id)
  ]);
  const freshRows = freshTasksRes?.results || [];
  const { budgetDays, lessonsBySubject, totalOffline } = buildBudgetInputsFromTasks(freshRows);
  const workloadBudget = computeHardWorkloadBudget({
    baselineTotalScore: profileRow.baseline_total_score,
    targetTotalScore: profileRow.current_target_score,
    tierConfig,
    comboSubjects,
    calendarDays: budgetDays,
    offlineLessonTotal: totalOffline,
    lessonsBySubject
  });
  const prevSummary = safeParseJsonObj(profileRow.plan_summary_json);
  const nextSummary = {
    ...prevSummary,
    totalQuestionsPlanned: workloadBudget.totalQuestionsPlanned,
    totalRecitationPlanned: workloadBudget.totalRecitationPlanned,
    avgSaturationPct: workloadBudget.avgSaturationPct,
    offlineLessonTotal: totalOffline
  };

  await db.prepare(
    `UPDATE art_student_profiles
     SET workload_budget_json = ?, plan_summary_json = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(JSON.stringify(workloadBudget), JSON.stringify(nextSummary), profileRow.profile_id).run();

  const updatedProf = await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileRow.profile_id).first();
  const formattedTasks = freshRows.map(formatArtTaskRow);
  const catalogProgress = computeCatalogProgress({
    comboSubjects,
    nodeMastery,
    baselineTier: tierConfig.tier,
    targetTotalScore: updatedProf?.current_target_score || profileRow.current_target_score,
    tasks: formattedTasks,
    passedRecitationNodeIds: passedRecitNodes
  });

  return {
    profile: formatArtProfileRow(updatedProf),
    tasks: formattedTasks,
    catalogProgress,
    examStrategy: serializedStrategy
  };
}

export async function adjustRemainingLessonsAndReschedule(db, {
  profileRow,
  subjectDeltas = {},
  totalDelta = 0,
  cutoffDate = ''
} = {}) {
  if ((profileRow.study_mode || 'full_time') !== 'full_time') {
    throw new Error('仅全脱产封闭集训模式支持线下 1 对 1 课次动态重排。');
  }
  const safeCutoff = cutoffDate || defaultTodayShanghaiIso();
  const tierConfig = ART_TIER_CONFIG[profileRow.baseline_tier] || classifyArtBaselineTier(profileRow.baseline_total_score);
  const selectedSubjects = safeParseJsonArray(profileRow.selected_subjects_json);
  const comboSubjects = selectedSubjects.length ? selectedSubjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];

  const allTasksRes = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
  ).bind(profileRow.profile_id).all();
  const allRows = allTasksRes?.results || [];

  const adjustableRows = allRows.filter(r => (r.task_kind || 'study') === 'study' && !isTaskLockedForReschedule(r, safeCutoff));
  if (!adjustableRows.length) {
    throw new Error('暂无可调整的明日及之后待执行学习日。');
  }

  const invBefore = computeLessonInventory(allRows, comboSubjects, safeCutoff);
  const nextRemainingBySubj = {};
  for (const item of invBefore.subjects) {
    const d = Math.trunc(Number(subjectDeltas?.[item.subjectKey] || 0));
    nextRemainingBySubj[item.subjectKey] = Math.max(0, Math.min(adjustableRows.length, item.remainingLessons + d));
  }

  // 若指定了总体 totalDelta，按各科优先级均衡增减
  let tDelta = Math.trunc(Number(totalDelta || 0));
  if (tDelta > 0) {
    const order = ['math', 'en', 'cn', ...comboSubjects.filter(k => !['math', 'en', 'cn'].includes(k))];
    const activeOrder = order.filter(k => nextRemainingBySubj[k] !== undefined);
    let safety = 0;
    while (tDelta > 0 && safety < 500) {
      let moved = false;
      for (const sk of activeOrder) {
        if (tDelta <= 0) break;
        const curSum = Object.values(nextRemainingBySubj).reduce((a, b) => a + b, 0);
        if (nextRemainingBySubj[sk] < adjustableRows.length && curSum < invBefore.maxTotalRemaining) {
          nextRemainingBySubj[sk] += 1;
          tDelta -= 1;
          moved = true;
        }
      }
      if (!moved) break;
      safety += 1;
    }
  } else if (tDelta < 0) {
    let safety = 0;
    while (tDelta < 0 && safety < 500) {
      const sorted = Object.keys(nextRemainingBySubj).sort((a, b) => nextRemainingBySubj[b] - nextRemainingBySubj[a]);
      const top = sorted.find(sk => nextRemainingBySubj[sk] > 0);
      if (!top) break;
      nextRemainingBySubj[top] -= 1;
      tDelta += 1;
      safety += 1;
    }
  }

  const beforeAvgQuestions = adjustableRows.length
    ? Number((adjustableRows.reduce((s, r) => s + Number(r.total_questions || 0), 0) / adjustableRows.length).toFixed(1))
    : 0;

  const dayShapes = adjustableRows.map((r, idx) => {
    const prevSubjs = safeParseJsonArray(r.subject_keys_json);
    const defaultRot = comboSubjects.slice(idx % comboSubjects.length, idx % comboSubjects.length + 3);
    const baseSubjKeys = prevSubjs.length ? prevSubjs : (defaultRot.length ? defaultRot : comboSubjects.slice(0, 3));
    return {
      _taskId: r.task_id,
      dayIndex: Number(r.day_index),
      taskDate: r.task_date,
      taskKind: 'study',
      subjectKeys: baseSubjKeys,
      offlineLessons: []
    };
  });

  const schedStats = scheduleOfflineLessons(dayShapes, {
    comboSubjects,
    baselineTier: tierConfig.tier,
    customLessonsBySubject: nextRemainingBySubj
  });

  const nodeMastery = safeParseJsonObj(profileRow.node_mastery_json);
  const masteryStrategy = buildExamStrategyFromMastery({
    comboSubjects,
    nodeMastery,
    baselineTier: tierConfig.tier,
    targetTotalScore: profileRow.current_target_score
  });

  const pools = await loadQuestionPoolsForSubjects(db, comboSubjects);
  const reassignedDays = assignQuestionsToCalendar(dayShapes, pools, {
    tierConfig,
    studyMode: 'full_time',
    masteryStrategy
  });

  const stmts = reassignedDays.map(d =>
    db.prepare(
      `UPDATE art_daily_tasks
       SET subject_keys_json = ?, planned_nodes_json = ?, question_ids_json = ?, core_mother_q_ids_json = ?,
           total_questions = ?, offline_lessons_json = ?, daily_schedule_json = ?, saturation_pct = ?,
           updated_at = datetime('now')
       WHERE task_id = ?`
    ).bind(
      JSON.stringify(d.subjectKeys || []),
      JSON.stringify(d.plannedNodes || []),
      JSON.stringify(d.questionIds || []),
      JSON.stringify(d.coreMotherQIds || []),
      Number(d.totalQuestions || 0),
      JSON.stringify(d.offlineLessons || []),
      JSON.stringify(d.dailySchedule || []),
      Number(d.saturationPct ?? 92.5),
      d._taskId
    )
  );
  for (let i = 0; i < stmts.length; i += 35) {
    await db.batch(stmts.slice(i, i + 35));
  }

  const freshTasksRes = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
  ).bind(profileRow.profile_id).all();
  const freshRows = freshTasksRes?.results || [];
  const { budgetDays, lessonsBySubject, totalOffline } = buildBudgetInputsFromTasks(freshRows);
  const workloadBudget = computeHardWorkloadBudget({
    baselineTotalScore: profileRow.baseline_total_score,
    targetTotalScore: profileRow.current_target_score,
    tierConfig,
    comboSubjects,
    calendarDays: budgetDays,
    offlineLessonTotal: totalOffline,
    lessonsBySubject
  });
  const prevSummary = safeParseJsonObj(profileRow.plan_summary_json);
  const nextSummary = {
    ...prevSummary,
    offlineLessonTotal: totalOffline,
    totalQuestionsPlanned: workloadBudget.totalQuestionsPlanned,
    totalRecitationPlanned: workloadBudget.totalRecitationPlanned,
    avgSaturationPct: workloadBudget.avgSaturationPct
  };

  const { projectedLow, projectedHigh } = computeProjectedScoreRange({
    baselineTotalScore: profileRow.baseline_total_score,
    currentTargetScore: profileRow.current_target_score,
    progressPct: profileRow.progress_pct,
    studyMode: profileRow.study_mode || 'full_time',
    effectiveStudyDays: workloadBudget.effectiveStudyDays,
    offlineLessonTotal: totalOffline
  });

  await db.prepare(
    `UPDATE art_student_profiles
     SET offline_lesson_total = ?, projected_score_low = ?, projected_score_high = ?,
         workload_budget_json = ?, plan_summary_json = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(totalOffline, projectedLow, projectedHigh, JSON.stringify(workloadBudget), JSON.stringify(nextSummary), profileRow.profile_id).run();

  const updatedProf = await db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileRow.profile_id).first();
  const formattedTasks = freshRows.map(formatArtTaskRow);
  const invAfter = computeLessonInventory(formattedTasks, comboSubjects, safeCutoff);
  const afterAvgQuestions = reassignedDays.length
    ? Number((reassignedDays.reduce((s, d) => s + Number(d.totalQuestions || 0), 0) / reassignedDays.length).toFixed(1))
    : 0;

  return {
    profile: formatArtProfileRow(updatedProf),
    tasks: formattedTasks,
    inventory: invAfter,
    adjustmentSummary: {
      beforeRemaining: invBefore.totalRemainingLessons,
      afterRemaining: invAfter.totalRemainingLessons,
      deltaApplied: invAfter.totalRemainingLessons - invBefore.totalRemainingLessons,
      scheduledAfter: schedStats.scheduledTotal,
      rescheduledDayCount: reassignedDays.length,
      beforeAvgQuestions,
      afterAvgQuestions
    }
  };
}

// ==================== 5. 完整实体任务包（水合/编辑/搜题）与单日自定义课表重排 ====================

function normalizeCustomQuestion(raw, fallbackIdx = 0) {
  if (!raw || typeof raw !== 'object') return null;
  const stem = String(raw.stem || '').trim();
  if (!stem) return null;
  const sk = SUBJECT_LABELS[raw.subjectKey] ? raw.subjectKey : 'cn';
  return {
    qId: String(raw.qId || `custom_q_${crypto.randomUUID().slice(0, 8)}_${fallbackIdx}`),
    itemKind: 'custom',
    subjectKey: sk,
    subjectLabel: SUBJECT_LABELS[sk],
    manualNodeId: String(raw.manualNodeId || ''),
    manualNodeTitle: String(raw.manualNodeTitle || '老师自定义补充题'),
    difficulty: String(raw.difficulty || '基础'),
    questionType: String(raw.questionType || '精选加练'),
    stem,
    options: Array.isArray(raw.options) ? raw.options.map(String) : [],
    answer: String(raw.answer || '').trim(),
    analysis: String(raw.analysis || '').trim(),
    diagramSvg: '',
    deepStudy: null,
    isCustom: true,
    isCoreMother: Boolean(raw.isCoreMother)
  };
}

function normalizeRecitationEntry(raw, fallbackIdx = 0) {
  return enrichAndOrderRecitationEntry(raw, fallbackIdx);
}

export async function buildOrLoadDailyTaskPacket(db, { taskRow, profileRow } = {}) {
  const task = formatArtTaskRow(taskRow);
  const profile = formatArtProfileRow(profileRow);
  const timeSummary = task.timeSummary || computeDailyTimeSummary(task.dailySchedule);
  const targets = computeDailyVolumeTargets(timeSummary, profile.studyMode || 'full_time');
  const savedPacket = safeParseJsonObj(taskRow.task_packet_json);

  // ① 学生自主刷题卷 = D1 question_ids_json + 自定义题目
  const customQuestions = Array.isArray(savedPacket.customQuestions)
    ? savedPacket.customQuestions.map((q, i) => normalizeCustomQuestion(q, i)).filter(Boolean)
    : [];
  const hydratedBankPractice = await hydrateTaskQuestions(db, task.questionIds || [], task.coreMotherQIds || []);
  const practiceQuestions = [...hydratedBankPractice, ...customQuestions];

  // 战略放弃节点集合（保障自动抽配的巩固题绝不抽 D 类放弃点）
  const dropSet = buildExamStrategyFromMastery({
    comboSubjects: profile.selectedSubjects,
    nodeMastery: profile.nodeMastery,
    baselineTier: profile.baselineTier,
    targetTotalScore: profile.currentTargetScore
  }).dropNodeIds;

  // ①b 晚间二次巩固题（8~12 题）
  let consolidationQuestions = [];
  if (Array.isArray(savedPacket.consolidationQuestionIds)) {
    consolidationQuestions = await hydrateTaskQuestions(db, savedPacket.consolidationQuestionIds, []);
  } else if (task.taskKind === 'study' && targets.consolidationTargetQ > 0) {
    const excludeSet = new Set(task.questionIds || []);
    const consIds = [];
    const plannedNodes = (task.plannedNodes || []).filter(n => !dropSet.has(n));
    if (plannedNodes.length) {
      const ph = plannedNodes.slice(0, 25).map(() => '?').join(',');
      const cRes = await db.prepare(
        `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
                math_study_json, en_study_json, hist_study_json, politics_study_json
         FROM question_bank
         WHERE stage = 'senior' AND manual_node_id IN (${ph})
           AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
         ORDER BY CASE WHEN difficulty = '中等' THEN 0 WHEN difficulty = '基础' THEN 1 ELSE 2 END, q_id
         LIMIT 60`
      ).bind(...plannedNodes.slice(0, 25)).all().catch(() => ({ results: [] }));
      for (const r of (cRes?.results || [])) {
        if (!excludeSet.has(r.q_id) && !dropSet.has(r.manual_node_id) && isArtSprintQuestionUsable(r) && consIds.length < targets.consolidationTargetQ) {
          excludeSet.add(r.q_id);
          consIds.push(r.q_id);
        }
      }
    }
    if (consIds.length < targets.consolidationTargetQ && task.subjectKeys.length) {
      const ph = task.subjectKeys.map(() => '?').join(',');
      const sRes = await db.prepare(
        `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
                math_study_json, en_study_json, hist_study_json, politics_study_json
         FROM question_bank
         WHERE stage = 'senior' AND subject_key IN (${ph})
           AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
         ORDER BY CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END, q_id
         LIMIT 80`
      ).bind(...task.subjectKeys).all().catch(() => ({ results: [] }));
      for (const r of (sRes?.results || [])) {
        if (!excludeSet.has(r.q_id) && !dropSet.has(r.manual_node_id) && isArtSprintQuestionUsable(r) && consIds.length < targets.consolidationTargetQ) {
          excludeSet.add(r.q_id);
          consIds.push(r.q_id);
        }
      }
    }
    consolidationQuestions = await hydrateTaskQuestions(db, consIds, []);
  }

  // ② 学生今日必背清单全文（五科分栏 · 成组块高密度体系，支持挖空默写与红灯归并）
  let recitPack = { items: [], sections: [], morningCount: 0, eveningCount: 0 };
  if (Array.isArray(savedPacket.recitationItems) && savedPacket.recitationItems.length) {
    recitPack = groupFlatRecitationItemsIntoSections(savedPacket.recitationItems);
  } else if (task.taskKind === 'study' && targets.recitationTargetCount > 0) {
    const logRes = await db.prepare(
      `SELECT * FROM art_recitation_logs
       WHERE profile_id = ? AND (assigned_date = ? OR (is_red_light = 1 AND verify_status = 'pending'))
       ORDER BY CASE WHEN track_type = 'rollover_red' THEN 0 WHEN track_type = 'error_derived' THEN 1 WHEN track_type = 'user_highlight' THEN 2 ELSE 3 END, created_at DESC
       LIMIT 30`
    ).bind(profile.profileId, task.taskDate).all().catch(() => ({ results: [] }));

    const bankBySubject = {};
    for (const sk of RECITATION_SECTION_ORDER) {
      const bRes = await db.prepare(
        `SELECT item_id, subject_key, category, manual_node_id, title, prompt_text, content_text, memory_tip
         FROM art_recitation_bank WHERE subject_key = ?
         ORDER BY priority_weight DESC, item_id LIMIT 160`
      ).bind(sk).all().catch(() => ({ results: [] }));
      bankBySubject[sk] = bRes?.results || [];
    }

    recitPack = assembleFiveSubjectRecitationPack({
      dayIndex: task.dayIndex,
      bankBySubject,
      reviewLogs: logRes?.results || []
    });
  }
  const recitationItems = recitPack.items || [];
  const recitationSections = recitPack.sections || [];
  const recitationMorningCount = Number(recitPack.morningCount || 0);

  // ③ 老师今日面授讲解专用讲义（昨日卡壳错题 + 核心母题 + 典型例题 + 9维/5维深度解析与采分点）
  const teacherNotes = (savedPacket.teacherNotes && typeof savedPacket.teacherNotes === 'object') ? savedPacket.teacherNotes : {};
  const priorWrongRes = await db.prepare(
    `SELECT day_index, task_date, wrong_q_ids_json
     FROM art_daily_tasks
     WHERE profile_id = ? AND day_index < ? AND wrong_q_ids_json != '[]' AND wrong_q_ids_json != ''
     ORDER BY day_index DESC LIMIT 2`
  ).bind(profile.profileId, task.dayIndex).all().catch(() => ({ results: [] }));
  const yesterdayWrongSet = new Set();
  for (const pr of (priorWrongRes?.results || [])) {
    for (const qid of safeParseJsonArray(pr.wrong_q_ids_json)) yesterdayWrongSet.add(qid);
  }
  const coreMotherSet = new Set(task.coreMotherQIds || []);

  let rawGroups = [];
  if (Array.isArray(savedPacket.lectureGroups) && savedPacket.lectureGroups.length) {
    rawGroups = savedPacket.lectureGroups;
  } else {
    const groupsBase = (task.offlineLessons && task.offlineLessons.length)
      ? task.offlineLessons.map((l, idx) => ({
        slotId: l.slotId || `lesson_${idx + 1}`,
        time: l.time || '',
        subjectKey: l.subjectKey,
        subjectLabel: l.subjectLabel || SUBJECT_LABELS[l.subjectKey] || l.subjectKey
      }))
      : [{ slotId: 'self_qa', time: '自主答疑精讲', subjectKey: 'all', subjectLabel: '核心母题与昨日错题精讲' }];

    const hydratedWrong = yesterdayWrongSet.size
      ? await hydrateTaskQuestions(db, [...yesterdayWrongSet].slice(0, 12), [])
      : [];

    for (const gb of groupsBase) {
      const picked = [];
      const seen = new Set();
      // 1) 优先并入昨日同科错题（若无同科或全科则按全科）
      for (const wq of hydratedWrong) {
        if (gb.subjectKey === 'all' || wq.subjectKey === gb.subjectKey) {
          if (!seen.has(wq.qId) && picked.length < 4) {
            seen.add(wq.qId);
            picked.push(wq.qId);
          }
        }
      }
      // 2) 并入当日核心母题 + 典型重难点例题
      for (const pq of hydratedBankPractice) {
        if (pq.itemKind === 'recitation_drill') continue;
        if (gb.subjectKey === 'all' || pq.subjectKey === gb.subjectKey) {
          if (!seen.has(pq.qId) && (pq.isCoreMother || picked.length < 4)) {
            seen.add(pq.qId);
            picked.push(pq.qId);
          }
        }
        if (picked.length >= 5) break;
      }
      // 3) 若当日主练科目不含此面授科，从题库直接调 3 道精选母题/真题充实讲义
      if (picked.length < 3 && gb.subjectKey !== 'all') {
        const extraRes = await db.prepare(
          `SELECT q_id FROM question_bank
           WHERE stage = 'senior' AND subject_key = ?
             AND review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')
           ORDER BY CASE WHEN subject_key = 'math' AND length(COALESCE(math_study_json,'')) > 100 THEN 0 ELSE 1 END, q_id
           LIMIT 10`
        ).bind(gb.subjectKey).all().catch(() => ({ results: [] }));
        for (const r of (extraRes?.results || [])) {
          if (!seen.has(r.q_id) && picked.length < 3) {
            seen.add(r.q_id);
            picked.push(r.q_id);
          }
        }
      }

      rawGroups.push({
        slotId: gb.slotId,
        time: gb.time,
        subjectKey: gb.subjectKey,
        subjectLabel: gb.subjectLabel,
        questionIds: picked,
        customItems: []
      });
    }
  }

  const allLectureQIds = [];
  for (const g of rawGroups) {
    for (const qid of (g.questionIds || [])) allLectureQIds.push(qid);
  }
  const hydratedLectureList = await hydrateTaskQuestions(db, allLectureQIds, task.coreMotherQIds || [], { includeDeepStudy: true });
  const lectureMap = new Map(hydratedLectureList.map(q => [q.qId, q]));

  const lectureHandout = rawGroups.map((g, idx) => {
    const gKey = g.slotId || `lesson_${idx + 1}`;
    const qList = (g.questionIds || [])
      .map(id => lectureMap.get(id))
      .filter(Boolean)
      .map(q => ({
        ...q,
        sourceReason: yesterdayWrongSet.has(q.qId)
          ? '昨日卡壳错题复盘'
          : (coreMotherSet.has(q.qId) ? '今日核心母题精讲' : '面授配套例题')
      }));
    const cList = Array.isArray(g.customItems)
      ? g.customItems.map((cq, ci) => normalizeCustomQuestion(cq, ci)).filter(Boolean)
      : [];
    return {
      slotId: gKey,
      time: g.time || '',
      subjectKey: g.subjectKey || 'all',
      subjectLabel: g.subjectLabel || SUBJECT_LABELS[g.subjectKey] || '专题精讲',
      teacherNote: String(teacherNotes[gKey] || g.teacherNote || ''),
      questions: [...qList, ...cList]
    };
  });

  const slotAssignments = safeParseJsonObj(savedPacket.slotAssignments);
  const slotSlices = computeScheduleSlotSlices(task.dailySchedule, {
    practiceCount: practiceQuestions.length,
    recitationCount: recitationItems.length,
    recitationMorningCount,
    consolidationCount: consolidationQuestions.length,
    slotAssignments
  });
  const viewedStudyLog = safeParseJsonObj(savedPacket.viewedStudyLog);

  return {
    task,
    profile,
    timeSummary,
    targets,
    practiceQuestions,
    consolidationQuestions,
    recitationItems,
    recitationSections,
    recitationMorningCount,
    lectureHandout,
    teacherNotes,
    slotAssignments,
    slotSlices,
    viewedStudyLog,
    viewedStudyQIds: Object.keys(viewedStudyLog)
  };
}

export function computeScheduleSlotSlices(dailySchedule = [], {
  practiceCount = 0,
  recitationCount = 0,
  recitationMorningCount = null,
  consolidationCount = 0,
  slotAssignments = {}
} = {}) {
  const sched = Array.isArray(dailySchedule) ? dailySchedule : [];
  const catBuckets = { practice: [], recitation: [], reclear: [], offline: [] };
  sched.forEach(r => {
    if (!r || !r.slotId) return;
    if (r.category === 'offline' || r.type === 'offline_lesson') catBuckets.offline.push(r);
    else if (r.category === 'recitation') catBuckets.recitation.push(r);
    else if (r.category === 'reclear') catBuckets.reclear.push(r);
    else if (r.category === 'practice' || r.type === 'self_study') catBuckets.practice.push(r);
  });

  const out = {};

  function assignRangeCategory(cat, total) {
    const rows = catBuckets[cat] || [];
    if (!rows.length) return;
    const saved = Array.isArray(slotAssignments?.[`${cat}Counts`]) ? slotAssignments[`${cat}Counts`] : null;
    let counts = null;
    if (saved && saved.length === rows.length && saved.every(n => Number.isInteger(Number(n)) && Number(n) >= 0)) {
      const sum = saved.reduce((s, n) => s + Number(n), 0);
      if (sum === total) counts = saved.map(Number);
    }
    if (!counts && cat === 'recitation' && rows.length === 2 && recitationMorningCount !== null && Number.isFinite(Number(recitationMorningCount))) {
      const mCnt = Math.max(0, Math.min(total, Number(recitationMorningCount)));
      counts = [mCnt, Math.max(0, total - mCnt)];
    }
    if (!counts) {
      const totalMins = rows.reduce((s, r) => s + Math.max(1, Number(r.minutes || 30)), 0);
      let used = 0;
      counts = rows.map((r, idx) => {
        if (idx === rows.length - 1) return Math.max(0, total - used);
        const share = Math.min(total - used, Math.max(0, Math.round((total * Math.max(1, Number(r.minutes || 30))) / totalMins)));
        used += share;
        return share;
      });
    }
    let cursor = 0;
    rows.forEach((r, idx) => {
      const count = counts[idx] || 0;
      out[r.slotId] = {
        category: cat,
        start: cursor,
        end: cursor + count,
        count,
        time: r.time || '',
        title: r.title || '',
        ...(r.recitScope ? { recitScope: r.recitScope } : {})
      };
      cursor += count;
    });
  }

  assignRangeCategory('practice', Number(practiceCount || 0));
  assignRangeCategory('recitation', Number(recitationCount || 0));
  assignRangeCategory('reclear', Number(consolidationCount || 0));

  (catBuckets.offline || []).forEach((r, idx) => {
    out[r.slotId] = { category: 'offline', offlineIndex: idx, time: r.time || '', title: r.title || '', subjectKey: r.subjectKey || '' };
  });

  return out;
}

export async function saveDailyTaskPacket(db, { taskRow, profileRow, payload = {} } = {}) {
  const prevPacket = safeParseJsonObj(taskRow.task_packet_json);
  const nextPacket = { ...prevPacket };

  let nextBankIds = safeParseJsonArray(taskRow.question_ids_json);
  if (Array.isArray(payload.questionIds)) {
    nextBankIds = [...new Set(payload.questionIds.map(String).filter(id => id && !id.startsWith('custom_')))];
    nextPacket.manualEditedPractice = true;
  }

  let nextCustomQuestions = Array.isArray(prevPacket.customQuestions) ? prevPacket.customQuestions : [];
  if (Array.isArray(payload.customQuestions)) {
    nextCustomQuestions = payload.customQuestions.map((q, i) => normalizeCustomQuestion(q, i)).filter(Boolean);
    nextPacket.customQuestions = nextCustomQuestions;
  }

  if (Array.isArray(payload.consolidationQuestionIds)) {
    nextPacket.consolidationQuestionIds = [...new Set(payload.consolidationQuestionIds.map(String).filter(Boolean))];
  }

  if (Array.isArray(payload.recitationItems)) {
    nextPacket.recitationItems = payload.recitationItems.map((it, i) => normalizeRecitationEntry(it, i)).filter(Boolean);
  }

  if (payload.teacherNotes && typeof payload.teacherNotes === 'object') {
    nextPacket.teacherNotes = payload.teacherNotes;
  }

  if (payload.slotAssignments && typeof payload.slotAssignments === 'object') {
    nextPacket.slotAssignments = payload.slotAssignments;
  }

  if (Array.isArray(payload.lectureGroups)) {
    nextPacket.lectureGroups = payload.lectureGroups.map((g, idx) => {
      const slotId = String(g.slotId || `lesson_${idx + 1}`);
      if (g.teacherNote !== undefined) {
        nextPacket.teacherNotes = nextPacket.teacherNotes || {};
        nextPacket.teacherNotes[slotId] = String(g.teacherNote || '');
      }
      return {
        slotId,
        time: String(g.time || ''),
        subjectKey: String(g.subjectKey || 'all'),
        subjectLabel: String(g.subjectLabel || SUBJECT_LABELS[g.subjectKey] || '面授专题'),
        questionIds: Array.isArray(g.questionIds)
          ? [...new Set(g.questionIds.map(String).filter(id => id && !id.startsWith('custom_')))]
          : [],
        customItems: Array.isArray(g.customItems)
          ? g.customItems.map((q, ci) => normalizeCustomQuestion(q, ci)).filter(Boolean)
          : []
      };
    });
  }

  // 重新提取 planned_nodes_json 保持目录进度条精确
  const bankHydrated = nextBankIds.length ? await hydrateTaskQuestions(db, nextBankIds, []) : [];
  const plannedNodes = [...new Set(bankHydrated.map(q => q.manualNodeId).filter(Boolean))];
  const totalCount = nextBankIds.length + nextCustomQuestions.length;

  await db.prepare(
    `UPDATE art_daily_tasks
     SET question_ids_json = ?, planned_nodes_json = ?, total_questions = ?,
         task_packet_json = ?, updated_at = datetime('now')
     WHERE task_id = ?`
  ).bind(
    JSON.stringify(nextBankIds),
    JSON.stringify(plannedNodes),
    totalCount,
    JSON.stringify(nextPacket),
    taskRow.task_id
  ).run();

  const updatedRow = await db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskRow.task_id).first();
  return buildOrLoadDailyTaskPacket(db, { taskRow: updatedRow, profileRow });
}

export async function searchQuestionsForTaskEdit(db, {
  subjectKey = '',
  nodeId = '',
  query = '',
  excludeIds = [],
  limit = 15
} = {}) {
  const safeLimit = Math.max(1, Math.min(30, Math.trunc(Number(limit || 15))));
  const cleanExclude = new Set((Array.isArray(excludeIds) ? excludeIds : []).map(String));
  const whereParts = [
    `stage = 'senior'`,
    `review_status NOT IN ('discarded','invalid_incomplete','invalid_listening')`
  ];
  const binds = [];

  const cleanSubj = String(subjectKey || '').trim();
  if (cleanSubj && SUBJECT_LABELS[cleanSubj]) {
    whereParts.push(`subject_key = ?`);
    binds.push(cleanSubj);
  }
  const cleanNode = String(nodeId || '').trim();
  if (cleanNode) {
    whereParts.push(`manual_node_id = ?`);
    binds.push(cleanNode);
  }
  const cleanQ = String(query || '').trim();
  if (cleanQ) {
    whereParts.push(`(stem_text LIKE ? OR analysis_text LIKE ? OR question_type LIKE ?)`);
    const pat = `%${cleanQ}%`;
    binds.push(pat, pat, pat);
  }

  const rowsRes = await db.prepare(
    `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
            math_study_json, en_study_json, hist_study_json, politics_study_json
     FROM question_bank
     WHERE ${whereParts.join(' AND ')}
     ORDER BY CASE WHEN subject_key = 'math' AND length(COALESCE(math_study_json,'')) > 100 THEN 0 ELSE 1 END,
              CASE WHEN difficulty = '基础' THEN 0 WHEN difficulty = '中等' THEN 1 ELSE 2 END,
              q_id
     LIMIT ?`
  ).bind(...binds, safeLimit + cleanExclude.size + 18).all().catch(() => ({ results: [] }));

  const chosenIds = [];
  for (const r of (rowsRes?.results || [])) {
    if (!cleanExclude.has(r.q_id) && isArtSprintQuestionUsable(r) && chosenIds.length < safeLimit) {
      chosenIds.push(r.q_id);
    }
  }
  if (!chosenIds.length) return [];
  return hydrateTaskQuestions(db, chosenIds, [], { includeDeepStudy: true });
}

export async function updateSingleDayScheduleAndTasks(db, {
  taskRow,
  profileRow,
  offlineLessons,
  lessonBusy,
  refreshQuestions = true
} = {}) {
  if ((profileRow.study_mode || 'full_time') !== 'full_time') {
    throw new Error('仅全脱产封闭集训模式支持单日排课时间段自定义编辑。');
  }
  if ((taskRow.task_kind || 'study') === 'rest_day' || (taskRow.task_kind || 'study') === 'mock_day') {
    throw new Error('休整日或阶段模考日不可排入常规线下课。');
  }

  const { lessons, duplicateSubjectWarning } = validateAndNormalizeCustomLessons(offlineLessons);
  const tierConfig = ART_TIER_CONFIG[profileRow.baseline_tier] || classifyArtBaselineTier(profileRow.baseline_total_score);
  const selectedSubjects = safeParseJsonArray(profileRow.selected_subjects_json);
  const comboSubjects = selectedSubjects.length ? selectedSubjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
  const prevSubjKeys = safeParseJsonArray(taskRow.subject_keys_json);
  const mergedSubjKeys = [...new Set([...lessons.map(l => l.subjectKey), ...prevSubjKeys, ...comboSubjects])]
    .filter(k => SUBJECT_LABELS[k])
    .slice(0, Math.max(3, lessons.length));

  const prevPacket = safeParseJsonObj(taskRow.task_packet_json);
  const customQs = Array.isArray(prevPacket.customQuestions) ? prevPacket.customQuestions : [];

  let nextQuestionIds = safeParseJsonArray(taskRow.question_ids_json);
  let nextPlannedNodes = safeParseJsonArray(taskRow.planned_nodes_json);
  let nextCoreMotherIds = safeParseJsonArray(taskRow.core_mother_q_ids_json);
  let nextDailySchedule;
  let nextSaturation = Number(taskRow.saturation_pct ?? 92.5);

  if (refreshQuestions) {
    const pools = await loadQuestionPoolsForSubjects(db, comboSubjects);
    const nodeMastery = safeParseJsonObj(profileRow.node_mastery_json);
    const masteryStrategy = buildExamStrategyFromMastery({
      comboSubjects,
      nodeMastery,
      baselineTier: tierConfig.tier,
      targetTotalScore: profileRow.current_target_score
    });
    const [assignedDay] = assignQuestionsToCalendar([{
      dayIndex: Number(taskRow.day_index),
      taskDate: taskRow.task_date,
      taskKind: 'study',
      subjectKeys: mergedSubjKeys,
      offlineLessons: lessons
    }], pools, { tierConfig, studyMode: 'full_time', masteryStrategy });

    nextQuestionIds = assignedDay.questionIds || [];
    nextPlannedNodes = assignedDay.plannedNodes || [];
    nextCoreMotherIds = assignedDay.coreMotherQIds || [];
    nextDailySchedule = assignedDay.dailySchedule || [];
    nextSaturation = Number(assignedDay.saturationPct ?? 92.5);
    // 清理自动派生缓存，让完整任务包按新的自主时长展开全新背诵/巩固数量（保留人工 customQuestions & teacherNotes）
    delete prevPacket.recitationItems;
    delete prevPacket.consolidationQuestionIds;
    delete prevPacket.lectureGroups;
  } else {
    const tmpSched = buildCustomFullTimeScheduleRows({
      offlineLessons: lessons,
      subjectKeys: mergedSubjKeys,
      questionCount: nextQuestionIds.length + customQs.length
    });
    const targets = computeDailyVolumeTargets(computeDailyTimeSummary(tmpSched), 'full_time');
    nextDailySchedule = buildCustomFullTimeScheduleRows({
      offlineLessons: lessons,
      subjectKeys: mergedSubjKeys,
      questionCount: nextQuestionIds.length + customQs.length,
      recitCount: targets.recitationTargetCount,
      consolidationCount: targets.consolidationTargetQ
    });
  }

  const totalQuestions = nextQuestionIds.length + customQs.length;

  const linkedSlots = await checkIndependentArt(db, lessonBusy, profileRow, taskRow, lessons);
  const changed = await withBookingWindow(lessonBusy,linkedSlots,()=>db.prepare(
    `UPDATE art_daily_tasks
     SET subject_keys_json = ?, planned_nodes_json = ?, question_ids_json = ?, core_mother_q_ids_json = ?,
         total_questions = ?, offline_lessons_json = ?, daily_schedule_json = ?, saturation_pct = ?,
         task_packet_json = ?, updated_at = datetime('now')
     WHERE task_id = ? AND task_date = ? AND profile_id = ? AND offline_lessons_json = ?
       AND EXISTS (SELECT 1 FROM art_student_profiles f WHERE f.profile_id=art_daily_tasks.profile_id
         AND f.student_id IS ? AND f.is_demo IS ?)`
  ).bind(
    JSON.stringify(mergedSubjKeys),
    JSON.stringify(nextPlannedNodes),
    JSON.stringify(nextQuestionIds),
    JSON.stringify(nextCoreMotherIds),
    totalQuestions,
    JSON.stringify(lessons),
    JSON.stringify(nextDailySchedule),
    nextSaturation,
    JSON.stringify(prevPacket),
    taskRow.task_id, taskRow.task_date, taskRow.profile_id, taskRow.offline_lessons_json,
    profileRow.student_id, profileRow.is_demo
  ).run());
  if (changed.meta?.changes !== 1) {
    throw Object.assign(new Error('课表已更新，请刷新后重新核对时段。'), { code:'lesson_version_required', status:409 });
  }
  const crossScheduleWarning = await recheckIndependent(lessonBusy, linkedSlots);

  const freshTasksRes = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
  ).bind(profileRow.profile_id).all();
  const freshRows = freshTasksRes?.results || [];
  const { budgetDays, lessonsBySubject, totalOffline } = buildBudgetInputsFromTasks(freshRows);
  const workloadBudget = computeHardWorkloadBudget({
    baselineTotalScore: profileRow.baseline_total_score,
    targetTotalScore: profileRow.current_target_score,
    tierConfig,
    comboSubjects,
    calendarDays: budgetDays,
    offlineLessonTotal: totalOffline,
    lessonsBySubject
  });
  const prevSummary = safeParseJsonObj(profileRow.plan_summary_json);
  const nextSummary = {
    ...prevSummary,
    offlineLessonTotal: totalOffline,
    totalQuestionsPlanned: workloadBudget.totalQuestionsPlanned,
    totalRecitationPlanned: workloadBudget.totalRecitationPlanned,
    avgSaturationPct: workloadBudget.avgSaturationPct
  };

  const { projectedLow, projectedHigh } = computeProjectedScoreRange({
    baselineTotalScore: profileRow.baseline_total_score,
    currentTargetScore: profileRow.current_target_score,
    progressPct: profileRow.progress_pct,
    studyMode: profileRow.study_mode || 'full_time',
    effectiveStudyDays: workloadBudget.effectiveStudyDays,
    offlineLessonTotal: totalOffline
  });

  await db.prepare(
    `UPDATE art_student_profiles
     SET offline_lesson_total = ?, projected_score_low = ?, projected_score_high = ?,
         workload_budget_json = ?, plan_summary_json = ?, updated_at = datetime('now')
     WHERE profile_id = ?`
  ).bind(totalOffline, projectedLow, projectedHigh, JSON.stringify(workloadBudget), JSON.stringify(nextSummary), profileRow.profile_id).run();

  const [updatedProf, updatedTask] = await Promise.all([
    db.prepare(`SELECT * FROM art_student_profiles WHERE profile_id = ?`).bind(profileRow.profile_id).first(),
    db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(taskRow.task_id).first()
  ]);

  const fmtTask = formatArtTaskRow(updatedTask);
  const bankHydrated = await hydrateTaskQuestions(db, fmtTask.questionIds, fmtTask.coreMotherQIds);
  const formattedCustom = customQs.map((q, i) => normalizeCustomQuestion(q, i)).filter(Boolean);
  const formattedTasks = freshRows.map(formatArtTaskRow);

  return {
    task: fmtTask,
    profile: formatArtProfileRow(updatedProf),
    questions: [...bankHydrated, ...formattedCustom],
    lessonInventory: computeLessonInventory(formattedTasks, comboSubjects),
    duplicateSubjectWarning,
    ...(crossScheduleWarning ? {crossScheduleWarning, message:crossScheduleWarning} : {}),
    timeSummary: fmtTask.timeSummary,
    targets: computeDailyVolumeTargets(fmtTask.timeSummary, 'full_time')
  };
}

// ==================== 6. 【不会做？先学深度解析】零额度按需水合 + 查阅痕迹追踪 + 微笔记收藏 ====================

function safeParseJsonOrNull(raw) {
  if (!raw || typeof raw !== 'string' || !raw.trim()) return null;
  try {
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch (_) {
    return null;
  }
}

export async function getQuestionFullDeepStudyAndTrackView(db, { qId = '', taskId = '', profileId = '' } = {}) {
  const cleanQId = String(qId || '').trim();
  if (!cleanQId) throw new Error('缺少题目 ID（qId）。');

  let question = null;
  const cleanTaskId = String(taskId || '').trim();
  const taskRow = cleanTaskId
    ? await db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(cleanTaskId).first().catch(() => null)
    : null;

  if (cleanQId.startsWith('recit:')) {
    const itemId = cleanQId.slice(6);
    const r = await db.prepare(
      `SELECT item_id, subject_key, category, title, prompt_text, content_text, memory_tip, difficulty_tier, manual_node_id
       FROM art_recitation_bank WHERE item_id = ?`
    ).bind(itemId).first().catch(() => null);
    if (!r) throw new Error('未在背诵库中找到该条微练内容。');
    question = {
      qId: cleanQId,
      itemKind: 'recitation_drill',
      subjectKey: r.subject_key,
      subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
      manualNodeId: r.manual_node_id || '',
      manualNodeTitle: r.category || '必背过关微练',
      difficulty: r.difficulty_tier || '基础',
      questionType: r.category || '必背过关卡',
      stem: `【${r.category} · ${r.title}】${r.prompt_text || '请独立默写核心原文及易错要点：'}`,
      options: [],
      answer: r.content_text || '',
      analysis: r.memory_tip ? `点拨与避坑：${r.memory_tip}` : '请对照背诵原文逐字核对关键采分点。',
      diagramSvg: ''
    };
  } else if (cleanQId.startsWith('custom_') && taskRow) {
    const pkt = safeParseJsonObj(taskRow.task_packet_json);
    const customList = [
      ...(Array.isArray(pkt.customQuestions) ? pkt.customQuestions : []),
      ...((Array.isArray(pkt.lectureGroups) ? pkt.lectureGroups : []).flatMap(g => g.customItems || []))
    ];
    const found = customList.find(c => c && c.qId === cleanQId);
    if (!found) throw new Error('未找到该自定义补充题。');
    question = normalizeCustomQuestion(found, 0);
  } else {
    const original = await db.prepare(
      `SELECT q_id, stage, subject_key, manual_node_id, difficulty, question_type,
              stem_text, options_json, answer_text, analysis_text,
              diagram_svg, image_url, math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank WHERE q_id = ?`
    ).bind(cleanQId).first().catch(() => null);
    const r=reviewedBankQuestion(original);
    if (!r) throw new Error('未在题库中找到该道题目。');

    let options = [];
    try {
      const p = JSON.parse(r.options_json || '[]');
      if (Array.isArray(p)) options = p;
    } catch (_) {}
    const node = r.manual_node_id ? findManualNodeById(r.manual_node_id) : null;
    question = {
      qId: r.q_id,
      stage: r.stage || 'senior',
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
      analysis: r.analysis_text || '',
      diagramSvg: extractMathDiagramSvg(r),
      imageUrl: r.image_url || '',
      math_study_json: r.math_study_json || '',
      en_study_json: r.en_study_json || '',
      hist_study_json: r.hist_study_json || '',
      politics_study_json: r.politics_study_json || '',
      mathStudy: safeParseJsonOrNull(r.math_study_json),
      enStudy: safeParseJsonOrNull(r.en_study_json),
      histStudy: safeParseJsonOrNull(r.hist_study_json),
      politicsStudy: safeParseJsonOrNull(r.politics_study_json)
    };
  }

  let viewedStudyLog = {};
  if (taskRow && (!profileId || taskRow.profile_id === profileId)) {
    const pkt = safeParseJsonObj(taskRow.task_packet_json);
    viewedStudyLog = safeParseJsonObj(pkt.viewedStudyLog);
    const nowIso = new Date().toISOString();
    const prev = viewedStudyLog[cleanQId] && typeof viewedStudyLog[cleanQId] === 'object' ? viewedStudyLog[cleanQId] : {};
    viewedStudyLog[cleanQId] = {
      count: Number(prev.count || 0) + 1,
      firstViewedAt: prev.firstViewedAt || nowIso,
      lastViewedAt: nowIso
    };
    pkt.viewedStudyLog = viewedStudyLog;
    await db.prepare(
      `UPDATE art_daily_tasks SET task_packet_json = ?, updated_at = datetime('now') WHERE task_id = ?`
    ).bind(JSON.stringify(pkt), taskRow.task_id).run().catch(() => {});
  }

  return {
    question,
    viewedStudyLog,
    viewedStudyQIds: Object.keys(viewedStudyLog)
  };
}

export async function saveArtMicroNote(db, {
  ownerId = 'guest_demo',
  subjectKey = 'math',
  sourceQuestionId = '',
  title = '',
  contentMarkdown = '',
  contentJson = {}
} = {}) {
  const sid = String(ownerId || 'guest_demo').trim().slice(0, 64);
  const subj = SUBJECT_LABELS[subjectKey] ? subjectKey : 'math';
  const cleanTitle = String(title || `${SUBJECT_LABELS[subj]}名师微笔记精华`).trim().slice(0, 120);
  const cleanSrc = String(sourceQuestionId || '').trim().slice(0, 96);
  const payloadJson = JSON.stringify({
    ...(contentJson && typeof contentJson === 'object' ? contentJson : {}),
    markdown: String(contentMarkdown || '').slice(0, 8000)
  });

  if (cleanSrc) {
    const dup = await db.prepare(
      `SELECT id FROM student_study_notes WHERE student_id = ? AND subject = ? AND source_question_id = ? AND note_type = 'art_micro_note' LIMIT 1`
    ).bind(sid, subj, cleanSrc).first().catch(() => null);
    if (dup?.id) {
      return { saved: true, duplicate: true, noteId: dup.id };
    }
  }

  const noteId = `note_art_${crypto.randomUUID().slice(0, 12)}`;
  await db.prepare(
    `INSERT INTO student_study_notes (id, student_id, subject, source_question_id, note_type, title, content_json)
     VALUES (?, ?, ?, ?, 'art_micro_note', ?, ?)`
  ).bind(noteId, sid, subj, cleanSrc, cleanTitle, payloadJson).run();

  return { saved: true, duplicate: false, noteId };
}

// ==================== 8. 【昨日全部任务 · 逐题逐条闭环核验中枢】+ 专属错题本 + 特别死磕专区 ====================

export async function pickHomologousVariantIdsForWrongQ(db, {
  qId,
  subjectKey,
  manualNodeId = '',
  count = 2
} = {}) {
  const chosen = [];
  const seen = new Set([String(qId || '')]);
  if (manualNodeId) {
    const res = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
              math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank
       WHERE stage = 'senior' AND manual_node_id = ? AND q_id != ?
         AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
       ORDER BY CASE WHEN difficulty IN ('基础','中等') THEN 0 ELSE 1 END, q_id ASC
       LIMIT 16`
    ).bind(manualNodeId, qId).all().catch(() => ({ results: [] }));
    for (const r of (res?.results || [])) {
      if (!seen.has(r.q_id) && isArtSprintQuestionUsable(r)) {
        seen.add(r.q_id);
        chosen.push(r.q_id);
        if (chosen.length >= count) return chosen;
      }
    }
  }
  if (subjectKey) {
    const fbRes = await db.prepare(
      `SELECT q_id, subject_key, manual_node_id, question_type, stem_text, options_json, answer_text, analysis_text,
              math_study_json, en_study_json, hist_study_json, politics_study_json
       FROM question_bank
       WHERE stage = 'senior' AND subject_key = ? AND q_id != ?
         AND COALESCE(review_status, 'unreviewed') NOT IN ('discarded', 'invalid_incomplete', 'invalid_listening')
       ORDER BY CASE WHEN difficulty IN ('基础','中等') THEN 0 ELSE 1 END, q_id ASC
       LIMIT 24`
    ).bind(subjectKey, qId).all().catch(() => ({ results: [] }));
    for (const r of (fbRes?.results || [])) {
      if (!seen.has(r.q_id) && isArtSprintQuestionUsable(r)) {
        seen.add(r.q_id);
        chosen.push(r.q_id);
        if (chosen.length >= count) return chosen;
      }
    }
  }
  return chosen;
}

function formatTrajectoryText(historyArr = []) {
  if (!Array.isArray(historyArr) || !historyArr.length) return '尚无作答轨迹';
  return historyArr
    .map(ev => `${ev.date || '--'} ${ev.action || '记录'}${ev.detail ? `(${ev.detail})` : ''}`)
    .join(' → ');
}

export async function applyNextStageHandoffInD1(db, {
  profileRow,
  sourceTaskRow = null,
  todayTaskRow = null,
  todayDate = ''
} = {}) {
  if (!db || !profileRow?.profile_id) return null;
  const profileId = profileRow.profile_id;
  const today = (todayDate || defaultTodayShanghaiIso()).slice(0, 10);

  let targetTask = todayTaskRow;
  if (!targetTask) {
    const allTasksRes = await db.prepare(
      `SELECT * FROM art_daily_tasks WHERE profile_id = ? AND task_kind IN ('study', 'remedy') ORDER BY day_index ASC`
    ).bind(profileId).all().catch(() => ({ results: [] }));
    const studyRows = allTasksRes?.results || [];
    if (sourceTaskRow?.day_index !== undefined) {
      targetTask = studyRows.find(r => Number(r.day_index) > Number(sourceTaskRow.day_index)) || sourceTaskRow;
    } else {
      targetTask = studyRows.find(r => r.task_date >= today) || studyRows[0] || null;
    }
  }
  if (!targetTask) return null;

  const [stubbornRes, redRecitRes] = await Promise.all([
    db.prepare(
      `SELECT * FROM art_wrong_book WHERE profile_id = ? AND status = 'stubborn' ORDER BY wrong_count DESC, updated_at DESC`
    ).bind(profileId).all().catch(() => ({ results: [] })),
    db.prepare(
      `SELECT * FROM art_recitation_logs WHERE profile_id = ? AND is_red_light = 1 AND verify_status = 'pending' ORDER BY created_at DESC LIMIT 20`
    ).bind(profileId).all().catch(() => ({ results: [] }))
  ]);

  const stubbornRows = stubbornRes?.results || [];
  const redRecits = redRecitRes?.results || [];
  const priorityWrongQIds = stubbornRows.map(r => r.q_id).filter(Boolean);
  const priorityVariantQIds = [];
  const priorityNodeIds = [];
  const nodeSeen = new Set();
  for (const r of stubbornRows) {
    if (r.manual_node_id && !nodeSeen.has(r.manual_node_id)) {
      nodeSeen.add(r.manual_node_id);
      priorityNodeIds.push(r.manual_node_id);
    }
    for (const vq of safeParseJsonArray(r.variant_q_ids_json)) {
      if (vq && !priorityVariantQIds.includes(vq)) priorityVariantQIds.push(vq);
    }
  }
  const priorityRecitLogIds = redRecits.map(r => r.log_id).filter(Boolean);

  const offlineLessons = safeParseJsonArray(targetTask.offline_lessons_json);
  const prevPkt = safeParseJsonObj(targetTask.task_packet_json);
  const nextPkt = { ...prevPkt };
  let sched = safeParseJsonArray(targetTask.daily_schedule_json);
  let handoff;

  if (offlineLessons.length > 0) {
    nextPkt.priorityLectureNodeIds = priorityNodeIds;
    nextPkt.priorityLectureWrongQIds = priorityWrongQIds;
    nextPkt.priorityRecitLogIds = priorityRecitLogIds;
    if (priorityNodeIds.length) {
      await demoteNodesToRedInD1(db, {
        profileRow,
        nodeIds: priorityNodeIds,
        reasonLabel: '重点攻克（昨日错题死磕）',
        priorityTaskRow: targetTask
      }).catch(() => null);
    }
    handoff = {
      mode: 'offline_lecture',
      todayTaskId: targetTask.task_id,
      todayDate: targetTask.task_date,
      dayIndex: Number(targetTask.day_index),
      nodeCount: priorityNodeIds.length,
      wrongCount: priorityWrongQIds.length,
      variantCount: priorityVariantQIds.length,
      recitCount: priorityRecitLogIds.length,
      label: stubbornRows.length || redRecits.length
        ? `今日（Day ${targetTask.day_index} · ${targetTask.task_date}）已排面授 1 对 1：已自动把 ${priorityWrongQIds.length} 道错题对应 ${priorityNodeIds.length} 个考点置顶挂载至【本节优先讲评卡点】，并同步入老师备课讲义！`
        : `今日（Day ${targetTask.day_index} · ${targetTask.task_date}）面授 1 对 1 暂未新增昨日错题卡点。`,
      updatedAt: new Date().toISOString()
    };
    nextPkt.yesterdayHandoff = handoff;
    const nextPrepStatus = (stubbornRows.length > 0 && targetTask.teacher_prep_status === 'none')
      ? 'pending_lecture'
      : (targetTask.teacher_prep_status || 'none');
    await db.prepare(
      `UPDATE art_daily_tasks SET task_packet_json = ?, teacher_prep_status = ?, updated_at = datetime('now') WHERE task_id = ?`
    ).bind(JSON.stringify(nextPkt), nextPrepStatus, targetTask.task_id).run();
  } else {
    // 自主学习日：自动在今日作息表置顶插入【昨日错题重做 + 同型变式突破】专项任务包
    const filteredSched = sched.filter(r => r && r.slotId !== 'stubborn_breakthrough');
    if (stubbornRows.length > 0 || redRecits.length > 0) {
      const slotItem = {
        slotId: 'stubborn_breakthrough',
        time: '08:30 - 09:20',
        type: 'reclear',
        category: 'reclear',
        subjectKey: stubbornRows[0]?.subject_key || 'math',
        title: '🔴 昨日错题重做 + 同型变式突破专项包',
        detail: `先精读零基础解析再过关：待突破错题 ${priorityWrongQIds.length} 道 + 同型变式 ${priorityVariantQIds.length} 道 + 红灯背诵 ${priorityRecitLogIds.length} 条（不过关不消灯）`,
        minutes: 50
      };
      sched = [slotItem, ...filteredSched];
      nextPkt.stubbornTaskPack = {
        nodeIds: priorityNodeIds,
        wrongQIds: priorityWrongQIds,
        variantQIds: priorityVariantQIds,
        recitLogIds: priorityRecitLogIds
      };
    } else {
      sched = filteredSched;
      delete nextPkt.stubbornTaskPack;
    }
    handoff = {
      mode: 'self_study_pack',
      todayTaskId: targetTask.task_id,
      todayDate: targetTask.task_date,
      dayIndex: Number(targetTask.day_index),
      nodeCount: priorityNodeIds.length,
      wrongCount: priorityWrongQIds.length,
      variantCount: priorityVariantQIds.length,
      recitCount: priorityRecitLogIds.length,
      label: stubbornRows.length || redRecits.length
        ? `今日（Day ${targetTask.day_index} · ${targetTask.task_date}）为自主学习日：已在作息表置顶插入【昨日错题重做 + 同型变式突破】专项包（错题 ${priorityWrongQIds.length} 道 / 变式 ${priorityVariantQIds.length} 道 / 红灯背诵 ${priorityRecitLogIds.length} 条）！`
        : `今日（Day ${targetTask.day_index} · ${targetTask.task_date}）为自主学习日，暂无遗留昨日未过关任务。`,
      updatedAt: new Date().toISOString()
    };
    nextPkt.yesterdayHandoff = handoff;
    await db.prepare(
      `UPDATE art_daily_tasks SET daily_schedule_json = ?, task_packet_json = ?, updated_at = datetime('now') WHERE task_id = ?`
    ).bind(JSON.stringify(sched), JSON.stringify(nextPkt), targetTask.task_id).run();
  }

  return handoff;
}

export async function getYesterdayFullVerifyHub(db, {
  profileRow,
  activeTaskId = '',
  todayDate = '',
  loadSample = false
} = {}) {
  if (!db || !profileRow?.profile_id) {
    throw new Error('缺少冲刺档案 profileId。');
  }
  const profileId = profileRow.profile_id;
  const tasksRes = await db.prepare(
    `SELECT * FROM art_daily_tasks WHERE profile_id = ? ORDER BY day_index ASC`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  const allRows = tasksRes?.results || [];
  const studyRows = allRows.filter(r => (r.task_kind || 'study') === 'study' || r.task_kind === 'remedy');

  let activeRow = activeTaskId
    ? studyRows.find(r => r.task_id === activeTaskId)
    : null;
  if (!activeRow) {
    activeRow = studyRows.find(r => r.status === 'pending' || r.status === 'printed') || studyRows[0] || allRows[0] || null;
  }
  if (!activeRow) {
    return {
      isDay1Preview: true,
      sourceTask: null,
      activeTask: null,
      yesterdayQuestions: [],
      yesterdayRecitations: [],
      counts: { qTotal: 0, qRight: 0, qWrong: 0, qPending: 0, rPending: 0 },
      handoffInfo: null
    };
  }

  const prevCandidates = studyRows.filter(r => Number(r.day_index) < Number(activeRow.day_index));
  const prevRow = prevCandidates.length ? prevCandidates[prevCandidates.length - 1] : null;
  const isDay1Preview = !prevRow;
  const sourceRow = prevRow || activeRow;
  const activeDate = String(todayDate || activeRow.task_date || defaultTodayShanghaiIso()).slice(0, 10);
  const yesterdayDate = prevRow?.task_date || addDaysIso(activeDate, -1);

  // 1. 拉取前一个学习日（或 Day 1 样例演示）的全部刷题清单
  const sourceFmt = formatArtTaskRow(sourceRow);
  const pkt = safeParseJsonObj(sourceRow.task_packet_json);
  const customQs = Array.isArray(pkt.customQuestions) ? pkt.customQuestions : [];
  const bankQs = await hydrateTaskQuestions(db, sourceFmt.questionIds || [], sourceFmt.coreMotherQIds || []);
  const allSourceQs = [...bankQs, ...customQs];
  const verifiedMap = (pkt.verifiedQuestions && typeof pkt.verifiedQuestions === 'object') ? pkt.verifiedQuestions : {};
  const wrongSet = new Set(sourceFmt.wrongQIds || []);

  const wbRes = await db.prepare(
    `SELECT * FROM art_wrong_book WHERE profile_id = ?`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  const wbByQId = new Map((wbRes?.results || []).map(r => [r.q_id, r]));

  const yesterdayQuestions = allSourceQs.map((q, idx) => {
    const wb = wbByQId.get(q.qId);
    let vStatus = verifiedMap[q.qId] || (wrongSet.has(q.qId) ? 'wrong' : (sourceRow.status === 'graded' ? 'right' : 'pending'));
    return {
      seqNo: idx + 1,
      qId: q.qId,
      subjectKey: q.subjectKey,
      subjectLabel: q.subjectLabel || SUBJECT_LABELS[q.subjectKey] || q.subjectKey,
      manualNodeId: q.manualNodeId || '',
      manualNodeTitle: q.manualNodeTitle || '核心考点',
      difficulty: q.difficulty || '基础',
      questionType: q.questionType || '精选',
      stem: q.stem || '',
      options: Array.isArray(q.options) ? q.options : [],
      answer: q.answer || '',
      verifyStatus: vStatus,
      inWrongBook: Boolean(wb),
      wrongCount: Number(wb?.wrong_count || 0),
      passStreak: Number(wb?.pass_streak || 0),
      stubbornStatus: wb?.status || ''
    };
  });

  // 2. 自动拉取前一日应核验背诵项；若尚无记录（或处于 Day 1 样例载入），自动补齐，绝不显示 0 条空置
  let pendingRecitRes = await db.prepare(
    `SELECT * FROM art_recitation_logs
     WHERE profile_id = ? AND verify_due_date <= ? AND verify_status = 'pending'
     ORDER BY is_red_light DESC, created_at ASC`
  ).bind(profileId, activeDate).all().catch(() => ({ results: [] }));
  let yesterdayRecitations = pendingRecitRes?.results || [];

  if (!yesterdayRecitations.length || loadSample) {
    const existingAllRecRes = await db.prepare(
      `SELECT item_id FROM art_recitation_logs WHERE profile_id = ?`
    ).bind(profileId).all().catch(() => ({ results: [] }));
    const existingItemIds = new Set((existingAllRecRes?.results || []).map(r => r.item_id).filter(Boolean));
    const selectedSubj = safeParseJsonArray(profileRow.selected_subjects_json);
    const recSubjs = ['cn', 'en', 'politics', 'hist', 'geo'].filter(s => s === 'cn' || s === 'en' || !selectedSubj.length || selectedSubj.includes(s));

    const toSeed = [];
    for (const sk of recSubjs) {
      if (toSeed.length >= 5) break;
      const bkRes = await db.prepare(
        `SELECT * FROM art_recitation_bank WHERE subject_key = ? ORDER BY priority_weight DESC, item_id ASC LIMIT 12`
      ).bind(sk).all().catch(() => ({ results: [] }));
      for (const card of (bkRes?.results || [])) {
        if (!existingItemIds.has(card.item_id)) {
          existingItemIds.add(card.item_id);
          toSeed.push(card);
          break;
        }
      }
    }
    if (toSeed.length) {
      const prefixTag = isDay1Preview ? '[前一日样例待核验]' : `[Day ${sourceFmt.dayIndex} 昨日必背]`;
      const stmts = toSeed.map(card =>
        db.prepare(
          `INSERT INTO art_recitation_logs (
            log_id, profile_id, subject_key, item_id, track_type,
            title, content_text, source_q_id, assigned_date, verify_due_date, verify_status, is_red_light
          ) VALUES (?, ?, ?, ?, 'regular', ?, ?, ?, ?, ?, 'pending', 0)`
        ).bind(
          `art_yrec_${crypto.randomUUID().slice(0, 12)}`,
          profileId,
          card.subject_key,
          card.item_id,
          `${prefixTag} ${card.title}`,
          `${card.content_text}${card.memory_tip ? '\n💡 记忆要点：' + card.memory_tip : ''}`,
          card.source_q_id || '',
          yesterdayDate,
          activeDate
        )
      );
      await db.batch(stmts);
      pendingRecitRes = await db.prepare(
        `SELECT * FROM art_recitation_logs
         WHERE profile_id = ? AND verify_due_date <= ? AND verify_status = 'pending'
         ORDER BY is_red_light DESC, created_at ASC`
      ).bind(profileId, activeDate).all().catch(() => ({ results: [] }));
      yesterdayRecitations = pendingRecitRes?.results || [];
    }
  }

  const activeFmt = formatArtTaskRow(activeRow);
  const activePkt = safeParseJsonObj(activeRow.task_packet_json);
  const hasOfflineToday = (activeFmt.offlineLessons || []).length > 0;
  const handoffInfo = activePkt.yesterdayHandoff || {
    mode: hasOfflineToday ? 'offline_lecture' : 'self_study_pack',
    todayTaskId: activeFmt.taskId,
    todayDate: activeFmt.taskDate,
    dayIndex: activeFmt.dayIndex,
    label: hasOfflineToday
      ? `今日（Day ${activeFmt.dayIndex}）已排【面授 1 对 1 课】，核验勾选的错题对应考点将自动置顶为本节优先讲评卡点。`
      : `今日（Day ${activeFmt.dayIndex}）为【自主学习日】，核验勾选的错题将自动在作息表置顶生成专项突破任务包。`
  };

  return {
    isDay1Preview,
    sourceTask: sourceFmt,
    activeTask: activeFmt,
    yesterdayQuestions,
    yesterdayRecitations,
    counts: {
      qTotal: yesterdayQuestions.length,
      qRight: yesterdayQuestions.filter(q => q.verifyStatus === 'right').length,
      qWrong: yesterdayQuestions.filter(q => q.verifyStatus === 'wrong').length,
      qPending: yesterdayQuestions.filter(q => q.verifyStatus === 'pending').length,
      rPending: yesterdayRecitations.length
    },
    handoffInfo
  };
}

export async function verifyYesterdayQuestionItem(db, {
  profileRow,
  sourceTaskId,
  qId,
  status,
  todayTaskId = '',
  todayDate = ''
} = {}) {
  if (!profileRow?.profile_id || !sourceTaskId || !qId) {
    throw new Error('缺少核验所需的档案、任务或题目标识。');
  }
  if (status !== 'right' && status !== 'wrong') {
    throw new Error('核验状态必须明确为 right（做对）或 wrong（做错）。');
  }

  const sourceRow = await db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(sourceTaskId).first();
  if (!sourceRow) throw new Error('未找到对应的前一日任务单。');

  const today = (todayDate || defaultTodayShanghaiIso()).slice(0, 10);
  const mmdd = today.slice(5, 10);
  const pkt = safeParseJsonObj(sourceRow.task_packet_json);
  const verifiedQuestions = (pkt.verifiedQuestions && typeof pkt.verifiedQuestions === 'object') ? { ...pkt.verifiedQuestions } : {};
  verifiedQuestions[qId] = status;
  pkt.verifiedQuestions = verifiedQuestions;

  const wrongSet = new Set(safeParseJsonArray(sourceRow.wrong_q_ids_json));
  if (status === 'wrong') wrongSet.add(qId);
  else wrongSet.delete(qId);

  await db.prepare(
    `UPDATE art_daily_tasks SET wrong_q_ids_json = ?, task_packet_json = ?, updated_at = datetime('now') WHERE task_id = ?`
  ).bind(JSON.stringify([...wrongSet]), JSON.stringify(pkt), sourceRow.task_id).run();

  let wrongEntry = null;
  if (status === 'wrong') {
    const hydrated = await hydrateTaskQuestions(db, [qId], []);
    const qObj = hydrated[0] || {
      qId,
      subjectKey: 'math',
      manualNodeId: '',
      manualNodeTitle: '核心考点'
    };
    const manualNodeId = String(qObj.manualNodeId || '').trim();
    const nodeTitle = String(qObj.manualNodeTitle || (manualNodeId ? findManualNodeById(manualNodeId)?.title : '') || '核心考点');
    const existingWb = await db.prepare(
      `SELECT * FROM art_wrong_book WHERE profile_id = ? AND q_id = ?`
    ).bind(profileRow.profile_id, qId).first().catch(() => null);

    let variants = existingWb ? safeParseJsonArray(existingWb.variant_q_ids_json) : [];
    if (!variants.length) {
      variants = await pickHomologousVariantIdsForWrongQ(db, {
        qId,
        subjectKey: qObj.subjectKey || 'math',
        manualNodeId,
        count: 2
      });
    }

    const hist = existingWb ? safeParseJsonArray(existingWb.history_json) : [];
    const wrongDateTag = (sourceRow.task_date || today).slice(5, 10);
    hist.push({
      date: mmdd || wrongDateTag,
      action: existingWb ? '再次出错' : '首错入库',
      detail: `Day ${sourceRow.day_index} 昨日核验错题入死磕专区`
    });

    if (existingWb) {
      await db.prepare(
        `UPDATE art_wrong_book
         SET wrong_count = wrong_count + 1,
             pass_streak = 0,
             status = 'stubborn',
             round1_orig_passed = 0,
             round1_variant_passed = 0,
             last_wrong_date = ?,
             variant_q_ids_json = ?,
             history_json = ?,
             updated_at = datetime('now')
         WHERE wrong_id = ?`
      ).bind(today, JSON.stringify(variants), JSON.stringify(hist), existingWb.wrong_id).run();
      wrongEntry = await db.prepare(`SELECT * FROM art_wrong_book WHERE wrong_id = ?`).bind(existingWb.wrong_id).first();
    } else {
      const wrongId = `wb_${crypto.randomUUID().slice(0, 12)}`;
      await db.prepare(
        `INSERT INTO art_wrong_book (
          wrong_id, profile_id, q_id, subject_key, manual_node_id, node_title,
          first_wrong_date, last_wrong_date, wrong_count, pass_streak, status,
          round1_orig_passed, round1_variant_passed, variant_q_ids_json, history_json, source_task_id
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1, 0, 'stubborn', 0, 0, ?, ?, ?)`
      ).bind(
        wrongId,
        profileRow.profile_id,
        qId,
        qObj.subjectKey || 'math',
        manualNodeId,
        nodeTitle,
        sourceRow.task_date || today,
        today,
        JSON.stringify(variants),
        JSON.stringify(hist),
        sourceRow.task_id
      ).run();
      wrongEntry = await db.prepare(`SELECT * FROM art_wrong_book WHERE wrong_id = ?`).bind(wrongId).first();
    }

    if (manualNodeId) {
      const targetRow = todayTaskId
        ? await db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(todayTaskId).first().catch(() => null)
        : null;
      await demoteNodesToRedInD1(db, {
        profileRow,
        nodeIds: [manualNodeId],
        reasonLabel: '重点攻克（死磕锁定）',
        priorityTaskRow: targetRow
      }).catch(() => null);
    }
  }

  const targetRow = todayTaskId
    ? await db.prepare(`SELECT * FROM art_daily_tasks WHERE task_id = ?`).bind(todayTaskId).first().catch(() => null)
    : null;
  const handoff = await applyNextStageHandoffInD1(db, {
    profileRow,
    sourceTaskRow: sourceRow,
    todayTaskRow: targetRow,
    todayDate: today
  }).catch(() => null);
  const lightSummary = await getProfileLightSummary(db, profileRow, { ensureInit: true }).catch(() => null);

  return {
    status,
    qId,
    wrongEntry,
    handoff,
    lightSummary
  };
}

export async function getWrongBookAndStubbornZone(db, {
  profileRow,
  subjectKey = 'all',
  status = 'all'
} = {}) {
  if (!db || !profileRow?.profile_id) {
    return { items: [], stubbornItems: [], clearedItems: [], redRecitations: [], stats: { total: 0, stubbornCount: 0, clearedCount: 0, redRecitCount: 0, bySubject: {} } };
  }
  const profileId = profileRow.profile_id;
  const allRowsRes = await db.prepare(
    `SELECT * FROM art_wrong_book WHERE profile_id = ? ORDER BY CASE WHEN status = 'stubborn' THEN 0 ELSE 1 END, wrong_count DESC, updated_at DESC`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  const allRows = allRowsRes?.results || [];

  const allQIds = [];
  for (const r of allRows) {
    if (r.q_id) allQIds.push(r.q_id);
    for (const v of safeParseJsonArray(r.variant_q_ids_json)) {
      if (v) allQIds.push(v);
    }
  }
  const mockIds = allQIds.filter(id => id.startsWith('jkj:'));
  const weeklyIds = allQIds.filter(id => id.startsWith('gwk:'));
  const hydrated = allQIds.length
    ? await hydrateTaskQuestions(db, allQIds.filter(id => !id.startsWith('jkj:') && !id.startsWith('gwk:')), [], { includeDeepStudy: true }) : [];
  if (mockIds.length && profileRow.student_id) {
    const mockRows = await db.prepare(`WITH originals AS (
      SELECT w.*,ROW_NUMBER() OVER(PARTITION BY w.wrong_key ORDER BY w.graded_at DESC,w.attempt_id DESC) rank
      FROM art_mock_wrong_questions w WHERE w.student_id=? AND w.wrong_key IN (SELECT value FROM json_each(?))
    ) SELECT * FROM originals WHERE rank=1`).bind(profileRow.student_id,JSON.stringify(mockIds)).all();
    for (const row of mockRows.results || []) {
      const q = wrongQuestionForReview(row);
      const nodeId = q.nodeIds[0] || '';
      hydrated.push({ ...q, subjectKey: q.subject, itemKind: 'question', questionType: q.kind, options: q.choices,
        answer: Array.isArray(q.answer) ? q.answer.join('、') : q.answer, analysis: q.explanation,
        manualNodeId: nodeId, manualNodeTitle: findManualNodeById(nodeId)?.title || '' });
    }
  }
  if (weeklyIds.length && profileRow.student_id) {
    const weeklyRows = await db.prepare(`SELECT w.* FROM art_gaokao_weekly_wrongs w
      WHERE w.student_id=? AND w.wrong_key IN (SELECT value FROM json_each(?))`)
      .bind(profileRow.student_id, JSON.stringify(weeklyIds)).all();
    for (const row of weeklyRows.results || []) {
      const question = gaokaoWeeklyWrongQuestion(row);
      const nodeId = question.nodeIds[0] || '';
      hydrated.push({ ...question, subjectKey: question.subject, itemKind: 'question', questionType: question.kind,
        options: question.choices, answer: Array.isArray(question.answer) ? question.answer.join('、') : question.answer,
        analysis: question.explanation, manualNodeId: nodeId, manualNodeTitle: findManualNodeById(nodeId)?.title || '' });
    }
  }
  const qMap = new Map(hydrated.map(q => [q.qId, q]));

  const formattedAll = allRows.map(r => {
    const history = safeParseJsonArray(r.history_json);
    const variantIds = safeParseJsonArray(r.variant_q_ids_json);
    return {
      wrongId: r.wrong_id,
      profileId: r.profile_id,
      qId: r.q_id,
      subjectKey: r.subject_key,
      subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
      manualNodeId: r.manual_node_id || '',
      nodeTitle: r.node_title || '核心考点',
      firstWrongDate: r.first_wrong_date || '',
      lastWrongDate: r.last_wrong_date || '',
      wrongCount: Number(r.wrong_count || 1),
      passStreak: Number(r.pass_streak || 0),
      status: r.status || 'stubborn',
      round1OrigPassed: Boolean(r.round1_orig_passed),
      round1VariantPassed: Boolean(r.round1_variant_passed),
      round1PassedDate: r.round1_passed_date || '',
      nextRetestDate: r.next_retest_date || '',
      teacherNote: r.teacher_note || '',
      history,
      trajectoryText: formatTrajectoryText(history),
      origQuestion: qMap.get(r.q_id) || null,
      variantQuestions: variantIds.map(id => qMap.get(id)).filter(Boolean)
    };
  });

  const cleanSubj = (subjectKey && subjectKey !== 'all' && SUBJECT_LABELS[subjectKey]) ? subjectKey : 'all';
  const cleanStatus = ['stubborn', 'cleared'].includes(status) ? status : 'all';
  const filtered = formattedAll.filter(it => {
    if (cleanSubj !== 'all' && it.subjectKey !== cleanSubj) return false;
    if (cleanStatus !== 'all' && it.status !== cleanStatus) return false;
    return true;
  });

  const redRecitRes = await db.prepare(
    `SELECT * FROM art_recitation_logs
     WHERE profile_id = ? AND is_red_light = 1 AND verify_status = 'pending'
     ORDER BY created_at DESC LIMIT 40`
  ).bind(profileId).all().catch(() => ({ results: [] }));
  const redRecitations = (redRecitRes?.results || []).filter(r => cleanSubj === 'all' || r.subject_key === cleanSubj);

  const bySubject = {};
  for (const it of formattedAll) {
    bySubject[it.subjectKey] = (bySubject[it.subjectKey] || 0) + 1;
  }

  return {
    items: filtered,
    stubbornItems: formattedAll.filter(x => x.status === 'stubborn'),
    clearedItems: formattedAll.filter(x => x.status === 'cleared'),
    redRecitations,
    stats: {
      total: formattedAll.length,
      stubbornCount: formattedAll.filter(x => x.status === 'stubborn').length,
      clearedCount: formattedAll.filter(x => x.status === 'cleared').length,
      redRecitCount: (redRecitRes?.results || []).length,
      bySubject
    }
  };
}

export async function submitStubbornPassAttempt(db, {
  profileRow,
  wrongId,
  origPassed = false,
  variantPassed = false,
  isNextDayRetest = false,
  eventId,
  teacherNote = undefined
} = {}) {
  if (!db || !profileRow?.profile_id || !wrongId) {
    throw new Error('缺少错题标识 wrongId。');
  }
  const row = await db.prepare(
    `SELECT * FROM art_wrong_book WHERE wrong_id = ? AND profile_id = ?`
  ).bind(wrongId, profileRow.profile_id).first();
  if (!row) throw new Error('未找到对应错题档案记录。');

  const today = defaultTodayShanghaiIso();
  const mmdd = today.slice(5, 10);
  const hist = safeParseJsonArray(row.history_json);
  const nextNote = teacherNote !== undefined ? String(teacherNote || '').trim().slice(0, 1000) : (row.teacher_note || '');

  if (eventId !== undefined && (typeof eventId !== 'string' || !/^[a-zA-Z0-9_.:-]{1,120}$/.test(eventId))) {
    throw new Error('核验事件编号无效。');
  }
  const conflict = message => Object.assign(new Error(message), { status: 409 });
  const outcome = [origPassed, variantPassed, isNextDayRetest].map(Number).join('');
  const eventKey = eventId || 'legacy:' + today + ':' + outcome;
  function replay(current, history) {
    const duplicate = history.find(event => event.eventId === eventKey);
    if (!duplicate) return null;
    if (duplicate.outcome !== outcome) throw conflict('该核验编号已经用于其他作答。');
    return { roundCompleted: duplicate.roundCompleted, replayed: true, updatedEntry: {
      ...current, wrongId, passStreak: Number(current.pass_streak || 0), history
    } };
  }
  const previous = replay(row, hist);
  if (previous) return previous;
  if (row.status === 'cleared') throw conflict('该错题已通过复测，请刷新。');
  const due = [row.next_retest_date, row.round1_passed_date && addDaysIso(row.round1_passed_date, 1)].filter(Boolean).sort().at(-1);
  if (Number(row.pass_streak) === 1 && (!due || today < due)) {
    throw conflict(due ? `第 1 轮已过关，正式复测于 ${due} 开放。当堂订正不计分。` : '复测日期缺失，请联系老师核对。');
  }
  let nextStatus = row.status || 'stubborn';
  let nextStreak = Number(row.pass_streak || 0);
  let r1Orig = Number(row.round1_orig_passed || 0);
  let r1Var = Number(row.round1_variant_passed || 0);
  let r1Date = row.round1_passed_date || '';
  let nextRetest = row.next_retest_date || '';
  let nextWrongCnt = Number(row.wrong_count || 1);
  let lastWrong = row.last_wrong_date || today;
  let roundCompleted = 'failed';

  if (!origPassed || !variantPassed) {
    nextStreak = 0;
    r1Orig = 0;
    r1Var = 0;
    nextStatus = 'stubborn';
    nextWrongCnt += 1;
    lastWrong = today;
    hist.push({
      date: mmdd,
      action: '死磕未过关',
      detail: '原题或变式题未全对，重置连对并继续红灯锁定'
    });
  } else if (nextStreak < 1 || !r1Orig || !r1Var) {
    // 第1轮：原题重做 + 同型变式均做对 -> 进入次日复测等待期，仍保持 stubborn 与红灯锁定
    nextStreak = 1;
    r1Orig = 1;
    r1Var = 1;
    r1Date = today;
    nextRetest = addDaysIso(today, 1);
    nextStatus = 'stubborn';
    roundCompleted = 'round1';
    hist.push({
      date: mmdd,
      action: '变式练(第1轮过关)',
      detail: '原题与同型变式均已过关，待次日复测'
    });
  } else {
    // 第2轮：次日复测再次通过 -> 连续2轮过关，正式移出死磕专区！
    nextStreak = 2;
    nextStatus = 'cleared';
    roundCompleted = 'round2_cleared';
    hist.push({
      date: mmdd,
      action: '复测通关(第2轮)',
      detail: '连续2轮过关，移出特别死磕专区'
    });
  }

  Object.assign(hist.at(-1), { eventId: eventKey, outcome, roundCompleted, day: today });
  const saved = await db.prepare(
    `UPDATE art_wrong_book
     SET wrong_count = ?, pass_streak = ?, status = ?,
         round1_orig_passed = ?, round1_variant_passed = ?, round1_passed_date = ?, next_retest_date = ?,
         last_wrong_date = ?, teacher_note = ?, history_json = ?, updated_at = datetime('now')
     WHERE wrong_id = ? AND profile_id = ? AND history_json = ? AND status = ? AND teacher_note IS ?`
  ).bind(
    nextWrongCnt, nextStreak, nextStatus,
    r1Orig, r1Var, r1Date, nextRetest,
    lastWrong, nextNote, JSON.stringify(hist),
    wrongId, profileRow.profile_id, row.history_json, row.status, row.teacher_note
  ).run();
  if (!saved.meta?.changes) {
    const latest = await db.prepare('SELECT * FROM art_wrong_book WHERE wrong_id = ? AND profile_id = ?')
      .bind(wrongId, profileRow.profile_id).first();
    const concurrent = latest && replay(latest, safeParseJsonArray(latest.history_json));
    if (concurrent) return concurrent;
    throw conflict('核验记录已在其他设备变更，请刷新后核对。');
  }

  let autoUnlockedGreenNode = false;
  if (nextStatus === 'cleared' && row.manual_node_id) {
    const lkMap = await getStubbornLockedNodeMap(db, profileRow.profile_id).catch(() => new Map());
    if (!lkMap.has(row.manual_node_id)) {
      const clrRes = await clearLightNodesInD1(db, {
        profileRow,
        nodeIds: [row.manual_node_id],
        variantPassed: true,
        recitationPassed: true,
        clearedDate: today
      }).catch(() => null);
      if (clrRes && Number(clrRes.clearedCount || 0) >= 0) {
        autoUnlockedGreenNode = true;
      }
    }
  } else if (roundCompleted === 'failed' && row.manual_node_id) {
    await demoteNodesToRedInD1(db, {
      profileRow,
      nodeIds: [row.manual_node_id],
      reasonLabel: '重点攻克（死磕锁定）'
    }).catch(() => null);
  }

  await applyNextStageHandoffInD1(db, { profileRow, todayDate: today }).catch(() => null);
  const lightSummary = await getProfileLightSummary(db, profileRow, { ensureInit: false }).catch(() => null);
  const updatedRow = await db.prepare(`SELECT * FROM art_wrong_book WHERE wrong_id = ?`).bind(wrongId).first();
  const updatedHist = safeParseJsonArray(updatedRow?.history_json);

  return {
    roundCompleted,
    autoUnlockedGreenNode,
    updatedEntry: updatedRow ? {
      ...updatedRow,
      wrongId: updatedRow.wrong_id,
      passStreak: Number(updatedRow.pass_streak || 0),
      wrongCount: Number(updatedRow.wrong_count || 1),
      trajectoryText: formatTrajectoryText(updatedHist),
      history: updatedHist
    } : null,
    lightSummary
  };
}

export async function updateWrongBookTeacherNote(db, {
  profileId,
  wrongId,
  teacherNote = ''
} = {}) {
  if (!db || !profileId || !wrongId) throw new Error('缺少错题更新参数。');
  const clean = String(teacherNote || '').trim().slice(0, 1200);
  await db.prepare(
    `UPDATE art_wrong_book SET teacher_note = ?, updated_at = datetime('now') WHERE wrong_id = ? AND profile_id = ?`
  ).bind(clean, wrongId, profileId).run();
  return { ok: true, wrongId, teacherNote: clean };
}
