import {planner,session,command,fingerprint} from '../cockpit-phase1/d1.mjs';
import {context,uuid} from '../cockpit-phase2/base.mjs';
import {transfer} from '../cockpit-phase2/schedule.mjs';
import {assignmentImpact} from '../staff-intake.mjs';

// Invoked only after the existing administrator impact/version confirmation.
export async function handoverEnabled(binding,actor,impact,to,subject) {
  const db=session(binding);
  if (!await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='cockpit_plan'").first())return false;
  const tx=await planner(db),sid=impact.studentId;
  if (!await tx.one('SELECT 1 FROM cockpit_plan WHERE student_id=? AND cockpit_enabled=1',sid))return false;
  const conflict=()=>{throw Object.assign(new Error('换师影响已变化，或新任课老师与现有排期冲突。请重新核对。'),
    {status:409,code:'assignment_guard'});};
  if(impact.assignments.length!==1)return conflict();
  const current=await assignmentImpact(db,actor,{teacherId:to,studentId:sid,subjectKey:subject});
  if(current.accountId!==impact.accountId || current.version!==impact.version)return conflict();
  const now=Math.floor(Date.now()/1000);
  try {
    const c=await context(tx,actor,{},now);
    const result=await transfer(c,{sid,subject,from:impact.assignments[0].teacherId,to});
    c.change(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at)
      VALUES(?,?,'teacher_reassigned',?,?)`,'audit_'+uuid(),c.id,
      JSON.stringify({studentId:sid,subjectKey:subject,...result}),new Date(now*1000).toISOString());
    command(c,c.id,'transfer:'+impact.version,'assignments/transfer',await fingerprint([sid,subject,to,impact.version]),
      sid,1,{data:result},now);
    await tx.commit();
    return true;
  } catch {return conflict();}
}
