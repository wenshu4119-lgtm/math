import { reviewedBankQuestion } from './src/reviewed-curriculum.mjs';
import { ensureEvidence,evidenceWrite } from './src/mastery-evidence.mjs';
import { guardLessonAnswers } from './src/lesson-answer-guard.mjs';
import { blindScore, gradedBlindScores } from './src/blind-scores.mjs';
import { QBANK_USABLE_SQL } from './qbank-library.mjs';
import { gradeQbankAnswer, isArtFoundationQuestion, isQbankObjective } from './qbank-practice.mjs';

const FIELDS = `q.q_id,q.manual_node_id,q.stage,q.subject_key,q.difficulty,q.question_type,q.stem_text,q.options_json,q.answer_text,q.analysis_text,q.image_url,q.diagram_svg,q.is_variant,q.variant_of_id,
  CASE WHEN q.q_id GLOB 'manual_*' THEN q.math_study_json END AS math_study_json`;
const ELIGIBLE = QBANK_USABLE_SQL + ` AND (q.subject_key <> 'en' OR
  (instr(lower(COALESCE(q.source_file_name,'') || ' ' || substr(q.stem_text,1,120)), 'listening')=0
   AND instr(COALESCE(q.source_file_name,'') || ' ' || substr(q.stem_text,1,120), '听力')=0
   AND instr(COALESCE(q.source_file_name,'') || ' ' || substr(q.stem_text,1,120), '听材料')=0))`;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function list(value) {
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function choices(question) {
  return list(question.options_json).map((option, index) => {
    const text = String(typeof option === 'string' ? option : option?.text ?? option?.content ?? option?.label ?? option?.value ?? '').trim();
    const prefix = text.normalize('NFKC').match(/^([A-Z])\s*[.、:)]\s*/i);
    const key = String(option?.key || prefix?.[1] || String.fromCharCode(65 + index)).normalize('NFKC').toUpperCase();
    return { key, label: prefix ? text.normalize('NFKC').slice(prefix[0].length) : text };
  });
}

function grade(question, answer) {
  const result = gradeQbankAnswer(question, answer);
  if (result.correct) return result;
  const picked = answer.normalize('NFKC').trim().toUpperCase();
  const option = choices(question).find(choice => choice.key === picked);
  if (!option) return result;
  const byLabel = gradeQbankAnswer(question, option.label);
  return byLabel.correct ? byLabel : result;
}

function item(question, source = false) {
  question=reviewedBankQuestion(question);
  const row = {
    questionId: question.q_id, stem: question.stem_text, type: question.question_type,
    options: choices(question), imageUrl: question.image_url || '', diagramSvg: question.diagram_svg || ''
  };
  return source ? { ...row, answer: question.answer_text, analysis: question.analysis_text } : row;
}

const shanghaiDay = now => new Date(Date.parse(now) + 8 * 3600000).toISOString().slice(0, 10);
const normalizedStem = question => question.stem_text.normalize('NFKC').replace(/[\p{P}\s]/gu, '').toLowerCase();

function nodeProgress(db, studentId, nodeId) {
  return db.prepare(`SELECT b.*,m.light_status AS manual_light,m.updated_at AS manual_updated
    FROM student_blind_mastery b LEFT JOIN student_manual_progress m
      ON m.student_id=b.student_id AND m.node_id=b.node_id
    WHERE b.student_id=? AND b.node_id=?`).bind(studentId, nodeId).first();
}

function current(row) {
  return row && (row.manual_updated || '') === row.authority_updated_at && (row.manual_light || '') === row.authority_light;
}

function practiceQueue(db, studentId, now) {
  return db.prepare(`SELECT node_id AS nodeId,stage,subject_key AS subjectKey,MIN(due_date) AS dueDate
    FROM teacher_lesson_practice_queue WHERE student_id=? AND completed_at IS NULL AND due_date<=?
    GROUP BY node_id,stage,subject_key ORDER BY dueDate,nodeId`).bind(studentId, shanghaiDay(now)).all()
    .catch(error => {
      if (/no such table: teacher_lesson_practice_queue/i.test(error.message)) return { results: [], available: false };
      throw error;
    });
}

export async function getStudentBlindOverview(db, { studentId, permits, now = new Date().toISOString() }) {
  const [rows, queue] = await Promise.all([
    gradedBlindScores(db, studentId),
    practiceQueue(db, studentId, now)
  ]);
  return {
    ok: true,
    progress: rows.filter(row => permits(row.stage, row.subjectKey, row.nodeId)),
    queue: (queue.results || []).filter(row => permits(row.stage, row.subjectKey, row.nodeId))
  };
}

export async function guardActiveBlindQuestions(db, studentId, ids) {
  const requested = ids.filter(id => typeof id === 'string');
  if (!requested.length) return;
  await guardLessonAnswers(db, studentId, requested);
  const active = await db.prepare(`SELECT 1 AS active FROM student_blind_mastery b
    LEFT JOIN student_manual_progress p ON p.student_id=b.student_id AND p.node_id=b.node_id
    JOIN json_each(b.question_ids_json) q
    WHERE b.student_id=? AND b.state='yellow' AND COALESCE(p.updated_at,'')=b.authority_updated_at AND COALESCE(p.light_status,'')=b.authority_light
      AND q.value IN (SELECT value FROM json_each(?))
      AND NOT EXISTS (SELECT 1 FROM student_blind_attempts a WHERE a.student_id=b.student_id AND a.challenge_id=b.challenge_id)
    LIMIT 1`).bind(studentId, JSON.stringify(requested)).first().catch(error => {
    if (/no such table: student_blind_mastery/i.test(error.message)) return null;
    throw error;
  });
  if (active) fail(409, 'blind_question_in_progress', '请在变式盲测中独立完成本题。');
}

async function nodeQuestions(db, studentId, node, sourceId, artFoundationOnly) {
  const [{ results }, history] = await Promise.all([
    db.prepare(`SELECT ${FIELDS} FROM question_bank q
      WHERE q.manual_node_id=? AND q.stage=? AND q.subject_key=? AND ${ELIGIBLE}
      ORDER BY q.q_id=? DESC, COALESCE(q.is_variant,0), q.q_id`)
      .bind(node.nodeId, node.stage, node.subjectKey, sourceId).all(),
    db.prepare(`SELECT question_id FROM user_question_logs WHERE user_id=? AND node_id=?
      UNION SELECT value FROM student_blind_attempts a,json_each(a.question_ids_json)
        WHERE a.student_id=? AND a.node_id=?`)
      .bind(studentId, node.nodeId, studentId, node.nodeId).all()
  ]);
  return {
    questions: (results || []).filter(row => !artFoundationOnly || isArtFoundationQuestion(row)),
    seen: new Set((history.results || []).map(row => row.question_id))
  };
}

function chooseVariants({ questions, seen }, source) {
  const family = source.variant_of_id || source.q_id;
  const sameFamily = question => question.variant_of_id === family || (source.variant_of_id && question.q_id === family);
  const variants = questions.filter(question => isQbankObjective(question) && question.q_id !== source.q_id
    && normalizedStem(question) !== normalizedStem(source) && !seen.has(question.q_id));
  const verified = variants.filter(sameFamily);
  const comparable = question => question.question_type === source.question_type
    && list(question.options_json).length === list(source.options_json).length;
  const pool = verified.length ? verified : variants.filter(comparable);
  const unique = new Map();
  for (const question of pool) {
    const stem = normalizedStem(question);
    if (!unique.has(stem)) unique.set(stem, question);
  }
  const candidates = [...unique.values()];
  return candidates.sort((a, b) => Number(a.difficulty !== source.difficulty) - Number(b.difficulty !== source.difficulty)).slice(0, 2);
}

const NO_NEW_VARIANTS = '已看解析，灯色不变。该考点暂时没有可用的新变式，请由授课老师复核，或稍后再试。';

async function activeChallenge(db, row, questions) {
  const variants = list(row.question_ids_json).map(id => questions.find(question => question.q_id === id)).filter(Boolean);
  const attempt = await db.prepare('SELECT correct_count,json_array_length(question_ids_json) total,submitted_at FROM student_blind_attempts WHERE student_id=? AND challenge_id=?')
    .bind(row.student_id, row.challenge_id).first();
  return {
    ok: true, progress: attempt ? blindScore({ ...row, ...attempt }) : null, challengeId: row.challenge_id,
    questions: attempt ? [] : variants.map(question => item(question)),
    answered: Boolean(attempt), correctCount: Number(attempt?.correct_count || 0),
    total: attempt?.total ?? variants.length,
    message: !variants.length ? NO_NEW_VARIANTS : ''
  };
}

export async function runStudentBlindPractice(db, {
  studentId, node, body, artFoundationOnly = false, now = new Date().toISOString()
}) {
  const { action } = body;
  const { nodeId, stage, subjectKey } = node;
  const row = await nodeProgress(db, studentId, nodeId);
  const open = current(row) && !(action === 'start' && body.restart === true && row.state === 'green');
  const expectedAuthority = [row?.authority_updated_at || '', row?.authority_light || ''];
  const sourceId = open ? row.source_question_id : String(body.sourceQuestionId || '').slice(0, 180);
  const bank = await nodeQuestions(db, studentId, node, sourceId, artFoundationOnly);
  const source = bank.questions.find(question => question.q_id === sourceId) ||
    bank.questions.find(question => bank.seen.has(question.q_id)) || bank.questions[0];
  if (!source) fail(409, 'blind_source_unavailable', '该考点暂时没有可用的原题解析，请联系授课老师。');

  if (action === 'start') {
    if (open && row.state === 'green') return activeChallenge(db, row, bank.questions);
    if (open && row.state === 'yellow') return activeChallenge(db, row, bank.questions);
    const challengeId = open ? row.challenge_id : crypto.randomUUID();
    if (!open) {
      await guardLessonAnswers(db,studentId,[source.q_id]);
      const manual = await db.prepare('SELECT updated_at,light_status FROM student_manual_progress WHERE student_id=? AND node_id=?')
        .bind(studentId, nodeId).first();
      const write = await db.prepare(`INSERT INTO student_blind_mastery
        (student_id,node_id,stage,subject_key,source_question_id,challenge_id,state,updated_at,authority_updated_at,authority_light)
        VALUES (?,?,?,?,?,?,'review',?,?,?)
        ON CONFLICT(student_id,node_id) DO UPDATE SET source_question_id=excluded.source_question_id,
          challenge_id=excluded.challenge_id,question_ids_json='[]',state='review',reviewed_at=NULL,
          passed_at=NULL,updated_at=excluded.updated_at,
          authority_updated_at=excluded.authority_updated_at,authority_light=excluded.authority_light
        WHERE student_blind_mastery.challenge_id=? AND student_blind_mastery.updated_at=?`)
        .bind(studentId, nodeId, stage, subjectKey, source.q_id, challengeId, now,
          manual?.updated_at || '', manual?.light_status || '', row?.challenge_id || '', row?.updated_at || '').run();
      if (!write.meta?.changes) fail(409, 'blind_state_changed', '考点进度已更新，请重新打开。');
    }
    return { ok: true, challengeId, sourceQuestion: item(source, true), questions: [] };
  }

  if (!open || body.challengeId !== row.challenge_id) fail(409, 'blind_state_changed', '考点进度已更新，请重新打开。');
  if (row.state === 'green') return activeChallenge(db, row, bank.questions);
  if (action === 'review' || action === 'retry') {
    if (action === 'review' && row.state !== 'review') return activeChallenge(db, row, bank.questions);
    if (action === 'retry') {
      if (row.state !== 'yellow') fail(409, 'blind_review_required', '请先阅读原题解析。');
      const existing = await activeChallenge(db, row, bank.questions);
      if (existing.questions.length) return existing;
    }
    const challengeId = action === 'review' ? row.challenge_id : crypto.randomUUID();
    await guardLessonAnswers(db,studentId,[source.q_id]);
    const questions = chooseVariants(bank, source);
    await guardLessonAnswers(db,studentId,questions.map(q=>q.q_id));
    // 'yellow' is the legacy open-challenge state, not a grade. Reading a
    // solution must not touch the student's measured result or its timestamp.
    const write = await db.prepare(`UPDATE student_blind_mastery SET challenge_id=?,state='yellow',question_ids_json=?,
        reviewed_at=COALESCE(reviewed_at,?),updated_at=?
        WHERE student_id=? AND node_id=? AND challenge_id=? AND updated_at=?
          AND COALESCE((SELECT p.updated_at FROM student_manual_progress p WHERE p.student_id=? AND p.node_id=?),'')=?
          AND COALESCE((SELECT p.light_status FROM student_manual_progress p WHERE p.student_id=? AND p.node_id=?),'')=?`)
      .bind(challengeId, JSON.stringify(questions.map(question => question.q_id)), now, now,
        studentId, nodeId, row.challenge_id, row.updated_at, studentId, nodeId, expectedAuthority[0],
        studentId, nodeId, expectedAuthority[1]).run();
    if (!write.meta?.changes) fail(409, 'blind_state_changed', '考点进度已更新，请重新打开。');
    return {
      ok: true, challengeId, questions: questions.map(question => item(question)),
      progress: null, message: questions.length ? '' : NO_NEW_VARIANTS
    };
  }

  if (row.state !== 'yellow') fail(409, 'blind_review_required', '请先阅读原题解析。');
  const assignedIds = list(row.question_ids_json);
  const assigned = assignedIds.map(id => bank.questions.find(question => question.q_id === id));
  if (!assigned.length || assigned.some(question => !question)) fail(409, 'blind_questions_unavailable', '变式题暂不可用，请重新打开。');
  if (!Array.isArray(body.answers) || body.answers.length !== assigned.length) {
    fail(400, 'blind_answers_required', '请完成本轮所有变式题。');
  }
  const given = new Map(body.answers.map(answer => [answer?.questionId, answer?.answer]));
  if (given.size !== assigned.length || assignedIds.some(id => typeof given.get(id) !== 'string' ||
    !given.get(id).trim() || given.get(id).length > 1500)) fail(400, 'blind_answers_invalid', '请检查本轮作答格式。');
  await guardLessonAnswers(db,studentId,assignedIds);
  const grading = assigned.map((question, index) => ({ number: index + 1, ...grade(question, given.get(question.q_id)) }));
  const correctCount = grading.filter(result => result.correct).length;
  const progress = blindScore({ ...row, total: assigned.length, correct_count: correctCount, submitted_at: now });
  const queue = await practiceQueue(db,studentId,now);
  const due = queue.results?.some(item => item.nodeId === nodeId);
  const baseline = await db.prepare(`SELECT MIN(created_at) AS first_at FROM user_question_logs
    WHERE user_id=? AND node_id=? AND is_correct=0`).bind(studentId,nodeId).first();
  const delayed = due || Boolean(baseline?.first_at && shanghaiDay(baseline.first_at) < shanghaiDay(now));
  const details=assigned.map((q,i)=>({id:q.q_id,given:given.get(q.q_id),prompt:q.stem_text?.slice(0,900),correct:grading[i].correct,
    unsure:body.answers.some(a=>a.questionId===q.q_id && a.unsure===true),novel:!bank.seen.has(q.q_id)}));
  const evidence={sourceId:'blind:'+row.challenge_id,nodeId,stage,subjectKey,kind:delayed?'independent':'practice',recordedAt:now,
    verifiedBy:'系统',sampleSize:assigned.length,numerator:correctCount,denominator:assigned.length,
    retestStatus:delayed?'delayed':'waiting',source:'自动核验',items:details};
  const passed = progress.light==='green' && delayed && details.length>=2 && details.every(d=>d.novel&&!d.unsure);
  const provisional = progress.light==='green' && !passed;
  if (passed) progress.passedAt=now;
  progress.stable=passed;
  if (provisional) progress.evidenceStatus = delayed ? '样本不足或含不确定作答，待复测' : '当堂练习通过，待隔日独立复测';
  await ensureEvidence(db);
  const statements = [
    db.prepare(`INSERT OR IGNORE INTO student_blind_attempts
      (student_id,node_id,challenge_id,question_ids_json,correct_count,submitted_at)
      SELECT student_id,node_id,challenge_id,question_ids_json,?,? FROM student_blind_mastery
      WHERE student_id=? AND node_id=? AND challenge_id=? AND state='yellow' AND updated_at=?
        AND COALESCE((SELECT p.updated_at FROM student_manual_progress p WHERE p.student_id=? AND p.node_id=?),'')=?
        AND COALESCE((SELECT p.light_status FROM student_manual_progress p WHERE p.student_id=? AND p.node_id=?),'')=?`)
      .bind(correctCount, now, studentId, nodeId, row.challenge_id, row.updated_at, studentId, nodeId, expectedAuthority[0],
        studentId, nodeId, expectedAuthority[1]),
    db.prepare(`UPDATE student_blind_mastery SET state=?,passed_at=?,updated_at=?,authority_updated_at=?,authority_light=?
      WHERE changes()=1 AND student_id=? AND node_id=? AND challenge_id=? AND state='yellow' AND updated_at=?`)
      .bind(passed ? 'green' : 'yellow', passed ? now : null, now, provisional ? expectedAuthority[0] : now, provisional ? expectedAuthority[1] : progress.light,
        studentId, nodeId, row.challenge_id, row.updated_at),
    db.prepare(`INSERT INTO student_manual_progress
        (progress_id,student_id,node_id,light_status,is_passed,last_diagnosed_at,updated_at)
      SELECT ?,student_id,node_id,authority_light,authority_light='green',?,? FROM student_blind_mastery
      WHERE changes()=1 AND student_id=? AND node_id=? AND challenge_id=? AND updated_at=? AND ?=0
      ON CONFLICT(student_id,node_id) DO UPDATE SET
        light_status=excluded.light_status,is_passed=excluded.is_passed,last_diagnosed_at=excluded.last_diagnosed_at,
        updated_at=excluded.updated_at
      WHERE julianday(student_manual_progress.updated_at)<=julianday(excluded.updated_at)`)
      .bind(crypto.randomUUID(), now, now, studentId, nodeId, row.challenge_id, now,Number(provisional))
  ];
  if (passed && queue.available !== false) {
    statements.push(db.prepare(`UPDATE teacher_lesson_practice_queue SET completed_at=?
      WHERE changes()=1 AND student_id=? AND node_id=? AND completed_at IS NULL AND due_date<=?
        AND EXISTS (SELECT 1 FROM student_blind_mastery b WHERE b.student_id=? AND b.node_id=?
          AND b.challenge_id=? AND b.state='green' AND b.passed_at=?)`)
      .bind(now, studentId, nodeId, shanghaiDay(now), studentId, nodeId, row.challenge_id, now));
  }
  statements.push(evidenceWrite(db,studentId,[evidence],{sql:`EXISTS(SELECT 1 FROM student_blind_attempts
    WHERE student_id=? AND challenge_id=? AND submitted_at=?)`,args:[studentId,row.challenge_id,now]}));
  const [write] = await db.batch(statements);
  if (!write.meta?.changes) {
    const latest = await nodeProgress(db, studentId, nodeId);
    if (!current(latest) || latest.challenge_id !== row.challenge_id) {
      fail(409, 'blind_state_changed', '考点进度已更新，请重新打开。');
    }
    return activeChallenge(db, latest, bank.questions);
  }
  return {
    ok: true, challengeId: row.challenge_id, questions: [], answered: true, correctCount, total: assigned.length, grading,
    progress
  };
}
