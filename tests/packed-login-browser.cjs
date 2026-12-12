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
 const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH||process.env.CHROME_PATH,args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']});
 try{
  for(const width of [390,1440]){
    let packed=false;
    const env={DB:{},RBAC_STRICT_ACCOUNTS:'true',ASSETS:{async fetch(request){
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
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const req=route.request(),url=new URL(req.url());
        if (url.origin!==origin||req.method()!=='GET')return route.fulfill({status:204,body:''});
        const p=url.pathname;
        if(/\.(?:css|m?js)$/.test(p))files.push(p);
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
      assert.ok(info.role&&info.dialogs&&info.handouts&&info.overflow<=1);
      assert.deepEqual(errors,[]);
      await page.locator('#accountLoginForm [name=identifier]').fill('fixture-user');
      assert.equal(await page.locator('#accountLoginForm [name=identifier]').inputValue(),'fixture-user');
      runs.push({info,requests:files.length});
      await page.close();
    }
    assert.deepEqual(runs[1].info.controls,runs[0].info.controls);
    assert.equal(runs[0].requests-runs[1].requests,saved);
    console.log('PASS',width,'login requests for CSS and JavaScript',runs[0].requests,'to',runs[1].requests);
  }
 }finally{await browser.close()}
}
main().catch(error=>{console.error(error);process.exitCode=1});
