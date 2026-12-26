(() => {
  'use strict';

  const esc = value => window.MingshiV2Api.escapeHtml(value);
  const steps = [
    { key: 'planner', num: '①', title: '起点测算与排课' },
    { key: 'lights', num: '②', title: '摸底定级与灯盘' },
    { key: 'daily', num: '③', title: '今日任务与讲义' },
    { key: 'exam', num: '④', title: '错题模考与家长战报' }
  ];
  const stepForModule = { 'quick-test': 'lights', qbank: 'daily', 'battle-report': 'exam', acceptance: 'exam' };
  const extraTitles = { dashboard: '学生工作台', qbank: '题库', knowledge: '知识库', deeptutor: '答疑', admin: '教务控制台', teacher: '授课老师工作台', parent: '家长监督端', member: '会员权益', 'quick-test': '规划定级测验' };
  const roleNames = { admin: '教务管理员', teacher: '授课老师', student: '学员', parent: '家长' };
  const workspaceNames = { student: '学生学习台', teacher: '教师教学台', admin: '教务控制台', parent: '家长监督端' };
  const mainPortal = ['mrxu.uk', 'www.mrxu.uk'].includes(window.location?.hostname);
  const sidebarIcons = {
    cockpit: '<path d="M3 18a10 10 0 1 1 18 0H3ZM12 14l5-6M6 12h1m5-6v1m5 5h1"/>',
    contents: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z"/>',
    library: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5Z"/><path d="M8 7h8M8 11h8"/>',
    home: '<path d="m3 10 9-7 9 7v10H3z"/><path d="M9 20v-6h6v6"/>',
    direct: '<path d="m13 2-8 12h6l-1 8 9-12h-6l1-8z"/>',
    qbank: '<path d="M5 3h14v18H5zM8 8h8m-8 4h8m-8 4h5"/>',
    knowledge: '<path d="M12 5c-3-2-6-2-9-1v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-3-1-6-1-9 1Zm0 0v15"/>',
    deeptutor: '<path d="M20 11a7 7 0 0 1-7 7H9l-5 3v-5a7 7 0 0 1 5-12h4a7 7 0 0 1 7 7Z"/><path d="M8 11h8m-8 3h5"/>'
  };
  const rolePaths = { student: '/student', teacher: '/teacher', parent: '/parent', admin: '/admin' };
  const icon = name => window.MrxuIcons?.icon(name, 18) || '';

  let sidebarChoice;
  let sidebarMedia;
  document.addEventListener?.('pointerdown', event => {
    const toggle = document.querySelector('#v2TopNavRoot [data-student-menu][aria-expanded="true"]');
    if (toggle && !toggle.parentNode.contains(event.target)) toggle.setAttribute('aria-expanded', 'false');
    for (const item of document.querySelectorAll('#v2TopNavRoot :is(.shell-account, .shell-scenes-menu)[open]')) {
      if (!item.contains(event.target)) item.open = false;
    }
  });

  function sidebarIcon(key) {
    return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${sidebarIcons[key]}</svg>`;
  }

  function activeStepFor(state) {
    if (state.activeModule === 'exam' && state.examSubTab === 'upload') return 'lights';
    return stepForModule[state.activeModule] || state.activeModule;
  }

  function pageTitle(state) {
    return extraTitles[state.activeModule] || steps.find(step => step.key === activeStepFor(state))?.title || '学习工作台';
  }

  function bindStepLinks(root, app) {
    root.querySelectorAll('[data-v2-nav]').forEach(link => link.addEventListener('click', () => app.navigateModule(link.dataset.v2Nav)));
  }

  function stepLinks(state) {
    const active = activeStepFor(state);
    return steps.map(({ key, num, title }) => `<button type="button" data-v2-nav="${key}" class="shell-nav-item${key === active ? ' is-current' : ''}"
      ${key === active ? 'aria-current="step"' : ''}><span class="shell-nav-number" aria-hidden="true">${num}</span><span>${title}</span></button>`).join('');
  }

  function teachingScenes(app, family) {
    return Object.keys(app.scenes).filter(category => {
      const group = app.getSceneConfig(category).family;
      return family ? group === family : ['weekend_burst', 'full_time'].includes(group);
    });
  }

  function sceneLink(app, category, { label = app.scenes[category], current, variant = 'tab', id } = {}) {
    const { path } = app.getSceneConfig(category);
    return `<a class="shell-scene-${variant}" href="${path}#/${category}" data-v2-scene="${category}"
      ${id ? `id="${id}"` : ''} ${category === current ? 'aria-current="page"' : ''}>${esc(label)}</a>`;
  }

  function bindSceneLinks(root, app) {
    root.querySelectorAll('[data-v2-scene]').forEach(link => link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      app.selectScene(link.dataset.v2Scene);
    }));
  }

  function renderLandingEntries(moduleRoot, state) {
    const app = window.MingshiV2App;
    const existing = document.getElementById('v2LandingTeachingEntries');
    if (state.activeModule !== 'home') {
      existing?.remove();
      return;
    }
    const account = app.getSession();
    // Login and protected-link fallbacks share the portal's routes. The Worker owns /.
    if (mainPortal) {
      if (existing) return;
      moduleRoot.innerHTML = `<section id="v2LandingTeachingEntries" class="shell-entry">
        <h1>考点逐项过关。</h1>
        <a class="wyj-home-button primary" href="/">返回首页</a>
        <a class="wyj-home-button" href="/#materials">学习资料直达</a>
      </section>`;
      return;
    }
    if (existing?.dataset.role === (account?.role || 'guest')) {
      window.WYJHome.refreshDirectory(existing);
      return;
    }
    const entries = document.createElement('section');
    entries.id = 'v2LandingTeachingEntries';
    entries.className = 'wyj-home';
    entries.dataset.role = account?.role || 'guest';
    entries.setAttribute('aria-labelledby', 'v2LandingTeachingTitle');
    const channels = [
      ['full-time', ['art_full', 'senior_full']],
      ['burst', ['junior_burst', 'senior_burst']],
      ['zhongkao', ['zhongkao_full']]
    ];
    const scenes = channels.map(([key, categories]) => `<div data-landing-channel="${key}">${categories.map(category =>
      sceneLink(app, category, { variant: 'card' })).join('')}</div>`).join('');
    window.WYJHome.mount(entries, account, scenes, app);
    moduleRoot.replaceChildren(entries);
    if (!account || account.role === 'admin') bindSceneLinks(entries, app);
    const anchor = window.location?.hash.slice(1);
    if (window.WYJHome.anchors.includes(anchor)) window.WYJHome.focusAnchor(anchor);
  }

  function renderPublicNav(root, state, account, app) {
    const module = state.activeModule;
    const active = (key, value = 'page') => module === key ? ` aria-current="${value}"` : '';
    const route = rolePaths[account?.role];
    root.innerHTML = `<header class="wyj-public-header">
      <a class="wyj-public-brand" id="v2BrandHome" href="/" aria-label="考点消灯首页">
        <span class="wyj-public-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span><span>考点消灯</span>
      </a>
      <nav class="wyj-public-nav" id="wyjPublicNav" data-wyj-pill aria-label="产品导航">
        ${mainPortal ? `<a href="/">首页</a><a href="/knowledge"${active('knowledge')}>知识库</a>
        <a href="/qbank"${active('qbank')}>题库</a><a href="/brochure">艺考课程手册</a>` : `
        <a href="/#learning-logic" data-home-anchor="learning-logic"${active('home', 'location')} aria-label="核心学习逻辑"><span class="nav-expanded">核心</span>学习<span class="nav-expanded">逻辑</span></a>
        <a href="${module === 'qbank' ? '/qbank' : '/#catalog-preview'}" data-home-anchor="catalog-preview"${active('qbank')} aria-label="题库预览">题库<span class="nav-expanded">预览</span></a>
        <a href="/knowledge"${active('knowledge')} aria-label="知识库体系">知识库<span class="nav-expanded">体系</span></a>${!account || account.role === 'student' ? '<a href="/deeptutor">答疑</a>' : ''}<a href="/#enrollment" data-home-anchor="enrollment" aria-label="招生诊断端"><span class="nav-expanded">招生</span>诊断<span class="nav-expanded">端</span></a>
        `}
      </nav>
      <div class="wyj-public-actions">
        <span data-command-palette></span>
        ${mainPortal ? '<a href="/teacher" class="wyj-home-button">教师入口</a><a href="/parent" class="wyj-home-button">家长入口</a>' : `<a href="/#contact" class="wyj-home-button" data-offline-enrollment aria-label="联系线下报名">${icon('map-pin')}<span class="nav-expanded">联系线下报名</span></a>`}
        ${route ? `<a class="wyj-home-button primary" href="${route}">进入工作台</a>`
          : `<button type="button" class="wyj-home-button primary" id="openAuthModalBtn">${mainPortal ? '登录' : '注册 / 登录'}</button>`}
      </div>
    </header>`;
    window.CommandPalette?.mount(root.querySelector('[data-command-palette]'));
    root.querySelectorAll('[data-home-anchor]').forEach(link => link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (window.WYJHome.focusAnchor(link.dataset.homeAnchor)) event.preventDefault();
    }));
    root.querySelector('#openAuthModalBtn')?.addEventListener('click', app.openLogin);
  }

  function sceneSwitcher(state, app, isAdmin) {
    const current = ['admin', 'teacher', 'parent'].includes(state.activeModule) ? '' : state.sceneCategory;
    const categories = [...teachingScenes(app), ...(isAdmin ? ['online_member', 'qbank_practice'] : [])];
    return `<nav class="shell-global-scenes" aria-label="教学类别切换" ${isAdmin ? 'data-admin-scene-nav' : 'data-demo-scene-nav'}>
      ${categories.map(category => sceneLink(app, category, { current,
        ...(category === 'qbank_practice' ? { label: '题库', id: 'v2AdminQbankScene' } : {}) })).join('')}
    </nav>`;
  }

  function studentLinks(state) {
    const page=state.activeModule==='dashboard'?state.studentView||'today':state.activeModule;
    const current=page==='lights'?'today':['handouts','qbank','knowledge','deeptutor'].includes(page)?'resources':page;
    const links = [
      ['today','/student','今日学习'],
      ['resources','/student?view=resources','学习资料'],
      ['review','/student?view=review','错题复盘'],
      ['report','/student?view=report','学习报告']
    ];
    return `<div class="shell-student-links">
      <button type="button" data-student-menu aria-controls="studentSections" aria-expanded="false" aria-label="学习导航">导航</button>
      <nav id="studentSections" aria-label="学生学习台导航">${links.map(([key, href, label]) =>
        `<a href="${href}" data-student-view="${key}"${key === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>
      <a href="/content-library" class="shell-library-link">资料目录</a>
    </div>`;
  }

  function accountMenu(account, studentHeader, workspace) {
    const isAdmin = account.role === 'admin';
    const isolated = ['teacher', 'parent'].includes(account.role);
    const role = { student: '学生', teacher: '教师', admin: '教务管理员', parent: '家长' }[account.role];
    const alias = account.displayName || account.studentAlias || account.loginName || role;
    const fullName = esc(role === alias ? role : `${role} · ${alias}`);
    return `<details class="shell-account">
      <summary class="shell-account-trigger" aria-label="当前视角与账号，${fullName}" title="${fullName}">
        ${alias === role ? '' : `<span class="shell-account-role">${role}</span>`}
        <span class="shell-account-name">${esc(alias)}</span>
        <span class="shell-disclosure" aria-hidden="true">▾</span>
      </summary>
      <div class="shell-account-options">
        ${workspace ? `<div class="shell-account-full">${fullName}</div>` : ''}
        ${studentHeader ? '<a href="/content-library">资料目录（全部资料 / 72篇古诗文）</a>' : ''}
        ${workspace && account.role !== 'parent' ? '<button type="button" data-compact-downloads>我的下载</button>' : ''}
        ${isAdmin ? '<button type="button" id="v2OpenAdminBtn">教务派单与后台总控</button><button type="button" data-account-password>修改管理员密码</button>' : ''}
        ${account.role === 'student' && !window.MingshiV2Api.getArtLearningScope?.(account)?.internal ? '<button type="button" data-v2-nav="member">会员权益</button>' : ''}
        ${isolated ? '' : '<button type="button" id="v2OpenThresholdBtn">工作台设置</button>'}
        ${studentHeader ? '<button type="button" data-v2-nav="deeptutor">答疑</button>' : ''}
        ${workspace ? '' : '<button type="button" id="v2SignOutBtn">退出登录</button>'}
      </div>
    </details>`;
  }

  function productLinks(state, account, demo, sidebar = false) {
    const role = demo || account?.role;
    const portal = ['teacher', 'parent'].includes(role);
    const homeLabel = portal ? extraTitles[role] : role === 'admin' ? extraTitles.admin : role === 'student' ? '今日任务' : '首页';
    const homeHref = demo ? `/admin#/demo/${role}` : portal || role === 'student' || role === 'admin' ? `/${role}` : '/';
    const direct = role === 'admin' && state.activeModule === 'admin' && window.location?.hash === '#direct-grant';
    const current = key => (key === 'direct' ? direct : state.activeModule === key && !(key === 'admin' && direct)) ? ' aria-current="page"' : '';
    const shortTitle = { qbank: '题库', knowledge: '知识库', deeptutor: '答疑' };
    const link = (key, url, title, activeKey = key) => `<a href="${url}" data-v2-product="${key}"${current(activeKey)}${sidebar ? ` title="${title}"` : ''}>${sidebar ? sidebarIcon(key) : ''}<span>${title}</span>${!sidebar ? `<span class="nav-short">${shortTitle[key] || title}</span>` : ''}</a>`;
    const contentLibraryLinks = account && ['admin', 'teacher', 'student'].includes(account.role) && !account.trial
      ? `<a href="/content-library" title="现有内容总览">${sidebar ? sidebarIcon('contents') : ''}<span>现有内容总览</span></a><a href="/content-library" title="资料目录">${sidebar ? sidebarIcon('library') : ''}<span>资料目录</span></a>`
      : '';
    return `<nav id="${sidebar ? 'v2RoleNavigation' : 'v2ProductNavigation'}" class="shell-product-nav" aria-label="${sidebar ? '工作台导航' : '产品导航'}">
      ${role === 'admin' ? link('direct', '/admin#direct-grant', '极速建档授权') : ''}
      ${link('home', homeHref, homeLabel, portal ? role : role === 'student' ? 'dashboard' : role === 'admin' ? 'admin' : 'home')}
      ${sidebar && role==='teacher' && !demo && !account.trial && document.querySelector('meta[name="teacher-cockpit"][data-cockpit-entry]') ? link('cockpit','/teacher/cockpit','督导指挥舱') : ''}
      ${contentLibraryLinks}
      ${role === 'teacher' ? '' : link('qbank', '/qbank', '题库')}
      ${link('knowledge', '/knowledge', '知识库')}
      ${!role || account?.role === 'student' ? link('deeptutor', '/deeptutor', extraTitles.deeptutor) : ''}
    </nav>`;
  }

  function renderTopNav(root, state) {
    const app = window.MingshiV2App;
    const account = app.getSession();
    const isAdmin = account?.role === 'admin';
    const category = state.sceneCategory || app.getSceneCategory();
    const demo = app.getDemoView?.() || '';
    const categoryLabel = ['admin','teacher','parent'].includes(state.activeModule) ? roleNames[state.activeModule] : app.scenes[category];
    const switchable = isAdmin || (!account && category !== 'guest_landing' && ['planner', 'lights', 'daily', 'exam'].includes(state.activeModule));
    const sidebar = document.getElementById('v2StudentProductNav');
    const publicNav = state.activeModule === 'home' || (!account && ['qbank', 'knowledge', 'quick-test'].includes(state.activeModule));
    const studentHeader = !publicNav && account?.role === 'student' && account.accountId && account.studentId && !account.trial && !account.anonymousCourse;
    const useSidebar = Boolean(!studentHeader && !publicNav && state.activeModule !== 'deeptutor' && sidebar && Object.hasOwn(roleNames, account?.role) && !account.trial);
    const workspace = Boolean(studentHeader || useSidebar);
    const signature = JSON.stringify([account?.accountId, account?.studentId, account?.role, account?.trial, account?.displayName, account?.studentAlias, account?.loginName,
      category, state.activeModule, state.studentView, demo, useSidebar, isAdmin && window.location?.hash === '#direct-grant']);
    if (root.dataset.signature === signature) return;
    root.dataset.signature = signature;
    sidebarMedia?.abort();
    if (sidebar) {
      sidebar.hidden = !useSidebar;
      sidebar.innerHTML = useSidebar ? `<button type="button" class="shell-sidebar-toggle" aria-controls="v2RoleNavigation" data-sidebar-toggle>
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M9 5v14"/></svg><span>收起导航</span>
      </button>${productLinks(state, account, demo, true)}` : '';
      const toggle = sidebar.querySelector('[data-sidebar-toggle]');
      if (toggle) {
        const narrow = window.matchMedia('(max-width: 950px)');
        const update = () => {
          const collapsed = sidebarChoice ?? narrow.matches;
          sidebar.dataset.collapsed = String(collapsed);
          const label = collapsed ? '展开导航' : '收起导航';
          toggle.setAttribute('aria-expanded', String(!collapsed));
          toggle.setAttribute('aria-label', label);
          toggle.title = label;
          toggle.querySelector('span').textContent = label;
        };
        update();
        toggle.addEventListener('click', () => {
          sidebarChoice = sidebar.dataset.collapsed !== 'true';
          update();
        });
        sidebarMedia = new AbortController();
        narrow.addEventListener('change', () => { if (toggle.isConnected) update(); }, { signal: sidebarMedia.signal });
      }
    }
    if (publicNav) return renderPublicNav(root, state, account, app);
    const workspaceName = workspaceNames[account?.role] || 'mrxu.uk';
    root.innerHTML = `<header class="shell-global-header${studentHeader ? ' shell-learning-header' : useSidebar ? '' : ' has-product-nav'}${switchable ? ' can-switch' : ''}" ${workspace ? 'data-workspace-nav' : ''}>
      <button type="button" class="shell-brand" id="v2BrandHome" aria-label="考点消灯 · ${workspace ? workspaceName : '首页'}">
        <span class="shell-brand-mark" aria-hidden="true"><i></i><i></i><i></i><i></i></span>
        <span class="shell-brand-copy">
          <span class="shell-brand-name">考点消灯</span>
          <span class="shell-brand-domain">${workspaceName}</span>
        </span>
      </button>
      ${studentHeader ? studentLinks(state) : useSidebar ? '' : productLinks(state, account, demo)}
      ${account?.role === 'teacher' ? '<a href="/teacher" class="shell-teaching-home" data-v2-product="home">教学视图</a>' : ''}
      ${switchable ? `<details class="shell-scenes-menu"><summary>${isAdmin ? (demo ? '教学视图' : '教务视图') : '切换赛道'}</summary><div class="shell-view-panel">
        ${isAdmin ? `<nav class="shell-view-shortcuts" aria-label="切换工作视图">
          <button type="button" data-staff-view="admin"${!demo ? ' aria-pressed="true"' : ''}>教务视图</button>
          <button type="button" data-staff-view="teacher"${demo === 'teacher' ? ' aria-pressed="true"' : ''}>教学视图</button>
        </nav>` : ''}
        ${isAdmin ? `<label class="shell-demo-account">演示身份<select id="v2RoleDemoSelect" class="v2-select" aria-label="全流程演示视图切换">
          ${Object.entries(roleNames).map(([role, label]) => `<option value="${role}"${role === (demo || 'admin') ? ' selected' : ''}>${label}</option>`).join('')}
        </select></label>` : ''}
        ${sceneSwitcher(state, app, isAdmin)}</div></details>` : ''}
      <div class="shell-global-actions">
        <span data-command-palette></span>
        ${account && account.role !== 'parent' ? `<button type="button" id="globalDownloadsCenterBtn" class="shell-icon-btn shell-download-button" aria-label="我的下载（Word 档案）" title="我的下载（Word 档案）">
          ${icon('download')}<span>我的下载</span><span id="globalDownloadsCountBadge" class="downloads-count-badge hidden">0</span>
        </button>` : ''}
        ${account ? accountMenu(account, studentHeader, workspace) : `<button type="button" class="v2-btn v2-btn-primary shell-login" id="openAuthModalBtn">
          <span>登录</span><span class="shell-login-view">${category !== 'guest_landing' ? esc(categoryLabel) : '访客'}</span>
        </button>`}
        ${workspace ? '<button type="button" class="shell-student-logout" id="v2SignOutBtn">退出登录</button>' : ''}
      </div>
    </header>`;

    window.CommandPalette?.mount(root.querySelector('[data-command-palette]'));
    const toggle = root.querySelector('[data-student-menu]');
    if (toggle) {
      toggle.onclick = () => toggle.setAttribute('aria-expanded', String(toggle.getAttribute('aria-expanded') !== 'true'));
      toggle.parentNode.addEventListener('keydown', event => {
        if (event.key !== 'Escape') return;
        toggle.setAttribute('aria-expanded', 'false');
        toggle.focus();
      });
      toggle.parentNode.addEventListener('focusout', event => {
        if (event.relatedTarget && !toggle.parentNode.contains(event.relatedTarget)) toggle.setAttribute('aria-expanded', 'false');
      });
    }
    const menu = root.querySelector('.shell-account');
    root.querySelector('[data-account-password]')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiV2Modules.ModuleAdminAccounts.openPassword();
    });
    for (const dropdown of root.querySelectorAll('.shell-account, .shell-scenes-menu')) {
      dropdown.addEventListener('keydown', event => {
        if (event.key === 'Escape' && dropdown.open) {
          event.preventDefault();
          dropdown.open = false;
          dropdown.querySelector('summary').focus();
        }
      });
      dropdown.addEventListener('focusout', event => {
        if (event.relatedTarget && !dropdown.contains(event.relatedTarget)) dropdown.open = false;
      });
    }
    root.querySelectorAll('[data-student-view]').forEach(link => link.addEventListener('click', event => {
      if (!app.navigateStudentView || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      toggle?.setAttribute('aria-expanded', 'false');
      app.navigateStudentView(link.dataset.studentView);
    }));
    root.querySelector('#v2BrandHome')?.addEventListener('click', studentHeader
      ? () => app.navigateStudentView ? app.navigateStudentView('today') : window.location.assign('/student')
      : app.goHome);
    const products = { home: app.goHome, qbank: app.openQbank, knowledge: app.openKnowledge,
      deeptutor: () => window.MingshiV2Modules.ModuleDeepTutor.open() };
    for (const links of useSidebar ? [root, sidebar] : [root]) {
      links.querySelectorAll('[data-v2-product]').forEach(link => link.addEventListener('click', event => {
        if (!products[link.dataset.v2Product] || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        products[link.dataset.v2Product]();
      }));
    }
    root.querySelector('#openAuthModalBtn')?.addEventListener('click', app.openLogin);
    root.querySelector('#v2OpenAdminBtn')?.addEventListener('click', () => {
      menu.open = false;
      app.openAdmin();
    });
    root.querySelector('#v2OpenThresholdBtn')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiV2Components.StatusBar.openThresholdModal();
    });
    root.querySelector('#v2SignOutBtn')?.addEventListener('click', app.signOut);
    root.querySelector('[data-compact-downloads]')?.addEventListener('click', () => {
      menu.open = false;
      window.MingshiDownloads?.openModal();
    });
    root.querySelectorAll('[data-staff-view]').forEach(button => button.addEventListener('click', () => {
      button.closest('details').open = false;
      app.selectDemo(button.dataset.staffView);
    }));
    root.querySelector('#v2RoleDemoSelect')?.addEventListener('change', event => {
      const panel = event.currentTarget.closest('details');
      panel.open = false;
      panel.querySelector('summary').focus();
      app.selectDemo(event.currentTarget.value);
    });
    root.querySelector('#globalDownloadsCenterBtn')?.addEventListener('click', () => {
      if (account) window.MingshiDownloads?.openModal();
      else app.openLogin();
    });
    bindSceneLinks(root, app);
    bindStepLinks(root, app);
    window.MingshiDownloads?.updateHeaderBadge?.();
  }

  window.MingshiV2Components = window.MingshiV2Components || {};
  window.MingshiV2Components.TopNav = { render: renderTopNav, pageTitle, renderLandingEntries, stepLinks, bindStepLinks };
})();
