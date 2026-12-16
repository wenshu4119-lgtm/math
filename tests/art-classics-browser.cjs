// Playwright runs the shipped components, styles, request bridge and real application handlers.
// Each width gets a separate in-memory DB. No production endpoints, credentials or network.
const { chromium }=require('playwright');
const fs=require('node:fs');
const assert=require('node:assert/strict');
const path=require('node:path');
const read=name=>fs.readFileSync(path.resolve(__dirname,'..',name),'utf8');
const scripts=['services/api-bridge','components/art-mock','components/art-classics','components/art-teacher-materials']
  .map(name=>read('frontend/'+name+'.js'));
const css=[...read('index.html').matchAll(/<link rel="stylesheet" href="\/((?:frontend|public)\/[^"?]+\.css)/g)]
  .map(m=>read(m[1])).join('\n');
const origin='https://classics.invalid';
const start='2026-12-15',next='2026-12-16';
const json=(data,status=200,headers={})=>Response.json(data,{status,headers});
(async()=>{
  const {fixture}=await import('./helpers/art-materials-fixture.mjs');
  const {teacherClassicPlan,handleClassics,CLASSICS_PREFIX}=await import('../src/art-classics.mjs');
  const {handleArtMaterials}=await import('../src/art-teacher-materials.mjs');
  const {loadSceneAccount}=await import('../scene-routing.mjs');
  const {compile}=await import('../scripts/classics/compile.mjs');
  const {default:cards}=await import('../scripts/classics/data/batch01.mjs');
  const sample=compile('batch01',cards.map(c=>({...c,revision:2})));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||undefined,headless:true});
  try{
    for(const width of [1280,390,320]){
      const context=await browser.newContext({viewport:{width,height:900},timezoneId:'Asia/Shanghai'});
      const cleanup=[],errors=[],quizPayloads=[];
      let studyDay=start;
      const {sql,env,actors}=fixture({after:fn=>cleanup.push(fn)});
      try{
        sql.exec(read('migrations/20261221_teacher_lesson_closure.sql'));
        sql.exec("UPDATE art_classic_releases SET enabled=0 WHERE batch_key='fixture';"+
          sample.statements.join('\n')+
          "UPDATE art_classic_releases SET enabled=1 WHERE batch_key='batch01';"+
          "INSERT INTO art_100d_enrollments(student_id,start_date) VALUES ('s1','2026-12-15');"+
          "INSERT INTO art_subject_levels VALUES ('s1','cn',1,'advanced',NULL,0,0,'2026-12-15','today','teacher','','teacher','[]');");
        actors.s1.gradeBand='art';
        actors.s1.membershipAccess.subscriptions=[];
        await assert.rejects(teacherClassicPlan(env.DB,actors.s1,{studentId:'s1'}),e=>e.status===403);
        const services={
          resolveAccessIdentity:async req=>actors[req.headers.get('X-Paper-Access-Code')],
          reply:json,readJsonBody:req=>req.json(),loadSceneAccount,
          sameOrigin:(req,url)=>req.headers.get('Origin')===url.origin
        };
        await context.route('**/*',async route=>{
          const request=route.request(),url=new URL(request.url());
          if(url.origin!==origin)return route.abort();
          if(url.pathname==='/')return route.fulfill({status:200,contentType:'text/html;charset=utf-8',
            body:'<!DOCTYPE html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><main><div data-classic-settings></div><div id="materials"></div><button type="button" id="open">古诗文过关</button></main></html>'});
          if(!url.pathname.startsWith('/api/'))return route.abort();
          const headers=await request.allHeaders();
          const req=new Request(url,{method:request.method(),headers,body:request.postDataBuffer()||undefined});
          const owner=await services.resolveAccessIdentity(req);
          let res;
          try{
            if(url.pathname==='/api/teacher/art-classic-plan'){
              const write=req.method==='POST';
              if(write)assert(services.sameOrigin(req,url));
              const input=write?await req.json():Object.fromEntries(url.searchParams);
              res=json(await teacherClassicPlan(env.DB,owner,input,write));
            }else if(url.pathname==='/api/teacher/materials'){
              res=await handleArtMaterials(req,env,owner);
            }else{
              assert(url.pathname.startsWith(CLASSICS_PREFIX),url.pathname);
              res=await handleClassics(req,env,url,services,studyDay);
            }
          }catch(err){errors.push(err.stack);res=json({message:err.message},err.status||500)}
          const body=await res.text();
          if(!res.ok)errors.push([url.pathname,res.status,body]);
          if(url.pathname===CLASSICS_PREFIX+'quiz')quizPayloads.push(JSON.parse(body));
          await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
        });
        async function client(who){
          const p=await context.newPage();
          p.setDefaultTimeout(10000);
          p.on('pageerror',e=>errors.push(e.message));
          p.on('dialog',dialog=>dialog.accept());
          await p.goto(origin+'/');
          await p.addStyleTag({content:css});
          for(const content of scripts)await p.addScriptTag({content});
          await p.evaluate(({who,actor})=>{
            MingshiV2Api.setSessionAuth(who,actor.role,{...actor,verified:true});
            const btn=document.querySelector('#open');
            if(who==='teacher'){
              btn.hidden=true;
              ArtClassics.settings(document.querySelector('[data-classic-settings]'),'s1');
            }else btn.onclick=()=>ArtClassics.open(btn);
          },{who,actor:actors[who]});
          return p;
        }
        async function check(p,step){
          assert.deepEqual(errors,[]);
          const outside=await p.evaluate(()=>[document.documentElement,...document.querySelectorAll('dialog[open],.art-verse,.av-text,.av-quiz,[data-classic-settings]')]
            .filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+1)
            .map(el=>[el.className||el.nodeName,el.scrollWidth,el.clientWidth]));
          assert.deepEqual(outside,[],width+' '+step+' horizontal overflow '+JSON.stringify(outside));
        }
        const teacher=await client('teacher');
        await teacher.locator('[data-verse=settings]').click();
        const cap=teacher.locator('[name=cap]');
        await cap.waitFor();
        assert.equal(await cap.inputValue(),'0');
        await cap.selectOption('2');
        await teacher.locator('[name=minutes]').fill('12');
        await teacher.locator('[data-classic-settings] form button').click();
        await teacher.locator('[data-classic-settings] [role=status]').filter({hasText:'已保存'}).waitFor();
        const plan=sql.prepare('SELECT * FROM art_classic_settings').get();
        assert.equal(plan.teacher_id,actors.teacher.accountId);
        assert.equal(plan.student_id,'s1');
        assert.equal(plan.daily_cap,2);
        await check(teacher,'teacher settings');
        const student=await client('s1');
        const show=async()=>{
          await student.locator('#open').click();
          await student.locator('.av-head').waitFor();
          await check(student,'home');
        };
        const close=async()=>{
          await student.locator('[data-mock-close]').click();
          await student.locator('dialog').waitFor({state:'detached'});
        };
        const click=async(action,idx=0)=>{
          await student.locator('[data-verse="'+action+'"]').nth(idx).click();
          await student.waitForFunction(()=>!document.querySelector('.art-verse')?.hasAttribute('aria-busy'));
          await check(student,action);
        };
        await show();
        assert.match(await student.locator('.av-row').first().innerText(),/劝学/);
        await close();
        const action=await teacher.evaluate(async date=>MingshiV2Api.requestJson('/api/teacher/materials',{
          method:'POST',body:{studentId:'s1',subjectKey:'cn',action:'taught',lessonDate:date,
            pointId:'senior_cn_c13_i1',classicKey:'s01'}
        }),start);
        assert(action.taught);
        await show();
        assert.match(await student.locator('.av-row').first().innerText(),/念奴娇.*当日已讲/s);
        await click('start');
        const ids=sql.prepare('SELECT unit_id FROM art_classic_assignments ORDER BY slot').all().map(r=>r.unit_id);
        assert.deepEqual(ids,['s01-1','w02-1']);
        const submit=async(answers,choice)=>{
          const form=student.locator('.av-quiz');
          for(const [i,text] of answers.entries())await form.locator('input:not([type=radio])').nth(i).fill(text);
          await form.locator('input[type=radio][value="'+choice+'"]').check();
          await form.getByRole('button',{name:'提交过关'}).click();
          await student.locator('[data-verse=home]').waitFor();
          await check(student,'submitted');
        };
        await click('read');
        assert(await student.locator('.av-text ruby').count()>0);
        assert(await student.locator('.av-text mark').count()>0);
        await student.locator('[data-av=pinyin]').uncheck();
        assert(!await student.locator('.av-text rt').first().isVisible());
        await student.locator('[data-av=warn]').uncheck();
        assert(await student.locator('.av-text.no-warn').count());
        await click('quiz');
        assert.equal(await student.locator('.av-text').count(),0);
        assert.doesNotMatch(JSON.stringify(quizPayloads.at(-1)),/惊涛拍岸|answers|gist|evidence/);
        await submit(['惊滔拍岸','卷起千堆雪。'],'0');
        assert.match(await student.locator('.art-verse').innerText(),/待订正.*惊涛拍岸.*惊滔拍岸.*2026-12-16/s);
        await click('home');
        await click('read',0);
        assert.match(await student.locator('.av-text').innerText(),/大江东去/);
        assert.equal(await student.locator('[data-verse=quiz]').count(),0);
        await click('home');
        await click('read',1);
        assert.match(await student.locator('.av-text').innerText(),/君子曰/);
        await click('range');
        assert.doesNotMatch(await student.locator('.av-text').innerText(),/于蓝/);
        await click('range');
        assert.match(await student.locator('.av-text').innerText(),/于蓝/);
        await click('quiz');
        assert.doesNotMatch(JSON.stringify(quizPayloads.at(-1)),/君子博学|知明而行|answers|gist|evidence/);
        await submit(['君子博学而日参省乎己','则知明而行无过矣'],'1');
        assert.match(await student.locator('.art-verse').innerText(),/本单元过关.*3 \/ 3/);
        await close();
        studyDay=next;
        await show();
        await click('start');
        assert.equal(sql.prepare("SELECT unit_id FROM art_classic_assignments WHERE kind='retest'").get().unit_id,'s01-1');
        await click('read');
        await click('quiz');
        await submit(['惊涛拍岸','卷起千堆雪'],'0');
        assert.equal(sql.prepare("SELECT count(*) n FROM art_classic_assignments WHERE status='submitted'").get().n,3);
        assert.equal(sql.prepare("SELECT correct FROM art_classic_assignments WHERE kind='retest'").get().correct,3);
        assert.equal(sql.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
        assert.equal(quizPayloads.length,3);
        console.log('OK',width,'teacher approval · priority · 2 cards · hidden answers · correction · next-day retest');
      }catch(error){console.error(errors);throw error}
      finally{await context.close();for(const fn of cleanup)fn()}
    }
  }finally{await browser.close()}
})().catch(error=>{console.error(error);process.exitCode=1});

