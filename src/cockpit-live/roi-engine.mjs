// Derived execution lights never replace official question or exam scores.
import {shiftDay} from './weekly-source.mjs';
export const reasons=['盲区丢分','回生丢分','执行损耗','策略损耗'];
export const weekOf=d=>shiftDay(d,-((new Date(d).getUTCDay()+5)%7));
const sum=(a,f)=>a.reduce((s,x)=>s+f(x),0);
export const defaults={failures:2,factor:1.5,delay:2,timed:3,slots:{}};
export function validPolicy(p,slots){
 const num=(x,min,max)=>Number.isFinite(x)&&x>=min&&x<=max;
 return p&&Number.isInteger(p.failures)&&num(p.failures,1,10)&&num(p.factor,1,10)&&p.delay===2&&
   Number.isInteger(p.timed)&&num(p.timed,1,60)&&p.slots&&typeof p.slots==='object'&&!Array.isArray(p.slots)&&
   Object.entries(p.slots).every(([k,r])=>slots.some(s=>s.slotId===k&&s.number!==19)&&r&&num(r.chance,0,1)&&Number.isInteger(r.cost)&&num(r.cost,1,480));
}
export function lightState(events,day,policy,estimate,initial='gray'){
 let color=initial==='green'?'yellow':initial,first='',since='',second=false,clock=false,fail=0,seconds=0,passedAt=0,pending=false;
 const variants=new Set(),tried=new Set();
 for(const e of events){
  if(e.day>day)continue;
  if(e.skeleton){if(color==='gray')color='red';continue;}
  if(!e.submitted)continue;
  seconds+=e.seconds||0;
  tried.add(e.item);
  if(e.ok==null){pending=true;continue;}
  if(!e.ok){
   fail++;color='red';first='';since='';second=false;clock=false;variants.clear();passedAt=0;
   continue;
  }
  fail=0;
  if(!first){first=e.item;since=e.day;color='yellow';continue;}
  if(e.day<shiftDay(since,2))continue;
  if(e.item===first)second=true;
  else {
   if(e.phase==='timed'&&e.seconds>0&&e.seconds<=policy.timed*60&&second&&variants.size>=1&&!variants.has(e.item))clock=true;
   variants.add(e.item);
  }
  if(second&&variants.size>=2&&clock&&!pending){color='green';passedAt=e.ts;}
 }
 const stalled=color==='red'&&(fail>=policy.failures||seconds>estimate*policy.factor*60);
 return {color,first,since,second,clock,fail,seconds,passedAt,pending,stalled,variants:[...variants],tried:[...tried],
  due:since?shiftDay(since,2):null};
}
export function rankRows(slots,actions,policy,weeks,day){
 const last=weeks.filter(w=>w.week===shiftDay(weekOf(day),-7)).at(-1);
 const rows=slots.map(s=>{
  const key=s.slotId;
  const events=actions.filter(e=>e.focus===key);
  const config=policy.slots[key];
  const expected=s.expected??0;
  const cost=config?.cost??(s.tier===1?(s.number<=8?12:s.number<=11?24:s.number<=14?18:35):s.tier===2?30:45);
  const state=lightState(events.filter(e=>e.kind==='start'),day,policy,cost,s.light);
  const chance=config?.chance??(state.color==='yellow'?.85:state.color==='red'?.55:s.tier===1?.7:s.tier===2?.45:.25);
  const manual=events.filter(e=>['lower','hold','resume'].includes(e.kind)).at(-1);
  const hold=manual?.kind==='hold'&&day<shiftDay(manual.day,7);
  const lower=manual?.kind==='lower';
  const exam=last?.items.find(x=>x.slotId===key);
  const loss=exam&&exam.earned<exam.full&&(!state.passedAt||state.passedAt<=last.confirmed);
  const recover=loss&&(exam.yellow>0||['回生丢分','执行损耗'].includes(exam.reason));
  const recurrence=loss&&exam.reason==='回生丢分';
  const blind=!!loss&&exam.reason==='盲区丢分';
  const pushed=events.findLast(e=>e.kind==='push'&&!events.some(a=>a.kind==='start'&&a.ts>=e.ts&&a.item===e.item&&a.submitted));
  const due=state.color==='yellow'&&(!state.due||day>=state.due);
  const staffed=events.some(e=>e.kind==='taught'&&e.day===day);
  if(manual&&['lower','hold'].includes(manual.kind))state.stalled=false;
  const missing=s.questions.length<2;
  const blocked=s.number===19||s.blocked;
  const stable=state.color==='green'&&!loss;
  const skip=blocked||hold||stable||s.mode==='skip'&&!lower&&!pushed;
  const wait=state.color==='yellow'&&!due&&!pushed&&!recover;
  const rank=+(Math.max(0,s.points-expected)*chance/cost).toFixed(4);
  const tier=skip?9:missing?8:wait?7:due?0:pushed?1:recover?2:lower?3:staffed?4:s.mode==='must'?5:6;
  const why=blocked?'未审核 · 禁推':hold?'已挂起至 '+shiftDay(manual.day,7):stable?'已稳拿，停止基础新练':missing?'题量待补·自动顺延':
    wait?'等待 '+state.due+' 混编复测':due?'黄灯跨日复测':pushed?'老师指定验收':lower?'降档保底':loss?exam.reason:staffed?'老师已讲，安排复测':skip?'战略暂缓':'按单位时间提分排序';
  return {...s,key,expected,rank,cost,chance,state,missing,blocked,hold,lower,skip,wait,due,pushed:pushed?.item,
    recover,recurrence,blind,tier,why};
 });
 return rows.sort((a,b)=>a.tier-b.tier||b.rank-a.rank||a.number-b.number||a.part-b.part);
}
export function planDay({day,budget,rows,obligations,actions,policy,paused}){
 const items=[],used=new Set(),forward=[];
 let minutes=0;
 function add(item,required=false){
   if(!item||used.has(item.key)||!required&&minutes>=budget)return false;
   if(!required&&minutes+item.minutes>budget){
     if(budget-minutes<2)return false;
     item={...item,minutes:budget-minutes};
   }
   used.add(item.key);items.push(item);minutes+=item.minutes;return true;
 }
 for(const o of obligations)if(o.kind==='homework')add(o,true);
 for(const r of rows)if(r.missing||r.blocked)forward.push(r.key);
 const history=actions.filter(a=>a.kind==='start'&&a.day===day);
 function offer(r,q,phase,why,amount=3,required=false){
  if(!q)return false;
  const card=q.kind==='card';
  return add({...q,focus:r.key,slot:r.key,points:r.points,topic:r.topic,why,phase,color:r.state.color,minutes:amount,
    done:card?q.read:!!history.find(a=>a.item===q.key&&a.focus===r.key&&a.submitted)},required);
 }
 // Keep completed work visible for the day. Its minutes are credited only once.
 for(const a of history.filter(a=>a.submitted||a.skeleton)){
   const r=rows.find(r=>r.key===a.focus&&!r.blocked);
   if(!r)continue;
   const q=[...r.cards,...r.questions].find(q=>q.key===a.item);
   if(q&&(a.submitted||q.read))offer(r,q,a.phase,'今日已练',a.minutes,true);
 }
 for(const o of obligations)if(o.kind!=='homework')add(o,true);
 const available=rows.filter(r=>!paused&&!r.skip&&!r.wait&&!r.missing&&!r.state.pending);
 function nextQuestion(r){
   const pool=r.questions,st=r.state;
   const picked=pool.find(q=>q.key===r.pushed&&!used.has(q.key));
   const fresh=pool.find(q=>!used.has(q.key)&&!st.tried.includes(q.key));
   const original=pool.find(q=>q.key===st.first);
   if(r.due&&st.first&&!st.second)return [original,'retest'];
   if(r.due&&st.second)return [picked||fresh,st.variants.length?'timed':'retest'];
   return [picked||fresh||pool.find(q=>!used.has(q.key)),r.recover?'retest':'copy'];
 }
 for(const r of available){
   if(minutes>=budget)break;
   const [q,stage]=nextQuestion(r);
   if(!q||used.has(q.key)){
     if(!q&&!forward.includes(r.key))forward.push(r.key);
     continue;
   }
   const card=r.cards.find(c=>!c.read&&!used.has(c.key));
   if(r.lower&&!r.pushed){
     const core=card||r.cards[0];
     if(core)offer(r,core,'skeleton','降档保底 · 只看核心公式和前两步',2);
     else if(!forward.includes(r.key))forward.push(r.key);
     continue;
   }
   if(!r.due&&!r.pushed&&!r.recover&&card&&budget-minutes>=5)offer(r,card,'skeleton','先看关联卡片',2);
   offer(r,q,stage,r.why,stage==='timed'?policy.timed:3);
   if(r.recurrence&&stage!=='timed')offer(r,r.questions.find(v=>!used.has(v.key)&&!r.state.tried.includes(v.key)),'retest','回生丢分 · 加密混编复测');
 }
 // Additional distinct same-type items only. Never substitute another module.
 for(let i=0;i<80&&minutes<budget;i++){
  let changed=false;
  for(const r of available){
    if(r.due||r.lower)continue;
    const q=r.questions.find(q=>!used.has(q.key)&&!r.state.tried.includes(q.key));
    if(offer(r,q,'copy','同题型加练'))changed=true;
  }
  if(!changed)break;
 }
 if(minutes===budget-1&&items.length){
   const tail=items.findLast(t=>!t.done&&t.phase!=='timed'&&t.kind!=='homework');
   if(tail){tail.minutes++;tail.why+=' · 含 1 分钟核对';minutes++;}
 }
 // A shortage can be covered with unlearned formula cards from eligible
 // modules, but never by a different or unaudited exam question.
 if(!paused&&minutes<budget){
   for(const r of rows){
     if(r.skip||r.wait||r.blocked||r.missing||r.hold||r.state.color==='green'||r.lower)continue;
     for(const c of r.cards){
       if(minutes>=budget)break;
       if(!c.read)offer(r,c,'skeleton','原课公式补位 · 不计同题型得分',2);
     }
   }
 }
 const keys=new Set(items.map(i=>i.focus));
 const queues={today:[],next:[],skip:[]};
 for(const r of rows){
  const {questions,cards,...view}=r;
  view.stock=questions.length;
  queues[r.skip||r.missing?'skip':keys.has(r.key)?'today':'next'].push(view);
 }
 return {items,minutes,budget,forward,queues,completed:items.filter(i=>i.done).length,
   credited:sum(items.filter(i=>i.done),i=>i.minutes)};
}
export function ledger(slots,scores,causes={},prior=null){
 if(!scores||Array.isArray(scores)||Object.keys(scores).length!==slots.length)throw new Error('INVALID_PAPER');
 const items=slots.map(s=>{
   const k=s.slotId,full=s.points,earned=scores[k],color=s.state.color;
   if(!Number.isFinite(earned)||earned<0||earned>full||!Number.isInteger(earned*2))throw new Error('INVALID_SCORE');
   const previous=prior?.items.find(x=>x.slotId===k);
   const loss=earned<full;
   const initial=previous?.earned===full||color==='green'?'回生丢分':color==='yellow'?'执行损耗':'盲区丢分';
   const reason=loss?(causes[k]||initial):'';
   if(loss&&!reasons.includes(reason))throw new Error('INVALID_REASON');
   const green=color==='green'?earned:0;
   const yellow=(color==='green'||color==='yellow'?full:earned)-green;
   return {slotId:k,topic:s.topic,full,earned,color,green,yellow,red:full-green-yellow,reason};
 }).sort((a,b)=>a.slotId.localeCompare(b.slotId,'en',{numeric:true}));
 const totals=Object.fromEntries(['green','yellow','red','earned'].map(k=>[k,sum(items,x=>x[k])]));
 return {...totals,items};
}
export function compareWeek(current,previous){
 if(!current||!previous)return null;
 const delta=Object.fromEntries(['green','yellow','red','earned'].map(k=>[k,current[k]-previous[k]]));
 const old=k=>previous.items.find(x=>x.slotId===k);
 return {...delta,newGreen:current.items.filter(i=>i.color==='green'&&old(i.slotId)?.color!=='green').length,
   cleared:current.items.filter(i=>old(i.slotId)?.color==='red'&&i.color!=='red'&&i.color!=='gray').length,
   relapse:current.items.filter(i=>i.reason==='回生丢分').length};
}
