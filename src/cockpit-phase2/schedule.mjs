import {hasWeekly} from '../cockpit-live/weekly-source.mjs';
import {check,timeAt,tomorrow,windowFits,sum,uuid,text} from './base.mjs';
import {validateDate} from '../cockpit-phase1/config.mjs';
import {bookingSource,transferManual} from '../cockpit-live/manual-transfer.mjs';
import {transferSeries} from '../cockpit-live/weekly-template.mjs';

export async function dayScope(c,sid,day) {
  check([c.config.today,tomorrow(c.config.today)].includes(validateDate(day)),422,'INVALID_DAY');
  await c.enabled(sid);
  const plan=await c.one('SELECT budget,rest_iso FROM cockpit_plan WHERE student_id=?',sid);
  check(plan,404,'NOT_FOUND');
  const rest=plan.rest_iso??c.config.restIso;
  check((new Date(day).getUTCDay()||7)!==rest &&
    !await c.one("SELECT 1 FROM cockpit_day WHERE student_id=? AND day=? AND day_type<>'study'",sid,day),
    409,'REST_OR_LEAVE');
  return plan.budget??c.config.budget;
}

export async function capacity(c,sid,day,exclude='') {
  const lessons=await c.all(`SELECT start_minute a,end_minute b FROM ${await bookingSource(c,day)}
    WHERE student_id=? AND lesson_date=? ORDER BY start_minute`,sid,day);
  const segments=await c.all(`SELECT t.task_id,s.start_min a,s.end_min b FROM cockpit_segment s
    JOIN cockpit_task t USING(task_id) WHERE t.student_id=? AND t.day=? AND t.task_id<>?
    AND t.state IN ('planned','released') ORDER BY s.start_min`,sid,day,exclude);
  for(const [id,move] of c.placements) {
    if(move.sid!==sid)continue;
    for(let i=segments.length-1;i>=0;i--)if(segments[i].task_id===id)segments.splice(i,1);
    if(move.day===day && id!==exclude) for(const p of move.parts)segments.push({a:p.start,b:p.end});
  }
  segments.sort((a,b)=>a.a-b.a);
  const gaps=[];
  let occupied=0;
  for (const [a,b] of c.config.windows) {
    let cursor=a;
    const gap=end=>{
      if (end<=cursor) return;
      const start=cursor,free=[];
      let at=Math.max(start,Math.ceil((c.now-timeAt(day))/60));
      for (const s of segments) {
        if (s.b<=at || s.a>=end) continue;
        if (s.a>at) free.push([at,s.a]);
        at=Math.max(at,s.b);
      }
      if (end>at) free.push([at,end]);
      gaps.push({windowKey:day+'@'+start+'-'+end,start,end,dueMinute:end,
        free,remaining:free.reduce((n,[l,r])=>n+r-l,0)});
    };
    for (const l of lessons) {
      if (l.b<=a || l.a>=b) continue;
      gap(l.a-1);
      occupied+=Math.max(0,Math.min(b,l.b)-Math.max(l.a,cursor));
      cursor=Math.max(cursor,l.b);
    }
    gap(b);
  }
  const budget=(await c.one('SELECT budget FROM cockpit_plan WHERE student_id=?',sid))?.budget??c.config.budget;
  return {day,budget,netStudyMinutes:570-occupied,usableMinutes:gaps.reduce((n,g)=>n+g.end-g.start,0),
    remaining:sum(gaps,'remaining'),used:segments.reduce((n,s)=>n+s.b-s.a,0),gaps};
}

export async function arrange(c,t,input) {
  const {student_id:sid,day,minutes}=t;
  const budget=await dayScope(c,sid,day);
  const cap=await capacity(c,sid,day,t.task_id);
  check(minutes<=cap.remaining,409,'NO_STUDY_CAPACITY');
  const requested=input.segments??[input];
  check(Array.isArray(requested) && requested.length && (t.track==='system'||requested.length===1),422,'INVALID_SEGMENTS');
  const parts=[];
  for (const r of requested) {
    const length=r.minutes??(requested.length===1?minutes:NaN);
    check(Number.isInteger(length) && length>0,422,'INVALID_MINUTES');
    const gap=cap.gaps.find(g=>(r.windowKey===undefined||r.windowKey===g.windowKey) &&
      (r.start===undefined?g.free.some(([a,b])=>b-a>=length):r.start>=g.start && r.start<g.end));
    check(gap,409,'SLOT_CONFLICT');
    const start=r.start??gap.free.find(([a,b])=>b-a>=length)?.[0],end=start+length;
    check(Number.isInteger(start) && gap.free.some(([a,b])=>start>=a && end<=b),409,'SLOT_CONFLICT');
    check(r.dueMinute===undefined||r.dueMinute===gap.end,422,'INVALID_DEADLINE');
    check(parts.every(p=>start>=p.end||end<=p.start),409,'SLOT_CONFLICT');
    parts.push({start,end,due:gap.end,key:gap.windowKey,minutes:length});
  }
  parts.sort((a,b)=>a.start-b.start);
  check(sum(parts,'minutes')===minutes,422,'INVALID_MINUTES');
  const due=parts.at(-1).due;
  check(input.dueMinute===undefined||input.dueMinute===due,422,'INVALID_DEADLINE');
  const over=cap.used+minutes>budget;
  if (over) check(input.mode==='add',409,'OVERLOAD_BLOCKED');
  return {parts,dueAt:timeAt(day,due),used:cap.used+minutes,budget,warning:over?'BUDGET_CONFIRM_REQUIRED':null};
}

export function saveSegments(c,id,plan) {
  plan.parts.forEach((p,i)=>c.change(`INSERT INTO cockpit_segment VALUES(?,?,?,?,?,?,?)`,
    id,i+1,p.start,p.end,p.due,p.key,c.scheduleVersion));
}

// A move may invalidate a deadline even if the lesson no longer overlaps the segment.
async function verifyDay(c,sid,day) {
  c.assertSQL(`NOT EXISTS(SELECT 1 FROM cockpit_segment s JOIN cockpit_task t USING(task_id)
    WHERE t.student_id=? AND t.day=? AND t.state IN ('planned','released')
    AND s.due_min<>min(CASE WHEN s.start_min<750 THEN 750 WHEN s.start_min<1110 THEN 1110 ELSE 1230 END,
      coalesce((SELECT min(start_minute)-1 FROM ${await bookingSource(c,day)} r WHERE r.student_id=t.student_id
        AND r.lesson_date=t.day AND r.start_minute>s.start_min),1440)))`,sid,day);
}

async function artDays(c,sid) {
  return (await c.all(`SELECT d.task_id,d.task_date,d.offline_lessons_json FROM art_daily_tasks d JOIN art_student_profiles p
    ON d.profile_id=p.profile_id WHERE p.student_id=? AND p.is_demo=0`,sid))
    .map(d=>({...d,items:JSON.parse(d.offline_lessons_json)}));
}
const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
function storeDay(c,d) {
  c.change('UPDATE art_daily_tasks SET offline_lessons_json=? WHERE task_id=?',JSON.stringify(d.items),d.task_id);
}
export async function editLesson(c,b) {
  c.allow('admin');
  const {sid,subject,start,end,day,lessonUid}=b;
  const teacherId=await c.scope(sid,subject);
  await dayScope(c,sid,day);
  check(windowFits(c.config.windows,start,end)&&end-start>=30&&end-start<=240,409,'CAMPUS_WINDOW_CONFLICT');
  check(timeAt(day,start)>c.now,409,'LESSON_LOCKED');
  const days=await artDays(c,sid);
  const dest=days.find(d=>d.task_date===day && d.task_id===b.taskId);
  check(dest,404,'ART_DAY_NOT_FOUND');
  let old;
  if (lessonUid) {
    const matches=days.flatMap(d=>d.items.filter(i=>i.lessonUid===lessonUid).map(i=>({d,i})));
    check(matches.length===1 && matches[0].i.subjectKey===subject,409,'LESSON_UID_MISMATCH');
    const {d,i}=matches[0];
    check(timeAt(d.task_date,Number(i.startTime.slice(0,2))*60+Number(i.startTime.slice(3)))>c.now,409,'LESSON_LOCKED');
    check(i.version===b.version,409,'STALE_VERSION');
    old=d;
    d.items.splice(d.items.indexOf(i),1);
  }
  const entry={lessonUid:lessonUid||uuid(),version:lessonUid?b.version+1:1,teacherId,
    subjectKey:subject,startTime:hh(start),endTime:hh(end)};
  dest.items.push(entry);
  if (old && old!==dest) storeDay(c,old);
  storeDay(c,dest);
  for (const d of new Set([old,dest])) if (d) await verifyDay(c,sid,d.task_date);
  return {...entry,day,lessonKey:'art:'+entry.lessonUid};
}

export async function conflicts(c) {
  c.allow('admin');
  return (await c.all(`SELECT id,source,student_id sid,subject,lesson_date day,start_minute start,end_minute end
    FROM lesson_reservations r WHERE EXISTS (SELECT 1 FROM cp_subject s WHERE s.student_id=r.student_id AND s.subject=r.subject)`)).filter(l=>!windowFits(c.config.windows,l.start,l.end))
    .map(l=>({...l,code:'CAMPUS_WINDOW_CONFLICT'}));
}

export async function artSchedule(c,p) {
  c.allow('admin');
  check(text(p.sid),400,'SCOPE_REQUIRED');
  await c.enabled(p.sid);
  const selected=new Set((await c.all("SELECT subject FROM cp_subject WHERE student_id=?",p.sid)).map(s=>s.subject));
  return (await artDays(c,p.sid)).flatMap(d=>d.items.filter(i=>selected.has(i.subjectKey)).map(i=>({
    taskId:d.task_id,day:d.task_date,subject:i.subjectKey,
    lessonUid:i.lessonUid??null,lessonKey:i.lessonUid?'art:'+i.lessonUid:null,
    version:i.version??null,startTime:i.startTime,endTime:i.endTime,
    mappingRequired:!i.lessonUid
  })));
}

// Active pair uniqueness is scoped to opted-in learners. Ending the old
// assignment also releases reservations, so capture them before the first write.
export async function transfer(c,b,manualEdit=null) {
  c.allow('admin');
  const {sid,subject,from,to}=b;
  check(text(to)&&from!==to&&await c.scope(sid,subject)===from,409,'STALE_VERSION');
  const user=await c.one("SELECT id FROM users WHERE student_id=? AND role='student' AND status='active'",sid);
  if(await hasWeekly(c)){
    const pending=await c.one('SELECT handover_key FROM cp_week_pending WHERE student_id=? AND subject=?',sid,subject);
    check(!pending||pending.handover_key===manualEdit?.handoverKey,409,'HANDOVER_PENDING');
  }
  const original=await c.all('SELECT * FROM lesson_reservations WHERE student_id=? AND subject=? AND teacher_id=?',sid,subject,from);
  const rows=original.filter(r=>timeAt(r.lesson_date,r.start_minute)>c.now);
  const history=original.filter(r=>timeAt(r.lesson_date,r.start_minute)<=c.now);
  for (const r of rows) {
    check(!await c.one(`SELECT 1 FROM lesson_reservations WHERE teacher_id=? AND lesson_date=?
      AND start_minute<? AND end_minute>?`,to,r.lesson_date,r.end_minute,r.start_minute) &&
      !await c.one(`SELECT 1 FROM lesson_teacher_unavailable WHERE teacher_id=? AND start_minute<? AND end_minute>?
        AND (blocked_date=? OR weekday=?)`,to,r.end_minute,r.start_minute,r.lesson_date,new Date(r.lesson_date).getUTCDay()||7),
        409,'BOOKING_CONFLICT');
  }
  c.change('UPDATE cp_write_clock SET transfer_time=? WHERE id=1',c.now);
  c.change(`UPDATE teacher_student_assignments SET status='completed' WHERE teacher_id=? AND student_id=?
    AND subject_key=? AND status='active'`,from,user.id,subject);
  c.change('UPDATE cp_write_clock SET transfer_time=NULL WHERE id=1');
  c.change(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
    VALUES(?,?,?,?,'active',?,?) ON CONFLICT(teacher_id,student_id,subject_key)
    DO UPDATE SET status='active',assigned_by=excluded.assigned_by`,manualEdit?.assignmentId??uuid(),to,user.id,subject,c.id,new Date(c.now*1000).toISOString());
  check(await c.one(`SELECT 1 FROM users WHERE id=? AND role='teacher' AND status='active' AND
    (json_array_length(teaching_subjects_json)=0 OR EXISTS (SELECT 1 FROM json_each(teaching_subjects_json) WHERE value=?))`,to,subject),
    409,'OWNER_MISSING');
  c.assertSQL('(SELECT count(*)=1 AND min(teacher_id)=? FROM cp_assignment WHERE student_id=? AND subject=?)',to,sid,subject);
  for (const r of rows.filter(x=>x.source==='score')) {
    c.change(`INSERT INTO lesson_reservations(id,source,lesson_id,student_id,teacher_id,subject,lesson_date,start_minute,end_minute,signature)
      VALUES(?,'score',?,?,?,?,?,?,?,?)`,r.id,r.lesson_id,sid,to,subject,r.lesson_date,r.start_minute,r.end_minute,r.signature);
  }
  for (const d of (await artDays(c,sid)).filter(d=>rows.some(r=>r.task_id===d.task_id))) {
    check(!history.some(r=>r.task_id===d.task_id),409,'MIXED_HISTORICAL_DAY');
    for (const i of d.items) if (i.subjectKey===subject) {
      i.teacherId=to;
      i.version=(i.version??0)+1;
    }
    storeDay(c,d);
  }
  for (const r of history) c.assertSQL('EXISTS(SELECT 1 FROM lesson_reservations WHERE id=? AND version=? AND teacher_id=?)',r.id,r.version,from);
  for (const r of rows) c.assertSQL(`EXISTS(SELECT 1 FROM lesson_reservations WHERE student_id=? AND subject=? AND teacher_id=?
    AND lesson_date=? AND start_minute=? AND end_minute=?)`,sid,subject,to,r.lesson_date,r.start_minute,r.end_minute);
  const condition=` WHERE student_id=? AND subject=? AND owner_id=? AND state IN ('planned','released')
      AND (state='planned' OR task_id IN (SELECT task_id FROM cockpit_v_daily WHERE
        first_at IS NULL OR (track='teacher' AND latest_grade IS NULL) OR cases_closed<cases_linked))`;
  const {n:moved}=await c.one('SELECT count(*) n FROM cockpit_task'+condition,sid,subject,from);
  c.queue('UPDATE cockpit_task SET owner_id=?,version=version+1,updated_at=?'+condition,to,c.now,sid,subject,from);
  c.assertSQL('changes()=?',moved);
  c.queue(`UPDATE cockpit_day SET owner_id=?,version=version+1 WHERE student_id=? AND subject=? AND owner_id=? AND audit='pending'`,
    to,sid,subject,from);
  // A dated stage already assigned each exception and rebuilt its fixed slots at previewed dates.
  const manual=manualEdit?.stage?0:await transferManual(c,b,manualEdit?.reason,manualEdit?.lessonKey);
  const series=manualEdit?.stage?0:await transferSeries(c,b,manualEdit?.reason,manualEdit?.exceptSeries);
  return {from,to,moved,lessons:rows.length+manual,manual,series};
}
