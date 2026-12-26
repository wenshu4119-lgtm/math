// Pure planning arithmetic. It never emits marks, exam results or evidence.
const DAY=86400000;
const date=(day,n)=>new Date(Date.parse(day)+n*DAY).toISOString().slice(0,10);
const between=(a,b)=>Math.round((Date.parse(b)-Date.parse(a))/DAY);
const sum=(xs,f)=>xs.reduce((n,x)=>n+f(x),0);
export const titles=['摸底与地基扫盲','一轮主干拿稳分','二轮专项抢分与消灯','三轮限时模考稳盘冲刺'];
export function periods(start,firstEnd,exam){
  // Half-open intervals, so the exam itself and boundary days never count twice.
  const n=Math.max(0,between(start,exam));
  const first=Math.min(n,Math.max(0,between(start,firstEnd)+1));
  const end1=Math.min(14,Math.ceil(first/2));
  const end3=n-Math.min(21,Math.floor((n-first)/2));
  const cuts=[0,end1,first,end3,n];
  return titles.map((title,i)=>({title,from:date(start,cuts[i]),until:date(start,cuts[i+1]-1),days:cuts[i+1]-cuts[i]}));
}
export const defaultMode=(s,opts={})=>s.number===19||opts.roi&&opts.goal<=75&&opts.zeroBase&&!(opts.baseline>0)&&
  ['7','10','14','18(2)'].includes(s.slotId)?'skip':s.tier===1?'must':s.tier===2?'push':'skip';
export function buckets(slots,settings){
  const rows=slots.map(s=>({...s,mode:s.number===19?'skip':settings.modes[s.slotId]||defaultMode(s,settings)}));
  const order=(a,b)=>Number(b.light==='green')-Number(a.light==='green')||a.number-b.number||a.part-b.part;
  const must=rows.filter(s=>s.mode==='must').sort(order),push=rows.filter(s=>s.mode==='push').sort(order);
  const pool=[...must,...push];
  return {must,push,pool,skip:rows.filter(s=>s.mode==='skip')};
}
export function phasePool(groups,i){
  const {pool,must,push}=groups;
  if(i===0)return must.filter(s=>s.section!=='written');
  if(i===1)return must;
  if(i===2)return [...push,...must.filter(s=>s.light!=='green')];
  return pool;
}
export function takeScore(slots,goal){
  let left=goal;
  const picked=[];
  for(const row of slots){
    if(left<=0)break;
    picked.push({...row,take:Math.min(left,row.points)});
    left-=row.points;
  }
  return {picked,short:Math.max(0,left)};
}
export function currentPhase(ranges,today){
  return ranges.findIndex(p=>p.days>0&&p.from<=today&&today<=p.until);
}
export function project(data,opts){
  const {today,exam,firstEnd,slots,calendar,real}=data;
  const baseline=opts.baseline??real?.score??0;
  const groups=buckets(slots,opts);
  const points=s=>s.points;
  const cap=sum(groups.pool,points);
  const stable=sum(groups.must,points);
  const proven=sum(groups.pool.filter(s=>s.light==='green'&&s.source==='practice'&&s.expected===s.points),points);
  const base=Math.max(baseline,proven);
  const ranges=periods(opts.anchor,firstEnd,exam);
  const active=currentPhase(ranges,today);
  let solo=0,studyDays=0,lessons=0;
  for(const day of calendar){
    lessons+=day.lesson;
    if(day.off||day.restIndex<opts.rest||!day.free)continue;
    studyDays++;
    solo+=Math.min(opts.minutes,day.free);
  }
  const available=lessons+solo;
  const target=opts.goal;
  const needed=Math.ceil(Math.max(0,target-base)*opts.rate)+data.mock;
  const possible=Math.max(0,available-data.mock)/opts.rate;
  const score=(limit,eff)=>Math.min(limit,Math.floor(base+possible*eff));
  const floor=score(stable,0.8);
  const low=score(cap,0.9),high=score(cap,1);
  const aim=Math.max(baseline,target);
  const levels=[[.1,.2],[.55,.75],[.8,.95],[.9,1]];
  let last=base;
  const phases=ranges.map((p,i)=>{
    const goals=levels[i].map(f=>Math.round(baseline+f*(aim-baseline)));
    if(i===3)goals[1]=Math.max(goals[1],high);
    const focus=phasePool(groups,i);
    const range=opts.ranges[i]??goals;
    const end=i===3?Math.max(target,last):Math.max(last,Math.min(target,range[1]));
    const required=((end-last)*opts.rate+(i===3?data.mock:0))/60;
    last=end;
    return {...p,focus,range,required,auto:goals,
      hours:sum(calendar.filter(d=>d.date>=p.from&&d.date<=p.until),d=>d.lesson+(d.off||d.restIndex<opts.rest?0:Math.min(opts.minutes,d.free)))/60};
  });
  return {groups,phases,active,baseline,base,proven,target,cap,stable,floor,low,high,solo,lessons,studyDays,available,needed,
    expected:active<0?null:Math.round(sum(phases[active].range,n=>n)/2),
    focus:active<0?[]:phases[active].focus.map(s=>s.slotId)};
}
