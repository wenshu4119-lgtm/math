// Two isolated devices use real login cookies, Worker route handlers and disposable D1.
const assert=require('node:assert/strict');
const {resolve}=require('node:path');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const {asset,fixture,origin,password}=require('./core-workspace-browser.cjs');
const path='/api/auth/preferences';
(async()=>{
 const {default:worker}=await import('../paper-worker.mjs');
 (await import('../scripts/pack-workspace.mjs')).buildWorkspace(resolve(__dirname,'..'));
 const {env,sql,close}=await fixture();
 const browser=await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server'],executablePath:process.env.CHROME_PATH||process.env.ENROLLMENT_CHROMIUM_PATH});
 const errors=[],writes=[];
 let important='one';
 async function device(role,width,blockCache=false) {
  const page=await browser.newPage({viewport:{width,height:876},isMobile:width<700,hasTouch:width<700,serviceWorkers:'block'});
  page.setDefaultTimeout(18000);
  if(blockCache)await page.addInitScript(()=>{
    const before=Storage.prototype.setItem;
    Storage.prototype.setItem=function(name,value){
      if(name.startsWith('mrxu.settings.')||name.startsWith('mrxu.today.minutes')||
         name.startsWith('mrxu.teacher.window.')||name.startsWith('mrxu_workbench_notices:'))throw Error('cache unavailable');
      return before.call(this,name,value);
    };
  });
  const dev={page,stall:null,offline:false,owner:role,received:0,posts:0};
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url()),p=url.pathname;
    if(url.origin!==origin)return route.abort();
    if(p===path&&req.method()==='POST'&&dev.stall){const wait=dev.stall;dev.stall=null;await wait;}
    if(p===path&&dev.offline)return route.abort('internetdisconnected');
    try{
      const incoming=new Request(url,{method:req.method(),headers:await req.allHeaders(),body:req.postDataBuffer()});
      const real=/^\/api\/(?:auth\/|student\/|parent\/|membership\/|teacher\/roster|v1\/(?:membership|enrollment\/diagnoses|student-file-archives))/.test(p);
      const res=p==='/api/workbench/notices'?
       Response.json({scope:role,notices:[{id:'notice-'+important,message:'隔离通知',important:true,target:{kind:'membership'}}]}):
       real||req.isNavigationRequest()?await worker.fetch(incoming,env):p.startsWith('/api/')?Response.json({ok:true}):asset(incoming);
      if(res.status>=500)errors.push([p,res.status]);
      if(p===path){
        if(req.method()==='POST'){
          const b=req.postDataJSON();
          writes.push({key:b.key,value:b.value,revision:b.revision,status:res.status});
          dev.posts++;
        }else dev.received++;
      }
      const headers=Object.fromEntries(res.headers);
      if(res.status>=300&&res.status<400)headers.location=new URL(headers.location,origin).href;
      await route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
    }catch(e){errors.push([p,e.name]);await route.abort().catch(()=>{})}
  });
  await page.goto(origin+'/login');
  const form=page.locator('#accountLoginForm');
  await form.locator('[name=identifier]').fill('e2e-'+role);
  await form.locator('[name=password]').fill(password);
  const loaded=page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.status()===200);
  await form.locator('[type=submit]').click();
  await loaded;
  await page.locator(role==='teacher'?'[data-agenda]':'[data-duration="5"]').waitFor();
  return dev;
 }
 async function refresh(d){
   const poll=d.page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='GET');
   await d.page.evaluate(()=>{
    document.activeElement?.blur();
    window.dispatchEvent(new Event('focus'));
   });
   const res=await poll;assert.equal(res.status(),200);
 }
 async function commit(d,action,expected=200) {
   const post=d.page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='POST');
   await action();
   const res=await post;
   assert.equal(res.status(),expected);
   await res.finished();
 }
 const duration=(d,n)=>d.page.locator('[data-duration="'+n+'"][aria-pressed=true]').waitFor();
 try{
  const a=await device('student',1440), b=await device('student',390,true);
  assert.equal(writes.length,0);
  await commit(a,()=>a.page.locator('[data-duration="15"]').click());
  await refresh(b);await duration(b,15);
  await commit(b,()=>b.page.locator('[data-duration="30"]').click());
  await refresh(a);await duration(a,30);
  await commit(a,()=>a.page.locator('[data-notice-collapse]').click());
  await refresh(b);await b.page.locator('[data-notice-expand]').waitFor();
  const folded=writes.at(-1).value;
  assert.match(folded,/^closed:[0-9a-f]{64}$/);
  important='new';
  await b.page.evaluate(()=>window.dispatchEvent(new Event('mrxu-workbench-update')));
  await b.page.locator('[data-notice-collapse]').waitFor();
  await refresh(b);
  assert(await b.page.locator('[data-notice-collapse]').isVisible());
  // Ignore stale edits that were queued before a newer selection on another device.
  a.offline=true;
  await a.page.locator('[data-duration="5"]').click();
  await a.page.waitForTimeout(250);
  await commit(b,()=>b.page.locator('[data-duration="15"]').click());
  a.offline=false;
  await commit(a,()=>a.page.evaluate(()=>{document.activeElement?.blur();window.dispatchEvent(new Event('online'))}),409);
  await duration(a,15);
  assert.equal(sql.prepare("SELECT revision FROM account_workspace_preferences WHERE setting='practiceMinutes'").get().revision,3);
  // A genuine offline choice reloads and transmits only the edited key on reconnect.
  a.offline=true;
  await a.page.locator('[data-duration="30"]').click();
  await a.page.waitForTimeout(220);
  await a.page.reload();
  await duration(a,30);
  a.offline=false;
  await commit(a,()=>a.page.evaluate(()=>window.dispatchEvent(new Event('online'))));
  await refresh(b);await duration(b,30);
  // The earlier response must not erase a second choice made during a slow upload.
  let release;
  a.stall=new Promise(resolve=>{release=resolve});
  const first=a.page.waitForRequest(req=>new URL(req.url()).pathname===path&&req.method()==='POST');
  await a.page.locator('[data-duration="5"]').click();
  await first;
  await a.page.locator('[data-duration="15"]').click();
  const last=a.page.waitForResponse(r=>new URL(r.url()).pathname===path&&r.request().method()==='POST'&&r.request().postDataJSON().value==='15');
  release();
  assert.equal((await last).status(),200);
  await refresh(b);await duration(b,15);
  const v=sql.prepare("SELECT revision FROM account_workspace_preferences WHERE setting='practiceMinutes'").get().revision;
  assert.equal(v,6);
  console.log('PASS offline reload preserves the edit. A later choice made in flight wins');
  console.log('PASS student preferences on both devices, no implicit writes, restricted storage, newer notices, stale offline edit');
  await a.page.close();await b.page.close();
  const t=await device('teacher',1440), u=await device('teacher',390,true);
  await commit(t,()=>t.page.locator('[data-agenda]').selectOption('recent'));
  await refresh(u);
  await u.page.waitForFunction(()=>document.querySelector('[data-agenda]')?.value==='recent');
  assert.equal(await u.page.locator('#teacherTodayTitle').innerText(),'近期待授课');
  await commit(u,()=>u.page.locator('[data-agenda]').selectOption('today'));
  await refresh(t);
  await t.page.waitForFunction(()=>document.querySelector('[data-agenda]')?.value==='today');
  assert.equal(await t.page.locator('#teacherTodayTitle').innerText(),'今日待授课');
  assert.equal(sql.prepare("SELECT count(*) n FROM account_workspace_preferences").get().n,3);
  assert.deepEqual(errors,[]);
  assert.equal(writes.filter(r=>r.status===409).length,1);
  // Change the cookie in a separate login without reloading the old teacher view.
  const login=await worker.fetch(new Request(origin+'/api/auth/login',{
    method:'POST',headers:{'Content-Type':'application/json',Origin:origin},
    body:JSON.stringify({account:'e2e-student',password})
  }),env);
  assert(login.ok);
  const pair=login.headers.getSetCookie()[0].split(';')[0],eq=pair.indexOf('=');
  const old=(await t.page.context().cookies(origin)).find(c=>c.name===pair.slice(0,eq));
  assert(old);
  await t.page.context().addCookies([{...old,value:pair.slice(eq+1)}]);
  await commit(t,()=>t.page.locator('[data-agenda]').selectOption('recent'),409);
  assert.equal(sql.prepare("SELECT setting_value FROM account_workspace_preferences WHERE setting='agenda'").get().setting_value,'today');
  assert.equal(sql.prepare("SELECT count(*) n FROM account_workspace_preferences").get().n,3);
  assert.equal(writes.filter(r=>r.status===409).length,2);
  console.log('PASS teacher time window synchronized in both directions and isolated from the learner');
 }catch(e){
  console.log('errors',errors.slice(0,4),'writes',writes.map(v=>[v.key,v.status]));
  for(const c of browser.contexts())for(const p of c.pages())console.log(new URL(p.url()).pathname,
    await p.evaluate(()=>({service:!!window.MrxuPreferences,role:window.MingshiV2Api?.getSessionAuth()?.role,
    verified:window.MingshiV2Api?.getSessionAuth()?.sessionAccount,focus:document.activeElement?.nodeName,
    active:document.querySelector('[data-duration][aria-pressed=true]')?.getAttribute('data-duration'),
    notices:document.querySelector('#v2WorkbenchNoticeRoot')?.hidden,agenda:document.querySelector('[data-agenda]')?.value})));
  throw e;
 }finally{await browser.close();close()}
})().catch(e=>{console.error(e);process.exitCode=1});
