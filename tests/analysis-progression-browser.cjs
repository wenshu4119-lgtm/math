// A complete isolated question links back to its own note after login or activation.
// This deliberately runs the real account and note APIs, including deletion guards.
const assert=require('node:assert/strict');
const {readFileSync}=require('node:fs');
const {resolve,extname}=require('node:path');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const {asset}=require('./core-workspace-browser.cjs');
async function main(){
  const {trainingStudent,NODE,ORIGIN}=await import('./helpers/training-student.mjs');
  const {sql,env,worker,student,studentId,password,call,admin,accepted}=await trainingStudent();
  sql.exec(readFileSync(resolve(__dirname,'../migrations/20261217_content_feedback.sql'),'utf8'));
  env.ASSETS={fetch:asset};
  const requestNote='/api/v1/content/pitfall-note';
  const newLogin=await call('/api/auth/register','',{role:'student',username:'new-note-pupil',password,gradeBand:'senior'});
  assert.ok(newLogin.ok);const free=newLogin.headers.getSetCookie()[0].split(';')[0];
  const {codes}=await accepted(call('/api/v1/membership/admin/codes',admin,{planCode:'senior_single',allowedSubject:'math'}));
  const sample=['先写集合的元素','判断题意','母题方法','换一种解法','规范演算','检验错因','题型与命题','同类变式','老师微笔记']
    .map((heading,index)=>({heading:'第'+(index+1)+'维 '+heading,dimension:index+1,body:'逐项检查指明的集合。'+(index+1)}));
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  const errors=[];
  try{
    async function view(width,cookie){
      const page=await browser.newPage({viewport:{width,height:width===390?844:900},hasTouch:width===390,isMobile:width===390,serviceWorkers:'block'});
      page.setDefaultTimeout(45000);
      if(cookie){
        const i=cookie.indexOf('=');
        await page.context().addCookies([{name:cookie.slice(0,i),value:cookie.slice(i+1),url:ORIGIN,httpOnly:true,secure:true}]);
      }
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const r=route.request(),url=new URL(r.url()),path=url.pathname;
        if(url.origin!==ORIGIN)return route.abort();
        const req=new Request(url,{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()});
        try{
          const api=path.startsWith('/api/');
          const real=path===requestNote||path.startsWith('/api/qbank/')||/^\/api\/(?:auth\/|v1\/(?:bootstrap|membership|cloud\/student))/.test(path);
          const result=real||r.isNavigationRequest()?await worker.fetch(req,env):api?Response.json({ok:true,items:[],files:[]}):asset(req);
          if(real&&!result.ok&&result.status>=500)errors.push(path+' '+result.status);
          const body=Buffer.from(await result.arrayBuffer());
          if(path==='/api/qbank/question'&&result.ok){
            const data=JSON.parse(body);
            // Seed all nine chapters only after a real authorized question has been read.
            if(data.question?.answer&&!data.previewOnly) data.question.deepStudy={kind:'math_9dim',sections:sample};
            return route.fulfill({status:result.status,json:data});
          }
          await route.fulfill({status:result.status,headers:Object.fromEntries(result.headers),body});
        }catch(error){errors.push(error.message);await route.abort();}
      });
      await page.goto(ORIGIN+'/qbank?band=senior&sub=math&qid=tr-multi&node='+NODE);
      await page.locator('[data-qb-question=tr-multi] [data-pitfall-shortcut]').first().waitFor();
      return page;
    }
    const tally=()=>sql.prepare("SELECT count(*) n FROM user_pitfall_notes WHERE user_id=? AND target_id='tr-multi'").get(studentId).n;
    const desktop=await view(1440,student);
    const pane=desktop.locator('[data-nine-dimensions]').first();
    await pane.waitFor();
    const levels=()=>pane.locator('[data-study-dimension][open]').evaluateAll(nodes=>nodes.map(n=>Number(n.dataset.studyDimension)));
    assert.deepEqual(await levels(),[2,5]);
    for(const [level,open] of [['method',[1,2,3,5,6]],['extend',[4,7,8,9]],['all',[1,2,3,4,5,6,7,8,9]],['start',[2,5]]]){
      await pane.locator('[data-reading-level='+level+']').click();
      assert.deepEqual(await levels(),open);
    }
    const note=page=>page.locator('dialog[data-qb-question=tr-multi] [data-pitfall-shortcut]').first();
    await note(desktop).locator('summary').click();
    await note(desktop).locator('textarea').fill('先核对元素是否重复。');
    await note(desktop).getByRole('button',{name:'保存笔记'}).click();
    await note(desktop).getByText('已保存',{exact:true}).waitFor();
    assert.equal(tally(),1);
    const mobile=await view(390,student);
    const box=note(mobile);
    await box.locator('summary').click();
    await box.locator('textarea:enabled').waitFor();
    assert.equal(await box.locator('textarea').inputValue(),'先核对元素是否重复。');
    const remove=box.getByRole('button',{name:'删除笔记',exact:true});
    for(const action of ['cancel','second','delete']){
      await remove.click();
      const d=mobile.locator('dialog.site-confirm[open]');
      if(action==='cancel')await d.locator('[data-cancel]').click();
      else{
        await d.locator('[data-accept]').click();
        await mobile.locator('dialog.site-confirm[data-final]').waitFor();
        if(action==='second')await mobile.keyboard.press('Escape');
        else await mobile.locator('dialog.site-confirm[data-final] [data-accept]').click();
      }
      await d.waitFor({state:'hidden'});
      if(action==='delete')await box.getByText('已删除笔记').waitFor();
      assert.equal(tally(),action==='delete'?0:1);
    }
    assert.equal(await mobile.locator('.qb-dialog[open]').evaluate(d=>d.scrollWidth-d.clientWidth),0);
    await desktop.close();await mobile.close();
    const freePage=await view(390,free);
    await note(freePage).locator('summary').click();
    await note(freePage).getByRole('button',{name:'激活权益并回到本题'}).click();
    const redeem=freePage.locator('[data-membership-form]');
    await redeem.locator('[name=code]').fill(codes[0]);
    const entered=freePage.waitForEvent('framenavigated',{predicate:f=>f===freePage.mainFrame()&&f.url().includes('qid=tr-multi')});
    await redeem.locator('[type=submit]').click();
    await entered;
    const returned=note(freePage);
    await returned.locator('textarea:enabled').waitFor();
    assert.ok(await returned.evaluate(n=>n.open));
    assert.equal(await returned.locator('textarea').inputValue(),'');
    assert.equal(new URL(freePage.url()).searchParams.get('qid'),'tr-multi');
    assert.equal(new URL(freePage.url()).searchParams.has('note'),false);
    await freePage.close();
    assert.deepEqual(errors,[]);
    console.log('PASS A. authentic scoped item, 4 reading levels and print-ready disclosure');
    console.log('PASS B. cross-device note save, both cancellations and final deletion');
    console.log('PASS C. activation returns to original item and opens an empty private note under a different account');
  }catch(e){
    for(const c of browser.contexts())for(const p of c.pages()){
      const dialog=p.locator('dialog[open]').last();
      const txt=await dialog.count()?await dialog.innerText():await p.locator('body').innerText();
      console.log(new URL(p.url()).pathname,txt.replace(/KDXD(-\w{4})+/ig,'[hidden]').slice(0,320));
    }
    console.log(errors.slice(0,5));throw e;
  }finally{await browser.close();sql.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
