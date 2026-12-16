(()=>{
  'use strict';
  const c=window.MingshiV2Components, api=()=>window.MingshiV2Api;
  const esc=x=>api().escapeHtml(String(x??''));
  const icon=(name,size=18)=>window.MrxuIcons?.icon(name,size)||'';
  const name=k=>c.ArtMock.subjectName(k);
  const sources={recitation:'背诵错卡',practice:'基础训练错题',weekly:'周考错题'};
  const labels={...sources,practice:'基础错题'};
  const keys=Object.keys(sources);
  const read=(path,body)=>api().requestJson('/api/v1/art-learning/'+path,{
    ...(body?{method:'POST',body}:{}),upgradeOnLocked:false,cache:'no-store'});
  const owner=()=>api().getSessionAuth()?.studentId;
  const btn=(text,action,primary=false)=>`<button type="button" class="v2-btn${primary?' v2-btn-primary':''}" data-learn="${action}">${esc(text)}</button>`;
  function cards(){
    const card=(key,title,symbol,tone,content,button,footer)=>`<article class="student-today-card" data-tone="${tone}" aria-labelledby="student-${key}-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon(symbol,24)}</span><h2 id="student-${key}-title">${title}</h2>
        <div class="learn-counter" role="status" data-card-count="${key}">${content}</div>
        <div class="student-today-card-actions">${button}</div>
      </div><div class="student-today-card-tools" data-today-tools="${key}">${footer}</div></article>`;
    const quick=(text,action,ic)=>`<button type="button" class="student-today-tool" data-learn="${action}" aria-haspopup="dialog">${icon(ic)}${text}</button>`;
    return card('review','错题复盘','rotate-ccw','red','读取待消数量…',
      '<button type="button" class="student-today-action" data-review-list data-primary-action>复盘错题</button>','')+
      card('weekly','每周周考','clipboard-list','indigo','读取本周考点…',
        '<button type="button" class="student-today-action" data-primary-action data-today-tool="art-weekly" aria-haspopup="dialog">进入本周周测</button>',
        quick('历次周考记录','history','calendar-days')+quick('本周考点范围','scope','list-checks'));
  }
  let grid,identity,serial=0,timer,initialSource='';
  function mount(el){
    grid=el;identity=owner();initialSource='';
    grid.addEventListener('click',e=>{
      const action=e.target.closest('[data-learn]')?.dataset.learn;
      if(action==='refresh')return refresh();
      if(['history','scope'].includes(action))return weeklyInfo(e.target.closest('button'),action);
      const review=e.target.closest('[data-review-list]');
      if(review){
        initialSource=review.dataset.reviewList;
        window.MingshiV2App.navigateStudentView('review');
      }
    });
    refresh();
  }
  function refresh(){
    if(!grid?.isConnected||identity!==owner())return;
    clearTimeout(timer);
    const rev=++serial;
    const root=grid,current=()=>rev===serial&&root.isConnected&&identity===owner();
    timer=setTimeout(()=>{
      if(!current())return;
      for(const [path,key] of [['summary','review'],['week','weekly']]){
        const box=root.querySelector('[data-card-count="'+key+'"]');
        read(path).then(data=>{
          if(!current())return;
          if(key==='review'){
            box.innerHTML=`<strong>${data.pending} 待消</strong><div class="learn-counts">${keys.map(k=>
              `<button type="button" data-review-list="${k}">${labels[k]} <b>${data.bySource[k].pending}</b></button>`).join('')}</div>`;
          }else{
            const {week,formal:f,practice:p,active,phase}=data;
            const state=active?('第 '+active.week+' 周'+name(active.subject)+(active.practice?'随练':'')+'进行中'):
              data.pending?'已交卷 · 待核分':f.count?f.points+'/'+f.total+' 分 · '+f.passed+'/'+f.count+' 科达标':
              phase==='upcoming'?'未开课':phase!=='round1'?'一轮已结束':'未开考';
            const detail=phase==='round1'?'课程考点 '+data.scope.length+' 个 <span data-scope-line>关联讲义 '+(data.guides?.length??'—')+' 份</span>':'可查看已开放周次';
            box.innerHTML=`<strong>${active?'':'第 '+week+' 周 · '}${esc(state)}</strong><small>${detail}</small>`+
              (!active&&p.count&&!f.count?`<small>随练 ${p.points}/${p.total} 分</small>`:'');
            root.querySelector('[data-today-tool="art-weekly"]').textContent=active?'继续作答':f.count?'查看周考结果':'进入本周周测';
          }
        }).catch(()=>{if(current())box.innerHTML=btn('重新读取','refresh')});
      }
    },35);
  }
  const score=r=>r.total?r.points+'/'+r.total+' 分'+(r.passed==null?'':r.passed?' · 达标':' · 待巩固'):'待核分';
  function weeklyInfo(opener,mode){
    const history=mode==='history',id=owner();
    const ui=c.ArtMock.dialog(history?'历次周考记录':'本周考点范围',opener);
    if(!ui)return;
    ui.element.classList.add('art-weekly-picker');
    async function load(page){
      ui.body.innerHTML='正在读取…';
      try{
        const data=await read(history?'history?page='+page:'week');
        if(!ui.element.open||id!==owner())return;
        if(!history){
          ui.body.innerHTML=`<strong>第 ${data.week} 教学周</strong><p>统计本周前五个学习日中已开放的背诵章节和训练考点，同科同名合并。讲义统计关联的已审核内容和本周已下发的课堂讲义。</p>`+
            [['课程考点',data.scope],['关联讲义',data.guides]].map(([title,list])=>`<section><h3>${title} · ${list?.length??'暂不可用'}</h3>
            ${(list||[]).map(x=>`<p>${esc(name(x.subject))}　${esc(x.title)}</p>`).join('')}</section>`).join('');
          return;
        }
        ui.body.innerHTML=`<p>正式周测和随练分列。正式卷按开考时的分档标准判断，未分档按 90% 判断。</p><ul class="art-mock-list">${data.records.map((r,i)=>
          `<li><div><strong>第 ${r.week} 周 · ${esc(name(r.subject))} · ${r.practice?'随练':'正式周测'}</strong>
          <span>${r.status==='active'?'进行中':r.status==='graded'?score(r):'待核分'}</span></div>
          ${btn(r.status==='active'?'继续作答':'查看答卷',i)}</li>`).join('')||'<li>还没有作答记录。</li>'}</ul>
          <div>${page>1?btn('上一页','prev'):''} ${data.more?btn('下一页','next'):''}</div>`;
        ui.body.onclick=e=>{
          const control=e.target.closest('[data-learn]');
          if(!control||owner()!==id)return;
          const key=control.dataset.learn;
          if(key==='next'||key==='prev')return load(page+(key==='next'?1:-1));
          const r=data.records[+key];
          c.ArtWeekly.launch(ui,r.week,{...r,subjectKey:r.subject},r.status==='active'?'resume':'result',control,()=>load(page));
        };
      }catch(error){if(ui.element.open)ui.status(error.message,true)}
    }
    void load(1);
  }
  const notify=()=>refresh();
  function flagButton(kind){
    const account=api().getSessionAuth();
    return ['weekly','100d','120d','gaokao','variant','classic'].includes(kind)&&account?.role==='student'&&!account.anonymousCourse&&!account.trial?
      '<button type="button" class="v2-btn v2-btn-sm" data-mistake-flag>未掌握，加入复盘</button>':'';
  }
  async function mark(button,config,attempt,index){
    button.disabled=true;
    try{
      await read('mark',{kind:config.course,slot:config.dayIndex,attempt:attempt.attemptId,item:attempt.items[index].id});
      button.textContent='已加入错题复盘';
      notify();
    }catch{button.disabled=false;button.textContent='收录失败，重试'}
  }
  function renderPrompt(q){
    const imgs=(q.images||[]).map((url,i)=>/^\/api\/v1\/art-/.test(url)?`<img src="${esc(url)}" alt="题图 ${i+1}">`:'').join('');
    return `<div class="learn-prompt">${esc(q.stem).replaceAll('{{blank}}',' ______ ').replace(/\{\{image:\d+\}\}/g,'（见题图）')}${imgs}
      ${q.options.map((o,i)=>`<div>${esc(typeof o==='string'?o:(o.key||String.fromCharCode(65+i))+'. '+o.text)}</div>`).join('')}</div>`;
  }
  function exercise(item,opener,refreshList){
    const id=owner(),ui=c.ArtMock.dialog(name(item.subject)+' · 错题过关',opener);
    if(!ui)return;
    ui.element.classList.add('art-weekly-picker');
    const key={id:item.id,version:item.version};
    const present=()=>ui.element.open&&id===owner();
    ui.status('正在读取题目…');
    read('question',key).then(({question:q})=>{
      if(!present())return;
      ui.status();
      ui.body.innerHTML=renderPrompt(q)+`<form class="learn-form">${Array.from({length:q.blanks||1},(_,i)=>`<label>${q.blanks?'第 '+(i+1)+' 空':q.options.length?'填写选项字母':'你的答案'}
        <textarea rows="${q.rubric?5:1}" required maxlength="4096" class="v2-input"></textarea></label>`).join('')}
        <button type="submit" class="v2-btn v2-btn-primary">${q.rubric?'提交给老师核验':'提交复测'}</button></form>`;
      c.ArtMock.math(ui.body);
      ui.body.querySelector('form').onsubmit=async e=>{
        e.preventDefault();
        const button=e.target.querySelector('button');
        button.disabled=true;
        try{
          const values=[...e.target.querySelectorAll('textarea')].map(x=>x.value);
          const r=await read('check',{...key,answer:q.blanks?values:values[0]});
          refreshList();notify();
          if(!present())return;
          const title=r.awaiting?'已交给老师核验':r.streak===2?'连续两次答对，已消灯':r.correct?'本次答对，进入巩固观察':'本次答错，明天重新复测';
          e.target.outerHTML=`<section class="learn-feedback"><h3>${title}</h3>${r.awaiting?'':`<p>参考答案　${esc(r.expected)}</p>${esc(r.analysis)}`}</section>`;
          c.ArtMock.math(ui.body);
        }catch(error){if(present()){button.disabled=false;ui.status(error.message,true)}}
      };
    }).catch(error=>{if(present())ui.status(error.message,true)});
  }

  function review(root,art){
    const id=owner(),f={state:'pending',source:initialSource,subject:'',page:1};
    initialSource='';
    let generation=0,items=[];
    root.className='learn-review';
    root.innerHTML=`<div class="learn-overview"><div><strong data-pending-total>正在读取…</strong>
      <small>同一道题需在不同日期连续答对两次。首次答对进入观察，答错重新累计。</small></div>${btn('刷新','reload')}</div>
      <div class="learn-filters" role="group" aria-label="按来源筛选"></div>
      <div class="learn-row"><label>科目 <select data-subject class="v2-select"><option value="">全部科目</option></select></label>
      <label>状态 <select data-state class="v2-select"><option value="pending">待消（含观察）</option><option value="observing">巩固观察</option>
      <option value="cleared">已消灯</option><option value="all">全部状态</option></select></label></div>
      <div role="status" data-review-msg></div><div data-review-items></div>
      <div class="learn-row">${btn('专项与摸底卷错题','mock')}${btn('全科周考原卷错题','full')}</div>`;
    const $=s=>root.querySelector(s), msg=$('[data-review-msg]'),panel=$('[data-review-items]');
    const select=$('[data-subject]');
    async function load(){
      const n=++generation;
      msg.textContent='正在读取错题…';
      panel.replaceChildren();
      try{
        const result=await read('list?'+new URLSearchParams(f));
        if(!root.isConnected||n!==generation||id!==owner())return;
        const s=result.summary;
        items=result.items;
        $('[data-pending-total]').textContent=s.pending+' 道待消 · '+s.observing+' 道观察中';
        $('.learn-filters').innerHTML=['',...keys].map(k=>`<button type="button" data-source="${k}" aria-pressed="${f.source===k}">
          ${k?sources[k]:'全部来源'}<b>${k?s.bySource[k].pending:s.pending}</b></button>`).join('');
        select.replaceChildren(new Option('全部科目',''),...result.subjects.map(k=>new Option(name(k),k)));
        select.value=f.subject;
        msg.textContent=items.length?'来源旁的数字为各科合计待消数，包含观察中的题目。':'当前筛选下没有错题。';
        panel.innerHTML=items.map((item,i)=>`<article class="learn-item">
          <div><div class="learn-meta"><span data-kind="${item.source}">${sources[item.source]}</span>${esc(name(item.subject))} · ${item.kind==='gaokao'?'全科周考':item.kind==='weekly'?'第 '+item.slot+' 周':'第 '+item.slot+' 天'}</div>
          <strong>${esc(item.title)}</strong><small>最近收录 ${esc(item.lastOn)} · 累计 ${item.occurrences} 次</small></div>
          <div class="learn-row"><span class="learn-state">${item.awaiting?'待老师核验':item.streak===2?'已消灯 2/2':item.streak===1?'巩固观察 1/2':'待过关 0/2'}</span>
          ${item.canCheck?btn('开始复测',i,true):item.streak!==2&&!item.awaiting?`<small>${item.next} 可复测</small>`:''}</div></article>`).join('')+
          `<div class="learn-row">${result.page>1?btn('上一页','prev'):''}${result.more?btn('下一页','next'):''}</div>`;
        c.ArtMock.math(panel);
      }catch(error){if(n===generation)msg.textContent=error.message}
    }
    root.onchange=()=>{f.page=1;f.subject=select.value;f.state=$('[data-state]').value;void load()};
    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||owner()!==id)return;
      const key=b.dataset.learn;
      if(b.hasAttribute('data-source')){f.source=b.dataset.source;f.page=1;return load()}
      if(key==='mock')return c.ArtMock.openStudent(b,'stage','wrong');
      if(key==='full')return c.ArtGaokaoWeekly.showWrongBook(b);
      if(key==='prev'||key==='next')f.page+=key==='next'?1:-1;
      if(items[key])return exercise(items[key],b,load);
      void load();
    };
    void load();
  }
  async function staff(root,studentId){
    if(!root)return;
    const id=c.ArtMock.authKey();
    const revision=root.dataset.statsRevision=String(Number(root.dataset.statsRevision||0)+1);
    const current=()=>root.isConnected&&id===c.ArtMock.authKey()&&root.dataset.statsRevision===revision;
    root.classList.add('learn-staff');
    const route='staff'+(studentId?'?'+new URLSearchParams({studentId}):'');
    root.textContent='正在统计错题…';
    try{
      const {summary:s,pending}=await read(route);
      if(!current())return;
      root.innerHTML=`<div class="learn-row"><h3>${studentId?'所教学科':'全站艺考'} · 错题过关</h3>${btn('更新统计','reload')}</div>
        <div class="learn-stats">${keys.map(k=>{
          const x=s.bySource[k];
          return `<div><strong>${sources[k]}</strong><b>${x.rate==null?'—':x.rate+'%'} 消灯率</b>
          <small>产生 ${x.occurrences} 次 · 去重 ${x.total} 道</small>
          <small>已消 ${x.cleared} · 待消 ${x.pending}（观察 ${x.observing}）</small></div>`;
        }).join('')}</div><small>累计统计，按学员、来源、科目和题目去重。消灯率为已消灯题数占去重后总题数的比例。</small>
        ${pending.map((r,i)=>`<details><summary>${esc(name(r.subject))} · ${sources[r.source]} · 主观题待核验</summary>
          ${renderPrompt(r.question)}<p>学员作答　${esc(r.answer)}</p><p>参考答案　${esc(r.expected)}</p>
          ${btn('核验正确','yes'+i)} ${btn('核验错误','no'+i)}</details>`).join('')}<div role="status"></div>`;
      c.ArtMock.math(root);
      root.onclick=async e=>{
        const key=e.target.closest('[data-learn]')?.dataset.learn;
        if(!key||!current())return;
        if(key==='reload')return staff(root,studentId);
        const r=pending[parseInt(key.replace(/^\D+/,''),10)];
        if(!r)return;
        e.target.disabled=true;
        try{
          await read('grade',{studentId,id:r.id,version:r.version,correct:key.startsWith('yes')});
          if(current())void staff(root,studentId);
        }catch(error){root.querySelector('[role=status]').textContent=error.message;e.target.disabled=false}
      };
    }catch(error){
      if(current()){
        root.hidden=error.status===403;
        root.textContent=error.message;
      }
    }
  }
  window.addEventListener('focus',refresh);
  c.ArtLearning={cards,mount,refresh,review,staff,flagButton,mark};
})();

