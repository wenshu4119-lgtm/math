import {CHINESE_PASS_COMPLETION,chinesePassHasMaterials} from './chinese-score-track.mjs';

const phases = ['mother','acceptance','homework','review'];

function parsed(value, fallback) {
  try { return JSON.parse(value); } catch { return fallback; }
}

function unique(values) {
  return [...new Set(values.filter(Boolean))];
}

function settledNumber(value) {
  return Number(value || 0);
}

export const isDeliveryDay = task => task.kind === 'delivery_day';

export function hasFaceToFaceWeight(course) {
  return Number.isFinite(course?.faceToFaceWeight) && course.faceToFaceWeight > 0;
}

export function deliveryTimeLessonCount(courses) {
  let legacyMinutes = 0;
  let courseLessons = 0;
  for (const course of courses) {
    if (course.chineseTrack) courseLessons += settledNumber(course.lessonCount);
    else if (hasFaceToFaceWeight(course)) courseLessons += settledNumber(course.timeLessonCount);
    else legacyMinutes += settledNumber(course.requiredMinutes);
  }
  return Math.ceil(legacyMinutes * .30 / 120) + courseLessons;
}

export function deliveryChunks(items,size) {
  return Array.from({length:Math.ceil(items.length/size)},(_,index) => items.slice(index*size,(index+1)*size));
}

function countedPhases(totals) {
  return Object.fromEntries(Object.entries(totals || {}).map(([phase,{requested,bound,missing}]) => [phase,{requested,bound,missing}]));
}

export function materializeDelivery(model, groupId) {
  const taskIds = new Map(model.tasks.map(task => [task.taskId, `${groupId}:${task.nodeId}`]));
  const tasks = model.tasks.map(task => ({ ...task, taskId:taskIds.get(task.taskId) }));
  if (!model.delivery) return { ...model,tasks };
  const rekey = item => ({ ...item,taskId:taskIds.get(item.taskId) || item.taskId });
  const lessons = model.delivery.lessons.map((lesson,index) => ({ ...lesson,
    lessonId:`${groupId}:lesson:${index+1}`, lessonNumber:index+1, topics:(lesson.topics || []).map(rekey)
  }));
  const lessonIds = new Map(model.delivery.lessons.map((lesson,index) => [lesson.lessonId,lessons[index].lessonId]));
  const dailySchedule = model.delivery.dailySchedule.map(day => ({ ...day,
    lessonIds:(day.lessonIds || []).map(id => lessonIds.get(id)).filter(Boolean),
    recitations:(day.recitations || []).map(rekey),activities:(day.activities || []).map(rekey),
    ...(day.dailyPasses?.length ? {dailyPasses:day.dailyPasses.map(pass=>({...pass,taskId:`${groupId}:cn-daily:${pass.date}`}))}:{}),
    phases:(day.phases || []).map(phase => ({...rekey(phase),lessonId:lessonIds.get(phase.lessonId) || phase.lessonId}))
  }));
  return { ...model,tasks:tasks.map(task => ({ ...task,
    deliveryLessonId:lessonIds.get(task.deliveryLessonId) || task.deliveryLessonId })),
    delivery:{ ...model.delivery,lessons,dailySchedule } };
}

export function partitionDelivery(delivery, subjects) {
  const bySubject = new Map();
  if (!delivery) return bySubject;
  const { lessons = [], dailySchedule = [], subjectSummaries = [], ...summary } = delivery;
  for (const subject of subjects) {
    const course = subjectSummaries.find(lane => lane.subjectKey === subject || lane.subject === subject) || {};
    bySubject.set(subject,{ summary:{ ...summary, questionTotals:countedPhases(summary.questionTotals),
      course:{ ...course,questionTotals:countedPhases(course.questionTotals) } },
      lessons:lessons.filter(lesson => lesson.subjectKey === subject), days:[] });
  }
  const lessonSubject = new Map(lessons.map(lesson => [lesson.lessonId,lesson.subjectKey]));
  for (const day of dailySchedule) {
    const owners = unique([
      ...Object.keys(day.subjectMinutes || {}).filter(key => day.subjectMinutes[key] > 0),
      ...(day.lessonIds || []).map(id => lessonSubject.get(id)),
      ...(day.practice || []).map(item => item.subjectKey),
      ...(day.recitations || []).map(item => item.subjectKey),
      ...(day.activities || []).map(item => item.subjectKey),
      ...(day.dailyPasses || []).map(item => item.subjectKey)
    ]);
    const present = owners.filter(key => bySubject.has(key));
    if (!owners.length && day.minutes) present.push(subjects[0]);
    let minutesLeft = settledNumber(day.minutes);
    for (const [index,subject] of present.entries()) {
      const left = present.length - index;
      const minutes = day.subjectMinutes && day.subjectMinutes[subject] != null
        ? settledNumber(day.subjectMinutes[subject]) : Math.floor(minutesLeft / left);
      minutesLeft -= minutes;
      const include = item => item.subjectKey === subject;
      bySubject.get(subject).days.push({ kind:'delivery_day', date:day.date,minutes,subjectKey:subject,
        lessonIds:(day.lessonIds || []).filter(id => lessonSubject.get(id) === subject),
        practice:(day.practice || []).filter(include), recitations:(day.recitations || []).filter(include),
        activities:(day.activities || []).filter(include), phases:(day.phases || []).filter(include),
        ...((day.dailyPasses || []).some(include) ? {dailyPasses:day.dailyPasses.filter(include)}:{}),
        ...Object.fromEntries(['remediationMinutes','assessmentMinutes','ruminationMinutes'].map(field => [field,
          Math.floor(settledNumber(day[field]) / present.length) + (index === 0 ? settledNumber(day[field]) % present.length : 0)]))
      });
    }
  }
  return bySubject;
}

export function lessonWriteStatements(db,userId,token,records) {
  if (!records.some(record => record.planJson.delivery)) return [];
  const lessons = records.flatMap(record => (record.lessons || []).map(lesson => ({
    ...lesson,subject:record.subject,groupId:record.planJson.groupId,payload:JSON.stringify(lesson)
  })));
  return [
    db.prepare(`UPDATE user_lesson_plans AS l SET status='cancelled',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE l.user_id=? AND l.status='pending' AND EXISTS (SELECT 1 FROM user_subject_plans p
        WHERE p.user_id=l.user_id AND p.subject=l.subject AND p.plan_id=l.plan_id AND p.write_token=?)
        AND l.lesson_id NOT IN (SELECT value FROM json_each(?))`)
      .bind(userId,token,JSON.stringify(lessons.map(lesson => lesson.lessonId))),
    ...deliveryChunks(lessons,50).map(batch => db.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json)
      SELECT j.value->>'$.lessonId',p.user_id,p.plan_id,j.value->>'$.groupId',p.stage,p.subject,
        j.value->>'$.lessonNumber',j.value->>'$.date',j.value->>'$.payload'
      FROM json_each(?) j JOIN user_subject_plans p ON p.subject=j.value->>'$.subject'
      WHERE p.user_id=? AND p.write_token=?
      ON CONFLICT(lesson_id) DO UPDATE SET lesson_date=excluded.lesson_date,lesson_number=excluded.lesson_number,
        lesson_json=excluded.lesson_json,status='pending',updated_at=strftime('%Y-%m-%dT%H:%M:%fZ','now')
      WHERE user_lesson_plans.status<>'done'`)
      .bind(JSON.stringify(batch),userId,token))
  ];
}

export async function readScoreDelivery(db,userId,rows,dayRows,tasks,today) {
  const activeRows = rows.filter(row => parsed(row.plan_json,{}).delivery);
  if (!activeRows.length) return new Map();
  const ids = JSON.stringify(activeRows.map(row => row.plan_id));
  const { results } = await db.prepare(`SELECT l.*,r.start_minute,r.end_minute,r.version booking_version,a.teacher_name
    FROM user_lesson_plans l LEFT JOIN lesson_reservations r ON r.lesson_id=l.lesson_id AND r.student_id=l.user_id
      AND r.subject=l.subject AND r.lesson_date=l.lesson_date
    LEFT JOIN lesson_active_assignments a ON a.teacher_id=r.teacher_id AND a.student_id=r.student_id AND a.subject=r.subject
    WHERE l.user_id=? AND l.plan_id IN (SELECT value FROM json_each(?)) AND l.status<>'cancelled'
    ORDER BY l.lesson_date,l.lesson_number,l.lesson_id`).bind(userId,ids).all();
  const clock=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const loaded = new Map();
  const checks = new Map(tasks.flatMap(task => (task.completedActivityIds || []).map(id => [task.taskId+'\n'+id,true])));
  const workBindings = [];
  for (const row of activeRows) {
    const days = dayRows.filter(day => day.plan_id === row.plan_id).flatMap(day =>
      parsed(day.task_json,[]).filter(isDeliveryDay));
    const lessons = (results || []).filter(lesson => lesson.plan_id === row.plan_id).map(entry => ({
      ...parsed(entry.lesson_json,{}),lessonId:entry.lesson_id,lessonNumber:entry.lesson_number,date:entry.lesson_date,
      planId:entry.plan_id,groupId:entry.group_id,stage:entry.stage,subjectKey:entry.subject,
      fulfilment:entry.status==='done'?'完成':entry.teacher_name?'已约':'待约',
      ...(entry.teacher_name ? {teacherName:entry.teacher_name,bookingVersion:entry.booking_version,
        startTime:clock(entry.start_minute),endTime:clock(entry.end_minute)}:{}),
      status:entry.status === 'done' ? 'done' : entry.lesson_date < today ? 'overdue' : 'pending',completedAt:entry.completed_at
    }));
    const practice = unique(days.flatMap(day => (day.practice || []).flatMap(item => item.questionIds || [])));
    workBindings.push(...practice.map(questionId => ({ planId:row.plan_id,stage:row.stage,subject:row.subject,
      start:row.started_at,questionId })));
    loaded.set(row.subject,{ summary:parsed(row.plan_json,{}).delivery,lessons,days,practice,planId:row.plan_id });
  }
  const passIds=unique([...loaded.values()].flatMap(entry=>entry.days.flatMap(day=>(day.dailyPasses || []).filter(chinesePassHasMaterials).map(pass=>pass.taskId))));
  if (passIds.length) {
    const passed=await db.prepare(`SELECT task_id FROM user_plan_activity_logs WHERE user_id=? AND activity_id=?
      AND task_id IN (SELECT value FROM json_each(?))`).bind(userId,CHINESE_PASS_COMPLETION,JSON.stringify(passIds)).all();
    for (const row of passed.results || []) checks.set(row.task_id+'\n'+CHINESE_PASS_COMPLETION,true);
  }
  const completed = new Map();
  if (workBindings.length) {
    const graded = await db.prepare(`WITH assigned AS MATERIALIZED (
        SELECT value->>'$.planId' plan_id, value->>'$.stage' stage, value->>'$.subject' subject,
          value->>'$.start' started_at,value->>'$.questionId' question_id FROM json_each(?)
      ) SELECT a.plan_id,a.question_id,MAX(q.is_correct) correct FROM assigned a JOIN user_question_logs q
        ON q.question_id=a.question_id AND q.stage=a.stage AND q.subject=a.subject
        WHERE q.user_id=? AND q.created_at>=a.started_at GROUP BY a.plan_id,a.question_id`)
      .bind(JSON.stringify(workBindings),userId).all();
    for (const row of graded.results || []) {
      if (!completed.has(row.plan_id)) completed.set(row.plan_id,new Map());
      completed.get(row.plan_id).set(row.question_id,Boolean(row.correct));
    }
  }
  for (const entry of loaded.values()) {
    const earned = completed.get(entry.planId) || new Map();
    const doneIds = new Set(entry.lessons.filter(lesson => lesson.status === 'done').map(lesson => lesson.lessonId));
    entry.days = entry.days.map(day => ({ ...day,
      completedLessonIds:(day.lessonIds || []).filter(id => doneIds.has(id)),
      practice:(day.practice || []).map(item => ({ ...item,
        completedQuestionIds:(item.questionIds || []).filter(id => earned.has(id)),
        correctQuestionIds:(item.questionIds || []).filter(id => earned.get(id)) })),
      recitations:(day.recitations || []).map(item => ({ ...item,
        done:Boolean(checks.get(item.taskId+'\n'+item.activityId)) })),
      activities:(day.activities || []).map(item => ({ ...item,
        done:Boolean(checks.get(item.taskId+'\n'+item.activityId)) })),
      ...(day.dailyPasses?.length ? {dailyPasses:day.dailyPasses.map(pass=>({...pass,done:Boolean(checks.get(pass.taskId+'\n'+CHINESE_PASS_COMPLETION))}))}:{})
    }));
    entry.progress = { attemptedQuestions:earned.size, correctQuestions:[...earned.values()].filter(Boolean).length,
      boundQuestions:entry.practice.length,lessonCount:entry.lessons.length,completedLessons:doneIds.size,
      nextLessonNumber:entry.lessons.find(lesson => lesson.status !== 'done')?.lessonNumber || null };
  }
  return loaded;
}

export function deliveryForReader(entries, total = false) {
  if (!entries.length) return null;
  const { course, ...global } = entries[0].summary;
  const subjectSummaries = entries.map(entry => entry.summary.course);
  const lessons = entries.flatMap(entry => entry.lessons).sort((a,b) => a.date.localeCompare(b.date) || a.lessonNumber-b.lessonNumber);
  const byDate = new Map();
  for (const { days } of entries) for (const day of days) {
    if (!byDate.has(day.date)) byDate.set(day.date,{ date:day.date,minutes:0,
      lessonIds:[],completedLessonIds:[],practice:[],recitations:[],activities:[],phases:[],remediationMinutes:0,assessmentMinutes:0,ruminationMinutes:0 });
    const row = byDate.get(day.date);
    for (const key of ['minutes','remediationMinutes','assessmentMinutes','ruminationMinutes']) row[key] += settledNumber(day[key]);
    for (const key of ['lessonIds','completedLessonIds','practice','recitations','activities','phases']) row[key].push(...(day[key] || []));
    if (day.dailyPasses?.length) (row.dailyPasses ||= []).push(...day.dailyPasses);
  }
  const questionTotals = {};
  for (const phase of [...phases,'total']) {
    questionTotals[phase] = Object.fromEntries(['requested','bound','missing'].map(key => [key,subjectSummaries.reduce((sum,summary) =>
      sum + settledNumber(summary.questionTotals?.[phase]?.[key]),0)]));
  }
  const progress = Object.fromEntries(['attemptedQuestions','correctQuestions','boundQuestions','completedLessons'].map(key => [key,
    entries.reduce((sum,entry) => sum + settledNumber(entry.progress[key]),0)]));
  progress.lessonCount = lessons.length;
  progress.nextLessonNumber = lessons.find(lesson => lesson.status !== 'done')?.lessonNumber || null;
  const dailySchedule = [...byDate.values()].sort((a,b) => a.date.localeCompare(b.date));
  const requiredMinutes = subjectSummaries.reduce((sum,row) => sum+settledNumber(row.requiredMinutes),0);
  const effectiveDays = Math.max(...entries.map(entry => settledNumber(entry.summary.effectiveDays)));
  const timeLessonCount = deliveryTimeLessonCount(subjectSummaries);
  const physicalRequiredMinutes = dailySchedule.reduce((sum,day) => sum+day.minutes,0);
  const allocation = Object.fromEntries(['faceToFaceMinutes','soloMinutes','closedBookMinutes'].map(key =>
    [key,subjectSummaries.reduce((sum,summary) => sum+settledNumber(summary.allocation?.[key]),0)]));
  return { ...global,...(!total ? course : {}),lessonCount:lessons.length,lessons,subjectSummaries,
    questionTotals, dailySchedule,progress,requiredMinutes,effectiveDays,allocation,timeLessonCount,
    requiredDailyMinutes:effectiveDays ? Math.ceil(requiredMinutes/effectiveDays) : null,
    physicalRequiredMinutes,physicalRequiredDailyMinutes:effectiveDays ? Math.ceil(physicalRequiredMinutes/effectiveDays) : null,
    coverageAdjustment:lessons.length-timeLessonCount,
    mockMinutes:subjectSummaries.reduce((sum,summary) => sum+settledNumber(summary.mockMinutes),0),
    mockCount:subjectSummaries.reduce((sum,summary) => sum+settledNumber(summary.mockCount),0),
    prerequisiteMinutes:subjectSummaries.reduce((sum,summary) => sum+settledNumber(summary.prerequisiteMinutes),0),
    prerequisites:subjectSummaries.flatMap(summary => summary.prerequisites || []),
    baseMinutes:subjectSummaries.reduce((sum,summary) => sum+settledNumber(summary.baseMinutes),0) };
}
