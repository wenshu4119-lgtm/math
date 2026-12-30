// English opt-in is independent of enrollment. Only the existing admin controller
// can append a decision. No client-facing grant action exists on the student API.
import {localDay} from './engine.mjs'
import {requireOk as check} from './auth.mjs'
export async function consent(db,sid,role,id){
 return db.prepare("SELECT seq,kind,actor,result_json FROM el_event WHERE sid=? AND track=? AND item_ref=? AND kind IN ('allow','deny') ORDER BY seq DESC LIMIT 1")
 .bind(sid,'gate:'+role,id).first()
}
export async function recordDecision(db,actor,host,input){
 check(actor?.sessionAccount&&actor.role==='admin'&&!actor.shared&&!actor.trial&&actor.accountId&&await host.adminAllowed?.(actor))
 const {sid,role,accountId,allow,expected,nonce}=input
 check(['student','teacher'].includes(role)&&[sid,accountId].every(x=>typeof x==='string'&&x.trim()&&x!=='*')&&
 typeof allow==='boolean'&&Number.isSafeInteger(expected)&&expected>=0&&typeof nonce==='string'&&/^[\w-]{12,80}$/.test(nonce),422)
 const active=await db.prepare("SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active'").bind(actor.accountId).first()
 check(active)
 const track='gate:'+role,kind=allow?'allow':'deny',key='gate:'+nonce
 const fingerprint=JSON.stringify([actor.accountId,sid,role,accountId,kind,expected])
 const prior=async()=>db.prepare("SELECT seq,request_hash FROM el_event WHERE sid=? AND nonce=?").bind(sid,key).first()
 const old=await prior()
 if(old){check(old.request_hash===fingerprint,409);return old.seq}
 let parent=0
 if(allow){
   const pupil=await db.prepare(`SELECT u.id FROM users u JOIN cp_rollout r ON r.student_id=u.student_id
    JOIN cp_subject s ON s.student_id=u.student_id WHERE u.student_id=? AND u.role='student'
    AND u.status='active' AND s.subject='en' AND r.desk=1`).bind(sid).all()
   check(pupil.results.length===1&&await host.hasEnglish(sid,pupil.results[0].id))
   if(role==='student')check(pupil.results[0].id===accountId)
   else {
    const p=await consent(db,sid,'student',pupil.results[0].id)
    check(p?.kind==='allow');parent=p.seq
    const t=await db.prepare("SELECT teacher_id FROM cp_assignment WHERE subject='en' AND student_id=?").bind(sid).all()
    check(t.results.length===1&&t.results[0].teacher_id===accountId)
    check(await db.prepare("SELECT 1 FROM users WHERE id=? AND role='teacher' AND status='active'").bind(accountId).first())
   }
 }
 const result=await db.prepare(`INSERT INTO el_event(sid,nonce,request_hash,op,day,kind,item_ref,track,result_json,actor)
 SELECT ?,?,?,?,?,?,?,?,?,? WHERE EXISTS(SELECT 1 FROM users WHERE id=? AND role='admin' AND status='active')
 AND (SELECT coalesce(max(seq),0) FROM el_event WHERE sid=? AND track=? AND item_ref=?)=?
 ON CONFLICT(sid,nonce) DO NOTHING`).bind(sid,key,fingerprint,crypto.randomUUID(),localDay(),kind,accountId,track,JSON.stringify({parent}),actor.accountId,actor.accountId,sid,track,accountId,expected).run()
 if(result.meta.changes)return result.meta.last_row_id
 const again=await prior();check(again?.request_hash===fingerprint,409);return again.seq
}
