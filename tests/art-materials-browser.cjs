// No server or network. Chromium requests go through the real requestJson bridge
// into the handler backed by a fresh in-memory SQLite database and mock private R2.
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const scripts=['frontend/services/api-bridge.js','frontend/components/art-teacher-materials.js']
  .map(name=>fs.readFileSync(path.join(root,name),'utf8'));
const host='https://materials.invalid';
const today=new Date(Date.now()+28800000).toISOString().slice(0,10);

(async()=>{
  const {fixture}=await import('./helpers/art-materials-fixture.mjs');
  const {handleArtMaterials}=await import('../src/art-teacher-materials.mjs');
  const browser=await chromium.launch({headless:true,executablePath:process.env.CHROME_PATH||undefined});
  try{
    for(const width of [1280,390,320]){
      const cleanup=[];
      const {sql,actors,env,objects}=fixture({after:fn=>cleanup.push(fn)});
      const errors=[];
      const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Shanghai'});
      try{
        await context.route('**/*',async route=>{
          const request=route.request();
          const url=new URL(request.url());
          assert.equal(url.origin,host);
          if(url.pathname==='/')return route.fulfill({status:200,contentType:'text/html;charset=utf-8',
            body:'<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><main id="panel"></main></html>'});
          const headers=await request.allHeaders();
          const actor=actors[headers['x-paper-access-code']];
          const req=new Request(request.url(),{method:request.method(),headers,body:request.postDataBuffer()||undefined});
          const res=await handleArtMaterials(req,env,actor);
          const body=Buffer.from(await res.arrayBuffer());
          if(!res.ok)errors.push([url.pathname,res.status,body.toString()]);
          await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
        });
        const pageFor=async who=>{
          const page=await context.newPage();
          page.setDefaultTimeout(9000);
          page.on('dialog',dialog=>dialog.accept());
          page.on('pageerror',e=>errors.push(e.message));
          await page.goto(host+'/');
          for(const content of scripts)await page.addScriptTag({content});
          await page.evaluate(({who,actor})=>{
            MingshiV2Api.setSessionAuth(who,actor.role,{...actor,verified:true});
            const panel=document.querySelector('#panel');
            if(who==='teacher')ArtTeacherMaterials.mount(panel,'s1',['cn']);
            else ArtTeacherMaterials.mountStudent(panel);
          },{who,actor:actors[who]});
          return page;
        };
        async function settled(page){
          await page.waitForFunction(()=>!document.querySelector('[data-shell]').inert);
          assert.deepEqual(errors,[]);
          assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page exceeds '+width);
        }
        const click=async(page,action)=>{
          await page.locator('[data-am="'+action+'"]').first().click();
          await settled(page);
        };
        const teacher=await pageFor('teacher');
        await click(teacher,'load');
        await teacher.locator('[name=point]').selectOption('senior_cn_c13_i2');
        assert.equal(await teacher.locator('[name=classic] option[value=x12]').count(),1);
        assert.equal(await teacher.locator('[name=classic] option[value=s01]').count(),0);
        await teacher.locator('[name=classic]').selectOption('x12');
        await click(teacher,'taught');
        assert.equal(sql.prepare('SELECT classic_key FROM art_taught_points').get().classic_key,'x12');
        await teacher.getByText('新建本科班级',{exact:true}).click();
        await teacher.locator('[name=className]').fill('隔离语文班');
        await teacher.locator('[name=member][value=s2]').check();
        await click(teacher,'class');
        await teacher.locator('[name=date]').fill('2026-12-08');
        await teacher.locator('[name=date]').blur();
        await settled(teacher);
        const wrong=teacher.locator('[data-events] article').filter({hasText:'浪花如什么'});
        await wrong.locator('[data-am=homework]').click();
        await settled(teacher);
        await wrong.locator('[data-am=weekly]').click();
        await settled(teacher);
        assert.equal(sql.prepare('SELECT count(*) n FROM art_assignment_drafts').get().n,2);
        await teacher.locator('[name=point]').selectOption('senior_cn_c13_i1');
        await teacher.locator('[name=title]').fill('逐人验收');
        await teacher.locator('[name=body]').fill('请先读纸质材料');
        await teacher.locator('[name=homework]').fill('分析一个比喻');
        await teacher.locator('[name=file]').setInputFiles({name:'reading.pdf',mimeType:'application/pdf',buffer:Buffer.from('%PDF-1.7\nisolation only\n%%EOF')});
        await click(teacher,'save');
        assert.equal(objects.size,1);
        const student=await pageFor('s1');
        await click(student,'load');
        assert.match(await student.locator('#panel').textContent(),/暂无收到的资料/);
        await teacher.locator('[name=draft]').check();
        await click(teacher,'publish');
        const receiver=await pageFor('s1');
        await click(receiver,'load');
        assert.match(await receiver.locator('#panel').textContent(),/浪花如什么/);
        const [download]=await Promise.all([receiver.waitForEvent('download'),click(receiver,'file')]);
        assert.equal(download.suggestedFilename(),'reading.pdf');
        assert.match(fs.readFileSync(await download.path(),'utf8'),/isolation only/);
        const peer=await pageFor('s2');
        await click(peer,'load');
        assert(!/浪花如什么|保密的参考答案/.test(await peer.locator('#panel').textContent()));
        await receiver.locator('[data-answer]').fill('白色浪花像雪。');
        await click(receiver,'submit');
        await teacher.locator('[name=date]').fill(today);
        await teacher.locator('[name=date]').blur();
        await settled(teacher);
        assert.match(await teacher.locator('[data-events]').textContent(),/白色浪花像雪/);
        await click(teacher,'reuse');
        assert.equal(await teacher.locator('[name=title]').inputValue(),'逐人验收');
        assert(await teacher.locator('[name=keep]').isChecked());
        await click(teacher,'save');
        assert.equal(sql.prepare('SELECT count(*) n FROM art_material_versions').get().n,2);
        assert.equal(objects.size,1);
        console.log('OK',width,'teacher · class · drafts · encryption · submission · reuse');
      }catch(e){console.error(errors);throw e}
      finally{await context.close();for(const fn of cleanup)fn()}
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

