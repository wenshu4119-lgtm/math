// From the project root: node tests/admin-summary-browser.cjs
// Only allowlisted local assets are served. The session and API are in-memory fixtures.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { chromium } = require(process.env.ENROLLMENT_PLAYWRIGHT_MODULE || 'playwright');
const origin='https://summary.test';
const summaryPath='/api/v1/combat/admin/summary';

function bootstrap(path) {
  const today='2026-12-16';
  const sources=[
    {id:'a',name:'示例甲',stage:'高中',track:'艺考文化课',stream:'历史类',cohort:'2026-10-13'},
    {id:'b',name:'示例乙',stage:'高中',track:'艺考文化课',stream:'物理类',cohort:'2026-11-03'},
    {id:'c',name:'示例丙',stage:'初中',track:'初中同步',stream:'',cohort:'2026-12-01'}
  ];
  const metrics=(n,d)=>({n,d,pass:d,eligible:n,graded:10*d,right:9*d});
  const stock=[
    {name:'主库试题',unit:'题',total:12345,hidden:2,pending:10,remark:'按试题编号去重'},
    {name:'知识卡',unit:'张',total:734,hidden:null,pending:null,remark:'按知识卡编号去重'}
  ];
  const fixture=window.fixture={account:{accountId:'test-admin',role:'admin'},requests:[],invalid:[],pending:null};
  const state={activeModule:'admin'};
  window.MingshiV2Store={getState:()=>state};
  window.MingshiV2Modules={};
  window.MingshiV2Api={
    getRole:()=>fixture.account?.role,getSessionAuth:()=>fixture.account,isLoggedIn:()=>Boolean(fixture.account),
    fetchAdminUsers:async()=>({users:[]}),
    escapeHtml:value=>String(value??'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;'),
    async requestJson(target,options={}) {
      const u=new URL(target,location.href),route=u.pathname;
      const query=Object.fromEntries(u.searchParams);
      if ((options.method||'GET')!=='GET'||options.body||u.origin!==location.origin) fixture.invalid.push(target);
      if(route==='/api/v1/combat/admin/workbench')return {today,placement:[],lessons:[],redLag:[],unsigned:[]};
      if(route==='/api/admin/enrollment-funnel')return {windows:[]};
      if(route==='/api/admin/senior-math-jingjiang/access')return {ok:true,role:'admin'};
      if(route!==path||options.cache!=='no-store'||fixture.account?.role!=='admin'||fixture.account?.trial) {
        fixture.invalid.push(target);
        throw new Error('unexpected API call');
      }
      fixture.requests.push(query);
      const {range,detail,offset}=query;
      const from={today,seven:'2026-12-10',week:'2026-12-14',all:'1970-01-01'}[range];
      const n={today:2,seven:12,week:4,all:54}[range];
      if(fixture.mode==='defer'){
        fixture.mode='';
        await new Promise(resolve=>{fixture.pending=()=>{fixture.pending=null;resolve();};});
      }
      if(fixture.mode==='fail'){
        fixture.mode='';
        throw Object.assign(new Error('隔离测试暂不可用'),{status:503});
      }
      const selected=fixture.mode==='empty'?[]:sources.filter(item=>
        ['stage','track','stream','cohort','id'].every(k=>!query[k]||query[k]===item[k]));
      if(detail){
        if(!selected.some(p=>p.id===detail))fixture.invalid.push('detail outside filter');
        const items=Array.from({length:n},(_,i)=>({date:today,key:'math',kind:i>=50?'第 2 页任务':'基础训练',
          day:i+1,done:i!==0,pass:i!==0,graded:i===0?0:10,right:i===0?0:9,n:10}));
        return {ok:true,today,count:n,items:items.slice(Number(offset||0),Number(offset||0)+50),warnings:[]};
      }
      const people=selected.map(p=>({...p,keys:['math'],tiers:p.id==='a'?{math:'foundation'}:{},
        period:metrics(n,n-1),total:metrics(54,53),subjects:{math:metrics(n,n-1)},alerts:p.id==='c'?['math']:[],
        plan:p.id==='c'?null:54,actual:p.id==='a'?51:54,sealed:49,lag:p.id==='c'?null:p.id==='a'?3:0}));
      const count=people.length;
      const current=metrics(n*count,(n-1)*count);
      const art=people.filter(p=>p.plan!=null);
      return {ok:true,today,from,range,options:sources,people,current,totals:metrics(54*count,53*count),
        plan:art.length?54:null,actual:art.length?art.reduce((sum,p)=>sum+p.actual,0)/art.length:null,
        subjects:count?[{key:'math',...current,weak:[{name:range==='seven'?'函数与方程 <b data-injected>示例</b>':'函数零点与方程的根',
          ids:people.map(p=>p.id)}]}]:[],
        weekly:people.filter(p=>p.id==='a').map(p=>({id:p.id,key:'math',score:95,max:100,prev:90,prevMax:100,
          prevDate:'2026-12-06',date:'2026-12-13',high:true,streak:true,promote:true})),
        materials:people.map(p=>({id:p.id,key:'math',kind:'课次讲义派发',date:today,title:'学生练习版',
          linked:p.id==='a'?null:true,points:p.id==='a'?[]:['函数与方程']})),stock,warnings:['示例数据说明']};
    }
  };
  window.renderAdminFixture=()=>window.MingshiV2Modules.ModuleAdmin.render(document.querySelector('main'),state);
}

function documentHtml() {
  const index=fs.readFileSync('index.html','utf8');
  const styles=index.match(/<link\b[^>]*href="\/frontend\/styles\/[a-z0-9-]+\.css[^"]*"[^>]*>/gi);
  assert.ok(styles?.length,'the production stylesheet list must be available');
  const scripts=['components/site-icons','components/staff-console','modules/module-admin'];
  return '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">'+
    '<meta name="viewport" content="width=device-width,initial-scale=1">'+styles.join('')+'</head><body>'+
    '<div id="v2AppShell" class="v2-app-shell no-print" data-layout="role-portal" data-account-role="admin">'+
    '<div class="shell-work-area"><main class="v2-main no-print" id="v2ModuleRoot" data-active-module="admin"></main></div></div>'+
    scripts.map(name=>'<script src="/frontend/'+name+'.js"></script>').join('')+'<script>renderAdminFixture()</script></body></html>';
}

async function main() {
  const browser=await chromium.launch({executablePath:process.env.ENROLLMENT_CHROMIUM_PATH});
  const errors=[],assets=[];
  try {
    const page=await browser.newPage({viewport:{width:1440,height:900},locale:'zh-CN',serviceWorkers:'block'});
    const shot=async (name,fullPage=false)=>{
      if(!process.env.SUMMARY_SCREENSHOTS)return;
      await page.mouse.move(1,1);
      await page.screenshot({path:path.join(process.env.SUMMARY_SCREENSHOTS,name+'.png'),animations:'disabled',fullPage});
    };
    page.setDefaultTimeout(4500);
    page.on('pageerror',e=>errors.push(e.message));
    const html=documentHtml();
    await page.addInitScript(bootstrap,summaryPath);
    await page.route('**/*',route=>{
      const u=new URL(route.request().url());
      if(u.origin!==origin)return route.abort();
      if(u.pathname==='/admin')return route.fulfill({contentType:'text/html',body:html});
      if(/^\/frontend\/(?:styles\/[a-z0-9-]+\.css|components\/(?:site-icons|staff-console|admin-summary)\.js|modules\/module-admin\.js)$/.test(u.pathname)){
        assets.push(u.pathname+u.search);
        return route.fulfill({path:u.pathname.slice(1),contentType:u.pathname.endsWith('.css')?'text/css':'text/javascript'});
      }
      if(u.pathname.startsWith('/api/'))errors.push('unmocked request '+u.pathname);
      return route.abort();
    });
    await page.goto(origin+'/admin');
    const today=page.locator('[data-adm-tab="today"]');
    const entry=page.locator('[data-adm-tab="summary"]');
    const root=page.locator('.admin-summary');
    const btn=key=>root.locator('[data-sum="'+key+'"]').first();
    const kth=key=>root.locator('[data-summary-filter="'+key+'"]');
    const drawer=root.locator('dialog[open]');
    const mode=next=>page.evaluate(value=>window.fixture.mode=value,next);
    const latest=()=>page.evaluate(()=>window.fixture.requests.at(-1));
    const ready=async n=>{
      await root.locator('[data-sum="tasks"] .kval').filter({hasText:new RegExp('^'+n+'\\s*项')}).waitFor();
    };
    const close=async()=>{
      await page.keyboard.press('Escape');
      await drawer.waitFor({state:'hidden'});
      await page.waitForFunction(()=>document.querySelector('.admin-summary dialog').childElementCount===0);
    };
    const checkWidth=async()=>{
      const widths=await page.evaluate(()=>[document.documentElement,document.querySelector('.admin-summary'),
        document.querySelector('dialog[open]')].filter(Boolean).map(e=>[e.tagName,e.clientWidth,e.scrollWidth]));
      for(const [elem,w,s] of widths)assert.ok(s<=w+1,elem+' overflow '+s+' > '+w+' at width '+page.viewportSize().width);
    };
    await page.getByRole('heading',{name:'今日待办',exact:true}).waitFor();
    assert.equal(await today.getAttribute('aria-pressed'),'true');
    assert.match(await entry.innerText(),/总体汇总结果/);
    assert.equal(await latest(),undefined);
    assert.ok(!assets.some(x=>x.startsWith('/frontend/components/admin-summary.js')));
    await entry.click();
    await ready(6);
    await page.evaluate(()=>scrollTo(0,0));
    await shot('summary-1440');
    await shot('summary-full',true);
    await page.setViewportSize({width:390,height:844});
    await root.scrollIntoViewIfNeeded();
    await page.evaluate(()=>document.querySelector('.admin-summary').scrollIntoView({block:'start'}));
    await shot('summary-390');
    await shot('summary-mobile-full',true);
    await page.setViewportSize({width:1440,height:900});
    await btn('sub/math').click();
    await drawer.waitFor();
    await shot('summary-math');
    await close();
    assert.ok(assets.some(x=>x.startsWith('/frontend/components/admin-summary.js?')),'load the versioned summary module on demand');
    assert.ok(assets.some(x=>x.startsWith('/frontend/styles/admin-summary.css')),'load the summary stylesheet');
    assert.equal(await entry.getAttribute('aria-pressed'),'true');
    assert.equal((await latest()).range,'today');
    assert.match(await btn('pending').innerText(),/50%/);
    assert.match(await root.locator('[data-subject-summary="math"]').innerText(),/90%/);
    assert.match(await btn('round').innerText(),/Day 54/);
    assert.equal(await root.locator('[data-injected]').count(),0);
    await checkWidth();

    for(const [range,n] of [['seven',36],['week',12],['all',162],['today',6]]){
      await btn('range/'+range).click();
      await ready(n);
      assert.equal((await latest()).range,range);
      assert.equal(await btn('range/'+range).getAttribute('aria-pressed'),'true');
      assert.match(await btn('total').innerText(),/162/);
      if(range==='seven'){
        assert.match(await root.innerText(),/<b data-injected>/);
        assert.equal(await root.locator('[data-injected]').count(),0);
        await btn('sub/math').click();
        assert.equal(await drawer.locator('[data-injected]').count(),0);
        await close();
      }
    }
    for(const [key,value] of [['stage','高中'],['track','艺考文化课'],['stream','历史类'],['cohort','2026-10-13'],['id','a']]){
      await kth(key).selectOption(value);
      await page.waitForFunction(([key,value])=>window.fixture.requests.at(-1)[key]===value,[key,value]);
      await btn('tasks').waitFor();
      assert.equal(await kth(key).inputValue(),value);
    }
    await ready(2);
    assert.match(await btn('round').innerText(),/滞后 3 天/);
    assert.doesNotMatch(await root.innerText(),/示例乙|示例丙/);
    await kth('stage').selectOption('');
    await ready(6);
    assert.equal(await kth('id').inputValue(),'');
    assert.equal((await latest()).id||'','');

    for (const key of ['rules','tasks','pending','activity','total','round','tiers','tier/math','lag','general','exam',
      'files','files/0','files/missing','stock','stock/0','sub/math']){
      await btn(key).click();
      await drawer.waitFor();
      assert.ok((await drawer.innerText()).trim().length>4,'drawer '+key+' must render content');
      const expected={exam:/建议升档/,'files/missing':/待核对/,general:/示例丙/,lag:/滞后 3 天/,stock:/按试题编号去重/};
      if(expected[key])assert.match(await drawer.innerText(),expected[key]);
      assert.equal(await drawer.locator('[data-injected]').count(),0);
      await close();
    }
    await btn('sub/math').click();
    await drawer.getByRole('button',{name:/示例甲/}).first().click();
    await drawer.getByText(/基础训练/).first().waitFor();
    assert.equal((await latest()).detail,'a');
    assert.equal((await latest()).subject,'math');
    await btn('back').click();
    await drawer.getByRole('heading',{name:/任务与薄弱点/}).waitFor();
    await mode('fail');
    await drawer.getByRole('button',{name:/示例甲/}).first().click();
    await drawer.getByText('任务明细读取失败。').waitFor();
    await drawer.getByRole('button',{name:'重新读取'}).click();
    await drawer.getByText(/基础训练/).first().waitFor();
    await close();
    await btn('total').click();
    await drawer.getByRole('button',{name:/示例甲/}).first().click();
    await drawer.getByText(/任务记录 · 54 项/).waitFor();
    assert.equal((await latest()).range,'all');
    await drawer.getByRole('button',{name:'下一页'}).click();
    await drawer.getByText('第 2 页任务').first().waitFor();
    assert.equal((await latest()).offset,'50');
    assert.equal(await drawer.locator('[data-items] tbody tr').count(),4);
    await drawer.getByRole('button',{name:'上一页'}).click();
    await drawer.getByText('基础训练').first().waitFor();
    assert.equal(await drawer.locator('[data-items] tbody tr').count(),50);
    await close();
    await ready(6);
    for(const width of [1024,390,320]){
      await page.setViewportSize({width,height:844});
      await checkWidth();
      await btn('sub/math').click();
      await drawer.waitFor();
      await checkWidth();
      await close();
    }
    await mode('empty');
    await btn('refresh').click();
    await ready(0);
    assert.match(await root.innerText(),/没有已排任务/);
    assert.match(await btn('pending').innerText(),/—/);
    await mode('fail');
    await btn('refresh').click();
    await root.getByRole('alert').waitFor();
    await root.getByRole('button',{name:'重新读取'}).click();
    await ready(6);

    // An old response may arrive after a faster switch of time range.
    await mode('defer');
    await btn('range/seven').click();
    await page.waitForFunction(()=>!!window.fixture.pending);
    await btn('range/week').click();
    await ready(12);
    await page.evaluate(()=>window.fixture.pending());
    assert.equal(await btn('range/week').getAttribute('aria-pressed'),'true');
    await ready(12);

    // A response arriving after navigation must not redraw a detached host.
    await mode('defer');
    await btn('refresh').click();
    await page.waitForFunction(()=>!!window.fixture.pending);
    await today.click();
    await page.evaluate(()=>window.fixture.pending());
    await page.getByRole('heading',{name:'今日待办',exact:true}).waitFor();
    assert.equal(await root.count(),0);
    await entry.click();
    await ready(6);
    const count=await page.evaluate(()=>window.fixture.requests.length);
    await page.evaluate(()=>{
      window.fixture.account={role:'teacher',accountId:'teacher-test'};
      window.renderAdminFixture();
    });
    await page.locator('#admOpenLoginBtn').waitFor();
    assert.equal(await entry.count(),0);
    assert.equal(await root.count(),0);
    await page.evaluate(()=>{
      window.fixture.account={role:'admin',accountId:'trial-test',trial:true};
      window.renderAdminFixture();
    });
    await entry.click();
    await page.getByText('请使用正式管理员账号查看总体汇总。').waitFor();
    assert.equal(await page.evaluate(()=>window.fixture.requests.length),count);
    assert.deepEqual(await page.evaluate(()=>window.fixture.invalid),[]);
    assert.deepEqual(errors,[]);
    console.log('Admin summary browser regression passed: '+count+' read-only calls, 4 viewport sizes.');
  } finally {await browser.close();}
}

main().catch(error=>{console.error(error);process.exitCode=1;});
