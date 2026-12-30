// Mount adjacent to the existing English cockpit, leaving its innerHTML and handlers alone.
export function addEnglishEntry(container,allowed){
 if(allowed!==true||!container||container.parentElement.querySelector('[data-en-a]'))return
 const a=document.createElement('a')
 a.href='/student/english-ledger';a.dataset.enA='1'
 a.textContent='打开英语提分账本与核心词汇舱 →'
 a.style.cssText='display:block;margin:12px 0;padding:14px 18px;border-radius:12px;background:#145b54;color:white;font-weight:700;text-decoration:none'
 container.before(a)
 return ()=>a.remove()
}
