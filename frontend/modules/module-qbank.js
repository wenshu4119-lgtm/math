(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const store = () => window.MingshiV2Store;
  const nodeActions = () => window.MingshiV2Components?.NodeActions;
  const esc = value => api().escapeHtml(value);
  const content = (question, value) => question.manualEntry && String(value).includes('$')
    ? `<span data-qb-formula>${esc(value)}</span>` : esc(value);
  let manualMath;

  // Keep new questions on the same local KaTeX build as the authoring preview.
  // Isolate these spans before the legacy site renderer scans other questions.
  function renderQuestionMath(root) {
    const fields = [...root.querySelectorAll('[data-qb-formula]')].map(node => {
      const source = node.textContent;
      node.removeAttribute('data-qb-formula');
      node.textContent = '';
      return { node, source };
    });
    if (fields.length) {
      if (!manualMath) {
        const href = '/public/vendor/katex-0.19.1/katex.min.css';
        if (!document.querySelector('link[href="' + href + '"]')) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = href;
          document.head.append(link);
        }
        manualMath = Promise.all([import('../../public/vendor/katex-0.19.1/katex.min.js'),
          import('/public/shared/manual-question.mjs?v=sha256-26b6adb53ed2aa0d8679')]);
      }
      manualMath.then(([{ default: katex }, { splitManualMath, manualMathOptions }]) => {
        for (const { node, source } of fields) {
          if (!node.isConnected) continue;
          for (const part of splitManualMath(source)) {
            if (!part.math) node.append(part.text);
            else {
              const formula = document.createElement('span');
              katex.render(part.text, formula, { ...manualMathOptions, displayMode: part.display, throwOnError: false });
              node.append(formula);
            }
          }
        }
      }).catch(() => {
        manualMath = null;
        for (const { node, source } of fields) node.textContent = source;
      });
    }
    app()?.renderMath?.(root);
  }
  const request = (path, options) => api().requestJson(`/api/qbank/${path}`, options);
  const post = (path, body) => request(path, { method: 'POST', body, timeoutMs: 30000 });
  const trialAccess = () => window.MrxuTrialAccess;
  const stages = [['junior', '初中'], ['senior', '高中'], ['art_culture', '艺考文化课']];
  const filters = [['all', '全部题目'], ['new', '未做新题'], ['wrong', '历史错题'], ['mother', '核心母题'], ['real', '真题优先'], ['variant', '变式优先'], ['variants-only','仅看变式']];
  const pageSize = 12;
  const selectionLimit = 30;
  const views = new Map();
  let activeDialog;
  let renderedView;

  function query(path, values) {
    return `${path}?${new URLSearchParams(Object.entries(values).filter(([, value]) => value !== '' && value !== undefined))}`;
  }

  function button(label, key, { primary = false, disabled = false } = {}) {
    return `<button type="button" class="v2-btn v2-btn-sm ${primary ? 'v2-btn-primary' : ''}" ${key === 'clear-selection' ? 'data-confirm-reset ' : ''}data-qb-action="${key}"${disabled ? ' disabled' : ''}>${esc(label)}</button>`;
  }

  function bind(root, key, handle) {
    root.querySelector(`[data-qb-action="${key}"]`)?.addEventListener('click', handle);
  }

  function toast(message, type = 'warn') {
    app()?.toast?.(message, type);
  }

  function memberContext(state) {
    const session = app()?.getSession?.();
    const member = Boolean(session?.studentId && (api().hasPremiumAccess(session) || api().getArtLearningScope?.(session)?.internal) && ['student','admin'].includes(session.role)
      && api().isLoggedIn() && (!state.scenePreview || session.role === 'admin'));
    const bridge = state.scenePreset?.allowJuniorMathBridge && state.stage === 'junior' && store().getJuniorMathBridge?.();
    const lockedStage = bridge ? 'junior' : !member || session?.scopedMembership ? '' : state.lockedStage || '';
    const allowed = bridge ? ['math'] : member && state.activeScene === 'weekend_burst' && !session?.scopedMembership ? state.sceneSubjects || [] : null;
    const entitlement = session?.subscriptions?.map(item => `${item.planCode}:${item.allowedBand}:${item.allowedSubject}:${item.expiresAt}`).join(',') || '';
    return { key: session?.studentId || 'preview', member, allowed, lockedStage, entitlement, scopedMembership: session?.scopedMembership };
  }

  function getView(state) {
    const params = new URLSearchParams(window.location?.pathname === '/qbank' ? window.location.search : '');
    const linked = window.location?.pathname === '/qbank' ? window.CommandPalette?.readState() : null;
    const publicPreview = params.get('preview') === '1';
    const account = publicPreview ? { key: 'public', member: false, lockedStage: '', allowed: null } : memberContext(state);
    const incomingStage = linked?.band === 'art' ? 'art_culture' : linked?.band || params.get('stage');
    const requestedStage = stages.some(([stage]) => stage === incomingStage) ? incomingStage : '';
    const stage = account.lockedStage || requestedStage || (stages.some(([stage]) => stage === state.stage) ? state.stage : 'art_culture');
    const incomingSubject = linked?.sub || params.get('subject');
    const requestedSubject = store().getSubjectsForStage(stage).some(subject => subject.key === incomingSubject)
      && (!account.allowed || account.allowed.includes(incomingSubject)) ? incomingSubject : '';
    const key = [account.key, state.sceneCategory || state.activeScene, account.lockedStage, account.entitlement, ...(account.allowed || [])].join(':');
    if (!views.has(key)) {
      views.set(key, {
        key, owner: account.key, member: account.member, allowed: account.allowed, lockedStage: account.lockedStage, scopedMembership: account.scopedMembership,
        publicPreview, stage,
        refillSubject: params.get('refill') === '1' ? requestedSubject : '',
        subjectKey: requestedSubject || (account.allowed?.length ? account.allowed[0] : state.selectedSubject || 'math'),
        volumeId: '', chapterId: '', nodeId: requestedStage && requestedStage !== stage ? '' : linked?.node || '',
        filter: params.get('filter') === 'mother' ? 'mother' : 'all', limit: pageSize, offset: 0, rows: [],
        catalog: null, selected: new Map(), details: new Map(), stats: null, pending: false, error: '', statsError: ''
      });
    }
    return views.get(key);
  }

  function syncScope(view) {
    if (view !== renderedView || window.location.pathname !== '/qbank') return;
    window.CommandPalette?.writeState({ band: view.stage, sub: view.subjectKey, node: view.nodeId || view.chapterId });
  }

  function applyLinkedScope(view, { band, subject, node }) {
    const stage = band === 'art' ? 'art_culture' : band || view.stage;
    if (view.lockedStage && view.lockedStage !== stage) return false;
    if (subject && (!store().getSubjectsForStage(stage).some(item => item.key === subject) || view.allowed && !view.allowed.includes(subject))) return false;
    if (stage !== view.stage || subject && subject !== view.subjectKey || (node || '') !== (view.nodeId || view.chapterId)) {
      Object.assign(view, { stage, subjectKey: subject || view.subjectKey, volumeId: '', chapterId: '', nodeId: node || '',
        offset: 0, planQuestionIds: [], scopeLabel: '', lessonHref: '', filter: 'all' });
      view.selected.clear();
      void loadScope(view);
    }
    return true;
  }

  function visibleSubjects(view) {
    const subjects = view.catalog?.subjects || store().getSubjectsForStage(view.stage);
    return subjects.filter(subject => view.knowledgeBridge ? subject.key === 'math' : !view.allowed || view.allowed.includes(subject.key));
  }

  function activeChapters(view) {
    const volumes = view.catalog?.volumes || [];
    return view.volumeId ? volumes.find(volume => volume.id === view.volumeId)?.chapters || [] : volumes.flatMap(volume => volume.chapters || []);
  }

  function activeNodes(view) {
    const chapters = activeChapters(view);
    const nodes = view.chapterId ? chapters.find(chapter => chapter.id === view.chapterId)?.nodes || [] : chapters.flatMap(chapter => chapter.nodes || []);
    return [...nodes].sort((a, b) => Number(b.questionCount > 0) - Number(a.questionCount > 0));
  }

  function select(label, name, options, value, disabled = false) {
    return `<label class="qb-field"><span>${esc(label)}</span><select class="v2-select" data-qb-facet="${name}"${disabled ? ' disabled' : ''}>
      ${options.map(([key, caption]) => `<option value="${esc(key)}"${key === value ? ' selected' : ''}>${esc(caption)}</option>`).join('')}
    </select></label>`;
  }

  function statCards(view) {
    const stats = view.stats?.stats || {};
    const count = key => view.member && !view.stats ? '—' : Number(stats[key] || 0);
    const accuracy = view.member && !view.stats ? '—' : `${Number(stats.accuracy || 0)}%`;
    return `<div class="qb-metrics">
      <article><h3>累计刷题总数</h3><strong>${count('total')}</strong><p>今日已刷 ${count('today')} 道</p></article>
      <article><h3>答对题数 / 答错题数</h3><strong><span class="qb-good">${count('correct')}</span> / <span class="qb-bad">${count('wrong')}</span></strong>
        <p>今日对 ${count('todayCorrect')} · 错 ${count('todayWrong')}</p></article>
      <article><h3>综合正确率</h3><strong>${accuracy}</strong><p>连续刷题 ${count('streak')} 天</p></article>
      <article><h3>已通过刷题点亮绿灯数</h3><strong class="qb-good">${count('currentGreen')}</strong>
        ${view.member ? `<p>累计点亮 ${count('cumulativeGreen')} 个</p>${button('查看对应灯盘', 'lights')}` : app()?.getSession?.() ? '<p>开通后记录进度</p>' : '<p>登录后记录进度</p>'}</article>
    </div>`;
  }

  function renderStats(root, view) {
    const region = root.querySelector('[data-qb-stats]');
    if (!region) return;
    const report = root.querySelector('[data-qb-action="report"]');
    if (report) report.disabled = !view.stats;
    region.innerHTML = `${canPractice(view) ? statCards(view) : ''}
      ${view.statsError ? `<div class="qb-message" role="status">${esc(view.statsError)} ${button('刷新统计', 'stats')}</div>` : ''}`;
    bind(region, 'lights', () => openGreenLamps(view));
    bind(region, 'stats', () => loadStats(view));
  }

  function isMother(question) {
    return Boolean(question.isMother || question.isCoreMother || question.mother || question.status?.mother || question.status?.isMother);
  }

  function canPractice(view) {
    return view.member && !view.membershipLocked;
  }

  function openLocked(feature, view, question) {
    const message = question?.membershipMessage || view?.membershipMessage;
    const account = app()?.getSession?.();
    if (account && !['student', 'parent'].includes(account.role)) {
      return app().toast?.(message || '当前为预览模式，请使用有对应学科权限的学生账号。', 'warn');
    }
    if (message || question?.membershipLocked || view?.membershipLocked || (!view?.member && app()?.getSession?.())) {
      return app()?.openMembership?.({ manual: true, feature, message, trackBand: view.stage === 'art_culture' ? 'art' : view.stage });
    }
    if (!window.guardPaidFeature) return app()?.openLogin?.();
    if (window.guardPaidFeature(feature)) {
      const workspace = new URL(window.location.href);
      if (workspace.pathname === '/qbank' && workspace.searchParams.has('preview')) {
        workspace.searchParams.delete('preview');
        window.location.assign(workspace);
      } else app()?.openQbank?.();
    }
  }

  function questionStatus(question) {
    const status = question.status;
    if (status === 'wrong' || status?.wrong || status?.isWrong || question.isWrong) return ['错题', 'wrong'];
    if (status === 'right' || status === 'correct' || status?.correct || status?.lastCorrect || question.isCorrect) return ['已答对', 'correct'];
    if (status === 'new' || status?.new || status?.isNew) return ['未做', 'new'];
    return [];
  }

  function cards(view) {
    if (view.pending) return '<p class="qb-empty" role="status">正在读取题库…</p>';
    if (view.error) return `<div class="qb-empty"><p role="alert">${esc(view.error)}</p>${view.accessDenied?'<a class="v2-btn" href="/student?redeem=1">登录或开通权限</a>':button('重新加载', 'reload')}</div>`;
    if (!view.rows.length) {
      if (view.membershipLocked) return '<p class="qb-empty">该学科尚未开通。<a href="/student?redeem=1">查看权益</a></p>';
      const filtered=view.nodeId || view.chapterId || view.volumeId || view.filter!=='all' || view.planQuestionIds?.length;
      return filtered?'<p class="qb-empty">当前筛选没有匹配的问题，请调整考点或筛选条件。</p>':
        '<p class="qb-empty">本学科还没有已发布的试题。</p>';
    }
    return `<ul class="qb-list" data-wyj-reveal>${view.rows.map((question, index) => {
      const [name, tone] = questionStatus(question);
      const source = [question.source?.year, question.source?.region, question.source?.fileName].filter(Boolean).join(' ');
      return `<li class="qb-question">
        <div class="qb-card-top">
          <div class="qb-tags">
            ${isMother(question) ? '<span class="qb-tag qb-tag-mother">核心母题</span>' : ''}${question.isVariant?'<span class="qb-tag">变式</span>':''}
            ${question.isReal ? '<span class="qb-tag">真题</span>' : ''}
            ${name ? `<span class="qb-tag qb-tag-${tone}">${name}</span>` : ''}
            <span>${esc([question.questionType, question.difficulty].filter(Boolean).join(' · '))}</span>
          </div>
          ${canPractice(view) ? `<label><input type="checkbox" data-qb-select="${index}" aria-label="选中第 ${view.offset + index + 1} 题"
            ${view.selected.has(question.qId) ? 'checked' : ''}> 选题</label>` : ''}
        </div>
        <button type="button" class="qb-question-stem" data-qb-detail="${index}">${content(question, question.stem || question.stemText)}</button>
        <div class="qb-card-foot">
          <span>${esc([question.manualNodeTitle || question.nodeTitle, source].filter(Boolean).join(' · '))}</span>
          <button type="button" data-qb-detail="${index}" class="v2-btn v2-btn-sm">详情</button>
          ${view.member || view.membershipLocked ? `<button type="button" data-qb-practice="${index}" class="v2-btn v2-btn-sm">在线练习</button>` : ''}
        </div>
      </li>`;
    }).join('')}</ul>`;
  }

  function nodeDirectory(view, nodes) {
    const menus = nodeActions();
    if (!menus || view.pending || !nodes.length || (!view.chapterId && !view.nodeId)) return '';
    const topics = view.chapterId ? nodes : nodes.filter(node => node.id === view.nodeId);
    const actions = ['details', 'practice', 'add', 'view-handout', 'handout'];
    if (!topics.length) return '';
    return `<ul class="qb-node-directory" aria-label="本章考点">${topics.map(node => `<li data-qb-node-card>
      <button class="lights-node-trigger" type="button" data-qb-node-menu="${esc(node.id)}">
        <span class="lights-node-name">${esc(node.label)}</span><small>${Number(node.questionCount || 0)}题</small>
      </button>${menus.markup(actions)}</li>`).join('')}</ul>`;
  }

  function bindNodeMenus(root, view, nodes, chapters) {
    const menus = nodeActions();
    if (!menus) return;
    const byId = new Map(nodes.map(node => [node.id, node]));
    root.querySelectorAll('[data-qb-node-card]').forEach(item => {
      const trigger = item.querySelector('[data-qb-node-menu]');
      const topic = byId.get(trigger.dataset.qbNodeMenu);
      menus.bind(trigger, item.querySelector('[data-node-menu]'), action => {
        const state = { ...store().getState(), stage: view.stage };
        const node = store().findNodeById(topic.id) || { nodeId: topic.id, title: topic.label, subjectKey: view.subjectKey,
          subjectLabel: store().getSubjectShortLabel(view.stage, view.subjectKey), chapterTitle: chapters.find(chapter => chapter.id === view.chapterId)?.label || '' };
        const lights = window.MingshiV2Modules.Module1Lights;
        if (action === 'details') return lights?.runNodeAction(action, { node, state, opener: trigger, guestCatalog: !canPractice(view) });
        if (!canPractice(view)) return openLocked('考点练习与讲义', view);
        if (!lights?.allowsNodeAction(node, view.stage)) return;
        if (action === 'practice') return void startTopicPractice(view, topic.id);
        return lights.runNodeAction(action, { node, state });
      });
    });
  }

  async function startTopicPractice(view, nodeId) {
    view.nodeId = nodeId;
    view.planQuestionIds = [];
    view.scopeLabel = '';
    view.selected.clear();
    view.offset = 0;
    view.filter = 'all';
    await loadQuestions(view);
    if (view !== renderedView || view.nodeId !== nodeId || view.error) return;
    if (!canPractice(view)) return openLocked('在线作答', view);
    if (!view.rows.length) return toast('当前考点暂无可练习的题目。');
    return openPractice(view, [view.rows[0]]);
  }

  function draw(view) {
    const root = view.root;
    if (!root?.isConnected) return;
    nodeActions()?.closeWithin(root);
    const active = root.contains(document.activeElement) ? document.activeElement : null;
    const facet = active?.dataset.qbFacet;
    const filter = active?.dataset.qbFilter;
    const subjects = visibleSubjects(view);
    const volumes = view.catalog?.volumes || [];
    const chapters = activeChapters(view);
    const nodes = activeNodes(view);
    const stageLock = view.knowledgeBridge ? 'junior' : view.lockedStage;
    const count = view.selected.size;
    const pages = Math.max(1, Math.ceil(view.total / view.limit) || 1);
    const page = Math.floor(view.offset / view.limit) + 1;
    root.innerHTML = `<section class="qb-panel" data-study-stage="${esc(view.stage)}" aria-label="题库实战中心">
      <div class="qb-head"><h2>题库实战中心</h2><div class="qb-actions">
        ${canPractice(view) ? button('生成今日刷题战报', 'report', { disabled: !view.stats }) : !view.member ? button(app()?.getSession?.() ? '查看练习权益' : '登录记录练习', 'login') : ''}
      </div></div>
      <div data-qb-stats></div>
      ${view.planQuestionIds?.length || view.scopeLabel ? `<div class="qb-actions qb-message"><strong>${esc(view.scopeLabel || '定量计划题组')}${view.pending || view.error ? '' : ` · ${view.total} 道`}</strong>
        ${view.lessonHref && view.planQuestionIds?.length ? `<a class="v2-btn v2-btn-sm" href="${esc(view.lessonHref)}">返回本节教材帮</a>` : ''}
        ${button(view.knowledgeBridge ? '返回本学段题库' : '查看完整题库', 'clear-plan')}</div>` : ''}
      ${!canPractice(view) ? '<p class="qb-hint">每科可完整查看首道题的解析。</p>' : ''}
      <div class="qb-browser wyj-card">
        <div class="qb-facets">
          ${select('学段', 'stage', stageLock ? stages.filter(([stage]) => stage === stageLock) : stages, view.stage, Boolean(stageLock))}
          ${select('学科', 'subjectKey', subjects.map(s => [s.key, s.short || s.label]), view.subjectKey, !subjects.length)}
          ${select('教材分册', 'volumeId', [['', '全部分册'], ...volumes.map(v => [v.id, v.label])], view.volumeId, !volumes.length)}
          ${select('章节', 'chapterId', [['', '全部章节'], ...chapters.map(ch => [ch.id, ch.label])], view.chapterId, !chapters.length)}
          ${select('考点', 'nodeId', [['', '全部考点'], ...nodes.map(node => [node.id, `${node.label}（${Number(node.questionCount || 0)}题）`])], view.nodeId, !nodes.length)}
        </div>
        ${nodeDirectory(view, nodes)}
        <div class="qb-filter-strip"><div class="qb-filter-tabs" role="group" aria-label="题目状态" data-wyj-pill>
          ${filters.filter(([key]) => canPractice(view) || !['new','wrong'].includes(key)).map(([key, caption]) => `<button type="button" data-qb-filter="${key}" aria-pressed="${key === view.filter}">${caption}</button>`).join('')}
        </div><span>${view.pending || view.error ? '' : `共 ${Number(view.total || 0)} 题`}</span></div>
        ${!view.pending && view.fallbackUsed && view.rows.length ? '<p class="qb-hint" role="status">当前考点使用同章节的关联母题练习。</p>' : ''}
      </div>
      ${canPractice(view) ? `<div class="qb-actions qb-selection">
        <span>已选 <strong>${count}</strong> 题</span>
        ${button('选本页', 'select-page', { disabled: view.pending || !view.rows.length })}
        ${count ? button('清空', 'clear-selection') : ''}
        ${button('在线题组', 'group', { disabled: !count })}
        ${button(count ? '导出所选试卷' : '导出本页试卷', 'export', { primary: true, disabled: view.pending || view.exporting || (!count && !view.rows.length) })}
        ${button('导出避坑手册', 'pitfall-handbook', { disabled: view.pending || view.exportingHandbook })}
        ${button('录入纸质作答', 'offline')}
      </div>` : `<div class="qb-actions qb-selection">${button('导出练习卷', 'locked-export')}${button('导出避坑手册', 'pitfall-handbook', { disabled: view.pending })}</div>`}
      ${view.exporting ? '<p class="qb-hint" role="status">正在生成并归档试卷…</p>' : ''}
      ${cards(view)}
      ${!view.error && (page > 1 || view.hasMore) ? `<div class="qb-pager" aria-label="题库分页">
        ${button('上一页', 'previous', { disabled: page <= 1 || view.pending })}
        <span>第 ${page} / ${pages} 页</span>
        ${button('下一页', 'next', { disabled: !view.hasMore || view.pending })}
      </div>` : ''}
    </section>`;

    renderStats(root, view);
    bindNodeMenus(root, view, nodes, chapters);

    root.querySelectorAll('[data-qb-facet]').forEach(control => control.addEventListener('change', () => {
      const key = control.dataset.qbFacet;
      if ((key === 'stage' && stageLock && control.value !== stageLock)
        || (key === 'subjectKey' && !subjects.some(subject => subject.key === control.value))) return draw(view);
      view[key] = control.value;
      view.scopeLabel = view.knowledgeBridge ? '初中关联知识补充' : '';
      if (view.planQuestionIds?.length) {
        view.planQuestionIds = [];
        view.selected.clear();
      }
      view.offset = 0;
      if (key === 'stage' || key === 'subjectKey') {
        view.selected.clear();
        view.volumeId = view.chapterId = view.nodeId = '';
        view.paper = null;
        if (key === 'stage') {
          view.catalog = null;
          const choices = visibleSubjects(view);
          if (!choices.some(subject => subject.key === view.subjectKey)) view.subjectKey = choices[0]?.key || '';
        }
        loadScope(view);
      } else {
        if (key === 'volumeId') view.chapterId = view.nodeId = '';
        if (key === 'chapterId') view.nodeId = '';
        loadQuestions(view);
      }
    }));
    root.querySelectorAll('[data-qb-filter]').forEach(control => control.addEventListener('click', () => {
      view.filter = control.dataset.qbFilter;
      if (view.filter !== 'mother' && !view.planQuestionIds?.length) view.scopeLabel = view.knowledgeBridge ? '初中关联知识补充' : '';
      view.offset = 0;
      loadQuestions(view);
    }));
    root.querySelectorAll('[data-qb-select]').forEach(input => input.addEventListener('change', () => {
      const question = view.rows[Number(input.dataset.qbSelect)];
      if (input.checked && !addToSelection(view, question)) input.checked = false;
      else if (!input.checked) view.selected.delete(question.qId);
      const index = input.dataset.qbSelect;
      draw(view);
      root.querySelector(`[data-qb-select="${index}"]`)?.focus({ preventScroll: true });
    }));
    root.querySelectorAll('[data-qb-detail]').forEach(control => control.addEventListener('click', () => {
      openDetails(view, view.rows[Number(control.dataset.qbDetail)]);
    }));
    root.querySelectorAll('[data-qb-practice]').forEach(control => control.addEventListener('click', () => {
      openPractice(view, [view.rows[Number(control.dataset.qbPractice)]]);
    }));
    bind(root, 'group', () => openPractice(view, [...view.selected.values()]));
    bind(root, 'clear-selection', () => { view.selected.clear(); draw(view); });
    bind(root, 'select-page', () => {
      for (const row of view.rows) if (!addToSelection(view, row)) break;
      draw(view);
    });
    bind(root, 'login', () => app()?.getSession?.() ? openLocked('记录练习', view) : app()?.openLogin?.());
    bind(root, 'locked-export', () => openLocked('导出练习卷', view));
    bind(root, 'report', async () => {
      await loadStats(view);
      if (view.root?.isConnected) openReport(view);
    });
    bind(root, 'export', () => exportPaper(view));
    bind(root, 'pitfall-handbook', () => exportPitfallHandbook(view));
    bind(root, 'offline', () => view.paper ? openOffline(view, view.paper) : openPaperLookup(view));
    bind(root, 'reload', () => view.catalog ? loadQuestions(view) : loadScope(view));
    bind(root, 'clear-plan', () => {
      view.planQuestionIds = [];
      view.offset = 0;
      view.selected.clear();
      if (view.scopeLabel) {
        view.scopeLabel = '';
        view.volumeId = view.chapterId = view.nodeId = '';
        view.filter = 'all';
      }
      if (view.knowledgeBridge) {
        view.knowledgeBridge = false;
        view.stage = view.lockedStage;
        view.subjectKey = view.allowed?.[0] || store().getState().selectedSubject || 'math';
        return loadScope(view);
      }
      loadQuestions(view);
    });
    bind(root, 'previous', () => { view.offset = Math.max(0, view.offset - view.limit); loadQuestions(view); });
    bind(root, 'next', () => { view.offset += view.limit; loadQuestions(view); });
    if (facet) root.querySelector(`[data-qb-facet="${CSS.escape(facet)}"]`)?.focus({ preventScroll: true });
    if (filter) root.querySelector(`[data-qb-filter="${CSS.escape(filter)}"]`)?.focus({ preventScroll: true });
    renderQuestionMath(root);
  }

  function addToSelection(view, row) {
    if (view.selected.has(row.qId)) return true;
    if (view.selected.size >= selectionLimit) {
      toast(`一次最多选择 ${selectionLimit} 道题。`);
      return false;
    }
    view.selected.set(row.qId, row);
    return true;
  }

  async function loadScope(view) {
    syncScope(view);
    const sequence = (view.scopeSequence || 0) + 1;
    view.scopeSequence = sequence;
    view.questionSequence = (view.questionSequence || 0) + 1;
    view.rows = [];
    view.total = 0;
    view.hasMore = false;
    view.catalog = null;
    view.membershipLocked = false;
    view.membershipMessage = '';
    if (view.scopedMembership) {
      view.stats = null;
      view.statsError = '';
      view.statsSequence = (view.statsSequence || 0) + 1;
    }
    view.pending = true;
    view.error = '';
    if (!view.knowledgeBridge && view.allowed && !view.allowed.length) {
      view.pending = false;
      view.accessDenied=true;view.error = '请联系老师为账号绑定练习科目。';
      draw(view);
      return;
    }
    draw(view);
    if (!view.stats && !view.statsSequence) void loadStats(view);
    try {
      const result = await request(query('catalog', { stage: view.stage, subjectKey: view.subjectKey }), { publicPreview: view.publicPreview });
      if (view.scopeSequence !== sequence) return;
      view.catalog = result;
      view.membershipLocked = Boolean(result.membershipLocked);
      view.membershipMessage = result.membershipMessage || '';
      if (view.membershipLocked && ['new', 'wrong'].includes(view.filter)) view.filter = 'all';
      view.subjectKey = result.subjectKey || view.subjectKey;
      if (!visibleSubjects(view).some(subject => subject.key === view.subjectKey)) {
        view.subjectKey = visibleSubjects(view)[0]?.key || '';
        view.pending = false;
        if (view.subjectKey) return loadScope(view);
        view.accessDenied=true;view.error = '请联系老师为账号绑定练习科目。';
        draw(view);
        return;
      }
      if (view.nodeId && !view.planQuestionIds?.length) {
        const chapter = activeChapters(view).find(item => item.id === view.nodeId);
        if (chapter) { view.chapterId = chapter.id; view.nodeId = ''; }
        else if (!activeNodes(view).some(item => item.id === view.nodeId)) view.nodeId = '';
      }
      syncScope(view);
      view.paper = readPaper(view);
      // Only open the existing form after the catalog confirms membership for this subject.
      if (view.refillSubject && view.refillSubject === view.subjectKey && canPractice(view)
          && !view.publicPreview && view.root?.isConnected && location.pathname === '/qbank') {
        view.refillSubject = '';
        if (view.paper?.subjectKey === view.subjectKey) openOffline(view, view.paper);
        else openPaperLookup(view);
      }
      if (view.scopedMembership) void loadStats(view);
      await loadQuestions(view);
    } catch (error) {
      if (view.scopeSequence !== sequence) return;
      view.pending = false;
      view.accessDenied=[401,402,403].includes(error.status);view.error=view.accessDenied?'当前账号没有此科目权限。':'题库目录暂时无法读取，当前筛选已保留。';
      draw(view);
    }
  }

  async function loadQuestions(view) {
    syncScope(view);
    const sequence = (view.questionSequence || 0) + 1;
    view.questionSequence = sequence;
    view.pending = true;
    view.error = '';
    draw(view);
    try {
      const params = { stage: view.stage, subjectKey: view.subjectKey, volumeId: view.volumeId,
        chapterId: view.chapterId, nodeId: view.nodeId, filter:view.filter==='variants-only'?'variant':view.filter,
        ...(view.filter==='variants-only'?{strict:'1'}:{}),offset:view.offset,limit:view.limit,
        questionIds: view.planQuestionIds?.join(',') || '' };
      const data = await request(query('questions', params), { publicPreview: view.publicPreview });
      if (view.questionSequence !== sequence) return;
      view.rows = data.items || [];
      if (typeof data.membershipLocked === 'boolean') {
        view.membershipLocked = data.membershipLocked;
        view.membershipMessage = data.membershipMessage || '';
      }
      view.total = Number(data.total || 0);
      view.offset = Number(data.offset ?? view.offset);
      view.limit = Number(data.limit || pageSize);
      view.hasMore = Boolean(data.hasMore ?? (view.offset + view.rows.length < view.total));
      view.fallbackUsed = Boolean(data.fallbackUsed);
      if (view.shortCount && view.rows.length && !view.membershipLocked && view===renderedView) {
        const short=view.rows.slice(0,view.shortCount);
        view.shortCount=0;
        queueMicrotask(()=>{if(view===renderedView && view.root?.isConnected) void openPractice(view,short);});
      }
    } catch (error) {
      if (view.questionSequence !== sequence) return;
      view.accessDenied=[401,402,403].includes(error.status);view.error=view.accessDenied?'当前账号没有此科目权限。':'题库服务暂时不可用，当前筛选已保留。';
      view.rows = [];
    } finally {
      if (view.questionSequence === sequence) {
        view.pending = false;
        draw(view);
      }
    }
  }

  async function loadStats(view) {
    if (!canPractice(view)) return;
    const sequence = (view.statsSequence || 0) + 1;
    view.statsSequence = sequence;
    try {
      const path = view.scopedMembership ? query('stats', { stage: view.stage, subjectKey: view.subjectKey })
        : view.lockedStage ? query('stats', { stage: view.lockedStage }) : 'stats';
      const data = await request(path, { upgradeOnLocked: false });
      if (view.statsSequence !== sequence) return;
      view.stats = data;
      view.statsError = '';
    } catch (error) {
      if (view.statsSequence !== sequence) return;
      view.statsError = '刷题统计暂时无法读取。';
    }
    if (view === renderedView && view.root?.isConnected) renderStats(view.root, view);
  }

  function openGreenLamps(view) {
    const nodeIds = new Set(store().getAllNodesForStage(view.stage, view.subjectKey).map(node => node.nodeId));
    const greens = (view.stats?.nodeProgress || []).filter(node => node.light === 'green');
    const fallback = greens.length && !greens.some(node => nodeIds.has(node.nodeId)) ? greens[0] : null;
    app()?.openQbankLights?.({
      stage: fallback?.stage || view.stage,
      subjectKey: fallback?.subject || fallback?.subjectKey || view.subjectKey,
      lightFilter: 'green'
    });
  }

  function openDialog(view, title, html, { drawer = false } = {}) {
    activeDialog?.close();
    const dialog = document.createElement('dialog');
    const opener = document.activeElement;
    let destroyed = false;
    const cleanups = [];
    dialog.className = 'qb-dialog no-print';
    dialog.dataset.qbView = view.key;
    dialog.setAttribute('aria-labelledby', 'qbDialogTitle');
    dialog.innerHTML = `<header class="qb-dialog-head"><h2 id="qbDialogTitle">${esc(title)}</h2>
      <button type="button" class="v2-btn v2-btn-sm" data-qb-close aria-label="关闭弹窗">关闭</button></header>
      <div class="qb-dialog-body">${html}</div>`;
    document.body.append(dialog);
    if (!drawer || !window.WYJMotion) {
      dialog.addEventListener('cancel', event => { event.preventDefault(); dialog.close(); });
      dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
      dialog.querySelector('[data-qb-close]').onclick = () => dialog.close();
    } else dialog.querySelector('[data-qb-close]').setAttribute('data-wyj-drawer-close', '');
    dialog.addEventListener('close', () => {
      if (destroyed) return;
      destroyed = true;
      cleanups.forEach(cleanup => cleanup());
      if (activeDialog === dialog) activeDialog = null;
      dialog.remove();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }, { once: true });
    activeDialog = dialog;
    if (drawer && window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
    else dialog.showModal();
    renderQuestionMath(dialog);
    return { dialog, body: dialog.querySelector('.qb-dialog-body'), cleanups };
  }

  async function loadDetail(view, row, { analysis = false } = {}) {
    const cacheKey = [view.stage, view.subjectKey, row.qId, analysis].join(':');
    if (view.details.has(cacheKey)) return view.details.get(cacheKey);
    const data = await request(query('question', { stage: view.stage, subjectKey: view.subjectKey, qId: row.qId, analysis: analysis ? '1' : '' }),
      { publicPreview: view.publicPreview, upgradeOnLocked: false });
    if (!data.question?.qId) throw new Error('该题的详情暂时不可用。');
    const detail = { ...row, ...data.question, membershipLocked: data.membershipLocked ?? data.question.membershipLocked,
      membershipMessage: data.membershipMessage || data.question.membershipMessage, trial: data.trial === true };
    view.details.set(cacheKey, detail);
    return detail;
  }

  function mountDeepDetails(view, root, question) {
    const details = root.querySelector('[data-qb-deep]');
    if (!details) return;
    const status = details.querySelector('[data-qb-deep-body]');
    let pending = false;
    let loaded = false;
    details.addEventListener('toggle', async () => {
      if (!details.open || pending || loaded) return;
      pending = true;
      status.textContent = '正在读取详情…';
      try {
        const rich = await loadDetail(view, question, { analysis: true });
        if (!details.isConnected) return;
        status.innerHTML = analysisMarkup(rich);
        renderQuestionMath(status);
        loaded = true;
      } catch (error) {
        if (!details.isConnected) return;
        trialAccess()?.openForError(error, { trackBand: view.stage });
        status.textContent = error.message || '暂时无法读取解析。';
      } finally {
        pending = false;
      }
    });
  }

  function choiceList(question) {
    return (question.options || []).map((option, index) => {
      const label = String(option?.text || option?.label || option);
      const key = option?.key || label.match(/^\s*([A-H])\s*[.．、:：)）]/i)?.[1] || String.fromCharCode(65 + index);
      return { label, key: String(key).toUpperCase() };
    });
  }

  function choiceKey(answer) {
    return String(answer || '').normalize('NFKC').trim()
      .match(/^(?:(?:参考)?答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1]
      ?.toUpperCase().match(/[A-H]/g)?.sort().join('') || '';
  }

  function multipleChoice(question) {
    return /多选|多项|不定项/.test(question.questionType || '') || choiceKey(question.answer).length > 1;
  }

  function toggleChoice(question, picked, letter) {
    const letters = new Set(multipleChoice(question) ? picked || '' : '');
    if (letters.has(letter)) letters.delete(letter);
    else letters.add(letter);
    return [...letters].sort().join('');
  }

  function figure(question, label = '题目配图') {
    const svg = question.diagramSvg;
    if (svg) return `<img class="qb-figure" src="data:image/svg+xml,${esc(encodeURIComponent(svg))}" alt="题目配图">`;
    if (!question.imageUrl) return '';
    try {
      const url = new URL(question.imageUrl, location.origin);
      if (['https:', 'http:'].includes(url.protocol)) return `<img class="qb-figure" src="${esc(url.href)}" alt="${esc(label)}">`;
    } catch (_) {}
    return '';
  }

  function stemMarkup(question) {
    const passage = question.passageText || question.passage;
    return `${typeof passage === 'string' && passage ? `<details class="qb-passage"><summary>阅读材料</summary><p>${esc(passage)}</p></details>` : ''}
      <p class="qb-full-stem">${content(question, question.stem || question.stemText)}</p>${figure(question)}`;
  }

  function analysisMarkup(question, result = {},includeNote=true) {
    const shortcut=includeNote?window.ContentFeedback?.questionShortcut?.(question)||'':'';
    if (question.manualEntry) {
      const answer = result.answer ?? question.answer;
      if (!answer) return '<p>请先独立作答，提交后可查看答案和解析。</p>';
      return `<div class="qb-analysis">${shortcut}${trialAccess()?.badge(question.trial) || ''}
        <p><strong>参考答案</strong> ${content(question, answer)}</p>
        <div class="qb-analysis-block"><h4>解析</h4><p>${content(question, result.analysis ?? question.analysis)}</p>
          ${figure({ imageUrl: result.analysisImageUrl || question.analysisImageUrl }, '解析配图')}</div></div>`;
    }
    const material = question.mathStudy || {};
    const textbook = question.textbookRef || material.dim1_prerequisites?.textbookRef;
    const deepStudy = result.deepStudy || question.deepStudy;
    const deep = Array.isArray(deepStudy?.sections) ? deepStudy.sections : [];
    const hasPractical = Boolean(deepStudy?.practical || deepStudy?.enPractical || deepStudy?.kind === 'senior_physics');
    const panel = window.MingshiV2NineDimensions?.render({ ...question, deepStudy });
    const processFigure = window.MingshiV2NineDimensions?.renderProcessFigure?.(result.processFigure || question.processFigure);
    const rawNote = material.dim9_masterNote?.noteMarkdown;
    const answer = result.answer ?? question.answer;
    const analysis = result.analysis ?? question.analysis;
    const sections = panel || deep.map(section => `<details class="${section.isMasterNote ? 'qb-note' : ''}">
      <summary>${esc(String(section.heading || '深度解析').replace(/名师/g, '老师'))}</summary>
      <p>${esc(section.body)}</p></details>`).join('');
    return `<div class="qb-analysis">
      ${shortcut}${trialAccess()?.badge(question.trial) || ''}
      ${textbook && !panel ? `<p class="qb-source"><strong>教材溯源</strong> ${esc(textbook)}</p>` : ''}
      ${answer ? `<p><strong>参考答案</strong> ${esc(answer)}</p>` : ''}
      ${analysis && !(hasPractical && panel) ? panel&&deep.length===9?
        `<details class="qb-analysis-block"><summary>核对原解析</summary><p>${esc(analysis)}</p></details>`:
        `<div class="qb-analysis-block"><h4>解析</h4><p>${esc(analysis)}</p></div>` : ''}
      ${processFigure || ''}
      ${sections}
      ${!panel && rawNote && !deep.some(section => section.isMasterNote) ? `<details class="qb-note"><summary>老师微笔记</summary><p>${esc(rawNote)}</p></details>` : ''}
    </div>`;
  }

  function knowledgeSourceHref(source, modelId) {
    const { stage, subjectKey, bookId, chapterId, sectionId } = source;
    const query = new URLSearchParams({
      band: stage === 'art_culture' ? 'art' : stage, sub: subjectKey, bookId, chapterId, sectionId
    });
    if (modelId) query.set('modelId', modelId);
    return '/knowledge?' + query;
  }

  function knowledgeSourceDiagram(source) {
    return source.svgDiagram ? `<figure class="qb-knowledge-diagram"><img alt="${esc(source.diagramAlt || source.title)}"
      src="data:image/svg+xml,${encodeURIComponent(source.svgDiagram)}"></figure>` : '';
  }

  function knowledgeModelMarkup(source, model) {
    return `<section class="qb-knowledge-model"><h5>${esc(model.title)}</h5>${knowledgeSourceDiagram(model)}
      ${model.triggers?.length ? `<p><strong>识别特征</strong> ${model.triggers.map(esc).join(' · ')}</p>` : ''}
      <p><strong>核心结论</strong> ${esc(model.conclusion)}</p>
      ${model.method?.length ? `<p><strong>破题方法</strong></p><ol>${model.method.map(step =>
        `<li><strong>${esc(step.title)}</strong> ${esc(step.body)}</li>`).join('')}</ol>` : ''}
      ${window.MingshiV2Modules.ModuleKnowledge?.authoredPracticeMarkup?.(model.authoredPractice) || ''}
      <a class="v2-btn v2-btn-sm" href="${esc(knowledgeSourceHref(source, model.id))}">查看本节应用模型</a></section>`;
  }

  function mountKnowledgeSource(body, view, question) {
    const details = body.querySelector('[data-qb-knowledge-source]');
    if (!details) return;
    const output = details.querySelector('[data-qb-knowledge-output]');
    let state = '';
    details.addEventListener('toggle', async () => {
      if (!details.open || state) return;
      state = 'loading';
      output.textContent = '正在查找教材帮讲解…';
      try {
        const params = new URLSearchParams({ qId: question.qId, stage: view.stage, subject: question.subjectKey || view.subjectKey });
        const data = await api().requestJson('/api/v1/knowledge/question-source?' + params, { upgradeOnLocked: false });
        if (!details.isConnected) return;
        const sources = (data.sources || []).filter(source => source?.sectionId && source.bookId && source.chapterId && source.stage && source.subjectKey);
        if (!sources.length) {
          output.textContent = '这道题暂无已核对的教材帮定位。';
        } else {
          output.innerHTML = sources.map(source => `<article class="qb-knowledge-match">
            <h4>${esc(source.title)}</h4>
            <p class="qb-knowledge-location">${[source.edition, source.bookTitle, source.chapterTitle, source.sectionTitle].filter(Boolean).map(esc).join(' / ')}</p>
            <p>${esc(source.excerpt)}</p>${source.formula ? `<p class="qb-knowledge-formula">${esc(source.formula)}</p>` : ''}
            ${knowledgeSourceDiagram(source)}
            ${source.pitfalls?.length ? `<table class="qb-knowledge-traps"><caption>易错对比</caption><thead><tr>
              <th scope="col">常见误解</th><th scope="col">正确判断</th></tr></thead><tbody>${source.pitfalls.map(row =>
                `<tr><td>${esc(row.trap)}</td><td>${esc(row.correct)}</td></tr>`).join('')}</tbody></table>` : ''}
            ${(source.models || []).filter(model => model?.id).map(model => knowledgeModelMarkup(source, model)).join('')}
            <a class="v2-btn v2-btn-sm" href="${esc(knowledgeSourceHref(source))}">查看本节完整讲解</a>
          </article>`).join('');
          app()?.renderMath?.(output);
        }
        state = 'loaded';
      } catch (error) {
        if (details.isConnected) output.textContent = error.message || '教材帮定位暂时无法读取。';
        state = '';
      }
    });
  }

  async function openDetails(view, question, linked) {
    const title = question.manualNodeTitle || question.nodeTitle || '题目详情';
    const { body, dialog } = openDialog(view, title, '<p role="status">正在读取题目详情…</p>', { drawer: true });
    const targetFor = rich => ({ type: 'question', id: rich.qId, band: view.stage, subject: rich.subjectKey || view.subjectKey,
      node: view.nodeId || view.chapterId || rich.manualNodeId || linked?.node || '' });
    const heading = dialog.querySelector('.qb-dialog-head');
    const links = window.CommandPalette;
    const sync = location.pathname === '/qbank';
    dialog.dataset.qbQuestion = question.qId;
    dialog.addEventListener('close', () => { if (!activeDialog) syncScope(view); }, { once: true });
    links?.bindDetail(dialog, targetFor(question), heading, { sync });
    try {
      const rich = await loadDetail(view, question);
      if (!dialog.isConnected) return;
      const list = choiceList(rich);
      const allowed = canPractice(view) && !rich.membershipLocked;
      body.innerHTML = `${stemMarkup(rich)}
        ${list.length ? `<ul class="qb-option-list">${list.map(option => `<li>${content(rich, option.label)}</li>`).join('')}</ul>` : ''}
        ${allowed ? `${analysisMarkup(rich)}<details class="qb-knowledge-source" data-qb-knowledge-source>
          <summary>调用教材帮知识溯源</summary><div data-qb-knowledge-output aria-live="polite"></div></details>` : ''}
        <div class="qb-actions">${allowed ? button('在线练习', 'start', { primary: true })
          : `${button('查看解析', 'view-analysis', { primary: true })}${button('在线作答', 'locked-practice')}${button('导出练习卷', 'locked-export')}`}</div>
        ${allowed ? '' : (window.ContentFeedback?.questionShortcut?.(rich,view)||'')+'<div data-qb-trial-analysis aria-live="polite"></div>'}`;
      bind(body, 'view-analysis', async event => {
        const trigger = event.currentTarget;
        const output = body.querySelector('[data-qb-trial-analysis]');
        trigger.disabled = true;
        output.textContent = '正在读取解析…';
        try {
          const full = await loadDetail(view, rich, { analysis: true });
          if (!dialog.open) return;
          output.innerHTML = analysisMarkup(full,{},false);
          body.insertBefore(output, trigger.parentElement);
          renderQuestionMath(output);
          trigger.hidden = true;
        } catch (error) {
          if (!dialog.open) return;
          trialAccess()?.openForError(error, { trackBand: view.stage });
          output.textContent = error.message || '暂时无法读取解析。';
        } finally {
          trigger.disabled = false;
        }
      });
      bind(body, 'locked-practice', () => openLocked('在线作答', view, rich));
      bind(body, 'locked-export', () => openLocked('导出练习卷', view, rich));
      bind(body, 'start', () => openPractice(view, [rich]));
      if (allowed) mountKnowledgeSource(body, view, rich);
      const target = targetFor(rich);
      links?.bindDetail(dialog, target, heading, { sync });
      const feedback = document.createElement('div');
      body.append(feedback);
      const note=body.querySelector('[data-pitfall-shortcut]');
      window.ContentFeedback?.mount(feedback,{...target,node:rich.manualNodeId||target.node,inlineNote:!!note});
      const returnTo=new URL(location.href);
      if(note&&returnTo.searchParams.get('note')==='1'&&returnTo.searchParams.get('qid')===rich.qId){
        note.open=true;
        note.querySelector('summary')?.focus({preventScroll:true});
        note.scrollIntoView({block:'center'});
        returnTo.searchParams.delete('note');
        history.replaceState(history.state,'',returnTo);
      }
      renderQuestionMath(body);
    } catch (error) {
      if (linked && dialog.open && links && [400, 403, 404].includes(error.status)) {
        dialog.close();
        void links.openDetail({ ...linked, type: 'question', id: question.qId }, { native: false });
        return;
      }
      body.textContent = error.message || '题目详情暂时无法读取。';
    }
  }

  function objective(question) {
    return question.isObjective ?? (choiceList(question).length > 0 || /填空|判断|单选|多选|客观/.test(question.questionType || ''));
  }

  function answerMarkup(view, question, index) {
    const choices = choiceList(question);
    const multi = multipleChoice(question);
    return `<fieldset class="qb-attempt" data-qb-attempt="${index}" tabindex="-1"><legend>第 ${index + 1} 题</legend>
      ${stemMarkup(question)}
      ${choices.length ? `<div class="qb-choice-list">${choices.map(option => `<label>
        <input type="${multi ? 'checkbox' : 'radio'}" name="q${index}" value="${esc(option.key)}" data-drill-option="${esc(option.key)}"> ${content(question, option.label)}</label>`).join('')}</div>`
        : question.blankCount > 1 ? Array.from({ length: question.blankCount }, (_, n) =>
          `<label class="qb-answer-label">第 ${n + 1} 空<input class="v2-input" name="q${index}" maxlength="2000"></label>`).join('')
          : `<label class="qb-answer-label">作答<textarea class="v2-input" name="q${index}" rows="2" maxlength="2000"></textarea></label>`}
      ${view.member ? `<details class="qb-writing"><summary>手写核验</summary>
        <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
          <canvas class="v2-hw-canvas" data-hw-canvas aria-label="第 ${index + 1} 题手写区"></canvas>
          <div class="v2-hw-placeholder">请用触控笔或鼠标书写</div>
        </div>
        <div class="qb-actions">${button('撤销', 'undo')}${button('清空', 'erase')}${button('核验手写', 'verify', { primary: true })}</div>
        <p role="status" data-qb-writing-status></p>
      </details>` : ''}
      ${question.manualEntry ? '' : !objective(question) && view.member ? `<details class="qb-self-check drill-solution" data-drill-explanation><summary>对照答案自评</summary>
        ${question.answer !== undefined ? analysisMarkup(question) : '<div data-qb-deep-body></div>'}
        <label><input type="radio" name="self${index}" value="right"> 做对</label>
        <label><input type="radio" name="self${index}" value="wrong"> 做错</label>
      </details>` : `<details class="drill-solution" data-drill-explanation${question.answer === undefined ? ' data-qb-deep' : ''}><summary>查看答案与解析</summary>
        ${question.answer === undefined ? '<div data-qb-deep-body></div>' : analysisMarkup(question)}</details>`}
      <p class="qb-message" role="status" data-drill-grade></p>
      ${window.MingshiDrillShortcuts?.hint || ''}
    </fieldset>`;
  }

  function hookWriting(card, question, proofMap, cleanups) {
    const writing = card.querySelector('.qb-writing');
    if (!writing) return;
    const canvas = writing.querySelector('canvas');
    const status = writing.querySelector('[data-qb-writing-status]');
    let pad;
    let revision = 0;
    const getPad = () => pad ||= window.MingshiHandwritingPad?.mount(canvas, { lineWidth: 3 });
    cleanups.push(() => pad?.destroy?.());
    writing.addEventListener('toggle', () => { if (writing.open) getPad()?.resize?.(); });
    const change = action => {
      getPad()?.[action]?.();
      revision++;
      proofMap.delete(question.qId);
      status.textContent = '';
    };
    bind(writing, 'undo', () => change('undo'));
    bind(writing, 'erase', () => change('clear'));
    canvas.addEventListener('pointerdown', () => { revision++; proofMap.delete(question.qId); status.textContent = ''; });
    bind(writing, 'verify', async event => {
      const control = event.currentTarget;
      const controller = getPad();
      if (!controller || controller.isEmpty()) {
        status.textContent = '请先书写答案。';
        return;
      }
      control.disabled = true;
      const submissionRevision = revision;
      status.textContent = '正在核验手写答案…';
      try {
        const result = await api().verifyHandwriting({ taskType: 'practice_general', itemId: question.qId,
          stem: question.stem, imageBase64: controller.toDataURL({ mimeType: 'image/png', maxWidth: 1000 }),
          context: 'qbank', verifyFor: 'qbank', gradingMode: objective(question) ? 'objective' : 'subjective' });
        const proof = result.handwritingProof || result.proof;
        if (result.pendingReview) throw new Error(result.feedback || '结论正确、过程待评，请补充解题过程。');
        if (result.fallbackRequired || !proof) throw new Error(result.reason || '未能验证手写答案，请重试或改用键入。');
        if (submissionRevision !== revision) {
          status.textContent = '手写内容已修改，请重新核验。';
          return;
        }
        proofMap.set(question.qId, proof);
        status.textContent = result.feedback || (result.passed ? '手写核验通过。' : '手写核验已完成，答案有误。');
      } catch (error) {
        status.textContent = error.message || '手写核验失败。';
      } finally {
        control.disabled = false;
      }
    });
  }

  function resultsMarkup(questions, results, saved) {
    const byId = new Map((results || []).map(result => [result.questionId || result.qId, result]));
    const correct = results.filter(result => result.isCorrect).length;
    const pending = results.filter(result => result.pendingReview).length;
    const scored = results.length - pending;
    return `<div class="qb-results-status" role="status">${scored ? '答对 ' + correct + ' / ' + scored + ' 题' + (saved ? ' · 已记录' : '') : ''}${pending ? (scored ? ' · ' : '') + pending + ' 题待核对，暂不计分' : ''}</div>
      ${questions.map((question, index) => {
        const result = byId.get(question.qId);
        if (!result) return '';
        return `<article class="qb-result" data-qb-result="${index}" tabindex="-1">
          <h3>第 ${index + 1} 题 <span class="qb-tag qb-tag-${result.pendingReview ? 'pending' : result.isCorrect ? 'correct' : 'wrong'}">${result.pendingReview ? '待评' : result.isCorrect ? '正确' : '错误'}</span> <small>${esc(result.gradeSource || '自动核验')}</small>${result.greenPulse ? ' <span class="workbench-node-badge"><i class="v2-dot green wyj-green-pulse"></i>绿灯</span>' : ''}</h3>
          ${result.feedback ? `<p class="qb-message">${esc(result.feedback)}</p>` : ''}
          ${stemMarkup(question)}<details class="drill-solution" data-drill-explanation open><summary>作答解析</summary>${analysisMarkup(question, result)}</details>
          ${!question.manualEntry && question.answer === undefined && !result.deepStudy ? '<details data-qb-deep><summary>查看深度解析</summary><div data-qb-deep-body></div></details>' : ''}
          ${window.MingshiDrillShortcuts?.hint || ''}
        </article>`;
      }).join('')}`;
  }

  function afterSubmission(view, payload) {
    if (payload.questionResults?.some(row => row.questionId?.startsWith('manual_'))) view.details.clear();
    if (app()?.getSession?.()?.studentId === view.owner) {
      store().syncQbankProgress?.(payload);
      if (payload.planProgress) {
        store().syncDynamicPlans?.(payload.planProgress);
        window.MingshiV2Modules.ModuleDynamicPlan?.invalidateProgress?.(store().getState());
      }
    }
    void loadStats(view);
    void loadQuestions(view);
  }

  function togglePracticeExplanation(card) {
    const details = card.querySelector('[data-drill-explanation]');
    if (!details) return false;
    details.open = !details.open;
    return true;
  }

  async function nextRelatedPractice(view, question, journey, dialog, status) {
    const nodeId = question.manualNodeId || question.nodeId;
    if (!nodeId || journey.loading) return;
    journey.loading = true;
    status.textContent = '正在查找下一道同源母题…';
    try {
      const limit = 24;
      for (let offset = 0; dialog.open; offset += limit) {
        const page = await request(query('questions', { stage: view.stage, subjectKey: view.subjectKey, nodeId, filter: 'mother', offset, limit }));
        if (!dialog.open) return;
        const next = (page.items || []).find(item => !journey.seen.has(item.qId) && (item.manualNodeId || item.nodeId) === nodeId);
        if (next) {
          const detail = await loadDetail(view, next);
          if (dialog.open) await openPractice(view, [detail], journey);
          return;
        }
        if (!page.hasMore) break;
      }
      status.textContent = '本考点的同源母题已浏览完。';
    } catch (error) {
      status.textContent = error.message || '暂时无法读取下一题。';
    } finally {
      journey.loading = false;
    }
  }

  async function openPractice(view, questions, journey = { seen: new Set(), loading: false }) {
    if (!questions.length) return;
    if (!canPractice(view) || questions.some(question => question.membershipLocked)) return openLocked('在线作答', view, questions.find(question => question.membershipLocked));
    if (questions.length === 1 && !questions[0].manualEntry && questions[0].answer === undefined) {
      const { dialog, body } = openDialog(view, '单题练习', '<p role="status">正在准备题目…</p>');
      try {
        const question = await loadDetail(view, questions[0], { analysis: true });
        if (dialog.open) openPractice(view, [{ ...question, answer: question.answer ?? '' }], journey);
      } catch (error) {
        body.textContent = error.message || '暂时无法开始练习。';
      }
      return;
    }
    questions.forEach(question => journey.seen.add(question.qId));
    let submissionId = crypto.randomUUID();
    const { body, dialog, cleanups } = openDialog(view, questions.length === 1 ? '单题练习' : `在线题组 · ${questions.length} 题`, `
      <form data-qb-submission>
        ${questions.map((question, index) => answerMarkup(view, question, index)).join('')}
        <p class="qb-message" role="status" data-qb-feedback></p>
        <button type="submit" class="v2-btn v2-btn-primary">提交并查看解析</button>
      </form>`);
    const proofs = new Map();
    const cards = [...body.querySelectorAll('[data-qb-attempt]')];
    cards.forEach((card, index) => {
      hookWriting(card, questions[index], proofs, cleanups);
      const details = card.querySelector('[data-drill-explanation]');
      if (details?.querySelector('[data-qb-deep-body]')) details.setAttribute('data-qb-deep', '');
      mountDeepDetails(view, card, questions[index]);
    });
    const form = body.querySelector('form');
    const feedback = form.querySelector('[data-qb-feedback]');
    const retryOne = document.createElement('button');
    retryOne.type = 'button';
    retryOne.className = 'v2-btn';
    retryOne.dataset.qbRetryOne = '';
    retryOne.hidden = true;
    retryOne.onclick = () => { if (pendingOne) void gradeCard(cards[pendingOne.index]); };
    feedback.after(retryOne);
    let pendingSubmission = null;
    let submitting = false;
    let pendingOne = null;
    const graded = new Map();
    const shortcuts = window.MingshiDrillShortcuts;
    const answerFor = (values, question, index) => {
      const fields = values.getAll(`q${index}`).map(value => value.trim());
      const answer = question.blankCount > 1 ? (fields.every(Boolean) ? fields.join('；') : '') : fields.join('');
      return { questionId: question.qId, answer, handwritingProof: proofs.get(question.qId),
        selfCheck: values.get(`self${index}`) || undefined };
    };
    const ready = (answer, question) => Boolean(answer.handwritingProof || answer.answer || (!objective(question) && answer.selfCheck));
    const submitBody = (id, answers) => ({ submissionId: id, mode: 'online', answers, stage: view.stage, subjectKey: view.subjectKey });
    const record = (payload, previousLights) => {
      for (const result of payload.questionResults || []) {
        const nodeId = result.nodeId;
        graded.set(result.questionId || result.qId, { ...result,
          greenPulse: previousLights.get(nodeId) === 'red' && payload.nodeStats?.[nodeId]?.light === 'green' });
      }
      afterSubmission(view, payload);
    };
    const lightsBefore = () => new Map(questions.map(question => {
      const id = question.manualNodeId || question.nodeId;
      return [id, view.stats?.nodeStats?.[id]?.light || store().getNodeLightInfo?.(id)?.light];
    }));
    const showResults = () => {
      if (!dialog.open) return;
      cleanups.splice(0).forEach(cleanup => cleanup());
      body.innerHTML = `${resultsMarkup(questions, [...graded.values()], true)}
        <div class="qb-actions"><button type="button" class="v2-btn" data-qb-next-related>下一道同源母题</button></div><p role="status" data-qb-next-status></p>`;
      const status = body.querySelector('[data-qb-next-status]');
      const next = card => {
        void nextRelatedPractice(view, questions[Number(card.dataset.qbResult)], journey, dialog, status);
        return true;
      };
      const resultCards = [...body.querySelectorAll('[data-qb-result]')];
      body.querySelector('[data-qb-next-related]').addEventListener('click', () => next(resultCards.at(-1)));
      body.querySelectorAll('[data-qb-result]').forEach(card => mountDeepDetails(view, card, questions[Number(card.dataset.qbResult)]));
      shortcuts?.mount(body, { cards: '[data-qb-result]', explain: togglePracticeExplanation, next });
      body.querySelector('[data-qb-result]')?.focus();
      renderQuestionMath(body);
    };

    async function gradeCard(card) {
      if (submitting || pendingSubmission) return;
      const index = Number(card.dataset.qbAttempt);
      const question = questions[index];
      if (graded.has(question.qId)) return;
      const status = card.querySelector('[data-drill-grade]');
      if (pendingOne && pendingOne.index !== index) {
        status.textContent = '请先重试上一笔作答。';
        return;
      }
      const answer = answerFor(new FormData(form), question, index);
      if (!pendingOne && !ready(answer, question)) {
        status.textContent = '请作答或完成手写核验后提交。';
        return;
      }
      pendingOne ||= { index, body: submitBody(crypto.randomUUID(), [answer]) };
      submitting = true;
      retryOne.hidden = true;
      feedback.textContent = '';
      status.textContent = '正在核对…';
      card.disabled = true;
      try {
        const previousLights = lightsBefore();
        const payload = await post('submit', pendingOne.body);
        pendingOne = null;
        record(payload, previousLights);
        if (graded.size === questions.length) return showResults();
        const result = graded.get(question.qId);
        if (result) {
          status.textContent = result.feedback || (result.isCorrect ? '作答正确 · 已记录' : '作答有误 · 已记录');
          if (result.greenPulse) status.classList.add('wyj-green-pulse');
        }
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && error.status !== 408) {
          pendingOne = null;
          card.disabled = false;
          feedback.textContent = error.status === 409 ? '提交编号冲突，已保留作答，请重新提交。' : error.message;
        } else {
          retryOne.textContent = '重试第 ' + (index + 1) + ' 题';
          retryOne.hidden = false;
          feedback.textContent = '第 ' + (index + 1) + ' 题尚未确认是否提交成功。重试将使用同一提交编号。';
          retryOne.focus();
        }
        status.textContent = error.message || '提交失败，请重试。';
      } finally { submitting = false; }
    }

    shortcuts?.mount(body, { cards: '[data-qb-attempt]', explain: togglePracticeExplanation,
      submit(card) { void gradeCard(card); return true; } });
    cards[0]?.focus({ preventScroll: true });

    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submitting) return;
      if (pendingOne) {
        const index = pendingOne.index;
        await gradeCard(cards[index]);
        if (!graded.has(questions[index].qId) || !form.isConnected || graded.size === questions.length || !dialog.open) return;
      }
      const values = new FormData(form);
      const answers = questions.flatMap((question, index) => graded.has(question.qId) ? [] : [{ question, answer: answerFor(values, question, index) }]);
      if (!pendingSubmission && answers.some(({ answer, question }) => !ready(answer, question))) {
        feedback.textContent = '请完成每道题的作答或手写核验。主观题也可对照答案自评。';
        return;
      }
      const submit = form.querySelector('button[type=submit]');
      submit.disabled = true;
      submitting = true;
      feedback.textContent = '正在核对…';
      pendingSubmission ||= submitBody(submissionId, answers.map(({ answer }) => answer));
      cards.forEach(card => { card.disabled = true; });
      try {
        const previousLights = lightsBefore();
        const payload = await post('submit', pendingSubmission);
        record(payload, previousLights);
        showResults();
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && error.status !== 408) {
          pendingSubmission = null;
          submissionId = crypto.randomUUID();
          cards.forEach((card, index) => { card.disabled = graded.has(questions[index].qId); });
        }
        feedback.textContent = error.message || '提交失败，请重试。';
        submit.disabled = false;
      } finally { submitting = false; }
    });
  }

  function paperKey(owner, stage, subjectKey) {
    return [owner, stage, subjectKey].map(encodeURIComponent).join(':');
  }

  function readPaper(view) {
    if (!view.member) return null;
    try {
      const key = paperKey(view.owner, view.stage, view.subjectKey);
      const stored = JSON.parse(localStorage.getItem(`mxu_qbank_paper:${key}`) || 'null');
      return stored?.paperId && Array.isArray(stored.questions) && stored.questions.length ? stored : null;
    } catch (_) { return null; }
  }

  function savePaper(view, paper) {
    try {
      const key = paperKey(view.owner, paper.stage, paper.subjectKey);
      localStorage.setItem(`mxu_qbank_paper:${key}`, JSON.stringify(paper));
    } catch (_) {}
  }

  function browserDownload(href, name) {
    const link = document.createElement('a');
    link.href = href;
    link.download = name;
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  async function downloadArchive(href, name) {
    const response = await fetch(href, { headers: { 'X-Paper-Access-Code': api().getAccessCode() } });
    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      if (response.status === 403) api().openMembershipForError(error, { includeFree: true });
      throw new Error(error.message || '试卷已归档，但下载暂时失败。请从「我的下载」重试。');
    }
    const url = URL.createObjectURL(await response.blob());
    browserDownload(url, name);
    setTimeout(() => URL.revokeObjectURL(url), 1200);
  }

  async function exportPaper(view) {
    if (!view.member || view.exporting) return;
    if (view.membershipLocked) return openLocked('导出练习卷', view);
    const selected = view.selected.size ? [...view.selected.values()] : view.rows;
    const { stage, subjectKey, scopeSequence } = view;
    if (!selected.length) return;
    view.exporting = true;
    draw(view);
    try {
      const data = await post('export', { stage, subjectKey, questionIds: selected.map(question => question.qId) });
      if (!data.paperId || !data.file?.downloadUrl) throw new Error('试卷未能归档。');
      if (app()?.getSession?.()?.studentId !== view.owner) return;
      const url = new URL(data.file.downloadUrl, location.origin);
      if (url.origin !== location.origin) throw new Error('试卷下载链接无效。');
      const byId = new Map(selected.map(question => [question.qId, question]));
      const paper = {
        paperId: data.paperId, stage, subjectKey, fileName: data.file.fileName || '题库靶向试卷.docx',
        questions: (data.questionIds || selected.map(question => question.qId)).map(qId => ({
          qId, manualNodeTitle: byId.get(qId)?.manualNodeTitle, stem: byId.get(qId)?.stem || byId.get(qId)?.stemText || ''
        }))
      };
      savePaper(view, paper);
      if (view.scopeSequence === scopeSequence) view.paper = paper;
      window.MingshiDownloads?.refreshList?.({ silent: true });
      await downloadArchive(url.href, paper.fileName);
      toast('试卷已归档到我的下载。', 'success');
    } catch (error) {
      toast(error.message || '导出试卷失败。');
    } finally {
      view.exporting = false;
      draw(view);
    }
  }

  async function exportPitfallHandbook(view) {
    if (!canPractice(view)) return openLocked('导出避坑手册', view);
    if (view.exportingHandbook) return;
    view.exportingHandbook = true;
    draw(view);
    try {
      const subject = visibleSubjects(view).find(item => item.key === view.subjectKey);
      await api().downloadBinaryDocx(`/api/qbank/${query('pitfall-handbook', { stage: view.stage, subjectKey: view.subjectKey })}`, {
        fileName: `${subject?.short || subject?.label || view.subjectKey}避坑手册.docx`
      });
    } catch (error) {
      toast(error.message || '避坑手册导出失败。');
    } finally {
      view.exportingHandbook = false;
      draw(view);
    }
  }

  function openPaperLookup(view) {
    if (!view.member) return;
    const { dialog, body } = openDialog(view, '打开已导出的纸质试卷', `
      <form data-qb-paper-lookup>
        <label class="qb-answer-label">试卷编号<input name="paperId" class="v2-input" maxlength="64" required placeholder="输入试卷上印刷的编号"></label>
        <p class="qb-message" role="status"></p>
        <button type="submit" class="v2-btn v2-btn-primary">打开并回填</button>
      </form>`);
    body.querySelector('form').addEventListener('submit', async event => {
      event.preventDefault();
      const form = event.currentTarget;
      const control = form.querySelector('button[type=submit]');
      const status = form.querySelector('[role=status]');
      control.disabled = true;
      status.textContent = '正在读取试卷…';
      try {
        const data = await request(query('paper', { paperId: String(form.elements.paperId.value).trim() }));
        if (!dialog.isConnected) return;
        if (!data.paperId || !data.questionIds?.length) throw new Error('未找到可回填的试卷。');
        const paper = {
          paperId: data.paperId, stage: data.stage, subjectKey: data.subjectKey,
          fileName: '自主刷题练习卷', questions: data.questionIds.map(qId => ({ qId }))
        };
        const prior = readPaper({ ...view, stage: paper.stage, subjectKey: paper.subjectKey });
        if (prior?.paperId === paper.paperId) openOffline(view, prior);
        else {
          savePaper(view, paper);
          if (view.stage === paper.stage && view.subjectKey === paper.subjectKey) view.paper = paper;
          openOffline(view, paper);
        }
      } catch (error) {
        status.textContent = error.message || '试卷暂时无法读取。';
        control.disabled = false;
      }
    });
  }

  function openOffline(view, paper) {
    if (!view.member || !paper?.questions?.length) return;
    const submissionId = paper.submissionId || crypto.randomUUID();
    if (!paper.submissionId) {
      paper.submissionId = submissionId;
      savePaper(view, paper);
    }
    const wrong = new Set(paper.pendingWrongQuestionIds || paper.wrongQuestionIds || []);
    const completed = Boolean(paper.completed);
    const { body, dialog } = openDialog(view, '纸质试卷回填', `
      <div class="qb-actions"><p class="qb-hint">${esc(paper.fileName)} · ${paper.questions.length} 题</p>${button('按编号打开另一份', 'lookup')}</div>
      ${completed ? '<p class="qb-results-status" role="status">这份试卷已回填。</p>' : `
        <p class="qb-hint">勾选做错的题号，收进复习清单。未勾选的题目保留待核对，在线作答后再计正确。</p>
        <form data-qb-offline>
          <div class="qb-offline-grid">${paper.questions.map((question, index) => `
            <label title="${esc(question.manualNodeTitle || '')}"><input type="checkbox" name="wrong" value="${esc(question.qId)}"
              ${wrong.has(question.qId) ? 'checked' : ''} ${paper.pendingWrongQuestionIds ? 'disabled' : ''}> 第 ${index + 1} 题</label>`).join('')}</div>
          <p class="qb-message" role="status"></p>
          <button type="submit" class="v2-btn v2-btn-primary">确认回填</button>
        </form>`}`);
    const form = body.querySelector('form');
    bind(body, 'lookup', () => openPaperLookup(view));
    form?.addEventListener('change', () => {
      paper.wrongQuestionIds = new FormData(form).getAll('wrong');
      savePaper(view, paper);
    });
    form?.addEventListener('submit', async event => {
      event.preventDefault();
      const control = form.querySelector('button[type=submit]');
      const status = form.querySelector('[role=status]');
      const wrongQuestionIds = paper.pendingWrongQuestionIds || new FormData(form).getAll('wrong');
      paper.pendingWrongQuestionIds = wrongQuestionIds;
      savePaper(view, paper);
      form.querySelectorAll('input[name=wrong]').forEach(input => { input.disabled = true; });
      control.disabled = true;
      status.textContent = '正在记录试卷结果…';
      try {
        const payload = await post('submit', { submissionId, mode: 'offline_fill', paperId: paper.paperId, wrongQuestionIds });
        paper.completed = true;
        paper.wrongQuestionIds = wrongQuestionIds;
        delete paper.pendingWrongQuestionIds;
        savePaper(view, paper);
        if (dialog.isConnected) {
          body.innerHTML = resultsMarkup(paper.questions, payload.questionResults || [], true);
          const paperScope = { ...view, stage: paper.stage, subjectKey: paper.subjectKey };
          body.querySelectorAll('[data-qb-result]').forEach(card => mountDeepDetails(paperScope, card, paper.questions[Number(card.dataset.qbResult)]));
          app()?.renderMath?.(body);
        }
        afterSubmission(view, payload);
      } catch (error) {
        if (error.status >= 400 && error.status < 500 && error.status !== 409) {
          delete paper.pendingWrongQuestionIds;
          paper.wrongQuestionIds = wrongQuestionIds;
          savePaper(view, paper);
          form.querySelectorAll('input[name=wrong]').forEach(input => { input.disabled = false; });
        }
        status.textContent = error.message || '回填失败，请重试。';
        control.disabled = false;
      }
    });
  }

  function reportData(view) {
    const source = view.stats || {};
    const stats = source.stats || {};
    const today = Number(stats.today || 0);
    const correct = Number(stats.todayCorrect || 0);
    const wrong = Number(stats.todayWrong || 0);
    const date = source.date || store().todayShanghaiIso();
    const greenNodes = (source.nodeProgress || []).filter(node => node.lastGreenAt &&
      new Date(node.lastGreenAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' }) === date);
    return {
      date,
      subject: '全部学科',
      rows: [
        ['今日刷题', `${today} 道`], ['今日答对 / 答错', `${correct} / ${wrong} 道`],
        ['今日正确率', `${today ? Math.round(correct * 1000 / today) / 10 : 0}%`],
        ['今日新增绿灯', `${Number(stats.todayGreen || 0)} 个`]
      ],
      greens: greenNodes.map(node => store().findNodeById(node.nodeId)?.title || node.nodeId),
      wrongs: (source.todayWrongQuestions || []).map(question => ({
        title: question.nodeTitle || question.manualNodeTitle || '待复习考点',
        stem: question.stem || ''
      }))
    };
  }

  function reportMarkup(report) {
    return `<div class="qb-share-card">
      <p>${esc(report.date)} · ${esc(report.subject)}</p>
      <dl>${report.rows.map(([label, value]) => `<div><dt>${esc(label)}</dt><dd>${esc(value)}</dd></div>`).join('')}</dl>
      <section><h3>今日转绿考点</h3>
        ${report.greens.length ? `<ol>${report.greens.map(title => `<li>${esc(title)}</li>`).join('')}</ol>` : '<p>今日暂无转绿记录。</p>'}
      </section>
      <section><h3>今日待复习错题</h3>
        ${report.wrongs.length ? `<ol>${report.wrongs.map(question => `<li><strong>${esc(question.title)}</strong>
          ${question.stem ? `<div>${esc(question.stem)}</div>` : ''}</li>`).join('')}</ol>`
          : '<p>暂无错题记录。</p>'}
      </section>
    </div>`;
  }

  function saveReportImage(report) {
    const canvas = document.createElement('canvas');
    let ctx = canvas.getContext('2d');
    if (!ctx) return;
    const width = 760;
    const summarize = (line, index) => `${index + 1}. ${line}`.replace(/\s+/g, ' ').replace(/\$/g, '').trim().slice(0, 42);
    const groups = [
      ['今日转绿考点', report.greens.length ? report.greens.map(summarize) : ['今日暂无转绿记录。']],
      ['今日待复习错题', report.wrongs.length
        ? report.wrongs.map((question, index) => summarize(question.title + ' · ' + question.stem, index))
        : ['暂无错题记录。']]
    ];
    canvas.width = width;
    canvas.height = 430 + groups.reduce((height, [, lines]) => height + 51 + lines.length * 34, 0);
    ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f5f8ff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#163d7d';
    ctx.fillRect(0, 0, width, 145);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 35px "Microsoft YaHei", sans-serif';
    ctx.fillText('今日刷题战报', 32, 62);
    ctx.font = '22px "Microsoft YaHei", sans-serif';
    ctx.fillText(`${report.date} · ${report.subject}`, 32, 108, width - 64);
    ctx.fillStyle = '#182b4b';
    ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
    report.rows.forEach(([label, value], index) => ctx.fillText(`${label}  ${value}`, 32, 198 + index * 44));
    let cursor = 395;
    for (const [heading, lines] of groups) {
      ctx.font = 'bold 24px "Microsoft YaHei", sans-serif';
      ctx.fillText(heading, 32, cursor);
      cursor += 36;
      ctx.font = '20px "Microsoft YaHei", sans-serif';
      for (const line of lines) {
        ctx.fillText(line, 36, cursor, width - 72);
        cursor += 34;
      }
      cursor += 15;
    }
    ctx.fillStyle = '#5a6f90';
    ctx.font = '15px "Microsoft YaHei", sans-serif';
    ctx.fillText('考点消灯｜自主提分规划与学习效果检测系统 · mrxu.uk', 32, canvas.height - 20);
    canvas.toBlob(blob => {
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      browserDownload(url, `今日刷题战报_${report.date}.png`);
      setTimeout(() => URL.revokeObjectURL(url), 1200);
    }, 'image/png');
  }

  function openReport(view) {
    if (!view.member || !view.stats) return;
    const report = reportData(view);
    const html = reportMarkup(report);
    const { body } = openDialog(view, '今日刷题战报', html + `<div class="qb-actions">
      ${button('保存手机分享图', 'png', { primary: true })}${button('A4 打印', 'print')}
    </div>`);
    app()?.renderMath?.(body);
    bind(body, 'png', () => saveReportImage(report));
    bind(body, 'print', () => {
      document.body.classList.add('qbank-printing');
      window.addEventListener('afterprint', () => document.body.classList.remove('qbank-printing'), { once: true });
      api().printHtmlDocument({ title: '今日刷题战报', subtitle: '考点消灯｜自主提分规划与学习效果检测系统', htmlBody: html });
    });
  }

  // Pending catalog requests may finish after the shared root has switched tabs.
  function unmount() {
    if (!renderedView) return;
    renderedView.root = null;
    renderedView = null;
    activeDialog?.close();
  }

  function render(root, state) {
    const view = getView(state);
    renderedView = view;
    const target = window.CommandPalette?.currentTarget();
    if (activeDialog?.dataset.qbView !== view.key) activeDialog?.close();
    view.root = root;
    if (!view.started) {
      view.started = true;
      loadScope(view);
    } else draw(view);
    if (location.pathname === '/qbank' && target?.type === 'question' && activeDialog?.dataset.qbQuestion !== target.id && view.lastLinkedId !== target.id) {
      view.lastLinkedId = target.id;
      if (!openLinkedDetail(target)) void window.CommandPalette.openDetail(target, { native: false });
    }
    if (!target?.id) view.lastLinkedId = '';
  }

  function openLinkedDetail(target) {
    const view = getView(store().getState());
    if (!view.root?.isConnected || !applyLinkedScope(view, target)) return false;
    if (activeDialog?.dataset.qbQuestion !== target.id) {
      void openDetails(view, { qId: target.id, manualNodeTitle: target.title, manualNodeId: target.node }, target);
    }
    return true;
  }

  function restoreLocation() {
    const state = window.CommandPalette?.readState();
    if (!state) return;
    const view = getView(store().getState());
    if (!view.root?.isConnected) return;
    if (state.qid) {
      const target = window.CommandPalette.currentTarget();
      if (!openLinkedDetail(target)) void window.CommandPalette.openDetail(target, { native: false });
    } else {
      activeDialog?.close();
      applyLinkedScope(view, { band: state.band, subject: state.sub, node: state.node });
    }
  }

  document.addEventListener('command:target', event => {
    if (location.pathname !== '/qbank' || event.detail.type !== 'node') return;
    const view = getView(store().getState());
    if (view.root?.isConnected) applyLinkedScope(view, event.detail);
  });

  function openScope({ stage, subjectKey, questionIds, chapterId = '', nodeId = '', preferVariants = false, motherOnly = false, scopeLabel = '', lessonHref = '', shortCount=0 } = {}) {
    const state = store().getState();
    const view = getView(state);
    if (!view.member || !subjectKey) return false;
    const bridgeScope = Boolean(motherOnly && stage === 'junior' && subjectKey === 'math' && state.scenePreset?.allowJuniorMathBridge
      && ['senior', 'art_culture'].includes(view.lockedStage));
    if (!bridgeScope && view.allowed && !view.allowed.includes(subjectKey)) return false;
    if (!bridgeScope && view.lockedStage && stage && view.lockedStage !== stage) return false;
    view.knowledgeBridge = bridgeScope;
    view.stage = stages.some(([key]) => key === stage) ? stage : view.stage;
    view.subjectKey = subjectKey;
    view.volumeId = '';
    view.chapterId = chapterId;
    view.nodeId = nodeId;
    view.planQuestionIds = Array.isArray(questionIds) ? [...new Set(questionIds.filter(Boolean))].slice(0, 120) : [];
    view.scopeLabel = scopeLabel;
    view.shortCount = Math.min(12, Math.max(0,Number(shortCount)||0));
    view.lessonHref = typeof lessonHref === 'string' && lessonHref.startsWith('/knowledge?') ? lessonHref : '';
    view.filter = motherOnly ? 'mother' : preferVariants ? 'variant' : 'all';
    view.offset = 0;
    view.limit = pageSize;
    view.selected.clear();
    view.catalog = null;
    view.paper = null;
    view.rows = [];
    view.started = false;
    app()?.navigateModule?.('qbank');
    return true;
  }

  function jumpToNode({ stage, subjectKey = 'math', nodeId = '' } = {}) {
    const state = store().getState();
    const view = getView(state);
    const bridge = store().getJuniorMathBridge?.();
    if (!nodeId || !app()?.navigateModule) return false;
    if (view.allowed && subjectKey && !view.allowed.includes(subjectKey)) return false;
    if (view.lockedStage && stage && view.lockedStage !== stage) return false;
    if (bridge?.nodeIds && !bridge.nodeIds.includes(nodeId)) return false;
    view.stage = stages.some(([key]) => key === stage) ? stage : 'junior';
    view.subjectKey = subjectKey || 'math';
    view.volumeId = view.chapterId = '';
    view.nodeId = nodeId;
    view.planQuestionIds = [];
    view.scopeLabel = '';
    view.knowledgeBridge = false;
    view.filter = 'all';
    view.offset = 0;
    view.limit = pageSize;
    view.selected.clear();
    view.catalog = null;
    view.paper = null;
    view.rows = [];
    view.started = false;
    app().navigateModule('qbank');
    return true;
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleQbank = { render, unmount, openScope, jumpToNode, openLinkedDetail, restoreLocation,
    choiceList, choiceKey, multipleChoice, toggleChoice,
    renderSharedAnalysis(root, question) {
      root.innerHTML = analysisMarkup(question);
      if (question.manualEntry || app()?.renderMath) renderQuestionMath(root);
      else window.renderMathInElement?.(root, { throwOnError: false, delimiters: [
        { left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }
      ] });
    } };
})();
