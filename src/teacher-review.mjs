import { accuracyLight } from './accuracy-light.mjs';
import { verifyWeeklyPractice } from './art-weekly-exams.mjs';
import {pendingTraining,verifyTraining} from './training-results.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { blankStats, commitQuiz, getQuizAttempt, quizScoreSummary, quizResultJson } from './art-quiz-session.mjs';
import { commitQueueOnly } from './art-review-queue.mjs';
import { verifyMockAttempt } from './art-mock.mjs';
import { needsSelfScore } from './art-mock-data.mjs';
import { addDaysIso,defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';

const fail = (status, message) => { throw Object.assign(new Error(message), { status, code:'teacher_review_invalid' }); };
const compact = value => typeof value === 'string' ? value : Array.isArray(value)
  ? value.map(compact).join(' ') : value?.text || value?.latex || value?.answer || '';
const subject = key => ({ physics:'phys', chemistry:'chem', biology:'bio' }[key] || key);
const rows = async stmt => (await stmt.all().catch(error => {
  if (/no such table: (?:main\.)?(?:art_quiz_attempts|art_100d_review_attempts|art_weekly_exams|art_mock_attempts|art_mock_assignments|senior_math_handout_student_attempts)\b/i.test(error.message)) return {results:[]};
  throw error;
})).results;

async function pendingHandouts(db, studentId) {
  if (!db) return [];
  const result = await rows(db.prepare(`SELECT a.id,a.question_id,a.answer_json,q.stem_json,q.answer_json AS reference,
    a.practice_id,a.created_at FROM senior_math_handout_student_attempts a
    JOIN senior_math_handout_student_questions q ON q.run_id=a.run_id AND q.id=a.question_id
    WHERE a.student_id=?1 AND a.correct IS NULL AND json_extract(a.answer_json,'$.selfCheck') IS NULL
    AND NOT EXISTS (SELECT 1 FROM senior_math_handout_student_attempts b
      WHERE b.student_id=a.student_id AND b.question_id=a.question_id AND b.run_id=a.run_id AND b.rowid>a.rowid)
    AND a.run_id=(SELECT id FROM senior_math_handout_runs WHERE status='published' ORDER BY published_at DESC,id DESC LIMIT 1)
    ORDER BY a.created_at DESC LIMIT 24`).bind(studentId));
  return result.map(r => {
    const a = JSON.parse(r.answer_json);
    return { id:r.id, source:'handout', subject:'math', label:'数学精品 · '+r.question_id, submittedAt:r.created_at,
      items:[{ id:r.question_id, max:1, prompt:compact(JSON.parse(r.stem_json)), submitted:a?.working || compact(a) || '纸笔作答，须当面核实',
        reference:compact(JSON.parse(r.reference)) }] };
  });
}

function pendingDaily(db, studentId, table) {
  return rows(db.prepare(`SELECT attempt_id,course,subject_key,day_index,submitted_at,result_json FROM ${table} a
    WHERE student_id=? AND state='submitted' AND json_extract(result_json,'$.awaitingTeacher')=1
    AND (json_extract(result_json,'$.short')=1 OR NOT EXISTS (SELECT 1 FROM ${table} b
      WHERE b.student_id=a.student_id AND b.course=a.course AND b.day_index=a.day_index AND b.subject_key=a.subject_key
      AND b.rowid>a.rowid AND b.state<>'abandoned' AND json_extract(b.result_json,'$.short') IS NOT 1))
    ORDER BY submitted_at DESC LIMIT 16`).bind(studentId));
}

export async function pendingTeacherReviews(env, actor, studentId) {
  const student = await requireRoleStudent(env.DB,actor,studentId,'teacher');
  const allowed = key => !student.assignedSubjectKeys || student.assignedSubjectKeys.includes(subject(key));
  const [handouts,daily,recitation,mock,ordinary,practice] = await Promise.all([
    allowed('math') ? pendingHandouts(env.SENIOR_MATH_HANDOUT_DB,studentId) : [],
    pendingDaily(env.DB,studentId,'art_quiz_attempts'),
    pendingDaily(env.DB,studentId,'art_100d_review_attempts'),
    rows(env.DB.prepare(`SELECT a.attempt_id,a.submitted_at,a.answers_json,a.scores_json,COALESCE(a.paper_json,c.paper_json) AS paper
      FROM art_mock_attempts a LEFT JOIN art_mock_assignments c ON a.assignment_id=c.assignment_id
      WHERE a.student_id=? AND a.status='submitted' ORDER BY a.submitted_at DESC LIMIT 12`).bind(studentId)),
    pendingTraining(env.DB,studentId,allowed),
    rows(env.DB.prepare(`SELECT exam_id,subject_key,week_index,submitted_at,question_snapshot_json,result_json
      FROM art_weekly_exams WHERE student_id=? AND practice=1 AND status='awaiting_review'
      ORDER BY submitted_at DESC LIMIT 12`).bind(studentId))
  ]);
  const items = [...handouts,...ordinary];
  for (const row of [...daily,...recitation]) {
    if (!allowed(row.subject_key)) continue;
    items.push({id:row.attempt_id, source:'daily', subject:subject(row.subject_key), label:`${row.course==='120d'?'艺考日练':'背诵卡'} · 第 ${row.day_index} 天`,
      submittedAt:row.submitted_at, items:JSON.parse(row.result_json).items.filter(q => q.graded===false)
        .map(q => ({ id:q.id, prompt:q.content || q.stem,
          submitted:q.reviewInk ? '手写作答' : q.parts?.map(p=>p.submitted || '未作答').join(' / ') || '纸笔作答，须当面核实',
          ...(q.reviewInk && {reviewInk:q.reviewInk}),
          reference:q.parts?.map(p=>p.expected || '暂无标准答案').join(' / ') || q.answer, max:1 })) });
  }
  for (const row of practice) {
    if (!allowed(row.subject_key)) continue;
    const questions = new Map(JSON.parse(row.question_snapshot_json).map(q=>[q.id,q]));
    items.push({id:row.exam_id,source:'weeklyPractice',subject:subject(row.subject_key),
      label:`第 ${row.week_index} 周随练`,submittedAt:row.submitted_at,
      items:JSON.parse(row.result_json).items.filter(q=>!q.graded).map(q=>({
        id:q.id, prompt:questions.get(q.id)?.stem, submitted:compact(q.submitted) || '未作答',
        reference:compact(questions.get(q.id)?.expected) || '暂无标准答案',max:1
      }))});
  }
  for (const row of mock) {
    const paper = JSON.parse(row.paper);
    if (!allowed(paper.subject)) continue;
    const answers=JSON.parse(row.answers_json);
    items.push({ id:row.attempt_id,source:'mock',subject:paper.subject,label:paper.title,submittedAt:row.submitted_at,
      items:paper.questions.filter(needsSelfScore).map(q=>({id:q.id,prompt:q.stem,submitted:compact(answers[q.id]) || '请核对原卷',
        max:q.points,reference:compact(q.answer)})) });
  }
  return { items:items.filter(row=>row.items.length) };
}

export async function verifyDailyAttempt(db, studentId, attemptId, reviewer, scores, day=defaultTodayShanghaiIso()) {
  const attempt = await getQuizAttempt(db,'120d',studentId,attemptId) ??
    await getQuizAttempt(db,'100d',studentId,attemptId) ?? await getQuizAttempt(db,'100d-review',studentId,attemptId);
  if (!attempt?.result?.awaitingTeacher || attempt.state!=='submitted') fail(409,'这份答卷已处理，请刷新。');
  if (!attempt.result.short) {
    const table = attempt.course === '100d-review' ? 'art_100d_review_attempts' : 'art_quiz_attempts';
    const latest = await db.prepare(`SELECT attempt_id FROM ${table}
      WHERE course=? AND student_id=? AND day_index=? AND subject_key=? AND state<>'abandoned'
      AND json_extract(result_json,'$.short') IS NOT 1 ORDER BY rowid DESC LIMIT 1`)
      .bind(attempt.course,studentId,attempt.dayIndex,attempt.subjectKey).first();
    if (latest?.attempt_id !== attemptId) fail(409,'该科已有新答卷，请刷新后复核。');
  }
  const items = attempt.result.items.map(item => {
    if (item.graded !== false) return item;
    if (![0,1].includes(scores[item.id])) fail(422,'请逐题核验。');
    const correct = scores[item.id] === 1;
    const { reviewInk, ...restItem } = item;
    return {...restItem,graded:true,correct,score:correct?1:0,maxScore:1,gradeSource:'教师复核',reviewSource:'teacher',
      parts:item.parts.map(({pendingReview,feedback,...rest})=>({...rest,correct}))};
  });
  if (attempt.result.short) {
    const { pendingIds, ...prior } = attempt.result;
    const result = { ...prior, items, ...quizScoreSummary(items), reviewSource:'teacher', reviewedBy:reviewer };
    result.blankStats = blankStats(items);
    result.accuracy = result.blankStats.correct * 100 / result.blankStats.total;
    result.light = accuracyLight(result.blankStats.correct, result.blankStats.total);
    const saved = await db.prepare(`UPDATE art_quiz_attempts SET result_json=? WHERE student_id=? AND attempt_id=?
      AND course='100d' AND state='submitted' AND json_extract(result_json,'$.awaitingTeacher')=1`)
      .bind(quizResultJson(result),studentId,attemptId).run();
    if (!saved.meta.changes) fail(409,'这份答卷已处理，请刷新。');
    return result;
  }
  if (attempt.mode === 'wrong_only' && attempt.progressVersion === 0) {
    return commitQueueOnly(db,{attempt,day,items,answerDigest:attempt.result.answerDigest,teacherReview:reviewer});
  }
  return commitQuiz(db,{attempt,allItemIds:items.map(item=>item.id),day,reviewOpenOn:addDaysIso(day,1),items,
    answerDigest:attempt.result.answerDigest,teacherReview:reviewer});
}

export async function verifyHandoutAttempt(db, studentId, attemptId, teacherId, earned) {
  if (![0,1].includes(earned)) fail(422,'请填写核验结果。');
  const decision=crypto.randomUUID();
  const [change] = await db.batch([
    db.prepare(`UPDATE senior_math_handout_student_attempts AS a SET correct=?,
        answer_json=json_object('original',json(answer_json),'reviewSource','teacher','reviewedBy',?,
          'reviewedAt',strftime('%Y-%m-%dT%H:%M:%fZ','now'),'decision',?)
      WHERE a.id=? AND a.student_id=? AND a.correct IS NULL AND json_extract(a.answer_json,'$.selfCheck') IS NULL
      AND NOT EXISTS (SELECT 1 FROM senior_math_handout_student_attempts b
        WHERE b.student_id=a.student_id AND b.run_id=a.run_id AND b.question_id=a.question_id AND b.rowid>a.rowid)`)
      .bind(earned,teacherId,decision,attemptId,studentId),
    db.prepare(`INSERT INTO senior_math_handout_student_progress
      (run_id,student_id,question_id,attempt_count,correct_count,wrong_count,last_correct,last_attempt_at)
      SELECT run_id,student_id,question_id,1,correct,1-correct,correct,json_extract(answer_json,'$.reviewedAt')
      FROM senior_math_handout_student_attempts WHERE id=? AND student_id=? AND json_extract(answer_json,'$.decision')=?
      ON CONFLICT(run_id,student_id,question_id) DO UPDATE SET attempt_count=attempt_count+1,
        correct_count=correct_count+excluded.correct_count,wrong_count=excluded.wrong_count,
        last_correct=excluded.last_correct,last_attempt_at=excluded.last_attempt_at`).bind(attemptId,studentId,decision)
  ]);
  if (!change.meta.changes) fail(409,'已有新作答或复核结果，请刷新。');
}

export async function applyTeacherReview(env,actor,input) {
  const {studentId,id,source,scores} = input;
  const records = await pendingTeacherReviews(env,actor,studentId);
  const current = records.items.find(row=>row.id===id && row.source===source);
  if (!current) fail(409,'没有可复核的该份作答。');
  if (!scores || typeof scores!=='object' || Array.isArray(scores) || Object.keys(scores).length!==current.items.length ||
    current.items.some(item=> !Object.hasOwn(scores,item.id) || !Number.isFinite(scores[item.id]) ||
      scores[item.id]<0 || scores[item.id]>item.max || (item.max===1 && !Number.isInteger(scores[item.id])))) {
    fail(422,'请逐题填写有效分数，不能留空。');
  }
  await requireRoleStudent(env.DB,actor,studentId,'teacher',current.subject);
  if (source==='training') await verifyTraining(env.DB,studentId,current,actor.accountId,scores);
  if (source==='mock') await verifyMockAttempt(env.DB,studentId,{id:actor.accountId,subject:current.subject},id,scores);
  if (source==='weeklyPractice') await verifyWeeklyPractice(env.DB,studentId,id,actor.accountId,scores);
  if (source==='daily') await verifyDailyAttempt(env.DB,studentId,id,actor.accountId,scores);
  if (source==='handout') await verifyHandoutAttempt(env.SENIOR_MATH_HANDOUT_DB,studentId,id,actor.accountId,scores[current.items[0].id]);
  return {ok:true,gradeSource:'教师复核',id};
}
