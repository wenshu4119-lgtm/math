// 考点消灯学习平台 (mrxu.uk) · 模块一：考点消灯盘（全科知识状态总控）
(() => {
  'use strict';

  const esc = s => window.MingshiV2Api?.escapeHtml?.(s) ?? String(s ?? '');
  const LIGHT_TEXT = {
    gray: '⚪ 灰灯 · 未学',
    red: '🔴 红灯 · 薄弱',
    yellow: '🟡 黄灯 · 待巩固',
    green: '🟢 绿灯 · 已过关',
    locked_gray: '🛡️ 战略弃考 · 免考保护'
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
  let openPopup = null;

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
      const actual = store.getNodeLightInfo(node.nodeId, node).light;
      const light = Object.hasOwn(bridgeLights, actual) ? actual : 'gray';
      if (!byTopic.has(label)) byTopic.set(label, { label, priority: false, members: [] });
      const topic = byTopic.get(label);
      topic.priority ||= priority;
      topic.members.push({ node, priority, light, label: actual === 'locked_gray' ? '灰灯 · 暂缓' : bridgeLights[light] });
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

  document.addEventListener('pointerdown', event => {
    if (openPopup && !openPopup.container.contains(event.target)) openPopup.close();
  });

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
                ${info.badgeNote ? `<span class="v2-badge ${info.examVeto ? 'red' : 'green'}">${esc(info.badgeNote)}</span>` : ''}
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
              <div class="v2-kpi-value" style="font-size:22px;">${info.accuracy !== null ? `${info.accuracy}%` : '--'}</div>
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
                ${info.needTeacher ? '🙋 已呼叫老师（更新标签）' : '🙋 呼叫老师讲解'}
              </button>
            ` : ''}
            ${window.MingshiV2Modules?.ModuleDeepTutor?.isStudent() ? '<button type="button" class="v2-btn" data-m1-detail-deeptutor>🤖 问 DeepTutor 深度解答</button>' : ''}
            <button type="button" class="v2-btn" id="v2NodeAddTaskBtn">➕ 加入今日任务</button>
            <button type="button" class="v2-btn v2-btn-primary" id="v2NodePracticeNowBtn">✍️ 立即去练习（直达模块三）</button>
          </div>`}
    `;

    const close = () => window.WYJMotion.closeDrawer(dialog);
    const afterClose = action => {
      dialog.addEventListener('close', action, { once: true });
      close();
    };
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    dialog.querySelector('#v2NodeCallTeacherBtn')?.addEventListener('click', () => afterClose(() => openTeacherCall(nd, state)));
    bindBridge(dialog, null, nd, close);
    dialog.querySelectorAll('[data-m1-senior-node]').forEach(control => control.addEventListener('click', () => {
      const target = control.dataset.m1SeniorNode;
      close();
      store.openArtMathBridge(target);
    }));
    dialog.querySelector('[data-m1-detail-deeptutor]')?.addEventListener('click', () => afterClose(() =>
      openDeepTutorForNode(nd, state.stage, wrongItems.find(item => item.stem))));
    dialog.querySelector('#v2NodeAddTaskBtn')?.addEventListener('click', () => afterClose(() => openPractice(nd, false)));
    dialog.querySelector('#v2NodePracticeNowBtn')?.addEventListener('click', () => afterClose(() => openPractice(nd, true)));
    (opener?.closest('#v2ModuleRoot') || document.body).append(dialog);
    window.WYJMotion.openDrawer(dialog, opener);
  }

  function subjectOptions(subjects, selected) {
    const sorted = CORE_SUBJECTS.map(key => subjects.find(subject => subject.key === key)).filter(Boolean);
    const extra = subjects.filter(subject => !CORE_SUBJECTS.includes(subject.key));
    const subjectButton = (subject, short) => `
      <button type="button" class="lights-control"
          data-m1-subj="${esc(subject.key)}" aria-pressed="${subject.key === selected}" aria-label="${esc(subject.short || subject.label)}">
        ${esc(short || subject.short || subject.label)}
      </button>`;
    const activeScience = extra.find(subject => subject.key === selected);
    return sorted.map(subject => subjectButton(subject, CORE_LABELS[subject.key])).join('') + (extra.length ? `
      <details class="lights-subject-menu">
        <summary class="lights-control"${activeScience ? ' data-active="true"' : ''}>
          ${activeScience ? esc(activeScience.short || activeScience.label) : '更多理化生'}
          <span aria-hidden="true">▾</span>
        </summary>
        <div class="lights-subject-options" role="group" aria-label="更多理化生">
          ${extra.map(subject => subjectButton(subject)).join('')}
        </div>
      </details>` : '');
  }

  function renderNode({ node, info }, state, guestCatalog) {
    const nodeId = esc(node.nodeId);
    const knowledge = window.MingshiV2Components?.ArtFoundation;
    const tag = node.difficultyTag || '基础';
    const suffix = `【${tag}】`;
    const title = node.title.endsWith(suffix) ? node.title.slice(0, -suffix.length).trim() : node.title;
    const handoutActions = guestCatalog || info.lockedGray ? '' : `
      <button type="button" data-m1-action="practice">立即练习</button>
      <button type="button" data-m1-action="add">加入今日任务</button>
      ${window.MingshiV2Modules.ModuleScenePlanning?.openHandout && state.activeScene !== 'guest_landing'
        ? '<button type="button" data-m1-action="view-handout">查看九维讲义</button>' : ''}
      <button type="button" data-m1-action="handout">下载讲义</button>
      ${allowsTeacherCall(state, info, guestCatalog) ? `<button type="button" data-m1-action="teacher">${info.needTeacher ? '更新求助标签' : '呼叫老师讲解'}</button>` : ''}`;
    return `
      <div class="lights-node" data-m1-card="${nodeId}">
        <button type="button" class="lights-node-trigger" data-m1-node="${nodeId}" aria-expanded="false"
            aria-label="${esc(`${title} · ${tag} · ${LIGHT_TEXT[info.light] || info.label} · 考点操作`)}">
          <span class="lights-node-name">${esc(title)}</span>
          <span class="lights-difficulty">${esc(tag)}</span>
          <span class="lights-dot" data-light="${esc(info.lockedGray ? 'gray' : info.light)}" aria-hidden="true"></span>
        </button>
        ${!guestCatalog && knowledge?.canRead(state, node) ?
          `<button type="button" class="art-knowledge-link" data-m1-knowledge>${knowledge.knowledgeLabel}</button>` : ''}
        ${!guestCatalog && !info.lockedGray && window.MingshiV2Modules?.ModuleDeepTutor?.isStudent() ?
          '<button type="button" class="art-knowledge-link" data-m1-deeptutor>🤖 问 DeepTutor 深度解答</button>' : ''}
        <div class="lights-node-popup" role="group" aria-label="考点操作" hidden>
          <button type="button" data-m1-action="details">查看详情</button>
          ${handoutActions}
        </div>
      </div>`;
  }

  function bindNodePopup(container, item, state, guestCatalog) {
    const trigger = container.querySelector('[data-m1-node]');
    const popup = container.querySelector('.lights-node-popup');
    let pinned = false;
    const close = (focus = false) => {
      popup.hidden = true;
      pinned = false;
      trigger.setAttribute('aria-expanded', 'false');
      if (openPopup?.container === container) openPopup = null;
      if (focus) trigger.focus();
    };
    const open = () => {
      if (openPopup?.container !== container) openPopup?.close();
      popup.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      openPopup = { container, close };
    };
    trigger.addEventListener('click', () => {
      if (pinned) return close();
      pinned = true;
      open();
    });
    const knowledge = container.querySelector('[data-m1-knowledge]');
    knowledge?.addEventListener('click', event => {
      close();
      window.MingshiV2Components.ArtFoundation.openKnowledge({ nodeId: item.node.nodeId, nodeTitle: item.node.title,
        subjectKey: item.node.subjectKey, stage: state.stage, opener: event.currentTarget });
    });
    knowledge?.addEventListener('pointerenter', () => openPopup?.close());
    const deepTutor = container.querySelector('[data-m1-deeptutor]');
    deepTutor?.addEventListener('click', () => {
      close();
      const { node } = item;
      const question = (state.wrongBank || []).find(row => row.nodeId === node.nodeId && !row.resolved && row.stem);
      openDeepTutorForNode(node, state.stage, question);
    });
    deepTutor?.addEventListener('pointerenter', () => openPopup?.close());
    trigger.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse' && window.matchMedia('(hover: hover) and (pointer: fine)').matches) open();
    });
    container.addEventListener('pointerleave', () => {
      if (!pinned && !popup.contains(document.activeElement)) close();
    });
    container.addEventListener('focusout', event => {
      if (!container.contains(event.relatedTarget)) close();
    });
    container.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || popup.hidden) return;
      event.stopPropagation();
      close(true);
    });
    popup.addEventListener('click', event => {
      const action = event.target.closest('[data-m1-action]')?.dataset.m1Action;
      if (!action) return;
      const { node, info } = item;
      close(action !== 'details' && action !== 'teacher');
      if (action === 'details') openNodeDetailModal(node, info, { guestCatalog, opener: trigger });
      if (action === 'practice') openPractice(node, true);
      if (action === 'add') openPractice(node, false);
      if (action === 'view-handout') viewHandout(node, state);
      if (action === 'handout') downloadHandout(node, state);
      if (action === 'teacher') openTeacherCall(node, state);
    });
  }

  function renderChapterList(listEl, state, chapters, panel, guestCatalog, onReset, { textbook = false, focusNode = '' } = {}) {
    openPopup?.close();
    const store = window.MingshiV2Store;
    const kw = panel.search.trim().toLowerCase();
    const targeted = state.lightFilter === 'locked_gray';
    const showLocked = targeted || state.lightFilter === 'all';
    const cardItems = new Map();
    const visibleChapters = chapters.map(chapter => {
      const regular = [];
      const locked = [];
      let total = 0;
      let green = 0;
      for (const item of chapter.items || []) {
        const node = { ...item, subjectKey: state.selectedSubject,
          subjectLabel: store.getSubjectShortLabel(state.stage, state.selectedSubject), chapterTitle: chapter.title };
        const info = store.getNodeLightInfo(node.nodeId, node);
        if (!info.lockedGray) {
          total += 1;
          if (info.light === 'green') green += 1;
        }
        if (kw && !`${chapter.title} ${node.title}`.toLowerCase().includes(kw)) continue;
        if (info.lockedGray) {
          if (showLocked) locked.push({ node, info });
          continue;
        }
        if (targeted || (state.lightFilter === 'need_teacher' ? !info.needTeacher
          : state.lightFilter !== 'all' && info.light !== state.lightFilter)) continue;
        regular.push({ node, info });
      }
      return { chapter, regular, locked, total, green };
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
    listEl.innerHTML = visibleChapters.map(({ chapter, regular, locked, total, green }) => {
      for (const item of [...regular, ...locked]) cardItems.set(item.node.nodeId, item);
      const volume = textbook ? volumeOf(chapter) : null;
      const volumeHeading = volume?.label && volume.key !== previousVolume
        ? `<h3 class="lights-volume-heading">${esc(volume.label)}</h3>`
        : '';
      if (volume?.key) previousVolume = volume.key;
      return volumeHeading + `
        <details class="lights-chapter" data-m1-chapter="${esc(chapter.chapterId)}" ${panel.expandedChapters.has(chapter.chapterId) ? 'open' : ''}>
          <summary class="lights-chapter-head">
            <span class="lights-chapter-title">${esc(chapter.title)}${textbook && pageOf(chapter) ? ` <small class="lights-book-page">第 ${pageOf(chapter)} 页</small>` : ''}</span>
            <span class="lights-chapter-counts"><span class="lights-chapter-count">已绿 ${green} / 总数 ${total}</span><span class="lights-chapter-chevron" aria-hidden="true">›</span></span>
          </summary>
          ${regular.length ? `<div class="lights-node-grid">${regular.map(item => renderNode(item, state, guestCatalog)).join('')}</div>` : ''}
          ${locked.length ? `<details class="lights-locked" data-m1-locked="${esc(chapter.chapterId)}" ${targeted || panel.expandedLocked.has(chapter.chapterId) ? 'open' : ''}>
            <summary>已屏蔽超纲考点（点击查看）<span class="lights-locked-count">${locked.length}</span></summary>
            <div class="lights-node-grid">${locked.map(item => renderNode(item, state, guestCatalog)).join('')}</div>
          </details>` : ''}
        </details>`;
    }).join('') || '<div class="lights-empty"><p>当前筛选条件下暂无匹配考点。</p><button class="v2-btn v2-btn-sm" type="button" id="m1ClearFiltersBtn">重置筛选</button></div>';
    listEl.querySelector('#m1ClearFiltersBtn')?.addEventListener('click', onReset);
    listEl.querySelectorAll('[data-m1-card]').forEach(container => {
      bindNodePopup(container, cardItems.get(container.dataset.m1Card), state, guestCatalog);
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
          if (openPopup && chapter.contains(openPopup.container)) openPopup.close();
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

  function render(rootEl, state, { guestCatalog = false } = {}) {
    const store = window.MingshiV2Store;
    const supplement = Boolean(store.getJuniorMathBridge?.());
    const legacy = !state.activeScene || state.activeScene === 'guest_landing';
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
    const filters = [['all', '全部'], ['red', '红灯'], ['yellow', '黄灯'], ['green', '绿灯'], ['gray', '未学']];
    if (camp) filters.push(['need_teacher', '🙋 待面授攻坚']);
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
          <div class="lights-subject-row" role="group" aria-label="学科筛选">${subjectOptions(subjects, selectedSubject)}</div>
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
                ${label}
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
    const updateList = () => {
      if (juniorMath && !textbook) {
        listEl.innerHTML = '<div class="lights-empty"><p>教材目录正在读取。如长时间未出现，请刷新页面。</p></div>';
        return;
      }
      const scoped = panel.volumeKey ? chapters.filter(chapter => volumeOf(chapter).key === panel.volumeKey) : chapters;
      renderChapterList(listEl, current, scoped, panel, guestCatalog, () => {
        panel.search = '';
        change({ lightFilter: 'all' }, () => store.setLightFilter('all'), '#m1SearchInput');
      }, { textbook, focusNode: guestCatalog ? '' : store.getCatalogFocus() });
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
  window.MingshiV2Modules.Module1Lights = { render, renderBridge };
})();
