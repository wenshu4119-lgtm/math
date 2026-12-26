import {materialize} from './schedule-actions.mjs';
import {check,text,timeAt,uuid,windowFits} from '../cockpit-phase2/base.mjs';
import {validateDate} from '../cockpit-phase1/config.mjs';
import {monday,occurrence,occurrenceKey,shiftDay,hasWeekly} from './weekly-source.mjs';
import {conflicts,occupancy} from './manual-hours.mjs';

const until='9999-12-31';
const plus=shiftDay;
const firstDay=(start,n)=>plus(start,(n-(new Date(start).getUTCDay()||7)+7)%7);
const assignment=`SELECT a.id FROM teacher_student_assignments a JOIN users u ON u.id=a.student_id
  WHERE u.student_id=? AND a.subject_key=? AND a.teacher_id=? AND a.status='active'`;
function str(x=''){
  check(typeof x==='string'&&x.length<=500,422,'INVALID_TEXT');
  return x.trim();
}
function times(start,end){
  check(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=1440&&end>start,422,'INVALID_TIME');
}
function latestSql(){
  return `SELECT w.*,k.reason cutReason,k.changed_at cutTime,cu.display_name cutActor,u.display_name actor,(SELECT handover_week FROM cp_week_pending h WHERE h.template_id=w.template_id) pendingWeek FROM cp_week_versions w JOIN users u ON u.id=w.actor_id
    LEFT JOIN cockpit_schedule_cut k ON k.series_id=w.series_id AND k.stop_on=w.stop_on LEFT JOIN users cu ON cu.id=k.actor_id
    JOIN cockpit_plan p ON p.student_id=w.student_id WHERE p.cockpit_enabled=1`;
}
export async function templates(c,p={}) {
  const rows=await c.all(latestSql()+` AND (? IS NULL OR w.student_id=?) ORDER BY w.student_name,w.weekday,w.start_minute,w.revision DESC`,p.sid??null,p.sid??null);
  const result=[];
  for(const r of rows){
    const end=[r.stop_on?plus(r.stop_on,-1):until,r.next_cut?plus(r.next_cut,-1):until,r.effective_to||until].sort()[0];
    result.push({templateId:r.template_id,seriesId:r.series_id,version:r.revision,sid:r.student_id,
      subject:r.subject,studentName:r.student_name,teacherId:r.teacher_id,teacherName:r.teacher_name,
      weekday:r.weekday,start:r.start_minute,end:r.end_minute,effectiveFrom:r.effective_from,
      effectiveTo:end===until?null:end,cutWeek:r.cut_week,action:r.action,latest:!r.next_cut,nextCut:r.next_cut,
      stopOn:r.stop_on,cutReason:r.cutReason,cutTime:r.cutTime,cutActor:r.cutActor,voidedAt:r.voided_at,voidedBy:r.voided_by,
      skipped:JSON.parse(r.skip_weeks),note:r.note,reason:r.reason,forceReason:r.force_reason,
      actor:r.actor,changedAt:r.changed_at,pendingWeek:r.pendingWeek});
  }
  return result;
}

async function locked(c,key){
  return !!await c.one(`SELECT 1 FROM cockpit_report WHERE lesson_key=? UNION ALL
    SELECT 1 FROM cockpit_command WHERE operation='lesson-start' AND entity_key=? LIMIT 1`,key,key);
}

export function addVersion(c,w){
  c.change(`INSERT INTO cockpit_weekly_template(template_id,series_id,revision,student_id,subject,
    teacher_id,assignment_id,student_name,teacher_name,weekday,start_minute,end_minute,
    effective_from,effective_to,cut_week,action,note,reason,force_reason,conflicts_json,skip_weeks,actor_id,changed_at,handover_key,handover_from,handover_week)
    VALUES(?,?,?,?,?,?,coalesce(?,(${assignment})),?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,
    w.template_id,w.series_id,w.revision,w.student_id,w.subject,w.teacher_id,w.assignment_id??null,
    w.student_id,w.subject,w.teacher_id,w.student_name,w.teacher_name,w.weekday,w.start_minute,w.end_minute,
    w.effective_from,w.effective_to,w.cut_week,w.action,w.note,w.reason,w.force_reason,w.conflicts_json,w.skip_weeks,c.id,c.now,w.handover_key??null,w.handover_from??null,w.handover_week??null);
}

// Interval arithmetic checks every overlapping series, including those whose
// first shared occurrence lies outside the visible week. A finite list of
// materialized records is checked separately. No infinite calendar is stored.
export async function inspect(c,w,retiring=null){
  const flags=new Set(),skipped=new Set(JSON.parse(w.skip_weeks)),collisions=[];
  const {student_id:sid,teacher_id:tid,start_minute:a,end_minute:b,weekday:n,effective_from:from}=w;
  const to=w.effective_to??until;
  if(n===1)flags.add('monday');
  if(!windowFits(c.config.windows,a,b)) {
    if(a<510||b>1230)flags.add('outside');
    if(a<840&&b>750)flags.add('lunch');
    if(a<1170&&b>1110)flags.add('dinner');
  }
  const dayArgs=[from,to,n%7];
  const taken=await c.all(`SELECT id,student_id sid,teacher_id tid,lesson_date day,source
    FROM cp_local_booking WHERE lesson_date BETWEEN ? AND ? AND cast(strftime('%w',lesson_date) AS INTEGER)=?
    AND (student_id=? OR teacher_id=?) AND start_minute<? AND end_minute>?`,...dayArgs,sid,tid,b,a);
  const overrides=await c.all(`SELECT series_id seriesId,date(origin_day,'-6 days','weekday 1') week
    FROM cockpit_manual_lesson WHERE series_id IS NOT NULL AND (student_id=? OR teacher_id=?)`,sid,tid);
  const blocked=new Set(overrides.map(e=>e.seriesId+e.week));
  const covered=day=>blocked.has(w.series_id+monday(day))||skipped.has(monday(day));
  for(const l of taken) {
    if(covered(l.day))continue;
    if(l.source==='manual'&&l.sid===sid) {
      skipped.add(monday(l.day));
      collisions.push(l.day);
    } else flags.add(l.sid===sid?'student':'teacher');
  }
  const taskDays=await c.all(`SELECT DISTINCT t.day FROM cockpit_task t JOIN cockpit_segment s USING(task_id)
    WHERE t.day BETWEEN ? AND ? AND cast(strftime('%w',t.day) AS INTEGER)=? AND t.student_id=?
    AND t.state IN ('planned','released') AND s.start_min<? AND s.due_min>=?`,...dayArgs,sid,b,a);
  if(taskDays.some(l=>!covered(l.day)))flags.add('study');
  const others=await c.all(`SELECT * FROM cp_weekly_ranges WHERE series_id<>? AND weekday=?
    AND (student_id=? OR teacher_id=?) AND start_minute<? AND end_minute>?
    AND effective_from<=? AND last_day>=?`,w.series_id,n,sid,tid,b,a,to,from);
  for(const r of others){
    if(retiring?.has(r.series_id))continue;
    const otherSkips=new Set(JSON.parse(r.skip_weeks));
    const last=r.last_day<to?r.last_day:to;
    let day=firstDay(r.effective_from>from?r.effective_from:from,n);
    while(day<=last){
      if(!covered(day)&&!blocked.has(r.series_id+monday(day))&&!otherSkips.has(monday(day))){
        flags.add(r.student_id===sid?'student':'teacher');
        break;
      }
      if(Date.parse(day)+7*86400000>Date.parse(last))break;
      day=plus(day,7);
    }
  }
  w.skip_weeks=JSON.stringify([...skipped]);
  w.conflicts_json=JSON.stringify([...flags]);
  return {weekday:n,conflicts:[...flags],collisions,from,to:w.effective_to};
}

async function safeCut(c,w,cut,n,start) {
  const day=plus(cut,w.weekday-1),newDay=plus(cut,n-1);
  if((day>=w.effective_from&&timeAt(day,w.start_minute)<=c.now) ||
    timeAt(newDay,start)<=c.now || await locked(c,occurrenceKey(w.series_id,day)))return plus(cut,7);
  return cut;
}

export async function saveTemplate(c,b,eligible,bind) {
  const create=b.operation==='template',stop=b.operation==='stop';
  const old=create?null:await c.one(latestSql()+' AND w.series_id=? AND w.revision=?',b.seriesId,b.version);
  const targeted=!create && !!b.templateId;
  if(!create)check(old && old.action!=='stop' && old.voided_at==null &&
    (targeted?old.template_id===b.templateId:!old.next_cut),409,'STALE_VERSION');
  const last=old?await c.one('SELECT max(revision) rev FROM cockpit_weekly_template WHERE series_id=?',old.series_id):null;
  const sid=old?.student_id??b.sid,subject=old?.subject??b.subject,tid=b.teacherId??old?.teacher_id;
  const {studentName,teacherName}=await eligible(c,sid,subject,tid);
  const owner=await c.owner(sid,subject);
  const reason=str(b.reason);
  check(create||reason,422,'REASON_REQUIRED');
  const start=b.start??old?.start_minute,end=b.end??old?.end_minute;
  times(start,end);
  const weekdays=create?b.weekdays:[b.weekday??old.weekday];
  check(Array.isArray(weekdays)&&weekdays.length&&weekdays.length<=7&&new Set(weekdays).size===weekdays.length&&
    weekdays.every(n=>Number.isInteger(n)&&n>=1&&n<=7),422,'INVALID_WEEKDAYS');
  const first=validateDate(create?b.effectiveFrom:b.week);
  const requested=monday(first);
  if(!create)check((targeted||requested>=monday(c.config.today))&&requested>=old.cut_week&&
    (!old.next_cut||requested<old.next_cut),409,'HISTORICAL_WEEK');
  if(old?.stop_on)check(requested<old.stop_on&&firstDay(requested,weekdays[0])<old.stop_on,409,'HISTORICAL_WEEK');
  const endDate=b.effectiveTo===undefined?old?.effective_to??null:b.effectiveTo?validateDate(b.effectiveTo):null;
  const result={operation:b.operation,versions:[],lessons:[],conflict:false,needsConfirmation:!create};
  const cut=create||targeted?requested:await safeCut(c,old,requested,weekdays[0],start);
  const pending=await c.one(`SELECT * FROM cp_week_pending WHERE student_id=? AND subject=? LIMIT 1`,sid,subject);
  let deferred={};
  if(create&&pending?.is_stage){
    check(tid===owner||tid===pending.teacher_id,409,'OWNER_CHANGED');
    const entry=pending.handover_week;
    const incoming=await eligible(c,sid,subject,pending.teacher_id);
    const outgoing=tid===owner?{teacherName}:await eligible(c,sid,subject,owner);
    result.needsConfirmation=true;
    for(const n of weekdays){
      check(!endDate||firstDay(first,n)<=endDate,422,'INVALID_RANGE');
      const segments=[];
      if(firstDay(first,n)<entry)segments.push([first,endDate&&endDate<entry?endDate:plus(entry,-1),owner,outgoing.teacherName]);
      const after=entry>first?entry:first;
      if(!endDate||firstDay(after,n)<=endDate)segments.push([after,endDate,pending.teacher_id,incoming.teacherName]);
      for(const [since,last,id,name] of segments){
        const w={template_id:uuid(),series_id:uuid(),revision:1,student_id:sid,subject,teacher_id:id,teacher_name:name,
          student_name:studentName,weekday:n,start_minute:start,end_minute:end,effective_from:since,effective_to:last,
          cut_week:monday(since),action:'create',reason,note:str(b.note),force_reason:str(b.forceReason),skip_weeks:'[]'};
        if(id!==owner)Object.assign(w,{handover_key:pending.handover_key,handover_from:owner,
          handover_week:monday(entry),assignment_id:pending.assignment_id});
        const info=await inspect(c,w);
        if(info.conflicts.length)result.conflict=true;
        else w.force_reason='';
        addVersion(c,w);
        result.versions.push({seriesId:w.series_id,version:1,templateId:w.template_id});
        result.lessons.push({...info,teacherName:name,day:w.cut_week});
      }
    }
    return result;
  }
  if(old?.stop_on||old?.next_cut || targeted && (cut<monday(c.config.today)||old.teacher_id!==owner&&!old.pendingWeek)){
    // Correct this bounded interval only. Never initiate a retroactive handover.
    check(tid===old.teacher_id||tid===owner,409,'OWNER_CHANGED');
    if(tid===old.teacher_id)deferred.assignment_id=old.assignment_id;
  } else if(pending){
    // Keep the original appointment when changing a time. Never silently create
    // a second handover, or shift one scheduled by another administrator.
    check(old?.pendingWeek && tid===old.teacher_id && (pending.is_stage||cut===old.cut_week),409,'HANDOVER_PENDING');
    deferred={handover_key:old.handover_key,handover_week:old.handover_week,
      handover_from:old.handover_from,assignment_id:old.assignment_id};
  } else if(!create&&tid!==owner) {
    check(!stop&&old.teacher_id===owner,409,'OWNER_CHANGED');
    if(cut>monday(c.config.today)){
      const existing=await c.one(`SELECT a.id FROM teacher_student_assignments a JOIN users u ON u.id=a.student_id
        WHERE u.student_id=? AND a.subject_key=? AND a.teacher_id=?`,sid,subject,tid);
      deferred={handover_key:uuid(),handover_from:owner,handover_week:cut,assignment_id:existing?.id??uuid()};
      const series=await transferSeries(c,{sid,subject,from:owner,to:tid},reason,old.series_id,deferred);
      result.handover={from:owner,to:tid,series,effectiveWeek:cut};
    }else result.handover=await bind(c,{sid,subject,from:owner,teacherId:tid,reason},null,old.series_id);
  } else check(tid===owner,409,'OWNER_CHANGED');
  for (const n of weekdays){
    const from=create?first:old.effective_from>cut?old.effective_from:cut;
    if(!stop)check(!endDate||firstDay(from,n)<=endDate,422,'INVALID_RANGE');
    const w={...deferred,template_id:uuid(),series_id:old?.series_id??uuid(),revision:(last?.rev??0)+1,
      student_id:sid,subject,teacher_id:tid,student_name:studentName,teacher_name:teacherName,weekday:n,
      start_minute:start,end_minute:end,effective_from:from,effective_to:stop?null:endDate,
      cut_week:cut,action:stop?'stop':create?'create':'revise',note:str(b.note??old?.note),
      reason,force_reason:str(b.forceReason),conflicts_json:'[]',skip_weeks:old?.skip_weeks??'[]'};
    if((old?.next_cut||old?.stop_on)&&!stop){
      const limit=plus([old.next_cut,old.stop_on].filter(Boolean).sort()[0],-1);
      if(!w.effective_to||w.effective_to>limit)w.effective_to=limit;
      check(firstDay(from,n)<=w.effective_to,422,'INVALID_RANGE');
    }
    const summary=stop?{conflicts:[],collisions:[],from:cut,weekday:n}:await inspect(c,w);
    if(summary.collisions.length)result.needsConfirmation=true;
    if(summary.conflicts.length)result.conflict=true;
    if(!summary.conflicts.length)w.force_reason='';
    addVersion(c,w);
    result.versions.push({seriesId:w.series_id,version:w.revision,templateId:w.template_id});
    result.lessons.push({...summary,day:cut});
  }
  return result;
}

export async function single(c,b,eligible){
  const old=await occurrence(c,b.lessonKey);
  check(old && old.status!=='cancelled' && old.version===b.version && old.template_id===b.templateId,409,'STALE_VERSION');
  const sid=old.student_id,subject=old.subject;
  await c.enabled(sid,subject);
  const complete=b.operation==='finish',cancel=b.operation==='pause';
  const reason=str(b.reason);
  if(!complete)check(reason,422,'REASON_REQUIRED');
  if(cancel)check(old.status!=='completed',409,'COMPLETED_PROTECTED');

  const teacherId=cancel||complete?old.teacher_id:b.teacherId??old.teacher_id;
  const day=cancel||complete?old.lesson_date:validateDate(b.day??old.lesson_date);
  const start=cancel||complete?old.start_minute:b.start??old.start_minute;
  const end=cancel||complete?old.end_minute:b.end??old.end_minute;
  times(start,end);
  if(complete)check((timeAt(day,end)<=c.now||b.confirmDay===day&&day===c.config.today)&&old.status==='scheduled',409,'LESSON_NOT_ENDED');
  const name=teacherId===old.teacher_id?old.teacher_name:(await eligible(c,sid,subject,teacherId)).teacherName;
  let flags=[];
  if(!complete&&!cancel){
    flags=conflicts(c,{sid,teacherId,start,end,day,lessonKey:old.lesson_key},await occupancy(c,day,day));
    if(new Date(day).getUTCDay()===1)flags.push('monday');
  }
  materialize(c,old);
  const status=cancel?'cancelled':complete?'completed':old.status;
  c.change(`UPDATE cockpit_manual_lesson SET lesson_date=?,start_minute=?,end_minute=?,teacher_id=?,teacher_name=?,
    status=?,version=version+1,action=?,reason=?,note=?,conflicts_json=?,force_reason=?,actor_id=?,changed_at=?
    WHERE lesson_key=? AND version=? AND status<>'cancelled'`,day,start,end,teacherId,name,status,
    cancel?'cancel':complete?'complete':'edit',reason,str(b.note??old.note),
    cancel||complete?old.conflicts_json:JSON.stringify(flags),
    cancel||complete?old.force_reason:flags.length?str(b.forceReason):'',c.id,c.now,b.lessonKey,old.version||1);
  return {lessonKey:b.lessonKey,version:(old.version||1)+1,needsConfirmation:!complete||!!b.confirmDay,early:complete&&timeAt(day,end)>c.now,
    conflict:flags.length>0,lessons:[{day,conflicts:flags,collisions:[]}]};
}

export async function transferSeries(c,{sid,subject,from,to},reason,except,deferred=null) {
  if(!await hasWeekly(c))return 0;
  const today=c.config.today??new Date((c.now+28800)*1000).toISOString().slice(0,10);
  c={...c,config:{...c.config,today,windows:c.config.windows??[[510,750],[840,1110],[1170,1230]]}};
  const selected=await c.all(latestSql()+` AND w.student_id=? AND w.subject=? AND w.teacher_id=?
    AND w.action<>'stop' AND coalesce(w.effective_to,'9999-12-31')>=?
    AND w.next_cut IS NULL AND w.voided_at IS NULL AND w.stop_on IS NULL`,
    sid,subject,from,c.config.today);
  const teacher=await c.one('SELECT display_name name FROM users WHERE id=?',to);
  let count=0;
  for(const old of selected){
    if(old.series_id===except)continue;
    const floor=deferred?.handover_week??monday(c.config.today);
    const first=old.cut_week>floor?old.cut_week:floor;
    const cut=await safeCut(c,old,first,old.weekday,old.start_minute);
    const start=old.effective_from>cut?old.effective_from:cut;
    if(old.effective_to&&firstDay(start,old.weekday)>old.effective_to)continue;
    const {rev}=await c.one('SELECT max(revision) rev FROM cockpit_weekly_template WHERE series_id=?',old.series_id);
    const w={...old,template_id:uuid(),assignment_id:null,handover_key:null,handover_week:null,handover_from:null,...deferred,teacher_id:to,teacher_name:teacher.name||'任课老师',
      revision:rev+1,cut_week:cut,effective_from:start,action:'transfer',reason:reason||'长期换师'};
    const planned=await inspect(c,w);
    check(!planned.conflicts.some(k=>k==='teacher'),409,'BOOKING_CONFLICT');
    if(!planned.conflicts.length)w.force_reason='';
    else check(w.force_reason,409,'BOOKING_CONFLICT');
    addVersion(c,w);
    count++;
  }
  return count;
}
