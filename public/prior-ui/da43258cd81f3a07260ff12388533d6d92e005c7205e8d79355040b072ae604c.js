(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const escape = value => api().escapeHtml(value);
  const path = '/api/v1/art-100d';
  const cache = () => window.MingshiV2Components.StudentTaskCache;
  const review = () => window.MingshiV2Components.ArtReview;
  const views = new WeakMap();
  const lightLabels = { pending: '灰灯 · 未过关评估', green: '绿灯 · 已过关', yellow: '黄灯 · 待巩固', red: '红灯 · 需重默' };
  const modes = { type: '在线填空', pen: '平板手写', paper: '查看纸卷' };

  const request = (route, body) => api().requestJson(path + route, {
    ...(body ? { method: 'POST', body, timeoutMs: route === '/submit' ? 180000 : 60000 } : {}), upgradeOnLocked: false
  });
  const button = (label, attributes, primary = false) =>
    `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" ${attributes}>${label}</button>`;
  const icon = (name, size = 22) => window.MrxuIcons?.icon(name, size) || '';

  function eligible(state, session) {
    return session?.role === 'student' && Boolean(session.studentId) && !session.trial && !state?.scenePreview && (
      ['art', 'art_culture'].includes(session.gradeBand) || session.stage === 'art_culture' ||
      [session.user_scene, session.learnerCategory, state?.sceneCategory].includes('art_full') ||
      session.subscriptions?.some(subscription => subscription.allowedBand === 'art')
    );
  }

  function labelDay(slot) {
    if (slot?.dayIndex) return `第 ${slot.week} 周 · 课程日 Day ${slot.dayIndex}${slot.dayIndex > 100 ? ' · 高频复盘' : ''}`;
    if (slot?.finished) return '一轮知识卡排期已结束';
    if (slot?.rest) return `第 ${slot.week} 周 · 周一休息／自主复盘`;
    return '每周六天过关，周一休息／自主复盘';
  }

  function renderMath(target, attempts = 12) {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(target, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false, strict: false
      });
    } else if (attempts && target.isConnected) {
      setTimeout(() => { if (target.isConnected) renderMath(target, attempts - 1); }, 200);
    }
  }

  function mount(host, state, session, options = {}) {
    if (!host) return false;
    const previous = views.get(host);
    const allowed = eligible(state, session);
    if (allowed && previous?.owner === session.studentId) return true;
    previous?.dialog?.close();
    views.delete(host);
    host.replaceChildren();
    host.hidden = !allowed || options.compact;
    if (!allowed) return false;

    const view = { owner: session.studentId, host, calendar: null, error: '', loading: false, dialog: null, ...options };
    views.set(host, view);
    host.onclick = event => {
      const opener = event.target.closest('[data-art100d-open]');
      const action = opener?.dataset.art100dOpen;
      if (action === 'retry') void loadCalendar(view);
      else if (action && view.calendar) openDialog(view, action, opener);
    };
    void loadCalendar(view).then(() => resumeQuiz(view)).finally(() => view.onResumeChecked?.());
    if (!view.compact && new URLSearchParams(window.location.search).get('task') === 'art-100d') {
      requestAnimationFrame(() => { if (views.get(host) === view) host.scrollIntoView({ block: 'start' }); });
    }
    return true;
  }

  function renderCard(view) {
    if (views.get(view.host) !== view) return;
    if (view.compact) return view.onCalendar?.(view.calendar, view.error, view.errorStatus);
    const wasFocused = view.host.contains(document.activeElement) ? document.activeElement.dataset.art100dOpen : '';
    const calendar = view.calendar;
    const current = calendar?.current;
    const sealed = calendar?.calendar.filter(slot => slot.sealed).length || 0;
    const days = calendar?.calendar.filter(slot => slot.dayIndex).length || 120;
    const restDay = current?.dayIndex ? ` · 本周休息日 ${current.restDate || '周一'}` : '';
    const text = view.error || (view.loading ? '正在读取统一排期…' :
      `${labelDay(current)}${restDay} · 已点亮 ${sealed}/${days} 天`);
    const activeActions = current?.dayIndex && !current.rest
      ? `${button('今日背诵（老师版）', 'data-art100d-open="recite"')}${button('开始闭卷过关（学生版）', 'data-art100d-open="test"', true)}` : '';
    view.host.innerHTML = `<section class="art100d-card" aria-labelledby="art100d-title">
      <div><h2 id="art100d-title">① 知识背诵过关</h2><p role="status">${escape(text)}</p></div>
      <div class="art100d-actions">${view.error ? button('重试', 'data-art100d-open="retry"') : calendar ?
        `${activeActions}${button('过关日历', 'data-art100d-open="calendar"')}` : ''}</div>
    </section>`;
    if (wasFocused) view.host.querySelector(`[data-art100d-open="${wasFocused}"]`)?.focus({ preventScroll: true });
  }

  function loadCalendar(view) {
    if (view.loading) return view.loading;
    view.error = '';
    view.errorStatus = 0;
    view.loading = fetchCalendar(view);
    return view.loading;
  }

  async function fetchCalendar(view) {
    view.loading = true;
    if (!view.calendar) renderCard(view);
    try {
      view.calendar = await request('/enroll', {});
    } catch (error) {
      view.errorStatus = error.status;
      view.error = error.message || '排期暂时无法读取。';
    } finally {
      view.loading = false;
      renderCard(view);
    }
  }

  function openDialog(view, action, opener) {
    if (view.dialog?.open) return;
    // A native close event is queued. Never leave its title alongside the next card.
    view.dialog?.remove();
    const dialog = document.createElement('dialog');
    const ui = { view, dialog, pane: 'calendar', stage: action === 'recite' ? 'recite' : 'test',
      allowRecite: action === 'recite', mode: 'type', group: '', aids: 'highlight',
      selection: 0, data: null, drafts: new Map(), requestId: 0, studyIndex: 0, studyBack: false };
    const focusAction = opener?.dataset.art100dOpen;
    dialog.className = 'art100d-dialog art100d-knowledge-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'art100d-dialog-title');
    dialog.innerHTML = `<header class="art100d-dialog-header"><div><h2 id="art100d-dialog-title">知识背诵过关</h2>
      <p class="art100d-meta" data-art100d-caption></p><p class="art100d-dialog-status" data-art100d-status role="status"></p></div>${button('关闭', 'data-art100d-close')}</header>
      <div class="art100d-dialog-body" data-art100d-body></div>`;
    const finishClose = () => {
      if (ui.closed) return;
      ui.closed = true;
      dialog.remove();
      if (view.dialog !== dialog) return;
      view.dialog = null;
      if (opener?.isConnected) opener.focus();
      else if (focusAction && views.get(view.host) === view) view.host.querySelector(`[data-art100d-open="${focusAction}"]`)?.focus();
    };
    ui.close = () => {
      if (dialog.open) dialog.close();
      finishClose();
    };
    dialog.onclose = finishClose;
    dialog.oncancel = event => {
      if (event.defaultPrevented) return;
      event.preventDefault();
      ui.close();
    };
    dialog.onclick = event => handleClick(ui, event);
    if (view.compact && action === 'recite') addStudySwipe(ui);
    document.body.append(dialog);
    view.dialog = dialog;
    dialog.showModal();
    if (action === 'calendar') renderDialog(ui);
    else if (action === 'review') void loadPanel(ui, 'review');
    else void loadPanel(ui, 'day', action, view.calendar.current.dayIndex);
  }

  function status(ui, message = '', error = false) {
    const target = ui.dialog.querySelector('[data-art100d-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', error);
  }

  async function loadPanel(ui, pane, stage = 'test', selection = ui.selection, keepGroup = false) {
    const previousGroup = keepGroup ? activeGroup(ui) : null;
    ui.pane = pane;
    ui.stage = stage;
    ui.selection = selection;
    ui.group = '';
    const id = ++ui.requestId;
    const route = pane === 'day' ? `/day?day=${selection}&stage=${stage}` : '/review?queue=1&stage=recite';
    const shared = ui.view.compact && pane === 'day' && stage !== 'recite' ? cache() : null;
    ui.data = shared?.peek(path + route) || null;
    ui.pending = !ui.data;
    if (ui.pending) renderDialog(ui);
    try {
      const data = ui.data || await (shared ? shared.read(path + route) : request(route));
      if (!ui.dialog.open || id !== ui.requestId) return;
      ui.data = data;
      if (stage === 'recite') ui.studyKey = '';
      ui.pending = false;
      if (previousGroup) {
        const match = activeGroups(ui)?.findIndex(entry => (entry.subjectKey || entry.key) === (previousGroup.subjectKey || previousGroup.key) &&
          entry.dayIndex === previousGroup.dayIndex);
        if (match >= 0) ui.group = String(match);
      }
      status(ui);
      renderDialog(ui, true);
    } catch (error) {
      if (ui.dialog.open && id === ui.requestId) {
        ui.pending = false;
        renderDialog(ui);
        status(ui, error.message || '读取失败，请重试。', true);
      }
    }
  }

  function coverage(subjects = []) {
    const labels = subjects.map(item => item.label).filter(Boolean).join('、');
    return `<p class="art100d-meta">${labels ? '背诵范围为' + escape(labels) + '。' : '暂无可用的背诵科目。'}物理、化学、生物暂未提供背诵卡，不计入背诵通关。</p>`;
  }

  function calendarMarkup(calendar) {
    const weeks = new Map();
    for (const slot of calendar.calendar) {
      if (!weeks.has(slot.week)) weeks.set(slot.week, []);
      weeks.get(slot.week).push(slot);
    }
    const restNote = calendar.current?.rest ? ' 今天可在错题复盘中补消本周的红、黄灯。' : '';
    return `${coverage(calendar.subjects)}<p class="art100d-meta">前 100 个学习日学新卡，Day 101–120 复盘高频考点。周一休息与错题复盘。${restNote}</p>
      <div class="art100d-calendar">${[...weeks].map(([week, slots]) => `<section class="art100d-week"><h3>第 ${week} 周</h3>${slots.map(slot => {
        const isToday = slot.date === calendar.today;
        const date = escape(slot.date.slice(5));
        const current = isToday ? 'aria-current="date"' : '';
        if (slot.rest && !isToday) return `<span class="art100d-rest-label">周一休息<small>${date}</small></span>`;
        if (slot.rest) return `<button type="button" data-open-review ${current}>周一复盘<small>${date}</small></button>`;
        return `<button type="button" data-calendar-day="${slot.dayIndex}" data-sealed="${Boolean(slot.sealed)}" ${current} ${calendar.current?.rest ? 'disabled' : ''}
          aria-label="${escape(`${slot.date}，Day ${slot.dayIndex}${slot.sealed ? '，已点亮通关印章' : ''}`)}">Day ${slot.dayIndex}<small>${date}${slot.sealed ? ' ✓' : ''}</small></button>`;
      }).join('')}</section>`).join('')}</div>`;
  }

  function badge(progress = {}) {
    const light = Object.hasOwn(lightLabels, progress.light) ? progress.light : 'pending';
    const score = light === 'pending' || !progress.total ? '' : ` ${progress.correct}/${progress.total} 正确`;
    return `<span class="art100d-badge is-${light}">${lightLabels[light]}${escape(score)}</span>`;
  }

  function safeImage(value) {
    try {
      const url = new URL(value, window.location.origin);
      return url.protocol === 'https:' && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function contentMarkup(item, format, draft = {}, printImages) {
    let blanks = 0;
    const rawContent = String(item.content || '');
    const fullLineBlanks = new Set();
    if (format === 'test' && printImages) {
      let offset = 0;
      for (const line of rawContent.split(/\r?\n/)) {
        if (/^(?:\*\*)?\{\{blank\}\}(?:\*\*)?$/.test(line.trim())) fullLineBlanks.add(offset);
        offset += (line.match(/\{\{blank\}\}/g) || []).length;
      }
    }
    const referenced = new Set();
    const image = index => {
      referenced.add(index);
      const url = safeImage(item.images?.[index]);
      const source = printImages?.get(url) || (format !== 'recite' && cache()?.image(item.images?.[index])) || url;
      return source ? `<img src="${escape(source)}" alt="原题插图 ${index + 1}" data-course-image="${escape(url)}">` : '';
    };
    const blank = () => {
      const index = blanks++;
      const label = `第 ${item.sequence} 卡第 ${index + 1} 空`;
      return format === 'typing'
        ? `<input type="text" class="v2-input art100d-blank-input" data-blank="${index}" aria-label="${escape(label)}"
            value="${escape(draft.answers?.[index])}" maxlength="4096" autocomplete="off" spellcheck="false">`
        : `<span class="art100d-blank${fullLineBlanks.has(index) ? ' art100d-blank-line' : ''}" aria-label="${escape(label)}">${
          format === 'quiz-pen' ? `<small class="art100d-quiz-blank-number">${index + 1}</small>` : '&nbsp;'
        }</span>`;
    };
    const highlight = new Set((item.highlights || []).filter(word => typeof word === 'string' && word && !word.includes('$')));
    const markPlain = segment => {
      if (!highlight.size) return escape(segment);
      const pattern = [...highlight].sort((a, b) => b.length - a.length).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      return segment.split(new RegExp(`(${pattern})`, 'gu')).map(part => highlight.has(part) ? `<mark>${escape(part)}</mark>` : escape(part)).join('');
    };
    const renderSource = (text, inMark = false) => text
      .split(/(\$\$[^]*?\$\$|\$[^$\n]+\$|\{\{blank\}\}|\{\{image:\d+\}\}|\*\*[^*\n]+\*\*)/g)
      .map((part, index) => {
        if (index % 2 === 0) return inMark ? escape(part) : markPlain(part);
        if (part === '{{blank}}') return blank();
        if (part.startsWith('{{image:')) return image(Number(part.slice(8, -2)) - 1);
        if (part.startsWith('**')) return `<mark>${renderSource(part.slice(2, -2), true)}</mark>`;
        return escape(part);
      }).join('');
    let content = renderSource(rawContent);
    while (blanks < (item.blankCount || 0) && ['typing', 'test'].includes(format)) content += ` ${blank()}`;
    const remaining = (item.images || []).map((_, index) => referenced.has(index) ? '' : image(index)).join('');
    return content + remaining;
  }

  function activeGroups(ui) {
    return ui.pane === 'review' ? review().reviewGroups(ui) : ui.data?.subjects;
  }

  function activeGroup(ui) {
    const groups = activeGroups(ui);
    return groups?.find((group, index) => String(index) === ui.group) || groups?.[0];
  }

  function draftFor(ui, item) {
    const key = `${ui.pane}/${item.id}`;
    if (!ui.drafts.has(key)) ui.drafts.set(key, { revealed: false });
    return ui.drafts.get(key);
  }

  function sourceLabel(item) {
    return [item.volume, item.chapter].filter(Boolean).join(' · ');
  }

  function itemMarkup(ui, item) {
    const draft = draftFor(ui, item);
    const recite = ui.pane === 'day' && ui.stage === 'recite';
    const content = contentMarkup(item, recite ? 'recite' : 'test');
    const covered = recite && ui.aids === 'mask' && !draft.revealed;
    const aids = covered ? (content.includes('<mark>') ? 'is-masked' : 'is-masked-all') : recite && ui.aids === 'highlight' ? 'is-highlighted' : '';
    return `<li class="art100d-item art100d-knowledge-card" data-item="${escape(item.id)}">
      <div class="art100d-item-index"><span>第 ${escape(item.sequence)} 卡</span><small>${escape(sourceLabel(item))}</small></div>
      <div class="art100d-content art100d-knowledge-content ${aids}" ${covered ? 'aria-hidden="true"' : ''}>${content}</div>
      ${recite && ui.aids === 'mask' ? button(draft.revealed ? '重新遮住' : '显示答案', 'data-reveal') : ''}
      ${recite && ui.data.canGrade ? review().markButton(ui, activeGroup(ui), item) : ''}</li>`;
  }

  function reviewCards(group, paper) {
    return `<ol class="art100d-item-list">${group.items.map(item => {
      const front = item.frontContent
        ? contentMarkup({ ...item, content: item.frontContent, images: item.frontImages, highlights: [] }, 'test')
        : escape(sourceLabel(item));
      return `<li class="art100d-item art100d-knowledge-card" data-item="${escape(item.id)}">
        <div class="art100d-item-index">第 ${escape(item.sequence)} 卡</div>
        <div class="art100d-content">${front}</div>
        ${paper ? '' : `<details><summary>核对原文与要点</summary>
          <div class="art100d-content is-highlighted">${contentMarkup(item, 'recite')}</div></details>`}</li>`;
    }).join('')}</ol>`;
  }

  function studyFlags(ui, cards) {
    const key = `art-100d:learned:${ui.view.owner}:${ui.data.scheduledDate}:${ui.selection}`;
    if (ui.studyKey === key) return ui.studyLearned;
    ui.studyKey = key;
    const saved = new Set(ui.data.subjects.flatMap(group => group.learnedIds || []));
    ui.studyLearned = new Set(cards.filter(({ item }) => saved.has(item.id)).map(({ item }) => item.id));
    const firstUnlearned = cards.findIndex(({ item }) => !ui.studyLearned.has(item.id));
    ui.studyIndex = Math.max(0, firstUnlearned);
    return ui.studyLearned;
  }

  const studyCards = ui => (ui.data?.subjects || []).flatMap(group => group.items.map(item => ({ group, item })));

  function loadOptions(ui,group) {
    const load=group?.workload;
    if (!load || ui.selection>100 || ui.pane!=='day') return '';
    const levels=load.levels.map((level,i)=>{
      const batch=Math.min(load.teacherLimit||3,3);
      const count=Math.ceil(level.count/batch);
      const buttons=Array.from({length:count},(_,index)=>button(
        count===1 ? '练习本组' : '第 '+(index+1)+' 组',`data-short="${i}" data-part="${index}"`)).join('');
      return level.count?`<details><summary>${escape(level.title)} · ${level.count} 段，${level.blanks} 空，约 ${level.minutes} 分钟</summary>
        <div class="art100d-actions">${buttons}</div></details>`:'';
    }).join('');
    const overview=window.ArtWorkload?.describe(ui.data.subjects.map(s=>s.key),ui.selection) || '';
    return `<section class="art-short-options" aria-label="背诵任务分级">
      <p>${escape(group.label)} · ${load.cards} 张原卡，${load.blanks} 空。${load.teacherLimit?'老师已减量，':''}必练 ${load.required.count} 段、${load.required.blanks} 空，约 ${load.required.minutes} 分钟。</p>
      <div class="art100d-actions">${button(load.short.count===3?'3 卡短练':'短练 '+load.short.count+' 段','data-short="starter"',true)}
        ${load.teacherLimit?button('完成老师指定的 '+load.required.count+' 段','data-short="assigned"'):''}</div>
      <details><summary>按层次分组练习 · 每段最多 8 空</summary>${levels}<p>${escape(overview)}</p></details></section>`;
  }

  function studyMarkup(ui) {
    const cards = studyCards(ui);
    if (!cards.length) return coverage(ui.data.subjects);
    const learned = studyFlags(ui, cards);
    const { group, item } = cards[ui.studyIndex];
    const studied = learned.has(item.id);
    const last = ui.studyIndex === cards.length - 1;
    const tags = [...new Set([item.chapter, item.volume].filter(Boolean))];
    const front = item.frontContent ? { ...item, content: item.frontContent, images: item.frontImages, highlights: [] } : null;
    return `<section class="art100d-study" aria-label="逐张学习">
      <div class="art100d-study-meta"><strong role="status">${ui.studyIndex + 1} / ${cards.length} · ${escape(group.label)}</strong>
        <span>已学 ${learned.size} / ${cards.length}</span></div>
      <article class="art100d-study-face" data-card-face>
        <h3 tabindex="-1">${ui.studyBack ? '背面 · 完整要点' : '正面 · 语境提示'}</h3>
        <div class="art100d-content ${ui.studyBack ? 'is-highlighted' : ''}">${ui.studyBack ? contentMarkup(item, 'recite') :
          front ? contentMarkup(front, 'test') : escape(item.chapter || group.label)}</div>
        ${tags.length ? `<div class="art120d-knowledge-tags" aria-label="关联知识">${tags.map(tag => `<span class="art120d-knowledge-tag">${escape(tag)}</span>`).join('')}</div>` : ''}
      </article>
      ${loadOptions(ui,group)}
      <div class="art100d-study-nav" aria-label="卡片翻阅">
        ${button(icon('chevron-left') + '上一张', `data-study-move="-1" ${ui.studyIndex ? '' : 'disabled'}`)}
        ${button(ui.studyBack ? '翻回正面' : '翻到背面', 'data-study-flip')}
        ${button('下一张' + icon('chevron-right'), `data-study-move="1" ${last ? 'disabled' : ''}`)}
      </div>
      <div class="art100d-study-footer art100d-actions">
        ${ui.data.canGrade ? review().markButton(ui, group, item) : ''}
        ${learned.size === cards.length && ui.data.canGrade ? button('我已学完，开始闭卷过关', 'data-study-test', true) :
          button(studied ? '已学' : last ? '标记已学' : '已学，下一张', `data-study-mark ${studied ? 'disabled' : ''}`, true)}
      </div></section>`;
  }

  function addStudySwipe(ui) {
    let touch;
    ui.dialog.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 && event.target.closest('[data-card-face]') ? event.touches[0] : null;
    }, { passive: true });
    ui.dialog.addEventListener('touchend', event => {
      if (!touch) return;
      const dx = event.changedTouches[0].clientX - touch.clientX;
      const dy = event.changedTouches[0].clientY - touch.clientY;
      touch = null;
      if (Math.abs(dx) > 55 && Math.abs(dx) > 1.4 * Math.abs(dy)) moveStudyCard(ui, dx < 0 ? 1 : -1);
    }, { passive: true });
    ui.dialog.addEventListener('touchcancel', () => { touch = null; });
  }

  function moveStudyCard(ui, offset) {
    const next = ui.studyIndex + offset;
    if (ui.stage !== 'recite' || next < 0 || next >= studyCards(ui).length) return;
    ui.studyIndex = next;
    ui.studyBack = false;
    renderDialog(ui, true);
  }

  function renderDialog(ui, focus = false) {
    const calendar = ui.view.calendar;
    const slot = ui.pane === 'day' ? calendar.calendar.find(row => row.dayIndex === ui.selection) : calendar.current;
    const day = ui.pane === 'day';
    const recite = day && ui.stage === 'recite';
    const label = day ? `${labelDay(slot)}${slot?.date ? ` · ${slot.date}` : ''}${slot?.restDate ? ` · 本周休息日 ${slot.restDate}` : ' · 本周休息日 周一'}` : labelDay(slot);
    ui.dialog.querySelector('[data-art100d-caption]').textContent =
      ui.pane === 'review' ? '错卡即时收录 · 当堂订正不计分，复测答对后消灯' : label;
    const body = ui.dialog.querySelector('[data-art100d-body]');
    if (ui.view.compact) ui.dialog.querySelector('h2').textContent =
      ui.pane === 'calendar' ? '过关日历' : recite ? '先学卡片' : day ? '闭卷检测' : '错卡复盘';
    if (recite && ui.view.compact) {
      ui.dialog.querySelector('[data-art100d-caption]').textContent = `Day ${ui.selection}`;
      body.innerHTML = ui.data ? studyMarkup(ui) : ui.pending
        ? '<div class="student-task-skeleton" role="status" aria-label="读取知识卡"><span></span><span></span></div>'
        : button('重新读取', 'data-retry-panel');
      renderMath(body);
      if (focus) body.querySelector('[data-card-face] h3')?.focus({ preventScroll: true });
      return;
    }
    const tabs = `<div class="art100d-actions" aria-label="过关任务导航">${button('过关日历', `data-open-calendar aria-pressed="${ui.pane === 'calendar'}"`)}
      ${recite ? '' : button('错题复盘', `data-open-review aria-pressed="${ui.pane === 'review'}"`)}</div>`;
    if (ui.pane === 'calendar') {
      body.innerHTML = tabs + calendarMarkup(calendar);
      window.MingshiV2Components.ArtStudyCycle?.addCalendarJump(body, '100 天背诵');
    }
    else if (!ui.data) body.innerHTML = tabs + (ui.pending
      ? '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>'
      : button('重新读取', 'data-retry-panel'));
    else {
      const groups = activeGroups(ui) || [];
      const group = activeGroup(ui);
      const subjectButtons = groups.map((entry, index) => button(`${day ? '' : `Day ${escape(entry.dayIndex)} · `}${escape(entry.label)} ${day ? '' : `待消 ${entry.items.length} 卡 · `}${badge(entry.progress)}`,
        `data-group="${index}" aria-pressed="${entry === group}"`)).join('');
      const print = day ? `<div class="art100d-actions">${recite ? button('打印老师版 A4 批改单', 'data-print="recite"') :
        button('打印学生版 A4 小纸条', 'data-print="test"')}</div>` : '';
      const legend = day ? `<div class="art100d-legend" aria-label="四色消灯规则">
        <span class="art100d-badge">灰灯 未测</span><span class="art100d-badge is-green">绿灯 ≥90%</span>
        <span class="art100d-badge is-yellow">黄灯 ≥80% 且 &lt;90%</span><span class="art100d-badge is-red">红灯 &lt;80%</span></div>` : '';
      const controls = recite ? ['highlight', 'mask'].map((value, index) => button(index ? '遮罩自查' : '重点词高亮', `data-aids="${value}" aria-pressed="${ui.aids === value}"`)).join('') :
        Object.entries(modes).map(([value, name]) => button(name, `data-mode="${value}" aria-pressed="${ui.mode === value}"`)).join('');
      const paper = !recite && ui.mode === 'paper' && group;
      const waiting = group?.progress?.canRetest === false || (!day && group?.canGrade === false);
      const guide = recite ? '按完整知识卡背诵，可遮住答案自查。' : !day && group?.holdReason ? escape(group.holdReason) : paper ?
        '可核对并打印纸卷，成绩由授课老师录入。' :
        waiting ? (group.progress.nextReviewAt ? `正式复测于 ${escape(group.progress.nextReviewAt)} 开放。当堂订正不计分、不改变灯色。` : '可先查看错卡，正式复测暂未开放。') :
        !day ? '可先回忆，再核对原文。闭卷复测答对后消除对应错卡，整科过关需完成整科闭卷。' :
        day && group?.progress?.light === 'pending' ? '建议先学卡片，也可以直接检测。交卷后查看结果。' :
        '正式复测计入成绩，按最新正确率更新灯色。';
      const quizMode = day ? (group?.progress?.light !== 'pending' ? 'full_retry' : 'initial') : 'wrong_only';
      const quizButtons = !recite && !paper && group ? `<div class="art100d-actions">
        ${!waiting && ui.data.canGrade && group.items.length ? button(day && quizMode === 'full_retry' ? '全科重新过关' :
          day ? '开始闭卷作答' : ui.view.compact ? '重测消灯' : '开始错题闭卷复测', `data-open-quiz="${quizMode}"`, true) : ''}
        ${day && group.progress?.light !== 'pending' ? button('查看过关结果', 'data-open-quiz="result"') : ''}
      </div>` : '';
      const groupMarkup = group ? `<section class="art100d-group"><h3>${day ? '' : `Day ${escape(group.dayIndex)} · `}${escape(group.label)}</h3>
        ${day?loadOptions(ui,group):''}<p class="art100d-meta">${guide}</p><div class="art100d-actions">${controls}</div>
        ${!day ? quizButtons + reviewCards(group, paper) : recite || paper ? `<ol class="art100d-item-list">${group.items.map(item => itemMarkup(ui, item)).join('')}</ol>` : quizButtons}
        ${!recite && day && (group.progress?.wrongIds?.length || ['red', 'yellow'].includes(group.progress?.light)) ? `<div class="art100d-actions">${button('进入错题复盘', 'data-open-review data-current-subject', true)}</div>` : ''}
        ${!recite && day && !ui.data.canGrade ? '<p class="art100d-meta">当天及之后的过关日可提交，周一安排错题复盘。</p>' : ''}</section>` : '';
      body.innerHTML = `${tabs}${day ? coverage(groups) : ''}${day && ui.data.sealed ? `<p class="art100d-badge is-green" role="status">今日 ${groups.length} 科全绿 · 通关印章已点亮</p>` : ''}${legend}${print}
        ${day ? '' : review().subjectFilter(ui, '卡')}
        ${groups.length ? `<div class="art100d-subjects" role="group" aria-label="${day ? '今日背诵科目' : '错卡学习日'}">${subjectButtons}</div>${groupMarkup}` : day ? '<p>当前选科暂无对应的背诵任务。</p>' : '<p>当前没有待复盘的错卡。</p>'}`;
      renderMath(body);
    }
    if (focus) body.querySelector('[data-group], [data-calendar-day], [data-open-calendar]')?.focus({ preventScroll: true });
  }

  async function handleClick(ui, event) {
    const target = event.target.closest('button');
    if (!target) return;
    if (target.hasAttribute('data-art100d-close')) return ui.close();
    if (target.hasAttribute('data-review-subject')) {
      ui.reviewSubject = target.dataset.reviewSubject;
      ui.group = '';
      renderDialog(ui);
      ui.dialog.querySelector('[data-review-subject][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (target.hasAttribute('data-unmastered')) {
      const group = ui.view.compact ? studyCards(ui)[ui.studyIndex]?.group : activeGroup(ui);
      return review().markUnmastered(ui, target, group, ui.selection, body => request('/study-mark', body), status);
    }
    if (target.hasAttribute('data-study-test')) {
      ui.dialog.querySelector('[data-art100d-body]').replaceChildren();
      return void loadPanel(ui, 'day', 'test');
    }
    if (target.dataset.studyMove) return moveStudyCard(ui, Number(target.dataset.studyMove));
    if (target.hasAttribute('data-study-flip')) {
      ui.studyBack = !ui.studyBack;
      return renderDialog(ui, true);
    }
    if (target.hasAttribute('data-study-mark')) {
      const cards = studyCards(ui);
      const { item, group } = cards[ui.studyIndex];
      const key = ui.studyKey;
      target.disabled = true;
      try {
        await request('/study-mark', { dayIndex: ui.selection, subjectKey: group.key, itemId: item.id, learned: true });
        if (!ui.dialog.open || key !== ui.studyKey || ui.stage !== 'recite') return;
        ui.studyLearned.add(item.id);
        status(ui, '学习进度已同步。');
        if (cards[ui.studyIndex]?.item.id !== item.id) return renderDialog(ui);
      } catch (error) {
        target.disabled = false;
        status(ui, error.message || '学习进度未保存，请重试。', true);
        return;
      }
      const unfinished = cards.findIndex(({ item }, index) => index > ui.studyIndex && !ui.studyLearned.has(item.id));
      const next = unfinished >= 0 ? unfinished : cards.findIndex(({ item }) => !ui.studyLearned.has(item.id));
      if (next >= 0) return moveStudyCard(ui, next - ui.studyIndex);
      renderDialog(ui);
      return ui.dialog.querySelector('[data-study-test]')?.focus({ preventScroll: true });
    }
    if (target.hasAttribute('data-open-calendar')) {
      ++ui.requestId;
      ui.pane = 'calendar';
      ui.data = null;
      status(ui);
      return renderDialog(ui, true);
    }
    if (target.hasAttribute('data-open-review')) {
      if (target.hasAttribute('data-current-subject')) ui.reviewSubject = activeGroup(ui)?.key;
      return void loadPanel(ui, 'review');
    }
    if (target.hasAttribute('data-retry-panel')) return void loadPanel(ui, ui.pane, ui.stage);
    if (target.dataset.calendarDay) return void loadPanel(ui, 'day', ui.allowRecite ? 'recite' : 'test', Number(target.dataset.calendarDay));
    if (target.dataset.print === ui.stage) return void printSheet(ui, target.dataset.print);
    if (target.hasAttribute('data-short')) {
      const current=ui.stage==='recite' && ui.view.compact?studyCards(ui)[ui.studyIndex]?.group:activeGroup(ui);
      if (!current) return;
      return launchQuiz(ui.view,{dayIndex:ui.selection,subjectKey:current.key,subjectLabel:current.label,
        short:target.dataset.short,page:Number(target.dataset.part || 0)},{mode:'initial'},()=>{
          if (views.get(ui.view.host) !== ui.view) return;
          cache()?.invalidate(path + '/day?');
          if (ui.dialog.open) status(ui, '可继续下一组短练。');
        },target,ui.mode==='pen'?'pen':'type');
    }
    if (target.dataset.openQuiz) return openQuiz(ui, activeGroup(ui), target.dataset.openQuiz, target);
    if (target.hasAttribute('data-reveal')) {
      const entry = target.closest('[data-item]');
      const item = activeGroup(ui).items.find(row => row.id === entry.dataset.item);
      const draft = draftFor(ui, item);
      draft.revealed = !draft.revealed;
      const content = entry.querySelector('.art100d-content');
      content.classList.toggle(content.querySelector('mark') ? 'is-masked' : 'is-masked-all', !draft.revealed);
      if (draft.revealed) content.removeAttribute('aria-hidden');
      else content.setAttribute('aria-hidden', 'true');
      target.textContent = draft.revealed ? '重新遮住' : '显示答案';
      return;
    }
    for (const key of ['group', 'mode', 'aids']) {
      if (!target.hasAttribute(`data-${key}`)) continue;
      ui[key] = target.dataset[key];
      if (key === 'aids' && ui.aids === 'mask') for (const draft of ui.drafts.values()) draft.revealed = false;
      renderDialog(ui);
      ui.dialog.querySelector(`[data-${key}="${ui[key]}"]`)?.focus({ preventScroll: true });
      break;
    }
  }

  function launchQuiz(view, course, options, onReturn, opener, inputMode = 'type') {
    return window.MingshiV2Components.ArtQuiz?.open({
      course: '100d', owner: view.owner, title: '知识背诵闭卷过关', unit: '卡', submitInk: true, penGuide: '按空格顺序编号手写，如 1. 第一空、2. 第二空。提交整份答卷后查看对错。', ...course, opener, inputMode, onReturn,
      request: (route, body) => request('/' + route, body), renderMath, onReviewChange: view.onReviewChange,
      renderQuestion: (item, index, canType, handwrite) => `<div class="art100d-knowledge-card">
        <div class="art100d-content">${contentMarkup(item, canType ? 'typing' : handwrite ? 'quiz-pen' : 'test')}</div></div>`,
      readAnswer: (element, item) => Array.from({ length: item.blankCount }, (_, index) =>
        element.querySelector(`[data-blank="${index}"]`)?.value ?? ''),
      renderReference: item => item.teacherContent ? `<details><summary>老师版原文与要点</summary>
        <div class="art100d-content art-quiz-reference">${contentMarkup({
          ...item, content: item.teacherContent, images: item.solutionImages
        }, 'recite')}</div></details>` : ''
    }, options);
  }

  function openQuiz(ui, group, action, opener) {
    if (!group) return;
    const fromReview = ui.pane === 'review';
    if (fromReview && (!ui.data.canGrade || group.canGrade === false || group.progress?.canRetest === false)) return;
    const dayIndex = fromReview ? group.dayIndex : ui.selection;
    const subjectKey = group.subjectKey || group.key;
    const opened = launchQuiz(ui.view, { dayIndex, subjectKey, subjectLabel: group.label },
      action === 'result' ? { result: true } : { mode: action }, async () => {
        if (views.get(ui.view.host) !== ui.view) return;
        if (ui.view.compact) cache()?.invalidate(path + '/day?');
        if (!ui.dialog.open) return;
        ui.marked?.clear();
        void loadCalendar(ui.view);
        await loadPanel(ui, fromReview ? 'review' : 'day', 'test', dayIndex, true);
      }, opener, ui.mode);
    if (opened && fromReview) ui.dialog.querySelector('[data-art100d-body]').replaceChildren();
    return opened;
  }

  async function resumeQuiz(view) {
    if (!view.calendar || views.get(view.host) !== view) return;
    try {
      const { activeQuiz } = await request('/quiz/active');
      if (!activeQuiz || views.get(view.host) !== view) return;
      const subjectLabel = view.calendar.subjects?.find(subject => subject.key === activeQuiz.subjectKey)?.label || activeQuiz.subjectKey;
      launchQuiz(view, { ...activeQuiz, subjectLabel }, { activeQuiz }, async () => {
        if (views.get(view.host) !== view) return;
        cache()?.invalidate(path + '/day?');
        await loadCalendar(view);
        if (views.get(view.host) !== view || view.dialog?.open) return;
        const opener = view.getOpener?.() || view.host.querySelector('[data-art100d-open="test"], [data-art100d-open="review"]');
        if (opener) openDialog(view, opener.dataset.art100dOpen || (view.calendar.current?.dayIndex ? 'test' : 'review'), opener);
      }, view.getOpener?.() || view.host.querySelector('[data-art100d-open="test"]'));
    } catch { /* A quiz can still be opened from the task center. */ }
  }

  async function embedPrintedImages(subjects) {
    const links = new Set(subjects.flatMap(group => group.items.flatMap(item => item.images || [])).map(safeImage).filter(Boolean));
    const images = new Map();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      await Promise.allSettled([...links].map(async link => {
        const response = await fetch(link, { credentials: 'same-origin', signal: controller.signal });
        if (!response.ok) return;
        const blob = await response.blob();
        if (blob.type !== 'image/webp') return;
        const data = await new Promise((resolve, reject) => {
          const reader = new FileReader();
          reader.onload = () => resolve(reader.result);
          reader.onerror = reject;
          reader.readAsDataURL(blob);
        });
        images.set(link, data);
      }));
    } finally {
      clearTimeout(timer);
    }
    return images;
  }

  async function printSheet(ui, stage) {
    const popup = window.open('', '_blank', 'popup,width=900,height=780');
    if (!popup) return status(ui, '请允许此站点打开打印弹窗，然后再次点击。', true);
    popup.opener = null;
    popup.document.body.textContent = '正在生成 A4 打印页…';
    const selection = ui.selection;
    try {
      const data = ui.data && ui.stage === stage ? ui.data : await request(`/day?day=${selection}&stage=${stage}`);
      if (popup.closed) return;
      const printImages = await embedPrintedImages(data.subjects);
      if (popup.closed) return;
      const student = stage === 'test';
      const title = `Day ${selection} · ${student ? '学生版知识卡默写单' : '教师版知识卡批改单'}`;
      const mathLink = document.querySelector('link[href*="katex.min.css"]');
      const mathCss = mathLink?.href || '';
      let mathRules = '';
      try {
        mathRules = Array.from(mathLink?.sheet?.cssRules || [], rule => rule.cssText).join('\n')
          .replace(/url\(["']?([^"'()]+)["']?\)/g, (_, file) => `url("${new URL(file, mathCss).href}")`);
      } catch { /* An unreadable stylesheet can still be applied through a stylesheet link. */ }
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>${escape(title)}</title>
        ${mathCss && !mathRules ? `<link rel="stylesheet" href="${escape(mathCss)}" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}<style>
        @page{size:A4;margin:10mm}body{color:#142135;font:10pt/1.55 system-ui,"Microsoft YaHei",sans-serif;margin:0 auto;max-width:190mm;padding:8mm}
        h1{font-size:17pt;margin:0 0 2mm}h2{font-size:12pt;margin:4mm 0 2mm;break-after:avoid}p{margin:0 0 2mm}
        ol{list-style:none;padding:0}li{break-inside:avoid;border-bottom:1px dotted #7990a8;padding-bottom:2mm;margin-bottom:3mm}
        .art100d-print-card-title{display:flex;align-items:baseline;justify-content:space-between;gap:3mm;break-after:avoid}
        .art100d-print-card-title h3{font-size:10pt;margin:0 0 1mm}.art100d-print-card-title small{font-weight:400;color:#526174}
        .art100d-content{white-space:pre-wrap;overflow-wrap:anywhere}.art100d-blank{display:inline-block;min-width:22mm;border-bottom:1px solid;vertical-align:baseline}
        .art100d-blank-line{width:100%;height:12mm;box-sizing:border-box;position:relative;vertical-align:bottom;break-inside:avoid}
        .art100d-blank-line::after{content:"";position:absolute;inset:50% 0 auto;border-bottom:1px solid}
        img{display:block;max-width:100%;max-height:145mm;max-inline-size:100%;height:auto;margin:1mm auto;break-inside:avoid}mark{background:none;color:inherit}
        .art100d-print-check{color:#526174;white-space:nowrap}.katex-mathml{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
        @media print{body{max-width:none;padding:0}button{display:none}}</style>
        <button type="button" id="print" disabled>打印 / 保存 PDF</button><h1>${escape(title)}</h1>
        <p>${escape(data.scheduledDate)} · 姓名 __________________</p>
        ${!student ? '<p>任一空错误，整张卡标错一次。</p>' : ''}
        ${data.subjects.map(group => `<section><h2>${escape(group.label)}（${group.items.length} 张卡）</h2><ol>${group.items.map(item =>
          `<li><div class="art100d-print-card-title"><h3>第 ${escape(item.sequence)} 卡 <small>${escape(sourceLabel(item))}</small></h3>
            ${student ? '' : '<span class="art100d-print-check">□ 整卡有错</span>'}</div>
            <div class="art100d-content">${contentMarkup(item, stage, {}, printImages)}</div></li>`).join('')}</ol></section>`).join('')}
        </html>`);
      popup.document.close();
      if (mathRules) {
        const style = popup.document.createElement('style');
        style.textContent = mathRules;
        popup.document.head.append(style);
      }
      const control = popup.document.getElementById('print');
      control.onclick = () => popup.print();
      renderMath(popup.document.body, 0);
      const stylesheet = popup.document.querySelector('link[rel="stylesheet"]');
      const styleReady = !stylesheet || stylesheet.sheet ? Promise.resolve() : new Promise(resolve => {
        stylesheet.addEventListener('load', resolve, { once: true });
        stylesheet.addEventListener('error', resolve, { once: true });
      });
      const assets = Promise.allSettled([styleReady, ...Array.from(popup.document.images, image => image.decode())]);
      const ready = assets.then(() => popup.document.fonts?.ready);
      await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 5000))]);
      if (!popup.closed) { control.disabled = false; popup.focus(); popup.print(); }
    } catch (error) {
      if (!popup.closed) popup.document.body.textContent = error.message || '暂时无法生成打印页。';
    }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.Art100d = { mount, ready: (host, { fresh = false } = {}) => {
    const view = views.get(host);
    return view && (view.calendar && !fresh ? Promise.resolve() : loadCalendar(view));
  }, open(host, action, opener) {
    const view = views.get(host);
    if (!view?.calendar) return false;
    openDialog(view, !view.calendar.current?.dayIndex && ['recite', 'test'].includes(action) ? 'review' : action, opener);
    return true;
  }, openReview(host, opener) {
    const view = views.get(host);
    if (view?.calendar) openDialog(view, 'review', opener);
    return Boolean(view?.calendar);
  } };
})();
