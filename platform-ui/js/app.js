(function (global) {
  'use strict';

  const S = global.EduPlatform && global.EduPlatform.LiveService;
  if (!S) {
    throw new Error('EduPlatform.LiveService must be loaded before app.js');
  }

  const MAX_LOCAL_DRAFT_TEXT = 2000;

  const state = {
    theme: 'light',
    initialized: false,
    user: null,
    sessionError: null,
    capabilities: null,
    students: [],
    studentId: '',
    subject: 'math',
    scenario: 'online',
    route: 's_home',
    mobileNavOpen: false,

    // Student & shared view selections + error-safe drafts
    activeAttemptId: '',
    attemptDrafts: new Map(), // attemptId -> Map<questionId, number>
    attemptError: '',

    activePackId: '',
    packTab: 'explain',
    flashcardIndex: 0,
    flashcardFlipped: false,
    practiceSelfChecks: new Map(), // packId -> { selectedIndex, checked }

    // Teacher coaching state & preserved drafts
    teacherTab: 'packs', // 'packs' | 'homeworks' | 'papers'
    selectedPackId: '',
    packDrafts: new Map(), // packId -> { knowledgeIds, teacherNote, approve, error, dirty }

    selectedHomeworkId: '',
    hwCreateDraft: null,
    hwEditDrafts: new Map(), // hwId -> { title, instructions, dueAt, sourcePackId, items, error, dirty }
    hwGradeDrafts: new Map(), // hwId -> { marksByQ, feedback, familySummary, paperId, requestId, error, dirty }
    hwSubmitDrafts: new Map(), // hwId -> { answersByQ, requestId, error, dirty }

    selectedPaperId: '',
    paperCreateDraft: null,
    paperDrafts: new Map(), // paperId -> { title, items, error, dirty }

    selectedUploadId: '',
    lastCreatedUser: null,
    showCredits: false
  };

  // ---------- Pure DOM helpers (CSP-safe: zero innerHTML, zero inline style) ----------

  function el(tag, attrs, children) {
    const node = global.document.createElement(tag);
    if (attrs) {
      Object.entries(attrs).forEach(([key, val]) => {
        if (val === undefined || val === null || val === false) return;
        if (key === 'className') {
          node.className = String(val);
        } else if (key === 'text') {
          node.textContent = String(val);
        } else if (key === 'dataset' && typeof val === 'object') {
          Object.entries(val).forEach(([dk, dv]) => {
            if (dv !== undefined && dv !== null) node.dataset[dk] = String(dv);
          });
        } else if (key === 'on' && typeof val === 'object') {
          Object.entries(val).forEach(([ev, handler]) => {
            if (typeof handler === 'function') node.addEventListener(ev, handler);
          });
        } else if (key === 'checked' || key === 'disabled' || key === 'selected' || key === 'required' || key === 'readOnly') {
          node[key] = Boolean(val);
        } else if (key === 'value') {
          node.value = String(val);
        } else {
          node.setAttribute(key, val === true ? '' : String(val));
        }
      });
    }
    const list = Array.isArray(children) ? children : (children !== undefined && children !== null ? [children] : []);
    list.forEach((child) => {
      if (child === undefined || child === null || child === false) return;
      if (typeof child === 'string' || typeof child === 'number') {
        node.appendChild(global.document.createTextNode(String(child)));
      } else {
        node.appendChild(child);
      }
    });
    return node;
  }

  function showToast(message, isError) {
    const toast = global.document.getElementById('toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.toggle('error', Boolean(isError));
    toast.classList.add('show');
    global.clearTimeout(showToast._timer);
    showToast._timer = global.setTimeout(() => {
      toast.classList.remove('show');
    }, isError ? 4200 : 2800);
  }

  function formatError(err, fallback) {
    if (!err) return fallback || '操作失败';
    if (err.status === 409 || err.code === 'VERSION_CONFLICT') {
      return `版本或状态冲突（${err.code}）：${err.message}。已保留当前未保存草稿，请核对或刷新最新版本后重试。`;
    }
    if (err.status === 403) {
      return `权限不足（403）：${err.message}`;
    }
    if (err.status === 404) {
      return `记录不存在或无权访问（404）：${err.message}`;
    }
    if (err.status === 503) {
      return `服务能力暂不可用（503）：${err.message}`;
    }
    if (err.code === 'NETWORK_ERROR' || err.status === 0) {
      return `网络连接失败：${err.message}。已保留页面中已填写内容，恢复后可直接重试。`;
    }
    return err.message || fallback || '请求失败';
  }

  function badgeClassForStatus(status) {
    if (status === 'approved' || status === 'confirmed' || status === 'graded' || status === 'submitted' || status === 'human_reviewed' || status === 'teacher_confirmed') {
      return 'badge badge-real';
    }
    if (status === 'draft' || status === 'open' || status === 'published' || status === 'needs_review' || status === 'pending_human') {
      return 'badge badge-math';
    }
    return 'badge';
  }

  function noticeBanner(text, variant) {
    const cls = variant === 'bad'
      ? 'notice-banner bad'
      : variant === 'ok'
        ? 'notice-banner ok'
        : 'notice-banner';
    return el('div', { className: cls }, [text]);
  }

  function unavailablePanel(title, reason) {
    return el('div', { className: 'unavailable-panel' }, [
      el('h3', { text: `${title}（接口未接通）` }),
      el('p', { text: reason })
    ]);
  }

  function buildExportsBar(exportSpecs, extraButtons) {
    const children = [
      el('span', { className: 'export-actions-label', text: '受权限控制的 A4 打印 / PDF 与导出：' })
    ];
    (exportSpecs || []).forEach((spec) => {
      try {
        const href = S.exportUrl(spec.kind, spec.params || {});
        children.push(el('a', {
          className: 'export-link',
          href,
          target: '_blank',
          rel: 'noopener noreferrer',
          'data-export-kind': spec.kind,
          text: `🖨 ${spec.label}`
        }));
      } catch (_err) {
        // Skip invalid export kind defensively.
      }
    });
    (extraButtons || []).forEach((btnSpec) => {
      children.push(el('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        text: btnSpec.label,
        on: { click: btnSpec.onClick }
      }));
    });
    return el('div', { className: 'export-actions' }, children);
  }

  function scenarioBannerNode() {
    const isOffline = state.scenario === 'offline';
    return el('div', { className: `context-banner flex-between${isOffline ? ' offline' : ''}` }, [
      el('div', {}, [
        el('strong', { text: isOffline ? '线下辅导协同模式：' : '线上自主闭环模式：' }),
        el('span', {
          text: isOffline
            ? '聚焦线下纸卷评分、0–3 级能力观察、面批笔记与 A4 纸质打印单（场景仅作视图切换，后端无独立排课/场景存储）。'
            : '聚焦三步学习闭环（诊断测评 -> 错因学习包与作业训练 -> 同范围复测），未测知识点绝不补零。'
        })
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          className: `btn btn-sm ${!isOffline ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': 'scenario-online',
          text: '线上场景',
          on: {
            click: () => {
              state.scenario = 'online';
              renderCurrentView();
            }
          }
        }),
        el('button', {
          type: 'button',
          className: `btn btn-sm ${isOffline ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': 'scenario-offline',
          text: '线下辅导场景',
          on: {
            click: () => {
              state.scenario = 'offline';
              renderCurrentView();
            }
          }
        })
      ])
    ]);
  }

  function subjectSelectorNode(onChanged) {
    return el('div', { className: 'flex-row' }, [
      el('span', { className: 'muted-text', text: '学科：' }),
      el('button', {
        type: 'button',
        className: `btn btn-sm ${state.subject === 'math' ? 'btn-primary' : 'btn-secondary'}`,
        'data-testid': 'subject-math',
        text: '初中数学',
        on: {
          click: () => {
            if (state.subject !== 'math') {
              state.subject = 'math';
              state.activeAttemptId = '';
              if (onChanged) onChanged();
              else renderCurrentView();
            }
          }
        }
      }),
      el('button', {
        type: 'button',
        className: `btn btn-sm ${state.subject === 'english' ? 'btn-primary' : 'btn-secondary'}`,
        'data-testid': 'subject-english',
        text: '初中英语',
        on: {
          click: () => {
            if (state.subject !== 'english') {
              state.subject = 'english';
              state.activeAttemptId = '';
              if (onChanged) onChanged();
              else renderCurrentView();
            }
          }
        }
      })
    ]);
  }

  function getSelectedStudentName() {
    const found = state.students.find((s) => s.id === state.studentId);
    if (found) return found.displayName;
    if (state.user && state.user.role === 'student') return state.user.displayName;
    return state.studentId || '未选择学生';
  }

  // ---------- Navigation & Shell ----------

  function navItemsForRole(role) {
    const creditsNav = { key: 'credits', label: '代码来源与致谢', short: '来源', sidebarOnly: true };
    if (role === 'teacher') {
      return [
        { key: 't_overview', label: '学情与线下概况', short: '学情' },
        { key: 't_dispatch', label: '辅导包·作业·纸卷', short: '批改派发' },
        { key: 't_reviews', label: '内容审核与OCR', short: '审核OCR' },
        creditsNav
      ];
    }
    if (role === 'parent') {
      return [
        { key: 'p_overview', label: '成长总览（只读）', short: '成长概览' },
        { key: 'p_records', label: '家校摘要档案', short: '摘要档案' },
        creditsNav
      ];
    }
    if (role === 'admin') {
      return [
        { key: 'a_overview', label: '账号关系与审计', short: '管理台' },
        creditsNav
      ];
    }
    return [
      { key: 's_home', label: '学习闭环首页', short: '首页' },
      { key: 'screening', label: '1. 诊断与上传', short: '诊断' },
      { key: 'pack', label: '2. 错因学习包', short: '学习包' },
      { key: 's_homeworks', label: '我的独立作业', short: '作业' },
      { key: 'retest', label: '3. 复测与档案', short: '复测' },
      creditsNav
    ];
  }

  function defaultRouteForRole(role) {
    if (role === 'teacher') return 't_overview';
    if (role === 'parent') return 'p_overview';
    if (role === 'admin') return 'a_overview';
    return 's_home';
  }

  function setRoute(nextRoute) {
    const allowed = navItemsForRole(state.user ? state.user.role : 'student').map((i) => i.key);
    state.route = allowed.includes(nextRoute) ? nextRoute : defaultRouteForRole(state.user ? state.user.role : 'student');
    state.showCredits = state.route === 'credits';
    state.mobileNavOpen = false;
    syncShellChrome();
    renderCurrentView();
  }

  function syncShellChrome() {
    const body = global.document.body;
    const isAuth = Boolean(state.user);
    body.classList.toggle('authenticated', isAuth);

    const statusChip = global.document.getElementById('session-status-chip');
    const studentSelect = global.document.getElementById('student-context-select');
    const userNameEl = global.document.getElementById('session-user-name');
    const roleBadgeEl = global.document.getElementById('session-role-badge');
    const logoutBtn = global.document.getElementById('btn-logout');
    const sidebarLabel = global.document.getElementById('sidebar-role-label');
    const sidebarMenu = global.document.getElementById('sidebar-menu');
    const sidebarRoster = global.document.getElementById('sidebar-roster-export');
    const bottomNav = global.document.getElementById('bottom-nav');
    const sidebarNav = global.document.getElementById('sidebar-nav');
    const backdrop = global.document.getElementById('drawer-backdrop');
    const mobileMenuBtn = global.document.getElementById('btn-mobile-menu');
    const creditsBtn = global.document.getElementById('btn-open-credits');

    if (sidebarNav) sidebarNav.classList.toggle('open', state.mobileNavOpen);
    if (backdrop) backdrop.classList.toggle('open', state.mobileNavOpen);
    if (mobileMenuBtn) mobileMenuBtn.setAttribute('aria-expanded', state.mobileNavOpen ? 'true' : 'false');
    if (creditsBtn) {
      const creditsActive = Boolean(state.showCredits || (isAuth && state.route === 'credits'));
      creditsBtn.classList.toggle('btn-credits-active', creditsActive);
      creditsBtn.setAttribute('aria-pressed', creditsActive ? 'true' : 'false');
    }

    if (!isAuth) {
      if (statusChip) {
        statusChip.textContent = state.sessionError ? '后端接口不可达' : '未登录 · 真实鉴权';
        statusChip.className = `status-chip hide-mobile ${state.sessionError ? 'offline-err' : 'unauthenticated'}`;
      }
      if (studentSelect) studentSelect.classList.add('hidden');
      if (userNameEl) userNameEl.classList.add('hidden');
      if (roleBadgeEl) roleBadgeEl.classList.add('hidden');
      if (logoutBtn) logoutBtn.classList.add('hidden');
      if (sidebarMenu) sidebarMenu.replaceChildren();
      if (sidebarRoster) sidebarRoster.replaceChildren();
      if (bottomNav) bottomNav.replaceChildren();
      return;
    }

    if (statusChip) {
      statusChip.textContent = 'Live API 已连接';
      statusChip.className = 'status-chip hide-mobile connected';
    }
    if (userNameEl) {
      userNameEl.textContent = state.user.displayName || state.user.username;
      userNameEl.classList.remove('hidden');
    }
    if (roleBadgeEl) {
      roleBadgeEl.textContent = S.roleLabel(state.user.role);
      roleBadgeEl.classList.remove('hidden');
    }
    if (logoutBtn) logoutBtn.classList.remove('hidden');

    if (studentSelect) {
      if (state.students.length > 0 && state.user.role !== 'admin') {
        studentSelect.replaceChildren(
          ...state.students.map((stu) => el('option', {
            value: stu.id,
            selected: stu.id === state.studentId,
            text: stu.displayName
          }))
        );
        studentSelect.value = state.studentId;
        studentSelect.classList.remove('hidden');
      } else {
        studentSelect.replaceChildren();
        studentSelect.classList.add('hidden');
      }
    }

    const items = navItemsForRole(state.user.role);
    if (sidebarLabel) sidebarLabel.textContent = `${S.roleLabel(state.user.role)}工作区`;
    if (sidebarMenu) {
      sidebarMenu.replaceChildren(
        ...items.map((item) => el('button', {
          type: 'button',
          className: `nav-item${state.route === item.key ? ' active' : ''}`,
          dataset: { route: item.key },
          text: item.label,
          on: { click: () => setRoute(item.key) }
        }))
      );
    }

    if (sidebarRoster) {
      if (['student', 'teacher', 'parent'].includes(state.user.role)) {
        sidebarRoster.replaceChildren(
          el('a', {
            className: 'export-link',
            href: S.exportUrl('roster', {}),
            target: '_blank',
            rel: 'noopener noreferrer',
            text: '🖨 导出可访问学生名单 (A4)'
          })
        );
      } else {
        sidebarRoster.replaceChildren();
      }
    }

    if (bottomNav) {
      const mobileBottomItems = items.filter((item) => !item.sidebarOnly);
      bottomNav.replaceChildren(
        ...mobileBottomItems.map((item) => el('button', {
          type: 'button',
          className: `bottom-nav-btn${state.route === item.key ? ' active' : ''}`,
          dataset: { route: item.key },
          text: item.short,
          on: { click: () => setRoute(item.key) }
        }))
      );
    }
  }

  // ---------- Unauthenticated Login Portal ----------

  function renderLoginPortal() {
    const stage = global.document.getElementById('stage-container');
    let busy = false;
    let errorMsg = '';

    const usernameInput = el('input', {
      id: 'login-username',
      className: 'input',
      type: 'text',
      autocomplete: 'username',
      placeholder: '请输入账号（例如 teacher / parent / student / admin）',
      required: true
    });
    const passwordInput = el('input', {
      id: 'login-password',
      className: 'input',
      type: 'password',
      autocomplete: 'current-password',
      placeholder: '请输入密码',
      required: true
    });
    const errBox = el('p', { id: 'login-error', className: 'inline-error hidden' });
    const submitBtn = el('button', {
      id: 'btn-login-submit',
      type: 'submit',
      className: 'btn btn-primary',
      text: '登录进入工作台'
    });

    const form = el('form', {
      className: 'login-form-stack',
      on: {
        submit: async (ev) => {
          ev.preventDefault();
          if (busy) return;
          const u = usernameInput.value.trim();
          const p = passwordInput.value;
          if (!u || !p) {
            errorMsg = '请填写完整账号与密码。';
            errBox.textContent = errorMsg;
            errBox.classList.remove('hidden');
            return;
          }
          busy = true;
          submitBtn.disabled = true;
          submitBtn.textContent = '正在验证身份…';
          errBox.classList.add('hidden');
          try {
            const session = await S.login(u, p);
            await hydrateSessionAndRoute(session);
            showToast(`已以 ${S.roleLabel(session.user.role)} 身份登录`);
          } catch (err) {
            errorMsg = formatError(err, '账号或密码无效');
            errBox.textContent = errorMsg;
            errBox.classList.remove('hidden');
          } finally {
            busy = false;
            submitBtn.disabled = false;
            submitBtn.textContent = '登录进入工作台';
          }
        }
      }
    }, [
      el('label', { text: '登录账号', for: 'login-username' }),
      usernameInput,
      el('label', { text: '登录密码', for: 'login-password' }),
      passwordInput,
      errBox,
      submitBtn
    ]);

    const leftCol = el('section', { className: 'card stack-md' }, [
      el('div', {}, [
        el('span', { className: 'badge badge-real', text: '真实会话鉴权 · 无演示模拟数据' }),
        el('h1', { className: 'mt-sm', text: '智学方舟 · 三步闭环与家校协同工作台' }),
        el('p', {
          className: 'muted-text',
          text: '全面接入真实 /api/v1 后端会话、服务端角色授权与受权限控制的 A4 打印导出，取消角色快速切换与浏览器伪造存储。'
        })
      ]),
      el('div', { className: 'notice-banner' }, [
        el('strong', { text: '第 1 步 诊断测评 → 第 2 步 错因学习包/作业 → 第 3 步 同范围复测' }),
        el('div', {
          className: 'fineprint',
          text: '未测评知识点保持空白绝不补零；非同范围评估不展示虚构进步百分比；教师批改反馈与家长公开摘要严格分离。'
        })
      ]),
      el('div', { className: 'role-guide-grid' }, [
        el('div', { className: 'role-guide-item' }, [
          el('strong', { text: '教师（线上+线下辅导）' }),
          el('span', { text: '审阅学习包与 teacherNote、布置批改作业（feedback + 家长摘要）、录入线下纸卷或 0–3 级能力观察、审核题目与 OCR。' })
        ]),
        el('div', { className: 'role-guide-item' }, [
          el('strong', { text: '家长（只读授权档案）' }),
          el('span', { text: '仅查看绑定孩子的成长摘要、作业公开寄语与线下观察汇总；不暴露原始作答稿、原图与教师私密反馈。' })
        ]),
        el('div', { className: 'role-guide-item' }, [
          el('strong', { text: '学生（线上闭环+交作业）' }),
          el('span', { text: '完成诊断测评（全量/自选范围）、学习包讲解/记背卡/专项练习、提交独立作业、拍照上传线下稿件并同范围复测。' })
        ]),
        el('div', { className: 'role-guide-item' }, [
          el('strong', { text: '管理员（权限与审计）' }),
          el('span', { text: '开通师生家长账号、管理绑定关系、查看脱敏操作审计日志并打印受权限控制的 A4 管理报表。' })
        ])
      ]),
      el('div', { className: 'flex-between mt-sm' }, [
        el('div', {}, [
          el('strong', { text: '关于本项目 · 代码来源与第三方开源致谢' }),
          el('div', {
            className: 'fineprint',
            text: '清晰区分 Antigravity、Codex、thewyj.uk 架构参考、DeepTutor（Apache-2.0，仅隔离探测未接入运行时）及第三方组件许可。'
          })
        ]),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          'data-testid': 'login-open-credits',
          text: '查看代码来源与致谢',
          on: {
            click: () => {
              state.showCredits = true;
              syncShellChrome();
              renderCurrentView();
            }
          }
        })
      ])
    ]);

    const rightChildren = [
      el('h2', { text: '账号登录' }),
      el('p', { className: 'muted-text', text: '请使用服务端签发的真实账号凭据登录。' })
    ];
    if (state.sessionError) {
      rightChildren.push(noticeBanner(
        `后端会话接口暂不可用：${state.sessionError.message}。本工作台绝不回退离线模拟数据。`,
        'bad'
      ));
    }
    rightChildren.push(form);
    rightChildren.push(el('p', {
      className: 'fineprint',
      text: '本地隔离联调环境的测试账号密码保存在未入库的 .local/accounts.txt 中；页面源码不硬编码任何口令。'
    }));

    const rightCol = el('section', { className: 'card login-card stack-sm' }, rightChildren);

    stage.replaceChildren(
      el('div', { className: 'login-shell' }, [leftCol, rightCol])
    );
  }

  // ---------- Common Helpers for Topic Evidence & Growth ----------

  function buildTopicEvidenceSection(growth, headingText) {
    const card = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: headingText || '已测评知识点统计（未测不补零）' }),
        el('span', { className: 'badge', text: `已测样本 ${Array.isArray(growth.topicEvidence) ? growth.topicEvidence.length : 0} 条` })
      ])
    ]);

    if (growth.notice) {
      card.appendChild(el('p', { className: 'muted-text', text: growth.notice }));
    }

    const topics = Array.isArray(growth.topicEvidence) ? growth.topicEvidence : [];
    if (topics.length === 0) {
      card.appendChild(noticeBanner('暂无已提交的知识点测评记录；未测评知识点保持空白，绝不以 0% 填充展示。'));
      return card;
    }

    const tbody = el('tbody', {}, topics.map((t) => {
      const rate = t.answered > 0 ? `${Math.round((t.correct * 100) / t.answered)}%` : '无作答样本';
      return el('tr', {}, [
        el('td', { text: t.title || t.knowledgeId }),
        el('td', { text: S.phaseLabel(t.phase) }),
        el('td', { text: `${t.correct} / ${t.answered}` }),
        el('td', { text: rate })
      ]);
    }));

    card.appendChild(el('table', { className: 'data-table' }, [
      el('thead', {}, [
        el('tr', {}, [
          el('th', { text: '知识点' }),
          el('th', { text: '阶段' }),
          el('th', { text: '答对 / 作答数' }),
          el('th', { text: '实际正确率' })
        ])
      ]),
      tbody
    ]));
    return card;
  }

  function buildComparisonsSection(growth) {
    const comparisons = Array.isArray(growth.comparisons) ? growth.comparisons : [];
    const card = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '同范围诊断 vs 复测对比（第 1 步 vs 第 3 步）' })
    ]);
    if (comparisons.length === 0) {
      card.appendChild(noticeBanner('暂无同范围可比复测记录，不展示虚构进步百分比；只有完成学习包对应同范围复测后才生成对比证据。'));
      return card;
    }
    comparisons.forEach((cmp) => {
      const diagRate = cmp.diagnosticTotal > 0 ? `${Math.round((cmp.diagnosticCorrect * 100) / cmp.diagnosticTotal)}%` : '—';
      const retestRate = cmp.retestTotal > 0 ? `${Math.round((cmp.retestCorrect * 100) / cmp.retestTotal)}%` : '—';
      card.appendChild(el('div', { className: 'record-row flex-between' }, [
        el('div', {}, [
          el('strong', { text: `学习包 ${cmp.packId}` }),
          el('div', {
            className: 'fineprint',
            text: `诊断：${cmp.diagnosticCorrect}/${cmp.diagnosticTotal}（${diagRate}） → 复测：${cmp.retestCorrect}/${cmp.retestTotal}（${retestRate}）`
          })
        ]),
        el('span', { className: 'badge badge-real', text: '同范围真实对比' })
      ]));
    });
    return card;
  }

  function formatObservationCounts(counts) {
    if (!Array.isArray(counts) || counts.length === 0) return '暂无观察计数';
    return counts.map((c) => `${c.level}级: ${c.count}项`).join(' · ');
  }

  // ---------- TEACHER VIEWS (Priority 1) ----------

  async function renderTeacherOverview(stage) {
    const studentId = state.studentId;
    if (!studentId) {
      stage.replaceChildren(el('section', { className: 'card' }, [
        el('h1', { text: '教师学情工作台' }),
        noticeBanner('当前教师账号尚未绑定任何学生。请联系管理员在管理后台建立师生绑定关系。')
      ]));
      return;
    }

    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载绑定学生实时学情与线下记录…' })]));

    let growth;
    let cycle;
    let homeworks;
    let papers;
    let packs;
    try {
      [growth, cycle, homeworks, papers, packs] = await Promise.all([
        S.getGrowth(studentId),
        S.getLearningCycle(studentId, state.subject),
        S.listHomeworks(studentId),
        S.listPapers(studentId),
        S.listPacks(studentId)
      ]);
    } catch (err) {
      stage.replaceChildren(el('section', { className: 'card stack-sm' }, [
        el('h1', { text: '教师学情概览加载失败' }),
        noticeBanner(formatError(err), 'bad'),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: '重新加载', on: { click: renderCurrentView } })
      ]));
      return;
    }

    const cycleInfo = S.learningCycleStatus(cycle);
    const headerCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: `教师辅导概况 · ${getSelectedStudentName()}` }),
          el('p', { className: 'muted-text', text: cycleInfo.summary })
        ]),
        subjectSelectorNode()
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          'data-testid': 'cta-teacher-dispatch-packs',
          text: '审阅学习包与辅导笔记',
          on: {
            click: () => {
              state.teacherTab = 'packs';
              setRoute('t_dispatch');
            }
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          'data-testid': 'cta-teacher-dispatch-homeworks',
          text: '布置 / 批改作业',
          on: {
            click: () => {
              state.teacherTab = 'homeworks';
              setRoute('t_dispatch');
            }
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          'data-testid': 'cta-teacher-dispatch-papers',
          text: '录入线下纸卷 / 0–3 能力观察',
          on: {
            click: () => {
              state.teacherTab = 'papers';
              setRoute('t_dispatch');
            }
          }
        })
      ]),
      buildExportsBar([
        { kind: 'growth', label: '成长档案', params: { studentId } },
        { kind: 'packs', label: '学习包清单', params: { studentId } },
        { kind: 'homeworks', label: '作业清单', params: { studentId } },
        { kind: 'homework-summaries', label: '家校作业摘要', params: { studentId } },
        { kind: 'papers', label: '纸卷与观察清单', params: { studentId } },
        { kind: 'paper-summaries', label: '线下摘要', params: { studentId } }
      ], [
        {
          label: '导出成长数据 JSON',
          onClick: () => S.downloadJson(`teacher-growth-${studentId}.json`, growth)
        }
      ])
    ]);

    const cycleCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: `${S.subjectLabel(state.subject)} 三步闭环实时状态` }),
      el('div', { className: 'role-guide-grid' }, [
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 1 步 诊断测评' }),
          el('div', { className: 'fineprint', text: cycleInfo.diagnostic ? `状态：${cycleInfo.diagnostic.status} · ${S.scopeDescription(cycleInfo.diagnostic.scope)}` : '尚未开始当前学科诊断' }),
          cycleInfo.diagnostic && cycleInfo.diagnostic.result
            ? el('div', { className: 'fineprint', text: `结果：${cycleInfo.diagnostic.result.correct}/${cycleInfo.diagnostic.result.total}` })
            : null
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 2 步 错因学习包' }),
          el('div', { className: 'fineprint', text: cycleInfo.pack ? `状态：${cycleInfo.pack.status} · 涵盖 ${(cycleInfo.pack.knowledgeIds || []).length} 个知识点` : `历史累计 ${packs.length} 个学习包` }),
          cycleInfo.practice
            ? el('div', { className: 'fineprint', text: `专项练习：${cycleInfo.practice.status}` })
            : null
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 3 步 同范围复测' }),
          el('div', { className: 'fineprint', text: cycleInfo.retest ? `状态：${cycleInfo.retest.status}` : '尚未进行复测' }),
          cycleInfo.retest && cycleInfo.retest.result
            ? el('div', { className: 'fineprint', text: `复测成绩：${cycleInfo.retest.result.correct}/${cycleInfo.retest.result.total}` })
            : null
        ]),
        el('div', { className: 'record-row highlight-offline' }, [
          el('strong', { text: '线下记录与独立作业' }),
          el('div', { className: 'fineprint', text: `独立作业：${homeworks.length} 份 · 线下纸卷/观察：${papers.length} 份` }),
          el('div', { className: 'fineprint', text: `待批改作业：${homeworks.filter((h) => h.status === 'submitted').length} 份 · 待确认纸卷：${papers.filter((p) => p.status === 'draft').length} 份` })
        ])
      ])
    ]);

    const gapsCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '接口能力边界与未接通模块（明确声明，不伪造）' }),
      unavailablePanel(
        '全班薄弱点横向分布统计（classWeakDistribution）',
        '后端 /api/v1 当前按绑定学生逐个暴露 growth，未提供全班聚合统计端点；此模块明确显示不可用，绝不拼凑模拟均值。'
      ),
      unavailablePanel(
        '线下辅导排课与到课签到（offlineSlot）',
        '后端当前未提供线下时段排课接口；线下辅导请优先使用学习包 teacherNote、独立作业及纸卷/能力观察工作台。'
      ),
      state.capabilities && state.capabilities.ocr && !state.capabilities.ocr.available
        ? unavailablePanel('自动 OCR 识别', state.capabilities.ocr.reason || 'OCR 服务当前不可用，仍可使用人工核对与纸卷录入。')
        : null
    ]);

    stage.replaceChildren(
      scenarioBannerNode(),
      headerCard,
      cycleCard,
      buildTopicEvidenceSection(growth, '学生实际作答知识点统计（不含未测补零）'),
      buildComparisonsSection(growth),
      gapsCard
    );
  }

  // Teacher Pack Draft Helper
  function ensurePackDraft(pack) {
    if (!state.packDrafts.has(pack.id)) {
      state.packDrafts.set(pack.id, {
        knowledgeIds: Array.isArray(pack.knowledgeIds) ? [...pack.knowledgeIds] : [],
        teacherNote: pack.teacherNote || '',
        approve: pack.status !== 'draft',
        error: '',
        dirty: false
      });
    }
    return state.packDrafts.get(pack.id);
  }

  async function renderTeacherPacksPane(container, studentId) {
    let packs;
    let attempts;
    let knowledgeList;
    try {
      [packs, attempts, knowledgeList] = await Promise.all([
        S.listPacks(studentId),
        S.listAttempts(studentId),
        S.getKnowledge(state.subject)
      ]);
    } catch (err) {
      container.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const createCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '基于已提交诊断生成学习包' }),
      el('p', { className: 'muted-text', text: '仅支持从状态为 submitted 的诊断测评生成对应学习包。' })
    ]);
    const submittedDiags = attempts.filter((a) => a.phase === 'diagnostic' && a.status === 'submitted');
    if (submittedDiags.length === 0) {
      createCard.appendChild(el('p', { className: 'fineprint', text: '当前学生暂无已提交的诊断记录。' }));
    } else {
      const diagSelect = el('select', { className: 'select' }, submittedDiags.map((a) => el('option', {
        value: a.id,
        text: `${S.subjectLabel(a.subject)} · ${S.formatTime(a.submittedAt || a.createdAt)} · ${a.id.slice(0, 8)}`
      })));
      const genBtn = el('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        text: '生成 / 获取关联学习包',
        on: {
          click: async () => {
            genBtn.disabled = true;
            try {
              const pack = await S.createPack(diagSelect.value);
              state.selectedPackId = pack.id;
              state.packDrafts.delete(pack.id);
              showToast('已就绪关联学习包');
              renderCurrentView();
            } catch (err) {
              showToast(formatError(err), true);
            } finally {
              genBtn.disabled = false;
            }
          }
        }
      });
      createCard.appendChild(el('div', { className: 'flex-row' }, [diagSelect, genBtn]));
    }

    const listCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '学习包列表（审阅 / 微调 / 线下笔记）' }),
        buildExportsBar([{ kind: 'packs', label: '学习包清单', params: { studentId } }])
      ])
    ]);

    if (packs.length === 0) {
      listCard.appendChild(noticeBanner('当前学生暂无学习包记录。'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    if (!state.selectedPackId || !packs.some((p) => p.id === state.selectedPackId)) {
      state.selectedPackId = packs[0].id;
    }

    const selectorRow = el('div', { className: 'flex-row' }, packs.map((p) => el('button', {
      type: 'button',
      className: `btn btn-sm ${p.id === state.selectedPackId ? 'btn-primary' : 'btn-secondary'}`,
      'data-pack-id': p.id,
      text: `${S.subjectLabel(p.subject)} · ${p.status} (rev ${p.revision}) · ${p.id.slice(0, 8)}`,
      on: {
        click: () => {
          state.selectedPackId = p.id;
          renderCurrentView();
        }
      }
    })));
    listCard.appendChild(selectorRow);

    let fullPack;
    try {
      fullPack = await S.getPack(state.selectedPackId);
    } catch (err) {
      listCard.appendChild(noticeBanner(formatError(err), 'bad'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    // Load knowledge choices matching the pack's subject
    let subjectKnowledge = knowledgeList;
    if (fullPack.subject !== state.subject) {
      try {
        subjectKnowledge = await S.getKnowledge(fullPack.subject);
      } catch (_err) {
        subjectKnowledge = [];
      }
    }
    const reviewedTopics = subjectKnowledge.filter((k) => k.reviewStatus === 'human_reviewed' || k.reviewed);

    const draft = ensurePackDraft(fullPack);
    const editable = fullPack.status === 'draft' || fullPack.status === 'approved';

    const editorCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: `学习包详情 · ${S.subjectLabel(fullPack.subject)} (${fullPack.status})` }),
          el('div', { className: 'fineprint', text: `ID: ${fullPack.id} · 修订版本 revision=${fullPack.revision} · 算法 ${fullPack.algorithm || '—'}` })
        ]),
        el('span', { className: badgeClassForStatus(fullPack.status), text: fullPack.status })
      ]),
      buildExportsBar([
        { kind: 'pack', label: '今日学习包', params: { id: fullPack.id } },
        fullPack.status !== 'draft'
          ? { kind: 'assignment', label: '通关练习单（审核后）', params: { id: fullPack.id } }
          : null
      ].filter(Boolean), [
        {
          label: '导出 JSON',
          onClick: () => S.downloadJson(`pack-${fullPack.id}.json`, fullPack)
        },
        {
          label: '导出 CSV',
          onClick: () => S.downloadCsv(`pack-${fullPack.id}.csv`, [
            ['packId', 'subject', 'status', 'revision', 'knowledgeId', 'title', 'teacherNote'],
            ...(fullPack.materials || []).map((m) => [
              fullPack.id,
              fullPack.subject,
              fullPack.status,
              fullPack.revision,
              m.id,
              m.title,
              fullPack.teacherNote || ''
            ])
          ])
        }
      ])
    ]);

    if (draft.error) {
      editorCard.appendChild(noticeBanner(draft.error, 'bad'));
    }

    if (!editable) {
      editorCard.appendChild(noticeBanner(`当前学习包状态为 ${fullPack.status}，已进入训练/完成阶段，仅支持查看与导出，不可再修改知识点。`));
      editorCard.appendChild(el('div', { className: 'pack-note-card card' }, [
        el('strong', { text: '教师批注（teacherNote）：' }),
        el('p', { className: 'prose-pre', text: fullPack.teacherNote || '（无）' })
      ]));
      container.replaceChildren(createCard, listCard, editorCard);
      return;
    }

    const topicBox = el('div', { className: 'stack-sm' }, [
      el('strong', { text: '调整纳入学习包的已审核知识点（1–4 个）' })
    ]);

    reviewedTopics.forEach((topic) => {
      const checked = draft.knowledgeIds.includes(topic.id);
      const cb = el('input', {
        type: 'checkbox',
        value: topic.id,
        checked,
        on: {
          change: () => {
            if (cb.checked) {
              if (!draft.knowledgeIds.includes(topic.id)) {
                draft.knowledgeIds.push(topic.id);
              }
            } else {
              draft.knowledgeIds = draft.knowledgeIds.filter((x) => x !== topic.id);
            }
            draft.dirty = true;
          }
        }
      });
      topicBox.appendChild(el('label', { className: 'checkline' }, [
        cb,
        el('span', { text: `${topic.title} (${topic.id})` })
      ]));
    });

    const noteArea = el('textarea', {
      id: 'pack-teacher-note',
      className: 'textarea',
      maxlength: 500,
      placeholder: '请输入面向该生的辅导重点 / 线下讲解要点（0–500字）',
      on: {
        input: () => {
          draft.teacherNote = noteArea.value;
          draft.dirty = true;
        }
      }
    });
    noteArea.value = draft.teacherNote;

    const savePackAction = async (approveFlag) => {
      if (draft.knowledgeIds.length < 1 || draft.knowledgeIds.length > 4) {
        draft.error = '请选择 1 至 4 个已审核知识点后再保存。';
        renderCurrentView();
        return;
      }
      try {
        const updated = await S.patchPack(fullPack.id, {
          revision: fullPack.revision,
          knowledgeIds: [...draft.knowledgeIds],
          teacherNote: draft.teacherNote,
          approve: approveFlag
        });
        state.packDrafts.delete(fullPack.id);
        showToast(approveFlag ? '学习包审核通过并已更新' : '学习包草稿已保存');
        state.selectedPackId = updated.id;
        renderCurrentView();
      } catch (err) {
        draft.error = formatError(err, '保存学习包失败');
        renderCurrentView();
      }
    };

    const reloadLatestBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary btn-sm',
      'data-testid': 'btn-pack-reload-latest',
      text: '拉取最新版本（保留草稿文本后核对）',
      on: {
        click: async () => {
          try {
            const fresh = await S.getPack(fullPack.id);
            draft.error = `已刷新至最新修订 rev=${fresh.revision}（当前线上批注：${fresh.teacherNote || '无'}）；您的草稿仍保留，可点击上方保存重试。`;
            renderCurrentView();
          } catch (err) {
            draft.error = formatError(err);
            renderCurrentView();
          }
        }
      }
    });

    const toHwBtn = el('button', {
      type: 'button',
      className: 'btn btn-secondary btn-sm',
      'data-testid': 'btn-pack-to-homework',
      text: '从此学习包带入创建独立作业',
      on: {
        click: () => {
          state.hwCreateDraft = {
            subject: fullPack.subject,
            title: `${S.subjectLabel(fullPack.subject)}巩固作业（关联学习包）`,
            instructions: draft.teacherNote || '请完成以下巩固题，并写出解题关键步骤或依据。',
            dueAtLocal: '',
            sourcePackId: fullPack.id,
            selectedItemScores: {},
            requestId: S.makeUuid(),
            error: ''
          };
          state.teacherTab = 'homeworks';
          renderCurrentView();
        }
      }
    });

    editorCard.appendChild(topicBox);
    editorCard.appendChild(el('label', { text: '教师辅导笔记（teacherNote，0–500字）', for: 'pack-teacher-note' }));
    editorCard.appendChild(noteArea);
    editorCard.appendChild(el('div', { className: 'flex-row' }, [
      el('button', {
        type: 'button',
        className: 'btn btn-secondary btn-sm',
        'data-testid': 'btn-pack-save-draft',
        text: '保存修改（暂不审核通过）',
        on: { click: () => savePackAction(false) }
      }),
      el('button', {
        type: 'button',
        className: 'btn btn-primary btn-sm',
        'data-testid': 'btn-pack-approve',
        text: '保存并审核通过学习包',
        on: { click: () => savePackAction(true) }
      }),
      toHwBtn,
      draft.error ? reloadLatestBtn : null
    ]));

    container.replaceChildren(createCard, listCard, editorCard);
  }

  // Teacher Homework Pane
  function ensureHwGradeDraft(hw) {
    if (!state.hwGradeDrafts.has(hw.id)) {
      const marksByQ = {};
      (hw.questions || []).forEach((q) => {
        marksByQ[q.id] = {
          earnedScore: q.earnedScore !== undefined && q.earnedScore !== null ? String(q.earnedScore) : '',
          note: q.teacherNote || ''
        };
      });
      state.hwGradeDrafts.set(hw.id, {
        marksByQ,
        feedback: hw.feedback || '',
        familySummary: hw.familySummary || '',
        paperId: hw.paperReference && hw.paperReference.id ? hw.paperReference.id : '',
        requestId: S.makeUuid(),
        error: '',
        dirty: false
      });
    }
    return state.hwGradeDrafts.get(hw.id);
  }

  async function renderTeacherHomeworksPane(container, studentId) {
    let homeworks;
    let catalog;
    let packs;
    let papers;
    try {
      [homeworks, catalog, packs, papers] = await Promise.all([
        S.listHomeworks(studentId),
        S.getHomeworkCatalog(state.subject),
        S.listPacks(studentId),
        S.listPapers(studentId)
      ]);
    } catch (err) {
      container.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    if (!state.hwCreateDraft) {
      state.hwCreateDraft = {
        subject: state.subject,
        title: '',
        instructions: '',
        dueAtLocal: '',
        sourcePackId: '',
        selectedItemScores: {},
        requestId: S.makeUuid(),
        error: ''
      };
    } else if (state.hwCreateDraft.subject !== state.subject && Object.keys(state.hwCreateDraft.selectedItemScores).length === 0) {
      state.hwCreateDraft.subject = state.subject;
    }
    const cd = state.hwCreateDraft;

    // 1) Create Homework Card
    const createCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '新建独立作业（先存草稿，确认后再发布）' }),
        subjectSelectorNode(() => {
          state.hwCreateDraft = null;
          renderCurrentView();
        })
      ])
    ]);
    if (cd.error) createCard.appendChild(noticeBanner(cd.error, 'bad'));

    const titleIn = el('input', {
      id: 'hw-create-title',
      className: 'input',
      type: 'text',
      placeholder: '例：第3周一元一次方程分层巩固',
      value: cd.title,
      on: { input: () => { cd.title = titleIn.value; } }
    });
    const instrIn = el('textarea', {
      id: 'hw-create-instructions',
      className: 'textarea',
      maxlength: 1000,
      placeholder: '作答要求与线下提交说明',
      on: { input: () => { cd.instructions = instrIn.value; } }
    });
    instrIn.value = cd.instructions;

    const dueIn = el('input', {
      id: 'hw-create-due',
      className: 'input',
      type: 'datetime-local',
      value: cd.dueAtLocal,
      on: { input: () => { cd.dueAtLocal = dueIn.value; } }
    });

    const packSelect = el('select', {
      id: 'hw-create-pack',
      className: 'select',
      on: { change: () => { cd.sourcePackId = packSelect.value; } }
    }, [
      el('option', { value: '', text: '不关联学习包（独立布置）' }),
      ...packs.map((p) => el('option', {
        value: p.id,
        selected: cd.sourcePackId === p.id,
        text: `${S.subjectLabel(p.subject)} · ${p.status} · ${p.id.slice(0, 8)}`
      }))
    ]);
    packSelect.value = cd.sourcePackId || '';

    const catalogBox = el('div', { className: 'stack-sm' }, [
      el('strong', { text: `选题清单（${S.subjectLabel(state.subject)}，勾选并设置分值 > 0）` })
    ]);
    (catalog || []).forEach((item) => {
      const qid = item.id || item.questionId;
      const checked = Object.prototype.hasOwnProperty.call(cd.selectedItemScores, qid);
      const scoreInput = el('input', {
        type: 'number',
        step: '0.5',
        min: '0.5',
        max: '100',
        className: 'input',
        value: checked ? String(cd.selectedItemScores[qid]) : '5',
        disabled: !checked,
        on: {
          input: () => {
            if (cb.checked) cd.selectedItemScores[qid] = scoreInput.value;
          }
        }
      });
      const cb = el('input', {
        type: 'checkbox',
        value: qid,
        checked,
        on: {
          change: () => {
            scoreInput.disabled = !cb.checked;
            if (cb.checked) {
              cd.selectedItemScores[qid] = scoreInput.value || '5';
            } else {
              delete cd.selectedItemScores[qid];
            }
          }
        }
      });
      catalogBox.appendChild(el('div', { className: 'record-row flex-between' }, [
        el('label', { className: 'checkline' }, [
          cb,
          el('span', { text: `${item.knowledgeTitle || item.knowledgeId || qid}：${item.prompt}` })
        ]),
        el('div', { className: 'flex-row' }, [
          el('span', { className: 'fineprint', text: '满分' }),
          scoreInput
        ])
      ]));
    });

    const createBtn = el('button', {
      type: 'button',
      id: 'btn-hw-create',
      className: 'btn btn-primary btn-sm',
      text: '保存作业草稿',
      on: {
        click: async () => {
          const entries = Object.entries(cd.selectedItemScores);
          if (!cd.title.trim()) {
            cd.error = '请填写作业标题。';
            renderCurrentView();
            return;
          }
          if (entries.length === 0) {
            cd.error = '请至少勾选 1 道题目。';
            renderCurrentView();
            return;
          }
          const items = entries.map(([questionId, val]) => ({
            questionId,
            maxScore: Math.round(Number(val) * 100) / 100
          }));
          if (items.some((i) => !Number.isFinite(i.maxScore) || i.maxScore <= 0)) {
            cd.error = '每道题分值须大于 0。';
            renderCurrentView();
            return;
          }
          let isoDue = null;
          if (cd.dueAtLocal) {
            const parsed = new Date(cd.dueAtLocal);
            if (Number.isNaN(parsed.getTime())) {
              cd.error = '截止时间格式无效。';
              renderCurrentView();
              return;
            }
            isoDue = parsed.toISOString();
          }
          createBtn.disabled = true;
          try {
            const created = await S.createHomework({
              studentId,
              subject: state.subject,
              title: cd.title.trim(),
              instructions: cd.instructions.trim(),
              dueAt: isoDue,
              items,
              sourcePackId: cd.sourcePackId || null,
              requestId: cd.requestId
            });
            state.selectedHomeworkId = created.id;
            state.hwCreateDraft = null;
            showToast('作业草稿已创建');
            renderCurrentView();
          } catch (err) {
            cd.error = formatError(err, '创建作业失败');
            renderCurrentView();
          } finally {
            createBtn.disabled = false;
          }
        }
      }
    });

    createCard.appendChild(el('div', { className: 'paper-item-fields' }, [
      el('div', { className: 'field-wide' }, [el('label', { text: '作业标题', for: 'hw-create-title' }), titleIn]),
      el('div', { className: 'field-wide' }, [el('label', { text: '作业说明', for: 'hw-create-instructions' }), instrIn]),
      el('div', {}, [el('label', { text: '截止时间（可选）', for: 'hw-create-due' }), dueIn]),
      el('div', {}, [el('label', { text: '关联学习包（可选）', for: 'hw-create-pack' }), packSelect])
    ]));
    createCard.appendChild(catalogBox);
    createCard.appendChild(el('div', { className: 'flex-row' }, [createBtn]));

    // 2) Homework List & Active Detail/Grade Card
    const listCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '已建作业列表与批改工作区' }),
        buildExportsBar([
          { kind: 'homeworks', label: '作业清单', params: { studentId } },
          { kind: 'homework-summaries', label: '家长摘要总览', params: { studentId } }
        ])
      ])
    ]);

    if (homeworks.length === 0) {
      listCard.appendChild(noticeBanner('当前学生暂无作业记录。'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    if (!state.selectedHomeworkId || !homeworks.some((h) => h.id === state.selectedHomeworkId)) {
      state.selectedHomeworkId = homeworks[0].id;
    }

    listCard.appendChild(el('div', { className: 'flex-row' }, homeworks.map((h) => el('button', {
      type: 'button',
      className: `btn btn-sm ${h.id === state.selectedHomeworkId ? 'btn-primary' : 'btn-secondary'}`,
      'data-hw-id': h.id,
      text: `${h.title} · ${h.status} (rev ${h.revision})`,
      on: {
        click: () => {
          state.selectedHomeworkId = h.id;
          renderCurrentView();
        }
      }
    }))));

    let hw;
    try {
      hw = await S.getHomework(state.selectedHomeworkId);
    } catch (err) {
      listCard.appendChild(noticeBanner(formatError(err), 'bad'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    const detailCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: `${hw.title}（${hw.status} · rev ${hw.revision}）` }),
          el('div', {
            className: 'fineprint',
            text: `学科：${S.subjectLabel(hw.subject)} · 创建：${S.formatTime(hw.createdAt)} · 截止：${S.formatTime(hw.dueAt)}`
          })
        ]),
        el('span', { className: badgeClassForStatus(hw.status), text: hw.status })
      ]),
      el('p', { className: 'muted-text', text: hw.instructions || '（无附加说明）' }),
      buildExportsBar([
        { kind: 'homework-sheet', label: '无答案作业单', params: { id: hw.id } },
        { kind: 'homework', label: '作业保存记录', params: { id: hw.id } },
        hw.status === 'graded'
          ? { kind: 'homework-feedback', label: '人工批改反馈', params: { id: hw.id } }
          : null
      ].filter(Boolean), [
        {
          label: '导出作业 JSON',
          onClick: () => S.downloadJson(`homework-${hw.id}.json`, hw)
        },
        {
          label: '导出作业 CSV',
          onClick: () => S.downloadCsv(`homework-${hw.id}.csv`, [
            ['homeworkId', 'title', 'status', 'questionId', 'knowledgeTitle', 'maxScore', 'selectedOption', 'workText', 'earnedScore', 'teacherNote'],
            ...(hw.questions || []).map((q) => [
              hw.id,
              hw.title,
              hw.status,
              q.id,
              q.knowledgeTitle,
              q.maxScore,
              q.selectedOption ?? '',
              q.workText || '',
              q.earnedScore ?? '',
              q.teacherNote || ''
            ])
          ])
        }
      ])
    ]);

    if (hw.status === 'draft') {
      const pubBtn = el('button', {
        type: 'button',
        id: 'btn-hw-publish',
        className: 'btn btn-primary btn-sm',
        text: '正式发布作业给学生',
        on: {
          click: async () => {
            pubBtn.disabled = true;
            try {
              await S.publishHomework(hw.id, hw.revision);
              showToast('作业已发布');
              renderCurrentView();
            } catch (err) {
              showToast(formatError(err), true);
            } finally {
              pubBtn.disabled = false;
            }
          }
        }
      });
      detailCard.appendChild(noticeBanner('该作业目前为 draft 草稿，学生不可见；点击发布后学生可作答。'));
      detailCard.appendChild(el('div', { className: 'flex-row' }, [pubBtn]));
    } else if (hw.status === 'published') {
      detailCard.appendChild(noticeBanner('作业已发布，等待学生提交作答；未提交前不可提前批改评分。'));
    } else if (hw.status === 'submitted' || hw.status === 'graded') {
      const gd = ensureHwGradeDraft(hw);
      if (gd.error) detailCard.appendChild(noticeBanner(gd.error, 'bad'));

      const confirmedPapers = (papers || []).filter((p) => p.status === 'confirmed');
      const marksWrap = el('div', { className: 'stack-sm' });
      (hw.questions || []).forEach((q, idx) => {
        if (!gd.marksByQ[q.id]) gd.marksByQ[q.id] = { earnedScore: '', note: '' };
        const qDraft = gd.marksByQ[q.id];
        const qBox = el('div', { className: 'record-row stack-sm' }, [
          el('strong', { text: `第 ${idx + 1} 题（满分 ${q.maxScore} 分）· ${q.knowledgeTitle || q.knowledgeId}` }),
          el('div', { text: q.prompt }),
          el('div', {
            className: 'fineprint',
            text: `学生选择：${q.selectedOption !== undefined && q.selectedOption !== null && q.options[q.selectedOption] !== undefined ? `选项 ${String.fromCharCode(65 + q.selectedOption)}: ${q.options[q.selectedOption]}` : '未选'}`
          }),
          el('div', { className: 'memory-box', text: `学生书面/文本过程（workText）：${q.workText || '（未填写文本过程）'}` })
        ]);
        if (hw.status === 'submitted') {
          const scoreIn = el('input', {
            type: 'number',
            step: '0.5',
            min: '0',
            max: String(q.maxScore),
            className: 'input',
            'data-testid': `hw-mark-score-${idx}`,
            value: qDraft.earnedScore,
            placeholder: `0 - ${q.maxScore}（支持零分/部分分）`,
            on: {
              input: () => {
                qDraft.earnedScore = scoreIn.value;
                qDraft.dirty = true;
                if (gd.error) gd.requestId = S.makeUuid();
              }
            }
          });
          const noteIn = el('input', {
            type: 'text',
            className: 'input',
            maxlength: 500,
            'data-testid': `hw-mark-note-${idx}`,
            value: qDraft.note,
            placeholder: '单题批语（仅老师与学生可见）',
            on: {
              input: () => {
                qDraft.note = noteIn.value;
                qDraft.dirty = true;
                if (gd.error) gd.requestId = S.makeUuid();
              }
            }
          });
          qBox.appendChild(el('div', { className: 'paper-item-fields' }, [
            el('div', {}, [el('label', { text: '实得分数' }), scoreIn]),
            el('div', { className: 'field-wide' }, [el('label', { text: '单题批语' }), noteIn])
          ]));
        } else {
          qBox.appendChild(el('div', {
            className: 'fineprint',
            text: `批改得分：${q.earnedScore ?? '—'} / ${q.maxScore} · 批语：${q.teacherNote || '无'}`
          }));
        }
        marksWrap.appendChild(qBox);
      });
      detailCard.appendChild(marksWrap);

      if (hw.status === 'submitted') {
        const feedbackIn = el('textarea', {
          id: 'hw-grade-feedback',
          className: 'textarea',
          maxlength: 2000,
          placeholder: '必填：教师私密批改反馈 feedback（仅老师与学生可见，严格不向家长开放）',
          on: {
            input: () => {
              gd.feedback = feedbackIn.value;
              gd.dirty = true;
              if (gd.error) gd.requestId = S.makeUuid();
            }
          }
        });
        feedbackIn.value = gd.feedback;

        const familyIn = el('textarea', {
          id: 'hw-grade-family-summary',
          className: 'textarea',
          maxlength: 300,
          placeholder: '家长可见摘要 familySummary（仅填写可公开给家长查看的表扬/建议，不含答案与细节）',
          on: {
            input: () => {
              gd.familySummary = familyIn.value;
              gd.dirty = true;
              if (gd.error) gd.requestId = S.makeUuid();
            }
          }
        });
        familyIn.value = gd.familySummary;

        const paperRefSelect = el('select', {
          id: 'hw-grade-paper-ref',
          className: 'select',
          on: {
            change: () => {
              gd.paperId = paperRefSelect.value;
              if (gd.error) gd.requestId = S.makeUuid();
            }
          }
        }, [
          el('option', { value: '', text: '不关联已确认线下纸卷' }),
          ...confirmedPapers.map((cp) => el('option', {
            value: cp.id,
            selected: gd.paperId === cp.id,
            text: `${cp.title} (${cp.kind})`
          }))
        ]);
        paperRefSelect.value = gd.paperId || '';

        const submitGradeBtn = el('button', {
          type: 'button',
          id: 'btn-hw-grade-submit',
          className: 'btn btn-primary btn-sm',
          text: '确认提交人工批改',
          on: {
            click: async () => {
              const marks = [];
              for (let i = 0; i < (hw.questions || []).length; i += 1) {
                const q = hw.questions[i];
                const rawVal = gd.marksByQ[q.id] ? gd.marksByQ[q.id].earnedScore : '';
                if (rawVal === '' || rawVal === null || rawVal === undefined) {
                  gd.error = `请填写第 ${i + 1} 题的实得分数（可填 0）。`;
                  renderCurrentView();
                  return;
                }
                const num = Math.round(Number(rawVal) * 100) / 100;
                if (!Number.isFinite(num) || num < 0 || num > q.maxScore) {
                  gd.error = `第 ${i + 1} 题实得分数须在 0 到 ${q.maxScore} 之间。`;
                  renderCurrentView();
                  return;
                }
                marks.push({
                  questionId: q.id,
                  earnedScore: num,
                  note: (gd.marksByQ[q.id] && gd.marksByQ[q.id].note) || ''
                });
              }
              if (!gd.feedback.trim()) {
                gd.error = '请填写教师批改反馈（feedback 不可为空）。';
                renderCurrentView();
                return;
              }
              submitGradeBtn.disabled = true;
              try {
                await S.gradeHomework(hw.id, {
                  revision: hw.revision,
                  requestId: gd.requestId,
                  marks,
                  feedback: gd.feedback.trim(),
                  familySummary: gd.familySummary.trim(),
                  paperId: gd.paperId || null,
                  confirmed: true
                });
                state.hwGradeDrafts.delete(hw.id);
                showToast('作业人工批改已提交');
                renderCurrentView();
              } catch (err) {
                gd.error = formatError(err, '批改提交失败');
                renderCurrentView();
              } finally {
                submitGradeBtn.disabled = false;
              }
            }
          }
        });

        const refreshRevBtn = el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          'data-testid': 'btn-hw-grade-refresh-rev',
          text: '刷新修订号并保留批改草稿',
          on: {
            click: async () => {
              try {
                const latest = await S.getHomework(hw.id);
                gd.requestId = S.makeUuid();
                gd.error = `已刷新作业修订号 rev=${latest.revision}，已保留您填写的分数与反馈，可直接重新提交。`;
                renderCurrentView();
              } catch (err) {
                gd.error = formatError(err);
                renderCurrentView();
              }
            }
          }
        });

        detailCard.appendChild(el('label', { text: '教师详细反馈 feedback（仅师生可见）', for: 'hw-grade-feedback' }));
        detailCard.appendChild(feedbackIn);
        detailCard.appendChild(el('label', { text: '家长公开摘要 familySummary（同步至家长只读档案）', for: 'hw-grade-family-summary' }));
        detailCard.appendChild(familyIn);
        detailCard.appendChild(el('label', { text: '关联已确认线下纸卷（可选）', for: 'hw-grade-paper-ref' }));
        detailCard.appendChild(paperRefSelect);
        detailCard.appendChild(el('div', { className: 'flex-row' }, [
          submitGradeBtn,
          gd.error ? refreshRevBtn : null
        ]));
      } else {
        // Graded summary view
        detailCard.appendChild(el('div', { className: 'notice-banner ok' }, [
          el('div', { text: `总分：${hw.result && hw.result.score ? S.formatScoreObj(hw.result.score) : '已批改'}` }),
          el('div', { text: `教师反馈（师生）：${hw.feedback || '—'}` }),
          el('div', { text: `家长公开摘要：${hw.familySummary || '（未填家长摘要）'}` })
        ]));
      }
    }

    container.replaceChildren(createCard, listCard, detailCard);
  }

  // Teacher Paper & Ability Observation Pane
  function ensurePaperDraft(paper) {
    if (!state.paperDrafts.has(paper.id)) {
      state.paperDrafts.set(paper.id, {
        title: paper.title || '',
        items: Array.isArray(paper.items) ? paper.items.map((it) => ({ ...it })) : [],
        error: '',
        dirty: false
      });
    }
    return state.paperDrafts.get(paper.id);
  }

  function makeEmptyPaperItem(kind, nextIndex) {
    if (kind === 'ability_observation') {
      return {
        questionNo: String(nextIndex),
        parentNo: null,
        prompt: '',
        qtype: 'observation',
        mappingLevel: 'chapter',
        scopeText: '一元一次方程章节',
        knowledgeId: null,
        maxScore: null,
        earnedScore: null,
        observationLevel: 2,
        note: '',
        reviewed: true
      };
    }
    return {
      questionNo: String(nextIndex),
      parentNo: null,
      prompt: '',
      qtype: 'solution',
      mappingLevel: 'chapter',
      scopeText: '一元一次方程章节',
      knowledgeId: null,
      maxScore: 5,
      earnedScore: 0,
      observationLevel: null,
      note: '',
      reviewed: true
    };
  }

  async function renderTeacherPapersPane(container, studentId) {
    let papers;
    let uploads;
    let knowledgeList;
    try {
      [papers, uploads, knowledgeList] = await Promise.all([
        S.listPapers(studentId),
        S.listUploads(studentId),
        S.getKnowledge(state.subject)
      ]);
    } catch (err) {
      container.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    if (!state.paperCreateDraft) {
      state.paperCreateDraft = {
        subject: state.subject,
        title: '',
        kind: 'scored_paper',
        uploadId: '',
        ocrRunId: '',
        requestId: S.makeUuid(),
        error: ''
      };
    }
    const pdCreate = state.paperCreateDraft;
    const confirmedUploads = (uploads || []).filter((u) => u.status === 'confirmed');

    const createCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '新建线下纸卷评分 / 0–3 级能力观察记录' }),
        subjectSelectorNode()
      ]),
      el('p', { className: 'muted-text', text: 'scored_paper 统计真实分数与部分分；ability_observation 严格保留 0–3 级频次，不伪造折算百分制。' })
    ]);
    if (pdCreate.error) createCard.appendChild(noticeBanner(pdCreate.error, 'bad'));

    const pTitleIn = el('input', {
      id: 'paper-create-title',
      className: 'input',
      type: 'text',
      placeholder: '例：期中线下错题面批记录 / 课堂能力观察',
      value: pdCreate.title,
      on: { input: () => { pdCreate.title = pTitleIn.value; } }
    });
    const pKindSelect = el('select', {
      id: 'paper-create-kind',
      className: 'select',
      on: { change: () => { pdCreate.kind = pKindSelect.value; } }
    }, [
      el('option', { value: 'scored_paper', selected: pdCreate.kind === 'scored_paper', text: '线下纸卷评分 (scored_paper)' }),
      el('option', { value: 'ability_observation', selected: pdCreate.kind === 'ability_observation', text: '0–3 级能力观察 (ability_observation)' })
    ]);
    pKindSelect.value = pdCreate.kind;

    const pUploadSelect = el('select', {
      id: 'paper-create-upload',
      className: 'select',
      on: {
        change: () => {
          pdCreate.uploadId = pUploadSelect.value;
          const matched = confirmedUploads.find((u) => u.id === pdCreate.uploadId);
          pdCreate.ocrRunId = matched && matched.ocrRunId ? matched.ocrRunId : '';
        }
      }
    }, [
      el('option', { value: '', text: '无附件（纯线下手工录入）' }),
      ...confirmedUploads.map((u) => el('option', {
        value: u.id,
        selected: pdCreate.uploadId === u.id,
        text: `已核对图片 ${u.id.slice(0, 8)} (${u.ocrStatus})`
      }))
    ]);
    pUploadSelect.value = pdCreate.uploadId || '';

    const pCreateBtn = el('button', {
      type: 'button',
      id: 'btn-paper-create',
      className: 'btn btn-primary btn-sm',
      text: '新建纸卷/观察草稿',
      on: {
        click: async () => {
          if (!pdCreate.title.trim()) {
            pdCreate.error = '请输入纸卷或观察记录标题。';
            renderCurrentView();
            return;
          }
          pCreateBtn.disabled = true;
          try {
            const created = await S.createPaper({
              studentId,
              subject: state.subject,
              title: pdCreate.title.trim(),
              kind: pdCreate.kind,
              uploadId: pdCreate.uploadId || null,
              ocrRunId: pdCreate.ocrRunId || null,
              requestId: pdCreate.requestId
            });
            state.selectedPaperId = created.id;
            state.paperCreateDraft = null;
            showToast('线下记录草稿已创建');
            renderCurrentView();
          } catch (err) {
            pdCreate.error = formatError(err, '创建记录失败');
            renderCurrentView();
          } finally {
            pCreateBtn.disabled = false;
          }
        }
      }
    });

    createCard.appendChild(el('div', { className: 'paper-item-fields' }, [
      el('div', { className: 'field-wide' }, [el('label', { text: '记录标题', for: 'paper-create-title' }), pTitleIn]),
      el('div', {}, [el('label', { text: '评估口径', for: 'paper-create-kind' }), pKindSelect]),
      el('div', {}, [el('label', { text: '关联已核对原图（可选）', for: 'paper-create-upload' }), pUploadSelect])
    ]));
    createCard.appendChild(el('div', { className: 'flex-row' }, [pCreateBtn]));

    const listCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '线下记录清单与明细编辑' }),
        buildExportsBar([
          { kind: 'papers', label: '阅卷清单', params: { studentId } },
          { kind: 'paper-summaries', label: '家长安全摘要', params: { studentId } }
        ])
      ])
    ]);

    if (papers.length === 0) {
      listCard.appendChild(noticeBanner('当前学生暂无纸卷或能力观察记录。'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    if (!state.selectedPaperId || !papers.some((p) => p.id === state.selectedPaperId)) {
      state.selectedPaperId = papers[0].id;
    }

    listCard.appendChild(el('div', { className: 'flex-row' }, papers.map((p) => el('button', {
      type: 'button',
      className: `btn btn-sm ${p.id === state.selectedPaperId ? 'btn-primary' : 'btn-secondary'}`,
      'data-paper-id': p.id,
      text: `${p.title} · ${p.kind === 'ability_observation' ? '能力观察' : '纸卷'} (${p.status})`,
      on: {
        click: () => {
          state.selectedPaperId = p.id;
          renderCurrentView();
        }
      }
    }))));

    let paper;
    try {
      paper = await S.getPaper(state.selectedPaperId);
    } catch (err) {
      listCard.appendChild(noticeBanner(formatError(err), 'bad'));
      container.replaceChildren(createCard, listCard);
      return;
    }

    let paperKnowledge = knowledgeList;
    if (paper.subject !== state.subject) {
      try {
        paperKnowledge = await S.getKnowledge(paper.subject);
      } catch (_err) {
        paperKnowledge = [];
      }
    }
    const reviewedKnowledge = paperKnowledge.filter((k) => k.reviewStatus === 'human_reviewed' || k.reviewed);

    const draft = ensurePaperDraft(paper);
    const isEditable = paper.status === 'draft';

    const detailCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: `${paper.title}（${paper.kind === 'ability_observation' ? '0–3 能力观察' : '纸卷评分'} · ${paper.status} · rev ${paper.revision}）` }),
          el('div', { className: 'fineprint', text: `来源：${paper.source} · 内容渠道：${paper.contentOrigin} · 算法版本：${paper.report ? paper.report.algorithmVersion : 'v1'}` })
        ]),
        el('span', { className: badgeClassForStatus(paper.status), text: paper.status })
      ]),
      buildExportsBar([
        { kind: 'paper', label: '明细与核对记录', params: { id: paper.id } },
        paper.status === 'confirmed'
          ? { kind: 'paper-report', label: '已确认正式报告', params: { id: paper.id } }
          : null
      ].filter(Boolean), [
        {
          label: '导出 JSON',
          onClick: () => S.downloadJson(`paper-${paper.id}.json`, paper)
        },
        {
          label: '导出 CSV',
          onClick: () => S.downloadCsv(`paper-${paper.id}.csv`, [
            ['paperId', 'title', 'kind', 'status', 'source', 'questionNo', 'prompt', 'mappingLevel', 'scopeText', 'maxScore', 'earnedScore', 'observationLevel', 'note'],
            ...(paper.items || []).map((it) => [
              paper.id,
              paper.title,
              paper.kind,
              paper.status,
              paper.source,
              it.questionNo,
              it.prompt,
              it.mappingLevel,
              it.scopeText || '',
              it.maxScore ?? '',
              it.earnedScore ?? '',
              it.observationLevel ?? '',
              it.note || ''
            ])
          ])
        }
      ])
    ]);

    if (draft.error) detailCard.appendChild(noticeBanner(draft.error, 'bad'));

    if (!isEditable) {
      const rep = paper.report || {};
      detailCard.appendChild(noticeBanner(
        paper.kind === 'ability_observation'
          ? `已确认归档（不可修改）· 能力观察分布：${formatObservationCounts(rep.observationCounts)}`
          : `已确认归档（不可修改）· 卷面总分：${rep.score ? S.formatScoreObj(rep.score) : '—'}`,
        'ok'
      ));
      (paper.items || []).forEach((it) => {
        detailCard.appendChild(el('div', { className: 'record-row' }, [
          el('strong', { text: `题号 ${it.questionNo}（${it.mappingLevel}${it.scopeText ? ` · ${it.scopeText}` : ''}）` }),
          el('div', { text: it.prompt }),
          el('div', {
            className: 'fineprint',
            text: paper.kind === 'ability_observation'
              ? `观察等级：${it.observationLevel} 级 · 批注：${it.note || '无'}`
              : `得分：${it.earnedScore} / ${it.maxScore} · 批注：${it.note || '无'}`
          })
        ]));
      });
      container.replaceChildren(createCard, listCard, detailCard);
      return;
    }

    const pEditTitleIn = el('input', {
      id: 'paper-edit-title',
      className: 'input',
      type: 'text',
      value: draft.title,
      on: { input: () => { draft.title = pEditTitleIn.value; draft.dirty = true; } }
    });
    detailCard.appendChild(el('label', { text: '纸卷/记录标题', for: 'paper-edit-title' }));
    detailCard.appendChild(pEditTitleIn);

    const itemsWrap = el('div', { className: 'stack-sm' });
    draft.items.forEach((it, idx) => {
      const qNoIn = el('input', {
        className: 'input',
        type: 'text',
        value: it.questionNo || '',
        placeholder: '如 1 或 21(1)',
        on: { input: () => { it.questionNo = qNoIn.value; draft.dirty = true; } }
      });
      const qtypeSelect = el('select', {
        className: 'select',
        disabled: paper.kind === 'ability_observation',
        on: { change: () => { it.qtype = qtypeSelect.value; draft.dirty = true; } }
      }, paper.kind === 'ability_observation'
        ? [el('option', { value: 'observation', selected: true, text: '能力观察 (observation)' })]
        : [
            el('option', { value: 'choice', selected: it.qtype === 'choice', text: '选择题 (choice)' }),
            el('option', { value: 'fill', selected: it.qtype === 'fill', text: '填空题 (fill)' }),
            el('option', { value: 'solution', selected: it.qtype === 'solution', text: '解答题 (solution)' })
          ]);

      const mappingSelect = el('select', {
        className: 'select',
        on: {
          change: () => {
            it.mappingLevel = mappingSelect.value;
            if (it.mappingLevel !== 'knowledge') it.knowledgeId = null;
            draft.dirty = true;
            renderCurrentView();
          }
        }
      }, [
        el('option', { value: 'knowledge', selected: it.mappingLevel === 'knowledge', text: '对应具体知识点' }),
        el('option', { value: 'chapter', selected: it.mappingLevel === 'chapter', text: '仅章节范围' }),
        el('option', { value: 'unresolved', selected: it.mappingLevel === 'unresolved', text: '暂未匹配范围' })
      ]);
      mappingSelect.value = it.mappingLevel || 'chapter';

      const kSelect = el('select', {
        className: 'select',
        disabled: it.mappingLevel !== 'knowledge',
        on: { change: () => { it.knowledgeId = kSelect.value || null; draft.dirty = true; } }
      }, [
        el('option', { value: '', text: '-- 选择已审核知识点 --' }),
        ...reviewedKnowledge.map((k) => el('option', {
          value: k.id,
          selected: it.knowledgeId === k.id,
          text: `${k.title} (${k.id})`
        }))
      ]);
      if (it.mappingLevel === 'knowledge' && !it.knowledgeId && reviewedKnowledge[0]) {
        it.knowledgeId = reviewedKnowledge[0].id;
      }
      kSelect.value = it.knowledgeId || '';

      const scopeIn = el('input', {
        className: 'input',
        type: 'text',
        value: it.scopeText || '',
        'data-testid': `paper-item-scope-${idx}`,
        placeholder: '章节或范围描述（选 knowledge 时自动带出）',
        on: { input: () => { it.scopeText = scopeIn.value; draft.dirty = true; } }
      });

      const promptIn = el('input', {
        className: 'input',
        type: 'text',
        value: it.prompt || '',
        placeholder: '题干摘要 / 观察项目描述',
        'data-testid': `paper-item-prompt-${idx}`,
        on: { input: () => { it.prompt = promptIn.value; draft.dirty = true; } }
      });

      const noteIn = el('input', {
        className: 'input',
        type: 'text',
        value: it.note || '',
        placeholder: '人工批注与面批建议',
        'data-testid': `paper-item-note-${idx}`,
        on: { input: () => { it.note = noteIn.value; draft.dirty = true; } }
      });

      const revCb = el('input', {
        type: 'checkbox',
        checked: Boolean(it.reviewed),
        on: { change: () => { it.reviewed = revCb.checked; draft.dirty = true; } }
      });

      const fields = [
        el('div', {}, [el('label', { text: '题号/序号' }), qNoIn]),
        el('div', {}, [el('label', { text: '题型' }), qtypeSelect]),
        el('div', {}, [el('label', { text: '归属层级' }), mappingSelect]),
        el('div', {}, [el('label', { text: '知识点' }), kSelect]),
        el('div', {}, [el('label', { text: '章节/范围文本' }), scopeIn])
      ];

      if (paper.kind === 'ability_observation') {
        const obsSelect = el('select', {
          className: 'select',
          'data-testid': `paper-item-obs-${idx}`,
          on: { change: () => { it.observationLevel = Number(obsSelect.value); draft.dirty = true; } }
        }, [
          el('option', { value: '0', selected: it.observationLevel === 0, text: '0级：未观察到稳定表现' }),
          el('option', { value: '1', selected: it.observationLevel === 1, text: '1级：初步接触需提示' }),
          el('option', { value: '2', selected: it.observationLevel === 2, text: '2级：独立基本达成' }),
          el('option', { value: '3', selected: it.observationLevel === 3, text: '3级：迁移熟练稳固' })
        ]);
        obsSelect.value = String(it.observationLevel ?? 2);
        fields.push(el('div', {}, [el('label', { text: '能力观察等级 (0–3)' }), obsSelect]));
      } else {
        const maxIn = el('input', {
          className: 'input',
          type: 'number',
          step: '0.5',
          min: '0.5',
          value: it.maxScore !== null && it.maxScore !== undefined ? String(it.maxScore) : '',
          on: { input: () => { it.maxScore = maxIn.value === '' ? null : Number(maxIn.value); draft.dirty = true; } }
        });
        const earnedIn = el('input', {
          className: 'input',
          type: 'number',
          step: '0.5',
          min: '0',
          'data-testid': `paper-item-earned-${idx}`,
          value: it.earnedScore !== null && it.earnedScore !== undefined ? String(it.earnedScore) : '',
          on: { input: () => { it.earnedScore = earnedIn.value === '' ? null : Number(earnedIn.value); draft.dirty = true; } }
        });
        fields.push(el('div', {}, [el('label', { text: '满分' }), maxIn]));
        fields.push(el('div', {}, [el('label', { text: '实得分' }), earnedIn]));
      }

      fields.push(el('div', { className: 'field-wide' }, [el('label', { text: '题目摘要 / 观察内容' }), promptIn]));
      fields.push(el('div', { className: 'field-wide' }, [el('label', { text: '批注与线下讲评要点' }), noteIn]));

      itemsWrap.appendChild(el('div', { className: 'paper-item-form stack-sm' }, [
        el('div', { className: 'flex-between' }, [
          el('strong', { text: `条目 #${idx + 1}` }),
          el('div', { className: 'flex-row' }, [
            el('label', { className: 'checkline' }, [revCb, el('span', { text: '已人工核对' })]),
            el('button', {
              type: 'button',
              className: 'btn btn-danger btn-sm',
              text: '删除',
              on: {
                click: () => {
                  draft.items.splice(idx, 1);
                  draft.dirty = true;
                  renderCurrentView();
                }
              }
            })
          ])
        ]),
        el('div', { className: 'paper-item-fields' }, fields)
      ]));
    });

    const addItemBtn = el('button', {
      type: 'button',
      id: 'btn-paper-add-item',
      className: 'btn btn-secondary btn-sm',
      text: '+ 添加条目',
      on: {
        click: () => {
          draft.items.push(makeEmptyPaperItem(paper.kind, draft.items.length + 1));
          draft.dirty = true;
          renderCurrentView();
        }
      }
    });

    const buildNormalizedItems = () => draft.items.map((it) => ({
      questionNo: String(it.questionNo || '').trim(),
      parentNo: it.parentNo || null,
      prompt: String(it.prompt || '').trim(),
      qtype: paper.kind === 'ability_observation' ? 'observation' : (it.qtype || 'solution'),
      mappingLevel: it.mappingLevel || 'chapter',
      scopeText: String(it.scopeText || ''),
      knowledgeId: it.mappingLevel === 'knowledge' ? (it.knowledgeId || null) : null,
      maxScore: paper.kind === 'ability_observation' ? null : (it.maxScore !== null && it.maxScore !== '' ? Number(it.maxScore) : null),
      earnedScore: paper.kind === 'ability_observation' ? null : (it.earnedScore !== null && it.earnedScore !== '' ? Number(it.earnedScore) : null),
      observationLevel: paper.kind === 'ability_observation' ? Number(it.observationLevel ?? 0) : null,
      note: String(it.note || ''),
      reviewed: Boolean(it.reviewed)
    }));

    const savePaperBtn = el('button', {
      type: 'button',
      id: 'btn-paper-save',
      className: 'btn btn-secondary btn-sm',
      text: '保存纸卷草稿',
      on: {
        click: async () => {
          if (draft.items.length === 0) {
            draft.error = '请至少保留 1 条纸卷或观察项目。';
            renderCurrentView();
            return;
          }
          savePaperBtn.disabled = true;
          try {
            const saved = await S.patchPaper(paper.id, {
              revision: paper.revision,
              title: draft.title.trim() || paper.title,
              items: buildNormalizedItems()
            });
            state.paperDrafts.delete(paper.id);
            state.selectedPaperId = saved.id;
            showToast('纸卷草稿已保存');
            renderCurrentView();
          } catch (err) {
            draft.error = formatError(err, '保存草稿失败');
            renderCurrentView();
          } finally {
            savePaperBtn.disabled = false;
          }
        }
      }
    });

    const confirmPaperBtn = el('button', {
      type: 'button',
      id: 'btn-paper-confirm',
      className: 'btn btn-primary btn-sm',
      text: '确认归档（不可逆，计入成长与家长摘要）',
      on: {
        click: async () => {
          if (draft.items.length === 0) {
            draft.error = '请先添加并保存至少 1 条记录，再确认归档。';
            renderCurrentView();
            return;
          }
          confirmPaperBtn.disabled = true;
          try {
            let current = paper;
            if (draft.dirty) {
              current = await S.patchPaper(paper.id, {
                revision: paper.revision,
                title: draft.title.trim() || paper.title,
                items: buildNormalizedItems()
              });
            }
            const confirmed = await S.confirmPaper(current.id, current.revision);
            state.paperDrafts.delete(paper.id);
            state.selectedPaperId = confirmed.id;
            showToast('已确认归档并同步摘要');
            renderCurrentView();
          } catch (err) {
            draft.error = formatError(err, '确认归档失败');
            renderCurrentView();
          } finally {
            confirmPaperBtn.disabled = false;
          }
        }
      }
    });

    detailCard.appendChild(itemsWrap);
    detailCard.appendChild(el('div', { className: 'flex-row' }, [addItemBtn, savePaperBtn, confirmPaperBtn]));

    container.replaceChildren(createCard, listCard, detailCard);
  }

  async function renderTeacherDispatch(stage) {
    const studentId = state.studentId;
    if (!studentId) {
      stage.replaceChildren(el('section', { className: 'card' }, [
        noticeBanner('暂无绑定学生，无法操作学习包、作业或纸卷。')
      ]));
      return;
    }

    const subTabBar = el('section', { className: 'card flex-between' }, [
      el('div', {}, [
        el('h1', { text: `教师辅导与线下反馈 · ${getSelectedStudentName()}` }),
        el('p', { className: 'muted-text', text: '所有修改携带修订号 revision 并发控制；发生冲突或断网均保留当前草稿。' })
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          className: `btn btn-sm ${state.teacherTab === 'packs' ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': 'tab-teacher-packs',
          text: '1. 学习包审阅',
          on: { click: () => { state.teacherTab = 'packs'; renderCurrentView(); } }
        }),
        el('button', {
          type: 'button',
          className: `btn btn-sm ${state.teacherTab === 'homeworks' ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': 'tab-teacher-homeworks',
          text: '2. 作业布置与批改',
          on: { click: () => { state.teacherTab = 'homeworks'; renderCurrentView(); } }
        }),
        el('button', {
          type: 'button',
          className: `btn btn-sm ${state.teacherTab === 'papers' ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': 'tab-teacher-papers',
          text: '3. 线下纸卷 / 0–3 观察',
          on: { click: () => { state.teacherTab = 'papers'; renderCurrentView(); } }
        })
      ])
    ]);

    const bodyPane = el('div', { className: 'stack-md' }, [
      el('section', { className: 'card' }, [el('p', { text: '正在加载工作区数据…' })])
    ]);

    stage.replaceChildren(scenarioBannerNode(), subTabBar, bodyPane);

    if (state.teacherTab === 'homeworks') {
      await renderTeacherHomeworksPane(bodyPane, studentId);
    } else if (state.teacherTab === 'papers') {
      await renderTeacherPapersPane(bodyPane, studentId);
    } else {
      await renderTeacherPacksPane(bodyPane, studentId);
    }
  }

  // Teacher Reviews & OCR Pane
  async function renderTeacherReviews(stage) {
    const studentId = state.studentId;
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载审核队列与拍图记录…' })]));

    let queue;
    let uploads = [];
    try {
      const tasks = [S.getReviewQueue()];
      if (studentId) tasks.push(S.listUploads(studentId));
      const res = await Promise.all(tasks);
      queue = res[0];
      uploads = res[1] || [];
    } catch (err) {
      stage.replaceChildren(el('section', { className: 'card stack-sm' }, [
        noticeBanner(formatError(err), 'bad'),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: '重试', on: { click: renderCurrentView } })
      ]));
      return;
    }

    const reviewCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: '题库内容审核与自动校验核对' }),
          el('p', { className: 'muted-text', text: '自动校验（automatedCheck）仅作机器格式提示，不替代教师人工审核签发。' })
        ]),
        buildExportsBar([
          { kind: 'content', label: '讲义与审核队列', params: {} },
          { kind: 'knowledge', label: '知识点目录', params: { subject: state.subject } }
        ])
      ])
    ]);

    if (!Array.isArray(queue) || queue.length === 0) {
      reviewCard.appendChild(noticeBanner('当前审核队列为空。'));
    } else {
      queue.forEach((item) => {
        const isReviewed = item.reviewStatus === 'human_reviewed' || Boolean(item.reviewedBy || item.reviewed_by);
        const btn = el('button', {
          type: 'button',
          className: `btn btn-sm ${isReviewed ? 'btn-secondary' : 'btn-primary'}`,
          'data-testid': `btn-confirm-content-${item.id}`,
          disabled: isReviewed,
          text: isReviewed ? '已人工审核确认' : '人工审核并确认发布',
          on: {
            click: async () => {
              btn.disabled = true;
              try {
                await S.confirmContentReview(item.id, item.version);
                showToast(`已确认审核 ${item.title}`);
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
                btn.disabled = false;
              }
            }
          }
        });

        const itemBox = el('div', { className: 'record-row stack-sm' }, [
          el('div', { className: 'flex-between' }, [
            el('strong', { text: `${item.title} · ${S.subjectLabel(item.subject)} (v${item.version})` }),
            el('span', { className: badgeClassForStatus(item.reviewStatus || (isReviewed ? 'human_reviewed' : 'pending_human')), text: item.reviewStatus || (isReviewed ? 'human_reviewed' : 'pending_human') })
          ]),
          el('div', { className: 'fineprint', text: `来源：${item.source || '—'} · 讲解：${(item.explanation || '').slice(0, 100)}…` }),
          el('div', { className: 'flex-row' }, [
            btn,
            el('a', {
              className: 'export-link',
              href: S.exportUrl('content', { id: item.id }),
              target: '_blank',
              rel: 'noopener noreferrer',
              text: '🖨 导出该条讲义 A4'
            })
          ])
        ]);
        reviewCard.appendChild(itemBox);
      });
    }

    const uploadsCard = buildUploadOcrSection(studentId, uploads);
    stage.replaceChildren(reviewCard, uploadsCard);
  }

  function buildUploadOcrSection(studentId, uploads) {
    const card = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: '拍图上传与 OCR 文本人工核对' }),
          el('p', { className: 'muted-text', text: '仅支持 PNG/JPEG 且小于 2 MiB；OCR 识别不可用时仍可直接上传并手工录入核对文本。' })
        ]),
        studentId ? buildExportsBar([{ kind: 'uploads', label: '图片核对清单', params: { studentId } }]) : null
      ])
    ]);

    if (!studentId) {
      card.appendChild(noticeBanner('未选定学生，暂无法操作图片上传。'));
      return card;
    }

    if (state.capabilities && state.capabilities.ocr && !state.capabilities.ocr.available) {
      card.appendChild(unavailablePanel('OCR 自动识图引擎', state.capabilities.ocr.reason || '当前本地未配置 OCR 引擎'));
    }

    const fileIn = el('input', {
      id: 'upload-image-file',
      type: 'file',
      accept: 'image/png,image/jpeg'
    });
    const upBtn = el('button', {
      type: 'button',
      id: 'btn-upload-image',
      className: 'btn btn-secondary btn-sm',
      text: '上传试卷/手写图片',
      on: {
        click: async () => {
          const f = fileIn.files && fileIn.files[0];
          if (!f) {
            showToast('请先选择 PNG 或 JPEG 图片', true);
            return;
          }
          if (!['image/png', 'image/jpeg'].includes(f.type)) {
            showToast('仅支持 PNG 或 JPEG 格式', true);
            return;
          }
          upBtn.disabled = true;
          try {
            const buf = await f.arrayBuffer();
            const created = await S.uploadImage(studentId, buf, f.type);
            state.selectedUploadId = created.id;
            showToast('图片上传成功');
            renderCurrentView();
          } catch (err) {
            showToast(formatError(err), true);
          } finally {
            upBtn.disabled = false;
          }
        }
      }
    });
    card.appendChild(el('div', { className: 'flex-row' }, [fileIn, upBtn]));

    if (!uploads || uploads.length === 0) {
      card.appendChild(noticeBanner('暂无有效期内拍图上传记录。'));
      return card;
    }

    uploads.forEach((u) => {
      const reviewTextIn = el('textarea', {
        className: 'textarea',
        maxlength: 10000,
        placeholder: '人工核对后的作答或题干文本'
      });
      reviewTextIn.value = u.correctedText || '';

      const actions = [
        el('a', {
          className: 'export-link',
          href: S.exportUrl('upload', { id: u.id }),
          target: '_blank',
          rel: 'noopener noreferrer',
          text: '🖨 导出图片核对记录'
        }),
        el('a', {
          className: 'export-link',
          href: S.exportUrl('ocr-runs', { uploadId: u.id }),
          target: '_blank',
          rel: 'noopener noreferrer',
          text: '🖨 导出 OCR 清单'
        })
      ];

      if (state.user && state.user.role === 'teacher') {
        const ocrBtn = el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          disabled: !(state.capabilities && state.capabilities.ocr && state.capabilities.ocr.available),
          text: '触发 OCR 识别',
          on: {
            click: async () => {
              ocrBtn.disabled = true;
              try {
                const run = await S.recognizeUpload(u.id, { language: 'chi_sim+eng' });
                showToast(`OCR 完成 (${run.status})`);
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
                ocrBtn.disabled = false;
              }
            }
          }
        });
        const confirmUpBtn = el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: '保存并确认人工核对文本',
          on: {
            click: async () => {
              if (!reviewTextIn.value.trim()) {
                showToast('请先填写人工核对文本再确认', true);
                return;
              }
              confirmUpBtn.disabled = true;
              try {
                await S.reviewUpload(u.id, { revision: u.revision, text: reviewTextIn.value.trim(), confirmed: true });
                showToast('已确认核对图片文本');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
                confirmUpBtn.disabled = false;
              }
            }
          }
        });
        actions.push(ocrBtn, confirmUpBtn);
      }

      const delBtn = el('button', {
        type: 'button',
        className: 'btn btn-danger btn-sm',
        text: '删除上传',
        on: {
          click: async () => {
            try {
              await S.deleteUpload(u.id);
              showToast('已删除图片上传记录');
              renderCurrentView();
            } catch (err) {
              showToast(formatError(err), true);
            }
          }
        }
      });
      actions.push(delBtn);

      card.appendChild(el('div', { className: 'record-row stack-sm' }, [
        el('div', { className: 'flex-between' }, [
          el('strong', { text: `图片记录 ${u.id.slice(0, 8)} · ${u.status} · OCR: ${u.ocrStatus}` }),
          el('span', { className: badgeClassForStatus(u.status), text: u.status })
        ]),
        el('img', {
          className: 'paper-preview-img',
          src: `/api/v1/uploads/${encodeURIComponent(u.id)}/image`,
          alt: `学生作答图片 ${u.id}`
        }),
        state.user && state.user.role === 'teacher' ? reviewTextIn : (u.correctedText ? el('pre', { className: 'ocr-raw-pre', text: u.correctedText }) : null),
        el('div', { className: 'flex-row' }, actions)
      ]));
    });

    return card;
  }

  // ---------- PARENT VIEWS (Priority 1, Strict Read-Only Summary Archive) ----------

  async function renderParentWorkspace(stage, isRecordsView) {
    const studentId = state.studentId;
    if (!studentId) {
      stage.replaceChildren(el('section', { className: 'card' }, [
        el('h1', { text: '家长授权查看档案' }),
        noticeBanner('当前家长账号尚未关联任何学生，请联系管理员建立亲子授权绑定关系。')
      ]));
      return;
    }

    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载已授权成长档案与摘要…' })]));

    let growth;
    let paperSummaries;
    let hwSummaries;
    try {
      [growth, paperSummaries, hwSummaries] = await Promise.all([
        S.getGrowth(studentId, { summary: true }),
        S.getPaperSummaries(studentId),
        S.getHomeworkSummaries(studentId)
      ]);
    } catch (err) {
      stage.replaceChildren(el('section', { className: 'card stack-sm' }, [
        noticeBanner(formatError(err), 'bad'),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: '重试', on: { click: renderCurrentView } })
      ]));
      return;
    }

    const privacyCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: `${isRecordsView ? '家校摘要档案' : '孩子成长总览'} · ${getSelectedStudentName()}` }),
          el('p', {
            className: 'muted-text',
            text: '服务端家长权限严格隔离：仅呈现成长摘要、已确认线下记录汇总与教师公开批语（familySummary），不包含作答原图、学生过程稿件、试题答案及教师内部反馈。'
          })
        ]),
        el('span', { className: 'badge badge-real', text: '只读授权边界' })
      ]),
      buildExportsBar([
        { kind: 'growth', label: '成长档案', params: { studentId } },
        { kind: 'homework-summaries', label: '作业公开摘要', params: { studentId } },
        { kind: 'paper-summaries', label: '线下辅导摘要', params: { studentId } }
      ], [
        {
          label: '导出安全摘要 JSON',
          onClick: () => S.downloadJson(`parent-archive-${studentId}.json`, {
            studentId,
            growth,
            homeworkSummaries: hwSummaries,
            paperSummaries
          })
        }
      ])
    ]);

    const summaryStatsCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '本阶段三步与双场景汇总指标' }),
      el('div', { className: 'role-guide-grid' }, [
        el('div', { className: 'record-row' }, [
          el('strong', { text: '已提交闭环测评场次' }),
          el('div', { text: `${Array.isArray(growth.evidence) ? growth.evidence.length : 0} 场` })
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '同范围有效前后对比组' }),
          el('div', { text: `${Array.isArray(growth.comparisons) ? growth.comparisons.length : 0} 组` })
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '已发布独立作业数' }),
          el('div', { text: `${Array.isArray(hwSummaries) ? hwSummaries.length : 0} 份` })
        ]),
        el('div', { className: 'record-row highlight-offline' }, [
          el('strong', { text: '已确认线下纸卷/观察记录' }),
          el('div', { text: `${Array.isArray(paperSummaries) ? paperSummaries.length : 0} 份` })
        ])
      ])
    ]);

    const hwSummaryCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '独立作业情况与教师公开寄语（familySummary）' }),
        el('a', {
          className: 'export-link',
          href: S.exportUrl('homework-summaries', { studentId }),
          target: '_blank',
          rel: 'noopener noreferrer',
          text: '🖨 打印作业摘要 A4'
        })
      ])
    ]);
    if (!hwSummaries || hwSummaries.length === 0) {
      hwSummaryCard.appendChild(noticeBanner('暂无已授权可查看的作业记录。'));
    } else {
      hwSummaries.forEach((item) => {
        hwSummaryCard.appendChild(el('div', { className: 'record-row stack-sm' }, [
          el('div', { className: 'flex-between' }, [
            el('strong', { text: `${item.title} · ${S.subjectLabel(item.subject)}` }),
            el('span', { className: badgeClassForStatus(item.status), text: item.status })
          ]),
          el('div', {
            className: 'fineprint',
            text: `截止：${S.formatTime(item.dueAt)} · 提交：${S.formatTime(item.submittedAt)} · 批改：${S.formatTime(item.gradedAt)}`
          }),
          el('div', {
            className: 'fineprint',
            text: `成绩结果：${item.score ? S.formatScoreObj(item.score) : '待批改或未提交'}`
          }),
          el('div', {
            className: 'memory-box',
            text: `教师家长寄语（familySummary）：${item.familySummary ? item.familySummary : '暂无公开家长寄语'}`
          }),
          item.notice ? el('div', { className: 'fineprint', text: item.notice }) : null
        ]));
      });
    }

    const paperSummaryCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '线下辅导纸卷与能力观察已确认摘要' }),
        el('a', {
          className: 'export-link',
          href: S.exportUrl('paper-summaries', { studentId }),
          target: '_blank',
          rel: 'noopener noreferrer',
          text: '🖨 打印线下摘要 A4'
        })
      ])
    ]);
    if (!paperSummaries || paperSummaries.length === 0) {
      paperSummaryCard.appendChild(noticeBanner('暂无已确认的线下纸卷或能力观察摘要。'));
    } else {
      paperSummaries.forEach((ps) => {
        paperSummaryCard.appendChild(el('div', { className: 'record-row highlight-offline stack-sm' }, [
          el('div', { className: 'flex-between' }, [
            el('strong', { text: `${ps.title} · ${S.subjectLabel(ps.subject)}` }),
            el('span', { className: 'badge badge-real', text: ps.kind === 'ability_observation' ? '能力观察 (0–3级)' : '线下纸卷' })
          ]),
          el('div', {
            className: 'fineprint',
            text: ps.kind === 'ability_observation'
              ? `共 ${ps.itemCount} 项观察 · ${formatObservationCounts(ps.observationCounts)}`
              : `共 ${ps.itemCount} 题 · 真实得分：${ps.score ? S.formatScoreObj(ps.score) : '—'}`
          }),
          el('div', {
            className: 'fineprint',
            text: `确认时间：${S.formatTime(ps.confirmedAt)} · 章节范围匹配：${ps.chapterOnlyCount} 项 · 未匹配知识点：${ps.unresolvedCount} 项`
          }),
          ps.notice ? el('div', { className: 'fineprint', text: ps.notice }) : null
        ]));
      });
    }

    if (isRecordsView) {
      stage.replaceChildren(
        privacyCard,
        hwSummaryCard,
        paperSummaryCard
      );
    } else {
      stage.replaceChildren(
        privacyCard,
        summaryStatsCard,
        buildTopicEvidenceSection(growth, '孩子已测评知识点准确率（无补零）'),
        buildComparisonsSection(growth),
        hwSummaryCard,
        paperSummaryCard
      );
    }
  }

  // ---------- STUDENT VIEWS ----------

  async function renderStudentHome(stage) {
    const studentId = state.studentId || (state.user && state.user.id);
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载三步学习闭环与作业进度…' })]));

    let cycle;
    let homeworks;
    let growth;
    try {
      [cycle, homeworks, growth] = await Promise.all([
        S.getLearningCycle(studentId, state.subject),
        S.listHomeworks(studentId),
        S.getGrowth(studentId)
      ]);
    } catch (err) {
      stage.replaceChildren(el('section', { className: 'card stack-sm' }, [
        noticeBanner(formatError(err), 'bad'),
        el('button', { type: 'button', className: 'btn btn-secondary btn-sm', text: '重试', on: { click: renderCurrentView } })
      ]));
      return;
    }

    const cycleInfo = S.learningCycleStatus(cycle);
    const hero = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: `你好，${getSelectedStudentName()} · ${S.subjectLabel(state.subject)}三步闭环` }),
          el('p', { className: 'muted-text', text: cycleInfo.summary })
        ]),
        subjectSelectorNode()
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          'data-testid': 'student-next-step-btn',
          text: cycleInfo.nextAction === 'pack' || cycleInfo.nextAction === 'practice' || cycleInfo.nextAction === 'wait_pack_approval'
            ? '进入第 2 步：错因学习包'
            : cycleInfo.nextAction === 'retest'
              ? '进入第 3 步：同范围复测'
              : '进入第 1 步：诊断测评',
          on: {
            click: () => {
              if (cycleInfo.nextAction === 'pack' || cycleInfo.nextAction === 'practice' || cycleInfo.nextAction === 'wait_pack_approval') {
                if (cycleInfo.pack) state.activePackId = cycleInfo.pack.id;
                setRoute('pack');
              } else if (cycleInfo.nextAction === 'retest') {
                setRoute('retest');
              } else {
                setRoute('screening');
              }
            }
          }
        }),
        el('button', {
          type: 'button',
          className: 'btn btn-secondary btn-sm',
          text: `独立作业 (${homeworks.filter((h) => h.status === 'published').length} 份待提交)`,
          on: { click: () => setRoute('s_homeworks') }
        })
      ]),
      buildExportsBar([
        { kind: 'growth', label: '我的成长档案', params: { studentId } },
        { kind: 'attempts', label: '测评记录清单', params: { studentId } },
        { kind: 'packs', label: '学习包清单', params: { studentId } },
        { kind: 'homeworks', label: '我的作业清单', params: { studentId } }
      ])
    ]);

    const stepCards = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '三步闭环实时状态' }),
      el('div', { className: 'role-guide-grid' }, [
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 1 步：诊断测评' }),
          el('div', { className: 'fineprint', text: cycleInfo.diagnostic ? `状态：${cycleInfo.diagnostic.status} · ${S.scopeDescription(cycleInfo.diagnostic.scope)}` : '尚未开始' })
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 2 步：学习包与专项练习' }),
          el('div', { className: 'fineprint', text: cycleInfo.pack ? `学习包 ${cycleInfo.pack.status} · 练习 ${cycleInfo.practice ? cycleInfo.practice.status : '待开展'}` : '完成第 1 步后生成' })
        ]),
        el('div', { className: 'record-row' }, [
          el('strong', { text: '第 3 步：同范围复测' }),
          el('div', { className: 'fineprint', text: cycleInfo.retest ? `复测状态：${cycleInfo.retest.status}` : '完成专项练习后可发起' })
        ]),
        el('div', { className: 'record-row highlight-offline' }, [
          el('strong', { text: '作业与线下档案' }),
          el('div', { className: 'fineprint', text: `作业 ${homeworks.length} 份 · 已同步成长证据 ${(growth.evidence || []).length} 条` })
        ])
      ])
    ]);

    stage.replaceChildren(
      scenarioBannerNode(),
      hero,
      stepCards,
      buildTopicEvidenceSection(growth, '我的已测知识点准确率（未测绝不补零）')
    );
  }

  function renderAttemptInteractiveCard(attempt, onSubmitted) {
    if (!state.attemptDrafts.has(attempt.id)) {
      const m = new Map();
      (attempt.questions || []).forEach((q) => {
        if (q.selectedOption !== undefined && q.selectedOption !== null) {
          m.set(q.id, Number(q.selectedOption));
        }
      });
      state.attemptDrafts.set(attempt.id, m);
    }
    const answerMap = state.attemptDrafts.get(attempt.id);

    const card = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: `${S.subjectLabel(attempt.subject)} · ${S.phaseLabel(attempt.phase)}（${attempt.status}）` }),
          el('div', { className: 'fineprint', text: `${S.scopeDescription(attempt.scope)} · ID: ${attempt.id}` })
        ]),
        buildExportsBar([{ kind: 'attempt', label: '导出本次测评报告 A4', params: { id: attempt.id } }])
      ])
    ]);

    if (state.attemptError) {
      card.appendChild(noticeBanner(state.attemptError, 'bad'));
    }

    (attempt.questions || []).forEach((q, idx) => {
      const fs = el('fieldset', { className: 'question-card' }, [
        el('legend', { text: `第 ${idx + 1} 题 · ${q.knowledgeId}${q.isExample ? '（示例）' : ''}` }),
        el('div', { className: 'mb-sm', text: q.prompt })
      ]);
      (q.options || []).forEach((optText, optIdx) => {
        const checked = attempt.status === 'submitted'
          ? q.selectedOption === optIdx
          : answerMap.get(q.id) === optIdx;
        const radio = el('input', {
          type: 'radio',
          name: `q-${attempt.id}-${q.id}`,
          value: String(optIdx),
          disabled: attempt.status === 'submitted',
          checked,
          'data-testid': `attempt-q${idx}-opt${optIdx}`,
          on: {
            change: () => {
              answerMap.set(q.id, optIdx);
            }
          }
        });
        fs.appendChild(el('label', { className: 'option-label' }, [
          radio,
          el('span', { text: `${String.fromCharCode(65 + optIdx)}. ${optText}` })
        ]));
      });
      if (attempt.status === 'submitted') {
        const isOk = Boolean(q.isCorrect);
        fs.appendChild(el('div', { className: `notice-banner mt-sm ${isOk ? 'ok' : 'bad'}` }, [
          el('div', { text: `${isOk ? '作答正确' : '作答有误'} · 正确答案：${q.correctOption !== undefined && q.options[q.correctOption] ? `${String.fromCharCode(65 + q.correctOption)}. ${q.options[q.correctOption]}` : '—'}` }),
          q.rationale ? el('div', { className: 'fineprint', text: `解析：${q.rationale}` }) : null
        ]));
      }
      card.appendChild(fs);
    });

    if (attempt.status !== 'submitted') {
      const submitBtn = el('button', {
        type: 'button',
        id: 'btn-submit-attempt',
        className: 'btn btn-primary',
        text: '提交本次作答',
        on: {
          click: async () => {
            const answers = [];
            for (let i = 0; i < (attempt.questions || []).length; i += 1) {
              const q = attempt.questions[i];
              if (!answerMap.has(q.id)) {
                state.attemptError = `请完成第 ${i + 1} 题后再提交。`;
                renderCurrentView();
                return;
              }
              answers.push({ questionId: q.id, selectedOption: answerMap.get(q.id) });
            }
            submitBtn.disabled = true;
            state.attemptError = '';
            try {
              const submitted = await S.submitAttempt(attempt.id, answers);
              state.attemptDrafts.delete(attempt.id);
              showToast('测评已提交并计入成长统计');
              if (onSubmitted) await onSubmitted(submitted);
              else renderCurrentView();
            } catch (err) {
              // Draft remains preserved in answerMap for recovery
              state.attemptError = formatError(err, '提交失败');
              renderCurrentView();
            } finally {
              submitBtn.disabled = false;
            }
          }
        }
      });
      card.appendChild(el('div', { className: 'flex-row' }, [submitBtn]));
    } else if (attempt.phase === 'diagnostic') {
      const mkPackBtn = el('button', {
        type: 'button',
        id: 'btn-create-pack-from-diag',
        className: 'btn btn-primary btn-sm',
        text: '进入第 2 步：根据本次诊断生成错因学习包',
        on: {
          click: async () => {
            mkPackBtn.disabled = true;
            try {
              const pack = await S.createPack(attempt.id);
              state.activePackId = pack.id;
              showToast('学习包已就绪');
              setRoute('pack');
            } catch (err) {
              showToast(formatError(err), true);
            } finally {
              mkPackBtn.disabled = false;
            }
          }
        }
      });
      card.appendChild(el('div', { className: 'flex-row' }, [mkPackBtn]));
    }
    return card;
  }

  async function renderStudentScreening(stage) {
    const studentId = state.studentId || (state.user && state.user.id);
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载诊断范围与上传记录…' })]));

    let knowledge;
    let attempts;
    let uploads;
    try {
      [knowledge, attempts, uploads] = await Promise.all([
        S.getKnowledge(state.subject),
        S.listAttempts(studentId),
        S.listUploads(studentId)
      ]);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const reviewedTopics = (knowledge || []).filter((k) => k.reviewStatus === 'human_reviewed' || k.reviewed);
    const selectedTopics = new Set(state._diagScopedIds || []);
    const launchCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: `第 1 步：${S.subjectLabel(state.subject)}诊断测评与拍图上传` }),
          el('p', { className: 'muted-text', text: '支持按学科全量或勾选指定知识点进行定向范围诊断（scope 由服务端记录，绝不混淆对比）。' })
        ]),
        subjectSelectorNode()
      ]),
      el('div', { className: 'stack-sm' }, [
        el('strong', { text: '可选：勾选指定知识点做小范围诊断（不选则为学科默认诊断）' }),
        ...reviewedTopics.map((k) => {
          const cb = el('input', {
            type: 'checkbox',
            checked: selectedTopics.has(k.id),
            value: k.id,
            'data-testid': `scope-topic-${k.id}`,
            on: {
              change: () => {
                if (cb.checked) selectedTopics.add(k.id);
                else selectedTopics.delete(k.id);
                state._diagScopedIds = Array.from(selectedTopics);
              }
            }
          });
          return el('label', { className: 'checkline' }, [cb, el('span', { text: `${k.title} (${k.id})` })]);
        })
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          id: 'btn-start-diagnostic',
          className: 'btn btn-primary btn-sm',
          text: '开始新诊断测评',
          on: {
            click: async () => {
              state.attemptError = '';
              try {
                const payload = { studentId, subject: state.subject, phase: 'diagnostic' };
                if (Array.isArray(state._diagScopedIds) && state._diagScopedIds.length > 0) {
                  payload.knowledgeIds = state._diagScopedIds;
                }
                const att = await S.createAttempt(payload);
                state.activeAttemptId = att.id;
                showToast('诊断测评已创建');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
              }
            }
          }
        }),
        ...attempts.filter((a) => a.phase === 'diagnostic').slice(0, 4).map((a) => el('button', {
          type: 'button',
          className: `btn btn-sm ${state.activeAttemptId === a.id ? 'btn-primary' : 'btn-secondary'}`,
          text: `${S.subjectLabel(a.subject)} ${a.status} · ${S.formatTime(a.createdAt)}`,
          on: {
            click: () => {
              state.activeAttemptId = a.id;
              state.attemptError = '';
              renderCurrentView();
            }
          }
        }))
      ])
    ]);

    const blocks = [scenarioBannerNode(), launchCard];
    const openOrActive = state.activeAttemptId || (attempts.find((a) => a.phase === 'diagnostic' && a.subject === state.subject)?.id || '');
    if (openOrActive) {
      try {
        const fullAttempt = await S.getAttempt(openOrActive);
        blocks.push(renderAttemptInteractiveCard(fullAttempt));
      } catch (err) {
        blocks.push(noticeBanner(formatError(err), 'bad'));
      }
    }

    blocks.push(buildUploadOcrSection(studentId, uploads));
    stage.replaceChildren(...blocks);
  }

  async function renderStudentPack(stage) {
    const studentId = state.studentId || (state.user && state.user.id);
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载学习包材料与练习记录…' })]));

    let packs;
    try {
      packs = await S.listPacks(studentId);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    if (!packs || packs.length === 0) {
      stage.replaceChildren(
        scenarioBannerNode(),
        el('section', { className: 'card stack-sm' }, [
          el('h1', { text: '第 2 步：错因学习包' }),
          noticeBanner('尚未生成学习包。请先在第 1 步提交至少一次诊断测评。'),
          el('button', { type: 'button', className: 'btn btn-primary btn-sm', text: '前往第 1 步诊断', on: { click: () => setRoute('screening') } })
        ])
      );
      return;
    }

    if (!state.activePackId || !packs.some((p) => p.id === state.activePackId)) {
      state.activePackId = packs[0].id;
    }

    let pack;
    let activity;
    try {
      [pack, activity] = await Promise.all([
        S.getPack(state.activePackId),
        S.getPackActivity(state.activePackId)
      ]);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const packHeader = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: `第 2 步：${S.subjectLabel(pack.subject)}错因学习包 (${pack.status})` }),
          el('div', { className: 'fineprint', text: `学习包 ${pack.id} · 知识点数：${(pack.knowledgeIds || []).length}` })
        ]),
        el('span', { className: badgeClassForStatus(pack.status), text: pack.status })
      ]),
      el('div', { className: 'flex-row' }, packs.map((p) => el('button', {
        type: 'button',
        className: `btn btn-sm ${p.id === pack.id ? 'btn-primary' : 'btn-secondary'}`,
        text: `${S.subjectLabel(p.subject)} · ${p.status} · ${p.id.slice(0, 8)}`,
        on: {
          click: () => {
            state.activePackId = p.id;
            state.flashcardIndex = 0;
            state.flashcardFlipped = false;
            renderCurrentView();
          }
        }
      }))),
      pack.teacherNote
        ? el('div', { className: 'pack-note-card card' }, [
            el('strong', { text: '教师辅导与面批备注：' }),
            el('div', { className: 'prose-pre', text: pack.teacherNote })
          ])
        : null,
      buildExportsBar([
        { kind: 'pack', label: '今日学习包 A4', params: { id: pack.id } },
        pack.status !== 'draft' ? { kind: 'assignment', label: '通关练习单 A4', params: { id: pack.id } } : null
      ].filter(Boolean), [
        {
          label: '导出学习包 CSV',
          onClick: () => S.downloadCsv(`pack-study-${pack.id}.csv`, [
            ['packId', 'knowledgeId', 'title', 'explanation', 'memoryCard'],
            ...(pack.materials || []).map((m) => [pack.id, m.id, m.title, m.explanation, m.memoryCard])
          ])
        }
      ])
    ]);

    // Study tabs (Explain / Flashcards / Self-check Practice — NEVER writes fake mastery!)
    const materials = pack.materials || [];
    const studyCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', { className: 'flex-row' }, [
          ['explain', '讲解 Explain'],
          ['flashcards', '记忆卡 Flashcards'],
          ['practice', '页内自测说明']
        ].map(([k, lbl]) => el('button', {
          type: 'button',
          className: `btn btn-sm ${state.packTab === k ? 'btn-primary' : 'btn-secondary'}`,
          'data-testid': `pack-tab-${k}`,
          text: lbl,
          on: { click: () => { state.packTab = k; renderCurrentView(); } }
        }))),
        el('span', { className: 'fineprint', text: '页面内切换卡片与自测仅用于复习，不直接写入“已掌握”档案。' })
      ])
    ]);

    if (materials.length === 0) {
      studyCard.appendChild(noticeBanner('暂无学习包知识点讲解内容。'));
    } else if (state.packTab === 'flashcards') {
      const idx = Math.max(0, Math.min(state.flashcardIndex, materials.length - 1));
      const m = materials[idx];
      const cardFace = el('div', {
        className: 'record-row stack-sm',
        tabindex: '0',
        role: 'region',
        'aria-label': `记忆卡 ${idx + 1} / ${materials.length}`,
        'data-testid': 'flashcard-stage',
        on: {
          keydown: (ev) => {
            if (ev.key === 'ArrowRight') {
              ev.preventDefault();
              state.flashcardIndex = (idx + 1) % materials.length;
              state.flashcardFlipped = false;
              renderCurrentView();
            } else if (ev.key === 'ArrowLeft') {
              ev.preventDefault();
              state.flashcardIndex = (idx - 1 + materials.length) % materials.length;
              state.flashcardFlipped = false;
              renderCurrentView();
            } else if (ev.key === ' ' || ev.key === 'Enter') {
              ev.preventDefault();
              state.flashcardFlipped = !state.flashcardFlipped;
              renderCurrentView();
            }
          }
        }
      }, [
        el('div', { className: 'flex-between' }, [
          el('strong', { text: `第 ${idx + 1}/${materials.length} 张 · ${m.title}` }),
          el('span', { className: 'fineprint', text: '支持方向键切卡、空格翻面' })
        ]),
        el('div', {
          className: 'memory-box',
          text: state.flashcardFlipped ? `记忆卡背面：${m.memoryCard || m.explanation}` : `知识点正面：${m.title}（点击翻面查看核心结论与易错点）`
        }),
        el('div', { className: 'flex-row' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: '上一张',
            on: { click: () => { state.flashcardIndex = (idx - 1 + materials.length) % materials.length; state.flashcardFlipped = false; renderCurrentView(); } }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            'data-testid': 'btn-flashcard-flip',
            text: state.flashcardFlipped ? '翻回正面' : '翻看记忆点',
            on: { click: () => { state.flashcardFlipped = !state.flashcardFlipped; renderCurrentView(); } }
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            text: '下一张',
            on: { click: () => { state.flashcardIndex = (idx + 1) % materials.length; state.flashcardFlipped = false; renderCurrentView(); } }
          })
        ])
      ]);
      studyCard.appendChild(cardFace);
    } else if (state.packTab === 'practice') {
      studyCard.appendChild(noticeBanner('专项巩固须通过下方的「真实专项练习」作答提交后，才由服务端记录形成真实学习轨迹。'));
    } else {
      materials.forEach((m) => {
        studyCard.appendChild(el('div', { className: 'record-row stack-sm' }, [
          el('strong', { text: m.title }),
          el('p', { className: 'prose-pre', text: m.explanation }),
          m.memoryCard ? el('div', { className: 'memory-box', text: `口诀/记忆卡：${m.memoryCard}` }) : null
        ]));
      });
    }

    // Real Practice Attempt section
    const practiceWrap = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '真实专项练习（记入学习轨迹，支持失败后草稿保留恢复）' })
    ]);
    const existingPractice = activity && activity.practice ? activity.practice : null;
    if (pack.status === 'draft') {
      practiceWrap.appendChild(noticeBanner('学习包尚未经教师审核确认（当前为 draft），请等待教师确认后再开始正式专项练习。'));
    } else if (!existingPractice) {
      const startPracBtn = el('button', {
        type: 'button',
        id: 'btn-start-pack-practice',
        className: 'btn btn-primary btn-sm',
        text: '开始本学习包专项练习',
        on: {
          click: async () => {
            startPracBtn.disabled = true;
            state.attemptError = '';
            try {
              await S.createAttempt({
                studentId,
                subject: pack.subject,
                phase: 'practice',
                packId: pack.id
              });
              showToast('专项练习已创建');
              renderCurrentView();
            } catch (err) {
              showToast(formatError(err), true);
              startPracBtn.disabled = false;
            }
          }
        }
      });
      practiceWrap.appendChild(el('div', { className: 'flex-row' }, [startPracBtn]));
    } else {
      try {
        const fullPrac = await S.getAttempt(existingPractice.id);
        practiceWrap.appendChild(renderAttemptInteractiveCard(fullPrac));
      } catch (err) {
        practiceWrap.appendChild(noticeBanner(formatError(err), 'bad'));
      }
    }

    stage.replaceChildren(scenarioBannerNode(), packHeader, studyCard, practiceWrap);
  }

  async function renderStudentRetest(stage) {
    const studentId = state.studentId || (state.user && state.user.id);
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载复测进度与真实成长证据…' })]));

    let packs;
    let growth;
    let cycle;
    try {
      [packs, growth, cycle] = await Promise.all([
        S.listPacks(studentId),
        S.getGrowth(studentId),
        S.getLearningCycle(studentId, state.subject)
      ]);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const activePack = packs.find((p) => p.id === (state.activePackId || (cycle.pack && cycle.pack.id))) || packs[0] || null;
    const retestCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: '第 3 步：同范围复测与真实成长档案' }),
          el('p', { className: 'muted-text', text: '复测与诊断采用相同学习包知识点范围，确保前后效果可真实比较。' })
        ]),
        buildExportsBar([{ kind: 'growth', label: '成长档案 A4', params: { studentId } }])
      ])
    ]);

    if (!activePack) {
      retestCard.appendChild(noticeBanner('暂无关联学习包，请先完成诊断并生成学习包。'));
    } else {
      let retestAttempt = cycle.retest;
      if (!retestAttempt && activePack.id) {
        try {
          const act = await S.getPackActivity(activePack.id);
          retestAttempt = act.retest;
        } catch (_err) {
          retestAttempt = null;
        }
      }

      if (!retestAttempt) {
        const startRetestBtn = el('button', {
          type: 'button',
          id: 'btn-start-retest',
          className: 'btn btn-primary btn-sm',
          text: '发起同范围复测',
          on: {
            click: async () => {
              startRetestBtn.disabled = true;
              state.attemptError = '';
              try {
                await S.createAttempt({
                  studentId,
                  subject: activePack.subject,
                  phase: 'retest',
                  packId: activePack.id
                });
                showToast('复测已创建');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
                startRetestBtn.disabled = false;
              }
            }
          }
        });
        retestCard.appendChild(el('div', { className: 'flex-row' }, [startRetestBtn]));
      } else {
        try {
          const fullRetest = await S.getAttempt(retestAttempt.id);
          retestCard.appendChild(renderAttemptInteractiveCard(fullRetest));
        } catch (err) {
          retestCard.appendChild(noticeBanner(formatError(err), 'bad'));
        }
      }
    }

    stage.replaceChildren(
      scenarioBannerNode(),
      retestCard,
      buildComparisonsSection(growth),
      buildTopicEvidenceSection(growth, '各知识点实测记录（未测不补零）')
    );
  }

  async function renderStudentHomeworks(stage) {
    const studentId = state.studentId || (state.user && state.user.id);
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载我的独立作业…' })]));

    let homeworks;
    try {
      homeworks = await S.listHomeworks(studentId);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const headCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: '我的独立作业' }),
          el('p', { className: 'muted-text', text: '仅展示教师已发布（published/submitted/graded）的作业；老师批改前绝不提前展示标准答案与解析。' })
        ]),
        buildExportsBar([{ kind: 'homeworks', label: '作业清单 A4', params: { studentId } }])
      ])
    ]);

    if (!homeworks || homeworks.length === 0) {
      headCard.appendChild(noticeBanner('当前暂无老师发布的独立作业。'));
      stage.replaceChildren(scenarioBannerNode(), headCard);
      return;
    }

    if (!state.selectedHomeworkId || !homeworks.some((h) => h.id === state.selectedHomeworkId)) {
      state.selectedHomeworkId = homeworks[0].id;
    }

    headCard.appendChild(el('div', { className: 'flex-row' }, homeworks.map((h) => el('button', {
      type: 'button',
      className: `btn btn-sm ${h.id === state.selectedHomeworkId ? 'btn-primary' : 'btn-secondary'}`,
      text: `${h.title} (${h.status})`,
      on: {
        click: () => {
          state.selectedHomeworkId = h.id;
          renderCurrentView();
        }
      }
    }))));

    let hwDetail;
    try {
      const selectedSummary = homeworks.find((h) => h.id === state.selectedHomeworkId);
      if (selectedSummary && selectedSummary.status === 'graded') {
        hwDetail = await S.getHomeworkFeedback(state.selectedHomeworkId);
      } else {
        hwDetail = await S.getHomeworkSheet(state.selectedHomeworkId);
      }
    } catch (err) {
      // Fallback to getHomework if sheet/feedback route returns specific error
      try {
        hwDetail = await S.getHomework(state.selectedHomeworkId);
      } catch (err2) {
        stage.replaceChildren(scenarioBannerNode(), headCard, noticeBanner(formatError(err2), 'bad'));
        return;
      }
    }

    if (!state.hwSubmitDrafts.has(hwDetail.id)) {
      state.hwSubmitDrafts.set(hwDetail.id, {
        answersByQ: {},
        requestId: S.makeUuid(),
        error: ''
      });
    }
    const sd = state.hwSubmitDrafts.get(hwDetail.id);

    const detailCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h2', { text: `${hwDetail.title}（${hwDetail.status}）` }),
          el('div', { className: 'fineprint', text: `截止：${S.formatTime(hwDetail.dueAt)} · ${hwDetail.instructions || '请认真完成并写出主要步骤'}` })
        ]),
        buildExportsBar([
          { kind: 'homework-sheet', label: '无答案作业单', params: { id: hwDetail.id } },
          { kind: 'homework', label: '作业记录', params: { id: hwDetail.id } },
          hwDetail.status === 'graded' ? { kind: 'homework-feedback', label: '批改反馈 A4', params: { id: hwDetail.id } } : null
        ].filter(Boolean))
      ])
    ]);

    if (sd.error) detailCard.appendChild(noticeBanner(sd.error, 'bad'));

    (hwDetail.questions || []).forEach((q, idx) => {
      if (!sd.answersByQ[q.id]) {
        sd.answersByQ[q.id] = {
          selectedOption: q.selectedOption !== undefined && q.selectedOption !== null ? q.selectedOption : null,
          workText: q.workText || ''
        };
      }
      const qAns = sd.answersByQ[q.id];
      const fs = el('fieldset', { className: 'question-card' }, [
        el('legend', { text: `第 ${idx + 1} 题（${q.maxScore} 分）· ${q.knowledgeTitle || q.knowledgeId}` }),
        el('div', { className: 'mb-sm', text: q.prompt })
      ]);

      (q.options || []).forEach((optText, optIdx) => {
        const checked = hwDetail.status === 'published'
          ? qAns.selectedOption === optIdx
          : q.selectedOption === optIdx;
        fs.appendChild(el('label', { className: 'option-label' }, [
          el('input', {
            type: 'radio',
            name: `s-hw-${hwDetail.id}-${q.id}`,
            value: String(optIdx),
            disabled: hwDetail.status !== 'published',
            checked,
            'data-testid': `s-hw-q${idx}-opt${optIdx}`,
            on: { change: () => { qAns.selectedOption = optIdx; } }
          }),
          el('span', { text: `${String.fromCharCode(65 + optIdx)}. ${optText}` })
        ]));
      });

      const workArea = el('textarea', {
        className: 'textarea mt-sm',
        maxlength: MAX_LOCAL_DRAFT_TEXT,
        readOnly: hwDetail.status !== 'published',
        'data-testid': `s-hw-q${idx}-worktext`,
        placeholder: '请填写做题思路 / 解题过程 / 英文句子依据（workText）',
        on: { input: () => { qAns.workText = workArea.value; } }
      });
      workArea.value = hwDetail.status === 'published' ? qAns.workText : (q.workText || '');
      fs.appendChild(workArea);

      if (hwDetail.status === 'graded') {
        fs.appendChild(el('div', { className: 'notice-banner ok mt-sm' }, [
          el('div', { text: `实得 ${q.earnedScore ?? 0} / ${q.maxScore} 分 · 标准答案：${q.correctOption !== undefined && q.options[q.correctOption] ? `${String.fromCharCode(65 + q.correctOption)}. ${q.options[q.correctOption]}` : '—'}` }),
          q.rationale ? el('div', { className: 'fineprint', text: `解析：${q.rationale}` }) : null,
          q.teacherNote ? el('div', { className: 'fineprint', text: `老师单题批语：${q.teacherNote}` }) : null
        ]));
      }
      detailCard.appendChild(fs);
    });

    if (hwDetail.status === 'published') {
      const subBtn = el('button', {
        type: 'button',
        id: 'btn-student-hw-submit',
        className: 'btn btn-primary',
        text: '提交作业给老师批改',
        on: {
          click: async () => {
            const answers = [];
            for (let i = 0; i < (hwDetail.questions || []).length; i += 1) {
              const q = hwDetail.questions[i];
              const itemDraft = sd.answersByQ[q.id];
              if (!itemDraft || itemDraft.selectedOption === null || itemDraft.selectedOption === undefined) {
                sd.error = `请选择第 ${i + 1} 题的选项后再提交。`;
                renderCurrentView();
                return;
              }
              answers.push({
                questionId: q.id,
                selectedOption: itemDraft.selectedOption,
                workText: itemDraft.workText || ''
              });
            }
            subBtn.disabled = true;
            try {
              await S.submitHomework(hwDetail.id, {
                revision: hwDetail.revision,
                requestId: sd.requestId,
                answers
              });
              state.hwSubmitDrafts.delete(hwDetail.id);
              showToast('作业提交成功，等待老师批改');
              renderCurrentView();
            } catch (err) {
              sd.error = formatError(err, '作业提交失败');
              renderCurrentView();
            } finally {
              subBtn.disabled = false;
            }
          }
        }
      });
      detailCard.appendChild(el('div', { className: 'flex-row' }, [subBtn]));
    } else if (hwDetail.status === 'submitted') {
      detailCard.appendChild(noticeBanner('作业已提交，老师批改前仅可核对本人填写记录，不可提前查看答案与成绩。'));
    } else if (hwDetail.status === 'graded') {
      detailCard.appendChild(el('div', { className: 'notice-banner ok' }, [
        el('div', { text: `教师总评（师生）：${hwDetail.feedback || '—'}` }),
        el('div', { text: `家长公开摘要：${hwDetail.familySummary || '—'}` })
      ]));
    }

    stage.replaceChildren(scenarioBannerNode(), headCard, detailCard);
  }

  // ---------- ADMIN VIEW ----------

  async function renderAdminOverview(stage) {
    stage.replaceChildren(el('section', { className: 'card' }, [el('p', { text: '正在加载管理账号、关系与审计记录…' })]));

    let users;
    let relationships;
    let audit;
    try {
      [users, relationships, audit] = await Promise.all([
        S.listAdminUsers(),
        S.listAdminRelationships(),
        S.listAdminAudit()
      ]);
    } catch (err) {
      stage.replaceChildren(noticeBanner(formatError(err), 'bad'));
      return;
    }

    const headCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('div', {}, [
          el('h1', { text: '管理员后台：账号、授权关系与脱敏审计' }),
          el('p', { className: 'muted-text', text: '新建账号返回一次性随机初始密码；权限变更均记入不可篡改审计流。' })
        ]),
        buildExportsBar([
          { kind: 'admin-users', label: '账号清单 A4', params: {} },
          { kind: 'admin-relationships', label: '绑定关系 A4', params: {} },
          { kind: 'admin-audit', label: '审计报表 A4', params: {} }
        ])
      ])
    ]);

    if (state.lastCreatedUser) {
      headCard.appendChild(el('div', { className: 'password-box' }, [
        el('div', { text: `新账号已开通：${state.lastCreatedUser.username}（仅展示这一次初始口令）` }),
        el('div', { text: `初始密码：${state.lastCreatedUser.temporaryPassword || state.lastCreatedUser.password || '（已返回）'}` })
      ]));
    }

    // Create User Form
    const uNameIn = el('input', { className: 'input', type: 'text', placeholder: '登录用户名（小写字母数字）' });
    const uDispIn = el('input', { className: 'input', type: 'text', placeholder: '显示别名（如 王老师）' });
    const uRoleSel = el('select', { className: 'select' }, [
      el('option', { value: 'student', text: '学生 (student)' }),
      el('option', { value: 'teacher', text: '教师 (teacher)' }),
      el('option', { value: 'parent', text: '家长 (parent)' })
    ]);
    const createUserCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '新增账号（不可创建管理员）' }),
      el('div', { className: 'paper-item-fields' }, [
        uNameIn,
        uDispIn,
        uRoleSel
      ]),
      el('div', { className: 'flex-row' }, [
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: '创建账号并生成随机口令',
          on: {
            click: async () => {
              if (!uNameIn.value.trim() || !uDispIn.value.trim()) {
                showToast('请填写用户名和显示别名', true);
                return;
              }
              try {
                const res = await S.createAdminUser({
                  username: uNameIn.value.trim(),
                  displayName: uDispIn.value.trim(),
                  role: uRoleSel.value
                });
                state.lastCreatedUser = res;
                showToast('账号创建成功');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
              }
            }
          }
        })
      ])
    ]);

    // Users table
    const usersCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: `机构账号（${users.length}）` }),
      el('table', { className: 'data-table' }, [
        el('thead', {}, [el('tr', {}, [
          el('th', { text: '用户名' }),
          el('th', { text: '别名' }),
          el('th', { text: '角色' }),
          el('th', { text: '状态' }),
          el('th', { text: '操作' })
        ])]),
        el('tbody', {}, users.map((u) => {
          const isActive = u.active !== false && u.active !== 0;
          return el('tr', {}, [
            el('td', { text: u.username }),
            el('td', { text: u.displayName }),
            el('td', { text: S.roleLabel(u.role) }),
            el('td', { text: isActive ? '启用' : '停用' }),
            el('td', {}, [
              u.role !== 'admin'
                ? el('button', {
                    type: 'button',
                    className: 'btn btn-secondary btn-sm',
                    text: isActive ? '停用' : '启用',
                    on: {
                      click: async () => {
                        try {
                          await S.toggleAdminUser(u.id, !isActive);
                          showToast('账号状态已更新');
                          renderCurrentView();
                        } catch (err) {
                          showToast(formatError(err), true);
                        }
                      }
                    }
                  })
                : el('span', { className: 'fineprint', text: '受保护' })
            ])
          ]);
        }))
      ])
    ]);

    // Relationships bind & list
    const adults = users.filter((u) => u.role === 'teacher' || u.role === 'parent');
    const studentUsers = users.filter((u) => u.role === 'student');
    const adultSel = el('select', { className: 'select' }, adults.map((a) => el('option', { value: a.id, text: `${a.displayName} (${S.roleLabel(a.role)})` })));
    const stuSel = el('select', { className: 'select' }, studentUsers.map((s) => el('option', { value: s.id, text: `${s.displayName} (${s.username})` })));

    const relCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: `师生 / 亲子绑定关系（${relationships.length}）` }),
      el('div', { className: 'flex-row' }, [
        adultSel,
        stuSel,
        el('button', {
          type: 'button',
          className: 'btn btn-primary btn-sm',
          text: '新增绑定关系',
          on: {
            click: async () => {
              if (!adultSel.value || !stuSel.value) return;
              try {
                await S.createAdminRelationship({ adultId: adultSel.value, studentId: stuSel.value });
                showToast('绑定关系已建立');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
              }
            }
          }
        })
      ]),
      el('div', { className: 'stack-sm' }, relationships.map((r) => el('div', { className: 'record-row flex-between' }, [
        el('span', { text: `${r.adultDisplayName || r.adultId} (${r.relationType || r.role || ''}) ↔ ${r.studentDisplayName || r.studentId}` }),
        el('button', {
          type: 'button',
          className: 'btn btn-danger btn-sm',
          text: '解除绑定',
          on: {
            click: async () => {
              try {
                await S.deleteAdminRelationship(r.id);
                showToast('已解除绑定关系');
                renderCurrentView();
              } catch (err) {
                showToast(formatError(err), true);
              }
            }
          }
        })
      ])))
    ]);

    const auditCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: `最近审计事件（${audit.length}）` }),
      el('div', { className: 'stack-sm' }, audit.slice(0, 15).map((ev) => el('div', { className: 'fineprint' }, [
        el('strong', { text: `${ev.action || ev.eventType || 'event'} · ${S.formatTime(ev.createdAt || ev.created_at)}` }),
        el('span', { text: ` · 操作者 ${ev.actorDisplayName || ev.actorId || '—'}` })
      ])))
    ]);

    stage.replaceChildren(headCard, createUserCard, usersCard, relCard, auditCard);
  }

  // ---------- Sources, Provenance & Third-Party Credits View ----------

  function renderSourcesAndCreditsView(stage) {
    const extLink = (href, label) => el('a', {
      className: 'credits-link',
      href,
      target: '_blank',
      rel: 'noopener noreferrer',
      text: label || href
    });

    const closeCredits = () => {
      state.showCredits = false;
      if (state.user) {
        setRoute(defaultRouteForRole(state.user.role));
      } else {
        syncShellChrome();
        renderCurrentView();
      }
    };

    const printHeader = el('div', { className: 'print-only-header' }, [
      el('div', {}, [
        el('h1', { text: '智学方舟 · 关于本项目 / 代码来源与致谢（A4 归档）' }),
        el('div', {
          className: 'print-perm-note',
          text: '严格基于可查源码、固定提交 SHA 与开源许可证档案生成；不含账号密钥、服务器地址、学生信息或私人授权原文。'
        })
      ]),
      el('span', { className: 'badge', text: '核查基准：2026-11-14' })
    ]);

    const headCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'page-head' }, [
        el('div', {}, [
          el('span', { className: 'badge badge-math', text: '代码来源 · 许可核查 · 第三方致谢' }),
          el('h1', { className: 'mt-sm', text: '关于本项目 / 代码来源与致谢' }),
          el('p', {
            className: 'muted-text',
            text: '清晰区分 Antigravity 与 Codex 的实际编写范围、对 thewyj.uk 与旧 math 的参考边界、DeepTutor（HKUDS / Apache-2.0）的隔离探测状态，以及第三方开源组件许可与待确认授权。'
          })
        ]),
        el('div', { className: 'page-actions no-print' }, [
          el('button', {
            type: 'button',
            className: 'btn btn-primary btn-sm',
            'data-testid': 'btn-print-credits',
            text: '🖨 打印 / 导出 A4 PDF',
            on: {
              click: () => {
                if (typeof global.print === 'function') global.print();
              }
            }
          }),
          el('a', {
            className: 'export-link',
            href: 'SOURCES-AND-CREDITS.md',
            target: '_blank',
            rel: 'noopener noreferrer',
            'data-testid': 'link-sources-md',
            text: 'SOURCES-AND-CREDITS.md'
          }),
          el('a', {
            className: 'export-link',
            href: 'THIRD-PARTY-LICENSES.md',
            target: '_blank',
            rel: 'noopener noreferrer',
            'data-testid': 'link-licenses-md',
            text: 'THIRD-PARTY-LICENSES.md'
          }),
          el('button', {
            type: 'button',
            className: 'btn btn-secondary btn-sm',
            'data-testid': 'btn-close-credits',
            text: state.user ? '返回工作台' : '返回登录门户',
            on: { click: closeCredits }
          })
        ])
      ]),
      noticeBanner(
        '边界声明：“参考设计/架构”不等于“复制代码”；“在隔离目录做过模块探测”不等于“已将 DeepTutor 完整接入学习平台运行时”。仓库未按行统计贡献比例，亦不把整个平台未经核实地宣布为单一开源许可证。'
      )
    ]);

    const collabCard = el('section', { className: 'card stack-sm' }, [
      el('div', { className: 'flex-between' }, [
        el('h2', { text: '1. 自研实现与协作分工（已核实）' }),
        el('span', { className: 'badge badge-real', text: '已核实源码边界' })
      ]),
      el('div', { className: 'credits-grid' }, [
        el('article', { className: 'credits-card' }, [
          el('div', { className: 'credits-card-head' }, [
            el('strong', { text: 'Antigravity（独立前端副本 platform-ui/）' }),
            el('span', { className: 'badge badge-real', text: '已核实' })
          ]),
          el('ul', { className: 'credits-meta-list' }, [
            el('li', { text: '初始多角色 UI 原型与 3 份基础样式（tokens.css、layout.css、components.css，归档于 prototype-archive/ 与 mock/mockData.js，已脱离实时入口）。' }),
            el('li', { text: '实时 /api/v1 工作台（index.html、services/dataService.js 46/46 OpenAPI 封装、js/app.js、styles/live.css）与防串号 identityEpoch 守卫。' }),
            el('li', { text: '无冲突可合入模块（codex-dropin/ 3 个工作区模块）、端到端与 PDF 审计脚本。' }),
            el('li', { text: '5 卷全科（含中考综合）795 道原创隔离草稿题（另 5 题主动隔离于 quarantined-questions.json，全部 pending_human / unreviewed，未写入正式题库）。' })
          ])
        ]),
        el('article', { className: 'credits-card' }, [
          el('div', { className: 'credits-card-head' }, [
            el('strong', { text: 'Codex（后端主仓库 junior-learning-platform/）' }),
            el('span', { className: 'badge badge-real', text: '已核实 · 含跨仓复制 CSS' })
          ]),
          el('ul', { className: 'credits-meta-list' }, [
            el('li', { text: '/api/v1 后端路由、鉴权与权限隔离（src/api.mjs、security.mjs、accounts.mjs、content.mjs、learning.mjs、homeworks.mjs、papers.mjs、uploads.mjs、ocr.mjs 等）及 4 个 SQL 迁移（0001–0004）。' }),
            el('li', { text: '受权限控制的 25 类统一 A4 打印导出页（public/print.html、print.js、export-registry.js、math-text.js）与主区工作台。' }),
            el('li', { text: '跨仓库实际复制记录：Codex 将 Antigravity 初始原型 3 份 CSS 复制并固定为 public/styles/prototype-{tokens,layout,components}.css（经 SHA-256 校验，见 docs/ANTIGRAVITY-INTEGRATION.md）。' }),
            el('li', { text: '本机 Tesseract OCR 子进程封装，以及针对 thewyj.uk、DeepTutor、旧 math 的只读审计与探测脚本。' })
          ])
        ])
      ])
    ]);

    const refItems = [
      {
        title: 'WYJ0904 / thewyj.uk',
        url: 'https://github.com/WYJ0904/thewyj.uk',
        commit: '4fc025a044e5e39d742166df9510d488413f7043',
        commitUrl: 'https://github.com/WYJ0904/thewyj.uk/tree/4fc025a044e5e39d742166df9510d488413f7043',
        badgeText: '仅架构参考 · 条款待确认',
        badgeClass: 'badge badge-pending',
        facts: [
          '实际关系：仅工程设计与安全边界参考，零上游源码文件复制到平台运行时；另在已忽略缓存目录保存 50 个只读文件做 Git blob 与纯函数审计（docs/THEWYJ-AUDIT.md）。',
          '设计借鉴：参考服务端不透明会话摘要（本平台改用 HttpOnly Cookie + CSRF 与标准 scrypt）、题票快照与 409 幂等提交、私有上传失败清理补偿，以及切号丢弃陈旧响应（本平台独立实现为 identityEpoch）。',
          '明确未采用：会员体系、全站管理员读取学习数据、Web localStorage 令牌及 Canvas 转 JPEG 栅格化 PDF。',
          '授权背景与待确认：用户表示认识该仓库所有者并已获允许使用；但固定提交根目录未见项目级 LICENSE/COPYING 文件（仅 THIRD_PARTY_NOTICES.md 列明自带第三方组件），具体商业使用、公开再分发及第三方素材权利待与权利人书面确认。'
        ]
      },
      {
        title: 'HKUDS / DeepTutor（v1.7.2）',
        url: 'https://github.com/HKUDS/DeepTutor',
        commit: '60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db',
        commitUrl: 'https://github.com/HKUDS/DeepTutor/tree/60fb3bdfddb30b7740c7ce3bd9b28d908f2af6db',
        badgeText: 'Apache-2.0 · 运行时未接入',
        badgeClass: 'badge badge-math',
        facts: [
          '许可证与版权：Apache License 2.0，Copyright 2025 Data Intelligence Lab, The University of Hong Kong（完整文本归档于 THIRD-PARTY-LICENSES.md）。',
          '实际集成状态：学习平台运行时（src/、public/、platform-ui/）尚未接入 DeepTutor 服务或管线；/api/v1/capabilities 明确返回 RAG 与出题能力不可用，未启动官方 FastAPI/WS、向量检索或 LLM。',
          '隔离探测范围：仅在忽略目录缓存固定提交的未修改参考模块，通过回环测试了命名、去重暂存、判分反例（已证实不可直接复用自动判分）、证据分数与合成题号检索（docs/DEEPTUTOR-AUDIT.md、docs/RAG-LOCAL-EVALUATION.md）。',
          '上游 NOTICE 与关键依赖警示：上游 THIRD_PARTY_NOTICES.md 列有 CSSwitch / Hermes Agent / thinking-orbs（MIT），本平台均未使用；另 DeepTutor parsing 依赖 PyMuPDF（AGPL-3.0 / 商业双许可），本平台未安装也未使用 PyMuPDF。'
        ]
      },
      {
        title: 'wenshu4119-lgtm / math（旧版数学原型）',
        url: 'https://github.com/wenshu4119-lgtm/math',
        commit: 'e56614db680fa83ac68210bec69f8d164e7c8fd0',
        commitUrl: 'https://github.com/wenshu4119-lgtm/math/tree/e56614db680fa83ac68210bec69f8d164e7c8fd0',
        badgeText: '只读保留 · 未直接复用代码',
        badgeClass: 'badge badge-real',
        facts: [
          '实际关系：原跟踪文件在 cloudflare-deploy 根目录无改动保留；新平台参考其范围筛选、0–3 人工观察、纸卷部分分及“只抽结构不信 AI 判分”边界，并修复了全范围 45 槽截断问题（docs/MATH-MIGRATION.md）。',
          '待确认事项：原仓库未含独立 LICENSE，71 个数学知识点目录名称尚未作正式已审核题库导入，对外商业分发前需由所有者确认品牌与教研目录权属。'
        ]
      }
    ];

    const refsCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '2. 外部参考仓库与开源合规核查' }),
      ...refItems.map((item) => el('article', { className: 'credits-card' }, [
        el('div', { className: 'credits-card-head' }, [
          el('div', {}, [
            el('strong', { text: `${item.title} ` }),
            extLink(item.url, item.url)
          ]),
          el('span', { className: item.badgeClass, text: item.badgeText })
        ]),
        el('div', { className: 'fineprint' }, [
          el('span', { text: '固定核查提交：' }),
          extLink(item.commitUrl, item.commit)
        ]),
        el('ul', { className: 'credits-meta-list' }, item.facts.map((f) => el('li', { text: f })))
      ]))
    ]);

    const thirdPartyRows = [
      ['Chart.js', 'v4.4.1', 'https://www.chartjs.org', '仅存于 vendor/chart.min.js（prototype-archive/ 与旧版使用；实时工作台未加载）', '前端图表渲染', 'MIT License · (c) 2023 Chart.js Contributors'],
      ['@kurkle/color', 'v0.3.2', 'https://github.com/kurkle/color', '内嵌于 vendor/chart.min.js', 'Chart.js 颜色工具库', 'MIT License · (c) 2023 Jukka Kurkela'],
      ['Tesseract.js & tessdata_fast', '7.0.0 / 87416418...', 'https://github.com/naptha/tesseract.js', '本机 --ocr 模式子进程（未打包进 public/）', '本机离线中英文 OCR', 'Apache-2.0（模型文件逐项校验 SHA-256 与 LICENSE）'],
      ['Cloudflare Wrangler / miniflare / workerd', '4.160.1', 'https://github.com/cloudflare/workers-sdk', 'junior-learning-platform 开发测试工具链（devDependencies）', '本地 Pages/D1/R2 模拟与 CLI', 'MIT OR Apache-2.0（miniflare MIT / workerd Apache-2.0）'],
      ['Node.js & SQLite (FTS5)', '>=24.0.0 / 3.53.1', 'https://nodejs.org', '本地后端运行与检索基线实验', '服务端运行时与本地数据库', 'Node.js：MIT · SQLite 核心：Public Domain'],
      ['Playwright / pdfplumber / pypdf', '1.62.1 / 0.11.9 / 6.21.4', 'https://github.com/microsoft/playwright', '仅自动化测试与 A4 PDF 实体审计脚本使用（非运行依赖）', '浏览器 E2E 与 PDF 校验', 'Playwright：Apache-2.0 · pdfplumber：MIT · pypdf：BSD-3-Clause'],
      ['qrcode-generator & OpenCC', '2.0.4 / 1.4.1', 'https://github.com/kazuhikoarase/qrcode-generator', '仅存在于 .local/references/thewyj/ 隔离缓存（本平台未使用）', '上游 thewyj.uk 自带第三方组件', 'qrcode-generator：MIT · OpenCC：Apache-2.0']
    ];

    const thirdPartyCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '3. 第三方开源组件、许可证与 NOTICE 清单' }),
      el('div', { className: 'credits-table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: '组件' }),
              el('th', { text: '版本' }),
              el('th', { text: '实际使用范围' }),
              el('th', { text: '用途' }),
              el('th', { text: '许可证与版权 / NOTICE' })
            ])
          ]),
          el('tbody', {}, thirdPartyRows.map(([name, ver, href, scope, purpose, lic]) => el('tr', {}, [
            el('td', {}, [extLink(href, name)]),
            el('td', {}, [el('span', { className: 'credits-code', text: ver })]),
            el('td', { text: scope }),
            el('td', { text: purpose }),
            el('td', { text: lic })
          ])))
        ])
      ])
    ]);

    const statusRows = [
      ['Antigravity 与 Codex 自研目录分工及 3 份原型 CSS 跨仓复制', '已核实', 'junior-learning-platform/docs/ANTIGRAVITY-INTEGRATION.md 与 scripts/preserve-check.mjs'],
      ['DeepTutor（Apache-2.0）仅本机隔离探测 8 模块，运行时未接入 RAG/LLM', '已核实', 'docs/DEEPTUTOR-AUDIT.md、docs/RAG-LOCAL-EVALUATION.md 与 /api/v1/capabilities'],
      ['5 卷全科 795 道隔离草稿题（265 知识点）+ 5 题隔离清单均 pending_human / unreviewed', '已核实', 'platform-ui/question-bank/COVERAGE-PLAN.md 与 verify-draft-questions.mjs'],
      ['WYJ0904/thewyj.uk 商业使用、公开分发及再授权书面条款（用户已获所有者口头/私人允许）', '待核实 / 待确认', '固定提交根目录无 LICENSE/COPYING；须由仓库所有者与用户补存书面范围'],
      ['平台整体对外发布时的项目级总许可证与版权归属', '待核实 / 待确认', '不得未经核实将多方来源及参考设计宣布为单一开源协议'],
      ['若后续启用 DeepTutor 解析，需解决 PyMuPDF（AGPL-3.0 / 商业双许可）及全量 SBOM 审计', '待核实 / 待确认', 'DeepTutor requirements/modules/parsing.txt；当前未安装未使用']
    ];

    const pendingCard = el('section', { className: 'card stack-sm' }, [
      el('h2', { text: '4. 已核实事项与待确认授权范围汇总' }),
      el('div', { className: 'credits-table-wrap' }, [
        el('table', { className: 'data-table' }, [
          el('thead', {}, [
            el('tr', {}, [
              el('th', { text: '核查项' }),
              el('th', { text: '状态' }),
              el('th', { text: '证据来源与处理要求' })
            ])
          ]),
          el('tbody', {}, statusRows.map(([item, st, ev]) => el('tr', {}, [
            el('td', { text: item }),
            el('td', {}, [el('span', { className: st === '已核实' ? 'badge badge-real' : 'badge badge-pending', text: st })]),
            el('td', { text: ev })
          ])))
        ])
      ])
    ]);

    stage.replaceChildren(printHeader, headCard, collabCard, refsCard, thirdPartyCard, pendingCard);
  }

  // ---------- Main View Router ----------

  async function renderCurrentView() {
    syncShellChrome();
    const stage = global.document.getElementById('stage-container');
    if (!stage) return;

    if (state.showCredits || (state.user && state.route === 'credits')) {
      renderSourcesAndCreditsView(stage);
      return;
    }

    if (!state.user) {
      renderLoginPortal();
      return;
    }

    const role = state.user.role;
    if (role === 'teacher') {
      if (state.route === 't_dispatch') {
        await renderTeacherDispatch(stage);
      } else if (state.route === 't_reviews') {
        await renderTeacherReviews(stage);
      } else {
        await renderTeacherOverview(stage);
      }
      return;
    }

    if (role === 'parent') {
      await renderParentWorkspace(stage, state.route === 'p_records');
      return;
    }

    if (role === 'admin') {
      await renderAdminOverview(stage);
      return;
    }

    // Student routes
    if (state.route === 'screening') {
      await renderStudentScreening(stage);
    } else if (state.route === 'pack') {
      await renderStudentPack(stage);
    } else if (state.route === 'retest') {
      await renderStudentRetest(stage);
    } else if (state.route === 's_homeworks') {
      await renderStudentHomeworks(stage);
    } else {
      await renderStudentHome(stage);
    }
  }

  function resetUserScopedState() {
    state.students = [];
    state.studentId = '';
    state.activeAttemptId = '';
    state.attemptDrafts.clear();
    state.attemptError = '';
    state.activePackId = '';
    state.packTab = 'explain';
    state.flashcardIndex = 0;
    state.flashcardFlipped = false;
    state.selectedPackId = '';
    state.packDrafts.clear();
    state.selectedHomeworkId = '';
    state.hwCreateDraft = null;
    state.hwEditDrafts.clear();
    state.hwGradeDrafts.clear();
    state.hwSubmitDrafts.clear();
    state.selectedPaperId = '';
    state.paperCreateDraft = null;
    state.paperDrafts.clear();
    state.selectedUploadId = '';
    state.lastCreatedUser = null;
    state._diagScopedIds = [];
    state.showCredits = false;
  }

  async function hydrateSessionAndRoute(sessionData, sessionError) {
    resetUserScopedState();
    state.sessionError = sessionError || null;
    state.user = sessionData && sessionData.user ? sessionData.user : null;

    if (state.user) {
      try {
        state.capabilities = await S.getCapabilities();
      } catch (_err) {
        state.capabilities = null;
      }
      if (state.user.role !== 'admin') {
        try {
          const students = await S.getStudents();
          state.students = Array.isArray(students) ? students : [];
          if (state.user.role === 'student') {
            state.studentId = state.user.id;
          } else {
            state.studentId = state.students[0] ? state.students[0].id : '';
          }
        } catch (err) {
          showToast(formatError(err, '获取学生名单失败'), true);
        }
      }
      state.route = defaultRouteForRole(state.user.role);
    } else {
      state.capabilities = null;
    }
    await renderCurrentView();
  }

  function wireChromeControls() {
    const mobileMenuBtn = global.document.getElementById('btn-mobile-menu');
    const backdrop = global.document.getElementById('drawer-backdrop');
    const brandHomeBtn = global.document.getElementById('btn-brand-home');
    const studentSelect = global.document.getElementById('student-context-select');
    const creditsBtn = global.document.getElementById('btn-open-credits');
    const themeBtn = global.document.getElementById('btn-theme-toggle');
    const logoutBtn = global.document.getElementById('btn-logout');

    if (mobileMenuBtn) {
      mobileMenuBtn.addEventListener('click', () => {
        state.mobileNavOpen = !state.mobileNavOpen;
        syncShellChrome();
      });
    }
    if (backdrop) {
      backdrop.addEventListener('click', () => {
        state.mobileNavOpen = false;
        syncShellChrome();
      });
    }
    if (brandHomeBtn) {
      brandHomeBtn.addEventListener('click', () => {
        state.showCredits = false;
        if (state.user) setRoute(defaultRouteForRole(state.user.role));
        else renderCurrentView();
      });
    }
    if (creditsBtn) {
      creditsBtn.addEventListener('click', () => {
        state.mobileNavOpen = false;
        if (state.user) {
          if (state.route === 'credits' || state.showCredits) {
            state.showCredits = false;
            setRoute(defaultRouteForRole(state.user.role));
          } else {
            setRoute('credits');
          }
        } else {
          state.showCredits = !state.showCredits;
          renderCurrentView();
        }
      });
    }
    if (studentSelect) {
      studentSelect.addEventListener('change', () => {
        state.studentId = studentSelect.value;
        state.activeAttemptId = '';
        state.activePackId = '';
        state.selectedPackId = '';
        state.selectedHomeworkId = '';
        state.selectedPaperId = '';
        state.showCredits = false;
        if (state.user && state.route === 'credits') {
          state.route = defaultRouteForRole(state.user.role);
        }
        renderCurrentView();
      });
    }
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        // Pure in-memory theme switch (never writes to localStorage)
        state.theme = state.theme === 'dark' ? 'light' : 'dark';
        if (state.theme === 'dark') {
          global.document.documentElement.setAttribute('data-theme', 'dark');
          themeBtn.textContent = '🌙 深色';
          themeBtn.setAttribute('aria-pressed', 'true');
        } else {
          global.document.documentElement.removeAttribute('data-theme');
          themeBtn.textContent = '☀ 浅色';
          themeBtn.setAttribute('aria-pressed', 'false');
        }
      });
    }
    if (logoutBtn) {
      logoutBtn.addEventListener('click', async () => {
        logoutBtn.disabled = true;
        try {
          await S.logout();
        } finally {
          logoutBtn.disabled = false;
          await hydrateSessionAndRoute(null);
          showToast('已安全退出登录');
        }
      });
    }

    S.subscribeAuthInvalidated(() => {
      hydrateSessionAndRoute(null);
      showToast('会话已失效或账号已切换，请重新登录', true);
    });
  }

  async function init() {
    if (state.initialized) return;
    state.initialized = true;
    S.clearLegacyPreviewStorage();
    wireChromeControls();
    const wantsCredits = (global.location.search && global.location.search.includes('view=credits')) || global.location.hash === '#credits';

    try {
      const session = await S.getSession();
      if (session && session.user) {
        await hydrateSessionAndRoute(session);
        if (wantsCredits) setRoute('credits');
      } else {
        await hydrateSessionAndRoute(null);
        if (wantsCredits) {
          state.showCredits = true;
          await renderCurrentView();
        }
      }
    } catch (err) {
      await hydrateSessionAndRoute(null, err);
      if (wantsCredits) {
        state.showCredits = true;
        await renderCurrentView();
      }
    }
  }

  global.EduPlatform.LiveApp = Object.freeze({ init, renderCurrentView, setRoute });

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})(window);
