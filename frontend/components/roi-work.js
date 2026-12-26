import {practice} from './target-actions.js';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const color={gray:'灰 · 未开始',red:'红 · 需练习',yellow:'黄 · 待巩固',green:'绿 · 已过关'};
const phase={copy:'仿写',skeleton:'看骨架',retest:'跨日复测',timed:'限时达标'};
const names={math:'数学',cn:'语文',en:'英语',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物'};
const causes=['盲区丢分','回生丢分','执行损耗','策略损耗'];
const delta=x=>x>0?'+'+x:String(x);
async function typeset(host){
 if(window.ClassroomKit?.typeset){window.ClassroomKit.typeset(host);return;}
 if(!host.textContent.includes('$'))return;
 const base='/public/vendor/katex-0.19.1/katex.min';
 if(!document.querySelector('link[href="'+base+'.css"]')){
  const css=document.createElement('link');css.rel='stylesheet';css.href=base+'.css';document.head.append(css);
 }
 const katex=await import(base+'.js').then(v=>v.default).catch(()=>null);if(!katex)return;
 for(const el of host.querySelectorAll('p,b')){
  if(el.childElementCount||!el.textContent.includes('$'))continue;
  const parts=el.textContent.split(/(\$\$[^$]+\$\$|\$[^$]+\$)/g);
  el.replaceChildren();
  parts.forEach((part,i)=>{
    if(i%2===0){el.append(part);return;}
    const n=part.startsWith('$$')?2:1,span=document.createElement('span');
    katex.render(part.slice(n,-n),span,{trust:false,strict:'ignore',throwOnError:false,maxSize:15,maxExpand:500});
    el.append(span);
  });
 }
}
const box=(heads,rows)=>'<div style="overflow-x:auto;max-width:100%"><table border="1" style="border-collapse:collapse;width:100%;min-width:540px"><thead><tr>'+heads.map(x=>'<th>'+esc(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(cell=>'<td style="white-space:normal;overflow-wrap:anywhere;padding:6px">'+cell+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const button=(action,text,key='',focus='')=>`<button type="button" data-roi="${action}" data-item="${esc(key)}" data-focus="${esc(focus)}">${esc(text)}</button>`;
const itemLabel=t=>esc(t.slot?(t.other?'仅同模块 · ':'')+t.slot+' '+(t.topic||'')+' · '+t.points+' 分'+(t.other?'（不计卷面）':''):'原课程复测 · 未核准题位，不计卷面');
const progress=d=>`<p>本周 · 稳拿 ${d.metrics.stable} 分 / 目标 ${d.metrics.goal} 分 · 新增绿灯 ${d.metrics.newGreen} 个　今日已完成 ${d.completed}/${d.items.length} 项</p><progress max="${Math.max(1,d.items.length)}" value="${d.completed}" aria-label="完成项数"></progress>
 <details><summary>四步过关灯 · 查看各题位进度</summary>
 <p>题位练习读取真实作答。过关需要原题跨日独立做对两次、至少两道独立变式通过及限时达标。考点灯盘和正式卷面成绩仍按各自的核验规则记录。</p>
 ${box(['题位','四步灯','当前关卡','原卷面灯'],d.metrics.lights.map(s=>[esc(s.slot),color[s.color],s.stage,({gray:'灰',red:'红',yellow:'黄',green:'绿'})[s.official]||'灰']))}</details>`;
const schoolwork=t=>`<a href="/student/cockpit?special=1&amp;homework=${encodeURIComponent(t.id)}">${t.done?'查看提交':'开始 / 继续作业'}</a>`;
function daily(d,student){
 return `<h2>Day ${d.metrics.dayIndex} · 今日必做具体清单</h2><p>数学 · 今日已排 ${d.minutes} / 目标 ${d.budget} 分钟 · 已完成 ${d.credited} 分钟</p>
 ${d.paused?'<p>今天暂停本科新练，已发布作业和原题记录保留。</p>':''}
 ${d.minutes<d.budget?'<p>目前可用内容不足，未用其他题型凑数。</p>':''}
 <ol>${d.items.map(t=>`<li style="margin:10px 0;overflow-wrap:anywhere"><b>${esc(t.title)}</b>　${t.minutes} 分钟
 <div>${itemLabel(t)} · ${phase[t.phase]} · ${color[t.color]} · ${esc(t.reason||'')} ${esc(t.why)}${t.done?' · 今日已做':''}</div>
 ${student?t.kind==='homework'?schoolwork(t):t.done?'':button('do','开始 / 继续',t.key,t.focus):''}
 <small>${esc(t.id)}</small></li>`).join('')}</ol>
 ${progress(d)}
 <details><summary>题量待补·已顺延 ${d.forward.length} 处</summary><p>${esc(d.forward.join('、'))}。未审核题位不推送。</p></details>`;
}
const actionButtons=t=>[t.taught?'已讲 '+esc(t.taught):button('taught','标记已讲完',t.key,t.focus),
  t.lowered?button('resume','恢复难度',t.key,t.focus):button('lower','降档保底',t.key,t.focus),
  button('hold','暂时挂起',t.key,t.focus),button('push','推验收题给学生',t.key,t.focus)].join(' ');
function content(q,i){
 const image=u=>`<img style="max-width:100%;height:auto" loading="lazy" alt="原题或原书解析" src="${esc(u)}">`;
 const list=Array.isArray(q.options)?q.options:Object.values(q.options||{});
 return `<div style="white-space:pre-wrap;overflow-wrap:anywhere"><b>${i+1}. ${esc(q.stem).replaceAll('{{blank}}','______').replace(/\{\{image:\d+\}\}/g,'见下图')}</b>
 ${q.images.map(image).join('')}${list.map(v=>esc(v?.text||v?.content||v)).join('　')}
 <p>标答 · ${esc(q.answer||'见解析或原书答案图')}</p>${q.solutions.map(image).join('')}
 <p>识别信号 · ${esc(q.signal||'先辨认题干中的条件和所求')}</p>
 <p>公式 / 模型 · ${esc(q.formula||'参考下列原题解析')}</p>
 <p>${q.limited?'待补零基础详解 · 原库依据':'分步讲法'}<br>${esc(q.steps)}</p></div>`;
}
function teachList(d,admin=false){
 return `<h2>本节必讲具体清单 · 数学 ${d.teach.length} 项</h2><p>${esc(d.owner||'缺师 · 待分配')} · ${esc(d.lesson||'未排下一节正课')} · ${d.brief?'课前讲义已关联':'未关联讲义'}</p>
 ${d.teach.map(t=>`<details data-teach="${esc(t.key)}"><summary>${esc(t.title)} · ${t.stalled?'待熔断 · ':''}${t.taught?'已讲':'待讲'} · ${esc(t.reason||t.why)}</summary>
 <p>${itemLabel(t)} · ${color[t.color]} · ${phase[t.phase]} · ${esc(t.why)}</p>
 ${t.content.map(content).join('')}
 ${t.linked.map(x=>`<p>关联卡 #${esc(x.seq)} · ${esc(x.answer)}</p>`).join('')}
 ${t.studentAnswer?`<p>待核验原答 · ${esc(t.studentAnswer)}</p>${button('right','复测正确',t.key)} ${button('wrong','复测未过',t.key)}`:''}
 <p>${actionButtons(t)}</p>${t.kind==='homework'&&!admin?button('grade','核对提交 / 批改作业',t.id):''}
 </details>`).join('')}
 ${d.held.map(t=>'<p>已挂起 · '+esc(t.title)+' '+button('resume','恢复推荐',t.key,t.focus)+'</p>').join('')}`;
}
function queues(d,admin){
 const rows=Object.values(d.queues).flat();
 return `<h3>提分顺序</h3><p>每分钟预期增分＝（分值－预计得分）× 掌握概率 ÷ 预计分钟。无记录按 0 分试算，T1 / T2 / T3 默认概率 70% / 45% / 25%，T1 单选、填空、多选、解答分别按 12、18、24、35 分钟，T2 / T3 按 30 / 45 分钟。优先逾期、到期复测、周测回生与老师验收。</p>
 ${Object.entries(d.queues).map(([key,list])=>`<details><summary>${({today:'今日必吃',next:'排队待吃',skip:'战略暂缓'})[key]} · ${list.length}</summary>${box(['题位','计算依据','状态','操作'],list.map(r=>[
 esc(r.key+' '+r.topic+' '+(r.skill===r.topic?'':r.skill)),esc('('+r.points+'−'+r.expected+') × '+r.chance+' ÷ '+r.cost+' = '+r.rank),
 esc(color[r.state.color]+' · '+r.why+(r.state.stalled?' · 待熔断':'')+' · 同题型 '+r.stock),
 r.blocked?'未审核':r.hold||r.lower?button('resume','恢复',r.key,r.key):button('lower','降档保底',r.key,r.key)+' '+button('hold','暂时挂起',r.key,r.key)]))}</details>`).join('')}
 ${admin?`<details data-policy><summary>调整概率、分钟和熔断阈值</summary>
 <label>连续未过 <input type="number" name="failures" min="1" max="10" value="${d.policy.failures}"></label>
 <label>红灯超时倍数 <input type="number" name="factor" step="0.1" min="1" max="10" value="${d.policy.factor}"></label>
 <label>限时分钟 <input type="number" min="1" max="60" name="timed" value="${d.policy.timed}"></label>
 ${box(['题位','概率（%）','预计分钟'],rows.filter(s=>!s.blocked).map(s=>[esc(s.key+' '+s.topic),`<input type="number" min="0" max="100" data-chance="${s.key}" placeholder="${Math.round(s.chance*100)}" value="${d.policy.slots[s.key]?Math.round(s.chance*100):''}">`,`<input type="number" min="1" max="480" data-cost="${s.key}" placeholder="${s.cost}" value="${d.policy.slots[s.key]?s.cost:''}">`]))}
 ${button('policy','保存排序和熔断规则')}</details>`:''}`;
}
function periods(d){
 const curr=d.weeks.at(-1),prev=d.weeks.at(-2);
 const v=curr&&prev?d.delta:null;
 const label=v?'周测（周起始 '+esc(prev.week)+' → '+esc(curr.week)+'）':'';
 return {curr,prev,v,label};
}
function weekView(d){
 const {curr,prev,v,label}=periods(d);
 const rows=Object.values(d.queues).flat().sort((a,b)=>a.number-b.number||a.part-b.part);
 const entry=curr?.week===d.metrics.week?curr:null;
 return `<h3>周测三栏账本</h3><p>已稳拿分＝绿灯实得；已会未稳＝单点已会但整卷未稳的分值；其余计待开发。实得总分单列，不把可追回分当成已得分。</p>
 ${curr?box(['周起始','总分','稳拿','已会未稳','待开发'],d.weeks.map(w=>[esc(w.week),w.earned,w.green,w.yellow,w.red])):'<p>未确认周测，等待录入或同步。</p>'}
 ${v?`<p>${label} · ${prev.earned} → ${curr.earned}（${delta(v.earned)} 分） · 三栏变化 ${[v.green,v.yellow,v.red].map(delta).join(' / ')} · 新增绿灯 ${v.newGreen} · 清红 ${v.cleared} · 回生 ${v.relapse}</p>`:''}
 ${curr?`<p>周起始 ${esc(curr.week)} · 失分归因 · ${causes.map(c=>esc(c)+' '+(curr.items.filter(t=>t.reason===c).map(x=>x.slotId).join('、')||'无')).join(' ｜ ')}</p>`:''}
 <details data-paper><summary>录入摸底分 / 周测 · 在线同步和人工归因</summary>
 <label>记录类型 <select name="kind"><option value="weekly">本周周测</option><option value="placement">本周摸底</option></select></label>
 <label>来源 <select name="exam"><option value="">纸质卷</option>${d.online.map((w,i)=>`<option value="${i}">线上第 ${w.week} 周 · ${esc(w.stamp)} · ${w.earned??'待核'}/${w.total??'—'}</option>`).join('')}</select></label>
 <p data-online></p><p>只自动带入有明确题位的成绩。请核准其余分值，未作答请明确填 0。确认后保留本周快照并自动调整下周。</p>
 ${box(['题位','实得 / 满分','失分归因（可改）'],rows.map(s=>{
  const x=entry?.items.find(a=>a.slotId===s.key);
  return [esc(s.key+' '+s.topic),`<input data-score="${s.key}" type="number" min="0" max="${s.points}" step=".5" required value="${x?.earned??''}"> / ${s.points}`,
   `<select data-reason="${s.key}"><option value="">自动初标</option>${causes.map(c=>`<option ${x?.reason===c?'selected':''}>${c}</option>`).join('')}</select>`];
 }))}<p data-sum></p>${button('confirm','确认成绩并重排下周')}</details>`;
}
function monitor(d){
 const t=d.tally,{curr,v,label}=periods(d);
 const weekly=Number.isFinite(curr?.earned);
 const score=weekly?curr.earned:t.measured;
 const source=weekly?'周测（周起始 '+esc(curr.week)+'）':esc(t.measuredSource||'摸底');
 const distance=Number.isFinite(score)?source+' '+score+' 分 · 距目标 '+Math.max(0,d.metrics.goal-score)+' 分':'待测评';
 const comparison=v?label+' · 净变化 '+delta(v.earned)+' 分':'暂无相邻两期周测';
 const status=['red','yellow','green'].map(k=>color[k][0]+' '+Object.values(d.queues).flat().filter(r=>r.state.color===k).length).join('、');
 const lines=[
  ['学生 · 数学','当日',d.items.length+' 项 / '+d.minutes+' 分钟',
    '已完成 '+d.completed+' 项 / '+d.credited+' 分钟 · 提交 '+d.metrics.submissions+' 次'],
  ['学生 · 数学','当前灯况',status,'讲后当前为黄灯或绿灯 '+t.converted+' 项'],
  ['学生 · 数学','本周（周起始 '+esc(d.metrics.week)+'）','新增绿灯 '+d.metrics.newGreen+' 个','—'],
  ['学生 · 数学','周测',curr?'周起始 '+esc(curr.week)+' · 稳拿 / 已会未稳 / 待开发 '+[curr.green,curr.yellow,curr.red].join('/')+' 分':'待测评',comparison]];
 for(const r of d.teams){
  const math=r.subject==='math',who=esc((names[r.subject]||r.subject)+' · '+(r.name||'缺师待分配'));
  const activity=(a,b)=>'课堂讲解标记 '+a.explained+' 次'+(math?' · 数学清单标记已讲 '+b.taught+' 次 · 降档或挂起 '+b.changes+' 次':'');
  const reviewed=a=>'批改 '+a.graded+' 次 · 课次汇报 '+a.reports+' 份';
  const agenda=math?'备课清单 '+t.lesson.items+' 项 · 无已讲记录 '+t.lesson.unmarked+' 项 · 连续受阻 '+t.lesson.stalled+' 项':'';
  const brief=r.lesson?esc(r.lesson.brief)+' · 讲义已关联':'';
  lines.push([who,r.lesson||math&&d.lesson?'本节':'备课',brief||(math&&d.lesson?esc(d.lesson)+' · 未关联讲义':'暂无已关联讲义'),
    [agenda,r.lesson?'本节讲解标记 '+r.lesson.explained+' 次':''].filter(Boolean).join(' · ')||'—'],
   [who,'当日',activity(r.today,t.today),reviewed(r.today)],
   [who,'历史累计（含当日）',activity(r.history,t.history),reviewed(r.history)],
   [who,'当前待办','待批 '+r.current.pending+' 项','待复盘 '+r.current.errors+' 项']);
  if(math&&v)lines.push([who,'周测',comparison,'题位变化（分） '+esc(t.slotChanges.map(s=>s.slot+' '+delta(s.change)).join('、')||'持平')]);
 }
 const planner='管理员 / 规划师';
 lines.push([planner,'当日','策略调整 '+t.today.policies+' 次','—'],
  [planner,'当前待办','缺师 '+esc(d.teams.filter(r=>!r.name).map(r=>names[r.subject]).join('、')||'无'),'待补 '+esc(d.forward.join('、')||'无')],
  [planner,'历史累计（含当日）','配置变更 '+t.history.config+' 次',t.history.last?'最近调整 '+new Date(t.history.last*1000+28800000).toISOString().slice(0,16).replace('T',' '):'无调整'],
  [planner,'数学目标与预算',Number.isFinite(score)?(t.gap>0?d.budget+' → '+t.suggest+' 分钟 · 缺 '+t.gap+' 小时':'时间可覆盖'):'待测评后估算时间缺口',distance]);
 return box(['三方执行督导台账','统计范围','安排与记录','进展与结果'],lines)+
  '<p>各科按学生统计，姓名为当前负责人。批改按批改日和轮次，汇报按上课日。数学清单的已讲记录未绑定课次，单独统计。</p>';
}
async function read(sid,body){
 const r=await fetch('/api/v1/cockpit/roi'+(sid?'?sid='+encodeURIComponent(sid):''),{cache:'no-store',credentials:'same-origin',
    ...(body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{})});
 const result=await r.json();
 if(!r.ok && (r.status===401||r.status===403) && document.querySelector('meta[name=six-subjects]'))throw Object.assign(Error('访问权限已变化，请重新登录。'),{reauth:true});
 if(!r.ok)throw Error(({STALE_VERSION:'内容已更新，请刷新核对。',NO_QUESTION:'题量待补·自动顺延',DAY_CHANGED:'已跨日，请刷新清单。',INVALID_POLICY:'请核对概率、分钟与阈值。',INVALID_SCORE:'请核对每小问得分。',ALREADY_DONE:'此项已提交。'})[result.error?.code]||'当前无法读取或保存，请刷新核对。');
 return result.data;
}
export function mountROI(host,role,sid,art,openTask){
 const student=role==='student',admin=role==='admin';
 let desk;
 const pilot=student&&location.pathname.replace(/\/$/,'')==='/student/cockpit'&&document.querySelector('meta[name="five-desk"][content="enabled"]');
 if(pilot)sid=window.MingshiV2Api?.getSessionAuth?.()?.studentId||null;
 let epoch=0,disposed=false,data,timer,busy=false;
 const alive=()=>host.isConnected&&!disposed;
 const status=text=>{const place=host.querySelector('[data-info]');if(place)place.textContent=text;};
 const reload=()=>void refresh(false);
 async function refresh(auto=false){
   if(!alive())return;
   if(auto&&(busy||document.hidden||host.querySelector('details[open]')||document.querySelector('dialog[open]')))return;
   const n=++epoch;
   try{
     const d=await read(sid);
     if(!alive()||epoch!==n||auto&&host.querySelector('details[open]'))return;
     if(pilot&&d?.score){
       const {studentDesk}=document.querySelector('meta[name="six-subjects"][content="enabled"]')
         ? await import('./six-desk.js') : await import('./student-score.js');
       if(!alive()||epoch!==n)return;
       if(window.MingshiV2Api?.getSessionAuth?.()?.studentId!==sid)return;
       desk??=studentDesk(host);
       data=d;
       desk.update(d);
       return;
     }
     if(auto&&data&&JSON.stringify(data)===JSON.stringify(d))return;
     data=d;
     const heading=admin?'<h3>'+esc(host.dataset.name)+' · 三方执行督导台账</h3>':'';
     const badge=student?'':'<small>'+(/^(localhost|127[.]0[.]0[.]1)$/.test(location.hostname)?'隔离演练':'真实记录')+' · '+esc(d.day)+'</small>';
     host.innerHTML=heading+badge+button('refresh','刷新')+'<span data-info role="status"></span>'+
       (student?daily(d,true):admin?monitor(d)+'<details><summary>今日具体条目与必讲原文</summary>'+daily(d,false)+teachList(d,true)+'</details>':teachList(d))+
       (student?'':queues(d,admin)+weekView(d));
     host.querySelectorAll('details[data-teach]').forEach(el=>el.ontoggle=()=>{if(el.open)void typeset(el)});
   }catch(err){
     if(!alive()||epoch!==n)return;
     if(pilot&&err.reauth){desk?.dispose();desk=null;data=null;host.replaceChildren()}
     if(!data)host.innerHTML=button('refresh','重试')+'<span data-info role="status"></span>';
     status(err.message);
   }
 }
 host.oninput=e=>{
  const el=e.target,form=host.querySelector('[data-paper]');
  if(!form||!form.contains(el))return;
  const ex=form.querySelector('[name=exam]');
  if(el===ex||el.name==='kind'){
    const kind=form.querySelector('[name=kind]').value;
    if(kind==='placement')ex.value='';
    ex.disabled=kind==='placement';
    const source=data.online[ex.value];
    const old=kind==='placement'?data.placement:data.weeks.at(-1);
    for(const input of form.querySelectorAll('[data-score]')){
      const slot=input.dataset.score,row=old?.week===data.metrics.week?old.items.find(s=>s.slotId===slot):null;
      input.value=source?source.scores[slot]??'':row?.earned??'';
      form.querySelector('[data-reason="'+slot+'"]').value=source?'':row?.reason||'';
    }
    form.querySelector('[data-online]').textContent=source?source.list.map(i=>i.label+' '+(i.earned??'待核')+'/'+(i.points??'—')).join('；'):'';
  }
  const inputs=[...form.querySelectorAll('[data-score]')];
  form.querySelector('[data-sum]').textContent='合计 '+inputs.reduce((n,i)=>n+(Number(i.value)||0),0)+' 分，待填 '+inputs.filter(i=>!i.value).length+' 项';
 };
 host.onclick=async e=>{
   const b=e.target.closest('button[data-roi]');if(!b||busy||!alive())return;
   e.stopPropagation();
   const {roi:action,item,focus}=b.dataset;
   if(action==='refresh')return reload();
   busy=true;b.disabled=true;
   try{
    const send=extra=>read(sid,{day:data.day,action,item,focus,...extra});
    if(action==='do'){
      const t=data.items.find(t=>t.key===item);if(!t)return;
      if(document.querySelector('dialog[open]'))return;
      desk?.begin(t);
      if(t.kind==='card'){
        await send({action:'start'});b.dataset.fiveDay=t.day;b.dataset.fiveSubject='math';b.dataset.fiveRef=t.id;art.open('read',b);
      }else{
        const review=t.kind==='review';
        await practice({...t,group:review?2:1},reload,review?null:()=>send({action:'start'}));
      }
      return;
    }
    if(action==='grade'){if(openTask)await openTask(item);return;}
    if(action==='right'||action==='wrong'){
      const t=data.teach.find(x=>x.key===item);
      const r=await fetch('/api/v1/art-learning/grade',{method:'POST',headers:{'Content-Type':'application/json'},
       body:JSON.stringify({studentId:sid,id:t.mid,version:t.version,correct:action==='right'})});
      if(!r.ok)throw Error('复测记录已更新，请刷新。');
    }else if(action==='confirm'){
       const el=host.querySelector('[data-paper]'),kind=el.querySelector('[name=kind]').value;
       const scores={},causes={};
       for(const input of el.querySelectorAll('[data-score]')){
         if(!input.reportValidity())return;
         scores[input.dataset.score]=input.valueAsNumber;
       }
       for(const input of el.querySelectorAll('[data-reason]'))causes[input.dataset.reason]=input.value;
       const prev=kind==='weekly'?data.weeks.at(-1):data.placement;
       const exam=data.online[el.querySelector('[name=exam]').value]?.id;
       if(!confirm('确认本次合计 '+Object.values(scores).reduce((n,x)=>n+x,0)+' 分？将保存本周记录并自动重排。'))return;
       await send({kind,week:data.metrics.week,version:prev?.week===data.metrics.week?prev.version:0,scores,causes,exam});
    }else if(action==='policy'){
       const el=host.querySelector('[data-policy]'),value=k=>el.querySelector('[name="'+k+'"]').valueAsNumber;
       const policy={failures:value('failures'),factor:value('factor'),timed:value('timed'),delay:2,slots:{}};
       for(const i of el.querySelectorAll('[data-chance]')){
        const k=i.dataset.chance,c=el.querySelector('[data-cost="'+k+'"]');
        if(i.value||c.value)policy.slots[k]={chance:Number(i.value||i.placeholder)/100,cost:Number(c.value||c.placeholder)};
       }
       await send({policy});
    }else await send({});
    await refresh();status('已保存，清单已更新。');
   }catch(err){status(err.message);host.querySelector('[data-info]')?.scrollIntoView({block:'center'});}
   finally{busy=false;b.disabled=false;}
 };
 const resume=()=>{if(alive())void refresh(true);};
 const stop=()=>{clearInterval(timer);window.removeEventListener('focus',resume);desk?.dispose();};
 window.addEventListener('focus',resume);
 timer=setInterval(()=>{if(!alive()){stop();return;}void refresh(true);},60000);
 return {refresh,dispose(){disposed=true;stop();host.remove();}};
}
for(const host of document.querySelectorAll('[data-roi-admin]')){
 const sid=host.dataset.roiAdmin;
 if(host.dataset.single==='1')document.getElementById('sprintRoot')?.after(host);
 mountROI(host,'admin',sid).refresh();
}
