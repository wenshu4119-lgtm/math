import { hydrateBankQuestionFull } from './art-light-table.mjs';
import { SUBJECT_LABELS, SUBJECT_MAX_SCORES } from './art-sprint-engine.mjs';
import { loadReportProgress } from './combat-upgrade-engine.mjs';
import { findManualNodeById, FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import { listRoleStudents, requireRoleStudent, teacherAssignmentExistsSql } from './rbac-account-store.mjs';
import { loadSceneAccount, NORMALIZED_SCENE_SQL } from './scene-routing.mjs';
import { getTeacherLessonOutcomes } from './teacher-classroom-store.mjs';

export { buildArtLesson1KickoffDocx } from './art-docx-exports.mjs';

export const ART_LESSON1_KICKOFF_TYPE = 'art_lesson1_kickoff';
const SUBJECTS = new Set(['cn', 'math', 'en', 'hist', 'geo', 'politics']);
const SEGMENTS = Object.freeze([
  { key: 'orientation', clock: '0–20 分钟', minutes: 20, title: '学情破冰与目标分账单拆解' },
  { key: 'warmup', clock: '20–40 分钟', minutes: 20, title: '初中关联知识补充与零基础唤醒快测' },
  { key: 'inClass', clock: '40–95 分钟', minutes: 55, title: '3 道保底母题与知识卡精讲' },
  { key: 'acceptance', clock: '95–120 分钟', minutes: 25, title: '2 道闭卷验收与达标转绿灯' }
]);

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function parsed(raw, fallback) {
  try { return JSON.parse(raw) ?? fallback; } catch { return fallback; }
}

function shanghaiDate() {
  return new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
}

const round = value => Number.isFinite(Number(value)) ? Math.round(Number(value)) : 0;
const list = value => Array.isArray(value) ? value : [];

function requireSubject(subjectKey) {
  if (!SUBJECTS.has(subjectKey)) fail(400, 'kickoff_subject_required', '请选择语文、数学、英语、历史、地理或政治。');
}

function checkedStudentId(value) {
  if (typeof value !== 'string' || !/^[A-Za-z0-9_.-]{2,64}$/.test(value)) {
    fail(400, 'kickoff_student_required', '请选择艺考生全脱产学员。');
  }
  return value;
}

async function authorize(db, actor, studentId, subjectKey) {
  const role = actor?.role;
  if (role === 'teacher') return requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  if (role !== 'admin' && !(role === 'student' && actor.studentId === studentId)) {
    fail(403, 'kickoff_access_denied', '只有教务管理员、负责授课老师和学员本人可查看这份讲义。');
  }
  const scene = await loadSceneAccount(db, studentId);
  if (scene.learnerCategory !== 'art_full') fail(403, 'kickoff_scene_required', '首课讲义适用于艺考生全脱产学员。');
  return scene;
}

function toQuestion(row) {
  const question = hydrateBankQuestionFull(row);
  const options = question.options.map(option => typeof option === 'string' ? option :
    [option?.label || option?.key, option?.text || option?.content].filter(Boolean).join(' ')).filter(Boolean);
  const node = findManualNodeById(question.manualNodeId);
  const textbook = question.mathStudy?.dim1_prerequisites?.textbookRef || question.cnStudy?.textbookRef
    || question.enStudy?.textbookRef || question.histStudy?.textbookRef || question.politicsStudy?.textbookRef
    || (node?.page ? `${node.chapterTitle} · 第 ${node.page} 页` : '');
  return { ...question, options, textbookRef: textbook,
    foundationTopic: row.foundation_topic || '', isVariant: Boolean(row.is_variant), isCoreMother: !row.is_variant };
}

function studyQuestion(question, showAnswer) {
  if (showAnswer) return question;
  const { qId, stage, subjectKey, subjectLabel, manualNodeId, manualNodeTitle, questionType, difficulty,
    stem, options, diagramSvg, imageUrl, textbookRef, foundationTopic, isVariant, isCoreMother } = question;
  return { qId, stage, subjectKey, subjectLabel, manualNodeId, manualNodeTitle, questionType, difficulty,
    stem, options, diagramSvg, imageUrl, textbookRef, foundationTopic, isVariant, isCoreMother };
}

function savedAcceptanceBinding(lesson, questions, subjectKey) {
  const nodes = list(lesson.nodeIds).length ? lesson.nodeIds : list(lesson.topics).map(topic => topic.nodeId);
  const active = new Set(nodes);
  const attachments = list(lesson.phaseQuestions).filter(item => item.phase === 'acceptance' && active.has(item.nodeId));
  const allowed = lesson.phaseBindings?.acceptance?.questionIds ?? attachments.map(item => item.qId);
  const known = new Map(questions.map(question => [question.qId, question]));
  for (const nodeId of active) {
    const catalog = findManualNodeById(nodeId);
    const topic = list(lesson.topics).find(item => item.nodeId === nodeId);
    if (catalog?.stage !== 'senior' || catalog.subjectKey !== subjectKey || topic?.revisit) continue;
    const picked = [...new Set(list(allowed))].filter(qId => {
      const question = known.get(qId);
      if (!question || (topic?.acceptanceQuestionIds && !topic.acceptanceQuestionIds.includes(qId))) return false;
      const attached = attachments.find(item => item.qId === qId && item.sourceNodeId);
      return attached ? attached.nodeId === nodeId && attached.sourceNodeId === question.manualNodeId
        : question.manualNodeId === nodeId;
    }).slice(0, 2);
    if (picked.length === 2) return { nodeId, questionIds: picked, sourceNodeIds: picked.map(id => known.get(id).manualNodeId) };
  }
  return null;
}

async function readFoundation(db, subjectKey) {
  const { results } = await db.prepare(`SELECT q.*, f.track AS foundation_track, f.topic AS foundation_topic, f.sequence AS foundation_sequence
    FROM art_foundation_items f JOIN question_bank q ON q.q_id=f.q_id AND q.stage=f.stage AND q.subject_key=f.subject_key
      AND COALESCE(q.manual_node_id,'')=COALESCE(f.node_id,'')
    WHERE f.subject_key=? AND ((f.track='senior_foundation' AND f.stage='senior')
      OR (f.track='junior_prerequisite' AND f.stage='junior'))
      AND q.review_status IN ('approved','verified') AND length(trim(q.stem_text))>0
      AND length(trim(q.answer_text))>0 AND length(trim(q.analysis_text))>0
    ORDER BY f.sequence,f.item_id LIMIT 160`).bind(subjectKey).all();
  return (results || []).filter(row => {
    if (row.foundation_track === 'junior_prerequisite' && !row.manual_node_id) return true;
    const node = findManualNodeById(row.manual_node_id);
    return node?.stage === row.stage && node.subjectKey === subjectKey;
  });
}

async function readJuniorMathBridge(db, plannedNodes, lesson) {
  const configured = new Set(list(lesson.prerequisites).map(item => item.nodeId));
  const plannedChapters = new Set([...plannedNodes].map(id => findManualNodeById(id)?.chapterId).filter(Boolean));
  const nodes = FULL_MANUAL_CATALOG.junior.math.flatNodes.filter(node => node.foundationBridge && (
    configured.has(node.nodeId) || node.bridge?.nodeIds.some(id => plannedNodes.has(id)
      || plannedChapters.has(findManualNodeById(id)?.chapterId))
  ));
  if (!nodes.length) return [];
  const topics = new Map(nodes.map(node => [node.nodeId,node.bridge?.label || node.title]));
  const { results } = await db.prepare(`WITH ranked AS (
    SELECT q.*,ROW_NUMBER() OVER (PARTITION BY manual_node_id ORDER BY is_variant,q_id) AS node_rank
    FROM question_bank q WHERE stage='junior' AND subject_key='math' AND review_status IN ('approved','verified')
      AND manual_node_id IN (SELECT value FROM json_each(?)) AND length(trim(stem_text))>0
      AND length(trim(answer_text))>0 AND length(trim(analysis_text))>0
    ) SELECT * FROM ranked ORDER BY node_rank,manual_node_id,q_id LIMIT 20`).bind(JSON.stringify([...topics.keys()])).all();
  return (results || []).map(row => ({ ...row,foundation_topic:topics.get(row.manual_node_id) }));
}

async function readAcceptance(db, subjectKey, lesson) {
  const ids = [...new Set(lesson.phaseBindings?.acceptance?.questionIds ?? list(lesson.phaseQuestions)
    .filter(item => item.phase === 'acceptance').map(item => item.qId))];
  if (!ids.length) return [];
  const { results } = await db.prepare(`SELECT * FROM question_bank WHERE stage='senior' AND subject_key=?
    AND review_status IN ('approved','verified') AND length(trim(stem_text))>0 AND length(trim(answer_text))>0
    AND q_id IN (SELECT value FROM json_each(?))`).bind(subjectKey, JSON.stringify(ids)).all();
  return (results || []).map(toQuestion);
}

export async function withKickoffAcceptance(db, subjectKey, lesson) {
  if (savedAcceptanceBinding(lesson, await readAcceptance(db, subjectKey, lesson), subjectKey)) return lesson;
  const topics = list(lesson.topics);
  const nodes = list(lesson.nodeIds).length ? lesson.nodeIds : topics.map(topic => topic.nodeId);
  const eligible = nodes.filter(nodeId => !topics.find(topic => topic.nodeId === nodeId)?.revisit);
  if (!eligible.length) return lesson;
  const otherPhases = list(lesson.phaseQuestions).filter(entry => entry.phase !== 'acceptance').map(entry => entry.qId);
  const reserved = [...new Set(otherPhases.concat(...Object.entries(lesson.phaseBindings || {})
    .filter(([phase]) => phase !== 'acceptance').map(([, binding]) => list(binding?.questionIds))))];
  const { results } = await db.prepare(`WITH candidates AS (
      SELECT q_id,manual_node_id,ROW_NUMBER() OVER (PARTITION BY manual_node_id
        ORDER BY CASE WHEN q_id GLOB 'art_kickoff_check_*' THEN 0 ELSE 1 END,q_id) pick
      FROM question_bank WHERE stage='senior' AND subject_key=? AND review_status IN ('approved','verified')
        AND length(trim(stem_text))>0 AND length(trim(answer_text))>0
        AND manual_node_id IN (SELECT value FROM json_each(?))
        AND q_id NOT IN (SELECT value FROM json_each(?))
    ) SELECT q_id,manual_node_id FROM candidates WHERE pick<=2 ORDER BY manual_node_id,pick`)
    .bind(subjectKey, JSON.stringify(eligible), JSON.stringify(reserved)).all();
  const choices = results || [];
  const target = eligible.find(nodeId => choices.filter(row => row.manual_node_id === nodeId).length === 2);
  if (!target) return lesson;
  const questionIds = choices.filter(row => row.manual_node_id === target).map(row => row.q_id);
  const previous = lesson.phaseBindings?.acceptance || {};
  const priorQuestions = list(previous.questionIds).length ? previous.questionIds : list(lesson.phaseQuestions)
    .filter(row => row.phase === 'acceptance').map(row => row.qId);
  const newTopics = topics.some(topic => topic.nodeId === target) ? topics.map(topic => topic.nodeId === target
    ? { ...topic, acceptanceQuestionIds: questionIds } : topic) : topics.concat({ nodeId: target, acceptanceQuestionIds: questionIds });
  return { ...lesson, topics: newTopics, phaseBindings: { ...lesson.phaseBindings,
    acceptance: { ...previous, questionIds: [...new Set(priorQuestions.concat(questionIds))] } },
  phaseQuestions: list(lesson.phaseQuestions).concat(questionIds.map(qId => ({ phase: 'acceptance', nodeId: target, qId }))) };
}

async function readCards(db, subjectKey) {
  const { results } = await db.prepare(`SELECT kb_id,node_id,category,title,plain_definition,textbook_ref,
      formula_or_template,trap_comparison,svg_diagram
    FROM knowledge_base WHERE subject_key=? ORDER BY node_id,kb_id LIMIT 250`).bind(subjectKey).all();
  const cards = new Map();
  for (const row of results || []) {
    if (cards.has(row.node_id)) continue;
    cards.set(row.node_id, { id: row.kb_id, nodeId: row.node_id, category: row.category, title: row.title,
      definition: row.plain_definition, textbookRef: row.textbook_ref, formulaOrTemplate: row.formula_or_template,
      traps: list(parsed(row.trap_comparison, [])).filter(item => item?.correct && item.trap), diagramSvg: row.svg_diagram });
  }
  return cards;
}

function orderedQuestions(rows, preferredNodes, cards) {
  return rows.slice().sort((a, b) => Number(preferredNodes.has(b.manual_node_id)) - Number(preferredNodes.has(a.manual_node_id))
    || Number(cards.has(b.manual_node_id)) - Number(cards.has(a.manual_node_id))
    || Number(a.is_variant) - Number(b.is_variant)).map(toQuestion);
}

function knowledgeFor(question, cards, chapterCards) {
  const exact = cards.get(question.manualNodeId);
  if (exact) return { knowledgeCard: exact, knowledgeCardMatch: 'exact' };
  const chapter = findManualNodeById(question.manualNodeId)?.chapterId;
  const related = chapterCards.get(chapter);
  return { knowledgeCard: related || null, knowledgeCardMatch: related ? 'chapter' : 'none' };
}

function fallbackAcceptanceBinding(senior, nodes, lesson) {
  const revisit = new Set(list(lesson.topics).filter(topic => topic.revisit).map(topic => topic.nodeId));
  for (const nodeId of nodes) {
    if (revisit.has(nodeId)) continue;
    const matching = senior.filter(question => question.manualNodeId === nodeId);
    if (matching.length < 2) continue;
    // Reserve the first question for guided teaching when the node has enough items.
    const reserved = matching.length >= 3 ? matching.slice(1, 3) : matching;
    return { nodeId, questionIds: reserved.map(item => item.qId), sourceNodeIds: reserved.map(item => item.manualNodeId) };
  }
  return null;
}

const lessonTeaching = Object.freeze({
  cn: '读题确认题型，圈原文证据，逐句直译或按“角度—文本—作用”分点写出采分词。',
  math: '先读条件和目标，画图或列式，再按“识别—变形—验算”写步骤。初中数学唤醒题沿用实战型 4+2 解析与过程图。',
  en: '逐句划出主干和修饰语，先直译关键句，再从上下文定位选项依据与易混词。',
  hist: '先标时间和空间，再把材料词转写成教材术语，按背景、措施和影响拆分采分点。',
  geo: '先读图例、单位和范围，再写要素传导链，按题意区分自然与社会经济条件。',
  politics: '圈定题目要求的主体和模块，用教材观点连接材料证据，逐条核对采分词。'
});

/** Read-only selection usable before the plan writes its first two-hour lesson. */
export async function buildArtLesson1KickoffPlan(db, { subjectKey, lesson = {} } = {}) {
  requireSubject(subjectKey);
  const nodes = new Set(list(lesson.nodeIds).length ? lesson.nodeIds : list(lesson.topics).map(topic => topic.nodeId));
  const [rows, cards, existingQuestions, bridgeRows] = await Promise.all([
    readFoundation(db, subjectKey), readCards(db, subjectKey), readAcceptance(db, subjectKey, lesson),
    subjectKey === 'math' ? readJuniorMathBridge(db,nodes,lesson) : []
  ]);
  const junior = [...bridgeRows.map(toQuestion), ...rows.filter(row => row.foundation_track === 'junior_prerequisite').map(toQuestion)];
  const senior = orderedQuestions(rows.filter(row => row.foundation_track === 'senior_foundation'), nodes, cards);
  const chapterCards = new Map();
  for (const [nodeId, card] of cards) {
    const chapter = findManualNodeById(nodeId)?.chapterId;
    if (chapter && !chapterCards.has(chapter)) chapterCards.set(chapter,card);
  }
  const saved = savedAcceptanceBinding(lesson, existingQuestions, subjectKey);
  const proposed = saved || fallbackAcceptanceBinding(senior, nodes, lesson);
  const acceptanceBank = new Map([...senior, ...existingQuestions].map(question => [question.qId, question]));
  const availability = new Set(proposed?.questionIds || []);
  const take = (pool, count) => {
    const selected = [];
    for (const question of pool) {
      if (availability.has(question.qId)) continue;
      availability.add(question.qId);
      selected.push(question);
      if (selected.length === count) break;
    }
    return selected;
  };
  const availableMothers = senior.filter(question => !question.isVariant).map(question => ({ question,
    ...knowledgeFor(question,cards,chapterCards) }));
  const matchOrder = { exact: 0, chapter: 1, none: 2 };
  const orderedMothers = availableMothers.sort((a,b) => matchOrder[a.knowledgeCardMatch] - matchOrder[b.knowledgeCardMatch]);
  const uniqueCards = new Set();
  const uniqueCardQuestions = orderedMothers.filter(item => {
    const cardId = item.knowledgeCard?.id;
    if (!cardId || availability.has(item.question.qId) || uniqueCards.has(cardId)) return false;
    uniqueCards.add(cardId);
    return true;
  }).map(item => item.question);
  const motherIds = take([...uniqueCardQuestions,...orderedMothers.map(item => item.question)], 3).map(item => item.qId);
  const motherIndex = new Map(orderedMothers.map(item => [item.question.qId,item]));
  const mothers = motherIds.map(id => motherIndex.get(id));
  const warmup = take([...junior, ...senior], 5);
  const homeworkQuestions = take(senior, 2);
  const acceptance = (proposed?.questionIds || []).map(qId => acceptanceBank.get(qId));
  return {
    type: ART_LESSON1_KICKOFF_TYPE, date: lesson.date || null, lessonId: lesson.lessonId || '', subjectKey,
    minutes: 120, segments: SEGMENTS, teachingMethod: lessonTeaching[subjectKey],
    warmup: { questions: warmup, passCorrect: 4, requiredCount: 5,
      action: '闭卷快测并当场订正。5 题中独立答对 4 题即达标，未达标先补答错的前置要点，再做一道迭代小题。' },
    mothers,
    acceptance: { questions: acceptance, nodeId: proposed?.nodeId || '', canRecord: Boolean(saved),
      thresholds: { yellow: 80, green: 90 }, requiredCount: 2 },
    acceptanceBinding: proposed,
    homework: { minutes: 25, questions: homeworkQuestions, tasks: [
      { minutes: 5, title: '闭卷复述', deliverable: '写出 2 条本课公式、定义或采分句及其适用条件。' },
      { minutes: 15, title: '独立巩固', deliverable: '完成已列 2 道同科题，标明易错步骤并保留原答。' },
      { minutes: 5, title: '错因与次日复测', deliverable: '记录 1 个真实卡点或最不确定步骤，写下次日复测的题号或主题。' }
    ] },
    gaps: { warmup: 5 - warmup.length, mothers: 3 - mothers.length,
      motherCards: mothers.length - new Set(mothers.map(item => item.knowledgeCard?.id).filter(Boolean)).size,
      acceptance: 2 - acceptance.length, homework: 2 - homeworkQuestions.length }
  };
}

export function readArtFirstLesson(db, studentId, subjectKey) {
  return db.prepare(`SELECT l.* FROM user_lesson_plans l JOIN user_subject_plans p
    ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject AND p.stage=l.stage
    WHERE l.user_id=? AND l.stage='senior' AND l.subject=? AND l.status<>'cancelled'
    ORDER BY l.lesson_number,l.lesson_date,l.lesson_id LIMIT 1`).bind(studentId, subjectKey).first();
}

export async function listArtLesson1KickoffOptions(db, actor) {
  if (!['admin', 'teacher'].includes(actor?.role)) {
    fail(403, 'kickoff_access_denied', '请登录教务管理员或授课老师账号。');
  }
  const scopedTeacher = actor.role === 'teacher' && actor.sessionAccount;
  const assignedIds = actor.role === 'teacher' && !scopedTeacher
    ? (await listRoleStudents(db, actor, 'teacher')).map(student => student.studentId)
    : null;
  const { results } = await db.prepare(`WITH first_lessons AS (
    SELECT l.lesson_id,l.user_id,l.subject,l.lesson_date,s.display_alias, ROW_NUMBER() OVER (
      PARTITION BY l.user_id,l.subject ORDER BY l.lesson_number,l.lesson_date,l.lesson_id
    ) AS lesson_rank
    FROM user_lesson_plans l JOIN user_subject_plans p
      ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject AND p.stage=l.stage
    JOIN student_profiles s ON s.student_id=l.user_id
    JOIN users u ON u.student_id=s.student_id
    LEFT JOIN rbac_accounts learner ON learner.student_id=s.student_id
    WHERE l.stage='senior' AND l.status<>'cancelled' AND ${NORMALIZED_SCENE_SQL}='art_full'
      AND COALESCE(learner.active,1)=1 AND l.subject IN (SELECT value FROM json_each(?))
      ${assignedIds ? 'AND l.user_id IN (SELECT value FROM json_each(?))' : ''}
      ${scopedTeacher ? `AND ${teacherAssignmentExistsSql('l.user_id', 'l.subject')}` : ''}
  ) SELECT lesson_id,user_id,subject,lesson_date,display_alias FROM first_lessons WHERE lesson_rank=1
    ORDER BY display_alias,user_id,lesson_date,subject`)
    .bind(JSON.stringify([...SUBJECTS]), ...(assignedIds ? [JSON.stringify(assignedIds)] : []),
      ...(scopedTeacher ? [actor.accountId] : [])).all();
  return (results || []).map(row => ({
    studentId: row.user_id, studentAlias: row.display_alias, subjectKey: row.subject,
    subjectLabel: SUBJECT_LABELS[row.subject], lessonId: row.lesson_id, lessonDate: row.lesson_date
  }));
}

export async function buildArtLesson1Kickoff(db, actor, { studentId, subjectKey, lessonId } = {}) {
  const role = actor?.role;
  const id = checkedStudentId(studentId || (role === 'student' ? actor.studentId : ''));
  const scene = await authorize(db, actor, id, subjectKey);
  if (scene.learnerCategory !== 'art_full') fail(403, 'kickoff_scene_required', '首课讲义适用于艺考生全脱产学员。');
  requireSubject(subjectKey);
  if (lessonId && (typeof lessonId !== 'string' || !/^[A-Za-z0-9_:-]{1,128}$/.test(lessonId))) {
    fail(400, 'kickoff_lesson_invalid', '请使用排课表中的首课编号。');
  }
  const [{ results }, lessonRow, stored] = await Promise.all([
    db.prepare(`SELECT plan_id,subject,start_score,target_score,exam_date,plan_json,required_node_ids
      FROM user_subject_plans WHERE user_id=? AND stage='senior'`).bind(id).all(),
    readArtFirstLesson(db, id, subjectKey),
    db.prepare(`SELECT p.display_alias,p.stage,p.workspace_state_json,t.display_name AS teacher_name
      FROM student_profiles p LEFT JOIN rbac_student_links l ON l.student_id=p.student_id
      LEFT JOIN rbac_accounts t ON t.account_id=l.teacher_account_id AND t.active=1 AND t.role='teacher'
      WHERE p.student_id=?`).bind(id).first()
  ]);
  const rows = (results || []).filter(row => SUBJECTS.has(row.subject)
    && (!scene.assignedSubjectKeys || scene.assignedSubjectKeys.includes(row.subject)));
  const selected = rows.find(row => row.subject === subjectKey);
  if (!selected || !lessonRow || selected.plan_id !== lessonRow.plan_id) {
    fail(404, 'kickoff_lesson_not_found', '请为本学员保存该科计划与首课排期后再生成讲义。');
  }
  if (lessonId && lessonRow.lesson_id !== lessonId) fail(404, 'kickoff_lesson_not_found', '请选择本学员当前科目的首课。');
  const meta = parsed(selected.plan_json, {});
  const groupId = meta.groupId || selected.plan_id;
  const grouped = rows.filter(row => (parsed(row.plan_json, {}).groupId || row.plan_id) === groupId);
  const originalLesson = { ...parsed(lessonRow.lesson_json, {}), date: lessonRow.lesson_date, lessonId: lessonRow.lesson_id };
  const [plan, { progress }, previous] = await Promise.all([
    withKickoffAcceptance(db, subjectKey, originalLesson).then(lesson => buildArtLesson1KickoffPlan(db, { subjectKey, lesson })),
    loadReportProgress(db, id, 'art_culture', 'full_time', stored, rows.map(row => row.subject)),
    getTeacherLessonOutcomes(db, id, lessonRow.lesson_id)
  ]);
  if (role === 'teacher') await requireRoleStudent(db, actor, id, 'teacher', subjectKey);
  const strategic = new Set(grouped.flatMap(row => list(parsed(row.plan_json, {}).strategicSkipNodeIds)));
  const subjectsInPlan = new Set(grouped.map(row => row.subject));
  const activeReds = progress.filter(row => subjectsInPlan.has(row.subjectKey) && row.after === 'red'
    && !row.strategicLocked && !strategic.has(row.nodeId));
  const redNodes = activeReds.filter(row => row.subjectKey === subjectKey).map(row => ({ nodeId: row.nodeId, title: row.title }));
  const scoreRows = grouped.map(row => ({ subjectKey: row.subject, subjectLabel: SUBJECT_LABELS[row.subject],
    startScore: round(row.start_score), targetScore: round(row.target_score), maxScore: SUBJECT_MAX_SCORES[row.subject] }));
  const allSubjects = scoreRows.length === SUBJECTS.size;
  const lockedTarget = scene.lockedTargetScore;
  const slots = list(meta.subjectPlan?.questionSlots).filter(slot => slot.use === 'locked_gray'
    || (slot.difficulty === '压轴难题' && round(slot.plannedScore) < round(slot.fullScore))).map(slot => ({
    slotId: slot.slotId, label: slot.paperQuestionTitle || slot.title,
    subLabel: slot.paperQuestionTitle ? slot.subLabel : '', fullScore: round(slot.fullScore), plannedScore: round(slot.plannedScore)
  }));
  const showAnswers = role !== 'student';
  const prior = previous[plan.acceptance.nodeId];
  const sameAssessment = plan.acceptance.canRecord && list(prior?.questions).length === 2
    && plan.acceptanceBinding.questionIds.every(id => prior.questions.some(question => question.qId === id));
  return {
    ...plan, studentId: id, displayName: stored?.display_alias || scene.studentAlias || '学员',
    stage: 'art_culture', subjectLabel: SUBJECT_LABELS[subjectKey], generatedAt: shanghaiDate(),
    title: `艺考生第 1 节 2h 面授开班破冰与定级攻坚讲义 · ${SUBJECT_LABELS[subjectKey]}`, edition: showAnswers ? 'teacher' : 'student',
    teacherName: (role === 'teacher' ? actor.displayName : '') || stored?.teacher_name || '待安排',
    orientation: {
      examDate: selected.exam_date, scores: scoreRows, scope: allSubjects ? '六科' : `${scoreRows.length} 科已排计划`,
      baselineTotal: allSubjects ? scoreRows.reduce((sum, row) => sum + row.startScore, 0) : null,
      targetTotal: allSubjects ? scoreRows.reduce((sum, row) => sum + row.targetScore, 0) : lockedTarget || null,
      subjectBaseline: round(selected.start_score), subjectTarget: round(selected.target_score), slots,
      redCount: redNodes.length, totalRedCount: activeReds.length, redNodes: redNodes.slice(0, 12)
    },
    warmup: { ...plan.warmup, questions: plan.warmup.questions.map(question => studyQuestion(question, showAnswers)) },
    acceptance: { ...plan.acceptance, questions: plan.acceptance.questions.map(question => studyQuestion(question, showAnswers)),
      result: sameAssessment ? { accuracy: prior.accuracy, nextLight: prior.nextLight, recordedAt: prior.recordedAt } : null },
    homework: { ...plan.homework, questions: plan.homework.questions.map(question => studyQuestion(question, showAnswers)) }
  };
}
