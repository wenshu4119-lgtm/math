import {requireCompletion,usageStatement,validBookingSql} from './src/lesson-fulfilment.mjs';
import {ensureEvidence,evidenceWrite,classroomEvents} from './src/mastery-evidence.mjs';
import { listRoleStudents, requireRoleStudent } from './rbac-account-store.mjs';
import { getDynamicPlanLesson, getDynamicStudyPlan } from './dynamic-plan-store.mjs';
import { enforceSceneScope } from './scene-routing.mjs';
import { buildSceneHandoutDocx, buildScoreLessonHandoutDocx } from './art-docx-exports.mjs';
import { buildSceneHandoutData, buildScoreLessonHandout, getStudentHelpAndDispatches, isNodeStrategicLockedGray, loadReportProgress } from './combat-upgrade-engine.mjs';
import { findManualNodeById, FULL_MANUAL_CATALOG } from './manual-catalog.mjs';
import { readArtFirstLesson, withKickoffAcceptance } from './art-lesson1-kickoff.mjs';
import { correctionSchema, getSavedClosure, syncPractice, loadLessonClosure, readLessonEvidenceVersions, writeLessonClosure } from './teacher-lesson-closure.mjs';
import { classroomLightForRate, getTeacherLessonOutcomes } from './teacher-classroom-store.mjs';

export const teacherLink = (actor, student, subject) => actor.sessionAccount ? `EXISTS(
  SELECT 1 FROM lesson_active_assignments a
  WHERE a.teacher_id=? AND a.student_id=${student} AND a.subject=${subject}
    AND NOT EXISTS (SELECT 1 FROM lesson_reservations r WHERE r.lesson_id=l.lesson_id AND r.teacher_id<>a.teacher_id)
)` : `EXISTS(SELECT 1 FROM rbac_student_links link
  JOIN rbac_accounts teacher ON teacher.account_id=link.teacher_account_id AND teacher.role='teacher' AND teacher.active=1
  LEFT JOIN rbac_accounts learner ON learner.student_id=link.student_id AND learner.role='student'
  WHERE link.student_id=${student} AND link.teacher_account_id=? AND COALESCE(learner.active,1)=1
    AND NOT EXISTS (SELECT 1 FROM lesson_reservations r WHERE r.lesson_id=l.lesson_id AND r.teacher_id<>link.teacher_account_id))`;

// Lesson metadata is separate from the mutable handout text and roster identity.
const slotFields = `slot.teacher_id booked_teacher,staff.display_name booked_name,
  slot.start_minute,slot.end_minute,slot.signature,slot.version booking_version`;
const slotJoin = ` LEFT JOIN lesson_reservations slot ON slot.lesson_id=l.lesson_id
  LEFT JOIN users staff ON staff.id=slot.teacher_id `;
const clock = value => String(Math.floor(value / 60)).padStart(2, '0') + ':' + String(value % 60).padStart(2, '0');
function bookingInfo(row) {
  return row.booked_teacher ? {
    teacherId: row.booked_teacher, teacherName: row.booked_name, signature: row.signature,
    startTime: clock(row.start_minute), endTime: clock(row.end_minute)
  } : {};
}
const stageOf = account => account.lockedStage || account.stage || 'senior';
const bankStage = stage => stage === 'art_culture' ? 'senior' : stage;

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function ensureTeacher(actor) {
  if (actor?.role !== 'teacher' || !actor.accountId) fail(403, 'teacher_role_required', '请以授课老师账号进入此工作台。');
}

function identifier(value, limit = 128) {
  return typeof value === 'string' && value.length <= limit && /^[a-zA-Z0-9_:-]+$/.test(value) ? value : '';
}

function parsed(value) {
  try { return JSON.parse(value); } catch { return null; }
}

function compactLesson(row) {
  const plan = parsed(row.lesson_json);
  return {
    lessonId: row.lesson_id, lessonNumber: row.lesson_number, date: row.lesson_date, status: row.status,
    completedAt: row.completed_at, subjectKey: row.subject, stage: row.stage, studentId: row.user_id,
    ...bookingInfo(row), studentAlias: row.display_alias, topics: (plan?.topics || []).map(item => item.nodeTitle).filter(Boolean)
  };
}

async function listedLessons(db, actor, { studentId, today, limit }) {
  const extra = studentId ? 'AND l.user_id=?' : '';
  const query = `SELECT l.*,s.display_alias,${slotFields} FROM user_lesson_plans l JOIN student_profiles s ON s.student_id=l.user_id` + slotJoin
    + " JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject"
    + " WHERE l.status<>'cancelled' AND " + teacherLink(actor, 'l.user_id', 'l.subject') + ' ' + extra
    + (today ? " AND l.lesson_date=? AND l.status='pending'" : '')
    + " ORDER BY CASE l.status WHEN 'pending' THEN 0 ELSE 1 END,"
    + " CASE WHEN l.status='pending' THEN l.lesson_date END ASC, CASE WHEN l.status='pending' THEN COALESCE(slot.start_minute,1440) END, CASE WHEN l.status='done' THEN l.completed_at END DESC,l.lesson_number,l.lesson_id LIMIT ?";
  const { results } = await db.prepare(query).bind(actor.accountId, ...(studentId ? [studentId] : []), ...(today ? [today] : []), limit).all();
  return (results || []).map(compactLesson);
}

export async function listUnviewedTeacherLessons(db, actor) {
  ensureTeacher(actor);
  const { results = [] } = await db.prepare(`
    SELECT l.lesson_id AS lessonId,l.user_id AS studentId,l.lesson_number AS lessonNumber,
      s.display_alias AS studentAlias,l.updated_at||coalesce(slot.version,'') AS version,COUNT(*) OVER () AS total
    FROM user_lesson_plans l JOIN student_profiles s ON s.student_id=l.user_id
    LEFT JOIN lesson_reservations slot ON slot.lesson_id=l.lesson_id
    JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
    WHERE l.status='pending' AND ${teacherLink(actor, 'l.user_id', 'l.subject')}
      AND NOT EXISTS (
        SELECT 1 FROM teacher_lesson_notice_reads r
        WHERE r.teacher_account_id=? AND r.lesson_id=l.lesson_id AND r.lesson_version=l.updated_at||coalesce(slot.version,'')
      )
    ORDER BY l.lesson_date,l.lesson_number,l.lesson_id LIMIT 20
  `).bind(actor.accountId, actor.accountId).all();
  return results;
}

export async function markTeacherLessonViewed(db, actor, row) {
  ensureTeacher(actor);
  await db.prepare(`INSERT INTO teacher_lesson_notice_reads(teacher_account_id,lesson_id,lesson_version)
    SELECT ?,l.lesson_id,l.updated_at||coalesce(slot.version,'') FROM user_lesson_plans l
    LEFT JOIN lesson_reservations slot ON slot.lesson_id=l.lesson_id
    WHERE l.lesson_id=? AND l.updated_at=? AND slot.version IS ? AND ${teacherLink(actor,'l.user_id','l.subject')}
    ON CONFLICT(teacher_account_id,lesson_id) DO UPDATE SET lesson_version=excluded.lesson_version
    WHERE excluded.lesson_version<>teacher_lesson_notice_reads.lesson_version`)
    .bind(actor.accountId, row.lesson_id, row.updated_at, row.booking_version || null, actor.accountId).run();
}

async function personalSchedule(db,actor,today) {
  // Count the complete week, independently of the limited roster listing.
  const day=new Date(today+'T00:00:00Z');
  day.setUTCDate(day.getUTCDate()-((day.getUTCDay()+6)%7));
  const start=day.toISOString().slice(0,10);
  const link=teacherLink(actor,'l.user_id','l.subject');
  const [stats,next]=await Promise.all([
    db.prepare(`SELECT COUNT(*) planned,SUM(l.status='done') done,
      SUM(l.status='pending' AND slot.lesson_id IS NOT NULL) booked FROM user_lesson_plans l
      ${slotJoin} JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
      WHERE l.lesson_date>=? AND l.lesson_date<date(?,'+7 days') AND l.status IN ('pending','done') AND ${link}`)
      .bind(start,start,actor.accountId).first(),
    db.prepare(`SELECT l.*,s.display_alias,${slotFields} FROM user_lesson_plans l
      JOIN student_profiles s ON s.student_id=l.user_id ${slotJoin}
      JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
      WHERE l.status='pending' AND slot.teacher_id=? AND l.lesson_date>=? AND ${link}
      AND (l.lesson_date>? OR slot.end_minute>CAST(strftime('%H','now','+8 hours') AS INTEGER)*60+CAST(strftime('%M','now','+8 hours') AS INTEGER))
      ORDER BY l.lesson_date,slot.start_minute,l.lesson_id LIMIT 2`)
      .bind(actor.accountId,today,actor.accountId,today).all()
  ]);
  return {start,planned:Number(stats?.planned||0),done:Number(stats?.done||0),booked:Number(stats?.booked||0),
    upcoming:(next.results||[]).map(compactLesson)};
}

export async function loadTeacherRoster(db, actor) {
  ensureTeacher(actor);
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const [students, lessons, todayLessons, schedule] = await Promise.all([
    listRoleStudents(db, actor, 'teacher'),
    listedLessons(db, actor, { limit: 36 }),
    listedLessons(db, actor, { today, limit: 200 }), personalSchedule(db,actor,today)
  ]);
  return { students: students.map(({ studentId, studentAlias, displayAlias, categoryLabel, sceneMode, assignedSubjectKeys }) => ({
    studentId, studentAlias: displayAlias || studentAlias, categoryLabel, sceneMode, assignedSubjectKeys
  })), lessons, todayLessons, schedule };
}

export async function loadTeacherStudent(db, actor, studentId) {
  ensureTeacher(actor);
  const account = await requireRoleStudent(db, actor, studentId, 'teacher');
  const stage = stageOf(account);
  const allowedSubjects = account.assignedSubjectKeys || enforceSceneScope(account, stage).allowedSubjects;
  const plan = await getDynamicStudyPlan(db, { userId: studentId, stage, allowedSubjects, reconcile: false });
  const bySubject = new Map(plan.plans.map(lane => [lane.subject, new Set(lane.strategicSkipNodeIds || [])]));
  const [{ progress }, help, lessons, burstBank] = await Promise.all([
    loadReportProgress(db, studentId, stage, account.sceneMode, null, [...bySubject.keys()]),
    getStudentHelpAndDispatches(db, { studentId, onlyMine: true }),
    listedLessons(db, actor, { studentId, limit: 200 }),
    account.sceneMode === 'weekend_burst' ? db.prepare(`WITH covered AS (
      SELECT subject_key,manual_node_id FROM question_bank WHERE stage=? AND COALESCE(manual_node_id,'')<>''
        AND COALESCE(review_status,'unreviewed') IN ('approved','verified') AND length(trim(stem_text))>=8 AND length(trim(answer_text))>0
      GROUP BY subject_key,manual_node_id
    ) SELECT subject_key,manual_node_id FROM (SELECT *,ROW_NUMBER() OVER (PARTITION BY subject_key ORDER BY manual_node_id) rank FROM covered) WHERE rank<=8`)
      .bind(bankStage(stage)).all() : null
  ]);
  const latest = await requireRoleStudent(db, actor, studentId, 'teacher');
  if (account.assignedSubjectKeys?.some(key => !latest.assignedSubjectKeys.includes(key))) {
    fail(403, 'teacher_assignment_changed', '授课科目已调整，请刷新后查看。');
  }
  const evidence = new Map(progress.map(row => [row.nodeId, row]));
  const subjects = Object.entries(FULL_MANUAL_CATALOG[bankStage(stage)] || {}).filter(([key]) => !allowedSubjects || allowedSubjects.includes(key))
    .map(([key, subject]) => {
      const counts = { red: 0, yellow: 0, green: 0, gray: 0 };
      let deferred = 0;
      const reds = [];
      for (const node of subject.flatNodes) {
        const prior = evidence.get(node.nodeId);
        const locked = bySubject.has(key) ? bySubject.get(key).has(node.nodeId) : prior?.strategicLocked || isNodeStrategicLockedGray(node, account.targetScoreTier);
        if (locked) { deferred++; continue; }
        const light = ['red','yellow','green'].includes(prior?.after) ? prior.after : 'gray';
        counts[light]++;
        if (light === 'red') reds.push({ nodeId: node.nodeId, title: node.title, chapterTitle: node.chapterTitle, redSince: prior?.redSince });
      }
      const burstOptions = (burstBank?.results || []).flatMap(row => {
        if (row.subject_key !== key) return [];
        const node = findManualNodeById(row.manual_node_id);
        if (!node || node.stage !== bankStage(stage) || node.subjectKey !== key) return [];
        return [{ nodeId:node.nodeId, title:node.title, chapterTitle:node.chapterTitle }];
      });
      return { key, label: subject.label, counts, deferred, redNodes: reds.slice(0, 40), burstOptions };
    });
  const date = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  const latestLesson = await db.prepare("SELECT l.*,p.revision AS plan_revision FROM user_lesson_plans l JOIN user_subject_plans p ON "
    + "p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject WHERE l.user_id=? AND l.minutes=120 "
    + "AND l.status<>'cancelled' AND " + teacherLink(actor, 'l.user_id', 'l.subject')
    + " ORDER BY CASE WHEN l.lesson_date<=? THEN 0 ELSE 1 END, CASE WHEN l.lesson_date<=? THEN l.lesson_date END DESC,"
    + " CASE WHEN l.lesson_date>? THEN l.lesson_date END ASC, l.lesson_number DESC,l.lesson_id LIMIT 1")
    .bind(studentId, actor.accountId, date, date, date).first();
  let closeLights = null;
  if (latestLesson) {
    const lesson = parsed(latestLesson.lesson_json) || {};
    const versions = await readLessonEvidenceVersions(db, latestLesson, coveredNodes(lesson));
    closeLights = await loadLessonClosure(db, studentId, latestLesson, lesson, lessonLightEvidence(progress, versions),
      bySubject.get(latestLesson.subject) || new Set(), versions, latestLesson.plan_revision);
  }
  return { closeLights, student: { studentId, studentAlias: account.displayAlias || account.studentAlias, categoryLabel: account.categoryLabel,
    sceneMode: account.sceneMode, stage }, subjects, lessons, requests: help.requests.filter(row => row.needTeacher
      && findManualNodeById(row.nodeId)?.stage === bankStage(stage) && (!allowedSubjects || allowedSubjects.includes(row.subjectKey))) };
}

async function teacherLessonScope(db, actor, studentId, lessonId) {
  ensureTeacher(actor);
  const student = await requireRoleStudent(db, actor, studentId, 'teacher');
  if (!identifier(lessonId)) fail(400, 'lesson_required', '请选择排课表中的课次。');
  const result = await db.prepare(`SELECT l.*,${slotFields} FROM user_lesson_plans l ${slotJoin}
    INNER JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
    WHERE l.lesson_id=? AND l.user_id=? AND l.status<>'cancelled'`)
    .bind(lessonId, studentId).first();
  if (!result) fail(404, 'lesson_not_found', '未找到该学员当前排课表中的课次。');
  if (result.booked_teacher && result.booked_teacher !== actor.accountId) {
    fail(403, 'lesson_teacher_changed', '此课次已预约其他教师，请刷新课表。');
  }
  await requireRoleStudent(db, actor, studentId, 'teacher', result.subject);
  const scope = enforceSceneScope(student, result.stage, result.subject, { oneSubject: true });
  const { lesson, row } = await getDynamicPlanLesson(db, {
    userId: studentId, stage: scope.stage, subject: result.subject, allowedSubjects: student.assignedSubjectKeys || scope.allowedSubjects,
    planId: result.plan_id, lessonId
  });
  return { student, lesson: { ...lesson, ...bookingInfo(result) },
    row: { ...row, booking_version: result.booking_version }, stage: scope.stage };
}

const coveredNodes = lesson => lesson.nodeIds || (lesson.topics || []).map(item => item.nodeId);

function lessonLightEvidence(progress, versions) {
  const evidence = new Map(progress.map(item => [item.nodeId, item]));
  const millis = time => Date.parse(String(time || '').replace(' ', 'T') + (String(time || '').includes(' ') ? 'Z' : '')) || 0;
  for (const item of versions.values()) {
    if (!['red','yellow','green'].includes(item.manual_light)) continue;
    const previous = evidence.get(item.node_id);
    if (previous && (previous.strategicLocked || millis(previous.transitionAt) >= millis(item.manual_updated))) continue;
    evidence.set(item.node_id, { nodeId: item.node_id, after: item.manual_light, transitionAt: item.manual_updated });
  }
  return [...evidence.values()];
}

export async function readTeacherLessonClosure(db, scoped) {
  const { row, lesson, student, stage } = scoped;
  const studentId = row.user_id;
  const plan = await getDynamicStudyPlan(db, { userId: studentId, stage, subject: row.subject,
    allowedSubjects: student.assignedSubjectKeys || enforceSceneScope(student, stage).allowedSubjects, reconcile: false });
  const lane = plan.plans.find(item => item.subject === row.subject);
  const versions = await readLessonEvidenceVersions(db, row, coveredNodes(lesson));
  const { progress } = await loadReportProgress(db, studentId, stage, student.sceneMode, null, lane ? [row.subject] : []);
  return loadLessonClosure(db, studentId, row, lesson, lessonLightEvidence(progress, versions),
    new Set(lane?.strategicSkipNodeIds || []), versions, lane?.revision ?? 0);
}

export async function closeTeacherLessonLights(db, actor, input, reader) {
  const scoped = await teacherLessonScope(db, actor, input.studentId, input.lessonId);
  const panel = await readTeacherLessonClosure(db, scoped);
  await requireRoleStudent(db, actor, input.studentId, 'teacher', scoped.row.subject);
  const usage=await requireCompletion(db,scoped.row,{reader,expectedVersion:input.bookingVersion,confirmed:input.confirmUsage===true,teacherId:actor.accountId});
  return writeLessonClosure(db, { row: scoped.row, actor, panel, input, usage, guard: teacherLink(actor, 'l.user_id', 'l.subject') });
}

export async function buildTeacherLesson(db, actor, studentId, lessonId) {
  const scoped = await teacherLessonScope(db, actor, studentId, lessonId);
  const subjectKey = scoped.lesson.subjectKey;
  const first = scoped.student.learnerCategory === 'art_full' ? await readArtFirstLesson(db, studentId, subjectKey) : null;
  if (first?.lesson_id === lessonId) scoped.lesson = await withKickoffAcceptance(db, subjectKey, scoped.lesson);
  const handout = await buildScoreLessonHandout(db, { studentId, displayName: scoped.student.displayAlias || scoped.student.studentAlias,
    teacherName: scoped.lesson.signature || scoped.lesson.teacherName || actor.displayName,
    stage: scoped.stage, subjectKey: scoped.lesson.subjectKey, lesson: scoped.lesson, edition: 'teacher' });
  await requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  const current = await db.prepare(`SELECT 1 FROM user_lesson_plans l
    LEFT JOIN lesson_reservations slot ON slot.lesson_id=l.lesson_id
    WHERE l.lesson_id=? AND l.status<>'cancelled' AND slot.version IS ?
      AND ${teacherLink(actor, 'l.user_id', 'l.subject')}`)
    .bind(lessonId, scoped.row.booking_version || null, actor.accountId).first();
  if (!current) fail(409, 'lesson_teacher_changed', '排课或授课权限已变化，请刷新课表。');
  return { ...scoped, handout, artKickoff: first?.lesson_id === lessonId };
}

export async function teacherLessonWord(db, actor, studentId, lessonId) {
  const { handout, lesson, stage, row } = await buildTeacherLesson(db, actor, studentId, lessonId);
  return { ...buildScoreLessonHandoutDocx({ handout }), subjectKey: lesson.subjectKey, stage, row };
}

export async function teacherBurstWord(db, actor, studentId, subjectKey, nodeIds) {
  ensureTeacher(actor);
  const account = await requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  if (account.sceneMode !== 'weekend_burst') fail(422, 'burst_scene_required', '此学员当前使用面授课次讲义。');
  const stage = stageOf(account);
  if (!subjectKey || !Array.isArray(nodeIds) || nodeIds.length < 1 || nodeIds.length > 10 || nodeIds.some(id => !identifier(id))) {
    fail(400, 'handout_nodes_required', '请选择同科 1 至 10 个考点。');
  }
  const scope = enforceSceneScope(account, stage, subjectKey, { oneSubject: true, nodeIds });
  if (nodeIds.some(id => {
    const node = findManualNodeById(id);
    return !node || node.stage !== scope.bankStage || node.subjectKey !== scope.subjectKey;
  })) fail(422, 'handout_node_scope', '所选考点与该学员的学段或科目不符。');
  const handout = await buildSceneHandoutData(db, { studentId, stage, scene: 'weekend_burst', learnerCategory: account.learnerCategory, subjectKey, nodeIds });
  await requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  return { ...buildSceneHandoutDocx({ handout }), subjectKey, stage };
}

function outcomesFor(unitRows, payload) {
  const eligible = new Map(unitRows.filter(unit => !unit.revisit && unit.acceptanceQuestions.length === 2
    && new Set(unit.acceptanceQuestions.map(question => question.qId)).size === 2).map(unit => [unit.nodeId, unit]));
  if (!Array.isArray(payload) || !payload.length || payload.length > eligible.size) {
    fail(422, 'teacher_acceptance_answers_required', '逐考点填写两道已绑定验收题的得分。');
  }
  const submitted = new Map();
  for (const item of payload) {
    if (!item?.nodeId || !eligible.has(item.nodeId) || submitted.has(item.nodeId) || !Array.isArray(item.questions) || item.questions.length !== 2) {
      fail(422, 'teacher_acceptance_item_invalid', '验收仅适用于本节课已绑定两道真题的考点。');
    }
    const scores = new Map(item.questions.map(question => [question?.qId, question?.score]));
    const unit = eligible.get(item.nodeId);
    const questions = unit.acceptanceQuestions.map(question => {
      const score = scores.get(question.qId);
      if (!Number.isInteger(score) || score < 0 || score > 100) fail(422, 'teacher_acceptance_grade_invalid', '验收题编号应与讲义一致，得分应为 0 至 100 的整数。');
      return { qId: question.qId, sourceNodeId: question.manualNodeId, score,
        status:score===100?'满分':score>=90?'部分得分，考点达标':score>0?'部分得分，需复练':'未掌握' };
    });
    const earned = questions.reduce((sum, question) => sum + question.score, 0);
    const accuracy = earned / questions.length;
    submitted.set(item.nodeId, { nodeId: item.nodeId, nodeTitle: unit.nodeTitle, chapterTitle: unit.chapterTitle,
      accuracy, passed: earned >= 80 * questions.length, nextLight: classroomLightForRate(earned, 100 * questions.length), questions });
  }
  return [...eligible.keys()].filter(id => submitted.has(id)).map(id => submitted.get(id));
}

const batchGuard=` AND (SELECT COUNT(*) FROM teacher_classroom_assessments a WHERE a.lesson_id=l.lesson_id)=?
  AND COALESCE((SELECT version FROM lesson_reservations b WHERE b.lesson_id=l.lesson_id),'')=?
  AND l.lesson_date=? `;

export async function gradeRevision(db,lessonId) {
  return (await db.prepare('SELECT COUNT(*) total FROM teacher_classroom_assessments WHERE lesson_id=?').bind(lessonId).first()).total;
}

export async function recordTeacherAcceptance(db,actor,payload,reader) {
  if(!Object.hasOwn(payload,'records'))return prepareAssessment(db,actor,payload,reader);
  const rows=payload.records;
  if(!Array.isArray(rows)||!rows.length||rows.length>8||
      rows.some(r=>!r||!identifier(r.lessonId)||!identifier(r.studentId)||r.completeLesson||r.confirmCorrection)||
      new Set(rows.map(r=>r.lessonId)).size!==rows.length||new Set(rows.map(r=>r.submissionId)).size!==rows.length){
    fail(422,'batch_invalid','每次选择 1 至 8 节不同的待授课课程。录分不办理消课或更正。');
  }
  const prepared=[];
  for(const row of rows) prepared.push(await prepareAssessment(db,actor,row,reader,true));
  const pending=prepared.filter(item=>item.statements);
  if(pending.length&&pending.length!==rows.length)fail(409,'batch_mixed','部分录分已有回执，请刷新后核对。');
  if(pending.length){
    const statements=pending.flatMap(item=>item.statements);
    // D1 batch rolls back on a statement error. A no-op caused by a stale
    // roster, score, closure or booking must roll back all the other pupils.
    const ids=pending.map(item=>item.assessmentId);
    statements.push(db.prepare(`SELECT CASE WHEN COUNT(*)=? THEN 1 ELSE json('stale batch') END AS committed
      FROM teacher_classroom_assessments WHERE assessment_id IN (${ids.map(()=>'?').join(',')})`).bind(ids.length,...ids));
    try { await db.batch(statements); }
    catch(e) {
      if(/malformed JSON|constraint/i.test(String(e.message)))fail(409,'batch_stale','有课次发生变化，本批未重复写入。请重新打开核对。');
      throw e;
    }
  }
  return {records:prepared.map(({assessmentId,outcomes,recordedAt},i)=>({
    assessmentId,outcomes,recordedAt,lessonId:rows[i].lessonId,studentId:rows[i].studentId
  })),replayed:!pending.length};
}

// The starting light belongs to the lesson, not to a retried submission.
// Exclude it from the request fingerprint because only the server can know it.
function sameAssessment(raw, submitted) {
  return JSON.stringify(JSON.parse(raw).map(({beforeLight,...score})=>score))===submitted;
}

async function prepareAssessment(db, actor, payload, reader, bulk=false) {
  const { studentId, lessonId } = payload;
  const completeLesson = payload.completeLesson === true;
  if (completeLesson && !actor?.sessionAccount) fail(403, 'account_required', '请使用正式授课老师账号办理结课。');
  const clientId = identifier(payload.submissionId, 96);
  if (!clientId || clientId.length < 12) fail(400, 'teacher_submission_id_required', '请刷新工作台后重新提交验收。');
  const { row, student, handout } = await buildTeacherLesson(db, actor, studentId, lessonId);
  const outcomes = outcomesFor(handout.units, payload.outcomes);
  const body = JSON.stringify(outcomes);
  const closed=await getSavedClosure(db,studentId,lessonId);
  const correction=String(payload.correctionReason || '').trim();
  const already=await db.prepare('SELECT * FROM teacher_classroom_assessments WHERE teacher_account_id=? AND client_submission_id=?')
    .bind(actor.accountId,clientId).first();
  if (already) {
    if (already.lesson_id!==lessonId || already.student_id!==studentId || !sameAssessment(already.outcomes_json,body))
      fail(409,'teacher_acceptance_conflict','提交编号已用于其他成绩。');
    if (completeLesson && row.status!=='done') fail(409,'teacher_lesson_conflict','原提交未办理结课。');
    return {assessmentId:already.assessment_id,outcomes:JSON.parse(already.outcomes_json),recordedAt:already.recorded_at,...(completeLesson?
      {lesson:{lessonId,status:'done',completedAt:row.completed_at}}:{})};
  }
  const adjusting=!!closed || row.status==='done';
  if(bulk && (adjusting || !Number.isInteger(payload.revision) || payload.revision<0 ||
      (row.booking_version||'')!==payload.bookingVersion || row.lesson_date!==payload.date)) {
    fail(409,'class_changed','课程、预约或成绩已更新，请重新核对这组课次。已结课请单独办理更正。');
  }
  const usage=completeLesson ? await requireCompletion(db,row,{reader,expectedVersion:payload.bookingVersion,
    confirmed:payload.confirmUsage===true,teacherId:actor.accountId}) : null;
  if (adjusting && (!correction || correction.length>240 || payload.confirmCorrection!==true))
    fail(409,'correction_required','该课已结课。请确认更正并填写更正原因，原记录将保留。');
  if (adjusting && payload.closureVersion && payload.closureVersion!==closed?.recorded_at)
    fail(409,'correction_stale','已有更正，请刷新本课。');
  const [graded,versions,{progress}]=await Promise.all([
    getTeacherLessonOutcomes(db,studentId,lessonId),
    readLessonEvidenceVersions(db,row,outcomes.map(item=>item.nodeId)),
    loadReportProgress(db,studentId,row.stage,student.sceneMode,null,[row.subject])
  ]);
  const initial=new Map(lessonLightEvidence(progress,versions).map(item=>[item.nodeId,item.after]));
  for(const outcome of outcomes)outcome.beforeLight=graded[outcome.nodeId]?.beforeLight||initial.get(outcome.nodeId)||'gray';
  const stored=JSON.stringify(outcomes);
  const previous=closed ? JSON.parse(closed.outcomes_json).map(node=>{
    const prior=graded[node.nodeId];
    return prior?{...prior,...node,questions:prior.questions}:node;
  }) : adjusting ? Object.values(graded) : [];
  const corrected=new Map(previous.map(node=>[node.nodeId,node]));
  for (const outcome of outcomes) {
    const prior=corrected.get(outcome.nodeId);
    corrected.set(outcome.nodeId,{...prior,...outcome,beforeLight:prior?.beforeLight || outcome.beforeLight});
  }
  const comment=String(payload.comment || closed?.comment || '').trim();
  if (comment.length>240) fail(422,'comment_too_long','课后简评不超过 240 字。');
  if (adjusting) await db.prepare(correctionSchema).run();
  const assessmentId = 'ta_' + crypto.randomUUID().replace(/-/g, '');
  const now = new Date().toISOString();
  const events = "SELECT assessment_id,student_id,teacher_account_id,stage,subject_key,recorded_at,outcomes_json FROM teacher_classroom_assessments WHERE assessment_id=?";
  const statements = [
    db.prepare("INSERT INTO teacher_classroom_assessments(assessment_id,teacher_account_id,student_id,lesson_id,stage,subject_key,client_submission_id,outcomes_json,recorded_at) SELECT ?,?,l.user_id,l.lesson_id,l.stage,l.subject,?,?,? FROM user_lesson_plans l INNER JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject WHERE l.lesson_id=? AND l.user_id=? AND l.status=? AND l.lesson_json=? AND (? IS NULL OR "+validBookingSql+") AND " + teacherLink(actor, 'l.user_id', 'l.subject') + " AND COALESCE((SELECT recorded_at FROM teacher_lesson_closures WHERE lesson_id=l.lesson_id),'')=? " + (bulk?batchGuard:"") + " ON CONFLICT(teacher_account_id,client_submission_id) DO NOTHING")
      .bind(assessmentId, actor.accountId, clientId, stored, now, row.lesson_id, studentId, row.status, row.lesson_json,usage?.version || null,usage?.version || null,actor.accountId, closed?.recorded_at || '',...(bulk?[payload.revision,payload.bookingVersion,payload.date]:[])),
    db.prepare("WITH events AS ("+events+") INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,need_teacher,is_passed,teacher_note,last_diagnosed_at,updated_at) "
      +"SELECT e.assessment_id||':'||(j.value->>'$.nodeId'),e.student_id,j.value->>'$.nodeId',j.value->>'$.nextLight',CASE WHEN j.value->>'$.passed'=1 THEN 0 ELSE 1 END,CASE WHEN j.value->>'$.nextLight'='green' THEN 1 ELSE 0 END,NULL,e.recorded_at,e.recorded_at FROM events e,json_each(e.outcomes_json) j WHERE 1 "
      +"ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,need_teacher=excluded.need_teacher,is_passed=excluded.is_passed,teacher_note=CASE WHEN excluded.need_teacher=0 THEN NULL ELSE student_manual_progress.teacher_note END,last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at").bind(assessmentId),
    db.prepare("WITH events AS ("+events+") INSERT INTO teacher_help_requests(request_id,student_id,student_name,study_mode,subject_key,node_id,node_title,chapter_title,need_teacher,status,last_accuracy,updated_at) "
      +"SELECT e.assessment_id||':'||(j.value->>'$.nodeId'),e.student_id,?,?,e.subject_key,j.value->>'$.nodeId',j.value->>'$.nodeTitle',j.value->>'$.chapterTitle',CASE WHEN j.value->>'$.passed'=1 THEN 0 ELSE 1 END,CASE WHEN j.value->>'$.passed'=1 THEN 'passed' ELSE 'second_review' END,j.value->>'$.accuracy',datetime(e.recorded_at) FROM events e,json_each(e.outcomes_json) j WHERE 1 "
      +"ON CONFLICT(student_id,node_id) DO UPDATE SET need_teacher=excluded.need_teacher,status=excluded.status,last_accuracy=excluded.last_accuracy,updated_at=excluded.updated_at")
      .bind(assessmentId, student.displayAlias || student.studentAlias || '学员', student.studyMode === 'full_time' ? 'full_time' : 'part_time'),
    db.prepare("WITH events AS ("+events+"), nodes AS (SELECT e.student_id,e.recorded_at,j.value result FROM events e,json_each(e.outcomes_json) j) UPDATE art_node_light_table AS light SET current_light=nodes.result->>'$.nextLight',need_teacher=CASE WHEN nodes.result->>'$.passed'=1 THEN 0 ELSE 1 END, "
      +" teacher_note=CASE WHEN nodes.result->>'$.passed'=1 THEN NULL ELSE light.teacher_note END, review_queue_status=CASE WHEN nodes.result->>'$.passed'=1 THEN 'cleared' ELSE 'second_review' END,variant_passed=nodes.result->>'$.passed', "
      +" cleared_at=CASE WHEN nodes.result->>'$.nextLight'='green' THEN date(nodes.recorded_at) ELSE light.cleared_at END,updated_at=nodes.recorded_at FROM nodes WHERE light.node_id=nodes.result->>'$.nodeId' AND light.profile_id IN (SELECT profile_id FROM art_student_profiles WHERE student_id=nodes.student_id AND is_demo=0)").bind(assessmentId),
    db.prepare("WITH events AS ("+events+") INSERT INTO user_question_logs(id,user_id,question_id,node_id,stage,subject,practice_mode,is_correct,created_at,submission_id,grading_method) "
      +"SELECT e.assessment_id||':'||(q.value->>'$.qId'),e.student_id,q.value->>'$.qId',q.value->>'$.sourceNodeId',e.stage,e.subject_key,'offline_fill',CASE WHEN q.value->>'$.score'>=90 THEN 1 ELSE 0 END,e.recorded_at,e.assessment_id,'teacher_classroom' FROM events e,json_each(e.outcomes_json) j,json_each(j.value,'$.questions') q WHERE 1 "
      +"ON CONFLICT(user_id,submission_id,question_id) DO NOTHING").bind(assessmentId)
  ];
  await ensureEvidence(db);
  statements.push(evidenceWrite(db,studentId,classroomEvents(actor.accountId,assessmentId,row,outcomes,now),{
    sql:`EXISTS(${events})`,args:[assessmentId]}));
  const taskSource = 'SELECT assessment_id AS closure_id,student_id,subject_key,stage,recorded_at,outcomes_json FROM teacher_classroom_assessments WHERE assessment_id=?';
  statements.push(...syncPractice(db,taskSource,assessmentId,now));
  if (adjusting) statements.push(
    db.prepare(`INSERT INTO lesson_grade_corrections (id,student_id,teacher_id,lesson_id,reason,before_json,after_json,recorded_at)
      SELECT ?,?,?,?,?,?,?,? WHERE EXISTS(${events})`).bind(assessmentId,studentId,actor.accountId,lessonId,correction,
        JSON.stringify({nodes:previous,comment:closed?.comment || ''}),JSON.stringify({nodes:[...corrected.values()],comment}),now,assessmentId));
  if (completeLesson || adjusting) statements.push(
    db.prepare(`INSERT INTO teacher_lesson_closures(closure_id,student_id,lesson_id,teacher_account_id,stage,subject_key,comment,outcomes_json,recorded_at)
      SELECT ?,student_id,?,teacher_account_id,stage,subject_key,?,?,recorded_at FROM teacher_classroom_assessments WHERE assessment_id=?
      ON CONFLICT(lesson_id) DO UPDATE SET outcomes_json=excluded.outcomes_json,recorded_at=excluded.recorded_at,
        teacher_account_id=excluded.teacher_account_id,comment=excluded.comment`)
      .bind(assessmentId,lessonId,comment,JSON.stringify([...corrected.values()]),assessmentId));
  if (usage) statements.push(
    db.prepare(`UPDATE user_lesson_plans SET status='done',completed_at=?,completed_by='teacher',updated_at=?
      WHERE lesson_id=? AND user_id=? AND status='pending'
        AND EXISTS(SELECT 1 FROM teacher_classroom_assessments WHERE assessment_id=?)`)
      .bind(now, now, lessonId, studentId, assessmentId),
    db.prepare('UPDATE user_subject_plans SET revision=revision+1,write_token=?,updated_at=? WHERE plan_id=? AND user_id=? AND changes()=1')
      .bind(crypto.randomUUID(), now, row.plan_id, studentId)
  );
  if (usage) statements.push(usageStatement(db,usage,actor.accountId,now));
  if(bulk) return {statements,assessmentId,outcomes,recordedAt:now};
  const written = await db.batch(statements);
  const completion = async () => {
    if (!completeLesson) return {};
    const completedAt = usage && Number(written.at(-3)?.meta?.changes) > 0 ? now :
      (await teacherLessonScope(db, actor, studentId, lessonId)).row.completed_at;
    if (!completedAt) fail(409, 'teacher_lesson_conflict', '排课或验收记录已变化，请刷新此课次后重试。');
    return { lesson: { lessonId, status: 'done', completedAt } };
  };
  if (Number(written[0]?.meta?.changes) > 0) return { assessmentId, outcomes, recordedAt: now, ...await completion() };
  await requireRoleStudent(db, actor, studentId, 'teacher', row.subject);
  const existing = await db.prepare('SELECT * FROM teacher_classroom_assessments WHERE teacher_account_id=? AND client_submission_id=?')
    .bind(actor.accountId, clientId).first();
  if (existing?.lesson_id === lessonId && existing.student_id === studentId && sameAssessment(existing.outcomes_json,body)) {
    return { assessmentId: existing.assessment_id, outcomes:JSON.parse(existing.outcomes_json), recordedAt: existing.recorded_at, ...await completion() };
  }
  fail(409, 'teacher_acceptance_conflict', '排课或验收记录已变化，请刷新此课次后重试。');
}

export async function confirmTeacherLesson(db, actor, studentId, lessonId, input={},reader) {
  const { row } = await teacherLessonScope(db, actor, studentId, lessonId);
  if (row.status==='done') return {lessonId,status:'done',completedAt:row.completed_at};
  const usage=await requireCompletion(db,row,{reader,expectedVersion:input.bookingVersion,confirmed:input.confirmUsage===true,teacherId:actor.accountId});
  const now = new Date().toISOString();
  const written = await db.batch([
    db.prepare("UPDATE user_lesson_plans AS l SET status='done',completed_at=?,completed_by='teacher',updated_at=? WHERE l.lesson_id=? AND l.user_id=? AND l.status='pending' AND "+validBookingSql+" AND " + teacherLink(actor, 'l.user_id', 'l.subject') + ' AND EXISTS(SELECT 1 FROM user_subject_plans p WHERE p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject)')
      .bind(now, now, lessonId, studentId, usage.version, actor.accountId),
    db.prepare("UPDATE user_subject_plans SET revision=revision+1,write_token=?,updated_at=? WHERE plan_id=? AND user_id=? AND changes()=1")
      .bind(crypto.randomUUID(), now, row.plan_id, studentId),
    usageStatement(db,usage,actor.accountId,now)
  ]);
  if (Number(written[0]?.meta?.changes) > 0) return { lessonId, status: 'done', completedAt: now };
  const fresh = await teacherLessonScope(db, actor, studentId, lessonId);
  if (fresh.row.status === 'done') return { lessonId, status: 'done', completedAt: fresh.row.completed_at };
  fail(409, 'teacher_lesson_conflict', '排课已变化，请刷新后重试。');
}

export async function recordTeacherFeedback(db, actor, { studentId, subjectKey, feedback } = {}) {
  ensureTeacher(actor);
  if (!actor.sessionAccount) fail(403, 'account_required', '请使用正式授课老师账号提交反馈。');
  const message = typeof feedback === 'string' ? feedback.trim() : '';
  if (!subjectKey || !message || [...message].length > 2000) {
    fail(400, 'invalid_teacher_feedback', '请选择反馈科目并填写 1 至 2000 个字符。');
  }
  await requireRoleStudent(db, actor, studentId, 'teacher', subjectKey);
  const id = 'feedback_' + crypto.randomUUID().replaceAll('-', '');
  const createdAt = new Date().toISOString();
  const row = await db.prepare(`INSERT INTO teacher_lesson_feedback(id,teacher_id,student_id,subject_key,feedback,created_at)
    SELECT ?,teacher_id,assignment.student_id,subject_key,?,? FROM teacher_student_assignments assignment
    JOIN users teacher ON teacher.id=assignment.teacher_id AND teacher.role='teacher' AND teacher.status='active'
    JOIN users student ON student.id=assignment.student_id AND student.role='student' AND student.status='active'
    WHERE teacher_id=? AND student.student_id=? AND subject_key=? AND assignment.status='active' RETURNING id`)
    .bind(id, message, createdAt, actor.accountId, studentId, subjectKey).first();
  if (!row) fail(403, 'student_not_assigned', '当前账号无权访问此学员或科目。');
  return { ok: true, id, studentId, subjectKey, createdAt };
}
