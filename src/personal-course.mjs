// A read model over the existing course ledgers. No second completion write or scoring path.
import {artStudyDayAt} from './art-study-cycle.mjs';
import {TRAINING,TRAINING_DAYS} from './art-training-calendar.mjs';

const max={math:150,en:150,cn:150,hist:100,geo:100,politics:100};
const array=s=>{try{const a=JSON.parse(s);return Array.isArray(a)?a:[]}catch{return []}};
const scope='(SELECT value FROM json_each(?2))';
const courseFor=step=>step===1?'100d':'120d';
const key=(course,id)=>course+'|'+id;
const token=(course,day,id)=>course+'|'+day+'|'+id;
const supported=k=>Object.hasOwn(max,k);

async function evidence(db,sid,keys,today){
 const stmt=(sql,...args)=>db.prepare(sql).bind(sid,JSON.stringify(keys),...args);
 const result=await db.batch([
  stmt(`SELECT subject,target_score goal,daily_minutes budget FROM user_subject_plans
    WHERE user_id=?1 AND subject IN ${scope} ORDER BY updated_at DESC,revision DESC,plan_id DESC`),
  stmt(`SELECT subject,step,day,paused,pinned,refs,suggested FROM cp_plan_item
    WHERE student_id=?1 AND subject IN ${scope} AND day<=?3 AND step IN (1,2) ORDER BY day DESC`,today),
  stmt(`SELECT m.subject,m.kind,m.item id,q.module,e.linked_cards_json links FROM art_mistakes m
    LEFT JOIN art_120d_questions q ON m.kind='120d' AND q.question_id=m.item AND q.subject_key=m.subject
    LEFT JOIN art_120d_explanations e ON e.question_id=q.question_id
    WHERE m.student_id=?1 AND m.subject IN ${scope} AND m.streak<2 AND m.pending_answer IS NULL
      AND m.kind IN ('100d','120d') AND max(m.last_on,coalesce(m.checked_on,''))<?3`,today),
  stmt(`SELECT subject_key subject,course,day_index d,item_id id FROM art_study_marks m
    WHERE student_id=?1 AND subject_key IN ${scope} AND (course IN ('100d','120d')
      OR (course IN ('100d:unmastered','120d:unmastered') AND NOT EXISTS(
        SELECT 1 FROM art_quiz_attempts a WHERE a.student_id=m.student_id AND a.subject_key=m.subject_key
        AND a.course=substr(m.course,1,4) AND a.day_index=m.day_index AND a.state='submitted'
        AND date(a.submitted_at,'+8 hours')>m.learned_at AND a.result_json->>'$.short' IS NOT 1)))`),
  stmt(`SELECT a.subject_key subject,a.course,a.day_index d,j.value->>'$.id' id,
      j.value->>'$.correct' correct,j.value->>'$.graded' graded
    FROM art_quiz_attempts a,json_each(a.result_json,'$.items') j
    WHERE a.student_id=?1 AND a.subject_key IN ${scope} AND a.course IN ('100d','120d')
      AND a.state='submitted' AND a.result_json->>'$.short' IS NOT 1
      AND a.result_json->>'$.queueOnly' IS NOT 1 AND j.value->>'$.carriedForward' IS NOT 1
      AND j.value->>'$.unanswered' IS NOT 1 ORDER BY a.submitted_at,a.rowid`),
  stmt(`SELECT DISTINCT t.subject_key subject,t.source_type course,t.item_id id,t.difficulty FROM art_subject_question_tags t
    JOIN json_each(t.node_ids_json) n JOIN user_qbank_node_progress p ON p.node_id=n.value AND p.subject=t.subject_key
    WHERE p.user_id=?1 AND p.stage='senior' AND t.subject_key IN ${scope} AND t.approved=1
      AND p.attempts>0 AND p.correct BETWEEN 0 AND p.attempts AND p.correct*10<p.attempts*9`),
  stmt(`SELECT subject,sum(minutes) mins FROM cockpit_v_daily WHERE student_id=?1 AND subject IN ${scope}
    AND track='teacher' AND first_at IS NULL AND due_at<?3 GROUP BY subject`,Math.floor(Date.now()/1000)),
  db.prepare(`SELECT (SELECT start_date FROM art_100d_enrollments WHERE student_id=?1) cards,
    (SELECT start_date FROM art_120d_enrollments WHERE student_id=?1) drills`).bind(sid)
 ]);
 const [plans,calendar,errors,marks,attempts,tags,late,dates]=result.map(x=>x.results);
 const start=dates[0]||{};
 const days={'100d':start.cards&&artStudyDayAt(start.cards,today),'120d':start.drills&&artStudyDayAt(start.drills,today)};
 return {plans,calendar,errors,marks,attempts,tags,late,days};
}

function references(k,ev,today){
 const mine=r=>r.subject===k;
 const weak=new Set(),old=new Set(),modules=new Set(),learned=new Set(),submitted=new Map();
 for(const r of ev.errors.filter(mine)){
   weak.add(key(r.kind,r.id));
   if(r.module)modules.add(r.module);
   for(const link of array(r.links))if(typeof link?.id==='string'&&link.id.startsWith('art-100d:'))
     weak.add(key('100d',link.id.slice(9)));
 }
 for(const r of ev.tags.filter(mine))weak.add(key(r.course,r.id));
 for(const r of ev.marks.filter(mine)){
   if(r.course.endsWith(':unmastered'))weak.add(key(r.course.split(':')[0],r.id));
   else learned.add(token(r.course,r.d,r.id));
 }
 for(const r of ev.attempts.filter(mine)){
   submitted.set(token(r.course,r.d,r.id),r.graded===0||r.correct==null?'pending':r.correct?'right':'wrong');
 }
 const schedule=ev.calendar.filter(mine);
 for(const r of schedule)if(r.day<today&&!r.paused){
   for(const id of array(r.refs).slice(0,r.suggested))old.add(key(courseFor(r.step),id));
 }
 return {weak,old,modules,learned,submitted,schedule};
}

export function selectFeed(k,course,d,rows,ev,today){
 const {weak,old,modules,learned,submitted,schedule}=references(k,ev,today);
 const {goal,budget}=ev.plans.find(x=>x.subject===k)||{};
 const step=course==='100d'?1:2;
 const plan=schedule.find(r=>r.day===today&&r.step===step);
 const pinned=plan?.pinned?array(plan.refs):null;
 const blocked=schedule.some(p=>p.day===today&&p.paused);
 const late=ev.late.find(t=>t.subject===k)?.mins||0;
 const valid=Number.isFinite(goal)&&goal>0&&goal<=max[k]&&Number.isFinite(budget)&&budget>0;
 const cost=step===1?2:3;
 const pool=rows.filter(x=>x.subject===k&&x.course===course&&x.d<=d).map(x=>{
   const ref=key(course,x.id),proof=token(course,x.d,x.id);
   const receipt=submitted.get(proof),read=learned.has(proof),done=read||!!receipt;
   const debt=old.has(ref)&&!done;
   const target=weak.has(ref)||!!x.module&&modules.has(x.module);
   return {...x,read,done,receipt,target,debt};
 });
 const current=pool.filter(x=>x.d===d);
 if(!current.length)return null;
 const retry=pool.find(x=>x.d<d&&x.done&&x.receipt!=='pending'&&
   ev.errors.some(e=>e.subject===k&&e.kind===course&&e.id===x.id));
 const hasTargets=!!retry||pool.some(x=>x.target&&(x.d===d||!x.done));
 const custom=valid&&hasTargets&&!blocked&&(!pinned||pinned.some(id=>pool.some(x=>x.id===id)));
 const assigned=new Set(array(plan?.refs).slice(0,plan?.suggested||0));
 const rank=x=>x.debt?0:weak.has(key(course,x.id))?1:x.target?2:assigned.has(x.id)?3:4;
 const byPriority=(a,b)=>rank(a)-rank(b)||a.d-b.d||a.seq-b.seq;
 const candidates=pinned?pinned.map(id=>pool.find(x=>x.id===id)).filter(Boolean):[...current].sort(byPriority);
 const capacity=Number.isFinite(budget)&&budget>0?Math.floor(Math.max(0,budget-late)/2/cost):current.length;
 const count=valid?Math.ceil(current.length*goal/max[k]):current.length;
 // Always keep the full authorized sheet available. A recommendation isn't a smaller exam.
 const limit=pinned?pinned.length:Math.min(current.length,Math.max(1,Math.min(count,capacity||1)));
 const selected=custom?candidates.filter(x=>x.d===d).slice(0,limit):current;
 const prior=custom?pool.filter(x=>x.d<d&&!x.done&&(pinned?pinned.includes(x.id):x.debt||x.target)).sort(byPriority)[0]:null;
 const countWhere=(list,fn)=>list.filter(fn).length;
 const assignedIds=selected.map(x=>x.id);
 const review=custom&&retry&&!pinned?{day:retry.d,seq:retry.seq}:null;
 return {custom,goal:valid?goal:null,paused:blocked,late,assignedIds,review,
   targetIds:custom?selected.filter(x=>x.target).map(x=>x.id):[],
   completed:countWhere(selected,x=>x.done),total:current.length,learned:countWhere(current,x=>x.read),
   submittedIds:current.filter(x=>x.receipt).map(x=>x.id),
   pending:countWhere(current,x=>x.receipt==='pending'),
   weakDone:countWhere(pool,x=>x.target&&x.done),weakTotal:countWhere(pool,x=>x.target),
   prior:prior?{id:prior.id,day:prior.d,seq:prior.seq,reason:prior.debt?'逾期补学':'薄弱靶点'}:null,
   next:selected.find(x=>!x.done)?.id||null,day:d};
}

export async function courseFeeds(db,sid,subjects,today,only=null,requested=null){
 const keys=subjects.filter(supported);
 if(!keys.length||!sid||sid==='*'||sid.startsWith('guest_course_'))return {};
 try{
   const ev=await evidence(db,sid,keys,today);
   const courses=['100d','120d'].filter(c=>(!only||only===c)&&ev.days[c]>0&&
     (requested??ev.days[c])<=(c==='100d'?100:TRAINING_DAYS));
   if(!courses.length)return {};
   const data=await Promise.all(courses.map(async course=>{
     const d=requested??ev.days[course];
     if(d>ev.days[course])return [];
     const extra=new Set();
     for(const k of keys){
       const r=references(k,ev,today);
       for(const v of [...r.old,...r.weak])if(v.startsWith(course+'|'))extra.add(v.slice(5));
       for(const p of r.schedule)if(p.day===today&&p.pinned&&courseFor(p.step)===course)
         for(const id of array(p.refs))extra.add(id);
     }
     const cards=course==='100d',col=cards?'day_index':'training_day',id=cards?'item_id':'question_id';
     const sql=`SELECT subject_key subject,${id} id,${col} d,sequence seq,${cards?'NULL':'module'} module
       FROM ${cards?'art_100d_items':TRAINING} WHERE subject_key IN (SELECT value FROM json_each(?1))
       AND (${col}=?2 OR (${col}<?2 AND ${id} IN (SELECT value FROM json_each(?3))))
       ORDER BY subject_key,${col},sequence`;
     return (await db.prepare(sql).bind(JSON.stringify(keys),d,JSON.stringify([...extra])).all()).results.map(x=>({...x,course}));
   }));
   const rows=data.flat();
   return Object.fromEntries(keys.map(k=>[k,Object.fromEntries(courses.map(c=>[c,selectFeed(k,c,requested??ev.days[c],rows,ev,today)]))]));
 }catch{
   // Optional targeting evidence must never block access to the original course.
   return {};
 }
}

// Freeze the presentation order once, on the original attempt. The server-validated
// worksheet remains the only source of IDs. Never shorten it or touch retries.
export async function initialOrder(db,sid,course,subject,d,today,ids){
 if(!supported(subject)||ids.length<2)return ids;
 const feed=(await courseFeeds(db,sid,[subject],today,course,d))[subject]?.[course];
 if(!feed?.custom||feed.total!==ids.length)return ids;
 const rank=new Map(feed.assignedIds.map((id,i)=>[id,i]));
 return [...ids].sort((a,b)=>(rank.get(a)??ids.length)-(rank.get(b)??ids.length));
}

export async function attachCourseFeed(db,actor,course,day,today){
 if(actor.role!=='student'||actor.courseSandbox||actor.trial||actor.shared||!day.canGrade||day.review)return day;
 const groups=day.subjects.filter(g=>supported(g.key)&&g.items?.length);
 if(!groups.length)return day;
 const rows=await courseFeeds(db,actor.studentId,groups.map(g=>g.key),today,course,day.dayIndex);
 for(const g of groups){
   const feed=rows[g.key]?.[course];
   const ids=new Set(g.items.map(x=>x.id));
   g.personal=feed&&feed.total===ids.size&&feed.assignedIds.every(id=>ids.has(id))?feed:{custom:false};
 }
 return day;
}
