import {readBench} from './student-benches.mjs';
import {readEnglishCockpit,saveEnglishWord} from './english-cockpit.mjs';
import {studentLoop} from './student-loop.mjs';
import {studentScore} from './student-score.mjs';
import {shanghaiDay} from '../cockpit-phase1/config.mjs';
import {mathPaper} from '../cockpit-phase1/paper.mjs';
import {fiveDesk,rollout} from './five-rollout.mjs';
import {mathChoices} from './math-catalog.mjs';
import {mathRule,cardVolume} from './math-slot-map.mjs';
import {taskMode} from './task-note.mjs';
import {savedSprint,planningData} from './sprint.mjs';
import {project,defaultMode} from '../../frontend/components/sprint-model.js';
import {weekOf,validPolicy,defaults,rankRows,planDay,ledger,compareWeek,lightState} from './roi-engine.mjs';
import {teachingRows,media,cleanText,studyText} from './teaching.mjs';
import {shiftDay} from './weekly-source.mjs';

const parse=(s,f=[])=>{try{return JSON.parse(s)??f;}catch{return f;}};
const one=(db,q,...args)=>(args.length?db.prepare(q).bind(...args):db.prepare(q)).first();
const all=async(db,q,...args)=>(await (args.length?db.prepare(q).bind(...args):db.prepare(q)).all()).results;
const ensure=(ok,status=403,msg='SCOPE_DENIED')=>{if(!ok)throw Object.assign(new Error(msg),{status});};
const no19=v=>!/新定义|第\s*19\s*题/.test(v||'');
const compact=v=>String(v||'').replace(/\s+/g,' ').replace(/\{\{image:\d+\}\}/g,'见原题图').trim().slice(0,74);
const held=(events,key,day)=>{const e=events.findLast(e=>e.focus===key&&['lower','hold','resume'].includes(e.kind));return e?.kind==='hold'&&shiftDay(e.day,7)>day;};
const activeTable=db=>one(db,"SELECT 1 ok FROM sqlite_schema WHERE name='cp_roi_action' AND type='table'");
export async function enabledROI(db,sid){
  if(!sid||!await activeTable(db)||!await fiveDesk(db,sid))return false;
  return !!await one(db,"SELECT 1 FROM cp_subject WHERE student_id=? AND subject='math'",sid);
}
async function gate(db,actor,sid,now){
  ensure(actor.sessionAccount&&['student','teacher','admin'].includes(actor.role));
  if(actor.role==='student')ensure(actor.studentId===sid);
  ensure(await enabledROI(db,sid));
  const owners=await all(db,"SELECT subject,teacher_id id,teacher_name name FROM cp_assignment WHERE student_id=? ORDER BY subject",sid);
  const math=owners.filter(x=>x.subject==='math');
  const owner=math.length===1?math[0]:null;
  const lessons=owner?await teachingRows(db,{role:'teacher',accountId:owner.id},now,sid,'math'):[];
  const lesson=lessons.find(x=>x.next);
  if(actor.role==='teacher')ensure(owner?.id===actor.accountId&&(!lesson||lesson.signals||lesson.brief));
  return {owners,owner,lesson};
}

function explain(r){
  const a=parse(r.detail,{}),b=parse(r.study,{});
  const explainSteps=x=>Array.isArray(x)?x.map((step,i)=>[i+1+'.',step.step_title||step.stepTitle,step.action||cleanText(step),step.pitfall].filter(Boolean).join(' ')).join('\n'):cleanText(x);
  const steps=explainSteps(a.step_by_step)||explainSteps(b.solutionSteps)||studyText(r.study);
  const formula=cleanText(a.formula_or_model||b.formula_or_model||b.formula||b.formulas||b.dim3_motherModel?.modelName)||r.analysis?.match(/【破题过程】([^【\n]+)/)?.[1]||'';
  const answer=cleanText(r.answer);
  return {stem:r.stem||'',options:parse(r.options),images:media(r.images,'120d'),solutions:media(r.solutions,'120d'),
    answer,signal:cleanText(a.hook_line||b.hook_line||b.recognition)||b.primaryNode?.nodeTitle||r.analysis?.match(/【考点定位】([^【\n]+)/)?.[1]||r.topic||'',
    formula,steps:steps||r.analysis||answer||'见原书解析图',limited:!steps&&!/规范步骤|解题步骤/.test(r.analysis||'')};
}
async function catalogue(db,sid,slots,history,reserved){
  // Batch audited SELECTs instead of serially fetching one response per slot.
  const batch=[],waiters=[];
  const collector={all:(q,...a)=>typeof db.batch!=='function'?all(db,q,...a):new Promise(resolve=>{
    batch.push(db.prepare(q).bind(...a));waiters.push(resolve);
  })};
  const lists=new Map();
  // Same audited candidates as assignment, including exclusions and proof predicates.
  const lookups=slots.map(async s=>{
    if(s.number===19||!mathRule(s.slotId)||mathRule(s.slotId).blocked)return;
    const options=await mathChoices(collector,{sid,slotId:s.slotId,source:'assignment',matchMode:'same'});
    lists.set(s.slotId,options.filter(x=>no19(x.label)&&!reserved.has(x.key)).map(x=>x.key.slice(5)));
  });
  if(batch.length){
    const result=await db.batch(batch);
    result.forEach((r,i)=>waiters[i](r.results));
  }
  await Promise.all(lookups);
  const wanted=[...new Set([...lists.values()].flatMap(ids=>ids.slice(0,12)).concat(
    history.filter(x=>x.item.startsWith('bank:')).map(x=>x.item.slice(5)),[...reserved].filter(k=>k.startsWith('bank:')).map(k=>k.slice(5))))];
  const bank=new Map();
  for(let i=0;i<wanted.length;i+=60){
    const rows=await all(db,`SELECT q_id id,stem_text stem,manual_node_id node,semantic_sig sig,question_type type FROM question_bank
      WHERE q_id IN (SELECT value FROM json_each(?)) AND subject_key='math' AND stage='senior'
      AND review_status IN ('approved','verified') AND length(trim(stem_text))>0 AND length(trim(answer_text))>0`,JSON.stringify(wanted.slice(i,i+60)));
    for(const r of rows)if(no19(r.stem))bank.set(r.id,r);
  }
  const cards=await all(db,`SELECT c.item_id id,c.sequence seq,c.volume,c.day_index d,
    substr(c.student_test_content,1,85) front, m.learned_at learned, date(m.learned_at,'+8 hours') learnedDay
    FROM art_100d_items c LEFT JOIN art_study_marks m ON m.student_id=? AND m.course='100d' AND c.item_id=m.item_id
    WHERE c.subject_key='math' ORDER BY c.sequence`,sid);
  for(const s of slots){
    const rule=mathRule(s.slotId);
    s.blocked=!rule||!!rule.blocked;
    const sigs=new Set(),stems=new Set();
    s.questions=(lists.get(s.slotId)||[]).map(id=>bank.get(id)).filter(q=>{
      if(!q||q.sig&&sigs.has(q.sig)||stems.has(q.stem.trim()))return false;
      if(q.sig)sigs.add(q.sig);stems.add(q.stem.trim());return true;
    }).map(q=>({kind:'bank',key:'bank:'+q.id,id:q.id,title:compact(q.stem),sub:'math',stage:'senior'}));
    s.cards=s.blocked?[]:cards.filter(c=>rule.cards.includes(c.seq)&&cardVolume(c.seq)===c.volume&&no19(c.front)).map(c=>({
      key:'card:'+c.id,kind:'card',id:c.id,title:'第 '+c.seq+' 张 · '+s.topic,day:c.d,seq:c.seq,read:!!c.learned,learnedDay:c.learnedDay}));
  }
  return {bank,cards};
}
async function actionHistory(db,sid,day){
 const rows=await all(db,`SELECT a.id,a.item,a.kind,a.focus,a.actor,a.day,a.data,a.happened ts,
   l.is_correct ok,l.grading_method method,l.practice_mode mode,l.created_at answered,l.question_id q,
   date(m.learned_at,'+8 hours') learned
   FROM cp_roi_action a
   LEFT JOIN user_question_logs l ON a.kind='start' AND l.user_id=a.student_id AND l.submission_id=a.id
     AND 'bank:'||l.question_id=a.item
   LEFT JOIN art_study_marks m ON a.kind='start' AND m.student_id=a.student_id AND m.course='100d' AND 'card:'||m.item_id=a.item
   WHERE a.student_id=? AND a.day<=? ORDER BY a.happened,a.rowid`,sid,day);
 return rows.map(r=>{
   const meta=parse(r.data,{});
   const ts=Date.parse(r.answered||'')/1000;
   const sec=Number.isFinite(ts)?Math.max(1,Math.ceil(ts-r.ts)):0;
   const verified=r.q&&r.mode==='online'&&['objective','smart'].includes(r.method)&&ts>=r.ts&&r.ok!=null;
   return {...r,...meta,submitted:!!r.q,ok:verified?!!r.ok:null,seconds:r.q?Math.min(3600,sec):0,
     day:r.q?shanghaiDay(ts*1000):r.day,skeleton:r.kind==='start'&&r.learned===r.day};
 });
}
async function weekly(db,sid){
 const data=await all(db,"SELECT week,kind,source,version,snapshot,confirmed FROM cp_roi_week WHERE student_id=? ORDER BY week,confirmed",sid);
 return data.map(({snapshot,...x})=>({...x,...parse(snapshot,{})}));
}
async function examSources(db,sid){
 const regular=await all(db,`SELECT exam_id id,week_index idx,graded_at stamp,result_json results,question_snapshot_json paper
   FROM art_weekly_exams WHERE student_id=? AND subject_key='math' AND practice=0 AND status='graded' ORDER BY graded_at DESC LIMIT 8`,sid);
 const sheets=await all(db,`SELECT attempt_id id,week_index idx,graded_at stamp,scores_json scores,paper_json paper,score,total_points total
   FROM art_gaokao_weekly_attempts WHERE student_id=? AND subject_key='math' AND status='graded' ORDER BY graded_at DESC LIMIT 8`,sid);
 return [...regular,...sheets].map(x=>{
   const results=parse(x.results,{}),marks=parse(x.scores,{}),paper=parse(x.paper,{}),scores={};
   const prompts=Array.isArray(paper)?paper:paper.questions||[];
   const list=(results.items||prompts).filter(i=>i?.kind!=='group').map(i=>{
     const q=prompts.find(p=>p.id===i.id)||i;
     const value=i.earned??i.score??marks[i.id];
     const slot=q.slotId||i.slotId;
     if(slot&&Number.isFinite(value))scores[slot]=(scores[slot]??0)+value;
     return {id:i.id,label:compact(q.stem||q.title||i.content||i.id),points:q.points??i.maxScore,earned:value};
   });
   return {id:x.id,week:x.idx,stamp:x.stamp,total:x.total??results.total,earned:x.score??results.score??results.correct,scores,list};
 });
}

// A review retains its original course identity. Never infer an exam score.
async function reviewPool(db,jobs,bank,reserved){
 const reviews=jobs.filter(t=>t.raw);
 if(!reviews.length)return new Map();
 const tags=await all(db,`SELECT item_id id,node_ids_json nodes FROM art_subject_question_tags
   WHERE source_type='120d' AND subject_key='math' AND approved=1 AND mixed=0
   AND item_id IN (SELECT value FROM json_each(?))`,JSON.stringify(reviews.map(t=>t.id)));
 const specs=new Map();
 for(const r of reviews){
   const m=r.raw;
   let nodes=parse(tags.find(t=>t.id===m.id)?.nodes);
   if(!nodes.length&&m.topic?.endsWith('考点2常用逻辑用语')){
     const signal=m.detail||'';
     if(/充分条件|必要条件|充要条件/.test(signal))nodes=[m.grading_mode==='rubric'?'senior_math_c2_i2':'senior_math_c2_i1'];
     else if(/全称量词|存在量词|全称命题/.test(signal))nodes=['senior_math_c2_i3'];
   }
   specs.set(r.key,{nodes,type:m.grading_mode==='rubric'?'解答':/多选/.test(m.stem)?'多选':m.grading_mode==='choice'?'选择':'填空'});
 }
 const nodes=[...new Set([...specs.values()].flatMap(s=>s.nodes))];
 if(!nodes.length)return new Map();
 const raw=await all(db,`SELECT q_id id,manual_node_id node,question_type type,stem_text stem,semantic_sig sig
   FROM question_bank WHERE subject_key='math' AND stage='senior' AND review_status IN ('approved','verified')
   AND manual_node_id IN (SELECT value FROM json_each(?)) AND length(trim(stem_text))>0 AND length(trim(answer_text))>0 ORDER BY q_id`,JSON.stringify(nodes));
 const out=new Map();
 for(const [key,s] of specs){
   const seen=new Set();
   const options=raw.filter(q=>s.nodes.includes(q.node)&&q.type===s.type&&!reserved.has('bank:'+q.id)&&no19(q.stem)).filter(q=>{
    const sig=q.sig||q.stem.trim();if(seen.has(sig))return false;seen.add(sig);bank.set(q.id,q);return true;
   });
   out.set(key,options.map(q=>({key:'bank:'+q.id,id:q.id,kind:'bank',stage:'senior',sub:'math',title:compact(q.stem)})));
 }
 return out;
}
async function duties(db,sid,day,now,actions){
 const homework=await all(db,`SELECT t.task_id id,t.title,t.item_keys refs,t.qty,t.minutes,t.slot_id slot,t.day dueDay,t.due_at due,t.note,
  v.latest_grade grade,v.first_at submitted FROM cockpit_task t JOIN cockpit_v_daily v USING(task_id)
  WHERE t.student_id=? AND t.subject='math' AND t.state='released' AND t.track='teacher' AND t.day<=?
   AND (v.first_at IS NULL OR v.latest_grade IS NULL OR date(v.first_at,'unixepoch','+8 hours')=?)
  ORDER BY t.due_at`,sid,day,day);
 const errors=await all(db,`SELECT m.id mid,m.version,m.item id,m.slot d,m.streak,m.checked_on checked,m.last_on last,
   m.pending_answer pending,q.sequence seq,q.grading_mode,q.stem,q.options,q.answer,q.images,q.solution_images solutions,q.analysis,q.module topic,
   e.detail_analysis_json detail,e.linked_cards_json links,
   (SELECT json_extract(i.value,'$.unanswered') FROM art_quiz_attempts a,json_each(a.result_json,'$.items') i
      WHERE a.student_id=m.student_id AND a.attempt_id=m.attempt AND i.value->>'$.id'=m.item LIMIT 1) blank
   FROM art_mistakes m JOIN art_120d_questions q ON q.question_id=m.item AND q.subject_key=m.subject
    LEFT JOIN art_120d_explanations e USING(question_id)
   WHERE m.student_id=? AND m.subject='math' AND m.kind='120d' AND m.last_on<?
   ORDER BY m.last_on,m.id`,sid,day);
 const checks=await all(db,`SELECT c.mistake_id id,c.correct,c.day FROM art_mistake_checks c JOIN art_mistakes m ON c.mistake_id=m.id AND c.student_id=m.student_id
   WHERE c.student_id=? AND m.subject='math' ORDER BY c.day,c.version`,sid);
 const duties=[];
 for(const h of homework){
   const focus='hw:'+h.id,other=taskMode({...h,subject:'math',slotId:h.slot})!=='same';
   duties.push({key:focus,focus,kind:'homework',id:h.id,title:h.title+' · '+h.qty+' 题',phase:'copy',minutes:h.minutes,
    color:h.grade==='green'?'yellow':h.grade||(!h.submitted&&h.due<now?'red':'gray'),done:!!h.submitted,previous:!!h.submitted&&shanghaiDay(h.submitted*1000)<day,
    slot:h.slot,other,why:h.submitted?h.grade?'老师已批':'已交待批':h.due<now?'逾期作业 · '+h.dueDay:'老师作业',
    keys:parse(h.refs),held:held(actions,focus,day)});
 }
 for(const m of errors){
  const key='wrong:'+m.mid;
  const logs=checks.filter(x=>x.id===m.mid);
  const misses=logs.slice(logs.findLastIndex(x=>x.correct)+1).length;
  const done=m.checked===day||!!m.pending;
  const valid=logs.filter(c=>c.day>m.last&&c.correct);
  const observed=m.streak>=2&&new Set(valid.map(c=>c.day)).size>=2;
  const due=m.streak===1&&m.checked?shiftDay(m.checked,2):null;
  if(due&&day<due&&!done)continue;
  duties.push({key,focus:key,kind:'review',mid:m.mid,id:m.id,sub:'math',version:m.version,day:m.d,seq:m.seq,
    title:'Day '+m.d+' 第 '+m.seq+' 题 · '+(m.topic||compact(m.stem)),phase:'retest',minutes:3,
    color:m.streak>0?'yellow':'red',reason:m.blank===1?'未作答':m.blank===0?'答错':'待核对原答',
    observed,why:m.pending?'已交待核验':done?'已复测':m.streak?'跨日复测':'原题订正',done,fail:misses,held:held(actions,key,day),raw:m});
 }
 return duties;
}
const forStudent=({raw,keys,held,observed,...x})=>x;
const clock=(n)=>new Date(n*1000+28800000).toISOString().slice(0,16).replace('T',' ');
async function totals(db,sid,day,owners,now){
 const flags=await rollout(db,sid);
 // Counts are by subject, not credited to whoever is currently assigned.
 const subjects=await all(db,`SELECT s.subject,
   (SELECT count(*) FROM cp_learning_event e WHERE e.student_id=s.student_id AND e.subject=s.subject AND e.kind='target_taught' AND e.day=?2) explainedToday,
   (SELECT count(*) FROM cp_learning_event e WHERE e.student_id=s.student_id AND e.subject=s.subject AND e.kind='target_taught' AND e.day<=?2) explained,
   (SELECT count(*) FROM cockpit_report r WHERE r.student_id=s.student_id AND r.subject=s.subject AND r.lesson_date=?2) reportsToday,
   (SELECT count(*) FROM cockpit_report r WHERE r.student_id=s.student_id AND r.subject=s.subject AND r.lesson_date<=?2) reports,
   (SELECT count(*) FROM cockpit_v_daily v WHERE v.student_id=s.student_id AND v.subject=s.subject AND v.track='teacher' AND v.latest_at IS NOT NULL AND v.latest_grade IS NULL) pending,
   (SELECT count(*) FROM art_mistakes m WHERE m.student_id=s.student_id AND m.subject=s.subject AND m.streak<2) errors
   FROM cp_subject s WHERE s.student_id=?1`,sid,day);
 // Count actual grading rounds, including corrections, on the Shanghai grading date.
 const grades=await all(db,`SELECT t.subject,count(*) graded,
   sum(date(g.graded_at,'unixepoch','+8 hours')=?2) gradedToday
   FROM cockpit_task t JOIN cockpit_grade g USING(task_id)
   WHERE t.student_id=?1 AND t.track='teacher' AND t.state='released'
     AND date(g.graded_at,'unixepoch','+8 hours')<=?2 GROUP BY t.subject`,sid,day);
 const result=[],lessons={};
 for(const s of subjects){
   const assigned=owners.filter(a=>a.subject===s.subject);
   const a=assigned.length===1?assigned[0]:null;
   const next=a&&flags.brief?(await teachingRows(db,{role:'teacher',accountId:a.id},now,sid,s.subject)).find(t=>t.next&&t.brief):null;
   const grade=grades.find(g=>g.subject===s.subject);
   if(next)lessons[s.subject]=next.id;
   result.push({subject:s.subject,name:a?.name||null,
     current:{pending:s.pending,errors:s.errors},lesson:next?{brief:next.label,explained:0}:null,
     today:{explained:s.explainedToday,reports:s.reportsToday,graded:grade?.gradedToday??0},
     history:{explained:s.explained,reports:s.reports,graded:grade?.graded??0}});
 }
 // Only a matching lesson id can establish a class-specific explanation.
 if(Object.keys(lessons).length){
   const counts=await all(db,`SELECT e.subject,count(*) n FROM cp_learning_event e
     JOIN json_each(?3) l ON l.key=e.subject
     WHERE e.student_id=?1 AND e.day<=?2 AND e.kind='target_taught'
       AND json_extract(CASE WHEN json_valid(e.source_key) THEN e.source_key END,'$[1]')=l.value
     GROUP BY e.subject`,sid,day,JSON.stringify(lessons));
   for(const r of result)if(r.lesson)r.lesson.explained=counts.find(c=>c.subject===r.subject)?.n??0;
 }
 return result;
}
async function boardFor(db,actor,sid,now,posting=false){
 const {owners,owner,lesson}=await gate(db,actor,sid,now);
 const day=shanghaiDay(now),week=weekOf(day),staff=actor.role!=='student';
 const [book,stored,events,books]=await Promise.all([mathPaper(db,sid,day),savedSprint(db,sid),actionHistory(db,sid,day),weekly(db,sid)]);
 const placement=books.filter(w=>w.kind==='placement').at(-1);
 const weeks=books.filter(w=>w.kind==='weekly');
 const current=weeks.at(-1),prior=weeks.find(w=>w.week===shiftDay(current.week,-7));
 const policy=events.findLast(e=>e.kind==='policy')?.policy||defaults;
 const seed=events.find(e=>e.kind==='seed');
 const settings=stored?.settings;
 const data=await planningData(db,sid,now,book,stored);
 const goal=data.settings.goal;
 const budget=Math.min(data.net,settings?.minutes??seed?.minutes??data.settings.minutes);
 const dataDay=seed?.day||events[0]?.day||day;
 const paused=!!await one(db,"SELECT 1 FROM cp_plan_item WHERE student_id=? AND day=? AND subject='math' AND paused=1 LIMIT 1",sid,day);
 const slots=book.slots.map(({slotId,points,tier,number,topic,skill,part,light,expected})=>({
   slotId,number,points,tier,topic,skill,part,light,expected,mode:settings?.modes[slotId]||defaultMode({slotId,tier,number},data.settings)}));
 const jobs=(await duties(db,sid,day,Math.floor(now/1000),events)).filter(j=>!/^19(?:$|\()/.test(j.slot||'')&&no19(j.title));
 const reserved=new Set(jobs.flatMap(x=>x.keys||[]));
 const {bank,cards}=await catalogue(db,sid,slots,events,reserved);
 const rows=rankRows(slots,events,policy,weeks,day);
 const extra=await reviewPool(db,jobs,bank,reserved);
 const links=new Map(cards.map(x=>[x.id,x]));
 const instructions=[],delayed=[],usedVariants=new Set(),hidden=new Set();
 for(const t of jobs){
   const r=rows.find(x=>x.key===t.slot);
   if(t.kind==='homework'){t.points=r?.points;t.topic=r?.topic;t.why+=t.other?' · 同模块巩固，不计卷面':'';}
   const recent=events.findLast(e=>e.focus===t.focus&&['lower','hold','push','resume'].includes(e.kind));
   const link=parse(t.raw?.links).map(x=>links.get(String(x.id).slice(9))).find(Boolean);
   if(t.held||t.previous)continue;
   if(t.kind==='review'&&t.raw.streak>=2&&t.raw.checked!==day)hidden.add(t.key);
   const attempts=events.filter(e=>e.focus===t.key&&e.kind==='start'&&e.submitted&&e.day>=(t.raw?.last||''));
   const accepted=new Set(attempts.filter(e=>e.ok&&(!t.observed||e.day>=t.raw.checked)).map(e=>e.item));
   for(const a of attempts.filter(x=>x.day===day)){
     const done=extra.get(t.key)?.find(y=>y.key===a.item);
     if(done)instructions.push({...done,focus:t.key,phase:a.phase,minutes:a.minutes,color:a.ok?'yellow':'red',why:'今日已验收',done:true});
   }
   const choices=extra.get(t.key)||[];
   const requested=recent?.kind==='push'&&!attempts.some(e=>e.ts>=recent.ts);
   const passed=t.observed&&accepted.size>=2&&attempts.every(e=>e.ok!==null)&&attempts.some(e=>e.day>=t.raw.checked&&e.ok&&e.phase==='timed'&&e.seconds<=policy.timed*60)&&attempts.at(-1)?.ok;
   if(passed)for(const line of instructions.filter(x=>x.focus===t.key))line.color='green';
   if(t.observed&&!passed||requested){
     const next=choices.find(q=>!usedVariants.has(q.key)&&!accepted.has(q.key)&&!attempts.some(a=>a.item===q.key&&a.day===day));
     if(next&&(!t.observed||choices.length>=2)){
       usedVariants.add(next.key);
       const timed=t.observed&&accepted.size>0;
       instructions.push({...next,focus:t.key,phase:timed?'timed':'retest',why:requested?'老师指定验收':'同类独立变式',
         minutes:timed?policy.timed:3,color:'yellow',done:false});
     }else if(t.observed)delayed.push('原题 #'+t.seq);
   }
   if(hidden.has(t.key))continue;
   if(recent?.kind==='lower'&&(link||r?.cards.length)){
     const card=link||r.cards[0];
     instructions.push({kind:'card',focus:t.focus,key:'card:'+card.id,id:card.id,day:card.d||card.day,seq:card.seq,title:'第 '+card.seq+' 张 · 先看核心公式',color:'red',phase:'skeleton',why:'老师已降档',minutes:2,done:!!card.learned||!!card.read});
   }
   if(recent?.kind==='push')t.why='老师推送验收 · '+t.why;
   if(!t.done||t.kind==='homework'||t.raw?.checked===day||t.raw?.pending)instructions.push(t);
 }
 const plan=planDay({day,budget,rows,obligations:instructions,actions:events,policy,paused});
 plan.forward.push(...delayed);
 const done=plan.items.filter(x=>x.done);
 const lights=rows.filter(s=>!s.blocked).map(r=>({slot:r.key,color:r.state.color,official:r.light,
   stage:r.state.color==='green'?'已过关':r.state.second&&r.state.variants.length?'限时达标':r.state.first?'跨日复测':r.state.color==='red'?'仿写':'看骨架'}));
 const metrics={week,lights,stable:current?.week===week?current.green:rows.filter(r=>r.state.color==='green').reduce((n,s)=>n+s.points,0),
   goal,dayIndex:Math.max(1,1+Math.round((Date.parse(day)-Date.parse(dataDay))/86400000)),
   newGreen:rows.filter(r=>r.state.color==='green'&&r.state.passedAt&&shanghaiDay(r.state.passedAt*1000)>=week).length,
   submissions:events.filter(a=>a.day===day&&a.submitted).length+done.filter(t=>['homework','review'].includes(t.kind)).length};
 const answer={day,metrics,minutes:plan.minutes,budget,completed:plan.completed,credited:plan.credited,
   items:plan.items.map(forStudent),paused,forward:plan.forward};
 const pending=rows.filter(r=>r.blind&&!r.blocked&&!r.missing&&!r.hold);
 const teach=new Map();
 function include(t){
   if(!t||t.held||teach.has(t.key))return;
   const r=rows.find(x=>x.key===t.focus);
   const activity=events.filter(e=>e.focus===t.focus);
   const taught=activity.findLast(e=>e.kind==='taught'&&e.item===t.key);
   teach.set(t.key,{...forStudent(t),taught:taught?clock(taught.ts):null,stalled:r?.state.stalled||t.fail>=policy.failures,
     lowered:r?.lower||activity.findLast(e=>['lower','resume'].includes(e.kind))?.kind==='lower'});
 }
 jobs.filter(t=>!hidden.has(t.key)&&(!t.done||t.raw?.pending||t.raw?.checked===day||t.kind==='homework')).forEach(include);
 for(const r of [...pending,...rows.filter(s=>s.state.stalled&&!s.hold&&!s.blocked&&!s.missing)]){
   const q=r.questions.find(q=>!r.state.tried.includes(q.key))||r.questions[0];
   if(q)include({...q,focus:r.key,slot:r.key,points:r.points,topic:r.topic,phase:'copy',color:r.state.color,why:r.blind?'周测盲区丢分':'连续受阻，建议由老师带讲'});
 }
 plan.items.filter(t=>!t.done).forEach(include);
 if(staff&&!posting){
   const ids=[...new Set([...teach.values()].filter(x=>x.kind==='card').map(t=>t.id).concat(jobs.flatMap(t=>parse(t.raw?.links).map(x=>String(x.id).slice(9)))))];
   const recite=ids.length?await all(db,`SELECT item_id id,sequence seq,teacher_recite_content answer,student_test_content stem FROM art_100d_items
     WHERE subject_key='math' AND item_id IN (SELECT value FROM json_each(?))`,JSON.stringify(ids)):[];
   const qids=[...new Set([...teach.values()].filter(x=>x.kind==='bank').map(x=>x.id).concat(
     jobs.flatMap(t=>(t.keys||[]).filter(k=>k.startsWith('bank:')).map(k=>k.slice(5)))))];
   for(let i=0;i<qids.length;i+=20){
     const loaded=await all(db,`SELECT q_id id,stem_text stem,options_json options,answer_text answer,analysis_text analysis,
        math_study_json study FROM question_bank WHERE q_id IN (SELECT value FROM json_each(?))
        AND subject_key='math' AND review_status IN ('approved','verified')`,JSON.stringify(qids.slice(i,i+20)));
     for(const q of loaded)if(no19(q.stem))bank.set(q.id,q);
   }
   for(const t of teach.values()){
     const source=jobs.find(j=>j.key===t.key);
     const raw=source?.raw;
     const qs=t.kind==='homework'?source.keys.map(k=>bank.get(k.slice(5))):t.kind==='review'?[raw]:t.kind==='card'?[recite.find(x=>x.id===t.id)]:[bank.get(t.id)];
     t.content=qs.filter(Boolean).map(q=>explain({...q,topic:q.topic||t.topic}));
     if(raw?.pending)t.studentAnswer=raw.pending;
     t.linked=recite.filter(q=>parse(raw?.links).some(y=>y.id==='art-100d:'+q.id));
   }
 }
 const out={answer,rows,events,week,books,teach,jobs,policy,extra};
 if(!posting&&!staff)answer.loop=await studentLoop(db,actor,answer,data,events,rows,books,stored,now);
 if(posting||!staff)return out;
 const taught=events.filter(x=>x.kind==='taught');
 const lessonRows=actor.role==='admin'?await totals(db,sid,day,owners,now):[];
 const planMath=project(data,data.settings);
 const adjust=await one(db,"SELECT version,updated_at FROM cockpit_subject_sprint WHERE student_id=? AND subject='math'",sid);
 const extraDay=Math.max(0,Math.ceil((planMath.needed-planMath.available)/Math.max(planMath.studyDays,1)));
 const changes=prior&&current?current.items.map(t=>({slot:t.slotId,change:t.earned-(prior.items.find(x=>x.slotId===t.slotId)?.earned||0)})).filter(x=>x.change):[];
 const adjustments=events.filter(e=>['lower','hold'].includes(e.kind));
 const policies=events.filter(e=>e.kind==='policy');
 const dayCount=list=>list.filter(e=>e.day===day).length;
 // ROI taught actions have no lesson key. A prior mark describes the item,
 // not completion of this lesson. Keep the agenda separate from action counts.
 const agenda=[...teach.values()];
 Object.assign(answer,{policy,queues:plan.queues,lesson:lesson?.label||null,brief:!!lesson?.brief,owner:owner?.name,
   teach:agenda,teams:lessonRows,held:jobs.filter(t=>t.held).map(forStudent),
   weeks:weeks.slice(-8),delta:compareWeek(current,prior),placement,online:await examSources(db,sid),
   tally:{slotChanges:changes,
     lesson:{items:agenda.length,unmarked:agenda.filter(x=>!x.taught).length,stalled:agenda.filter(x=>x.stalled).length},
     today:{taught:dayCount(taught),changes:dayCount(adjustments),policies:dayCount(policies)},
     history:{taught:taught.length,changes:adjustments.length,config:(adjust?.version||0)+policies.length,
       last:Math.max(adjust?.updated_at||0,...policies.map(x=>x.ts))},
     converted:new Set(taught.filter(t=>rows.some(s=>s.key===t.focus&&['green','yellow'].includes(s.state.color)&&
       events.some(e=>e.focus===t.focus&&e.ts>=t.ts&&e.ok))).map(t=>t.focus)).size,
     gap:Math.round((planMath.needed-planMath.available)/6)/10,suggest:budget+extraDay,
     measured:data.real?.score??placement?.earned??null,
     measuredSource:data.real?.score!=null?data.real.source:placement?'摸底（周起始 '+placement.week+'）':null}});
 return out;
}

// Every mutation rechecks rollout, live ownership and actual authenticated role.
export const writeGate=`EXISTS(SELECT 1 FROM cp_subject z JOIN users u ON u.id=?2 AND u.status='active'
 LEFT JOIN cp_rollout i ON i.student_id=z.student_id LEFT JOIN cp_rollout g ON g.student_id='*'
 WHERE z.student_id=?1 AND z.subject='math' AND coalesce(i.desk,g.desk,0)=1 AND u.role=?3 AND
 (u.role='admin' OR (u.role='student' AND u.student_id=?1) OR (u.role='teacher' AND u.id=(
 SELECT CASE WHEN count(*)=1 THEN max(teacher_id) END FROM cp_assignment WHERE student_id=?1 AND subject='math'))))`;
export async function roiApi(db,actor,req,url,now=Date.now()){
 const post=req.method==='POST',student=actor.role==='student',admin=actor.role==='admin';
 ensure(req.method==='GET'||post,405,'INVALID_METHOD');
 const sid=student?actor.studentId:url.searchParams.get('sid');
 ensure(sid&&sid!=='*'&&url.searchParams.getAll('sid').length<=1&&(!student||!url.searchParams.has('sid')||url.searchParams.get('sid')===sid));
 if(student&&!post){
   ensure(actor.sessionAccount&&actor.accountId&&await one(db,
     "SELECT 1 FROM users WHERE id=? AND student_id=? AND role='student' AND status='active'",actor.accountId,sid));
 }
 if(url.searchParams.has('bench')){
   ensure(!post&&student&&await enabledROI(db,sid));
   if(url.searchParams.get('bench')==='english')return readEnglishCockpit(db,actor,now);
   return readBench(db,actor,url,now,actionHistory);
 }
 let b;
 if(post){
  ensure(req.headers.get('origin')===url.origin&&req.headers.get('sec-fetch-site')!=='cross-site'&&req.headers.get('content-type')?.startsWith('application/json'));
  const text=await req.text();ensure(text.length<24000,413,'BODY_TOO_LARGE');b=JSON.parse(text);
  if(b?.action==='ai_grade'||b?.action==='ai-grade'||b?.action==='smart_grade'||b?.action==='self_report_approve')ensure(false,403,'FORBIDDEN_ACTION');
  if(b?.action==='policy')ensure(admin);
  ensure(b&&typeof b==='object'&&(student?['start','en_wordbook_add'].includes(b.action):['taught','push','lower','hold','resume','policy','confirm'].includes(b.action)));
  if(student&&b.action==='en_wordbook_add'){
    ensure(await enabledROI(db,sid));
    return saveEnglishWord(db,actor,b);
  }
 }
 const {answer,events,week,rows,jobs,books,policy,teach,extra}=await boardFor(db,actor,sid,now,post);
 if(!post){
   if(student)answer.score=studentScore(rows,events,books,answer.day,week,policy,answer.items);
   return answer;
 }
 const {day}=answer,ts=Math.floor(now/1000);
 ensure(day===b.day,409,'DAY_CHANGED');
 const args=[sid,actor.accountId,actor.role];
 if(b.action==='confirm'){
  const kind=b.kind;
  ensure(['placement','weekly'].includes(kind)&&b.week===week,422,'INVALID_WEEK');
  const existing=books.find(x=>x.week===week&&x.kind===kind);
  ensure((existing?.version??0)===b.version,409,'STALE_VERSION');
  const previous=books.filter(w=>w.kind==='weekly'&&w.week<week).at(-1);
  let source='纸质录入';
  if(b.exam){
   const ex=(await examSources(db,sid)).find(x=>x.id===b.exam);
   ensure(ex&&kind==='weekly',422,'INVALID_SOURCE');source='线上周测 '+ex.week+' · 人工核对';
  }
  let snapshot;
  try{snapshot=ledger(rows,b.scores,b.causes,previous);}
  catch{ensure(false,422,'INVALID_SCORE');}
  const result=await db.prepare(`INSERT INTO cp_roi_week(student_id,actor,week,kind,source,snapshot,confirmed,version)
   SELECT ?1,?2,?4,?5,?6,?7,?8,1 WHERE ${writeGate}
   AND coalesce((SELECT version FROM cp_roi_week WHERE student_id=?1 AND week=?4 AND kind=?5),0)=?9
   ON CONFLICT(student_id,week,kind) DO UPDATE SET actor=excluded.actor,source=excluded.source,snapshot=excluded.snapshot,
     confirmed=excluded.confirmed,version=version+1 WHERE version=?9`).bind(...args,week,kind,source,JSON.stringify(snapshot),ts,b.version).run();
  ensure(result.meta.changes===1,409,'STALE_VERSION');
  return {saved:true,week,earned:snapshot.earned,next:shiftDay(week,7)};
 }
 let focus=b.focus||'*',item=b.item||'',data={};
 const id=crypto.randomUUID();
 if(b.action==='policy'){
  ensure(admin);ensure(validPolicy(b.policy,rows),422,'INVALID_POLICY');
  data={policy:b.policy};focus='*';item='';
 }else if(student){
  const task=answer.items.find(x=>x.key===item&&x.focus===focus);
  ensure(task&&!task.done&&['card','bank'].includes(task.kind),409,'STALE_VERSION');
  data={minutes:task.minutes,phase:task.phase};
 }else{
  const entry=teach.get(item),r=rows.find(x=>x.key===focus),job=jobs.find(x=>x.focus===focus);
  ensure(r&&!r.blocked||job,422,'INVALID_SLOT');
  if(b.action==='taught'){
    ensure(entry&&entry.focus===focus,409,'STALE_VERSION');
    if(events.some(e=>e.kind==='taught'&&e.item===item&&e.day===day))return {saved:true};
  }else if(b.action==='push'){
    if(r){
      const q=r.questions.find(q=>!r.state.tried.includes(q.key)&&q.key!==item)||r.questions.find(q=>!r.state.tried.includes(q.key));
      ensure(q&&!r.missing,409,'NO_QUESTION');
      item=q.key;
    }else if(job.kind==='homework'){
      const same=rows.find(x=>x.key===job.slot&&!x.blocked&&!x.missing);
      const next=same?.questions.find(q=>!same.state.tried.includes(q.key));
      ensure(next,409,'NO_QUESTION');
      focus=same.key;item=next.key;
    }else{
      const next=extra.get(job.key)?.find(q=>!events.some(e=>e.item===q.key&&e.submitted));
      ensure(next||!job.done,409,'NO_QUESTION');
      item=next?.key||job.key;
    }
  }else item=job?.key||r.key;
 }
 const result=await db.prepare(`INSERT INTO cp_roi_action(student_id,actor,id,day,kind,focus,item,data,happened)
   SELECT ?1,?2,?4,?5,?6,?7,?8,?9,?10 WHERE ${writeGate}`).bind(...args,id,day,b.action,focus,item,JSON.stringify(data),ts).run();
 ensure(result.meta.changes===1,409,'STALE_VERSION');
 return student?{receipt:id,phase:data.phase}:{saved:true,item};
}
