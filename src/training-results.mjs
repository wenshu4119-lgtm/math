import { accuracyLight, practiceLight } from './accuracy-light.mjs';
import { findManualNodeById } from '../manual-catalog.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';
import { QBANK_USABLE_SQL } from '../qbank-library.mjs';
import { ENGLISH_WRITTEN_QUESTION_SQL } from './english-written-scope.mjs';

// Share one eligibility rule across assembly, top-up and submission. Use only the original D1 id.
export const TRAINING_QUESTION_SQL = `${QBANK_USABLE_SQL} AND ${ENGLISH_WRITTEN_QUESTION_SQL}
  AND q.review_status NOT IN ('disabled','deleted','archived')
  AND (q.stage <> 'senior' OR q.subject_key <> 'politics' OR q.review_status='approved')
  AND trim(q.answer_text) NOT IN ('略','暂无答案','无答案','答案略')
  AND q.q_id NOT GLOB 'fb_*' AND q.q_id NOT GLOB 'demo_*'
  AND q.q_id NOT GLOB 'gen_*' AND q.q_id NOT GLOB 'seed_*'`;

const types = new Set(['daily', 'targeted', 'weekend_burst', 'daily_review']);
const fields = new Set(['studentId', 'type', 'attemptId', 'revision', 'stage', 'subjectKey', 'mode', 'checked', 'answers']);
const answerFields = new Set(['qId', 'nodeId', 'choice', 'selfMark']);
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const deny = (code, message, status = 400) => { throw Object.assign(new Error(message), { code, status }); };
const conflict = () => deny('attempt_conflict', '这份试卷已提交或已在其他设备修订，请刷新后核对报告。', 409);

function validate(actor, body) {
  if (actor?.role !== 'student' || actor.shared || actor.trial || !actor.studentId || body?.studentId !== actor.studentId) {
    deny('student_not_owned', '仅限正式学员提交本人试卷。', 403);
  }
  if (!plain(body) || Object.keys(body).some(k => !fields.has(k)) ||
    typeof body.attemptId !== 'string' || !/^[\w-]{8,96}$/.test(body.attemptId) ||
    !Number.isSafeInteger(body.revision) || body.revision < 1 || !types.has(body.type) ||
    !['junior','senior','art_culture'].includes(body.stage) || typeof body.subjectKey !== 'string' ||
    !/^[a-z]{2,16}$/.test(body.subjectKey) || !['print','handwriting'].includes(body.mode) ||
    (body.mode === 'print' && body.checked !== true) ||
    !Array.isArray(body.answers) || !body.answers.length || body.answers.length > 60) {
    deny('invalid_attempt', '请提交已核对的本次作答。');
  }
  const ids = new Set();
  for (const answer of body.answers) {
    if (!plain(answer) || Object.keys(answer).some(k => !answerFields.has(k)) ||
      typeof answer.qId !== 'string' || !answer.qId || answer.qId.length > 200 || ids.has(answer.qId) ||
      /^(?:fb_|demo_|gen_|seed_)/.test(answer.qId) || typeof answer.nodeId !== 'string' ||
      !/^[a-zA-Z0-9_-]{1,128}$/.test(answer.nodeId) ||
      (Object.hasOwn(answer, 'choice') ? (body.mode === 'print' || Object.hasOwn(answer, 'selfMark') ||
        typeof answer.choice !== 'string' || !/^[A-Z]{0,26}$/.test(answer.choice)) : !['right','wrong'].includes(answer.selfMark))) {
      deny('invalid_answer', '题目来源或作答信息无效。');
    }
    ids.add(answer.qId);
  }
  if (body.type === 'daily' && body.answers.some(q => q.nodeId !== body.answers[0].nodeId)) {
    deny('invalid_task', '同一份日练只能提交对应考点的题目。');
  }
}

async function grade(db, body, scope) {
  const ids = body.answers.map(q => q.qId);
  const { results } = await db.prepare(`SELECT q_id, manual_node_id, question_type, stem_text, options_json,
    answer_text, analysis_text FROM question_bank q WHERE q_id IN (SELECT value FROM json_each(?))
    AND stage=? AND subject_key=? AND ${TRAINING_QUESTION_SQL}`)
    .bind(JSON.stringify(ids), scope.bankStage, scope.subjectKey).all();
  const rows = new Map(results.map(row => [row.q_id, row]));
  return body.answers.map(input => {
    const row = rows.get(input.qId);
    const node = findManualNodeById(input.nodeId);
    if (!row || !node || node.subjectKey !== body.subjectKey || node.stage !== scope.bankStage ||
        row.manual_node_id !== input.nodeId || !row.stem_text?.trim()) {
      deny('invalid_question_source', '题目与指定的学科或考点不匹配，请重新组卷。', 422);
    }
    let options = [];
    try { options = JSON.parse(row.options_json); } catch {}
    if (!Array.isArray(options)) options = [];
    const choice = Object.hasOwn(input, 'choice');
    if (choice && !options.length || body.type === 'targeted' && body.mode === 'handwriting' && options.length && !choice) {
      deny('invalid_answer', '选择题请提交实际选项。');
    }
    const isCorrect = choice
      ? gradeAnswerSmart(input.choice, row.answer_text, { choice: true }).correct
      : input.selfMark === 'right';
    return { qId: input.qId, nodeId: input.nodeId, nodeTitle: node.title, isCorrect, questionType: row.question_type,
      ...(choice && { picked: [...new Set(input.choice)].sort().join('') }),
      stage: body.stage, subjectKey: body.subjectKey, stem: row.stem_text, options, answer: row.answer_text, analysis: row.analysis_text };
  });
}

const light = practiceLight;

// Only fields computed from verified bank rows can reach the existing cloud profile.
// Retain one grade per question per attempt. A revision changes its contribution in place.
function apply(state, body, rows, prior) {
  const { attemptId, type, revision, stage, subjectKey, mode } = body;
  const daily = type === 'daily';
  const review = type === 'daily_review';
  const version = state.trainingVersion = (Number(state.trainingVersion) || 0) + 1;
  const sequence = prior?.sequence || version;
  const now = prior?.createdAt || new Date().toISOString();
  state.stage ||= stage;
  state.nodeStats ||= {};
  state.dailyTasks ||= [];
  state.examReports ||= [];
  state.wrongBank ||= [];
  const byNode = new Map();
  for (const [index, q] of rows.entries()) {
    if (!byNode.has(q.nodeId)) byNode.set(q.nodeId, { nodeId:q.nodeId, nodeTitle:q.nodeTitle, total:0, wrong:0 });
    const item = byNode.get(q.nodeId);
    item.total++;
    if (!q.isCorrect) item.wrong++;
    const previous = prior?.grades[index];
    const existing = state.wrongBank.find(w => w.qId === q.qId);
    const change = Number(!q.isCorrect) - Number(previous?.isCorrect === false);
    if (existing) {
      existing.wrongCount = Math.max(0, Number(existing.wrongCount ?? 1) + change);
      if (!existing.wrongCount) {
        state.wrongBank.splice(state.wrongBank.indexOf(existing), 1);
        continue;
      }
      if ((existing.trainingSequence || 0) > sequence) continue;
      Object.assign(existing, { resolved: q.isCorrect, updatedAt: now, trainingSequence: sequence });
    } else if (!q.isCorrect) {
      // An older corrected paper can introduce a miss that has already been fixed by a later practice.
      const newer = prior && [...state.examReports, ...state.dailyTasks]
        .filter(row => row.sequence > sequence && row.grades?.some(grade => grade.qId === q.qId))
        .sort((a,b) => b.sequence - a.sequence)[0];
      state.wrongBank.unshift({ ...q, id: 'wb_' + crypto.randomUUID(), source: review ? '错题复盘' : daily ? '每日任务' : '阶段靶向检测',
        priority: daily || review ? 'high' : 'critical', wrongCount: 1, resolved: !!newer?.grades.find(g => g.qId === q.qId)?.isCorrect,
        addedAt: now, trainingSequence: newer?.sequence || sequence });
    }
  }
  const nodeChanges = [...byNode.values()];
  for (const item of nodeChanges) {
    const rec = state.nodeStats[item.nodeId] ||= { attempts:0, correct:0, wrong:0 };
    const history = rec.history ||= [];
    const old = history.find(event => event.attemptId === attemptId);
    if (prior && !old) conflict();
    item.beforeLight = old?.beforeLight || light(rec);
    const delta = item.wrong - (old?.wrong || 0);
    rec.attempts = (rec.attempts || 0) + (old ? 0 : item.total);
    rec.correct = (rec.correct || 0) + (old ? 0 : item.total) - delta;
    rec.wrong = (rec.wrong || 0) + delta;
    const event = old || { attemptId, at:now, type:review ? 'review_' + mode : daily ? 'daily_' + mode : 'exam_' + type, total:item.total,
      beforeLight:item.beforeLight, priorBlind:rec.studentBlindRequired || '' };
    item.examAccuracy = 100 * (item.total - item.wrong) / item.total;
    Object.assign(event, { wrong:item.wrong, accuracy:item.examAccuracy });
    if (!old) history.push(event);
    const latestOfKind = history.findLast(row => row.type?.startsWith(review ? 'review_' : daily ? 'daily_' : 'exam_'));
    if (history.at(-1) === event) {
      rec.lastUpdatedAt = now;
      rec.source = event.type;
    }
    if (latestOfKind === event) {
      if (review) {
        rec.lastReviewAt = now;
      } else if (daily) {
        rec.lastDailyAt = now;
        rec.lastDailyAccuracy = item.examAccuracy;
      } else {
        rec.lastExamAt = now;
        rec.examOverride = accuracyLight(item.total - item.wrong, item.total);
        rec.examVeto = false;
        rec.studentBlindRequired = item.wrong ? now : event.priorBlind || (item.beforeLight === 'red' ? now : '');
      }
      rec.redSinceAt = light(rec) === 'red' ? rec.redSinceAt || now : '';
    }
    item.afterLight = light(rec);
    item.ruleTag = item.wrong ? '有错题，请复习' : item.afterLight === 'red' ? '继续完成变式盲测' : '考评通过';
  }
  const grades = rows.map(({ qId, nodeId, isCorrect, picked }) => ({
    qId, nodeId, isCorrect, ...(picked != null && { picked })
  }));
  const base = { attemptId, revision, sequence, stage, subjectKey, type, createdAt:now, mode, grades };
  const wrong = rows.filter(q => !q.isCorrect);
  const scoreRate = 100 * (rows.length - wrong.length) / rows.length;
  const weakNodeIds = nodeChanges.filter(n => n.wrong).map(n => n.nodeId);
  const subjectLabel = findManualNodeById(rows[0].nodeId)?.subjectLabel || subjectKey;
  if (daily) {
    const { nodeId, nodeTitle, beforeLight, afterLight } = nodeChanges[0];
    const completed = { ...base, taskId:attemptId, nodeId, nodeTitle, subjectLabel, status:'completed', completedAt:now,
      result:{ total:rows.length, accuracy:scoreRate, correctCount:rows.length - wrong.length, wrongCount:wrong.length,
        wrongQIds:wrong.map(q => q.qId), prevLight:beforeLight, nextLight:afterLight }, questions:rows };
    const index = state.dailyTasks.findIndex(t => t.taskId === attemptId);
    if (index === -1) state.dailyTasks.unshift(completed);
    else state.dailyTasks[index] = completed;
  } else {
    const title = { targeted:'靶向检测卷', daily_review:'昨日原题核验', weekend_burst:'单科爆破变式闯关' }[type];
    const report = { ...base, reportId:'rep_' + attemptId, subjectLabel, title:subjectLabel + title,
      totalQuestions:rows.length, wrongQuestions:wrong.length, scoreRate, testedNodeCount:nodeChanges.length,
      vetoDowngradedCount:nodeChanges.filter(n => n.afterLight === 'red' && n.beforeLight === 'green').length,
      directGreenCount:nodeChanges.filter(n => n.afterLight === 'green' && n.beforeLight === 'gray').length,
      weakNodeIds, nodeChanges, suggestions:weakNodeIds.length ? ['先订正错题，再做同一考点的变式练习。'] : ['本次全部答对，请按计划继续练习。'] };
    if (prior) state.examReports[state.examReports.indexOf(prior)] = report;
    else state.examReports.unshift(report);
  }
}

export async function submitTrainingResult(db, actor, body, accessScope) {
  validate(actor, body);
  const scope = await accessScope(body.stage, body.subjectKey, {
    oneSubject:true, bridge:body.type === 'daily', nodeIds:body.answers.map(q => q.nodeId)
  });
  const rows = await grade(db, body, scope);
  for (let retry = 0; retry < 5; retry++) {
    const profile = await db.prepare('SELECT workspace_state_json FROM student_profiles WHERE student_id=?').bind(actor.studentId).first();
    if (!profile) deny('profile_not_found', '请刷新学员信息后重试。', 404);
    const workspace = JSON.parse(profile.workspace_state_json || '{}');
    const state = workspace.v2State ||= {};
    const prior = state.examReports?.find(r => r.attemptId === body.attemptId)
      || state.dailyTasks?.find(t => t.taskId === body.attemptId && t.status === 'completed');
    const response = replayed => ({ saved:true, replayed, studentId:actor.studentId, attemptId:body.attemptId,
      trainingVersion:state.trainingVersion, nodeStats:state.nodeStats, wrongBank:state.wrongBank,
      dailyTasks:state.dailyTasks, examReports:state.examReports });
    if (prior) {
      if (prior.type !== body.type || prior.mode !== body.mode || prior.stage !== body.stage ||
        prior.subjectKey !== body.subjectKey || prior.grades?.length !== rows.length ||
        rows.some((q, i) => q.qId !== prior.grades[i].qId || q.nodeId !== prior.grades[i].nodeId)) conflict();
      // Equal scores alone cannot distinguish replaying A from changing a wrong answer to D.
      // Older reports did not retain choices, so keep their existing replay semantics.
      if (prior.revision === body.revision && rows.every((q,i) => q.isCorrect === prior.grades[i].isCorrect &&
        (prior.grades[i].picked == null || q.picked === prior.grades[i].picked))) return response(true);
      if (body.mode !== 'print' || body.revision !== prior.revision + 1) conflict();
    } else if (body.revision !== 1) conflict();
    apply(state, body, rows, prior);
    // Atomic compare-and-swap guards both concurrent replays and unrelated profile edits.
    const saved = await db.prepare(`UPDATE student_profiles SET workspace_state_json=?, updated_at=datetime('now')
      WHERE student_id=? AND workspace_state_json=?`).bind(JSON.stringify(workspace), actor.studentId, profile.workspace_state_json).run();
    if (saved.meta.changes === 1) return response(false);
  }
  deny('training_busy', '学习记录正在更新，请重试。', 503);
}
