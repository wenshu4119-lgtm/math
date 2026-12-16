// The browser only sees the in-process Worker and two disposable SQLite databases.
const assert = require('node:assert/strict');
const { readFileSync, existsSync } = require('node:fs');
const { resolve, extname } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const { d1, loadQuestions, png } = require('./helpers/senior-math-d1.cjs');

const base = resolve(__dirname, '..');
const origin = 'https://mrxu.uk';
const read = file => readFileSync(resolve(base, file));
const password = crypto.randomUUID();

function asset(request) {
  const path = new URL(request.url).pathname;
  const file = { '/frontend/workspace-packs/':'frontend/workspace-packs/index.html', '/public/site-home':'public/site-home.html', '/public/parent-learning':'public/parent-learning.html',
    '/':'index.html','/qbank':'index.html','/knowledge':'index.html','/deeptutor':'index.html' }[path] || path.slice(1);
  const type = { '.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.mjs':'text/javascript',
    '.svg':'image/svg+xml','.png':'image/png','.woff2':'font/woff2','.json':'application/json' }[extname(file)];
  if (!type || file.includes('..') || !existsSync(resolve(base,file))) return new Response(null,{status:404});
  return new Response(read(file),{headers:{'Content-Type':type}});
}

async function fixture() {
  const { registerAccount, createActivationCodes, writeUnifiedAccount } = await import('../unified-account-store.mjs');
  const { getPublicCatalogPayload } = await import('../manual-catalog.mjs');
  const sql = new DatabaseSync(':memory:');
  const handouts = new DatabaseSync(':memory:');
  const db = d1(sql,['schema.sql', ...['20261204_four_role_accounts','20261216_unified_accounts','20261210_art_100d_universal',
    '20261210_art_120d_foundation','20261210_art_closed_quiz','20270104_art_study_progress','20261210_art_recitation_review','20261210_art_parent_reports',
    '20261227_art_gaokao_weekly','20261214_exam_photo_diagnoses','20261220_student_file_archives',
    '20261220_teacher_lesson_notice_reads','20261208_teacher_classroom','20261221_teacher_lesson_closure',
    '20261222_student_blind_practice','20261220_enrollment_operations','20261221_enrollment_quick_assessment',
    '20261230_admin_student_settings','20261231_admin_student_access_expiry','20261216_workspace_preferences'].map(name => 'migrations/'+name+'.sql')]);
  const source = read('paper-worker.mjs').toString();
  for (const table of ['art_node_light_table','art_wrong_book']) sql.exec(source.match(new RegExp('CREATE TABLE IF NOT EXISTS '+table+' .*?(?='+'\\x60)'))[0]);
  const env = { DB: {
    prepare(source) {
      const bind = (...args) => {
        const raw = db.prepare(source).bind(...args);
        return { ...raw, raw, run:async () => raw.run() };
      };
      return { ...bind(), bind };
    },
    batch: rows => db.batch(rows.map(row => row.raw))
  }, RBAC_STRICT_ACCOUNTS:'true', PARENT_REPORT_LINK_SECRET: crypto.randomUUID(), ASSETS: { fetch: asset },
    SENIOR_MATH_HANDOUT_DB: d1(handouts,['migrations/20270101_senior_math_handouts.sql','migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']),
    SENIOR_MATH_HANDOUT_ASSETS: { async get(key,{range}) { return { body:new Response(png).body, size:png.length*2, range }; } } };
  loadQuestions(handouts);
  const DB=env.DB;
  const admin = await registerAccount(DB,{role:'student', username:'e2e-admin',password,displayName:'教务验收'});
  sql.prepare("UPDATE users SET role='admin' WHERE id=?").run(admin.identity.accountId);
  const actor = { ...admin.identity, role:'admin' };
  await writeUnifiedAccount(DB,actor,{role:'teacher',username:'e2e-teacher',password,displayName:'授课验收',subjectKeys:['math']});
  const issued = await createActivationCodes(DB,actor,{planName:'本地周卡',durationDays:7});
  const parent = await registerAccount(DB,{role:'parent',username:'e2e-parent',password,displayName:'验收家长',childDisplayName:'学员甲'});
  const child = await registerAccount(DB,{role:'student',username:'e2e-student',password,displayName:'学员乙',gradeBand:'senior'});
  const id = getPublicCatalogPayload().senior.math.chapters[0].items[0].nodeId;
  sql.prepare("INSERT INTO user_qbank_node_progress (user_id,node_id,stage,subject,attempts,correct,wrong,mastery_accuracy,light,last_attempt_at) VALUES (?,?,'senior','math',1,1,0,100,'green',?)")
    .run(child.studentId,id,new Date().toISOString());
  return { env, sql, parent, child, code:issued.codes[0], close(){ sql.close(); handouts.close(); } };
}

async function run(browser,width) {
  const { default: worker } = await import('../paper-worker.mjs');
  const { env, sql, parent, child, code, close } = await fixture();
  const phone = width === 390;
  const page = await browser.newPage({serviceWorkers:'block',viewport:{width,height:phone ? 844 : 900},isMobile:phone,hasTouch:phone});
  const errors = [];
  page.on('pageerror',error=>{ errors.push(error.message); console.error(error.message); });
  page.setDefaultTimeout(30000);
  page.setDefaultNavigationTimeout(30000);
  await page.context().route('**/*',async route => {
    const incoming=route.request();
    const url=new URL(incoming.url());
    if (url.origin!==origin) return route.abort();
    const path=url.pathname;
    try {
      const req=new Request(url,{method:incoming.method(),headers:await incoming.allHeaders(),body:incoming.postDataBuffer()});
      // Background catalog/tasks and staff panels are outside this routing test.
      const api=/^\/api\/(?:auth\/|parent\/|student\/|workbench\/|membership\/|v1\/(?:membership|enrollment\/diagnoses|student-file-archives))/.test(path);
      const staffRead=['/api/v1/combat/admin/workbench','/api/teacher/roster','/api/admin/enrollment-funnel','/api/admin/enrollment'].includes(path);
      const res=api || staffRead || !path.startsWith('/api/') && incoming.isNavigationRequest()
        ? await worker.fetch(req,env) : path.startsWith('/api/') ? Response.json({ok:true}) : asset(req);
      if (res.status>=500){errors.push(path+' HTTP '+res.status);console.error(path,res.status,(await res.clone().text()).slice(0,180));}
      const headers=Object.fromEntries(res.headers);
      if (res.status >= 300 && res.status < 400) headers.location = new URL(headers.location,origin).href;
      await route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
    } catch (error) { errors.push(error.message); console.error(error); await route.abort(); }
  });
  const loc = selector => page.locator(selector);
  const goto = path => page.goto(origin+path);
  const layout = async (name,bar=false) => {
    const got = await page.evaluate(() => {
      const el = document.querySelector('#v2TopNavRoot .shell-global-header');
      return { overflow: document.documentElement.scrollWidth-innerWidth, bar: el?.offsetHeight, bg:el && getComputedStyle(el).backgroundColor };
    });
    if (got.overflow>0) console.log(await page.evaluate(()=>Array.from(document.querySelectorAll('body *')).filter(el=>el.getBoundingClientRect().right>innerWidth+1).slice(0,8).map(el=>el.tagName+'.'+el.className)));
    assert.ok(got.overflow<=0,name+' overflow '+got.overflow);
    if (bar) { assert.equal(got.bar,56,name); assert.equal(got.bg,'rgb(255, 255, 255)'); }
    console.log(width,name,'overflow',got.overflow,got.bar||'');
    if(process.env.WORKSPACE_AXE&&['student','review','resources','handouts','parent','teacher','admin','admin settings','admin lookup after reload'].includes(name)){
      if(!await page.evaluate(()=>!!window.axe))await page.evaluate(readFileSync(require.resolve('axe-core/axe.min.js'),'utf8'));
      const stats=await page.evaluate(async()=>{
        const result=await window.axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']},resultTypes:['violations','incomplete']});
        return {passed:result.passes.length,unresolved:result.incomplete.map(x=>[x.id,x.nodes.length]),
          violations:result.violations.map(v=>({id:v.id,impact:v.impact,n:v.nodes.length,
            nodes:v.nodes.slice(0,20).map(row=>[row.target.join(' '),String(row.failureSummary||'').slice(0,255)])}))};
      });
      require('node:fs').writeFileSync(resolve(process.env.WORKSPACE_AXE,width+'-'+name+'.json'),JSON.stringify({name,width,stats},null,2));
      if(stats.violations.length)errors.push([name,stats.violations.map(v=>v.id)]);
    }
    if(process.env.WORKSPACE_SCREENSHOTS) await page.screenshot({
      path:resolve(process.env.WORKSPACE_SCREENSHOTS,width+'-'+name+'.png'),animations:'disabled'
    });
  };
  const login=async role=>{
    const form=loc('#accountLoginForm');
    await form.locator('[name=identifier]').fill('e2e-'+role);
    await form.locator('[name=password]').fill(password);
    await form.locator('button[type=submit]').click();
    await page.waitForURL(url=>url.pathname==='/'+role);
    await loc('#v2TopNavRoot .shell-global-header').waitFor();
  };
  const choose=async label=>{
    const original=await page.evaluate(()=>performance.timeOrigin);
    if (phone) await loc('[data-student-menu]').click();
    await loc('#studentSections').getByText(label,{exact:true}).click();
    await loc('#studentSections [aria-current=page]').filter({hasText:label}).waitFor({state:'attached'});
    assert.equal(await page.evaluate(()=>performance.timeOrigin),original,label+' should stay in the same document');
  };
  const skeletonOfHome=()=>loc('main').evaluate(el=>{
    const copy=el.cloneNode(true);
    for(const link of copy.querySelectorAll('a[href]')) {
      const url=new URL(link.href);
      url.searchParams.delete('ref');
      link.href=url.href;
    }
    for(const button of copy.querySelectorAll('[data-home-start],[data-home-trial]')) {
      button.removeAttribute('href');
      button.removeAttribute('title');
      button.textContent='';
    }
    return copy.innerHTML;
  });
  try {
    await goto('/');
    const skeleton=await skeletonOfHome();
    assert.equal(await loc('[data-home-start]').innerText(),'免费做 5 题，约 3 分钟');
    assert.equal(await loc('[data-home-trial]').innerText(),'拍卷诊断');
    for(const id of ['test','practice','review']) {
      await loc('[data-home-next]').click();
      assert.equal(await loc('#'+id).isChecked(),true);
    }
    assert.match(await loc('[data-home-next]').innerText(),/免费做 5 题/);
    assert.match(await loc('[data-home-start]').getAttribute('href'),/quick=1/);
    await loc('label:has(#plan)').click();
    const graph = loc('[data-plot-open]');
    await graph.focus();
    await page.keyboard.press('Enter');
    await loc('#plot-reader[open]').waitFor();
    assert.equal(await loc('#plot-reader .plot').count(),1);
    assert.equal(await loc('#squares').count(),1);
    assert.ok(await page.evaluate(() => [...document.querySelectorAll('.plot text, .formula, .plot-values dd')].every(node =>
      getComputedStyle(node).fontVariantNumeric.includes('tabular-nums'))));
    await page.keyboard.press('Escape');
    await loc('#plot-reader').waitFor({state:'hidden'});
    assert.ok(await graph.evaluate(el=>el===document.activeElement));
    assert.ok(await loc('#plan').isChecked());
    await layout('guest');
    await page.context().addCookies([{name:'mrxu_session',value:'expired',domain:phone?'mrxu.uk':'.mrxu.uk',path:'/',httpOnly:true,secure:true}]);
    await goto('/?utm_source=local&legacy=1');
    assert.equal(await skeletonOfHome(),skeleton);
    assert.equal(await loc('.home-role').count(),0);
    await layout('stale-cookie');
    await loc('.accounts a[href="/login"]').click();
    assert.equal(await loc('html').getAttribute('data-workspace-packs'),'1');
    await login('student');
    await loc('.student-today-grid').waitFor();
    const lessonLabel = loc('.student-handout-heading .student-lesson-subtitle');
    assert.ok(await lessonLabel.isVisible());
    assert.equal(await lessonLabel.innerText(), '高中数学 · 183讲');
    assert.ok(await loc('.student-handout-subtitle').isVisible());
    assert.equal(await loc('.student-handout-subtitle').textContent(),'高中数学 · 366份精讲');
    assert.equal(await loc('.student-handout-subtitle').getAttribute('title'),'高中数学 · 366份精讲（含教师版和学生版）');
    assert.equal(await loc('.shell-account-name').innerText(),'学员乙');
    assert.equal(await loc('#v2SignOutBtn').innerText(),'退出登录');
    assert.deepEqual(await loc('#studentSections a').allTextContents(),['今日学习','学习资料','错题复盘','学习报告']);
    await layout('student',true);
    for(const color of ['green','yellow','red','gray']) {
      const button=loc('[data-light-filter='+color+']');
      await button.click();
      await loc('#studentLightResults').waitFor();
      assert.equal(await button.getAttribute('aria-expanded'),'true');
    }
    await goto('/?ref=campaign');
    assert.equal(await skeletonOfHome(),skeleton);
    assert.equal(await loc('.home-role').innerText(),'学生端');
    assert.equal(await loc('[data-home-start]').innerText(),'继续今日学习');
    assert.equal(await loc('[data-home-start]').getAttribute('href'),'/student');
    assert.equal(await loc('.accounts .primary').innerText(),'进入我的工作台');
    await layout('signed-in');
    await loc('.accounts .primary').click();
    await loc('[data-student-bind-code]').click();
    await loc('.family-bind-dialog').getByText(child.bindCode,{exact:true}).waitFor();
    await loc('.family-bind-dialog .account-dismiss').click();
    await loc('[data-student-records]').click();
    await loc('#studentRecords [data-student-notices]').waitFor({state:'attached'});
    await loc('#studentRecords [data-workbench-archive] summary').click();
    await loc('#studentRecords [data-student-diagnoses] h2').waitFor({state:'attached'});
    await layout('archives',true);
    await choose('学习资料');
    await loc('[data-resource=handouts]').click();
    await loc('dialog[data-handouts]').waitFor();
    await layout('handouts',true);
    await loc('[data-handout-close]').click();
    await page.waitForURL(origin+'/student?view=resources');
    await loc('[data-learning-hub=resources]').waitFor();
    assert.match(await loc('[data-learning-hub]').innerText(),/三分钟快测/);
    await layout('resources',true);
    const titleWidths=await loc('.study-source strong').evaluateAll(nodes=>nodes.map(e=>({w:e.parentElement.getBoundingClientRect().width,h:e.offsetHeight})));
    assert.ok(titleWidths.length>=6&&titleWidths.every(e=>e.w>155&&e.h<58),JSON.stringify(titleWidths));

    await choose('错题复盘');
    await loc('[data-review-hub]').waitFor();
    await layout('review',true);
    // Complete a slow catalog request only after the student has left the bank.
    const catalogRequest = Promise.withResolvers();
    await page.route('**/api/qbank/catalog?*', route=>catalogRequest.resolve(route), {times:1});
    for (const [title,mod] of [['知识库','knowledge'],['题库','qbank'],['学习报告','dashboard'],['今日学习','dashboard']]) {
      if(['knowledge','qbank'].includes(mod)){
        await choose('学习资料');
        await loc('[data-resource='+mod+']').click();
        assert.equal(new URL(page.url()).pathname,'/'+mod);
      } else await choose(title);
      await loc('#v2ModuleRoot[data-active-module='+mod+']').waitFor();
      if (title==='学习报告') {
        await loc('[data-student-reports]').waitFor();
        const done=page.waitForResponse(response=>new URL(response.url()).pathname==='/api/qbank/questions');
        await (await catalogRequest.promise).fulfill({json:{ok:true}});
        await (await done).finished();
        await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
        assert.equal(await loc('[data-student-reports]').isVisible(),true,'a late bank response must not overwrite the report');
      }
      if (title==='今日学习') await loc('.student-today-grid').waitFor();
      await layout(title,true);
    }
    await page.goBack();
    await loc('[data-student-reports]').waitFor();
    await page.goForward();
    await loc('.student-today-grid').waitFor();
    await choose('学习资料');
    await loc('[data-resource=handouts]').click();
    await loc('dialog[data-handouts]').waitFor();
    await choose('今日学习');
    await loc('dialog[data-handouts]').waitFor({state:'hidden'});
    await loc('.student-today-grid').waitFor();
    await loc('#v2SignOutBtn').click();
    await loc('.accounts a[href="/login"]').waitFor();
    await goto('/parent?code='+child.bindCode);
    await loc('.report-tabs').waitFor();
    const loginLink=await page.getByRole('link',{name:/登录家长账号/}).getAttribute('href');
    assert.equal(new URL(loginLink,origin).searchParams.get('code'),child.bindCode);
    await layout('compact');
    // The browser may follow a fulfilled redirect outside Playwright routing.
    // Resolve only this real Worker redirect locally, then navigate from scratch.
    const initial=new URL('/parent?redeem=1&code='+child.bindCode,origin);
    const response=await worker.fetch(new Request(initial),env);
    assert.equal(response.status,302);
    const link=new URL(response.headers.get('location'),origin);
    assert.equal(link.origin,origin);
    assert.equal(link.pathname,'/login');
    assert.equal(link.searchParams.get('role'),'parent');
    assert.equal(link.searchParams.get('code'),child.bindCode);
    assert.equal(link.searchParams.get('redeem'),'1');
    await goto(link.pathname+link.search+link.hash);
    await login('parent');
    assert.equal(await loc('input[name=bindCode]').inputValue(),child.bindCode);
    assert.equal(sql.prepare('SELECT COUNT(*) n FROM parent_student_links').get().n,1);
    await loc('dialog[aria-labelledby=parentBindTitle] button[type=submit]').click();
    await loc('[data-membership-form] select[name=studentId]:enabled').waitFor();
    assert.equal(await loc('[data-membership-form] select[name=studentId]').inputValue(),child.studentId);
    await layout('redeem',true);
    await loc('[data-membership-form] [name=code]').fill(code);
    const activated = page.waitForResponse(r=>r.url().endsWith('/api/membership/activate'));
    await loc('[data-membership-form] button[type=submit]').click();
    assert.equal((await activated).status(),200);
    await loc('[data-membership-form]').waitFor({state:'hidden'});
    assert.equal(sql.prepare('SELECT used_by_student_id FROM activation_codes').get().used_by_student_id,child.identity.accountId);
    await goto('/parent?sign=weekly&studentId='+child.studentId);
    await loc('[data-parent-sign=weekly]').waitFor();
    assert.equal(await loc('[data-parent-student]').inputValue(),child.studentId);
    await layout('parent',true);
    const heading=await loc('[data-parent-confirmations] h2').boundingBox();
    assert.ok(heading.y>=55&&heading.y+heading.height<620,JSON.stringify(heading));

    await loc('[data-parent-sign=weekly] [name=confirmed]').check();
    await loc('[data-parent-sign=weekly] button[type=submit]').click();
    await loc('[data-parent-receipt=weekly]').waitFor();
    assert.equal(sql.prepare('SELECT student_id FROM parent_report_signatures').get().student_id,child.studentId);
    await loc('[data-parent-student]').selectOption(parent.studentId);
    await loc('[data-parent-refresh]:enabled').waitFor();
    assert.equal(await loc('[data-parent-receipt=weekly]').count(),0);
    await loc('[data-parent-study-back]').click();
    await loc('[data-study-action=weekly]').click();
    await layout('daily-weekly',true);
    await loc('[data-study-action=classic]').click();
    await goto('/parent?token=invalid');
    assert.equal(await loc('#v2AppShell, [data-parent-sign]').count(),0);
    assert.match(await page.title(),/家长学情战报/);
    for (const role of ['teacher','admin']) {
      await page.context().clearCookies();
      await goto('/login');
      await login(role);
      if(role==='admin'){
        await loc('.staff-summary time').waitFor();
        await loc('[data-enrollment-table] table').waitFor();
      }else await loc('[data-agenda]').waitFor();
      await layout(role,true);
      if(role==='admin'){
        await loc('#adminTodayTitle').waitFor();
        assert.equal(await loc('#adminTodayTitle').innerText(),'今日待办');
        assert.equal(await loc('[data-admin-queue]').count(),4);
        assert.equal(await loc('[data-admin-r2-backups]').count(),0);
        const top=await loc('#adminTodayTitle').boundingBox();
        const first=await loc('[data-admin-queue]').first().boundingBox();
        assert.ok(top.y<500&&first.y+first.height<780,JSON.stringify({top,first}));
        await loc('[data-adm-tab=settings]').click();
        await loc('[data-system-health-run]').waitFor();
        await loc('[data-admin-r2-backups]').waitFor({state:'attached'});
        await layout('admin settings',true);
        await loc('[data-adm-tab=codes]').click();
        const lookup=loc('[data-code-search]');
        await lookup.waitFor();
        assert.equal(await loc('[data-create-membership-code]').isVisible(),false);
        await lookup.locator('[name=suffix]').fill('A2');
        await lookup.locator('[name=owner]').fill('教务老师');
        await lookup.locator('[name=batch]').fill('冬季一组');
        const get=page.waitForRequest(req=>req.url().includes('membership/admin?')&&req.url().includes('suffix=A2'));
        await lookup.locator('button[type=submit]').click();
        const fields=new URL((await get).url()).searchParams;
        assert.equal(fields.get('owner'),'教务老师');assert.equal(fields.get('batch'),'冬季一组');
        await loc('[data-code-ledger]').getByText('没有符合全部条件的激活码。').waitFor();
        await page.reload();
        await lookup.waitFor();
        assert.equal(await lookup.locator('[name=batch]').inputValue(),'冬季一组');
        assert.equal(await lookup.locator('[name=owner]').inputValue(),'教务老师');
        assert.equal(await lookup.locator('[name=suffix]').inputValue(),'A2');
        await layout('admin lookup after reload',true);
        await loc('[data-ledger-clear]').click();
        await page.getByRole('button',{name:'继续确认',exact:true}).click();
        const risk = loc('dialog.site-confirm[data-final][open]');
        await risk.waitFor();
        await page.keyboard.press('Escape');
        await risk.waitFor({state:'detached'});
        assert.equal(await lookup.locator('[name=owner]').inputValue(),'教务老师');
        assert.equal(await lookup.locator('[name=batch]').inputValue(),'冬季一组');
        assert.equal(await lookup.locator('[name=suffix]').inputValue(),'A2');
        await loc('[data-ledger-clear]').click();
        await page.getByRole('button',{name:'继续确认',exact:true}).click();
        await page.getByRole('button',{name:'清空条件',exact:true}).click();
        await loc('[data-code-ledger]').getByText('旧版只读').waitFor();
        assert.equal(await lookup.locator('[name=suffix]').inputValue(),'');
        await loc('[data-adm-tab=today]').click();
      }
      await goto('/?source=staff');
      assert.equal(await loc('.accounts .primary').getAttribute('href'),'/'+role);
      assert.equal(await loc('.home-role').innerText(),role==='teacher'?'教师端':'教务工作台');
      assert.equal(await loc('[data-home-start]').getAttribute('href'),'/'+role);
      assert.equal(await loc('[data-home-start]').innerText(),'进入工作台');
      assert.equal(await skeletonOfHome(),skeleton);
      await loc('[data-home-start]').click();
      await loc('#v2SignOutBtn').waitFor();
      await page.waitForURL(url=>url.pathname==='/'+role);
      await layout(role+' return',true);
    }
    assert.deepEqual(errors,[]);
  } catch (e) {
    console.error('Failed on',new URL(page.url()).pathname,(await loc('body').innerText()).slice(0,400));
    throw e;
  } finally { await page.context().close(); close(); }
}

module.exports = { fixture, origin, asset, password };
if (require.main === module) (async()=>{
  const {buildWorkspace}=await import('../scripts/pack-workspace.mjs');
  buildWorkspace(base);
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH,
    args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server']});
  try { for (const width of [1440,390]) await run(browser,width); }
  finally { await browser.close(); }
})().catch(error=>{console.error(error); process.exitCode=1;});

