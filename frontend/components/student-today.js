(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const icon = (name, size) => window.MrxuIcons?.icon(name, size) || '';
  const expiry = 60000;
  const imageLimit = 12;
  const imageSize = 1024 * 1024;
  const packets = new Map();
  const images = new Map();
  let cacheOwner = '';
  let home;

  function owner(account) {
    return account?.role === 'student' && account.studentId ? `${account.accountId || ''}:${account.studentId}` : '';
  }

  function clearImages() {
    for (const entry of images.values()) {
      entry.controller.abort();
      if (entry.url) URL.revokeObjectURL(entry.url);
    }
    images.clear();
  }

  function sync(account) {
    const next = owner(account);
    if (cacheOwner === next) return;
    cacheOwner = next;
    for (const entry of packets.values()) entry.controller.abort();
    packets.clear();
    clearImages();
  }

  function entryFor(path) {
    const entry = packets.get(path);
    return entry && (!entry.completed || performance.now() - entry.completed < expiry) ? entry : null;
  }

  function read(path, { fresh = false } = {}) {
    const options = { upgradeOnLocked: false };
    if (!cacheOwner || cacheOwner !== owner(api().getSessionAuth())) return api().requestJson(path, options);
    const previous = entryFor(path);
    if (previous && (!fresh || !previous.completed)) return previous.promise;
    if (packets.size >= 16) packets.delete(packets.keys().next().value);
    const entry = { controller: new AbortController(), data: undefined, completed: 0 };
    entry.promise = api().requestJson(path, { ...options, signal: entry.controller.signal }).then(data => {
      entry.data = data;
      entry.completed = performance.now();
      return data;
    }).catch(error => {
      if (packets.get(path) === entry) packets.delete(path);
      throw error;
    });
    packets.set(path, entry);
    return entry.promise;
  }

  function peek(path) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? entryFor(path)?.data : undefined;
  }

  function idle(action) {
    const currentOwner = cacheOwner;
    const run = () => {
      if (currentOwner && cacheOwner === currentOwner) action();
    };
    if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 900 });
    else setTimeout(run, 50);
  }

  function warmImages(...items) {
    if (navigator.connection?.saveData) return;
    const links = [...new Set(items.slice(0, 3).flatMap(item => item?.images || []))].slice(0, 4);
    for (const path of links) {
      if (typeof path !== 'string' || !/^\/api(?:\/art\/guest-trial\/course)?\/v1\/art-(?:100d|120d)\/images\/[a-f\d]{64}\.webp$/.test(path) ||
          !cacheOwner || cacheOwner !== owner(api().getSessionAuth()) || images.has(path)) continue;
      if (images.size >= imageLimit) break;
      const entry = { controller: new AbortController(), url: '' };
      images.set(path, entry);
      void fetch(path, { credentials: 'same-origin', priority: 'low', signal: entry.controller.signal }).then(async response => {
        if (!response.ok || !response.headers.get('Content-Type')?.startsWith('image/') ||
            Number(response.headers.get('Content-Length')) > imageSize) {
          await response.body?.cancel();
          throw new Error('image unavailable');
        }
        const image = await response.blob();
        if (images.get(path) !== entry || image.size > imageSize) throw new Error('image unavailable');
        entry.url = URL.createObjectURL(image);
      }).catch(() => {
        if (images.get(path) === entry) images.delete(path);
      });
    }
  }

  function image(url) {
    return cacheOwner && cacheOwner === owner(api().getSessionAuth()) ? images.get(url)?.url : undefined;
  }

  function invalidate(prefix) {
    for (const [path, entry] of packets) {
      if (path.startsWith(prefix)) {
        entry.controller.abort();
        packets.delete(path);
      }
    }
  }

  const lights = [['green', '已过关'], ['yellow', '待巩固'], ['red', '待消灯'], ['gray', '未开始']];
  const cards = [
    ['recitation', '背诵过关', 'book-open', 'green', '已过关'],
    ['practice', '基础训练', 'pencil', 'yellow', '进度'],
    ['review', '错题复盘', 'rotate-ccw', 'red', '待消']
  ];
  const handouts = ['handouts', '高中数学精品', 'library-big', 'indigo', '已完成'];
  const handoutEntries = {
    handouts: 'browse', 'handouts-practice': 'practice',
    'handouts-catalog': 'catalog', 'handouts-wrong': 'wrong'
  };

  const artActions = {
    recitation: [['read', '先学卡片', 'book-open'], ['recitation', '闭卷检测', 'play']],
    practice: [['study', '先学详解', 'book-open'], ['practice', '闭卷过关', 'play']],
    review: [['review', '错题复盘', 'rotate-ccw']]
  };

  function card([key, title, glyph, color, metric], art, enrolled) {
    const math = key === 'handouts';
    const actions = math ? [['handouts', '进入精讲', 'book-open'], ['handouts-practice', '闭卷自测', 'play']]
      : art ? artActions[key] : [[key, '开始', 'play']];
    const tools = math ? toolButton('handouts-catalog', '讲义目录', 'folder-open') +
      toolButton('handouts-wrong', '精讲错题', 'rotate-ccw') : '';
    return `<article class="student-today-card" data-tone="${color}" ${art && !enrolled ? 'data-art-task' : ''} aria-labelledby="student-${key}-title">
      <div class="student-today-card-main">
        <span class="student-today-card-icon">${icon(glyph, 32)}</span>
        <h2 id="student-${key}-title">${title}</h2><span class="student-today-metric" id="student-${key}-metric" data-today-metric="${key}" data-pending title="${metric}"></span>
        <div class="student-today-card-actions">${actions.map(([action, label, symbol], index) => `
          <button type="button" class="student-today-action" ${index === 0 ? 'data-primary-action' : ''} data-today-step="${action}"
            ${art || math ? '' : `aria-labelledby="student-${key}-title student-${key}-action"`}
            aria-describedby="student-${key}-metric" aria-haspopup="dialog">${icon(symbol, 22)}<span id="student-${key}-action${index || ''}">${label}</span></button>`).join('')}</div>
      </div><div class="student-today-card-tools" data-today-tools="${key}" ${tools ? '' : 'hidden'}>${tools}</div>
    </article>`;
  }

  function setMetric(root, key, value) {
    const element = root.querySelector(`[data-today-metric="${key}"]`);
    if (!element) return;
    const next = value == null ? '' : String(value);
    if (element.textContent !== next) element.textContent = next;
    element.toggleAttribute('data-pending', value == null);
  }

  function toolButton(key, label, glyph) {
    return `<button type="button" data-today-tool="${key}" class="student-today-tool" aria-haspopup="dialog">${icon(glyph, 24)}${label}</button>`;
  }

  async function refreshHandouts(ui) {
    const request = ui.handoutRequest = new AbortController();
    try {
      const { documents } = await api().requestJson('/api/student/senior-math-jingjiang/documents', {
        signal: request.signal, upgradeOnLocked: false
      });
      if (home !== ui || ui.handoutRequest !== request) return;
      let completed = 0, total = 0;
      for (const doc of documents) {
        completed += doc.completedCount;
        total += doc.questionCount;
      }
      setMetric(ui.root, 'handouts', total ? `${completed}/${total}` : '—');
    } catch {
      if (home === ui && ui.handoutRequest === request) setMetric(ui.root, 'handouts', '—');
    }
  }

  function openHandouts(ui, entry, opener) {
    ui.dialog = components.StudentHandouts.open({ entry, opener, onClose() {
      if (home === ui) void refreshHandouts(ui);
    } });
  }

  const recitationQueue = date => `/api/v1/art-sprint/recitation/today?${new URLSearchParams({ date })}`;

  function openOrdinary(ui, key, opener) {
    const modules = window.MingshiV2Modules;
    const { state } = ui;
    const dialog = document.createElement('dialog');
    const title = cards.find(card => card[0] === key)[1];
    dialog.className = 'student-today-dialog';
    dialog.setAttribute('aria-labelledby', 'student-task-title');
    dialog.innerHTML = `<header><h2 id="student-task-title">${title}</h2><button type="button" data-task-close>${icon('chevron-left', 24)}返回</button></header><div data-task-content></div>`;
    const target = dialog.querySelector('[data-task-content]');
    dialog.querySelector('[data-task-close]').onclick = () => dialog.close();
    dialog.onclose = () => { dialog.remove(); opener.focus({ preventScroll: true }); };
    document.body.append(dialog);
    ui.dialog = dialog;
    dialog.showModal();
    if (key === 'recitation') {
      modules.ModuleSceneStudy.renderTodayRecitation(target, state, {
        subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined,
        compact: true,
        onVerified: () => refreshOrdinary(ui, true)
      });
    } else if (key === 'practice') modules.Module4Exam.render(target, state, { view: 'targeted' });
    else modules.ModuleSceneStudy.renderTodayReview(target, state, { compact: true });
  }

  function refreshOrdinary(ui, fresh = false) {
    const { state, root } = ui;
    const date = store().todayShanghaiIso();
    if (ui.metricsDate === date && !fresh) return;
    ui.metricsDate = date;
    idle(() => {
      if (home !== ui) return;
      const request = (path, apply) => void read(path, { fresh }).then(data => {
        if (home === ui) apply(data);
      }).catch(() => { if (home === ui) apply(null); });
      request(recitationQueue(date), data => {
        const rows = data?.todayQueue || [];
        setMetric(root, 'recitation', data ? `${rows.filter(item => item.verify_status === 'passed').length}/${rows.length}` : '—');
      });
      request(`/api/qbank/stats?${new URLSearchParams({ stage: state.stage })}`, data => {
        setMetric(root, 'practice', data ? Number(data.stats?.today) || 0 : '—');
      });
      if (!navigator.connection?.saveData) {
        void window.MingshiV2Modules.ModuleSceneStudy?.prefetchTodayRecitation(ui.state, {
          subjectKey: state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined
        });
      }
    });
  }

  function render(root, state, account, art) {
    sync(account);
    if (!root) return;
    const enrolled = Boolean(cacheOwner && account.accountId && !account.trial && !account.anonymousCourse);
    const key = `${cacheOwner}/${state.stage}/${Boolean(art)}/${enrolled}`;
    if (home?.key !== key || home.root !== root || !root.querySelector('[data-student-today]')) {
      close();
      root.innerHTML = `<section class="student-today" data-student-today data-study-stage="${art ? 'art' : api().escapeHtml(state.stage || '')}" aria-labelledby="v2WorkspaceTitle">
        <ul class="student-today-lights" aria-label="${account.anonymousCourse ? '科目任务进度' : '四色消灯'}">${lights.map(([color, text]) => `
          <li data-tone="${color}"><i aria-hidden="true"></i><span>${text}</span><strong data-light-count="${color}">—</strong></li>`).join('')}</ul>
        <div class="student-today-head"><h1 id="v2WorkspaceTitle" tabindex="-1">今日任务</h1>
          ${account.anonymousCourse ? '' : `<button type="button" class="student-today-signout" data-today-signout aria-label="退出登录" title="退出登录">${icon('log-out', 24)}</button>`}</div>
        ${account.membershipStatus === 'free' && !art ? `<nav class="scene-actions" aria-label="免费体验">
          <a class="v2-btn" href="/qbank">题库母题</a><a class="v2-btn" href="/knowledge">知识卡与微讲义</a>
          <a class="v2-btn" href="/exam-photo-diagnosis?track=${state.stage === 'art_culture' ? 'art' : state.stage === 'junior' ? 'junior' : 'senior'}">靶向检测与拍卷诊断</a>
        </nav>` : ''}
        <div class="student-today-grid" ${enrolled ? 'data-modules' : ''}>${(enrolled ? [...cards, handouts] : cards)
          .map(entry => card(entry, Boolean(art), enrolled)).join('')}</div></section>`;
      home = { root, key, state, art };
      if (enrolled) void refreshHandouts(home);
      root.querySelector('[data-student-today]').onclick = event => {
        const control = event.target.closest('button');
        if (!control) return;
        if (control.hasAttribute('data-today-signout')) return window.MingshiV2App.signOut();
        const task = control.dataset.todayStep || control.dataset.todayTool;
        if (!task) return;
        if (enrolled && Object.hasOwn(handoutEntries, task)) return openHandouts(home, handoutEntries[task], control);
        if (home.art) home.art.open(task, control);
        else openOrdinary(home, task, control);
      };
    }
    home.state = state;
    home.art = art;
    if (!account.anonymousCourse) {
      const stats = store().getStageOverviewStats(state.stage, state.activeScene === 'weekend_burst' ? state.selectedSubject : 'all');
      for (const [color] of lights) {
        const control = root.querySelector(`[data-light-count="${color}"]`);
        const count = (Number(stats[color]) || 0) + (color === 'gray' ? Number(stats.lockedGray) || 0 : 0);
        if (control.textContent !== String(count)) control.textContent = count;
      }
    }
    if (art) art.draw(root);
    else {
      const wrong = (state.wrongBank || []).filter(row => !row.resolved && (!row.stage || row.stage === state.stage));
      setMetric(root, 'review', wrong.length);
      refreshOrdinary(home);
    }
  }

  function close() {
    home?.handoutRequest?.abort();
    if (home?.dialog?.open) home.dialog.close();
    home = null;
  }

  components.StudentToday = { render, close, setMetric, toolButton };
  components.StudentTaskCache = { sync, read, peek, idle, warmImages, image, invalidate };
})();
