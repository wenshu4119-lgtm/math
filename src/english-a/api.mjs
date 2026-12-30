import {authorize,studentGate,requireOk as check} from './auth.mjs'
import {slots,localDay,score,exercises,plan,schedule,plus} from './engine.mjs'
const reply=(data,status=200)=>Response.json(data,{status,headers:{'Cache-Control':'private, no-store','Vary':'Cookie','X-Content-Type-Options':'nosniff'}})
const norm=s=>s.trim().normalize('NFKC').toLowerCase()
export const digest=async s=>Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s))),v=>v.toString(16).padStart(2,'0')).join('')
const prefix='/api/v1/english-ledger'
async function state(db,sid,day,host){
 const rows=async(sql,...args)=>(await db.prepare(sql).bind(...args).all()).results
 const version=(await db.prepare('SELECT coalesce(max(seq),0) v FROM el_event WHERE sid=?').bind(sid).first()).v
 const [content,srs,pool,logs,legacy,tasks,stages,history,assignments]=await Promise.all([
 rows("SELECT body_json FROM el_lexeme WHERE status=? ORDER BY CAST(json_extract(body_json,'$.rank') AS INTEGER),entry_id",host.preview?'preview':'published'),
 rows('SELECT * FROM el_srs WHERE sid=?',sid),
 rows("SELECT * FROM el_pool WHERE sid=? ORDER BY state,first_day,word_key",sid),
 rows("SELECT * FROM el_event WHERE sid=? AND day=? AND kind NOT IN ('allow','deny') ORDER BY seq",sid,day),
 rows('SELECT word,meaning,collocation,source_qid FROM user_en_radiation_pool WHERE student_id=? ORDER BY created_at DESC LIMIT 80',sid),
 rows("SELECT * FROM el_task WHERE sid=? AND day<=? AND state!='paused' ORDER BY due_day",sid,day),
 rows('SELECT * FROM el_stage WHERE sid=? AND start_day<=? AND end_day>=? ORDER BY rev DESC LIMIT 1',sid,day,day),
 host.history(db,sid),host.assignments?.(db,sid,day)??[]])
 for(const row of assignments)if(!tasks.some(t=>t.source_ref===row.task_id))tasks.push(row)
 const deck=content.map(x=>JSON.parse(x.body_json)),events=logs.map(e=>({...e,result:JSON.parse(e.result_json)}))
 const exams=history.map(score).sort((a,b)=>b.day.localeCompare(a.day))
 const full=exams.find(x=>x.confirmed&&x.basis==='full150_v1')
 const work=exercises(deck,day),progress=plan(deck,srs,pool,events,day)
 const due=new Map(srs.map(v=>[v.track+':'+v.entry_id,v.next_day]))
 const priority=x=>{const when=due.get(x.track+':'+x.id);return !when?'1':when<=day?'0'+when:'2'+when}
 work.sort((a,b)=>priority(a).localeCompare(priority(b)))
 const wrong=new Set()
 for(const e of events)if(e.kind==='quiz')e.result.ok?wrong.delete(e.item_ref):wrong.add(e.item_ref)
 return {version,day,deck,srs,pool,legacy,tasks,stage:stages[0]||null,exams,full,slots,progress,queue:progress.current,wrong:[...wrong],work,
  attempted:events.filter(x=>x.kind==='quiz').map(e=>({id:e.item_ref,track:e.track,ok:e.result.ok}))}
}
export async function api(request,db,host){
 try{
 const auth=await authorize(db,request,host),{sid,actor}=auth
 const day=localDay(host.now?.()??Date.now()),path=new URL(request.url).pathname
 if(request.method==='GET'){
  check(path===prefix,404)
  const {work,...rest}=await state(db,sid,day,host)
  return reply({...rest,student:sid,role:auth.role,readOnly:auth.readOnly,preview:!!host.preview,work:work.map(({answer,...x})=>x)})
 }
 check(path===prefix+'/event',404)
 const raw=await request.text()
 check(raw.length<4096,413)
 let b;try{b=JSON.parse(raw)}catch{check(false,422)}
 check(b&&typeof b==='object'&&Object.keys(b).every(k=>['nonce','day','version','kind','track','id','answer'].includes(k))&&
 typeof b.nonce==='string'&&/^[a-zA-Z0-9_-]{12,80}$/.test(b.nonce)&&typeof b.answer==='string'&&b.answer.length<=160&&typeof b.id==='string'&&typeof b.track==='string',422)
 const hash=await digest(JSON.stringify(Object.keys(b).sort().map(k=>[k,b[k]])))
 const prior=async()=>db.prepare('SELECT request_hash,result_json,seq FROM el_event WHERE sid=? AND nonce=?').bind(sid,b.nonce).first()
 const replay=x=>{check(x.request_hash===hash,409,'回执内容冲突');return reply({duplicate:true,seq:x.seq,result:JSON.parse(x.result_json)})}
 const prev=await prior()
 if(prev)return replay(prev)
 const data=await state(db,sid,day,host)
 check(b.day===day&&data.version===b.version,409,'进度有更新，请刷新后再答')
 const {id,kind,track,answer}=b,word=data.deck.find(x=>x.id===id),op=crypto.randomUUID()
 const statements=[],result={}
 const guarded=(sql,...args)=>statements.push(db.prepare(sql).bind(...args))
 const owned='EXISTS(SELECT 1 FROM el_event WHERE op=?)'
 function srs(outcome){
   const prev=data.srs.find(x=>x.entry_id===id&&x.track===track)
   const s=schedule(prev,outcome,day)
   result.next=s.next_day
   guarded(`INSERT INTO el_srs(sid,entry_id,track,level,streak,lapses,last_day,next_day,exempt,last_seq)
    SELECT ?,?,?,?,?,?,?,?,?,seq FROM el_event WHERE op=?
    ON CONFLICT(sid,entry_id,track) DO UPDATE SET level=excluded.level,streak=excluded.streak,
      lapses=excluded.lapses,last_day=excluded.last_day,next_day=excluded.next_day,exempt=excluded.exempt,
      last_seq=excluded.last_seq,rev=el_srs.rev+1 WHERE excluded.last_seq>el_srs.last_seq`,
    sid,id,track,s.level,s.streak,s.lapses,s.last_day,s.next_day,s.exempt,op)
 }
 function addSource(){
   const {ref,text}=word.context
   if(data.pool.some(x=>x.entry_id===id&&x.source_ref===ref&&x.state==='open')){result.exists=true;return}
   guarded(`INSERT INTO el_pool(sid,word_key,entry_id,track,source_type,source_ref,context_ref,first_day,last_day,hits,state)
    SELECT ?,?,?,'pool','qbank',?,?,?,?,0,'open' WHERE ${owned}
    ON CONFLICT(sid,word_key,track,source_type,source_ref) DO UPDATE SET hits=0,state='open',last_day=excluded.last_day,rev=el_pool.rev+1`,
    sid,norm(word.word),id,ref,text,day,day,op)
   result.queued=true
 }
 if(kind==='flash'){
   check(track==='flash'&&word?.kind==='word'&&['known','fuzzy','forget','slash','undo'].includes(answer),422)
   if(answer!=='undo')check(data.progress.next.includes(id),409,'本卡已提交')
   srs(answer);result.answer=answer
 }else if(kind==='quiz'){
   const q=data.work.find(x=>x.id===id&&x.track===track)
   check(q&&answer.trim(),422)
   result.ok=norm(answer)===norm(q.answer);result.solution=q.answer
   if(['spell','pair'].includes(track))srs(result.ok?'known':'forget')
   if(!result.ok&&word?.kind==='word'&&word.context?.ref)addSource()
 }else if(kind==='poolAdd'){
   check(track==='pool'&&word?.kind==='word'&&word.context?.ref,422)
   addSource()
   if(result.exists)return reply({duplicate:true,result,seq:data.version})
 }else if(kind==='poolQuiz'){
   check(track==='pool'&&word&&data.queue.includes(id)&&answer.trim(),422)
   const record=data.pool.find(p=>p.entry_id===id&&p.state==='open')
   result.ok=norm(answer)===norm(word.word);result.solution=word.word
   result.hits=result.ok?(record.hits>0&&record.last_day===plus(day,-1)?record.hits+1:1):0
   guarded(`UPDATE el_pool SET hits=?,last_day=?,state=?,rev=rev+1 WHERE sid=? AND entry_id=? AND state='open' AND ${owned}`,
     result.hits,day,result.hits>=2?'resolved':'open',sid,id,op)
 }else if(kind==='poolCheck'){
   check(track==='pool'&&id==='pool'&&!data.queue.length,422,'请先完成生词复测')
   if(data.progress.completed.pool)return reply({duplicate:true,seq:data.version,result:{ok:true}})
   result.ok=true
 }else if(kind==='task'){
   const t=data.tasks.find(t=>t.task_id===id&&t.state==='open')
   check(t&&t.kind==='practice'&&data.progress.completed[t.slot]&&track==='task',422,'请先完成对应练习')
   guarded(`UPDATE el_task SET state='done',rev=rev+1 WHERE sid=? AND task_id=? AND ${owned}`,sid,id,op)
 }else check(false,422)
 const insert=db.prepare(`INSERT INTO el_event(sid,nonce,request_hash,op,day,task_id,kind,item_ref,track,result_json,actor)
  SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT coalesce(max(seq),0) FROM el_event WHERE sid=?)=?
  AND ${studentGate} ON CONFLICT(sid,nonce) DO NOTHING`).bind(sid,b.nonce,hash,op,day,kind==='task'?id:null,kind,id,track,JSON.stringify(result),actor,sid,b.version,actor,sid)
 const [saved]=await db.batch([insert,...statements])
 if(!saved.meta.changes){await authorize(db,request,host);const old=await prior();if(old)return replay(old);check(false,409,'进度有更新，请刷新后再答')}
 return reply({seq:saved.meta.last_row_id,result})
 }catch(e){if(!e.status)console.error('English A',e.message);return reply({message:e.status?e.message:'暂未保存，请重试'},e.status||500)}
}
