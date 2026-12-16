import { requireRoleStudent } from '../rbac-account-store.mjs';
import { defaultTodayShanghaiIso } from '../art-sprint-engine.mjs';
import { ART_ROUND_ONE_DAYS, artCycleAt, artStudyDate } from './art-study-cycle.mjs';
import { subjectLevels } from './art-subject-levels.mjs';
import { ART_PARENT_STUDENT_FIELDS, ART_PARENT_STUDENT_JOINS, parentReportCycle, readArtDays, reportSubjects } from './art-parent-report-data.mjs';

const labels={cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物'};
const limit=ART_ROUND_ONE_DAYS;
const round=n=>Math.round(n*100)/100;
const measures=(expected,actual)=>({
  expectedDays:round(expected), expectedPercent:round(expected*100/limit),
  actualDays:actual===null?null:round(actual), actualPercent:actual===null?null:round(actual*100/limit),
  difference:actual===null?null:round(actual-expected), warning:actual!==null && expected-actual>2
});

// The main courses lock future course days. A later early-release source must
// explicitly supply a per-subject permission before it can add advance credit.
export function summarizeRoundOne(startDate,today,keys,days,levels=new Map()) {
  const cycle=startDate ? artCycleAt(startDate,today) : null;
  const dayIndex=Math.min(limit,cycle?.currentLearningDay || 0);
  const subjects=keys.map(key=>{
    let actual=0, covered=0, exempt=0, uncertain=0;
    for (const day of days.values()) {
      if (day.rest || !day.dayIndex || day.dayIndex>limit) continue;
      const early=day.dayIndex>dayIndex;
      const line=day.subjects.find(item=>item.subject===key);
      if (!line || (early && !line.earlyReleased)) continue;
      if (line.exempt) {if (!early) exempt++; continue;}
      const tasks=[line.recitation,line.foundation,line.classic].filter(Boolean);
      if (tasks.some(item=>item.legacy)) {uncertain++; continue;}
      const planned=tasks.reduce((total,item)=>total+item.planned,0);
      if (planned<=0) continue;
      const done=tasks.reduce((total,item)=>total+Math.min(item.completed,item.planned),0);
      actual+=done/planned;
      if (!early) covered++;
    }
    const expected=dayIndex-exempt;
    const reason=!dayIndex?'upcoming':!expected?'exempt':uncertain?'unverified':!covered?'no_plan':
      covered<expected?'incomplete':'';
    const current=levels.get(key);
    return {subject:key,label:labels[key],level:current?.level || null,effectiveOn:current?.effectiveOn || null,
      coveredDays:covered,missingDays:expected-covered,reason,
      ...measures(expected,reason?null:Math.min(actual,limit))};
  });
  const ready=subjects.filter(row=>row.actualDays!==null);
  const mean=name=>ready.reduce((sum,item)=>sum+item[name],0)/ready.length;
  return {asOf:today,startDate,dayIndex,limit,phase:cycle?.phase || 'not_enrolled',rest:Boolean(cycle?.rest),
    ...measures(ready.length?mean('expectedDays'):dayIndex,ready.length?mean('actualDays'):null),
    comparableSubjects:ready.length,subjects};
}

// The bundle contains intermediate evidence. Never serialize it in a role API.
export async function readRoundOne(db,student,today,permitted=null,extraDates=[]) {
  const {startDate}=parentReportCycle(student,today);
  const selected=await reportSubjects(db,student);
  const keys=selected.filter(key=>!permitted || permitted.includes(key));
  const count=startDate ? Math.min(limit,artCycleAt(startDate,today).currentLearningDay) : 0;
  const dates=Array.from({length:count},(_,index)=>artStudyDate(startDate,index+1));
  const [bundle,levels]=await Promise.all([
    readArtDays(db,student,keys,[...new Set([...dates,...extraDates])],today),
    subjectLevels(db,student.student_id,today)
  ]);
  const roundOne=summarizeRoundOne(startDate,today,keys,bundle.days,new Map(Object.entries(levels)));
  return {roundOne,bundle};
}

function denied() {
  throw Object.assign(new Error('请刷新后查看当前任教学员和学科。'),{status:403,code:'student_not_assigned'});
}

export async function getTeacherRoundProgress(db,actor,studentId,today=defaultTodayShanghaiIso()) {
  if (actor?.role!=='teacher' || !actor.accountId || actor.shared || actor.trial) denied();
  const linked=await requireRoleStudent(db,actor,studentId,'teacher');
  const student=await db.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS} FROM users u ${ART_PARENT_STUDENT_JOINS}
    WHERE u.student_id=? AND u.role='student' AND u.status='active'`).bind(studentId).first();
  if (!student) denied();
  const assigned=linked.assignedSubjectKeys ?? (actor.sessionAccount?[]:null);
  const {roundOne}=await readRoundOne(db,student,today,assigned);
  const latest=await requireRoleStudent(db,actor,studentId,'teacher');
  const allowed=latest.assignedSubjectKeys ?? (actor.sessionAccount?[]:null);
  if (allowed && roundOne.subjects.some(item=>!allowed.includes(item.subject))) denied();
  return {ok:true,studentId,roundOne};
}
