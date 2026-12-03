(() => {
  'use strict';

  const app = () => window.MingshiV2App;
  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const esc = value => api().escapeHtml(value);
  const stages = [['senior', '高中'], ['junior', '初中']];
  const juniorSubjects = new Set(['cn', 'math', 'en', 'phys', 'chem']);
  const lightLabels = { gray: '灰灯', locked_gray: '战略灰锁', red: '红灯', yellow: '黄灯', green: '绿灯' };
  const lightPriority = { red: 0, yellow: 1, gray: 2, green: 3, locked_gray: 4 };
  const diagnosisEndpoint = '/api/v1/enrollment/diagnoses';
  const diagnosisStages = { junior: '初中', senior: '高中', art: '艺考', art_culture: '艺考' };
  let view;
  let nodeDrawer;
  let diagnosisDrawer;

  function day(value) {
    return new Date(value).toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' });
  }

  function subjects(stage) {
    return store().getSubjectsForStage(stage).filter(subject => stage !== 'junior' || juniorSubjects.has(subject.key));
  }

  function refreshMetrics(ui, state, force = false) {
    if (state.scenePreview) return;
    const date = store().todayShanghaiIso();
    const progress = ui.root.querySelector('[data-student-practice-count]');
    const recitation = ui.root.querySelector('[data-student-recitation-count]');
    if (ui.loadedOn === date && !force) {
      progress.textContent = ui.practiceLabel;
      recitation.textContent = ui.recitationLabel;
      return;
    }
    ui.loadedOn = date;
    const sequence = ++ui.sequence;
    const update = (field, element, label) => {
      if (view !== ui || ui.sequence !== sequence) return;
      ui[field] = label;
      if (element.isConnected) element.textContent = label;
      else ui.root.querySelector(element === progress ? '[data-student-practice-count]' : '[data-student-recitation-count]')?.replaceChildren(label);
    };
    api().requestJson('/api/qbank/stats?' + new URLSearchParams({ stage: state.stage }))
      .then(data => update('practiceLabel', progress, `今日已练 ${Number(data.stats?.today) || 0} 题`))
      .catch(() => update('practiceLabel', progress, '刷题进度暂不可用'));
    const offline = window.MingshiOfflineRecitation;
    if (offline && api().hasPremiumAccess?.()) {
      offline.load().then(pack => {
        const queue = pack?.items || [];
        update('recitationLabel', recitation, queue.length ? `${queue.filter(item => item.status === 'passed').length} / ${queue.length} 条已过关` : '可从学科背诵包开始');
      }).catch(() => update('recitationLabel', recitation, '背诵进度暂不可用'));
      return;
    }
    api().requestJson('/api/v1/art-sprint/recitation/today?' + new URLSearchParams({ date }))
      .then(data => {
        const queue = data.todayQueue || [];
        update('recitationLabel', recitation, queue.length ? `${queue.filter(item => item.verify_status === 'passed').length} / ${queue.length} 条已过关` : '可从学科背诵包开始');
      })
      .catch(() => update('recitationLabel', recitation, '背诵进度暂不可用'));
  }

  function practiceNodes(state) {
    const subject = state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all';
    return store().getAllNodesForStage(state.stage, subject).map(node =>
      ({ node, light: store().getNodeLightInfo(node.nodeId, node).light })
    ).filter(({ light }) => light === 'red' || light === 'yellow')
      .sort((left, right) => lightPriority[left.light] - lightPriority[right.light]);
  }

  function launchRescue(opener, seen = new Set()) {
    const state = store().getState();
    const entry = practiceNodes(state).find(({ node }) => !seen.has(node.nodeId));
    if (!entry) return app().toast('本轮红黄灯考点已练完。', 'success');
    seen.add(entry.node.nodeId);
    window.StudentBlindPractice.launch(entry.node, opener, {
      restart: entry.light === 'red', onPassed: () => launchRescue(opener, seen)
    });
  }

  function mountTeacherQueue(ui, state) {
    const panel = ui.root.querySelector('[data-student-consolidation]');
    if (!panel || !window.StudentBlindPractice?.canUse(state)) return;
    const draw = () => {
      const target = ui.root.querySelector('[data-student-consolidation]');
      if (!target || view !== ui) return;
      const stage = state.stage === 'junior' ? 'junior' : 'senior';
      const isEmergency = store().isExamEmergencyMode();
      const eligible = new Map(store().getAllNodesForStage(state.stage, state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all')
        .map(node => [node.nodeId, node]));
      const queue = (ui.consolidation || []).filter(row => row.stage === stage && eligible.has(row.nodeId)
        && (!isEmergency || ['red', 'yellow'].includes(store().getNodeLightInfo(row.nodeId).light)));
      target.hidden = !queue.length;
      target.innerHTML = queue.length ? `<h2>面授次日巩固</h2><div class="workbench-actions">${queue.map(row =>
        `<button type="button" class="v2-btn" data-student-queue-node="${esc(row.nodeId)}">${esc(eligible.get(row.nodeId).title)}</button>`
      ).join('')}</div>` : '';
      target.querySelectorAll('[data-student-queue-node]').forEach(button => {
        const node = eligible.get(button.dataset.studentQueueNode);
        button.onclick = () => window.StudentBlindPractice.launch(node, button, {
          onPassed: () => { ui.blindRefresh = null; mountTeacherQueue(ui, store().getState()); }
        });
      });
    };
    draw();
    const date = store().todayShanghaiIso();
    if (ui.blindRefresh === date) return;
    ui.blindRefresh = date;
    window.StudentBlindPractice.refresh().then(queue => {
      ui.consolidation = queue;
      draw();
    }).catch(() => { ui.blindRefresh = null; });
  }

  function reviewEventTime(value) {
    if (typeof value !== 'string') return 0;
    const timestamp = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}(?:\.\d+)?$/.test(value) ? value.replace(' ', 'T') + 'Z' : value;
    return Date.parse(timestamp) || 0;
  }

  function reviewQueueEntries(result, nodes, state, studentId, now = Date.now()) {
    if (!result || !studentId || studentId !== state.studentId || state.scenePreview) return [];
    const dayMs = 86400000;
    const serverItems = new Map((result.items || []).map(item => [item.nodeId, item]));
    const entries = [];
    for (const node of nodes.values()) {
      const { nodeId, subjectKey } = node;
      if ((Array.isArray(result.allowedSubjects) && !result.allowedSubjects.includes(subjectKey)) ||
          (subjectKey === 'en' && (/^senior_en_c26(?:_|$)/.test(nodeId) ||
            /听力|听说考试|\blistening\b/i.test(`${node.title} ${node.chapterTitle}`)))) continue;
      const progress = store().getNodeLightInfo(nodeId, node);
      if (progress.lockedGray) continue;
      const serverItem = serverItems.get(nodeId);
      const serverAt = Number(result.activityByNode?.[nodeId]) ||
        (serverItem ? reviewEventTime(serverItem.dueAt) - serverItem.intervalDays * dayMs : 0);
      const record = state.nodeStats?.[nodeId];
      const history = Array.isArray(record?.history) ? record.history : [];
      const practicedAt = history.reduce((latest, item) => Number(item?.total) > 0 ? Math.max(latest, reviewEventTime(item.at)) : latest,
        Math.max(reviewEventTime(record?.lastDailyAt), reviewEventTime(record?.lastExamAt),
          reviewEventTime(state.qbankNodeProgress?.[nodeId]?.lastAttemptAt)));
      const localAt = Math.max(practicedAt, reviewEventTime(record?.lastUpdatedAt), reviewEventTime(record?.studentBlindRequired));

      // Let the newer evidence decide the lamp, even when it is red or the next practice is not due.
      if (localAt > serverAt && localAt <= now && Object.hasOwn(result, 'allowedSubjects')) {
        const intervalDays = { green: 14, yellow: 3 }[progress.light];
        const dueAt = localAt + intervalDays * dayMs;
        if (practicedAt && intervalDays && now > dueAt) {
          entries.push({ nodeId, title: node.title, subjectLabel: node.subjectLabel, light: progress.light,
            daysSinceActivity: Math.floor((now - localAt) / dayMs), dueAt: new Date(dueAt).toISOString() });
        }
      } else if (serverItem) entries.push(serverItem);
    }
    return entries.sort((left, right) => left.dueAt.localeCompare(right.dueAt) || left.nodeId.localeCompare(right.nodeId));
  }

  function mountReviewQueue(ui, state, force = false) {
    const studentId = app().getSession()?.studentId;
    if (!studentId || studentId !== state.studentId || !ui.root.querySelector('[data-student-review-queue]')) return;
    const subject = state.activeScene === 'weekend_burst' ? state.selectedSubject || 'all' : 'all';
    const key = [store().todayShanghaiIso(), state.stage, subject].join(':');
    const draw = () => {
      const panel = ui.root.querySelector('[data-student-review-queue]');
      if (view !== ui || ui.reviewKey !== key || !panel) return;
      const account = app().getSession();
      if (account?.role !== 'student' || account.studentId !== studentId) return;
      const current = store().getState();
      const nodes = new Map(store().getAllNodesForStage(state.stage, subject).map((node, sortOrder) =>
        [node.nodeId, { ...node, sortOrder }]));
      const emergency = store().isExamEmergencyMode?.() === true;
      const entries = reviewQueueEntries(ui.reviewResult, nodes, current, studentId)
        .filter(item => !emergency || item.light === 'yellow');
      const list = rows => `<div class="workbench-node-grid">${rows.map(item => `<button type="button" class="workbench-node" data-student-review-node="${esc(item.nodeId)}">
        <strong>${esc(item.title)}</strong><small>${esc(item.subjectLabel)} · ${Number(item.daysSinceActivity)} 天未练</small>
        <span class="workbench-node-badge"><i class="v2-dot ${esc(item.light)}" aria-hidden="true"></i>${esc(lightLabels[item.light])}</span></button>`).join('')}</div>`;
      panel.innerHTML = `<h2>今日防遗忘复盘</h2>${entries.length ? list(entries.slice(0, 6)) : `<p role="status">${ui.reviewResult
        ? '今天暂无到期考点。' : ui.reviewFailed ? '复盘队列暂时无法读取。' : '正在读取复盘队列…'}</p>`}
        ${entries.length > 6 ? `<details><summary>查看其余 ${entries.length - 6} 个考点</summary>${list(entries.slice(6))}</details>` : ''}`;
      panel.querySelectorAll('[data-student-review-node]').forEach(button => button.addEventListener('click',
        () => openNode(ui, state, nodes.get(button.dataset.studentReviewNode), button)));
    };
    if (ui.reviewKey !== key) {
      ui.reviewResult = null;
      ui.reviewKey = key;
      force = true;
    }
    if (force) {
      ui.reviewFailed = false;
      const sequence = (ui.reviewSequence || 0) + 1;
      ui.reviewSequence = sequence;
      const params = new URLSearchParams({ stage: state.stage, subject });
      api().requestJson('/api/student/review-queue?' + params).then(result => {
        if (view === ui && ui.reviewSequence === sequence) ui.reviewResult = result;
      }).catch(() => {
        if (view === ui && ui.reviewSequence === sequence) ui.reviewFailed = true;
      }).finally(() => {
        if (ui.reviewSequence === sequence) draw();
      });
    }
    draw();
  }

  function openNode(ui, state, node, opener) {
    if (nodeDrawer?.open) return;
    const progress = store().getNodeLightInfo(node.nodeId, node);
    const canBlind = window.StudentBlindPractice?.canUse(state) && ['red', 'yellow'].includes(progress.light);
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer workbench-node-drawer';
    dialog.dataset.wyjDrawer = '';
    dialog.setAttribute('aria-labelledby', 'studentNodeTitle');
    const query = new URLSearchParams({ stage: state.stage === 'junior' ? 'junior' : 'senior', subject: node.subjectKey, nodeId: node.nodeId });
    dialog.innerHTML = `<header class="workbench-page-head"><div><h2 id="studentNodeTitle">${esc(node.title)}</h2>
      <p>${esc(node.subjectLabel)} · ${esc(node.chapterTitle)}</p></div>
      <button type="button" class="v2-btn" data-wyj-drawer-close autofocus>关闭</button></header>
      <p><span class="workbench-node-badge" data-student-drawer-light><i class="v2-dot ${progress.light === 'locked_gray' ? 'gray' : esc(progress.light)}"></i>${esc(lightLabels[progress.light])}</span>
      ${progress.accuracy == null ? '尚无正确率记录' : `累计正确率 ${Number(progress.accuracy)}%`}</p>
      <div class="workbench-actions"><a class="v2-btn" href="/knowledge?${esc(query.toString())}">查看关联知识卡</a>
      ${progress.lockedGray || state.scenePreview ? '' : `<button type="button" class="v2-btn v2-btn-primary" data-student-start-node>${canBlind ? '查看原题与变式盲测' : '开始考点练习'}</button>`}</div>
      <p role="status" data-student-drawer-status></p><div data-student-practice-body></div>`;
    nodeDrawer = dialog;
    document.body.append(dialog);
    const daily = window.MingshiV2Modules.Module3Daily;
    const practice = dialog.querySelector('[data-student-practice-body]');
    dialog.addEventListener('close', () => {
      daily.unmount(practice);
      if (nodeDrawer === dialog) nodeDrawer = null;
      dialog.remove();
      if (!opener.isConnected && ui.root.dataset.activeModule === 'dashboard') {
        const replacement = [...ui.root.querySelectorAll('[data-student-node], [data-student-review-node]')]
          .find(button => (button.dataset.studentNode || button.dataset.studentReviewNode) === node.nodeId);
        (replacement || ui.root.querySelector('[data-student-light="all"]'))?.focus({ preventScroll: true });
      }
    }, { once: true });
    dialog.querySelector('[data-student-start-node]')?.addEventListener('click', async event => {
      const account = app().getSession();
      const afterClose = action => {
        dialog.addEventListener('close', action, { once: true });
        window.WYJMotion.closeDrawer(dialog);
      };
      if (!account?.accountId || account.role !== 'student' || !api().hasPremiumAccess(account)) {
        return afterClose(() => window.guardPaidFeature('在线作答'));
      }
      if (store().isRuminationRequiredNow()) {
        return afterClose(() => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded());
      }
      if (canBlind) return afterClose(() => window.StudentBlindPractice.launch(node, opener, {
        restart: progress.light === 'red', onPassed: () => mountReviewQueue(ui, store().getState(), true)
      }));
      const button = event.currentTarget;
      const feedback = dialog.querySelector('[data-student-drawer-status]');
      button.disabled = true;
      feedback.textContent = '正在读取同源母题…';
      try {
        const task = await store().addSingleNodeToDaily(node.nodeId);
        if (!dialog.open || view !== ui || app().getSession()?.accountId !== account.accountId) return;
        if (!task?.questions?.length) throw new Error('该考点暂无可用练习。');
        button.hidden = true;
        feedback.textContent = '';
        daily.render(practice, store().getState(), { taskId: task.taskId, initial: true,
          onResult(summary) {
            const badge = dialog.querySelector('[data-student-drawer-light]');
            badge.innerHTML = `<i class="v2-dot ${esc(summary.nextLight)}${summary.prevLight === 'red' && summary.nextLight === 'green' ? ' wyj-green-pulse' : ''}"></i>${esc(lightLabels[summary.nextLight])}`;
            feedback.textContent = `本次正确率 ${Number(summary.accuracy)}%，灯盘已更新为${lightLabels[summary.nextLight]}。`;
            refreshMetrics(ui, state, true);
            mountReviewQueue(ui, state, true);
          }
        });
      } catch (error) {
        feedback.textContent = error.message || '练习暂时无法打开。';
        button.disabled = false;
      }
    });
    window.WYJMotion.openDrawer(dialog, opener);
  }

  async function openDiagnosis(ui, diagId, opener) {
    if (diagnosisDrawer?.open) return;
    const dialog = document.createElement('dialog');
    dialog.className = 'workbench-drawer';
    dialog.setAttribute('aria-labelledby', 'studentDiagnosisTitle');
    dialog.innerHTML = `<header class="workbench-page-head"><h2 id="studentDiagnosisTitle">四色考点过关表</h2>
      <button type="button" class="v2-btn" data-wyj-drawer-close autofocus>关闭</button></header>
      <div data-student-diagnosis-detail><p class="wyj-skeleton" role="status">正在读取诊断…</p></div>`;
    const body = dialog.querySelector('[data-student-diagnosis-detail]');
    diagnosisDrawer = dialog;
    dialog.addEventListener('close', () => { diagnosisDrawer = null; dialog.remove(); }, { once: true });
    document.body.append(dialog);
    window.WYJMotion.openDrawer(dialog, opener);
    const query = new URLSearchParams({ diagId });
    try {
      const { diagnosis } = await api().requestJson(`${diagnosisEndpoint}?${query}`);
      if (!dialog.open || view !== ui) return;
      if (window.CommandPalette && diagnosis?.diagId) {
        const copy = document.createElement('button');
        copy.type = 'button';
        copy.className = 'command-action';
        copy.textContent = '🔗 复制直达链接';
        copy.onclick = async () => {
          copy.disabled = true;
          try {
            const result = await api().requestJson('/api/public/enrollment/share', { method: 'POST', body: { diagId } });
            await window.CommandPalette.copyLink(result.url);
          } catch (error) { window.CommandPalette.toast(error.message || '分享链接暂时无法生成。'); }
          finally { copy.disabled = false; }
        };
        dialog.querySelector('header').append(copy);
      }
      const topics = diagnosis?.fourColorSummary?.topics || [];
      body.innerHTML = `<p>${esc(diagnosisStages[diagnosis?.stage] || '拍卷诊断')} · ${esc(day(diagnosis?.createdAt))}</p>
        <div class="workbench-diagnosis-topics">${topics.map(topic => `<article class="workbench-card"><h3>${esc(topic.title)}</h3>
          <span class="wyj-lamp" data-light="${esc(topic.light)}">${esc(lightLabels[topic.light])}</span>
          <p>${esc((topic.lossReasons || []).join('；') || topic.guidance)}</p></article>`).join('')}</div>
        <p role="status" data-diagnosis-download-status></p>
        <button type="button" class="v2-btn v2-btn-primary" data-diagnosis-download>下载试用 Word 讲义</button>`;
      app().renderMath(body);
      const download = body.querySelector('[data-diagnosis-download]');
      download.addEventListener('click', async () => {
        download.disabled = true;
        try {
          await api().downloadBinaryDocx(`${diagnosisEndpoint}?${query}&format=docx`, { fileName: '薄弱点靶向提高讲义.docx' });
        } catch (error) {
          body.querySelector('[data-diagnosis-download-status]').textContent = error.message || '讲义暂时无法下载。';
        } finally {
          download.disabled = false;
        }
      });
    } catch (error) {
      body.textContent = error.message || '诊断暂时无法读取。';
    }
  }

  function mountDiagnosisArchive(ui) {
    if (!ui.root.querySelector('[data-student-diagnoses]')) return;
    const draw = () => {
      const panel = ui.root.querySelector('[data-student-diagnoses]');
      if (view !== ui || !panel) return;
      const entries = ui.diagnoses;
      panel.hidden = Array.isArray(entries) && entries.length === 0;
      panel.innerHTML = `<h2>已保存的拍卷诊断</h2>${entries?.length ? `<ul>${entries.map(entry =>
        `<li><button type="button" class="v2-btn" data-diag-id="${esc(entry.diagId)}">${esc(diagnosisStages[entry.stage] || '拍卷诊断')} ·
          ${esc(day(entry.createdAt))} · ${Number(entry.counts?.red) || 0} 个红灯</button></li>`).join('')}</ul>`
        : ui.diagnosesFailed ? '<p>诊断档案暂时无法读取。</p>' : '<p class="wyj-skeleton" role="status">正在读取诊断…</p>'}`;
      panel.querySelectorAll('[data-diag-id]').forEach(button => button.addEventListener('click',
        () => openDiagnosis(ui, button.dataset.diagId, button)));
    };
    draw();
    if (ui.diagnosisRequest) return;
    ui.diagnosisRequest = api().requestJson(diagnosisEndpoint).then(result => {
      ui.diagnoses = result.diagnoses || [];
    }).catch(() => { ui.diagnosesFailed = true; }).finally(draw);
  }

  function mountMatrix(root, ui, state) {
    const subject = state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all';
    const emergency = store().isExamEmergencyMode?.() === true;
    const nodes = store().getAllNodesForStage(state.stage, subject).map((data, sortOrder) => {
      const node = { ...data, sortOrder };
      return { node, light: store().getNodeLightInfo(node.nodeId, node).light };
    }).filter(({ light }) => !emergency || light === 'red' || light === 'yellow')
      .sort((left, right) => lightPriority[left.light] - lightPriority[right.light]);
    const byId = new Map(nodes.map(({ node }) => [node.nodeId, node]));
    const matrix = root.querySelector('[data-student-matrix]');
    const options = root.querySelectorAll('[data-student-light]');
    function draw() {
      for (const button of options) button.setAttribute('aria-pressed', String(button.dataset.studentLight === ui.light));
      const filtered = nodes.filter(({ light }) => ui.light === 'all' || light === ui.light || (light === 'locked_gray' && ui.light === 'gray'));
      const pages = Math.max(1, Math.ceil(filtered.length / 12));
      ui.page = Math.min(ui.page, pages - 1);
      matrix.innerHTML = filtered.length ? `<div class="workbench-node-grid" data-wyj-reveal>
        ${filtered.slice(ui.page * 12, (ui.page + 1) * 12).map(({ node, light }) => `<button type="button" class="workbench-node" data-student-node="${esc(node.nodeId)}">
          <strong>${esc(node.title)}</strong><small>${esc(node.subjectLabel)} · ${esc(node.chapterTitle)}</small>
          <span class="workbench-node-badge"><i class="v2-dot ${light === 'locked_gray' ? 'gray' : esc(light)}" aria-hidden="true"></i>${esc(lightLabels[light])}</span></button>`).join('')}
        </div><div class="workbench-page-nav"><button type="button" class="v2-btn v2-btn-sm" data-student-page="-1"${ui.page === 0 ? ' disabled' : ''}>上一页</button>
        <span aria-live="polite">第 ${ui.page + 1} / ${pages} 页 · 共 ${filtered.length} 个考点</span>
        <button type="button" class="v2-btn v2-btn-sm" data-student-page="1"${ui.page === pages - 1 ? ' disabled' : ''}>下一页</button></div>`
        : '<p role="status">当前灯色下暂无考点。</p>';
      matrix.querySelectorAll('[data-student-node]').forEach(button => button.addEventListener('click', () => openNode(ui, state, byId.get(button.dataset.studentNode), button)));
      matrix.querySelectorAll('[data-student-page]').forEach(button => button.addEventListener('click', () => {
        ui.page += Number(button.dataset.studentPage);
        draw();
        (matrix.querySelector(`[data-student-page="${button.dataset.studentPage}"]:enabled`) || matrix.querySelector('[data-student-node]'))?.focus({ preventScroll: true });
      }));
    }
    for (const button of options) button.addEventListener('click', () => {
      ui.light = button.dataset.studentLight;
      ui.page = 0;
      draw();
    });
    draw();
  }

  function render(root, state) {
    const account = app().getSession();
    const showArchives = !state.scenePreview && account?.role === 'student' && !account.trial;
    const key = [account?.accountId, state.studentId, state.sceneCategory, state.stage, state.scenePreview].join(':');
    if (view?.key !== key || view.root !== root) view = { key, root, stage: state.stage === 'junior' ? 'junior' : 'senior',
      subject: state.selectedSubject || 'math', light: 'all', page: 0, sequence: 0, practiceLabel: '正在读取刷题进度…', recitationLabel: '正在读取背诵进度…' };
    const ui = view;
    const today = store().todayShanghaiIso();
    const yesterday = day(Date.now() - 86400000);
    const stats = store().getStageOverviewStats(state.stage, state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all');
    const wrong = (state.wrongBank || []).filter(item => !item.resolved && day(item.updatedAt || item.addedAt) === yesterday).length;
    const locked = store().isRuminationRequiredNow();
    const review = locked ? '待完成核验' : state.lastRuminationDate === today ? '今日核验已通过' : `昨日待复习 ${wrong} 题`;
    const emergencyDate = store().getExamEmergencyDate?.();
    const emergency = store().isExamEmergencyMode?.() === true;
    const colors = [['gray', '灰灯', stats.gray + stats.lockedGray], ['red', '红灯', stats.red], ['yellow', '黄灯', stats.yellow], ['green', '绿灯', stats.green]]
      .filter(([light]) => !emergency || light === 'red' || light === 'yellow');
    const actions = [
      ['recitation', '① 今日挖空背诵过关', state.scenePreview ? '演示背诵入口' : ui.recitationLabel, '开始挖空背诵'],
      ['practice', '② 今日靶向刷题消红灯', state.scenePreview ? '演示练习入口' : ui.practiceLabel, '进入靶向刷题'],
      ['review', '③ 昨日错题反刍验收', review, locked ? '开始昨日核验' : '查看昨日原题']
    ];
    const previousTask = root.querySelector('[data-student-task]');
    const activeTask = previousTask?.dataset.activeTask;
    const artFoundation = window.MingshiV2Components?.ArtFoundation;
    const showFoundation = !state.scenePreview && !locked && api().hasPremiumAccess() &&
      (state.sceneCategory === 'art_full' || artFoundation?.artMembershipSubject?.(state));
    root.innerHTML = `<section class="workbench-page">
      <header class="workbench-page-head">
        <div><h1 id="v2WorkspaceTitle" tabindex="-1">今日必做 3 步行动卡</h1><p>${esc(today)} · ${esc(app().scenes[state.sceneCategory] || '学生工作台')}</p></div>
        <div class="content-feedback-row"><div data-student-pitfall-export></div>
          <button type="button" class="v2-btn" data-student-open="planner">目标分与排课</button>
          ${state.scenePreview ? '' : '<button type="button" class="v2-btn" data-student-bind-code>查看家庭绑定码</button>'}</div>
      </header>
      ${state.scenePreview || !emergencyDate ? '' : `<section class="workbench-card workbench-emergency" aria-label="考前急救">
        <div class="workbench-actions">
          <button type="button" class="v2-btn v2-btn-primary" role="switch" aria-checked="${emergency}" data-student-emergency>🔥 考前 7 天急救模式：仅看红/黄灯</button>
          ${emergency ? `<strong role="status">🔴 剩余 ${stats.red} 个红灯 · 🟡 剩余 ${stats.yellow} 个黄灯</strong>
          <button type="button" class="v2-btn" data-student-rescue${stats.red + stats.yellow ? '' : ' disabled'}>一键连刷红黄灯</button>` : ''}
        </div></section>`}
      <div class="workbench-grid workbench-grid-three" data-wyj-reveal>${actions.map(([action, title, status, label]) => `
        <article class="workbench-card workbench-task wyj-card"><h2>${title}</h2><p data-student-${action}-count role="status">${esc(status)}</p>
        <button type="button" class="v2-btn ${action === (locked ? 'review' : 'recitation') ? 'v2-btn-primary' : ''}" data-student-open="${action}">${label}</button>
        ${action === 'practice' && showFoundation ? '<div data-student-foundation></div>' : ''}</article>`).join('')}</div>
      ${showArchives && account.studentId === state.studentId ? '<section class="workbench-card" data-student-review-queue></section>' : ''}
      <section class="workbench-card workbench-subjects" aria-label="四色消灯状态与学科资源">
        <h2>四色考点灯盘</h2>
        <div class="workbench-status-row workbench-node-filters" data-wyj-pill role="group" aria-label="筛选考点灯色">
          <button type="button" class="shell-light-stat" data-student-light="all">${emergency ? '全部红黄灯' : '全部考点'}</button>${colors.map(([color, label, count]) =>
          `<button type="button" class="shell-light-stat" data-student-light="${color}"><i class="v2-dot ${color}" aria-hidden="true"></i>${label} <strong>${count}</strong></button>`).join('')}</div>
        <div data-student-matrix></div>
        <div class="workbench-subject-row" data-student-subjects></div>
      </section>
      ${showArchives ? '<div data-workbench-archive></div>' : ''}
      ${state.scenePreview ? '' : '<section class="workbench-card" data-student-consolidation hidden></section><section class="workbench-card workbench-diagnoses" data-student-diagnoses></section>'}
      <div data-student-task tabindex="-1"></div>
    </section>`;
    root.querySelector('[data-student-emergency]')?.addEventListener('click', () => {
      ui.light = 'all';
      ui.page = 0;
      store().setExamEmergencyMode(!emergency);
      root.querySelector('[data-student-emergency]')?.focus();
    });
    root.querySelector('[data-student-rescue]')?.addEventListener('click', event => launchRescue(event.currentTarget));
    const task = root.querySelector('[data-student-task]');
    const foundation = root.querySelector('[data-student-foundation]');
    if (foundation) artFoundation?.mountPack(foundation, state);
    if (!state.scenePreview) window.ContentFeedback?.mountExport(root.querySelector('[data-student-pitfall-export]'));
    const modules = window.MingshiV2Modules;
    function openTask(type, focus = false) {
      task.dataset.activeTask = type;
      if (type === 'recitation') {
        const options = { subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined,
          onVerified: () => refreshMetrics(ui, state, true) };
        if (!state.scenePreview && api().hasPremiumAccess?.() && window.MingshiOfflineRecitation) {
          task.innerHTML = '<section class="v2-card" data-student-offline-task></section><details class="v2-card" data-student-recite-bank><summary>查看学科背诵题库</summary><div></div></details>';
          window.MingshiOfflineRecitation.mount(task.querySelector('[data-student-offline-task]'), options);
          const bank = task.querySelector('[data-student-recite-bank]');
          bank.addEventListener('toggle', () => {
            if (bank.open && !bank.lastElementChild.firstChild) modules.ModuleSceneStudy.renderTodayRecitation(bank.lastElementChild, state, options);
          });
        } else modules.ModuleSceneStudy.renderTodayRecitation(task, state, options);
      } else modules.ModuleSceneStudy.render(task, state, { initialTab: 'yesterday' });
      if (focus) { task.focus({ preventScroll: true }); task.scrollIntoView({ block: 'start' }); }
    }
    root.querySelector('[data-student-bind-code]')?.addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        const { bindCode } = await api().requestJson('/api/student/bind-code');
        const dialog = document.createElement('dialog');
        dialog.className = 'account-dialog';
        dialog.setAttribute('aria-label', '家庭绑定码');
        dialog.innerHTML = '<header class="account-dialog-head"><h2>家庭绑定码</h2><button type="button" class="account-dismiss" aria-label="关闭">×</button></header>' +
          '<label>请将绑定码发给家长<input class="v2-input" readonly></label><button class="v2-btn" type="button" data-copy-bind>复制绑定码</button><p role="status"></p>';
        const input = dialog.querySelector('input');
        input.value = bindCode;
        dialog.querySelector('.account-dismiss').onclick = () => dialog.close();
        dialog.querySelector('[data-copy-bind]').onclick = async () => {
          try {
            await navigator.clipboard.writeText(bindCode);
            dialog.querySelector('[role=status]').textContent = '已复制绑定码。';
          } catch (_) { input.select(); }
        };
        dialog.addEventListener('close', () => dialog.remove(), { once: true });
        document.body.append(dialog);
        dialog.showModal();
      } catch (error) { app().toast(error.message || '暂时无法读取绑定码。', 'warn'); }
      finally { button.disabled = false; }
    });
    root.querySelectorAll('[data-student-open]').forEach(button => button.addEventListener('click', () => {
      const action = button.dataset.studentOpen;
      if (action === 'planner') return app().navigateModule('planner');
      if (!state.scenePreview && !api().hasPremiumAccess()) return app().openMembership({ feature: '今日学习任务' });
      if (action === 'recitation') return openTask(action, true);
      if (locked) return window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded();
      if (action === 'review') return openTask(action, true);
      if (emergency) return launchRescue(button);
      const foundationExercise = foundation?.querySelector('[data-foundation-subject]');
      if (foundationExercise) return foundationExercise.focus();
      app().navigateModule('exam', { examSubTab: 'targeted' });
    }));
    mountMatrix(root, ui, state);
    mountReviewQueue(ui, state);
    if (showArchives) ui.fileArchive = window.MingshiV2Components.FileArchive?.mount(root.querySelector('[data-workbench-archive]'), { previous: ui.fileArchive });
    mountDiagnosisArchive(ui);
    mountTeacherQueue(ui, state);
    const filter = root.querySelector('[data-student-subjects]');
    function drawFilters() {
      const choices = subjects(ui.stage);
      if (!choices.some(item => item.key === ui.subject)) ui.subject = choices[0]?.key || '';
      const params = new URLSearchParams({ stage: ui.stage, subject: ui.subject });
      const assigned = (!state.lockedStage || state.lockedStage === ui.stage) &&
        (state.activeScene !== 'weekend_burst' || state.sceneSubjects?.includes(ui.subject));
      filter.innerHTML = `<label>学段 <select class="v2-select" data-student-stage>${stages.map(([id, label]) =>
        `<option value="${id}"${id === ui.stage ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
        <label>学科 <select class="v2-select" data-student-subject>${choices.map(subject =>
          `<option value="${esc(subject.key)}"${subject.key === ui.subject ? ' selected' : ''}>${esc(subject.short || subject.label)}</option>`).join('')}</select></label>
        <a class="v2-btn" href="/qbank?${esc(params.toString())}${assigned ? '' : '&amp;preview=1'}">直达题库${assigned ? '' : '体验'}</a>
        <a class="v2-btn" href="/knowledge?${esc(params.toString())}">直达知识卡</a>`;
      filter.querySelectorAll('select').forEach(select => select.addEventListener('change', () => {
        const stage = 'studentStage' in select.dataset;
        ui[stage ? 'stage' : 'subject'] = select.value;
        drawFilters();
        filter.querySelector(stage ? '[data-student-stage]' : '[data-student-subject]').focus();
      }));
    }
    drawFilters();
    if (activeTask) openTask(activeTask);
    refreshMetrics(ui, state, !previousTask);
  }

  async function openArchive(fileId, studentId) {
    const account = app().getSession();
    if (account?.role === 'student' && (!studentId || account.studentId === studentId) && view?.fileArchive?.isConnected) {
      await window.MingshiV2Components.FileArchive?.open(view.fileArchive, fileId);
    }
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleStudentDashboard = { render, openArchive, unmount: () => {
    if (view) view.reviewKey = '';
    if (nodeDrawer?.open) window.WYJMotion.closeDrawer(nodeDrawer);
    if (diagnosisDrawer?.open) window.WYJMotion.closeDrawer(diagnosisDrawer);
  } };
})();
