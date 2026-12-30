import {consent} from './access-log.mjs'
export function requireOk(v,status=403,reason='无英语访问权限'){
 if(!v)throw Object.assign(new Error(reason),{status})
}
// Host supplies verified cookieSession and server-side membership access, never body claims.
export const studentGate=`EXISTS(SELECT 1 FROM users u JOIN cp_subject s ON s.student_id=u.student_id
 JOIN cp_rollout r ON r.student_id=u.student_id AND r.desk=1
 WHERE u.id=? AND u.student_id=? AND u.role='student' AND u.status='active' AND s.subject='en'
 AND (SELECT e.kind FROM el_event e WHERE e.sid=u.student_id AND e.track='gate:student' AND e.item_ref=u.id
 ORDER BY e.seq DESC LIMIT 1)='allow')`;
export async function authorize(db,request,host){
 const url=new URL(request.url), write=request.method==='POST'
 requireOk(url.origin===host.origin && request.headers.get('sec-fetch-site')!=='cross-site')
 requireOk(write||request.method==='GET',405)
 if(write)requireOk(request.headers.get('origin')===url.origin&&request.headers.get('content-type')?.split(';')[0]==='application/json')
 const a=await host.session(request)
 requireOk(a,401,'请先登录')
 requireOk(a.sessionAccount&&a.accountId&&!a.trial&&!a.shared&&['student','teacher','admin'].includes(a.role))
 requireOk([...url.searchParams.keys()].every(key=>key==='sid')&&url.searchParams.getAll('sid').length<=1)
 const student=a.role==='student',sid=student?a.studentId:url.searchParams.get('sid')
 requireOk(sid&&sid!=='*'&&(!student||!url.searchParams.has('sid'))&&(student||!write))
 const active=await db.prepare("SELECT 1 FROM users WHERE id=? AND role=? AND status='active'").bind(a.accountId,a.role).first()
 requireOk(active)
 const pupil=await db.prepare("SELECT id FROM users WHERE student_id=? AND role='student' AND status='active' AND "+studentGate.replace('u.id=?','u.id=users.id')).bind(sid,sid).all()
 requireOk(pupil.results.length===1 && (!student||pupil.results[0].id===a.accountId))
 requireOk(await host.hasEnglish(sid,pupil.results[0].id))
 if(a.role==='admin')requireOk(await host.adminAllowed?.(a))
 if(a.role==='teacher'){
   const allow=await consent(db,sid,'teacher',a.accountId)
   const pupilAllow=await consent(db,sid,'student',pupil.results[0].id)
   requireOk(allow?.kind==='allow'&&pupilAllow?.kind==='allow'&&JSON.parse(allow.result_json).parent===pupilAllow.seq)
   const rel=await db.prepare("SELECT teacher_id FROM cp_assignment WHERE student_id=? AND subject='en'").bind(sid).all()
   requireOk(rel.results.length===1&&rel.results[0].teacher_id===a.accountId)
 }
 return {sid,actor:a.accountId,role:a.role,readOnly:!student}
}
