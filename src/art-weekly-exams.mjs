import { reviewedTraining, reviewedRecitation, courseTitle } from './reviewed-curriculum.mjs';
import { attachDraft, checkReplay, draftGuard, saveDraft, staleDraft, submissionDigest } from './art-study-progress.mjs';
import { rejectOtherArtQuiz } from './art-study-locks.mjs';
import { addDaysIso, defaultTodayShanghaiIso, getIsoWeekday } from '../art-sprint-engine.mjs';
import { requireRoleStudent } from '../rbac-account-store.mjs';
import { classroomLightForRate } from '../teacher-classroom-store.mjs';
import { choiceSelection, processReviewsComplete, reviewedQuizPart, scoreQuizQuestions } from './art-120d.mjs';
import { readArt120dDetails } from './art-120d-explanations.mjs';
import { artStudyDayAt, artStudyWeek, enrollArtProfileCohorts, ensureArtEnrollment, getArtCycle } from './art-study-cycle.mjs';
import { artRecitationAssignments } from './art-recitation-cycle.mjs';
import { gradeAnswerSmart } from '../public/shared/grade-answer-smart.mjs';
import { getSubjectLevel, subjectLevels, levelWeekly, draftEffects, levelGradeEffects, pendingWeekly } from './art-subject-levels.mjs';

export const ART_WEEKLY_API_PREFIX = '/api/v1/art-weekly/';
export const ADMIN_ART_WEEKLY_API_PREFIX = '/api/v1/admin/art-weekly/';
const SUBJECTS = ['cn', 'math', 'en', 'hist', 'geo', 'politics', 'phys', 'chem', 'bio'];
const FOUNDATION_NAMES = { phys: 'physics', chem: 'chemistry', bio: 'biology' };
const SUBJECT_NAMES = new Map(Object.entries(FOUNDATION_NAMES).map(([canonical, source]) => [source, canonical]));
const SUBJECT_TITLES = { cn: '语文', math: '数学', en: '英语', hist: '历史', geo: '地理', politics: '政治', phys: '物理', chem: '化学', bio: '生物' };
const PRIVATE = { 'Cache-Control': 'private, no-store' };
const METHODS = {
  student: { 'quiz/draft': ['POST'], calendar: ['GET'], start: ['POST'], submit: ['POST'], 'self-score': ['POST'], result: ['GET'],
    retry: ['POST'], abandon: ['POST'], images: ['GET', 'HEAD'] },
  staff: { paper: ['POST'], grade: ['POST'], images: ['GET', 'HEAD'] }
};
const PICTURE = /^(?:https:\/\/(?:art\.)?mrxu\.uk)?(?:\/api\/v1\/)?art-(?:100d|120d)\/(?:images\/)?([a-f0-9]{64}\.webp)$/;
const ID = /^[A-Za-z0-9_.:-]{1,120}$/;
const bytes = value => new TextEncoder().encode(value).length;
const isRecord = value => value && typeof value === 'object' && !Array.isArray(value);
const now = () => new Date().toISOString();
const rows = async statement => (await statement.all()).results || [];

function fail(code, message, status = 400) {
  throw Object.assign(new Error(message), { code, status });
}

function parse(value, fallback) {
  try { return JSON.parse(value) ?? fallback; } catch { return fallback; }
}

function validateTarget(week, subjectKey) {
  subjectKey = SUBJECT_NAMES.get(subjectKey) || subjectKey;
  if (!Number.isInteger(week) || week < 1 || week > 20 || !SUBJECTS.includes(subjectKey)) {
    fail('weekly_target_invalid', '请选择一轮第 1–20 周及有效科目。');
  }
  return { week, subjectKey };
}

function checkedId(value) {
  if (typeof value !== 'string' || !ID.test(value)) fail('weekly_exam_invalid', '请选择有效的周测答卷。');
  return value;
}

function textLabel(value) {
  return String(value || '').normalize('NFKC').trim()
    .replace(/^[【\[]第[^】\]]+[】\]]/, '')
    .replace(/^\d{1,4}[.)、:\s]+/, '')
    .replace(/^(?:(?:考点|知识点|知识|题型|拓展|综合|专题|第)[\s\d一二三四五六七八九十]{1,12}[)）.、:：/\s]*)+/, '')
    .replace(/^[\s\d一二三四五六七八九十]{1,12}[)）.、:：/\s]+/, '')
    .replace(/[\s\p{P}]/gu, '').toLowerCase();
}

async function catalogFor(db, subjectKey) {
  const entries = await rows(db.prepare("SELECT node_id,title FROM manual_nodes WHERE stage='senior' AND subject_key=? AND node_level=3")
    .bind(subjectKey));
  const known = new Set();
  const unique = new Map();
  for (const row of entries) {
    known.add(row.node_id);
    const title = textLabel(row.title);
    if (title.length < 4) continue;
    unique.set(title, unique.has(title) ? null : row.node_id);
  }
  return (label, explicit) => {
    if (known.has(explicit)) return explicit;
    const plain = String(label || '').split(' · ').reverse();
    for (const part of plain) {
      const exact = unique.get(textLabel(part));
      if (exact) return exact;
    }
    return null;
  };
}

export function recitationQuestion(row, day, date, matchNode) {
  row=reviewedRecitation(row);
  const expected = parse(row.answers, []);
  const blankCount = (row.student_test_content.match(/\{\{blank\}\}/g) || []).length;
  const exact = blankCount && expected.length === blankCount &&
    expected.every(answer => typeof answer === 'string' && answer.trim() && !/\{\{(?:blank|image:)/.test(answer));
  return {
    id: row.item_id, sourceType: '100d', sourceDay: day, sourceDate: date, stem: row.student_test_content,
    module: row.chapter, images: parse(row.student_images, []), options: [], blankCount: exact ? blankCount : 0,
    gradingMode: exact ? 'cloze' : 'rubric', expected,
    teacherContent: row.teacher_recite_content, analysis: '', solutionImages: parse(row.teacher_images, []),
    nodeId: matchNode(row.chapter, row.manual_node_id || row.node_id)
  };
}

export function foundationQuestion(row, day, date, matchNode) {
  row=reviewedTraining(row);
  const source = parse(row.source, {});
  const options = parse(row.options, []).map(option => typeof option === 'string'
    ? option : [option?.key, option?.text].filter(Boolean).join('. '));
  return {
    id: row.question_id, sourceType: '120d', sourceDay: day, sourceDate: date, stem: row.stem,
    module: courseTitle(row.module), images: parse(row.images, []), options, blankCount: 0, sequence: row.sequence,
    source: { printed_number: source.printed_number, analysis_scope: source.analysis_scope },
    gradingMode: row.grading_mode, expected: row.answer, ...(row.repeatItem?{repeatItem:true}:{}),
    teacherContent: row.answer, analysis: row.analysis || '', solutionImages: parse(row.solution_images, []),
    nodeId: matchNode(row.module, source.manualNodeId || source.manual_node_id || source.nodeId)
  };
}

function pickQuestion(candidates, week, practice) {
  if (!candidates.length) return null;
  if (candidates.some(question=>!question.repeatItem)) candidates=candidates.filter(question=>!question.repeatItem);
  const objective = candidates.filter(question => question.gradingMode !== 'rubric');
  const eligible = objective.length ? objective : candidates;
  const formal = eligible[(week - 1) % eligible.length];
  if (!practice || candidates.length === 1) return formal;
  const alternatives = (objective.length > 1 ? objective : candidates).filter(question => question.id !== formal.id);
  return alternatives[(week - 1) % alternatives.length];
}

async function assembleQuestions(db, studentId, cycle, target, practice, configuredLevel=undefined) {
  const level = practice || !cycle.coordination ? null : configuredLevel === undefined
    ? await getSubjectLevel(db,studentId,target.subjectKey,cycle.today) : configuredLevel;
  const candidates = [];
  const dates = Array.from({ length: 5 }, (_, index) => addDaysIso(target.startDate, index))
    .filter(date => !practice || date <= cycle.today);
  const teaching = dates.map(date => ({
    date, recite: artStudyDayAt(cycle.start100d || cycle.startDate, date),
    foundation: artStudyDayAt(cycle.start120d || cycle.startDate, date)
  }));
  const reciteDays = teaching.map(day => day.recite).filter(day => day && day <= 100);
  const baseDays = teaching.map(day => day.foundation).filter(day => day && day <= 120);
  const courseSubject = FOUNDATION_NAMES[target.subjectKey] || target.subjectKey;
  const [recitation, foundation, matchNode] = await Promise.all([
    reciteDays.length ? rows(db.prepare(`SELECT * FROM art_100d_items WHERE subject_key=?
      AND day_index IN (SELECT value FROM json_each(?)) ORDER BY sequence`).bind(target.subjectKey, JSON.stringify(reciteDays))) : [],
    baseDays.length ? rows(db.prepare(`SELECT * FROM art_120d_questions WHERE subject_key=?
      AND day_index IN (SELECT value FROM json_each(?)) ORDER BY sequence`).bind(courseSubject, JSON.stringify(baseDays))) : [],
    catalogFor(db, target.subjectKey)
  ]);
  const questions = [];
  const chosen = new Set();
  for (const day of teaching) {
    let cards = recitation.filter(row => row.day_index === day.recite);
    if (day.recite > 100 && day.recite <= 120 && SUBJECTS.indexOf(target.subjectKey) < 6) {
      await ensureArtEnrollment(db, studentId, cycle.today, '100d');
      cards = (await artRecitationAssignments(db, studentId, day.recite)).filter(row => row.subject_key === target.subjectKey);
    }
    const recite = cards.filter(row => !chosen.has(row.item_id)).map(row => recitationQuestion(row, day.recite, day.date, matchNode));
    const practiceItems = foundation.filter(row => row.day_index === day.foundation)
      .map(row => foundationQuestion(row, day.foundation, day.date, matchNode));
    if (level?.configured) {
      for (const q of recite) candidates.push({question:q});
      for (const q of practiceItems) candidates.push({question:q,
        source:parse(foundation.find(row=>row.question_id===q.id)?.source,{})});
      continue;
    }
    for (const candidates of [recite, practiceItems]) {
      const selected = pickQuestion(candidates, target.week, practice);
      if (!selected) continue;
      chosen.add(selected.id);
      questions.push(selected);
    }
  }
  return level?.configured ? levelWeekly(db,studentId,target,cycle,level,candidates) : questions;
}

function cycleTarget(cycle, input) {
  const { week, subjectKey } = validateTarget(input?.week, input?.subjectKey);
  return { ...artStudyWeek(cycle.startDate, week), subjectKey };
}

function validateOpen(target, today, practice) {
  if ((practice ? target.startDate : target.weeklyDate) > today) {
    fail('weekly_not_open', practice ? '该教学周尚未开始。' : '正式周测在本周日解锁。可先练习已分配的内容。', 409);
  }
}

function pictureFilename(source) {
  const value = typeof source === 'string' ? source : source?.key || source?.url;
  return typeof value === 'string' ? PICTURE.exec(value)?.[1] : null;
}

function questionImages(examId, question, solution = false, staff = false) {
  const pictures = solution ? question.solutionImages : question.images;
  const route = (staff ? ADMIN_ART_WEEKLY_API_PREFIX : ART_WEEKLY_API_PREFIX) + 'images';
  return pictures.map((source, index) => pictureFilename(source) ? route + '?' + new URLSearchParams({
    attemptId: examId, itemId: question.id, index: String(index), role: solution ? 'solution' : 'question'
  }) : '');
}

export function publicQuestion(exam, question, staff) {
  const { id, sourceType, sourceDay, sourceDate, stem, options, blankCount, gradingMode, module } = question;
  return {
    id, sourceType, sourceDay, sourceDate, stem, content: stem, options, blankCount, gradingMode, module,
    ...(gradingMode === 'choice' && choiceSelection(stem, question.expected)),
    images: questionImages(exam.exam_id, question, false, staff)
  };
}

function examPayload(exam, staff = false) {
  const questions = parse(exam.question_snapshot_json, []);
  const selected = new Set(parse(exam.attempt_items_json, []));
  const result = parse(exam.result_json, null);
  const byId = new Map(questions.map(question => [question.id, question]));
  return {
    exam: { id: exam.exam_id, week: exam.week_index, subjectKey: exam.subject_key, opensOn: exam.opens_on,
      status: exam.status, practice: Boolean(exam.practice), mode: exam.mode, attemptCount: exam.attempt_count,
      ...(questions[0]?.levelPolicy ? {levelPolicy:questions[0].levelPolicy} : {}),
      canSelfScore: Boolean(exam.practice) && exam.status === 'awaiting_review',
      title: `第 ${exam.week_index} 周 · ${SUBJECT_TITLES[exam.subject_key]}${exam.practice ? '练习' : '正式周测'}`,
      questions: questions.filter(question => selected.has(question.id)).map(question => publicQuestion(exam, question, staff)) },
    ...(result ? { result: { ...result, items: result.items.map(item => {
      const question = byId.get(item.id);
      return { ...publicQuestion(exam, question, staff), ...item, analysis: question.analysis,
        teacherContent: question.teacherContent, expected: question.expected,
        solutionImages: questionImages(exam.exam_id, question, true, staff) };
    }) } } : {})
  };
}

async function studentExamPayload(db, exam) {
  const payload = examPayload(exam);
  if (exam.status === 'active') await attachDraft(db, exam.student_id, 'weekly', payload.exam);
  return payload;
}

function activeExam(db, studentId) {
  return db.prepare("SELECT * FROM art_weekly_exams WHERE student_id=? AND status='active'").bind(studentId).first();
}

function officialExam(db, studentId, week, subject) {
  return db.prepare('SELECT * FROM art_weekly_exams WHERE student_id=? AND week_index=? AND subject_key=? AND practice=0')
    .bind(studentId, week, subject).first();
}

async function loadExam(db, id, studentId) {
  const found = await db.prepare('SELECT * FROM art_weekly_exams WHERE exam_id=? AND student_id=?')
    .bind(checkedId(id), studentId).first();
  if (!found) fail('weekly_exam_not_found', '找不到这份周测答卷。', 404);
  return found;
}

function createStatement(db, { id, studentId, target, practice, questions, selected = questions,
  attemptCount = 1, status = 'ready', previous = null }) {
  const snapshot = JSON.stringify(questions);
  if (bytes(snapshot) > 768 * 1024) fail('weekly_scope_too_large', '本周卷面过大，请联系教务。', 409);
  const created = now();
  return db.prepare(`INSERT INTO art_weekly_exams(exam_id,student_id,week_index,subject_key,opens_on,practice,attempt_count,
      status,question_snapshot_json,attempt_items_json,created_at,started_at,based_on_exam_id)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,?,? WHERE ?<>'active' OR (
      NOT EXISTS (SELECT 1 FROM art_quiz_attempts WHERE student_id=? AND state='active') AND
      NOT EXISTS (SELECT 1 FROM art_100d_review_attempts WHERE student_id=? AND state='active')) ON CONFLICT DO NOTHING`)
    .bind(id, studentId, target.week, target.subjectKey, target.weeklyDate, Number(practice), attemptCount,
      status, snapshot, JSON.stringify(selected.map(item => item.id)), created,
      status === 'active' ? created : null, previous, status, studentId, studentId);
}

async function createOfficial(db, studentId, cycle, target) {
  const prior = await officialExam(db, studentId, target.week, target.subjectKey);
  if (prior) return prior;
  const questions = await assembleQuestions(db, studentId, cycle, target, false);
  if (!questions.length) fail('weekly_scope_empty', '本周前五个学习日暂无可用的已学题目，请先完成本科学习。', 409);
  const id=crypto.randomUUID();
  await db.batch([createStatement(db,{id,studentId,target,practice:false,questions}),
    ...draftEffects(db,studentId,target,id,questions)]);
  return officialExam(db, studentId, target.week, target.subjectKey);
}

function rejectDailyQuiz(db, studentId) {
  return rejectOtherArtQuiz(db, studentId, 'weekly');
}

async function openExam(db, studentId, cycle, input, allowedSubjects) {
  const target = cycleTarget(cycle, input);
  checkSubject(allowedSubjects, target.subjectKey);
  const practice = input?.practice === true;
  validateOpen(target, cycle.today, practice);
  const active = await activeExam(db, studentId);
  if (active) {
    if (active.week_index === target.week && active.subject_key === target.subjectKey && Boolean(active.practice) === practice) {
      return active;
    }
    fail('weekly_in_progress', '请先完成当前闭卷周测或退出。', 409);
  }
  await rejectDailyQuiz(db, studentId);
  if (!practice) {
    const exam = await createOfficial(db, studentId, cycle, target);
    if (exam.status !== 'ready') return exam;
    const write = await db.prepare(`UPDATE OR IGNORE art_weekly_exams SET status='active',started_at=?
      WHERE exam_id=? AND status='ready' AND NOT EXISTS
        (SELECT 1 FROM art_quiz_attempts WHERE student_id=? AND state='active') AND NOT EXISTS
        (SELECT 1 FROM art_100d_review_attempts WHERE student_id=? AND state='active')`).bind(now(), exam.exam_id, studentId, studentId).run();
    const current = await loadExam(db, exam.exam_id, studentId);
    if (!write.meta?.changes && current.status === 'ready') fail('quiz_in_progress', '请回到已打开的闭卷答卷。', 409);
    return current;
  }
  const questions = await assembleQuestions(db, studentId, cycle, target, true);
  if (!questions.length) fail('weekly_scope_empty', '本周还没有可练习的已分配内容。', 409);
  const id = crypto.randomUUID();
  const count = await db.prepare(`SELECT COALESCE(MAX(attempt_count),0)+1 AS next
    FROM art_weekly_exams WHERE student_id=? AND week_index=? AND subject_key=? AND practice=1 AND status='graded'`)
    .bind(studentId, target.week, target.subjectKey).first();
  const write = await createStatement(db, { id, studentId, target, practice, questions,
    attemptCount: count.next, status: 'active' }).run();
  if (!write.meta?.changes) fail('quiz_in_progress', '请回到已打开的闭卷答卷。', 409);
  return loadExam(db, id, studentId);
}

function subjectsOf(...selections) {
  for (const selected of selections) {
    const values = Array.isArray(selected) ? selected : parse(selected, []);
    if (!Array.isArray(values)) continue;
    const normalized = values.map(value => SUBJECT_NAMES.get(value) || value);
    const allowed = SUBJECTS.filter(value => normalized.includes(value));
    if (allowed.length) return allowed;
  }
  return SUBJECTS.slice(0, 6);
}

async function scopedSubjects(db, studentId, account) {
  const row = await db.prepare(`SELECT u.subject_keys_json,
      (SELECT selected_subjects_json FROM art_student_profiles WHERE student_id=p.student_id AND is_demo=0 AND study_mode='full_time'
        ORDER BY updated_at DESC,created_at DESC,profile_id DESC LIMIT 1) AS selected_subjects_json
    FROM student_profiles p LEFT JOIN users u ON u.student_id=p.student_id AND u.status='active' WHERE p.student_id=?`)
    .bind(studentId).first();
  return subjectsOf(row?.subject_keys_json, row?.selected_subjects_json, account?.subjectKeys, account?.selectedSubjects);
}

function checkSubject(allowed, subject) {
  if (!allowed.includes(subject)) fail('weekly_subject_not_enrolled', '该科目不在学员选科范围内。', 403);
}

export async function studentIdentity(request, env, url, services) {
  const actor = await services.resolveAccessIdentity(request, env, url);
  if (!actor) fail('login_required', '请登录艺考学员账号。', 401);
  if (actor.role !== 'student' || !actor.studentId || actor.shared || actor.trial || actor.studentId === 'stu_v2_local') {
    fail('student_account_required', '请使用个人艺考学员账号参加周测。', 403);
  }
  const hasArtAccess = ['art', 'art_culture'].includes(actor.gradeBand) ||
    actor.membershipAccess?.subscriptions?.some(grant => grant.allowedBand === 'art');
  const account = await services.loadSceneAccount(env.DB, actor.studentId);
  if (!hasArtAccess && account?.learnerCategory !== 'art_full' && account?.stage !== 'art_culture') {
    fail('art_scene_required', '请使用艺考学员账号参加周测。', 403);
  }
  return { ...actor, subjects: await scopedSubjects(env.DB, actor.studentId, account) };
}

async function checkStaffStudent(db, actor, studentId, subjectKey, services) {
  checkedId(studentId);
  const book = await services.loadSceneAccount(db, studentId);
  const valid = await db.prepare(`SELECT 1 FROM student_profiles s WHERE s.student_id=? AND
    (EXISTS(SELECT 1 FROM art_student_profiles p WHERE p.student_id=s.student_id AND p.study_mode='full_time' AND p.is_demo=0)
      OR EXISTS(SELECT 1 FROM users u WHERE u.student_id=s.student_id AND u.status='active' AND
        (u.user_scene IN ('art_full','full_time') OR u.grade_band='art')))`).bind(studentId).first();
  if (!valid && book?.learnerCategory !== 'art_full' && book?.stage !== 'art_culture') {
    fail('weekly_student_required', '请选择可管理的艺考学员。', 403);
  }
  if (actor.role === 'teacher') await requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  checkSubject(await scopedSubjects(db, studentId, book), subjectKey);
}

function responseSummary(exam, questions, marks) {
  const items = questions.map(question => {
    const mark = marks.get(question.id) || { submitted: null, earned: 0, graded: true };
    const { earned, graded, submitted } = mark;
    const grade = earned === 1;
    return {
      id: question.id, sourceType: question.sourceType, sourceDay: question.sourceDay, nodeId: question.nodeId,
      points: 1, earned, graded, correct: graded && grade, unanswered: submitted === null, submitted,
      ...(mark.parts ? { parts: mark.parts } : {
        parts: [{ submitted, expected: question.expected, correct: graded && grade }]
      })
    };
  });
  const correct = items.filter(item => item.correct).length;
  const wrongIds = items.filter(item => item.graded && !item.correct).map(item => item.id);
  const pendingCount = items.filter(item => !item.graded).length;
  const awarded = items.reduce((sum, item) => sum + (item.earned || 0), 0);
  const max = items.length;
  const accuracy = Number((100 * awarded / max).toFixed(2));
  const byNode = new Map();
  for (const item of items) {
    if (!item.nodeId || !item.graded) continue;
    const score = byNode.get(item.nodeId) || { count: 0, awarded: 0 };
    score.count++;
    score.awarded += item.earned;
    byNode.set(item.nodeId, score);
  }
  const nodes = [...byNode].map(([nodeId, { count, awarded: score }]) => ({
    nodeId, totalPoints: count, earned: score, accuracy: Number((100 * score / count).toFixed(2)),
    nextLight: classroomLightForRate(score, count)
  }));
  const levelPolicy=questions[0]?.levelPolicy;
  const blank=levelPolicy && exam.status!=='ready' && !items.some(item=>Array.isArray(item.submitted)?
    item.submitted.some(Boolean):Boolean(item.submitted));
  return { accuracy, light: pendingCount ? 'pending' : blank?'gray':classroomLightForRate(awarded, max),
    ...(levelPolicy ? {levelPolicy,metTarget:pendingCount || exam.practice || blank ? null : awarded*100>=levelPolicy.threshold*max} : {}),
    correct, wrong: wrongIds.length, total: max, points: awarded, pendingCount,
    attemptCount: exam.attempt_count, wrongIds, items, nodes:blank?[]:nodes };
}

function suppliedAnswers(input, questions) {
  const items = new Map(questions.map(question => [question.id, question]));
  const answers = input?.answers ?? {};
  if (!isRecord(answers) || Object.keys(answers).length > items.size ||
      Object.entries(answers).some(([id, value]) => {
        const question = items.get(id);
        return !question || (question.gradingMode === 'cloze'
          ? !Array.isArray(value) || value.length > question.blankCount ||
            value.some(part => part !== null && (typeof part !== 'string' || part.length > 4096))
          : typeof value !== 'string' || value.length > 4096);
      }) || bytes(JSON.stringify(answers)) > 196 * 1024) {
    fail('weekly_answers_invalid', '请按本次题目填写文字或逐空作答。');
  }
  return answers;
}

function foundationRow(question, subjectKey) {
  return {
    question_id: question.id, subject_key: FOUNDATION_NAMES[subjectKey] || subjectKey, module: question.module,
    source: JSON.stringify(question.source || {}), sequence: question.sequence,
    stem: question.stem, options: JSON.stringify(question.options), images: JSON.stringify(question.images),
    solution_images: JSON.stringify(question.solutionImages), grading_mode: question.gradingMode,
    answer: question.expected, analysis: question.analysis
  };
}

async function scoreOnline(request, env, exam, questions, input, services, priorMarks) {
  const answers = suppliedAnswers(input, questions);
  const marks = new Map(priorMarks);
  const foundations = [];
  for (const question of questions) {
    const answer = Object.hasOwn(answers, question.id) ? answers[question.id] : null;
    if (question.sourceType === 'qbank') {
      const submitted=typeof answer==='string'?answer.trim() || null:null;
      const correct=Boolean(submitted && gradeAnswerSmart(submitted,question.expected,{subject:exam.subject_key,
        questionType:question.gradingMode==='choice'?'选择':'填空',choice:question.gradingMode==='choice',prompt:question.stem}).correct);
      marks.set(question.id,{submitted,earned:Number(correct),graded:true});
      continue;
    }
    if (question.sourceType === '120d') {
      foundations.push(foundationRow(question, exam.subject_key));
      continue;
    }
    if (question.gradingMode === 'cloze') {
      const parts = question.expected.map((expected, index) => {
        const submitted = answer?.[index]?.trim() || null;
        const grade = gradeAnswerSmart(submitted, expected, {
          subject: exam.subject_key, questionType: 'cloze', prompt: question.stem
        });
        return { submitted, expected, ...grade };
      });
      marks.set(question.id, { submitted: parts.map(part => part.submitted), parts, earned: Number(parts.every(part => part.correct)), graded: true });
    } else {
      const submitted = typeof answer === 'string' ? answer.trim() || null : null;
      marks.set(question.id, { submitted, earned: submitted ? null : 0, graded: !submitted });
    }
  }
  const outcomes = foundations.reduce((groups, question) => {
    const needsProvider = question.grading_mode === 'rubric' && Boolean(answers[question.question_id]?.trim());
    groups[needsProvider ? 1 : 0].push(question);
    return groups;
  }, [[], []]);
  const details = await readArt120dDetails(env.DB, foundations.map(question => question.question_id));
  for (const [index, batch] of outcomes.entries()) {
    if (!batch.length) continue;
    const inputForCourse = { answers: Object.fromEntries(batch.filter(question => Object.hasOwn(answers, question.question_id))
      .map(question => [question.question_id, answers[question.question_id]])) };
    try {
      const grades = await scoreQuizQuestions(batch, inputForCourse, env, request, exam.student_id, services, { details });
      for (const item of grades) {
        const graded = item.graded !== false;
        marks.set(item.id, { submitted: item.parts[0].submitted, parts: item.parts, earned: graded ? Number(item.correct) : null, graded });
      }
    } catch (error) {
      if (index !== 1 || request.signal.aborted ||
          !(error.status >= 429 || error.httpStatus >= 429 || error.code === 'grading_source_too_large')) throw error;
      for (const question of batch) {
        marks.set(question.question_id, { submitted: answers[question.question_id].trim(), earned: null, graded: false });
      }
    }
  }
  return marks;
}

function gradeEffects(db, token, grader) {
  return [
    db.prepare(`INSERT INTO art_weekly_exam_items(exam_id,student_id,week_index,subject_key,item_id,source_type,source_day,
        node_id,correct,points,earned,graded_at)
      SELECT e.exam_id,e.student_id,e.week_index,e.subject_key,j.value->>'$.id',j.value->>'$.sourceType',j.value->>'$.sourceDay',
        j.value->>'$.nodeId',j.value->>'$.correct',j.value->>'$.points',j.value->>'$.earned',e.graded_at
      FROM art_weekly_exams e,json_each(e.result_json,'$.items') j
      WHERE e.write_token=? AND e.status='graded' AND e.practice=0 AND j.value->>'$.sourceType' IN ('100d','120d')`).bind(token),
    db.prepare(`INSERT INTO teacher_classroom_assessments(assessment_id,teacher_account_id,student_id,lesson_id,stage,
        subject_key,client_submission_id,outcomes_json,recorded_at)
      SELECT 'weekly:'||exam_id,?,student_id,'art-weekly:'||week_index,'senior',subject_key,exam_id,
        json_extract(result_json,'$.nodes'),graded_at
      FROM art_weekly_exams WHERE write_token=? AND status='graded' AND practice=0
        AND json_array_length(result_json,'$.nodes')>0`).bind(grader, token),
    db.prepare(`WITH selected AS (
        SELECT e.exam_id,e.student_id,e.subject_key,e.graded_at,j.value->>'$.nodeId' AS node_id,
          j.value->>'$.nextLight' AS light
        FROM art_weekly_exams e,json_each(e.result_json,'$.nodes') j WHERE e.write_token=? AND e.status='graded' AND e.practice=0
      )
      INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,need_teacher,is_passed,last_diagnosed_at,updated_at)
      SELECT a.exam_id||':'||a.node_id,a.student_id,a.node_id,a.light,a.light='red',a.light='green',a.graded_at,a.graded_at
      FROM selected a JOIN student_profiles p ON p.student_id=a.student_id JOIN manual_nodes m ON m.node_id=a.node_id
        AND m.subject_key=a.subject_key AND m.stage='senior' WHERE 1
      ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,need_teacher=excluded.need_teacher,
        is_passed=excluded.is_passed,last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(student_manual_progress.updated_at),0)`).bind(token),
    db.prepare(`WITH selected AS (
        SELECT e.student_id,e.subject_key,e.graded_at,j.value->>'$.nodeId' AS node_id,j.value->>'$.nextLight' AS light
        FROM art_weekly_exams e,json_each(e.result_json,'$.nodes') j WHERE e.write_token=? AND e.status='graded' AND e.practice=0
      )
      INSERT INTO art_node_light_table(profile_id,node_id,subject_key,chapter_id,chapter_title,node_title,sort_order,current_light,
        strategy_tag,cleared_at,variant_passed,need_teacher,red_since_at,review_queue_status,updated_at)
      SELECT p.profile_id,a.node_id,a.subject_key,COALESCE(m.parent_id,''),COALESCE(pn.title,''),m.title,m.sort_order,a.light,'周测核验',
        CASE WHEN a.light='green' THEN date(a.graded_at,'+8 hours') ELSE '' END,a.light='green',a.light='red',
        CASE WHEN a.light='red' THEN date(a.graded_at,'+8 hours') ELSE '' END,
        CASE WHEN a.light='red' THEN 'second_review' WHEN a.light='green' THEN 'cleared' ELSE 'none' END,a.graded_at
      FROM selected a JOIN art_student_profiles p ON p.profile_id=(
        SELECT profile_id FROM art_student_profiles WHERE student_id=a.student_id AND is_demo=0 AND study_mode='full_time'
        ORDER BY updated_at DESC,created_at DESC,profile_id DESC LIMIT 1)
      JOIN manual_nodes m ON m.node_id=a.node_id AND m.subject_key=a.subject_key AND m.stage='senior'
      LEFT JOIN manual_nodes pn ON pn.node_id=m.parent_id WHERE 1
      ON CONFLICT(profile_id,node_id) DO UPDATE SET current_light=excluded.current_light,strategy_tag=excluded.strategy_tag,
        cleared_at=excluded.cleared_at,variant_passed=excluded.variant_passed,need_teacher=excluded.need_teacher,locked_gray=0,
        red_since_at=CASE WHEN excluded.current_light='red' AND art_node_light_table.current_light='red'
          THEN COALESCE(NULLIF(art_node_light_table.red_since_at,''),excluded.red_since_at) ELSE excluded.red_since_at END,
        review_queue_status=excluded.review_queue_status,updated_at=excluded.updated_at
      WHERE julianday(excluded.updated_at)>=COALESCE(julianday(art_node_light_table.updated_at),0)`).bind(token)
  ];
}

function writeGrade(db, { exam, result, grader, allowPromotion=false, mode = exam.mode, allowedStatus = exam.status, guard = { sql: '', params: [] } }) {
  const token = crypto.randomUUID();
  const stamp = now();
  const status = result.pendingCount && !result.selfAssessed ? 'awaiting_review' : 'graded';
  return [
    db.prepare(`UPDATE art_weekly_exams SET result_json=?,status=?,mode=?,submitted_at=COALESCE(submitted_at,?),graded_at=?,write_token=?
      WHERE exam_id=? AND student_id=? AND status=? ${guard.sql}`).bind(JSON.stringify(result), status, mode, stamp,
      status === 'graded' ? stamp : null, token, exam.exam_id, exam.student_id, allowedStatus, ...guard.params),
    ...gradeEffects(db, token, grader),
    ...levelGradeEffects(db,exam,result,token,allowPromotion)
  ];
}

async function priorRetryMarks(db, exam) {
  if (!exam.based_on_exam_id) return new Map();
  const parent = await loadExam(db, exam.based_on_exam_id, exam.student_id);
  return new Map(parse(parent.result_json, {}).items.map(item => [item.id, item]));
}

async function submitExam(request, env, db, studentId, input, services, allowedSubjects) {
  const exam = await loadExam(db, input?.attemptId, studentId);
  checkSubject(allowedSubjects, exam.subject_key);
  const digest = await submissionDigest(input);
  if (['graded', 'awaiting_review'].includes(exam.status)) {
    checkReplay(parse(exam.result_json, {}), digest);
    return exam;
  }
  if (exam.status !== 'active') fail('weekly_exam_closed', '请先打开本次闭卷周测。', 409);
  const questions = parse(exam.question_snapshot_json, []);
  const attempted = new Set(parse(exam.attempt_items_json, []));
  const marks = await scoreOnline(request, env, exam, questions.filter(question => attempted.has(question.id)),
    input, services, await priorRetryMarks(db, exam));
  const result = responseSummary(exam, questions, marks);
  result.answerDigest = digest;
  const guard = draftGuard('weekly', studentId, exam.exam_id, input.revision);
  const [write] = await db.batch(writeGrade(db, { exam, result, grader: 'art-weekly', guard,allowPromotion:env.ART_COORDINATION==='1' }));
  const updated = await loadExam(db, exam.exam_id, studentId);
  if (!write.meta?.changes && updated.status === 'active') staleDraft();
  checkReplay(parse(updated.result_json, {}), digest);
  if (!write.meta?.changes && !['graded','awaiting_review'].includes(updated.status)) {
    fail('weekly_exam_closed', '这次周测已结束，请重新打开。', 409);
  }
  return updated;
}

async function retryExam(db, studentId, cycle, input, allowedSubjects) {
  const exam = await loadExam(db, input?.attemptId, studentId);
  checkSubject(allowedSubjects, exam.subject_key);
  if (exam.status !== 'graded' || !['wrong_only','full_retry'].includes(input.mode)) {
    fail('weekly_retry_invalid', '完成周测后可以重测。', 409);
  }
  const active = await activeExam(db, studentId);
  if (active?.based_on_exam_id === exam.exam_id) return active;
  if (active) fail('weekly_in_progress', '请先完成当前闭卷周测或退出。', 409);
  await rejectDailyQuiz(db, studentId);
  const questions = parse(exam.question_snapshot_json, []);
  const wrong = new Set(parse(exam.result_json, {}).wrongIds);
  if (!exam.practice && input.mode==='wrong_only' && questions[0]?.levelPolicy) {
    const pending=await rows(db.prepare(`SELECT item_id FROM art_weekly_level_reviews
      WHERE student_id=? AND exam_id=? AND cleared_at IS NULL`).bind(studentId,exam.exam_id));
    if (pending.length) {
      wrong.clear();
      for (const {item_id} of pending) wrong.add(item_id);
    }
  }
  const selection = input.mode === 'full_retry' ? questions : questions.filter(question => wrong.has(question.id));
  if (!selection.length) fail('weekly_no_wrong_items', '本次没有错题。', 409);
  const id = crypto.randomUUID();
  const target = { ...artStudyWeek(cycle.startDate, exam.week_index), weeklyDate: exam.opens_on, subjectKey: exam.subject_key };
  const write = await createStatement(db, { id, studentId, target, practice: true, questions, selected: selection,
    attemptCount: exam.attempt_count + 1, status: 'active', previous: exam.exam_id }).run();
  if (!write.meta?.changes) fail('quiz_in_progress', '请回到已打开的闭卷答卷。', 409);
  return loadExam(db, id, studentId);
}

function markedItems(input, eligible) {
  const allowed = new Set(eligible.map(item => item.id));
  const ids = input?.wrongIds ?? [];
  const deductions = input?.deductions ?? {};
  if (!Array.isArray(ids) || new Set(ids).size !== ids.length || ids.some(id => !allowed.has(id)) ||
      !isRecord(deductions) || Object.entries(deductions).some(([id, amount]) =>
        !allowed.has(id) || ids.includes(id) || !Number.isFinite(amount) || amount < 0 || amount > 1)) {
    fail('weekly_grade_invalid', '错题号与扣分必须属于本次可回填的题目。');
  }
  const wrong = new Set(ids);
  return new Map([...allowed].map(id => [id, wrong.has(id) ? 0 : 1 - (deductions[id] || 0)]));
}

function reviewMarks(exam, input) {
  const pending = parse(exam.result_json, {}).items;
  const points = markedItems(input, pending.filter(item => !item.graded));
  if (exam.practice && (!processReviewsComplete(pending, input) || Object.keys(input.deductions ?? {}).length)) {
    fail('process_review_required', '请逐题核对全部主观题和作答过程后再出分。');
  }
  return new Map(pending.map(mark => {
    if (mark.graded) return [mark.id, mark];
    const earned = points.get(mark.id);
    return [mark.id, { ...mark, graded: true, earned, parts: mark.parts.map(p => reviewedQuizPart(p, earned === 1)) }];
  }));
}

async function finishReview(db, studentId, input, allowedSubjects) {
  const exam = await loadExam(db, input?.attemptId, studentId);
  checkSubject(allowedSubjects, exam.subject_key);
  if (!exam.practice) fail('weekly_teacher_review_required', '正式周测的待核对题请老师阅卷。', 403);
  if (exam.status === 'graded') return exam;
  if (exam.status !== 'awaiting_review') fail('weekly_review_required', '请先交卷。', 409);
  const before = parse(exam.result_json,{}).items;
  const reviewed = reviewMarks(exam,input);
  for (const item of before.filter(q=>!q.graded)) {
    const mark = reviewed.get(item.id);
    if (mark.earned===1) reviewed.set(item.id, {...item,graded:false,earned:null});
  }
  const result = responseSummary(exam, parse(exam.question_snapshot_json, []), reviewed);
  for (const item of result.items) {
    if (before.find(q=>q.id===item.id)?.graded===false) {
      item.gradeSource='学生自评';
      if (!item.graded) item.correct=null;
    } else item.gradeSource='自动核验';
  }
  result.selfAssessed=true;
  result.canSelfScore=false;
  result.answerDigest = parse(exam.result_json, {}).answerDigest;
  result.reviewSource = 'student';
  await db.batch(writeGrade(db, { exam, result, grader: 'art-weekly-self-review' }));
  return loadExam(db, exam.exam_id, studentId);
}

async function weeklyCalendar(db, student, cycle) {
  const pending = new Map((cycle.coordination?await pendingWeekly(db,student.studentId):[]).map(row=>[row.exam_id,row]));
  const attempts = await rows(db.prepare(`SELECT exam_id,week_index,subject_key,status,practice,
      json_extract(question_snapshot_json,'$[0].levelPolicy') level_policy,result_json->>'$.metTarget' met_target,
      result_json->>'$.accuracy' AS accuracy,result_json->>'$.light' AS light
    FROM art_weekly_exams WHERE student_id=? AND status<>'abandoned' ORDER BY practice ASC,created_at DESC,exam_id DESC`)
    .bind(student.studentId));
  const best = new Map();
  let active = null;
  for (const exam of attempts) {
    const key = exam.week_index + '/' + exam.subject_key;
    if (!best.has(key)) best.set(key, exam);
    if (exam.status === 'active') active = exam;
  }
  const weeks = Array.from({ length: 20 }, (_, index) => {
    const target = artStudyWeek(cycle.startDate, index + 1);
    return {
      week: target.week, opensOn: target.weeklyDate, sourceDates: Array.from({ length: 5 }, (_, day) => addDaysIso(target.startDate, day)),
      available: target.weeklyDate <= cycle.today, practiceAvailable: target.startDate <= cycle.today, subjects: student.subjects.map(subjectKey => {
        const record = best.get(target.week + '/' + subjectKey);
        return { subjectKey, status: record?.status ?? 'not_started', attemptId: record?.exam_id ?? null,
          ...(cycle.coordination && record?.level_policy ? {levelPolicy:parse(record.level_policy,null),
            metTarget:record.met_target===null?null:Boolean(record.met_target),
            pendingReview:pending.get(record.exam_id) || null} : {}),
          light: record?.light ?? null, accuracy: record?.accuracy ?? null, practice: Boolean(record?.practice) };
      })
    };
  });
  return { weeks, currentWeek: cycle.week, today: cycle.today, active: active ? {
    attemptId: active.exam_id, week: active.week_index, subjectKey: active.subject_key, practice: Boolean(active.practice)
  } : null };
}

async function gradeOffLine(db, actor, input, services, today,allowPromotion=false) {
  const entries = input?.entries;
  if (!Array.isArray(entries) || entries.length < 1 || entries.length > 100 ||
      entries.some(entry => !isRecord(entry)) || new Set(entries.map(entry => entry.attemptId)).size !== entries.length) {
    fail('weekly_grade_entries_invalid', '请选择 1–100 份不同的周测答卷。');
  }
  const checked = [];
  for (const entry of entries) {
    const exam = await loadExam(db, entry.attemptId, checkedId(entry.studentId));
    await checkStaffStudent(db, actor, exam.student_id, exam.subject_key, services);
    if (exam.practice || exam.opens_on > today) fail('weekly_formal_only', '仅可回填已解锁的正式周测。', 409);
    const list = parse(exam.question_snapshot_json, []);
    if (exam.status === 'graded') {
      const existing = parse(exam.result_json, {});
      if (exam.mode === 'offline') {
        const repeat = markedItems(entry, list);
        if (existing.items.some(item => item.earned !== repeat.get(item.id))) {
          fail('weekly_grade_conflict', '答卷已有不同的回填成绩，请重新读取。', 409);
        }
      }
      checked.push({ exam, repeat: true });
      continue;
    }
    if (!['ready', 'awaiting_review'].includes(exam.status)) {
      fail('weekly_exam_active', '学员仍在闭卷，请在交卷后阅卷。', 409);
    }
    const mode = exam.status === 'ready' ? 'offline' : 'online';
    const marks = mode === 'online' ? reviewMarks(exam, entry) : new Map(
      [...markedItems(entry, list)].map(([id, earned]) => [id, { earned, submitted: null, graded: true }]));
    const result = responseSummary(exam, list, marks);
    result.reviewSource='teacher';
    result.items.forEach(item=>{item.gradeSource='教师复核';});
    checked.push({ exam, result, mode, grader: actor.accountId || actor.studentId || 'admin' });
  }
  const statements = checked.filter(item => !item.repeat).flatMap(item => writeGrade(db, {...item,allowPromotion}));
  if (statements.length) await db.batch(statements);
  const results = [];
  for (const item of checked) {
    const current = await loadExam(db, item.exam.exam_id, item.exam.student_id);
    if (current.status !== 'graded' || (item.result &&
        parse(current.result_json, {}).items.some((part, index) => part.earned !== item.result.items[index]?.earned))) {
      fail('weekly_grade_conflict', '有答卷已被另一位阅卷者更新，请重新读取。', 409);
    }
    results.push({ studentId: current.student_id, ...examPayload(current, true) });
  }
  return { results };
}

async function serveWeeklyImage(request, env, url, db, exam, teacher = false) {
  const mediaRole = url.searchParams.get('role');
  const solution = mediaRole === 'solution';
  if (!['question','solution'].includes(mediaRole) || (solution && !['awaiting_review','graded'].includes(exam.status))) {
    fail('weekly_image_not_found', '找不到周测配图。', 404);
  }
  const itemId = url.searchParams.get('itemId');
  const index = url.searchParams.get('index');
  const hasResult = ['awaiting_review','graded'].includes(exam.status);
  if (!hasResult && !parse(exam.attempt_items_json, []).includes(itemId)) fail('weekly_image_not_found', '找不到周测配图。', 404);
  const question = parse(exam.question_snapshot_json, []).find(item => item.id === itemId);
  const images = solution ? question?.solutionImages : question?.images;
  const name = /^(?:0|[1-9]\d?)$/.test(index || '') && pictureFilename(images?.[Number(index)]);
  if (!name) fail('weekly_image_not_found', '找不到周测配图。', 404);
  if (solution && !teacher) await rejectOtherActive(db, exam);
  const readMethod = request.method === 'HEAD' ? 'head' : 'get';
  const objectKey = 'art-' + question.sourceType + '/' + name;
  const bucket = solution ? env.ART_QUIZ_ANSWERS : env.DOWNLOADS_BUCKET;
  const backup = solution ? env.DOWNLOADS_BUCKET : env.ART_QUIZ_ANSWERS;
  const picture = await bucket?.[readMethod](objectKey) ?? await backup?.[readMethod](objectKey);
  if (!picture) fail('weekly_image_not_found', '找不到周测配图。', 404);
  if (solution && !teacher) {
    try { await rejectOtherActive(db, exam); } catch (error) {
      if (request.method !== 'HEAD') await picture.body?.cancel();
      throw error;
    }
  }
  return new Response(request.method === 'HEAD' ? null : picture.body,
    { headers: { ...PRIVATE, 'Content-Type': 'image/webp', 'Content-Length': String(picture.size),
      'X-Content-Type-Options': 'nosniff', 'Cross-Origin-Resource-Policy': 'same-origin' } });
}

async function rejectOtherActive(db, exam) {
  await rejectDailyQuiz(db, exam.student_id);
  if ((await activeExam(db, exam.student_id))?.exam_id) fail('weekly_in_progress', '闭卷期间请先完成当前答卷。', 409);
}

async function abandonExam(db, exam) {
  if (exam.status === 'active') {
    await db.prepare(`UPDATE art_weekly_exams SET status=CASE WHEN practice=1 THEN 'abandoned' ELSE 'ready' END,started_at=NULL
      WHERE exam_id=? AND student_id=? AND status='active'`).bind(exam.exam_id, exam.student_id).run();
  }
  return { abandoned: true };
}

export async function handleArtWeekly(request, env, url, services, today = defaultTodayShanghaiIso()) {
  const staff = url.pathname.startsWith(ADMIN_ART_WEEKLY_API_PREFIX);
  const action = url.pathname.slice((staff ? ADMIN_ART_WEEKLY_API_PREFIX : ART_WEEKLY_API_PREFIX).length);
  const allowed = METHODS[staff ? 'staff' : 'student'][action];
  const { reply } = services;
  if (!allowed) return reply({ error: 'route_not_found' }, 404, PRIVATE);
  if (!allowed.includes(request.method)) return reply({ error: 'method_not_allowed' }, 405, { ...PRIVATE, Allow: allowed.join(', ') });
  if ((request.method === 'POST' && !services.sameOrigin(request, url)) || request.headers.get('Sec-Fetch-Site') === 'cross-site') {
    return reply({ error: 'origin_not_allowed' }, 403, PRIVATE);
  }
  try {
    const db = env.DB?.withSession ? env.DB.withSession('first-primary') : env.DB;
    if (!db) return reply({ error: 'd1_not_configured' }, 503, PRIVATE);
    if (staff) {
      const actor = await services.resolveAccessIdentity(request, env, url);
      if (!actor) fail('login_required', '请登录教务或教师账号。', 401);
      if (!['admin','teacher'].includes(actor.role) || actor.shared) fail('staff_required', '仅教师与教务可操作。', 403);
      if (action === 'images') {
        const id = checkedId(url.searchParams.get('attemptId'));
        const exam = await db.prepare('SELECT * FROM art_weekly_exams WHERE exam_id=? AND practice=0').bind(id).first();
        if (!exam) fail('weekly_exam_not_found', '找不到这份周测答卷。', 404);
        await checkStaffStudent(db, actor, exam.student_id, exam.subject_key, services);
        return await serveWeeklyImage(request, env, url, db, exam, true);
      }
      const input = await services.readJsonBody(request, 208 * 1024);
      if (action === 'grade') return reply(await gradeOffLine(db, actor, input, services, today,env.ART_COORDINATION==='1'), 200, PRIVATE);
      const { subjectKey } = validateTarget(input?.week, input?.subjectKey);
      await checkStaffStudent(db, actor, input?.studentId, subjectKey, services);
      const cycle = await getArtCycle(db, input.studentId, today);
      cycle.coordination=env.ART_COORDINATION==='1';
      const target = cycleTarget(cycle, input);
      validateOpen(target, today, false);
      const exam = await createOfficial(db, input.studentId, cycle, target);
      return reply(examPayload(exam, true), 200, PRIVATE);
    }
    const student = await studentIdentity(request, env, url, services);
    const { studentId, subjects } = student;
    if (action === 'result' || action === 'images') {
      const exam = await loadExam(db, url.searchParams.get('attemptId'), studentId);
      checkSubject(subjects, exam.subject_key);
      if (action === 'images') return await serveWeeklyImage(request, env, url, db, exam);
      if (['graded','awaiting_review'].includes(exam.status)) await rejectOtherActive(db, exam);
      if (!['active','awaiting_review','graded'].includes(exam.status)) fail('weekly_exam_closed', '请先打开答卷。', 409);
      return reply(await studentExamPayload(db, exam), 200, PRIVATE);
    }
    if (action === 'quiz/draft') {
      const input = await services.readJsonBody(request, 1_500_000);
      const row = await loadExam(db, input?.attemptId, studentId);
      checkSubject(subjects, row.subject_key);
      const attempt = { state: row.status, itemIds: parse(row.attempt_items_json, []), attemptId: row.exam_id };
      return reply(await saveDraft(db, studentId, 'weekly', attempt, input), 200, PRIVATE);
    }
    const cycle = await getArtCycle(db, studentId, today, { enroll: true });
    cycle.coordination=env.ART_COORDINATION==='1' && !student.courseSandbox;
    if (action === 'calendar') return reply(await weeklyCalendar(db, student, cycle), 200, PRIVATE);
    const input = await services.readJsonBody(request, 208 * 1024);
    if (action === 'abandon') {
      const exam = await loadExam(db, input?.attemptId, studentId);
      return reply(await abandonExam(db, exam), 200, PRIVATE);
    }
    let exam;
    switch (action) {
      case 'start': exam = await openExam(db, studentId, cycle, input, subjects); break;
      case 'submit': exam = await submitExam(request, env, db, studentId, input, services, subjects); break;
      case 'self-score': exam = await finishReview(db, studentId, input, subjects); break;
      case 'retry': exam = await retryExam(db, studentId, cycle, input, subjects); break;
    }
    if (['graded','awaiting_review'].includes(exam.status)) await rejectOtherActive(db, exam);
    return reply(await studentExamPayload(db, exam), 200, PRIVATE);
  } catch (error) {
    if (error instanceof SyntaxError) return reply({ error: 'invalid_json' }, 400, PRIVATE);
    if (!error.status && /\bquiz_in_progress\b/.test(error.message)) {
      return reply({ error: 'quiz_in_progress', message: '请先交卷或退出上一个闭卷测验。' }, 409, PRIVATE);
    }
    if (error.status) return reply({ error: error.code || 'weekly_error', message: error.message }, error.status, PRIVATE);
    console.error('Weekly exam request failed', { action, message: error.message });
    return reply({ error: 'art_weekly_unavailable', message: '周测暂不可用，请稍后重试。' }, 503, PRIVATE);
  }
}

export async function materializeArtWeekly(db, today = defaultTodayShanghaiIso(), env={}) {
  if (getIsoWeekday(today) !== 7) return { generated: 0 };
  await enrollArtProfileCohorts(db);
  const roster = await rows(db.prepare(`WITH enrollment AS (
      SELECT a.student_id,COALESCE(b.start_date,a.start_date) AS start_date FROM art_100d_enrollments a
      LEFT JOIN art_120d_enrollments b USING(student_id)
      UNION SELECT student_id,start_date FROM art_120d_enrollments
    ), eligible AS (
      SELECT e.student_id,e.start_date,CAST((julianday(?) - julianday(e.start_date))/7 AS INTEGER)+1 AS week,
        u.subject_keys_json,
        (SELECT selected_subjects_json FROM art_student_profiles p WHERE p.student_id=e.student_id
          AND p.is_demo=0 AND p.study_mode='full_time' ORDER BY updated_at DESC,profile_id DESC LIMIT 1) AS selected_subjects_json
      FROM enrollment e LEFT JOIN users u ON u.student_id=e.student_id
      WHERE julianday(?) - julianday(e.start_date) BETWEEN 5 AND 138 AND (u.id IS NULL OR u.status='active')
        AND NOT EXISTS(SELECT 1 FROM rbac_accounts a WHERE a.student_id=e.student_id AND a.role='student' AND a.active=0)
    )
    SELECT *,COALESCE((SELECT json_group_array(subject_key) FROM art_weekly_exams a
      WHERE a.student_id=eligible.student_id AND a.week_index=eligible.week AND a.practice=0),'[]') AS done
    FROM eligible ORDER BY start_date,student_id`).bind(today, today));
  let generated = 0;
  const templates = new Map();
  // The hourly trigger resumes remaining learners. Requests also materialize their own Sunday paper.
  const remaining = roster.map(student => ({ ...student, pending: subjectsOf(student.subject_keys_json, student.selected_subjects_json)
    .filter(subject => !parse(student.done, []).includes(subject)) })).filter(student => student.pending.length).slice(0, 10);
  for (const student of remaining) {
    const cycle = await getArtCycle(db, student.student_id, today);
    cycle.coordination=env.ART_COORDINATION==='1';
    const levels=cycle.coordination ? await subjectLevels(db,student.student_id,today) : {};
    const outstanding = [], examIndexes=[];
    for (const subjectKey of student.pending) {
      const target = cycleTarget(cycle, { week: cycle.week, subjectKey });
      if (target.weeklyDate !== today) continue;
      const memo = [cycle.start100d, cycle.start120d, target.week, subjectKey].join('/');
      const personalize = Boolean(levels[subjectKey]) || artStudyDayAt(cycle.start100d, addDaysIso(target.startDate, 4)) > 100;
      let questions = !personalize ? templates.get(memo) : undefined;
      if (!questions) {
        questions = await assembleQuestions(db, student.student_id, cycle, target, false,levels[subjectKey] || null);
        if (!personalize) templates.set(memo, questions);
      }
      if (questions.length) {
        const id=crypto.randomUUID();
        examIndexes.push(outstanding.length);
        outstanding.push(createStatement(db,{id,studentId:student.student_id,target,practice:false,questions}),
          ...draftEffects(db,student.student_id,target,id,questions));
      }
    }
    if (outstanding.length) {
      const writes = await db.batch(outstanding);
      generated += examIndexes.reduce((sum,index)=>sum+(writes[index].meta?.changes || 0),0);
    }
  }
  return { generated };
}
