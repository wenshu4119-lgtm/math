import {cookieSession} from '../unified-account-api.mjs'
import {getMembershipAccess,membershipAllows} from '../membership-api.mjs'
import {authorize,requireOk as check} from './auth.mjs'
import {canMountEnglish,handleEnglishA,fromAdminConfirmation,bindings} from './bridge.mjs'
import {studentPage,staffPage} from './view.mjs'
import {mayUseMath,pilot,moduleTag} from './switch.mjs'
const api='/api/v1/english-ledger',staff=api+'/access'
const students=['/student/english-ledger','/student/english-vocab']
const pages=['/admin/english-access','/teacher/english-ledger']
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff','X-Robots-Tag':'noindex, nofollow'}
const html=s=>new Response(s,{headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'"}})
const json=(body,status=200)=>Response.json(body,{status,headers})
const back=()=>new Response(null,{status:302,headers:{...headers,Location:'/student/cockpit?subject=en'}})
export const englishPath=p=>students.includes(p)||pages.includes(p)||p===api||p.startsWith(api+'/')
const valid=a=>a?.sessionAccount&&a.accountId&&!a.shared&&!a.trial
const admin=(a,e)=>valid(a)&&a.role==='admin'&&
 (e.COCKPIT_CONTROL_ADMIN_IDS===undefined||String(e.COCKPIT_CONTROL_ADMIN_IDS).split(',').some(id=>id.trim()===a.accountId))
function deps(origin,env){
 return {cookieSession,getMembershipAccess,membershipAllows,enabled:true,origin,controlAccess:admin,inPilot:pilot(env),
 access:async(db,a)=>!!(valid(a)&&await db.prepare("SELECT 1 FROM users WHERE id=? AND status='active' AND role=?").bind(a.accountId,a.role).first())}
}
async function roster(db,a,h){
 const isAdmin=a.role==='admin'
 const people=(await db.prepare(`SELECT DISTINCT u.student_id sid,u.id,u.display_name name,r.desk FROM users u
 JOIN cp_subject s ON s.student_id=u.student_id AND s.subject='en'
 LEFT JOIN cp_rollout r ON u.student_id=r.student_id
 WHERE u.role='student' AND u.status='active' ORDER BY u.display_name,u.student_id`).all()).results
 const assignments=(await db.prepare("SELECT student_id sid,teacher_id id,teacher_name name FROM cp_assignment WHERE subject='en'").all()).results
 const last=(await db.prepare(`SELECT sid,item_ref id,seq,track,kind,result_json FROM el_event WHERE seq IN
 (SELECT MAX(seq) FROM el_event WHERE track IN ('gate:student','gate:teacher') GROUP BY sid,item_ref,track)`).all()).results
 const find=(p,role,id)=>last.find(d=>d.sid===p.sid&&d.track==='gate:'+role&&d.id===id)
 const items=[]
 for(const p of people){
   if(!await h.hasEnglish(p.sid,p.id))continue
   const rel=assignments.filter(x=>x.sid===p.sid),teacher=rel.length===1?rel[0]:null
   const s=find(p,'student',p.id),t=teacher&&find(p,'teacher',teacher.id)
   const on=s?.kind==='allow',to=!!(on&&t?.kind==='allow'&&JSON.parse(t.result_json).parent===s.seq)
   if(!isAdmin){
    if(to&&p.desk===1&&teacher.id===a.accountId&&await h.hasEnglish(p.sid,p.id))items.push({name:p.name,sid:p.sid})
    continue
   }
   items.push({...p,on,version:s?.seq||0,teacher:teacher?{...teacher,on:to,version:t?.seq||0}:null,ambiguous:rel.length>1})
 }
 return {admin:isAdmin,items}
}
export async function englishRoute(req,env,url){
 const p=url.pathname,db=env.DB,hooks=deps(url.origin,env),h=bindings(env,hooks)
 try{
  if(p===api||p===api+'/event')return await handleEnglishA(req,env,hooks)
  if(p===api+'/navigation'){
   check(req.method==='GET',405)
   const g=await authorize(db,req,h)
   return json({role:g.role,readOnly:g.readOnly,math:await mayUseMath(req,env,g,h)})
  }
  if(students.includes(p)){
   check(req.method==='GET',405)
   try{await authorize(db,req,h)}catch(e){if(e.status===401||e.status===403)return back();throw e}
   return html(studentPage)
  }
  if(!pages.includes(p)&&p!==staff)return json({message:'未找到'},404)
  const a=await h.session(req)
  check(a,401,'请先登录')
  check(req.headers.get('sec-fetch-site')!=='cross-site'&&!url.search&&valid(a)&&['admin','teacher'].includes(a.role))
  check(await hooks.access(db,a))
  const isAdmin=a.role==='admin'
  if(isAdmin)check(admin(a,env))
  if(p===staff&&req.method==='POST'){
    check(isAdmin)
    const raw=await req.text();check(raw.length<2048,413)
    let body;try{body=JSON.parse(raw)}catch{check(false,422)}
    check(body&&typeof body==='object'&&Object.keys(body).every(k=>['sid','role','accountId','expected','nonce','allow'].includes(k)),422)
    const seq=await fromAdminConfirmation(req,env,hooks,body)
    return json({ok:true,seq})
  }
  check(req.method==='GET',405)
  if(p!==staff)check(isAdmin?p===pages[0]:p===pages[1])
  const list=await roster(db,a,h)
  if(!isAdmin)check(list.items.length)
  return p===staff?json(list):html(staffPage(isAdmin))
 }catch(e){return json({message:e.status===409?'授权版本已变化，请刷新后再试':e.status===401?'请先登录':e.status?'请核对英语会员、驾驶舱开关和授课关系':'读取失败，请稍后重试'},e.status||503)}
}
// No branch here rewrites existing course links, tasks or scores.
export const checkEnglish=(req,env)=>canMountEnglish(req,env,deps(new URL(req.url).origin,env))
export async function decorateEnglish(req,env,view,role){
 if(req.method!=='GET'||view.status!==200||!view.headers.get('content-type')?.includes('text/html'))return view
 const url=new URL(req.url),hooks=deps(url.origin,env)
 if(url.searchParams.has('special')||url.searchParams.has('homework'))return view
 let link=''
 try{
   const a=await cookieSession(req,env.DB,{readOnly:true})
   if(!valid(a)||a.role!==role)return view
   if(role==='student'){
    if(!await canMountEnglish(req,env,hooks))return view
    link=moduleTag('mount',await mayUseMath(req,env,{role:'student'},hooks)?'data-double="1"':'')
   }else{
    if(!await hooks.access(env.DB,a))return view
    if(role==='admin'&&!admin(a,env))return view
    if(role==='teacher'&&!(await roster(env.DB,a,bindings(env,hooks))).items.length)return view
    link=role==='admin'?'<a class="back" href="/admin/english-access">新版英语授权</a>':'<a class="back" href="/teacher/english-ledger">英语账本</a>'
   }
 }catch{return view}
 const text=await view.text()
 const updated=role==='student'?text.replace('</head>',link+'</head>'):text.replace('<button type="button" data-switch-account>',link+'<button type="button" data-switch-account>')
 const out=new Headers(view.headers)
 for(const k of ['content-length','content-encoding','etag','last-modified'])out.delete(k)
 out.set('Cache-Control','private, no-store')
 return new Response(updated,{headers:out})
}
