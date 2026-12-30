import {estimateUI,scoreSource} from './cockpit-estimates.js';
const $=s=>document.querySelector(s);
const role=document.body.dataset.role, admin=role==='admin', coach=role==='teacher', student=role==='student';
const modal=$('#modal'),screen=$('#screen');
const subjects={math:'数学',en:'英语',cn:'语文',hist:'历史',politics:'政治',geo:'地理',phys:'物理',chem:'化学',bio:'生物'};
const lights={green:'绿灯',yellow:'黄灯',red:'红灯',gray:'暂无练习'};
const names={review:'错题复盘',recite:'知识背诵',practice:'基础题与专项'};
const states={pending:'待核验',approved:'已核验',returned:'退回补写'};
const errors={SCOPE_DENIED:'当前账号没有此项权限。',INVALID_DATE_ORDER:'请核对启动日、一轮结束日和高考日期。',PLAN_AFTER_EXAM:'一轮结束日不能超过已设置的高考日。',CARD_RULE_REQUIRED:'请先补齐每张卡的标准答案和采分点。',STALE_VERSION:'数据已变化，请刷新后重试。',SLOT_CONFLICT:'时段不足或与上课、交接冲突，请另选空档。',REST_OR_LEAVE:'当日休息或请假，请改选其他日期。',DEVIATION_REASON_REQUIRED:'偏离首推时请填写原因。',VERIFY_FAILED:'仍有核验条件未满足，请退回补写。',EVIDENCE_INCOMPLETE:'还没有匹配的完整作答凭证，请先交卷并完成核对。',EVIDENCE_ALREADY_USED:'本次成绩已记录，请完成新一轮复测。',INVALID_VARIANT:'请选择同一知识点的不同题目。',DUPLICATE:'重复指派，请核对题目。',DUPLICATE_ITEM:'该题已在未完成任务中。',TASK_LOCKED:'任务已开始或已提交，不能改动。',LESSON_NOT_ENDED:'本节课还未结束。',NO_STUDY_CAPACITY:'当天可排自习时间不足。',SLOT_EXISTS:'该科卷面落点已存在，未覆盖原记录。',COCKPIT_DISABLED:'该学员未启用，请回原工作台操作。'};
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const enc=encodeURIComponent, query=params=>'?' + new URLSearchParams(Object.entries(params).filter(([,v])=>v!=null));
const fmt=x=>x==null?'—':x, pct=x=>x==null?'—':Math.round(x*100)+'%';
const hh=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const plus=(day,n)=>new Date(Date.parse(day)+n*86400000).toISOString().slice(0,10);
const light=l=>`<span class="tag ${l}">${lights[l]??'待批改'}</span>`;
const track=t=>`<span class="tag ${t}">${t==='teacher'?'老师批改':'系统审核'}</span>`;
const empty=t=>`<div class="empty">${esc(t)}</div>`;
const panel=(title,body,actions='')=>`<section class="panel"><div class="between"><h2>${title}</h2><div class="actions">${actions}</div></div>${body}</section>`;
const meters=rows=>`<div class="meters">${rows.map(([title,value])=>`<div><small>${esc(title)}</small><strong>${esc(fmt(value))}</strong></div>`).join('')}</div>`;
const btn=(a,t,k='',cls='')=>`<button type="button" class="${cls}" data-action="${a}" data-key="${esc(k)}">${t}</button>`;
const tab=(a,t,k,current)=>btn(a,t,k,current===k?'active':'');
const field=(label,name,value='',type='text',attrs='required')=>`<label>${label}<input type="${type}" name="${name}" value="${esc(value)}" ${attrs}></label>`;
const options=(list,value)=>list.map(([k,t])=>`<option value="${esc(k)}" ${String(k)===String(value)?'selected':''}>${esc(t)}</option>`).join('');
const select=(label,name,list,value)=>`<label>${label}<select name="${name}" required>${options(list,value)}</select></label>`;
const check=(name,t,value='1',on=false)=>`<label class="check"><input type="checkbox" name="${name}" value="${esc(value)}" ${on?'checked':''}>${t}</label>`;
const ph=(n,t,required=true)=>`<label>${t}<textarea name="${n}" ${required?'required':''}></textarea></label>`;
const link=(href,t)=>`<a class="btn" href="${esc(href)}">${esc(t)}</a>`;
let ctx={},sid='',subject='',page=admin?'overview':'student',pane='paper',filter='',statFilter='',chip='',pick='',issueFilter='',search='',teacher='',epoch=0,timer;
if(admin&&(new URLSearchParams(location.search).get('match')||new URLSearchParams(location.search).get('section')==='schedule'))page='manual';
let config,meta,students=[],registry=[],staff=[],reports=[],issues=[],jobs=[],backlog=[],slots=[],classes=[],drafts=[],calendar,board;
const sub=k=>subjects[k]??'其他';
const studentName=id=>esc((students.find(s=>s.sid===id)??registry.find(s=>s.sid===id))?.name??'学员');
const titleForSlot=id=>{const s=slots.find(v=>v.id===id);return s?`${s.id} ${s.topic}`:id??'未绑定';};
const qsid=()=>`/students/${enc(sid)}`;
let manualPage,dayTimer,covers=[],openedHomework=false;
Object.assign(errors,{MATH_MODE_LOCKED:'这份作业已设为同模块巩固，不能转为计分专项。如需计分，请另建同题型任务。',
  INVALID_TASK_NOTE:'请填写普通文字，备注和撤回原因不能包含系统保留标记。',MATH_UNREVIEWED:'暂无已审核专项题，请选择其他落点。',MATH_UNMAPPED_MATERIAL:'自编背诵卡没有可核实的数学节点，请选择暂不绑定落点。',
  MATH_SLOT_MISMATCH:'题目与当前落点或题型不一致，请重新选择。',INVALID_CATALOG_MODE:'请重新选择专项或巩固模式。'});
Object.assign(errors,{COMPLETED_PROTECTED:'已完成课次受结算保护，误标请先逐节撤回。',PAST_BOUNDARY:'请选择今天或以后的生效日期。',HISTORICAL_WEEK:'请选择这条规则涵盖的周次。',LESSON_LOCKED:'请先核对已完成课次或关联汇报，并确认本次变动。',INVALID_WEEKDAYS:'请至少选择一个星期。',INVALID_OCCURRENCE:'课次已变动，请刷新。'});
Object.assign(errors,{
  INVALID_ESTIMATE:'请核对题型、得分和满分。',SLOTS_REQUIRED:'请先发布数学卷面落点。',
  LOCK_REASON_REQUIRED:'请填写锁定原因。',PAPER_NOT_FOUND:'试卷已下线或暂不可用。',
  HANDOVER_PENDING:'该科已预约换师。请核对固定课表中的交接周，避免重复换师。',
  SCOPE_REQUIRED:'请选择调整范围。', REASON_REQUIRED:'请填写本次变动原因。', INVALID_TIME:'结束时间须晚于开始时间，不可跨夜。',
  INVALID_RANGE:'日期范围不正确。', TEACHER_SUBJECT_MISMATCH:'老师不可任教该科目，请重新选择。',
  OWNER_CHANGED:'任课老师已变更，请刷新后重试。', OWNER_MISSING:'请先为这门课匹配任课老师。',
  OWNER_AMBIGUOUS:'该科存在多名责任老师，请先核对任课关系。', INVALID_DATES:'请选择本周内的上课日期。',
  BOOKING_CONFLICT:'交接后的其他课次与新老师的课表冲突，请先调整。', MANUAL_CONFLICT:'请核对冲突并填写强制保存原因。',
  CONFIRMATION_REQUIRED:'确认凭证失效，请重新核对。', MIXED_HISTORICAL_DAY:'当天存在已开始的旧课，请先核实历史课表。'
});
async function api(path,body,method=body?'POST':'GET',headers={}) {
  const res=await fetch('/api/v1/cockpit'+path,{method,credentials:'same-origin',cache:'no-store',
    headers:body?{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID(),...headers}:headers,
    body:body===undefined?undefined:JSON.stringify(body)});
  const obj=await res.json();
  if(!res.ok) {
    if(res.status===401)location.assign('/login');
    const code=obj.error?.code;
    if(code==='MATH_SLOT_MISMATCH'&&obj.error.details?.message)throw new Error(obj.error.details.message);
    throw new Error(errors[code]??`操作未完成，请核对后重试（${code||res.status}）。`);
  }
  return obj;
}
const get=async path=>(await api(path)).data;
const post=async(path,data,method,headers)=>(await api(path,data,method,headers)).data;
function message(t) {
  const el=$('#message');el.textContent=t;el.hidden=false;
  clearTimeout(timer);timer=setTimeout(()=>el.hidden=true,3000);
}
function popup(title,html,submit,save='保存') {
  modal.innerHTML=`<div class="dialog-head"><h2 id="dialog-title">${esc(title)}</h2>${btn('close','×','','close')}</div>
    <div class="dialog-body">${submit?`<form>${html}<div class="actions">${btn('close','取消')}<button class="primary" type="submit">${save}</button></div></form>`:html}<div class="error" role="alert"></div></div>`;
  modal.querySelector('.close').setAttribute('aria-label','关闭');
  if(!modal.open)modal.showModal();
  modal.scrollTop=0;
  if(submit)modal.querySelector('form').onsubmit=async e=>{
    e.preventDefault();
    const form=e.target,button=form.querySelector('[type=submit]');
    button.disabled=true;
    try{
      const fd=new FormData(form);
      const result=await submit(Object.fromEntries(fd),fd,form);
      if(result!==false){modal.close();message(result||'已保存');await load();}
    }catch(error){showError(error);}finally{button.disabled=false;form.refreshCatalogSubmit?.();}
  };
}
function showError(e) {
  if(modal.open){const el=modal.querySelector('.error');el.textContent=e.message;el.scrollIntoView({block:'nearest'});}
  else message(e.message);
}
async function list(path) {
  const out=[];
  let cursor=0;
  do {
    const r=await api(path+query({limit:100,cursor}));
    out.push(...r.data);
    cursor=r.meta.nextCursor;
  }while(cursor!=null);
  return out;
}
function menu() {
  const labels=[['overview','总览'],['manual','课表与课时'],['teachers','按老师查看'],['student','按学生查看'],['issues',`待催办任务 · ${issues.length}`],['rules','规划与规则']];
  $('#tabs').innerHTML=admin?labels.map(([k,t])=>tab('page',t,k,page)).join(''):coach?
    tab('page','学员督导','student',page)+tab('page','待办与催办','issues',page):'';
  $('#when').textContent=(meta.today??'')+' · 北京时间';
}
const estimates=estimateUI({get,post,query,sub,modal,popup,btn,esc,fmt,options,empty,message,studentName});
async function load() {
  const run=++epoch;
  screen.setAttribute('aria-busy','true');
  if(coach)screen.inert=true;
  try {
    const start=await api('/config');
    if(run!==epoch)return;
    config=start.data;meta=start.meta;
    if(admin)registry=await get('/registry');
    if(!config) {
      menu();
      screen.innerHTML=panel('启用前准备',empty('请由管理员先确认全局高考日期及学习预算。'),admin?btn('config','配置高考日期','','primary'):'');
      return;
    }
    if(!student) {
      const data=await Promise.all([list('/students'),get('/reports'),get('/issues')]);
      if(run!==epoch)return;
      [students,reports,issues]=[data[0],data[1].items,data[2].items];
      if(coach)covers=await get('/cover');
    }
    menu();
    if(coach&&$('#teachFeed')){
      const feed=$('#teachFeed');
      feed.hidden=page!=='student';
      if(!feed.hidden)import('./teacher-brief.js').then(m=>m.mountFeed(feed,{get,post,sub,esc,load,message})).catch(()=>{
        feed.textContent='暂时无法显示课前提醒，请刷新。';
      });
    }
    clearTimeout(dayTimer);
    if(admin&&(page==='manual'||page==='overview')){
      const nextDay=Date.parse(meta.today+'T00:00:00+08:00')+86400000;
      function rollover(){
        if(modal.open)modal.addEventListener('close',()=>load(),{once:true});
        else load();
      }
      dayTimer=setTimeout(rollover,Math.max(1000,nextDay-meta.asOf*1000+1000));
      if(!manualPage){
        const {manualUI}=await import('./cockpit-schedule.js');
        manualPage=manualUI({get,post,load,popup,modal,esc,btn,tab,field,select,options,check,query,enc,
          plus,hh,empty,panel,sub,message});
      }
    }
    if(admin&&page==='manual'){
      const html=await manualPage.render(meta.today);
      if(run===epoch)screen.innerHTML=html;
    }
    else if(page==='rules') screen.innerHTML=rulesPage();
    else if(page==='issues')screen.innerHTML=issuesPage();
    else if(page==='overview') {
      const [summary,notice]=await Promise.all([get('/overview'),manualPage.reminder()]);
      if(run===epoch)screen.innerHTML=notice+overviewPage(summary);
    } else if(page==='teachers') {
      staff=await list('/teachers');
      if(!staff.some(s=>s.tid===teacher))teacher=(staff.find(t=>t.studentCount>0)??staff[0])?.tid;
      const info=teacher?await get('/teachers/'+enc(teacher)):null;
      if(run===epoch)screen.innerHTML=teachersPage(info);
    } else {
      if(student)sid=config.sid;
      else if(!students.some(s=>s.sid===sid))sid=students[0]?.sid;
      if(!sid){screen.innerHTML=covers.length?coverPanel():panel('学员档案',empty('暂无已启用的学员。'),admin?btn('page','管理学员规划','rules'):'');return;}
      const profile=await get(qsid());
      if(run!==epoch)return;
      if(!profile.subjects.some(s=>s.subject===subject))subject=profile.subjects[0]?.subject??'';
      ctx={profile};
      if(!subject){screen.innerHTML=empty('尚未设置个人科目，请先在原学员管理中设置。');return;}
      const scope=query({sid,subject});
      const data=await Promise.all([
        get(qsid()+'/today'),get('/tasks'+query({sid,compact:1,backlog:1})),get('/stats'+scope),
        profile.subjects.some(s=>s.subject==='math')?get(qsid()+'/paper'):null,
        get(qsid()+'/calendar'+query({subject:admin?subject:null})),
        student?[]:get('/slots'+scope+(coach&&subject==='math'?'&inventory='+enc(
          (profile.subjects.find(v=>v.subject===subject)?.targets||[]).map(v=>v.slotId).join(',')):'')),student?[]:get('/lessons'+scope),
        coach?get('/materials'+scope):[],coach?get('/stats'):null,coach?get('/tasks?compact=1'):[],coach?get('/five/day'+scope):null,
      ]);
      if(run!==epoch)return;
      [ctx.top,jobs,ctx.stats,board,calendar,slots,classes,drafts,ctx.all,ctx.allTasks,ctx.five]=data;
      backlog=jobs.filter(t=>t.day!==meta.today&&(student||t.subject===subject));
      jobs=jobs.filter(t=>t.day===meta.today);
      if(!board&&pane==='paper')pane='calendar';
      ctx.course=profile.subjects.find(s=>s.subject===subject);
      paintProfile();
      if(student&&!openedHomework&&document.querySelector('meta[name="five-special-eligible"]')){
        const url=new URL(location.href);
        const key=url.searchParams.get('homework');
        if(key&&url.searchParams.get('special')==='1'){
          openedHomework=true;
          url.searchParams.delete('homework');
          history.replaceState(history.state,'',url);
          const task=[...jobs,...backlog].find(t=>t.taskId===key&&t.state==='released'&&t.track==='teacher');
          if(task){try{await openTask(key);}catch(e){showError(e);}}
          else message('这份作业状态已更新，请核对作业列表。');
        }
      }
    }
  }catch(error){
    if(run===epoch)screen.innerHTML=panel('暂时无法加载',empty(error.message),btn('reload','重新加载'));
  }finally{if(run===epoch){screen.removeAttribute('aria-busy');if(coach)screen.inert=false;}}
}

const issueNames={missing_report:'课堂汇报超时',grade_backlog:'作业批改积压',recheck_backlog:'订正复批超时',variant_grade_backlog:'变式批改超时',off_target:'偏离推荐',missing_variants:'未配同类题',variants_needed:'待补同类题',unbound_target:'未绑定靶点',followup_invalid:'巩固排期待核对',uncleared:'旧错题未清',returned:'退回待补写',daily_open:'每日配额未完成',homework_late:'作业逾期未交',red_unresolved:'红灯待订正'};
function issueLine(v,remind) {
  return `<div class="line"><div class="grow"><b>${studentName(v.sid)} · ${sub(v.subject)}</b>
    <small>${esc(issueNames[v.kind]||v.kind)} · ${v.audience==='teacher'?'老师':'学生'} · ${v.overdueMinutes} 分钟${v.sent?' · 今日已模拟催办':''}</small></div>
    <div class="actions">${remind&&!v.sent&&(admin||v.audience==='student')?btn('nudge','模拟催办',v.issueKey):''}
    ${btn('jump','查看',v.sid+'|'+v.subject)}</div></div>`;
}
function overviewPage(d) {
  const queues=['quality','quantity'].map((k,i)=>{
    const rows=issues.filter(x=>x.axis===k);
    return panel((i?'量 · 完成与时限':'质 · 效果与靶点')+'　'+rows.length,rows.length?`<div>${rows.slice(0,7).map(r=>issueLine(r,false)).join('')}</div>`:empty('当前没有此类异常'),btn('issue-group','查看全部',k));
  }).join('');
  return `<div class="stack">${meters([['在训学员',d.activeStudents+' 人'],['排课 / 缺汇报',d.lessonCount+' / '+d.missingReports],['待核验',d.pendingVerification],['课堂偏离推荐',d.offTarget],['预估偏差',d.estimateStudents+' 人'],['待批 / 逾期',d.pendingGrades+' / '+d.overdue],['待审任务',d.pendingAuditStudents+' 人']])}
    ${d.issues.length?panel('任课与课表待核实',d.issues.map(i=>`<div class="line"><span class="grow">${studentName(i.sid)} · ${sub(i.subject)} · ${esc(({OWNER_MISSING:'缺任课老师',OWNER_AMBIGUOUS:'同科多师',RESERVATION_OWNER_MISMATCH:'课表与任课不符'})[i.code]||'待核实')}</span>${btn('jump','查看档案',i.sid+'|'+i.subject)}</div>`).join('')):''}
    ${estimates.overview(d)}<div class="duo">${queues}</div>${panel('课堂汇报 · 待核验',reportRows(reports.filter(r=>r.status==='pending')))}</div>`;
}
function reportRows(rs) {
  return rs.length?rs.map(r=>`<div class="line"><div class="grow"><b>${studentName(r.sid)} · ${sub(r.subject)} · ${esc(r.actualId)}</b>
    <small>第 ${r.rev} 版 · ${states[r.status]} · ${r.aligned==null?'需诊断':r.aligned?'靶点一致':'偏离推荐'}</small></div>
    ${btn('report',admin&&r.status==='pending'?'去核验':r.status==='returned'&&coach?'补写':'详情',r.lessonKey)}</div>`).join(''):empty('暂无课堂汇报');
}
function teachersPage(t) {
  if(!t)return empty('暂无任课老师');
  const rs=reports.filter(r=>r.teacherId===teacher);
  return `<div class="split"><aside class="panel"><h2>任课老师</h2><div class="roster">${staff.map(v=>btn('teacher',esc(v.name)+`<small>${v.studentCount} 名学员 · 今日 ${v.lessonCount} 节</small>`,v.tid,v.tid===teacher?'chosen':'')).join('')}</div></aside>
  <div class="stack">${panel(esc(t.name)+' · 今日一对一课表',t.schedule.length?t.schedule.map(s=>`<div class="line"><b>${hh(s.start)}–${hh(s.end)}</b><span class="grow">${studentName(s.sid)} · ${sub(s.subject)}</span>${btn('jump','学员档案',s.sid+'|'+s.subject)}</div>`).join(''):empty('今日无课'))}
  ${meters([['所带学员',t.studentCount],['待审任务',t.pendingAudit],['待核验汇报',rs.filter(r=>r.status==='pending').length],['已核验',rs.filter(r=>r.status==='approved').length]])}
  ${panel('所带学员',t.students.map(s=>`<div class="line"><b class="grow">${esc(s.name)}</b>${s.courses.map(c=>btn('jump',sub(c.subject)+' ›',s.sid+'|'+c.subject)).join('')}</div>`).join('')||empty('暂无已启用学员'))}
  ${panel('课堂汇报',reportRows(rs))}</div></div>`;
}
const fiveLabels=['','背诵','做题','考点过关','周测','错题复盘'];
function teacherPlan(){
  const rows=ctx.five?.series;
  if(!rows?.length)return '';
  return panel('调整今日自习 · '+sub(subject),rows.map(r=>`<div class="line"><div class="grow">
    <b>${fiveLabels[r.step]} · ${r.paused?'暂停推荐':r.pinned?'老师指定 '+r.refs.length+' 项':r.step===4&&!r.available?'未开考':r.submitted?'已提交':'建议 '+r.suggested+' / '+r.total+' 项'}</b>
    ${r.pool?`<small>Day ${r.d} · ${esc(r.chapters.join('、'))}</small>
    <small>原卷已学 ${r.learned}/${r.total} · ${r.active?'闭卷进行中':r.passed?'已正式过关':r.submitted?'已闭卷提交':'未闭卷'}</small>
    ${r.pinned?`<small>老师指定已学 ${r.selectedRead}/${r.refs.length} · ${r.refs.map(x=>'Day '+x.d+' #'+x.seq).join('、')}</small>`:''}`:''}
    <small>${esc(r.note)}</small></div>${r.pool?btn('five-pick','调整题量 / 换题 / 加练',r.step):''}</div>`).join(''),
    btn('five-pause',rows[0].paused?'恢复本科':'暂停本科'));
}
async function editFive(a,k){
  const r=ctx.five.series.find(x=>x.step===Number(k))||ctx.five.series[0];
  const payload={sid,subject,step:r.step,version:r.version};
  if(a==='five-pause'){
    await post('/five/day',{...payload,action:r.paused?'resume':'pause',note:r.note});
    return load();
  }
  const picks=new Set(r.refs.map(x=>x.id));
  popup(sub(subject)+' · '+fiveLabels[r.step]+'推荐',`<p>勾选优先练习的内容，可换题、减少题量或加练。正式闭卷沿用原卷。</p>
    <div class="actions">${btn('five-less','− 1')}${btn('five-more','＋ 1')}${btn('five-swap','换一道')}<b data-picked></b></div>
    ${r.pool.map(x=>check('ref','Day '+x.d+' · #'+x.seq+' '+esc(x.label),x.id,picks.has(x.id))).join('')}
    ${field('备注（选填）','note',r.note,'text','maxlength="160"')}`,async({note},fd)=>{
      const ids=fd.getAll('ref');
      if(!ids.length)throw Error('请至少选一项，或使用暂停本科。');
      await post('/five/day',{...payload,action:'pick',ids,note});
      return '推荐已更新';
    },'立即生效');
  const form=modal.querySelector('form'),inputs=[...form.querySelectorAll('[name=ref]')];
  const update=()=>form.querySelector('[data-picked]').textContent='已选 '+inputs.filter(i=>i.checked).length+' 项';
  form.onchange=update;
  form.onclick=e=>{
    const a=e.target.dataset.action;
    if(!['five-less','five-more','five-swap'].includes(a))return;
    e.stopPropagation();
    const on=inputs.filter(i=>i.checked),off=inputs.find(i=>!i.checked);
    if(a!=='five-less'&&!off)return message('本组已全选，可先减少一项。');
    if(a==='five-less'&&on.length<2)return;
    if(a!=='five-more'&&on.length)on.at(-1).checked=false;
    if(a!=='five-less')off.checked=true;
    update();
  };
  update();
}
async function fiveSwitch(id){
  const r=await get('/five/flags'+query({sid:id}));
  const flags=[['desk','新版五步学习台'],['daily','自动日更排程'],['signals','过程问题推送'],['brief','课前诊断讲义']];
  const signals={read_without_quiz:'已学未闭卷',review_due:'连续漏做复盘',week_late:'周测逾期'};
  popup('五步学习 · '+(id==='*'?'全局默认':registry.find(x=>x.sid===id)?.name),
    '<p>个人设置优先于全局默认。关闭学习台后，下一次进入使用原学习台，答卷仍可继续。</p>'+
    (id!=='*'&&r.version?check('inherit','改为跟随全局默认'):'')+
    flags.map(([key,t])=>check(key,t,'1',!!r[key])).join('')+
    field('参考分钟（留空沿用原预算）','minutes',r.minutes??'','number','min="1" max="570"')+
    '<h3>缺师 · 待分配</h3>'+ (r.unassigned.map(x=>`<p>${esc(x.name)} · ${sub(x.subject)} · ${esc(x.day)} · ${signals[x.kind]||'待关注'}</p>`).join('')||empty('暂无待分配问题')),
    async b=>{
      await post('/five/flags',{sid:id,version:r.version,inherit:!!b.inherit,minutes:b.minutes?Number(b.minutes):null,
        ...Object.fromEntries(flags.map(([key])=>[key,!!b[key]]))});
    });
}
function rulesPage(){
  return `<div class="stack">${panel('备考与作息',`<div class="duo"><div class="soft"><small>全局高考日</small><div class="large">${config.examDate}</div>距高考 ${config.exam.days} 天 · 预算 ${config.budget} 分钟</div>
    <div class="soft"><h3>在校可用 570 分钟</h3>08:30–12:30　14:00–18:30　19:30–20:30<small>午休和晚饭禁排，正课前保留 1 分钟。</small></div></div>`,
    btn('five-flags','五步学习 · 全局默认','*')+btn('config','修改全局配置')+btn('map','卷面落点设置'))}
    ${panel('学员规划 · '+registry.length+' 人',`<input id="lookup" placeholder="按学员名称搜索" aria-label="搜索学员">
    <div>${registry.map(s=>`<div class="line" data-search="${esc(s.name)}"><div class="grow"><b>${esc(s.name)}</b>
    <small>${s.startOn?'启动 '+s.startOn+' · 一轮结束 '+s.firstEnd:'尚未建立个人规划'}</small></div>
    <span class="tag ${s.enabled?'good':'gray'}">${s.enabled?'已启用':'沿用原系统'}</span>
    ${s.enabled?btn('five-flags','五步开关',s.sid):''}${btn('plan',s.version?'修改规划':'建立规划',s.sid)}</div>`).join('')||empty('暂无学员')}</div>`)}
  </div>`;
}
function issueMatch(i){
  return !issueFilter||i.axis===issueFilter||i.audience===issueFilter||issueFilter==='sent'&&i.sent;
}
function issuesPage(){
  const rows=issues.filter(issueMatch);
  return panel('待催办 · '+rows.length,`<div class="chips">${[['','全部'],['teacher','催老师'],['student','催学生'],['quality','质异常'],['quantity','量异常'],['sent','已催办']].map(([k,v])=>tab('issue-group',v,k,issueFilter)).join('')}</div>
    <small>仅记录模拟状态，不发送真实消息。北京时间每天同一事项最多一次。</small>
    <div>${rows.map(r=>issueLine(r,true)).join('')||empty('没有匹配的事项')}</div>`,btn('batch','模拟催办当前列表','','primary'));
}
function people() {
  const a=ctx.all;
  const hit=s=>filter==='daily'&&a?.dailyOpenSids?a.dailyOpenSids.includes(s.sid):!filter||ctx.allTasks.some(t=>t.sid===s.sid && t.state==='released' &&
    (filter==='daily'?t.track==='system'&&!t.submitted:t.pending||t.overdue));
  const list=students.filter(hit);
  return `<aside class="panel"><div class="between"><h2>${coach?'我的学员':'学员档案'}</h2>${btn('filter','全部')}</div>
    ${coach?`${btn('filter','每日配额未完 '+a.daily_open_people+' 人','daily',filter==='daily'?'active':'')}
    ${btn('filter','作业待我批改 '+a.pending+' 份 · 逾期 '+a.late+' 份','hw',filter==='hw'?'active':'amber')}`:''}
    ${coach&&a?.dailyOpenSids?'<small>未完人数按学生去重，含今日未交的系统任务、未暂停且有推荐的背诵或基础训练未交卷。</small>':''}
    <input id="lookup" placeholder="搜索学员" aria-label="搜索学员" value="${esc(search)}">
    <div class="roster">${list.map(s=>`<button data-action="person" data-key="${esc(s.sid)}" data-search="${esc(s.name)}" class="${sid===s.sid?'chosen':''}">
      ${esc(s.name)}<small>${esc(s.label||'一对一')} · ${s.courses.map(c=>sub(c.subject)).join(' / ')}</small>
      ${issues.some(i=>i.sid===s.sid)?'<span class="tag amber">有待办</span>':''}</button>`).join('')||empty('暂无匹配学员')}</div></aside>`;
}
function hero() {
  const p=ctx.profile,c=p.countdown;
  const total=p.total;
  const plan=ctx.course?.sprint;
  const goal=total?`${fmt(total.expected)} / ${fmt(total.target)} 分`:`${fmt(plan?.expected??ctx.course.expected)} / ${fmt(ctx.course.target)} 分`;
  return `<section class="hero"><div><small>${esc(p.name)} · ${esc(p.label||'一对一')}</small>
    <div class="large">距一轮结束 ${c.first.days} 天</div>
    <span class="exam">${c.first.ended?'本轮已结束 · ':''}距高考 ${c.exam.days} 天</span></div>
    <div><small>${teacherLabel()}${plan&&!total?'本阶段':''}预期 / 目标</small><b class="large">${goal}</b>
    ${plan&&!total?`<small>本阶段目标 ${plan.range?.join('–')??'已结束'} 分 · 卷面预估 ${fmt(ctx.course.expected)} 分</small>
    <small>数学自习 ${plan.minutes} 分钟/学习日 · 每周休 ${plan.rest} 天 · 优先题位 ${esc(plan.focus.join('、')||'暂无')}</small>`:''}
    <small>${total?`已覆盖 ${total.coveredSubjects}/${total.subjects} 科 · `:''}全天净自习时间 ${ctx.five?.summary?.net??p.schedule.netStudyMinutes} 分钟（扣除正课）</small>${total?.comparison?.alert?`<b>⚠ 全科预估偏差 ${Math.abs(total.comparison.delta)} 分 · 同口径 ${total.comparison.comparable} 科</b>`:''}</div></section>`;
}
function teacherLabel(){return coach?sub(subject)+' · ':'';}
function dual() {
  const v=ctx.stats;
  const groups=ctx.five?.series.filter(r=>r.pool);
  const active=groups?.filter(r=>!r.paused)||[];
  const summary=ctx.five?.summary;
  return `<div class="duo">${groups?.length?`<section class="track"><div class="between"><b>今日自习 · ${sub(subject)}</b><span class="tag">网站排程</span></div>
    <div>${active.length?'已闭卷 '+active.filter(r=>r.submitted).length+' / '+active.length+' 组 · 正式过关 '+active.filter(r=>r.passed).length+' 组':'今日暂停推荐'}</div>
    ${groups.map(r=>`<small>Day ${r.d} · ${fiveLabels[r.step]}已学 ${r.learned}/${r.total} ${r.step===1?'张':'题'}</small>`).join('')}
    <small>已学只计阅读。背诵和基础训练各按原卷算一组。</small>
    ${summary?`<small>全科今日已排建议时长 ${summary.minutes} 分钟 · 另有已排任务 ${summary.reserved} 分钟 · 参考目标 ${summary.budget} 分钟</small>`:''}</section>`:`<section class="track"><div class="between"><b>每日配额任务 · ${sub(subject)}</b>${track('system')}</div>
    <div>完成 <b>${v.daily_done} / ${v.daily}</b> 项 · 按时 ${pct(v.dailyOnTime)} · 自动绿灯 ${v.green}</div>
    <div class="between"><progress aria-label="每日任务完成度" value="${v.daily_done}" max="${v.daily||1}"></progress>${btn('stat','看明细 ›','system')}</div></section>`}
    <section class="track teacher"><div class="between"><b>我布置的作业 · ${sub(subject)}</b>${track('teacher')}</div>
    <div>今日已交 <b>${v.sent} / ${v.homework}</b> 份 · 已批 <b>${v.graded} / ${v.sent}</b> 份</div>
    <progress aria-label="作业已交进度" value="${v.sent}" max="${v.homework||1}"></progress>
    <div class="between"><small>待批 ${v.pending} · 逾期未交 ${v.late}</small>${btn('grade-list','去批改 ›')}</div></section></div>`;
}
function subjectBar() {
  return `<div class="chips">${ctx.profile.subjects.map(c=>tab('subject',sub(c.subject),c.subject,subject)).join('')}</div>`;
}
function coverPanel(){
  return panel('临时代课 · 仅本节',covers.map(l=>`<div class="line"><b class="grow">${esc(l.name)} · ${sub(l.subject)} · ${l.day} ${hh(l.start)}–${hh(l.end)}</b>${btn('report','课堂汇报',l.lessonKey)}</div>`).join(''));
}
function targetStock(id){
  const n=slots.find(s=>s.id===id)?.stock;
  if(!n)return '';
  return n.blocked?'<small>暂无已审核专项题</small>':
    `<small>同范围资源：${n.cards} 张背诵卡 · ${n.foundation} 道基础题 · ${n.bank} 道常规题</small>
    <small>同题型候选：${n.same} 道　其他题型：${n.other} 道</small>`;
}
function coachHeader() {
  const appointments=ctx.profile.schedule.lessons.filter(l=>l.subject===subject);
  const hint=appointments.map(l=>hh(l.start)+'–'+hh(l.end)).join('、')||'今日自习';
  const targets=(ctx.course.targets||[]).filter(s=>s.number!==19);
  return `<section class="panel">${subjectBar()}<b>${sub(subject)} · ${appointments.length?'今日正课 ':''}${hint}</b>${dual()}
    ${subject==='math'?'<div data-sprint-teacher></div>':''}
    <div class="toolbar">${btn('lesson-list','提交课堂汇报')}${btn('assign','布置作业','','primary')}
    ${btn('grade-list','收作业 · 评改　待评 '+ctx.stats.pending)}${btn('material','投喂专属资料')}</div>
    ${drafts.length?`<div class="chips"><small>私人草稿</small>${drafts.map(d=>btn('draft',esc(d.title),d.materialId)).join('')}</div>`:''}
    ${targets.length?`<div class="soft"><h3>提分靶点候选 · 供老师选题</h3><small>${ctx.course.sprint?'按总规划师本阶段主攻范围推荐':'按卷面提分空间推荐'}，发布专项后才会出现在学生作业里。下方数量是练习建议。</small>${targets.map(v=>`<div class="line"><div class="grow"><b>T${v.tier} · ${esc(v.slotId)} ${esc(v.topic)}${v.skill!==v.topic?' · '+esc(v.skill):''}${ctx.course.sprint?.notes[v.slotId]?' · '+esc(ctx.course.sprint.notes[v.slotId]):''}　${v.gain==null?'待测 · 满分 '+v.points:'可提 +'+v.gain} 分</b><small>建议练习：${v.cards} 张卡 · ${v.questions} 道题</small>${targetStock(v.slotId)}</div>${btn('assign','去布置专项',v.slotId)}</div>`).join('')}</div>`:''}</section>`;
}
function adminProfile() {
  const c=ctx.course,p=ctx.profile,kind=c.issue==='OWNER_AMBIGUOUS'?'多位老师，请核实':'未匹配老师';
  return `${panel('<span class="num">02</span>分科目标与现状',`<div class="duo">${p.subjects.map(v=>btn('subject',
    `<b>${sub(v.subject)} · ${esc(v.teacherName??'未匹配')}</b><small>预期 ${fmt(v.expected)} / 目标 ${fmt(v.target)} · 差 ${fmt(v.gap)} 分 · ${scoreSource(v.source)}</small>${v.alert?'<span class="estimate-alert">预估偏差</span>':''}`,v.subject,'listbtn '+(subject===v.subject?'chosen':''))).join('')}</div>`,btn('plan','调整规划',sid))}
    ${panel('<span class="num">03</span>'+sub(subject)+' · 课表与课堂汇报',`<div class="chips">${p.schedule.lessons.map(b=>`<span class="tag">${hh(b.start)}–${hh(b.end)} ${b.busy?'占用':sub(b.subject)}</span>`).join('')||'今日自学自练'}</div>
      ${estimates.strip(c)}
      <div class="soft"><b>${esc(c.teacherName??kind)}</b> · 最提分靶点 ${esc(c.targets?.map(x=>x.slotId+' '+x.topic).join('、')||'暂无推荐')}</div>
      ${reportRows(reports.filter(r=>r.sid===sid&&r.subject===subject))}`)}
    ${panel('<span class="num">04</span>今日任务执行',statsView())}`;
}

const taskStatus=t=>t.state==='draft'?'草稿':t.state==='planned'?'待放行':t.pending?'已提交 · 待批改':t.overdue?'逾期未交':t.openCases?'待订正':t.light?lights[t.light]:'待完成';
const timeLabel=t=>t.segments.map(s=>`${hh(s.start)}–${hh(s.end)} · ${hh(s.due)} 截止`).join(' / ');
const bindingNote=t=>t.matchMode==='unverified'?'<span class="tag amber">原计分模式无法核实 · 不计卷面得分</span>':
  t.matchMode==='other'?'<span class="tag amber">非同题型 · 同模块巩固 · 不计卷面得分</span>':
  t.subject==='math'&&!t.slotId?'<small>自由作业 · 不计入卷面落点得分</small>':'';
function taskLine(t,mini=false) {
  return `<div class="line"><div class="grow"><b>${esc(t.title)}</b> ${track(t.track)}${bindingNote(t)}
    <small>${sub(t.subject)} · ${t.qty} 项 · ${t.minutes} 分钟 · ${taskStatus(t)}</small><small>${timeLabel(t)}</small></div>
    ${btn('task',t.state!=='released'?'查看':coach&&t.pending?'去评改':t.openCases?'订正':student&&!t.submitted?'立刻开始':'明细',t.taskId)}</div>`;
}
function topThree(){
  const params=new URLSearchParams(location.search);
  if(student&&document.querySelector('meta[name="five-special-eligible"][content="1"]')&&
     params.get('special')==='1'&&params.getAll('special').length===1){
    const today=jobs.filter(t=>t.state==='released');
    return panel('靶点专项与教师巩固','<a class="btn" href="/student/cockpit">返回今日自习</a>'+ (today.map(t=>taskLine(t)).join('')||empty('今日暂无已发布专项，可继续完成五步学习。')));
  }
  const v=ctx.top,all=v.subjects;
  if(!all.some(s=>s.subject===chip))chip='';
  const totals=all.find(s=>s.subject===chip)??v;
  const chosen=jobs.filter(t=>t.state==='released'&&(!chip||t.subject===chip));
  return panel('今日 Top 3 · 共 '+totals.mins+' 分钟',`
    <div class="chips">${tab('chip',`全部 ${v.units}项 · ${v.mins}分`,'',chip)}
    ${all.map(s=>tab('chip',`${sub(s.subject)} ${s.units}项 · ${s.mins}分`,s.subject,chip)).join('')}</div>
    <div class="trio">${v.cards.map((c,i)=>{
      const cells=c.cells.filter(x=>!chip||x.subject===chip);
      const sum=k=>cells.reduce((n,x)=>n+x[k],0);
      const tasks=chosen.filter(t=>t.card===c.card);
      return `<section class="quota ${tasks.length?'':'blank'}"><h3><span class="num">0${i+1}</span>${names[c.card]}</h3>
        <div class="between"><b class="large">${sum('units')} ${['次','张','题'][i]}</b><span>${sum('mins')} 分钟</span></div>
        <small>${cells.map(v=>`${sub(v.subject)[0]} ${v.units}(${v.mins}m)`).join(' · ')||'暂无配额'}</small>
        <small>${['优先处理未清错题','当日背诵与专属卡片','含老师指派的专项训练'][i]}</small>
        <footer>${tasks.map(t=>taskLine(t,true)).join('')||empty('今日暂无任务')}</footer></section>`;
    }).join('')}</div>`,coach?btn('stat','作业与资料统计',''):'');
}
function statsView() {
  const v=ctx.stats;
  const relevant=jobs.filter(t=>t.subject===subject && (!statFilter||t.track===statFilter||
    ({waiting:t.pending,late:t.overdue,fix:t.openCases>0})[statFilter]));
  return `${meters([['总按时率',pct(v.onTimeRate)],['自动过关率',pct(v.autoPass)],['作业达标率',pct(v.standardRate)],['红灯订正率',pct(v.correctionRate)]])}
    <div class="chips">${[['','全部'],['system','系统审核'],['teacher','老师批改'],['waiting','待评'],['late','逾期'],['fix','待订正']].map(([k,t])=>tab('stat',t,k,statFilter)).join('')}</div>
    <div>${relevant.map(t=>taskLine(t)).join('')||empty('没有匹配的任务')}</div>`;
}
const sections={single:'单选题',multi:'多选题',fill:'填空题',written:'解答题'};
let gain=false;
function paperView() {
  if(!board)return empty('未选择数学');
  return `<div class="between"><div><small>当前预期得分 · ${scoreSource(board.source)}</small>
    <b class="large">${fmt(board.expected)} / ${board.full}</b>
    <small>人工预填 ${board.manualCount}/${board.slots.length} 项 · ${fmt(board.manual)} 分${board.exam?' · 实测 '+board.exam.points+'/'+board.exam.full:''}</small></div>
    ${admin?btn('est-input','快捷录入','math','primary'):''}
    ${btn('gain',gain?'展示预期得分':'展示提分空间')}</div>
    ${board.exam&&board.mapped!==board.slots.length?`<div class="notice">原卷与落点匹配 ${board.mapped}/${board.slots.length} 项。整卷采用正式实测折算，未匹配分数不拆分。</div>`:''}
    <small>灯色反映日常练习，人工预估不改变过关记录。</small>
    <div class="legend">${Object.keys(lights).map(k=>`<span class="tag ${k}">${lights[k]} ${board.lights[k]}</span>`).join('')}</div>
    ${meters(Object.entries(board.tiers).map(([k,v])=>['T'+k+' '+['基础必拿','中档提分','综合突破'][k-1],fmt(v.expected)+' / '+v.full]))}
    ${Object.entries(board.sections).map(([k,s])=>`<h3>${sections[k]} · 满分 ${s.full} 分　<small style="display:inline">预期 ${fmt(s.expected)} 分</small></h3>
      <div class="slots">${board.slots.filter(v=>v.section===k).map(v=>btn('slot',
        `<b>${esc(v.slotId)} ${esc(v.topic)}</b><small>T${v.tier} · ${gain?'可提 '+fmt(v.gain):'预期 '+fmt(v.expected)+'/'+v.points} 分</small>${estimates.slotInfo(v)}`,v.slotId,v.light)).join('')}</div>`).join('')}
    <small>按新课标一卷常见落点定位提分优先级，实际成绩以阶段模考为准。</small>`;
}
function calendarView(){
  const days=calendar.days;
  if(!days.some(d=>d.date===pick))pick=days.some(d=>d.date===meta.today)?meta.today:meta.today<days[0].date?days[0].date:days.at(-1).date;
  const d=days.find(x=>x.date===pick);
  const month=pick.slice(0,7),ds=days.filter(d=>d.date.startsWith(month));
  const first=days.findIndex(d=>d.date===ds[0].date);
  const prev=days[first-1]?.date,next=days[first+ds.length]?.date;
  const dayClass=v=>v.date===meta.today?'active':v.records?.some(r=>r.dayType==='leave')?'amber':
    v.records?.some(r=>r.dayType==='rest')?'gray':v.date<meta.today&&v.jobs.length?
    v.jobs.every(j=>(j.grade||j.systemLight)==='green')?'green':'yellow':'';
  return `<div class="between">${prev?btn('date','‹ 上月',prev):'<span></span>'}<h3>${month}</h3>${next?btn('date','下月 ›',next):'<span></span>'}</div>
    <small>120 天倒排 · ${calendar.start} 至 ${calendar.endInclusive}　深绿为今天，浅绿已过关，黄色有遗留</small>
    <div class="soft"><b>${pick} · ${pick<meta.today?'历史记录':'学习安排'}　${d.jobs.reduce((n,j)=>n+j.minutes,0)} 分钟</b>
      ${d.jobs.map(j=>`<div class="line"><span class="grow">${sub(j.subject)} · ${names[j.card]} · ${esc(j.title)} ×${j.qty}
        <small>${j.number?`${j.number}${j.part?'('+j.part+')':''} ${esc(j.topic)} · T${j.tier}`:''} ${j.minutes} 分钟</small></span>
        ${j.grade||j.systemLight?light(j.grade||j.systemLight):j.submitted?'待批改':'未交'}</div>`).join('')||'<small>当日暂无已发布任务</small>'}</div>
    <div class="calendar">${'一二三四五六日'.split('').map(w=>`<small>${w}</small>`).join('')}
    ${'<span></span>'.repeat((new Date(ds[0].date).getUTCDay()+6)%7)}
    ${ds.map(v=>btn('date',v.date.slice(-2),v.date,dayClass(v)+(v.date===pick?' picked':''))).join('')}</div>`;
}
function paintProfile() {
  const screens=[...(board?[['paper','数学得分盘']]:[]),['calendar','120 天动态日历'],...(coach?[['stats','作业与资料统计']]:[])];
  const content=(admin?adminProfile():`${coach&&covers.length?coverPanel():''}${coach?coachHeader()+teacherPlan():''}${coach&&ctx.five&&!jobs.length?'':topThree()}`)+
    (backlog.length?panel('此前待处理 · 不计入今日配额',backlog.map(t=>'<small>'+esc(t.day)+'</small>'+taskLine(t)).join('')):'');
  screen.innerHTML=`<div class="${student?'':'split'}">${student?'':people()}<div class="stack">
    ${admin?'<h2><span class="num">01</span>成绩目标与排课</h2>':''}${hero()}${content}
    <section class="panel" id="analysis"><div class="chips">${screens.map(([k,t])=>tab('pane',t,k,pane)).join('')}</div>
    ${pane==='paper'?paperView():pane==='calendar'?calendarView():statsView()}</section>
    </div></div>`;
  if(coach&&ctx.five?.roi&&subject==='math'){
    const place=document.createElement('section'),who=sid;
    place.className='panel';
    screen.querySelector('.stack').prepend(place);
    import('./roi-work.js').then(m=>{if(place.isConnected)m.mountROI(place,'teacher',who,null,openTask).refresh();}).catch(()=>{});
  }
  if(coach&&subject==='math'){
    const place=screen.querySelector('[data-sprint-teacher]'),who=sid;
    if(place)import('./sprint-panel.js').then(m=>{if(place.isConnected)m.teacherTrial(place,who);}).catch(()=>{});
  }
  if(coach&&ctx.five){
    const host=document.createElement('div'),who=sid,course=subject;
    screen.querySelector('.stack #analysis')?.before(host);
    import('./target-actions.js').then(m=>m.teacherTargets(host,who,course,load)).catch(()=>{});
  }
  if(search)applySearch();
}
function applySearch(){
  document.querySelectorAll('[data-search]').forEach(el=>el.style.display=el.dataset.search.includes(search)?'':'none');
}

function configForm() {
  const day=config?.examDate??meta.defaultExamDate;
  popup('全局高考日与预算',field('高考日期','examDate',day,'date')+field('默认学习预算（分钟）','budget',config?.budget??80,'number','min="1" max="570" required'),
    async b=>{
      b.budget=Number(b.budget);
      const p=await post('/config/preview',b);
      if(!confirm(`确认全局高考日 ${p.examDate}、默认预算 ${p.budget} 分钟？`))return false;
      await post('/config',{...b,previewVersion:p.previewVersion,confirmToken:p.confirmToken},'PUT',{'If-Match':String(p.previewVersion)});
    },'预览并保存');
}
async function planForm(id) {
  const r=await get('/students/'+enc(id)+'/plan');
  const start=r?.startOn??meta.today;
  popup('学员规划 · '+studentName(id).replaceAll('&amp;','&'),field('启动日期','startOn',start,'date')+
    field('个人一轮结束日','firstEnd',r?.firstEnd??plus(start,120),'date',`required max="${config.examDate}"`)+
    `<small>新规划按启动日加 120 个自然日计算，可手动修改，高考日为 ${config.examDate}。</small>`+
    field('一对一标签','label',r?.label??'','','maxlength="28"')+field('个人总目标分','goalTotal',r?.goalTotal??'','number','min="1" max="1000"')+
    check('enabled','启用总规划指挥舱 · 开放全部授权功能','on',r?.cockpitEnabled)+
    '<div class="notice">关闭时保持原工作台，保留历史记录。开启前请核准任课和个人选科。</div>',
    async b=>{
      const enabled=b.enabled==='on';
      if(enabled!==!!r?.cockpitEnabled&&!confirm(`确认${enabled?'启用':'关闭'}该学员的指挥舱？`))return false;
      await post('/students/'+enc(id)+'/plan',{startOn:b.startOn,firstEnd:b.firstEnd,cockpitEnabled:enabled,
        label:b.label||null,goalTotal:b.goalTotal?Number(b.goalTotal):null},r?'PATCH':'PUT',r?{'If-Match':String(r.planVersion)}:{'If-None-Match':'*'});
    });
  const f=modal.querySelector('form');
  let manual=!!r;
  f.elements.firstEnd.oninput=()=>manual=true;
  f.elements.startOn.onchange=e=>{if(!manual&&e.target.value)f.elements.firstEnd.value=plus(e.target.value,120);};
}
function mapForm() {
  popup('发布正式卷面落点',select('学科','subject',Object.entries(subjects),'math')+
    '<small>数学按 19 题、27 个落点一次发布，仅建立卷面结构，不生成成绩。其他科目逐题添加。</small>'+
    '<div id="custom-slot" class="stack"></div>',async b=>{
      if(!confirm('确认发布卷面落点？已有记录不会覆盖。'))return false;
      await post('/slots',{...b,confirmed:true,points:+b.points,number:+b.number,tier:+b.tier});
    },'确认发布');
  modal.querySelector('[name=subject]').onchange=e=>$('#custom-slot').innerHTML=e.target.value==='math'?'':field('题号','number',1,'number')+
    field('板块','topic')+field('满分','points',6,'number')+field('T 档位','tier',1,'number');
}

function slotSelect(id) {
  return select('绑定题号与知识点','slotId',[['none','暂不绑定落点'],...slots.map(s=>[s.id,`${s.id} ${s.topic}${s.skill&&s.skill!==s.topic?' · '+s.skill:''} · T${s.tier}`])],id||'none');
}
function scheduling(){
  return `<div class="duo">${select('日期','day',[[meta.today,'今天'],[plus(meta.today,1),'明天']])}${field('预计用时（分钟）','minutes',15,'number','min="1" max="570" required')}</div>
    <label>安排自习时段与截止点<select name="range" required></select></label><small id="capacity"></small>`;
}
async function bindSchedule(form,coverKey=null,scope={sid,subject}){
  const day=form.elements.day;
  const update=async()=>{
    const value=day.value;
    form.elements.range.innerHTML='';
    const info=form.querySelector('#capacity');
    info.textContent='核对课表…';
    try{
      const r=await get(coverKey?'/cover'+query({lessonKey:coverKey,date:value}):'/students/'+enc(scope.sid)+'/availability'+query({date:value,subject:scope.subject}));
      if(value!==day.value)return;
      form.schedule=r;
      form.elements.range.innerHTML=options(r.gaps.flatMap((g,i)=>g.free.map(([a,b])=>[`${i}:${a}`,`${hh(a)}–${hh(b)} · ${b-a}分 · ${hh(g.dueMinute)}截止`])));
      info.textContent=`课外剩余 ${r.remaining} 分钟 · 已排 ${r.used} / 预算 ${r.budget} 分钟`;
    }catch(e){if(value===day.value)info.textContent=e.message;}
  };
  day.onchange=update;
  await update();
}
function timing(b,form) {
  const [index,start]=b.range.split(':').map(Number),g=form.schedule.gaps[index];
  return {day:b.day,start,windowKey:g.windowKey,minutes:+b.minutes,dueMinute:g.end,scheduleVersion:form.schedule.scheduleVersion,mode:'add'};
}
function catalogFields(){
  return `<div id="choose"><label id="catalog-label">来源日期序号<input type="number" min="1" max="120" value="1" name="dayIndex"></label>
    <div class="catalog-mode"></div><div class="catalog-note" aria-live="polite"></div>
    <div id="items" class="checkboxes">正在读取题目…</div></div>`;
}
// The standalone cockpit does not load the workbench's ClassroomKit.
let catalogMath;
async function typesetCatalog(root){
  const formulas=root.querySelectorAll('[data-tex]');
  if(!formulas.length)return;
  if(!catalogMath){
    const vendor='/public/vendor/katex-0.19.1';
    const style=document.createElement('link');
    style.rel='stylesheet';style.href=vendor+'/katex.min.css';document.head.append(style);
    catalogMath=import(vendor+'/katex.min.js').then(m=>m.default).catch(()=>null);
  }
  const katex=await catalogMath;
  if(!katex)return;
  for(const span of formulas){
    if(!span.isConnected||!span.hasAttribute('data-tex'))continue;
    const raw=span.textContent;
    span.removeAttribute('data-tex');
    const n=raw.startsWith('$')&&!raw.startsWith('$$')?1:2;
    try{katex.render(raw.slice(n,-n),span,{trust:false,strict:'ignore',maxExpand:500,maxSize:40,throwOnError:true});}
    catch{span.textContent=raw;}
  }
}
function catalogLabel(value){
  return '<span class="catalog-label">'+String(value).split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|(?<!\\)\$[^$\n]+?(?<!\\)\$)/u)
    .map((p,i)=>i%2?'<span data-tex>'+esc(p)+'</span>':esc(p).replaceAll('{{blank}}',' _____ ')).join('')+'</span>';
}
async function bindCatalog(form,source,extra={},scope={sid,subject},coverKey=null){
  const root=form.querySelector('#items'),el=form.elements.dayIndex;
  const target=form.elements.slotId||form.elements.actualId;
  const modes=form.querySelector('.catalog-mode'),note=form.querySelector('.catalog-note');
  const submit=form.querySelector('[type=submit]');
  let seq=0,ready=false;
  form.refreshCatalogSubmit=()=>{submit.disabled=!ready&&(!form.elements.attach||form.elements.attach.checked);};
  const lockedOther=scope.matchMode==='other';
  const reload=async(mode=lockedOther?'other':'same',offset=0)=>{
    const request=++seq;
    const slotId=target?.value==='none'?null:target?.value??extra.slotId;
    const kind=form.elements.source?.value||source;
    const bound=scope.subject==='math'&&!!slotId;
    const blocked=bound&&/^19\(/.test(slotId);
    const bank=bound&&kind==='assignment'&&!extra.caseId&&!blocked;
    const dayBased=['recite','foundation'].includes(kind)&&!bound;
    el.disabled=!dayBased;
    el.parentElement.style.display=dayBased?'grid':'none';
    form.matchMode=extra.caseId?extra.matchMode:bank?mode:'same';
    ready=false;form.refreshCatalogSubmit();
    if(!offset)root.textContent='正在读取题目…';
    form.querySelector('.catalog-more')?.remove();
    modes.innerHTML=bank&&!lockedOther?['same','other'].map((key,i)=>`<button type="button" data-match="${key}" aria-pressed="${key===mode}" class="${key===mode?'active':''}">${i?'同模块其他题型巩固':'同题型专项'}</button>`).join(''):'';
    note.classList.toggle('notice',bank&&mode==='other');
    note.textContent=bank&&mode==='other'?'非同题型 · 同模块巩固，练习和订正均不计入卷面落点得分。':
      extra.caseId?(extra.matchMode==='unverified'?'原计分模式无法核实，本次订正不计卷面得分。':extra.matchMode==='other'?'非同题型 · 同模块巩固，订正不计入卷面得分。':'仅显示符合原题节点与原任务范围的题目。'):
      !slotId?'自由作业 · 不计入卷面落点得分。':bound&&kind!=='assignment'?'只显示已匹配此落点的内容。':'';
    form.parentElement.querySelector('.error')?.replaceChildren();
    if(blocked){root.innerHTML=empty('暂无已审核专项题');return;}
    const current=()=>seq===request&&form.isConnected&&modal.open;
    try{
      const params={slotId,matchMode:form.matchMode,offset};
      const items=coverKey?(await get('/cover'+query({lessonKey:coverKey,...params}))).items:
        await get('/catalog'+query({...scope,source:kind,dayIndex:dayBased?el.value:undefined,...extra,...params}));
      if(!current())return;
      const html=items.map(r=>check('items',scope.subject==='math'?catalogLabel(r.label):esc(r.label),r.key)).join('');
      if(!offset)root.innerHTML=html||empty(extra.caseId?'暂无同节点可用题，请核对原题的知识点标注。':
        bound?(mode==='same'?'暂无匹配专项题':'暂无同模块其他题型'):'本科暂无可选内容');
      else root.insertAdjacentHTML('beforeend',html);
      void typesetCatalog(root);
      if(bound&&items.length===80){
        const more=document.createElement('button');
        more.type='button';more.textContent='加载更多';more.className='catalog-more';
        more.onclick=()=>reload(mode,offset+items.length);root.after(more);
      }
      ready=!!root.querySelector('[name=items]');
    }catch(e){if(current())root.textContent=e.message;}
    finally{if(current())form.refreshCatalogSubmit();}
  };
  modes.onclick=e=>{const key=e.target.closest('[data-match]')?.dataset.match;if(key&&key!==form.matchMode)reload(key);};
  if(target)target.onchange=()=>reload();
  if(form.elements.source)form.elements.source.onchange=()=>reload();
  el.onchange=()=>reload();
  await reload();
}
function selectedItems(fd) {
  const keys=fd.getAll('items');
  if(!keys.length)throw Error('请至少选择一道题或一张卡。');
  return keys;
}
async function assignment(slotId='',material=null,conversion='') {
  const cards=conversion==='recite';
  const types=[['assignment','课堂专项 · 老师批改'],['recite','100 天背诵 · 系统审核'],['foundation','120 天基础题 · 系统审核'],['review','错题复盘 · 系统审核']];
  popup(material?'资料转为今日任务':'布置任务 · '+sub(subject),
    (material?`<div class="soft">${esc(material.title)} · ${cards?'背诵卡 · 系统审核':'练习 · 老师批改'}</div>`:select('任务类型','source',types))+
    field('任务名称','title',material?.title??'')+slotSelect(slotId)+(cards?`<b>背诵卡 ${material.rules.length} 张</b>`:catalogFields())+
    scheduling(),async (b,fd,form)=>{
      const itemKeys=cards?material.rules.map(r=>r.key):selectedItems(fd);
      const data={sid,subject,title:b.title,matchMode:form.matchMode??'same',...timing(b,form),itemKeys,qty:itemKeys.length,slotId:!b.slotId||b.slotId==='none'?null:b.slotId,
        ...(material?{conversion,materialId:material.materialId}:{source:b.source})};
      const p=await post('/tasks/preview',data);
      if(!confirm(`${p.warning?'超出学习预算，确认加练？':'确认发布？'}\n${p.qty} 项 · ${p.minutes} 分钟 · 当日 ${p.used}/${p.budget} 分钟`))return false;
      await post('/tasks',{...data,confirmToken:p.confirmToken});
      return '任务已发布';
    },'预览并发布');
  const f=modal.querySelector('form');
  if(cards&&subject==='math'){
    f.elements.slotId.value='none';f.elements.slotId.disabled=true;
    f.elements.slotId.after(document.createTextNode('自编卡未核准落点，仅作自由练习，不计入卷面得分。'));
  }
  await Promise.all([bindSchedule(f),!cards&&bindCatalog(f,'assignment')]);
}
async function materialForm(m) {
  const existing=!!m;
  const topics=await get('/topics'+query({sid,subject}));
  popup(existing?'修改草稿与指派':'投喂专属资料',
    (existing?`<div class="soft copy">${esc(m.title)} · ${esc(m.body||m.link)}</div>`:
      select('资料类型','kind',[['text','文本'],['link','HTTPS 链接']])+field('标题','title')+ph('body','正文或链接'))+
      select('转化用途','conversion',[['recite','背诵卡 · 系统审核'],['practice','练习题 · 老师批改']])+
      select('背诵卡同类题知识点','topic',[['none','暂未绑定'],...topics.map(r=>[r.id,r.title])],m?.rules[0]?.topic)+
      `<label>背诵规则 · 每行一张卡<textarea name="rules" placeholder="标准答案 | 采分点一、采分点二">${esc(m?.rules.map(r=>r.answer+' | '+r.points.join('、')).join('\n'))}</textarea></label>
      <small>缺标准答案或采分点时仅保存私人草稿，不转入待批队列。</small>
      ${check('publish','保存后选择自习时段并指派')}`,async b=>{
        const rules=b.rules.split('\n').filter(x=>x.trim()).map((line,i)=>{
          const [answer,points='']=line.split('|');
          return {key:m?.rules[i]?.key??'material-'+crypto.randomUUID(),topic:b.topic==='none'?subject:b.topic,answer:answer.trim(),points:points.split(/[、,，]/).map(x=>x.trim()).filter(Boolean)};
        });
        const data=existing?await post('/materials/'+m.materialId,{version:m.version,rules},'PATCH'):
          await post('/materials',{sid,subject,title:b.title,rules,kind:b.kind,...(b.kind==='text'?{body:b.body}:{link:b.body})});
        if(!b.publish)return '私人草稿已保存';
        if(b.conversion==='recite'&&(!rules.length||rules.some(r=>!r.answer||!r.points.length)))return '标答或采分点不完整，已存入私人草稿';
        await assignment('',data,b.conversion);
        return false;
      },'保存资料');
}
function promptView(p) {
  return `<div class="soft copy">${esc(p.prompt)}${Array.isArray(p.options)?p.options.map(o=>'<small>'+esc(typeof o==='string'?o:o.text)+'</small>').join(''):''}</div>`;
}
async function openTask(id){
  const path='/tasks/'+enc(id);
  const t=await get(path);
  const desc=`<div class="between">${track(t.track)}<b>${taskStatus(t)}</b></div><small>${esc(timeLabel(t))}</small>`;
  const m=t.materialId&& (student||t.state==='released')&&!admin?await get('/materials/'+t.materialId):null;
  const remarks=student?'':(t.note?`<p class="copy">任务备注　${esc(t.note)}</p>`:'')+
    (t.withdrawReason?`<p class="copy">撤回原因　${esc(t.withdrawReason)}</p>`:'');
  const body=desc+bindingNote(t)+remarks+(m?`<div class="soft copy">${esc(m.body||m.link)}</div>`:'')+(t.prompts??[]).map(promptView).join('')+
    (t.answer?`<div class="copy"><b>学生回答</b>\n${esc(t.answer)}</div>`:'')+
    (t.openCases?btn('correction','查看逐题订正',id):'');
  if(coach&&t.state!=='released'){
    popup(t.title,body+btn('publish','发布任务',id));return;
  }
  if(coach&&t.pending){
    popup(t.title,body+select('评改结果','light',[['green','绿灯 · 通过'],['yellow','黄灯 · 补漏'],['red','红灯 · 订正']])+
      (t.round===1?`<div>首批红灯须勾选错题${t.itemKeys.map((k,i)=>check('wrongKeys','第 '+(i+1)+' 题',k)).join('')}</div>`:'')+
      ph('feedback','评语',false),async (b,fd)=>{
        await post(path+'/grades',{receipt:t.receipt,round:t.round,light:b.light,feedback:b.feedback,
          wrongKeys:b.light==='red'?fd.getAll('wrongKeys'):[]});
      },'确认批改');
  } else if(student && (!t.receipt||t.openCases>0&&t.light!=='green'&&!t.pending)){
    const round=t.round+1;
    if(t.track==='teacher')popup(t.title,body+ph('answer',t.receipt?'订正内容':'我的回答'),async b=>{
      await post(path+'/submissions',{answer:b.answer,round});return '已提交，等待老师批改';
    },'提交作业');
    else if(m)popup(t.title,body+t.itemKeys.map((k,i)=>ph('a'+i,'第 '+(i+1)+' 张背诵')).join(''),async b=>{
      await post(path+'/submissions',{round,answers:Object.fromEntries(t.itemKeys.map((k,i)=>[k,b['a'+i]]))});
    },'提交核验');
    else popup(t.title,body+`<p>在原练习页完成闭卷作答与自查，返回后同步本次正式成绩。</p>`+
      link('/student?'+({recite:'task=art-100d',foundation:'task=art-120d',review:'view=review'})[t.source],'打开原练习页 ↗').replace('<a ','<a target="_blank" rel="noopener" '),async()=>{
        const r=await post(path+'/submissions',{round,useEvidence:true});
        return `已同步 · ${lights[r.light]} · ${r.correct}/${r.total}`;
      },'同步作答凭证');
  } else popup(t.title,body+(t.light?light(t.light):'')+
    (coach&&!t.receipt?btn('withdraw','撤回任务',id):''));
}
let variants=[];
async function openCorrections(id){
  const path='/tasks/'+enc(id)+'/corrections';
  const list=await get(path);
  variants=[];
  popup('逐题订正',`<p>原题订正确认后，至少两道不同同类题全部绿灯，才能闭环。</p>`+list.map((v,i)=>{
    const todo=v.correctedAt&&!v.closed&&coach?btn('variants','配同类题',id+'|'+v.caseId):'';
    const rows=v.variants.map(q=>{
      const j=variants.push({...q,path:path+'/'+v.caseId+'/variants'})-1;
      const action=student&&(!q.resultRef||['yellow','red'].includes(q.light))?btn('answer-variant','作答',j):coach&&q.resultRef&&!q.light?btn('mark-variant','评改',j):'';
      return `<div class="line"><span class="grow">${esc(q.prompt)}${q.answer?`<small>${esc(q.answer)}</small>`:''}</span>${q.light?light(q.light):q.resultRef?'待批':'未做'}${action}</div>`;
    }).join('');
    return `<div class="soft"><div class="between"><b>错题 ${i+1} · ${v.closed?'已闭环':v.correctedAt?'同类题核验':'原题待订正'}</b>${todo}</div>
      <small>绿灯 ${v.greens}/${v.expectedQty} 道</small>${rows}</div>`;
  }).join(''));
}
async function variantForm(key){
  const [id,caseId]=key.split('|');
  const original=await get('/tasks/'+enc(id));
  popup('配套同类题',`<small>请选择相同知识节点的不同题目。每道错题至少需要 2 道全绿。</small>`+catalogFields(),async(b,fd)=>{
    await post('/tasks/'+id+'/corrections/'+caseId+'/variants',{questionRefs:selectedItems(fd)});
  },'确认投喂');
  await bindCatalog(modal.querySelector('form'),'assignment',
    {taskId:id,caseId,slotId:original.slotId,matchMode:original.matchMode},{sid:original.sid,subject:original.subject});
}

async function viewReport(k) {
  const path='/lessons/'+enc(k)+'/report';
  const r=await get(path),b=r.booking,v=r.history.at(-1);
  const name=b.recommended?`${b.recommended.slotId} ${b.recommended.topic}`:'无历史推荐，请注明诊断依据';
  const summary=`<div class="soft"><strong>${studentName(b.sid)} · ${sub(b.subject)} · ${b.day}</strong>
    <small>${hh(b.start)}–${hh(b.end)}　推荐 ${esc(name)}</small></div>`;
  if(coach && (!v||r.status==='returned')) {
    const cover=b.cover?await get('/cover'+query({lessonKey:k})):null;
    const choices=cover?.slots??await get('/slots'+query({sid:b.sid,subject:b.subject}));
    if(!choices.length){popup('课堂汇报',summary+empty('请联系管理员先发布本科卷面落点。'));return;}
    const target=v?.actualId??b.recommended?.slotId;
    const opts=choices.map(s=>[s.id,s.id+' '+s.topic+(s.skill&&s.skill!==s.topic?' · '+s.skill:'')+' · '+s.points+' 分']);
    const old=v?.task,attach=!old;
    const errors=b.wrong.map((w,i)=>{
      const prior=v?.wrong.find(x=>x.caseId===w.caseId);
      return `<div class="soft">${check('fixed'+i,`已清理 · ${esc(w.wrongKey)}`,'ok',prior?.cleared)}
        <div class="duo">${field('配套变式数','v'+i,prior?.variants??0,'number','min="0" required')}${field('当堂通过数','p'+i,prior?.passed??0,'number','min="0" required')}</div></div>`;
    }).join('');
    popup(v?'退回补写':'提交课堂汇报',summary+(v?`<div class="notice">退回原因　${esc(v.reason)}</div>`:'')+
      '<h3>质 · 靶点与效果</h3>'+select('实讲题号','actualId',opts,target)+field('偏离原因 / 无推荐时的诊断依据','deviationReason',v?.deviationReason??'','text','')+
      ['before','after'].map((key,i)=>`<div class="duo">${select((i?'课后':'课前')+'灯色',key+'Light',Object.entries(lights),v?.[key+'Light']??(i?'green':'gray'))}
      ${field('预计得分',key+'Points',v?.[key+'Points']??0,'number','min="0" required')}</div>`).join('')+
      field('达到的效果','effect',v?.effect)+`<h3>量 · 清错与遗留</h3>${errors||empty('课前无积压红灯')}`+
      field('遗留问题','residual',v?.residual??'','text','')+
      (r.currentFollowup?bindingNote(r.currentFollowup):'')+
      (old?`<small>原任务 · ${esc(old.title)}，${old.minutes} 分钟。不调整时保留原任务。</small>`:'')+
      check('attach',old?'调整原巩固任务':'布置课后巩固任务','1',attach)+
      `<fieldset id="followup" class="stack" style="border:0;padding:0;margin:0">
      ${field('任务名','title',old?.title??'课后巩固')}${catalogFields()}${scheduling()}</fieldset>`,
      async(data,fd,f)=>{
        const wrong=b.wrong.map((w,i)=>({caseId:w.caseId,cleared:!!data['fixed'+i],variants:+data['v'+i],passed:+data['p'+i]}));
        const payload={bookingVersion:r.bookingVersion,actualId:data.actualId,deviationReason:data.deviationReason,
          beforeLight:data.beforeLight,afterLight:data.afterLight,beforePoints:data.beforeLight==='gray'?null:+data.beforePoints,
          afterPoints:data.afterLight==='gray'?null:+data.afterPoints,effect:data.effect,residual:data.residual,wrong,
          variants:wrong.reduce((n,x)=>n+x.variants,0),passed:wrong.reduce((n,x)=>n+x.passed,0)};
        if(data.attach){
          const keys=selectedItems(fd);
          payload.followup={title:data.title,matchMode:f.matchMode,qty:keys.length,itemKeys:keys,...timing(data,f),
            version:r.currentFollowup?.version,reissue:r.currentFollowup?.state==='cancelled'};
        }
        const headers=v?{'If-Match':String(r.version)}:{'If-None-Match':'*'};
        const preview=await post(path+'/preview',payload,'POST',headers);
        if(preview.warning&&!confirm('本次会超出预算或重新发布已撤回任务，确认继续？'))return false;
        await post(path,{...payload,confirmToken:preview.confirmToken},'PUT',headers);
        return '已提交，等待管理员核验';
      },'提交汇报');
    const f=modal.querySelector('form');
    const toggle=()=>{const box=f.querySelector('#followup');box.disabled=!f.elements.attach.checked;box.style.display=box.disabled?'none':'grid';f.refreshCatalogSubmit?.();};
    f.elements.attach.onchange=toggle;toggle();
    const scope={sid:b.sid,subject:b.subject,matchMode:r.currentFollowup?.matchMode},coverKey=cover?k:null;
    await Promise.all([bindCatalog(f,'assignment',{},scope,coverKey),bindSchedule(f,coverKey,scope)]);
    return;
  }
  if(!v){popup('课堂汇报',summary+empty('尚未提交'));return;}
  const body=summary+(r.scheduleChanged?'<div class="manual-warning">课次已变更或作废，以下为原课次汇报。当前课表与提交时不一致，无法按新课次核验通过。</div>':'')+`<div class="chips">${[['bound','已绑定提分靶点'],['hasVariants','已配同类题'],['outsideLessons','任务排期合法']].map(([k,t])=>`<span class="tag ${r.checks[k]?'green':'red'}">${r.checks[k]?'✓':'×'} ${t}</span>`).join('')}</div>`+
    r.history.slice().reverse().map(row=>`<div class="soft"><h3>第 ${row.rev} 版 · ${states[row.status]}</h3>
      <p>实讲 ${esc(row.actualId)}　${esc(row.deviationReason||'')}</p>
      <p>${lights[row.beforeLight]} → ${lights[row.afterLight]} · ${fmt(row.beforePoints)} → ${fmt(row.afterPoints)} 分</p>
      <p>清错 ${row.wrong.filter(w=>w.cleared).length}/${row.wrong.length} 道 · 同类题 ${row.passed}/${row.variants} 道过关</p>
      <p>效果　${esc(row.effect)}</p><p>遗留　${esc(row.residual||'无')}</p>
      <small>${row.task?esc(row.task.title)+' · '+row.task.day+' · '+row.task.minutes+' 分钟':'无巩固任务'}</small>
      ${row.reason?`<p>退回原因　${esc(row.reason)}</p>`:''}</div>`).join('');
  if(admin&&r.status==='pending'&&!r.scheduleChanged){
    popup('课堂核验',body+select('核验决定','decision',[['approve','核验通过'],['return','退回补写']])+
      ph('reason','退回原因（退回时必填）',false),async d=>{
        if(d.decision==='return'&&!d.reason.trim())throw Error('请填写退回原因。');
        await post('/reports/'+r.reportId+'/verify',{...d,rev:r.rev},'POST',{'If-Match':String(r.version)});
      },'确认核验');
  } else popup('课堂汇报详情',body);
}

async function act(a,k){
  if(admin&&a==='five-flags')return fiveSwitch(k);
  if(coach&&['five-pause','five-pick'].includes(a))return editFive(a,k);
  if(admin&&a.startsWith('est-'))return estimates.act(a.slice(4),k,sid,ctx.course,board,ctx.profile);
  if(admin&&a.startsWith('hours-'))return manualPage.act(a.slice(6),k);
  switch(a){
    case 'reload':return load();
    case 'close':modal.close();return;
    case 'page':page=k;search='';filter='';issueFilter='';return load();
    case 'teacher':teacher=k;return load();
    case 'person':sid=k;subject='';chip='';pick='';break;
    case 'jump':[sid,subject]=k.split('|');page='student';search='';filter='';chip='';break;
    case 'subject':subject=k;chip='';statFilter='';break;
    case 'chip':chip=chip===k?'':k;return paintProfile();
    case 'filter':filter=filter===k?'':k;return paintProfile();
    case 'issue-group':page='issues';issueFilter=k;menu();screen.innerHTML=issuesPage();return;
    case 'config':return configForm();
    case 'plan':return planForm(k);
    case 'map':return mapForm();
    case 'pane':pane=k;paintProfile();$('#analysis').scrollIntoView({block:'start'});return;
    case 'date':pick=k;return paintProfile();
    case 'gain':gain=!gain;return paintProfile();
    case 'slot':{
      if(admin)return estimates.act('slot',k,sid,ctx.course,board,ctx.profile);
      const s=board.slots.find(x=>x.slotId===k);
      popup(`${k} ${s.topic}`,`<b>T${s.tier} · ${esc(s.skill)}</b>${light(s.light)}
        <p>预期 ${fmt(s.expected)} / ${s.points} 分　提分空间 ${fmt(s.gain)} 分</p>
        ${estimates.slotInfo(s)}${s.light==='gray'?empty('暂无已判定的绑定作答'):''}
        ${coach&&subject==='math'?btn('assign','布置专项',s.slotId):''}`);return;
    }
    case 'stat':statFilter=k;pane='stats';paintProfile();$('#analysis').scrollIntoView({block:'start'});return;
    case 'assign':return assignment(k);
    case 'material':return materialForm(null);
    case 'draft':return materialForm(await get('/materials/'+k));
    case 'task':return openTask(k);
    case 'grade-list':{
      const rows=[...jobs,...backlog].filter(t=>t.subject===subject&&t.track==='teacher'&&t.state==='released');
      popup('收作业 · 评改',(subject==='math'&&coach?'<p><a class="primary" href="/teacher/math-review?sid='+enc(sid)+'">数学拍照评改 · 逐点统计 →</a></p>':'')+(rows.sort((a,b)=>Number(b.pending)-Number(a.pending)).map(t=>taskLine(t)).join('')||empty('暂无作业')));return;
    }
    case 'correction':return openCorrections(k);
    case 'variants':return variantForm(k);
    case 'mark-variant':
    case 'answer-variant':{
      const v=variants[Number(k)],mark=a==='mark-variant';
      popup('同类题',promptView(v)+(mark?`<p>${esc(v.answer)}</p>`+select('评改','light',Object.entries(lights).slice(0,3)):ph('answer','作答')),
        async d=>{await post(v.path+(mark?'/grades':'/submissions'),{...d,receipt:v.resultRef,questionKey:v.questionKey});});
      return;
    }
    case 'publish':{
      const t=jobs.find(j=>j.taskId===k);
      await post('/tasks/'+k+'/publish',{version:t.version});
      modal.close();break;
    }
    case 'withdraw':{
      const reason=prompt('填写撤回原因');
      if(!reason)return;
      const t=[...jobs,...backlog].find(j=>j.taskId===k),data={reason,version:t.version};
      const p=await post('/confirmations',{...data,resourceId:k,operation:'withdraw'});
      if(!confirm('确认撤回未开始的任务？'))return;
      await post('/tasks/'+k+'/withdraw',{...data,confirmToken:p.confirmToken});
      modal.close();break;
    }
    case 'lesson-list':
      popup('选择一对一课次',classes.map(l=>`<div class="line"><b>${l.day} · ${hh(l.start)}–${hh(l.end)}</b>
      ${l.mappingRequired?'旧课待确认标识':btn('report','汇报 / 查看',l.lessonKey)}</div>`).join('')||empty('暂无已排课次'));return;
    case 'report':return viewReport(k);
    case 'nudge':
    case 'batch':{
      const rows=issues.filter(i=>(k?i.issueKey===k:issueMatch(i))&&!i.sent&&(admin||i.audience==='student'));
      if(!rows.length){message('暂无可催办项');return;}
      if(!confirm(`仅模拟催办 ${rows.length} 项，确认记录？`))return;
      const r=await post('/reminders',{issues:rows.map(({issueKey,sourceVersion})=>({issueKey,sourceVersion}))});
      message(`已模拟 ${r.simulated} 项，跳过 ${r.skipped} 项`);break;
    }
  }
  return load();
}
document.addEventListener('click',async event=>{
  const b=event.target.closest('[data-action]');
  if(!b||b.disabled)return;
  b.disabled=true;
  try{await act(b.dataset.action,b.dataset.key);}catch(error){showError(error);}finally{b.disabled=false;}
});
document.addEventListener('input',e=>{if(e.target.id==='lookup'){search=e.target.value;applySearch();}});
// Refresh the open teacher view without disturbing edits or grade dialogs.
let checking=false;
async function syncVisible(){
  if(!coach||page!=='student'||!sid||!subject||!ctx.five||checking||document.hidden||modal.open||
    screen.hasAttribute('aria-busy')||document.activeElement?.matches('input,textarea,select,[contenteditable]'))return;
  checking=true;
  const run=epoch;
  try{
    const scope=query({sid,subject});
    const five=await get('/five/day'+scope);
    if(run===epoch&&!modal.open&&!document.hidden&&
      !document.activeElement?.matches('input,textarea,select,[contenteditable]')&&
      JSON.stringify(five)!==JSON.stringify(ctx.five))await load();
  }catch{ /* Leave the usable screen intact during a temporary outage. */ }
  finally{checking=false;}
}
if(coach){
  window.addEventListener('focus',syncVisible);
  setInterval(syncVisible,30000);
}
document.addEventListener('visibilitychange',()=>{
  if(coach&&!document.hidden)void syncVisible();
  if((student||admin&&page==='student')&&!document.hidden&&!modal.open)load();
});
load();
