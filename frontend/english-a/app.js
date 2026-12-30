const $=s=>document.querySelector(s),root=$('#app')
const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const endpoint='/api/v1/english-ledger', vocab=location.pathname.endsWith('vocab')
const sid=new URLSearchParams(location.search).get('sid')
const query=sid?'?sid='+encodeURIComponent(sid):''
const modes={flash:'认读翻卡',pair:'形近辨析',spell:'拼写与变形',pool:'生词池',sentence:'每日句子',phrase:'搭配辨义'}
const href=k=>'/student/english-vocab'+query+'#'+k
const mode=()=>Object.hasOwn(modes,location.hash.slice(1))?location.hash.slice(1):'flash'
const lamps={gray:'待测评',red:'红灯',yellow:'黄灯',green:'绿灯'}
let d,flipped=false,busy=false,feedback=null,timer,pending=null,idx=0
const notify=s=>{clearTimeout(timer);$('#note').textContent=s;timer=setTimeout(()=>$('#note').textContent='',2600)}
const count=()=>Object.values(d.progress.completed).filter(Boolean).length
const tag=(s,c='')=>`<span class="tag ${c}">${esc(s)}</span>`
const word=id=>d.deck.find(x=>x.id===id)
const go=(k,s,c='')=>`<a class="btn ${c}" href="${href(k)}">${esc(s)}</a>`
function btn(a,t,c='',v='',disabled=false){return `<button type="button" data-act="${a}" data-val="${esc(v)}" class="${c}" ${disabled?'disabled':''}>${esc(t)}</button>`}
function title(t,k){return `<div class="between"><div><div class="kicker">${k}</div><h1>${t}</h1></div><div class="meta">${tag(d.readOnly?'只读预览':d.preview?'本地预览':'学习中','green')}<small>${esc(d.day.replaceAll('-','.'))}</small></div></div>`}
const icons=['M3 5q4-2 9 1 5-3 9-1v14q-4-2-9 1-5-3-9-1Z M12 6v14','M4 4h16v16H4z M8 9h8 M8 13h5 M16 16h4','M4 5h16v11H9l-5 4Z M8 9h8 M8 12h4','M9 15l6-6 M7 11l-2 2a4 4 0 0 0 6 6l2-2 M17 13l2-2a4 4 0 0 0-6-6l-2 2','M3 16v-5a9 9 0 0 1 18 0v5 M3 13h4v7H5q-2 0-2-2z M21 13h-4v7h2q2 0 2-2Z']
const icon=i=>`<span class="ico"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[i]}"/></svg></span>`
function ledger(){
 const {completed,daily}=d.progress
 const assignments=d.tasks.filter(x=>x.kind==='legacy'||x.kind==='homework')
 const submitted=assignments.filter(x=>x.state==='done').length
 const slots=d.slots.map(([k,n,m],i)=>{
 const r=d.full?.parts[k],l=r?.light||'gray'
 return `<div class="slot" style="--tone:${['#b6bcb9','#1a7268','#488981','#75a497','#96b6a4','#d9954e','#bf744b'][i]}">${n}<b>${m}<span>分</span></b><small><i class="dot ${l}"></i>${i===0?'未测 / 待开放':r?r.value+' · '+lamps[l]:'待测评'}</small></div>`}).join('')
 const tasks=[
 ['vocab','单词巩固',10,`认读 ${daily.flash.count} / ${daily.flash.total}　辨析 ${Math.min(daily.pair.count,1)} / 1`,'flash'],
 ['pool','做题生词池',5,d.queue.length?'优先复测　'+d.queue.length:'今日无待清，确认后打卡','pool'],
 ['sentence','每日句子',8,`原题语境与写作填空　${daily.sentence.count} / 3`,'sentence'],
 ['phrase','搭配与熟词生义',4,`短语辨义　${daily.phrase.count} / 3`,'phrase'],
 ['listening','听力磨耳',null,'音频未开放，不计入今日任务']]
 const readers={admin:'管理员基线',teacher:'老师推送',mistake:'错题 / 不会',daily:'阶段每日'}
 const taskRows=Object.entries(readers).map(([src,name])=>{
 const rows=d.tasks.filter(t=>t.source===src)
 return `<div class="task"><div class="between"><b>${name}</b>${tag(src==='daily'?count()+' / 4':String(rows.length+(src==='mistake'?d.wrong.length:0)))}</div>
 ${rows.map(t=>`<div class="between"><p>${esc(t.title)}</p>${t.kind==='legacy'?(t.state==='done'?tag('已提交','green'):d.readOnly?tag('待提交'):'<a href="/student/cockpit?special=1&amp;homework='+encodeURIComponent(t.task_id)+'">查看原作业 →</a>'):t.state==='done'?tag('已完成','green'):completed[t.slot]?btn('task','确认完成','soft',t.task_id,d.readOnly):go(t.slot==='vocab'?'flash':t.slot,'去练习','link')}</div>`).join('')}
 ${src==='daily'?'<small>跟随每日常规进度，按日更新</small>':src==='mistake'&&d.wrong.length?d.wrong.map(id=>go(d.attempted.findLast(x=>x.id===id)?.track,'复练 '+(modes[d.attempted.findLast(x=>x.id===id)?.track]||''),'link')).join(''):!rows.length?'<small>暂时没有任务</small>':''}</div>`}).join('')
 return title('英语 150 分提分账本','高考英语　/　卷面与任务')+`
 <section class="hero card"><div class="over">
 <div><small>最近已核全卷</small><div class="big">${d.full?.value??'待测评'}<span> / 150</span></div><small>笔试折算单独列示</small></div>
 <div><small>今日常规</small><div class="big">${count()} / 4</div><small>听力待开放 · 今日作业　${assignments.filter(x=>x.day===d.day&&x.state==='done').length} / ${assignments.filter(x=>x.day===d.day).length}</small></div>
 <div><label for="goal"><small>阶段目标 · 仅个人试算</small></label><div class="row"><input type="number" id="goal" min="1" max="150" step="0.5" placeholder="输入目标分" value="${d.stage?.goal_m!=null?d.stage.goal_m/1000:''}"><button data-act="trial">试算目标</button></div><small id="trial">试算不保存，不改变成绩或任务</small></div>
 </div><div class="slots">${slots}</div></section>
 <div class="grid"><section class="card"><div class="between heading"><h2>每日常规</h2>${tag(count()+' / 4（听力待开放）','green')}</div>
 ${tasks.map(([k,t,m,desc,target],i)=>`<div class="line ${!m?'dim':''}">${icon(i)}<div class="info"><h3>${t}</h3><small>${m?m+' 分钟 · ':''}${completed[k]?'已完成':desc}</small></div>${!m?tag('待开放'):go(k==='vocab'&&daily.flash.count>=daily.flash.total&&!daily.pair.count?'pair':target,completed[k]?'再练':i===0?'去背词 →':'去完成',completed[k]?'soft':i===0?'primary':'')}</div>`).join('')}</section>
 <section class="card"><div class="between heading"><h2>阶段任务</h2><small>按来源分组</small></div>${taskRows}</section></div>
 <section class="card"><div class="between heading"><h2>作业与考试记录</h2><small>作业已提交　${submitted} / ${assignments.length}　·　不计入每日常规</small></div>
 <div class="scroller"><table><thead><tr><th>日期</th><th>作业 / 考试</th><th>口径</th><th>对 / 错</th><th>原始记录</th><th>复核</th></tr></thead><tbody>
 ${d.exams.map(r=>`<tr><td>${esc(r.day)}</td><td>${esc(r.title)}</td><td>${r.label}</td><td>${r.correct??'—'} / ${r.wrong??'—'}</td><td>${r.value} / ${r.max}${r.reference!=null?'<small>笔试折算 '+r.reference+' / 150</small>':''}</td><td>${r.confirmed?'已核':'待复核'}</td></tr>`).join('')}</tbody></table></div>
 ${!d.exams.length?'<div class="empty">待测评 · 暂无作业或考试成绩</div>':''}</section>
 <div id="trialResult"></div>`
}
function trial(){
 const input=$('#goal'),g=input.valueAsNumber
 if(!input.checkValidity()||!Number.isFinite(g)){notify('请输入 1 至 150 之间的目标分，支持半分');return}
 const n=d.full?.value
 $('#trial').textContent='目标 '+g+' 分 · '+(n==null?'待测评，暂不计算差距':n>=g?'已达目标':'还差 '+Number((g-n).toFixed(3))+' 分')
 let sum=0
 const list=d.slots.map(([k,name,max],i)=>{
 const value=i===6?g-sum:Math.round(g*max/150*100)/100;sum+=value
 return name+' '+Number(value.toFixed(2))})
 $('#trial').textContent+='　｜　按满分比例试分　'+list.join(' · ')
}
function flash(){
 const p=d.progress,w=word(p.next[0]),q=p.daily.flash
 const slash=p.exempt.map(id=>`<div class="between"><b>${esc(word(id)?.word)}</b>${btn('undo','撤销免测','link',id,d.readOnly)}</div>`).join('')
 return `<div class="between"><b>${q.count>=q.total?'自主加练':'今日认读'}　${q.count} / ${q.total}</b>${tag(p.queue?'组尾重推 '+p.queue:'先复习，再学新词','green')}</div>
 ${w?`<button class="face" data-act="flip"><small>${d.queue.includes(w.id)?'生词优先':d.srs.some(x=>x.entry_id===w.id)?'复习':'认读'}</small><strong>${esc(w.word)}</strong>${flipped?`<p>${esc(w.meaning)}</p>${w.context?`<div class="context">${esc(w.context.text)}</div><small>原题语境</small>`:''}`:'<small>点击卡片或按空格键查看释义</small>'}</button>
 <div class="actions">${btn('flash','忘记','redbtn','forget',!flipped||d.readOnly)}${btn('flash','模糊','gold','fuzzy',!flipped||d.readOnly)}${btn('flash','认识','primary','known',!flipped||d.readOnly)}</div>
 <div class="between">${btn('flash','熟词一键斩','link','slash',d.readOnly)}${w.context?btn('add','＋ 加入生词池','link',w.id,d.readOnly):''}</div>`:'<p class="empty">今日认读完成，等待下次复习</p>'}
 ${q.count>=q.total&&!p.daily.pair.count?go('pair','接着完成形近辨析 →','soft'):''}
 ${slash?'<details open><summary>已免测 · 可撤销</summary>'+slash+'</details>':''}`
}
function quiz(track){
 const pool=track==='pool'
 if(feedback)return `<div class="result ${feedback.ok?'':'bad'}"><h2>${feedback.ok?'答对了':'再记一次'}</h2><p>正确答案　<strong>${esc(feedback.solution)}</strong></p>
 <p>${feedback.hits===2?'跨天连对，已毕业':feedback.hits===1?'今日已通过，明天再测':feedback.ok?'已保存本次练习':feedback.queued?'已加入生词池，优先复测':'已记录，稍后可重练'}</p></div>${btn('next','继续 →','primary')}`
 if(pool&&!d.queue.length)return `<div class="empty"><h2>今日无待清</h2><p>连续两天答对后毕业，原题来源保留。</p></div>
 ${d.progress.completed.pool?tag('今日已打卡','green'):btn('check','确认今日生词池','primary','',d.readOnly)}`
 let q,n
 if(pool){
 const w=word(d.queue[0])
 q={id:w.id,prompt:w.context.text.replace(new RegExp('\\b'+w.word+'\\b','ig'),'_____')};n=d.queue.length
 }else{
 const items=d.work.filter(x=>x.track===track)
 const done=new Set(d.attempted.filter(x=>x.track===track&&x.ok).map(x=>x.id))
 const remain=items.filter(x=>!done.has(x.id)).sort((a,b)=>Number(d.wrong.includes(b.id))-Number(d.wrong.includes(a.id)))
 if(!items.length)return '<p>暂无已核准练习</p>'
 if(!remain.length&&idx===0)return '<p class="empty">本轮练习已完成</p>'+btn('again','再练一轮','soft')
 q=remain[0]||items[(idx-1)%items.length];n=remain.length
 }
 return `<div class="between"><b>${modes[track]}</b>${tag(n?'待练 '+n:'加练','green')}</div><div class="face quiz"><small>${pool?'原题语境 · 填写缺词':q.choices?'选出正确答案':'请输入完整单词'}</small><div class="context">${esc(q.prompt)}</div></div>
 <form id="quiz" data-id="${esc(q.id)}">${q.choices?`<div class="actions">${q.choices.map(x=>btn('pick',x,'soft',x,d.readOnly)).join('')}</div>`:`<div class="row"><input name="answer" aria-label="填写答案" autocomplete="off" spellcheck="false" placeholder="填写答案" maxlength="120" required><button type="submit" class="primary" ${d.readOnly?'disabled':''}>提交</button></div>`}</form>`
}

function cabin(){
 const k=mode(),p=d.progress,progress=track=>new Set(d.attempted.filter(x=>x.track===track&&x.ok).map(x=>x.id)).size
 return title('核心词汇舱','高考英语　/　认读与复习')+`<div class="stats">${[['认读通过',p.known+' / '+d.deck.filter(x=>x.kind==='word').length],['今日辨析',progress('pair')+' / '+d.work.filter(x=>x.track==='pair').length],['今日拼写',progress('spell')+' / '+d.work.filter(x=>x.track==='spell').length],['到期复习',p.due]].map(([t,n])=>`<div><small>${t}</small><b>${n}</b></div>`).join('')}</div>
 <div class="vgrid"><section class="card"><div class="modes">${Object.entries(modes).map(([m,t])=>btn('mode',t,m===k?'primary':'',m)).join('')}</div>
 ${k==='flash'?flash():quiz(k)}</section><div class="stack">
 <section class="card banner"><div class="between"><h2>今日常规</h2>${tag(count()+' / 4','green')}</div>
 <p>认读、辨析均完成后，自动记录单词巩固。</p>
 ${Object.entries({flash:'认读',pair:'辨析',sentence:'句子',phrase:'搭配'}).map(([m,t])=>`<div class="between"><span>${t}　${Math.min(p.daily[m].count,p.daily[m].total)} / ${p.daily[m].total}</span>${btn('mode','练习 →','link',m)}</div>`).join('')}</section>
 <section class="card"><div class="between"><h2>做题生词池</h2>${tag('待练 '+d.queue.length,'yellow')}</div>
 <small>生词优先。连续两天在原题中答对后毕业。</small>
 ${d.pool.map(x=>`<div class="between"><b>${esc(k==='pool'&&d.queue.includes(x.entry_id)?'待复测':x.word_key)}</b>${tag(x.state==='resolved'?'已毕业':x.hits?'次日复测':'待复测')}</div>`).join('')}
 ${btn('mode','打开生词池 →','link','pool')}
 <details><summary>旧生词本 · 只读　${d.legacy.length}</summary>${d.legacy.map(x=>`<p>${esc(x.word)}　${esc(x.meaning)}</p>`).join('')||'<small>暂无记录</small>'}</details></section>
 <section class="card"><h3>复习安排</h3><small>忘记的词在本组末尾再出现，模糊的词次日再测。连续答对按 1、3、7、14、30 天延长间隔。</small>
 ${d.srs.filter(x=>!x.exempt).sort((a,b)=>a.next_day.localeCompare(b.next_day)).slice(0,4).map(x=>`<div class="between"><span>${esc(word(x.entry_id)?.word)}</span><small>${x.next_day}</small></div>`).join('')}</section></div></div>`
}
function draw(){
 $('#mode').textContent=d.preview?'本机隔离 · 练习材料待教研复核':'学习记录'
 root.innerHTML=(pending?'<div class="result bad">提交回执待确认　'+btn('retry','重试原提交','primary')+'</div>':'')+(vocab?cabin():ledger())
}
async function load(){
 const r=await fetch(endpoint+query,{cache:'no-store'}),x=await r.json()
 if(!r.ok)throw Error(x.message)
 d=x;draw()
}
const storage=()=> 'english-a-pending:'+d.student
async function save(kind,track,id,answer='',retry=false){
 if(busy||d.readOnly)return
 if(pending&&!retry){notify('请先确认上次提交');return}
 busy=true
 const b=pending||{kind,track,id,answer,day:d.day,version:d.version,nonce:crypto.randomUUID()}
 try{
 pending=b;localStorage.setItem(storage(),JSON.stringify(b))
 const r=await fetch(endpoint+'/event',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)})
 const x=await r.json()
 if(!r.ok&&r.status>=500)throw Error(x.message)
 localStorage.removeItem(storage());pending=null;flipped=false
 if(!r.ok){if(r.status===403||r.status===401){root.textContent=x.message;return}await load();notify(x.message);return}
 const msgs={slash:'已免测，可撤销',undo:'已撤销免测',forget:'已加入组尾，明天再测',fuzzy:'已安排次日复习',known:'已保存认读记录'}
 if(['quiz','poolQuiz'].includes(b.kind))feedback=x.result
 if(b.kind==='poolAdd'&&vocab&&mode()==='flash')location.hash='pool'
 await load()
 notify(x.duplicate?'已核对原回执':msgs[b.answer]||'学习记录已保存')
 }catch{draw();notify(pending?'暂未确认，请重试原提交':'请刷新读取最新记录')}
 finally{busy=false}
}
function submitAnswer(val){
 const k=mode(),q=$('#quiz')
 if(!val.trim()||!q)return
 save(k==='pool'?'poolQuiz':'quiz',k,q.dataset.id,val)
}
root.addEventListener('submit',e=>{e.preventDefault();submitAnswer(e.target.answer.value)})
root.addEventListener('click',e=>{
 const b=e.target.closest('[data-act]')
 if(!b||busy)return
 const a=b.dataset.act,v=b.dataset.val
 if(a==='trial')return trial()
 if(a==='mode'){if(mode()===v){feedback=null;idx=0;draw()}else location.hash=v;return}
 if(a==='flip'){flipped=!flipped;draw()}
 if(a==='flash')save('flash','flash',d.progress.next[0],v)
 if(a==='undo')save('flash','flash',v,'undo')
 if(a==='add')save('poolAdd','pool',v)
 if(a==='check')save('poolCheck','pool','pool')
 if(a==='pick')submitAnswer(v)
 if(a==='task')save('task','task',v)
 if(a==='retry')save(null,null,null,'',true)
 if(a==='next'||a==='again'){feedback=null;if(idx||a==='again')idx++;draw()}
})
window.addEventListener('keydown',e=>{if(e.code==='Space'&&e.target===document.body&&$('[data-act=flip]')){e.preventDefault();$('[data-act=flip]').click()}})
window.addEventListener('hashchange',()=>{feedback=null;idx=0;flipped=false;if(d)draw()})
window.addEventListener('pageshow',e=>{if(e.persisted)location.reload()})
document.querySelectorAll('.tabs a').forEach(a=>{a.classList.toggle('on',a.pathname===location.pathname);a.search=query})
if(sid){
 document.querySelector('.old').remove()
 document.querySelector('.logo').href='/student/english-ledger'+query
}
try{await load();if(!d.readOnly){pending=JSON.parse(localStorage.getItem(storage())||'null');draw()}}
catch(e){root.textContent=e.message||'读取失败，请刷新重试'}
