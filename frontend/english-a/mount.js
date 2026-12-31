const link=document.createElement('link')
link.rel='stylesheet';link.href='/frontend/english-a/doors.css?v=nav1';document.head.append(link)
const bar=document.createElement('div')
bar.className='ledger-doors';bar.setAttribute('aria-label','提分账本')
bar.innerHTML='<a href="/student/math-ledger"><em>∑</em><span><b>数学提分账本</b><small>得分靶点 · 递进练习</small></span><i>→</i></a><a data-en-a href="/student/english-ledger"><em>Aa</em><span><b>英语提分账本</b><small>150 分 · 核心词汇舱</small></span><i>→</i></a>'
if(!document.querySelector('script[data-double]')){bar.firstElementChild.remove();bar.style.gridTemplateColumns='1fr'}
const mount=()=>{
 const tabs=document.querySelector('.sx-nav')
 const page=document.querySelector('#enCockpitRoot,.en-cockpit')||document.querySelector('.wrap.mast')?.parentElement
 if(tabs){if(tabs.nextElementSibling!==bar)tabs.after(bar)}
 else if(page){if(page.previousElementSibling!==bar)page.before(bar)}
 else if(!bar.isConnected)document.body.prepend(bar)
}
new MutationObserver(mount).observe(document.body,{childList:true,subtree:true})
mount()
