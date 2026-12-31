import {digest} from './api.mjs'
import {cookieSession} from '../unified-account-api.mjs'
import {scope as mathScope} from '../cockpit-live/six-subjects.mjs'
import {enabledROI} from '../cockpit-live/roi.mjs'

// Exactly one account/student pair, supplied by the host. Missing settings fail closed.
// This extra pilot limit never substitutes for the consent event or subscription.
export function pilot(env){
 const value=env.ENGLISH_LEDGER_PILOT
 return async(sid,account)=>!!sid&&!!account&&typeof value==='string'&&/^[a-f0-9]{64}$/.test(value)
  &&await digest(JSON.stringify(['english-ledger',sid,account]))===value
}
export async function mayUseMath(req,env,grant,host){
 if(grant.role==='student')return !!(await mathScope(req,env,new URL(req.url)))?.allowed?.includes('math')
 if(grant.role!=='admin')return false
 const row=await env.DB.prepare("SELECT id FROM users WHERE student_id=? AND role='student' AND status='active'").bind(grant.sid).first()
 return !!row&&await enabledROI(env.DB,grant.sid)&&await host.hasMath(grant.sid,row.id)
}
export function inject(view,insert){
 return view.text().then(text=>{
  const headers=new Headers(view.headers)
  for(const k of ['content-length','content-encoding','etag','last-modified','content-md5'])headers.delete(k)
  headers.set('Cache-Control','private, no-store');headers.set('Vary','Cookie')
  if(text.includes('components/math-ledger.js?v=mark30b')){
   insert='<link rel="modulepreload" href="/frontend/components/math-results.js?v=mark30b">'+insert
  }
  return new Response(text.replace('components/math-ledger.js?v=mark30b','components/math-ledger.js?v=nav2').replace('</head>',insert+'</head>'),{headers,status:view.status})
 })
}
export const moduleTag=(name,extra='')=>'<script type="module" src="/frontend/english-a/'+name+'.js?v='+(name==='shared'?'nav2':'nav1')+'" '+extra+'></script>'
export async function attachToMath(req,env,view,checkEnglish){
 const u=new URL(req.url)
 if(req.method!=='GET'||u.hostname!=='mrxu.uk'||view.status!==200||!view.headers.get('content-type')?.includes('text/html'))return view
 try{
  if(u.pathname==='/admin/math-stage')return inject(view,moduleTag('shared','data-math="admin"'))
  if(u.pathname!=='/student/math-ledger')return view
  if(!await checkEnglish(req,env))return inject(view,'')
  return inject(view,moduleTag('shared','data-math="student"'))
 }catch{return view}
}
export async function attachToWorkspace(req,env,view,checkEnglish){
 const u=new URL(req.url)
 if(req.method!=='GET'||u.hostname!=='mrxu.uk'||u.pathname!=='/student'||view.status!==200||!view.headers.get('content-type')?.includes('text/html'))return view
 try{
   const a=await cookieSession(req,env.DB,{readOnly:true})
   if(!a?.sessionAccount||a.role!=='student'||a.trial||a.shared)return view
   const math=!!(await mathScope(req,env,u))?.allowed?.includes('math')
   if(!math&&!await checkEnglish(req,env))return view
   return inject(view,moduleTag('workspace','data-destination="'+(math?'math':'english')+'"'))
 }catch{return view}
}
