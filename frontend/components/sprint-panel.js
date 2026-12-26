import {project,defaultMode,takeScore} from './sprint-model.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const hours=m=>+(m/60).toFixed(1);
const band=a=>a.join('–');
const phaseTests=[
  '完成一次正式摸底，基础概念闭卷独立作答，记录真实错答和空题。',
  '主攻题位完成闭卷，按原课程正确率达到绿灯标准。看过答案不算通过。',
  '错题跨两日独立做对，至少两道不同同类变式全部通过，且无待核验。',
  '按正式时长完成两套整卷，两次实测都达到阶段下限，再核对失分。'
];
const request=async(sid,body)=>{
  const r=await fetch('/api/v1/cockpit/sprint?sid='+encodeURIComponent(sid),{cache:'no-store',credentials:'same-origin',
    ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
  const out=await r.json();
  if(!r.ok)throw Error(({STALE_VERSION:'规划或考试记录已变化，请刷新后再校准。',NO_MATH_COURSE:'当前学员没有数学课程。',INVALID_RANGE:'阶段起分不能高于止分。',INVALID_INPUT:'请核对输入数值和可用自习时间。',EXAM_ENDED:'高考日期已到，请先核对考试日。'})[out.error?.code]||'暂时无法读取或保存，请刷新后重试。');
  return out.data;
};
const units=(slots,key)=>new Set(slots.flatMap(s=>s.inventory?.[key]||[])).size;
const noun=s=>s.slotId+' '+s.topic+(s.number>=15&&s.skill&&s.skill!==s.topic?' · '+s.skill:'');
const ids=rows=>rows.map(s=>s.slotId).join('、')||'无';
function cards(label,score,rows,goal,d){
  const {picked,short}=takeScore(rows,goal);
  const omitted=d.slots.filter(s=>!picked.some(p=>p.slotId===s.slotId));
  return `<article><div>${label}</div><b>${score} <small>分</small></b>
    <p>${short?'题位分值还差 '+short+' 分':'优先 '+esc(ids(picked))}</p>
    <details><summary>拿分与暂缓题位</summary>
      <p>主攻 ${esc(picked.map(s=>s.slotId+(s.take<s.points?'（需其中 '+s.take+' 分）':'')).join('、')||'无')}</p>
      <p>本档暂不计入 ${esc(ids(omitted))}</p>
      <p>按整题位累计，末项只表示还需的分数，不代表可按此数值判分。</p>
    </details></article>`;
}
function label(d){
  return d.real?'正式成绩 '+d.real.score+' 分 · '+d.real.source:'待摸底 · 暂按 0 分起算';
}
function field(key,name,value,min,max,hint='',step=1){
  return `<label>${name}<input type="number" name="${key}" min="${min}" max="${max}" step="${step}" value="${value??''}" ${key==='baseline'?'':'required'}><small>${esc(hint)}</small></label>`;
}
function mount(root,d){
  const opts=structuredClone(d.settings);
  const first=d.firstEnd;
  const rows=d.slots;
  root.innerHTML=`<div class="sp-title"><div><small>数学 · 19 题 / 150 分　估算参考</small><h2>${esc(d.name)}的冲刺规划</h2></div>
    <span data-base></span></div>
    <div class="sp-fields">
    ${field('baseline','摸底分 / 150',opts.baseline,0,150,'留空用正式成绩，无成绩按 0 分',0.1)}
    ${field('goal','目标分 / 150',opts.goal,0,150,d.basis.goal==null?'未设置时以 70 试算':'原目标 '+d.basis.goal+' 分',0.1)}
    ${field('rest','每周休息天数',opts.rest,0,7,'从周'+'一二三四五六日'[d.basis.restISO-1]+'起连续休息')}
    ${field('minutes','数学自习分钟 / 天',opts.minutes,0,d.net,d.basis.allocated==null?'未排时按参考预算分科':'今日原排 '+d.basis.allocated+' 分钟')}
    ${field('rate','每提 1 分预计分钟',opts.rate,1,1440,d.basis.rate?'按旧计划折算，可校准':'暂按 180 分钟，可校准',0.1)}
    </div>
    <p data-share></p><p class="sp-small">已学 ${d.academic.learned} 项 · 背诵绿灯 ${d.academic.greenCards} 组 · 基础训练绿灯 ${d.academic.greenDrills} 组、红灯 ${d.academic.redDrills} 组 · 原计划战略暂缓 ${d.academic.skipped??'未知'} 个知识点。知识点与卷面小问分开统计。</p>
    <div class="sp-scores"></div><div class="sp-ledger" role="status"></div>
    <details class="sp-formula"><summary>查看估算公式和假设</summary>
    <p>规划卷面按单选 8×5、多选 3×6、填空 3×5、解答 13＋15＋15＋17＋17 计分。27 个落点是教研规划模板，实际考卷可能调整。T1 默认必拿，T2 默认冲刺，T3 默认暂缓。第 19 题审核前不推荐。</p>
    <p>起算分取基线与已核验的卷面练习绿灯分中较大者，不叠加两份成绩。阅读、人工预估、非同题型练习均不加分。已学或原课程过关只能提示复习进度，不能替代卷面得分。</p>
    <p>${d.basis.rate?'旧计划需 '+d.basis.cost+' 分钟，扣 '+d.mock+' 分钟模考，除以原计划增分 '+d.basis.gain+' 分，约 '+d.basis.rate+' 分钟/分。':'原计划缺少可用的增分耗时，使用可调假设。'}旧计划起点不当作摸底成绩。用同一速度从零外推可能偏高或偏低。</p>
    <p>所需时间＝待提分数 × 每分分钟 ＋ ${d.mock} 分钟模考。有效时间＝未来数学正课＋各学习日自习，逐日按当天剩余空档截断。休息日扣自习，已排正课照计，考试日不计。正课与自习按等时估算。</p>
    <p>可提分＝（有效分钟－模考分钟）÷ 每分分钟。起算分加上可提分的 80% 作为保底，受必拿题池限制；90%–100% 作为冲刺区间，受必拿和冲刺题池限制，结果向下取整。比例是试算假设，不是保分承诺。阶段默认目标按基线到目标的 10%–20%、55%–75%、80%–95%、90%–100% 推进，末段上沿可到冲刺上限。老师端规划预期取当前阶段目标中点，正式预估单独保留。</p></details>
    <h3>四阶段得分靶点</h3><p class="sp-small">${d.today} 起算至考前一天 · 一轮截止 ${first}${d.inferred?'（缺一轮日期，按考前 46 天暂估）':''} · 高考 ${d.exam}。前 14 天打基础，最后 21 天限时训练，时间紧时按剩余天数缩短。</p>
    <div class="sp-phases">${[0,1,2,3].map(i=>`<article data-phase="${i}"><div data-phase-head></div>
      <div class="sp-range"><label>目标下限<input type="number" min="0" max="150" step="1" data-min required></label>
      <label>目标上限<input type="number" min="0" max="150" step="1" data-max required></label>
      <button type="button" data-reset="${i}">自动</button></div><div data-phase-work></div>
      <p class="sp-test">过关 · ${phaseTests[i]}</p></article>`).join('')}</div>
    <h3>逐题校准</h3><p data-pool></p>
    <p class="sp-small">1–14 题按模块匹配，15–18 题按小问技能匹配。下列是复习范围，不能预知真卷考点。</p>
    <p class="sp-small">缺同题型：${esc(ids(rows.filter(s=>!s.inventory?.same)))}。仅 1 道：${esc(ids(rows.filter(s=>s.inventory?.same===1)))}。缺基础题：${esc(ids(rows.filter(s=>!s.inventory?.drills.length)))}。</p>
    <p class="sp-small">库存按现有知识范围匹配，跨题位共用的卡题在每阶段去重。没有同题型时请补题或安排线下训练。备注只补充教学说明，不参与判分。</p>
    <details class="sp-positions"><summary>展开 27 个落点，调整必拿、冲刺或战略暂缓</summary>
    ${rows.map(s=>`<div class="sp-slot"><div><b>${esc(noun(s))}</b> · ${s.points} 分 · T${s.tier}
      <small>${s.inventory?('范围 '+s.inventory.nodes+' 个节点 · '+s.inventory.cards.length+' 卡 · '+s.inventory.drills.length+' 基础题 · 同题型 '+s.inventory.same+' 道'):'暂无已审核映射'}</small></div>
      ${s.number===19?'<span>未审核 · 不推荐</span>':`<select aria-label="${esc(s.slotId)} 题位安排" data-mode="${esc(s.slotId)}">${[['must','必拿'],['push','冲刺'],['skip','战略暂缓']].map(([k,t])=>`<option value="${k}" ${(opts.modes[s.slotId]||defaultMode(s,opts))===k?'selected':''}>${t}</option>`).join('')}</select><input maxlength="70" data-note="${esc(s.slotId)}" aria-label="${esc(s.slotId)} 教研校准" value="${esc(opts.notes[s.slotId]||'')}" placeholder="补充模块或题源（选填）">`}</div>`).join('')}</details>
    <div class="sp-save"><button type="button" data-save>保存并同步到老师端</button><span role="status" data-msg></span></div>`;
  const find=q=>root.querySelector(q),input=k=>find('[name="'+k+'"]');
  input('baseline').placeholder=d.real?.score??0;
  let saving=false,model;
  const msg=find('[data-msg]');
  function calc(dirty=true){
    if(dirty)msg.textContent='试算中，尚未保存';
    for(const k of ['goal','minutes','rest','baseline','rate'])opts[k]=input(k).value===''&&k==='baseline'?null:input(k).valueAsNumber;
    const invalid=['baseline','goal','minutes','rate','rest'].find(k=>!input(k).validity.valid);
    const save=find('[data-save]');
    save.disabled=saving||!!invalid;
    if(invalid){
      find('.sp-ledger').className='sp-ledger sp-red';
      find('.sp-ledger').textContent=invalid==='minutes'?'数学自习不能超出全天净自习 '+d.net+' 分钟。':'请检查数字范围，再重新测算。';
      return;
    }
    const m=model=project(d,opts),{groups:g}=m;
    find('[data-base]').textContent=opts.baseline==null?label(d):'人工校准 '+m.baseline+' 分 · '+(d.real?'原实测 '+d.real.score:'暂无正式摸底');
    find('[data-share]').textContent='全天净自习 '+d.net+' 分钟 · 数学占 '+(d.net?Math.round(1000*opts.minutes/d.net)/10:0)+'% · 每周 '+opts.minutes*(7-opts.rest)+' 分钟 · 剩余数学正课 '+hours(m.lessons)+' 小时';
    find('.sp-scores').innerHTML=cards('保底参考',m.floor,g.must,m.floor,d)+cards('目标',m.target,g.pool,m.target,d)+cards('冲刺上限',m.low+'–'+m.high,g.pool,m.high,d);
    for(const el of root.querySelectorAll('[data-mode]')){
      if(!opts.modes[el.dataset.mode])el.value=defaultMode(rows.find(s=>s.slotId===el.dataset.mode),opts);
    }
    const diff=m.available-m.needed;
    const ledger=find('.sp-ledger');
    const scarce=g.pool.filter(s=>!s.inventory?.same);
    ledger.className='sp-ledger '+(diff<0||m.cap<m.target?'sp-red':m.low<m.target||scarce.length?'sp-yellow':'sp-green');
    ledger.innerHTML=`<b>${m.cap<m.target?'题位池不足 · ':''}${diff<0?'时间不足，还差 '+hours(-diff)+' 小时':m.low<m.target?'余量偏紧':'时间可覆盖'} </b>
      <p>目标需 ${hours(m.needed)} 小时 · 剩余 ${hours(m.available)} 小时（${m.studyDays} 个自习日共 ${hours(m.solo)} 小时 ＋ 正课 ${hours(m.lessons)} 小时）。</p>
      ${scarce.length?'<p>同题型待补 '+esc(ids(scarce))+'，当前只计入规划题位。</p>':''}
      ${diff<0||m.low<m.target||m.cap<m.target?`<button type="button" data-add>增加数学周时长</button> <button type="button" data-cut>按可达上限下调目标</button>`:''}`;
    find('[data-pool]').textContent='必拿 '+m.stable+' 分 · 冲刺 '+(m.cap-m.stable)+' 分 · 暂缓 '+(150-m.cap)+' 分。';
    for(const [i,p] of m.phases.entries()){
      const box=find('[data-phase="'+i+'"]');
      box.classList.toggle('sp-active',i===m.active);
      box.querySelector('[data-phase-head]').innerHTML=`<small>0${i+1}　${p.days?p.from+' 至 '+p.until+' · '+p.days+' 天':'当前日历无可用天数'}${i===m.active?' · 当前阶段':''}</small><h4>${p.title}</h4>`;
      const a=box.querySelector('[data-min]'),b=box.querySelector('[data-max]');
      if(!opts.ranges[i]){a.value=p.auto[0];b.value=p.auto[1];}
      if(!a.validity.valid||!b.validity.valid||a.valueAsNumber>b.valueAsNumber)save.disabled=true;
      const cardCount=units(p.focus,'cards'),drills=units(p.focus,'drills');
      const gap=p.hours-p.required;
      const timeText='本段'+(gap<0?'缺':'余')+' '+Math.abs(gap).toFixed(1)+' 小时（按当前可分配时长）';
      box.querySelector('[data-phase-work]').innerHTML=`<p>${opts.ranges[i]?'人工校准':'自动测算'} · ${timeText}${p.range[1]>m.high?' · <em>高于预计上限</em>':''}</p>
        <small>可用 ${p.hours.toFixed(1)} 小时，按阶段目标增量分摊总账需 ${p.required.toFixed(1)} 小时。各段余缺相抵即整体时间差。</small>
        ${i===3?'<p>主攻整卷限时模考与回生错题复测。核对得分与时间分配，不追加新练量。</p>':`<p>主攻 ${esc(ids(p.focus))}</p><p>${esc([...new Set(p.focus.map(x=>x.topic))].join('、'))}</p>
        <small>模块库存 ${cardCount} 张 / ${drills} 题 · 已读 ${units(p.focus,'readCards')} 张 / ${units(p.focus,'readDrills')} 题</small>
        <small>建议新练 ${Math.min(cardCount-units(p.focus,'readCards'),p.focus.length*3)} 张 / ${Math.min(drills-units(p.focus,'readDrills'),p.focus.length*7)} 题（每落点最多 3 张、7 题）</small>`}`;
    }
    if(save.disabled&&!saving)msg.textContent='请核对阶段分数，目标下限不能超过上限。';
  }
  root.oninput=e=>{
    const el=e.target;
    if(el.dataset.mode)opts.modes[el.dataset.mode]=el.value;
    if(el.dataset.note)opts.notes[el.dataset.note]=el.value.trim();
    const box=el.closest('[data-phase]');
    if(box)opts.ranges[+box.dataset.phase]=[box.querySelector('[data-min]').valueAsNumber,box.querySelector('[data-max]').valueAsNumber];
    calc();
  };
  root.onclick=async e=>{
    const b=e.target.closest('button');if(!b||saving)return;
    if(b.hasAttribute('data-reset')){opts.ranges[+b.dataset.reset]=null;calc();}
    if(b.hasAttribute('data-add')){
      if(model.cap<model.target||!model.studyDays){msg.textContent='请先增加可拿分题位或减少休息天数。';return;}
      let n=opts.minutes;
      while(n<d.net){n++;const v=project(d,{...opts,minutes:n});if(v.needed<=v.available&&(model.needed>model.available||v.low>=v.target))break;}
      input('minutes').value=n;calc();
      if(n===d.net&&model.needed>model.available)msg.textContent='已到每日上限，仍需调整休息天数或目标。';
    }
    if(b.hasAttribute('data-cut')){input('goal').value=Math.min(model.high,opts.goal);calc();}
    if(!b.hasAttribute('data-save')||b.disabled)return;
    saving=true;b.disabled=true;
    const controls=[...root.querySelectorAll('input,select')];controls.forEach(el=>el.disabled=true);
    try{
      const r=await request(root.dataset.sid,{today:d.today,version:d.version,settings:opts});
      d.version=r.version;
      msg.textContent='已保存 · 老师端和今日推荐已同步';
      location.reload();
    }catch(err){msg.textContent=err.message;}
    finally{saving=false;controls.forEach(el=>el.disabled=false);b.disabled=false;}
  };
  for(const [i,v] of opts.ranges.entries())if(v){
    find('[data-phase="'+i+'"] [data-min]').value=v[0];find('[data-phase="'+i+'"] [data-max]').value=v[1];
  }
  calc(false);
  msg.textContent=d.version?'使用已保存的规划，修改后请保存。':'当前是草稿，保存前不影响推荐。';
}
const root=document.querySelector('#sprintRoot');
if(root)request(root.dataset.sid).then(d=>mount(root,d)).catch(e=>root.textContent=e.message);

export function teacherTrial(host,sid){
  host.innerHTML='<details><summary>数学单科试算 · 手动填入摸底分</summary><div></div></details>';
  const details=host.firstChild,box=details.querySelector('div');
  details.ontoggle=async()=>{
    if(!details.open||box.dataset.ready)return;
    box.textContent='正在读取…';
    try{
      const d=await request(sid);
      if(!host.isConnected)return;
      box.dataset.ready='1';
      box.innerHTML='<label>摸底分（临时试算）<input type="number" min="0" max="150" step="0.1"></label><p></p><small>试算不会写入正式成绩，持久校准请联系总规划师。</small>';
      const input=box.querySelector('input');
      input.placeholder=d.real?.score??0;input.value=d.settings.baseline??'';
      input.oninput=()=>{
        if(!input.validity.valid){box.querySelector('p').textContent='请输入 0–150 分。';return;}
        const m=project(d,{...d.settings,baseline:input.value===''?null:input.valueAsNumber});
        box.querySelector('p').textContent=(input.value===''?label(d):'试算 '+input.value+' 分')+' · 保底 '+m.floor+' / 目标 '+m.target+' / 冲刺 '+m.low+'–'+m.high+' · 每日 '+d.settings.minutes+' 分钟 · 本阶段 '+(m.active<0?'已结束':band(m.phases[m.active].range))+' 分';
      };
      input.oninput();
    }catch(e){box.textContent=e.message;}
  };
}
