import {subjectDay,submitLinks,homePriority} from './subject-day.js';
import {tagPicker,recordTag,retryList} from './supplement-review.js';
import {microLinks} from './value-queue.js';
import {recommendations,valueClick,valueInput} from './value-pol-chn.js';
import {buildQueue,topCards} from './value-queue.js';
import {goalNote,availability} from './value-core.js';
import {studentDesk as originalDesk} from './student-score.js';
import {content,labels,icons} from './six-content.js';

const API='/api/v1/cockpit/six-subjects';
const esc=x=>String(x??'').replace(/[&<>"']/g,v=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[v]));
const icon=k=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
const fmt=n=>Number.isSafeInteger(n)?(n/100).toLocaleString('zh-CN',{maximumFractionDigits:2}):'—';
const num=n=>String(n).padStart(2,'0');
const clock=t=>num(Math.floor(t/60))+':'+num(t%60);
const pts=s=>/^\d{1,3}(?:\.\d{1,2})?$/.test(s)?+s.split('.')[0]*100+Number((s.split('.')[1]||'').padEnd(2,'0')):null;
const art=(k,op,title)=>'<button type="button" data-five="'+op+'" data-five-subject="'+k+'">'+title+' ↗</button>';
const diagram=`<svg class="sx-map" viewBox="0 0 320 94" role="img" aria-label="上北下南，西侧等高线稀疏，东侧密集">
 <g fill="none" stroke="#39827b" stroke-width="1.5">${Array.from({length:6},(_,i)=>'<ellipse cx="'+(148+i*15)+'" cy="47" rx="'+(120-i*20)+'" ry="'+(43-i*6)+'"/>').join('')}</g>
 <g font-size="12" fill="#193854"><text x="5" y="51">西</text><text x="298" y="51">东</text><text x="298" y="17">北 ↑</text></g></svg>`;
const timelineSvg=`<svg class="sx-timeline-svg" viewBox="0 0 320 78" role="img" aria-label="历史时间轴：1840 鸦片战争，1911 辛亥革命，1949 新中国成立">
 <line x1="22" y1="40" x2="298" y2="40" stroke="#194d77" stroke-width="2.5" stroke-linecap="round"/>
 <circle cx="64" cy="40" r="6" fill="#194d77"/><circle cx="164" cy="40" r="6" fill="#116962"/><circle cx="264" cy="40" r="6" fill="#875119"/>
 <g font-size="12" fill="#152f48" text-anchor="middle">
  <text x="64" y="24" font-weight="700">1840</text><text x="64" y="64">鸦片战争</text>
  <text x="164" y="24" font-weight="700">1911</text><text x="164" y="64">辛亥革命</text>
  <text x="264" y="24" font-weight="700">1949</text><text x="264" y="64">新中国成立</text>
 </g></svg>`;
function rowsFor(k,d){
 const lines=(d.loop?.breakdown?.lines||[]).filter(v=>v.subject===k);
 const blocks=(d.loop?.alignedBlocks||[]).filter(v=>v.subject===k);
 const pack=d.loop?.alignedSubjects?.find(v=>v.subject===k);
 return {lines,blocks,pack};
}
function nav(allowed,key){
 return Object.keys(labels).map(k=>`<button type="button" data-six="${k}" aria-pressed="${key===k}" ${!allowed(k)?'disabled title="未开通本学科"':''}>${icon(k)}${labels[k]}</button>`).join('');
}
const grp=(c,i)=>c.split.filter(x=>i>=x).length;
function board(c,s,ve){
 const sums=c.groups.map((_,i)=>c.limit.reduce((total,n,j)=>total+(grp(c,j)===i?n:0),0));
 const options=c.facets||c.groups;
 const hasVe=Boolean(ve?.targets?.length);
 const axis2Opts=hasVe?ve.axes.target.values:[];
 const sortMode=hasVe?(s.sort||'paper'):'paper';
 const targetByIdx=hasVe?Object.fromEntries(ve.targets.map(t=>[t.skill_index,t])):null;
 const ordered=hasVe&&sortMode==='value'
   ? ve.targets.map(t=>t.skill_index)
   : c.skills.map((_,i)=>i);
 const maxLimit=Math.max(...c.limit);
 return `<div class="sx-between"><h3>卷面靶盘</h3><div class="sx-toggle">
  ${hasVe?`<button type="button" data-sort="value" aria-pressed="${sortMode==='value'}">按最值分</button><button type="button" data-sort="paper" aria-pressed="${sortMode==='paper'}">按卷面序</button>`:''}
  <button type="button" data-bars="0" aria-pressed="${!s.bars}">分布表</button><button type="button" data-bars="1" aria-pressed="${s.bars}">横条图</button></div></div>
 <p class="sx-caption">${c.groups.map((g,i)=>g+' '+sums[i]+' 分').join('　·　')}${hasVe?'　·　可按两组条件筛选':''}</p>
 <div class="sx-filters" role="group" aria-label="${esc(hasVe?ve.axes.primary.label:'题型筛选')}">
  ${hasVe?'<span class="sx-filter-label">'+esc(ve.axes.primary.label)+'</span>':''}
  ${['全部',...options].map((label,i)=>`<button type="button" data-filter="${i-1}" aria-pressed="${s.filter===i-1}">${label}</button>`).join('')}
 </div>
 ${hasVe?`<div class="sx-filters sx-axis2" role="group" aria-label="${esc(ve.axes.target.label)}">
  <span class="sx-filter-label">${esc(ve.axes.target.label)}</span>
  <button type="button" data-axis2="all" aria-pressed="${s.axis2==='all'}">全部靶点</button>
  ${axis2Opts.map(v=>`<button type="button" data-axis2="${esc(v.key)}" aria-pressed="${s.axis2===v.key}">${esc(v.label)}</button>`).join('')}
 </div>`:''}
 <div class="sx-col${hasVe?' sx-col-ve':''}"><span>题型</span><span>${hasVe?'双轴靶点与消灯顺位':'能力靶点'}</span><span>参考分值</span></div>
 ${ordered.map(i=>{
  const skill=c.skills[i],group=grp(c,i),t=targetByIdx?.[i];
  if(s.filter!==-1&&!(c.tags?.[i]||[group]).includes(s.filter))return '';
  if(hasVe&&s.axis2!=='all'&&t?.axis2!==s.axis2)return '';
  const tagsLine=t?`<span class="sx-tags"><em class="sx-stage-badge st${t.stage_rank}">顺位 ${t.stage_rank}</em><em class="sx-vscore">最值 ${t.value_score.toFixed(2)}</em><em class="sx-tag">${esc(t.axis1_labels.join('/'))} × ${esc(t.axis2_label)}</em></span>`:'';
  return `<button type="button" class="sx-row${hasVe?' sx-row-ve':''}" data-skill="${i}" aria-pressed="${s.skill===i}">
    <span class="sx-pill p${group}">${c.groups[group]}</span>
    <span><b>${num(i+1)}　${skill}</b>${tagsLine}${s.bars?'<span class="sx-bar"><i style="width:'+100*c.limit[i]/maxLimit+'%"></i></span>':'<small>'+c.hints[i]+(t?' · 参考系数 '+Math.round(t.effective_chance*100)+'% / 约 '+t.est_minutes+' 分钟':'')+'</small>'}</span>
    <strong>${c.limit[i]} <i>›</i></strong></button>`;
 }).join('')}
 <footer>参考卷型共 ${sums.reduce((a,b)=>a+b)} 分，筛选与排序不改变卷面。分项实测待核定。</footer>`;
}
function valueSection(k,ve,s,hasSchedule){
 const activeCard=ve.micro_cards.find(mc=>mc.card_id===s.microId)||null;
 const microOpen=!hasSchedule||s.microOpen||Boolean(activeCard);
 return `<section class="sx-value" aria-label="最值分推荐消灯顺序与分值杠杆">
  <div class="sx-between">
   <div><h3>推荐消灯顺序与分值杠杆</h3><p class="sx-caption">${esc(ve.formula_label)}（系数为教学参考，含同来源错题加权，不代表个人得分率）</p></div>
   <span class="sx-chip">${esc(ve.axes.primary.label)} × ${esc(ve.axes.target.label)}</span>
  </div>
  <div class="sx-value-stages">
   ${ve.clearing_sequence.map(st=>`<article class="sx-value-card st${st.rank}">
    <div class="sx-between"><span class="sx-stage-badge st${st.rank}">顺位 ${st.rank}</span><em class="sx-vscore">最高最值 ${st.top_value_score.toFixed(2)}</em></div>
    <h4>${esc(st.action_title)}</h4>
    <p class="sx-caption">${esc(st.axis2_label)} · 覆盖 ${fmt(st.total_points_c)} 分 · ${st.target_ids.length} 项靶点</p>
    <p class="sx-leverage">${esc(st.leverage_note)}</p>
    <button type="button" data-jump-stage="${st.rank}">从顺位 ${st.rank} 开始 →</button>
   </article>`).join('')}
  </div>
  <div class="sx-micro" data-no-schedule="${!hasSchedule}">
   <div class="sx-between">
    <div class="sx-micro-head">
     <strong>${!hasSchedule?'今日暂无整块排程 · 推荐单图/易混卡碎片练':'单图 / 易混卡碎片入口'}</strong>
     <span class="sx-caption">2–3 分钟轻练习 · 随手练习不计分、不改灯、不写正式记录</span>
    </div>
    ${hasSchedule?`<button type="button" data-toggle-micro aria-expanded="${microOpen}">${microOpen?'收起碎片卡':'展开碎片卡'}</button>`:''}
   </div>
   ${microOpen?`<div class="sx-micro-tabs">
    ${ve.micro_cards.map(mc=>`<button type="button" data-micro="${esc(mc.card_id)}" aria-pressed="${s.microId===mc.card_id}">${esc(mc.tag)} · ${esc(mc.title)}</button>`).join('')}
   </div>${activeCard?`<div class="sx-micro-drawer" tabindex="-1" role="region" aria-label="${esc(activeCard.title)}">
    <p class="sx-question">${esc(activeCard.prompt)}</p>
    ${activeCard.diagram==='geo_contour'?diagram:activeCard.diagram==='hist_timeline'?timelineSvg:''}
    <div class="sx-options">${activeCard.options.map((opt,i)=>`<button type="button" data-micro-choice="${i}" aria-pressed="${s.microPick===i}"><b>${'ABC'[i]}</b>${esc(opt)}</button>`).join('')}</div>
    ${s.microPick!==null?`<p class="sx-tip" role="status">${s.microPick===activeCard.answer?'判断正确。':'再核对一次。'}${esc(activeCard.explain)}</p>`:''}
    ${s.microPick!==null?tagPicker(k,activeCard.card_id,s,esc):''}
    <footer>单图/易混卡随手练习不计分、不改灯、不写正式记录。</footer>
   </div>`:''}`:''}
  </div>
 </section>`;
}
// Practice-only interaction. Drafts stay scoped to this mounted student and subject.
const chains={
  hist:['按时间先后还原历史事件',['秦统一六国','北宋建立','新航路开辟','洋务运动']],
  geo:['还原平原洪涝的形成过程',['短时强降雨','地表径流增大','河道排水不及','低洼地带积水']],
  politics:['按传导顺序排列下列环节',['降低存款准备金率','可贷资金增加','融资条件改善','投资需求释放']],
  cn:['按原诗顺序还原《登高》前四句',['风急天高猿啸哀','渚清沙白鸟飞回','无边落木萧萧下','不尽长江滚滚来']]
};
const wordCount=notes=>Array.from(notes.join('').replace(/[\s\p{P}]/gu,'')).length;
function chain(k,s){
 const [title,items]=chains[k];
 const done=s.order.length===4;
 return '<div class="sx-chain"><h4>'+title+'</h4><div class="sx-options">'+[2,0,3,1].map(i=>{
   const pos=s.order.indexOf(i);
   return '<button type="button" data-link="'+i+'" aria-pressed="'+(pos>=0)+'"><b>'+(pos<0?'＋':pos+1)+'</b>'+items[i]+'</button>';
 }).join('')+'</div><p class="sx-caption" role="status">'+(done?(s.order.every((v,i)=>v===i)?'顺序正确，试着用自己的话解释各个环节。':'顺序还需调整，点已选项即可撤回。'):'依次点选，已选 '+s.order.length+' / 4 项。')+'</p></div>';
}
// Keep the paper catalogue intact and bind extra short prompts to the ranked skill.
const quickBySkill={
 hist_t3:['某项制度调整后，粮食产量上升。只凭先后顺序能否认定制度调整是唯一原因？',['可以','不能'],1,'时间先后不能单独证明因果，还要排查天气、技术等因素。'],
 geo_t5:['根据下图，怎样概括等高线的空间分布？',['西密东疏','西疏东密','疏密一致'],1,'先定方向，再比较等高线间距。西侧较疏，东侧较密。']
};
function mistakeCard(k,id,s,row,pool){
 if(k==='en'){
   const x=pool.find(t=>t.id===id);
   return x?{id,kind:'english',title:x.title,axes:x.axis+' × '+x.focus,prompt:x.prompt}:null;
 }
 const ve=row.value_engine;
 const mc=ve?.micro_cards.find(t=>t.card_id===id);
 const axes=t=>t.axis1_labels.join('/')+' × '+t.axis2_label;
 if(mc){
   const t=ve.targets.find(t=>t.target_id===microLinks[id]);
   return t?{id,kind:'micro',title:mc.tag,axes:axes(t)}:null;
 }
 const t=ve?.targets.find(t=>t.target_id===id);
 if(t&&s.step===0)return {id,kind:'quick',title:t.name,axes:axes(t),skill:t.skill_index,q:s.q};
 return null;
}
function quickId(k,s){
 if(quickBySkill[s.valueId])return s.valueId;
 return k==='geo'?(s.q===0?'geo_t1':'geo_t6'):(s.q===0?'hist_t1':'hist_t2');
}
function panel(k,c,s,row,d,day){
 const {lines,blocks}=rowsFor(k,d);
 const ve=row.value_engine;
 const hasSchedule=!availability(d,k).optional;
 const activeTarget=ve?.targets?.find(t=>t.skill_index===s.skill)||null;
 if(s.step===0){
  const extra=quickBySkill[s.valueId];
  const q=extra||c.quick[s.q],done=s.pick!==null;
  return `<div class="sx-between"><h3>${c.title}</h3><span class="sx-chip">${extra?'靶点自练':'自练 '+(s.q+1)+' / '+c.quick.length}</span></div>
   ${activeTarget&&s.valueId===activeTarget.target_id?`<p class="sx-tip">${esc(activeTarget.name)} · ${esc(activeTarget.clearing_action)}</p>`:''}<p class="sx-question">${q[0]}</p>${k==='geo'&&!s.q?diagram:''}
   <div class="sx-options">${[...q[1],'不确定'].map((opt,i)=>`<button type="button" data-choice="${i}" aria-pressed="${s.pick===i}"><b>${i===q[1].length?'?':'ABC'[i]}</b>${opt}</button>`).join('')}</div>
   ${done?'<p class="sx-tip" role="status">'+(s.pick===q[2]?'判断正确。':'再核对一次。')+q[3]+'</p>':''}
   ${done&&ve?tagPicker(k,quickId(k,s),s,esc):''}
   <div class="sx-actions"><button type="button" data-next class="sx-primary">下一题 →</button>${art(k,'read','背诵卡片')}</div>
   <footer>随手练习不计分、不改灯。已学卡片 ${row.cards} 张。</footer>`;
 }
 if(s.step===1)return `<h3>今日安排</h3><p class="sx-caption">${esc(d.day)} · 北京时间</p>
   ${blocks.map(x=>'<p class="sx-task"><b>'+clock(x.a)+'–'+clock(x.b)+'</b>'+esc(x.title)+'</p>').join('')}
   ${lines.map(x=>'<p class="sx-task"><b>'+(['教师任务','背诵','练习','考点','周考验收','错题复测'][x.step]||'学习')+'</b>'+x.completed+' / '+x.count+' 项 · '+x.minutes+' 分钟</p>').join('')||'<p>今天暂无本科整块排程，可用上方推荐做碎片练习。</p>'}
   <div class="sx-actions">${ve&&!hasSchedule?'<button type="button" data-open-micro class="sx-primary">进入单图/易混卡碎片练 ↑</button>':''}${art(k,'read','背诵卡片')}${art(k,'study','基础学习')}</div>`;
 if(s.step===2)return `<h3>${c.steps[2]}</h3><p class="sx-tip">自查重点 · ${c.skills[s.skill]}${activeTarget?`（顺位 ${activeTarget.stage_rank} · 最值 ${activeTarget.value_score.toFixed(2)} · ${esc(activeTarget.axis1_labels.join('/'))} × ${esc(activeTarget.axis2_label)}）`:''}<br>${activeTarget?esc(activeTarget.clearing_action):c.hints[s.skill]}</p>
   ${chain(k,s)}<h4>材料练笔</h4><p>${c.material}</p><div class="sx-outline">${c.outline.map((title,i)=>`<label>${i+1}　${title}<textarea rows="2" data-note="${i}" maxlength="1200" placeholder="写下你的思路">${esc(s.notes[i])}</textarea></label>`).join('')}</div>
   <footer><span data-count>${wordCount(s.notes)}</span> 字 · 草稿仅保留在本页，未送审。已学基础题 ${row.practice} 道。</footer><div class="sx-actions">${art(k,'study','继续学题')}${art(k,'practice','闭卷练习')}</div>`;
 if(s.step===3)return `<h3>${c.steps[3]}</h3><p class="sx-caption">自查清单 · 仅本页勾选${k==='geo'?' · 顺位 3：失分归因回挂错题':''}</p>
   <div class="sx-options">${c.causes.map((x,i)=>'<button type="button" data-cause="'+i+'" aria-pressed="'+s.causes.has(i)+'">'+(s.causes.has(i)?'✓ ':'＋ ')+x+'</button>').join('')}</div>
   <h4>近期错题记录</h4>${row.mistakes.map(x=>'<p class="sx-task"><b>'+esc(x.day)+'</b>'+({recitation:'背诵卡片',practice:'基础练习',weekly:'周考'}[x.source]||'专项练习')+'</p>').join('')||'<p>近期没有本科错题记录。</p>'}
   <div class="sx-actions">${art(k,'review','打开复盘')}</div>`;
 return `<h3>套卷与复核</h3>${submitLinks(row)}<p>${c.pacing}</p>
  <div class="sx-actions">${art(k,'history','历次周考')}</div>
  <h4>登记卷面原始分</h4>
  ${!s.receipt&&row.pendingTitle?'<p class="sx-tip">最近待核 · '+esc(row.pendingTitle)+'（不计分）</p>':''}
  ${!row.report?'<p>请联系老师确认冲刺档案与登记权限。</p>':s.receipt?'<p class="sx-tip" role="status">已登记待核，不改变正式成绩、预测分或灯色。</p><button type="button" data-new>登记另一张试卷</button>':
   `<form data-report><label>考试名称<input required name="title" maxlength="64" value="${esc(s.form.title)}"></label>
    <label>考试日期<input required type="date" name="exam_day" value="${esc(s.form.exam_day||day)}" max="${esc(day)}"></label>
    <div class="sx-pair"><label>原始得分<input required inputmode="decimal" name="points" value="${esc(s.form.points)}"></label><label>满分<input required inputmode="decimal" name="maximum" value="${esc(s.form.maximum??fmt(row.max_score_c))}"></label></div>
    <p class="sx-caption">仅登记本人原始分，待人工复核。请勿填写赋分。</p><button class="sx-primary" ${s.busy?'disabled':''}>提交待核</button><p role="status">${esc(s.message)}</p></form>`}`;
}

export function studentDesk(host){
 const session=()=>window.MingshiV2Api?.getSessionAuth?.();
 const sid=session()?.studentId;
 if(!sid||session()?.role!=='student'||location.pathname.replace(/\/$/,'')!=='/student/cockpit')throw Error('请重新登录。');
 let current='home', native, data, catalog, disposed=false, seq=0, lastDrawn;
 const state=new Map();
 let queue;
 const advice={get note(){return goalNote(data?.loop?.goals)},home:()=>homePriority(catalog?.rows||[],data)};
 function wordCounts(){
   if(!allowed('en'))return {};
   try{return JSON.parse(localStorage.getItem('en-cockpit/v1/'+encodeURIComponent(sid)+'/wbMeta'))||{}}catch{return {}}
 }

 const live=()=>!disposed&&host.isConnected&&session()?.studentId===sid&&session()?.role==='student';
 const allowed=k=>k==='home'||catalog?.rows.some(r=>r.subject===k);
 host.classList.add('score-desk','sx');
 host.setAttribute('aria-label','全科学习驾驶舱');
 host.innerHTML='<nav class="sx-nav" aria-label="六科切换"></nav><div class="sd-day"></div><details class="sd-extra"><summary>选练与错因记录</summary><div class="v-area"></div></details><div class="sx-native"></div><div class="sx-body" role="region" aria-label="学科工作台">正在读取学科权限…</div>';
 const [tabs,dayView,extra,old,body]=host.children;
 const area=extra.querySelector('.v-area');
 const get=k=>{
   if(!state.has(k))state.set(k,{step:0,filter:-1,axis2:'all',sort:'paper',bars:false,skill:0,q:0,pick:null,notes:[],order:[],causes:new Set(),form:{},microOpen:false,microId:null,microPick:null});
   return state.get(k);
 };
 function paint(){
   if(!live()||!catalog)return;
   const k=current,c=content[k],s=get(k),row=catalog.rows.find(r=>r.subject===k);
   tabs.innerHTML=nav(allowed,k);
   dayView.hidden=!row;
   dayView.innerHTML=row?subjectDay(row,data):'';
   extra.hidden=area.hidden=k==='home'||!!row?.value_plan;
   if(host.dataset.subject!==k)extra.open=false;
   area.innerHTML=area.hidden?'':topCards(queue.bySubject[k],availability(data,k),s.valueId,queue.pools[k],s)+retryList(k,s,esc);

   host.dataset.subject=k;
   old.hidden=!!c;body.hidden=!c;
   if(!c && lastDrawn!==data){native.update(data);lastDrawn=data}
   const route=c?'home':k;

   const b=old.querySelector('[data-hub-view="'+route+'"]');
   if(b?.getAttribute('aria-pressed')==='false')b.click();
   for(const el of old.querySelectorAll('[data-hub-subject]')){
     const key=el.dataset.hubSubject;
     if(key==='*')continue;
     el.disabled=!allowed(key);
     const tag=el.querySelector('.hub-subj-tag');
     if(tag)tag.textContent=el.disabled?'暂未开通':'进入'+labels[key]+'专舱 →';
     el.classList.toggle('is-ready',!el.disabled);
     if(el.disabled)for(const info of el.querySelectorAll('.hub-subj-score,.hub-subj-meta'))info.textContent='—';
   }
   if(!c){
     body.replaceChildren();
     const audio=old.querySelector('[data-sc=audio]');
     if(audio&&k==='math')old.querySelector('.sc-tools')?.append(audio);
     return;
   }
   const ve=row.value_engine;

   const hasSchedule=!availability(data,k).optional;
   const stepsHtml='<nav class="sx-steps" aria-label="学科五步">'+c.steps.map((name,i)=>'<button type="button" data-step="'+i+'" aria-pressed="'+(s.step===i)+'"><i>'+num(i+1)+'</i>'+name+'</button>').join('')+'</nav>';
   if(ve){
     body.innerHTML=
       '<section class="sx-board sx-board-top">'+board(c,s,ve)+'</section>'+
       valueSection(k,ve,s,hasSchedule)+
       stepsHtml+
       '<section class="sx-panel sx-panel-wide" tabindex="-1">'+panel(k,c,s,row,data,catalog.day)+'</section>';
     return;
   }
   body.innerHTML='<details class="sd-extra" '+(s.value?.active||s.value?.more?'open':'')+'><summary>专项选练</summary>'+recommendations(k,row,hasSchedule?availability(data,k).minutes:0,s,queue.bySubject[k])+'</details>'+stepsHtml+
     '<div class="sx-grid"><section class="sx-board">'+board(c,s,null)+'</section><section class="sx-panel" tabindex="-1">'+panel(k,c,s,row,data,catalog.day)+'</section></div>';
 }
 function select(key,push=true){
   if(!live()||!catalog||!allowed(key))return;
   if(key==='math' && (push || !new URL(location.href).searchParams.has('classic'))){
     location.assign('/student/math-ledger');return;
   }
   current=key;
   if(push){
    const url=new URL(location.href);
    if(key==='home')url.searchParams.delete('subject');else url.searchParams.set('subject',key);
    if(url.href!==location.href)history.pushState(history.state,'',url);
   }
   paint();window.scrollTo({top:0,behavior:'instant'});
 }
 function pick(k,x){
   if(!allowed(k)||!x)return;
   const s=get(k);
   s.valueId=x.id;
   let target='.v-recall';
   if(k==='hist'||k==='geo'){
     if(x.optional){
       s.microOpen=true;s.microId=x.id;s.microPick=null;target='.sx-micro-drawer';
     }else{
       s.filter=-1;s.axis2='all';s.skill=x.skill;s.step=x.step;
       if(s.step===0){s.q=x.skill===1&&k==='hist'?1:0;s.pick=null}
       target='.sx-panel';
     }
   }
   if(k==='cn'||k==='politics'){
     if(k!==current)select(k);
     valueClick(s,'open:'+x.id);target='.vp-drill';
   }
   if(k!==current)select(k);else paint();
   if(k==='math'||k==='en')extra.open=true;
   const dest=host.querySelector(target);
   dest?.scrollIntoView({block:'center'});dest?.focus({preventScroll:true});
 }
 function click(e){
   if(!live()||!catalog)return;
   const b=e.target.closest('button');
   if(!b||b.disabled)return;
   if('dayReview' in b.dataset){
     window.MingshiV2Components.ArtLearning.reviewDue(current);return;
   }
   if('daySkill' in b.dataset){
     const s=get(current);
     s.filter=-1;s.axis2='all';s.step=2;s.skill=Number(b.dataset.daySkill);s.valueId=null;
     if(s.value)s.value.active=null;
     paint();
     body.querySelector('.sx-panel')?.scrollIntoView({block:'start'});return;
   }
   if('dayEn' in b.dataset){
     if(!old.querySelector('.en-tabs')){
       b.textContent=old.querySelector('[data-en-retry]')?'下方重试':'加载中，再点';return;
     }
     const slot=b.dataset.dayEn;
     old.querySelector('[data-en-step="'+(slot==='listening'?'listening':'practice')+'"]')?.click();
     old.querySelector('[data-en-slot="'+slot+'"]')?.click();
     (old.querySelector('.en-tabs')||old).scrollIntoView({block:'start'});return;
   }
   if('loss' in b.dataset||'revisit' in b.dataset){
     e.stopPropagation();
     const k=current,s=get(k),row=catalog.rows.find(r=>r.subject===k);
     const pool=queue.pools[k];
     if(!row||!['hist','geo','en'].includes(k))return;
     if('loss' in b.dataset){
       const card=mistakeCard(k,b.dataset.noteFor,s,row,pool);
       recordTag(k,s,card,+b.dataset.loss);
       paint();
       const focus=host.querySelector('[data-note-for="'+CSS.escape(b.dataset.noteFor)+'"][data-loss="'+CSS.escape(b.dataset.loss)+'"]');
       focus?.focus({preventScroll:true});
       // Keep the edited card visible when the first retry link changes layout.
       focus?.scrollIntoView({block:'nearest'});
       return;
     }
     const item=s.errors?.get(b.dataset.revisit);
     if(!item)return;
     if(item.kind==='english'){
       const x=pool.find(t=>t.id===item.id&&t.prompt===item.prompt);
       if(x)pick(k,x);
       return;
     }
     if(item.kind==='micro'){
       s.microOpen=true;s.microId=item.id;s.microPick=null;
     }else{
       s.step=0;s.q=item.q;s.skill=item.skill;s.valueId=item.id;s.pick=null;
     }
     paint();
     const dest=body.querySelector(item.kind==='micro'?'.sx-micro-drawer':'.sx-panel');
     dest?.scrollIntoView({block:'center'});dest?.focus({preventScroll:true});
     return;
   }
   if('valueGo' in b.dataset){
     e.stopPropagation();
     const k=b.dataset.valueGo;
     const head=queue.bySubject[k]?.[0];
     if(head&&head.id===b.dataset.head)pick(k,head);
     return;
   }
   if('pool' in b.dataset){
     e.stopPropagation();pick(current,queue.pools[current]?.[+b.dataset.pool]);return;
   }
   if('valuePick' in b.dataset){
     e.stopPropagation();
     pick(current,queue.bySubject[current]?.[+b.dataset.valuePick]);return;
   }
   if('valueWork' in b.dataset){
     e.stopPropagation();
     const x=queue.pools[current]?.find(t=>t.id===get(current).valueId);
     if(!x)return;
     if(current==='math')old.querySelector('.sc-path [data-step="'+x.step+'"]')?.click();
     if(current==='en'){
       if(!old.querySelector('.en-steps')){
         b.textContent=old.querySelector('[data-en-retry]')?'英语专舱加载失败，请在下方重试':'正在加载，请稍后再点';
         return;
       }
       b.textContent='打开'+x.axis+' →';
       if(x.step==='grammar'){
         old.querySelector('[data-en-slot=grammar]')?.click();
         if(!old.querySelector('.en-sublights'))old.querySelector('[data-en-sublights]')?.click();
         old.querySelector('.en-sublights')?.scrollIntoView({block:'center'});
       }else old.querySelector('[data-en-step="'+x.step+'"]')?.click();
     }
     return;
   }
   const key=b.dataset.six||b.dataset.hubSubject||(b.hasAttribute('data-en-back')?'home':'');
   if(key&&key!=='*'){e.stopPropagation();select(key);return}
   if(key==='*'){
     if(!allowed('math')){e.stopPropagation();return}
     current='math';queueMicrotask(paint);return
   }
   if(b.hasAttribute('data-hub-view')){
     if(!allowed(b.dataset.hubView)){e.stopPropagation();return}
     if(e.isTrusted){e.stopPropagation();select(b.dataset.hubView)}
     return;
   }
   if(!body.contains(b)||b.hasAttribute('data-five'))return;
   const s=get(current),v=b.dataset;
   if('vp' in v){
     valueClick(s,v.vp);paint();
     const target=v.vp.startsWith('open:')?'.vp-drill':v.vp==='close'?'.vp':'';
     if(target){const el=body.querySelector(target);el?.scrollIntoView({block:'nearest'});el?.focus({preventScroll:true})}
     else if(!e.detail)body.querySelector('[data-vp="'+CSS.escape(v.vp)+'"]')?.focus({preventScroll:true});
     return;
   }
   if(('step' in v||'skill' in v)&&s.value)s.value.active=null;
   const row=catalog.rows.find(r=>r.subject===current);
   const ve=row?.value_engine;
   let focus=false,focusMicro=false;
   if('step' in v){if(s.step!==+v.step){s.valueId=null;s.pick=null}s.step=+v.step;focus=true}
   else if('filter' in v)s.filter=+v.filter;
   else if('axis2' in v)s.axis2=v.axis2;
   else if('sort' in v)s.sort=v.sort;
   else if('bars' in v)s.bars=v.bars==='1';
   else if('skill' in v){s.valueId=null;s.skill=+v.skill;s.step=2;focus=true}
   else if('jumpStage' in v && ve){
     const st=ve.clearing_sequence.find(x=>x.rank===+v.jumpStage);
     if(st){s.valueId=st.top_target_id;s.pick=null;s.q=0;s.skill=st.top_skill_index;s.step=st.recommended_step;focus=true}
   }
   else if('toggleMicro' in v){s.microOpen=!s.microOpen;if(!s.microOpen)s.microId=null}
   else if('openMicro' in v && ve){
     s.microOpen=true;s.microId=s.microId||ve.micro_cards[0]?.card_id||null;s.microPick=null;focusMicro=true;
   }
   else if('micro' in v){
     s.microOpen=true;
     if(s.microId===v.micro){s.microId=null;s.microPick=null}
     else{s.microId=v.micro;s.microPick=null}
   }
   else if('microChoice' in v)s.microPick=+v.microChoice;
   else if('link' in v){
     const n=+v.link;
     if(s.order.includes(n))s.order=s.order.filter(i=>i!==n);else s.order.push(n);
   }
   else if('choice' in v)s.pick=+v.choice;
   else if('next' in v){s.valueId=null;s.pick=null;s.q=(s.q+1)%content[current].quick.length}
   else if('cause' in v){const i=+v.cause;s.causes.has(i)?s.causes.delete(i):s.causes.add(i)}
   else if('new' in v){s.receipt=null;s.form={};s.message=''}
   else return;
   paint();
   if(focusMicro){
     body.querySelector('.sx-micro')?.scrollIntoView({block:'center'});
   }else if(focus && (innerWidth<950||ve||body.querySelector('.sx-panel').getBoundingClientRect().top<0)){
     body.querySelector('.sx-panel').scrollIntoView({block:'start'});
     body.querySelector('.sx-panel').focus({preventScroll:true});
   }else if(e.detail===0){
     const control=['step','filter','axis2','sort','bars','skill','link','cause','choice','next','micro','microChoice'].find(n=>n in v);
     if(control)body.querySelector('[data-'+control+'="'+CSS.escape(v[control])+'"]')?.focus({preventScroll:true});
   }
 }
 area.onchange=()=>{
   const filters=[...area.querySelectorAll('[data-axis]')];
   const buttons=[...area.querySelectorAll('[data-pool]')];
   for(const b of buttons){
     const x=queue.pools[current][+b.dataset.pool];
     b.hidden=filters.some(f=>f.value&&x[f.dataset.axis]!==f.value);
   }
   area.querySelector('.v-filters p').hidden=buttons.some(b=>!b.hidden);
 };
 function input(e){
   if(!body.contains(e.target)||!live())return;
   const s=get(current),field=e.target;
   if('vpField' in field.dataset){valueInput(s,field);return}
   if(field.hasAttribute('data-note')){s.notes[+field.dataset.note]=field.value;body.querySelector('[data-count]').textContent=wordCount(s.notes)}
   if(field.form?.matches('[data-report]'))s.form[field.name]=field.value;
 }
 async function send(e){
   if(!e.target.matches('[data-report]'))return;
   e.preventDefault();
   const key=current,s=get(key);
   if(!live()||s.busy||!allowed(key))return;
   const form=e.target,fields=Object.fromEntries(new FormData(form));
   s.form=fields;s.busy=true;form.querySelector('button').disabled=true;
   try{
     const r=await fetch(API,{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({subject:key,title:fields.title,exam_day:fields.exam_day,score_basis:'raw',max_score_c:pts(fields.maximum),total_score_c:pts(fields.points)})});
     const result=await r.json();
     if(r.status===401||r.status===403){void reload();return}
     if(r.status===202&&result.ok===true&&result.pendingReview===true&&typeof result.receipt==='string'&&result.receipt.trim()&&
       typeof result.duplicate==='boolean'&&typeof result.message==='string'&&result.message.trim())s.receipt=result.receipt;else s.message=result.message||'请核对登记信息。';
   }catch{s.message='暂未确认保存，请保留原输入。'}
   finally{s.busy=false;if(live()&&key===current)paint()}
 }
 function fromUrl(){const k=new URL(location.href).searchParams.get('subject');select(allowed(k)?k:'home',false)}
 async function reload(){
   const id=++seq;
   try{
     const r=await fetch(API,{credentials:'same-origin',cache:'no-store'});
     if(!r.ok){if(r.status===401||r.status===403)state.clear();throw Error()}
     const next=await r.json();
     if(!live()||seq!==id)return;
     const first=!catalog;
     const changed=catalog&&catalog.rows.map(r=>r.subject+r.report).join()!==next.rows.map(r=>r.subject+r.report).join();
     catalog=next;
     queue=buildQueue(next.rows,data,wordCounts());
     const tagged=state.get('en')?.errors;
     if(tagged)for(const [id,t] of tagged)if(!queue.pools.en?.some(x=>x.id===id&&x.prompt===t.prompt))tagged.delete(id);
     if(first){
       const k=new URL(location.href).searchParams.get('subject');
       if(k==='math'&&allowed(k)&&!new URL(location.href).searchParams.has('classic')){location.replace('/student/math-ledger');return}
       current=allowed(k)?k:'home';
       if(k&&!allowed(k)){const u=new URL(location.href);u.searchParams.delete('subject');history.replaceState(history.state,'',u)}
       native=originalDesk(old,advice);
     }
     const revoked=!allowed(current);
     for(const key of state.keys())if(!allowed(key))state.delete(key);
     if(revoked)current='home';
     if(first||changed||revoked||!body.contains(document.activeElement))paint();
     if(first&&current==='math'){
       const step=new URL(location.href).searchParams.get('ledgerStep');
       if(/^[0-4]$/.test(step||''))old.querySelector('.sc-path [data-step="'+step+'"]')?.click();
     }
   }catch{
     if(!live()||seq!==id)return;
     native?.dispose();native=null;lastDrawn=null;catalog=null;old.replaceChildren();tabs.replaceChildren();area.replaceChildren();dayView.replaceChildren();extra.hidden=true;queue=null;body.hidden=false;
     body.innerHTML='<p role="alert">暂时无法读取学科权限和记录。<button type="button" data-retry>重新读取</button></p>';
     body.querySelector('button').onclick=reload;
   }
 }
 const sync=()=>host.parentElement?.classList.toggle('sc-show-course',old.classList.contains('sc-show-course')&&!old.hidden);
 const observer=new MutationObserver(sync);observer.observe(old,{attributes:true,attributeFilter:['class','hidden']});
 host.addEventListener('click',click,true);body.addEventListener('input',input);body.addEventListener('submit',send);
 window.addEventListener('popstate',fromUrl);
 return {update(d){data=d;void reload()},begin(task){native?.begin(task)},dispose(){
   disposed=true;seq++;native?.dispose();state.clear();observer.disconnect();window.removeEventListener('popstate',fromUrl);
   host.removeEventListener('click',click,true);body.removeEventListener('input',input);body.removeEventListener('submit',send);
 }};
}
