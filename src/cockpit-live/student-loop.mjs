// Student-only read model. No mutations, scheduler calls or remote lesson-site reads.
import {cardVolume,MATH_SLOTS} from './math-slot-map.mjs';
import {artCycleAt,artStudyWeek} from '../art-study-cycle.mjs';
import {manualSource,shiftDay} from './weekly-source.mjs';
import {project} from '../../frontend/components/sprint-model.js';

const parse=s=>{try{const x=JSON.parse(s);return Array.isArray(x)?x:[]}catch{return []}};
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
const valid=([a,b])=>Number.isInteger(a)&&Number.isInteger(b)&&0<=a&&a<b&&b<=1440;
const minutes=pairs=>sum(pairs,([a,b])=>b-a);
const summary=xs=>{
 const done=xs.filter(x=>x.done);
 return {count:xs.length,minutes:sum(xs,x=>x.minutes),completed:done.length,credited:sum(done,x=>x.minutes)};
};
const keyOf=t=>t.kind==='review'?'review:'+t.mid:t.key;
const rank=x=>x.category==='debt'?0:x.kind==='card'?1:x.kind==='bank'&&x.phase==='copy'?2:x.kind==='bank'?3:4;
const intersects=([a,b],[c,d])=>a<d&&c<b;
function subtract(windows,busy){
 let free=[];
 for(const [a,b] of windows.filter(valid).sort((x,y)=>x[0]-y[0])){
   const last=free.at(-1);
   if(last&&a<=last[1])last[1]=Math.max(last[1],b);else free.push([a,b]);
 }
 for(const [a,b] of busy)free=free.flatMap(([x,y])=>b<=x||a>=y?[[x,y]]:[[x,a],[b,y]].filter(valid));
 return free;
}
function take(free,n){
 const split=[];
 while(free.length&&n>0){
   const [start,end]=free[0],next=Math.min(end,start+n);
   split.push([start,next]);n-=next-start;
   if(next===end)free.shift();else free[0][0]=next;
 }
 return split;
}
// Each saved course block has ordered references. A segment can straddle a class.
function expand(plan){
 const out=[];
 for(const row of plan){
   const refs=parse(row.refs).slice(0,row.suggested);
   const parts=parse(row.segments).filter(valid);
   if(!refs.length||!parts.length)continue;
   const cost=minutes(parts)/refs.length;
   if(!Number.isInteger(cost))continue;
   for(const ref of refs){
     const key=['','card:','drill:','lights:','weekly:','review:'][row.step]+String(ref);
     out.push({key,subject:row.subject,step:row.step,day:row.day,minutes:cost,parts:take(parts,cost)});
   }
 }
 return out;
}

export function timeline({day,clock,items,lessons,segments,course,windows,budget,buffer}){
 const classes=lessons.filter(l=>l.day===day&&l.status!=='cancelled').map(l=>[l.a,l.b]);
 const occupied=classes.map(([a,b])=>[Math.max(0,a-buffer),Math.min(1440,b+buffer)]);
 const fixed=segments.filter(t=>t.day===day&&valid([t.a,t.b]));
 const cards=course.filter(t=>t.day===day);
 const exact=new Map();
 const reserved=[...classes];
 for(const x of fixed){
   const times=exact.get(x.key)||[];
   times.push([x.a,x.b]);exact.set(x.key,times);
   occupied.push([x.a,x.b]);
   reserved.push([x.a,x.b]);
 }
 const matches=new Map();
 const agenda=[];
 for(const t of cards){
   if(!t.parts.some(p=>reserved.some(o=>intersects(o,p)))){
     occupied.push(...t.parts);
     reserved.push(...t.parts);
     matches.set(t.key,t.parts);
   }
 }
 // Prioritize the live list; a shared course ref consumes time once only.
 const keys=new Set(items.map(keyOf));
 const extra=cards.filter(c=>!keys.has(c.key));
 const teacherOther=fixed.filter(c=>!keys.has(c.key));
 const planned=sum(items,t=>t.minutes)+sum(extra,t=>t.minutes)+sum(teacherOther,t=>t.b-t.a);
 const unplaced=[];
 for(const t of items){
   const k=keyOf(t);
   let times=exact.get(k);
   let type=times?'fixed':'course';
   if(!times&&minutes(matches.get(k)||[])===t.minutes)times=matches.get(k);
   if(!times){type='suggested';times=[]}
   const slot={key:t.key,type,times,category:t.category,remaining:0};
   agenda.push(slot);
   if(!times.length&&!t.done)unplaced.push({t,slot});
 }
 const free=subtract(windows,[...occupied,[0,clock]]);
 let required=sum(unplaced,x=>x.t.minutes);
 for(const {t,slot} of unplaced.sort((a,b)=>rank(a.t)-rank(b.t))){
   // Prefer one continuous practice period. Don't split a fifteen-minute
   // assignment across two lessons just to fill a spare minute.
   const fit=free.findIndex(([a,b])=>b-a>=t.minutes);
   if(fit>0&&minutes(free.slice(fit))>=required)free.splice(0,fit);
   slot.times=take(free,t.minutes);
   required-=t.minutes;
   slot.remaining=t.minutes-minutes(slot.times);
 }
 const other=teacherOther.map(x=>({a:x.a,b:x.b,subject:x.subject,type:'teacher'}));
 for(const c of extra)for(const [a,b] of matches.get(c.key)||[]){
   const last=other.at(-1);
   if(last?.subject===c.subject&&last.step===c.step&&last.b===a)last.b=b;
   else other.push({a,b,subject:c.subject,step:c.step,type:'course'});
 }
 return {budget,planned,available:budget==null?null:budget-planned,slots:agenda,other,
   additional:sum(teacherOther,t=>t.b-t.a),
   courseMinutes:sum(cards,c=>c.minutes),shared:sum(cards.filter(c=>keys.has(c.key)),c=>c.minutes),
   deferred:sum(agenda,s=>s.remaining)};
}

function weekStats({day,week,items,assignments,events,rows,checks,recorded}){
 // Only actual released tasks and evidenced earlier work survive daily reranking.
 // Never replay today's list as if it had also been assigned yesterday.
 const byKey=new Map(),subjects=new Map(rows.filter(r=>!r.blocked).map(r=>[r.key,r.topic]));
 // A seed is a dated list, not a template for subsequent days. Keep its
 // earlier planned entries even when no start receipt exists. Homework comes
 // from the live release table only (including withdrawals).
 for(const seed of events.filter(e=>e.kind==='seed'&&e.day>=week&&e.day<day&&Array.isArray(e.refs))){
   for(const ref of seed.refs){
     if(!Number.isInteger(ref?.minutes)||ref.minutes<1||!/^((card|bank|wrong):)/.test(ref.key))continue;
     const key=ref.key,kind=key.startsWith('wrong:')?'review':key.split(':')[0];
     const match=rows.find(r=>!r.blocked&&(r.cards.some(x=>x.key===key)||r.questions.some(x=>x.key===key)));
     byKey.set(seed.day+'|'+key,{subject:'math',kind,minutes:ref.minutes,due:seed.day,slot:match?.key,topic:match?.topic,
       done:recorded.has(seed.day+'|'+key.replace(/^wrong:/,'review:'))});
   }
 }
 for(const t of items)byKey.set(t.key,{...t,subject:'math',due:day});
 for(const a of assignments){
   if(a.day<week&&a.submitted&&a.submitted<week&&!byKey.has(a.key))continue;
   if(!byKey.has(a.key)&&a.subject==='math'&&/^19(?:$|\()/.test(a.slot||''))continue;
   byKey.set(a.key,{subject:a.subject,slot:a.slot,topic:a.subject==='math'?subjects.get(a.slot):null,
     due:a.day,done:!!a.submitted,minutes:a.minutes,kind:'homework',category:a.late?'debt':a.day>day?'flex':'required'});
 }
 for(const e of events){
   if(e.kind!=='start'||!e.minutes||!Number.isInteger(e.minutes)||e.minutes<1)continue;
   const date=e.skeleton?e.learned:e.day;
   if(!date||date<week||date>=day||!(e.submitted||e.skeleton))continue;
   if(/^19(?:$|\()/.test(e.focus))continue;
   byKey.set(date+'|'+e.item,{subject:'math',slot:subjects.has(e.focus)?e.focus:null,topic:subjects.get(e.focus),
     due:date,done:true,minutes:e.minutes,kind:e.skeleton?'card':'bank'});
 }
 for(const c of checks)if(c.day<day&&c.minutes>0)byKey.set(c.day+'|wrong:'+c.id,
   {subject:'math',kind:'review',minutes:c.minutes,done:true,due:c.day});
 const tasks=[...byKey.values()],groups=new Map();
 for(const t of tasks){
   const key=t.subject+'|'+(t.slot||t.kind);
   const group=groups.get(key)||{subject:t.subject,slot:t.slot??null,topic:t.topic||null,kind:t.kind,list:[]};
   group.list.push(t);groups.set(key,group);
 }
 return {...summary(tasks),targets:[...groups.values()].map(({list,...topic})=>{
   const totals=summary(list);
   const passed=topic.subject==='math'&&topic.slot&&list.some(t=>t.kind==='bank')&&rows.some(r=>r.key===topic.slot&&r.state.color==='green'&&!r.state.pending&&!r.recover);
   const state=list.some(t=>t.category==='debt'&&!t.done)?'late':
     totals.completed===totals.count?passed?'passed':'done':totals.completed||list.some(t=>t.started)?'working':'new';
   return {...topic,...totals,state,flex:list.every(t=>t.category==='flex')};
 })};
}

const align15=m=>Math.ceil(m/15)*15;
const floor15=m=>Math.floor(m/15)*15;
const subjectOrder=['cn','math','en','politics','hist','geo','*'];
const subjectTitle=k=>({cn:'语文',math:'数学',en:'英语',politics:'政治',hist:'历史',geo:'地理','*':'跨科考点'}[k]||'课程');

// Build whole 15-45 min blocks aligned strictly to quarter-hours (:00/:15/:30/:45),
// preserving fixed face-to-face lessons and adding a 15-min rest buffer after >=90 min classes.
export function buildAlignedBlocks({day,lessons,breakdown,budget,restIso,off}){
  const isoDay=new Date(day).getUTCDay()||7;
  const isRestDay=isoDay===restIso||off.some(s=>s.subject==='*');
  if(isRestDay)return {isRestDay:true,blocks:[],subjectTotals:[],alignedMeta:{rawTotalMinutes:0,studyAlignedMinutes:0,bufferReserveMinutes:0}};

  const activeLessons=lessons.filter(l=>l.day===day&&l.status!=='cancelled'&&Number.isInteger(l.a)&&Number.isInteger(l.b)&&l.b>l.a)
    .sort((x,y)=>x.a-y.a);
  const busy=[];
  const blocks=[];
  for(const l of activeLessons){
    blocks.push({a:l.a,b:l.b,type:'fixed',subject:l.subject,title:subjectTitle(l.subject)+' · 面授课（'+(l.teacher||'老师待定')+'）',minutes:l.b-l.a,badge:'不可占用'});
    busy.push([l.a,l.b]);
    if(l.b-l.a>=90){
      const bufEnd=Math.min(1320,l.b+15);
      if(bufEnd>l.b&&!activeLessons.some(o=>o!==l&&o.a<bufEnd&&o.b>l.b)){
        blocks.push({a:l.b,b:bufEnd,type:'buffer',subject:'*',title:'喘气与补水缓冲（'+(bufEnd-l.b)+' 分钟）',minutes:bufEnd-l.b,badge:'缓冲'});
        busy.push([l.b,bufEnd]);
      }
    }
  }

  // Group real minutes by subject (focus math + extra breakdown lines).
  const bySub=new Map();
  const focusMin=breakdown?.focus?.minutes||0;
  const focusDone=breakdown?.focus?.completed===breakdown?.focus?.count&&breakdown?.focus?.count>0;
  if(focusMin>0)bySub.set('math',{minutes:focusMin,count:breakdown.focus.count,completed:breakdown.focus.completed,done:focusDone});
  for(const ln of (breakdown?.lines||[])){
    if(!ln.subject||ln.minutes<=0)continue;
    const prev=bySub.get(ln.subject)||{minutes:0,count:0,completed:0,done:true};
    prev.minutes+=ln.minutes;
    prev.count+=ln.count;
    prev.completed+=ln.completed;
    prev.done=prev.completed>=prev.count&&prev.count>0;
    bySub.set(ln.subject,prev);
  }
  const subjectTotals=[...bySub.entries()].sort((x,y)=>subjectOrder.indexOf(x[0])-subjectOrder.indexOf(y[0]))
    .map(([subject,v])=>({subject,name:subjectTitle(subject),...v}));

  // Pack whole 15-45 min study blocks onto quarter-hour aligned free slots in 08:30-21:30.
  const free=subtract([[510,720],[840,1080],[1140,1290]],busy)
    .map(([a,b])=>[align15(a),floor15(b)]).filter(([a,b])=>b-a>=15);
  const queue=[];
  for(const s of subjectTotals){
    let rem=Math.max(15,Math.ceil(s.minutes/15)*15);
    while(rem>0){
      const takeMin=rem>45?45:rem;
      queue.push({subject:s.subject,name:s.name,minutes:takeMin,rawMinutes:s.minutes,done:s.done});
      rem-=takeMin;
    }
  }
  let cursorFree=[...free];
  for(const q of queue){
    const idx=cursorFree.findIndex(([a,b])=>b-a>=q.minutes);
    if(idx===-1)continue;
    const [a,b]=cursorFree[idx];
    const end=a+q.minutes;
    blocks.push({a,b:end,type:'study',subject:q.subject,title:q.name+' · 整块自习（'+q.minutes+' 分钟）',minutes:q.minutes,badge:q.done?'已完成':'待开始'});
    if(end===b)cursorFree.splice(idx,1);else cursorFree[idx][0]=end;
  }
  blocks.sort((x,y)=>x.a-y.a||x.b-y.b);
  const rawTotalMinutes=subjectTotals.reduce((n,s)=>n+s.minutes,0);
  const studyAlignedMinutes=blocks.filter(b=>b.type==='study').reduce((n,b)=>n+b.minutes,0);
  const bufferReserveMinutes=Math.max(0,studyAlignedMinutes-rawTotalMinutes);
  return {isRestDay:false,blocks,subjectTotals,budget,alignedMeta:{rawTotalMinutes,studyAlignedMinutes,bufferReserveMinutes}};
}

export async function studentLoop(db,actor,answer,data,events,rows,books,stored,now){
 const sid=actor.studentId,day=answer.day,week=answer.metrics.week,end=shiftDay(week,6);
 const stamp=Math.floor(now/1000);
 const clock=Math.ceil((now-Date.parse(day+'T00:00:00+08:00'))/60000);
 // Only reachable after roiApi verifies both session identifiers. Constrain every
 // student-owned source, including each side of UNION, to that same binding.
 const bind=(sql,...args)=>db.prepare(sql).bind(sid,...args);
 const statements=[
   bind(`SELECT p.goal_total goal,coalesce(r.minutes,p.budget,c.budget) budget,
     c.windows_json windows,c.buffer_min buffer,coalesce(p.rest_iso,c.rest_iso) rest,
     coalesce(d.start_date,a.start_date) enrolled FROM users u
     JOIN cockpit_plan p ON p.student_id=u.student_id AND p.cockpit_enabled=1
     JOIN cockpit_config c ON c.version=(SELECT version FROM cockpit_config WHERE effective_on<=?2 ORDER BY effective_on DESC,version DESC LIMIT 1)
     LEFT JOIN cp_rollout r ON r.student_id=u.student_id
     LEFT JOIN art_100d_enrollments a ON a.student_id=u.student_id
     LEFT JOIN art_120d_enrollments d ON d.student_id=u.student_id
     WHERE u.student_id=?1 AND u.id=?3 AND u.role='student' AND u.status='active'`,day,actor.accountId),
   bind(`SELECT m.lesson_date day,m.start_minute a,m.end_minute b,m.subject,m.teacher_name teacher,m.status,
      m.lesson_type kind,m.action FROM ${manualSource(week,end)} m
      WHERE m.student_id=?1 AND m.lesson_date BETWEEN ?2 AND ?3
      UNION ALL SELECT r.lesson_date,r.start_minute,r.end_minute,r.subject,u.display_name,'scheduled','regular','reserved'
      FROM lesson_reservations r LEFT JOIN users u ON u.id=r.teacher_id AND u.role='teacher'
      WHERE r.student_id=?1 AND r.lesson_date BETWEEN ?2 AND ?3 ORDER BY 1,2`,week,end),
   bind(`SELECT day,subject,step,refs,segments,suggested FROM cp_plan_item
      WHERE student_id=? AND day BETWEEN ? AND ? AND paused=0 AND suggested>0 ORDER BY day,step,subject`,week,end),
   bind(`SELECT 'hw:'||t.task_id key,t.day,t.subject,t.minutes,t.slot_id slot,t.track,
      CASE WHEN v.first_at IS NOT NULL THEN date(v.first_at,'unixepoch','+8 hours') END submitted,
      v.first_at IS NULL AND t.due_at<?4 late,v.latest_grade IS NOT NULL graded
      FROM cockpit_task t JOIN cockpit_v_daily v ON v.task_id=t.task_id AND v.student_id=t.student_id
      WHERE t.student_id=?1 AND t.state='released' AND t.day<=?3 AND
       (t.day>=?2 OR v.first_at IS NULL OR v.first_at>=?5) ORDER BY t.day,t.due_at`,
      week,end,stamp,Date.parse(week+'T00:00:00+08:00')/1000),
   bind(`SELECT 'hw:'||t.task_id key,t.subject,t.day,s.start_min a,s.end_min b
      FROM cockpit_task t JOIN cockpit_segment s ON t.task_id=s.task_id
      WHERE t.student_id=? AND t.state='released' AND t.day=? ORDER BY s.start_min`,day),
   bind(`SELECT subject_key subject,opens_on day,status FROM art_weekly_exams
     WHERE student_id=?1 AND practice=0 AND opens_on BETWEEN ?2 AND ?3
     UNION ALL SELECT subject_key,opens_on,status FROM art_gaokao_weekly_attempts
     WHERE student_id=?1 AND opens_on BETWEEN ?2 AND ?3 ORDER BY 2`,week,end),
   bind(`SELECT DISTINCT c.day,c.mistake_id id,m.subject FROM art_mistake_checks c
     JOIN art_mistakes m ON m.id=c.mistake_id AND c.student_id=m.student_id
     WHERE c.student_id=? AND c.day BETWEEN ? AND ?`,week,day),
   bind(`SELECT DISTINCT date(learned_at,'+8 hours') day,item_id id,course,subject_key subject
      FROM art_study_marks WHERE student_id=?1 AND date(learned_at,'+8 hours') BETWEEN ?2 AND ?3`,week,day),
   bind(`SELECT DISTINCT subject,day FROM cockpit_day WHERE student_id=? AND day=? AND day_type<>'study'`,day),
   bind(`SELECT s.subject,a.target_score goal FROM cp_subject s LEFT JOIN user_subject_plans a
       ON a.user_id=s.student_id AND a.subject=s.subject WHERE s.student_id=?`),
   bind(`SELECT item_id id,sequence seq,subject_key subject,day_index day,volume,
     (length(student_test_content)-length(replace(student_test_content,'{{blank}}','')))/length('{{blank}}') blanks
     FROM art_100d_items WHERE subject_key IN (SELECT subject FROM cp_subject WHERE student_id=?1)
     AND item_id IN (SELECT value FROM json_each(?2) UNION SELECT j.value FROM cp_plan_item i,json_each(i.refs) j
       WHERE i.student_id=?1 AND i.day=?3 AND i.step=1 AND i.paused=0 AND j.key<i.suggested)`,
     JSON.stringify(answer.items.filter(t=>t.kind==='card').map(t=>t.id)),day)
 ];
 const [[cfg],lessons,plan,assignments,segments,exams,checks,marks,off,subjects,cards]=(await db.batch(statements)).map(x=>x.results);
 if(!cfg)throw Object.assign(new Error('SCOPE_DENIED'),{status:403});
 const course=expand(plan);
 const recorded=new Set(marks.map(m=>m.day+'|'+(m.course==='100d'?'card:':'drill:')+m.id));
 for(const c of checks){
   const key='review:'+c.id;
   recorded.add(c.day+'|'+key);
   c.minutes=course.find(t=>t.key===key&&t.day===c.day)?.minutes;
 }
 const tracked=course.filter(t=>[1,2,5].includes(t.step)).map(t=>({...t,done:recorded.has(t.day+'|'+t.key)}));
 const active=events.filter(e=>e.day===day&&e.kind==='start');
 const items=answer.items.map(t=>{
   const h=assignments.find(a=>a.key===t.key);
   return {...t,category:h?.late?'debt':t.why==='同题型加练'?'flex':'required',started:active.some(e=>e.item===t.key)};
 });
 const windows=(new Date(day).getUTCDay()||7)===cfg.rest||off.some(s=>s.subject==='math')?[]:parse(cfg.windows);
 const schedule=timeline({day,clock,items,lessons,segments,course,windows,budget:cfg.budget,buffer:Math.max(0,cfg.buffer||0)});
 const breakdown=dayBreakdown(day,items,course,recorded,assignments,segments,exams);
 const aligned=buildAlignedBlocks({day,lessons,breakdown,budget:cfg.budget,restIso:cfg.rest,off});
 const recitation=cards.map(({volume,...card})=>{
   const planned=course.find(c=>c.day===day&&c.key==='card:'+card.id);
   const slots=card.subject==='math'&&cardVolume(card.seq)===volume?Object.entries(MATH_SLOTS)
     .filter(([,rule])=>!rule.blocked&&rule.cards.includes(card.seq))
     .map(([slot,rule])=>({slot,topic:rule.topic})):[];
   return {...card,slots,minutes:planned?.minutes??null,learned:recorded.has(day+'|card:'+card.id)};
 });
 const targets=subjects.map(x=>x.subject==='math'&&stored?{...x,goal:stored.settings.goal}:x);
 const model=project(data,data.settings),phase=model.phases[model.active];
 const mathGoal=targets.find(x=>x.subject==='math')?.goal;
 const cycle=cfg.enrolled&&artCycleAt(cfg.enrolled,day);
 const calendar=cycle?.phase==='round1'?artStudyWeek(cycle.startDate,cycle.week).weeklyDate:null;
 const confirmed=books.some(t=>t.week===week&&t.kind==='weekly');
 const homework=assignments.filter(t=>t.track==='teacher').map(t=>({...t,done:!!t.submitted}));
 const daily=items.filter(t=>t.kind!=='homework');
 const totals=weekStats({day,week,items,assignments,events,rows,recorded,checks:checks.filter(c=>c.subject==='math')});
 const extraDay=Math.max(0,Math.ceil((model.needed-model.available)/Math.max(1,model.studyDays)));
 return {from:week,to:end,goals:{all:cfg.goal,subjects:targets,
    phase:phase?{title:phase.title,from:phase.from,until:phase.until,
      range:mathGoal!=null?phase.range:null,manual:!!stored?.settings.ranges[model.active]}:null,
    measured:data.real?.score??null,mathMinutes:answer.budget,suggest:mathGoal!=null&&extraDay?answer.budget+extraDay:null},
   schedule,alignedBlocks:aligned.blocks,alignedSubjects:aligned.subjectTotals,alignedMeta:aligned.alignedMeta,isRestDay:aligned.isRestDay,lessons,week:totals,breakdown,cards:recitation,
   tracks:{daily:summary(daily),selfStudy:summary(tracked),homework:summary(homework),
      graded:homework.filter(t=>t.graded).length,late:homework.filter(t=>t.late).length},
   assessment:{calendar,number:cycle?.week??null,exams,confirmed}};
}

// Use the same identities and time segments as timeline. One cross-course
// reference contributes exactly once. No completion credit just for elapsed time.
export function dayBreakdown(day,items,course,recorded,assignments,segments,exams){
 const used=new Set(items.map(keyOf)),groups=new Map(),other=new Map();
 for(const c of course){
   if(c.day!==day||used.has(c.key))continue;
   const id=c.subject+'|'+c.step;
   if(!groups.has(id))groups.set(id,{subject:c.subject,step:c.step,rows:[]});
   const done=recorded.has(day+'|'+c.key)||(c.step===4&&exams.some(x=>x.subject===c.subject&&x.day===day&&
     ['graded','submitted','awaiting_review'].includes(x.status)));
   groups.get(id).rows.push({minutes:c.minutes,done});
 }
 for(const s of segments){
   if(s.day!==day||used.has(s.key)||!valid([s.a,s.b]))continue;
   const a=assignments.find(t=>t.key===s.key);
   if(!other.has(s.key))other.set(s.key,{subject:s.subject,minutes:0,done:!!a?.submitted});
   other.get(s.key).minutes+=s.b-s.a;
 }
 const extras=[...groups.values()].flatMap(g=>g.rows).concat([...other.values()]);
 return {focus:summary(items),extra:summary(extras),total:summary([...items,...extras]),
   lines:[...[...groups.values()].map(g=>({subject:g.subject,step:g.step,...summary(g.rows)})),
     ...[...other.values()].map(x=>({subject:x.subject,step:0,...summary([x])}))]};
}
