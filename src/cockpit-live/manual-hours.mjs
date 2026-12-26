import {check,timeAt,windowFits} from '../cockpit-phase2/base.mjs';
import {validateDate} from '../cockpit-phase1/config.mjs';
import {manualSource,projectedBookings} from './weekly-source.mjs';

export const DAY=86400000;
export const shift=(d,n)=>new Date(Date.parse(d)+n*DAY).toISOString().slice(0,10);
export function period(today,p) {
  const anchor=validateDate(p.day||today);
  const monday=shift(anchor,-((new Date(anchor).getUTCDay()+6)%7));
  const from=p.from?validateDate(p.from):monday;
  const to=p.to?validateDate(p.to):shift(from,6);
  check(from<=to,422,'INVALID_RANGE');
  return {from,to};
}

// Disabling the module hides both sides of the ledger. Keep removed subjects
// visible to admins for reconciliation of previously recorded lessons.
export async function facts(c,from,to,mode) {
  return c.all(`SELECT m.lesson_key lessonKey,m.student_id sid,m.subject,m.teacher_id teacherId,
      m.assignment_id assignmentId,m.student_name studentName,m.teacher_name teacherName,
      m.lesson_date day,m.start_minute start,m.end_minute end,m.status,m.lesson_type type,m.note,
      m.version,m.action,m.reason,m.conflicts_json conflictsJson,m.force_reason forceReason,
      m.series_id seriesId,m.template_id templateId,m.origin_day originDay,
      w.revision templateVersion,w.teacher_name originalTeacher,w.start_minute originalStart,w.end_minute originalEnd,
      CASE WHEN m.series_id IS NULL AND EXISTS(SELECT 1 FROM cp_weekly_cover x WHERE x.lesson_key=m.lesson_key) THEN 'substitute'
        WHEN m.series_id IS NULL THEN m.lesson_type WHEN m.status='cancelled' THEN 'stopped'
        WHEN m.teacher_id<>w.teacher_id OR EXISTS(SELECT 1 FROM cp_weekly_cover x WHERE x.lesson_key=m.lesson_key) THEN 'substitute'
        WHEN m.origin_day<>m.lesson_date OR m.start_minute<>w.start_minute OR m.end_minute<>w.end_minute THEN 'adjusted'
        ELSE 'fixed' END source,
      sum(CASE WHEN m.status='completed' OR (m.status='scheduled' AND ?1='all') THEN 1 ELSE 0 END) OVER pair studentCount,
      sum(CASE WHEN m.status='completed' OR (m.status='scheduled' AND ?1='all')
        THEN m.end_minute-m.start_minute ELSE 0 END) OVER pair studentMinutes,
      sum(CASE WHEN m.status='cancelled' THEN 1 ELSE 0 END) OVER pair studentCancelled,
      EXISTS(SELECT 1 FROM cp_subject s WHERE s.student_id=m.student_id AND s.subject=m.subject) selected,
      (EXISTS(SELECT 1 FROM cp_week_pending h WHERE (h.template_id=w.template_id OR (h.is_stage=1 AND h.assignment_id=m.assignment_id
        AND h.teacher_id=m.teacher_id AND h.student_id=m.student_id AND h.subject=m.subject AND m.lesson_date>=h.handover_week)) AND h.handover_week>?4) OR EXISTS(SELECT 1 FROM teacher_student_assignments a JOIN users u ON u.id=a.student_id
        WHERE a.id=m.assignment_id AND u.student_id=m.student_id AND (a.teacher_id=coalesce(w.teacher_id,m.teacher_id) OR EXISTS(SELECT 1 FROM cp_weekly_cover x WHERE x.lesson_key=m.lesson_key))
          AND a.subject_key=m.subject)) bound,
      (SELECT count(*) FROM cp_assignment a WHERE a.student_id=m.student_id AND a.subject=m.subject) ownerCount,
      (EXISTS(SELECT 1 FROM cp_week_pending h WHERE (h.template_id=w.template_id OR (h.is_stage=1 AND h.assignment_id=m.assignment_id
        AND h.teacher_id=m.teacher_id AND h.student_id=m.student_id AND h.subject=m.subject AND m.lesson_date>=h.handover_week)) AND h.handover_week>?4) OR EXISTS(SELECT 1 FROM cp_assignment a WHERE a.student_id=m.student_id AND a.subject=m.subject
        AND a.teacher_id=m.teacher_id)) currentOwner
    FROM ${manualSource(from,to)} m JOIN cockpit_plan p ON p.student_id=m.student_id
    LEFT JOIN cockpit_weekly_template w ON w.template_id=m.template_id
    WHERE p.cockpit_enabled=1 AND m.lesson_date BETWEEN ?2 AND ?3
    WINDOW pair AS (PARTITION BY m.student_id,m.subject,m.teacher_id)
    ORDER BY m.lesson_date,m.start_minute,m.lesson_key`,mode,from,to,c.config?.today??from);
}

export async function occupancy(c,from,to) {
  const slots=await c.all(`SELECT id,student_id sid,teacher_id teacherId,lesson_date day,
    start_minute start,end_minute end FROM ${projectedBookings(from,to)} WHERE lesson_date BETWEEN ? AND ?`,from,to);
  const segments=await c.all(`SELECT t.student_id sid,t.day,s.start_min start,s.end_min end,s.due_min due
    FROM cockpit_task t JOIN cockpit_segment s USING(task_id) JOIN cockpit_plan p ON p.student_id=t.student_id
    WHERE p.cockpit_enabled=1 AND t.day BETWEEN ? AND ? AND t.state IN ('planned','released')`,from,to);
  const days=new Map();
  for(const row of slots.concat(segments)) {
    if(!days.has(row.day))days.set(row.day,[]);
    days.get(row.day).push(row);
  }
  return days;
}

export function conflicts(c,l,days) {
  const flags=new Set();
  if(!windowFits(c.config.windows,l.start,l.end)) {
    if(l.start<510||l.end>1230)flags.add('outside');
    if(l.start<840&&l.end>750)flags.add('lunch');
    if(l.start<1170&&l.end>1110)flags.add('dinner');
  }
  for(const other of days.get(l.day)??[]) {
    if(l.lessonKey && other.id===l.lessonKey)continue;
    if(other.due!=null) {
      if(other.sid===l.sid && other.start<l.end && other.due>=l.start)
        flags.add(other.end>l.start-1?'study':'deadline');
    } else if(other.start<l.end && other.end>l.start){
      if(other.sid===l.sid)flags.add('student');
      if(other.teacherId===l.teacherId)flags.add('teacher');
    }
  }
  return [...flags];
}

const counts=()=>({lessons:0,minutes:0,cancelled:0});
const finish=x=>({...x,hours:Math.round(x.minutes*100/60)/100});
const groupKey=(...args)=>JSON.stringify(args);
// Independently fold lesson rows for teachers and SQL window totals for students.
// Retain the pair keys: equal grand totals can still hide a swapped subject.
function grouped(records,mode,teacher) {
  const groups=new Map(),pairs=new Map(),total=counts();
  for(const r of records){
    const id=teacher?r.teacherId:r.sid,child=teacher?r.sid:r.teacherId;
    const key=groupKey(id,r.subject),pair=groupKey(r.sid,r.subject,r.teacherId);
    if(!id || !r.subject || !child)continue;
    if(mode==='completed' && r.status==='scheduled')continue;
    if(!teacher && pairs.has(pair))continue;
    if(!groups.has(key))groups.set(key,{...counts(),id,subject:r.subject,
      name:teacher?r.teacherName:r.studentName,children:new Map()});
    const g=groups.get(key);
    if(!g.children.has(child))g.children.set(child,{...counts(),id:child,name:teacher?r.studentName:r.teacherName});
    const portion=g.children.get(child);
    pairs.set(pair,portion);
    for(const entry of [total,g,portion]){
      if(!teacher){
        entry.lessons+=r.studentCount;
        entry.minutes+=r.studentMinutes;
        entry.cancelled+=r.studentCancelled;
      } else if(r.status==='cancelled')entry.cancelled++;
      else {entry.lessons++;entry.minutes+=r.end-r.start;}
    }
  }
  return {total:finish(total),pairs,rows:Array.from(groups.values(),g=>finish({...g,children:[...g.children.values()].map(finish)}))};
}

export function reconcile(c,records,days,mode) {
  check(['all','completed'].includes(mode),422,'INVALID_MODE');
  const teacher=grouped(records,mode,true),student=grouped(records,mode,false);
  const differences=[],lessons=[];
  for(const r of records){
    const {conflictsJson,assignmentId,selected,bound,ownerCount,currentOwner,studentCount,studentMinutes,studentCancelled,...lesson}=r;
    const counted=r.status!=='cancelled' && (mode==='all'||r.status==='completed');
    const problems=[];
    if(counted){
      if(!selected)problems.push('subject_removed');
      if(!bound)problems.push('assignment_mismatch');
      if(ownerCount!==1)problems.push(ownerCount?'multiple_owners':'missing_owner');
      // An earlier teacher remains the true instructor for an already delivered lesson.
      if(!currentOwner && r.source!=='substitute' && timeAt(r.day,r.start)>c.now && r.status==='scheduled')problems.push('teacher_changed');
    }
    const pair=groupKey(r.sid,r.subject,r.teacherId);
    const a=teacher.pairs.get(pair),b=student.pairs.get(pair);
    if((counted||r.status==='cancelled') && (!a || !b || a.lessons!==b.lessons ||
        a.minutes!==b.minutes || a.cancelled!==b.cancelled)) problems.push('count_mismatch');
    const activeFlags=r.status==='cancelled'?[]:conflicts(c,r,days);
    if(counted)problems.push(...activeFlags);
    const line={...lesson,minutes:r.end-r.start,conflicts:activeFlags,forced:JSON.parse(conflictsJson),problems,counted};
    if(problems.length)differences.push(line);
    lessons.push(line);
  }
  const delta={lessons:teacher.total.lessons-student.total.lessons,
    minutes:teacher.total.minutes-student.total.minutes,cancelled:teacher.total.cancelled-student.total.cancelled};
  return {mode,lessons,teachers:teacher.rows,students:student.rows,teacher:teacher.total,student:student.total,
    delta,differences,consistent:!differences.length && Object.values(delta).every(n=>n===0)};
}
