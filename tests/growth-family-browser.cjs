// Real role sessions, scoped APIs, isolated accounts and a local HTML download.
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const {asset,origin}=require('./core-workspace-browser.cjs');
const fs=require('node:fs');
const path=require('node:path');

async function journey(browser,width){
  const {sampleFamily,staffPath,familyPath}=await import('./helpers/stage-growth.mjs');
  const f=await sampleFamily();
  const {sql,worker,student,teacher,studentId,parent,env}=f;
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
        const real=r.isNavigationRequest()||/^\/api\/(?:parent\/|auth\/|teacher\/(?:student|roster|stage-review)|qbank\/|v1\/(?:combat\/family-report|membership|bootstrap|cloud\/student|exams\/training-result))/.test(p);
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
    if(process.env.GROWTH_PROOF){
      fs.mkdirSync(process.env.GROWTH_PROOF,{recursive:true});
      await page.screenshot({path:path.join(process.env.GROWTH_PROOF,width+'-'+id+'.png'),animations:'disabled',timeout:45000});
    }
  }
  try{
    await f.history(0);
    await f.accepted(f.call(staffPath,teacher,f.teacherBody(0,await f.readPaper(0),1)));
    const learner=await pageFor(student,'student?view=resources');
    await learner.locator('[data-stage-exam]').click();
    const exam=learner.locator('.phase-study');
    assert.equal(await exam.locator('[data-family-open-mock]:enabled').first().waitFor().then(()=>exam.locator('[data-family-open-mock]:enabled').count()),1);
    await exam.locator('[data-family-open-mock]:enabled').first().click();
    await exam.locator('[data-m4-tmode=matrix]').click();
    const grid=exam.locator('#m4TargetedMatrixWrap');
    await grid.locator('[data-matrix-checked]').check();
    await grid.locator('[data-matrix-submit]').click();
    await exam.locator('[data-phase-receipt]').waitFor();
    assert.equal(await exam.getByText(/诊断示例|一票否决预警/).count(),0);
    assert.ok((await exam.locator('[data-task-close]').boundingBox()).y>=0);
    assert.equal(events.filter(e=>e[1]===familyPath+'/self-check').length,1);
    assert.equal(events.filter(e=>e[1]==='/api/v1/exams/training-result').length,0);
    assert.equal((await f.report()).growth.subjects.find(s=>s.key==='math').comparison,null);
    await check(learner,'.phase-study','self-review');
    await exam.locator('[data-task-close]').click();
    const staff=await pageFor(teacher,'teacher');
    await staff.locator('[data-teacher-student]').selectOption(studentId);
    await staff.locator('[data-teacher-stage]').click();
    const verify=staff.locator('dialog.phase-review');
    await verify.locator('[data-paper]').filter({hasText:'待复核'}).first().click();
    await verify.locator('form#phase-review').waitFor();
    assert.equal(await verify.locator('[type=radio]:checked').count(),0);
    for(const right of await verify.locator('input[type=radio][value="1"]').all())await right.check();
    await verify.locator('[name=minutes]').fill('20');
    await verify.locator('[name=confirm]').check();
    await check(staff,'dialog.phase-review','review');
    await verify.locator('[type=submit]').click();
    await staff.getByRole('button',{name:'确认成绩',exact:true}).click();
    await verify.getByText(/已核验 100/).waitFor();
    await staff.keyboard.press('Escape');
    const family=await pageFor(parent,'parent?sign=weekly&studentId='+studentId);
    const growth=family.locator('[data-growth-archive]');
    const math=growth.locator('[data-growth-subject=math]');
    await math.waitFor();
    assert.match(await math.innerText(),/上升 50 个百分点/);
    assert.match(await math.innerText(),/3 \/ 4 题 · 75%/);
    assert.match(await math.innerText(),/预计提升空间/);
    await growth.evaluate(n=>n.scrollIntoView({block:'start'}));
    await check(family,'[data-growth-archive]','growth');
    const file=family.waitForEvent('download');
    await growth.locator('[data-growth-export]').click();
    const download=await file;
    const html=fs.readFileSync(await download.path(),'utf8');
    assert.doesNotMatch(html,/案例私密姓名甲|隔离家长甲|私有原答甲|原卷第二页|growth-teacher|session_id|questionId|<script|https?:|20\d\d-\d\d-\d\d/);
    assert.ok(!html.includes(studentId)&&!html.includes(f.bindCode));
    assert.match(html,/上升 50 个百分点/);
    assert.match(html,/3 \/ 4 题/);
    if(process.env.GROWTH_PROOF)fs.writeFileSync(path.join(process.env.GROWTH_PROOF,'example-cohort.html'),html);
    await family.locator('[data-parent-study-back]').click();
    await family.locator('[data-study-action=growth]').click();
    await math.waitFor();
    await family.locator('[data-parent-student]').selectOption(f.studentId);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'real student self-check → teacher reviews two marks → authenticated family compares 50% to 100% and 3/4, separate forecast, redacted HTML, bar 56 no overflow');
  }catch(error){
    for(const page of pages){
      const dlg=page.locator('dialog[open]').last();
      const content=await dlg.count()?await dlg.innerText():await page.locator('body').innerText();
      console.log(new URL(page.url()).pathname,content.slice(0,290));
    }
    console.log(errors.slice(0,4),events.slice(-12));throw error;
  }finally{await Promise.all(pages.map(p=>p.close()));sql.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{for(const width of [390,1440])await journey(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
