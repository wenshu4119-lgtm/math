import {ensureVariants,practiceCycles} from './src/variant-store.mjs';
import { ensureEvidence, evidenceWrite, qbankEvents } from './src/mastery-evidence.mjs';
import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import { masteryLightSql } from './src/accuracy-light.mjs';
import { gradeAnswerSmart } from './public/shared/grade-answer-smart.mjs';
import { gradeManualAnswer } from './public/shared/manual-question.mjs';
import { findManualNodeById } from './manual-catalog.mjs';
import { buildDeepStudyDigest } from './art-sprint-engine.mjs';
import { loadArtFoundationProcessFigures } from './art-foundation.mjs';

const MODES = new Set(['online', 'offline_fill']);
const MAX_QUESTIONS = 80;
const QUESTION_COLUMNS = `q_id, manual_node_id, stage, subject_key, question_type, difficulty,
  stem_text, options_json, answer_text, analysis_text, diagram_svg`;
const ADVANCED_MARKERS = ['压轴', '困难', '较难', '难题', '挑战', 'hard', 'advanced', 'challenge'];
export const ART_FOUNDATION_QUESTION_SQL = ADVANCED_MARKERS.map(marker =>
  `instr(lower(COALESCE(q.difficulty,'') || ' ' || COALESCE(q.question_type,'')), '${marker}') = 0`).join(' AND ');
export function isArtFoundationQuestion(question) {
  const tags = `${question.difficulty || ''} ${question.question_type || question.questionType || ''}`.toLowerCase();
  return ADVANCED_MARKERS.every(marker => !tags.includes(marker));
}
const REVIEWABLE = "COALESCE(review_status, 'unreviewed') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')";
const dayShanghai = (timestamp = Date.now()) => new Date(timestamp + 8 * 3600000).toISOString().slice(0, 10);

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch (_) {
    return [];
  }
}

function id(value, max = 180) {
  if (typeof value !== 'string') return '';
  const trimmed = value.trim();
  return trimmed.length <= max ? trimmed : '';
}

function safeOption(value) {
  if (Array.isArray(value)) return value.map(item => String(item)).join('');
  return typeof value === 'string' ? value : '';
}

function checkedIds(values, limit = MAX_QUESTIONS) {
  if (!Array.isArray(values) || values.length > limit || values.some(value => !id(value))) {
    fail(400, 'invalid_question_ids', '提交的题目列表不完整或超过单次作答上限。');
  }
  const clean = values.map(value => id(value));
  if (new Set(clean).size !== clean.length) fail(400, 'duplicate_question_ids', '同一次作答只能为每道题提交一个结果。');
  return clean;
}

function normalizeBody(body) {
  const mode = body?.mode;
  if (!MODES.has(mode)) fail(400, 'invalid_practice_mode', '请选择在线作答或打印回填。');
  const submissionId = id(body.submissionId, 96);
  if (!/^[A-Za-z0-9_-]{8,96}$/.test(submissionId)) fail(400, 'invalid_submission_id', '作答记录缺少有效编号。');
  if (mode === 'offline_fill') {
    const paperId = id(body.paperId);
    if (!paperId) fail(400, 'missing_paper_id', '请先打开已生成的打印试卷。');
    return { submissionId, mode, paperId, wrongQuestionIds: checkedIds(body.wrongQuestionIds ?? []).sort() };
  }
  if (!Array.isArray(body.answers) || !body.answers.length || body.answers.length > MAX_QUESTIONS) {
    fail(400, 'invalid_answers', '请至少作答一道题，单次提交不超过80道。');
  }
  checkedIds(body.answers.map(row => row?.questionId));
  const answers = body.answers.map(row => {
    const answer = safeOption(row.answer).trim();
    const handwritingProof = id(row.handwritingProof, 4096);
    const selfCheck = row.selfCheck === 'right' || row.selfCheck === 'wrong' ? row.selfCheck : '';
    if (answer.length > 3000 || (row.handwritingProof && !handwritingProof)
        || (row.selfCheck && !selfCheck)) fail(400, 'invalid_answer', '作答内容或核对结果格式不正确。');
    return { questionId: id(row.questionId), answer, handwritingProof, selfCheck, ...(row.unsure===true?{unsure:true}:{}) };
  });
  return { submissionId, mode, answers };
}

function canonicalPayload(input) {
  if (input.mode === 'offline_fill') return JSON.stringify([input.mode, input.paperId, input.wrongQuestionIds]);
  return JSON.stringify([input.mode, [...input.answers].sort((a,b) => a.questionId.localeCompare(b.questionId))]);
}

async function payloadHash(input) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(canonicalPayload(input)));
  return [...new Uint8Array(bytes)].map(byte => byte.toString(16).padStart(2, '0')).join('');
}

function questionOptions(question) {
  return Array.isArray(question.options) ? question.options : parseJsonArray(question.options_json);
}

// Only the server reads the structured answer and private image keys.
export function manualQbankEntry(row) {
  const id = row.q_id || row.question_id || row.qId;
  if (!id?.startsWith('manual_')) return null;
  try {
    const entry = (row.mathStudy || JSON.parse(row.math_study_json || '{}')).manualEntry;
    return entry?.requestId && id === 'manual_' + entry.requestId ? entry : null;
  } catch { return null; }
}

export function manualQbankImageUrl(qId, stage, subjectKey, manualImage) {
  return '/api/qbank/question?' + new URLSearchParams({ qId, stage, subjectKey, manualImage });
}

export function isQbankObjective(question) {
  const nodeId = question.manual_node_id || question.manualNodeId || question.nodeId || '';
  const type = String(question.question_type || question.questionType || '');
  return nodeId.startsWith('junior_math_pep_') || questionOptions(question).length > 0 || /选择|填空|判断|辨析选项/.test(type);
}

export function gradeQbankAnswer(question, answer) {
  question = reviewedBankQuestion(question);
  const options = questionOptions(question);
  const entry = manualQbankEntry(question);
  if (entry) return gradeManualAnswer({
    ...entry,
    subjectKey: question.subject_key || question.subjectKey || question.subject || question.bankSubject,
    stem: question.stem_text || question.stem, options
  }, answer);
  const nodeId = question.manual_node_id || question.manualNodeId || question.nodeId || question.bankNodeId || '';
  const juniorMath = nodeId.startsWith('junior_math_pep_');
  const ordered = /^art_hubei_cn_v1_p\d\d_dicta_q17$/.test(question.q_id || question.qId || question.question_id || '');
  return gradeAnswerSmart(answer, question.answer_text || question.answer, {
    subject: juniorMath ? 'math' : question.subject_key || question.subjectKey || question.subject || question.bankSubject,
    questionType: question.question_type || question.questionType,
    prompt: question.stem_text || question.stem,
    detailAnalysis: question.detail_analysis_json || question.detailAnalysis || question.math_study_json,
    juniorMath,
    ordered,
    ...(options.length && options.length <= 26 ? { choice: true, maxChoice: String.fromCharCode(64 + options.length) } : {})
  });
}

export function gradeQbankExactAnswer(question, answer) {
  question = reviewedBankQuestion(question);
  return gradeQbankAnswer(question, answer).correct;
}

function scopeSql({ stage, subject, allowedSubjects,allowedNodeIds }, alias = '') {
  const column = name => alias ? `${alias}.${name}` : name;
  const filters = { terms: [], values: [] };
  if (stage) {
    filters.terms.push(`${column('stage')} = ?`);
    filters.values.push(stage);
  }
  if (subject && subject !== 'all') {
    filters.terms.push(`${column('subject')} = ?`);
    filters.values.push(subject);
  }
  if (Array.isArray(allowedSubjects)) {
    filters.terms.push(`${column('subject')} IN (SELECT value FROM json_each(?))`);
    filters.values.push(JSON.stringify(allowedSubjects));
  }
  if (Array.isArray(allowedNodeIds)) {
    filters.terms.push(`${column('node_id')} IN (SELECT value FROM json_each(?))`);
    filters.values.push(JSON.stringify(allowedNodeIds));
  }
  return { filter: filters.terms.length ? ' AND ' + filters.terms.join(' AND ') : '', args: filters.values };
}

function questionDto(row) {
  row = reviewedBankQuestion(row);
  const nodeId = row.node_id || row.manual_node_id || '';
  return {
    qId: row.question_id || row.q_id, nodeId,
    nodeTitle: findManualNodeById(nodeId)?.title || row.node_title || nodeId || '题库练习',
    stage: row.stage, subjectKey: row.subject || row.subject_key,
    questionType: row.question_type || '', stem: row.stem_text || '', options: questionOptions(row),
    answer: row.answer_text || '', analysis: row.analysis_text || '',
    wrongCount: Number(row.wrong_count || 0), addedAt: row.first_wrong_at || row.created_at || '',
    updatedAt: row.created_at || '', resolved: false
  };
}

function gradeDto(row) {
  row = reviewedBankQuestion(row);
  const entry = manualQbankEntry(row);
  const deepStudy = !entry && (row.math_study_json || row.cn_study_json || row.junior_study_json) ? buildDeepStudyDigest(row) : null;
  return {
    questionId: row.question_id || row.q_id,
    nodeId: row.node_id || row.manual_node_id || '',
    stage: row.stage, subject: row.subject || row.subject_key,
    isCorrect: row.grade?.pendingReview ? null : Boolean(row.is_correct),
    gradeSource: ['offline_self_check','self_check'].includes(row.grading_method) ? '学生自评' : row.grade?.pendingReview ? '待核对' : '自动核验',
    ...(row.grade?.pendingReview ? { pendingReview: true, conclusionCorrect: row.grade.conclusionCorrect === true } : {}),
    answer: row.answer_text || '', analysis: row.analysis_text || '',
    ...(entry?.images?.analysis ? { analysisImageUrl: manualQbankImageUrl(
      row.question_id || row.q_id, entry.stage, row.subject || row.subject_key, 'analysis') } : {}),
    ...(deepStudy?.sections?.length ? { deepStudy } : {}),
    gradingMethod: row.grading_method,
    ...(row.grade ? { feedback: row.grade.feedback, missing: row.grade.missing } : {})
  };
}

function validatePracticeScope(questions,allowedSubjects,allowedNodeIds,checkScope) {
  if (Array.isArray(allowedSubjects) && questions.some(q => !allowedSubjects.includes(q.subject_key || q.subject))) {
    fail(403, 'subject_not_bound', '请在已绑定的科目范围内练习。');
  }
  const allowed = Array.isArray(allowedNodeIds) ? new Set(allowedNodeIds) : null;
  if (questions.some(question => {
    const nodeId = question.bankNodeId ?? question.manual_node_id ?? question.node_id;
    return (allowed && !allowed.has(nodeId)) || (checkScope && !checkScope(
      question.bankStage ?? question.stage,question.bankSubject ?? question.subject_key ?? question.subject,nodeId
    ));
  })) {
    fail(403,'stage_not_allowed','请在当前学段及绑定科目范围内练习。');
  }
}

async function selectedQuestions(db, ids, allowedSubjects, { includeStudy = false,allowedNodeIds,checkScope,artFoundationOnly } = {}) {
  const results = await db.prepare(
    `SELECT ${QUESTION_COLUMNS}${includeStudy ? ', math_study_json, cn_study_json, junior_study_json' : ''} FROM question_bank WHERE q_id IN (SELECT value FROM json_each(?))
      AND ${REVIEWABLE} AND length(trim(COALESCE(stem_text,''))) > 0
      AND length(trim(COALESCE(answer_text,''))) > 0`
  ).bind(JSON.stringify(ids)).all();
  const map = new Map((results.results || []).map(row => [row.q_id, row]));
  if (map.size !== ids.length) fail(404, 'question_not_found', '部分题目暂不可用，请重新打开题库或试卷。');
  const questions = ids.map(questionId => map.get(questionId));
  validatePracticeScope(questions,allowedSubjects,allowedNodeIds,checkScope);
  if (artFoundationOnly && questions.some(question => !isArtFoundationQuestion(question))) {
    fail(403, 'art_foundation_scope', '艺考单科爆破卡开放基础和高频专项训练。');
  }
  return questions;
}

async function resolvePaper(db, userId, input) {
  const paper = await db.prepare(
    'SELECT question_ids_json FROM user_qbank_papers WHERE paper_id = ? AND user_id = ?'
  ).bind(input.paperId, userId).first();
  if (!paper) fail(404, 'paper_not_found', '未找到当前账号的打印试卷。');
  const ids = checkedIds(parseJsonArray(paper.question_ids_json));
  if (!ids.length) fail(409, 'empty_paper', '这份试卷没有可回填的题目。');
  const paperSet = new Set(ids);
  if (input.wrongQuestionIds.some(questionId => !paperSet.has(questionId))) {
    fail(400, 'question_not_in_paper', '错题必须来自当前打印的试卷。');
  }
  return ids;
}

async function gradeOnline(questions, answers, { userId, verifyHandwritingProof, preview = false }) {
  return Promise.all(questions.map(async (question, index) => {
    const attempt = answers[index];
    if (attempt.handwritingProof) {
      const proof = await verifyHandwritingProof?.(attempt.handwritingProof, { userId, questionId: question.q_id });
      if (typeof proof?.isCorrect !== 'boolean') {
        fail(400, 'invalid_handwriting_proof', '手写核验结果已失效，请重新核验后提交。');
      }
      return { ...question, is_correct: Number(proof.isCorrect), grading_method: 'handwriting' };
    }
    const objective = isQbankObjective(question);
    if (objective || manualQbankEntry(question) || (attempt.answer && !attempt.selfCheck)) {
      if (!attempt.answer) fail(400, 'answer_required', '请填写全部待提交题目的答案。');
      const grade = gradeQbankAnswer(question, attempt.answer);
      return { ...question, is_correct: grade.pendingReview ? null : Number(grade.correct),
        grading_method: grade.pendingReview ? 'process_pending' : objective ? 'objective' : 'smart', grade };
    }
    if (preview || !attempt.selfCheck) {
      fail(400, 'self_check_required', '请对照参考解析，确认主观题的结果后提交。');
    }
    return { ...question, is_correct: attempt.selfCheck === 'wrong' ? 0 : null, grading_method: 'self_check',
      ...(attempt.selfCheck === 'right' ? { grade:{ pendingReview:true, feedback:'自评已保存，请提交完整作答供核验。' } } : {}) };
  }));
}

export async function gradeQbankPreview(db, { body, allowedQuestionIds } = {}) {
  if (!Array.isArray(allowedQuestionIds) || !allowedQuestionIds.length) {
    fail(403, 'preview_not_available', '游客请从免费题目中选择题目练习。');
  }
  const input = normalizeBody({ ...body, mode: 'online' });
  const ids = input.answers.map(row => row.questionId);
  if (ids.length > 3 || ids.some(questionId => !allowedQuestionIds.includes(questionId))) {
    fail(403, 'preview_limit', '游客仅能核对本次开放的免费题目。');
  }
  const questions = await selectedQuestions(db, ids, undefined, { includeStudy: true });
  const results = await gradeOnline(questions, input.answers, { preview: true });
  return { ok: true, submissionId: input.submissionId, mode: 'online', preview: true, questionResults: results.map(gradeDto) };
}

function previousDay(day) {
  const dateMs = Date.parse(day + 'T00:00:00Z');
  return new Date(dateMs - 86400000).toISOString().slice(0, 10);
}

function streakDays(days, today) {
  let expected = days[0]?.practice_day === today ? today : previousDay(today);
  let count = 0;
  for (const { practice_day: practiceDay } of days) {
    if (practiceDay !== expected) break;
    count++;
    expected = previousDay(expected);
  }
  return count;
}

const QUESTION_JOIN = 'LEFT JOIN question_bank q ON q.q_id = l.question_id';
const DISPLAY_FIELDS = 'q.question_type, q.stem_text, q.options_json, q.answer_text, q.analysis_text';

export async function getQbankStats(db, { userId, stage, subject, allowedSubjects, allowedNodeIds, summaryOnly = false } = {}) {
  if (!userId) fail(401, 'login_required', '请登录后查看个人刷题记录。');
  const today = dayShanghai();
  const { filter, args } = scopeSql({ stage,subject,allowedSubjects,allowedNodeIds });
  const logWhere = `WHERE user_id = ?${filter}`;
  const logs = 'user_question_logs';
  const [totals, progressRows, dates, wrongRows] = await Promise.all([
    db.prepare(`SELECT COUNT(*) total, COALESCE(SUM(is_correct), 0) correct,
      SUM(CASE WHEN date(l.created_at, '+8 hours') = ? THEN 1 ELSE 0 END) today,
      SUM(CASE WHEN date(l.created_at, '+8 hours') = ? THEN is_correct ELSE 0 END) today_correct
      FROM ${logs} l ${logWhere}`).bind(today, today, userId, ...args).first(),
    db.prepare(`SELECT node_id,stage,subject,attempts,correct,wrong,light,mastery_accuracy,first_green_at,last_green_at,last_attempt_at
      FROM user_qbank_node_progress ${logWhere} ORDER BY last_attempt_at DESC, node_id`).bind(userId, ...args).all(),
    db.prepare(`SELECT DISTINCT date(created_at, '+8 hours') practice_day FROM ${logs} ${logWhere}
      ORDER BY practice_day DESC`).bind(userId, ...args).all(),
    summaryOnly ? { results: [] } : db.prepare(`WITH recent AS (
        SELECT l.*, ROW_NUMBER() OVER (PARTITION BY question_id ORDER BY created_at DESC, rowid DESC) rn,
          SUM(1 - is_correct) OVER (PARTITION BY question_id) wrong_count,
          MIN(CASE WHEN is_correct=0 THEN created_at END) OVER (PARTITION BY question_id) first_wrong_at,
          SUM(CASE WHEN is_correct=0 AND date(created_at,'+8 hours')=? THEN 1 ELSE 0 END)
            OVER (PARTITION BY question_id) today_wrong_count,
          MIN(CASE WHEN is_correct=0 AND date(created_at,'+8 hours')=? THEN created_at END)
            OVER (PARTITION BY question_id) first_today_wrong_at
        FROM ${logs} l ${logWhere}
      )
      SELECT l.*, ${DISPLAY_FIELDS} FROM recent l ${QUESTION_JOIN}
      WHERE rn=1 AND wrong_count > 0 ORDER BY created_at DESC, question_id`).bind(today, today, userId, ...args).all()
  ]);
  const total = Number(totals?.total || 0);
  const correct = Number(totals?.correct || 0);
  const todayCount = Number(totals?.today || 0);
  const todayCorrect = Number(totals?.today_correct || 0);
  const historicalWrongs = wrongRows.results || [];
  const unresolvedWrongs = historicalWrongs.filter(row => !row.is_correct);
  const nodeProgress = (progressRows.results || []).map(row => ({
    nodeId: row.node_id, stage: row.stage, subject: row.subject, subjectKey: row.subject,
    attempts: Number(row.attempts), correct: Number(row.correct), wrong: Number(row.wrong),
    light: row.light, masteryAccuracy: Number(row.mastery_accuracy),
    firstGreenAt: row.first_green_at || '', lastGreenAt: row.last_green_at || '',
    lastAttemptAt: row.last_attempt_at || ''
  }));
  return {
    ok: true, date: today,
    stats: {
      total, today: todayCount, correct, wrong: total - correct, accuracy: total ? Math.round(100 * correct / total) : 0,
      streak: streakDays(dates.results || [], today),
      cumulativeGreen: nodeProgress.filter(row => row.firstGreenAt).length,
      currentGreen: nodeProgress.filter(row => row.light === 'green').length,
      todayGreen: nodeProgress.filter(row => row.lastGreenAt && dayShanghai(Date.parse(row.lastGreenAt)) === today).length,
      todayCorrect, todayWrong: todayCount - todayCorrect
    },
    nodeProgress, nodeStats: Object.fromEntries(nodeProgress.map(row => [row.nodeId, row])),
    wrongQuestions: unresolvedWrongs.map(questionDto),
    resolvedQuestionIds: historicalWrongs.filter(row => row.is_correct).map(row => row.question_id),
    todayWrongQuestions: unresolvedWrongs.filter(row => row.today_wrong_count > 0).map(row => questionDto({
      ...row, wrong_count: row.today_wrong_count, first_wrong_at: row.first_today_wrong_at
    }))
  };
}

async function storedResults(db, userId, submissionId, ids = []) {
  const responses = await db.prepare(
    `SELECT l.*, ${DISPLAY_FIELDS}, q.math_study_json, q.cn_study_json, q.junior_study_json, q.stage AS bankStage, q.subject_key AS bankSubject,
      q.manual_node_id AS bankNodeId FROM user_question_logs l ${QUESTION_JOIN}
     WHERE l.user_id=? AND l.submission_id=? ORDER BY l.rowid`
  ).bind(userId, submissionId).all();
  const prior = responses.results || [];
  if (!ids.length) return prior;
  const byId = new Map(prior.map(row => [row.question_id, row]));
  return ids.map(questionId => byId.get(questionId)).filter(Boolean);
}

const MISTAKE_SUBJECT_ALIAS = { physics: 'phys', chemistry: 'chem', biology: 'bio' };

function upsertNodeProgressSql(changedCteSql) {
  return `WITH changed AS (
        ${changedCteSql}
      ), ranked AS (
        SELECT l.*, ROW_NUMBER() OVER (PARTITION BY l.node_id, l.question_id ORDER BY l.created_at DESC,l.rowid DESC) rn
        FROM user_question_logs l JOIN changed c ON l.node_id=c.node_id WHERE l.user_id=?
      ), aggregation AS (
        SELECT user_id,node_id,MIN(stage) stage,MIN(subject) subject,COUNT(*) attempts,SUM(is_correct) correct,
          MAX(created_at) last_attempt_at,
          SUM(CASE WHEN rn=1 THEN is_correct ELSE 0 END) mastered,
          SUM(CASE WHEN rn=1 THEN 1 ELSE 0 END) graded
        FROM ranked GROUP BY user_id,node_id
      ), colors AS (
        SELECT a.*,100.0 * mastered / graded AS mastery, ${masteryLightSql} light
        FROM aggregation a
      )
      INSERT INTO user_qbank_node_progress (user_id,node_id,stage,subject,attempts,correct,wrong,light,mastery_accuracy,first_green_at,last_green_at,last_attempt_at)
      SELECT user_id,node_id,stage,subject,attempts,correct,attempts-correct,light,mastery,
        CASE WHEN light='green' THEN last_attempt_at ELSE '' END,
        CASE WHEN light='green' THEN last_attempt_at ELSE '' END,last_attempt_at
      FROM colors WHERE 1
      ON CONFLICT(user_id,node_id) DO UPDATE SET stage=excluded.stage,subject=excluded.subject,
        attempts=excluded.attempts,correct=excluded.correct,wrong=excluded.wrong,light=excluded.light,mastery_accuracy=excluded.mastery_accuracy,
        first_green_at=COALESCE(NULLIF(user_qbank_node_progress.first_green_at,''),excluded.first_green_at),
        last_green_at=CASE WHEN excluded.light='green' AND user_qbank_node_progress.light<>'green'
          THEN excluded.last_green_at ELSE user_qbank_node_progress.last_green_at END,
        last_attempt_at=excluded.last_attempt_at`;
}

/**
 * Recompute and upsert `user_qbank_node_progress` rows for the given node IDs from `user_question_logs`.
 */
export async function recomputeQbankNodeProgress(db, userId, nodeIds = []) {
  const uniqueIds = [...new Set((nodeIds || []).map(v => String(v || '').trim()).filter(Boolean))];
  if (!userId || !uniqueIds.length) return [];
  const jsonIds = JSON.stringify(uniqueIds);
  await db.prepare(upsertNodeProgressSql("SELECT value AS node_id FROM json_each(?) WHERE value != ''"))
    .bind(jsonIds, userId).run();
  const { results } = await db.prepare(
    `SELECT node_id, stage, subject, attempts, correct, wrong, light, mastery_accuracy, first_green_at, last_green_at, last_attempt_at
     FROM user_qbank_node_progress WHERE user_id=? AND node_id IN (SELECT value FROM json_each(?))`
  ).bind(userId, jsonIds).all();
  return results || [];
}

async function persistResults(db, userId, input, payloadDigest, grades, requireBlindRetest) {
  const token = crypto.randomUUID();
  // Keep a submission receipt for retry detection, but never turn an
  // unassessed derivation into a scored attempt, a wrong answer or a light.
  const batchRows = grades.filter(row => !row.grade?.pendingReview).map(row => ({
    id: crypto.randomUUID(), questionId: row.q_id, nodeId: row.manual_node_id || '', stage: row.stage,
    subject: row.subject_key, correct: row.is_correct, gradingMethod: row.grading_method
  }));
  const statements = [
    db.prepare(`INSERT OR IGNORE INTO user_qbank_submissions (
      user_id,submission_id,practice_mode,payload_hash,commit_token,created_at
    ) VALUES (?, ?, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ','now'))`).bind(
      userId, input.submissionId, input.mode, payloadDigest, token
    ),
    db.prepare(`INSERT INTO user_question_logs (
        id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id,grading_method
      )
      SELECT j.value->>'$.id', s.user_id, j.value->>'$.questionId', j.value->>'$.nodeId', j.value->>'$.stage',
             j.value->>'$.subject', s.practice_mode, j.value->>'$.correct', s.created_at, s.submission_id,
             j.value->>'$.gradingMethod'
      FROM user_qbank_submissions s JOIN json_each(?) j
      WHERE s.user_id=? AND s.submission_id=? AND s.commit_token=?`
    ).bind(JSON.stringify(batchRows), userId, input.submissionId, token),
    db.prepare(upsertNodeProgressSql(`SELECT DISTINCT l.node_id FROM user_question_logs l JOIN user_qbank_submissions s
          ON l.user_id=s.user_id AND l.submission_id=s.submission_id
        WHERE s.user_id=? AND s.submission_id=? AND s.commit_token=? AND l.node_id!=''`)
    ).bind(userId, input.submissionId, token, userId)
  ];
  await ensureEvidence(db);
  const events=qbankEvents(input,grades,new Date().toISOString());
  if (events.length) statements.push(evidenceWrite(db,userId,events,{sql:`EXISTS(SELECT 1 FROM user_qbank_submissions
    WHERE user_id=? AND submission_id=? AND commit_token=?)`,args:[userId,input.submissionId,token]}));
  if (requireBlindRetest) {
    const cycle=practiceCycles(db,userId,events,{sql:`EXISTS(SELECT 1 FROM user_qbank_submissions
      WHERE user_id=? AND submission_id=? AND commit_token=?)`,args:[userId,input.submissionId,token]});
    if (cycle) {await ensureVariants(db);statements.push(cycle);}
  }
  const done = await db.batch(statements);
  const wrote = Number(done?.[0]?.meta?.changes || 0) === 1;
  if (wrote) {
    const wrongRows = grades.filter(row => !row.grade?.pendingReview && row.is_correct === 0 && row.q_id);
    if (wrongRows.length) {
      const day = dayShanghai();
      try {
        await db.batch(wrongRows.map(row =>
          db.prepare('INSERT INTO art_mistake_events VALUES (?,?,?,?,?,?,?) ON CONFLICT DO NOTHING')
            .bind(userId, 'qbank', MISTAKE_SUBJECT_ALIAS[row.subject_key] || row.subject_key, row.q_id, input.submissionId, day, 0)
        ));
      } catch (err) {
        if (!/no such table/i.test(String(err?.message || ''))) throw err;
      }
    }
  }
  return wrote;
}

import { guardLessonAnswers } from './src/lesson-answer-guard.mjs';

export async function submitQbankPractice(db, { userId, body, verifyHandwritingProof, allowedSubjects,allowedNodeIds,checkScope,statsByBankStage,artFoundationOnly,requireBlindRetest = false } = {}) {
  if (!userId) fail(401, 'login_required', '请登录后保存刷题记录。');
  const input = normalizeBody(body);
  const digest = await payloadHash(input);
  const lookup = () => db.prepare(
    'SELECT payload_hash FROM user_qbank_submissions WHERE user_id=? AND submission_id=?'
  ).bind(userId, input.submissionId).first();
  let reused = await lookup();
  let wrote = false;
  const liveGrades = new Map();
  let paperIds;
  if (reused) {
    if (reused.payload_hash !== digest) fail(409, 'submission_conflict', '此记录编号已保存了其他作答，请刷新后再试。');
  } else {
    const ids = input.mode === 'online' ? input.answers.map(answer => answer.questionId) : await resolvePaper(db, userId, input);
    paperIds = ids;
    if (requireBlindRetest) await guardLessonAnswers(db, userId, ids);
    const questions = await selectedQuestions(db, ids, allowedSubjects, {includeStudy: input.mode === 'online',allowedNodeIds,checkScope,artFoundationOnly});
    const wrongIds = new Set(input.wrongQuestionIds || []);
    const grades = input.mode === 'online'
      ? await gradeOnline(questions, input.answers, { userId, verifyHandwritingProof })
      : questions.map(row => ({ ...row, is_correct: wrongIds.has(row.q_id) ? 0 : null, grading_method: 'offline_self_check',
          ...(!wrongIds.has(row.q_id) ? { grade: { pendingReview: true, feedback: '纸卷未核验，请在线独立作答或请老师复核。' } } : {}) }));
    wrote = await persistResults(db, userId, input, digest, grades, requireBlindRetest);
    if (wrote) for (const row of grades) if (row.grade) liveGrades.set(row.q_id, row.grade);
    if (!wrote) {
      reused = await lookup();
      if (reused?.payload_hash !== digest) fail(409, 'submission_conflict', '此记录编号已保存了其他作答，请刷新后再试。');
    }
  }
  const ids = input.answers?.map(answer => answer.questionId) ?? paperIds ?? await resolvePaper(db,userId,input);
  let results = await storedResults(db, userId, input.submissionId, ids);
  // The receipt matches the entire answer set. Only pending answers have no
  // scored log row. They stay pending on replay, even if a key has changed.
  if (ids && results.length !== ids.length) {
    const byId = new Map(results.map(row => [row.question_id, row]));
    const pending = await selectedQuestions(db, ids.filter(id => !byId.has(id)), allowedSubjects,
      { includeStudy: true, allowedNodeIds, checkScope, artFoundationOnly });
    for (const row of pending) {
      const paper = input.mode === 'offline_fill';
      const part = input.answers?.find(a => a.questionId === row.q_id);
      const retry = part?.answer && !part.selfCheck ? gradeQbankAnswer(row, part.answer) : null;
      byId.set(row.q_id, { ...row, question_id: row.q_id, grading_method: paper ? 'offline_self_check' : part?.selfCheck ? 'self_check' : 'process_pending',
        grade: liveGrades.get(row.q_id) || (retry?.pendingReview ? retry : { pendingReview: true,
          feedback: paper ? '纸卷未核验，请在线独立作答或请老师复核。' : '待核对，暂不计分。', missing: [] }) });
    }
    results = ids.map(id => byId.get(id));
  }
  validatePracticeScope(results,allowedSubjects,allowedNodeIds,checkScope);
  if (artFoundationOnly && reused && results.length) {
    await selectedQuestions(db, results.map(result => result.question_id), allowedSubjects, {allowedNodeIds,checkScope,artFoundationOnly});
  }
  const processFigures = await loadArtFoundationProcessFigures(db, results.map(answer => answer.question_id));
  const submittedAnswers = new Map(input.answers?.map(answer => [answer.questionId, answer.answer]));
  return {
    ...await getQbankStats(db, { userId,allowedSubjects,allowedNodeIds,stage:statsByBankStage ? results[0]?.stage : undefined }),
    submissionId: input.submissionId, mode: input.mode, replayed: !wrote,
    questionResults: results.map(row => {
      if (row.grading_method === 'objective' || row.grading_method === 'smart') {
        const grade = liveGrades.get(row.question_id) || gradeQbankAnswer(row, submittedAnswers.get(row.question_id));
        if (grade.correct === Boolean(row.is_correct)) row.grade = grade;
      }
      const result = gradeDto(row);
      const processFigure = processFigures.get(result.questionId);
      return processFigure ? { ...result, processFigure } : result;
    })
  };
}
