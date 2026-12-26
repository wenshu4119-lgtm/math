import {mathStock} from '../cockpit-live/math-catalog.mjs';
import {linkedSprint,prioritize} from '../cockpit-live/sprint.mjs';
import {scoreSources,sourceKey,nextMidnight,subjectScore,compareTotal,round,itemAlert,itemMeasurement} from '../cockpit-live/score-sources.mjs';
import {mathLayout} from '../cockpit-live/map.mjs';
import {hasWeekly} from '../cockpit-live/weekly-source.mjs';
import {requireThat} from './config.mjs';
import {calendar} from './config.mjs';
import {bookingSource} from '../cockpit-live/manual-transfer.mjs';
import {mathPaper, MATH_PAPER} from './paper.mjs';

// Never OR the account and profile columns. They can collide across students.
export async function studentIdentity(db,{accountId,sid}) {
  requireThat(Boolean(accountId)!==Boolean(sid),400,'INVALID_ID_NAMESPACE');
  return db.prepare(`SELECT u.id AS accountId,p.student_id AS sid
    FROM users u JOIN student_profiles p ON p.student_id=u.student_id
    WHERE u.role='student' AND u.status='active' AND p.access_role='student'
      AND u.id IS NOT NULL AND `+(accountId?'u.id=?':'p.student_id=?'))
    .bind(accountId || sid).first();
}

export async function checkStudent(db,actor,sid) {
  if (actor.role==='student') {
    const own=await studentIdentity(db,{accountId:actor.accountId});
    requireThat(own?.sid===sid,403,'SCOPE_DENIED');
  }
}

export const subjects=['cn','math','en','phys','chem','bio','hist','geo','politics'];

// Start with all required subjects, including those without an assignment.
// Count *all* active owners before restricting to the current teacher.
const rosterSql=`WITH enrolled AS (
  SELECT p.student_id sid,p.display_alias name,c.label,c.goal_total goal,c.first_end firstEnd,c.start_on startOn,c.version planVersion
  FROM cockpit_plan c JOIN student_profiles p ON p.student_id=c.student_id
  JOIN users u ON u.student_id=p.student_id
  WHERE c.cockpit_enabled=1 AND p.access_role='student' AND u.role='student' AND u.status='active' AND u.id IS NOT NULL
    AND (?1 IS NULL OR p.student_id=?1)
), required AS (SELECT student_id sid,subject FROM cp_subject), owners AS (
  SELECT student_id,subject,count(DISTINCT teacher_id) n,min(teacher_id) tid,min(teacher_name) teacherName
  FROM cp_assignment GROUP BY student_id,subject
)
SELECT e.sid,e.name,e.label,e.goal,e.firstEnd,e.startOn,e.planVersion,r.subject,p.target_score target,d.day_type dayType,d.audit,
  CASE WHEN o.n=1 THEN o.tid END teacherId,CASE WHEN o.n=1 THEN o.teacherName END teacherName,
  CASE WHEN o.n IS NULL THEN 'OWNER_MISSING' WHEN o.n>1 THEN 'OWNER_AMBIGUOUS' END issue
FROM enrolled e LEFT JOIN required r ON r.sid=e.sid
LEFT JOIN owners o ON o.student_id=e.sid AND o.subject=r.subject
LEFT JOIN user_subject_plans p ON p.user_id=e.sid AND p.subject=r.subject
LEFT JOIN cockpit_day d ON d.student_id=e.sid AND d.subject=r.subject AND d.day=?2
WHERE (?3 IS NULL OR (o.n=1 AND o.tid=?3)) AND (?4 IS NULL OR r.subject=?4)
ORDER BY e.sid,r.subject`;

export async function roster(db,{date,sid=null,teacher=null,subject=null}) {
  const {results}=await db.prepare(rosterSql).bind(sid,date,teacher,subject).all();
  if (teacher && subject) requireThat(results.length,403,'SCOPE_DENIED');
  const students=new Map();
  for (const row of results) {
    const {sid,name,label,goal,firstEnd,startOn,planVersion,...course}=row;
    if (!students.has(sid)) students.set(sid,{sid,name,label,firstEnd,startOn,planVersion,goal:teacher?null:goal,courses:[]});
    if (course.subject) students.get(sid).courses.push(course);
  }
  return [...students.values()];
}

export async function bookings(db,date,sid=null) {
  const cover=await hasWeekly(db)?"EXISTS(SELECT 1 FROM cp_weekly_cover x WHERE x.lesson_key=b.lesson_id AND b.source='manual')":'0';
  return (await db.prepare(`SELECT student_id sid,teacher_id teacherId,subject,${cover} cover,
    start_minute start,end_minute end,source,lesson_id lessonId
    FROM ${await bookingSource(db,date)} b WHERE lesson_date=?1 AND (?2 IS NULL OR student_id=?2)
    ORDER BY start_minute`).bind(date,sid).all()).results;
}

function appointment(b) {
  return {sid:b.sid,teacherId:b.teacherId,subject:b.subject,start:b.start,end:b.end,
    ...(b.cover?{cover:true}:{}),lessonKey:b.source==='score' ? 'score:'+b.lessonId : b.source==='manual'?b.lessonId:null,report:null};
}
const owns=(c,b)=>c.subject===b.subject && c.teacherId===b.teacherId;
function minutes(rows,windows) {
  let used=0;
  for(const [start,end] of windows) {
    let cursor=start;
    for(const row of rows) {
      used+=Math.max(0,Math.min(end,row.end)-Math.max(cursor,row.start));
      cursor=Math.max(cursor,row.end);
    }
  }
  return used;
}

export async function profile(db,actor,sid,date,subject,config,paperOnly=false,paper=MATH_PAPER) {
  await checkStudent(db,actor,sid);
  const teacher=actor.role==='teacher' ? actor.accountId : null;
  const [student]=await roster(db,{date,sid,teacher});
  requireThat(student,actor.role==='admin'?404:403,actor.role==='admin'?'NOT_FOUND':'SCOPE_DENIED');
  const courses=student.courses.filter(c=>!subject || c.subject===subject);
  requireThat(!subject || courses.length,403,'SCOPE_DENIED');
  // A subject tab narrows the schedule, not the student's overall target.
  const math=student.courses.find(c=>c.subject==='math');
  const values=await scoreSources(db,sid,nextMidnight(date));
  if(actor.role!=='admin')for(const state of values.values()){
    for(const e of state.manual.values())e.reason='';
    if(state.report)delete state.report.items;
  }
  let board=null;
  if (math) {
    try {board=await mathPaper(db,sid,date,paper,values);}
    catch (e) {if (paperOnly || e.message!=='PAPER_NOT_FOUND') throw e;}
  }
  const sprint=math&&board&&date===config.today&&paper===MATH_PAPER?await linkedSprint(db,sid,board):null;
  if(sprint)math.target=sprint.goal;
  // The early score-only schema has no five-step assignment inventory.
  if(board&&paper===MATH_PAPER&&(sprint||await db.prepare("SELECT 1 FROM sqlite_schema WHERE name='cp_rollout'").first())){
    const catalog={one:(sql,...args)=>db.prepare(sql).bind(...args).first()};
    const ids=sprint?.focus??board.targets.map(s=>s.slotId);
    const usable=new Set();
    for(const id of ids){
      if(parseInt(id,10)!==19&&(await mathStock(catalog,id)).same>0)usable.add(id);
    }
    if(sprint)sprint.focus=sprint.focus.filter(id=>usable.has(id));
    const candidates=sprint?prioritize(board.slots,sprint.focus.map(slotId=>({slotId}))):board.targets;
    board.targets=candidates.filter(s=>usable.has(s.slotId)).slice(0,2).map(s=>{
      const gain=s.gain??s.points;
      return {...s,cards:Math.min(4,Math.ceil(gain/2)),questions:Math.min(8,gain+1)};
    });
  }
  if (paperOnly) {
    requireThat(board,403,'SCOPE_DENIED');
    return {...board,target:math.target,gap:math.target!=null && board.expected!=null ? math.target-board.expected : null};
  }
  const all=await bookings(db,date,sid);
  const lessons=all.map(b=>{
    const course=courses.find(c=>c.subject===b.subject);
    if (!course || (teacher && !owns(course,b))) return {start:b.start,end:b.end,busy:true};
    return {...appointment(b),issue:b.cover||owns(course,b)?null:'RESERVATION_OWNER_MISMATCH'};
  });
  const bySubject=courses.map(c=>{
    const grade=subjectScore(c.subject,values.get(sourceKey(sid,c.subject)),board);
    return {...c,...grade,...(c.subject==='math'&&sprint?{sprint}:{}),gap:grade.expected!==null && c.target!==null ? round(c.target-grade.expected) : null,
      uncleared:null,targets:c.subject==='math' ? board?.targets ?? null : null};
  });
  const scores=student.courses.map(c=>subjectScore(c.subject,values.get(sourceKey(sid,c.subject)),board));
  const known=scores.filter(s=>s.expected!==null);
  const covered=known.length?round(known.reduce((n,s)=>n+s.expected,0)):null;
  const complete=known.length>0 && known.length===student.courses.length;
  // Subject targets are planning references only, even when all are filled in.
  const target=Number.isFinite(student.goal)&&student.goal>0 ? student.goal : null;
  const lessonMinutes=minutes(all,config.windows);
  return {sid,countdown:calendar(config.today,student.firstEnd,config.examDate),name:student.name,label:student.label,
    total:teacher ? null : {target,expected:covered,coveredSubjects:known.length,comparison:compareTotal(scores),
      subjects:student.courses.length,gap:complete && target!==null ? round(target-covered):null,
      achievement:complete && target>0 ? covered/target:null,change:null},
    subjects:bySubject,schedule:{date,lessonMinutes,netStudyMinutes:config.schoolMinutes-lessonMinutes,lessons},
    execution:{tasks:null,loadMinutes:null,quality:null,completion:null,verification:null}};
}

// Phase 1 exposes only calendar bounds and known day records. No task generation.
export async function studyCalendar(db,actor,sid,subject,config,from,to,withTasks=false) {
  await checkStudent(db,actor,sid);
  const teacher=actor.role==='teacher'?actor.accountId:null;
  const [person]=await roster(db,{date:config.today,teacher,sid,subject});
  requireThat(person,403,'SCOPE_DENIED');
  const {start,endInclusive}=config.calendar;
  requireThat(start<=from && from<=to && to<=endInclusive,422,'INVALID_CALENDAR_RANGE');
  const allowed=person.courses.map(c=>c.subject);
  const {results}=await db.prepare(`SELECT day,subject,day_type dayType,audit FROM cockpit_day
    WHERE student_id=? AND day BETWEEN ? AND ? AND subject IN (SELECT value FROM json_each(?))
    ORDER BY day,subject`).bind(sid,from,to,JSON.stringify(allowed)).all();
  const jobs=withTasks?(await db.prepare(`SELECT d.day,d.subject,d.card,d.qty,d.minutes,d.track,
    d.system_light systemLight,d.latest_grade grade,d.first_at submitted,d.due_at dueAt,t.title,
    s.question_no number,s.part,s.topic,s.tier FROM cockpit_v_daily d JOIN cockpit_task t USING(task_id)
    LEFT JOIN cockpit_slot s ON s.slot_id=t.slot_id WHERE d.student_id=? AND d.day BETWEEN ? AND ?
    AND d.subject IN (SELECT value FROM json_each(?)) AND (? IS NULL OR d.owner_id=?)
    ORDER BY d.day,d.due_at`).bind(sid,from,to,JSON.stringify(allowed),teacher,teacher).all()).results:[];
  const days=[];
  for (let ms=Date.parse(from);ms<=Date.parse(to);ms+=86400000) {
    const date=new Date(ms).toISOString().slice(0,10);
    const records=results.filter(r=>r.day===date);
    days.push({date,records:records.length?records:null,...(withTasks?{jobs:jobs.filter(j=>j.day===date)}:{})});
  }
  return {sid,start,endInclusive,endExclusive:config.examDate,windowDays:config.calendar.days,days};
}

export async function overview(db,date) {
  const training=new Set((await db.prepare('SELECT student_id FROM cp_training WHERE day=?').bind(date).all()).results.map(r=>r.student_id));
  const students=(await roster(db,{date})).filter(s=>training.has(s.sid));
  const population=new Map(students.map(s=>[s.sid,s]));
  const lessons=(await bookings(db,date)).filter(b=>population.get(b.sid)?.courses.some(c=>c.subject===b.subject));
  const issues=[];
  for (const s of students) {
    if (!s.courses.length) issues.push({sid:s.sid,subject:null,code:'SUBJECT_MISSING'});
    for (const c of s.courses) if (c.issue) issues.push({sid:s.sid,subject:c.subject,code:c.issue});
  }
  for (const b of lessons) {
    if (!b.cover&&!population.get(b.sid).courses.some(c=>owns(c,b)))
      issues.push({sid:b.sid,subject:b.subject,code:'RESERVATION_OWNER_MISMATCH'});
  }
  const states=await scoreSources(db,null,nextMidnight(date));
  const actualLayout=(await db.prepare("SELECT slot_id,section,points FROM cockpit_slot WHERE subject='math' AND paper='math-v1'").all()).results;
  const layout=actualLayout.length?actualLayout:mathLayout;
  const deviations=[];
  for(const s of students){
    const scores=s.courses.map(c=>{
      const state=states.get(sourceKey(s.sid,c.subject));
      const marks=c.subject==='math'&&state?layout.map(q=>({
        id:q.slot_id,manual:state.manual.get(q.slot_id)?.manual,points:q.points,
        actual:itemMeasurement(state,{slotId:q.slot_id,section:q.section,points:q.points})})):[];
      const complete=marks.length>0&&marks.every(m=>m.manual!=null);
      const value=subjectScore(c.subject,state,{manualComplete:complete,manual:complete?marks.reduce((n,m)=>n+m.manual,0):null});
      const slots=marks.filter(m=>itemAlert(m.manual,m.actual,m.points)).map(m=>m.id);
      if(value.alert||slots.length)deviations.push({sid:s.sid,subject:c.subject,slots,delta:value.alert?value.delta:null});
      return value;
    });
    const total=compareTotal(scores);
    if(total.alert)deviations.push({sid:s.sid,subject:null,delta:total.delta,slots:[]});
  }
  return {activeStudents:students.length,lessonCount:lessons.length,deviations,
    estimateStudents:new Set(deviations.map(d=>d.sid)).size,
    pendingAuditStudents:students.filter(s=>s.courses.some(c=>c.audit==='pending' && c.dayType==='study')).length,
    missingReports:null,offTarget:null,uncleared:null,overdue:null,pendingVerification:null,
    daily:null,homework:null,issues};
}

export async function teachers(db,date,subject,tid) {
  const staff=(await db.prepare(`SELECT id tid,display_name name FROM users
    WHERE role='teacher' AND status='active' AND substr(student_id,1,4)<>'mkt_'
    AND (?1 IS NULL OR id=?1) ORDER BY id`).bind(tid).all()).results;
  if (tid) requireThat(staff.length,404,'NOT_FOUND');
  const people=await roster(db,{date,subject,teacher:tid});
  const lessons=await bookings(db,date);
  const result=staff.map(t=>{
    const students=people.map(s=>({sid:s.sid,name:s.name,label:s.label,firstEnd:s.firstEnd,startOn:s.startOn,
      courses:s.courses.filter(c=>c.teacherId===t.tid)})).filter(s=>s.courses.length);
    const schedule=lessons.filter(b=>b.teacherId===t.tid &&
      (b.cover&&(!subject||subject===b.subject)||students.some(s=>s.sid===b.sid && s.courses.some(c=>owns(c,b))))).map(appointment);
    return {...t,studentCount:students.length,lessonCount:schedule.length,
      ...(tid?{students,schedule,quality:null,reportRate:null,pendingGrades:null,
        pendingAudit:students.filter(s=>s.courses.some(c=>c.audit==='pending' && c.dayType==='study')).length}:{})};
  });
  return tid ? result[0] : result;
}
