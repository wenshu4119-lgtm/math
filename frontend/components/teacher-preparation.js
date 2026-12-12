(() => {
  'use strict';
  const base='/api/teacher/prep';
  const names={cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  const types={all:'全部题目',mother:'母题',variant:'变式',practice:'其他练习'};
  const api=()=>window.MingshiV2Api;
  const auth=()=>api().getSessionAuth?.();
  const get=(path,params={})=>api().requestJson(base+'/'+path+'?'+new URLSearchParams(params),{upgradeOnLocked:false});
  async function open(opener) {
    const owner=auth()?.accountId;
    if(!owner||auth()?.role!=='teacher')return;
    const {drawer,project,print,question,typeset,button,create}=window.ClassroomKit;
    const {dialog,body,head}=drawer('只读备课',opener);
    const valid=()=>dialog.open&&auth()?.accountId===owner&&auth()?.role==='teacher';
    const bar=create('div',null,'classroom-bar');
    const tip=create('p','正在核对授课范围…');tip.setAttribute('role','status');
    const scope=create('select',null,'v2-select'),role=create('select',null,'v2-select');
    scope.setAttribute('aria-label','选择备课资料');
    role.setAttribute('aria-label','按母题或变式筛选');
    for(const [k,label] of Object.entries(types))role.add(new Option(label,k));
    const title=create('h3'),summary=create('span');
    const picked=new Map();
    const search=create('input',null,'v2-input prep-query');
    search.type='search';search.placeholder='讲义名称、编号、交并补、容斥';search.setAttribute('aria-label','搜索备课资料');
    const list=create('div',null,'prep-index'),root=create('div'),grid=create('div',null,'prep-grid');
    grid.append(list,root);body.append(search,tip,grid);
    let sequence=0,docs=[],rows=[],current,query='',book=true,runId,offset=0,total=0;
    const chosen=()=>[...picked.values()];
    const setTitle=()=>current?.label||'课堂练习';
    const present=button('投屏',e=>project(setTitle(),chosen(),e.currentTarget),true);
    const student=button('A4 学生版',()=>print(setTitle(),chosen()));
    const teacher=button('A4 教师版',()=>print(setTitle(),chosen(),true));
    function sync(){
      summary.textContent='已选 '+picked.size+' 题';
      for(const btn of [present,student,teacher])btn.disabled=!picked.size;
    }
    function reset(){picked.clear();sync();}
    bar.append(scope,role,present,student,teacher,summary);head.after(bar);sync();
    function matches(doc){
      const text=[doc.label,doc.chapter,doc.title,...(doc.aliases||[])].join(' ').toLowerCase().replace(/\s+/g,'');
      return text.includes(query);
    }
    function showTree(){
      const visible=docs.filter(matches);
      list.replaceChildren();
      for(const doc of visible){
        const item=button(doc.chapter+' · '+doc.label,()=>loadDoc(doc),'');
        item.dataset.prepDoc=doc.id;item.setAttribute('aria-current',String(doc.id===current?.id));
        list.append(item);
      }
      if(!visible.length)list.append(create('p','没有匹配讲义，请换一个关键词。'));
      tip.textContent='高中数学精品 · '+visible.length+' 讲 · 仅供指定学科备课。';
    }
    const link=button('选择 1 道母题和 2 道变式',()=>{
      const mother=rows.find(q=>q.role==='mother'),variants=rows.filter(q=>q.role==='variant').slice(0,2);
      if(!mother||variants.length!==2)return;
      reset();for(const q of [mother,...variants])picked.set(q.id,q);
      role.value='all';showQuestions();
    });
    async function showQuestions(){
      const visible=rows.filter(q=>role.value==='all'||q.role===role.value);
      title.textContent=setTitle()+' · '+visible.length+' 题';
      root.replaceChildren(title);
      if(book){
        link.disabled=!rows.some(q=>q.role==='mother')||rows.filter(q=>q.role==='variant').length<2;
        if(!link.disabled)root.append(link);
      }
      if(!visible.length)root.append(create('p','当前范围没有此类题目。'));
      let cursor=0;
      const more=button('继续显示',batch);
      function batch(){
        more.remove();
        const page=visible.slice(cursor,cursor+10);cursor+=page.length;
        for(const q of page){
          const tile=create('section',null,'prep-card');
          tile.dataset.prepKind=q.role;
          const tick=create('input');tick.type='checkbox';tick.checked=picked.has(q.id);
          const label=create('label');label.append(tick,'加入讲义 · '+types[q.role]+' · 第 '+q.ordinal+' 题');
          tick.onchange=()=>{if(tick.checked)picked.set(q.id,q);else picked.delete(q.id);sync();};
          const stem=question(q,Math.max(0,Math.ceil(Number(q.ordinal)||1)-1));
          const detail=create('details');
          detail.append(create('summary',book?'查看精讲解析':'查看 4+2 解析'));
          detail.ontoggle=async()=>{
            if(!detail.open||detail.dataset.ready)return;
            if(book){
              detail.append(window.MingshiV2Components.StudentHandouts.solution(q));
              detail.dataset.ready='1';await typeset(detail);return;
            }
            const output=create('div');detail.append(output);
            try{
              const data=await get('question',{qId:q.id,stage:q.stage,subjectKey:q.subjectKey,analysis:'1'});
              if(!valid()||!tile.isConnected)return;
              const fresh=data.question;
              Object.assign(q,{answer:fresh.answer,analysis:fresh.analysis});
              window.MingshiV2Modules.ModuleQbank.renderSharedAnalysis(output,fresh);
              detail.dataset.ready='1';
            }catch{output.textContent='解析暂不可用，请核对授课范围后重试。';}
          };
          tile.append(label,stem,detail);root.append(tile);
        }
        if(cursor<visible.length)root.append(more);
        void typeset(root);
      }
      batch();sync();
    }
    async function loadDoc(doc) {
      const turn=++sequence;
      current=doc;rows=[];reset();showTree();
      root.replaceChildren(create('p','正在读取题目…'));
      try{
        const data=await get('questions',{documentId:doc.id,runId});
        if(!valid()||turn!==sequence)return;
        rows=data.questions;
        showQuestions();body.scrollTop=0;
      }catch{if(turn===sequence)root.replaceChildren(create('p','读取讲义失败。'),button('重新读取',()=>loadDoc(doc)));}
    }
    async function loadBank(start=0){
      const turn=++sequence;
      const [stage,subjectKey]=scope.value.split('/');
      const label=names[subjectKey]||subjectKey;
      current={label:(stage==='junior'?'初中':'高中')+label+' · 题库备课'};offset=start;
      list.replaceChildren();root.replaceChildren();tip.textContent='正在检索题库…';
      try{
        const response=await get('bank',{stage,subjectKey,filter:role.value==='practice'?'all':role.value,strict:'1',keyword:search.value.trim(),limit:20,offset});
        if(!valid()||turn!==sequence)return;
        total=response.total;
        const items=response.items||[];
        rows=items.map((q,i)=>({...q,id:q.qId,ordinal:i+1+offset,stage,subjectKey,role:q.isVariant?'variant':q.isMother?'mother':'practice'}));
        tip.textContent=`${total} 题 · 本页 ${rows.length} 题。点击题目下方展开解析。`;
        if(offset)list.append(button('上一页',()=>loadBank(offset-20)));
        if(response.hasMore)list.append(button('下一页',()=>loadBank(offset+20)));
        await showQuestions();
      }catch{if(turn===sequence){tip.textContent='读取失败，请核对学段或科目。';list.append(button('重试',()=>loadBank(start)));}}
    }
    async function completeAnswers(fn) {
      try{
        for(const q of chosen()){
          if(q.answer!==undefined)continue;
          const {question:item}=await get('question',{stage:q.stage,subjectKey:q.subjectKey,qId:q.id,analysis:'1'});
          if(!valid())return;
          Object.assign(q,{answer:item.answer,analysis:item.analysis});
        }
        if(valid())fn();
      }catch{tip.textContent='存在暂不可用的解析，请重新选择题目。';}
    }
    teacher.onclick=()=>completeAnswers(()=>print(setTitle(),chosen(),true));
    present.onclick=()=>completeAnswers(()=>project(setTitle(),chosen(),present));
    let timer;
    async function swap(){
      reset();role.value='all';query='';search.value='';current=null;
      book=scope.value==='handouts';root.replaceChildren();
      role.querySelector('option[value=practice]').disabled=!book;
      search.placeholder=book?'讲义名称、编号、交并补、容斥':'按题干关键词检索';
      if(!book)return loadBank();
      const turn=++sequence;
      try{
        const data=await get('documents');
        if(turn!==sequence||!valid())return;
        runId=data.runId;
        docs=data.documents.map(window.MingshiV2Components.StudentHandouts.documentInfo);
        showTree();root.append(create('p','先选讲次，再选例题和变式，或使用上方筛选。'));
      }catch{tip.textContent='暂时无法读取讲义目录。';root.append(button('重试',swap));}
    }
    role.onchange=()=>book?showQuestions():loadBank();
    scope.onchange=swap;
    search.oninput=()=>{
      query=search.value.trim().toLowerCase().replace(/\s+/g,'');
      clearTimeout(timer);
      if(book)showTree();else timer=setTimeout(()=>loadBank(),240);
    };
    try{
      const {subjects}=await get('access');
      if(!valid())return;
      if(subjects.includes('math'))scope.add(new Option('高中数学精品','handouts'));
      for(const k of subjects){
        if(!names[k])continue;
        scope.add(new Option('高中'+names[k]+'题库','senior/'+k));
        if(['cn','math','en','phys','chem'].includes(k))scope.add(new Option('初中'+names[k]+'题库','junior/'+k));
      }
      if(!scope.options.length){tip.textContent='当前没有有效任教学科，请联系教务核对派师。';return;}
      await swap();
    }catch{tip.textContent='暂时无法确认任教学科，请关闭后重新打开。';}
  }
  window.TeacherPreparation={open};
})();
