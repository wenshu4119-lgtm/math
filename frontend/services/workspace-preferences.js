(() => {
  'use strict';
  const endpoint='/api/auth/preferences';
  const fieldNames=['practiceMinutes','agenda','notices'];
  const api=()=>window.MingshiV2Api;
  let current;
  const activeScope=()=>{
    const a=api()?.getSessionAuth?.();
    return a?.verified && a.sessionAccount && !a.trial && a.accountId && !api().getAccessCode?.()
      ? a.role+'.'+a.accountId : '';
  };
  const valid=(key,value)=>typeof value==='string'&&(
    key==='practiceMinutes'?['5','15','30'].includes(value):
    key==='agenda'?['today','recent'].includes(value):
    key==='notices'&&(value==='open'||/^closed:[a-f0-9]{64}$/.test(value)));
  const live=c=>c===current && c.scope===activeScope();
  const diskKey=(c,key)=>'mrxu.settings.v1.'+c.scope+'.'+key;
  const hasVersion=r=>Number.isSafeInteger(r?.revision)&&r.revision>=0;
  function row(c,key) {
    if(!c.rows.has(key)){
      const item={revision:0};
      try{
        const saved=JSON.parse(localStorage.getItem(diskKey(c,key)));
        if(hasVersion(saved)&&valid(key,saved.value)){
          item.revision=saved.revision;
          item.value=saved.value;
          if(saved.dirty===true)item.pending={value:item.value,revision:item.revision};
        }
      }catch{}
      c.rows.set(key,item);
    }
    return c.rows.get(key);
  }
  function cache(c,key,item){
    try{
      localStorage.setItem(diskKey(c,key),JSON.stringify({
        value:item.pending?.value??item.value,revision:item.revision,dirty:!!item.pending
      }));
    }catch{} // A disabled browser cache must not stop live synchronization.
  }
  function display(c,key,item) {
    const w=c.listeners.get(key);
    if(!live(c)||!w||!w.host.isConnected)return;
    const value=item.pending?.value??item.value;
    if(valid(key,value)&&value!==w.presented){
      if(w.apply(value)!==false)w.presented=value;
    }
  }
  function merge(c,key,remote,sent) {
    if(!live(c)||!hasVersion(remote)||remote.revision<1||!valid(key,remote.value))return;
    const r=row(c,key);
    if(remote.revision<r.revision)return;
    const dirty=!!r.pending;
    if(r.pending){
      if(r.pending===sent || r.pending.value===remote.value)delete r.pending;
      else if(sent||r.pending.fresh){r.pending.revision=remote.revision;r.pending.fresh=false;}
      else if(remote.revision>r.pending.revision){
        // Don't replay older offline changes over a more recent explicit choice.
        delete r.pending;
        window.MingshiV2App?.toast?.('另一台设备已更新此设置，已按最新选择显示。','info');
      }
    }
    const changed=r.revision!==remote.revision||r.value!==remote.value;
    r.revision=remote.revision;
    r.value=remote.value;
    if(changed||sent||dirty)cache(c,key,r);
    display(c,key,r);
  }
  function client(){
    const scope=activeScope();
    if(!scope)return null;
    if(current?.scope!==scope || (current?.stale && current.account.deref()!==api()?.getSessionAuth?.())){
      if(current)clearTimeout(current.timer);
      current={scope,account:new WeakRef(api().getSessionAuth()),rows:new Map(),listeners:new Map(),loaded:false,busy:false,again:false};
      for(const k of fieldNames)row(current,k);
    }
    return current;
  }
  function trigger(c,delay=0) {
    if(!live(c))return;
    if(c.busy){c.again=true;return;}
    clearTimeout(c.timer);
    c.timer=setTimeout(()=>void sync(c),delay);
  }
  async function sync(c){
    if(!live(c)||c.busy)return;
    c.timer=null;
    for(const [key,w] of c.listeners)if(!w.host.isConnected)c.listeners.delete(key);
    const pending=()=>[...c.rows.values()].some(x=>x.pending);
    if(!pending()&&(!c.listeners.size||document.hidden))return;
    c.busy=true;
    const request=options=>api().requestJson(endpoint,{
      timeoutMs:8000,cache:'no-store',headers:{'X-Mrxu-Preference-Scope':c.scope},upgradeOnLocked:false,...options
    });
    let retry=10000;
    try{
      if(!c.loaded||!pending()){
        const response=await request({});
        if(!live(c)||response?.scope!==c.scope||!response.ok)return;
        for(const key of fieldNames)merge(c,key,response.settings?.[key]);
        c.loaded=true;
      }
      for(const [key,item] of c.rows){
        if(!live(c))return;
        const sent=item.pending;
        if(!sent)continue;
        try{
          const response=await request({method:'POST',body:{key,value:sent.value,revision:sent.revision}});
          if(!live(c)||!response?.ok||response.scope!==c.scope)return;
          merge(c,key,response.settings?.[key],sent);
        }catch(e){
          if(!live(c))return;
          if(e.status===409&&e.code==='preference_changed'&&e.data?.scope===c.scope){
            const latest=e.data.settings?.[key];
            if(latest)merge(c,key,latest);
            continue;
          }
          throw e;
        }
      }
    }catch(e){
      if(!live(c))return;
      for (const item of c.rows.values())if(item.pending)item.pending.fresh=false;
      if(e.status===401||e.code==='account_changed'){c.stale=true;return;}
      retry=e.status===429?60000:15000;
    }finally{
      c.busy=false;
      if(live(c)&&!c.stale&&(pending()||c.listeners.size)){
        const next=c.again?80:retry;
        c.again=false;
        trigger(c,next);
      }
    }
  }
  function watch(key,host,apply) {
    const c=client();
    if(!c||!fieldNames.includes(key)||!host)return;
    c.listeners.set(key,{host,apply});
    const state=row(c,key);
    queueMicrotask(()=>display(c,key,state));
    if(!c.loaded||state.pending||!c.timer)trigger(c,60);
  }
  function choose(key,value,host) {
    const c=client();
    if(!c||c.stale||!valid(key,value)||!host?.isConnected||c.listeners.get(key)?.host!==host)return;
    const r=row(c,key);
    r.pending={value,revision:r.revision,fresh:!c.loaded&&!r.revision&&navigator.onLine!==false};
    const w=c.listeners.get(key);
    if(w)w.presented=value;
    cache(c,key,r);
    trigger(c,130);
  }
  const refresh=()=>{if(current&&live(current)&&!current.stale)trigger(current);};
  window.addEventListener('online',refresh);
  window.addEventListener('focus',refresh);
  document.addEventListener('visibilitychange',refresh);
  window.addEventListener('mrxu-session-expired',()=>{if(current)clearTimeout(current.timer);current=null;});
  window.MrxuPreferences=Object.freeze({watch,choose});
})();
