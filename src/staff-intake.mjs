import {windowRules} from './lesson-windows.mjs';
const fail=(status,message)=>{throw Object.assign(new Error(message),{code:'intake_conflict',status});};
const assertAdmin=actor=>{if(actor?.role!=='admin'||!actor.sessionAccount||!actor.accountId)fail(403,'请使用教务账号。');};
export const intakeSchema=`CREATE TABLE IF NOT EXISTS student_intake_sources(
 source_key TEXT PRIMARY KEY,student_id TEXT NOT NULL,actor_id TEXT NOT NULL,created_at TEXT NOT NULL)`;
const clean=value=>String(value||'').normalize('NFKC').trim();
const keyPattern=/^(art|quick):[\w:-]{1,160}$/;
export async function intakeSource(db,key) {
  if(!keyPattern.test(key||''))fail(400,'请选择有效的招生线索。');
  const ref=key.slice(key.indexOf(':')+1);
  const row=key.startsWith('art:')?await db.prepare(`SELECT student_name name,'art' band,
    selected_subjects subjects,current_score currentScore,target_score targetScore,channel_code channel,
    parent_phone phone FROM referral_leads WHERE id=?`).bind(ref).first():
    await db.prepare(`SELECT contact_name name,track band,json_array(subject_key) subjects,
      '五题摸底' channel,contact_phone phone FROM enrollment_quick_assessments
      WHERE assessment_id=? AND booked_at IS NOT NULL`).bind(ref).first();
  if (!row)fail(404,'该线索已不可用，请刷新列表。');
  return {...row,key,subjects:[...new Set([...(key.startsWith('art:')?['cn','math','en']:[]),...JSON.parse(row.subjects)])]};
}
export async function checkIntake(db,actor,{sourceKey,name,username}={}) {
  assertAdmin(actor);
  const source=sourceKey?await intakeSource(db,sourceKey):null;
  const sameName=clean(name||source?.name).slice(0,50);
  const login=clean(username).slice(0,60).toLowerCase();
  const phone=clean(source?.phone||'');
  let existing;
  if(source){
    const ready=await db.prepare("SELECT 1 FROM sqlite_master WHERE type='table' AND name='student_intake_sources'").first();
    if(ready) existing=await db.prepare('SELECT student_id FROM student_intake_sources WHERE source_key=?').bind(sourceKey).first();
  }
  const {results}=await db.prepare(`SELECT u.id,u.student_id,u.username,u.display_name,u.grade_band,u.status,substr(u.phone,-4) suffix,
    CASE WHEN (u.student_id=?1 AND ?1<>'') THEN 'linked' WHEN (?2<>'' AND (lower(u.username)=?2 OR u.phone=?2)) THEN 'login'
    WHEN u.phone=?3 AND ?3<>'' THEN 'contact' ELSE 'namesake' END reason
    FROM users u WHERE u.role='student' AND u.id IS NOT NULL AND (
      (u.student_id=?1 AND ?1<>'') OR (?2<>'' AND (lower(u.username)=?2 OR u.phone=?2)) OR
      (u.phone=?3 AND ?3<>'') OR (trim(u.display_name)=?4 AND ?4<>'') OR
      (?3<>'' AND EXISTS(SELECT 1 FROM parent_student_links links JOIN users p ON p.id=links.parent_id
        WHERE links.student_id=u.id AND p.phone=?3)))
    ORDER BY (u.student_id=?1) DESC,(lower(u.username)=?2) DESC,u.created_at LIMIT 20`)
    .bind(existing?.student_id||'',login,phone,sameName).all();
  return {ok:true,source:source?{...source,phone:undefined,contactSuffix:phone.slice(-4)}:null,
    matches:results.map(r=>({accountId:r.id,studentId:r.student_id,displayName:r.display_name,band:r.grade_band,
      username:r.username,status:r.status,suffix:r.suffix||r.student_id.slice(-6),reason:r.reason}))};
}

export async function validateLead(db,actor,input,student) {
  const key=input.sourceKey;
  if(!key)return null;
  const check=await checkIntake(db,actor,{sourceKey:key,name:student.displayName,username:student.username});
  if (check.matches.some(m=>m.reason==='linked'||m.reason==='login'))fail(409,'已找到对应档案，请继续授权或排课。');
  if (check.matches.length&&input.distinctPerson!==true)fail(409,'存在同名或同联系方式档案，请先核对并确认是另一位学员。');
  await db.prepare(intakeSchema).run();
  return key;
}
export function intakeWrites(db,actor,key,studentId,now) {
  if(!key)return [];
  const statements=[db.prepare('INSERT INTO student_intake_sources(source_key,student_id,actor_id,created_at) VALUES(?,?,?,?)')
    .bind(key,studentId,actor.accountId,now)];
  if(key.startsWith('art:'))statements.push(db.prepare("UPDATE referral_leads SET follow_status='enrolled' WHERE id=?").bind(key.slice(4)));
  return statements;
}
export async function attachIntake(db,actor,{sourceKey,studentId,confirmed}) {
  assertAdmin(actor);
  if(confirmed!==true)fail(400,'请核对学生身份后关联。');
  const {matches}=await checkIntake(db,actor,{sourceKey});
  if(!matches.some(m=>m.studentId===studentId&&m.status==='active'))fail(409,'没有找到匹配的在用学员。');
  await db.prepare(intakeSchema).run();
  const linked=matches.find(m=>m.reason==='linked');
  if(linked&&linked.studentId!==studentId)fail(409,'该线索已归入其他档案。');
  if(!linked)await db.batch(intakeWrites(db,actor,sourceKey,studentId,new Date().toISOString()));
  return {ok:true,studentId};
}

export async function scheduleHints(db,accounts) {
  const ids=accounts.filter(p=>p.active&&['student','teacher'].includes(p.role)).map(p=>p.role==='teacher'?p.accountId:p.studentId);
  if(!ids.length)return accounts;
  const rows=await db.prepare(`SELECT i.value id,
    (SELECT count(*) FROM lesson_active_assignments a WHERE a.teacher_id=i.value OR a.student_id=i.value) assignments,
    (SELECT count(*) FROM lesson_reservations r WHERE (r.teacher_id=i.value OR r.student_id=i.value)
       AND r.lesson_date BETWEEN date('now','+8 hours') AND date('now','+8 hours','+6 days')) load
    FROM json_each(?) i`).bind(JSON.stringify(ids)).all();
  const hints=new Map(rows.results.map(r=>[r.id,r]));
  const windows=await windowRules(db,ids.map(teacherId=>({teacherId})));
  for(const p of accounts) {
    const id=p.role==='teacher'?p.accountId:p.studentId;
    const info=hints.get(id); if(!info)continue;
    const slots=windows.find(w=>w.role===p.role&&w.personId===id)?.windows;
    p.assignmentCount=info.assignments;
    p.weekLoad=info.load;
    p.windows=slots?Object.entries(slots).filter(([,items])=>items.length).map(([k,items])=>
      (k.length===1?'周'+'一二三四五六日'[Number(k)-1]:k)+' '+items.map(row=>row.start+'–'+row.end).join('、')):[];
    p.availability=p.windows.length?p.windows.join('；'):slots?'目前无可排时段':'未设置时段，预约前需核对';
  }
  return accounts;
}

export async function assignmentImpact(db,actor,{studentId,teacherId,subjectKey}) {
  assertAdmin(actor);
  const row=await db.prepare("SELECT id,student_id,display_name FROM users WHERE (id=? OR student_id=?) AND role='student'").bind(studentId,studentId).first();
  if(!row)fail(404,'请重新选择学生。');
  const {results}=await db.prepare(`SELECT a.id,a.teacher_id teacherId,u.display_name teacherName,
    r.id booking,r.version,r.lesson_date date,r.lesson_id lessonId,r.task_id taskId,r.start_minute start,r.end_minute end,
    l.status lessonStatus FROM teacher_student_assignments a JOIN users u ON u.id=a.teacher_id
    LEFT JOIN lesson_reservations r ON r.student_id=?1 AND r.subject=a.subject_key AND r.teacher_id=a.teacher_id
    LEFT JOIN user_lesson_plans l ON l.lesson_id=r.lesson_id
    WHERE a.status='active' AND a.student_id=?2 AND a.subject_key=?3 AND a.teacher_id<>?4
    ORDER BY a.id,r.lesson_date,r.start_minute,r.id`).bind(row.student_id,row.id,subjectKey,teacherId||'').all();
  const assignments=[...new Map(results.map(r=>[r.id,{id:r.id,teacherId:r.teacherId,teacherName:r.teacherName}])).values()];
  const affected=results.filter(r=>r.booking&&r.lessonStatus!=='done');
  const digest=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify([row.id,teacherId,subjectKey,results])));
  return {ok:true,studentId:row.student_id,accountId:row.id,student:row.display_name,assignments,affected,
    version:Array.from(new Uint8Array(digest),n=>n.toString(16).padStart(2,'0')).join('')};
}
