import { TRAINING } from './art-training-calendar.mjs';
import { artStudyAnchorDate, artStudyDate, ART_ROUND_ONE_DAYS } from './art-study-cycle.mjs';
import { weeklySubject } from './art-gaokao-weekly-blueprints.mjs';
import { accuracyLight } from './accuracy-light.mjs';
import { RECITATION_NEW_DAYS as NEW } from './art-recitation-cycle.mjs';

const LIMIT = 10;
const STUDENTS_PER_BATCH = 32;
const KINDS = ['背诵过关', '基础训练'];
const EMPTY = Object.freeze([]);
const CATALOG = `SELECT 0 kind,day_index day,subject_key subject,COUNT(*) n
  FROM art_100d_items WHERE day_index<=? GROUP BY day_index,subject_key
  UNION ALL SELECT 1,training_day,subject_key,COUNT(*) FROM ${TRAINING}
  WHERE training_day<=? GROUP BY training_day,subject_key`;

// The progress primary keys already collapse paper, online and retests to one
// current result. Short drills, queue-only retests and papers awaiting teacher
// review live in attempts, not these tables. Never load the answer snapshots.
const roster = `SELECT j.value->>0 id,j.value->>1 due0,j.value->>2 due1,
  j.value->>3 first0,j.value->>4 first1 FROM json_each(?) j`;
function progressRows(kind, table) {
  const [catalog, id, title] = kind ? ['art_120d_questions','question_id','module'] : ['art_100d_items','item_id','chapter'];
  return `SELECT p.student_id id,${kind} kind,json_group_array(json_array(p.day_index,p.subject_key,
      p.total,json_array_length(p.wrong_ids),
      CASE WHEN p.day_index>=s.first${kind} AND json_array_length(p.wrong_ids)>0 THEN
        (SELECT json_group_array(DISTINCT trim(c.${title})) FROM json_each(p.wrong_ids) w
         CROSS JOIN ${catalog} c ON c.${id}=w.value AND c.subject_key=p.subject_key WHERE length(trim(c.${title}))>0)
      END)) marks
    FROM scope s CROSS JOIN cutoff CROSS JOIN ${table} p ON p.student_id=s.id AND p.day_index<=s.due${kind}
    WHERE p.last_attempt_on<=cutoff.today AND p.total>0 AND p.light IN ('red','yellow','green')
    GROUP BY p.student_id`;
}

const PROGRESS = `WITH scope AS (${roster}), cutoff(today) AS (SELECT ?)
  ${[progressRows(0,'art_100d_progress'),progressRows(1,'art_120d_progress'),
    progressRows(0,'art_100d_review_progress')].join(' UNION ALL ')}`;

const ASSIGNED_REVIEWS = `WITH scope AS (${roster})
  SELECT a.student_id id,a.day_index day,a.subject_key subject,COUNT(*) n
  FROM scope s CROSS JOIN art_100d_review_items a ON a.student_id=s.id AND a.day_index<=s.due0
  GROUP BY a.student_id,a.day_index,a.subject_key`;

// Match art-recitation-cycle's candidate count without creating any worksheet.
// A five-day window with >=10 cards already fills the cap. Only sparse windows
// need to count the additional top four prior mistakes outside the window.
const EXTRA_REVIEWS = `WITH gaps AS MATERIALIZED (
    SELECT j.value->>0 id,g.value->>0 day,g.value->>1 subject
    FROM json_each(?) j,json_each(j.value, '$[1]') g
  ), students AS (SELECT DISTINCT id FROM gaps),
  history(id,item,review_day) AS (
    SELECT p.student_id,w.value,0 FROM students s CROSS JOIN art_100d_progress p ON p.student_id=s.id,
      json_each(p.wrong_ids) w
    UNION ALL SELECT a.student_id,w.value,0 FROM students s CROSS JOIN art_quiz_attempts a
      ON a.course='100d' AND a.student_id=s.id AND a.state='submitted',json_each(a.result_json,'$.wrongIds') w
    UNION ALL SELECT a.student_id,w.value,a.day_index FROM students s CROSS JOIN art_100d_review_attempts a
      ON a.student_id=s.id AND a.state='submitted',json_each(a.result_json,'$.wrongIds') w
  ), errors AS MATERIALIZED (
    SELECT h.id,h.item,h.review_day,i.subject_key,i.day_index,i.sequence,COUNT(*) frequency
    FROM history h CROSS JOIN art_100d_items i ON i.item_id=h.item GROUP BY h.id,h.item,h.review_day
  ), ranked AS (
    SELECT g.id,g.day,g.subject,h.day_index source_day,
      ROW_NUMBER() OVER (PARTITION BY g.id,g.day,g.subject ORDER BY SUM(h.frequency) DESC,h.day_index DESC,h.sequence) pos
    FROM gaps g JOIN errors h ON g.id=h.id AND g.subject=h.subject_key AND h.review_day<g.day
    WHERE NOT EXISTS(SELECT 1 FROM art_100d_review_items r WHERE r.student_id=g.id
      AND r.day_index BETWEEN g.day-2 AND g.day-1 AND r.item_id=h.item)
    GROUP BY g.id,g.day,g.subject,h.item
  ) SELECT id,day,subject,COUNT(*) n FROM ranked
    WHERE pos<=4 AND source_day NOT BETWEEN (day-101)*5+1 AND (day-100)*5
    GROUP BY id,day,subject`;

// Rank by teaching week, not grading order. A delayed paper grade must not
// displace the most recent week. Keep the previous exam across period boundaries.
const EXAMS = `WITH scope AS (${roster}), scores AS (
    SELECT e.student_id id,e.subject_key subject,e.week_index week,date(e.graded_at,'+8 hours') date,
      SUM(i.earned) score,SUM(i.points) max
    FROM scope s CROSS JOIN art_weekly_exams e ON e.student_id=s.id
      JOIN art_weekly_exam_items i ON i.exam_id=e.exam_id AND i.student_id=e.student_id
        AND i.subject_key=e.subject_key AND i.week_index=e.week_index
    WHERE e.practice=0 AND e.status='graded' AND date(e.graded_at,'+8 hours')<=? AND e.opens_on<=?
    GROUP BY e.exam_id HAVING SUM(i.points)>0
  ), ranked AS (
    SELECT *,ROW_NUMBER() OVER (PARTITION BY id,subject ORDER BY week DESC) pos FROM scores
  ) SELECT id,subject,date,score,max FROM ranked WHERE pos<=2 ORDER BY id,subject,pos`;

function appendExams(rows, students, exams) {
  let latest;
  for (const {id,subject,score,max,date} of rows) {
    const key = weeklySubject(subject);
    if (!students.get(id)?.keys.has(key)) continue;
    if (latest?.id === id && latest.key === key) {
      Object.assign(latest,{prev:score,prevMax:max,prevDate:date});
    } else {
      latest = {id,key,score,max,date,prev:null,prevMax:null,prevDate:null};
      exams.push(latest);
    }
  }
}

function schedule(start,today,from) {
  const dates = [null];
  if (start && artStudyAnchorDate(start) === start) {
    for (let i = 1; i <= ART_ROUND_ONE_DAYS; i++) {
      const day = artStudyDate(start,i);
      if (day > today) break;
      dates.push(day);
    }
  }
  const first = dates.findIndex(date => date && (!from || date >= from));
  return { dates, due:dates.length-1, first:first > 0 ? first : dates.length };
}

function catalogPlans(rows) {
  const byKind = KINDS.map(() => Array.from({length:ART_ROUND_ONE_DAYS+1}, () => new Map()));
  const cardSubjects = new Set();
  for (const {kind,day,subject,n} of rows) {
    const key = weeklySubject(subject);
    if (!key) continue;
    byKind[kind][day].set(key,n);
    if (!kind) {
      cardSubjects.add(key);
      const review = byKind[0][NEW+Math.ceil(day/5)];
      review.set(key,Math.min(LIMIT,(review.get(key) || 0)+n));
    }
  }
  return {byKind,cardSubjects};
}

async function reviewPlans(db,students,rows,plans,warnings) {
  const gaps = [];
  for (const {id,day,subject,n} of rows) {
    const assigned = students.get(id).reviews;
    if (!assigned.has(day)) assigned.set(day,new Map());
    assigned.get(day).set(weeklySubject(subject),n);
  }
  for (const {id,keys,periods,reviews} of students.values()) {
    if (![...plans.cardSubjects].some(key => keys.has(key))) continue;
    const sparse = [];
    for (let day=NEW+1; day<=periods[0].due; day++) {
      if (reviews.has(day)) continue;
      const projected = new Map(plans.byKind[0][day]);
      reviews.set(day,projected);
      for (const key of plans.cardSubjects) {
        if (keys.has(key) && (projected.get(key) || 0)<LIMIT) sparse.push([day,key]);
      }
      warnings.add('尚未生成的背诵复习单按选卡规则计算计划量，打开后以实际分配为准。');
    }
    if (sparse.length) gaps.push([id,sparse]);
  }
  if (!gaps.length) return;
  for (const {id,day,subject,n} of (await db.prepare(EXTRA_REVIEWS).bind(JSON.stringify(gaps)).all()).results) {
    const projected = students.get(id).reviews.get(day);
    projected.set(subject,Math.min(LIMIT,(projected.get(subject) || 0)+n));
  }
}

function appendTasks(students,plans,rows,tasks) {
  for (const {id,kind,marks} of rows) {
    const student = students.get(id);
    for (const [day,subject,graded,wrong,titles] of JSON.parse(marks)) {
      const key = weeklySubject(subject);
      if (!student.keys.has(key)) continue;
      const points = typeof titles === 'string' ? JSON.parse(titles) : titles || EMPTY;
      student.marks[kind].set(day+'/'+key,{graded,right:graded-wrong,points});
    }
  }
  for (const {id,keys,periods,marks,reviews} of students.values()) {
    for (const [index,kind] of KINDS.entries()) {
      const {dates,due} = periods[index];
      for (let day=1; day<=due; day++) {
        const assigned = index===0 && day>NEW ? reviews.get(day) : plans.byKind[index][day];
        if (!assigned) continue;
        for (const [key,n] of assigned) {
          if (!keys.has(key)) continue;
          const {graded=0,right=0,points=EMPTY} = marks[index].get(day+'/'+key) || {};
          const done = graded >= n;
          tasks.push({id,date:dates[day],day,key,kind,done,pass:done && accuracyLight(right,graded)==='green',
            graded,right,n,points});
        }
      }
    }
  }
}

// Inputs are pre-authorized. Read the whole elapsed round for progression.
// Only the weak-topic lookup uses the requested period's left boundary.
export async function readSummaryArt(db,people,today,from) {
  const tasks = [], exams = [], warnings = new Set(), periods = new Map();
  const period = start => {
    if (!periods.has(start)) periods.set(start,schedule(start,today,from));
    return periods.get(start);
  };
  const rosterById = new Map();
  let max0 = 0, max1 = 0;
  for (const {id,keys,start100,start120} of people) {
    if (!id || !keys?.length || rosterById.has(id)) continue;
    const card = period(start100 || start120), training = period(start120 || start100);
    max0 = Math.max(max0,card.due);
    max1 = Math.max(max1,training.due);
    rosterById.set(id,{id,keys:new Set(keys.map(weeklySubject).filter(Boolean)),periods:[card,training]});
  }
  if (!rosterById.size) return {tasks,exams,warnings:[]};
  const plans = catalogPlans((await db.prepare(CATALOG).bind(Math.min(NEW,max0),max1).all()).results);
  const entries = [...rosterById.values()];
  for (let i=0; i<entries.length; i+=STUDENTS_PER_BATCH) {
    const students = new Map(entries.slice(i,i+STUDENTS_PER_BATCH).map(person =>
      [person.id,{...person,marks:[new Map(),new Map()],reviews:new Map()}]));
    const values = [...students.values()].map(({id,periods:[a,b]})=>[id,a.due,b.due,a.first,b.first]);
    const scope = JSON.stringify(values);
    const statements = [db.prepare(PROGRESS).bind(scope,today),db.prepare(EXAMS).bind(scope,today,today)];
    if (values.some(([,due])=>due>NEW)) statements.push(db.prepare(ASSIGNED_REVIEWS).bind(scope));
    const [marks,scores,reviews] = await db.batch(statements);
    if (reviews) await reviewPlans(db,students,reviews.results,plans,warnings);
    appendTasks(students,plans,marks.results,tasks);
    appendExams(scores.results,students,exams);
  }
  return {tasks,exams,warnings:[...warnings]};
}
