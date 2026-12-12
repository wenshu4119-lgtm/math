(() => {
  'use strict';

  const HOST = 'mrxu.uk';
  const API = '/api/public/enrollment';
  const DIAGNOSIS_COOKIE = 'mrxu_enrollment_diag';
  const DEVICE_COOKIE = 'mrxu_enrollment_device';
  const MAX_IMAGES = 3;
  const CATALOG_LIMIT = 12;
  const RECOGNITION_TIMEOUT_MS = 115_000;
  const HANDOUT_TIMEOUT_MS = 35_000;
  const uploadPhases = [
    '正在高清上传完整试卷照片。',
    '正在逐题完整识别卷面公式、图形与手写批改痕迹。',
    '正在比对教材页码和题库，查找对应考点。',
    '卷面题目较多，正在完成四色灯盘生成。照片已保留，请稍候。'
  ];
  const subjectLabels = {
    cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学',
    bio: '生物', politics: '政治', hist: '历史', geo: '地理'
  };
  const tracks = {
    junior: ['cn', 'math', 'en', 'phys', 'chem'],
    senior: Object.keys(subjectLabels),
    art: ['cn', 'math', 'en', 'hist', 'politics', 'geo']
  };
  const hostname = location.hostname.toLowerCase();
  const hostTrack = hostname.endsWith(`.${HOST}`) ? hostname.split('.')[0] : '';
  const parameters = new URLSearchParams(location.search);
  const requestedTrack = parameters.get('track');
  const diagnosisView = document.documentElement.dataset.enrollmentView === 'diagnosis';
  const track = [requestedTrack, hostTrack, document.documentElement.dataset.enrollmentTrack]
    .find(key => Object.hasOwn(tracks, key)) || 'junior';
  const subjects = tracks[track];
  const subdomain = `${track}.${HOST}`;
  if (Object.hasOwn(tracks, hostTrack) && hostTrack !== track) {
    const destination = new URL(location.href);
    destination.hostname = subdomain;
    location.replace(destination.href);
    return;
  }

  const byId = id => document.getElementById(id);
  const array = value => Array.isArray(value) ? value : [];
  const text = value => typeof value === 'string' || typeof value === 'number' ? String(value).trim() : '';
  const number = value => text(value) && Number.isFinite(Number(value)) ? Math.max(0, Number(value)) : null;
  const trialAccess = window.MrxuTrialAccess;

  function element(tag, className, content) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (content !== undefined) node.textContent = content;
    return node;
  }

  function button(label, className, action) {
    const control = element('button', className, label);
    control.type = 'button';
    control.addEventListener('click', action);
    return control;
  }

  function renderMath(container) {
    window.renderMathInElement?.(container, { throwOnError: false, delimiters: [
      { left: '$$', right: '$$', display: true }, { left: '\\[', right: '\\]', display: true },
      { left: '\\(', right: '\\)', display: false }, { left: '$', right: '$', display: false }
    ] });
  }

  function registerUrl(diagId = '') {
    const url = new URL(`https://${HOST}/`);
    url.searchParams.set('mode', 'register');
    url.searchParams.set('from', subdomain);
    if (diagId) url.searchParams.set('diagId', diagId);
    return url.href;
  }

  function shareCookie(name, value, maxAge) {
    if (location.protocol === 'https:' && (hostname === HOST || hostname.endsWith(`.${HOST}`))) {
      document.cookie = `${name}=${encodeURIComponent(value)}; Domain=.${HOST}; Path=/; Max-Age=${maxAge}; SameSite=Lax; Secure`;
    }
  }

  function deviceId() {
    const existing = document.cookie.split(/;\s*/).find(pair => pair.startsWith(`${DEVICE_COOKIE}=`))?.split('=')[1];
    if (existing && /^[\w-]{16,96}$/.test(existing)) return existing;
    let id = '';
    try { id = localStorage.getItem(DEVICE_COOKIE) || ''; } catch { /* Storage can be disabled. */ }
    if (!/^[\w-]{16,96}$/.test(id)) {
      id = Array.from(crypto.getRandomValues(new Uint8Array(16)), byte => byte.toString(16).padStart(2, '0')).join('');
      try { localStorage.setItem(DEVICE_COOKIE, id); } catch { /* The shared cookie can still be written. */ }
    }
    shareCookie(DEVICE_COOKIE, id, 31536000);
    return id;
  }

  document.documentElement.dataset.enrollmentTrack = track;
  const commands = window.CommandPalette;
  if (!diagnosisView) commands?.mount(document.querySelector('[data-command-palette]'));
  const trackLink = document.querySelector(`[data-track-link="${track}"]`);
  trackLink?.setAttribute('aria-current', 'page');
  if (trackLink) document.querySelector('[data-track-label]').textContent = trackLink.textContent;
  document.querySelectorAll('[data-icon]').forEach(slot => {
    slot.innerHTML = window.MrxuIcons?.icon(slot.dataset.icon, 17) || '';
  });
  const mainLink = byId('main-site-link');
  const registrationLink = byId('registration-link');
  mainLink.href = registrationLink.href = registerUrl();
  if (diagnosisView) {
    mainLink.target = registrationLink.target = '_top';
    document.querySelector('.diagnosis-return').hidden = window.top !== window.self;
    const actions = byId('diagnosis');
    const upload = actions.querySelector('[data-open-upload]');
    actions.prepend(upload);
    upload.classList.replace('button-secondary', 'button-primary');
    actions.querySelector('[data-open-quick-assessment]').classList.replace('button-primary', 'button-secondary');
  }
  window.EnrollmentConversion?.setRegistrationUrl?.(() => registrationLink.href);

  const switcher = document.querySelector('.track-switcher');
  document.addEventListener('click', event => {
    if (!switcher.contains(event.target)) switcher.open = false;
  });
  switcher.addEventListener('keydown', event => {
    if (switcher.open && event.key === 'Escape') {
      switcher.open = false;
      switcher.querySelector('summary').focus();
    }
  });
  document.querySelectorAll('.site-nav a').forEach(link => link.addEventListener('click', () => {
    document.querySelector('.site-nav [aria-current]')?.removeAttribute('aria-current');
    link.setAttribute('aria-current', 'location');
  }));
  if (track === 'art') {
    const target = byId('art-target');
    const output = byId('art-target-value');
    target.addEventListener('input', () => { output.value = `${target.value} 分`; });
  }

  async function request(path, options) {
    const { timeoutMs, ...init } = options || {};
    const timeout = timeoutMs ? new AbortController() : null;
    const timer = timeout ? setTimeout(() => timeout.abort(), timeoutMs) : null;
    try {
      const response = await fetch(`${API}/${path}`, { credentials: 'same-origin', ...init, ...(timeout && { signal: timeout.signal }) });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload || payload.ok === false || payload.error) {
        const error = new Error(text(payload?.message) || (payload?.code === 'TRIAL_EXHAUSTED' ? trialAccess?.notice(payload.subject, payload.module) : ''));
        error.code = text(payload?.code || payload?.error);
        error.status = response.status;
        error.data = payload;
        error.quotaCharged = payload?.quotaCharged;
        throw error;
      }
      if (response.headers.get('X-Mrxu-Trial') === '1') payload.trial = true;
      return payload;
    } finally {
      if (timer !== null) clearTimeout(timer);
    }
  }

  const uploadDialog = byId('upload-dialog');
  const questionDialog = byId('question-dialog');
  const shareDialog = byId('share-dialog');
  for (const dialog of [uploadDialog, questionDialog, shareDialog]) {
    dialog.querySelectorAll('[data-close-dialog]').forEach(control => {
      control.addEventListener('click', () => {
        if (window.WYJMotion && dialog !== shareDialog) window.WYJMotion.closeDrawer(dialog);
        else dialog.close();
      });
    });
    dialog.addEventListener('click', event => {
      if (event.target !== dialog || (window.WYJMotion && dialog !== shareDialog)) return;
      const bounds = dialog.getBoundingClientRect();
      if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
    });
  }

  function openDrawer(dialog, trigger) {
    if (dialog.open) return;
    if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, trigger);
    else dialog.showModal();
  }

  function openUpload(event) {
    event.preventDefault();
    openDrawer(uploadDialog, event.currentTarget);
  }
  document.querySelectorAll('[data-open-upload]').forEach(control => control.addEventListener('click', openUpload));

  function questionPreview(question, fallbackTitle) {
    byId('question-title').textContent = question.title || fallbackTitle;
    const stem = byId('question-stem');
    stem.textContent = question.stem;
    const diagram = inlineDiagram(question.diagram);
    if (diagram) stem.append(diagram);
    const actions = questionDialog.querySelector('.section-actions');
    const analysis = questionDialog.querySelector('[data-enrollment-analysis-output]');
    const trigger = actions.querySelector('[data-enrollment-analysis]');
    analysis.replaceChildren();
    trigger.hidden = !question.id;
    trigger.disabled = false;
    trigger.onclick = async () => {
      const subjectKey = question.subject || activeSubject;
      const stage = track === 'art' ? 'art_culture' : track;
      const params = new URLSearchParams({ stage, subjectKey, qId: question.id, analysis: '1' });
      trigger.disabled = true;
      analysis.textContent = '正在读取解析…';
      try {
        const data = await window.MingshiV2Api.requestJson(`/api/qbank/question?${params}`, { upgradeOnLocked: false });
        if (!questionDialog.open) return;
        window.MingshiV2Modules.ModuleQbank.renderSharedAnalysis(analysis, { ...data.question, trial: data.trial });
        trigger.hidden = true;
      } catch (error) {
        if (!questionDialog.open) return;
        trialAccess?.openForError(error, { trackBand: track });
        analysis.textContent = error.message || '解析暂时无法读取。';
      } finally {
        trigger.disabled = false;
      }
    };
    actions.querySelectorAll('[data-command-copy]').forEach(control => control.remove());
    questionDialog.querySelector('[data-question-feedback]')?.remove();
    if (question.id) {
      const target = { type: 'question', id: question.id, band: track, subject: question.subject || activeSubject,
        node: question.node || activeNode || activeChapter };
      commands?.bindDetail(questionDialog, target, actions);
      const feedback = element('div', 'command-feedback');
      feedback.dataset.questionFeedback = '';
      questionDialog.append(feedback);
      window.ContentFeedback?.mount(feedback, target);
    }
    openDrawer(questionDialog, document.activeElement);
    renderMath(stem);
  }

  function previewButton(question, fallbackTitle) {
    if (!question?.stem) return element('span', 'catalog-meta', '暂无题干');
    return button('预览题干', 'button button-small button-secondary', () => questionPreview(question, fallbackTitle));
  }

  function questionData(value) {
    if (typeof value === 'string') return { stem: value };
    if (!value) return null;
    const stem = text(value.stemPreview ?? value.stemText ?? value.stem);
    const options = array(value.options).map(option => {
      const content = text(option?.text ?? option);
      return option?.label && content ? `${option.label}. ${content}` : content;
    }).filter(Boolean);
    return { id: value.id ?? value.questionId, title: text(value.title), stem: [stem, ...options].filter(Boolean).join('\n'),
      node: value.nodeId, subject: value.subjectKey, diagram: value.diagramSvg };
  }

  const subjectTabs = byId('subject-tabs');
  const chapterTabs = byId('chapter-tabs');
  const directory = byId('chapter-directory');
  const compactDirectory = matchMedia('(max-width: 58rem)');
  directory.open = !compactDirectory.matches;
  compactDirectory.addEventListener('change', event => { directory.open = !event.matches; });
  const catalogStatus = byId('catalog-status');
  const catalogContent = byId('catalog-content');
  const catalogSearch = byId('catalog-search');
  const catalogExpand = byId('expand-catalog');
  const bankStatus = byId('bank-status');
  const bankContent = byId('bank-content');
  const catalog = new Map();
  const pendingCatalog = new Map();
  let catalogSequence = 0;
  let waitingSubject = '';
  const entry = commands?.readState();
  let activeSubject = [entry?.sub, diagnosisView ? parameters.get('subject') : '', 'math']
    .find(key => subjects.includes(key)) || subjects[0];
  let activeChapter = '';
  let activeNode = entry?.node || '';
  let expandedCatalog = false;
  const combinations = { all: ['全部学科', subjects], science: ['物化生', ['phys', 'chem', 'bio']], arts: ['史地政', ['hist', 'geo', 'politics']] };
  let activeCombination = 'all';

  function syncCatalog() {
    commands?.writeState({ band: track, sub: activeSubject, node: activeNode || activeChapter });
  }

  questionDialog.addEventListener('close', syncCatalog);

  function selectNode(node) {
    const rows = catalog.get(activeSubject) || [];
    const exact = rows.find(row => row.id === node);
    activeChapter = exact?.chapter.key || rows.find(row => row.chapter.key === node)?.chapter.key || '';
    activeNode = exact ? node : '';
  }

  function collectChapters(subject) {
    const rows = [];
    function walk(node, chapter) {
      const title = text(node.title);
      const label = { key: node.nodeId, title, group: text(node.group) };
      const children = array(node.children);
      if (children.length) {
        const section = node.group || children.some(child => !child.children?.length) ? label : chapter;
        children.forEach(child => walk(child, section));
        return;
      }
      if (!title) return;
      // The legacy exercise series arrives as individual topics alongside textbook chapters.
      const series = !chapter && /^(junior_math_c(\d+))_i\d+$/.exec(node.nodeId);
      if (series) chapter = { key: series[1], title: '题型专项 ' + series[2], group: '专题练习' };
      const preview = questionData(node.questionPreview);
      if (preview) preview.node ||= node.nodeId;
      rows.push({ id: node.nodeId, title, chapter: chapter || label, sourceExamCount: number(node.sourceExamCount),
        frequency: number(node.examFrequencyStars),
        questionCount: number(node.motherQuestionCount),
        knowledgeCount: number(node.knowledgeCardCount),
        preview
      });
    }
    array(subject.nodes).forEach(node => walk(node, null));
    return rows;
  }

  function filterControl(label, isActive, select) {
    const control = button(label, 'filter-button', select);
    control.setAttribute('aria-pressed', String(isActive));
    return control;
  }

  // Native pressed buttons keep their usual Tab order and support quick travel by keyboard.
  for (const strip of [subjectTabs, byId('senior-combinations')]) {
    strip.addEventListener('keydown', event => {
      if (event.defaultPrevented || event.isComposing || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      const items = [...strip.querySelectorAll('button:not(:disabled)')];
      const pos = items.indexOf(event.target);
      if (pos < 0) return;
      const next = { ArrowLeft: (pos + items.length - 1) % items.length, ArrowRight: (pos + 1) % items.length,
        Home: 0, End: items.length - 1 }[event.key];
      if (!Number.isInteger(next)) return;
      event.preventDefault();
      items[next].focus({ preventScroll: true });
      if (next !== pos) items[next].click();
    });
  }

  // Keep sticky headings below the actual header, including the second line on tablets.
  const catalogHost = byId('catalog');
  const siteHeader = document.querySelector('.site-header');
  if (siteHeader) {
    const sizeHeader = () => catalogHost.style.setProperty('--catalog-cover', siteHeader.offsetHeight + 'px');
    sizeHeader();
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sizeHeader).observe(siteHeader);
    else window.addEventListener('resize', sizeHeader);
  }

  function alignCatalog(target) {
    target.scrollIntoView({ block: 'start', behavior: 'instant' });
  }

  function revealCurrentChapter() {
    const current = chapterTabs.querySelector('[aria-pressed="true"]');
    if (!current) return;
    const group = current.closest('details.chapter-group');
    if (group) group.open = true;
    chapterTabs.scrollTop = Math.max(0, current.offsetTop - 8);
  }

  directory.addEventListener('toggle', () => { if (directory.open) revealCurrentChapter(); });
  byId('catalog-jump')?.addEventListener('click', () => {
    if (!catalog.has(activeSubject)) { alignCatalog(catalogHost); return; }
    directory.open = true;
    revealCurrentChapter();
    directory.querySelector('summary').focus({ preventScroll: true });
    alignCatalog(catalogHost);
  });

  function renderSubjectFilters() {
    const controls = combinations[activeCombination][1].map(key => filterControl(subjectLabels[key], key === activeSubject, event => {
      if (key === activeSubject) return;
      activeSubject = key;
      activeChapter = '';
      activeNode = '';
      expandedCatalog = false;
      subjectTabs.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control === event.currentTarget)));
      renderCatalog();
    }));
    subjectTabs.querySelectorAll('button').forEach(control => control.remove());
    subjectTabs.append(...controls);
  }

  function renderCombinations() {
    if (track !== 'senior') return;
    const container = byId('senior-combinations');
    container.hidden = false;
    container.replaceChildren(...Object.entries(combinations).map(([key, [label, available]]) => filterControl(label, key === activeCombination, event => {
      activeCombination = key;
      if (!available.includes(activeSubject)) activeSubject = available[0];
      activeChapter = '';
      activeNode = '';
      expandedCatalog = false;
      container.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control === event.currentTarget)));
      renderSubjectFilters();
      renderCatalog();
    })));
  }

  function frequencyScale(frequency) {
    if (frequency === null) return element('span', 'catalog-meta', '—');
    const count = Math.min(5, Math.round(frequency));
    const scale = element('span', 'catalog-frequency');
    scale.setAttribute('role', 'img');
    scale.setAttribute('aria-label', `考频 ${count} 星，满分 5 星`);
    scale.title = `考频 ${count} / 5`;
    for (let level = 1; level <= 5; level += 1) {
      scale.append(element('i', level <= count ? 'filled' : ''));
    }
    return scale;
  }

  function markMatch(node, label) {
    const query = catalogSearch.value.trim();
    const start = query && label.toLowerCase().indexOf(query.toLowerCase());
    if (!query || start < 0) node.textContent = label;
    else node.append(label.slice(0, start), element('mark', '', label.slice(start, start + query.length)), label.slice(start + query.length));
  }

  function renderCatalogRows(rows) {
    const table = element('table', 'catalog-table');
    const head = table.createTHead().insertRow();
    const hasFrequency = rows.some(row => row.frequency !== null);
    const columns = ['章节专题', '核心考点'];
    if (hasFrequency) columns.push('考频');
    columns.push('母题数', '知识卡', '题干预览');
    columns.forEach(label => {
      const header = element('th', '', label);
      header.scope = 'col';
      head.append(header);
    });
    const body = table.createTBody();
    const cards = element('div', 'catalog-cards');
    for (const row of rows) {
      const tr = body.insertRow();
      if (row.id === activeNode) tr.setAttribute('aria-current', 'true');
      markMatch(tr.insertCell(), row.chapter.title);
      markMatch(tr.insertCell(), row.title);
      if (hasFrequency) tr.insertCell().append(frequencyScale(row.frequency));
      tr.insertCell().textContent = row.questionCount ?? '—';
      tr.insertCell().textContent = row.knowledgeCount ?? '—';
      tr.insertCell().append(previewButton(row.preview, row.title));

      const card = element('details', 'catalog-card');
      card.open = Boolean(row.id === activeNode);
      const summary = element('summary');
      const chapterTitle = element('span', 'catalog-meta');
      const point = element('strong');
      markMatch(chapterTitle, row.chapter.title);
      markMatch(point, row.title);
      summary.append(chapterTitle);
      if (row.questionCount !== null) summary.append(element('span', 'catalog-summary-count', row.questionCount + ' 道母题'));
      summary.append(point);
      const content = element('div', 'catalog-card-body');
      const meta = element('dl');
      const fields = [['母题数', row.questionCount ?? '—'], ['知识卡数', row.knowledgeCount ?? '—']];
      if (row.frequency !== null) fields.unshift(['考频', frequencyScale(row.frequency)]);
      for (const [label, value] of fields) {
        const field = element('div');
        const description = element('dd');
        description.append(value);
        field.append(element('dt', '', label), description);
        meta.append(field);
      }
      content.append(meta, previewButton(row.preview, row.title));
      card.append(summary, content);
      cards.append(card);
    }
    catalogContent.replaceChildren(table, cards);
  }

  function renderBank(rows) {
    const questions = new Map();
    for (const row of rows) {
      const question = row.preview;
      if (!question?.stem) continue;
      const key = question.id || question.stem;
      if (!questions.has(key)) questions.set(key, { question, row });
    }
    const description = [subjectLabels[activeSubject], rows.find(row => row.chapter.key === activeChapter)?.chapter.title].filter(Boolean).join(' · ');
    bankStatus.textContent = questions.size ? `${description} · ${questions.size} 道公开题干` : `${description}暂无可预览题干。`;
    if (!questions.size) {
      bankContent.replaceChildren();
      return;
    }
    const list = element('div', 'bank-list');
    for (const { question, row } of questions.values()) {
      const card = element('article', 'bank-item');
      card.append(element('h3', '', question.title || row.title), element('p', 'bank-stem', question.stem), previewButton(question, row.title));
      list.append(card);
    }
    bankContent.replaceChildren(list);
    renderMath(bankContent);
  }

  function renderCatalog() {
    if (!catalog.has(activeSubject)) { void loadCatalog(); return; }
    waitingSubject = '';
    catalogContent.removeAttribute('aria-busy');
    bankContent.removeAttribute('aria-busy');
    chapterTabs.removeAttribute('aria-busy');
    const allRows = catalog.get(activeSubject) || [];
    const chapters = new Map(allRows.map(row => [row.chapter.key, row.chapter]));
    byId('chapter-count').textContent = chapters.size ? String(chapters.size) : '';
    const chapterControl = (key, label) => filterControl(label, key === activeChapter, event => {
      activeChapter = key;
      activeNode = '';
      expandedCatalog = false;
      chapterTabs.querySelectorAll('button').forEach(control => control.setAttribute('aria-pressed', String(control === event.currentTarget)));
      syncCatalog();
      renderFilteredRows(allRows);
      if (compactDirectory.matches) {
        directory.open = false;
        directory.querySelector('summary').focus({ preventScroll: true });
        alignCatalog(directory);
      } else if (byId('current-range').getBoundingClientRect().top < (siteHeader?.offsetHeight || 80)) {
        alignCatalog(byId('catalog'));
      }
    });
    const groups = new Map();
    for (const { key, title, group } of chapters.values()) {
      const name = group || '其他考点';
      if (!groups.has(name)) groups.set(name, []);
      const control = chapterControl(key, title);
      control.dataset.chapterKey = key;
      groups.get(name).push(control);
    }
    // Keep the textbook volumes ahead of the supplemental exercises.
    const ordered = [...groups].sort(([a], [b]) => Number(a === '专题练习') - Number(b === '专题练习'));
    const controls = [chapterControl('', '全部章节')];
    for (const [name, children] of ordered) {
      if (ordered.length === 1) {
        controls.push(...children);
        break;
      }
      const group = element('details', 'chapter-group');
      group.open = activeChapter ? (chapters.get(activeChapter)?.group || '其他考点') === name : controls.length === 1;
      group.append(element('summary', '', name), ...children);
      controls.push(group);
    }
    chapterTabs.replaceChildren(...(chapters.size ? controls : []));

    if (directory.open) revealCurrentChapter();
    syncCatalog();
    renderFilteredRows(allRows);
  }

  function renderFilteredRows(allRows) {
    const chapter = chapterTabs.querySelector('[aria-pressed="true"]')?.textContent || '全部章节';
    byId('current-range').textContent = subjectLabels[activeSubject] + ' · ' + chapter;
    document.querySelector('[data-open-quick-assessment]').dataset.subjectKey = activeSubject;
    const query = catalogSearch.value.trim().normalize('NFKC').toLowerCase();
    const rows = allRows.filter(row => (!activeChapter || row.chapter.key === activeChapter)
      && (!query || `${row.chapter.group} ${row.chapter.title} ${row.title}`.normalize('NFKC').toLowerCase().includes(query)));
    // Keep matching chapters discoverable even when a narrower range is selected.
    const visible = new Set(allRows.filter(row => !query ||
      [row.chapter.group, row.chapter.title, row.title].join(' ').normalize('NFKC').toLowerCase().includes(query)).map(row => String(row.chapter.key)));
    for (const control of chapterTabs.querySelectorAll('[data-chapter-key]')) {
      control.hidden = !!query && !visible.has(control.dataset.chapterKey) && control.getAttribute('aria-pressed') !== 'true';
    }
    for (const group of chapterTabs.querySelectorAll('details')) {
      if (query) {
        group.dataset.wasOpen ??= String(group.open);
        group.hidden = !group.querySelector('button:not([hidden])');
        group.open = !group.hidden;
      } else if (group.dataset.wasOpen !== undefined) {
        group.hidden = false;
        group.open = group.dataset.wasOpen === 'true' || !!group.querySelector('[aria-pressed="true"]');
        delete group.dataset.wasOpen;
      }
    }
    const ranked = [...rows].sort((a, b) => Number(b.id === activeNode) - Number(a.id === activeNode) || (b.sourceExamCount ?? b.frequency ?? 0) - (a.sourceExamCount ?? a.frequency ?? 0)
      || (b.questionCount ?? 0) - (a.questionCount ?? 0));
    const limited = rows.length > CATALOG_LIMIT && !expandedCatalog;
    // Expanding keeps the first results and their order. Additional points follow in textbook order.
    const initial = ranked.slice(0, CATALOG_LIMIT);
    const pinned = new Set(initial);
    const displayed = expandedCatalog ? initial.concat(rows.filter(row => !pinned.has(row))) : initial;
    const byFrequency = rows.some(row => row.sourceExamCount || row.frequency);
    const selection = byFrequency ? '高频考点' : '母题较多的考点';
    catalogStatus.textContent = limited ? `优先显示 ${CATALOG_LIMIT} 个${selection} · 共 ${rows.length} 个`
      : rows.length ? `共 ${rows.length} 个考点` : query ? '没有匹配的章节或考点。' : '当前学科暂无可展示的考点。';
    catalogExpand.hidden = rows.length <= CATALOG_LIMIT;
    catalogExpand.setAttribute('aria-expanded', String(expandedCatalog));
    catalogExpand.textContent = expandedCatalog ? `收起至 ${CATALOG_LIMIT} 个考点`
      : `展开全部 ${rows.length} 个考点`;
    if (rows.length) renderCatalogRows(displayed);
    else if (query) {
      const outside = activeChapter && visible.size;
      const restore = button(outside ? '在本学科全部章节中查找' : '返回当前目录', 'button button-secondary', () => {
        if (outside) { activeChapter = ''; activeNode = ''; }
        else catalogSearch.value = '';
        renderCatalog();
        catalogSearch.focus({ preventScroll: true });
      });
      restore.dataset.searchRecover = '';
      catalogContent.replaceChildren(element('p', 'catalog-empty', outside
        ? '当前章节没有匹配项，其他 ' + visible.size + ' 个章节有相关内容。'
        : '可以试试更短的关键词，或切换学科。'), restore);
    } else catalogContent.replaceChildren();
    renderBank(displayed);
  }

  function updateCatalogSearch(event) {
    if (event.isComposing || !catalog.has(activeSubject)) return;
    expandedCatalog = false;
    renderFilteredRows(catalog.get(activeSubject) || []);
  }
  catalogSearch.addEventListener('input', updateCatalogSearch);
  catalogSearch.addEventListener('compositionend', updateCatalogSearch);
  catalogExpand.addEventListener('click', () => {
    if (catalogExpand.hidden) return;
    const opened = [...catalogContent.querySelectorAll('.catalog-card')].map(card => card.open);
    expandedCatalog = !expandedCatalog;
    renderFilteredRows(catalog.get(activeSubject) || []);
    const cards = catalogContent.querySelectorAll('.catalog-card');
    for (let i = 0; i < Math.min(CATALOG_LIMIT, cards.length, opened.length); i++) cards[i].open = opened[i];
    if (!expandedCatalog) {
      catalogExpand.focus({ preventScroll: true });
      catalogExpand.scrollIntoView({ block: 'center', behavior: 'instant' });
      return;
    }
    const next = matchMedia('(max-width: 43rem)').matches
      ? cards[CATALOG_LIMIT]?.querySelector('summary')
      : catalogContent.querySelector('tbody')?.rows[CATALOG_LIMIT];
    if (next) {
      if (next.tagName === 'TR') next.tabIndex = -1;
      next.focus({ preventScroll: true });
      alignCatalog(next);
    }
  });

  function setCatalogLoading(content) {
    const skeleton = element('div', 'enrollment-skeleton');
    skeleton.setAttribute('aria-hidden', 'true');
    skeleton.append(...Array.from({ length: 3 }, () => element('span')));
    content.setAttribute('aria-busy', 'true');
    content.replaceChildren(skeleton);
  }

  async function loadCatalog() {
    const key = activeSubject;
    if (waitingSubject === key) return;
    waitingSubject = key;
    const sequence = ++catalogSequence;
    const isCurrent = () => sequence === catalogSequence && key === activeSubject && waitingSubject === key;
    const label = subjectLabels[key];
    byId('current-range').textContent = label + ' · 全部章节';
    document.querySelector('[data-open-quick-assessment]').dataset.subjectKey = key;
    byId('chapter-count').textContent = '';
    catalogExpand.hidden = true;
    catalogExpand.setAttribute('aria-expanded', 'false');
    catalogStatus.textContent = '正在加载' + label + '目录…';
    bankStatus.textContent = '正在加载题干预览…';
    for (const region of [chapterTabs, catalogContent, bankContent]) setCatalogLoading(region);
    const slow = setTimeout(() => {
      if (isCurrent()) catalogStatus.textContent = label + '目录仍在加载，可先切换学科。搜索词会保留。';
    }, 2600);
    try {
      // Ask only for the visible subject. A quick switch back reuses the same read.
      if (!pendingCatalog.has(key)) {
        const query = new URLSearchParams({ subdomain: track, subjectKey: key });
        const pending = request('catalog?' + query, { timeoutMs: 60_000 })
          .then(({ subjects: result }) => {
            if (!Array.isArray(result) || !result.some(item => item.subjectKey === key)) throw new Error();
            for (const item of result) {
              if (subjects.includes(item.subjectKey) && !catalog.has(item.subjectKey)) {
                catalog.set(item.subjectKey, collectChapters(item));
              }
            }
          }).finally(() => pendingCatalog.delete(key));
        pendingCatalog.set(key, pending);
      }
      await pendingCatalog.get(key);
      if (!isCurrent()) return;
      selectNode(activeNode);
      renderCatalog();
    } catch {
      if (!isCurrent()) return;
      waitingSubject = '';
      for (const region of [chapterTabs, catalogContent, bankContent]) region.removeAttribute('aria-busy');
      chapterTabs.replaceChildren();
      catalogStatus.textContent = label + '目录暂时无法加载。';
      bankStatus.textContent = '本学科目录恢复后会同步显示题干。';
      bankContent.replaceChildren();
      const retry = button('重试加载', 'button button-secondary', event => {
        if (!event.currentTarget.isConnected || activeSubject !== key || waitingSubject) return;
        event.currentTarget.disabled = true;
        void loadCatalog();
      });
      retry.dataset.catalogRetry = '';
      const note = catalogSearch.value ? '搜索词已保留。请检查网络后重试，或切换学科。' : '请检查网络后重试，或切换学科。';
      catalogContent.replaceChildren(element('p', 'catalog-empty', note), retry);
    } finally { clearTimeout(slow); }
  }

  function locateCatalog(subject, node) {
    if (subjects.includes(subject)) activeSubject = subject;
    if (!combinations[activeCombination][1].includes(activeSubject)) activeCombination = 'all';
    catalogSearch.value = '';
    activeNode = node || '';
    activeChapter = '';
    expandedCatalog = false;
    if (catalog.has(activeSubject)) selectNode(activeNode);
    renderCombinations();
    renderSubjectFilters();
    renderCatalog();
  }

  document.addEventListener('command:target', event => locateCatalog(event.detail.subject, event.detail.node));
  window.addEventListener('popstate', () => {
    const state = commands?.readState();
    if (!state) return;
    locateCatalog(state.sub, state.node);
    const target = commands.currentTarget();
    if (target) void commands.openDetail(target);
  });

  const uploadForm = byId('upload-form');
  const uploadStatus = byId('upload-status');
  const uploadSubject = byId('diagnosis-subject');
  const uploadFocus = byId('diagnosis-focus');
  const uploadProgress = byId('diagnosis-progress');
  const progressPhase = byId('diagnosis-phase');
  const progressElapsed = byId('diagnosis-elapsed');
  const uploadFailure = byId('upload-failure');
  const failureMessage = byId('upload-failure-message');
  const retryDiagnosis = byId('retry-diagnosis');
  const failureSample = byId('sample-after-failure');
  const failureSampleStatus = byId('failure-sample-status');
  const submit = byId('diagnose-submit');
  const selectedImages = byId('selected-images');
  const fileInputs = [byId('camera-input'), byId('gallery-input')];
  const images = [];
  const deviceFingerprint = deviceId();
  let busy = false;
  let samplePending = false;
  let attemptId;

  uploadSubject.add(new Option('自动识别', ''));
  subjects.forEach(key => uploadSubject.add(new Option(subjectLabels[key], key)));
  if (diagnosisView && subjects.includes(parameters.get('subject'))) uploadSubject.value = parameters.get('subject');
  uploadSubject.closest('label').hidden = false;
  uploadSubject.addEventListener('change', resetFailedAttempt);
  uploadFocus.addEventListener('input', resetFailedAttempt);

  function showUploadStatus(message = '') {
    uploadStatus.textContent = message;
  }

  function updateUploadForm() {
    submit.disabled = busy || samplePending || !images.length;
    retryDiagnosis.disabled = submit.disabled;
    submit.textContent = busy ? '正在识别试卷…' : '免费生成过关表';
    fileInputs.forEach(input => { input.disabled = busy; });
    uploadSubject.disabled = uploadFocus.disabled = busy;
    selectedImages.querySelectorAll('button').forEach(control => { control.disabled = busy; });
  }

  function startUploadProgress() {
    const startedAt = performance.now();
    uploadProgress.hidden = false;
    let lastPhase;
    let lastSecond;
    function tick() {
      const elapsed = (performance.now() - startedAt) / 1000;
      const seconds = Math.floor(elapsed);
      const phase = seconds >= 15 ? 3 : seconds >= 8 ? 2 : seconds >= 3 ? 1 : 0;
      if (phase !== lastPhase) progressPhase.textContent = uploadPhases[phase];
      if (seconds !== lastSecond) progressElapsed.textContent = `已耗时 ${seconds} 秒`;
      uploadProgress.style.setProperty('--recognition-progress', `${5 + 89 * (1 - Math.exp(-elapsed / 13))}%`);
      lastPhase = phase;
      lastSecond = seconds;
    }
    tick();
    const timer = setInterval(tick, 250);
    return () => {
      clearInterval(timer);
      uploadProgress.hidden = true;
    };
  }

  function resetFailedAttempt() {
    attemptId = undefined;
    uploadFailure.hidden = true;
    failureSampleStatus.textContent = '';
  }

  function showUploadFailure(error) {
    let message = '网络波动或识图超时，照片已保留，请重新识别。';
    if (['unreadable_image', 'invalid_image'].includes(error.code)) {
      message = '画面反光或模糊，暂时无法看清字迹。照片已保留，也可换一张清晰照片再试。';
    } else if (error.code === 'exam_scope_mismatch') {
      message = '请确认所选照片来自当前学段的同一科试卷，再重新识别。';
    } else if (error.code === 'english_written_only') {
      message = '照片已保留。请同时拍摄英语试卷中的阅读、语法、词汇或写作题，再重新识别。';
    } else if (error.code === 'invalid_focus_questions') {
      message = '优先题号可留空，也可用顿号分隔填写，例如第 8 题、第 15 题。照片已保留。';
    } else if (error.status === 413) {
      message = '照片文件过大。照片已保留，可以减少本次上传的张数后再试。';
    } else if (error.code === 'enrollment_busy' || error.status === 429 || (error.status === 503 && !error.code)) {
      message = '当前识别人数较多，照片已保留，请稍候重试。';
    }
    failureMessage.textContent = message;
    const quotaNote = byId('upload-failure-quota');
    quotaNote.textContent = error.quotaCharged === false ? '本次未扣减您的免费体验次数'
      : '照片已保留，重试同一份试卷不会重复扣减体验次数。';
    uploadFailure.hidden = false;
  }

  function renderSelectedImages() {
    selectedImages.replaceChildren(...images.map((entry, index) => {
      const card = element('div', 'image-preview');
      const preview = element('img');
      preview.src = entry.url;
      preview.alt = `试卷照片 ${index + 1}`;
      card.append(preview, button('移除', 'button button-small button-secondary', async () => {
        if (!await window.MrxuDialogs.ask({
          title: '移除第 ' + (index + 1) + ' 张试卷照片？', destructive: true, accept: '确认移除',
          detail: '这张照片将从本次诊断中移除，保留另外 ' + (images.length - 1) + ' 张。本机相册中的原图不受影响。'
        }) || !card.isConnected || images[index] !== entry) return;
        URL.revokeObjectURL(entry.url);
        images.splice(index, 1);
        resetFailedAttempt();
        renderSelectedImages();
        showUploadStatus();
      }));
      card.lastChild.setAttribute('aria-label', `移除试卷照片 ${index + 1}`);
      return card;
    }));
    updateUploadForm();
  }

  fileInputs.forEach(input => input.addEventListener('change', () => {
    const files = Array.from(input.files);
    input.value = '';
    if (!files.length || busy) return;
    const valid = files.filter(file => file.size > 0 && (file.type.startsWith('image/') ||
      (!file.type && /\.(jpe?g|png|webp|heic|heif)$/i.test(file.name))));
    if (images.length + valid.length > MAX_IMAGES) {
      showUploadStatus(`每次最多上传 ${MAX_IMAGES} 张照片，请减少所选张数。`);
      return;
    }
    valid.forEach(file => images.push({ file, url: URL.createObjectURL(file) }));
    if (valid.length) resetFailedAttempt();
    renderSelectedImages();
    showUploadStatus(valid.length !== files.length ? '请选择有效的试卷照片。' : `已选 ${images.length} 张照片。`);
  }));

  const lightLabels = { red: '亮红灯', yellow: '待巩固', green: '已掌握', gray: '未评估' };
  const lightOrder = Object.keys(lightLabels);
  const relatedTopicLabels = { linked_topic: '关联考点', shared_section: '同教材章节', source_parent: '同上位考点' };
  const results = byId('diagnosis-results');
  const resultNote = byId('result-note');
  const generateHandout = byId('generate-handout');
  const handoutDetails = byId('handout-details');
  const handoutStatus = byId('download-handout-status');
  const downloadHandout = byId('download-handout');
  const saveDiagnosis = byId('save-diagnosis');
  let printDetails = [];
  let lastReport = null;
  let sampleOrigin=null;
  const hideSample=()=>{
    if (!lastReport?.isSample) return;
    const saved=sampleOrigin;
    results.hidden=true;
    lastReport=null;
    sampleOrigin=null;
    if (saved?.opener?.isConnected) saved.opener.focus({preventScroll:true});
    requestAnimationFrame(()=>window.scrollTo({left:0,top:saved?.offset || 0,behavior:'instant'}));
  };
  // A cached document may predate either of the two return controls.
  const sampleCloseControls = ['close-sample', 'close-handout'].map(byId).filter(Boolean);
  for (const control of sampleCloseControls) control.addEventListener('click', hideSample);
  document.addEventListener('keydown',event=>{
    if (event.key==='Escape' && !event.defaultPrevented && !document.querySelector('dialog[open]') &&
      lastReport?.isSample && !results.hidden) hideSample();
  });

  let shareUrl = '';
  let currentHandout;

  function appendCopy(container, label, value) {
    if (!value) return;
    const paragraph = element('p', 'trial-text');
    paragraph.append(element('strong', '', label), `　${value}`);
    container.append(paragraph);
  }

  function appendTextbookReferences(container, references) {
    if (window.MingshiTextbookSource?.append) window.MingshiTextbookSource.append(container, references);
    else appendCopy(container, '教材页码', Array.isArray(references) ? references.join('；') : references);
  }

  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svgElements = new Set('svg g path rect circle ellipse line polyline polygon text tspan title desc defs marker linearGradient radialGradient stop clipPath'.split(' '));
  const svgAttributes = new Set(('viewBox width height x y x1 x2 y1 y2 cx cy r rx ry d points dx dy rotate transform ' +
    'fill stroke opacity fill-opacity stroke-opacity stroke-width stroke-dasharray stroke-dashoffset stroke-linecap stroke-linejoin ' +
    'text-anchor dominant-baseline font-family font-size font-weight font-style paint-order alignment-baseline ' +
    'offset stop-color stop-opacity gradientUnits gradientTransform markerWidth markerHeight markerUnits refX refY orient ' +
    'preserveAspectRatio vector-effect fill-rule clip-rule pathLength').split(' '));
  const localReferences = new Set(['fill', 'stroke', 'marker-start', 'marker-mid', 'marker-end', 'clip-path']);
  let diagramNumber = 0;

  function inlineDiagram(markup) {
    if (typeof markup !== 'string' || !markup.trim().startsWith('<svg')) return null;
    const parsed = new DOMParser().parseFromString(`<diagram xmlns="${svgNamespace}">${markup}</diagram>`, 'image/svg+xml');
    const source = parsed.documentElement.firstElementChild;
    if (source?.localName !== 'svg' || source.namespaceURI !== svgNamespace) return null;
    const prefix = `enrollment-diagram-${++diagramNumber}-`;
    const validId = /^[A-Za-z_][\w.-]*$/;

    // Rebuild the drawing without executable elements, styles or external references.
    function copy(source) {
      if (source.namespaceURI !== svgNamespace || !svgElements.has(source.localName)) return null;
      const svg = document.createElementNS(svgNamespace, source.localName);
      for (const { name, value } of source.attributes) {
        if (name === 'id' && validId.test(value)) svg.setAttribute(name, prefix + value);
        else if (localReferences.has(name) && /url\s*\(/i.test(value)) {
          const reference = value.match(/^url\(#([A-Za-z_][\w.-]*)\)$/);
          if (reference) svg.setAttribute(name, `url(#${prefix}${reference[1]})`);
        } else if (svgAttributes.has(name) && !/url\s*\(|\\/i.test(value)) svg.setAttribute(name, value);
      }
      for (const child of source.childNodes) {
        if (child.nodeType === Node.TEXT_NODE && ['text', 'tspan', 'title', 'desc'].includes(source.localName)) svg.append(child.textContent);
        else if (child.nodeType === Node.ELEMENT_NODE) {
          const safeChild = copy(child);
          if (safeChild) svg.append(safeChild);
        }
      }
      return svg;
    }

    const figure = element('figure', 'trial-diagram');
    const svg = copy(source);
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', source.querySelector('title')?.textContent || '试题图解');
    figure.append(svg);
    return figure;
  }

  function renderTrial(handout) {
    const output = byId('handout-content');
    const topics = array(handout?.topics);
    byId('print-handout').hidden = !topics.length;
    if (!topics.length) {
      output.replaceChildren(element('p', 'section-status', '本次暂无可生成的试用讲义。'));
      return;
    }
    output.replaceChildren(...topics.map(topic => {
      const article = element('article', 'trial-topic');
      article.append(element('h3', '', text(topic.title) || '红灯考点'));
      const references = array(topic.textbookReferences ?? topic.textbookPages);
      appendTextbookReferences(article, references);
      if (!references.length) article.append(element('p', 'section-status', '暂无可核对的教材页码'));
      for (const card of array(topic.knowledgeCards)) {
        const knowledge = element('section', 'trial-knowledge');
        if (card.title) knowledge.append(element('h4', '', card.title));
        appendCopy(knowledge, '知识总结', text(card.summary));
        appendCopy(knowledge, '答题模板', text(card.answerTemplate));
        appendTextbookReferences(knowledge, text(card.textbookReference));
        const diagram = inlineDiagram(card.diagramSvg);
        if (diagram) knowledge.append(diagram);
        article.append(knowledge);
      }

      array(topic.questions).forEach((exercise, index) => {
        const practice = element('section', 'trial-exercise');
        const question = questionData(exercise);
        practice.append(element('h4', '', question?.title || `同源母题 ${index + 1}`));
        const relatedLabel = relatedTopicLabels[exercise.matchBasis];
        if (relatedLabel && exercise.matchedNodeTitle) appendCopy(practice, relatedLabel, text(exercise.matchedNodeTitle));
        if (question?.stem) practice.append(element('p', 'trial-text', question.stem));
        const diagram = inlineDiagram(exercise.diagramSvg);
        if (diagram) practice.append(diagram);
        const solution = element('details', 'trial-solution');
        const explanation = exercise.explanation || {};
        const exact = explanation.format === 'four_plus_two';
        solution.append(element('summary', '', exact ? '点击查看 4+2 精细解析与图解' : '点击查看题库解析'));
        appendCopy(solution, '参考答案', text(exercise.answerText ?? exercise.answer));
        if (exact) {
          for (const step of [...array(explanation.sections), ...array(explanation.review)]) {
            appendCopy(solution, text(step.heading), text(step.body));
          }
        } else {
          appendCopy(solution, '题目解析', text(explanation.text));
        }
        const solutionDiagram = inlineDiagram(exercise.solutionDiagramSvg);
        if (solutionDiagram) solution.append(solutionDiagram);
        if (solution.childElementCount > 1) practice.append(solution);
        article.append(practice);
      });
      if (topic.missingQuestionCount > 0) {
        article.append(element('p', 'section-status', `本考点暂缺 ${topic.missingQuestionCount} 道可用同源母题。`));
      }
      return article;
    }));
  }

  function displayHandout(payload) {
    const docxUrl = text(payload.docxUrl);
    downloadHandout.hidden = !docxUrl.startsWith(API + '/');
    if (!downloadHandout.hidden) downloadHandout.href = docxUrl;
    handoutDetails.hidden = false;
    renderTrial(payload.trialHandout);
    generateHandout.hidden = true;
    handoutStatus.textContent = '';
  }

  function preloadHandout(state) {
    if (!state.pending) {
      state.pending = request('trial-handout', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ diagId: state.diagId }), timeoutMs: HANDOUT_TIMEOUT_MS
      }).then(payload => {
        if (currentHandout !== state) return;
        displayHandout(payload);
        renderMath(handoutDetails);
        if (state.requested) handoutDetails.open = true;
      }).catch(() => {
        state.pending = null;
        if (currentHandout === state && state.requested) {
          handoutStatus.textContent = '试用讲义暂时无法生成，四色过关表已保留，可点击重新生成。';
          generateHandout.textContent = '重新生成试用讲义';
          generateHandout.removeAttribute('aria-busy');
        }
      });
    }
    return state.pending;
  }

  generateHandout.addEventListener('click', () => {
    if (!currentHandout) return;
    currentHandout.requested = true;
    generateHandout.setAttribute('aria-busy', 'true');
    handoutStatus.textContent = '正在生成试用讲义…';
    void preloadHandout(currentHandout);
  });

  const gradingLabels = { correct: '正确', partial: '部分得分', incorrect: '失分', blank: '空白', unclear: '待复核' };
  const gradingMarkLabels = { red_cross: '红叉', blank: '空白', correction: '涂改', deduction: '扣分' };

  function appendRecognition(container, item) {
    appendCopy(container, '题干', text(item.stemText));
    appendCopy(container, '选项', array(item.options).map(text).filter(Boolean).join('\n'));
    appendCopy(container, '公式', array(item.formulas).map(text).filter(Boolean).join('\n'));
    appendCopy(container, '图中信息', array(item.diagramFeatures).map(feature => text(feature?.description ?? feature)).filter(Boolean).join('\n'));
    appendCopy(container, '手写作答', text(item.studentAnswer));
    appendCopy(container, '批改痕迹', array(item.gradingAnnotations).map(annotation => text(annotation?.description ?? annotation)).filter(Boolean).join('\n'));
    const earned = number(item.earnedScore);
    const possible = number(item.maxScore);
    const grade = [gradingLabels[item.gradingStatus], ...array(item.gradingMarks).map(mark => gradingMarkLabels[mark]),
      earned === null ? '' : `得分 ${earned} 分`, possible === null ? '' : `满分 ${possible} 分`].filter(Boolean).join('，');
    appendCopy(container, '批改结果', grade);
    appendCopy(container, '丢分原因', array(item.lossReasons).map(text).filter(Boolean).join('\n'));
  }

  function renderRecognizedPaper(items, focusItemIds) {
    const panel = byId('recognized-paper');
    const list = byId('recognized-items');
    const focused = new Set(array(focusItemIds));
    panel.hidden = !items.length;
    panel.open = false;
    list.replaceChildren(...items.map((item, index) => {
      const question = element('li');
      question.append(element('strong', '', `第 ${text(item.questionNumber) || index + 1} 题`));
      if (focused.has(item.itemId)) question.append(element('small', 'recognition-focus', '优先查看'));
      appendRecognition(question, item);
      const subquestions = array(item.subquestions);
      if (subquestions.length) {
        const parts = element('ul');
        for (const [partIndex, part] of subquestions.entries()) {
          const row = element('li');
          const label = text(part.questionNumber ?? part.number ?? part.label) || `(${partIndex + 1})`;
          row.append(element('strong', '', `小问 ${label}`));
          appendRecognition(row, part);
          parts.append(row);
        }
        question.append(parts);
      }
      return question;
    }));
  }

  async function renderDiagnosis(payload) {
    const summary = payload.fourColorSummary || {};
    const groups = Object.fromEntries(lightOrder.map(light => [light, array(summary[light])]));

    const gain = number(summary.estimatedRecoverableTotal ?? summary.estimatedRecoveredPoints);
    const metricCaptions = { red: gain === null ? '亮红灯' : `亮红灯，攻克预计追回 +${gain} 分`,
      yellow: '半生不熟', green: '已掌握，不用花钱重复补', gray: '未评估' };
    byId('diagnosis-summary').replaceChildren(...['green', 'yellow', 'red', 'gray'].map(light => {
      const metric = element('div', 'diagnosis-metric');
      metric.dataset.light = light;
      metric.append(element('span', 'light-dot'), element('strong', 'metric-number', `${groups[light].length} 个`),
        element('span', 'metric-caption', metricCaptions[light]));
      return metric;
    }));

    const list = element('ul', 'diagnosis-list');
    for (const light of lightOrder) {
      for (const topic of groups[light]) {
        const item = element('li', 'diagnosis-item');
        item.dataset.light = light;
        const title = element('h3');
        title.append(element('span', 'light-dot'), ` ${text(topic.title) || '考点待确认'} `,
          element('small', '', lightLabels[light]));
        item.append(title);
        appendCopy(item, '丢分原因', array(topic.lossReasons ?? topic.lossReason).join('；'));
        const references = array(topic.textbookReferences ?? topic.textbookPages);
        appendTextbookReferences(item, references);
        if (!references.length && light === 'red') item.append(element('p', 'section-status', '暂无可核对的教材页码'));
        if (topic.guidance) item.append(element('p', '', topic.guidance));
        list.append(item);
      }
    }
    const diagnosisContent = byId('diagnosis-content');
    diagnosisContent.replaceChildren(list.children.length ? list : element('p', 'section-status', '本次未匹配到具体考点。'));
    if (payload.trial && trialAccess) diagnosisContent.insertAdjacentHTML('afterbegin', trialAccess.badge(true));
    const subject = subjectLabels[payload.subjectKey];
    resultNote.textContent = [payload.shared ? '这是分享的四色考点诊断，链接七天有效。' : payload.sample ? '当前为样卷示例。' : '',
      subject ? `${payload.correctedSubject ? '已按卷面将学科调整为' : '识别学科：'}${subject}。` : '',
      gain !== null ? summary.estimateNote : ''].filter(Boolean).join(' ');
    renderRecommendations(payload.recommendations);
    renderRecognizedPaper(payload.sample || payload.shared ? [] : array(payload.recognizedItems ?? payload.items), payload.focusItemIds);
    const diagId = text(payload.diagId);
    const copy = byId('copy-diagnosis');
    copy.hidden = !commands || !(diagId || payload.sample || payload.shared);
    copy.onclick = async () => {
      copy.disabled = true;
      try {
        let href;
        if (diagId) {
          ({ url: href } = await request('share', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ diagId }) }));
        } else {
          const origin = ['localhost', '127.0.0.1'].includes(hostname) ? location.origin : `https://${HOST}`;
          const target = new URL('/exam-photo-diagnosis', origin);
          target.searchParams.set('track', track);
          if (payload.sample) target.searchParams.set('sample', payload.subjectKey || activeSubject);
          else target.searchParams.set('report', parameters.get('report'));
          href = target.href;
        }
        await commands.copyLink(href);
      } catch (error) { commands.toast(error.message || '分享链接暂时无法生成。'); }
      finally { copy.disabled = false; }
    };
    byId('trial-handout').hidden = Boolean(payload.shared);
    currentHandout = diagId && !payload.trialHandout ? { diagId } : undefined;
    const nextHandout = currentHandout;
    generateHandout.hidden = !nextHandout;
    generateHandout.removeAttribute('aria-busy');
    generateHandout.textContent = '生成试用讲义';
    downloadHandout.hidden = true;
    byId('print-handout').hidden = true;
    handoutDetails.hidden = true;
    handoutStatus.textContent = '';
    byId('handout-content').replaceChildren();
    if (payload.trialHandout) displayHandout(payload);
    if (/^diag_[a-f0-9]{32}$/.test(diagId)) shareCookie(DIAGNOSIS_COOKIE, diagId, 7 * 86400);
    registrationLink.href = mainLink.href = registerUrl(diagId);
    byId('conversion-title').nextElementSibling.textContent = diagId ? '注册后可保留本次诊断与试用讲义，并浏览全科目录和题干。'
      : '注册后可浏览全科目录和题干，并体验更多学习工具。';
    lastReport = { groups, gain, isSample: Boolean(payload.sample) };

    results.hidden = false;
    if (uploadDialog.open) {
      const closed = new Promise(resolve => uploadDialog.addEventListener('close', resolve, { once: true }));
      if (window.WYJMotion) window.WYJMotion.closeDrawer(uploadDialog);
      else uploadDialog.close();
      await closed;
    }
    renderMath(results);
    byId('result-title').focus({ preventScroll: true });
    for (const control of sampleCloseControls) control.hidden = !payload.sample;
    const align=()=>{
      const cover=Math.max(0,...[siteHeader,document.querySelector('.diagnosis-return')].filter(el=>el && !el.hidden)
        .map(el=>el.getBoundingClientRect().height));
      results.style.scrollMarginTop=(cover+18)+'px';
      results.scrollIntoView({block:'start',behavior:'instant'});
    };
    align();
    requestAnimationFrame(align);
    if (nextHandout && currentHandout === nextHandout) void preloadHandout(nextHandout);
  }

  function renderRecommendations(value) {
    const output = byId('result-recommendations');
    output.replaceChildren();
    if (!array(value).length) return;
    const section = element('section', 'recommendations');
    section.append(element('h3', '', '拔高冲刺推荐'));
    const list = element('ul');
    for (const recommendation of value) {
      const item = element('li');
      item.append(element('strong', '', recommendation.title), previewButton(questionData(recommendation), recommendation.title));
      list.append(item);
    }
    section.append(list);
    output.append(section);
  }

  function loadImage(src) {
    return new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = src;
    });
  }

  function wrapCanvasText(context, value, width) {
    const lines = [];
    for (const paragraph of text(value).split('\n')) {
      let line = '';
      for (const glyph of paragraph) {
        if (line && context.measureText(line + glyph).width > width) {
          lines.push(line);
          line = '';
        }
        line += glyph;
      }
      if (line) lines.push(line);
    }
    return lines;
  }

  async function createSharePng(report) {
    const qr = await loadImage(`/public/assets/enrollment-qrs/${track}.png`);
    const canvas = element('canvas');
    const context = canvas.getContext('2d');
    if (!context) throw new Error('canvas unavailable');
    const width = 1080;
    const inset = 52;
    const contentWidth = width - inset * 2;
    const colors = { red: '#a12d39', yellow: '#895905', green: '#17684b', gray: '#53637a' };
    const font = (size, weight = 500) => `${weight} ${size}px "PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif`;
    const sections = report.groups.red.map(item => {
      context.font = font(35, 750);
      const title = wrapCanvasText(context, item.title, contentWidth - 80);
      context.font = font(28);
      const reason = array(item.lossReasons ?? item.lossReason).join('；');
      const pages = array(item.textbookReferences ?? item.textbookPages).join('；');
      const lines = wrapCanvasText(context, [reason, pages].filter(Boolean).join('\n'), contentWidth - 80);
      return { title, lines, height: 50 + title.length * 49 + lines.length * 43 };
    });
    const redHeight = sections.reduce((total, section) => total + section.height + 14, 0);
    const qrTop = 411 + (sections.length ? redHeight : 65);
    const height = qrTop + 285;
    const scale = Math.min(1, 12000 / height);
    canvas.width = Math.ceil(width * scale);
    canvas.height = Math.ceil(height * scale);
    context.scale(scale, scale);
    context.textBaseline = 'top';
    function drawText(value, x, y, size, ink, weight) {
      context.font = font(size, weight);
      context.fillStyle = ink;
      context.fillText(value, x, y);
    }
    function block(x, y, w, h, background) {
      context.fillStyle = background;
      context.fillRect(x, y, w, h);
    }
    block(0, 0, width, height, '#f8fafc');
    drawText(`考点消灯 · ${subdomain}`, inset, 49, 29, '#194ab6', 750);
    drawText('四色考点掌握情况过关表', inset, 97, 47, '#0f172a', 750);
    const caption = [report.isSample ? '样卷示例' : '', report.gain === null ? '' : `红灯预计可追回 +${report.gain} 分`].filter(Boolean).join(' · ');
    if (caption) drawText(caption, inset, 173, 30, '#53637a');
    ['green', 'yellow', 'red', 'gray'].forEach((light, index) => {
      const tileWidth = (contentWidth - 42) / 4;
      const x = inset + index * (tileWidth + 14);
      block(x, 220, tileWidth, 101, '#fff');
      block(x + 17, 243, 10, 10, colors[light]);
      drawText(lightLabels[light], x + 39, 236, 27, colors[light], 700);
      drawText(`${report.groups[light].length} 个`, x + 20, 273, 32, '#0f172a', 750);
    });
    drawText('优先复习的红灯考点', inset, 358, 35, '#0f172a', 750);
    if (!sections.length) drawText('本次没有亮红灯的考点。', inset, 416, 28, '#53637a');
    let top = 411;
    for (const section of sections) {
      block(inset, top, contentWidth, section.height, '#fff');
      block(inset, top + 18, 4, section.height - 36, colors.red);
      for (const [index, line] of section.title.entries()) drawText(line, inset + 30, top + 22 + index * 49, 35, '#0f172a', 750);
      for (const [index, line] of section.lines.entries()) drawText(line, inset + 30, top + 22 + section.title.length * 49 + index * 43, 28, '#53637a');
      top += section.height + 14;
    }
    block(inset, qrTop, contentWidth, 232, '#fff');
    drawText('扫码免费测薄弱点', inset + 28, qrTop + 58, 39, '#0f172a', 750);
    drawText(subdomain, inset + 28, qrTop + 122, 30, '#53637a');
    context.imageSmoothingEnabled = false;
    context.drawImage(qr, width - inset - 211, qrTop + 13, 205, 205);
    const png = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!png) throw new Error('share image unavailable');
    return png;
  }

  saveDiagnosis.addEventListener('click', async () => {
    if (!lastReport) return;
    saveDiagnosis.disabled = true;
    saveDiagnosis.textContent = '正在生成长图…';
    try {
      const png = await createSharePng(lastReport);
      if (shareUrl) URL.revokeObjectURL(shareUrl);
      shareUrl = URL.createObjectURL(png);
      byId('share-image').src = shareUrl;
      byId('share-download').href = shareUrl;
      shareDialog.showModal();
    } catch {
      resultNote.textContent = '长图生成失败，请稍后再试。';
    } finally {
      saveDiagnosis.disabled = false;
      saveDiagnosis.textContent = '保存高清诊断长图';
    }
  });

  const sampleAction = byId('try-sample');
  const sampleStatus = byId('sample-status');
  async function loadSample(status, subjectKey) {
    if (busy || samplePending) return;
    sampleOrigin={opener:status===sampleStatus?sampleAction:failureSample,offset:window.scrollY};
    handoutDetails.open=true;
    samplePending = true;
    sampleAction.disabled = failureSample.disabled = true;
    updateUploadForm();
    status.textContent = '正在加载样卷诊断与讲义…';
    try {
      const payload = await request(`sample?${new URLSearchParams({ subdomain: track, subjectKey })}`,
        { timeoutMs: HANDOUT_TIMEOUT_MS });
      await renderDiagnosis(payload);
      status.textContent = '';
    } catch (error) {
      const exhausted = trialAccess?.openForError(error, { trackBand: track });
      status.textContent = exhausted ? error.message : '暂时无法加载样卷，可以拍照体验或稍后再试。';
    } finally {
      samplePending = false;
      sampleAction.disabled = failureSample.disabled = false;
      updateUploadForm();
    }
  }
  sampleAction.addEventListener('click', () => { void loadSample(sampleStatus, activeSubject); });
  failureSample.addEventListener('click', () => { void loadSample(failureSampleStatus, uploadSubject.value || activeSubject); });

  window.addEventListener('beforeprint', () => {
    for (const details of byId('trial-handout').querySelectorAll('details:not([open])')) {
      printDetails.push(details);
      details.open = true;
    }
  });
  window.addEventListener('afterprint', () => {
    for (const details of printDetails) details.open = false;
    printDetails = [];
  });
  byId('print-handout').addEventListener('click', () => window.print());

  async function analyzePaper() {
    if (busy || samplePending || !images.length) return;
    busy = true;
    uploadFailure.hidden = true;
    failureSampleStatus.textContent = '';
    updateUploadForm();
    showUploadStatus();
    const stopProgress = startUploadProgress();
    let failed = false;
    try {
      const { prepareUploadPhoto } = await import('/public/shared/photo-upload.mjs?v=sha256-ea152690d8fe26a7ddad');
      // Decode one full-resolution photo at a time. Keep the exact bytes for retry.
      for (const entry of images) entry.prepared ||= (await prepareUploadPhoto(entry.file)).upload;
      const form = new FormData();
      form.set('subdomain', track);
      form.set('deviceFingerprint', deviceFingerprint);
      attemptId ||= crypto.randomUUID();
      form.set('requestId', attemptId);
      if (uploadSubject.value) form.set('subjectKey', uploadSubject.value);
      if (uploadFocus.value.trim()) form.set('focusQuestions', uploadFocus.value.trim());
      images.forEach(entry => form.append('images', entry.prepared));
      const payload = await request('diagnose', { method: 'POST', body: form, timeoutMs: RECOGNITION_TIMEOUT_MS });
      await renderDiagnosis(payload);
      for (const { url } of images) URL.revokeObjectURL(url);
      images.length = 0;
      uploadFocus.value = '';
      resetFailedAttempt();
      renderSelectedImages();
      showUploadStatus();
    } catch (error) {
      if (trialAccess?.openForError(error, { trackBand: track })) {
        showUploadStatus(error.message);
      } else if (error.code === 'daily_limit_reached') {
        showUploadStatus('今天的试卷识别次数已达上限，请明天再试。');
      } else {
        showUploadStatus();
        showUploadFailure(error);
        failed = true;
      }
    } finally {
      busy = false;
      stopProgress();
      updateUploadForm();
      if (failed && uploadDialog.open && !retryDiagnosis.disabled) retryDiagnosis.focus({ preventScroll: false });
    }
  }
  uploadForm.addEventListener('submit', event => {
    event.preventDefault();
    void analyzePaper();
  });
  retryDiagnosis.addEventListener('click', () => { void analyzePaper(); });

  if (!diagnosisView) {
    renderCombinations();
    renderSubjectFilters();
    void loadCatalog();
    const target = commands?.currentTarget();
    if (target) void commands.openDetail(target);
  }
  const report = parameters.get('report');
  const sample = parameters.get('sample');
  const linkedReport = report ? `share?${new URLSearchParams({ report, track })}`
    : subjects.includes(sample) ? `sample?${new URLSearchParams({ subdomain: track, subjectKey: sample })}` : '';
  if (!linkedReport && (parameters.has('report') || parameters.has('sample'))) sampleStatus.textContent = '诊断分享链接无效或已过期。';
  if (linkedReport) void request(linkedReport).then(renderDiagnosis).catch(error => {
    trialAccess?.openForError(error, { trackBand: track });
    sampleStatus.textContent = error.message || '诊断链接暂时无法打开。';
  });
})();
