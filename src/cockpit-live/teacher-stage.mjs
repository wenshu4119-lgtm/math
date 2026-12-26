import {validateDate} from '../cockpit-phase1/config.mjs';
import {check,text,uuid} from '../cockpit-phase2/base.mjs';
import {transfer} from '../cockpit-phase2/schedule.mjs';
import {monday,shiftDay} from './weekly-source.mjs';
import {addVersion,inspect} from './weekly-template.mjs';
import {occupancy} from './manual-hours.mjs';

function reasonOf(b){
  check(text(b.reason)&&b.reason.length<=500,422,'REASON_REQUIRED');
  return b.reason.trim();
}
function boundary(c,b){
  const day=validateDate(b.date);
  check(day>=c.config.today,422,'PAST_BOUNDARY');
  return day;
}

export async function reopen(c,b){
  const reason=reasonOf(b);
  const row=await c.one(`SELECT m.version FROM cockpit_manual_lesson m JOIN cockpit_plan p USING(student_id)
    WHERE m.lesson_key=? AND m.status='completed' AND p.cockpit_enabled=1`,b.lessonKey);
  check(row&&row.version===b.version,409,'STALE_VERSION');
  c.change(`INSERT INTO cockpit_lesson_reopen(lesson_key,old_version,actor_id,changed_at,reason)
    VALUES(?,?,?,?,?)`,b.lessonKey,b.version,c.id,c.now,reason);
  return {needsConfirmation:true,version:b.version+1};
}

function cap(c,series,day,reason){
  c.change('INSERT INTO cockpit_schedule_cut(series_id,stop_on,actor_id,changed_at,reason) VALUES(?,?,?,?,?)',
    series,day,c.id,c.now,reason);
}

// Exclusive date, not a Monday cut. A moved occurrence follows the actual day.
// A subsequent phase has its own series. Never touch its explicitly kept lessons.
export async function cutoff(c,b){
  const date=boundary(c,b),reason=reasonOf(b);
  const w=await c.one(`SELECT w.* FROM cp_week_versions w JOIN cockpit_plan p USING(student_id)
    WHERE w.template_id=? AND w.series_id=? AND w.revision=? AND w.voided_at IS NULL
      AND w.action<>'stop' AND p.cockpit_enabled=1`,b.templateId,b.seriesId,b.version);
  check(w&&(!w.stop_on||date<w.stop_on)&&date>=w.cut_week,409,'STALE_VERSION');
  const scope=`m.series_id=? AND m.lesson_date>=? AND m.status='scheduled'
    AND NOT EXISTS(SELECT 1 FROM cockpit_stage_choice sc JOIN cockpit_teacher_stage t USING(stage_id)
      WHERE sc.lesson_key=m.lesson_key AND m.lesson_date>=t.start_on)`;
  const {n,reports}=await c.one(`SELECT count(*) n,count(r.report_id) reports FROM cockpit_manual_lesson m
    LEFT JOIN cockpit_report r ON r.lesson_key=m.lesson_key WHERE ${scope}`,w.series_id,date);
  cap(c,w.series_id,date,reason);
  c.queue(`INSERT INTO cockpit_schedule_void(lesson_key,actor_id,changed_at)
    SELECT m.lesson_key,?,? FROM cockpit_manual_lesson m WHERE ${scope}`,c.id,c.now,w.series_id,date);
  c.assertSQL('changes()=?',n);
  return {needsConfirmation:true,date,count:n,reports};
}

export async function stagePlan(c,b){
  const date=boundary(c,b),{sid,subject}=b;
  const owner=await c.scope(sid,subject);
  check(!await c.one('SELECT 1 FROM cp_week_pending WHERE student_id=? AND subject=?',sid,subject),409,'HANDOVER_PENDING');
  const rules=await c.all(`SELECT template_id templateId,series_id seriesId,weekday,start_minute start,
    end_minute end,teacher_name teacherName,max(effective_from,?1) first,last_day last
    FROM cp_weekly_ranges WHERE student_id=?2 AND subject=?3 AND last_day>=?1 AND last_day>=effective_from
    ORDER BY weekday,start_minute,template_id`,date,sid,subject);
  const lessons=await c.all(`SELECT m.lesson_key lessonKey,m.version,m.lesson_type type,m.series_id seriesId,
    m.lesson_date day,m.teacher_name teacherName,m.start_minute start,m.end_minute end,
    EXISTS(SELECT 1 FROM cockpit_report r WHERE r.lesson_key=m.lesson_key) reported
    FROM cockpit_manual_lesson m WHERE m.student_id=? AND m.subject=? AND m.status='scheduled' AND m.lesson_date>=?
    ORDER BY m.lesson_date,m.start_minute,m.lesson_key`,sid,subject,date);
  const stats=await c.one(`SELECT count(*) completed,coalesce(sum(end_minute-start_minute),0) minutes
    FROM cockpit_manual_lesson WHERE student_id=? AND subject=? AND teacher_id=? AND status='completed'`,sid,subject,owner);
  return {date,owner,rules,lessons,...stats};
}

export async function stage(c,b,eligible){
  const {sid,subject,teacherId:to,from,slots,choices}=b,reason=reasonOf(b);
  const plan=await stagePlan(c,b),{date,rules,lessons}=plan;
  check(from===plan.owner&&to!==from,409,'STALE_VERSION');
  const {teacherName,studentName,studentAccount}=await eligible(c,sid,subject,to);
  check(Array.isArray(slots)&&slots.length===rules.length&&Array.isArray(choices)&&choices.length===lessons.length,409,'STALE_VERSION');
  const key=uuid();
  const prior=await c.one('SELECT id FROM teacher_student_assignments WHERE teacher_id=? AND student_id=? AND subject_key=?',to,studentAccount,subject);
  const assignment=prior?.id??uuid();
  if(date===c.config.today)await transfer(c,{sid,subject,from,to},{stage:true,assignmentId:assignment,reason});
  c.change(`INSERT INTO cockpit_teacher_stage(stage_id,student_id,subject,old_teacher,new_teacher,assignment_id,start_on,
    actor_id,changed_at,reason) VALUES(?,?,?,?,?,?,?,?,?,?)`,key,sid,subject,from,to,assignment,date,c.id,c.now,reason);
  const retiring=new Set(rules.map(r=>r.seriesId));
  for(const series of retiring)cap(c,series,date,reason);
  const originals=await c.all(`SELECT * FROM cp_weekly_ranges WHERE student_id=? AND subject=? AND last_day>=?`,sid,subject,date);
  const overrides=await c.all(`SELECT series_id seriesId,date(origin_day,'-6 days','weekday 1') week
    FROM cockpit_manual_lesson WHERE student_id=? AND subject=? AND series_id IS NOT NULL AND origin_day>=?`,sid,subject,monday(date));
  const planned=[],summary=[];
  for(const r of rules){
    const slot=slots.find(x=>x?.templateId===r.templateId);
    check(slot,409,'STALE_VERSION');
    const {weekday,start,end}=slot;
    check([weekday,start,end].every(Number.isInteger)&&weekday>=1&&weekday<=7&&start>=0&&end<=1440&&end>start,422,'INVALID_TIME');
    const old=originals.find(x=>x.template_id===r.templateId);
    const skip=new Set(JSON.parse(old.skip_weeks));
    for(const item of overrides)if(item.seriesId===r.seriesId)skip.add(item.week);
    const w={...old,series_id:uuid(),template_id:uuid(),revision:1,student_name:studentName,
      teacher_id:to,teacher_name:teacherName,assignment_id:assignment,weekday,start_minute:start,end_minute:end,
      action:'transfer',effective_from:r.first,cut_week:monday(r.first),effective_to:r.last==='9999-12-31'?null:r.last,
      skip_weeks:JSON.stringify([...skip]),reason,handover_key:key,handover_from:from,handover_week:monday(date)};
    const detail=await inspect(c,w,retiring);
    const flags=detail.conflicts;
    for(const p of planned){
      if(p.weekday===weekday&&p.start<end&&p.end>start&&r.first<=p.last&&r.last>=p.first)flags.push('student');
    }
    check(!flags.some(k=>['student','teacher','study'].includes(k)),409,'BOOKING_CONFLICT');
    w.force_reason=flags.length?reason:'';
    addVersion(c,w);
    planned.push({...r,weekday,start,end});
    summary.push({weekday,start,end,first:r.first,last:w.effective_to,flags,skipped:detail.collisions});
  }
  const days=lessons.length?await occupancy(c,date,lessons.at(-1).day):null;
  let moved=0;
  for(const l of lessons){
    const ch=choices.find(x=>x?.lessonKey===l.lessonKey);
    check(ch&&ch.version===l.version&&typeof ch.move==='boolean',409,'STALE_VERSION');
    c.change('INSERT INTO cockpit_stage_choice(stage_id,lesson_key,move) VALUES(?,?,?)',key,l.lessonKey,+ch.move);
    if(!ch.move)continue;
    check(!days.get(l.day)?.some(o=>o.teacherId===to&&o.id!==l.lessonKey&&o.start<l.end&&o.end>l.start),409,'BOOKING_CONFLICT');
    check(!lessons.some(o=>o.lessonKey!==l.lessonKey&&o.day===l.day&&o.start<l.end&&o.end>l.start&&choices.some(ch=>ch.move&&ch.lessonKey===o.lessonKey)),409,'BOOKING_CONFLICT');
    c.change(`UPDATE cockpit_manual_lesson SET teacher_id=?,teacher_name=?,
      assignment_id=CASE WHEN series_id IS NULL THEN ? ELSE assignment_id END,
      actor_id=?,changed_at=?,action='transfer',reason=?,version=version+1
      WHERE lesson_key=? AND version=? AND status='scheduled'`,to,teacherName,assignment,c.id,c.now,reason,l.lessonKey,l.version);
    moved++;
  }
  return {needsConfirmation:true,date,through:shiftDay(date,-1),from,to,teacherName,slots:summary,
    moved,kept:lessons.length-moved,completed:plan.completed,minutes:plan.minutes};
}
