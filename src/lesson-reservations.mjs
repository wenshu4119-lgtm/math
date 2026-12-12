const errors = {
  lesson_assignment_missing: '未找到有效的教师与学员科目分配，或该科有多位老师。请先在账号管理中确认授课关系并指定老师。',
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
  return { ok: true, assignments: links.results || [], reservations: (slots.results || []).map(withTime),
    teacherBusy: (other.results || []).map(withTime), fullTime: Boolean(fullTime.results?.length),
    unavailable: (blocks.results || []).map(withTime) };
}

const adminIsActive = "EXISTS (SELECT 1 FROM users WHERE id=? AND status='active' AND role='admin')";
function removeBooking(db, actor, input) {
  return db.prepare(`DELETE FROM lesson_reservations WHERE id=? AND version=? AND student_id=?
    AND lesson_id=? AND source='score' AND ${adminIsActive}
    AND EXISTS (SELECT 1 FROM user_lesson_plans l WHERE l.lesson_id=lesson_reservations.lesson_id
      AND l.user_id=lesson_reservations.student_id AND l.status='pending')`)
    .bind(id(input.id), id(input.version), id(input.studentId), id(input.lessonId), actor.accountId);
}

async function saveBooking(db, actor, input) {
  const student = id(input.studentId), lesson = id(input.lessonId), teacher = id(input.teacherId);
  const [start, end] = span(input);
  if (end-start !== 120) throw problem(400, 'invalid_lesson_duration', '本课次面授时长应为 120 分钟。');
  const signature = String(input.signature || '').trim();
  if (signature.length > 70) throw problem(400, 'invalid_lesson_signature', '讲义署名请控制在 70 字以内。');
  const row = await db.prepare(`SELECT subject,lesson_date FROM user_lesson_plans
    WHERE lesson_id=? AND user_id=? AND status='pending'`).bind(lesson, student).first();
  if (!row || (input.date && day(input.date) !== row.lesson_date)) throw problem(409, 'lesson_plan_changed');
  const replace = Boolean(input.id || input.version);
  const statements = [];
  if (replace) statements.push(removeBooking(db, actor, input));
  // D1 batches execute in one transaction. The conditional insert can only
  // replace the exact version deleted in the preceding statement.
  statements.push(db.prepare(`INSERT INTO lesson_reservations
      (id,source,lesson_id,student_id,teacher_id,subject,lesson_date,start_minute,end_minute,signature)
    SELECT ?,'score',?,?,?,?,?,?,?,? WHERE ${adminIsActive}
      AND ${replace ? 'changes()=1' : 'NOT EXISTS (SELECT 1 FROM lesson_reservations WHERE lesson_id=?)'}`)
    .bind(replace ? input.id : crypto.randomUUID(), lesson, student, teacher, row.subject, row.lesson_date,
      start, end, signature, actor.accountId, ...(replace ? [] : [lesson])));
  return (await db.batch(statements)).at(-1);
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

export async function writeLessonReservation(db, actor, input = {}) {
  requireAdmin(actor);
  const studentId = id(input.studentId);
  if (['remove','unblock'].includes(input.action) && input.confirmed !== true) {
    throw problem(400, 'lesson_confirmation_required', '请再次确认移除的排课或禁排时段。');
  }
  let result;
  try {
    switch (input.action) {
      case 'save': result = await saveBooking(db, actor, input); break;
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
  return listLessonReservations(db, actor, { studentId });
}
