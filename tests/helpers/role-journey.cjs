// Real role sessions, scoped APIs, isolated accounts and a local HTML download.

const assert=require('node:assert/strict');
const {asset,origin}=require('../core-workspace-browser.cjs');
const fs=require('node:fs');
const path=require('node:path');

module.exports=async function roleJourney(browser,width,f,proof,flow){
  const {sql,worker,env}=f;
  env.ASSETS={fetch:asset};
  const errors=[],events=[];
  const pages=[];
  async function pageFor(cookie,routeName){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},acceptDownloads:true,
      isMobile:width===390,hasTouch:width===390,serviceWorkers:'block',timezoneId:'Asia/Shanghai'});
    pages.push(page);page.setDefaultTimeout(40000);
    const i=cookie.indexOf('=');
    await page.context().addCookies([{name:cookie.slice(0,i),value:cookie.slice(i+1),url:origin,secure:true,httpOnly:true}]);
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const r=route.request(),url=new URL(r.url()),p=url.pathname;
      if(url.origin!==origin)return route.abort();
      try{
        const req=new Request(url,{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()});
        const real=r.isNavigationRequest()||/^\/api\/(?:parent\/|auth\/|teacher\/(?:student|roster|stage-review|lesson\/|acceptance)|qbank\/|v1\/(?:student-file-archives|combat\/family-report|membership|bootstrap|cloud\/student|exams\/training-result))/.test(p);
        const res=real?await worker.fetch(req,env):p.startsWith('/api/')?
          Response.json({ok:true,items:[],documents:[],files:[],sessions:[],groups:[]}):asset(req);
        const headers=Object.fromEntries(res.headers);
        if(headers.location)headers.location=new URL(headers.location,origin).href;
        if(real&&p.startsWith('/api/'))events.push([r.method(),p,res.status]);
        if(real&&res.status>=400)errors.push([p,res.status,(await res.clone().text()).slice(0,125)]);
        await route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
      }catch(e){errors.push([p,e.message]);await route.abort();}
    });
    await page.goto(origin+'/'+routeName);
    return page;
  }
  async function check(page,selector,id){
    const overflow=await page.evaluate(s=>{
      const node=document.querySelector(s);
      return [document.documentElement.scrollWidth-innerWidth,node.scrollWidth-node.clientWidth,
        document.querySelector('#v2TopNavRoot header')?.offsetHeight];
    },selector);
    assert.deepEqual(overflow,[0,0,56],id+': '+overflow);
    if(proof){
      fs.mkdirSync(proof,{recursive:true});
      await page.screenshot({path:path.join(proof,width+'-'+id+'.png'),animations:'disabled',timeout:45000});
    }
  }
  try{ await flow({pageFor,check,errors,events});
  }catch(error){
    for(const page of pages){
      const dlg=page.locator('dialog[open]').last();
      const content=await dlg.count()?await dlg.innerText():await page.locator('body').innerText();
      console.log(new URL(page.url()).pathname,content.slice(0,290));
    }
    console.log(errors.slice(0,4),events.slice(-12));throw error;
  }finally{await Promise.all(pages.map(p=>p.close()));sql.close();}
}
