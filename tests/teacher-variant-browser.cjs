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
  for (let i=1;i<=5;i++) sql.prepare(`INSERT INTO question_bank(q_id,manual_node_id,subject_key,stage,difficulty,
    stem_text,question_type,answer_text,analysis_text,text_hash,semantic_sig,is_variant,variant_of_id,review_status)
    VALUES (?,?,'math','senior','基础',?,'填空',?,'新题说明',?,?,1,'tr-multi','approved')`)
    .run('vr'+i,NODE,'集合 {0,'+i+'} 的最大值是？',String(i),'vh'+i,'vs'+i);
  sql.prepare(`INSERT INTO deeptutor_sessions(session_id,user_id,stage,subject_key,node_id,title,messages_json,followup_count,is_stuck_hotspot)
    VALUES('test-only',?,'senior','math',?,'集合概念',?,3,1)`).run(studentId,NODE,JSON.stringify([{questionText:'为什么不能重复计数？',nodeId:NODE}]));
  for(let i=0;i<5;i++)await accepted(call(RESULT_PATH,student,{studentId,type:'targeted',stage:'senior',subjectKey:'math',
    revision:1,attemptId:'variant-source-00'+i,mode:'handwriting',checked:true,answers:[{qId:'tr-multi',nodeId:NODE,choice:'B'}]}));
  const browser=await chromium.launch({executablePath:process.env.CHROME_PATH,headless:true});
  const errors=[];
  try{
    async function windowFor(cookie,workspace,width) {
      const page=await browser.newPage({viewport:{width,height:width===390?844:900},hasTouch:width<600,isMobile:width<600,serviceWorkers:'block'});
      page.setDefaultTimeout(40000);
      const index=cookie.indexOf('=');
      await page.context().addCookies([{name:cookie.slice(0,index),value:cookie.slice(index+1),url:ORIGIN,httpOnly:true,secure:true}]);
      page.on('pageerror',e=>errors.push(e.message));
      await page.route('**/*',async route=>{
        const incoming=route.request(),url=new URL(incoming.url()),p=url.pathname;
        if(url.origin!==ORIGIN)return route.abort();
        const req=new Request(url,{method:incoming.method(),headers:await incoming.allHeaders(),body:incoming.postDataBuffer()});
        const api=p.startsWith('/api/');
        const actual=/^\/api\/(auth\/|teacher\/(?:roster|student|variant|feedback)$|student\/blind-practice$|v1\/(?:bootstrap|cloud\/student)$)/.test(p);
        const res=actual||p==='/teacher'||p==='/student'?await worker.fetch(req,env):
          api?Response.json({items:[],sessions:[],documents:[],files:[],ok:true}):asset(req);
        const body=Buffer.from(await res.arrayBuffer());
        if(actual&&!res.ok)errors.push([p,res.status,body.toString().slice(0,120)]);
        await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
      });
      await page.goto(ORIGIN+'/'+workspace);
      return page;
    }
    const teacherTab=await windowFor(teacher,'teacher',1440);
    await teacherTab.locator('[data-teacher-student]').selectOption(studentId);
    const red=teacherTab.locator('[data-teacher-action=variant][data-node="'+NODE+'"]').first();
    await red.waitFor({state:'attached'});
    await red.evaluate(n=>{n.closest('details').open=true;});
    await red.click();
    const drawer=teacherTab.locator('.teacher-variant-view');
    await drawer.getByText(/累计出错 5 次/).waitFor();
    assert.match(await drawer.innerText(),/学生原答\s*B/);
    await drawer.getByText(/为什么不能重复计数/).waitFor();
    await drawer.getByRole('button',{name:'加入下次复讲'}).click();
    await teacherTab.locator('[data-teach-next] [data-teacher-action=reteach]').waitFor({state:'attached'});
    assert.equal(sql.prepare('SELECT count(*) n FROM teacher_reteach_items').get().n,1);
    const pin={action:'pin',studentId,nodeId:NODE,sessionId:'test-only'};
    assert.ok((await call('/api/teacher/variant',teacher,pin)).ok);
    assert.equal(sql.prepare('SELECT count(*) n FROM teacher_reteach_items').get().n,1);
    assert.equal((await call('/api/teacher/variant',teacher,{...pin,sessionId:'foreign'})).status,409);
    assert.equal((await call('/api/teacher/variant',student,pin)).status,403);
    await drawer.getByRole('button',{name:'一键布置变式'}).click();
    await drawer.getByText(/安排已保存/).waitFor();
    await drawer.getByRole('button',{name:'关闭'}).click();
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM student_variant_reviews WHERE assigned_by=?').get(teacherId).n,1);
    sql.exec("UPDATE student_variant_reviews SET due_on='2000-01-01'");
    const phone=await windowFor(student,'student',390);
    const open=async page=>{
      await page.locator('[data-today-step=review]').click();
      await page.locator('[data-review-hub] [data-cycle-open]').first().click();
      await page.locator('form.cycle-sheet').waitFor();
      assert.equal(await page.locator('form.cycle-sheet').getByText(/新题说明|参考答案/).count(),0);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    };
    await open(phone);
    const sheet=phone.locator('form.cycle-sheet');
    assert.equal(await sheet.locator('fieldset').count(),2);
    for(const field of await sheet.locator('fieldset').all())await field.locator('[type=text]').fill('0');
    await sheet.locator('[type=submit]').click();
    await phone.getByText(/需要复讲，已进入教师待办/).waitFor();
    await teacherTab.reload();
    await teacherTab.getByRole('heading',{name:/复测待复讲 · 1/}).waitFor();
    const reference=teacherTab.locator('[data-teach-next] [data-teacher-action=reteach]');
    await reference.click();
    await drawer.getByText(/为什么不能重复计数/).waitFor();
    await drawer.getByRole('button',{name:'带入反馈并编辑'}).click();
    const form=teacherTab.locator('[data-teacher-feedback]');
    const draft=form.locator('textarea');
    await draft.waitFor();
    const value=await draft.inputValue();
    assert.match(value,/5 次错误记录/);
    assert.match(value,/最近复测 2 题，答对 0 题/);
    assert.match(value,/3 次追问/);
    assert.doesNotMatch(value,/为什么不能重复计数|学生原答|test-only/);
    assert.equal(sql.prepare('SELECT count(*) n FROM teacher_lesson_feedback').get().n,0);
    await draft.fill(value+' 课堂记录已由教师核对。');
    await form.locator('button[type=submit]').click();
    await form.getByText('教学反馈已提交。').waitFor();
    assert.match(sql.prepare('SELECT feedback FROM teacher_lesson_feedback WHERE teacher_id=?').get(teacherId).feedback,/教师核对/);
    await reference.click();
    await drawer.getByRole('button',{name:'标为已复讲'}).click();
    await drawer.getByText(/已标为复讲完成/).waitFor();
    await reference.waitFor({state:'detached'});
    await drawer.getByRole('button',{name:'关闭'}).click();
    assert.ok(sql.prepare('SELECT covered_at recorded FROM teacher_reteach_items').get().recorded);
    assert.ok((await call('/api/teacher/variant',teacher,pin)).ok);
    sql.exec("DELETE FROM deeptutor_sessions WHERE session_id='test-only'");
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM teacher_reteach_items').get().n,0);
    console.log('PASS scoped session references, refreshed roster, private editable evidence, explicit feedback, cascade cleanup');
    sql.exec("UPDATE student_variant_reviews SET due_on='2000-01-01'");
    const desktop=await windowFor(student,'student',1440);
    await open(desktop);
    const mix=desktop.locator('form.cycle-sheet');
    assert.equal(await mix.locator('fieldset').count(),3);
    for(const field of await mix.locator('fieldset').all())await field.locator('[type=text]').fill((await field.innerText()).match(/\{0,(\d)\}/)[1]);
    await mix.locator('[type=submit]').click();
    await desktop.getByText(/独立复测通过/).waitFor();
    assert.deepEqual(errors,[]);
    console.log('PASS authenticated Worker/SQLite, teacher reads 5 misses with exact answer and follow-up, dispatches, mobile retry returns to teacher, second device mixed pass');
  }catch(e){
    for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator('body').innerText()).slice(-450));
    console.log(errors.slice(0,6));
    throw e;
  }finally{await browser.close();sql.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
