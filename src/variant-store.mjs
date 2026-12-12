import {shanghaiDay} from './mastery-evidence.mjs';
import {addDaysIso} from '../art-sprint-engine.mjs';
import {findManualNodeById} from '../manual-catalog.mjs';

export const variantSchema=`CREATE TABLE IF NOT EXISTS student_variant_reviews(
 student_id TEXT NOT NULL,node_id TEXT NOT NULL,subject_key TEXT NOT NULL,stage TEXT NOT NULL,
 cycle_id TEXT NOT NULL,source_id TEXT NOT NULL,source_event TEXT NOT NULL,assigned_by TEXT,
 started_on TEXT NOT NULL,due_on TEXT NOT NULL,mix_on TEXT NOT NULL,step INTEGER NOT NULL DEFAULT 1 CHECK(step IN (1,7,8)),
 packet_json TEXT,review_json TEXT,needs_teacher INTEGER NOT NULL DEFAULT 0,
 version INTEGER NOT NULL DEFAULT 1,updated_at TEXT NOT NULL,
 PRIMARY KEY(student_id,node_id))`;
export const ensureVariants=db=>db.prepare(variantSchema).run();
export async function optionalRows(stmt) {
  try {return (await (typeof stmt==='function'?stmt():stmt).all()).results||[];}
  catch (error) {
    if (/no such table: (?:main\.)?(?:student_variant_reviews|teacher_reteach_items|user_question_logs|student_blind_attempts|student_blind_mastery|mastery_evidence|deeptutor_messages|deeptutor_sessions|teacher_help_requests|lesson_material_deliveries)\b/i.test(error.message)) return [];
    throw error;
  }
}

export function startCycle(db,{studentId,nodeId,stage,subjectKey,sourceId,sourceEvent,teacher=null,time,guard}) {
  const day=shanghaiDay(time);
  return db.prepare(`INSERT INTO student_variant_reviews
    (student_id,node_id,subject_key,stage,cycle_id,source_id,source_event,assigned_by,started_on,due_on,mix_on,updated_at)
    SELECT ?,?,?,?,?,?,?,?,?,?,?,? WHERE ${guard.sql}
    ON CONFLICT(student_id,node_id) DO UPDATE SET
      assigned_by=COALESCE(excluded.assigned_by,student_variant_reviews.assigned_by),
      source_id=CASE WHEN step=8 THEN excluded.source_id ELSE source_id END,
      source_event=CASE WHEN step=8 THEN excluded.source_event ELSE source_event END,
      cycle_id=CASE WHEN step=8 THEN excluded.cycle_id ELSE cycle_id END,
      due_on=CASE WHEN step=8 THEN excluded.due_on ELSE due_on END,
      started_on=CASE WHEN step=8 THEN excluded.started_on ELSE started_on END,
      mix_on=CASE WHEN step=8 THEN excluded.mix_on ELSE mix_on END,
      step=CASE WHEN step=8 THEN 1 ELSE step END,
      needs_teacher=CASE WHEN step=8 OR excluded.assigned_by IS NOT NULL THEN 0 ELSE needs_teacher END,
      review_json=CASE WHEN step=8 THEN NULL ELSE review_json END,
      updated_at=excluded.updated_at, version=version+1
    WHERE (step=8 AND source_event<>excluded.source_event)
      OR (step<>8 AND excluded.assigned_by IS NOT NULL AND (assigned_by IS NULL OR needs_teacher=1))`)
    .bind(studentId,nodeId,subjectKey,stage,crypto.randomUUID(),sourceId,sourceEvent,teacher,day,addDaysIso(day,1),
      addDaysIso(day,7),time,...guard.args);
}

// One statement for an entire submission, including up to 80 different points.
// Its receipt guard prevents a duplicate or losing request from changing a cycle.
export function practiceCycles(db,studentId,events,guard) {
  const mistakes=events.filter(e=>e.kind==='practice').map(e=>({
    ...e,id:crypto.randomUUID(),question:e.items.find(i=>i.correct===false||i.unsure)?.id
  })).filter(e=>e.question);
  if (!mistakes.length) return null;
  const time=mistakes[0].recordedAt;
  const day=shanghaiDay(time);
  const list=mistakes.map(({id,nodeId,stage,subjectKey,question,sourceId})=>({id,nodeId,stage,subjectKey,question,sourceId}));
  return db.prepare(`INSERT INTO student_variant_reviews
    (student_id,node_id,subject_key,stage,cycle_id,source_id,source_event,started_on,due_on,mix_on,updated_at)
    SELECT ?,j.value->>'$.nodeId',j.value->>'$.subjectKey',j.value->>'$.stage',j.value->>'$.id',
      j.value->>'$.question',j.value->>'$.sourceId',?,?,?,? FROM json_each(?) j
      WHERE ${guard.sql}
    ON CONFLICT(student_id,node_id) DO UPDATE SET cycle_id=excluded.cycle_id,source_id=excluded.source_id,
      source_event=excluded.source_event,assigned_by=NULL,started_on=excluded.started_on,due_on=excluded.due_on,
      mix_on=excluded.mix_on,step=1,review_json=NULL,version=version+1,updated_at=excluded.updated_at
    WHERE step=8 AND needs_teacher=0 AND source_event<>excluded.source_event`)
    .bind(studentId,day,addDaysIso(day,1),addDaysIso(day,7),time,JSON.stringify(list),...guard.args);
}

export function variantSummary(r,now=new Date().toISOString()) {
  const last=JSON.parse(r.review_json||'null');
  return {nodeId:r.node_id,subjectKey:r.subject_key,stage:r.stage,cycleId:r.cycle_id,topic:findManualNodeById(r.node_id)?.title||r.node_id,
    assigned:!!r.assigned_by,firstOn:r.started_on,dueOn:r.due_on,mixOn:r.mix_on,step:r.step,
    active:!!r.packet_json,needsTeacher:!!r.needs_teacher,available:r.step!==8 && r.due_on<=shanghaiDay(now),
    label:r.step===1?'隔日陌生变式复测':r.step===7?'第七天混合复测':r.needs_teacher?'待老师复讲':'复测已完成',
    last:last?{correct:last.correct,total:last.total,at:last.at,status:last.status}:null};
}
export async function variantQueue(db,studentId,permits,time) {
  const rows=await optionalRows(()=>db.prepare(`SELECT * FROM student_variant_reviews WHERE student_id=?
    ORDER BY (packet_json IS NOT NULL) DESC,(step<>8) DESC,due_on ASC,updated_at DESC LIMIT 300`).bind(studentId));
  return rows.filter(r=>permits(r.stage,r.subject_key,r.node_id)).map(r=>variantSummary(r,time));
}

export async function variantGuard(db,studentId,ids) {
  if (!studentId||!ids?.length) return;
  const found=await optionalRows(()=>db.prepare(`SELECT 1 FROM student_variant_reviews v,json_each(v.packet_json,'$.ids') i
    WHERE student_id=? AND packet_json IS NOT NULL AND i.value IN (SELECT value FROM json_each(?)) LIMIT 1`).bind(studentId,JSON.stringify(ids)));
  if (found.length) throw Object.assign(new Error('复测正在进行，请先独立交卷。'),{status:409,code:'variant_in_progress'});
}
