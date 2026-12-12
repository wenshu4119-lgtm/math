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
  for(const f of ['20261213_deeptutor_sessions','20261208_teacher_classroom','20261220_teacher_lesson_notice_reads',
    '20261221_teacher_lesson_closure','20261222_student_blind_practice','20261220_student_file_archives']) {
    sql.exec(readFileSync(join(__dirname,'../migrations/'+f+'.sql'),'utf8'));
  }
  env.ASSETS={fetch:asset};
  await accepted(call('/api/admin/accounts',admin,{role:'teacher',username:'variant-teacher',displayName:'验收数学老师',
    password,subjectKeys:['math'],subjects:['math']}));
  const teacherId=sql.prepare("SELECT id FROM users WHERE username='variant-teacher'").get().id;
  const learner=sql.prepare("SELECT id FROM users WHERE student_id=?").get(studentId).id;
  await accepted(call('/api/admin/assignments',admin,{teacherId,studentId:learner,subjectKey:'math',status:'active'}));
  const login=await call('/api/auth/login','',{account:'variant-teacher',password});
  assert.ok(login.ok);
  const teacher=login.headers.getSetCookie()[0].split(';')[0];
  const {DatabaseSync}=require('node:sqlite');
  const {d1,loadQuestions,png}=require('./helpers/senior-math-d1.cjs');
  const handouts=new DatabaseSync(':memory:');
  env.SENIOR_MATH_HANDOUT_DB=d1(handouts,['migrations/20270101_senior_math_handouts.sql','migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']);
  const output=process.env.CLASSROOM_PROOF;
  if(process.env.PRIVATE_LESSONS_DB){
    const data=new DatabaseSync(process.env.PRIVATE_LESSONS_DB,{readOnly:true});
    const docs=data.prepare("SELECT * FROM senior_math_handout_documents WHERE id IN ('jj-doc-003','jj-doc-051')").all();
    handouts.prepare("INSERT INTO senior_math_handout_runs(id,status,published_at) VALUES(?,'published','2026-12-12')").run(docs[0].run_id);
    for(const row of docs)handouts.prepare('INSERT INTO senior_math_handout_documents VALUES(?,?,?,?,?,?,?)').run(...Object.values(row));
    for(const row of data.prepare("SELECT * FROM senior_math_handout_questions WHERE document_id IN ('jj-doc-003','jj-doc-051') AND ordinal IN (4,6,7)").all()){
      handouts.prepare('INSERT INTO senior_math_handout_questions VALUES (?,?,?,?,?,?,?,?,?,?)').run(...Object.values(row));
    }
    data.close();
  }else{
    loadQuestions(handouts);
    handouts.exec(`UPDATE senior_math_handout_documents SET title='第03讲 1.3集合的基本运算（学生版）' WHERE id='doc1';
      UPDATE senior_math_handout_questions SET stem_json=json_set(stem_json,'$[0].text','【典例1】集合母题') WHERE id='q1';
      UPDATE senior_math_handout_questions SET stem_json=json_set(stem_json,'$[0].text','【变式1】集合变式') WHERE id IN ('q2','q3');`);
    env.SENIOR_MATH_HANDOUT_ASSETS={get:async(key,{range})=>({size:png.length*2,range,body:new Response(png).body})};
  }
  handouts.exec('PRAGMA query_only=ON');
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
        const actual=p.startsWith('/api/teacher/prep/')||/^\/api\/(auth\/|teacher\/(?:roster|student|variant)$|student\/blind-practice$|v1\/(?:bootstrap|cloud\/student)$)/.test(p);
        const res=actual||p==='/teacher'||p==='/student'?await worker.fetch(req,env):
          api?Response.json({items:[],sessions:[],documents:[],files:[],ok:true}):asset(req);
        const body=Buffer.from(await res.arrayBuffer());
        if(actual&&!res.ok)errors.push([p,res.status,body.toString().slice(0,120)]);
        await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
      });
      await page.goto(ORIGIN+'/'+workspace);
      return page;
    }
    for(const width of [390,1440]){
      const page=await windowFor(teacher,'teacher',width);
      const check=await page.evaluate(async()=>{
        const response=await fetch('/api/teacher/prep/question?stage=senior&subjectKey=math&qId=tr-multi&analysis=1');
        const data=await response.json();return {status:response.status,key:data.question?.answer};
      });
      assert.equal(check.status,200);
      assert.equal(check.key,'AC');
      await page.evaluate(()=>{window.print=()=>{window.printed=true;};});
      await page.locator('[data-teacher-action=preparation]').click();
      const root=page.locator('dialog[aria-label="只读备课"]');
      for(const word of ['交并补','容斥']){
        await root.locator('[type=search]').fill(word);
        await root.locator('[data-prep-doc]').first().waitFor();
        assert.match(await root.locator('[data-prep-doc]').first().textContent(),/03讲/);
      }
      await root.locator('[data-prep-doc]').first().click();
      await root.getByText('选择 1 道母题和 2 道变式').click();
      await root.getByText('已选 3 题').waitFor();
      await root.locator('[aria-label=按母题或变式筛选]').selectOption('variant');
      assert.equal(await root.locator('[data-prep-kind=variant]').count(),2);
      assert.equal(await root.locator('[data-prep-kind=mother]').count(),0);
      await root.getByRole('button',{name:'投屏',exact:true}).click();
      const show=page.locator('[aria-label="课堂演示模式"]');
      assert.equal(await show.locator('.classroom-explanation').count(),0);
      assert.equal(await show.locator('[data-class-question]').count(),1);
      for(const step of ['提示','推导','结论','变式']){
        await show.getByRole('button',{name:'显示'+step}).click();
        if(['提示','推导'].includes(step))assert.doesNotMatch(await show.innerText(),/核对结果|参考答案|故选\s*[A-D]/);
      }
      assert.equal(await show.locator('[data-class-question]').count(),3);
      assert.equal(await show.locator('article:first-of-type h4').filter({hasText:'结论'}).count(),1);
      assert.equal(await show.evaluate(n=>n.scrollWidth-n.clientWidth),0);
      await page.keyboard.press('Escape');
      await show.waitFor({state:'detached'});
      assert.equal(await root.evaluate(n=>n.scrollWidth-n.clientWidth),0);
      for(const [title,edition] of [['A4 学生版','student'],['A4 教师版','teacher']]){
        await root.getByRole('button',{name:title}).click();
        await page.waitForFunction(()=>window.printed);
        const sheet=page.locator('body > .classroom-print');
        assert.equal(await sheet.getAttribute('data-edition'),edition);
        assert.equal(await sheet.locator('[data-class-question]').count(),3);
        if(edition==='student'){
          assert.equal(await sheet.locator('.classroom-explanation').count(),0);
          assert.equal(await sheet.locator('.classroom-writing').count(),3);
        }
        if(output&&width===1440)await page.pdf({path:join(output,edition+'.pdf'),preferCSSPageSize:true,displayHeaderFooter:false,format:'A4'});
        await page.evaluate(()=>{dispatchEvent(new Event('afterprint'));window.printed=false;});
      }
      await page.keyboard.press('Escape');
      await page.evaluate(()=>{
        const nav=document.createElement('nav');nav.textContent='页头导航不应出现';document.body.append(nav);
        window.ClassroomKit.mount(nav,'集合的基本运算',window.ClassroomKit.originals.slice(0,1));
      });
      if(output&&width===1440)await page.pdf({path:join(output,'one.pdf'),format:'A4',preferCSSPageSize:true});
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      console.log('PASS',width,'teacher-only, aliases, type filters, one mother + two variants, reveal sequence, A4 editions, no overflow');
      await page.close();
    }
    assert.deepEqual(errors,[]);
  }catch(e){
    for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator('body').innerText()).slice(-280));
    console.log(errors.slice(0,6));throw e;
  }finally{await browser.close();sql.close();handouts.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
