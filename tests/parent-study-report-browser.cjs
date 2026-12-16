const assert = require('node:assert/strict');
const { resolve } = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');

const daily = {
  date:'2026-12-10',dayIndex:9,rest:false,planned:40,completed:34,percent:85,sealed:false,
  subjects:[
    { subject:'cn',label:'语文',recitation:{planned:12,completed:12,correct:12,accuracy:100,light:'green',wrong:0,reviewed:true},
      foundation:{planned:8,completed:8,correct:7,accuracy:87.5,light:'yellow',wrong:1,reviewed:false} },
    {subject:'math',label:'数学',recitation:{planned:10,completed:10,correct:7,accuracy:70,light:'red',wrong:3,reviewed:false},
      foundation:{planned:10,completed:0,correct:0,accuracy:null,light:'gray',wrong:0,reviewed:false}}
  ]
};

const weekly = {
  week:2,startDate:'2026-12-08',endDate:'2026-12-14',daysCompleted:3,daysPlanned:6,newGreen:4,wrongCorrected:7,
  weak:[{subject:'math',label:'数学',title:'函数的单调性'},{subject:'hist',label:'历史',title:'中国古代礼法制度'}],
  exam:{score:232,max:750,completed:2,total:6,delta:null,
    subjects:[
      {subject:'cn',label:'语文',score:116,max:150,status:'graded',delta:5,previousScore:111},
      {subject:'math',label:'数学',score:116,max:150,status:'graded',delta:-1,previousScore:117},
      {subject:'en',label:'英语',score:null,max:150,status:'draft'},
      {subject:'hist',label:'历史',score:null,max:100,status:'not_started'},
      {subject:'geo',label:'地理',score:null,max:100,status:'not_started'},
      {subject:'politics',label:'政治',score:null,max:100,status:'insufficient'}
    ]}
};

async function main() {
  const browser = await chromium.launch({ executablePath:process.env.ENROLLMENT_CHROMIUM_PATH });
  try {
    const context = await browser.newContext({ viewport:{width:390,height:844}, isMobile:true, hasTouch:true, acceptDownloads:true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror',error=>errors.push(error.message));
    let bound = false;
    let schoolAccount = false;
    let bindingRequests = 0;
    let reportRequests = 0;
    const reportReads = [];
    let releaseReport;
    const firstReport = new Promise(resolve => { releaseReport = resolve; });
    const identity = { id:'student-in-test', alias:'小林' };
    const staticAssets = [
      ['/parent','public/parent-learning.html','text/html'],
      ['/public/shared/request-deadline.js','public/shared/request-deadline.js','text/javascript'],
      ['/frontend/styles/site-design.css','frontend/styles/site-design.css','text/css'],
      ['/frontend/styles/parent-study-report.css','frontend/styles/parent-study-report.css','text/css'],
      ['/frontend/components/site-icons.js','frontend/components/site-icons.js','text/javascript'],
      ['/public/shared/accuracy-light.js','public/shared/accuracy-light.js','text/javascript'],
      ['/frontend/components/parent-study-report.js','frontend/components/parent-study-report.js','text/javascript'],
      ['/public/js/parent-learning-boot.js','public/js/parent-learning-boot.js','text/javascript']
    ];
    for (const [url,file,contentType] of staticAssets) {
      await page.route(value=>value.pathname===url,route=>route.fulfill({
        contentType:contentType+'; charset=utf-8',path:resolve(__dirname,'..',file)
      }));
    }
    await page.route('https://fixture.example/api/parent/art-*',async route=>{
      const url = new URL(route.request().url());
      if (url.pathname.endsWith('art-bind')) {
        bindingRequests++;
        const { code } = route.request().postDataJSON();
        assert.equal(route.request().headers().referer,undefined);
        if (schoolAccount) {
          await page.route(value=>value.pathname==='/parent', async handoff => {
            assert.equal(new URL(handoff.request().url()).searchParams.get('code'), 'AB1CD2');
            await handoff.fulfill({contentType:'text/html',body:'<main data-signed-parent></main>'});
          });
          await route.fulfill({status:403,json:{ok:false,error:'parent_binding_account_present'}});
          return;
        }
        if (code === 'OLD000') {
          await route.fulfill({status:401,json:{ok:false,error:'parent_binding_invalid'}});
          return;
        }
        assert.equal(code,'AB1CD2');
        bound = true;
        await route.fulfill({json:{ok:true,student:identity}});
        return;
      }
      if (url.pathname.endsWith('art-unbind')) {
        bound = false;
        await route.fulfill({json:{ok:true}});
        return;
      }
      assert.equal(route.request().method(),'GET');
      reportReads.push(Object.fromEntries(url.searchParams));
      if (++reportRequests === 1) await firstReport;
      if (!bound && !schoolAccount) {
        await route.fulfill({status:401,json:{ok:false}});
        return;
      }
      if (schoolAccount) assert.equal(url.searchParams.get('studentId'), identity.id);
      const date=url.searchParams.get('date') || daily.date;
      const week=Number(url.searchParams.get('week')) || weekly.week;
      assert(date<='2026-12-10' && date>='2026-12-01');
      assert(week===1||week===2);
      const details=date==='2026-12-09' ? {planned:20,completed:10,percent:50,subjects:[{
        subject:'math',recitation:{planned:8,completed:6,correct:5,wrong:1},foundation:{planned:12,completed:4,correct:3,wrong:1}
      }]} : date==='2026-12-07' ? {rest:true,planned:0,completed:0,percent:null,subjects:[]} : {};
      await route.fulfill({json:{ok:true,mode:schoolAccount ? 'account' : 'bound',student:identity,students:[identity],today:'2026-12-10',currentWeek:2,startDate:'2026-12-01',
        daily:{...daily,date,...details},
        weekly:{...weekly,week,...(week===1?{startDate:'2026-12-01',endDate:'2026-12-07',newGreen:2}: {})}
      }});
    });
    await page.goto('https://fixture.example/parent');
    assert.equal(await page.locator('.report-loading-steps i').count(),3);
    await page.locator('.report-loading-hero').waitFor();
    releaseReport();
    await page.getByRole('heading',{name:'查看孩子的学习记录'}).waitFor();
    await page.getByRole('textbox',{name:'六位家庭绑定码'}).fill('ab1cd2');
    await page.getByRole('button',{name:'查看报告'}).click();
    await page.getByRole('heading',{name:'今日执行日报'}).waitFor();
    await page.getByText('85%',{exact:true}).waitFor();
    await page.reload();
    await page.getByText('85%',{exact:true}).waitFor();
    const tasks = page.getByRole('list',{name:'今日三步'});
    assert.equal(await tasks.getByRole('listitem').count(),3);
    assert.deepEqual(await tasks.getByRole('heading').allTextContents(),['知识背诵','基础训练','错题反刍']);
    await tasks.getByText('题待消',{exact:true}).waitFor();
    // Backed by 19/22 and 7/8 correct. No review submission yet, even with four pending errors.
    assert.equal(await tasks.getByText('待消灯',{exact:true}).count(),0);
    assert.equal(await tasks.getByText('待巩固',{exact:true}).count(),2);
    assert.equal(await tasks.getByText('未开始',{exact:true}).count(),1);
    if (process.env.ART_PARENT_SCREENSHOT) await page.screenshot({path:process.env.ART_PARENT_SCREENSHOT,fullPage:true});
    if (process.env.ART_PARENT_AXE_PATH) await page.addScriptTag({path: process.env.ART_PARENT_AXE_PATH});
    async function checkAccessibility() {
      if (!process.env.ART_PARENT_AXE_PATH) return;
      const violations = await page.evaluate(async () => (await axe.run({
        runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}
      })).violations.map(v => v.id + ' ' + v.nodes.map(node => node.target).join(', ')));
      assert.deepEqual(violations, []);
    }
    await checkAccessibility();
    const reportCount = reportRequests;
    const todayTab = page.getByRole('tab',{name:'今日执行日报'});
    await todayTab.focus();
    await todayTab.press('ArrowRight');
    await page.getByRole('heading',{name:'每周考情周报'}).waitFor();
    await page.getByRole('heading',{name:'消灯变化'}).waitFor();
    await page.getByText('+4',{exact:true}).waitFor();
    await page.getByText('+5',{exact:true}).waitFor();
    await page.getByText('题量待补').waitFor();
    assert.equal(await page.getByRole('tab',{name:'每周考情周报'}).getAttribute('aria-selected'),'true');
    assert.equal(await page.locator('.report-scores .is-red').count(),2);
    assert.equal(await page.getByRole('tabpanel').count(),1);
    await page.locator('[data-report-days][aria-busy="false"]').waitFor();
    assert.equal(reportRequests,reportCount+3);
    assert.deepEqual(reportReads.slice(reportCount).map(x=>x.date).sort(),['2026-12-07','2026-12-08','2026-12-09']);
    assert(reportReads.slice(reportCount).every(x=>x.week==='2'));
    const rows=page.locator('[data-report-days] li');
    assert.equal(await rows.count(),7);
    assert.deepEqual(await rows.locator('time').evaluateAll(ts=>ts.map(t=>t.dateTime)),
      ['2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-11','2026-12-12','2026-12-13']);
    assert.equal(await rows.getByText('未到').count(),3);
    assert.equal(await rows.getByText('休息日').count(),1);
    assert.equal(await rows.getByText('50%').count(),1);
    assert.equal(await rows.getByText('10 / 20').count(),1);
    assert(await page.getByRole('button',{name:'下一周'}).isDisabled());
    await todayTab.click();
    await page.getByRole('tab',{name:'每周考情周报'}).click();
    await page.locator('[data-report-days][aria-busy="false"]').waitFor();
    assert.equal(reportRequests,reportCount+3,'reopening the same report should reuse the existing dates');
    assert.equal(await page.getByText(/会员套餐|立即开通|档案与签字|生成战报卡片|复制摘要/u).count(),0);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    if (process.env.ART_PARENT_WEEK_SCREENSHOT) await page.screenshot({path:process.env.ART_PARENT_WEEK_SCREENSHOT,fullPage:true});
    await checkAccessibility();
    await page.setViewportSize({width:320,height:700});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await page.getByRole('button',{name:'上一周'}).click();
    await page.locator('[data-report-days][aria-busy="false"]').waitFor();
    assert(await page.getByRole('button',{name:'上一周'}).isDisabled());
    assert.equal(await page.locator('[data-study-week]').inputValue(),'1');
    await page.getByText('+2',{exact:true}).waitFor();
    assert.equal(await rows.getByText('未开课').count(),1);
    await page.getByRole('button',{name:'下一周'}).click();
    await page.locator('[data-report-days][aria-busy="false"]').waitFor();
    await page.locator('[data-report-date="2026-12-09"] button').click();
    await page.getByRole('heading',{name:'历史执行日报'}).waitFor();
    assert.equal(await page.locator('[data-study-date]').inputValue(),'2026-12-09');
    assert.deepEqual(await page.locator('.report-step-count b').allTextContents(),['6','4','2']);
    await page.getByRole('button',{name:'后一天'}).click();
    await page.getByRole('heading',{name:'今日执行日报'}).waitFor();
    assert(await page.getByRole('button',{name:'后一天'}).isDisabled());
    assert.equal(await page.locator('[data-study-date]').getAttribute('max'),'2026-12-10');
    const beforeFuture=reportRequests;
    await page.locator('[data-study-date]').evaluate(el=>{el.value='2026-12-11';el.dispatchEvent(new Event('change',{bubbles:true}))});
    assert.equal(await page.locator('[data-study-date]').inputValue(),'2026-12-10');
    assert.equal(reportRequests,beforeFuture);
    await page.getByRole('button',{name:'前一天'}).click();
    await page.getByRole('heading',{name:'历史执行日报'}).waitFor();
    await page.locator('[data-study-date]').fill('2026-12-01');
    await page.locator('[data-study-date][value="2026-12-01"]').waitFor();
    assert(await page.getByRole('button',{name:'前一天'}).isDisabled());
    await page.getByRole('button',{name:'回到今天'}).click();
    await page.getByRole('heading',{name:'今日执行日报'}).waitFor();
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth),true);
    await page.setViewportSize({width:390,height:844});
    await page.getByRole('button',{name:'切换绑定'}).click();
    await page.locator('dialog.site-confirm[open]').getByRole('button',{name:'继续确认'}).click();
    await page.locator('dialog.site-confirm[open][data-final]').getByRole('button',{name:'切换绑定'}).click();
    await page.getByRole('heading',{name:'查看孩子的学习记录'}).waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('mrxu:parent-report-bound')),null);
    await page.goto('https://fixture.example/parent?code=ab1cd2&from=share');
    await page.getByRole('heading',{name:'今日执行日报'}).waitFor();
    assert.equal(new URL(page.url()).search,'?from=share');
    assert.equal(new URL(await page.getByRole('link',{name:/登录家长账号/}).getAttribute('href'),page.url()).searchParams.get('code'),'AB1CD2');
    assert.equal(bindingRequests,2);
    assert.deepEqual(await page.evaluate(()=>Object.fromEntries(Object.entries(localStorage))),{'mrxu:parent-report-bound':'1'});
    await page.reload();
    await page.getByRole('heading',{name:'今日执行日报'}).waitFor();
    assert.equal(bindingRequests,2);
    bound = false;
    await page.reload();
    await page.getByText('绑定已失效，请输入当前家庭绑定码或打开新的家长链接。').waitFor();
    assert.equal(await page.evaluate(()=>localStorage.getItem('mrxu:parent-report-bound')),null);
    await page.goto('https://fixture.example/parent?code=OLD000');
    await page.getByText('此家长链接已失效，请输入当前家庭绑定码。').waitFor();
    assert.equal(new URL(page.url()).search,'');
    assert.equal(bindingRequests,3);
    await page.goto('https://fixture.example/parent?code=AB1CD2&code=OLD000');
    await page.getByText('此家长链接无效，请输入六位家庭绑定码。').waitFor();
    assert.equal(new URL(page.url()).search,'');
    assert.equal(bindingRequests,3);
    schoolAccount = true;
    await page.goto('https://fixture.example/parent?code=AB1CD2');
    await page.locator('[data-signed-parent]').waitFor({state:'attached'});
    assert.equal(bindingRequests,4);
    assert.deepEqual(errors,[]);
    await context.close();
  } finally {
    await browser.close();
  }
}
main().catch(error=>{ console.error(error); process.exitCode=1; });
