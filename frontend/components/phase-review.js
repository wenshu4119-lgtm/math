(() => {
  'use strict';
  const subjects={cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  function open({opener,student,request,active,esc}){
    const dialog=document.createElement('dialog');
    dialog.className='classroom-dialog group-entry phase-review';
    dialog.setAttribute('aria-label','阶段卷核验');
    dialog.innerHTML=`<header><h2>阶段卷核验</h2><button type="button" class="v2-btn" data-close>关闭</button></header>
      <div class="classroom-bar"><strong>${esc(student.studentAlias)} · ${esc(student.studentId)}</strong>
      <button type="button" class="v2-btn" data-back hidden>返回列表</button></div>
      <div class="classroom-body"></div>
      <footer class="classroom-bar"><span role="status"></span>
        <button type="submit" form="phase-review" class="v2-btn v2-btn-primary" hidden>确认复核</button></footer>`;
    const $=sel=>dialog.querySelector(sel);
    const body=$('.classroom-body'),status=$('[role=status]'),save=$('[type=submit]'),back=$('[data-back]');
    const studentId=student.studentId;
    let sequence=0;
    const ready=visit=>dialog.open&&active()&&sequence===visit;
    document.body.append(dialog);
    $('[data-close]').onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true});};
    back.onclick=()=>void load();
    dialog.showModal();
    async function load(row,notice=''){
      const visit=++sequence;
      body.replaceChildren();body.scrollTop=0;
      back.hidden=!row;save.hidden=true;
      status.textContent=notice||'正在读取阶段卷…';
      const params={studentId,...(row?{checkpointId:row.checkpointId,subjectKey:row.subjectKey}:{})};
      try{
        const data=await request('stage-review?'+new URLSearchParams(params));
        if(!ready(visit))return;
        status.textContent=notice;
        if(!row){
          body.innerHTML=`<p>学生回填先标为待核对。请拿到原卷，逐题核对独立作答和限时情况后再确认。</p>
            ${data.papers.map((r,i)=>`<button class="phase-list-row" data-paper="${i}">
              <strong>${esc(subjects[r.subjectKey]||r.subjectKey)} · ${r.number?'第 '+Number(r.number)+' 阶段':'历史阶段'}</strong>
              <span>${esc(r.recordedAt.slice(0,10))} · ${Number(r.total)} 题</span>
              <span>${r.reviewed?'已复核 · 查看或更正':'待复核'}</span></button>`).join('')||'<p>暂无回填。每完成 4 次两小时面授后，可由学生在学习资料中打开对应阶段卷。</p>'}`;
          for(const item of body.querySelectorAll('[data-paper]'))item.onclick=()=>load(data.papers[Number(item.dataset.paper)]);
          return;
        }
        const options=q=>Array.isArray(q.options)?q.options.map(v=>esc(typeof v==='string'?v:v.label||v.text||v.value||'')).join('　'):'';
        const heading=esc(subjects[row.subjectKey]||row.subjectKey)+' · '+(row.number?'第 '+Number(row.number)+' 阶段':'历史阶段');
        body.innerHTML=`<form id="phase-review" class="teacher-stack">
          <div><h3>${heading}</h3><p>${esc(data.labels.join('、'))}</p></div>
          <p>请以实际卷面为准。未见原卷时可先关闭，不会改变成绩。</p>
          ${data.questions.map((q,i)=>`<fieldset class="phase-question"><legend>第 ${i+1} 题 · ${esc(q.level)} · ${esc(q.topic)}</legend>
            <p>${esc(q.stem)}</p>${options(q)?`<p>${options(q)}</p>`:''}
            <details><summary>核对答案与解析</summary><p>${esc(q.answer)}</p><p>${esc(q.analysis)}</p></details>
            <div class="phase-marks">
            ${[true,false].map(correct=>`<label><input type="radio" name="q${i}" value="${correct?'1':'0'}" ${q.verified===correct?'checked':''} required>${correct?'正确':'有误'}</label>`).join('')}</div></fieldset>`).join('')}
          <label>限时（分钟）<input class="v2-input" type="number" min="1" max="360" step="1" name="minutes" required value="${Number(data.minutes)||''}"></label>
          ${data.reviewed?'<label>更正原因<input class="v2-input" name="reason" maxlength="240" required></label>':''}
          <label class="phase-confirm"><input type="checkbox" name="confirm" required> 已核对原卷、限时和独立作答情况</label></form>`;
        save.hidden=false;save.disabled=false;
        save.textContent=data.reviewed?'更正并留痕':'确认复核';
        window.MingshiV2App?.renderMath?.(body);
        const form=$('#phase-review');
        const preview=()=>{
          const done=form.querySelectorAll('input[type=radio]:checked').length;
          status.textContent=`已核对 ${done}/${data.questions.length} 题 · 正确 ${form.querySelectorAll('input[type=radio][value="1"]:checked').length} 题`;
        };
        form.oninput=preview;preview();
        form.onsubmit=async event=>{
          event.preventDefault();
          if(save.disabled||!ready(visit)||!form.reportValidity())return;
          const controls=new FormData(form);
          const grades=data.questions.map((q,i)=>({id:q.id,correct:controls.get('q'+i)==='1'}));
          const minutes=Number(controls.get('minutes')),reason=String(controls.get('reason')||'').trim();
          const count=grades.filter(q=>q.correct).length;
          if(!await window.MrxuDialogs.ask({title:data.reviewed?'更正阶段成绩？':'确认教师复核成绩？',
            detail:`${student.studentAlias} · ${heading}，限时 ${minutes} 分钟，正确 ${count}/${grades.length} 题。提交后可在家长档案中查看。${data.reviewed?'原记录留存，需重新签收。':''}`,
            accept:data.reviewed?'确认更正':'确认成绩',destructive:data.reviewed})||!ready(visit))return;
          save.disabled=true;back.disabled=true;form.inert=true;
          try{
            const result=await request('stage-review',{...params,version:data.version,grades,minutes,confirmed:true,
              ...(data.reviewed?{confirmCorrection:true,reason}:{})});
            if(ready(visit))await load(null,`已核验 ${result.score} / ${result.maxScore} 分。`);
          }catch(e){
            if(ready(visit))status.textContent=e.message||'回执未确认，请回列表重新核对。';
          }finally{form.inert=false;save.disabled=false;back.disabled=false;}
        };
      }catch(e){
        if(!ready(visit))return;
        status.textContent=e.message||'阶段卷暂时无法读取。';
        const retry=document.createElement('button');retry.className='v2-btn';retry.textContent='重新读取';retry.onclick=()=>load(row);
        body.append(retry);
      }
    }
    void load();
  }
  window.TeacherPhaseReview={open};
})();
