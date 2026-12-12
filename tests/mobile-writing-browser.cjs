// The ink and text layers run in real Chrome with no internet, credentials or recognition service.
const assert=require('node:assert/strict');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const path=require('node:path');
const scripts=['handwriting-pad.js','frontend/components/art-quiz.js'];
const styles=['frontend/styles/site-design.css','frontend/styles/art-quiz.css','frontend/styles/art-100d.css'];
async function check(browser){
  const page=await browser.newPage({viewport:{width:390,height:844},hasTouch:true,isMobile:true});
  const errors=[];
  page.setDefaultTimeout(30000);
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',route=>{
    const file=new URL(route.request().url()).pathname.slice(1);
    if(!file)return route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><main></main>'});
    if(![...scripts,...styles].includes(file))return route.abort();
    return route.fulfill({path:path.resolve(__dirname,'..',file)});
  });
  await page.goto('https://isolated.invalid/');
  for(const file of styles)await page.addStyleTag({url:'/'+file});
  for(const file of scripts)await page.addScriptTag({url:'/'+file});
  await page.evaluate(()=>{
    window.MingshiV2Api={escapeHtml:String};
    window.MrxuDialogs={ask:async args=>{window.choices.push(args.title);return true;}};
    window.choices=[];
    window.openTwo=draft=>window.MingshiV2Components.ArtQuiz.open({
      owner:'offline-user',course:'100d',dayIndex:1,subjectKey:'cn',subjectLabel:'语文',unit:'卡',title:'知识背诵闭卷过关',
      submitInk:true,inputMode:'pen',renderMath(){},
      renderQuestion:(q,i,canType)=>'书写课内词语'+(canType?'<input type="text" data-blank="0" aria-label="答案">':''),
      readAnswer:row=>[row.querySelector('[data-blank]').value],
      request:async(route,data)=>{
        if(route==='quiz/draft'){
          window.saved={...structuredClone(data),revision:data.revision+1,savedAt:new Date().toISOString()};return window.saved;
        }
        if(route==='submit'){
          window.posted=structuredClone(data);
          throw new Error('模拟交卷后断线');
        }
        throw Error(route);
      }
    },{activeQuiz:{attemptId:'local-hand',items:[{id:'a',blankCount:1},{id:'b',blankCount:1}],draft}});
    openTwo(null);
  });
  const row=i=>page.locator('[data-quiz-question="'+i+'"]');
  const mode=(n,key)=>row(n).locator('button[data-channel="'+key+'"]');
  const canvas=row(0).locator('canvas');
  const strokes=()=>canvas.evaluate(e=>e.__hwController.getStrokeCount());
  const draw=async pointerType=>canvas.evaluate((e,type)=>{
    const rect=e.getBoundingClientRect();
    for(const [name,delta] of [['pointerdown',0],['pointermove',40],['pointerup',45]]){
      e.dispatchEvent(new PointerEvent(name,{pointerId:19,pointerType:type,isPrimary:true,
        clientX:rect.left+40+delta,clientY:rect.top+45+delta,pressure:.7,bubbles:true,cancelable:true}));
    }
  },pointerType);
  await draw('touch');assert.equal(await strokes(),0);
  await draw('pen');assert.equal(await strokes(),1);
  await mode(0,'touch').click();
  await canvas.tap({position:{x:60,y:55}});
  await draw('touch');assert.equal(await strokes(),3);
  await row(0).locator('[data-quiz-action=undo]').click();
  assert.equal(await strokes(),2);
  assert.deepEqual(await page.evaluate(()=>choices),[]);
  await mode(0,'type').click();
  const text=row(0).locator('input');
  await text.fill('草稿应保留');
  await mode(0,'touch').click();
  assert.equal(await strokes(),2);
  await mode(1,'type').click();
  await row(1).locator('input').fill('这道交文字');
  await page.waitForFunction(()=>window.saved?.answers?.b?.[0]==='这道交文字'&&window.saved?.channels?.a==='touch');
  await page.evaluate(()=>document.querySelector('dialog').close());
  await page.locator('dialog').waitFor({state:'detached'});
  await page.evaluate(()=>openTwo(saved));
  assert.equal(await mode(0,'touch').getAttribute('aria-pressed'),'true');
  assert.equal(await strokes(),2);assert.equal(await text.inputValue(),'草稿应保留');
  assert.equal(await row(1).locator('input').inputValue(),'这道交文字');
  assert.equal(await mode(1,'type').getAttribute('aria-pressed'),'true');
  await page.setViewportSize({width:390,height:500});
  const submit=page.locator('[data-quiz-action=submit]');
  await page.evaluate(()=>{const dialog=document.querySelector('dialog');dialog.scrollTop=dialog.scrollHeight;});
  const top=await page.locator('.art-quiz-header').boundingBox(),bottom=await submit.boundingBox();
  assert.ok(top.y>=0&&top.y<50&&bottom.y>top.y+top.height&&bottom.y+bottom.height<=500);
  const overflow=await page.locator('dialog').evaluate(d=>d.scrollWidth-d.clientWidth);
  assert.equal(overflow,0);
  await submit.click();
  await page.waitForFunction(()=>window.posted);
  assert.deepEqual(await page.evaluate(()=>posted.answers),{b:['这道交文字']});
  assert.deepEqual(await page.evaluate(()=>Object.keys(posted.handwritingImages)),['a']);
  assert.equal(await page.evaluate(()=>posted.handwritingImages.a.startsWith('data:image/png;base64,')),true);
  assert.deepEqual(errors,[]);
  console.log('PASS 390x844 touch, pen, typed answer, palm rejection, single undo, drafts, restoration, one channel per response, 390x500 fixed header and submit, 0 overflow');
  await page.close();
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{await check(browser);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
