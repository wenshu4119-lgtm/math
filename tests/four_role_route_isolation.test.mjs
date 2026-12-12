import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import vm from 'node:vm';

const source = readFileSync(new URL('../frontend/main.js', import.meta.url), 'utf8');
const apiSource = readFileSync(new URL('../frontend/services/api-bridge.js', import.meta.url), 'utf8');
const storeSource = readFileSync(new URL('../frontend/store/learning-store.js', import.meta.url), 'utf8');
const catalogSource = readFileSync(new URL('../frontend/data/catalog-fallback.js', import.meta.url), 'utf8');
const index = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const startup = source.indexOf("  if (document.readyState === 'loading')");
assert.ok(startup > 0);
const instrumented = source.slice(0,startup) + `
  window.routes = { applyRoute, parseRoute, selectDemo, openAdmin, openMembership, navigateModule, loadAccountData, getDemoView:()=>demoView,
    login:account=>{session=account}, getSession:()=>session };
})();`;

function browser(path, account) {
  const elements = new Map();
  const state = { activeModule:'home',stage:'senior' };
  const rendered = [];
  const membershipOpens = [];
  const requests = [];
  let location = new URL(path,'https://mrxu.uk');
  const update = (_data,_title,url) => { location = new URL(url,location); };
  const document = { getElementById(id) {
    if(!elements.has(id)) {
      const attributes = new Set();
      elements.set(id, { dataset:{}, focus(){}, replaceChildren(){}, classList:{toggle(){},add(){},remove(){}},
        hasAttribute:name=>attributes.has(name), setAttribute:name=>attributes.add(name), removeAttribute:name=>attributes.delete(name) });
    }
    return elements.get(id);
  } };
  const renderPortal = (role,options) => rendered.push([role,Boolean(options.demo)]);
  const window = {
    get location(){ return location; }, history:{pushState:update,replaceState:update},scrollTo(){},renderMathInElement(){},
    MingshiV2Data:{SUBJECT_ORDER:{senior:[{key:'math'}]}},
    MingshiV2Store:{getState:()=>state,getDynamicPlanSummaries:()=>[],applySceneContext(next){Object.assign(state,next);},setActiveModule(mod){state.activeModule=mod;},
      syncQbankProgress(){},syncDynamicPlans(){},setCatalogData(){}},
    MingshiV2Components:{TopNav:{render(){},renderLandingEntries(){rendered.push(['home']);}},StatusBar:{render(){}},
      StudentToday:{render(_root,value){rendered.push(['student',value.sceneCategory,value.scenePreview]);}}},
    MingshiV2Modules:{ ModuleAdmin:{render(){rendered.push(['admin']);}},
      ModuleMember:{open(options){membershipOpens.push(options);}},
      ModuleKnowledge:{render(){rendered.push(['knowledge']);},unmount(){}},
      ModuleQbank:{render(_root,value){rendered.push(['qbank',value.scenePreview]);}},
      ModuleDeepTutor:{render(){rendered.push(['deeptutor']);},unmount(){}},
      ModuleTeacherPortal:{render(_root,options){renderPortal('teacher',options);}},
      ModuleParentPortal:{render(_root,_state,options){renderPortal('parent',options);}},
      ModuleSceneWorkspaces:{render(_root,value){rendered.push(['student',value.sceneCategory,value.scenePreview]);}} }
  };
  vm.runInNewContext(apiSource, { window });
  vm.runInNewContext(readFileSync(new URL('../public/shared/command-palette.js', import.meta.url), 'utf8'),
    { window, document:{addEventListener(){}}, get location() { return window.location; }, URL });
  if (account) window.MingshiV2Api.setSessionAuth('fixture', account.role, { ...account, verified: true });
  window.MingshiV2Api.requestJson = async (url, options) => { requests.push({url,options}); return {}; };
  window.MingshiV2Api.loadBootstrapCatalog = async () => ({});
  vm.runInNewContext(instrumented,{window,document,URL,URLSearchParams});
  window.routes.login(account);
  window.routes.applyRoute(window.routes.parseRoute());
  return { window,document,rendered,membershipOpens,requests,route:window.routes };
}

test('已开通艺考权益的旧档学员进入今日任务，按艺考与第一授权科目加载，隐藏会员入口', async () => {
  const account = { role: 'student', studentId: 'art-paid', gradeBand: 'senior', user_scene: 'senior_full',
    enrolledSubjects: ['cn', 'math'], subscriptions: ['cn', 'math'].map(allowedSubject => ({
      scopeType: 'full_sprint', allowedBand: 'art', allowedSubject, active: true
    })) };
  for (const path of ['/', '/?module=member', '/student#/art_full/member']) {
    const { window, rendered, route, membershipOpens, requests } = browser(path, account);
    assert.equal(window.location.pathname, '/student');
    assert.equal(window.location.search, '');
    assert.deepEqual(rendered.at(-1), ['student','art_full',false]);
    const state = window.MingshiV2Store.getState();
    assert.equal(state.activeModule, 'dashboard');
    assert.equal(state.lockedStage, 'art_culture');
    assert.equal(state.preferredSubject, 'cn');
    await route.loadAccountData();
    assert.deepEqual(requests.map(item => item.url), ['/api/qbank/stats?stage=art_culture&subjectKey=cn', '/api/plan/progress?stage=art_culture']);
    assert.ok(requests.every(item => item.options.upgradeOnLocked === false));
    route.openMembership({ message: '会员范围受限' });
    assert.equal(membershipOpens.length, 0);
    route.navigateModule('member');
    assert.equal(membershipOpens.length, 0);
    assert.equal(window.location.pathname, '/student');
  }
});

test('艺考默认科目覆盖旧高中本地状态并抗后到档案回填，保留主动切换到其他授权科目', async () => {
  const values = new Map([['mrxu_v2_learning_state_v1:art-paid', JSON.stringify({
    initializedReal:true, stage:'senior', selectedSubject:'math'
  })]]);
  let resolveCloud;
  const cloud = new Promise(resolve => { resolveCloud = resolve; });
  const window = { MingshiV2Api: { isLoggedIn:() => true, loadCloudSceneProfile:() => cloud } };
  const context = vm.createContext({ window, clearTimeout(){}, setTimeout(){}, localStorage:{
    getItem:key => values.get(key), setItem:(key,value) => values.set(key,value)
  } });
  vm.runInContext(catalogSource, context);
  vm.runInContext(storeSource, context);
  const store = window.MingshiV2Store;
  const assignment = { activeScene:'full_time', sceneCategory:'art_full', stage:'art_culture', lockedStage:'art_culture',
    studentId:'art-paid', sceneSubjects:['cn','math'], preferredSubject:'cn' };
  store.applySceneContext(assignment);
  assert.equal(store.getState().stage, 'art_culture');
  assert.equal(store.getState().selectedSubject, 'cn');
  assert.deepEqual(Array.from(store.getSubjectsForStage(), item => item.key), ['cn','math']);
  resolveCloud({ updatedAt:'2099-12-01T09:00:00Z', workspace:{ manualSubject:'math', v2State:{ stage:'senior', selectedSubject:'math' } } });
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(store.getState().stage, 'art_culture');
  assert.equal(store.getState().selectedSubject, 'cn');
  store.setStage('senior');
  store.setSelectedSubject('phys');
  assert.equal(store.getState().stage, 'art_culture');
  assert.equal(store.getState().selectedSubject, 'cn');
  store.setSelectedSubject('math');
  store.applySceneContext(assignment);
  assert.equal(store.getState().selectedSubject, 'math');
});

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

test('已登录的工作人员和家长从公开落地链接保留原账号与诊断参数', () => {
  for (const role of ['teacher', 'parent', 'admin']) {
    const account = { role, accountId: `acct-${role}` };
    const { window, rendered, route, document } = browser('/?diagId=from-diagnosis', account);
    assert.equal(window.location.pathname, '/');
    assert.equal(window.location.searchParams.get('diagId'), 'from-diagnosis');
    assert.equal(route.getSession(), account);
    assert.equal(document.getElementById('v2AppShell').dataset.layout, 'landing');
    assert.deepEqual(rendered.at(-1), ['home']);
  }
});

test('学员不能通过旧入口访问其他类别、演示、全库和商业功能', () => {
  for (const path of ['/parent', '/admin#/demo/parent', '/full-time#/art_full', '/knowledge', '/qbank', '/?module=member', '/student#/daily', '/deeptutor']) {
    const { window,rendered,route } = browser(path,{role:'student',studentId:'own-student',user_scene:'senior_burst'});
    assert.equal(window.location.pathname,'/student');
    assert.equal(window.MingshiV2Store.getState().activeModule, 'dashboard');
    assert.deepEqual(rendered.at(-1),['student','senior_burst',false]);
    route.selectDemo('parent');
    route.openAdmin();
    assert.equal(rendered.length,1);
  }
  const diagnosis = 'diag_' + 'b'.repeat(32);
  const { window } = browser(`/?diagId=${diagnosis}`, { role: 'student', studentId: 'own-student' });
  assert.equal(window.location.pathname, '/student');
  assert.equal(window.location.searchParams.get('diagId'), diagnosis);
});

test('全科知识库独立路由允许原账号浏览，同时保留家长和老师工作台边界', () => {
  for (const role of ['teacher', 'parent', 'admin', 'guest']) {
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

test('免费体验版可进入题库和知识库，收到体验耗尽时打开原账号的开通窗口', () => {
  const account = { role: 'student', studentId: 'free-student', membershipStatus: 'free', user_scene: 'online_member' };
  const { window, rendered, route, membershipOpens } = browser('/qbank?stage=senior&sub=math', account);
  assert.equal(window.location.pathname, '/qbank');
  assert.deepEqual(rendered.at(-1), ['qbank', false]);
  assert.equal(window.location.searchParams.get('sub'), 'math');
  route.navigateModule('knowledge');
  assert.deepEqual(rendered.at(-1), ['knowledge']);
  route.openMembership({ trialSubject: '数学', trackBand: 'senior' });
  assert.equal(membershipOpens[0].trialSubject, '数学');
  assert.equal(route.getSession(), account);
  route.navigateModule('dashboard');
  assert.equal(window.location.pathname, '/student');
});

test('DeepTutor 独立路由支持访客试用，已登录角色回到工作台', () => {
  const student = browser('/deeptutor', { role: 'student', studentId: 'qa-account', user_scene: 'senior_full', membershipStatus: 'active' });
  assert.equal(student.window.location.pathname, '/student');
  assert.deepEqual(student.rendered.at(-1), ['student', 'senior_full', false]);
  assert.equal(student.document.getElementById('v2AppShell').dataset.layout, 'student-dashboard');
  student.route.navigateModule('knowledge');
  assert.equal(student.window.location.pathname, '/student');
  student.route.navigateModule('deeptutor');
  assert.equal(student.window.location.pathname, '/student');
  for (const role of ['teacher', 'parent', 'admin']) {
    const staff = browser('/deeptutor', { role, accountId: 'qa-' + role });
    assert.equal(staff.window.location.pathname, '/' + role);
    assert.equal(staff.rendered.at(-1)[0], role);
  }
  const guest = browser('/deeptutor', null);
  assert.equal(guest.window.location.pathname, '/deeptutor');
  assert.deepEqual(guest.rendered.at(-1), ['deeptutor']);
  const trial = browser('/deeptutor', { role: 'student', studentId: 'qa-trial', trial: true });
  assert.equal(trial.window.location.pathname, '/student');
  assert.deepEqual(trial.rendered.at(-1), ['student', 'online_member', false]);
});

test('正式学生和免费实名学生保留知识卡、题目直达参数并能从题库打开答疑', () => {
  for (const membershipStatus of ['free', 'active']) {
    const actor = { role:'student', studentId:'named-student', accountId:'named-account', user_scene:'online_member', membershipStatus };
    for (const path of ['/knowledge?stage=senior&card=chapter1', '/qbank?subject=math&qId=local-1']) {
      const { route, window, rendered } = browser(path, actor);
      assert.equal(window.location.pathname + window.location.search, path);
      route.navigateModule('deeptutor');
      assert.equal(window.location.pathname, '/deeptutor');
      assert.deepEqual(rendered.at(-1), ['deeptutor']);
    }
  }
});

test('P1-02 旧分享链接保留卡号和题号，兼容 qId 大小写和尾斜线，返回时清理两种题号', () => {
  for (const membershipStatus of ['free','active']) {
    const actor = { role:'student', studentId:'s', accountId:'a', membershipStatus };
    for (const [url, path, key] of [['/?card=shared','/knowledge','card'],
      ['/student?stage=senior&subject=math&qId=shared','/qbank','qid'], ['/qbank/?qId=shared','/qbank','qid']]) {
      const { window } = browser(url, actor);
      assert.equal(window.location.pathname, path);
      assert.equal(window.CommandPalette.readState()[key], 'shared');
      const clean = window.CommandPalette.urlWith({ qid:'', card:'' });
      assert.equal(clean.searchParams.has('qId'), false);
      assert.equal(clean.searchParams.has('qid'), false);
    }
  }
});

test('业务请求 401 后先核对会话，表单错误、403、断网都不触发失效处理', async () => {
  const events = [];
  let sessionStatus = 200;
  let probes = 0;
  const window = { dispatchEvent: event => events.push(event) };
  const fetch = async path => {
    if (path === '/api/auth/session') {
      probes++;
      if (sessionStatus === 0) throw new Error('offline');
      return Response.json({ ok:sessionStatus === 200, role:'admin', accountId:'test-admin' }, { status:sessionStatus });
    }
    return Response.json({ error:'denied' }, { status:path.endsWith('forbidden') ? 403 : 401 });
  };
  vm.runInNewContext(apiSource, { window, fetch, AbortController, CustomEvent, setTimeout, clearTimeout });
  const api = window.MingshiV2Api;
  await api.restoreSessionAuth();
  await assert.rejects(api.requestJson('/api/admin/password'), { status:401 });
  await assert.rejects(api.requestJson('/api/admin/forbidden'), { status:403 });
  assert.equal(probes, 1);
  for (sessionStatus of [200, 0, 503, 401]) {
    await assert.rejects(api.requestJson('/api/admin/example'), { status:401 });
    await new Promise(resolve => setImmediate(resolve));
    assert.equal(events.length, sessionStatus === 401 ? 1 : 0);
    assert.equal(Boolean(api.getSessionAuth()), sessionStatus !== 401);
  }
  assert.equal(events[0].type, 'mrxu-session-expired');
  assert.equal(events[0].detail.role, 'admin');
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
