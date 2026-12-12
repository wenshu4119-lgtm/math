// One confirmation writes assessment events for several lessons. Completion
// and parent-visible comments still require their own lesson-level review.
(() => {
  'use strict';
  const key=(...parts)=>JSON.stringify(parts);
  const read=k=>{try {return sessionStorage.getItem(k);}catch {return null;}};
  function save(k,value){
    try {if(value==null) sessionStorage.removeItem(k);else sessionStorage.setItem(k,value);return true;}catch{return false;}
  }
  function open({owner,opener,lessons,request,esc,active,refresh,subjects,gradePreview}){
    const dialog=document.createElement('dialog');
    dialog.className='classroom-dialog group-entry';
    dialog.setAttribute('aria-label','小班连续录分');
    dialog.innerHTML=`<header><h2>小班连续录分</h2>
      <button type="button" class="v2-btn" data-back hidden>选择课次</button><button type="button" class="v2-btn" data-close>关闭</button></header>
      <div class="classroom-body"></div>
      <footer class="classroom-bar"><span role="status" aria-live="polite"></span>
        <button type="button" class="v2-btn v2-btn-primary" data-go>开始录分</button></footer>`;
    document.body.append(dialog);
    const $=s=>dialog.querySelector(s);
    const body=$('.classroom-body'),go=$('[data-go]'),notice=$('[role=status]'),back=$('[data-back]');
    const live=()=>dialog.open&&active();
    let busy=false,changed=false,rows=[],remembered=[],inputs=[];
    const journal=key('classroom-pending',owner);
    const lessonKey=r=>key('teacher-table',owner,r.studentId,r.lessonId);
    const commentKey=r=>key('lesson-comment',owner,r.studentId,r.lessonId);
    dialog.onclose=()=>{
      dialog.remove();
      if(active()){opener.focus({preventScroll:true});if(changed)refresh();}
    };
    $('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    const title=r=>esc(r.studentAlias||'学员')+' · '+esc(subjects[r.subjectKey]||r.subjectKey)+' · 第 '+esc(r.lessonNumber)+' 节';
    function pick(){
      body.innerHTML=`<p>选择本次上课的学生和课次，一次最多 8 节。已结课请到原课次更正。</p>
        ${lessons.map((r,i)=>`<label class="group-option"><input type="checkbox" value="${i}" ${remembered.includes(r)?'checked':''}>
          <span>${title(r)}<small>${esc(r.date)} · ${esc(r.startTime||'未预约')} · ${esc(r.lessonId)}</small></span></label>`).join('')||'<p>当前没有可录分的课次。</p>'}`;
      body.scrollTop=0;
      back.hidden=true;
      const select=()=>{
        remembered=[...body.querySelectorAll(':checked')].map(c=>lessons[Number(c.value)]);
        go.disabled=!remembered.length||remembered.length>8;
        notice.textContent='已选 '+remembered.length+' 节'+(remembered.length>8?'，请减少至 8 节以内。':'');
      };
      body.onchange=select;select();
      go.textContent='开始录分';
      go.onclick=load;
    }
    async function load(){
      if(busy||go.disabled)return;
      busy=true;go.disabled=true;body.inert=true;notice.textContent='正在核对各课次的题号与成绩…';
      try{
        const loaded=await Promise.all(remembered.map(async r=>{
          const data=await request('lesson/preview?'+new URLSearchParams({studentId:r.studentId,lessonId:r.lessonId}));
          const units=data.handout.units.filter(u=>!u.revisit&&u.acceptanceQuestions?.length===2);
          if(data.lesson.status!=='pending'||!units.length||data.lesson.lessonId!==r.lessonId)
            throw Error((r.studentAlias||'该学员')+' 本节暂无可录分的两道绑定题，请调整选择。');
          const row={...r,units,date:data.date,revision:data.revision,bookingVersion:data.bookingVersion,
            values:[],original:[],questions:[],stale:false};
          for(const u of units)for(const q of u.acceptanceQuestions){
            const stored=data.latestOutcomes?.[u.nodeId]?.questions?.find(a=>a.qId===q.qId);
            row.original.push(String(stored?.score??''));
            row.questions.push([u.nodeId,q.qId]);
          }
          row.values=[...row.original];
          try{
            const old=JSON.parse(read(lessonKey(r)));
            if(old&&old.revision===row.revision&&old.bookingVersion===row.bookingVersion&&old.date===row.date&&
              key(old.questions)===key(row.questions)&&old.values.length===row.values.length) row.values=old.values;
            else if(old)row.stale=true;
          }catch{}
          return row;
        }));
        if(!live())return;
        rows=loaded;body.inert=false;form();
      }catch(e){if(live())notice.textContent=e.message||'核对课次失败，请重试。';}
      finally{busy=false;body.inert=false;go.disabled=false;}
    }
    function form(){
      back.hidden=false;back.onclick=pick;body.onchange=null;
      body.innerHTML=`<p>输入 0–100 的整数，按 Enter 跳到下一格，Shift + Enter 返回。整行留空可跳过。简评留到结课时再发送。</p>
        ${rows.map((r,i)=>`<section class="group-person"><h3>${title(r)}</h3>
          <small>${esc(r.date)} · ${esc(r.lessonId)}</small>
          ${r.stale?'<p role="alert">课次或成绩已更新，已按最新题号重新载入，请核对后录分。</p>':''}
          ${r.units.map((u,j)=>`<div class="group-unit"><details><summary>${esc(u.nodeTitle)}</summary>
            ${u.acceptanceQuestions.map((q,k)=>`<p>${k+1}. ${esc(q.stem)}</p>`).join('')}</details>
            ${[0,1].map(k=>`<label>第 ${k+1} 题<input class="v2-input" data-score data-row="${i}" data-cell="${2*j+k}"
              aria-label="${esc(r.studentAlias)} · ${esc(u.nodeTitle)} · 题 ${k+1}" value="${esc(r.values[2*j+k])}"
              inputmode="numeric" maxlength="3" autocomplete="off"></label>`).join('')}<output></output></div>`).join('')}
          <label>结课简评草稿<input class="v2-input" data-comment="${i}" maxlength="240" value="${esc(read(commentKey(r))||'')}"></label></section>`).join('')}`;
      inputs=[...body.querySelectorAll('[data-score]')];
      const update=unit=>{
        const pair=[...unit.querySelectorAll('[data-score]')];
        unit.querySelector('output').textContent=pair.every(valid)?gradePreview(Number(pair[0].value)+Number(pair[1].value)):'';
      };
      for(const unit of body.querySelectorAll('.group-unit'))update(unit);
      inputs.forEach((input,idx)=>{
        input.oninput=()=>{
          const row=rows[Number(input.dataset.row)];
          row.values[Number(input.dataset.cell)]=input.value;
          input.setAttribute('aria-invalid',String(!!input.value&&!valid(input)));
          update(input.closest('.group-unit'));
          const {revision,bookingVersion,date,questions,values}=row;
          status(save(lessonKey(row),JSON.stringify({revision,bookingVersion,date,questions,values})));
        };
        input.onkeydown=e=>{
          if(e.isComposing||e.key!=='Enter')return;
          e.preventDefault();
          if(!e.shiftKey&&input.value&&!valid(input)){notice.textContent='请输入 0 至 100 的整数。';return;}
          const next=inputs[idx+(e.shiftKey?-1:1)]||(e.shiftKey?input:go);
          next.focus();next.select?.();
        };
        input.onfocus=()=>input.select();
      });
      for(const field of body.querySelectorAll('[data-comment]'))field.oninput=()=>status(save(commentKey(rows[Number(field.dataset.comment)]),field.value));
      body.scrollTop=0;notice.textContent=rows.length+' 节课，共 '+inputs.length+' 个分值。';
      go.textContent='核对并批量提交';go.onclick=submit;
      window.MingshiV2App?.renderMath?.(body);
      inputs[0]?.focus();
    }
    const valid=input=>/^\d{1,3}$/.test(input.value)&&Number(input.value)<=100;
    function status(ok){
      notice.textContent=inputs.filter(valid).length+'/'+inputs.length+' 个分值 · '+(ok?'已暂存在本标签页':'未能暂存，请勿关闭');
    }
    async function submit(){
      if(busy||!live())return;
      const records=[];
      let total=0;
      for(const [i,r] of rows.entries()){
        const outcomes=[];
        for(const [j,u] of r.units.entries()){
          const pair=inputs.filter(input=>Number(input.dataset.row)===i&&Math.floor(Number(input.dataset.cell)/2)===j);
          if(pair.every(c=>!c.value)||pair.every(c=>c.value===r.original[Number(c.dataset.cell)]))continue;
          const invalid=pair.find(c=>!valid(c));
          if(invalid){notice.textContent='请完整填写这两题，分值为 0 至 100 的整数。';invalid.focus();return;}
          outcomes.push({nodeId:u.nodeId,questions:u.acceptanceQuestions.map((q,k)=>({qId:q.qId,score:Number(pair[k].value)}))});
          total+=2;
        }
        if(outcomes.length)records.push({studentId:r.studentId,lessonId:r.lessonId,date:r.date,revision:r.revision,
          bookingVersion:r.bookingVersion,outcomes,submissionId:crypto.randomUUID()});
      }
      if(!total){notice.textContent='请先录入至少一个考点的两道新成绩。';return;}
      if(!await window.MrxuDialogs.ask({title:'提交这批课堂验收？',accept:'确认提交',
        detail:records.length+' 节课，'+total+' 个分值。会同步灯盘和次日复练，暂不消课或发送简评。'} )||!live())return;
      save(journal,JSON.stringify(records));await deliver(records);
    }
    async function deliver(records){
      if(busy||!live())return;
      busy=true;go.disabled=true;back.hidden=true;body.inert=true;notice.textContent='整批写入中…';
      try{
        const result=await request('acceptance',{records});
        if(result.records?.length!==records.length||!result.records.every((r,i)=>r.assessmentId&&r.lessonId===records[i].lessonId&&r.studentId===records[i].studentId))
          throw Error('暂未取得完整回执。');
        for(const r of records)save(lessonKey(r),null);
        save(journal,null);changed=true;
        if(!live()){if(active())refresh();return;}
        body.innerHTML='<h3>本批已保存</h3>'+result.records.map(r=>`<p>${esc(r.lessonId)} · ${r.outcomes.length} 个考点 · 黄灯 ${r.outcomes.filter(o=>o.nextLight==='yellow').length} 个</p>`).join('');
        notice.textContent='简评草稿已保留，结课前请核对。';
        go.textContent='完成';go.onclick=()=>dialog.close();
      }catch(e){
        if([400,403,404,409,422].includes(e.status)){
          save(journal,null);if(live())pick();
        }else{go.textContent='核对原提交';go.onclick=()=>deliver(records);}
        notice.textContent=e.message||'未取得完整回执，可按原编号重试。';
      }finally{busy=false;go.disabled=false;body.inert=false;}
    }
    let pending;
    try{pending=JSON.parse(read(journal));}catch{}
    if(Array.isArray(pending)&&pending.length){
      notice.textContent='上批 '+pending.length+' 节课尚未取得回执，核对时会沿用原编号。';
      go.textContent='核对原提交';go.onclick=()=>deliver(pending);
    }else pick();
  }
  window.TeacherGroupEntry={open};
})();
