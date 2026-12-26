// The daily list owns no scores. All submissions go through the original
// authenticated quiz, question-bank and review endpoints.
const endpoint='/api/v1/cockpit/five/targets';
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
async function read(path,body){
  const r=await fetch(path,{method:body?'POST':'GET',cache:'no-store',credentials:'same-origin',
    headers:body?{'Content-Type':'application/json'}:{},body:body?JSON.stringify(body):undefined});
  const v=await r.json();
  if(!r.ok)throw Error(v.message||v.error?.message||'记录已变化，请刷新重试。');
  return v;
}
function renderQuestion(q){
  const options=Array.isArray(q.options)?q.options:Object.values(q.options||{});
  const images=[q.imageUrl,...(q.images||[])].filter(x=>typeof x==='string'&&/^\/api\/(?:v1\/art-|qbank\/)/.test(x));
  return '<p>'+esc(q.stem).replaceAll('{{blank}}','______')+'</p>'+images.map(x=>'<img alt="题图" src="'+esc(x)+'">').join('')+
    options.map((x,i)=>{
      const text=String(x?.text||x?.content||x?.value||x?.label||x);
      const label=String.fromCharCode(65+i);
      return '<p>'+label+'. '+esc(text.replace(new RegExp('^('+label+'\\s*[.．、:：)）]\\s*)+','i'),''))+'</p>';
    }).join('');
}
export async function practice(t,refresh,begin=null){
  const dialog=document.createElement('dialog');
  dialog.className='tp-dialog';
  dialog.innerHTML='<div><button type="button" data-exit>关闭</button><h2>'+esc(t.title)+'</h2></div><form>正在读取…</form><p role="status"></p>';
  document.body.append(dialog);
  dialog.showModal();
  dialog.querySelector('[data-exit]').onclick=()=>dialog.close();
  dialog.onclose=()=>{dialog.remove();refresh();};
  const form=dialog.querySelector('form'),notice=dialog.querySelector('[role=status]');
  const review=t.group===2&&t.mid;
  try{
    const stage=window.MingshiV2Store?.getState()?.stage||t.stage||'senior';
    const ticket=begin?await begin():null;
    let question;
    if(review){
      const result=await read('/api/v1/art-learning/question',{id:t.mid,version:t.version});
      question=result.question;
    }else{
      const query=new URLSearchParams({qId:t.id,stage,subjectKey:t.sub});
      question=(await read('/api/qbank/question?'+query)).question;
    }
    if(!dialog.open)return;
    form.innerHTML=renderQuestion(question)+Array.from({length:Math.max(1,question.blanks||1)},(_,i)=>
      '<label>作答 '+(question.blanks>1?(i+1):'')+'<textarea name="answer" rows="2" required placeholder="填写答案，多选题可输入 AB"></textarea></label>').join('')+
      '<button type="submit">提交作答</button>';
    window.ClassroomKit?.typeset?.(form);
    let receipt=ticket?.receipt||(t.round?null:crypto.randomUUID()),busy=false;
    if(t.phase==='timed')notice.textContent='限时 '+t.minutes+' 分钟 · 以服务器收到作答时间为准';
    form.onsubmit=async e=>{
      e.preventDefault();
      if(busy)return;
      const answers=new FormData(form).getAll('answer').map(v=>v.trim());
      if(answers.some(a=>!a)){notice.textContent='请先填写答案。';return;}
      const submit=form.querySelector('button');busy=true;submit.disabled=true;
      try{
        let result;
        if(review){
          result=await read('/api/v1/art-learning/check',{id:t.mid,version:t.version,answer:answers});
        }else{
          if(!receipt)receipt=(await read(endpoint,{action:'start',key:t.key})).data.receipt;
          const response=await read('/api/qbank/submit',{mode:'online',stage,subjectKey:t.sub,submissionId:receipt,
            answers:[{questionId:t.id,answer:answers.join('；')}]});
          const item=response.questionResults?.[0];
          result={correct:item?.isCorrect,awaiting:item?.isCorrect==null||item?.pendingReview};
        }
        const label=result.awaiting?'待核验':result.correct?'本次答对':'本次答错，稍后再练';
        notice.textContent=label+(result.streak!=null?' · 原题 '+result.streak+'/2':'')+'。清单已更新。';
        submit.remove();form.querySelectorAll('textarea').forEach(n=>n.readOnly=true);
        refresh();
      }catch(e){notice.textContent=e.message;submit.disabled=false;busy=false;}
    };
  }catch(e){form.textContent=e.message;}
}

export function targetStudent(parent,art,refreshCourse){
  const panel=document.createElement('div');
  panel.id='targetStudent';
  parent.append(panel);
  let run=0,opened=false;
  const direct=new URL(location.href).searchParams.get('target');
  const active=()=>panel.isConnected&&location.pathname.startsWith('/student/cockpit');
  async function refresh(){
    if(!active())return;
    const id=++run;
    try{
      const {data}=await read(endpoint);
      if(!active()||id!==run)return;
      if(!data){panel.replaceChildren();return;}
      const {tasks}=data;
      const selected=panel.querySelector('details[open]')?.dataset.step;
      panel.innerHTML=`<div class="tp-box"><div class="tp-head"><h2>更多靶点练习 · 选做</h2><button data-fresh>刷新</button></div>
      <p>按个人薄弱点选练，不另计入今日自习配额。老师指定的内容请看上方自习安排。</p>
      <div class="tp-lanes">${['① 背诵卡','② 匹配题','③ 错题复盘'].map((label,i)=>{
        const list=tasks.filter(t=>t.group===i);
        return `<details data-step="${i}" ${selected===String(i)?'open':''}><summary>${label} · ${list.length}</summary>
        ${list.map(t=>`<div class="tp-line"><button data-do="${tasks.indexOf(t)}">${esc(t.subject+' · '+(t.kind==='100d'&&t.group===0?'Day '+t.day+' · 第 '+t.seq+' 张卡':t.title))}</button>
          <small>选做　${t.done?'已完成 · ':''}${esc(t.state||'')}</small><p>${esc(t.why)}</p>
          ${t.group!==2&&['100d','120d'].includes(t.kind)&&!t.advance?'<button data-test="'+tasks.indexOf(t)+'">闭卷检测</button>':''}</div>`).join('')||'<p>暂无待办</p>'}</details>`;
      }).join('')}</div>
      ${data.completed.length?'<p>真过关消灯 · '+data.completed.map(esc).join('、')+'</p>':''}
      ${data.gaps.length?'<details><summary>待老师补题 · '+data.gaps.length+' 处</summary>'+data.gaps.map(esc).join('、')+'</details>':''}
      <p data-hint role="status"></p></div>`;
      const hint=panel.querySelector('[data-hint]');
      function open(t,btn,test=false){
        if(!t)return;
        if(document.querySelector('dialog[open]')){hint.textContent='请先完成当前作答。';return;}
        if(t.group===2){
          if(t.mid&&t.canReview)return void practice(t,refresh);
          if(!t.mid&&t.key.includes('|bank:'))return void practice(t,refresh);
          return location.assign('/student?view=review');
        }
        if(t.key.includes('|bank:'))return void practice(t,refresh);
        btn.dataset.fiveDay=t.day;btn.dataset.fiveRef=t.id;btn.dataset.fiveSubject=t.rawSubject||t.sub;
        art.open(t.kind==='100d'?(test?'recitation':'read'):(test?'practice':'study'),btn);
      }
      panel.onclick=e=>{
        const b=e.target.closest('button');if(!b)return;
        if(b.hasAttribute('data-fresh')){refreshCourse();return;}
        const test=b.hasAttribute('data-test');
        open(tasks[Number(test?b.dataset.test:b.dataset.do)],b,test);
      };
      if(direct&&!opened&&!document.querySelector('dialog[open]')){
        opened=true;
        const url=new URL(location.href);
        url.searchParams.delete('target');url.searchParams.delete('studyDay');
        history.replaceState(history.state,'',url);
        const task=tasks.find(t=>t.key===direct);
        if(task){
          const btn=panel.querySelector('[data-do="'+tasks.indexOf(task)+'"]');
          btn.closest('details').open=true;
          open(task,btn);
        }else if(direct.startsWith('2|'))location.assign('/student?view=review');
        else hint.textContent='任务已经变化，请从今日清单重新选择。';
      }
    }catch{if(active()&&id===run)panel.innerHTML='<p>靶点暂时无法读取，其他学习入口仍可使用。</p>';}
  }
  return {refresh,dispose:()=>{run++;panel.remove();}};
}

export async function teacherTargets(host,sid,subject,refresh){
  if(!host)return;
  try{
    const {data}=await read(endpoint+'?'+new URLSearchParams({sid,subject}));
    if(!host.isConnected||!data)return;
    const {lesson,must,issues}=data;
    host.innerHTML=`<section class="panel"><h2>课上必讲 · ${must.filter(x=>!x.taught).length} 项</h2>
    <p>${esc(lesson?.label||'暂无有效同科正课，待排课')}</p>
    ${must.map((x,i)=>`<div class="line"><details class="grow"><summary>${esc(x.title)} · ${esc(x.failed?'变式再错':x.reason)}</summary>
    <div class="copy">${esc(x.stem)}</div>${(x.failedStems||[]).map(stem=>'<p>变式再错 · '+esc(stem)+'</p>').join('')}<small>${esc(x.why)}</small></details>
    ${x.taught?'<small>已讲 · 等待复测</small>':'<button data-taught="'+i+'">已讲</button>'}</div>`).join('')||'<small>暂无必讲题。</small>'}
    <h3>过程问题</h3>${issues.map(x=>'<p>'+esc(x.title)+'</p>').join('')||'<small>暂无过程问题。</small>'}
    <p role="status"></p></section>`;
    host.onclick=async e=>{
      const btn=e.target.closest('[data-taught]');if(!btn)return;
      btn.disabled=true;
      try{
        await read(endpoint,{action:'taught',sid,subject,lesson:lesson?.id||'',token:lesson?.token,evidence:must[Number(btn.dataset.taught)].evidence});
        if(host.isConnected)await refresh();
      }catch(e){btn.disabled=false;host.querySelector('[role=status]').textContent=e.message;}
    };
  }catch{if(host.isConnected)host.textContent='请刷新后重试学情读取。';}
}
