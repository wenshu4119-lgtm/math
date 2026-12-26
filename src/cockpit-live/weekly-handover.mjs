import {session,planner,command,fingerprint} from '../cockpit-phase1/d1.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
import {context,check} from '../cockpit-phase2/base.mjs';
import {transfer} from '../cockpit-phase2/schedule.mjs';
import {hasWeekly} from './weekly-source.mjs';

// Invoked by the existing hourly tick, never by a page read. Only previously
// confirmed versions can authorize an exchange. Revalidate both roles on the
// effective day; leave a stale/conflicting exchange pending for admin review.
export async function activateWeeklyHandovers(binding,ms=Date.now()){
  const db=session(binding),today=shanghaiDay(ms),now=Math.floor(ms/1000);
  const result={applied:0,blocked:0};
  if(!await hasWeekly(db))return result;
  const keys=await db.prepare(`SELECT DISTINCT handover_key FROM cp_week_pending
    WHERE handover_week<=? ORDER BY handover_week,handover_key LIMIT 10`).bind(today).all();
  for(const {handover_key:key} of keys.results){
    try {
      const tx=await planner(db);
      const w=await tx.one(`SELECT * FROM cp_week_pending WHERE handover_key=? AND handover_week<=?
        ORDER BY cut_week,template_id LIMIT 1`,key,today);
      if(!w)continue;
      const c=await context(tx,{accountId:w.actor_id,role:'admin'},{today},now);
      const {student_id:sid,subject,handover_from:from,teacher_id:to}=w;
      const data=await transfer(c,{sid,subject,from,to},{stage:!!w.is_stage,handoverKey:key,assignmentId:w.assignment_id,reason:w.reason});
      c.assertSQL(`EXISTS(SELECT 1 FROM teacher_student_assignments WHERE id=? AND status='active' AND teacher_id=?)`,
        w.assignment_id,to);
      check(!await c.one(`SELECT 1 FROM cockpit_command WHERE entity_key=? AND operation='weekly-handover'`,key),409,'STALE_VERSION');
      command(c,c.id,'weekly-handover:'+key,'weekly-handover',await fingerprint([key,from,to]),key,1,{data},now);
      await c.commit();
      result.applied++;
    } catch {result.blocked++;}
  }
  return result;
}
