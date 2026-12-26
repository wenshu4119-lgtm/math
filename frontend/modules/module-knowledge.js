(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const trialAccess = () => window.MrxuTrialAccess;
  const nodeActions = () => window.MingshiV2Components?.NodeActions;
  const deepTutor = () => window.MingshiV2Modules?.ModuleDeepTutor;
  const escape = value => api().escapeHtml(value);
  const count = value => Number(value || 0).toLocaleString('zh-CN');
  const categories = ['核心概念', '二级结论', '答题模板', '易错雷区', '图解模型'];
  const handbookCategories = ['二级结论', '答题模板'];
  const stageNames = { senior: '高中', junior: '初中' };
  const pendingPublication = '2027春季新版待出版（同步跟进中）';
  const reviewNotice = '《教材帮》五维精讲正在按学科分批编审上线';
  const svgNamespace = 'http://www.w3.org/2000/svg';
  const svgTags = new Set('svg title desc g defs marker clipPath linearGradient radialGradient stop path line polyline polygon rect circle ellipse text tspan'.split(' '));
  const svgAttributes = new Set('viewBox preserveAspectRatio role aria-label aria-hidden x y x1 x2 y1 y2 cx cy r rx ry d points width height class id transform fill fill-opacity fill-rule stroke stroke-width stroke-linecap stroke-linejoin stroke-dasharray stroke-opacity font-family font-size font-weight dominant-baseline text-anchor dx dy opacity marker-start marker-mid marker-end markerWidth markerHeight markerUnits refX refY orient clip-path clip-rule offset stop-color stop-opacity gradientUnits gradientTransform'.split(' '));

  const filters = { stage: 'senior', subject: '', bookId: '', chapterId: '', sectionId: '', modelId: '', nodeId: '', category: '', q: '', state: '', mode: 'chapter' };
  let mounted;
  let resumeCard = '';

  function request(path, params = {}, options) {
    const query = new URLSearchParams(Object.entries(params).filter(([, value]) => value !== '' && value != null));
    return api().requestJson(`/api/v1/knowledge/${path}${query.size ? `?${query}` : ''}`, options);
  }

  function artTrialStage() {
    const session = app().getSession?.();
    return filters.stage === 'senior' && (window.CommandPalette?.readState().band === 'art' || location.hostname === 'art.mrxu.uk' ||
      new URLSearchParams(location.search).get('trialStage') === 'art' ||
      session?.gradeBand === 'art' || session?.stage === 'art_culture' || Boolean(api().getArtLearningScope?.(session))) ? 'art' : '';
  }

  function lockedAccessMessage(reason, kind) {
    if (!app().getSession?.() && (!reason || reason === 'login_required')) return `登录后可查看完整${kind}。`;
    switch (reason) {
      case 'role_catalog_only':
        return `当前账号角色仅支持浏览教材目录（完整${kind}面向学员、授课老师与教务账号开放）。`;
      case 'membership_scope_required':
      case 'subject_not_bound':
        return `当前账号权益未包含本学段学科，可切换已开通学科或升级权限后查看完整${kind}。`;
      case 'stage_locked':
        return `当前账号已锁定所属学段，请切换回对应学段查看完整${kind}。`;
      case 'membership_archived':
        return `当前账号会员已归档，续期后可继续查看完整${kind}。`;
      case 'membership_required':
        return `开通对应学科学习权益后可查看本节完整${kind}。`;
      case 'login_required':
        return `登录后可查看完整${kind}。`;
      default:
        return kind === '知识卡' ? '完整知识卡暂时无法读取。' : '本节完整讲解暂时无法读取。';
    }
  }

  function lockedActionControls(reason) {
    const session = app().getSession?.();
    if (!session) return button('登录查看本节讲解', 'lesson-login', { primary: true });
    if (session.role === 'student' && ['membership_scope_required', 'membership_required', 'membership_archived'].includes(reason)) {
      return '<a class="kb-button kb-primary" href="/student?redeem=1">查看或开通权益</a>';
    }
    return '';
  }

  function active(view) {
    return mounted === view && view.host.isConnected;
  }

  function button(label, action, options = {}) {
    const { primary, disabled, pressed, value, modelId } = options;
    return `<button type="button" class="kb-button${primary ? ' kb-primary' : ''}" data-kb-action="${action}"${value != null ? ` data-kb-value="${escape(value)}"` : ''}${modelId ? ` data-kb-model="${escape(modelId)}"` : ''}${disabled ? ' disabled' : ''}${pressed != null ? ` aria-pressed="${pressed}"` : ''}>${escape(label)}</button>`;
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
    const legacyBooks = subject?.books || [];
    const shelf = subject?.textbookBooks || legacyBooks;
    const book = shelf.find(row => row.id === filters.bookId) || legacyBooks.find(row => row.id === filters.bookId);
    const books = book && !shelf.includes(book) ? [...shelf, book] : shelf;
    const chapters = book?.chapters || [...new Map(books.flatMap(row => row.chapters || []).map(row => [row.id, row])).values()];
    const chapter = chapters.find(row => row.id === filters.chapterId);
    const sections = chapter?.sections || [];
    const section = sections.find(row => row.id === filters.sectionId);
    return { stages, subjects, subject, books, book, chapters, chapter, sections, section };
  }

  function pendingSpringBook(book) {
    return book?.publicationStatus === 'pending_2027_spring';
  }

  function publicationBadge() {
    return '<span class="kb-publication-badge">' + pendingPublication + '</span>';
  }

  function textbookTitle(book) {
    return [book.edition, book.title].filter(Boolean).join(' · ');
  }

  function textbookScopeFromLocation() {
    const params = new URLSearchParams(location.search);
    const id = key => {
      const value = params.get(key) || '';
      return /^[A-Za-z0-9_:-]{1,128}$/.test(value) ? value : '';
    };
    return { bookId: id('bookId'), chapterId: id('chapterId'), sectionId: id('sectionId'), modelId: id('modelId') };
  }

  function syncFilters() {
    if (location.pathname !== '/knowledge') return;
    const links = window.CommandPalette;
    const band = filters.stage === 'senior' && links?.readState().band === 'art' ? 'art' : filters.stage;
    const { bookId, chapterId, sectionId, modelId } = filters;
    links?.writeState({ band, sub: filters.subject, node: filters.nodeId || chapterId, bookId, chapterId, sectionId, modelId });
  }

  function applyLinkedScope(view, { band, subject, node, bookId = '', chapterId = '', sectionId = '', modelId = '' }) {
    view.focusedModel = '';
    Object.assign(filters, { stage: band === 'art' ? 'senior' : band || filters.stage, subject: subject || filters.subject,
      bookId, chapterId, sectionId, modelId, nodeId: chapterId ? '' : node || '', q: '', category: '', state: '', mode: 'chapter' });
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
    const { stages, subject, book, section } = scope(view);
    const stage = stages.find(stage => stage.key === filters.stage);
    const covered = book || subject || stage || catalog;
    const scoped = section || covered;
    const scopeLabel = escape(section?.title || book?.title || subject?.title || stage?.title || stageNames[filters.stage] || '全部学段');
    const libraryCount = catalog ? count(catalog.totalCards) : '—';
    const hasScopeCount = scoped?.cardCount != null;
    const chapterTotal = covered?.totalChapters;
    const chapters = chapterTotal == null ? '—' : `${count(covered.coveredChapters)} <span>/ ${count(chapterTotal)}</span>`;
    view.metrics.innerHTML = [
      metric(hasScopeCount ? count(scoped.cardCount) : libraryCount, hasScopeCount ? '当前范围知识卡' : '全库知识卡',
        hasScopeCount ? `${scopeLabel} · 全库 ${libraryCount} 张` : '高中九科 · 初中五科'),
      metric(chapters, '有知识卡的章节', book ? escape(book.title) : scopeLabel),
      metric(view.canSaveState && catalog ? count(catalog.masteredCount) : '—', '已掌握知识卡', view.canSaveState ? '我的学习进度' : '个人账号可同步进度'),
      metric(scoped?.relatedQuestionCount == null ? '—' : count(scoped.relatedQuestionCount), '关联母题', scopeLabel)
    ].join('');
  }

  function renderFilters(view) {
    view.host.dataset.studyStage = artTrialStage() || filters.stage;
    const { stages, subjects, books, chapters, sections } = scope(view);
    const selected = view.facetControls.querySelector('select:focus')?.dataset.kbFilter;
    const makeOptions = (rows, id, all) => [['', all], ...rows.map(row => [row[id], row.title])];
    const categoryOptions = filters.mode === 'handbook' ? handbookCategories : categories;
    view.facetControls.innerHTML = [
      select('学段', 'stage', makeOptions(stages.length ? stages : Object.entries(stageNames).map(([key, title]) => ({ key, title })), 'key', '全部学段')),
      select('学科', 'subject', makeOptions(subjects, 'key', '全部学科'), !subjects.length),
      select('版本与分册', 'bookId', [['', '全部分册'], ...books.map(book => [book.id, textbookTitle(book)])], !books.length),
      select('单元 / 章', 'chapterId', makeOptions(chapters, 'id', '全部章节'), !chapters.length),
      ...(sections.length ? [select('节 / 课', 'sectionId', makeOptions(sections, 'id', '全部节课'))] : [])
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

  function treeRow(name, amount, action, value, current, bookId = '', chapterId = '') {
    const badge = typeof amount === 'string' ? escape(amount) : count(amount);
    return `<li><button type="button" class="kb-tree-row" data-kb-action="${action}" data-kb-value="${escape(value)}" data-kb-book="${escape(bookId)}" data-kb-chapter="${escape(chapterId)}"${current ? ' aria-current="true"' : ''}>
      <span>${escape(name)}</span><small>${badge}</small></button></li>`;
  }

  function chapterRows(book, chapter, selected, opened) {
    const current = selected && (!filters.bookId || filters.bookId === book.id);
    const sections = chapter.sections || [];
    if (!sections.length) return treeRow(chapter.title, chapter.cardCount, 'tree-chapter', chapter.id, current, book.id);
    const open = current || sections.some(section => section.id === filters.sectionId) || opened.has(chapter.id);
    const ready = sections.filter(section => section.lessonGuideAvailable).length;
    const amount = ready ? ready + ' 节讲义' : chapter.cardCount;
    return `<li><details class="kb-tree-chapter" data-kb-branch="${escape(chapter.id)}"${open ? ' open' : ''}>
      <summary><span>${escape(chapter.title)}</span><small>${typeof amount === 'string' ? escape(amount) : count(amount)}</small></summary><ul>
      ${treeRow(ready ? '浏览本章课次' : '本章全部知识卡',
        amount, 'tree-chapter', chapter.id, current && !filters.sectionId, book.id)}
      ${sections.map(section => treeRow(section.title, section.lessonGuideAvailable ? '讲义' : section.cardCount, 'tree-section', section.id,
        section.id === filters.sectionId, book.id, chapter.id)).join('')}</ul></details></li>`;
  }

  // Filter only the loaded directory. The full-text search and route remain untouched.
  function filterDirectory(view) {
    const format = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g, '');
    const key = format(view.index.value);
    let hits = 0;
    for (const item of view.tree.querySelectorAll('li:not(:has(>details))')) {
      const label = item.querySelector('button > span');
      let match = !key || label && format(label.textContent).includes(key);
      for (let parent = item.closest('details[data-kb-branch]'); !match && parent; parent = parent.parentElement.closest('details[data-kb-branch]')) {
        match = !!label && format(parent.querySelector('summary > span').textContent).includes(key);
      }
      item.hidden = !match;
      if (label && match) hits++;
    }
    for (const branch of [...view.tree.querySelectorAll('details[data-kb-branch]')].reverse()) {
      if (key) {
        branch.dataset.originalOpen ??= String(branch.open);
        branch.hidden = !branch.querySelector('li:not([hidden]) > button');
        branch.open = !branch.hidden;
      } else {
        branch.hidden = false;
        if (branch.dataset.originalOpen !== undefined) {
          branch.open = branch.dataset.originalOpen === 'true';
          delete branch.dataset.originalOpen;
        }
      }
    }
    view.found.textContent = key ? (hits ? '找到 ' + hits + ' 个目录项' : '没有匹配项，试试更短的词。') : '';
    view.tree.scrollTop = 0;
  }

  function renderTree(view) {
    const { subject, subjects, books, stages } = scope(view);
    const focused = view.tree.contains(document.activeElement) ? document.activeElement : null;
    const opened = new Set([...view.tree.querySelectorAll('details[open][data-kb-branch]')].map(branch => branch.dataset.kbBranch));
    let rows = '';
    if (subject) {
      rows = `<ul>${treeRow('全部章节', subject.cardCount, 'tree-all', '', !filters.chapterId && !filters.bookId)}</ul>` + books.map(book => {
        const chapters = book.chapters || [];
        const selected = chapter => chapter.id === filters.chapterId || (filters.nodeId && (filters.nodeId === chapter.id || filters.nodeId.startsWith(`${chapter.id}_`)));
        const open = filters.bookId === book.id || chapters.some(selected) || books.length === 1 || opened.has(book.id);
        const bookAmount = book.lessonGuideCount ? book.lessonGuideCount + ' 节讲义' : book.cardCount;
        return `<details data-kb-branch="${escape(book.id)}"${open ? ' open' : ''}><summary><span>${escape(textbookTitle(book))}</span>${pendingSpringBook(book) ? publicationBadge() : ''}<small>${typeof bookAmount === 'string' ? escape(bookAmount) : count(bookAmount)}</small></summary><ul>
          ${treeRow('全册', bookAmount, 'tree-book', book.id, filters.bookId === book.id && !filters.chapterId)}
          ${pendingSpringBook(book) ? '' : book.chapterVerification === 'unverified' ? '<li class="kb-tree-group">章节目录待核验</li>'
            : book.chapterVerification === 'partial' ? '<li class="kb-tree-group">已核验部分章节目次</li>' : ''}
          ${chapters.map((chapter, index) => {
            const group = chapter.chapterGroup;
            const heading = group && group !== chapters[index - 1]?.chapterGroup ? `<li class="kb-tree-group">${escape(group)}</li>` : '';
            return heading + chapterRows(book, chapter, selected(chapter), opened);
          }).join('')}
        </ul></details>`;
      }).join('');
    } else if (subjects.length) {
      rows = `<ul>${subjects.map(row => treeRow(row.title, row.cardCount, 'tree-subject', row.key, false)).join('')}</ul>`;
    } else if (stages.length) {
      rows = `<ul>${stages.map(row => treeRow(row.title, row.cardCount, 'tree-stage', row.key, false)).join('')}</ul>`;
    }
    view.tree.innerHTML = `${rows || '<p class="kb-muted">正在读取目录…</p>'}`;
    view.index.value = '';
    view.found.textContent = '';
    view.index.disabled = !rows;
    view.index.placeholder = subject ? '查找分册、章或课' : subjects.length ? '查找学科' : '查找学段';
    if (focused?.dataset.kbAction) {
      const { kbAction, kbValue, kbBook } = focused.dataset;
      view.tree.querySelector(`[data-kb-action="${CSS.escape(kbAction)}"][data-kb-value="${CSS.escape(kbValue)}"][data-kb-book="${CSS.escape(kbBook)}"]`)?.focus({ preventScroll: true });
    }
  }

  function renderExport(view) {
    const { subject, book, chapter, section } = scope(view);
    if (!(api().hasPremiumAccess?.() || api().getArtLearningScope?.()?.internal) || view.lesson?.section.id === filters.sectionId || textbookOverview(view)?.section) {
      view.exportHost.innerHTML = '';
      return;
    }
    if (readingMode() && chapter?.sections?.some(row => row.lessonGuideAvailable) && !filters.sectionId) {
      view.exportHost.innerHTML = button('导出本章 Word (.docx)', 'export-lesson');
      return;
    }
    if (textbookOverview(view)) {
      view.exportHost.innerHTML = '';
      return;
    }
    const label = section ? '导出本节讲义 (.docx)' : chapter ? '导出本章讲义 (.docx)' : book ? '导出分册讲义 (.docx)' : '导出学科讲义 (.docx)';
    view.exportHost.innerHTML = subject && book?.chapterVerification !== 'unverified' ? button(label, 'export') : '';
  }

  function cardBadge(category, state) {
    return `<span class="kb-tag" data-kb-category="${escape(category)}">${escape(category)}</span>
      ${state?.mastered ? '<span class="kb-progress-tag">已掌握</span>' : ''}
      ${state?.review ? '<span class="kb-progress-tag kb-review-tag">重点复习</span>' : ''}`;
  }

  function askButton(card) {
    return deepTutor()?.isStudent() && (card.nodeId || !card.sectionId && card.chapterId)
      ? button('问 DeepTutor 深度解答', 'ask-deeptutor', { value: card.kbId }) : '';
  }

  function cardItem(card, content) {
    const ask = askButton(card);
    const role = app().getSession()?.role;
    const actions = ['details'];
    if (['student', 'admin'].includes(role)) {
      if (!card.sectionId) actions.push('practice');
      if (card.nodeId) actions.push('add', 'view-handout');
    }
    if (!card.sectionId && ['student', 'admin', 'teacher'].includes(role)) actions.push('handout');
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
    if (action === 'practice') {
      return window.MingshiV2Modules.ModuleQbank?.openScope({ stage, subjectKey: card.subjectKey,
        ...(card.nodeId ? { nodeId: card.nodeId } : { chapterId: card.chapterId }), motherOnly: true });
    }
    if (!api().hasPremiumAccess(session)) return;
    if (card.nodeId && current) lights.runNodeAction(action, { node, state: { ...current, stage } });
  }

  function askAboutCard(card, dialog) {
    const tutor = deepTutor();
    const nodeId = card?.nodeId || (!card?.sectionId && card?.chapterId);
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
      const key = [card.stage, card.subjectKey, card.bookId, card.chapterId, card.sectionId].join('|');
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(card);
    }
    return [...groups.values()].map(rows => {
      const { chapterTitle, sectionTitle, bookTitle } = rows[0];
      return `<section class="kb-chapter"><header><h3>${escape(sectionTitle || chapterTitle)}</h3><p>${[bookTitle, sectionTitle && chapterTitle].filter(Boolean).map(escape).join(' / ')}</p></header>
        <ul class="kb-lookup-results" data-wyj-reveal>${rows.map(card => cardItem(card, `<button type="button" class="kb-card" ${cardTrigger(card)}>
          <span class="kb-card-tags">${cardBadge(card.category, card.state)}</span><strong>${escape(card.title)}</strong>${sourceBadge(card.textbookRef)}
          <span class="kb-card-definition">${escape(card.plainDefinition)}</span></button>`)).join('')}</ul></section>`;
    }).join('');
  }

  function handbookCards(cards) {
    return `<ul class="kb-handbook-list" data-wyj-reveal>${cards.map(card => cardItem(card, `<button type="button" class="kb-handbook-card wyj-card" ${cardTrigger(card)}>
      <span><span class="kb-card-tags">${cardBadge(card.category, card.state)}</span><strong>${escape(card.title)}</strong>${sourceBadge(card.textbookRef)}<small>${escape(card.chapterTitle)}</small></span>
      <span class="kb-handbook-text">${escape(card.formulaOrTemplate || card.plainDefinition)}</span></button>`)).join('')}</ul>`;
  }

  function readingMode() {
    return filters.mode === 'chapter' && !filters.q.trim() && !filters.category && !filters.state && !filters.nodeId;
  }

  function textbookOverview(view) {
    if (!readingMode() || !view.catalog) return null;
    const { subjects, subject, book, chapter, section, stages } = scope(view);
    if (!subject) {
      const hasShelf = (subjects.length ? subjects : stages.flatMap(stage => stage.subjects || []))
        .some(item => Array.isArray(item.textbookBooks));
      return hasShelf ? { subjects, stages } : null;
    }
    if (!Array.isArray(subject.textbookBooks) || (book && (!subject.textbookBooks.includes(book) || (!book.lessonGuideCount && book.cardCount > 0 && !chapter && !section)))) return null;
    return { subject, books: subject.textbookBooks, book, chapter, section };
  }

  function textbookRow(label, action, value, note = '', bookId = '', chapterId = '') {
    return `<li><button type="button" class="kb-lesson-row" data-kb-action="${action}" data-kb-value="${escape(value)}"
      data-kb-book="${escape(bookId)}" data-kb-chapter="${escape(chapterId)}"><span>${escape(label)}</span>
      ${note === pendingPublication ? publicationBadge() : note ? `<small>${escape(note)}</small>` : ''}</button></li>`;
  }

  function renderTextbookOverview(view, { subjects, stages, subject, books, book, chapter, section }) {
    view.resultTitle.textContent = section ? '本节教材帮' : book ? '教材章节' : '教材目录';
    view.countHost.textContent = '';
    view.pager.replaceChildren();
    let markup;
    if (section) {
      markup = `<article class="kb-lesson-heading"><h3>${escape(section.title)}</h3>
        <p>本节讲义尚未发布。</p>${button('返回本章', 'lesson-back')}</article>`;
    } else if (chapter) {
      markup = `<section><h3>${escape(chapter.title)}</h3>${chapter.sections?.length ? `<ul>${chapter.sections.map(row =>
        textbookRow(row.title, 'tree-section', row.id, row.lessonGuideAvailable ? '整节讲解' : '内容待整理', book.id, chapter.id)).join('')}</ul>`
        : '<p>本章的节课目录待核验。</p>'}</section>`;
    } else if (pendingSpringBook(book)) {
      markup = `<section class="kb-lesson-heading"><h3>${escape(textbookTitle(book))}</h3>${publicationBadge()}</section>`;
    } else if (book) {
      markup = book.chapters?.length ? `<section><h3>${escape(textbookTitle(book))}</h3>
        ${book.chapterVerification === 'partial' ? '<p class="kb-muted">以下为已核验章目。</p>' : ''}<ul>${book.chapters.map(row =>
          textbookRow(row.title, 'tree-chapter', row.id, row.lessonGuideAvailable ? '查看节课' : '内容待整理', book.id)).join('')}</ul></section>`
        : '<p class="kb-empty">该分册的章节目录待核验。</p>';
    } else if (subject) {
      markup = books.length ? `<ul>${books.map(row => textbookRow(textbookTitle(row), 'tree-book', row.id,
        pendingSpringBook(row) ? pendingPublication
          : row.lessonGuideCount ? `${row.lessonGuideCount} 节讲义`
          : row.cardCount > 0 ? `${count(row.cardCount)} 张知识卡`
          : row.chapterVerification === 'unverified' ? '章目待核验'
          : row.chapterVerification === 'partial' ? '部分章目已核验' : '')).join('')}</ul>`
        : '<p class="kb-empty">该学科的教材分册待核验。</p>';
    } else {
      markup = subjects.length ? `<ul>${subjects.map(row => textbookRow(row.title, 'tree-subject', row.key)).join('')}</ul>`
        : `<ul>${stages.map(row => textbookRow(row.title, 'tree-stage', row.key)).join('')}</ul>`;
    }
    view.results.innerHTML = `<div class="kb-chapter-lessons">${markup}</div>`;
  }

  function renderResults(view, { append = false } = {}) {
    const { countHost, results, pager } = view;
    view.lessonLayout?.disconnect();
    view.lessonLayout = null;
    if (!view.pending || !append) nodeActions()?.closeWithin(results);
    results.setAttribute('aria-busy', String(view.pending));
    view.resultTitle.textContent = '知识卡';
    if (view.error) {
      countHost.textContent = '';
      results.innerHTML = `<div class="kb-empty" role="alert"><p>${escape(view.error)}</p>${view.accessDenied?'<a class="v2-btn" href="/student?redeem=1">登录或开通权限</a>':button('重新加载', 'reload')}</div>`;
      pager.replaceChildren();
      return;
    }
    if (!view.pending && view.lesson) {
      return view.lesson.fallback ? renderPendingLesson(view, view.lesson) : renderLesson(view, view.lesson);
    }
    const textbook = textbookOverview(view);
    if (textbook && (!view.pending || !filters.sectionId)) return renderTextbookOverview(view, textbook);
    countHost.textContent = view.pending ? '正在检索…' : `共 ${count(view.total)} 张知识卡`;
    if (view.pending && !append) {
      results.innerHTML = '<div class="kb-empty">正在查找知识卡…</div>';
      pager.replaceChildren();
      return;
    }
    if (!view.cards.length) {
      results.innerHTML = `<div class="kb-empty"><p>${(filters.q || filters.nodeId || filters.sectionId || filters.category || filters.chapterId || filters.state) ? '当前目录与筛选条件下没有匹配结果。' : '本学科还没有已发布的知识卡。'}</p>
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
    const params = { stage: filters.stage, subject: filters.subject, bookId: filters.bookId, chapterId: filters.chapterId, sectionId: filters.sectionId, nodeId: filters.nodeId,
      category: filters.category || (filters.mode === 'handbook' ? handbookCategories.join(',') : ''), q: filters.q.trim(), state: filters.state,
      offset: append ? view.cards.length : 0, limit: filters.mode === 'handbook' ? 100 : 24 };
    const loadLesson = Boolean(!append && params.sectionId && readingMode() &&
      (!view.catalog || textbookOverview(view)?.section || scope(view).section?.lessonGuideAvailable));
    const trialStage = artTrialStage();
    const key = JSON.stringify([loadLesson, params, trialStage]);
    const cached = view.cache.get(key);
    view.lesson = null;
    view.error = '';
    if (!append && !loadLesson && textbookOverview(view)) {
      view.pending = false;
      renderExport(view);
      renderResults(view);
      return;
    }
    view.pending = !cached;
    if (!cached) renderResults(view, { append });
    try {
      let data = cached;
      if (!data && loadLesson) {
        const { stage, subject, bookId, chapterId, sectionId } = params;
        try { data = await request('section', { stage, subject, bookId, chapterId, sectionId, trialStage }, { upgradeOnLocked: false }); }
        catch (error) { if (error.status !== 404) throw error; }
      }
      data ||= await request('list', params);
      if (!active(view) || next !== view.listSequence) return;
      if (data.section?.id === params.sectionId &&
          (data.section.lessonGuideAvailable !== false || data.fallback?.guideStatus === 'pending_review')) view.lesson = data;
      const cards = data.fallback?.cards || data.cards || [];
      view.cards = append ? [...view.cards, ...cards] : cards;
      view.total = Number(data.total || 0);
      if (!cached) {
        if (view.cache.size >= 32) view.cache.delete(view.cache.keys().next().value);
        view.cache.set(key, data);
      }
    } catch (err) {
      if (!active(view) || next !== view.listSequence) return;
      trialAccess()?.openForError(err, { trackBand: trialStage || params.stage });
      view.accessDenied=[401,402,403].includes(err.status);
      view.error = view.accessDenied?'当前账号没有此范围的阅读权限。':'知识库暂时无法读取，当前筛选已保留。';
    } finally {
      if (active(view) && next === view.listSequence) {
        view.pending = false;
        renderExport(view);
        renderResults(view);
      }
    }
  }

  async function loadCatalog(view) {
    const next = ++view.catalogSequence;
    try {
      const data = await request('catalog', {}, { timeoutMs: 30000 });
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
      if (textbookOverview(view) && !filters.sectionId) renderResults(view);
    } catch (err) {
      if (active(view) && next === view.catalogSequence && !view.catalog) {
        const msg = [401, 402, 403].includes(err.status) ? '当前账号无权查看此目录。' : '知识库目录暂时无法读取。';
        view.tree.innerHTML = `<p class="kb-muted" role="alert">${msg}</p>${button('重新加载目录', 'reload-catalog')}`;
        if (!filters.sectionId && !filters.nodeId && !view.cards.length) {
          view.results.innerHTML = `<div class="kb-empty" role="alert"><p>${msg}</p>${button('重新加载目录', 'reload-catalog')}</div>`;
        }
      }
    }
  }

  function setFilter(view, name, value) {
    filters[name] = value;
    if (name === 'sectionId' && value) {
      Object.assign(filters, { q: '', state: '', category: '', mode: 'chapter' });
      view.search.value = '';
    }
    if (name === 'stage') filters.subject = '';
    if (name === 'stage' || name === 'subject') filters.bookId = '';
    if (['stage', 'subject', 'bookId'].includes(name)) filters.chapterId = '';
    if (['stage', 'subject', 'bookId', 'chapterId'].includes(name)) filters.sectionId = '';
    if (['stage', 'subject', 'bookId', 'chapterId', 'sectionId'].includes(name)) {
      filters.modelId = '';
      view.focusedModel = '';
    }
    if (['stage', 'subject', 'bookId', 'chapterId', 'sectionId'].includes(name)) filters.nodeId = '';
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

  const authoredGuideHeadings = {
    foundation: '大白话秒懂（基础帮）',
    methods: '原理图解与方法口诀（方法帮）',
    example: '左讲右例·教材经典例题精析（例题帮）',
    pitfalls: '常见挖坑对比（易错帮）'
  };

  function emphasizeKeywords(keywords) {
    const terms = [...new Set((keywords || []).filter(term => typeof term === 'string' && term.trim()))]
      .sort((a, b) => b.length - a.length);
    if (!terms.length) return escape;
    const escaped = terms.map(term => term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
    const pieces = new RegExp('(' + escaped.join('|') + ')', 'g');
    return value => String(value ?? '').split(pieces).map((part, index) => index % 2
      ? `<strong>${escape(part)}</strong>` : escape(part)).join('');
  }

  function studyGuideParts(card, reference) {
    const { foundation, methods, example, pitfalls, pitfallAnalysis = [], pitfallMnemonic } = card.studyGuide;
    const authoredExample = example.origin === 'authored';
    const explanation = methods.explanation || methods.similarity;
    const variables = methods.variables || [];
    const legacyKeywords = methods.similarity && !methods.explanation ? ['同种均匀', '足够小', '物体形状', '倒立的实像'] : [];
    const renderFoundation = emphasizeKeywords(foundation.keywords || legacyKeywords);
    const texts = {
      foundation: `<p class="kb-body-text kb-guide-principle">${renderFoundation(foundation.principle)}</p>
        <dl class="kb-guide-rules">${foundation.rules.map(({ title, body }) =>
          `<div><dt>${escape(title)}</dt><dd class="kb-body-text">${renderFoundation(body)}</dd></div>`).join('')}</dl>
        ${reference ? `<p class="kb-guide-source"><strong>教材定位</strong> ${reference}
          ${foundation.referenceNote ? `<span>${escape(foundation.referenceNote)}</span>` : ''}</p>` : ''}`,
      methods: `${card.svgDiagram ? '<figure class="kb-guide-diagram" data-kb-guide-diagram hidden></figure>' : ''}
        ${explanation ? `<p class="kb-body-text">${escape(explanation)}</p>` : ''}
        ${methods.formula || variables.length ? `<div class="kb-guide-formula">
          ${methods.formula ? `<p class="kb-body-text">${escape(methods.formula)}</p>` : ''}
          ${variables.length ? `<dl class="kb-guide-variables">${variables.map(({ label, description }) =>
            `<div><dt>${escape(label)}</dt><dd>${escape(description)}</dd></div>`).join('')}</dl>` : ''}</div>` : ''}
        ${methods.conditions ? `<p class="kb-body-text"><strong>适用条件</strong> ${escape(methods.conditions)}</p>` : ''}
        ${methods.applicationSteps?.length ? `<h4>三步解题通法</h4><ol>${methods.applicationSteps.map(step =>
          `<li class="kb-body-text"><strong>${escape(step.title)}</strong> ${escape(step.body)}</li>`).join('')}</ol>` : ''}
        ${methods.answerTemplate ? `<h4>答题模板</h4><p class="kb-body-text">${escape(methods.answerTemplate)}</p>` : ''}
        ${methods.mnemonic ? `<p class="kb-guide-recall kb-body-text"><strong>记法</strong> ${escape(methods.mnemonic)}</p>` : ''}`,
      example: `${authoredExample ? '<p class="kb-guide-example-origin">原创例题</p>'
        : card.motherSourceRef ? `<p class="kb-guide-source"><strong>母题出处</strong> ${escape(card.motherSourceRef)}</p>` : ''}
        <p class="kb-body-text kb-guide-stem">${escape(example.stem)}</p>
        ${example.options?.length ? `<ul>${example.options.map(option => `<li class="kb-body-text">${escape(option)}</li>`).join('')}</ul>` : ''}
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
    return texts;
  }

  function formulaLine(formula) {
    const raw = String(formula ?? '').trim();
    if (!raw) return '';
    const math = /^(?:\\\[|\\\(|\$\$?)/u.test(raw) ? raw : '\\[' + raw + '\\]';
    return '<div class="kb-formula-line">' + escape(math) + '</div>';
  }

  function guidedSolutionRows(steps, formulaMode) {
    return `<ol class="kb-guide-steps kb-deep-solution-rows${formulaMode ? ' kb-formula-rows' : ''}">${steps.map(({ title, body, comment, formula }) =>
      `<li class="kb-guide-pair"><div class="kb-guide-solution"><p><strong>${escape(title)}</strong></p>
        ${formulaMode ? formulaLine(formula) : ''}
        ${body ? `<p class="kb-body-text">${escape(body)}</p>` : ''}</div>
        ${comment ? `<aside class="kb-guide-comment" aria-label="老师批注"><strong>老师批注</strong>
          <p class="kb-body-text">${escape(comment)}</p></aside>` : ''}</li>`).join('')}</ol>`;
  }

  function formulaThoughtChain(links) {
    if (!links?.length) return '';
    return `<div class="kb-formula-thought"><h5>命题思维逻辑链</h5>
      <ol aria-label="命题思维逻辑链">${links.map((link, index) =>
        `<li>${index ? '<span class="kb-formula-arrow" aria-hidden="true">→</span>' : ''}<span>${escape(link)}</span></li>`).join('')}</ol></div>`;
  }

  function deepDiagram(figure, key) {
    return `<figure class="kb-guide-diagram kb-deep-figure"><figcaption>${escape(figure.title)}</figcaption>
      <div data-kb-deep-diagram="${key}" hidden></div></figure>`;
  }

  function deepLessonParts(deepDive, topics, formulaMode) {
    const { mindMap, knowledge, methodTable, diagrams, examples, errors = [] } = deepDive;
    const highlight = emphasizeKeywords(topics.flatMap(topic => topic.studyGuide.foundation.keywords || []));
    const renderKnowledge = formulaMode ? text => String(text ?? '').split(/(\$\$[\s\S]*?\$\$|\\\[[\s\S]*?\\\]|\\\([\s\S]*?\\\)|\$[^$\n]+?\$)/gu)
      .map((part, index) => index % 2 ? escape(part) : highlight(part)).join('') : highlight;
    const mnemonic = topics[0]?.studyGuide.pitfallMnemonic;
    return {
      foundation: `<div class="kb-deep-foundation">${deepDiagram(mindMap, 'mind-map')}
        <div class="kb-deep-knowledge">${knowledge.map(({ title, explanation, derivation, conditions }) => `<article>
          <h4>${escape(title)}</h4><p class="kb-body-text">${renderKnowledge(explanation)}</p>
          <p class="kb-body-text"><strong>推导</strong> ${renderKnowledge(derivation)}</p>
          <p class="kb-body-text"><strong>成立条件</strong> ${renderKnowledge(conditions)}</p></article>`).join('')}</div></div>`,
      methods: `${formulaMode ? '' : `<table class="kb-comparison kb-deep-table kb-deep-method-table" role="table"><caption>解题方法对照</caption><thead><tr>
        <th scope="col">方法</th><th scope="col">识别信号</th><th scope="col">操作步骤</th><th scope="col">边界条件</th></tr></thead>
        <tbody role="rowgroup">${methodTable.map(({ title, trigger, steps, boundary }) => `<tr role="row"><th scope="row" role="rowheader">${escape(title)}</th>
          <td role="cell"><span class="kb-deep-mobile-label" aria-hidden="true">识别信号</span>${escape(trigger)}</td>
          <td role="cell"><span class="kb-deep-mobile-label" aria-hidden="true">操作步骤</span><ol>${steps.map(step =>
            `<li><strong>${escape(step.title)}</strong> ${escape(step.body)}</li>`).join('')}</ol></td>
          <td role="cell"><span class="kb-deep-mobile-label" aria-hidden="true">边界条件</span>${escape(boundary)}</td></tr>`).join('')}</tbody></table>`}
        <div class="kb-deep-figures">${diagrams.map((figure, index) => deepDiagram(figure, 'method-' + index)).join('')}</div>`,
      example: `<div class="kb-deep-examples">${examples.map(example => `<article class="kb-deep-example" data-kb-deep-example="${escape(example.id)}">
        <header><h4>${escape(example.title)}</h4><span class="kb-tag">${escape(example.level)} · 原创例题</span></header>
        <p class="kb-body-text kb-guide-stem">${escape(example.stem)}</p>
        ${formulaMode ? formulaThoughtChain(example.thoughtChain) : ''}
        ${example.methods.map(method => `<div class="kb-deep-example-method"><h5>${escape(method.title)}</h5>${guidedSolutionRows(method.steps, formulaMode)}</div>`).join('')}
        ${example.comparison ? `<p class="kb-guide-recall kb-body-text"><strong>解法比较</strong> ${escape(example.comparison)}</p>` : ''}
        <div class="kb-guide-answer"><p class="kb-body-text"><strong>参考答案</strong> ${escape(example.answer)}</p>
          <p class="kb-body-text"><strong>采分点</strong> ${escape(example.scoring)}</p></div></article>`).join('')}</div>`,
      pitfalls: `${errors.length ? `<table class="kb-comparison kb-guide-comparison kb-deep-table kb-deep-pitfall-table">
        <caption>易错判断、正确结论与错因</caption><thead><tr><th scope="col">错误判断</th><th scope="col">正确结论</th></tr></thead>
        <tbody>${errors.map(({ trap, correct, reason }) => `<tr><td class="kb-body-text">${escape(trap)}</td>
          <td><p class="kb-body-text">${escape(correct)}</p><p class="kb-body-text kb-deep-pitfall-reason"><strong>错因</strong> ${escape(reason)}</p></td>
        </tr>`).join('')}</tbody></table>` : ''}
        ${mnemonic ? `<div class="kb-guide-recall"><h4>一句话避坑口诀</h4><p class="kb-body-text">${escape(mnemonic)}</p></div>` : ''}`
    };
  }

  function studyGuideMarkup(card, reference) {
    const texts = studyGuideParts(card, reference);
    const authoredExample = card.studyGuide.example.origin === 'authored';
    return `<div class="kb-study-guide" data-kb-study-guide>
      <nav class="kb-guide-nav" aria-label="教材帮栏目">${guideSections.map(([id, label]) =>
        `<button type="button" data-kb-guide-jump="${id}" aria-controls="kb-guide-${id}">${label}</button>`).join('')}</nav>
      ${guideSections.map(([id, , title]) => `<section class="kb-guide-section" id="kb-guide-${id}" data-guide-unit="${id}" aria-labelledby="kb-guide-title-${id}">
        <h3 id="kb-guide-title-${id}" tabindex="-1">${authoredExample ? authoredGuideHeadings[id] : title}</h3>${texts[id]}</section>`).join('')}</div>`;
  }

  function bindGuideNavigation(guide) {
    for (const button of guide.querySelectorAll('[data-kb-guide-jump]')) {
      const section = guide.querySelector('#' + button.getAttribute('aria-controls'));
      const heading = section.querySelector('h3');
      button.addEventListener('click', () => {
        heading.focus({ preventScroll: true });
        heading.scrollIntoView({ block: 'start' });
      });
    }
  }

  function bindStudyGuide(body, card) {
    const guide = body.querySelector('[data-kb-study-guide]');
    const diagram = guide.querySelector('[data-kb-guide-diagram]');
    if (diagram) inlineDiagram(card.svgDiagram, diagram, card.title, card.studyGuide.methods.diagramAlt);
    bindGuideNavigation(guide);
  }

  const lessonModules = [
    ['foundation', '知识梳理', '一、知识梳理'],
    ['methods', '重难点突破', '二、重难点突破'],
    ['example', '典型例题精讲', '三、典型例题精讲'],
    ['pitfalls', '易错易混点拨', '四、易错易混点拨']
  ];

  const modelLessonModules = [
    ...lessonModules.slice(0, 2),
    ['models', '应用模型', '三、知识应用 · 高频常考模型'],
    ['example', '典型例题精讲', '四、典型例题精讲'],
    ['pitfalls', '易错易混点拨', '五、易错易混点拨']
  ];

  function lessonHref(section, modelId) {
    const { stage, subjectKey, bookId, chapterId, sectionId, id } = section;
    const query = new URLSearchParams({ band: stage === 'art_culture' ? 'art' : stage, sub: subjectKey,
      bookId, chapterId, sectionId: sectionId || id });
    if (modelId) query.set('modelId', modelId);
    return '/knowledge?' + query;
  }

  function practiceButtons(rows, modelId, chapter = false) {
    const hasExams = rows.some(row => row.sourceKind === 'past_exam');
    const hasPractice = rows.some(row => row.sourceKind !== 'past_exam');
    const exam = modelId ? '直刷本模型真题' : chapter ? '刷本章关联真题' : '刷本节关联真题';
    const practice = modelId ? '刷本模型关联练习' : chapter ? '刷本章关联题目' : '刷本节关联题目';
    return [
      hasExams ? button(exam, 'practice-lesson', { primary: true, value: 'past_exam', modelId }) : '',
      hasPractice ? button(practice, 'practice-lesson', { primary: !hasExams, value: 'practice', modelId }) : ''
    ].join('');
  }

  function practiceList(rows) {
    return rows.length ? `<ul class="kb-lesson-question-list">${rows.slice(0, 5).map(row => {
      const label = row.sourceKind === 'past_exam' ? [row.paperYear, row.paperRegion, '真题'].filter(Boolean).join(' ')
        : row.sourceKind === 'original_practice' ? '原创模拟练习' : '题库练习';
      return `<li><span class="kb-tag">${escape(label)}</span> ${escape(row.stemPreview)}</li>`;
    }).join('')}</ul>${rows.length > 5 ? `<p class="kb-lesson-practice-count">已列出 5 道，共 ${count(rows.length)} 道</p>` : ''}` : '';
  }

  function authoredPracticeMarkup(items, fullLesson, formulaMode) {
    const exercises = Array.isArray(items) ? items.filter(item => item?.origin === 'authored') : [];
    if (!exercises.length) return '';
    return `<section class="kb-authored-practice" aria-label="站内原创练习"><strong>站内原创练习</strong>
      ${exercises.map(item => `<article class="kb-authored-exercise" data-kb-authored-exercise="${escape(item.id)}">
        <p class="kb-authored-title"><strong>${escape(item.title)}</strong></p>
        <p class="kb-body-text">${escape(item.stem)}</p>
        <details class="kb-authored-solution"><summary aria-label="${fullLesson ? '查看解答与老师批注' : '查看解答'} ${escape(item.title)}">${fullLesson ? '查看解答与老师批注' : '查看解答'}</summary>
          ${fullLesson ? guidedSolutionRows(item.steps || [], formulaMode) : `<ol class="kb-authored-steps">${(item.steps || []).map(step => `<li>
            <p class="kb-body-text"><strong>${escape(step.title)}</strong> ${escape(step.body)}</p>
            ${step.comment ? `<p class="kb-authored-comment kb-body-text">${escape(step.comment)}</p>` : ''}</li>`).join('')}</ol>`}
          <p class="kb-body-text"><strong>参考答案</strong> ${escape(item.answer)}</p>
          <p class="kb-body-text"><strong>采分点</strong> ${escape(item.scoring)}</p>
        </details></article>`).join('')}</section>`;
  }

  function pendingPractice(data) {
    return data.practiceAllowed && ['curated', 'chapter'].includes(data.practice?.match)
      ? (data.relatedQuestions || []).filter(row => typeof row.questionId === 'string' && row.questionId) : [];
  }

  function renderPendingLesson(view, data) {
    const { section } = data;
    const path = section.textbookPath || {};
    const locator = section.textbookRef || [path.edition || section.edition, path.volume || section.bookTitle,
      path.chapter || section.chapterTitle, path.section || section.title].filter(Boolean).join(' / ');
    const questions = pendingPractice(data);
    const chapterPractice = data.practice?.match === 'chapter';
    const canBrowse = data.practiceAllowed && Boolean(app().getSession());
    const subjectPath = '/qbank?' + new URLSearchParams({
      band: section.stage === 'art_culture' ? 'art' : section.stage, sub: section.subjectKey
    });
    view.resultTitle.textContent = '本节教材帮';
    view.countHost.textContent = '';
    view.pager.replaceChildren();
    view.results.innerHTML = `<article class="kb-pending-lesson" data-kb-pending-lesson aria-labelledby="kbPendingLessonTitle">
      <header class="kb-lesson-heading"><h3 id="kbPendingLessonTitle">${escape(section.title)}</h3>
        ${button('返回本章', 'lesson-back')}</header>
      <p class="kb-pending-notice" role="status">${reviewNotice}</p>
      <section class="kb-pending-block"><h4>教材定位</h4><p>${escape(locator)}</p>
        ${section.sourceUrl?.startsWith('https://') ? `<a href="${escape(section.sourceUrl)}" target="_blank" rel="noopener noreferrer">查看教材来源</a>` : ''}</section>
      ${view.cards.length ? `<section class="kb-pending-block"><h4>本节已有知识卡</h4><ul>
        ${view.cards.map(card => `<li class="kb-pending-card">${button(card.title, 'detail', { value: card.kbId })}
          ${card.plainDefinition ? `<p class="kb-body-text">${escape(card.plainDefinition)}</p>` : ''}</li>`).join('')}</ul></section>` : ''}
      ${questions.length ? `<section class="kb-pending-block"><h4>${chapterPractice ? '本章关联题目' : '本节关联题目'}</h4>
        <div class="kb-lesson-controls">${practiceButtons(questions, undefined, chapterPractice)}</div></section>`
        : canBrowse ? `<section class="kb-pending-block"><p>本节和本章暂未核验到关联题目。</p>
          <a class="kb-button" href="${escape(subjectPath)}">前往本学科题库</a></section>` : ''}</article>`;
    app().renderMath?.(view.results);
  }

  function modelMarkup(model, data, fullLesson, formulaMode) {
    const questions = data.practiceAllowed ? (model.questions || []) : [];
    return `<article class="kb-application-model" id="kb-model-${escape(model.id)}" data-kb-application-model="${escape(model.id)}">
      <h4 class="kb-application-title" tabindex="-1">${escape(model.title)}</h4>
      ${model.svgDiagram ? '<figure class="kb-guide-diagram" data-kb-model-diagram hidden></figure>' : ''}
      <h5>识别特征</h5><ul class="kb-model-triggers">${model.triggers.map(point => `<li>${escape(point)}</li>`).join('')}</ul>
      ${fullLesson && model.thinkingPath?.length ? `<div class="kb-deep-thinking"><h5>审题与推理路径</h5>
        <ol>${model.thinkingPath.map(step => `<li><strong>${escape(step.title)}</strong>
          ${formulaMode ? formulaLine(step.formula) : ''}
          ${step.body ? `<p class="kb-body-text">${escape(step.body)}</p>` : ''}</li>`).join('')}</ol></div>` : ''}
      <h5>核心结论</h5><p class="kb-guide-recall kb-body-text">${escape(model.conclusion)}</p>
      <h5>破题方法</h5><ol class="kb-model-method">${model.method.map(step =>
        `<li class="kb-body-text"><strong>${escape(step.title)}</strong>${step.body ? ' ' + escape(step.body) : ''}
          ${formulaMode ? formulaLine(step.formula) : ''}</li>`).join('')}</ol>
      ${questions.length ? `<div class="kb-model-practice">${practiceList(questions)}
        <div class="kb-lesson-controls">${practiceButtons(questions, model.id)}</div></div>` : ''}
      ${authoredPracticeMarkup(model.authoredPractice, fullLesson, formulaMode)}</article>`;
  }

  function pinLessonActions(view, reader) {
    const actions = reader.querySelector('.kb-lesson-actionbar-top');
    const chrome = document.querySelector('.shell-chrome');
    const position = () => {
      const top = chrome?.offsetHeight || 0;
      reader.style.setProperty('--kb-lesson-sticky-top', top + 'px');
      reader.style.setProperty('--kb-lesson-anchor-top', (top + actions.offsetHeight + 12) + 'px');
    };
    position();
    if (typeof ResizeObserver !== 'function') return;
    const observer = view.lessonLayout = new ResizeObserver(position);
    observer.observe(actions);
    if (chrome) observer.observe(chrome);
  }

  function renderLesson(view, data) {
    const { section, deepAccess } = data;
    const lesson = section.lessonGuide;
    const topics = deepAccess ? (lesson?.topics || []) : [];
    const models = deepAccess && Array.isArray(lesson?.models) ? lesson.models : null;
    const modules = models ? modelLessonModules : lessonModules;
    const fullLesson = Boolean(models && lesson.depth === 'full' && lesson.deepDive);
    const formulaMode = fullLesson && lesson.presentation === 'formula';
    const deepParts = fullLesson ? deepLessonParts(lesson.deepDive, topics, formulaMode) : {};
    const path = section.textbookPath || {};
    const reference = [path.edition || section.edition, path.volume || section.bookTitle, path.chapter || section.chapterTitle]
      .filter(Boolean).map(escape).join(' / ');
    const parts = fullLesson ? [] : topics.map(topic => studyGuideParts(topic, ''));
    const questions = data.practiceAllowed ? (data.relatedQuestions || []) : [];
    const modelQuestionIds = new Set((models || []).flatMap(model => (model.questions || []).map(row => row.questionId)));
    const extraQuestions = questions.filter(row => !modelQuestionIds.has(row.questionId));
    const actions = data.trial ? '' : `<nav class="kb-lesson-actionbar kb-lesson-controls${models ? ' kb-lesson-actionbar-top' : ''}" aria-label="本节导出与练习">
      ${button(models ? '导出本节讲义 (.docx)' : '导出本节 Word (.docx)', 'export-lesson')}
      ${button(models ? '导出整章讲义 (.docx)' : '导出本章 Word (.docx)', 'export-lesson-chapter')}
      ${practiceButtons(questions)}</nav>`;
    view.resultTitle.textContent = '本节教材帮';
    view.countHost.textContent = '';
    view.pager.replaceChildren();
    view.results.innerHTML = `<article class="kb-lesson" data-kb-lesson${models ? ' data-kb-model-lesson' : ''}${fullLesson ? ' data-kb-full-lesson' : ''}${formulaMode ? ' data-kb-formula-lesson' : ''} aria-labelledby="kbLessonTitle">
      <header class="kb-lesson-heading"><p class="kb-breadcrumb">${reference}</p><h3 id="kbLessonTitle">${escape(section.title)}</h3>
        <div class="kb-lesson-controls">${button('返回本章', 'lesson-back')}</div></header>
      ${trialAccess()?.badge(data.trial) || ''}
      ${topics.length ? `${models ? actions : ''}${lesson.overview ? `<p class="kb-lesson-overview kb-body-text">${escape(lesson.overview)}</p>` : ''}
        ${section.textbookRef ? `<p class="kb-guide-source"><strong>教材定位</strong> ${escape(section.textbookRef)}</p>` : ''}
        <div class="kb-study-guide" data-kb-study-guide${models ? ' data-kb-model-guide' : ''}>
          <nav class="kb-guide-nav" aria-label="本节讲解导航">${modules.map(([key, label]) =>
            `<button type="button" data-kb-guide-jump="${key}" aria-controls="kb-lesson-${key}">${label}</button>`).join('')}</nav>
          ${modules.map(([key, , label]) => `<section class="kb-guide-section" id="kb-lesson-${key}"
            data-guide-unit="${key}" aria-labelledby="kb-lesson-title-${key}"><h3 id="kb-lesson-title-${key}" tabindex="-1">${label}</h3>
            ${key === 'models' ? `${fullLesson ? `<nav class="kb-deep-model-index" aria-label="应用模型目录"><ul>
              ${models.map(model => `<li><a data-kb-model-jump="${escape(model.id)}" href="${escape(lessonHref(section, model.id))}">${escape(model.title)}</a></li>`).join('')}
              </ul></nav>` : ''}${models.map(model => modelMarkup(model, data, fullLesson, formulaMode)).join('')}`
              : fullLesson ? deepParts[key] : topics.map((topic, index) => `<div class="kb-lesson-topic" data-kb-lesson-topic="${index}">
                <h4 class="kb-lesson-topic-title">${escape(topic.title)}</h4>${parts[index][key]}</div>`).join('')}</section>`).join('')}
        </div>
        ${extraQuestions.length ? `<section class="kb-lesson-practice" aria-label="本节关联题目">${practiceList(extraQuestions)}</section>` : ''}
        ${models ? '' : actions}` : `<p class="kb-muted">${escape(lockedAccessMessage(deepAccess ? '' : data.accessReason, '讲解'))}</p>
        ${lockedActionControls(deepAccess ? '' : data.accessReason)}`}</article>`;
    if (!topics.length) return;
    if(!data.trial&&window.ClassroomKit) {
      const kit=window.ClassroomKit;
      const host=view.results.querySelector('.kb-lesson-heading');
      kit.mount(host,section.title,kit.lessonItems(lesson,section.title));
    }
    if (models && !data.trial) pinLessonActions(view, view.results.querySelector('[data-kb-lesson]'));
    const guide = view.results.querySelector('[data-kb-study-guide]');
    for (const block of guide.querySelectorAll('#kb-lesson-methods [data-kb-lesson-topic]')) {
      const topic = topics[Number(block.dataset.kbLessonTopic)];
      const diagram = block.querySelector('[data-kb-guide-diagram]');
      if (diagram) inlineDiagram(topic.svgDiagram, diagram, topic.title, topic.studyGuide.methods.diagramAlt);
    }
    for (const model of models || []) {
      const card = guide.querySelector(`[data-kb-application-model="${CSS.escape(model.id)}"]`);
      const diagram = card?.querySelector('[data-kb-model-diagram]');
      if (diagram) inlineDiagram(model.svgDiagram, diagram, model.title, model.diagramAlt);
      if (filters.modelId === model.id && view.focusedModel !== model.id && card) {
        view.focusedModel = model.id;
        requestAnimationFrame(() => {
          if (!card.isConnected) return;
          card.querySelector('h4').focus({ preventScroll: true });
          card.scrollIntoView({ block: 'start' });
        });
      }
    }
    if (fullLesson) {
      const { mindMap, diagrams } = lesson.deepDive;
      inlineDiagram(mindMap.svgDiagram, guide.querySelector('[data-kb-deep-diagram="mind-map"]'), mindMap.title, mindMap.diagramAlt);
      diagrams.forEach((figure, index) => inlineDiagram(figure.svgDiagram,
        guide.querySelector(`[data-kb-deep-diagram="method-${index}"]`), figure.title, figure.diagramAlt));
      guide.addEventListener('click', event => {
        const link = event.target.closest('[data-kb-model-jump]');
        if (!link || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        const model = document.getElementById('kb-model-' + link.dataset.kbModelJump);
        if (!model) return;
        event.preventDefault();
        filters.modelId = view.focusedModel = link.dataset.kbModelJump;
        model.querySelector('h4')?.focus({ preventScroll: true });
        model.scrollIntoView({ block: 'start' });
        history.replaceState(history.state, '', link.href);
      });
    }
    bindGuideNavigation(guide);
    app().renderMath?.(view.results);
  }

  function startLessonPractice(view, source, modelId) {
    const data = view.lesson;
    if (!data?.practiceAllowed) return;
    const { section } = data;
    const model = section.lessonGuide?.models?.find(row => row.id === modelId);
    if (modelId && !model) return;
    const rows = data.fallback ? pendingPractice(data) : (model ? model.questions : data.relatedQuestions) || [];
    const questions = rows.filter(row => (row.sourceKind === 'past_exam') === (source === 'past_exam'));
    const ids = questions.map(row => row.questionId).filter(Boolean);
    if (!ids.length) return;
    const opened = window.MingshiV2Modules.ModuleQbank?.openScope({
      stage: data.practice?.stage || section.stage, subjectKey: section.subjectKey, questionIds: ids,
      scopeLabel: (data.fallback && data.practice?.match === 'chapter' ? section.chapterTitle : model?.title || section.title) + ' · 关联练习',
      lessonHref: lessonHref(section, modelId)
    });
    if (!opened) app().toast('当前账号无法进入关联练习。', 'warn');
  }

  function sourceBadge(reference) {
    return reference ? `<span class="textbook-source-badge">${escape(reference)}</span>` : '';
  }

  function detailHeader(card, showGuide) {
    const path = card.textbookPath;
    const levels = path ? [path.edition, path.volume, path.chapter, path.section] : [card.bookTitle, card.chapterTitle, card.sectionTitle];
    return `<p class="kb-breadcrumb">${[stageNames[card.stage], ...levels].filter(Boolean).map(escape).join(' / ')}</p>
      <h2 id="kbDrawerTitle">${escape(card.title)}</h2><div class="kb-card-tags">${cardBadge(card.category, card.state)}${showGuide ? '' : sourceBadge(card.textbookRef)}</div>`;
  }

  function renderDetail(view, dialog, data) {
    const card = data.card;
    const deep = data.deepAccess;
    const canSaveState = data.canSaveState;
    const showGuide = Boolean(deep && card.studyGuide);
    const authoredExample = showGuide && card.studyGuide.example.origin === 'authored';
    const independentCard = Boolean(card.sectionId) || authoredExample;
    const canExportGuide = showGuide && card.canExportStudyGuide === true;
    const motherQuestionId = showGuide && !authoredExample && data.practiceAllowed ? card.motherQuestionId : '';
    const questions = data.relatedQuestions || [];
    const linkedQuestionIds = questions.map(row => row.questionId).filter(Boolean);
    const curatedPractice = data.practice?.match === 'curated';
    const chapterPractice = data.practice?.match === 'chapter';
    const canPractice = Boolean(data.practiceAllowed && (linkedQuestionIds.length || motherQuestionId));
    const reference = !data.trial && /^https:\/\//iu.test(card.sourceUrl || '')
      ? `<a href="${escape(card.sourceUrl)}" target="_blank" rel="noopener noreferrer">${escape(card.textbookRef)}</a>` : escape(card.textbookRef);
    dialog.classList.toggle('kb-drawer-study-guide', showGuide);
    dialog.querySelector('.kb-drawer-heading').innerHTML = detailHeader(card, showGuide);
    const body = dialog.querySelector('.kb-drawer-body');
    body.innerHTML = `${trialAccess()?.badge(data.trial) || ''}${showGuide ? studyGuideMarkup(card, reference) : `<section><h3>大白话秒懂</h3><p class="kb-body-text">${escape(card.plainDefinition)}</p></section>
      ${reference ? `<section><h3>教材定位</h3><p>${reference}</p></section>` : ''}`}
      ${deep ? `
        ${showGuide ? '' : `${card.formulaOrTemplate ? `<section><h3>${card.category === '答题模板' ? '答题步骤与采分点' : '公式推导与二级结论'}</h3><p class="kb-body-text">${escape(card.formulaOrTemplate)}</p></section>` : ''}
        ${card.svgDiagram ? '<section class="kb-diagram" hidden><h3>原理图解</h3><figure></figure></section>' : ''}
        ${comparisons(card.trapComparison)}`}
        ${questions.length && (!independentCard || canPractice) ? `<section><h3>${independentCard ? '关联拓展练习' : chapterPractice ? '同章关联母题' : '本考点关联母题'} · ${count(data.relatedQuestionCount)} 道</h3>
          ${chapterPractice && !independentCard ? '<p>本考点暂无母题，已定位到同章的关联母题。</p>' : ''}<ol class="kb-practice-list">${questions.slice(0, 4).map(row => `<li>${escape(row.stemPreview)}</li>`).join('')}</ol></section>` : ''}
        ${canSaveState ? `<section><form class="kb-note"><label for="kbPersonalNote">我的笔记</label><textarea id="kbPersonalNote" name="note" maxlength="3000" rows="3" placeholder="记下解题思路或易错提醒">${escape(card.state?.note || '')}</textarea>
          <button type="submit" class="kb-button">保存笔记</button><span role="status" data-kb-note-status></span></form></section>` : ''}`
      : `<section class="kb-lock"><p>${escape(lockedAccessMessage(data.accessReason, '知识卡'))}</p>
        ${app().getSession() ? (app().getSession().role === 'student' && ['membership_scope_required', 'membership_required', 'membership_archived'].includes(data.accessReason)
          ? '<a class="kb-button kb-primary" href="/student?redeem=1">查看或开通权益</a>' : '')
          : button('登录查看完整知识卡', 'login', { primary: true })}</section>`}
      ${data.trial && card.plainDefinition ? `<details class="kb-self-test"><summary>自测 · 试着说出「${escape(card.title)}」的要点</summary>
        <p class="kb-body-text">${escape(card.plainDefinition)}</p>${card.formulaOrTemplate ? `<p class="kb-body-text">${escape(card.formulaOrTemplate)}</p>` : ''}</details>` : ''}`;
    if(showGuide&&!data.trial&&window.ClassroomKit){
      const actions=document.createElement('div');
      body.prepend(actions);
      window.ClassroomKit.mount(actions,card.title,window.ClassroomKit.lessonItems({topics:[card]},card.title));
    }
    if (showGuide) bindStudyGuide(body, card);
    else if (deep && card.svgDiagram) {
      const diagram = body.querySelector('.kb-diagram');
      inlineDiagram(card.svgDiagram, diagram.querySelector('figure'), card.title);
      diagram.hidden = !diagram.querySelector('svg');
    }
    app().renderMath?.(body);

    const controls = dialog.querySelector('.kb-drawer-actions');
    function drawControls() {
      const practiceLabel = independentCard ? '关联拓展刷题' : motherQuestionId ? '练习本卡母题'
        : chapterPractice ? '刷本章关联母题' : '立即刷本考点母题';
      controls.innerHTML = `
        ${!independentCard || canPractice ? button(practiceLabel, 'practice', { primary: true, disabled: !canPractice }) : ''}
        ${askButton(card)}
        ${canSaveState ? button(card.state?.mastered ? '已掌握' : '标记已掌握', 'mastered', { pressed: Boolean(card.state?.mastered) }) : ''}
        ${canSaveState ? button(card.state?.review ? '已加入重点复习' : '加入重点复习', 'review', { pressed: Boolean(card.state?.review) }) : ''}
        ${deep && !data.trial ? button(canExportGuide ? '导出本卡 Word (.docx)' : '导出本章讲义 (.docx)', 'export') : ''}`;
      if (!canPractice && deep && !independentCard) {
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
        sectionId: card.sectionId, ...(canExportGuide || card.sectionId ? { bookId: card.bookId } : {}),
        ...(canExportGuide ? { kbId: card.kbId } : {}) });
      if (action === 'practice' && canPractice) {
        const allQuestions = Number(data.relatedQuestionCount) > questions.length && data.practice?.nodeId;
        const practiceScope = curatedPractice ? { questionIds: linkedQuestionIds } : motherQuestionId ? { questionIds: [motherQuestionId] }
          : allQuestions ? (chapterPractice ? { chapterId: data.practice.nodeId } : { nodeId: data.practice.nodeId })
            : { questionIds: linkedQuestionIds };
        const opened = window.MingshiV2Modules.ModuleQbank.openScope({ stage: data.practiceStage || data.practice?.stage || card.stage,
          subjectKey: card.subjectKey, motherOnly: !curatedPractice, ...practiceScope,
          scopeLabel: independentCard ? `${card.title} · 关联拓展练习`
            : chapterPractice && !motherQuestionId ? `${card.chapterTitle} · 同章母题` : `${card.title} · 关联母题` });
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
      subject: card.subjectKey, node: card.sectionId ? card.nodeId || ''
        : filters.nodeId || (filters.chapterId ? card.chapterId : card.nodeId || card.chapterId) });
    if (row || linked) window.CommandPalette?.bindDetail(dialog, row ? linkTarget(row) : linked);
    if (window.WYJMotion) window.WYJMotion.openDrawer(dialog, opener);
    else dialog.showModal();
    try {
      const data = await request('detail', { kbId, trialStage: linked?.band === 'art' ? 'art' : artTrialStage() }, { upgradeOnLocked: false });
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
      trialAccess()?.openForError(err, { trackBand: linked?.band || artTrialStage() || filters.stage });
      const body = dialog.querySelector('.kb-drawer-body');
      body.innerHTML = `<p role="alert">${[401,402,403].includes(err.status)?'当前账号无权查看这张卡。':'知识卡暂时无法读取。'}</p>${button('重新加载', 'reload')}`;
      body.querySelector('button').onclick = () => openDetail(view, kbId, opener);
    }
  }

  async function exportManual(trigger, { stage, subject, bookId, chapterId, sectionId, kbId, lessonGuide }) {
    if (!app().getSession()) return app().openLogin();
    if (app().getSession().role === 'parent') return app().toast('知识库讲义可由学员、授课老师和教务管理员导出。', 'warn');
    try {
      await window.MingshiDownloads.exportDocx({ docType: 'kb_chapter_manual', stage, subject,
        ...(bookId ? { bookId } : {}), ...(chapterId ? { chapterId } : {}), ...(sectionId ? { sectionId } : {}), ...(kbId ? { kbId } : {}), ...(lessonGuide ? { lessonGuide: true } : {})
      }, { triggerBtn: trigger, loadingText: '正在生成 Word…' });
    } catch (_) {
      // The shared downloads center presents generation and download errors.
    }
  }

  async function handleAction(view, event) {
    const trigger = event.target.closest('[data-kb-action]');
    if (!trigger) return;
    const { kbAction: action, kbValue: value } = trigger.dataset;
    if (action.startsWith('tree-') && !view.wide.matches && trigger.closest('.kb-tree') && ['tree-section', 'tree-chapter', 'tree-book'].includes(action)) {
      const drawer = view.tree.closest('details');
      drawer.open = false;
      drawer.querySelector('summary').focus({ preventScroll: true });
    }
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
      case 'tree-section': {
        filters.bookId = trigger.dataset.kbBook;
        filters.chapterId = trigger.dataset.kbChapter;
        return setFilter(view, 'sectionId', value);
      }
      case 'mode': {
        if (filters.mode === value) return;
        filters.mode = value;
        if (value === 'handbook' && !handbookCategories.includes(filters.category)) filters.category = '';
        renderFilters(view);
        return void loadList(view);
      }
      case 'clear':
        if (!await window.MrxuDialogs.confirmReset(trigger, 'knowledge') || !active(view)) return;
        Object.assign(filters, { bookId: '', chapterId: '', nodeId: '', q: '', category: '', state: '' });
        view.search.value = '';
        view.search.focus();
        return setFilter(view, 'subject', '');
      case 'more': return void loadList(view, true);
      case 'reload': return void loadList(view);
      case 'reload-catalog': return void loadCatalog(view);
      case 'export': return void exportManual(trigger, filters);
      case 'export-lesson':
      case 'export-lesson-chapter': {
        const section = view.lesson?.section;
        const lessonScope = section ? { stage: section.stage, subject: section.subjectKey,
          bookId: section.bookId, chapterId: section.chapterId, sectionId: section.id } : filters;
        return void exportManual(trigger, { ...lessonScope,
          ...(action === 'export-lesson-chapter' ? { sectionId: '' } : {}), lessonGuide: true });
      }
      case 'lesson-back': {
        const section = view.lesson?.section;
        if (section) {
          filters.bookId = section.bookId;
          filters.chapterId = section.chapterId;
        }
        return setFilter(view, 'sectionId', '');
      }
      case 'lesson-login': return app().openLogin();
      case 'practice-lesson': return startLessonPractice(view, value, trigger.dataset.kbModel);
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
      const textbook = textbookScopeFromLocation();
      Object.assign(filters, { stage: entry.band === 'art' ? 'senior' : entry.band, subject: entry.sub,
        ...textbook, nodeId: textbook.chapterId ? '' : entry.node, q: '', category: '', state: '', mode: 'chapter' });
    }
    root.innerHTML = `<section class="kb-hub" aria-labelledby="kbHubTitle">
      <header class="kb-hero"><div><h1 id="kbHubTitle" tabindex="-1">全科知识库中心</h1>
        <p>沿教材目录查看概念、方法和完整例题。</p></div><label class="kb-query"><span>全文检索</span>
        <input type="search" maxlength="80" placeholder="试搜 导数、缘木求鱼、原因类" aria-label="检索知识卡" spellcheck="false"></label></header>
      <div class="kb-library-banner" role="region" aria-label="全部资料与必背古诗文快捷入口">
        <div class="kb-library-banner-copy">
          <strong>资料目录（含《必背古诗文（72篇）》）</strong>
          <span>集中查阅全部整套资料、72篇必背古诗文原文与默写、精品讲义与试卷。</span>
        </div>
        <div class="kb-library-banner-actions">
          <a class="kb-button kb-primary" href="/content-library">查看全部整体资料（1,653份）</a>
          <a class="kb-button" href="/content-library?q=72%E7%AF%87%E5%BF%85%E8%83%8C%E5%8F%A4%E8%AF%97%E6%96%87">必背古诗文（72篇）</a>
        </div>
      </div>
      <dl class="kb-metrics" aria-label="知识库统计"></dl>
      <div class="kb-library">
        <details class="kb-directory"><summary><span>教材目录</span><span class="kb-toggle-hint" aria-hidden="true"></span></summary>
          <div class="kb-index-search">
            <input type="search" data-kb-index maxlength="60" aria-label="筛选教材目录" aria-controls="kbIndexTree" autocomplete="off" spellcheck="false">
            <small data-kb-found role="status"></small>
          </div><nav class="kb-tree" id="kbIndexTree" aria-label="教材目录"></nav></details>
        <section class="kb-browser" aria-label="教材知识浏览">
          <div class="kb-facets" aria-label="按教材范围筛选"></div>
          <div class="kb-view-controls"></div>
          <div class="kb-results-bar"><h2 data-kb-result-title>知识卡</h2><span class="kb-result-count" role="status" aria-live="polite"></span><div class="kb-export"></div></div>
          <div class="kb-results"></div><div class="kb-pager"></div>
        </section>
      </div></section>`;
    const host = root.querySelector('.kb-hub');
    const directory = host.querySelector('.kb-directory');
    const wide = window.matchMedia('(min-width: 791px)');
    const updateDirectory = () => { directory.open = wide.matches; };
    updateDirectory();
    wide.addEventListener?.('change', updateDirectory);
    const find = name => host.querySelector(`.kb-${name}`);
    const view = mounted = { actor, canSaveState: false, host, wide, updateDirectory, search: find('query').querySelector('input'), metrics: find('metrics'),
      tree: find('tree'), index: host.querySelector('[data-kb-index]'), found: host.querySelector('[data-kb-found]'), facetControls: find('facets'), viewControls: find('view-controls'), exportHost: find('export'),
      countHost: find('result-count'), resultTitle: host.querySelector('[data-kb-result-title]'), results: find('results'),
      pager: find('pager'), catalogSequence: 0, listSequence: 0,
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
    const narrowIndex = event => { if (!event.isComposing) filterDirectory(view); };
    view.index.addEventListener('input', narrowIndex);
    view.index.addEventListener('compositionend', narrowIndex);
    view.index.addEventListener('keydown', event => {
      if (event.isComposing) return;
      if (event.key === 'Escape' && view.index.value) {
        event.preventDefault();
        event.stopPropagation();
        view.index.value = '';
        filterDirectory(view);
      } else if (event.key === 'ArrowDown' || event.key === 'Enter') {
        const first = [...view.tree.querySelectorAll('button')].find(node => node.getClientRects().length);
        if (!first) return;
        event.preventDefault();
        if (event.key === 'Enter' && view.index.value) first.click();
        else first.focus();
      }
    });
    view.search.addEventListener('input', queueSearch);
    view.search.addEventListener('compositionend', queueSearch);
    view.search.addEventListener('keydown', event => {
      if (event.key === 'Enter' && !event.isComposing) void loadList(view);
    });
    renderFilters(view);
    renderTree(view);
    renderMetrics(view);
    syncFilters();
    void loadCatalog(view).then(() => {
      if (active(view) && !view.listSequence) void loadList(view);
    });
    if (filters.sectionId || filters.nodeId) void loadList(view);
    else view.results.innerHTML = '<p class="kb-muted" role="status">正在读取教材目录…</p>';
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
    applyLinkedScope(mounted, { band: state.band, subject: state.sub, node: state.node, ...textbookScopeFromLocation() });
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
    view.wide.removeEventListener?.('change', view.updateDirectory);
    clearTimeout(view.searchTimer);
    view.lessonLayout?.disconnect();
    view.dialog?.close();
    view.dialog?.remove();
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleKnowledge = { render, unmount, openLinkedDetail, restoreLocation, renderSharedCard, authoredPracticeMarkup };
})();
