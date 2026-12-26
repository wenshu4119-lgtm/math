(function(){
'use strict';
const api=()=>window.MingshiV2Api, esc=v=>api().escapeHtml(String(v??'')), base='/api/v1/art-classics/';
const call=(path,body)=>api().requestJson(path,body?{method:'POST',body}:{});
const button=(label,act,key='',main=false)=>`<button type="button" class="v2-btn ${main?'v2-btn-primary':'v2-btn-sm'}" data-verse="${act}" data-id="${esc(key)}">${esc(label)}</button>`;
function annotate(u,text){
 const keys=Object.keys(u.ruby).sort((a,b)=>b.length-a.length),errors=new Set(Array.from(u.warn));
 let output='';
 for(let i=0;i<text.length;){
   const token=keys.find(key=>text.startsWith(key,i))||String.fromCodePoint(text.codePointAt(i));
   const word=Array.from(token,ch=>errors.has(ch)?'<mark>'+esc(ch)+'</mark>':esc(ch)).join('');
   output+=Object.hasOwn(u.ruby,token)?`<ruby>${word}<rt>${esc(u.ruby[token])}</rt></ruby>`:word;
   i+=token.length;
 }
 return output;
}
function label(a){return '《'+a.title+'》'+(a.parts===1?'整篇':'第 '+a.part+' / '+a.parts+' 单元')}
function assignments(items){return items.map(a=>`<div class="av-row"><div><strong>${esc(label(a))}</strong><small>${esc(a.study_date)}　${esc(a.reason)} · ${a.minutes} 分钟</small></div>
  ${a.status==='submitted'?`<span>${a.correct}/${a.total} ${a.correct===a.total?'已过关':'待复测'}</span>`:''}
  ${button(a.status==='submitted'?'回看原文':'进入学习','read',a.assignment_id)}</div>`).join('')}
function overview(s){
 const catalog=s.catalog;
 const group=tier=>{
   const units=catalog.filter(c=>c.tier===tier),works=Array.from(new Set(units.map(c=>c.work_key)));
   return works.map(w=>{
     const list=units.filter(c=>c.work_key===w);
     return `<div class="av-row"><span>${esc(list[0].title)}<small>${esc(list[0].author)}</small></span><span>${list.filter(c=>c.passed).length} / ${list[0].parts} 单元过关</span></div>`;
   }).join('')||'<p>本批暂无已开放篇目。</p>';
 };
 return `<div class="av-head"><small>${esc(s.today)}　·　${s.level==='advanced'?'进阶拔高档':'基础筑基档'}</small><h3>语文 · 古诗文过关</h3>
 <p>${s.settings.cap?`每日上限 ${s.settings.cap} 个单元 · ${s.settings.minutes} 分钟`:'沿用原背诵计划，老师尚未启用古诗文单元。'}</p></div>
 ${s.minutesNeeded?'<p>有长单元需 '+s.minutesNeeded+' 分钟，请联系老师调高可用时间。</p>':''}
 ${s.backlog.length?'<h4>继续未完成任务</h4>'+assignments(s.backlog):''}
 ${assignments(s.assignments)}
 ${s.next.length?`<h4>今天先学</h4>${s.next.map(t=>`<div class="av-row"><strong>${esc(label(catalog.find(c=>c.unit_id===t.id)))}</strong><span>${esc(t.reason)} · ${t.minutes} 分钟</span></div>`).join('')}
 ${button('开始今日过关','start','',true)}`:(!s.assignments.length&&s.settings.cap?'<p>今天没有可新增的单元。休整日不排新任务，未完成单元可继续。</p>':'')}
 ${s.delayed?'<p>还有 '+s.delayed+' 项待复习或顺延。</p>':''}
 ${s.history.length?`<details><summary>最近过关记录</summary>${assignments(s.history)}</details>`:''}
 <details><summary>高考必考·一类过关　核心 60 篇</summary>${group(1)}</details>
 <details><summary>课标拓展·二类选背　拓展 12 篇</summary><p>完成核心任务、老师启用后进入第二阶段。</p>${group(2)}</details>`;
}
function card(a,short){
 const u=a.content,first=a.work==='w02'&&a.part===1;
 const text=short?u.text.split('\n')[0]:u.text;
 const source=url=>/^https:\/\//.test(url);
 return `<div class="av-head"><small>${a.tier===1?'高考必考·一类过关':'课标拓展·二类选背'}　${a.part} / ${a.parts}</small><h3>${esc(a.title)}</h3>
 <p>${esc(a.author)}　·　${esc(a.textbook)}</p></div>
 <div class="av-tools">${button('返回任务','home')}${first?button(short?'看课标第一选段':'只看首自然段','range'):''}
 <label><input type="checkbox" data-av="pinyin" checked>注音</label><label><input type="checkbox" data-av="warn" checked>易错字</label></div>
 <div class="av-text">${u.preface?'<span class="av-intro">'+esc(u.preface)+'</span>':''}${annotate(u,text)}</div>
 <p class="av-note"><strong>一句读懂</strong>　${esc(short?'有学问、有修养的人说，学习不能停下来。':u.gist)}</p>
 <h4>易错字与注释</h4><ul>${u.notes.slice(0,short?1:undefined).map(n=>`<li>${esc(n)}</li>`).join('')}</ul>
 ${!short&&a.question?`<p class="av-note"><strong>进阶追问</strong>　${esc(a.question)}</p>`:''}
 ${!short&&u.evidence?.length?'<h4>真题对照</h4>'+u.evidence.map(([paper,type,phrase,url])=>`<p>${source(url)?`<a rel="noreferrer" target="_blank" href="${esc(url)}">${esc(paper)}</a>`:esc(paper)} · ${esc(type)}<br>${esc(phrase)}</p>`).join(''):''}
 <div class="av-row">${source(u.source)?`<a href="${esc(u.source)}" target="_blank" rel="noreferrer">核对出处</a>`:''}
 ${a.status==='assigned'?button('合上原文，测本单元','quiz',a.assignmentId,true):button('返回任务','home')}</div>
 ${first?'<small>引语“君子曰”不计默写。单元测试范围为课标第一选段，从“学”至“矣”。</small>':''}`;
}
function questions(a){
 return `<form class="av-quiz"><h3>${esc(label(a))}</h3><p>${esc(a.prompt)}</p>
 ${Array.from({length:a.blanks},(_,i)=>`<label>第 ${i+1} 空<input class="v2-input" required autocomplete="off" maxlength="300" name="answer"></label>`).join('')}
 ${a.advanced?`<fieldset><legend>${esc(a.advanced[0])}</legend>${a.advanced[1].map((opt,i)=>`<label><input name="answer" type="radio" value="${i}" required>${esc(opt)}</label>`).join('')}</fieldset>`:''}
 ${window.MingshiV2Components.ArtLearning?.flagButton('classic')||''}
 <small>过关练习按原文字形核对，忽略标点和空格。提交后保留原答。</small>
 <div class="av-tools"><button type="submit" class="v2-btn v2-btn-primary">提交过关</button>${button('继续学习','read',a.assignmentId)}</div></form>`;
}
async function open(opener){
 const ui=window.MingshiV2Components.ArtMock.dialog('古诗文过关',opener);
 if(!ui)return;
 const root=ui.body;root.classList.add('art-verse');
 let s,study,short=false,busy=false;
 const current=()=>ui.element.open&&root.isConnected;
 const load=async(action,key,answers)=>{
   if(busy)return;
   busy=true;ui.status('正在读取…');root.setAttribute('aria-busy','true');
   try{
     let html='';
     if(action==='home'||action==='start'){
       s=action==='home'?await call(base+'today'):await call(base+'start',{date:s.today,version:s.settings.version,units:s.next.map(x=>x.id)});
       html=overview(s);
     }else if(action==='read'||action==='range'){
       if(action==='read')study=await call(base+'study?assignmentId='+encodeURIComponent(key));
       short=action==='range'?!short:false;html=card(study,short);
     }else if(action==='quiz'){
       html=questions(await call(base+'quiz?assignmentId='+encodeURIComponent(key)));
     }else if(action==='submit'){
       const v=await call(base+'submit',{assignmentId:key,answers});
       window.MingshiV2Components.ArtLearning?.refresh();
       html=`<h3>${v.correct===v.total?'本单元过关':'保留错题，稍后复测'}　${v.correct} / ${v.total}</h3>
        ${v.answers.map((t,i)=>`<p>${v.matches[i]?'正确':'待订正'}　${esc(t)}${v.matches[i]?'':'<br>你的原答　'+esc(answers[i])}</p>`).join('')}
        ${v.explanation?`<p>${esc(v.explanation)}</p>`:''}${v.due?`<p>最早复测日期为 ${esc(v.due)}，遇休整日顺延。</p>`:''}
        ${button('返回任务','home')}`;
     }
     if(!current())return;
     root.innerHTML=html;root.scrollTop=0;ui.status();
   }catch(e){if(current()){ui.status(e.message||'请稍后再试。',true);if(!root.childElementCount)root.innerHTML=button('重新读取','home')}}
   finally{busy=false;root.removeAttribute('aria-busy')}
 };
 root.onclick=e=>{
   const flag=e.target.closest('[data-mistake-flag]');
   if(flag&&study)return window.MingshiV2Components.ArtLearning.mark(flag,{course:'classic'},{attemptId:study.assignmentId,items:[{id:study.unitId}]},0);
   const t=e.target.closest('[data-verse]');if(t)void load(t.dataset.verse,t.dataset.id)};
 root.onchange=e=>{if(e.target.dataset.av)root.querySelector('.av-text')?.classList.toggle('no-'+e.target.dataset.av,!e.target.checked)};
 root.onsubmit=e=>{e.preventDefault();void load('submit',study.assignmentId,new FormData(e.target).getAll('answer'))};
 await load('home');
}
function settings(root,studentId,path='/api/teacher/art-classic-plan'){
 async function show(input){
   const data=await call(input?path:path+'?'+new URLSearchParams({studentId}),input);
   if(!root.isConnected)return;
   root.innerHTML=`<form class="av-tools"><b>语文古诗文</b><label>每日单元 <select name="cap" class="v2-select">
    ${[0,1,2].map(v=>`<option value="${v}"${v===data.cap?' selected':''}>${v||'暂不开启'}</option>`).join('')}</select></label>
    <label>预留分钟 <input name="minutes" class="v2-input" type="number" min="5" max="30" value="${data.minutes||20}" required></label>
    <label><input type="checkbox" name="extension" ${data.extension?'checked':''}>核心完成后启用拓展（二类选背）</label>
    <button class="v2-btn v2-btn-sm">保存安排</button></form><small role="status">${input?'已保存，已开始的任务维持原安排。':'建议每天 2 个单元、20 分钟。若每天 1 个，核心 135 个单元需延续到二轮。低于 16 分钟时部分长单元需另行调高额度。'}</small>`;
   root.querySelector('form').onsubmit=async e=>{
     e.preventDefault();const form=e.currentTarget;const v=new FormData(form);form.querySelector('button').disabled=true;
     try{await show({studentId,cap:Number(v.get('cap')),minutes:Number(v.get('minutes')),extension:v.has('extension'),version:data.version})}
     catch(err){form.querySelector('button').disabled=false;root.querySelector('small').textContent=err.message}
   };
 }
 root.innerHTML=button('设置语文古诗文计划','settings')+'<small role="status"></small>';
 root.querySelector('button').onclick=()=>show().catch(e=>{root.querySelector('[role=status]').textContent=e.message});
}
window.ArtClassics={open,settings};
})();
