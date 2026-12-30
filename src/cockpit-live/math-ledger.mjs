import {scope as studentScope} from './six-subjects.mjs';
import {cookieSession} from '../unified-account-api.mjs';
import {isMainSiteHost} from '../site-shell.mjs';
import {enabledROI} from './roi.mjs';
import {defaultTodayShanghaiIso,addDaysIso} from '../../art-sprint-engine.mjs';
import {mathLayout} from './map.mjs';
import {mathRule} from './math-slot-map.mjs';

import {evidence,project,markApi,lessonTag,recordLesson,catalog} from './math-mark.mjs';

const headers={'Cache-Control':'private, no-store','Vary':'Cookie','Referrer-Policy':'same-origin','X-Content-Type-Options':'nosniff'};
const send=(data,status=200)=>Response.json(data,{status,headers});
const ensure=(ok,status=422)=>{if(!ok)throw Object.assign(new Error('ledger'),{status})};
const number=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
const date=d=>typeof d==='string'&&/^20\d\d-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d;
const diff=(a,b)=>Math.round((Date.parse(a)-Date.parse(b))/86400000);
const sum=(rows,k)=>rows.reduce((s,x)=>s+x[k],0);
const json=JSON.stringify;
const rows=async(db,sql,...args)=>(await (args.length?db.prepare(sql).bind(...args):db.prepare(sql)).all()).results;
const first=(db,sql,...args)=>db.prepare(sql).bind(...args).first();
const pass=x=>x?.n>0&&x.ok*10>=x.n*8;
const light=x=>!x?.n?'gray':x.ok*10>=x.n*9?'green':pass(x)?'yellow':'red';
const redirect=path=>new Response(null,{status:302,headers:{...headers,Location:path}});

// The two composite rows keep both original weights and evidence mappings.
const merge=id=>({'17(3)':'17(2)','18(3)':'18(2)'})[id]||id;
const priority='1 2 3 4 5 6 12 13 9 15(1) 16(1) 17(1) 18(1) 7 10 14 15(2) 16(2) 8 11 17(2) 18(2)'.split(' ');
const docs=[[3,2],[117,116],[101,103],[17,18],[35,37],[284,286],[123,126],[293,294],[147,148],[42,40],[234,236],[10,9],[324,323],[27,24],[106,107],[108,111],[330,333],[331,332],[128,131],[216,217],[233,235],[241,239]];
export const paper=mathLayout.filter(x=>merge(x.slot_id)===x.slot_id).map((x,i)=>{
 const id=x.slot_id,parts=mathLayout.filter(v=>merge(v.slot_id)===id);
 const skill=parts.map(v=>v.skill).join('与');
 return {id,points:sum(parts,'points'),module:x.topic,name:x.part?x.topic+' · '+skill:i===13?'函数零点与方程':x.topic,
  type:['单选','多选','填空','解答'][i<8?0:i<11?1:i<14?2:3],rank:priority.indexOf(id),locked:x.question_no===19};
});
ensure(paper.length===25&&sum(paper,'points')===150&&sum(paper.filter(x=>!x.locked),'points')===133,500);
const rules=paper.slice(0,22).map((x,i)=>{
 const r=mathRule(x.id),parent=mathRule(['15(1)','15(1)','9','9','7','7','11','11'][i-14]||x.id);
 let modules=r.modules.length?r.modules:parent.modules;
 if(x.module==='解三角形')modules=[...parent.modules,'专题六解三角形 · 考点2余弦定理、正弦定理应用举例'];
 if(x.module==='概率统计'&&i>=14)modules=modules.filter(m=>m.includes('专题十四'));
 return {...x,docs:docs[i],modules,cards:r.cards,nodes:r.nodes,backup:parent.nodes};
});

async function history(db,sid,today){
 return rows(db,`WITH scores(subject,day,score,total,source,id) AS (
 SELECT 'math',week,json_extract(snapshot,'$.earned'),150,'确认周测',version FROM cp_roi_week
 WHERE student_id=?1 AND kind='weekly' AND json_valid(snapshot)
 UNION ALL SELECT subject_key,opens_on,json_extract(result_json,'$.points'),json_extract(result_json,'$.total'),'正式周考',exam_id
 FROM art_weekly_exams WHERE student_id=?1 AND practice=0 AND status='graded' AND json_valid(result_json)
 UNION ALL SELECT subject_key,opens_on,score,total_points,'高考周测',attempt_id
 FROM art_gaokao_weekly_attempts WHERE student_id=?1 AND status='graded' AND trim(graded_by) NOT IN ('','student_self')
 UNION ALL SELECT json_extract(paper_json,'$.subject'),date(graded_at,'+8 hours'),score,total_points,'已批模考',attempt_id
 FROM art_mock_attempts WHERE student_id=?1 AND status='graded' AND trim(graded_by) NOT IN ('','student_self') AND json_valid(paper_json)
 UNION ALL SELECT subject_key,exam_date,score_obtained,max_score,'校内考试',score_id
 FROM school_exam_scores WHERE student_id=?1 AND entered_by_role IN ('teacher','admin'))
 SELECT day,source,score,total FROM scores WHERE subject='math' AND date(day)<=?2 AND typeof(total) IN ('integer','real')
 AND typeof(score) IN ('integer','real') AND total>0 AND score BETWEEN 0 AND total ORDER BY day DESC,id DESC`,sid,today);
}

async function snapshot(db,sid,today){
 const [marks,stage,plan,events,push,exams,teacher,wrong]=await Promise.all([
 evidence(db,sid),
 first(db,'SELECT start_day start,end_day end,baseline,quantity,revision FROM ml_stage WHERE student_id=?',sid),
 first(db,`SELECT target_score,exam_date,CASE WHEN json_valid(plan_json) THEN json_extract(plan_json,'$.nextExamTarget') END goal
 FROM user_subject_plans WHERE user_id=? AND subject='math' ORDER BY updated_at DESC,revision DESC LIMIT 1`,sid),
 rows(db,'SELECT seq,nonce,day,slot,kind,minutes,detail FROM ml_event WHERE student_id=? ORDER BY seq',sid),
 rows(db,'SELECT id,slot,title,day,span,minutes FROM ml_assignment WHERE student_id=? AND day<=? ORDER BY day,id',sid,today),
 history(db,sid,today),
 rows(db,`SELECT t.title,t.day,t.minutes,t.slot_id slot FROM cockpit_task t JOIN cockpit_v_daily v ON t.task_id=v.task_id AND t.student_id=v.student_id
 WHERE t.student_id=? AND t.subject='math' AND t.track='teacher' AND t.state='released' AND t.day<=? AND coalesce(t.slot_id,'') NOT LIKE '19%'
 AND (v.first_at IS NULL OR v.latest_grade IS NULL OR v.cases_linked>v.cases_closed) ORDER BY t.due_at`,sid,today),
 rows(db,`SELECT m.id,m.version,m.kind,m.last_on day,q.module,c.sequence,b.manual_node_id node FROM art_mistakes m
 LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.question_id=m.item AND q.subject_key='math'
 LEFT JOIN art_100d_items c ON m.kind='100d' AND c.item_id=m.item AND c.subject_key='math'
 LEFT JOIN question_bank b ON m.kind='qbank' AND b.q_id=m.item AND b.subject_key='math'
 WHERE m.student_id=? AND m.subject='math' AND m.streak<2 AND m.pending_answer IS NULL ORDER BY m.last_on`,sid)
 ]);
 const start=events[0]?.day||marks.batches[0]?.day||today;
 const baseline=[plan?.goal,plan?.target_score].find(n=>n>0&&n<=150)??null;
 const config=stage||{start,end:date(plan?.exam_date)&&plan.exam_date>=start?plan.exam_date:addDaysIso(start,13),baseline,revision:0,quantity:10};
 const items=paper.map(p=>({...p,count:0,correct:0,minutes:0,estimate:p.locked?0:p.type==='解答'?45:25,light:'gray',due:null,errors:0}));
 const get=id=>items.find(x=>x.id===id);
 const stats=project(marks,items,today,events);
 const internal=new Map(marks.batches.filter(b=>b.source==='lesson').map(b=>[b.receipt,b]));
 const daily={},checks=new Set(),cleared=new Set();
 for(const b of marks.batches)if(b.source!=='lesson'&&b.minutes)daily[b.day]=(daily[b.day]||0)+b.minutes;
 let goal=null;
 for(const e of events){
  const x=get(e.slot),v=JSON.parse(e.detail);
  if(e.minutes){daily[e.day]=(daily[e.day]||0)+e.minutes;if(x)x.minutes+=e.minutes}
  if(e.kind==='check')checks.add(v.key);
  if(e.kind==='estimate')x.estimate=v.value;
  if(e.kind==='goal'&&v.revision===config.revision)goal=v.value;
  if(e.kind!=='attempt')continue;
  if(internal.has(e.nonce)){
   const score=stats.receipts.find(t=>t.receipt===e.nonce)?.summary.find(g=>g.id===e.slot);
   if(!score)continue;
   v.ok=score.ok;v.n=score.n;
   e.detail=json(v);
  }
  x.count+=v.add;x.correct+=v.right;x.light=light(v);x.last=e.day;x.n=v.n;x.ok=v.ok;
  x.baseQuantity=v.quantity;x.next=pass(v)||v.quantity!==config.quantity?config.quantity:v.n+5;
  if(pass(v)){for(const id of v.closed||[])cleared.add(id);x.cleared=e.day;x.due=null;x.errors=0}
  else{x.due??=e.day;x.errors=v.n-v.ok}
 }
 for(const v of stats.targets)if(v.count){
  const x=get(v.id),due=stats.queue.find(t=>t.slot===v.id);
  Object.assign(x,{count:v.count,correct:v.correct,ok:v.ok,n:v.n,light:v.light,last:v.last,
   baseQuantity:v.source==='lesson'&&v.n<=v.count?v.quantity:null,errors:due?.errors||0,due:due?.day||null});
 }
 for(const row of wrong){
  const r=rules.find(x=>x.modules.includes(row.module)||x.cards.includes(row.sequence)||x.nodes.includes(row.node));
  if(!r)continue;
  const x=get(r.id);
  const ref=row.id+'@'+row.version;
  if(!cleared.has(ref)){(x.pending??=[]).push(ref);x.errors++;x.due=!x.due||x.due>row.day?row.day:x.due}
 }
 const target=Math.max(config.baseline||0,goal||0)||null;
 const tasks=teacher.map(t=>({...t,slot:merge(t.slot),legacy:true,source:0}));
 for(const t of push){
  const x=get(t.slot);
  const done=events.filter(e=>e.kind==='attempt'&&e.slot===t.slot&&pass(JSON.parse(e.detail))&&JSON.parse(e.detail).assignments?.includes(t.id)).length;
  if(done>=t.span)continue;
  const day=addDaysIso(t.day,done);
  if(day<=today)tasks.push({...t,day,source:0,part:done+1,name:x.name});
 }
 for(const t of stats.queue)if(!t.slot&&t.day<=today)tasks.push({...t});
 for(const x of items.filter(x=>x.errors&&!x.locked&&x.due<=today))tasks.push({source:1,slot:x.id,title:x.name+' · '+x.errors+' 项待清零',day:x.due,minutes:x.estimate});
 const sorted=items.filter(x=>!x.locked).sort((a,b)=>a.rank-b.rank);
 let total=0;
 const cover=sorted.filter(x=>{const include=total<(target??5);total+=x.points;return include});
 const duration=diff(config.end,config.start)+1;
 cover.forEach((x,i)=>{
  x.day=addDaysIso(config.start,Math.floor(i*duration/cover.length));
  if(x.day<=today&&!x.count&&!tasks.some(t=>t.slot===x.id&&!t.legacy))tasks.push({source:2,title:x.name,slot:x.id,day:x.day,minutes:x.estimate});
 });
 const lastCheck=events.findLast(e=>e.kind==='check'&&!e.slot)?.day;
 const zero=lastCheck&&lastCheck>=config.start?addDaysIso(lastCheck,1):config.start;
 const reviews=[{title:'0号基本功 · 公式回忆',slot:'',day:zero},...sorted.filter(x=>pass(x)&&x.last<today).map(x=>({title:x.name+' · 复习巩固',slot:x.id,day:addDaysIso(x.last,1)}))];
 for(const t of reviews){
  if(t.day>today)continue;
  const key=(t.slot||'zero')+'@'+(t.slot?t.day:today);
  if(!checks.has(key))tasks.push({...t,key,source:3,minutes:5});
 }
 for(const t of tasks)t.late=Math.max(0,diff(today,t.day));
 return {today,config,target,items,exams,daily,tasks,stats,seq:events.at(-1)?.seq||0};
}

import {rejectOtherArtQuiz} from '../art-study-locks.mjs';

async function lesson(env,x,quantity,admin){
 const r=rules.find(v=>v.id===x.id);
 ensure(r);
 const [kb,cards,book,training,exam]=await Promise.all([catalog(env.DB),
 rows(env.DB,`SELECT title,plain_definition body,formula_or_template formula FROM knowledge_base
 WHERE subject_key='math' AND node_id IN (SELECT value FROM json_each(?1)) ORDER BY node_id NOT IN
 (SELECT value FROM json_each(?2)),node_id,kb_id LIMIT 4`,json([...r.nodes,...r.backup]),json(r.nodes)),
 rows(env.SENIOR_MATH_HANDOUT_DB,`SELECT q.id,q.stem_json stem,q.options_json options,q.answer_json answer,d.title
 FROM senior_math_handout_questions q JOIN senior_math_handout_documents d ON d.id=q.document_id AND d.run_id=q.run_id
 JOIN senior_math_handout_runs r ON r.id=q.run_id AND r.status='published'
 WHERE d.ordinal IN (SELECT value FROM json_each(?1)) AND q.type='single_choice'
 AND q.answer_json IN ('"A"','"B"','"C"','"D"') AND json_array_length(q.options_json)=4
 AND instr(q.stem_json||q.options_json,'assetId')=0 AND instr(q.stem_json,'如图')=0
 ORDER BY d.ordinal<>?2,q.ordinal LIMIT 8`,json(r.docs),r.docs[0]),
 rows(env.DB,`SELECT question_id id,images,answer,module FROM art_120d_questions WHERE subject_key='math'
 AND module IN (SELECT value FROM json_each(?)) AND grading_mode='choice'
 AND question_id<>'art120d-math-84eaa776a1c1d5afca' /* incomplete option scan, preserve source */ AND json_array_length(images)>0
 AND answer NOT GLOB '*[^A-D]*' ORDER BY sequence`,json(r.modules)),
 rows(env.DB,`SELECT q_id id,manual_node_id node,tags,stem_text text,options_json choices,answer_text answer,source_file_name source FROM question_bank
 WHERE stage='senior' AND subject_key='math' AND manual_node_id IN (SELECT value FROM json_each(?))
 AND review_status IN ('approved','verified') AND source_file_name GLOB '20[0-9][0-9]年高考数学试卷*.pdf'
 AND question_type='选择' AND answer_text IN ('A','B','C','D') AND json_array_length(options_json)=4
 AND coalesce(image_url,'')='' AND instr(stem_text,'图')=0 AND coalesce(diagram_svg,'')='' ORDER BY q_id`,json(r.nodes))
 ]);
 if(!cards.length)cards.push(...await rows(env.DB,`SELECT chapter title,teacher_recite_content body FROM art_100d_items
 WHERE subject_key='math' AND sequence IN (SELECT value FROM json_each(?)) ORDER BY sequence LIMIT 3`,json(r.cards)));
 const pool=[...exam,...training];
 ensure(book.length&&pool.length&&cards.length,503);
 const b=book[x.count%book.length];
 const basic={...lessonTag(kb,r,b,true),id:b.id,title:b.title.split('（教师')[0],stem:JSON.parse(b.stem),options:JSON.parse(b.options)};
 const continuation=x.light==='red'&&x.baseQuantity===quantity;
 const count=continuation?5:quantity;
 const list=Array.from({length:count},(_,i)=>pool[(x.count+i)%pool.length]);
 const questions=list.map((q,i)=>({...lessonTag(kb,r,{...q,tags:q.tags?.trim().startsWith('[')?JSON.parse(q.tags):[]}),id:q.id,repeat:(continuation?x.n:0)+i>=pool.length,
  source:q.source?.replace(/（空白卷）\.pdf$/,'')||'高考基础题',text:q.text,choices:q.choices?JSON.parse(q.choices):null,
  images:q.images?JSON.parse(q.images).map(f=>'/api/v1/art-120d/images/'+(f.key||f).split('/').pop()):[]}));
 return {data:{cards,basic,questions,quantity:continuation?x.n+5:quantity,offset:continuation?x.n:0,pool:pool.length},
  key:JSON.parse(b.answer),answers:list.map(q=>[...q.answer].sort().join(''))};
}

function shell(admin,review=false){
 return new Response(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
 <title>${review?'数学 · 逐题评改':admin?'管理员阶段设置':'数学 · 递进提分账本'}</title><link rel="stylesheet" href="/frontend/styles/math-ledger.css?v=mark30b">
 <link rel="stylesheet" href="/public/vendor/katex-0.19.1/katex.min.css">
 <script type="module" src="/frontend/components/${review?'math-review':'math-ledger'}.js?v=mark30b"></script></head>
 <body class="ledger"><div id="app" aria-live="polite">正在读取数学账本…</div><dialog></dialog><div role="status" id="notice" hidden></div></body></html>`,
 {headers:{...headers,'Content-Type':'text/html;charset=utf-8','Content-Security-Policy':"default-src 'self'; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'none'; frame-ancestors 'self'"}});
}
export async function mathLedger(req,env,url,readJsonBody){
 try{
  const db=env.DB,admin=url.pathname.endsWith('math-stage'),api=url.pathname.startsWith('/api/'),post=req.method==='POST',query=url.searchParams;
  ensure(isMainSiteHost(url)&&(!api||req.headers.get('sec-fetch-site')!=='cross-site'),403);
  ensure(req.method==='GET'||post&&api,405);
  if(post)ensure(req.headers.get('origin')===url.origin,403);
  const actor=await cookieSession(req,db,{readOnly:true});
  const review=url.pathname==='/teacher/math-review',mark=url.pathname==='/api/v1/math-mark';
  if(!actor&&review)return redirect('/teacher/cockpit');
  if(!actor&&!api)return redirect('/'+(admin?'admin':'student')+'/cockpit'+(admin?'':'?subject=math'));
  ensure(actor,401);
  if(mark||review){
   ensure(actor.sessionAccount&&actor.accountId&&!actor.trial&&!actor.shared&&query.getAll('sid').length<=1,403);
   const student=actor.role==='student';
   let sid=actor.studentId;
   if(student){
    ensure(!review&&!query.has('sid')&&(await studentScope(req,env,url))?.allowed?.includes('math'),403);
   }else{
    ensure(['teacher','admin'].includes(actor.role),403);
    const people=await rows(db,`SELECT DISTINCT u.student_id sid,u.display_name name FROM users u JOIN cp_subject s USING(student_id)
     LEFT JOIN cp_rollout i ON i.student_id=s.student_id LEFT JOIN cp_rollout g ON g.student_id='*'
     WHERE u.status='active' AND u.role='student' AND s.subject='math' AND coalesce(i.desk,g.desk,0)=1
     AND (?='admin' OR ?=(SELECT CASE WHEN count(*)=1 THEN max(teacher_id) END FROM cp_assignment WHERE student_id=u.student_id AND subject='math'))
     ORDER BY name,sid`,actor.role,actor.accountId);
    if(!query.has('sid')&&!post)return review?shell(false,true):send({people,role:actor.role});
    sid=query.get('sid');
    ensure(people.some(p=>p.sid===sid)&&await enabledROI(db,sid),403);
    if(review)return shell(false,true);
   }
   return await markApi({req,env,url,sid,actor,today:defaultTodayShanghaiIso(),paper,send,headers,readJsonBody});
  }
  ensure(actor.role===(admin?'admin':'student')&&actor.sessionAccount&&actor.accountId&&!actor.trial&&!actor.shared,403);
  let sid=actor.studentId;
  if(!admin){
   const grant=await studentScope(req,env,url);
   ensure(grant?.allowed?.includes('math')&&!query.has('sid'),403);
  }
  if(!api)return shell(admin);
  if(admin){
   const people=await rows(db,`SELECT DISTINCT u.student_id sid,u.display_name name FROM users u JOIN cp_subject c USING(student_id)
   JOIN cp_rollout r USING(student_id) WHERE c.subject='math' AND r.desk=1 AND u.role='student' AND u.status='active' ORDER BY name,sid`);
   if(!query.has('sid')&&!post)return send({people});
   sid=query.get('sid');
   ensure(people.some(x=>x.sid===sid)&&await enabledROI(db,sid),403);
  }
  const today=defaultTodayShanghaiIso();
  const b=post?await readJsonBody(req,32768):{};
  ensure(b&&typeof b==='object'&&!Array.isArray(b));
  const slot=post?b.slot:query.get('slot');
  const valid=rules.some(x=>x.id===slot);
  if(slot)ensure(valid);
  const state=await snapshot(db,sid,today);
  const x=state.items.find(t=>t.id===slot),c=state.config;
  if(!admin&&(slot&&!post||b.kind==='attempt'))await rejectOtherArtQuiz(db,sid);
  if(!post)for(const item of state.items)delete item.pending;
  if(!post)return send(slot?(await lesson(env,admin&&query.has('catalog')?{...x,light:'gray',count:0}:x,c.quantity,admin)).data:state);
  ensure(b.revision===c.revision,409);
  ensure(typeof b.nonce==='string'&&/^[a-zA-Z0-9_-]{12,80}$/.test(b.nonce));
  if(admin){
   if(b.kind==='stage'){
    ensure(date(b.start)&&date(b.end)&&b.start<=b.end&&number(b.baseline,1,150)&&number(b.quantity,1,100));
    const result=await db.prepare(`INSERT INTO ml_stage(student_id,start_day,end_day,baseline,quantity,revision,actor)
    VALUES (?,?,?,?,?,?,?) ON CONFLICT(student_id) DO UPDATE SET start_day=excluded.start_day,end_day=excluded.end_day,
    baseline=excluded.baseline,quantity=excluded.quantity,revision=excluded.revision,actor=excluded.actor
    WHERE ml_stage.revision=excluded.revision-1`).bind(sid,b.start,b.end,b.baseline,b.quantity,c.revision+1,actor.accountId).run();
    ensure(result.meta.changes,409);
   }else if(b.kind==='push'){
    ensure(valid&&typeof b.title==='string'&&b.title.trim()&&b.title.length<=60&&number(b.minutes,1,600)&&number(b.span,1,60));
    await db.prepare(`INSERT INTO ml_assignment(id,student_id,slot,title,day,span,minutes,actor)
     VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(id) DO NOTHING`).bind(b.nonce,sid,slot,b.title.trim(),today,b.span,b.minutes,actor.accountId).run();
   }else ensure(false,403);
   return send({saved:true});
  }
  ensure(b.seq===state.seq&&b.day===today,409);
  ensure(!('sid' in b||'student_id' in b||'baseline' in b||'quantity' in b),403);
  let detail={},minutes=0,feedback;
  switch(b.kind){
   case 'goal':
    ensure(number(b.value,Math.ceil(c.baseline||1),150)&&!slot);
    detail={value:b.value,revision:c.revision};break;
   case 'estimate':
    ensure(x&&number(b.value,1,600));detail={value:b.value};break;
   case 'time':
    ensure(number(b.minutes,1,1440)&&!slot);minutes=b.minutes;
    ensure(['study','basic','exam'].includes(b.bucket||'study'));
    detail={bucket:b.bucket||'study'};break;
   case 'check':
    ensure(state.tasks.some(t=>t.source===3&&t.key===b.key&&t.slot===slot),409);
    detail={key:b.key};break;
   case 'attempt':{
    ensure(x&&number(b.minutes,0,1440));
    const {data,key,answers}=await lesson(env,x,c.quantity,false);
    ensure(b.basicId===data.basic.id&&json(b.ids)===json(data.questions.map(q=>q.id)),409);
    ensure(typeof b.basic==='string'&&/^[A-D]$/.test(b.basic)&&Array.isArray(b.answers)&&b.answers.length===answers.length&&
      b.answers.every(v=>typeof v==='string'&&/^(?:A?B?C?D?|X)$/.test(v)&&v));
    const right=answers.filter((v,i)=>b.answers[i]===v).length,add=answers.length;
    const n=data.quantity,ok=right+(data.offset?x.ok:0);
    minutes=b.minutes;
    ensure(b.markVersion===undefined||b.markVersion===state.stats.version,409);
    const study=b.study??0,basicMinutes=b.basicMinutes??0;
    ensure(number(study,0,minutes)&&number(basicMinutes,0,minutes-study));
    const graded=(q,label,a,answer)=>({id:q.id,label,answer:a,question_kind:q.question_kind,slot:q.slot,
      knowledge_tags:q.knowledge_tags,inferred:q.inferred,score:Number(a===answer),max:1,correct:a===answer});
    const questions=[graded(data.basic,'讲义',b.basic,key),...data.questions.map((q,i)=>graded(q,String(i+1),b.answers[i],answers[i]))];
    detail={n,ok,add,right,questions,study,basicMinutes,slot,offset:data.offset,closed:pass({ok,n})?x.pending||[]:[],quantity:c.quantity,ids:b.ids,answers:b.answers,basicId:b.basicId,basic:b.basic,
     assignments:state.tasks.filter(t=>t.source===0&&t.slot===slot&&!t.legacy).map(t=>t.id)};
    feedback={ok,n,light:light(detail),key,answers,passed:pass(detail)};
    break;
   }
   default:ensure(false,403);
  }
  ensure((state.daily[today]||0)+minutes<=1440);
  // One guarded event records answers, receipt and minutes together, including retry protection.
  const insert=db.prepare(`INSERT INTO ml_event(student_id,nonce,day,slot,kind,minutes,detail)
   SELECT ?1,?2,?3,?4,?5,?6,?7 WHERE coalesce((SELECT max(seq) FROM ml_event WHERE student_id=?1),0)=?8
   AND coalesce((SELECT revision FROM ml_stage WHERE student_id=?1),0)=?9 AND (SELECT coalesce(max(seq),0) FROM ml_mark WHERE student_id=?1)=?10
   AND NOT EXISTS(SELECT 1 FROM ml_mark WHERE student_id=?1 AND receipt=?2) ON CONFLICT(student_id,nonce) DO NOTHING`)
   .bind(sid,b.nonce,today,slot||'',b.kind,minutes,json(detail),state.seq,c.revision,state.stats.version);
  const result=b.kind==='attempt'?await recordLesson(db,sid,b.nonce,detail,today,insert):await insert.run();
  ensure(result.meta.changes,409);
  return send({saved:true,feedback});
 }catch(e){
  const status=[400,401,403,405,409,413,415,422,429].includes(e.status)?e.status:503;
  return send({message:status===429?'提交过于频繁，请稍后再试。':status===409?'记录或考试状态已变化，请刷新后重试。':status===503?'资料暂不可用，请稍后重试。':status===401?'请重新登录。':status===403?'当前账号无此操作权限。':'请核对输入范围与作答内容。'},status);
 }
}
