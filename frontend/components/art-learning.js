(()=>{
  'use strict';
  const c=window.MingshiV2Components, api=()=>window.MingshiV2Api;
  const esc=x=>api().escapeHtml(String(x??''));
  const icon=(name,size=18)=>window.MrxuIcons?.icon(name,size)||'';
  const name=k=>c.ArtMock.subjectName(k);
  const sources={recitation:'背诵错卡',practice:'基础训练错题',weekly:'周考错题',handout:'讲义/手写/回填错题'};
  const labels={...sources,practice:'基础错题',handout:'讲义回填'};
  const keys=Object.keys(sources);
  const stemSubjects=new Set(['math','phys','chem','bio']);
  const symbols=[['^','次方'],['⊆','子集'],['∈','属于'],['≠','不等于'],['√','根号']];
  const read=(path,body)=>api().requestJson('/api/v1/art-learning/'+path,{
    ...(body?{method:'POST',body}:{}),upgradeOnLocked:false,cache:'no-store'});
  const owner=()=>api().getSessionAuth()?.studentId;
  const btn=(text,action,primary=false)=>`<button type="button" class="v2-btn${primary?' v2-btn-primary':''}" data-learn="${esc(action)}">${esc(text)}</button>`;
  const safeImage=url=>/^\/api\/(?:v1\/art-|student\/senior-math-jingjiang\/assets\/)/.test(String(url||''));
  const renderText=s=>esc(s).replaceAll('{{blank}}',' ______ ').replace(/\{\{image:\d+\}\}/g,'（见题图）');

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
  const scheduled=new Set();
  const pending=new Map();
  function mount(el){
    if(el===grid&&identity===owner())return;
    serial++;pending.clear();scheduled.clear();clearTimeout(timer);
    grid=el;identity=owner();initialSource='';
    grid.addEventListener('click',e=>{
      const action=e.target.closest('[data-learn]')?.dataset.learn;
      if(action==='refresh'){
        const key=e.target.closest('[data-card-count]')?.dataset.cardCount;
        if(key==='review'||key==='weekly')return loadCard(key);
      }
      if(['history','scope'].includes(action))return weeklyInfo(e.target.closest('button'),action);
      const review=e.target.closest('[data-review-list]');
      if(review){
        initialSource=review.dataset.reviewList;
        window.MingshiV2App.navigateStudentView('review');
      }
    });
    refresh();
  }

  function refresh(only){
    if(!grid?.isConnected||identity!==owner())return;
    for(const key of ['review','weekly'])if(only!=='review'&&only!=='weekly'||key===only)scheduled.add(key);
    clearTimeout(timer);
    const rev=serial;
    timer=setTimeout(()=>{
      if(rev!==serial)return;
      for(const key of scheduled){
        const live=pending.get(key);
        if(live)live.again=true;
        else void loadCard(key);
      }
      scheduled.clear();
    },35);
  }

  function loadCard(key){
    if(!grid?.isConnected||identity!==owner()||pending.has(key))return;
    const root=grid,entry={},rev=serial;
    const current=()=>root.isConnected&&root===grid&&rev===serial&&identity===owner();
    const box=root.querySelector('[data-card-count="'+key+'"]');
    if(!box)return;
    pending.set(key,entry);
    if(box.querySelector('[data-learn=refresh]'))box.textContent='正在重新读取…';
    const path=key==='weekly'?'week?summary=1':'summary';
    const enqueue=c.StudentTaskCache?.background||((run)=>run());
    return Promise.resolve(enqueue(()=>current()?read(path):null)).then(data=>{
          if(!data)return;
          if(!current())return;
          if(key==='review'){
            const dueHint=data.due?`<small>今日可跨天复测 ${data.due} 道</small>`:'';
            box.innerHTML=`<strong>${data.pending} 待消</strong>${dueHint}<div class="learn-counts">${keys.map(k=>
              `<button type="button" data-review-list="${k}">${labels[k]} <b>${data.bySource?.[k]?.pending??0}</b></button>`).join('')}</div>`;
          }else{
            const {week,formal:f,practice:p,active,phase}=data;
            const state=active?('第 '+active.week+' 周'+name(active.subject)+(active.practice?'随练':'')+'进行中'):
              data.pending?'已交卷 · 待核分':f.count?f.points+'/'+f.total+' 分 · '+f.passed+'/'+f.count+' 科达标':
              phase==='upcoming'?'未开课':phase!=='round1'?'一轮已结束':'未开考';
            const detail=phase==='round1'?'点「本周考点范围」查看考点和关联讲义':'可查看已开放周次';
            box.innerHTML=`<strong>${active?'':'第 '+week+' 周 · '}${esc(state)}</strong><small>${detail}</small>`+
              (!active&&p.count&&!f.count?`<small>随练 ${p.points}/${p.total} 分</small>`:'');
            root.querySelector('[data-today-tool="art-weekly"]').textContent=active?'继续作答':f.count?'查看周考结果':'进入本周周测';
          }
    }).catch(error=>{
      if(!current())return;
      box.innerHTML=[402,403].includes(error.status)?'<small>暂无此项权限</small>':
        '<small>暂未读到数据</small>'+btn('重新读取','refresh');
    }).finally(()=>{
      if(pending.get(key)!==entry)return;
      pending.delete(key);
      if(entry.again&&current())void loadCard(key);
    });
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

  const notify=()=>refresh('review');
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
    const imgs=(q.images||[]).map((url,i)=>safeImage(url)?`<img src="${esc(url)}" alt="题图 ${i+1}">`:'').join('');
    const opts=(q.options||[]).map((o,i)=>{
      const text=typeof o==='string'?o:(o.key||String.fromCharCode(65+i))+'. '+o.text;
      return `<div class="learn-prompt-opt">${renderText(text)}</div>`;
    }).join('');
    return `<div class="learn-prompt">${renderText(q.stem)}${imgs}${opts}</div>`;
  }

  function renderStudyAid(aid,{open=false,label='按需查看：参考解析 / 四维详解 / 核心要点'}={}){
    if(!aid)return '';
    const d=aid.detailAnalysis;
    const core=aid.corePoints?.length?`<div class="learn-aid-block"><h5>核心要点</h5><ul>${aid.corePoints.map(p=>`<li>${renderText(p)}</li>`).join('')}</ul></div>`:'';
    const detail=d?`<div class="learn-aid-block"><h5>四维详解</h5>
      <div class="learn-aid-grid">
        <div><strong>一句话破题</strong><p>${renderText(d.hook_line)}</p></div>
        <div><strong>公式 / 模型 / 答题模板</strong><p>${renderText(d.formula_or_model)}</p></div>
        <div><strong>2–4 步拆解</strong><ol>${(d.step_by_step||[]).map(st=>`<li><b>${esc(st.step_title)}</b>：${renderText(st.action)}${st.pitfall?` <small>（易错点：${esc(st.pitfall)}）</small>`:''}</li>`).join('')}</ol></div>
        <div><strong>前置基础补漏</strong><ul>${(d.prerequisite_basics||[]).map(b=>`<li>${esc(b)}</li>`).join('')}</ul></div>
      </div></div>`:'';
    const analysis=aid.analysis?`<div class="learn-aid-block"><h5>参考解析</h5><p>${renderText(aid.analysis)}</p></div>`:'';
    const panels=aid.explanationPanels?.length?aid.explanationPanels.map(p=>`<div class="learn-aid-block"><h5>${esc(p.title||'解析')}</h5><p>${renderText(p.text)}</p></div>`).join(''):'';
    const note=aid.teacherNote?`<div class="learn-aid-block"><h5>教师备注</h5><p>${esc(aid.teacherNote)}</p></div>`:'';
    const imgs=(aid.solutionImages||[]).filter(safeImage).map((u,i)=>`<img src="${esc(u)}" alt="解析附图 ${i+1}">`).join('');
    const inner=core+detail+analysis+panels+note+(imgs?`<div class="learn-aid-block"><h5>解析附图</h5>${imgs}</div>`:'');
    if(!inner)return `<details class="learn-aid"${open?' open':''}><summary>${esc(label)}</summary><p class="learn-aid-empty">本题暂无额外解析资料，请先结合题干独立回忆作答。</p></details>`;
    return `<details class="learn-aid"${open?' open':''}><summary>${esc(label)}</summary>${inner}</details>`;
  }

  function optionParts(opt,idx){
    if(opt&&typeof opt==='object'){
      const code=String(opt.key||String.fromCharCode(65+idx)).trim().toUpperCase();
      return {code,text:`${code}. ${opt.text??''}`};
    }
    const str=String(opt??'');
    const m=/^\s*([A-Z])[.．、:：\s]+([\s\S]*)$/u.exec(str);
    const code=m?m[1]:String.fromCharCode(65+idx);
    return {code,text:str};
  }

  function hasAnswer(item,val){
    const type=item.question.inputType;
    if(type==='cloze')return Array.isArray(val)&&val.some(v=>String(v||'').trim());
    return Boolean(String(val||'').trim());
  }

  function paperScore(result) {
    const total = result.gradedCount ?? result.total;
    const score = total ? `得分 ${result.score} / ${total}（${result.accuracy}%）` : '已交卷';
    return score + (result.pendingCount ? ` · ${result.pendingCount} 题待老师复核` : '');
  }

  function renderPaperReport(ui,res,{onRetry,onDone}){
    let filter='all';
    const effectLabel={
      cleared:'1/2 → 2/2 已消灯',
      first_pass:'0/2 → 1/2 进入观察',
      same_day_repeat:'1/2 同日已巩固',
      pending:'暂不计分',
      wrong_reset:'答错归零 0/2',
      already_cleared:'已消灯 2/2 巩固'
    };
    const draw=()=>{
      const wrongIds=res.items.filter(x=>x.correct===false).map(x=>x.mistakeId);
      const visible=res.items.filter(x=>filter==='all'?true:filter==='wrong'?x.correct===false:filter==='pending'?x.graded===false:x.correct===true);
      const st=res.stats||{};
      const chips=[
        st.cleared?`<span class="learn-chip" data-tone="green">完成消灯 ${st.cleared} 题</span>`:'',
        st.firstPass?`<span class="learn-chip" data-tone="yellow">计入首过观察 ${st.firstPass} 题</span>`:'',
        st.sameDayRepeat?`<span class="learn-chip" data-tone="muted">同日重复练熟 ${st.sameDayRepeat} 题</span>`:'',
        st.wrongReset?`<span class="learn-chip" data-tone="red">答错归零待再练 ${st.wrongReset} 题</span>`:''
      ].filter(Boolean).join('');
      const nodeBanner=res.nodeUpdates?.length?`<div class="learn-node-sync"><strong>关联考点灯态同步：</strong>${res.nodeUpdates.map(u=>
        `${esc(u.nodeTitle||u.nodeId)} → ${u.light==='green'?'绿灯已消灯':'红灯待巩固'}`).join('；')}</div>`:'';

      ui.body.innerHTML=`<div class="learn-report">
        <div class="learn-report-head">
          <div><strong>本卷${esc(paperScore(res))}</strong>
          <small>按标准答案判分，待复核题暂不计分。跨天连续答对 2 次完成消灯。</small></div>
          <div class="learn-report-chips">${chips}</div>
        </div>
        ${nodeBanner}
        <div class="learn-report-tabs" role="group" aria-label="筛选判分结果">
          <button type="button" class="v2-btn v2-btn-sm" data-report-filter="all" aria-pressed="${filter==='all'}">全部（${res.items.length}）</button>
          <button type="button" class="v2-btn v2-btn-sm" data-report-filter="wrong" aria-pressed="${filter==='wrong'}">只看错题（${wrongIds.length}）</button>
          <button type="button" class="v2-btn v2-btn-sm" data-report-filter="correct" aria-pressed="${filter==='correct'}">只看答对（${res.items.filter(x=>x.correct===true).length}）</button>
          ${res.pendingCount?`<button type="button" class="v2-btn v2-btn-sm" data-report-filter="pending" aria-pressed="${filter==='pending'}">待老师复核（${res.pendingCount}）</button>`:''}
        </div>
        <div class="learn-report-list">
          ${visible.map((it,idx)=>`<article class="learn-report-item" data-correct="${it.correct}">
            <header class="learn-report-meta">
              <div><span class="learn-meta-badge" data-kind="${esc(it.source)}">${esc(it.sourceLabel)}</span>
              <strong>${esc(name(it.subject))}${it.nodeTitle?' · '+esc(it.nodeTitle):''}</strong></div>
              <div class="learn-row">
                <span class="learn-judge" data-ok="${it.correct}">${it.graded===false?'待老师复核':it.correct?'答对 · 1/1':'答错 · 0/1'}</span>
                <span class="learn-effect" data-effect="${esc(it.effect)}">${esc(effectLabel[it.effect]||'已记录')}</span>
              </div>
            </header>
            <div class="learn-prompt">${renderText(it.stem)}</div>
            <div class="learn-compare">
              <div><small>你的作答</small><p>${esc(it.submitted||'（未作答）')}</p></div>
              <div><small>标准 / 参考答案</small><p>${esc(it.expected||'见下方解析')}</p></div>
            </div>
            <p class="learn-rule-msg">${esc(it.ruleMessage)}</p>
            ${it.feedback?`<small class="learn-grade-hint">判分依据：${esc(it.feedback)}</small>`:''}
            ${renderStudyAid(it.studyAid,{open:!it.correct,label:'查看本题解析 / 四维详解 / 核心要点'})}
          </article>`).join('')||'<p class="learn-aid-empty">该筛选下没有题目。</p>'}
        </div>
        <div class="learn-paper-actions">
          ${wrongIds.length&&onRetry?`<button type="button" class="v2-btn v2-btn-primary" data-report-retry>仅重测本卷错题（${wrongIds.length} 题）</button>`:''}
          <button type="button" class="v2-btn" data-report-done>返回错题本</button>
        </div>
      </div>`;
      c.ArtMock.math(ui.body);
      ui.body.querySelectorAll('[data-report-filter]').forEach(b=>b.onclick=()=>{
        filter=b.dataset.reportFilter;
        draw();
      });
      ui.body.querySelector('[data-report-retry]')?.addEventListener('click',()=>onRetry(wrongIds));
      ui.body.querySelector('[data-report-done]')?.addEventListener('click',()=>onDone?.());
    };
    draw();
  }

  function openMistakePaper(paper,opener,{onSubmitted,onRetry}){
    const id=owner();
    const ui=c.ArtMock.dialog(`错题重测卷（共 ${paper.items.length} 题）`,opener);
    if(!ui)return;
    ui.element.classList.add('art-weekly-picker','learn-paper-dialog');
    const answers={};
    for(const it of paper.items){
      answers[it.mistakeId]=it.question.inputType==='cloze'?Array(it.question.blanks||1).fill(''):'';
    }
    let idx=0, submitted=false, busy=false;
    const present=()=>ui.element.open&&id===owner();

    function saveCurrentInputs(){
      const it=paper.items[idx];
      if(!it)return;
      const type=it.question.inputType;
      if(type==='single'){
        const checked=ui.body.querySelector('input[name="mp-choice"]:checked');
        answers[it.mistakeId]=checked?checked.value:'';
      }else if(type==='multiple'){
        answers[it.mistakeId]=[...ui.body.querySelectorAll('input[name="mp-choice"]:checked')].map(x=>x.value).sort().join('');
      }else if(type==='cloze'){
        answers[it.mistakeId]=[...ui.body.querySelectorAll('[data-mp-blank]')].map(x=>x.value);
      }else{
        const field=ui.body.querySelector('[data-mp-text]');
        if(field)answers[it.mistakeId]=field.value;
      }
    }

    function bindSymbols(scope){
      const bar=scope.querySelector('.learn-symbols');
      if(!bar)return;
      let active=scope.querySelector('[data-mp-blank],[data-mp-text]');
      scope.querySelectorAll('[data-mp-blank],[data-mp-text]').forEach(f=>f.addEventListener('focus',()=>{active=f}));
      bar.onpointerdown=e=>{if(e.target.closest('button'))e.preventDefault()};
      bar.onclick=e=>{
        const sym=e.target.closest('button')?.dataset.sym;
        if(!sym||!active)return;
        const start=active.selectionStart??active.value.length, end=active.selectionEnd??active.value.length;
        active.focus({preventScroll:true});
        active.setRangeText(sym,start,end,'end');
        active.dispatchEvent(new Event('input',{bubbles:true}));
      };
    }

    function renderRunner(){
      if(!present())return;
      const it=paper.items[idx];
      const q=it.question;
      const val=answers[it.mistakeId];
      const answeredCount=paper.items.filter(x=>hasAnswer(x,answers[x.mistakeId])).length;
      const streakText=it.streak===2?'已消灯 2/2':it.sameDayPassed?'今日已计 1/2':it.streak===1?'巩固观察 1/2':'待过关 0/2';

      let inputHtml='';
      if(q.inputType==='single'||q.inputType==='multiple'){
        const multi=q.inputType==='multiple';
        const selected=new Set(String(val||'').split(''));
        const opts=(q.options||[]).map((o,i)=>{
          const p=optionParts(o,i);
          return `<label class="learn-choice"><input type="${multi?'checkbox':'radio'}" name="mp-choice" value="${esc(p.code)}" ${selected.has(p.code)?'checked':''}><span>${renderText(p.text)}</span></label>`;
        }).join('');
        inputHtml=`<div class="learn-choices" role="${multi?'group':'radiogroup'}" aria-label="${multi?'多选题选项':'单选题选项'}">${opts}</div>`;
      }else if(q.inputType==='cloze'){
        const blanks=Array.isArray(val)?val:Array(q.blanks||1).fill('');
        inputHtml=`<div class="learn-blanks">${blanks.map((v,i)=>`<label>第 ${i+1} 空
          <input type="text" class="v2-input" data-mp-blank="${i}" value="${esc(v)}" maxlength="1024" placeholder="填写第 ${i+1} 空答案"></label>`).join('')}</div>`;
      }else if(q.inputType==='subjective'){
        inputHtml=`<label class="learn-field">写出解答要点或完整答案
          <textarea rows="5" class="v2-input" data-mp-text maxlength="4096" placeholder="请输入解答关键步骤或核心结论">${esc(val)}</textarea></label>`;
      }else{
        inputHtml=`<label class="learn-field">填写答案
          <input type="text" class="v2-input" data-mp-text value="${esc(val)}" maxlength="1024" placeholder="请输入你的答案"></label>`;
      }

      const stemTool=stemSubjects.has(it.subject)&&!['single','multiple'].includes(q.inputType)?
        `<div class="learn-symbols" role="group" aria-label="常用数学符号"><small>次方用 ^（如 x^2）</small><div>${symbols.map(([k,n])=>
          `<button type="button" data-sym="${k}" aria-label="插入${n}">${k}</button>`).join('')}</div></div>`:'';

      const imgs=(q.images||[]).filter(safeImage).map((u,i)=>`<img src="${esc(u)}" alt="题图 ${i+1}">`).join('');
      const sameDayTip=it.sameDayPassed?`<p class="learn-rule-banner">本题今日已计入 1 次有效过关，本次可继续练熟；需到 <b>${esc(it.next)}</b> 再答对 1 次完成消灯。</p>`:'';

      ui.body.innerHTML=`<div class="learn-paper">
        <div class="learn-paper-top">
          <span>第 ${idx+1} / ${paper.items.length} 题 · 已作答 ${answeredCount} / ${paper.items.length}</span>
          <div class="learn-paper-nav" role="navigation" aria-label="错题卷题号切换">
            ${paper.items.map((x,i)=>`<button type="button" data-jump="${i}" aria-current="${i===idx?'step':'false'}"
              data-answered="${hasAnswer(x,answers[x.mistakeId])}">${i+1}</button>`).join('')}
          </div>
        </div>
        <article class="learn-paper-card">
          <div class="learn-meta">
            <span data-kind="${esc(it.source)}">${esc(it.sourceLabel)}</span>
            ${esc(name(it.subject))} · ${esc(it.kindLabel)}${q.nodeTitle?' · '+esc(q.nodeTitle):''}
            <strong class="learn-paper-streak">${streakText}</strong>
          </div>
          ${sameDayTip}
          <div class="learn-prompt">${renderText(q.stem)}${imgs}</div>
          ${stemTool}
          <div class="learn-answer-box">${inputHtml}</div>
          ${renderStudyAid(q.studyAid)}
        </article>
        <div class="learn-paper-footer">
          <div class="learn-row">
            <button type="button" class="v2-btn" data-mp-prev ${idx===0?'disabled':''}>上一题</button>
            <button type="button" class="v2-btn" data-mp-next ${idx>=paper.items.length-1?'disabled':''}>下一题</button>
          </div>
          <button type="button" class="v2-btn v2-btn-primary" data-mp-submit ${busy?'disabled':''}>整卷交卷判分</button>
        </div>
      </div>`;
      c.ArtMock.math(ui.body);
      bindSymbols(ui.body);

      const updateNavDots=()=>{
        const count=paper.items.filter(x=>hasAnswer(x,answers[x.mistakeId])).length;
        ui.body.querySelector('.learn-paper-top span').textContent=`第 ${idx+1} / ${paper.items.length} 题 · 已作答 ${count} / ${paper.items.length}`;
        ui.body.querySelectorAll('[data-jump]').forEach((b,i)=>{b.dataset.answered=String(hasAnswer(paper.items[i],answers[paper.items[i].mistakeId]))});
      };
      ui.body.querySelector('.learn-answer-box').addEventListener('input',()=>{saveCurrentInputs();updateNavDots();});
      ui.body.querySelector('.learn-answer-box').addEventListener('change',()=>{saveCurrentInputs();updateNavDots();});
      ui.body.querySelectorAll('[data-jump]').forEach(b=>b.onclick=()=>{
        saveCurrentInputs();
        idx=Number(b.dataset.jump);
        renderRunner();
      });
      ui.body.querySelector('[data-mp-prev]')?.addEventListener('click',()=>{saveCurrentInputs();if(idx>0){idx--;renderRunner();}});
      ui.body.querySelector('[data-mp-next]')?.addEventListener('click',()=>{saveCurrentInputs();if(idx<paper.items.length-1){idx++;renderRunner();}});
      ui.body.querySelector('[data-mp-submit]')?.addEventListener('click',async()=>{
        if(busy||submitted)return;
        saveCurrentInputs();
        const unanswered=paper.items.length-paper.items.filter(x=>hasAnswer(x,answers[x.mistakeId])).length;
        if(unanswered>0&&!window.confirm(`还有 ${unanswered} 道题未填写，确定现在整卷交卷判分吗？`))return;
        busy=true;
        ui.status('正在自动判分并回写消灯记录…');
        const submitBtn=ui.body.querySelector('[data-mp-submit]');
        if(submitBtn)submitBtn.disabled=true;
        try{
          const res=await read('paper-submit',{paperId:paper.paperId,answers});
          if(!present())return;
          submitted=true;
          busy=false;
          ui.status();
          onSubmitted?.(res);
          notify();
          if(res?.nodeUpdates?.length && window.MingshiV2Store?.syncQbankProgress){
            const st=window.MingshiV2Store.getState?.();
            const stage=st?.lockedStage||st?.stage||'art_culture';
            api().requestJson('/api/qbank/stats?'+new URLSearchParams({stage,subjectKey:'all'}),{upgradeOnLocked:false,cache:'no-store'})
              .then(stats=>window.MingshiV2Store?.syncQbankProgress?.(stats)).catch(()=>{});
          }
          renderPaperReport(ui,res,{
            onRetry:wrongIds=>{ui.element.close();onRetry?.(wrongIds,opener);},
            onDone:()=>ui.element.close()
          });
        }catch(error){
          busy=false;
          if(present()){
            ui.status(error.message||'交卷失败，请重试。',true);
            if(submitBtn)submitBtn.disabled=false;
          }
        }
      });
    }

    renderRunner();
  }

  function openPaperHistory(opener,{onRetry}){
    const id=owner();
    const ui=c.ArtMock.dialog('近期错题重测卷记录',opener);
    if(!ui)return;
    ui.element.classList.add('art-weekly-picker','learn-paper-dialog');
    const present=()=>ui.element.open&&id===owner();
    async function loadList(){
      ui.status('正在读取记录…');
      try{
        const data=await read('paper-history');
        if(!present())return;
        ui.status();
        const rows=data.records||[];
        ui.body.innerHTML=`<ul class="art-mock-list">${rows.map(r=>`<li>
          <div><strong>${esc(r.submittedOn||r.createdOn)} · 错题重测卷（${r.total} 题）</strong>
          <span>${esc(paperScore(r))}${r.stats?.cleared?` · 消灯 ${r.stats.cleared} 题`:''}</span></div>
          <button type="button" class="v2-btn v2-btn-sm" data-history-id="${esc(r.paperId)}">查看判分详情</button>
        </li>`).join('')||'<li>暂无已提交的错题重测卷记录。</li>'}</ul>`;
        ui.body.querySelectorAll('[data-history-id]').forEach(b=>b.onclick=async()=>{
          b.disabled=true;
          try{
            const detail=await read('paper-history?paperId='+encodeURIComponent(b.dataset.historyId));
            if(!present())return;
            renderPaperReport(ui,detail.paper,{
              onRetry:wrongIds=>{ui.element.close();onRetry?.(wrongIds,opener);},
              onDone:()=>void loadList()
            });
          }catch(err){if(present()){ui.status(err.message,true);b.disabled=false;}}
        });
      }catch(err){if(present())ui.status(err.message,true);}
    }
    void loadList();
  }

  let requestedReview;
  function reviewDue(subject){
    requestedReview={id:owner(),subject};
    window.MingshiV2App.navigateStudentView('review');
  }
  function review(root,art){
    const id=owner(),due=requestedReview?.id===id&&requestedReview?.subject;
    requestedReview=null;
    const f={state:due?'due':'pending',source:due?'':initialSource,subject:due||'',page:1};
    initialSource='';
    let generation=0,items=[],selectedIds=new Set(),assembledLimit=10;
    root.className='learn-review';
    root.innerHTML=`<div class="learn-overview"><div><strong data-pending-total>正在读取…</strong>
      <small>${document.querySelector?.('meta[name="five-desk"]')?'本页消灯仅代表原题跨日连续答对两次。同类题还需至少两道独立变式全部通过且无待核验，才算掌握。':'同一道题需在不同日期连续答对两次。首次答对进入观察，跨日再次答对完成消灯，答错重新累计。'}</small></div>
      <div class="learn-row">${btn('近期错题卷','paper-history')}${btn('刷新','reload')}</div></div>
      <div class="learn-filters" role="group" aria-label="按来源筛选"></div>
      <div class="learn-row">
        <label>科目 <select data-subject class="v2-select"><option value="">全部科目</option></select></label>
        <label>状态 <select data-state class="v2-select">
          <option value="pending">待消（含观察）</option>
          <option value="due">今日可跨天复测</option>
          <option value="observing">巩固观察（1/2）</option>
          <option value="cleared">已消灯（2/2）</option>
          <option value="all">全部状态</option>
        </select></label>
      </div>
      <div class="learn-assembly">
        <div class="learn-assembly-group">
          <label class="learn-select-all"><input type="checkbox" data-select-page> 全选本页</label>
          <span class="learn-selected-badge" data-selected-count>已选 0 道</span>
          <button type="button" class="v2-btn v2-btn-primary" data-assemble-selected disabled>勾选生成错题重测卷 (0)</button>
        </div>
        <div class="learn-assembly-group">
          <label>卷面题量 <select data-limit class="v2-select">
            <option value="5">5 题</option><option value="10" selected>10 题</option>
            <option value="15">15 题</option><option value="20">20 题</option><option value="30">30 题</option>
          </select></label>
          <button type="button" class="v2-btn v2-btn-primary" data-assemble-filtered>按筛选一键生成错题重测卷</button>
        </div>
        <small>优先带入待消、今日可跨天复测与高频错题；点击任意错题卡片右侧按钮也可直接做题过关。</small>
      </div>
      <div role="status" data-review-msg></div>
      <div data-review-items></div>
      <div class="learn-row">${btn('专项与摸底卷错题','mock')}${btn('全科周考原卷错题','full')}</div>`;

    const $=s=>root.querySelector(s), msg=$('[data-review-msg]'), panel=$('[data-review-items]'), select=$('[data-subject]');

    $('[data-state]').value=f.state;
    function syncSelectionUi(){
      const count=selectedIds.size;
      $('[data-selected-count]').textContent=`已选 ${count} 道`;
      const selBtn=$('[data-assemble-selected]');
      selBtn.textContent=`勾选生成错题重测卷 (${count})`;
      selBtn.disabled=count===0;
      const pageToggle=$('[data-select-page]');
      if(pageToggle){
        pageToggle.disabled=!items.length;
        pageToggle.checked=items.length>0&&items.every(x=>selectedIds.has(x.id));
      }
    }

    async function launchPaper(payload,opener){
      msg.textContent='正在组卷并读取题目…';
      try{
        const {paper}=await read('paper-create',payload);
        if(!root.isConnected||owner()!==id)return;
        msg.textContent='';
        openMistakePaper(paper,opener,{
          onSubmitted:()=>{
            for(const it of paper.items)selectedIds.delete(it.mistakeId);
            void load();
          },
          onRetry:(wrongIds,btnOpener)=>void launchPaper({mode:'retry',ids:wrongIds},btnOpener)
        });
      }catch(err){
        if(root.isConnected)msg.textContent=err.message||'组卷失败，请重试。';
      }
    }

    async function load(){
      const n=++generation;
      msg.textContent='正在读取错题…';
      panel.replaceChildren();
      try{
        const result=await read('list?'+new URLSearchParams(f));
        if(!root.isConnected||n!==generation||id!==owner())return;
        const s=result.summary;
        items=result.items;
        $('[data-pending-total]').textContent=`${s.pending} 道待消 · ${s.due??0} 道今日可跨天复测 · ${s.observing} 道观察中`;
        $('.learn-filters').innerHTML=['',...keys].map(k=>`<button type="button" data-source="${k}" aria-pressed="${f.source===k}">
          ${k?sources[k]:'全部来源'}<b>${k?(s.bySource?.[k]?.pending??0):s.pending}</b></button>`).join('');
        select.replaceChildren(new Option('全部科目',''),...result.subjects.map(k=>new Option(name(k),k)));
        select.value=f.subject;
        msg.textContent=items.length?'勾选多道题可自由组卷，或按当前筛选一键生成错题卷连贯作答。':'当前筛选下没有错题。';
        panel.innerHTML=items.map((item,i)=>{
          const checked=selectedIds.has(item.id);
          const tone=item.streak===2?'green':item.crossDayDue&&item.streak===1?'due':item.streak===1?'yellow':'red';
          const stateText=item.awaiting?'待老师核验':item.streak===2?'已消灯 2/2':item.sameDayPassed?'今日已计 1/2 · 待次日复测':
            item.crossDayDue&&item.streak===1?'今日可跨天消灯 1/2':item.streak===1?'巩固观察 1/2':'待过关 0/2';
          const actionText=item.streak===2?'再练巩固':item.sameDayPassed?'同日再练熟':item.crossDayDue&&item.streak===1?'跨天复测消灯':
            item.streak===1?'再练一题':'做题过关';
          const primary=item.streak===0||(item.crossDayDue&&item.streak===1);
          const slotText=item.kind==='gaokao'?'全科周考':item.kind==='mock'?'真题/手写模考':item.kind==='handout'?'数学精品讲义':
            item.kind==='backfill'?'回填/靶向错题':item.kind==='qbank'?'考点过关':item.kind==='weekly'?'第 '+item.slot+' 周':'第 '+item.slot+' 天';
          return `<article class="learn-item" data-mistake-id="${item.id}">
            <label class="learn-check-wrap" aria-label="勾选 ${esc(item.title)}">
              <input type="checkbox" class="learn-check" data-select-id="${item.id}" ${checked?'checked':''}>
            </label>
            <div class="learn-item-body">
              <div class="learn-meta"><span data-kind="${esc(item.source)}">${esc(sources[item.source]||item.source)}</span>${esc(name(item.subject))} · ${esc(slotText)}</div>
              <strong>${esc(item.title)}</strong>
              <small>最近收录 ${esc(item.lastOn)} · 累计 ${item.occurrences} 次${item.streak<2?` · 下次可消灯复测 ${esc(item.next)}`:''}</small>
            </div>
            <div class="learn-row learn-item-actions">
              <span class="learn-state" data-tone="${tone}">${stateText}</span>
              <button type="button" class="v2-btn${primary?' v2-btn-primary':''}" data-single-paper="${i}">${actionText}</button>
            </div>
          </article>`;
        }).join('')+`<div class="learn-row">${result.page>1?btn('上一页','prev'):''}${result.more?btn('下一页','next'):''}</div>`;
        c.ArtMock.math(panel);
        syncSelectionUi();
      }catch(error){if(n===generation)msg.textContent=error.message}
    }

    root.addEventListener('change',e=>{
      if(e.target.matches('[data-select-id]')){
        const mid=Number(e.target.dataset.selectId);
        if(e.target.checked)selectedIds.add(mid);
        else selectedIds.delete(mid);
        syncSelectionUi();
        return;
      }
      if(e.target.matches('[data-select-page]')){
        for(const it of items){
          if(e.target.checked)selectedIds.add(it.id);
          else selectedIds.delete(it.id);
        }
        panel.querySelectorAll('[data-select-id]').forEach(cb=>{cb.checked=e.target.checked});
        syncSelectionUi();
        return;
      }
      if(e.target.matches('[data-limit]')){
        assembledLimit=Number(e.target.value)||10;
        return;
      }
      if(e.target.matches('[data-subject],[data-state]')){
        f.page=1;
        f.subject=select.value;
        f.state=$('[data-state]').value;
        void load();
      }
    });

    root.onclick=e=>{
      const b=e.target.closest('button');
      if(!b||owner()!==id)return;
      if(b.hasAttribute('data-source')){f.source=b.dataset.source;f.page=1;return void load();}
      if(b.hasAttribute('data-assemble-selected')){
        if(!selectedIds.size)return;
        return void launchPaper({mode:'selected',ids:[...selectedIds]},b);
      }
      if(b.hasAttribute('data-assemble-filtered')){
        return void launchPaper({mode:'filtered',source:f.source,subject:f.subject,state:f.state,limit:assembledLimit},b);
      }
      if(b.hasAttribute('data-single-paper')){
        const item=items[Number(b.dataset.singlePaper)];
        if(item)return void launchPaper({mode:'single',ids:[item.id]},b);
        return;
      }
      const key=b.dataset.learn;
      if(key==='paper-history'){
        return openPaperHistory(b,{onRetry:(wrongIds,opener)=>void launchPaper({mode:'retry',ids:wrongIds},opener)});
      }
      if(key==='mock')return c.ArtMock.openStudent(b,'stage','wrong');
      if(key==='full')return c.ArtGaokaoWeekly.showWrongBook(b);
      if(key==='prev'||key==='next'){f.page+=key==='next'?1:-1;return void load();}
      if(key==='reload')return void load();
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
          const x=s.bySource?.[k]||{rate:null,occurrences:0,total:0,cleared:0,pending:0,observing:0};
          return `<div><strong>${sources[k]}</strong><b>${x.rate==null?'—':x.rate+'%'} 消灯率</b>
          <small>产生 ${x.occurrences} 次 · 去重 ${x.total} 道</small>
          <small>已消 ${x.cleared} · 待消 ${x.pending}（观察 ${x.observing}）</small></div>`;
        }).join('')}</div><small>累计统计，按学员、来源、科目和题目去重。消灯率为已消灯题数占去重后总题数的比例。</small>
        ${pending.map((r,i)=>`<details><summary>${esc(name(r.subject))} · ${sources[r.source]||r.source} · 主观题待核验</summary>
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
  window.addEventListener('focus',()=>{
    if(!grid?.isConnected||document.hidden||pending.size||grid.querySelector('[data-learn=refresh]'))return;
    refresh();
  });
  c.ArtLearning={cards,mount,refresh,review,reviewDue,staff,flagButton,mark};
})();
