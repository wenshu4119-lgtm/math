(() => {
  'use strict';

  const endpoint = '/api/v1/student-file-archives';
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const categories = {
    '': '全部', lesson_handout: '2h面授讲义', practice_paper: '巩固练习卷',
    pitfall_handbook: '避坑手册', photo_diagnosis: '拍卷诊断存档'
  };
  const subjects = {
    '': '全部学科', cn: '语文', math: '数学', en: '英语', phys: '物理',
    chem: '化学', bio: '生物', hist: '历史', geo: '地理', politics: '政治', all: '全科'
  };
  const panelState = new WeakMap();
  const timestamp = new Intl.DateTimeFormat('zh-CN', { timeZone: 'Asia/Shanghai', dateStyle: 'medium', timeStyle: 'short' });

  function formatDate(value) {
    const date = new Date(typeof value === 'string' && /^\d{4}-\d\d-\d\d \d\d:/.test(value)
      ? value.replace(' ', 'T') + 'Z' : value);
    return Number.isNaN(date.valueOf()) ? '—' : timestamp.format(date);
  }

  function renderRows(view) {
    const { panel, files, nextOffset, targetId } = view;
    panel.querySelector('[data-archive-files]').innerHTML = files.map(file =>
      `<li class="workbench-archive-file">
        <div class="workbench-archive-file-info">
          <strong>${esc(file.title)}</strong>
          <div class="workbench-archive-meta">
            <span class="workbench-archive-subject">${esc(subjects[file.subject] || file.subject || '全科')}</span>
            <time datetime="${esc(file.createdAt)}">${esc(formatDate(file.createdAt))}</time><span>${esc(file.source)}</span>
          </div>
        </div>
        <button type="button" class="v2-btn v2-btn-sm workbench-archive-download" data-archive-download="${esc(file.id)}">一键下载</button>
      </li>`).join('');
    panel.querySelector('[data-archive-all]').hidden = !targetId;
    panel.querySelector('[data-archive-more]').hidden = nextOffset == null || Boolean(targetId);
    for (const button of panel.querySelectorAll('[data-archive-download]')) {
      const file = files.find(item => item.id === button.dataset.archiveDownload);
      button.addEventListener('click', () => void download(view, file, button));
    }
  }

  async function download(view, file, button) {
    const status = view.panel.querySelector('[data-archive-status]');
    const ext = /^[a-z0-9]{1,10}$/.test(file.fileExt) ? '.' + file.fileExt : '';
    const title = file.title.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_');
    const fileName = title.toLowerCase().endsWith(ext) ? title : title + ext;
    button.disabled = true;
    try {
      const result = await api().downloadBinaryFile(`${endpoint}/${encodeURIComponent(file.id)}/download`, {
        fileName, feature: '下载档案'
      });
      status.textContent = result?.downloadGuided ? '请在浏览器中打开后下载档案。' : '已开始下载。';
    } catch (error) {
      status.textContent = error.message || '档案暂时无法下载。';
    } finally {
      button.disabled = false;
    }
  }

  async function load(view, { append = false } = {}) {
    const { panel, studentId, category, subject, targetId } = view;
    const version = ++view.version;
    const status = panel.querySelector('[data-archive-status]');
    const more = panel.querySelector('[data-archive-more]');
    for (const button of panel.querySelectorAll('[data-archive-category]')) {
      button.setAttribute('aria-pressed', String(button.dataset.archiveCategory === category));
    }
    panel.querySelector('[data-archive-subject]').value = subject;
    view.loaded = true;
    if (!append) {
      view.files = [];
      view.nextOffset = null;
      renderRows(view);
    }
    more.disabled = true;
    status.textContent = '正在读取档案…';
    const query = new URLSearchParams();
    if (studentId) query.set('studentId', studentId);
    if (category) query.set('category', category);
    if (subject) query.set('subject', subject);
    if (targetId) query.set('fileId', targetId);
    if (append && view.nextOffset != null) query.set('offset', view.nextOffset);
    try {
      const data = await api().requestJson(endpoint + (query.size ? '?' + query : ''), { upgradeOnLocked: false });
      if (version !== view.version) return;
      view.files = append ? [...view.files, ...(data.files || [])] : (data.files || []);
      view.nextOffset = data.nextOffset ?? null;
      renderRows(view);
      status.textContent = view.files.length ? '' : targetId ? '当前无法查看这份档案。' : '暂无符合条件的档案。';
    } catch (error) {
      if (version !== view.version) return;
      view.loaded = false;
      status.textContent = error.message || '档案暂时无法读取。';
    } finally {
      if (version === view.version) more.disabled = false;
    }
  }

  function mount(root, { studentId = '', previous } = {}) {
    if (!root) return null;
    const existing = panelState.get(previous);
    if (existing?.studentId === studentId) {
      root.replaceChildren(previous);
      return previous;
    }
    const panel = document.createElement('details');
    panel.className = 'workbench-archives workbench-card';
    panel.innerHTML = `<summary><span aria-hidden="true">📂</span> 讲义与原卷档案柜</summary>
      <div class="workbench-archive-body">
        <div class="workbench-archive-filters">
          <div class="workbench-archive-categories" role="group" aria-label="档案分类">${Object.entries(categories).map(([key, label]) =>
            `<button type="button" data-archive-category="${key}" aria-pressed="${key === ''}">${label}</button>`).join('')}</div>
          <select class="v2-select" aria-label="按学科筛选" data-archive-subject>${Object.entries(subjects).map(([key, label]) =>
            `<option value="${key}">${label}</option>`).join('')}</select>
        </div>
        <button type="button" class="v2-btn v2-btn-sm" data-archive-all hidden>查看全部档案</button>
        <p role="status" class="workbench-archive-status" data-archive-status></p>
        <ul class="workbench-archive-files" data-archive-files></ul>
        <button type="button" class="v2-btn v2-btn-sm" data-archive-more hidden>加载更多</button>
      </div>`;
    const view = { panel, studentId, category: '', subject: '', targetId: '', files: [], nextOffset: null, version: 0 };
    panelState.set(panel, view);
    panel.addEventListener('toggle', () => {
      if (panel.open && !view.loaded) void load(view);
    });
    for (const button of panel.querySelectorAll('[data-archive-category]')) {
      button.addEventListener('click', () => {
        view.category = button.dataset.archiveCategory;
        view.targetId = '';
        void load(view);
      });
    }
    panel.querySelector('[data-archive-subject]').addEventListener('change', event => {
      view.subject = event.currentTarget.value;
      view.targetId = '';
      void load(view);
    });
    panel.querySelector('[data-archive-all]').addEventListener('click', () => {
      view.targetId = '';
      void load(view);
    });
    panel.querySelector('[data-archive-more]').addEventListener('click', () => void load(view, { append: true }));
    root.replaceChildren(panel);
    return panel;
  }

  async function open(panel, fileId) {
    const view = panelState.get(panel);
    if (!view || !fileId) return;
    view.category = view.subject = '';
    view.targetId = fileId;
    panel.open = true;
    const summary = panel.querySelector('summary');
    summary.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'start' });
    await load(view);
  }

  window.addEventListener('mrxu-workbench-update', () => {
    const panel = document.querySelector('[data-workbench-archive] > details[open]');
    const view = panelState.get(panel);
    if (view) void load(view);
  });
  window.MingshiV2Components ||= {};
  window.MingshiV2Components.FileArchive = { mount, open };
})();
