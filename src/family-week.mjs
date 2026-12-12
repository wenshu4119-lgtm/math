import {addDaysIso} from '../art-sprint-engine.mjs';
import {ART_PARENT_STUDENT_FIELDS,ART_PARENT_STUDENT_JOINS,parentReportCycle,aggregateArtParentReport} from './art-parent-report-data.mjs';
import {artStudyWeek} from './art-study-cycle.mjs';
const day=86400000;
const fail=()=>{throw Object.assign(new Error('这份周报不属于当前孩子的有效周期，请重新选取周次。'),
  {status:409,code:'family_period_changed'});};
export function naturalWindow(today) {
  const start=addDaysIso(today,-((new Date(today).getUTCDay()+6)%7));
  return {start,end:addDaysIso(start,6)};
}
export async function familyWindow(db,studentId,today,requested='') {
  let child=null;
  try {
    child=await db.prepare(`SELECT ${ART_PARENT_STUDENT_FIELDS} FROM users u ${ART_PARENT_STUDENT_JOINS}
      WHERE u.student_id=? AND u.role='student' AND u.status='active'`).bind(studentId).first();
  } catch(error) {
    if (!/no such (table|column): (main\.)?(art_|u\.subject_keys_json|u\.id)/.test(error.message)) throw error;
  }
  const cycle=child?parentReportCycle(child,today):null;
  const anchor=cycle?.startDate;
  const current=anchor?artStudyWeek(anchor,cycle.currentWeek).startDate:naturalWindow(today).start;
  const start=requested||current;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)||!Number.isFinite(Date.parse(start))||new Date(start).toISOString().slice(0,10)!==start||
      start>current||current!==start&&start>today||(Date.parse(current)-Date.parse(start))%(day*7)!==0||
      (anchor?start<anchor:start<addDaysIso(current,-7*29))) fail();
  const end=addDaysIso(start,6);
  const number=anchor?(Date.parse(start)-Date.parse(anchor))/(day*7)+1:null;
  return {child,start,end,number,teaching:!!anchor,current,through:today<end?today:end,
    calendar:naturalWindow(start),title:anchor?'第 '+number+' 教学周':'自然周'};
}
export async function courseWeekSummary(db,period) {
  if (!period.teaching||period.start>period.through) return null;
  const {weekly}=await aggregateArtParentReport(db,period.child,{today:period.through,date:period.through,week:period.number});
  return weekly;
}
export const scopeForFamily = student=>({userId:student.studentId,stage:student.lockedStage||student.stage||'senior',
  allowedSubjects:student.sceneMode==='weekend_burst'?student.allowedSubjectKeys:null,
  sceneMode:student.sceneMode,studentAlias:student.studentAlias,categoryLabel:student.categoryLabel,targetScoreTier:student.targetScoreTier});
