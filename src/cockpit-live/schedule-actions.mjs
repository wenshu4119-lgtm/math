import {check,timeAt} from '../cockpit-phase2/base.mjs';
import {manualSource,fixedSource,occurrence,occurrenceKey,monday,shiftDay} from './weekly-source.mjs';

export async function pending(c,onlyToday=false) {
  const day=c.config.today;
  const rows=await c.all(`SELECT m.lesson_key lessonKey,m.template_id templateId,m.series_id seriesId,
    m.student_name studentName,m.teacher_name teacherName,m.teacher_id teacherId,m.student_id sid,
    m.subject,m.origin_day originDay,m.lesson_date day,m.start_minute start,m.end_minute end,m.version,m.note,m.lesson_type type
    FROM ${manualSource(onlyToday?day:null,day)} m JOIN cockpit_plan p USING(student_id)
    WHERE p.cockpit_enabled=1 AND m.status='scheduled' AND m.lesson_date ${onlyToday?'=':'<='} ?
    ORDER BY m.lesson_date DESC,m.start_minute,m.lesson_key`,day);
  return {day,rows};
}

// Two set-based writes, one CAS and command receipt, regardless of class size.
// Existing overrides (including moved-in lessons) take precedence over generated rows.
export async function completeToday(c,b) {
  const {day,rows}=await pending(c,true);
  check(b.day===day && rows.length,409,'STALE_VERSION');
  const fixed=rows.filter(r=>!r.version).length;
  c.queue(`UPDATE cockpit_manual_lesson SET status='completed',action='complete',reason='今日批量确认',
    version=version+1,actor_id=?,changed_at=? WHERE lesson_date=? AND status='scheduled'
    AND student_id IN (SELECT student_id FROM cockpit_plan WHERE cockpit_enabled=1)`,c.id,c.now,day);
  c.assertSQL('changes()=?',rows.length-fixed);
  c.queue(`INSERT INTO cockpit_manual_lesson(lesson_key,student_id,subject,teacher_id,assignment_id,student_name,teacher_name,
    lesson_date,start_minute,end_minute,lesson_type,status,note,conflicts_json,force_reason,version,action,reason,actor_id,
    changed_at,series_id,origin_day,template_id)
    SELECT m.lesson_key,m.student_id,m.subject,m.teacher_id,m.assignment_id,m.student_name,m.teacher_name,
    m.lesson_date,m.start_minute,m.end_minute,m.lesson_type,'completed',m.note,m.conflicts_json,m.force_reason,
    1,'complete','今日批量确认',?,?,m.series_id,m.origin_day,m.template_id
    FROM ${fixedSource(day,day)} m JOIN cockpit_plan p USING(student_id) WHERE p.cockpit_enabled=1`,c.id,c.now);
  c.assertSQL('changes()=?',fixed);
  return {needsConfirmation:true,day,count:rows.length,early:rows.filter(r=>timeAt(day,r.end)>c.now).length};
}

export function materialize(c,old){
  if(old.version!==0)return;
  c.change(`INSERT INTO cockpit_manual_lesson(lesson_key,student_id,subject,teacher_id,assignment_id,student_name,teacher_name,
    lesson_date,start_minute,end_minute,lesson_type,status,note,conflicts_json,force_reason,version,action,reason,actor_id,
    changed_at,series_id,origin_day,template_id)
    VALUES(?,?,?,?,?,?,?,?,?,?,'regular','scheduled',?,?,?,1,'create','',?,?,?,?,?)`,
    old.lesson_key,old.student_id,old.subject,old.teacher_id,old.assignment_id,old.student_name,old.teacher_name,
    old.lesson_date,old.start_minute,old.end_minute,old.note,old.conflicts_json,old.force_reason,c.id,c.now,
    old.series_id,old.origin_day,old.template_id);
}

export async function voidLesson(c,b) {
  const l=b.templateId?await occurrence(c,b.lessonKey):await c.one(`SELECT m.* FROM cockpit_manual_lesson m
    WHERE m.lesson_key=? AND m.series_id IS NULL AND NOT EXISTS
    (SELECT 1 FROM cockpit_schedule_void v WHERE v.lesson_key=m.lesson_key)`,b.lessonKey);
  check(l && l.version===b.version && l.template_id===(b.templateId??null),409,'STALE_VERSION');
  check(await c.one('SELECT 1 FROM cockpit_plan WHERE student_id=? AND cockpit_enabled=1',l.student_id),403,'COCKPIT_DISABLED');
  check(l.status!=='completed',409,'COMPLETED_PROTECTED');
  materialize(c,l);
  c.change('INSERT INTO cockpit_schedule_void(lesson_key,actor_id,changed_at) VALUES(?,?,?)',b.lessonKey,c.id,c.now);
  return {needsConfirmation:true};
}

// The stable key ends in the original Monday, even after a cross-week move.
// Include reports on virtual weeks that have never had a manual row.
export async function impact(c,b) {
  const rule=!!b.seriesId;
  let from=b.lessonKey,until=null,w;
  if(rule){
    w=await c.one(`SELECT w.* FROM cp_week_versions w JOIN cockpit_plan p USING(student_id)
      WHERE w.series_id=? AND w.revision=? AND w.action<>'stop' AND w.voided_at IS NULL AND p.cockpit_enabled=1`,b.seriesId,b.version);
    check(w && (!b.templateId||b.templateId===w.template_id),409,'STALE_VERSION');
    const cut=b.operation==='voidRule'||b.operation==='cutoff'?w.cut_week:monday(b.week);
    from=occurrenceKey(w.series_id,cut);
    until=w.next_cut?occurrenceKey(w.series_id,w.next_cut):'manual:'+w.series_id+'-:';
    if(w.stop_on){
      const after=occurrenceKey(w.series_id,shiftDay(w.stop_on,6));
      if(after<until)until=after;
    }
    if(w.effective_to && w.effective_to<'9999-12-25'){
      const after=occurrenceKey(w.series_id,shiftDay(w.effective_to,7));
      if(after<until)until=after;
    }
  }
  const scope=key=>rule?key+'>=?1 AND '+key+'<?2':key+'=?1';
  const args=rule?[from,until]:[from];
  const openRows=`${scope('m.lesson_key')} AND m.status='scheduled'
    AND NOT EXISTS (SELECT 1 FROM cockpit_stage_choice sc WHERE sc.lesson_key=m.lesson_key)`;
  const counts=await c.one(`SELECT
    (SELECT count(*) FROM cockpit_manual_lesson WHERE ${scope('lesson_key')} AND status='completed') completed,
    (SELECT count(*) FROM cockpit_report WHERE ${scope('lesson_key')}) reports,
    (SELECT count(*) FROM cockpit_command WHERE operation='lesson-start' AND ${scope('entity_key')}) started,
    (SELECT count(*) FROM cockpit_manual_lesson m WHERE ${openRows}) exceptions`,...args);
  if(b.operation==='voidRule'){
    const {n}=await c.one(`SELECT count(*) n FROM cockpit_manual_lesson WHERE status='completed' AND
      (template_id=? OR (series_id=? AND origin_day>=? AND (? IS NULL OR origin_day<?)))`,
      w.template_id,w.series_id,w.cut_week,w.next_cut,w.next_cut);
    if(n)return {...counts,completed:n,protected:true,cut:w.cut_week,next:w.next_cut,stopOn:w.stop_on};
    c.change('INSERT INTO cockpit_schedule_void(template_id,actor_id,changed_at) VALUES(?,?,?)',w.template_id,c.id,c.now);
    c.queue(`INSERT INTO cockpit_schedule_void(lesson_key,actor_id,changed_at)
      SELECT lesson_key,?3,?4 FROM cockpit_manual_lesson m WHERE ${openRows}`,...args,c.id,c.now);
    c.assertSQL('changes()=?',counts.exceptions);
  }
  return {...counts,cut:w?.cut_week,next:w?.next_cut,stopOn:w?.stop_on};
}
