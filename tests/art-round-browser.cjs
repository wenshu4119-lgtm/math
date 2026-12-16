const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const assert=require('node:assert/strict');
const path=require('node:path');
const local=p=>path.resolve(__dirname,'..',p);
const day='2026-12-16';
const row={subject:'cn',label:'语文',level:'basic',actualDays:6,actualPercent:5,difference:-2};
const roundOne={...row,asOf:day,dayIndex:8,expectedDays:8,expectedPercent:6.67,subjects:[{...row}],comparableSubjects:1};
const select=date=>({date,planned:2,completed:1,percent:50,rest:false,reviewed:[],subjects:[
  {label:'语文',subject:'cn',classic:{planned:1,completed:1,accuracy:100,correct:1,wrong:0,light:'green'}}
]});
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try {
    const page=await browser.newPage({viewport:{width:320,height:700}});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    await page.route('**/*',async route=>{
      const url=new URL(route.request().url());
      if(url.pathname==='/') return route.fulfill({contentType:'text/html',body:'<meta charset="utf-8"><main></main>'});
      assert.equal(url.pathname,'/api/parent/art-report');
      const week=Number(url.searchParams.get('week') || 2);
      const date=url.searchParams.get('date') || day;
      const days=Array.from({length:7},(_,i)=>{
        const target='2026-12-'+String((week===1?8:15)+i).padStart(2,'0');
        return {...select(target),rest:i===6,future:target>day};
      });
      await route.fulfill({json:{ok:true,mode:url.searchParams.has('studentId')?'account':'bound',coordinated:true,
        today:day,currentWeek:2,startDate:'2026-12-08',roundOne,student:{id:'student',alias:'隔离测试'},
        daily:select(date),weekly:{week,startDate:days[0].date,endDate:days[6].date,days,daysPlanned:6,studyExam:[{subject:'cn',status:'graded',score:8,total:10,threshold:80,metTarget:true}]}}});
    });
    await page.goto('https://local.invalid/');
    for(const file of ['site-design','parent-study-report']) await page.addStyleTag({path:local('frontend/styles/'+file+'.css')});
    for(const file of ['public/shared/accuracy-light.js','public/shared/request-deadline.js','frontend/components/parent-study-report.js','frontend/components/art-teacher-progress.js'])
      await page.addScriptTag({path:local(file)});
    const noOverflow=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
    for(const compact of [true,false]) {
      await page.evaluate(compact=>{
        const root=document.querySelector('main');
        const view=window.MingshiV2Components.ParentStudyReport;
        view.unmount(root);
        view.mount(root,compact?{compact}:{signedIn:true,studentId:'student'});
      },compact);
      await page.locator('[data-study-date]').waitFor();
      await page.getByText('古诗文过关').waitFor();
      await noOverflow();
      await page.locator('[data-study-action=weekly]').click();
      await page.locator('[data-study-week]').waitFor();
      assert.equal(await page.locator('[data-study-week] option').count(),2);
      assert.equal(await page.locator('[data-study-action=next]:visible').isDisabled(),true);
      await page.locator('[data-study-action=previous]:visible').click();
      await page.locator('.art-week-detail [data-date="2026-12-14"]').waitFor();
      await noOverflow();
      await page.locator('.art-week-detail [data-date="2026-12-08"]').click();
      await page.locator('[data-study-date][value="2026-12-08"]').waitFor();
      assert.equal(await page.locator('[data-study-action=previous]:visible').isDisabled(),true);
      await page.getByText('截至今天 · 2026-12-16').waitFor();
      await noOverflow();
    }
    await page.evaluate(async roundOne=>{
      const host=document.querySelector('main');
      window.MingshiV2Components.ParentStudyReport.unmount(host);
      window.MingshiV2Api={escapeHtml:s=>s,requestJson:async(path,{body}={})=>{
        if(path.includes('art-round-progress')) return {roundOne,studentId:'student'};
        if(body){window.body=body;roundOne.subjects[0].level=body.level;}
        return {studentId:'student',subjectKey:'cn',level:roundOne.subjects[0].level,label:'基础筑基档',version:2,suggested:true};
      }};
      await window.ArtTeacherProgress.mount(host,'student',[{key:'cn'}]);
    },roundOne);
    await page.getByText('采用升档建议').click();
    await page.getByText('进阶拔高档',{exact:true}).first().waitFor();
    assert.equal(await page.evaluate(()=>window.body.level),'advanced');
    assert.equal(await page.evaluate(()=>window.body.version),2);
    await noOverflow();
    assert.deepEqual(errors,[]);
    console.log('Teacher and both parent modes passed at 320px.');
  } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
