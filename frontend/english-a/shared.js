// The native mathematics surface stays mounted. English renders inside its own style scope.
const boot=document.querySelector('script[src*="/english-a/shared.js"]'),mathApp=document.getElementById('app')
const initial=boot.dataset.math,adminMath='/admin/math-stage',mathPath='/student/math-ledger'
const en='/student/english-ledger',voc='/student/english-vocab',api='/api/v1/english-ledger'
const english=()=>[en,voc].includes(location.pathname)
const native=()=>[adminMath,mathPath].includes(location.pathname)
const path=(sid)=>sid?'?sid='+encodeURIComponent(sid):''
let sid=new URLSearchParams(location.search).get('sid')||'',bound='',surface,host,shadow,stamp=0,scroll=0,loading=false
let mounted=!!initial,mathRoute=''
const sheet=document.createElement('link')
sheet.rel='stylesheet';sheet.href='/frontend/english-a/switch.css?v=nav1';document.head.append(sheet)
const reload=()=>location.reload()
const exit=()=>location.replace(sid?'/admin/english-access':'/student/cockpit?subject=en')
async function rights(id){
 const res=await fetch(api+'/navigation'+path(id),{cache:'no-store'})
 return res.ok?res.json():null
}
function subjectBar(bar,id){
 if(!bar?.isConnected||bar.querySelector('[data-switch]'))return
 const tabs=bar.querySelector('.tabs')
 if(!tabs)return
 const math=tabs.firstElementChild
 const a=document.createElement('a')
 a.textContent='英语';a.href=en+path(id);a.dataset.switch='en';a.title='英语 150 分提分账本'
 math.setAttribute('aria-current','page');tabs.setAttribute('aria-label','学科切换')
 math.after(a)
}
async function enhance(){
 const bar=mathApp.querySelector('.ledgerNav[data-view-sid]')
 if(!bar||bar.querySelector('[data-switch]')||bar.dataset.checking)return
 bar.dataset.checking='1'
 const id=bar.dataset.viewSid
 if(!id){subjectBar(bar,'');return}
 try{
  const res=await fetch(api+'/access',{cache:'no-store'})
  if(!res.ok)return
  const info=await res.json()
  if(!info.admin||!info.items.some(x=>x.sid===id&&x.on&&x.desk))return
  if((await rights(id))?.math)subjectBar(bar,id)
 }catch{/* Fail closed. Existing mathematics controls remain usable. */}
}
new MutationObserver(enhance).observe(mathApp,{childList:true,subtree:true})
enhance()
function navFor(g){
 const isAdmin=g.role==='admin'
 const math=sid?adminMath+'?preview='+encodeURIComponent(sid)+'#ledger':mathPath
 const top=shadow.querySelector('.top')
 const home=isAdmin?'/admin/english-access':sid?'/teacher/english-ledger':'/student/cockpit'
 top.innerHTML=`<a class="return" href="${home}">← ${sid?'返回名单':'全科总控台'}</a>
 <nav aria-label="学科切换" class="subjects">${g.math?`<a data-switch="math" href="${math}">数学</a>`:''}
 <a data-switch="en" href="${en+path(sid)}">英语</a></nav>
 <div class="links"><a data-switch="vocab" href="${voc+path(sid)}">核心词汇舱</a>${sid?'<strong>只读预览</strong>':'<a class="legacy" href="/student/cockpit?subject=en">原英语专舱 ↗</a>'}</div>`
 for(const a of top.querySelectorAll('[data-switch]'))if(a.pathname===location.pathname)a.setAttribute('aria-current','page')
 document.title=(location.pathname===voc?'核心词汇舱':'英语 150 分提分账本')+' · 考点消灯'
}
async function openEnglish(dest,push){
 if(surface?.busy())return
 const id=dest.searchParams.get('sid')||''
 if(host&&id!==bound){location.assign(dest.href);return}
 const n=++stamp
 // Overlap the student's first reads. Both endpoints authorize the request independently.
 const first=!surface&&!id&&english()&&!push
 const [g,appModule,initialResponse]=await Promise.all([
  rights(id),
  !surface?import('./app.js?v=nav2'):null,
  first?fetch(api,{cache:'no-store'}):null
 ])
 if(n!==stamp)return
 if(!g){if(english()||!push)exit();else reload();return}
 sid=id
 if(native()){
  scroll=window.scrollY
  mathRoute=id?adminMath+'?preview='+encodeURIComponent(id)+'#ledger':location.pathname+location.search+location.hash
 }
 if(push)history.pushState({ledger:'en'},'',dest)
 if(!host){
  bound=id
  host=document.createElement('div');host.id='english-view'
  shadow=host.attachShadow({mode:'open'})
  shadow.innerHTML=`<link rel="stylesheet" href="/frontend/english-a/app.css?v=nav1"><header><div class="top"></div></header><main id="app" aria-live="polite">正在读取学习记录…</main><div id="note" role="status"></div><footer>MRXU　/　高考英语 · <span id="mode"></span></footer>`
  // Do not expose clickable controls before the shadow stylesheet has laid out the bar.
  host.hidden=true
  const css=shadow.querySelector('link')
  const styled=new Promise((yes,no)=>{css.onload=yes;css.onerror=no})
  document.body.append(host)
  if(!css.sheet)await styled
 }
 mathApp.hidden=true;host.hidden=false;document.querySelector('#notice').hidden=true
 navFor(g)
 window.scrollTo(0,0)
 if(!surface){
  surface=await appModule.mountEnglish(shadow,exit,initialResponse)
 }else await surface.show()
}
async function openMath(dest,push){
 const n=++stamp
 if(surface?.busy())return
 if(!(await rights(sid))?.math){reload();return}
 if(n!==stamp)return
 if(push)history.pushState({ledger:'math'},'',mathRoute||dest)
 if(host)host.hidden=true
 mathApp.hidden=false
 document.title=sid?'数学 · 只读预览':'数学 · 递进提分账本'
 if(!mounted){
  mounted=true
  await import('/frontend/components/math-ledger.js?v=nav2')
 }
 enhance();window.scrollTo(0,scroll)
}
// Keep the last intent while the network request for a prior panel is in flight.
let nextMove
async function run(f){
 nextMove=f
 if(loading)return
 loading=true
 try{
  while(nextMove){
   const move=nextMove;nextMove=null
   await move()
  }
 }catch{
  const note=document.getElementById('notice');note.hidden=false;note.textContent='切换未完成，请刷新重试。'
 }finally{loading=false}
}
document.addEventListener('click',event=>{
 if(event.button!==0||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
 const a=event.composedPath().find(x=>x instanceof HTMLAnchorElement)
 if(!a||a.origin!==location.origin)return
 const target=new URL(a.href)
 if(!a.dataset.switch&&!(english()&&target.pathname===voc))return
 event.preventDefault()
 run(()=>target.pathname===en||target.pathname===voc?openEnglish(target,true):openMath(target,true))
},true)
window.addEventListener('popstate',()=>{
 const to=new URL(location.href)
 if(surface?.busy()){reload();return}
 if(english())run(()=>openEnglish(to,false))
 else if(native()&&host&&(!host.hidden||loading))run(()=>openMath(to,false))
})
window.addEventListener('hashchange',()=>{if(english())surface?.reset()})
window.addEventListener('keydown',e=>{if(english()&&e.code==='Space'&&e.target===document.body){e.preventDefault();surface?.key()}})
window.addEventListener('pageshow',e=>{if(e.persisted)reload()})
document.addEventListener('visibilitychange',async()=>{
 if(document.hidden)return
 try{
  if(english()&&!await rights(sid))exit()
  if(native()&&!sid&&mathApp.querySelector('[data-switch]')&&!await rights(''))reload()
 }catch{/* A network outage must not discard a draft. */}
})
if(english())run(()=>openEnglish(new URL(location.href),false))
