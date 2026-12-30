import {esc,phase,pct,summary,tables,mark} from './math-results.js?v=mark30b';
const $=s=>document.querySelector(s),app=$('#app');
const labels={target:'得分靶点过关（综合）',single:'单点过关（基础）'};
let people,role,sid=new URL(location.href).searchParams.get('sid'),tab='target',data,selected='',busy=false;
const url=()=>'?sid='+encodeURIComponent(sid);
const get=id=>data.kb.find(k=>k.id===id)?.title||'待关联';
const opt=(v,name,current)=>`<option value="${esc(v)}" ${v===current?'selected':''}>${esc(name)}</option>`;
const select=(name,options)=>`<select aria-label="${name}" data-key="${name}">${options}</select>`;
function notice(msg){$('#notice').hidden=false;$('#notice').textContent=msg;setTimeout(()=>$('#notice').hidden=true,4300)}
function row(q,i,initial){
 const target=q.question_kind==='target';
 const tags=q.knowledge_tags;
 const controls=['主点','辅点一','辅点二'].slice(0,target?3:1).map((name,j)=>`<label>${name}${select(name,opt('',j===2?'可选':'请选择',tags[j])+data.kb.map(k=>opt(k.id,k.title,tags[j])).join(''))}</label>`).join('');
 const info=initial?`初评 ${initial.correct?'正确':'有误'} · ${initial.score}/${initial.max} · ${labels[initial.question_kind]} · ${initial.knowledge_tags.map(id=>esc(get(id))).join('、')}${initial.inferred?'（按题位匹配，请核对）':''}`:'待初评 · 请核对原图';
 return `<article class="mlQuestion" data-i="${i}"><div class="line"><b>${esc(q.label)} · ${pct(q.score,q.max)} ${q.answer?' · 作答 '+esc(q.answer):''}</b>
 <button type="button" data-flip>${q.score===q.max?'✓ 正确 · 改错':'✗ 有误 · 改对'}</button></div><small>${info}</small>
 <div class="mlInputs"><label>分类${select('分类',Object.entries(labels).map(([k,v])=>opt(k,v,q.question_kind)).join(''))}</label>
 ${target?`<label>题位${select('题位',opt('','请选择',q.slot)+data.paper.map(k=>opt(k.id,k.id+' · '+k.name,q.slot)).join(''))}</label>`:''}${controls}</div>
 <div class="inline"><label>得分 <input type="number" value="${q.score}" min="0" max="10000" data-key="score" required></label>
 <label>满分 <input type="number" value="${q.max}" min="1" max="10000" data-key="max" required></label></div>
 ${target?`<div class="inline"><b>卡壳子单点</b>${tags.map(id=>`<label><input type="checkbox" data-stuck="${esc(id)}" ${q.stuck?.includes(id)?'checked':''}>${esc(get(id))}</label>`).join('')}</div>`:''}</article>`;
}
const blank=i=>({label:String(i+1),question_kind:tab,slot:'',knowledge_tags:[],score:0,max:1});
function draw(){
 const batches=data.batches.filter(b=>!b.questions.length||b.questions.some(q=>q.question_kind===tab));
 const b=batches.find(v=>v.receipt===selected)||batches[0];
 selected=b?.receipt||'';
 app.innerHTML=`<header><div class="wrap ledgerNav"><a href="/${role}/cockpit">← 总控台</a><h1>数学 · 逐题评改</h1>
 <select aria-label="学生" id="student">${people.map(p=>opt(p.sid,p.name,sid)).join('')}</select></div></header>
 <main class="wrap mlReview"><nav class="panel pills">${Object.entries({...labels,points:'逐点统计'}).map(([k,v])=>`<button type="button" data-tab="${k}" class="${k===tab?'active':''}">${v}</button>`).join('')}</nav>
 ${tab==='points'?tables(data.stats):!b?'<section class="panel">当前分类暂无作业。</section>':`<section class="panel"><div class="line"><label>作业 <select id="batch">${batches.map((v,i)=>opt(v.receipt,v.day+' · '+phase(v.phase)+' · '+(v.source==='photo'?'拍照':'系统练习')+' · '+(batches.length-i),selected)).join('')}</select></label><b>待老师复核 ${data.stats.pending} 份</b></div>
 <small>同一份作业的两类题一起保存。请核对所有题，解答题可按步骤录入得分和满分。</small></section>
 <div class="mlSplit"><section class="panel mlOriginal"><h2>${b.source==='photo'?'作业原图':'系统内作答'}</h2>
 ${b.source==='photo'?`<a href="/api/v1/math-mark${url()}&amp;image=${b.receipt}" target="_blank" rel="noopener"><img alt="学生作业原图，点按放大" src="/api/v1/math-mark${url()}&amp;image=${b.receipt}"></a>`:''}
 <h3>${phase(b.phase)}</h3>${data.stats.receipts.find(r=>r.receipt===selected).summary.map(summary).join('')}
 ${b.phase==='reviewed'&&b.initial?'<h3>系统初评（暂定）</h3>'+initialSummary(b.initial):''}
 </section><form class="panel" id="review"><h2>${b.phase==='pending'?'手工录入':'复核与纠偏'}</h2><div id="questions"></div>
 ${b.phase==='pending'?'<button type="button" id="add">＋ 添加一题</button>':''}
 <div class="inline mlSave"><button class="primary" type="submit">保存复核</button>
 ${b.phase==='initial'?'<button type="button" id="confirm">批量确认初评无误</button>':''}
 <button type="submit" name="push">保存并推送勾选单点</button></div></form></div>`}</main>`;
 $('#student').onchange=e=>run(async()=>{sid=e.target.value;selected='';await refresh()});
 for(const el of document.querySelectorAll('[data-tab]'))el.onclick=()=>{tab=el.dataset.tab;selected='';draw()};
 if(!$('#review'))return;
 $('#batch').onchange=e=>{selected=e.target.value;draw()};
 const list=b.questions.length?structuredClone(b.questions):[blank(0)];
 const render=i=>row(list[i],i,b.initial?.[i]);
 $('#questions').innerHTML=list.map((_,i)=>render(i)).join('');
 if($('#add'))$('#add').onclick=()=>{if(list.length<25){list.push(blank(list.length));$('#questions').insertAdjacentHTML('beforeend',render(list.length-1))}};
 function update(e,flip=false){
  const el=e.target.closest('[data-i]');if(!el)return;
  const i=+el.dataset.i,q=list[i],k=e.target.dataset.key;
  if(flip)q.score=q.score===q.max?0:q.max;
  else if(k==='分类'){q.question_kind=e.target.value;q.knowledge_tags=q.knowledge_tags.slice(0,1);q.stuck=[];q.slot=''}
  else if(k==='题位')q.slot=e.target.value;
  else if(k==='max'||k==='score')q[k]=e.target.valueAsNumber;
  else if(k){
   const pos=['主点','辅点一','辅点二'].indexOf(k);
   q.knowledge_tags[pos]=e.target.value;q.knowledge_tags=q.knowledge_tags.filter(Boolean);
   q.stuck=q.stuck?.filter(id=>q.knowledge_tags.includes(id));
  }else q.stuck=[...el.querySelectorAll('[data-stuck]:checked')].map(c=>c.dataset.stuck);
  if(k==='score'||k==='max'){
   el.querySelector('b').textContent=q.label+' · '+pct(q.score,q.max);
   el.querySelector('[data-flip]').textContent=q.score===q.max?'✓ 正确 · 改错':'✗ 有误 · 改对';
  }else if(k||flip)el.outerHTML=render(i);
 }
 $('#questions').onchange=e=>update(e);
 $('#questions').onclick=e=>{if(e.target.closest('[data-flip]'))update(e,true)};
 function save(questions,push=false){
  if(push&&!questions.some(q=>q.stuck?.length))return notice('请先勾选卡壳子单点。');
  for(const [i,q] of questions.entries()){
   const tags=q.knowledge_tags;
   if(!Number.isSafeInteger(q.score)||!Number.isSafeInteger(q.max)||q.max<1||q.score>q.max||q.score<0||
    new Set(tags).size!==tags.length||(q.question_kind==='single'?tags.length!==1:!q.slot||tags.length<2))return notice('请核对第 '+(i+1)+' 题的分数、题位与知识点。');
  }
  run(async()=>{await mark(url(),{action:'review',questions,push,receipt:selected,revision:b.revision});await refresh();notice(push?'已复核并推送单点练习':'已复核，统计已重算')});
 }
 $('#review').onsubmit=e=>{e.preventDefault();save(list,e.submitter?.name==='push')};
 if($('#confirm'))$('#confirm').onclick=()=>{if(JSON.stringify(b.questions)!==JSON.stringify(list))return notice('已修改题目，请使用保存复核。');save(list)};
}
function initialSummary(list){
 const map=new Map();
 for(const q of list){
  const name=q.question_kind==='target'?'题位 '+q.slot:get(q.knowledge_tags[0]);
  const g=map.get(name)||{name,ok:0,n:0,tags:[]};g.ok+=q.score;g.n+=q.max;map.set(name,g);
 }
 return [...map.values()].map(g=>summary({...g,light:g.ok*10>=9*g.n?'green':g.ok*10>=8*g.n?'yellow':'red'})).join('');
}
async function refresh(){data=await mark(url());draw()}
async function run(fn){
 if(busy)return;busy=true;app.inert=true;
 try{await fn()}catch(e){notice(e.message);if(!data)app.textContent=e.message}finally{busy=false;app.inert=false}
}
run(async()=>{
 ({people,role}=await mark(''));
 if(!people.length){app.textContent='当前没有可批改的数学学员。';return}
 if(!people.some(p=>p.sid===sid))sid=people[0].sid;
 await refresh();
});
