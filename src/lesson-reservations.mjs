import {reverseCompletion,lessonRegister,completionCheck} from './lesson-fulfilment.mjs';
import { windowConflict, windowRules, updateWindowRules, approveException, withRiskFlags, overrideSchema, windowSchema } from './lesson-windows.mjs';
const errors = {
  lesson_assignment_missing: '未找到有效分配，或该科有多位老师。请前往「学员与账号管理」确认分配并指定老师。',
  lesson_plan_changed: '课次已完成、取消或日期已变更，请刷新课表。',
  lesson_teacher_unavailable: '所选时段老师不可用，请更换时间。',
  lesson_teacher_conflict: '同一老师在该时段已有课程，请先调整原课表。',
  lesson_student_conflict: '该学员在所选时段已有课程，请更换时间。',
  lesson_contact_limit: '单日面授最多 3 节且不超过 360 分钟，630 分钟是全天学习总预算。',
  lesson_teacher_inactive: '教师账号不存在或已停用，请重新选择。',
  lesson_block_duplicate: '该禁排时段已存在。',
  lesson_version_required: '课表已变更，请刷新后再确认。'
};
function problem(status, code, message = errors[code]) {
  return Object.assign(new Error(message), { status, code });
}
export function translateReservationError(error) {
  const details = String(error?.message) + ' ' + String(error?.cause?.message);
  const code = Object.keys(errors).find(key => details.includes(key));
  return code ? problem(409, code) : error;
}
function requireAdmin(actor) {
  if (!actor?.sessionAccount || actor.role !== 'admin' || !actor.accountId) {
    throw problem(403, 'admin_required', '请以管理员账号登录。');
  }
}
function id(value) {
  if (typeof value !== 'string' || !value.trim() || value.length > 160 || /[\x00-\x1F]/.test(value)) {
    throw problem(400, 'invalid_lesson_id', '请核对学员、老师和课次编号。');
  }
  return value.trim();
}
function day(value) {
  const parsed = typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(value + 'T00:00:00Z') : null;
  if (!parsed || !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== value) {
    throw problem(400, 'invalid_lesson_date', '请选择有效日期。');
  }
  return value;
}
function minute(value) {
  if (typeof value !== 'string' || !/^(?:(?:[01]\d|2[0-3]):[0-5]\d|24:00)$/.test(value)) {
    throw problem(400, 'invalid_lesson_time', '请按 HH:MM 填写时间。');
  }
  const [h, m] = value.split(':').map(Number);
  return h * 60 + m;
}
function span(input) {
  const start = minute(input.startTime), end = minute(input.endTime);
  if (start >= end) throw problem(400, 'invalid_lesson_time', '下课时间必须晚于上课时间。');
  return [start, end];
}
function hhmm(n) {
  return String(Math.floor(n / 60)).padStart(2, '0') + ':' + String(n % 60).padStart(2, '0');
}
function withTime({ startMinute, endMinute, ...row }) {
  return { ...row, startTime: hhmm(startMinute), endTime: hhmm(endMinute) };
}
const assignmentsFor = `SELECT student_id AS studentId,teacher_id AS teacherId,teacher_name AS teacherName,subject AS subjectKey
  FROM lesson_active_assignments WHERE student_id=? ORDER BY subject,teacher_name,teacher_id`;

export async function hasLessonAssignments(db, actor) {
  requireAdmin(actor);
  return Boolean(await db.prepare('SELECT 1 FROM lesson_active_assignments LIMIT 1').first());
}

// Admin-only and read-only. Return a reference to the caller's proposed
// interval, never another learner's name, identifier or booked time.
export async function readSchoolBusy(db, actor, input = {}) {
  requireAdmin(actor);
  return checkSchoolRanges(db,input);
}

async function checkSchoolRanges(db,input,editingId=null){
  const slots = input?.slots;
  if (!Array.isArray(slots) || !slots.length || slots.length > 500) {
    throw problem(400, 'invalid_lesson_slots', '请提供需要核对的时段。');
  }
  const requested = slots.map(slot => {
    const { teacherId, studentId, date, start, end } = slot || {};
    if ((!teacherId && !studentId) || !Number.isInteger(start) || !Number.isInteger(end) ||
        start < 0 || start >= end || end > 1440) {
      throw problem(400, 'invalid_lesson_slot', '请核对人员和起止时间。');
    }
    return [teacherId ? id(teacherId) : null, studentId ? id(studentId) : null, day(date), start, end,
      new Date(date + 'T00:00:00Z').getUTCDay() || 7];
  });
  const {results:hits=[]} = await db.prepare(`WITH proposed AS (
      SELECT key AS idx, value->>'$[0]' teacher, value->>'$[1]' pupil, value->>'$[2]' date,
        value->>'$[3]' start, value->>'$[4]' end, value->>'$[5]' weekday FROM json_each(?)
    )
    SELECT idx, 'teacher' AS role FROM proposed p WHERE p.teacher IS NOT NULL AND (
      EXISTS (SELECT 1 FROM lesson_reservations r WHERE r.teacher_id=p.teacher AND r.lesson_date=p.date
        AND r.id IS NOT ? AND r.start_minute<p.end AND r.end_minute>p.start)
      OR EXISTS (SELECT 1 FROM lesson_teacher_unavailable b WHERE b.teacher_id=p.teacher
        AND (b.blocked_date=p.date OR b.weekday=p.weekday) AND b.start_minute<p.end AND b.end_minute>p.start))
    UNION ALL
    SELECT idx, 'student' AS role FROM proposed p WHERE p.pupil IS NOT NULL AND
      EXISTS (SELECT 1 FROM lesson_reservations r WHERE r.student_id=p.pupil AND r.lesson_date=p.date
        AND r.id IS NOT ? AND r.start_minute<p.end AND r.end_minute>p.start)
    ORDER BY idx`).bind(JSON.stringify(requested),editingId,editingId).all();
  const rules=await windowRules(db,slots);
  const conflicts=hits.map(hit=>({index:hit.idx,role:hit.role}));
  for (const [index,slot] of slots.entries()) {
    const mismatch=windowConflict(rules,slot);
    if (mismatch) conflicts.push({index,...mismatch});
  }
  return { ok:true, conflict:conflicts.find(item=>item.hard!==false) || conflicts[0] || null, ...(input.preview===true ? {conflicts} : {}) };
}

const teachingStarts=[510,630,810,840,930,960,1110,1230];
export async function ownTeachingDay(db,actor,input,reader,write=false){
  if(!actor?.sessionAccount||actor.role!=='teacher'||!actor.accountId||
    (input.teacherId && input.teacherId!==actor.accountId))throw problem(403,'own_teacher_required','仅可调整本人的空档。');
  const teacherId=actor.accountId,date=day(input.date);
  const slots=teachingStarts.map(start=>({teacherId,date,start,end:start+120}));
  const now=new Date(Date.now()+8*3600000);
  const today=now.toISOString().slice(0,10);
  const minuteNow=now.getUTCHours()*60+now.getUTCMinutes();
  const elapsed=start=>date<today||date===today&&start<=minuteNow;
  if(write){
    const slot=slots.find(s=>s.start===input.start&&s.end===input.end);
    if(!slot||input.confirm!==true||input.teacherId!==teacherId||elapsed(slot.start))
      throw problem(422,'slot_required','请确认本人尚未开始的标准时段。');
    try {
      if(input.remove===true){
        const result=await db.prepare(`DELETE FROM lesson_teacher_unavailable WHERE id=? AND id GLOB 'self_*' AND version=?
          AND teacher_id=? AND blocked_date=? AND start_minute=? AND end_minute=?`)
          .bind(id(input.id),id(input.version),teacherId,date,slot.start,slot.end).run();
        if(!Number(result.meta?.changes))throw problem(409,'lesson_version_required');
      }else{
        if(!reader?.hold&&reader)await checkIndependent(reader,[slot]);
        await withBookingWindow(reader,[slot],async()=>{
          const busy=await checkSchoolRanges(db,{slots:[slot]});
          if(busy.conflict)throw problem(409,'lesson_teacher_unavailable');
          return db.prepare(`INSERT INTO lesson_teacher_unavailable
            (id,teacher_id,blocked_date,start_minute,end_minute) VALUES(?,?,?,?,?)`)
            .bind('self_'+crypto.randomUUID(),teacherId,date,slot.start,slot.end).run();
        });
      }
      return {ok:true};
    }catch(error){throw translateReservationError(error);}
  }
  const own=await db.prepare(`SELECT id,version,start_minute start,end_minute end FROM lesson_teacher_unavailable
    WHERE teacher_id=? AND blocked_date=? AND id GLOB 'self_*'`).bind(teacherId,date).all();
  const local=await checkSchoolRanges(db,{slots,preview:true});
  let remote={ok:true,conflicts:[]};
  if(reader){
    try{remote=await reader.preview(slots);}catch{remote=null;}
    if(!remote?.ok||!Array.isArray(remote.conflicts))throw problem(503,'lesson_peer_unavailable','暂时无法核对另一站的占用，请重试。');
  }
  const unavailable=new Set([...local.conflicts,...remote.conflicts].map(hit=>hit.index));
  return {ok:true,date,teacherId,slots:slots.map(({start,end},i)=>{
    const self=own.results.find(r=>r.start===start&&r.end===end);
    return {start,end,label:hhmm(start)+'–'+hhmm(end),...(elapsed(start)?{state:'elapsed'}:self?
      {state:'self',id:self.id,version:self.version}:{state:unavailable.has(i)?'occupied':'free'})};
  })};
}

async function checkIndependent(reader, slots, allowWindow=false) {
  if (!reader || !slots.length) return;
  let hit;
  try {
    const result = await reader.check(slots);
    hit = result?.conflict;
    if (!result?.ok || (hit !== null && (!Number.isInteger(hit?.index) || !slots[hit.index] ||
        !['teacher', 'student'].includes(hit.role)))) throw new Error('Invalid conflict response');
  } catch {
    throw problem(503, 'lesson_peer_unavailable', '暂时无法核对独立排课站。原课表已保留，请稍后重试。');
  }
  if (!hit) return;
  if (hit.code && hit.hard===false) {
    if (allowWindow) return true;
    throw problem(409,'lesson_peer_window','此时段超出独立排课站登记的可用时间。确需超窗时请填写特批原因。');
  }
  const { date, start, end } = slots[hit.index];
  const person = hit.role === 'teacher' ? '老师' : '学员';
  throw problem(409, 'lesson_peer_' + hit.role, date + ' ' + hhmm(start) + '–' + hhmm(end) +
    ' 与独立排课站的' + person + '课程冲突，请更换时段。');
}

// A read-only busy check still has no side effects. Only a commit obtains a
// short lease in the scheduler's existing person indices, then checks again.
export async function withBookingWindow(reader,slots,commit,allowWindow=false) {
  if (!reader || !slots?.length || typeof reader.hold!=='function') return commit();
  const token=crypto.randomUUID();
  let lease;
  try { lease=await reader.hold(slots,token); }
  catch {throw problem(503,'lesson_peer_unavailable','跨站占位暂不可用，未保存本次预约。');}
  if (!lease?.ok) throw problem(409,'lesson_slot_busy','另一端正在办理该时段，请刷新后核对。');
  try {
    await checkIndependent(reader,slots,allowWindow);
    if (!Number.isFinite(lease.until) || Date.now()>=lease.until)
      throw problem(409,'lesson_slot_expired','时段核对已过期，请刷新后再试。');
    return await commit();
  } finally {
    try {await reader.unlock(slots,token);}catch { /* storage expiry releases only this holder */ }
  }
}

// D1 and the independent snapshot cannot share an atomic transaction. Check
// again after commit to catch simultaneous edits without reverting either side.
export async function recheckIndependent(reader, slots) {
  if (!reader || !slots?.length) return '';
  try {
    await checkIndependent(reader, slots);
    return '';
  } catch (error) {
    return error.status === 409
      ? '主站已保存。同步期间发现冲突，' + error.message
      : '主站已保存，但未能再次核对独立排课站。请核对两端课表，无需重复提交。';
  }
}

// Pin inferred teachers before the remote check. The write trigger then
// revalidates these exact IDs even if the assignment changes during the RPC.
export async function checkIndependentArt(db, reader, profile, task, lessons) {
  if (!reader || Number(profile.is_demo) || !profile.student_id || !lessons.length) return;
  const { results } = await db.prepare(assignmentsFor).bind(profile.student_id).all();
  const slots = lessons.map(lesson => {
    const matches = results.filter(row => row.subjectKey === lesson.subjectKey &&
      (!lesson.teacherId || row.teacherId === lesson.teacherId));
    if (matches.length !== 1) throw problem(409, 'lesson_assignment_missing');
    lesson.teacherId = matches[0].teacherId;
    const [start, end] = span(lesson);
    return { teacherId: lesson.teacherId, studentId: profile.student_id, date: task.task_date, start, end };
  });
  const rules=await windowRules(db,slots);
  for (const slot of slots) approveException({},windowConflict(rules,slot));
  await checkIndependent(reader, slots);
  return slots;
}
const bookingsFor = `SELECT r.id,r.version,r.source,r.lesson_id AS lessonId,r.task_id AS taskId,
    r.student_id AS studentId,r.teacher_id AS teacherId,t.display_name AS teacherName,r.subject AS subjectKey,
    r.lesson_date AS date,r.start_minute AS startMinute,r.end_minute AS endMinute,r.signature
  FROM lesson_reservations r JOIN users t ON t.id=r.teacher_id
  WHERE r.student_id=? ORDER BY r.lesson_date,r.start_minute`;
const blocksFor = `SELECT b.id,b.version,b.teacher_id AS teacherId,b.blocked_date AS date,b.weekday,
    b.start_minute AS startMinute,b.end_minute AS endMinute
  FROM lesson_teacher_unavailable b
  WHERE b.teacher_id IN (SELECT teacher_id FROM lesson_active_assignments WHERE student_id=?)
  ORDER BY b.teacher_id,b.blocked_date,b.weekday,b.start_minute`;
// The booking drawer needs times, never the other learners' IDs or details.
// Include future and past dates because a weekly block also covers existing slots.
const otherBookingsFor = `SELECT teacher_id AS teacherId,lesson_date AS date,
    start_minute AS startMinute,end_minute AS endMinute FROM lesson_reservations
  WHERE teacher_id IN (SELECT teacher_id FROM lesson_active_assignments WHERE student_id=?1)
    AND student_id<>?1 ORDER BY teacher_id,lesson_date,start_minute`;
const fullTimeFor = `SELECT 1 FROM student_profiles s JOIN users u ON u.student_id=s.student_id
  WHERE s.student_id=? AND (s.study_rhythm='full_time' OR u.user_scene IN ('senior_full','art_full','zhongkao_full'))`;

export async function listLessonReservations(db, actor, input = {}) {
  requireAdmin(actor);
  const studentId = id(input.studentId);
  const [links, slots, blocks, other, fullTime] = await db.batch([assignmentsFor, bookingsFor, blocksFor, otherBookingsFor, fullTimeFor].map(sql =>
    db.prepare(sql).bind(studentId)));
  const [windows,reservations]=await Promise.all([
    windowRules(db,[{studentId},...(links.results||[])]),withRiskFlags(db,studentId,(slots.results||[]).map(withTime))
  ]);
  return { ok: true, assignments: links.results || [], reservations, windows, canPreview:true,
    teacherBusy: (other.results || []).map(withTime), fullTime: Boolean(fullTime.results?.length),
    unavailable: (blocks.results || []).map(withTime) };
}

const adminIsActive = "EXISTS (SELECT 1 FROM users WHERE id=? AND status='active' AND role='admin')";
// Compare both versions inside the booking transaction. Updating a slot must
// never delete its predecessor if availability changed during the cross-site check.
const sameWindows=`COALESCE((SELECT version FROM lesson_window_rules WHERE person_role='teacher' AND person_id=?),'')=?
    AND COALESCE((SELECT version FROM lesson_window_rules WHERE person_role='student' AND person_id=?),'')=?`;
function removeBooking(db, actor, input, versions) {
  return db.prepare(`DELETE FROM lesson_reservations WHERE id=? AND version=? AND student_id=?
    AND lesson_id=? AND source='score' AND ${adminIsActive}
    AND EXISTS (SELECT 1 FROM user_lesson_plans l WHERE l.lesson_id=lesson_reservations.lesson_id
      AND l.user_id=lesson_reservations.student_id AND l.status='pending')
    ${versions?'AND '+sameWindows:''}`)
    .bind(id(input.id), id(input.version), id(input.studentId), id(input.lessonId), actor.accountId,...(versions||[]));
}

async function saveBooking(db, actor, input, reader) {
  const student = id(input.studentId), lesson = id(input.lessonId), teacher = id(input.teacherId);
  const [start, end] = span(input);
  if (end-start !== 120) throw problem(400, 'invalid_lesson_duration', '本课次面授时长应为 120 分钟。');
  const signature = String(input.signature || '').trim();
  if (signature.length > 70) throw problem(400, 'invalid_lesson_signature', '讲义署名请控制在 70 字以内。');
  const row = await db.prepare(`SELECT subject,lesson_date FROM user_lesson_plans
    WHERE lesson_id=? AND user_id=? AND status='pending'`).bind(lesson, student).first();
  if (!row || (input.date && day(input.date) !== row.lesson_date)) throw problem(409, 'lesson_plan_changed');
  const slots = [{ teacherId:teacher, studentId:student, date:row.lesson_date, start, end }];
  const rules=await windowRules(db,slots);
  const outside=windowConflict(rules,slots[0]);
  const peerOutside=await checkIndependent(reader, slots,input.override===true && input.confirmed===true);
  const approved=approveException(input,outside || (peerOutside ? {role:'student',hard:false,code:'peer_window'} : null));
  await db.prepare(windowSchema).run();
  const versions=['teacher','student'].flatMap(role=>{
    const person=slots[0][role+'Id'];
    return [person,rules.find(r=>r.role===role && r.personId===person)?.version||''];
  });
  const replace = Boolean(input.id || input.version);
  const statements = [];
  if (replace && input.confirmed!==true) throw problem(400,'lesson_confirmation_required','更新已保存的课表须再次确认。');
  if (replace) statements.push(removeBooking(db, actor, input, versions));
  const reservationId=replace ? input.id : crypto.randomUUID();
  // D1 batches execute in one transaction. The conditional insert can only
  // replace the exact version deleted in the preceding statement.
  statements.push(db.prepare(`INSERT INTO lesson_reservations
      (id,source,lesson_id,student_id,teacher_id,subject,lesson_date,start_minute,end_minute,signature)
    SELECT ?,'score',?,?,?,?,?,?,?,? WHERE ${adminIsActive}
      AND ${replace ? 'changes()=1' : 'NOT EXISTS (SELECT 1 FROM lesson_reservations WHERE lesson_id=?) AND '+sameWindows}`)
    .bind(reservationId, lesson, student, teacher, row.subject, row.lesson_date,
      start, end, signature, actor.accountId, ...(replace ? [] : [lesson,...versions])));
  const insertion=statements.length-1;
  if (approved) {
    await db.prepare(overrideSchema).run();
    statements.push(db.prepare(`INSERT INTO lesson_window_overrides
      SELECT id,version,student_id,teacher_id,lesson_id,?,?,? FROM lesson_reservations
      WHERE id=? AND changes()=1 AND student_id=? AND teacher_id=?`)
      .bind(input.reason.trim(),actor.accountId,new Date().toISOString(),reservationId,student,teacher));
  }
  const result = (await withBookingWindow(reader,slots,()=>db.batch(statements),approved))[insertion];
  if (result?.meta?.changes !== 1) return result;
  return { ...result, crossScheduleWarning:approved ? '已按教务特批预约，超窗风险已记录。' : await recheckIndependent(reader, slots) };
}

function saveBlock(db, actor, input) {
  const [start, end] = span(input);
  const hasDay = input.weekday != null && input.weekday !== '';
  if (hasDay === Boolean(input.date) || (hasDay && !/^[1-7]$/.test(String(input.weekday)))) {
    throw problem(400, 'invalid_unavailable_day', '请选择一个日期或每周重复的星期。');
  }
  return db.prepare(`INSERT INTO lesson_teacher_unavailable
      (id,teacher_id,blocked_date,weekday,start_minute,end_minute)
    SELECT ?,?,?,?,?,? WHERE ${adminIsActive}
      AND EXISTS (SELECT 1 FROM lesson_active_assignments WHERE student_id=? AND teacher_id=?)`)
    .bind(crypto.randomUUID(), id(input.teacherId), hasDay ? null : day(input.date),
      hasDay ? Number(input.weekday) : null, start, end, actor.accountId, id(input.studentId), input.teacherId).run();
}

export async function writeLessonReservation(db, actor, input = {}, reader) {
  requireAdmin(actor);
  const studentId = id(input.studentId);
  if (['remove','unblock'].includes(input.action) && input.confirmed !== true) {
    throw problem(400, 'lesson_confirmation_required', '请再次确认移除的排课或禁排时段。');
  }
  let result;
  try {
    switch (input.action) {
      case 'reverse':return reverseCompletion(db,actor,input);
      case 'register':{
        const learner=await db.prepare(`SELECT u.status,u.user_scene,u.subject_keys_json,p.stage,p.study_rhythm
          FROM student_profiles p LEFT JOIN users u ON p.student_id=u.student_id
          WHERE p.student_id=? AND (u.role='student' OR u.role IS NULL)`).bind(studentId).first();
        if(!learner || learner.status==='disabled')throw problem(404,'lesson_student_inactive','学员已停用或不存在，请刷新关联名单。');
        const subjects=JSON.parse(learner.subject_keys_json||'[]');
        return {ok:true,...await lessonRegister(db,studentId),
          category:learner.user_scene||learner.stage,subjects,
          assignments:(await db.prepare(assignmentsFor).bind(studentId).all()).results||[]};
      }
      case 'check-completion': {
        const row=await db.prepare("SELECT * FROM user_lesson_plans WHERE user_id=? AND lesson_id=? AND status<>'cancelled'")
          .bind(studentId,id(input.lessonId)).first();
        if (!row) throw problem(404,'lesson_plan_changed');
        return {ok:true,usage:await completionCheck(db,row,{reader,expectedVersion:input.version})};
      }
      case 'availability': result=await updateWindowRules(db,actor,input);break;
      case 'preview': {
        const links=await db.prepare(assignmentsFor).bind(studentId).all();
        if (!links.results.some(row=>row.teacherId===input.teacherId)) throw problem(403,'lesson_assignment_missing');
        if (!Array.isArray(input.ranges) || input.ranges.length>32 || !input.ranges.length) throw problem(400,'invalid_lesson_slots','请填写有效时段。');
        const slots=input.ranges.map(range=>{
          const [start,end]=span(range);
          return {teacherId:input.teacherId,studentId,date:day(input.date),start,end};
        });
        let editingId=null;
        if (input.id || input.version) {
          const own=await db.prepare(`SELECT id FROM lesson_reservations WHERE id=? AND version=? AND student_id=?
            AND lesson_id=? AND source='score'`).bind(id(input.id),id(input.version),studentId,id(input.lessonId)).first();
          if(!own)throw problem(409,'lesson_version_required');
          editingId=own.id;
        }
        const local=await checkSchoolRanges(db,{slots,preview:true},editingId);
        let remote={ok:true,conflicts:[]};
        if (reader) {
          try {remote=await reader.preview(slots);} catch {remote=null;}
          if (!remote?.ok || !Array.isArray(remote.conflicts))
            throw problem(503,'lesson_peer_unavailable','暂时无法核对独立课表，请稍后重试。');
        }
        return {ok:true,conflicts:[...remote.conflicts,...local.conflicts]};
      }
      case 'save': result = await saveBooking(db, actor, input, reader); break;
      case 'remove': result = await removeBooking(db, actor, input).run(); break;
      case 'block': result = await saveBlock(db, actor, input); break;
      case 'unblock':
        result = await db.prepare(`DELETE FROM lesson_teacher_unavailable
          WHERE id=? AND version=? AND teacher_id=? AND ${adminIsActive}
          AND EXISTS (SELECT 1 FROM lesson_active_assignments WHERE student_id=? AND teacher_id=?)`)
          .bind(id(input.id), id(input.version), id(input.teacherId), actor.accountId, studentId, input.teacherId).run();
        break;
      default: throw problem(400, 'invalid_lesson_action', '未知排课操作。');
    }
  } catch (error) {
    throw translateReservationError(error);
  }
  if (result?.meta?.changes !== 1) throw problem(409, 'lesson_version_required');
  const board = await listLessonReservations(db, actor, { studentId });
  if (result.crossScheduleWarning) board.crossScheduleWarning = result.crossScheduleWarning;
  return board;
}
