// Real Worker with a local asset binding and a disposable browser. No external requests.
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const {readFileSync,existsSync,statSync}=require('node:fs');
const {join,resolve,extname}=require('node:path');
const assert=require('node:assert/strict');
const origin='https://mrxu.uk';
const base=resolve(__dirname,'..');
const types={'.html':'text/html;charset=utf-8','.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.json':'application/json','.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.ico':'image/x-icon'};
async function main(){
 const {default:worker}=await import('../paper-worker.mjs');
 const {buildWorkspace}=await import('../scripts/pack-workspace.mjs');
 const {saved}=buildWorkspace(base);
 const {DatabaseSync}=require('node:sqlite');
 const {d1}=require('./helpers/senior-math-d1.cjs');
 const sql=new DatabaseSync(':memory:');
 const db=d1(sql,['schema.sql']);
 // Cloudflare D1 resolves both direct and bound .run() statements asynchronously.
 const DB={
  prepare(query){
   const bind=(...values)=>{
    const raw=db.prepare(query).bind(...values);
    return {...raw,raw,run:async()=>raw.run()};
   };
   return {...bind(),bind};
  },
  batch:rows=>db.batch(rows.map(row=>row.raw))
 };
 const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH||process.env.CHROME_PATH,args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']});
 try{
  for(const width of [390,1440]){
    let packed=false;
    const env={DB,RBAC_STRICT_ACCOUNTS:'true',ASSETS:{async fetch(request){
      let p=new URL(request.url).pathname;
      if (p==='/frontend/workspace-packs/'&&!packed)return new Response(null,{status:404});
      if (p.endsWith('/'))p+='index.html';
      if(p==='/public/parent-learning')p+='.html';
      if(p.includes('..')||p.includes('\\')||!types[extname(p)])return new Response(null,{status:404});
      const asset=join(base,p.slice(1));
      if(!existsSync(asset)||!statSync(asset).isFile())return new Response(null,{status:404});
      return new Response(readFileSync(asset),{headers:{'content-type':types[extname(p)]}});
    }}};
    const runs=[];
    for (packed of [false,true]) {
      const page=await browser.newPage({viewport:{width,height:880},isMobile:width<600,hasTouch:width<600,serviceWorkers:'block'});
      page.setDefaultTimeout(60000);
      const errors=[],files=[];
      let failChunk=false, identityProbes=0;
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url());
        if (url.origin!==origin||req.method()!=='GET')return route.fulfill({status:204,body:''});
        const p=url.pathname;
        if(p==='/api/auth/session')identityProbes++;
        if(/\.(?:css|m?js)$/.test(p))files.push(p);
        if(failChunk&&p==='/frontend/modules/module-knowledge.js')return route.abort('failed');
        try{
          const res=await worker.fetch(new Request(url,{headers:await req.allHeaders()}),env);
          if(res.status>=400)errors.push([p,res.status]);
          if(p.startsWith('/frontend/workspace-packs/'))assert.match(res.headers.get('cache-control')||'',/immutable/);
          return await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
        }catch(error){errors.push([p,error.message]);return route.abort()}
      });
      await page.goto(origin+'/login',{waitUntil:'domcontentloaded',timeout:110000});
      await page.locator('#accountLoginForm').waitFor();
      const info=await page.evaluate(()=>({
        packed:document.documentElement.dataset.workspacePacks==='1',
        title:document.title,overflow:document.documentElement.scrollWidth-innerWidth,
        role:!!window.MingshiV2Api,dialogs:!!window.MrxuDialogs?.ask,handouts:!!window.MingshiV2Components?.StudentHandouts,
        controls:[...document.querySelectorAll('#accountLoginForm button, #accountLoginForm input')].map(el=>el.name||el.type)
      }));
      assert.equal(info.packed,packed);
      assert.equal(identityProbes,packed?0:1,'Only an explicitly anonymous packed response may skip the redundant probe');
      assert.ok(info.role&&info.dialogs&&info.overflow<=1);
      assert.equal(info.handouts,!packed);
      const lazy=await page.locator('#workspace-after-auth').count();
      assert.equal(lazy,Number(packed));
      assert.deepEqual(errors,[]);
      await page.locator('#accountLoginForm [name=identifier]').fill('fixture-user');
      assert.equal(await page.locator('#accountLoginForm [name=identifier]').inputValue(),'fixture-user');
      const initial=files.length;
      const delayed=await page.evaluate(()=>document.getElementById('workspace-after-auth')?.content.querySelectorAll('script[src]').length||0);
      runs.push({info,requests:initial,delayed});
      if(packed){
        assert(delayed>=15);
        await page.locator('#authModalBackdrop [data-account-register]').click();
        await page.locator('#accountRegisterDialog[open]').waitFor();
        await page.locator('#accountRegisterDialog [data-account-login]').click();
        await page.locator('#authModalBackdrop[open]').waitFor();
        assert.equal(files.length,initial);
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!!window.MingshiV2Components?.StudentHandouts && !document.getElementById('workspace-after-auth'));
        assert.ok(await page.evaluate(()=>!!window.MingshiV2Modules?.ModuleMember));
        assert.equal(files.filter(p=>p==='/frontend/components/student-handouts.js').length,1);
        assert.deepEqual(errors,[]);
        await page.goto(origin+'/login',{waitUntil:'domcontentloaded'});
        // The last release may still have its signed-out login shell open at the switch.
        const {retainedAssets}=await import('../src/retained-assets.mjs');
        const oldKeys=Object.keys(retainedAssets);
        const staleScript=oldKeys.find(key=>key.startsWith('/frontend/workspace-packs/js-') &&
          (readFileSync(join(base,'public/prior-ui/'+retainedAssets[key]+'.js'),'utf8')).includes('frontend/components/student-today.js'));
        assert.ok(staleScript);
        let replaced=0;
        await page.route(origin+'/login',async route=>{
          const old=await worker.fetch(new Request(origin+'/login'),env);
          const html=(await old.text()).replace(/\/frontend\/workspace-packs\/js-[\da-f]{20}\.js\?v=sha256-[\da-f]{20}/g,key=>{
            const bytes=readFileSync(join(base,key.split('?')[0].slice(1)),'utf8');
            if(!bytes.includes('frontend/components/student-today.js'))return key;
            replaced++;return staleScript;
          });
          await route.fulfill({contentType:'text/html;charset=utf-8',body:html});
        },{times:1});
        await page.reload({waitUntil:'domcontentloaded'});
        await page.locator('#authModalBackdrop[open]').waitFor();
        assert.equal(replaced,1);
        await page.keyboard.press('Escape');
        await page.waitForFunction(()=>!!window.MingshiV2Components?.StudentToday && !document.getElementById('workspace-after-auth'));
        assert.ok(files.includes(staleScript.split('?')[0]));
        assert.deepEqual(errors,[]);
        console.log('PASS',width,'old HTML starts a deferred student bundle after the deployment without retry');
        await page.context().addCookies([{name:'mrxu_session',value:'malformed',url:origin,httpOnly:true,secure:true}]);
        await page.goto(origin+'/login',{waitUntil:'domcontentloaded'});
        await page.locator('#authModalBackdrop[open]').waitFor();
        assert.equal(await page.locator('[data-no-session]').count(),0);
        assert.equal(identityProbes,1,'Stale cookies still go through the normal session check');
        failChunk=true;
        await page.keyboard.press('Escape');
        await page.locator('[data-workspace-retry]').waitFor();
        assert.equal(await page.evaluate(()=>document.activeElement?.hasAttribute('data-workspace-retry')),true);
        assert.deepEqual(errors,[]);
      }
      await page.close();
    }
    assert.deepEqual(runs[1].info.controls,runs[0].info.controls);
    assert.equal(runs[0].requests-runs[1].requests,saved+runs[1].delayed);
    console.log('PASS',width,'login requests for CSS and JavaScript',runs[0].requests,'to',runs[1].requests);
  }
 }finally{await browser.close();sql.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
