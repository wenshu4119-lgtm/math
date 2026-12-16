const path='/api/v1/combat/admin/summary';
export function mountSummary(root,api) {

  const who=api.getSessionAuth()?.accountId||api.getSessionAuth()?.studentId;
  const current=()=>root.isConnected&&api.getRole()==='admin'&&!api.getSessionAuth()?.trial&&
    who===(api.getSessionAuth()?.accountId||api.getSessionAuth()?.studentId);
  const esc=x=>String(x??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;').replaceAll("'",'&#39;');
  const fmt=x=>x==null?'—':Number(x).toLocaleString('zh-CN',{maximumFractionDigits:1});
  const pct=(x,n)=>n>0?fmt(100*x/n)+'%':'—';
  const ic=(name,size=17)=>window.MrxuIcons?.icon(name,size)||'';
  const btn=(text,action,cls='',extra='')=>`<button type="button" class="${cls}" data-sum="${esc(action)}" ${extra}>${text}</button>`;
  const link=(text,action)=>btn(text+ic('arrow-right',14),action,'link');
  const badge=(t,cls='')=>`<span class="badge ${cls}">${t}</span>`;
  const bar=(x,n)=>`<span class="track" aria-hidden="true"><span style="width:${n?Math.min(100,x*100/n):0}%"></span></span>`;
  const round=x=>x>0?'滞后 '+x+' 天':x<0?'超前 '+(-x)+' 天':'按计划';
  const subject={cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物'};
  const levels={foundation:'基础筑基档',advanced:'进阶拔高档',unrated:'未定档'};
  const periods={today:'今日',seven:'近 7 天',week:'本周',all:'全周期'};
  const fields={stage:'学段',track:'科类',stream:'选科类别',cohort:'开班批次',id:'学员'};
  const filters={range:'today'};
  const tier=(p,k)=>levels[p.tiers[k]]||levels.unrated;
  const passRate=m=>pct(m.pass,m.eligible);
  const uniq=a=>[...new Set(a)];
  const title=(g,t,x='')=>`<div class="sectiontitle"><h2>${ic(g,19)}${t}</h2>${x}</div>`;
  const note=t=>`<div class="footnote">${t}</div>`;
  const empty=t=>`<div class="empty">${t||'当前筛选范围内没有记录。'}</div>`;
  const section=(t,html)=>`<h3>${t}</h3>${html}`;
  const box=(t,html)=>`<div class="callout"><b>${t}</b><p>${html}</p></div>`;
  const table=(heads,rows)=>rows.length?`<div class="mini ${heads.length===3?'three':''}"><table><thead><tr>${heads.map(h=>`<th>${h}</th>`).join('')}</tr></thead>
    <tbody>${rows.map(c=>`<tr>${c.map(x=>`<td>${x}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`:empty();
  const kpi=(g,label,value,suffix,info,action,extra='')=>btn(`<span class="kname">${ic(g)}${label}${ic('external-link',15)}</span>
    <span class="kval">${value}<small>${suffix}</small></span><span class="knote">${info}</span>${extra}`,action,'kpi');
  const pace=m=>m.d===m.n?badge('已完成','good'):m.d*10>=8*m.n?badge('进行中','calm'):badge('需跟进','warn');
  const apiCall=extra=>api.requestJson(path+'?'+new URLSearchParams({...filters,...extra}),{cache:'no-store',upgradeOnLocked:false});
  let state,serial=0,memberIndex,scope,roundPeople,lagging,stars,materials,opener,previous;
  const panel=document.createElement('dialog');
  panel.className='drawer';
  panel.setAttribute('aria-labelledby','summary-dialog-title');
  panel.onclose=()=>{panel.replaceChildren();previous=null;if(opener?.isConnected)opener.focus({preventScroll:true})};
  const view=document.createElement('div');
  root.className='admin-summary';
  const mistakes=document.createElement('section');
  mistakes.className='box';
  root.replaceChildren(view,mistakes,panel);
  const index=p=>memberIndex.get(p.id);
  const person=(p,kind='period')=>link(esc(p.name),'person/'+index(p)+'/'+kind);
  const label=()=>periods[filters.range];
  function selectors(){
    let list=state.options;
    return `<div class="filterbox"><div class="period" role="group" aria-label="时间范围">${Object.entries(periods).map(([id,label])=>
      btn(label,'range/'+id,'',`aria-pressed="${id===filters.range}"`)).join('')}</div>
      <div class="choices">${Object.entries(fields).map(([f,name])=>{
        const options=uniq(list.map(p=>p[f]).filter(Boolean));
        const items=f==='id'?list.map(p=>[p.id,p.name]):options.map(s=>[s,s]);
        if(filters[f])list=list.filter(p=>p[f]===filters[f]);
        if(f==='stream'&&!options.length)return '';
        return `<label class="pick"><span>${name}</span><select data-summary-filter="${f}" aria-label="${name}">
          <option value="">全部${name}</option>${items.map(([v,s])=>`<option value="${esc(v)}" ${filters[f]===v?'selected':''}>${esc(s)}</option>`).join('')}</select></label>`;
      }).join('')}</div></div>`;
  }
  function tierRow(key){
    const members=state.people.filter(p=>p.keys.includes(key));
    const counts=Object.values(levels).map(t=>members.filter(p=>tier(p,key)===t).length);
    return btn(`<b>${subject[key]}</b><span class="dist">${counts.map((n,i)=>`<i class="color${i}" style="width:${100*n/members.length}%"></i>`).join('')}</span>
      <span class="tiernums">${counts.map(n=>`<span>${n}</span>`).join('')}</span>${ic('arrow-right',14)}`,'tier/'+key,'tierrow');
  }
  function render(){
    window.MingshiV2Components?.ArtLearning?.staff(mistakes);
    const {people,current:m,totals,subjects,weekly,stock,plan,actual,today}=state;
    memberIndex=new Map(people.map((p,i)=>[p.id,i]));
    const eligible=people.filter(p=>p.period.n);
    const active=eligible.filter(p=>p.period.d).length,finished=eligible.filter(p=>p.period.n===p.period.d).length;
    roundPeople=people.filter(p=>p.lag!=null);
    lagging=roundPeople.filter(p=>p.lag>=2).sort((a,b)=>b.lag-a.lag);
    stars=weekly.filter(e=>e.high).sort((a,b)=>Number(b.promote)-Number(a.promote)||b.score/b.max-a.score/a.max);
    materials=state.materials;
    const general=people.filter(p=>p.alerts.length);
    const chosen=Object.keys(subject).filter(k=>people.some(p=>p.keys.includes(k)));
    const range=filters.range==='all'?'开班至 '+today:state.from===today?today:state.from+' 至 '+today;
    scope=esc(range)+' · '+people.length+' 名学员';
    const first=plan==null?'<p class="nonart">暂无可比较的第一轮排期</p>':`
      <div class="roundhead"><strong>Day ${plan} <small>/ 120</small></strong><span>${roundPeople.length>1?'计划中位数':'计划基准'} · ${roundPeople.length} 人</span></div>
      <div class="bull"><span class="actual" style="width:${Math.min(100,100*actual/120)}%"></span><em style="left:${100*plan/120}%"></em></div>
      <div class="roundfoot"><span>实际完成${roundPeople.length>1?'中位数':''} ${actual} 天</span><b>${round(plan-actual)}</b></div>`;
    const matrix=subjects.map(s=>{
      const w=s.weak[0];
      return `<tr data-subject-summary="${s.key}"><th scope="row">${btn(subject[s.key],'sub/'+s.key,'rowname')}</th>
        <td data-title="已完成 / 任务">${fmt(s.d)} <span class="subtle">/ ${fmt(s.n)}</span></td>
        <td data-title="完成率"><div class="percent">${bar(s.d,s.n)}<span>${pct(s.d,s.n)}</span></div></td>
        <td data-title="正确率">${pct(s.right,s.graded)}</td><td data-title="过关率">${passRate(s)}</td><td data-title="节奏">${pace(s)}</td>
        <td class="weak" data-title="高频薄弱点">${w?esc(w.name)+`<small>${w.ids.length} 人</small>`:'—'}</td>
        <td>${link('明细','sub/'+s.key)}</td></tr>`;
    }).join('');
    const alerts=lagging.slice(0,6).map(p=>btn(`<span>${esc(p.name)}</span><span>已完成 ${p.actual} / ${p.plan} 天</span><b class="red">${round(p.lag)}</b>${ic('arrow-right',14)}`,'person/'+index(p)+'/period','alertrow')).join('');
    const high=stars.slice(0,6).map(e=>{
      const p=people[memberIndex.get(e.id)];
      return btn(`<span>${esc(p.name)}</span><span>${subject[e.key]}　${pct(e.score,e.max)}</span>${advice(e)}${ic('arrow-right',14)}`,'person/'+index(p)+'/period','alertrow');
    }).join('');
    const fileKinds=uniq(materials.map(t=>t.kind));
    const fileCards=fileKinds.map((k,i)=>{
      const group=materials.filter(t=>t.kind===k),known=group.filter(t=>t.linked!=null),linked=group.filter(t=>t.linked===true);
      return btn(`<span>${ic('file-text')}${esc(k)}</span><strong>${group.length} <small>份</small></strong>
        <span class="knote">明确关联 ${linked.length} 份 · ${known.length===group.length?pct(linked.length,group.length):'部分来源待核对'}</span>${bar(linked.length,group.length)}`,'files/'+i,'filecard');
    }).join('');
    view.innerHTML=`<div class="admin">
      <header class="ahead"><h1>总体汇总结果</h1><div class="dateinfo"><span>${esc(today)} · 北京时间</span>${btn(ic('circle-help')+'统计口径','rules','plain')}${btn(ic('refresh-cw')+'更新','refresh','plain')}</div></header>
      ${selectors()}<div class="scope"><span>${scope}</span><span>按开班日期分组 · 累计与第一轮截至今日</span></div>
      ${state.warnings.length?`<details class="notices"><summary>数据说明（${state.warnings.length}）</summary>${state.warnings.map(t=>note(esc(t))).join('')}</details>`:''}
      <div class="kpis">
        ${kpi('clipboard-list',label()+'任务',fmt(m.n),'项','已完成 '+fmt(m.d)+' 项','tasks')}
        ${kpi('target','任务完成率',pct(m.d,m.n),'','尚有 '+fmt(m.n-m.d)+' 项未完成','pending',bar(m.d,m.n))}
        ${kpi('users','活跃学员',active,' / '+eligible.length+' 人','其中 '+finished+' 人全部完成','activity')}
        ${kpi('archive','累计任务',fmt(totals.n),'项','已完成 '+fmt(totals.d)+' 项 · '+pct(totals.d,totals.n),'total')}
        ${btn(`<span class="kname">${ic('calendar-days')}艺考第一轮${ic('external-link',15)}</span>${first}`,'round','kpi round')}
      </div>
      <section class="box matrix">${title('chart-column','分科任务与薄弱点',btn('第一轮滞后预警 '+lagging.length+' 人'+ic('arrow-right',14),'lag','warnbtn'))}
        ${matrix?`<table class="subjectsTable"><thead><tr>${['科目','已完成 / 任务','完成率','正确率','过关率','节奏','高频薄弱点','操作'].map(x=>`<th>${x}</th>`).join('')}</tr></thead><tbody>${matrix}</tbody></table>`:empty('当前范围没有已排任务。')}
        ${note('正确率按已批题数汇总，过关率按绿灯任务占可判灯应做任务的比例计算。点科目查看未完成名单与错题分布。')}</section>
      <div class="twocol"><section class="box">${title('users','分科学员分层',link('全部名单','tiers'))}
        <div class="legend">${Object.values(levels).map((x,i)=>`<span><i class="color${i}"></i>${x}</span>`).join('')}</div>
        ${chosen.map(tierRow).join('')||empty()}${note('每科人数依次为基础、进阶、未定档。缺少分科定档记录时保留未定档。')}</section>
      <section class="box">${title('activity','进度预警',link('第一轮 '+lagging.length+' 人','lag'))}
       <div class="subnote">个人进度滞后至少 2 个学习日</div>${alerts||empty('当前没有第一轮滞后预警。')}
       ${general.length?btn(`普通计划预警 ${general.length} 人`+ic('arrow-right',14),'general','filemissing'):''}</section></div>
      <div class="twocol"><section class="box">${title('graduation-cap','周测表现与升档建议',link('查看周测','exam'))}
       <div class="subnote">截至今日最近两次正式周测 · 突出 ${stars.length} 人科 · 建议升档 ${stars.filter(e=>e.promote).length} 人科</div>
       ${high||empty('暂无符合条件的周测成绩。')}${note('基础筑基档同科连续两次达到 90% 时建议升档，仅供人工复核。')}</section>
       <section class="box">${title('file-text','讲义、作业与考点关联',link('材料明细','files'))}
       <div class="subnote">讲义和作业的人工上传待接入，试卷上传、入库及派发分列。</div>
       ${fileCards?`<div class="filepair">${fileCards}</div>${btn('关联待核对 <b>'+materials.filter(t=>!t.linked).length+' 份</b>'+ic('arrow-right',15),'files/missing','filemissing')}`:empty('区间内没有可核实的材料。')}</section></div>
      <section class="box">${title('book-open','全站内容健康度',link('分库明细','stock'))}
        <div class="subnote">全站当前快照，独立于时间和学员筛选。隐藏与待核对可能重叠，横线表示暂无可靠口径。</div>
        <div class="stocks">${stock.map((s,i)=>btn(`<span>${esc(s.name)}</span><b>${fmt(s.total)} <small>${esc(s.unit)}</small></b><small>隐藏 ${fmt(s.hidden)}　待核对 ${fmt(s.pending)}</small>`,'stock/'+i,'stock')).join('')}</div>
      </section></div>`;
  }


  function advice(e){
    const p=state.people[memberIndex.get(e.id)];
    return e.promote?badge('建议升档','good'):e.streak&&!p.tiers[e.key]?badge('突出 · 待核档','warn'):e.high?badge('表现突出','calm'):'继续观察';
  }
  function popup(name,html,subtitle=scope){
    if(!panel.open)opener=document.activeElement;
    panel.innerHTML=`<header class="paneHead"><div><h2 id="summary-dialog-title" tabindex="-1">${name}</h2><p>${subtitle}</p></div>${btn(ic('x',20)||'×','close','iconbtn','aria-label="关闭明细"')}</header>
      <div class="paneBody">${previous?btn('返回上一级名单','back','link backLink'):''}${html}</div>`;
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
    panel.querySelector('h2').focus({preventScroll:true});
  }
  const recap=m=>box(`应做 ${fmt(m.n)} 项　·　完成 ${fmt(m.d)} 项　·　过关 ${fmt(m.pass)} 项`,
    `已批 ${fmt(m.graded)} 题，答对 ${fmt(m.right)} 题，正确率 ${pct(m.right,m.graded)}。`);
  function details(type,arg){
    const {people,current,totals,subjects,weekly,today,stock}=state;
    const asOf='截至 '+esc(today);
    if(type==='rules')return popup('统计口径',[
      ['时间与范围','以北京时间为准，近 7 天包含今天，本周从周一开始。按计划日统计任务，按最新有效结果判断完成情况。累计、第一轮与最近两次正式周测截至今天。'],
      ['任务与活跃','艺考每天每科的背诵和基础训练各计一项，排除短练及重复交卷。普通计划按有效子任务和原达标条件统计。活跃学员在所选区间至少完成一项，分母为有任务人数。'],
      ['正确率与过关率','正确率按已批题目累计计算。过关率为绿灯任务数除以可判灯的应做任务数。灰灯为无有效作答，低于 80% 为红灯，达到 80% 且低于 90% 为黄灯，达到 90% 为绿灯。按原始计分判定。'],
      ['节奏与薄弱点','完成率低于 80% 提示需跟进，交齐为已完成，其余为进行中。错题按已关联考点或章节归类，同一学员同一知识点只计一次，按涉及人数取前 12 项。'],
      ['第一轮','只计第一轮在读艺考学员，按个人开班日每周推进 6 天，周一复盘。当天有任务且交齐计完成日，全部绿灯另计通关日。多人时分别取计划和实际的中位数。滞后至少 2 个学习日列入预警。'],
      ['分层与升档','未有明确分科记录时列为未定档。最近一次已批正式周测达到 90% 为突出，基础筑基档同科连续两次达到 90% 建议升档。随练与全科周考另计，不自动调档。'],
      ['讲义与作业','讲义和作业的人工上传事件待接入。试卷上传、入库、派发、生成、导出按来源分开，同一批次同份材料去重，缺少可靠考点编号单列待核对。全站入库仅在未选具体人群时纳入。']
    ].map(([t,s])=>`<section class="rule"><h3>${t}</h3><p>${s}</p></section>`).join(''),asOf);
    if(['tasks','pending','activity','total','sub'].includes(type)){
      const all=type==='total',sub=type==='sub',name=sub?subject[arg]+' · 任务与薄弱点':
        {tasks:label()+'任务',pending:'未完成任务',activity:'活跃与完成情况',total:'累计任务'}[type];
      const m=sub?subjects.find(s=>s.key===arg):all?totals:current;
      const list=people.map(p=>({p,b:sub?p.subjects[arg]:all?p.total:p.period})).filter(({b})=>b?.n&&(type!=='pending'||b.d<b.n))
        .sort((x,y)=>(y.b.n-y.b.d)-(x.b.n-x.b.d));
      const weak=sub?section('错题涉及的学员',table(['考点或章节','人数','学员'],m.weak.map(w=>[esc(w.name),w.ids.length,
        w.ids.map(id=>esc(people[memberIndex.get(id)]?.name)).join('、')]))):'';
      return popup(name,recap(m)+weak+section('按学员查看',table(['学员','完成 / 应做','未完成','正确率','过关率'],list.map(({p,b})=>[
        person(p,sub?arg:all?'total':'period'),`${b.d} / ${b.n}`,b.n-b.d,pct(b.right,b.graded),passRate(b)]))),all?asOf:scope);
    }
    if(type==='lag'||type==='round'){
      const list=type==='lag'?lagging:roundPeople;
      return popup(type==='lag'?'第一轮滞后预警':'120 天第一轮进度',box('按每人的开班日计算','周一复盘，不推进计划。当天全部交齐才记为完成日，全部绿灯另计通关日。')+
        table(['学员','计划日','完成日','通关日','进度差'],list.map(p=>[person(p,'total'),p.plan,p.actual,p.sealed,round(p.lag)]))+
        (type==='lag'?'':note(`按计划 ${list.filter(p=>!p.lag).length} 人 · 滞后 ${list.filter(p=>p.lag>0).length} 人 · 超前 ${list.filter(p=>p.lag<0).length} 人`)),asOf);
    }
    if(type==='general')return popup('普通计划预警',table(['学员','预警科目'],people.filter(p=>p.alerts.length).map(p=>[person(p,'total'),p.alerts.map(k=>subject[k]).join('、')])),asOf);
    if(type==='tier'||type==='tiers'){
      const list=people.filter(p=>!arg||p.keys.includes(arg));
      return popup(arg?subject[arg]+' · 学员分层':'分科学员分层',arg?Object.values(levels).map(t=>{
        const mm=list.filter(p=>tier(p,arg)===t);return section(`${t} · ${mm.length} 人`,`<div class="names">${mm.map(p=>person(p,arg)).join('')||'暂无'}</div>`);
      }).join(''):table(['学员','分科档位'],list.map(p=>[person(p),p.keys.map(k=>`${subject[k]} · ${tier(p,k)}`).join('，')||'暂无选科'])),asOf);
    }
    if(type==='exam')return popup('周测表现与升档建议',box('最近两次同科正式周测','仅列已批的正式周测，未定档且连续两次达标的学员提示核档。')+
      table(['学员','科目','上次','最近','建议'],weekly.map(e=>[person(people[memberIndex.get(e.id)],e.key),subject[e.key],examMark(e,true),examMark(e),advice(e)])),asOf);
    if(type==='files'){
      const key=uniq(materials.map(t=>t.kind))[Number(arg)];
      const list=materials.filter(t=>arg==='missing'?!t.linked:!key||t.kind===key);
      return popup('讲义与作业 · '+list.length+' 份',table(['日期','来源','材料','关联考点'],list.map(t=>[
        esc(t.date.slice(5)),esc(t.kind),esc(subject[t.key]+' · '+t.title),t.linked?esc(t.points.join('、')):t.linked===false?'未关联':'待核对'])));
    }
    if(type==='stock'){
      const list=arg==null?stock:[stock[Number(arg)]];
      return popup('全站内容 · 分库明细',table(['内容','总量','隐藏','待核对'],list.map(s=>[esc(s.name),fmt(s.total)+' '+esc(s.unit),fmt(s.hidden),fmt(s.pending)]))+
        list.map(s=>section(esc(s.name),`<p>${esc(s.remark)}</p>`)).join(''),asOf+' · 不受学员或日期筛选影响');
    }
  }
  function examMark(e,prev=false){
    const [n,max,date]=prev?[e.prev,e.prevMax,e.prevDate]:[e.score,e.max,e.date];
    return max?`${fmt(n)} / ${fmt(max)}<br><small>${esc(date)} · ${pct(n,max)}</small>`:'—';
  }
  async function student(i,mode,offset=0){
    const p=state.people[i],key=subject[mode]?mode:'',all=mode==='total';
    if(panel.open&&!previous)previous={html:panel.innerHTML,top:panel.scrollTop};
    const m=key?p.subjects[key]:all?p.total:p.period;
    const tests=state.weekly.filter(e=>e.id===p.id&&(!key||key===e.key));
    popup(esc(p.name)+' · '+(key?subject[key]+' · ':'')+(all?'累计':label())+'任务',
      (m?recap(m):empty('该学科在此时段暂无任务。'))+
      (p.plan===null?'':section('第一轮进度',`<p>计划 Day ${p.plan} / 120 · 完成 ${p.actual} 天 · 通关 ${p.sealed} 天 · ${p.lag==null?'排期待核对':round(p.lag)}</p>`))+
      (tests.length?section('正式周测',table(['科目','档位','上次','最近','建议'],tests.map(e=>[subject[e.key],tier(p,e.key),examMark(e,true),examMark(e),advice(e)]))):'')+
      '<div data-items role="status">正在读取任务记录…</div>',esc(p.track+' · '+p.cohort+' · '+(all?'开班至今':scope.split(' · ')[0])));
    const host=panel.querySelector('[data-items]');
    const pager=n=>'person/'+i+'/'+mode+'/'+n;
    try{
      const data=await apiCall({detail:p.id,range:all?'all':filters.range,subject:key,offset});
      if(!host.isConnected||!current()||!panel.open)return;
      const rows=data.items.map(t=>[esc(t.date.slice(5)),subject[t.key],esc(t.kind),t.graded?`${t.right} / ${t.graded}`:'—',
        !t.done?'待完成':t.pass==null?'已完成':t.pass?'绿灯':t.right*10>=8*t.graded?'黄灯':'红灯']);
      host.innerHTML=section('任务记录 · '+data.count+' 项，未完成优先',table(['日期','科目','任务','正确 / 已批','状态'],rows))+
        (data.count>50?`<div class="pager">${btn('上一页',pager(offset-50),'plain',offset?'':'disabled')}<span>${offset/50+1} / ${Math.ceil(data.count/50)}</span>${btn('下一页',pager(offset+50),'plain',offset+50<data.count?'':'disabled')}</div>`:'')+
        (data.warnings||[]).map(t=>note(esc(t))).join('');
    }catch{if(host.isConnected)host.innerHTML=note('任务明细读取失败。')+btn('重新读取',pager(offset),'plain');}
  }


  async function load(focus=''){
    const id=++serial;
    if(panel.open)panel.close();
    view.setAttribute('aria-busy','true');
    const old=view.querySelector('.summary-status');
    if(old)old.remove();
    view.insertAdjacentHTML('afterbegin','<p class="summary-status" role="status">正在汇总学习记录…</p>');
    try{
      const data=await apiCall({});
      if(!current()||id!==serial)return;
      state=data; render();
      if(focus)view.querySelector(focus)?.focus({preventScroll:true});
    }catch{
      if(!current()||id!==serial)return;
      view.innerHTML='<div role="alert" class="summary-status">汇总暂时无法读取，请稍后重试。</div>'+
        btn('重新读取','refresh','plain')+(filters.id?btn('查看全部学员','people','plain'):'');
    }finally{if(id===serial)view.removeAttribute('aria-busy');}
  }
  root.addEventListener('change',event=>{
    const field=event.target.dataset.summaryFilter;
    if(!field||!current())return;
    const order=Object.keys(fields);
    filters[field]=event.target.value;
    for(const f of order.slice(order.indexOf(field)+1))delete filters[f];
    void load(`[data-summary-filter="${field}"]`);
  });
  root.addEventListener('click',event=>{
    const action=event.target.closest('[data-sum]')?.dataset.sum;
    if(!current())return;
    const row=event.target.closest('[data-subject-summary]');
    if(!action&&row&&!view.hasAttribute('aria-busy'))return details('sub',row.dataset.subjectSummary);
    if(!action)return;
    const [type,arg,mode,offset]=action.split('/');
    if(type==='close')return panel.close();
    if(type==='back'&&previous){
      panel.innerHTML=previous.html;panel.scrollTop=previous.top;previous=null;
      panel.querySelector('h2').focus({preventScroll:true});return;
    }
    if(type==='refresh')return void load('[data-sum="refresh"]');
    if(type==='people'){ delete filters.id;return void load(); }
    if(type==='range'){filters.range=arg;return void load(`[data-sum="range/${arg}"]`);}
    if(view.hasAttribute('aria-busy'))return;
    if(type==='person')return void student(Number(arg),mode,Number(offset||0));
    details(type,arg);
  });
  void load();

}
