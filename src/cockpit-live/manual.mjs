import {cutoff,reopen,stage,stagePlan} from './teacher-stage.mjs';
import {pending,completeToday,voidLesson,impact} from './schedule-actions.mjs';
import {command,commitOnce,previous,fingerprint} from '../cockpit-phase1/d1.mjs';
import {validateDate} from '../cockpit-phase1/config.mjs';
import {check,text,timeAt,uuid} from '../cockpit-phase2/base.mjs';
import {transfer} from '../cockpit-phase2/schedule.mjs';
import {period,facts,occupancy,conflicts,reconcile} from './manual-hours.mjs';
import {saveTemplate,single,templates} from './weekly-template.mjs';

const assignmentSql=`SELECT a.id FROM teacher_student_assignments a JOIN users u ON a.student_id=u.id
  WHERE u.student_id=? AND a.subject_key=? AND a.status='active' AND a.teacher_id=?`;

async function roster(c) {
  const pairs=await c.all(`SELECT s.student_id sid,p.display_alias name,s.subject,p.stage,u.grade_band grade,
    count(DISTINCT a.teacher_id) owners,CASE WHEN count(DISTINCT a.teacher_id)=1 THEN min(a.teacher_id) END teacherId,
    CASE WHEN count(DISTINCT a.teacher_id)=1 THEN min(a.teacher_name) END teacherName
    FROM cp_subject s JOIN student_profiles p USING(student_id) JOIN users u USING(student_id)
    LEFT JOIN cp_assignment a ON a.student_id=s.student_id AND a.subject=s.subject
    GROUP BY s.student_id,s.subject ORDER BY name,s.subject`);
  const teachers=await c.all(`SELECT id,coalesce(nullif(display_name,''),'任课老师') name,
    teaching_subjects_json subjects FROM users WHERE status='active' AND role='teacher'
    AND id IS NOT NULL AND substr(student_id,1,4)<>'mkt_' ORDER BY name,id`);
  const stages=await c.all(`SELECT DISTINCT h.student_id sid,h.subject,h.handover_week day,h.teacher_id tid,u.display_name name
    FROM cp_week_pending h JOIN users u ON u.id=h.teacher_id WHERE h.is_stage=1`);
  for(const p of pairs)p.upcoming=stages.find(h=>h.sid===p.sid&&h.subject===p.subject);
  return {pairs,teacherOptions:teachers.map(t=>({...t,subjects:JSON.parse(t.subjects)}))};
}

async function history(c,p) {
  const {from,to}=period(c.config.today,p);
  const rows=await c.all(`SELECT e.event_id eventId,e.lesson_key lessonKey,e.version,e.action,e.reason,
    v.changed_at voidTime,actor.display_name voidActor,m.version currentVersion,
    e.changed_at changedAt,e.actor_id actorId,coalesce(u.display_name,'管理员') actor,
    e.before_json oldRecord,e.after_json newRecord FROM cockpit_manual_change e
    JOIN cockpit_manual_lesson m ON m.lesson_key=e.lesson_key JOIN cockpit_plan p ON p.student_id=m.student_id
    LEFT JOIN cockpit_schedule_void v ON v.lesson_key=m.lesson_key LEFT JOIN users actor ON actor.id=v.actor_id LEFT JOIN users u ON u.id=e.actor_id WHERE p.cockpit_enabled=1
    AND ((?1 IS NOT NULL AND e.lesson_key=?1) OR (?1 IS NULL AND
    (e.old_day BETWEEN ?2 AND ?3 OR e.new_day BETWEEN ?2 AND ?3))) ORDER BY e.event_id DESC`,
    p.lessonKey??null,from,to);
  const changes=[];
  for(const {oldRecord,newRecord,voidTime,voidActor,currentVersion,...r} of rows){
    const after=JSON.parse(newRecord),before=JSON.parse(oldRecord);
    if(voidTime!=null&&r.version===currentVersion){
      const simultaneous=r.action==='cancel'&&r.reason==='删除误录课次'&&r.changedAt===voidTime;
      changes.push({...r,action:'void',reason:'删除误录课次',changedAt:voidTime,actor:voidActor,
        before:simultaneous?before:after,after:{...after,status:'void'}});
      if(simultaneous)continue;
    }
    if(before?.status==='completed'&&after.status==='scheduled')r.action='reopen';
    changes.push({...r,before,after});
  }
  const reports=await c.all(`SELECT r.lesson_key lessonKey,r.lesson_date day,r.subject,r.current_rev version,
    v.submitted_at changedAt,u.display_name actor,p.display_alias studentName
    FROM cockpit_report r JOIN cockpit_report_revision v ON v.report_id=r.report_id AND v.rev=r.current_rev
    JOIN cp_subject s ON s.student_id=r.student_id AND s.subject=r.subject
    JOIN student_profiles p ON p.student_id=r.student_id JOIN users u ON u.id=r.teacher_id
    WHERE r.lesson_key LIKE 'manual:%' AND (r.lesson_key=?1 OR (?1 IS NULL AND r.lesson_date BETWEEN ?2 AND ?3))`,
    p.lessonKey??null,from,to);
  for(const report of reports)changes.push({...report,action:'report'});
  const versions=await templates(c);
  const snapshot=w=>w&&({teacherName:w.teacherName,studentName:w.studentName,subject:w.subject,
    day:w.effectiveFrom,start:w.start,end:w.end,weekday:w.weekday,type:'regular',status:w.action==='stop'?'cancelled':'scheduled',
    note:w.note,forceReason:w.forceReason,seriesId:w.seriesId});
  for(const v of versions){
    if(p.lessonKey&&!p.lessonKey.startsWith('manual:'+v.seriesId+'-'))continue;
    if(v.voidedAt&& (p.lessonKey || v.cutWeek<=to&&(!v.effectiveTo||v.effectiveTo>=from)))
      changes.push({action:'template_void',reason:'规则作废',changedAt:v.voidedAt,version:v.version,
        actor:v.voidedBy,before:snapshot(v),after:{...snapshot(v),status:'void'},lessonKey:'系列 '+v.seriesId});
    if(v.stopOn&&v.stopOn<=to&&v.stopOn>=from&&v.latest)
      changes.push({action:'template_stop',reason:v.cutReason,changedAt:v.cutTime,version:v.version,
        actor:v.cutActor,before:snapshot(v),after:{...snapshot(v),day:v.stopOn,status:'cancelled'},lessonKey:'系列 '+v.seriesId});
    if(!p.lessonKey&&(v.cutWeek>to||v.effectiveFrom<from))continue;
    const old=versions.filter(w=>w.seriesId===v.seriesId&&w.version<v.version&&w.cutWeek<=v.cutWeek)
      .sort((a,b)=>b.cutWeek.localeCompare(a.cutWeek)||b.version-a.version)[0];
    changes.push({action:'template_'+v.action,reason:v.reason,changedAt:v.changedAt,version:v.version,
      actor:v.actor,before:snapshot(old),after:snapshot(v),lessonKey:'系列 '+v.seriesId});
  }
  return changes.filter(x=>!(x.action==='create'&&/^manual:[a-f0-9-]{36}-\d{8}$/.test(x.lessonKey)))
    .sort((a,b)=>b.changedAt-a.changedAt||b.version-a.version);
}

const clean=(s='',limit=500)=>{
  check(typeof s==='string' && s.length<=limit,422,'INVALID_TEXT');
  return s.trim();
};

async function eligible(c,sid,subject,teacherId) {
  await c.enabled(sid,subject);
  check(text(teacherId),422,'TEACHER_REQUIRED');
  const row=await c.one(`SELECT s.id studentAccount,p.display_alias studentName,
    coalesce(nullif(t.display_name,''),'任课老师') teacherName FROM users s JOIN student_profiles p USING(student_id)
    JOIN users t ON t.id=? AND t.role='teacher' AND t.status='active' AND substr(t.student_id,1,4)<>'mkt_'
    WHERE s.student_id=? AND s.role='student' AND s.status='active'
      AND (s.grade_band IS NOT 'junior' OR ? IN ('cn','math','en','phys','chem'))
      AND (json_array_length(t.teaching_subjects_json)=0 OR EXISTS
        (SELECT 1 FROM json_each(t.teaching_subjects_json) WHERE value=?))`,teacherId,sid,subject,subject);
  check(row,422,'TEACHER_SUBJECT_MISMATCH');
  return row;
}

async function bind(c,b,except=null,exceptSeries=null) {
  const {sid,subject,teacherId:to,from=null}=b;
  const {studentAccount}=await eligible(c,sid,subject,to);
  const current=await c.all(`SELECT teacher_id tid FROM teacher_student_assignments
    WHERE student_id=? AND subject_key=? AND status='active'`,studentAccount,subject);
  check(current.length<=1,409,'OWNER_AMBIGUOUS');
  check((current[0]?.tid??null)===from && from!==to,409,'STALE_VERSION');
  const reason=clean(b.reason);
  let changes={from,to,lessons:0,moved:0,manual:0};
  if (from) {
    check(reason,422,'REASON_REQUIRED');
    changes=await transfer(c,{sid,subject,from,to},{lessonKey:except,reason,exceptSeries});
  } else {
    c.change(`INSERT INTO teacher_student_assignments(id,teacher_id,student_id,subject_key,status,assigned_by,created_at)
      VALUES(?,?,?,?,'active',?,?) ON CONFLICT(teacher_id,student_id,subject_key)
      DO UPDATE SET status='active',assigned_by=excluded.assigned_by`,
      uuid(),to,studentAccount,subject,c.id,new Date(c.now*1000).toISOString());
    c.assertSQL('(SELECT count(*)=1 AND min(teacher_id)=? FROM cp_assignment WHERE student_id=? AND subject=?)',to,sid,subject);
  }
  c.change(`INSERT INTO account_audit_log(id,actor_id,action,target_id,created_at) VALUES(?,?,?,?,?)`,
    'audit_'+uuid(),c.id,from?'teacher_reassigned':'teacher_assigned',
    JSON.stringify({sid,subject,from,to,reason}),new Date(c.now*1000).toISOString());
  return changes;
}

async function modify(c,b) {
  const {operation:op,lessonKey}=b;
  const old=op==='create'?null:await c.one('SELECT * FROM cockpit_manual_lesson WHERE lesson_key=?',lessonKey);
  if(op!=='create') {
    check(!old?.series_id,409,'SCOPE_REQUIRED');
    check(old && old.version===b.version && old.status!=='cancelled',409,'STALE_VERSION');
    check((b.sid==null||b.sid===old.student_id)&&(b.subject==null||b.subject===old.subject),422,'FIXED_IDENTITY');
  }
  const sid=old?.student_id??b.sid,subject=old?.subject??b.subject;
  const reason=clean(b.reason);
  if(op==='edit'||op==='cancel')check(reason,422,'REASON_REQUIRED');
  if(op==='cancel')check(old.status!=='completed',409,'COMPLETED_PROTECTED');
  const version=(old?.version??0)+1;
  if(op==='cancel'||op==='complete') {
    check(await c.one('SELECT 1 FROM cockpit_plan WHERE student_id=? AND cockpit_enabled=1',sid),403,'COCKPIT_DISABLED');
    const early=op==='complete'&&timeAt(old.lesson_date,old.end_minute)>c.now;
    if(op==='complete')check(old.status==='scheduled'&&(!early||b.confirmDay===old.lesson_date&&b.confirmDay===c.config.today),409,'LESSON_NOT_ENDED');
    c.change(`UPDATE cockpit_manual_lesson SET status=?,version=version+1,actor_id=?,changed_at=?,action=?,reason=?
      WHERE lesson_key=? AND version=? AND status<>'cancelled'`,
      op==='complete'?'completed':'cancelled',c.id,c.now,op,reason,lessonKey,b.version);
    return {lessonKey,version,operation:op,early,needsConfirmation:!!b.confirmDay};
  }
  const teacherId=b.teacherId??old?.teacher_id;
  const historical=old && (old.status==='completed'||timeAt(old.lesson_date,old.start_minute)<=c.now);
  const keepInstructor=historical && teacherId===old.teacher_id;
  if(keepInstructor)await c.enabled(sid,subject);
  const {studentName,teacherName}=keepInstructor?{studentName:old.student_name,teacherName:old.teacher_name}:
    await eligible(c,sid,subject,teacherId);
  const current=await c.owner(sid,subject);
  let handover;
  const once=op==='edit'&&b.substitute===true;
  if (teacherId!==current && !keepInstructor && !once) {
    // Changing the responsible teacher is never an unconfirmed one-off override.
    check(op==='edit' && old.teacher_id===current && b.changeOwner===true &&
      old.status==='scheduled' && timeAt(old.lesson_date,old.start_minute)>c.now,409,'OWNER_CHANGED');
    handover=await bind(c,{sid,subject,teacherId,from:current,reason},lessonKey);
  }
  const dates=op==='create'&&b.dates?b.dates:[b.day??old?.lesson_date];
  check(Array.isArray(dates)&&dates.length>0&&dates.length<=7&&new Set(dates).size===dates.length,422,'INVALID_DATES');
  dates.forEach(validateDate);
  dates.sort();
  if(dates.length>1)check(Date.parse(dates.at(-1))-Date.parse(dates[0])<=6*86400000,422,'INVALID_DATES');
  const start=b.start??old?.start_minute,end=b.end??old?.end_minute;
  check(Number.isInteger(start)&&Number.isInteger(end)&&start>=0&&end<=1440&&end>start,422,'INVALID_TIME');
  const type=b.type??old?.lesson_type??'regular';
  check(['regular','extra','makeup'].includes(type),422,'INVALID_LESSON_TYPE');
  const note=clean(b.note??old?.note),forceReason=clean(b.forceReason);
  const days=await occupancy(c,dates[0],dates.at(-1));
  const changed=[];
  const future=!old&&await c.one(`SELECT h.handover_week day,h.teacher_id tid,h.assignment_id aid,u.display_name name
    FROM cp_week_pending h JOIN users u ON u.id=h.teacher_id WHERE h.student_id=? AND h.subject=? AND h.is_stage=1 LIMIT 1`,sid,subject);
  for(const day of dates) {
    const id=old?.lesson_key??'manual:'+uuid();
    const status=old?.status??(b.completed===true?'completed':'scheduled');
    if(keepInstructor && teacherId!==current && !once) check(timeAt(day,start)<=c.now,409,'OWNER_CHANGED');
    if(!old&&status==='completed')check(timeAt(day,end)<=c.now,409,'LESSON_NOT_ENDED');
    const target=future&&day>=future.day?future:null;
    const actual=target?.tid??teacherId;
    const flags=conflicts(c,{sid,teacherId:actual,start,end,day,lessonKey:id},days);
    const args=[actual,sid,subject,actual,studentName,target?.name??teacherName,day,start,end,type,note,
      JSON.stringify(flags),flags.length?forceReason:'',reason,c.id,c.now];
    if(old) {
      c.change(`UPDATE cockpit_manual_lesson SET teacher_id=?,assignment_id=coalesce(?,(${assignmentSql})),
        student_name=?,teacher_name=?,lesson_date=?,start_minute=?,end_minute=?,lesson_type=?,note=?,
        conflicts_json=?,force_reason=?,reason=?,actor_id=?,changed_at=?,action='edit',version=version+1
        WHERE lesson_key=? AND version=? AND status<>'cancelled'`,
        teacherId,keepInstructor||once?old.assignment_id:null,...args.slice(1),id,b.version);
    } else {
      c.change(`INSERT INTO cockpit_manual_lesson(teacher_id,assignment_id,student_name,teacher_name,lesson_date,
        start_minute,end_minute,lesson_type,note,conflicts_json,force_reason,reason,actor_id,changed_at,
        lesson_key,student_id,subject,status,version,action) VALUES(?,coalesce(?,(${assignmentSql})),?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,'create')`,
        actual,target?.aid??null,...args.slice(1),id,sid,subject,status);
    }
    changed.push({lessonKey:old?.lesson_key??id,day,conflicts:flags,stageTeacher:target?.name});
  }
  return {operation:op,version,lessons:changed,needsConfirmation:changed.some(l=>l.stageTeacher),minutes:(end-start)*changed.length,handover,
    conflict:changed.some(r=>r.conflicts.length>0)};
}

export async function manual(c,req,path,p) {
  c.allow('admin');
  if(req.method==='GET') {
    if(path==='manual/stage')return stagePlan(c,p);
    if(path==='manual/pending')return pending(c);
    if(path==='manual/history')return history(c,p);
    if(path==='manual/templates')return templates(c,p);
    check(path==='manual',404,'NOT_FOUND');
    const {from,to}=period(c.config.today,p);
    const [students,rows,days,movedOut]=await Promise.all([roster(c),facts(c,from,to,p.mode??'all'),occupancy(c,from,to),
      c.all(`SELECT m.lesson_key lessonKey,m.student_name studentName,m.subject,m.origin_day originDay,m.lesson_date day
        FROM cockpit_manual_lesson m JOIN cockpit_plan p USING(student_id)
        WHERE p.cockpit_enabled=1 AND m.origin_day BETWEEN ? AND ? AND m.lesson_date<>m.origin_day
        AND m.status<>'cancelled' ORDER BY m.origin_day`,from,to)]);
    return {from,to,movedOut,today:c.config.today,...students,...reconcile(c,rows,days,p.mode??'all')};
  }
  check(req.headers.get('origin')===new URL(req.url).origin && req.headers.get('sec-fetch-site')!=='cross-site',403,'ORIGIN_DENIED');
  check(req.headers.get('content-type')?.split(';')[0]==='application/json',415,'JSON_REQUIRED');
  const raw=await req.text();
  check(raw.length<=16000,413,'BODY_TOO_LARGE');
  const body=JSON.parse(raw);
  check(body && typeof body==='object' && !Array.isArray(body),400,'INVALID_INPUT');
  const {confirmToken,...b}=body;
  const preview=path==='manual/preview';
  const series=/^manual\/templates\/([a-f0-9-]{36})\/(revise|stop|voidRule)$/.exec(path);
  const occurrence=/^manual\/occurrences\/(manual:[a-f0-9-]{36}-\d{8})\/(adjust|cancel|complete)$/.exec(decodeURIComponent(path));
  const fixed=path==='manual/templates'?'template':series?.[2]??(occurrence?
    ({adjust:'adjust',cancel:'pause',complete:'finish'})[occurrence[2]]:null);
  if(series)b.seriesId=series[1];
  if(occurrence)b.lessonKey=occurrence[1];
  const match=/^manual\/lessons\/(manual:[\da-f-]+)(?:\/(cancel|complete))?$/.exec(decodeURIComponent(path));
  const op=preview?b.operation:['manual/stage','manual/reopen','manual/cutoff'].includes(path)?path.slice(7):path==='manual/voidLesson'?'voidLesson':path==='manual/completeToday'?'completeToday':fixed?fixed:path==='manual/assignments'?'assign':path==='manual/lessons'?'create':
    match?match[2]??'edit':null;
  const templateOp=['template','revise','stop'].includes(op),singleOp=['adjust','pause','finish'].includes(op);
  check((templateOp||singleOp||['create','edit','cancel','complete','assign','voidRule','voidLesson','completeToday','reopen','stage','cutoff'].includes(op)) &&
    req.method===(!preview&&op==='edit'?'PATCH':'POST'),405,'METHOD_NOT_ALLOWED');
  b.operation=op;
  if(match)b.lessonKey=match[1];
  if(!templateOp&&!['assign','create','voidRule','completeToday','stage','cutoff'].includes(op))check(text(b.lessonKey),422,'INVALID_LESSON');
  if(['revise','stop','voidRule','cutoff'].includes(op))check(text(b.seriesId),422,'SCOPE_REQUIRED');
  const sig=await fingerprint(['manual',b]);
  const key=req.headers.get('idempotency-key');
  if(!preview) {
    check(text(key)&&key.length<=128&&!key.startsWith('lesson-start:'),428,'PRECONDITION_REQUIRED');
    const prior=await previous(c,c.id,key,sig);
    if(prior)return prior.data;
  }
  const data=op==='stage'?await stage(c,b,eligible):op==='cutoff'?await cutoff(c,b):op==='reopen'?await reopen(c,b):
    op==='completeToday'?await completeToday(c,b):op==='voidLesson'?await voidLesson(c,b):
    op==='voidRule'?{needsConfirmation:true}:templateOp?await saveTemplate(c,b,eligible,bind):singleOp?await single(c,b,eligible):
    op==='assign'?await bind(c,b):await modify(c,b);
  if(['revise','stop','voidRule','edit','adjust','cancel','pause','voidLesson','reopen','cutoff'].includes(op)){
    // Never let a client-supplied series broaden a single-lesson operation.
    data.impact=await impact(c,{...b,seriesId:templateOp||op==='voidRule'||op==='cutoff'?b.seriesId:null});
    if(data.impact.protected&&!preview)check(false,409,'COMPLETED_PROTECTED');
    if(data.impact.completed||data.impact.reports||data.impact.started){
      if(!preview&&!confirmToken)check(false,409,'LESSON_LOCKED');
      data.needsConfirmation=true;
    }
  }
  const challenge=[c.id,sig,c.config.configVersion,c.config.today,data.impact,data.count];
  if(preview) {
    if(op==='create')data.lessons.forEach(r=>delete r.lessonKey);
    return {...data,confirmToken:await c.ticket(challenge,c.now)};
  }
  if(data.conflict) check(b.force===true&&text(b.forceReason),409,'MANUAL_CONFLICT');
  if(data.needsConfirmation||data.conflict||data.handover||op==='cancel'||op==='assign'&&b.from||confirmToken)
    check(text(confirmToken)&&await c.ticket(challenge,c.now,confirmToken),409,'CONFIRMATION_REQUIRED');
  const receipt={data};
  command(c,c.id,key,'manual/'+op,sig,b.lessonKey??b.seriesId??data.versions?.[0]?.seriesId??data.lessons?.[0]?.lessonKey??b.sid??data.day,data.version??1,receipt,c.now);
  return (await commitOnce(c,c.id,key,sig,receipt)).data;
}
