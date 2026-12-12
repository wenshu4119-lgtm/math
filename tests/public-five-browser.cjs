// Five public surfaces. The live pass uses a fresh browser and an allowlist
// for static GETs. All AJAX requests that could create records are intercepted.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const root=path.resolve(__dirname,'..');
const lesson=process.env.LESSON_ROOT||path.resolve(root,'../lesson-mrxu-uk');
const output=process.env.SITE_SCREENSHOTS;
const live=process.env.PUBLIC_GET_ONLY==='1';
const axe=process.env.CHECK_AXE==='1';
const exercise=process.env.CHECK_LEGAL!=='0';
const files={'mrxu.uk':'public/site-home.html','junior.mrxu.uk':'public/enrollment/index.html','senior.mrxu.uk':'public/enrollment/index.html',
  'art.mrxu.uk':'public/art-guest-trial.html','lesson.mrxu.uk':'public/index.html'};
const names=['main','junior','senior','art','lesson'];
const headers=['.site-head','.site-header','.site-header','.page-header','.app-header'];
const colors=['#193556','#116961','#373f82','#174d45','#30475b'];
const evidence=[],issues=[];
const check=(condition,description)=>{if(!condition)issues.push(description);};
const catalog=subjectKey=>({ok:true,subjects:[{subjectKey,nodes:[{nodeId:'n1',title:'集合',children:[
  {nodeId:'n1-1',examFrequencyStars:2,title:'集合的基本运算',motherQuestionCount:12,sourceExamCount:9,knowledgeCardCount:4,
    questionPreview:{questionId:'demo',stemPreview:'写出两个集合的交集。'}}]}]}]});
async function fileResponse(req,subject){
  const url=new URL(req.url);
  let f=decodeURIComponent(url.pathname).slice(1);
  if(f==='public/enrollment/')f='public/enrollment/index.html';
  if(!f)f=files[url.hostname];
  const based=subject==='lesson'?path.join(lesson,'public'):root;
  if(subject==='lesson'&&f==='public/index.html')f='index.html';
  const full=path.resolve(based,f);
  if(!full.startsWith(based+path.sep)||!fs.existsSync(full)||!fs.statSync(full).isFile())return new Response(null,{status:404});
  const type={'.css':'text/css','.js':'text/javascript','.mjs':'text/javascript','.html':'text/html;charset=UTF-8','.svg':'image/svg+xml',
    '.webp':'image/webp','.png':'image/png','.woff2':'font/woff2','.json':'application/json','.webmanifest':'application/manifest+json'}[path.extname(full)];
  return type?new Response(fs.readFileSync(full),{headers:{'content-type':type}}):new Response(null,{status:404});
}
async function verify(browser,hostname,index,width){
  const name=names[index],id=name+'-'+width,origin='https://'+hostname;
  const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,
    serviceWorkers:'block',timezoneId:'Asia/Shanghai',locale:'zh-CN',reducedMotion:'reduce'});
  page.setDefaultTimeout(35000);
  const errors=[],requests=[],intercepts=[];
  page.on('pageerror',e=>errors.push(e.message.slice(0,200)));
  const {serveEnrollmentPage}=await import('../src/enrollment-page.mjs');
  await page.route('**/*',async route=>{
    const request=route.request(),url=new URL(request.url()),p=url.pathname;
    if(url.protocol!=='https:'||url.origin!==origin)return route.abort();
    if(p.startsWith('/api/')){
      if(live&&request.method()==='GET'&&p==='/api/public/enrollment/catalog'){
        requests.push('GET catalog');return route.continue();
      }
      intercepts.push(request.method()+' '+p);
      if(p==='/api/auth/session')return route.fulfill({status:401,json:{error:'login_required'}});
      if(p==='/api/art/guest-trial/session')return route.fulfill({json:{ok:true,ready:true,signedIn:false,serverNow:Date.now()}});
      if(p==='/api/public/enrollment/catalog')return route.fulfill({json:catalog(url.searchParams.get('subjectKey')||'math')});
      return route.fulfill({json:{ok:true,teacher:null,items:[],groups:[],chapters:[],totals:{}}});
    }
    if(request.method()!=='GET'||p.startsWith('/cdn-cgi/')||!(/^\/$|\.(?:m?js|css|svg|png|jpeg|jpg|ico|webp|woff2?|json|webmanifest)$/.test(p)))return route.abort();
    if(live){requests.push('GET '+p);return route.continue();}
    try{
      const r=new Request(url);
      const res=(p==='/'&&['junior','senior'].includes(name))?
        await serveEnrollmentPage(r,{ASSETS:{fetch:req=>fileResponse(req,name)}},url):await fileResponse(r,name);
      if(!res.ok&&['script','stylesheet'].includes(request.resourceType()))errors.push(p+' '+res.status);
      await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
    }catch(e){errors.push(e.message.slice(0,150));await route.abort();}
  });
  page.on('response',r=>{if(r.status()>=500)errors.push(new URL(r.url()).pathname+' '+r.status());});
  try{
    const res=await page.goto(origin+'/',{waitUntil:'domcontentloaded',timeout:60000});
    assert.equal(res.status(),200);
    await page.locator(headers[index]).first().waitFor();
    if(name==='art')await page.getByText('尚未开始计时',{exact:false}).first().waitFor({state:'attached'});
    if(name==='lesson')await page.locator('#schedule-focus').waitFor();
    await page.evaluate(async()=>{await document.fonts.ready;await new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(done)));});
    const audit=await page.evaluate(selector=>{
      const header=document.querySelector(selector),style=getComputedStyle(document.documentElement);
      const rect=el=>el.getBoundingClientRect();
      const text=el=>(el.innerText||'').trim().slice(0,26);
      const visible=el=>rect(el).width>0&&rect(el).height>0;
      const controls=[...document.querySelectorAll('a,button,summary,select')].filter(e=>visible(e)&&!e.matches('.skip-link:not(:focus)'));
      const clipped=controls.filter(e=>e.clientWidth&&e.scrollWidth-e.clientWidth>3&&getComputedStyle(e).overflowX==='hidden'&&text(e)).map(e=>text(e));
      const tiny=controls.filter(e=>rect(e).width<23||rect(e).height<23).map(e=>[e.tagName,e.id||e.className,text(e),Math.round(rect(e).width),Math.round(rect(e).height)]);
      return {overflow:document.documentElement.scrollWidth-innerWidth,height:rect(header).height,top:rect(header).y,
        accent:style.getPropertyValue('--site-accent').trim().toLowerCase(),paper:style.getPropertyValue('--site-canvas').trim().toLowerCase(),
        clipped:clipped.slice(0,12),tiny:tiny.slice(0,14),controls:controls.length};
    },headers[index]);
    const proof={id,live,...audit,errors,legal:false,requests:requests.length,intercepts:[...new Set(intercepts)]};
    evidence.push(proof);
    check(audit.overflow===0&&audit.height===56,id+' header/overflow '+JSON.stringify([audit.height,audit.overflow]));
    check(audit.accent===colors[index]&&audit.paper==='#faf9f6',id+' palette '+audit.accent+'/'+audit.paper);
    if(output)await page.screenshot({path:path.join(output,id+'.png'),animations:'disabled',timeout:60000});
    if(axe){
      const source=fs.readFileSync(require.resolve('axe-core/axe.min.js'),'utf8');
      await page.evaluate(source);
      proof.axe=await page.evaluate(async()=>{
        const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},
          resultTypes:['violations','incomplete']});
        return {passed:result.passes.length,unresolved:result.incomplete.map(i=>[i.id,i.nodes.length,i.nodes.slice(0,5).map(n=>[n.target.join(' '),String(n.failureSummary||'').slice(0,160)])]),
          violations:result.violations.map(x=>({id:x.id,impact:x.impact,count:x.nodes.length,items:x.nodes.slice(0,30).map(n=>[n.target.join(' '),n.failureSummary.slice(0,270)])}))};
      });
      for(const x of proof.axe.violations)issues.push(id+' '+x.id+' '+x.count);
    }
    if(exercise){
      const pair=({
        main:['[data-plot-open]','#plot-reader'],
        junior:['[data-open-quick-assessment]','#quick-assessment-dialog'],
        senior:['[data-open-upload]','#upload-dialog'],
        art:['#trial-resume','#trial-dialog'],
        lesson:['#cloud-sync-button','#modal-backdrop.open']
      })[name];
      const anchor=page.locator(pair[0]+':visible').first(),surface=page.locator(pair[1]);
      await anchor.focus();await page.keyboard.press('Enter');await surface.waitFor({state:'visible'});
      await page.keyboard.press('Escape');await surface.waitFor({state:'hidden'});
      await page.waitForFunction(selector=>document.activeElement?.matches(selector),pair[0],{timeout:5000});
      proof.secondary=true;
      await page.locator('[data-site-legal-doc=privacy]').first().focus();
      await page.keyboard.press('End');
      assert.equal(await page.evaluate(()=>document.activeElement?.dataset.siteLegalDoc),'credits');
      await page.keyboard.press('ArrowLeft');
      assert.equal(await page.evaluate(()=>document.activeElement?.dataset.siteLegalDoc),'terms');
      const trigger=page.locator('[data-site-legal-doc=terms]').first();
      await trigger.scrollIntoViewIfNeeded();
      await trigger.focus();await page.keyboard.press('Enter');
      const dlg=page.locator('dialog.site-legal-dialog[open]');
      await dlg.waitFor();
      const tabs=dlg.locator('[role=tab]');
      await tabs.nth(1).focus();
      for(const [key,active] of [['ArrowRight',2],['ArrowRight',0],['End',2],['Home',0],['ArrowLeft',2],['ArrowUp',1],['ArrowDown',2]]){
        await page.keyboard.press(key);
        assert.equal(await tabs.nth(active).getAttribute('aria-selected'),'true',id+' '+key);
        assert.ok(await tabs.nth(active).evaluate(n=>n===document.activeElement));
      }
      check(await dlg.evaluate(d=>d.scrollWidth<=d.clientWidth&&d.querySelector('[role=tabpanel]')?.getAttribute('aria-labelledby')===document.activeElement.id),id+' invalid tab content');
      await page.keyboard.press('Escape');await dlg.waitFor({state:'detached'});
      await page.waitForFunction(()=>document.activeElement?.dataset.siteLegalDoc==='terms');
      proof.legal=true;
    }
    check(!errors.length,id+' errors '+errors.join(','));
    console.log(id,'bar',audit.height,'overflow',audit.overflow,'keyboard',proof.legal,'axe',proof.axe?.violations.map(v=>v.id+':'+v.count).join(' ')||'—');
  }catch(e){issues.push(id+' '+e.message.slice(0,240));console.error(id,e.message.slice(0,180));}
  finally{
    if(output)fs.writeFileSync(path.join(output,'result.json'),JSON.stringify({evidence,issues},null,2));
    await page.close();
  }
}
(async()=>{
  if(output)fs.mkdirSync(output,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{
    for(const [i,host] of Object.keys(files).entries()){
      if(process.env.SITES_TO_CHECK&&!process.env.SITES_TO_CHECK.split(',').includes(names[i]))continue;
      for(const width of [390,1440])await verify(browser,host,i,width);
    }
    assert.ok(evidence.length>0,'No websites audited');
    if(issues.length){console.error(issues);process.exitCode=1;}
  }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
