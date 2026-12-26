/* frontend/components/art-learning.js */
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

  function review(root,art){
    const id=owner(),f={state:'pending',source:initialSource,subject:'',page:1};
    initialSource='';
    let generation=0,items=[],selectedIds=new Set(),assembledLimit=10;
    root.className='learn-review';
    root.innerHTML=`<div class="learn-overview"><div><strong data-pending-total>正在读取…</strong>
      <small>同一道题需在不同日期连续答对两次。首次答对进入观察，跨日再次答对完成消灯，答错重新累计。</small></div>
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
  c.ArtLearning={cards,mount,refresh,review,staff,flagButton,mark};
})();

;
/* frontend/components/student-today.js */
(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const icon = (name, size) => window.MrxuIcons?.icon(name, size) || '';
  const expiry = 60000;
  const imageLimit = 12;
  const imageSize = 1024 * 1024;
  const packets = new Map();
  const images = new Map();
  // Bound background fan-out only. Explicit study actions never wait behind prefetches.
  const backgroundQueue=[];
  let running=0;
  function drain(){
    while(running<2 && backgroundQueue.length){
      const job=backgroundQueue.shift();
      if(job.owner!==cacheOwner){job.resolve();continue;}
      running++;
      Promise.resolve().then(job.run).then(job.resolve,job.reject).finally(()=>{running--;drain();});
    }
  }
  function background(run){
    return new Promise((resolve,reject)=>{
      backgroundQueue.push({run,resolve,reject,owner:cacheOwner});
      drain();
    });
  }
  let cacheOwner = '';
  let home;

  function owner(account) {
    return account?.role === 'student' && account.studentId ? `${account.accountId || ''}:${account.studentId}` : '';
  }

  function clearImages() {
    for (const entry of images.values()) {
      entry.controller.abort();
      if (entry.url) URL.revokeObjectURL(entry.url);
    }
    images.clear();
  }

  function sync(account) {
    const next = owner(account);
    if (cacheOwner === next) return;
    cacheOwner = next;
    for (const entry of packets.values()) entry.controller.abort();
    packets.clear();
    clearImages();
  }

  function entryFor(path) {
    const entry = packets.get(path);
    return entry && (!entry.completed || performance.now() - entry.completed < expiry) ? entry : null;
  }

  function read(path, { fresh = false } = {}) {
    const options = { upgradeOnLocked: false };
    if (!cacheOwner || cacheOwner !== owner(api().getSessionAuth())) return api().requestJson(path, options);
    const previous = entryFor(path);
    if (previous && (!fresh || !previous.completed)) return previous.promise;
    if (packets.size >= 16) {
      for(const [key,record] of packets)if(record.completed){packets.delete(key);break;}
    }
    const entry = { controller: new AbortController(), data: undefined, completed: 0 };
    entry.promise = api().requestJson(path, { ...options, signal: entry.controller.signal }).then(data => {
      entry.data = data;
      entry.completed = performance.now();
      return data;
    }).catch(error => {
      if (packets.get(path) === entry) packets.delete(path);
      throw error;
    });
    packets.set(path, entry);
    return entry.promise;
  }

  function peek(path) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? entryFor(path)?.data : undefined;
  }

  function idle(action) {
    const currentOwner = cacheOwner;
    const run = () => {
      if (currentOwner && cacheOwner === currentOwner) action();
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 50);
  }

  function warmImages(...items) {
    if (navigator.connection?.saveData) return;
    const links = [...new Set(items.slice(0, 3).flatMap(item => item?.images || []))].slice(0, 4);
    for (const path of links) {
      if (typeof path !== 'string' || !/^\/api(?:\/art\/guest-trial\/course)?\/v1\/art-(?:100d|120d)\/images\/[a-f\d]{64}\.webp$/.test(path) ||
          !cacheOwner || cacheOwner !== owner(api().getSessionAuth()) || images.has(path)) continue;
      if (images.size >= imageLimit) break;
      const entry = { controller: new AbortController(), url: '' };
      images.set(path, entry);
      void fetch(path, { credentials: 'same-origin', priority: 'low', signal: entry.controller.signal }).then(async response => {
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/') ||
            Number(response.headers.get('Content-Length')) > imageSize) {
          await response.body?.cancel();
          throw new Error('image unavailable');
        }
        const image = await response.blob();
        if (images.get(path) !== entry || image.size > imageSize) throw new Error('image unavailable');
        entry.url = URL.createObjectURL(image);
      }).catch(() => {
        if (images.get(path) === entry) images.delete(path);
      });
    }
  }

  function image(url) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? images.get(url)?.url : undefined;
  }

  // Retry only the failed image. Do not recreate a question or discard typed answers.
  document.addEventListener('error', event => {
    const image = event.target;
    if (!image?.matches?.('img[data-course-image]') || !image.isConnected || image.dataset.retrying) return;
    image.dataset.retrying = 'true';
    const original = new URL(image.dataset.courseImage, location.href);
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'v2-btn v2-btn-sm';
    retry.textContent = '图片加载失败，重新加载';
    image.after(retry);
    retry.onclick = async event => {
      event.stopPropagation();
      if (retry.disabled) return;
      retry.disabled = true;
      retry.textContent = '正在重新加载…';
      let blobUrl;
      try {
        if (original.origin === location.origin) {
          const response = await fetch(original, { cache:'no-store', signal:AbortSignal.timeout(15000) });
          if (!response.ok) throw Object.assign(new Error(), { status:response.status });
          blobUrl = URL.createObjectURL(await response.blob());
        }
        if (!image.isConnected) return;
        image.src = blobUrl || original.href;
        await image.decode();
        delete image.dataset.retrying;
        retry.remove();
      } catch (error) {
        const reason = error.status === 404 ? '找不到图片' : [401,403].includes(error.status) ? '请核对登录及权限' :
          error.name === 'TimeoutError' ? '图片加载超时' : error.name === 'EncodingError' ? '图片无法解码' : '图片加载失败';
        retry.textContent = reason + '，重试';
      } finally {
        retry.disabled = false;
        if (blobUrl) URL.revokeObjectURL(blobUrl);
      }
    };
  }, true);

  function invalidate(prefix) {
    for (const [path, entry] of packets) {
      if (path.startsWith(prefix)) {
        entry.controller.abort();
        packets.delete(path);
      }
    }
  }

  const lights = [['gray','未开始'], ['red','薄弱待消'], ['yellow','待巩固'], ['green','已过关']];
  const lightSubject = state => state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all';

  function lightSummary(enrolled, anonymous) {
    const items = lights.map(([color, label]) => {
      const content = `<i aria-hidden="true"></i><span>${label}</span><strong data-light-count="${color}">—</strong>`;
      return `<li data-tone="${color}">${enrolled ? `<button type="button" data-light-filter="${color}"
        aria-controls="studentLightResults" aria-expanded="false">${content}${icon('chevron-down', 16)}</button>` : content}</li>`;
    });
    return `<ul class="student-today-lights" aria-label="${anonymous ? '科目任务进度' : '四色消灯'}">${items.join('')}</ul>
      ${anonymous ? '<small>按课程日历统计，每科每天的背诵或基础训练各计一项。</small>' : '<small data-strategic-count hidden></small>'}
      ${enrolled ? `<section id="studentLightResults" aria-labelledby="studentLightHeading" hidden>
        <header><h2 id="studentLightHeading"></h2>
          <input type="search" data-light-search aria-label="搜索筛选结果" placeholder="搜索学科、章节或考点">
          <button type="button" data-light-close>收起</button>
        </header>
        <div data-light-list></div>
        <footer><button type="button" data-light-page="-1">上一页</button>
          <span data-light-position role="status"></span><button type="button" data-light-page="1">下一页</button>
        </footer>
      </section>` : ''}`;
  }

  function renderLightPage(ui) {
    const panel = ui.root.querySelector('#studentLightResults');
    const input = panel.querySelector('[data-light-search]');
    const term = input.value.trim().toLowerCase();
    const matches = term ? ui.points.filter(point => point.text.includes(term)) : ui.points;
    const size = 8;
    const pages = Math.ceil(matches.length / size);
    ui.page = Math.max(0, Math.min(ui.page || 0, pages - 1));
    const start = ui.page * size;
    const label = lights.find(([key]) => key === ui.light)[1];
    panel.querySelector('h2').textContent = `${label} · ${matches.length} 个考点`;
    const esc = api().escapeHtml;
    const list = panel.querySelector('[data-light-list]');
    list.innerHTML = matches.length
      ? matches.slice(start, start + size).map(point => `<div><small>${esc(point.group)}</small>
        <strong>${esc(point.title)}</strong>${point.baseline ? '<small>已登记基线评估</small>' : ''}</div>`).join('')
      : `<p>${term ? '没有匹配的考点，试试其他关键词。' : '此状态下暂无考点。'}</p>`;
    panel.querySelector('footer').hidden = pages < 2;
    panel.querySelector('[data-light-position]').textContent = pages ? `${ui.page + 1} / ${pages}` : '';
    panel.querySelector('[data-light-page="-1"]').disabled = ui.page === 0;
    panel.querySelector('[data-light-page="1"]').disabled = ui.page + 1 >= pages;
  }

  function filterLights(ui, color) {
    const panel = ui.root.querySelector('#studentLightResults');
    const input = panel.querySelector('[data-light-search]');
    if (ui.light !== color) {
      input.value = '';
      ui.page = 0;
      ui.light = color;
    }
    for (const button of ui.root.querySelectorAll('[data-light-filter]')) {
      button.setAttribute('aria-expanded', String(button.dataset.lightFilter === color));
    }
    panel.hidden = !color;
    if (!color) {
      input.oninput = null;
      ui.points = null;
      return;
    }
    // Match the overview's subject scope and exclude strategically deferred points.
    ui.points = [];
    const { state } = ui;
    store().getAllNodesForStage(state.stage, lightSubject(state)).forEach((point, sortOrder) => {
      const { light, lockedGray, baseline } = store().getNodeLightInfo(point.nodeId, { ...point, sortOrder });

      if (lockedGray || light !== color) return;
      const group = [point.subjectLabel, point.chapterTitle].filter(Boolean).join(' · ');
      const title = point.title || point.nodeId;
      ui.points.push({ group, title, baseline, text: `${group} ${title}`.toLowerCase() });
    });
    input.oninput = () => { ui.page = 0; renderLightPage(ui); };
    renderLightPage(ui);
  }
  const cards = [
    ['recitation', '背诵过关', 'book-open', 'green', '已过关'],
    ['practice', '基础训练', 'pencil', 'yellow', '进度'],
    ['review', '错题复盘', 'rotate-ccw', 'red', '待消']
  ];
  function lightsCard() {
    return `<article class="student-today-card student-lights-card" data-tone="green" data-lights-card aria-labelledby="student-lights-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon('list-checks', 24)}</span>
        <div class="student-lights-copy">
          <h2 id="student-lights-title">考点过关</h2>
          <small class="student-lights-sub">按章节逐个过关消灯 · 灰未做 / 红&lt;80% / 黄80-89% / 绿≥90%</small>
        </div>
        <div class="student-lights-stats" data-lights-card-stats role="status">
          <strong data-lights-card-ratio>读取中</strong>
          <div class="student-lights-pills" data-lights-card-breakdown></div>
        </div>
        <div class="student-today-card-actions">
          <button type="button" class="student-today-action" data-primary-action data-today-step="lights">进入考点过关</button>
        </div>
      </div>
    </article>`;
  }
  // The card names all 366 source files. The catalog shows its actual lesson count after pairing editions.
  const handouts = ['handouts', '高中数学精品', 'library-big', 'indigo', '已作答'];
  const handoutEntries = {
    handouts: 'browse', 'handouts-practice': 'practice',
    'handouts-catalog': 'catalog', 'handouts-wrong': 'wrong'
  };

  const artActions = {
    recitation: [['read', '先学卡片', 'book-open'], ['recitation', '直接检测', 'play']],
    practice: [['study', '先学详解', 'book-open'], ['practice', '直接检测', 'play']],
    review: [['review', '错题复盘', 'rotate-ccw']]
  };

  function card([key, title, glyph, color, metric], art, enrolled) {
    // 183 lessons. The student and teacher editions count as a single lesson.
    const math = key === 'handouts';
    const ordinary = { recitation: '开始背诵', practice: '开始训练', review: '复盘错题' };
    if (!art && key === 'practice') metric = '题 · 今日已练';
    const actions = math ? [['handouts', '选学精讲', 'book-open'], ['handouts-practice', '开始自测', 'play']]
      : art ? artActions[key] : [[key, ordinary[key], 'play']];
    const tools = math ? toolButton('handouts-catalog', '讲义目录', 'folder-open') +
      toolButton('handouts-wrong', '精讲错题', 'rotate-ccw') : '';
    return `<article class="student-today-card" data-tone="${color}" ${art && !enrolled ? 'data-art-task' : ''} aria-labelledby="student-${key}-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon(glyph, 32)}</span>
        ${math ? '<div class="student-handout-heading">' : ''}<h2 id="student-${key}-title">${title}</h2>
        ${math ? `<small class="student-lesson-subtitle">高中数学 · 183讲</small></div>
          <details class="student-handout-count"><summary class="student-handout-subtitle" title="高中数学 · 366份精讲（含教师版和学生版）">高中数学 · 366份精讲</summary>
          <div><strong>学生目录 · 183讲</strong><p data-handout-breakdown aria-live="polite"></p>
          <p>正式学生账号均可选学，高中数学以外的学段和科目无需完成。</p>
          <p>183 讲 × 师生双版＝366 份。每讲含学生版和教师版各一份，目录按讲次合并展示。已作答包含错题，精讲错题按最后一次结果单独统计。</p></div></details>` : ''}
        <span class="student-today-metric" id="student-${key}-metric" data-today-metric="${key}" data-pending title="${metric}" role="status">读取中</span>
        <div class="student-today-card-actions">${actions.map(([action, label, symbol], index) => `
          <button type="button" class="student-today-action" ${index === 0 ? 'data-primary-action' : ''} data-today-step="${action}"
            ${art || math ? '' : `aria-labelledby="student-${key}-title student-${key}-action"`}
            aria-describedby="student-${key}-metric" aria-haspopup="dialog">${icon(symbol, 22)}<span id="student-${key}-action${index || ''}">${label}</span></button>`).join('')}</div>
      </div><div class="student-today-card-tools" data-today-tools="${key}" ${tools ? '' : 'hidden'}>${tools}</div>
    </article>`;
  }

  function setMetric(root, key, value) {
    const element = root.querySelector(`[data-today-metric="${key}"]`);
    if (!element) return;
    element.dataset.metricTitle ??= element.title;
    element.title = typeof value === 'string' && /[\u3400-\u9fff]/.test(value) ? '' : element.dataset.metricTitle;
    const next = value == null ? '读取中' : String(value);
    if (key === 'handouts' && !/^\d+\/\d+$/.test(next)) delete element.dataset.brief;
    if (element.textContent !== next) element.textContent = next;
    element.toggleAttribute('data-pending', value == null);
  }

  function metricRetry(ui, key, action) {
    if (ui.root.querySelector(`[data-today-metric="${key}"] button`)) return;
    setMetric(ui.root, key, '');
    const target = ui.root.querySelector(`[data-today-metric="${key}"]`);
    if (!target) return;
    target.title = '';
    const retry = document.createElement('button');
    retry.type = 'button';
    retry.className = 'v2-btn v2-btn-sm';
    retry.textContent = '读取失败，重试';
    retry.onclick = async () => {
      if ((!action && ui!==home)||retry.disabled) return;
      retry.disabled=true;
      setMetric(ui.root,key,null);
      if(action)return action();
      if(key==='handouts')return refreshHandouts(ui);
      if(key==='recitation')return readRecitationCount(ui,store().todayShanghaiIso(),true);
    };
    target.replaceChildren(retry);
  }

  function toolButton(key, label, glyph) {
    return `<button type="button" data-today-tool="${key}" class="student-today-tool" aria-haspopup="dialog">${icon(glyph, 24)}${label}</button>`;
  }

  window.addEventListener('mrxu-handout-scored', () => {
    if (home?.root?.isConnected && home.root.querySelector('[data-handout-breakdown]')) void refreshHandouts(home);
  });

  function writeHandoutReport(ui, data) {
    const host=ui.root.querySelector('[data-handout-report]');
    if(!host || home!==ui)return;
    const esc=api().escapeHtml;
    if(data.error){
      host.innerHTML='<h2>高中数学精品</h2><p>暂时未能读取精讲记录。请稍后重试。</p><button type="button" class="v2-btn" data-refresh-handout-report>重新读取</button>';
      host.querySelector('button').onclick=()=>{if(home===ui)void refreshHandouts(ui);};
      return;
    }
    const {documents,completed,correct,wrong,held,practiceId}=data;
    if(!documents.length){host.hidden=true;return;}
    host.hidden=false;
    const latest=documents.filter(d=>d.lastAttemptAt).sort((a,b)=>b.lastAttemptAt.localeCompare(a.lastAttemptAt))[0];
    const observed=completed+held;
    const pending=documents.reduce((n,d)=>n+Number(d.awaitingCount??d.pendingCount??0),0);
    const recentLesson=latest?.title?.replace(/（学生版）(?:\s*-.*)?$/u,'');
    const stamp=latest && new Date(latest.lastAttemptAt).toLocaleString('zh-CN',
      {timeZone:'Asia/Shanghai',hour12:false,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'});
    host.innerHTML=`<h2>高中数学精品</h2>
      ${observed ? `<p class="study-memo">已作答 ${observed} 题，最近答对 ${correct} 题，精讲错题 ${wrong} 题。</p>
        ${pending?`<p>待教师复核 ${pending} 题。自评不计正确，尚在核对的重做题沿用上次核验结果。</p>`:''}
        ${latest?`<p>最近作答　${esc(stamp)}（北京时间）<br>${esc(recentLesson||latest.title)}</p>`:''}
        <p>按每题最近一次核验统计。此处只计精讲自测，与基础训练、隔日复测分别记录。</p>` :
        '<p>选一讲进入自测，提交第一题后，这里会列出已作答、答对和待复核的题数。</p>'}
      <div class="handout-report-actions">
        ${wrong?`<button type="button" class="v2-btn v2-btn-primary" data-report-handouts="wrong">复习 ${wrong} 道精讲错题</button>`:''}
        <button type="button" class="v2-btn" data-report-handouts="browse">${practiceId?'继续本轮自测':observed?'回到精讲':'选学一讲'}</button>
      </div>`;
  }

  async function refreshHandouts(ui) {
    ui.handoutRequest?.abort();
    const request = ui.handoutRequest = new AbortController();
    try {
      const fetchSummary=async()=>{
        const data=await api().requestJson('/api/student/senior-math-jingjiang/documents',{
          signal:request.signal,upgradeOnLocked:false,cache:'no-store'
        });
        if(!Array.isArray(data?.documents))throw new Error('精讲记录返回不完整');
        return data;
      };
      const {documents,practiceId}=await fetchSummary();
      if (home !== ui || ui.handoutRequest !== request) return;
      const readAction = ui.root.querySelector('#student-handouts-action');
      const quizAction = ui.root.querySelector('#student-handouts-action1');
      if (readAction) readAction.textContent = practiceId ? '返回本轮' : '选学精讲';
      if (quizAction) quizAction.textContent = practiceId ? '继续自测' : '开始自测';
      const catalog = ui.root.querySelector('[data-today-tool="handouts-catalog"]');
      if (catalog && documents.length) {
        const label = catalog.querySelector('[data-lesson-count]') || document.createElement('span');
        label.dataset.lessonCount = '';
        label.textContent = '（' + documents.length + '讲）';
        catalog.append(label);
      }
      let completed = 0, total = 0, wrong = 0, correct = 0, held=0;
      for (const doc of documents) {
        completed += doc.completedCount;
        held += Number(doc.pendingCount || 0);
        wrong += doc.wrongCount || 0;
        correct += doc.correctCount || 0;
        total += doc.questionCount;
      }
      writeHandoutReport(ui,{documents,completed,correct,wrong,held,practiceId});
      const link = ui.root.querySelector('[data-today-tool="handouts-wrong"]');
      if (link) {
        const label = link.querySelector('[data-wrong-count]') || document.createElement('span');
        label.dataset.wrongCount = '';
        label.textContent = wrong ? '（' + wrong + '）' : '';
        link.append(label);
      }
      const metric = ui.root.querySelector('[data-today-metric="handouts"]');
      if (metric) {
        const summary = '本版已作答 ' + (completed+held) + ' 题，最近答对 ' + correct + ' 题，精讲错题 ' + wrong + ' 题。'+(held?'另有 '+held+' 题待教师复核，自评未计正确。':'')+'换版仅沿用题目与判分依据均一致的文本题记录。';
        metric.dataset.metricTitle = summary;
        if (total) metric.dataset.brief = '已作答';
        else delete metric.dataset.brief;
        const breakdown = ui.root.querySelector('[data-handout-breakdown]');
        if (breakdown) breakdown.textContent = total ? summary : '';
      }
      setMetric(ui.root, 'handouts', total ? `${completed+held}/${total}` : '暂无内容');
    } catch (error) {
      if (home !== ui || ui.handoutRequest !== request || request.signal.aborted) return;
      const report=ui.root.querySelector('[data-handout-report]');
      if(report){
        if([402,403].includes(error.status))report.hidden=true;
        else writeHandoutReport(ui,{error:true});
      }
      if ([402,403].includes(error.status)) setMetric(ui.root, 'handouts', '未开通');
      else metricRetry(ui, 'handouts');
    }
  }

  function openHandouts(ui, entry, opener,shortCount=0) {
    const reader = ui.dialog = components.StudentHandouts.open({ entry, opener,shortCount, onClose() {
      if (home !== ui || ui.dialog !== reader) return;
      ui.dialog = null;
      ui.restoreNav = null;
      if (ui.state.studentView === 'handouts') {
        history.replaceState(history.state, '', ui.source?'/student?view='+ui.source:'/student');
        window.MingshiV2App.renderApp();
      }
      if(home===ui && !ui.root.querySelector("[data-art-grid]"))void refreshHandouts(ui);
      else if(ui.source==='report')home?.root?.querySelector('[data-handout-report]')?.focus({preventScroll:true});
      else if(ui.source)home?.root?.querySelector(ui.source==='resources'?'[data-resource=handouts]':'[data-from-handouts]')?.focus({preventScroll:true});
    } });
    // The native modal makes everything outside it inert. Keep the existing navigation
    // reachable and restore the same DOM node before the reader removes itself.
    const nav = document.getElementById('v2TopNavRoot');
    if (nav && nav.childElementCount) {
      const slot = document.createComment('student navigation');
      nav.before(slot);
      reader.prepend(nav);
      ui.restoreNav = () => {
        if (nav.parentElement === reader) slot.replaceWith(nav);
      };
      reader.addEventListener('close', ui.restoreNav, { capture: true, once: true });
    }
  }

  const recitationQueue = date => `/api/v1/art-sprint/recitation/offline/summary?${new URLSearchParams({ date })}`;

  function openOrdinary(ui, key, opener) {
    const modules = window.MingshiV2Modules;
    const { state } = ui;
    const dialog = document.createElement('dialog');
    const title = cards.find(card => card[0] === key)[1];
    dialog.className = 'student-today-dialog';
    dialog.setAttribute('aria-labelledby', 'student-task-title');
    dialog.innerHTML = `<header><h2 id="student-task-title">${title}</h2><button type="button" data-task-close>${icon('chevron-left', 24)}返回</button></header><div data-task-content></div>`;
    const target = dialog.querySelector('[data-task-content]');
    dialog.querySelector('[data-task-close]').onclick = () => dialog.close();
    dialog.onclose = () => {
      dialog.remove();
      if (home !== ui) return;
      opener.focus({ preventScroll: true });
      if (key === 'practice' || key === 'recitation') refreshOrdinary(ui, true);
    };
    document.body.append(dialog);
    ui.dialog = dialog;
    dialog.showModal();
    if (key === 'recitation') {
      modules.ModuleSceneStudy.renderTodayRecitation(target, state, {
        subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined,
        compact: true,
        onVerified: () => refreshOrdinary(ui, true)
      });
    } else if (key === 'practice') modules.Module4Exam.render(target, state, { view: 'targeted' });
    else if(window.StudentBlindPractice?.mountCycles) reviewHub(ui,target,opener);
    else modules.ModuleSceneStudy.renderTodayReview(target, state, { compact: true });
  }

  function reviewHub(ui,host,opener) {
    const account=api().getSessionAuth();
    const paid=api().hasPremiumAccess?.();
    const wrong=ui.root.querySelector('[data-wrong-count]')?.textContent||'';
    const grouped=ui.art && !ui.art.freeArt && components.ArtLearning;
    host.innerHTML=`<section class="review-hub" data-review-hub>
      ${grouped?'<div data-art-reviews></div><h2>其他复盘与专项训练</h2>':''}
      <div class="scene-actions" role="group" aria-label="切换错题来源">
        ${ui.art&&!grouped?'<button class="v2-btn" type="button" data-from-art="recitation-review">背诵错卡</button><button class="v2-btn" type="button" data-from-art="practice-review">基础错题</button>':''}
        <button class="v2-btn" type="button" data-from-ordinary>普通复盘</button>
        <button class="v2-btn" type="button" data-from-handouts>精品错题${api().escapeHtml(wrong)}</button>
      </div>
      ${paid?'<div data-variant-queue></div>':'<p>免费摸底的隔日与第七天复测，可在今日学习的首练记录中继续。</p>'}
      <div data-ordinary-errors></div></section>`;
    if(grouped) grouped.review(host.querySelector('[data-art-reviews]'),ui.art);
    const ordinary=host.querySelector('[data-ordinary-errors]');
    const openOrdinaryReview=()=>{
      if(!paid){
        ordinary.innerHTML='<p class="study-memo">正式复盘会在完成课程训练后开放。免费练习可回到今日学习查看首练记录，继续隔日复测。</p><a class="v2-btn" href="/student">查看今日学习</a>';
        return;
      }
      if (!ordinary.childElementCount)window.MingshiV2Modules.ModuleSceneStudy.renderTodayReview(ordinary, ui.state, {compact:true});
      ordinary.tabIndex=-1;
      ordinary.focus({preventScroll:true});
    };
    host.querySelector('[data-from-ordinary]').onclick=()=>{openOrdinaryReview();ordinary.scrollIntoView({block:'nearest'});};
    if (!ui.art&&paid) openOrdinaryReview();
    const go=callback=>{
      const current=host.closest('dialog');
      if(current){current.addEventListener('close',()=>{if(home===ui)callback();},{once:true});current.close();}
      else callback();
    };
    host.querySelectorAll('[data-from-art]').forEach(btn=>btn.onclick=()=>go(()=>ui.art.open(btn.dataset.fromArt,opener)));
    host.querySelector('[data-from-handouts]').onclick=()=>go(()=>{
      ui.handoutEntry={entry:'wrong',opener};
      window.MingshiV2App.navigateStudentView('handouts');
    });
    if(paid&&account?.studentId) void window.StudentBlindPractice?.mountCycles(host.querySelector('[data-variant-queue]'));
  }

  async function prepareOffline(ui, fresh, localOnly = false) {
    const host = ui.root.querySelector('[data-today-tools="recitation"]');
    const offline = window.MingshiOfflineRecitation;
    if (!host || !offline || ui.state.scenePreview || !api().hasPremiumAccess?.()) return;
    const revision = ui.offlineRevision = (ui.offlineRevision || 0) + 1;
    let details = host.querySelector('[data-offline-status]');
    if (!details) {
      details = document.createElement('details');
      details.dataset.offlineStatus = '';
      details.innerHTML = '<summary>准备离线包…</summary><p role="status"></p>' +
        '<a class="student-today-tool" href="/public/offline-recitation.html">打开离线背诵</a>' +
        '<button class="student-today-tool" type="button">更新背诵包</button>';
      details.querySelector('button').onclick = () => refreshOrdinary(ui, true);
      host.replaceChildren(details);
      host.hidden = false;
    }
    const refresh = details.querySelector('button');
    refresh.disabled = true;
    const pack = await offline.load({ refresh:fresh, localOnly }).catch(() => null);
    if (home !== ui || revision !== ui.offlineRevision) return;
    const ready = pack?.offlineReady && pack.date === store().todayShanghaiIso();
    const count = ready ? pack.items.length : 0;
    const pending = ready ? pack.pendingCount : 0;
    const rejected = ready && pack.items.find(item => item.syncRejected);
    details.querySelector('summary').textContent = !ready ? '离线包未就绪' : !count ? '暂无离线内容' :
      pending ? '待同步 ' + pending + ' 条' : rejected ? '有记录未通过' : '可离线背诵 · ' + count + ' 条';
    const synced = pack?.syncedAt ? '最近更新 ' + new Date(pack.syncedAt).toLocaleTimeString('zh-CN', { timeZone:'Asia/Shanghai' }) : '';
    details.querySelector('p').textContent = ready
      ? [synced, '待同步 ' + pending + ' 条', rejected && (rejected.reason || '同步未通过') + '，请重新核对'].filter(Boolean).join(' · ')
      : '请检查网络与本机存储后重试。';
    details.querySelector('a').hidden = !count;
    refresh.disabled = false;
  }

  window.addEventListener?.('mrxu-offline-result', () => {
    if (home && !home.art) void prepareOffline(home, false, true);
  });

  async function readRecitationCount(ui,date,fresh){
    const revision=ui.countRevision=(ui.countRevision||0)+1;
    const current=()=>home===ui && ui.countRevision===revision;
    try{
      const data=await read(recitationQueue(date),{fresh});
      if(!current())return;
      if(!data?.ok||!Number.isInteger(data.total))return metricRetry(ui,'recitation');
      setMetric(ui.root,'recitation',data.total?`${data.passed}/${data.total}`:'暂无内容');
    }catch(error){
      if(!current())return;
      if([402,403].includes(error.status))setMetric(ui.root,'recitation','未开通');
      else metricRetry(ui,'recitation');
    }
  }

  function refreshOrdinary(ui, fresh = false) {
    const { state, root } = ui;
    const date = store().todayShanghaiIso();
    const account = api().getSessionAuth();
    const free = !(api().hasPremiumAccess?.(account) || api().getArtLearningScope?.(account)?.internal);
    // Count submitted targeted exams, including server-synced revisions only once.
    const shanghai = new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' });
    const attempts = new Map();
    for (const report of state.examReports || []) {
      if (report.stage !== state.stage || report.type !== 'targeted' || report.isArtDemoReport ||
          (state.activeScene === 'weekend_burst' && report.subjectKey !== state.selectedSubject)) continue;
      const time = Date.parse(report.createdAt);
      if (Number.isFinite(time) && shanghai.format(time) === date) {
        attempts.set(report.attemptId || report.reportId, Number(report.totalQuestions) || 0);
      }
    }
    setMetric(root, 'practice', free ? '诊断体验' : [...attempts.values()].reduce((sum, n) => sum + n, 0));
    if (ui.metricsDate === date && !fresh) return;
    ui.metricsDate = date;
    idle(async () => {
      if (home !== ui) return;
      const revision = ui.metricsRevision = (ui.metricsRevision || 0) + 1;
      const current = () => home === ui && ui.metricsRevision === revision;
      if (free) setMetric(root, 'recitation', '体验');
      else {
        // Preparing a first pack can assign today's material. Read the total afterwards.
        await prepareOffline(ui, fresh);
        if (!current()) return;
        void readRecitationCount(ui,date,fresh);
      }
      if (!navigator.connection?.saveData) {
        void window.MingshiV2Modules.ModuleSceneStudy?.prefetchTodayRecitation(ui.state, {
          subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined
        });
      }
    });
  }

  function bindPriority(ui,account) {
    const root=ui.root.querySelector('[data-priority]');
    if (!root) return;
    const esc=api().escapeHtml;
    const student=account.studentId;
    const weak=ui.state.wrongBank?.find(item=>!item.resolved && (!item.stage || item.stage===ui.state.stage));
    const secondary=ui.state.stage!=='junior';
    let minutes=5;
    const key='mrxu.today.minutes.'+student;
    try {const last=Number(sessionStorage.getItem(key)); if ([5,15,30].includes(last)) minutes=last;}catch{}
    function update() {
      const shortCount=({5:2,15:5,30:10})[minutes];
      const subject=weak?.subjectKey || account.enrolledSubjects?.[0] || account.subscriptions?.find(s=>s.allowedSubject)?.allowedSubject ||
        (ui.state.selectedSubject!=='all' && ui.state.selectedSubject) || 'math';
      const art=!!ui.art;
      const repeat=!art && account.membershipStatus==='free' && ui.signedPractice && minutes!==30;
      const handout=secondary && !art && account.membershipStatus==='free' && minutes!==5 && !repeat;
      const sample=!secondary && !art && account.membershipStatus==='free' && minutes===30;
      const free=account.membershipStatus==='free';
      const title=repeat ? (minutes===5?'重做首练 · '+ui.signedPractice.topic:'回看摸底原卷') : art ? (minutes===5?'先学三张卡':minutes===15?'读例题，再练同类题':'完成一组闭卷训练') :
        handout?'高中数学精品自测':sample?'读样卷，独立重做一题':free?(minutes===15?'五题摸底后再做针对练习':'做五题摸底，找到第一处失分'):
          weak?'先补最早未订正的考点':'完成一组基础练习';
      const condition=repeat ? (minutes===5?'独立重做一题，核对第一步。重练不改成绩和复测时间。':'重答已做过的摸底题，核对每题错因。不占用新额度。') : art ? (minutes===5?'翻卡后做 3 卡短练，按空核对。':minutes===15?'学完一个考点，独立练一题。':'完成当科训练，正确率达到 90% 亮绿灯。') :
        handout?`先做 ${shortCount} 题，核验后订正错项。` : sample?'读一份样卷讲义，遮住答案写出关键步骤，再核对错因。':
          free ? (minutes===15?'提交 5 题，再练报告推荐的薄弱项，写出错因。':'答完 5 题并找出最需要补的考点。') :
        `最多 ${shortCount} 题，独立作答后核对过程，正确率达到 90% 亮绿灯。`;
      root.innerHTML=`<div class="priority-copy"><span>今日优先 · 约 ${minutes} 分钟</span>
        <h2>${esc(title)}</h2><p>${esc(condition)}</p></div>
        <div class="priority-actions"><div role="group" aria-label="选择练习时长">${[5,15,30].map(n=>`<button type="button"
          aria-pressed="${minutes===n}" data-duration="${n}">${n} 分钟</button>`).join('')}</div>
        <button type="button" data-priority-start>${art && ui.art.freeArt?'进入免费体验':'开始这项任务'}</button></div>`;
      for (const choice of root.querySelectorAll('[data-duration]')) choice.onclick=()=>{
        if (home!==ui || api().getSessionAuth()?.studentId!==student) return;
        minutes=Number(choice.dataset.duration);
        window.MrxuPreferences?.choose('practiceMinutes',String(minutes),root);
        try{sessionStorage.setItem(key,String(minutes));}catch{}
        update();root.querySelector('[aria-pressed=true]')?.focus({preventScroll:true});
      };
      const begin=root.querySelector('[data-priority-start]');
      begin.onclick=()=>{
        if (home!==ui || api().getSessionAuth()?.studentId!==student) return;
        if (repeat) return location.assign('/exam-photo-diagnosis?'+new URLSearchParams({
          track:ui.signedPractice.track,resumePractice:'1',repeat:minutes===5?'first':'screen'}));
        if (art) return ui.art.open(minutes===5?'read':minutes===15?'study':'practice',begin);
        if (handout) {
          ui.handoutEntry={entry:'practice',opener:begin,shortCount};
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (!free && window.MingshiV2Modules.ModuleQbank?.openScope?.({stage:ui.state.stage,subjectKey:subject,
          nodeId:weak?.nodeId||'',shortCount,scopeLabel:minutes+' 分钟短练'})) return;
        location.assign('/exam-photo-diagnosis?'+new URLSearchParams({
          ...(sample?{sample:subject}:{quick:'1',minutes}),track:secondary?'senior':'junior',subject}));
      };
    }
    ui.refreshPriority=update;
    update();
    if(!ui.state.scenePreview)window.MrxuPreferences?.watch('practiceMinutes',root,value=>{
      if (home!==ui || api().getSessionAuth()?.studentId!==student || minutes===Number(value)) return;
      if (root.contains(document.activeElement)) return false;
      minutes=Number(value);
      try{sessionStorage.setItem(key,value);}catch{}
      update();
    });
  }

  async function resumeScreening(ui,claim=false) {
    const box=ui.root.querySelector('[data-first-practice]');
    if (!box) return;
    const query=new URLSearchParams(location.search);
    const intent=query.get('task')==='first-practice';
    try {
      const data=await api().requestJson('/api/public/enrollment/quick-progress',{method:'POST',body:{claim},upgradeOnLocked:false});
      if (home!==ui || !box.isConnected || !data?.practice) return;
      const {saved,topic,nextOn,completed,label,steps,track}=data.practice;
      const recommended=ui.root.querySelector('[data-priority]');
      const due = nextOn && nextOn<=new Date().toLocaleDateString('sv-SE',{timeZone:'Asia/Shanghai'});
      const text=completed?'已完成三轮练习':due?'今天可做，约 3 分钟':nextOn+' 开放';
      if(recommended){
        ui.signedPractice=saved && steps>0 ? data.practice : null;
        recommended.hidden=Boolean(due || !saved);
        if(!recommended.hidden && ui.signedPractice)ui.refreshPriority?.();
      }
      const safe=api().escapeHtml;
      box.innerHTML=`<div class="student-practice-progress"><div><strong>${safe(label)} · ${safe(topic)}</strong>
        <p>${safe(text)}　进度 ${steps}/3</p></div>
        ${saved?'':'<button type="button" class="v2-btn v2-btn-primary" data-practice-bind>保存到当前账号</button>'}
        ${due?`<a class="v2-btn v2-btn-primary" href="/exam-photo-diagnosis?track=${encodeURIComponent(track)}&amp;resumePractice=1">继续练习</a>`:''}</div>`;
      box.hidden=false;
      const btn=box.querySelector('[data-practice-bind]');
      if (btn) btn.onclick=async()=>{btn.disabled=true;await resumeScreening(ui,true);btn.disabled=false;};
      if (intent) {
        query.delete('task');
        history.replaceState(history.state,'',location.pathname+(query.size?'?'+query:'')+location.hash);
        if (btn) btn.focus();
      }
    } catch (error) {
      if (home!==ui || !box.isConnected || !(claim || intent)) return;
      box.hidden=false;
      box.innerHTML='<p>首练记录暂未同步，请在原设备检查登录账号。</p><button class="v2-btn" type="button">重新读取进度</button>';
      box.querySelector('button').onclick=()=>resumeScreening(ui);
    }
  }

  function openPhase(ui,opener) {
    const d=document.createElement('dialog');
    d.className='student-today-dialog phase-study';
    d.setAttribute('aria-label','面授阶段检测');
    d.innerHTML='<header><h2>面授阶段检测</h2><button type="button" data-task-close>返回</button></header><div data-phase-host></div>';
    d.querySelector('[data-task-close]').onclick=()=>d.close();
    ui.dialog=d;
    d.addEventListener('close',()=>{if(ui.dialog===d)ui.dialog=null;d.remove();if(opener.isConnected)opener.focus({preventScroll:true});},{once:true});
    document.body.append(d);d.showModal();
    window.MingshiV2Modules.ModuleFamilyReport.renderPhaseMocks(d.querySelector('[data-phase-host]'),ui.state);
  }

  function learningHub(root,state,account,art,view) {
    const key=cacheOwner+'/hub/'+view+'/'+state.stage+'/'+account.membershipStatus;
    if(home?.key===key&&home.root===root&&root.querySelector('[data-learning-hub]')){
      home.state=state;home.art=art;return;
    }
    close();
    const review=view==='review';
    const track=art?'art':state.stage==='junior'?'junior':'senior';
    const quick='/exam-photo-diagnosis?quick=1&amp;track='+track;
    const link=(route,title,desc,symbol,url)=>'<a class="study-source" href="'+url+'" '+
      (route?'data-resource="'+route+'"':'')+'>'+icon(symbol,22)+'<span><strong>'+title+'</strong><small>'+desc+'</small></span>'+icon('chevron-right',18)+'</a>';
    const resources=[
      link('knowledge','知识库','按教材和章节查概念、例题与方法。','book-open','/knowledge'),
      link('','资料目录（全部资料 / 72篇古诗文）','查看全部整套资料、必背古诗文（72篇）原文与默写，点击即可在线阅读。','library-big','/content-library'),
      link('','必背古诗文（72篇）','直达《劝学》《师说》等 72 篇必背古诗文全文与默写。','book-open','/content-library?q=72%E7%AF%87%E5%BF%85%E8%83%8C%E5%8F%A4%E8%AF%97%E6%96%87'),
      link('qbank','题库','选学科和考点，按题型完成练习。','library-big','/qbank'),
      link('handouts','高中数学精品','183 讲，每讲含学生版和教师版，共 366 份。','book-open','/student?view=handouts'),
      link('deeptutor','答疑','带着题目或步骤提问，查看之前的解答。','circle-help','/deeptutor')
    ].join('');
    const mock=art&&!art.freeArt?'<button type="button" class="study-source" data-placement>'+icon('shield-check',22)+
      '<span><strong>艺考全脱产摸底卷</strong><small>已开通全脱产课程的学员按科计时作答，用于入学定级。</small></span>'+icon('chevron-right',18)+'</button>':
      art?'<p class="study-memo">全脱产摸底卷用于入学定级，需开通艺考全脱产课程。当前可先完成三分钟快测。</p>':'';
    root.innerHTML='<section class="student-today student-learning-hub" data-learning-hub="'+view+'" aria-labelledby="v2WorkspaceTitle">'+
      '<h1 id="v2WorkspaceTitle" tabindex="-1">'+(review?'错题复盘':'学习资料')+'</h1><section hidden data-first-practice aria-label="已有快测与复测进度"></section>'+
      (review?'<div data-review-home></div>':'<div class="study-sources">'+resources+'</div><h2>诊断与测评</h2><div class="study-sources">'+
        link('','三分钟快测 · 免费 5 题','初步找出薄弱点，完成后可针对练习。','clock',quick)+
        link('','拍卷诊断','上传已做试卷，查看失分位置。','file-pen-line','/exam-photo-diagnosis?track='+track)+mock+
        (api().hasPremiumAccess?.(account)?'<button type="button" class="study-source" data-stage-exam>'+icon('clipboard-list',22)+
          '<span><strong>面授阶段检测</strong><small>每完成 4 次两小时面授，按已学考点开卷。回填后请教师核验原卷。</small></span>'+icon('chevron-right',18)+'</button>':'')+'</div>')+
      '</section>';
    home={root,key,state,art,hub:view,owner:cacheOwner};
    void resumeScreening(home);
    if(review){
      reviewHub(home,root.querySelector('[data-review-home]'),root.querySelector('h1'));
    }else{
      for(const a of root.querySelectorAll('[data-resource]'))a.onclick=e=>{
        if(e.metaKey||e.altKey||e.shiftKey||e.ctrlKey||home?.key!==key)return;
        e.preventDefault();
        if(a.dataset.resource==='handouts')home.handoutEntry={entry:'browse',opener:a};
        if(a.dataset.resource==='deeptutor')window.MingshiV2App.navigateModule('deeptutor');
        else window.MingshiV2App.navigateStudentView(a.dataset.resource);
      };
      root.querySelector('[data-placement]')?.addEventListener('click',event=>components.ArtMock?.openStudent(event.currentTarget,'placement'));
      root.querySelector('[data-stage-exam]')?.addEventListener('click',event=>openPhase(home,event.currentTarget));
    }
  }

  function renderLightsScene(root, state) {
    const key = `${cacheOwner}/lights/${state.stage}`;
    const stats = store().getStageOverviewStats(state.stage, lightSubject(state));
    const summaryText = `已绿 ${Number(stats.green) || 0} / ${Number(stats.total) || 0} · 红 ${Number(stats.red) || 0} · 黄 ${Number(stats.yellow) || 0} · 灰 ${Number(stats.gray) || 0}${stats.lockedGray ? ` · 战略暂缓 ${stats.lockedGray}` : ''}`;
    if (home?.key !== key || home.root !== root || !root.querySelector('[data-student-lights-view]')) {
      close();
      root.innerHTML = `<section class="student-today student-lights-scene" data-student-lights-view aria-labelledby="v2WorkspaceTitle">
        <header class="student-lights-scene-head">
          <div class="student-lights-scene-nav">
            <button type="button" class="v2-btn v2-btn-sm" data-lights-back>${icon('chevron-left', 18)}返回今日学习</button>
            <h1 id="v2WorkspaceTitle" tabindex="-1">考点过关</h1>
          </div>
          <div class="student-lights-scene-summary" data-lights-scene-summary role="status"></div>
        </header>
        <div data-student-lights-host></div>
      </section>`;
      home = { root, key, state, hub: 'lights', owner: cacheOwner };
      root.querySelector('[data-lights-back]')?.addEventListener('click', () => {
        window.MingshiV2App.navigateStudentView('today');
      });
    }
    home.state = state;
    const summaryEl = root.querySelector('[data-lights-scene-summary]');
    if (summaryEl && summaryEl.textContent !== summaryText) summaryEl.textContent = summaryText;
    const host = root.querySelector('[data-student-lights-host]');
    if (host) window.MingshiV2Modules?.Module1Lights?.render(host, state, { studentPassMode: true });
  }

  function render(root, state, account, art) {
    sync(account);
    if (!root) return;
    const enrolled = Boolean(cacheOwner && account.accountId && !account.trial && !account.anonymousCourse);
    if(enrolled&&state.studentView==='lights')return renderLightsScene(root,state);
    if(enrolled&&['resources','review'].includes(state.studentView))return learningHub(root,state,account,art,state.studentView);
    const source=home?.owner===cacheOwner&&state.studentView==='handouts'?home.hub:null;
    const transfer=source?home.handoutEntry:null;
    const report = enrolled && state.studentView === 'report';
    const artGrid = enrolled && art && !art.freeArt && !report && components.ArtLearning;
    const showWeekly = !artGrid && Boolean(art && !art.freeArt && !report);
    const key = `${cacheOwner}/${state.stage}/${Boolean(art)}/${enrolled}/${report}/${account.membershipStatus}/${showWeekly}`;
    if (home?.key !== key || home.root !== root || !root.querySelector('[data-student-today]')) {
      close();
      root.innerHTML = `<section class="student-today" data-student-today data-study-stage="${art ? 'art' : api().escapeHtml(state.stage || '')}" aria-labelledby="v2WorkspaceTitle">
        ${enrolled && !report ? '<section data-priority class="student-priority" aria-label="今日优先任务"></section>':''}
        ${lightSummary(enrolled, account.anonymousCourse)}
        <div class="student-today-head"><h1 id="v2WorkspaceTitle" tabindex="-1">${report ? '学习报告' : enrolled?'今日学习':'今日任务'}</h1>
          ${enrolled || account.anonymousCourse ? '' : `<button type="button" class="student-today-signout" data-today-signout aria-label="退出登录" title="退出登录">${icon('log-out', 24)}</button>`}</div>
        ${enrolled ? '<section hidden data-first-practice aria-label="摸底后的首练与复测"></section>' : ''}
        ${art?.freeArt && !report ? '<div class="scene-actions"><span>进入体验后主动开始，计时 72 小时。</span><a href="/student?redeem=1">开通正式课程</a></div>' : ''}
        ${enrolled ? '<div data-training-pending></div>' : ''}
        ${report && state.stage!=='junior' ? '<section class="workbench-card handout-report" data-handout-report aria-label="精品作答记录" tabindex="-1" aria-live="polite"><h2>高中数学精品</h2><p>正在读取精讲记录…</p></section>':''}
        ${report ? '<section data-student-reports></section><section data-student-daily></section>' : ''}
        ${!report && account.membershipStatus === 'free' && !art ? `<nav class="scene-actions" aria-label="免费体验">
          <a class="v2-btn" href="/qbank">题库</a><a class="v2-btn" href="/knowledge">知识库</a>
          <a class="v2-btn" href="/exam-photo-diagnosis?track=${state.stage === 'art_culture' ? 'art' : state.stage === 'junior' ? 'junior' : 'senior'}">靶向检测与拍卷诊断</a>
        </nav>` : ''}
        ${showWeekly ? `<button type="button" class="student-weekly-entry" data-today-tool="art-weekly" aria-haspopup="dialog"
          aria-labelledby="student-weekly-title student-weekly-start" aria-describedby="student-weekly-scope">
          <span class="student-weekly-icon">${icon('clipboard-list', 24)}</span>
          <span><strong id="student-weekly-title">每周所学检测</strong>
            <small id="student-weekly-scope">随时练习本周的背诵卡和基础题</small></span>
          <span id="student-weekly-start">选择科目 ${icon('chevron-right', 18)}</span>
        </button>` : ''}
        <div class="student-today-grid" ${artGrid?'data-art-grid':''} ${report ? 'hidden' : ''} ${enrolled ? 'data-modules' : ''}>${artGrid ? cards.slice(0,2).map(entry=>card(entry,true,true)).join('')+artGrid.cards()+lightsCard() : (enrolled ? [...cards, handouts].map(entry => card(entry, Boolean(art), enrolled)).join('') + lightsCard() : cards.map(entry => card(entry, Boolean(art), enrolled)).join(''))}</div>
        ${enrolled ? `<div class="student-personal-actions">
          <button type="button" class="student-today-tool" data-student-bind-code aria-haspopup="dialog">
            ${icon('user-round', 18)}<span>家庭绑定码<small>（供家长绑定查看学情）</small></span></button>
          <button type="button" class="student-today-tool" data-student-records aria-expanded="false" aria-controls="studentRecords">
            ${icon('folder-open', 18)}我的学习档案/通知</button>
        </div><section id="studentRecords" class="workbench-page" aria-label="我的学习档案与通知" hidden></section>` : ''}
        ${!account.anonymousCourse && !document.getElementById('v2WorkspaceLegalFooter') && window.MrxuLegal?.footerMarkup
          ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : ''}</section>`;
      home = { root, key, state, art,source,handoutEntry:transfer,owner:cacheOwner,hub:report?'report':null };
      if (artGrid) artGrid.mount(root.querySelector('[data-art-grid]'),art);
      if (enrolled && !report) bindPriority(home,account);
      if (enrolled && !account.trial) void resumeScreening(home);
      if (enrolled && !artGrid && (!report || state.stage!=='junior')) void refreshHandouts(home);
      root.querySelector('[data-student-today]').onclick = event => {
        const control = event.target.closest('button');
        if (!control) return;
        if (enrolled && control.dataset.lightFilter) {
          const color = control.dataset.lightFilter;
          return filterLights(home, home.light === color ? '' : color);
        }
        if (enrolled && control.hasAttribute('data-light-close')) {
          root.querySelector('[data-light-filter][aria-expanded="true"]')?.focus();
          return filterLights(home, '');
        }
        if (enrolled && control.dataset.lightPage) {
          home.page += Number(control.dataset.lightPage);
          root.querySelector('[data-light-list]').scrollTop = 0;
          return renderLightPage(home);
        }
        if (enrolled && control.hasAttribute('data-student-bind-code')) return components.FamilyBinding.openStudent(control);
        if (enrolled && control.hasAttribute('data-student-records')) {
          const panel = root.querySelector('#studentRecords');
          panel.hidden = !panel.hidden;
          control.setAttribute('aria-expanded', String(!panel.hidden));
          if (!panel.hidden) {
            window.MingshiV2Modules.ModuleStudentDashboard.mountPersonal(panel, home.state);
            panel.scrollIntoView({ block: 'nearest' });
          }
          return;
        }
        if (control.hasAttribute('data-today-signout')) return window.MingshiV2App.signOut();
        if (report && control.dataset.reportHandouts) {
          home.handoutEntry={entry:control.dataset.reportHandouts,opener:control};
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (enrolled && control.dataset.lightsJump) {
          store().setLightFilter(control.dataset.lightsJump);
          return window.MingshiV2App.navigateStudentView('lights');
        }
        const task = control.dataset.todayStep || control.dataset.todayTool;
        if (!task) return;
        if (enrolled && Object.hasOwn(handoutEntries, task)) {
          home.handoutEntry = { entry: handoutEntries[task], opener: control };
          return window.MingshiV2App.navigateStudentView('handouts');
        }
        if (enrolled && task === 'lights') {
          store().setLightFilter('all');
          return window.MingshiV2App.navigateStudentView('lights');
        }
        if(task==='review'&&enrolled&&window.StudentBlindPractice?.mountCycles)return openOrdinary(home,task,control);
        if (home.art) home.art.open(task, control);
        else openOrdinary(home, task, control);
      };
    }
    home.state = state;
    home.art = art;
    if (enrolled && state.studentView === 'handouts' && !home.dialog?.open) {
      const { entry = 'browse', opener,shortCount } = home.handoutEntry || {};
      home.handoutEntry = null;
      openHandouts(home,entry,opener || root.querySelector('[data-today-step="handouts"]') || root.querySelector('h1'),shortCount);
    } else if (state.studentView !== 'handouts' && home.dialog?.matches('[data-handouts][open]')) {
      home.restoreNav?.();
      home.dialog.close();
    }
    if (!account.anonymousCourse) {
      const stats = store().getStageOverviewStats(state.stage, lightSubject(state));
      for (const [color] of lights) {
        const control = root.querySelector(`[data-light-count="${color}"]`);
        const count = Number(stats[color]) || 0;
        if (control.textContent !== String(count)) control.textContent = count;
      }
      const deferred = root.querySelector('[data-strategic-count]');
      if (deferred) {
        deferred.hidden = !stats.lockedGray;
        deferred.textContent = stats.lockedGray ? `战略暂缓 ${stats.lockedGray} 个，未计入四色统计` : '';
      }
      const ratioEl = root.querySelector('[data-lights-card-ratio]');
      if (ratioEl) ratioEl.textContent = `已绿 ${Number(stats.green) || 0} / ${Number(stats.total) || 0}`;
      const breakdownEl = root.querySelector('[data-lights-card-breakdown]');
      if (breakdownEl) {
        const pills = [['red', '红', stats.red], ['yellow', '黄', stats.yellow], ['gray', '灰', stats.gray]]
          .map(([tone, label, count]) => `<button type="button" class="student-lights-pill" data-tone="${tone}" data-lights-jump="${tone}">${label} <b>${Number(count) || 0}</b></button>`)
          .join('');
        const deferredChip = stats.lockedGray ? `<small class="student-lights-deferred">战略暂缓 ${Number(stats.lockedGray)}</small>` : '';
        const nextHtml = pills + deferredChip;
        if (breakdownEl.innerHTML !== nextHtml) breakdownEl.innerHTML = nextHtml;
      }
      if (home.light) filterLights(home, home.light);
    }
    if (enrolled) {
      const retry = root.querySelector('[data-training-pending]');
      retry.replaceChildren();
      store().mountTrainingRetry?.(retry, window.MingshiV2App.renderApp);
    }
    if (report) {
      const panel = root.querySelector('[data-student-reports]');
      const reports = (state.examReports || []).filter(row => !row.isArtDemoReport);
      if (reports.length) window.MingshiV2Modules.Module4Exam.renderDiagnosticReport(panel, state);
      else panel.innerHTML = '<div class="workbench-card"><h2>基础训练</h2><p>提交首组基础训练后，这里会显示本组成绩和错题分析。</p><a class="v2-btn" href="/student">查看今日任务</a></div>';
      const daily = (state.dailyTasks || []).filter(task => task.attemptId && task.revision && task.status === 'completed' && task.result);
      const esc = api().escapeHtml;
      root.querySelector('[data-student-daily]').innerHTML = daily.length ? `<div class="workbench-card">
        <h2>日常训练 · 已同步云端</h2>
        <ul>${daily.map(task => `<li>${esc(String(task.completedAt || '').slice(0, 10))} · ${esc(task.nodeTitle || '训练')}
          · ${task.result.pendingCount?`学生自评待复核 ${task.result.pendingCount} 题`:`正确率 ${Number(task.result.accuracy)}%`} · 错 ${Number(task.result.wrongCount)} / ${Number(task.result.total)} 题</li>`).join('')}</ul>
      </div>` : '';
      return;
    }
    if (art) art.draw(root);
    else {
      const wrong = (state.wrongBank || []).filter(row => !row.resolved && (!row.stage || row.stage === state.stage));
      setMetric(root, 'review', wrong.length);
      refreshOrdinary(home);
    }
  }

  function close() {
    home?.handoutRequest?.abort();
    home?.restoreNav?.();
    if (home?.dialog?.open) home.dialog.close();
    home = null;
  }

  components.StudentToday = { render, close, setMetric, metricRetry, toolButton };
  components.StudentTaskCache = { sync, read, peek, idle, background, warmImages, image, invalidate };
})();

;
/* frontend/components/art-mock-staff.js */
(() => {
  'use strict';

  const mock = window.MingshiV2Components.ArtMock;
  const { esc, request, session, button: commonButton, catalogFilters, formObject, paperList, paperMeta, subjectName, questionNo,
    choice, questionContent, solution, images, dialog, math, options, fmt, authenticateImages, selectOptions, scoreable } = mock;
  const staff = (path, body) => request(path, { staff: true, body });
  const today = () => new Date(Date.now() + 8 * 3600000).toISOString().slice(0, 10);
  const assetTitle = '金考卷5年真题库';
  const isAdmin = () => session()?.role === 'admin';
  const canStaff = () => ['admin', 'teacher'].includes(session()?.role);
  const openUi = ui => ui.element ? ui.element.open : ui.body.isConnected;
  const encode = encodeURIComponent;
  const icons = {
    'data-mock-staff-pane': 'clipboard-list', 'data-mock-staff-retry': 'refresh-cw', 'data-mock-assigned': 'file-pen-line',
    'data-mock-print': 'printer', 'data-mock-paper-back': 'x', 'data-mock-assign': 'send', 'data-mock-edit-paper': 'pencil',
    'data-mock-edit-question': 'pencil', 'data-mock-edit-cancel': 'x', 'data-mock-assign-back': 'x',
    'data-mock-grading-back': 'x', 'data-mock-bulk-print': 'printer', 'data-mock-pick-all': 'check'
  };
  function button(text, attributes, emphasis) {
    const icon = icons[attributes.split('=')[0]];
    return commonButton(text, `data-staff-icon="${icon}" ${attributes}`, emphasis);
  }

  function openStaff(opener, initialPane = 'assignments') {
    if (!canStaff()) return;
    const ui = dialog('阶段模考 · 金考卷', opener);
    if (!ui) return;
    ui.element.classList.add('staff-dialog');
    ui.filters = {};
    ui.objectUrls = [];
    ui.dispose = () => ui.objectUrls.splice(0).forEach(url => URL.revokeObjectURL(url));
    void showStaffHome(ui, initialPane);
  }

  function mountAssets(host) {
    if (!host || !isAdmin()) return;
    host.innerHTML = `<section class="v2-card"><h2 class="v2-card-title">${assetTitle}</h2>
      <p role="status" data-mock-asset-status></p><div data-mock-asset-body></div></section>`;
    const ui = { body: host.querySelector('[data-mock-asset-body]'), filters: {}, objectUrls: [] };
    ui.status = (message = '', error = false) => {
      const node = host.querySelector('[data-mock-asset-status]');
      node.textContent = message;
      node.toggleAttribute('data-error', error);
    };
    void showStaffHome(ui, 'catalog');
  }

  async function showStaffHome(ui, pane) {
    ui.status();
    const version = (ui.version || 0) + 1;
    ui.version = version;
    ui.body.innerHTML = `${ui.element ? `<nav class="art-mock-row" aria-label="阶段模考管理">
      ${button('已布置考试', `data-mock-staff-pane="assignments" aria-pressed="${pane === 'assignments'}"`)}
      ${button('选卷并布置', `data-mock-staff-pane="catalog" aria-pressed="${pane === 'catalog'}"`)}</nav>` : ''}
      <div data-mock-staff-body>${window.MrxuStaffConsole?.skeleton('正在读取阶段模考') || '<p role="status">正在读取…</p>'}</div>`;
    ui.body.querySelectorAll('[data-mock-staff-pane]').forEach(control => {
      control.onclick = () => void showStaffHome(ui, control.dataset.mockStaffPane);
    });
    const host = ui.body.querySelector('[data-mock-staff-body]');
    try {
      if (pane === 'catalog') {
        const params = new URLSearchParams(Object.entries(ui.filters).filter(([, value]) => value));
        const result = await staff(`papers?${params}`);
        if (!openUi(ui) || ui.version !== version) return;
        renderStaffCatalog(ui, host, result.papers || []);
      } else {
        const result = await staff('assignments');
        if (!openUi(ui) || ui.version !== version) return;
        renderAssignments(ui, host, result.assignments || []);
      }
      ui.status();
    } catch (error) {
      if (!openUi(ui) || ui.version !== version) return;
      ui.status(error.message || '暂时无法读取真题库。', true);
      host.innerHTML = button('重试', 'data-mock-staff-retry');
      host.querySelector('[data-mock-staff-retry]').onclick = () => void showStaffHome(ui, pane);
    }
  }

  function renderStaffCatalog(ui, host, papers) {
    host.innerHTML = catalogFilters(ui.filters) + paperList(papers, ui.element ? '查看与布置' : '预览与修正');
    host.querySelector('[data-mock-filters]').onsubmit = event => {
      event.preventDefault();
      ui.filters = formObject(event.currentTarget);
      void showStaffHome(ui, 'catalog');
    };
    host.onclick = event => {
      const control = event.target.closest('[data-mock-paper]');
      if (!control) return;
      if (ui.element) {
        void loadPaper(ui, control.dataset.mockPaper);
      } else {
        const detail = dialog(assetTitle, control);
        if (!detail) return;
        detail.element.classList.add('staff-dialog');
        detail.asset = true;
        detail.objectUrls = [];
        detail.dispose = () => {
          detail.objectUrls.splice(0).forEach(url => URL.revokeObjectURL(url));
          if (detail.changed && openUi(ui)) void showStaffHome(ui, 'catalog');
        };
        void loadPaper(detail, control.dataset.mockPaper);
      }
    };
  }

  function renderAssignments(ui, host, assignments) {
    if (!assignments.length) {
      host.innerHTML = '<p>当前暂无已布置的真题模考。</p>';
      return;
    }
    host.innerHTML = `<ul class="art-mock-list">${assignments.map(row => `<li><div>
      <strong>${esc(row.title)}</strong><span>${esc(row.scheduledDate)} · ${esc(subjectName(row.subject))} ·
        ${row.mode === 'online' ? '线上考试' : '线下考试'} · 已出分 ${fmt(row.gradedCount || 0)} / ${fmt(row.studentCount || 0)} 人</span></div>
      ${button('打印与成绩录入', `data-mock-assigned="${esc(row.id)}"`)}</li>`).join('')}</ul>`;
    host.onclick = event => {
      const control = event.target.closest('[data-mock-assigned]');
      if (control) void loadAssignment(ui, control.dataset.mockAssigned);
    };
  }

  function statusImages(ui) {
    const urls = [];
    void authenticateImages(ui.body, urls).catch(error => {
      if (openUi(ui)) ui.status(error.message, true);
    }).finally(() => {
      if (openUi(ui)) ui.objectUrls.push(...urls);
      else urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  async function loadPaper(ui, id) {
    ui.status('正在读取试卷…');
    const version = (ui.version || 0) + 1;
    ui.version = version;
    try {
      const { paper } = await staff(`papers/${encode(id)}`);
      if (!openUi(ui) || ui.version !== version) return;
      if (!paper?.id) throw new Error('暂无可用试卷。');
      ui.paper = paper;
      ui.status();
      renderPaper(ui);
    } catch (error) {
      if (openUi(ui) && ui.version === version) ui.status(error.message || '试卷读取失败。', true);
    }
  }

  function printControls(dataAttr = '') {
    return `${button('打印 A4 学生考试卷', `data-mock-print="student" ${dataAttr}`)}
      ${button('打印教师答案解析卷', 'data-mock-print="teacher"')}`;
  }

  function bindPrint(ui, paper) {
    ui.body.querySelectorAll('[data-mock-print]').forEach(control => {
      control.onclick = () => void printPaper(ui, paper, control.dataset.mockPrint === 'teacher');
    });
  }

  function renderPaper(ui) {
    const { paper } = ui;
    const questions = paper.questions || [];
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3><p>${esc(paperMeta(paper))}</p></div>
      ${paper.published === false ? '<span class="art-mock-light" data-light="yellow">待核验或未开放</span>' : ''}</div>
      <div class="art-mock-row">
        ${!ui.asset ? button('返回选卷', 'data-mock-paper-back') : ''}
        ${paper.published !== false && !ui.asset ? button('布置阶段模考', 'data-mock-assign', true) : ''}
        ${questions.length || paper.studentPages?.length ? printControls() : ''}
        ${isAdmin() && ui.asset ? button('编辑试卷信息', 'data-mock-edit-paper') : ''}
      </div>
      ${paper.source?.file ? `<p>来源 ${esc(paper.source.file)}</p>` : ''}
      ${questions.length ? `<div class="art-mock-result-list">${questions.map(q => `<details class="art-mock-card">
        <summary>第 ${esc(questionNo(q))} 题 · ${esc(mock.kinds[q.kind] || '')} · ${fmt(q.points)} 分</summary>
        ${questionContent(q)}${solution(q)}
        ${q.nodeIds?.length ? `<p>考点 ID ${q.nodeIds.map(esc).join('、')}</p>` : ''}
        ${isAdmin() && ui.asset ? button('修正本题', `data-mock-edit-question="${esc(q.id)}"`) : ''}
        </details>`).join('')}</div>` : '<p>本卷尚无可预览的结构化题目。</p>'}
      ${paper.studentPages?.length ? `<details class="art-mock-card"><summary>原版试卷</summary>${images(paper.studentPages, '原版试卷第几页')}</details>` : ''}
      ${paper.answerPages?.length ? `<details class="art-mock-card"><summary>原版答案解析</summary>${images(paper.answerPages, '原版答案解析第几页')}</details>` : ''}`;
    ui.body.querySelector('[data-mock-paper-back]')?.addEventListener('click', () => void showStaffHome(ui, 'catalog'));
    ui.body.querySelector('[data-mock-assign]')?.addEventListener('click', event => void prepareAssignment(ui, event.currentTarget));
    ui.body.querySelector('[data-mock-edit-paper]')?.addEventListener('click', () => editPaper(ui));
    ui.body.querySelectorAll('[data-mock-edit-question]').forEach(control => {
      control.onclick = () => editQuestion(ui, questions.find(q => q.id === control.dataset.mockEditQuestion));
    });
    bindPrint(ui, paper);
    math(ui.body);
    statusImages(ui);
  }

  function editPaper(ui) {
    const { paper } = ui;
    ui.body.innerHTML = `<h3>编辑试卷信息</h3><form class="art-mock-editor" data-mock-edit>
      <label>试卷名称<input class="v2-input" name="title" required maxlength="120" value="${esc(paper.title)}"></label>
      <label>卷区<input class="v2-input" name="region" required maxlength="60" value="${esc(paper.region)}"></label>
      <label>年份<select class="v2-select" name="year">${selectOptions([2025, 2024, 2023, 2022, 2021].map(year => [year, year]), paper.year)}</select></label>
      <label>建议时长（分钟）<input class="v2-input" name="durationMinutes" type="number" min="1" max="360" required value="${esc(paper.durationMinutes)}"></label>
      <label>试卷总分<input class="v2-input" name="totalPoints" type="number" min="0" max="750" step="any" required value="${esc(paper.totalPoints)}"></label>
      <label class="art-mock-checkbox"><input type="checkbox" name="published" ${paper.published ? 'checked' : ''}>开放给艺考学员及教师</label>
      ${editorActions()}</form>`;
    bindEditor(ui, form => {
      const values = formObject(form);
      return { paper: { title: values.title, region: values.region, year: Number(values.year),
        durationMinutes: Number(values.durationMinutes), totalPoints: Number(values.totalPoints), published: form.elements.published.checked } };
    });
  }

  function editorActions() {
    return `<div class="art-mock-row"><button type="submit" class="v2-btn v2-btn-primary">保存修正</button>
      ${button('返回试卷', 'data-mock-edit-cancel')}</div>`;
  }

  function editQuestion(ui, q) {
    if (!q) return;
    ui.body.innerHTML = `<h3>修正第 ${esc(questionNo(q))} 题</h3><form class="art-mock-editor" data-mock-edit>
      <label>题干<textarea class="v2-input" rows="5" name="stem" required>${esc(q.stem)}</textarea></label>
      ${choice(q) ? `<fieldset><legend>选项</legend>${options(q).map(([key, value]) => `<label>${esc(key)}
        <textarea class="v2-input" rows="2" name="choice-${esc(key)}">${esc(value)}</textarea></label>`).join('')}</fieldset>` : ''}
      <label>参考答案${choice(q) ? '（多个选项用逗号隔开）' : ''}
        <textarea class="v2-input" rows="3" name="answer" ${q.kind === 'group' ? '' : 'required'}>${esc(Array.isArray(q.answer) ? q.answer.join(choice(q) ? ',' : '；') : mock.answerText(q.answer))}</textarea></label>
      <label>解析<textarea class="v2-input" rows="5" name="explanation">${esc(q.explanation)}</textarea></label>
      <label>考点 ID（每行一个）<textarea class="v2-input" rows="3" name="nodeIds">${esc((q.nodeIds || []).join('\n'))}</textarea></label>
      <label>小题满分<input class="v2-input" type="number" min="0" step="any" name="points" required value="${esc(q.points)}"></label>
      ${editorActions()}</form>`;
    bindEditor(ui, form => {
      const values = formObject(form);
      const selected = values.answer.split(/[,，、\s]+/).filter(Boolean);
      const answer = q.kind === 'multiple' ? selected : q.kind === 'single' ? selected[0] : (values.answer || null);
      return { questions: [{ id: q.id, stem: values.stem, explanation: values.explanation, answer,
        ...(choice(q) ? { choices: options(q).map(([key]) => ({ key, text: values['choice-' + key] })) } : {}),
        nodeIds: values.nodeIds.split(/[,，\s]+/).filter(Boolean), points: Number(values.points) }] };
    });
  }

  function bindEditor(ui, serialize) {
    const form = ui.body.querySelector('[data-mock-edit]');
    form.querySelector('[data-mock-edit-cancel]').onclick = () => renderPaper(ui);
    form.onsubmit = async event => {
      event.preventDefault();
      const submitter = form.querySelector('button[type="submit"]');
      submitter.disabled = true;
      ui.status('正在保存修正…');
      try {
        const data = await staff(`papers/${encode(ui.paper.id)}/edit`, { revision: ui.paper.revision, ...serialize(form) });
        if (!openUi(ui)) return;
        ui.changed = true;
        if (data.paper?.questions) {
          ui.paper = data.paper;
          renderPaper(ui);
          ui.status('已保存修正。');
        } else await loadPaper(ui, ui.paper.id);
      } catch (error) {
        if (openUi(ui)) ui.status(error.message || '修正保存失败。', true);
      } finally { submitter.disabled = false; }
    };
  }

  async function prepareAssignment(ui, opener) {
    opener.disabled = true;
    ui.status('正在读取符合选科的班级学员…');
    const { paper } = ui;
    try {
      const result = await staff(`roster?subject=${encode(paper.subject)}`);
      if (!openUi(ui) || !opener.isConnected) return;
      ui.status();
      const roster = result.students || [];
      const defaultChecked = roster.length <= 100;
      ui.body.innerHTML = `<h3>布置《${esc(paper.title)}》</h3>
        ${button('返回试卷', 'data-mock-assign-back')}
        <form class="art-mock-editor" data-mock-assignment-form>
        <div class="art-mock-row"><label>考试日期 <input class="v2-input" type="date" name="scheduledDate" value="${today()}" required></label>
          <label>考试方式 <select class="v2-select" name="mode">${selectOptions([['offline', '线下考试'], ['online', '线上计时']], 'offline')}</select></label></div>
        ${roster.length ? `<fieldset><legend>参考学员（${roster.length} 人）</legend>
          ${defaultChecked ? '<label class="art-mock-checkbox"><input type="checkbox" data-mock-roster-all checked>全选</label>' :
            '<p>每次可布置给 100 名学员，请勾选本场名单。</p>'}
          <div class="art-mock-roster">${roster.map(row => `<label class="art-mock-checkbox">
            <input type="checkbox" name="studentId" value="${esc(row.studentId)}" ${defaultChecked ? 'checked' : ''}>${esc(row.studentAlias || row.studentId)}</label>`).join('')}</div></fieldset>`
          : '<p>当前账号没有符合这科选科的学员。</p>'}
        <div class="art-mock-row"><button class="v2-btn v2-btn-primary" type="submit" ${defaultChecked && roster.length ? '' : 'disabled'}>布置考试</button></div></form>`;
      ui.body.querySelector('[data-mock-assign-back]').onclick = () => renderPaper(ui);
      const form = ui.body.querySelector('[data-mock-assignment-form]');
      const all = form.querySelector('[data-mock-roster-all]');
      const students = [...form.querySelectorAll('[name="studentId"]')];
      const submitter = form.querySelector('[type="submit"]');
      form.onchange = event => {
        if (all && event.target === all) students.forEach(input => { input.checked = all.checked; });
        const count = students.filter(input => input.checked).length;
        if (all) {
          all.checked = count === students.length;
          all.indeterminate = count > 0 && count < students.length;
        }
        submitter.disabled = !count || count > 100;
      };
      form.onsubmit = async event => {
        event.preventDefault();
        const values = new FormData(form);
        const studentIds = values.getAll('studentId');
        if (!studentIds.length) return;
        submitter.disabled = true;
        ui.status('正在布置考试…');
        try {
          const { assignment } = await staff('assignments', {
            paperId: paper.id, studentIds, scheduledDate: values.get('scheduledDate'), mode: values.get('mode')
          });
          if (openUi(ui)) {
            await loadAssignment(ui, assignment.id);
            if (openUi(ui) && ui.assignment?.id === assignment.id) ui.status('已布置考试。');
          }
        } catch (error) {
          if (openUi(ui)) ui.status(error.message || '布置考试失败。', true);
        } finally { submitter.disabled = false; }
      };
    } catch (error) { if (openUi(ui)) ui.status(error.message || '学员名单读取失败。', true); }
    finally { opener.disabled = false; }
  }

  async function loadAssignment(ui, id) {
    const version = (ui.version || 0) + 1;
    ui.version = version;
    ui.status('正在读取本场考试…');
    try {
      const result = await staff(`assignments/${encode(id)}`);
      const { paper } = result;
      if (!openUi(ui) || ui.version !== version) return;
      Object.assign(ui, { paper, assignment: result.assignment, roster: result.students || [] });
      ui.status();
      renderGrading(ui);
    } catch (error) {
      if (openUi(ui) && ui.version === version) ui.status(error.message || '考试记录读取失败。', true);
    }
  }

  function gradeRow(row, index, questions) {
    const id = `art-mock-grade-${index}`;
    if (row.status === 'graded' || row.mode === 'online') return `<div class="art-mock-card art-mock-graded">
      <strong>${esc(row.studentAlias || row.studentId)}</strong><span>${row.status === 'graded' ? `${fmt(row.score)} 分 · 已录入` : '线上作答中或待自评'}</span></div>`;
    const manual = q => q.kind === 'subjective' || (q.kind === 'fill' && q.grading?.manual === true);
    return `<details class="art-mock-card" data-mock-grade-row="${index}">
      <summary><strong>${esc(row.studentAlias || row.studentId)}</strong>
        <span data-mock-grade-score>${fmt(questions.reduce((total, q) => total + Number(q.points || 0), 0))} 分</span></summary>
      <label class="art-mock-checkbox"><input type="checkbox" name="${id}-include" data-mock-include>本次提交该学员</label>
      ${questions.some(q => !manual(q)) ? `<fieldset><legend>点选答错的客观题号</legend>
        <div class="art-mock-grade-matrix">${questions.filter(q => !manual(q)).map(q => `<label class="art-mock-checkbox">
          <input type="checkbox" data-mock-wrong value="${esc(q.id)}">第 ${esc(questionNo(q))} 题</label>`).join('')}</div></fieldset>` : ''}
      ${questions.some(manual) ? `<fieldset><legend>主观题与人工核对题扣分</legend>
        <div class="art-mock-grade-matrix">${questions.filter(manual).map(q => `<label>第 ${esc(questionNo(q))} 题
          <input class="v2-input" type="number" min="0" max="${esc(q.points)}" step="any" inputmode="decimal"
            data-mock-deduction="${esc(q.id)}" placeholder="0"></label>`).join('')}</div></fieldset>` : ''}
      </details>`;
  }

  function readGrade(element, roster) {
    return {
      studentId: roster[Number(element.dataset.mockGradeRow)].studentId,
      wrongIds: [...element.querySelectorAll('[data-mock-wrong]:checked')].map(input => input.value),
      deductions: Object.fromEntries([...element.querySelectorAll('[data-mock-deduction]')].filter(input => Number(input.value) > 0)
        .map(input => [input.dataset.mockDeduction, Number(input.value)]))
    };
  }

  function renderGrading(ui) {
    const { assignment, paper, roster } = ui;
    const questions = scoreable(paper);
    const canGrade = assignment.mode !== 'online' && assignment.scheduledDate <= today();
    const points = new Map(questions.map(q => [q.id, Number(q.points || 0)]));
    const max = Array.from(points.values()).reduce((sum, value) => sum + value, 0);
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(assignment.title)}</h3>
      <p>${esc(assignment.scheduledDate)} · ${esc(paperMeta(paper))}</p></div>${button('返回已布置考试', 'data-mock-grading-back')}</div>
      <div class="art-mock-row">${printControls()} ${roster.length ? button(`批量打印具名学生卷（${roster.length} 份）`, 'data-mock-bulk-print') : ''}</div>
      <h3>全班成绩极速回填</h3>
      ${assignment.mode === 'online' ? '<p>本场为线上考试，学员交卷后自动判分或按标准答案自评。</p>'
        : canGrade ? '<p>每人默认满分。展开学员，点选失分客观题，填写主观题和人工核对题扣分，再核对并提交。</p>'
        : '<p>考试日期当天可开始回填成绩。</p>'}
      <form class="art-mock-result-list" data-mock-grading>
        ${!canGrade ? `<ul class="art-mock-list">${roster.map(row => `<li><strong>${esc(row.studentAlias || row.studentId)}</strong>
          <span>${row.status === 'graded' ? fmt(row.score) + ' 分' : '待出分'}</span></li>`).join('')}</ul>`
          : roster.map((row, index) => gradeRow(row, index, questions)).join('')}
        ${canGrade && roster.some(row => row.status !== 'graded' && row.mode !== 'online') ? `<div class="art-mock-row">
          ${button('选中所有待录学员', 'data-mock-pick-all')}
          <button class="v2-btn v2-btn-primary" type="submit" disabled>提交已选成绩</button></div>` : ''}
      </form>`;
    ui.body.querySelector('[data-mock-grading-back]').onclick = () => void showStaffHome(ui, 'assignments');
    ui.body.querySelector('[data-mock-bulk-print]')?.addEventListener('click',
      () => void printPaper(ui, paper, false, roster.map(row => row.studentAlias || row.studentId)));
    bindPrint(ui, paper);
    const form = ui.body.querySelector('[data-mock-grading]');
    const submitter = form.querySelector('[type="submit"]');
    if (!submitter) return;
    const canSave = () => { submitter.disabled = !form.querySelector('[data-mock-include]:checked'); };
    form.oninput = event => {
      const row = event.target.closest('[data-mock-grade-row]');
      if (!row) return;
      if (event.target.hasAttribute('data-mock-wrong') || event.target.hasAttribute('data-mock-deduction')) {
        row.querySelector('[data-mock-include]').checked = true;
        const info = readGrade(row, roster);
        const lost = info.wrongIds.reduce((sum, id) => sum + points.get(id), 0) + Object.values(info.deductions).reduce((sum, value) => sum + value, 0);
        row.querySelector('[data-mock-grade-score]').textContent = fmt(max - lost) + ' 分';
      }
      canSave();
    };
    form.querySelector('[data-mock-pick-all]').onclick = () => {
      form.querySelectorAll('[data-mock-include]').forEach(input => { input.checked = true; });
      canSave();
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const selected = [...form.querySelectorAll('[data-mock-grade-row]')].filter(row => row.querySelector('[data-mock-include]').checked);
      const students = selected.map(row => readGrade(row, roster));
      if (!students.length || !window.confirm(`提交这 ${students.length} 位学员的成绩并同步消灯？`)) return;
      submitter.disabled = true;
      ui.status('正在批量提交成绩…');
      try {
        await staff(`assignments/${encode(assignment.id)}/grade`, { students });
        if (!openUi(ui)) return;
        await loadAssignment(ui, assignment.id);
        if (openUi(ui) && !ui.body.querySelector('[data-mock-include]:checked')) ui.status(`已提交 ${students.length} 位学员的成绩。`);
      } catch (error) {
        if (openUi(ui)) ui.status(error.message || '成绩提交失败。', true);
      } finally { if (submitter.isConnected) canSave(); }
    };
  }

  function questionPrint(paper, teacher) {
    const answers = new Set();
    const media = new Set();
    let priorSection = '';
    return (paper.questions || []).map(q => {
      const section = q.section && q.section !== priorSection ? `<h2>${esc(q.section)}</h2>` : '';
      priorSection = q.section;
      return `${section}<article><h3>第 ${esc(questionNo(q))} 题（${fmt(q.points)} 分）</h3>${questionContent(q, { repeats: media })}
        ${teacher ? solution(q, answers) : q.kind === 'group' ? '' :
          `<div class="art-mock-answer-space${q.kind === 'subjective' ? ' art-mock-answer-long' : ''}">作答</div>`}</article>`;
    }).join('');
  }

  async function printPaper(ui, paper, teacher, names = ['']) {
    const popup = window.open('', '_blank');
    if (!popup) { ui.status('请允许本站打开打印弹窗。', true); return; }
    const displayTitle = `${paper.title} · ${teacher ? '教师答案解析卷' : '学生考试卷'}`;
    popup.document.body.textContent = '正在生成 A4 打印稿…';
    const urls = [];
    popup.addEventListener('pagehide', () => urls.forEach(url => URL.revokeObjectURL(url)), { once: true });
    try {
      const katex = document.querySelector('link[href*="katex.min.css"]')?.href;
      const paperPages = teacher ? paper.answerPages : paper.studentPages;
      const useOriginal = paperPages?.length && (paper.revision === 1 || !paper.questions?.length);
      const content = useOriginal
        ? `<div class="art-mock-source-pages">${images(paperPages, teacher ? '答案解析原页' : '试卷原页')}</div>`
        : questionPrint(paper, teacher);
      if (!content.trim()) throw new Error('该试卷缺少可打印的内容。');
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
        <base href="${esc(location.origin)}/"><title>${esc(displayTitle)}</title>
        ${katex ? `<link rel="stylesheet" href="${esc(katex)}" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}
        <style>
          @page { size: A4; margin: 13mm; }
          body { font: 10.5pt/1.55 "Microsoft YaHei", "Noto Sans CJK SC", sans-serif; color: #000; margin: 7mm auto; max-width: 184mm; padding: 0 4mm; }
          h1 { font-size: 17pt; } h2 { font-size: 12pt; } h3 { font-size: 10.5pt; } h1,h2,h3 { break-after: avoid; margin: 4mm 0 1.5mm; }
          article { border-bottom: 1px dotted #777; margin-block-end: 2.5mm; padding-block-end: 2.5mm; }
          .exam-copy + .exam-copy { break-before: page; }
          .art-mock-options { display: grid; grid-template-columns: repeat(2,minmax(0,1fr)); list-style: none; padding: 0; gap: 2mm 4mm; }
          .art-mock-text { white-space: pre-wrap; overflow-wrap: anywhere; }
          .art-mock-figure { break-inside: avoid; margin: 2mm 0; }
          .art-mock-figure img { display: block; max-width: 100%; max-height: 240mm; width: auto; height: auto; margin: auto; }
          .art-mock-source-pages .art-mock-figure + .art-mock-figure { break-before: page; }
          .art-mock-source-pages .art-mock-figure:first-child img { max-height: 230mm; }
          .art-mock-solution { border-inline-start: 1px solid #888; padding-inline-start: 3mm; }
          .art-mock-answer-space { display: block; min-height: 7mm; margin: 2mm 0; border-bottom: 1px solid #666; break-inside: avoid; }
          .art-mock-answer-long { min-height: 25mm; }
          @media print { body { padding: 0; margin: 0; } .print-controls { display: none; } }
        </style></head><body><div class="print-controls"><button type="button" id="print" disabled>打印 / 保存 PDF</button>
        <p role="status" id="print-status">正在加载附图与公式…</p></div>
        ${names.map(name => `<section class="exam-copy"><h1>${esc(displayTitle)}</h1>
          <p>${esc(paperMeta(paper))}</p>${teacher ? '' : `<p>姓名 ${name ? esc(name) : '________________'}　考号 ________________</p>`}
          ${content}</section>`).join('')}</body></html>`);
      popup.document.close();
      math(popup.document.body);
      const styles = popup.document.querySelector('link[rel="stylesheet"]');
      const styleReady = !styles || styles.sheet ? Promise.resolve() : new Promise(resolve => {
        styles.addEventListener('load', resolve, { once: true });
        styles.addEventListener('error', resolve, { once: true });
      });
      await Promise.race([styleReady, new Promise(resolve => setTimeout(resolve, 5000))]);
      await authenticateImages(popup.document, urls);
      await Promise.all([...popup.document.images].map(image => image.decode()));
      await popup.document.fonts?.ready;
      if (popup.closed) return;
      const control = popup.document.getElementById('print');
      control.onclick = () => popup.print();
      control.disabled = false;
      popup.document.getElementById('print-status').remove();
      popup.focus();
      popup.print();
    } catch (error) {
      if (!popup.closed) popup.document.body.textContent = error.message || '无法生成打印稿。';
    }
  }

  mock.openStaff = openStaff;
  mock.mountAssets = mountAssets;
})();

;
/* frontend/components/art-teaching.js */
(() => {
  'use strict';

  window.MingshiV2Components ||= {};
  const labels = { cn:'语文', math:'数学', en:'英语', hist:'历史', geo:'地理', politics:'政治', phys:'物理', chem:'化学', bio:'生物' };
  const lights = { green:'绿灯', yellow:'黄灯', red:'红灯', gray:'未测' };
  const api = () => window.MingshiV2Api;
  const common = () => window.MingshiV2Components.ArtMock;
  const esc = value => api().escapeHtml(String(value ?? ''));
  const renderMath = root => window.MingshiV2App?.renderMath(root);
  const icons = {
    'data-teaching-pane': 'layout-dashboard', 'data-teaching-word': 'file-down', 'data-teaching-print': 'printer',
    'data-teaching-mock': 'clipboard-list', 'data-teaching-daily': 'printer', 'data-teaching-weekly': 'calendar-days',
    'data-teaching-gaokao': 'list-checks', 'data-teaching-back': 'x', 'data-teaching-select-all': 'check',
    'data-teaching-paper-print': 'printer', 'data-teaching-include-all': 'check'
  };
  const button = (text, attributes, emphasis = false) => `<button type="button" class="v2-btn v2-btn-sm${emphasis ? ' v2-btn-primary' : ''}"
    data-staff-icon="${icons[attributes.split('=')[0]]}" ${attributes}>${esc(text)}</button>`;
  const staffPrefix = '/api/v1/admin/art-teaching/';
  const weeklyPrefix = '/api/v1/admin/art-weekly/';

  function request(path, body) {
    return api().requestJson(path, { ...(body === undefined ? {} : { method:'POST', body, timeoutMs:60000 }) });
  }

  function field(options, selected) {
    return options.map(([value, label]) => `<option value="${esc(value)}"${String(value) === String(selected) ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }

  function mediaUrl(value) {
    if (typeof value !== 'string') return '';
    try {
      const url = new URL(value, window.location.origin);
      const artImage = /^\/api\/v1\/art-(?:100d|120d)\/images\/[a-f0-9]{64}\.webp$/u.test(url.pathname) ||
        url.pathname === '/api/v1/admin/art-weekly/images';
      return url.origin === window.location.origin && artImage
        ? url.pathname + url.search : '';
    } catch { return ''; }
  }

  function photos(urls, label, lazy = false) {
    return (urls || []).map(mediaUrl).filter(Boolean).map((url,index) =>
      `<figure class="art-teaching-media"><img ${lazy ? 'loading="lazy"' : ''} data-teaching-media="${esc(url)}" alt="${esc(label + ' ' + (index + 1))}"></figure>`).join('');
  }

  function authorizedFetch(url) {
    const code = api().getAccessCode();
    return fetch(url, { credentials: api().getRole() === 'admin' && code ? 'omit' : 'same-origin',
      headers: code ? { 'X-Paper-Access-Code': code } : {} });
  }

  function releaseMedia(ui) {
    ui.media.forEach(url => URL.revokeObjectURL(url));
    ui.media.clear();
  }

  async function loadImages(root, media, current = () => true) {
    const assets = new Map();
    const entries = Array.from(root.querySelectorAll('img[data-teaching-media]'));
    // Keep D1/R2 reads from spiking when printing a full class.
    for (let first = 0; first < entries.length && current(); first += 8) {
      await Promise.all(entries.slice(first,first + 8).map(async image => {
        const key = image.dataset.teachingMedia;
        if (!assets.has(key)) assets.set(key, authorizedFetch(key).then(async response => {
          if (!response.ok) throw new Error('有附图无法读取，请刷新后重试。');
          const blob = await response.blob();
          if (!current()) return '';
          const src = URL.createObjectURL(blob);
          media.add(src);
          return src;
        }));
        const src = await assets.get(key);
        if (!src || !current()) return;
        image.src = src;
        if (typeof image.decode === 'function' && image.loading !== 'lazy') await image.decode();
      }));
    }
  }

  function figureText(stem) {
    return esc(stem).replaceAll('{{blank}}', '________').replace(/\{\{image:[^}]+\}\}/gu, '');
  }

  function optionText(option) {
    return typeof option === 'string' ? option : [option?.key, option?.text].filter(Boolean).join('. ');
  }

  function questionMarkup(question, index, solutions = false, lazy = false) {
    const score = question.points ? ` · ${question.points} 分` : '';
    const options = (question.options || []).map(option => `<li>${esc(optionText(option))}</li>`).join('');
    const answer = Array.isArray(question.answer) ? question.answer.join('；') : question.answer;
    return `<article class="art-teaching-question"><h4>第 ${index + 1} 题${esc(score)}</h4>
      <div class="art-teaching-source">${figureText(question.stem || question.content)}</div>
      ${photos(question.images,'试题图',lazy)}${options ? `<ul class="art-teaching-options">${options}</ul>` : ''}
      ${solutions ? `<div class="art-teaching-solution"><p><strong>参考答案</strong> ${figureText(answer)}</p>
      ${question.analysis ? `<div class="art-teaching-source">${figureText(question.analysis)}</div>` : ''}
      ${photos(question.solutionImages,'答案解析图',lazy)}</div>` : '<div class="art-teaching-writing">作答</div>'}</article>`;
  }

  const weeklyTitle = week => `Week ${week} 本周所学周测`;

  function overviewQuery(data) {
    return new URLSearchParams({ ...(data?.week ? { week:String(data.week) } : {}),
      ...(data?.subject ? { subject:data.subject } : {}), ...(data?.cohort ? { cohort:data.cohort } : {}) });
  }

  function open(opener) {
    if (!['admin','teacher'].includes(common()?.session()?.role)) return;
    const dialog = common().dialog('本周教学同步督导台', opener);
    if (!dialog) return;
    dialog.element.classList.add('staff-dialog');
    const ui = { ...dialog, pane:'directory', version:0, media:new Set(), data:null };
    dialog.dispose = () => releaseMedia(ui);
    void loadOverview(ui);
  }

  async function loadOverview(ui, filters = ui.data) {
    const version = ++ui.version;
    const current = () => ui.version === version && ui.element.open;
    if (!ui.data) ui.body.innerHTML = window.MrxuStaffConsole?.skeleton('正在汇总本周数据') || '<p role="status">正在汇总本周数据…</p>';
    else ui.status('正在汇总本周数据…');
    try {
      const data = await request(staffPrefix + 'overview?' + overviewQuery(filters));
      if (!current()) return;
      ui.data = data;
      overview(ui);
      ui.status();
    } catch (error) {
      if (current()) {
        if (!ui.data) ui.body.replaceChildren();
        ui.status(error.message || '本周数据读取失败。',true);
      }
    }
  }

  function overview(ui) {
    releaseMedia(ui);
    const data = ui.data;
    const panes = [['directory','本周同步讲解目录'],['wrong','全班高频错题讲评单'],['matrix','全班四色灯态与录分']];
    ui.body.innerHTML = `<form data-teaching-scope class="art-teaching-actions">
      <label>开班日期 <select class="v2-select" name="cohort">${field(data.cohorts.map(item => [item.startDate,`${item.startDate}（${item.count} 人）`]),data.cohort)}</select></label>
      <label>教学周 <select class="v2-select" name="week">${field(Array.from({ length:30 },(_,index) => [index + 1,`Week ${index + 1}`]),data.week)}</select></label>
      <label>科目 <select class="v2-select" name="subject">${field(data.subjects.map(subject => [subject,labels[subject]]),data.subject)}</select></label>
      <button class="v2-btn v2-btn-primary" type="submit" data-staff-icon="search" data-staff-tool ${data.cohorts.length ? '' : 'disabled'}>查看</button>
      </form>${data.schedule ? `<p>本周 ${esc(data.schedule.startDate)}—${esc(data.schedule.reviewDate)}${data.week <= 20
        ? (window.MingshiV2Components.ArtGaokaoWeekly ? ` · 全科周考 ${esc(data.schedule.reviewDate)} 23:59 截止` :
          ` · 周测 ${esc(data.schedule.weeklyDate)} · 复盘 ${esc(data.schedule.reviewDate)}`) : ' · 二轮真题冲刺'}</p>` : ''}
      <nav class="art-teaching-actions" aria-label="教学督导视图">${panes.map(([id,label]) =>
        button(label,`data-teaching-pane="${id}" aria-pressed="${ui.pane === id}"`,ui.pane === id)).join('')}</nav>
      <div data-teaching-view></div>`;
    ui.body.querySelector('form').onsubmit = event => {
      event.preventDefault();
      const filters = Object.fromEntries(new FormData(event.target));
      if (filters.cohort !== ui.data.cohort) {
        filters.subject = '';
        filters.week = '';
      }
      void loadOverview(ui,filters);
    };
    ui.body.querySelectorAll('[data-teaching-pane]').forEach(control => control.onclick = () => {
      ui.pane = control.dataset.teachingPane;
      overview(ui);
      ui.body.querySelector(`[data-teaching-pane="${ui.pane}"]`)?.focus({ preventScroll: true });
    });
    const target = ui.body.querySelector('[data-teaching-view]');
    if (!data.schedule) {
      target.innerHTML = '<p>当前授课范围内暂无已开启教学周期的学员。</p>';
      return;
    }
    if (ui.pane === 'directory') directory(ui,target);
    else if (ui.pane === 'wrong') wrongBook(ui,target);
    else matrix(ui,target);
    renderMath(target);
  }

  function directoryContent(data) {
    if (data.week > 20) {
      if (!data.sprint.length) return '<p>本周暂无已排定的整卷真题。可在阶段模考工作台选卷和安排班次。</p>';
      return `<ul>${data.sprint.map(row => `<li>${esc(row.date)}　${esc(row.title)}　${esc(row.students)} 人</li>`).join('')}</ul>`;
    }
    if (!data.directory.length) return '<p>本周暂无已分配的同步讲解目录。</p>';
    return data.directory.map(day => `<section class="art-teaching-card"><h3>Day ${esc(day.day)}</h3>
      ${day.foundationTopics.length ? `<p>基础训练 · ${day.foundationTopics.map(esc).join('、')}</p>` : ''}
      ${day.cards.length ? `<ol>${day.cards.map(card => `<li><strong>${esc(card.title)}</strong>
       ${card.point ? `<div class="art-teaching-source">${figureText(card.point)}</div>` : ''}
       ${card.formulas.length ? `<p>${card.formulas.map(figureText).join('　')}</p>` : ''}
       ${card.guide ? `<p class="art-teaching-ref">关联讲义 · ${esc(card.guide.book)} ${esc(card.guide.title)}</p>` :
         '<p class="art-teaching-ref">暂无对应的已发布高中讲义</p>'}</li>`).join('')}</ol>` : ''}</section>`).join('');
  }

  function exportTools() {
    return `<div class="art-teaching-actions">${button('导出 Word','data-teaching-word')}${button('打印 A4','data-teaching-print',true)}</div>`;
  }

  function bindExport(ui, target, kind, title, content) {
    target.querySelector('[data-teaching-word]').onclick = event => void downloadWord(ui,kind,event.currentTarget);
    target.querySelector('[data-teaching-print]').onclick = () => printPage(ui,title,content);
  }

  function directory(ui,target) {
    const data = ui.data;
    const title = `Week ${data.week} · ${labels[data.subject]} · 本周同步课堂讲义`;
    const content = directoryContent(data);
    target.innerHTML = exportTools() + content + (data.week > 20 ? button('打开阶段模考工作台','data-teaching-mock') : '');
    bindExport(ui,target,'guide',title,content);
    target.querySelector('[data-teaching-mock]')?.addEventListener('click', () => {
      ui.element.addEventListener('close', () => common().openStaff(document.activeElement,'assignments'), { once:true });
      ui.element.close();
    });
  }

  function wrongBookContent(data, print = false) {
    if (!data.wrong.length) return '<p>本周暂无已记录的错题。</p>';
    return data.wrong.map((row,index) => {
      const label = `第 ${index + 1} 题 · ${row.title || labels[data.subject]} · ${row.missed}/${row.attempted} 人答错（${row.rate}%）`;
      const detail = `<p class="art-teaching-wrong-names">答错学员 · ${row.students.map(student => esc(student.name)).join('、')}</p>
        ${questionMarkup(row,index,true,!print)}`;
      return print ? `<section><h3>${esc(label)}</h3>${detail}</section>` :
        `<details class="art-teaching-card"><summary>${esc(label)}</summary>${detail}</details>`;
    }).join('');
  }

  function wrongBook(ui,target) {
    const data = ui.data;
    target.innerHTML = exportTools() + wrongBookContent(data);
    bindExport(ui,target,'wrong',`Week ${data.week} · ${labels[data.subject]} · 全班高频错题讲评卷`,wrongBookContent(data,true));
    target.querySelectorAll('details').forEach(detail => detail.addEventListener('toggle', () => {
      if (detail.open && !detail.dataset.mediaLoaded) {
        detail.dataset.mediaLoaded = '1';
        void loadImages(detail,ui.media,() => detail.isConnected && ui.element.open).catch(error => ui.status(error.message,true));
      }
    }));
  }

  function matrix(ui,target) {
    const data = ui.data;
    const subjects = data.matrix[0]?.subjects?.map(cell => cell.subject) || [];
    const gaokao = window.MingshiV2Components.ArtGaokaoWeekly;
    target.innerHTML = `<div class="art-teaching-actions">${button('批量打印或回填当日纸卷','data-teaching-daily',true)}
      ${data.week <= 20 ? (gaokao ? button('全科周考复核','data-teaching-gaokao') : button('本周周测打印与回填','data-teaching-weekly')) :
        button('整卷阶段模考打印与回填','data-teaching-mock')}</div>
      <div class="art-teaching-matrix"><table><thead><tr><th>学员</th>${subjects.map(subject => `<th>${esc(labels[subject])}</th>`).join('')}</tr></thead>
      <tbody>${data.matrix.map(student => `<tr><th scope="row">${esc(student.name)}</th>${student.subjects.map(cell =>
        `<td>${cell.permitted ? `<button type="button" class="v2-btn v2-btn-sm art-teaching-light" data-light="${esc(cell.light)}"
          aria-label="${esc(`${student.name} ${labels[cell.subject]} ${lights[cell.light]}，回填当日纸卷`)}" data-teaching-cell="${esc(student.id)}" data-subject="${esc(cell.subject)}">${esc(lights[cell.light])}
          ${cell.total ? `<small>${esc(Math.round(100 * cell.score / cell.total))}%</small>` : ''}</button>` : '—'}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    target.querySelector('[data-teaching-daily]').onclick = () => paperSelection(ui,'daily',data.subject);
    target.querySelector('[data-teaching-weekly]')?.addEventListener('click',() => paperSelection(ui,'weekly',data.subject));
    target.querySelector('[data-teaching-gaokao]')?.addEventListener('click', event => {
      ui.element.close();
      gaokao.openReview(event.currentTarget, { students: data.matrix, week: data.week });
    });
    target.querySelector('[data-teaching-mock]')?.addEventListener('click',() => {
      ui.element.addEventListener('close', () => common().openStaff(document.activeElement,'assignments'), { once:true });
      ui.element.close();
    });
    target.querySelectorAll('[data-teaching-cell]').forEach(control => control.onclick = () =>
      paperSelection(ui,'daily',control.dataset.subject,control.dataset.teachingCell));
  }

  function paperSelection(ui,mode,subject,chosen = '') {
    releaseMedia(ui);
    const target = ui.body.querySelector('[data-teaching-view]');
    const roster = ui.data.matrix.filter(student => student.subjects.some(cell => cell.subject === subject && cell.permitted));
    target.innerHTML = `<h3>${esc(labels[subject])} · ${mode === 'weekly' ? esc(weeklyTitle(ui.data.week)) : '当日纸卷'}</h3>
      ${button('返回全班矩阵','data-teaching-back')}
      <form data-teaching-paper-select class="art-teaching-paper-form">
        ${mode === 'daily' ? `<label>训练 <select class="v2-select" name="course"><option value="120d">基础题</option><option value="100d">知识背诵过关</option></select></label>` : ''}
        <fieldset><legend>选择学员（最多 40 人）</legend>
          ${button('勾选前 40 名','data-teaching-select-all')}
          <div class="art-teaching-roster">${roster.map(row => `<label><input type="checkbox" name="student" value="${esc(row.id)}"${row.id === chosen ? ' checked' : ''}> ${esc(row.name)}</label>`).join('')}</div>
        </fieldset><button type="submit" class="v2-btn v2-btn-primary">获取试卷并回填</button>
      </form>`;
    target.querySelector('[data-teaching-back]').onclick = () => matrix(ui,target);
    const form = target.querySelector('form');
    form.querySelector('[data-teaching-select-all]').onclick = () => {
      Array.from(form.querySelectorAll('input[name="student"]')).forEach((input,index) => { input.checked = index < 40; });
    };
    form.onsubmit = async event => {
      event.preventDefault();
      const fields = new FormData(form);
      const students = fields.getAll('student');
      const course = fields.get('course');
      if (!students.length || students.length > 40) return ui.status('请选择 1–40 名学员。',true);
      const submit = form.querySelector('[type="submit"]');
      submit.disabled = true;
      ui.status('正在获取纸卷…');
      try {
        const data = mode === 'daily' ? await request(staffPrefix + 'daily/papers',{ course,subject,studentIds:students })
          : await loadWeeklyPapers(students,ui.data.week,subject,roster);
        if (!ui.element.open || !target.isConnected || !form.isConnected) return;
        const unavailable = data.unavailable?.map(student => `${student.name}${student.message ? `（${student.message}）` : ''}`) || [];
        ui.status(unavailable.length ? `${unavailable.join('、')} 暂无可用纸卷。` : '');
        renderPaperGrading(ui,target,{ mode,subject,course,chosen,papers:data.papers });
      } catch (error) {
        if (ui.element.open && target.isConnected) ui.status(error.message || '纸卷暂无法读取。',true);
      } finally { submit.disabled = false; }
    };
  }

  async function loadWeeklyPapers(students,week,subject,roster) {
    const papers = [];
    const unavailable = [];
    for (let offset = 0; offset < students.length; offset += 4) {
      await Promise.all(students.slice(offset,offset + 4).map(async studentId => {
        const name = roster.find(row => row.id === studentId)?.name || '学员';
        try {
          const { exam, result } = await request(weeklyPrefix + 'paper',{ studentId,week,subjectKey:subject });
          if (exam?.questions?.length) {
            const pendingIds = exam.status === 'awaiting_review'
              ? (result?.items || []).filter(item => item.graded === false).map(item => item.id) : [];
            papers.push({ ...exam, studentId, name, subject, dayIndex:week, attemptId:exam.id,
              pendingIds, review:result?.items || [], readOnly: exam.status === 'graded' || exam.status === 'active' ||
                (exam.status === 'awaiting_review' && !pendingIds.length) });
            return;
          }
        } catch (error) {
          unavailable.push({ studentId,name,message:error.message });
          return;
        }
        unavailable.push({ studentId,name });
      }));
    }
    return { papers: papers.sort((a,b) => students.indexOf(a.studentId) - students.indexOf(b.studentId)), unavailable };
  }

  function paperPages(papers,mode,subject) {
    return papers.map(paper => `<section class="art-teaching-copy"><h2>${esc(labels[subject])} · ${mode === 'weekly'
      ? esc(weeklyTitle(paper.week)) : `Day ${esc(paper.dayIndex)} ${paper.course === '100d' ? '知识背诵闭卷' : '基础题训练'}`}</h2>
      <p>姓名 ${esc(paper.name)}　日期 ________________</p>${paper.questions.map((question,index) => questionMarkup(question,index)).join('')}</section>`).join('');
  }

  function renderPaperGrading(ui,target,selection) {
    const { papers,mode,subject,course } = selection;
    const ready = papers.filter(paper => !paper.readOnly);
    target.innerHTML = `<div class="art-teaching-actions">${button('返回选人','data-teaching-back')}
      ${papers.length ? button(`批量打印 A4（${papers.length} 份）`,'data-teaching-paper-print',true) : ''}</div>
      ${ready.length ? `<p>每份卷默认全对。勾选要提交的学员，并点选错题题号。</p><form data-teaching-grades>
        ${ready.map((paper,index) => `<details class="art-teaching-card" data-teaching-pupil="${index}" ${ready.length === 1 ? 'open' : ''}>
          <summary>${esc(paper.name)} · ${paper.questions.length} 题 <span data-teaching-total>默认全对</span></summary>
          <label><input type="checkbox" data-teaching-include ${ready.length === 1 ? 'checked' : ''}> 本次提交该学员</label>
          <div class="art-teaching-roster">${paper.questions.map((question,j) => paper.status === 'awaiting_review' && !paper.pendingIds.includes(question.id) ? '' :
            `<label><input type="checkbox" data-teaching-wrong value="${esc(question.id)}"> 第 ${j + 1} 题</label>`).join('')}</div>
          ${paper.status === 'awaiting_review' ? `<div class="art-teaching-review">${paper.review.filter(item => item.graded === false).map(item =>
            `<p>第 ${esc(paper.questions.findIndex(question => question.id === item.id) + 1)} 题 · 学员作答 ${esc(Array.isArray(item.submitted) ? item.submitted.join('；') : item.submitted || '无')}
             · 参考答案 ${esc(Array.isArray(item.expected) ? item.expected.join('；') : item.expected || '')}</p>`).join('')}</div>` : ''}</details>`).join('')}
        <div class="art-teaching-actions">${button('选中全部待录学员','data-teaching-include-all')}<button type="submit" class="v2-btn v2-btn-primary" data-staff-icon="check">提交成绩</button></div>
      </form>` : '<p>当前没有可回填的试卷。</p>'}`;
    target.querySelector('[data-teaching-back]').onclick = () => paperSelection(ui,mode,subject,selection.chosen);
    target.querySelector('[data-teaching-paper-print]')?.addEventListener('click',() =>
      printPage(ui,mode === 'weekly' ? '本周所学周测' : '当日纸卷',paperPages(papers,mode,subject),true));
    const form = target.querySelector('form');
    if (!form) return;
    form.querySelector('[data-teaching-include-all]').onclick = () => {
      form.querySelectorAll('[data-teaching-include]').forEach(input => { input.checked = true; });
    };
    form.onchange = event => {
      if (!event.target.hasAttribute('data-teaching-wrong')) return;
      const row = event.target.closest('[data-teaching-pupil]');
      row.querySelector('[data-teaching-include]').checked = true;
      const count = row.querySelectorAll('[data-teaching-wrong]:checked').length;
      row.querySelector('[data-teaching-total]').textContent = count ? `错 ${count} 题` : '默认全对';
    };
    form.onsubmit = event => {
      event.preventDefault();
      const rows = Array.from(form.querySelectorAll('[data-teaching-pupil]')).filter(row => row.querySelector('[data-teaching-include]').checked);
      if (!rows.length) return ui.status('请勾选要提交的学员。',true);
      if (!confirm(`提交 ${rows.length} 名学员的成绩？`)) return;
      const entries = rows.map(row => {
        const paper = ready[Number(row.dataset.teachingPupil)];
        const wrongIds = Array.from(row.querySelectorAll('[data-teaching-wrong]:checked')).map(control => control.value);
        return mode === 'weekly' ? { studentId:paper.studentId,attemptId:paper.attemptId,wrongIds }
          : { studentId:paper.studentId,dayIndex:paper.dayIndex,worksheetToken:paper.worksheetToken,wrongIds };
      });
      void submitGrades(ui,form,{ mode, subject, course, entries, papers });
    };
  }

  async function submitGrades(ui,form,{ mode, subject, course, entries, papers }) {
    const control = form.querySelector('[type="submit"]');
    control.disabled = true;
    ui.status('正在保存本批成绩…');
    try {
      const result = mode === 'weekly' ? await request(weeklyPrefix + 'grade',{ entries })
        : await request(staffPrefix + 'daily/grade',{ subject,course,entries });
      if (!ui.element.open || !control.isConnected) return;
      const failures = (result.results || []).filter(row => row.ok === false || row.error);
      if (!failures.length) {
        await loadOverview(ui);
        if (ui.element.open) ui.status(`已回填 ${entries.length} 名学员的成绩。`);
      } else {
        const named = failures.map(row => `${papers.find(paper => paper.studentId === row.studentId)?.name || '学员'}：${row.message || row.error}`);
        const failed = new Set(failures.map(row => row.studentId));
        for (const entry of entries) if (!failed.has(entry.studentId)) {
          const paper = papers.find(item => item.studentId === entry.studentId);
          if (paper) paper.readOnly = true;
        }
        const target = ui.body.querySelector('[data-teaching-view]');
        renderPaperGrading(ui,target,{ mode,subject,course,papers });
        ui.status(`已回填 ${entries.length - failures.length} 人。${named.join('；')}`,true);
      }
    } catch (error) {
      ui.status(error.message || '本批回填未完成，请核对后重试。',true);
    } finally { control.disabled = false; }
  }

  async function downloadWord(ui,kind,control) {
    control.disabled = true;
    const query = overviewQuery(ui.data);
    query.set('kind',kind);
    try {
      const response = await authorizedFetch(staffPrefix + 'export?' + query);
      if (!response.ok) throw new Error((await response.json().catch(() => null))?.message || 'Word 导出失败。');
      const source = URL.createObjectURL(await response.blob());
      const anchor = document.createElement('a');
      const encoded = /filename\*=UTF-8''([^;]+)/iu.exec(response.headers.get('Content-Disposition') || '')?.[1];
      anchor.href = source;
      anchor.download = encoded ? decodeURIComponent(encoded) : '本周教学同步讲义.docx';
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(source),1200);
    } catch (error) { ui.status(error.message,true); }
    finally { if (control.isConnected) control.disabled = false; }
  }

  async function printPage(ui,title,content,perStudent = false) {
    const popup = window.open('','_blank');
    if (!popup) return ui.status('请允许本站打开打印窗口。',true);
    const loaded = new Set();
    const release = () => loaded.forEach(url => URL.revokeObjectURL(url));
    popup.addEventListener('pagehide',release,{ once:true });
    const stylesheet = document.querySelector('link[href*="katex.min.css"]')?.href;
    popup.document.open();
    popup.document.write(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${esc(title)}</title>
      ${stylesheet ? `<link rel="stylesheet" href="${esc(stylesheet)}" crossorigin="anonymous">` : ''}
      <style>@page{size:A4;margin:14mm}body{font:11pt/1.55 "Microsoft YaHei",sans-serif;color:#111}
      h2,h3,h4{break-after:avoid}figure{margin:3mm 0;break-inside:avoid}img{display:block;max-width:100%;max-height:220mm;margin:auto}
      li{margin-bottom:1.5mm}.art-teaching-source{white-space:pre-wrap;overflow-wrap:anywhere}.art-teaching-writing{min-height:12mm;border-bottom:1px solid #bbb}
      .art-teaching-copy+.art-teaching-copy{break-before:page}.art-teaching-question,.art-teaching-solution{margin:2mm 0 5mm}
      .art-teaching-solution{border-left:2px solid #777;padding-left:7px}@media print{#print-tools{display:none}}</style>
      <div id="print-tools"><button type="button" id="print" disabled>打印 / 保存 PDF</button> <span id="print-status">正在加载附图…</span></div>
      ${perStudent ? '' : `<h1>${esc(title)}</h1>`}${content}</html>`);
    popup.document.close();
    try {
      renderMath(popup.document.body);
      const link = popup.document.querySelector('link[rel="stylesheet"]');
      const stylesReady = !link || link.sheet ? Promise.resolve() : Promise.race([
        new Promise(resolve => {
          link.addEventListener('load',resolve,{ once:true });
          link.addEventListener('error',resolve,{ once:true });
        }), new Promise(resolve => setTimeout(resolve,5000))
      ]);
      await Promise.all([stylesReady, loadImages(popup.document,loaded,() => !popup.closed)]);
      await popup.document.fonts?.ready;
      if (popup.closed) return;
      const print = popup.document.getElementById('print');
      print.disabled = false;
      print.onclick = () => popup.print();
      popup.document.getElementById('print-status').remove();
      popup.focus();
      popup.print();
    } catch (error) {
      if (!popup.closed) popup.document.getElementById('print-status').textContent = error.message;
    }
  }

  window.MingshiV2Components.ArtTeaching = { open };
})();

;
/* frontend/components/parent-study-report.js */
(() => {
  'use strict';

  const views = new WeakMap();
  const base = '/api/parent/';
  const rememberedBinding = 'mrxu:parent-report-bound';
  const validCode = /^[A-Z0-9]{6}$/;
  const icons = {
    mark: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v17H6.5A2.5 2.5 0 0 1 4 17.5Zm0 11H19M8 7h7m-7 4h5"/>',
    left: '<path d="m14 6-6 6 6 6"/>', right: '<path d="m10 6 6 6-6 6"/>',
    check: '<path d="m5 12 4 4 10-10"/>',
    daily: '<rect x="4" y="6" width="16" height="14" rx="3"/><path d="M4 11h16M8 3v5m8-5v5m-7 7 2 2 4-4"/>',
    weekly: '<path d="M4 19h16M7 15V9m5 6V5m5 10v-4"/>',
    copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/>',
    image: '<rect x="4" y="4" width="16" height="16" rx="3"/><path d="m4 16 4-4 4 4 3-3 5 5"/><circle cx="15.5" cy="8.5" r="1"/>',
    lock: '<rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3m-4 4v2"/>',
    logout: '<path d="M10 5H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h4m-1-7h11m-4-4 4 4-4 4"/>',
    sprout: '<path d="M12 21v-7m0 2C6 16 4 12 4 8c5 0 8 3 8 7m0-1c0-5 3-8 8-8 0 5-3 8-8 8"/>',
    close: '<path d="m6 6 12 12M18 6 6 18"/>'
  };
  const lightNames = { green: '绿灯', yellow: '黄灯', red: '红灯', gray: '未提交' };
  const examStatuses = {
    pending: '待开考', ready: '待开考', available: '待开考', unopened: '待开考', not_started: '待开考',
    active: '作答中', in_progress: '作答中', draft: '作答中', submitted: '已交卷',
    self_review: '待自评', pending_review: '待复核', awaiting_review: '待复核', awaiting_grade: '待复核',
    graded: '已出分', completed: '已完成', expired: '已截止', insufficient: '题量待补', unavailable: '题量待补',
    not_ready: '待出卷', blocked: '待出卷', locked: '待开放'
  };
  const subjectNames = { cn:'语文', math:'数学', en:'英语', hist:'历史', geo:'地理', politics:'政治', phys:'物理', chem:'化学', bio:'生物' };
  const number = value => typeof value === 'number' && Number.isFinite(value);
  const num = value => number(value) ? String(Math.round(value * 10) / 10) : '—';
  const list = value => Array.isArray(value) ? value : [];
  const icon = name => `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  const fallbackFooter = () => !document.getElementById('v2WorkspaceLegalFooter') && !document.getElementById('parentLearningFooter') &&
    window.MrxuLegal?.footerMarkup ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : '';
  const esc = value => String(value ?? '').replace(/[&<>"']/g, ch => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[ch]);
  const iso = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) &&
    Number.isFinite(Date.parse(value)) && new Date(value).toISOString().slice(0,10)===value ? value : '';
  const todayText = () => new Intl.DateTimeFormat('sv-SE', { timeZone:'Asia/Shanghai' }).format(new Date());
  const formatDay = value => iso(value) ? `${Number(value.slice(5,7))}月${Number(value.slice(8))}日` : '—';
  const dayText = value => iso(value) ? `${formatDay(value)} · 周${'日一二三四五六'[new Date(value + 'T00:00:00Z').getUTCDay()]}` : '—';
  const range = (start,end) => iso(start) && iso(end) ? `${formatDay(start)} — ${formatDay(end)}` : '—';
  const nameOf = row => row.label || subjectNames[row.subject] || row.subject || '学科';
  const moveDate = (date, days) => new Date(Date.parse((iso(date) || todayText()) + 'T00:00:00Z') + days * 86400000).toISOString().slice(0,10);
  const lightOf = row => Object.hasOwn(lightNames, row?.light) ? row.light : 'gray';
  const lamp = (light, text = lightNames[light]) => `<span class="study-parent-lamp is-${light}"><i aria-hidden="true"></i>${esc(text)}</span>`;
  const delta = value => number(value) ? `${value > 0 ? '+' : ''}${num(value)}` : '—';

  function header(data, options) {
    return `<header class="study-parent-header">
      <div class="study-parent-brand"><span aria-hidden="true">${icon('mark')}</span><div><strong>学情报告</strong><small>家长工作台</small></div></div>
      <div class="study-parent-header-actions">${options.onClassic ? '<button type="button" data-study-action="growth" class="study-parent-link">阶段成长档案</button><button type="button" data-study-action="classic" class="study-parent-link">档案与签字</button>' : ''}
      ${options.onBind ? '<button type="button" data-study-action="bind-account" class="study-parent-link">绑定孩子</button>' : ''}
      ${data?.mode === 'bound' ? `<button type="button" title="切换绑定" aria-label="切换绑定" class="study-parent-square" data-study-action="unbind">${icon('logout')}</button>` : ''}</div>
    </header>`;
  }

  function progressMarkup(round,teacher=false) {
    if (!round) return '<p class="study-parent-muted" role="status">当前首轮进度暂不可用。</p>';
    const rows=list(round.subjects);
    const describe=row=>!number(row.difference) ?
      ({upcoming:'尚未开课',unverified:'旧记录待核对',exempt:'已免修',incomplete:'计划不完整',no_plan:'暂无任务基数'}[row.reason] || '暂无可比记录') :
      !row.difference?'同步':(row.difference>0?'超前 ':'滞后 ')+num(Math.abs(row.difference))+' 天';
    const level=row=>row.level==='advanced'?'进阶拔高档':row.level==='basic'?'基础筑基档':'沿用原计划';
    const current=round.dayIndex ? '第 '+num(round.dayIndex)+' / 120 天' : round.startDate ? '尚未开课' : '尚未排期';
    return `<section class="art-round" aria-label="120 天第一轮进度">
      <header><h2>120 天第一轮进度</h2><small>截至今天 · ${iso(round.asOf)}</small></header>
      <div class="art-round-overview"><strong>${current}</strong><span class="${round.warning?'art-lag':''}">${describe(round)}</span></div>
      ${round.dayIndex ? `<div class="art-round-scale">
        <label>应达 <progress max="120" value="${num(round.expectedDays)}"></progress><b>${num(round.expectedPercent)}%</b></label>
        ${number(round.actualDays)?`<label>实际 <progress max="120" value="${num(round.actualDays)}"></progress><b>${num(round.actualPercent)}%</b></label>`:''}
      </div>` : ''}
      <p>${teacher?'仅统计任教学科。':''}${number(round.actualDays)?`已完成相当于 ${num(round.actualDays)} 天，按 ${num(round.comparableSubjects)} 科等权计算。`:'计划或完成凭证不足，暂不估算进度。'}</p>
      <div class="art-round-subjects">${rows.map(row=>`<article>
        <div><strong>${esc(nameOf(row))}</strong><small>${level(row)}</small></div>
        <div><span>${number(row.actualDays)?num(row.actualDays)+' 天 · '+num(row.actualPercent)+'%':'—'}</span>
          <b class="${row.warning?'art-lag':''}">${describe(row)}</b></div></article>`).join('')}</div>
      <details><summary>进度怎么算</summary><p>每周六个学习日，周一休整。每天每科按已完成的必做项占比折算，累计最多 120 天。短练、自测和重复复测不额外计入。滞后超过 2 天会提示。上方档位是当前设置。</p></details>
    </section>`;
  }

  function dayNote(day) {
    if (!day) return '';
    const message=[day.rest?'周一休整':day.planned && !day.completed?'已安排，尚未完成':'',
      day.legacy?'旧记录待核对，暂不计入首轮进度':'',
      iso(day.updatedOn) ? '补交或批阅更新至 '+day.updatedOn:''].filter(Boolean).join(' · ');
    return message ? `<p class="art-day-note">${esc(message)}</p>` : '';
  }

  function weekDetail(data) {
    const week=data.weekly || {};
    const days=list(week.days);
    const study=list(week.studyExam);
    if (!data.coordinated) return '';
    return `<section class="art-week-detail study-parent-card"><h2>教学周每日明细</h2><small>周二开课，至次周一休整日。</small>
      ${days.length ? days.map(day=>{
        const date=iso(day.date);
        const future=day.future || !date || date>data.today;
        const state=future?'未开放':day.rest?'周一休整':day.legacy?'旧记录待核对':!day.planned?'暂无记录':
          !day.completed?'已安排，尚未完成':num(day.completed)+' / '+num(day.planned)+' 项';
        return `<button type="button" data-study-action="open-day" data-date="${date}" ${future?'disabled':''}>
          <span>${dayText(date)}</span><b>${state}${!future?' ›':''}</b></button>`;
      }).join('') : '<p>该周未保存逐日明细，可切换到日报查看。</p>'}
      </section>${week.week<=20?`<section class="art-week-detail study-parent-card"><h2>本周所学周测</h2>
        ${study.length?study.map(item=>`<p><strong>${esc(nameOf(item))}</strong>　
          ${number(item.score)?num(item.score)+' / '+num(item.total)+' 分':esc(examStatuses[item.status] || '暂未出分')}
          ${number(item.threshold)?' · 达标线 '+num(item.threshold)+'%':''}
          ${typeof item.metTarget==='boolean'?(item.metTarget?' · 已达标':' · 待巩固'):''}</p>`).join(''):'<p>暂无正式周测记录。</p>'}
      </section>`:''}`;
  }

  function draw(ui) {
    if (views.get(ui.host) !== ui || !ui.host.isConnected) return;
    if (ui.options.compact) { drawCompact(ui); return; }
    const { data, waiting, error, tab } = ui;
    ui.host.innerHTML = `<section class="study-parent" data-study-parent-root>${data ? `${header(data,ui.options)}${data.coordinated?progressMarkup(data.roundOne):''}${picker(ui)}
      <nav class="study-parent-tabs" role="tablist" aria-label="报告类型"><button id="study-parent-tab-daily" role="tab" type="button" data-study-action="daily" tabindex="${tab==='daily' ? 0 : -1}" aria-selected="${tab==='daily'}" aria-controls="study-parent-tab-panel">${icon('daily')}每日执行日报</button><button id="study-parent-tab-weekly" role="tab" type="button" data-study-action="weekly" tabindex="${tab==='weekly' ? 0 : -1}" aria-selected="${tab==='weekly'}" aria-controls="study-parent-tab-panel">${icon('weekly')}每周考情周报</button></nav>
      ${error ? `<p class="study-parent-error" role="alert">${esc(error)} <button class="study-parent-link" type="button" data-study-action="retry">重试</button></p>` : ''}
      <div id="study-parent-tab-panel" role="tabpanel" aria-labelledby="study-parent-tab-${tab}"${waiting ? ' aria-busy="true"' : ''}>${tab==='daily' ? dailyMarkup(data) : weeklyMarkup(ui)}</div>
      <footer class="study-parent-actions"><button type="button" class="study-parent-button primary" data-study-action="image">${icon('image')}生成战报卡片</button><button type="button" class="study-parent-button" data-study-action="copy">${icon('copy')}复制摘要</button><span class="study-parent-sr" role="status" data-study-status></span></footer>`
    : waiting ? `${header(null,ui.options)}<div class="study-parent-card study-parent-empty" role="status">正在读取学情报告…</div>`
    : error ? `${header(null,ui.options)}<div class="study-parent-card study-parent-empty"><p role="alert">${esc(error)}</p><button type="button" class="study-parent-button" data-study-action="retry">重新读取</button></div>` : binding(ui)}${fallbackFooter()}</section>`;
    if (data && tab==='weekly' && !waiting && !error) void readWeekDays(ui);
  }

  async function request(path, options) {
    const { response, data: json } = await window.MrxuRequest.fetchJson(path.startsWith('/') ? path : base + path, {
      credentials: 'same-origin', cache: 'no-store', referrerPolicy: 'no-referrer', ...options
    }, 20000);
    if (!response.ok || json.ok === false) {
      throw Object.assign(new Error(json.message || '报告暂时无法读取。'), { status: response.status, code: json.error });
    }
    return json;
  }

  function bindingWasRemembered() {
    try { return window.localStorage.getItem(rememberedBinding) === '1'; } catch (_) { return false; }
  }

  function rememberBinding(active) {
    try {
      if (active) window.localStorage.setItem(rememberedBinding, '1');
      else window.localStorage.removeItem(rememberedBinding);
    } catch (_) { /* The HttpOnly session also works when local storage is unavailable. */ }
  }

  async function load(ui, changes = {}) {
    const switching=changes.studentId && changes.studentId!==ui.data?.student?.id;
    const pending = { ...(switching?{}:ui.filter), ...changes };
    cancelDetails(ui);
    if (switching) ui.days.clear();
    ui.controller?.abort();
    const controller = new AbortController();
    ui.controller = controller;
    ui.waiting = true;
    ui.error = '';
    if (switching) ui.data = null;
    draw(ui);
    const query = new URLSearchParams();
    if (iso(pending.date)) query.set('date',pending.date);
    if (Number.isInteger(pending.week) && pending.week >= 1 && pending.week <= 30) query.set('week',pending.week);
    if (pending.studentId) query.set('studentId',pending.studentId);
    try {
      const initial=!query.size && !ui.options.signedIn && !bindingWasRemembered();
      const data = await request('art-report' + (query.size ? '?' + query : ''), { signal:controller.signal,
        ...(initial && {headers:{'X-Mrxu-Session-Probe':'1'}}) });
      if (controller.signal.aborted) return;
      if (ui.options.compact && data.mode === 'account') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      ui.account = data.mode === 'account';
      if (!data.student) {
        ui.data = null;
        ui.filter = {};
        return;
      }
      if(pending.studentId&&data.student.id!==pending.studentId)throw new Error('孩子信息已变化，请重新选择。');
      if ((pending.date && data.daily?.date !== pending.date) ||
          (pending.week && Number(data.weekly?.week)!==Number(pending.week))) {
        throw new Error('返回的报告与所选时间不一致，请重新读取。');
      }
      if (ui.data?.student?.id!==data.student.id || ui.data?.today!==data.today ||
          ui.data?.startDate!==data.startDate || ui.data?.mode!==data.mode) ui.days.clear();
      ui.data = data;
      ui.bindOpen = false;
      if (data.mode === 'bound') rememberBinding(true);
      ui.date = data.daily?.date || data.today;
      ui.week = data.weekly?.week ?? data.currentWeek ?? 1;
      ui.filter = { date:ui.date, week:ui.week, studentId:ui.account ? data.student.id : undefined };
      rememberDay(ui,data.daily);
      if(data.coordinated)for(const item of list(data.weekly?.days))rememberDay(ui,item);
      if (data.mode==='account') ui.options.onChooseStudent?.(data.student?.id);
    } catch (error) {
      if (controller.signal.aborted) return;
      if (error.status===401 || error.status===403 || (error.status===404 && !pending.studentId)) {
        ui.data = null;
        ui.days.clear();
        ui.filter = {};
        ui.account = false;
        if (!ui.options.signedIn && bindingWasRemembered()) {
          rememberBinding(false);
          ui.bindError = '绑定已失效，请输入当前家庭绑定码或打开新的家长链接。';
        }
      } else {
        ui.lastAttempt = pending;
        ui.error = error.message;
      }
    } finally {
      if (!controller.signal.aborted) {
        ui.waiting = false;
        draw(ui);
        if (ui.focusAfterLoad) {
          const target=ui.host.querySelector(ui.error?'[data-study-action="retry"]':ui.focusAfterLoad);
          (target && !target.disabled ? target : ui.host.querySelector('.report-period :is(input,select)'))?.focus({preventScroll:true});
          ui.focusAfterLoad='';
        }
      }
    }
  }

  function write(path, data = {}) {
    return request(path, { method:'POST', headers:{'Content-Type':'application/json'}, body:JSON.stringify(data) });
  }

  function parentDestination(ui, path) {
    const query = new URLSearchParams();
    if (path !== '/parent') query.set('role', 'parent');
    if (validCode.test(ui.bindingCode || '')) query.set('code', ui.bindingCode);
    if (ui.data?.student?.id) {
      query.set('sign','weekly');
      query.set('studentId',ui.data.student.id);
      const start=iso(ui.data.weekly?.startDate);
      if(start) query.set('periodStart',start);
    }
    if (new URLSearchParams(window.location.search).get('redeem') === '1') query.set('redeem', '1');
    return path + (query.size ? '?' + query : '');
  }

  async function useBindingLink(ui, code) {
    if (!validCode.test(code)) {
      ui.bindError = '此家长链接无效，请输入六位家庭绑定码。';
      draw(ui);
      return;
    }
    ui.bindingCode = code;
    ui.waiting = true;
    draw(ui);
    try {
      await write('art-bind', { code });
    } catch (error) {
      if (ui.options.compact && error.code === 'parent_binding_account_present') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      ui.waiting = false;
      ui.bindError = error.status === 401 ? '此家长链接已失效，请输入当前家庭绑定码。' : error.message;
      draw(ui);
      return;
    }
    await load(ui);
  }

  async function bind(ui, form) {
    const code = new FormData(form).get('code')?.trim().toUpperCase();
    if (!validCode.test(code || '')) return;
    const submit = form.querySelector('button[type="submit"]');
    const feedback = form.querySelector('[data-study-bind-feedback]');
    if (submit.disabled) return;
    submit.disabled = true;
    ui.bindError = '';
    feedback.textContent = '';
    try {
      ui.bindingCode = code;
      await write('art-bind', { code });
      ui.bindOpen = false;
      await load(ui);
      if (ui.options.compact) ui.host.querySelector('[role="tab"][aria-selected="true"]')?.focus();
    } catch (error) {
      if (ui.options.compact && error.code === 'parent_binding_account_present') {
        window.location.replace(parentDestination(ui, '/parent'));
        return;
      }
      feedback.textContent = error.message;
      submit.disabled = false;
    }
  }

  async function unbind(ui, button) {
    if (button.disabled || !await window.MrxuDialogs.ask({
      title: '切换绑定？', detail: '本机将退出当前孩子的报告。学习记录保留，重新查看需要家庭绑定码或有效的家长链接。',
      accept: '切换绑定', destructive: true
    }) || !button.isConnected) return;
    button.disabled = true;
    try {
      await write('art-unbind');
      cancelDetails(ui);
      ui.days.clear();
      ui.bindingCode = '';
      rememberBinding(false);
      ui.data = null;
      ui.filter = {};
      ui.error = '';
      ui.bindError = '';
      ui.tab = 'daily';
      draw(ui);
    } catch (error) {
      ui.error = error.message;
      draw(ui);
    }
  }

  function summaryText({ tab, data }) {
    const alias = data.student?.alias || '学员';
    if (tab==='weekly') {
      const week = data.weekly || {};
      const exam = week.exam;
      const results = list(exam?.subjects).map(item => `${nameOf(item)} ${num(item.score)} / ${num(item.max)}${number(item.delta) ? `（较上周 ${delta(item.delta)}）` : ''}`);
      return [`${alias} · 第 ${week.week || data.currentWeek} 周考情周报`, range(week.startDate,week.endDate),
        ...(exam ? [`周考出分 ${num(exam.completed || 0)} / ${num(exam.total ?? results.length)} 科`, ...results,
          `累计得分 ${num(exam.score)} / ${num(exam.max)}`] : []),
        `出勤过关 ${week.daysPlanned?num(week.daysCompleted)+' / '+num(week.daysPlanned)+' 天':'暂无排期'} · 新增绿灯 ${num(week.newGreen)} 个 · 攻克错题 ${num(week.wrongCorrected)} 题`,
        ...(list(week.weak).length ? ['下周关注：' + week.weak.slice(0,3).map(node => `${nameOf(node)} ${node.title}`).join('、')] : [])].join('\n');
    }
    const day = data.daily || {};
    const tasks = list(day.subjects).flatMap(row => [['知识卡',row.recitation],['基础题',row.foundation],['古诗文',row.classic]].filter(([,item]) => item)
      .map(([course,item]) => `${nameOf(row)} ${course} ${num(item.completed)} / ${num(item.planned)}，${number(item.accuracy) ? `正确率 ${num(item.accuracy)}%` : '未评分'}${item.reviewed ? '，错题已订正' : item.wrong > 0 ? '，错题待订正' : ''}`));
    return [`${alias} · ${day.date || data.today} 每日执行日报`, day.planned ? `完成 ${num(day.completed)} / ${num(day.planned)} 项（${num(day.percent)}%）· 印章${day.sealed ? '已点亮' : '待点亮'}` : '当天暂无新任务', ...tasks].join('\n');
  }

  function feedback(ui, text) {
    const region = ui.host.querySelector('[data-study-status]');
    if (region) region.textContent = text;
  }

  async function copySummary(ui, button) {
    if (button.disabled) return;
    button.disabled = true;
    const text = summaryText(ui);
    let copied = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(text);
        copied = true;
      }
    } catch { /* Try the selected-text clipboard fallback. */ }
    if (!copied) {
      const field = document.createElement('textarea');
      field.value = text;
      field.className = 'study-parent-sr';
      field.readOnly = true;
      ui.host.append(field);
      field.select();
      try { copied = Boolean(document.execCommand?.('copy')); } catch { /* Clipboard access is unavailable. */ }
      field.remove();
    }
    button.disabled = false;
    if (!button.isConnected) return;
    button.focus();
    feedback(ui, copied ? '摘要已复制。' : '暂时无法复制摘要。');
    if (copied) {
      button.innerHTML = icon('check') + '已复制';
      setTimeout(() => { if (button.isConnected) button.innerHTML = icon('copy') + '复制摘要'; },1300);
    }
  }

  function makePoster(ui) {
    const lines = summaryText(ui).split('\n');
    const meta = lines.shift();
    const title = ui.tab==='weekly' ? '每周考情周报' : '每日执行日报';
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const font = 'system-ui, "Microsoft YaHei", "PingFang SC", sans-serif';
    ctx.font = `26px ${font}`;
    const blocks = lines.map(value => {
      const wrapped = [''];
      for (const letter of Array.from(value)) {
        const i = wrapped.length-1;
        if (wrapped[i] && ctx.measureText(wrapped[i] + letter).width > 696) wrapped.push(letter);
        else wrapped[i] += letter;
      }
      return wrapped;
    });
    canvas.width = 880;
    canvas.height = 330 + blocks.reduce((n, block) => n + block.length * 38 + 24, 0);
    const card = (x,y,w,h,r,fill) => { ctx.beginPath(); ctx.roundRect(x,y,w,h,r); ctx.fillStyle=fill; ctx.fill(); };
    ctx.fillStyle = '#f8fafc'; ctx.fillRect(0,0,canvas.width,canvas.height);
    const gradient = ctx.createLinearGradient(36,40,840,245);
    gradient.addColorStop(0,'#143831'); gradient.addColorStop(1,'#216954');
    card(36,36,808,218,26,gradient);
    ctx.fillStyle='#b8e8d7'; ctx.font=`500 22px ${font}`; ctx.fillText('学情报告',76,88);
    ctx.fillStyle='#fff'; ctx.font=`700 62px ${font}`; ctx.fillText(title,76,162);
    ctx.fillStyle='#deeee8'; ctx.font=`500 24px ${font}`; ctx.fillText(meta,76,213,720);
    let y=278;
    for (const block of blocks) {
      const height=block.length*38+14;
      card(36,y,808,height,16,'#fff');
      ctx.fillStyle='#23785e'; ctx.beginPath(); ctx.arc(68,y+27,4,0,2*Math.PI); ctx.fill();
      ctx.fillStyle='#1c3032'; ctx.font=`26px ${font}`;
      block.forEach((line,i)=>ctx.fillText(line,88,y+34+i*38));
      y+=height+10;
    }
    return canvas;
  }

  async function openPoster(ui, opener) {
    if (opener.disabled) return;
    opener.disabled=true;
    try {
      const blob = await new Promise(resolve=>makePoster(ui).toBlob(resolve,'image/png'));
      if (!blob || !opener.isConnected) return;
      const file=URL.createObjectURL(blob);
      const popup=document.createElement('dialog');
      popup.className='study-parent-poster';
      popup.setAttribute('aria-label','战报卡片预览');
      const title=ui.tab==='weekly' ? '考情周报' : '执行日报';
      popup.innerHTML=`<header><h2>战报卡片</h2><button class="study-parent-square" type="button" data-close-poster aria-label="关闭预览">${icon('close')}</button></header><img alt="${title}战报卡片" src="${file}"><footer><p>手机可长按图片保存或分享。</p><a class="study-parent-button primary" href="${file}" download="${title}.png">保存图片</a></footer>`;
      popup.querySelector('[data-close-poster]').onclick=()=>popup.close();
      popup.addEventListener('close',()=>{
        URL.revokeObjectURL(file);
        popup.remove();
        if (opener.isConnected) opener.focus();
      },{ once:true });
      document.body.append(popup);
      popup.showModal();
    } catch {
      feedback(ui,'暂时无法生成战报卡片。');
    } finally {
      opener.disabled=false;
    }
  }

  function selectTab(ui, tab) {
    if (ui.waiting) return;
    if (tab!==ui.tab) cancelDetails(ui);
    ui.tab=tab;
    if (ui.options.compact) updateCompactTab(ui);
    else draw(ui);
    ui.host.querySelector(`[data-study-action="${tab}"]`)?.focus();
  }

  function click(ui, event) {
    const dateInput=event.target.closest('[data-study-date]');
    if (dateInput?.showPicker && !dateInput.disabled) {
      try { dateInput.showPicker(); } catch (_) { /* The platform also supports direct date entry. */ }
      return;
    }
    const button=event.target.closest('[data-study-action]');
    const action=button?.dataset.studyAction;
    if (!action || button.disabled) return;
    if (action==='daily' || action==='weekly') selectTab(ui,action);
    else if (action==='copy') void copySummary(ui,button);
    else if (action==='image') void openPoster(ui,button);
    else if(action==='growth'&&!ui.waiting)ui.options.onClassic?.(ui.data?.student?.id,'',true);
    else if (action==='classic' && !ui.waiting) ui.options.onClassic?.(ui.data?.student?.id,ui.tab==='weekly'?iso(ui.data?.weekly?.startDate):'');
    else if (action==='bind-account') ui.options.onBind?.();
    else if (action==='add-pupil') { cancelDetails(ui); ui.bindOpen = true; draw(ui); ui.host.querySelector('[name="code"]')?.focus(); }
    else if (action==='cancel-binding') { ui.bindOpen = false; draw(ui); ui.host.querySelector('[data-study-action="add-pupil"]')?.focus(); }
    else if (action==='logout') void signOut(ui, button);
    else if (action==='print') window.print();
    else if (action==='unbind') void unbind(ui,button);
    else if (action==='retry') void load(ui,ui.lastAttempt);
    else if (action==='retry-days') void readWeekDays(ui);
    else if (action==='open-day') {
      const day=button.dataset.date;
      if (!allowedDay(ui.data,day) || ui.waiting) return;
      ui.tab='daily';
      ui.focusAfterLoad='[data-study-action="daily"]';
      void load(ui,{date:day});
    }
    else if (action==='today' || action==='this-week') {
      changePeriod(ui,action==='today' ? ui.data.today : currentWeek(ui.data));
    }
    else if (action==='previous' || action==='next') {
      const shift=action==='next' ? 1 : -1;
      changePeriod(ui,ui.tab==='daily' ? moveDate(ui.date,shift) : Number(ui.week)+shift,action);
    }
  }

  function unmount(host) {
    const view=views.get(host);
    if (!view) return;
    cancelDetails(view);
    view.controller?.abort();
    view.lifecycle.abort();
    views.delete(host);
  }

  function mount(host, options={}) {
    if (!host) return;
    const previous=views.get(host);
    if (previous) {
      previous.options=options;
      return;
    }
    const lifecycle=new AbortController();
    const { linkCode, ...viewOptions } = options;
    const ui={ host, options:viewOptions, lifecycle, tab:options.week?'weekly':'daily', data:null, waiting:false,
      account: Boolean(options.signedIn), days:new Map(), filter:{ studentId:options.studentId,week:options.week } };
    views.set(host,ui);
    const signals={ signal:lifecycle.signal };
    host.addEventListener('click',event=>click(ui,event),signals);
    host.addEventListener('submit',event=>{
      if (!event.target.matches('[data-study-bind]')) return;
      event.preventDefault();
      void bind(ui,event.target);
    },signals);
    host.addEventListener('change',event=>{
      const target=event.target;
      if (target.matches('[data-study-date]')) {
        if (!changePeriod(ui,target.value)) target.value=ui.date;
      }
      if (target.matches('[data-study-week]')) {
        if (!changePeriod(ui,Number(target.value))) target.value=String(ui.week);
      }
      if (target.matches('[data-study-pupil]')) {
        ui.date=null;ui.week=null;
        void load(ui,{studentId:target.value});
      }
    },signals);
    host.addEventListener('keydown',event=>{
      if (!event.target.matches('[role="tab"]') || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
      event.preventDefault();
      selectTab(ui,event.key==='Home' ? 'daily' : event.key==='End' ? 'weekly' : ui.tab==='daily' ? 'weekly' : 'daily');
    },signals);
    if (!options.signedIn && linkCode !== undefined) void useBindingLink(ui, linkCode);
    else void load(ui);
  }

  function refresh(host, studentId) {
    const ui=views.get(host);
    if (ui) { ui.days.clear(); void load(ui,{ studentId }); }
  }

  function binding(ui) {
    const { options } = ui;
    return `${header(null, options)}<section class="study-parent-bind study-parent-card" aria-labelledby="study-parent-bind-title">
      <span class="study-parent-bind-symbol" aria-hidden="true">${icon('lock')}</span><h1 id="study-parent-bind-title">查看孩子的学习记录</h1>
      <p>输入孩子的家庭绑定码，即可查看每日任务和每周考试。</p>
      ${options.signedIn && options.onBind ? '<button type="button" class="study-parent-button primary" data-study-action="bind-account">绑定孩子</button>' : `<form data-study-bind>
        <label for="study-parent-code">六位家庭绑定码</label><input id="study-parent-code" name="code" type="text" maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}" inputmode="text" autocapitalize="characters" autocomplete="off" spellcheck="false" required placeholder="ABC123">
        <button type="submit" class="study-parent-button primary">查看报告</button><p class="study-parent-bind-feedback" role="alert" data-study-bind-feedback>${esc(ui.bindError)}</p>
      </form><p class="study-parent-muted study-parent-bind-note">绑定后，本浏览器会记住孩子的报告入口。</p>`}
    </section>`;
  }

  const currentWeek = data => Math.min(30, Math.max(1, Number(data.currentWeek || data.weekly?.week) || 1));
  const reportToday = data => iso(data.today) || todayText();
  const firstDay = data => iso(data.startDate) && data.startDate <= reportToday(data) ? data.startDate : '';
  const allowedDay = (data,date) => !!iso(date) && date <= reportToday(data) && (!firstDay(data) || date >= firstDay(data));

  function changePeriod(ui,value,action) {
    if (!ui.data || ui.waiting) return false;
    const weekly=ui.tab==='weekly';
    if (weekly ? !Number.isInteger(value) || value<1 || value>currentWeek(ui.data) || value===ui.week
      : !allowedDay(ui.data,value) || value===ui.date) return false;
    ui.focusAfterLoad=action ? `[data-study-action="${action}"]` : weekly ? '[data-study-week]' : '[data-study-date]';
    void load(ui,weekly ? { week:value } : { date:value });
    return true;
  }

  function periodBar(ui,weekly) {
    const {data,waiting}=ui;
    const today=reportToday(data);
    const first=firstDay(data);
    const date=iso(ui.date)||today;
    const week=Number(ui.week)||1;
    const last=currentWeek(data);
    const back=weekly?'上一周':'前一天';
    const forward=weekly?'下一周':'后一天';
    const earliest=weekly ? week<=1 : first && date<=first;
    const latest=weekly ? week>=last : date>=today;
    const options=weekly ? Array.from({length:last},(_,i)=>{
      const w=i+1;
      const start=iso(data.startDate) && moveDate(data.startDate,i*7);
      return `<option value="${w}"${w===week?' selected':''}>第 ${w} 周${start?' · '+range(start,moveDate(start,6)):''}</option>`;
    }).join(''):'';
    const control=weekly ? `<select aria-label="选择教学周" data-study-week${waiting?' disabled':''}>${options}</select>` :
      `<input type="date" aria-label="选择日报日期" data-study-date value="${date}" max="${today}"${first?' min="'+first+'"':''}${waiting?' disabled':''}>`;
    const label=weekly ? '第 '+num(week)+' 教学周' : (date.slice(0,4)===today.slice(0,4)?'':date.slice(0,4)+'年')+dayText(date);
    return `<div class="report-period" role="group" aria-label="${weekly?'切换教学周':'切换日报日期'}">
      <button type="button" data-study-action="previous"${waiting||earliest?' disabled':''}>${icon('left')}${back}</button>
      <label class="report-period-field"><span aria-hidden="true">${reportIcon(weekly?'calendar-days':'calendar-check',18)}${label}${reportIcon('chevron-down',16)}</span>${control}</label>
      <button type="button" data-study-action="next"${waiting||latest?' disabled':''}>${forward}${icon('right')}</button>
    </div>`;
  }

  // Match familyWindow().calendar. Scores keep their original teaching period.
  function calendarDays(data) {
    const first=iso(data.weekly?.startDate) || reportToday(data);
    const monday=moveDate(first,-((new Date(first+'T00:00:00Z').getUTCDay()+6)%7));
    return Array.from({length:7},(_,i)=>moveDate(monday,i));
  }

  function rememberDay(ui,day) {
    if (!day || !allowedDay(ui.data,day.date)) return;
    const planned=count(day.planned);
    const completed=Math.min(planned,count(day.completed));
    const percent=planned ? Math.min(100,Math.max(0,number(day.percent)?day.percent:Math.round(100*completed/planned))) : null;
    ui.days.set(day.date,{planned,completed,percent,rest:!!day.rest});
  }

  function dayState(data,date) {
    if (date>reportToday(data)) return '未到';
    if (iso(data.startDate) && date<data.startDate) return '未开课';
    if (!iso(data.weekly?.startDate) && !iso(data.startDate)) return '未排期';
    return '';
  }

  function dayRow(ui,date,index,failed=false) {
    const today=reportToday(ui.data);
    const day=ui.days.get(date);
    const unavailable=dayState(ui.data,date);
    const state=unavailable || (failed?'读取失败':!day?'读取中':day.planned?'':day.rest?'休息日':'无任务');
    const title='周'+'一二三四五六日'[index];
    const stamp=date.slice(5).replace('-','/');
    const dateLabel=`<span class="report-day-name"><b>${title}</b><time datetime="${date}">${stamp}</time>${date===today?'<small>今天</small>':''}</span>`;
    const progress=state ? `<span class="report-day-note">${state}</span>` :
      `<span class="report-day-rate"><i aria-hidden="true"><i style="width:${day.percent}%"></i></i><b>${num(day.percent)}%</b></span>`;
    const total=state?'—':`${num(day.completed)} / ${num(day.planned)}`;
    const cells=`${dateLabel}${progress}<span class="report-day-count">${total}</span>`;
    const readable=!unavailable && day && !failed;
    return readable ? `<button type="button" class="report-day-cells" data-study-action="open-day" data-date="${date}">
      ${cells}${icon('right')}<span class="study-parent-sr">查看当日日报</span></button>` :
      `<div class="report-day-cells is-muted">${cells}</div>`;
  }

  function weekDetails(ui) {
    const dates=calendarDays(ui.data);
    return `${weekDetail(ui.data)}${ui.data.coordinated?'<details class="study-parent-card"><summary>切换参考 · 自然周明细（周一至周日）</summary>':''}<section class="study-parent-card report-week-days" aria-labelledby="report-days-title">
      <header><h2 id="report-days-title">本周每日执行明细</h2><span>自然周 · ${range(dates[0],dates[6])}</span></header>
      <div class="report-day-cells report-day-labels" aria-hidden="true"><span>日期</span><span>完成率</span><span>达成数</span></div>
      <ol data-report-days aria-label="周一至周日执行明细">${dates.map((date,index)=>`<li data-report-date="${date}"${date===reportToday(ui.data)?' aria-current="date"':''}>${dayRow(ui,date,index)}</li>`).join('')}</ol>
      <div data-days-feedback role="status"></div>
    </section>${ui.data.coordinated?'</details>':''}`;
  }

  function cancelDetails(ui) {
    ui.detailController?.abort();
    ui.detailController=null;
  }

  async function readWeekDays(ui) {
    const {data}=ui;
    const days=ui.host.querySelector('[data-report-days]');
    if (!data || !days || ui.waiting || ui.tab!=='weekly' || ui.detailController) return;
    const controller=new AbortController();
    ui.detailController=controller;
    const dates=calendarDays(data);
    const queue=dates.filter(d=>!dayState(data,d) && !ui.days.has(d));
    const feedback=ui.host.querySelector('[data-days-feedback]');
    const active=()=>!controller.signal.aborted && days.isConnected && ui.data===data && ui.tab==='weekly';
    let failures=0;
    const paint=(date,failed)=> {
      const i=dates.indexOf(date);
      days.children[i].innerHTML=dayRow(ui,date,i,failed);
    };
    for(const date of queue) paint(date,false);
    days.setAttribute('aria-busy',String(queue.length>0));
    feedback.textContent='';
    // No prefetch on the daily tab. Read only missing past dates, two at a time.
    async function nextDay() {
      while (queue.length && active()) {
        const date=queue.shift();
        const params=new URLSearchParams({date,week:String(ui.week)});
        if (ui.account) params.set('studentId',data.student.id);
        try {
          const result=await request('art-report?'+params,{signal:controller.signal});
          if (!active()) return;
          if (result.student?.id!==data.student.id || result.mode!==data.mode ||
              result.daily?.date!==date || result.today!==data.today || result.startDate!==data.startDate) {
            throw new Error('报告范围已变化');
          }
          rememberDay(ui,result.daily);
          paint(date,false);
        } catch (error) {
          if (!active()) return;
          if (error.status===401 || error.status===403) {
            cancelDetails(ui);
            ui.days.clear();
            ui.data=null;
            ui.filter={};
            ui.error='当前查看权限已变化，请重新读取报告。';
            ui.lastAttempt={};
            draw(ui);
            return;
          }
          failures++;
          paint(date,true);
        }
      }
    }
    await Promise.all([nextDay(),nextDay()]);
    if (!active()) return;
    ui.detailController=null;
    days.setAttribute('aria-busy','false');
    if (failures) feedback.innerHTML=`有 ${failures} 天暂未读到记录。<button type="button" data-study-action="retry-days">重新读取</button>`;
  }

  function picker(ui) {
    const children=list(ui.data.students);
    const pupil=children.length>1 ? `<label class="study-parent-field pupil"><span>学员</span><select data-study-pupil>${children.map(item =>
      `<option value="${esc(item.id)}"${item.id===ui.data.student?.id?' selected':''}>${esc(item.alias)}</option>`).join('')}</select></label>` : '';
    return `<div class="study-parent-controls">${periodBar(ui,ui.tab==='weekly')}${pupil}</div>`;
  }

  function dailyRows(rows) {
    return rows.length ? `<div class="study-parent-subjects">${rows.map(row => {
      const skills = [[row.recitation,'知识卡背诵'],[row.classic,'古诗文过关'],[row.foundation,'高考基础题']].filter(([item]) => item);
      return `<article class="study-parent-subject study-parent-card"><h3>${esc(nameOf(row))}</h3>${skills.length ? skills.map(([item,title]) => {
        const review = item.reviewed ? '错题已订正' : item.wrong > 0 ? '错题待订正' : '';
        return `<div class="study-parent-task"><div class="study-parent-task-name"><strong>${title}</strong>${review ? `<small class="${item.reviewed ? 'reviewed' : ''}">${review}</small>` : ''}</div><div class="study-parent-task-measure" aria-label="已完成 ${num(item.completed)}，应完成 ${num(item.planned)}"><b>${num(item.completed)}</b><span>/ ${num(item.planned)}</span></div><div class="study-parent-task-state">${lamp(lightOf(item))}<small>${number(item.accuracy) ? `${num(item.accuracy)}% 正确` : '—'}</small></div></div>`;
      }).join('') : '<p class="study-parent-muted">当日无排期</p>'}</article>`;
    }).join('')}</div>` : '<p class="study-parent-card study-parent-empty">当日没有已排期的基础训练。</p>';
  }

  function dailyMarkup(data) {
    const day = data.daily || {};
    const planned = day.planned || 0;
    if(!planned&&!day.rest&&!day.completed&&!list(day.reviewed).length) return emptyActivity(data,false);
    const percent = number(day.percent) ? Math.min(100, Math.max(0, day.percent)) : 0;
    const stamp = day.sealed ? '已点亮' : day.rest ? '休息复盘日' : planned ? '待点亮' : '无排期';
    return `<div class="study-parent-panel" data-study-content>
      <section class="study-parent-overview study-parent-card" aria-label="今日总览"><div><p class="study-parent-kicker">${dayText(day.date || data.today)}${day.dayIndex ? ` · Day ${esc(day.dayIndex)}` : ''}</p><h1>每日执行日报</h1><p>${esc(data.student?.alias || '学员')}<span class="study-parent-dot">·</span>${planned ? `已完成 ${num(day.completed)} / ${num(planned)} 项` : '当日暂无新任务'}</p><span class="study-parent-stamp${day.sealed ? ' sealed' : ''}">${icon('check')}印章 ${stamp}</span></div>
      <div class="study-parent-ring" style="--ratio:${percent}%" aria-label="总完成度 ${planned ? num(percent) + '%' : '暂无计划'}"><b>${planned ? num(percent) + '%' : '—'}</b><small>总完成度</small></div></section>
      <div class="study-parent-section-heading"><h2>应执行任务与结果</h2><span>已完成 / 应完成</span></div>${data.coordinated?dayNote(day):''}${dailyRows(list(day.subjects))}</div>`;
  }

  function weeklyScores(exam) {
    if (!list(exam?.subjects).length) return '<p class="study-parent-card study-parent-empty">本周没有全科周考记录。</p>';
    return `<section class="study-parent-card study-parent-scores" aria-labelledby="study-parent-scores-title">
      <div class="study-parent-scores-title"><h2 id="study-parent-scores-title">本周全科周考</h2><span>${num(exam.completed || 0)} / ${num(exam.total ?? exam.subjects.length)} 科已出分</span></div>
      <div class="study-parent-score-grid"><div class="study-parent-score-labels"><span>科目</span><span>得分 / 满分</span><span>较上周</span><span>状态</span></div>
      ${exam.subjects.map(item => {
        const status = examStatuses[item.status] || (number(item.score) ? '已出分' : '待开考');
        const light = globalThis.MrxuAccuracy.accuracyLight(item.score, item.max);
        return `<div class="study-parent-score-row"><strong>${esc(nameOf(item))}</strong><span><b>${num(item.score)}</b><small> / ${num(item.max)}</small></span><span class="${item.delta > 0 ? 'rising' : item.delta < 0 ? 'falling' : ''}" title="${number(item.previousScore) ? `上周 ${num(item.previousScore)} 分` : '暂无可比成绩'}">${delta(item.delta)}</span>${lamp(light,status)}</div>`;
      }).join('')}</div></section>`;
  }

  function emptyActivity(data,weekly) {
    return `<div class="report-panel study-parent-panel" data-study-content><section class="study-parent-card" data-report-empty>
      <h1>${weekly?'每周考情周报':data.daily?.date===data.today?'今日执行日报':'历史执行日报'}</h1><h2>${esc(data.student?.alias||'孩子')} · ${weekly?'本周暂无排期':'当日暂无学习记录'}</h2>
      <p>教务排好首个学习日后会列出任务。孩子第一次交卷后，这里会显示完成情况；周考批改后显示成绩。</p></section></div>`;
  }

  function weeklyMarkup(ui) {
    const {data}=ui;
    const week = data.weekly || {};
    const exam = week.exam;
    if(!week.daysPlanned&&!week.daysCompleted&&!exam?.completed&&!week.newGreen&&!week.wrongCorrected)return emptyActivity(data,true)+weekDetails(ui);
    const weak = list(week.weak).slice(0,3);
    return `<div class="study-parent-panel" data-study-content>
      <section class="study-parent-overview study-parent-card" aria-label="本周概况"><div><p class="study-parent-kicker">第 ${esc(week.week || data.currentWeek || 1)} 教学周 · ${range(week.startDate,week.endDate)}</p><h1>每周考情周报</h1><p>${esc(data.student?.alias || '学员')}<span class="study-parent-dot">·</span>${exam ? `${num(exam.completed || 0)} / ${num(exam.total ?? list(exam.subjects).length)} 科已出分` : '本周学习记录'}</p></div>
      <div class="study-parent-total"><small>周考累计得分</small><b>${exam?.completed ? num(exam.score) : '—'}${exam?.max ? `<em> / ${num(exam.max)}</em>` : ''}</b><span class="${exam?.delta > 0 ? 'rising' : exam?.delta < 0 ? 'falling' : ''}">较上周 ${delta(exam?.delta)}</span></div></section>
      ${weekDetails(ui)}
      ${weeklyScores(exam)}
      <section aria-labelledby="study-parent-gains-title"><div class="study-parent-section-heading"><h2 id="study-parent-gains-title">本周学习与消灯</h2></div><div class="study-parent-metrics">
      <article class="study-parent-card"><span>出勤过关</span><b>${week.daysPlanned?`${num(week.daysCompleted)}<em> / ${num(week.daysPlanned)} 天</em>`:'暂无排期'}</b></article>
      <article class="study-parent-card"><span>新增绿灯考点</span><b>${num(week.newGreen)}<em> 个</em></b></article>
      <article class="study-parent-card"><span>已攻克错题</span><b>${num(week.wrongCorrected)}<em> 题</em></b></article></div></section>
      <section class="study-parent-card study-parent-focus"><div><span class="study-parent-focus-icon" aria-hidden="true">${icon('sprout')}</span><h2>下周重点关注</h2></div>${weak.length ? `<ul>${weak.map(node => `<li>${lamp('red',nameOf(node))}<strong>${esc(node.title)}</strong></li>`).join('')}</ul>` : '<p>暂无待关注的红灯考点。</p>'}</section></div>`;
  }

  const compactTabs = [
    ['daily', '日报', '今日执行日报', 'calendar-check'],
    ['weekly', '周报', '每周考情周报', 'chart-no-axes-column-increasing']
  ];
  const reportLights = { green:'已过关', yellow:'待巩固', red:'待消灯', gray:'未开始' };
  const reportIcon = (name, size = 24) => window.MrxuIcons?.icon(name, size) || '';
  const count = value => number(value) ? Math.max(0, value) : 0;

  function reportButton(action, label, name, disabled = false) {
    return `<button type="button" class="report-icon-button" data-study-action="${action}" title="${label}" aria-label="${label}"${disabled ? ' disabled' : ''}>${reportIcon(name, 22)}</button>`;
  }

  function compactHeader(ui) {
    const { data, account, waiting } = ui;
    const children = list(data?.students);
    return `<header class="report-masthead">
      <strong><span class="report-brand-icon">${reportIcon('book-open', 22)}</span>家长战报</strong>
      <div class="report-account">${data?.student && !waiting ? '<button class="report-print" type="button" data-study-action="print" aria-label="打印当前报告">打印</button>' : ''}${children.length > 1 ? `<select aria-label="查看学员" data-study-pupil${waiting ? ' disabled' : ''}>${children.map(child =>
        `<option value="${esc(child.id)}"${child.id === data.student?.id ? ' selected' : ''}>${esc(child.alias)}</option>`).join('')}</select>`
        : data?.student ? `<span class="report-pupil">${esc(data.student.alias || '学员')}</span>` : ''}
      ${account && data ? reportButton('add-pupil', '绑定孩子', 'plus', waiting) : ''}
      ${account ? reportButton('logout', '退出登录', 'log-out', waiting) :
        data?.mode === 'bound' ? reportButton('unbind', '切换绑定', 'log-out', waiting) : ''}</div>
    </header>`;
  }

  function compactBinding(ui) {
    return `<section class="study-parent-card report-binding" aria-labelledby="report-bind-title">
      <span class="report-step-icon is-green">${reportIcon('lock-keyhole', 28)}</span>
      <h1 id="report-bind-title">查看孩子的学习记录</h1>
      <form data-study-bind>
        <label for="report-bind-code">六位家庭绑定码</label>
        <input id="report-bind-code" type="text" name="code" maxlength="6" minlength="6" pattern="[A-Za-z0-9]{6}"
          autocapitalize="characters" autocomplete="off" spellcheck="false" required>
        <p data-study-bind-feedback role="alert">${esc(ui.bindError)}</p>
        <button type="submit" class="report-submit">${reportIcon('arrow-right')}${ui.account ? '绑定孩子' : '查看报告'}</button>
        ${ui.bindOpen && ui.data ? '<button type="button" class="report-plain" data-study-action="cancel-binding">取消</button>' :
          ui.account ? '' : `<a class="report-plain" href="${esc(parentDestination(ui, '/login'))}">账号登录</a><a class="report-plain" href="${esc(parentDestination(ui, '/register'))}">创建家长账号</a>`}
      </form>
    </section>`;
  }

  function compactLoading() {
    return `<div aria-busy="true"><div class="report-loading" aria-hidden="true">
      <div class="report-loading-tabs"></div><div class="report-loading-hero"></div>
      <div class="report-loading-steps"><i></i><i></i><i></i></div>
    </div><p class="study-parent-sr" role="status">正在读取家长战报</p></div>`;
  }

  function compactError(error) {
    return `<div class="study-parent-card report-error">
      <p role="alert">${esc(error)}</p><button type="button" class="report-plain" data-study-action="retry">重新读取</button>
    </div>`;
  }

  function drawCompact(ui) {
    const report = ui.waiting && !ui.data ? compactLoading() :
      ui.bindOpen || (!ui.data && !ui.error) ? compactBinding(ui) : ui.data ? `
      ${ui.account ? '' : `<a class="report-plain report-account-link" href="${esc(parentDestination(ui, '/login'))}">登录家长账号签字、兑换权益</a>`}
      ${ui.data.coordinated?progressMarkup(ui.data.roundOne):''}
      <div class="report-tabs" role="tablist" aria-label="战报类型">${compactTabs.map(([tab, label, title, name]) => `<button type="button"
        id="report-tab-${tab}" role="tab" aria-label="${title}" aria-controls="report-panel-${tab}"
        data-study-action="${tab}">${reportIcon(name, 28)}${label}</button>`).join('')}</div>
      ${ui.error ? compactError(ui.error) : ''}
      ${ui.waiting ? '<p class="study-parent-sr" role="status">正在读取所选报告</p>' : ''}
      ${compactTabs.map(([tab]) => `<section id="report-panel-${tab}" role="tabpanel" aria-labelledby="report-tab-${tab}" tabindex="0" hidden></section>`).join('')}`
      : compactError(ui.error);
    ui.host.innerHTML = `<section class="study-parent report-compact" data-study-parent-root aria-busy="${ui.waiting}">${compactHeader(ui)}${report}${fallbackFooter()}</section>`;
    updateCompactTab(ui);
  }

  function updateCompactTab(ui) {
    for (const [tab] of compactTabs) {
      const button = ui.host.querySelector('#report-tab-' + tab);
      const panel = ui.host.querySelector('#report-panel-' + tab);
      if (!button || !panel) continue;
      const selected = tab === ui.tab;
      button.disabled=ui.waiting;
      button.tabIndex = selected ? 0 : -1;
      button.setAttribute('aria-selected', String(selected));
      if (selected && !panel.firstElementChild) {
        panel.innerHTML = tab === 'daily' ? compactDaily(ui) : compactWeekly(ui);
      }
      panel.hidden = !selected;
    }
    if (ui.tab==='weekly' && ui.data && !ui.waiting && !ui.error) void readWeekDays(ui);
  }

  function taskTotal(rows, key) {
    const tasks = rows.map(row => row[key]).filter(item => count(item?.planned));
    const planned = tasks.reduce((total, task) => total + task.planned, 0);
    const completed = tasks.reduce((total, task) => total + Math.min(task.planned, count(task.completed)), 0);
    const total = tasks.reduce((sum, task) => sum + count(task.completed), 0);
    const correct = tasks.reduce((sum, task) => sum + Math.min(count(task.completed),
      number(task.correct) ? task.correct : Math.max(0, count(task.completed) - count(task.wrong))), 0);
    const light = globalThis.MrxuAccuracy.accuracyLight(correct, total);
    return { planned, completed, light };
  }

  function reportStep(name, label, light, value, measurement, fullMeasurement) {
    return `<li class="study-parent-card report-step">
      <span class="report-step-icon is-${light}">${reportIcon(name, 28)}</span>
      <div class="report-step-title"><h2>${label}</h2>${lamp(light, reportLights[light])}</div>
      <span class="study-parent-sr">${fullMeasurement}</span>
      <span class="report-step-count" aria-hidden="true"><b>${value}</b><span>${measurement}</span></span>
    </li>`;
  }

  function compactDaily(ui) {
    const {data}=ui;
    const day = data.daily || {};
    const isToday=!day.date || day.date===reportToday(data);
    const progress=day.planned ? Math.max(0,Math.min(100,number(day.percent)?day.percent:Math.round(100*count(day.completed)/day.planned))) : null;
    const empty=!day.planned&&!day.rest&&!day.completed&&!list(day.reviewed).length;
    const rows = list(day.subjects);
    const recitation = taskTotal(rows, 'recitation');
    const practice = taskTotal(rows, 'foundation');
    const corrections = rows.flatMap(row => [row.recitation, row.foundation]).filter(Boolean);
    const reviewed = list(day.reviewed);
    const remaining = corrections.reduce((total, item) => total + count(item.wrong), 0);
    const correctionsPresent = Boolean(remaining || reviewed.length || corrections.some(item => item.reviewed));
    const reviewedCount = reviewed.filter(item => item.complete).length;
    const reviewLight = globalThis.MrxuAccuracy.accuracyLight(reviewedCount, reviewed.length);
    const completed = task => task.planned ? '已完成 ' + num(task.completed) + ' 项，共 ' + num(task.planned) + ' 项' : '暂无任务';
    return `<div class="report-panel">
      <section class="report-hero study-parent-card" aria-label="${isToday?'今日':'当日'}进度">
        ${periodBar(ui,false)}
        <div class="report-overview">
          <div><h1>${isToday?'今日':'历史'}执行日报</h1>
          <p class="report-date">${day.planned?'已完成 '+num(day.completed)+' / '+num(day.planned)+' 项':day.rest?'休息复盘日':empty?'当日暂无学习记录':'当日无新增任务'}
          ${isToday?'':'<button type="button" class="report-back" data-study-action="today">回到今天</button>'}</p></div>
          <strong class="report-hero-number"><span class="study-parent-sr">总完成度 </span><span>${day.planned ? num(progress) + '%' : '—'}</span></strong>
        </div>
        ${day.planned?`<div class="report-progress" aria-hidden="true"><span style="width:${progress}%"></span></div>`:''}
      </section>
      ${empty?'<p class="study-parent-card report-empty" data-report-empty>当日没有已排期的任务，可切换日期查看其他学习记录。</p>':`<ol class="report-steps" aria-label="${isToday?'今日':'当日'}三步">
        ${reportStep('book-open', '知识背诵', recitation.light, recitation.planned ? num(recitation.completed) : '—',
          recitation.planned ? '/ ' + num(recitation.planned) : '', completed(recitation))}
        ${reportStep('pencil', '基础训练', practice.light, practice.planned ? num(practice.completed) : '—',
          practice.planned ? '/ ' + num(practice.planned) : '', completed(practice))}
        ${reportStep('rotate-ccw', '错题反刍', reviewLight, correctionsPresent ? num(remaining) : '—',
          correctionsPresent ? '题待消' : '', correctionsPresent ? '当日任务待消 ' + num(remaining) + ' 题' : '暂无订正记录')}
      </ol>`}
      ${data.coordinated?dayNote(day)+dailyRows(rows):''}
    </div>`;
  }

  function compactScores(exam) {
    if (!list(exam?.subjects).length) return '<p class="study-parent-card report-empty">暂无周考成绩</p>';
    return `<section class="study-parent-card report-scores" aria-labelledby="report-scores-title">
      <h2 id="report-scores-title">周考成绩</h2>
      <table aria-labelledby="report-scores-title">
        <thead><tr><th scope="col">科目</th><th scope="col">得分</th><th scope="col">较上周</th><th scope="col">状态</th></tr></thead>
        <tbody>${exam.subjects.map(item => {
          const status = examStatuses[item.status] || (number(item.score) ? '已出分' : '待开考');
          const light = globalThis.MrxuAccuracy.accuracyLight(item.score, item.max);
          return `<tr><th scope="row">${esc(nameOf(item))}</th><td><strong>${num(item.score)}</strong> <span>/ ${num(item.max)}</span></td>
            <td class="${item.delta > 0 ? 'rising' : item.delta < 0 ? 'falling' : ''}">${delta(item.delta)}</td><td>${lamp(light, status)}</td></tr>`;
        }).join('')}</tbody>
      </table>
    </section>`;
  }

  function compactWeekly(ui) {
    const {data}=ui;
    const week = data.weekly || {};
    const { exam } = week;
    const empty=!week.daysPlanned&&!week.daysCompleted&&!exam?.completed&&!week.newGreen&&!week.wrongCorrected;
    const complete = exam?.completed && exam.completed === exam.total;
    const possible = complete ? exam.max : list(exam?.subjects)
      .filter(subject => number(subject.score)).reduce((sum, subject) => sum + count(subject.max), 0);
    return `<div class="report-panel">
      <section class="report-hero study-parent-card" aria-label="本周进度">
        ${periodBar(ui,true)}
        <div class="report-overview">
          <div><h1>每周考情周报</h1><p class="report-date">${week.startDate && week.endDate ? range(week.startDate,week.endDate) : '本周暂无排期'}
          ${ui.week<currentWeek(data)?'<button type="button" class="report-back" data-study-action="this-week">回到本周</button>':''}</p></div>
          <div class="report-score-total"><span class="study-parent-sr">${complete ? '周考总分' : '已出分科目合计'} </span>
            ${number(exam?.score)?`<strong class="report-hero-number">${num(exam.score)}</strong>${possible ? `<span> / ${num(possible)}</span>` : ''}`:'<span class="report-no-score">尚未出分</span>'}</div>
        </div>
      </section>
      ${weekDetails(ui)}
      ${empty?'<p class="study-parent-card report-empty" data-report-empty>本周暂无排期或周考成绩。</p>':compactScores(exam)}
      <section class="study-parent-card report-weekly-lights" aria-labelledby="report-lights-title">
        <h2 id="report-lights-title">消灯变化</h2>
        <dl><div class="is-green"><dt>新增绿灯</dt><dd>${number(week.newGreen) && week.newGreen > 0 ? '+' : ''}${num(week.newGreen)}</dd></div>
          <div class="is-yellow"><dt>攻克错题</dt><dd>${num(week.wrongCorrected)}</dd></div></dl>
      </section>
    </div>`;
  }

  async function signOut(ui, button) {
    button.disabled = true;
    try {
      await write('/api/auth/logout');
      if (window.MingshiOfflineRecitation) window.MingshiOfflineRecitation.forget();
      window.location.assign('/login');
    } catch (error) {
      ui.error = error.message;
      ui.bindOpen = false;
      draw(ui);
    }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ParentStudyReport = { mount, unmount, refresh, progressMarkup };
})();

;
/* frontend/components/family-binding.js */
(() => {
  'use strict';

  const reportOrigin = 'https://mrxu.uk';
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(String(value ?? ''));
  const codeOf = value => {
    const code = value?.familyBindCode || value?.bindCode || value;
    return typeof code === 'string' && /^[A-Z0-9]{6}$/.test(code) ? code : '';
  };
  const reportLink = code => reportOrigin + '/parent?code=' + encodeURIComponent(code);
  const copyButton = (label, attribute, primary = false) =>
    ' <button type="button" class="v2-btn v2-btn-sm' + (primary ? ' v2-btn-primary' : '') + '" ' + attribute + '>' + label + '</button>';

  function parentText(student) {
    const code = codeOf(student);
    return [
      (student.displayName || student.displayAlias || '学员') + '的家长您好，可以在这里查看每日学习任务、周考成绩和日周报。',
      '家长专属战报链接 ' + reportLink(code),
      '家庭绑定码 ' + code
    ].join('\n');
  }

  async function copy(text, scope, success) {
    const status = scope.querySelector('[data-family-copy-status]');
    scope.querySelector('[data-family-copy-fallback]')?.remove();
    try {
      await navigator.clipboard.writeText(text);
      if (status) status.textContent = success;
    } catch {
      if (!scope.isConnected) return;
      const field = document.createElement('textarea');
      field.className = 'v2-input family-bind-manual';
      field.setAttribute('aria-label', '请手动复制以下信息');
      field.setAttribute('data-family-copy-fallback', '');
      field.readOnly = true;
      field.value = text;
      scope.append(field);
      field.focus();
      field.select();
      field.setSelectionRange(0, field.value.length);
      if (status) status.textContent = '请复制已选中的内容。';
    }
  }

  function parentDetails(student, { sharedMessage = false } = {}) {
    const code = codeOf(student);
    if (!code) return '<p>暂未生成家庭绑定码。可在管理员学员列表生成。</p>';
    const href = reportLink(code);
    return '<p class="family-bind-guidance" role="note">仅分享给监护人。持码人可查看孩子的姓名、任务、日周报和周考成绩。登录绑定后还可查看作答、讲义和签收记录。免登录家长可用“切换绑定”退出本机；已绑定账号可联系教务解除关联。码泄露请联系教务重置。</p>' +
      '<p class="family-bind-code"><code>' + code + '</code></p>' +
      '<a class="family-bind-url" href="' + href + '" target="_blank" rel="noopener noreferrer">' + href + '</a>' +
      '<div class="family-bind-actions">' + copyButton('复制绑定码','data-family-copy-code') +
      copyButton('复制家长链接','data-family-copy-link') +
      (sharedMessage ? copyButton('一键复制发给家长','data-family-copy-parent',true) : '') +
      '</div><p class="family-bind-status" role="status" data-family-copy-status></p>';
  }

  function bindCopies(scope, student) {
    const code = codeOf(student);
    if (!code) return;
    scope.querySelector('[data-family-copy-code]')?.addEventListener('click', () => void copy(code,scope,'绑定码已复制。'));
    scope.querySelector('[data-family-copy-link]')?.addEventListener('click', () => void copy(reportLink(code),scope,'家长链接已复制。'));
    scope.querySelector('[data-family-copy-parent]')?.addEventListener('click', () => void copy(parentText(student),scope,'家长微信通知已复制。'));
  }

  function refreshReceipt(host, student) {
    const panel = host.querySelector('[data-family-receipt-parent]');
    if (!panel || panel.dataset.accountId !== (student.accountId || student.id || '')) return;
    panel.innerHTML = '<h4>家长专属战报链接</h4>' + parentDetails(student, { sharedMessage:true });
    bindCopies(panel,student);
  }

  function renderReceipt(host, student, password, { permissions, expiry, dismissible = false, passwordReset = false } = {}) {
    if (!host) return;
    const login = reportOrigin + '/login';
    const username = student.username || student.loginName || '';
    const accountId = student.accountId || student.id || '';
    const passwordLabel = passwordReset ? '新密码' : '初始密码';
    const title = passwordReset ? '学员密码已重置' : '账号创建成功回执';
    const parts = ['登录网址 ' + login, '登录账号 ' + username, passwordLabel + ' ' + password];
    if (permissions) parts.push('已开通 ' + permissions);
    if (expiry) parts.push('有效期至 ' + expiry);
    const studentText = [(student.displayName || '学员') + '你好，' + (passwordReset ? '账号密码已更新。' : '考点消灯账号已开通。'), ...parts].join('\n');
    host.innerHTML = '<section class="family-bind-receipt" aria-label="' + title + '"><h3>' + title + '</h3>' +
      '<div class="family-bind-receipt-grid"><section class="family-bind-receipt-panel" data-family-receipt-login><h4>学员登录信息</h4>' +
      '<dl><dt>登录网址</dt><dd><a href="' + login + '">打开学员登录页</a></dd>' +
      '<dt>登录账号</dt><dd>' + esc(username) + '</dd><dt>' + passwordLabel + '</dt><dd><code>' + esc(password) + '</code></dd>' +
      (permissions ? '<dt>已开通权限与学科</dt><dd>' + esc(permissions) + '</dd>' : '') +
      (expiry ? '<dt>有效期至</dt><dd>' + esc(expiry) + '</dd>' : '') + '</dl>' +
      copyButton('一键复制发给学员','data-copy-direct',true) +
      '<p class="family-bind-status" role="status" data-family-copy-status></p></section>' +
      '<section class="family-bind-receipt-panel" data-family-receipt-parent data-account-id="' + esc(accountId) + '"></section></div>' +
      (dismissible ? copyButton('关闭凭证','data-dismiss-direct') : '') + '</section>';
    const loginPanel = host.querySelector('[data-family-receipt-login]');
    loginPanel.querySelector('[data-copy-direct]').addEventListener('click', () => void copy(studentText,loginPanel,'学员微信通知已复制。'));
    refreshReceipt(host, student);
    host.querySelector('[data-dismiss-direct]')?.addEventListener('click', () => host.replaceChildren());
  }

  function renderRow(scope, student, onReset) {
    if (!scope) return;
    const accountId = student.accountId || student.id;
    const code = codeOf(student);
    scope.innerHTML = '<div class="family-bind-row"><div>' + (code ? '<code>' + code + '</code>' : '未生成') + '</div>' +
      (code ? copyButton('复制家长链接','data-family-copy-link') : '') +
      (accountId ? copyButton(code ? '重置绑定码' : '生成绑定码','data-family-reset') : '') +
      '<p class="family-bind-status" role="status" data-family-copy-status></p></div>';
    bindCopies(scope,student);
    scope.querySelector('[data-family-reset]')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      if (code && !await window.MrxuDialogs.ask({ title: '重置家庭绑定码？',
        detail: `${student.displayName || student.name || accountId} 的原绑定码 ${code}、家长链接和免登记家长绑定将失效。请将新码发给家长。`,
        accept: '重置绑定码', destructive: true })) return;
      if (!button.isConnected || code !== codeOf(student)) return;
      button.disabled = true;
      try {
        const result = await api().requestJson('/api/admin/accounts/reset-family-bind-code', {
          method:'POST', body:{ accountId, expectedFamilyBindCode:code || null }, upgradeOnLocked:false
        });
        const next = codeOf(result);
        if (!next) throw new Error('未取得新绑定码，请刷新列表后重试。');
        student.familyBindCode = next;
        if (!scope.isConnected) return;
        renderRow(scope,student,onReset);
        scope.querySelector('[data-family-copy-status]').textContent = code ? '已重置。' : '已生成。';
        scope.querySelector('[data-family-copy-link]')?.focus();
        onReset?.(student);
      } catch (error) {
        scope.querySelector('[data-family-copy-status]').textContent = error.message || '暂时无法更新绑定码。';
        button.disabled = false;
      }
    });
  }

  async function drawQr(target, code) {
    try {
      const { qrcode } = await import('/public/membership/qrcode.js');
      const qr = qrcode(0,'M');
      qr.addData(reportLink(code));
      qr.make();
      target.innerHTML = qr.createSvgTag({ cellSize:6, margin:24, scalable:true,
        title:{ text:'家长战报二维码',id:'family-bind-qr-title' } });
    } catch {
      target.textContent = '二维码暂不可用，请复制家长链接。';
    }
  }

  async function openStudent(opener) {
    if (opener.disabled) return;
    opener.disabled = true;
    try {
      const data = await api().requestJson('/api/student/bind-code', { upgradeOnLocked:false });
      if (!opener.isConnected) return;
      const code = codeOf(data);
      if (!code) throw new Error('暂未取得家庭绑定码，请联系教务。');
      const dialog = document.createElement('dialog');
      dialog.className = 'account-dialog family-bind-dialog no-print';
      dialog.setAttribute('aria-label','家庭绑定码');
      dialog.innerHTML = '<header class="account-dialog-head"><h2>家庭绑定码</h2><button type="button" class="account-dismiss" aria-label="关闭">×</button></header>' +
        '<p class="family-bind-guidance">请家长用手机扫码，或转发专属链接查看日报和周报。</p>' +
        '<div class="family-bind-qr" data-family-qr>正在生成二维码…</div>' + parentDetails(data);
      dialog.querySelector('.account-dismiss').onclick = () => dialog.close();
      dialog.addEventListener('close', () => { dialog.remove(); if (opener.isConnected) opener.focus(); }, { once:true });
      bindCopies(dialog,data);
      document.body.append(dialog);
      dialog.showModal();
      void drawQr(dialog.querySelector('[data-family-qr]'),code);
    } catch (error) {
      window.MingshiV2App?.toast?.(error.message || '暂时无法读取绑定码。','warn');
    } finally { opener.disabled = false; }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.FamilyBinding = { codeOf, renderReceipt, refreshReceipt, renderRow, openStudent };
})();

;
/* frontend/components/node-actions.js */
(() => {
  'use strict';

  const closeDelay = 200;
  const gap = 8;
  const edge = 8;
  const hoverPointer = window.matchMedia('(any-hover: hover) and (any-pointer: fine)');
  const labels = {
    details: '查看详情', practice: '立即练习', add: '加入今日任务',
    'view-handout': '查看学习讲义', handout: '下载讲义', teacher: '呼叫老师讲解',
    'update-teacher': '更新求助标签'
  };
  let active;
  let sequence = 0;

  function markup(actions) {
    return `<div class="node-action-popover" data-node-menu role="group" aria-label="考点操作" hidden>
      <div class="node-action-items">${actions.filter(action => Object.hasOwn(labels, action)).map(action =>
        `<button type="button" data-node-menu-action="${action}">${labels[action]}</button>`).join('')}</div>
    </div>`;
  }

  function close({ restoreFocus = false } = {}) {
    if (!active) return;
    const { trigger, popup, originalParent, before, observer, timer, frame } = active;
    active = null;
    clearTimeout(timer);
    if (frame) cancelAnimationFrame(frame);
    observer.disconnect();
    if (typeof popup.hidePopover === 'function' && popup.matches(':popover-open')) popup.hidePopover();
    popup.hidden = true;
    if (popup.parentNode !== originalParent) {
      if (originalParent.isConnected) originalParent.insertBefore(popup, before?.parentNode === originalParent ? before : null);
      else popup.remove();
    }
    trigger.setAttribute('aria-expanded', 'false');
    if (restoreFocus && trigger.isConnected) trigger.focus({ preventScroll: true });
  }

  function position() {
    if (!active) return;
    const { trigger, popup, items } = active;
    const anchor = trigger.getBoundingClientRect();
    const viewport = window.visualViewport;
    const left = viewport?.offsetLeft ?? 0;
    const top = viewport?.offsetTop ?? 0;
    const right = left + (viewport?.width ?? document.documentElement.clientWidth);
    const bottom = top + (viewport?.height ?? document.documentElement.clientHeight);
    if (!anchor.width || !anchor.height || anchor.bottom < top || anchor.top > bottom || !trigger.isConnected) return close();
    const width = Math.min(Math.max(anchor.width, 150), 275, right - left - edge * 2);
    popup.style.width = `${width}px`;
    popup.style.left = `${Math.max(left + edge, Math.min(anchor.left, right - edge - width))}px`;
    const above = Math.max(0, anchor.top - top - gap - edge);
    const below = Math.max(0, bottom - anchor.bottom - gap - edge);
    const height = items.scrollHeight + 2;
    const upward = height > below && above > below;
    popup.dataset.placement = upward ? 'above' : 'below';
    popup.style.setProperty('--node-menu-gap', `${gap}px`);
    items.style.maxHeight = `${Math.max(0, (upward ? above : below) - 2)}px`;
    popup.style.top = `${upward ? anchor.top - gap - popup.offsetHeight : anchor.bottom + gap}px`;
  }

  function positionOnFrame() {
    if (!active || active.frame) return;
    active.frame = requestAnimationFrame(() => {
      if (!active) return;
      active.frame = 0;
      position();
    });
  }

  function open(entry, pinned) {
    if (active?.entry === entry) {
      clearTimeout(active.timer);
      if (pinned) active.pinned = true;
      return;
    }
    // Mouse movement across a neighboring card must not displace a clicked menu.
    if (active?.pinned && !pinned) return;
    close();
    const { trigger, popup } = entry;
    const observer = new MutationObserver(() => {
      if (active?.entry !== entry) return;
      if (!trigger.isConnected) close();
      else positionOnFrame();
    });
    active = { ...entry, entry, pinned, observer, originalParent: popup.parentNode, before: popup.nextSibling };
    popup.hidden = false;
    if (typeof popup.showPopover === 'function') {
      popup.setAttribute('popover', 'manual');
      popup.showPopover();
    } else {
      document.body.append(popup);
    }
    trigger.setAttribute('aria-expanded', 'true');
    position();
    if (active?.entry === entry) observer.observe(document.body, { childList: true, subtree: true });
  }

  function bind(trigger, popup, onAction) {
    if (!trigger || !popup) return;
    const entry = { trigger, popup, items: popup.querySelector('.node-action-items') };
    popup.id ||= `node-action-menu-${++sequence}`;
    trigger.setAttribute('aria-controls', popup.id);
    trigger.setAttribute('aria-expanded', 'false');
    const focusFirstAction = () => {
      if (active?.entry === entry) popup.querySelector('button:not(:disabled)')?.focus();
    };
    const cameFromMenu = node => node?.nodeType && (trigger.contains(node) || popup.contains(node));
    const enter = () => {
      if (active?.entry === entry) clearTimeout(active.timer);
    };
    const leave = event => {
      if (active?.entry !== entry || active.pinned || cameFromMenu(event.relatedTarget)) return;
      clearTimeout(active.timer);
      active.timer = setTimeout(() => {
        if (active?.entry === entry && !active.pinned && !popup.contains(document.activeElement)) close();
      }, closeDelay);
    };
    trigger.addEventListener('click', event => {
      if (active?.entry === entry && active.pinned) return close({ restoreFocus: true });
      open(entry, true);
      if (event.detail === 0) focusFirstAction();
    });
    trigger.addEventListener('pointerenter', event => {
      // Closing a popup can uncover another card while the mouse stays still.
      if (event.relatedTarget?.closest?.('[data-node-menu]')?.hidden) return;
      if (event.pointerType === 'mouse' && hoverPointer.matches) open(entry, false);
    });
    trigger.addEventListener('pointerleave', leave);
    popup.addEventListener('pointerenter', enter);
    popup.addEventListener('pointerleave', leave);
    popup.addEventListener('focusout', leave);
    trigger.addEventListener('keydown', event => {
      if (event.key !== 'ArrowDown') return;
      event.preventDefault();
      open(entry, true);
      focusFirstAction();
    });
    popup.addEventListener('click', event => {
      const action = event.target.closest('[data-node-menu-action]')?.dataset.nodeMenuAction;
      if (!action) return;
      close({ restoreFocus: true });
      onAction(action, trigger);
    });
  }

  document.addEventListener('pointerdown', event => {
    if (active && !active.trigger.contains(event.target) && !active.popup.contains(event.target)) close();
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key !== 'Escape' || !active) return;
    event.preventDefault();
    event.stopPropagation();
    close({ restoreFocus: true });
  }, true);
  window.addEventListener('scroll', positionOnFrame, { capture: true, passive: true });
  window.addEventListener('resize', positionOnFrame);
  window.visualViewport?.addEventListener('resize', positionOnFrame);
  window.visualViewport?.addEventListener('scroll', positionOnFrame);

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.NodeActions = { markup, bind, closeWithin(root) {
    if (active && root.contains(active.trigger)) close();
  } };
})();

