import {attachCourseFeed,initialOrder} from './personal-course.mjs';
import {fiveDesk} from './cockpit-live/five-rollout.mjs';
import { orderedWorkload,taskSlices,pieceId,piecesForAttempt,limitsFor } from './art-workload.mjs';
import { reviewedRecitation } from './reviewed-curriculum.mjs';
import { sanitizeRecitationMedia, buildRecitationAnalysis, isComplexFormulaCard } from './art-100d-guards.mjs';
import {
  isGiveUpAnswer,
  isHumanitiesRecitationSubject,
  isLongSubjectiveRecitationCard,
  extractRecitationKeyPoints,
  gradeRecitationKeyPoints
} from '../public/shared/recitation-key-points.mjs';
import { attachDraft, attachStudyMarks, checkReplay, markStudyItem, saveDraft, submissionDigest, draftGuard, staleDraft } from './art-study-progress.mjs';
import { accuracyLight } from './accuracy-light.mjs';
import { reviewQueue, commitQueueOnly, paperReviewSnapshot } from './art-review-queue.mjs';
import { addDaysIso, defaultTodayShanghaiIso, diffDaysIso, getIsoWeekday } from '../art-sprint-engine.mjs';
import { hasStandardAnswer } from './art-120d-core.mjs';
import { gradeAnswerSmart, SMART_PASS_HINT } from '../public/shared/grade-answer-smart.mjs';
import {
  abandonQuiz, ART_QUIZ_MODES, commitQuiz, blankStats, quizScoreSummary, quizResultJson, getActiveQuiz, getQuizAttempt, getSubmittedQuiz, openQuiz, publicQuiz,
  requireReviewDate, reviewTiming,
} from './art-quiz-session.mjs';
import { artTaskLights, artStudyDayAt, ensureArtEnrollment } from './art-study-cycle.mjs';
import { getActiveRecitationQuiz, rejectOtherArtQuiz } from './art-study-locks.mjs';
import { artCourseStudentAccess, artTrialImagePath, serveArtTrialItem } from './art-trial-content.mjs';
import { membershipAllows } from './membership-api.mjs';
import { ensureArtRecitationReview, isArtRecitationReview, RECITATION_NEW_DAYS, RECITATION_REVIEW_COURSE,
  recitationProgressTable, recitationSource } from './art-recitation-cycle.mjs';
import { savePointCheck } from './art-self-check.mjs';
import { withQuizEvaluation } from './art-quiz-evaluation.mjs';

export const ART_100D_API_PREFIX = '/api/v1/art-100d/';
export function compareArtRecitationAnswer(subject, given, expected) {
  return typeof given === 'string' && given.length <= MAX_ANSWER_LENGTH &&
    gradeAnswerSmart(given, expected, { subject, questionType: '填空' }).correct;
}
const COURSE = '100d';
const LAST_DAY = 120;
const WEEK_STUDY_DAYS = 6;
const WEEK_DAYS = WEEK_STUDY_DAYS + 1;
const CYCLE_DAYS = LAST_DAY / WEEK_STUDY_DAYS * WEEK_DAYS;
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const MAX_ANSWER_LENGTH = 16 * 1024;
const MAX_QUIZ_TYPED_BYTES = 512 * 1024;
const MAX_QUIZ_IMAGE_BODY = 12 * 1024 * 1024;
const MAX_QUIZ_IMAGES = 24;
import { getStudentArtSubjectOverride } from './admin-student-profile.mjs';

const SUBJECTS = [
  { key: 'cn', label: '语文' }, { key: 'math', label: '数学' }, { key: 'en', label: '英语' },
  { key: 'hist', label: '历史' }, { key: 'geo', label: '地理' }, { key: 'politics', label: '政治' }
];
const METHODS = new Map([
  ['enroll', 'POST'], ['calendar', 'GET'], ['day', 'GET'], ['grade', 'POST'], ['review', 'GET, POST'],
  ['study-mark', 'POST'], ['quiz/draft', 'POST'], ['quiz', 'GET'], ['quiz/active', 'GET'], ['submit', 'POST'],
  ['self-check', 'POST'], ['answer-feedback', 'POST'],
  ['result', 'GET'], ['quiz/abandon', 'POST']
]);

function invalid(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

function scheduleDay(startDate, dayIndex) {
  return addDaysIso(startDate, dayIndex - 1 + Math.floor((dayIndex - 1) / WEEK_STUDY_DAYS));
}

function calendarEntry(startDate, offset) {
  const week = Math.floor(offset / WEEK_DAYS) + 1;
  const position = offset % WEEK_DAYS + 1;
  const rest = position === WEEK_DAYS;
  const restOffset = (week - 1) * WEEK_DAYS + WEEK_STUDY_DAYS;
  const dayIndex = rest ? null : (week - 1) * WEEK_STUDY_DAYS + position;
  return {
    date: addDaysIso(startDate, offset), cycleDay: offset + 1, week, rest,
    weekDay: rest ? null : position, dayIndex, review: isArtRecitationReview(dayIndex),
    restDate: restOffset < CYCLE_DAYS ? addDaysIso(startDate, restOffset) : null
  };
}

function isSealed(progressRows, subjects) {
  const cleared = new Set(progressRows.filter(row => row.light === 'green').map(row => row.subject_key));
  return subjects.length > 0 && subjects.every(({ key }) => cleared.has(key));
}

function computeCardStats(row, wrongIds, pendingCount) {
  let saved;
  try { saved = JSON.parse(row.last_submission_json || '{}'); } catch { saved = {}; }
  if (row.card_stats && !saved?.cardStats) saved = { cardStats: JSON.parse(row.card_stats) };
  if (saved?.cardStats && Number.isFinite(saved.cardStats.passed)) {
    return {
      passed: Number(saved.cardStats.passed || 0),
      partial: Number(saved.cardStats.partial || 0),
      failed: Number(saved.cardStats.failed || 0),
      pending: Number(saved.cardStats.pending || 0),
      total: Number(saved.cardStats.total ?? row.total ?? 0)
    };
  }
  const items = Array.isArray(saved?.items) ? saved.items : [];
  let partial = 0;
  let failed = 0;
  const wrongSet = new Set(wrongIds);
  for (const item of items) {
    if (!wrongSet.has(item.id) || item.graded === false) continue;
    if (item.cardStatus === 'partial') partial++;
    else failed++;
  }
  if (partial + failed < wrongIds.length) {
    failed += wrongIds.length - (partial + failed);
  }
  const gradedCount = Math.max(0, Number(row.total || 0) - pendingCount);
  const passed = Math.max(0, gradedCount - wrongIds.length);
  return { passed, partial, failed, pending: pendingCount, total: Number(row.total || 0) };
}

function progressResponse(row, itemCount = 0) {
  if (!row) {
    return {
      light: 'pending', correct: 0, total: itemCount, wrongIds: [], pendingIds: [], version: 0,
      cardStats: { passed: 0, partial: 0, failed: 0, pending: 0, total: itemCount }
    };
  }
  const wrongIds = JSON.parse(row.wrong_ids);
  const pendingCount = Number(row.pending_count ?? JSON.parse(row.last_submission_json || '{}')?.pendingCount ?? 0);
  const gradedCount = row.total - pendingCount;
  return {
    light: row.light, correct: gradedCount - wrongIds.length, gradedCount, pendingCount, total: row.total, version: row.version, wrongIds,
    pendingIds: row.light === 'green' ? [] : wrongIds,
    cardStats: computeCardStats(row, wrongIds, pendingCount)
  };
}

function worksheetIds(rows) {
  return JSON.stringify(rows.map(row => row.item_id));
}

async function worksheetToken(ids) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(ids));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
}

function staleWorksheet() {
  invalid('stale_worksheet', '过关资料已更新。请重新打开本日题卡，纸卷请重新打印后再回填。', 409);
}

async function verifyWorksheet(input, ids) {
  if (typeof input.worksheetToken !== 'string' || !/^[0-9a-f]{64}$/.test(input.worksheetToken) ||
      input.worksheetToken !== await worksheetToken(ids)) staleWorksheet();
}

function worksheetScope(studentId, dayIndex, subjectKey) {
  const scope = recitationSource(dayIndex, studentId);
  return { ...scope, where: scope.where + ' AND i.subject_key=?', params: [...scope.params, subjectKey],
    ids: `(SELECT json_group_array(item_id) FROM (SELECT i.item_id FROM ${scope.from}
      WHERE ${scope.where} AND i.subject_key=? ORDER BY ${scope.sequence}))` };
}

function selectWorksheet(db, scope) {
  return db.prepare(`SELECT ${scope.ids} AS worksheet_ids`).bind(...scope.params);
}

function workbookColumns(stage) {
  const recite = stage === 'recite';
  return 'i.item_id, i.subject_key, i.sequence, i.volume, i.chapter, i.answer_mode,' +
    (recite ? ' i.teacher_recite_content AS content, i.teacher_images AS images, i.answers,' +
      ' i.student_test_content AS front_content, i.student_images AS front_images,' :
      ' i.student_test_content AS content, i.student_images AS images,') +
    " (length(i.student_test_content) - length(replace(i.student_test_content, '{{blank}}', '')))" +
    " / length('{{blank}}') AS blank_count";
}

function itemResponse(row, stage) {
  row = reviewedRecitation(row);
  const recite = stage === 'recite';
  const imageUrls = value => JSON.parse(value ?? '[]').map(link => {
    const legacy = /^https:\/\/art\.mrxu\.uk(\/api\/v1\/art-100d\/images\/[a-f0-9]{64}\.webp)$/.exec(link);
    return legacy ? `https://mrxu.uk${legacy[1]}` : link;
  });
  const sanitized = sanitizeRecitationMedia(row.content, imageUrls(row.images), { stage });
  const content = sanitized.content;
  const frontSanitized = recite ? sanitizeRecitationMedia(row.front_content, imageUrls(row.front_images), { stage: 'test' }) : null;
  const highlights = recite ? [...new Set(JSON.parse(row.answers).filter(answer =>
    typeof answer === 'string' && answer.trim() && answer.length <= 80 && !/\{\{image:|\n/.test(answer) && content.includes(answer)
  ))] : [];
  return {
    id: row.item_id, sequence: row.sequence, volume: row.volume, chapter: row.chapter,
    content,
    images: sanitized.images,
    answerMode: row.answer_mode, blankCount: row.blank_count,
    recommendHandwriting: isComplexFormulaCard({ ...row, content }),
    humanitiesSubjective: isHumanitiesRecitationSubject(row.subject_key),
    longSubjective: isLongSubjectiveRecitationCard(row),
    ...(recite ? {
      highlights,
      frontContent: frontSanitized.content,
      frontImages: frontSanitized.images,
      ...(row.analysis ? { analysis: row.analysis } : {})
    } : {})
  };
}

function gradeLight(total, wrongCount) {
  return accuracyLight(total - wrongCount, total);
}

function validatedDay(value) {
  if ((typeof value !== 'number' && typeof value !== 'string') || !/^\d{1,3}$/.test(String(value))) {
    invalid('invalid_day', '请选择 Day 1 到 Day 120。');
  }
  const dayIndex = Number(value);
  if (dayIndex < 1 || dayIndex > LAST_DAY) invalid('invalid_day', '请选择 Day 1 到 Day 120。');
  return dayIndex;
}

function validatedStage(params) {
  const stage = params.get('stage') ?? 'test';
  if (stage !== 'test' && stage !== 'recite') invalid('invalid_stage', '请选择背诵或过关阶段。');
  return stage;
}

function validateGradeBody(input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('invalid_grade', '成绩提交格式无效。');
  const dayIndex = validatedDay(input.dayIndex);
  const subjectKey = input.subjectKey;
  if (!SUBJECTS.some(subject => subject.key === subjectKey)) invalid('invalid_subject', '请选择有效科目。');
  return { dayIndex, subjectKey };
}

function markIds(ids, allowed) {
  if (!Array.isArray(ids) || ids.length > allowed.length) invalid('invalid_wrong_ids', '请选择该科目本次可提交的错题。');
  const requested = new Set(ids);
  const matched = allowed.filter(id => requested.has(id));
  if (matched.length !== requested.size || matched.length !== ids.length) {
    invalid('invalid_wrong_ids', '请选择该科目本次可提交的错题。');
  }
  return matched;
}

function paperWrongIds(input, rows) {
  if (Object.hasOwn(input, 'answers') || Object.hasOwn(input, 'manualWrongIds') || Object.hasOwn(input, 'handwritingImages')) {
    invalid('invalid_grade_mode', '纸卷回填请仅提交错题号。');
  }
  return markIds(input.wrongIds, rows.map(row => row.item_id));
}

function blankPromptsForContent(content) {
  const prompts = [];
  const text = String(content ?? '');
  const marker = '{{blank}}';
  let cursor = 0;
  while (true) {
    const idx = text.indexOf(marker, cursor);
    if (idx === -1) break;
    const lineStart = text.lastIndexOf('\n', idx - 1) + 1;
    prompts.push(text.slice(lineStart, idx));
    cursor = idx + marker.length;
  }
  return prompts;
}

function quizKeys(row) {
  row = reviewedRecitation(row);
  const keys = JSON.parse(row.answers);
  const blanks = row.student_test_content.match(/\{\{blank\}\}/g)?.length ?? 0;
  // Never shift subsequent references into the wrong blanks.
  if (!Array.isArray(keys) || keys.length !== blanks || !blanks) return Array(blanks || 1).fill(null);
  return keys.map(key => typeof key === 'string' && hasStandardAnswer(key) ? key : null);
}

function quizItem(row, recite = false) {
  row = reviewedRecitation(row);
  return itemResponse({
    ...row, content: recite ? row.teacher_recite_content : row.student_test_content,
    images: recite ? row.teacher_images : row.student_images, blank_count: quizKeys(row).length,
    ...(recite ? { front_content: row.student_test_content, front_images: row.student_images } : {})
  }, recite ? 'recite' : 'test');
}

function quizAnswers(input, rows) {
  if (Object.hasOwn(input, 'wrongIds') || Object.hasOwn(input, 'manualWrongIds') ||
      Object.hasOwn(input, 'handwritingProofs')) {
    invalid('invalid_grade_mode', '闭卷测验请提交逐空填写的答案。');
  }
  const answers = input.answers ?? {};
  if (!answers || typeof answers !== 'object' || Array.isArray(answers)) {
    invalid('invalid_answers', '请提交与本次题卡对应的填空答案。');
  }
  const keys = new Map(rows.map(row => [row.item_id, quizKeys(row)]));
  if (Object.entries(answers).some(([id, parts]) => !keys.has(id) ||
      !Array.isArray(parts) || parts.length > keys.get(id).length ||
      parts.some(part => part !== null && (typeof part !== 'string' || part.length > MAX_ANSWER_LENGTH)))) {
    invalid('invalid_answers', '提交的答案与本次题卡不匹配。');
  }
  if (new TextEncoder().encode(JSON.stringify(answers)).length > MAX_QUIZ_TYPED_BYTES) {
    invalid('payload_too_large', '文字作答超过本次交卷的容量，请缩减非答题内容。', 413);
  }
  return { answers, keys };
}

function validatedQuizAnswers(input, rows, decodeImage) {
  const { answers, keys } = quizAnswers(input, rows);
  const images = input.handwritingImages ?? {};
  if (!images || typeof images !== 'object' || Array.isArray(images)) {
    invalid('invalid_handwriting_images', '请按题卡提交手写作答图片。');
  }
  const gaveUpIds = input.gaveUpIds ?? [];
  if (!Array.isArray(gaveUpIds) || new Set(gaveUpIds).size !== gaveUpIds.length ||
      gaveUpIds.some(id => typeof id !== 'string' || !keys.has(id))) {
    invalid('invalid_answers', '标记「不会」的题卡与本次答卷不符。');
  }
  const entries = Object.entries(images);
  if (!entries.length) return { answers, keys, images, gaveUpIds };
  if (entries.length > MAX_QUIZ_IMAGES || entries.some(([id]) => !keys.has(id) || Object.hasOwn(answers, id))) {
    invalid('invalid_handwriting_images', '手写题卡与本次答卷不符。每张题卡请选择一种作答方式。');
  }
  for (const [, data] of entries) {
    if (typeof data !== 'string') invalid('invalid_image', '请使用 2 MB 以内的 PNG 或 JPEG 手写图片。');
    try {
      decodeImage(data);
    } catch (_) {
      invalid('invalid_image', '请使用 2 MB 以内的 PNG 或 JPEG 手写图片。');
    }
  }
  return { answers, keys, images, gaveUpIds };
}

function scoreQuiz({ answers, keys, images, gaveUpIds = [] }, rows) {
  const gaveUpSet = new Set(gaveUpIds);
  return rows.map(rawRow => {
    const row = reviewedRecitation(rawRow);
    const item = quizItem(row);
    const teacher = quizItem(row, true);
    const submitted = Object.hasOwn(answers, row.item_id) ? answers[row.item_id] : [];
    const ink = Object.hasOwn(images, row.item_id) && images[row.item_id];
    let references = keys.get(row.item_id);
    const blankPrompts = blankPromptsForContent(row.student_test_content);
    const isHumanities = isHumanitiesRecitationSubject(row.subject_key);
    const hasAllRefs = !references.includes(null);

    if (isHumanities) {
      // Malformed blank keys must never shift the student's answers. Use the
      // complete teacher card for comparison when no aligned key is available.
      const gaveUp = gaveUpSet.has(row.item_id);
      const typed = submitted.some(value => !isGiveUpAnswer(value));
      if (!hasAllRefs) references = [teacher.content?.replace(/\{\{image:\d+\}\}/gu,'').trim() || '请对照原书标答图核对'];
      if ((ink || !hasAllRefs) && !gaveUp) {
        const rawPoints = extractRecitationKeyPoints(references, { subject: row.subject_key });
        const canCheck = Boolean(ink || typed) && rawPoints.length > 0 &&
          (hasAllRefs || hasStandardAnswer(teacher.content) || teacher.images?.length > 0);
        const keyPoints = rawPoints.map(pt => ({
          id: pt.id, index: pt.index, blankIndex: pt.blankIndex, text: pt.text, hit: false
        }));
        const missedPoints = keyPoints.map(pt => pt.text);
        const missedPointIndexes = keyPoints.map(pt => pt.index + 1);
        const parts = references.map((expected, index) => ({
          submitted: ink ? '手写作答' : submitted.join('；') || null,
          expected,
          correct: false,
          missing: keyPoints.filter(pt => pt.blankIndex === index).map(pt => pt.text),
          feedback: canCheck ? '请对照标准答案逐点自查' : '无法确认命中，请核对原卡或反馈标答问题'
        }));
        const analysis = buildRecitationAnalysis(row, teacher.content, parts);
        return {
          ...item,
          correct: false,
          graded: true,
          score: 0,
          maxScore: 1,
          cardStatus: 'failed',
          cardLight: 'red',
          statusSource: canCheck ? 'self' : 'rule',
          gradeSource: canCheck ? '待逐点自查' : '规则采分点',
          canSelfCheck: canCheck,
          needsSelfCheck: canCheck,
          selfChecked: false,
          keyPoints,
          hitCount: 0,
          totalCount: keyPoints.length,
          missedPoints,
          missedPointIndexes,
          studentAnswer: ink ? { type: 'handwriting' } : submitted,
          ...(ink && { reviewInk: ink }),
          parts,
          teacherContent: teacher.content,
          analysis,
          solutionImages: teacher.images
        };
      }

      const rule = gradeRecitationKeyPoints({
        subjectKey: row.subject_key,
        submittedParts: submitted,
        expectedParts: references,
        gaveUp,
        blankPrompts,
        prompt: row.student_test_content
      });
      const parts = rule.partResults.map(part => ({
        submitted: part.submitted,
        expected: part.expected,
        correct: part.correct,
        ...((gaveUp || (part.submitted && (!part.correct || part.feedback?.includes(SMART_PASS_HINT))))
          ? { feedback: part.feedback, ...(part.missing?.length ? { missing: part.missing } : {}) }
          : {})
      }));
      const { cardStatus, cardLight } = rule;
      const needsSelfCheck = !gaveUp && typed && cardStatus !== 'passed' && references.length === 1 &&
        isLongSubjectiveRecitationCard(row) && rule.totalCount > 0 &&
        (submitted[0].trim().length >= 14 || row.answer_mode === 'manual');
      const correct = cardStatus === 'passed';
      const analysis = buildRecitationAnalysis(row, teacher.content, parts);
      const studentAnswer = references.length === 1
        ? (typeof submitted[0] === 'string' ? submitted[0].trim() : '')
        : references.map((_, idx) => (typeof submitted[idx] === 'string' ? submitted[idx].trim() : ''));
      return {
        ...item,
        correct,
        graded: true,
        score: Number(correct),
        maxScore: 1,
        cardStatus,
        cardLight,
        statusSource: 'rule',
        gradeSource: needsSelfCheck ? '规则初判 · 待逐点自查' : '规则采分点',
        canSelfCheck: needsSelfCheck,
        needsSelfCheck,
        selfChecked: false,
        keyPoints: rule.keyPoints,
        hitCount: rule.hitCount,
        totalCount: rule.totalCount,
        missedPoints: rule.missedPoints,
        missedPointIndexes: rule.missedPointIndexes,
        studentAnswer,
        parts,
        teacherContent: teacher.content,
        analysis,
        solutionImages: teacher.images
      };
    }

    const manual = ink || !hasAllRefs;
    const parts = references.map((expected, index) => {
      const actual = submitted[index]?.trim() || null;
      if (manual) return { submitted: ink ? '手写作答' : actual, expected, correct: null, pendingReview: true };
      const grade = gradeAnswerSmart(actual, expected, {
        subject: row.subject_key, questionType: '填空', prompt: row.student_test_content,
        blankPrompt: blankPrompts[index] || ''
      });
      if (grade.pendingReview) return { submitted: actual, expected, correct: null, pendingReview: true, feedback: grade.feedback };
      return { submitted: actual, expected, correct: grade.correct,
        ...(actual && (!grade.correct || grade.feedback === SMART_PASS_HINT)
          ? { feedback: grade.feedback, missing: grade.missing } : {}) };
    });
    const pending = parts.some(part => part.pendingReview);
    const earned = parts.filter(part => part.correct).length;
    const correct = pending ? null : accuracyLight(earned, parts.length) === 'green';
    const analysis = buildRecitationAnalysis(row, teacher.content, parts);
    return { ...item, correct, graded: !pending, score: pending ? null : Number(correct), maxScore: 1,
      gradeSource: pending ? '待老师复核' : '系统已评改', ...(ink && { reviewInk: ink }),
      parts, teacherContent: teacher.content, analysis, solutionImages: teacher.images };
  });
}

function worksheetRows(db, studentId, dayIndex, subjectKey, subset) {
  const scope = worksheetScope(studentId, dayIndex, subjectKey);
  const statement = `SELECT i.* FROM ${scope.from} WHERE ${scope.where}`;
  return subset == null
    ? db.prepare(`${statement} ORDER BY ${scope.sequence}`).bind(...scope.params)
    : db.prepare(`${statement} AND i.item_id IN (SELECT value FROM json_each(?)) ORDER BY ${scope.sequence}`)
      .bind(...scope.params, subset);
}

function subjectProgress(db, studentId, dayIndex, subjectKey) {
  return db.prepare(`SELECT * FROM ${recitationProgressTable(dayIndex)} WHERE student_id = ? AND day_index = ? AND subject_key = ?`)
    .bind(studentId, dayIndex, subjectKey);
}

function quizTarget(params) {
  return validateGradeBody({ dayIndex: params.get('day'), subjectKey: params.get('subject') });
}

function quizCourse(dayIndex) {
  return isArtRecitationReview(dayIndex) ? RECITATION_REVIEW_COURSE : COURSE;
}

async function recitationAttempt(db, studentId, id) {
  return await getQuizAttempt(db, COURSE, studentId, id) ??
    await getQuizAttempt(db, RECITATION_REVIEW_COURSE, studentId, id);
}

function withBlankStats(result) {
  return { ...result, blankStats: blankStats(result.items) };
}

function quizInProgress(attempt) {
  throw Object.assign(new Error('正在闭卷过关，请完成交卷或退出后再操作。'), {
    status: 409, code: 'quiz_in_progress', activeQuiz: publicQuiz(attempt)
  });
}

function checkQuizDate(startDate, today, dayIndex, mode) {
  if (scheduleDay(startDate, dayIndex) > today) invalid('day_not_open', '该过关日尚未开始。', 409);
  if (getIsoWeekday(today) === 1 && mode !== 'wrong_only') {
    invalid('rest_day', '周一只开放本周错题复测。', 409);
  }
}

async function queuedCards(db, studentId, today, dayIndex, subjectKey, progress, resuming = false) {
  const entry = (await reviewQueue(db, COURSE, studentId, today))
    .find(group => group.dayIndex === dayIndex && group.subjectKey === subjectKey);
  if (!entry) invalid('no_wrong_items', '当前没有需要复测的错卡。', 409);
  if (!resuming && !entry.canGrade) invalid('review_not_open', entry.holdReason || '正式复测于 ' + entry.nextReviewAt + ' 开放。', 409);
  if ((entry.progress?.version ?? 0) !== (progress?.version ?? 0) ||
      JSON.parse(progress?.wrong_ids || '[]').some(id => !entry.ids.includes(id))) staleWorksheet();
  return entry.ids;
}

function quizScopeRows(attempt, rows) {
  if (attempt.itemIds.every(id=>id.startsWith('part:'))) return piecesForAttempt(rows,attempt.itemIds);
  const allowed = new Set(attempt.itemIds);
  const selected = rows.filter(row => allowed.has(row.item_id));
  if (selected.length !== allowed.size || !selected.length) staleWorksheet();
  return selected;
}

function spoilerFreeMissedHint(meta) {
  if (!meta) return null;
  const positions = Array.isArray(meta.missedPointIndexes) ? meta.missedPointIndexes : [];
  const blankIndexes = Array.isArray(meta.blankIndexes) ? meta.blankIndexes : [];
  const count = positions.length || (Array.isArray(meta.missedPoints) ? meta.missedPoints.length : 0);
  if (!count && !blankIndexes.length) return null;
  return {
    count,
    totalCount: Number.isFinite(meta.totalKeyPoints) ? meta.totalKeyPoints : count,
    positions,
    blankIndexes,
    cardStatus: meta.cardStatus || 'failed',
    statusSource: meta.statusSource || 'rule'
  };
}

function activeQuizPacket(attempt, rows, mistakesByItem = null) {
  const ordered=quizScopeRows(attempt, rows);
  if(attempt.mode==='initial'&&!attempt.itemIds[0]?.startsWith('part:')){
    const order=new Map(attempt.itemIds.map((id,i)=>[id,i]));
    ordered.sort((a,b)=>order.get(a.item_id)-order.get(b.item_id));
  }
  const items = ordered.map(row => {
    const base = { ...quizItem(row), answerMode: 'auto' };
    const hint = attempt.mode === 'wrong_only' && mistakesByItem ? spoilerFreeMissedHint(mistakesByItem[row.item_id]) : null;
    return hint ? { ...base, missedPointHints: hint } : base;
  });
  return { ...publicQuiz(attempt), items, total: items.length,...(attempt.itemIds[0]?.startsWith('part:')?{short:true}:{}) };
}

async function startQuiz(db, studentId, startDate, today, params, enrolledSubjects, coordinated=false) {
  const { dayIndex, subjectKey } = quizTarget(params);
  const mode = params.get('mode') ?? 'initial';
  if (!ART_QUIZ_MODES.has(mode)) invalid('invalid_quiz_mode', '请选择开始过关、仅重测错题或全量重测。');
  const course = quizCourse(dayIndex);
  await rejectOtherArtQuiz(db, studentId, course);
  const active = await getActiveQuiz(db, course, studentId);
  if (active) {
    if (active.dayIndex !== dayIndex || active.subjectKey !== subjectKey || active.mode !== mode) quizInProgress(active);
    const { results } = await worksheetRows(db, studentId, dayIndex, subjectKey).all();
    const entry = active.mode === 'wrong_only'
      ? (await reviewQueue(db, COURSE, studentId, today)).find(group => group.dayIndex === dayIndex && group.subjectKey === subjectKey)
      : null;
    return attachDraft(db, studentId, course, activeQuizPacket(active, results, entry?.mistakes));
  }

  if (enrolledSubjects && !enrolledSubjects.includes(subjectKey)) invalid('art_subject_not_enrolled', '该科目不在当前选科范围内。', 403);
  if (scheduleDay(startDate, dayIndex) > today) invalid('day_not_open', '该过关日尚未开始。', 409);
  await ensureArtRecitationReview(db, studentId, dayIndex);
  const [questionRows, progressRows] = await db.batch([
    worksheetRows(db, studentId, dayIndex, subjectKey),
    subjectProgress(db, studentId, dayIndex, subjectKey)
  ]);
  const rows = questionRows.results;
  const progress = progressRows.results[0];
  const short=params.get('short');
  checkQuizDate(startDate, today, dayIndex, mode);
  if (!rows.length) invalid('items_unavailable', '该科目内容暂不可用。', 503);
  if (short) {
    const carry=coordinated && short==='carry';
    if (dayIndex>100 || mode!=='initial' || (!carry && !['starter','assigned','0','1','2'].includes(short))) invalid('invalid_short','请选择分段短练。');
    const limit=(await limitsFor(db,studentId,dayIndex)).get(subjectKey);
    const {units:ordered,load}=await orderedWorkload(db,studentId,subjectKey,dayIndex,rows,limit,startDate,today,coordinated && !carry);
    const all=carry?taskSlices(rows):ordered;
    const units=/^[0-2]$/.test(short)?all.filter(u=>u.level===Number(short)):all;
    const index=Number(params.get('page')||0);
    const batch=carry?1:load.queue && (short==='assigned' || short==='starter')?
      Math.min(load.queue.currentCount,short==='starter'?3:12):short==='assigned'?Math.min(limit||3,12):Math.min(limit||3,3);
    if (!batch || !Number.isInteger(index) || index<0 || batch*index>=units.length || (short==='assigned' || (load.queue && short==='starter')) && index!==0)
      invalid('invalid_short','请选择本次短练的有效分组。');
    const itemIds=units.slice(index*batch,index*batch+batch).map(pieceId);
    if(carry) {
      const day=artStudyDayAt(startDate,today);
      if (!day || day>100 || day<=dayIndex) invalid('invalid_short','请重新读取今日补练任务。',409);
      const [activeRows,limits]=await Promise.all([worksheetRows(db,studentId,day,subjectKey).all(),limitsFor(db,studentId,day)]);
      const current=await orderedWorkload(db,studentId,subjectKey,day,activeRows.results,limits.get(subjectKey),startDate,today,true);
      if(current.load.queue?.carry?.piece!==itemIds[0]) invalid('invalid_short','补练任务已变更，请重新读取今日安排。',409);
    }
    const attempt=await openQuiz(db,{course,studentId,dayIndex,subjectKey,mode,itemIds,progressVersion:progress?.version||0});
    return attachDraft(db,studentId,course,activeQuizPacket(attempt,rows));
  }
  const previous = await getSubmittedQuiz(db, course, studentId, {dayIndex,subjectKey});
  if (!isHumanitiesRecitationSubject(subjectKey) && previous?.result?.awaitingTeacher && !previous.result.gradedCount) {
    invalid('awaiting_teacher', '本次答卷已提交，待老师复核。', 409);
  }
  if (mode === 'initial' && progress) invalid('quiz_already_submitted', '该科已有成绩，请选择仅重测错题或全量重测。', 409);
  if (mode === 'full_retry' && !progress) invalid('quiz_not_submitted', '请先完成该科的首次过关。', 409);
  if (params.has('attemptId')) {
    if (previous?.attemptId !== params.get('attemptId')) invalid('stale_progress', '成绩已更新，请从最新结果打开重测。', 409);
  }
  const queueEntry = mode === 'wrong_only'
    ? (await reviewQueue(db, COURSE, studentId, today)).find(group => group.dayIndex === dayIndex && group.subjectKey === subjectKey)
    : null;
  const allWrong = new Set(mode === 'wrong_only' ? await queuedCards(db,studentId,today,dayIndex,subjectKey,progress) : []);
  const selected = mode === 'wrong_only' ? rows.filter(row => allWrong.has(row.item_id)) : rows;
  if (mode !== 'initial') requireReviewDate(progress, today);
  if (mode === 'wrong_only' && selected.length !== allWrong.size) staleWorksheet();
  const attempt = await openQuiz(db, {
    course, studentId, dayIndex, subjectKey, mode,
    itemIds:mode==='initial'&&course===COURSE&&coordinated
      ? await initialOrder(db,studentId,course,subjectKey,dayIndex,today,selected.map(row=>row.item_id))
      : selected.map(row => row.item_id), progressVersion: progress?.version ?? 0
  });
  return attachDraft(db, studentId, course, activeQuizPacket(attempt, rows, queueEntry?.mistakes));
}

function previouslyCorrect(rawRow, prior) {
  const row = reviewedRecitation(rawRow);
  if (prior?.graded === false) return { ...prior, carriedForward: true };
  const item = quizItem(row);
  const teacher = quizItem(row, true);
  const keys = quizKeys(row);
  const parts = prior?.correct === true && prior.parts?.length === keys.length ? prior.parts : [];
  const nextParts = keys.map((expected, index) => ({
    submitted: parts[index]?.submitted ?? null, expected, correct: parts[index]?.correct ?? null
  }));
  return {
    ...item, carriedForward:true, ...(prior?.cardStatus && { cardStatus:prior.cardStatus, statusSource:prior.statusSource }),
    correct: true, score: 1, maxScore: 1, ...(prior?.reviewSource && { reviewSource: prior.reviewSource }), parts: nextParts,
    teacherContent: teacher.content, analysis: buildRecitationAnalysis(row, teacher.content, nextParts), solutionImages: teacher.images
  };
}

async function submitQuiz(request, env, db, studentId, today, input, decodeImage, nowMs = () => Date.now()) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('invalid_grade', '请提交本次闭卷过关。');
  const attempt = await recitationAttempt(db, studentId, input.attemptId);
  if (!attempt) invalid('quiz_not_found', '未找到本次闭卷过关。', 404);
  const answerDigest = await submissionDigest(input);
  if (attempt.state === 'submitted') {
    await rejectOtherArtQuiz(db, studentId);
    return withBlankStats(checkReplay(attempt.result, answerDigest));
  }
  if (attempt.state !== 'active') invalid('quiz_not_active', '本次闭卷过关已退出，请重新开始。', 409);
  const { dayIndex, subjectKey } = attempt;
  const [questionRows, progressRows] = await db.batch([
    worksheetRows(db, studentId, dayIndex, subjectKey),
    subjectProgress(db, studentId, dayIndex, subjectKey)
  ]);
  const rows = questionRows.results;
  const progress = progressRows.results[0];
  if ((progress?.version ?? 0) !== attempt.progressVersion) {
    invalid('stale_progress', '成绩已更新，请重新打开过关。', 409);
  }
  if (attempt.mode !== 'initial') requireReviewDate(progress, today);
  const selected = quizScopeRows(attempt, rows);
  const submittedAtMs = nowMs();
  if (attempt.itemIds[0]?.startsWith('part:')) {
    const answers=validatedQuizAnswers(input,selected,decodeImage);
    const items=scoreQuiz(answers,selected);
    const result=withBlankStats({short:true,submittedAtMs,...(env.ART_COORDINATION==='1' && !studentId.startsWith('guest_course_')?{coordinated:true}:{}),
      reviewedOn:today,attemptId:attempt.attemptId,dayIndex,subjectKey,mode:attempt.mode,items,answerDigest,
      ...quizScoreSummary(items),canRetest:false});
    const count = result.blankStats.correct + result.blankStats.wrong;
    result.light = count ? accuracyLight(result.blankStats.correct, count) : 'pending';
    result.accuracy = count ? result.blankStats.correct * 100 / count : null;
    const guard=draftGuard(attempt.course,studentId,attempt.attemptId,input.revision);
    const written=await db.prepare(`UPDATE art_quiz_attempts SET state='submitted',result_json=?,submitted_at=datetime('now')
      WHERE course='100d' AND attempt_id=? AND student_id=? AND state='active' ${guard.sql}`)
      .bind(quizResultJson(result),attempt.attemptId,studentId,...guard.params).run();
    if (written.meta?.changes) return result;
    const replay=await getQuizAttempt(db,attempt.course,studentId,attempt.attemptId);
    if (replay?.state==='submitted') return checkReplay(replay.result,answerDigest);
    staleDraft();
  }
  const itemIds = rows.map(row => row.item_id);
  let reviewCarry;
  if (attempt.mode === 'wrong_only') {
    const expected = await queuedCards(db,studentId,today,dayIndex,subjectKey,progress,true);
    if (progress && progress.total !== rows.length) staleWorksheet();
    if (worksheetIds(selected) !== JSON.stringify(expected)) {
      // An old client can have a saved, already opened sheet with just the
      // original wrong_ids. Keep new supplementary cards for a later retest.
      if (!progress || worksheetIds(selected) !== progress.wrong_ids) staleWorksheet();
      reviewCarry = expected.filter(id => !attempt.itemIds.includes(id));
    }
  } else if (selected.length !== rows.length) staleWorksheet();
  const answers = validatedQuizAnswers(input, selected, decodeImage);
  const graded = new Map(scoreQuiz(answers, selected).map(item => [item.id, item]));
  if (attempt.mode === 'wrong_only' && !progress) {
    return withBlankStats(await commitQueueOnly(db, {attempt,day:today,items:[...graded.values()],answerDigest,revision:input.revision,extraResult:{submittedAtMs}}));
  }
  const snapshot = progress?.last_submission_json ? JSON.parse(progress.last_submission_json) : null;
  const prior = attempt.mode === 'wrong_only' && snapshot?.pendingCount
    ? await getQuizAttempt(db, attempt.course, studentId, snapshot.attemptId) : null;
  const previous = new Map((prior?.result?.items ?? snapshot?.items ?? []).map(item => [item.id, item]));
  const items = rows.map(row => graded.get(row.item_id) ?? previouslyCorrect(row, previous.get(row.item_id)));
  return withBlankStats(await commitQuiz(db, { attempt, allItemIds: itemIds, day: today, items, answerDigest, revision: input.revision, reviewCarry, extraResult:{submittedAtMs} }));
}

async function selfCheckQuiz(db, studentId, today, input, nowMs, selected) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('invalid_self_check', '请提交逐点自查结果。');
  const attempt = await recitationAttempt(db, studentId, input.attemptId);
  if (!attempt || attempt.state !== 'submitted' || !attempt.result?.items) {
    invalid('quiz_result_not_found', '请先提交答卷，再进行逐点自查。', 404);
  }
  if (selected && !selected.includes(attempt.subjectKey)) invalid('art_subject_not_enrolled','该科目不在当前选科范围内。',403);
  const result = await savePointCheck(db, attempt, input, nowMs(), buildRecitationAnalysis);
  const progress = await subjectProgress(db, studentId, attempt.dayIndex, attempt.subjectKey).first();
  return withQuizEvaluation({ ...withBlankStats(result), ...reviewTiming(progress, today) }, { unit:'卡',course:'100d' });
}

async function recordAnswerFeedback(db, studentId, today, input) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) invalid('invalid_feedback', '请填写标答问题说明。');
  const { dayIndex, subjectKey } = validateGradeBody(input);
  const itemId = typeof input.itemId === 'string' ? input.itemId.trim() : '';
  const reason = typeof input.reason === 'string' ? input.reason.trim() : '';
  if (!itemId) invalid('invalid_feedback', '缺少题卡编号。');
  if (!reason || reason.length > 500) invalid('invalid_feedback', '请简述标答疑问（500 字以内）。');
  const exists = await db.prepare('SELECT 1 AS ok FROM art_100d_items WHERE item_id = ? AND subject_key = ?').bind(itemId, subjectKey).first();
  if (!exists) invalid('invalid_item', '未找到对应的背诵题卡。', 404);
  await db.prepare(`INSERT INTO art_study_marks(student_id,course,day_index,subject_key,item_id,learned_at)
    VALUES (?,?,?,?,?,?) ON CONFLICT(student_id,course,day_index,subject_key,item_id)
    DO UPDATE SET learned_at=excluded.learned_at`)
    .bind(studentId, '100d:answer_feedback', dayIndex, subjectKey, itemId, `${today}|${reason}`).run();
  return { ok: true, itemId, recorded: true };
}

function latestAttempts(db, studentId, dayIndex = null) {
  const updates = 'day_index,subject_key,attempt_id,submitted_at,progress_version';
  const sql = `SELECT ${updates} FROM (SELECT ${updates} FROM art_quiz_attempts
    WHERE course='100d' AND student_id=? AND state='submitted' AND json_extract(result_json,'$.short') IS NOT 1
    AND json_extract(result_json,'$.queueOnly') IS NOT 1
    UNION ALL SELECT ${updates} FROM art_100d_review_attempts WHERE student_id=? AND state='submitted'
    AND json_extract(result_json,'$.queueOnly') IS NOT 1) `;
  const order = 'ORDER BY submitted_at DESC, progress_version DESC';
  return dayIndex === null
    ? db.prepare(sql + order).bind(studentId, studentId)
    : db.prepare(sql + 'WHERE day_index = ? ' + order).bind(studentId, studentId, dayIndex);
}

function indexLatest(rows) {
  const latest = new Map();
  for (const row of rows) {
    const key = row.day_index + ':' + row.subject_key;
    if (!latest.has(key)) latest.set(key, row.attempt_id);
  }
  return latest;
}

function progressStatement(db, studentId, dayIndex) {
  return db.prepare(`SELECT * FROM ${recitationProgressTable(dayIndex)} WHERE student_id=? AND day_index=?`)
    .bind(studentId, dayIndex);
}

async function calendar(db, studentId, startDate, today, subjects) {
  const [{ results }, source, reviews] = await db.batch([
    db.prepare(`SELECT day_index,subject_key,light,total,wrong_ids,last_submission_json FROM art_100d_progress WHERE student_id=?
      UNION ALL SELECT day_index,subject_key,light,total,wrong_ids,last_submission_json FROM art_100d_review_progress WHERE student_id=?`)
      .bind(studentId, studentId),
    db.prepare('SELECT DISTINCT day_index,subject_key FROM art_100d_items'),
    db.prepare('SELECT DISTINCT day_index,subject_key FROM art_100d_review_items WHERE student_id=?').bind(studentId)
  ]);
  const enrolled = new Set(subjects.map(item => item.key));
  const assigned = new Map();
  function include(day, subject) {
    if (!enrolled.has(subject)) return;
    if (!assigned.has(day)) assigned.set(day, new Set());
    assigned.get(day).add(subject);
  }
  // The final 20 days each draw on five new-card days. Until a personalized
  // worksheet is generated use that source window, then use the actual rows.
  const generated = new Set(reviews.results.map(row => row.day_index));
  for (const row of source.results) {
    include(row.day_index, row.subject_key);
    const reviewDay = RECITATION_NEW_DAYS + Math.ceil(row.day_index / 5);
    if (!generated.has(reviewDay)) include(reviewDay, row.subject_key);
  }
  for (const row of reviews.results) include(row.day_index, row.subject_key);
  const progressByDay = new Map();
  for (const row of results) {
    if (!progressByDay.has(row.day_index)) progressByDay.set(row.day_index, []);
    progressByDay.get(row.day_index).push(row);
  }
  const entries = Array.from({ length: CYCLE_DAYS }, (_, offset) => {
    const entry = calendarEntry(startDate, offset);
    const available = subjects.filter(({ key }) => assigned.get(entry.dayIndex)?.has(key));
    return { ...entry, sealed: isSealed(progressByDay.get(entry.dayIndex) || [], available) };
  });
  const offset = diffDaysIso(startDate, today);
  const current = entries[offset] ?? {
    date: today, cycleDay: null, week: offset < 0 ? 1 : LAST_DAY / WEEK_STUDY_DAYS, weekDay: null, dayIndex: null,
    rest: getIsoWeekday(today) === 1, restDate: null, sealed: false
  };
  const progress = results.filter(row => assigned.get(row.day_index)?.has(row.subject_key));
  const total = [...assigned.values()].reduce((sum, keys) => sum + keys.size, 0);
  const cardStats = { passed: 0, partial: 0, failed: 0, pending: 0 };
  for (const row of progress) {
    const info = progressResponse(row, row.total);
    cardStats.passed += info.cardStats.passed;
    cardStats.partial += info.cardStats.partial;
    cardStats.failed += info.cardStats.failed;
    cardStats.pending += info.cardStats.pending;
  }
  return { active: true, startDate, today, current: { ...current, finished: offset >= CYCLE_DAYS },
    calendar: entries, subjects, lights: artTaskLights(total, progress), cardStats };
}

async function studyDay(db, studentId, startDate, today, dayIndex, stage, assigned, coordinated=false, preview=false) {
  const scheduledDate = scheduleDay(startDate, dayIndex);
  if (scheduledDate > today && (stage === 'recite' && !preview || isArtRecitationReview(dayIndex))) {
    invalid('day_not_open', '该过关日尚未开始。', 409);
  }
  await ensureArtRecitationReview(db, studentId, dayIndex);
  const source = recitationSource(dayIndex, studentId);
  const [items, progress, attempts] = await db.batch([
    db.prepare(`SELECT ${workbookColumns(stage)} FROM ${source.from} WHERE ${source.where} ORDER BY ${source.sequence}`)
      .bind(...source.params),
    progressStatement(db, studentId, dayIndex), latestAttempts(db, studentId, dayIndex)
  ]);
  const latest = indexLatest(attempts.results);
  const limits=await limitsFor(db,studentId,dayIndex);
  const available = assigned.filter(({ key }) => items.results.some(item => item.subject_key === key));
  const subjects = await Promise.all(available.map(async subject => {
    const rows = items.results.filter(row => row.subject_key === subject.key);
    const record = progress.results.find(row => row.subject_key === subject.key);
    const plan=await orderedWorkload(db,studentId,subject.key,dayIndex,rows,limits.get(subject.key),startDate,today,coordinated);
    const visible=stage==='recite'?plan.rows:rows;
    return { ...subject, workload:plan.load, progress: { ...progressResponse(record, rows.length), ...reviewTiming(record, today),
        ...(!record && latest.has(dayIndex + ':' + subject.key) && {awaitingTeacher:true, pendingCount:rows.length}) },
      items: visible.map(row => itemResponse(row, stage)), worksheetToken: await worksheetToken(worksheetIds(rows)),
      latestAttemptId: latest.get(dayIndex + ':' + subject.key) ?? null };
  }));
  return { dayIndex, scheduledDate, review: isArtRecitationReview(dayIndex), canGrade: scheduledDate <= today,
    sealed: isSealed(progress.results, available), subjects, activeQuiz: publicQuiz(await getActiveRecitationQuiz(db, studentId)) };
}

async function gradedResponse(db, studentId, dayIndex, subjectKey, subjects) {
  const source = recitationSource(dayIndex, studentId);
  const [{ results }, assigned] = await db.batch([
    progressStatement(db, studentId, dayIndex),
    db.prepare(`SELECT DISTINCT i.subject_key FROM ${source.from} WHERE ${source.where}`).bind(...source.params)
  ]);
  const offered = new Set(assigned.results.map(row => row.subject_key));
  return { dayIndex, subjectKey, progress: progressResponse(results.find(row => row.subject_key === subjectKey)),
    sealed: isSealed(results, subjects.filter(({ key }) => offered.has(key))) };
}

async function grade(db, studentId, startDate, today, input, subjects) {
  const { dayIndex, subjectKey } = validateGradeBody(input);
  if (getIsoWeekday(today) === 1) invalid('rest_day', '周一只安排复测，请在过关日提交新任务。', 409);
  if (scheduleDay(startDate, dayIndex) > today) invalid('day_not_open', '该过关日尚未开始。', 409);
  await ensureArtRecitationReview(db, studentId, dayIndex);
  const scope = worksheetScope(studentId, dayIndex, subjectKey);
  const table = recitationProgressTable(dayIndex);
  const { results: rows } = await worksheetRows(db, studentId, dayIndex, subjectKey).all();
  if (!rows.length) invalid('items_unavailable', '该科目内容暂不可用。', 503);
  const ids = worksheetIds(rows);
  await verifyWorksheet(input, ids);
  const wrongIds = paperWrongIds(input, rows);
  const wrongJson = JSON.stringify(wrongIds);
  // v2 IDs include the graded content. Compare the ordered ID set in the write itself so a
  // curriculum replacement between the read and this insert cannot accept a stale submission.
  const insert = await db.prepare(`INSERT INTO ${table}
    (student_id,day_index,subject_key,total,wrong_ids,light,graded_on,last_attempt_on,
      attempt_count,wrong_item_ids_json,last_submission_json)
    SELECT ?,?,?,?,?,?,?,?,1,?,json_object('mode','paper') WHERE ${scope.ids} = ?
    ON CONFLICT(student_id,day_index,subject_key) DO NOTHING`)
    .bind(studentId, dayIndex, subjectKey, rows.length, wrongJson, gradeLight(rows.length, wrongIds.length), today, today,
      wrongJson, ...scope.params, ids).run();
  if (!insert.meta.changes) {
    if ((await selectWorksheet(db, scope).first())?.worksheet_ids !== ids) staleWorksheet();
    const existing = await subjectProgress(db, studentId, dayIndex, subjectKey).first();
    if (existing?.version !== 1 || existing.wrong_ids !== wrongJson) {
      invalid('grade_already_recorded', '该科已有成绩，请从错题复测继续。', 409);
    }
  }
  return gradedResponse(db, studentId, dayIndex, subjectKey, subjects);
}

function reviewSince(today) {
  return getIsoWeekday(today) === 1 ? addDaysIso(today, -6) : '0000-00-00';
}

async function cardQueue(db, studentId, today, stage, summary, subjects) {
  const entries = await reviewQueue(db,COURSE,studentId,today,subjects);
  if (summary) return {count:entries.reduce((n, group) => n + group.ids.length, 0)};
  const wanted = entries.map(group => group.ids);
  const {results} = await db.prepare(`SELECT DISTINCT ${workbookColumns(stage)} FROM json_each(?) g
    JOIN json_each(g.value) ref JOIN art_100d_items i ON i.item_id=ref.value`).bind(JSON.stringify(wanted)).all();
  const byId = new Map(results.map(row => [row.item_id, itemResponse(row,stage)]));
  const groups = entries.map(({dayIndex,subjectKey,ids,canGrade,holdReason,nextReviewAt,attemptId,progress,mistakes}) => ({
    dayIndex,subjectKey,label:SUBJECTS.find(subject => subject.key === subjectKey).label,
    latestAttemptId:attemptId,canGrade,holdReason,
    items:ids.map(id => {
      const card = byId.get(id);
      if (!card) return null;
      const lastMistake = mistakes?.[id] || null;
      if (stage !== 'recite' && lastMistake) return { ...card, missedPointHints:spoilerFreeMissedHint(lastMistake) };
      return lastMistake ? { ...card, lastMistake } : card;
    }).filter(Boolean),
    progress:{...progressResponse(progress,ids.length),wrongIds:ids,pendingIds:ids,canRetest:canGrade,nextReviewAt}
  })).filter(group => group.items.length);
  return {today,rest:getIsoWeekday(today) === 1,canGrade:groups.some(group => group.canGrade),groups,
    activeQuiz:publicQuiz(await getActiveRecitationQuiz(db,studentId))};
}

async function reviewGroups(db, studentId, today, stage) {
  const eligible = " WHERE p.student_id = ? AND p.light IN ('yellow', 'red') AND p.last_attempt_on >= ?" +
    " AND p.last_attempt_on < ?";
  const rows = `WITH all_progress AS (SELECT * FROM art_100d_progress WHERE student_id=?
    UNION ALL SELECT * FROM art_100d_review_progress WHERE student_id=?)`;
  const statements = [`${rows} SELECT p.day_index, ${workbookColumns(stage)} FROM all_progress p
    JOIN json_each(p.wrong_ids) wrong JOIN art_100d_items i ON i.item_id=wrong.value AND i.subject_key=p.subject_key
    LEFT JOIN art_100d_review_items r ON r.student_id=p.student_id AND r.day_index=p.day_index AND r.item_id=i.item_id
    ${eligible} AND (p.day_index=i.day_index OR r.item_id IS NOT NULL)
    ORDER BY p.day_index,p.subject_key,COALESCE(r.sequence,i.sequence)`,
  `${rows} SELECT p.*,CASE WHEN p.day_index<=100 THEN (
    SELECT json_group_array(item_id) FROM (SELECT i.item_id FROM art_100d_items i
      WHERE i.day_index=p.day_index AND i.subject_key=p.subject_key ORDER BY i.sequence)
    ) ELSE (SELECT json_group_array(item_id) FROM (SELECT r.item_id FROM art_100d_review_items r
      WHERE r.student_id=p.student_id AND r.day_index=p.day_index AND r.subject_key=p.subject_key ORDER BY r.sequence))
    END AS worksheet_ids FROM all_progress p ${eligible}`];
  const [items, worksheets, attempts] = await db.batch([
    ...statements.map(sql => db.prepare(sql).bind(studentId, studentId, studentId, reviewSince(today), today)),
    latestAttempts(db, studentId)
  ]);
  const latest = indexLatest(attempts.results);
  const groups = new Map(await Promise.all(worksheets.results.map(async row => {
    const { day_index: dayIndex, subject_key: subjectKey } = row;
    return [[dayIndex, subjectKey].join(':'), {
      dayIndex, subjectKey, label: SUBJECTS.find(subject => subject.key === subjectKey).label,
      progress: progressResponse(row), items: [], worksheetToken: await worksheetToken(row.worksheet_ids),
      latestAttemptId: latest.get(dayIndex + ':' + subjectKey) ?? null
    }];
  })));
  for (const row of items.results) {
    groups.get([row.day_index, row.subject_key].join(':'))?.items.push(itemResponse(row, stage));
  }
  const assigned = [...groups.values()].filter(group => group.items.length)
    .sort((left, right) => left.dayIndex - right.dayIndex || left.subjectKey.localeCompare(right.subjectKey));
  return { today, rest: getIsoWeekday(today) === 1, canGrade: assigned.length > 0, groups: assigned,
    activeQuiz: publicQuiz(await getActiveRecitationQuiz(db, studentId)) };
}

async function recordReview(db, studentId, today, input, subjects) {
  const { dayIndex, subjectKey } = validateGradeBody(input);
  const scope = worksheetScope(studentId, dayIndex, subjectKey);
  const table = recitationProgressTable(dayIndex);
  if (!Number.isSafeInteger(input.version) || input.version < 1) invalid('invalid_version', '请重新打开错题复测。');
  const [worksheets, progress] = await db.batch([
    selectWorksheet(db, scope),
    subjectProgress(db, studentId, dayIndex, subjectKey)
  ]);
  const ids = worksheets.results[0]?.worksheet_ids;
  await verifyWorksheet(input, ids);
  const row = progress.results[0];
  const retry = row?.version === input.version + 1 && row.last_attempt_on === today;
  if (!retry) requireReviewDate(row, today);
  if (row && JSON.parse(row.last_submission_json || '{}')?.items?.some(it => it.cardStatus && !it.correct))
    invalid('closed_retry_required','请通过闭卷复测核对本次漏点。',409);
  if (row && progressResponse(row).pendingCount) invalid('awaiting_teacher', '请先复核待评题目，再回填纸卷。', 409);
  if (!row || row.last_attempt_on < reviewSince(today) ||
      (row.light === 'green' && !retry)) {
    invalid('review_not_open', '本次错题还未进入复测，或已完成消灯。', 409);
  }
  if (row.version !== input.version && !retry) invalid('stale_progress', '成绩已更新，请刷新复测单。', 409);
  const { results } = await worksheetRows(db, studentId, dayIndex, subjectKey, row.wrong_ids).all();
  if (results.length !== JSON.parse(row.wrong_ids).length) invalid('items_unavailable', '该组错题内容暂不可用。', 503);
  const wrongIds = paperWrongIds(input, results);
  const wrongJson = JSON.stringify(wrongIds);
  if (retry) {
    if (Object.hasOwn(input, 'wrongIds') && wrongJson === row.wrong_ids) return gradedResponse(db, studentId, dayIndex, subjectKey, subjects);
    invalid('stale_progress', '成绩已更新，请刷新复测单。', 409);
  }
  const snapshot = await paperReviewSnapshot(db, COURSE, studentId, today, row);
  const update = await db.prepare(`UPDATE ${table} SET wrong_ids=?,light=?,last_attempt_on=?,version=version+1,
    attempt_count=version+1,wrong_item_ids_json=?,last_submission_json=?
    WHERE student_id=? AND day_index=? AND subject_key=? AND version=? AND wrong_ids=? AND ${scope.ids}=?`)
    .bind(wrongJson, gradeLight(row.total, wrongIds.length), today, wrongJson, snapshot, studentId, dayIndex, subjectKey, input.version,
      row.wrong_ids, ...scope.params, ids).run();
  if (!update.meta.changes) {
    if ((await selectWorksheet(db, scope).first())?.worksheet_ids !== ids) staleWorksheet();
    invalid('stale_progress', '成绩已更新，请刷新复测单。', 409);
  }
  return gradedResponse(db, studentId, dayIndex, subjectKey, subjects);
}

async function image(request, env, name, reply) {
  if (!['GET', 'HEAD'].includes(request.method)) return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET, HEAD' });
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return reply({ error: 'image_not_found' }, 404);
  const { DOWNLOADS_BUCKET, ART_QUIZ_ANSWERS } = env;
  if (!DOWNLOADS_BUCKET && !ART_QUIZ_ANSWERS) return reply({ error: 'r2_not_configured' }, 503);
  const key = 'art-100d/' + name;
  const head = request.method === 'HEAD';
  const read = bucket => head ? bucket?.head(key) : bucket?.get(key);
  const object = await read(DOWNLOADS_BUCKET) ?? await read(ART_QUIZ_ANSWERS);
  if (!object) return reply({ error: 'image_not_found' }, 404);
  const headers = {
    'Content-Type': 'image/webp', 'Content-Length': String(object.size), 'ETag': object.httpEtag,
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
    'Cross-Origin-Resource-Policy': 'same-origin'
  };
  return new Response(head ? null : object.body, { headers });
}

const artTrialRoute = ART_100D_API_PREFIX + 'trial';
// Teacher-only image crops shared by several cards can contain adjacent answers.
const trialCardMedia = `NOT EXISTS (
  SELECT 1 FROM (
    SELECT value FROM json_each(i.teacher_images)
    UNION SELECT value FROM json_each(i.student_images)
  ) AS media WHERE EXISTS (
    SELECT 1 FROM art_100d_items other WHERE other.item_id<>i.item_id
      AND instr(other.teacher_images,substr(media.value,-69))>0
      AND instr(other.student_images,substr(media.value,-69))=0
  )
)`;
const artTrial = {
  route: artTrialRoute, subjects: SUBJECTS, module: 'knowledge_card',
  async list(db, subject) {
    const { results } = await db.prepare(`SELECT item_id AS id, chapter, volume, sequence
      FROM art_100d_items i WHERE subject_key=? AND ${trialCardMedia} ORDER BY sequence LIMIT 12`).bind(subject).all();
    return results.map(row => ({ id: row.id, title: trialCardTitle(row) }));
  },
  find(db, subject, id) {
    return db.prepare(`SELECT ${workbookColumns('recite')} FROM art_100d_items i
      WHERE i.subject_key=? AND i.item_id=? AND ${trialCardMedia}`)
      .bind(subject, id).first();
  },
  item(db, row) {
    const item = itemResponse(row, 'recite');
    const link = url => artTrialImagePath(url, artTrialRoute, row.subject_key, row.item_id);
    return { ...item, title: trialCardTitle(row), images: item.images.map(link), frontImages: item.frontImages.map(link) };
  },
  imageKind(row, filename) {
    const item = itemResponse(row, 'recite');
    return [...item.images, ...item.frontImages].some(url => url?.split('/').at(-1) === filename);
  },
  image(request, env, name, kind, reply) {
    return image(request, env, name, reply);
  }
};

function trialCardTitle(row) {
  return [row.chapter || row.volume, `第 ${row.sequence} 卡`].filter(Boolean).join(' · ');
}

async function assertQuizPicture(db, studentId, path) {
  const active = await getActiveRecitationQuiz(db, studentId);
  await rejectOtherArtQuiz(db, studentId, active?.course);
  if (!active) return;
  const scope = worksheetScope(studentId, active.dayIndex, active.subjectKey);
  const matches = await db.prepare(`SELECT 1 FROM ${scope.from} WHERE ${scope.where}
    AND i.item_id IN (SELECT value FROM json_each(?)) AND instr(i.student_images, ?) > 0 LIMIT 1`)
    .bind(...scope.params, JSON.stringify(active.itemIds), path).first();
  if (!matches) quizInProgress(active);
}

async function pictureAccess(request, env, url, db, name, { resolveAccessIdentity, loadSceneAccount, reply }) {
  if (!['GET', 'HEAD'].includes(request.method)) return reply({ error: 'method_not_allowed' }, 405, { Allow: 'GET, HEAD' });
  if (!/^[a-f0-9]{64}\.webp$/.test(name)) return reply({ error: 'image_not_found' }, 404);
  const path = ART_100D_API_PREFIX + 'images/' + name;
  const actor = await resolveAccessIdentity(request, env, url);
  if (!actor) return reply({ error: 'login_required' }, 401);
  const staff = !actor.trial && !actor.shared && ['teacher', 'admin'].includes(actor.role);
  if (staff) return image(request, env, name, reply);
  const access = await artCourseStudentAccess(db, actor, loadSceneAccount);
  if (!access) return reply({ error: 'access_denied' }, 403);
  if (!membershipAllows(access, 'art', '')) {
    const subjects = SUBJECTS.filter(subject => membershipAllows(access, 'art', subject.key)).map(subject => subject.key);
    const matching = await db.prepare(`SELECT 1 FROM art_100d_items
      WHERE subject_key IN (SELECT value FROM json_each(?))
        AND (instr(student_images,?)>0 OR instr(teacher_images,?)>0) LIMIT 1`)
      .bind(JSON.stringify(subjects), name, name).first();
    if (!matching) return reply({ error: 'image_not_found' }, 404);
  }
  await assertQuizPicture(db, actor.studentId, path);
  const response = await image(request, env, name, reply);
  try {
    await assertQuizPicture(db, actor.studentId, path);
    return response;
  } catch (error) {
    await response.body?.cancel();
    throw error;
  }
}

export async function handleArt100d(request, env, url, services, today = defaultTodayShanghaiIso()) {
  const { resolveAccessIdentity, loadSceneAccount, sameOrigin, reply: respond, readJsonBody, decodeImage, trustedPaperGrader } = services;
  const reply = (body, status = 200, headers = {}) => respond(body, status, { ...PRIVATE, ...headers });
  const action = url.pathname.slice(ART_100D_API_PREFIX.length);
  try {
    const db = env.DB?.withSession ? env.DB.withSession('first-primary') : env.DB;
    if (!db) return reply({ error: 'd1_not_configured' }, 503);
    if (url.pathname === artTrialRoute || url.pathname.startsWith(artTrialRoute + '/images/')) {
      return await serveArtTrialItem(request, env, url, db, services, artTrial);
    }
    if (action.startsWith('images/')) {
      return await pictureAccess(request, env, url, db, action.slice(7), { resolveAccessIdentity, loadSceneAccount, reply });
    }
    const allowed = METHODS.get(action);
    if (!allowed) return reply({ error: 'route_not_found' }, 404);
    if (!allowed.split(', ').includes(request.method)) return reply({ error: 'method_not_allowed' }, 405, { Allow: allowed });
    if ((request.method === 'POST' || action === 'quiz') &&
        (!sameOrigin(request, url) || request.headers.get('Sec-Fetch-Site') === 'cross-site')) {
      return reply({ error: 'origin_not_allowed' }, 403);
    }
    const actor = await resolveAccessIdentity(request, env, url);
    if (!actor) return reply({ error: 'login_required', message: '请登录学员账号查看过关任务。' }, 401);
    const studentId = actor.studentId;
    if (actor.role !== 'student' || !studentId || actor.shared || actor.trial || studentId === 'stu_v2_local') {
      return reply({ error: 'student_account_required', message: '请使用个人学员账号进入过关任务。' }, 403);
    }
    const access = await artCourseStudentAccess(db, actor, loadSceneAccount);
    if (!access) {
      return reply({ error: 'art_scene_required', message: '请进入艺考学习台。' }, 403);
    }
    const assigned = actor.courseSandbox ? null : await getStudentArtSubjectOverride(db, studentId);
    const subjects = SUBJECTS.filter(({ key }) => membershipAllows(access, 'art', key) && (!assigned || assigned.includes(key)));
    const selected = subjects.length === SUBJECTS.length ? null : subjects.map(({ key }) => key);
    let enrollment = await db.prepare('SELECT start_date FROM art_100d_enrollments WHERE student_id = ?').bind(studentId).first();
    if (action === 'enroll' && !enrollment) {
      const readiness = await db.prepare('SELECT COUNT(*) AS groups FROM (SELECT 1 FROM art_100d_items GROUP BY day_index, subject_key)').first();
      if (readiness?.groups !== RECITATION_NEW_DAYS * SUBJECTS.length) {
        return reply({ error: 'curriculum_unavailable', message: '过关资料尚未就绪。' }, 503);
      }
      enrollment = { start_date: await ensureArtEnrollment(db, studentId, today, COURSE) };
    }
    if (!enrollment) {
      if (action === 'calendar') return reply({ active: false, today, subjects });
      return reply({ error: 'enrollment_required', message: '请先打开 100 天过关日历。' }, 409);
    }
    const startDate = enrollment.start_date;
    if (action === 'enroll' || action === 'calendar') return reply(await calendar(db, studentId, startDate, today, subjects));
    if (action === 'quiz/active') {
      const attempt = await getActiveRecitationQuiz(db, studentId);
      if (!attempt) return reply({ activeQuiz: null });
      const { results } = await worksheetRows(db, studentId, attempt.dayIndex, attempt.subjectKey).all();
      const entry = attempt.mode === 'wrong_only'
        ? (await reviewQueue(db, COURSE, studentId, today)).find(group => group.dayIndex === attempt.dayIndex && group.subjectKey === attempt.subjectKey)
        : null;
      return reply({ activeQuiz: await attachDraft(db, studentId, attempt.course, activeQuizPacket(attempt, results, entry?.mistakes)) });
    }
    if (action === 'quiz') {
      return reply(await startQuiz(db, studentId, startDate, today, url.searchParams, selected,env.ART_COORDINATION==='1' && !actor.courseSandbox));
    }
    if (action === 'result') {
      const { dayIndex, subjectKey } = quizTarget(url.searchParams);
      await rejectOtherArtQuiz(db, studentId);
      const attemptId = url.searchParams.get('attemptId');
      const attempt = await getSubmittedQuiz(db, quizCourse(dayIndex), studentId, { dayIndex, subjectKey, attemptId });
      if (!attempt) invalid('quiz_result_not_found', '交卷后才能查看闭卷结果。', 404);
      await rejectOtherArtQuiz(db, studentId);
      const progress = await subjectProgress(db, studentId, dayIndex, subjectKey).first();
      return reply(withQuizEvaluation({ ...withBlankStats(attempt.result), ...reviewTiming(progress, today) }, { unit: '卡', course: '100d' }));
    }
    if (action === 'quiz/draft') {
      const input = await readJsonBody(request, 1_500_000);
      const attempt = await recitationAttempt(db, studentId, input?.attemptId);
      return reply(await saveDraft(db, studentId, attempt?.course, attempt, input));
    }
    const mayRead=async d=>!actor.courseSandbox&&d<=100&&(getIsoWeekday(today)===1||scheduleDay(startDate,d)>today)&&await fiveDesk(db,studentId);
    if (action === 'study-mark') {
      if (getIsoWeekday(today) === 1 && (actor.courseSandbox||!await fiveDesk(db,studentId))) invalid('rest_day', '周一只开放本周错题复测。', 409);
      const input = await readJsonBody(request, 4096);
      const dayIndex = validatedDay(input?.dayIndex);
      await rejectOtherArtQuiz(db, studentId);
      const day = await studyDay(db, studentId, startDate, today, dayIndex, 'recite', subjects,false,await mayRead(dayIndex));
      return reply(await markStudyItem(db, COURSE, studentId, dayIndex, day.subjects.find(s => s.key === input.subjectKey), input, today));
    }
    if (action === 'day') {
      const rest=getIsoWeekday(today)===1;
      // Preserve the original rest-day response before validating any parameters.
      if(rest&&(actor.courseSandbox||url.searchParams.get('stage')!=='recite'||!await fiveDesk(db,studentId)))
        invalid('rest_day', '周一只开放本周错题复测。', 409);
      const stage = validatedStage(url.searchParams);
      if (stage === 'recite') await rejectOtherArtQuiz(db, studentId);
      const dayIndex=validatedDay(url.searchParams.get('day'));
      if(rest&&dayIndex>100)invalid('rest_day', '周一只开放本周错题复测。', 409);
      const preview=stage==='recite'&&(rest||await mayRead(dayIndex));
      const day = await studyDay(db, studentId, startDate, today, dayIndex, stage, subjects,
        env.ART_COORDINATION==='1' && !actor.courseSandbox,preview);
      if(preview)day.canGrade=false;
      if (stage === 'recite') await rejectOtherArtQuiz(db, studentId);
      if (stage === 'recite') await attachStudyMarks(db, COURSE, studentId, day);
      return reply(await attachCourseFeed(db,actor,COURSE,day,today));
    }
    if (action === 'review' && request.method === 'GET') {
      const stage = validatedStage(url.searchParams);
      if (stage === 'recite') await rejectOtherArtQuiz(db, studentId);
      const review = url.searchParams.get('queue') === '1'
        ? await cardQueue(db,studentId,today,stage,url.searchParams.get('summary') === '1',subjects)
        : await reviewGroups(db, studentId, today, stage);
      if (stage === 'recite') await rejectOtherArtQuiz(db, studentId);
      return reply(review);
    }
    if (action === 'grade' || action === 'review') {
      await rejectOtherArtQuiz(db, studentId);
      if (!trustedPaperGrader) invalid('teacher_paper_required', '纸卷成绩由授课老师回填，请提交闭卷答卷。', 403);
    }
    const input = await readJsonBody(request, action === 'submit' ? MAX_QUIZ_IMAGE_BODY : 512 * 1024);
    if (action === 'quiz/abandon') {
      const attempt = await recitationAttempt(db, studentId, input?.attemptId);
      if (!attempt) invalid('quiz_not_found', '未找到本次闭卷过关。', 404);
      return reply(await abandonQuiz(db, attempt.course, studentId, input.attemptId));
    }
    if (action === 'submit') {
      const nowMs = () => typeof services?.nowMs === 'function' ? services.nowMs() : Date.now();
      const result = await submitQuiz(request, env, db, studentId, today, input, decodeImage, nowMs);
      const row = await subjectProgress(db, studentId, result.dayIndex, result.subjectKey).first();
      return reply(withQuizEvaluation({ ...result, ...reviewTiming(row, today) }, { unit: '卡', course: '100d' }));
    }
    if (action === 'self-check') {
      const nowMs = () => typeof services?.nowMs === 'function' ? services.nowMs() : Date.now();
      return reply(await selfCheckQuiz(db, studentId, today, input, nowMs, selected));
    }
    if (action === 'answer-feedback') {
      return reply(await recordAnswerFeedback(db, studentId, today, input));
    }
    if (!Object.hasOwn(input ?? {}, 'wrongIds')) invalid('quiz_required', '请进入闭卷过关再提交线上作答。', 409);
    if (action === 'grade' && selected && !selected.includes(validateGradeBody(input).subjectKey)) {
      invalid('art_subject_not_enrolled', '该科目不在当前选科范围内。', 403);
    }
    return reply(action === 'grade' ? await grade(db, studentId, startDate, today, input, subjects)
      : await recordReview(db, studentId, today, input, subjects));
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ error: 'invalid_json' }, 400);
    if (!error.status && /\bquiz_in_progress\b/.test(error.message)) {
      return reply({ error: 'quiz_in_progress', message: '当前正在闭卷过关，请先提交或退出本次答卷。' }, 409);
    }
    if (error.status) return reply({ error: error.code || 'art_100d_request_failed', message: error.message,
      ...(error.activeQuiz && { activeQuiz: publicQuiz(error.activeQuiz) }) }, error.status,
    error.status === 429 ? { 'Retry-After': '60' } : {});
    console.error('Art 100-day request failed', { action, message: error.message });
    return reply({ error: 'art_100d_unavailable', message: '过关模块暂时无法使用，请稍后重试。' }, 503);
  }
}
