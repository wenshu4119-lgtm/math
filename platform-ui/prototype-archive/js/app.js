/* ==========================================================================
   Junior High Learning Platform UI/UX Preview Application
   Core Theme: 3-Step Learning Loop (Screening -> Today's Mastery Pack -> Retest & Archive)
   Dual Scenarios: Online Self-Study & Offline Teacher Coaching
   Strict Policy: Never fabricate improvement charts when retest data is absent;
                  all savable reports, packs, plans & archives support PDF/Print.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = global.EduPlatform;
  var Mock = NS.MockData;
  var Service = NS.DataService;
  var MathUI = NS.MathRenderer;
  var esc = MathUI.escapeHtml;
  var mhtml = MathUI.render;

  var ROLES = [
    { key: 'portal', label: '门户首页', icon: '⌂' },
    { key: 'student', label: '学生端', icon: '🎓' },
    { key: 'parent', label: '家长档案', icon: '👨‍👩‍👧' },
    { key: 'teacher', label: '教师工作台', icon: '🧑‍🏫' },
    { key: 'admin', label: '管理员', icon: '⚙️' }
  ];

  var ROLE_MENUS = {
    portal: [
      { key: 'portal_home', label: '门户与双场景入口', short: '门户', icon: '⌂' }
    ],
    student: [
      { key: 's_home', label: '我的三步闭环', short: '闭环', icon: '◎' },
      { key: 'screening', label: '① 能力筛查', short: '筛查', icon: '1' },
      { key: 'pack', label: '② 今日通关包', short: '通关包', icon: '2' },
      { key: 'retest', label: '③ 复测与档案', short: '复测', icon: '3' }
    ],
    teacher: [
      { key: 't_overview', label: '① 学生薄弱点总览', short: '薄弱点', icon: '1' },
      { key: 't_reviews', label: '试卷识图人工复核', short: '复核', icon: '✓' },
      { key: 't_dispatch', label: '②③ 方案调整与课后反馈', short: '备课反馈', icon: '2' }
    ],
    parent: [
      { key: 'p_overview', label: '孩子成长档案', short: '档案', icon: '♡' },
      { key: 'p_records', label: '线上线下记录单', short: '记录', icon: '☰' }
    ],
    admin: [
      { key: 'a_overview', label: '平台与接口契约', short: '概览', icon: '⚙' }
    ]
  };

  var state = Service.loadState();
  if (!ROLE_MENUS[state.role]) {
    state.role = 'portal';
    state.route = 'portal_home';
  }
  var charts = {};
  var paperZoom = 1;
  var selectedTeacherClass = 0;
  var reviewQueueState = JSON.parse(JSON.stringify(Mock.MOCK_TEACHER_DATA.reviewQueue));

  function $(sel) { return document.querySelector(sel); }

  function persist() {
    Service.saveState(state);
  }

  function showToast(msg) {
    var el = $('#toast');
    if (!el) return;
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(el._timer);
    el._timer = setTimeout(function () {
      el.classList.remove('show');
    }, 2400);
  }

  function setChartPrintColors(chart, isPrint) {
    if (!chart || !chart.options || !chart.options.scales) return;
    var textColor = isPrint ? '#334155' : (state.theme === 'dark' ? '#cbd5e1' : '#475569');
    var gridColor = isPrint ? '#cbd5e1' : (state.theme === 'dark' ? '#1e293b' : '#e2e8f0');
    Object.keys(chart.options.scales).forEach(function (sk) {
      var s = chart.options.scales[sk];
      if (!s) return;
      if (s.ticks) s.ticks.color = textColor;
      if (s.pointLabels) s.pointLabels.color = textColor;
      if (s.grid) s.grid.color = gridColor;
      if (s.angleLines) s.angleLines.color = gridColor;
    });
    chart.update('none');
  }

  function prepareChartsForPrint() {
    cleanupChartsAfterPrint();
    Object.keys(charts).forEach(function (k) {
      var ch = charts[k];
      if (!ch || !ch.canvas || !ch.canvas.parentNode) return;
      try {
        setChartPrintColors(ch, true);
        var dataUrl = ch.canvas.toDataURL('image/png');
        var img = document.createElement('img');
        img.className = 'print-chart-snapshot';
        img.alt = '图表打印快照';
        img.src = dataUrl;
        ch.canvas.classList.add('has-print-snapshot');
        ch.canvas.parentNode.appendChild(img);
      } catch (e) { /* keep raw canvas fallback */ }
    });
  }

  function cleanupChartsAfterPrint() {
    document.querySelectorAll('.print-chart-snapshot').forEach(function (el) { el.remove(); });
    document.querySelectorAll('canvas.has-print-snapshot').forEach(function (c) { c.classList.remove('has-print-snapshot'); });
    Object.keys(charts).forEach(function (k) {
      if (charts[k]) {
        try { setChartPrintColors(charts[k], false); } catch (e) {}
      }
    });
  }

  function triggerPrint(docTitle) {
    if (state.uiStateMode && state.uiStateMode !== 'normal') {
      showToast('当前处于模拟异常/加载/空状态，已阻止导出打印');
      return;
    }
    var brokenImg = Array.prototype.slice.call(document.querySelectorAll('#stage-container img')).some(function (im) {
      return im.getAttribute('src') && !im.complete;
    });
    if (brokenImg) {
      showToast('图片仍在加载中，请稍候再导出 PDF');
      return;
    }
    var prev = document.title;
    if (docTitle) document.title = docTitle;
    prepareChartsForPrint();
    global.print();
    setTimeout(function () {
      document.title = prev;
      cleanupChartsAfterPrint();
    }, 800);
  }

  function printHeaderHtml(title, meta, permScope, exportKind, dataNature) {
    var now = new Date().toLocaleString('zh-CN', { hour12: false });
    var natureText = dataNature || '前端本地试算 + Mock 示例数据（非正式数据库记录）';
    var kindText = exportKind ? ('正式环境受保护导出入口：/print.html?kind=' + exportKind + '（需会话与 X-Actor-Id 二次鉴权）') : '浏览器 A4 打印 / 另存为 PDF';
    return '<div class="print-only-header">'
      + '<div><div style="font-size:11px;color:#475569;font-weight:700;">智学方舟 · 初中数学英语学习平台</div>'
      + '<h2 style="margin:2px 0 0;font-size:18px;">' + esc(title) + '</h2>'
      + (permScope ? '<div class="print-perm-note">' + esc(permScope) + '</div>' : '')
      + '<div class="print-perm-note">数据性质：' + esc(natureText) + ' ｜ ' + esc(kindText) + '</div>'
      + '</div>'
      + '<div style="text-align:right;font-size:11px;color:#475569;"><div>打印/导出时间：' + esc(now) + '</div><div>' + esc(meta || '') + '</div></div>'
      + '</div>';
  }

  function destroyCharts() {
    Object.keys(charts).forEach(function (k) {
      if (charts[k]) {
        charts[k].destroy();
        charts[k] = null;
      }
    });
  }

  function applyTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    var btn = $('#btn-theme-toggle');
    if (btn) {
      btn.textContent = state.theme === 'dark' ? '☾ 深色' : '☀ 浅色';
      btn.setAttribute('aria-pressed', state.theme === 'dark' ? 'true' : 'false');
    }
    persist();
  }

  function setRole(roleKey, targetRoute) {
    state.role = roleKey;
    var menu = ROLE_MENUS[roleKey] || ROLE_MENUS.portal;
    state.route = targetRoute || menu[0].key;
    persist();
    closeMobileDrawer();
    renderAll();
  }

  function setRoute(routeKey) {
    state.route = routeKey;
    persist();
    closeMobileDrawer();
    renderStage();
    renderNavs();
    var main = $('#main-stage');
    if (main) main.scrollTop = 0;
    window.scrollTo(0, 0);
  }

  function openMobileDrawer() {
    $('#sidebar-nav').classList.add('open');
    $('#drawer-backdrop').classList.add('open');
    $('#btn-mobile-menu').setAttribute('aria-expanded', 'true');
  }

  function closeMobileDrawer(restoreFocus) {
    var sb = $('#sidebar-nav');
    var wasOpen = sb && sb.classList.contains('open');
    if (sb) sb.classList.remove('open');
    if ($('#drawer-backdrop')) $('#drawer-backdrop').classList.remove('open');
    var btn = $('#btn-mobile-menu');
    if (btn) {
      btn.setAttribute('aria-expanded', 'false');
      if (restoreFocus && wasOpen) btn.focus();
    }
  }

  function enhanceA11yKeyboard(root) {
    if (!root) return;
    root.querySelectorAll('[role="tablist"]').forEach(function (tablist) {
      if (tablist._kbdBound) return;
      tablist._kbdBound = true;
      var tabs = Array.prototype.slice.call(tablist.querySelectorAll('[role="tab"]'));
      tabs.forEach(function (t) {
        t.setAttribute('tabindex', t.getAttribute('aria-selected') === 'true' ? '0' : '-1');
      });
      tablist.addEventListener('keydown', function (ev) {
        var idx = tabs.indexOf(document.activeElement);
        if (idx < 0) return;
        var nextIdx = -1;
        if (ev.key === 'ArrowRight') nextIdx = (idx + 1) % tabs.length;
        else if (ev.key === 'ArrowLeft') nextIdx = (idx - 1 + tabs.length) % tabs.length;
        else if (ev.key === 'Home') nextIdx = 0;
        else if (ev.key === 'End') nextIdx = tabs.length - 1;
        if (nextIdx >= 0) {
          ev.preventDefault();
          var targetId = tabs[nextIdx].id;
          var targetTabAttr = tabs[nextIdx].getAttribute('data-ptab');
          tabs[nextIdx].click();
          setTimeout(function () {
            var refocused = targetId ? document.getElementById(targetId)
              : (targetTabAttr ? document.querySelector('[role="tab"][data-ptab="' + targetTabAttr + '"]') : null);
            if (refocused) refocused.focus();
          }, 0);
        }
      });
    });

    root.querySelectorAll('[role="radiogroup"]').forEach(function (group) {
      if (group._kbdBound) return;
      group._kbdBound = true;
      var radios = Array.prototype.slice.call(group.querySelectorAll('[role="radio"]:not([disabled])'));
      group.addEventListener('keydown', function (ev) {
        var idx = radios.indexOf(document.activeElement);
        if (idx < 0 || !radios.length) return;
        var nextIdx = -1;
        if (ev.key === 'ArrowDown' || ev.key === 'ArrowRight') nextIdx = (idx + 1) % radios.length;
        else if (ev.key === 'ArrowUp' || ev.key === 'ArrowLeft') nextIdx = (idx - 1 + radios.length) % radios.length;
        if (nextIdx >= 0) {
          ev.preventDefault();
          var qAttr = radios[nextIdx].getAttribute('data-qid') || radios[nextIdx].getAttribute('data-pid') || radios[nextIdx].getAttribute('data-rq');
          var oiAttr = radios[nextIdx].getAttribute('data-oi');
          var qKey = radios[nextIdx].hasAttribute('data-qid') ? 'data-qid' : (radios[nextIdx].hasAttribute('data-pid') ? 'data-pid' : 'data-rq');
          radios[nextIdx].click();
          setTimeout(function () {
            if (qAttr && oiAttr != null) {
              var nextEl = document.querySelector('[' + qKey + '="' + qAttr + '"][data-oi="' + oiAttr + '"]');
              if (nextEl) nextEl.focus();
            }
          }, 0);
        }
      });
    });
  }

  function subjectBadge(sub) {
    if (sub === 'english') return '<span class="badge badge-english">英语</span>';
    return '<span class="badge badge-math">数学</span>';
  }

  function mockBadge(text) {
    return '<span class="badge badge-mock" title="由独立 Mock 数据层提供">' + esc(text || '模拟数据 · Mock') + '</span>';
  }

  function realBadge(text) {
    return '<span class="badge badge-real" title="基于当前前端操作实时计算">' + esc(text || '本地真实记录') + '</span>';
  }

  function getLoopProgress() {
    var hasReport = !!state.screeningReport;
    var packComp = Service.calcPackCompletion(state.packState);
    var hasRetest = !!state.retestState.submitted;
    var currentStep = !hasReport ? 1 : (packComp.overallPct < 100 && !hasRetest ? 2 : 3);
    return {
      hasReport: hasReport,
      packComp: packComp,
      hasRetest: hasRetest,
      currentStep: currentStep
    };
  }

  function renderNavs() {
    var topRoles = $('#role-switcher');
    topRoles.innerHTML = ROLES.map(function (r) {
      var active = state.role === r.key ? ' active' : '';
      return '<button type="button" class="role-pill' + active + '" data-role="' + r.key + '" aria-pressed="' + (state.role === r.key) + '">'
        + r.label + '</button>';
    }).join('');
    topRoles.querySelectorAll('[data-role]').forEach(function (btn) {
      btn.onclick = function () { setRole(btn.getAttribute('data-role')); };
    });

    var sbRoles = $('#sidebar-roles');
    sbRoles.innerHTML = ROLES.map(function (r) {
      var active = state.role === r.key ? ' active' : '';
      return '<button type="button" class="nav-item' + active + '" data-role="' + r.key + '">'
        + '<span class="nav-dot" aria-hidden="true"></span>'
        + '<span>' + r.icon + ' ' + r.label + '</span>'
        + '</button>';
    }).join('');
    sbRoles.querySelectorAll('[data-role]').forEach(function (btn) {
      btn.onclick = function () { setRole(btn.getAttribute('data-role')); };
    });

    var menu = ROLE_MENUS[state.role] || ROLE_MENUS.portal;
    var roleObj = ROLES.filter(function (r) { return r.key === state.role; })[0];
    $('#sidebar-menu-label').textContent = (roleObj ? roleObj.label : '工作区') + '菜单';

    var packComp = Service.calcPackCompletion(state.packState);
    var pendingReviews = reviewQueueState.filter(function (x) { return x.status === '待复核'; }).length;

    $('#sidebar-menu').innerHTML = menu.map(function (item) {
      var active = state.route === item.key ? ' active' : '';
      var badge = '';
      if (item.key === 'pack') badge = '<span class="nav-badge tabular">' + packComp.overallPct + '%</span>';
      if (item.key === 't_reviews' && pendingReviews > 0) badge = '<span class="nav-badge tabular">' + pendingReviews + '</span>';
      return '<button type="button" class="nav-item' + active + '" data-route="' + item.key + '">'
        + '<span class="nav-dot" aria-hidden="true"></span>'
        + '<span>' + item.label + '</span>'
        + badge + '</button>';
    }).join('');
    $('#sidebar-menu').querySelectorAll('[data-route]').forEach(function (btn) {
      btn.onclick = function () { setRoute(btn.getAttribute('data-route')); };
    });

    $('#bottom-nav').innerHTML = menu.map(function (item) {
      var active = state.route === item.key ? ' active' : '';
      return '<button type="button" class="bottom-tab' + active + '" data-route="' + item.key + '" aria-label="' + item.label + '">'
        + '<span class="bottom-tab-ic" aria-hidden="true">' + item.icon + '</span>'
        + '<span>' + item.short + '</span>'
        + '</button>';
    }).join('');
    $('#bottom-nav').querySelectorAll('[data-route]').forEach(function (btn) {
      btn.onclick = function () { setRoute(btn.getAttribute('data-route')); };
    });

    $('#select-ui-state').value = state.uiStateMode || 'normal';
  }

  /* ---------- UI State Simulator (Loading / Empty / Pending Review / Forbidden / Error / Unretested / Save Failed) ---------- */
  function authScopeStrip(roleScope, apis, gapNote, exportKind) {
    return '<div class="notice-banner" style="margin-bottom:14px;font-size:12.5px;">'
      + '  <div style="width:100%;display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;">'
      + '    <div><strong>会话与权限边界：</strong>' + esc(roleScope)
      + ' ｜ <strong>对应真实接口：</strong><code>' + esc(apis) + '</code>'
      + (exportKind ? ' ｜ <strong>受保护服务端导出：</strong><code>/print.html?kind=' + esc(exportKind) + '</code>' : '')
      + (gapNote ? '<br><span style="color:var(--warn);"><strong>未接通 / 缺口提示：</strong>' + esc(gapNote) + '</span>' : '')
      + '    </div>'
      + '    <span class="badge badge-mock">演示角色不作鉴权</span>'
      + '  </div>'
      + '</div>';
  }

  function renderSimulatedUiState(container) {
    var mode = state.uiStateMode;
    var role = state.role || 'portal';
    var isStudent = role === 'student';
    var isParent = role === 'parent';
    var isTeacher = role === 'teacher';

    if (mode === 'loading') {
      var loadingDesc = isStudent ? '正在读取你的能力筛查、今日通关包与成长记录，请稍候（加载中禁用导出打印）。'
        : isParent ? '正在读取已绑定孩子的授权成长摘要与课后反馈，请稍候（加载中禁用导出打印）。'
        : isTeacher ? '正在核对授课账号、授权学生与审核队列（校验 X-Actor-Id 会话代次中，加载中禁用导出）。'
        : '正在向 /api/v1 发起同源请求并校验 X-Actor-Id 会话代次，保持布局稳定避免跳动。';
      container.innerHTML = ''
        + '<div class="notice-banner info">'
        + '  <div><strong>正在预览：加载骨架屏状态（Loading）</strong><br>' + esc(loadingDesc) + '</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="card">'
        + '  <div class="skeleton-line" style="width:36%;height:20px;margin-bottom:14px;"></div>'
        + '  <div class="skeleton-line" style="width:82%;margin-bottom:10px;"></div>'
        + '  <div class="skeleton-line" style="width:68%;margin-bottom:22px;"></div>'
        + '  <div class="grid-3">'
        + '    <div class="kpi-tile"><div class="skeleton-line" style="width:50%;margin-bottom:12px;"></div><div class="skeleton-line" style="width:70%;height:26px;"></div></div>'
        + '    <div class="kpi-tile"><div class="skeleton-line" style="width:55%;margin-bottom:12px;"></div><div class="skeleton-line" style="width:65%;height:26px;"></div></div>'
        + '    <div class="kpi-tile"><div class="skeleton-line" style="width:45%;margin-bottom:12px;"></div><div class="skeleton-line" style="width:75%;height:26px;"></div></div>'
        + '  </div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      return true;
    }

    if (mode === 'empty') {
      var emptyTitle = isParent ? '暂无成长档案记录：孩子尚未完成能力筛查与复测'
        : isTeacher ? '暂无已绑定学生或待办学习记录'
        : '暂无数据：尚未完成能力筛查与复测';
      var emptyBody = isStudent ? '系统不会用示例曲线或 0 分冒充你的真实进步。请先在「① 能力筛查」完成一次在线测评或上传试卷复核，完成学习包并复测后，此处将显示真实成长轨迹。'
        : isParent ? '系统严格按孩子真实完成记录展示；孩子未完成筛查或复测前不显示虚构进步图，也不会自动补 0 分。'
        : isTeacher ? '当前尚无已绑定的授权学生或待复核内容（未覆盖学科不显示虚构薄弱分布；禁用 PDF 导出）。'
        : '系统不会用示例曲线或 0/0 成绩冒充真实进步。请先完成一次能力筛查，经教师批准通关包并复测后，此处将展示真实记录。';
      var emptyActionHtml = isStudent || role === 'portal'
        ? '<button type="button" class="btn btn-primary" id="btn-empty-go">' + (isStudent ? '立即开始 ① 能力筛查 →' : '进入学生端 ① 能力筛查 →') + '</button>'
        : '<button type="button" class="btn btn-primary" id="btn-empty-restore">返回当前工作台正常视图</button>';
      container.innerHTML = ''
        + '<div class="notice-banner info">'
        + '  <div><strong>正在预览：无数据空状态（Empty State）</strong><br>首次进入或尚无授权记录时的引导视图（禁用 PDF 导出，绝不画假图）。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="state-panel">'
        + '  <div class="state-icon" aria-hidden="true">◎</div>'
        + '  <h2 style="margin:0 0 8px;font-size:19px;">' + esc(emptyTitle) + '</h2>'
        + '  <p style="margin:0 auto 18px;max-width:480px;color:var(--ink-secondary);">' + esc(emptyBody) + '</p>'
        + '  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' + emptyActionHtml + '</div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      if ($('#btn-empty-go')) {
        $('#btn-empty-go').onclick = function () { state.uiStateMode = 'normal'; setRole('student', 'screening'); };
      }
      if ($('#btn-empty-restore')) $('#btn-empty-restore').onclick = restoreNormalState;
      return true;
    }

    if (mode === 'pending_review') {
      var prTitle = isStudent ? '待老师审核：学习包范围与练习暂未解锁'
        : isParent ? '待教师审核与批改：当前内容尚未正式发布'
        : '待教师审核：当前内容或学习包尚未放行（409 CONTENT_NOT_REVIEWED）';
      var prBody = isStudent
        ? '你的授课老师正在核对本次学习范围、讲义或试卷识别内容，审核批准前暂不可提交靶向练习与复测（也不显示参考答案）。你可以先回到「我的三步闭环」阅读讲解与记背卡。'
        : isParent
        ? '老师尚未确认本次学习包、试卷复核结果或独立作业批改，未审核的草稿与学生题目作答详情均对家长保密；待教师正式发布后，此处将同步更新摘要。'
        : '依据服务端门禁（<code>status: "draft"</code> / <code>409 CONTENT_NOT_REVIEWED</code>），须由关联授课教师先通过 <code>POST /content/{id}/review</code> 或 <code>PATCH /packs/{id}</code> 审核批准并填写指导语，不可绕过审核或提前下发答案。';
      var prActions = isStudent
        ? '<button type="button" class="btn btn-sm" id="btn-pr-stu-home">返回我的三步闭环</button><button type="button" class="btn btn-primary btn-sm" id="btn-pr-restore">恢复正常视图</button>'
        : isParent
        ? '<button type="button" class="btn btn-primary btn-sm" id="btn-pr-restore">返回孩子成长档案</button>'
        : '<button type="button" class="btn btn-sm" id="btn-pr-teacher">前往审核队列（教师演示）</button><button type="button" class="btn btn-primary btn-sm" id="btn-pr-restore">恢复正常视图</button>';

      container.innerHTML = ''
        + '<div class="notice-banner warn">'
        + '  <div><strong>正在预览：待教师审核阻断状态（Pending Review）</strong><br>未经教师确认的内容、草稿与学习包禁用正式报告与答案展示，亦禁止导出正式报告。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="state-panel" role="status">'
        + '  <div class="state-icon" aria-hidden="true" style="background:var(--warn-soft);color:var(--warn);">⏳</div>'
        + '  <h2 style="margin:0 0 8px;font-size:19px;">' + esc(prTitle) + '</h2>'
        + '  <p style="margin:0 auto 16px;max-width:520px;color:var(--ink-secondary);">' + (isStudent || isParent ? esc(prBody) : prBody) + '</p>'
        + '  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">' + prActions + '</div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      $('#btn-pr-restore').onclick = restoreNormalState;
      if ($('#btn-pr-stu-home')) {
        $('#btn-pr-stu-home').onclick = function () { state.uiStateMode = 'normal'; setRole('student', 's_home'); };
      }
      if ($('#btn-pr-teacher')) {
        $('#btn-pr-teacher').onclick = function () { state.uiStateMode = 'normal'; setRole('teacher', 't_reviews'); };
      }
      return true;
    }

    if (mode === 'forbidden') {
      var fbBody = isStudent ? '你当前登录的学生账号无权访问该资源（例如教师审核/批改页面、他人学习档案或已过期超过 24 小时的图片记录）。系统已清空受限内容并禁用导出。'
        : isParent ? '家长账号仅可查看已绑定孩子的成长档案、已确认阅卷摘要与作业反馈摘要；试卷原图、OCR 识别原文、题目正文及未批改草稿均已被严格隔离（403 / 404），且禁止导出。'
        : '服务端已拒绝当前会话（<code>X-Actor-Id</code> 校验未通过、角色权限不符或师生/亲子绑定已撤销）。系统已清空受限视图并禁用打印。';
      var fbBtnText = isStudent ? '返回我的三步闭环' : (isParent ? '返回家长成长档案' : '返回平台门户首页');
      container.innerHTML = ''
        + '<div class="notice-banner warn">'
        + '  <div><strong>正在预览：权限不足 / 越权与撤权拦截（401 / 403 / 404）</strong><br>越权访问、账号切换代次不符或绑定关系撤销后的强制隔离屏障（已禁用导出打印）。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="state-panel error" role="alert">'
        + '  <div class="state-icon" aria-hidden="true">🔒</div>'
        + '  <h2 style="margin:0 0 8px;font-size:19px;">权限不足（403 / 404）：无法访问受限资源</h2>'
        + '  <p style="margin:0 auto 16px;max-width:520px;color:var(--ink-secondary);">' + (isStudent || isParent ? esc(fbBody) : fbBody) + '</p>'
        + '  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
        + '    <button type="button" class="btn btn-primary" id="btn-fb-home">' + fbBtnText + '</button>'
        + '  </div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      $('#btn-fb-home').onclick = function () {
        state.uiStateMode = 'normal';
        if (isStudent) setRole('student', 's_home');
        else if (isParent) setRole('parent', 'p_overview');
        else setRole('portal', 'portal_home');
      };
      return true;
    }

    if (mode === 'unretested') {
      var hasBase = !!state.screeningReport;
      var urCtaText = isParent ? '返回家长成长档案查看真实记录'
        : isTeacher ? '返回教师工作台查看学生进度'
        : '去完成 ② 今日通关包与 ③ 复测 →';
      container.innerHTML = ''
        + '<div class="notice-banner info">'
        + '  <div><strong>正在预览：无复测状态（Un-retested Guardrail）</strong><br>已有初筛范围与基线，但尚未完成靶向学习后的复测：绝不伪造进步曲线，也不将未覆盖知识点补为 0 分。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="card">'
        + '  <div class="card-head"><div><h2 class="card-title">当前真实范围与复测前置状态</h2><p class="card-sub">严格口径：未覆盖不补 0 分；未复测不生成进步对比结论。</p></div><span class="badge">暂无复测数据</span></div>'
        + '  <div class="grid-3" style="margin-bottom:14px;">'
        + '    <div class="kpi-tile"><div class="kpi-label">已记录初筛得分</div><div class="kpi-value tabular">' + (hasBase ? state.screeningReport.rateAll + '%' : '待完成筛查') + '</div><div class="kpi-foot">' + (hasBase ? ('覆盖范围：' + esc((state.screeningReport.scope && state.screeningReport.scope.mode) || 'selected_topics')) : '尚未提交 Step 1 在线筛查') + '</div></div>'
        + '    <div class="kpi-tile"><div class="kpi-label">未测知识点口径</div><div class="kpi-value" style="font-size:18px;">未覆盖不补 0</div><div class="kpi-foot">' + (hasBase && state.screeningReport.scope ? ('仅统计已测 ' + state.screeningReport.scope.topics.length + ' 个知识点') : '仅统计有实际提交作答的行') + '</div></div>'
        + '    <div class="kpi-tile"><div class="kpi-label">复测与进步对比</div><div class="kpi-value" style="color:var(--ink-muted);">暂无数据</div><div class="kpi-foot">须完成学习后复测才会显示真实对比</div></div>'
        + '  </div>'
        + '  <div class="state-panel" style="padding:22px 14px;">'
        + '    <p style="margin:0 0 6px;font-weight:750;">暂无复测对比数据（禁止绘制示例上升曲线）</p>'
        + '    <p style="margin:0 0 14px;font-size:13px;color:var(--ink-muted);">独立作业与纸质卷人工阅卷维持各自独立记录口径，均不自动替代复测。</p>'
        + '    <button type="button" class="btn btn-primary btn-sm" id="btn-ur-go-retest">' + urCtaText + '</button>'
        + '  </div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      $('#btn-ur-go-retest').onclick = function () {
        state.uiStateMode = 'normal';
        if (isParent) setRole('parent', 'p_overview');
        else if (isTeacher) setRole('teacher', 't_overview');
        else setRole('student', 'pack');
      };
      return true;
    }

    if (mode === 'error') {
      var errBody = isStudent ? '网络连接暂时中断或服务繁忙，你的作答记录尚未丢失。请检查网络后点击重新读取，若拍照识图暂不可用，可改用人工逐题添加与核对。'
        : isParent ? '成长档案摘要拉取失败（网络超时或服务端繁忙 502/503）。页面不会用旧示例或 Mock 曲线顶替，请点击重试重新获取最新记录。'
        : '后端接口暂未响应或服务暂不可用（502 / 503 OCR_UNAVAILABLE，附 <code>X-Request-Id</code> 排障）。OCR 不可用时系统绝不回落 Mock 成功，请引导人工录入。';
      container.innerHTML = ''
        + '<div class="notice-banner warn">'
        + '  <div><strong>正在预览：网络错误 / 服务暂不可用状态（502 / 503）</strong><br>请求异常时不返回虚构结果，也不覆盖本地未提交内容。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="state-panel error" role="alert">'
        + '  <div class="state-icon" aria-hidden="true">!</div>'
        + '  <h2 style="margin:0 0 8px;font-size:19px;">网络请求失败或服务暂不可用（模拟 502 / 503）</h2>'
        + '  <p style="margin:0 auto 18px;max-width:500px;color:var(--ink-secondary);">' + (isStudent || isParent ? esc(errBody) : errBody) + '</p>'
        + '  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
        + '    <button type="button" class="btn btn-primary" id="btn-retry-normal">重新拉取并检查最新状态</button>'
        + '  </div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      $('#btn-retry-normal').onclick = function () {
        showToast('已模拟重新拉取最新状态并恢复正常视图');
        restoreNormalState();
      };
      return true;
    }

    if (mode === 'save_failed') {
      var sfTitle = isStudent ? '作答/进度保存状态未确认（可能因网络波动）'
        : isParent ? '操作未能保存（家长端仅支持只读查看或刷新同步）'
        : '保存失败：检测到并发版本冲突（409 revision）或提交响应丢失';
      var sfBody = isStudent
        ? '系统尚未收到本次提交的确认回执。请放心，你的当前选项与手写笔记已保留在当前界面，不会直接清空；请点击「核对已保存记录」确认服务器是否已收下本次提交（绝不重复扣次或伪造成功提示）。'
        : isParent
        ? '同步最新档案或确认导出预检时发生网络波动，页面不会展示虚假的“已保存/已更新”状态，请重新拉取服务端最新记录。'
        : '写入时服务端返回 <code>409 revision</code> 冲突或客户端丢失网络响应（同一 <code>requestId</code> 重试幂等安全，不同内容变更禁止直接覆盖）。请保留当前未保存草稿，先重新 <code>GET</code> 最新版本核对 <code>revision</code> 后再决定提交。';
      container.innerHTML = ''
        + '<div class="notice-banner warn">'
        + '  <div><strong>正在预览：保存失败 / 并发冲突恢复状态（409 revision / 响应丢失）</strong><br>严禁把未确认响应说成“未保存”或“已保存”，亦严禁丢弃用户输入。</div>'
        + '  <button type="button" class="btn btn-sm btn-primary" id="btn-restore-normal">恢复正常视图</button>'
        + '</div>'
        + '<div class="state-panel error" role="alert">'
        + '  <div class="state-icon" aria-hidden="true">⚠</div>'
        + '  <h2 style="margin:0 0 8px;font-size:19px;">' + esc(sfTitle) + '</h2>'
        + '  <p style="margin:0 auto 18px;max-width:520px;color:var(--ink-secondary);">' + (isStudent || isParent ? esc(sfBody) : sfBody) + '</p>'
        + '  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap;">'
        + '    <button type="button" class="btn btn-primary" id="btn-sf-refresh">先刷新核对服务器最新状态</button>'
        + '    <button type="button" class="btn" id="btn-sf-back">保留当前页面并返回</button>'
        + '  </div>'
        + '</div>';
      $('#btn-restore-normal').onclick = restoreNormalState;
      $('#btn-sf-back').onclick = restoreNormalState;
      $('#btn-sf-refresh').onclick = function () {
        showToast('已模拟先 GET 核对服务器最新记录与 revision 状态');
        restoreNormalState();
      };
      return true;
    }
    return false;
  }

  function restoreNormalState() {
    state.uiStateMode = 'normal';
    persist();
    renderNavs();
    renderStage();
  }

  /* ---------- Shared 3-Step Loop Stepper Component ---------- */
  function renderLoopStepperHtml(lp, interactive) {
    var s1Cls = lp.hasReport ? 'done' : (lp.currentStep === 1 ? 'active' : '');
    var s2Cls = lp.packComp.overallPct === 100 ? 'done' : (lp.currentStep === 2 ? 'active' : '');
    var s3Cls = lp.hasRetest ? 'done' : (lp.currentStep === 3 ? 'active' : '');
    var tagAttr = interactive ? 'data-loop-step' : 'data-portal-step';

    return '<div class="loop-stepper" role="region" aria-label="核心三步闭环流程">'
      + '  <button type="button" class="loop-step ' + s1Cls + '" ' + tagAttr + '="screening">'
      + '    <div class="loop-step-top"><span class="loop-num">1</span>'
      + (lp.hasReport ? '<span class="badge badge-ok">已完成 · ' + state.screeningReport.rateAll + '%</span>' : (lp.currentStep === 1 ? '<span class="badge badge-math">当前在这一步</span>' : '<span class="badge">第一步</span>'))
      + '    </div>'
      + '    <strong style="font-size:15px;">① 能力筛查：发现薄弱点</strong>'
      + '    <span style="font-size:12.5px;color:var(--ink-secondary);">范围自选在线筛查，或拍下纸质试卷经人工复核生成诊断。</span>'
      + '    <div class="progress-track"><div class="progress-fill" style="width:' + (lp.hasReport ? 100 : 0) + '%"></div></div>'
      + '  </button>'
      + '  <div class="loop-arrow" aria-hidden="true">→</div>'
      + '  <button type="button" class="loop-step ' + s2Cls + '" ' + tagAttr + '="pack">'
      + '    <div class="loop-step-top"><span class="loop-num">2</span>'
      + (lp.packComp.overallPct === 100 ? '<span class="badge badge-ok">已通关 100%</span>' : (lp.currentStep === 2 ? '<span class="badge badge-math">当前在这一步 · ' + lp.packComp.overallPct + '%</span>' : '<span class="badge">进度 ' + lp.packComp.overallPct + '%</span>'))
      + '    </div>'
      + '    <strong style="font-size:15px;">② 今日通关包：针对性学习</strong>'
      + '    <span style="font-size:12.5px;color:var(--ink-secondary);">紧扣薄弱点的「要点讲解 + 翻转记背卡 + 靶向练习」。</span>'
      + '    <div class="progress-track"><div class="progress-fill" style="width:' + lp.packComp.overallPct + '%"></div></div>'
      + '  </button>'
      + '  <div class="loop-arrow" aria-hidden="true">→</div>'
      + '  <button type="button" class="loop-step ' + s3Cls + '" ' + tagAttr + '="retest">'
      + '    <div class="loop-step-top"><span class="loop-num">3</span>'
      + (lp.hasRetest ? '<span class="badge badge-ok">已复测 · ' + state.retestState.result.rate + '%</span>' : (lp.currentStep === 3 ? '<span class="badge badge-math">当前在这一步</span>' : '<span class="badge">第三步</span>'))
      + '    </div>'
      + '    <strong style="font-size:15px;">③ 复测与成长：前后对比档案</strong>'
      + '    <span style="font-size:12.5px;color:var(--ink-secondary);">用真实复测检验吸收效果，形成可打印/导出 PDF 的成长档案。</span>'
      + '    <div class="progress-track"><div class="progress-fill" style="width:' + (lp.hasRetest ? 100 : 0) + '%"></div></div>'
      + '  </button>'
      + '</div>';
  }

  /* ==========================================================================
     PLATFORM PORTAL HOME (3-Step Loop + Dual Scenarios, Role-Clean Entry)
     ========================================================================== */
  function renderPortalHome(container) {
    var lp = getLoopProgress();
    container.innerHTML = ''
      + authScopeStrip('门户入口（未登录前展示双场景定位；登录后严格由 /api/v1/auth/session 角色分发工作台）', 'GET /api/v1/health, GET /api/v1/auth/session, GET /api/v1/capabilities', 'DeepTutor RAG 与 AI 出题/自动判分未接通 (ai: unavailable)')
      + '<div class="notice-banner">'
      + '  <div>' + mockBadge('独立预览层 · 非正式鉴权') + ' <span style="margin-left:6px;">顶部角色切换器仅作交互原型预览；真实系统按服务端 Cookie + <code>X-Actor-Id</code> 决定可访问页面。无复测时不伪造进步图，可保存内容均支持导出 PDF。</span></div>'
      + '</div>'
      + '<section class="portal-hero" aria-label="平台核心理念与三步闭环">'
      + '  <div>'
      + '    <div class="page-kicker">初中数学 &amp; 英语 · 持续进步闭环平台</div>'
      + '    <h1 class="hero-headline">不是盲目刷题的题库，<br>而是帮孩子持续进步的「三步闭环」。</h1>'
      + '    <p class="hero-sub">无论是学生在家<strong>线上自主学习</strong>，还是机构/工作室<strong>线下教师辅导</strong>，都共用同一套「能力筛查 → 今日通关包 → 复测与成长档案」闭环，每一步记录清晰可验证。</p>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:10px;">'
      + '      <button type="button" class="btn btn-primary" id="portal-enter-online">进入线上自主学习（学生端）→</button>'
      + '      <button type="button" class="btn" id="portal-enter-offline">进入线下辅导工作台（教师端）→</button>'
      + '    </div>'
      + '  </div>'
      + '  <div class="hero-stack">'
      + '    <div class="floating-mini-card"><div><strong>① 能力筛查</strong><span>先查准哪道题、哪个知识点失分</span></div><span class="badge badge-math">定位短板</span></div>'
      + '    <div class="floating-mini-card"><div><strong>② 今日通关包</strong><span>讲解（含公式）+ 记背卡 + 靶向练习</span></div><span class="badge badge-english">精准补漏</span></div>'
      + '    <div class="floating-mini-card"><div><strong>③ 复测与成长</strong><span>前后真实对比（无复测不画假图），可导 PDF</span></div><span class="badge badge-ok">验证进步</span></div>'
      + '  </div>'
      + '</section>'
      + renderLoopStepperHtml(lp, false)
      + '<h2 style="margin:6px 0 12px;font-size:18px;">两种使用场景，共用同一套三步闭环</h2>'
      + '<div class="scenario-grid">'
      + '  <section class="scenario-card online" aria-label="线上自主学习场景">'
      + '    <div style="display:flex;justify-content:space-between;align-items:center;">'
      + '      <h3 style="margin:0;font-size:17px;">场景 A · 线上自主学习</h3>'
      + '      <span class="badge badge-math">学生自驱 + 家长看档案</span>'
      + '    </div>'
      + '    <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">适合平时在家巩固：学生自己按闭环完成筛查、今日通关包和复测；家长只看真实记录与进步对比，不被教师后台工具干扰。</p>'
      + '    <div class="scenario-steps-mini">'
      + '      <div><strong>① 筛查：</strong><span>学生在线选范围做诊断，或上传学校试卷拍照复核</span></div>'
      + '      <div><strong>② 通关：</strong><span>看微课要点与数学公式 → 翻记背卡 → 靶向练习</span></div>'
      + '      <div><strong>③ 成长：</strong><span>做复测验证是否真掌握；家长端同步查看成长档案与 PDF 周报</span></div>'
      + '    </div>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;">'
      + '      <button type="button" class="btn btn-primary btn-sm" id="sc-go-student">以学生身份开始 →</button>'
      + '      <button type="button" class="btn btn-sm" id="sc-go-parent">查看家长成长档案</button>'
      + '    </div>'
      + '  </section>'
      + '  <section class="scenario-card offline" aria-label="线下教师辅导场景">'
      + '    <div style="display:flex;justify-content:space-between;align-items:center;">'
      + '      <h3 style="margin:0;font-size:17px;">场景 B · 线下教师辅导</h3>'
      + '      <span class="badge badge-offline">教师备课 + 课堂面授 + 反馈</span>'
      + '    </div>'
      + '    <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">适合一对一/小班辅导：老师基于学生筛查和拍照复核的薄弱点，现场调整教学方案、打印课堂练习单并记录课后反馈。</p>'
      + '    <div class="scenario-steps-mini">'
      + '      <div><strong>① 看薄弱点：</strong><span>教师查看学生失分模块与低置信度拍照试卷人工复核</span></div>'
      + '      <div><strong>② 调方案与课堂练：</strong><span>针对薄弱点调整讲解重点、派发课堂练习并导出 PDF 讲义</span></div>'
      + '      <div><strong>③ 课后反馈：</strong><span>填写线下课堂表现与回家巩固要求，同步入家长档案</span></div>'
      + '    </div>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;">'
      + '      <button type="button" class="btn btn-sm" style="background:var(--sub-offline);border-color:var(--sub-offline);color:#fff;" id="sc-go-teacher">进入教师工作台 →</button>'
      + '      <button type="button" class="btn btn-sm" id="sc-go-student-offline">学生查看线下衔接包</button>'
      + '    </div>'
      + '  </section>'
      + '</div>';

    $('#portal-enter-online').onclick = function () { state.studyScenario = 'online'; setRole('student', 's_home'); };
    $('#portal-enter-offline').onclick = function () { setRole('teacher', 't_overview'); };
    $('#sc-go-student').onclick = function () { state.studyScenario = 'online'; setRole('student', 's_home'); };
    $('#sc-go-parent').onclick = function () { setRole('parent', 'p_overview'); };
    $('#sc-go-teacher').onclick = function () { setRole('teacher', 't_overview'); };
    $('#sc-go-student-offline').onclick = function () { state.studyScenario = 'offline'; setRole('student', 's_home'); };

    container.querySelectorAll('[data-portal-step]').forEach(function (btn) {
      btn.onclick = function () {
        setRole('student', btn.getAttribute('data-portal-step'));
      };
    });
  }

  /* ==========================================================================
     STUDENT WORKSPACE HOME (Strictly Student-Focused, Clear Next Action)
     ========================================================================== */
  function renderStudentHome(container) {
    var lp = getLoopProgress();
    var rqs = Mock.RETEST_QUESTIONS;
    var comp = lp.hasRetest ? Service.checkRetestComparability(state.screeningReport, rqs) : null;
    var hasComparableDelta = lp.hasRetest && comp && comp.comparable && state.retestState.result && state.retestState.result.delta != null;
    var nextActionText = lp.currentStep === 1 ? '下一步：开始 ① 能力筛查（约 5 分钟）→'
      : (lp.currentStep === 2 ? '下一步：继续 ② 今日通关包（当前 ' + lp.packComp.overallPct + '%）→'
      : (lp.hasRetest ? '已完成本轮闭环！查看 ③ 复测与成长档案 →' : '下一步：完成 ③ 复测验收，核验学习效果 →'));
    var nextRoute = lp.currentStep === 1 ? 'screening' : (lp.currentStep === 2 ? 'pack' : 'retest');
    var isOffline = state.studyScenario === 'offline';

    container.innerHTML = ''
      + printHeaderHtml('学生三步学习闭环状态摘要', '学习场景：' + (isOffline ? '线下辅导衔接模式' : '线上自主学习模式'), '权限边界：仅限当前登录学生本人及关联教师查看（不含教师专用管理操作）', 'growth', '本地实时进度 + 示例通关包结构 Mock')
      + authScopeStrip('仅限当前登录学生本人（严禁混入教师批改/审核或管理员工具）', 'GET /api/v1/students, GET /api/v1/students/{id}/learning-cycle, GET /api/v1/packs', 'v1.5 新增 /learning-cycle 聚合同科最新一轮筛查→包→练习→复测状态', 'growth')
      + '<div class="page-head">'
      + '  <div>'
      + '    <div class="page-kicker">学生工作台 · 我的三步进步闭环</div>'
      + '    <h1 class="page-title">' + (lp.currentStep === 1 ? '第一步：先查准你的薄弱点' : lp.currentStep === 2 ? '第二步：集中攻克今日通关包' : '第三步：用复测验证今天是否真学会') + '</h1>'
      + '    <p class="page-desc">当前学习场景：<strong>' + (isOffline ? '线下辅导衔接模式（线上预习 + 周六线下老师带练）' : '线上自主学习模式（独立完成筛查、通关包与复测）') + '</strong></p>'
      + '  </div>'
      + '  <div class="page-actions">'
      + '    <div class="tabs" style="margin:0;" role="tablist" aria-label="学生学习场景切换">'
      + '      <button type="button" role="tab" class="tab-btn ' + (!isOffline ? 'active' : '') + '" id="stu-sc-online" aria-selected="' + (!isOffline) + '">线上自主</button>'
      + '      <button type="button" role="tab" class="tab-btn ' + (isOffline ? 'active' : '') + '" id="stu-sc-offline" aria-selected="' + isOffline + '">线下辅导衔接</button>'
      + '    </div>'
      + '    <button type="button" class="btn btn-sm" id="btn-print-s-home">🖨 打印 / 导出闭环摘要 PDF</button>'
      + '  </div>'
      + '</div>'
      + renderLoopStepperHtml(lp, true)
      + '<div class="card" style="border-color:var(--brand-soft-border);background:linear-gradient(135deg,var(--bg-surface),var(--brand-soft));margin-bottom:16px;">'
      + '  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;">'
      + '    <div>'
      + '      <div style="font-size:12px;font-weight:700;color:var(--brand-primary);margin-bottom:4px;">当前建议操作</div>'
      + '      <h2 style="margin:0 0 4px;font-size:18px;">' + (lp.currentStep === 1 ? '尚未完成本次筛查：先做在线诊断或上传试卷复核' : lp.currentStep === 2 ? '今日通关包已完成 ' + lp.packComp.overallPct + '%：讲解、记背卡与靶向练习都在这' : (lp.hasRetest ? '本轮闭环已记录完成：可查看成长档案或导出 PDF' : '通关包学习完成，还差 4 题复测来核验掌握情况')) + '</h2>'
      + '      <p style="margin:0;font-size:13px;color:var(--ink-secondary);">' + (isOffline ? '提示：线下辅导课前请先完成①筛查与②记背卡，周六课堂老师会带练你的薄弱项。' : '提示：每天专注完成 1 个通关包即可，不在已掌握的基础题上盲目刷题。') + '</p>'
      + '    </div>'
      + '    <button type="button" class="btn btn-primary" id="btn-stu-next-cta">' + nextActionText + '</button>'
      + '  </div>'
      + '</div>'
      + '<div class="grid-3">'
      + '  <div class="kpi-tile"><div class="kpi-label">① 最近一次筛查' + (lp.hasReport ? realBadge('真实计算') : '<span class="badge">暂无</span>') + '</div><div class="kpi-value tabular">' + (lp.hasReport ? state.screeningReport.rateAll + '%' : '暂无数据') + '</div><div class="kpi-foot">' + (lp.hasReport ? ('已测 ' + ((state.screeningReport.coveredTopics || (state.screeningReport.scope && state.screeningReport.scope.topics) || []).length) + ' 项 · 未测不补 0 分') : '支持在线测验或试卷拍照复核') + '</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">② 今日通关包' + realBadge('实时') + '</div><div class="kpi-value tabular" style="color:var(--brand-primary);">' + lp.packComp.overallPct + '%</div><div class="kpi-foot">讲解 ' + lp.packComp.expDone + '/' + lp.packComp.expTotal + ' · 记背卡 ' + lp.packComp.cardMastered + '/' + lp.packComp.cardTotal + ' · 练习 ' + lp.packComp.pracDone + '/' + lp.packComp.pracTotal + '（阅读/翻卡仅作助学提示）</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">③ 复测验收结果' + (lp.hasRetest ? realBadge('真实记录') : '<span class="badge">暂无</span>') + '</div><div class="kpi-value tabular" style="color:' + (lp.hasRetest ? 'var(--ok)' : 'var(--ink-muted)') + ';">' + (hasComparableDelta ? ((state.retestState.result.delta >= 0 ? '+' : '') + state.retestState.result.delta + '%') : (lp.hasRetest ? state.retestState.result.rate + '%' : '暂无数据')) + '</div><div class="kpi-foot">' + (hasComparableDelta ? ('复测得分率 ' + state.retestState.result.rate + '%（同口径前后对比）') : (lp.hasRetest ? '与初筛口径/范围不一致，不折算提分率' : '完成复测后才会展示真实对比')) + '</div></div>'
      + '</div>'
      + '<div class="print-only-block" style="margin-top:12px;">'
      + '  <div class="card"><h3 style="margin:0 0 6px;font-size:14px;">三步闭环学习摘要说明</h3>'
      + '  <p style="margin:0;font-size:12px;color:#334155;">1) 初筛范围与未测知识点严格隔离，未测点不补 0 分；2) 通关包阅读与记背卡翻卡仅作个人助学进度提示，不作为服务端学习证据；3) 仅当复测与初筛处于同口径范围时才展示对比变化值，绝不伪造进步曲线。</p></div>'
      + '</div>';

    $('#stu-sc-online').onclick = function () { state.studyScenario = 'online'; persist(); renderStudentHome(container); };
    $('#stu-sc-offline').onclick = function () { state.studyScenario = 'offline'; persist(); renderStudentHome(container); };
    $('#btn-print-s-home').onclick = function () { triggerPrint('学生三步学习闭环摘要'); };
    $('#btn-stu-next-cta').onclick = function () { setRoute(nextRoute); };
    container.querySelectorAll('[data-loop-step]').forEach(function (b) {
      b.onclick = function () { setRoute(b.getAttribute('data-loop-step')); };
    });
  }

  /* ==========================================================================
     STUDENT STEP 1: SCREENING (Scope Quiz + Paper Photo & Human Review)
     ========================================================================== */
  function renderScreening(container) {
    var isPaper = state.screeningMode === 'paper';
    container.innerHTML = ''
      + authScopeStrip('仅限当前登录学生本人（未审核知识点在服务端返回 409 CONTENT_NOT_REVIEWED）', 'GET /api/v1/knowledge, POST /api/v1/attempts, POST /api/v1/uploads', 'v1.4 专项筛查支持 1–20 个同科已审核 knowledgeIds；OCR 默认 503 OCR_UNAVAILABLE', isPaper ? 'upload / paper' : 'attempt / growth')
      + '<div class="page-head">'
      + '  <div>'
      + '    <div class="page-kicker">Step 1 / 3 · 能力筛查（发现薄弱点）</div>'
      + '    <h1 class="page-title">初中数学 &amp; 英语能力筛查</h1>'
      + '    <p class="page-desc">提供「范围自选线上测验」与「试卷拍照上传 + 识别结果人工复核」两种入口，诊断报告支持打印与导出 PDF。</p>'
      + '  </div>'
      + '  <div class="page-actions">'
      + '    <div class="tabs" role="tablist" aria-label="筛查方式切换" style="margin:0;">'
      + '      <button type="button" role="tab" class="tab-btn ' + (!isPaper ? 'active' : '') + '" id="tab-screen-quiz" aria-selected="' + (!isPaper) + '">范围自选在线筛查</button>'
      + '      <button type="button" role="tab" class="tab-btn ' + (isPaper ? 'active' : '') + '" id="tab-screen-paper" aria-selected="' + isPaper + '">试卷拍照与人工复核</button>'
      + '    </div>'
      + '  </div>'
      + '</div>'
      + '<div id="screening-body"></div>'
      + '<div id="screening-report-area"></div>';

    $('#tab-screen-quiz').onclick = function () { state.screeningMode = 'quiz'; persist(); renderScreening(container); };
    $('#tab-screen-paper').onclick = function () { state.screeningMode = 'paper'; persist(); renderScreening(container); };

    if (isPaper) renderPaperWorkbench($('#screening-body'));
    else renderQuizScreening($('#screening-body'));

    if (state.screeningReport) {
      renderReportPanel($('#screening-report-area'), state.screeningReport);
    }
  }

  function renderQuizScreening(box) {
    var cat = Mock.CATALOG;
    var modsHtml = '';
    var visibleKps = [];
    var demoKpsMap = {};
    Mock.SCREENING_QUESTIONS.forEach(function (q) { demoKpsMap[q.kp] = true; });

    state.selectedSubjects.forEach(function (subKey) {
      var modKey = state.selectedGrade + state.selectedSemester;
      var subMods = cat.modules[subKey] || {};
      var keysToShow = state.selectedSemester === 'all'
        ? [state.selectedGrade + 'shang', state.selectedGrade + 'xia']
        : [modKey];

      keysToShow.forEach(function (mk) {
        var mod = subMods[mk];
        if (!mod) return;
        Object.keys(mod.chapters).forEach(function (ck) {
          var chap = mod.chapters[ck];
          modsHtml += '<div class="kp-chapter">'
            + '<div class="kp-chapter-head">' + subjectBadge(subKey) + '<strong>' + esc(mod.name + ' · ' + chap.name) + '</strong></div>'
            + '<div class="kp-list">'
            + chap.kps.map(function (kp) {
              visibleKps.push(kp);
              var checked = state.selectedKps.length === 0 || state.selectedKps.indexOf(kp) >= 0;
              var hasDemo = !!demoKpsMap[kp];
              return '<label class="kp-check-label"><input type="checkbox" class="kp-chk" value="' + esc(kp) + '" ' + (checked ? 'checked' : '') + '><span>' + esc(kp) + (hasDemo ? ' · 含演示题' : '') + '</span></label>';
            }).join('')
            + '</div></div>';
        });
      });
    });

    var filteredQuestions = Mock.SCREENING_QUESTIONS.filter(function (q) {
      if (state.selectedSubjects.indexOf(q.subject) < 0) return false;
      if (state.selectedKps.length > 0 && state.selectedKps.indexOf(q.kp) < 0) return false;
      return true;
    });
    var answeredCount = filteredQuestions.filter(function (q) {
      return typeof state.screeningAnswers[q.id] === 'number';
    }).length;
    var allSubjectKps = Service.collectSubjectCatalogKps(state.selectedSubjects);

    box.innerHTML = ''
      + '<div class="card no-print">'
      + '  <div class="card-head"><div><h2 class="card-title">① 勾选筛查学科、年级与章节范围</h2><p class="card-sub">支持选择专项知识点范围（v1.4 selected_topics）；未勾选项在报告中标为「未覆盖」，绝不补 0 分。</p></div>' + realBadge('本地范围过滤') + '</div>'
      + '  <div class="form-grid">'
      + '    <div class="field"><label>学科（可多选）</label><div class="chip-group" id="scr-subjects">'
      + ['math', 'english'].map(function (sk) {
        var on = state.selectedSubjects.indexOf(sk) >= 0 ? ' active' : '';
        return '<button type="button" class="chip-btn' + on + '" data-sub="' + sk + '">' + cat.subjects[sk].icon + ' ' + cat.subjects[sk].name + '</button>';
      }).join('')
      + '    </div></div>'
      + '    <div class="field"><label for="scr-grade">年级与学期</label>'
      + '      <div style="display:flex;gap:8px;">'
      + '        <select class="select" id="scr-grade">'
      + cat.grades.map(function (g) { return '<option value="' + g.key + '" ' + (state.selectedGrade === g.key ? 'selected' : '') + '>' + g.name + '</option>'; }).join('')
      + '        </select>'
      + '        <select class="select" id="scr-sem">'
      + cat.semesters.map(function (s) { return '<option value="' + s.key + '" ' + (state.selectedSemester === s.key ? 'selected' : '') + '>' + s.name + '</option>'; }).join('')
      + '        </select>'
      + '      </div>'
      + '    </div>'
      + '  </div>'
      + '  <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;">'
      + '    <button type="button" class="btn btn-sm ' + (state.selectedKps.length === 0 ? 'btn-primary' : '') + '" id="btn-kp-select-all">全选当前学科已匹配样题 (' + Mock.SCREENING_QUESTIONS.filter(function (q) { return state.selectedSubjects.indexOf(q.subject) >= 0; }).length + ' 题)</button>'
      + '    <button type="button" class="btn btn-sm ' + (state.selectedKps.length > 0 && state.selectedKps.length <= 2 ? 'btn-primary' : '') + '" id="btn-kp-narrow-demo">仅选 2 个知识点（体验专项未覆盖不补 0）</button>'
      + '    <span style="font-size:12px;color:var(--ink-muted);">' + (state.selectedKps.length > 0 ? ('当前专项自选 ' + state.selectedKps.length + ' 个知识点') : '当前：所选学科全部演示样题') + '</span>'
      + '  </div>'
      + '  <details style="margin-top:12px;"' + (state.selectedKps.length > 0 ? ' open' : '') + '><summary style="cursor:pointer;font-size:13px;font-weight:650;color:var(--brand-primary);">展开/自定义章节与知识点勾选清单</summary><div style="margin-top:10px;">' + (modsHtml || '<p class="card-sub">请至少选择一个学科</p>') + '</div></details>'
      + '</div>'
      + '<div class="card no-print">'
      + '  <div class="card-head"><div><h2 class="card-title">② 在线能力诊断测验（支持数学公式排版）</h2><p class="card-sub">当前范围共 ' + filteredQuestions.length + ' 题 · 已作答 ' + answeredCount + ' / ' + filteredQuestions.length + ' 题（方向键 ↑↓ 切换选项）</p></div>' + mockBadge('演示题库') + '</div>'
      + (!filteredQuestions.length
        ? '<div class="state-panel"><p style="margin:0 0 8px;font-weight:700;">当前手动勾选的扩展章节暂无本地演示样题</p><p style="margin:0 0 12px;font-size:13px;color:var(--ink-muted);">正式接入后将由 <code>GET /api/v1/knowledge</code> 返回全量已审核题库。当前可勾选含「· 含演示题」的知识点或点击上方「全选当前学科」。</p><button type="button" class="btn btn-sm btn-primary" id="btn-empty-reset-kps">恢复全选演示样题</button></div>'
        : filteredQuestions.map(function (q, idx) {
          var chosen = state.screeningAnswers[q.id];
          return '<div class="question-block">'
            + '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:8px;">'
            + '  <strong>第 ' + (idx + 1) + ' 题</strong>' + subjectBadge(q.subject)
            + '  <span class="badge">' + esc(q.chapter + ' · ' + q.kp) + '</span>'
            + '  <span class="badge">' + esc(q.diff) + ' · ' + q.maxScore + '分</span>'
            + '</div>'
            + '<div style="font-size:15px;line-height:1.65;">' + mhtml(q.stem) + '</div>'
            + '<div role="radiogroup" aria-label="第 ' + (idx + 1) + ' 题选项">'
            + q.options.map(function (opt, oi) {
              var cls = chosen === oi ? ' selected' : '';
              return '<button type="button" class="quiz-option' + cls + '" data-qid="' + q.id + '" data-oi="' + oi + '" role="radio" aria-checked="' + (chosen === oi) + '">'
                + '<span class="quiz-key">' + String.fromCharCode(65 + oi) + '</span>'
                + '<span>' + mhtml(opt.replace(/^[A-D]\.\s*/, '')) + '</span>'
                + '</button>';
            }).join('')
            + '</div></div>';
        }).join('')
        + '  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;align-items:center;">'
        + '    <button type="button" class="btn btn-primary" id="btn-gen-quiz-report">生成能力诊断报告</button>'
        + '    <button type="button" class="btn" id="btn-autofill-demo">一键填入演示答案体验报告</button>'
        + '  </div>')
      + '</div>';

    box.querySelectorAll('#scr-subjects [data-sub]').forEach(function (btn) {
      btn.onclick = function () {
        var sub = btn.getAttribute('data-sub');
        var idx = state.selectedSubjects.indexOf(sub);
        if (idx >= 0 && state.selectedSubjects.length > 1) state.selectedSubjects.splice(idx, 1);
        else if (idx < 0) state.selectedSubjects.push(sub);
        else { showToast('至少保留一个学科'); return; }
        state.selectedKps = [];
        persist();
        renderQuizScreening(box);
      };
    });
    $('#scr-grade').onchange = function (e) { state.selectedGrade = e.target.value; persist(); renderQuizScreening(box); };
    $('#scr-sem').onchange = function (e) { state.selectedSemester = e.target.value; persist(); renderQuizScreening(box); };
    $('#btn-kp-select-all').onclick = function () {
      state.selectedKps = [];
      persist();
      renderQuizScreening(box);
    };
    $('#btn-kp-narrow-demo').onclick = function () {
      var hasMath = state.selectedSubjects.indexOf('math') >= 0;
      state.selectedKps = hasMath ? ['三角形三边关系', '二次根式有意义条件'] : ['if主将从现条件句', '宾语从句语序与时态呼应'];
      persist();
      renderQuizScreening(box);
      showToast('已切换为 2 个专项知识点，生成报告后将显式标注未测知识点不补 0');
    };
    if ($('#btn-empty-reset-kps')) {
      $('#btn-empty-reset-kps').onclick = function () { state.selectedKps = []; persist(); renderQuizScreening(box); };
    }
    box.querySelectorAll('.kp-chk').forEach(function (chk) {
      chk.onchange = function () {
        var checkedList = Array.prototype.slice.call(box.querySelectorAll('.kp-chk:checked')).map(function (c) { return c.value; });
        if (checkedList.length === 0) {
          chk.checked = true;
          showToast('至少保留 1 个待测知识点，或点击「全选」');
          return;
        }
        state.selectedKps = checkedList;
        persist();
        renderQuizScreening(box);
      };
    });

    box.querySelectorAll('.quiz-option').forEach(function (btn) {
      btn.onclick = function () {
        state.screeningAnswers[btn.getAttribute('data-qid')] = Number(btn.getAttribute('data-oi'));
        persist();
        renderQuizScreening(box);
      };
    });
    if ($('#btn-autofill-demo')) {
      $('#btn-autofill-demo').onclick = function () {
        var preset = { sq_m1: 2, sq_m2: 0, sq_m3: 1, sq_m4: 0, sq_m5: 0, sq_e1: 0, sq_e2: 1, sq_e3: 0, sq_e4: 2 };
        filteredQuestions.forEach(function (q) { state.screeningAnswers[q.id] = preset[q.id] != null ? preset[q.id] : 0; });
        persist();
        renderQuizScreening(box);
        showToast('已填入混合演示答案，可点击生成诊断报告');
      };
    }
    if ($('#btn-gen-quiz-report')) {
      $('#btn-gen-quiz-report').onclick = function () {
        var missing = filteredQuestions.some(function (q) { return typeof state.screeningAnswers[q.id] !== 'number'; });
        if (missing) { showToast('请先完成全部题目（或点击「一键填入演示答案」）'); return; }
        var rep = Service.computeQuizReport(filteredQuestions, state.screeningAnswers, allSubjectKps);
        state.screeningReport = rep;
        state.localArchiveRecords.unshift({
          id: 'rec_' + Date.now(),
          _isMock: false,
          kind: 'screening',
          rate: rep.rateAll,
          date: rep.createdAt,
          channel: '线上筛查 · 实时计算',
          subject: state.selectedSubjects.join('+'),
          title: '能力初筛诊断报告（已测得分率 ' + rep.rateAll + '%，共测 ' + rep.coveredTopics.length + ' 个知识点）',
          summary: (rep.weakKps.length ? ('待强化：' + rep.weakKps.slice(0, 3).join('、')) : '已测题目全对') + '；未测 ' + rep.uncoveredTopics.length + ' 点不补 0',
          teacher: '前端本地引擎计算（非服务端入库）'
        });
        persist();
        renderNavs();
        renderReportPanel($('#screening-report-area'), rep);
        showToast('已生成能力诊断报告');
      };
    }
  }

  function renderPaperWorkbench(box) {
    var ps = state.paperState;
    var rows = ps.rows || [];
    var allReviewed = rows.length > 0 && rows.every(function (r) { return r.reviewed; });
    var allJudged = rows.length > 0 && rows.every(function (r) {
      return r.judge != null || (typeof r.actualScore === 'number' && isFinite(r.actualScore));
    });
    var flaggedCount = rows.filter(function (r) { return r.needsReview && !r.reviewed; }).length;

    box.innerHTML = ''
      + printHeaderHtml('试卷拍照上传与人工复核清单 · ' + (ps.examName || '未命名试卷'), (ps.isMockOcr ? '题干来源：Mock 演示识别 + 人工复核' : '题干来源：人工录入/复核'), '权限边界：私有原图与核对文本仅限学生本人及关联教师查看（家长不可访问原图）', 'upload / paper', ps.isMockOcr ? '本地图片预览 + Mock 识图样卷 + 人工逐题确认' : '本地图片预览 + 纯人工逐题录入')
      + '<div class="notice-banner no-print">'
      + '  <div>' + mockBadge('模拟识图流程') + ' <span style="margin-left:6px;">保留「只识别印刷题干、不代判对错、须人工逐题复核」原则；未接入后端视觉接口时运行独立 Mock 模拟。</span></div>'
      + '  <button type="button" class="btn btn-sm" id="btn-print-paper-workbench">🖨 打印 / 导出复核试卷单 PDF</button>'
      + '</div>'
      + '<div class="print-only-block">'
      + '  <div class="notice-banner"><div><strong>隐私与来源声明：</strong>' + (ps.isMockOcr ? '题干来自 Mock 识别演示，经人工逐题确认；' : '人工录入与核对；') + '私有原图及文本仅限本人与关联教师访问。</div></div>'
      + (ps.imageDataUrl ? '<div class="card print-keep" style="margin-bottom:12px;"><h2 class="card-title" style="margin-bottom:8px;">试卷原图预览（' + esc(ps.imageName || '已加载试卷') + '）</h2><div class="photo-preview-box"><img src="' + ps.imageDataUrl + '" alt="待复核试卷原图"></div></div>' : '')
      + (rows.length ? '<div class="card"><h2 class="card-title" style="margin-bottom:8px;">逐题人工复核确认表（' + rows.length + ' 题）</h2><table class="data-table"><thead><tr><th>题号</th><th>学科</th><th>知识点</th><th>难度</th><th>满分</th><th>复核状态</th><th>人工评定</th></tr></thead><tbody>'
        + rows.map(function (r) {
          var jLabel = r.actualScore != null ? (r.actualScore + '分') : (r.judge === 3 ? '全对' : r.judge === 2 ? '大部分' : r.judge === 1 ? '小部分' : r.judge === 0 ? '全错' : '未评');
          return '<tr><td><strong>' + esc(r.no) + '</strong></td><td>' + (r.subject === 'english' ? '英语' : '数学') + '</td><td>' + esc(r.kp) + '</td><td>' + esc(r.diff) + '</td><td class="tabular">' + (r.maxScore == null ? '未标' : r.maxScore) + '</td><td>' + (r.reviewed ? '已复核' : '待复核') + '</td><td>' + esc(jLabel) + '</td></tr>';
        }).join('')
        + '</tbody></table></div>' : '<div class="card"><p style="margin:0;color:#475569;">暂无可导出的复核题目。</p></div>')
      + '</div>'
      + '<div class="split-layout no-print">'
      + '  <div class="card">'
      + '    <div class="card-head"><div><h2 class="card-title">① 拍照 / 上传试卷照片预览</h2><p class="card-sub">本地预览不自动上传；请遮挡姓名、学校与联系方式。</p></div>' + realBadge('本地预览') + '</div>'
      + '    <input type="file" id="paper-file-input" accept="image/*" capture="environment" class="sr-only">'
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:12px;">'
      + '      <button type="button" class="btn btn-primary btn-sm" id="btn-pick-photo">选择本地照片 / 拍照</button>'
      + '      <button type="button" class="btn btn-sm" id="btn-demo-math-paper">加载数学演示样卷</button>'
      + '      <button type="button" class="btn btn-sm" id="btn-demo-eng-paper">加载英语演示样卷</button>'
      + '    </div>'
      + (ps.imageDataUrl
        ? '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;font-size:12.5px;gap:8px;flex-wrap:wrap;">'
          + '  <span>当前图片：<strong>' + esc(ps.imageName || '已加载试卷') + '</strong></span>'
          + '  <div style="display:flex;gap:6px;">'
          + '    <button type="button" class="btn btn-sm" id="btn-zoom-in">放大 (' + Math.round(paperZoom * 100) + '%)</button>'
          + '    <button type="button" class="btn btn-sm" id="btn-zoom-reset">重置</button>'
          + '    <button type="button" class="btn btn-sm" id="btn-remove-photo">移除</button>'
          + '  </div>'
          + '</div>'
          + '<div class="photo-preview-box"><img src="' + ps.imageDataUrl + '" alt="待复核的试卷照片预览" style="transform:scale(' + paperZoom + ');"></div>'
        : '<div class="photo-dropzone">'
          + '  <p style="margin:0 0 6px;font-weight:700;">尚未选择试卷图片</p>'
          + '  <p style="margin:0;font-size:12.5px;color:var(--ink-muted);">可从手机相册/相机选取，或点击上方「加载演示样卷」立即体验缩放对照与人工复核。</p>'
          + '</div>')
      + '    <label style="display:flex;align-items:flex-start;gap:8px;margin-top:12px;font-size:12.5px;cursor:pointer;">'
      + '      <input type="checkbox" id="chk-privacy-mask" ' + (ps.privacyConfirmed ? 'checked' : '') + '>'
      + '      <span>我已确认遮挡试卷上的姓名、学号、学校等个人隐私信息，且理解识别结果仅作结构参考，须人工核对。</span>'
      + '    </label>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">'
      + '      <button type="button" class="btn btn-teal btn-sm" id="btn-run-mock-ocr" ' + (ps.ocrStatus === 'loading' ? 'disabled' : '') + '>'
      + (ps.ocrStatus === 'loading' ? '正在模拟识别题干...' : '运行模拟 AI 题干识别 (Mock)') + '</button>'
      + '      <button type="button" class="btn btn-sm" id="btn-fail-mock-ocr">模拟识别失败/超时</button>'
      + '      <button type="button" class="btn btn-sm" id="btn-add-blank-row">+ 手工加一题</button>'
      + '    </div>'
      + (ps.ocrStatus === 'loading' ? '<div class="notice-banner info" style="margin-top:12px;margin-bottom:0;">正在模拟识别印刷体题干与公式（Mock 延迟演示）...</div>' : '')
      + (ps.ocrStatus === 'error' ? '<div class="notice-banner warn" style="margin-top:12px;margin-bottom:0;" role="alert"><div><strong>识别失败：</strong>' + esc(ps.ocrErrorMsg) + '</div><button type="button" class="btn btn-sm" id="btn-retry-ocr">重试模拟识别</button></div>' : '')
      + '  </div>'
      + '  <div class="card">'
      + '    <div class="card-head"><div><h2 class="card-title">② 识别结果人工复核工作台</h2><p class="card-sub">待确认项：' + flaggedCount + ' 题 ｜ 已复核：' + rows.filter(function (r) { return r.reviewed; }).length + ' / ' + rows.length + '</p></div>' + (ps.isMockOcr && rows.length ? mockBadge('Mock 识别结果') : realBadge('人工编辑')) + '</div>'
      + '    <div class="field" style="margin-bottom:12px;"><label for="paper-exam-name">试卷标题（用于报告抬头）</label><input class="input" id="paper-exam-name" value="' + esc(ps.examName) + '" placeholder="例如：八上数学期中测试卷"></div>'
      + (!rows.length
        ? '<div class="state-panel"><p style="margin:0;color:var(--ink-muted);">请先在左侧加载样卷并运行「模拟 AI 题干识别」，或点击「+ 手工加一题」。</p></div>'
        : rows.map(function (r, idx) {
          var rowCls = r.reviewed ? 'verified' : (r.needsReview ? 'needs-attention' : '');
          var confBadge = r.confidence === 'high' ? '<span class="badge badge-ok">高置信</span>'
            : r.confidence === 'medium' ? '<span class="badge badge-warn">中置信 · 建议核对</span>'
            : '<span class="badge badge-bad">低置信 · 必核</span>';
          return '<div class="review-row ' + rowCls + '" data-idx="' + idx + '">'
            + '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">'
            + '  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><strong>第 ' + esc(r.no) + ' 题</strong> ' + subjectBadge(r.subject) + ' ' + confBadge + '</div>'
            + '  <label style="display:flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;cursor:pointer;"><input type="checkbox" class="rv-chk" data-idx="' + idx + '" ' + (r.reviewed ? 'checked' : '') + '> 人工已复核</label>'
            + '</div>'
            + '<div style="margin:8px 0;font-size:13px;color:var(--ink-secondary);background:var(--bg-subtle);padding:8px 10px;border-radius:8px;">' + mhtml(r.stem || '手工录入题目') + '</div>'
            + '<div class="review-grid">'
            + '  <div class="field"><label>题号</label><input class="input rv-no" data-idx="' + idx + '" value="' + esc(r.no) + '"></div>'
            + '  <div class="field"><label>学科</label><select class="select rv-sub" data-idx="' + idx + '"><option value="math" ' + (r.subject === 'math' ? 'selected' : '') + '>数学</option><option value="english" ' + (r.subject === 'english' ? 'selected' : '') + '>英语</option></select></div>'
            + '  <div class="field"><label>知识点</label><input class="input rv-kp" data-idx="' + idx + '" value="' + esc(r.kp) + '"></div>'
            + '  <div class="field"><label>难度</label><select class="select rv-diff" data-idx="' + idx + '">'
            + ['基础', '中档', '压轴', '待确认'].map(function (d) { return '<option value="' + d + '" ' + (r.diff === d ? 'selected' : '') + '>' + d + '</option>'; }).join('')
            + '  </select></div>'
            + '  <div class="field"><label>满分(可空)</label><input class="input rv-max" type="number" min="1" max="150" data-idx="' + idx + '" value="' + (r.maxScore == null ? '' : r.maxScore) + '" placeholder="未知留空"></div>'
            + '</div>'
            + '<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:10px;">'
            + '  <span style="font-size:12px;color:var(--ink-muted);font-weight:600;">人工判对错：</span>'
            + [{ v: 0, t: '全错' }, { v: 1, t: '小部分' }, { v: 2, t: '大部分' }, { v: 3, t: '全对' }].map(function (jb) {
              var on = r.judge === jb.v ? ' btn-primary' : '';
              return '<button type="button" class="btn btn-sm rv-judge' + on + '" data-idx="' + idx + '" data-v="' + jb.v + '">' + jb.t + '</button>';
            }).join('')
            + (r.maxScore != null ? '<input class="input rv-actual" type="number" min="0" max="' + r.maxScore + '" step="0.5" data-idx="' + idx + '" value="' + (r.actualScore == null ? '' : r.actualScore) + '" placeholder="或输实际分" style="width:105px;min-height:32px;padding:3px 8px;font-size:12px;">' : '')
            + '  <button type="button" class="btn btn-sm rv-del" data-idx="' + idx + '" style="margin-left:auto;">删题</button>'
            + '</div></div>';
        }).join(''))
      + (rows.length
        ? '<label style="display:flex;align-items:center;gap:8px;margin:12px 0;font-size:13px;font-weight:650;cursor:pointer;">'
          + '  <input type="checkbox" id="chk-all-reviewed" ' + (ps.allReviewedConfirmed ? 'checked' : '') + '>'
          + '  <span>我已逐题人工复核题号、学科、知识点、难度与得分（未标注满分的题目将按等权能力指标统计）</span>'
          + '</label>'
          + '<button type="button" class="btn btn-primary btn-block" id="btn-paper-report" ' + ((allReviewed && allJudged && ps.allReviewedConfirmed) ? '' : 'disabled') + '>生成人工复核诊断报告</button>'
        : '')
      + '  </div>'
      + '</div>';

    if ($('#btn-print-paper-workbench')) {
      $('#btn-print-paper-workbench').onclick = function () {
        if (!ps.imageDataUrl && !rows.length) {
          showToast('请先选择试卷图片或添加复核题目后再导出 PDF');
          return;
        }
        triggerPrint('试卷人工复核单 - ' + (ps.examName || '未命名试卷'));
      };
    }
    $('#btn-pick-photo').onclick = function () { $('#paper-file-input').click(); };
    $('#paper-file-input').onchange = function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      if (!/^image\//.test(file.type)) { showToast('请选择图片文件'); return; }
      var reader = new FileReader();
      reader.onload = function (ev) {
        ps.imageDataUrl = ev.target.result;
        ps.imageName = file.name;
        paperZoom = 1;
        persist();
        renderPaperWorkbench(box);
      };
      reader.readAsDataURL(file);
    };
    $('#btn-demo-math-paper').onclick = function () {
      ps.imageDataUrl = NS.SamplePaperGen.createPaperImage('math');
      ps.imageName = '八上数学期中演示样卷.png';
      ps.privacyConfirmed = true;
      paperZoom = 1;
      persist();
      renderPaperWorkbench(box);
      showToast('已加载数学演示样卷（本地生成）');
    };
    $('#btn-demo-eng-paper').onclick = function () {
      ps.imageDataUrl = NS.SamplePaperGen.createPaperImage('english');
      ps.imageName = '八上英语期中演示样卷.png';
      ps.privacyConfirmed = true;
      paperZoom = 1;
      persist();
      renderPaperWorkbench(box);
      showToast('已加载英语演示样卷（本地生成）');
    };
    if ($('#btn-zoom-in')) {
      $('#btn-zoom-in').onclick = function () {
        paperZoom = paperZoom >= 1.65 ? 1 : Math.round((paperZoom + 0.32) * 100) / 100;
        renderPaperWorkbench(box);
      };
      $('#btn-zoom-reset').onclick = function () { paperZoom = 1; renderPaperWorkbench(box); };
      $('#btn-remove-photo').onclick = function () {
        ps.imageDataUrl = ''; ps.imageName = ''; paperZoom = 1; persist(); renderPaperWorkbench(box);
      };
    }
    $('#chk-privacy-mask').onchange = function (e) { ps.privacyConfirmed = e.target.checked; persist(); };

    function triggerMockOcr(shouldFail) {
      if (!ps.imageDataUrl) { showToast('请先选择照片或加载演示样卷'); return; }
      if (!ps.privacyConfirmed) { showToast('请先勾选隐私遮挡确认'); return; }
      ps.ocrStatus = 'loading';
      ps.ocrErrorMsg = '';
      persist();
      renderPaperWorkbench(box);
      var kind = (ps.imageName || '').indexOf('英语') >= 0 ? 'english' : 'math';
      Service.simulateMockPaperOcr(kind, shouldFail).then(function (res) {
        ps.ocrStatus = 'done';
        ps.isMockOcr = true;
        ps.examName = res.examName;
        ps.rows = res.questions;
        ps.allReviewedConfirmed = false;
        persist();
        renderPaperWorkbench(box);
        showToast('模拟题干识别完成，请逐题人工复核');
      }).catch(function (err) {
        ps.ocrStatus = 'error';
        ps.ocrErrorMsg = err.message;
        persist();
        renderPaperWorkbench(box);
      });
    }

    $('#btn-run-mock-ocr').onclick = function () { triggerMockOcr(false); };
    $('#btn-fail-mock-ocr').onclick = function () { triggerMockOcr(true); };
    if ($('#btn-retry-ocr')) $('#btn-retry-ocr').onclick = function () { triggerMockOcr(false); };

    $('#btn-add-blank-row').onclick = function () {
      ps.isMockOcr = false;
      ps.rows.push({
        uid: 'manual_' + Date.now(), no: String(ps.rows.length + 1), subject: 'math',
        chapter: '自定义章节', kp: '待填写知识点', qtype: '解答', diff: '中档',
        maxScore: 5, confidence: 'high', stem: '手工添加题目',
        needsReview: false, reviewed: true, judge: null, actualScore: null
      });
      persist();
      renderPaperWorkbench(box);
    };
    $('#paper-exam-name').onchange = function (e) { ps.examName = e.target.value; persist(); };
    box.querySelectorAll('.rv-chk').forEach(function (c) {
      c.onchange = function () { ps.rows[Number(c.getAttribute('data-idx'))].reviewed = c.checked; persist(); renderPaperWorkbench(box); };
    });
    box.querySelectorAll('.rv-no').forEach(function (inp) {
      inp.onchange = function () { ps.rows[Number(inp.getAttribute('data-idx'))].no = inp.value.trim(); persist(); };
    });
    box.querySelectorAll('.rv-sub').forEach(function (sel) {
      sel.onchange = function () { ps.rows[Number(sel.getAttribute('data-idx'))].subject = sel.value; persist(); renderPaperWorkbench(box); };
    });
    box.querySelectorAll('.rv-kp').forEach(function (inp) {
      inp.onchange = function () { ps.rows[Number(inp.getAttribute('data-idx'))].kp = inp.value.trim(); persist(); };
    });
    box.querySelectorAll('.rv-diff').forEach(function (sel) {
      sel.onchange = function () { ps.rows[Number(sel.getAttribute('data-idx'))].diff = sel.value; persist(); };
    });
    box.querySelectorAll('.rv-max').forEach(function (inp) {
      inp.onchange = function () {
        var val = inp.value === '' ? null : Number(inp.value);
        ps.rows[Number(inp.getAttribute('data-idx'))].maxScore = (val && val > 0) ? val : null;
        persist();
        renderPaperWorkbench(box);
      };
    });
    box.querySelectorAll('.rv-judge').forEach(function (btn) {
      btn.onclick = function () {
        var i = Number(btn.getAttribute('data-idx'));
        ps.rows[i].judge = Number(btn.getAttribute('data-v'));
        ps.rows[i].actualScore = null;
        ps.rows[i].reviewed = true;
        persist();
        renderPaperWorkbench(box);
      };
    });
    box.querySelectorAll('.rv-actual').forEach(function (inp) {
      inp.onchange = function () {
        var i = Number(inp.getAttribute('data-idx'));
        var val = inp.value === '' ? null : Number(inp.value);
        ps.rows[i].actualScore = val;
        if (val != null) ps.rows[i].judge = null;
        ps.rows[i].reviewed = true;
        persist();
        renderPaperWorkbench(box);
      };
    });
    box.querySelectorAll('.rv-del').forEach(function (btn) {
      btn.onclick = function () { ps.rows.splice(Number(btn.getAttribute('data-idx')), 1); persist(); renderPaperWorkbench(box); };
    });
    if ($('#chk-all-reviewed')) {
      $('#chk-all-reviewed').onchange = function (e) { ps.allReviewedConfirmed = e.target.checked; persist(); renderPaperWorkbench(box); };
    }
    if ($('#btn-paper-report')) {
      $('#btn-paper-report').onclick = function () {
        var rep = Service.computePaperReport(ps.rows, ps.examName);
        state.screeningReport = rep;
        state.localArchiveRecords.unshift({
          id: 'rec_p_' + Date.now(),
          _isMock: false,
          kind: 'screening',
          rate: rep.rateAll,
          date: rep.createdAt,
          channel: '试卷复核 · 实时计算',
          subject: 'math+english',
          title: '人工复核试卷报告（' + (rep.weighted ? '得分率 ' : '等权能力指标 ') + rep.rateAll + '%）',
          summary: rep.weakKps.length ? ('待巩固知识点：' + rep.weakKps.join('、')) : '复核试卷全部达标',
          teacher: '学生/教师人工复核确认'
        });
        persist();
        renderNavs();
        renderReportPanel($('#screening-report-area'), rep);
        showToast('已生成人工复核诊断报告');
      };
    }
  }

  function renderReportPanel(target, rep) {
    if (!target || !rep) return;
    var scopeTopics = (rep.scope && rep.scope.topics) || [];
    var coveredTopics = (rep.coveredTopics && rep.coveredTopics.length) ? rep.coveredTopics : scopeTopics;
    var uncoveredTopics = rep.uncoveredTopics || [];
    var scopeModeText = rep.scope && rep.scope.mode === 'manual_paper_rows' ? '人工复核纸卷题目范围' : '专项/所选知识点范围 (selected_topics)';
    target.innerHTML = ''
      + printHeaderHtml('能力筛查诊断报告 · ' + rep.sourceLabel, '计算来源：前端本地实时计算（未接通服务端库）', '权限边界：仅限当前学生本人及关联教师查看（含薄弱点明细与保存范围快照）', 'attempt / growth', '学生本地实时作答计算（未测知识点标为未覆盖，绝不补 0 分）')
      + '<div class="card" style="margin-top:16px;">'
      + '  <div class="card-head">'
      + '    <div><h2 class="card-title">能力诊断报告 · ' + esc(rep.sourceLabel) + '</h2><p class="card-sub">生成时间：' + esc(rep.createdAt) + (rep.weighted ? '' : ' ｜ 存在未标注满分的题，当前采用等权能力指标，不等同考试原始总分') + '</p></div>'
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">'
      +        realBadge('前端真实计算')
      + '      <button type="button" class="btn btn-sm" id="btn-print-report">🖨 打印 / 导出 PDF</button>'
      + '      <button type="button" class="btn btn-primary btn-sm" id="btn-go-pack-from-report">前往 ② 今日通关包 →</button>'
      + '    </div>'
      + '  </div>'
      + '  <div style="padding:10px 12px;border-radius:10px;background:var(--bg-subtle);border:1px solid var(--border-hairline);margin-bottom:14px;font-size:12.5px;">'
      + '    <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:6px;"><strong>本次测评保存范围：</strong><span class="badge badge-math">' + esc(scopeModeText) + '</span><span style="color:var(--ink-muted);">' + esc((rep.scope && rep.scope.notice) || '仅反映本次实际作答知识点，未覆盖点不补 0 分') + '</span></div>'
      + (coveredTopics.length ? '<div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><strong>已覆盖知识点实测：</strong>' + coveredTopics.map(function (t) {
        var kpTitle = t.title || t.name || String(t);
        var subPref = t.subject ? (t.subject === 'english' ? '英·' : '数·') : '';
        if (typeof t.rate === 'number') {
          var bCls = t.rate >= 80 ? 'badge badge-ok' : (t.rate < 60 ? 'badge badge-warn' : 'badge');
          var rTxt = t.isZeroActual ? '0%（已作答实得 0 分）' : (t.rate + '%');
          return '<span class="' + bCls + '">' + esc(subPref + kpTitle + ' · ' + rTxt) + '</span>';
        }
        return '<span class="badge">' + esc(subPref + kpTitle) + '</span>';
      }).join('') + '</div>' : '')
      + (uncoveredTopics.length ? '<div style="margin-top:8px;padding-top:8px;border-top:1px dashed var(--border-hairline);display:flex;flex-wrap:wrap;gap:6px;align-items:center;"><strong>未覆盖知识点（不补 0 分）：</strong>' + uncoveredTopics.map(function (t) {
        var subPref = t.subject === 'english' ? '英·' : '数·';
        return '<span class="badge" style="border-style:dashed;opacity:0.9;">' + esc(subPref + t.title + ' · ' + (t.label || '未覆盖 · 不补 0 分')) + '</span>';
      }).join('') + '</div>' : '')
      + (rep.scope && rep.scope.isPartialScope ? '<div style="margin-top:6px;color:var(--warn);"><strong>对比口径提示：</strong>当前为局部专项作答范围，进入第 3 步复测时系统将标记范围不一致（SCOPE_MISMATCH），不直接相减生成进步率或对比柱状图。</div>' : '')
      + '  </div>'
      + '  <div class="grid-4" style="margin-bottom:16px;">'
      + '    <div class="kpi-tile"><div class="kpi-label">综合得分率</div><div class="kpi-value" style="color:var(--brand-primary);">' + rep.rateAll + '%</div><div class="kpi-foot tabular">' + rep.totalGot + ' / ' + rep.totalMax + '</div></div>'
      + '    <div class="kpi-tile"><div class="kpi-label">基础题</div><div class="kpi-value">' + (rep.diffRates['基础'] == null ? '—' : rep.diffRates['基础'] + '%') + '</div><div class="kpi-foot">基本概念与常规运算</div></div>'
      + '    <div class="kpi-tile"><div class="kpi-label">中档题</div><div class="kpi-value">' + (rep.diffRates['中档'] == null ? '—' : rep.diffRates['中档'] + '%') + '</div><div class="kpi-foot">核心模型与从句运用</div></div>'
      + '    <div class="kpi-tile"><div class="kpi-label">压轴题</div><div class="kpi-value">' + (rep.diffRates['压轴'] == null ? '—' : rep.diffRates['压轴'] + '%') + '</div><div class="kpi-foot">综合探究与高阶推理</div></div>'
      + '  </div>'
      + '  <div class="grid-2">'
      + '    <div><h3 style="margin:0 0 8px;font-size:14.5px;">模块能力雷达图</h3><div class="chart-wrap"><canvas id="chart-report-radar" height="250"></canvas></div></div>'
      + '    <div><h3 style="margin:0 0 8px;font-size:14.5px;">薄弱模块与失分排行</h3><div class="chart-wrap"><canvas id="chart-report-bar" height="250"></canvas></div></div>'
      + '  </div>'
      + '</div>';

    $('#btn-go-pack-from-report').onclick = function () { setRoute('pack'); };
    $('#btn-print-report').onclick = function () { triggerPrint('能力筛查诊断报告'); };

    if (typeof Chart === 'undefined') return;
    var textColor = state.theme === 'dark' ? '#cbd5e1' : '#475569';
    var gridColor = state.theme === 'dark' ? '#1e293b' : '#e2e8f0';
    var labels = rep.modules.map(function (m) { return (m.subject === 'english' ? '英·' : '数·') + m.name; });
    var rates = rep.modules.map(function (m) { return m.rate; });

    if (charts.radar) charts.radar.destroy();
    charts.radar = new Chart($('#chart-report-radar'), {
      type: labels.length >= 3 ? 'radar' : 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: '得分率 (%)',
          data: rates,
          backgroundColor: 'rgba(29, 99, 235, 0.18)',
          borderColor: '#1d63eb',
          pointBackgroundColor: rates.map(function (v) { return v < 60 ? '#dc2626' : v < 80 ? '#d97706' : '#16a34a'; })
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: labels.length >= 3 ? {
          r: { min: 0, max: 100, ticks: { stepSize: 25, color: textColor, backdropColor: 'transparent' }, pointLabels: { color: textColor }, grid: { color: gridColor }, angleLines: { color: gridColor } }
        } : {
          y: { min: 0, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
          x: { ticks: { color: textColor }, grid: { display: false } }
        }
      }
    });

    if (charts.bar) charts.bar.destroy();
    charts.bar = new Chart($('#chart-report-bar'), {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: '得分率 (%)',
          data: rates,
          backgroundColor: rates.map(function (v) { return v < 60 ? '#dc2626' : v < 80 ? '#d97706' : '#16a34a'; }),
          borderRadius: 6
        }]
      },
      options: {
        indexAxis: 'y',
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          x: { min: 0, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
          y: { ticks: { color: textColor }, grid: { display: false } }
        }
      }
    });
  }

  /* ==========================================================================
     STUDENT STEP 2: TODAY'S MASTERY PACK (Explain / Flashcards / Practice)
     ========================================================================== */
  function renderMasteryPack(container) {
    var ps = state.packState;
    var topics = Mock.MASTERY_PACK.topics;
    var topic = topics.filter(function (t) { return t.id === ps.activeTopicId; })[0] || topics[0];
    var comp = Service.calcPackCompletion(ps);
    var tab = ps.activeTab || 'explain';
    var isOffline = state.studyScenario === 'offline';
    var isDraft = ps.approvalStatus === 'draft';

    var fullPrintHandoutHtml = ''
      + '<div class="print-only-block">'
      + '  <div class="card print-keep" style="margin-top:12px;border-left:4px solid #1d63eb;">'
      + '    <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;"><strong>老师的指导语（示例 Mock）</strong><span class="badge badge-mock">只读指导语</span></div>'
      + '    <p style="margin:0;font-size:13px;">' + esc(Mock.MASTERY_PACK.teacherNote || '') + '</p>'
      + '  </div>'
      + '  <div class="card" style="margin-top:12px;"><h2 class="card-title" style="margin-bottom:8px;">① 要点讲解讲义（' + esc(topic.title) + '）</h2>'
      + topic.explanations.map(function (ex, ei) {
        return '<div class="review-row print-keep" style="margin-bottom:10px;">'
          + '<div style="font-weight:750;margin-bottom:4px;">讲解 ' + (ei + 1) + '：' + esc(ex.title) + '</div>'
          + '<p style="margin:0 0 6px;font-size:13px;">' + mhtml(ex.body) + '</p>'
          + '<div style="margin-bottom:6px;">' + mhtml(ex.formula) + '</div>'
          + '<div style="font-size:12px;color:#334155;"><strong>线上自学提醒：</strong>' + esc(ex.onlineTip) + ' ｜ <strong>线下辅导自查提醒：</strong>' + esc(ex.offlineTip) + '</div>'
          + '</div>';
      }).join('')
      + '  </div>'
      + '  <div class="card" style="margin-top:12px;"><h2 class="card-title" style="margin-bottom:8px;">② 完整记背卡对照单（共 ' + topic.flashcards.length + ' 张）</h2>'
      + topic.flashcards.map(function (c, ci) {
        var st = ps.flashcardStatus[c.id];
        var stLabel = st === 'mastered' ? '已掌握' : st === 'review' ? '需强化' : '待自查';
        return '<div class="review-row print-keep" style="margin-bottom:8px;">'
          + '<div style="display:flex;justify-content:space-between;margin-bottom:4px;"><strong>卡片 ' + (ci + 1) + ' · ' + esc(c.tag) + '</strong><span class="badge">' + stLabel + '</span></div>'
          + '<div style="margin-bottom:3px;font-size:13px;"><strong>正面提问：</strong>' + mhtml(c.front) + '</div>'
          + '<div style="color:#334155;font-size:13px;"><strong>背面解析：</strong>' + mhtml(c.back) + '</div>'
          + '</div>';
      }).join('')
      + '  </div>'
      + '  <div class="card" style="margin-top:12px;"><h2 class="card-title" style="margin-bottom:4px;">③ 靶向练习纸面作答卷（共 ' + topic.practices.length + ' 题）</h2>'
      + '    <p style="margin:0 0 10px;font-size:12px;color:#475569;">导出规范：未提交作答前纸面讲义不附带标准答案与解析，请先独立完成并写清关键步骤。</p>'
      + topic.practices.map(function (p, pi) {
        return '<div class="question-block print-keep" style="padding:10px 0;">'
          + '<div style="font-weight:700;margin-bottom:6px;">练习 ' + (pi + 1) + '：' + mhtml(p.stem) + '</div>'
          + '<div style="display:grid;grid-template-columns:1fr 1fr;gap:4px 12px;font-size:12.5px;margin-bottom:8px;">'
          + p.options.map(function (opt) { return '<div>' + mhtml(opt) + '</div>'; }).join('')
          + '</div>'
          + '<div style="border:1px dashed #94a3b8;border-radius:6px;padding:10px;font-size:12px;color:#64748b;">作答与步骤区：</div>'
          + '</div>';
      }).join('')
      + '  </div>'
      + '</div>';

    container.innerHTML = ''
      + printHeaderHtml('今日靶向通关包讲义 · ' + topic.title, '内容标注：教研示例包 Mock ｜ 当前进度：' + comp.overallPct + '%' + (isDraft ? ' ｜ 【待老师确认】' : ''), '权限边界：已放行通关包供当前学生与关联教师打印（未提交练习前不附带标准答案）', 'pack', '教研示例通关包 Mock（本地练习作答不写入正式成绩库）')
      + authScopeStrip('仅限当前学生本人读取已批准的学习包与提交本人练习（讲解已读、记背卡翻面与掌握标记仅本地助学提示，不作为真实成绩上报）', 'GET /api/v1/students/{id}/learning-cycle, GET /api/v1/packs/{id}/activity, GET /api/v1/packs/{id}/worksheet, POST /api/v1/attempts (phase:practice)', '待老师确认（draft）期间仅可预习讲解与记背卡，靶向练习与复测需等待老师确认放行', 'pack')
      + '<div class="page-head">'
      + '  <div>'
      + '    <div class="page-kicker">Step 2 / 3 · 针对性学习（今日通关包）</div>'
      + '    <h1 class="page-title">今日靶向通关包（讲解 · 记背卡 · 练习）</h1>'
      + '    <p class="page-desc">' + esc(isOffline ? Mock.MASTERY_PACK.offlineSessionNote : '线上自主场景：按「要点讲解 → 记背卡 → 靶向练习」依次过关后，前往第 3 步复测验收。') + '</p>'
      + '  </div>'
      + '  <div class="page-actions">'
      +      mockBadge('教研示例包 Mock')
      + (isDraft ? '<span class="badge badge-warn">待老师确认 (draft)</span>' : realBadge('已放行 · 进度: ' + comp.overallPct + '%'))
      + '    <button type="button" class="btn btn-sm" id="btn-toggle-pack-approval">' + (isDraft ? '演示切换：已放行状态' : '演示状态：切换待审核 (draft)') + '</button>'
      + '    <button type="button" class="btn btn-sm" id="btn-print-pack">🖨 打印 / 导出 PDF 讲义</button>'
      + '  </div>'
      + '</div>'
      + (isDraft
        ? '<div class="notice-banner warn no-print" role="status"><div><strong>暂未解锁提交（等待老师确认学习包）：</strong>老师正在核对本组学习内容（status: draft）。你现在可以先预习「① 要点讲解」和「② 记背卡」，等老师确认放行后再提交练习和复测。</div><button type="button" class="btn btn-sm" id="btn-pack-restore-approved">恢复已放行演示状态</button></div>'
        : '')
      + '<div class="card card-compact no-print">'
      + '  <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px;">'
      + '    <div class="chip-group">'
      + topics.map(function (t) {
        var cls = t.id === topic.id ? ' active' : '';
        return '<button type="button" class="chip-btn' + cls + '" data-topic="' + t.id + '">' + (t.subject === 'english' ? 'Aa ' : '∑ ') + esc(t.title) + '</button>';
      }).join('')
      + '    </div>'
      + '    <div style="min-width:210px;flex:0 1 260px;">'
      + '      <div style="display:flex;justify-content:space-between;font-size:12px;font-weight:650;margin-bottom:5px;"><span>总通关进度</span><span class="tabular">' + comp.overallPct + '%</span></div>'
      + '      <div class="progress-track"><div class="progress-fill" style="width:' + comp.overallPct + '%"></div></div>'
      + '    </div>'
      + '  </div>'
      + '</div>'
      + '<div class="card card-compact no-print" style="margin-top:12px;border-left:4px solid var(--brand-primary);">'
      + '  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;gap:8px;align-items:center;margin-bottom:4px;"><strong>老师的指导语（只读）</strong>' + mockBadge('示例指导语 Mock') + '</div>'
      + '  <p style="margin:0;font-size:13.5px;color:var(--ink-secondary);">' + esc(Mock.MASTERY_PACK.teacherNote || '') + '</p>'
      + '  <div style="margin-top:4px;font-size:12px;color:var(--ink-muted);">提示：「标记已学完」与「记背卡翻卡/自评」仅作本地学习记录，不计入正式能力得分或进步率。</div>'
      + '</div>'
      + '<div class="tabs no-print" role="tablist" aria-label="通关包学习环节" style="margin-top:16px;">'
      + '  <button type="button" role="tab" class="tab-btn ' + (tab === 'explain' ? 'active' : '') + '" data-ptab="explain" aria-selected="' + (tab === 'explain') + '">① 要点讲解</button>'
      + '  <button type="button" role="tab" class="tab-btn ' + (tab === 'flashcards' ? 'active' : '') + '" data-ptab="flashcards" aria-selected="' + (tab === 'flashcards') + '">② 记背卡 (' + comp.cardMastered + '/' + comp.cardTotal + ')</button>'
      + '  <button type="button" role="tab" class="tab-btn ' + (tab === 'practice' ? 'active' : '') + '" data-ptab="practice" aria-selected="' + (tab === 'practice') + '">③ 靶向练习 (' + comp.pracDone + '/' + comp.pracTotal + ')</button>'
      + '</div>'
      + '<div id="pack-stage" class="no-print"></div>'
      + fullPrintHandoutHtml;

    $('#btn-print-pack').onclick = function () { triggerPrint('今日靶向通关包讲义 - ' + topic.title); };
    if ($('#btn-toggle-pack-approval')) {
      $('#btn-toggle-pack-approval').onclick = function () {
        ps.approvalStatus = ps.approvalStatus === 'draft' ? 'approved' : 'draft';
        persist();
        renderMasteryPack(container);
      };
    }
    if ($('#btn-pack-restore-approved')) {
      $('#btn-pack-restore-approved').onclick = function () {
        ps.approvalStatus = 'approved';
        persist();
        renderMasteryPack(container);
      };
    }
    container.querySelectorAll('[data-topic]').forEach(function (b) {
      b.onclick = function () {
        ps.activeTopicId = b.getAttribute('data-topic');
        ps.flashcardIndex = 0;
        ps.flashcardFlipped = false;
        persist();
        renderMasteryPack(container);
      };
    });
    container.querySelectorAll('[data-ptab]').forEach(function (b) {
      b.onclick = function () {
        ps.activeTab = b.getAttribute('data-ptab');
        persist();
        renderMasteryPack(container);
      };
    });

    var stage = $('#pack-stage');
    if (tab === 'explain') renderPackExplain(stage, topic);
    else if (tab === 'flashcards') renderPackFlashcards(stage, topic);
    else renderPackPractice(stage, topic);
  }

  function renderPackExplain(stage, topic) {
    var ps = state.packState;
    stage.innerHTML = ''
      + '<div class="notice-banner info"><div><strong>线上模式：</strong>' + esc(topic.onlineModeHint) + '<br><strong>线下衔接：</strong>' + esc(topic.offlineModeHint) + '</div></div>'
      + topic.explanations.map(function (ex, idx) {
        var readKey = topic.id + '_' + idx;
        var isRead = !!ps.readExplanations[readKey];
        return '<div class="card">'
          + '<div class="card-head"><div><h2 class="card-title">' + esc(ex.title) + '</h2></div>'
          + '<button type="button" class="btn btn-sm ' + (isRead ? 'btn-primary' : '') + '" data-read="' + readKey + '">' + (isRead ? '✓ 已学完本节' : '标记已学完') + '</button></div>'
          + '<p style="margin:0 0 10px;font-size:14.5px;">' + mhtml(ex.body) + '</p>'
          + '<div>' + mhtml(ex.formula) + '</div>'
          + '<div class="grid-2" style="margin-top:12px;">'
          + '  <div style="padding:10px 12px;border-radius:10px;background:var(--sub-math-soft);font-size:13px;"><strong>线上自学提醒：</strong>' + esc(ex.onlineTip) + '</div>'
          + '  <div style="padding:10px 12px;border-radius:10px;background:var(--sub-offline-soft);font-size:13px;"><strong>线下辅导自查提醒：</strong>' + esc(ex.offlineTip) + '</div>'
          + '</div></div>';
      }).join('')
      + '<div style="margin-top:14px;display:flex;justify-content:flex-end;">'
      + '  <button type="button" class="btn btn-primary" id="btn-next-flashcards">进入下一步：② 记背卡 →</button>'
      + '</div>';

    stage.querySelectorAll('[data-read]').forEach(function (btn) {
      btn.onclick = function () {
        var k = btn.getAttribute('data-read');
        ps.readExplanations[k] = !ps.readExplanations[k];
        persist();
        renderMasteryPack($('#stage-container'));
      };
    });
    $('#btn-next-flashcards').onclick = function () {
      ps.activeTab = 'flashcards';
      persist();
      renderMasteryPack($('#stage-container'));
    };
  }

  function renderPackFlashcards(stage, topic, focusId) {
    var ps = state.packState;
    var cards = topic.flashcards;
    var idx = Math.max(0, Math.min(cards.length - 1, ps.flashcardIndex || 0));
    var card = cards[idx];
    var status = ps.flashcardStatus[card.id];

    stage.innerHTML = ''
      + '<div class="card no-print">'
      + '  <div class="card-head">'
      + '    <div><h2 class="card-title">高频考点记背卡（' + (idx + 1) + ' / ' + cards.length + '）</h2><p class="card-sub">无障碍键盘操作：Space / Enter 翻转卡片，← / → 切换上一张或下一张（仅作本地自查）。</p></div>'
      + '    ' + (status === 'mastered' ? '<span class="badge badge-ok">已掌握</span>' : (status === 'review' ? '<span class="badge badge-warn">需强化</span>' : '<span class="badge">待标记</span>'))
      + '  </div>'
      + '  <div class="flashcard-stage">'
      + '    <button type="button" class="flashcard ' + (ps.flashcardFlipped ? 'flashcard-back' : '') + '" id="btn-flip-card" aria-pressed="' + ps.flashcardFlipped + '" aria-label="点击或按空格键翻转记背卡">'
      + '      <div class="flashcard-face-tag">' + (ps.flashcardFlipped ? '背面 · 答案与防错解析' : '正面 · 提问自测（' + esc(card.tag) + '）') + '</div>'
      + '      <div class="flashcard-main">' + mhtml(ps.flashcardFlipped ? card.back : card.front) + '</div>'
      + '      <div class="flashcard-hint"><span>' + (ps.flashcardFlipped ? '再按一次回到正面' : '点击卡片或按 Space 查看解析') + '</span><span>卡片 ID: ' + esc(card.id) + '</span></div>'
      + '    </button>'
      + '  </div>'
      + '  <div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:10px;margin-top:16px;">'
      + '    <div style="display:flex;gap:8px;">'
      + '      <button type="button" class="btn btn-sm" id="btn-fc-prev" ' + (idx === 0 ? 'disabled' : '') + '>← 上一张</button>'
      + '      <button type="button" class="btn btn-sm" id="btn-fc-next" ' + (idx === cards.length - 1 ? 'disabled' : '') + '>下一张 →</button>'
      + '    </div>'
      + '    <div style="display:flex;gap:8px;">'
      + '      <button type="button" class="btn btn-sm" id="btn-fc-review">标记：需继续强化</button>'
      + '      <button type="button" class="btn btn-sm btn-primary" id="btn-fc-master">✓ 已掌握这张卡</button>'
      + '    </div>'
      + '  </div>'
      + '</div>'
      + '<div class="no-print" style="margin-top:14px;display:flex;justify-content:flex-end;">'
      + '  <button type="button" class="btn btn-primary" id="btn-next-practice">进入下一步：③ 靶向练习 →</button>'
      + '</div>';

    if (focusId) {
      var targetBtn = document.getElementById(focusId);
      if (targetBtn && !targetBtn.disabled) targetBtn.focus();
      else if ($('#btn-flip-card')) $('#btn-flip-card').focus();
    }

    $('#btn-flip-card').onclick = function () {
      ps.flashcardFlipped = !ps.flashcardFlipped;
      persist();
      renderPackFlashcards(stage, topic, 'btn-flip-card');
    };
    $('#btn-fc-prev').onclick = function () {
      var activeId = document.activeElement && document.activeElement.id;
      if (idx > 0) {
        ps.flashcardIndex = idx - 1;
        ps.flashcardFlipped = false;
        persist();
        renderPackFlashcards(stage, topic, activeId === 'btn-flip-card' ? 'btn-flip-card' : 'btn-fc-prev');
      }
    };
    $('#btn-fc-next').onclick = function () {
      var activeId = document.activeElement && document.activeElement.id;
      if (idx < cards.length - 1) {
        ps.flashcardIndex = idx + 1;
        ps.flashcardFlipped = false;
        persist();
        renderPackFlashcards(stage, topic, activeId === 'btn-flip-card' ? 'btn-flip-card' : 'btn-fc-next');
      }
    };
    $('#btn-fc-review').onclick = function () { ps.flashcardStatus[card.id] = 'review'; persist(); showToast('已标为「需强化」'); renderMasteryPack($('#stage-container')); };
    $('#btn-fc-master').onclick = function () {
      ps.flashcardStatus[card.id] = 'mastered';
      if (idx < cards.length - 1) { ps.flashcardIndex = idx + 1; ps.flashcardFlipped = false; }
      persist(); showToast('已记录掌握状态'); renderMasteryPack($('#stage-container'));
    };
    $('#btn-next-practice').onclick = function () { ps.activeTab = 'practice'; persist(); renderMasteryPack($('#stage-container')); };
  }

  function renderPackPractice(stage, topic) {
    var ps = state.packState;
    if (ps.approvalStatus === 'draft') {
      stage.innerHTML = '<div class="state-panel">'
        + '  <div class="state-icon" aria-hidden="true" style="background:var(--warn-soft);color:var(--warn);">⏳</div>'
        + '  <h2 style="margin:0 0 8px;font-size:18px;">靶向练习暂未解锁：正在等待老师确认学习包</h2>'
        + '  <p style="margin:0 auto 14px;max-width:480px;color:var(--ink-secondary);">老师确认本次讲解范围与指导语后，这里会自动开放作答与提交。在此之前，你可以先回到「① 要点讲解」或「② 记背卡」做好预习准备。</p>'
        + '</div>';
      return;
    }
    var submitted = !!ps.practiceSubmitted[topic.id];
    var scoreCount = topic.practices.filter(function (p) { return ps.practiceAnswers[p.id] === p.answer; }).length;
    var answeredCount = topic.practices.filter(function (p) { return typeof ps.practiceAnswers[p.id] === 'number'; }).length;

    stage.innerHTML = ''
      + '<div class="card">'
      + '  <div class="card-head"><div><h2 class="card-title">靶向练习（' + topic.practices.length + ' 题）</h2><p class="card-sub">做完即时核对答案，系统自动同步至今日通关包进度（方向键 ↑↓ 切换选项）。</p></div>'
      + (submitted ? realBadge('本次得分 ' + scoreCount + ' / ' + topic.practices.length) : '<span class="badge">作答中 · 已选 ' + answeredCount + '/' + topic.practices.length + '</span>') + '</div>'
      + topic.practices.map(function (p, idx) {
        var chosen = ps.practiceAnswers[p.id];
        return '<div class="question-block">'
          + '<div style="font-weight:700;margin-bottom:6px;">练习 ' + (idx + 1) + '：' + mhtml(p.stem) + '</div>'
          + '<div role="radiogroup" aria-label="练习 ' + (idx + 1) + ' 选项">'
          + p.options.map(function (opt, oi) {
            var cls = '';
            if (submitted) {
              if (oi === p.answer) cls = ' correct';
              else if (oi === chosen) cls = ' wrong';
            } else if (oi === chosen) cls = ' selected';
            return '<button type="button" class="quiz-option' + cls + '" data-pid="' + p.id + '" data-oi="' + oi + '" role="radio" aria-checked="' + (chosen === oi) + '" ' + (submitted ? 'disabled' : '') + '>'
              + '<span class="quiz-key">' + String.fromCharCode(65 + oi) + '</span><span>' + mhtml(opt.replace(/^[A-D]\.\s*/, '')) + '</span></button>';
          }).join('')
          + '</div>'
          + (submitted ? '<div style="margin-top:8px;padding:9px 12px;border-radius:9px;background:var(--bg-subtle);font-size:13px;"><strong>解析：</strong>' + mhtml(p.explain) + '</div>' : '')
          + '</div>';
      }).join('')
      + '  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;align-items:center;">'
      + (!submitted
        ? '<button type="button" class="btn btn-primary" id="btn-submit-practice">提交本组靶向练习</button>'
          + '<button type="button" class="btn btn-sm" id="btn-sim-pack-save-fail">模拟保存失败 (409/断网)</button>'
        : '<button type="button" class="btn" id="btn-redo-practice">重做本组练习</button><button type="button" class="btn btn-primary" id="btn-go-retest">完成！前往 Step 3 复测验收 →</button>')
      + '  </div>'
      + '  <div id="pack-save-fail-box" style="margin-top:12px;"></div>'
      + '</div>';

    stage.querySelectorAll('[data-pid]').forEach(function (btn) {
      btn.onclick = function () { ps.practiceAnswers[btn.getAttribute('data-pid')] = Number(btn.getAttribute('data-oi')); persist(); renderPackPractice(stage, topic); };
    });
    if ($('#btn-sim-pack-save-fail')) {
      $('#btn-sim-pack-save-fail').onclick = function () {
        var box = $('#pack-save-fail-box');
        if (!box) return;
        var curAns = topic.practices.filter(function (p) { return typeof ps.practiceAnswers[p.id] === 'number'; }).length;
        box.innerHTML = '<div class="notice-banner warn" role="alert">'
          + '<div><strong>保存状态未确认（模拟网络波动或版本冲突 409）：</strong>你当前选好的 ' + curAns + ' / ' + topic.practices.length + ' 题答案已完整保留在本页，不会清空或覆盖。请核对状态或重试提交。</div>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
          + '  <button type="button" class="btn btn-sm btn-primary" id="btn-retry-pack-submit">重试提交</button>'
          + '  <button type="button" class="btn btn-sm" id="btn-dismiss-pack-fail">关闭提示</button>'
          + '</div></div>';
        $('#btn-dismiss-pack-fail').onclick = function () { box.innerHTML = ''; };
        $('#btn-retry-pack-submit').onclick = function () {
          box.innerHTML = '';
          if ($('#btn-submit-practice')) $('#btn-submit-practice').click();
        };
      };
    }
    if ($('#btn-submit-practice')) {
      $('#btn-submit-practice').onclick = function () {
        if (!topic.practices.every(function (p) { return typeof ps.practiceAnswers[p.id] === 'number'; })) { showToast('请先完成本组全部练习题'); return; }
        ps.practiceSubmitted[topic.id] = true; persist(); renderMasteryPack($('#stage-container')); showToast('靶向练习已提交并核对解析');
      };
    }
    if ($('#btn-redo-practice')) {
      $('#btn-redo-practice').onclick = function () {
        ps.practiceSubmitted[topic.id] = false;
        topic.practices.forEach(function (p) { delete ps.practiceAnswers[p.id]; });
        persist(); renderMasteryPack($('#stage-container'));
      };
    }
    if ($('#btn-go-retest')) $('#btn-go-retest').onclick = function () { setRoute('retest'); };
  }

  /* ==========================================================================
     STUDENT STEP 3: RETEST & GROWTH ARCHIVE (Strict Real-Only Comparison)
     ========================================================================== */
  function renderRetestAndArchive(container) {
    var rs = state.retestState;
    var rqs = Mock.RETEST_QUESTIONS;
    var hasBaseline = !!state.screeningReport;
    var baselineRate = hasBaseline ? state.screeningReport.rateAll : null;
    var compCheck = Service.checkRetestComparability(state.screeningReport, rqs);

    container.innerHTML = ''
      + printHeaderHtml('个人复测与成长档案', '计算策略：严格依据实际记录，无复测或口径不同时不伪造进步图', '权限边界：仅限当前学生本人、关联教师与绑定家长查看成长摘要', 'growth', '前端本地真实作答记录 + 底部折叠 Mock 格式示例')
      + authScopeStrip('仅限当前学生与关联教师查看题目详情；成长档案区分在线测评 evidence / 人工阅卷 paperEvidence / 独立作业 homeworkEvidence 三套独立口径', 'POST /api/v1/attempts (phase:retest), GET /api/v1/students/{id}/growth', '不同 scope.mode（selected_topics / manual_paper_rows / subject_examples）计数不直接折算为全局提分率', 'growth')
      + '<div class="page-head">'
      + '  <div>'
      + '    <div class="page-kicker">Step 3 / 3 · 复测与成长档案</div>'
      + '    <h1 class="page-title">薄弱项复测验收 &amp; 成长档案</h1>'
      + '    <p class="page-desc">进步展示严格依据你的实际筛查与复测记录；未完成复测或筛查与复测范围不一致时，绝不编造提分曲线。</p>'
      + '  </div>'
      + '  <div class="page-actions">'
      + '    <button type="button" class="btn btn-sm" id="btn-print-archive">🖨 打印 / 导出 PDF 档案</button>'
      + '  </div>'
      + '</div>'
      + '<div class="card no-print">'
      + '  <div class="card-head"><div><h2 class="card-title">① 通关后快速复测（数学 + 英语）</h2><p class="card-sub">'
      + (hasBaseline
        ? (compCheck.comparable
          ? ('将与你刚才的初筛得分率（' + baselineRate + '%）做同口径真实前后对比。')
          : ('已记录初筛得分率（' + baselineRate + '%），但' + esc(compCheck.notice)))
        : esc(compCheck.notice))
      + '</p></div>' + realBadge('前端真实算分') + '</div>'
      + (hasBaseline && !compCheck.comparable
        ? '<div class="notice-banner warn" role="status" style="margin-bottom:12px;"><div><strong>对比口径提醒（' + esc(compCheck.reason) + '）：</strong>' + esc(compCheck.notice) + '</div></div>'
        : '')
      + rqs.map(function (q, idx) {
        var chosen = rs.answers[q.id];
        return '<div class="question-block">'
          + '<div style="display:flex;gap:6px;align-items:center;margin-bottom:6px;"><strong>复测 ' + (idx + 1) + '</strong>' + subjectBadge(q.subject) + '<span class="badge">' + esc(q.kp) + '</span></div>'
          + '<div>' + mhtml(q.stem) + '</div>'
          + '<div role="radiogroup" aria-label="复测 ' + (idx + 1) + ' 选项">'
          + q.options.map(function (opt, oi) {
            var cls = '';
            if (rs.submitted) {
              if (oi === q.answer) cls = ' correct';
              else if (oi === chosen) cls = ' wrong';
            } else if (oi === chosen) cls = ' selected';
            return '<button type="button" class="quiz-option' + cls + '" data-rq="' + q.id + '" data-oi="' + oi + '" role="radio" aria-checked="' + (chosen === oi) + '" ' + (rs.submitted ? 'disabled' : '') + '>'
              + '<span class="quiz-key">' + String.fromCharCode(65 + oi) + '</span><span>' + mhtml(opt.replace(/^[A-D]\.\s*/, '')) + '</span></button>';
          }).join('')
          + '</div>'
          + (rs.submitted ? '<div style="margin-top:8px;font-size:13px;color:var(--ink-secondary);"><strong>解析：</strong>' + mhtml(q.explain) + '</div>' : '')
          + '</div>';
      }).join('')
      + '  <div style="display:flex;flex-wrap:wrap;gap:10px;margin-top:14px;">'
      + (!rs.submitted
        ? '<button type="button" class="btn btn-primary" id="btn-submit-retest">提交复测并生成真实档案</button>'
        : '<div class="notice-banner info" style="width:100%;margin-bottom:0;"><div><strong>复测结果（真实计算）：</strong>正确 ' + rs.result.correct + ' / ' + rs.result.total + ' 题（得分率 <strong>' + rs.result.rate + '%</strong>）'
          + (rs.result.delta != null
            ? ('，较初筛变化 <strong class="tabular">' + (rs.result.delta >= 0 ? '+' + rs.result.delta : rs.result.delta) + '%</strong>')
            : ('（' + esc(rs.result.compareNotice || compCheck.notice) + '）'))
          + '。</div><button type="button" class="btn btn-sm" id="btn-redo-retest">再测一次</button></div>')
      + '  </div>'
      + '</div>'
      + renderArchiveSectionHtml();

    $('#btn-print-archive').onclick = function () { triggerPrint('个人复测与成长档案'); };

    container.querySelectorAll('[data-rq]').forEach(function (btn) {
      btn.onclick = function () { rs.answers[btn.getAttribute('data-rq')] = Number(btn.getAttribute('data-oi')); persist(); renderRetestAndArchive(container); };
    });

    if ($('#btn-submit-retest')) {
      $('#btn-submit-retest').onclick = function () {
        if (!rqs.every(function (q) { return typeof rs.answers[q.id] === 'number'; })) { showToast('请先完成 4 道复测题'); return; }
        var correct = rqs.filter(function (q) { return rs.answers[q.id] === q.answer; }).length;
        var rate = Math.round((correct / rqs.length) * 100);
        var latestComp = Service.checkRetestComparability(state.screeningReport, rqs);
        var delta = latestComp.comparable ? (rate - baselineRate) : null;
        rs.submitted = true;
        rs.result = {
          correct: correct,
          total: rqs.length,
          rate: rate,
          delta: delta,
          comparable: latestComp.comparable,
          compareReason: latestComp.reason,
          compareNotice: latestComp.notice
        };
        state.localArchiveRecords.unshift({
          id: 'rec_rt_' + Date.now(),
          _isMock: false,
          kind: 'retest',
          rate: rate,
          date: new Date().toLocaleString('zh-CN', { hour12: false }),
          channel: '通关复测 · 真实计算',
          subject: 'math+english',
          title: '今日通关包复测完成（得分率 ' + rate + '%）',
          summary: '正确 ' + correct + '/' + rqs.length + ' 题'
            + (delta != null ? ('，较初筛变化 ' + (delta >= 0 ? '+' + delta : delta) + '%。') : ('（口径限制：' + latestComp.reason + '，不直接折算变化值）。')),
          teacher: '前端本地引擎记录'
        });
        persist();
        renderNavs();
        renderRetestAndArchive(container);
        showToast('复测已提交并写入真实成长档案');
      };
    }

    if ($('#btn-redo-retest')) {
      $('#btn-redo-retest').onclick = function () { rs.submitted = false; rs.answers = {}; rs.result = null; persist(); renderRetestAndArchive(container); };
    }

    drawRealComparisonChart('chart-student-trend');
  }

  function renderArchiveSectionHtml() {
    var hasRetest = !!state.retestState.submitted;
    var hasScreening = !!state.screeningReport;
    var compCheck = Service.checkRetestComparability(state.screeningReport, Mock.RETEST_QUESTIONS);
    var realRecords = state.localArchiveRecords;
    var mockSamples = Mock.MOCK_ARCHIVE_HISTORY.timeline;

    var chartAreaHtml = '';
    if (!hasRetest) {
      chartAreaHtml = '<div class="state-panel" style="margin-bottom:16px;padding:24px 16px;">'
        + '  <p style="margin:0 0 6px;font-weight:750;">暂无复测对比数据</p>'
        + '  <p style="margin:0;font-size:13px;color:var(--ink-muted);">'
        + (hasScreening ? ('当前仅记录了初筛得分率 ' + state.screeningReport.rateAll + '%，完成上方 4 题复测后即可查看实际记录。') : '尚未有真实筛查与复测记录，不展示任何虚构或示例提分图。')
        + '  </p>'
        + '</div>';
    } else if (!compCheck.comparable) {
      chartAreaHtml = '<div class="state-panel" style="margin-bottom:16px;padding:20px 16px;border-style:solid;background:var(--warn-soft);">'
        + '  <p style="margin:0 0 8px;font-weight:750;color:var(--warn);">当前初筛与复测口径不可直接对比（' + esc(compCheck.reason) + '）</p>'
        + '  <p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">' + esc(compCheck.notice) + '</p>'
        + '  <div class="grid-3">'
        + '    <div class="kpi-tile"><div class="kpi-label">初筛记录</div><div class="kpi-value tabular">' + (hasScreening ? state.screeningReport.rateAll + '%' : '暂无') + '</div></div>'
        + '    <div class="kpi-tile"><div class="kpi-label">复测实测得分</div><div class="kpi-value tabular" style="color:var(--brand-primary);">' + state.retestState.result.rate + '%</div></div>'
        + '    <div class="kpi-tile"><div class="kpi-label">对比差值</div><div class="kpi-value" style="font-size:16px;color:var(--ink-muted);">不予折算</div></div>'
        + '  </div>'
        + '</div>';
    } else {
      chartAreaHtml = '<div class="chart-wrap" style="margin-bottom:18px;"><canvas id="chart-student-trend" height="230"></canvas></div>';
    }

    return ''
      + '<div class="card">'
      + '  <div class="card-head"><div><h2 class="card-title">② 学习前后对比与成长档案</h2><p class="card-sub">'
      + (hasRetest
        ? (compCheck.comparable ? '下方图表严格基于你的同口径真实初筛与复测记录绘制。' : '已分别记录初筛与复测真实得分，因范围/题型口径不一致，暂不绘制对比柱状图。')
        : '严格遵守「无复测数据时不画示例上升图」：完成至少 1 次复测后将按实际口径生成记录。')
      + '</p></div>' + (hasRetest ? (compCheck.comparable ? realBadge('真实前后对比') : '<span class="badge badge-warn">口径不直接相减</span>') : '<span class="badge">暂无复测数据</span>') + '</div>'
      + chartAreaHtml
      + '  <h3 style="margin:0 0 10px;font-size:14.5px;">实际学习记录（' + realRecords.length + ' 条）</h3>'
      + (realRecords.length === 0
        ? '<p style="font-size:13px;color:var(--ink-muted);margin:0 0 16px;">暂无真实本地记录（完成筛查或复测后自动写入此处）。</p>'
        : '<div class="timeline" style="margin-bottom:16px;">' + realRecords.map(function (item) {
          return '<div class="timeline-item"><div class="timeline-dot" aria-hidden="true"></div>'
            + '<div style="padding-bottom:10px;border-bottom:1px solid var(--border-hairline);">'
            + '  <div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px;"><strong>' + esc(item.title) + '</strong>' + realBadge('本次真实记录') + '<span class="badge">' + esc(item.channel) + '</span><span style="font-size:12px;color:var(--ink-muted);margin-left:auto;">' + esc(item.date) + '</span></div>'
            + '  <p style="margin:0;font-size:13px;color:var(--ink-secondary);">' + esc(item.summary) + '（' + esc(item.teacher) + '）</p>'
            + '</div></div>';
        }).join('') + '</div>')
      + '  <details><summary style="cursor:pointer;font-size:12.5px;color:var(--ink-muted);font-weight:650;">展开查看：线下课堂反馈记录格式示例（Mock 数据，非真实成绩）</summary>'
      + '  <div class="timeline" style="margin-top:10px;">'
      + mockSamples.map(function (item) {
        return '<div class="timeline-item"><div class="timeline-dot" style="background:var(--mock-ink);" aria-hidden="true"></div>'
          + '<div><div style="display:flex;flex-wrap:wrap;gap:6px;align-items:center;margin-bottom:4px;"><strong>' + esc(item.title) + '</strong>' + mockBadge('Mock 格式示例') + '<span style="font-size:12px;color:var(--ink-muted);margin-left:auto;">' + esc(item.date) + '</span></div>'
          + '<p style="margin:0;font-size:13px;color:var(--ink-secondary);">' + esc(item.summary) + '</p></div></div>';
      }).join('')
      + '  </div></details>'
      + '</div>';
  }

  function drawRealComparisonChart(canvasId) {
    var canvas = $('#' + canvasId);
    var compCheck = Service.checkRetestComparability(state.screeningReport, Mock.RETEST_QUESTIONS);
    if (!canvas || typeof Chart === 'undefined' || !state.retestState.submitted || !compCheck.comparable) return;
    var textColor = state.theme === 'dark' ? '#cbd5e1' : '#475569';
    var gridColor = state.theme === 'dark' ? '#1e293b' : '#e2e8f0';

    var labels = [];
    var values = [];
    var colors = [];
    if (state.screeningReport) {
      labels.push('学习前 · 初筛得分率');
      values.push(state.screeningReport.rateAll);
      colors.push('#64748b');
    }
    labels.push('学习后 · 复测得分率');
    values.push(state.retestState.result.rate);
    colors.push('#1d63eb');

    if (charts[canvasId]) charts[canvasId].destroy();
    charts[canvasId] = new Chart(canvas, {
      type: 'bar',
      data: {
        labels: labels,
        datasets: [{
          label: '实际得分率 (%)',
          data: values,
          backgroundColor: colors,
          borderRadius: 8,
          barPercentage: 0.45
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { min: 0, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
          x: { ticks: { color: textColor }, grid: { display: false } }
        }
      }
    });
  }

  /* ==========================================================================
     TEACHER WORKSPACE (Offline Coaching 3-Step Loop + Print/PDF)
     ========================================================================== */
  function renderTeacherView(container) {
    var td = Mock.MOCK_TEACHER_DATA;
    var route = state.route;

    if (route === 't_reviews') {
      container.innerHTML = ''
        + printHeaderHtml('教师工作台 · 试卷识图人工复核清单', '队列来源：Mock 演示队列 ｜ 门禁规则：人工确认后放行报告', '权限边界：仅限关联授课教师查看与审核（含低置信度复核明细，家长不可访问）', 'review-queue / content / ocr-run / paper', 'Mock 演示审核队列（不替代真实服务器入库）')
        + authScopeStrip('仅限关联授课教师（含原图与 OCR 核对权、内容审核权；不可代学生伪造 student_self 作答）', 'GET /api/v1/content/review-queue, POST /api/v1/content/{id}/review, GET /api/v1/ocr-runs/{id}, PATCH /api/v1/ocr-runs/{id}/review, POST /api/v1/papers, PATCH /api/v1/papers/{id}', '未开启本机 Tesseract 时 OCR 返回 503 OCR_UNAVAILABLE；scored_paper 与 ability_observation (0–3档) 独立统计', 'review-queue / content / ocr-run / paper')
        + '<div class="page-head"><div><div class="page-kicker">教师工作台 · 人工复核门禁</div><h1 class="page-title">拍照试卷识图人工复核队列</h1><p class="page-desc">低置信度题干与未标明分值题目必须经老师确认后才能放行正式报告。</p></div><div class="page-actions">' + mockBadge('队列为 Mock 演示数据') + '<button type="button" class="btn btn-sm" id="btn-print-t-reviews">🖨 打印 / 导出复核清单 PDF</button></div></div>'
        + '<div class="card">'
        + reviewQueueState.map(function (item, idx) {
          var done = item.status === '已复核通过';
          return '<div class="review-row ' + (done ? 'verified' : 'needs-attention') + '">'
            + '<div style="display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;">'
            + '  <div style="display:flex;gap:8px;align-items:center;"><strong>' + esc(item.studentName) + ' · ' + esc(item.examTitle) + '</strong>' + subjectBadge(item.subject) + '<span class="badge ' + (done ? 'badge-ok' : 'badge-warn') + '">' + esc(item.status) + '</span></div>'
            + '  <span style="font-size:12px;color:var(--ink-muted);">上传于 ' + esc(item.uploadedAt) + '</span>'
            + '</div>'
            + '<p style="margin:8px 0;font-size:13.5px;color:var(--ink-secondary);">共 ' + item.totalQuestions + ' 题，其中 <strong>' + item.flaggedCount + ' 题</strong>需教师人工确认：' + esc(item.note) + '</p>'
            + '<div style="display:flex;flex-wrap:wrap;gap:8px;">'
            + (!done ? '<button type="button" class="btn btn-primary btn-sm t-approve" data-idx="' + idx + '">标记复核通过并放行报告</button>' : '')
            + '<button type="button" class="btn btn-sm t-inspect-inline" data-idx="' + idx + '">展开教师复核详情（不跳离教师端）</button>'
            + '</div></div>';
        }).join('')
        + '</div>'
        + '<div id="teacher-inline-paper-box"></div>';

      $('#btn-print-t-reviews').onclick = function () { triggerPrint('教师工作台 - 试卷人工复核队列'); };
      container.querySelectorAll('.t-approve').forEach(function (b) {
        b.onclick = function () { reviewQueueState[Number(b.getAttribute('data-idx'))].status = '已复核通过'; renderNavs(); renderTeacherView(container); showToast('已标记复核通过（前端演示状态）'); };
      });
      container.querySelectorAll('.t-inspect-inline').forEach(function (b) {
        b.onclick = function () {
          var item = reviewQueueState[Number(b.getAttribute('data-idx'))];
          var box = $('#teacher-inline-paper-box');
          if (!box) return;
          var kind = item.subject === 'english' ? 'english' : 'math';
          var demoRows = Mock.MOCK_PAPER_OCR[kind].questions;
          var demoImg = NS.SamplePaperGen.createPaperImage(kind);
          box.innerHTML = '<div class="card" style="margin-top:16px;">'
            + '<div class="card-head"><div><h2 class="card-title">教师内嵌试卷核对视图 · ' + esc(item.studentName + ' · ' + item.examTitle) + '</h2><p class="card-sub">严格保持在教师工作台内完成人工审核，不混入学生端界面。</p></div>' + mockBadge('Mock 样本详情') + '</div>'
            + '<div class="split-layout">'
            + '  <div><div class="photo-preview-box"><img src="' + demoImg + '" alt="教师核对试卷原图预览"></div></div>'
            + '  <div>'
            + demoRows.map(function (r) {
              return '<div class="review-row ' + (r.needsReview ? 'needs-attention' : '') + '">'
                + '<div style="display:flex;justify-content:space-between;gap:8px;margin-bottom:4px;"><strong>第 ' + esc(r.no) + ' 题 · ' + esc(r.kp) + '</strong><span class="badge">' + esc(r.diff) + ' · ' + (r.maxScore ? r.maxScore + '分' : '满分待标') + '</span></div>'
                + '<div style="font-size:13px;color:var(--ink-secondary);">' + mhtml(r.stem) + '</div>'
                + '</div>';
            }).join('')
            + '  </div>'
            + '</div>'
            + '</div>';
          box.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        };
      });
      return;
    }

    if (route === 't_dispatch') {
      container.innerHTML = ''
        + printHeaderHtml('线下辅导教学方案与课堂练习反馈单', '教师工作台 · 支持导出 PDF 供面授课堂使用', '权限边界：教学方案归属教师与学生，家长仅看获准发布的课后反馈摘要', 'pack / homework', '教师本地录入方案与反馈单（学员名单为 Mock）')
        + authScopeStrip('仅限关联负责教师（学习包调整用 PATCH /packs/{id}；独立作业用 POST /homeworks + publish + grade）', 'PATCH /api/v1/packs/{id}, GET /api/v1/homework-catalog, POST /api/v1/homeworks, POST /api/v1/homeworks/{id}/grade', '独立「线下排课时段/课堂现场观察排期表」在 OpenAPI 1.5 中暂无独立接口，当前通过 pack.teacherNote 与作业 familySummary 承载', 'pack / homework')
        + '<div class="page-head">'
        + '  <div><div class="page-kicker">教师工作台 · ② 调方案与课堂练 + ③ 课后反馈</div><h1 class="page-title">教学方案调整、课堂练习与课后反馈</h1><p class="page-desc">针对学生筛查薄弱点，调整面授讲解顺序、布置课堂练习并保存课后反馈，支持直接导出 PDF 打印。</p></div>'
        + '  <div class="page-actions">' + mockBadge('学员为 Mock 演示') + '<button type="button" class="btn btn-sm" id="btn-print-teacher">🖨 打印 / 导出 PDF 讲义与反馈单</button></div>'
        + '</div>'
        + '<div class="grid-2">'
        + '  <div class="card no-print">'
        + '    <h2 class="card-title" style="margin-bottom:12px;">调整教学方案 &amp; 安排课堂练习</h2>'
        + '    <div class="form-grid">'
        + '      <div class="field"><label for="td-stu">选择辅导学生</label><select class="select" id="td-stu">' + td.students.map(function (s) { return '<option value="' + esc(s.name) + '">' + esc(s.name + ' (' + s.grade + ' · ' + s.weakKps[0] + ')') + '</option>'; }).join('') + '</select></div>'
        + '      <div class="field"><label for="td-mode">授课与练习方式</label><select class="select" id="td-mode"><option value="线下课堂面授讲义 + 当堂过关练">线下课堂面授讲义 + 当堂过关练</option><option value="线上今日通关包（课前预习）">线上今日通关包（课前预习）</option></select></div>'
        + '      <div class="field full"><label for="td-topic">针对薄弱点调整专题</label><select class="select" id="td-topic"><option value="数学 · 二次根式定义域与完全平方防错（含当堂3题过关）">数学 · 二次根式定义域与完全平方防错（含当堂3题过关）</option><option value="数学 · 全等三角形辅助线倍长中线（口述+规范书写）">数学 · 全等三角形辅助线倍长中线（口述+规范书写）</option><option value="英语 · if条件与宾语从句辨析（长难句口译+改错）">英语 · if条件与宾语从句辨析（长难句口译+改错）</option></select></div>'
        + '      <div class="field full"><label for="td-note">课后反馈与家长配合建议</label><textarea class="textarea" id="td-note" placeholder="记录学生课堂暴露的真实卡点、下节课前需巩固的记背卡，以及线下复测安排。"></textarea></div>'
        + '    </div>'
        + '    <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:12px;">'
        + '      <button type="button" class="btn btn-primary" id="btn-td-send">保存教学方案与课后反馈</button>'
        + '      <button type="button" class="btn btn-sm" id="btn-sim-td-save-fail">模拟保存失败 (409 revision 冲突)</button>'
        + '    </div>'
        + '    <div id="td-save-fail-box" style="margin-top:12px;"></div>'
        + '  </div>'
        + '  <div class="card">'
        + '    <div class="card-head"><h2 class="card-title">已保存的课堂方案与课后反馈单</h2>' + realBadge('本地保存 · 可打印') + '</div>'
        + (state.teacherDispatches.length === 0
          ? '<div class="state-panel"><p style="margin:0;color:var(--ink-muted);">暂无已保存的方案与反馈，可在左侧填写并保存（保存后可直接导出 PDF 讲义）。</p></div>'
          : state.teacherDispatches.map(function (d) {
            return '<div style="padding:12px 0;border-bottom:1px solid var(--border-hairline);">'
              + '<div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap;"><strong>' + esc(d.student + ' · ' + d.topic) + '</strong><span class="badge badge-offline">' + esc(d.mode) + '</span></div>'
              + '<p style="margin:6px 0 0;font-size:13px;color:var(--ink-secondary);"><strong>课后反馈：</strong>' + esc(d.note || '按标准讲义执行当堂练习') + '</p>'
              + '<div style="font-size:11.5px;color:var(--ink-muted);margin-top:4px;">记录时间：' + esc(d.time) + '</div>'
              + '</div>';
          }).join(''))
        + '  </div>'
        + '</div>';

      $('#btn-print-teacher').onclick = function () { triggerPrint('教师教学方案与课后反馈单'); };
      $('#btn-sim-td-save-fail').onclick = function () {
        var box = $('#td-save-fail-box');
        if (!box) return;
        box.innerHTML = '<div class="notice-banner warn" role="alert">'
          + '<div><strong>写入失败：检测到并发版本冲突（409 revision）或保存回执丢失</strong><br>当前正在编辑的方案草稿（<strong>' + esc($('#td-stu').value) + '</strong> · ' + esc($('#td-topic').value) + '）已完整保留在上方表单中，绝不丢弃或直接覆盖。请先 <code>GET</code> 最新版本号核对 <code>revision</code> 后再提交。</div>'
          + '<div style="display:flex;gap:8px;flex-wrap:wrap;">'
          + '  <button type="button" class="btn btn-sm btn-primary" id="btn-td-retry-save">先核对并重试保存</button>'
          + '  <button type="button" class="btn btn-sm" id="btn-td-dismiss-fail">关闭提示</button>'
          + '</div></div>';
        $('#btn-td-dismiss-fail').onclick = function () { box.innerHTML = ''; };
        $('#btn-td-retry-save').onclick = function () {
          box.innerHTML = '';
          if ($('#btn-td-send')) $('#btn-td-send').click();
        };
      };
      $('#btn-td-send').onclick = function () {
        state.teacherDispatches.unshift({
          student: $('#td-stu').value,
          mode: $('#td-mode').value,
          topic: $('#td-topic').value,
          note: $('#td-note').value.trim(),
          time: new Date().toLocaleString('zh-CN', { hour12: false })
        });
        persist();
        renderTeacherView(container);
        showToast('已保存方案与课后反馈（可点击右上角导出 PDF）');
      };
      return;
    }

    container.innerHTML = ''
      + printHeaderHtml('教师工作台 · 班级薄弱点与辅导安排', 'Mock 教学班数据预览', '权限边界：仅限授权教师查看本人所带班级或已绑定学生统计', 'teacher-roster', 'Mock 教学班数据预览')
      + authScopeStrip('仅限当前机构已绑定师生（GET /students 只返回授权绑定学生）', 'GET /api/v1/students, GET /api/v1/students/{id}/growth, GET /api/v1/papers', '机构级跨学生班级聚合统计（classWeakDistribution）与线下排课时段目前为 Mock 占位，OpenAPI 1.5 尚未提供聚合接口', 'teacher-roster')
      + '<div class="page-head">'
      + '  <div><div class="page-kicker">教师工作台 · 线下辅导三步闭环</div><h1 class="page-title">查看学生薄弱点，安排针对性辅导与反馈</h1><p class="page-desc">' + esc(td._mockNotice) + '</p></div>'
      + '  <div class="page-actions">' + mockBadge('Mock 教学班数据') + '<button type="button" class="btn btn-sm" id="btn-print-t-overview">🖨 打印 / 导出 PDF</button></div>'
      + '</div>'
      + '<div class="grid-3" style="margin-bottom:16px;">'
      + '  <div class="kpi-tile"><div class="kpi-label">待人工复核试卷' + mockBadge('Mock') + '</div><div class="kpi-value tabular">' + reviewQueueState.filter(function (x) { return x.status === '待复核'; }).length + '</div><div class="kpi-foot">低置信度题干待教师确认</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">重点关注学员' + mockBadge('Mock') + '</div><div class="kpi-value tabular" style="color:var(--warn);">2 人</div><div class="kpi-foot">建议周末线下小班优先过关</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">已保存方案/反馈' + realBadge('本地') + '</div><div class="kpi-value tabular" style="color:var(--brand-primary);">' + state.teacherDispatches.length + '</div><div class="kpi-foot">可导出 PDF 课堂使用</div></div>'
      + '</div>'
      + '<div class="grid-2">'
      + '  <div class="card"><div class="card-head"><h2 class="card-title">班级高频薄弱知识点分布</h2>' + mockBadge('Mock 统计') + '</div><div class="chart-wrap"><canvas id="chart-teacher-weak" height="250"></canvas></div></div>'
      + '  <div class="card"><div class="card-head"><h2 class="card-title">教学班切换与课堂方案调整</h2>' + mockBadge('Mock') + '</div>'
      + '    <div class="chip-group" style="margin-bottom:12px;">'
      + td.classes.map(function (c, ci) { return '<button type="button" class="chip-btn ' + (selectedTeacherClass === ci ? 'active' : '') + '" data-tcls="' + ci + '">' + esc(c) + '</button>'; }).join('')
      + '    </div>'
      + '    <p style="font-size:13.5px;color:var(--ink-secondary);margin:0 0 12px;">当前班级线下辅导方案：前 15 分钟统一过关「二次根式定义域与完全平方公式」，后 30 分钟按学生薄弱点分层安排课堂练习并记录课后反馈。</p>'
      + '    <button type="button" class="btn btn-primary btn-sm" id="btn-t-go-dispatch">去调整方案与写反馈 →</button>'
      + '  </div>'
      + '</div>'
      + '<div class="card" style="margin-top:16px;">'
      + '  <div class="card-head"><h2 class="card-title">学员薄弱点与线下排课一览</h2>' + mockBadge('Mock 学员名单') + '</div>'
      + '  <div class="table-scroll"><table class="data-table"><thead><tr><th>学生</th><th>场景</th><th>数学最近</th><th>英语最近</th><th>高频薄弱点</th><th>状态</th><th>线下时段</th></tr></thead><tbody>'
      + td.students.map(function (s) {
        return '<tr><td><strong>' + esc(s.name) + '</strong><br><span style="font-size:11.5px;color:var(--ink-muted);">' + esc(s.grade) + '</span></td>'
          + '<td><span class="badge">' + esc(s.mode) + '</span></td>'
          + '<td class="tabular"><strong>' + s.mathRate + '%</strong></td>'
          + '<td class="tabular"><strong>' + s.englishRate + '%</strong></td>'
          + '<td>' + s.weakKps.map(function (k) { return '<span class="badge" style="margin:2px;">' + esc(k) + '</span>'; }).join('') + '</td>'
          + '<td>' + esc(s.packStatus) + '</td>'
          + '<td><span class="badge badge-offline">' + esc(s.offlineSlot) + '</span></td></tr>';
      }).join('')
      + '  </tbody></table></div>'
      + '</div>';

    $('#btn-print-t-overview').onclick = function () { triggerPrint('教师工作台 - 班级薄弱点总览'); };
    container.querySelectorAll('[data-tcls]').forEach(function (b) {
      b.onclick = function () { selectedTeacherClass = Number(b.getAttribute('data-tcls')); renderTeacherView(container); };
    });
    $('#btn-t-go-dispatch').onclick = function () { setRoute('t_dispatch'); };

    var canvas = $('#chart-teacher-weak');
    if (canvas && typeof Chart !== 'undefined') {
      var textColor = state.theme === 'dark' ? '#cbd5e1' : '#475569';
      var gridColor = state.theme === 'dark' ? '#1e293b' : '#e2e8f0';
      if (charts.teacherWeak) charts.teacherWeak.destroy();
      charts.teacherWeak = new Chart(canvas, {
        type: 'bar',
        data: {
          labels: td.classWeakDistribution.map(function (x) { return x.label; }),
          datasets: [{
            label: '班级平均掌握率 (%)',
            data: td.classWeakDistribution.map(function (x) { return x.rate; }),
            backgroundColor: td.classWeakDistribution.map(function (x) { return x.rate < 60 ? '#dc2626' : '#d97706'; }),
            borderRadius: 6
          }]
        },
        options: {
          indexAxis: 'y',
          responsive: true,
          maintainAspectRatio: false,
          plugins: { legend: { display: false } },
          scales: {
            x: { min: 0, max: 100, ticks: { color: textColor }, grid: { color: gridColor } },
            y: { ticks: { color: textColor }, grid: { display: false } }
          }
        }
      });
    }
  }

  /* ==========================================================================
     PARENT GROWTH ARCHIVE (Real-Only Progress + PDF/Print)
     ========================================================================== */
  function renderParentView(container) {
    var hist = Mock.MOCK_ARCHIVE_HISTORY;
    var packComp = Service.calcPackCompletion(state.packState);
    var latestRetest = state.retestState.result;
    var hasRetest = !!state.retestState.submitted;
    var hasScreening = !!state.screeningReport;
    var compCheck = Service.checkRetestComparability(state.screeningReport, Mock.RETEST_QUESTIONS);

    if (state.route === 'p_records') {
      container.innerHTML = ''
        + printHeaderHtml('家长成长档案 · 线上线下学习记录单', '严格区分本地真实记录与 Mock 格式示例', '权限边界：仅限绑定家长查看成长记录与教师反馈摘要（不含原图或他人信息）', 'growth / paper-summaries / homework-summaries', '前端本地真实作答记录 + 底部折叠 Mock 格式示例')
        + authScopeStrip('仅限绑定家长查看摘要（严格隔离试卷原图、OCR 原文、题目与作答正文及教师未批准草稿）', 'GET /api/v1/students/{id}/growth, GET /api/v1/students/{id}/paper-summaries, GET /api/v1/students/{id}/homework-summaries', '', 'growth / paper-summaries / homework-summaries')
        + '<div class="page-head"><div><div class="page-kicker">家长成长档案</div><h1 class="page-title">线上学习与线下辅导记录单</h1><p class="page-desc">清晰区分「学生真实完成记录」与「Mock 格式示例」，支持直接导出 PDF 保存。</p></div>'
        + '<div class="page-actions"><button type="button" class="btn btn-sm" id="btn-print-p-rec">🖨 打印 / 导出 PDF</button></div></div>'
        + renderArchiveSectionHtml();
      $('#btn-print-p-rec').onclick = function () { triggerPrint('家长成长档案记录单'); };
      drawRealComparisonChart('chart-student-trend');
      return;
    }

    var parentChartBlock = '';
    if (!hasRetest) {
      parentChartBlock = '<div class="state-panel" style="padding:30px 14px;"><p style="margin:0 0 6px;font-weight:750;">暂无复测对比数据</p><p style="margin:0;font-size:13px;color:var(--ink-muted);">本平台不生成虚假或示例提分图；请孩子完成筛查与今日通关包后的复测，系统会自动展示真实前后对比。</p></div>';
    } else if (!compCheck.comparable) {
      parentChartBlock = '<div class="state-panel" style="padding:20px 14px;border-style:solid;background:var(--warn-soft);">'
        + '<p style="margin:0 0 6px;font-weight:750;color:var(--warn);">初筛与复测口径不可直接对比（' + esc(compCheck.reason) + '）</p>'
        + '<p style="margin:0 0 12px;font-size:13px;color:var(--ink-secondary);">' + esc(compCheck.notice) + '</p>'
        + '<div class="grid-2">'
        + '  <div class="kpi-tile"><div class="kpi-label">初筛实际得分</div><div class="kpi-value tabular">' + (hasScreening ? state.screeningReport.rateAll + '%' : '暂无') + '</div></div>'
        + '  <div class="kpi-tile"><div class="kpi-label">复测实际得分</div><div class="kpi-value tabular" style="color:var(--brand-primary);">' + latestRetest.rate + '%</div></div>'
        + '</div></div>';
    } else {
      parentChartBlock = '<div class="chart-wrap"><canvas id="chart-parent-trend" height="250"></canvas></div>';
    }

    container.innerHTML = ''
      + printHeaderHtml(hist.studentProfile.name + ' 成长档案周报', '无复测或口径不同时不伪造提分曲线', '权限边界：仅限绑定家长查看本人孩子成长周报（不含试卷原图及未审核草稿）', 'growth / paper-summaries / homework-summaries', '前端本地真实作答记录 + Mock 摘要示例（不虚构提升率）')
      + authScopeStrip('仅限绑定家长只读消费摘要接口（404 隔离未授权原图、题目作答及未批改作业分）', 'GET /api/v1/students, GET /api/v1/students/{id}/growth, GET /api/v1/students/{id}/paper-summaries, GET /api/v1/students/{id}/homework-summaries', '家长视角仅看已确认摘要；点击下方越权演示可验证 403/404 拦截与禁止打印', 'growth / paper-summaries / homework-summaries')
      + '<div class="page-head">'
      + '  <div><div class="page-kicker">家长成长档案 · 真实记录优先</div><h1 class="page-title">' + esc(hist.studentProfile.name) + ' 学习与辅导档案</h1><p class="page-desc">' + esc(hist.studentProfile.grade + ' · ' + hist.studentProfile.school + ' · ' + hist.studentProfile.track) + '</p></div>'
      + '  <div class="page-actions">' + realBadge('同步真实前端记录') + '<button type="button" class="btn btn-sm" id="btn-print-parent">🖨 打印 / 导出 PDF 周报</button></div>'
      + '</div>'
      + '<div class="grid-3" style="margin-bottom:16px;">'
      + '  <div class="kpi-tile"><div class="kpi-label">① 能力筛查得分率' + (hasScreening ? realBadge('真实记录') : '<span class="badge">暂无</span>') + '</div><div class="kpi-value tabular">' + (hasScreening ? state.screeningReport.rateAll + '%' : '暂无数据') + '</div><div class="kpi-foot">' + (hasScreening ? ('待强化 ' + state.screeningReport.weakKps.length + ' 个知识点') : '孩子尚未完成筛查') + '</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">② 今日通关包进度' + realBadge('实时') + '</div><div class="kpi-value tabular" style="color:var(--brand-primary);">' + packComp.overallPct + '%</div><div class="kpi-foot">记背卡已掌握 ' + packComp.cardMastered + '/' + packComp.cardTotal + ' 张</div></div>'
      + '  <div class="kpi-tile"><div class="kpi-label">③ 复测验收结果' + (hasRetest ? (compCheck.comparable ? realBadge('真实对比') : '<span class="badge badge-warn">口径不同</span>') : '<span class="badge">暂无</span>') + '</div><div class="kpi-value tabular" style="color:' + (hasRetest ? 'var(--ok)' : 'var(--ink-muted)') + ';">' + (hasRetest ? latestRetest.rate + '%' : '暂无数据') + '</div><div class="kpi-foot">' + (hasRetest ? (compCheck.comparable && latestRetest.delta != null ? ('较初筛变化 ' + (latestRetest.delta >= 0 ? '+' + latestRetest.delta : latestRetest.delta) + '%') : ('已测得分率（' + compCheck.reason + '，不折算变化率）')) : '完成复测后才会展示对比') + '</div></div>'
      + '</div>'
      + '<div class="grid-2">'
      + '  <div class="card"><div class="card-head"><h2 class="card-title">学习前后真实对比</h2>' + (hasRetest ? (compCheck.comparable ? realBadge('真实数据') : '<span class="badge badge-warn">口径不同</span>') : '<span class="badge">暂无数据</span>') + '</div>'
      + parentChartBlock
      + '  </div>'
      + '  <div class="card">'
      + '    <div class="card-head"><h2 class="card-title">线下辅导课后反馈单</h2>' + (state.teacherDispatches.length ? realBadge('教师最新录入') : mockBadge('格式示例 Mock')) + '</div>'
      + (state.teacherDispatches.length
        ? '<p style="margin:0 0 10px;font-size:13.5px;"><strong>最新专题：</strong>' + esc(state.teacherDispatches[0].topic) + '</p>'
          + '<div style="padding:12px;border-radius:10px;background:var(--sub-offline-soft);font-size:13px;margin-bottom:12px;"><strong>教师反馈：</strong>' + esc(state.teacherDispatches[0].note || '课堂重点已完成面授带练') + '</div>'
        : '<p style="margin:0 0 10px;font-size:13.5px;color:var(--ink-secondary);"><strong>【Mock 格式示例】本周面授重点：</strong>全等三角形辅助线规范书写、英语宾语从句陈述语序口头翻译训练。</p>'
          + '<div style="padding:12px;border-radius:10px;background:var(--sub-offline-soft);font-size:13px;margin-bottom:12px;"><strong>【Mock 建议示例】</strong>每天抽查 3 分钟记背卡，周末线下课堂后看真实复测结果。</div>')
      + '    <div style="display:flex;flex-wrap:wrap;gap:8px;">'
      + '      <button type="button" class="btn btn-sm btn-primary no-print" id="btn-p-records">查看全部线上线下记录单 →</button>'
      + '      <button type="button" class="btn btn-sm no-print" id="btn-p-test-forbidden">🔒 验证越权访问原图拦截 (404)</button>'
      + '    </div>'
      + '  </div>'
      + '</div>';

    $('#btn-print-parent').onclick = function () { triggerPrint('家长成长档案周报'); };
    $('#btn-p-records').onclick = function () { setRoute('p_records'); };
    $('#btn-p-test-forbidden').onclick = function () {
      state.uiStateMode = 'forbidden';
      persist();
      renderStage();
    };
    drawRealComparisonChart('chart-parent-trend');
  }

  /* ==========================================================================
     ADMIN OVERVIEW (Read-only Preview)
     ========================================================================== */
  function renderAdminView(container) {
    var ad = Mock.MOCK_ADMIN_DATA;
    container.innerHTML = ''
      + printHeaderHtml('管理员概览与权限边界报表', 'Mock 架构预览 · 不含任何密码或部署密钥', '权限边界：仅本机构管理员查看账号、关系与脱敏审计，严禁导出凭证', 'admin-users / admin-relationships / admin-audit', 'Mock 架构与权限边界预览（无鉴权密钥）')
      + authScopeStrip('仅限当前机构管理员（负责账号启用/停用、师生/亲子绑定与脱敏审计；无权直接读取试卷原图与学习正文）', 'GET/POST /api/v1/admin/users, PATCH /api/v1/admin/users/{id}, GET/POST /api/v1/admin/relationships, DELETE /api/v1/admin/relationships/{id}, GET /api/v1/admin/audit', '后台操作须附带 X-CSRF-Token 且绝不缓存或导出密码/CSRF/密钥', 'admin-users / admin-relationships / admin-audit')
      + '<div class="page-head">'
      + '  <div><div class="page-kicker">管理员概览 · 只读预览</div><h1 class="page-title">平台运行与 Codex 底座对接准备</h1><p class="page-desc">' + esc(ad._mockNotice) + '</p></div>'
      + '  <div class="page-actions">' + mockBadge('只读预览 · 不改部署/鉴权') + '<button type="button" class="btn btn-sm" id="btn-print-admin">🖨 打印 / 导出概览 PDF</button></div>'
      + '</div>'
      + '<div class="grid-4" style="margin-bottom:16px;">'
      + ad.metrics.map(function (m) {
        return '<div class="kpi-tile"><div class="kpi-label">' + esc(m.label) + '</div><div class="kpi-value" style="font-size:20px;">' + esc(m.value) + '</div><div class="kpi-foot">' + esc(m.note) + '</div></div>';
      }).join('')
      + '</div>'
      + '<div class="card">'
      + '  <div class="card-head"><h2 class="card-title">四类用户端权限边界与前端模块映射</h2>' + mockBadge('架构预览') + '</div>'
      + '  <div class="table-scroll"><table class="data-table"><thead><tr><th>角色端</th><th>核心界面与流程职责</th><th>鉴权对接状态</th></tr></thead><tbody>'
      + ad.roleMatrix.map(function (r) {
        return '<tr><td><strong>' + esc(r.role) + '</strong></td><td>' + esc(r.scope) + '</td><td><span class="badge badge-mock">' + esc(r.authNote) + '</span></td></tr>';
      }).join('')
      + '  </tbody></table></div>'
      + '</div>';
    $('#btn-print-admin').onclick = function () { triggerPrint('管理员概览与权限边界报表'); };
  }

  /* ---------- Main Stage Dispatcher ---------- */
  function renderStage() {
    destroyCharts();
    var container = $('#stage-container');
    if (renderSimulatedUiState(container)) {
      enhanceA11yKeyboard(container);
      return;
    }

    if (state.role === 'teacher') renderTeacherView(container);
    else if (state.role === 'parent') renderParentView(container);
    else if (state.role === 'admin') renderAdminView(container);
    else if (state.role === 'student') {
      if (state.route === 'screening') renderScreening(container);
      else if (state.route === 'pack') renderMasteryPack(container);
      else if (state.route === 'retest') renderRetestAndArchive(container);
      else renderStudentHome(container);
    } else {
      renderPortalHome(container);
    }
    enhanceA11yKeyboard(container);
  }

  function renderAll() {
    renderNavs();
    renderStage();
  }

  function bindGlobalEvents() {
    $('#btn-brand-home').onclick = function () { setRole('portal', 'portal_home'); };
    $('#btn-mobile-menu').onclick = function () {
      if ($('#sidebar-nav').classList.contains('open')) closeMobileDrawer(true);
      else openMobileDrawer();
    };
    $('#drawer-backdrop').onclick = function () { closeMobileDrawer(false); };
    $('#btn-theme-toggle').onclick = function () {
      applyTheme(state.theme === 'dark' ? 'light' : 'dark');
      renderStage();
    };
    $('#select-ui-state').onchange = function (e) {
      state.uiStateMode = e.target.value;
      persist();
      renderStage();
    };
    $('#btn-reset-demo').onclick = function () {
      state = Service.resetAllState();
      applyTheme(state.theme);
      renderAll();
      showToast('已重置本地演示状态');
    };

    global.addEventListener('beforeprint', prepareChartsForPrint);
    global.addEventListener('afterprint', cleanupChartsAfterPrint);

    if (typeof MutationObserver !== 'undefined' && $('#stage-container')) {
      new MutationObserver(function () {
        enhanceA11yKeyboard($('#stage-container'));
      }).observe($('#stage-container'), { childList: true, subtree: true });
    }

    document.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') closeMobileDrawer(true);
      if (state.role === 'student' && state.route === 'pack' && state.packState.activeTab === 'flashcards') {
        var tag = document.activeElement && document.activeElement.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
        if (ev.key === 'ArrowLeft') {
          var prevBtn = $('#btn-fc-prev');
          if (prevBtn && !prevBtn.disabled) prevBtn.click();
        } else if (ev.key === 'ArrowRight') {
          var nextBtn = $('#btn-fc-next');
          if (nextBtn && !nextBtn.disabled) nextBtn.click();
        }
      }
    });
  }

  applyTheme(state.theme);
  bindGlobalEvents();
  renderAll();
  if (typeof Service.probeRealSession === 'function') {
    Service.probeRealSession().then(function (probe) {
      var chip = $('#session-status-chip');
      if (!chip) return;
      if (probe && probe.connected && probe.data && probe.data.user) {
        chip.innerHTML = '<span class="dot" aria-hidden="true" style="background:var(--ok);"></span>已接通会话 · ' + esc(probe.data.user.displayName || probe.data.user.username) + ' (' + esc(probe.data.user.role) + ')';
      } else {
        chip.innerHTML = '<span class="dot" aria-hidden="true"></span>预览态 · 未接通 /api/v1（顶部角色非鉴权）';
      }
    });
  }
})(window);
