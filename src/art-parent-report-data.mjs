import { addDaysIso } from '../art-sprint-engine.mjs';
import { artRecitationReviewTotalsStatement } from './art-recitation-cycle.mjs';
import { artCycleAt, artStudyAnchorDate, artStudyDayAt, artStudyWeek } from './art-study-cycle.mjs';
import { GAOKAO_WEEKLY_BLUEPRINTS, selectGaokaoWeeklySubjects, weeklySubject } from './art-gaokao-weekly-blueprints.mjs';

const LABELS = { cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物' };
const COURSES = [
  { key:'100d', starts:'start100d', progress:'art_100d_progress', items:'art_100d_items', until:100 },
  { key:'100d-review', starts:'start100d', progress:'art_100d_review_progress', items:'art_100d_review_items', until:120 },
  { key:'120d', starts:'start120d', progress:'art_120d_progress', items:'art_120d_questions', until:120 }
];
const courseSubject = weeklySubject;
const scopeKey = (course, day, subject) => [course,day,courseSubject(subject)].join('/');
const within = (day, start, end) => typeof day === 'string' && day >= start && day <= end;
const earlier = (a, b) => a < b ? a : b;

function jsonList(value) {
  try { const parsed = JSON.parse(value || '[]'); return Array.isArray(parsed) ? parsed : []; }
  catch { return []; }
}

export const ART_PARENT_STUDENT_FIELDS = `u.id,u.student_id,u.subject_keys_json,p.display_alias,
  a.start_date AS start100d,b.start_date AS start120d,
  ap.profile_id,ap.start_date AS profileStart,ap.selected_subjects_json AS profileSubjects`;
export const ART_PARENT_STUDENT_JOINS = `JOIN student_profiles p ON p.student_id=u.student_id
  LEFT JOIN art_100d_enrollments a ON a.student_id=u.student_id
  LEFT JOIN art_120d_enrollments b ON b.student_id=u.student_id
  LEFT JOIN art_student_profiles ap ON ap.profile_id=(
    SELECT s.profile_id FROM art_student_profiles s WHERE s.student_id=u.student_id AND s.is_demo=0
      AND s.study_mode='full_time' ORDER BY s.updated_at DESC,s.created_at DESC,s.profile_id DESC LIMIT 1
  )`;
export const ART_PARENT_STUDY_START_SQL = `COALESCE(b.start_date,a.start_date,
  date(ap.start_date, printf('%+d days', 2 - CASE strftime('%w',ap.start_date)
    WHEN '0' THEN 7 ELSE CAST(strftime('%w',ap.start_date) AS INTEGER) END)))`;

export function parentStudentView(student) {
  return { id:student.student_id, alias:student.display_alias || '学员' };
}

function getDay(startDate, date, course) {
  if (!startDate) return null;
  const day = artStudyDayAt(startDate,date);
  return day && day <= course.until && (course.key !== '100d-review' || day > 100) ? day : null;
}

function rows(db, sql, ...params) {
  return db.prepare(sql).bind(...params).all().then(value => value.results || []);
}

function missing(error, table) {
  return String(error?.message).includes('no such table: ' + table);
}

function periodDays(schedule) {
  if (!schedule) return [];
  return Array.from({length:7}, (_, i) => addDaysIso(schedule.startDate,i));
}

async function taskCounts(db, student, dates) {
  const totals = new Map();
  await Promise.all(COURSES.map(async course => {
    const days = dates.map(date => getDay(student[course.starts],date,course)).filter(Boolean);
    if (!days.length) return;
    const grouped = await rows(db,`SELECT day_index,subject_key,COUNT(*) AS total FROM ${course.items}
      WHERE day_index IN (SELECT value FROM json_each(?)) ${course.key === '100d-review' ? 'AND student_id=?' : ''}
      GROUP BY day_index,subject_key`,JSON.stringify(days),...(course.key === '100d-review' ? [student.student_id] : []));
    for (const row of grouped) totals.set(scopeKey(course.key,row.day_index,row.subject_key),Number(row.total));
    if (course.key === '100d-review') {
      const assigned=new Set(grouped.map(row=>row.day_index));
      await Promise.all(days.filter(day=>!assigned.has(day)).map(async day=>{
        const result=await artRecitationReviewTotalsStatement(db,student.student_id,day).all();
        for (const row of result.results || []) {
          totals.set(scopeKey(course.key,day,row.subject_key),Number(row.total));
        }
      }));
    }
  }));
  return totals;
}

async function paperEvidence(db, student, dates, from, cutoff) {
  const result = await Promise.all(COURSES.map(async course => {
    const days = dates.map(date => getDay(student[course.starts],date,course)).filter(Boolean);
    if (!student[course.starts]) return [];
    return rows(db,`SELECT day_index,subject_key,total,light,wrong_ids,version,last_attempt_on AS day,
      COALESCE(json_extract(last_submission_json,'$.mode'),'paper') AS mode
      FROM ${course.progress} WHERE student_id=? AND last_attempt_on<=?
      AND (day_index IN(SELECT value FROM json_each(?)) OR (version>1 AND last_attempt_on>=?))`,
      student.student_id,cutoff,JSON.stringify(days),from).then(group => group.map(row => ({...row,course:course.key})));
  }));
  return result.flat();
}

async function digitalEvidence(db, student, dates, from, cutoff) {
  const dayLists = COURSES.map(course => JSON.stringify(dates.map(date => getDay(student[course.starts],date,course)).filter(Boolean)));
  return rows(db,`WITH submitted AS (
    SELECT course, day_index, subject_key, submitted_at, progress_version+1 AS version, mode,
      COALESCE(json_extract(result_json,'$.wrongIds'),'[]') AS wrong_ids,
      json_extract(result_json,'$.light') AS light, json_extract(result_json,'$.total') AS total
      FROM art_quiz_attempts WHERE student_id=?1 AND state='submitted'
    UNION ALL
    SELECT '100d-review',day_index,subject_key,submitted_at,progress_version+1,mode,
      COALESCE(json_extract(result_json,'$.wrongIds'),'[]'),json_extract(result_json,'$.light'),json_extract(result_json,'$.total')
      FROM art_100d_review_attempts WHERE student_id=?1 AND state='submitted'
  ), history AS (
    SELECT *,date(submitted_at,'+8 hours') AS day,LAG(wrong_ids) OVER (
      PARTITION BY course,day_index,subject_key ORDER BY version,submitted_at) AS prior_wrong
    FROM submitted
  ) SELECT * FROM history WHERE day<=?2 AND (day>=?3 OR
    (course='100d' AND day_index IN (SELECT value FROM json_each(?4))) OR
    (course='100d-review' AND day_index IN (SELECT value FROM json_each(?5))) OR
    (course='120d' AND day_index IN (SELECT value FROM json_each(?6))))
  ORDER BY version,submitted_at`,student.student_id,cutoff,from,...dayLists);
}

function task(planned, row, reviewed) {
  if (!planned) return null;
  const completed = Number(row?.total || 0);
  const wrong = completed ? Math.min(completed,jsonList(row.wrong_ids).length) : null;
  const correct = completed ? completed - wrong : 0;
  return { planned, completed, correct, wrong, accuracy:completed ? Math.round(correct*100/completed) : null,
    light:completed && ['green','yellow','red'].includes(row.light) ? row.light : 'gray', reviewed };
}

function latestEvidence(evidence, cutoff) {
  const latest = new Map();
  for (const item of evidence) {
    if (item.day > cutoff) continue;
    const key = scopeKey(item.course,item.day_index,item.subject_key);
    if (!latest.has(key) || latest.get(key).version <= item.version) latest.set(key,item);
  }
  return latest;
}

function reportDay({ student, subjects, date, totals, evidence, actions, startDate }) {
  const now = startDate ? artCycleAt(startDate,date) : null;
  const latest = latestEvidence(evidence,date);
  const reviewedToday = latestEvidence(actions.filter(item=>item.day===date && item.mode==='wrong_only'),date);
  const subjectRows = subjects.map(subject => {
    const courses = COURSES.map(course => {
      const day = getDay(student[course.starts],date,course);
      const key = scopeKey(course.key,day,subject);
      const review = reviewedToday.get(key);
      const reviewed = Boolean(review && !jsonList(review.wrong_ids).length);
      return task(totals.get(key),latest.get(key),reviewed);
    });
    return { subject,label:LABELS[subject],recitation:courses[0] || courses[1],foundation:courses[2] };
  }).filter(row => row.recitation || row.foundation);
  const tasks = subjectRows.flatMap(row => [row.recitation,row.foundation].filter(Boolean));
  const planned = tasks.reduce((sum,row) => sum+row.planned,0);
  const completed = tasks.reduce((sum,row) => sum+Math.min(row.planned,row.completed),0);
  const reviewed = subjects.flatMap(subject => {
    const matching = [...reviewedToday.values()].filter(row => courseSubject(row.subject_key) === subject);
    return matching.length ? [{ subject, label:LABELS[subject],
      complete:matching.every(row => !jsonList(row.wrong_ids).length) }] : [];
  });
  return { date, dayIndex:now?.dayIndex ?? null, rest:now?.rest ?? false, planned, completed,
    percent:planned ? Math.round(completed*100/planned) : null,
    sealed:tasks.length>0 && tasks.every(row => row.completed>=row.planned && row.light==='green'), subjects:subjectRows, reviewed };
}

function correctedThings(actions, subjects, start, end) {
  const corrections = new Set();
  for (const event of actions) {
    if (!within(event.day,start,end) || !subjects.includes(courseSubject(event.subject_key))) continue;
    const remaining = new Set(jsonList(event.wrong_ids));
    for (const id of jsonList(event.prior_wrong)) {
      if (!remaining.has(id)) corrections.add(`${event.course === '100d-review' ? '100d' : event.course}:${id}`);
    }
  }
  return corrections;
}

async function reviewAndLights(db, student, subjects, start, end) {
  if (!student.profile_id || start > end || !subjects.length) return { corrected:[],newGreen:0,weak:[] };
  const legacy = { phys:'physics',chem:'chemistry',bio:'biology' };
  const allowed = JSON.stringify(subjects.flatMap(key=>legacy[key] ? [key,legacy[key]] : [key]));
  const [lights, corrected] = await Promise.all([
    rows(db,`WITH lights AS (
      SELECT node_id,subject_key,node_title,current_light,sort_order,need_teacher,
        CASE WHEN length(cleared_at)=10 THEN cleared_at ELSE date(cleared_at,'+8 hours') END AS cleared,
        CASE WHEN length(red_since_at)=10 THEN red_since_at ELSE date(red_since_at,'+8 hours') END AS red_since,
        date(updated_at,'+8 hours') AS updated
      FROM art_node_light_table WHERE profile_id=? AND subject_key IN(SELECT value FROM json_each(?))
    ) SELECT * FROM lights WHERE current_light='red' OR (current_light='green' AND cleared BETWEEN ? AND ?)
      ORDER BY CASE WHEN current_light='red' THEN 0 ELSE 1 END,need_teacher DESC,red_since,sort_order,node_id`,
      student.profile_id,allowed,start,end),
    rows(db,`SELECT q_id FROM art_wrong_book WHERE profile_id=? AND subject_key IN(SELECT value FROM json_each(?))
      AND status='cleared' AND date(updated_at,'+8 hours') BETWEEN ? AND ?`,student.profile_id,allowed,start,end)
  ]);
  const weak=lights.filter(row=>row.current_light==='red' && row.node_title &&
    (row.red_since || row.updated) <= end && row.updated <= end).slice(0,3)
    .map(row=>({subject:courseSubject(row.subject_key),label:LABELS[courseSubject(row.subject_key)],title:row.node_title}));
  return { corrected:corrected.map(row=>row.q_id),
    newGreen:new Set(lights.filter(row=>row.current_light==='green').map(row=>row.node_id)).size, weak };
}

async function examReport(db, student, subjects, week, configured) {
  if (week > 20 || !configured) return null;
  let evidence;
  try {
    evidence = await rows(db,`SELECT subject_key,week_index,status,score,total_points,graded_at
      FROM art_gaokao_weekly_attempts WHERE student_id=? AND week_index BETWEEN ? AND ?`,student.student_id,Math.max(week-1,1),week);
  } catch (error) {
    if (!missing(error,'art_gaokao_weekly_attempts')) throw error;
    evidence = [];
  }
  const report = subjects.map(subject=>{
    const now=evidence.find(row=>row.subject_key===subject && row.week_index===week);
    const prior=evidence.find(row=>row.subject_key===subject && row.week_index===week-1);
    const score=now?.status==='graded' && Number.isFinite(now?.score) ? now.score : null;
    const previousScore=prior?.status==='graded' && Number.isFinite(prior?.score) ? prior.score : null;
    const max=now?.total_points || GAOKAO_WEEKLY_BLUEPRINTS[subject].totalPoints;
    const previousMax=previousScore===null ? null : prior.total_points;
    const delta=score!==null && previousScore!==null && max===previousMax ? Math.round((score-previousScore)*100)/100 : null;
    return {subject,label:LABELS[subject],status:now?.status ?? 'not_started',score,max,previousScore,previousMax,delta};
  });
  const completed=report.filter(row=>row.score!==null);
  const previous=report.filter(row=>row.previousScore!==null);
  const score=completed.length ? completed.reduce((sum,row)=>sum+row.score,0) : null;
  const max=report.reduce((sum,row)=>sum+row.max,0);
  const previousScore=previous.length ? previous.reduce((sum,row)=>sum+row.previousScore,0) : null;
  const previousMax=previous.length ? previous.reduce((sum,row)=>sum+row.previousMax,0) : null;
  const delta=completed.length===report.length && previous.length===report.length && max===previousMax
    ? Math.round((score-previousScore)*100)/100 : null;
  return { subjects:report, score,max,previousScore,previousMax,completed:completed.length,total:report.length,delta };
}

export function parentReportCycle(student,today) {
  const startDate=student.start120d || student.start100d || artStudyAnchorDate(student.profileStart);
  return { startDate, currentWeek:startDate ? artCycleAt(startDate,today).week : 1 };
}

export async function aggregateArtParentReport(db, student, { date, week, today }) {
  const { startDate,currentWeek } = parentReportCycle(student,today);
  student={...student,start100d:student.start100d || startDate,start120d:student.start120d || startDate};
  const selection=selectGaokaoWeeklySubjects(student.subject_keys_json,student.profileSubjects);
  const subjects=startDate ? selection.subjectKeys : [];
  const schedule=startDate ? artStudyWeek(startDate,week) : null;
  const range=periodDays(schedule);
  const cutoff=schedule ? earlier(today,range.at(-1)) : date;
  const last=cutoff > date ? cutoff : date;
  const first=schedule ? earlier(schedule.startDate,date) : date;
  const dates=[...new Set([date,...range])];
  const [totals, paper, digital, lights, exam] = startDate ? await Promise.all([
    taskCounts(db,student,dates),paperEvidence(db,student,dates,first,last),digitalEvidence(db,student,dates,first,last),
    reviewAndLights(db,student,subjects,schedule.startDate,cutoff),examReport(db,student,subjects,week,selection.configured)
  ]) : [new Map(),[],[],{corrected:[],newGreen:0,weak:[]},null];
  const evidence=[...paper,...digital];
  const paperReviews=paper.filter(row=>row.mode==='paper' && row.version>1).map(row=>{
    const prior=digital.findLast(item=>item.course===row.course && item.day_index===row.day_index &&
      item.subject_key===row.subject_key && item.version<row.version);
    return {...row,mode:'wrong_only',prior_wrong:prior?.wrong_ids};
  });
  const actions=[...digital,...paperReviews];
  const daily=reportDay({student,subjects,date,totals,evidence,actions,startDate});
  const weekDays=range.map((day,index)=>({index,...reportDay({student,subjects,date:day,totals,evidence,actions,startDate})}));
  const corrections=schedule ? correctedThings(actions,subjects,schedule.startDate,cutoff) : new Set();
  for (const item of lights.corrected) {
    if (!corrections.has(`120d:${item}`) && !corrections.has(`100d:${item}`)) corrections.add(`book:${item}`);
  }
  return { today,currentWeek,startDate,daily,weekly:{week,startDate:schedule?.startDate ?? null,
    endDate:range.at(-1) ?? null,daysCompleted:weekDays.filter(day=>day.date<=today && day.sealed).length,
    daysPlanned:weekDays.filter(day=>day.index<6 && day.planned>0).length,
    newGreen:lights.newGreen,wrongCorrected:corrections.size,weak:lights.weak,exam} };
}
