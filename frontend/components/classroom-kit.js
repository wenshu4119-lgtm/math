(() => {
  'use strict';
  const api=()=>window.MingshiV2Api;
  const renderMath=node=>window.MingshiV2App?.renderMath?.(node);
  const reader=()=>window.MingshiV2Components.StudentHandouts;
  const create=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  function button(label,action,primary=false) {
    const el=create('button',label,'v2-btn'+(primary?' v2-btn-primary':''));
    el.type='button';el.onclick=action;return el;
  }
  const typeName=kind=>({mother:'母题',variant:'变式',practice:'练习'}[kind]||'例题');
  const unique=questions=>[...new Map(questions.map(q=>[q.id||JSON.stringify(q.stem),q])).values()];
  const textOf=value=>typeof value==='string'?value:[value?.title,value?.body,value?.formula,value?.comment].filter(Boolean).join('　');
  const readable=(runs,stem)=>Array.isArray(runs)?reader().rich(runs,stem):create('p',textOf(runs));
  const merged=rows=>(rows||[]).map(textOf).filter(Boolean).join('\n');
  const stages=['仅题干','提示','推导','结论','变式'];
  const originals=[
    {id:'set-union-core',role:'mother',stem:'班里有 36 人，参加绘画的有 21 人，参加合唱的有 17 人，两项都参加的有 6 人。至少参加一项的有多少人？',
      hint:'把两个小组人数相加时，哪些同学被统计了两次？',work:'分别参加两组的人数为 21 和 17。把共同的 6 人减去一次，得到 21 + 17 − 6 = 32。',answer:'32 人'},
    {id:'set-union-inverse',role:'variant',stem:'某班有 40 人，选了摄影的有 26 人，选了书法的有 18 人，两项都没有选的有 5 人。两项都选的有多少人？',
      hint:'先求至少选了一项的人数。',work:'至少一项有 40 − 5 = 35 人。两组共计 44 人次，重复的 44 − 35 = 9 人。',answer:'9 人'},
    {id:'set-union-only',role:'variant',stem:'有 48 人参加至少一个社团，参加甲、乙社团的分别有 31 人和 28 人。只参加一个社团的有多少人？',
      hint:'把总人数分成只选甲、两项都选、只选乙三组。',work:'两项都选有 31 + 28 − 48 = 11 人。只参加一个社团的人数为 48 − 11。',answer:'37 人'}
  ];
  function lessonItems(lesson,title) {
    const items=[];
    const add=(q,role,hint)=>{
      if(!q?.stem)return;
      const steps=q.steps||q.methods?.[0]?.steps||[];
      items.push({id:q.id||q.stem,stem:q.stem,role,options:q.options||[],
        hint:hint||steps[0]?.title||q.thoughtChain?.[0]?.title||'找出题设中已知的条件和需要求出的量。',
        work:merged(steps)||q.explanation||q.scoring,answer:q.answer||q.conclusion,
        more:q.methods?.slice(1).map(m=>m.title+'\n'+merged(m.steps)).join('\n')});
    };
    for(const q of lesson?.deepDive?.examples||[])add(q,'mother');
    for(const t of lesson?.topics||[])add(t.studyGuide?.example,'mother',t.studyGuide?.methods?.conditions);
    for(const m of lesson?.models||[])for(const q of m.authoredPractice||[])add(q,'variant',m.triggers?.[0]);
    if(/集合.*运算|交集与并集|容斥/.test(title))items.push(...originals);
    const seen=new Set();
    return unique(items).filter(q=>{
      const key=String(q.stem).replace(/\s/g,'');
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  }

  function processOnly(runs) {
    if (!Array.isArray(runs)) return runs;
    const lines=[[]];
    for(const run of runs) {
      if(run.type==='break')lines.push([]);else lines.at(-1).push(run);
    }
    const safe=lines.filter(line=>{
      const text=line.map(r=>r.text||r.latex||'').join('').trim().replace(/^第\s*\d+\s*步[。．、：: ]*/,'');
      return text&&!/^(?:核对结果|参考答案|答案为|解答结果|本题选|所以选|因此选|故选|结论[：:])/u.test(text);
    });
    return safe.flatMap((line,i)=>i?[{type:'break'},...line]:line);
  }

  function question(q,index,level=0) {
    const card=create('article',null,'classroom-question');
    card.dataset.classQuestion=q.id;
    card.append(create('h3',(index+1)+'　'+typeName(q.role)),readable(q.stem));
    const options=create('div',null,'classroom-options');
    const compact=q.options?.every(opt=>JSON.stringify(opt).length<320&&!JSON.stringify(opt).includes('assetId'));
    if(compact)options.classList.add('is-compact');
    for (const opt of q.options||[]) {
      const line=create('div',null,'classroom-option');
      if(typeof opt==='string')line.append(create('span',opt));
      else line.append(create('b',opt.label||''),readable(opt.runs||opt.text));
      options.append(line);
    }
    if(options.childNodes.length)card.append(options);
    if(q.diagramSvg?.trim().startsWith('<svg')&&q.diagramSvg.length<140000){
      const image=create('img');image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q.diagramSvg);image.alt='题图';card.append(image);
    }
    const show=(label,body)=>{
      if(body==null||body===''||Array.isArray(body)&&!body.length)return;
      const block=create('section',null,'classroom-explanation');
      block.append(create('h4',label),readable(body,q.stem));card.append(block);
    };
    if(level>=1) show('提示',q.hint||q.explanation?.[1]?.runs||q.explanation?.[0]?.runs||'圈出题设条件，判断有哪些限制。');
    if(level>=2) show('推导',processOnly(q.work||q.explanation?.[2]?.runs||q.analysis));
    if(level>=3) {
      show('结论',q.answerText??q.answer);
      show('核对易错点',q.explanation?.[3]?.runs);
      if(q.more){
        const more=create('details');more.append(create('summary','其他解法'),create('p',q.more));card.append(more);
      }
    }
    return card;
  }

  async function typeset(node) {
    const katex=await reader()?.loadMath?.();
    if(katex)reader().typeset(node,katex);
    renderMath(node);
    for(const img of node.querySelectorAll('img'))img.loading='eager';
  }
  function drawer(title,opener) {
    const dialog=create('dialog',null,'classroom-dialog');
    dialog.setAttribute('aria-label',title);
    const head=create('header'),body=create('div',null,'classroom-body');
    const back=button('关闭',()=>dialog.close());
    back.setAttribute('autofocus','');
    head.append(create('h2',title),back);dialog.append(head,body);
    dialog.addEventListener('close',()=>{dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
    document.body.append(dialog);dialog.showModal();
    return {dialog,head,body};
  }

  function project(title,items,opener) {
    const set=unique(items);
    if(!set.length)return;
    const {dialog,head,body}=drawer('课堂演示模式',opener);
    dialog.classList.add('is-projecting');
    const toolbar=create('nav',null,'classroom-bar');
    toolbar.setAttribute('aria-label','分步展示');
    const select=create('select',null,'v2-select');select.setAttribute('aria-label','选择投屏题');
    for(const [i,q] of set.entries())select.add(new Option((i+1)+' · '+typeName(q.role),String(i)));
    const status=create('span');status.setAttribute('role','status');
    let level=0,idx=0;
    const next=button('显示提示',()=>{if(level===4)return change((idx+1)%set.length);level++;draw();},true);
    const prev=button('上一步',()=>{level=Math.max(0,level-1);draw();});
    const reset=button('只看题干',()=>{level=0;draw();});
    const blank=button('暂时遮屏',()=>{
      const hidden=!body.hidden;
      body.hidden=hidden;blank.textContent=hidden?'继续投屏':'暂时遮屏';
    });
    const change=i=>{idx=i;level=0;select.value=String(i);draw();};
    select.onchange=()=>change(Number(select.value));
    toolbar.append(select,prev,next,reset,blank,status);
    head.after(toolbar);
    function draw(){
      const q=set[idx];
      prev.disabled=level===0;reset.disabled=level===0;
      status.textContent=stages[level]+' · '+(idx+1)+' / '+set.length;
      next.textContent=level===4?'下一题':'显示'+stages[level+1];
      body.replaceChildren(create('p',title,'classroom-title'),question(q,idx,level));
      if(level===4){
        const others=set.filter(row=>row!==q);
        const variants=others.filter(row=>row.role==='variant');
        const visible=(variants.length?variants:others).slice(0,2);
        if(visible.length)body.append(create('h3','换个条件，独立作答'));
        else body.append(create('p','当前只选了一题。返回备课页可加入同类变式。'));
        for(const row of visible){
          const i=set.indexOf(row);
          const tile=question(row,i,0);
          tile.append(button('讲解这道题',()=>change(i)));body.append(tile);
        }
      }
      body.scrollTop=0;
      void typeset(body);
    }
    dialog.onkeydown=e=>{
      if(e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='ArrowRight'){e.preventDefault();next.click();}
      if(e.key==='ArrowLeft'){e.preventDefault();prev.click();}
    };
    draw();
  }

  let defaultPrint=null;
  function printNode(title,items,solutions) {
    const sheet=create('div',null,'classroom-print');
    sheet.dataset.edition=solutions?'teacher':'student';
    sheet.append(create('h1',title),create('p',solutions?'教师版 · 含提示、推导与结论':'学生版　姓名 ______________　日期 ____________'));
    for(const [i,q] of unique(items).entries()){
      const card=question(q,i,solutions?3:0);
      if(!solutions)card.append(create('div',null,'classroom-writing'));
      sheet.append(card);
    }
    return sheet;
  }
  function mountPrint(sheet) {
    endPrint();
    const style=create('style','@page { size:A4 portrait; margin:14mm 16mm; }');
    style.id='classroom-page-rule';
    document.head.append(style);
    document.body.append(sheet);
    document.body.classList.add('classroom-printing');
  }
  function endPrint(){
    document.body.classList.remove('classroom-printing');
    document.getElementById('classroom-page-rule')?.remove();
    document.body.querySelector(':scope > .classroom-print')?.remove();
  }
  async function print(title,items,solutions=false) {
    if(!items.length)return;
    const sheet=printNode(title,items,solutions);mountPrint(sheet);
    await typeset(sheet);
    await Promise.all([...sheet.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));
    await document.fonts?.ready;
    if(!sheet.isConnected)return;
    if([...sheet.querySelectorAll('img')].some(img=>!img.naturalWidth)){
      endPrint();window.MingshiV2App?.toast?.('题图加载失败，请重试后打印。','warn');return;
    }
    window.print();
  }
  window.addEventListener('afterprint',endPrint);
  window.addEventListener('beforeprint',()=>{
    if(document.body.classList.contains('classroom-printing')||!defaultPrint?.host.isConnected||
      !defaultPrint.host.getClientRects().length||document.querySelector('dialog[open]'))return;
    mountPrint(defaultPrint.sheet.cloneNode(true));
  });

  function mount(host,title,items) {
    if(!host||!items.length)return;
    const group=create('div',null,'classroom-actions');
    const controls=[button('课堂演示模式',e=>project(title,items,e.currentTarget),true),
      button('A4 学生版',()=>print(title,items)),button('A4 教师版',()=>print(title,items,true))];
    group.append(...controls);host.append(group);
    const sheet=printNode(title,items,false);
    defaultPrint={host,sheet};
    void typeset(sheet);
  }
  window.ClassroomKit={mount,lessonItems,project,print,question,drawer,typeset,create,button,originals};
})();
