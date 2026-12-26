import {labels,content} from './six-content.js';

const esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const homework=(t,label)=>`<a href="/student/cockpit?special=1&amp;homework=${encodeURIComponent(t.id)}">${label}</a>`;
const go=(k,op,label)=>`<button type="button" data-five="${op}" data-five-subject="${k}">${label}</button>`;
const roi=t=>`<button type="button" data-roi="do" data-item="${esc(t.key)}" data-focus="${esc(t.focus)}">继续做</button>`;
const point=(x,empty='待设置')=>Number.isFinite(x)?x+' 分':empty;
const light={red:'红灯',yellow:'黄灯',green:'绿灯',gray:'灰灯'};
const foundation={math:'公式与运算',en:'词汇与语块',cn:'字词与默写',hist:'年代与史实',geo:'读图与定位',politics:'核心概念'};
const english={reading:'圈出题干关键词，回原文找证据',listening:'预读选项，标记时间和数字',continuation:'续写两段首句，核对情节衔接',sevenFive:'找代词指向和上下句逻辑',cloze:'通读首尾句，再核对动词搭配',grammar:'找谓语，核对时态和主谓一致',applied:'按要求列出要点，完成一段表达'};

export function submitLinks(row){
 const k=row.subject;
 const list=(row.homework||[]).map(t=>`<div class="sd-job"><span>${esc(t.title)}</span>${homework(t,t.submitted?t.correction?'去订正':t.graded?'查看批改':'已交待批':t.late?'补交':'去作答')}</div>`).join('');
 return `<div class="sd-submit"><details><summary>交作业 / 极速回填</summary>
   <div class="sd-choices">${list||'<p>暂无老师作业，可做闭卷练习或按试卷编号回填。</p>'}
   <div class="sd-job">${go(k,'practice','闭卷作答')}<a href="/qbank?stage=art_culture&amp;subject=${k}&amp;refill=1">纸卷错题回填</a></div></div></details>
   <a class="sd-photo" href="/exam-photo-diagnosis?track=art&amp;subject=${k}#diagnosis">拍照上传试卷</a></div>`;
}

// Use the authenticated student's measured lights. Never replace an assigned block.
function coreNode(k){
 const store=globalThis.window?.MingshiV2Store;
 if(!store?.getAllNodesForStage)return;
 let yellow;
 for(const [sortOrder,p] of store.getAllNodesForStage(store.getState().stage,'all').entries()){
   if(p.subjectKey!==k)continue;
   const info=store.getNodeLightInfo(p.nodeId,{...p,sortOrder});
   if(info.lockedGray||info.baseline)continue;
   if(info.light==='red')return p;
   if(info.light==='yellow')yellow??=p;
 }
 return yellow;
}

export function todayTasks(row,d){
 const k=row.subject, tasks=[], math=k==='math';
 const push=(rank,title,mins,action)=>tasks.push({rank,title,mins,action});
 const lines=(d.loop?.breakdown?.lines||[]).filter(x=>x.subject===k&&x.count>x.completed);
 for(const t of row.homework||[]){
   if(t.submitted&&!t.correction)continue;
   push(t.late||t.correction?0:3,t.title,t.minutes,homework(t,t.correction?'去订正':t.late?'立即补交':'去作答'));
 }
 for(const c of ['100d','120d']){
   const prior=row.course?.[c]?.prior;
   if(prior)push(prior.reason==='逾期补学'?0:1,'Day '+prior.day+' · '+prior.reason+' 第 '+prior.seq+(c==='100d'?' 张':' 题'),null,
     courseAction(row,c,'继续做',prior));
 }
 const items=math?(d.items||[]).filter(t=>!t.done&&t.kind!=='homework'):[];
 for(const t of items){
   const review=t.kind==='review'||t.phase==='retest'||t.phase==='timed';
   push(review?1:t.kind==='card'?2:3,t.title||t.topic,t.minutes,roi(t));
 }
 const due=Math.max(0,(row.dueReviews||0)-items.filter(t=>t.kind==='review').length);
 const planned=lines.find(x=>x.step===5);
 if(due||planned)push(1,'错题复测 · '+(due||planned.count-planned.completed)+' 题',
   planned?planned.minutes-planned.credited:null,'<button type="button" data-day-review>去复测</button>');
 for(const l of lines){
   if(l.step===0||l.step===5)continue;
   const title=['','背诵卡','基础题','考点过关','周考验收'][l.step];
   const op=['','read','study','lights','art-weekly'][l.step];
   if(op)push(l.step<=2?2:3,(l.step<=2?foundation[k]+' · ':'')+title+' '+l.completed+'/'+l.count,l.minutes-l.credited,l.step<=2?courseAction(row,l.step===1?'100d':'120d','继续做'):go(k,op,'继续做'));
 }
 const plan=d.loop?.alignedSubjects?.find(p=>p.subject===k);
 const budget=math?d.budget:row.dailyMinutes;
 const used=Math.max(plan?.minutes??0,tasks.reduce((n,t)=>n+(t.mins||0),0));
 if(!plan?.done&&!d.loop?.isRestDay&&!(math&&d.paused)&&!due&&budget-used>=15){
   const node=coreNode(k);
   if(node){
     const params=new URLSearchParams({band:'art',sub:k,node:node.nodeId});
     push(3,'补位建议 · '+(node.title||node.nodeTitle||'复习薄弱考点'),15,'<a href="/qbank?'+esc(params)+'">去练习</a>');
   }
 }
 return tasks.sort((a,b)=>a.rank-b.rank);
}
const stages=['逾期与订正','到期复测','0 号基本功','核心靶点与作业'];
export function homePriority(rows,d){
 const first=rows.flatMap(row=>todayTasks(row,d).map(t=>({...t,subject:row.subject}))).sort((a,b)=>a.rank-b.rank)[0];
 if(!first)return '<section class="hub-next">今天没有待做主线，可进入各科自主练习。</section>';
 return `<section class="hub-next v-next" aria-label="下一步整块行动"><div>
   <div class="hub-kicker">${stages[first.rank]}</div>
   <div class="hub-next-title">${labels[first.subject]} · ${esc(first.title)}${first.mins?'　'+first.mins+' 分钟':''}</div></div>
   <button type="button" class="hub-btn hub-btn-primary" data-six="${first.subject}">进入主线 →</button></section>`;
}
function courseAction(row,c,label,task){
 const f=row.course?.[c];
 const day=task?.day||f?.day,id=task?.id||f?.next;
 const attrs=(day?' data-five-day="'+Number(day)+'"':'')+(id?' data-five-ref="'+esc(id)+'"':'');
 return '<button type="button" data-five="'+(c==='100d'?'read':'study')+'" data-five-subject="'+row.subject+'"'+attrs+'>'+label+'</button>';
}

function ledgerRows(row){
 return ['100d','120d'].map(c=>{
   const f=row.course?.[c],cards=c==='100d',unit=cards?'张':'题',action=cards?'背诵':'做题 / 基础训练';
   const status=f?'已学 '+f.learned+'/'+f.total+' '+unit+' · 已交 '+f.submittedIds.length+(f.pending?' · 待核 '+f.pending:''):'';
   const text=f?.custom?'个人优先 '+f.completed+'/'+f.assignedIds.length+' '+unit+' · 薄弱项已练 '+f.weakDone+'/'+f.weakTotal:
     '暂沿用统一题包，待补齐个人靶点数据';
   return '<div class="sd-course" data-ledger="'+c+'"><div><b>0 号 · '+(cards?'背诵':'基础训练')+'</b> '+status+'<br><small>'+text+'</small></div>'+courseAction(row,c,action)+'</div>';
 }).join('');
}

function mainline(row,d){
 const tasks=todayTasks(row,d);
 const line=t=>`<div class="sd-line" data-rank="${t.rank}"><span>${stages[t.rank]}</span><b>${esc(t.title)}</b><small>${t.mins==null?'未排时':t.mins+' 分钟'}</small>${t.action}</div>`;
 const visible=tasks.slice(0,3);
 const more=tasks.length>3?`<details><summary>其余 ${tasks.length-3} 项</summary>${tasks.slice(3).map(line).join('')}</details>`:'';
 const done=d.loop?.alignedSubjects?.find(x=>x.subject===row.subject)?.done;
 const blank=done?'今日已完成':d.loop?.isRestDay?'今天休息':'今日未排任务';
 const submitted=row.homework?.filter(t=>t.submitted&&!t.graded).length||0;
 return `<section class="sd-panel"><div class="sd-head"><h3>今日主线${submitted?'<small>已交待批 '+submitted+' 份</small>':''}</h3>${submitLinks(row)}</div>
   ${visible.map(line).join('')||`<div class="sd-empty">${blank}，可自选${foundation[row.subject]}练习。${go(row.subject,'study','自主练习')}</div>`}${more}</section>`;
}

function targets(row,d){
 const k=row.subject,c=content[k];
 if(k==='math')return (d.score?.slots||[]).map(s=>{
   const t=(d.items||[]).find(t=>!t.done&&!t.other&&t.slot===s.slot&&t.kind!=='homework');
   const tone=d.metrics.lights.find(l=>l.slot===s.slot)?.color;
   return {name:s.slot+' · '+s.topic,full:s.points,earned:s.weekly?.earned,tone,
     task:t?.title||('复习'+s.topic+'，完成同类题'),mins:t?.minutes||15,action:t?roi(t):go(k,'study','学基础')};
 });
 if(k==='en')return (row.paperSlots||[]).map(s=>({name:s.name,full:s.full,task:english[s.key],mins:15,
    action:'<button type="button" data-day-en="'+esc(s.key)+'">去专项</button>'}));
 return c.skills.map((name,i)=>{
   const t=row.value_engine?.targets?.find(x=>x.skill_index===i);
   return {name,full:c.limit[i],task:t?.clearing_action||c.hints[i],mins:t?.est_minutes||15,
     action:'<button type="button" data-day-skill="'+i+'">去练习</button>'};
 });
}

export function subjectDay(row,d){
 const k=row.subject, math=k==='math', g=d.loop?.goals, plan=d.loop?.alignedSubjects?.find(x=>x.subject===k);
 const goal=(math?g?.subjects?.find(s=>s.subject===k)?.goal:null)??(Number.isFinite(row.target_c)?row.target_c/100:null);
 const measured=Number.isFinite(row.score_c)?row.score_c/100:math?g?.measured:null;
 const days=Math.round((Date.parse(row.examDay)-Date.parse(d.day))/86400000);
 const budget=d.loop?.isRestDay?0:math?d.budget:row.dailyMinutes;
 const mins=plan?.minutes??0;
 const full=row.max_score_c/100;
 const next=point(row.nextExamTarget);
 const gap=Number.isFinite(measured)&&Number.isFinite(goal)&&row.score_basis==='raw'
   ?'<small>'+(goal>measured?'还差 '+Math.round((goal-measured)*100)/100+' 分':'已达目标')+'</small>':'';
 const table=targets(row,d).map(x=>{
   const tone=Object.hasOwn(light,x.tone)?x.tone:'gray';
   const target=Number.isFinite(goal)?Math.round(goal*x.full/full*10)/10:'—';
   const daysNeeded=budget>0?Math.ceil(x.mins/budget):0;
   const time=daysNeeded?daysNeeded+' 天'+(daysNeeded>1?'（每天最多 '+budget+' 分钟）':''):'待排';
   return `<tr><th scope="row">${esc(x.name)}</th><td>${x.full}</td><td>${x.earned??'待测评'}</td><td>${target}</td>
   <td>${esc(x.task)}</td><td>${x.mins} 分钟 / ${time}</td><td><span class="sd-light sd-${tone}">${light[tone]}</span></td><td>${x.action}</td></tr>`;
 }).join('');
 return `<header class="sd-strip"><h2>${labels[k]}</h2>
   <div><small>当前实测${row.score_basis==='unknown'?'（原始）':''}</small><b>${point(measured,'待测评')}</b>${row.measuredBy?'<small>'+esc(row.measuredBy)+'</small>':''}</div>
   <div><small>→ 下次考试目标</small><b>${esc(next)}</b></div><div><small>→ 高考目标</small><b>${point(goal)}</b>${gap}</div>
   <div><small>距高考</small><b>${Number.isFinite(days)?Math.max(0,days)+' 天':'待定'}</b></div>
   <div><small>今日已排 / 预算</small><b>${mins} / ${budget??'待定'} 分钟</b>${mins>budget&&budget!=null?'<small>超出 '+(mins-budget)+' 分钟</small>':''}</div></header>
   ${mainline(row,d)}
   <section class="sd-panel"><h3>靶点得分推进表</h3>
   <div class="sd-courses">${ledgerRows(row)}</div>
   <p>目标按卷面占比建议，天数按单项用时和每日预算估算。灰灯表示暂无判灯依据。</p>
   <table><thead><tr><th>靶点</th><th>卷面分</th><th>当前得分</th><th>目标分</th><th>具体任务</th><th>预计用时 / 天数</th><th>灯色</th><th>操作</th></tr></thead>
   <tbody>${table}</tbody></table></section>`;
}
