export function manualUI({get,post,load,popup,modal,esc,btn,tab,field,select,options,check,query,enc,plus,hh,empty,panel,sub,message}) {
  const labels={reopen:'撤回已上',void:'已作废',template_void:'删除固定规则',fixed:'固定',stopped:'已停课',adjusted:'已调课',substitute:'临时代课',monday:'周一默认休息',
    template_create:'新增固定课',template_stop:'长期停课',template_revise:'长期调整',template_transfer:'固定课换师',regular:'正课',extra:'临时加课',makeup:'补课',scheduled:'待上',completed:'已完成',cancelled:'已取消',
    create:'新增',edit:'修改',transfer:'换师交接',cancel:'取消',complete:'确认已上',
    student:'学员正课重叠',teacher:'老师正课重叠',outside:'超出在校时段',lunch:'午休禁排',dinner:'晚饭禁排',
    study:'占用自习或交接',deadline:'自习截止点冲突',missing_owner:'缺任课老师',multiple_owners:'同科多师',
    teacher_changed:'责任老师已变化',assignment_mismatch:'原任课归属不符',subject_removed:'科目已移除',
    count_mismatch:'课次计数异常'};
  const dayName=day=>'周'+'日一二三四五六'[new Date(day).getUTCDay()];
  const week=day=>plus(day,-((new Date(day).getUTCDay()+6)%7));
  const min=t=>Number(t.slice(0,2))*60+Number(t.slice(3,5));
  const hours=m=>Number((m/60).toFixed(2))+' 小时';
  const flags=arr=>arr.map(k=>labels[k]??k).join('、');
  const action=(name,title,id='',style='')=>btn('hours-'+name,title,id,style);
  const tabs=(name,pairs,value)=>`<div class="chips">${pairs.map(([k,v])=>tab('hours-'+name,v,k,value)).join('')}</div>`;
  let templates=[],fixedSid="";
  let data,today,from,to,period='week',mode='all',view='list',focusDay='',selectedSid='';
  let matchSid=new URLSearchParams(location.search).get('match');
  if(matchSid)view='match';
  function range(k) {
    period=k;
    const monday=week(today);
    if(k==='month'){
      from=today.slice(0,7)+'-01';
      to=plus(plus(from,32).slice(0,7)+'-01',-1);
    }else if(k==='day')from=to=today;
    else {from=k==='last'?plus(monday,-7):k==='next'?plus(monday,7):monday;to=plus(from,6);}
    focusDay='';
  }

  const daysCN=['周一','周二','周三','周四','周五','周六','周日'];
  const shortcuts=[[510,630],[630,750],[840,960],[960,1080],[1170,1230]];
  const durationBox=()=>`<div class="time-options"><small>常用时段 · 可自定义</small><div class="chips">${shortcuts.map(([a,b])=>`<button type="button" data-slot="${a}-${b}">${hh(a)}–${hh(b)}</button>`).join('')}</div></div>`;
  function bindTimes(form,refresh){
    for(const item of form.querySelectorAll('[data-slot]'))item.onclick=()=>{
      const [a,b]=item.dataset.slot.split('-').map(Number);
      form.elements.start.value=hh(a);form.elements.end.value=hh(b);
      refresh();
    };
  }
  const firstSlot=w=>plus(w.effectiveFrom,(w.weekday-(new Date(w.effectiveFrom).getUTCDay()||7)+7)%7);
  const noSlot=w=>w.effectiveTo&&firstSlot(w)>w.effectiveTo;
  const ruleSpan=w=>noSlot(w)?'已被替换，无生效周次':w.effectiveFrom+' 至 '+(w.effectiveTo||'长期');
  const ruleActions=w=>`<div class="actions">${action('template-edit','调整',w.templateId)}${action('void-rule','删除',w.templateId,'void-btn')}</div>`;
  function fixedPage(){
    const active=templates.filter(w=>!w.voidedAt&&w.action!=='stop'&&!noSlot(w)&&(!w.effectiveTo||w.effectiveTo>=today));
    const people=[...new Map(active.map(w=>[w.sid,w.studentName]))];
    if(!people.some(([sid])=>sid===fixedSid))fixedSid='';
    const sorted=active.filter(w=>!fixedSid||w.sid===fixedSid).sort((a,b)=>a.weekday-b.weekday||a.start-b.start);
    const past=templates.filter(w=>!active.includes(w));
    const current=data.lessons.filter(l=>l.counted&&l.seriesId&&(!fixedSid||l.sid===fixedSid));
    const minutes=current.reduce((n,x)=>n+x.minutes,0);
    return `<div class="between"><div><b>固定周课表</b><small>按生效日期自动排课，周一默认休息。</small></div>${action('template','＋ 新增固定课','','primary')}</div>
      ${tabs('fixed-sid',[['','全部学员'],...people],fixedSid)}
      <div class="soft between"><b>当前及待生效 ${sorted.length} 条规则</b><small>所选时段内固定课（含调课和代课） ${current.length} 节 · ${minutes} 分钟 · ${hours(minutes)}</small></div>
      <div class="fixed-grid">${daysCN.map((label,i)=>{
        const list=sorted.filter(r=>r.weekday===i+1);
        return `<section class="fixed-col"><div class="between"><b>${label}</b><small>${i===0&&!list.length?'休息':list.length+' 条'}</small></div>
          ${list.map(w=>`<article class="fixed-card"><b>${hh(w.start)}–${hh(w.end)}</b><span>${esc(w.studentName)} · ${sub(w.subject)}</span><small>${esc(w.teacherName)}</small>
          <small>${w.effectiveFrom>today?'待生效 · ':''}${w.effectiveFrom} 起${w.effectiveTo?'<br>至 '+w.effectiveTo:''}</small>
          ${w.skipped.length?`<small>避让手工课 ${w.skipped.length} 次</small>`:''}
          ${w.forceReason?'<span class="tag red">特殊安排</span>':''}${w.pendingWeek?`<span class="tag amber">${w.pendingWeek<=today?'交接待核查':w.pendingWeek+' 交接'}</span>`:''}${ruleActions(w)}</article>`).join('')||'<small>未排课</small>'}</section>`;
      }).join('')}</div>
      ${past.length?`<details class="fixed-versions"><summary>历史 / 已作废记录 · ${past.length} 条</summary>${past.map(w=>`<div class="line"><div class="grow"><b>${courseTitle(w)}</b>
      <small>第 ${w.version} 版 · ${w.voidedAt?'已作废':labels['template_'+w.action]} · ${daysCN[w.weekday-1]} ${hh(w.start)}–${hh(w.end)}</small>
      <small>${w.action==='stop'?w.cutWeek+' 起停课':ruleSpan(w)}</small>
      <small>${esc(w.voidedBy||w.actor)}　${esc(w.reason)}</small></div>${w.action!=='stop'&&!w.voidedAt?ruleActions(w):''}</div>`).join('')}</details>`:''}`;
  }

  function warning(v){
    const i=v.impact;
    if(!i||!i.completed&&!i.reports&&!i.started)return '';
    return `\n⚠ 关联已完成 ${i.completed} 节、已提交课堂汇报 ${i.reports} 份、开课记录 ${i.started} 条。原汇报和任务保留，仍可由管理员查看。变更日期、老师或作废后，原老师入口及核验可能受影响。`;
  }
  const describe=l=>`${l.studentName} · ${sub(l.subject)} · ${l.teacherName}\n${l.day?l.day+' '+dayName(l.day):daysCN[l.weekday-1]} ${hh(l.start)}–${hh(l.end)}`;
  async function remove(item,rule){
    const operation=rule?'voidRule':'voidLesson';
    const body=rule?{seriesId:item.seriesId,templateId:item.templateId,version:item.version}:ref(item);
    const v=await post('/manual/preview',{operation,...body});
    if(rule&&(item.nextCut!==v.impact.next||item.stopOn!==v.impact.stopOn))throw Error('生效周次已变化，请刷新后再删除。');
    if(rule&&v.impact.protected)return cutoffForm(item,v.impact);
    const scope=rule?`影响周次：${ruleSpan(item)}\n该版本未上课次一并作废（含 ${v.impact.exceptions} 节单次安排）。已取消记录保留。其他版本不变。`:
      `仅作废这一节，所属周从 ${week(item.day)} 开始。${item.originDay&&item.originDay!==item.day?'原课 '+item.originDay+' 不会恢复。':''}`;
    const detail=describe(item)+'\n'+scope+warning(v);
    if(!confirm((rule?'删除这条固定规则？':'删除误录课次？')+'\n'+detail))return;
    if(!confirm('再次确认删除？作废后不再计入课时，保留变动记录。\n'+detail))return;
    await post(rule?'/manual/templates/'+item.seriesId+'/voidRule':'/manual/voidLesson',{...body,confirmToken:v.confirmToken});
    message('已作废，课时已更新');
    await load();
  }

  function cutoffForm(w,i){
    const info=`<div class="manual-warning"><b>已有 ${i.completed} 节已完成，不能删除整条规则</b><p>${courseTitle(w)} · ${daysCN[w.weekday-1]} ${hh(w.start)}–${hh(w.end)}</p>
      已上课时、取消记录及原汇报保留。误标已上请在课表明细逐节撤回。</div>`;
    if(w.stopOn&&w.stopOn<=today||!w.nextCut&&w.effectiveTo&&w.effectiveTo<today)
      return popup('历史已上课时已保护',info+empty('本规则已截止。'));
    const date=w.cutWeek>today?w.cutWeek:today;
    popup('截止未来排课（保留历史已上）',info+field('首个停排日（当天起不再排课）','date',date,'date',`required min="${date}"${w.stopOn?' max="'+plus(w.stopOn,-1)+'"':''}`)+
      field('截止原因（必填）','reason','','text','required maxlength="500"')+
      '<small>仅停止这条固定规则及其后续版本，含该规则未来单次调整。阶段换师已单独处理的课次保留。</small>',async values=>{
        if(!values.reason.trim())throw Error('请填写截止原因。');
        const body={seriesId:w.seriesId,templateId:w.templateId,version:w.version,...values};
        const p=await post('/manual/preview',{operation:'cutoff',...body});
        if(!confirm(`${describe(w)}\n从 ${values.date} 当天起停排，含 ${p.count} 节单次安排，其中 ${p.reports} 节有汇报。已完成和已取消记录保留。${warning(p)}`))return false;
        await post('/manual/cutoff',{...body,confirmToken:p.confirmToken});
        return '已截止未来排课，历史已上课时保留';
      },'核对并截止');
  }
  function reopenForm(l){
    popup('撤回本节已上',`<div class="soft">${courseTitle(l)}<p>${l.day}　${hh(l.start)}–${hh(l.end)}</p></div>
      <div class="manual-warning">撤回后此节恢复为待确认，从已上结算中扣除 ${l.end-l.start} 分钟。全部已排课时不变。</div>`+
      field('撤回原因（必填）','reason','','text','required maxlength="500"'),async values=>{
        if(!values.reason.trim())throw Error('请填写撤回原因。');
        const body={...ref(l),reason:values.reason.trim()};
        const p=await post('/manual/preview',{operation:'reopen',...body});
        if(!confirm('仅撤回这一节的已上状态？\n'+describe(l)+'\n'+body.reason+warning(p)))return false;
        await post('/manual/reopen',{...body,confirmToken:p.confirmToken});
        return '已恢复待确认，撤回原因已记录';
      },'撤回已上');
  }

  function stageForm(p){
    const choices=teachers(p).filter(([id])=>id!==p.teacherId);
    if(!choices.length)return popup('阶段换老师',empty('暂无其他可任教本科的老师。'));
    popup('阶段换老师（整科切换）',`<div class="soft"><b>${esc(p.name)} · ${sub(p.subject)}</b><small>当前任课　${esc(p.teacherName)}</small></div>`+
      select('新老师','teacherId',[['','请选择'],...choices])+
      field('生效起始日（北京时间）','date',today,'date',`required min="${today}"`)+
      field('换师原因（必填）','reason','','text','required maxlength="500"'),async v=>{
        if(!v.reason.trim())throw Error('请填写换师原因。');
        const {sid,subject,teacherId:from}=p;
        const plan=await get('/manual/stage'+query({sid,subject,date:v.date}));
        if(plan.owner!==from)throw Error('原老师已变化，请刷新后再试。');
        const name=choices.find(([id])=>id===v.teacherId)[1];
        const heading=`${p.name} · ${sub(subject)}　${p.teacherName} → ${name}`;
        const fields=`<div class="soft"><b>${esc(heading)}</b>
          <p>${esc(p.teacherName)} 排至 ${plus(v.date,-1)}，已上 ${plan.completed} 节 · ${plan.minutes} 分钟保留。</p>
          <small>${v.date} 起由 ${esc(name)} 接手本科及未结任务，已取消课次、已完成课次和原汇报保持不变。</small></div>
          <h3>新阶段固定课 · ${plan.rules.length} 条</h3>
          ${plan.rules.map((w,i)=>`<div class="soft"><small>原 ${esc(w.teacherName)} · ${daysCN[w.weekday-1]} ${hh(w.start)}–${hh(w.end)}　新排课 ${w.first} 起${w.last==='9999-12-31'?'':'至 '+w.last}</small>
            <div class="stage-slot">${select('星期','weekday'+i,daysCN.map((n,j)=>[j+1,n]),w.weekday)}
            ${field('开始','start'+i,hh(w.start),'time')}${field('结束','end'+i,hh(w.end),'time')}</div></div>`).join('')}
          <h3>单次安排 · ${plan.lessons.length} 节</h3>
          ${plan.lessons.length?'<small>勾选后转给新老师，不勾选则保留原安排。日期和时间保持不变。</small>':''}
          ${plan.lessons.map((l,i)=>`<div class="soft"><b>${l.day}　${hh(l.start)}–${hh(l.end)}</b>
            <small>${l.seriesId?'固定课单次调整':labels[l.type]} · ${esc(l.teacherName)}${l.reported?' · ⚠ 已有汇报，转交后保留原汇报供查阅':''}</small>
            ${check('move','一并转给 '+esc(name),i,!l.reported)}</div>`).join('')}`;
        popup('预览并调整新阶段课表',fields,async (values,fd)=>{
          const selected=new Set(fd.getAll('move'));
          const slots=plan.rules.map((w,i)=>({templateId:w.templateId,weekday:+values['weekday'+i],start:min(values['start'+i]),end:min(values['end'+i])}));
          const choices=plan.lessons.map((l,i)=>({lessonKey:l.lessonKey,version:l.version,move:selected.has(String(i))}));
          const body={sid,subject,from,...v,slots,choices};
          const summary=await post('/manual/preview',{operation:'stage',...body});
          const lines=summary.slots.map(s=>`${daysCN[s.weekday-1]} ${hh(s.start)}–${hh(s.end)}${s.flags.length?' ⚠ '+flags(s.flags):''}${s.skipped.length?' 避让 '+s.skipped.join('、'):''}`);
          if(!confirm([heading,`${v.date} 起整科切换，已上 ${summary.completed} 节保留。`,...lines,
            `单次安排转交 ${summary.moved} 节，保留 ${summary.kept} 节。`,'原因：'+v.reason].join('\n')))return false;
          await post('/manual/stage',{...body,confirmToken:summary.confirmToken});
          view='fixed';fixedSid=sid;return '阶段换师已保存，生效日 '+v.date;
        },'确认阶段换师');
        return false;
      },'预览新阶段');
  }

  async function confirmFixed(form,path,payload,operation) {
    const preview=()=>post('/manual/preview',{...payload,operation});
    const box=form.querySelector('.fixed-warning');
    const reason=form.querySelector('[name=forceReason]')?.value.trim();
    if(reason){payload.force=true;payload.forceReason=reason;}
    const res=await preview();
    const summary=res.lessons.map(l=>`${l.teacherName?l.teacherName+' · ':''}${l.weekday?daysCN[l.weekday-1]+' · ':''}${l.from||l.day}${l.to?' 至 '+l.to:''}${l.conflicts.length?' ⚠ '+flags(l.conflicts):''}`).join('\n');
    const skipped=res.lessons.flatMap(l=>l.collisions??[]);
    if(res.conflict&&!reason){
      box.innerHTML=`<div class="manual-warning copy">⚠ ${operation==='template'||operation==='revise'?'固定课冲突可能每周发生。':''}\n${esc(summary)}
      ${field('特殊安排原因（必填）','forceReason','','text','required maxlength="500"')}</div>`;
      box.querySelector('input').focus();return false;
    }
    const h=res.handover;
    const original=templates.find(w=>w.templateId===payload.templateId);
    const detail=original?describe(original):form.elements.pair.selectedOptions[0].textContent;
    const target=operation==='stop'?'':(res.lessons[0]?.teacherName?'':form.elements.teacherId.selectedOptions[0].textContent+' · ')+hh(payload.start)+'–'+hh(payload.end);
    const alert=[operation==='template'?'确认建立固定课表？':operation==='stop'?'确认长期停课？':
      '确认修改固定课表？',detail,target,summary,
      skipped.length?`已有手工课重叠：${skipped.join('、')}。保留原课，跳过这些固定课次。`:'',
      h?.effectiveWeek?`预约 ${h.effectiveWeek} 起换师，另含 ${h.series} 个系列。届时再交接未开始课次与未结事项。`:h?`责任老师交接涉及另 ${h.series} 个固定系列、${h.lessons} 节课、${h.moved} 项任务。`:'',
      res.conflict?'强制保存原因：'+reason:''].filter(Boolean).join('\n');
    if(!confirm(alert+(operation==='template'?'':'\n单独调整、已完成和已取消的课次保留。')+warning(res)))return false;
    await post(path,{...payload,confirmToken:res.confirmToken});
    view='fixed';
    focusDay='';
    return '已保存，课表和课时已更新';
  }
  function fixedForm(rule=null){
    const copy=rule&&noSlot(rule),w=copy?null:rule;
    const pairs=data.pairs.filter(p=>p.owners===1&&(!rule||p.sid===rule.sid&&p.subject===rule.subject));
    if(!pairs.length)return popup('先匹配任课老师',empty('请先在师生匹配中核实唯一责任老师。'));
    const current=week(today);
    const date=w&&(w.effectiveTo&&w.effectiveTo<today||w.cutWeek>current||w.pendingWeek?w.cutWeek:current);
    const settings=`
      ${!w?select('学员 · 个人选科','pair',pairs.map((p,i)=>[i,p.name+' · '+sub(p.subject)]),0):`<div class="soft"><b>${courseTitle(w)}</b><small>${daysCN[w.weekday-1]} · ${hh(w.start)}–${hh(w.end)} · ${ruleSpan(w)}</small></div>`}
      ${copy?'<div class="manual-warning">此版本没有生效周次。调整后将按所选日期新增规则，现有规则保留。</div>':''}
      ${w?select('变动类型','kind',[['reschedule','调整时间'],['stop','从指定周起停课']])+
        field('从哪一周起（选该周任一天）','week',date,'date',`required min="${w.cutWeek}" ${w.nextCut?'max="'+plus(w.nextCut,-1)+'"':''}`):''}
      <div id="weekly-fields" class="stack">
        ${select('责任老师','teacherId',teachers(pairs[0]),w?.teacherId??pairs[0].teacherId)}
        ${!w?`<div><b>每周上课日 · 可多选</b><div class="weekly-pick">${daysCN.map((d,i)=>check('weekdays',d,i+1,rule?.weekday===i+1)).join('')}</div></div>`:
        select('每周上课日','weekday',daysCN.map((v,i)=>[i+1,v]),w.weekday)}
        <div class="duo">${field('开始时间','start',hh(rule?.start??510),'time')}${field('结束时间','end',hh(rule?.end??630),'time')}</div>
        ${durationBox()}
        <div class="duo">${w?'':field('生效起始日','effectiveFrom',from>today?from:today,'date')}${field('生效结束日（选填）','effectiveTo',w?.effectiveTo??'','date',w?.nextCut?'max="'+plus(w.nextCut,-1)+'"':'')}</div>
        ${field('课程备注（选填）','note',rule?.note??'','text','maxlength="500"')}
      </div>
      <div class="soft" id="weekly-impact"></div>
      ${w?field('变更原因（停课必填）','reason','','text','maxlength="500"'):''}
      <div class="fixed-warning"></div>`;
    popup(rule?'调整固定课表':'新增固定课',settings,async (v,fd,form)=>{
      const p=pairs[Number(v.pair||0)],stop=v.kind==='stop';
      if(stop&&!v.reason.trim())throw Error('请填写停课原因。');
      const op=!w?'template':stop?'stop':'revise';
      const path='/manual/templates'+(w?'/'+w.seriesId+'/'+op:'');
      const input=w?{seriesId:w.seriesId,version:w.version,templateId:w.templateId,week:v.week,reason:v.reason.trim()||'调整固定课表'}:
        {sid:p.sid,subject:p.subject,weekdays:fd.getAll('weekdays').map(Number),effectiveFrom:v.effectiveFrom};
      if(!stop)Object.assign(input,{teacherId:w?.teacherId??p.teacherId,
        start:min(v.start),end:min(v.end),note:v.note,effectiveTo:v.effectiveTo||null,...(w?{weekday:Number(v.weekday)}:{})});
      return confirmFixed(form,path,input,op);
    },'核对并保存');
    const f=modal.querySelector('form');
    function refresh(event){
      if(event?.target?.name==='forceReason')return;
      f.querySelector('.fixed-warning').innerHTML='';
      const stop=f.elements.kind?.value==='stop';
      const p=pairs[Number(f.elements.pair?.value||0)];
      const selectTeacher=f.elements.teacherId;
      const upcoming=!w&&p.upcoming&&f.elements.effectiveFrom.value>=p.upcoming.day;
      selectTeacher.innerHTML=options(teachers(p),w?.teacherId??(upcoming?p.upcoming.tid:p.teacherId));
      const fields=f.querySelector('#weekly-fields');
      fields.style.display=stop?'none':'';
      fields.querySelectorAll('input,select').forEach(i=>i.disabled=stop);
      selectTeacher.disabled=true;
      if(w)f.elements.reason.required=stop;
      const n=w?1:f.querySelectorAll('[name=weekdays]:checked').length;
      const delta=min(f.elements.end.value)-min(f.elements.start.value);
      f.querySelector('#weekly-impact').textContent=stop?'从所选周起停止本规则，单次记录保留。':
        `每周 ${n} 节 · 每节 ${delta>0?delta:'—'} 分钟`+(w?' · 单次变动与已完成课次保留':'');
    }
    f.oninput=refresh;
    bindTimes(f,refresh);
    refresh();
  }

  function stats() {
    const total=(title,v)=>`<div><span>${title}</span><strong>${v.lessons} <em>节</em></strong><span>${v.minutes} 分钟 · ${hours(v.minutes)}</span></div>`;
    return `<section class="hours-balance ${data.consistent?'':'difference'}">
      ${total('老师口径合计',data.teacher)}<i>⇄</i>${total('学生口径合计',data.student)}
      <div><span>课时差值</span><strong>${data.delta.minutes} <em>分钟</em></strong><span>相差 ${data.delta.lessons} 节 · 已取消 ${data.teacher.cancelled} 节</span></div>
      <div class="verdict"><b>${data.consistent?'✓ 一致':'⚠ 存在差异'}</b>
      ${data.differences.length?action('diff',`查看 ${data.differences.length} 节异常`):'<span>每节课独立核对</span>'}</div></section>`;
  }
  function totals(side) {
    const teacher=side==='teachers';
    const rows=data[side];
    const title=teacher?'老师课时':'学生课时';
    return panel(title+` <small>${teacher?'按老师、科目汇总':'按学员、科目汇总'}</small>`,
      rows.length?`<div class="hours-table"><div class="hours-row hours-head"><span>${teacher?'老师':'学员'} / 科目</span><span>有效</span><span>时长</span><span>已取消</span></div>
      ${rows.map(r=>`<details open><summary class="hours-row"><strong>⌄ ${esc(r.name)} · ${sub(r.subject)}</strong><b>${r.lessons} 节</b>
        <span>${r.minutes} 分<small>${hours(r.minutes)}</small></span><span>${r.cancelled} 节</span></summary>
        <div class="breakdown">${r.children.map(s=>`<div class="hours-row"><span>${esc(s.name)}</span><span>${s.lessons} 节</span><span>${s.minutes} 分</span><span>${s.cancelled} 节</span></div>`).join('')}</div></details>`).join('')}
      </div>`:empty('所选时段暂无课次'));
  }
  function strip(){
    if(plus(from,6)!==to)return '';
    return `<div class="hours-days">${Array.from({length:7},(_,i)=>{
      const day=plus(from,i),all=data.lessons.filter(l=>l.day===day);
      const rows=all.filter(l=>l.counted);
      return action('focus',`<span>${dayName(day)}${day===today?' · 今':''}</span><b>${day.slice(5).replace('-','/')}</b>
        <span>${rows.length} 节</span>`,day,(focusDay===day?'active ':'')+(day===today?'is-today ':'')+
        (all.some(l=>l.problems.length)?'has-alert':''));
    }).join('')}</div>`;
  }
  const courseTitle=l=>`${esc(l.studentName)} · ${sub(l.subject)} · ${esc(l.teacherName)}`;
  function row(l){
    const canceled=l.status==='cancelled';
    const recurring=!!l.seriesId;
    return `<article class="hours-line ${canceled?'cancelled':''}">
      <div><small>${l.day} ${dayName(l.day)}</small><b>${hh(l.start)}–${hh(l.end)}</b><small>${l.minutes} 分钟 · ${hours(l.minutes)}</small></div>
      <div><b>${courseTitle(l)}</b><div class="row"><span class="tag ${canceled?'gray':l.status==='completed'?'good':''}">${labels[l.status]}</span>
      ${recurring||l.source==='substitute'?`<span class="tag ${l.source==='fixed'?'good':l.source==='stopped'?'gray':'amber'}">${labels[l.source]}</span>`:''}${l.type==='regular'?'':`<span class="tag amber">${labels[l.type]}</span>`}${l.forced.length?'<span class="tag red">强制保存</span>':''}</div>
      ${recurring&&l.source!=='fixed'?`<small>原课 ${l.originDay} · ${hh(l.originalStart)}–${hh(l.originalEnd)} · ${esc(l.originalTeacher)}</small>`:''}${l.note?`<small>${esc(l.note)}</small>`:''}${l.reason?`<small>${labels[l.action]||'原因'} · ${esc(l.reason)}</small>`:''}
      ${l.forceReason?`<small>冲突说明 · ${esc(l.forceReason)}</small>`:''}
      ${l.problems.length?`<div class="alert-text">⚠ ${esc(flags(l.problems))}</div>`:''}</div>
      <div class="actions">${l.status==='scheduled'?action('complete','确认已上',l.lessonKey):''}
      ${!canceled?action(recurring?'adjust':'edit','调整时间/老师',l.lessonKey)+(l.status==='completed'?action('reopen','撤回已上',l.lessonKey):action('cancel','取消',l.lessonKey)):''}
      ${l.status==='completed'?'':action('void-lesson','删除误录课次',l.lessonKey,'void-btn')}${action('history','变动',l.lessonKey)}</div>
      </article>`;
  }
  function table(){
    const moved=(data.movedOut||[]).filter(l=>!focusDay||focusDay===l.originDay);
    const filtered=data.lessons.filter(l=>(!focusDay||l.day===focusDay)&&(mode==='all'||l.status!=='scheduled'));
    return `${strip()}<div class="between"><b>${focusDay||'范围内全部日期'} · ${filtered.length} 条记录</b>
      ${focusDay?action('focus','显示全部日期'):''}</div>
      ${moved.map(l=>`<div class="line soft"><span class="grow">${esc(l.studentName)} · ${sub(l.subject)} · ${l.originDay} 已调到 ${l.day}，按实际日期计时</span>${action('history','查看变动',l.lessonKey)}</div>`).join('')}
      ${filtered.map(row).join('')||(!moved.length?empty('暂无课次，可新增固定课或临时加课。'):'')}`;
  }
  function matching(){
    return `<p class="sub">只展示已启用学员的个人选科。换师将同时交接后续课次与未结任务。</p>
      ${matchSid?'<a href="/target-plan">返回总规划师</a> '+action('all-pairs','显示全部学员'):''}
      <div class="hours-matches">${data.pairs.map((p,i)=>matchSid&&p.sid!==matchSid?'':`<div class="line"><div class="grow"><b>${esc(p.name)} · ${sub(p.subject)}</b>
        <small>${p.owners===1?esc(p.teacherName):p.owners>1?'同科多师，请先核实':'尚未匹配'}</small>${p.upcoming?`<small>${p.upcoming.day} 起 · ${esc(p.upcoming.name)} 接手</small>`:''}</div>
        ${p.upcoming?'<span class="tag amber">已预约换师</span>':p.owners>1?'<span class="tag red">待核实</span>':`<div class="actions">${p.teacherId?action('stage','阶段换老师',i,'primary'):''}${action('assign',p.teacherId?'立即交接':'匹配老师',i,p.teacherId?'':'primary')}</div>`}</div>`).join('')||empty('暂无已启用且已选科的学员')}</div>`;
  }
  let pendingRows=[],expanded='',rangeDay;
  const ref=l=>({lessonKey:l.lessonKey,version:l.version,...(l.seriesId?{templateId:l.templateId}:{})});
  async function reminder(){
    const result=await get('/manual/pending');
    pendingRows=result.rows;
    today=result.day;
    const now=pendingRows.filter(l=>l.day===today),past=pendingRows.filter(l=>l.day<today);
    const group=(rows,key,label)=>rows.length?`<div class="pending-group">
      <div class="between">${action('toggle',label+'：'+rows.length+' 节 '+(expanded===key?'▴':'▾'),key,'pending-toggle')}
        ${key==='today'?action('all','一键确认今日全部已上','','primary'):''}</div>
      ${expanded===key?rows.map(l=>`<div class="line"><div class="grow"><b>${l.day}　${hh(l.start)}–${hh(l.end)}</b><small>${courseTitle(l)}</small></div>
        <div class="actions">${action('complete','确认已上',l.lessonKey)}${action('quick','调整',l.lessonKey)}${action('cancel','取消（必填备注）',l.lessonKey)}</div></div>`).join(''):''}</div>`:'';
    return `<section class="pending-box ${pendingRows.length?'':'cleared'}">
      ${group(now,'today','今日待确认课表')||'<b>✓ 今日课表已全部确认</b>'}
      ${group(past,'past','历史待确认')}</section>`;
  }
  async function render(day){
    if(rangeDay&&day!==rangeDay&&period!=='custom')from=null;
    rangeDay=day;
    today=day;
    if(!from)range(period);
    const [ledger,rules,notice]=await Promise.all([get('/manual'+query({from,to,mode})),get('/manual/templates'),reminder()]);
    data=ledger;templates=rules;
    return `<div class="stack manual">${notice}<section class="panel">
      <div class="between"><h2>课表与课时</h2><div class="actions">${action('add','＋ 新增正课','regular','primary')}${action('add','临时加课','extra')}${action('add','补课','makeup')}</div></div>
      <div class="between">${tabs('period',[['day','今日'],['week','本周'],['last','上周'],['next','下周'],['month','本月'],['custom','自定义']],period)}
      ${tabs('mode',[['all','全部已排有效课'],['completed','仅已上课']],mode)}</div>
      <div class="between"><b>${from} 至 ${to}</b><small>北京时间 · 1 次课记 1 节 · 60 分钟为 1 小时 · 固定课合并本次变动后计时</small></div>
      ${stats()}
      ${!data.consistent?'<div class="manual-warning">核对异常含冲突或归属问题。强制排入仍计时，已取消单列。</div>':''}
      </section>
      <section class="panel"><div class="between">
      ${tabs('view',[['list','课表明细'],['fixed','固定课表'],['hours','双向课时'],['match','师生匹配']],view)}
      <div class="actions">${action('history','时段变动记录')}${action('weekly','本周批量加课')}</div></div>
      ${view==='fixed'?fixedPage():view==='match'?matching():view==='hours'?`<div class="hours-columns">${totals('teachers')}${totals('students')}</div>`:table()}
      </section></div>`;
  }
  function teachers(p){
    return data.teacherOptions.filter(t=>!t.subjects.length||t.subjects.includes(p.subject)).map(t=>[t.id,t.name]);
  }
  function matchForm(i){
    const p=data.pairs[i];
    const list=teachers(p).filter(([id])=>id!==p.teacherId);
    if(!list.length)return popup('师生匹配',empty('没有其他可任教该科目的有效老师。'));
    popup(p.teacherId?'更换任课老师':'匹配任课老师',
      `<div class="soft"><b>${esc(p.name)} · ${sub(p.subject)}</b><small>当前老师　${esc(p.teacherName??'未匹配')}</small></div>`+
      select('选择任课老师','teacherId',[['','请选择'],...list])+
      (p.teacherId?field('换师原因','reason','','text','required maxlength="500"'):''),
      async values=>{
        const input={sid:p.sid,subject:p.subject,from:p.teacherId,teacherId:values.teacherId,reason:values.reason||''};
        const preview=await post('/manual/preview',{operation:'assign',...input});
        const name=list.find(([id])=>id===values.teacherId)[1];
        if(!confirm(`确认由${name}负责${p.name}的${sub(p.subject)}？`+
          (p.teacherId?`\n交接 ${preview.lessons} 节后续课及 ${preview.moved} 个未结任务，保留历史。`:'')))return false;
        await post('/manual/assignments',{...input,confirmToken:preview.confirmToken});
        return '任课关系已保存';
      },'核对并确认');
  }
  function editForm(old,type,weekly){
    const pairs=data.pairs.filter(p=>p.owners===1&&(!old||p.sid===old.sid&&p.subject===old.subject));
    if(!pairs.length)return popup('先匹配任课老师',empty('当前没有可用的唯一任课关系，请先到师生匹配处理。'));
    const date=old?.day??(weekly?week(focusDay||from):focusDay||(today>=from&&today<=to?today:from));
    const idx=Math.max(0,pairs.findIndex(p=>p.sid===selectedSid));
    const title=old?'调整时间 / 老师':weekly?'按周填写':type==='regular'?'新增正课':labels[type];
    const fields=`<div class="duo">${select('学员 · 个人选科','pair',pairs.map((p,i)=>[String(i),p.name+' · '+sub(p.subject)]),idx)}
      ${select(old?'本次授课老师':'责任老师','teacherId',teachers(pairs[idx]),pairs[idx].teacherId)}</div>
      <div class="duo">${field(weekly?'所在周（任一天）':'上课日期','day',date,'date')}${select('课程类型','type',['regular','extra','makeup'].map(k=>[k,labels[k]]),old?.type??type)}</div>
      ${weekly?'<div class="manual-week"></div>':''}
      <div class="duo">${field('开始时间','start',old?hh(old.start):'08:30','time')}${field('结束时间','end',old?hh(old.end):'10:30','time')}</div>
      ${old?durationBox()+'<small>仅调整本次，代课计给实际授课老师，长期任课关系不变。</small>':''}
      <div class="soft" id="hours-preview"></div>
      <small>可排 08:30–12:30、14:00–18:30、19:30–20:30。冲突时须填写原因并二次确认。</small>
      ${field('课次备注（选填）','note',old?.note??'','text','maxlength="500"')}
      ${old?.status==='completed'?field('更正原因（必填）','reason','','text','required maxlength="500"'):old?field('变动原因（选填）','reason','','text','maxlength="500"'):check('completed','登记为已完成（限已结束课次）')}
      <div id="conflict-box"></div>`;
    popup(title,fields,async(v,fd,f)=>{
      const p=pairs[Number(v.pair)],teacherId=old?f.elements.teacherId.value:p.teacherId;
      const dates=weekly?fd.getAll('days'):[v.day];
      if(old?.status==='completed'&&!v.reason.trim())throw Error('请填写已上课次更正原因。');
      if(!dates.length)throw Error('请至少选择一个上课日期。');
      const payload={teacherId,start:min(v.start),end:min(v.end),note:v.note,
        ...(old?{...ref(old),reason:v.reason.trim()||'调整单次课',day:v.day}:{sid:p.sid,subject:p.subject,dates,completed:!!v.completed})};
      if(!old?.seriesId)Object.assign(payload,{type:v.type,...(old?{substitute:true}:{})});
      const operation=old?.seriesId?'adjust':old?'edit':'create';
      let preview=await post('/manual/preview',{operation,...payload});
      if(preview.conflict){
        const box=f.querySelector('#conflict-box');
        const details=preview.lessons.filter(d=>d.conflicts.length).map(d=>d.day+' · '+flags(d.conflicts)).join('\n');
        if(!v.forceReason?.trim()){
          box.innerHTML=`<div class="manual-warning copy">⚠ ${esc(details)}\n${field('强制保存原因','forceReason','','text','required maxlength="500"')}</div>`;
          f.querySelector('[name=forceReason]').focus();
          return false;
        }
        payload.force=true;payload.forceReason=v.forceReason;
        preview=await post('/manual/preview',{operation,...payload});
        if(!confirm('确定强制保存以下冲突课次？\n'+details+'\n原因：'+v.forceReason))return false;
      }
      if(old&&!confirm(`确认只调整这一节？\n${describe(old)}\n调整为 ${v.day} ${v.start}–${v.end} · ${f.elements.teacherId.selectedOptions[0].textContent}${warning(preview)}`))return false;
      if(!old&&preview.lessons.some(l=>l.stageTeacher)&&!confirm('按已预约的阶段换师安排授课：\n'+preview.lessons.map(l=>l.day+' · '+(l.stageTeacher||p.teacherName)).join('\n')))return false;
      if(weekly&&!confirm(`确认新增 ${dates.length} 节课，共 ${preview.minutes} 分钟？`))return false;
      const path=old?.seriesId?'/manual/occurrences/'+enc(old.lessonKey)+'/adjust':'/manual/lessons'+(old?'/'+enc(old.lessonKey):'');
      await post(path,{...payload,confirmToken:preview.confirmToken},operation==='edit'?'PATCH':'POST');
      selectedSid=p.sid;
      if(from&&(dates[0]<from||dates[0]>to)){from=week(dates[0]);to=plus(from,6);period='custom';}
      focusDay='';view='list';mode='all';
      return old?'课次已修改，变动已留痕':`已记录 ${dates.length} 节课`;
    },old?'核对修改':'核对并保存');
    const f=modal.querySelector('form');
    const teacher=f.elements.teacherId;
    function updateTeacher(){
      const p=pairs[Number(f.elements.pair.value)];
      const choices=teachers(p);
      const upcoming=!old&&p.upcoming&&f.elements.day.value>=p.upcoming.day;
      if(old&&!choices.some(([id])=>id===old.teacherId))choices.push([old.teacherId,old.teacherName+'（原授课）']);
      teacher.innerHTML=options(choices,old?.teacherId??(upcoming?p.upcoming.tid:p.teacherId));
      teacher.disabled=!old;
    }
    function days(){
      if(!weekly||!f.elements.day.value)return;
      const first=week(f.elements.day.value);
      f.querySelector('.manual-week').innerHTML=Array.from({length:7},(_,i)=>{
        const day=plus(first,i);
        return check('days',dayName(day)+' '+day.slice(5),day,false);
      }).join('');
    }
    function duration(){
      const n=weekly?f.querySelectorAll('[name=days]:checked').length:1;
      const len=min(f.elements.end.value)-min(f.elements.start.value);
      f.querySelector('#hours-preview').textContent=len>0?`${n} 节 · 每节 ${len} 分钟 · 共 ${n*len} 分钟（${hours(n*len)}）`:'请填写同一天内有效的起止时间';
    }
    if(old?.seriesId)f.elements.type.disabled=true;
    bindTimes(f,duration);
    updateTeacher();days();duration();
    f.oninput=e=>{
      if(e.target.name!=='forceReason')f.querySelector('#conflict-box').innerHTML='';
      if(e.target.name==='pair'||!old&&e.target.name==='day')updateTeacher();
      if(e.target.name==='day')days();
      duration();
    };
  }
  async function audit(id){
    const entries=await get('/manual/history'+query(id?{lessonKey:id}:{from,to}));
    const desc=r=>`${r.weekday?daysCN[r.weekday-1]+' · ':''}${r.day} ${hh(r.start)}–${hh(r.end)} · ${labels[r.type]} · ${r.teacherName} · ${labels[r.status]}${r.note?' · '+r.note:''}`;
    popup(id?'课次变动记录':'时段变动记录',entries.map(r=>{
      const d=new Date((r.changedAt+28800)*1000).toISOString().slice(0,19).replace('T',' ');
      if(r.action==='report')return `<div class="soft between"><div><b>${esc(r.studentName)} · ${sub(r.subject)} · ${esc(r.actor)}</b>
        <small>${r.day} · 已提交课堂汇报</small></div>${btn('report','查看原汇报',r.lessonKey)}</div>`;
      return `<div class="soft"><div class="between"><b>${labels[r.action]} · ${esc(r.after.studentName)} · ${sub(r.after.subject)}</b>
        <small>第 ${r.version} 版</small></div>
        <small>${esc(r.actor)}　${d} 北京时间</small>
        ${r.before?`<p>原　${esc(desc(r.before))}</p>`:''}<p>现　${esc(desc(r.after))}</p>
        ${r.reason?`<p>原因　${esc(r.reason)}</p>`:''}
        ${r.after.forceReason?`<p class="alert-text">强制保存　${esc(r.after.forceReason)}</p>`:''}
        <small>${esc(r.lessonKey)}</small></div>`;
    }).join('')||empty('没有变动记录'));
  }
  async function act(a,k){
    const l=pendingRows.find(x=>x.lessonKey===k)??data?.lessons.find(x=>x.lessonKey===k);
    if(a==='period'){
      if(k==='custom')return popup('自定义日期范围',field('起始日期','from',from,'date')+field('结束日期','to',to,'date'),
        async b=>{if(b.from>b.to)throw Error('起始日期不能晚于结束日期。');from=b.from;to=b.to;period='custom';focusDay='';return '统计范围已更新';},'查看');
      range(k);
    }else if(a==='all-pairs')matchSid='';
    else if(a==='view')view=k;
    else if(a==='mode')mode=k;
    else if(a==='focus')focusDay=focusDay===k?'':k;
    else if(a==='template')return fixedForm();
    else if(a==='fixed-sid')fixedSid=k;
    else if(a==='template-edit')return fixedForm(templates.find(w=>w.templateId===k));
    else if(a==='void-rule')return remove(templates.find(w=>w.templateId===k),true);
    else if(a==='void-lesson')return remove(l,false);
    else if(a==='toggle')expanded=expanded===k?'':k;
    else if(a==='quick'||a==='adjust'){
      if(a==='quick'&&!data)data=await get('/manual'+query({from:l.day,to:l.day}));
      return editForm(l);
    }
    else if(a==='stage')return stageForm(data.pairs[Number(k)]);
    else if(a==='reopen')return reopenForm(l);
    else if(a==='assign')return matchForm(Number(k));
    else if(a==='history')return audit(k);
    else if(a==='add'||a==='weekly')return editForm(null,k||'regular',a==='weekly');
    else if(a==='edit')return editForm(l);
    else if(a==='diff')return popup('核对异常课次',data.differences.map(r=>`<div class="soft"><b>${courseTitle(r)}</b><p>${r.day}　${hh(r.start)}–${hh(r.end)}</p><p class="alert-text">${esc(flags(r.problems))}</p>${action('history','查看变动',r.lessonKey)}</div>`).join(''));
    else if(a==='all'){
      const body={day:today};
      const v=await post('/manual/preview',{operation:'completeToday',...body});
      if(!confirm(`确认 ${today} 待确认的 ${v.count} 节课全部已上？历史漏确认不变。`+(v.early?`\n⚠ 其中 ${v.early} 节尚未到计划结束时间，请核实已实际授课。`:'')))return;
      await post('/manual/completeToday',{...body,confirmToken:v.confirmToken});
      message('今日课表已全部确认');
    }else if(a==='complete'){
      const body={...ref(l),confirmDay:today};
      const v=await post('/manual/preview',{operation:l.seriesId?'finish':'complete',...body});
      if(!confirm('确认本节课已上？\n'+describe(l)+(v.early?'\n⚠ 尚未到计划结束时间，请核实已实际授课。':'')))return;
      await post('/manual/'+(l.seriesId?'occurrences/':'lessons/')+enc(k)+'/complete',{...body,confirmToken:v.confirmToken});
      message('已标记为完成');
    }else if(a==='cancel'){
      return popup('取消课次',`<div class="soft">${courseTitle(l)}<p>${l.day}　${hh(l.start)}–${hh(l.end)}</p></div>`+field('取消原因（必填）','reason','','text','required maxlength="500" placeholder="例如学生请假、节假日调休"'),async b=>{
        if(!b.reason.trim())throw Error('请填写取消原因，不能只填空格。');
        const body={...ref(l),reason:b.reason.trim()};
        const v=await post('/manual/preview',{...body,operation:l.seriesId?'pause':'cancel'});
        if(!confirm('确认取消该节课？保留记录，从有效课时中扣除。\n'+describe(l)+'\n原因：'+body.reason+warning(v)))return false;
        await post('/manual/'+(l.seriesId?'occurrences/':'lessons/')+enc(k)+'/cancel',{...body,confirmToken:v.confirmToken});
        return '已取消并记录原因';
      },'确认取消');
    }
    await load();
  }
  return {render,act,reminder};
}
