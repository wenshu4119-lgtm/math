// Shared by the five views. Counters always come from the same plan as the action buttons.
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clean=s=>esc(s).replace(/AI\s*批改|迁移|建表|D1|R2|403|409|ROI|候选池|熔断|防剧透|按单位时间提分排序|user_en_radiation_pool|art_100d_items/gi,'');
const labels={cn:'语文',en:'英语',math:'数学',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物','*':'全科'};
const subjects=ks=>Object.fromEntries(ks.map(k=>[k,labels[k]||'课程']));
const tags=['已排作业','背诵','基础练习','考点过关','周考','复测'];
const progress={todo:'待解决',working:'复盘中',checking:'待核验',original:'原题已跨日过关',stable:'同类连过已稳',again:'回炉',submitted:'已补交'};
const sources={weekly:'周考',homework:'课堂作业',practice:'日常练习',overdue:'逾期',recitation:'背诵',handout:'讲义回填',mock:'模拟考'};
const reasons=['盲区丢分','回生丢分','执行损耗','策略损耗'];
const colors={red:'红灯',yellow:'黄灯',green:'绿灯',gray:'灰灯',locked:'战略暂缓'};
const titles=['背诵过关','基础训练','考点过关','错题复盘','周考验收'];
const sum=xs=>xs.reduce((n,t)=>n+t.minutes,0);
const fmt=v=>Number.isFinite(v)?v+' 分':'待核分';
const dateTime=ts=>ts?new Date(ts*1000+28800000).toISOString().slice(0,16).replace('T',' '):'未标明';
const when=n=>String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
const pick=(k,label,values,value,all='全部')=>`<label>${label}<select data-wb-filter="${k}">${all?'<option value="">'+all+'</option>':''}${Object.entries(values).map(([v,name])=>'<option value="'+esc(v)+'"'+(value===v?' selected':'')+'>'+esc(name)+'</option>').join('')}</select></label>`;
const taskLink=(id,text)=>'<a href="/student/cockpit?special=1&amp;homework='+encodeURIComponent(id)+'">'+text+' →</a>';
const actions=(pairs)=>'<div class="wb-actions">'+pairs.map(([v,label])=>'<button type="button" data-five="'+v+'">'+label+'</button>').join('')+'</div>';
const sourceName=t=>t.track==='teacher'&&t.author==='teacher'?'老师布置的作业':t.track==='system'?'系统规划任务':t.author==='admin'?'总规划师定制':'来源未标';
const pager=(n,more)=>n===1&&!more?'':`<div class="wb-actions"><button data-wb="prev" ${n===1?'disabled':''}>上一页</button> 第 ${n} 页 <button data-wb="next" ${more?'':'disabled'}>下一页</button></div>`;
const tile=(head,body,button='')=>`<div class="wb-tile"><div><b>${head}</b><small>${body}</small></div>${button}</div>`;
const cluster=(heading,body)=>'<div class="wb-cluster"><h3>'+heading+'</h3>'+body+'</div>';

export function station(t){
 if(t.kind==='card')return 0;
 if(t.kind==='weekly')return 4;
 if(t.kind==='homework')return t.color==='red'&&!t.done?3:1;
 if(t.kind==='review')return t.reason==='未作答'||t.why==='跨日复测'?2:3;
 if(t.phase==='timed'||t.phase==='retest')return 2;
 return String(t.focus||'').startsWith('wrong:')?3:1;
}
export function overview(d){
 const {breakdown:b,schedule:s,lessons}=d.loop;
 if(!b)return '';
 const m=b.total,percent=m.minutes?Math.floor(100*m.credited/m.minutes):0;
 const slots=[...s.slots.flatMap(x=>x.times.map(([a,b])=>({a,b,kind:x.type==='fixed'?'作业时段':x.type==='course'?'课程计划':'推荐自习'}))),
   ...s.other.map(x=>({...x,kind:x.type==='teacher'?'作业时段':'课程计划'})),
   ...lessons.filter(x=>x.day===d.day&&x.status!=='cancelled').map(x=>({...x,kind:labels[x.subject]||'正课',fixed:true}))];
 const inOrder=[];
 for(const row of slots.sort((a,b)=>a.a-b.a)){
   const prev=inOrder.at(-1);
   if(!row.fixed&&prev?.kind===row.kind&&prev.b===row.a)prev.b=row.b;
   else inOrder.push({...row});
 }
 return `<section class="wb-overall" aria-label="整体时间与完成进度">
   <div class="wb-progress"><strong>今日总进度</strong><b>已完成 ${m.completed} 项 / ${m.credited} 分钟（${percent}%）</b><span>未完成 ${m.count-m.completed} 项 / ${m.minutes-m.credited} 分钟</span><progress value="${m.credited}" max="${m.minutes||1}"></progress></div>
   <div class="wb-breakdown"><b>${m.minutes} 分钟 ＝ 靶点 ${b.focus.minutes} ＋ 其余 ${b.extra.minutes} 分钟</b>
     <span>${tags.map((tag,i)=>{
       const rows=b.lines.filter(t=>t.step===i);
       return rows.length?tag+' '+sum(rows)+(rows.some(t=>t.subject!=='*')?'（'+rows.map(r=>esc((labels[r.subject]||'课程').slice(0,1))+r.minutes).join('、')+'）':''):'';
     }).filter(Boolean).join(' · ')}${b.lines.length?' 分钟':''}${s.shared?' · 复测等重复 '+s.shared+' 分钟只计一次':''}</span></div>
   <div class="wb-axis">${inOrder.map(t=>'<span class="'+(t.fixed?'wb-class':'')+'">'+when(t.a)+'–'+when(t.b)+' '+esc(t.kind)+'</span>').join('')||'今日暂无已排时段'}${s.deferred?'<span>待另排 '+s.deferred+' 分钟</span>':''}</div>
 </section>`;
}
export function benchHead(i,d,group){
 if(i<0)return '';
 const done=group.filter(t=>t.done).length;
 const extras=d.loop.breakdown?.lines.filter(t=>t.step===i+1)||[];
 const extra=extras.length?' · 原课另排 '+sum(extras)+' 分钟':'';
 const guide=[
   '今日共需背诵 '+(group.length+extras.reduce((n,g)=>n+g.count,0))+' 项（约 '+(sum(group)+sum(extras))+' 分钟 · 已完成 '+(done+extras.reduce((n,g)=>n+g.completed,0))+' / 未完成 '+(group.length-done+extras.reduce((n,g)=>n+g.count-g.completed,0))+'） · 其中靶点 '+group.length+' 项 / '+sum(group)+' 分钟',
   '先练今日靶点，再核对老师作业'+extra,
   '今日跨日复测与考点过关'+extra,
   '今日前债与原题订正 · 历史记录可按来源筛选',
   d.loop.assessment.calendar?'第 '+d.loop.assessment.number+' 周 · '+d.loop.assessment.calendar+(d.day<d.loop.assessment.calendar?' 待开启':' · 请查看考试安排'):'本周验收安排'
 ];
 return '<div class="wb-intro"><b>'+titles[i]+'</b><span>'+guide[i]+'</span></div>';
}
export function taskMeta(t,d){
 if(t.kind==='card'){
   const card=d.loop.cards?.find(x=>x.id===t.id);
   return '<small class="wb-note">'+(card?.blanks?card.blanks+' 空 · ':'')+(t.slot?'支撑第 '+esc(t.slot)+' 题 · '+clean(t.topic)+'，先记核心定义与公式':'按本课知识板块复习')+'</small>';
 }
 if(t.kind==='bank'&&station(t)===1)return '<small class="wb-note">总规划师定制 · 系统按目标选题</small>';
 return '';
}
function recite(d){
 const other=d.loop.breakdown?.lines.filter(x=>x.step===1)||[];
 const groups=other.map(g=>{
   const rows=d.loop.cards.filter(c=>c.subject===g.subject&&c.minutes&&!d.items.some(t=>t.kind==='card'&&t.id===c.id)).sort((a,b)=>a.seq-b.seq);
   return '<details class="wb-cards"><summary>'+esc(labels[g.subject])+' · '+g.count+' 项 · '+g.minutes+' 分钟 · 已学 '+g.completed+' 项</summary>'+
    rows.map(c=>tile('Day '+c.day+' · 第 '+c.seq+' 张'+(c.learned?' · 已学':''),
      c.minutes+' 分钟'+(c.blanks?' · '+c.blanks+' 空':'')+' · '+(c.slots.map(t=>'第 '+esc(t.slot)+' 题 '+clean(t.topic)).join(' / ')||'原课背诵，未绑定卷面题位'),
      '<button data-five="read" data-five-subject="'+esc(c.subject)+'" data-five-ref="'+esc(c.id)+'" data-five-day="'+c.day+'">先学卡片</button>')).join('')+
    (rows.length?'':'<button data-five="read" data-five-subject="'+esc(g.subject)+'">打开本科卡片</button>')+'</details>';
 }).join('');
 return cluster('背诵工具',actions([['read','先学卡片'],['recitation','闭卷检测'],['recitation-calendar','过关日历'],['classics','古诗文过关']])+
  '<p>已学只记阅读进度。标注的空数来自卡面，不折算成单词数。</p>')+
  (groups?cluster('原课另排 · 不含上面的靶点卡',groups):'');
}
function lessons(data,d){
 const store=window.MingshiV2Store,stage=store.getState().stage;
 const rates=new Map(data.rates.map(row=>[row.node,row]));
 const results=[];
 store.getAllNodesForStage(stage,'all').forEach((p,sortOrder)=>{
   const info=store.getNodeLightInfo(p.nodeId,{...p,sortOrder});
   if(!data.subjects.includes(p.subjectKey))return;
   const rate=rates.get(p.nodeId),color=info.lockedGray?'locked':info.light;
   const slots=data.nodes[p.nodeId]||[];
   results.push({color,subject:p.subjectKey,chapter:p.chapterTitle,title:p.title||p.nodeTitle||'考点',
     label:info.lockedGray?'暂缓':info.label,slots,node:p.nodeId,
     rate:rate?.total?'最近题库 '+Math.floor(rate.correct*100/rate.total)+'%':Number.isFinite(info.accuracy)?'当前正确率 '+Math.floor(info.accuracy)+'%':'暂无得分率'});
 });
 return results;
}
function renderNodes(rows,f,page){
 const shown=rows.filter(t=>(!f.subject||f.subject===t.subject)&&(!f.color||f.color===t.color));
 let chapter='';
 const content=shown.slice((page-1)*20,page*20).map(r=>{
   const name=labels[r.subject]+' · '+(r.chapter||'本册考点');
   const split=name===chapter?'':'<h4>'+clean(name)+'</h4>';chapter=name;
   const level=r.slots.map(s=>'第 '+s.slot+' 题 · T'+s.tier).join(' / ');
   const url='/knowledge?'+new URLSearchParams({band:'art',sub:r.subject,node:r.node});
   return split+tile('<i class="sc-dot sc-'+(r.color==='locked'?'gray':r.color)+'"></i>'+clean(r.title),esc(colors[r.color])+' · '+clean(r.label)+' · '+esc(r.rate)+' · '+(level?clean(level):'未标档位'),'<a href="'+esc(url)+'">看资料 →</a>');
 }).join('');
 return cluster('分科考点目录 · '+shown.length+' 个','<div class="wb-filters">'+pick('subject','科目',subjects([...new Set(rows.map(r=>r.subject))]),f.subject)+pick('color','状态',colors,f.color)+'</div>'+
   (content||'<p>此筛选下暂无考点，可切回全部。</p>')+pager(page,shown.length>page*20));
}
function renderMistakes(data,f){
 const filters=pick('subject','科目',subjects(data.subjects),f.subject)+pick('source','来源',sources,f.source)+
   pick('reason','失分四归因',{...Object.fromEntries(reasons.map(v=>[v,v])),unknown:'未归因'},f.reason)+pick('progress','解决情况',progress,f.progress);
 const rows=data.rows.map(r=>{
   const title=r.kind==='late'?'逾期作业（非错答）':r.paperSlot?'第 '+esc(r.paperSlot)+' 题':
     r.kind==='weekloss'?'周考失分':r.seq?'Day '+esc(r.place)+' · 第 '+esc(r.seq)+(r.kind==='100d'?' 卡':' 题'):'原题记录';
   const src=sources[r.source]||'来源未标';
   const sub=[r.day,src,r.blank===1?'未作答':r.blank===0?'答错':'',r.reason||'未归因',progress[r.progress]].filter(Boolean).join(' · ');
   return tile(esc(labels[r.subject]||'课程')+' · '+title,clean(sub),r.task?taskLink(r.task,'核对作业'):
     '<button data-five="review" data-source="'+esc(['practice','recitation','weekly','handout'].includes(r.source)?r.source:'')+'">去复盘</button>');
 }).join('');
 return cluster('历史错题全景台账','<div class="wb-filters">'+filters+'</div>'+
   '<p>周考按已确认失分记录归因。原题跨日通过和同类变式过关分开记录，逾期不等于答错。</p>'+
   (rows||'<p>此筛选下暂无记录。</p>')+pager(data.page,data.more)+actions([['review','打开原错题与复测']]));
}
function renderPractice(data,d){
 const own=d.items.filter(t=>t.kind==='bank'&&station(t)===1);
 const done=own.filter(t=>t.done).length;
 const record=r=>{
   const due=r.due&&r.due*1000<Date.now()&&!r.submitted;
   const detail=(r.released?'发布 '+dateTime(r.released):'创建 '+dateTime(r.created)+' · 发布时间未标')+
    ' · '+r.minutes+' 分钟 · 截止 '+dateTime(r.due)+' · '+(r.submitted?r.graded?'已批改':'已交待批':due?'逾期未交':'未完成');
   return tile(esc(labels[r.subject]||'课程')+(r.slot?' · 第 '+esc(r.slot)+' 题':'')+' · '+r.qty+' 项',detail,taskLink(r.id,r.submitted?'查看提交':'去作答'));
 };
 const teacher=data.rows.filter(t=>sourceName(t)==='老师布置的作业');
 const rest=data.rows.filter(t=>!teacher.includes(t));
 const drills=(d.loop.breakdown?.lines||[]).filter(t=>t.step===2);
 return cluster('总规划师定制 · 已完成 '+done+' · 未完成 '+(own.length-done),
   '<p>按本人目标与过关情况生成，上方显示今日选题。</p>'+actions([['study','先学详解'],['practice','直接检测'],['practice-calendar','训练日历'],['materials','讲义与作业']]))+
   cluster('老师布置的作业 · 已完成 '+data.teacherDone+' · 未完成 '+(data.teacherTotal-data.teacherDone),(teacher.map(record).join('')||'<p>本页暂无已发布的教师作业。</p>')+
   rest.map(t=>'<h4>'+sourceName(t)+'</h4>'+record(t)).join('')+pager(data.page,data.more))+
   (drills.length?cluster('原课基础训练 · 系统规划任务',drills.map(t=>tile(esc(labels[t.subject])+' · '+t.minutes+' 分钟',
     '已完成 '+t.completed+' · 未完成 '+(t.count-t.completed),'<button data-five="study" data-five-subject="'+esc(t.subject)+'">先学详解</button>')).join('')):'');
}
function renderPapers(data){
 const records=data.rows.map((r,i)=>{
   const label=r.title||({weekly:'第 '+r.week+' 周 · '+(r.practice?'随练':'正式周测'),gaokao:'高考周测',mock:'摸底与模考',school:'校内考试'})[r.type]||'试卷';
   const status=({active:'进行中',submitted:'已交待批',awaiting_review:'待核分',graded:'已批改'})[r.status]||'待核对';
   const points=Number.isFinite(r.score)&&r.maximum>0?fmt(r.score)+' / '+fmt(r.maximum):status;
   const link=r.type==='weekly'&&['graded','active'].includes(r.status)?'<button data-wb="paper" data-index="'+i+'">'+(r.status==='active'?'继续作答':'查看解析')+'</button>':
     r.type==='mock'?'<button data-five="exam">打开考场</button>':r.type==='gaokao'?'<button data-five="art-weekly">周考复盘</button>':
     r.type==='weekly'?'<button data-five="history">查看记录</button>':'<span class="wb-label">仅成绩</span>';
   return tile(clean(label),esc([r.day,labels[r.subject],r.type==='external'?'手动填写':null,points].filter(Boolean).join(' · ')),link);
 }).join('');
 return cluster('本周试卷',actions([['art-weekly','进入本周周考'],['scope','本周考点范围'],['history','历次周考记录'],['exam','定级 / 摸底卷']]))+
    cluster('已做试卷与成绩', '<div class="wb-actions">'+(data.photo?'<a href="/exam-photo-diagnosis?track=art#diagnosis">试卷拍照上传 ↗</a>':'<span>待开通拍照存储</span>')+
      (data.profile?'<button data-wb="score">手动填写成绩</button>':'')+
      '</div><p>'+(data.profile?'手填校内或模拟卷成绩不替代正式周考。':data.hasProfile?'手动填写成绩暂未对当前分科权限开放，可先做定级或周考。':'尚无手填成绩所需的个人档案，可先做定级。')+'</p>'+
      (records||'<p>还没有已做试卷。可查看本周范围，或先做随练。</p>')+pager(data.page,data.more));
}
export function workbenches(host,{live,sid,modal,toast}){
 let root,selected,desk,payload,subjectsList,run=0,page=1,filter={};
 const active=()=>live()&&root?.isConnected;
 const keys=['','practice','nodes','review','papers'];
 function render(){
   if(!active())return;
   root.innerHTML=selected===0?recite(desk):selected===1?renderPractice(payload,desk):
     selected===2?renderNodes(subjectsList,filter,page):selected===3?renderMistakes(payload,filter):renderPapers(payload);
 }
 async function load(){
   const id=++run;
   if(!active()||selected<0)return;
   if(!selected){render();return}
   const params=new URLSearchParams({sid,bench:keys[selected],page,...filter});
   root.setAttribute('aria-busy','true');
   try{
     const response=await fetch('/api/v1/cockpit/roi?'+params,{credentials:'same-origin',cache:'no-store'});
     if(!response.ok)throw Error();
     const {data}=await response.json();
     if(id!==run||!active())return;
     payload=data;
     if(selected===2)subjectsList=lessons(data,desk);
     render();
   }catch{
     if(id===run&&active())root.innerHTML='<p>读取未完成，请检查网络。</p><button data-wb="retry">重新读取</button>';
   }finally{if(id===run&&root)root.removeAttribute('aria-busy')}
 }
 function enterScore(){
   if(!active()||!payload?.profile)return;
   const profileId=payload.profile;
   const dialog=modal('手动填写成绩',`<form class="wb-score">
     <p>保存为本人校内或模拟卷成绩，将更新原系统的预估区间，不直接改变正式过关灯。</p>
     <label>考试名称<input name="examTitle" maxlength="64" required></label>
     <label>考试日期<input name="examDate" type="date" value="${desk.day}" max="${desk.day}" required></label>
     <label>科目<select name="subject">${payload.subjects.map(s=>'<option value="'+esc(s)+'">'+esc(labels[s]||s)+'</option>').join('')}</select></label>
     <label>实得分<input type="number" min="0" max="750" step="0.5" required name="score"></label>
     <label>满分<input type="number" min="1" max="750" step="1" required name="maximum"></label>
     <p role="status"></p><button type="submit">保存本人考试成绩</button>
   </form>`);
   const form=dialog.querySelector('form'),button=form.querySelector('button'),notice=form.querySelector('[role=status]');
   form.onsubmit=async ev=>{
     ev.preventDefault();
     if(button.disabled||!active()||profileId!==payload?.profile)return;
     const f=new FormData(form),score=Number(f.get('score')),maxScore=Number(f.get('maximum')),subject=f.get('subject');
     const examTitle=f.get('examTitle').trim(),examDate=f.get('examDate');
     if(!form.reportValidity()||!examTitle||score>maxScore||!payload.subjects.includes(subject)){notice.textContent='请检查考试名称、科目和分数。得分不能高于满分。';return}
     button.disabled=true;notice.textContent='正在保存…';
     try{
       const data=await window.MingshiV2Api.requestJson('/api/v1/art-sprint/mocks/external-record',{method:'POST',body:{profileId,examTitle,examDate,subjectScores:{[subject]:{score,maxScore}}}});
       if(!live())return;
       if(!data?.ok||!data.mockExam?.mockId)throw Error();
       dialog.close();page=1;toast('成绩已保存');await load();
     }catch{notice.textContent='未能确认保存，请先返回成绩列表核对。'}
   };
   dialog.showModal();
 }
 function change(e){
   const name=e.target.dataset.wbFilter;if(!name||!active())return;
   filter[name]=e.target.value;page=1;
   if(selected===2)render();else void load();
 }
 function click(e){
   const b=e.target.closest('[data-wb]');if(!b||!active())return;
   const k=b.dataset.wb;
   if(k==='retry')return void load();
   if(k==='score')return enterScore();
   if(k==='paper'){
     const row=payload.rows[Number(b.dataset.index)];
     if(!row||row.type!=='weekly')return;
     window.MingshiV2Components.ArtWeekly.launch({element:root},row.week,{attemptId:row.id,subjectKey:row.subject,practice:!!row.practice},row.status==='active'?'resume':'result',b,load);
     return;
   }
   page=Math.max(1,page+(k==='prev'?-1:1));
   if(selected===2)render();else void load();
 }
 host.addEventListener('change',change);host.addEventListener('click',click);
 return {
    set(n,data){
      if(selected!==n){filter=n===2?{subject:'math'}:{};page=1;payload=null;subjectsList=null}
      run++;selected=n;desk=data;root=host.querySelector('[data-workbench]');
      if(active())void load();
    },
    dispose(){run++;host.removeEventListener('click',click);host.removeEventListener('change',change)}
 };
}
