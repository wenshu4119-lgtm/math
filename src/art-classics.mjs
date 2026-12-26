import {teacherAssignmentExistsSql} from '../unified-account-store.mjs';
import {defaultTodayShanghaiIso,addDaysIso} from '../art-sprint-engine.mjs';
import {requireRoleStudent} from '../rbac-account-store.mjs';
import {getArtCycle,artStudyDayAt} from './art-study-cycle.mjs';
import {getSubjectLevel} from './art-subject-levels.mjs';
import {artCourseStudentAccess} from './art-trial-content.mjs';
import {membershipAllows} from './membership-api.mjs';
import {ADMIN_STUDENT_ID,getStudentArtSubjectOverride} from './admin-student-profile.mjs';
import {rejectOtherArtQuiz} from './art-study-locks.mjs';
import {limitsFor} from './art-workload.mjs';
import {accuracyLight} from './accuracy-light.mjs';
import {planSubject,recentTeaching} from './art-priority-queue.mjs';
export const CLASSICS_PREFIX='/api/v1/art-classics/';
export {teacherClassicPlan,adminClassicPlan,handleClassics};
const fail=(status,message)=>{throw Object.assign(new Error(message),{status,code:'art_classic_invalid'})};
const all=async(db,q,...a)=>(await db.prepare(q).bind(...a).all()).results;
const config=async(db,id)=>await db.prepare(`SELECT version,daily_cap AS cap,daily_minutes AS minutes,extension FROM art_classic_settings
 WHERE student_id=? ORDER BY version DESC LIMIT 1`).bind(id).first()||{version:0,cap:0,minutes:0,extension:0};
function validateClassicPlanInput(current,input,conflictMessage='老师设置已经变化，请重新读取。'){
  const {cap,minutes,version,extension}=input;
  if(![0,1,2].includes(cap)||!Number.isInteger(minutes)||minutes<(cap?5:0)||minutes>30||typeof extension!=='boolean')fail(422,'请核对语文过关单元与可用时长。');
  if(current.version!==version)fail(409,conflictMessage);
  return {cap,minutes,version,extension};
}
async function teacherClassicPlan(db,actor,input,save=false){
  if(!actor?.sessionAccount||actor.role!=='teacher'||actor.shared||actor.trial)fail(403,'请使用已分配语文任课关系的老师账号。');
  const id=input.studentId;
  await requireRoleStudent(db,actor,id,'teacher','cn');
  const current=await config(db,id);
  if(!save)return {ok:true,...current};
  const {cap,minutes,version,extension}=validateClassicPlanInput(current,input);
  const r=await db.prepare(`INSERT INTO art_classic_settings(student_id,version,teacher_id,daily_cap,daily_minutes,extension,recorded_at)
    SELECT ?,?,?,?,?,?,? WHERE ?=coalesce((SELECT max(version) FROM art_classic_settings WHERE student_id=?),0)
    AND ${teacherAssignmentExistsSql('?','?')} ON CONFLICT DO NOTHING`).bind(id,version+1,actor.accountId,cap,cap?minutes:0,Number(extension),new Date().toISOString(),version,id,actor.accountId,id,'cn').run();
  if(!r.meta.changes)fail(409,'任务安排已更新，请刷新。');
  return {ok:true,...await config(db,id)};
}
async function adminClassicPlan(db,actor,input,save=false){
  if(actor?.role!=='admin'||actor.shared||actor.trial)fail(403,'请使用教务管理员账号操作。');
  if(typeof input?.studentId!=='string'||!ADMIN_STUDENT_ID.test(input.studentId))fail(400,'学员编号无效。');
  const row=await db.prepare(`SELECT p.student_id FROM student_profiles p
    LEFT JOIN users u ON u.student_id = p.student_id
    WHERE (p.student_id = ?1 OR u.id = ?1)
      AND p.access_role = 'student'
      AND (u.role IS NULL OR u.role = 'student')
    LIMIT 1`).bind(input.studentId).first();
  if(!row?.student_id)fail(404,'未找到该学员。');
  const sid=row.student_id;
  const current=await config(db,sid);
  if(!save)return {ok:true,...current};
  const {cap,minutes,version,extension}=validateClassicPlanInput(current,input,'古诗文设置已经变化，请重新读取。');
  const r=await db.prepare(`INSERT INTO art_classic_settings(student_id,version,teacher_id,daily_cap,daily_minutes,extension,recorded_at)
    SELECT ?,?,?,?,?,?,? WHERE ?=coalesce((SELECT max(version) FROM art_classic_settings WHERE student_id=?),0)
    AND EXISTS(SELECT 1 FROM student_profiles WHERE student_id=? AND access_role='student') ON CONFLICT DO NOTHING`)
    .bind(sid,version+1,actor.accountId||'admin',cap,cap?minutes:0,Number(extension),new Date().toISOString(),version,sid,sid).run();
  if(!r.meta.changes)fail(409,'任务安排已更新，请刷新。');
  return {ok:true,...await config(db,sid)};
}
async function calendar(db,id,today){
  const [settings,cycle,level]=await Promise.all([config(db,id),getArtCycle(db,id,today),getSubjectLevel(db,id,'cn',today)]);
  const enrolled=await db.prepare('SELECT 1 FROM art_100d_enrollments WHERE student_id=?').bind(id).first();
  const day=artStudyDayAt(cycle.start100d,today);
  const history=await all(db,`SELECT a.assignment_id,a.study_date,a.day_index,a.kind,a.level,a.unit_id,a.revision,a.status,a.correct,a.total,
    substr(a.submitted_at,1,10) AS finished_on,a.reason,a.slot,u.title,u.author,u.part,u.parts,u.work_key,u.tier,u.minutes FROM art_classic_assignments a
    JOIN art_classic_units u USING(unit_id,revision) WHERE a.student_id=? ORDER BY study_date,slot`,id);
  const catalog=await all(db,`WITH ranked AS (SELECT u.unit_id,u.revision,u.work_key,u.title,u.author,u.part,u.parts,u.tier,u.minutes,
    u.ordinal,u.node_id,row_number() OVER(PARTITION BY u.unit_id ORDER BY u.revision DESC) rn
    FROM art_classic_units u JOIN art_classic_releases r USING(batch_key) WHERE r.enabled=1
    AND r.unit_count=(SELECT count(*) FROM art_classic_units x WHERE x.batch_key=r.batch_key))
    SELECT * FROM ranked WHERE rn=1 ORDER BY tier,ordinal`);
  const current=history.filter(h=>h.study_date===today);
  const outstanding=history.filter(h=>h.status==='assigned' && h.study_date<today);
  const done=new Map(history.filter(h=>h.status==='submitted').map(h=>[h.unit_id,h]));
  const seen=new Set(history.filter(h=>h.status==='assigned'||h.study_date===today).map(h=>h.unit_id));
  const summary={ok:true,settings,today,day,level:level.level,assignments:current,
    backlog:outstanding,history:history.filter(h=>h.status==='submitted'&&h.study_date<today).reverse().slice(0,30),
    catalog:catalog.map(c=>({...c,completed:done.has(c.unit_id),passed:done.has(c.unit_id)&&done.get(c.unit_id).correct===done.get(c.unit_id).total})),
    next:[],delayed:0};
  if(!settings.cap||!enrolled||!day||day>180||current.length)return summary;
  const [taught,waits,limits]=await Promise.all([recentTeaching(db,id,'cn',today),
    all(db,`SELECT d.unit_id,count(*) AS n,min(d.due_date) AS due FROM art_classic_deferrals d
      WHERE d.student_id=? AND d.study_date<? AND NOT EXISTS(SELECT 1 FROM art_classic_assignments a
        WHERE a.student_id=d.student_id AND a.unit_id=d.unit_id AND a.study_date>=d.study_date)
      GROUP BY d.unit_id`,id,today),limitsFor(db,id,day)]);
  const wait=new Map(waits.map(w=>[w.unit_id,w]));
  const candidates=[],optional=[];
  const remainingCore=catalog.some(c=>c.tier===1&&!done.has(c.unit_id));
  for(const c of catalog){
    const prior=done.get(c.unit_id);
    if(seen.has(c.unit_id)||c.tier===2&&(!settings.extension||remainingCore))continue;
    if(c.part>1){
      const prev=done.get(c.work_key+'-'+(c.part-1));
      if(!prev||prev.correct!==prev.total)continue;
    }
    let kind='initial',due=wait.get(c.unit_id)?.due||today;
    if(prior){
      const base=prior.finished_on||prior.study_date;
      if(prior.correct<prior.total){kind='retest';due=addDaysIso(base,1)}
      else if(prior.kind==='initial'){kind='review';due=addDaysIso(base,7)}
      else continue;
      if(due>today)continue;
    }
    if(c.minutes>settings.minutes)summary.minutesNeeded=Math.max(summary.minutesNeeded||0,c.minutes);
    (kind==='review' ? optional : candidates).push({id:c.unit_id,work:c.work_key,revision:c.revision,minutes:c.minutes,subject:'cn',nodes:[c.node_id,'senior_cn_c13_i4'],
      order:c.ordinal,kind,due,wait:wait.get(c.unit_id)?.n||0});
  }
  const available=Math.min(settings.cap,limits.get('cn')??settings.cap);
  const queue=planSubject({items:candidates,subject:'cn',today,taught,limit:available,minutes:settings.minutes,
    occupied:outstanding.length,used:outstanding.reduce((sum,a)=>sum+a.minutes,0)});
  // Enrichment cannot consume time reserved for new work and error remediation.
  const room=available-outstanding.length-queue.selected.length;
  if(room>0){
    const rest=settings.minutes-[...outstanding,...queue.selected].reduce((sum,a)=>sum+a.minutes,0);
    queue.selected.push(...planSubject({items:optional,subject:'cn',today,taught,limit:room,minutes:rest}).selected);
  }
  summary.next=queue.selected;summary.delayed=queue.deferred.filter(t=>t.rank<4||t.wait>0).length;
  summary.carry=queue.deferred.filter((t,i)=>i===0||t.rank<4||t.wait>0);
  return summary;
}
async function start(db,id,today,input){
  const s=await calendar(db,id,today);
  if(s.assignments.length)return s;
  if(!s.next.length)fail(409,'今天没有可新增的语文过关任务。');
  if(input.date!==today||input.version!==s.settings.version||JSON.stringify(input.units)!==JSON.stringify(s.next.map(t=>t.id)))fail(409,'任务已调整，请重新查看今天的安排。');
  const first=crypto.randomUUID();
  const statements=s.next.map((t,i)=>db.prepare(`INSERT INTO art_classic_assignments
      (assignment_id,student_id,study_date,day_index,slot,unit_id,revision,level,kind,reason)
     SELECT ?,?,?,?,?,?,?,?,?,? WHERE (SELECT max(version) FROM art_classic_settings WHERE student_id=?)=?
       AND (?=1 OR EXISTS(SELECT 1 FROM art_classic_assignments WHERE assignment_id=?))
     ON CONFLICT DO NOTHING`).bind(i?crypto.randomUUID():first,id,today,s.day,i+1,t.id,t.revision,s.level,t.kind,t.reason,id,s.settings.version,i+1,first));
  if(s.carry?.length)statements.push(db.prepare(`INSERT INTO art_classic_deferrals
    SELECT ?,?,value->>'$.id',value->>'$.due',value->>'$.reason' FROM json_each(?)
    WHERE EXISTS(SELECT 1 FROM art_classic_assignments WHERE assignment_id=?) ON CONFLICT DO NOTHING`).bind(id,today,JSON.stringify(s.carry),first));
  await db.batch(statements);
  const result=await calendar(db,id,today);
  if(!result.assignments.length)fail(409,'计划已更新，请重新核对。');
  return result;
}
const normalize=s=>s.normalize('NFC').replace(/[\s\p{P}]/gu,'');
async function byId(db,id,assignmentId){
  if(typeof assignmentId!=='string')fail(422,'请选择今天的任务。');
  const row=await db.prepare(`SELECT a.*,u.work_key,u.title,u.author,u.part,u.parts,u.textbook,u.tier,u.payload_json
    FROM art_classic_assignments a JOIN art_classic_units u USING(unit_id,revision) WHERE student_id=? AND assignment_id=?`).bind(id,assignmentId).first();
  if(!row)fail(404,'过关任务不存在。');
  return row;
}
async function card(db,id,action,input,today){
  const a=await byId(db,id,input.assignmentId);
  const u=JSON.parse(a.payload_json), advanced=a.level==='advanced';
  const info={ok:true,assignmentId:a.assignment_id,unitId:a.unit_id,part:a.part,parts:a.parts,level:a.level,kind:a.kind,title:a.title,author:a.author,
    textbook:a.textbook,tier:a.tier,status:a.status,work:a.work_key};
  if(action==='study'){
    const {answers,advanced:challenge,...content}=u;
    return {...info,content,question:advanced?challenge[0]:null};
  }
  if(action==='quiz')return {...info,prompt:u.prompt,blanks:u.answers.length,advanced:advanced?u.advanced.slice(0,2):null};
  const expected=advanced?[...u.answers,String(u.advanced[2])]:u.answers;
  const submitted=input.answers;
  if(!Array.isArray(submitted)||submitted.length!==expected.length||submitted.some(t=>typeof t!=='string'||!normalize(t)||t.length>300))fail(422,'请先完成每一空。');
  const matches=expected.map((t,i)=>normalize(t)===normalize(submitted[i]));
  const correct=matches.filter(Boolean).length;
  const stored=JSON.stringify(submitted);
  await db.prepare(`UPDATE art_classic_assignments SET correct=?,total=?,answer_json=?,status='submitted',submitted_at=?
    WHERE student_id=? AND assignment_id=? AND status='assigned'`).bind(correct,expected.length,stored,today+'T'+new Date(Date.now()+28800000).toISOString().slice(11,23)+'+08:00',id,a.assignment_id).run();
  const confirmed=await byId(db,id,a.assignment_id);
  if(confirmed.answer_json!==stored)fail(409,'本单元已经提交，原答未改动。');
  return {...info,status:'submitted',correct,total:expected.length,matches,answers:u.answers,explanation:advanced?u.advanced[3]:'',
    light:accuracyLight(correct,expected.length),due:correct===expected.length?null:addDaysIso(confirmed.submitted_at.slice(0,10),1)};
}
async function handleClassics(request,env,url,services,today=defaultTodayShanghaiIso()){
  const headers={'Cache-Control':'private, no-store'};
  const respond=(v,status=200)=>services.reply(v,status,headers);
  try{
    const action=url.pathname.slice(CLASSICS_PREFIX.length);
    if(!['today','study','quiz','start','submit'].includes(action))return respond({error:'not_found'},404);
    const write=['start','submit'].includes(action);
    if(request.method!==(write?'POST':'GET'))return respond({error:'method_not_allowed'},405);
    if((write&&!services.sameOrigin(request,url))||request.headers.get('Sec-Fetch-Site')==='cross-site')return respond({error:'forbidden'},403);
    const actor=await services.resolveAccessIdentity(request,env,url);
    if(!actor)return respond({error:'login_required'},401);
    const db=env.DB?.withSession?.('first-primary')||env.DB;
    if(actor.courseSandbox||actor.studentId?.startsWith('guest_course_'))return respond({error:'student_only'},403);
    const access=await artCourseStudentAccess(db,actor,services.loadSceneAccount);
    if(!access||!membershipAllows(access,'art','cn'))return respond({error:'subject_denied'},403);
    const id=actor.studentId,selected=await getStudentArtSubjectOverride(db,id);
    if(selected&&!selected.includes('cn'))return respond({error:'subject_denied'},403);
    await rejectOtherArtQuiz(db,id,'classics',today);
    const input=write?await services.readJsonBody(request,16384):Object.fromEntries(url.searchParams);
    if(!input||typeof input!=='object')fail(400,'请核对提交内容。');
    const result=action==='today'?await calendar(db,id,today):action==='start'?await start(db,id,today,input):await card(db,id,action,input,today);
    delete result.carry;
    return respond(result);
  }catch(e){return respond({error:e.code||'classics_unavailable',message:e.status?e.message:'暂时无法读取古诗文，请稍后再试。'},e.status||503)}
}
