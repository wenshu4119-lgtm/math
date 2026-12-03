(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const nodeActions = () => window.MingshiV2Components?.NodeActions;
  const deepTutor = () => window.MingshiV2Modules?.ModuleDeepTutor;
  const escape = value => api().escapeHtml(value);
  const count = value => Number(value || 0).toLocaleString('zh-CN');
  const categories = ['核心概念', '二级结论', '答题模板', '易错雷区', '图解模型'];
  const handbookCategories = ['二级结论', '答题模板'];
  const stageNames = { senior: '高中', junior: '初中' };
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svgTags = new Set('svg title desc g defs marker clipPath linearGradient radialGradient stop path line polyline polygon rect circle ellipse text tspan'.split(' '));
  const svgAttributes = new Set('viewBox preserveAspectRatio role aria-label aria-hidden x y x1 x2 y1 y2 cx cy r rx ry d points width height class id transform fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity font-family font-size font-weight dominant-baseline text-anchor dx dy opacity marker-start marker-mid marker-end markerWidth markerHeight markerUnits refX refY orient clip-path clip-rule offset stop-color stop-opacity gradientUnits gradientTransform'.split(' '));

  const filters = { stage: 'senior', subject: '', bookId: '', chapterId: '', nodeId: '', category: '', q: '', state: '', mode: 'chapter' };
  let mounted;
  let resumeCard = '';

  function request(path, params = {}, options) {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
    return api().requestJson(`/api/v1/knowledge/${path}${query.size ? `?${query}` : ''}`, options);
  }

  function active(view) {
    return mounted === view && view.host.isConnected;
  }

  function button(label, action, options = {}) {
    const { primary, disabled, pressed, value } = options;
    return `<button type="button" class="kb-button${primary ? ' kb-primary' : ''}" data-kb-action="${action}"${value != null ? ` data-kb-value="${escape(value)}"` : ''}${disabled ? ' disabled' : ''}${pressed != null ? ` aria-pressed="${pressed}"` : ''}>${escape(label)}</button>`;
  }

  function select(label, name, options, disabled = false) {
    const items = options.map(([value, title]) => `<option value="${escape(value)}"${filters[name] === value ? ' selected' : ''}>${escape(title)}</option>`);
    return `<label class="kb-field"><span>${label}</span><select data-kb-filter="${name}"${disabled ? ' disabled' : ''}>${items.join('')}</select></label>`;
  }

  function scope(view) {
    const stages = view.catalog?.stages || [];
    const stage = stages.find(row => row.key === filters.stage);
    const subjects = stage?.subjects || [];
    const subject = subjects.find(row => row.key === filters.subject);
    const books = subject?.books || [];
    const book = books.find(row => row.id === filters.bookId);
    const chapters = book?.chapters || [...new Map(books.flatMap(row => row.chapters || []).map(row => [row.id, row])).values()];
    return { stages, subjects, subject, books, book, chapters };
  }

  function syncFilters() {
    if (location.pathname !== '/knowledge') return;
    const links = window.CommandPalette;
    const band = filters.stage === 'senior' && links?.readState().band === 'art' ? 'art' : filters.stage;
    links?.writeState({ band, sub: filters.subject, node: filters.nodeId || filters.chapterId });
  }

  function applyLinkedScope(view, { band, subject, node }) {
    Object.assign(filters, { stage: band === 'art' ? 'senior' : band || filters.stage, subject: subject || filters.subject,
      bookId: '', chapterId: '', nodeId: node || '', q: '', category: '', state: '', mode: 'chapter' });
    view.search.value = '';
    syncFilters();
    renderFilters(view);
    renderTree(view);
    renderExport(view);
    renderMetrics(view);
    void loadList(view);
  }

  function metric(value, label, hint) {
    return `<div class="kb-metric"><dt>${label}</dt><dd>${value}</dd><small>${hint}</small></div>`;
  }

  function renderMetrics(view) {
    const catalog = view.catalog;
    const { subject } = scope(view);
    const covered = subject || (filters.stage ? catalog?.stages?.find(stage => stage.key === filters.stage) : catalog);
    const chapterTotal = covered?.totalChapters;
    const chapters = chapterTotal == null ? '—' : `${count(covered.coveredChapters)} <span>/ ${count(chapterTotal)}</span>`;
    view.metrics.innerHTML = [
      metric(catalog ? count(catalog.totalCards) : '—', '全库知识卡', '高中九科 · 初中五科'),
      metric(chapters, '已覆盖章节', subject ? escape(subject.title) : escape(stageNames[filters.stage] || '全部学段')),
      metric(view.canSaveState && catalog ? count(catalog.masteredCount) : '—', '已掌握知识卡', view.canSaveState ? '我的学习进度' : '个人账号可同步进度'),
      metric(covered?.relatedQuestionCount == null ? '—' : count(covered.relatedQuestionCount), '关联母题', subject ? escape(subject.title) : escape(stageNames[filters.stage] || '全部学段'))
    ].join('');
  }

  function renderFilters(view) {
    const { stages, subjects, books, chapters } = scope(view);
    const selected = view.facetControls.querySelector('select:focus')?.dataset.kbFilter;
    const makeOptions = (rows, id, all) => [['', all], ...rows.map(row => [row[id], row.title])];
    const categoryOptions = filters.mode === 'handbook' ? handbookCategories : categories;
    view.facetControls.innerHTML = [
      select('学段', 'stage', makeOptions(stages.length ? stages : Object.entries(stageNames).map(([key, title]) => ({ key, title })), 'key', '全部学段')),
      select('学科', 'subject', makeOptions(subjects, 'key', '全部学科'), !subjects.length),
      select('教材分册', 'bookId', makeOptions(books, 'id', '全部分册'), !books.length),
      select('章节专题', 'chapterId', makeOptions(chapters, 'id', '全部章节'), !chapters.length)
    ].join('');
    if (selected) view.facetControls.querySelector(`[data-kb-filter="${CSS.escape(selected)}"]`)?.focus({ preventScroll: true });

    const barFocus = view.viewControls.contains(document.activeElement) ? document.activeElement : null;
    const controlName = barFocus?.dataset.kbFilter;
    const mode = barFocus?.dataset.kbValue;
    view.viewControls.innerHTML = `<div class="kb-mode" role="group" aria-label="浏览视图" data-wyj-pill>
      ${button('章节知识图谱', 'mode', { value: 'chapter', pressed: filters.mode === 'chapter' })}
      ${button('模板与结论速查', 'mode', { value: 'handbook', pressed: filters.mode === 'handbook' })}
    </div><div class="kb-options">
      ${select('卡片分类', 'category', [['', filters.mode === 'handbook' ? '模板及结论' : '全部分类'], ...categoryOptions.map(item => [item, item])])}
      ${view.canSaveState ? select('学习标记', 'state', [['', '全部卡片'], ['mastered', '已掌握'], ['review', '重点复习']]) : ''}
    </div>`;
    if (controlName) view.viewControls.querySelector(`[data-kb-filter="${CSS.escape(controlName)}"]`)?.focus({ preventScroll: true });
    else if (mode) view.viewControls.querySelector(`[data-kb-value="${CSS.escape(mode)}"]`)?.focus({ preventScroll: true });
  }

  function treeRow(name, amount, action, value, current, bookId = '') {
    return `<li><button type="button" class="kb-tree-row" data-kb-action="${action}" data-kb-value="${escape(value)}" data-kb-book="${escape(bookId)}"${current ? ' aria-current="true"' : ''}>
      <span>${escape(name)}</span><small>${count(amount)}</small></button></li>`;
  }

  function renderTree(view) {
    const { subject, subjects, books, stages } = scope(view);
    const focused = view.tree.contains(document.activeElement) ? document.activeElement : null;
    let rows = '';
    if (subject) {
      rows = `<ul>${treeRow('全部章节', subject.cardCount, 'tree-all', '', !filters.chapterId && !filters.bookId)}</ul>` + books.map(book => {
        const chapters = book.chapters || [];
        const selected = chapter => chapter.id === filters.chapterId || (filters.nodeId && (filters.nodeId === chapter.id || filters.nodeId.startsWith(`${chapter.id}_`)));
        const open = filters.bookId === book.id || chapters.some(selected) || books.length === 1;
        return `<details${open ? ' open' : ''}><summary><span>${escape(book.title)}</span><small>${count(book.cardCount)}</small></summary><ul>
          ${treeRow('全册', book.cardCount, 'tree-book', book.id, filters.bookId === book.id && !filters.chapterId)}
          ${chapters.map((chapter, index) => {
            const group = chapter.chapterGroup;
            const heading = group && group !== chapters[index - 1]?.chapterGroup ? `<li class="kb-tree-group">${escape(group)}</li>` : '';
            return heading + treeRow(chapter.title, chapter.cardCount, 'tree-chapter', chapter.id, selected(chapter) && (!filters.bookId || filters.bookId === book.id), book.id);
          }).join('')}
        </ul></details>`;
      }).join('');
    } else if (subjects.length) {
      rows = `<ul>${subjects.map(row => treeRow(row.title, row.cardCount, 'tree-subject', row.key, false)).join('')}</ul>`;
    } else if (stages.length) {
      rows = `<ul>${stages.map(row => treeRow(row.title, row.cardCount, 'tree-stage', row.key, false)).join('')}</ul>`;
    }
    view.tree.innerHTML = `<h2>教材目录</h2>${rows || '<p class="kb-muted">正在读取目录…</p>'}`;
    if (focused?.dataset.kbAction) {
      const { kbAction, kbValue, kbBook } = focused.dataset;
      view.tree.querySelector(`[data-kb-action="${CSS.escape(kbAction)}"][data-kb-value="${CSS.escape(kbValue)}"][data-kb-book="${CSS.escape(kbBook)}"]`)?.focus({ preventScroll: true });
    }
  }

  function renderExport(view) {
    const { subject, book, chapters } = scope(view);
    const chapter = chapters.find(row => row.id === filters.chapterId);
    const label = chapter ? '导出本章讲义 (.docx)' : book ? '导出分册讲义 (.docx)' : '导出学科讲义 (.docx)';
    view.exportHost.innerHTML = subject ? button(label, 'export') : '';
  }

  function cardBadge(category, state) {
    return `<span class="kb-tag" data-kb-category="${escape(category)}">${escape(category)}</span>
      ${state?.mastered ? '<span class="kb-progress-tag">已掌握</span>' : ''}
      ${state?.review ? '<span class="kb-progress-tag kb-review-tag">重点复习</span>' : ''}`;
  }

  function askButton(card) {
    return deepTutor()?.isStudent() && (card.nodeId || card.chapterId)
      ? button('🤖 问 DeepTutor 深度解答', 'ask-deeptutor', { value: card.kbId }) : '';
  }

  function cardItem(card, content) {
    const ask = askButton(card);
    const role = app().getSession()?.role;
    const actions = ['details'];
    if (['student', 'admin'].includes(role)) {
      actions.push('practice');
      if (card.nodeId) actions.push('add', 'view-handout');
    }
    if (['student', 'admin', 'teacher'].includes(role)) actions.push('handout');
    return `<li class="${ask ? 'kb-card-with-actions' : ''}" data-kb-card>${content}
      ${ask ? `<div class="kb-card-actions">${ask}</div>` : ''}${nodeActions()?.markup(actions) || ''}</li>`;
  }

  function cardTrigger(card) {
    const action = nodeActions() ? 'data-kb-node-menu' : 'data-kb-action="detail"';
    return `${action} data-kb-value="${escape(card.kbId)}"`;
  }

  function bindCardMenus(view) {
    const menus = nodeActions();
    if (!menus) return;
    const byId = new Map(view.cards.map(card => [card.kbId, card]));
    view.results.querySelectorAll('[data-kb-card]').forEach(item => {
      const trigger = item.querySelector('[data-kb-node-menu]');
      const card = byId.get(trigger?.dataset.kbValue);
      if (card) menus.bind(trigger, item.querySelector('[data-node-menu]'), action => runCardAction(view, card, action, trigger));
    });
  }

  function runCardAction(view, card, action, trigger) {
    if (action === 'details') return void openDetail(view, card.kbId, trigger);
    const session = app().getSession();
    if (!session) return app().openLogin();
    const current = window.MingshiV2Store?.getState();
    const art = card.stage === 'senior' && (session.gradeBand === 'art' || current?.stage === 'art_culture');
    const stage = art ? 'art_culture' : card.stage;
    const node = { nodeId: card.nodeId, subjectKey: card.subjectKey, title: card.title };
    const lights = window.MingshiV2Modules?.Module1Lights;
    if (!lights?.allowsNodeAction(node, stage)) return;
    if (action === 'handout') return void exportManual(trigger, { stage: card.stage, subject: card.subjectKey,
      bookId: card.bookId, chapterId: card.chapterId });
    if (!api().hasPremiumAccess(session)) return app().openMembership({ feature: '解锁考点练习与讲义' });
    if (action === 'practice') {
      return window.MingshiV2Modules.ModuleQbank?.openScope({ stage, subjectKey: card.subjectKey,
        ...(card.nodeId ? { nodeId: card.nodeId } : { chapterId: card.chapterId }), motherOnly: true });
    }
    if (card.nodeId && current) lights.runNodeAction(action, { node, state: { ...current, stage } });
  }

  function askAboutCard(card, dialog) {
    const tutor = deepTutor();
    const nodeId = card?.nodeId || card?.chapterId;
    if (!nodeId || !tutor?.isStudent()) return;
    const questionText = [
      `请讲解「${card.title}」的考查重点与解题方法。`,
      card.textbookRef && `教材定位 ${card.textbookRef}`,
      card.plainDefinition && `知识卡 ${card.plainDefinition}`,
      card.formulaOrTemplate && `公式或模板 ${card.formulaOrTemplate}`
    ].filter(Boolean).join('\n\n');
    closeDrawer(dialog);
    tutor.open({ stage: card.stage, subjectKey: card.subjectKey, nodeId, nodeTitle: card.title, questionText });
  }

  function chapterCards(cards) {
    const groups = new Map();
    for (const card of cards) {
      const key = [card.stage, card.subjectKey, card.bookId, card.chapterId].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(card);
    }
    return [...groups.values()].map(rows => {
      const { chapterTitle, bookTitle } = rows[0];
      return `<section class="kb-chapter"><header><h3>${escape(chapterTitle)}</h3><p>${escape(bookTitle)}</p></header>
        <ul class="kb-card-grid" data-wyj-reveal>${rows.map(card => cardItem(card, `<button type="button" class="kb-card" ${cardTrigger(card)}>
          <span class="kb-card-tags">${cardBadge(card.category, card.state)}</span><strong>${escape(card.title)}</strong>${sourceBadge(card.textbookRef)}
          <span class="kb-card-definition">${escape(card.plainDefinition)}</span></button>`)).join('')}</ul></section>`;
    }).join('');
  }

  function handbookCards(cards) {
    return `<ul class="kb-handbook-list" data-wyj-reveal>${cards.map(card => cardItem(card, `<button type="button" class="kb-handbook-card wyj-card" ${cardTrigger(card)}>
      <span><span class="kb-card-tags">${cardBadge(card.category, card.state)}</span><strong>${escape(card.title)}</strong>${sourceBadge(card.textbookRef)}<small>${escape(card.chapterTitle)}</small></span>
      <span class="kb-handbook-text">${escape(card.formulaOrTemplate || card.plainDefinition)}</span></button>`)).join('')}</ul>`;
  }

  function renderResults(view, { append = false } = {}) {
    const { countHost, results, pager } = view;
    if (!view.pending || !append) nodeActions()?.closeWithin(results);
    results.setAttribute('aria-busy', String(view.pending));
    if (view.error) {
      countHost.textContent = '';
      results.innerHTML = `<div class="kb-empty" role="alert"><p>${escape(view.error)}</p>${button('重新加载', 'reload')}</div>`;
      pager.replaceChildren();
      return;
    }
    countHost.textContent = view.pending ? '正在检索…' : `共 ${count(view.total)} 张知识卡`;
    if (view.pending && !append) {
      results.innerHTML = '<div class="kb-empty">正在查找知识卡…</div>';
      pager.replaceChildren();
      return;
    }
    if (!view.cards.length) {
      results.innerHTML = `<div class="kb-empty"><p>${filters.q ? '当前目录与筛选条件下没有匹配结果。' : '当前目录与筛选条件下暂无知识卡。'}</p>
        ${button('清除筛选', 'clear')}</div>`;
      pager.replaceChildren();
      return;
    }
    if (!view.pending) {
      results.innerHTML = filters.mode === 'handbook' ? handbookCards(view.cards) : chapterCards(view.cards);
      bindCardMenus(view);
      app().renderMath?.(results);
    }
    pager.innerHTML = view.cards.length < view.total ? button('加载更多知识卡', 'more', { disabled: view.pending }) : '';
  }

  async function loadList(view, append = false) {
    clearTimeout(view.searchTimer);
    const next = ++view.listSequence;
    const params = { stage: filters.stage, subject: filters.subject, bookId: filters.bookId, chapterId: filters.chapterId, nodeId: filters.nodeId,
      category: filters.category || (filters.mode === 'handbook' ? handbookCategories.join(',') : ''), q: filters.q.trim(), state: filters.state,
      offset: append ? view.cards.length : 0, limit: filters.mode === 'handbook' ? 100 : 24 };
    const key = JSON.stringify(params);
    const cached = view.cache.get(key);
    view.error = '';
    view.pending = !cached;
    if (!cached) renderResults(view, { append });
    try {
      const data = cached || await request('list', params);
      if (!active(view) || next !== view.listSequence) return;
      view.cards = append ? [...view.cards, ...(data.cards || [])] : data.cards || [];
      view.total = Number(data.total || 0);
      if (!cached) {
        if (view.cache.size >= 32) view.cache.delete(view.cache.keys().next().value);
        view.cache.set(key, data);
      }
    } catch (err) {
      if (!active(view) || next !== view.listSequence) return;
      view.error = err.message || '知识卡暂时无法读取。';
    } finally {
      if (active(view) && next === view.listSequence) {
        view.pending = false;
        renderResults(view);
      }
    }
  }

  async function loadCatalog(view) {
    const next = ++view.catalogSequence;
    try {
      const data = await request('catalog');
      if (!active(view) || next !== view.catalogSequence) return;
      view.catalog = data;
      view.canSaveState = data.canSaveState;
      if (!view.canSaveState && filters.state) {
        filters.state = '';
        void loadList(view);
      }
      renderFilters(view);
      renderTree(view);
      renderExport(view);
      renderMetrics(view);
    } catch (err) {
      if (active(view) && next === view.catalogSequence && !view.catalog) {
        view.tree.innerHTML = `<h2>教材目录</h2><p class="kb-muted" role="alert">${escape(err.message || '目录暂时无法读取。')}</p>${button('重新加载目录', 'reload-catalog')}`;
      }
    }
  }

  function setFilter(view, name, value) {
    filters[name] = value;
    if (name === 'stage') filters.subject = '';
    if (name === 'stage' || name === 'subject') filters.bookId = '';
    if (['stage', 'subject', 'bookId'].includes(name)) filters.chapterId = '';
    if (['stage', 'subject', 'bookId', 'chapterId'].includes(name)) filters.nodeId = '';
    syncFilters();
    renderFilters(view);
    renderTree(view);
    renderExport(view);
    renderMetrics(view);
    void loadList(view);
  }

  function inlineDiagram(source, host, title, description) {
    if (typeof source !== 'string' || source.length > 65000 || /<!DOCTYPE|<!ENTITY/i.test(source)) return;
    const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
    const svg = doc.documentElement;
    if (svg.localName !== 'svg' || svg.namespaceURI !== svgNamespace || doc.querySelector('parsererror')) return;
    for (const element of [svg, ...svg.querySelectorAll('*')]) {
      if (element.namespaceURI !== svgNamespace || !svgTags.has(element.localName)) {
        element.remove();
        continue;
      }
      for (const attr of [...element.attributes]) {
        if (attr.namespaceURI || !svgAttributes.has(attr.localName) || (/url\s*\(/i.test(attr.value) && !/^url\(#[\w.-]+\)$/.test(attr.value))) element.removeAttributeNode(attr);
      }
    }
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', description || `${title}原理图解`);
    host.replaceChildren(document.importNode(svg, true));
    host.hidden = false;
  }

  function comparisonRows(input) {
    if (!input) return [];
    if (typeof input === 'string') {
      try { input = JSON.parse(input); } catch (_) { return [{ trap: input }]; }
    }
    return (Array.isArray(input) ? input : [input]).filter(row => row?.correct || row?.trap || typeof row === 'string');
  }

  function comparisons(input) {
    const rows = comparisonRows(input);
    return rows.length ? `<section><h3>常见挖坑对比</h3><table class="kb-comparison"><thead><tr><th scope="col">正确理解</th><th scope="col">错误陷阱</th></tr></thead>
      <tbody>${rows.map(row => `<tr><td>${escape(row.correct || '—')}</td><td>${escape(row.trap || row)}</td></tr>`).join('')}</tbody></table></section>` : '';
  }

  function renderSharedCard(host, card) {
    host.innerHTML = `${card.formulaOrTemplate ? `<section><h3>${card.category === '答题模板' ? '答题步骤与采分点' : '公式推导与二级结论'}</h3>
      <p class="kb-body-text">${escape(card.formulaOrTemplate)}</p></section>` : ''}
      ${card.svgDiagram ? '<section class="kb-diagram" hidden><h3>原理图解</h3><figure></figure></section>' : ''}${comparisons(card.trapComparison)}`;
    if (card.svgDiagram) {
      const figure = host.querySelector('figure');
      inlineDiagram(card.svgDiagram, figure, card.title);
      figure.closest('section').hidden = !figure.childElementCount;
    }
    app().renderMath?.(host);
  }

  const guideSections = [
    ['foundation', '基础帮', '教材知识全解（基础帮）'],
    ['methods', '方法帮', '原理图解与二级结论（方法帮）'],
    ['example', '例题帮', '左讲右例·典型母题精析（例题帮）'],
    ['pitfalls', '易错帮', '易错易混警示（易错帮）']
  ];

  function studyGuideMarkup(card, reference) {
    const { foundation, methods, example, pitfalls, pitfallAnalysis = [], pitfallMnemonic } = card.studyGuide;
    const emphasizeFoundation = value => escape(value).replace(/同种均匀|足够小|物体形状|倒立的实像/g, '<strong>$&</strong>');
    const texts = {
      foundation: `<p class="kb-body-text kb-guide-principle">${emphasizeFoundation(foundation.principle)}</p>
        <dl class="kb-guide-rules">${foundation.rules.map(({ title, body }) =>
          `<div><dt>${escape(title)}</dt><dd class="kb-body-text">${emphasizeFoundation(body)}</dd></div>`).join('')}</dl>
        ${reference ? `<p class="kb-guide-source"><strong>教材定位</strong> ${reference}
          ${foundation.referenceNote ? `<span>${escape(foundation.referenceNote)}</span>` : ''}</p>` : ''}`,
      methods: `${card.svgDiagram ? '<figure class="kb-guide-diagram" data-kb-guide-diagram hidden></figure>' : ''}
        <p class="kb-body-text">${escape(methods.similarity)}</p>
        <div class="kb-guide-formula"><p class="kb-body-text">${escape(methods.formula)}</p>
          <dl class="kb-guide-variables">${methods.variables.map(({ label, description }) =>
            `<div><dt>${escape(label)}</dt><dd>${escape(description)}</dd></div>`).join('')}</dl></div>
        <p class="kb-body-text"><strong>适用条件</strong> ${escape(methods.conditions)}</p>
        <p class="kb-guide-recall kb-body-text"><strong>记法</strong> ${escape(methods.mnemonic)}</p>`,
      example: `<p class="kb-body-text kb-guide-stem">${escape(example.stem)}</p>
        <div class="kb-guide-pair kb-guide-column-head" aria-hidden="true"><span>规范解答</span><span>老师批注</span></div>
        <ol class="kb-guide-steps">${example.steps.map(({ title, body, comment }) =>
          `<li class="kb-guide-pair"><div class="kb-guide-solution"><h4>${escape(title)}</h4>
            <p class="kb-body-text">${escape(body)}</p></div><aside class="kb-guide-comment" aria-label="老师批注">
            <strong class="kb-guide-mobile-comment" aria-hidden="true">老师批注</strong><p class="kb-body-text">${escape(comment)}</p></aside></li>`).join('')}</ol>
        <div class="kb-guide-answer"><p class="kb-body-text"><strong>结论</strong> ${escape(example.answer)}</p>
          <p class="kb-body-text"><strong>采分点</strong> ${escape(example.scoring)}</p></div>`,
      pitfalls: `<table class="kb-comparison kb-guide-comparison"><thead><tr><th scope="col">错误判断</th><th scope="col">正确理解</th></tr></thead>
        <tbody>${pitfalls.map(({ trap, correct }) => `<tr><td class="kb-body-text">${escape(trap)}</td><td class="kb-body-text">${escape(correct)}</td></tr>`).join('')}</tbody></table>
        ${pitfallAnalysis.length ? `<div class="kb-guide-pitfall-analysis"><h4>错因深度剖析</h4>
          <dl class="kb-guide-rules">${pitfallAnalysis.map(({ title, body }) =>
            `<div><dt>${escape(title)}</dt><dd class="kb-body-text">${escape(body)}</dd></div>`).join('')}</dl></div>` : ''}
        ${pitfallMnemonic ? `<div class="kb-guide-recall"><h4>一句话避坑口诀</h4><p class="kb-body-text">${escape(pitfallMnemonic)}</p></div>` : ''}`
    };
    return `<div class="kb-study-guide" data-kb-study-guide>
      <nav class="kb-guide-nav" aria-label="教材帮栏目">${guideSections.map(([id, label]) =>
        `<button type="button" data-kb-guide-jump="${id}" aria-controls="kb-guide-${id}">${label}</button>`).join('')}</nav>
      ${guideSections.map(([id, , title]) => `<section class="kb-guide-section" id="kb-guide-${id}" data-guide-unit="${id}" aria-labelledby="kb-guide-title-${id}">
        <h3 id="kb-guide-title-${id}" tabindex="-1">${title}</h3>${texts[id]}</section>`).join('')}</div>`;
  }

  function bindStudyGuide(body, card) {
    const guide = body.querySelector('[data-kb-study-guide]');
    const diagram = guide.querySelector('[data-kb-guide-diagram]');
    if (diagram) inlineDiagram(card.svgDiagram, diagram, card.title, card.studyGuide.methods.diagramAlt);
    for (const button of guide.querySelectorAll('[data-kb-guide-jump]')) {
      const heading = guide.querySelector('#kb-guide-title-' + button.dataset.kbGuideJump);
      button.addEventListener('click', () => {
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
      });
    }
  }

  function sourceBadge(reference) {
    return reference ? `<span class="textbook-source-badge">${escape(reference)}</span>` : '';
  }

  function detailHeader(card, showGuide) {
    return `<p class="kb-breadcrumb">${[stageNames[card.stage], card.bookTitle, card.chapterTitle].filter(Boolean).map(escape).join(' / ')}</p>
      <h2 id="kbDrawerTitle">${escape(card.title)}</h2><div class="kb-card-tags">${cardBadge(card.category, card.state)}${showGuide ? '' : sourceBadge(card.textbookRef)}</div>`;
  }

  function renderDetail(view, dialog, data) {
    const card = data.card;
    const deep = data.deepAccess;
    const canSaveState = data.canSaveState;
    const showGuide = Boolean(deep && card.studyGuide);
    const questions = data.relatedQuestions || [];
    const chapterPractice = data.practice?.match === 'chapter';
    const reference = /^https:\/\//iu.test(card.sourceUrl || '')
      ? `<a href="${escape(card.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(card.textbookRef)}</a>` : escape(card.textbookRef);
    dialog.classList.toggle('kb-drawer-study-guide', showGuide);
    dialog.querySelector('.kb-drawer-heading').innerHTML = detailHeader(card, showGuide);
    const body = dialog.querySelector('.kb-drawer-body');
    body.innerHTML = `${showGuide ? studyGuideMarkup(card, reference) : `<section><h3>大白话秒懂</h3><p class="kb-body-text">${escape(card.plainDefinition)}</p></section>
      ${reference ? `<section><h3>教材定位</h3><p>${reference}</p></section>` : ''}`}
      ${deep ? `
        ${showGuide ? '' : `${card.formulaOrTemplate ? `<section><h3>${card.category === '答题模板' ? '答题步骤与采分点' : '公式推导与二级结论'}</h3><p class="kb-body-text">${escape(card.formulaOrTemplate)}</p></section>` : ''}
        ${card.svgDiagram ? '<section class="kb-diagram" hidden><h3>原理图解</h3><figure></figure></section>' : ''}
        ${comparisons(card.trapComparison)}`}
        ${questions.length ? `<section><h3>${chapterPractice ? '同章关联母题' : '本考点关联母题'} · ${count(data.relatedQuestionCount)} 道</h3>
          ${chapterPractice ? '<p>本考点暂无母题，已定位到同章的关联母题。</p>' : ''}<ol class="kb-practice-list">${questions.slice(0, 4).map(row => `<li>${escape(row.stemPreview)}</li>`).join('')}</ol></section>` : ''}
        ${canSaveState ? `<section><form class="kb-note"><label for="kbPersonalNote">我的笔记</label><textarea id="kbPersonalNote" name="note" maxlength="3000" rows="3" placeholder="记下解题思路或易错提醒">${escape(card.state?.note || '')}</textarea>
          <button type="submit" class="kb-button">保存笔记</button><span role="status" data-kb-note-status></span></form></section>` : ''}`
      : `<section class="kb-lock"><p>${app().getSession() ? '当前账号可浏览课程骨架。' : '登录后可查看完整模板、图解和易错点，并同步学习标记与笔记。'}</p>
          ${app().getSession() ? '' : button('登录查看完整知识卡', 'login', { primary: true })}</section>`}`;
    if (showGuide) bindStudyGuide(body, card);
    else if (deep && card.svgDiagram) {
      const diagram = body.querySelector('.kb-diagram');
      inlineDiagram(card.svgDiagram, diagram.querySelector('figure'), card.title);
      diagram.hidden = !diagram.querySelector('svg');
    }
    app().renderMath?.(body);

    const controls = dialog.querySelector('.kb-drawer-actions');
    function drawControls() {
      const canPractice = data.practiceAllowed && questions.length;
      controls.innerHTML = `
        ${button(chapterPractice ? '🎯 刷本章关联母题' : '🎯 立即刷本考点母题', 'practice', { primary: true, disabled: !canPractice })}
        ${askButton(card)}
        ${canSaveState ? button(card.state?.mastered ? '已掌握' : '⭐ 标记已掌握', 'mastered', { pressed: Boolean(card.state?.mastered) }) : ''}
        ${canSaveState ? button(card.state?.review ? '已加入重点复习' : '加入重点复习', 'review', { pressed: Boolean(card.state?.review) }) : ''}
        ${deep ? button(showGuide ? '📄 导出本卡 Word (.docx)' : '📄 导出本章讲义 (.docx)', 'export') : ''}`;
      if (!canPractice && deep) {
        controls.insertAdjacentHTML('beforeend', `<p>${data.practiceAllowed ? '本考点暂无可直接练习的关联母题。' : '当前账号可查看知识卡与讲义。'}</p>`);
      }
    }
    drawControls();

    let saving = false;
    const feedback = body.querySelector('[data-kb-note-status]');
    async function saveState(change, trigger) {
      if (saving) return;
      saving = true;
      trigger.disabled = true;
      try {
        const result = await request('state', {}, { method: 'POST', body: { kbId: card.kbId, ...change } });
        if (!active(view)) return;
        const oldMastered = Boolean(card.state?.mastered);
        card.state = result.state;
        view.cache.clear();
        if (dialog.open) {
          dialog.querySelector('.kb-drawer-heading').innerHTML = detailHeader(card, showGuide);
          drawControls();
          if (trigger.dataset.kbAction) controls.querySelector(`[data-kb-action="${trigger.dataset.kbAction}"]`)?.focus({ preventScroll: true });
          if (feedback) feedback.textContent = change.note == null ? '学习标记已更新。' : '笔记已保存。';
        }
        const row = view.cards.find(row => row.kbId === card.kbId);
        if (row) row.state = result.state;
        if (filters.state) void loadList(view);
        else renderResults(view);
        if (view.catalog) {
          view.catalog.masteredCount += Number(Boolean(card.state?.mastered)) - Number(oldMastered);
          renderMetrics(view);
        }
      } catch (err) {
        if (dialog.open && feedback) feedback.textContent = err.message || '保存失败，请重试。';
      } finally {
        trigger.disabled = false;
        saving = false;
      }
    }

    dialog.onclick = event => {
      const trigger = event.target.closest('[data-kb-action]');
      if (!trigger) return;
      const action = trigger.dataset.kbAction;
      if (action === 'ask-deeptutor') return askAboutCard(card, dialog);
      if (action === 'mastered' || action === 'review') void saveState({ [action]: !card.state?.[action] }, trigger);
      if (action === 'login') {
        resumeCard = card.kbId;
        closeDrawer(dialog);
        app().openLogin();
      }
      if (action === 'export') void exportManual(trigger, { stage: card.stage, subject: card.subjectKey, chapterId: card.chapterId,
        ...(showGuide ? { kbId: card.kbId, bookId: card.bookId } : {}) });
      if (action === 'practice') {
        const allQuestions = Number(data.relatedQuestionCount) > questions.length && data.practice?.nodeId;
        const practiceScope = allQuestions
          ? (chapterPractice ? { chapterId: data.practice.nodeId } : { nodeId: data.practice.nodeId })
          : { questionIds: questions.map(row => row.questionId) };
        const opened = window.MingshiV2Modules.ModuleQbank.openScope({ stage: data.practiceStage || card.stage,
          subjectKey: card.subjectKey, motherOnly: true, ...practiceScope,
          scopeLabel: chapterPractice ? `${card.chapterTitle} · 同章母题` : `${card.title} · 关联母题` });
        if (opened) closeDrawer(dialog);
        else app().toast('当前账号无法进入该考点的题库练习。', 'warn');
      }
    };
    body.querySelector('.kb-note')?.addEventListener('submit', event => {
      event.preventDefault();
      const form = event.currentTarget;
      void saveState({ note: form.elements.note.value }, form.querySelector('button[type="submit"]'));
    });
  }

  function closeDrawer(dialog) {
    if (!dialog?.open) return;
    if (window.WYJMotion) window.WYJMotion.closeDrawer(dialog);
    else dialog.close();
  }

  async function openDetail(view, kbId, opener, linked) {
    view.dialog?.close();
    const row = view.cards.find(card => card.kbId === kbId);
    const dialog = document.createElement('dialog');
    dialog.className = 'kb-drawer';
    dialog.setAttribute('aria-labelledby', 'kbDrawerTitle');
    dialog.innerHTML = `<header><div class="kb-drawer-heading"><h2 id="kbDrawerTitle">${escape(row?.title || '知识卡详情')}</h2></div>
      ${button('关闭', 'close')}</header><div class="kb-drawer-body"><p role="status">正在读取知识卡…</p></div><footer class="kb-drawer-actions"></footer>`;
    const close = dialog.querySelector('[data-kb-action="close"]');
    close.onclick = () => closeDrawer(dialog);
    dialog.addEventListener('close', () => {
      if (view.dialog === dialog) {
        view.dialog = null;
        if (active(view)) syncFilters();
      }
      dialog.remove();
      if (active(view) && !resumeCard) {
        (opener?.isConnected ? opener : view.results.querySelector(`[data-kb-value="${CSS.escape(kbId)}"]`) || view.search)?.focus({ preventScroll: true });
      }
    }, { once: true });
    document.body.append(dialog);
    view.dialog = dialog;
    const linkTarget = card => ({ type: 'card', id: kbId, band: window.CommandPalette?.readState().band === 'art' && card.stage === 'senior' ? 'art' : card.stage,
      subject: card.subjectKey, node: filters.nodeId || (filters.chapterId ? card.chapterId : card.nodeId || card.chapterId) });
    if (row || linked) window.CommandPalette?.bindDetail(dialog, row ? linkTarget(row) : linked);
    if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
    else dialog.showModal();
    try {
      const data = await request('detail', { kbId });
      if (active(view) && dialog.open) {
        const target = linkTarget(data.card);
        renderDetail(view, dialog, data);
        const header = dialog.querySelector('header');
        window.CommandPalette?.bindDetail(dialog, target, header);
        const feedback = document.createElement('div');
        dialog.querySelector('.kb-drawer-body').append(feedback);
        window.ContentFeedback?.mount(feedback, target);
      }
    } catch (err) {
      if (!active(view) || !dialog.open) return;
      const body = dialog.querySelector('.kb-drawer-body');
      body.innerHTML = `<p role="alert">${escape(err.message || '知识卡暂时无法读取。')}</p>${button('重新加载', 'reload')}`;
      body.querySelector('button').onclick = () => openDetail(view, kbId, opener);
    }
  }

  async function exportManual(trigger, { stage, subject, bookId, chapterId, kbId }) {
    if (!app().getSession()) return app().openLogin();
    if (app().getSession().role === 'parent') return app().toast('知识库讲义可由学员、授课老师和教务管理员导出。', 'warn');
    try {
      await window.MingshiDownloads.exportDocx({ docType: 'kb_chapter_manual', stage, subject,
        ...(bookId ? { bookId } : {}), ...(chapterId ? { chapterId } : {}), ...(kbId ? { kbId } : {})
      }, { triggerBtn: trigger, loadingText: '正在生成 Word…' });
    } catch (_) {
      // The shared downloads center presents generation and download errors.
    }
  }

  function handleAction(view, event) {
    const trigger = event.target.closest('[data-kb-action]');
    if (!trigger) return;
    const { kbAction: action, kbValue: value } = trigger.dataset;
    switch (action) {
      case 'detail':
        resumeCard = '';
        return void openDetail(view, value, trigger);
      case 'ask-deeptutor': return askAboutCard(view.cards.find(card => card.kbId === value), view.dialog);
      case 'tree-stage': return setFilter(view, 'stage', value);
      case 'tree-subject': return setFilter(view, 'subject', value);
      case 'tree-all':
      case 'tree-book': return setFilter(view, 'bookId', value);
      case 'tree-chapter': {
        filters.bookId = trigger.dataset.kbBook;
        return setFilter(view, 'chapterId', value);
      }
      case 'mode': {
        if (filters.mode === value) return;
        filters.mode = value;
        if (value === 'handbook' && !handbookCategories.includes(filters.category)) filters.category = '';
        renderFilters(view);
        return void loadList(view);
      }
      case 'clear':
        Object.assign(filters, { bookId: '', chapterId: '', nodeId: '', q: '', category: '', state: '' });
        view.search.value = '';
        view.search.focus();
        return setFilter(view, 'subject', '');
      case 'more': return void loadList(view, true);
      case 'reload': return void loadList(view);
      case 'reload-catalog': return void loadCatalog(view);
      case 'export': return void exportManual(trigger, filters);
      default: break;
    }
  }

  function render(root) {
    const session = app().getSession();
    const actor = session ? [session.role, session.accountId || session.studentId].join(':') : 'guest';
    if (mounted?.actor === actor && active(mounted)) return;
    const refocus = mounted?.actor !== actor ? resumeCard : '';
    unmount();
    resumeCard = '';
    const deepAccess = ['student', 'teacher', 'admin'].includes(session?.role);
    if (!deepAccess) filters.state = '';
    const entry = window.CommandPalette?.readState();
    if (entry?.band) {
      Object.assign(filters, { stage: entry.band === 'art' ? 'senior' : entry.band, subject: entry.sub,
        bookId: '', chapterId: '', nodeId: entry.node, q: '', category: '', state: '', mode: 'chapter' });
    }
    root.innerHTML = `<section class="kb-hub" aria-labelledby="kbHubTitle">
      <header class="kb-hero"><div><h1 id="kbHubTitle" tabindex="-1">全科知识库中心</h1>
        <p>按教材查概念、找模板，从知识卡直刷关联母题。</p></div><label class="kb-query"><span>全文检索</span>
        <input type="search" maxlength="80" placeholder="试搜 导数、缘木求鱼、原因类" aria-label="检索知识卡" spellcheck="false"></label></header>
      <dl class="kb-metrics" aria-label="知识库统计"></dl>
      <div class="kb-library">
        <details class="kb-directory"><summary>展开教材目录</summary><nav class="kb-tree" aria-label="教材目录"></nav></details>
        <section class="kb-browser" aria-label="知识卡浏览">
          <div class="kb-facets" aria-label="按教材范围筛选"></div>
          <div class="kb-view-controls"></div>
          <div class="kb-results-bar"><h2>知识卡</h2><span class="kb-result-count" role="status" aria-live="polite"></span><div class="kb-export"></div></div>
          <div class="kb-results"></div><div class="kb-pager"></div>
        </section>
      </div></section>`;
    const host = root.querySelector('.kb-hub');
    host.querySelector('.kb-directory').open = window.matchMedia('(min-width: 791px)').matches;
    const find = name => host.querySelector(`.kb-${name}`);
    const view = mounted = { actor, canSaveState: false, host, search: find('query').querySelector('input'), metrics: find('metrics'),
      tree: find('tree'), facetControls: find('facets'), viewControls: find('view-controls'), exportHost: find('export'),
      countHost: find('result-count'), results: find('results'), pager: find('pager'), catalogSequence: 0, listSequence: 0,
      cache: new Map(), cards: [], total: 0 };
    view.search.value = filters.q;
    host.addEventListener('click', event => handleAction(view, event));
    host.addEventListener('change', event => {
      if (event.target.dataset.kbFilter) setFilter(view, event.target.dataset.kbFilter, event.target.value);
    });
    function queueSearch(event) {
      if (event.isComposing) return;
      filters.q = view.search.value;
      ++view.listSequence;
      clearTimeout(view.searchTimer);
      view.searchTimer = setTimeout(() => void loadList(view), 120);
    }
    view.search.addEventListener('input', queueSearch);
    view.search.addEventListener('compositionend', queueSearch);
    view.search.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) void loadList(view);
    });
    renderFilters(view);
    renderTree(view);
    renderMetrics(view);
    syncFilters();
    void loadCatalog(view);
    void loadList(view);
    if (entry?.card) void openDetail(view, entry.card, null, window.CommandPalette?.currentTarget());
    else if (refocus && session) void openDetail(view, refocus);
  }

  function openLinkedDetail(target) {
    if (!mounted || !active(mounted)) return false;
    if (target.band || target.subject || target.node) applyLinkedScope(mounted, target);
    void openDetail(mounted, target.id, null, target);
    return true;
  }

  function restoreLocation() {
    if (!mounted || !active(mounted)) return;
    const state = window.CommandPalette?.readState();
    if (!state) return;
    applyLinkedScope(mounted, { band: state.band, subject: state.sub, node: state.node });
    if (state.card) void openDetail(mounted, state.card, null, window.CommandPalette.currentTarget());
    else closeDrawer(mounted.dialog);
  }

  document.addEventListener('command:target', event => {
    if (location.pathname === '/knowledge' && mounted && active(mounted) && event.detail.type === 'node') applyLinkedScope(mounted, event.detail);
  });

  function unmount() {
    if (!mounted) return;
    const view = mounted;
    nodeActions()?.closeWithin(view.host);
    mounted = null;
    clearTimeout(view.searchTimer);
    view.dialog?.close();
    view.dialog?.remove();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleKnowledge = { render, unmount, openLinkedDetail, restoreLocation, renderSharedCard };
})();
