import {openDaily} from '../cockpit-live/five-steps.mjs';
import {publicTaskNote} from '../cockpit-live/task-note.mjs';
import {check,text} from './base.mjs';
import {validateDate} from '../cockpit-phase1/config.mjs';

const totals=`WITH f AS (
  SELECT * FROM cockpit_v_daily v WHERE day=?1
    AND (?2 IS NULL OR student_id=?2)
    AND (?3 IS NULL OR subject=?3)
    AND (?4 IS NULL OR (owner_id=?4 AND ?4=(
      SELECT CASE WHEN count(*)=1 THEN min(l.teacher_id) END FROM cp_assignment l
      WHERE l.student_id=v.student_id AND l.subject=v.subject)))
), x AS (
  SELECT *,track='system' AS sys,track='teacher' AS hw,
    first_at IS NOT NULL AS done,
    (track='teacher' AND latest_at IS NOT NULL AND latest_grade IS NULL) AS waiting,
    (track='teacher' AND first_at IS NULL AND due_at<?5) AS overdue
  FROM f
)
SELECT count(*) AS total,
 count(*) FILTER(WHERE first_at<=due_at) AS on_time,
 count(*) FILTER(WHERE sys) AS daily,
 count(*) FILTER(WHERE sys AND done) AS daily_done,
 count(*) FILTER(WHERE sys AND first_at<=due_at) AS daily_timely,
 count(*) FILTER(WHERE sys AND system_light='green') AS green,
 count(*) FILTER(WHERE sys AND first_green_at IS NOT NULL) AS ever_green,
 count(*) FILTER(WHERE sys AND card='review' AND done) AS reviews,
 count(*) FILTER(WHERE sys AND card='review' AND system_light='green') AS reviews_passed,
 count(*) FILTER(WHERE hw) AS homework,
 count(*) FILTER(WHERE hw AND done) AS sent,
 count(*) FILTER(WHERE hw AND first_at<=due_at) AS sent_timely,
 count(*) FILTER(WHERE hw AND first_grade IS NOT NULL) AS graded,
 count(*) FILTER(WHERE hw AND first_grade IN ('green','yellow')) AS standard,
 count(*) FILTER(WHERE hw AND first_grade IS NOT NULL AND slot_id=recommended_id) AS hits,
 count(*) FILTER(WHERE hw AND first_grade IS NOT NULL AND is_variant=1) AS variants,
 count(*) FILTER(WHERE hw AND first_grade='green' AND is_variant=1) AS variants_passed,
 count(*) FILTER(WHERE hw AND first_grade='red') AS red,
 count(*) FILTER(WHERE hw AND first_grade='red' AND red_items>0
   AND cases_linked=red_items AND cases_closed=red_items) AS corrected,
 coalesce(sum(red_items) FILTER(WHERE hw AND first_grade='red'),0) AS red_questions,
 coalesce(sum(cases_closed) FILTER(WHERE hw AND first_grade='red' AND cases_linked=red_items),0) AS closed_questions,
 count(*) FILTER(WHERE waiting) AS pending,
 count(*) FILTER(WHERE waiting AND ?5>latest_at+86400) AS grade_backlog,
 count(*) FILTER(WHERE waiting AND last_round>1) AS pending_recheck,
 count(*) FILTER(WHERE overdue) AS late,
 count(DISTINCT student_id) FILTER(WHERE sys AND NOT done) AS daily_open_people,
 count(DISTINCT student_id) FILTER(WHERE waiting OR overdue) AS homework_open_people
FROM x;`;
const distribution=`WITH cell AS (
 SELECT subject,card,sum(qty) AS units,sum(minutes) AS mins
 FROM cockpit_v_daily v
 WHERE day=?1 AND student_id=?2
 AND (?3 IS NULL OR subject=?3)
 AND (?4 IS NULL OR (owner_id=?4 AND ?4=(
   SELECT CASE WHEN count(*)=1 THEN min(l.teacher_id) END FROM cp_assignment l
   WHERE l.student_id=v.student_id AND l.subject=v.subject)))
 GROUP BY subject,card
)
SELECT 'cell' AS level,subject,card,units,mins FROM cell
UNION ALL SELECT 'subject',subject,NULL,sum(units),sum(mins) FROM cell GROUP BY subject
UNION ALL SELECT 'card',NULL,card,sum(units),sum(mins) FROM cell GROUP BY card
UNION ALL SELECT 'all',NULL,NULL,coalesce(sum(units),0),coalesce(sum(mins),0) FROM cell;`;
const ratio=(n,d)=>d===0?null:n/d;

async function params(c,p) {
  const student=p.sid??(c.role==='student'?c.studentId:null);
  const teacher=c.role==='teacher'?c.id:null;
  const subject=p.subject??null;
  if (c.role==='student') check(student===c.studentId,403,'SCOPE_DENIED');
  if(student) await c.enabled(student,subject);
  if (teacher) {
    check(await c.one(`SELECT 1 FROM cp_assignment l WHERE teacher_id=?
      AND (? IS NULL OR student_id=?) AND (? IS NULL OR subject=?)
      AND 1=(SELECT count(*) FROM cp_assignment a WHERE a.subject=l.subject AND a.student_id=l.student_id)`,
      teacher,student,student,subject,subject),403,'SCOPE_DENIED');
  }
  return {student,teacher,subject,day:validateDate(p.date??c.config.today)};
}

export async function stats(c,p) {
  const args=await params(c,p);
  const v=await c.one(totals,args.day,args.student,args.subject,args.teacher,c.now);
  if(args.teacher&&c.live&&args.day===c.config.today){
    const ids=await openDaily(c,args);
    if(ids){v.daily_open_people=ids.length;v.dailyOpenSids=ids;}
  }
  return {...v,onTimeRate:ratio(v.on_time,v.total),dailyCompletion:ratio(v.daily_done,v.daily),
    dailyOnTime:ratio(v.daily_timely,v.daily),autoPass:ratio(v.green,v.daily_done),
    sentRate:ratio(v.sent,v.homework),gradedRate:ratio(v.graded,v.sent),standardRate:ratio(v.standard,v.graded),
    correctionRate:ratio(v.closed_questions,v.red_questions)};
}
export async function today(c,p) {
  const args=await params(c,p);
  check(text(args.student),400,'SCOPE_REQUIRED');
  const rows=await c.all(distribution,args.day,args.student,args.subject,args.teacher);
  const group=level=>rows.filter(x=>x.level===level);
  return {date:args.day,...group('all')[0],subjects:group('subject'),
    cards:['review','recite','practice'].map(card=>({card,units:0,mins:0,
      ...group('card').find(x=>x.card===card),cells:group('cell').filter(x=>x.card===card)})),stats:await stats(c,p)};
}

export async function detail(c,id) {
  const t=await c.task(id);
  const v=await c.one('SELECT * FROM cockpit_v_daily WHERE task_id=?',id);
  const last=await c.one('SELECT receipt,answer_json FROM cockpit_submission WHERE task_id=? ORDER BY round_no DESC LIMIT 1',id);
  const pending=t.track==='teacher' && !!last && !v?.latest_grade;
  const overdue=t.track==='teacher' && !!v && !last && c.now>t.due_at;
  return {taskId:id,sid:t.student_id,subject:t.subject,track:t.track,source:t.source,slotId:t.slot_id,...publicTaskNote(t,c.role!=='student'),
    ...(c.live && t.state==='released'?{prompts:await c.live.prompts(c,t)}:{}),
    title:t.title,materialId:t.material_id,card:t.card,day:t.day,qty:t.qty,minutes:t.minutes,
    dueAt:t.due_at,state:t.state,version:t.version,ownerId:t.owner_id,itemKeys:JSON.parse(t.item_keys),
    segments:await c.all('SELECT start_min start,end_min end,due_min due FROM cockpit_segment WHERE task_id=? ORDER BY ordinal',id),
    light:v?.latest_grade??v?.system_light??null,round:v?.last_round??0,receipt:last?.receipt??null,
    answer:last?.answer_json?JSON.parse(last.answer_json).answer:null,pending,overdue,
    openCases:v?v.cases_linked-v.cases_closed:null,
    correctionClosed:v?.cases_linked ? v.cases_linked===v.cases_closed &&
      (!v.red_items || v.red_items===v.cases_linked) : null};
}

export async function tasks(c,p) {
  const {student,teacher,subject,day}=await params(c,p);
  if(p.compact==='1'){
    // Scope once for the roster and fetch only the fields needed for rows.
    // Never bulk-load answer bodies, prompts, or unsubmitted drafts.
    const rows=await c.all(`SELECT t.task_id taskId,t.student_id sid,t.subject,t.title,t.track,t.card,t.source,t.state,t.note,t.slot_id slotId,
      t.qty,t.minutes,t.day,t.version,t.due_at dueAt,v.first_at firstAt,v.latest_grade grade,v.system_light autoLight,
      v.cases_linked-v.cases_closed openCases,
      (SELECT json_group_array(json_object('start',s.start_min,'end',s.end_min,'due',s.due_min))
        FROM cockpit_segment s WHERE s.task_id=t.task_id) AS parts
      FROM cockpit_task t JOIN cp_subject a ON a.student_id=t.student_id AND a.subject=t.subject
      LEFT JOIN cockpit_v_daily v ON v.task_id=t.task_id
      WHERE (t.day=?1 OR (?6=1 AND t.day<?1 AND v.task_id IS NOT NULL AND
       ((t.track='teacher' AND (v.first_at IS NULL OR v.latest_grade IS NULL)) OR v.cases_linked>v.cases_closed)))
      AND (?2 IS NULL OR t.student_id=?2) AND (?3 IS NULL OR t.subject=?3)
      AND (?4 IS NULL OR (t.owner_id=?4 AND ?4=(SELECT CASE WHEN count(*)=1 THEN min(teacher_id) END FROM cp_assignment l
        WHERE l.student_id=t.student_id AND l.subject=t.subject)))
      AND (t.state='released' OR (t.state='planned' AND ?5='teacher')) ORDER BY t.day DESC,t.due_at`,
      day,student,subject,teacher,c.role,Number(p.backlog==='1'));
    return rows.map(({parts,firstAt,grade,autoLight,note,...row})=>({...row,...publicTaskNote({...row,note}),segments:JSON.parse(parts),
      submitted:firstAt!==null,light:grade??autoLight,pending:row.track==='teacher'&&firstAt!==null&&!grade,
      overdue:row.state==='released'&&row.track==='teacher'&&firstAt===null&&row.dueAt<c.now}));
  }
  const ids=await c.all(`SELECT t.task_id FROM cockpit_task t WHERE EXISTS(SELECT 1 FROM cp_subject z WHERE z.student_id=t.student_id AND z.subject=t.subject) AND day=? AND (? IS NULL OR student_id=?)
    AND (? IS NULL OR subject=?) AND (? IS NULL OR (owner_id=? AND 1=(SELECT count(*) FROM cp_assignment a
      WHERE a.student_id=t.student_id AND a.subject=t.subject) AND EXISTS(SELECT 1 FROM cp_assignment a
      WHERE a.student_id=t.student_id AND a.subject=t.subject AND a.teacher_id=?)))
    AND (state<>'draft' OR created_by=?) AND (?<>'student' OR state='released') ORDER BY created_at,task_id`,
    day,student,student,subject,subject,teacher,teacher,teacher,teacher,c.role);
  return (await Promise.all(ids.map(x=>detail(c,x.task_id)))).filter(t=>(!p.track||t.track===p.track) &&
    (!p.status || p.status==='all' || ({pending:t.pending,late:t.overdue,correction:t.openCases>0,
      open:t.state==='released'&&!t.receipt})[p.status]));
}
