// Two independent browser contexts and one disposable Worker. Simulated vision is local.
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const {fixture,asset,origin}=require('./core-workspace-browser.cjs');
const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {join}=require('node:path');
const junior='https://junior.mrxu.uk';
const upload='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/5ZkAAAAASUVORK5CYII=';
const base='/api/public/enrollment/';
const phone='13800000000';
const secret=()=>crypto.randomUUID()+crypto.randomUUID();
async function sample(){
  const f=await fixture();
  const {sql,env}=f;
  for(const file of ['20261211_art_referrals','20261211_free_signup_origin']){
    sql.exec(require('node:fs').readFileSync(join(__dirname,'../migrations/'+file+'.sql'),'utf8'));
  }
  const stmt=sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
    options_json,answer_text,analysis_text,text_hash,semantic_sig,source_file_name,review_status,paper_region,paper_year,is_variant)
    VALUES (?,'junior','math',?,?,'选择题',?,?,'A',?,?,?,'样题母题','approved','湖北省','2026',?)`);
  const node=sql.prepare("INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title) VALUES (?,'junior','math','数学',3,?)");
  const labels=['一元一次方程','整式加减','数的乘方','和的平方','有理数比较'];
  const stems=[x=>'解方程 x+2='+(x+2)+'，求 x 的值。',x=>'计算 2x−x，当 x='+x+' 时值为多少？',
    x=>'计算 1 的 '+x+' 次方再加 '+(x-1)+' 的结果。',x=>'已知 a+b='+Math.sqrt(x*x)+'，求其平方的正平方根。',
    x=>'有理数 '+x+' 和 −'+x+' 中，较大的是哪个数？'];
  for (const [i,label] of labels.entries()){
    const nid='junior_node_'+i;node.run(nid,label);
    for(let j=0;j<7;j++){
      const x=10*i+5+j,id='school_'+i+'_'+j;
      stmt.run(id,nid,i<3?'基础':'中等',stems[i](x),JSON.stringify([x,x+1,x-1,-x].map(String)),
        '按题意逐步求值，所得结果为 '+x+'，选 A。',id,id,Number(j>0));
    }
  }
  let calls=0;
  const db=env.DB;
  env.DB={...db,prepare(source){
    const s=db.prepare(source);
    return !/\?\d/.test(source)?s:{...s,bind:(...values)=>s.bind(Object.fromEntries(values.map((v,i)=>['?'+(i+1),v])))};
  }};
  Object.assign(env,{QBANK_PROOF_SECRET:secret(),ENROLLMENT_RATE_LIMIT_SECRET:secret(),VISION_PHOTO_SECRET:secret(),
    TRIAL_QUOTA_SECRET:secret(),PAPER_AI_ENABLED:'true',AI_ROUTING_MODE:'cloudflare_only',
    ASSETS:{fetch:r=>asset(new URL(r.url).pathname==='/public/enrollment/'?new Request(origin+'/public/enrollment/index.html'):r)},
    AI:{async run(){
      calls++;
      return {response:{items:[{questionNumber:'8',stemText:stems[0](5),studentAnswer:'6',maxScore:3,earnedScore:0,
        scoreSource:'teacher',gradingStatus:'incorrect',needsReview:false,confidence:.99,lossReasons:['没有等式两边同减。']}],
        isExam:true,detectedStage:'junior',detectedSubjectKey:'math',scopeConfidence:.98},usage:{prompt_tokens:10,completion_tokens:10}};
    }}
  });
  return {...f,calls:()=>calls};
}

async function run(browser,width){
  const {default:worker}=await import('../paper-worker.mjs');
  const f=await sample(),{env,sql}=f;
  const pages=[],events=[],errors=[],packets=[];
  const password='Tt3'+secret().slice(0,16);
  const fine=async(page,phase)=>{
    const value=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,
      (document.querySelector('#v2TopNavRoot header,.diagnosis-return:not([hidden])')||document.querySelector('.site-header'))?.offsetHeight]);
    assert.deepEqual(value,[0,56],phase+': '+value);
    if(process.env.PRACTICE_PROOF){
      mkdirSync(process.env.PRACTICE_PROOF,{recursive:true});
      await page.screenshot({path:join(process.env.PRACTICE_PROOF,width+'-'+phase+'.png'),animations:'disabled',timeout:45000});
    }
  };
  async function device(){
    const page=await browser.newPage({viewport:{width,height:width===390?844:900},isMobile:width===390,hasTouch:width===390,
      timezoneId:'Asia/Shanghai',serviceWorkers:'block'});
    page.setDefaultTimeout(30000);pages.push(page);
    page.on('pageerror',e=>errors.push(e.message));
    await page.context().route('**/*',async route=>{
      const r=route.request(),url=new URL(r.url()),path=url.pathname;
      if(![junior,origin].includes(url.origin))return route.abort();
      try{
        const req=new Request(url,{method:r.method(),headers:{...await r.allHeaders(),'CF-Connecting-IP':'203.0.113.45'},body:r.postDataBuffer()});
        const real=r.isNavigationRequest()||/^\/api\/(?:public\/enrollment\/|auth\/|v1\/(?:bootstrap|membership|cloud\/student))/.test(path);
        const res=real?await worker.fetch(req,env):path.startsWith('/api/')?Response.json({ok:true,items:[],files:[],documents:[],sessions:[]}):asset(req);
        if(real)events.push([path,res.status]);
        if(real&&res.status>=400&&!(path===base+'diagnose'&&res.status===403)){
          errors.push([path,res.status,(await res.clone().json().catch(()=>({}))).code]);
        }
        if(res.ok&&/quick-(start|submit|practice|verify)$/.test(path))packets.push(await res.clone().json());
        const headers=Object.fromEntries(res.headers);
        if(res.headers.getSetCookie().length>1)headers['set-cookie']=res.headers.getSetCookie().join('\n');
        if(headers.location)headers.location=new URL(headers.location,url).href;
        await route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
      }catch(error){errors.push([path,error.message]);await route.abort();}
    });
    return page;
  }
  const quiz=p=>p.locator('#quick-assessment-dialog');
  const answer=async(page,index=0)=>{
    const dialog=quiz(page);
    await dialog.getByRole('radio').nth(index).check();
    await dialog.locator('[data-quick-advance]').click();
  };
  const cycle=()=>sql.prepare('SELECT * FROM student_first_practice').get();
  const tomorrow=n=>sql.prepare(`UPDATE student_first_practice SET answers_json=json_set(answers_json,'$[0].date',date('now','+8 hours',?))`).run('-'+n+' day');
  try{
    const a=await device();
    await a.goto(junior+'/');
    await a.locator('#try-sample').click();
    await a.locator('#diagnosis-results').waitFor();
    assert.ok(events.find(([p,s])=>p===base+'sample'&&s===200));
    assert.equal(f.calls(),0);
    await a.locator('[data-open-quick-assessment]').first().click();
    const q=quiz(a);
    await q.locator('[name=subjectKey]').selectOption('math');
    await q.getByRole('button',{name:'开始答题'}).click();
    for(let i=0;i<5;i++)await answer(a,i===0?1:0);
    await q.locator('[data-quick-practice]').waitFor();
    await fine(a,'screen');
    assert.equal(packets[0].questions.length,5);
    assert.equal(packets[1].report.correctCount,4);
    const topic=packets[1].report.recommended.topic;
    await q.locator('[data-quick-practice]').click();
    await answer(a);
    await q.getByText(/自动核验 · 回答正确/).waitFor();
    assert.equal(cycle().topic,topic);
    assert.equal(cycle().student_id,null);
    assert.equal(packets[2].questions[0].answer,undefined);
    assert.equal(packets[3].practice.steps,1);
    await fine(a,'practice');
    // Same cookies, same subject, same device. Only the first personal paper calls vision.
    const submit=id=>a.evaluate(async({id,img})=>{
      const r=await fetch('/api/public/enrollment/diagnose',{method:'POST',headers:{'Content-Type':'application/json'},
        body:JSON.stringify({subjectKey:'math',deviceFingerprint:'test-school-device',requestId:id,images:[img]})});
      const result=await r.json();
      return [r.status,result.diagId||result.code,result.module];
    },{id,img:upload});
    const id=crypto.randomUUID();
    const first=await submit(id);
    assert.equal(first[0],200,JSON.stringify(first));assert.ok(first[1]);
    assert.deepEqual(await submit(id),first);
    assert.deepEqual(await submit(crypto.randomUUID()),[403,'TRIAL_EXHAUSTED','exam_diagnose']);
    assert.equal(f.calls(),1);
    await q.getByRole('link',{name:'免费注册，换设备续学'}).click();
    const signup=a.locator('#accountRegisterForm');
    await signup.locator('[name=gradeLabel]').selectOption('初三');
    await signup.locator('[name=displayName]').fill('初三首练同学');
    await signup.locator('[name=phone]').fill(phone);
    await signup.locator('[name=password]').fill(password);
    const validity=await signup.evaluate(form=>[...form.elements].filter(f=>!f.validity.valid).map(f=>[f.name,f.validationMessage]));
    assert.deepEqual(validity,[]);
    const submitted=a.waitForResponse(res=>new URL(res.url()).pathname==='/api/auth/register',{timeout:8000});
    await signup.locator('button[type=submit]').click();
    assert.ok((await submitted).ok());
    await a.waitForURL(u=>u.pathname==='/student');
    await a.locator('[data-practice-bind]').click();
    await a.locator('[data-practice-bind]').waitFor({state:'detached'});
    assert.ok(cycle().student_id);
    const owner=cycle().student_id;
    assert.equal(sql.prepare('SELECT student_id FROM users WHERE phone=?').get(phone).student_id,owner);
    assert.equal(sql.prepare('SELECT origin_ref FROM users WHERE student_id=?').get(owner).origin_ref,'junior.mrxu.uk');
    await fine(a,'saved');
    const b=await device();
    assert.equal((await b.context().cookies()).length,0);
    await b.goto(origin+'/login?role=student');
    const login=b.locator('#accountLoginForm');
    await login.locator('[name=identifier]').fill(phone);
    await login.locator('[name=password]').fill(password);
    await login.locator('button[type=submit]').click();
    const card=b.locator('[data-first-practice]');
    await card.getByText(/进度 1\/3/).waitFor();
    assert.ok((await card.innerText()).includes(topic));
    assert.equal(await card.locator('a').count(),0);
    const original=cycle().answers_json;
    const stamps=sql.prepare('SELECT COUNT(*) n FROM enrollment_quick_assessments');
    for(const [minutes,count] of [[5,1],[15,5]]){
      const priority=b.locator('[data-priority]');
      await priority.locator('[data-duration="'+minutes+'"]').click();
      await priority.getByText(minutes===5?/重做首练/:/回看摸底原卷/).first().waitFor();
      await priority.locator('[data-priority-start]').click();
      await quiz(b).getByText(/本次是重练/).waitFor();
      assert.equal(packets.at(-1).repeat,true);
      assert.equal(packets.at(-1).questions.length,count);
      const previous=minutes===5?packets[2]:packets[0];
      assert.deepEqual(packets.at(-1).questions.map(q=>q.id),previous.questions.map(q=>q.id));
      assert.ok(packets.at(-1).questions.every(q=>!Object.hasOwn(q,'answer')));
      for(let i=0;i<count;i++)await answer(b,i===0?1:0);
      await quiz(b).getByText(/重练仅供核对/).waitFor();
      assert.equal(cycle().answers_json,original);
      assert.equal(stamps.get().n,1);
      await quiz(b).getByRole('link',{name:'返回今日学习'}).click();
      await card.getByText(/进度 1\/3/).waitFor();
    }
    for (const [days,step] of [[1,2],[7,3]]) {
      tomorrow(days);
      await b.reload();
      await card.getByRole('link',{name:'继续练习'}).click();
      const quizPage=quiz(b);
      await quizPage.locator('[data-quick-progress]').filter({hasText:'第 1 / 2 题'}).waitFor();
      assert.doesNotMatch(await quizPage.locator('[data-quick-progress]').innerText(),/混合复测|陌生变式/);
      assert.equal(await quizPage.locator('h2').innerText(),days===1?'隔日陌生变式':'第七天混合复测');
      assert.equal(await b.locator('.diagnosis-return a').getAttribute('href'),'/student');
      assert.equal(await quizPage.locator('header').evaluate(e=>e.offsetHeight),56);
      const questions=packets.at(-1).questions;
      assert.equal(questions.length,2);
      const previous=new Set(packets.slice(0,-1).flatMap(p=>(p.questions||[]).map(q=>q.id)));
      assert.ok(questions.every(q=>!previous.has(q.id)&&!Object.hasOwn(q,'answer')));
      await fine(b,'day-'+days);
      await answer(b);await answer(b);
      await quizPage.getByRole('link',{name:'返回今日学习'}).waitFor();
      assert.equal(packets.at(-1).practice.steps,step);
      await quizPage.getByRole('link',{name:'返回今日学习'}).click();
      await card.getByText(new RegExp('进度 '+step+'/3')).waitFor();
      assert.equal(cycle().student_id,owner);
    }
    const {readEvidence}=await import('../src/mastery-evidence.mjs');
    const proof=await readEvidence(env.DB,owner);
    assert.equal(proof.events.filter(e=>e.kind==='screen').length,5);
    assert.equal(proof.stableCount,1);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'junior math sample → 4/5 → targeted first exercise → free upload, replay, second blocked before OCR → register and claim → new device login → D+1 two novel items → D+7 mixed → stable 1, bar 56 no overflow');
  }catch(error){
    for(const page of pages)console.log(new URL(page.url()).pathname,(await page.locator('dialog[open], [data-first-practice]').allInnerTexts()).join(' ').slice(-260));
    console.log(errors.slice(0,4),events.slice(-12));throw error;
  }finally{for(const page of pages)await page.close();f.close();}
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{for(const width of [390,1440])await run(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
