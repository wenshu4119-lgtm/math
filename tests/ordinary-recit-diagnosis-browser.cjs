// Isolated Worker, real session cookies and SQLite. Never forwards requests to the public site.
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join, extname } = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const { createHash, randomUUID } = require('node:crypto');
const { d1 } = require('./helpers/senior-math-d1.cjs');
const origin = 'https://mrxu.uk';
const asset = async request => {
  let path = new URL(request.url).pathname;
  if (path === '/public/enrollment/') path += 'index.html';
  if (/^\/(student\/?|login\/?|index\.html)?$/.test(path)) path = '/index.html';
  if (!extname(path)) path += '.html';
  const mime = { '.html':'text/html', '.js':'text/javascript', '.mjs':'text/javascript', '.css':'text/css',
    '.svg':'image/svg+xml', '.json':'application/json', '.png':'image/png' }[extname(path)];
  if (!mime || !/^\/(index\.html|public\/|frontend\/|[\w-]+\.(css|js|svg)$)/.test(path)) return new Response(null,{status:404});
  try { return new Response(readFileSync(join(__dirname,'..',path)), { headers: { 'Content-Type': mime + '; charset=utf-8' } }); }
  catch { return new Response(null,{status:404}); }
};

async function check(browser, width) {
  const context = await browser.newContext({ serviceWorkers:'block', viewport:{width,height:900} });
  const page = await context.newPage();
  page.setDefaultTimeout(30000);
  const sql = new DatabaseSync(':memory:');
  const worker = (await import('../paper-worker.mjs')).default;
  const DB = d1(sql, ['schema.sql', ...['20261204_four_role_accounts','20261211_art_foundation_items','20261214_exam_photo_diagnoses',
    '20261216_unified_accounts','20261220_student_file_archives','20261220_teacher_lesson_notice_reads',
    '20261210_art_100d_universal','20261210_art_120d_foundation','20261210_art_closed_quiz','20270104_art_study_progress','20261210_art_recitation_review',
    '20261230_admin_student_settings','20261231_admin_student_access_expiry','20261216_unified_accounts_backfill'].map(x=>'migrations/'+x+'.sql')]);
  const prepare = DB.prepare;
  DB.prepare = source => {
    const idx = [];
    const stmt = prepare(source.replace(/\?(\d+)/g, (_, n) => {idx.push(Number(n)-1);return '?';}));
    const bind = (...args) => {
      const bound = stmt.bind(...(idx.length ? idx.map(i=>args[i]) : args));
      return { ...bound, execute: bound.run, run: async () => bound.run() };
    };
    return { ...bind(), bind };
  };
  DB.batch = async statements => {
    sql.exec('BEGIN');
    try { const result = statements.map(x => x.execute()); sql.exec('COMMIT'); return result; }
    catch (error) { sql.exec('ROLLBACK'); throw error; }
  };
  const env = { DB, RBAC_STRICT_ACCOUNTS:'true', ASSETS:{fetch:asset}, TRIAL_QUOTA_SECRET:randomUUID()+randomUUID(),
    ENROLLMENT_RATE_LIMIT_SECRET:randomUUID(), SENIOR_MATH_HANDOUT_DB: d1(new DatabaseSync(':memory:'),
      ['migrations/20270101_senior_math_handouts.sql','migrations/20270102_senior_math_handout_students.sql','migrations/20261212_handout_student_sync.sql']) };
  const api = (path, body, cookie='') => worker.fetch(new Request(origin+path, { method:body?'POST':'GET',
    headers:{Origin:origin, Cookie:cookie,'Content-Type':'application/json'},body:body?JSON.stringify(body):undefined }),env);
  const errors = [], steps = [];
  page.on('pageerror', e=>errors.push(e.message));
  const fits = async name => {
    const excess = await page.evaluate(()=>document.documentElement.scrollWidth - innerWidth);
    assert.ok(excess <= 0, name+' overflow '+excess);
    steps.push(name);
  };
  try {
    sql.exec(`INSERT INTO art_recitation_bank(item_id,subject_key,category,title,content_text,manual_node_id,content_hash)
      VALUES('daily_en','en','短语','核验连接词','because','senior_en_c01_i1','english'),
      ('junior_en','en','短语','初中','therefore','junior_en_c01_i1','junior');
      INSERT INTO manual_nodes(node_id,stage,subject_key,subject_label,node_level,title)
        VALUES ('senior_math_c1_i1','senior','math','数学',3,'集合的概念');
      INSERT INTO question_bank(q_id,stage,subject_key,manual_node_id,difficulty,question_type,stem_text,answer_text,
        analysis_text,text_hash,semantic_sig,source_file_name,review_status,paper_region,paper_year)
        VALUES ('exam_math','senior','math','senior_math_c1_i1','基础','解答','请写出集合 A 的子集个数。','2','利用子集个数公式进行计算。','q1','sig1','样题母题','approved','湖北省','2026')`);
    const auth = await api('/api/auth/register',{role:'student',username:'recite-browser',password:randomUUID(),
      displayName:'背诵验收',gradeBand:'senior'});
    const learner = await auth.json();
    assert.ok(auth.ok, JSON.stringify(learner));
    const cookie = auth.headers.get('set-cookie').split(';')[0];
    sql.prepare("UPDATE users SET membership_status='active' WHERE id=?").run(learner.accountId);
    await context.addCookies([{ name:cookie.split('=')[0], value:cookie.split('=')[1],url:origin,secure:true,httpOnly:true }]);
    await context.route('**/*', async route=>{
      const r = route.request();
      const url = new URL(r.url());
      if (!['mrxu.uk','art.mrxu.uk'].includes(url.hostname)) return route.abort();
      const req = new Request(url,{ method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()??undefined });
      const res = await worker.fetch(req,env);
      const headers = Object.fromEntries(res.headers);
      let body = Buffer.from(await res.arrayBuffer());
      if (url.pathname==='/exam-photo-diagnosis' && url.searchParams.has('sample')) {
        // Reproduce a cached shell which lacks both return buttons.
        const html=body.toString('utf8').replace(/<button[^>]*id="close-(?:sample|handout)"[^>]*>[^<]*<\/button>/g,'');
        assert.doesNotMatch(html,/id="close-(?:sample|handout)"/);
        body=Buffer.from(html);
      }
      if (res.status>=400 && !url.pathname.endsWith('/share')) errors.push([url.pathname,res.status,body.toString().slice(0,120)]);
      await route.fulfill({status:res.status,headers,body});
    });
    await page.goto(origin+'/student',{waitUntil:'domcontentloaded'});
    await page.locator('[data-today-step="recitation"]').click();
    await page.locator('[data-study-recit] summary').first().click();
    const form = page.locator('[data-study-cloze]').first();
    await form.locator('input').first().fill('wrong');
    await form.locator('button:not([type=button])').click();
    await page.waitForFunction(()=>document.querySelector('[data-study-feedback]')?.textContent.trim());
    assert.equal(sql.prepare("SELECT count(*) AS n FROM art_recitation_logs WHERE verify_status='passed'").get().n,0);
    const pack = await (await api('/api/v1/combat/recitation/pack?subjectKey=en&stage=senior',null,cookie)).json();
    const answer = pack.items[0].clozeAnswers[0]?.answer || 'because';
    await form.locator('input').first().fill(answer);
    await form.locator('button:not([type=button])').click();
    await page.locator('[data-study-feedback]').filter({hasText:'已过关'}).first().waitFor();
    await fits('背诵先错后对');
    const logs = sql.prepare("SELECT log_id,verify_status FROM art_recitation_logs WHERE item_id='daily_en'").all();
    assert.equal(logs.length,1);
    assert.equal(logs[0].verify_status,'passed');
    const claim = '/api/v1/art-sprint/recitation/claim';
    assert.equal((await api(claim,{itemId:'daily_en',studentId:'other'},cookie)).status,403);
    assert.equal((await api(claim,{itemId:'junior_en'},cookie)).status,403);
    assert.equal((await api(claim.replace('claim','assign'),{itemId:'daily_en'},cookie)).status,403);
    const replay = await api(claim,{itemId:'daily_en'},cookie);
    assert.equal((await replay.json()).item.log_id,logs[0].log_id);
    assert.equal((await api('/api/v1/art-sprint/recitation/offline/grade',{logId:logs[0].log_id,answers:[answer]},cookie)).status,200);
    steps.push('跨学号、跨学段、指派拒绝及重放');
    // Finish the signed-in offline refresh before beginning the anonymous flow.
    await page.waitForLoadState('networkidle');
    await page.goto('about:blank');
    await context.clearCookies();
    const id = 'diag_'+'d'.repeat(32), proof = 'e'.repeat(64);
    const topic = {nodeId:'senior_math_c1_i1',title:'PRIVATE'};
    sql.prepare(`INSERT INTO exam_photo_diagnoses(diag_id,device_fingerprint,subdomain,subject_key,image_keys_json,recognized_items_json,
      four_color_summary_json,trial_handout_json,claim_token_hash) VALUES (?,'fixture','art','math','[]','[]',?,'{}',?)`)
      .run(id,JSON.stringify({topics:[topic],red:[topic]}),createHash('sha256').update('enrollment-claim:'+proof).digest('hex'));
    const issued = await api('/api/public/enrollment/share',{diagId:id},'__Secure-mrxu_enrollment_claim='+id+'.'+proof);
    const link = new URL((await issued.json()).url);
    assert.equal(link.origin+link.pathname+link.search.split('&')[0],origin+'/exam-photo-diagnosis?track=art');
    for (const query of ['report='+link.searchParams.get('report'),'sample=math','report=expired']) {
      // Chromium may follow an intercepted redirect outside context.route.
      // Verify the real Worker redirect in-process, then visit its exact target as a fresh navigation.
      const redirect = await worker.fetch(new Request('https://art.mrxu.uk/?'+query), env);
      assert.equal(redirect.status, 302);
      const target = redirect.headers.get('location');
      assert.equal(target, origin+'/exam-photo-diagnosis?track=art&'+query);
      await page.goto(target,{waitUntil:'domcontentloaded'});
      assert.equal(page.url(),origin+'/exam-photo-diagnosis?track=art&'+query);
      if (query.endsWith('expired')) await page.locator('#sample-status').filter({hasText:/无效|过期/}).waitFor();
      else {
        await page.locator('#diagnosis-results').waitFor();
        assert.match(await page.locator('#diagnosis-results').innerText(),/集合的概念/);
      }
      await fits(query.startsWith('sample')?'艺考样卷':query.endsWith('expired')?'过期提示':'艺考签名报告');
    }
    assert.deepEqual(errors,[]);
    console.log(width,steps);
  } catch(e) {
    console.error(width,steps,errors.slice(-8), (await page.locator('body').innerText({timeout:2000}).catch(()=>'' )).slice(0,520));
    throw e;
  } finally {await context.close();sql.close();}
}
(async()=>{
  const browser = await chromium.launch({headless:true,args:['--host-resolver-rules=MAP * ~NOTFOUND','--no-proxy-server'],executablePath:process.env.ENROLLMENT_CHROMIUM_PATH,channel:process.env.BROWSER_CHANNEL || undefined});
  try { for (const width of [1440,390]) await check(browser,width); } finally { await browser.close(); }
})().catch(error=>{console.error(error);process.exitCode=1;});
