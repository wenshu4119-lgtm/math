// Mounted inside the original authenticated student workspace. Course components
// keep their own enrollment, quiz locks, drafts, submission and restore logic.
const labels=['背诵','做题','考点过关','周测','错题复盘'];
const names={cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治',phys:'物理',chem:'化学',bio:'生物'};
const sources={recitation:'背诵错卡',practice:'基础错题',weekly:'周考错题',handout:'讲义回填'};
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const time=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const sum=(rows,k)=>rows.reduce((n,r)=>n+(+r[k]||0),0);
const button=(action,title,params='')=>`<button type="button" data-five="${action}" ${params}>${esc(title)}</button>`;
const special='/student/cockpit?special=1';
const assignment=t=>special+'&amp;homework='+encodeURIComponent(t.id);
function homework(tasks){
  const rows=tasks.filter(t=>t.track==='teacher'&&(!t.submitted||!t.grade||t.cases))
    .sort((a,b)=>Number(a.submitted)-Number(b.submitted)||a.dueAt-b.dueAt);
  if(!rows.length)return '';
  return '<aside class="fd-homework" aria-label="老师布置的作业">'+rows.map(t=>{
    const state=!t.submitted?t.overdue?'逾期未交':'待交':!t.grade?'已交 · 待老师批改':'待订正';
    const deadline=new Date(t.dueAt*1000+8*3600000).toISOString().slice(5,16).replace('T',' ');
    return `<div><div><strong>${names[t.subject]}作业 · ${state}</strong>
      <p>${esc(t.title)} · ${t.qty} 项 · ${deadline} 截止</p></div>
      <a href="${assignment(t)}">${t.submitted?'查看作业':t.overdue?'去补交':'去作答'} →</a></div>`;
  }).join('')+'</aside>';
}
const ref=(step,x,title)=>button(step===1?'read':'study',title,
  `data-five-day="${Number(x.d)}" data-five-subject="${esc(x.k)}" data-five-ref="${esc(x.id)}"`);
const plus=(step,day,max)=>`<div class="fd-extra"><label>多学一点 · Day <input type="number" min="1" max="${max}" value="${Math.max(1,Math.min(day+1,max))}" aria-label="${labels[step-1]}提前学日期"></label>
  ${button(step===1?'read':'study','提前学','data-advance')}</div>`;
function lessons(rows,step,d){
  const unit=step===1?'张':'题';
  return `<div class="fd-grid">${rows.map(r=>`<div class="fd-course">
    <div><strong>${names[r.subject]}</strong><span>${r.paused?'今日暂停推荐':r.pinned?'老师指定 '+r.refs.length+unit:r.submitted?'已提交':d.daily&&r.suggested?'建议 '+r.suggested+unit:'选做'}</span></div>
    <small>Day ${r.d} · ${esc(r.chapters.join('、'))}</small>
    <p>原卷 ${r.total}${unit}　已学 ${r.learned}/${r.total}</p>
    ${r.pinned&&!r.paused?`<p>老师指定已学 ${r.selectedRead}/${r.refs.length}</p>`:''}
    <p class="${r.passed?'fd-good':''}">${r.active?'闭卷进行中':r.passed?'已闭卷提交 · 本组已正式过关':r.submitted?'已闭卷提交 · 尚未过关':'未闭卷 · 未过关'}</p>
    <small>${r.segments.map(([a,b])=>time(a)+'–'+time(b)).join('、')||'自由安排'}${r.missing?' · 部分题目待老师补充':''}</small>
    ${!r.paused&&r.refs.length?ref(step,r.refs.find(x=>!x.read)||r.refs[0],r.pinned?'打开老师推荐':'继续学'+names[r.subject]):''}
    ${!r.submitted&&r.learned===r.total?button(step===1?'recitation':'practice','闭卷检测','data-five-subject="'+esc(r.refs[0]?.k)+'"'):''}
    ${r.pinned&&!r.paused?`<div class="fd-actions">${r.refs.map(x=>ref(step,x,'Day '+x.d+' · #'+x.seq)).join('')}</div>`:''}
  </div>`).join('')}</div>`;
}
function errors(d){
  const n=sum(d.tasks,'cases');
  return `<div class="fd-actions">${Object.entries(sources).map(([s,label])=>button('review',label+' '+d.errors.filter(x=>x.source===s).length,
    'data-source="'+s+'"')).join('')}<a href="${special}">教师专项 ${n}</a></div>
    <p>原题需跨两天通过两次。独立同类变式至少两道，全部通过且没有待核验项才算掌握。</p>
    ${d.errors.map(w=>`<div class="fd-case"><div><b>${names[w.subject]} · ${esc(w.label||sources[w.source])}</b>
      <p>${w.kind==='120d'||w.kind==='100d'?'Day '+w.slot+' · ':''}${w.seq?'第 '+w.seq+' 题 · ':''}${w.unanswered===1?'未作答':w.unanswered===0?'错答':'待复核原答'} · 原题 ${w.streak}/2
      · ${w.waiting?'待核验':w.needsVariants?'原题达标':w.due?'今日可复测':'隔日再测'} · 变式待补题</p></div>
      <div class="fd-actions">${w.links.map(x=>ref(1,x,'Day '+x.d+' · 第 '+x.seq+' 张关联卡')).join('')}
      ${w.needsVariants?'等待同类变式':button('review','去复盘','data-source="'+esc(w.source)+'"')}</div></div>`).join('')}
      <div class="fd-actions">${button('review','全部复盘')}${button('exam','全脱产摸底卷')}</div>`;
}
function render(d,stats,selected){
  const {summary:s,cal,training}=d;
  const group=i=>d.series.filter(r=>r.step===i);
  const [cards,practice,weekly]=[group(1),group(2),group(4)];
  const due=d.errors.filter(x=>x.due).length;
  const todo=rows=>rows.some(x=>!x.paused&&!x.submitted&&(x.suggested||!d.daily||x.pinned));
  const current=d.tasks.filter(t=>t.day===d.day);
  const next=cards.some(r=>r.active)?1:practice.some(r=>r.active)?2:todo(cards)?1:
    todo(practice)||current.some(t=>!t.submitted)?2:weekly.some(r=>r.available&&!r.paused&&!r.submitted)?4:due?5:3;
  const focus=selected||next;
  const status=[sum(cards,'learned')+' / '+sum(cards,'total')+' 已学',sum(practice,'total')+' 道基础题',
    '已绿 '+stats.green+' / '+stats.total,training.phase==='round1'?'第 '+training.week+' 周':'查看周测',due+' 项可复测'];
  const agenda=d.series.flatMap(r=>r.segments.map(([a,b])=>({a,b,title:(names[r.subject]||'')+' '+labels[r.step-1]})));
  for(const task of current)if(task.start!=null)agenda.push({a:task.start,b:task.start+task.minutes,title:task.title});
  const nav=labels.map((t,i)=>`<button type="button" aria-pressed="${focus===i+1}" data-five="focus" data-n="${i+1}">
    <span>0${i+1} ${next===i+1?'· 推荐':''}</span><strong>${t}</strong><small>${status[i]}</small></button>`).join('');
  const nextRow=group(next).filter(x=>!x.paused&&!x.submitted&&(x.suggested||!d.daily||x.pinned))
    .sort((a,b)=>Number(b.pinned)-Number(a.pinned)||(a.segments[0]?.[0]??1440)-(b.segments[0]?.[0]??1440))[0];
  const item=nextRow?.refs.find(x=>!x.read)||nextRow?.refs[0];
  const start=next===1?(item?.read&&!nextRow?.pinned?'recitation':'read'):
    next===2?(item?.read&&!nextRow?.pinned?'practice':'study'):next===3?'lights':next===4?'art-weekly':'review';
  const target=item&&next<3?` data-five-subject="${esc(item.k)}" data-five-ref="${esc(item.id)}" data-five-day="${item.d}"`:'';
  const go=next===2&&!nextRow?'<a href="'+special+'">开始教师专项 →</a>':
    button(start,(nextRow&&next<3?names[nextRow.subject]+' · ':'')+(['recitation','practice'].includes(start)?'闭卷检测':'继续'+labels[next-1])+'　→','class="fd-go"'+target);
  const detail=[
    ()=>`<div class="fd-actions">${button('read','先学卡片')}${button('recitation','直接检测')}${button('recitation-calendar','过关日历')}${button('classics','古诗文过关')}</div>
      ${lessons(cards,1,d)}${plus(1,cal.currentLearningDay,100)}`,
    ()=>`<div class="fd-actions">${button('study','先学详解')}${button('practice','直接检测')}${button('practice-calendar','训练日历')}${button('materials','讲义与作业')}<a href="${special}">靶点专项与教师巩固 →</a></div>
      ${current.map(t=>`<div class="fd-case"><a href="${t.track==='teacher'?assignment(t):special}">${esc(t.title)}</a> ${t.start!=null?time(t.start):''} · ${t.minutes} 分钟 · ${t.submitted?'已提交':'待完成'}</div>`).join('')}
      ${lessons(practice,2,d)}${plus(2,training.currentLearningDay,103)}`,
    ()=>`<h3>已绿 ${stats.green} / ${stats.total}　战略暂缓 ${stats.lockedGray}</h3>
      <p>按考点统计，和数学 27 个卷面落点分别记录。</p>
      <div class="fd-actions">${['灰 · 未做','红 · 低于 80%','黄 · 80% 至不足 90%','绿 · 90% 起'].map((label,i)=>button('lights',label+'　'+stats[['gray','red','yellow','green'][i]],'data-tone="'+['gray','red','yellow','green'][i]+'"')).join('')}</div>
      <div class="fd-actions">${button('lights','进入四色灯盘')}<a href="${special}">数学 27 落点得分盘 →</a></div>`,
    ()=>`<h3>${training.phase==='round1'?'第 '+training.week+' 周 · '+Number(d.date.slice(5,7))+' 月 '+Number(d.date.slice(-2))+' 日开放正式周考':'周测与历次记录'}</h3>
      <p>${d.date>d.day?'尚未开考，可以先随练或复习考点。':weekly.filter(x=>x.submitted).length+' 科已提交，请按周测页面的开放时间作答。'}</p>
      <div class="fd-actions">${button('art-weekly','进入本周周测')}${button('scope','本周考点范围与关联讲义')}${button('history','历次周考记录')}${button('art-weekly','周测随练')}${button('materials','查看已发讲义')}</div>
      <div class="fd-actions">${d.weekCards.map(x=>ref(1,x,names[x.k]+' · Day '+x.d+' · '+x.label)).join('')}</div>`,
    ()=>errors(d)
  ];
  return `${homework(d.tasks)}<div class="fd-lead"><div><small>${esc(d.day)}　/　教学第 ${cal.week} 周</small>
    <h1>${cal.dayIndex?'Day '+cal.dayIndex:cal.rest?'复盘日':'自主学习'} · 今日学习</h1>
    <p>${d.daily?'参考目标 '+s.budget+' 分钟　·　全天净自习时间 '+s.net+' 分钟（扣除正课）':'按自己的节奏学习'}</p></div>
    <div>${go}<a href="/student?legacy=1">返回原学习台</a></div></div>
    ${d.daily?`<div class="fd-plan"><b>全科今日已排建议时长 ${s.minutes} 分钟</b><span>另有已排任务 ${s.reserved} 分钟</span><span>另有选做 ${s.optional} 分钟</span><span>随时可多学</span>
      <details><summary>今日时间安排</summary>${agenda.sort((a,b)=>a.a-b.a).map(x=>`<p>${time(x.a)}–${time(x.b)}　${esc(x.title)}</p>`).join('')||'今天可以自由安排'}</details></div>`:''}
    <nav aria-label="每日五步">${nav}</nav>
    <section><h2>${labels[focus-1]}${focus===5?' · 同类错题全过关为止':''}</h2>
    ${focus!==next?'<p>建议下一步做「'+labels[next-1]+'」，也可以先完成这里的练习。</p>':''}
    ${detail[focus-1]()}</section>
    <footer>点已学只记阅读进度。闭卷交卷后再看过关结果。　<a href="${special}">专项、订正与得分盘 →</a></footer>`;
}

let handle;
export function mountFive(root,art,account,store){
  const stats=()=>store.getStageOverviewStats(store.getState().stage,'all');
  if(handle?.node.isConnected&&handle.owner===account.studentId){
    handle.refreshStats(stats());return;
  }
  handle?.dispose();
  const node=document.createElement('div');
  node.className='fd-desk';
  root.prepend(node);
  let selected=0,data,serial=0,counts=stats();
  let targets,work;
  const must=document.createElement('section');
  must.setAttribute('aria-label','今日数学必做');
  const live=()=>node.isConnected&&location.pathname.startsWith('/student/cockpit')&&handle?.node===node;
  function paint(){
    if(!live()||!data)return;
    const html=render(data,counts,selected);
    if(node.innerHTML!==html)node.innerHTML=html;
    if(data.roi)node.prepend(must);
    root.setAttribute('data-five-active','');
  }
  async function refresh(){
    if(!live()||document.querySelector('dialog[open]'))return;
    const run=++serial;
    try{
      const response=await fetch('/api/v1/cockpit/five/day',{cache:'no-store'});
      const result=await response.json();
      if(!live()||serial!==run)return;
      const clean=document.querySelector('meta[name="clean-desk"][content="1"]');
      if(!response.ok||(!result.data&&!clean))throw Error();
      data=result.data;
      // The mandatory ROI panel is a child of this desk. Only hide it in clean-only mode.
      const cleanOnly=!!clean&&!data?.roi;
      if(node.hidden!==cleanOnly){targets?.dispose();targets=null;}
      node.hidden=cleanOnly;
      counts=stats();
      if(cleanOnly)root.setAttribute('data-five-active','');
      else paint();
      if(data?.roi){
        const {mountROI}=await import('./roi-work.js');
        if(!live()||serial!==run)return;
        work??=mountROI(must,'student',null,art);
        void work.refresh();
      }else{work?.dispose();work=null;must.remove();}
      if(cleanOnly||(data.daily&&(!data.roi||new URL(location.href).searchParams.has('target')))){
        const {targetStudent}=await import('./target-actions.js');
        if(!live()||serial!==run)return;
        targets??=targetStudent(root,art,refresh,cleanOnly);
        void targets.refresh();
      }else{targets?.dispose();targets=null;}
    }catch{
      if(!live()||serial!==run)return;
      root.removeAttribute('data-five-active');
      node.innerHTML='<p>五步计划暂不可用，可以继续使用原学习台。</p>';
    }
  }
  function resume(){if(live())void refresh();else handle?.node===node&&handle.dispose();}
  // Course dialogs can remove themselves before the queued native close
  // event reaches document. Coalesce both paths into a single fresh read.
  let closing;
  const afterDialog=()=>{clearTimeout(closing);closing=setTimeout(resume,80);};
  const dialogs=new MutationObserver(records=>{
    if(records.some(r=>[...r.removedNodes].some(n=>n.nodeName==='DIALOG')))afterDialog();
  });
  dialogs.observe(document.body,{childList:true});
  const timer=setInterval(()=>{if(!document.hidden)resume();},300000);
  handle={node,owner:account.studentId,refreshStats(value){
    if(JSON.stringify(value)!==JSON.stringify(counts)){counts=value;paint();}
  },dispose(){
    clearInterval(timer);window.removeEventListener('focus',resume);
    dialogs.disconnect();clearTimeout(closing);document.removeEventListener('close',afterDialog,true);targets?.dispose();work?.dispose();node.remove();
  }};
  node.onclick=event=>{
    const el=event.target.closest('[data-five]');
    if(!el)return;
    const action=el.dataset.five;
    if(action==='focus'){selected=Number(el.dataset.n);paint();return;}
    if(action==='lights'){
      store.setLightFilter(el.dataset.tone||'all');
      return window.MingshiV2App.navigateStudentView('lights');
    }
    if(action==='review'){
      const target=[...root.querySelectorAll('[data-review-list]')].find(x=>x.dataset.reviewList===el.dataset.source);
      if(target)return target.click();
      return window.MingshiV2App.navigateStudentView('review');
    }
    if(action==='history'||action==='scope')return root.querySelector('[data-learn="'+action+'"]')?.click();
    if(el.hasAttribute('data-advance')){
      const input=el.parentElement.querySelector('input');
      if(!input.value||!input.reportValidity()){input.focus();return;}
      el.dataset.fiveDay=input.value;
    }
    art.open(action,el);
  };
  window.addEventListener('focus',resume);document.addEventListener('close',afterDialog,true);
  void refresh();
}
