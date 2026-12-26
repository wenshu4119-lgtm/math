(() => {
  'use strict';
  const api=()=>window.MingshiV2Api;
  const labels={cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治'};
  const base='/api/teacher/materials',inbox='/api/art/materials';
  const esc=value=>String(value??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
  const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
  const request=(path,params,body)=>api().requestJson(path+(params?'?'+new URLSearchParams(params):''),
    body?{method:'POST',body,timeoutMs:45000}:{cache:'no-store'});
  const button=(action,text,value='',kind='')=>`<button type="button" class="v2-btn v2-btn-sm ${kind}" data-am="${action}" data-id="${esc(value)}">${esc(text)}</button>`;
  const option=(value,text,selected=false)=>`<option value="${esc(value)}" ${selected?'selected':''}>${esc(text)}</option>`;
  const fields=(items,selected)=>items.map(k=>option(k,labels[k],selected===k)).join('');
  // Only the fixed wrappers below are HTML. Text and TeX remain escaped until
  // the shared classroom reader typesets the current fragment (trust: false).
  function learningText(value,images=[]){
    let index=0;
    const raw=String(value??''),many=(raw.match(/\{\{blank\}\}/g)||[]).length>1;
    const blank=()=>many?'第'+(++index)+'空':'填空';
    const parts=raw.split(/(\$\$[\s\S]+?\$\$|\\\[[\s\S]+?\\\]|\\\([^\n]+?\\\)|(?<!\\)\$[^$\n]+?(?<!\\)\$|\{\{blank\}\}|\{\{image:\d+\}\})/u);
    return parts.map((p,i)=>{
      if(!(i%2))return esc(p);
      if(p==='{{blank}}')return `<span class="am-blank">${blank()}　____</span>`;
      if(p.startsWith('{{image:')){
        const n=Number(p.slice(8,-2)),url=images?.[n-1];
        return /^\/api\/v1\/art-(?:100d|120d)\/images\/[a-f0-9]{64}\.webp$/.test(url)?
          `<img class="am-picture" loading="lazy" src="${esc(url)}" alt="题图 ${n}">`:`<span class="am-note">〔题图 ${n} · 请查看原练习〕</span>`;
      }
      const size=p.startsWith('$$')||p.startsWith('\\[')?'block':'inline';
      const n=p.startsWith('$')&&!p.startsWith('$$')?1:2;
      const tex=p.slice(n,-n).replace(/\{\{blank\}\}/g,()=>`\\text{${blank()}}\\underline{\\quad\\quad}`)
        .replace(/\{\{image:(\d+)\}\}/g,'\\text{题图 $1}');
      return `<span data-math="${size}">${esc(tex)}</span>`;
    }).join('');
  }
  function typeset(node){
    if(window.ClassroomKit?.typeset)void window.ClassroomKit.typeset(node).catch(()=>window.MingshiV2App?.renderMath?.(node));
    else window.MingshiV2App?.renderMath?.(node);
  }
  const sessions=new WeakMap();
  function start(root,title){
    const actor=api().getSessionAuth?.();
    const token={},owner=actor?.accountId||actor?.studentId;
    sessions.set(root,token);
    const current=()=>{
      const session=api().getSessionAuth?.();
      return sessions.get(root)===token&&root.isConnected&&(session?.accountId||session?.studentId)===owner;
    };
    root.innerHTML=`<section class="am-desk v2-card">
      <style>
      .am-desk{--am-edge:#d7e3e1;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere;text-align:left;font-weight:400}
      .am-desk :is(article,details,.am-box){border:1px solid var(--am-edge);border-radius:12px;padding:12px;min-width:0}
      .am-desk summary{cursor:pointer;font-weight:700;padding:5px 0}
      .am-desk h3,.am-desk h4,.am-desk p{margin:4px 0 8px;line-height:1.6}
      .am-desk :is(h3,h4){font-size:16px}.am-desk p{white-space:pre-wrap}
      .am-desk .am-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}
      .am-desk :is(input:not([type=checkbox]),textarea,select){display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:4px 0;padding:8px;border:1px solid #b6ccc7;border-radius:8px;font:inherit;background:white;color:#16403a}
      .am-desk button{margin:3px 5px 3px 0;max-width:100%;white-space:normal;min-height:36px}
      .am-desk .am-primary{background:#105c52;color:white;border-color:transparent}
      .am-desk label{display:block;font-size:14px;margin:6px 0;min-width:0}
      .am-desk .am-flow{display:grid;gap:9px;margin:8px 0;min-width:0}
      .am-desk small,.am-desk .am-note{font-size:13px;color:#486863;line-height:1.6}
      .am-desk .am-alert{color:#9f4b0d;font-weight:600}
      .am-desk :is(input,select,button,details){scroll-margin-top:84px}
      .am-desk .am-blank{white-space:nowrap;color:#126853;font-weight:600}
      .am-desk .am-picture{display:block;max-width:100%;height:auto;margin:8px 0}
      .am-desk .katex-display,.am-desk .katex{max-width:100%;overflow-x:auto;overflow-y:hidden}
      .am-desk .am-mark{color:#125646;background:#eef8f4;padding:8px;border-radius:8px}
      .am-desk [role=status]:empty,.am-desk [hidden]{display:none!important}
      .am-desk [role=status]{padding:9px;border-left:3px solid #178474;background:#eef8f4;color:#14483f}
      .am-desk .am-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
      </style><h3>${title}</h3><div role="status" aria-live="polite"></div><div data-shell></div></section>`;
    const find=sel=>root.querySelector(sel);
    const message=text=>{if(current())find('[role=status]').textContent=text};
    const controls=find('[data-shell]');
    let busy=false;
    async function run(action){
      if(!current()||busy)return;
      busy=true;
      controls.inert=true;
      message('正在读取…');
      try{message(await action()||'')}
      catch(error){message(error.message||'连接中断，请稍后再试。')}
      finally{busy=false;controls.inert=false}
    }
    return {run,find,current,controls};
  }
  async function download(path,params,name,current){
    if(window.MingshiWechatDownload?.block())return;
    const code=api().getAccessCode?.();
    const reply=await fetch(path+'?'+new URLSearchParams({...params,download:'1'}),
      {cache:'no-store',headers:code?{'X-Paper-Access-Code':code}:{}});
    if(!reply.ok){const err=await reply.json().catch(()=>({}));if(err.error==='library_download_required')window.MrxuExportPermission?.(err,path+'?'+new URLSearchParams({...params,download:'1'}));throw Error(err.message||'下载失败。')}
    const data=await reply.blob();
    if(!current())return;
    const href=URL.createObjectURL(data),anchor=Object.assign(document.createElement('a'),{download:name,href});
    document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(href),10000);
    return '已请求下载。';
  }
  function mount(root,studentId,subjects){
    if(!root||!studentId)return;
    const keys=(subjects||Object.keys(labels)).filter(k=>Object.hasOwn(labels,k));
    if(!keys.length)return;
    const {run,find,current,controls}=start(root,'课前学情与讲义作业');
    let subjectKey=keys[0],classId='',lessonDate=day(),date=day(),library,detail;
    const scope=()=>({studentId,classId,subjectKey});
    const name=id=>library.roster.find(r=>r.id===id)?.name||id;
    const point=id=>library.points.find(r=>r.id===id)?.title||id;
    const drafts=new Map();
    const key=()=>[studentId,classId,subjectKey,lessonDate].join('|');
    const content=()=>drafts.get(key())||{};
    const get=field=>find('[name="'+field+'"]')?.value||'';
    function remember(){
      if(!find('[name="title"]'))return;
      const data={...content(),title:get('title'),body:get('body'),homework:get('homework'),pointId:get('point'),lessonId:get('lesson'),
        file:find('[name="file"]')?.files[0]||content().file,keepAttachment:Boolean(find('[name="keep"]')?.checked)};
      drafts.set(key(),data);
    }
    const paging=(action,offset,more,step)=>`<div class="am-row">${offset>0?button(action,'上一页',offset-step):''}${more?button(action,'下一页',offset+step):''}</div>`;
    async function refresh(offset=0){
      const response=await request(base,{...scope(),lessonDate,offset});
      if(!current())return;
      library=response;
      const model=content();
      const lessonOptions=library.ids.length===1?library.lessons.filter(l=>l.status!=='cancelled'):[];
      controls.innerHTML=`<div class="am-grid">
        <label>科目<select name="subject">${fields(keys,subjectKey)}</select></label>
        <label>查看与派发范围<select name="group">${option('',name(studentId),!classId)}
          ${library.groups.map(c=>option(c.id,c.name+' · '+c.members.length+'人',c.id===classId)).join('')}</select></label>
        <label>授课日期<input type="date" name="lessonDate" value="${lessonDate}"></label></div>
        <p class="am-note">当前范围　${esc(library.ids.map(name).join('、'))}</p>
        <details><summary>新建本科班级</summary>
          <label>班名<input name="className" maxlength="40"></label><div class="am-grid">${library.roster.map(r=>`<label><input type="checkbox" name="member" value="${esc(r.id)}" ${r.id===studentId?'checked':''}> ${esc(r.name)}</label>`).join('')}</div>
          ${button('class','保存班级')}</details>
        <details open><summary>课前学情 · 原答与薄弱点</summary>
          <label>学习日期<input type="date" name="date" value="${date}"></label>
          <small>按北京时间查看提交。另列当前仍需复习的旧错题及薄弱考点。</small>
          <div data-events class="am-flow"></div></details>
        <div class="am-box"><h4>关联课次与考点</h4><div class="am-grid">
          <label>课次<select name="lesson">${option('','仅按日期关联')}
            ${lessonOptions.map(l=>option(l.lesson_id,'第 '+l.lesson_number+' 课 · '+(l.status==='done'?'已完成':'待授课'),l.lesson_id===model.lessonId)).join('')}</select></label>
          <label>考点<select name="point">${option('','请选择现有考点')}
            ${library.points.map(p=>option(p.id,p.title+' · '+p.id,p.id===model.pointId)).join('')}</select></label></div>
          <div data-classic hidden><label>已讲篇目<select name="classic"></select></label></div>
          ${button('taught','确认实际已讲')}
          <small>只影响本科后续任务。已有排课时请逐人选择已完成课次，保存或派发讲义不会触发插队。</small>
          ${library.taught.map(t=>`<p class="am-mark">${esc(name(t.student_id))} 已讲　${esc(point(t.point_id))} ${esc(library.classics?.find(c=>c.id===t.classic_key)?.title||t.classic_key)}</p>`).join('')}</div>
        <details open><summary>新建讲义或作业</summary>
          <label>标题<input name="title" value="${esc(model.title)}" maxlength="120" placeholder="例如，赤壁怀古随堂练"></label>
          <label>讲义文本<textarea name="body" rows="3" maxlength="12000">${esc(model.body)}</textarea></label>
          <label>附件 · 单个文件，最多 10 MB<input name="file" type="file" accept=".pdf,.docx,.jpeg,.jpg,.webp,.png"></label>
          <div data-file>${esc(model.file?.name)}</div>
          ${model.parentFile?`<label><input name="keep" type="checkbox" ${model.keepAttachment?'checked':''}> 沿用原附件 ${esc(model.parentFile)}，另选文件会替代此项</label>`:''}
          <label>作业内容<textarea name="homework" rows="3" maxlength="8000" placeholder="填写后，学员可在线提交文字作答。">${esc(model.homework)}</textarea></label>
          ${button('save','保存新草稿','','am-primary')}
          <small>先保存后派发。复用只复制资料内容，需重新核对课次和收件人。</small></details>
        <section class="am-box"><h4>待加入作业与周测</h4><div data-candidates></div></section>
        <section class="am-box"><h4>本科历史资料</h4><div class="am-flow">${library.history.map(m=>`<article>
          <small>${esc(m.lesson_date)} · ${m.sent_at?'已派发':'草稿'} · ${esc(m.recipients.map(name).join('、'))}</small>
          <h4>${esc(m.title)}</h4><small>${esc(point(m.point_id))}</small>
          <details><summary>查看内容</summary><p>${esc(m.body)}</p><p>${esc(m.homework)}</p></details>
          ${m.file_name?button('file',m.file_name,m.id):''}${button('reuse','复用为新稿',m.id)}
          ${!m.sent_at&&m.ownedSelection?button('publish','核对派发',m.id,'am-primary'):''}</article>`).join('')||'<small>暂无可复用的历史资料。</small>'}</div>
          ${paging('history',library.offset,library.more,20)}</section>`;
      showClassic();
      candidates();
      await timeline();
    }
    function showClassic(){
      const selected=get('point');
      const items=(library.classics||[]).filter(c=>c.nodeId===selected||selected==='senior_cn_c13_i4');
      find('[data-classic]').hidden=subjectKey!=='cn'||!items.length;
      find('[name="classic"]').innerHTML=option('','仅标记考点')+items.map(c=>c.preview
        ?`<option disabled>${esc(c.title)} · 预览，未启用</option>`
        :option(c.id,c.title+(c.tier===2?' · 选背':''))).join('');
    }
    function candidates(){
      find('[data-candidates]').innerHTML=`<small>勾选的作业项只发给对应学员。周测候选需先设置本科档位。出卷时只取已学题或同考点适用题，未匹配的保留在候选清单。</small>
        ${library.drafts.map(d=>`<label>${d.target==='homework'?`<input name="draft" type="checkbox" value="${esc(d.id)}"> 作业`:'周测'} · ${esc(name(d.student_id))}　${learningText(d.prompt,d.images)}</label>`).join('')||'<p>暂无候选。</p>'}`;
      typeset(find('[data-candidates]'));
    }
    async function timeline(offset=0,focus=false){
      const data=await request('/api/teacher/learning-detail',{...scope(),date,offset});
      if(!current())return;
      detail=data;
      find('[data-events]').innerHTML=`<div class="am-note">共 ${data.total} 条 ${data.unavailable.length?' · 部分历史来源未启用或超过单次显示上限':''}</div>${data.events.map((e,i)=>`<article>
        <div><b>${esc(name(e.studentId))} · ${esc(e.label)}</b>　<span class="${e.weak?'am-alert':''}">${esc(e.result)}</span></div>
        <p>${learningText(e.prompt,e.images)}</p><p class="am-note">原答　${learningText(e.answer)}</p>
        ${e.weak&&(e.questionId||e.pointId)?button('homework','加下次作业',i)+button('weekly','加下次周测',i):''}</article>`).join('')||'<small>此日暂无明细。</small>'}
        ${paging('timeline',data.offset,data.total>data.offset+60,60)}`;
      const area=find('[data-events]');
      typeset(area);
      if(focus)area.closest('details').scrollIntoView({block:'start'});
    }

    controls.onchange=event=>{
      const field=event.target.name;
      if(field==='point')showClassic();
      if(field==='file'){
        const file=event.target.files[0];
        drafts.set(key(),{...content(),file,requestId:null});
        find('[data-file]').textContent=file?.name||'';
      }
      if(field==='date'&&event.target.value)return run(async()=>{date=get('date');await timeline(0,true)});
      if(['subject','group','lessonDate'].includes(field))run(async()=>{
        remember();
        const before={subjectKey,classId,lessonDate},old=controls.innerHTML;
        if(field==='subject'){subjectKey=get('subject');classId=''}
        if(field==='group')classId=get('group');
        if(field==='lessonDate')lessonDate=get('lessonDate')||day();
        try{await refresh()}
        catch(error){
          if(current()&&controls.innerHTML===old){
            subjectKey=before.subjectKey;classId=before.classId;lessonDate=before.lessonDate;
            find('[name="subject"]').value=subjectKey;
            find('[name="group"]').value=classId;
            find('[name="lessonDate"]').value=lessonDate;
          }
          throw error;
        }
      });
    };
    controls.oninput=event=>{
      if(['title','body','homework','lesson','point','keep'].includes(event.target.name))
        drafts.set(key(),{...content(),requestId:null});
    };
    controls.onclick=event=>{
      const el=event.target.closest('[data-am]');
      if(!el)return;
      const {am:action,id}=el.dataset;
      const select=name=>Array.from(root.querySelectorAll('[name="'+name+'"]:checked'),box=>box.value);
      run(async()=>{
        if(action==='load')return refresh();
        remember();
        if(action==='timeline')return timeline(Number(id),true);
        if(action==='history')return refresh(Number(id));
        if(action==='class'){
          const result=await request(base,null,{...scope(),action,name:get('className'),members:select('member')});
          if(!current())return;
          const previous=classId;
          classId=result.classId;
          try{await refresh()}catch(error){classId=previous;throw error}
          return '已建立班级。';
        }
        if(action==='weekly'||action==='homework'){
          const e=detail.events[Number(id)];
          const payload={...scope(),date:detail.date,offset:detail.offset,target:action,ownerId:e.studentId,kind:e.kind,
            sourceId:e.sourceId,questionId:e.questionId,pointId:e.pointId};
          const saved=await request('/api/teacher/assignment-drafts',null,payload);
          if(!current())return;
          if(!library.drafts.some(d=>d.id===saved.id)){
            const checked=select('draft');
            library.drafts.unshift({id:saved.id,target:action,student_id:e.studentId,prompt:e.prompt,images:e.images});
            candidates();
            for(const box of root.querySelectorAll('[name="draft"]'))box.checked=checked.includes(box.value);
          }
          el.textContent='已加入'+(action==='weekly'?'周测':'作业');
          return '已加入该学员的候选清单，未派发。';
        }
        const form=content();
        if(action==='taught'||action==='save'){
          if(!form.pointId)throw Error('请先选择考点。');
          const common={...scope(),action,lessonDate,lessonId:form.lessonId,pointId:form.pointId};
          if(action==='taught'){
            const classicKey=find('[data-classic]').hidden?'':get('classic');
            const title=library.classics?.find(c=>c.id===classicKey)?.title;
            if(!window.confirm('确认已于 '+lessonDate+' 向 '+library.ids.map(name).join('、')+' 讲授“'+point(form.pointId)+(title?' · '+title:'')+'”吗？'))return;
            await request(base,null,{...common,classicKey});
            if(current())await refresh();
            return '已记录实际授课。';
          }
          if(!form.title.trim())throw Error('请填写标题。');
          if(form.file?.size>10*1024*1024)throw Error('附件不能超过 10 MB。');
          form.requestId ||=crypto.randomUUID();
          const {file,parentFile,...data}=form;
          const body=new FormData();
          body.append('input',JSON.stringify({...data,...common}));
          if(file)body.append('file',file);
          await request(base,null,body);
          if(!current())return;
          drafts.set(key(),{lessonId:form.lessonId,pointId:form.pointId});
          await refresh();
          return '已保存新草稿。请到本科历史资料核对派发。';
        }
        const row=library.history.find(r=>r.id===id);
        if(action==='file')return download(base,{...scope(),id},row.file_name,current);
        if(action==='reuse'){
          if((form.title||form.body||form.homework||form.file)&&!window.confirm('复用将替换本次尚未保存的编辑内容。继续吗？'))return;
          drafts.set(key(),{title:row.title,body:row.body,homework:row.homework,pointId:row.point_id,
            parentId:id,parentFile:row.file_name,keepAttachment:!!row.file_name,lessonId:''});
          await refresh();
          find('[name="title"]')?.focus();
          return '已带入历史内容，请重新选择课次、确认范围并保存为新稿。';
        }
        if(action==='publish'){
          const draftIds=select('draft');
          const names=library.ids.map(name).join('、');
          const desc=labels[subjectKey]+' · '+row.lesson_date+' · '+row.title+'\n收件人 '+names+'\n个人作业候选 '+draftIds.length+' 条';
          if(!window.confirm('请核对即将派发的内容\n'+desc)||!window.confirm('确定正式发送这份资料吗？\n'+desc))return;
          await request(base,null,{...scope(),id,action,draftIds});
          if(current())await refresh();
          return '已按收件人分别派发。';
        }
      });
    };
    controls.innerHTML=button('load','查看学情与讲义','','am-primary');
  }
  function mountStudent(root,subjects){
    if(!root)return;
    const {run,find,current,controls}=start(root,'老师发来的讲义与作业');
    let items=[],offset=0;
    async function refresh(start=0){
      const result=await request(inbox,{offset:start});
      if(!current())return;
      offset=result.offset;
      items=result.materials;
      controls.innerHTML=`<div class="am-flow">${items.map((m,i)=>`<article>
        <small>${esc(labels[m.subject_key])} · ${esc(m.lesson_date)} · ${esc(m.point_title)}</small><h4>${esc(m.title)}</h4>
        ${m.body?`<p>${esc(m.body)}</p>`:''}${m.file_name?button('file','下载 '+m.file_name,i):''}
        ${m.homework||m.extras.length?`<p class="am-mark">作业　${esc([m.homework,...m.extras].filter(Boolean).join('\n'))}</p>
        ${m.submitted_at?`<p>已提交　${esc(m.answer)}</p>`:`<label>文字作答<textarea maxlength="8000" data-answer="${i}" rows="4"></textarea></label>${button('submit','提交作业',i,'am-primary')}`}`:''}
      </article>`).join('')||'<p>暂无收到的资料。</p>'}</div>
      ${offset>0?button('page','上一页',offset-20):''}${result.more?button('page','下一页',offset+20):''}`;
    }
    controls.onclick=event=>{
      const el=event.target.closest('[data-am]');
      if(!el)return;
      const {am:action,id}=el.dataset;
      const index=Number(id),row=items[index];
      run(async()=>{
        if(action==='load')return refresh();
        if(action==='page'){
          if([...root.querySelectorAll('textarea')].some(el=>el.value)&&!window.confirm('翻页将离开本页未提交的作答，确定继续吗？'))return;
          return refresh(index);
        }
        if(action==='file')return download(inbox,{id:row.id},row.file_name,current);
        if(action==='submit'){
          const box=find('[data-answer="'+index+'"]'),answer=box.value.trim();
          if(!answer)throw Error('请先填写作答。');
          if(!window.confirm('确认提交《'+row.title+'》作业？提交后保留这份原答。'))return;
          await request(inbox,null,{id:row.id,answer});
          if(!current())return;
          box.readOnly=true;el.disabled=true;el.textContent='已提交';
          return '老师现在可以看到这份作答。';
        }
      });
    };
    controls.innerHTML=button('load','查看收到的资料','','am-primary');
  }
  window.ArtTeacherMaterials={mount,mountStudent};
})();

