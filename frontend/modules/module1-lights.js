// 考点消灯学习平台 (mrxu.uk) · 模块一：考点消灯盘（全科知识状态总控）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const nodeActions = () => window.MingshiV2Components?.NodeActions;
  const LIGHT_TEXT = {
    gray: '灰灯 · 未学',
    red: '红灯 · 薄弱',
    yellow: '黄灯 · 待巩固',
    green: '绿灯 · 已过关',
    locked_gray: '战略弃考 · 免考保护'
  };
  const CORE_SUBJECTS = ['math', 'en', 'cn', 'hist', 'geo', 'politics'];
  const CORE_LABELS = { math: '数', en: '英', cn: '语', hist: '史', geo: '地', politics: '政' };
  const STAGES = [['junior', '初中'], ['senior', '高中'], ['art_culture', '艺考文化课']];
  const SCENE_HANDOUT_TITLES = {
    full_time: '全脱产冲刺作战讲义',
    weekend_burst: '单科靶向爆破讲义',
    online_member: '九维母题讲义'
  };

  const localUi = {
    search: '',
    expandedChapters: new Set(),
    expandedLocked: new Set(),
    initializedChaptersKey: ''
  };
  const guestPanels = new WeakMap();
  const bridgePanels = new Map();
  const bridgeTitle = '初中关联知识补充';
  const bridgeLights = { red: '红灯 · 薄弱', yellow: '黄灯 · 待巩固', gray: '灰灯 · 未学', green: '绿灯 · 已过关' };
  const bridgeLightRank = { red: 0, yellow: 1, gray: 2, green: 3 };

  function isJuniorTextbookNode(node) {
    return node?.nodeId?.startsWith('junior_math_pep_');
  }

  function volumeOf(chapter) {
    const book = chapter.textbook || chapter.items?.[0]?.textbook || chapter.items?.[0] || {};
    const key = chapter.volumeKey || book.volumeKey || chapter.volume || book.volume || chapter.group;
    const label = chapter.volumeLabel || book.volumeLabel || book.label || key;
    return { key, label };
  }

  function pageOf(node) {
    const book = node.textbook || {};
    const page = node.page ?? book.page ?? book.startPage;
    return Number.isInteger(Number(page)) && Number(page) > 0 ? Number(page) : null;
  }

  function canShowJuniorBridge(state) {
    return ['senior', 'art_culture'].includes(state.stage) && (!state.lockedStage || state.scenePreset?.allowJuniorMathBridge);
  }

  const groupedBridgeNames = {
    '实数与幂':'数系与指数运算',
    '抽样与统计图':'抽样统计与数据分析',
    '集中趋势与离散程度':'抽样统计与数据分析',
    '边角关系与解三角形':'三角形与几何推理',
    '对应关系与几何推理':'三角形与几何推理',
    '空间几何基础':'空间几何与视图',
    '空间视图与直观图':'空间几何与视图'
  };

  function bridgeChoices(state, sourceNode) {
    const store = window.MingshiV2Store;
    const juniorNodes = store.getJuniorRelatedNodes?.() || store.getAllNodesForStage('junior', 'math');
    const seniorNodes = store.getAllNodesForStage(state.stage, 'math');
    const seniorById = new Map(seniorNodes.map(node => [node.nodeId, node]));
    const forward = new Map();
    for (const node of seniorNodes) {
      for (const id of node.juniorBridgeNodeIds || []) {
        if (!forward.has(id)) forward.set(id, []);
        forward.get(id).push(node.nodeId);
      }
    }
    const candidates = juniorNodes.flatMap(node => {
      if (!isJuniorTextbookNode(node) || !node.foundationBridge || !node.bridge?.label) return [];
      const mapped = new Set([...(node.bridge.nodeIds || []), ...(forward.get(node.nodeId) || [])]);
      if (sourceNode && !mapped.has(sourceNode.nodeId) && !sourceNode.juniorBridgeNodeIds?.includes(node.nodeId)) return [];
      const chapters = [...mapped].map(id => seniorById.get(id)?.chapterId).filter(Boolean);
      return [{ node, chapters }];
    });
    const linkedChapters = new Set(candidates.flatMap(candidate => candidate.chapters));
    const redChapters = new Set();
    for (const node of seniorNodes) {
      if (linkedChapters.has(node.chapterId) && !redChapters.has(node.chapterId) && store.getNodeLightInfo(node.nodeId, node).light === 'red') {
        redChapters.add(node.chapterId);
      }
    }
    const byTopic = new Map();
    for (const candidate of candidates) {
      const { node, chapters } = candidate;
      const label = groupedBridgeNames[node.bridge.label] || node.bridge.label;
      const priority = chapters.some(chapter => redChapters.has(chapter));
      const { light: actual, lockedGray } = store.getNodeLightInfo(node.nodeId, node);
      const light = Object.hasOwn(bridgeLights, actual) ? actual : 'gray';
      if (!byTopic.has(label)) byTopic.set(label, { label, priority: false, members: [] });
      const topic = byTopic.get(label);
      topic.priority ||= priority;
      topic.members.push({ node, priority, light, label: bridgeLights[light] + (lockedGray ? ' · 暂缓' : '') });
    }
    for (const topic of byTopic.values()) {
      topic.members.sort((a, b) => Number(b.priority) - Number(a.priority) || bridgeLightRank[a.light] - bridgeLightRank[b.light]);
      topic.light = topic.members.reduce((weakest,member) => bridgeLightRank[member.light] < bridgeLightRank[weakest] ? member.light : weakest,'green');
    }
    return [...byTopic.values()].sort((a, b) => Number(b.priority) - Number(a.priority));
  }

  function bridgeView(state) {
    const key = [state.studentId, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview)].join(':');
    if (!bridgePanels.has(key)) bridgePanels.set(key, { open: false, groups: new Map() });
    return bridgePanels.get(key);
  }

  function bridgeGroupsMarkup(groups, view) {
    return `<div class="lights-bridge-groups">${groups.map(group => {
      const open = view?.groups.get(group.label) ?? (!view || group.priority);
      return `<details class="lights-bridge-group" data-m1-bridge-group="${esc(group.label)}" data-m1-bridge-priority="${group.priority}"${open ? ' open' : ''}>
        <summary><strong>${esc(group.label)}</strong><span>${group.members.length} 个考点</span>
          ${group.priority ? '<span class="lights-bridge-priority">优先补充</span>' : ''}
          <span class="lights-dot" data-m1-bridge-theme-dot data-light="${group.light}" aria-label="组内最薄弱考点 · ${esc(bridgeLights[group.light])}"></span></summary>
        <div class="lights-bridge-actions">${group.members.map(({ node, priority, light, label }) => `<button type="button" class="lights-bridge-chip"
          data-m1-bridge-node="${esc(node.nodeId)}" data-m1-bridge-priority="${priority}" title="${esc(node.bridge.description || node.title)}"
          aria-label="${esc(`${node.title}，${label}${priority ? '，优先补充' : ''}`)}">
          <span>${esc(node.title)}</span>${priority ? '<span class="lights-bridge-priority" aria-hidden="true">优先补充</span>' : ''}
          <span class="lights-dot" data-m1-bridge-dot data-light="${light}" aria-hidden="true"></span></button>`).join('')}</div>
      </details>`;
    }).join('')}</div>`;
  }

  function bridgeEntryMarkup(groups, view) {
    if (!groups.length) return '';
    const priorities = groups.filter(group => group.priority).length;
    return `<details class="lights-bridge-picker" data-m1-bridge-panel${view.open ? ' open' : ''}>
      <summary>${bridgeTitle}${priorities ? ` <span class="lights-bridge-priority">${priorities} 组优先补充</span>` : ''}</summary>
      <p class="lights-bridge-note">高中薄弱红灯对应的初中前置知识，按需点击补充</p>
      ${bridgeGroupsMarkup(groups, view)}</details>`;
  }

  function bindBridge(root, view, sourceNode, close) {
    const panel = root.querySelector('[data-m1-bridge-panel]');
    panel?.addEventListener('toggle', () => { if (panel.isConnected && view) view.open = panel.open; });
    root.querySelectorAll('[data-m1-bridge-group]').forEach(group => group.addEventListener('toggle', () => {
      if (view && group.isConnected) view.groups.set(group.dataset.m1BridgeGroup, group.open);
    }));
    root.querySelectorAll('[data-m1-bridge-node]').forEach(control => control.addEventListener('click', () => {
      close?.();
      followJuniorBridge(control.dataset.m1BridgeNode, sourceNode?.nodeId);
    }));
  }

  function renderBridge(root, state) {
    if (!root) return;
    const view = bridgeView(state);
    root.innerHTML = canShowJuniorBridge(state) ? bridgeEntryMarkup(bridgeChoices(state), view) : '';
    bindBridge(root, view);
  }

  function followJuniorBridge(targetNodeId, sourceNodeId) {
    if (!window.MingshiV2Store.openJuniorMathBridge(targetNodeId, sourceNodeId)) {
      window.MingshiV2App?.toast?.('该初中关联考点暂不可用。', 'warn');
    }
  }

  function allowsTeacherCall(state, info, guestCatalog) {
    return !guestCatalog && !window.MingshiV2Store.getJuniorMathBridge?.() &&
      ['full_time', 'weekend_burst'].includes(state.activeScene) && (info.light === 'red' || info.needTeacher);
  }

  function openTeacherCall(node, state) {
    window.MingshiV2Components.CallTeacherModal?.open?.({
      nodeId: node.nodeId,
      nodeTitle: node.title,
      chapterTitle: node.chapterTitle,
      subjectKey: node.subjectKey,
      wrongQIds: (state.wrongBank || []).filter(w => w.nodeId === node.nodeId && !w.resolved).map(w => w.qId).filter(Boolean)
    });
  }

  async function openPractice(node, jumpToDaily) {
    const store = window.MingshiV2Store;
    try {
      const task = await store.addSingleNodeToDaily(node.nodeId, { jumpToDaily: false });
      if (!task) throw new Error(isJuniorTextbookNode(node) ? '暂时没有可加载的本节练习。' : '暂时无法添加这个考点。');
      if (jumpToDaily) store.setActiveModule('daily');
      window.MingshiV2App?.toast?.(jumpToDaily ? `已进入「${node.title}」练习` : `已将「${node.title}」加入今日任务`, 'success');
    } catch (error) {
      window.MingshiV2App?.toast?.(error.message || '暂时无法添加练习，请重试。', 'warn');
    }
  }

  async function downloadHandout(node, state) {
    const api = window.MingshiV2Api;
    const title = SCENE_HANDOUT_TITLES[state.activeScene];
    try {
      if (!title || state.scenePreview) {
        await api.downloadGuestSampleDocx(node.subjectKey, state.stage, state.targetScoreTier);
      } else {
        await api.downloadSceneHandout({
          studentId: state.studentId,
          stage: state.stage,
          scene: state.activeScene,
          subjectKey: node.subjectKey,
          nodeIds: [node.nodeId]
        }, `${title}.docx`);
      }
      window.MingshiV2App?.toast?.('讲义已开始下载。', 'success');
    } catch (error) {
      window.MingshiV2App?.toast?.(error.message || '讲义导出失败，请重试。', 'warn');
    }
  }

  function viewHandout(node, state) {
    window.MingshiV2Modules.ModuleScenePlanning?.openHandout?.(state, { node, scene: state.activeScene });
  }

  function allowsNodeAction(node, stage) {
    const app = window.MingshiV2App;
    const session = app?.getSession?.();
    if (!session?.scopedMembership) return true;
    const band = stage === 'art_culture' ? 'art' : stage;
    const now = new Date().toISOString();
    const allowed = (session.subscriptions || []).some(grant => grant.expiresAt > now &&
      (grant.allowedBand === 'all' || grant.allowedBand === band) &&
      (['full_sprint', 'all_subjects'].includes(grant.scopeType) ||
        (grant.scopeType === 'single_subject' && grant.allowedSubject === node.subjectKey)));
    if (!allowed) app.openMembership?.({ feature: '解锁本学科练习与讲义', trackBand: band });
    return allowed;
  }

  function runNodeAction(action, { node, state, info, guestCatalog = false, opener }) {
    if (action === 'details') {
      return openNodeDetailModal(node, info || window.MingshiV2Store.getNodeLightInfo(node.nodeId, node), { guestCatalog, opener });
    }
    if (!allowsNodeAction(node, state.stage)) return;
    switch (action) {
      case 'practice': return openPractice(node, true);
      case 'add': return openPractice(node, false);
      case 'view-handout': return viewHandout(node, state);
      case 'handout': return downloadHandout(node, state);
      case 'teacher':
      case 'update-teacher': return openTeacherCall(node, state);
    }
  }

  function openDeepTutorForNode(node, stage, question) {
    window.MingshiV2Modules.ModuleDeepTutor.open({
      stage, subjectKey: node.subjectKey, nodeId: node.nodeId, nodeTitle: node.title,
      questionText: question?.stem || `请讲清「${node.title}」的考点与解题方法。`,
      questionOptions: question?.options, sourceQuestionId: question?.qId
    });
  }

  function openNodeDetailModal(nd, info, { guestCatalog, opener } = {}) {
    const store = window.MingshiV2Store;
    const state = store.getState();
    const wrongItems = guestCatalog ? [] : (state.wrongBank || []).filter(w => w.nodeId === nd.nodeId && !w.resolved);
    const dialog = document.createElement('dialog');
    dialog.id = 'v2NodeDetailBackdrop';
    dialog.className = 'workbench-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'v2NodeDetailTitle');
    const textbookPage = pageOf(nd);
    const relatedBridgeTopics = !guestCatalog && canShowJuniorBridge(state) && nd.subjectKey === 'math' ? bridgeChoices(state, nd) : [];
    const seniorIds = new Set(nd.bridge?.nodeIds || []);
    const originalStage = store.getJuniorMathBridge?.()?.context?.stage;
    const hasSeniorMath = state.activeScene !== 'weekend_burst' || state.sceneSubjects?.includes('math');
    const seniorTargets = originalStage && seniorIds.size && !guestCatalog && hasSeniorMath
      ? store.getAllNodesForStage(originalStage, 'math').filter(node => seniorIds.has(node.nodeId))
      : [];

    const wrongPreviewHtml = wrongItems.length
      ? wrongItems.slice(0, 4).map((w, i) => `
          <div style="padding:10px 12px;border:1px solid var(--light-red-border);background:var(--light-red-bg);border-radius:8px;margin-top:8px;">
            <div style="font-size:12.5px;font-weight:700;color:#991B1B;">错题 ${i + 1} · 来源：${esc(w.source)}（错误 ${w.wrongCount || 1} 次）</div>
            <div style="font-size:14px;color:var(--text-main);margin-top:4px;">${esc(w.stem)}</div>
          </div>
        `).join('')
      : '<div style="font-size:14px;color:var(--text-muted);padding:8px 0;">暂无关联未攻克错题。</div>';

    dialog.innerHTML = `
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:6px;">
                <span class="v2-badge ${esc(info.light)}">${esc(LIGHT_TEXT[info.light] || info.label)}</span>
                <span class="v2-badge blue">${esc(nd.subjectLabel)}</span>
                <span class="v2-badge gray">${esc(nd.difficultyTag || '基础')}</span>
                ${info.badgeNote ? `<span class="v2-badge blue">${esc(info.badgeNote)}</span>` : ''}
              </div>
              <h3 id="v2NodeDetailTitle" style="margin:0;font-size:19px;font-weight:800;">${esc(nd.title)}</h3>
              <div style="font-size:13.5px;color:var(--text-muted);margin-top:4px;">所属章节：${esc(nd.chapterTitle)}</div>
              ${textbookPage ? `<div class="lights-book-page">人教版教材第 ${textbookPage} 页</div>` : ''}
              ${nd.bridge?.label ? `<div class="lights-book-page">${bridgeTitle} · ${esc(nd.bridge.label)}</div>` : ''}
            </div>
            <button type="button" class="v2-btn v2-btn-sm" id="v2NodeModalCloseBtn" data-wyj-drawer-close aria-label="关闭考点详情" autofocus>✕</button>
          </div>

          ${guestCatalog ? '' : `<div style="display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:16px 0;">
            <div class="v2-kpi-box">
              <div class="v2-kpi-label">累计正确率</div>
              <div class="v2-kpi-value" style="font-size:22px;">${info.accuracy !== null ? `${Number(Number(info.accuracy).toFixed(2))}%` : '--'}</div>
            </div>
            <div class="v2-kpi-box">
              <div class="v2-kpi-label">累计作答题数</div>
              <div class="v2-kpi-value" style="font-size:22px;">${info.attempts} 题</div>
            </div>
            <div class="v2-kpi-box">
              <div class="v2-kpi-label">关联未消错题</div>
              <div class="v2-kpi-value" style="font-size:22px;color:${wrongItems.length ? 'var(--light-red)' : 'var(--text-main)'};">${wrongItems.length} 道</div>
            </div>
          </div>

          <div>
            <strong style="font-size:14.5px;">关联错题摘要</strong>
            ${wrongPreviewHtml}
          </div>`}

          ${relatedBridgeTopics.length ? `<section class="lights-bridge-related" aria-label="${bridgeTitle}"><strong>${bridgeTitle}</strong>
            ${bridgeGroupsMarkup(relatedBridgeTopics)}</section>` : ''}
          ${seniorTargets.length ? `<div class="lights-bridge-actions" aria-label="关联高中数学考点">
            <p>${esc(nd.bridge.description)}</p>
            ${seniorTargets.map(node => `<button type="button" class="v2-btn v2-btn-sm" data-m1-senior-node="${esc(node.nodeId)}">${esc(node.title)}</button>`).join('')}
          </div>` : ''}
          ${guestCatalog || info.lockedGray ? '' : `<div style="display:flex;justify-content:flex-end;gap:10px;margin-top:20px;flex-wrap:wrap;">
              ${allowsTeacherCall(state, info, guestCatalog) ? `
              <button type="button" class="v2-btn v2-btn-danger" id="v2NodeCallTeacherBtn">
                ${info.needTeacher ? '已呼叫老师（更新标签）' : '呼叫老师讲解'}
              </button>
            ` : ''}
            ${window.MingshiV2Modules?.ModuleDeepTutor?.isStudent() ? '<button type="button" class="v2-btn" data-m1-detail-deeptutor>问 DeepTutor 深度解答</button>' : ''}
    <button type="button" class="v2-btn" id="v2NodeAddTaskBtn">加入今日任务</button>
            <button type="button" class="v2-btn v2-btn-primary" id="v2NodePracticeNowBtn">立即去练习（直达模块三）</button>
          </div>`}
    `;

    const close = () => window.WYJMotion.closeDrawer(dialog);
    const afterClose = action => {
      dialog.addEventListener('close', action, { once: true });
      close();
    };
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.querySelector('#v2NodeCallTeacherBtn')?.addEventListener('click', () => afterClose(() => runNodeAction('teacher', { node: nd, state })));
    bindBridge(dialog, null, nd, close);
    dialog.querySelectorAll('[data-m1-senior-node]').forEach(control => control.addEventListener('click', () => {
      const target = control.dataset.m1SeniorNode;
      close();
      store.openArtMathBridge(target);
    }));
    dialog.querySelector('[data-m1-detail-deeptutor]')?.addEventListener('click', () => afterClose(() =>
      openDeepTutorForNode(nd, state.stage, wrongItems.find(item => item.stem))));
    dialog.querySelector('#v2NodeAddTaskBtn')?.addEventListener('click', () => afterClose(() => runNodeAction('add', { node: nd, state })));
    dialog.querySelector('#v2NodePracticeNowBtn')?.addEventListener('click', () => afterClose(() => runNodeAction('practice', { node: nd, state })));
    (opener?.closest('#v2ModuleRoot') || document.body).append(dialog);
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function subjectOptions(subjects, selected, store, stage) {
    const sorted = CORE_SUBJECTS.map(key => subjects.find(subject => subject.key === key)).filter(Boolean);
    const extra = subjects.filter(subject => !CORE_SUBJECTS.includes(subject.key));
    const countFor = subject => {
      const stats = store?.getStageOverviewStats?.(stage, subject.key) || { green: 0, total: 0 };
      return { green: Number(stats.green) || 0, total: Number(stats.total) || 0 };
    };
    const subjectButton = (subject, short) => {
      const { green, total } = countFor(subject);
      const label = short || subject.short || subject.label;
      return `
      <button type="button" class="lights-control"
          data-m1-subj="${esc(subject.key)}" aria-pressed="${subject.key === selected}" aria-label="${esc(`${subject.short || subject.label}（已绿 ${green} / 共 ${total}）`)}">
        <span>${esc(label)}</span><span class="lights-subj-count" data-m1-subj-count="${esc(subject.key)}">${green}/${total}</span>
      </button>`;
    };
    const activeScience = extra.find(subject => subject.key === selected);
    const activeStats = activeScience ? countFor(activeScience) : null;
    return sorted.map(subject => subjectButton(subject, CORE_LABELS[subject.key])).join('') + (extra.length ? `
      <details class="lights-subject-menu">
        <summary class="lights-control"${activeScience ? ' data-active="true"' : ''}>
          <span>${activeScience ? esc(activeScience.short || activeScience.label) : '更多理化生'}</span>
          ${activeStats ? `<span class="lights-subj-count" data-m1-subj-count="${esc(activeScience.key)}">${activeStats.green}/${activeStats.total}</span>` : ''}
          <span aria-hidden="true">▾</span>
        </summary>
        <div class="lights-subject-options" role="group" aria-label="更多理化生">
          ${extra.map(subject => subjectButton(subject)).join('')}
        </div>
      </details>` : '');
  }

  function computeFilterCounts(chapters, state, kw, store) {
    const counts = { all: 0, gray: 0, red: 0, yellow: 0, green: 0, need_teacher: 0 };
    for (const chapter of chapters || []) {
      for (const item of chapter.items || []) {
        const node = {
          ...item,
          subjectKey: state.selectedSubject,
          subjectLabel: store.getSubjectShortLabel(state.stage, state.selectedSubject),
          chapterTitle: chapter.title
        };
        const info = store.getNodeLightInfo(node.nodeId, node);
        if (info.lockedGray) continue;
        if (kw && !`${chapter.title} ${node.title}`.toLowerCase().includes(kw)) continue;
        counts.all += 1;
        if (Object.hasOwn(counts, info.light)) counts[info.light] += 1;
        if (info.needTeacher) counts.need_teacher += 1;
      }
    }
    return counts;
  }

  function passFigureMarkup(question) {
    if (question.diagramSvg) {
      return `<img class="lights-pass-figure" src="data:image/svg+xml,${esc(encodeURIComponent(question.diagramSvg))}" alt="题目配图">`;
    }
    if (question.imageUrl) {
      try {
        const image = new URL(question.imageUrl, window.location.href);
        if (['https:', 'http:'].includes(image.protocol)) {
          return `<img class="lights-pass-figure" src="${esc(image.href)}" alt="题目配图">`;
        }
      } catch (_) {}
    }
    return '';
  }

  function passOptionParts(opt, idx) {
    if (opt && typeof opt === 'object') {
      const code = String(opt.key || opt.label || String.fromCharCode(65 + idx)).trim().toUpperCase().replace(/[^A-Z]/g, '') || String.fromCharCode(65 + idx);
      const text = opt.text ?? opt.label ?? '';
      return { code, label: `${code}. ${text}` };
    }
    const raw = String(opt ?? '');
    const match = /^\s*([A-Z])[.．、:：\s]+([\s\S]*)$/u.exec(raw);
    const code = match ? match[1] : String.fromCharCode(65 + idx);
    return { code, label: raw };
  }

  function openNodePassDialog(node, info, state, opener) {
    if (!allowsNodeAction(node, state.stage)) return;
    const api = window.MingshiV2Api;
    const store = window.MingshiV2Store;
    const app = window.MingshiV2App;
    const dialog = document.createElement('dialog');
    dialog.className = 'student-today-dialog lights-pass-dialog';
    dialog.setAttribute('aria-labelledby', 'lightsPassTitle');
    dialog.innerHTML = `<header>
      <div class="lights-pass-head-copy">
        <div class="lights-pass-badges">
          <span class="v2-badge ${esc(info.light)}" data-pass-header-light>${esc(LIGHT_TEXT[info.light] || info.label)}</span>
          <span class="v2-badge blue">${esc(node.subjectLabel || '')}</span>
          ${node.chapterTitle ? `<small>${esc(node.chapterTitle)}</small>` : ''}
        </div>
        <h2 id="lightsPassTitle">${esc(node.title)}</h2>
      </div>
      <button type="button" data-task-close>返回灯盘</button>
    </header>
    <div class="lights-pass-body" data-task-content><p class="lights-pass-status" role="status">正在加载本考点训练题…</p></div>`;

    const body = dialog.querySelector('[data-task-content]');
    const headerLight = dialog.querySelector('[data-pass-header-light]');
    const closeBtn = dialog.querySelector('[data-task-close]');
    const cleanups = [];
    const clearPads = () => cleanups.splice(0).forEach(fn => fn());

    closeBtn.onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      clearPads();
      dialog.remove();
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    }, { once: true });

    document.body.append(dialog);
    dialog.showModal();

    let allItems = [];
    let kbDocs = [];
    let roundOffset = 0;
    const pageSize = 5;

    function renderRound(offset) {
      clearPads();
      roundOffset = offset;
      const roundItems = allItems.slice(offset, offset + pageSize);
      if (!roundItems.length) {
        body.innerHTML = `<div class="lights-pass-empty">
          <p>该考点暂缺可用训练题（待补题），请先练习其他考点。</p>
          <button type="button" class="v2-btn v2-btn-primary" data-pass-exit>返回考点灯盘</button>
        </div>`;
        body.querySelector('[data-pass-exit]')?.addEventListener('click', () => dialog.close());
        return;
      }

      const kbMarkup = kbDocs.length ? `<details class="lights-pass-kb">
        <summary>考前速览：本考点知识要点（${kbDocs.length}）</summary>
        <div class="lights-pass-kb-list">${kbDocs.map(doc => `<article>
          <h4>${esc(doc.title)}</h4>
          <pre class="lights-pass-pre">${esc(String(doc.contentMarkdown || '').slice(0, 1200))}</pre>
        </article>`).join('')}</div>
      </details>` : '';

      const rangeText = allItems.length > pageSize
        ? `第 ${offset + 1}–${offset + roundItems.length} 题（本考点共 ${allItems.length} 题）`
        : `本组共 ${roundItems.length} 题`;

      body.innerHTML = `${kbMarkup}
        <p class="lights-pass-meta">${esc(rangeText)} · 正确率 ≥ 90% 亮绿灯，80%–89% 黄灯，&lt; 80% 红灯</p>
        <form class="lights-pass-form" data-pass-form>
          ${roundItems.map((q, idx) => {
            const opts = Array.isArray(q.options) ? q.options : [];
            const isChoice = opts.length > 0;
            const isMulti = Boolean(q.multipleChoice);
            const isObjective = Boolean(q.isObjective || isChoice);
            return `<fieldset class="lights-pass-q" data-pass-q="${idx}">
              <legend>第 ${idx + 1} 题 · ${esc(q.questionType || '练习')}${q.difficulty ? ` · ${esc(q.difficulty)}` : ''}</legend>
              <div class="lights-pass-stem">${esc(q.stem || '')}</div>
              ${passFigureMarkup(q)}
              ${isChoice ? `<div class="lights-pass-choices">
                ${opts.map((opt, optIdx) => {
                  const part = passOptionParts(opt, optIdx);
                  return `<label class="lights-pass-choice">
                    <input type="${isMulti ? 'checkbox' : 'radio'}" name="pq-${idx}" value="${esc(part.code)}">
                    <span>${esc(part.label)}</span>
                  </label>`;
                }).join('')}
              </div>` : isObjective ? `<label class="lights-pass-field">填写答案
                <input type="text" class="v2-input" name="pq-${idx}" maxlength="2000" autocomplete="off" placeholder="请输入你的答案">
              </label>` : `<label class="lights-pass-field">写出解答关键步骤或答案
                <textarea class="v2-input" name="pq-${idx}" rows="3" maxlength="3000" placeholder="输入答案将自动比对要点；也可使用下方手写或自评"></textarea>
              </label>
              <div class="lights-pass-self" role="group" aria-label="主观题自评（未填答案时可选）">
                <span>自评（可选）：</span>
                <label><input type="radio" name="pself-${idx}" value="right"> 做对</label>
                <label><input type="radio" name="pself-${idx}" value="wrong"> 做错</label>
              </div>`}
              ${!isChoice && window.MingshiHandwritingPad ? `<details class="lights-pass-hw">
                <summary>手写作答核验（可选）</summary>
                <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
                  <canvas class="v2-hw-canvas" data-hw-canvas aria-label="第 ${idx + 1} 题手写区"></canvas>
                  <div class="v2-hw-placeholder">请用触控笔或鼠标书写答案</div>
                </div>
                <div class="lights-pass-hw-actions">
                  <button type="button" class="v2-btn v2-btn-sm" data-hw-undo>撤销</button>
                  <button type="button" class="v2-btn v2-btn-sm" data-hw-clear>清空</button>
                  <button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-hw-verify>核验手写</button>
                </div>
                <p class="lights-pass-hw-status" role="status" data-hw-status></p>
              </details>` : ''}
            </fieldset>`;
          }).join('')}
          <p class="lights-pass-status" role="status" data-pass-status></p>
          <div class="lights-pass-actions">
            <button type="submit" class="v2-btn v2-btn-primary" data-pass-submit>提交本组并判灯</button>
            <button type="button" class="v2-btn" data-pass-exit>返回灯盘</button>
          </div>
        </form>`;

      app?.renderMath?.(body);
      body.querySelector('[data-pass-exit]')?.addEventListener('click', () => dialog.close());

      const proofs = new Map();
      body.querySelectorAll('.lights-pass-hw').forEach((hw, idx) => {
        const question = roundItems[idx];
        const canvas = hw.querySelector('canvas');
        const hwStatus = hw.querySelector('[data-hw-status]');
        let pad;
        let rev = 0;
        const getPad = () => pad ||= window.MingshiHandwritingPad?.mount(canvas, { lineWidth: 3 });
        cleanups.push(() => pad?.destroy?.());
        hw.addEventListener('toggle', () => { if (hw.open) getPad()?.resize?.(); });
        const resetPad = fn => {
          getPad()?.[fn]?.();
          rev++;
          proofs.delete(question.qId);
          hwStatus.textContent = '';
        };
        hw.querySelector('[data-hw-undo]')?.addEventListener('click', () => resetPad('undo'));
        hw.querySelector('[data-hw-clear]')?.addEventListener('click', () => resetPad('clear'));
        canvas?.addEventListener('pointerdown', () => { rev++; proofs.delete(question.qId); hwStatus.textContent = ''; });
        hw.querySelector('[data-hw-verify]')?.addEventListener('click', async event => {
          const btn = event.currentTarget;
          const ctrl = getPad();
          if (!ctrl || ctrl.isEmpty()) {
            hwStatus.textContent = '请先书写答案。';
            return;
          }
          btn.disabled = true;
          const submitRev = rev;
          hwStatus.textContent = '正在核验手写答案…';
          try {
            const res = await api.verifyHandwriting({
              taskType: 'practice_general', itemId: question.qId, stem: question.stem,
              imageBase64: ctrl.toDataURL({ mimeType: 'image/png', maxWidth: 1000 }),
              context: 'qbank', verifyFor: 'qbank', gradingMode: question.isObjective ? 'objective' : 'subjective'
            });
            const proof = res.handwritingProof || res.proof;
            if (res.pendingReview) throw new Error(res.feedback || '结论正确、过程待评，请补充过程。');
            if (res.fallbackRequired || !proof) throw new Error(res.reason || '未能核验手写，请重试或改用键盘作答。');
            if (submitRev !== rev) {
              hwStatus.textContent = '手写内容已更改，请重新核验。';
              return;
            }
            proofs.set(question.qId, proof);
            hwStatus.textContent = res.feedback || (res.passed ? '手写核验通过。' : '手写核验完成，答案有误。');
          } catch (error) {
            hwStatus.textContent = error.message || '手写核验失败。';
          } finally {
            btn.disabled = false;
          }
        });
      });

      const form = body.querySelector('[data-pass-form]');
      const statusEl = body.querySelector('[data-pass-status]');
      const submitBtn = body.querySelector('[data-pass-submit]');
      let submissionId = crypto.randomUUID();
      let busy = false;

      form?.addEventListener('submit', async event => {
        event.preventDefault();
        if (busy) return;
        const fd = new FormData(form);
        const answers = roundItems.map((q, idx) => {
          const picked = fd.getAll(`pq-${idx}`).map(v => String(v || '').trim()).filter(Boolean);
          const answer = Array.isArray(q.options) && q.options.length ? picked.join('') : (picked[0] || '');
          const selfCheck = String(fd.get(`pself-${idx}`) || '');
          const handwritingProof = proofs.get(q.qId);
          return {
            questionId: q.qId,
            answer,
            ...(handwritingProof ? { handwritingProof } : {}),
            ...(!q.isObjective && selfCheck && !answer && !handwritingProof ? { selfCheck } : {})
          };
        });
        const missingIdx = answers.findIndex(a => !a.answer && !a.handwritingProof && !a.selfCheck);
        if (missingIdx >= 0) {
          statusEl.textContent = `请先完成第 ${missingIdx + 1} 题后再提交。`;
          return;
        }
        busy = true;
        submitBtn.disabled = true;
        statusEl.textContent = '正在判分并更新考点灯态…';
        try {
          const prevLight = store.getNodeLightInfo(node.nodeId, node).light;
          const payload = await api.requestJson('/api/qbank/submit', {
            method: 'POST',
            timeoutMs: 30000,
            body: { submissionId, mode: 'online', stage: state.stage, subjectKey: node.subjectKey, answers }
          });
          if (!dialog.open) return;
          store.syncQbankProgress?.(payload);
          if (payload.planProgress) {
            store.syncDynamicPlans?.(payload.planProgress);
            window.MingshiV2Modules?.ModuleDynamicPlan?.invalidateProgress?.(store.getState());
          }
          window.MingshiV2Components?.ArtLearning?.refresh?.();

          const updatedNode = payload.nodeStats?.[node.nodeId] || store.getNodeLightInfo(node.nodeId, node);
          const nextLight = updatedNode?.light || prevLight;
          if (headerLight) {
            headerLight.className = `v2-badge ${esc(nextLight)}`;
            headerLight.textContent = LIGHT_TEXT[nextLight] || nextLight;
          }

          const results = payload.questionResults || [];
          const byId = new Map(results.map(r => [r.questionId || r.qId, r]));
          const correctCount = results.filter(r => r.isCorrect === true).length;
          const wrongCount = results.filter(r => r.isCorrect === false).length;
          const pendingCount = results.filter(r => r.pendingReview || r.isCorrect == null).length;
          const scoredCount = results.length - pendingCount;
          const nextOffset = offset + pageSize < allItems.length ? offset + pageSize : 0;
          const nextLabel = nextOffset > 0
            ? `继续刷下一组（第 ${nextOffset + 1}–${Math.min(allItems.length, nextOffset + pageSize)} 题）`
            : '再刷本考点';

          clearPads();
          body.innerHTML = `<div class="lights-pass-result">
            <div class="lights-pass-banner" data-tone="${esc(nextLight)}">
              <div>
                <strong>${esc(LIGHT_TEXT[prevLight] || prevLight)} → ${esc(LIGHT_TEXT[nextLight] || nextLight)}</strong>
                <p>本组答对 ${correctCount} / ${scoredCount} 题${pendingCount ? `（另有 ${pendingCount} 题待核对，暂不计分）` : ''}${updatedNode?.masteryAccuracy != null ? ` · 本考点累计正确率 ${Math.round(Number(updatedNode.masteryAccuracy))}%` : ''}</p>
                ${wrongCount ? `<p class="lights-pass-wrong-tip">本次答错 ${wrongCount} 题，已自动加入「错题复盘」队列。</p>` : ''}
              </div>
            </div>
            <div class="lights-pass-results-list">
              ${roundItems.map((q, idx) => {
                const res = byId.get(q.qId) || {};
                const badgeClass = res.pendingReview ? 'pending' : res.isCorrect ? 'correct' : 'wrong';
                const badgeText = res.pendingReview ? '待核对' : res.isCorrect ? '答对' : '答错';
                return `<article class="lights-pass-result-item" data-result-state="${badgeClass}">
                  <header>
                    <strong>第 ${idx + 1} 题</strong>
                    <span class="lights-pass-judge" data-judge="${badgeClass}">${badgeText}</span>
                    <small>${esc(res.gradeSource || '自动核验')}</small>
                  </header>
                  <div class="lights-pass-stem">${esc(q.stem || '')}</div>
                  ${res.feedback ? `<p class="lights-pass-feedback">${esc(res.feedback)}</p>` : ''}
                  <details class="lights-pass-solution"${res.isCorrect ? '' : ' open'}>
                    <summary>参考答案与解析</summary>
                    <p><strong>参考答案：</strong>${esc(res.answer || '略')}</p>
                    <div data-pass-analysis="${idx}"></div>
                  </details>
                </article>`;
              }).join('')}
            </div>
            <div class="lights-pass-actions">
              <button type="button" class="v2-btn v2-btn-primary" data-pass-next>${esc(nextLabel)}</button>
              <button type="button" class="v2-btn" data-pass-exit>返回考点灯盘</button>
            </div>
          </div>`;

          const qbankMod = window.MingshiV2Modules?.ModuleQbank;
          roundItems.forEach((q, idx) => {
            const res = byId.get(q.qId);
            const host = body.querySelector(`[data-pass-analysis="${idx}"]`);
            if (!host || !res) return;
            if (qbankMod?.renderSharedAnalysis) {
              qbankMod.renderSharedAnalysis(host, { ...q, answer: res.answer, analysis: res.analysis, deepStudy: res.deepStudy });
            } else {
              host.innerHTML = res.analysis ? `<p>${esc(res.analysis)}</p>` : '';
            }
          });
          app?.renderMath?.(body);
          body.querySelector('[data-pass-next]')?.addEventListener('click', () => renderRound(nextOffset));
          body.querySelector('[data-pass-exit]')?.addEventListener('click', () => dialog.close());
        } catch (error) {
          busy = false;
          submitBtn.disabled = false;
          statusEl.textContent = error.message || '交卷失败，请重试。';
        }
      });
    }

    (async () => {
      try {
        const data = await api.requestJson(
          `/api/v1/manual/node-questions?nodeId=${encodeURIComponent(node.nodeId)}&trainingOnly=1&hideAnswer=1&page=1&pageSize=20`,
          { timeoutMs: 12000, upgradeOnLocked: true }
        );
        if (!dialog.open) return;
        allItems = Array.isArray(data?.items) ? data.items : [];
        kbDocs = Array.isArray(data?.kbDocs) ? data.kbDocs : [];
        renderRound(0);
      } catch (error) {
        if (!dialog.open) return;
        body.innerHTML = `<div class="lights-pass-empty">
          <p role="alert">${esc(error.message || '题目暂时无法读取，请重试。')}</p>
          <button type="button" class="v2-btn v2-btn-primary" data-pass-exit>返回考点灯盘</button>
        </div>`;
        body.querySelector('[data-pass-exit]')?.addEventListener('click', () => dialog.close());
      }
    })();
  }

  function renderNode({ node, info, isEmptyNode = false }, state, guestCatalog, studentPassMode = false) {
    const nodeId = esc(node.nodeId);
    const knowledge = window.MingshiV2Components?.ArtFoundation;
    const tag = node.difficultyTag || '基础';
    const suffix = `【${tag}】`;
    const title = node.title.endsWith(suffix) ? node.title.slice(0, -suffix.length).trim() : node.title;
    const actions = ['details'];
    if (!guestCatalog && !info.lockedGray) {
      if (!isEmptyNode) actions.push('practice', 'add');
      if (window.MingshiV2Modules.ModuleScenePlanning?.openHandout && state.activeScene !== 'guest_landing') actions.push('view-handout');
      actions.push('handout');
      if (allowsTeacherCall(state, info, guestCatalog)) actions.push(info.needTeacher ? 'update-teacher' : 'teacher');
    }
    const badgeHtml = isEmptyNode
      ? '<span class="lights-empty-badge">待补题</span>'
      : `<span class="lights-difficulty">${esc(tag)}</span>`;
    return `
      <div class="lights-node" data-m1-card="${nodeId}" data-empty-node="${isEmptyNode ? 'true' : 'false'}">
        <button type="button" class="lights-node-trigger" data-m1-node="${nodeId}" ${studentPassMode ? '' : 'aria-expanded="false"'}
            aria-label="${esc(`${title} · ${isEmptyNode ? '待补题' : tag} · ${LIGHT_TEXT[info.light] || info.label}${studentPassMode ? ' · 点击刷题过关' : ' · 考点操作'}`)}">
          <span class="lights-node-name">${esc(title)}</span>
          ${badgeHtml}
          <span class="lights-dot" data-light="${esc(info.light)}" aria-hidden="true"></span>
        </button>
        ${!guestCatalog && knowledge?.canRead(state, node) ?
          `<button type="button" class="art-knowledge-link" data-m1-knowledge>${knowledge.knowledgeLabel}</button>` : ''}
        ${!guestCatalog && !info.lockedGray && window.MingshiV2Modules?.ModuleDeepTutor?.isStudent() ?
          '<button type="button" class="art-knowledge-link" data-m1-deeptutor>问 DeepTutor 深度解答</button>' : ''}
        ${studentPassMode ? '' : (nodeActions()?.markup(actions) || '')}
      </div>`;
  }

  function bindNodePopup(container, item, state, guestCatalog, studentPassMode = false) {
    const trigger = container.querySelector('[data-m1-node]');
    if (studentPassMode) {
      trigger?.addEventListener('click', () => {
        if (item.isEmptyNode) {
          window.MingshiV2App?.toast?.('该考点题目整理中（待补题），请先练习其他考点。', 'info');
          return;
        }
        openNodePassDialog(item.node, item.info, state, trigger);
      });
    } else {
      nodeActions()?.bind(trigger, container.querySelector('[data-node-menu]'), action =>
        runNodeAction(action, { ...item, state, guestCatalog, opener: trigger }));
    }
    const knowledge = container.querySelector('[data-m1-knowledge]');
    knowledge?.addEventListener('click', event => {
      nodeActions()?.closeWithin(container);
      window.MingshiV2Components.ArtFoundation.openKnowledge({ nodeId: item.node.nodeId, nodeTitle: item.node.title,
        subjectKey: item.node.subjectKey, stage: state.stage, opener: event.currentTarget });
    });
    const deepTutor = container.querySelector('[data-m1-deeptutor]');
    deepTutor?.addEventListener('click', () => {
      nodeActions()?.closeWithin(container);
      const { node } = item;
      const question = (state.wrongBank || []).find(row => row.nodeId === node.nodeId && !row.resolved && row.stem);
      openDeepTutorForNode(node, state.stage, question);
    });
  }

  function renderChapterList(listEl, state, chapters, panel, guestCatalog, onReset, { textbook = false, focusNode = '', studentPassMode = false } = {}) {
    nodeActions()?.closeWithin(listEl);
    const store = window.MingshiV2Store;
    const kw = panel.search.trim().toLowerCase();
    const targeted = state.lightFilter === 'locked_gray';
    const showLocked = targeted || state.lightFilter === 'all';
    const catalogReady = state.catalogSource === 'd1_bootstrap';
    const cardItems = new Map();
    const visibleChapters = chapters.map(chapter => {
      const regular = [];
      const locked = [];
      let total = 0;
      let green = 0;
      let questionTotal = 0;
      for (const item of chapter.items || []) {
        const node = { ...item, subjectKey: state.selectedSubject,
          subjectLabel: store.getSubjectShortLabel(state.stage, state.selectedSubject), chapterTitle: chapter.title };
        const info = store.getNodeLightInfo(node.nodeId, node);
        const qCount = store.getNodeTrainableCount ? store.getNodeTrainableCount(node.nodeId) : (store.getNodeQuestionCount?.(node.nodeId) || 0);
        const isEmptyNode = !guestCatalog && catalogReady && qCount === 0;
        if (!info.lockedGray) {
          total += 1;
          if (info.light === 'green') green += 1;
          questionTotal += Math.max(0, Number(qCount) || 0);
        }
        if (kw && !`${chapter.title} ${node.title}`.toLowerCase().includes(kw)) continue;
        if (info.lockedGray) {
          if (showLocked) locked.push({ node, info, isEmptyNode });
          continue;
        }
        if (targeted || (state.lightFilter === 'need_teacher' ? !info.needTeacher
          : state.lightFilter !== 'all' && info.light !== state.lightFilter)) continue;
        regular.push({ node, info, isEmptyNode });
      }
      return { chapter, regular, locked, total, green, questionTotal };
    }).filter(({ regular, locked }) => regular.length || locked.length);
    const pendingTaskIds = new Set((state.dailyTasks || []).filter(task => task.status !== 'completed').map(task => task.nodeId));
    const focused = focusNode && visibleChapters.find(group => [...group.regular, ...group.locked].some(({ node }) => node.nodeId === focusNode));
    const first = focused || visibleChapters.find(group => group.regular.some(({ node }) => pendingTaskIds.has(node.nodeId)))
      || visibleChapters.find(group => group.regular.some(({ info }) => info.light === 'red'))
      || visibleChapters[0];
    const key = `${panel.initializedChaptersKey}/${kw}/${state.lightFilter}/${first?.chapter.chapterId || ''}`;
    if (panel.chapterViewKey !== key) {
      panel.expandedChapters = new Set(first ? [first.chapter.chapterId] : []);
      panel.chapterViewKey = key;
    }
    let previousVolume;
    listEl.innerHTML = visibleChapters.map(({ chapter, regular, locked, total, green, questionTotal }) => {
      for (const item of [...regular, ...locked]) cardItems.set(item.node.nodeId, item);
      const volume = textbook ? volumeOf(chapter) : null;
      const volumeHeading = volume?.label && volume.key !== previousVolume
        ? `<h3 class="lights-volume-heading">${esc(volume.label)}</h3>`
        : '';
      if (volume?.key) previousVolume = volume.key;
      const pct = total > 0 ? Math.round((green * 100) / total) : 0;
      const qLabel = questionTotal > 0 ? `共 ${questionTotal} 题` : '0 题';
      const metaHtml = !guestCatalog && catalogReady
        ? `<small class="lights-chapter-meta" data-m1-chapter-meta>${total} 个题型 · ${qLabel}</small>`
        : `<small class="lights-chapter-meta" data-m1-chapter-meta>${total} 个题型</small>`;
      return volumeHeading + `
        <details class="lights-chapter" data-m1-chapter="${esc(chapter.chapterId)}" ${panel.expandedChapters.has(chapter.chapterId) ? 'open' : ''}>
          <summary class="lights-chapter-head">
            <span class="lights-chapter-title">
              <span class="lights-chapter-name">${esc(chapter.title)}${textbook && pageOf(chapter) ? ` <small class="lights-book-page">第 ${pageOf(chapter)} 页</small>` : ''}</span>
              ${metaHtml}
            </span>
            <span class="lights-chapter-counts"><span class="lights-chapter-count" data-m1-chapter-progress>已绿 ${green} / 总数 ${total} · <strong class="lights-chapter-pct">${pct}%</strong></span><span class="lights-chapter-chevron" aria-hidden="true">›</span></span>
          </summary>
          ${regular.length ? `<div class="lights-node-grid">${regular.map(item => renderNode(item, state, guestCatalog, studentPassMode)).join('')}</div>` : ''}
          ${locked.length ? `<details class="lights-locked" data-m1-locked="${esc(chapter.chapterId)}" ${targeted || panel.expandedLocked.has(chapter.chapterId) ? 'open' : ''}>
            <summary>已屏蔽超纲考点（点击查看）<span class="lights-locked-count">${locked.length}</span></summary>
            <div class="lights-node-grid">${locked.map(item => renderNode(item, state, guestCatalog, studentPassMode)).join('')}</div>
          </details>` : ''}
        </details>`;
    }).join('') || '<div class="lights-empty"><p>当前筛选条件下暂无匹配考点。</p><button class="v2-btn v2-btn-sm" type="button" id="m1ClearFiltersBtn">重置筛选</button></div>';
    listEl.querySelector('#m1ClearFiltersBtn')?.addEventListener('click', async event => {
      if (await window.MrxuDialogs.confirmReset(event.currentTarget, 'lights')) onReset();
    });
    listEl.querySelectorAll('[data-m1-card]').forEach(container => {
      bindNodePopup(container, cardItems.get(container.dataset.m1Card), state, guestCatalog, studentPassMode);
    });
    listEl.querySelectorAll('[data-m1-chapter], [data-m1-locked]').forEach(chapter => {
      chapter.addEventListener('toggle', () => {
        if (!chapter.isConnected) return;
        const isLocked = chapter.hasAttribute('data-m1-locked');
        const collection = isLocked ? panel.expandedLocked : panel.expandedChapters;
        const key = isLocked ? chapter.dataset.m1Locked : chapter.dataset.m1Chapter;
        if (chapter.open) collection.add(key);
        else {
          collection.delete(key);
          nodeActions()?.closeWithin(chapter);
        }
      });
    });
    if (focused) {
      const control = listEl.querySelector(`[data-m1-node="${CSS.escape(focusNode)}"]`);
      requestAnimationFrame(() => {
        if (!control?.isConnected) return;
        const container = control.closest('details');
        if (container) container.open = true;
        control.focus({ preventScroll: true });
        control.scrollIntoView({ block: 'center', behavior: 'instant' });
        if (store.getCatalogFocus() === focusNode) store.clearCatalogFocus();
      });
    }
  }

  function render(rootEl, state, { guestCatalog = false, studentPassMode = false } = {}) {
    const store = window.MingshiV2Store;
    const supplement = Boolean(store.getJuniorMathBridge?.());
    const legacy = !studentPassMode && (!state.activeScene || state.activeScene === 'guest_landing');
    const camp = state.activeScene === 'full_time' && !guestCatalog && !supplement;
    if (guestCatalog && !guestPanels.has(rootEl)) {
      guestPanels.set(rootEl, { search: '', expandedChapters: new Set(), expandedLocked: new Set(), initializedChaptersKey: '' });
    }
    const panel = guestCatalog ? guestPanels.get(rootEl) : localUi;
    const weekend = state.activeScene === 'weekend_burst' && !guestCatalog && !supplement;
    const subjects = store.getSubjectsForStage(state.stage)
      .filter(subject => !weekend || state.sceneSubjects?.includes(subject.key));
    const selectedSubject = subjects.some(subject => subject.key === state.selectedSubject) ? state.selectedSubject : subjects[0]?.key;
    const lightFilter = state.lightFilter === 'need_teacher' && !camp ? 'all' : state.lightFilter || 'all';
    const current = { ...state, selectedSubject, lightFilter };
    const subjectCatalog = store.getStageCatalog(state.stage)?.[selectedSubject];
    const chapters = subjectCatalog?.chapters || [];
    const juniorMath = state.stage === 'junior' && selectedSubject === 'math';
    const textbook = juniorMath && chapters.some(chapter => chapter.items?.some(isJuniorTextbookNode));
    const publisher = subjectCatalog?.textbook?.edition || subjectCatalog?.edition || chapters[0]?.items?.[0]?.edition || '人教版';
    const volumes = textbook ? [...new Map(chapters.map(chapter => { const volume = volumeOf(chapter); return [volume.key, volume]; })).values()].filter(volume => volume.key) : [];
    const focusNode = guestCatalog ? '' : store.getCatalogFocus();
    const scope = `${state.studentId}:${state.sceneCategory || state.activeScene}:${state.stage}:${selectedSubject}`;
    if (panel.initializedChaptersKey !== scope) {
      panel.expandedChapters.clear();
      panel.expandedLocked.clear();
      panel.initializedChaptersKey = scope;
    }
    if (!volumes.some(volume => volume.key === panel.volumeKey)) panel.volumeKey = '';
    if (focusNode && chapters.some(chapter => chapter.items?.some(item => item.nodeId === focusNode))) {
      panel.volumeKey = '';
      panel.search = '';
    }
    const filters = [['all', '全部'], ['gray', '未学'], ['red', '红灯'], ['yellow', '黄灯'], ['green', '绿灯']];
    if (camp) filters.push(['need_teacher', '待面授攻坚']);
    rootEl.innerHTML = `
      <div class="lights-panel">
        ${!guestCatalog && legacy ? `<div class="lights-heading">
          <h2 class="v2-guide-title">测灯盘定位</h2>
          <button type="button" class="v2-btn v2-btn-sm" id="m1QuickTestEntryBtn">5分钟极速测灯盘</button>
          <button type="button" class="v2-btn v2-btn-sm" id="m1JumpPlannerBtn">前往计划与讲义</button>
        </div>
        ${state.stage === 'art_culture' ? renderDemoProgress(store) : ''}` : ''}
        ${!guestCatalog && canShowJuniorBridge(state) ? '<div data-m1-bridge-host></div>' : ''}
        <section class="lights-toolbar" aria-label="考点筛选">
          <div class="lights-utility-row">
            ${guestCatalog || state.lockedStage || supplement ? '' : `<div class="lights-stage" role="group" aria-label="学段切换">
              ${STAGES.map(([key, label]) => `<button type="button" class="lights-control" aria-pressed="${state.stage === key}" data-m1-stage="${key}">${label}</button>`).join('')}
            </div>`}
            <input type="search" id="m1SearchInput" class="v2-input lights-search" aria-label="搜索章节或考点" placeholder="搜索章节或考点" value="${esc(panel.search)}">
            <div class="lights-fold-actions" role="group" aria-label="章节展开状态">
              <button type="button" class="lights-control" id="m1ExpandAllBtn">展开章节</button>
              <button type="button" class="lights-control" id="m1CollapseAllBtn">收起章节</button>
            </div>
          </div>
          <div class="lights-subject-row" role="group" aria-label="学科筛选">${subjectOptions(subjects, selectedSubject, store, state.stage)}</div>
          ${textbook ? `<div class="lights-book-toolbar">
            <strong>初中数学 · ${esc(publisher)}</strong>
            <label>教材分册 <select class="v2-select" data-m1-volume>
              <option value="">全部分册</option>
              ${volumes.map(volume => `<option value="${esc(volume.key)}" ${panel.volumeKey === volume.key ? 'selected' : ''}>${esc(volume.label)}</option>`).join('')}
            </select></label>
          </div>` : ''}
          <div class="lights-filter-row" role="group" aria-label="灯色筛选">
            ${filters.map(([key, label]) => `
              <button type="button" class="lights-control" data-m1-light="${key}" aria-pressed="${key === lightFilter}">
                ${['red', 'yellow', 'green', 'gray'].includes(key) ? `<span class="lights-dot" data-light="${key}" aria-hidden="true"></span>` : ''}
                <span>${label}</span>
                <span class="lights-filter-count" data-m1-light-count="${key}">0</span>
              </button>`).join('')}
          </div>
        </section>
        <div id="m1CatalogList"></div>
      </div>`;
    const listEl = rootEl.querySelector('#m1CatalogList');
    const search = rootEl.querySelector('#m1SearchInput');
    const change = (next, action, focusTarget) => {
      if (guestCatalog) render(rootEl, { ...current, ...next }, { guestCatalog });
      else action();
      const mount = rootEl.isConnected ? rootEl : document.getElementById('v2ModuleRoot');
      if (focusTarget) mount?.querySelector(focusTarget)?.focus({ preventScroll: true });
    };
    const updateFilterCounts = scopedChapters => {
      const counts = computeFilterCounts(scopedChapters, current, panel.search.trim().toLowerCase(), store);
      rootEl.querySelectorAll('[data-m1-light-count]').forEach(el => {
        const nextText = String(counts[el.dataset.m1LightCount] ?? 0);
        if (el.textContent !== nextText) el.textContent = nextText;
      });
    };
    const updateList = () => {
      if (juniorMath && !textbook) {
        updateFilterCounts([]);
        listEl.innerHTML = '<div class="lights-empty"><p>教材目录正在读取。如长时间未出现，请刷新页面。</p></div>';
        return;
      }
      const scoped = panel.volumeKey ? chapters.filter(chapter => volumeOf(chapter).key === panel.volumeKey) : chapters;
      updateFilterCounts(scoped);
      renderChapterList(listEl, current, scoped, panel, guestCatalog, () => {
        panel.search = '';
        change({ lightFilter: 'all' }, () => store.setLightFilter('all'), '#m1SearchInput');
      }, { textbook, focusNode: guestCatalog ? '' : store.getCatalogFocus(), studentPassMode });
    };
    renderBridge(rootEl.querySelector('[data-m1-bridge-host]'), state);
    rootEl.querySelector('[data-m1-volume]')?.addEventListener('change', event => {
      panel.volumeKey = event.target.value;
      updateList();
    });
    rootEl.querySelector('#m1QuickTestEntryBtn')?.addEventListener('click', () => store.setActiveModule('quick-test'));
    rootEl.querySelector('#m1JumpPlannerBtn')?.addEventListener('click', () => store.setActiveModule('planner'));
    rootEl.querySelectorAll('[data-m1-stage]').forEach(button => {
      button.addEventListener('click', () => {
        const stage = button.dataset.m1Stage;
        change({ stage }, () => store.setStage(stage), `[data-m1-stage="${CSS.escape(stage)}"]`);
      });
    });
    rootEl.querySelectorAll('[data-m1-subj]').forEach(button => {
      button.addEventListener('click', () => {
        const subject = button.dataset.m1Subj;
        const focusTarget = CORE_SUBJECTS.includes(subject) ? `[data-m1-subj="${CSS.escape(subject)}"]` : '.lights-subject-menu > summary';
        change({ selectedSubject: subject }, () => store.setSelectedSubject(subject), focusTarget);
      });
    });
    rootEl.querySelectorAll('[data-m1-light]').forEach(button => {
      button.addEventListener('click', () => {
        const light = button.dataset.m1Light;
        change({ lightFilter: light }, () => store.setLightFilter(light), `[data-m1-light="${CSS.escape(light)}"]`);
      });
    });
    search.addEventListener('input', () => {
      panel.search = search.value;
      updateList();
    });
    rootEl.querySelector('#m1ExpandAllBtn').addEventListener('click', () => {
      listEl.querySelectorAll('[data-m1-chapter]').forEach(chapter => { chapter.open = true; });
    });
    rootEl.querySelector('#m1CollapseAllBtn').addEventListener('click', () => {
      listEl.querySelectorAll('[data-m1-chapter]').forEach(chapter => { chapter.open = false; });
    });
    updateList();
  }

  function renderDemoProgress(store) {
    const { baselineScore, targetScore, gapScore, gainedScore, projectedScore } = store.getArtScoreProgress();
    const basePct = Math.min(100, Math.round(baselineScore * 100 / targetScore));
    const gainPct = Math.min(100 - basePct, Math.round(gainedScore * 100 / targetScore));
    return `<section class="v2-art-score-card">
      <div class="v2-art-score-head">
        <div class="v2-art-score-flow">
          <span class="v2-badge blue">当前基线 ${baselineScore} 分</span>
          <span aria-hidden="true">→</span>
          <span class="v2-badge green">目标 ${targetScore} 分</span>
          <span class="v2-badge yellow">差距 ${gapScore} 分</span>
          ${gainedScore > 0 ? `<span>演示预测 ${projectedScore} 分</span>` : ''}
        </div>
      </div>
      <div class="v2-art-score-track" aria-hidden="true">
        <div class="v2-art-score-base" style="width:${basePct}%;"></div>
        <div class="v2-art-score-gain" style="width:${gainPct}%;"></div>
      </div>
    </section>`;
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.Module1Lights = { render, renderBridge, runNodeAction, allowsNodeAction };
})();
