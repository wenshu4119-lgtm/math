// Admin-only projection. No role switching, write requests, answer widgets or
// teacher actions. The personal course link is copyable, never auto-opened.
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dialog=document.createElement('dialog');
dialog.id='plannerPreview';
dialog.setAttribute('aria-labelledby','previewTitle');
document.body.append(dialog);
let pending=null,invoker=null,model=null;
const notice='管理员只读预览，不写入作答';
function images(list){
  return (list||[]).filter(url=>/^\/api\/v1\/art-1[02]0d\/images\/[a-f0-9]{64}\.webp$/.test(url))
    .map(url=>'<img loading="lazy" alt="原题或解析图" src="'+url+'">').join('');
}
function question(q){
  const options=Array.isArray(q.options)?q.options:Object.entries(q.options||{}).map(([label,text])=>({label,text}));
  return '<div class="ap-question"><p data-math>'+esc(q.stem||'暂无文字题干').replaceAll('{{blank}}',' ______ ').replace(/\{\{image:\d+\}\}/g,'（见图）')+'</p>'+
    options.map((v,i)=>{
      const text=String(v?.text||v?.content||v?.value||v?.label||v);
      const letter=String.fromCharCode(65+i);
      return '<p data-math>'+letter+'. '+esc(text.replace(new RegExp('^(?:'+letter+'\\s*[.．、:：)）]\\s*)+','i'),''))+'</p>';
    }).join('')+images(q.pictures||q.media)+'</div>';
}
let math;
async function typeset(root){
  if(!root.querySelector('[data-math]'))return;
  math??=import('/public/vendor/katex-0.19.1/katex.min.js').then(m=>m.default).catch(()=>null);
  const katex=await math;if(!katex)return;
  for(const el of root.querySelectorAll('[data-math]')){
    const parts=el.textContent.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g);
    if(parts.length<2)continue;
    el.replaceChildren();parts.forEach((s,i)=>{
      if(!(i%2))return el.append(s);
      const node=document.createElement('span'),k=s.startsWith('$$')?2:1;
      katex.render(s.slice(k,-k),node,{displayMode:k===2,throwOnError:false,trust:false,maxSize:18,maxExpand:500});
      el.append(node);
    });
  }
}
function student(d){
  const m=d.metrics;
  return `<div class="ap-summary"><h2>今日靶点</h2><p>计划 ${m.items} 项 / ${m.minutes} 分钟　已完成 ${m.finished} 项 / 折算 ${m.actual} 分钟　缺口 ${m.debt} 分钟</p>
    <p>${d.active?'学生端已开启':'开通后效果 · 当前尚未启用全部学习入口'}　·　展开看原题，直达链接供学生本人登录后使用。</p></div>
    <nav class="ap-groups">${['① 背诵卡','② 匹配题','③ 错题复盘'].map((v,i)=>`<button data-jump="${i}">${v} · ${d.tasks.filter(t=>t.group===i).length}</button>`).join('')}</nav>
    ${['① 背诵卡','② 匹配题','③ 错题复盘'].map((title,i)=>`<section id="ap-group-${i}"><h2>${title}</h2>${d.tasks.map((t,n)=>{
      if(t.group!==i)return '';
      const url=new URL(t.link,location.origin);
      return `<details class="ap-task" data-index="${n}"><summary>
        <div class="ap-line"><b>${esc(t.subject)}</b><strong>${esc(t.title)}</strong><time>${t.extra?'选做':esc(t.time)}</time></div>
        <p>${t.done?'已完成 · ':''}${t.state?'<em>'+esc(t.state)+'</em> ':''}${esc(t.why)}</p></summary>
        ${t.progress?`<p>原题跨日通过 ${t.progress.days}/2 天　独立变式已通过 ${t.progress.passed} 道</p>`:''}
        <small>${t.day?'Day '+Number(t.day):''}${t.seq?' · 第 '+esc(t.seq)+(i===0?' 张':' 题'):''}</small>
        ${question(t)}
        <div class="ap-copy"><input readonly aria-label="学生直达链接" value="${esc(url.href)}"><button data-copy>复制学生直达链接</button></div>
        </details>`;
    }).join('')||'<p>暂无对应任务</p>'}</section>`).join('')}
    ${d.completed.length?'<p>真过关消灯 · '+d.completed.map(esc).join('、')+'</p>':''}
    ${d.gaps.length?'<p class="ap-warning">待老师补题 · '+d.gaps.map(esc).join('、')+'</p>':''}`;
}
function teacher(d,index){
  const item=d.courses[index];if(!item)return '<p>暂无选科或学习记录，缺师 · 待分配。</p>';
  const {lesson,sections,overview:o,must,drills,issues,practiceOnly}=item;
  const part=i=>'<h2>'+(i+1)+'　'+esc(sections[i])+'</h2>';
  const field=(label,value)=>'<p data-math><strong>'+label+'　</strong>'+esc(value||'未留存')+'</p>';
  return `<div class="ap-picker"><label>查看科目<select aria-label="查看科目">${d.courses.map((r,i)=>`<option value="${i}" ${i===index?'selected':''}>${esc(r.subjectName)} · ${esc(r.label)}</option>`).join('')}</select></label>
    <button data-print>打印 / 保存 PDF</button></div>
    <div class="ap-summary"><h2>${esc(item.subjectName)} · 课前诊断讲义</h2>
    <p>下一节正课　${esc(lesson.label)} ${esc(item.teacher)}</p>
    <p>推送${d.signals?'开':'关'} · 讲义${d.active?'开':'关'}　${!d.active||!lesson.minutes?'预览数据不会发送给老师。':''}</p></div>
    <section>${part(0)}
      <p>课上必讲 ${o.pending} 项　未作答 ${o.blank}　答错 ${o.wrong}　待核对 ${o.unknown}</p>
      <p>${lesson.minutes?'正课 '+lesson.minutes+' 分钟，建议用 '+o.estimate+' 分钟处理诊断内容。学习方法 '+o.process+' 分钟，错题讲解 '+o.explain+' 分钟，当堂练习 '+o.practice+' 分钟。':'未确定正课时段，暂不分配用时。'}</p>
    </section>
    <section>${part(1)}${issues.map(x=>field('关注',x.title)).join('')||'<p>暂无过程问题。</p>'}</section>
    <section>${part(2)}${must.map((x,i)=>`<article><h3>${i+1}. ${esc(x.title)} · ${esc(x.reason)}</h3>
      ${question(x)}${field(x.whole?'学生整份作答':'学生作答',x.reason==='未作答'?'未作答':x.response||'未留存可核验原答')}
      ${field('标准答案',x.answer||'暂缺')}${images(x.solutions)}${field('已有解析',x.analysis||'原库暂缺解析')}
      ${x.feedback?field('老师反馈',x.feedback):''}
      ${(x.cards||[]).map(c=>field('关联卡 · '+esc(c.label),c.content)).join('')}
      ${(x.failedStems||[]).map(s=>field('变式再错',s)).join('')}</article>`).join('')||'<p>暂无必讲错题。</p>'}</section>
    <section>${part(3)}${drills.map(x=>`<article><h3>${esc(x.title)}</h3>${x.inClass?'<b>当堂巩固</b>'+question(x.inClass):'<p>当堂先独立订正原题。</p>'}
      <b>课后同类变式</b>${x.after.map(question).join('')}${x.short?'<p>待补题 · 不足两道独立变式</p>':''}</article>`).join('')}
      ${practiceOnly.length?'<h3>可选当堂练习</h3>'+practiceOnly.map(question).join(''):''}
      <p>原题跨两日独立做对，至少两道同类变式全部通过且无待核验才消灯。</p></section>
    <section>${part(4)}${must.map(x=>field(esc(x.title),x.taught?'已讲 · 等待复测':'待老师讲解')).join('')||'<p>暂无待讲项目。</p>'}</section>`;
}
async function openPreview(sid,view,focus,printing=false,subject=''){
  pending?.abort();
  const controller=new AbortController();pending=controller;
  const active=()=>dialog.open&&pending===controller;
  model=null;
  dialog.innerHTML=`<div class="ap-top"><div><h2 id="previewTitle">正在读取预览…</h2><small>${notice}</small></div><button data-close>关闭</button></div><div class="ap-body"></div>`;
  if(!dialog.open)dialog.showModal();
  document.body.classList.add('ap-open');
  const root=dialog.querySelector('.ap-body');
  try{
    const r=await fetch('/api/v1/cockpit/five/preview?'+new URLSearchParams({sid,view}),{credentials:'same-origin',cache:'no-store',signal:controller.signal});
    if(!active())return;
    if(r.status===401){root.innerHTML='<a href="/login?role=admin&from=target-plan">前往登录</a>';throw Error('管理员登录已失效');}
    if(!r.ok)throw Error(r.status===403?'仅管理员可查看':'未能读取预览，请重新选择学生。');
    const {data}=await r.json();
    if(!active())return;
    if(data.sid!==sid||data.view!==view||!data.readOnly)throw Error('预览已变化，请刷新。');
    model=data;
    dialog.querySelector('h2').textContent=data.name+' · '+(view==='student'?'预览学生端':'预览老师讲义');
    const index=view==='teacher'&&subject?data.courses.findIndex(c=>c.subject===subject):0;
    if(index<0)throw Error('科目已变化，请重新选择。');
    root.innerHTML=view==='student'?student(data):teacher(data,index);
    dialog.scrollTop=0;
    if(focus&&view==='student'){
      const n=data.tasks.findIndex(t=>t.key===focus),item=root.querySelector('[data-index="'+n+'"]');
      if(item){item.open=true;item.scrollIntoView({block:'center'});}
    }
    await typeset(root);
    if(printing&&active()){
      const select=dialog.querySelector('select');if(select)select.disabled=true;
      await Promise.all([...root.querySelectorAll('img')].map(i=>{i.loading='eager';return i.decode().catch(()=>{});}));
      await document.fonts.ready;
      if(active())window.print();
      if(select)select.disabled=false;
    }
  }catch(e){if(active()){model=null;dialog.querySelector('h2').textContent=e.message;}}
}
document.addEventListener('click',e=>{
  const b=e.target.closest('button[data-preview]');if(!b)return;
  invoker=b;
  void openPreview(b.dataset.person||b.closest('[data-student]').dataset.student,b.dataset.preview,b.dataset.focus);
});
dialog.onchange=e=>{
  if(e.target.tagName!=='SELECT'||model?.view!=='teacher')return;
  const root=dialog.querySelector('.ap-body');
  root.innerHTML=teacher(model,Number(e.target.value));void typeset(root);dialog.scrollTop=0;
};
dialog.onclick=async e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.hasAttribute('data-close'))return dialog.close();
  if(b.hasAttribute('data-jump'))return dialog.querySelector('#ap-group-'+b.dataset.jump)?.scrollIntoView({block:'start'});
  if(b.hasAttribute('data-copy')){
    const input=b.previousElementSibling;
    try{await navigator.clipboard.writeText(input.value);b.textContent='已复制';}
    catch{input.select();b.textContent='请手动复制';}
  }
  if(b.hasAttribute('data-print')&&model?.view==='teacher'){
    const course=model.courses[Number(dialog.querySelector('select').value)];
    await openPreview(model.sid,'teacher',null,true,course.subject);
  }
};
dialog.onclose=()=>{
  pending?.abort();pending=null;model=null;dialog.replaceChildren();
  document.body.classList.remove('ap-open');invoker?.focus({preventScroll:true});
};
window.addEventListener('pagehide',()=>{if(dialog.open)dialog.close();});
