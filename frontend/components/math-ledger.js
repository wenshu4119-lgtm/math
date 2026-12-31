import {daily,tables,mark} from './math-results.js?v=mark30b';
// Only exercise and lesson views render formulae. Fetch their data and renderer together.
let katex;
async function withFormulae(request){
 const [data,renderer]=await Promise.all([request,import('/public/vendor/katex-0.19.1/katex.min.js')]);
 katex=renderer.default;
 return data;
}
(()=>{
const $=s=>document.querySelector(s),app=$('#app'),dialog=$('dialog'),admin=location.pathname==='/admin/math-stage';
const home='/student/cockpit',classic=home+'?subject=math&classic=1';
const names=['老师/管理员布置','错题/不会','新得分靶点','复习巩固'];
const colors={green:'绿',yellow:'黄',red:'红',gray:'灰'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=n=>Number(n.toFixed(1)),pct=(n,d)=>d?Math.floor(n*1000/d)/10:0,sum=(xs,k)=>xs.reduce((n,x)=>n+x[k],0);
const button=(action,label,cls='')=>`<button type="button" data-do="${esc(action)}" class="${cls}">${label}</button>`;
const field=(key,val,min,max)=>`<input name="${key}" type="number" inputmode="numeric" required min="${min}" max="${max}" value="${val??''}">`;
const meter=n=>`<span class="meter"><i style="width:${Math.min(100,n)}%"></i></span>`;
const dot=k=>`<i class="dot ${k}"></i>`;
const icon=(n)=>`<span class="titleIcon"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${[
 '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><path d="M12 12l9-9"/>',
 '<path d="M4 20V10m8 10V4m8 16v-6"/>','<rect x="4" y="4" width="16" height="17" rx="3"/><path d="M9 12l2 2 5-5M9 3h6"/>',
 '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l4 2"/>'][n]}</svg></span>`;
const passed=x=>['green','yellow'].includes(x.light),find=id=>s.items.find(x=>x.id===id);
let s,people=[],sid='',filter=-1,tab='stage',mode='all',lamp='all',preview=false,trial=null,selected='1',busy=false,timer;
function notice(msg){const p=$('#notice');p.textContent=msg;p.hidden=false;clearTimeout(timer);timer=setTimeout(()=>p.hidden=true,4000)}
async function api(slot='',body){
 const u=new URL(admin?'/api/v1/math-stage':'/api/v1/math-ledger',location.origin);
 if(admin&&sid)u.searchParams.set('sid',sid);
 if(slot)u.searchParams.set('slot',slot);
 if(slot&&admin&&!preview)u.searchParams.set('catalog','1');
 const res=await fetch(u,{cache:'no-store',...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({day:s.today,seq:s.seq,revision:s.config.revision,nonce:crypto.randomUUID(),...body})}:{})});
 const j=await res.json();
 if(!res.ok)throw Error(j.message||'请重新登录后再试。');
 return j;
}
async function save(body){
 if(admin&&!['stage','push'].includes(body.kind))throw Error('管理员预览为只读。');
 const data=await api('',body);
 dialog.close();
 try{s=await api()}catch{app.innerHTML='<section class="panel">已保存，刷新后查看记录。</section>';throw Error('已保存，暂时无法刷新账本。')}
 return data.feedback;
}
function modal(title,content,wide=false){
 dialog.className=wide?'drawer':'';
 dialog.innerHTML=`<div class="line"><h2>${title}</h2>${button('close','关闭 ×')}</div>${content}`;
 dialog.showModal()
}
function archive(){
 const xs=s.exams.slice().reverse(),scores=xs.map(x=>x.score*150/x.total);
 const coords=scores.map((y,i)=>[20+350*i/Math.max(1,scores.length-1),150-y*.86]);
 modal('历次账本（共 '+xs.length+' 期）',xs.length?`<p>按全卷 150 分折算 · 由早到晚</p>
 <svg role="img" aria-label="实考成绩趋势" viewBox="0 0 390 175" width="100%">${[21,64,107,150].map(y=>`<path d="M10 ${y}h370" stroke="#dee7df"/>`).join('')}
 <polyline points="${coords.join(' ')}" fill="none" stroke="#147963" stroke-width="3"/>${coords.map(([a,b],i)=>`<circle cx="${a}" cy="${b}" r="4" fill="#147963"><title>${fmt(scores[i])} 分</title></circle>`).join('')}</svg>
 ${s.exams.map((x,i)=>`<div class="line record"><span>第 ${xs.length-i} 期 · ${esc(x.day)}<small>${esc(x.source)} · 原卷 ${x.score} / ${x.total}</small></span><b>${fmt(x.score*150/x.total)} 分</b></div>`).join('')}`:'<p>暂无已确认的考试成绩。首次实考后将在这里显示趋势。</p>',true);
}
function nav(){
 const e=s.exams[0],real=e?fmt(e.score*150/e.total):null;
 return `${admin?'<div class="preview">'+button('admin','← 返回管理员阶段设置')+'　学生视图 · 只读预览</div>':''}
 <header><div class="wrap ledgerNav" data-view-sid="${admin?esc(sid):''}"><a class="return" href="${admin?'#admin':home}">← 全科总控台</a>
 <nav class="tabs">${Object.entries({math:'数学',cn:'语文',politics:'政治',geo:'地理',hist:'历史'}).map(([k,v])=>`<a class="${k==='math'?'active':''}" href="${k==='math'?'#ledger':home+'?subject='+k}">${v}</a>`).join('')}</nav>
 <div class="anchors">${e?'第 '+(s.exams.length+1)+' 期 · 上次实考 <b>'+real+' 分</b> → 本期目标':'首次未考 · 预估目标'} <b>${s.target?s.target+' 分':'待定标'}</b>${e&&s.target?'（差 '+fmt(Math.max(0,s.target-real))+' 分）':''}</div>
 ${button('archive','历次账本（共 '+s.exams.length+' 期） ↗','bookBtn')}</div></header>`
}
// The planner assigns complete questions in rank order. A target can fall inside a row.
function coverage(ranked,goal){
 let total=0,limit=0;
 while(limit<ranked.length&&total<goal)total+=ranked[limit++].points;
 return ranked.slice(0,limit)
}
const tierIndex=x=>x.rank<8?0:x.rank<14?1:2;
const tiers=[['基础保底','#197765'],['中档提分','#68b99f'],['解答攻坚','#efb95f']];
function trialSheet(items,extra,points){
 const {color,order,stage,expanded}=trial;
 const priority={red:0,gray:1,yellow:2,green:2};
 const visible=items.filter(x=>color==='all'||x.light===color);
 if(order==='repair')visible.sort((a,b)=>priority[a.light]-priority[b.light]||a.rank-b.rank);
 if(order==='accuracy')visible.sort((a,b)=>(a.count?a.correct/a.count:2)-(b.count?b.correct/b.count:2)||a.rank-b.rank);
 if(order==='attempts')visible.sort((a,b)=>b.count-a.count||a.rank-b.rank);
 const label={rank:'从易到难',repair:'红灯优先补漏',accuracy:'准确率由低到高',attempts:'做题量由多到少'}[order];
 let running=0;
 const body=visible.map((x,i)=>{
  running+=x.points;
  const target='第'+x.id.replace('(','题(')+(x.id.includes('(')?'':'题');
  const tier=tiers[tierIndex(x)][0];
  return `<tr data-slot="${esc(x.id)}" data-light="${x.light}">
   <td>${i+1}</td><td>${target}<small>${esc(x.type)}</small></td>
   <td>${dot(x.light)}<span class="sr-lamp">${colors[x.light]}灯</span>${esc(x.name)}
    ${stage&&x.day?'<span class="stage-badge">本阶段</span>':''}</td>
   <td>${x.points} 分</td><td>${running} 分</td><td><span class="tier">${tier}</span>
    ${extra.has(x.id)?'<span class="extra-badge">新增冲刺</span>':''}</td>
   <td>${button('practice:'+x.id,'进入攻克 →','sheet-link')}</td></tr>`
 }).join('');
 return `<div class="trial-sheet"><div class="line"><h3>从易到难得分靶点试算明细表</h3>
 <button type="button" data-do="sheet:toggle" aria-expanded="${expanded}" aria-controls="trial-rows">${expanded?'收起 ↑':'展开 ↓'}</button></div>
 <div id="trial-rows" ${expanded?'':'hidden'}>
 <div class="sheet-tools">${button('sheet:all','全部',color==='all'?'chosen':'')}
 ${color==='all'?'':button('sheet:'+color,dot(color)+colors[color]+'灯 · '+visible.length+' 项 ×','chosen')}
 <span>${label}</span>${order==='rank'?'':button('sheet:rank','恢复顺位')}
 ${stage?button('sheet:stage','本阶段标记 ×','chosen'):''}<span class="swipe-tip">左右滑动查看 →</span></div>
 <div class="sheet-scroll" tabindex="0" role="region" aria-label="试算明细，可滚动查看">
 <table><thead><tr>${['顺位','得分靶点','对应考点','分值','累计得分','层级标签','操作'].map(t=>'<th scope="col">'+t+'</th>').join('')}</tr></thead>
 <tbody>${body||'<tr><td colspan="7">当前清单没有'+colors[color]+'灯题位</td></tr>'}</tbody>
 ${color==='all'?'':`<tfoot><tr><td colspan="4">完整清单合计 · ${items.length} 项</td><td>${points} 分</td><td colspan="2"></td></tr></tfoot>`}</table></div>
 <small class="sheet-foot">已自动跳过第 19 题战略放弃 17 分${admin?' · 管理员只读预览':''}</small>
 </div></div>`
}
function overview(){
 const ranked=s.items.filter(x=>!x.locked).sort((a,b)=>a.rank-b.rank);
 const baseline=s.config.baseline,goal=trial?.goal??s.target;
 const testing=trial?.goal!=null;
 const suggested=trial&&!testing?ranked:coverage(ranked,goal||5);
 const xs=testing?suggested:ranked,ok=xs.filter(passed),covered=xs.filter(x=>x.day),done=covered.filter(passed);
 const attempts=sum(xs,'count'),right=sum(xs,'correct'),score=sum(ok,'points'),max=sum(xs,'points');
 const rate=testing?Math.min(100,pct(score,goal)):pct(done.length,covered.length);
 const baseCount=baseline?coverage(ranked,baseline).length:0;
 const sprint=testing&&baseline>0&&goal>baseline&&ranked.length>0;
 const added=sprint?xs.slice(baseCount):[],extra=new Set(added.map(x=>x.id)),gain=sum(added,'points');
 const stat=(key,name,value,n,sub)=>`<button type="button" class="stat" data-do="${key}"><span>${name}</span><strong>${value}</strong>${meter(n)}<small>${sub}</small></button>`;
 const lamps=Object.keys(colors).map(k=>{
  const count=xs.filter(x=>x.light===k).length;
  return `<button type="button" data-do="sheet:${k}" aria-label="${colors[k]}灯 ${count} 项" aria-pressed="${trial?.color===k}">${dot(k)}${count}</button>`
 }).join('');
 // Split out only added slots, keeping the sum of all segments at 150.
 const groups=tiers.map(([name,c],i)=>[name,sum(ranked.filter(x=>!extra.has(x.id)&&tierIndex(x)===i),'points'),c]);
 if(sprint){
  const index=tierIndex(ranked[baseCount-1])+1;
  groups.splice(index,0,['冲刺增量',gain,'#cc5713',true]);
 }
 groups.push(['战略放弃',sum(s.items.filter(x=>x.locked),'points'),'#778787']);
 const segments=groups.filter(([,n,,boost])=>n>0||boost);
 const summary=testing?(trial.push?'冲刺试算':'试算')+' · 不修改阶段目标':trial?'全卷有效靶点':goal?'由易到难 · 本期覆盖':'建议先测';
 return `<div class="duo${trial?' linked':''}"><section class="panel ladder"><h1>${icon(0)}150分试卷性价比天梯 · 目标分智能定标</h1>
 <div class="ladderTrack">${segments.map(([t,n,c,boost])=>`<div title="${t} ${n} 分" class="${boost?'boost':''}" style="flex:${n};--segment:${c}">${n}</div>`).join('')}</div>
 <div class="legend">${segments.map(([t,n,c,boost])=>`<span><i class="${boost?'boost':''}" style="background-color:${c}"></i>${t} ${n}分</span>`).join('')}</div>
 <div class="line baseline"><span>${s.config.revision?'管理员锁定基线':'当前计划基线'}　<b>${baseline?baseline+' 分':'待设置'}</b></span><small>第 19 题锁定 · 不排时间</small></div>
 <form id="goal" class="inline"><label>目标分 ${field('value',goal,1,150)}</label>${button('trial','个人试算','soft')}<button type="submit" class="primary">向上冲刺 →</button></form>
 <p class="recommend">${summary} <b>${suggested.length} 项 / ${sum(suggested,'points')} 分</b>
 ${goal>sum(ranked,'points')?'<small>超过可排上限 133 分，请与老师确认放弃策略。</small>':''}</p>
 ${trial?trialSheet(xs,extra,max):''}</section>
 <section class="panel overview-stats${testing?' testing':''}"><h2>${icon(1)}考点过关与得分靶点总览 <em>${testing?'试算视角 · '+goal+'分':'实时联动'}</em>
 ${trial?button('sheet:reset','切回基线','restore'):''}</h2>
 ${testing?`<small class="trial-note">${baseline?'不修改管理员基线 '+baseline+' 分':'管理员基线待设置'}${sprint?' · 目标提高 '+fmt(goal-baseline)+' 分':''}</small>`:''}
 <div class="stats">
 ${stat(testing?'sheet:attempts':'list:done','累计做题量',attempts+' 题',pct(xs.filter(x=>x.count).length,xs.length),'真题作答 · 含复练')}
 ${stat(testing?'sheet:accuracy':'list:weak','综合准确率',attempts?pct(right,attempts)+'%':'待测评',pct(right,attempts),attempts?'答对 '+right+' 题':'完成真题后统计')}
 <div class="stat lamp-stat">${button('knowledge','四色考点灯分布')}<div class="lamp-buttons">${lamps}</div>${meter(pct(ok.length,xs.length))}<small>绿 / 黄 / 红 / 灰</small></div>
 ${stat('sheet:repair','有效靶点过关',ok.length+' / '+xs.length+' 项',pct(ok.length,xs.length),'黄灯与绿灯计入')}
 ${stat('sheet:stage','本阶段靶点进度',attempts?rate+'%':'待测评',rate,testing?'稳拿分 / 目标 '+goal+' 分':done.length+' / '+covered.length+' 项')}
 ${stat('sheet:repair','已稳拿分值',score+' / '+max+' 分',pct(score,max),testing?'距目标还差 '+Math.max(0,goal-score)+' 分':'全卷 150 分 · 已剔除放弃 17 分')}</div>
 ${sprint?`<p class="gain-note">覆盖基线 ${baseCount} 项 + 新增冲刺 ${added.length} 项（+${gain} 分）</p>`:''}</section></div>`
}
function sheetState(goal=null,push=false){
 return {goal,push,expanded:true,order:'rank',color:'all',stage:false}
}
function updateOverview(action){
 const old=$('.duo'),focus=document.activeElement?.dataset.do;
 old.outerHTML=overview();
 const next=$('.duo');
 if(focus)next.querySelector('[data-do="'+CSS.escape(focus)+'"]')?.focus({preventScroll:true});
 if(action==='reset')$('#goal input').focus({preventScroll:true});
 const target=action==='reset'?next:next.querySelector('.trial-sheet');
 if(target&&action!=='toggle'&&matchMedia('(max-width:1130px)').matches)target.scrollIntoView({block:'nearest'});
}
function calculate(push){
 const form=$('#goal');
 if(!form.reportValidity())return;
 const goal=Number(form.elements.value.value);
 if(push&&s.config.baseline&&goal<s.config.baseline)return notice('低于当前基线，请使用个人试算。');
 trial=sheetState(goal,push&&goal>s.config.baseline);
 updateOverview('calculate')
}
function linkSheet(action){
 if(action==='reset')trial=null;
 else{
  trial??=sheetState();
  trial.expanded=action==='toggle'?!trial.expanded:true;
  if(Object.hasOwn(colors,action))trial.color=trial.color===action?'all':action;
  if(action==='all')trial.color='all';
  if(action==='stage')trial.stage=!trial.stage;
  if(['rank','repair','accuracy','attempts'].includes(action)){
   trial.color='all';trial.order=action
  }
 }
 updateOverview(action)
}
function tasks(){
 const list=s.tasks.filter(t=>filter<0||t.source===filter);
 return `<section class="panel" id="today"><div class="line"><h2>${icon(2)}今日任务 <em>${s.tasks.length} 项</em></h2>
 <div class="pills">${['全部',...names].map((name,i)=>button('filter:'+(i-1),name,filter===i-1?'active':'')).join('')}</div></div>
 ${list.map(t=>`<div class="task row"><span class="tag t${t.source}">${names[t.source]}</span>
 <div class="desc"><b>${esc(t.title)}</b>${t.span>1?'　第 '+t.part+' / '+t.span+' 天':''}
 ${t.late?'<mark>顺延 '+t.late+' 天</mark>':''}<small>${t.slot?'第 '+esc(t.slot)+' 题 · ':''}${t.day}${t.source===3?' · 轻验收不改灯色':''}</small></div>
 <span>${t.minutes} 分钟</span>${t.point?admin?'只读预览':button('drill:'+t.point,'单点练习 →','primary'):t.source===3?button('check:'+t.key,'轻验收打卡','soft'):t.legacy?'<a href="'+classic+'">原任务交付 →</a>':button('practice:'+t.slot,'进入攻克 →','primary')}</div>`).join('')||'<p class="empty">当前没有待完成的任务。</p>'}</section>`
}
function time(){
 const days=Object.entries(s.daily).sort().reverse();
 return `<section class="panel time line"><h2>${icon(3)}今日数学总用时 <strong>${s.daily[s.today]||0} 分钟</strong></h2>
 <div class="inline">${button('daily','逐日累积账本 · '+sum(days,1)+' 分钟 ↗')}${admin?'':button('time','编辑用时','soft')}</div></section>`
}
function rows(xs){
 return xs.map(x=>`<div class="slot row" data-points="${x.points}">
 <div class="qno">${dot(x.light)}${x.id}</div><div class="desc"><b>${esc(x.name)}</b><small>${x.type} · ${x.points} 分${x.count?' · '+pct(x.ok,x.n)+'%':''}　${x.locked?'战略放弃 · 锁定':x.errors?'待清零 '+x.errors+' 项':passed(x)?'过关 · 已清零':x.count?'继续巩固':'未作答'}</small></div>
 <div class="plan">${x.locked?'不排时间':x.day||'阶段外选练'}<small>${x.locked?'第 19 题':x.rank<8?'基础保底':x.rank<14?'中档提分':'难点攻坚'}</small></div>
 <div class="minutes">${x.estimate} 分钟 ${x.locked||admin?'':button('estimate:'+x.id,'编辑')}<small>实用 ${x.minutes} 分钟</small></div>
 <span>${x.count} 题</span>${x.locked?'<span>已锁定</span>':button('practice:'+x.id,'进入攻克 →','soft')}</div>`).join('')||'<p class="empty">此筛选下暂无靶点。</p>'
}
function list(){
 let xs=s.items;
 if(tab==='stage')xs=xs.filter(x=>x.day).sort((a,b)=>a.rank-b.rank);
 else if(mode==='done')xs=xs.filter(x=>x.count);
 else if(mode==='weak')xs=xs.filter(x=>x.count).sort((a,b)=>a.correct/a.count-b.correct/b.count);
 else if(['passed','score'].includes(mode))xs=xs.filter(passed);
 return `<section class="panel" id="targets"><div class="line"><div class="pills large">${button('list:stage','本阶段任务',tab==='stage'?'active':'')}${button('list:all','全卷 25 项得分靶点清单',tab==='all'?'active':'')}</div>
 ${button('knowledge','考点过关表 ↗','soft')}</div>
 <p class="summary">${tab==='stage'?s.config.start+' 至 '+s.config.end+'　·　目标 '+(s.target?s.target+' 分':'待定标')+'　·　覆盖 '+xs.length+' 项':({all:'全卷 150 分 · 有效 133 分',done:'已做靶点',weak:'准确率由低到高',passed:'已过关',score:'已稳拿分值'})[mode]+(mode==='all'?'':'　合计 '+sum(xs,'points')+' 分')}</p>${rows(xs)}</section>`
}
function tools(){
 return `<nav class="quickTools">${button('knowledge','考点过关表 ↗')}${['记 · 背诵','练 · 基础题','过 · 完整靶点','补 · 错题','验 · 交卷与考试对账'].map((v,i)=>`<a href="${classic}&ledgerStep=${i}">${v}</a>`).join('')}${button('archive','历次账本 ↗')}</nav>`
}
function draw(){app.innerHTML=nav()+'<main class="wrap">'+overview()+tasks()+time()+daily(s,admin)+list()+tools()+'</main>'}
function knowledge(){
 const xs=s.items.filter(x=>!x.locked&&(lamp==='all'||x.light===lamp));
 app.innerHTML=nav()+`<main class="wrap"><section class="panel"><div class="line"><h1>${icon(1)}考点过关表</h1>${button('back','← 返回账本','soft')}</div>
 <div class="pills summary">${[['all','全部'],['green','绿 ≥90%'],['yellow','黄 80–<90%'],['red','红 <80%'],['gray','灰 未做']].map(([k,n])=>button('lamp:'+k,esc(n),k===lamp?'active':'')).join('')}</div>
 ${[...new Set(xs.map(x=>x.module))].map(m=>`<h3>${esc(m)}</h3>${rows(xs.filter(x=>x.module===m))}`).join('')||'<p>当前灯色暂无考点。</p>'}</section></main>`
}

function math(text){
 return String(text||'').split(/(\$[^$]+\$)/g).map(t=>t.startsWith('$')&&t.endsWith('$')?tex(t.slice(1,-1)):esc(t)).join('')
}
function tex(t){return katex?katex.renderToString(t,{throwOnError:false,strict:'ignore',trust:false}):esc(t)}
const runs=items=>items.map(v=>v.type==='break'?'<br>':v.latex?tex(v.latex):esc(v.text)).join('');
const cards=p=>p.cards.map((c,i)=>`<details ${i?'':'open'}><summary>${esc(c.title)}</summary><p>${math(c.body)}</p><strong>${math(c.formula)}</strong></details>`).join('');
function question(q,i){
 return `<article><div class="line"><b>${i+1} / ${esc(q.source)}</b>${q.repeat?'<em>同考点复练</em>':''}</div>
 ${q.text?'<p>'+math(q.text)+'</p>':''}${q.images.map(src=>`<a target="_blank" rel="noopener" href="${esc(src)}"><img src="${esc(src)}" alt="第 ${i+1} 题题面" title="点击查看原图"></a>`).join('')}
 ${q.choices?.map(c=>'<p>'+math(c)+'</p>').join('')||''}</article>`
}
function basic(b){
 return `<small>${esc(b.title)}</small><p>${runs(b.stem)}</p><div class="options">${b.options.map(o=>`<label><input required type="radio" name="basic" value="${esc(o.label)}">${esc(o.label)}. ${runs(o.runs)}</label>`).join('')}</div>`
}
async function practice(id){
 const x=find(id),p=await withFormulae(api(id));
 if(location.hash!=='#practice:'+id)return;
 app.innerHTML=nav()+`<main class="wrap narrow"><div class="line"><h1>三步精准攻克 · 第 ${x.id} 题　${x.name}</h1>${button('back','← 返回账本','soft')}</div>
 <form id="practice"><section class="panel"><h2><em>01</em> 知识讲解</h2>${cards(p)}</section>
 <section class="panel"><h2><em>02</em> 基础题 · 精品讲义</h2>${basic(p.basic)}</section>
 <section class="panel"><h2><em>03</em> 高考真题 · 高考基础题 <em>${p.quantity} 题</em></h2>
 <p>可多选，按原题要求作答。${p.offset?'已完成 '+p.offset+' 题，本次追加 5 题。':''}${p.quantity>p.pool?'本考点有 '+p.pool+' 题，含复练。':''}</p>
 ${p.questions.map((q,i)=>`<div class="exam">${question(q,p.offset+i)}
 <div class="inline">${[...'ABCDX'].map(v=>`<label><input type="checkbox" name="q${i}" value="${v}">${v==='X'?'不会':v}</label>`).join('')}</div></div>`).join('')}</section>
 <section class="panel line"><label>总用时 ${field('minutes',0,0,1440)} 分钟</label><label>其中学知识 ${field('study',0,0,1440)} 分钟</label><label>其中基础 ${field('basicMinutes',0,0,1440)} 分钟</label><small>剩余用时计入真题</small>
 ${admin?'只读预览 · 不可提交':'<button class="primary">完成并提交 →</button>'}</section></form></main>`;
 $('#practice').onchange=e=>{
  const el=e.target;
  if(el.type==='checkbox'&&el.checked)for(const other of document.getElementsByName(el.name))if((other.value==='X')!==(el.value==='X'))other.checked=false;
 };
 $('#practice').onsubmit=e=>{
  e.preventDefault();
  const form=new FormData(e.target),answers=p.questions.map((_,i)=>form.getAll('q'+i).join(''));
  if(answers.includes('')){
   document.getElementsByName('q'+answers.indexOf(''))[0].focus();return notice('还有题目未作答，也可以勾选「不会」。')
  }
  if([...e.target.querySelectorAll('img')].some(img=>!img.complete||!img.naturalWidth))return notice('题面未完整加载，请检查网络。');
  safe(async()=>{
   const f=await save({kind:'attempt',slot:id,markVersion:s.stats.version,study:+form.get('study'),basicMinutes:+form.get('basicMinutes'),minutes:Number(form.get('minutes')),basic:form.get('basic'),basicId:p.basic.id,ids:p.questions.map(q=>q.id),answers});
   location.hash='ledger';
   modal(f.passed?'达标 · 已清零':'继续攻克 · 追加 5 题',`<p>${dot(f.light)} 真题 ${f.ok} / ${f.n} · ${pct(f.ok,f.n)}%　${colors[f.light]}灯</p>
   <p>基础题答案 ${f.key} · ${f.key===form.get('basic')?'正确':'请复习讲义'}</p>
   <p>${answers.map((v,i)=>v===f.answers[i]?'':'第 '+(i+p.offset+1)+' 题应选 '+f.answers[i]).filter(Boolean).join('，')||'本次真题全部答对'}</p>
   <p>已记录 ${Number(form.get('minutes'))} 分钟</p>${button(f.passed?'close':'practice:'+id,f.passed?'回到账本':'继续 '+(f.n+5)+' 题 →','primary')}`)
  });
 };
}
async function submitMark(body){
 const result=await mark('',body);
 dialog.close();s=await api();draw();$('#results').scrollIntoView({block:'center'});
 const history=$('.mlHistory');if(history)history.open=true;
 notice(result.phase==='pending'?'照片已保存，待初评。可重试或请老师核对。':'系统初评已保存，待老师复核。');
}
async function photo(){
 modal('拍照评改',`<form id="photo"><p>请遮挡姓名、学校和考号，保留题干、作答和批注。每次上传 1 张，最多 25 题，支持 JPG、PNG、WebP，大图自动压缩。</p><div id="archivePick"></div>
 <p><input type="file" name="image" accept="image/jpeg,image/png,image/webp" required></p>
 <p><label>作答用时 ${field('minutes',0,0,1440)} 分钟</label></p><button class="primary">提交初评</button><p role="status"></p></form>`);
 const f=$('#photo'),receipt=crypto.randomUUID();
 const picker=$('#archivePick');
 mark('?archive=1').then(({pages})=>{
  if(!pages.length||!picker.isConnected)return;
  picker.innerHTML=`<p><select aria-label="选择已归档试卷" name="archive"><option value="">上传新照片</option>${pages.map(p=>`<option value="${esc(p.id)}">${esc(p.title)}</option>`).join('')}</select></p>`;
  picker.onchange=()=>{f.elements.image.disabled=!!f.elements.archive.value};
 }).catch(()=>{});
 f.onsubmit=e=>{
  e.preventDefault();const body=new FormData(f);body.set('receipt',receipt);
  const status=f.querySelector('[role=status]'),btn=f.querySelector('button');
  const archive=body.get('archive');
  safe(()=>write(async()=>{
   btn.disabled=true;status.textContent='正在上传与初评…';
   try{
    if(archive)await submitMark({action:'archive',receipt:'archive_'+archive,archive,minutes:+body.get('minutes')});
    else{
     if(body.get('image').size>4194304){
       const {prepareUploadPhoto}=await import('/public/shared/photo-upload.mjs');
       body.set('image',(await prepareUploadPhoto(body.get('image'))).upload);
     }
     await submitMark(body)
    }
   }catch(e){status.textContent=e.message;btn.disabled=false}
  }));
 };
}
async function drill(id){
 const d=await withFormulae(mark('?point='+encodeURIComponent(id)));
 if(location.hash!=='#drill:'+id)return;
 app.innerHTML=nav()+`<main class="wrap narrow"><section class="panel line"><h2>${esc(d.name)} · 单点过关 ${d.questions.length} 题</h2>${button('back','返回账本')}</section>
 <form id="drill">${d.questions.map((q,i)=>`<section class="panel"><b>${i+1} · ${math(q.text)}</b>
 ${q.choices.map((c,j)=>`<p><label><input type="radio" required name="q${i}" value="${'ABCD'[j]}">${math(c)}</label></p>`).join('')}
 <p><label><input type="radio" name="q${i}" value="X">不会</label></p></section>`).join('')}
 <div class="panel line"><label>用时 ${field('minutes',0,0,1440)} 分钟</label><button class="primary">提交单点练习</button></div></form></main>`;
 const receipt=crypto.randomUUID();
 $('#drill').onsubmit=e=>{
  e.preventDefault();const f=new FormData(e.target);
  safe(()=>write(async()=>{
   const answers=d.questions.map((q,i)=>f.get('q'+i));
   const r=await mark('',{action:'drill',point:id,receipt,version:d.version,minutes:+f.get('minutes'),ids:d.questions.map(q=>q.id),answers});
   s=await api();location.hash='ledger';
   const right=r.answers.filter((v,i)=>answers[i]===v).length;
   modal('单点初评 / 待复核',`<p>${right} / ${answers.length} · ${pct(right,answers.length)}%</p><p>${r.answers.map((v,i)=>v===answers[i]?'':'第 '+(i+1)+' 题应选 '+v).filter(Boolean).join('，')||'全部答对'}</p>`)
  }));
 };
}
async function adminDraw(){
 const c=s.config;
 app.innerHTML=`<header><div class="wrap ledgerNav"><a href="/admin/cockpit">← 管理员总控台</a><h1>数学 · 管理员阶段设置</h1></div></header>
 <main class="wrap"><section class="panel line"><label>学生　<select id="student">${people.map(x=>`<option value="${esc(x.sid)}" ${sid===x.sid?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label><a href="/teacher/math-review?sid=${encodeURIComponent(sid)}">数学评改与逐点统计 →</a>${button('back','只读预览学生账本 →','soft')}</section>
 <div class="duo"><section class="panel"><h2>${icon(0)}阶段日期与目标</h2>
 <form id="stage" class="gridform"><label>开始日期<input name="start" required type="date" value="${c.start}"></label>
 <label>结束日期<input name="end" required type="date" value="${c.end}"></label>
 <label>提分目标（分）${field('baseline',c.baseline,1,150)}</label><label>真题题量（题）${field('quantity',c.quantity,1,100)}</label>
 <button class="primary">保存阶段设置</button></form>
 <h2>${icon(2)}老师/管理员布置</h2><form id="push" class="gridform">
 <label class="full">得分靶点<select name="slot" id="choice">${s.items.filter(x=>!x.locked).map(x=>`<option value="${x.id}" ${x.id===selected?'selected':''}>${x.id} · ${x.name}</option>`).join('')}</select></label>
 <label class="full">任务名称<input required name="title" maxlength="60" value="${esc(find(selected).name)}专项训练"></label>
 <label>每天预设（分钟）${field('minutes',find(selected).estimate,1,600)}</label><label>任务天数${field('span',1,1,60)}</label>
 <button class="primary" disabled>推送到今日任务 →</button></form></section>
 <section class="panel" id="lesson">正在读取题目…</section></div>
 <section class="panel"><h2>已布置 · 待完成</h2>${s.tasks.filter(x=>x.source===0).map(t=>`<p>${esc(t.title)}　${t.minutes} 分钟 · ${t.day}</p>`).join('')||'<p>暂无布置</p>'}</section></main>`;
 $('#student').onchange=e=>safe(async()=>{
  const prior=sid;trial=null;sid=e.target.value;
  app.querySelectorAll('button,input,select').forEach(x=>x.disabled=true);
  try{s=await api()}catch(error){sid=prior;await adminDraw();throw error}
  await adminDraw()
 });
 $('#choice').onchange=e=>safe(async()=>{selected=e.target.value;$('#push [name=title]').value=find(selected).name+'专项训练';$('#push [name=minutes]').value=find(selected).estimate;await showLesson()});
 await showLesson()
}
async function showLesson(){
 const id=selected,host=$('#lesson');
 $('#push button').disabled=true;
 const p=await withFormulae(api(id));if(id!==selected||!host.isConnected)return;
 host.innerHTML=`<h2>知识点与题目预览 · 第 ${id} 题</h2>${cards(p)}
 <h3>精品讲义</h3>${basic(p.basic)}<h3>高考基础题 · ${p.quantity} 题</h3>${question(p.questions[0],p.offset)}
 <details><summary>查看其余题面</summary>${p.questions.slice(1).map((q,i)=>question(q,p.offset+i+1)).join('')}</details>`;
 $('#push button').disabled=false;
}
function editor(key,id){
 const x=find(id);
 modal(key==='time'?'编辑用时':'编辑排期分钟数',`<form id="editor" class="inline" data-kind="${key}" data-slot="${id||''}">${x?'':'<select name="bucket" aria-label="用时类别"><option value="study">学知识</option><option value="basic">基础</option><option value="exam">真题</option></select>'}<label>${x?'预计':'今日追加'} ${field('value',x?.estimate??null,1,x?600:1440)} 分钟</label><button class="primary">保存</button></form>`)
}
async function route(){
 if(!s)return;
 const [key,id]=location.hash.slice(1).split(':');
 preview=admin&&['ledger','practice','knowledge','points'].includes(key);
 window.scrollTo(0,0);
 if(admin&&!preview){trial=null;return adminDraw()}
 if(key==='practice'&&find(id)&&!find(id).locked)return practice(id);
 if(key==='knowledge')return knowledge();
 if(key==='points'){app.innerHTML=nav()+'<main class="wrap">'+button('back','← 返回账本','soft')+tables(s.stats)+'</main>';return}
 if(key==='drill'&&!admin)return drill(id);
 draw()
}
const safe=async fn=>{try{await fn()}catch(e){notice(e.message)}};
async function write(fn){
 if(busy)return;busy=true;
 try{await fn()}finally{busy=false}
}
document.addEventListener('click',e=>safe(async()=>{
 const el=e.target.closest('[data-do]');if(!el)return;
 const [k,id]=el.dataset.do.split(':');
 if(k==='close')return dialog.close();
 if(k==='archive')return archive();
 if(k==='photo'&&!admin)return photo();
 if(k==='retry'&&!admin)return write(()=>submitMark({action:'retry',receipt:id}));
 if(k==='daily')return modal('逐日累积账本',Object.entries(s.daily).sort().reverse().map(([d,m])=>`<p class="line">${d}<b>${m} 分钟</b></p>`).join('')||'<p>尚未登记用时</p>',true);
 if(k==='trial')return calculate(false);
 if(k==='sheet')return linkSheet(id);
 if(k==='filter'){filter=Number(id);$('#today').outerHTML=tasks();return}
 if(k==='list'){tab=id==='stage'?'stage':'all';mode=id;$('#targets').outerHTML=list();$('#targets').scrollIntoView();return}
 if(k==='lamp'){lamp=id;knowledge();return}
 if(k==='time'||k==='estimate')return editor(k,id);
 if(k==='check')return write(async()=>{
  const t=s.tasks.find(x=>x.key===id);await save({kind:'check',key:id,slot:t.slot});draw();notice('已打卡 · 历史灯色未变')
 });
 if(k==='knowledge')lamp='all';
 if(dialog.open)dialog.close();
 location.hash=k==='back'?'ledger':el.dataset.do;
}));
document.addEventListener('submit',e=>{
 e.preventDefault();
 const f=e.target;if(['practice','photo','drill'].includes(f.id))return;
 if(f.id==='goal')return calculate(true);
 const data=Object.fromEntries(new FormData(f));
 safe(()=>write(async()=>{
  if(f.id==='editor'){
   const kind=f.dataset.kind;await save({kind,slot:f.dataset.slot,bucket:data.bucket,[kind==='time'?'minutes':'value']:+data.value})
  }else if(f.id==='stage'){
   await save({...data,kind:'stage',baseline:+data.baseline,quantity:+data.quantity})
  }else if(f.id==='push'){
   await save({...data,kind:'push',span:+data.span,minutes:+data.minutes})
  }else return;
  const y=scrollY;await route();window.scrollTo(0,y);notice(f.id==='push'?'已推送到今日任务':'已保存')
 }))
});
window.addEventListener('hashchange',()=>{if(!app.hidden)safe(route)});
async function load(){
 if(admin){
  people=(await api()).people;
  if(!people.length){app.innerHTML='<p>当前没有已开通数学总控台的学生。</p>';return}
  // An explicit administrator preview must stay on the requested student.
  const viewId=location.hash==='#ledger'&&new URLSearchParams(location.search).get('preview')
  const person=viewId?people.find(x=>x.sid===viewId):people[0]
  if(!person)throw Error('该学生不在数学预览范围内。')
  sid=person.sid;
 }
 s=await api();await route()
}
load().catch(e=>{app.innerHTML='<main class="wrap"><section class="panel">'+esc(e.message)+'　<a href="'+(admin?'/admin/cockpit':home)+'">返回总控台 →</a></section></main>'});
})();
