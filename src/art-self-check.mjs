import { evaluateSelfCheck, isGiveUpAnswer, MIN_SELF_CHECK_COOLDOWN_MS } from '../public/shared/recitation-key-points.mjs';
import { blankStats, buildLastSubmissionJson, quizResultJson, quizScoreSummary } from './art-quiz-session.mjs';
import { accuracyLight } from './accuracy-light.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';

function reject(code, message, status = 409) {
  throw Object.assign(new Error(message), { code, status });
}

// A frozen answer may be checked once. The next chance to turn a miss green
// is a new closed-book attempt. Never trust client-supplied points or totals.
export async function savePointCheck(db, attempt, input, now, analysis) {
  if (attempt?.state !== 'submitted' || !attempt.result?.items) reject('quiz_result_not_found', '请先交卷。', 404);
  const { result, course, studentId, attemptId, dayIndex, subjectKey } = attempt;
  await rejectOtherArtQuiz(db, studentId);
  const item = result.items.find(it => it.id === input.itemId);
  if (!item || item.carriedForward || !attempt.itemIds.includes(item.id) || !item.keyPoints?.length ||
      (!item.needsSelfCheck && !item.selfChecked)) reject('self_check_unavailable', '本题已判分，请在闭卷复测时重新作答。');
  const { checks, quickAction } = input;
  if (quickAction && !['all_hit','partial_missed','unmastered','failed'].includes(quickAction))
    reject('invalid_self_check', '请选择有效的核对方式。', 400);
  if (!quickAction || quickAction === 'partial_missed') {
    const ids = new Set(item.keyPoints.map(pt => pt.id));
    if (!Array.isArray(checks) || checks.length !== ids.size ||
        checks.some(c => !c || !ids.delete(c.id) || typeof c.hit !== 'boolean' || (c.hit && c.unmastered)) ||
        (quickAction && checks.every(c => c.hit))) reject('invalid_self_check', '请逐项核对并指出具体漏点。', 400);
  }
  const grade = evaluateSelfCheck({ keyPoints:item.keyPoints, existingParts:item.parts,
    checks: !quickAction || quickAction === 'partial_missed' ? checks : null, quickAction });
  if (item.selfChecked) {
    if (JSON.stringify(grade.keyPoints) === JSON.stringify(item.keyPoints) && item.cardStatus === grade.cardStatus) return result;
    reject('review_conflict', '已确认的结果不能改分，请闭卷复测。');
  }
  if (!item.reviewInk && grade.keyPoints.some(pt => pt.hit && isGiveUpAnswer(item.parts[pt.blankIndex]?.submitted))) {
    reject('empty_point', '未作答或标记不会的小问不能勾选命中。', 400);
  }
  const correct = grade.cardStatus === 'passed';
  if (correct && (!(now - result.submittedAtMs >= MIN_SELF_CHECK_COOLDOWN_MS) ||
      (input.elapsedMs != null && !(Number(input.elapsedMs) >= MIN_SELF_CHECK_COOLDOWN_MS)))) {
    reject('self_check_cooldown', '请对照标答满 2 秒再提交全命中。');
  }
  if (item.subquestionCount) {
    grade.parts.forEach((part,index) => {
      part.feedback = part.correct ? '本问已答对' : grade.keyPoints[index].unmastered ? '本问未掌握' : '本问有漏点';
    });
  }
  const updated = { ...item, ...grade, correct, score:Number(correct), graded:true, statusSource:'self',
    gradeSource:item.subquestionCount ? '逐问自查' : '逐点自查', canSelfCheck:false, needsSelfCheck:false, selfChecked:true,
    ...(analysis && { analysis: analysis(item, item.teacherContent, grade.parts) }) };
  const items = result.items.map(it => it === item ? updated : it);
  const rev = result.checkRevision || 0;
  const next = { ...result, partialIds:[], failedIds:[], items, ...quizScoreSummary(items), checkRevision:rev+1 };
  if (result.queueOnly) next.reviewWrongIds = items.filter(it => it.graded === false || !it.correct ||
    it.parts?.some(p => p.correct === false)).map(it => it.id);
  if (result.short) {
    const stats = next.blankStats = blankStats(items);
    const n = stats.correct + stats.wrong;
    next.accuracy = n ? stats.correct * 100 / n : null;
    next.light = n ? accuracyLight(stats.correct, n) : 'pending';
  }
  const attempts = course === '100d-review' ? 'art_100d_review_attempts' : 'art_quiz_attempts';
  const progress = course === '100d-review' ? 'art_100d_review_progress' :
    course === '120d' ? 'art_120d_progress' : 'art_100d_progress';
  const official = !result.short && !result.queueOnly;
  const scope = [studentId,dayIndex,subjectKey];
  const current = official ? await db.prepare(`SELECT version,last_submission_json FROM ${progress}
    WHERE student_id=? AND day_index=? AND subject_key=?`).bind(...scope).first() : null;
  const prior = JSON.parse(current?.last_submission_json || '{}');
  if (official && (prior.attemptId !== attemptId || current.version !== result.attemptCount))
    reject('stale_progress','请打开最新答卷。');
  // Optimistic guard covers two tabs checking different questions concurrently.
  const token = crypto.randomUUID();
  next.checkToken = token;
  const update = db.prepare(`UPDATE ${attempts} SET result_json=? WHERE attempt_id=? AND course=? AND student_id=?
    AND state='submitted' AND coalesce(json_extract(result_json,'$.checkRevision'),0)=?
    AND NOT EXISTS (SELECT 1 FROM ${attempts} newer WHERE newer.student_id=? AND newer.course=?
      AND newer.day_index=? AND newer.subject_key=? AND newer.state<>'abandoned' AND newer.rowid>${attempts}.rowid)
    ${official ? `AND EXISTS (SELECT 1 FROM ${progress} WHERE student_id=? AND day_index=? AND subject_key=?
      AND version=? AND json_extract(last_submission_json,'$.attemptId')=?)` : ''}`)
    .bind(quizResultJson(next),attemptId,course,studentId,rev,studentId,course,dayIndex,subjectKey,
      ...(official ? [...scope,current.version,attemptId] : []));
  const statements = [update];
  if (official) {
    const wrong = JSON.stringify(next.wrongIds);
    const snapshot = buildLastSubmissionJson({ ...next, reviewCarry:prior.reviewCarry });
    statements.push(db.prepare(`UPDATE ${progress} SET wrong_ids=?, wrong_item_ids_json=?,light=?,last_submission_json=?
      WHERE student_id=? AND day_index=? AND subject_key=? AND version=?
      AND EXISTS (SELECT 1 FROM ${attempts} WHERE attempt_id=? AND json_extract(result_json,'$.checkToken')=?)`)
      .bind(wrong,wrong,next.light,snapshot,...scope,current.version,attemptId,token));
  }
  const writes = await db.batch(statements);
  if (writes.some(w => !w.meta?.changes)) reject('stale_progress','答卷已更新，请重新打开最新结果。');
  return next;
}
