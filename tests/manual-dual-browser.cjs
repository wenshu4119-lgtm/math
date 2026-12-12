// Isolated Chromium + real Worker requests and SQLite-backed D1. No network or third-party AI.
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, extname } = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

function asset(request) {
  const file = decodeURIComponent(new URL(request.url).pathname).slice(1) || 'index.html';
  const type = { '.css':'text/css', '.js':'text/javascript', '.mjs':'text/javascript', '.html':'text/html; charset=utf-8',
    '.svg':'image/svg+xml', '.png':'image/png', '.woff2':'font/woff2', '.json':'application/json' }[extname(file)];
  if (!type || /\.\./.test(file)) return new Response(null,{status:404});
  return new Response(readFileSync(join(__dirname, '..', file)), { headers:{ 'content-type':type } });
}


async function main(){
  const {trainingStudent,NODE,RESULT_PATH,ORIGIN}=await import('./helpers/training-student.mjs');
  const {sql,studentId,student,admin,call,accepted,env,password,worker}=await trainingStudent();
  env.ASSETS={fetch:asset};
  const {DatabaseSync}=require('node:sqlite');
  const {d1,loadQuestions,png}=require('./helpers/senior-math-d1.cjs');
  const handouts=new DatabaseSync(':memory:');
  env.SENIOR_MATH_HANDOUT_DB=d1(handouts,['migrations/20270101_senior_math_handouts.sql','migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']);
  loadQuestions(handouts);
  env.ART_QUIZ_ANSWERS={};
  env.SENIOR_MATH_HANDOUT_ASSETS={get:async(key,{range})=>({size:png.length*2,range,body:new Response(png).body})};
  const saves=[];
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  const errors=[];
  try{
    async function windowFor(cookie,workspace,width) {
      const page=await browser.newPage({viewport:{width,height:width===390?844:900},hasTouch:width<600,isMobile:width<600,serviceWorkers:'block'});
      page.setDefaultTimeout(8000);
      const index=cookie.indexOf('=');
      await page.context().addCookies([{name:cookie.slice(0,index),value:cookie.slice(index+1),url:ORIGIN,httpOnly:true,secure:true}]);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const incoming=route.request(),url=new URL(incoming.url()),p=url.pathname;
        if(url.origin!==ORIGIN)return route.abort();
        const req=new Request(url,{method:incoming.method(),headers:await incoming.allHeaders(),body:incoming.postDataBuffer()});
        const api=p.startsWith('/api/');
        const actual=/^\/api\/(auth\/|admin\/senior-math-jingjiang\/|v1\/admin\/ingest-commit|v1\/bootstrap)/.test(p);
        const res=actual||p==='/admin'?await worker.fetch(req,env):
          api?Response.json({placement:[],lessons:[],unsigned:[],redLag:[],items:[],students:[],users:[],documents:[],files:[],ok:true}):asset(req);
        const body=Buffer.from(await res.arrayBuffer());
        if(actual&&!res.ok)errors.push([p,res.status,body.toString().slice(0,120)]);
        if(url.searchParams.get('manual')==='save'){
          const {target,requestId}=incoming.postDataJSON();
          saves.push([target,requestId]);
          if(target==='handout'&&saves.filter(row=>row[0]===target&&row[1]===requestId).length===1){
            return route.fulfill({status:503,contentType:'application/json',body:'{}'});
          }
        }
        await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
      });
      await page.goto(ORIGIN+'/'+workspace);
      return page;
    }
    for(const width of [390,1440]){
      const page=await windowFor(admin,'admin?jingjiang=1#/admin',width);
      const insert=page.locator('[data-insert-after]').first();
      await insert.click();
      const editor=page.locator('[data-admin-manual-question]');
      const field=k=>editor.locator('[name="'+k+'"]');
      await editor.getByText('已定位到',{exact:false}).waitFor();
      assert.equal(await field('docId').inputValue(),'doc1');
      assert.equal(await field('afterId').inputValue(),'q1');
      await field('stem').fill('备用题面');
      await editor.locator('[data-mq-target=main]').click();
      await field('stage').selectOption('senior');
      await field('subjectKey').selectOption('math');
      await editor.locator('[name=nodeId] option').nth(1).waitFor({state:'attached'});
      await field('nodeId').selectOption({index:1});
      await field('pair').check();
      await field('docId').selectOption('doc1');
      await field('afterId').selectOption('q1');
      await field('type').selectOption('blank');
      await field('stem').fill('计算：$1+1=$____。测量编号 '+width);
      await field('answers.0').fill('2');
      await field('analysis').fill('把两个一合在一起得到二。');
      await field('pitfall').fill('容易误读为减号。');
      await field('knowledge').fill('十以内加法');
      await field('guide').fill('先看看加号左右分别是多少。');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      const save=editor.locator('[data-mq-action=save]');
      const receipts=editor.locator('[data-mq-receipts]');
      await save.click();
      await editor.getByText('只重试未确认目标').waitFor();
      assert.match(await receipts.innerText(),/主库题库.*已写入[\s\S]*精品讲义.*重试/);
      assert.equal(await field('stem').isDisabled(),true);
      await editor.getByText('继续录入下一题').click();
      await page.keyboard.press('Escape');
      await editor.getByText('继续录入下一题').waitFor();
      await save.click();
      await editor.getByText('两库已写入').waitFor();
      assert.equal((await receipts.innerText()).match(/已写入/g).length,2);
      const group=saves.slice(-3);
      assert.deepEqual(group.map(row=>row[0]).sort(),['handout','handout','main']);
      assert.equal(new Set(group.map(row=>row[1])).size,1);
      assert.equal(handouts.prepare('SELECT COUNT(*) n FROM senior_math_handout_questions WHERE id=?').get('manual_'+group[0][1]).n,1);
      await editor.getByText('继续录入下一题').click();
      await page.waitForFunction(()=>!document.querySelector('[name=stem]').value);
      await editor.locator('[data-mq-target=handout]').click();
      assert.equal(await field('stem').inputValue(),'备用题面');
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      console.log('PASS',width,'jump from preview, both scopes, independent receipts, lost response, one retry, draft preserved');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    for(const c of browser.contexts())for(const p of c.pages()){
      console.log(p.url(),(await p.locator('body').innerText()).slice(-650));
      console.log(await p.locator('dialog[open]').allInnerTexts());
    }
    console.log(errors.slice(0,6));throw e;
  }finally{await browser.close();sql.close();handouts.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
