import { TRAINING } from './art-training-calendar.mjs';
import { archiveRecitationDraft, checkReplay, draftGuard, staleDraft } from './art-study-progress.mjs';
import { accuracyLight } from './accuracy-light.mjs';
import { addDaysIso } from '../art-sprint-engine.mjs';

const COURSES = Object.freeze({
  '100d': { attempts: 'art_quiz_attempts', progress: 'art_100d_progress', catalog: 'art_100d_items', itemId: 'item_id' },
  '120d': { attempts: 'art_quiz_attempts', progress: 'art_120d_progress', catalog: TRAINING, itemId: 'question_id' },
  '100d-review': { attempts: 'art_100d_review_attempts', progress: 'art_100d_review_progress',
    catalog: 'art_100d_review_items', itemId: 'item_id', personal: true }
});

export const ART_QUIZ_MODES = new Set(['initial', 'wrong_only', 'full_retry']);

// Daily courses share Shanghai teaching dates. A same-day correction is
// deliberately client-only and never opens a second scored attempt.
export function reviewTiming(progress, today) {
  if (!progress?.last_attempt_on) return {};
  const tomorrow = addDaysIso(progress.last_attempt_on, 1);
  const nextReviewAt = progress.review_open_on > tomorrow ? progress.review_open_on : tomorrow;
  return { nextReviewAt, canRetest: nextReviewAt <= today };
}

export function requireReviewDate(progress, today) {
  const timing = reviewTiming(progress, today);
  if (timing.canRetest === false) throw failure('review_not_open',
    '正式复测于 ' + timing.nextReviewAt + ' 开放。现在可以在过关结果中即时订正，不计分、不变灯。');
}

function courseTables(course) {
  if (!Object.hasOwn(COURSES, course)) throw new Error('Unknown Art curriculum');
  return COURSES[course];
}

function failure(code, message, status = 409, fields = {}) {
  return Object.assign(new Error(message), { code, status }, fields);
}

function rowToAttempt(row) {
  if (!row) return null;
  return {
    attemptId: row.attempt_id, course: row.course, studentId: row.student_id,
    dayIndex: row.day_index, subjectKey: row.subject_key, mode: row.mode, state: row.state,
    itemIds: JSON.parse(row.item_ids_json), progressVersion: row.progress_version,
    result: row.result_json ? JSON.parse(row.result_json) : null
  };
}

export function publicQuiz(attempt) {
  if (!attempt) return null;
  const { attemptId, dayIndex, subjectKey, mode } = attempt;
  return { attemptId, dayIndex, subjectKey, mode };
}

export async function getActiveQuiz(db, course, studentId) {
  if (!studentId) return null;
  const table = courseTables(course).attempts;
  return rowToAttempt(await db.prepare(
    `SELECT * FROM ${table} WHERE course = ? AND student_id = ? AND state = 'active'`
  ).bind(course, studentId).first());
}

export async function rejectWhileQuizActive(db, course, studentId) {
  const activeQuiz = publicQuiz(await getActiveQuiz(db, course, studentId));
  if (activeQuiz) {
    throw failure('quiz_in_progress', '当前正在闭卷过关，请先提交或退出本次答卷。', 409, { activeQuiz });
  }
}

export async function getQuizAttempt(db, course, studentId, attemptId) {
  if (typeof attemptId !== 'string' || !/^[a-f0-9-]{36}$/.test(attemptId)) return null;
  return rowToAttempt(await db.prepare(
    `SELECT * FROM ${courseTables(course).attempts} WHERE course = ? AND student_id = ? AND attempt_id = ?`
  ).bind(course, studentId, attemptId).first());
}

export async function getSubmittedQuiz(db, course, studentId, { dayIndex, subjectKey, attemptId }) {
  const sql = `SELECT * FROM ${courseTables(course).attempts} WHERE course = ? AND student_id = ? AND day_index = ? AND subject_key = ? AND state = 'submitted'`;
  const query = attemptId
    ? db.prepare(sql + ' AND attempt_id = ?').bind(course, studentId, dayIndex, subjectKey, attemptId)
    : db.prepare(sql + ` AND json_extract(result_json,'$.short') IS NOT 1 ORDER BY submitted_at DESC, progress_version DESC, rowid DESC LIMIT 1`).bind(course, studentId, dayIndex, subjectKey);
  return rowToAttempt(await query.first());
}

function sameScope(attempt, selection) {
  return attempt.dayIndex === selection.dayIndex && attempt.subjectKey === selection.subjectKey && attempt.mode === selection.mode;
}

function checkResume(attempt, selection) {
  if (sameScope(attempt, selection)) return attempt;
  throw failure('quiz_in_progress', '另一份答卷还未提交。请先继续或退出那份答卷。', 409,
    { activeQuiz: publicQuiz(attempt) });
}

export async function openQuiz(db, selection) {
  const { course, studentId, dayIndex, subjectKey, mode, itemIds, progressVersion } = selection;
  const tables = courseTables(course);
  if (!ART_QUIZ_MODES.has(mode) || !Array.isArray(itemIds) || !itemIds.length || !Number.isInteger(progressVersion)) {
    throw failure('invalid_quiz', '本次过关题目或方式无效。', 400);
  }
  const current = await getActiveQuiz(db, course, studentId);
  if (current) return checkResume(current, selection);
  const id = crypto.randomUUID();
  const heldGuard = course === '120d' ? ` AND NOT EXISTS (
    SELECT 1 FROM art_quiz_attempts a WHERE a.course='120d' AND a.student_id=? AND a.day_index=?
    AND a.subject_key=? AND a.progress_version=? AND a.state='submitted'
    AND json_extract(a.result_json,'$.awaitingTeacher')=1
    AND NOT EXISTS (SELECT 1 FROM art_quiz_attempts b WHERE b.course=a.course AND b.student_id=a.student_id
      AND b.day_index=a.day_index AND b.subject_key=a.subject_key AND b.rowid>a.rowid AND b.state<>'abandoned'))` : '';
  await db.prepare(`INSERT OR IGNORE INTO ${tables.attempts}
    (attempt_id, course, student_id, day_index, subject_key, mode, item_ids_json, progress_version)
    SELECT ?, ?, ?, ?, ?, ?, ?, ?
    WHERE COALESCE((SELECT version FROM ${tables.progress}
      WHERE student_id = ? AND day_index = ? AND subject_key = ?), 0) = ?${heldGuard}`)
    .bind(id, course, studentId, dayIndex, subjectKey, mode, JSON.stringify(itemIds), progressVersion,
      studentId, dayIndex, subjectKey, progressVersion,
      ...(heldGuard ? [studentId,dayIndex,subjectKey,progressVersion] : [])).run();
  const opened = await getActiveQuiz(db, course, studentId);
  if (!opened) throw failure('stale_progress', '过关成绩已更新，请刷新当天任务。');
  return checkResume(opened, selection);
}

export async function abandonQuiz(db, course, studentId, attemptId) {
  const attempt = await getQuizAttempt(db, course, studentId, attemptId);
  if (!attempt) throw failure('quiz_not_found', '找不到这份答卷。', 404);
  if (attempt.state === 'submitted') throw failure('quiz_already_submitted', '本次答卷已经提交。');
  const close = db.prepare(`UPDATE ${courseTables(course).attempts} SET state = 'abandoned'
    WHERE attempt_id = ? AND student_id = ? AND course = ? AND state = 'active'`).bind(attemptId, studentId, course);
  const result = course === '100d' || course === '100d-review'
    ? (await db.batch([archiveRecitationDraft(db, studentId, course, attemptId), close]))[1]
    : await close.run();
  if (!result.meta.changes && (await getQuizAttempt(db, course, studentId, attemptId))?.state === 'submitted') {
    throw failure('quiz_already_submitted', '本次答卷已经提交。');
  }
  return { ok: true };
}

async function digest(value) {
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('');
}

export function decisionGuard(attempt) {
  return attempt.course === '120d' && attempt.result?.canSelfScore
    ? { sql: " AND coalesce(json_extract(result_json,'$.selfDecisions'),'{}')=?",
        params:[JSON.stringify(attempt.result.selfDecisions || {})] }
    : { sql:'', params:[] };
}

export function blankStats(items) {
  let correct = 0, wrong = 0, unknown = 0;
  for (const item of items) {
    for (const part of item.parts) {
      if (part.correct === true) correct++;
      else if (part.correct === false) wrong++;
      else unknown++;
    }
  }
  return { correct, wrong, unknown, total: correct + wrong + unknown };
}

// Unreviewed work is neither right nor wrong. Keep total for worksheet identity.
export function quizScoreSummary(items) {
  const graded = items.filter(item => item.graded !== false);
  const pendingIds = items.filter(item => item.graded === false).map(item => item.id);
  const passed = item => item.cardStatus ? item.cardStatus === 'passed' && item.correct === true : item.correct === true;
  const missed = graded.filter(item => !passed(item));
  const partialIds = missed.filter(item => item.cardStatus === 'partial').map(item => item.id);
  const failedIds = missed.filter(item => item.cardStatus !== 'partial').map(item => item.id);
  const wrongIds = missed.map(item => item.id);
  const gradedCount = graded.length;
  const correct = gradedCount - wrongIds.length;
  const automatic = graded.filter(item => !item.reviewSource && item.statusSource !== 'self');
  const cardStats = { passed: correct, partial: partialIds.length, failed: failedIds.length, pending: pendingIds.length, total: items.length };
  let light = 'pending';
  if (gradedCount) {
    const baseLight = accuracyLight(correct, gradedCount);
    light = baseLight === 'red' && failedIds.length === 0 && partialIds.length > 0 ? 'yellow' : baseLight;
  }
  return { total: items.length, correct, wrong: wrongIds.length, wrongIds,
    ...(partialIds.length ? { partialIds } : {}), ...(failedIds.length ? { failedIds } : {}),
    cardStats,
    gradedCount, autoGradedCount: automatic.length, autoMaxScore: automatic.length,
    autoScore: automatic.filter(passed).length,
    pendingCount: pendingIds.length, ...(pendingIds.length ? { pendingIds } : {}),
    canSelfScore: false, awaitingTeacher: pendingIds.length > 0,
    light };
}

export function quizResultJson(result) {
  const json = JSON.stringify(result);
  if (new TextEncoder().encode(json).length > 1_800_000) {
    throw failure('review_too_large', '答卷过大，请精简笔迹后重试。作答仍保留在当前页面。', 413);
  }
  return json;
}

function compactStudentAnswer(item, attemptId) {
  const raw = item.studentAnswer;
  if (raw && typeof raw === 'object' && raw.type === 'handwriting') {
    return { type: 'handwriting', attemptId:raw.attemptId || attemptId, itemId:raw.itemId || item.id };
  }
  if (item.reviewInk) return { type: 'handwriting', attemptId, itemId: item.id };
  if (Array.isArray(raw) || typeof raw === 'string') return raw;
  return undefined;
}

export function buildLastSubmissionJson({ attemptId, mode, items, gradedCount, pendingCount, pendingIds, reviewCarry, cardStats }) {
  return JSON.stringify({
    attemptId, mode,
    ...(cardStats ? { cardStats } : {}),
    ...(pendingCount ? { autoGradedCount: gradedCount, pendingCount, pendingIds, awaitingTeacher: true } : {}),
    ...(reviewCarry?.length ? { reviewCarry } : {}),
    items: items.map(item => {
      const { id, correct, graded, parts, reviewSource, cardStatus, statusSource, missedPoints, missedPointIndexes, totalCount } = item;
      const studentAnswer = compactStudentAnswer(item, attemptId);
      const hasMeta = cardStatus || statusSource || missedPoints?.length || missedPointIndexes?.length;
      return {
        id, correct, ...(reviewSource && { reviewSource }), ...(graded === false ? { graded: false } : {}),
        ...(cardStatus ? { cardStatus } : {}),
        ...(statusSource ? { statusSource } : {}),
        ...(Array.isArray(missedPoints) && missedPoints.length ? { missedPoints: missedPoints } : {}),
        ...(Array.isArray(missedPointIndexes) && missedPointIndexes.length ? { missedPointIndexes: missedPointIndexes } : {}),
        ...(hasMeta && Number.isFinite(totalCount) ? { totalKeyPoints: totalCount } : {}),
        ...(studentAnswer !== undefined ? { studentAnswer } : {}),
        parts: parts?.map(({ submitted, correct: partCorrect, pendingReview }) => ({
          submitted, correct: partCorrect, ...(pendingReview ? { pendingReview: true } : {})
        })) || []
      };
    })
  });
}

export async function commitQuiz(db, { attempt, allItemIds, day, reviewOpenOn, items, answerDigest, revision, teacherReview, reviewCarry, extraResult }) {
  const { attemptId, course, studentId, dayIndex, subjectKey, mode, progressVersion } = attempt;
  const recheck = teacherReview && attempt.state === 'submitted' && attempt.result?.awaitingTeacher;
  if (attempt.state === 'submitted' && !recheck) return attempt.result;
  const decisions = decisionGuard(attempt);
  const stateGuard = recheck ? "state='submitted' AND json_extract(result_json,'$.awaitingTeacher')=1" : "state='active'" + decisions.sql;
  if (!recheck && attempt.state !== 'active') throw failure('quiz_closed', '这份答卷已经退出，请重新开始。');
  if (!allItemIds.length || items.length !== allItemIds.length || items.some((item, index) => {
    if (item.id !== allItemIds[index]) return true;
    return item.graded === false ? teacherReview || item.correct !== null : typeof item.correct !== 'boolean';
  })) {
    throw failure('quiz_changed', '题目已更新，请退出并重新打开过关。');
  }

  const tables = courseTables(course);
  const attemptCount = progressVersion + 1;
  const snapshot = {
    ...(extraResult || {}),
    ...(answerDigest ? { answerDigest } : {}),
    ...(recheck ? { reviewSource:'teacher', reviewedAt:new Date().toISOString(), reviewedBy:teacherReview } : {}),
    attemptId, dayIndex, subjectKey, mode, attemptCount, items, ...quizScoreSummary(items)
  };
  const { total, pendingCount, pendingIds, gradedCount, light, wrongIds, cardStats } = snapshot;
  const resultJson = quizResultJson(snapshot);
  // 120d already froze the draft. A teacher only reviews a submitted sheet.
  const guard = course === '120d' || recheck ? { sql: '', params: [] } : draftGuard(course, studentId, attemptId, revision);
  if (!gradedCount) {
    // Close the quiz without creating a zero score or overwriting a previous light.
    const change = await db.prepare(`UPDATE ${tables.attempts} SET state='submitted', submitted_at=datetime('now'), result_json=?
      WHERE attempt_id=? AND student_id=? AND course=? AND state='active' ${guard.sql}
      AND COALESCE((SELECT version FROM ${tables.progress} WHERE student_id=? AND day_index=? AND subject_key=?),0)=?`)
      .bind(resultJson, attemptId, studentId, course, ...guard.params, studentId, dayIndex, subjectKey, progressVersion).run();
    if (change.meta.changes) return snapshot;
    const saved = await getQuizAttempt(db, course, studentId, attemptId);
    if (saved?.state === 'submitted') return checkReplay(saved.result, answerDigest);
    if (saved?.state === 'active' && guard.sql) staleDraft();
    throw failure('quiz_changed', '答卷状态已更新，请重新打开。');
  }
  const lastSubmission = buildLastSubmissionJson({
    attemptId, mode, items, gradedCount, pendingCount, pendingIds, reviewCarry, cardStats
  });
  const wrongJson = JSON.stringify(wrongIds);
  const optionalColumns = course === '120d' ? ', review_open_on, submission_hash' : '';
  const optionalValues = course === '120d' ? [reviewOpenOn || day, await digest(resultJson)] : [];
  const optionalUpdate = course === '120d' ? ', review_open_on = excluded.review_open_on, submission_hash = excluded.submission_hash' : '';
  const catalogOwner = tables.personal ? 'AND student_id = ?' : '';
  const catalogParams = tables.personal ? [studentId] : [];
  const progressGuardSql = recheck
    ? `(COALESCE((SELECT version FROM ${tables.progress} WHERE student_id = ? AND day_index = ? AND subject_key = ?), 0) = ?
        OR EXISTS (SELECT 1 FROM ${tables.progress} WHERE student_id = ? AND day_index = ? AND subject_key = ?
          AND version = ? AND json_extract(last_submission_json, '$.attemptId') = ?))`
    : `COALESCE((SELECT version FROM ${tables.progress} WHERE student_id = ? AND day_index = ? AND subject_key = ?), 0) = ?`;
  const progressGuardParams = recheck
    ? [studentId, dayIndex, subjectKey, progressVersion, studentId, dayIndex, subjectKey, attemptCount, attemptId]
    : [studentId, dayIndex, subjectKey, progressVersion];

  const writeProgress = db.prepare(`INSERT INTO ${tables.progress}
    (student_id, day_index, subject_key, total, wrong_ids, light, version, graded_on, last_attempt_on,
     attempt_count, last_submission_json, wrong_item_ids_json${optionalColumns})
    SELECT ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?${optionalValues.map(() => ', ?').join('')}
    WHERE EXISTS (SELECT 1 FROM ${tables.attempts} WHERE attempt_id = ? AND course = ? AND student_id = ? AND ${stateGuard})
      AND ${progressGuardSql}
      AND (SELECT json_group_array(card_id) FROM (
        SELECT ${tables.itemId} AS card_id FROM ${tables.catalog}
        WHERE ${course === '120d' ? 'training_day' : 'day_index'} = ? AND subject_key = ? ${catalogOwner} ORDER BY sequence
      )) = ? ${guard.sql}
    ON CONFLICT(student_id, day_index, subject_key) DO UPDATE SET
      total = excluded.total, wrong_ids = excluded.wrong_ids, light = excluded.light, version = excluded.version,
      graded_on = excluded.graded_on, last_attempt_on = excluded.last_attempt_on, attempt_count = excluded.attempt_count,
      last_submission_json = excluded.last_submission_json, wrong_item_ids_json = excluded.wrong_item_ids_json${optionalUpdate}`)
    .bind(studentId, dayIndex, subjectKey, total, wrongJson, light, attemptCount, day, day, attemptCount,
      lastSubmission, wrongJson, ...optionalValues, attemptId, course, studentId, ...decisions.params,
      ...progressGuardParams, dayIndex, subjectKey, ...catalogParams, JSON.stringify(allItemIds), ...guard.params);
  const finish = db.prepare(`UPDATE ${tables.attempts} SET state = 'submitted', result_json = ?, submitted_at = datetime('now')
    WHERE attempt_id = ? AND ${stateGuard}
      AND EXISTS (SELECT 1 FROM ${tables.progress} WHERE student_id = ? AND day_index = ? AND subject_key = ?
        AND version = ? AND json_extract(last_submission_json, '$.attemptId') = ?)`)
    .bind(resultJson, attemptId, ...decisions.params, studentId, dayIndex, subjectKey, attemptCount, attemptId);

  const [, saved] = await db.batch([writeProgress, finish]);
  if (saved.meta.changes) return snapshot;
  const latest = await getQuizAttempt(db, course, studentId, attemptId);
  if (recheck) throw failure('quiz_changed','已有新成绩，不能覆盖，请刷新后查看。');
  if (latest?.state === 'submitted') return checkReplay(latest.result, answerDigest);
  if (latest?.state === 'abandoned') throw failure('quiz_closed', '这份答卷已经退出，请重新开始。');
  if (decisions.sql) throw failure('review_conflict','核对结果已更新，请重新打开答卷。');
  if (revision !== undefined) staleDraft();
  throw failure('quiz_changed', '题目或成绩已更新，请退出并重新开始过关。');
}
