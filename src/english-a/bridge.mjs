import {recordDecision} from './access-log.mjs'
import {authorize} from './auth.mjs'
import {api} from './api.mjs'
// Only insert in an authorized host composition layer. No dependency on the math ROI gate.
export async function history(db,sid){
 const rs=async sql=>(await db.prepare(sql).bind(sid).all()).results
 const [written,school,mocks,weekly]=await Promise.all([
  rs(`SELECT opens_on day,title,score value,total_points max FROM art_gaokao_weekly_attempts WHERE student_id=? AND subject_key='en' AND status='graded' AND graded_by NOT IN ('','student_self')`),
  rs(`SELECT exam_date day,exam_name title,score_obtained value,max_score max FROM school_exam_scores WHERE student_id=? AND subject_key='en' AND entered_by_role IN ('teacher','admin')`),
  rs(`SELECT substr(graded_at,1,10) day,json_extract(paper_json,'$.title') title,score value,total_points max FROM art_mock_attempts WHERE student_id=? AND status='graded' AND graded_by NOT IN ('','student_self') AND json_valid(paper_json) AND json_extract(paper_json,'$.subject')='en'`),
  rs(`SELECT opens_on day,'英语周考' title,json_extract(result_json,'$.points') value,json_extract(result_json,'$.total') max FROM art_weekly_exams WHERE student_id=? AND subject_key='en' AND practice=0 AND status='graded' AND json_valid(result_json)`)])
 const valid=x=>Number.isFinite(x.value)&&x.max>0&&x.value>=0&&x.value<=x.max
 return [...written.filter(valid).map(x=>({...x,basis:x.max===150?'written_scaled150':x.max===120?'written120':'unknown',confirmed:true})),
 ...[...school,...mocks,...weekly].filter(valid).map(x=>({...x,basis:'unknown',confirmed:true}))]
}
export async function assignments(db,sid,day){
 return (await db.prepare(`SELECT t.task_id,t.title,t.day,t.qty,t.minutes,t.slot_id slot,
 'teacher' source,'legacy' kind,CASE WHEN v.first_at IS NULL THEN 'open' ELSE 'done' END state
 FROM cockpit_task t JOIN cockpit_v_daily v ON v.task_id=t.task_id AND v.student_id=t.student_id
 WHERE t.student_id=? AND t.subject='en' AND t.track='teacher' AND t.state='released' AND t.day<=?
 ORDER BY t.day DESC LIMIT 30`).bind(sid,day).all()).results
}
export function bindings(env,{cookieSession,getMembershipAccess,membershipAllows,origin,controlAccess,access,inPilot}){
 const hasSubject=async(studentId,accountId,subject)=>{
   const row=await env.DB.prepare("SELECT membership_status, membership_expires_at FROM users WHERE id=? AND student_id=? AND role='student' AND status='active'").bind(accountId,studentId).first()
   if(!row)return false
   const active=row.membership_status==='active'&&(!row.membership_expires_at||row.membership_expires_at>new Date().toISOString())
   const rights=await getMembershipAccess(env.DB,{role:'student',sessionAccount:true,studentId,accountId,membershipStatus:active?'active':'free',membershipExpiresAt:row.membership_expires_at},{refresh:true})
   return !!rights?.premium&&membershipAllows(rights,'art',subject)
  }
 return {origin,history,assignments,session:req=>cookieSession(req,env.DB,{readOnly:true}),
  adminAllowed:async actor=>!!(await access(env.DB,actor))&&controlAccess(actor,env),
  hasEnglish:async(sid,id)=>!!(await inPilot?.(sid,id))&&hasSubject(sid,id,'en'),
  hasMath:(sid,id)=>hasSubject(sid,id,'math')}
}
export function handleEnglishA(request,env,deps){
 if(deps.enabled!==true)return new Response(null,{status:404})
 return api(request,env.DB,bindings(env,deps))
}
// Called by the existing controller only AFTER same-origin and action confirmation.
// No HTTP grant endpoint is mounted by the preview.
export async function fromAdminConfirmation(request,env,deps,decision){
 const h=bindings(env,deps)
 if(deps.enabled!==true||request.method!=='POST'||new URL(request.url).origin!==h.origin||
 request.headers.get('origin')!==h.origin||request.headers.get('sec-fetch-site')==='cross-site'||
 request.headers.get('content-type')?.split(';')[0]!=='application/json')throw Object.assign(Error('拒绝授权'),{status:403})
 return recordDecision(env.DB,await h.session(request),h,decision)
}
// Fail closed without altering the host page, even when the new migration is absent.
export async function canMountEnglish(request,env,deps){
 if(deps.enabled!==true||request.method!=='GET')return false
 try{
 const h=bindings(env,deps)
 const u=new URL(request.url)
 if(u.origin!==h.origin)return false
 u.search=''
 const grant=await authorize(env.DB,new Request(u,{headers:request.headers}),h)
 return grant.role==='student'
 }catch{return false}
}
