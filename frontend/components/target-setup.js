const dialog=document.getElementById('setup'),form=dialog.querySelector('form');
const keys=['desk','daily','signals','brief'];
const message=dialog.querySelector('[role=alert]');
const submit=form.querySelector('button[type=submit]');
let current,mode,busy=false;
function toggles(on){for(const k of keys)form.elements[k].checked=on;}
form.querySelector('[data-every]').onclick=()=>toggles(true);
form.querySelector('[data-none]').onclick=()=>toggles(false);
form.querySelector('[data-cancel]').onclick=()=>{if(!busy)dialog.close();};
dialog.oncancel=e=>{if(busy)e.preventDefault();};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-setup]');if(!b||busy)return;
  form.reset();message.textContent='';
  current=JSON.parse(b.closest('[data-options]').dataset.options);
  mode=b.dataset.setup;
  dialog.querySelector('h2').textContent=current.name+' · '+({on:'一键开通',off:'关闭回旧版',edit:'调整开关'})[mode];
  const edit=mode==='edit',off=mode==='off';
  form.querySelector('[data-settings]').hidden=!edit;
  form.querySelector('[data-budget]').hidden=off;
  form.querySelector('[data-note]').textContent=edit?'只调整此账号。开启学习台和排程后，学生可执行靶点任务。':
    off?'关闭此账号的四项功能。下次进入使用原学习台，保留规划、师生匹配、课表与作答记录。':
    '仅为此学生开启学习台、自动日更排程、过程问题推送和课前诊断讲义。';
  const note=form.querySelector('[data-subjects]');
  note.hidden=mode!=='on'||!current.inherits;
  note.textContent=note.hidden?'':'该生没有单独保存的选科。确认后将采用并保存现有学员资料的默认选科：'+current.inherits+'。';
  for(const k of keys)form.elements[k].checked=edit?!!current[k]:!off;
  form.elements.minutes.value=current.minutes??120;
  submit.textContent=off?'确认关闭':edit?'保存调整':'确认开通';
  dialog.showModal();
});
form.onsubmit=async e=>{
  e.preventDefault();if(busy||!current)return;
  const u=current;
  const start=u.startOn||u.anchor||form.dataset.today;
  const end=new Date(Date.parse(start)+120*86400000).toISOString().slice(0,10);
  const params={sid:u.sid,planVersion:u.planVersion,flagVersion:u.flagVersion,activate:!u.enabled,quick:mode,
    startOn:start,firstEnd:u.firstEnd||[end,form.dataset.exam].sort()[0],subjects:u.subjects,
    minutes:mode==='off'?u.minutes:form.elements.minutes.value?Number(form.elements.minutes.value):null};
  for(const k of keys)params[k]=form.elements[k].checked;
  message.textContent='';submit.disabled=true;busy=true;
  try{
    const r=await fetch('/api/v1/cockpit/five/setup',{method:'POST',headers:{'Content-Type':'application/json','Idempotency-Key':crypto.randomUUID()},body:JSON.stringify(params)});
    const v=await r.json();
    if(!r.ok){
      const codes={STALE_VERSION:'记录有变化，请刷新页面再操作。',SUBJECTS_REQUIRED:'无法确认选科，请先核对学员资料。',INVALID_DATE_ORDER:'请在总控指挥舱核对规划日期。',PLAN_AFTER_EXAM:'一轮结束日不能晚于高考日。'};
      throw Error(v.message||codes[v.error?.code]||'未保存，请刷新重试。');
    }
    dialog.close();
    location.reload();
  }catch(err){message.textContent=err.message;busy=false;submit.disabled=false;}
};
