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

  const {FULL_MANUAL_CATALOG}=await import('../manual-catalog.mjs');
  const [senior,n2,n3]=FULL_MANUAL_CATALOG.senior.math.flatNodes.slice(0,3);
function seedQuestions(sqlite, stage, node, ids) {
  const add = sqlite.prepare("INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant) VALUES (?,?,'math',?,'基础','填空','已审核的课堂试题文字','1','本题使用基础公式。',?,?,'approved',?)");
  ids.forEach((id,index) => add.run(id,stage,node.nodeId,id,id,Number(index>0)));
}

function seedLesson(sqlite, studentId, lessonId, ids, extra = []) {
  const planId = 'plan_'+lessonId;
  const items = [[senior, ids], ...extra];
  const topics = items.map(([node, questions]) => ({nodeId:node.nodeId,nodeTitle:node.title,acceptanceQuestionIds:questions.slice(1)}));
  const data = {nodeIds:topics.map(topic => topic.nodeId), topics,
    phaseBindings:{mother:{questionIds:items.map(([, questions]) => questions[0])},acceptance:{questionIds:topics.flatMap(topic => topic.acceptanceQuestionIds)}}};
  sqlite.prepare("INSERT INTO user_subject_plans(plan_id,user_id,subject,stage,start_score,target_score,exam_date,daily_minutes,plan_json,started_at,created_at,updated_at) VALUES (?,?,'math','senior',20,90,'2027-06-07',120,?,'2026-12-01','2026-12-01','2026-12-01')").run(planId,studentId,JSON.stringify({startDate:'2026-12-01',studyMode:'full_time',maxScore:150,
    subjectPlan:{label:'数学'},delivery:{effectiveDays:180,course:{subjectKey:'math'}}}));
  sqlite.prepare("INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json) VALUES (?,?,?,?,'senior','math',1,'2026-12-03',?)").run(lessonId,studentId,planId,planId,JSON.stringify(data));
}

  const ids=[senior,n2,n3].map((n,i)=>{
    const q=['mother','first','second'].map(tag=>'math_group_'+i+'_'+tag);
    seedQuestions(sql,'senior',n,q);
    return q;
  });
  await accepted(call('/api/admin/accounts',admin,{role:'teacher',username:'group-second',displayName:'第二位授课教师',
    password,subjectKeys:['math'],subjects:['math']}));
  const other=await call('/api/auth/login','',{account:'group-second',password});
  const people=[studentId];
  for(let i=1;i<6;i++){
    const name='group-pupil-'+i;
    const {registerAccount}=await import('../unified-account-store.mjs');
    await registerAccount(env.DB,{role:'student',username:name,password,displayName:'演示学员'+i,gradeBand:'senior'});
    const user=sql.prepare('SELECT id,student_id FROM users WHERE username=?').get(name);
    await accepted(call('/api/admin/assignments',admin,{teacherId,studentId:user.id,subjectKey:'math',status:'active'}));
    people.push(user.student_id);
  }
  for(const [i,id] of people.entries()){
    const lesson='fixture_'+i;
    seedLesson(sql,id,lesson,ids[0],[[n2,ids[1]],[n3,ids[2]]]);
    sql.prepare("UPDATE user_lesson_plans SET lesson_date=date('now','+8 hours',?) WHERE lesson_id=?").run(i<=1?'+1 day':'+0 day',lesson);
    if(i<=1)sql.prepare(`INSERT INTO lesson_reservations(id,source,student_id,teacher_id,lesson_id,subject,lesson_date,start_minute,end_minute)
      VALUES(?,'score',?,?,?,'math',date('now','+8 hours','+1 day'),?,?)`).run('booking_'+i,id,teacherId,lesson,510+i*135,630+i*135);
  }
  const posts=[], detailStatuses=[];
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
        const actual=/^\/api\/(auth\/|teacher\/(?:lesson\/preview|roster|student|day|acceptance)$|v1\/(?:bootstrap|cloud\/student)$)/.test(p);
        const res=actual||p==='/teacher'||p==='/student'?await worker.fetch(req,env):
          api?Response.json({items:[],sessions:[],documents:[],files:[],ok:true}):asset(req);
        const body=Buffer.from(await res.arrayBuffer());
        if(p==='/api/teacher/student')detailStatuses.push(res.status);
        if(actual&&!res.ok)errors.push([p,res.status,body.toString().slice(0,120)]);
        if(p==='/api/teacher/acceptance'&&res.ok){
          posts.push(incoming.postDataJSON());
          if(posts.length===1)return route.fulfill({status:503,json:{message:'回执中断'}});
        }
        await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body});
      });
      await page.goto(ORIGIN+'/'+workspace);
      return page;
    }
    for(const [width,height] of [[360,800],[390,844],[430,932],[1440,900]]){
      const page=await windowFor(teacher,'teacher',width);
      await page.setViewportSize({width,height});
      const banner=page.locator('[data-next-time]');
      await banner.waitFor();
      const pos=await banner.boundingBox();
      assert.ok(pos.y+pos.height<height);
      assert.match(await banner.innerText(),/08:30–10:30/);
      assert.match(await page.locator('.teacher-agenda').innerText(),/间隔 15 分钟/);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
      assert.equal(await page.locator('[data-agenda]').inputValue(),'today');
      console.log('PASS agenda',width,'y',Math.round(pos.y),'visible and no overflow');
      if(width===390){
        await page.locator('[data-teacher-action=day-slots]').click();
        const win=page.locator('.teacher-availability');
        const tomorrow=sql.prepare("SELECT date('now','+8 hours','+1 day') d").get().d;
        await win.locator('input').fill(tomorrow);
        await win.locator('input').dispatchEvent('change');
        await win.locator('[data-slot="510"]').waitFor();
        assert.equal(await win.locator('[data-slot="510"]').isDisabled(),true);
        const free=win.locator('[data-slot="1110"]');
        await free.click();
        await page.getByRole('button',{name:'继续确认',exact:true}).click();
        await page.keyboard.press('Escape');
        assert.equal(sql.prepare("SELECT COUNT(*) n FROM lesson_teacher_unavailable").get().n,0);
        await free.click();
        await page.getByRole('button',{name:'继续确认',exact:true}).click();
        await page.getByRole('button',{name:'设为禁排',exact:true}).click();
        await win.getByText(/18:30.*解除本人禁排/).waitFor();
        assert.equal(sql.prepare("SELECT COUNT(*) n FROM lesson_teacher_unavailable").get().n,1);
        assert.equal((await call('/api/teacher/day',teacher,{teacherId:'other',date:tomorrow,start:510,end:630,confirm:true})).status,403);
        assert.equal((await call('/api/teacher/day',teacher,{teacherId,date:tomorrow,start:510,end:630,confirm:true})).status,409);
        await free.click();
        await page.getByRole('button',{name:'继续确认',exact:true}).click();
        await page.getByRole('button',{name:'解除本人禁排',exact:true}).click();
        await win.getByText(/18:30.*设禁排/).waitFor();
        assert.equal(sql.prepare("SELECT COUNT(*) n FROM lesson_teacher_unavailable").get().n,0);
        await page.keyboard.press('Escape');
        console.log('PASS own-day, booked, cancel stage two, block and unblock, unrelated teacher denied');
      }
      if(width===430) {
        await page.evaluate(()=>new Promise(r=>requestIdleCallback(()=>r(),{timeout:1500})));
        assert.deepEqual(detailStatuses,[],'Never fetch an unselected student in the background');
        await page.locator('[data-teacher-student]').selectOption(studentId);
        await page.locator('[data-teacher-subject]').first().waitFor();
        assert.deepEqual(detailStatuses,[200]);
        await page.locator('[data-teacher-student]').selectOption('');
      }
      if(width!==1440){await page.close();continue;}
      await page.locator('[data-agenda]').selectOption('recent');
      await page.reload();
      await page.locator('[data-agenda]').waitFor();
      assert.equal(await page.locator('[data-agenda]').inputValue(),'recent');
      const dialog=page.locator('dialog.group-entry'),cells=dialog.locator('[data-score]');
      async function open(){
        await page.locator('[data-teacher-action=group]').click();
        const choices=dialog.locator('.group-option input');
        assert.equal(await choices.count(),6);
        for(const c of await choices.all())await c.check();
        await dialog.locator('[data-go]').click();
        await cells.first().waitFor();
        assert.equal(await cells.count(),36);
      }
      await open();
      await dialog.locator('[data-comment]').first().fill('课堂验收草稿甲');
      await cells.first().focus();
      const scores=Array.from({length:36},(_,i)=>[87,92,78,70,99,93][i%6]);
      for(const [i,score] of scores.entries()){
        if(i===10){
          await page.keyboard.press('Escape');
          await page.reload();
          await open();
          assert.equal(await cells.nth(9).inputValue(),String(scores[9]));
          assert.equal(await dialog.locator('[data-comment]').first().inputValue(),'课堂验收草稿甲');
          await cells.nth(10).focus();
        }
        assert.equal(await cells.nth(i).evaluate(e=>document.activeElement===e),true);
        await page.keyboard.type(String(score));
        await page.keyboard.press('Enter');
      }
      assert.match(await dialog.locator('[role=status]').innerText(),/36\/36/);
      await dialog.locator('[data-go]').click();
      await page.getByRole('button',{name:'确认提交',exact:true}).last().click();
      await dialog.getByText('核对原提交',{exact:true}).waitFor();
      assert.equal(posts.length,1);
      await page.reload();
      await page.locator('[data-teacher-action=group]').click();
      await dialog.getByText('核对原提交',{exact:true}).click();
      await dialog.getByText('本批已保存').waitFor();
      assert.equal(posts.length,2);assert.deepEqual(posts[0],posts[1]);
      assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM teacher_classroom_assessments').get().n,6);
      assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM user_question_logs').get().n,36);
      assert.equal(sql.prepare('SELECT COUNT(*) AS n FROM teacher_lesson_closures').get().n,0);
      const refreshed=page.waitForResponse(res=>new URL(res.url()).pathname==='/api/teacher/roster'&&res.ok());
      await dialog.locator('[data-close]').click();
      await refreshed;
      // Switch accounts in the same tab only after leaving the old workspace.
      // A later in-flight read under the new cookie must not access the old child.
      const prior=page.url();
      await page.goto('about:blank');
      const value=other.headers.getSetCookie()[0].split(';')[0];
      const denied=await call('/api/teacher/student?studentId='+encodeURIComponent(people[0]),value);
      assert.equal(denied.status,403);
      assert.doesNotMatch(await denied.text(),/演示学员|fixture_|课堂验收草稿甲/);
      await page.context().addCookies([{name:value.split('=')[0],value:value.slice(value.indexOf('=')+1),url:ORIGIN,httpOnly:true,secure:true}]);
      await page.goto(prior);
      await page.locator('[data-agenda]').waitFor();
      assert.equal(await page.locator('[data-agenda]').inputValue(),'today');
      await page.locator('[data-teacher-action=group]').click();
      await dialog.getByText('当前没有可录分的课次。').waitFor();
      assert.doesNotMatch(await dialog.innerText(),/课堂验收草稿甲|演示学员/);
      console.log('PASS 36 values, reload, one confirmation, lost receipt, idempotent replay, distinct accounts');
      await page.close();
    }
    assert.deepEqual(detailStatuses,[200],'Switching accounts must not request details from the previous roster');
    const denied=await call('/api/teacher/student?'+new URLSearchParams({studentId}),other.headers.getSetCookie()[0].split(';')[0]);
    assert.equal(denied.status,403);
    assert.equal((await denied.json()).error,'student_not_assigned');
    assert.deepEqual(errors,[]);
  }catch(e){
    for(const c of browser.contexts())for(const p of c.pages())console.log(p.url(),(await p.locator('body').innerText()).slice(-520));
    console.log(errors.slice(0,6));throw e;
  }finally{await browser.close();sql.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1});
