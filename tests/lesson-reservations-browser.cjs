const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
(async () => {
  const browser = await chromium.launch({ executablePath:process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    for (const width of [1440,390]) {
      const page = await browser.newPage({viewport:{width,height:950}});
      await page.setContent('<dialog class="workbench-drawer"><section data-lesson-booking></section></dialog>');
      for (const file of ['app-v2','site-design','workbench','staff-console']) await page.addStyleTag({path:'frontend/styles/'+file+'.css'});
      for (const file of ['site-icons','lesson-reservations']) await page.addScriptTag({path:'frontend/components/'+file+'.js'});
      await page.evaluate(() => {
        window.calls = [];
        window.MingshiV2Api = { escapeHtml: s=>s, requestJson: async (url,{body}) => {
          calls.push(body);
          if(body.action==='save'&&body.startTime==='10:00') throw Error('同一老师在该时段已有课程，请先调整原课表。');
        } };
        const slot = {id:'s',version:'rev',teacherId:'a',teacherName:'王老师',subjectKey:'math',date:'2026-12-15',
          lessonId:'one',startTime:'08:30',endTime:'10:30',signature:'教研组'};
        const board={student:{studentId:'stu',displayAlias:'学员甲'},appointments:{ok:true,
          assignments:[slot,{...slot,teacherId:'b',teacherName:'李老师'}],reservations:[slot],fullTime:true,
          teacherBusy:[{teacherId:'a',date:slot.date,startTime:'10:30',endTime:'12:30'}],
          unavailable:[{teacherId:'a',weekday:2,startTime:'14:00',endTime:'15:30'}]}};
        window.MrxuReservations.mount(document.querySelector('[data-lesson-booking]'), {
          board, lesson:{lessonId:'one',date:slot.date,lessonNumber:1},subjectKey:'math',subjectLabel:'数学',
          isCurrent:()=>true, refresh:()=>{}
        });
        document.querySelector('dialog').showModal();
      });
      const form=page.locator('[data-appointment]');
      const submit = form.locator('button[type=submit]');
      const preflight = form.locator('[data-booking-check]');
      assert.match(await preflight.innerText(),/相邻连堂/);
      assert.equal(await submit.isEnabled(),true);
      await form.locator('[name=startTime]').fill('08:31');
      assert.match(await preflight.innerText(),/老师.*已有课程/);
      assert.equal(await submit.isDisabled(),true);
      await form.locator('[name=startTime]').fill('13:30');
      assert.match(await preflight.innerText(),/老师不可用/);
      assert.equal(await submit.isDisabled(),true);
      await form.evaluate(element=>element.dispatchEvent(new Event('submit',{cancelable:true})));
      assert.equal(await page.evaluate(()=>calls.length),0);
      await form.locator('[name=startTime]').fill('15:30');
      assert.equal(await submit.isEnabled(),true);
      assert.equal(await page.locator('[data-block] button').isDisabled(),true);
      await form.locator('select').selectOption('b');
      assert.equal(await form.locator('[name=signature]').inputValue(),'李老师');
      await form.locator('[name=startTime]').fill('10:00');
      await form.locator('button[type=submit]').click();
      await page.locator('.site-confirm [data-accept]').click();
      await page.locator('.site-confirm[data-final] [data-accept]').click();
      await page.getByText('同一老师在该时段已有课程',{exact:false}).waitFor();
      assert.equal(await form.locator('[name=endTime]').innerText(),'12:00');
      await form.locator('[name=startTime]').fill('13:30');
      await form.locator('button[type=submit]').click();
      await page.locator('.site-confirm [data-accept]').click();
      await page.locator('.site-confirm[data-final] [data-accept]').click();
      await page.waitForFunction(()=>calls.length===2);
      assert.deepEqual(await page.evaluate(()=>[calls[1].version,calls[1].teacherId,calls[1].signature,calls[1].endTime]),['rev','b','李老师','15:30']);
      const remove=form.locator('[data-remove-slot]');
      await remove.click();
      await page.locator('.site-confirm [data-cancel]').click();
      await remove.click();
      await page.locator('.site-confirm [data-accept]').click();
      await page.locator('.site-confirm[data-final] [data-cancel]').click();
      assert.equal(await page.evaluate(()=>calls.length),2);
      await remove.click();
      await page.locator('.site-confirm [data-accept]').click();
      await page.locator('.site-confirm[data-final] [data-accept]').click();
      await page.waitForFunction(()=>calls.length===3);
      assert.deepEqual(await page.evaluate(()=>[calls[2].action,calls[2].confirmed,calls[2].teacherId]),['remove',true,'a']);
      await page.locator('summary').first().click();
      await page.locator('[name=repeat]').check();
      await page.locator('[data-block] button').click();
      assert.deepEqual(await page.evaluate(()=>[calls[3].action,calls[3].weekday]),['block',2]);
      assert.ok(await page.locator('[data-lesson-booking]').evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await page.evaluate(()=>{
        document.body.innerHTML='<div id="admin" data-active-module="admin"></div>';
        const student={studentId:'s1',displayAlias:'学员甲'};
        window.MingshiV2Api={
          isLoggedIn:()=>true,getRole:()=>'admin',getSessionAuth:()=>({role:'admin',accountId:'admin'}),
          escapeHtml:s=>String(s ?? ''),
          fetchAdminUsers:async()=>({users:[student]}),
          fetchAdminLessonBoard:async()=>({student,plans:[],lessons:[{lessonId:'a',lessonNumber:1,subjectKey:'math',date:'2026-12-08'}],
            appointments:{ok:true,assignments:[],reservations:[]}}),
          requestJson:async url=>url.endsWith('lesson-assignment-status') ? {ok:true,available:false}
            : {placement:[],lessons:[],redLag:[],unsigned:[]}
        };
        window.MingshiV2Store={getState:()=>({})};
        window.MingshiV2Modules={ModuleAdminReview:{render(){}},ModuleAdminAccounts:{render(host){host.textContent='账号管理已打开'}}};
        window.WYJMotion={openDrawer:d=>d.showModal(),closeDrawer:d=>d.close()};
      });
      await page.addScriptTag({path:'frontend/modules/module-admin.js'});
      await page.evaluate(()=>MingshiV2Modules.ModuleAdmin.render(document.querySelector('#admin'),{}));
      const lessons=page.locator('[data-adm-tab="lessons"]');
      await lessons.click();
      const guide='当前暂无有效师生科目分配，请先前往「学员与账号管理」完成分配';
      await page.getByText(guide,{exact:true}).waitFor();
      await page.locator('[data-lesson-assign]').click();
      await page.getByText('账号管理已打开').waitFor();
      await lessons.click();
      await page.locator('[data-adm-lesson-student]').selectOption('s1');
      await page.locator('[data-adm-lesson-operations]').click();
      const drawer=page.locator('dialog[open] [data-lesson-booking]');
      await drawer.getByText(guide,{exact:true}).waitFor();
      assert.equal(await drawer.locator('select').count(),0);
      await drawer.locator('[data-lesson-assign]').click();
      await page.getByText('账号管理已打开').waitFor();
      assert.equal(await page.locator('dialog[open]').count(),0);
      console.log('OK',width,'zero active assignments, board and drawer both navigate to account management');
      console.log('OK',width,'appointment signature, conflict handling, cancellation, delete and recurring unavailability');
      await page.close();
    }
  } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
