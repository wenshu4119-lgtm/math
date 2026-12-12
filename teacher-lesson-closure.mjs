import {usageStatement,validBookingSql} from './src/lesson-fulfilment.mjs';
import {ensureEvidence,evidenceWrite,classroomEvents} from './src/mastery-evidence.mjs';
import { getTeacherLessonOutcomes } from './teacher-classroom-store.mjs';
import { findManualNodeById } from './manual-catalog.mjs';

const lights = new Set(['red', 'yellow', 'green']);
const systemDate = date => new Date(date).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
const tomorrow = date => systemDate(date.getTime() + 86400000);
const missingClosures = error => String(error.message).includes('no such table: teacher_lesson_closures');

function fail(status, code, message) {
  throw Object.assign(new Error(message), { status, code });
}

export async function getSavedClosure(db, studentId, lessonId) {
  return db.prepare('SELECT * FROM teacher_lesson_closures WHERE student_id=? AND lesson_id=?')
    .bind(studentId, lessonId).first().catch(error => {
      if (missingClosures(error)) return null;
      throw error;
    });
}

function closureView(row, lesson) {
  return {
    closureId: row.closure_id, lessonId: row.lesson_id, studentId: row.student_id, subjectKey: row.subject_key,
    comment: row.comment, recordedAt: row.recorded_at, nodes: JSON.parse(row.outcomes_json),
    saved: true, date: lesson.lesson_date, lessonNumber: lesson.lesson_number
  };
}

const versionFor = (student, node) => `json_array(
  (SELECT json_array(m.light_status,m.updated_at) FROM student_manual_progress m WHERE m.student_id=${student} AND m.node_id=${node}),
  (SELECT json_array(q.light,q.last_attempt_at,q.attempts) FROM user_qbank_node_progress q WHERE q.user_id=${student} AND q.node_id=${node}),
  (SELECT json_array(a.current_light,a.locked_gray,a.updated_at) FROM art_node_light_table a WHERE a.node_id=${node} AND a.profile_id=(
    SELECT profile_id FROM art_student_profiles WHERE student_id=${student} AND is_demo=0 ORDER BY updated_at DESC LIMIT 1)),
  (SELECT json_array(
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.lastUpdatedAt'),
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.lastExamAt'),
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.baselineLight'),
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.examOverride'),
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.attempts'),
    json_extract(s.workspace_state_json,'$.v2State.nodeStats.'||${node}||'.correct')
  ) FROM student_profiles s WHERE s.student_id=${student} AND json_valid(s.workspace_state_json))
)`;

export async function readLessonEvidenceVersions(db, row, nodeIds) {
  const { results } = await db.prepare(`SELECT j.value AS node_id,
    (SELECT light_status FROM student_manual_progress WHERE student_id=s.student_id AND node_id=j.value) AS manual_light,
    (SELECT updated_at FROM student_manual_progress WHERE student_id=s.student_id AND node_id=j.value) AS manual_updated,
    ${versionFor('s.student_id','j.value')} AS version
    FROM (SELECT ? AS student_id) s,json_each(?) j`).bind(row.user_id, JSON.stringify([...new Set(nodeIds)])).all();
  return new Map((results || []).map(item => [item.node_id, item]));
}

function lessonTargets(row, lesson, progress, strategicSkips) {
  const observed = new Map(progress.map(item => [item.nodeId, item]));
  const weights = new Map((lesson.topics || []).map(topic => [topic.nodeId, Number(topic.scoreGain) || 0]));
  const covered = lesson.nodeIds || [...weights.keys()];
  return [...new Set(covered)].flatMap(nodeId => {
    const node = findManualNodeById(nodeId);
    const light = observed.get(nodeId);
    if (!node || node.nodeId !== nodeId || node.stage !== row.stage || node.subjectKey !== row.subject
      || light?.strategicLocked || strategicSkips.has(nodeId)) return [];
    return [{ nodeId, nodeTitle: node.title, chapterTitle: node.chapterTitle, beforeLight: light?.after || 'gray', nextLight: lights.has(light?.after) ? light.after : 'red',
      scoreGain: weights.get(nodeId) || 0 }];
  }).sort((a, b) => b.scoreGain - a.scoreGain).slice(0, 60);
}

export async function loadLessonClosure(db, studentId, row, lesson, progress, strategicSkips, versions, revision) {
  if (Number(row.minutes) !== 120) return null;
  const saved = await getSavedClosure(db, studentId, row.lesson_id);
  if (saved) return closureView(saved, row);
  const nodes = lessonTargets(row, lesson, progress, strategicSkips);
  // A score saved before the comment already changed the current light.
  // Compare against the original pre-class light, retaining independent later evidence.
  const prior = await getTeacherLessonOutcomes(db,studentId,row.lesson_id);
  for (const node of nodes) {
    const grade=prior[node.nodeId];
    if (grade?.beforeLight && grade.recordedAt===versions.get(node.nodeId)?.manual_updated &&
        grade.nextLight===node.beforeLight && !progress.some(e=>e.nodeId===node.nodeId && Date.parse(e.transitionAt)>Date.parse(grade.recordedAt))) {
      node.beforeLight=grade.beforeLight;
    }
  }
  return { lessonId: row.lesson_id, studentId, subjectKey: row.subject, date: row.lesson_date, lessonNumber: row.lesson_number,
    nodes, sourceToken: JSON.stringify({ revision, nodes: nodes.map(node => [node.nodeId, versions.get(node.nodeId)?.version || '']) }) };
}

const matchesSaved = (saved, comment, requested) => saved.comment === comment && saved.nodes.length === requested.size
  && saved.nodes.every(node => requested.get(node.nodeId) === node.nextLight);

export const correctionSchema=`CREATE TABLE IF NOT EXISTS lesson_grade_corrections(
  id TEXT PRIMARY KEY,student_id TEXT NOT NULL,teacher_id TEXT NOT NULL,lesson_id TEXT NOT NULL,reason TEXT NOT NULL,
  before_json TEXT NOT NULL CHECK(json_valid(before_json)),after_json TEXT NOT NULL CHECK(json_valid(after_json)),recorded_at TEXT NOT NULL
)`;

// Only the statement that recorded the new assessment/closure may enqueue it.
// A re-grade replaces that node's open work, including when the light is no longer yellow.
export function syncPractice(db,source,sourceId,now) {
  const nodes=`SELECT c.student_id,c.recorded_at,c.subject_key,c.stage,c.closure_id,j.value AS node
    FROM (${source}) c,json_each(c.outcomes_json) j`;
  return [
    db.prepare(`WITH nodes AS (${nodes})
      UPDATE teacher_lesson_practice_queue AS q SET completed_at=nodes.recorded_at FROM nodes
      WHERE q.student_id=nodes.student_id AND q.node_id=nodes.node->>'$.nodeId' AND q.completed_at IS NULL`).bind(sourceId),
    db.prepare(`WITH nodes AS (${nodes})
      INSERT INTO teacher_lesson_practice_queue(student_id,node_id,subject_key,stage,due_date,closure_id)
      SELECT student_id,node->>'$.nodeId',subject_key,stage,?,closure_id FROM nodes WHERE node->>'$.nextLight'='yellow'
      ON CONFLICT(student_id,node_id,due_date) DO UPDATE SET closure_id=excluded.closure_id,completed_at=NULL`)
      .bind(sourceId,tomorrow(new Date(now)))
  ];
}

export async function writeLessonClosure(db, { row, actor, guard, panel, input, usage }) {
  const comment = typeof input.comment === 'string' ? input.comment.trim() : '';
  if (!comment || [...comment].length > 240 || comment.includes('\u517c\u804c')) {
    fail(422, 'lesson_closure_comment_invalid', '请输入 1 至 240 字的课后简评，并使用平台规范称呼。');
  }
  const rows = input.outcomes;
  if (!Array.isArray(rows) || rows.length > 60 || rows.some(item => typeof item?.nodeId !== 'string' || !lights.has(item.nextLight))) {
    fail(422, 'lesson_closure_outcomes_invalid', '请逐项核对本节课考点的状态。');
  }
  const requested = new Map(rows.map(item => [item.nodeId, item.nextLight]));
  if (panel?.saved && matchesSaved(panel, comment, requested)) return panel;
  if (!panel || panel.saved || panel.sourceToken !== input.sourceToken || panel.nodes.length !== rows.length
      || requested.size !== rows.length || panel.nodes.some(node => !requested.has(node.nodeId))) {
    fail(409, 'lesson_closure_conflict', '考点状态或课次已更新，请刷新后重新确认。');
  }
  const sourceVersion = JSON.parse(panel.sourceToken);
  const nodes = panel.nodes.map(node => ({ ...node, nextLight: requested.get(node.nodeId) }));
  const closureId = 'closure_' + crypto.randomUUID().replaceAll('-', '');
  const now = new Date();
  const recordedAt = now.toISOString();
  await ensureEvidence(db);
  const source = 'SELECT * FROM teacher_lesson_closures WHERE closure_id=?';
  const nodesSql = "SELECT c.student_id,c.recorded_at,c.subject_key,c.stage,c.closure_id,j.value AS node FROM closure c,json_each(c.outcomes_json) j";
  const progress = await db.batch([
    db.prepare("INSERT INTO teacher_lesson_closures(closure_id,student_id,lesson_id,teacher_account_id,stage,subject_key,comment,outcomes_json,recorded_at) "
      + "SELECT ?,l.user_id,l.lesson_id,?,l.stage,l.subject,?,?,? FROM user_lesson_plans l JOIN user_subject_plans p "
      + "ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject "
      + "WHERE l.user_id=? AND l.lesson_id=? AND l.minutes=120 AND l.status=? AND l.lesson_json=? AND (? IS NULL OR "+validBookingSql+") AND " + guard
      + ` AND p.revision=? AND NOT EXISTS (
        SELECT 1 FROM json_each(?) j WHERE ${versionFor('l.user_id',"(j.value->>'$[0]')")} IS NOT (j.value->>'$[1]')
      ) ON CONFLICT(lesson_id) DO NOTHING`)
      .bind(closureId, actor.accountId, comment, JSON.stringify(nodes), recordedAt, row.user_id, row.lesson_id,row.status, row.lesson_json,usage?.version||null,usage?.version||null,
        actor.accountId, sourceVersion.revision, JSON.stringify(sourceVersion.nodes)),
    db.prepare(`WITH closure AS (${source})
      UPDATE user_lesson_plans AS l SET status='done',completed_at=COALESCE(l.completed_at,c.recorded_at),
        completed_by=COALESCE(l.completed_by,'teacher'),updated_at=c.recorded_at FROM closure c
      WHERE l.lesson_id=c.lesson_id AND l.user_id=c.student_id`).bind(closureId),
    db.prepare(`UPDATE user_subject_plans SET revision=revision+1,write_token=?,updated_at=?
      WHERE plan_id=? AND user_id=? AND EXISTS (${source})`).bind(crypto.randomUUID(), recordedAt, row.plan_id, row.user_id, closureId),
    db.prepare(`WITH closure AS (${source}), nodes AS (${nodesSql})
      INSERT INTO student_manual_progress(progress_id,student_id,node_id,light_status,is_passed,need_teacher,last_diagnosed_at,updated_at)
      SELECT closure_id||':'||(node->>'$.nodeId'),student_id,node->>'$.nodeId',node->>'$.nextLight',
        (node->>'$.nextLight')='green',(node->>'$.nextLight')='red',recorded_at,recorded_at FROM nodes WHERE 1
      ON CONFLICT(student_id,node_id) DO UPDATE SET light_status=excluded.light_status,is_passed=excluded.is_passed,
        need_teacher=excluded.need_teacher,last_diagnosed_at=excluded.last_diagnosed_at,updated_at=excluded.updated_at`).bind(closureId),
    db.prepare(`WITH closure AS (${source}), nodes AS (${nodesSql})
      UPDATE art_node_light_table AS a SET current_light=nodes.node->>'$.nextLight',
        need_teacher=(nodes.node->>'$.nextLight')='red',variant_passed=(nodes.node->>'$.nextLight')='green',
        cleared_at=CASE WHEN (nodes.node->>'$.nextLight')='green' THEN date(nodes.recorded_at,'+8 hours') ELSE '' END,
        review_queue_status=CASE nodes.node->>'$.nextLight' WHEN 'green' THEN 'cleared' WHEN 'yellow' THEN 'pending' ELSE 'second_review' END,
        updated_at=nodes.recorded_at FROM nodes WHERE a.node_id=nodes.node->>'$.nodeId'
        AND a.profile_id IN (SELECT profile_id FROM art_student_profiles WHERE student_id=nodes.student_id AND is_demo=0)`).bind(closureId),
    db.prepare(`WITH closure AS (${source}), nodes AS (${nodesSql})
      UPDATE teacher_help_requests AS h SET need_teacher=(nodes.node->>'$.nextLight')='red',
        status=CASE WHEN (nodes.node->>'$.nextLight')='red' THEN 'second_review' ELSE 'passed' END,
        updated_at=datetime(nodes.recorded_at)
      FROM nodes WHERE h.student_id=nodes.student_id AND h.node_id=nodes.node->>'$.nodeId'`).bind(closureId),
    ...(usage?[usageStatement(db,usage,actor.accountId,recordedAt)]:[]),
    ...syncPractice(db,source,closureId,recordedAt),
    evidenceWrite(db,row.user_id,classroomEvents(actor.accountId,closureId,row,nodes,recordedAt).map((event,i)=>({
      ...event,items:[{id:row.lesson_id,judgement:nodes[i].nextLight}],source:'教师课堂点灯'
    })),{sql:`EXISTS(${source})`,args:[closureId]})
  ]);
  if (Number(progress[0]?.meta?.changes) > 0) return { ...panel, closureId, comment, nodes, recordedAt, saved: true };
  const saved = await getSavedClosure(db, row.user_id, row.lesson_id);
  if (saved?.teacher_account_id === actor.accountId) {
    const result = closureView(saved, row);
    if (matchesSaved(result, comment, requested)) return result;
  }
  fail(409, 'lesson_closure_conflict', '排课或授课权限已变化，请刷新后重新确认。');
}
