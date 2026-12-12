// Exercise the real classroom calculator and learner store without live credentials.
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const file = path => resolve(__dirname,'..',path);

(async () => {
  const browser = await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try {
    for (const width of [1440,390]) {
      const page = await browser.newPage({viewport:{width,height:900}});
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      await page.route('**/*',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta charset=utf-8><main></main>'}));
      await page.goto('https://classroom.local/');
      for (const style of ['app-v2','site-design','teacher-portal','staff-console']) {
        await page.addStyleTag({path:file('frontend/styles/'+style+'.css')});
      }
      for (const path of ['public/shared/accuracy-light.js','frontend/store/learning-store.js',
        'frontend/modules/module-teacher-portal.js']) await page.addScriptTag({path:file(path)});
      await page.evaluate(()=>{
        window.MingshiV2Api = {escapeHtml:value=>String(value),getSessionAuth:()=>null};
        window.MingshiV2Modules.ModuleTeacherPortal.render(document.querySelector('main'),{demo:true});
      });
      const form = page.locator('[data-teacher-demo-grade]');
      for (const [a,b,light,label] of [[79,80,'red','红灯'],[80,80,'yellow','黄灯'],
        [89,90,'yellow','黄灯'],[90,90,'green','绿灯']]) {
        await form.locator('[name=first]').fill(String(a));
        await form.locator('[name=second]').fill(String(b));
        await form.locator('button').click();
        assert.equal(await form.locator('[data-teacher-demo-outcome]').innerText(),
          '演示结果 ' + (a+b)/2 + '% · ' + label);
        const result = await page.evaluate(earned=>{
          const store = window.MingshiV2Store;
          store.getState().stage = 'senior';
          store.getState().nodeStats.test = {attempts:200, correct:earned, wrong:200-earned};
          const measured = store.getNodeLightInfo('test',{nodeId:'test',title:'分式'});
          const locked = store.getNodeLightInfo('test',{nodeId:'test',title:'超纲'});
          store.getState().nodeStats.pending = {attempts:0,baselineLight:'green'};
          const ungraded = store.getNodeLightInfo('pending',{nodeId:'pending',title:'分式'});
          return [measured.accuracy,measured.light,locked.light,locked.lockedGray,ungraded.light];
        },a+b);
        assert.deepEqual(result,[(a+b)/2,light,light,true,'gray']);
      }
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1),true);
      assert.deepEqual(errors,[]);
      console.log(width,'教师演示与学习仓 79.5/80/89.5/90、战略暂缓保留实测和基线灰灯通过');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
