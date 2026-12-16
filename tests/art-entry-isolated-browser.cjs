// All hosts are intercepted. Tests operate on in-memory accounts and never contact production.
const { fixture, asset, password }=require('./core-workspace-browser.cjs');
const {readFileSync}=require('node:fs');
const {resolve}=require('node:path');
const assert=require('node:assert/strict');
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');

async function verify(browser,width) {
  const {env,sql,close}=await fixture();
  const {default:worker}=await import('../paper-worker.mjs');
  const {registerAccount}=await import('../unified-account-store.mjs');
  for (const name of ['20261211_art_referrals','20261211_free_signup_origin','20261210_art_mock_papers',
    '20261211_art_120d_explanations','20261211_art_guest_trial','20261211_art_guest_trial_exact_expiry',
    '20261211_guest_course_sandbox','20261210_art_weekly_exams','20261221_teacher_lesson_closure']) {
    sql.exec(readFileSync(resolve(__dirname,'../migrations/'+name+'.sql'),'utf8'));
  }
  const add=sql.prepare(`INSERT INTO art_100d_items
    (item_id,subject_key,day_index,sequence,chapter,teacher_recite_content,student_test_content,answers,answer_mode)
    VALUES (?,'cn',?,?,'名句','独立背诵青山','独立背诵{{blank}}','["青山"]','auto')`);
  const question=sql.prepare(`INSERT INTO art_120d_questions(question_id,subject_key,day_index,sequence,module,stem,options,answer,grading_mode)
    VALUES (?,'math',?,?,'数与式','取 2 的相反数。','["A. 2","B. -2"]','B','choice')`);
  for (let d=1;d<=7;d++) {
    for(let i=1;i<=4;i++) add.run('unit_'+d+'_'+i,d,4*d+i);
    question.run('sample_math_'+d,d,d);
  }
  sql.exec('INSERT INTO art_120d_release (id,question_count,subject_day_count) VALUES (1,120,120)');
  env.QBANK_PROOF_SECRET=crypto.randomUUID()+crypto.randomUUID();
  env.ART_GUEST_TRIAL_SECRET=crypto.randomUUID();
  env.ASSETS={fetch:r=>{
    const u=new URL(r.url);
    if (u.pathname==='/public/art-guest-trial')u.pathname+='.html';
    return asset(new Request(u));
  }};
  const free=await registerAccount(env.DB,{role:'student',username:'new-art',displayName:'独立注册学员',password,gradeBand:'art'});
  const context=await browser.newContext({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,serviceWorkers:'block'});
  const page=await context.newPage(),issues=[],reads=[];
  page.setDefaultTimeout(12000);
  page.on('pageerror',e=>issues.push(e.message));
  await context.route('**/*',async route=>{
    const req=route.request(),url=new URL(req.url());
    if(!['art.mrxu.uk','mrxu.uk'].includes(url.hostname)) return route.abort();
    try {
      const incoming=new Request(url,{method:req.method(),headers:await req.allHeaders(),body:req.postDataBuffer()});
      const p=url.pathname;
      const relevant=/^\/api\/(?:art\/guest-trial|auth\/session|v1\/art-(?:100d|120d|study-cycle)|student\/senior-math-jingjiang)/.test(p);
      const res=relevant || req.isNavigationRequest()?await worker.fetch(incoming,env,{}):p.startsWith('/api/')?Response.json({ok:true}):asset(incoming);
      if (relevant) {
        reads.push(p+' '+res.status);
        if(res.status>=400)issues.push(p+' '+res.status+' '+(await res.clone().text()).slice(0,130));
      }
      await route.fulfill({status:res.status,headers:Object.fromEntries(res.headers),body:Buffer.from(await res.arrayBuffer())});
    } catch(e){issues.push(e.message);await route.abort();}
  });
  try {
    await page.goto('https://art.mrxu.uk/');
    await page.locator('#begin-trial').waitFor();
    assert.equal(sql.prepare('SELECT count(*) n FROM guest_trial_sessions').get().n,0);
    await context.addCookies([{name:'mrxu_session',value:free.token,domain:'.mrxu.uk',path:'/',httpOnly:true,secure:true}]);
    await page.goto('https://mrxu.uk/student');
    await page.locator('[data-today-step="read"]').first().waitFor();
    assert.equal(await page.locator('[data-today-tool="art-weekly"]').count(),0);
    await page.locator('[data-today-step="read"]').first().click();
    await page.locator('#begin-trial').waitFor();
    assert.equal(sql.prepare('SELECT count(*) n FROM guest_trial_sessions').get().n,0);
    await page.locator('#begin-trial').click();
    await page.locator('#trial-learning').waitFor();
    await page.locator('dialog.art100d-dialog[open] [data-short="starter"]').first().click();
    const quiz=page.locator('dialog.art-quiz-dialog[open]');
    await quiz.locator('[data-blank]').first().waitFor();
    assert.equal(await quiz.locator('[data-blank]').count(),3);
    for(const field of await quiz.locator('[data-blank]').all()) await field.fill('青山');
    await quiz.getByRole('button',{name:'提交答卷并查看对错'}).click();
    await page.getByRole('button',{name:'确认交卷',exact:true}).click();
    await quiz.getByText(/分段短练/).waitFor();
    await quiz.getByRole('button',{name:'返回今日任务'}).click();
    await page.locator('dialog.art100d-dialog[open]').getByRole('button',{name:'关闭',exact:true}).click();
    await page.getByRole('button',{name:/每周所学检测/}).click();
    const weekly=page.getByRole('dialog',{name:'每周所学检测'});
    await weekly.getByRole('group',{name:'数学'}).getByRole('button',{name:'本周随练'}).waitFor();
    assert.ok(reads.includes('/api/art/guest-trial/course/v1/art-weekly/calendar 200'));
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_weekly_exams').get().n,0);
    await weekly.getByRole('button',{name:'关闭',exact:true}).click();
    await page.locator('[data-today-step=review]').click();
    await page.locator('dialog[open] h2').filter({hasText:'复盘'}).first().waitFor();
    await page.keyboard.press('Escape');
    await page.locator('[data-today-step=practice]').first().click();
    await page.locator('dialog.art120d-dialog[open]').waitFor();
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM art_quiz_attempts').get().n,0);
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM guest_course_art_quiz_attempts').get().n,1);
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM guest_trial_claims').get().n,1);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
    assert.deepEqual(issues,[]);
    console.log('PASS',width,'independent free account, deliberate timer, linked short practice and review, isolated attempts');
  } catch (e) {
    console.error(issues,reads.slice(-14), (await page.locator('body').innerText()).slice(0,390));
    throw e;
  } finally {await context.close();close();}
}

(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{for(const width of [390,1440]) await verify(browser,width);}finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
