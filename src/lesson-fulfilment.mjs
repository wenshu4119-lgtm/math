import { windowRules, windowConflict, withRiskFlags } from './lesson-windows.mjs';

const ledgerSchema=`CREATE TABLE IF NOT EXISTS lesson_usage_events (
  id TEXT PRIMARY KEY,student_id TEXT NOT NULL,lesson_id TEXT NOT NULL,teacher_id TEXT NOT NULL,
  booking_version TEXT NOT NULL,actor_id TEXT NOT NULL,action TEXT NOT NULL CHECK(action IN ('complete','reverse')),
  delta_minutes INTEGER NOT NULL,recorded_at TEXT NOT NULL,reason TEXT NOT NULL
)`;
const fail=(status,code,message)=>{throw Object.assign(new Error(message),{status,code});};
const hhmm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const finished=(date,end,now)=> Date.parse(date+'T00:00:00+08:00')+end*60000<=new Date(now).getTime();

export function deliverySummary(lessons,slots=[]) {
  const booked=new Map(slots.filter(s=>s.lessonId && s.teacherId && s.startTime && s.endTime && s.startTime<s.endTime).map(s=>[s.lessonId,s]));
  const active=lessons.filter(l=>l.status!=='cancelled');
  const completed=active.filter(l=>l.status==='done').length;
  const reserved=active.filter(l=>l.status!=='done' && booked.get(l.lessonId)?.date===l.date && l.date).length;
  return { planned:active.length, awaiting:active.length-completed-reserved, reserved,completed };
}

export async function lessonRegister(db,studentId,now=Date.now()) {
  const {results=[]}=await db.prepare(`SELECT l.lesson_id lessonId,l.lesson_number lessonNumber,l.subject subjectKey,
    l.lesson_date date,l.status,l.completed_at completedAt,l.minutes,r.id AS bookingId,r.version AS bookingVersion,
    a.teacher_id teacherId,a.teacher_name teacherName,r.start_minute slotStart,r.end_minute slotEnd
    FROM user_lesson_plans l JOIN user_subject_plans p ON p.plan_id=l.plan_id AND p.user_id=l.user_id AND p.subject=l.subject
    LEFT JOIN lesson_reservations r ON r.lesson_id=l.lesson_id AND r.student_id=l.user_id
      AND r.subject=l.subject AND r.lesson_date=l.lesson_date AND r.end_minute-r.start_minute=l.minutes
    LEFT JOIN lesson_active_assignments a ON a.teacher_id=r.teacher_id AND a.student_id=r.student_id AND a.subject=r.subject
    WHERE l.user_id=? AND l.status<>'cancelled' ORDER BY l.lesson_date,r.start_minute,l.lesson_id`).bind(studentId).all();
  const lessons=results.map(({slotStart,slotEnd,...item})=>{
    const booked=Boolean(item.teacherId && item.bookingId);
    return {...item, startTime:booked?hhmm(slotStart):null,endTime:booked?hhmm(slotEnd):null,
      fulfilment:item.status==='done'?'完成':booked?'已约':'待约',
      canComplete:item.status!=='done' && booked && finished(item.date,slotEnd,now)};
  });
  return { lessons, summary:deliverySummary(lessons,lessons) };
}

export async function completionCheck(db,row,{reader,now=Date.now(),expectedVersion,teacherId}={}) {
  if (row.status==='done') return {done:true,eligible:false,message:'已经结课，不重复消课。'};
  const record=await db.prepare(`SELECT r.*,a.teacher_name FROM lesson_reservations r
    JOIN lesson_active_assignments a ON a.teacher_id=r.teacher_id AND a.student_id=r.student_id AND a.subject=r.subject
    WHERE r.lesson_id=? AND r.student_id=? AND r.subject=? AND r.lesson_date=? AND r.end_minute-r.start_minute=?
      AND NOT EXISTS(SELECT 1 FROM lesson_teacher_unavailable b WHERE b.teacher_id=r.teacher_id
        AND (b.blocked_date=r.lesson_date OR b.weekday=((CAST(strftime('%w',r.lesson_date) AS INTEGER)+6)%7)+1)
        AND b.start_minute<r.end_minute AND r.start_minute<b.end_minute)
      AND NOT EXISTS(SELECT 1 FROM lesson_reservations other WHERE other.id<>r.id AND other.lesson_date=r.lesson_date
        AND (other.teacher_id=r.teacher_id OR other.student_id=r.student_id)
        AND other.start_minute<r.end_minute AND other.end_minute>r.start_minute)`)
    .bind(row.lesson_id,row.user_id,row.subject,row.lesson_date,row.minutes).first();
  if (!record || (teacherId && teacherId!==record.teacher_id)) return {eligible:false,message:'需先完成师生分配和正式预约，并解除时段冲突。'};
  const slot={studentId:row.user_id,teacherId:record.teacher_id,date:record.lesson_date,start:record.start_minute,end:record.end_minute};
  const summary={lessonId:row.lesson_id,studentId:row.user_id,teacherId:record.teacher_id,teacherName:record.teacher_name,
    version:record.version,date:slot.date,startTime:hhmm(slot.start),endTime:hhmm(slot.end),minutes:row.minutes};
  if (expectedVersion && expectedVersion!==record.version) return {...summary,eligible:false,message:'预约已变化，请重新核对。'};
  if (!finished(slot.date,slot.end,now)) return {...summary,eligible:false,message:'尚未到预约结束时间，不能提前消课。'};
  const [risk]=await withRiskFlags(db,row.user_id,[record]);
  const exception=windowConflict(await windowRules(db,[slot]),slot);
  if (exception && (exception.hard || !risk.risk)) return {...summary,eligible:false,message:'双方可用时段已变化，请先核实预约。'};
  if (reader) {
    let peer;
    try {peer=await reader.check([slot]);} catch { /* unavailable */ }
    if (!peer?.ok || !Object.hasOwn(peer,'conflict')) return {...summary,eligible:false,message:'另一站暂时无法核对，请重试。'};
    if (peer.conflict && !(risk.risk && peer.conflict.hard===false)) return {...summary,eligible:false,message:'与独立课表冲突，不能消课。'};
  }
  const total=await db.prepare(`SELECT count(*) n FROM user_lesson_plans WHERE user_id=? AND subject=? AND status='done'`)
    .bind(row.user_id,row.subject).first();
  return {...summary,eligible:true,before:total.n,after:total.n+1,
    message:`${record.teacher_name} · ${slot.date} ${summary.startTime}–${summary.endTime} · 本科已上 ${total.n} → ${total.n+1} 节，本次计入 ${row.minutes} 分钟。`};
}

export async function requireCompletion(db,row,options={}) {
  if (row.status==='done') return null;
  const usage=await completionCheck(db,row,options);
  if (!usage.eligible) fail(409,'lesson_completion_blocked',usage.message);
  if (!options.confirmed || !options.expectedVersion || usage.version!==options.expectedVersion)
    fail(409,'lesson_usage_confirmation','请核对当前预约与课时变化后确认。');
  await db.prepare(ledgerSchema).run();
  return usage;
}

export const validBookingSql=`EXISTS (SELECT 1 FROM lesson_reservations r JOIN lesson_active_assignments a
   ON r.teacher_id=a.teacher_id AND r.student_id=a.student_id AND r.subject=a.subject
   WHERE r.lesson_id=l.lesson_id AND r.student_id=l.user_id AND r.subject=l.subject
     AND r.lesson_date=l.lesson_date AND r.version=?)`;

export function usageStatement(db,usage,actorId,stamp) {
  return db.prepare(`INSERT OR IGNORE INTO lesson_usage_events
    SELECT ?,l.user_id,l.lesson_id,?,?,?,?,l.minutes,?,? FROM user_lesson_plans l
    WHERE l.lesson_id=? AND l.user_id=? AND l.status='done' AND l.completed_at=? AND ${validBookingSql}`)
    .bind(usage.lessonId+':'+stamp,usage.teacherId,usage.version,actorId,'complete',stamp,'核对预约后授课',
      usage.lessonId,usage.studentId,stamp,usage.version);
}

export async function reverseCompletion(db,actor,input) {
  if (actor?.role!=='admin' || !actor.sessionAccount) fail(403,'admin_required','仅正式教务账号可以冲正。');
  const reason=String(input.reason||'').trim();
  if (!reason || reason.length>240 || !input.confirmed || !input.completedAt)
    fail(422,'reversal_reason','核对完成时间并填写冲正原因。');
  const row=await db.prepare(`SELECT l.*,r.teacher_id,r.version FROM user_lesson_plans l
    LEFT JOIN lesson_reservations r ON r.lesson_id=l.lesson_id
    WHERE l.user_id=? AND l.lesson_id=? AND l.status='done' AND l.completed_at=?`)
    .bind(input.studentId,input.lessonId,input.completedAt).first();
  if (!row) fail(409,'lesson_reversal_conflict','这节课已冲正或完成记录已更新。');
  await db.prepare(ledgerSchema).run();
  const now=new Date().toISOString(),token=crypto.randomUUID();
  const [saved]=await db.batch([
    db.prepare(`INSERT INTO lesson_usage_events SELECT ?,l.user_id,l.lesson_id,?,?,?,'reverse',-l.minutes,?,?
      FROM user_lesson_plans l WHERE l.lesson_id=? AND l.user_id=? AND l.status='done' AND l.completed_at=?
      AND EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active')`)
      .bind(token,row.teacher_id||'',row.version||'',actor.accountId,now,reason,row.lesson_id,row.user_id,input.completedAt,actor.accountId),
    db.prepare(`UPDATE user_lesson_plans SET status='pending',completed_at=NULL,completed_by=NULL,updated_at=?
      WHERE lesson_id=? AND EXISTS(SELECT 1 FROM lesson_usage_events WHERE id=?)`).bind(now,row.lesson_id,token),
    db.prepare(`UPDATE user_subject_plans SET revision=revision+1,updated_at=?,write_token=?
      WHERE plan_id=? AND user_id=? AND EXISTS(SELECT 1 FROM lesson_usage_events WHERE id=?)`).bind(now,token,row.plan_id,row.user_id,token)
  ]);
  if (!saved.meta?.changes) fail(409,'lesson_reversal_conflict','完成状态已变更，冲正未生效。');
  return {ok:true,receipt:token,deltaMinutes:-row.minutes,lessonId:row.lesson_id,status:'pending'};
}
