const sources={manual:'人工预估',placement:'摸底实测',stage:'模考实测',locked:'人工锁定',practice:'练习折算',mixed:'人工与练习折算'};
export const scoreSource=v=>sources[v]||'未评估';
const statuses={in_progress:'摸底进行中',submitted:'已交卷 · 待评分',graded:'摸底已评分',self:'学生自评 · 未正式评分'};
const time=t=>t?new Date(t).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}):'—';
const abs=v=>Number(Math.abs(v).toFixed(2));
const title={single:'单选题',multi:'多选题',fill:'填空题',written:'解答题',total:'分科总分'};
export function estimateUI({get,post,query,sub,modal,popup,btn,esc,fmt,options,empty,message,studentName}){
  const alert=d=>`<span class="estimate-alert">预估偏差 ${abs(d)} 分</span>`;
  const cleared=()=>confirm('确认清空当前编辑范围的人工预填和锁定？实测成绩及练习记录将保留。')&&
    confirm('再次确认清空人工值？保存预估后生效。');
  function overview(d){
    if(!d.deviations?.length)return '';
    return `<details class="estimate-issues" open><summary>质 · 预估偏差　${d.estimateStudents} 人</summary>
      <small>按学员去重，独立于课堂偏离推荐。全科只比较两边均有完整分值的科目。</small>
      ${d.deviations.map(v=>`<div class="line"><div class="grow"><b>${studentName(v.sid)} · ${v.subject?sub(v.subject):'全科'}</b>
        ${v.delta!=null?alert(v.delta):''}${v.slots.length?`<small>题号 ${esc(v.slots.join('、'))} · ${v.slots.length} 处</small>`:''}</div>
        ${btn('jump','查看对比',v.sid+'|'+(v.subject||''))}</div>`).join('')}</details>`;
  }
  function strip(c){
    const p=c.placement,math=c.subject==='math';
    return `<div class="estimate-box"><div class="between"><div><b>入学摸底</b>　<span class="tag ${p?.status==='graded'?'good':'gray'}">${statuses[p?.status]||'待摸底'}</span>
      ${p?`<small>${esc(p.title)}${p.points!=null?' · '+p.points+' / '+p.full+' 分':''}</small>`:''}</div>
      <div class="actions">${!p||p.status==='in_progress'?btn('est-exam',p?'继续摸底卷':'进入摸底卷')+btn('est-copy','复制学生摸底链接'):''}
      ${p&&p.status!=='graded'?btn('est-status','查看交卷状态'):''}${c.report?btn('est-report','查看摸底报告'):''}</div></div>
      <div class="between"><div><b>预期 ${fmt(c.expected)} / ${c.full} 分</b>　<span class="tag good">${scoreSource(c.source)}</span>
      <small>人工 ${fmt(c.manual)}${math&&c.manual!=null&&c.delta===null?'（预填）':''} · 实测 ${fmt(c.measured)}${c.exam&&c.exam.full!==c.full?'（原卷 '+c.exam.points+' / '+c.exam.full+'，已折算）':''}</small>
      ${c.exam?`<small>${scoreSource(c.exam.purpose)} · ${esc(c.exam.title)} · ${time(c.exam.gradedAt)}</small>`:''}
      ${c.alert?alert(c.delta):''}</div>${btn('est-input',math?'快捷录入':'录入分科预估',c.subject)}</div></div>`;
  }
  function slotInfo(s){
    return `<small>${scoreSource(s.source)}</small>${s.manual!=null&&s.actual!=null?
      `<small>人工 ${s.manual} · 实测 ${s.actual}</small>`:''}${s.alert?alert(s.manual-s.actual):''}`;
  }
  function editor(sid,c,board,focus){
    const math=c.subject==='math';
    if(math&&board.unpublished)return popup('尚未发布',empty('请先在规划与规则中发布数学卷面落点。'));
    const slots=math?board.slots.filter(s=>!focus||s.slotId===focus):[{...c,slotId:'@total',topic:sub(c.subject),points:c.full,actual:c.measured,section:'total'}];
    const groups=[...new Set(slots.map(s=>s.section))];
    const markup=slots.map((s,i)=>{
      const opts=s.section==='multi'?[0,2,3,4,6]:['single','fill'].includes(s.section)?[0,s.points]:null;
      const name=math?s.slotId+' '+s.topic:sub(c.subject)+'总分';
      const input=opts?`<div class="score-picks">${opts.map(v=>`<label><input type="radio" name="score${i}" value="${v}" ${s.manual===v?'checked':''}><span>${v}</span></label>`).join('')}</div>`:
        `<input type="number" inputmode="numeric" aria-label="${esc(name)}人工预估" name="score${i}" min="0" max="${s.points}" step="1" value="${s.manual??''}" placeholder="0–${s.points}">`;
      return `<section class="score-edit" data-section="${s.section}" data-index="${i}">
        <div class="between"><b>${s.tier?'T'+s.tier+' · ':''}${esc(name)}</b><small>满分 ${s.points}</small></div>
        <small>实测 ${fmt(s.actual)}　·　当前计入 ${fmt(s.expected)}${s.alert?'　⚠ 预估偏差':''}</small>
        ${input}<label class="score-lock"><input type="checkbox" name="lock${i}" ${s.locked?'checked':''}
          ${math&&board.exam&&s.actual===null&&!s.locked?'disabled':''}>暂按人工值计入</label>
        <input name="reason${i}" aria-label="锁定原因" placeholder="锁定原因（必填）" maxlength="300" value="${esc(s.reason||'')}" ${s.locked?'':'hidden'}>
      </section>`;
    });
    const html=`<div class="soft"><b>${studentName(sid)} · ${sub(c.subject)}</b>
      <small>0 分也会计入预估。正式评分后优先使用实测，人工锁定需填写原因。留空表示未评估。</small></div>
      <div class="between">${math&&!focus?btn('est-t1','T1 拿满'):''}${btn('est-clear',focus?'清空本题人工值':'清空人工预填')}</div>
      <div id="estimate-total" aria-live="polite"></div>
      ${groups.map(g=>`<div class="between"><b>${title[g]}</b><small data-subtotal="${g}"></small></div>
      <div class="score-grid ${math&&!focus?'':'solo'}">${markup.filter((_,i)=>slots[i].section===g).join('')}</div>`).join('')}`;
    let clearConfirmed=false;
    const read=(f,i)=>{const v=f.elements['score'+i].value;return v===''?null:Number(v);};
    popup(focus?'数学 · 第 '+focus+' 题':math?'数学 · 快捷录入':'分科人工预估',html,async(_,fd,f)=>{
      const changes=[];
      for(const [i,s] of slots.entries()){
        const manual=read(f,i),locked=f.elements['lock'+i].checked,reason=locked?fd.get('reason'+i).trim():'';
        if(locked&&(manual===null||!reason))throw Error('请填写人工分和锁定原因，或解除锁定。');
        if(s.manual===manual&&locked===s.locked&&(!locked||s.reason===reason))continue;
        changes.push({slotId:s.slotId,manual,locked,reason});
      }
      if(!changes.length)throw Error('预估没有变化。');
      const remove=changes.some(v=>v.manual===null);
      if(remove&&!clearConfirmed&&!cleared())return false;
      await post('/estimates',{sid,subject:c.subject,version:math?board.version:c.version,changes,confirmClear:remove});
      return '已更新预估、差距与最提分靶点';
    },'保存预估');
    const f=modal.querySelector('form');
    function refresh(){
      let count=0,sum=0;
      const parts={};
      slots.forEach((s,i)=>{
        const lock=f.elements['lock'+i].checked,reason=f.elements['reason'+i];
        reason.hidden=!lock;reason.required=lock;
        const v=read(f,i);
        if(v!==null){count++;sum+=v;parts[s.section]=(parts[s.section]??0)+v;}
      });
      f.querySelector('#estimate-total').textContent=`人工预填 ${count}/${slots.length} 项 · 合计 ${count?sum:'—'} 分`;
      groups.forEach(g=>f.querySelector('[data-subtotal="'+g+'"]').textContent='预填 '+fmt(parts[g])+' 分');
    }
    f.oninput=refresh;
    f.querySelector('[data-action=est-clear]').onclick=e=>{
      e.stopPropagation();if(!cleared())return;
      clearConfirmed=true;
      f.querySelectorAll('input').forEach(el=>{
        if(['checkbox','radio'].includes(el.type))el.checked=false;else el.value='';
      });refresh();
    };
    const t1=f.querySelector('[data-action=est-t1]');
    if(t1)t1.onclick=e=>{
      e.stopPropagation();
      slots.forEach((s,i)=>{if(s.tier===1)f.elements['score'+i].value=String(s.points);});refresh();
    };
    refresh();
    if(math&&!focus){
      const save=document.createElement('button');
      save.type='button';save.className='primary';save.textContent='保存预估';
      save.onclick=()=>{const submit=f.querySelector('[type=submit]');if(!submit.disabled)submit.click();};
      f.querySelector('#estimate-total').after(save);
    }
  }
  async function act(a,k,sid,c,board,profile){
    if(a==='input')return editor(sid,profile.subjects.find(x=>x.subject===k),board);
    if(a==='slot')return editor(sid,profile.subjects.find(x=>x.subject==='math'),board,k);
    if(a==='status'||a==='report'){
      const p=a==='report'?c.report:c.placement;
      return popup(sub(c.subject)+(a==='report'?' · 摸底报告':' · 交卷状态'),
        `<div class="soft"><h3>${esc(p.title)}</h3><b>${statuses[p.status]}</b>
        <p>交卷时间　${time(p.submittedAt)}</p>
        ${p.points!=null?`<p class="large">${p.points} / ${p.full} 分</p><p>评分时间　${time(p.gradedAt)}</p>`:
          '<small>正式评分前不计入实测成绩。</small>'}</div>`+
        (p.items?.length?`<h3>逐题实测</h3><div class="slots">${p.items.map(q=>`<div class="soft"><b>${esc(q.number)}</b><small>${fmt(q.earned)} / ${q.points} 分</small></div>`).join('')}</div>`:''));
    }
    const current=c.placement?.status==='in_progress'?c.placement.paperId:null;
    const data=await get('/placement'+query({sid,subject:c.subject,paperId:k||current,preview:a==='exam'?1:0}));
    if(!data.paper)return popup('暂无摸底卷',empty('本学科尚无可用的已发布试卷。'));
    const url=new URL(data.link,location.origin).href;
    if(a==='copy'){
      try {await navigator.clipboard.writeText(url);message('已复制《'+data.paper.title+'》学生链接');}
      catch {popup('复制学生摸底链接',`<label>请复制给学员本人<input readonly value="${esc(url)}"></label>`);modal.querySelector('input').select();}
      return;
    }
    const q=data.preview.questions;
    popup('摸底卷 · 管理员预览',`<div class="soft">预览不会开考。学生本人登录并确认后开始计时。</div>
      <label>选择已发布试卷<select id="estimate-paper">${options(data.papers.map(v=>[v.id,v.title]),data.paper.id)}</select></label>
      <div class="between"><b>${sub(c.subject)} · ${data.paper.full} 分 · ${data.paper.minutes} 分钟</b>
      ${btn('est-copy','复制学生摸底链接',data.paper.id,'primary')}</div>
      ${q.map(v=>`<div class="soft"><b>第 ${esc(v.number)} 题 · ${v.points} 分</b><p class="copy">${esc(v.stem)}</p>
        ${(v.choices||[]).map(o=>`<small>${esc(typeof o==='string'?o:o.text||o.label||'')}</small>`).join('')}
        ${v.images?.map(src=>`<img class="estimate-figure" src="${esc(src)}" alt="题图">`).join('')||''}</div>`).join('')}`);
    modal.querySelector('#estimate-paper').onchange=e=>act('exam',e.target.value,sid,c,board,profile).catch(err=>message(err.message));
  }
  return {strip,overview,slotInfo,act};
}
