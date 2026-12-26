import { TRAINING } from './art-training-calendar.mjs';
// The queue is a projection of durable student records. There is no second
// write after grading that a navigation, lost response or retry could skip.
import {addDaysIso, getIsoWeekday} from '../art-sprint-engine.mjs';
import {decisionGuard, getQuizAttempt, quizScoreSummary, quizResultJson} from './art-quiz-session.mjs';
import {checkReplay, draftGuard, staleDraft} from './art-study-progress.mjs';

const keyOf = row => row.day_index + ':' + row.subject_key;
const fail = (code, message, status = 409) => { throw Object.assign(new Error(message), {code, status}); };
const missed = (item, cards) => item.correct === false ||
  (cards && item.parts?.some(part => part.correct === false));

// Retrieve only queue metadata. In particular, never load an entire history
// of ink, image data or explanations into the Worker for a dashboard counter.
function extraAttempts(db, table, course, studentId) {
  return db.prepare(`SELECT day_index,subject_key,attempt_id,progress_version,state,
    COALESCE(json_extract(result_json,'$.reviewedOn'),date(submitted_at,'+8 hours')) AS day,
    json_extract(result_json,'$.short') AS short, json_extract(result_json,'$.queueOnly') AS partial,
    json_extract(result_json,'$.awaitingTeacher') AS held,
    json_extract(result_json,'$.selfDecisions') AS decisions,
    json_extract(result_json,'$.wrongIds') AS autoWrong,
    coalesce(json_extract(result_json,'$.reviewWrongIds'),json_extract(result_json,'$.wrongIds'),'[]') AS wrong,
    CASE WHEN json_extract(result_json,'$.short')=1 OR json_extract(result_json,'$.queueOnly')=1 THEN
      (SELECT json_group_array(json_object(
        'id', json_extract(i.value,'$.id'),
        'cardStatus', json_extract(i.value,'$.cardStatus'),
        'statusSource', json_extract(i.value,'$.statusSource'),
        'missedPoints', json(coalesce(json_extract(i.value,'$.missedPoints'),'[]')),
        'missedPointIndexes', json(coalesce(json_extract(i.value,'$.missedPointIndexes'),'[]')),
        'totalKeyPoints', json_extract(i.value,'$.totalCount'),
        'studentAnswer', json_extract(i.value,'$.studentAnswer'),
        'hasInk', CASE WHEN json_extract(i.value,'$.reviewInk') IS NOT NULL THEN 1 ELSE 0 END,
        'blankIndexes', (SELECT json_group_array(cast(p.key as integer)) FROM json_each(i.value,'$.parts') p WHERE json_extract(p.value,'$.correct')=0)
      )) FROM json_each(result_json,'$.items') i WHERE json_extract(i.value,'$.correct')=0
        OR EXISTS (SELECT 1 FROM json_each(i.value,'$.parts') part WHERE json_extract(part.value,'$.correct')=0))
      ELSE NULL END AS mistake_meta
    FROM ${table} a WHERE student_id=? AND course=? AND state<>'abandoned' AND result_json IS NOT NULL
    AND (json_extract(result_json,'$.awaitingTeacher') IS NOT 1 OR NOT EXISTS
      (SELECT 1 FROM ${table} b WHERE b.student_id=a.student_id AND b.course=a.course AND b.day_index=a.day_index
       AND b.subject_key=a.subject_key AND b.rowid>a.rowid AND b.state<>'abandoned'))
    AND (state='active' OR json_extract(result_json,'$.short')=1 OR json_extract(result_json,'$.queueOnly')=1
      OR json_extract(result_json,'$.awaitingTeacher')=1) ORDER BY rowid`).bind(studentId, course);
}

// Scope the IDs to the live worksheet, in its actual order, including the
// personal assignments for recitation Days 101–120.
async function catalogIds(db, studentId, cards, pending) {
  const refs = pending.flatMap(g => [...g.wrong].map(id => [g.dayIndex, g.subjectKey, id]));
  if (!refs.length) return [];
  const query = `WITH wanted AS (SELECT json_extract(value,'$[0]') d, json_extract(value,'$[1]') s,
    json_extract(value,'$[2]') id FROM json_each(?)) `;
  const sql = cards ? `SELECT w.d,w.s,w.id,coalesce(r.sequence,i.sequence) seq FROM wanted w
    JOIN art_100d_items i ON i.item_id=w.id AND i.subject_key=w.s
    LEFT JOIN art_100d_review_items r ON r.student_id=? AND r.day_index=w.d AND r.subject_key=w.s AND r.item_id=w.id
    WHERE i.day_index=w.d OR r.item_id IS NOT NULL` :
    `SELECT w.d,w.s,w.id,i.sequence seq FROM wanted w JOIN ${TRAINING} i
      ON i.question_id=w.id AND i.subject_key=w.s AND i.training_day=w.d`;
  const statement = db.prepare(query + sql + ' ORDER BY w.d,w.s,seq');
  return (await statement.bind(JSON.stringify(refs), ...(cards ? [studentId] : [])).all()).results;
}

export async function reviewQueue(db, course, studentId, today, subjects) {
  const cards = course === '100d';
  if (!cards && course !== '120d') throw new Error('Unknown daily course');
  const progressTable = cards ? 'art_100d_progress' : 'art_120d_progress';
  const fields = `day_index,subject_key,total,wrong_ids,light,version,last_attempt_on,
    ${cards ? 'NULL' : 'review_open_on'} AS review_open_on,
    json_extract(last_submission_json,'$.attemptId') AS attempt_id,
    json_extract(last_submission_json,'$.reviewCarry') AS carried,
    json_extract(last_submission_json,'$.autoGradedCount') AS auto_graded_count,
    json_extract(last_submission_json,'$.pendingCount') AS pending_count,
    json_extract(last_submission_json,'$.awaitingTeacher') AS awaiting_teacher,
    json_extract(last_submission_json,'$.pendingIds') AS pending_ids_json,
    (SELECT json_group_array(json_extract(i.value,'$.id')) FROM json_each(last_submission_json,'$.items') i
      WHERE json_extract(i.value,'$.correct')=0 ${cards ? `OR EXISTS (
        SELECT 1 FROM json_each(i.value,'$.parts') part WHERE json_extract(part.value,'$.correct')=0)` : ''}) AS missed,
    json_extract(last_submission_json,'$.cardStats') AS card_stats,
    (SELECT json_group_array(json_object(
      'id', json_extract(i.value,'$.id'),
      'cardStatus', json_extract(i.value,'$.cardStatus'),
      'statusSource', json_extract(i.value,'$.statusSource'),
      'missedPoints', json(coalesce(json_extract(i.value,'$.missedPoints'),'[]')),
      'missedPointIndexes', json(coalesce(json_extract(i.value,'$.missedPointIndexes'),'[]')),
      'totalKeyPoints', json_extract(i.value,'$.totalKeyPoints'),
      'studentAnswer', json_extract(i.value,'$.studentAnswer'),
      'blankIndexes', (SELECT json_group_array(cast(p.key as integer)) FROM json_each(i.value,'$.parts') p WHERE json_extract(p.value,'$.correct')=0)
    )) FROM json_each(last_submission_json,'$.items') i
      WHERE json_extract(i.value,'$.correct')=0 OR EXISTS (
        SELECT 1 FROM json_each(i.value,'$.parts') part WHERE json_extract(part.value,'$.correct')=0)) AS mistake_meta`;
  const progressSql = `SELECT ${fields} FROM ${progressTable} WHERE student_id=?` +
    (cards ? ` UNION ALL SELECT ${fields} FROM art_100d_review_progress WHERE student_id=?` : '');
  const [progress, marks, ...attempts] = await db.batch([
    db.prepare(progressSql).bind(studentId, ...(cards ? [studentId] : [])),
    db.prepare('SELECT day_index,subject_key,item_id,learned_at FROM art_study_marks WHERE student_id=? AND course=?')
      .bind(studentId, course + ':unmastered'),
    extraAttempts(db, 'art_quiz_attempts', course, studentId),
    ...(cards ? [extraAttempts(db, 'art_100d_review_attempts', '100d-review', studentId)] : [])
  ]);
  const scopes = new Map();
  function group(row) {
    const key = keyOf(row);
    if (!scopes.has(key)) scopes.set(key, {dayIndex:row.day_index, subjectKey:row.subject_key, progress:null,
      wrong:new Set(), attemptId:null, last:'', holdReason:'', ids:[], meta:new Map()});
    return scopes.get(key);
  }
  function rememberMeta(g, rawJson, attemptId) {
    if (!rawJson) return;
    let list;
    try { list = JSON.parse(rawJson); } catch { return; }
    if (!Array.isArray(list)) return;
    for (const entry of list) {
      const id = String(entry?.id || '').replace(/^part:\d+:/u, '');
      if (!id) continue;
      let studentAnswer = entry.studentAnswer ?? null;
      if (entry.hasInk) {
        studentAnswer = { type: 'handwriting', attemptId, itemId: entry.id };
      }
      g.meta.set(id, {
        cardStatus: entry.cardStatus || 'failed',
        statusSource: entry.statusSource || 'rule',
        missedPoints: Array.isArray(entry.missedPoints) ? entry.missedPoints : [],
        missedPointIndexes: Array.isArray(entry.missedPointIndexes) ? entry.missedPointIndexes : [],
        totalKeyPoints: Number.isFinite(entry.totalKeyPoints) ? entry.totalKeyPoints : null,
        blankIndexes: Array.isArray(entry.blankIndexes) ? entry.blankIndexes : [],
        studentAnswer, student_answer: studentAnswer,
        missed_points: entry.missedPoints || [], status_source: entry.statusSource || 'rule',
        attemptId: attemptId || null
      });
    }
  }
  function remember(g, id, day) {
    g.wrong.add(id);
    if (day > g.last) g.last = day;
  }
  for (const p of progress.results) {
    const g = group(p);
    g.progress = p;
    g.last = p.last_attempt_on;
    g.attemptId = p.attempt_id;
    for (const id of JSON.parse(p.wrong_ids)) g.wrong.add(id);
    for (const id of JSON.parse(p.carried || '[]')) g.wrong.add(id);
    // Reconcile each definitive item of the current sheet only. An old
    // attempt must never resurrect a mistake cleared in a later version.
    for (const id of JSON.parse(p.missed)) g.wrong.add(id);
    rememberMeta(g, p.mistake_meta, p.attempt_id);
  }
  for (const batch of attempts) for (const a of batch.results) {
    const g = group(a);
    const day = a.day || today;
    if (a.short || (a.partial && a.state === 'submitted')) {
      // A later independent full assessment supersedes earlier practice.
      // A same-day correction is insufficient to clear a newly missed item.
      if (day < (g.progress?.last_attempt_on || '')) continue;
      if (a.partial && !g.progress) {
        g.wrong.clear();
        g.meta.clear();
        g.clearedOn = day;
        g.attemptId = a.attempt_id;
      }
      for (const id of JSON.parse(a.wrong)) remember(g, id.replace(/^part:\d+:/u,''), day);
      rememberMeta(g, a.mistake_meta, a.attempt_id);
      if (a.partial && a.held && !JSON.parse(a.autoWrong || '[]').length && g.wrong.size) {
        g.holdReason = '已收录，待教师复核后开放复测。';
      }
    } else if (a.progress_version === (g.progress?.version || 0)) {
      g.attemptId = a.attempt_id;
      g.holdReason = a.held ? '已收录，待教师复核后开放复测。' : '已收录，请先完成这份答卷的核对。';
      for (const id of JSON.parse(a.wrong)) remember(g, id, day);
      for (const [id, decision] of Object.entries(JSON.parse(a.decisions || '{}'))) {
        if (decision === 'wrong') remember(g, id, day);
      }
    }
  }
  for (const m of marks.results) {
    const g = group(m);
    const day = m.learned_at.slice(0,10);
    if (day >= (g.progress?.last_attempt_on || g.clearedOn || '')) remember(g, m.item_id, day);
  }
  const pending = [...scopes.values()].filter(g => g.wrong.size && (!subjects || subjects.some(s => s.key === g.subjectKey)));
  const result = [];
  for (const {d,s,id} of await catalogIds(db, studentId, cards, pending)) {
    const g = scopes.get(d + ':' + s);
    if (!g.ids.length) {
      const next = addDaysIso(g.last,1);
      const nextReviewAt = g.progress?.review_open_on > next ? g.progress.review_open_on : next;
      if (cards && getIsoWeekday(today) === 1 && g.last < addDaysIso(today,-6)) {
        g.holdReason = '周一只复测本周错卡，较早的错卡周二可重测。';
      }
      result.push({dayIndex:d, subjectKey:s, ids:g.ids, progress:g.progress, attemptId:g.attemptId,
        nextReviewAt, holdReason:g.holdReason, canGrade:!g.holdReason && nextReviewAt <= today,
        mistakes: Object.fromEntries([...g.meta.entries()].filter(([mid]) => g.wrong.has(mid)))});
    }
    g.ids.push(id);
  }
  return result;
}

// A paper review grades only the previous official wrong_ids. Additional
// practice or explicitly marked items were not on that paper.
export async function paperReviewSnapshot(db, course, studentId, today, progress) {
  const queue = await reviewQueue(db, course, studentId, today);
  const group = queue.find(g => g.dayIndex === progress.day_index && g.subjectKey === progress.subject_key);
  const tested = new Set(JSON.parse(progress.wrong_ids));
  const reviewCarry = group?.ids.filter(id => !tested.has(id)) || [];
  return JSON.stringify({mode:'paper', ...(reviewCarry.length ? {reviewCarry} : {})});
}

// Only a previously submitted, frozen subjective item accepts a decision.
// Merge different items from concurrent devices without reopening the sheet.
export async function saveReviewDecision(db, studentId, {attemptId, itemId, decision}) {
  if (typeof itemId !== 'string' || !['wrong','right'].includes(decision)) {
    fail('invalid_decision','请逐题选择正确或有误。',400);
  }
  for (let tries=0; tries<3; tries++) {
    const attempt = await getQuizAttempt(db,'120d',studentId,attemptId);
    const result = attempt?.result;
    if (attempt?.state !== 'active' || !result?.canSelfScore) fail('self_score_unavailable','请重新打开已交答卷核对。');
    if (!result.items.some(item => item.id === itemId && item.graded === false)) {
      fail('invalid_decision','只能核对本次已交卷的待评题。',400);
    }
    const saved = result.selfDecisions || {};
    if (saved[itemId] === decision) return {itemId,decision};
    const updated = await db.prepare(`UPDATE art_quiz_attempts
      SET result_json=json_set(result_json,'$.selfDecisions',json(?))
      WHERE student_id=? AND course='120d' AND attempt_id=? AND state='active'
      AND json_extract(result_json,'$.canSelfScore')=1
      AND coalesce(json_extract(result_json,'$.selfDecisions'),'{}')=?`)
      .bind(JSON.stringify({...saved,[itemId]:decision}),studentId,attemptId,JSON.stringify(saved)).run();
    if (updated.meta.changes) return {itemId,decision};
  }
  fail('review_conflict','另一台设备更新了核对记录，请重新打开答卷。');
}

// A queue formed before the first full attempt (short practice or flagged
// items) can be retested without awarding a score for unattempted questions.
export async function commitQueueOnly(db, {attempt, day, items, answerDigest, revision, teacherReview, extraResult}) {
  const {attemptId,dayIndex,subjectKey,studentId,course,mode,itemIds} = attempt;
  const cards = course !== '120d';
  if (mode !== 'wrong_only' || attempt.progressVersion !== 0 || !items.length || items.length !== itemIds.length ||
      items.some((item,i) => item.id !== itemIds[i] ||
        (item.graded === false ? teacherReview || item.correct !== null : typeof item.correct !== 'boolean'))) {
    fail('quiz_changed','本次复测内容已变化，请重新打开。');
  }
  const missedIds = items.filter(item => item.graded === false || missed(item, cards)).map(item => item.id);
  const snapshot = {...(extraResult || {}),attemptId,dayIndex,subjectKey,mode,items,answerDigest,queueOnly:true,reviewedOn:day,
    ...quizScoreSummary(items),reviewWrongIds:missedIds,canRetest:false,nextReviewAt:addDaysIso(day,1),
    ...(teacherReview ? {reviewSource:'teacher',reviewedBy:teacherReview,reviewedAt:new Date().toISOString()} : {})};
  const personal = course === '100d-review';
  const attempts = personal ? 'art_100d_review_attempts' : 'art_quiz_attempts';
  const progress = personal ? 'art_100d_review_progress' : cards ? 'art_100d_progress' : 'art_120d_progress';
  const guard = cards && !teacherReview ? draftGuard(course,studentId,attemptId,revision) : decisionGuard(attempt);
  const precondition = teacherReview ? "state='submitted' AND json_extract(result_json,'$.awaitingTeacher')=1" : "state='active'";
  const change = await db.prepare(`UPDATE ${attempts} SET result_json=?,state='submitted',submitted_at=datetime('now')
    WHERE student_id=? AND course=? AND attempt_id=? AND ${precondition} ${guard.sql}
      AND NOT EXISTS (SELECT 1 FROM ${progress} WHERE student_id=? AND day_index=? AND subject_key=?)`)
    .bind(quizResultJson(snapshot),studentId,course,attemptId,...guard.params,studentId,dayIndex,subjectKey).run();
  if (change.meta.changes) return snapshot;
  const saved = await getQuizAttempt(db,course,studentId,attemptId);
  if (!teacherReview && saved?.state === 'submitted') return checkReplay(saved.result,answerDigest);
  if (cards && saved?.state === 'active') staleDraft();
  if (!cards && guard.sql) fail('review_conflict','核对结果已更新，请重新打开答卷。');
  fail('quiz_changed','复测记录已变化，请刷新后查看。');
}
