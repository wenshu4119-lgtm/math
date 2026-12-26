// Only mounted by the login document and authenticated cockpit shells.
(() => {
  const script=document.currentScript;
  if(script.hasAttribute('data-login-entry')){
    const expected=script.dataset.explicitRole;
    let leaving=false;
    document.addEventListener('close',()=>{
      const user=window.MingshiV2Api?.getSessionAuth?.();
      // A compatible explicit return is owned by target-login.js. Other
      // supported deep links have already been resolved by workspaceEntry().
      if(leaving||!user?.sessionAccount||user.trial||user.role===expected)return;
      if(!['admin','teacher','student'].includes(user.role))return;
      if(location.pathname!=='/'+user.role||location.search)return;
      leaving=true;
      // /student performs its own fresh server-side entitlement check.
      location.replace(script.dataset[user.role]);
    },true);
    return;
  }

  // The five-step desk reuses the legacy header. Reuse its button only in
  // this document, including when the header is redrawn after a task.
  const nav=document.querySelector('meta[name="five-desk"]')&&document.getElementById('v2TopNavRoot');
  if(nav){
    const label=()=>{
      const button=nav.querySelector('#v2SignOutBtn');
      if(!button||button.hasAttribute('data-switch-account'))return;
      button.setAttribute('data-switch-account','');
      button.textContent='切换账号';
    };
    new MutationObserver(label).observe(nav,{childList:true,subtree:true});
    label();
  }
  window.addEventListener('pageshow',event=>{if(event.persisted)location.reload();});
  let busy=false;
  document.addEventListener('click',async event=>{
    const button=event.target.closest('button[data-switch-account]');
    if(!button)return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if(busy)return;
    busy=true;
    button.disabled=true;
    // Invalidate queued calendar and review prefetches before revoking the
    // cookie. An immediate switch need not wait for warm-up to finish.
    const cache=nav&&window.MingshiV2Components?.StudentTaskCache;
    cache?.sync?.(null);
    try{
      const response=await fetch('/api/auth/logout',{method:'POST',credentials:'same-origin',
        redirect:'error',headers:{'Content-Type':'application/json'},body:'{}'});
      if(!response.ok||(await response.json()).ok!==true)throw Error();
    }catch{
      cache?.sync?.(window.MingshiV2Api?.getSessionAuth?.());
      busy=false;
      button.disabled=false;
      button.textContent='退出失败，重试';
      return;
    }
    try{window.MingshiOfflineRecitation?.forget();}catch{}
    try{
      for(const key of ['mxu_session_access_code','mxu_session_account','mxu_session_role'])sessionStorage.removeItem(key);
    }catch{}
    location.replace('/login');
  },true);
})();
