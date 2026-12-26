// This page receives a lesson-scoped projection only. Reauthorize on each
// preview, print and acknowledgement. No student answer is persisted here.
const versions=new WeakMap();
const params=r=>new URLSearchParams({sid:r.sid,subject:r.subject,lesson:r.id,token:r.token});
const media=urls=>(urls||[]).filter(url=>/^\/api\/(?:v1\/art-(?:100d|120d)\/images|teacher\/prep\/assets)\/[a-zA-Z0-9_.-]+$/.test(url))
  .map(url=>'<img alt="原题或解析图" src="'+url+'">').join('');
function style(){
  if(document.getElementById('lessonBriefCss'))return;
  const css=document.createElement('style');css.id='lessonBriefCss';
  css.textContent=`
  #teachFeed{margin-bottom:16px}#teachFeed summary{cursor:pointer;font-weight:650}
  #teachFeed select{max-width:100%;width:min(100%,560px);font:inherit;padding:10px}
  #teachFeed .class-item{margin:10px 0;padding:10px;border-top:1px solid #e1e8e7}
  .brief-view{position:fixed;inset:0;z-index:200;padding:16px;overflow:auto;background:#edf3f3;color:#173546;overscroll-behavior:contain}
  .brief-view main{max-width:920px;margin:0 auto;padding:20px;background:white;border-radius:14px;word-break:break-word;overflow-wrap:anywhere}
  .brief-view h1{font-size:24px}.brief-view h2{font-size:19px;border-bottom:2px solid #156957;padding-bottom:8px;margin:30px 0 12px}
  .brief-view h3{font-size:16px}.brief-view small{font-size:14px}.brief-view article{padding:10px 0;border-bottom:1px solid #d5e1df}
  .brief-view p{white-space:pre-wrap;margin:6px 0;line-height:1.7}.brief-view .tagged{color:#9f4022}
  .brief-view img,#teachFeed img{max-width:100%;max-height:26rem;display:block;object-fit:contain}
  .brief-view .bar{display:flex;gap:8px;flex-wrap:wrap;position:sticky;top:0;background:white;padding:8px 0;z-index:1}
  .brief-view .katex{white-space:normal;font-size:1.05em}.brief-view .katex-display{overflow:auto}
  .brief-view .item-action{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0}
  .brief-view .item-action button{flex:none}
  @media(max-width:560px){.brief-view{padding:5px}.brief-view main{padding:12px}.brief-view h1{font-size:21px}}
  @media print{
    @page{size:A4 portrait;margin:14mm}
    body.has-brief>:not(.brief-view){display:none!important}
    body.has-brief,.brief-view,.brief-view main{position:static!important;display:block!important;height:auto!important;overflow:visible!important;background:white!important;color:#111!important;margin:0!important;padding:0!important}
    .brief-view .bar,.brief-view button,.brief-view [role=status],.brief-view .prep-search{display:none!important}
    .brief-view h2,.brief-view h3{break-after:avoid}.brief-view article,.brief-view img{break-inside:avoid}
  }`;
  document.head.append(css);
}
async function typeset(root){
  const path='/public/vendor/katex-0.19.1/katex.min';
  if(!document.querySelector('link[data-brief-katex]')){
    const css=document.createElement('link');css.rel='stylesheet';css.dataset.briefKatex='';css.href=path+'.css';document.head.append(css);
  }
  const katex=await import(path+'.js').then(m=>m.default).catch(()=>null);
  if(katex)for(const node of root.querySelectorAll('p[data-math]')){
    const chunks=node.textContent.split(/(\$\$[\s\S]*?\$\$|\$[^$\n]+\$)/g);
    if(chunks.length<2)continue;
    node.replaceChildren();
    chunks.forEach((s,i)=>{
      if(!(i%2))return node.append(s);
      const span=document.createElement('span'),k=s.startsWith('$$')?2:1;
      katex.render(s.slice(k,-k),span,{throwOnError:false,trust:false,maxSize:18,maxExpand:500,displayMode:k===2});
      node.append(span);
    });
  }
}

export async function mountFeed(host,ui){
  const run=(versions.get(host)||0)+1;
  versions.set(host,run);
  const {get,post,sub,esc,load,message}=ui;
  const live=()=>host.isConnected&&versions.get(host)===run;
  const keep=host.querySelector('select')?.value;
  const rows=await get('/five/teaching');
  if(!live())return;
  if(!rows.length){host.hidden=true;host.replaceChildren();return;}
  style();
  host.hidden=false;
  const caption=r=>r.label+' · '+r.name+' · '+sub(r.subject);
  host.innerHTML=`<section class="panel"><h2>正课提醒与课前讲义</h2>
    <div class="actions"><select aria-label="选择授课课次">${rows.map(r=>`<option value="${esc(r.token)}">${esc(caption(r))}</option>`).join('')}</select>
    <button class="primary" data-brief>预览诊断讲义</button></div><div data-inbox></div></section>`;
  const select=host.querySelector('select'),inbox=host.querySelector('[data-inbox]'),btn=host.querySelector('[data-brief]');
  if(rows.some(r=>r.token===keep))select.value=keep;
  const selected=()=>rows[select.selectedIndex];
  async function acknowledge(r,m,via){
    await post('/five/targets',{action:'taught',via,lesson:r.id,token:r.token,sid:r.sid,subject:r.subject,evidence:m.evidence});
  }
  async function show(){
    const r=selected();btn.hidden=!r.brief;
    inbox.textContent='';
    if(!r.signals||!r.next)return;
    inbox.textContent='正在核对本节问题…';
    try{
      const data=await get('/five/targets?'+params(r));
      if(!live()||selected()!==r)return;
      if(!data||data.lesson.token!==r.token){inbox.textContent='排课已变化，请刷新。';return;}
      inbox.innerHTML=`<details><summary>下一节正课 · 课上必讲 ${data.must.filter(x=>!x.taught).length} 项 · 过程问题 ${data.issues.length} 项</summary>
      ${data.must.map((x,i)=>`<div class="class-item"><strong>${esc(x.title)} · ${esc(x.failed?'变式再错':x.reason)}</strong>
        <p>${esc(x.stem||'原题暂缺')}</p>${media(x.pictures)}
        ${(x.failedStems||[]).map(s=>'<p>变式再错 · '+esc(s)+'</p>').join('')}
        ${x.taught?'已讲 · 等待复测':'<button data-record="'+i+'">记录已讲</button>'}</div>`).join('')}
        <h3>过程问题</h3>${data.issues.map(x=>'<p>'+esc(x.title)+'</p>').join('')||'<p>暂无</p>'}</details>`;
      inbox.onclick=async e=>{
        const b=e.target.closest('[data-record]');if(!b)return;
        b.disabled=true;
        try{await acknowledge(r,data.must[Number(b.dataset.record)],'push');await load();}
        catch{message('授课信息已变化，请刷新。');b.disabled=false;}
      };
    }catch{if(live()&&selected()===r)inbox.textContent='当前课次不可用，请刷新。';}
  }
  select.onchange=show;
  btn.onclick=async()=>{
    const r=selected();if(!r.brief)return;
    btn.disabled=true;
    try{await preview(r,{...ui,caption,acknowledge,active:()=>live()&&selected()===r});}
    catch{message('课次、授课权限或讲义开关已变化，请刷新。');}finally{btn.disabled=false;}
  };
  await show();
}

async function preview(r,{get,sub,load,esc,caption,acknowledge,active}){
  const request=()=>get('/five/targets?action=brief&'+params(r));
  let data=await request();
  if(!active())return;
  const view=document.createElement('div');
  view.className='brief-view';view.setAttribute('role','dialog');view.setAttribute('aria-modal','true');
  view.setAttribute('aria-label','课前诊断讲义');
  document.body.classList.add('has-brief');document.body.append(view);
  const control=(key,text)=>'<button type="button" data-brief-action="'+key+'">'+text+'</button>';
  const p=(title,value)=>'<p data-math><b>'+title+'　</b>'+esc(value||'暂无记录')+'</p>';
  const choices=options=>(Array.isArray(options)?options:Object.values(options||{})).map((v,i)=>{
    const code=String.fromCharCode(65+i);
    const text=String(v?.text||v?.content||v?.value||v).replace(new RegExp('^(?:'+code+'[.．、:：]\\s*)+','i'),'');
    return p(code+'.',text);
  }).join('');
  const question=q=>q?p('题目',q.stem)+choices(q.options)+media(q.pictures):'';
  function draw(){
    const {overview:o,sections:s,must,issues,drills,practiceOnly}=data;
    const heading=i=>'<h2>'+(i+1)+'　'+s[i]+'</h2>';
    view.innerHTML=`<main><div class="bar">${control('close','返回督导台')}${control('print','打印 / 保存 PDF')}</div>
      <div role="status"></div><h1>课前诊断讲义 · ${sub(r.subject)}</h1><b>${esc(caption(r))}</b>
      <p>按本节有效排课和最新学习记录生成，仅供授课老师备课。</p>
      ${heading(0)}
      <p>待讲 ${o.pending} 项 · 未作答 ${o.blank} 项 · 答错 ${o.wrong} 项 · 原答待核对 ${o.unknown} 项</p>
      <p>本节 ${r.minutes} 分钟，建议用 ${o.estimate} 分钟处理诊断内容。学习方法 ${o.process} 分钟，讲解 ${o.explain} 分钟，当堂练习 ${o.practice} 分钟。</p>
      ${heading(1)}${issues.map(x=>p('关注',x.title)).join('')||'<p>暂无过程问题。</p>'}
      ${heading(2)}
      ${must.map((x,i)=>`<article><h3>${i+1}. ${esc(x.title)}　<span class="tagged">${esc(x.reason)}</span></h3>
        ${question(x)}${p(x.whole?'学生整份作答':'学生作答',x.reason==='未作答'?'未作答':x.response||'未留存可核验原答')}
        ${p('标准答案',x.answer||'暂缺')}${media(x.solutions)}${p('已有解析',x.analysis||'原库暂缺解析')}
        ${x.feedback?p('教师反馈',x.feedback):''}
        ${(x.cards||[]).map(c=>p('关联卡 · '+esc(c.label),c.content)).join('')}
        ${(x.failedStems||[]).map(s=>p('变式再错',s)+p('变式原答','题库仅保留判定，未留存可核验原答。')).join('')}
      </article>`).join('')||'<p>暂无必讲错题。</p>'}
      ${data.prep?'<div class="prep-search"><button data-brief-action="prep">关联只读备课资料</button><div data-prep></div></div>':''}
      ${heading(3)}${drills.map(x=>`<article><strong>${esc(x.title)}</strong>
        ${x.inClass?'<h3>当堂巩固</h3>'+question(x.inClass):'<p>当堂先独立订正原题。</p>'}
        <h3>课后同类变式</h3>${x.after.map(question).join('')}${x.short?'<p class="tagged">待补题 · 不足两道独立变式</p>':''}</article>`).join('')}
      ${practiceOnly.length?'<h3>可选当堂练习</h3>'+practiceOnly.map(question).join(''):''}
      <p>原题须跨北京时间两日独立做对，至少两道独立同类变式全部通过且无待核验才消灯。</p>
      ${heading(4)}${must.map((x,i)=>`<div class="item-action"><span>${i+1}. ${esc(x.title)}</span>${x.taught?'已讲 · 等待复测':control('done-'+i,'课上已讲')}</div>`).join('')||'<p>暂无待讲项目。</p>'}
      </main>`;
    return typeset(view);
  }
  const close=()=>{view.remove();document.body.classList.remove('has-brief');document.removeEventListener('keydown',keys);void load();};
  const keys=e=>{if(e.key==='Escape')close();};
  document.addEventListener('keydown',keys);
  view.onclick=async e=>{
    const b=e.target.closest('button[data-brief-action]');if(!b)return;
    const op=b.dataset.briefAction;
    if(op==='close')return close();
    b.disabled=true;
    try{
      if(op.startsWith('done-')){
        await acknowledge(r,data.must[Number(op.slice(5))],'brief');
        const label=document.createElement('span');
        label.textContent='已讲 · 等待复测';label.setAttribute('role','status');
        b.replaceWith(label);return;
      }
      if(op==='prep'){
        const target=view.querySelector('[data-prep]');
        const term=data.must[0]?.title?.split(' · ')[0]||'';
        const result=await fetch('/api/teacher/prep/documents?'+new URLSearchParams({q:term}),{cache:'no-store'});
        if(!result.ok)throw Error();
        const index=await result.json();
        const matched=index.documents.slice(0,5);
        target.innerHTML=matched.map(x=>'<button data-doc="'+esc(x.id)+'">'+esc(x.title)+'</button>').join('')||'暂无标题匹配的备课资料。';
        target.onclick=async ev=>{
          const id=ev.target.closest('[data-doc]')?.dataset.doc;if(!id)return;
          const response=await fetch('/api/teacher/prep/questions?'+new URLSearchParams({documentId:id,runId:index.runId}),{cache:'no-store'});
          if(!response.ok){target.textContent='无权访问或资料已下线。';return;}
          const {questions}=await response.json();
          const runs=xs=>(xs||[]).map(t=>t.text||t.latex||'').join('');
          target.innerHTML=questions.map(q=>p('第 '+q.ordinal+' 题',runs(q.stem))+media(q.stem.map(v=>v.url))+
            p('答案',q.answerText||'见备课讲义')+p('解析',q.explanation?.map(x=>runs(x.runs)).join(' '))).join('');
          await typeset(target);
        };
        return;
      }
      if(op==='print'){
        data=await request();
        if(!view.isConnected)return;
        await draw();await document.fonts.ready;
        await Promise.all([...view.querySelectorAll('img')].map(x=>x.decode().catch(()=>{})));
        if(view.isConnected)window.print();
      }
    }catch{
      if(op==='prep')view.querySelector('[role=status]').textContent='备课资料暂不可用。';
      else{view.querySelector('main').innerHTML=control('close','返回督导台')+'<p>课次或权限已变化，请刷新核对。</p>';}
    }finally{b.disabled=false;}
  };
  await draw();
}
