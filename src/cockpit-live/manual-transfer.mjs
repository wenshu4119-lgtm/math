import {check,timeAt} from '../cockpit-phase2/base.mjs';
import {hasWeekly,projectedBookings,shiftDay} from './weekly-source.mjs';

// Older isolated fixtures and pre-migration workspaces still use the original
// booking projection. No database or scheduler outside the local DB binding.
export async function bookingSource(db,from,to=from) {
  const q="SELECT 1 FROM sqlite_master WHERE type='view' AND name='cp_local_booking'";
  const exists=db.one?await db.one(q):await db.prepare(q).first();
  if(!exists)return 'lesson_reservations';
  if(await hasWeekly(db))return projectedBookings(from,to??shiftDay(db.config?.today??
    new Date((db.now+28800)*1000).toISOString().slice(0,10),120));
  return 'cp_local_booking';
}

// Shared by both admin entry points. Called before commit, after the legacy
// ownership update has been queued. The new assignment id is read IN the batch.
export async function transferManual(c,{sid,subject,from,to},reason,except) {
  if(await bookingSource(c)==='lesson_reservations')return 0;
  const day=c.config.today??new Date((c.now+28800)*1000).toISOString().slice(0,10);
  const minute=Math.floor((c.now-timeAt(day))/60);
  const where=`m.student_id=? AND m.subject=? AND m.teacher_id=? AND m.status='scheduled'
    AND (m.lesson_date>? OR (m.lesson_date=? AND m.start_minute>?)) AND m.lesson_key<>?`;
  const args=[sid,subject,from,day,day,minute,except??''];
  const scope=where+(await hasWeekly(c)?' AND m.series_id IS NULL AND NOT EXISTS(SELECT 1 FROM cp_weekly_cover x WHERE x.lesson_key=m.lesson_key)':'');
  const last=await c.one(`SELECT max(m.lesson_date) day FROM cockpit_manual_lesson m WHERE ${scope}`,...args);
  if(!last.day)return 0;
  const rows=await c.one(`SELECT count(*) n,coalesce(sum(EXISTS(
    SELECT 1 FROM ${await bookingSource(c,day,last.day)} b WHERE b.teacher_id=? AND b.lesson_date=m.lesson_date
      AND b.start_minute<m.end_minute AND b.end_minute>m.start_minute)),0) hits
    FROM cockpit_manual_lesson m WHERE ${scope}`,to,...args);
  check(!rows.hits,409,'BOOKING_CONFLICT');
  if(rows.n) {
    c.queue(`UPDATE cockpit_manual_lesson AS m SET teacher_id=?,
      teacher_name=(SELECT coalesce(nullif(display_name,''),'任课老师') FROM users WHERE id=?),
      assignment_id=(SELECT a.id FROM teacher_student_assignments a JOIN users u ON a.student_id=u.id
        WHERE u.student_id=? AND a.subject_key=? AND a.status='active' AND a.teacher_id=?),
      version=version+1,action='transfer',reason=?,actor_id=?,changed_at=? WHERE ${scope}`,
      to,to,sid,subject,to,reason||'更换任课老师，交接未开始课次',c.id,c.now,...args);
    c.assertSQL('changes()=?',rows.n);
  }
  return rows.n;
}
