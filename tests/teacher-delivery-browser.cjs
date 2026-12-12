// One child, lesson and parent all the way through. No network traffic leaves Playwright.
const {chromium}=require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE||'playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const roleJourney=require('./helpers/role-journey.cjs');

async function fixture(){
  const {sampleFamily}=await import('./helpers/stage-growth.mjs');
  const f=await sampleFamily();
  const {sql,env,studentId,nodes:[{nodeId,title:nodeTitle}]}=f;
  const objects=new Map();
  env.VISION_PHOTO_SECRET=crypto.randomUUID();
  env.DOWNLOADS_BUCKET={
    put:async (key,bytes)=>objects.set(key,bytes),
    delete:async key=>objects.delete(key),
    get:async key=>objects.has(key)?{arrayBuffer:async()=>new Response(objects.get(key)).arrayBuffer()}:null
  };
  const lessonId='delivery_test',ids=['probe_original','probe_left','probe_right'];
  for (const [i,id] of ids.entries()){
    sql.prepare(`INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,
      answer_text,analysis_text,text_hash,semantic_sig,review_status,is_variant)
      VALUES (?,'senior','math',?,'基础','填空题',?,?,?, ?,?,'approved',?)`)
      .run(id,nodeId,'集合的最大元素是什么？{2,4,'+(7+i)+'}',String(7+i),'讲评专用记号第'+i+'项',id,id,Number(i>0));
  }
  const data={nodeIds:[nodeId],topics:[{nodeId,nodeTitle,acceptanceQuestionIds:ids.slice(1)}],
    phaseBindings:{mother:{questionIds:ids.slice(0,1)},acceptance:{questionIds:ids.slice(1)}}};
  sql.prepare(`INSERT INTO user_lesson_plans(lesson_id,user_id,plan_id,group_id,stage,subject,lesson_number,lesson_date,lesson_json)
    VALUES (?,?,'growth-plan','g','senior','math',9,date('now','+8 hours','-1 day'),?)`)
    .run(lessonId,studentId,JSON.stringify(data));
  sql.prepare(`INSERT INTO lesson_reservations(id,source,student_id,teacher_id,lesson_id,subject,lesson_date,start_minute,end_minute)
    SELECT 'slot_'||l.lesson_id,'score',l.user_id,a.teacher_id,l.lesson_id,l.subject,l.lesson_date,510,630
    FROM user_lesson_plans l JOIN lesson_active_assignments a ON a.student_id=l.user_id AND a.subject=l.subject
    WHERE l.user_id=? AND l.lesson_id=?`).run(studentId,lessonId);
  return {...f,objects,lessonId};
}

async function journey(browser,width){
  const f=await fixture();
  const {teacher,student,parent,sql,call,accepted,studentId,lessonId,objects}=f;
  const files=async()=> (await accepted(call('/api/v1/student-file-archives?'+
    new URLSearchParams({studentId,category:'lesson_handout',subject:'math'}),student))).files;
  const waiting=()=>sql.prepare('SELECT * FROM teacher_lesson_practice_queue WHERE student_id=? AND completed_at IS NULL').all(studentId);
  await roleJourney(browser,width,f,process.env.DELIVERY_PROOF,async({pageFor,check,errors,events})=>{
    const staff=await pageFor(teacher,'teacher');
    await staff.locator('[data-teacher-student]').selectOption(studentId);
    await staff.locator('[data-teacher-action=lesson][data-lesson='+lessonId+']').first().click();
    const panel=staff.locator('[data-teacher-handout]');
    await panel.locator('[data-delivery]').waitFor();
    const tool=action=>panel.locator('[data-teacher-action='+action+']');
    async function download(action){
      const [file]=await Promise.all([staff.waitForEvent('download'),tool(action).click()]);
      assert.match(file.suggestedFilename(),/\.docx$/);
      const bytes=fs.readFileSync(await file.path());
      assert.equal(bytes.subarray(0,2).toString(),'PK');return bytes.toString();
    }
    assert.match(await download('word'),/讲评专用记号第1项/);
    assert.equal(objects.size,0);assert.deepEqual(await files(),[]);
    assert.doesNotMatch(JSON.stringify(await accepted(call('/api/workbench/notices',student))),/新讲义已归档/);
    const printable=await download('worksheet');
    assert.match(printable,/集合的最大元素/);
    assert.doesNotMatch(printable,/讲评专用记号|参考答案/);
    assert.ok(await tool('dispatch').isDisabled());
    await panel.locator('[data-recipient]').check();
    await tool('dispatch').click();
    await staff.getByRole('dialog').getByRole('button',{name:'确认派发',exact:true}).click();
    await panel.getByText(/学生版已派发至/).waitFor();
    assert.equal((await files()).length,1);
    await panel.locator('[data-release-time]').fill(new Date(Date.now()+32*3600000).toISOString().slice(0,16));
    await tool('release').click();
    await staff.getByRole('button',{name:'确认时间',exact:true}).click();
    await panel.getByText(/验收答案将在北京时间/).waitFor();
    assert.equal(objects.size,2);assert.equal((await files()).length,1);
    const answer=sql.prepare('SELECT answer_id FROM lesson_material_deliveries WHERE lesson_id=?').get(lessonId).answer_id;
    for(const cookie of [student,parent])assert.equal((await call('/api/v1/student-file-archives/'+answer+'/download',cookie)).status,404);
    await check(staff,'[data-delivery]','dispatch');
    const comment='能辨别集合元素，明天独立复测。';
    const closure=panel.locator('[data-teacher-close-lights]');
    await closure.locator('[name=comment]').fill(comment);
    await panel.locator('details.teacher-subject>summary').first().click();
    const grade=panel.locator('[data-teacher-grade]');
    const mark=async(a,b)=>{
      await grade.locator('[data-question]').first().fill(String(a));
      await grade.locator('[data-question]').last().fill(String(b));
    };
    await mark(80,90);
    await grade.locator('button[type=submit]').click();
    await closure.locator('[data-light=yellow]').waitFor();
    assert.equal(await closure.locator('[name=comment]').inputValue(),comment);
    assert.equal(waiting().length,1);
    // Manual selection returns to the same yellow without duplicating the queue.
    const lamp=closure.locator('[data-close-node]');
    for(let i=0;i<3;i++)await lamp.click();
    assert.equal(await lamp.getAttribute('data-light'),'yellow');
    await check(staff,'[data-teacher-close-lights]','yellow');
    await closure.locator('button[type=submit]').click();
    await staff.getByRole('button',{name:'结课并发送反馈',exact:true}).click();
    await panel.getByText('已结课并同步家长',{exact:true}).waitFor();
    assert.equal(waiting().length,1);
    const before=await f.report();
    const schedule=(await accepted(call('/api/teacher/roster',teacher))).schedule;
    if(schedule.planned)assert.match(await staff.locator('.teacher-agenda').innerText(),
      new RegExp('完成 '+schedule.done+'/'+schedule.planned+' 节计划 · 已约待上 '+schedule.booked+' 节'));
    assert.equal(before.weeklyGains.yellowCount,1);
    assert.equal(before.evidence.events.find(e=>e.denominator===200).numerator,170);
    await mark(90,100);
    await grade.locator('[name=reason]').fill('逐行复查集合题步骤分');
    await grade.locator('button[type=submit]').click();
    await staff.getByRole('button',{name:'继续确认',exact:true}).click();
    await staff.getByRole('button',{name:'确认更正',exact:true}).click();
    await panel.getByText(/已记录 95%/).waitFor();
    const after=await f.report();
    assert.equal(after.weeklyGains.greenCount,1);
    assert.equal(after.weeklyGains.yellowCount,0);
    assert.notEqual(before.tokens.weekly,after.tokens.weekly);
    assert.equal(waiting().length,0);
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM lesson_grade_corrections').get().n,1);
    const audit=sql.prepare('SELECT * FROM lesson_grade_corrections').get();
    assert.deepEqual(JSON.parse(audit.before_json).nodes[0].questions.map(q=>q.score),[80,90]);
    assert.deepEqual(JSON.parse(audit.after_json).nodes[0].questions.map(q=>q.score),[90,100]);
    assert.equal(audit.reason,'逐行复查集合题步骤分');
    assert.equal((await files()).length,1);
    const family=await pageFor(parent,'parent?sign=weekly&studentId='+studentId);
    const sign=family.locator('[data-parent-sign=weekly]');
    await sign.locator('input').check();
    await sign.locator('button').click();
    await family.locator('[data-parent-receipt=weekly]').waitFor();
    await check(family,'[data-parent-receipt=weekly]','receipt');
    assert.equal(sql.prepare("SELECT COUNT(*) n FROM parent_report_signatures WHERE student_id=? AND kind='weekly'").get(studentId).n,1);
    assert.equal(events.filter(e=>e[0]==='POST'&&e[1]==='/api/teacher/acceptance').length,2);
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'teacher DOCX 0 notices/files → 1 worksheet → key sealed → 170/200 yellow + 1 practice → closure → audited 190/200 → updated family receipt, bar 56 no overflow');
  });
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try{for(const width of [390,1440])await journey(browser,width);}
  finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
