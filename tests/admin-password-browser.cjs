const assert = require('node:assert/strict');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const { fixture, origin, asset, password } = require('./core-workspace-browser.cjs');
const { resolve } = require('node:path');

async function run(browser, width) {
  const { default: worker } = await import('../paper-worker.mjs');
  const { env, sql, child, close } = await fixture();
  const mobile = width === 390;
  const context = await browser.newContext({ serviceWorkers: 'block', viewport: {width,height:mobile?844:960},
    isMobile:mobile, hasTouch:mobile,  });
  await context.addInitScript(()=>{
    let copied='';
    Object.defineProperty(navigator,'clipboard',{value:{writeText:async value=>{copied=value;},readText:async()=>copied}});
  });
  const page=await context.newPage();
  page.setDefaultTimeout(30000);
  const errors=[];
  page.on('pageerror',e=>{console.error('pageerror',e.stack); errors.push(e.message)});
  let writes=0;
  await context.route('**/*',async route=>{
    const r=route.request(), url=new URL(r.url()), path=url.pathname;
    if (url.origin!==origin) return route.abort();
    try {
      const req=new Request(url,{method:r.method(),headers:await r.allHeaders(),body:r.postDataBuffer()});
      if (/^\/api\/admin\/(?:password|accounts\/reset-password)$/.test(path)) writes++;
      const business=/^\/api\/(?:auth\/|admin\/(?:password|accounts|audit))/.test(path);
      const res=business || r.isNavigationRequest() ? await worker.fetch(req,env)
        : path.startsWith('/api/') ? Response.json({ok:true}) : asset(req);
      const headers=Object.fromEntries(res.headers);
      if (headers.location) headers.location=new URL(headers.location,origin).href;
      await route.fulfill({status:res.status,headers,body:Buffer.from(await res.arrayBuffer())});
    } catch(e){errors.push(e.message);await route.abort();}
  });
  const loc=selector=>page.locator(selector);
  const dialog=loc('dialog.account-password[open]');
  const confirm=loc('dialog.site-confirm[open]');
  const step1=()=>confirm.locator('[data-accept]').click();
  const step2=()=>loc('dialog.site-confirm[open][data-final] [data-accept]').click();
  const cancel=()=>confirm.locator('[data-cancel]').click();
  async function check(name) {
    const sizes=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...Array.from(document.querySelectorAll('dialog[open]'),d=>d.scrollWidth-d.clientWidth)]);
    assert.ok(sizes.every(x=>x<=1),name+' overflow '+sizes);
    if (process.env.WORKSPACE_SCREENSHOTS) await page.screenshot({path:resolve(process.env.WORKSPACE_SCREENSHOTS,name+'-'+width+'.png'), animations:'disabled'});
  }
  try {
    await context.addCookies([{name:'mrxu_session',value:'invalid',url:origin}]);
    // Playwright does not intercept the second URL of a fulfilled HTTP redirect.
    // Follow the Worker's Location explicitly to keep this entire test on the local bundle.
    const redirect=await worker.fetch(new Request(origin+'/admin',{headers:{Cookie:'mrxu_session=invalid'}}),env);
    assert.equal(redirect.status,302);
    assert.equal(redirect.headers.get('Location'),origin+'/login?role=admin');
    await page.goto(redirect.headers.get('Location'));
    console.log('login',page.url());
    await loc('#accountLoginForm').waitFor();
    assert.equal(new URL(page.url()).searchParams.get('role'),'admin');
    await loc('#authModalBackdrop input[name=accessCode]').waitFor({state:'attached'});
    await loc('#accountLoginForm input[name=identifier]').fill('e2e-admin');
    await loc('#accountLoginForm input[name=password]').fill(password);
    await loc('#accountLoginForm button[type=submit]').click();
    await page.waitForURL(u=>u.pathname==='/admin');
    await loc('[data-admin-password]').waitFor();
    await loc('.shell-account-trigger').click();
    await loc('[data-account-password]').click();
    await dialog.waitFor();
    await check('password');
    for(const toggle of await dialog.locator('[data-reveal]').all()){
      await toggle.click();
      assert.equal(await toggle.evaluate(e=>e.previousElementSibling.type),'text');
      await toggle.click();
    }
    const current=dialog.locator('[name=currentPassword]'), next=dialog.locator('[name=newPassword]'), again=dialog.locator('[name=confirmPassword]');
    const submit=()=>dialog.locator('[type=submit]').click();
    await current.fill(password);
    await next.fill('aaaaaaaa');
    await again.fill('abcde8gh');
    await submit();
    assert.equal(await next.evaluate(e=>e.validity.valid),false);
    const updated='A9'+crypto.randomUUID();
    await next.fill(updated);
    await submit();
    await dialog.getByText(/两次输入/).waitFor();
    await again.fill(updated);
    await submit(); await cancel();
    await submit(); await step1(); await cancel();
    assert.equal(writes,0);
    await current.fill('wrong');
    await submit(); await step1(); await step2();
    await dialog.getByText(/原密码不正确/).waitFor();
    await current.fill(password);
    await submit(); await step1(); await step2();
    await dialog.getByText('管理员密码已修改').waitFor();
    await dialog.locator('[data-done]').click();
    await page.reload();
    await loc('[data-adm-tab=accounts]').click();
    await loc('[data-change-admin-password]').click();
    await dialog.locator('.account-dismiss').click();
    const studentId=child.identity.accountId;
    const reset=loc('[data-account-reset="'+studentId+'"]');
    await reset.click();
    await dialog.locator('[data-generate]').click();
    const generated=await next.inputValue();
    assert.ok(generated.length===20 && /[a-z]/.test(generated) && /[0-9]/.test(generated));
    if (mobile) await next.fill('Manual9'+crypto.randomUUID());
    const selected=await next.inputValue();
    await submit(); await step1(); await cancel();
    assert.equal(writes,2);
    await submit(); await step1(); await step2();
    await dialog.locator('[data-copy-password]').click();
    await dialog.getByText('新密码已复制。').waitFor();
    assert.ok(await page.evaluate(async value=>(await navigator.clipboard.readText())===value,selected));
    await page.evaluate(()=>navigator.clipboard.writeText(''));
    await dialog.locator('[data-done]').click();
    assert.equal(sql.prepare('SELECT count(*) n FROM account_sessions WHERE account_id=?').get(studentId).n,0);
    assert.equal(writes,3);
    await reset.evaluate(button=>button.closest('tr').scrollIntoView({block:'center'}));
    await check('accounts');
    assert.deepEqual(errors,[]);
    console.log('PASS',width,'admin role, validation, cancellation, change, reload, student reset, clipboard, overflow');
  } catch (error) { console.error('failed',page.url(),errors,await page.evaluate(()=>({state:document.readyState,dlg:document.querySelector('#authModalBackdrop')?.open,app:!!window.MingshiV2App})));throw error; } finally { await context.close(); close(); }
}
(async()=>{
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  try {for (const width of [1440,390]) await run(browser,width);} finally {await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
