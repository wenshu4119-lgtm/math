import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../frontend/main.js', import.meta.url), 'utf8');
const apiSource = readFileSync(new URL('../frontend/services/api-bridge.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const startup = source.indexOf("  if (document.readyState === 'loading')");
assert.ok(startup > 0);
const instrumented = source.slice(0,startup) + `
  window.routes = { applyRoute, parseRoute, selectDemo, openAdmin, navigateModule, getDemoView:()=>demoView,
    login:account=>{session=account}, getSession:()=>session };
})();`;

function browser(path, account) {
  const elements = new Map();
  const state = { activeModule:'home',stage:'senior' };
  const rendered = [];
  let location = new URL(path,'https://mrxu.uk');
  const update = (_data,_title,url) => { location = new URL(url,location); };
  const document = { getElementById(id) {
    if(!elements.has(id)) elements.set(id,{ dataset:{},focus(){},replaceChildren(){},classList:{toggle(){}} });
    return elements.get(id);
  } };
  const renderPortal = (role,options) => rendered.push([role,Boolean(options.demo)]);
  const window = {
    get location(){ return location; }, history:{pushState:update,replaceState:update},scrollTo(){},renderMathInElement(){},
    MingshiV2Data:{SUBJECT_ORDER:{senior:[{key:'math'}]}},
    MingshiV2Store:{getState:()=>state,getDynamicPlanSummaries:()=>[],applySceneContext(next){Object.assign(state,next);},setActiveModule(mod){state.activeModule=mod;},syncQbankProgress(){}},
    MingshiV2Components:{TopNav:{render(){},renderLandingEntries(){rendered.push(['home']);}},StatusBar:{render(){}}},
    MingshiV2Modules:{ ModuleAdmin:{render(){rendered.push(['admin']);}},
      ModuleKnowledge:{render(){rendered.push(['knowledge']);},unmount(){}},
      ModuleQbank:{render(_root,value){rendered.push(['qbank',value.scenePreview]);}},
      ModuleDeepTutor:{render(){rendered.push(['deeptutor']);},unmount(){}},
      ModuleTeacherPortal:{render(_root,options){renderPortal('teacher',options);}},
      ModuleParentPortal:{render(_root,_state,options){renderPortal('parent',options);}},
      ModuleSceneWorkspaces:{render(_root,value){rendered.push(['student',value.sceneCategory,value.scenePreview]);}} }
  };
  vm.runInNewContext(apiSource, { window });
  if (account) window.MingshiV2Api.setSessionAuth('fixture', account.role, { ...account, verified: true });
  window.MingshiV2Api.requestJson = async () => ({});
  vm.runInNewContext(instrumented,{window,document,URL,URLSearchParams});
  window.routes.login(account);
  window.routes.applyRoute(window.routes.parseRoute());
  return { window,document,rendered,route:window.routes };
}

test('老师和家长账号访问任意旧学员入口仍分别锁定 /teacher 与 /parent', () => {
  for (const role of ['teacher','parent']) {
    const { window,rendered,route,document } = browser('/full-time#/art_full/daily',{role,accountId:'acct-'+role});
    assert.equal(window.location.pathname,'/'+role);
    assert.deepEqual(rendered.at(-1),[role,false]);
    assert.equal(document.getElementById('v2AppShell').dataset.layout,'role-portal');
    route.openAdmin();
    route.selectDemo('student');
    route.navigateModule('qbank');
    if (role === 'parent') {
      assert.equal(window.location.pathname, '/qbank');
      assert.deepEqual(rendered,[[role,false],['qbank',true]]);
    } else assert.deepEqual(rendered,[[role,false]]);
  }
});

test('已登录的四个角色访问公开首页时保留原账号和诊断链接', () => {
  for (const role of ['student', 'teacher', 'parent', 'admin']) {
    const account = { role, accountId: `acct-${role}` };
    const { window, rendered, route, document } = browser('/?diagId=from-diagnosis', account);
    assert.equal(window.location.pathname, '/');
    assert.equal(window.location.searchParams.get('diagId'), 'from-diagnosis');
    assert.equal(route.getSession(), account);
    assert.equal(document.getElementById('v2AppShell').dataset.layout, 'landing');
    assert.deepEqual(rendered.at(-1), ['home']);
  }
});

test('学员不能通过哈希进入其他类别、管理员演示或家长视图', () => {
  for (const path of ['/parent','/admin#/demo/parent','/full-time#/art_full']) {
    const { window,rendered,route } = browser(path,{role:'student',studentId:'own-student',user_scene:'senior_burst'});
    assert.equal(window.location.pathname,'/student');
    assert.equal(window.MingshiV2Store.getState().activeModule, 'dashboard');
    assert.deepEqual(rendered.at(-1),['student','senior_burst',false]);
    route.selectDemo('parent');
    route.openAdmin();
    assert.equal(rendered.length,1);
  }
});

test('全科知识库独立路由允许原账号浏览，同时保留家长和老师工作台边界', () => {
  for (const role of ['teacher', 'parent', 'student', 'admin', 'guest']) {
    const account = role === 'guest' ? null : { role, accountId: `acct-${role}`, studentId: role === 'student' ? 'own-student' : '' };
    const { window, rendered, route, document } = browser('/knowledge', account);
    assert.equal(window.location.pathname, '/knowledge');
    assert.equal(document.getElementById('v2AppShell').dataset.layout, 'knowledge');
    assert.equal(route.getSession(), account);
    assert.deepEqual(rendered.at(-1), ['knowledge']);
    if (['teacher', 'parent'].includes(role)) {
      route.navigateModule('qbank');
      assert.equal(window.location.pathname, role === 'parent' ? '/qbank' : '/knowledge');
      if (role === 'parent') assert.deepEqual(rendered.at(-1), ['qbank',true]);
      route.applyRoute({});
      assert.equal(window.location.pathname, `/${role}`);
      assert.deepEqual(rendered.at(-1), [role, false]);
    }
  }
});

test('DeepTutor 独立路由支持访客试用和学员答疑，其他角色回到各自工作台', () => {
  const student = browser('/deeptutor', { role: 'student', studentId: 'qa-account', user_scene: 'senior_full', membershipStatus: 'active' });
  assert.equal(student.window.location.pathname, '/deeptutor');
  assert.deepEqual(student.rendered.at(-1), ['deeptutor']);
  assert.equal(student.document.getElementById('v2AppShell').dataset.layout, 'deeptutor');
  student.route.navigateModule('knowledge');
  assert.equal(student.window.location.pathname, '/knowledge');
  student.route.navigateModule('deeptutor');
  assert.equal(student.window.location.pathname, '/deeptutor');
  for (const role of ['teacher', 'parent', 'admin']) {
    const staff = browser('/deeptutor', { role, accountId: 'qa-' + role });
    assert.equal(staff.window.location.pathname, '/' + role);
    assert.equal(staff.rendered.at(-1)[0], role);
  }
  for (const account of [null, { role: 'student', studentId: 'qa-trial', trial: true }]) {
    const trial = browser('/deeptutor', account);
    assert.equal(trial.window.location.pathname, '/deeptutor');
    assert.deepEqual(trial.rendered.at(-1), ['deeptutor']);
    assert.equal(trial.route.getSession(), account);
  }
});

test('管理员切换演示视图保留真实账号角色，真实访问仍回到教务入口', () => {
  const { window,rendered,route } = browser('/teacher',{role:'admin',accountId:'real-admin',studentId:'admin'});
  assert.equal(window.location.pathname,'/admin');
  assert.deepEqual(rendered.at(-1),['admin']);
  for (const role of ['teacher','parent']) {
    route.selectDemo(role);
    assert.equal(window.location.pathname,'/admin');
    assert.equal(window.location.hash,'#/demo/'+role);
    assert.deepEqual(rendered.at(-1),[role,true]);
    assert.equal(route.getSession().role,'admin');
  }
  route.selectDemo('student');
  assert.equal(window.location.pathname,'/full-time');
  assert.deepEqual(rendered.at(-1),['student','art_full',true]);
  route.selectDemo('admin');
  assert.deepEqual(rendered.at(-1),['admin']);
});

test('管理员访问码仅从教务入口挂载，统一登录表单保持账号密码', () => {
  const dialog = index.match(/<dialog id="authModalBackdrop"[\s\S]*?<\/dialog>/)?.[0];
  assert.match(dialog, /name="identifier"/);
  assert.match(dialog, /name="password"/);
  assert.doesNotMatch(dialog, /name="accessCode"/);
  assert.match(index, /<template id="admin-access-login">[\s\S]*?name="accessCode"[\s\S]*?<\/template>/);
  assert.match(source, /const adminDetails = adminEntry \?/);
  assert.match(source, /api\.verifyAdminAccessCode\(form\.accessCode\)/);
});

test('管理员访问码经服务端验证后才能恢复，换回账号登录时清理访问码', async () => {
  const values = new Map();
  const calls = [];
  const sessionStorage = { getItem:key => values.get(key), setItem:(key,value) => values.set(key,value), removeItem:key => values.delete(key) };
  const fetch = async (path, options) => {
    calls.push([path, options]);
    if (path === '/api/v1/auth/verify') {
      const { accessCode, role } = JSON.parse(options.body);
      assert.equal(role, 'admin');
      assert.equal(options.credentials, 'omit');
      return Response.json({ verified:true, role:accessCode === 'admin-fixture' ? 'admin' : 'teacher', accountId:'legacy-role' });
    }
    if (path === '/api/v1/auth/status') {
      assert.equal(options.headers['X-Paper-Access-Code'], 'admin-fixture');
      assert.equal(options.credentials, 'omit');
      return Response.json({ verified:true, role:'admin', accountId:'legacy-role' });
    }
    if (path === '/api/auth/login') {
      assert.equal(options.credentials, 'same-origin');
      assert.equal(options.headers['X-Paper-Access-Code'], undefined);
      return Response.json({ ok:true, role:'parent', accountId:'parent-cookie' });
    }
    return Response.json({ ok:true });
  };
  function loadApi() {
    const window = {};
    vm.runInNewContext(apiSource, { window, sessionStorage, fetch, AbortController, AbortSignal, setTimeout, clearTimeout });
    return window.MingshiV2Api;
  }
  const initial = loadApi();
  await assert.rejects(initial.verifyAdminAccessCode('teacher-fixture'), /管理员访问码/);
  assert.equal(initial.getSessionAuth(), null);
  assert.equal(calls.length, 1);
  assert.equal((await initial.verifyAdminAccessCode('admin-fixture')).redirectTo, '/admin');
  assert.deepEqual(calls.slice(1).map(([path]) => path), ['/api/v1/auth/verify', '/api/auth/logout']);
  const reloaded = loadApi();
  assert.equal(reloaded.getSessionAuth(), null);
  assert.equal((await reloaded.restoreSessionAuth()).role, 'admin');
  await reloaded.requestJson('/api/v1/rbac/accounts');
  assert.equal(calls.at(-1)[1].credentials, 'omit');
  assert.equal(calls.at(-1)[1].headers['X-Paper-Access-Code'], 'admin-fixture');
  await reloaded.login({ identifier:'parent', password:'fixture-password' });
  assert.equal(reloaded.getSessionAuth().role, 'parent');
  assert.equal(reloaded.getAccessCode(), '');
  await reloaded.requestJson('/api/parent/diagnoses');
  assert.equal(calls.at(-1)[1].credentials, 'same-origin');
  assert.equal(calls.at(-1)[1].headers['X-Paper-Access-Code'], undefined);
});
