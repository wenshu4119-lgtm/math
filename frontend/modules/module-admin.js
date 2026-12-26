// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 管理员/规划师后台【按科聚合派单台 & 激活码管理台】(/#admin)
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const family = () => window.MingshiV2Components?.FamilyBinding;
  const studentProfile = () => window.MingshiV2Components?.AdminStudentProfile;
  const skeleton = (label, rows) => window.MrxuStaffConsole?.skeleton(label, rows) || `<p role="status">${label}</p>`;
  let warmUsers = null;

  const scenes = {
    junior_burst: '初中单科爆破',
    senior_burst: '高中单科爆破',
    senior_full: '高中全脱产',
    art_full: '艺考生全脱产',
    zhongkao_full: '中考冲刺全脱产',
    online_member: '线上自主提分与学习效果检测',
    qbank_practice: '九维题库刷题'
  };
  const subjects = {
    cn: '语文', math: '数学', en: '英语', hist: '历史', geo: '地理',
    politics: '政治', phys: '物理', chem: '化学', bio: '生物'
  };
  const localUi = {
    activeTab: 'today',
    assetTab: 'summary',
    workbench: null,
    workbenchError: '',
    workbenchLoading: false,
    subjectFilter: 'all',
    categoryFilter: 'all',
    loadingBoard: false,
    boardData: null,
    selectedNodeIds: new Set(),
    teacherName: '授课老师',
    lastDispatchResult: null,

    users: [],
    usersLoaded: false,
    usersLoading: false,
    usersQuery: '',
    usersHasMore: false,
    lessonStudents: [],
    lessonAssignmentsAvailable: null,
    lessonStudentsLoaded: false,
    lessonStudentsLoading: false,
    lessonQuery: '',
    lessonStudentId: '',
    lessonSubject: 'all',
    lessonBoard: null,
    lessonRequest: 0,
    lessonLoading: false,
    lessonError: ''
  };

  function isAdmin() {
    return Boolean(window.MingshiV2Api?.isLoggedIn?.() && window.MingshiV2Api?.getRole?.() === 'admin');
  }

  function adminOwner() {
    const session = window.MingshiV2Api.getSessionAuth();
    return session?.accountId || session?.studentId;
  }

  let jingjiangProbe;
  let jingjiangWorkspace;
  let manualEditor;
  let insertAnchor;
  function directInsert(host) {
    if(!insertAnchor||!host?.openAt)return;
    const anchor=insertAnchor;insertAnchor=null;
    void host.openAt(anchor);
  }


  function mountManualEditor(rootEl) {
    const host = rootEl.querySelector('[data-admin-manual-question]');
    if (!host) return;
    // Keep an unfinished entry in memory across workbench tabs for this administrator only.
    if (manualEditor) {
      host.replaceWith(manualEditor);directInsert(manualEditor);
      return;
    }
    manualEditor = host;
    host.innerHTML = skeleton('正在加载录入工作区', 2);
    void import('/frontend/components/admin-manual-question.js?v=sha256-c946d48d96c96d9eb2b8').then(({ mountManualQuestion }) => {
      if (host !== manualEditor) return;
      return mountManualQuestion(host, window.MingshiV2Api, () => void loadWorkbench(rootEl)).then(()=>directInsert(host));
    }).catch(() => {
      if (host !== manualEditor) return;
      host.innerHTML = '<p role="alert">录入工作区加载失败。</p><button type="button" class="v2-btn">重新加载</button>';
      host.querySelector('button').onclick = () => { manualEditor = null; mountManualEditor(rootEl); };
    });
  }

  function jingjiangRoute() {
    return window.location.pathname === '/admin' && new URLSearchParams(window.location.search).get('jingjiang') === '1';
  }

  function verifyJingjiangAccess() {
    const api = window.MingshiV2Api;
    if (!isAdmin() || api.getSessionAuth()?.trial) return Promise.resolve(false);
    const owner = adminOwner();
    if (!jingjiangProbe || jingjiangProbe.owner !== owner || jingjiangProbe.expires < Date.now()) {
      jingjiangProbe = { owner, expires: Date.now() + 15000,
        promise: api.requestJson('/api/admin/senior-math-jingjiang/access', { cache: 'no-store', upgradeOnLocked: false })
          .then(response => response.ok === true && response.role === 'admin').catch(() => false) };
    }
    return jingjiangProbe.promise;
  }

  function disposeJingjiang() {
    jingjiangWorkspace?.dispose?.();
    jingjiangWorkspace = null;
  }

  function navigateJingjiang(rootEl, opening) {
    if (!isAdmin() || window.MingshiV2Api.getSessionAuth()?.trial) return;
    const url = new URL('/admin', location.origin);
    if (opening) url.searchParams.set('jingjiang', '1');
    url.hash = '/admin';
    history.pushState(null, '', url.pathname + url.search + url.hash);
    render(rootEl, window.MingshiV2Store.getState());
  }

  function mountJingjiang(rootEl) {
    const owner = adminOwner();
    if (jingjiangWorkspace?.root === rootEl && jingjiangWorkspace.owner === owner && rootEl.contains(jingjiangWorkspace.host)) return;
    disposeJingjiang();
    const host = document.createElement('div');
    host.setAttribute('data-admin-jingjiang-workspace', '');
    host.innerHTML = skeleton('正在验证管理员权限', 2);
    rootEl.replaceChildren(host);
    const entry = { root: rootEl, host, owner };
    jingjiangWorkspace = entry;
    const current = () => jingjiangWorkspace === entry && host.isConnected && jingjiangRoute() && isAdmin() && adminOwner() === owner;
    const close = () => navigateJingjiang(rootEl, false);
    const failed = message => {
      if (!current()) return;
      const notice = document.createElement('p');
      notice.setAttribute('role', 'alert');
      notice.textContent = message;
      const back = document.createElement('button');
      back.type = 'button';
      back.className = 'v2-btn';
      back.textContent = '返回教务工作台';
      back.addEventListener('click', close);
      host.replaceChildren(notice, back);
    };
    void verifyJingjiangAccess().then(allowed => {
      if (!current()) return;
      if (!allowed) { failed('管理员权限暂不可用，请返回后重新登录或稍后重试。'); return; }
      return import('/public/js/admin-senior-math-jingjiang.js?v=sha256-83eed006256b4eacb025').then(module => {
        if (current()) entry.dispose = module.mountSeniorMathJingjiang(host, { api: window.MingshiV2Api,close,
          addAfter(anchor){
            if(!current())return;
            insertAnchor=anchor;
            localUi.activeTab='inventory';
            localUi.assetTab='manual';
            close();
          }
        });
      });
    }).catch(() => failed('讲义页面暂时无法加载，请返回后重试。'));
  }

  function bindJingjiangEntry(rootEl) {
    const adminTools = rootEl.querySelector('.staff-admin-head .staff-tools');
    if (!adminTools) return;
    const owner = adminOwner();
    void verifyJingjiangAccess().then(allowed => {
      if (!allowed || !adminTools.isConnected || !isAdmin() || adminOwner() !== owner || window.MingshiV2Api.getSessionAuth()?.trial) return;
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'v2-btn';
      button.setAttribute('data-admin-jingjiang-open', '');
      button.textContent = '高中数学精品 · 内容预览';
      button.addEventListener('click', () => navigateJingjiang(rootEl, true), { once: true });
      adminTools.prepend(button);
    });
  }

  function prefetchUsers(root) {
    const owner = adminOwner();
    window.MrxuStaffConsole?.idle(() => {
      if (!root.isConnected || root.dataset.activeModule !== 'admin' || !isAdmin() || adminOwner() !== owner ||
          warmUsers || localUi.usersLoaded || localUi.usersLoading || localUi.lessonStudentsLoading || localUi.lessonStudentsLoaded) return;
      const entry = { owner, expires: Date.now() + 15000 };
      warmUsers = entry;
      entry.promise = window.MingshiV2Api.fetchAdminUsers('', 0).catch(() => null);
    });
  }

  async function fetchUsers(query, offset = 0) {
    if (!query && !offset && warmUsers?.owner === adminOwner() && warmUsers.expires > Date.now()) {
      const { promise } = warmUsers;
      warmUsers = null;
      const result = await promise;
      if (result) return result;
    }
    return window.MingshiV2Api.fetchAdminUsers(query, offset);
  }

  const assignedCategory = account => account?.learnerCategory || account?.userScene;

  function categoryOptions(selected) {
    return Object.entries(scenes).map(([key, label]) => `<option value="${key}"${key === selected ? ' selected' : ''}>${label}</option>`).join('');
  }

  function subjectBindings(field, category, selected = []) {
    if (!category) return '';
    const band = ['junior_burst','zhongkao_full'].includes(category) ? 'junior' : category === 'art_full' ? 'art' : 'senior';
    const current = selected.length || category !== 'junior_burst' ? selected : ['math'];
    return window.MingshiEnrolledSubjects.markup(band, current, field);
  }

  const perSubjectNodes=new Map();
  function preserveSelected() {
    const actor=window.MingshiV2Api.getSessionAuth?.()?.accountId||'';
    for(const row of (localUi.boardData?.aggregatedNodes||[])){
      const key=[actor,localUi.categoryFilter,row.subjectKey].join('|');
      if(!perSubjectNodes.has(key))perSubjectNodes.set(key,new Set());
      const nodes=perSubjectNodes.get(key);
      if(localUi.selectedNodeIds.has(row.nodeId))nodes.add(row.nodeId);
      else if(localUi.subjectFilter!=='all')nodes.delete(row.nodeId);
    }
  }

  async function loadDispatchBoard(rootEl) {
    if (!isAdmin()) return;
    const subject = localUi.subjectFilter;
    const category = localUi.categoryFilter;
    localUi.loadingBoard = true;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const board = await window.MingshiV2Api.fetchAdminDispatchBoard(subject, 'all', category);
      if (subject === localUi.subjectFilter && category === localUi.categoryFilter){
        localUi.boardData=board;
        const actor=window.MingshiV2Api.getSessionAuth?.()?.accountId||'';
        const previous=perSubjectNodes.get([actor,category,subject].join('|'));
        const kept=previous||localUi.selectedNodeIds;
        localUi.selectedNodeIds=new Set((board.aggregatedNodes||[]).filter(row=>kept.has(row.nodeId)).map(row=>row.nodeId));
      }
    } catch (err) {
      window.MingshiV2App?.toast?.(err.message || '加载红灯派单台失败', 'warn');
    } finally {
      if (subject === localUi.subjectFilter && category === localUi.categoryFilter) {
        localUi.loadingBoard = false;
        renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  async function loadUsers(rootEl, append = false) {
    if (!isAdmin() || localUi.usersLoading) return;
    const owner = adminOwner();
    const offset = append ? localUi.users.length : 0;
    localUi.usersLoading = true;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const data = await fetchUsers(localUi.usersQuery, offset);
      if (!isAdmin() || adminOwner() !== owner) return;
      localUi.users = append ? [...localUi.users, ...data.users] : data.users;
      localUi.usersHasMore = data.hasMore;
      localUi.usersLoaded = true;
    } catch (err) {
      if (adminOwner() === owner) window.MingshiV2App?.toast?.(err.message || '学员列表加载失败', 'warn');
    } finally {
      if (adminOwner() === owner) {
        localUi.usersLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'users') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  function renderUsers() {
    return `
      <div class="scene-actions"><a href="/admin#direct-grant" class="v2-btn v2-btn-primary">极速建档授权</a><button type="button" class="v2-btn" data-adm-tab="codes">会员等级与激活码管理</button></div>
      <section class="v2-card">
        <h3 class="v2-card-title">学员管理</h3>
        <form id="admUserSearchForm" class="v2-filter-row">
          <input type="search" name="query" class="v2-input" value="${esc(localUi.usersQuery)}" aria-label="搜索学员" placeholder="姓名或学员编号">
          <button class="v2-btn v2-btn-sm" data-staff-icon="search" data-staff-tool ${localUi.usersLoading ? 'disabled' : ''}>搜索</button>
        </form>
        <div style="overflow-x:auto;margin-top:12px;">
          <table class="v2-table">
            <thead><tr><th>学员</th><th>教学类别</th><th>报名授权科目</th><th>目标分</th><th>家庭绑定码</th><th>操作</th></tr></thead>
            <tbody>
              ${localUi.users.map(user => `
                <tr data-adm-user="${esc(user.studentId)}">
                  <td><strong>${esc(user.displayAlias || '学员')}</strong><div>${esc(user.studentId)}</div>
                    <span class="v2-badge blue">${esc(user.categoryLabel || scenes[assignedCategory(user)] || '待分类')}</span></td>
                  <td><select class="v2-select" data-adm-user-scene aria-label="${esc(user.displayAlias || '学员')}的教学类别">
                    ${categoryOptions(assignedCategory(user))}
                  </select></td>
                  <td data-adm-user-binding>${subjectBindings('data-adm-user-subjects', assignedCategory(user), user.subjectKeys || [])}</td>
                  <td><input type="number" class="v2-input" min="1" max="750" step="1" value="${Number(user.targetScore || 400)}"
                    data-adm-target aria-label="${esc(user.displayAlias || '学员')}的目标分" style="width:88px"></td>
                  <td data-adm-family-code>未生成</td>
                  <td><div class="v2-filter-row">
                    ${studentProfile()?.actions(user.studentId) || ''}
                    <button type="button" class="v2-btn v2-btn-sm" data-adm-user-hotspots data-staff-icon="circle-help" data-staff-tool>查看卡壳提问</button>
                    <button type="button" class="v2-btn v2-btn-sm" data-adm-user-membership data-staff-icon="shield-check" data-staff-tool>会员权益</button>
                    ${window.MingshiV2Modules.ModuleAdminAccounts?.parentLinkMarkup?.() || ''}
                    <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" data-adm-save-user data-staff-icon="check" data-staff-tool data-staff-tone="success">保存</button>
                  </div></td>
                </tr>
              `).join('') || `<tr><td colspan="6">${localUi.usersLoading ? skeleton('正在加载学员') : '没有符合条件的学员'}</td></tr>`}
            </tbody>
          </table>
        </div>
        ${localUi.usersHasMore ? `<button type="button" id="admMoreUsersBtn" class="v2-btn v2-btn-sm" ${localUi.usersLoading ? 'disabled' : ''}>加载更多</button>` : ''}
      </section>
    `;
  }

  function openUserHotspots(rootEl, studentId, opener) {
    if (!isAdmin() || !rootEl.isConnected) return;
    const student = localUi.users.find(user => user.studentId === studentId);
    const deepTutor = window.MingshiV2Modules.ModuleDeepTutor;
    if (!student || !deepTutor) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminDeepTutorStudentTitle');
    dialog.innerHTML = `<header class="workbench-page-head">
      <h2 id="adminDeepTutorStudentTitle">${esc(student.displayAlias || '学员')}</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button>
    </header><div data-adm-deeptutor-hotspots></div>`;
    rootEl.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    window.WYJMotion.openDrawer(dialog, opener);
    deepTutor.renderHotspots(dialog.querySelector('[data-adm-deeptutor-hotspots]'), studentId);
  }

  async function loadLessonStudents(rootEl) {
    if (!isAdmin() || localUi.lessonStudentsLoading) return;
    const owner = adminOwner();
    localUi.lessonStudentsLoading = true;
    localUi.lessonError = '';
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const [result, assignments] = await Promise.all([
        fetchUsers(localUi.lessonQuery),
        window.MingshiV2Api.requestJson?.('/api/v1/combat/admin/lesson-assignment-status',
          { upgradeOnLocked:false }).catch(() => null)
      ]);
      if (!isAdmin() || adminOwner() !== owner) return;
      localUi.lessonAssignmentsAvailable = assignments?.available ?? null;
      localUi.lessonStudents = result.users || [];
      localUi.lessonStudentsLoaded = true;
    } catch (error) {
      if (adminOwner() === owner) localUi.lessonError = error.message || '学员列表加载失败。';
    } finally {
      if (adminOwner() === owner) {
        localUi.lessonStudentsLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'lessons') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  async function loadLessonBoard(rootEl, { clear = false, warning = '' } = {}) {
    const studentId = localUi.lessonStudentId;
    if (!studentId || !isAdmin()) return;
    const owner = adminOwner();
    const request = ++localUi.lessonRequest;
    const isCurrent = () => isAdmin() && adminOwner() === owner &&
      studentId === localUi.lessonStudentId && request === localUi.lessonRequest;
    localUi.lessonLoading = true;
    localUi.lessonError = '';
    if (clear) localUi.lessonBoard = null;
    renderContent(rootEl, window.MingshiV2Store.getState());
    try {
      const board = await window.MingshiV2Api.fetchAdminLessonBoard(studentId);
      if (isCurrent()) localUi.lessonBoard = { ...board, crossScheduleWarning:warning };
    } catch (error) {
      if (isCurrent()) localUi.lessonError = error.message || '排课数据读取失败。';
    } finally {
      if (isCurrent()) {
        localUi.lessonLoading = false;
        if (rootEl.isConnected && localUi.activeTab === 'lessons') renderContent(rootEl, window.MingshiV2Store.getState());
      }
    }
  }

  function refreshStudentProfile(rootEl, { studentId, removed }) {
    warmUsers = null;
    localUi.boardData = null;
    localUi.usersLoaded = localUi.lessonStudentsLoaded = false;
    const selected = localUi.lessonStudentId === studentId;
    if (removed) {
      localUi.users = localUi.users.filter(student => student.studentId !== studentId);
      localUi.lessonStudents = localUi.lessonStudents.filter(student => student.studentId !== studentId);
      if (selected) {
        localUi.lessonStudentId = '';
        localUi.lessonSubject = 'all';
        localUi.lessonBoard = null;
        localUi.lessonLoading = false;
        localUi.lessonRequest++;
      }
    }
    if (selected && !removed) localUi.lessonBoard = null;
    if (localUi.activeTab === 'users') void loadUsers(rootEl);
    if (localUi.activeTab === 'lessons') {
      void loadLessonStudents(rootEl);
      if (selected && !removed) void loadLessonBoard(rootEl, { clear: true });
    }
    if (localUi.activeTab === 'accounts' || localUi.activeTab === 'direct') {
      localUi.workbench = null;
      return;
    }
    void loadWorkbench(rootEl);
  }

  function lessonSubject(lesson) {
    return lesson.subjectKey || lesson.subject;
  }

  function lessonNumber(lesson) {
    return lesson.lessonNumber ?? lesson.courseOrder ?? lesson.lessonIndex ?? '—';
  }

  function lessonCompleted(lesson) {
    return Boolean(lesson.completedAt || ['done', 'completed'].includes(lesson.status));
  }

  function nextPendingLesson(lessons) {
    return lessons.find(lesson => lesson.date && !lessonCompleted(lesson)) || lessons.find(lesson => !lessonCompleted(lesson));
  }

  function renderLessonBoard() {
    const board = localUi.lessonBoard;
    const lessons = board?.lessons || [];
    const plans = (board?.plans || []).map(row => row.plan || row);
    const subjectKeys = [...new Set([...plans.map(plan => lessonSubject(plan)), ...lessons.map(lessonSubject)].filter(Boolean))];
    const firstBySubject = new Map();
    for (const lesson of lessons) {
      const key = lessonSubject(lesson);
      const previous = firstBySubject.get(key);
      if (!previous || Number(lessonNumber(lesson)) < Number(lessonNumber(previous))) firstBySubject.set(key, lesson);
    }
    const visibleLessons = lessons.filter(lesson => localUi.lessonSubject === 'all' || lessonSubject(lesson) === localUi.lessonSubject);
    const next = nextPendingLesson(visibleLessons);
    const students = [...localUi.lessonStudents];
    if (board?.student && !students.some(student => student.studentId === board.student.studentId)) students.unshift(board.student);
    return `<section class="v2-card" aria-label="教务总控与排课台">
      <h3 class="v2-card-title">教务总控与排课台</h3>
      ${localUi.lessonAssignmentsAvailable === false || (board?.appointments?.ok && !board.appointments.assignments?.length)
        ? window.MrxuReservations?.assignmentGuide?.() || '' : ''}
      <button type="button" class="v2-btn v2-btn-sm" data-admin-art-mock="catalog" data-staff-icon="clipboard-list">布置阶段模考</button>
      <form data-adm-lesson-search class="v2-filter-row">
        <input type="search" name="query" class="v2-input" aria-label="搜索排课学员" placeholder="姓名或学员编号" value="${esc(localUi.lessonQuery)}">
        <button class="v2-btn v2-btn-sm" data-staff-icon="search" data-staff-tool ${localUi.lessonStudentsLoading ? 'disabled' : ''}>搜索学员</button>
      </form>
      <div class="v2-filter-row" style="margin-top:12px;">
        ${students.length ? `<label>学员 <select class="v2-select" data-adm-lesson-student>
          <option value="">选择学员</option>${students.map(student => `<option value="${esc(student.studentId)}"${student.studentId === localUi.lessonStudentId ? ' selected' : ''}>${esc(student.displayAlias || student.studentId)}</option>`).join('')}
        </select></label>` : `<span role="status">${localUi.lessonStudentsLoading ? '正在读取学员' : '暂无匹配的学员'}</span>`}
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-refresh data-staff-icon="refresh-cw" data-staff-tool ${!localUi.lessonStudentId || localUi.lessonLoading ? 'disabled' : ''}>刷新排课</button>
        ${studentProfile()?.actions(localUi.lessonStudentId) || ''}
        <a class="v2-btn v2-btn-sm" href="https://lesson.mrxu.uk/?studentId=${encodeURIComponent(localUi.lessonStudentId || '')}" target="_blank" rel="noopener">打开独立排课台</a>
      </div>
      ${localUi.lessonError ? `<p role="alert">${esc(localUi.lessonError)}</p>` : ''}
      ${board?.crossScheduleWarning ? `<p role="alert">${esc(board.crossScheduleWarning)}</p>` : ''}
      ${localUi.lessonLoading && !board ? skeleton('正在读取学员课表') : ''}
      ${!localUi.lessonLoading && board?.student?.studentId === localUi.lessonStudentId ? '<div data-adm-deeptutor-hotspots></div>' : ''}
      ${board ? '<div data-adm-plan-review></div>' : ''}
      ${board ? `<div style="overflow-x:auto;margin-top:12px;">
        <p>全脱产每日总学习预算 630 分钟，面授上限 3 节且合计不超过 360 分钟。选择「办理课次」预约授课老师和时段。</p>
        <table class="v2-table" data-adm-lesson-subject-summary>
          <caption>分科面授课时 · 每节 2 小时</caption>
          <thead><tr><th>科目</th><th>起步分 → 目标分</th><th>计划</th><th>待约</th><th>已约</th><th>完成</th><th>本科下一节</th></tr></thead>
          <tbody>${subjectKeys.map(key => {
            const plan = plans.find(row => lessonSubject(row) === key);
            const subjectLessons = lessons.filter(lesson => lessonSubject(lesson) === key);
            const nextForSubject = nextPendingLesson(subjectLessons);
            const score = plan?.startScore != null && plan?.targetScore != null ? `${Math.round(plan.startScore)} → ${Math.round(plan.targetScore)}` : '—';
            const pending=subjectLessons.filter(row=>!lessonCompleted(row));
            const reserved=pending.filter(row=>board.appointments?.reservations?.some(r=>r.lessonId===row.lessonId &&
              r.date===row.date && r.teacherId && r.startTime && r.endTime)).length;
            const forecast = subjectLessons.length;
            return `<tr><th scope="row">${esc(subjects[key] || key)}</th><td>${esc(score)}</td><td>${esc(forecast)} 节</td><td>${pending.length-reserved} 节</td><td>${reserved} 节</td>
              <td>${subjectLessons.filter(lessonCompleted).length} 节</td><td>${nextForSubject ? `第 ${esc(lessonNumber(nextForSubject))} 节 · ${esc(nextForSubject.date || '待安排')}` : '—'}</td></tr>`;
          }).join('') || '<tr><td colspan="7">该学员尚未保存带面授的学习计划。</td></tr>'}</tbody>
        </table></div>
        <div class="v2-filter-row" style="margin-top:12px;">
          <label>查看科目 <select class="v2-select" data-adm-lesson-subject><option value="all">全部科目</option>
            ${subjectKeys.map(key => `<option value="${esc(key)}"${key === localUi.lessonSubject ? ' selected' : ''}>${esc(subjects[key] || key)}</option>`).join('')}
          </select></label>
          ${next ? `<span class="v2-badge blue">当前待上 · ${esc(next.subjectLabel || subjects[lessonSubject(next)] || lessonSubject(next))}第 ${esc(lessonNumber(next))} 节 · ${esc(next.date || '待安排')}</span>` : ''}
        </div>
        <div style="overflow-x:auto;margin-top:12px;"><table class="v2-table" data-adm-lesson-sequence>
          <thead><tr><th>课程</th><th>日期</th><th>本节考点</th><th>状态</th><th>操作</th></tr></thead>
          <tbody>${visibleLessons.map(lesson => {
            const id = esc(lesson.lessonId);
            const completed = lessonCompleted(lesson);
            const booked = board.appointments?.reservations?.find(slot => slot.lessonId === lesson.lessonId);
            const topics = lesson.topics || [];
            return `<tr data-adm-lesson="${id}"><th scope="row">${esc(lesson.subjectLabel || subjects[lessonSubject(lesson)] || lessonSubject(lesson))} · 第 ${esc(lessonNumber(lesson))} 节</th>
              <td>${esc(lesson.date || '待安排')}${booked
                ? '<br>' + esc(booked.startTime + '–' + booked.endTime) + '<br>已绑定 ' + esc(booked.teacherName) + ' · 讲义署名 ' + esc(booked.signature || booked.teacherName)
                : completed ? '' : '<br>时段待预约'}</td><td>${esc(topics.map(topic => topic.nodeTitle || topic.nodeId).join('、') || '见讲义')}</td>
              <td><span class="v2-badge ${completed ? 'green' : lesson.status === 'overdue' ? 'red' : lesson === next ? 'yellow' : 'gray'}">${completed ? '已完成' : booked ? '已约' : '待约'}${!completed && lesson.status === 'overdue' ? ' · 逾期' : ''}</span></td>
              <td><div class="v2-filter-row">
                <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-operations data-staff-icon="folder-open" data-staff-tool${board.student?.learnerCategory === 'art_full' && lesson === firstBySubject.get(lessonSubject(lesson)) ? ' data-adm-lesson-kickoff' : ''}>办理课次</button>
              </div></td></tr>`;
          }).join('') || '<tr><td colspan="5">当前范围暂无面授课次。</td></tr>'}</tbody></table></div>` : '<p>选择学员后查看该学员已保存的面授安排。</p>'}
    </section>`;
  }

  function lessonQuestionHtml(question, index, { teaching = false, print = false } = {}) {
    const options = (question.options || []).map(option => `<li>${esc(typeof option === 'string'
      ? option : [option.label, option.text || option.content].filter(Boolean).join('. '))}</li>`);
    const diagram = question.diagramSvg ? `<img src="data:image/svg+xml,${encodeURIComponent(question.diagramSvg)}" alt="原题配图" style="max-width:100%;height:auto">` : '';
    const answer = question.answer ? `<p><b>参考答案</b> ${esc(question.answer)}</p>` : '';
    const analysis = teaching ? window.MingshiV2NineDimensions?.render(question, { print }) || (question.deepStudy?.sections || []).map(section =>
      `<h5>${esc(section.heading)}</h5><p style="white-space:pre-wrap;">${esc(section.body)}</p>`).join('') : '';
    const fallback = !analysis && question.analysis ? `<p style="white-space:pre-wrap;">${esc(question.analysis)}</p>` : '';
    return `<article style="margin:10px 0 16px;padding:10px;border:1px solid #E2E8F0;border-radius:8px;">
      <p><b>第 ${index + 1} 题</b> ${esc(question.stem)}</p>${options.length ? `<ol>${options.join('')}</ol>` : ''}${diagram}
      ${teaching ? `${answer}${analysis || fallback}` : `<p style="min-height:30px;border-bottom:1px solid #CBD5E1;">作答</p>
        ${answer ? `<details ${print ? 'open' : ''}><summary>授课老师参考答案与讲评</summary>${answer}${fallback}</details>` : ''}`}
    </article>`;
  }

  function lessonHandoutHtml(handout, print = false) {
    const units = handout.units || [];
    const gap = text => `<p style="color:#92400E;">${esc(text)}</p>`;
    const block = (title, material) => `<section style="padding:12px 0;border-top:1px solid #CBD5E1;">
      <h4>${esc(title)}</h4>${material}</section>`;
    const materialBySegment = {
      warmup: `<p>回顾本节考点的核心概念、使用条件和待解答的卡点。</p><ol>${units.map(unit => `<li>${esc(unit.nodeTitle)} · 卡点记录 ____________________</li>`).join('')}</ol>`,
      inClass: units.map(unit => block(unit.nodeTitle, `${(unit.conceptCard?.blocks || []).map(row =>
        `<h5>${esc(row.label)}</h5><p style="white-space:pre-wrap;">${esc(row.text || (row.lines || []).join('\n'))}</p>`).join('')}
        ${unit.motherMissing ? gap('本节未绑定可用的已审核母题，按现有教材定位与概念材料讲解。') : ''}
        ${unit.nineDimensionMissing ? gap('部分母题未存完整九维，以下展示题库已存的原始解析。') : ''}
        ${unit.motherQuestions.map((question, index) => lessonQuestionHtml(question, index, { teaching: true, print })).join('')}
        ${unit.inClassVariants.map((question, index) => lessonQuestionHtml(question, unit.motherQuestions.length + index, { print })).join('')}`)).join('')
        + (handout.phaseCoverage?.inClass?.missing ? gap(`课堂题库缺口 ${handout.phaseCoverage.inClass.missing} 道。`) : ''),
      acceptance: units.map(unit => block(unit.nodeTitle,
        unit.acceptanceQuestions.map((question, index) => lessonQuestionHtml(question, index, { print })).join('')
        + (unit.revisit ? '<p>本节为已列考点复盘，沿用原验收口径。</p>' : '')
        + (unit.acceptanceMissing ? gap(`本考点缺 ${unit.acceptanceMissing} 道已绑定的真实验收题，缺口不计正确率。`) : ''))).join(''),
      homework: `<ul>${units.map(unit => `<li>${esc(unit.nodeTitle)} · ${esc(unit.page ? `教材第 ${unit.page} 页` : (unit.chapterTitle || '见考点目录'))} · ${unit.homeworkQuestions.length} 道课后题</li>`).join('')}</ul>
        ${units.filter(unit => unit.homeworkQuestions.length || unit.reviewQuestions?.length).map(unit => block(unit.nodeTitle,
          `${unit.homeworkQuestions.length ? '<h5>课后巩固</h5>' : ''}${unit.homeworkQuestions.map((question, index) => lessonQuestionHtml(question, index, { print })).join('')}
            ${unit.reviewQuestions?.length ? '<h5>错题复习</h5>' : ''}${(unit.reviewQuestions || []).map((question, index) => lessonQuestionHtml(question, index, { print })).join('')}`)).join('')}
        ${handout.phaseCoverage?.homework?.missing ? gap(`课后题库缺口 ${handout.phaseCoverage.homework.missing} 道。`) : ''}
        ${handout.phaseCoverage?.review?.missing ? gap(`复习题库缺口 ${handout.phaseCoverage.review.missing} 道。`) : ''}`
    };
    return (handout.segments || []).map(segment => `<section style="margin:12px 0 22px;">
      <h3>${esc(segment.clock)} · ${esc(segment.title)}</h3>${materialBySegment[segment.key] || ''}</section>`).join('');
  }

  function openLessonPreview(handout, payload, opener) {
    const api = window.MingshiV2Api;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer workbench-lesson-preview';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminLessonPreviewTitle');
    const subtitle = `${handout.displayName} · ${handout.subjectLabel} · 授课老师 ${handout.teacherName}${handout.date ? ` · ${handout.date}` : ''}`;
    dialog.innerHTML = `<h2 id="adminLessonPreviewTitle">${esc(handout.title)}</h2><p>${esc(subtitle)}</p>
      <div class="v2-filter-row" style="margin:10px 0;">
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-print data-staff-icon="printer" data-staff-tool>打印 / 保存 PDF</button>
        <button type="button" class="v2-btn v2-btn-sm" data-adm-lesson-preview-word data-staff-icon="file-down" data-staff-tool>下载 Word</button>
        <button type="button" class="v2-btn v2-btn-sm" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button>
      </div>${lessonHandoutHtml(handout)}`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.querySelector('[data-adm-lesson-print]').addEventListener('click', () => api.printHtmlDocument({
      title: handout.title, subtitle, htmlBody: lessonHandoutHtml(handout, true)
    }));
    dialog.querySelector('[data-adm-lesson-preview-word]').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try { await api.downloadAdminLessonDocx(payload, `${handout.title}.docx`); }
      catch (error) { window.MingshiV2App?.toast?.(error.message || 'Word 下载失败。', 'warn'); }
      finally { button.disabled = false; }
    });
    window.WYJMotion.openDrawer(dialog, opener);
    window.MingshiV2App?.renderMath?.(dialog);
  }

  function bindLessonBoard(rootEl) {
    const store = window.MingshiV2Store;
    rootEl.querySelector('[data-lesson-assign]')?.addEventListener('click', () =>
      rootEl.querySelector('[data-adm-tab="accounts"]')?.click());
    rootEl.querySelector('[data-adm-lesson-search]')?.addEventListener('submit', event => {
      event.preventDefault();
      localUi.lessonQuery = String(new FormData(event.currentTarget).get('query') || '').trim();
      loadLessonStudents(rootEl);
    });
    rootEl.querySelector('[data-adm-lesson-student]')?.addEventListener('change', event => {
      localUi.lessonStudentId = event.target.value;
      localUi.lessonSubject = 'all';
      if (localUi.lessonStudentId) loadLessonBoard(rootEl, { clear: true });
      else {
        localUi.lessonBoard = null;
        localUi.lessonLoading = false;
        renderContent(rootEl, store.getState());
      }
    });
    rootEl.querySelector('[data-adm-lesson-subject]')?.addEventListener('change', event => {
      localUi.lessonSubject = event.target.value;
      renderContent(rootEl, store.getState());
    });
    rootEl.querySelector('[data-adm-lesson-refresh]')?.addEventListener('click', () => loadLessonBoard(rootEl));
    rootEl.querySelectorAll('[data-adm-lesson]').forEach(row => {
      const lesson = localUi.lessonBoard?.lessons?.find(entry => entry.lessonId === row.dataset.admLesson);
      if (!lesson) return;
      row.querySelector('[data-adm-lesson-operations]')?.addEventListener('click', event => openLessonOperations(rootEl, lesson, event.currentTarget));
    });
  }

  function openLessonOperations(root, lesson, opener) {
    const api = window.MingshiV2Api;
    const subjectKey = lessonSubject(lesson);
    const label = lesson.subjectLabel || subjects[subjectKey] || subjectKey;
    const plan = localUi.lessonBoard.plans?.map(entry => entry.plan || entry).find(entry => lessonSubject(entry) === subjectKey);
    const board = localUi.lessonBoard;
    const slot = board.appointments?.reservations?.find(item => item.lessonId === lesson.lessonId);
    const payload = { studentId: localUi.lessonStudentId, lessonId: lesson.lessonId, subjectKey,
      stage: lesson.stage || plan?.stage, planId: lesson.planId || plan?.planId, teacherName: slot?.signature || slot?.teacherName || '' };
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'adminLessonOperationTitle');
    dialog.innerHTML = `<header class="workbench-page-head"><div><h2 id="adminLessonOperationTitle">${esc(label)} · 第 ${esc(lessonNumber(lesson))} 节</h2>
      <p>${esc(lesson.date || '待安排')} · ${lessonCompleted(lesson) ? '已完成' : '待授课'}</p></div>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      <p>${esc((lesson.topics || []).map(topic => topic.nodeTitle || topic.nodeId).join('、') || '查看本节讲义获取考点。')}</p>
      <div class="workbench-actions">
        <button type="button" class="v2-btn" data-adm-lesson-preview data-staff-icon="printer">预览 / 打印讲义</button>
        <button type="button" class="v2-btn" data-adm-lesson-word data-staff-icon="file-down">下载 2h 面授讲义</button>
        ${opener.hasAttribute('data-adm-lesson-kickoff') ? '<button type="button" class="v2-btn" data-adm-art-kickoff data-staff-icon="file-down">导出艺考首课讲义</button>' : ''}
        ${lessonCompleted(lesson) ? '<button type="button" class="v2-btn" data-adm-reverse>冲正本节课时</button>' :
        '<button type="button" disabled class="v2-btn v2-btn-primary" data-adm-lesson-complete data-staff-icon="check">确认已上课</button>'}
      </div><p class="booking-note">课次编号 ${esc(lesson.lessonId)}</p>
      <p data-usage-detail role="status">${lessonCompleted(lesson)?'本次已计入 120 分钟。':slot?'正在核对预约与消课条件…':'尚未预约，请先确认老师和时段。'}</p>
      <p role="status" data-lesson-operation-message></p>
      ${lessonCompleted(lesson) ? '' : '<section data-lesson-booking></section>'}`;
    root.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    function bind(selector, action) {
      dialog.querySelector(selector)?.addEventListener('click', async event => {
        const button = event.currentTarget;
        const message = dialog.querySelector('[data-lesson-operation-message]');
        button.disabled = true;
        message.textContent = '';
        try { await action(button); }
        catch (error) { message.textContent = error.message || '面授课次操作失败。'; }
        finally { button.disabled = false; if (button.hasAttribute('data-adm-lesson-complete')) gate(); }
      });
    }
    window.MrxuReservations?.mount(dialog.querySelector('[data-lesson-booking]'), {
      board, lesson, subjectKey, subjectLabel:label,
      openAccounts:() => {
        if (!isAdmin() || localUi.lessonBoard !== board || !dialog.open) return;
        dialog.close();
        root.querySelector('[data-adm-tab="accounts"]')?.click();
      },
      isCurrent:() => isAdmin() && localUi.lessonBoard === board && localUi.lessonStudentId === payload.studentId,
      refresh:async warning => {
        window.WYJMotion.closeDrawer(dialog);
        await loadLessonBoard(root, { warning });
        void loadWorkbench(root);
      }
    });
    bind('[data-adm-lesson-preview]', async button => {
      const { handout } = await api.previewAdminLessonHandout(payload);
      if (handout && isAdmin() && dialog.open) openLessonPreview(handout, payload, button);
    });
    bind('[data-adm-lesson-word]', () => api.downloadAdminLessonDocx(payload));
    bind('[data-adm-art-kickoff]', () => window.MingshiDownloads.exportDocx({ ...payload, docType: 'art_lesson1_kickoff' }));
    const complete=dialog.querySelector('[data-adm-lesson-complete]');
    const usageText=dialog.querySelector('[data-usage-detail]');
    const usageRequest=body=>api.requestJson('/api/v1/combat/admin/lesson-reservations',{method:'POST',body:{
      ...body,studentId:payload.studentId,lessonId:payload.lessonId}});
    let usage;
    const changed=()=> slot && (dialog.querySelector('[name=startTime]')?.value!==slot.startTime ||
      dialog.querySelector('[name=teacherId]')?.value!==slot.teacherId);
    const gate=()=>{
      if (complete) complete.disabled=!usage?.eligible || changed() || !!dialog.querySelector('[data-appointment] button[type=submit]:disabled');
    };
    if (complete && slot) {
      usageRequest({action:'check-completion',version:slot.version}).then(result=>{
        if (!dialog.isConnected) return;
        usage=result.usage;
        usageText.textContent=usage?.message || '暂时无法核对，请重新打开课次。';
        gate();
      }).catch(()=>{usageText.textContent='核对失败，请重新打开课次。';});
      dialog.addEventListener('input',gate);dialog.addEventListener('change',gate);
      const booking=dialog.querySelector('[data-appointment]');
      if (booking) {
        const watcher=new MutationObserver(gate);
        watcher.observe(booking,{subtree:true,attributes:true,attributeFilter:['disabled']});
        dialog.addEventListener('close',()=>watcher.disconnect(),{once:true});
      }
    }
    bind('[data-adm-reverse]',async()=>{
      const reason=window.prompt('冲正将撤回本节 120 分钟的完成记录，保留原教学反馈和审计。请输入原因。')?.trim();
      if (!reason || !await window.MrxuDialogs.ask({title:'确认冲正本节课时？',destructive:true,accept:'确认冲正',
        detail:[board.student.displayAlias || payload.studentId,lesson.date,label,lesson.lessonId,'已上课减少 1 节',reason].join(' · ')})) return;
      await usageRequest({action:'reverse',confirmed:true,reason,completedAt:lesson.completedAt});
      window.WYJMotion.closeDrawer(dialog);
      await loadLessonBoard(root);
      void loadWorkbench(root);
    });
    bind('[data-adm-lesson-complete]', async () => {
      if (!usage?.eligible || changed() || !await window.MrxuDialogs.ask({title:'确认已上课？',accept:'确认消课',
        detail:(board.student.displayAlias || payload.studentId)+' · '+usage.message})) return;
      await api.completeAdminLesson({...payload,confirmUsage:true,bookingVersion:usage.version});
      if (!isAdmin() || payload.studentId !== localUi.lessonStudentId) return;
      window.WYJMotion.closeDrawer(dialog);
      window.MingshiV2App?.toast?.('面授完成状态已记录。', 'success');
      await loadLessonBoard(root);
      void loadWorkbench(root);
    });
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function printDispatchHandoutHtml(dispatch) {
    if (!dispatch) return;
    const formatOptions = question => (question.options || []).map(option => {
      const text = typeof option === 'string' ? option : [option.label, option.text || option.content].filter(Boolean).join('. ');
      return `<div style="margin:2px 0;">${esc(text)}</div>`;
    }).join('');
    const unitsHtml = (dispatch.units || []).map((u, idx) => `
      <div style="page-break-inside:avoid;margin-bottom:20px;border-bottom:2px solid #CBD5E1;padding-bottom:14px;">
        <h2 style="margin:0 0 8px;font-size:17px;color:#1D4ED8;">考点 ${idx + 1}：${esc(u.chapterTitle ? `${u.chapterTitle} · ` : '')}${esc(u.nodeTitle)}</h2>
        <div style="background:#FEF2F2;padding:8px 10px;border-radius:6px;margin-bottom:10px;font-size:13px;">
          <strong>涉及学员：</strong>${esc((u.stuckStudents || []).map(s => `${s.studentName}${s.wrongQIds?.length ? `(错题:${s.wrongQIds.join(',')})` : ''}`).join('；') || '全班共性强化')}
        </div>
        <div style="background:#EFF6FF;padding:8px 10px;border-radius:6px;margin-bottom:10px;font-size:13px;">
          <strong>零基础公式推导与概念卡：</strong>
          ${(u.conceptCard?.blocks || []).map(block => `
            <div><strong>${esc(block.label)}</strong></div>
            ${(block.lines || []).map(line => `<div>${esc(line)}</div>`).join('')}
          `).join('')}
        </div>
        <div>
          <strong>核心母题与九维解析：</strong>
          ${(u.motherQuestions || []).map((q, qi) => `
            <div style="margin:8px 0;padding:8px;border:1px solid #E2E8F0;border-radius:6px;">
              <div><strong>母题 ${qi + 1}：</strong>${esc(q.stem)}</div>
              ${formatOptions(q)}
              <div style="color:#166534;margin-top:4px;"><strong>参考答案：</strong>${esc(q.answer)}</div>
              ${(q.deepStudy?.sections || []).map(s => `<div style="font-size:12.5px;color:#334155;margin-top:3px;"><strong>[${esc(s.heading)}]</strong> ${esc(s.body)}</div>`).join('')}
            </div>
          `).join('')}
        </div>
        <div>
          <strong>课后变灯验收题（2道同源变式）：</strong>
          ${(u.acceptanceQuestions || []).map((q, ai) => `
            <div style="margin:6px 0;padding:8px;border:1px dashed #94A3B8;border-radius:6px;">
              <div><strong>验收题 ${ai + 1}：</strong>${esc(q.stem)}</div>
              ${formatOptions(q)}
              <div style="height:42px;"></div>
            </div>
          `).join('')}
        </div>
      </div>
    `).join('');

    window.MingshiV2Api.printHtmlDocument({
      title: dispatch.title || '《面授攻坚讲义》',
      subtitle: `授课科目：${dispatch.subjectLabel} ｜ 授课老师：${dispatch.teacherName || '授课老师'} ｜ 生成日期：${dispatch.generatedAt || ''}`,
      htmlBody: unitsHtml
    });
  }

  const workQueues = [
    ['placement', '待建档定级新学员', '办理建档', 'user-round', 'gray'],
    ['lessons', '今日待派单 / 确认课次', '办理排课', 'calendar-days', 'gray'],
    ['redLag', '红灯滞后需预警学员', '查看预警', 'activity', 'red'],
    ['unsigned', '本周待催签家校周报', '跟进签收', 'file-pen-line', 'yellow']
  ];

  const adminTabs = [
    ['today', '今日待办', 'layout-dashboard'], ['summary', '总体汇总结果', 'chart-column'], ['direct', '极速建档授权', 'zap'],
    ['dispatch', '按科聚合派单', 'list-checks'], ['lessons', '教务总控与排课台', 'calendar-days'],
    ['accounts', '学员与账号管理', 'users'], ['users', '学员档案', 'user-round'],
    ['codes', '会员等级与激活码管理', 'ticket'], ['inventory', '题库与讲义资产中心', 'library-big'],
    ['referrals', '招生渠道', 'chart-column'], ['settings','设置','activity']
  ];

  const promotionSites = [['junior', '初中诊断'], ['senior', '高中诊断'], ['art', '艺考诊断']];
  const funnelSiteLabel = { main: 'mrxu.uk', junior: 'junior.mrxu.uk', senior: 'senior.mrxu.uk', art: 'art.mrxu.uk' };

  const panelKey=()=> 'mrxu.admin.panel.'+adminOwner();
  function rememberPanel(){
    if(!isAdmin()||localUi.workbenchOwner!==adminOwner())return;
    const {activeTab,assetTab,usersQuery,lessonQuery,lessonSubject,lessonStudentId,subjectFilter,categoryFilter,enrollmentDays}=localUi;
    try{sessionStorage.setItem(panelKey(),JSON.stringify({activeTab,assetTab,usersQuery,lessonQuery,lessonSubject,
      lessonStudentId,subjectFilter,categoryFilter,enrollmentDays}));}catch{}
  }
  function restorePanel(){
    localUi.lessonSubject=localUi.subjectFilter=localUi.categoryFilter='all';
    localUi.enrollmentDays='7';
    if(window.performance?.getEntriesByType?.('navigation')?.[0]?.type!=='reload')return;
    let saved;
    try{saved=JSON.parse(sessionStorage.getItem(panelKey()));}catch{}
    if(!saved||typeof saved!=='object')return;
    if(adminTabs.some(([id])=>id===saved.activeTab))localUi.activeTab=saved.activeTab;
    if(['manual','jinkaojuan','summary'].includes(saved.assetTab))localUi.assetTab=saved.assetTab;
    for(const k of ['lessonSubject','subjectFilter'])if(Object.hasOwn(subjects,saved[k]))localUi[k]=saved[k];
    if(Object.hasOwn(scenes,saved.categoryFilter))localUi.categoryFilter=saved.categoryFilter;
    if(saved.enrollmentDays==='30')localUi.enrollmentDays='30';
    for(const k of ['usersQuery','lessonQuery','lessonStudentId']){
      if(typeof saved[k]==='string'&&saved[k].length<=128)localUi[k]=saved[k];
    }
  }
  function maintenanceMarkup(){
    return `<section class="staff-settings" aria-labelledby="admin-settings-title">
      <h2 id="admin-settings-title">设置与运维</h2>
      <p>查看系统状态或核对备份。只有点击一键探测才会运行健康检查。</p>
    <div class="staff-operations-side"><section class="workbench-card" aria-labelledby="adminHealthTitle">
      <div class="staff-section-head"><h2 id="adminHealthTitle">系统健康</h2>
      <button class="v2-btn v2-btn-primary" type="button" data-system-health-run data-staff-icon="activity" data-staff-tool>一键探测</button></div>
      <p role="status" data-system-health-summary></p>
      <ul data-system-health-results></ul>
    </section>
    <section class="workbench-card" data-admin-ai-quotas aria-labelledby="adminAiQuotasTitle">
      <div class="staff-section-head"><h2 id="adminAiQuotasTitle">AI 限额与默认档位</h2></div>
      <p>调整各会员档位每月每生的讲题、识图上限、估算费用硬上限（1 USD = 7.2 CNY）与软警戒比例。</p>
      <div data-admin-ai-quotas-body role="status">正在读取默认配额…</div>
    </section>
    <div data-admin-r2-backups></div></div>
    </section>`;
  }

  function promotionMarkup() {
    return `<div class="staff-operations"><section class="workbench-card" aria-labelledby="adminFunnelTitle">
      <div class="staff-section-head"><h2 id="adminFunnelTitle">招生转化</h2>
      <label class="scene-actions">统计区间
        <select class="v2-input" data-enrollment-window><option value="7">近 7 天</option><option value="30">近 30 天</option></select>
      </label></div>
      <details class="staff-definitions"><summary>统计口径</summary><p>按首次诊断触达归因。绑定、注册或认领只算身份关联。有效诊断按有作答的完整五题报告、含识别结果的真实拍卷计份。联系和报价按登记对象去重。实收按已核实的收款凭据登记，续费单列。首次正式开通按权益生效人次，首课按首次完成课次。人工授权和赠课单列，不作为收款依据。</p></details>
      <div role="status" data-enrollment-summary>${skeleton('正在读取转化数据')}</div>
      <div data-business-stages></div>
      <details class="staff-definitions" data-enrollment-journal><summary>登记联系、报价、实收、续费或赠课</summary>
        <form class="account-form">
          <label>搜索姓名或编号尾号<input class="v2-input" name="filter" type="search" autocomplete="off"></label>
          <label>线索或学员<select class="v2-select" name="key" required></select></label>
          <label>进展<select name="action" class="v2-select"><option value="contact">已联系</option><option value="quote">已报价</option>
            <option value="paid">实收（不含续费）</option><option value="renewal">续费收款</option><option value="gift">赠课</option></select></label>
          <label hidden>金额（元）<input type="number" class="v2-input" min="0.01" step="0.01" name="amount"></label>
          <label hidden>赠送课时<input type="number" class="v2-input" min="1" max="1000" step="1" name="hours"></label>
          <label hidden>收款回单编号<input class="v2-input" maxlength="80" name="receipt" placeholder="请勿填银行卡号或密码"></label>
          <label hidden><input type="checkbox" name="confirmed"> 已核对回单，确认到账，未重复登记</label>
          <label>备注（选填）<input class="v2-input" name="note" maxlength="140"></label>
          <button type="submit" class="v2-btn v2-btn-primary">保存进展</button>
          <p>仅登记实际进展，不改变账号权益，也不会向家长发消息。</p>
          <p role="status"></p>
        </form><div data-enrollment-history></div>
      </details>
      <div class="workbench-table-wrap" data-enrollment-table></div>
    </section>
    <section class="workbench-card workbench-promotion" aria-labelledby="adminPromotionTitle">
      <h2 id="adminPromotionTitle">招生站二维码</h2>
      <div class="workbench-grid workbench-grid-three">
        ${promotionSites.map(([site, label]) => {
          const hostname = funnelSiteLabel[site];
          const file = `/public/assets/enrollment-qrs/${site}.png`;
          return `<article class="workbench-promotion-card"><h3>${label}</h3>
            <img src="${file}" width="1320" height="1320" loading="lazy" alt="${label}网站二维码">
            <a href="https://${hostname}" target="_blank" rel="noopener">${hostname}</a>
            <a class="v2-btn" href="${file}" download="${hostname}.png" data-staff-icon="download" data-staff-tool>下载高清 PNG</a></article>`;
        }).join('')}
      </div>
      <details class="workbench-promotion-card">
        <summary>极速摸底预约（最近 50 条）</summary>
        <div data-quick-booking-list>展开后读取预约。</div>
      </details></section></div>`;
  }

  const operationLabels={diagnostic:'有效诊断',contact:'已联系',quote:'已报价',paid:'实收',opened:'正式开通',firstLesson:'首课完成',renewal:'续费',gift:'赠课',manual:'人工授权'};
  const yuan=cents=>'¥'+(cents/100).toLocaleString('zh-CN',{minimumFractionDigits:2,maximumFractionDigits:2});
  function stageMarkup(stats) {
    if(!stats)return '<p>本期尚未生成经营分项。</p>';
    return `<dl class="business-stages">${Object.entries(operationLabels).map(([key,label])=>{
      const row=stats[key]||{};
      const value=key==='diagnostic'?row.records+' 份':key==='gift'?row.hours+' 课时':
        ['renewal','paid','quote'].includes(key)?yuan(row.cents):row.people+' 人';
      return `<div><dt>${label}</dt><dd>${esc(value)}</dd>
        ${['gift','renewal','paid','quote'].includes(key)?`<dd class="stage-count"><small>${Number(row.people)} 人 · ${Number(row.records)} 笔</small></dd>`:''}</div>`;
    }).join('')}</dl>`;
  }

  function bindJournal(root,refresh) {
    const host=root.querySelector('[data-enrollment-journal]');
    if(!host||host.dataset.ready)return;
    host.dataset.ready='1';
    const form=host.querySelector('form'),fields=form.elements,submit=form.querySelector('button'),status=form.querySelector('[role=status]');
    const list=host.querySelector('[data-enrollment-history]');
    const url='/api/admin/enrollment-ledger';
    const call=window.MingshiV2Api.requestJson;
    let seq=0,id=crypto.randomUUID(),timer;
    function update() {
      const action=fields.action.value;
      const money=['paid','renewal'].includes(action);
      for(const [key,on] of Object.entries({amount:money||action==='quote',receipt:money,hours:action==='gift',confirmed:money})){
        fields[key].disabled=!on;fields[key].required=on;fields[key].parentNode.hidden=!on;
      }
      fields.confirmed.checked=false;
    }
    async function load(key=''){
      const version=++seq;
      list.textContent='正在读取…';
      try{
        const {people,history}=await call(url+'?'+new URLSearchParams({query:fields.filter.value,key}));
        if(seq!==version||!host.isConnected)return;
        if(!key)fields.key.replaceChildren(new Option('选择一条记录',''),...people.map(p=>new Option(p.name+' · '+p.type+' · 尾号 '+p.suffix,p.key)));
        list.innerHTML=key?`<ol>${history.map(h=>`<li>${esc(h.at.slice(0,10))} · ${esc(operationLabels[h.action])}
          ${h.amountCents?yuan(h.amountCents):h.giftHours?Number(h.giftHours)+' 课时':''} · ${esc(h.operator||'教务')}
          ${h.receiptSuffix?' · 回单尾号 '+esc(h.receiptSuffix):''}　${esc(h.note)}</li>`).join('')}</ol>`:'';
      }catch{ if(seq===version)list.textContent='记录暂不可用，重新输入姓名可重试。'; }
    }
    host.ontoggle=()=>{if(host.open&&!fields.key.options.length)void load();};
    fields.filter.oninput=()=>{clearTimeout(timer);fields.key.replaceChildren();++seq;timer=setTimeout(()=>load(),200);};
    fields.key.onchange=()=>{fields.confirmed.checked=false;void load(fields.key.value);};
    fields.action.onchange=update;
    form.oninput=()=>{id=crypto.randomUUID();status.textContent='';};
    form.onsubmit=async e=>{
      e.preventDefault();
      if(submit.disabled||!form.reportValidity())return;
      const values=Object.fromEntries(new FormData(form));
      const body={key:values.key,action:values.action,amountCents:Math.round(Number(values.amount||0)*100),giftHours:Number(values.hours||0),
        receiptRef:values.receipt||'',note:values.note,confirmed:!!values.confirmed,id};
      submit.disabled=true;
      try{
        await call(url,{method:'POST',body});
        id=crypto.randomUUID();
        status.textContent='已登记，账号权益保持原状。';
        for(const k of ['note','amount','receipt','hours'])fields[k].value='';
        fields.confirmed.checked=false;
        await load(fields.key.value);await refresh();
      }catch(err){status.textContent=[409,404,422].includes(err.status)?err.message:'登记未确认，请保持内容不变并重试。';}
      finally{submit.disabled=false;}
    };
    update();
  }

  function funnelRow(row, label, tag = '全部') {
    const rate = value => Number.isFinite(value) ? value.toLocaleString('zh-CN') + '%' : '—';
    return `<tr><th scope="row">${esc(label)}</th><td>${esc(tag)}</td>
      <td>${Number(row.diagnosedCount)}（拍卷 ${Number(row.photoCount)}，摸底 ${Number(row.quickCount)}）</td>
      <td>${Number(row.leadCount)}</td><td>${Number(row.openedCount)}</td>
      <td>${rate(row.touchToLead)}</td><td>${rate(row.leadToOpened)}</td><td>${rate(row.touchToOpened)}</td></tr>`;
  }

  async function loadEnrollmentFunnel(root) {
    const feedback = root.querySelector('[data-enrollment-summary]');
    if (!feedback) return;
    const select = root.querySelector('[data-enrollment-window]');
    select.value=localUi.enrollmentDays||'7';
    select.onchange=()=>{localUi.enrollmentDays=select.value;rememberPanel();};
    const table = root.querySelector('[data-enrollment-table]');
    try {
      let { windows } = await window.MingshiV2Api.requestJson('/api/admin/enrollment-funnel');
      const renderWindow = () => {
        const windowStats = windows?.find(period => period.days === Number(select.value));
        if (!windowStats) {
          feedback.textContent = '转化数据暂不可用。';
          return;
        }
        feedback.textContent = '';
        root.querySelector('[data-business-stages]').innerHTML=stageMarkup(windowStats.operations);
        table.innerHTML = `<table class="workbench-table" aria-label="近 ${windowStats.days} 天招生转化">
          <thead><tr><th>站点</th><th>销售归因标签</th><th>诊断触达</th><th>身份关联</th><th>关联后开通</th>
          <th>触达 → 关联</th><th>关联 → 开通</th><th>触达 → 开通</th></tr></thead><tbody>
          ${funnelRow(windowStats.totals, '全站')}
          ${windowStats.sites.map(site => funnelRow(site, funnelSiteLabel[site.site]) +
            site.tags.map(tag => funnelRow(tag, funnelSiteLabel[site.site], tag.tag || '未标记')).join('')).join('')}
          </tbody></table>`;
      };
      bindJournal(root,async()=>{
        try{({windows}=await window.MingshiV2Api.requestJson('/api/admin/enrollment-funnel'));renderWindow();}
        catch{feedback.textContent='登记已保存，统计暂未更新，请刷新。';}
      });
      select.addEventListener('change', renderWindow);
      renderWindow();
    } catch {
      feedback.textContent = '转化数据暂不可用。';
    }
  }

  function bindSystemHealth(root) {
    const button = root.querySelector('[data-system-health-run]');
    const feedback = root.querySelector('[data-system-health-summary]');
    const list = root.querySelector('[data-system-health-results]');
    const labels = { d1Read: 'D1 读取', d1Write: 'D1 写入', r2: 'R2 存储',
      primaryModel: '主多模态模型', backupModel: '备多模态模型' };
    const stateLabels = { green: '正常', yellow: '待确认', red: '异常' };
    const reasons = { not_configured: '未配置', timeout: '响应超时', rate_limited: '服务限流',
      access_denied: '授权失败', unavailable: '服务不可用' };
    button.addEventListener('click', async () => {
      button.disabled = true;
      feedback.textContent = '正在探测…';
      list.replaceChildren();
      try {
        const { status, checks } = await window.MingshiV2Api.requestJson('/api/admin/system-health', { method: 'POST' });
        list.innerHTML = checks.map(check => {
          const state = Object.hasOwn(stateLabels, check.status) ? check.status : 'red';
          const detail = reasons[check.code] || (Number.isFinite(check.latencyMs) ? check.latencyMs + ' 毫秒' : '');
          return `<li><span class="v2-badge ${state}">${stateLabels[state]}</span> ${esc(labels[check.key])} ${esc(detail)}</li>`;
        }).join('');
        feedback.textContent = '系统状态 · ' + (stateLabels[status] || '异常');
      } catch {
        feedback.textContent = '探测请求失败，请稍后重试。';
      } finally {
        button.disabled = false;
      }
    });
  }

  function bindAdminOperations(root) {
    const bookingList = root.querySelector('[data-quick-booking-list]');
    bookingList?.closest('details').addEventListener('toggle', async event => {
      if (!event.currentTarget.open) return;
      bookingList.textContent = '正在读取预约…';
      try {
        const { bookings } = await window.MingshiV2Api.requestJson('/api/admin/enrollment/quick-bookings');
        if (!bookings?.length) {
          bookingList.textContent = '暂无预约。';
          return;
        }
        const list = document.createElement('ul');
        list.append(...bookings.map(booking => {
          const item = document.createElement('li');
          const at = new Date(booking.bookedAt.replace(' ', 'T') + 'Z');
          const date = new Intl.DateTimeFormat('zh-CN', {
            timeZone: 'Asia/Shanghai', dateStyle: 'short', timeStyle: 'short'
          }).format(at);
          const phone = document.createElement('a');
          phone.href = 'tel:' + booking.phone;
          phone.textContent = booking.phone;
          item.append(document.createTextNode(date + ' · ' + booking.subject + ' · ' + booking.name + ' · '), phone,
            document.createTextNode(' · 预计 ' + booking.estimatedLessons + ' 次 2h 面授课'));
          const open=document.createElement('button');
          open.type='button';open.className='v2-btn v2-btn-sm';open.dataset.intakeSource='quick:'+booking.id;
          open.textContent='查重并建档';item.append(open);
          return item;
        }));
        bookingList.replaceChildren(list);
      } catch (error) { bookingList.textContent = error.message || '预约暂时无法读取。'; }
    });
    void loadEnrollmentFunnel(root);
  }

  function bindAdminAiQuotas(root) {
    const body = root.querySelector('[data-admin-ai-quotas-body]');
    if (!body) return;
    const draw = tiers => {
      body.innerHTML = `<div class="workbench-table-wrap"><table class="v2-table">
        <thead><tr><th>套餐档位</th><th>月讲题上限(次)</th><th>月识图上限(次)</th><th>月费用硬上限(元)</th><th>软警戒(%)</th><th>操作</th></tr></thead>
        <tbody>${(tiers || []).map(t => `<tr data-ai-tier-row="${esc(t.tierKey)}">
          <td><strong>${esc(t.tierLabel)}</strong><br><small>${esc(t.tierKey)}</small></td>
          <td><input type="number" class="v2-input" min="0" max="100000" step="1" name="monthlyAskLimit" value="${Number(t.monthlyAskLimit || 0)}" aria-label="${esc(t.tierLabel)}月讲题上限"></td>
          <td><input type="number" class="v2-input" min="0" max="100000" step="1" name="monthlyVisionLimit" value="${Number(t.monthlyVisionLimit || 0)}" aria-label="${esc(t.tierLabel)}月识图上限"></td>
          <td><input type="number" class="v2-input" min="0" max="10000" step="0.5" name="monthlyCostLimitCny" value="${Number(t.monthlyCostLimitCny || 0)}" aria-label="${esc(t.tierLabel)}月费用上限"></td>
          <td><input type="number" class="v2-input" min="10" max="100" step="5" name="softWarnPct" value="${Math.round(Number(t.softWarnRatio || 0.7) * 100)}" aria-label="${esc(t.tierLabel)}软警戒比例"></td>
          <td><button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-save-ai-tier="${esc(t.tierKey)}">保存</button></td>
        </tr>`).join('')}</tbody>
      </table></div><p role="status" data-admin-ai-quotas-status></p>`;
      const statusEl = body.querySelector('[data-admin-ai-quotas-status]');
      body.querySelectorAll('[data-save-ai-tier]').forEach(btn => btn.addEventListener('click', async () => {
        const tierKey = btn.dataset.saveAiTier;
        const row = btn.closest('tr');
        btn.disabled = true;
        statusEl.textContent = '正在保存档位限额…';
        try {
          const readNum = name => Number(row.querySelector(`[name="${name}"]`)?.value);
          const payload = {
            tierKey,
            monthlyAskLimit: Math.trunc(readNum('monthlyAskLimit')),
            monthlyVisionLimit: Math.trunc(readNum('monthlyVisionLimit')),
            monthlyCostLimitCny: readNum('monthlyCostLimitCny'),
            softWarnRatio: Math.max(0.05, Math.min(1, readNum('softWarnPct') / 100))
          };
          const res = await window.MingshiV2Api.requestJson('/api/v1/admin/ai/quotas', { method: 'POST', body: payload });
          if (!body.isConnected) return;
          draw(res.tiers);
          const msg = body.querySelector('[data-admin-ai-quotas-status]');
          if (msg) msg.textContent = `已更新「${tierKey}」默认限额，立即对未单独覆盖的学员生效。`;
        } catch (err) {
          if (statusEl.isConnected) statusEl.textContent = err.message || '保存失败，请检查输入值。';
        } finally {
          if (btn.isConnected) btn.disabled = false;
        }
      }));
    };
    void window.MingshiV2Api.requestJson('/api/v1/admin/ai/quotas', { cache: 'no-store' })
      .then(res => { if (body.isConnected) draw(res.tiers); })
      .catch(err => { if (body.isConnected) body.textContent = err.message || '默认 AI 配额暂无法读取。'; });
  }

  function bindMaintenance(root){
    bindSystemHealth(root);
    bindAdminAiQuotas(root);
    const backupHost = root.querySelector('[data-admin-r2-backups]');
    void import('/frontend/components/admin-r2-backups.js').then(({ createR2BackupCard }) => {
      if (backupHost.isConnected) backupHost.append(createR2BackupCard());
    }).catch(() => { backupHost.textContent = '备份列表暂不可用。'; });
  }

  async function loadWorkbench(root) {
    if (localUi.workbenchLoading || !isAdmin()) return;
    localUi.workbenchLoading = true;
    localUi.workbenchError = '';
    const owner = adminOwner();
    const button = root.querySelector('[data-admin-reload]');
    if (button) button.disabled = true;
    try {
      const data = await window.MingshiV2Api.requestJson('/api/v1/combat/admin/workbench');
      if (isAdmin() && adminOwner() === owner) localUi.workbench = data;
    } catch (error) {
      if (isAdmin() && adminOwner() === owner) localUi.workbenchError = error.message || '今日待办暂时无法读取。';
    }
    finally {
      if (isAdmin() && adminOwner() === owner) {
        localUi.workbenchLoading = false;
        if (root.isConnected && root.dataset.activeModule === 'admin') {
          if (localUi.activeTab === 'today' || (localUi.activeTab === 'inventory' && localUi.assetTab === 'summary')) renderContent(root, window.MingshiV2Store.getState());
          else {
            const currentButton = root.querySelector('[data-admin-reload]');
            if (currentButton) currentButton.disabled = false;
          }
        }
      }
    }
  }

  function workbenchMarkup() {
    const board = localUi.workbench;
    return `<section class="workbench-card staff-summary" aria-labelledby="adminTodayTitle">
      <div class="staff-section-head"><div><h2 id="adminTodayTitle">今日待办</h2>
        ${board?.today ? `<time datetime="${esc(board.today)}">${esc(board.today)}</time>` : ''}</div>
        <div class="staff-tools" role="group" aria-label="班级督导操作">
          <button type="button" class="v2-btn v2-btn-sm" data-admin-art-teaching data-staff-icon="graduation-cap">本周教学同步督导台</button>
          <button type="button" class="v2-btn v2-btn-sm" data-admin-art-mock="assignments" data-staff-icon="clipboard-list">本周阶段模考、打印与录分</button>
        </div>
      </div>
      ${localUi.workbenchError ? `<p role="alert">${esc(localUi.workbenchError)}</p>` : ''}
      <div class="workbench-table-wrap"><table class="workbench-table" aria-labelledby="adminTodayTitle">
        <thead><tr><th scope="col">事项</th><th scope="col">待办</th><th scope="col">操作</th></tr></thead>
        <tbody>${workQueues.map(([key, title, label, icon, tone]) => {
          const count = board?.[key]?.length;
          const value = count ?? '—';
          const owner={placement:'建档教务',lessons:'排课教务与任课教师',redLag:'任课教师',unsigned:'家校跟进教务'}[key];
          return `<tr><th scope="row">${title}<small class="queue-owner">${owner}</small></th><td><span class="v2-badge ${count > 0 ? tone : 'gray'}${count == null && !localUi.workbenchError ? ' staff-placeholder' : ''}" ${count == null && !localUi.workbenchError ? 'role="status" aria-label="正在读取"' : ''}>${value}</span></td>
            <td><button type="button" class="v2-btn v2-btn-sm" data-admin-queue="${key}" data-staff-icon="${icon}">${label}</button></td></tr>`;
        }).join('')}</tbody>
      </table></div>
    </section>`;
  }

  function inventoryMarkup() {
    const board = localUi.workbench;
    if (!board) return `<section class="workbench-card"><h2>题库与知识库数据概览</h2>${localUi.workbenchError ? `<p role="alert">${esc(localUi.workbenchError)}</p>` : skeleton('正在读取统计')}</section>`;
    const counts = rows => new Map((rows || []).map(row => [`${row.stage}/${row.subjectKey}`, Number(row.count)]));
    const questions = counts(board.questions);
    const cards = counts(board.cards);
    return `<section class="workbench-card"><h2>题库与知识库数据概览</h2><div class="workbench-table-wrap">
      <table class="workbench-table"><thead><tr><th>学段</th><th>学科</th><th>可用题目</th><th>知识卡</th><th>直达</th></tr></thead><tbody>
      ${[['senior', '高中', Object.keys(subjects)], ['junior', '初中', ['cn','math','en','phys','chem']]].flatMap(([stage, name, keys]) =>
        keys.map(key => `<tr><td>${name}</td><th scope="row">${esc(subjects[key])}</th><td>${questions.get(`${stage}/${key}`) || 0}</td>
          <td>${cards.get(`${stage}/${key}`) || 0}</td><td><a href="/qbank?stage=${stage}&amp;subject=${key}">题库</a> ·
          <a href="/knowledge?stage=${stage}&amp;subject=${key}">知识卡</a></td></tr>`)).join('')}
      </tbody></table></div></section>`;
  }

  function followUpControls(row,i) {
    if (!row.reportVersion) return '';
    const follow=row.follow||{};
    const date=value=>new Date(value).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false});
    return `<div class="follow-actions" data-follow="${i}"><small>${esc(row.periodStart)} 至 ${esc(row.periodEnd)} · 版本 ${esc(row.reportVersion.slice(0,9))}</small>
      <p role="status">${follow.corrected?'已更正 · ':''}${esc(follow.label||'待催签')}${follow.operator?' · '+esc(follow.operator)+' · '+esc(date(follow.at)):''}
      ${follow.nextContact?' · 下次 '+esc(date(follow.nextContact)):''}</p>
      <label>下次跟进（北京时间）<input class="v2-input" type="datetime-local" data-next-contact></label>
      <button type="button" class="v2-btn v2-btn-sm" data-touch="contacted">登记已联系</button>
      <button type="button" class="v2-btn v2-btn-sm" data-touch="replied">登记已回复</button></div>`;
  }
  async function markFollow(root,dialog,row,index,action) {
    const holder=dialog.querySelector('[data-follow="'+index+'"]');
    if(!holder||!row.reportVersion)return;
    const status=holder.querySelector('[role=status]');
    const time=holder.querySelector('[data-next-contact]').value;
    const {periodStart,reportVersion,studentId,parentId}=row;
    const buttons=holder.closest('tr').querySelectorAll('button');
    buttons.forEach(b=>b.disabled=true);
    try{
      const saved=await window.MingshiV2Api.requestJson('/api/admin/family-followup',{method:'POST',body:{
        id:crypto.randomUUID(),studentId,parentId,action,periodStart,reportVersion,
        nextContact:time?time+':00+08:00':null}});
      const levels=['pending','copied','contacted','replied'];
      if(levels.indexOf(row.follow?.action)<=levels.indexOf(action))row.follow=saved;
      const follow=row.follow||saved;
      status.textContent=follow.label+' · '+follow.operator+(follow.nextContact?' · 下次 '+new Date(follow.nextContact).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai'}):'');
    }catch(error){
      status.textContent=error.status===409?'周报已更新或已签收，重新打开待办查看。':error.status===422?'请检查下次跟进时间。':'跟进记录未保存，请重试。';
      if(error.status===409)dialog.addEventListener('close',()=>loadWorkbench(root),{once:true});
    }finally{buttons.forEach(b=>b.disabled=false);}
  }

  function bindIntake(root) {
    if(root.dataset.intakeBound)return;
    root.dataset.intakeBound='1';
    root.addEventListener('click',event=>{
      const source=event.target.closest('[data-intake-source]');
      if(source&&isAdmin()){
        localUi.sourceKey=source.dataset.intakeSource;
        root.querySelector('[data-adm-tab="direct"]')?.click();
      }
      const next=event.target.closest('[data-official-placement]');
      if(next&&isAdmin()){
        localUi.placementTarget={studentId:next.dataset.officialPlacement,subjectKey:next.dataset.subject};
        root.querySelector('[data-adm-tab="accounts"]')?.click();
      }
    });
    root.addEventListener('admin:existing',event=>{
      if(!event.detail?.studentId||!isAdmin())return;
      localUi.sourceKey='';
      localUi.usersQuery=event.detail.studentId;
      root.querySelector('[data-adm-tab="users"]')?.click();
    });
  }

  function openQueue(root, key, opener) {
    const queue = workQueues.find(([name]) => name === key);
    if (!queue) return;
    const rows = localUi.workbench?.[key];
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-label', queue[1]);
    dialog.innerHTML = `<header class="workbench-page-head"><h2>${queue[1]}</h2><button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      ${rows?.length ? `<div class="workbench-table-wrap"><table class="workbench-table"><thead><tr><th>学员</th><th>处理事项</th><th>操作</th></tr></thead><tbody>
      ${rows.map((row,i) => `<tr><th scope="row">${esc(row.studentAlias || row.studentId)}
          <small class="queue-owner">跟进 · ${esc(row.follow?.operator||row.teacherName||row.staffNames||'教务待分配')}</small></th>
        <td>${esc(key === 'lessons' ? `${subjects[row.subjectKey] || row.subjectKey} 第 ${row.lessonNumber} 节 · ${row.teacherName || '待派单'}`
          : key === 'unsigned' ? row.parentName : key === 'redLag' ? '红灯滞后' : '尚未保存分科学习计划')}${key==='unsigned'?followUpControls(row,i):''}</td>
        <td><button type="button" class="v2-btn v2-btn-sm" data-admin-row="${esc(row.studentId)}" data-admin-lesson="${esc(row.lessonId || '')}" data-staff-icon="${key === 'unsigned' ? 'copy' : 'folder-open'}"${key === 'unsigned' ? ' aria-live="polite"' : ' data-staff-tool'}>${key === 'unsigned' ? row.follow?.action==='copied'?'已复制 · 再次复制':'复制催签提醒' : '打开处理'}</button></td></tr>`).join('')}
      </tbody></table></div>` : `<p>${rows ? '当前没有待办。' : esc(localUi.workbenchError || '正在读取待办。')}</p>`}
      <div class="staff-tools"><button type="button" class="v2-btn" data-admin-manage data-staff-icon="arrow-right">${key === 'placement' || key === 'unsigned' ? '打开账号管理' : '打开排课与派单'}</button>
      ${key === 'placement' ? '<button type="button" class="v2-btn v2-btn-primary" data-admin-add-student data-staff-icon="plus">+ 新增学员</button>' : ''}</div>
      ${key === 'placement' ? '<div data-admin-placement-editor></div>' : ''}`;
    const placementPanel = dialog.querySelector('[data-admin-placement-editor]');
    const adminAccounts = window.MingshiV2Modules.ModuleAdminAccounts;
    let createdStudent = false;
    (placementPanel ? document.body : root).append(dialog);
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (createdStudent && root.isConnected) void loadWorkbench(root);
    }, { once: true });
    function showPlacement(student, parentUsername, studentPassword) {
      placementPanel.innerHTML = `<div data-admin-placement-receipt></div><div data-admin-placement-membership></div><button type="button" class="v2-btn" data-admin-open-profile>打开学员档案</button>`;
      if (studentPassword) family()?.renderReceipt(placementPanel.querySelector('[data-admin-placement-receipt]'), student, studentPassword);
      void adminAccounts.renderStudentMembership(placementPanel.querySelector('[data-admin-placement-membership]'), student,
        parentUsername ? `学员账号已创建并绑定家长账号 ${parentUsername}。` : '');
      placementPanel.querySelector('[data-admin-open-profile]').onclick = () => {
        window.WYJMotion.closeDrawer(dialog);
        localUi.activeTab = 'users';
        localUi.usersQuery = student.studentId;
        void loadUsers(root);
      };
    }
    dialog.querySelector('[data-admin-add-student]')?.addEventListener('click', () => {
      adminAccounts.renderEnrollment(placementPanel, (student, parentUsername, studentPassword) => {
        createdStudent = true;
        showPlacement(student, parentUsername, studentPassword);
      });
      placementPanel.querySelector('input')?.focus();
    });
    dialog.querySelector('[data-admin-manage]').onclick = () => {
      window.WYJMotion.closeDrawer(dialog);
      root.querySelector(`[data-adm-tab="${key === 'placement' || key === 'unsigned' ? 'accounts' : 'lessons'}"]`)?.click();
    };
    if (key==='unsigned') {
      dialog.querySelectorAll('[data-touch]').forEach(btn=>{
        const index=Number(btn.closest('[data-follow]').dataset.follow);
        btn.onclick=()=>markFollow(root,dialog,rows[index],index,btn.dataset.touch);
      });
      const signed=localUi.workbench?.signed||[];
      if(signed.length)dialog.insertAdjacentHTML('beforeend',`<details><summary>已签收 · ${signed.length}</summary>
        <ul>${signed.map(row=>`<li>${esc(row.studentAlias)} · ${esc(row.parentName)} · ${esc(row.periodStart)} · 已签收
          ${esc(String(row.follow.at).slice(0,10))}</li>`).join('')}</ul></details>`);
    }
    dialog.querySelectorAll('[data-admin-row]').forEach((button, index) => button.addEventListener('click', async () => {
      if (key === 'unsigned') {
        const row = rows[index];
        try {
          const link = new URL('https://mrxu.uk/parent?sign=weekly');
          link.searchParams.set('studentId', row.studentId);
          if (row.periodStart)link.searchParams.set('periodStart',row.periodStart);
          if (row.reportVersion)link.searchParams.set('reportVersion',row.reportVersion);
          await navigator.clipboard.writeText(`${row.parentName || '家长'}您好，请登录考点消灯家长端，核对孩子姓名并确认本周学情周报。${link.href}`);
          button.textContent = '已复制';
          await markFollow(root,dialog,row,index,'copied');
        } catch (_) { button.textContent = '复制失败，请重试'; }
        return;
      }
      if (key === 'placement') {
        const student = rows.find(item => item.studentId === button.dataset.adminRow);
        if (student) showPlacement({ ...student, displayName: student.studentAlias });
        return;
      }
      window.WYJMotion.closeDrawer(dialog);
      localUi.activeTab = 'lessons';
      localUi.lessonSubject = 'all';
      localUi.lessonStudentId = button.dataset.adminRow;
      localUi.lessonBoard = null;
      await loadLessonBoard(root);
      const slot = button.dataset.adminLesson;
      if (slot && localUi.activeTab === 'lessons' && localUi.lessonStudentId === button.dataset.adminRow) {
        root.querySelector(`[data-adm-lesson="${CSS.escape(slot)}"] [data-adm-lesson-operations]`)?.click();
      }
    }));
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function renderContent(rootEl, state) {
    const store = window.MingshiV2Store;

    if (!isAdmin()) {
      manualEditor = null;
      insertAnchor = null;
      disposeJingjiang();
      rootEl.innerHTML = `
        <div class="v2-module-guide">
          <div>
            <h2 class="v2-guide-title">老师派单与教务总控台</h2>
            <p class="v2-guide-one-liner">按科聚合红灯派单台 · 会员激活码管理台</p>
          </div>
          <button type="button" class="v2-btn v2-btn-sm" id="admBackLightsBtn">返回 ① 考点消灯盘</button>
        </div>
        <section class="v2-card" style="text-align:center;padding:40px 20px;">
          <h3 style="margin:0 0 10px;font-size:19px;">需要使用管理员密码登录</h3>
          <p style="margin:0 0 18px;color:var(--text-sub);font-size:14.5px;">
            请使用管理员账号查看老师派单、学员与激活码管理功能。
          </p>
          <button type="button" class="v2-btn v2-btn-primary" id="admOpenLoginBtn">立即输入管理员密码登录 →</button>
        </section>
      `;
      rootEl.querySelector('#admBackLightsBtn')?.addEventListener('click', () => store.setActiveModule('lights'));
      rootEl.querySelector('#admOpenLoginBtn')?.addEventListener('click', () => window.MingshiV2App.openLogin());
      return;
    }
    if (jingjiangRoute() && !window.MingshiV2Api.getSessionAuth()?.trial) { mountJingjiang(rootEl); return; }
    disposeJingjiang();
    if (localUi.activeTab === 'inventory' && localUi.assetTab === 'manual' && manualEditor && rootEl.contains(manualEditor)) return;
    if (localUi.activeTab === 'direct' && rootEl.querySelector('[data-adm-direct-host]')) return;
    if (localUi.activeTab === 'referrals' && rootEl.querySelector('[data-adm-referral-host]')) return;
    if (localUi.activeTab === 'summary' && rootEl.querySelector('[data-admin-summary]')?.dataset.owner === adminOwner() && adminOwner()) return;
    rememberPanel();
    const focusedTab = document.activeElement?.closest?.('[data-adm-tab]');
    const restoreTab = focusedTab && rootEl.contains(focusedTab) ? focusedTab.dataset.admTab : '';
    window.MingshiEnrolledSubjects?.bind(rootEl);

    const subjTabs = Object.entries({ all: '全科汇总', ...subjects });

    let tabHtml = '';
    if (localUi.activeTab === 'direct') {
      tabHtml = '<div data-adm-direct-host></div>';
    } else if (localUi.activeTab === 'referrals') {
      tabHtml = '<div data-adm-referral-host></div>';
    } else if (localUi.activeTab === 'today') {
      tabHtml = promotionMarkup();
    } else if (localUi.activeTab === 'summary') {
      tabHtml = '<section data-admin-summary aria-label="总体汇总结果"></section>';
    } else if (localUi.activeTab==='settings') {
      tabHtml=maintenanceMarkup();
    } else if (localUi.activeTab === 'inventory') {
      tabHtml = `<div class="v2-seg-group" role="group" aria-label="题库与讲义资产中心">
        ${[['summary', '题库与知识库概览'], ['jinkaojuan', '金考卷5年真题库'], ['manual', '手动录入题目']].map(([key, label]) =>
          `<button type="button" class="v2-seg-btn${localUi.assetTab === key ? ' active' : ''}"
            data-admin-asset-tab="${key}" aria-pressed="${localUi.assetTab === key}">${label}</button>`).join('')}
        </div>${localUi.assetTab === 'manual' ? '<div data-admin-manual-question></div>' :
          localUi.assetTab === 'jinkaojuan' ? '<div data-admin-art-mock-assets></div>' : inventoryMarkup()}`;
    } else if (localUi.activeTab === 'accounts') {
      tabHtml = '<div class="scene-actions direct-grant-account-link"><a class="v2-btn v2-btn-primary" href="/admin#direct-grant" data-staff-icon="zap">极速建档授权</a></div><div data-adm-rbac-host></div>';
    } else if (localUi.activeTab === 'users') {
      tabHtml = renderUsers();
    } else if (localUi.activeTab === 'lessons') {
      tabHtml = renderLessonBoard();
    } else if (localUi.activeTab === 'codes') {
      tabHtml = '<div data-adm-membership-host></div>';
    } else {
      const bd = localUi.boardData || { aggregatedNodes: [], dispatches: [], secondReviewQueue: [], summary: {} };
      const aggNodes = localUi.subjectFilter === 'all'
        ? Object.keys(subjects).flatMap(subject => (bd.aggregatedNodes || []).filter(node => node.subjectKey === subject))
        : (bd.aggregatedNodes || []);
      const selectedCnt = localUi.selectedNodeIds.size;

      tabHtml = `
        <section class="v2-card">
          <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px;">
            <div>
              <h3 style="margin:0 0 4px;font-size:18px;font-weight:800;">按科聚合红灯派单台（按卡壳人数从高到低排序）</h3>
              <p style="margin:0;font-size:13.5px;color:var(--text-sub);">
                当前待面授攻坚红灯考点 <strong>${bd.summary?.totalRedNodes || 0}</strong> 个 · 累计呼叫 <strong>${bd.summary?.totalHelpRequests || 0}</strong> 人次 · 待二次复盘 <strong>${bd.summary?.secondReviewCount || 0}</strong> 条
              </p>
            </div>
            <button type="button" class="v2-btn v2-btn-sm" id="admRefreshBoardBtn" data-staff-icon="refresh-cw" data-staff-tool>刷新数据</button>
          </div>

          <div class="v2-filter-row" style="justify-content:space-between;">
            <label>学员类别<select id="admDispatchCategorySelect" class="v2-select">
              <option value="all">全部面授类别</option>${Object.entries(scenes).filter(([key]) => !['online_member', 'qbank_practice'].includes(key)).map(([key, label]) =>
                `<option value="${key}"${key === localUi.categoryFilter ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
            <div class="v2-tab-pills">
              ${subjTabs.map(([key, label]) => `
                <button type="button" class="v2-tab-pill ${localUi.subjectFilter === key ? 'active' : ''}" data-adm-subj="${key}">
                  ${label}
                </button>
              `).join('')}
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <label>讲义署名 <input id="admTeacherNameInput" class="v2-input" style="width:140px;" value="${esc(localUi.teacherName)}" placeholder="仅用于讲义"></label>
              <small>署名不会修改教师绑定。请在账号管理中分配授课老师。</small>
              <button type="button" class="v2-btn v2-btn-primary" id="admDispatchHandoutBtn" ${selectedCnt === 0 ? 'disabled' : ''}>
                勾选考点 (${selectedCnt}) ➔ 一键生成《面授攻坚讲义》
              </button>
            </div>
          </div>

          ${localUi.loadingBoard ? skeleton('正在聚合学员红灯记录') : `
            <div style="overflow-x:auto;margin-top:10px;">
              <table class="v2-table">
                <thead>
                  <tr>
                    <th style="width:46px;">勾选</th>
                    <th style="width:72px;">科目</th>
                    <th>待面授攻坚红灯考点</th>
                    <th style="width:92px;">卡壳人数</th>
                    <th>涉及学员姓名与错题编号</th>
                    <th>卡壳原因标签</th>
                  </tr>
                </thead>
                <tbody>
                  ${aggNodes.length ? aggNodes.map((nd, index) => {
                    const checked = localUi.selectedNodeIds.has(nd.nodeId);
                    const startsGroup = localUi.subjectFilter === 'all' && aggNodes[index - 1]?.subjectKey !== nd.subjectKey;
                    return `
                      ${startsGroup ? `<tr><th colspan="6" scope="rowgroup">${esc(nd.subjectLabel)}</th></tr>` : ''}
                      <tr>
                        <td><input type="checkbox" data-adm-node-chk="${esc(nd.nodeId)}" aria-label="勾选${esc(nd.nodeTitle)}" ${checked ? 'checked' : ''}></td>
                        <td><span class="v2-badge blue">${esc(nd.subjectLabel)}</span></td>
                        <td>
                          <strong>${esc(nd.nodeTitle)}</strong>
                          ${nd.chapterTitle ? `<div style="font-size:12px;color:var(--text-muted);">${esc(nd.chapterTitle)}</div>` : ''}
                        </td>
                        <td><span class="v2-badge red">${nd.stuckCount} 人卡壳</span></td>
                        <td style="font-size:13px;">
                          ${nd.students.map(s => `
                            <div style="margin-bottom:3px;">
                              ${s.categoryLabel || scenes[assignedCategory(s)] ? `<span class="v2-badge blue">${esc(s.categoryLabel || scenes[assignedCategory(s)])}</span> ` : ''}<strong>${esc(s.studentName)}</strong>
                              ${s.wrongQIds?.length ? `<span style="color:var(--brand-primary);">[错题: ${esc(s.wrongQIds.join(', '))}]</span>` : ''}
                              ${s.studentId?`<button type="button" class="v2-btn v2-btn-sm" data-official-placement="${esc(s.studentId)}" data-subject="${esc(nd.subjectKey)}">正式派师</button>`:''}
                          ${s.status === 'second_review' ? '<span class="v2-badge red">待二次复盘</span>' : ''}
                            </div>
                          `).join('')}
                        </td>
                        <td style="font-size:12.5px;">
                          ${Object.entries(nd.tagCounts || {}).map(([tg, cnt]) => `<span class="v2-badge gray" style="margin:2px;">${esc(tg)} ×${cnt}</span>`).join('')}
                        </td>
                      </tr>
                    `;
                  }).join('') : '<tr><td colspan="6" style="text-align:center;color:var(--text-muted);padding:20px;">当前科目暂无待面授攻坚红灯请求</td></tr>'}
                </tbody>
              </table>
            </div>
          `}
        </section>

        ${localUi.lastDispatchResult ? `
          <section class="v2-card" style="border:2px solid var(--light-green);background:var(--light-green-bg);">
            <div style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;">
              <div>
                <span class="v2-badge green">已派发《面授攻坚讲义》· 零 AI 损耗直出</span>
                <h3 style="margin:6px 0 4px;font-size:18px;font-weight:800;">${esc(localUi.lastDispatchResult.dispatch.title)}</h3>
                <p style="margin:0;font-size:13.5px;color:var(--text-sub);">
                  讲义署名 ${esc(localUi.lastDispatchResult.dispatch.teacherName)}（任教关系见正式派师） ｜ 包含 ${(localUi.lastDispatchResult.dispatch.units || []).length} 个红灯考点（每考点含母题、零基础推导、九维解析及 2 道同源变式验收题）
                </p>
              </div>
              <div style="display:flex;gap:8px;flex-wrap:wrap;">
                <button type="button" class="v2-btn v2-btn-primary v2-btn-sm" id="admDownloadNewDocxBtn" data-staff-icon="file-down">下载 Word (.docx)</button>
                <button type="button" class="v2-btn v2-btn-sm" id="admPrintNewHandoutBtn" data-staff-icon="printer">直接打印网页版讲义</button>
              </div>
            </div>
          </section>
        ` : ''}

        <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(320px,1fr));gap:16px;">
          <section class="v2-card">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">已派发《面授攻坚讲义》与交付验收追踪</h3>
            ${(bd.dispatches || []).length ? (bd.dispatches || []).map(d => `
              <div style="border:1px solid var(--border-main);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;">
                  <strong>${esc(d.title)}</strong>
                  <span class="v2-badge ${d.effectiveDeliveryCount > 0 ? 'green' : 'blue'}">
                    有效交付 ${d.effectiveDeliveryCount} 次 / 复盘 ${d.secondReviewCount} 次
                  </span>
                </div>
                <div style="font-size:12.5px;color:var(--text-muted);margin:4px 0 8px;">
                  讲义署名 ${esc(d.teacherName)} ｜ 派发时间：${esc(String(d.createdAt || '').slice(0, 16))}
                </div>
                <div style="display:flex;gap:6px;flex-wrap:wrap;">
                  <button type="button" class="v2-btn v2-btn-sm" data-adm-dl-disp="${esc(d.dispatchId)}" data-staff-icon="file-down" data-staff-tool>下载 .docx</button>
                  <button type="button" class="v2-btn v2-btn-sm" data-adm-print-disp="${esc(d.dispatchId)}" data-staff-icon="printer" data-staff-tool>打印网页版</button>
                  ${d.status === 'awaiting_lecture'
                    ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-adm-lectured="${esc(d.dispatchId)}" data-staff-icon="check" data-staff-tool data-staff-tone="success">确认已面授</button>`
                    : ''}
                </div>
              </div>
            `).join('') : '<div style="font-size:13.5px;color:var(--text-muted);">暂无已派发讲义记录</div>'}
          </section>

          <section class="v2-card">
            <h3 style="margin:0 0 10px;font-size:16.5px;font-weight:800;">待二次复盘列表（课后验收 &lt; 80%）</h3>
            ${(bd.secondReviewQueue || []).length ? (bd.secondReviewQueue || []).map(item => `
              <div style="border:1px solid var(--light-red-border);background:var(--light-red-bg);border-radius:10px;padding:10px 12px;margin-bottom:8px;">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong>${esc(item.studentName)} · ${esc(item.nodeTitle)}</strong>
                  <span class="v2-badge red">上次验收 ${item.lastAccuracy ?? 0}%</span>
                </div>
                <div style="font-size:12.5px;color:var(--text-sub);margin-top:4px;">
                  科目：${esc(item.subjectLabel)} ｜ 已自动保留红灯等待授课老师二次复盘
                </div>
              </div>
            `).join('') : '<div class="notice-box">当前暂无待二次复盘的红灯记录。</div>'}
          </section>
        </div>
      `;
    }

    rootEl.innerHTML = `<div class="staff-admin" data-admin-panel>
      <header class="staff-admin-head"><h1>教务工作台</h1><div class="staff-tools" role="group" aria-label="教务操作">
        <button type="button" class="v2-btn" data-admin-password data-staff-icon="key-round">修改管理员密码</button>
        <button type="button" class="v2-btn" data-admin-errata data-staff-icon="file-pen-line">教研内容勘误待处理 <span class="shell-light-stat">—</span></button>
        <button type="button" class="v2-btn" data-admin-reload data-staff-icon="refresh-cw" data-staff-tool ${localUi.workbenchLoading ? 'disabled' : ''}>更新待办</button>
      </div></header>
      ${localUi.activeTab === 'today' ? workbenchMarkup() : ''}
      <nav class="staff-admin-nav" aria-label="教务栏目">
        ${adminTabs.map(([tab, label, icon]) => `<button type="button" data-adm-tab="${tab}" data-staff-icon="${icon}" aria-pressed="${localUi.activeTab === tab}">${label}</button>`).join('')}
      </nav>
      ${tabHtml}</div>`;
    if (restoreTab) rootEl.querySelector(`[data-adm-tab="${restoreTab}"]`)?.focus({ preventScroll: true });

    bindJingjiangEntry(rootEl);
    window.ContentFeedback?.mountAdmin(rootEl.querySelector('[data-admin-errata]'));
    rootEl.querySelector('[data-admin-password]')?.addEventListener('click', () => window.MingshiV2Modules.ModuleAdminAccounts.openPassword());
    rootEl.querySelector('[data-admin-reload]')?.addEventListener('click', () => void loadWorkbench(rootEl));
    rootEl.querySelectorAll('[data-admin-queue]').forEach(button => button.addEventListener('click', () => openQueue(rootEl, button.dataset.adminQueue, button)));
    const artMock = window.MingshiV2Components?.ArtMock;
    rootEl.querySelector('[data-admin-art-teaching]')?.addEventListener('click', event =>
      window.MingshiV2Components?.ArtTeaching?.open(event.currentTarget));
    rootEl.querySelectorAll('[data-admin-art-mock]').forEach(button => button.addEventListener('click',
      () => artMock?.openStaff(button, button.dataset.adminArtMock)));
    artMock?.mountAssets(rootEl.querySelector('[data-admin-art-mock-assets]'));
    mountManualEditor(rootEl);
    rootEl.querySelectorAll('[data-admin-asset-tab]').forEach(button => button.addEventListener('click', () => {
      localUi.assetTab = button.dataset.adminAssetTab;
      renderContent(rootEl, store.getState());
      rootEl.querySelector(`[data-admin-asset-tab="${localUi.assetTab}"]`)?.focus();
    }));
    bindIntake(rootEl);
    rootEl.querySelectorAll('[data-adm-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.activeTab = btn.getAttribute('data-adm-tab');
        rememberPanel();
        if(localUi.activeTab!=='lessons'&&new URLSearchParams(location.search).get('tab')==='lessons')history.replaceState(null,'','/admin#/admin');
        if (window.location.pathname === '/admin' && (localUi.activeTab === 'direct' || window.location.hash === '#direct-grant')) {
          window.history.pushState(null, '', localUi.activeTab === 'direct' ? '/admin#direct-grant' : '/admin#/admin');
          const nav = document.getElementById('v2TopNavRoot');
          if (nav) window.MingshiV2Components?.TopNav?.render(nav, store.getState());
        }
        if(localUi.activeTab==='today')rootEl.scrollIntoView({block:'start'});
        if (localUi.activeTab === 'direct') return renderContent(rootEl, store.getState());
        if (localUi.activeTab === 'codes') renderContent(rootEl,store.getState());
        else if (localUi.activeTab === 'users') loadUsers(rootEl);
        else if (localUi.activeTab === 'lessons') {
          void loadLessonStudents(rootEl);
          if (localUi.lessonStudentId && !localUi.lessonLoading) void loadLessonBoard(rootEl, { clear:true });
        } else if (localUi.activeTab === 'today' && !localUi.workbench) {
          renderContent(rootEl,store.getState());
          void loadWorkbench(rootEl);
        } else if (['accounts', 'today', 'summary', 'inventory', 'referrals','settings'].includes(localUi.activeTab)) renderContent(rootEl,store.getState());
        else loadDispatchBoard(rootEl);
      });
    });
    const onProfileSaved = change => refreshStudentProfile(rootEl, change);
    if (localUi.activeTab === 'direct') {
      window.MingshiV2Modules.ModuleAdminDirectGrant?.render(rootEl.querySelector('[data-adm-direct-host]'), onProfileSaved,localUi.sourceKey||'');
      localUi.sourceKey='';
    } else if (localUi.activeTab === 'referrals') {
      window.MingshiV2Modules.ModuleAdminReferrals?.render(rootEl.querySelector('[data-adm-referral-host]'));
    } else if (localUi.activeTab === 'accounts') {
      window.MingshiV2Modules.ModuleAdminAccounts.render(rootEl.querySelector('[data-adm-rbac-host]'),onProfileSaved,localUi.placementTarget);
      localUi.placementTarget=null;
    } else {
      studentProfile()?.bind(rootEl, onProfileSaved);
    }
    if (localUi.activeTab === 'today') bindAdminOperations(rootEl);
    if (localUi.activeTab === 'summary') {
      const host = rootEl.querySelector('[data-admin-summary]');
      const owner = adminOwner();
      host.dataset.owner = owner || '';
      const mount = async () => {
        if (window.MingshiV2Api.getSessionAuth()?.trial) {
          host.textContent = '请使用正式管理员账号查看总体汇总。';
          return;
        }
        host.innerHTML = skeleton('正在读取总体汇总', 3);
        try {
          const { mountSummary } = await import('/frontend/components/admin-summary.js?v=sha256-b97892c27e47b597b597');
          if (host.isConnected && isAdmin() && owner === adminOwner()) {
            mountSummary(host,window.MingshiV2Api);
            if (window.matchMedia('(max-width: 665px)').matches) host.scrollIntoView({block:'start'});
          }
        } catch {
          if (!host.isConnected) return;
          host.innerHTML = '<p role="alert">总体汇总加载失败。</p><button type="button" class="v2-btn">重试</button>';
          host.querySelector('button').onclick = mount;
        }
      };
      void mount();
    }
    if(localUi.activeTab==='settings')bindMaintenance(rootEl);
    if (localUi.activeTab === 'codes') {
      void window.MingshiV2Modules.ModuleAdminAccounts.renderMembership(rootEl.querySelector('[data-adm-membership-host]'));
    }
    if (localUi.activeTab === 'lessons') {
      bindLessonBoard(rootEl);
      const hotspots = rootEl.querySelector('[data-adm-deeptutor-hotspots]');
      if (hotspots) window.MingshiV2Modules.ModuleDeepTutor?.renderHotspots(hotspots, localUi.lessonStudentId);
      window.MingshiV2Modules.ModuleAdminReview.render(rootEl.querySelector('[data-adm-plan-review]'),localUi.lessonBoard,{
        onSaved:() => loadLessonBoard(rootEl)
      });
    }

    rootEl.querySelector('#admUserSearchForm')?.addEventListener('submit', ev => {
      ev.preventDefault();
      localUi.usersQuery = String(new FormData(ev.currentTarget).get('query') || '').trim();
      loadUsers(rootEl);
    });
    rootEl.querySelector('#admMoreUsersBtn')?.addEventListener('click', () => loadUsers(rootEl, true));
    rootEl.querySelectorAll('[data-adm-user]').forEach(row => {
      const scene = row.querySelector('[data-adm-user-scene]');
      const bindings = row.querySelector('[data-adm-user-binding]');
      const student = localUi.users.find(user => user.studentId === row.dataset.admUser);
      const targetDraft=row.querySelector('[data-adm-target]');
      if(targetDraft)targetDraft.oninput=()=>{
        const dirty=targetDraft.value!==targetDraft.defaultValue;
        targetDraft.dataset.dirty=dirty?'1':'';
        row.querySelector('[data-adm-save-user]').textContent=dirty?'保存未提交修改':'保存';
      };
      if (student) family()?.renderRow(row.querySelector('[data-adm-family-code]'), student);
      window.MingshiV2Modules.ModuleAdminAccounts?.bindParentLink?.(row, row.dataset.admUser);
      row.querySelector('[data-adm-user-hotspots]').addEventListener('click', event => openUserHotspots(rootEl, row.dataset.admUser, event.currentTarget));
      row.querySelector('[data-adm-user-membership]').addEventListener('click', event => {
        if (student) window.MingshiV2Modules.ModuleAdminAccounts.openStudentMembership(student, event.currentTarget);
      });
      scene.addEventListener('change', () => {
        const selected = [...bindings.querySelectorAll('input:checked')].map(input => input.value);
        bindings.innerHTML = subjectBindings('data-adm-user-subjects', scene.value, selected);
      });
      row.querySelector('[data-adm-save-user]').addEventListener('click', async ev => {
        const button = ev.currentTarget;
        const userScene = scene.value;
        const subjectKeys = [...bindings.querySelectorAll('input:checked')].map(input => input.value);
        button.disabled = true;
        try {
          const studentId = row.dataset.admUser;
          const targetInput = row.querySelector('[data-adm-target]');
          const targetScore = targetInput.valueAsNumber;
          if (!targetInput.reportValidity() || !Number.isInteger(targetScore)) throw new Error('请输入有效目标分。');
          const prior = localUi.users.find(entry => entry.studentId === studentId);
          const changed=prior&&(assignedCategory(prior)!==userScene||
            [...(prior.subjectKeys||[])].sort().join(',')!==[...subjectKeys].sort().join(','));
          if(changed){
            const {rows=[]}=await window.MingshiV2Api.requestJson('/api/admin/accounts/affected?'+new URLSearchParams({studentId}));
            if(rows.length&&!await window.MrxuDialogs.ask({title:'核对转班与报名科目',destructive:true,accept:'确认修改并复查预约',
              detail:[(prior.displayAlias||'学员')+' · '+studentId+' 现有 '+rows.length+' 节预约，需要同步核对：',
              ...rows.map(r=>[r.date,r.teacher,subjects[r.subject]||r.subject,r.lessonId||r.taskId].join(' · '))].join('\n')}))return;
          }
          const { user } = await window.MingshiV2Api.updateAdminUser({
            studentId, userScene, subjectKeys, ...(targetScore === prior?.targetScore ? {} : { targetScore })
          });
          localUi.users = localUi.users.map(entry => entry.studentId === studentId ? { ...entry, ...user } : entry);
          localUi.boardData = null;
          window.MingshiV2App?.toast?.('学员工作台已更新', 'success');
          renderContent(rootEl, store.getState());
        } catch (err) {
          window.MingshiV2App?.toast?.(err.message || '保存学员场景失败', 'warn');
        } finally {
          button.disabled = false;
        }
      });
    });

    rootEl.querySelector('#admRefreshBoardBtn')?.addEventListener('click', () => loadDispatchBoard(rootEl));
    rootEl.querySelector('#admDispatchCategorySelect')?.addEventListener('change', ev => {
      localUi.categoryFilter = ev.target.value;
      localUi.boardData = null;
      localUi.selectedNodeIds.clear();
      loadDispatchBoard(rootEl);
    });
    rootEl.querySelectorAll('[data-adm-subj]').forEach(btn => {
      btn.addEventListener('click', () => {
        localUi.subjectFilter = btn.getAttribute('data-adm-subj');
        localUi.selectedNodeIds.clear();
        loadDispatchBoard(rootEl);
      });
    });

    rootEl.querySelector('#admTeacherNameInput')?.addEventListener('input', ev => {
      localUi.teacherName = ev.target.value || '授课老师';
    });

    rootEl.querySelectorAll('[data-adm-node-chk]').forEach(chk => {
      chk.addEventListener('change', () => {
        const nid = chk.getAttribute('data-adm-node-chk');
        if (chk.checked) {
          const rows = localUi.boardData?.aggregatedNodes || [];
          const selectedSubject = rows.find(row => localUi.selectedNodeIds.has(row.nodeId))?.subjectKey;
          const nodeSubject = rows.find(row => row.nodeId === nid)?.subjectKey;
          if (selectedSubject && selectedSubject !== nodeSubject) {
            chk.checked = false;
            window.MingshiV2App?.toast?.('每份讲义请选择同一科目的考点', 'warn');
            return;
          }
          if (localUi.selectedNodeIds.size >= 10) {
            chk.checked = false;
            window.MingshiV2App?.toast?.('每份讲义最多选择 10 个考点', 'warn');
            return;
          }
          localUi.selectedNodeIds.add(nid);
        } else localUi.selectedNodeIds.delete(nid);
        preserveSelected();
        renderContent(rootEl, store.getState());
      });
    });

    rootEl.querySelector('#admDispatchHandoutBtn')?.addEventListener('click', async ev => {
      const btn = ev.currentTarget;
      const nodeIds = [...localUi.selectedNodeIds];
      if (!nodeIds.length) return;
      const subjectKey = localUi.boardData?.aggregatedNodes?.find(node => node.nodeId === nodeIds[0])?.subjectKey;
      btn.disabled = true;
      btn.textContent = '正在打包生成讲义...';
      try {
        const res = await window.MingshiV2Api.createAdminDispatchHandout({
          subjectKey: subjectKey || localUi.subjectFilter,
          nodeIds,
          ...(localUi.categoryFilter === 'all' ? {} : { category: localUi.categoryFilter }),
          teacherName: localUi.teacherName || '授课老师'
        });
        localUi.lastDispatchResult = res;
        localUi.selectedNodeIds.clear();
        window.MingshiV2App?.toast?.('《面授攻坚讲义》已生成并派发！', 'success');
        await loadDispatchBoard(rootEl);
      } catch (err) {
        window.MingshiV2App?.toast?.(err.message || '生成讲义失败', 'danger');
      } finally {
        btn.disabled = false;
      }
    });

    rootEl.querySelector('#admDownloadNewDocxBtn')?.addEventListener('click', async () => {
      const d = localUi.lastDispatchResult?.dispatch;
      if (d?.dispatchId) {
        await window.MingshiV2Api.downloadDispatchDocx(d.dispatchId, localUi.lastDispatchResult?.docxFileName || '面授攻坚讲义.docx');
      }
    });

    rootEl.querySelector('#admPrintNewHandoutBtn')?.addEventListener('click', () => {
      printDispatchHandoutHtml(localUi.lastDispatchResult?.dispatch);
    });

    rootEl.querySelectorAll('[data-adm-lectured]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      try {
        await window.MingshiV2Api.requestJson('/api/v1/combat/admin/dispatch-mark-lectured', {
          method: 'POST', body: { dispatchId: button.dataset.admLectured }
        });
        await loadDispatchBoard(rootEl);
      } catch (error) {
        window.MingshiV2App.toast(error.message || '确认面授未保存。', 'warn');
        button.disabled = false;
      }
    }));

    rootEl.querySelectorAll('[data-adm-dl-disp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-adm-dl-disp');
        await window.MingshiV2Api.downloadDispatchDocx(id, `面授攻坚讲义_${id}.docx`);
      });
    });

    rootEl.querySelectorAll('[data-adm-print-disp]').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.getAttribute('data-adm-print-disp');
        const res = await window.MingshiV2Api.fetchDispatchHandout(id).catch(() => null);
        if (res?.dispatch) printDispatchHandoutHtml(res.dispatch);
      });
    });

  }

  function render(rootEl, state) {
    const owner = adminOwner();
    if (localUi.workbenchOwner !== owner) {
      manualEditor = null;
      insertAnchor = null;
      localUi.workbenchOwner = owner;
      localUi.workbench = null;
      localUi.workbenchLoading = false;
      localUi.workbenchError = '';
      warmUsers = null;
      localUi.activeTab = 'today';
      localUi.assetTab = 'summary';
      localUi.users = [];
      localUi.usersQuery = '';
      localUi.usersLoaded = localUi.usersLoading = localUi.usersHasMore = false;
      localUi.lessonStudents = [];
      localUi.lessonAssignmentsAvailable = null;
      localUi.lessonStudentsLoaded = localUi.lessonStudentsLoading = false;
      localUi.lessonQuery = localUi.lessonStudentId = localUi.lessonError = '';
      localUi.lessonBoard = null;
      localUi.lessonLoading = false;
      localUi.lessonRequest++;
      restorePanel();
    }
    const navQuery=new URLSearchParams(location.search);
    if (navQuery.get('tab')==='lessons' && localUi.lessonStudentId!==navQuery.get('studentId') && /^[\w.:-]{1,128}$/.test(navQuery.get('studentId')||'')) {
      localUi.activeTab='lessons';
      localUi.lessonStudentId=navQuery.get('studentId');
      const requested=navQuery.get('lessonId');
      queueMicrotask(async()=>{
        if (!isAdmin() || localUi.activeTab!=='lessons') return;
        await loadLessonBoard(rootEl,{clear:true});
        if (requested) [...rootEl.querySelectorAll('[data-adm-lesson]')].find(row=>row.dataset.admLesson===requested)
          ?.querySelector('[data-adm-lesson-operations]')?.click();
      });
    }
    if (window.location.pathname === '/admin') {
      if (window.location.hash === '#direct-grant') localUi.activeTab = 'direct';
      else if (localUi.activeTab === 'direct') localUi.activeTab = 'today';
    }
    renderContent(rootEl, state);
    if (isAdmin() && !jingjiangRoute()) {
      if (localUi.activeTab !== 'summary' && !localUi.workbench && !localUi.workbenchError) void loadWorkbench(rootEl);
      if (localUi.activeTab === 'today') prefetchUsers(rootEl);
      if (localUi.activeTab === 'users' && !localUi.usersLoaded && !localUi.usersLoading) {
        loadUsers(rootEl);
      } else if (localUi.activeTab === 'lessons' && !localUi.lessonStudentsLoaded && !localUi.lessonStudentsLoading) {
        loadLessonStudents(rootEl);
        if(localUi.lessonStudentId&&!localUi.lessonBoard&&!localUi.lessonLoading&&!navQuery.has('studentId'))void loadLessonBoard(rootEl);
      } else if (localUi.activeTab === 'dispatch' && !localUi.boardData && !localUi.loadingBoard) {
        loadDispatchBoard(rootEl);
      }
    }
  }

  function openExpiryNotice(students, opener) {
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-label', '近期即将到期学员');
    dialog.innerHTML = `<header class="workbench-page-head"><h2>近期即将到期学员</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close data-staff-icon="x" data-staff-tool autofocus>关闭</button></header>
      <ul class="membership-admin-list">${students.map((student, index) => `<li>
        <strong>${esc(student.studentAlias || student.displayName || student.studentId)}</strong>
        <button type="button" class="v2-btn v2-btn-sm" data-expiring-student="${index}" data-staff-icon="shield-check" data-staff-tool>查看会员权益</button>
      </li>`).join('')}</ul><div data-expiring-membership></div>`;
    document.body.append(dialog);
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    const panel = dialog.querySelector('[data-expiring-membership]');
    for (const button of dialog.querySelectorAll('[data-expiring-student]')) {
      button.addEventListener('click', () => {
        const student = students[Number(button.dataset.expiringStudent)];
        const selected = document.createElement('div');
        panel.replaceChildren(selected);
        void window.MingshiV2Modules.ModuleAdminAccounts.renderStudentMembership(selected, {
          ...student, displayName: student.studentAlias || student.displayName
        }).then(() => { if (selected.isConnected) selected.scrollIntoView({ block: 'nearest' }); });
      });
    }
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function openNotice(target, opener) {
    const root = document.getElementById('v2ModuleRoot');
    if (!isAdmin() || root?.dataset.activeModule !== 'admin') return;
    if (target.panel === 'expiry' && target.students?.length) {
      openExpiryNotice(target.students, opener);
    } else if (target.panel === 'dispatch') {
      root.querySelector('[data-adm-tab="dispatch"]')?.click();
      const tab = root.querySelector('[data-adm-tab="dispatch"]');
      tab?.scrollIntoView({ block: 'nearest' });
      tab?.focus({ preventScroll: true });
    } else if (target.panel === 'placement') {
      if (localUi.activeTab === 'direct') root.querySelector('[data-adm-tab="today"]')?.click();
      if (localUi.workbench?.placement) openQueue(root, 'placement', opener);
      else root.querySelector('[data-adm-tab="accounts"]')?.click();
    } else if (target.panel === 'expiry') {
      root.querySelector('[data-adm-tab="users"]')?.click();
    }
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleAdmin = { render, openNotice };
})();
