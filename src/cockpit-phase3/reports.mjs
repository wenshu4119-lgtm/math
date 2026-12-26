import {publicTaskNote} from '../cockpit-live/task-note.mjs';
import {hasWeekly} from '../cockpit-live/weekly-source.mjs';
import {ApiError} from '../cockpit-phase1/config.mjs';
import {check,text,timeAt,uuid} from '../cockpit-phase2/base.mjs';
import {capacity} from '../cockpit-phase2/schedule.mjs';
import {writeTask} from '../cockpit-phase2/tasks.mjs';
import {lookup,snapshot,freeze,lessons,checkFilterScope} from './lessons.mjs';

export function fail(status,code,details) {
  const error=new ApiError(status,code);
  error.details=details;
  throw error;
}
export const currentSql=`SELECT r.*,v.* FROM cockpit_report r JOIN cockpit_report_revision v
 ON v.report_id=r.report_id AND v.rev=r.current_rev JOIN cp_subject scope ON scope.student_id=r.student_id AND scope.subject=r.subject`;
const byKey=async(c,key)=>await c.one(currentSql+' WHERE r.lesson_key=?',key);
async function pendingCount(c){
  const covered=await hasWeekly(c)?'EXISTS(SELECT 1 FROM cp_weekly_cover w WHERE w.lesson_key=r.lesson_key AND w.teacher_id=r.teacher_id)':'0';
  return (await c.one(`SELECT count(*) n FROM cockpit_report r JOIN cockpit_report_revision v
    ON r.report_id=v.report_id AND r.current_rev=v.rev JOIN cp_subject s ON s.student_id=r.student_id AND s.subject=r.subject
    WHERE v.status='pending' AND (?='admin' OR (r.teacher_id=? AND (SELECT count(*) FROM cp_assignment a
    WHERE a.student_id=r.student_id AND a.subject=r.subject)=1 AND (${covered} OR EXISTS(SELECT 1 FROM cp_assignment a
    WHERE a.student_id=r.student_id AND a.subject=r.subject AND a.teacher_id=r.teacher_id))))`,c.role,c.id)).n;
}

async function validateQuality(c,b,s) {
  const slot=text(b.actualId) && await c.one('SELECT points FROM cockpit_slot WHERE slot_id=? AND subject=?',b.actualId,s.subject);
  check(slot,422,'INVALID_TARGET');
  if (s.recommended && s.recommended.slotId!==b.actualId)
    check(text(b.deviationReason),422,'DEVIATION_REASON_REQUIRED');
  check(text(b.effect) && (b.residual==null || typeof b.residual==='string') &&
    (b.deviationReason==null || typeof b.deviationReason==='string'),422,'INVALID_EFFECT');
  for (const field of ['before','after']) {
    const light=b[field+'Light'],points=b[field+'Points'];
    check(['green','red','yellow','gray'].includes(light) && (light==='gray'?points==null:
      Number.isInteger(points)&&points>=0&&points<=slot.points),422,'INVALID_SCORE_CHANGE');
  }
}

function validateWrong(b,s) {
  const counts=row=>Number.isSafeInteger(row.variants) && row.variants>=0 &&
    Number.isSafeInteger(row.passed) && row.passed>=0 && row.passed<=row.variants;
  check(counts(b) && Array.isArray(b.wrong??[]),422,'INVALID_VARIANTS');
  const byCase=new Map(),refs=new Set();
  let variants=0,passed=0;
  for (const input of b.wrong??[]) {
    check(input && counts(input) && typeof input.cleared==='boolean',422,'INVALID_VARIANTS');
    const matches=s.wrong.filter(row=>input.caseId?row.caseId===input.caseId:row.wrongKey===input.wrongKey);
    check(matches.length===1 && (!input.wrongKey || input.wrongKey===matches[0].wrongKey),403,'CORRECTION_SCOPE');
    const {caseId}=matches[0];
    check(!byCase.has(caseId),422,'DUPLICATE_CORRECTION');
    const links=input.detail?.variantRefs;
    if (links!=null) {
      check(Array.isArray(links) && links.length===input.variants,422,'INVALID_VARIANTS');
      for (const ref of links) {
        check(text(ref) && !refs.has(ref),422,'DUPLICATE_VARIANT');
        refs.add(ref);
      }
    }
    byCase.set(caseId,{cleared:input.cleared,variants:input.variants,passed:input.passed,variantRefs:links??[]});
    variants+=input.variants;
    passed+=input.passed;
  }
  check(variants<=b.variants && passed<=b.passed && b.passed-passed<=b.variants-variants,422,'INVALID_VARIANTS');
  // Unchecked items stay in the denominator, including on resubmission.
  return s.wrong.map(w=>({...w,...(byCase.get(w.caseId)??{cleared:false,variants:0,passed:0,variantRefs:[]})}));
}

async function taskSnapshot(c,id) {
  if (!id) return null;
  const {note,subject,...task}=await c.one(`SELECT task_id id,version,title,day,qty,minutes,slot_id slotId,due_at dueAt,state,note,subject
    FROM cockpit_task WHERE task_id=?`,id);
  return {...task,...publicTaskNote({...task,subject,note}),segments:await c.all(`SELECT start_min start,end_min end,due_min due FROM cockpit_segment
    WHERE task_id=? ORDER BY ordinal`,id)};
}

async function validSchedule(c,r) {
  if (!r.followup_task_id) return false;
  const t=await c.one(`SELECT * FROM cockpit_task WHERE task_id=? AND source='followup' AND track='teacher'
    AND state='released' AND origin_key=? AND student_id=? AND subject=? AND owner_id=?`,
    r.followup_task_id,'followup:'+r.lesson_key,r.student_id,r.subject,
    JSON.parse(r.booking_json).cover?await c.owner(r.student_id,r.subject):r.teacher_id);
  if (!t || t.version!==JSON.parse(r.task_snapshot)?.version || t.slot_id!==r.actual_id) return false;
  if (await c.one("SELECT 1 FROM cockpit_day WHERE student_id=? AND day=? AND day_type<>'study'",r.student_id,t.day)) return false;
  const {gaps}=await capacity(c,t.student_id,t.day);
  const segments=await c.all(`SELECT s.* FROM cockpit_segment s JOIN cockpit_task t USING(task_id)
    WHERE t.student_id=? AND t.day=? AND t.state IN ('released','planned') ORDER BY s.start_min`,t.student_id,t.day);
  if (!segments.every((p,i)=> (!i||segments[i-1].end_min<=p.start_min) &&
      gaps.some(g=>g.start<=p.start_min && p.end_min<=g.end && p.due_min===g.end))) return false;
  const own=segments.filter(p=>p.task_id===t.task_id);
  return own.length===1 && own[0].end_min-own[0].start_min===t.minutes &&
    timeAt(t.day,own[0].due_min)===t.due_at;
}

export async function reviewChecks(c,r) {
  const snap=JSON.parse(r.booking_json);
  const wrong=await c.all('SELECT * FROM cockpit_report_wrong WHERE report_id=? AND rev=?',r.report_id,r.rev);
  const bound=!!await c.one('SELECT 1 FROM cockpit_slot WHERE subject=? AND slot_id=?',r.subject,r.actual_id) &&
    (r.recommended_id===r.actual_id || text(r.deviation_reason));
  const hasVariants=wrong.length===snap.wrong.length && wrong.every(w=>w.variants>0 && w.passed<=w.variants);
  return {bound,hasVariants,outsideLessons:await validSchedule(c,r)};
}

async function summary(c,r) {
  const checks=await reviewChecks(c,r);
  return {reportId:r.report_id,lessonKey:r.lesson_key,rev:r.rev,version:r.version,status:r.status,
    recommendedId:r.recommended_id,actualId:r.actual_id,aligned:r.recommended_id?r.actual_id===r.recommended_id:null,
    checks,missing:Object.keys(checks).filter(k=>!checks[k]),followupTaskId:r.followup_task_id,
    taskVersion:JSON.parse(r.task_snapshot)?.version??null};
}

export async function readReport(c,l) {
  if (l.mappingRequired) return {mappingRequired:true,lessonKey:null};
  const r=await byKey(c,l.lessonKey);
  if (r) check(r.teacher_id===l.teacherId && r.student_id===l.sid && r.subject===l.subject,409,'BOOKING_CHANGED');
  const booking=r?JSON.parse(r.booking_json):await snapshot(c,l);
  const history=r?await Promise.all((await c.all(`SELECT rev,actual_id actualId,deviation_reason deviationReason,variants,passed,
      before_light beforeLight,after_light afterLight,before_points beforePoints,after_points afterPoints,effect,residual,
      status,submitted_at submittedAt,submitted_by submittedBy,reviewed_by reviewedBy,reviewed_at reviewedAt,
      review_note reason,task_snapshot task FROM cockpit_report_revision WHERE report_id=? ORDER BY rev`,r.report_id))
    .map(async v=>({...v,task:JSON.parse(v.task),wrong:(await c.all(`SELECT case_id caseId,wrong_key wrongKey,cleared,
      variants,passed,detail_json detail FROM cockpit_report_wrong WHERE report_id=? AND rev=?`,r.report_id,v.rev))
      .map(w=>({...w,cleared:!!w.cleared,detail:JSON.parse(w.detail)}))}))):[];
  return {lessonKey:l.lessonKey,bookingVersion:l.bookingVersion,booking,history,
    currentFollowup:await taskSnapshot(c,r?.followup_task_id),
    ...(r?await summary(c,r):{status:null,version:0})};
}

export async function listReports(c,p) {
  c.allow('admin','teacher');
  await checkFilterScope(c,p);
  const rows=await c.all(currentSql+' ORDER BY v.submitted_at DESC');
  const active=new Map((await lessons(c)).filter(l=>!l.mappingRequired).map(l=>[l.lessonKey,l]));
  const items=await Promise.all(rows.filter(r=>(!p.sid||r.student_id===p.sid)&&(!p.subject||p.subject===r.subject)&&
    (!p.status||r.status===p.status)&&(!p.date||p.date===r.lesson_date) &&
    (c.role==='admin'||(r.teacher_id===c.id && active.get(r.lesson_key)?.teacherId===c.id &&
      active.get(r.lesson_key)?.ownerValid))).map(async r=>({...await summary(c,r),sid:r.student_id,subject:r.subject,teacherId:r.teacher_id})));
  return {items,pendingVerification:await pendingCount(c)};
}

export async function submitReport(c,l,b) {
  c.allow('teacher');
  check(!l.mappingRequired,409,'MAPPING_REQUIRED');
  check(l.bookingVersion===b.bookingVersion,409,'BOOKING_CHANGED');
  check(c.now>=l.endAt,409,'LESSON_NOT_ENDED');
  const old=await byKey(c,l.lessonKey);
  if (old) {
    check(old.teacher_id===c.id && old.student_id===l.sid && old.subject===l.subject,403,'SCOPE_DENIED');
    check(old.status==='returned' && b.version===old.version,409,'STALE_VERSION');
  } else check(!b.version,409,'STALE_VERSION');
  const snap=old?JSON.parse(old.booking_json):await freeze(c,l);
  check(snap.bookingVersion===l.bookingVersion,409,'BOOKING_CHANGED');
  await validateQuality(c,b,snap);
  const wrong=validateWrong(b,snap);
  const id=old?.report_id??uuid(),rev=(old?.rev??0)+1,version=(old?.version??0)+1;
  let taskId=old?.followup_task_id??null,plan=null,reissue=false;
  if (b.followup!=null) {
    const f=b.followup;
    check(!f.draft && !f.planned && !f.materialId && !f.replaceTaskIds && (!f.slotId || f.slotId===b.actualId),
      422,'INVALID_FOLLOWUP');
    check((!f.sid || f.sid===l.sid) && (!f.subject || f.subject===l.subject),403,'SCOPE_DENIED');
    check(!f.scheduleVersion||f.scheduleVersion===c.scheduleVersion,409,'STALE_VERSION');
    const previous=old && JSON.parse(old.task_snapshot);
    // Explicit reissue of an unsubmitted, withdrawn task is only allowed during
    // a returned revision. The preview/confirmation transaction restores the
    // original row, never a second task. Any failure rolls this transition back.
    if (taskId && f.reissue===true) {
      check(await c.one(`SELECT 1 FROM cockpit_task t WHERE task_id=? AND version=? AND state='cancelled'
        AND source='followup' AND owner_id=? AND origin_key=? AND NOT EXISTS
        (SELECT 1 FROM cockpit_submission WHERE task_id=t.task_id)`,taskId,f.version??null,l.cover?await c.owner(l.sid,l.subject):c.id,'followup:'+l.lessonKey),409,'TASK_LOCKED');
      reissue=true;
    }
    let writer=c;
    if(l.cover){
      const owner=await c.owner(l.sid,l.subject);
      // A substitute can only create/update this report's linked task.
      writer={...c,id:owner,author:c.id,scope:async(s,k)=>{
        check(s===l.sid && k===l.subject,403,'SCOPE_DENIED');return owner;
      },task:async id=>{
        const t=await c.one("SELECT * FROM cockpit_task WHERE task_id=? AND origin_key=? AND owner_id=? AND source='followup'",
          id,'followup:'+l.lessonKey,owner);
        check(t && t.student_id===l.sid && t.subject===l.subject,403,'SCOPE_DENIED');
        return t;
      }};
    }
    plan=await writeTask(writer,{...f,draft:false,version:f.version??previous?.version,source:'followup',originKey:'followup:'+l.lessonKey,
      slotId:b.actualId,subject:l.subject,sid:l.sid},taskId,false,l.lessonKey);
    taskId=plan.taskId;
  }
  const task=plan?{id:taskId,version:plan.version,day:plan.day,minutes:plan.minutes,qty:plan.qty,
    title:b.followup.title??JSON.parse(old?.task_snapshot??'null')?.title,slotId:b.actualId,dueAt:plan.dueAt,
    state:plan.state,segments:plan.parts.map(({start,end,due})=>({start,end,due}))}:await taskSnapshot(c,taskId);
  if (old) {
    c.change(`UPDATE cockpit_report SET current_rev=?,version=?,followup_task_id=?
      WHERE report_id=? AND version=?`,rev,version,taskId,id,old.version);
  } else {
    c.change(`INSERT INTO cockpit_report(report_id,lesson_key,student_id,teacher_id,subject,lesson_date,
      booking_json,recommended_id,followup_task_id,current_rev,version) VALUES(?,?,?,?,?,?,?,?,?,?,?)`,
      id,l.lessonKey,l.sid,c.id,l.subject,l.day,JSON.stringify(snap),snap.recommended?.slotId??null,taskId,rev,version);
  }
  c.change(`INSERT INTO cockpit_report_revision(report_id,rev,actual_id,deviation_reason,variants,passed,
    before_light,after_light,before_points,after_points,effect,residual,task_snapshot,status,submitted_by,submitted_at)
    VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,'pending',?,?)`,id,rev,b.actualId,b.deviationReason?.trim()||null,b.variants,b.passed,
    b.beforeLight,b.afterLight,b.beforePoints??null,b.afterPoints??null,b.effect,b.residual??null,JSON.stringify(task),c.id,c.now);
  if (wrong.length) {
    c.queue(`INSERT INTO cockpit_report_wrong
      (report_id,rev,case_id,wrong_key,cleared,variants,passed,detail_json)
      SELECT ?,?,value->>'$.caseId',value->>'$.wrongKey',value->>'$.cleared',value->>'$.variants',
        value->>'$.passed',json_object('variantRefs',json_extract(value,'$.variantRefs'))
      FROM json_each(?)`,id,rev,JSON.stringify(wrong));
    c.assertSQL('changes()=?',wrong.length);
  }
  const recommendedId=snap.recommended?.slotId??null;
  const aligned=recommendedId?b.actualId===recommendedId:null;
  const checks={bound:aligned===true||text(b.deviationReason),hasVariants:wrong.every(w=>w.variants>0),
    outsideLessons:plan?true:!!(old && old.actual_id===b.actualId && await validSchedule(c,old))};
  return {reportId:id,lessonKey:l.lessonKey,rev,version,status:'pending',recommendedId,actualId:b.actualId,aligned,
    checks,missing:Object.keys(checks).filter(k=>!checks[k]),followupTaskId:taskId,taskVersion:task?.version??null,
    pendingVerification:(await pendingCount(c))+1,warning:plan?.warning??(reissue?'REISSUE_CONFIRM_REQUIRED':null),
    affectedDates:[...new Set([old&&JSON.parse(old.task_snapshot)?.day,task?.day].filter(Boolean))]};
}

export async function verify(c,id,b) {
  c.allow('admin');
  const r=await c.one(currentSql+' WHERE r.report_id=?',id);
  check(r,404,'NOT_FOUND');
  check(r.rev===b.rev && r.version===b.version && r.status==='pending',409,'STALE_VERSION');
  check(['approve','return'].includes(b.decision),422,'INVALID_DECISION');
  const approve=b.decision==='approve';
  if (approve) {
    const l=await lookup(c,r.lesson_key);
    check(l.ownerValid && l.teacherId===r.teacher_id && l.sid===r.student_id &&
      l.bookingVersion===JSON.parse(r.booking_json).bookingVersion,409,'BOOKING_CHANGED');
    const result=await summary(c,r);
    if (result.missing.length) fail(422,'VERIFY_FAILED',{missing:result.missing,checks:result.checks});
  } else check(text(b.reason),422,'RETURN_REASON_REQUIRED');
  const status=approve?'approved':'returned';
  c.change(`UPDATE cockpit_report_revision SET status=?,reviewed_by=?,reviewed_at=?,review_note=?
    WHERE report_id=? AND rev=? AND status='pending'`,status,c.id,c.now,approve?null:b.reason.trim(),id,b.rev);
  c.change('UPDATE cockpit_report SET version=version+1 WHERE report_id=? AND version=?',id,r.version);
  return {...await summary(c,r),status,version:r.version+1,pendingVerification:(await pendingCount(c))-1};
}
