// 考点消灯学习平台 (mrxu.uk) · 应用编排入口
(() => {
  'use strict';

  const $ = id => document.getElementById(id);
  const sceneConfigs = Object.freeze(Object.fromEntries([
    ['guest_landing', 'guest_landing', '招生自检首页', '', '/'],
    ['junior_burst', 'weekend_burst', '初中单科爆破', 'junior', '/burst'],
    ['senior_burst', 'weekend_burst', '高中单科爆破', 'senior', '/burst'],
    ['senior_full', 'full_time', '高中全脱产', 'senior', '/full-time'],
    ['art_full', 'full_time', '艺考生全脱产', 'art_culture', '/full-time'],
    ['zhongkao_full', 'full_time', '中考冲刺全脱产', 'junior', '/full-time'],
    ['online_member', 'online_member', '自主提分检测', '', '/'],
    ['qbank_practice', 'qbank_practice', '九维题库刷题', '', '/']
  ].map(([category, family, label, stage, path]) => [category, Object.freeze({
    category, family, label, stage, path,
    studyMode: family === 'full_time' ? 'full_time' : 'part_time',
    canUseFaceToFace: ['full_time', 'weekend_burst'].includes(family),
    allowJuniorMathBridge: ['senior_burst', 'senior_full', 'art_full'].includes(category)
  })])));
  const scenes = Object.freeze(Object.fromEntries(Object.values(sceneConfigs).map(({ category, label }) => [category, label])));
  const sceneAliases = Object.freeze({ weekend_burst: 'senior_burst', full_time: 'art_full', gaokao_full: 'senior_full' });
  const entryScenes = Object.freeze({ '/burst': 'senior_burst', '/full-time': 'art_full' });
  const isolatedRoles = new Set(['teacher', 'parent']);
  const workspaceRoles = new Set(['admin', 'teacher', 'student', 'parent']);
  const steps = new Set(['planner', 'lights', 'daily', 'exam']);
  const studentLibrary = new Set(['qbank', 'knowledge', 'deeptutor']);
  const modulesInUrl = new Set([...steps, 'home', 'dashboard', 'quick-test', 'battle-report', 'acceptance', 'member', 'admin', 'qbank', 'knowledge', 'deeptutor']);
  let activeScene = 'guest_landing';
  let sceneCategory = 'guest_landing';
  let session = null;
  let demoView = '';
  let publicHome = false;
  let changingRoute = false;
  let redeemAfterLogin = new URLSearchParams(window.location?.search).get('redeem') === '1';
  const parentIntent = new URLSearchParams();
  const entryParams = new URLSearchParams(window.location?.search);
  const bindCodes = entryParams.getAll('code');
  if (bindCodes.length === 1 && /^[a-z0-9]{6}$/i.test(bindCodes[0])) parentIntent.set('code', bindCodes[0].toUpperCase());
  if (entryParams.get('sign') === 'weekly') {
    parentIntent.set('sign', 'weekly');
    const studentId = entryParams.get('studentId');
    if (/^[a-z0-9_-]{1,128}$/i.test(studentId || '')) parentIntent.set('studentId', studentId);
    const periodStart=entryParams.get('periodStart'),reportVersion=entryParams.get('reportVersion');
    if (/^\d{4}-\d\d-\d\d$/.test(periodStart||''))parentIntent.set('periodStart',periodStart);
    if (/^[a-f0-9]{64}$/.test(reportVersion||''))parentIntent.set('reportVersion',reportVersion);
  }
  function parentEntry() {
    const query = new URLSearchParams(parentIntent);
    if (redeemAfterLogin) query.set('redeem', '1');
    return '/parent' + (query.size ? '?' + query : '');
  }
  let juniorStatsSession = null;
  const openedLagDialogs = new Set();

  const canSwitchScenes = () => session?.role === 'admin';
  const canonicalScene = scene => Object.hasOwn(sceneConfigs, scene) ? scene : Object.hasOwn(sceneAliases, scene) ? sceneAliases[scene] : '';
  const getSceneConfig = (category = sceneCategory) => sceneConfigs[canonicalScene(category)];
  const artLearningScope = (account = session) => window.MingshiV2Api?.getArtLearningScope?.(account) || null;
  const canUseStudentLibrary = module => session?.role === 'student' && !session.trial && !session.anonymousCourse &&
    studentLibrary.has(module) && (session.accountId && session.studentId ||
      module !== 'deeptutor' && session.membershipStatus === 'free' && !artLearningScope()?.internal);
  function getEffectiveSceneConfig(art = artLearningScope()) {
    const preset = getSceneConfig();
    return art && preset.stage !== 'art_culture' ? { ...preset, stage: 'art_culture' } : preset;
  }
  const isStudentScene = scene => ['online_member', 'full_time', 'weekend_burst', 'qbank_practice'].includes(scene);
  const defaultModule = () => session?.role === 'student' || demoView === 'student' ? 'dashboard'
    : activeScene === 'guest_landing' ? 'home' : activeScene === 'qbank_practice' ? 'qbank' : 'planner';

  function parseRoute() {
    const [first, second, third, fourth] = window.location.hash.replace(/^#\/?/, '').split(/[/?]/);
    const path = window.location.pathname.replace(/\/$/, '') || '/';
    const requestedRole = path.split('/')[1];
    if (session?.role === 'student') {
      if (canUseStudentLibrary(requestedRole)) return { module: requestedRole };
      // Older share URLs placed ?card=… or ?qid=… on the app shell.
      const linked = ['/', '/index.html', '/student'].includes(path) && window.CommandPalette?.currentTarget?.();
      const destination = linked && (linked.type === 'card' ? 'knowledge' : 'qbank');
      if (canUseStudentLibrary(destination)) {
        const params = new URLSearchParams();
        for (const [key, value] of Object.entries({ band:linked.band, sub:linked.subject, node:linked.node,
          [linked.type === 'card' ? 'card' : 'qid']:linked.id })) if (value) params.set(key, value);
        window.history.replaceState(null, '', '/' + destination + '?' + params);
        return { module:destination };
      }
      return { module:'dashboard' };
    }
    if (workspaceRoles.has(requestedRole) && requestedRole !== session?.role) {
      if (!session) return { publicHome: true };
      window.history.replaceState(null, '', session.redirectTo);
      return session.role === 'admin' ? { module: 'admin' } : {};
    }
    if (path === '/' && new URLSearchParams(window.location.search).get('module') === 'member') {
      if (artLearningScope()) return { module: 'dashboard' };
      return session?.role === 'student' ? { module: 'member' } : { publicHome: true };
    }
    if (path === '/' && !first && artLearningScope()) return { module: 'dashboard' };
    if (path === '/' && (!first || window.WYJHome?.anchors.includes(first))) return { publicHome: true };
    if (path === '/login' || path === '/register') return { publicHome: true };
    if (path === '/knowledge') return { module: 'knowledge' };
    if (path === '/qbank') return { module: 'qbank' };
    if (path === '/deeptutor') return { module: 'deeptutor' };
    if ((path === '/student'||path==='/student/cockpit'&&document.querySelector?.('meta[name="five-desk"]')) && !first && session?.role === 'student') return { module: 'dashboard' };
    if (first === 'demo') return { demo: second, scene: canonicalScene(third), module: fourth };
    if (path === '/admin' && (!first || first === 'direct-grant')) return { module: 'admin' };
    const canonical = canonicalScene(first);
    if (canonical) return { scene: canonical, module: second };
    return { scene: entryScenes[path] || '', module: modulesInUrl.has(first) ? first : '' };
  }

  function portalRole() {
    if (isolatedRoles.has(session?.role)) return session.role;
    return canSwitchScenes() && isolatedRoles.has(demoView) ? demoView : '';
  }

  function resolveModule(mod) {
    if (session?.role === 'student' && !canUseStudentLibrary(mod)) return 'dashboard';
    if (mod === 'knowledge') return mod;
    if (mod === 'deeptutor') {
      if (session?.role === 'admin') return 'admin';
      return !session || session.role === 'student' ? mod : defaultModule();
    }
    if (mod === 'dashboard' && (session?.role === 'student' || demoView === 'student')) return mod;
    if (!session && activeScene === 'qbank_practice') return 'qbank';
    if (mod === 'home' && !session && activeScene === 'guest_landing') return mod;
    if (mod === 'qbank') return mod;
    if (steps.has(mod)) return mod;
    if (mod === 'admin' && session?.role === 'admin') return mod;
    if (mod === 'quick-test' && ['guest_landing', 'online_member', 'weekend_burst', 'qbank_practice'].includes(activeScene)) return mod;
    if (mod === 'member' && session?.role === 'student') return artLearningScope() ? 'dashboard' : mod;
    if (mod === 'acceptance' && ['full_time', 'weekend_burst'].includes(activeScene)) return mod;
    if (mod === 'battle-report' && activeScene !== 'guest_landing') return mod;
    return defaultModule();
  }

  function getRouteHash(mod) {
    if (session?.role === 'student') return '';
    if (mod === 'member') return '';
    if (['knowledge', 'qbank', 'deeptutor'].includes(mod) || (mod === 'dashboard' && session?.role === 'student')) return '';
    if (portalRole()) return canSwitchScenes() ? `#/demo/${portalRole()}` : '';
    const route = resolveModule(mod);
    if (route === 'admin') return window.location.pathname === '/admin' && window.location.hash === '#direct-grant' ? '#direct-grant' : '#/admin';
    if (demoView === 'student') return `#/demo/student/${sceneCategory}${route === defaultModule() ? '' : `/${route}`}`;
    return `#/${sceneCategory}${route === defaultModule() ? '' : `/${route}`}`;
  }

  function syncRouteLocation(module, push) {
    if (session?.role === 'student' && !canUseStudentLibrary(module)) {
      const current = window.location;
      const params = new URLSearchParams(current.search);
      const task = params.get('task');
      const diagId = params.get('diagId');
      const query = new URLSearchParams();
      if (current.pathname === '/student' && ['report','handouts','resources','review','lights'].includes(params.get('view'))) query.set('view', params.get('view'));
      if(current.pathname==='/student')copyExamIntent(params,query);
      if (['art-100d', 'art-120d', 'art-weekly', 'first-practice'].includes(task)) query.set('task', task);
      if (/^diag_[a-f0-9]{32}$/i.test(diagId || '')) query.set('diagId', diagId);
      if(current.pathname.startsWith('/student/cockpit')&&document.querySelector?.('meta[name="five-desk"]'))return;
      const destination = '/student' + (query.size ? `?${query}` : '');
      if (current.pathname + current.search + current.hash !== destination) window.history.replaceState(null, '', destination);
      return;
    }
    const hash = getRouteHash(module);
    const portal = portalRole();
    const path = module === 'member' ? '/' : ['knowledge', 'qbank', 'deeptutor'].includes(module) ? '/' + module
      : portal ? canSwitchScenes() ? '/admin' : `/${portal}` : module === 'admin' ? '/admin'
        : module === 'dashboard' && session?.role === 'student' ? '/student' : getSceneConfig().path;
    const search = new URLSearchParams((window.location.pathname === path || window.location.pathname === path + '/') ? window.location.search : '');
    if (module === 'member') search.set('module', 'member');
    else if (search.get('module') === 'member') search.delete('module');
    const query = search.size ? '?' + search.toString() : '';
    if ((window.location.pathname === path && window.location.hash === hash && window.location.search === query)
      || (!push && !session && !window.location.hash && path === '/' && window.location.pathname === '/')) return;
    window.history[push ? 'pushState' : 'replaceState'](null, '', `${path}${query}${hash}`);
  }

  function applyRoute({ scene, module, demo, publicHome: showPublicHome = false } = {}, { push = false } = {}) {
    const store = window.MingshiV2Store;
    if (changingRoute) return;
    changingRoute = true;
    try {
      publicHome = showPublicHome && session?.role !== 'student';
      if (publicHome) {
        sceneCategory = activeScene = 'guest_landing';
        demoView = '';
        store.applySceneContext?.({ activeScene, sceneCategory, scenePreview: true });
        if (store.getState().activeModule !== 'home') store.setActiveModule('home', { skipHashSync: true });
        renderApp();
        return;
      }
      const requestedScene = canonicalScene(scene);
      demoView = canSwitchScenes() && (isolatedRoles.has(demo) || demo === 'student') ? demo
        : canSwitchScenes() && requestedScene && requestedScene !== 'guest_landing' && module !== 'admin' ? 'student' : '';
      if (portalRole()) {
        sceneCategory = activeScene = 'guest_landing';
        store.applySceneContext?.({ activeScene, sceneCategory, scenePreview: true });
        const activeModule = module === 'knowledge' || (module === 'qbank' && session?.role === 'parent') ? module : 'home';
        if (activeModule !== store.getState().activeModule) store.setActiveModule(activeModule, { skipHashSync: true });
        syncRouteLocation(activeModule === 'home' ? '' : activeModule, push);
      } else {
      const art = artLearningScope();
      const assigned = canonicalScene(session?.user_scene || session?.learnerCategory);
      const accountScene = art?.internal ? 'art_full' : assigned && assigned !== 'guest_landing' ? assigned : 'online_member';
      if (!session) sceneCategory = requestedScene || (module === 'qbank' ? 'qbank_practice' : sceneCategory);
      else if (canSwitchScenes()) sceneCategory = requestedScene || (sceneCategory !== 'guest_landing' ? sceneCategory : accountScene);
      else sceneCategory = accountScene;
      const scenePreset = getEffectiveSceneConfig(art);
      activeScene = scenePreset.family;
      const requestedModule = module || (requestedScene === 'qbank_practice' ? 'qbank' : undefined);
      const activeModule = describeAdminRoute(requestedModule) || resolveModule(requestedModule || defaultModule());
      const scenePreview = !['admin', 'qbank', 'knowledge'].includes(activeModule)
        && (!session ? steps.has(activeModule) : canSwitchScenes())
        && (activeScene !== 'guest_landing' || steps.has(activeModule));
      const ownScene = session && !canSwitchScenes();
      const burstSubjects = scenePreset.stage === 'junior' ? (ownScene ? ['math'] : ['cn','math','en','phys','chem'])
        : (window.MingshiV2Data?.SUBJECT_ORDER?.senior || []).map(subject => subject.key);
      let effectiveLockedStage = scenePreset.stage;
      let effectiveSceneSubjects = activeScene === 'weekend_burst' ? burstSubjects : [];
      let enforceSubjectScope = activeScene === 'weekend_burst';
      if (ownScene) {
        const normalizeBandStage = b => b === 'art' ? 'art_culture' : ['junior', 'senior', 'art_culture'].includes(b) ? b : '';
        const nowIso = new Date().toISOString();
        const activeGrants = (Array.isArray(session.subscriptions) ? session.subscriptions : [])
          .filter(g => g && g.active !== false && (!g.expiresAt || g.expiresAt > nowIso));
        if (art) {
          effectiveLockedStage = 'art_culture';
        } else if (!effectiveLockedStage) {
          const grantBands = [...new Set(activeGrants.map(g => normalizeBandStage(g.allowedBand)).filter(Boolean))];
          effectiveLockedStage = grantBands.length === 1 ? grantBands[0] : normalizeBandStage(session.stage || session.gradeBand);
        }
        const enrolled = Array.isArray(session.enrolledSubjects) && session.enrolledSubjects.length
          ? session.enrolledSubjects
          : Array.isArray(session.allowedSubjectKeys) && session.allowedSubjectKeys.length
            ? session.allowedSubjectKeys : [];
        if (art) {
          effectiveSceneSubjects = art.subjectKeys;
          enforceSubjectScope = art.subjectKeys.length > 0;
        } else if (session.scopedMembership) {
          const band = effectiveLockedStage === 'art_culture' ? 'art' : effectiveLockedStage;
          const matching = activeGrants.filter(g => g.allowedBand === 'all' || (band && g.allowedBand === band));
          const hasStageWide = matching.some(g => ['all_subjects', 'full_sprint'].includes(g.scopeType) && g.allowedSubject == null);
          if (hasStageWide) {
            effectiveSceneSubjects = enrolled;
            enforceSubjectScope = enrolled.length > 0;
          } else {
            const granted = [...new Set(matching.map(g => g.allowedSubject).filter(Boolean))];
            const narrowed = enrolled.length ? enrolled.filter(s => granted.includes(s)) : granted;
            effectiveSceneSubjects = narrowed.length ? narrowed : granted;
            enforceSubjectScope = effectiveSceneSubjects.length > 0;
          }
        } else if (activeScene === 'weekend_burst') {
          effectiveSceneSubjects = enrolled.length ? enrolled : burstSubjects;
          enforceSubjectScope = true;
        } else if (enrolled.length) {
          effectiveSceneSubjects = enrolled;
          enforceSubjectScope = true;
        }
      }
      store.applySceneContext?.({
        activeScene,
        sceneCategory,
        scenePreset,
        lockedStage: effectiveLockedStage,
        studentId: session?.studentId,
        studentAlias: session?.studentAlias,
        stage: effectiveLockedStage || session?.stage,
        sceneSubjects: art ? art.subjectKeys : effectiveSceneSubjects,
        enforceSubjectScope,
        preferredSubject: art ? (art.subjectKeys[0] || 'cn') : effectiveSceneSubjects[0] || (activeScene === 'weekend_burst' ? (ownScene && session.subjectKeys?.[0] || 'math') : ''),
        scenePreview
      });
      if (activeModule !== store.getState().activeModule) store.setActiveModule(activeModule, { skipHashSync: true });
      syncRouteLocation(activeModule, push);
      }
    } finally {
      changingRoute = false;
    }
    renderApp();
  }

  function describeAdminRoute(requestedModule) {
    return canSwitchScenes() && !demoView && !requestedModule ? 'admin' : '';
  }

  function selectDemo(role) {
    if (!canSwitchScenes()) return;
    if (role === 'admin') return openAdmin();
    if (role === 'student') {
      applyRoute({ scene: sceneCategory === 'guest_landing' ? 'art_full' : sceneCategory, demo: 'student' }, { push: true });
    } else if (isolatedRoles.has(role)) applyRoute({ demo: role }, { push: true });
    window.scrollTo(0, 0);
  }

  function selectScene(scene) {
    if ((session && !canSwitchScenes()) || !canonicalScene(scene)) return;
    applyRoute({ scene }, { push: true });
    window.scrollTo(0, 0);
    ($('v2WorkspaceTitle') || $('v2ModuleRoot'))?.focus({ preventScroll: true });
  }

  function goHome() {
    if (portalRole()) return canSwitchScenes() ? openAdmin() : applyRoute({}, { push: true });
    if (canSwitchScenes() && !demoView) return openAdmin();
    window.MingshiV2Store.returnFromJuniorMathBridge?.();
    const home = session ? (isStudentScene(activeScene) ? sceneCategory : 'online_member') : 'guest_landing';
    applyRoute({ scene: home }, { push: true });
    window.scrollTo(0, 0);
  }

  function openDemo() {
    applyRoute({ scene: 'art_full', module: 'lights' }, { push: true });
    window.scrollTo(0, 0);
  }

  function openQuickTest() {
    if (session && !canSwitchScenes()) return navigateModule('lights', { foundationMethod: 'quiz' });
    applyRoute({ scene: 'guest_landing', module: 'quick-test' }, { push: true });
    window.scrollTo(0, 0);
  }

  function openQbank() {
    if (session && !canSwitchScenes()) navigateModule('qbank');
    else selectScene('qbank_practice');
  }

  function openKnowledge() {
    navigateModule('knowledge');
  }

  function openQbankLights(options) {
    if (!session) return openLogin();
    if (session.role === 'student') {
      const store = window.MingshiV2Store;
      if (options?.subjectKey) store.setSelectedSubject(options.subjectKey);
      if (options?.lightFilter) store.setLightFilter(options.lightFilter);
      return navigateStudentView('lights');
    }
    window.MingshiV2Store.openQbankLights(options);
    window.scrollTo(0, 0);
    $('v2WorkspaceTitle')?.focus({ preventScroll: true });
  }

  function openLogin() {
    const login = $('authModalBackdrop');
    if (login && !login.open) login.showModal();
  }

  function openRedemptionLogin() {
    redeemAfterLogin = true;
    openLogin();
  }

  function resumeRedemption() {
    if (!workspaceReady || !redeemAfterLogin || !['student', 'parent'].includes(session?.role)) return;
    redeemAfterLogin = false;
    if (session.role === 'parent') return;
    openMembership({ manual: true, redeem: true });
  }

  const registrationGrades = {
    junior: ['初一', '初二', '初三'],
    senior: ['高一', '高二', '高三', '复读'],
    art: ['高一', '高二', '高三', '复读']
  };

  function updateRegistrationStage(form) {
    const stage = form.elements.gradeBand.value;
    const grade = form.elements.gradeLabel;
    const gradeChoices = registrationGrades[stage] || [];
    const previous = grade.value;
    const previousStage = grade.dataset.stage;
    grade.dataset.stage = stage;
    grade.replaceChildren(new Option('请选择年级', ''), ...gradeChoices.map(label => new Option(label, label)));
    grade.value = stage === previousStage ? previous : '';
    grade.disabled = !stage;
    form.querySelector('[data-register-grade]').inert = !stage;
    const artNote = form.querySelector('[data-art-registration-note]');
    if (artNote) artNote.hidden = stage !== 'art';
    form.querySelector('[data-register-subjects]').inert = stage !== 'senior';
    for (const input of form.elements.subjectKeys) {
      input.disabled = stage !== 'senior';
      if (input.disabled) input.checked = false;
    }
  }

  function openRegistration() {
    const dialog = $('accountRegisterDialog');
    if (!dialog || dialog.open) return;
    const query = new URLSearchParams(location.search);
    const grade = ['junior', 'senior', 'art'].find(value => query.get('track') === value ||
      query.get('from') === value || query.get('from') === value + '.mrxu.uk');
    const form = $('accountRegisterForm');
    if (grade && !form.elements.gradeBand.value) form.elements.gradeBand.value = grade;
    updateRegistrationStage(form);
    dialog.showModal();
  }

  function diagnosisId() {
    const query = new URLSearchParams(location.search).get('diagId');
    const cookie = document.cookie.match(/(?:^|;\s*)mrxu_enrollment_diag=(diag_[a-f0-9]{32})(?:;|$)/i)?.[1];
    return [query, cookie].find(value => /^diag_[a-f0-9]{32}$/i.test(value || '')) || '';
  }

  function clearDiagnosis() {
    const url = new URL(location.href);
    url.searchParams.delete('diagId');
    url.searchParams.delete('from');
    history.replaceState(history.state, '', url);
    if (location.hostname === 'mrxu.uk' || location.hostname.endsWith('.mrxu.uk')) {
      document.cookie = 'mrxu_enrollment_diag=; Domain=.mrxu.uk; Path=/; Max-Age=0; SameSite=Lax; Secure';
    }
  }

  async function claimIncomingDiagnosis() {
    const diagId = diagnosisId();
    if (session?.role !== 'student' || !diagId) return;
    try {
      await window.MingshiV2Api.requestJson('/api/v1/enrollment/claim-diagnosis', { method: 'POST', body: { diagId } });
      clearDiagnosis();
      toast('试卷诊断已保存到学员档案。', 'success');
    } catch (_) {
      // A claim can also be completed from the original diagnosis page.
    }
  }

  function openMembership(options = {}) {
    if (session && !options.trialSubject && !options.manual) return;
    if (session && !['student', 'parent'].includes(session.role)) return;
    if (artLearningScope() && options.manual !== true) return;
    window.MingshiV2Modules.ModuleMember.open(options);
  }

  function openAdmin() {
    if (session?.role === 'admin') {
      applyRoute({ module: 'admin' }, { push: true });
      window.scrollTo(0, 0);
      $('v2WorkspaceTitle')?.focus({ preventScroll: true });
    }
  }

  // Use the same URL and account checks for workspace tabs, deep links and history.
  const studentPaths = Object.freeze({
    today: '/student', handouts: '/student?view=handouts',
    resources:'/student?view=resources', review:'/student?view=review',
    lights:'/student?view=lights',
    knowledge: '/knowledge', qbank: '/qbank', report: '/student?view=report'
  });

  function navigateStudentView(view) {
    if (session?.role !== 'student' || !Object.hasOwn(studentPaths, view)) return;
    if (studentLibrary.has(view) && !canUseStudentLibrary(view)) return;
    const { pathname, search, hash } = window.location;
    const path = view==='today'&&document.querySelector?.('meta[name="five-desk"]')?'/student/cockpit':studentPaths[view];
    if (pathname + search + hash !== path) window.history.pushState(null, '', path);
    applyRoute(parseRoute());
    window.scrollTo(0, 0);
    if (view !== 'handouts') ($('v2WorkspaceTitle') || $('kbHubTitle') || $('v2ModuleRoot'))?.focus({ preventScroll: true });
  }

  function navigateModule(module, options) {
    if (session?.role === 'student' && !canUseStudentLibrary(module) && !(module === 'member' && !artLearningScope()?.internal)) {
      return applyRoute({ module: 'dashboard' });
    }
    if (module === 'member') return openMembership({ manual: true });
    if (module === 'deeptutor') {
      if (session && session.role !== 'student') return;
      applyRoute({ module }, { push: true });
      window.scrollTo(0, 0);
      if (!options?.focusQuestion) $('v2ModuleRoot')?.focus({ preventScroll: true });
      return;
    }
    if (module === 'knowledge') {
      applyRoute({ module, demo: demoView }, { push: true });
      window.scrollTo(0, 0);
      ($('kbHubTitle') || $('v2ModuleRoot'))?.focus({ preventScroll: true });
      return;
    }
    if (module === 'qbank' && session?.role === 'parent') {
      applyRoute({ module }, { push: true });
      window.scrollTo(0, 0);
      return;
    }
    if (portalRole()) return;
    if (!session && activeScene === 'qbank_practice' && steps.has(module)) {
      applyRoute({ scene: 'online_member', module }, { push: true });
      if (options?.lightFilter) window.MingshiV2Store.setActiveModule(module, { ...options, skipHashSync: true });
      window.scrollTo(0, 0);
      $('v2WorkspaceTitle')?.focus({ preventScroll: true });
      return;
    }
    const resolved = resolveModule(module);
    const settings = resolved === 'exam' ? { examSubTab: 'targeted', ...options } : options;
    if (resolved === 'lights' && options?.foundationMethod) {
      window.MingshiV2Modules.ModuleSceneFoundation?.selectMethod(window.MingshiV2Store.getState(), options.foundationMethod);
    }
    window.MingshiV2Store.setActiveModule(resolved, { ...settings, skipHashSync: true });
    syncRouteLocation(resolved, true);
    window.scrollTo(0, 0);
    $('v2WorkspaceTitle')?.focus({ preventScroll: true });
    if (resolved === 'daily' && activeScene === 'full_time') maybeOpenLagDialog();
  }

  async function signOut() {
    try {
      await window.MingshiV2Api.logout();
      if(session?.role==='admin'){
        for(const group of ['ledger','people','panel']){
          try{sessionStorage.removeItem('mrxu.admin.'+group+'.'+(session.accountId||session.studentId));}catch{}
        }
      }
      session = null;
      demoView = '';
      $('v2ModalRoot')?.replaceChildren();
      window.location.replace('/');
    } catch (error) {
      toast(error.message || '暂时无法退出，请重试。', 'warn');
    }
  }

  // Rebuild a local destination from recognized learning identifiers only.
  function copyExamIntent(params,safe) {
    const keys=['cpExam','cpRef','cpSubject'];
    if (!keys.every(k=>params.getAll(k).length===1) ||
        !/^[A-Za-z0-9_.:-]{1,120}$/.test(params.get('cpExam')) ||
        !/^[a-f0-9]{64}$/.test(params.get('cpRef')) ||
        !/^(cn|math|en|hist|geo|politics|phys|chem|bio)$/.test(params.get('cpSubject')))return;
    safe.set('view','resources');
    for(const k of keys)safe.set(k,params.get(k));
  }
  function studentIntent(params,library='') {
    const safe=new URLSearchParams();
    copyExamIntent(params,safe);
    if(safe.has('cpExam'))return safe;
    if (['report','handouts','resources','review','lights'].includes(params.get('view'))) safe.set('view',params.get('view'));
    if (['art-100d','art-120d','art-weekly','first-practice'].includes(params.get('task'))) safe.set('task',params.get('task'));
    if (/^diag_[a-f0-9]{32}$/i.test(params.get('diagId')||'')) safe.set('diagId',params.get('diagId'));
    if (['knowledge','qbank','deeptutor'].includes(library)) {
      safe.set('library',library);
      for (const key of ['node','band','sub','card','qid']) {
        const value=params.get(key);
        if (/^[\w.:-]{1,160}$/.test(value||'')) safe.set(key,value);
      }
      if(library==='qbank'&&safe.has('qid')&&params.get('note')==='1')safe.set('note','1');
    }
    return safe;
  }

  function workspaceEntry() {
    if (session?.role === 'admin' && new URLSearchParams(location.search).get('jingjiang') === '1') return '/admin?jingjiang=1#/admin';
    if (session?.role !== 'student' || session.trial) return session.redirectTo;
    const library = location.pathname.replace(/^\/|\/$/g, '');
    if (canUseStudentLibrary(library)) return '/' + library + location.search;
    const query = new URLSearchParams(location.search);
    const intent=studentIntent(query,query.get('library'));
    if (canUseStudentLibrary(intent.get('library'))) {
      const path='/'+intent.get('library');
      intent.delete('library');
      return path+(intent.size?'?'+intent:'');
    }
    intent.delete('library');
    return intent.size ? '/student?'+intent : session.redirectTo;
  }

  function configureMembershipActions() {
    const api = window.MingshiV2Api;
    window.EnrollmentConversion?.setPaidFeatureCheck?.(() => ['student', 'admin'].includes(session?.role) && api.hasPremiumAccess());
    window.EnrollmentConversion?.setUpgradeAction?.(feature => openMembership({ feature }));
  }

  const deferredWorkspace = $('workspace-after-auth');
  let workspaceReady = !deferredWorkspace;
  let workspaceRequest;

  function entrySurface(message) {
    const main = $('v2ModuleRoot');
    main.innerHTML = '<div class="account-entry-brand"><span class="brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>考点消灯</div>' +
      '<div class="account-entry-status" role="status"></div>';
    main.querySelector('[role=status]').textContent = message;
    return main;
  }

  // Preserving execution order matters. Classic scripts inserted with async=false
  // download in parallel and run in document order. A failed load is never retried
  // in a half-initialized shell or by resubmitting the authentication form.
  async function ensureWorkspace() {
    if (workspaceReady) return true;
    if (workspaceRequest) return workspaceRequest;
    const target = entrySurface('正在打开工作台…');
    workspaceRequest = Promise.all(Array.from(deferredWorkspace.content.querySelectorAll('script[src]'), source =>
      new Promise((resolve, reject) => {
        const url = new URL(source.getAttribute('src'), location.href);
        if (url.origin !== location.origin || !/^\/(frontend|public)\//.test(url.pathname) ||
            !/^\?v=sha256-[0-9a-f]{20}$/.test(url.search)) return reject(Error('Invalid workspace asset'));
        const script = document.createElement('script');
        script.async = false;
        script.src = url.href;
        script.onload = resolve;
        script.onerror = reject;
        document.head.append(script);
      })
    )).then(() => {
      if (!window.MingshiV2Modules?.ModuleMember || !window.MingshiV2Components?.StudentHandouts) {
        throw Error('Incomplete workspace');
      }
      configureMembershipActions();
      deferredWorkspace.remove();
      workspaceReady = true;
      return true;
    }).catch(() => {
      target.innerHTML = '<section class="workbench-card" role="alert"><h2>工作台加载中断</h2>' +
        '<p>请检查网络后重新打开，无需重复提交。</p>' +
        '<button type="button" class="v2-btn v2-btn-primary" data-workspace-retry>重新打开</button></section>';
      const retry = target.querySelector('[data-workspace-retry]');
      retry.onclick = () => location.reload();
      retry.focus();
      return false;
    });
    return workspaceRequest;
  }

  function openEntryDialog(mode, path) {
    if (mode === 'register') {
      if (new URLSearchParams(location.search).get('role') === 'parent') $('parentRegisterDialog').showModal();
      else openRegistration();
    } else if (mode === 'login' || workspaceRoles.has(path.slice(1))) openLogin();
  }

  function openGuestEntry(mode, path) {
    entrySurface('');
    const dialogs = [$('authModalBackdrop'), $('accountRegisterDialog'), $('parentRegisterDialog')];
    const controller = new AbortController();
    const leave = async () => {
      if (dialogs.some(dialog => dialog.open)) return;
      controller.abort();
      if (session) return;
      if (!await ensureWorkspace() || session) return;
      applyRoute(parseRoute());
      await loadAccountData();
    };
    for (const dialog of dialogs) dialog.addEventListener('close', leave, {signal:controller.signal});
    openEntryDialog(mode, path);
  }

  async function refreshSession({ goToWorkspace = false } = {}) {
    const currentModule = window.MingshiV2Store.getState().activeModule;
    session = window.MingshiV2Api.getSessionAuth();
    if (session?.role === 'parent') return window.location.replace(parentEntry());
    if (goToWorkspace && session) {
      history.replaceState(null, '', workspaceEntry());
    }
    if (!workspaceReady && !await ensureWorkspace()) return;
    const preserve = !goToWorkspace && !(currentModule === 'member' && artLearningScope()) && (currentModule === 'knowledge' ||
      (['qbank', 'deeptutor', 'member'].includes(currentModule) && session?.role === 'student'));
    applyRoute(preserve ? { module: currentModule } : parseRoute());
    window.MingshiDownloads?.refreshList?.({ silent: true });
    await loadAccountData();
  }

  function toast(message, type = 'info') {
    const root = $('v2ToastRoot');
    if (!root) return;
    const item = document.createElement('div');
    item.className = `v2-toast ${type === 'success' ? 'is-success' : type === 'warn' ? 'is-warn' : type === 'danger' ? 'is-danger' : ''}`;
    item.textContent = String(message || '');
    root.appendChild(item);
    setTimeout(() => {
      item.remove();
    }, 4200);
  }

  function currentLagWarnings() {
    if (session?.role !== 'student' || !isStudentScene(activeScene)) return [];
    const store = window.MingshiV2Store;
    return (store.getDynamicPlanSummaries?.(getSceneConfig().stage || null) || [])
      .filter(plan => plan.lagStatus === 'warning' && (activeScene !== 'weekend_burst' || plan.subject === store.getState().selectedSubject));
  }

  function showLagPlanner(plan, result) {
    const store = window.MingshiV2Store;
    const current = store.getState().stage;
    if (current !== plan.stage && !(current === 'art_culture' && plan.stage === 'senior')) store.setStage(plan.stage);
    if (result) window.MingshiV2Modules.ModuleDynamicPlan?.activatePlan?.({ ...store.getState(), activeScene }, result);
    navigateModule('daily');
  }

  function renderLagBanner(state) {
    const root = $('v2DynamicPlanBanner');
    if (!root) return;
    const inlineDashboard = ['planner', 'knowledge'].includes(state.activeModule) || (state.activeModule === 'daily' && activeScene !== 'weekend_burst');
    const warnings = inlineDashboard || window.MingshiV2Store.getJuniorMathBridge?.() ? [] : currentLagWarnings();
    const plan = warnings[0];
    const key = plan ? JSON.stringify([plan.planId, plan.revision, plan.overdueDays, plan.impactedScore, warnings.length]) : '';
    if (root.dataset.signature === key) return;
    root.dataset.signature = key;
    if (!plan) return root.replaceChildren();
    const esc = window.MingshiV2Api.escapeHtml;
    root.innerHTML = `<aside class="shell-plan-warning" role="alert">
      <div><strong>进度滞后警示</strong>
        <span>${esc(plan.label)}滞后 ${plan.overdueDays} 天${plan.impactedScore > 0 ? `，预计影响 ${plan.impactedScore} 分` : ''}${warnings.length > 1 ? `，共 ${warnings.length} 科待处理` : ''}。</span></div>
      <button type="button" class="v2-btn v2-btn-sm" data-review-dynamic-lag>查看排期与调整</button>
    </aside>`;
    root.querySelector('[data-review-dynamic-lag]').addEventListener('click', () => showLagPlanner(plan));
  }

  function maybeOpenLagDialog() {
    if (session?.role === 'student') return;
    const store = window.MingshiV2Store;
    const state = store.getState();
    const plan = currentLagWarnings()[0];
    if (!plan?.planId || store.getJuniorMathBridge?.() || document.querySelector('dialog[open]') ||
      (activeScene === 'full_time' && store.isRuminationRequiredNow()) || state.activeModule === 'planner') return;
    const key = [session.studentId, plan.planId, plan.revision].join(':');
    if (openedLagDialogs.has(key)) return;
    openedLagDialogs.add(key);
    const owner = session.studentId;
    const esc = window.MingshiV2Api.escapeHtml;
    const dialog = document.createElement('dialog');
    dialog.className = 'shell-plan-lag-dialog';
    dialog.setAttribute('aria-labelledby', 'shellLagDialogTitle');
    dialog.innerHTML = `<div>
      <h2 id="shellLagDialogTitle">进度滞后警示</h2>
      <p>${esc(plan.label)}滞后 <strong>${plan.overdueDays} 天</strong>${plan.impactedScore > 0 ? `，预计影响 <strong>${plan.impactedScore} 分</strong>` : ''}。</p>
      ${plan.overdueNodeTitles.length ? `<p>待过关考点</p><ul>${plan.overdueNodeTitles.map(title => `<li>${esc(title)}</li>`).join('')}</ul>` : ''}
      <div class="shell-plan-lag-actions">
        <button type="button" data-plan-popup-choice="catchup" class="v2-btn v2-btn-primary">保目标 · 补齐进度</button>
        <button type="button" data-plan-popup-family class="v2-btn">查看降目标确认流程</button>
        <button type="button" data-close-plan-popup class="v2-btn v2-btn-sm">稍后处理</button>
      </div>
      <p role="status" data-plan-popup-status></p>
    </div>`;
    dialog.querySelector('[data-close-plan-popup]').onclick = () => dialog.close();
    dialog.querySelector('[data-plan-popup-family]').onclick = () => {
      dialog.close();
      navigateModule('battle-report');
    };
    const controls = [...dialog.querySelectorAll('[data-plan-popup-choice]')];
    for (const button of controls) button.onclick = async () => {
      if (session?.studentId !== owner) return dialog.close();
      controls.forEach(control => { control.disabled = true; });
      const status = dialog.querySelector('[data-plan-popup-status]');
      try {
        const result = await window.MingshiV2Api.requestJson('/api/plan/resolve-lag', {
          method: 'POST', body: { planId: plan.planId, stage: plan.stage, subject: plan.subject,
            expectedRevision: plan.revision, expectedRevisions: plan.subjectRevisions, choice: button.dataset.planPopupChoice }
        });
        if (session?.studentId !== owner) return;
        store.syncDynamicPlans(result);
        dialog.close();
        showLagPlanner(plan, result);
        toast(result.message || '排期已更新。', 'success');
      } catch (error) {
        status.textContent = error.message || '排期调整未保存，请在今日计划中重试。';
      } finally {
        controls.forEach(control => { control.disabled = false; });
      }
    };
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function renderMath(el, retryCount = 0) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true }
          ],
          throwOnError: false,
          strict: false,
          ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
        });
      } catch (_) {}
      return;
    }
    if (retryCount < 8) {
      setTimeout(() => renderMath(el, retryCount + 1), 250);
    }
  }

  function renderApp() {
    const store = window.MingshiV2Store;
    const scenePreset = getEffectiveSceneConfig();
    const portal = publicHome ? '' : portalRole();
    const inKnowledge = store.getState().activeModule === 'knowledge';
    const inParentQbank = portal === 'parent' && store.getState().activeModule === 'qbank';
    const studentToday = session?.role === 'student' && store.getState().activeModule === 'dashboard';
    const state = { ...store.getState(), activeScene, sceneCategory, scenePreset, lockedStage: scenePreset.stage,
      ...(studentToday ? { activeModule: 'dashboard', studentView: new URLSearchParams(window.location.search).get('view') } : {}),
      ...(portal && !inKnowledge && !inParentQbank ? { activeModule: portal, scenePreview: Boolean(demoView) } : {}) };
    const bridge = store.getJuniorMathBridge?.();
    const inDeepTutor = state.activeModule === 'deeptutor';
    const layout = publicHome ? 'landing' : inDeepTutor ? 'deeptutor' : inKnowledge ? 'knowledge' : inParentQbank ? 'qbank-public' : portal ? 'role-portal' : state.activeModule === 'dashboard' ? 'student-dashboard'
      : state.activeModule === 'qbank' ? 'qbank-public' : session ? 'workspace' : state.activeModule === 'home' ? 'landing'
      : state.activeModule === 'quick-test' ? 'quick-entry' : 'demo';
    const shell = $('v2AppShell');
    shell.dataset.layout = layout;
    shell.dataset.sceneCategory = sceneCategory;
    shell.dataset.accountRole = session?.role || 'guest';
    shell.dataset.juniorBridge = String(Boolean(bridge));

    const components = window.MingshiV2Components;
    const moduleRoot = $('v2ModuleRoot');
    const cycleRoot = $('v2ArtCycleRoot');
    if (state.activeModule !== 'qbank') window.MingshiV2Modules.ModuleQbank?.unmount?.();
    if (studentToday && components.StudentToday) {
      if (!shell.hasAttribute('data-student-today')) {
        shell.setAttribute('data-student-today', '');
        const status = $('v2StatusBarRoot');
        status.replaceChildren();
        delete status.dataset.signature;
        window.MingshiV2Modules.ModuleKnowledge?.unmount();
        window.MingshiV2Modules.ModuleDeepTutor?.unmount();
        window.MingshiV2Modules.ModuleStudentDashboard?.unmount();
      }
      components.TopNav.render($('v2TopNavRoot'), state);
      components.WorkbenchNotices?.render($('v2WorkbenchNoticeRoot'), session, state);
      if (moduleRoot) moduleRoot.dataset.activeModule = 'dashboard';
      const art = components.ArtStudyCycle?.mountToday(cycleRoot, state, session);
      components.ArtMock?.mountStudent($('v2ArtMockRoot'), state, session, { entry: false });
      $('v2GuestFooter')?.classList.add('hidden');
      const legalFooter = $('v2WorkspaceLegalFooter');
      if (legalFooter) {
        legalFooter.classList.toggle('hidden', false);
        window.MrxuLegal?.hydrate?.(legalFooter);
      }
      components.StudentToday.render(moduleRoot, state, session, art);
      const five=document.querySelector?.('meta[name="five-desk"]')&&location.pathname.startsWith('/student/cockpit');
      if(five&&art&&!art.freeArt){
        const url=location.href;
        import('/frontend/components/five-desk.js').then(({mountFive})=>{
          if(location.href===url&&session?.role==='student')mountFive(moduleRoot,art,session,store);
        }).catch(()=>moduleRoot.removeAttribute('data-five-active'));
      }else moduleRoot.removeAttribute?.('data-five-active');
      return;
    }
    if (shell.hasAttribute('data-student-today')) {
      shell.removeAttribute('data-student-today');
      components.StudentToday?.close?.();
      components.ArtStudyCycle?.mountToday(cycleRoot, state, null);
    }

    window.MingshiV2Components.TopNav.render($('v2TopNavRoot'), state);
    window.MingshiV2Components.WorkbenchNotices?.render($('v2WorkbenchNoticeRoot'), session, state);
    if (session?.role !== 'student' || session.trial) window.MingshiV2Components.StatusBar.render($('v2StatusBarRoot'), state);
    renderLagBanner(state);
    const cycle = window.MingshiV2Components.ArtStudyCycle;
    const student = publicHome ? null : session;
    cycle?.mount($('v2ArtCycleRoot'), state, student, state.activeModule === 'dashboard');
    window.MingshiV2Components.ArtMock?.mountStudent($('v2ArtMockRoot'), state, student, { entry: !cycle?.eligible(state, student) });
    const mainPortal = ['mrxu.uk', 'www.mrxu.uk'].includes(window.location.hostname);
    $('v2GuestFooter')?.classList.toggle('hidden', mainPortal || layout !== 'landing');
    const showWorkspaceLegal = !publicHome && (session?.role === 'student' || portal === 'parent' || demoView === 'student' || demoView === 'parent');
    const legalFooter = $('v2WorkspaceLegalFooter');
    if (legalFooter) {
      legalFooter.classList.toggle('hidden', !showWorkspaceLegal);
      if (showWorkspaceLegal) window.MrxuLegal?.hydrate?.(legalFooter);
    }

    if (!moduleRoot) return;
    moduleRoot.dataset.activeModule = state.activeModule;
    const modules = window.MingshiV2Modules;
    if (!inKnowledge) modules.ModuleKnowledge?.unmount();
    if (!inDeepTutor) modules.ModuleDeepTutor?.unmount();
    if (state.activeModule !== 'dashboard') modules.ModuleStudentDashboard?.unmount();
    if (inDeepTutor) {
      modules.ModuleDeepTutor.render(moduleRoot, state);
    } else if (inKnowledge) {
      modules.ModuleKnowledge.render(moduleRoot, state);
    } else if (portal === 'teacher') {
      modules.ModuleTeacherPortal?.render(moduleRoot, { demo: Boolean(demoView) });
    } else if (portal === 'parent' && !inParentQbank) {
      modules.ModuleParentPortal?.render(moduleRoot, state, { demo: Boolean(demoView) });
    } else if (state.activeModule === 'home') {
      window.MingshiV2Components.TopNav.renderLandingEntries(moduleRoot, state);
    } else if (state.activeModule === 'qbank') {
      modules.ModuleQbank.render(moduleRoot, state);
    } else if (isStudentScene(activeScene) && (steps.has(state.activeModule) || ['dashboard','acceptance','battle-report'].includes(state.activeModule))) {
      const workspaceScene = activeScene === 'qbank_practice' ? 'online_member' : activeScene;
      modules.ModuleSceneWorkspaces.render(moduleRoot, { ...state, activeScene: workspaceScene }, workspaceScene);
    } else if (state.activeModule === 'planner') {
      modules.Module2Planner.render(moduleRoot, state);
    } else if (state.activeModule === 'daily') {
      modules.Module3Daily.render(moduleRoot, state);
    } else if (state.activeModule === 'exam') {
      modules.Module4Exam.render(moduleRoot, state);
    } else if (state.activeModule === 'quick-test') {
      modules.ModuleQuickTest?.render(moduleRoot, state);
    } else if (state.activeModule === 'battle-report') {
      modules.ModuleBattleReport?.render(moduleRoot, state);
    } else if (state.activeModule === 'acceptance') {
      modules.ModuleAcceptance?.render(moduleRoot, state);
    } else if (state.activeModule === 'member') {
      modules.ModuleMember?.render(moduleRoot, state);
    } else if (state.activeModule === 'admin' && session?.role === 'admin') {
      modules.ModuleAdmin?.render(moduleRoot, state);
    } else {
      modules.Module1Lights.render(moduleRoot, state);
    }

    renderMath(moduleRoot);
    loadJuniorSupplementStats(state, bridge);
    if (!inKnowledge && !inDeepTutor && !['dashboard', 'qbank'].includes(state.activeModule) && activeScene === 'full_time' && !state.scenePreview && session?.role !== 'admin') {
      window.MingshiV2Components.RuminationGate?.checkAndPromptIfNeeded?.({ scene: activeScene });
    }
  }

  function loadJuniorSupplementStats(state, bridge) {
    const sourceStage = bridge?.context.stage || state.stage;
    if (!session?.studentId || session.role !== 'student' || state.scenePreview || juniorStatsSession === session
      || (artLearningScope() && !bridge)
      || !['senior', 'art_culture'].includes(sourceStage) || (state.lockedStage && !state.scenePreset?.allowJuniorMathBridge)) return;
    const requestedSession = session;
    juniorStatsSession = requestedSession;
    window.MingshiV2Api.requestJson('/api/qbank/stats?stage=junior&subjectKey=math', { timeoutMs: 8000, upgradeOnLocked: false }).then(result => {
      if (session === requestedSession) window.MingshiV2Store.syncQbankProgress(result);
    }).catch(() => {});
  }

  async function syncCombatBackendState() {
    const store = window.MingshiV2Store;
    const state = store.getState();
    const sid = session?.studentId;
    if (!sid || session?.role === 'admin' || state.scenePreview) return;
    try {
      const [mStatus, helpData] = await Promise.all([
        window.MingshiV2Api.fetchMemberStatus(sid).catch(() => null),
        ['full_time','weekend_burst'].includes(activeScene) ? window.MingshiV2Api.fetchMyHelpAndDispatches(sid).catch(() => null) : null
      ]);
      if (session?.studentId !== sid) return;
      if (mStatus?.ok) {
        store.setMemberInfo?.(mStatus);
      }
      if (helpData?.ok && Array.isArray(helpData.requests)) {
        store.syncMyHelpRequests?.(helpData.requests);
        store.syncTeacherClassroomLights?.(helpData.classroomLights);
      }
    } catch (_) {}
  }

  async function loadAccountData() {
    const requestedSession = session;
    if (isolatedRoles.has(requestedSession?.role)) return;
    if (requestedSession?.studentId && requestedSession.role !== 'admin') {
      const art = artLearningScope(requestedSession);
      const state = window.MingshiV2Store.getState();
      const stageParam = state.lockedStage || state.stage;
      const statsPath = art
        ? '/api/qbank/stats?' + new URLSearchParams({ stage: 'art_culture', subjectKey: 'all' })
        : '/api/qbank/stats?' + new URLSearchParams({ ...(stageParam ? { stage: stageParam } : {}), subjectKey: 'all' });
      const planPath = art ? '/api/plan/progress?stage=art_culture' : '/api/plan/progress';
      window.MingshiV2Api.requestJson(statsPath, { timeoutMs: 8000, upgradeOnLocked: false }).then(result => {
        if (session === requestedSession) window.MingshiV2Store.syncQbankProgress(result);
      }).catch(() => {});
      window.MingshiV2Api.requestJson(planPath, { timeoutMs: 10000, upgradeOnLocked: false }).then(result => {
        if (session !== requestedSession) return;
        window.MingshiV2Store.syncDynamicPlans(result, { replace: true });
        maybeOpenLagDialog();
      }).catch(() => {});
    }
    const boot = await window.MingshiV2Api.loadBootstrapCatalog();
    if (requestedSession !== session) return;
    window.MingshiV2Store.setCatalogData(boot);
    await syncCombatBackendState();
  }


  function bindAuthModal() {
    const login = $('authModalBackdrop');
    const registration = $('accountRegisterDialog');
    const parentRegistration = $('parentRegisterDialog');
    const loginForm = $('accountLoginForm');
    const registerForm = $('accountRegisterForm');
    const parentRegisterForm = $('parentRegisterForm');
    const api = window.MingshiV2Api;
    const entryQuery = new URLSearchParams(location.search);
    const adminEntry = /^\/admin\/?$/.test(location.pathname) ||
      (location.pathname === '/login' && new URLSearchParams(location.search).get('role') === 'admin');
    const adminDetails = adminEntry ? $('admin-access-login').content.firstElementChild.cloneNode(true) : null;
    if (adminDetails) loginForm.after(adminDetails);
    const teacherEntry = /^\/teacher\/?$/.test(location.pathname) ||
      (location.pathname === '/login' && entryQuery.get('role') === 'teacher');
    if (teacherEntry) {
      const title = $('authModalTitle');
      if (title) title.textContent = '授课老师登录';
      const registerBtn = login.querySelector('[data-account-register]');
      if (registerBtn) registerBtn.hidden = true;
      if (!login.querySelector('[data-teacher-login-hint]')) {
        const hint = document.createElement('p');
        hint.className = 'account-feedback';
        hint.dataset.teacherLoginHint = '';
        hint.textContent = '请使用教务管理员分配的授课老师账号和密码登录。';
        loginForm.before(hint);
      }
    }
    const loginButtons = [...login.querySelectorAll('form button[type=submit]')];

    function message(dialog, text) {
      const output = dialog.querySelector('[data-account-feedback]');
      output.textContent = text;
      output.hidden = !text;
    }

    for (const dialog of [login, registration, parentRegistration]) {
      const busy = () => Boolean(dialog.querySelector('form button[type=submit]:disabled'));
      dialog.querySelector('[data-account-close]').onclick = () => { if (!busy()) dialog.close(); };
      dialog.addEventListener('cancel', event => { if (busy()) event.preventDefault(); });
      dialog.addEventListener('close', () => message(dialog, ''));
    }
    login.querySelector('[data-account-register]').onclick = () => {
      login.close();
      if (entryQuery.get('role') === 'parent' || parentIntent.size) parentRegistration.showModal();
      else openRegistration();
    };
    registration.querySelector('[data-account-login]').onclick = () => { registration.close(); openLogin(); };
    registerForm.addEventListener('change', event => {
      if (event.target.name === 'gradeBand') updateRegistrationStage(registerForm);
    });

    function bindLoginForm(form, authorize, failureMessage) {
      form.addEventListener('submit', async event => {
        event.preventDefault();
        if (loginButtons.some(button => button.disabled)) return;
        loginButtons.forEach(button => { button.disabled = true; });
        message(login, '');
        try {
          await authorize(Object.fromEntries(new FormData(form)));
          session = api.getSessionAuth();
          await claimIncomingDiagnosis();
          form.reset();
          login.close();
          await refreshSession({ goToWorkspace: true });
          if (session?.role !== 'parent') resumeRedemption();
        } catch (error) {
          message(login, error.message || failureMessage);
        } finally {
          loginButtons.forEach(button => { button.disabled = false; });
        }
      });
    }

    bindLoginForm(loginForm, form => api.login({ identifier: form.identifier.trim(), password: form.password }), '暂时无法登录，请稍后重试。');
    if (adminDetails) {
      bindLoginForm(adminDetails.querySelector('form'), form => api.verifyAdminAccessCode(form.accessCode), '请核对管理员访问码后重试。');
    }

    registerForm.addEventListener('submit', async event => {
      event.preventDefault();
      const button = registerForm.querySelector('button[type=submit]');
      if (button.disabled || !registerForm.reportValidity()) return;
      button.disabled = true;
      message(registration, '');
      try {
        const formData = new FormData(registerForm);
        const fields = Object.fromEntries(formData);
        const subjectKeys = formData.getAll('subjectKeys');
        const diagId = diagnosisId();
        const originRef = entryQuery.get('ref') || entryQuery.get('origin_ref');
        const from = entryQuery.get('from');
        const result = await api.register({ ...fields, role: 'student', registrationForm: 'student', subjectKeys,
          ...(originRef ? { originRef } : {}), ...(from ? { from } : {}), ...(diagId ? { diagId } : {}) });
        if (result.diagnosisClaimed) clearDiagnosis();
        session = api.getSessionAuth();
        registerForm.reset();
        updateRegistrationStage(registerForm);
        registration.close();
        await refreshSession({ goToWorkspace: true });
        if (result.diagnosisClaimed) toast('试卷诊断已保存到学员档案。', 'success');
        resumeRedemption();
      } catch (error) {
        message(registration, error.message || '暂时无法注册，请稍后重试。');
      } finally { button.disabled = false; }
    });

    const receipt = parentRegistration.querySelector('[data-account-receipt]');
    const receiptValue = receipt.querySelector('textarea');
    const parentLogin = parentRegistration.querySelector('[data-account-login]');
    const existingChild = parentIntent.has('code') && /^\/(?:login|register)\/?$/.test(window.location.pathname);
    if (existingChild) {
      for (const name of ['gradeBand', 'studentDisplayName']) {
        const field = parentRegisterForm.elements[name];
        field.disabled = true;
        field.closest('label').hidden = true;
      }
      const note = document.createElement('p');
      note.textContent = '孩子已有学习账号。注册后请核对家庭绑定码，确认后即可查看学情。';
      parentRegisterForm.prepend(note);
      const label = document.createElement('label');
      label.innerHTML = '家庭绑定码<input class="v2-input" name="familyCode" pattern="[A-Za-z0-9]{6}" minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" required>';
      label.querySelector('input').value = parentIntent.get('code');
      parentRegisterForm.querySelector('button[type=submit]').before(label);
    }
    parentLogin.onclick = event => { event.preventDefault(); parentRegistration.close(); openLogin(); };
    receipt.querySelector('[data-account-continue]').onclick = () => parentRegistration.close();
    receipt.querySelector('[data-account-copy]').onclick = async () => {
      try {
        await navigator.clipboard.writeText(receiptValue.value);
        message(parentRegistration, '已复制。');
      } catch {
        receiptValue.select();
        message(parentRegistration, '请复制选中的内容。');
      }
    };
    parentRegistration.addEventListener('close', () => {
      receiptValue.value = '';
      if (session?.role === 'parent') void refreshSession({ goToWorkspace: true });
    });
    parentRegisterForm.addEventListener('submit', async event => {
      event.preventDefault();
      const button = parentRegisterForm.querySelector('button[type=submit]');
      if (button.disabled || !parentRegisterForm.reportValidity()) return;
      button.disabled = true;
      message(parentRegistration, '');
      try {
        const { familyCode, ...fields } = Object.fromEntries(new FormData(parentRegisterForm));
        const diagId = diagnosisId();
        const result = await api.register({ ...fields, role: 'parent',
          ...(existingChild ? { registrationForm: 'parent-bind', bindCode: familyCode } : diagId ? { diagId } : {}) });
        if (existingChild) parentIntent.set('code', familyCode.toUpperCase());
        if (result.diagnosisClaimed) clearDiagnosis();
        session = api.getSessionAuth();
        parentRegisterForm.reset();
        const { username, password } = result.childCredentials || {};
        if (!username || !password) return parentRegistration.close();
        receiptValue.value = '账号 ' + username + '\n密码 ' + password;
        parentRegisterForm.hidden = true;
        parentLogin.hidden = true;
        receipt.hidden = false;
        receiptValue.focus();
        if (result.diagnosisClaimed) message(parentRegistration, '试卷诊断已保存到学员档案。');
      } catch (error) {
        message(parentRegistration, error.message || '暂时无法注册，请稍后重试。');
      } finally { button.disabled = false; }
    });
  }

  async function init() {
    window.MingshiV2App = {
      toast, renderMath, renderApp, scenes, canSwitchScenes, selectScene, goHome, openDemo, openQuickTest, openQbank, openQbankLights, openKnowledge, openLogin, openRedemptionLogin, openRegistration, openMembership, openAdmin, signOut, navigateModule,
      navigateStudentView, resolveModule, getRouteHash, getSceneConfig, getSceneCategory: () => sceneCategory,
      refreshSession, selectDemo, getDemoView: () => demoView, getActiveScene: () => activeScene, getSession: () => session
    };
    const store = window.MingshiV2Store;
    const api = window.MingshiV2Api;
    if (workspaceReady) configureMembershipActions();
    document.querySelector('.shell-skip')?.addEventListener('click', event => {
      event.preventDefault();
      $('v2ModuleRoot').focus();
    });
    const followLocation = () => {
      if (!workspaceReady) return;
      const route = parseRoute();
      const modules = window.MingshiV2Modules;
      const alreadyActive = route.module && route.module === store.getState().activeModule;
      applyRoute(route.publicHome || route.scene || session ? route : { ...route, scene: 'guest_landing' });
      if (alreadyActive && route.module === 'knowledge') modules.ModuleKnowledge?.restoreLocation?.();
      if (alreadyActive && route.module === 'qbank') modules.ModuleQbank?.restoreLocation?.();
    };
    window.addEventListener('hashchange', followLocation);
    window.addEventListener('popstate', followLocation);
    store.subscribe(() => {
      if (changingRoute || !workspaceReady) return;
      const auth = api.getSessionAuth();
      if (auth?.accountId !== session?.accountId || auth?.studentId !== session?.studentId || auth?.role !== session?.role ||
        auth?.user_scene !== session?.user_scene || auth?.membershipStatus !== session?.membershipStatus) {
        refreshSession();
        return;
      }
      renderApp();
    });

    bindAuthModal();
    window.addEventListener('mrxu-session-expired', event => {
      if (api.getSessionAuth()) return;
      const role = event.detail?.role;
      const query = new URLSearchParams();
      if (workspaceRoles.has(role)) query.set('role', role);
      if (role === 'admin' && new URLSearchParams(location.search).get('jingjiang') === '1') query.set('jingjiang', '1');
      if (role==='student') for (const [key,value] of studentIntent(new URLSearchParams(location.search), location.pathname.slice(1))) {
        query.set(key,value);
      }
      window.location.replace('/login' + (query.size ? '?' + query : ''));
    });
    const entryPath = window.location.pathname.replace(/\/$/, '');
    const entryMode = new URLSearchParams(window.location.search).get('mode') ||
      (entryPath === '/login' || entryPath === '/register' ? entryPath.slice(1) : '');
    try {
      session = await api.restoreSessionAuth({anonymousEntry:deferredWorkspace?.hasAttribute('data-no-session')===true});
    } catch (error) {
      if (error.status !== 401) {
        const target = $('v2ModuleRoot');
        target.innerHTML = '<section class="workbench-card" role="alert"><h2>暂时无法确认登录状态</h2>' +
          '<p>请检查网络连接后重试。原有登录信息已保留。</p>' +
          '<button type="button" class="v2-btn v2-btn-primary" data-session-retry>重新连接</button></section>';
        const retry = target.querySelector('[data-session-retry]');
        retry.onclick = () => window.location.reload();
        retry.focus();
        return;
      }
      session = null;
    }
    if (session?.role === 'parent' && entryPath !== '/parent') return window.location.replace(parentEntry());
    if (session?.role === 'parent') {
      // The parent portal consumes the original query once, after the bound children have loaded.
      for (const key of [...parentIntent.keys()]) parentIntent.delete(key);
    }
    void claimIncomingDiagnosis();
    const upgrade = new URLSearchParams(location.search).get('module') === 'member';
    if (session && (entryMode === 'login' || entryMode === 'register')) {
      history.replaceState(null, '', workspaceEntry());
    }
    if (!workspaceReady) {
      if (!session && (entryMode === 'login' || entryMode === 'register' || workspaceRoles.has(entryPath.slice(1)))) {
        openGuestEntry(entryMode, entryPath);
        return;
      }
      if (!await ensureWorkspace()) return;
    }
    const initialRoute = parseRoute();
    const entryTarget = session?.role === 'student' ? null : window.CommandPalette?.currentTarget();
    applyRoute(initialRoute);
    if (entryTarget) {
      const nativePath = entryTarget.type === 'card' ? '/knowledge' : '/qbank';
      if (location.pathname !== nativePath) void window.CommandPalette.openDetail(entryTarget, { native: false, sync: false });
    }
    window.MingshiDownloads?.refreshList?.({ silent: true });
    if (!session && (entryMode === 'register' || entryMode === 'login' || workspaceRoles.has(entryPath.slice(1)))) {
      openEntryDialog(entryMode, entryPath);
    } else if (upgrade && session?.role !== 'student') openMembership();
    resumeRedemption();
    // Guest catalogs are only needed if the visitor leaves authentication
    // without signing in. Successful authentication loads its own scoped data.
    const authDialogs = [$('authModalBackdrop'), $('accountRegisterDialog'), $('parentRegisterDialog')].filter(Boolean);
    if (!session && authDialogs.some(dialog => dialog.open)) {
      const controller = new AbortController();
      const continueGuest = () => {
        if (authDialogs.some(dialog => dialog.open)) return;
        controller.abort();
        if (!session) void loadAccountData();
      };
      for (const dialog of authDialogs) dialog.addEventListener('close', continueGuest, { signal: controller.signal });
      return;
    }
    await loadAccountData();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
