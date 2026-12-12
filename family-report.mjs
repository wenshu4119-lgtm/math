import {familyWindow,courseWeekSummary} from './src/family-week.mjs';
import {parentGradeDetails,parentGrowth} from './src/stage-growth.mjs';
import {guardLessonAnswers} from './src/lesson-answer-guard.mjs';
import {readEvidence} from './src/mastery-evidence.mjs';
import { isNodeStrategicLockedGray, loadReportProgress } from './combat-upgrade-engine.mjs';
import { DocxDocument, sanitizeDocxFileName } from './docx-builder.mjs';
import { getDynamicStudyPlan } from './dynamic-plan-store.mjs';
import { getPublicCatalogPayload, SUBJECT_ORDER } from './manual-catalog.mjs';
import { buildParentWeeklyGains } from './parent-weekly-gains.mjs';

const DAY = 86400000;
const REPORT_TITLE = '家长学情周报';
const catalog = getPublicCatalogPayload();
const artSubjects = ['cn', 'math', 'en', 'hist', 'geo', 'politics'];

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

function parseObject(value) {
  try { return JSON.parse(value) || {}; } catch { return {}; }
}

function whole(value) {
  return Math.round(Number(value) || 0);
}

function dateAt(clock) {
  const time = typeof clock === 'string'
    ? Date.parse(clock.includes(' ') ? clock.replace(' ', 'T') + 'Z' : clock)
    : Number(clock);
  return Number.isFinite(time) ? new Date(time + 8 * 3600000).toISOString().slice(0, 10) : '';
}

function datePlus(date, days) {
  return new Date(Date.parse(date) + days * DAY).toISOString().slice(0, 10);
}

function weekFor(now) {
  const today = dateAt(now);
  const day = new Date(today).getUTCDay();
  const start = datePlus(today, -((day + 6) % 7));
  return { today, start, end: datePlus(start, 6) };
}

function bankStage(stage) { return stage === 'art_culture' ? 'senior' : stage; }

function subjectsFor(stage, allowedSubjects, lanes) {
  const selected = stage === 'art_culture' ? [...artSubjects, ...lanes.map(lane => lane.subject)] : allowedSubjects;
  return (SUBJECT_ORDER[bankStage(stage)] || []).filter(({ key }) => !selected || selected.includes(key));
}

async function digest(value) {
  const bytes = new TextEncoder().encode(JSON.stringify(value));
  return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', bytes)), byte => byte.toString(16).padStart(2, '0')).join('');
}

async function lessonRows(db, { userId, stage, allowedSubjects }, completedOnly = false) {
  const { results } = await db.prepare(`SELECT l.lesson_id,l.subject,l.lesson_number,l.lesson_date,l.minutes,
      l.lesson_json,l.status,l.completed_at,l.completed_by
    FROM user_lesson_plans l
    WHERE l.user_id=? AND l.stage=?
      AND (? IS NULL OR l.subject IN (SELECT value FROM json_each(?)))
      AND (l.status='done' ${completedOnly ? '' : `OR (l.status='pending' AND EXISTS (
        SELECT 1 FROM user_subject_plans p WHERE p.user_id=l.user_id AND p.plan_id=l.plan_id AND p.subject=l.subject))`})
    ORDER BY l.lesson_date,l.lesson_number,l.lesson_id`)
    .bind(userId, bankStage(stage), allowedSubjects ? JSON.stringify(allowedSubjects) : null,
      allowedSubjects ? JSON.stringify(allowedSubjects) : '[]').all();
  return results.map(row => {
    const lesson = parseObject(row.lesson_json);
    return { id: row.lesson_id, subjectKey: row.subject, number: row.lesson_number, date: row.lesson_date,
      minutes: row.minutes, status: row.status, completedAt: row.completed_at, completedBy: row.completed_by,
      completedDate: dateAt(row.completed_at || ''), nodeIds: Array.isArray(lesson.nodeIds) ? lesson.nodeIds : [],
      topics: Array.isArray(lesson.topics) ? lesson.topics.map(topic => topic.nodeTitle).filter(Boolean) : [] };
  });
}

function dailySummary(week, lanes) {
  const days = Array.from({ length: 7 }, (_, index) => {
    const date = datePlus(week.start, index);
    return [date, { date, planned: 0, completed: 0 }];
  });
  const byDate = new Map(days);
  for (const lane of lanes) {
    const schedule = lane.delivery?.dailySchedule;
    if (schedule) {
      for (const plan of schedule) {
        const day = byDate.get(plan.date);
        if (!day) continue;
        day.planned += (plan.lessonIds || []).length + (plan.practice || []).reduce((count, task) => count + (task.questionIds || []).length, 0)
          + (plan.recitations || []).length + (plan.activities || []).length;
        day.completed += (plan.completedLessonIds || []).length
          + (plan.practice || []).reduce((count, task) => count + (task.completedQuestionIds || []).length, 0)
          + [...(plan.recitations || []), ...(plan.activities || [])].filter(task => task.done).length;
      }
    } else {
      for (const plan of lane.schedule || []) {
        const day = byDate.get(plan.date);
        if (!day) continue;
        day.planned += plan.plannedWorkItems ?? plan.plannedQuestions ?? 0;
        day.completed += plan.completedWorkItems ?? plan.completedQuestions ?? 0;
      }
    }
  }
  return days.map(([, day]) => ({
    ...day, future: day.date > week.today,
    rate: day.planned && day.date <= week.today ? Math.min(100, whole(100 * day.completed / day.planned)) : null
  }));
}

function subjectProgress(stage, subjects, lanes, reportProgress, targetScoreTier) {
  const planBySubject = new Map(lanes.map(lane => [lane.subject, lane]));
  const lights = new Map(reportProgress.map(row => [row.nodeId, row]));
  return subjects.map(subject => {
    const plan = planBySubject.get(subject.key);
    const skipped = new Set(plan?.strategicSkipNodeIds || []);
    const counts = { green: 0, yellow: 0, red: 0, gray: 0 };
    let deferred = 0;
    const nodes = catalog[bankStage(stage)]?.[subject.key]?.chapters?.flatMap(chapter => chapter.items || []) || [];
    for (const node of nodes) {
      const evidence = lights.get(node.nodeId);
      const locked = plan ? skipped.has(node.nodeId) : evidence?.strategicLocked || isNodeStrategicLockedGray(node, targetScoreTier);
      const light = evidence?.after;
      if (locked) deferred++;
      else counts[['green', 'yellow', 'red'].includes(light) ? light : 'gray']++;
    }
    return { key: subject.key, label: subject.short, counts, deferred, effectiveNodes: nodes.length - deferred,
      rate: nodes.length > deferred ? whole(100 * counts.green / (nodes.length - deferred)) : null,
      targetScore: plan ? whole(plan.targetScore) : null };
  });
}

function adjustmentsFor(lanes, labels) {
  return lanes.filter(plan => ['catchup', 'lower'].includes(plan.adjustment?.choice)).map(plan => {
    const item = plan.adjustment;
    return { subjectKey: plan.subject, subject: labels.get(plan.subject), planId: plan.planId, action: item.choice,
      appliedAt: item.appliedAt, before: whole(item.previousTargetScore), after: whole(item.targetScore),
      catchupDays: item.catchupDays || [], deferredNodes: whole(item.deferredNodeCount) };
  });
}

async function acknowledgementsFor(db, { userId, stage }, snapshotEntries) {
  const tokens = snapshotEntries.map(entry => entry.id);
  const { results } = await db.prepare(`SELECT kind,snapshot_id,display_name,recorded_at,recorded_by
    FROM family_report_acknowledgements WHERE user_id=? AND stage=?
    AND snapshot_id IN (SELECT value FROM json_each(?))`).bind(userId, stage, JSON.stringify(tokens)).all();
  return Object.fromEntries(results.map(row => [row.kind, { snapshotId: row.snapshot_id, displayName: row.display_name,
    recordedAt: row.recorded_at, recordedBy: row.recorded_by }]));
}

async function acknowledgementHistory(db, { userId, stage }, snapshotEntries) {
  const tokens = snapshotEntries.map(entry => entry.id);
  const { results } = await db.prepare(`SELECT kind,display_name,recorded_at
    FROM family_report_acknowledgements WHERE user_id=? AND stage=?
    AND snapshot_id NOT IN (SELECT value FROM json_each(?))
    ORDER BY recorded_at DESC LIMIT 6`).bind(userId, stage, JSON.stringify(tokens)).all();
  return results.map(row => ({ kind: row.kind, displayName: row.display_name, recordedAt: row.recorded_at, recordedBy: 'student_account' }));
}

function pendingReplanFor(lanes, labels) {
  return lanes.filter(({ progress }) => progress?.needsAttention).map(plan => ({
    subjectKey: plan.subject, subject: labels.get(plan.subject) || plan.subject,
    planId: plan.planId, revision: plan.revision,
    targetScore: whole(plan.targetScore), forecastScore: whole(plan.progress.forecastScore), overdueDays: whole(plan.progress.overdueDays)
  }));
}

function parentReceipt(row, includeAccount = false) {
  return { kind: row.kind, snapshotId: row.snapshot_id, displayName: row.display_name, recordedBy: 'parent_account',
    ...(includeAccount ? { parentAccountId: row.parent_account_id, ...(row.phase_json ? { phase:parseObject(row.phase_json) } : {}) } : {}),
    ...(row.period_start?{periodStart:row.period_start}:{}),decision: row.decision, recordedAt: row.signed_at };
}

async function weekFeedback(db,userId,start,end,allowed) {
  async function notes(sql,missing) {
    try {return (await db.prepare(sql).bind(userId,start,end).all()).results||[];}
    catch(e) {if(e.message.includes('no such table: '+missing))return [];throw e;}
  }
  const [closed,extra]=await Promise.all([
    notes(`SELECT subject_key,comment,recorded_at FROM teacher_lesson_closures
      WHERE student_id=? AND date(recorded_at,'+8 hours') BETWEEN ? AND ?
      ORDER BY recorded_at DESC,rowid DESC LIMIT 40`,'teacher_lesson_closures'),
    notes(`SELECT f.subject_key,f.feedback comment,f.created_at recorded_at FROM teacher_lesson_feedback f
      JOIN users child ON child.id=f.student_id AND child.role='student'
      WHERE child.student_id=? AND date(f.created_at,'+8 hours') BETWEEN ? AND ?
      ORDER BY f.created_at DESC,f.rowid DESC LIMIT 40`,'teacher_lesson_feedback')
  ]);
  return [...closed,...extra].filter(row=>row.comment&&(!allowed||allowed.includes(row.subject_key)))
    .sort((a,b)=>b.recorded_at.localeCompare(a.recorded_at));
}

async function signatureHistory(db, scope, parentAccountId) {
  const { results } = await db.prepare(`SELECT parent_account_id,kind,snapshot_id,decision,display_name,signed_at,
    json_extract(summary_json,'$.week.start') period_start,CASE WHEN kind='phase' THEN summary_json END phase_json
    FROM parent_report_signatures WHERE student_id=? AND stage=? ${parentAccountId ? 'AND parent_account_id=?' : ''}
    ORDER BY signed_at DESC, snapshot_id DESC LIMIT 60`)
    .bind(scope.userId, scope.stage, ...(parentAccountId ? [parentAccountId] : [])).all();
  return results.map(row => parentReceipt(row, Boolean(parentAccountId)));
}

export async function loadFamilyReport(db, scope, now = Date.now()) {
  const { userId, stage, allowedSubjects, sceneMode, studentAlias, categoryLabel, targetScoreTier } = scope;
  const period=await familyWindow(db,userId,dateAt(now),scope.periodStart);
  const week={start:period.start,end:period.end,today:period.through};
  const [lanes, lessons, evidence,teachingSummary] = await Promise.all([
    getDynamicStudyPlan(db, { userId, stage, allowedSubjects, reconcile: false, now }).then(result => result.plans),
    lessonRows(db, scope),
    scope.viewOnly ? null : readEvidence(db,userId,{stage,allowedSubjects}),
    scope.viewOnly?null:courseWeekSummary(db,period)
  ]);
  const lights = await loadReportProgress(db, userId, stage, sceneMode, null, lanes.map(lane => lane.subject));
  const subjects = subjectsFor(stage, allowedSubjects, lanes)
    .filter(({ key }) => !scope.viewOnly || !allowedSubjects || allowedSubjects.includes(key));
  const labels = new Map(subjects.map(subject => [subject.key, subject.short]));
  const weekLessons = lessons.filter(lesson => lesson.completedDate >= week.start && lesson.completedDate <= week.today)
    .map(lesson => ({ ...lesson, subject: labels.get(lesson.subjectKey) || lesson.subjectKey }));
  const overview = {
    title: REPORT_TITLE, stage, alias: lights.profile?.display_alias || studentAlias || '学员', category: categoryLabel,
    week: { start: week.start, end: week.end },
    periodTitle:period.title, naturalWeek:period.calendar,
    ...(teachingSummary?{teachingSummary}:{}),
    subjects: subjectProgress(stage, subjects, lanes, lights.progress, targetScoreTier), days: dailySummary(week, lanes), weekLessons,
    lessonsScheduled: lessons.length, lessonsCompleted: lessons.filter(lesson => lesson.status === 'done').length
  };
  const availableSubjects = new Set(overview.subjects.map(subject => subject.key));
  const recordedProgress = scope.viewOnly
    ? lights.progress.some(row => availableSubjects.has(row.subjectKey))
    : lights.progress.length > 0;
  const hasLearningData = Boolean(teachingSummary?.daysPlanned||teachingSummary?.exam?.completed||evidence?.events?.length || lanes.length || recordedProgress || lessons.some(lesson => lesson.status === 'done'));
  const skipped = new Set(lanes.flatMap(lane => lane.strategicSkipNodeIds || []));
  const inWeek = time => {
    const date = dateAt(time);
    return date >= week.start && date <= week.today;
  };
  const weeklyClearedRedCount = lights.progress.filter(row => availableSubjects.has(row.subjectKey) &&
    row.after === 'green' && !row.strategicLocked && !skipped.has(row.nodeId) &&
    (row.changes?.some(change => change.beforeLight === 'red' && change.afterLight !== 'red' && inWeek(change.date))
      || (row.before === 'red' && inWeek(row.transitionAt)))).length;
  if (scope.viewOnly) {
    const { summary, latestComment } = await buildParentWeeklyGains(db, { userId, stage, progress: lights.progress,
      subjects: overview.subjects, lanes, now, today: week.today, since:week.start, includeAdvisor: false });
    return { ...overview, hasLearningData, weeklyClearedRedCount, weeklySummary: summary, latestComment };
  }
  const adjustments = adjustmentsFor(lanes, labels);
  const pendingReplan = pendingReplanFor(lanes, labels);
  const completedLessons = lessons.filter(lesson => lesson.status === 'done')
    .map(lesson => ({ ...lesson, subject: labels.get(lesson.subjectKey) || lesson.subjectKey }));
  const targetProgress = lanes.filter(lane => lane.targetScore > 0 && Number.isFinite(lane.progress?.actual?.estimatedScore))
    .map(lane => ({ subjectKey: lane.subject, subject: labels.get(lane.subject) || lane.subject,
      currentScore: lane.progress.actual.estimatedScore, targetScore: lane.targetScore, startScore: lane.startScore,planMax:lane.maxScore||null }));
  // The receipt contains only an evidence digest. Raw answers stay behind the child's role check.
  const history=evidence?.events?.filter(e=>inWeek(e.recordedAt))||[];
  if (history.length) overview.evidenceVersion=await digest(history);
  const feedback=await weekFeedback(db,userId,week.start,week.today,allowedSubjects);
  if (feedback.length) overview.feedbackVersion=await digest(feedback);
  // Switching children or weeks invalidates the signature. A mere midnight
  // transition with the same grades and schedule does not invalidate it.
  const content={...overview,days:overview.days.map(d=>[d.date,d.planned,d.completed])};
  const snapshots = { weekly: { id: await digest({studentId:userId,content}), value: overview } };
  if (adjustments.length) snapshots.replan = { id: await digest(adjustments), value: adjustments };
  const entries = Object.values(snapshots);
  const [acknowledgement, recentConfirmations, parentSignatureHistory] = await Promise.all([
    acknowledgementsFor(db, scope, entries), acknowledgementHistory(db, scope, entries), signatureHistory(db, scope, scope.parentAccountId)
  ]);
  for (const [kind, entry] of Object.entries(snapshots)) {
    const signed = parentSignatureHistory.find(row => row.kind === kind && row.snapshotId === entry.id);
    if (!signed) continue;
    if (acknowledgement[kind]) recentConfirmations.unshift({ kind, ...acknowledgement[kind] });
    acknowledgement[kind] = signed;
  }
  const weeklyGains = scope.parentAccountId ? await buildParentWeeklyGains(db, { userId, stage, progress: lights.progress,
    subjects: overview.subjects, lanes, now, today: week.today, since:week.start }) : undefined;
  if(weeklyGains&&feedback.length)weeklyGains.latestComment={text:feedback[0].comment,
    subject:labels.get(feedback[0].subject_key)||feedback[0].subject_key,recordedAt:feedback[0].recorded_at};
  return { ...overview, evidence, adjustments, pendingReplan, completedLessons, acknowledgement, recentConfirmations, parentSignatureHistory, hasLearningData,
    ...(weeklyGains ? { weeklyGains } : {}),
    weeklyClearedRedCount, targetProgress,
    tokens: { ...(hasLearningData ? { weekly: snapshots.weekly.id } : {}), ...(snapshots.replan ? { replan: snapshots.replan.id } : {}) },
    snapshots };
}

async function parentPhaseGrades(db, scope) {
  const { results } = await db.prepare(`SELECT checkpoint_id,subject_key,result_json,recorded_at
    FROM family_phase_mock_results WHERE user_id=? AND stage=?
    AND (? IS NULL OR subject_key IN (SELECT value FROM json_each(?)))
    ORDER BY recorded_at,checkpoint_id,subject_key`)
    .bind(scope.userId, scope.stage, scope.allowedSubjects ? JSON.stringify(scope.allowedSubjects) : null,
      JSON.stringify(scope.allowedSubjects || [])).all();
  const labels = new Map(subjectsFor(scope.stage, scope.allowedSubjects, []).map(subject => [subject.key, subject.short]));
  const grades=results.map(row => {
    const grade = parseObject(row.result_json);
    return { checkpointId: row.checkpoint_id, number: whole(grade.checkpointNumber) || null, subjectKey: row.subject_key,
      subject: labels.get(row.subject_key) || row.subject_key, score: whole(grade.score), maxScore: whole(grade.maxScore),
      correct: whole(grade.correct), total: whole(grade.total), gradingMode: grade.gradingMode, recordedAt: row.recorded_at,
      ...(parentGradeDetails(grade)?{verification:parentGradeDetails(grade)}:{}) };
  });
  return {grades,results};
}

export async function loadParentReport(db, scope, parentAccountId, now = Date.now()) {
  const [report, {grades,results:rawGrades}] = await Promise.all([
    loadFamilyReport(db, { ...scope, parentAccountId }, now), parentPhaseGrades(db, scope)
  ]);
  const growth=await parentGrowth(db,scope,report,rawGrades,now);
  const signatures = report.parentSignatureHistory;
  const snapshots = Object.fromEntries(Object.entries(report.snapshots).filter(([kind]) => report.tokens[kind]));
  if (report.pendingReplan.length) snapshots.lag = { id: await digest(report.pendingReplan), value: report.pendingReplan };
  const legacyNumbers = grades.some(grade => !grade.number) ? new Map(await Promise.all(mockGroups(report.completedLessons).map(async (group, index) =>
    [await phaseCheckpointId(group), index + 1]))) : null;
  const phases = await Promise.all(grades.map(async grade => {
    const { number, ...stableGrade } = grade;
    return { id: await digest(stableGrade), value: { ...grade, number: number || legacyNumbers?.get(grade.checkpointId) || null } };
  }));
  const findSignature = (kind, id) => signatures.find(row => row.kind === kind && row.snapshotId === id) || null;
  const parentAcknowledgement = Object.fromEntries(Object.entries(snapshots).map(([kind, entry]) => [kind, findSignature(kind, entry.id)]));
  return { ...report, growth, tokens: Object.fromEntries(Object.entries(snapshots).map(([kind, entry]) => [kind, entry.id])),
    phaseScores: phases.map(entry => ({ ...entry.value, snapshotId: entry.id, acknowledgement: findSignature('phase', entry.id) })),
    parentAcknowledgement, signatureHistory: signatures, snapshots, phaseSnapshots: phases };
}

export async function signParentReport(db, scope, parent, body, now = Date.now()) {
  if (parent?.role !== 'parent' || !parent.accountId) fail(403, 'parent_account_required', '请使用家长账号签字。');
  const kind = body?.kind;
  const decision = kind === 'lag' ? body.decision : 'read';
  if (!['weekly', 'replan', 'lag', 'phase'].includes(kind) || body?.confirmed !== true ||
      (kind === 'lag' && !['catchup', 'lower'].includes(decision))) {
    fail(400, 'family_signature_invalid', '请核对待确认内容后签字。');
  }
  if(body.studentId&&body.studentId!==scope.userId)fail(409,'family_signature_stale','孩子已切换，请核对姓名后签字。');
  const report = await loadParentReport(db, {...scope,periodStart:body.periodStart||scope.periodStart}, parent.accountId, now);
  const snapshot = kind === 'phase' ? report.phaseSnapshots.find(entry => entry.id === body.snapshotId) : report.snapshots[kind];
  if (!snapshot || snapshot.id !== body.snapshotId) fail(409, 'family_signature_stale', '学情、重排方案或成绩已更新，请刷新后重新确认。');
  const stillBound = parent.sessionAccount ? `EXISTS (
    SELECT 1 FROM parent_student_links l
    JOIN users guardian ON guardian.id=l.parent_id AND guardian.role='parent' AND guardian.status='active'
    JOIN users learner ON learner.id=l.student_id AND learner.role='student' AND learner.status='active'
    WHERE learner.student_id=? AND l.parent_id=?)` : `EXISTS (
    SELECT 1 FROM rbac_student_links l JOIN rbac_accounts a ON a.account_id=l.parent_account_id
    LEFT JOIN rbac_accounts learner ON learner.student_id=l.student_id
    WHERE l.student_id=? AND l.parent_account_id=? AND a.active=1 AND a.role='parent' AND COALESCE(learner.active,1)=1)`;
  const displayName = parent.displayName || '家长';
  await db.prepare(`INSERT INTO parent_report_signatures
    (parent_account_id,student_id,stage,kind,snapshot_id,summary_json,decision,display_name,signed_at)
    SELECT ?,?,?,?,?,?,?,?,? WHERE ${stillBound}
    ON CONFLICT(parent_account_id,student_id,stage,kind,snapshot_id) DO NOTHING`)
    .bind(parent.accountId,scope.userId,scope.stage,kind,snapshot.id,JSON.stringify(snapshot.value),decision,displayName,
      new Date(now).toISOString(),scope.userId,parent.accountId).run();
  const saved = await db.prepare(`SELECT parent_account_id,kind,snapshot_id,decision,display_name,signed_at,
    json_extract(summary_json,'$.week.start') period_start,CASE WHEN kind='phase' THEN summary_json END phase_json
    FROM parent_report_signatures WHERE parent_account_id=? AND student_id=? AND stage=? AND kind=? AND snapshot_id=? AND ${stillBound}`)
    .bind(parent.accountId,scope.userId,scope.stage,kind,snapshot.id,scope.userId,parent.accountId).first();
  if (!saved) fail(403, 'student_not_assigned', '该学员当前与此家长账号未关联。');
  return parentReceipt(saved, true);
}

function lessonDateSort(first, second) {
  return first.completedAt.localeCompare(second.completedAt) || first.id.localeCompare(second.id);
}

function mockGroups(lessons) {
  const completed = lessons.filter(lesson => lesson.completedDate).sort(lessonDateSort);
  const groups = [];
  for (let index = 0; index + 4 <= completed.length; index += 4) groups.push(completed.slice(index, index + 4));
  return groups;
}

async function phaseCheckpointId(group) { return (await digest(group.map(lesson => lesson.id))).slice(0, 24); }

async function selectMockQuestions(db, stage, checkpointNodes) {
  const { results } = await db.prepare(`WITH target AS (
    SELECT DISTINCT value->>'$.subjectKey' subject,value->>'$.nodeId' node_id FROM json_each(?)
  ), candidates AS (
    SELECT q.q_id,q.manual_node_id,q.subject_key,
      ROW_NUMBER() OVER (PARTITION BY q.manual_node_id ORDER BY q.review_status='approved' DESC, q.is_variant DESC,q.q_id) AS position
    FROM question_bank q JOIN target ON target.node_id=q.manual_node_id AND target.subject=q.subject_key
    WHERE q.stage=? AND COALESCE(q.review_status,'pending') NOT IN ('discarded','invalid_incomplete','invalid_listening','rejected')
      AND length(trim(COALESCE(q.stem_text,'')))>0 AND length(trim(COALESCE(q.answer_text,'')))>0
  ) SELECT q_id,manual_node_id,subject_key FROM candidates WHERE position<=16 ORDER BY manual_node_id,position`)
    .bind(JSON.stringify(checkpointNodes), bankStage(stage)).all();
  const byNode=new Map();
  for(const row of results){
    if(!byNode.has(row.manual_node_id))byNode.set(row.manual_node_id,[]);
    byNode.get(row.manual_node_id).push(row.q_id);
  }
  return byNode;
}

export async function loadFamilyPhaseMocks(db, scope) {
  const [lessons, grades] = await Promise.all([
    lessonRows(db, scope, true),
    db.prepare(`SELECT checkpoint_id,subject_key,result_json,recorded_at FROM family_phase_mock_results
      WHERE user_id=? AND stage=?`).bind(scope.userId, scope.stage).all()
  ]);
  const completed = lessons.filter(lesson => lesson.completedDate).sort(lessonDateSort);
  const groups = mockGroups(completed);
  const nodes = groups.flatMap(group => group.flatMap(lesson => lesson.nodeIds.map(nodeId => ({ nodeId, subjectKey: lesson.subjectKey }))));
  const questions = nodes.length ? await selectMockQuestions(db, scope.stage, nodes) : new Map();
  // Do not serialize the teacher's identity or correction history to pupils.
  const saved = new Map(grades.results.map(row => {
    const {correct,total,score,maxScore,gradingMode,questionIds,checkpointNumber}=parseObject(row.result_json);
    return [`${row.checkpoint_id}/${row.subject_key}`,{correct,total,score,maxScore,gradingMode,questionIds,checkpointNumber,recordedAt:row.recorded_at}];
  }));
  const used=new Set();
  const references=await Promise.all(groups.map(phaseCheckpointId));
  const labels = new Map(subjectsFor(scope.stage, scope.allowedSubjects, []).map(subject => [subject.key, subject.short]));
  const checkpoints = await Promise.all(groups.map(async (group, index) => {
    const id = references[index];
    const bySubject = new Map();
    for (const lesson of group) {
      if (!bySubject.has(lesson.subjectKey)) bySubject.set(lesson.subjectKey, new Set());
      for (const nodeId of lesson.nodeIds) bySubject.get(lesson.subjectKey).add(nodeId);
    }
    const parts = [...bySubject].map(([key, nodeIds]) => {
      const grade=saved.get(`${id}/${key}`)||null;
      const questionIds=[];
      for(const nodeId of nodeIds){
        const candidates=questions.get(nodeId)||[];
        const selected=candidates.find(q=>grade?.questionIds?.includes(q))||
          candidates.find(q=>!used.has(q))||candidates[0];
        if(selected){questionIds.push(selected);used.add(selected);}
      }
      return { key, label: labels.get(key) || key, questionIds,
        uncoveredNodes: [...nodeIds].filter(nodeId => !questions.has(nodeId)).length,grade };
    });
    return { id, number: index + 1, firstLesson: index * 4 + 1, lastLesson: index * 4 + 4,
      availableOn: group.at(-1).completedDate, parts };
  }));
  return { completedLessons: completed.length, remainingForNext: 4 - completed.length % 4, checkpoints };
}

export async function recordFamilyPhaseGrade(db, scope, body, now = Date.now()) {
  const { checkpoints } = await loadFamilyPhaseMocks(db, scope);
  const checkpoint = checkpoints.find(entry => entry.id === body?.checkpointId);
  const part = checkpoint?.parts.find(entry => entry.key === body?.subjectKey);
  if (!part?.questionIds.length) fail(404, 'phase_mock_not_ready', '该阶段检测卷暂不可用。');
  if(part.grade?.gradingMode==='teacher_verified')fail(409,'phase_already_reviewed','教师已核验此卷，成绩更正须由任课教师留痕办理。');
  if(body.expectedVersion!==undefined&&body.expectedVersion!==(part.grade?.recordedAt||''))fail(409,'phase_stale','回填已在其他设备更新，请重新打开。');
  await guardLessonAnswers(db,scope.userId,part.questionIds);
  const rows = Array.isArray(body?.grades) ? body.grades : [];
  const valid = new Set(part.questionIds);
  const seen = new Set();
  if (rows.length !== valid.size || rows.some(row => {
    if (!row || !valid.has(row.questionId) || seen.has(row.questionId) || typeof row.isCorrect !== 'boolean') return true;
    seen.add(row.questionId);
    return false;
  })) fail(400, 'phase_mock_invalid_grades', '请按当前试卷提交全部题目的批改结果。');
  const correct = rows.filter(row => row.isCorrect).length;
  const result = { correct, total: rows.length, score: whole(100 * correct / rows.length), maxScore: 100,
    gradingMode: 'student_recorded', questionIds: part.questionIds, checkpointNumber: checkpoint.number };
  const recordedAt = new Date(now).toISOString();
  const saved=await db.prepare(`INSERT INTO family_phase_mock_results(user_id,stage,checkpoint_id,subject_key,result_json,recorded_at)
    VALUES(?,?,?,?,?,?) ON CONFLICT(user_id,stage,checkpoint_id,subject_key)
    DO UPDATE SET result_json=excluded.result_json,recorded_at=excluded.recorded_at
    WHERE family_phase_mock_results.recorded_at=? AND coalesce(family_phase_mock_results.result_json->>'$.gradingMode','')<>'teacher_verified'`)
    .bind(scope.userId,scope.stage,checkpoint.id,part.key,JSON.stringify(result),recordedAt,part.grade?.recordedAt||'').run();
  if(!saved.meta?.changes)fail(409,'phase_stale','成绩已更新，请重新打开核对。');
  return { ...result, recordedAt };
}

export function buildFamilyReportDocx(report) {
  const doc = new DocxDocument();
  doc.addHeading(1, REPORT_TITLE);
  doc.addParagraph(`${report.alias} · ${report.category || '学习工作台'} · ${report.week.start} 至 ${report.week.end}`);
  doc.addHeading(2, '各科消灯进度');
  doc.addTable({ headers: ['学科', '绿灯', '黄灯', '红灯', '灰灯（未作答）', '战略暂缓', '过关率', '目标分'],
    rows: report.subjects.map(({ label, counts, deferred, rate, targetScore }) => [label, counts.green, counts.yellow,
      counts.red, counts.gray, deferred, rate == null ? '—' : `${rate}%`, targetScore ?? '—']) });
  doc.addHeading(2, '本周每日达标率');
  doc.addTable({ headers: ['日期', '完成 / 安排', '达标率'],
    rows: report.days.map(day => [day.date, day.future ? '未到' : `${day.completed} / ${day.planned}`,
      day.rate == null ? '—' : `${day.rate}%`]) });
  doc.addHeading(2, '两小时面授课次');
  doc.addParagraph(`累计已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次。本周已上 ${report.weekLessons.length} 次。`);
  if (report.weekLessons.length) doc.addTable({ headers: ['完成日期', '学科', '课次 / 时长', '考点'],
    rows: report.weekLessons.map(lesson => [lesson.completedDate, lesson.subject, `第 ${lesson.number} 次 · ${lesson.minutes} 分钟`, lesson.topics.join('、') || '—']) });
  if (report.phaseScores) {
    doc.addHeading(2, '阶段全真模考成绩单');
    if (report.phaseScores.length) doc.addTable({ headers: ['阶段', '学科', '成绩来源', '记录时间'],
      rows: report.phaseScores.map(grade => [grade.number || '历史阶段', grade.subject,
        (grade.verification?'教师复核 ':'自评待核对 ')+grade.score+' / '+grade.maxScore,grade.recordedAt]) });
    else doc.addParagraph('暂无出分记录。');
  }
  doc.addHeading(2, '家长知晓与重排确认');
  for (const adjustment of report.adjustments) {
    doc.addParagraph(`${adjustment.subject} · ${adjustment.action === 'catchup' ? '保目标补齐进度' : '保稳妥降低目标'} · ${adjustment.before} → ${adjustment.after} 分 · ${adjustment.appliedAt}`);
  }
  for (const [kind, label] of [['weekly', '周报知晓'], ['replan', '重排方案']]) {
    if (kind === 'replan' && !report.adjustments.length) continue;
    const note = report.acknowledgement[kind];
    const channel = note?.recordedBy === 'parent_account' ? '家长账号签字' : '升级前学员账号代录';
    doc.addParagraph(note ? `${label} · ${note.displayName} · ${note.recordedAt} · ${channel}` : `${label} · 待签字`);
  }
  const lag = report.parentAcknowledgement?.lag;
  if (lag) doc.addParagraph(`逾期处置选择 · ${lag.decision === 'lower' ? '建议调整目标，待教务审核' : '保目标补齐进度'} · ${lag.displayName} · ${lag.recordedAt}`);
  for (const grade of report.phaseScores || []) if (grade.acknowledgement) {
    doc.addParagraph(`${grade.number ? `第 ${grade.number} 阶段` : '历史阶段'} ${grade.subject}成绩已签字 · ${grade.acknowledgement.displayName} · ${grade.acknowledgement.recordedAt}`);
  }
  return { bytes: doc.toUint8Array(), fileName: sanitizeDocxFileName(`${REPORT_TITLE}_${report.week.start}.docx`) };
}

