// Weekly windows are allowlists. A date entry supersedes only that day.
// Explicit blackouts and collisions are always checked separately.
export const windowSchema = `CREATE TABLE IF NOT EXISTS lesson_window_rules(
  person_role TEXT NOT NULL CHECK(person_role IN ('teacher','student')),person_id TEXT NOT NULL,
  windows TEXT NOT NULL CHECK(json_valid(windows)),version TEXT NOT NULL,actor TEXT NOT NULL,updated_at TEXT NOT NULL,
  PRIMARY KEY(person_role,person_id)
)`;
export const overrideSchema = `CREATE TABLE IF NOT EXISTS lesson_window_overrides(
  reservation_id TEXT NOT NULL,version TEXT NOT NULL,student_id TEXT NOT NULL,teacher_id TEXT NOT NULL,
  lesson_id TEXT NOT NULL,reason TEXT NOT NULL,approved_by TEXT NOT NULL,created_at TEXT NOT NULL,
  PRIMARY KEY(reservation_id,version)
)`;

const fail=(status,code,message)=>{throw Object.assign(new Error(message),{status,code});};
const clock = value => /^(?:[01]\d|2[0-3]):[0-5]\d$|^24:00$/.test(value)
  ? Number(value.slice(0,2))*60+Number(value.slice(3)) : NaN;
const weekKey = date=>String(new Date(date+'T00:00:00Z').getUTCDay()||7);
function validDate(key) {
  return /^\d{4}-\d\d-\d\d$/.test(key) && Number.isFinite(Date.parse(key)) && new Date(key).toISOString().slice(0,10)===key;
}
function parseWindows(input) {
  if (!input || Array.isArray(input) || typeof input!=='object' || Object.keys(input).length>180)
    fail(422,'invalid_windows','请选择每周可上课的时段，或填写指定日期例外。');
  const windows={};
  for (const [key,entries] of Object.entries(input)) {
    if ((!/^[1-7]$/.test(key) && !validDate(key)) || !Array.isArray(entries) || entries.length>12)
      fail(422,'invalid_windows','请检查星期、日期和时间范围。');
    windows[key]=entries.map(row=>{
      const start=clock(String(row.start)),end=clock(String(row.end));
      if (!(start>=0 && end<=1440 && end-start>=120)) fail(422,'invalid_windows','每段时间至少包含完整的 120 分钟。');
      return {start:row.start,end:row.end};
    });
  }
  return windows;
}

export function windowConflict(rules,slot) {
  let outside=null;
  for (const role of ['teacher','student']) {
    const person=slot[role+'Id'];
    if (!person) continue;
    const windows=rules.find(row=>row.role===role && row.personId===person)?.windows;
    if (!windows) continue;
    const date=slot.date;
    const exact=Object.hasOwn(windows,date);
    if (!exact && !Object.keys(windows).some(key=>/^[1-7]$/.test(key))) continue;
    const available=windows[exact?date:weekKey(date)] || [];
    if (!available.some(x=>clock(x.start)<=slot.start && clock(x.end)>=slot.end)) {
      const conflict={role,hard:exact && available.length===0,code:role+'_outside_window'};
      if (conflict.hard) return conflict;
      outside ||= conflict;
    }
  }
  return outside;
}

export async function windowRules(db,slots) {
  const ids=[...new Set(slots.flatMap(s=>[s.studentId,s.teacherId]).filter(Boolean))];
  if (!ids.length) return [];
  try {
    const {results=[]}=await db.prepare(`SELECT person_id personId,person_role role,windows,version FROM lesson_window_rules
      WHERE person_id IN (SELECT value FROM json_each(?))`).bind(JSON.stringify(ids)).all();
    return results.map(r=>({...r,windows:JSON.parse(r.windows)}));
  } catch (e) {if (/no such table: (?:main\.)?lesson_window_rules/i.test(e.message)) return [];throw e;}
}

export async function updateWindowRules(db,actor,input) {
  if (!['teacher','student'].includes(input.role)) fail(422,'invalid_window_role','请选择老师或学员。');
  const person=input.role==='teacher'?input.teacherId:input.studentId;
  const allowed=await db.prepare(`SELECT 1 FROM lesson_active_assignments
    WHERE student_id=? AND teacher_id=? LIMIT 1`).bind(input.studentId,input.teacherId).first();
  if (!allowed) fail(403,'lesson_assignment_missing','请先确认有效的师生分配。');
  const windows=parseWindows(input.windows);
  const prior=(await windowRules(db,[input])).find(r=>r.role===input.role && r.personId===person);
  if (prior && (input.version!==prior.version || !input.confirmed)) fail(409,'window_changed','可用时段已更改，重新核对后再确认覆盖。');
  const {results=[]}=await db.prepare(`SELECT version,lesson_date date,start_minute start,end_minute end,
    teacher_id teacherId,student_id studentId FROM lesson_reservations
    WHERE ${input.role==='teacher'?'teacher_id':'student_id'}=? AND lesson_date>=date('now','+8 hours')`).bind(person).all();
  const conflict=results.find(slot=>windowConflict([{role:input.role,personId:person,windows}],slot));
  if (conflict) fail(409,'bookings_outside_window',conflict.date+' 已有预约超出新时段，请先调整该课次。');
  await db.prepare(windowSchema).run();
  return db.prepare(`INSERT INTO lesson_window_rules(person_role,person_id,windows,version,actor,updated_at)
    SELECT ?,?,?,?,?,? WHERE EXISTS (SELECT 1 FROM lesson_active_assignments WHERE student_id=? AND teacher_id=?)
      AND EXISTS(SELECT 1 FROM users WHERE id=? AND status='active' AND role='admin')
      AND NOT EXISTS(SELECT 1 FROM lesson_reservations
        WHERE ${input.role==='teacher'?'teacher_id':'student_id'}=? AND lesson_date>=date('now','+8 hours')
        AND version NOT IN (SELECT value FROM json_each(?)))
    ON CONFLICT(person_role,person_id) DO UPDATE SET windows=excluded.windows,version=excluded.version,
      actor=excluded.actor,updated_at=excluded.updated_at WHERE lesson_window_rules.version=?`)
    .bind(input.role,person,JSON.stringify(windows),crypto.randomUUID(),actor.accountId,new Date().toISOString(),
      input.studentId,input.teacherId,actor.accountId,person,JSON.stringify(results.map(r=>r.version)),input.version||'').run();
}

export function approveException(input,conflict) {
  if (!conflict) return false;
  const who=conflict.role==='teacher'?'老师':'学生';
  if (!conflict.hard && input.override===true && input.confirmed===true && typeof input.reason==='string' &&
    input.reason.trim().length>0 && input.reason.length<=240) return true;
  fail(409,'lesson_'+conflict.code,who+(conflict.hard?'当日不可排课。':'当前时段不可用，特批须由教务确认并记录原因。'));
}

export async function withRiskFlags(db,studentId,records) {
  if (!records.length) return records;
  try {
    const {results=[]}=await db.prepare(`SELECT reservation_id id,version,reason,approved_by approvedBy,created_at approvedAt
      FROM lesson_window_overrides WHERE student_id=?`).bind(studentId).all();
    return records.map(row=>{
      const grant=results.find(r=>r.id===row.id && r.version===row.version);
      return grant?{...row,risk:true,approval:grant}:row;
    });
  } catch(e) {if (/no such table: (?:main\.)?lesson_window_overrides/i.test(e.message)) return records;throw e;}
}
