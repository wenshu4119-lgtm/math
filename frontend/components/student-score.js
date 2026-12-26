import {station as step,workbenches,overview,benchHead,taskMeta} from './student-benches.js';
import {renderAllSubjectHome,mountEnglishCockpit} from './student-home-en.js';
// This module is loaded only by the authenticated student branch of mountROI.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>esc(String(s||'').replace(/按单位时间提分排序/g,'本阶段优先靶点').replace(/AI\s*批改|迁移|建表|D1|R2|403|409|ROI|候选池|熔断|防剧透|user_en_radiation_pool|art_100d_items/gi,''));
const num=x=>Number.isFinite(x)&&x>=0;
const count=(xs,k)=>xs.reduce((n,x)=>n+x[k],0);
const pct=(a,b)=>num(a)&&b>0?Math.min(100,100*a/b):0;
const tones=['gray','red','yellow','green'];
const dot=c=>'<i class="sc-dot sc-'+(tones.includes(c)?c:'gray')+'"></i>';
const chars=['记','练','过','补','验'];
const names=['背诵过关','基础训练','考点过关','错题复盘','周考验收'];
const hints=['先学再闭卷','同题型训练','跨日复测','同类题连过 · 失分四归因','大考一票否决'];
const reasons=['盲区丢分','回生丢分','执行损耗','策略损耗'];
const presets=['按灯走，不慌','一分一分抢回来','今天清完红灯就收工','先拿稳，再攻坚'];
const session=()=>window.MingshiV2Api?.getSessionAuth?.();
const slotName=t=>t.slot?'第 '+esc(t.slot)+' 题 · '+clean(t.topic||'数学'):'';
const title=t=>t.kind==='bank'&&t.slot?slotName(t)+' · '+(t.phase==='timed'?'限时验收':t.phase==='retest'?'跨日复测':'同题型练习'):clean(t.title);
function action(t,hero=false){
  if(!t)return '<button data-five="read">继续学卡片 →</button>';
  const info=hero?'class="sc-main"':'';
  if(t.kind==='homework')return `<a ${info} href="/student/cockpit?special=1&amp;homework=${encodeURIComponent(t.id)}">${t.done?'查看提交':t.color==='red'?hero?'开始清前债 →':'去清前债':'去作答'}</a>`;
  if(t.done)return '<span class="sc-done">已完成</span>';
  return `<button ${info} data-roi="do" data-item="${esc(t.key)}" data-focus="${esc(t.focus)}">${hero?'开始攻克 →':t.kind==='card'?'看卡片':step(t)===2?'去复测':'去练习'}</button>`;
}
const subject=k=>({cn:'语文',en:'英语',math:'数学',geo:'地理',hist:'历史',politics:'政治',phys:'物理',chem:'化学',bio:'生物','*':'全科'}[k]||'课程');
const md=day=>day?Number(day.slice(5,7))+'月'+Number(day.slice(8))+'日':'待安排';
const hm=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const interval=([a,b])=>hm(a)+'–'+hm(b);
const fmt=xs=>xs.map(interval).join('、');
const progress=v=>v.count?'已完成 '+v.completed+' / '+v.count+' 项 · '+v.credited+' / '+v.minutes+' 分钟'+(v.minutes?'（'+Math.floor(100*v.credited/v.minutes)+'%）':''):'暂无记录';
const category={debt:'逾期前债',required:'今日必完',flex:'本周弹性'};
const fromSlot=t=>t.slot?'第 '+esc(t.slot)+' 题 · '+clean(t.topic||'数学'):'数学作业';
function homeworkLabel(t){
  const qty=String(t.title||'').match(/·\s*(\d+)\s*题\s*$/)?.[1];
  return fromSlot(t)+(qty?' · '+qty+' 题':'');
}
function slotLine(slot,done){
  if(!slot)return '';
  const label={fixed:'已排时段',course:'课程计划',suggested:'推荐排程'}[slot.type];
  const time=slot.times.length?label+' '+fmt(slot.times):done?'已完成':'可用时段不足';
  return '<small class="lw-item '+(slot.category==='debt'?'lw-warn':'')+'">'+category[slot.category]+' · '+time+
    (slot.remaining?' · 还需另排 '+slot.remaining+' 分钟':'')+'</small>';
}
function goals(d,all,advice){
  const {goals:g,schedule:s}=d.loop,phase=g.phase;
  const goal=g.subjects.find(x=>x.subject==='math')?.goal;
  const total=num(g.all)?g.all:all.target;
  const fullyKnown=g.subjects.length&&g.subjects.every(t=>num(t.goal));
  const combined=fullyKnown?count(g.subjects,'goal'):null;
  const diff=num(total)&&num(all.expected)?Math.max(0,Math.round((total-all.expected)*100)/100):null;
  return `<div class="lw-goals">
   <b>高考目标 ${num(total)?total+' 分':'待设置'}</b>
   <span>${num(diff)?'全科预估还差 '+diff+' 分':'全科预估待定级'}</span>
   <p>${g.subjects.map(t=>subject(t.subject)+' '+(num(t.goal)?t.goal+' 分':'待设置')).join('　')}</p>
   ${advice?'<p>'+esc(advice.note)+'</p>':fullyKnown&&num(total)&&combined!==total?'<p>各科目标合计 '+combined+' 分，与全科目标不同，请和规划老师核对。</p>':''}
   ${phase?`<p>当前阶段 · ${clean(phase.title)}（${phase.from} 至 ${phase.until}）</p><p>数学${phase.manual?'阶段目标':'建议区间'} ${phase.range?phase.range.join('–')+' 分':'待设置'}${num(goal)?' · 距数学目标还需稳拿 '+Math.max(0,goal-d.metrics.stable)+' 分':''}</p>`:'<p>阶段安排待确认</p>'}
   <p>${num(g.measured)?'数学最近一次正式测评 '+g.measured+' 分':'数学尚无已核验的正式摸底分'} · 靶点计划 ${g.mathMinutes} 分钟${g.suggest?' · 按剩余学时建议每天 '+g.suggest+' 分钟（仅供参考）':''}</p>
   <p>全科课程建议 ${s.courseMinutes} 分钟，今日数学靶点 ${d.minutes} 分钟，其中 ${s.shared} 分钟与课程相同，合计时只算一次。其他已排作业也占用预算。</p>
   <button data-five="exam">进入全脱产摸底卷 →</button></div>`;
}
function targetBar(d,all,advice){
 const {schedule:s,goals:g}=d.loop;
 const use=num(s.budget)?'今日已排 '+s.planned+' / '+s.budget+' 分钟':'今日已排 '+s.planned+' 分钟 · 预算待设置';
 const left=s.available==null?'':s.available<0?'超预算 '+(-s.available)+' 分钟':'预算余量 '+s.available+' 分钟';
 const ph=g.phase;
 return `<details class="lw-budget"><summary><span class="lw-phase">${ph?clean(ph.title)+(ph.range?' · 数学'+(ph.manual?'目标':'建议')+' '+ph.range.join('–')+' 分':''):'阶段目标待确认'}</span>
 <span class="lw-budget-use ${s.available<0?'lw-warn':''}">${use} · ${left}<i style="--pct:${pct(s.planned,s.budget)}%"></i></span>
 <b>目标与预算 ▾</b></summary><div data-goals>${goals(d,all,advice)}</div></details>`;
}
const examState=s=>({active:'进行中',submitted:'已提交',awaiting_review:'待核分',graded:'已核分',abandoned:'未交卷',open:'已开放',scheduled:'待开启'}[s]||'待确认');
function examLabel(d){
 const a=d.loop.assessment;
 const math=a.exams.find(x=>x.subject==='math'&&x.status!=='abandoned');
 const date=math?.day||a.calendar;
 if(a.confirmed)return '数学周考已确认';
 if(!date)return '待老师安排周考';
 return md(date)+' · '+(math?examState(math.status):date>d.day?'待开启':'待参加');
}
function weekDetails(d){
 const {week:w,from,to,tracks:t,assessment:a}=d.loop;
 const state={new:'未开始',working:'进行中',late:'逾期',done:'已完成',passed:'已达标'};
 return `<div class="lw-detail">
   <h3>${md(from)} – ${md(to)} · 本周靶点</h3>
   <p>按今日靶点、已发布作业和本周留存的计划与练习统计。没有记录的往日清单不倒推；完成按已交或已学计，过关另看复测。</p>
   ${w.targets.map(t=>`<div class="lw-line"><b>${subject(t.subject)} · ${t.slot?slotName(t):t.kind==='review'?'错题复盘':t.kind==='homework'?'课堂作业':'专项训练'}</b>
     <span>${t.completed} / ${t.count} 项 · ${t.credited} / ${t.minutes} 分钟</span><em class="${t.state==='late'?'lw-warn':''}">${t.flex?'本周弹性 · ':''}${state[t.state]}</em></div>`).join('')||'<p>本周暂无已安排的靶点。</p>'}
   <h3>分开看进度</h3><p>今日自主任务 · ${progress(t.daily)}</p>
   <p>本周课堂作业 · ${progress(t.homework)} · 已批 ${t.graded} 项 · 逾期 ${t.late} 项</p>
   <p>原课程已排阅读与复测 · ${progress(t.selfStudy)}。与靶点可能重复，不叠加。分钟按任务预计时长折算。</p>
   <p>正式周考 · ${a.number?'第 '+a.number+' 周 · ':''}${examLabel(d)}</p>
   ${a.exams.map(x=>'<p>'+subject(x.subject)+' · '+md(x.day)+' · '+examState(x.status)+'</p>').join('')}
   <button data-five="art-weekly">进入本周周考</button> <button data-five="scope">本周范围</button> <button data-five="history">历次周考记录</button>
 </div>`;
}
const lessonState=l=>l.status==='cancelled'?'已取消':l.status==='completed'?'已完成':
  ({fixed:'固定课',reserved:'预约课',edit:'已调课',move:'已调课',adjust:'已调整',cover:'代课',replace:'已调整',reschedule:'已调课',transfer:'已换师'}[l.action]||
    ({extra:'加课',makeup:'补课'}[l.kind]||'已排课'));
function timetable(d){
 const {schedule:s,lessons}=d.loop;
 const today=lessons.filter(l=>l.day===d.day);
 const rows=today.map(l=>({...l,label:subject(l.subject)+' · '+clean(l.teacher||'老师待定'),tag:lessonState(l),type:l.status==='cancelled'?'cancelled':'lesson'}));
 for(const t of s.other)rows.push({...t,label:subject(t.subject)+' · '+(t.type==='teacher'?'已排任务':['','背诵','练习','考点','周考','复盘'][t.step]),tag:t.type==='teacher'?'固定时段':'课程计划'});
 for(const [i,slot] of s.slots.entries()){
   const t=d.items[i];if(!t)continue;
   for(const [a,b] of slot.times)rows.push({a,b,label:t.kind==='homework'?homeworkLabel(t):title(t),
     tag:({fixed:'作业时段',course:'课程计划',suggested:'推荐排程'})[slot.type],type:slot.type});
 }
 return `<div class="lw-detail">
   <h3>${md(d.day)} · 北京时间</h3>
   ${today.some(l=>l.status!=='cancelled')?'':'<p>今日暂无面授课排期。如有正课，请联系老师录入课表。</p>'}
   <p>推荐排程仅供参考，已避开正课及休息时间。课程计划和作业时段按原记录显示。${s.deferred?'今天还需另排 '+s.deferred+' 分钟，建议和老师调整。':''}</p>
   ${rows.sort((a,b)=>a.a-b.a||a.b-b.b).map(t=>`<div class="lw-line lw-${t.type}"><time>${interval([t.a,t.b])}</time><b>${t.label}</b><em>${t.tag}</em></div>`).join('')||'<p>暂无可排时段。</p>'}
   <h3>本周面授 · ${lessons.filter(l=>l.status!=='cancelled').length} 节</h3>
   ${lessons.map(l=>`<div class="lw-line lw-${l.status==='cancelled'?'cancelled':'class'}"><time>${md(l.day)}　${interval([l.a,l.b])}</time><b>${subject(l.subject)} · ${clean(l.teacher||'老师待定')}</b><em>${lessonState(l)}</em></div>`).join('')||'<p>待录排课</p>'}
 </div>`;
}
function loopStrip(d){
 const {week,lessons,tracks}=d.loop;
 const today=lessons.filter(l=>l.day===d.day&&l.status!=='cancelled');
 return `<div class="lw-wire">
   <details><summary><b>本周靶点与验收 ▾</b><span>本周${progress(week)}</span>
      <span>周考 · ${examLabel(d)}</span></summary>${weekDetails(d)}</details>
   <details class="lw-agenda"><summary><b>今日日程 ▾</b><span>${today.length?today.map(t=>interval([t.a,t.b])+' '+subject(t.subject)).join('　'):'今日暂无面授课排期'}</span>
      <span>${tracks.late?'待清前债 '+tracks.late+' 项 · ':''}查看本周课表</span></summary>${timetable(d)}</details>
 </div>`;
}
function lines(list,d){
  const byKey=new Map((d.loop?.schedule.slots||[]).map(s=>[s.key,s]));
  const groups=[];
  for(const it of list){
    const last=groups.at(-1)?.at(-1);
    const same=it.kind==='review'&&last?.kind===it.kind&&it.day===last.day&&it.seq===last.seq+1&&
      it.title.split(' · ').slice(1).join()===last.title.split(' · ').slice(1).join();
    if(same)groups.at(-1).push(it);else groups.push([it]);
  }
  function one(t){
    const why=t.other?'同模块巩固，不计卷面':t.reason||t.why;
    return `<div class="sc-row">${dot(t.color)}<div><strong>${t.kind==='homework'?homeworkLabel(t):title(t)}</strong>
      <small>${t.kind==='card'&&t.slot?slotName(t)+' · ':''}${clean(why)}${t.done?' · 已完成':''}</small>${taskMeta(t,d)}${slotLine(byKey.get(t.key),t.done)}</div>
      <span>${t.minutes} 分钟</span>${action(t)}</div>`;
  }
  return groups.map(group=>{
    const t=group[0];if(group.length===1)return one(t);
    const name=t.title.split(' · ').at(-1);
    return `<details class="sc-pack"><summary class="sc-row">${dot(group.find(x=>!x.done)?.color||t.color)}
      <div><strong>Day ${t.day} 第 ${t.seq}～${group.at(-1).seq} 题 · ${clean(name)}</strong><small>今日必完 · 已完成 ${group.filter(x=>x.done).length} / ${group.length} 题 · 展开看时段</small></div>
      <span>${count(group,'minutes')} 分钟</span><b>展开 ${group.length} 题</b></summary>${group.map(one).join('')}</details>`;
  }).join('');
}
function stats(){
  const store=window.MingshiV2Store;
  const summary=store?.getStageOverviewStats?.(store.getState().stage,'all');
  if(!summary||!tones.every(k=>num(summary[k]))||!num(summary.lockedGray))return null;
  const total=tones.reduce((n,k)=>n+summary[k],0);
  return total>0?{...summary,total}:null;
}
function estimate(total){
  const complete=total?.subjects>0&&total.subjects===total.coveredSubjects&&num(total.expected);
  return {expected:complete?total.expected:null,target:num(total?.target)?total.target:null};
}
const whole=a=>num(a.expected)?'全科预估 '+a.expected+(a.target?' / '+a.target:'')+' 分':a.target?'全科目标 '+a.target+' 分 · 待测评':'全科目标待设置';
const days=()=>Math.max(0,Math.round((Date.UTC(2027,5,7)-Date.parse(new Date(Date.now()+28800000).toISOString().slice(0,10)))/86400000));
function strip(d,s,all){
 const m=d.metrics,l=d.score.ledger,goal=d.loop?d.loop.goals.subjects.find(t=>t.subject==='math')?.goal:m.goal;
 const bar=l?[l.stable,l.unsteady,l.remaining]:null;
 return `<div class="sc-meters"><div><b>T-${days()} 天</b><small>距 2027 高考</small><small>2027-06-07</small></div>
  <div class="sc-math"><span>数学稳拿 <b>${num(m.stable)?m.stable:'—'}</b>${num(goal)?' / '+goal:''} 分</span>
  ${bar?`<div class="sc-mini">${bar.map(n=>'<i style="flex:'+n+'"></i>').join('')}</div><small>卷面 ${l.full} 分 · 未稳 ${l.unsteady} 分 · 待开发 ${l.remaining} 分</small>`:
  '<button class="lw-level" data-five="exam">先做定级 / 首测 →</button>'}
  <small data-sc-total>${whole(all)}</small></div>
  <div class="sc-lights">${s?`<span>已消灯 <b>${s.green}</b> / ${s.total}</span>
    <small>${tones.map((c,i)=>dot(c)+'灰红黄绿'[i]+' '+s[c]).join('　')}</small><small>战略暂缓 ${s.lockedGray} 关</small>`:'考点灯盘 · 同步中'}</div>
  <div class="sc-tools"><button data-sc="map">灯盘星图 ↗</button><button data-sc="flag">战旗 ✎</button></div></div>`;
}
function launch(d,advice){
  const first=d.items.find(t=>!t.done);
  const overdue=first?.kind==='homework'&&first.color==='red';
  const subtitle=first?(first.other?'仅同模块巩固，不计入正式卷面得分':first.reason||first.why):'可以继续复习或提前学';
  return `<section class="sc-hero">
    <svg viewBox="0 0 110 104" aria-hidden="true"><circle cx="49" cy="56" r="46" fill="none" stroke="#8da9ce" stroke-dasharray="2 5"/>
      <circle cx="49" cy="56" r="36" fill="#e3f1ff" stroke="#245583" stroke-width="7"/><circle cx="49" cy="56" r="21" fill="white" stroke="#265986" stroke-width="6"/>
      <circle cx="49" cy="56" r="9" fill="#ef735a"/><path d="M49 56L95 13" stroke="#142b51" stroke-width="4"/><path d="M78 29l3-14L99 2l-3 13 13-1-17 15Z" fill="#2080b8"/></svg>
    <div><strong>${advice?'原排任务 · 下一项':'本阶段最提分落点'}</strong>${overdue?'<em>逾期作业 · 优先清前债</em>':''}
      <h2>${first?(overdue?'先清：':'')+(first.kind==='homework'?homeworkLabel(first):title(first)):d.paused?'本科新练暂时暂停':d.items.length?'今日清单已完成':'今天暂无指定任务'}</h2>
      <p>${first?'约 '+first.minutes+' 分钟 · ':''}${clean(subtitle)}</p></div>${action(first,true)}</section>`;
}
function flightPlan(d,selected){
  const list=selected<0?d.items:d.items.filter(t=>step(t)===selected);
  return `<div class="sc-path">${names.map((label,i)=>{
    const group=d.items.filter(t=>step(t)===i);
    return `<button aria-pressed="${selected===i}" data-sc="filter" data-step="${i}" class="${i===3&&group.some(t=>!t.done&&t.color==='red')?'sc-alert':''}"><b>${chars[i]}</b>
      <strong>${label}</strong><span>${group.length} 项 <i>·</i> ${count(group,'minutes')} 分钟</span><small>${hints[i]}</small></button>`;
  }).join('<span>→</span>')}</div>
  <div class="sc-loop">大考一票否决 → 红灯二次靶向消灯<svg viewBox="0 0 200 23" preserveAspectRatio="none" fill="none" stroke="#ad564d"><path stroke-dasharray="4 3" d="M190 0 Q190 17 172 17H28 Q10 17 10 2"/><path d="M4 8l6-6 6 6"/></svg></div>
  <section class="sc-tasks"><header><h2>${selected<0?'今日靶点':chars[selected]+' · '+names[selected]}</h2><button data-sc="filter" data-step="-1">全部</button><span>${list.length?progress({count:list.length,minutes:count(list,'minutes'),completed:list.filter(t=>t.done).length,credited:count(list.filter(t=>t.done),'minutes')}):'自主学习'}</span></header>
  ${benchHead(selected,d,list)}${lines(list,d)}
  ${selected<0?'':'<div data-workbench role="region" aria-label="'+names[selected]+'工作台"><p>正在读取本人记录…</p></div>'}
  <footer><span>今日数学靶点 ${d.minutes} 分钟 · ${d.minutes>d.credited?'还需 '+(d.minutes-d.credited)+' 分钟':'今日清单已完成'}${d.loop?.schedule.deferred?' · 还需另排 '+d.loop.schedule.deferred+' 分钟':''}</span><button data-roi="refresh">刷新</button></footer></section>
  <div class="sc-more">
   <a href="/student?view=handouts">学习资料 · 183 讲（含学生版/解析共 366 份）</a><a href="/knowledge">知识库</a>
   <button data-sc="more">全部课程与日历 ⌄</button></div>
  <details class="sc-reasons"><summary>失分四归因 · 盲区 / 回生 / 执行损耗 / 策略损耗</summary>
    ${reasons.map(r=>'<p>'+r+' · '+(d.score.slots.filter(s=>s.weekly?.reason===r).map(slotName).join('、')||'暂无已确认记录')+'</p>').join('')}</details>`;
}
function studentMap(){
  const store=window.MingshiV2Store,s=stats();
  if(!s)return '<p>考点同步中，请稍后查看。</p>';
  const sections=new Map();
  store.getAllNodesForStage(store.getState().stage,'all').forEach((p,sortOrder)=>{
    const item=store.getNodeLightInfo(p.nodeId,{...p,sortOrder});
    if(item.lockedGray)return;
    const section=p.subjectName||p.subjectLabel||p.subjectKey||'考点';
    if(!sections.has(section))sections.set(section,[]);
    sections.get(section).push('<i title="'+clean(p.title||p.name||p.nodeTitle||section)+'" class="sc-'+item.light+'"></i>');
  });
  return '<p>已消灯 '+s.green+' / '+s.total+' · 另战略暂缓 '+s.lockedGray+' 关</p><p>灰 未开始　红 低于 80%　黄 80% 至不足 90%　绿 90% 起</p>'+
    [...sections].map(([name,marks])=>'<h3>'+clean(({math:'数学',cn:'语文',hist:'历史',en:'英语',geo:'地理',politics:'政治'})[name]||name)+' · '+marks.length+' 关</h3><div class="sc-map">'+marks.join('')+'</div>').join('');
}
function poster(canvas,hidden,name,flag,m,s,all,event){
  const ctx=canvas.getContext('2d');
  const text=(v,y,size,c='#edf7ff')=>{ctx.fillStyle=c;ctx.font='bold '+size+'px system-ui,sans-serif';ctx.textAlign='center';ctx.fillText(v,540,y,890)};
  const bg=ctx.createRadialGradient(540,500,25,540,680,1330);
  bg.addColorStop(0,'#224761');bg.addColorStop(1,'#060e1d');ctx.fillStyle=bg;ctx.fillRect(0,0,1080,1920);
  for(let i=0;i<470;i++){ctx.fillStyle='#9bd6ff60';ctx.fillRect(i*133%1080,i*i*23%1920,3,3)}
  ctx.strokeStyle='#7493ac';ctx.lineWidth=2;ctx.strokeRect(54,54,972,1812);
  text('考点消灯 · 艺考生文化课',174,42);text('消灯战绩卡',275,56);
  for(let j=1;j<5;j++){ctx.beginPath();ctx.ellipse(540,522,78*j,110-j*9,-.22,0,Math.PI*2);ctx.stroke()}
  const amber=event?.pending;
  text(amber?'待':'✓',569,139,amber?'#ffcf70':'#6ef2c3');
  text(event?.headline||'今日学习战绩',819,100,amber?'#ffcf70':'#6ef2c3');
  text(event?('第 '+event.slot+' 题 · '+event.topic):m.day,926,42);
  ctx.fillStyle='#ffffff0f';ctx.fillRect(110,998,860,342);
  text(s?'已消灯 '+s.green+' / '+s.total:'灯盘同步中',1095,47);
  if(hidden){
    text('今日完成 '+m.completed+' 项 · '+m.credited+' 分钟',1192,42,'#a2eaff');
    text('总分与姓名已隐藏',1281,30,'#b6cfe1');
  }else{
    text(whole(all),1192,41,'#a2eaff');
    text(name,1281,34);
  }
  text('我的战旗',1480,33,'#aecce1');
  const words=Array.from(flag||presets[0]);
  text(words.slice(0,14).join(''),1588,54);text(words.slice(14).join(''),1670,54);
  text(m.day+' · 距高考 '+days()+' 天',1780,35,'#b8d1e6');
}

function playResult(dialog,event,all,s,beep){
  const a=event.before,b=event.after;
  const row=(label,key,x,y,max)=>num(x)&&num(y)&&max>0?`<section><h3>${label} <span>${x===y?'':x+' → '}<b data-num-roll="${key}">${x}</b> / ${max} 分</span></h3>
    <div class="sc-track"><i style="width:${pct(x,max)}%"></i></div></section>`:'';
  const sub=row('数学稳拿','math',a.metrics.stable,b.metrics.stable,b.metrics.goal);
  const total=row('全科预估','all',event.all.expected,all.expected,all.target);
  dialog.classList.add('sc-win');if(event.pending)dialog.classList.add('sc-pending');
  dialog.innerHTML=`<canvas></canvas><button data-end class="sc-skip">跳过动画 ›</button><div class="sc-result">
   <div class="sc-slot">${slotName(event)}</div>
   <svg viewBox="0 0 420 185" fill="none" aria-hidden="true"><g stroke="currentColor" opacity=".55">
   <ellipse cx="210" cy="92" rx="177" ry="43" transform="rotate(-12 210 92)"/>
   <circle cx="210" cy="92" r="86" stroke-width="3" stroke-dasharray="1 5"/>
   <circle cx="210" cy="92" r="77"/></g>
   <g class="sc-jewel"><path d="M210 22l60 34v60l-60 46-60-46V56Z" stroke="#b1ddf3" stroke-width="7" fill="#10263d"/>
   <path d="M210 33l49 29v50l-49 37-49-37V62Z" fill="currentColor" fill-opacity=".45" stroke="currentColor"/>
   <path d="M161 62l49 39 49-39-49-29Z" fill="#ffffff30"/>
   <path d="M185 90l17 17 33-38" stroke="white" stroke-width="10" stroke-linecap="round"/></g></svg>
   <div class="sc-prize">${event.pending?'初练待稳 · 等待跨日复测':'✓ 靶点已过关'}<h2>${event.headline}</h2>
   <p>${event.pending?'初练正确，未增加稳拿分。':'原题跨日复测、独立变式和限时验收均已通过。'}</p></div>
   <div class="sc-balance">${sub}${total||'<p>全科预估 · 定级后生成</p>'}
    ${total?'<p>距目标还差 <b data-gap></b> 分</p>':''}
    ${s?'<p>全科考点已消灯 '+s.green+' / '+s.total+' · 另暂缓 '+s.lockedGray+' 关</p>':''}</div>
   <footer><button data-exit-result>返回今日任务</button><button data-share>晒这张战绩卡</button></footer></div>`;
  dialog.showModal();
  const canvas=dialog.querySelector('canvas'),ctx=canvas.getContext('2d'),W=canvas.width=dialog.clientWidth,H=canvas.height=dialog.clientHeight;
  const r=dialog.querySelector('svg').getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;
  const start=performance.now();
  let raf=0,done=false,hit=false;
  function draw(k){
    for(const el of dialog.querySelectorAll('[data-num-roll]')){
      const math=el.dataset.numRoll==='math',before=math?a.metrics.stable:event.all.expected,after=math?b.metrics.stable:all.expected,max=math?b.metrics.goal:all.target;
      const value=k===1?after:Math.round((before+(after-before)*k)*10)/10;
      el.textContent=value;
      el.closest('section').querySelector('i').style.width=pct(value,max)+'%';
      if(!math)dialog.querySelector('[data-gap]').textContent=Math.max(0,Math.round((max-value)*100)/100);
    }
  }
  function finish(){
    if(done)return;
    done=true;cancelAnimationFrame(raf);draw(1);ctx.clearRect(0,0,W,H);
    dialog.classList.add('sc-still');dialog.querySelector('[data-end]').hidden=true;
  }
  const frame=now=>{
    if(!dialog.open||done)return;
    const ms=now-start;
    if(ms>=2050)return finish();
    ctx.clearRect(0,0,W,H);
    if(ms>320&&!hit){hit=true;beep()}
    const f=Math.max(0,Math.min(1,(ms-310)/1260));
    if(f>0){
      ctx.globalAlpha=1-f;
      ctx.strokeStyle=event.pending?'#ffd47e':'#60ebce';
      ctx.beginPath();ctx.arc(x,y,30+f*145,0,7);ctx.stroke();
      for(let i=0;i<92;i++){
        const a=i*2.4,L=(i%11+3)*22*(1-(1-f)**3);
        ctx.fillStyle=i%3?'white':ctx.strokeStyle;
        ctx.fillRect(x+Math.sin(a)*L,y+Math.cos(a)*L*.7,2+i%3,2+i%3);
      }
    }
    ctx.globalAlpha=1;
    for(const [n,el] of [...dialog.querySelectorAll('.sc-track')].entries()){
      const t=(ms-800-100*n)/510;if(t<0||t>1)continue;
      const rect=el.firstChild.getBoundingClientRect();
      ctx.fillStyle='#89eaff';ctx.beginPath();ctx.arc(x+(rect.right-x)*t+Math.sin(Math.PI*t)*(n?1:-1)*W*.18,y+(rect.top-y)*t,5,0,7);ctx.fill();
    }
    draw(Math.max(0,Math.min(1,(ms-1260)/630)));raf=requestAnimationFrame(frame);
  };
  dialog.addEventListener('close',()=>cancelAnimationFrame(raf),{once:true});
  dialog.addEventListener('cancel',ev=>{if(!done){ev.preventDefault();finish()}});
  dialog.onclick=ev=>{
    if(ev.target.closest('[data-exit-result]'))return dialog.close();
    if(ev.target.closest('[data-share]')){finish();event.share();return}
    finish();
  };
  if(matchMedia('(prefers-reduced-motion: reduce)').matches)finish();else{draw(0);raf=requestAnimationFrame(frame)}
}
export function studentDesk(host,advice){
  const user=session(),sid=user?.studentId;
  if(!sid||user.role!=='student')throw Error('请重新登录学生账号。');
  if(!document.getElementById('studentScoreCSS')){
    const link=document.createElement('link');
    link.id='studentScoreCSS';link.rel='stylesheet';link.href='/frontend/styles/student-score.css';document.head.append(link);
  }
  const base='score/v1/'+encodeURIComponent(sid)+'/',dialogs=new Set();
  const live=()=>host.isConnected&&session()?.studentId===sid&&session()?.role==='student';
  const benches=workbenches(host,{live,sid,modal,toast});
  const initSub=new URLSearchParams(location.search).get('subject');
  let hubView=initSub==='math'?'math':initSub==='en'?'en':'home',enMount=null;
  let data,all=estimate(),selection=-1,active,last,beeps=false,context,notice,delay,serial=0,more=false;
  const read=k=>{try{return localStorage.getItem(base+k)}catch{return null}};
  const save=(k,v)=>{try{localStorage.setItem(base+k,v)}catch{}};
  let flag=Array.from(read('flag')||presets[0]).slice(0,24).join('');
  function beep(){
    if(!beeps)return;
    try{
      context??=new(window.AudioContext||window.webkitAudioContext)();
      context.resume().catch(()=>{});
      const osc=context.createOscillator(),gain=context.createGain(),t=context.currentTime;
      osc.frequency.value=720;gain.gain.setValueAtTime(.04,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.16);
      osc.connect(gain);gain.connect(context.destination);osc.start(t);osc.stop(t+.17);
    }catch{beeps=false}
  }
  function modal(title,body=''){
    const dlg=document.createElement('dialog');
    dlg.setAttribute('aria-label',title);dlg.className='sc-modal';
    dlg.innerHTML='<header><h2>'+esc(title)+'</h2><button data-close>关闭 ×</button></header>'+body;
    dlg.querySelector('[data-close]').onclick=()=>dlg.close();
    document.body.append(dlg);dialogs.add(dlg);
    dlg.addEventListener('close',()=>{dialogs.delete(dlg);dlg.remove()},{once:true});
    return dlg;
  }
  function clearToast(){
    clearTimeout(delay);notice?.remove();notice=null;
  }
  function toast(text){
    clearToast();
    notice=document.createElement('div');notice.className='sc-toast';notice.setAttribute('role','status');
    notice.textContent=text;document.body.appendChild(notice);
    delay=setTimeout(()=>{notice?.remove();notice=null},2400);
  }
  function share(){
    if(!live())return;
    const dlg=modal('消灯战绩卡','<canvas width="1080" height="1920"></canvas><label><input type="checkbox" checked> 隐藏总分与姓名</label><button data-save>下载 1080×1920 PNG</button>');
    const canvas=dlg.querySelector('canvas'),input=dlg.querySelector('input');
    const draw=()=>poster(canvas,input.checked,user.displayName||user.studentAlias||'',flag,data,stats(),all,last);
    draw();input.onchange=draw;
    dlg.querySelector('[data-save]').onclick=()=>{
      const a=document.createElement('a');a.download='消灯战绩卡.png';a.href=canvas.toDataURL('image/png');a.click();
    };
    dlg.showModal();
  }
  function edit(){
    const dlg=modal('我的战旗','<label>战旗口号 · 最多 24 字<input type="text" maxlength="24"></label><div class="sc-presets">'+
      presets.map(p=>'<button>'+p+'</button>').join('')+'</div><button data-share>导出消灯战绩卡</button>');
    const input=dlg.querySelector('input');input.value=flag;
    input.oninput=()=>{flag=Array.from(input.value).slice(0,24).join('');save('flag',flag)};
    dlg.querySelectorAll('.sc-presets button').forEach(b=>b.onclick=()=>{input.value=b.textContent;input.oninput()});
    dlg.querySelector('[data-share]').onclick=share;dlg.showModal();
  }
  function riskList(d){
    const rows=d.score.slots.filter(s=>s.rework);
    if(!rows.length)return '';
    return '<aside class="sc-warnings" aria-label="稳分松动">'+rows.map(s=>{
      const w=s.rework==='weekly'?s.weekly:null;
      const delta=w&&w.change<0?' · '+w.from+' → '+w.earned+' 分（'+w.change+' 分）':
        !w&&d.score.source==='practice'?' · 数学稳拿 -'+s.points+' 分':'';
      return '<div><span><strong>稳分松动</strong> · '+slotName(s)+(w?' · 周考':' · 复测')+delta+'</span>'+
        '<button data-sc="repair" data-slot="'+esc(s.slot)+'">'+(s.retryKey?'立即回炉 →':'查看回炉安排')+'</button></div>';
    }).join('')+'</aside>';
  }
  function unmountEn(){enMount?.dispose();enMount=null}
  function openSubjectModal(key){
    const label={cn:'语文',politics:'政治',hist:'历史',geo:'地理'}[key]||'该学科';
    const dlg=modal(label+' · 专属靶盘升级中',
      `<p>${label}专属靶盘正在升级中，当前已承接真实学习入口，无空页面：</p>
       <div class="hub-next-actions" style="flex-wrap:wrap;margin-top:10px">
         <button type="button" data-five="read" data-five-subject="${esc(key)}">背诵卡片</button>
         <button type="button" data-five="study" data-five-subject="${esc(key)}">基础学习</button>
         <a href="/knowledge?band=art&amp;sub=${esc(key)}">知识库</a>
         <a href="/student?view=handouts">学习资料</a>
       </div>`);
    dlg.querySelectorAll('[data-five]').forEach(b=>b.addEventListener('click',()=>{
      dlg.close();
      const proxy=document.createElement('button');proxy.dataset.five=b.dataset.five;
      if(b.dataset.fiveSubject)proxy.dataset.fiveSubject=b.dataset.fiveSubject;
      host.append(proxy);proxy.click();proxy.remove();
    }));
    dlg.showModal();
  }
  function setHubView(next){
    if(next===hubView)return;
    clearToast();
    unmountEn();
    hubView=next;
    draw();
    window.scrollTo({top:0,behavior:'instant'});
  }
  function hubBar(){
    return `<div class="hub-bar" role="navigation" aria-label="学习视图切换">
      <div class="hub-tabs">
        <button type="button" data-hub-view="home" aria-pressed="${hubView==='home'}">全科总主页</button>
        <button type="button" data-hub-view="math" aria-pressed="${hubView==='math'}">数学五站工作台</button>
        <button type="button" data-hub-view="en" aria-pressed="${hubView==='en'}">英语专属驾驶舱</button>
      </div>
      <button type="button" data-sc="audio" aria-pressed="${beeps}">音效：${beeps?'开':'关'}</button>
    </div>`;
  }
  function draw(){
    host.classList.add('score-desk');
    host.parentElement.classList.toggle('sc-show-course',hubView==='math'&&more);
    if(hubView==='home'){
      unmountEn();
      host.innerHTML=hubBar()+renderAllSubjectHome(data,all,stats(),advice);
      benches.set(-1,data);
      return;
    }
    if(hubView==='en'){
      host.innerHTML=hubBar()+'<div id="enCockpitRoot"></div>';
      benches.set(-1,data);
      unmountEn();
      enMount=mountEnglishCockpit(host.querySelector('#enCockpitRoot'),{
        sid,d:data,all,modal,toast,beep,
        onBackHome:()=>setHubView('home')
      });
      return;
    }
    unmountEn();
    host.innerHTML=`${hubBar()}<div class="sc-motto"><span><b>先记忆、再保底、后攻坚</b>　把每 15 分钟变成稳拿分</span></div>
      ${strip(data,stats(),all)}${data.loop?targetBar(data,all,advice):''}${launch(data,advice)}
      ${data.loop?overview(data):''}<div data-info role="status"></div>
      <div class="sc-list">${flightPlan(data,selection)}</div>${riskList(data)}${data.loop?loopStrip(data):''}`;
    benches.set(selection,data);
    const warning=host.querySelector('.sc-warnings');
    if(warning)host.querySelector('.sc-tasks').before(warning);
  }
  function onClick(ev){
    const hv=ev.target.closest('[data-hub-view]');
    if(hv&&live()){setHubView(hv.dataset.hubView);return}
    const hs=ev.target.closest('[data-hub-subject]');
    if(hs&&live()){
      const k=hs.dataset.hubSubject;
      if(k==='*'){
        clearToast();
        unmountEn();
        hubView='math';
        selection=2;
        draw();
        window.scrollTo({top:0,behavior:'instant'});
        return;
      }
      if(k==='math')setHubView('math');
      else if(k==='en')setHubView('en');
      else openSubjectModal(k);
      return;
    }
    if(ev.target.closest('[data-hub-plan]')&&live()){
      const g=data.loop?.goals,ph=g?.phase;
      modal('整体规划 · 阶段里程碑',`<p>${ph?clean(ph.title)+'（'+ph.from+' 至 '+ph.until+'）':'当前阶段待老师确认'}</p><p>${advice?esc(advice.note):'全科目标 '+(num(g?.all)?g.all+' 分':'待设置')}</p>`).showModal();
      return;
    }
    if(ev.target.closest('[data-hub-adjust]')&&live()){
      modal('今日自习预算提醒','<p>当前全科已排自习时长略超每日示例预算（固定面授课已分开计算）。可将非紧急弹性任务顺延至明日，或联系老师微调日预算。</p>').showModal();
      return;
    }
    const b=ev.target.closest('[data-sc]');
    if(!b||!live())return;
    const key=b.dataset.sc;
    if(key==='filter'){
      selection=+b.dataset.step;
      draw();
      const path=host.querySelector('.wb-overall')||host.querySelector('.sc-path');
      if(path.getBoundingClientRect().top>innerHeight*.26||path.getBoundingClientRect().top<55)path.scrollIntoView({block:'start'});
    }
    if(key==='audio'){beeps=!beeps;beep();b.textContent='音效：'+(beeps?'开':'关');b.setAttribute('aria-pressed',beeps)}
    if(key==='map')modal('灯盘星图',studentMap()).showModal();
    if(key==='flag')edit();
    if(key==='more'){
      more=!more;host.parentElement.classList.toggle('sc-show-course',more);
      b.textContent=more?'收起课程与日历':'全部课程与日历 ⌄';
      if(more)host.parentElement.querySelector('nav')?.scrollIntoView({block:'center'});
    }
    if(key==='repair'){
      const target=data.score.slots.find(s=>s.slot===b.dataset.slot&&s.rework);
      if(!target)return;
      const t=data.items.find(x=>x.key===target.retryKey&&!x.other&&!x.done);
      if(t){
        selection=-1;draw();
        const btn=[...host.querySelectorAll('button[data-item]')].find(x=>x.dataset.item===t.key);
        if(btn){btn.closest('details')?.setAttribute('open','');btn.click();return}
      }
      const dlg=modal('回炉安排','<h3>'+slotName(target)+'</h3><p>今日暂无该题位可用的新练习。请先核对原卷，或请老师补充同题型练习。</p><button data-check>查看周考记录</button>');
      dlg.querySelector('[data-check]').onclick=()=>{dlg.close();const proxy=document.createElement('button');proxy.dataset.five='history';host.append(proxy);proxy.click();proxy.remove()};
      dlg.showModal();
    }
  }
  host.addEventListener('click',onClick);
  async function loadAll(n){
    try{
      const r=await fetch('/api/v1/cockpit/students/'+encodeURIComponent(sid),{credentials:'same-origin',cache:'no-store'});
      if(!r.ok)return;
      const profile=(await r.json()).data;
      if(profile?.sid===sid&&live()&&n===serial){
        all=estimate(profile.total);
        const box=host.querySelector('[data-sc-total]');if(box)box.textContent=whole(all);
        const detail=host.querySelector('[data-goals]');if(detail)detail.innerHTML=goals(data,all,advice);
      }
    }catch{}
  }
  function checkResult(){
    if(!live()||!active||document.querySelector('dialog[open]'))return;
    const {task,before,baseline}=active;
    const old=before.items.find(t=>t.key===task.key);
    const done=data.items.find(t=>t.key===task.key)?.done;
    if(task.kind!=='bank'||task.other||!task.slot){
      if(done&&!old?.done)toast(task.kind==='card'?'已记录学习进度，闭卷后再核验。':'已记录本次作答。');
      active=null;return;
    }
    const prior=before.score.slots.find(s=>s.slot===task.slot),now=data.score.slots.find(s=>s.slot===task.slot);
    if(!prior||!now){active=null;return}
    const advanced=now.attempt&&now.attempt!==prior.attempt;
    const win=advanced&&now.status==='passed'&&prior.status!=='passed'&&now.passedAt&&!now.rework;
    const pending=advanced&&now.status==='observing'&&prior.status!=='observing'&&now.firstCorrect;
    active=null;
    if(!win&&!pending){if(done&&!old?.done)toast('已记录作答，进度已更新。');return}
    const id='event/'+now.slot+'/'+now.attempt;
    if(read(id))return;
    const diff=data.metrics.stable-before.metrics.stable;
    const awarded=win&&data.score.source==='practice'&&before.score.source==='practice'&&diff===now.points&&diff>0;
    const headline=pending?'初练待稳':awarded?'砍下 +'+diff+' 分':'靶点已消灯 +1';
    save(id,'1');
    last={slot:now.slot,topic:now.topic,headline,pending,before,after:data,all:baseline,share};
    playResult(modal('靶点结算'),last,all,stats(),beep);
  }
  return {
    begin(task){active={task,before:data,baseline:all}},
    update(d){
      if(!live())return;
      const n=++serial,prior=data;
      data=d;
      if(prior?.day!==d.day){selection=-1;last=null}
      draw();
      if(prior&&d.score.slots.some(s=>s.rework&&!prior.score.slots.some(o=>o.slot===s.slot&&o.rework===s.rework))){
        const warning=host.querySelector('.sc-warnings');
        if(warning&&warning.getBoundingClientRect().top<60)warning.scrollIntoView({block:'center'});
      }
      if(!prior||active||prior.metrics.stable!==d.metrics.stable||prior.day!==d.day||prior.loop?.goals.all!==d.loop?.goals.all){
        void loadAll(n).then(()=>{if(n===serial)checkResult()});
      }else checkResult();
    },
    dispose(){unmountEn();benches.dispose();serial++;clearToast();context?.close().catch(()=>{});host.removeEventListener('click',onClick);dialogs.forEach(d=>d.close())}
  };
}
