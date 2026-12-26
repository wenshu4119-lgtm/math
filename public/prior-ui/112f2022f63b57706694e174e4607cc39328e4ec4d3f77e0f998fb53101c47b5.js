/* frontend/components/art-100d.js */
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
      focusRef:opener?.dataset?.fiveRef,focusSubject:opener?.dataset?.fiveSubject, selection: 0, data: null, drafts: new Map(), requestId: 0, study: null };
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
    else void loadPanel(ui, 'day', action, Number(opener?.dataset?.fiveDay)||view.calendar.current.dayIndex);
  }

  function status(ui, message = '', error = false) {
    const target = ui.dialog.querySelector('[data-art100d-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', error);
  }

  async function loadPanel(ui, pane, stage = 'test', selection = ui.selection, keepGroup = false) {
    const previousGroup = keepGroup ? activeGroup(ui) : null;
    ui.study = null;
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
      if (stage === 'recite' && ui.view.compact) {
        ui.study = makeStudy(data.subjects);
        if(ui.focusRef){
          const i=ui.study.all.cards.findIndex(c=>c.item.id===ui.focusRef);
          if(i>=0)ui.study.all.position=i;
          ui.focusRef=null;
        }
      }
      ui.pending = false;
      if(stage==='test'&&ui.focusSubject){
        const i=data.subjects?.findIndex(s=>s.key===ui.focusSubject);
        if(i>=0)ui.group=String(i);
        ui.focusSubject=null;
      }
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
        return `<button type="button" data-calendar-day="${slot.dayIndex}" data-sealed="${Boolean(slot.sealed)}" ${current} ${calendar.current?.rest&&!document.querySelector('meta[name="five-desk"]') ? 'disabled' : ''}
          aria-label="${escape(`${slot.date}，Day ${slot.dayIndex}${slot.sealed ? '，已点亮通关印章' : ''}`)}">Day ${slot.dayIndex}<small>${date}${slot.sealed ? ' ✓' : ''}</small></button>`;
      }).join('')}</section>`).join('')}</div>`;
  }

  const humanitiesSubjects = new Set(['cn', 'hist', 'geo', 'politics']);
  function badge(progress = {}) {
    const light = Object.hasOwn(lightLabels, progress.light) ? progress.light : 'pending';
    const cs = progress.cardStats;
    const hasBreakdown = cs && !progress.pendingCount;
    const score = light === 'pending' || !progress.total
      ? ''
      : hasBreakdown
        ? ` 绿灯已过关 ${cs.passed} · 黄灯待补漏 ${cs.partial} · 红灯未掌握 ${cs.failed}`
        : ` ${progress.correct}/${progress.gradedCount ?? progress.total} 正确`;
    return `<span class="art100d-badge is-${light}">${light === 'pending' && progress.awaitingTeacher ? '待老师复核' : lightLabels[light]}${escape(score)}${progress.pendingCount ? ' · ' + escape(progress.pendingCount) + ' 卡待复核' : ''}</span>`;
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
      if (format === 'typing' && item.longSubjective && (item.blankCount || 0) === 1) {
        return `<textarea class="v2-input art100d-blank-input art100d-long-input" data-voice-answer data-blank="${index}" data-blank-index="${index + 1}" rows="3" placeholder="可输入或点键盘麦克风口述背诵…" aria-label="${escape(label)}" maxlength="4096" autocomplete="off" spellcheck="false">${escape(draft.answers?.[index] || '')}</textarea>`;
      }
      return format === 'typing'
        ? `<input type="text" class="v2-input art100d-blank-input" data-blank="${index}" data-blank-index="${index + 1}" placeholder="第${index + 1}空" aria-label="${escape(label)}"
            value="${escape(draft.answers?.[index])}" maxlength="4096" autocomplete="off" spellcheck="false">`
        : `<span class="art100d-blank${fullLineBlanks.has(index) ? ' art100d-blank-line' : ''}" aria-label="${escape(label)}">${
          format === 'quiz-pen' ? `<small class="art100d-quiz-blank-number">${index + 1}</small>` : '&nbsp;'
        }</span>`;
    };
    const keyPoints = Array.isArray(item.keyPoints) ? item.keyPoints.filter(p => p?.text && !p.text.includes('$')) : [];
    const kpState = new Map(keyPoints.map(p => [p.text, p.hit ? 'is-hit' : 'is-missed']));
    const highlight = new Set(keyPoints.length
      ? keyPoints.map(p => p.text)
      : (item.highlights || []).filter(word => typeof word === 'string' && word && !word.includes('$')));
    const markPlain = segment => {
      if (!highlight.size) return escape(segment);
      const pattern = [...highlight].sort((a, b) => b.length - a.length).map(word => word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|');
      return segment.split(new RegExp(`(${pattern})`, 'gu')).map(part => {
        if (!highlight.has(part)) return escape(part);
        const cls = kpState.get(part);
        return cls ? `<mark class="art-kp-mark ${cls}">${escape(part)}</mark>` : `<mark>${escape(part)}</mark>`;
      }).join('');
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

  function formatLastMistake(meta) {
    if (!meta) return '';
    const statusLabel = meta.cardStatus === 'partial' ? '黄灯待补漏' : '红灯未掌握';
    const statusCls = meta.cardStatus === 'partial' ? 'is-yellow' : 'is-red';
    const sourceLabel = meta.statusSource === 'self' ? '逐点自查' : '规则判分';
    const missed = Array.isArray(meta.missedPoints) && meta.missedPoints.length
      ? `<p class="art100d-mistake-detail"><strong>上次漏背要点：</strong>${meta.missedPoints.map(pt => escape(pt)).join('；')}</p>`
      : '';
    const rawAns = meta.studentAnswer;
    const ansText = rawAns && typeof rawAns === 'object' && rawAns.type === 'handwriting'
      ? '手写 / 拍照作答'
      : Array.isArray(rawAns) ? rawAns.filter(Boolean).join(' / ') : String(rawAns || '').trim();
    const ansHtml = ansText ? `<p class="art100d-mistake-detail"><strong>上次作答：</strong>${escape(ansText.length > 100 ? ansText.slice(0, 99) + '…' : ansText)}</p>` : '';
    return `<div class="art100d-mistake-meta">
      <span class="art100d-badge ${statusCls}">${statusLabel}</span>
      <span class="art100d-badge">${sourceLabel}</span>
      ${missed}${ansHtml}</div>`;
  }

  function reviewCards(group, paper) {
    return `<ol class="art100d-item-list">${group.items.map(item => {
      const front = item.frontContent
        ? contentMarkup({ ...item, content: item.frontContent, images: item.frontImages, highlights: [] }, 'test')
        : escape(sourceLabel(item));
      return `<li class="art100d-item art100d-knowledge-card" data-item="${escape(item.id)}">
        <div class="art100d-item-index">第 ${escape(item.sequence)} 卡</div>
        ${formatLastMistake(item.lastMistake)}
        <div class="art100d-content">${front}</div>
        ${paper ? '' : `<details><summary>核对原文与要点</summary>
          <div class="art100d-content is-highlighted">${contentMarkup(item, 'recite')}</div></details>`}</li>`;
    }).join('')}</ol>`;
  }

  // The all-subject queue and each subject share card state but keep separate cursors.
  function makeStudy(subjects) {
    const bySubject = subjects.filter(group => group.items.length).map(group => {
      const saved = new Set(group.learnedIds);
      const cards = group.items.map((item, index) => ({ group, item, index, learned: saved.has(item.id) }));
      return { key: group.key, label: group.label, cards };
    });
    const all = { key: 'all', label: '全部', cards: bySubject.flatMap(subject => subject.cards) };
    all.position = firstUnlearned(all);
    return { all, queues: [all, ...bySubject], active: all, back: false, navigation: 0 };
  }

  const firstUnlearned = queue => Math.max(0, queue.cards.findIndex(card => !card.learned));
  const learnedCount = queue => queue.cards.filter(card => card.learned).length;
  const currentCard = ui => ui.study?.active.cards[ui.study.active.position];

  function studyProgress(ui) {
    const { all, active, queues } = ui.study;
    const total = all.cards.length;
    const done = learnedCount(all);
    const { group, index } = currentCard(ui);
    const count = group.items.length;
    const learned = learnedCount(queues.find(queue => queue.key === group.key));
    const tabs = queues.map(queue => {
      const n = queue.cards.length;
      const marked = learnedCount(queue);
      return `<button type="button" data-study-subject="${escape(queue.key)}" aria-pressed="${active === queue}"
        aria-label="${escape(queue.label)} ${n} 张，已学 ${marked} 张">
        <b>${escape(queue.label)} ${n}</b><small>${marked === n ? icon('check', 14) + '已学完' : '已学 ' + marked}</small></button>`;
    }).join('');
    return `<div class="art100d-study-total"><span>今日已学 <strong>${done} / ${total}</strong> 张</span><span>还剩 ${total - done} 张</span></div>
      <progress aria-label="今日卡片学习进度" value="${done}" max="${total}"></progress>
      <div class="art100d-study-subjects" role="group" aria-label="今日科目">${tabs}</div>
      <div class="art100d-study-meta" role="status">
        <span><strong>${escape(group.label)}　${index + 1} / ${count}</strong>　该科已学 ${learned} 张</span>
        <span>${active === all ? `全部 · 第 ${active.position + 1} / ${total} 张` :
          learned === count ? '该科已学完' : `该科还剩 ${count - learned} 张`}</span>
      </div>`;
  }

  function studyAction(ui) {
    const { all, active, queues } = ui.study;
    const remaining = active.cards.length - learnedCount(active);
    if (!remaining) {
      const next = queues.find(queue => queue !== all && queue.cards.some(card => !card.learned));
      if (next) return button('继续学' + escape(next.label) + icon('chevron-right', 16), `data-study-next="${escape(next.key)}"`, true);
      return ui.data.canGrade ? button('我已学完，开始闭卷过关', 'data-study-test', true) : button('全部已学完', 'disabled');
    }
    const card = currentCard(ui);
    if (card.learned) return button('已学 · 继续未学卡', 'data-study-continue', true);
    if (card.saving) return button('正在保存…', 'disabled data-study-mark', true);
    return button(remaining === 1 ? '标记已学' : '已学，下一张', 'data-study-mark', true);
  }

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
    const queue=load.queue;
    const priority=queue ? `<div class="art100d-meta">
      ${queue.selected.map(item=>`<div>${escape(item.reason)} · 第 ${escape(item.dayIndex)} 天 · ${escape(item.title)} 第 ${escape(item.segment)} 段</div>`).join('')}
      ${queue.classicCount?`<div>古诗文已占用 ${escape(queue.classicCount)} 个必练名额</div>`:''}
      ${queue.carriedDone?'<div>今日已补练一段，计入本科限量。</div>':''}
      ${queue.unmatchedCount?'<div>部分已讲考点暂无对应卡，保留现有学习范围。</div>':''}
      ${queue.carry?button('补练第 '+escape(queue.carry.dayIndex)+' 天的一段',`data-short="carry" data-carry-day="${escape(queue.carry.dayIndex)}" data-part="${escape(queue.carry.page)}"`):''}
      </div>`:'';
    const assigned=queue?queue.currentCount:load.required.count;
    if (ui.study) {
      const short = load.short.count === 3 ? '3 卡短练' : '短练 ' + load.short.count + ' 段';
      return `<section class="art100d-study-practice" aria-label="背诵任务分级">
        <div><strong>${escape(group.label)}练习</strong>
          <small>${load.cards} 张原卡 · ${load.blanks} 空 · ${load.teacherLimit ? '老师已减量，' : ''}必练 ${load.required.count} 段，约 ${load.required.minutes} 分钟</small>
        </div>
        ${priority}<div class="art100d-actions">${load.short.count?button(short, 'data-short="starter"'):''}
          ${button('分组练习' + icon('chevron-down', 16), 'data-study-groups aria-expanded="false" aria-controls="art100d-study-groups"')}
          ${load.teacherLimit && assigned ? button('完成老师指定的 ' + assigned + ' 段', 'data-short="assigned"') : ''}</div>
        <div id="art100d-study-groups" hidden>
          <p>必练 ${load.required.count} 段，共 ${load.required.blanks} 空。每段最多 8 空，每组最多 3 段。</p>
          ${levels}<p>${escape(overview)}</p>
        </div>
      </section>`;
    }
    return `<section class="art-short-options" aria-label="背诵任务分级">
      <p>${escape(group.label)} · ${load.cards} 张原卡，${load.blanks} 空。${load.teacherLimit?'老师已减量，':''}必练 ${load.required.count} 段、${load.required.blanks} 空，约 ${load.required.minutes} 分钟。</p>
      ${priority}<div class="art100d-actions">${load.short.count?button(load.short.count===3?'3 卡短练':'短练 '+load.short.count+' 段','data-short="starter"',true):''}
        ${load.teacherLimit && assigned?button('完成老师指定的 '+assigned+' 段','data-short="assigned"'):''}</div>
      <details><summary>按层次分组练习 · 每段最多 8 空</summary>${levels}<p>${escape(overview)}</p></details></section>`;
  }

  const studyLandscape = `<svg class="art100d-study-landscape" aria-hidden="true" viewBox="0 0 720 142" preserveAspectRatio="none">
    <circle cx="624" cy="76" r="24" fill="#d9ab65" opacity=".5"/>
    <path d="M0 94Q66 61 94 65T154 84L198 91 Q234 89 290 107L385 99Q446 85 478 80L506 71 533 76 550 86Q572 103 611 73L639 56 673 50 710 32 720 38V142H0Z" fill="#acbfae" fill-opacity=".3"/>
    <path d="M0 56 26 71 47 74 85 92 112 93 149 107 199 116 231 118 390 128 470 118 491 108 530 95 578 99 608 90 635 85 666 65 720 53V142H0Z" fill="#89aaa1" fill-opacity=".27"/>
    <path d="M0 92 45 96 72 105 103 111 118 118 151 123 217 134 280 142H0ZM720 80 683 86 650 104 605 111 567 120 494 129 426 142H720Z" fill="#508275" fill-opacity=".25"/>
    <path transform="translate(65 10)" d="M510 52q5-2 10 3 2-6 8-7m-43 14q4-1 7 2 1-3 5-5m40-24q5-1 8 3 1-4 6-6" fill="none" stroke="#5b7b72" stroke-width="1.35"/>
    </svg>`;

  function studyMarkup(ui) {
    const card = currentCard(ui);
    if (!card) return '<p role="status">当天暂无可学习的卡片。</p>';
    const { group, item, index, learned } = card;
    const { active, back } = ui.study;
    const tags = [...new Set([item.chapter, item.volume].filter(Boolean))];
    const front = item.frontContent ? { ...item, content: item.frontContent, images: item.frontImages, highlights: [] } : null;
    const content = back ? contentMarkup(item, 'recite') : front ? contentMarkup(front, 'test') : escape(item.chapter || group.label);
    const verse = group.key === 'cn' && ((back ? item.content : item.frontContent) || '').length < 90 &&
      !(back ? item.images : item.frontImages)?.length;
    return `<section class="art100d-study" aria-label="逐张学习">
      <div data-study-progress>${studyProgress(ui)}</div>
      <article class="art100d-study-face" data-card-face aria-label="${escape(group.label)}第 ${index + 1} 张">
        ${verse ? studyLandscape : ''}
        <div class="art100d-study-side">
          <h3 tabindex="-1">${back ? '背面 · 完整要点' : '正面 · 语境提示'}</h3>
          ${ui.focusRef===null&&item.sequence?'<span>第 '+escape(item.sequence)+' 张</span>':''}<span data-study-badge>${learned ? '已学' : ''}</span>
          ${ui.data.canGrade ? review().markButton(ui, group, item) : ''}
        </div>
        <div class="art100d-study-copy">
          ${tags.length && (front || back) ? `<div class="art120d-knowledge-tags" aria-label="关联知识">${tags.map(tag => `<span class="art120d-knowledge-tag">${escape(tag)}</span>`).join('')}</div>` : ''}
          <div class="art100d-content ${back ? 'is-highlighted' : ''}">${content}</div>
        </div>
      </article>
      <div class="art100d-study-controls">
        <div class="art100d-study-nav" aria-label="卡片翻阅">
          ${button(icon('chevron-left', 16) + '上一张', `data-study-move="-1" ${active.position ? '' : 'disabled'}`)}
          ${button(back ? '翻回正面' : '翻到背面', 'data-study-flip')}
          ${button('下一张' + icon('chevron-right', 16), `data-study-move="1" ${active.position === active.cards.length - 1 ? 'disabled' : ''}`)}
        </div>
        <div class="art100d-study-footer">${studyAction(ui)}</div>
      </div>
      ${loadOptions(ui, group)}
      <small class="art100d-study-hint">切科保留位置，翻页与短练不计入已学。</small>
    </section>`;
  }

  function showStudyCard(ui, focus) {
    ui.study.navigation++;
    status(ui);
    renderDialog(ui);
    const target = ui.dialog.querySelector(focus) || ui.dialog.querySelector('[data-card-face] h3');
    target?.focus({ preventScroll: true });
    const face = ui.dialog.querySelector('[data-card-face]');
    // Keep the start of a long card visible, including after paging from its bottom.
    const header = ui.dialog.querySelector('.art100d-dialog-header');
    if (face && face.getBoundingClientRect().top < header.getBoundingClientRect().bottom) ui.dialog.scrollTop = 0;
  }

  function chooseStudySubject(ui, key, restart) {
    const queue = ui.study.queues.find(subject => subject.key === key);
    if (!queue) return;
    if (restart || queue.position == null) queue.position = firstUnlearned(queue);
    ui.study.active = queue;
    ui.study.back = false;
    showStudyCard(ui, '[data-study-subject][aria-pressed="true"]');
  }

  function continueStudy(ui) {
    const queue = ui.study.active;
    const next = queue.cards.findIndex((card, i) => i > queue.position && !card.learned);
    if (next >= 0) queue.position = next;
    else if (queue.cards.some(card => !card.learned)) queue.position = firstUnlearned(queue);
    else return showStudyCard(ui, '.art100d-study-footer button:enabled');
    ui.study.back = false;
    showStudyCard(ui, '.art100d-study-footer button:enabled');
  }

  // Update counts without replacing a newly selected card, quiz opener or expanded practice group.
  function refreshStudyCounts(ui) {
    const pill = document.activeElement?.dataset.studySubject;
    const actionFocused = document.activeElement?.closest('.art100d-study-footer');
    ui.dialog.querySelector('[data-study-progress]').innerHTML = studyProgress(ui);
    ui.dialog.querySelector('[data-study-badge]').textContent = currentCard(ui).learned ? '已学' : '';
    const footer = ui.dialog.querySelector('.art100d-study-footer');
    footer.innerHTML = studyAction(ui);
    if (pill) [...ui.dialog.querySelectorAll('[data-study-subject]')].find(el => el.dataset.studySubject === pill)?.focus({ preventScroll: true });
    if (actionFocused) footer.querySelector('button:enabled')?.focus({ preventScroll: true });
  }

  async function saveStudyCard(ui, target) {
    const card = currentCard(ui);
    if (!card || card.learned || card.saving) return;
    const { study } = ui;
    const { navigation } = study;
    const { group, item } = card;
    card.saving = true;
    target.disabled = true;
    target.textContent = '正在保存…';
    let failure = '';
    try {
      const saved = await request('/study-mark', { dayIndex: ui.selection, subjectKey: group.key, itemId: item.id, learned: true });
      if (saved?.itemId !== item.id || saved.learned !== true) throw new Error('学习进度未确认，请重试。');
    } catch (error) {
      failure = error.message || '学习进度未保存，请重试。';
    }
    card.saving = false;
    if (!ui.dialog.open || study !== ui.study || views.get(ui.view.host) !== ui.view) return;
    if (!failure) card.learned = true;
    if (failure || navigation !== study.navigation) {
      refreshStudyCounts(ui);
      if (failure) {
        status(ui, `${group.label}第 ${card.index + 1} 张未保存。${failure}`, true);
        if (navigation === study.navigation) ui.dialog.querySelector('[data-study-mark]')?.focus({ preventScroll: true });
      }
      return;
    }
    continueStudy(ui);
  }

  function addStudySwipe(ui) {
    let touch;
    ui.dialog.addEventListener('keydown', event => {
      if (!ui.study || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
          event.target.closest('input,textarea,select,details,[contenteditable]')) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        moveStudyCard(ui, event.key === 'ArrowRight' ? 1 : -1);
      }
    });
    ui.dialog.addEventListener('touchstart', event => {
      touch = event.touches.length === 1 && event.target.closest('[data-card-face]') && !event.target.closest('button, .katex-display') ? event.touches[0] : null;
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
    if (!currentCard(ui)) return;
    const queue = ui.study.active;
    const next = queue.position + offset;
    if (next < 0 || next >= queue.cards.length) return;
    queue.position = next;
    ui.study.back = false;
    showStudyCard(ui, '[data-study-move="' + offset + '"]:enabled');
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
      const waiting = group?.progress?.awaitingTeacher || group?.progress?.canRetest === false || (!day && group?.canGrade === false);
      const guide = recite ? '按完整知识卡背诵，可遮住答案自查。' : !day && group?.holdReason ? escape(group.holdReason) : paper ?
        '可核对并打印纸卷，成绩由授课老师录入。' :
        group?.progress?.awaitingTeacher ? '本次答卷待老师复核，可先查看过关结果。' :
        waiting ? (group.progress.nextReviewAt ? `正式复测于 ${escape(group.progress.nextReviewAt)} 开放。当堂订正不计分、不改变灯色。` : '可先查看错卡，正式复测暂未开放。') :
        !day ? '可先回忆，再核对原文。闭卷复测答对后消除对应错卡，整科过关需完成整科闭卷。' :
        day && group?.progress?.light === 'pending' ? '建议先学卡片，也可以直接检测。交卷后查看结果。' :
        '正式复测计入成绩，按最新正确率更新灯色。';
      const quizMode = day ? (group?.progress?.light !== 'pending' ? 'full_retry' : 'initial') : 'wrong_only';
      const quizButtons = !recite && !paper && group ? `<div class="art100d-actions">
        ${!waiting && ui.data.canGrade && group.items.length ? button(day && quizMode === 'full_retry' ? '全科重新过关' :
          day ? '开始闭卷作答' : ui.view.compact ? '重测消灯' : '开始错题闭卷复测', `data-open-quiz="${quizMode}"`, true) : ''}
        ${day && (group.progress?.light !== 'pending' || group.latestAttemptId) ? button('查看过关结果', 'data-open-quiz="result"') : ''}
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
    const clickedImg = event.target.closest('img');
    if (clickedImg && !event.target.closest('button, a') && ui.dialog.contains(clickedImg) && window.MrxuFigures?.open) {
      event.preventDefault();
      event.stopPropagation();
      return window.MrxuFigures.open(clickedImg, clickedImg);
    }
    const target = event.target.closest('button');
    if (!target || target.disabled || !ui.dialog.contains(target)) return;
    if (target.hasAttribute('data-art100d-close')) return ui.close();
    if (target.hasAttribute('data-review-subject')) {
      ui.reviewSubject = target.dataset.reviewSubject;
      ui.group = '';
      renderDialog(ui);
      ui.dialog.querySelector('[data-review-subject][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (target.hasAttribute('data-unmastered')) {
      const group = ui.view.compact ? currentCard(ui)?.group : activeGroup(ui);
      return review().markUnmastered(ui, target, group, ui.selection, body => request('/study-mark', body), status);
    }
    if (target.hasAttribute('data-study-test')) {
      ui.dialog.querySelector('[data-art100d-body]').replaceChildren();
      return void loadPanel(ui, 'day', 'test');
    }
    if (target.dataset.studySubject) return chooseStudySubject(ui, target.dataset.studySubject, false);
    if (target.dataset.studyNext) return chooseStudySubject(ui, target.dataset.studyNext, true);
    if (target.dataset.studyMove) return moveStudyCard(ui, Number(target.dataset.studyMove));
    if (target.hasAttribute('data-study-flip')) {
      ui.study.back = !ui.study.back;
      return showStudyCard(ui, '[data-study-flip]');
    }
    if (target.hasAttribute('data-study-groups')) {
      const groups = ui.dialog.querySelector('#art100d-study-groups');
      groups.hidden = !groups.hidden;
      target.setAttribute('aria-expanded', String(!groups.hidden));
      return;
    }
    if (target.hasAttribute('data-study-continue')) return continueStudy(ui);
    if (target.hasAttribute('data-study-mark')) return saveStudyCard(ui, target);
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
    if (target.dataset.calendarDay) return void loadPanel(ui, 'day', ui.allowRecite || (document.querySelector('meta[name="five-desk"]')&&Number(target.dataset.calendarDay)<=100) ? 'recite' : 'test', Number(target.dataset.calendarDay));
    if (target.dataset.print === ui.stage) return void printSheet(ui, target.dataset.print);
    if (target.hasAttribute('data-short')) {
      const current=ui.stage==='recite' && ui.view.compact?currentCard(ui)?.group:activeGroup(ui);
      if (!current) return;
      if (ui.study) ui.study.navigation++;
      return launchQuiz(ui.view,{dayIndex:Number(target.dataset.carryDay||ui.selection),subjectKey:current.key,subjectLabel:current.label,
        short:target.dataset.short,page:Number(target.dataset.part || 0)},{mode:'initial'},()=>{
          if (views.get(ui.view.host) !== ui.view) return;
          cache()?.invalidate(path + '/day?');
          if (target.dataset.carryDay && ui.dialog.open) return void loadPanel(ui,'day',ui.stage,ui.selection,true);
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
    const isHumanities = humanitiesSubjects.has(course?.subjectKey);
    return window.MingshiV2Components.ArtQuiz?.open({
      course: '100d', owner: view.owner, title: '知识背诵闭卷过关', unit: '卡', submitInk: true,
      showAllResults: true,
      humanitiesSelfCheck: isHumanities,
      penGuide: isHumanities
        ? '点选题干空位后手写或拍照上传，提交后立刻对照标答逐点自查。'
        : '点选题干空位后书写，交卷时自动标号，手写卡由老师复核。',
      ...course, opener, inputMode, onReturn,
      request: (route, body) => request('/' + route, body),
      selfCheck: body => request('/self-check', body),
      reportAnswerError: body => request('/answer-feedback', body),
      renderMath, onReviewChange: view.onReviewChange,
      renderQuestion: (item, index, canType, handwrite) => `<div class="art100d-knowledge-card">
        <div class="art100d-content">${contentMarkup(item, canType ? 'typing' : handwrite ? 'quiz-pen' : 'test')}</div></div>`,
      readAnswer: (element, item) => Array.from({ length: item.blankCount }, (_, index) =>
        element.querySelector(`[data-blank="${index}"]`)?.value ?? ''),
      renderReference: item => item.teacherContent ? `<details open class="art-quiz-reference-panel"><summary>原书标准答案与公式图</summary>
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
    openDialog(view, !opener?.dataset?.fiveDay && !view.calendar.current?.dayIndex && ['recite', 'test'].includes(action) ? 'review' : action, opener);
    return true;
  }, openReview(host, opener) {
    const view = views.get(host);
    if (view?.calendar) openDialog(view, 'review', opener);
    return Boolean(view?.calendar);
  } };
})();

;
/* frontend/components/art-120d.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const cache = () => window.MingshiV2Components.StudentTaskCache;
  const reviewTools = () => window.MingshiV2Components.ArtReview;
  const path = '/api/v1/art-120d/';
  const studyPath = '/api/art/120d/study-guide';
  const esc = value => api().escapeHtml(value);
  const views = new WeakMap();
  const detailLoads = new WeakMap();
  const refreshedDetails = new WeakMap();
  const knowledgePreviews = new WeakMap();
  let knowledgePreviewNumber = 0;
  const lights = {
    pending: '灰灯 · 未测', green: '绿灯 · 已过关', yellow: '黄灯 · 待复测',
    red: '红灯 · 需重刷', unassigned: '本日无题'
  };
  const modes = { online: '在线作答', pen: '平板手写', paper: '查看纸卷' };
  const request = (route, body, signal) => api().requestJson(path + route, {
    ...(body ? { method: 'POST', body, timeoutMs: route === 'submit' ? 120000 : 60000 } : {}),
    signal, upgradeOnLocked: false, cache: 'no-store'
  });
  const button = (label, attributes, primary = false) =>
    `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" ${attributes}>${label}</button>`;
  const icon = (name, size = 22) => window.MrxuIcons?.icon(name, size) || '';

  function eligible(state, session) {
    return session?.role === 'student' && Boolean(session.studentId) && !session.trial && !state?.scenePreview && (
      ['art', 'art_culture'].includes(session.gradeBand) || session.stage === 'art_culture' ||
      [session.user_scene, session.learnerCategory, state?.sceneCategory].includes('art_full') ||
      session.subscriptions?.some(grant => grant.allowedBand === 'art')
    );
  }

  function mount(host, state, session, options = {}) {
    if (!host) return false;
    const prior = views.get(host);
    const allowed = eligible(state, session);
    if (allowed && prior?.owner === session.studentId) return true;
    prior?.dialog?.close();
    views.delete(host);
    host.replaceChildren();
    host.hidden = !allowed || options.compact;
    host.onclick = null;
    if (!allowed) return false;

    const view = { host, owner: session.studentId, calendar: null, loading: false, error: '', dialog: null, ...options };
    views.set(host, view);
    host.onclick = event => {
      const target = event.target.closest('[data-training-open]');
      if (!target) return;
      const action = target.dataset.trainingOpen;
      if (action === 'retry') void loadCalendar(view);
      else if (action === 'weekly') {
        const gaokao = window.MingshiV2Components.ArtGaokaoWeekly;
        if (gaokao) gaokao.open(target, view.calendar?.current?.week, () => void loadWeeklyProgress(view));
        else window.MingshiV2Components.ArtWeekly?.open(target);
      }
      else if (view.calendar) openDialog(view, action, target);
    };
    void loadCalendar(view).then(() => resumeQuiz(view)).finally(() => view.onResumeChecked?.());
    return true;
  }

  function renderCard(view) {
    if (views.get(view.host) !== view) return;
    if (view.compact) return view.onCalendar?.(view.calendar, view.error, view.errorStatus);
    const current = view.calendar?.current;
    const sealed = view.calendar?.calendar.filter(slot => slot.sealed).length || 0;
    const sunday = current?.weekDay === 6;
    const gaokao = Boolean(window.MingshiV2Components.ArtGaokaoWeekly);
    const label = view.weekly ? `本周全科周考（已完成 ${view.weekly.completed}/${view.weekly.total || 6} 科）` : '本周全科周考';
    const schedule = current?.rest ? '周一错题复盘' : current?.dayIndex ? `第 ${current.week} 周 · Day ${current.dayIndex}` :
      current?.finished ? '120 天基础训练已结束' : '查看本周训练与周考任务';
    const status = view.error || (view.loading ? '正在读取训练排期…' : `${schedule} · 已通关 ${sealed}/${view.calendar?.trainingDays ?? view.calendar?.calendar.filter(slot => !slot.rest).length ?? 0} 个训练日`);
    const focusAction = view.host.contains(document.activeElement) ? document.activeElement.dataset.trainingOpen : '';
    view.host.innerHTML = `<section class="art100d-card art120d-card" aria-labelledby="art120d-title">
      <div><h2 id="art120d-title">② 基础题与周测训练</h2><p role="status">${esc(status)}</p></div>
      <div class="art100d-actions">${view.error ? button('重新读取', 'data-training-open="retry"') : view.calendar ? `
        ${current?.dayIndex ? button('开始今日训练', 'data-training-open="day"', !sunday) : ''}
        ${gaokao ? (!(current?.weeklyFinished ?? current?.finished) && current?.week ? button(label, 'data-training-open="weekly"', true) : '') :
          button('本周所学周测', 'data-training-open="weekly"', sunday)}
        ${button('训练日历', 'data-training-open="calendar"')}` : ''}</div>
    </section>`;
    if (focusAction) view.host.querySelector(`[data-training-open="${focusAction}"]`)?.focus({ preventScroll: true });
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
      view.calendar = await request('calendar');
      if (!view.compact) void loadWeeklyProgress(view);
    } catch (error) {
      view.errorStatus = error.status;
      view.error = error.message || '暂时无法读取训练排期。';
    } finally {
      view.loading = false;
      renderCard(view);
    }
    if (view.compact || views.get(view.host) !== view || !view.calendar || view.error || view.openedFromLink ||
        new URLSearchParams(window.location.search).get('task') !== 'art-120d') return;
    const current = view.calendar.current;
    const action = current?.rest ? 'review' : current?.dayIndex ? 'day' : 'calendar';
    const opener = view.host.querySelector('[data-training-open="' + action + '"]');
    if (opener) {
      view.openedFromLink = true;
      view.host.scrollIntoView({ block: 'start' });
      openDialog(view, action, opener);
    }
  }

  async function loadWeeklyProgress(view) {
    const current = view.calendar?.current;
    const gaokao = window.MingshiV2Components.ArtGaokaoWeekly;
    if (!gaokao || !current?.week || (current.weeklyFinished ?? current.finished) || view.loadingWeekly) return;
    view.loadingWeekly = true;
    try {
      const progress = await gaokao.readStatus(current.week);
      if (views.get(view.host) === view && view.calendar?.current?.week === current.week) {
        view.weekly = progress;
        renderCard(view);
      }
    } catch (_) { /* The entry remains available for a fresh request. */ }
    finally { view.loadingWeekly = false; }
  }

  function openDialog(view, pane, opener, selectedSubject = '') {
    if (view.dialog?.open) return;
    const dialog = document.createElement('dialog');
    const ui = {
      view, dialog, pane, opener, day: Number(opener?.dataset?.fiveDay)||view.calendar.current?.dayIndex || 1, groupKey: selectedSubject, mode: 'online',
      data: null, requestId: 0
    };
    dialog.className = 'art100d-dialog art120d-dialog no-print';
    dialog.setAttribute('aria-labelledby', 'art120d-dialog-title');
    dialog.innerHTML = `<header class="art100d-dialog-header"><div>
      <h2 id="art120d-dialog-title">${pane==='review'?'错题复盘':'120 天高考基础题'}</h2><p class="art100d-meta" data-caption></p>
      <p class="art120d-study-progress" data-study-progress role="status" hidden></p>
      <p class="art100d-dialog-status" data-status role="status"></p></div>
      ${button('关闭', 'data-close')}</header><div class="art100d-dialog-body" data-body></div>
      <footer class="art120d-study-footer" data-study-footer hidden></footer>`;
    dialog.onclose = () => {
      discardLearning(ui);
      dialog.remove();
      if (view.dialog === dialog) view.dialog = null;
      if (ui.handoff) return;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
      else if (opener?.dataset.trainingOpen && views.get(view.host) === view) {
        view.host.querySelector(`[data-training-open="${opener.dataset.trainingOpen}"]`)?.focus({ preventScroll: true });
      }
    };
    dialog.onclick = event => { void handleClick(ui, event); };
    document.body.append(dialog);
    view.dialog = dialog;
    dialog.showModal();
    void loadPane(ui, pane, ui.day, { keepGroup: Boolean(selectedSubject) });
  }

  function status(ui, message = '', isError = false) {
    const target = ui.dialog.querySelector('[data-status]');
    target.textContent = message;
    target.toggleAttribute('data-error', isError);
  }

  function groupKey(ui, group) {
    return ui.pane === 'review' ? `${group.dayIndex}/${group.subjectKey}` : group.key;
  }

  function activeGroup(ui) {
    const groups = ui.pane === 'review' ? reviewTools().reviewGroups(ui) : ui.data?.subjects || [];
    return groups.find(group => groupKey(ui, group) === ui.groupKey) ||
      groups.find(group => group.items.length && group.progress?.light === 'pending') ||
      groups.find(group => group.items.length) || groups[0];
  }

  function discardLearning(ui) {
    ui.loadController?.abort();
    knowledgePreviews.get(ui.dialog)?.close(false);
    ui.data = null;
    ui.studyGroups = null;
    ui.studyMarks = null;
    ui.dialog.querySelector('[data-body]').replaceChildren();
    ui.dialog.querySelector('[data-study-footer]').replaceChildren();
    updateStudyProgress(ui);
  }

  function studyGuideRequest(params, signal) {
    return api().requestJson(`${studyPath}?${params}`, { signal, timeoutMs: 40000, upgradeOnLocked: false, cache: 'no-store' });
  }

  async function loadStudyGuide(ui, controller, id) {
    const current = () => ui.dialog.open && ui.requestId === id && !controller.signal.aborted;
    const dayRoute = `day?day=${ui.day}`;
    const taskCache = ui.view.compact ? cache() : null;
    ui.data = null;
    ui.pending = true;
    status(ui);
    renderPanel(ui);
    try {
      if (!ui.studyGroups) {
        const day = await (taskCache ? taskCache.read(path + dayRoute) : request(dayRoute, null, controller.signal));
        if (!current()) return;
        ui.studyGroups = day.subjects.filter(group => group.items.length).map(({ key, label }) => ({ key, label }));
        if (!ui.studyGroups.some(group => group.key === ui.groupKey)) {
          ui.groupKey = day.subjects.find(group => group.items.length && group.progress?.light === 'pending')?.key || ui.studyGroups[0]?.key || '';
        }
        renderPanel(ui);
      }
      if (ui.groupKey) {
        const params = new URLSearchParams({ day: ui.day, subject: ui.groupKey });
        const data = await studyGuideRequest(params, controller.signal);
        if (!current()) return;
        ui.data = data;
        ui.studyMarks = null;
        pollStudyDetails(ui, params, controller.signal, current);
      }
      ui.pending = false;
      renderPanel(ui);
    } catch (error) {
      if (!current()) return;
      ui.pending = false;
      renderPanel(ui);
      status(ui, error.message || '读取详解失败，请重试。', true);
    }
  }

  function pollStudyDetails(ui, params, signal, current) {
    const delays = [1500, 3500, 7500];
    const schedule = () => {
      if (current() && delays.length && activeGroup(ui)?.items.some(item => item.detail_analysis_status === 'pending')) {
        setTimeout(poll, delays.shift());
      }
    };
    async function poll() {
      if (!current()) return;
      try {
        const result = await studyGuideRequest(params, signal);
        if (!current()) return;
        const nextGroup = result.subjects.find(group => group.key === ui.groupKey);
        const group = activeGroup(ui);
        if (!nextGroup || !group) return;
        const updated = new Map(nextGroup.items.map(item => [item.id, item]));
        for (const item of group.items) {
          const newer = updated.get(item.id);
          if (item.detail_analysis_status !== 'pending' || !newer || newer.detail_analysis_status === 'pending') continue;
          Object.assign(item, newer);
          const panel = [...ui.dialog.querySelectorAll('[data-detail-question]')]
            .find(element => element.dataset.detailQuestion === item.id);
          const target = panel?.querySelector('[data-detail-content]');
          if (target) {
            const preview = knowledgePreviews.get(ui.dialog);
            if (preview && target.contains(preview.control)) preview.close(false);
            target.innerHTML = detailContents(item);
            renderMath(target);
          }
        }
        if (JSON.stringify(group.microGuides) !== JSON.stringify(nextGroup.microGuides)) {
          group.microGuides = nextGroup.microGuides;
          const guide = ui.dialog.querySelector('[data-study-micro-guide]');
          guide.innerHTML = microGuideMarkup(group);
          renderMath(guide);
        }
        updateStudyRetry(ui);
      } catch { /* The loaded question and answer remain available while an explanation is generated. */ }
      schedule();
    }
    schedule();
  }

  async function loadPane(ui, pane, day = ui.day, { keepGroup = false } = {}) {
    if (pane !== 'learn' && ui.pane === 'learn') discardLearning(ui);
    ui.loadController?.abort();
    const controller = new AbortController();
    ui.loadController = controller;
    ui.pane = pane;
    ui.day = day;
    if (!keepGroup) ui.groupKey = '';
    const id = ++ui.requestId;
    if (pane === 'learn') return loadStudyGuide(ui, controller, id);
    const route = pane === 'day' ? `day?day=${day}` : 'review?queue=1';
    const shared = ui.view.compact && pane === 'day' ? cache() : null;
    ui.data = pane === 'calendar' ? null : shared?.peek(path + route) || null;
    ui.pending = !ui.data && pane !== 'calendar';
    status(ui);
    if (ui.pending || pane === 'calendar') renderPanel(ui);
    if (pane === 'calendar') return;
    try {
      const data = ui.data || await (shared ? shared.read(path + route) : request(route, null, controller.signal));
      if (!ui.dialog.open || ui.requestId !== id) return;
      ui.data = data;
      ui.pending = false;
      status(ui);
      renderPanel(ui);
    } catch (error) {
      if (ui.dialog.open && ui.requestId === id) {
        ui.pending = false;
        renderPanel(ui);
        status(ui, error.message || '读取失败，请重试。', true);
      }
    }
  }

  function calendarMarkup(calendar) {
    const weeks = new Map();
    for (const slot of calendar.calendar) {
      if (!weeks.has(slot.week)) weeks.set(slot.week, []);
      weeks.get(slot.week).push(slot);
    }
    return `<p class="art100d-meta">120 个自然日 · ${calendar.trainingDays ?? calendar.calendar.filter(slot => !slot.rest).length} 个训练日 · 周日另有周测 · 周一复盘。</p>
      <div class="art100d-calendar art120d-calendar">${[...weeks].map(([week, slots]) => `
        <section class="art100d-week"><h3>第 ${esc(week)} 周</h3>${slots.map(slot => {
          const today = slot.date === calendar.today ? 'aria-current="date"' : '';
          const date = esc(slot.date.slice(5));
          if (slot.rest && today) return `<button type="button" data-pane="review" data-open-review ${today}>周一复盘<small>${date}</small></button>`;
          if (slot.rest) return `<span class="art100d-rest-label">周一复盘<small>${date}</small></span>`;
          const label = esc(`${slot.date}，Day ${slot.dayIndex}${slot.sealed ? '，已点亮通关印章' : ''}`);
          return `<button type="button" data-day="${esc(slot.dayIndex)}" data-sealed="${Boolean(slot.sealed)}" ${today} aria-label="${label}">
            Day ${esc(slot.dayIndex)}<small>${date}${slot.sealed ? ' ✓' : ''}</small></button>`;
        }).join('')}</section>`).join('')}</div>`;
  }

  function badge(progress) {
    const light = Object.hasOwn(lights, progress?.light) ? progress.light : 'pending';
    if (light === 'pending' && progress?.awaitingTeacher) {
      return `<span class="art100d-badge is-pending-review">待老师复核${progress.pendingCount ? ` ${esc(progress.pendingCount)}题` : ''}</span>`;
    }
    const stats = progress?.cardStats;
    if (stats && !progress.pendingCount) return `<span class="art100d-badge is-${light}">绿灯已过关 ${esc(stats.passed)} · 黄灯待补漏 ${esc(stats.partial)} · 红灯未掌握 ${esc(stats.failed)}</span>`;
    const denominator = progress?.autoGradedCount > 0 ? progress.autoGradedCount : progress?.total;
    const count = !['pending', 'unassigned'].includes(light) && denominator ? ` ${progress.correct}/${denominator}` : '';
    const pending = progress?.pendingCount > 0 ? ` · ${progress.pendingCount}题待复核` : '';
    return `<span class="art100d-badge is-${light}">${lights[light]}${esc(count)}${esc(pending)}</span>`;
  }

  function safeImage(value) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
      const url = new URL(value, window.location.origin);
      return (url.protocol === 'https:' || url.origin === window.location.origin) && !url.username && !url.password ? url.href : '';
    } catch { return ''; }
  }

  function sourceParts(urls = [], { print = false, explanation = false, questionNumber } = {}) {
    const used = new Set();
    const image = index => {
      const url = safeImage(urls[index]);
      if (!url) return '';
      const label = `${explanation ? '标准答案图' : '原题图'}第 ${index + 1} 段`;
      const src = !print && !explanation ? cache()?.image(urls[index]) || url : url;
      const imageType = explanation ? 'data-answer-image' : 'data-question-image';
      const markup = `<img src="${esc(src)}" alt="${label}" data-course-image="${esc(url)}" ${imageType} decoding="async"${explanation && !print ? ' loading="lazy"' : ''}>`;
      if (print) {
        const caption = questionNumber && (explanation || urls.length > 1) ?
          `<span class="art120d-print-scan-caption">第 ${esc(questionNumber)} 题 · ${label}</span>` : '';
        return `<span class="art120d-print-scan">${caption}${markup}</span>`;
      }
      return `<span class="art120d-scan"><span data-scan-frame>${markup}</span></span>`;
    };
    return {
      text: value => String(value ?? '').split(/(\$\$[^]*?\$\$|\$[^$\n]+\$|\{\{image:\d+\}\})/g).map(part => {
        const match = part.match(/^\{\{image:(\d+)\}\}$/);
        if (!match) return esc(part);
        const index = Number(match[1]) - 1;
        used.add(index);
        return image(index);
      }).join(''),
      remaining: () => urls.map((_, index) => used.has(index) ? '' : image(index)).join('')
    };
  }

  function choiceOptions(item, formatter) {
    return (item.options || []).map(option => ({
      raw: option, html: formatter.text(option),
      inScan: /^\s*[A-HＡ-Ｈ][.．、]\s*见原题选项[。.]?\s*$/u.test(option)
    }));
  }

  function questionImages(item) {
    return item.images?.length ? item.images : item.question_image_url ? [item.question_image_url] : [];
  }

  function questionContent(item, index, interactive = false) {
    const source = sourceParts(questionImages(item));
    const stem = source.text(item.stem ?? item.content);
    const options = choiceOptions(item, source);
    const labelPattern = /^\s*([A-HＡ-Ｈ])[\s.．、:：)）]/u;
    const labels = options.map(option => option.raw.match(labelPattern)?.[1]?.normalize('NFKC'));
    const optionControls = interactive && item.gradingMode === 'choice' &&
      options.length > 1 && labels.every(Boolean) && new Set(labels).size === labels.length;
    const optionsToShow = options.map((option, i) => {
      if (!optionControls) return option.inScan ? '' : `<li class="art100d-content">${option.html}</li>`;
      const type = item.selectionMode === 'multiple' || item.multipleChoice === true ? 'checkbox' : 'radio';
      return `<li><label class="art120d-option"><input type="${type}" name="art120d-option-${index}" data-option
        value="${labels[i]}"><span class="art100d-content">${option.inScan ? labels[i] : option.html}</span></label></li>`;
    }).join('');
    const optionMarkup = optionsToShow ? `<ul class="art120d-options${optionControls && options.every(option => option.inScan) ? ' is-letter-only' : ''}"
      aria-label="第 ${esc(item.sequence)} 题选项">${optionsToShow}</ul>` : '';
    const typed = interactive && !optionControls ? textAnswerMarkup(item, index) : '';
    return `<div class="art100d-content">${stem}</div>${optionMarkup}<div class="art100d-content">${source.remaining()}</div>${typed}`;
  }

  function textAnswerMarkup(item, index) {
    const number = esc(item.sequence);
    const hint = '<small class="art-quiz-voice-hint" data-quiz-typed-label>可直接点键盘麦克风口述作答，说完核对错字再交</small>';
    const longAnswer = (title, part) => {
      const id = `art-long-${index}-${part}`;
      return `<div class="art-voice-field" data-quiz-typed-label>
        <label for="${id}">${title}</label>
        <textarea id="${id}" class="v2-input" data-voice-answer data-typed ${part ? `data-subquestion="${part}"` : ''}
          maxlength="4096" rows="${part ? 2 : 3}"></textarea></div>`;
    };
    if (item.subquestionCount > 1) return `<div class="art-compound-fields">${hint}${Array.from(
      { length:item.subquestionCount }, (_,i) => longAnswer(`第 (${i+1}) 问`,i+1)).join('')}</div>`;
    if (item.gradingMode === 'rubric') return hint + longAnswer(`第 ${number} 题作答`,0);
    const label = item.gradingMode === 'choice'
      ? (item.multipleChoice || item.selectionMode === 'multiple' ? '多选字母（连写）' : '单选字母') : '填空答案';
    return `<label data-quiz-typed-label>第 ${number} 题${label}<input type="text" class="v2-input" data-typed
      maxlength="4096" autocomplete="off" spellcheck="false"></label>`;
  }

  function paperQuestionMarkup(ui, group, item, index) {
    const wrong = group.progress?.wrongIds?.includes(item.id);
    return `<li class="art100d-item art120d-question">
      <div class="art100d-item-index">${esc(item.sequence)}. <small>${esc(item.module)}</small>
      ${wrong && ui.pane === 'day' ? '<span class="art100d-badge is-red">上次错题</span>' : ''}</div>
      ${item.lastMistake?.missedPoints?.length ? `<p class="art-quiz-missed-hint">上次漏点 · ${esc(item.lastMistake.missedPoints.join('、'))}</p>` : ''}
      ${questionContent(item, index)}</li>`;
  }
  function compactLesson() {
    try { return sessionStorage.getItem('mrxu.explanation.mode')!=='standard'; }
    catch { return true; }
  }
  function originBadge(item) {
    const label=item.detail_origin || (item.detail_analysis_json?'预存详解':item.detail_analysis_status==='pending'?'按需生成':
      item.solutionImages?.length||item.answer_image_url?'仅原图':'待审');
    return `<span class="art100d-badge" data-review-origin>${esc(label)}</span>`;
  }

  function referenceContent(item) {
    const images = item.solutionImages?.length ? item.solutionImages : item.answer_image_url ? [item.answer_image_url] : [];
    const expected = Object.hasOwn(item, 'teacherContent') ? item.teacherContent : item.answer;
    const answerText = Array.isArray(expected) ? expected.join('；') : expected;
    if (!item.analysis && !images.length && !answerText) return '';
    const source = sourceParts(images, { explanation: true, questionNumber: item.sequence });
    const answer = source.text(answerText);
    const text=item.detail_analysis_json?.edition?'':String(item.analysis||'');
    const [main,...extra]=text.split(/(?=(?:解法|方法|思路)[二三四2-4][：:、.．\s])/u);
    const analysis=source.text(main);
    const others=extra.length?`<details data-extra-method ${compactLesson()?'':'open'}>
      <summary>其他解法 · 先学会第一种再看</summary>${extra.map(line=>`<p class="art100d-content">${source.text(line)}</p>`).join('')}</details>`:'';
    return `<div class="art120d-answer">
      ${answer ? `<p class="art100d-content"><strong>答案</strong> ${answer}</p>` : ''}
      ${analysis ? `<p class="art100d-content"><strong>解析</strong> ${analysis}</p>` : ''}
      ${others}${source.remaining()}${item.correctionNote?`<p role="note">${esc(item.correctionNote)}</p>`:''}</div>`;
  }

  function renderReference(item, result) {
    const current = refreshedDetails.get(result)?.get(item.id) || item;
    const detail = current.detail_analysis_status === 'unavailable' && !current.detail_analysis_links && !current.detail_analysis_json
      ? '' : detailPanel(item, result, current);
    const reference = referenceContent(item);
    if (!reference) return detail;
    return `<details open><summary>教师版答案解析</summary>${reference}</details>
      ${item.graded === false && result.canSelfScore === true ?
        '<p class="art-quiz-meta">请对照标准答案和解析核对本题。请逐题选择「正确」或「有误」，未核对的题目暂不计分。</p>' : ''}
      ${detail}`;
  }

  function detailPanel(item, scope, content = item) {
    return `<div ${detailScope(item.id, scope)}>
      <div data-detail-content>${detailContents(content)}</div></div>`;
  }

  function detailScope(questionId, scope) {
    return `data-detail-question="${esc(questionId)}" data-detail-attempt="${esc(scope.attemptId || '')}"
      data-detail-day="${esc(scope.dayIndex || '')}" data-detail-subject="${esc(scope.subjectKey || '')}"${scope.learn ? ' data-detail-learn' : ''}`;
  }

  function knowledgeTag(kind, link, prefix) {
    return `<button type="button" class="art120d-knowledge-tag" data-detail-link="${kind}" data-link-id="${esc(link.id)}"
      data-link-title="${esc(link.title)}" aria-expanded="false">${prefix}：${esc(link.title)}</button>`;
  }

  function detailContents(item) {
    const detail = item.detail_analysis_json;
    const links = item.detail_analysis_links || {};
    const cards = detail?.linked_cards?.length ? detail.linked_cards : links.linked_cards || [];
    const guides = detail?.linked_guides?.length ? detail.linked_guides : links.linked_guides || [];
    const basics = (detail?.prerequisite_basics || []).map(title => {
      const card = cards.find(link => link.title.replace(/\s+/g, '') === title.replace(/\s+/g, ''));
      return `<li>${card ? knowledgeTag('card', card, '前置基础') : esc(title)}</li>`;
    });
    const tags = [...cards.map(link => knowledgeTag('card', link, '关联背诵卡')),
      ...guides.map(link => knowledgeTag('guide', link, '关联讲义'))];
    const connection = tags.length ? `<h5>知识关联</h5><div class="art120d-knowledge-tags">${tags.join('')}</div>` : '';
    const availability = item.detail_analysis_status === 'pending' ? '<p role="status">详解准备中，可先查看教师版答案与解析。</p>' :
      item.detail_analysis_status === 'unavailable' ? '<p>本题四维详解暂不可用。</p>' : '';
    if (!detail) return `<section class="art120d-detail">${originBadge(item)}${availability}${connection}</section>`;
    return `<section class="art120d-detail">${originBadge(item)}<h4>零基础详解与知识关联</h4>
      <section class="art120d-detail-card art120d-detail-hook" data-detail-dimension="hook_line">
        <h5>一句话破题</h5><p class="art100d-content">${esc(detail.hook_line)}</p></section>
      <section class="art120d-detail-card art120d-detail-model" data-detail-dimension="formula_or_model">
        <h5>公式 / 模型 / 答题模板卡</h5><p class="art100d-content">${esc(detail.formula_or_model)}</p></section>
      <section class="art120d-detail-card" data-detail-dimension="step_by_step">
        <h5>2–4 步拆解</h5><ol class="art120d-detail-steps">${detail.step_by_step.map(step => `<li>
          <div><h6>${esc(step.step_title)}</h6><p class="art100d-content">${esc(step.action)}</p>
          ${step.pitfall ? `<p class="art120d-detail-pitfall art100d-content"><strong>易错点</strong> ${esc(step.pitfall)}</p>` : ''}</div></li>`).join('')}</ol></section>
      <section class="art120d-detail-card" data-detail-dimension="prerequisite_basics">
        <h5>前置基础补漏</h5><ul class="art120d-detail-basics">${basics.join('')}</ul></section>
      ${detail.rubric?.length?`<section class="art120d-detail-card" data-review-rubric><h5>主观题核对量表</h5>
        <p>请对照原答逐项检查，缺少依据时标记漏点。</p>
        <ol>${detail.rubric.map(point=>`<li>${esc(point)}</li>`).join('')}</ol></section>`:''}
      ${connection}</section>`;
  }

  function readQuizResult(course, attemptId) {
    const params = new URLSearchParams({ day: course.dayIndex, subject: course.subjectKey, attemptId });
    return request(`result?${params}`);
  }

  function updateDetailPanels(root, result, latest) {
    if (latest?.attemptId !== result.attemptId || !Array.isArray(latest.items)) return;
    const patches = refreshedDetails.get(result) || new Map();
    refreshedDetails.set(result, patches);
    const latestItems = new Map(latest.items.map(item => [item.id, item]));
    const panels = new Map([...root.querySelectorAll('[data-detail-question]')]
      .filter(panel => panel.dataset.detailAttempt === result.attemptId)
      .map(panel => [panel.dataset.detailQuestion, panel]));
    for (const item of result.items) {
      const previous = patches.get(item.id) || item;
      const updated = latestItems.get(item.id);
      if (previous.detail_analysis_json || !updated ||
          (!updated.detail_analysis_json && (previous.detail_analysis_status !== 'pending' ||
            updated.detail_analysis_status !== 'unavailable'))) continue;
      const detail = { detail_origin:updated.detail_origin, detail_analysis_json: updated.detail_analysis_json, detail_analysis_status: updated.detail_analysis_status,
        detail_analysis_links: updated.detail_analysis_links || previous.detail_analysis_links };
      patches.set(item.id, detail);
      const panel = panels.get(item.id)?.querySelector('[data-detail-content]');
      if (panel) {
        panel.innerHTML = detailContents(detail);
        if (detail.detail_analysis_json) renderMath(panel);
      }
    }
  }

  function refreshPendingDetails(root, result, course) {
    const parent = root.closest('dialog');
    const preview = knowledgePreviews.get(parent);
    if (preview && !preview.panel.isConnected) preview.close(false);
    if (detailLoads.get(root)?.result === result) return;
    const load = { result };
    detailLoads.set(root, load);
    if (!result.attemptId) return;
    const stop = () => { if (detailLoads.get(root) === load) detailLoads.delete(root); };
    const stillOpen = () => parent?.open && detailLoads.get(root) === load && root.querySelector('.art-quiz-summary');
    const hasPending = () => result.items.some(item =>
      (refreshedDetails.get(result)?.get(item.id) || item).detail_analysis_status === 'pending');
    const delays = [800, 1800, 3500, 6500, 10000];
    const poll = async () => {
      if (!stillOpen() || !hasPending()) return stop();
      try {
        const latest = await readQuizResult(course, result.attemptId);
        if (stillOpen()) updateDetailPanels(root, result, latest);
      } catch { /* The original submitted result remains usable while details load. */ }
      if (delays.length && stillOpen() && hasPending()) setTimeout(poll, delays.shift());
      else stop();
    };
    if (hasPending()) setTimeout(poll, delays.shift());
  }

  function openKnowledgePreview(control) {
    const parent = control.closest('dialog');
    const detail = control.closest('[data-detail-question]');
    if (!parent || !detail) return;
    const { detailAttempt, detailQuestion, detailDay, detailSubject } = detail.dataset;
    const { detailLink, linkId, linkTitle } = control.dataset;
    const current = knowledgePreviews.get(parent);
    if (current?.control === control) {
      current.close();
      return;
    }
    current?.close(false);
    const tagLabel = control.textContent;
    const panel = document.createElement('section');
    const panelId = `art120d-knowledge-preview-${++knowledgePreviewNumber}`;
    const titleId = `${panelId}-title`;
    panel.id = panelId;
    panel.className = 'art120d-knowledge-preview';
    panel.setAttribute('data-knowledge-preview', '');
    panel.setAttribute('aria-labelledby', titleId);
    panel.innerHTML = `<header><h5 id="${titleId}" tabindex="-1">${esc(linkTitle)}</h5>
      ${button('关闭预览', 'data-close-knowledge')}</header><div class="art120d-knowledge-body">
      <p role="status"></p><div data-knowledge-content></div>
      <div data-knowledge-retry hidden>${button('重新读取原文', 'data-retry-knowledge')}</div></div>`;
    let activeRequest;
    const closeWithParent = () => close(false);
    const onEscape = event => {
      if (event.key !== 'Escape') return;
      if (!panel.isConnected) {
        close(false);
        return;
      }
      event.preventDefault();
      close();
    };
    function close(restoreFocus = true) {
      activeRequest?.abort();
      knowledgePreviews.delete(parent);
      panel.remove();
      parent.removeEventListener('close', closeWithParent);
      parent.removeEventListener('keydown', onEscape);
      const restore = control.isConnected ? control : [...detail.querySelectorAll('[data-detail-link]')]
        .find(tag => tag.dataset.linkId === linkId && tag.textContent === tagLabel);
      restore?.setAttribute('aria-expanded', 'false');
      restore?.removeAttribute('aria-controls');
      if (restoreFocus && parent.open) restore?.focus({ preventScroll: true });
    }

    const params = new URLSearchParams({ questionId: detailQuestion, type: detailLink, id: linkId });
    if (detailAttempt) params.set('attemptId', detailAttempt);
    else {
      params.set('day', detailDay);
      params.set('subject', detailSubject);
    }
    if (detail.hasAttribute('data-detail-learn')) params.set('stage', 'learn');
    const title = panel.querySelector('h5');
    const status = panel.querySelector('[role="status"]');
    const content = panel.querySelector('[data-knowledge-content]');
    const retry = panel.querySelector('[data-knowledge-retry]');
    async function load() {
      activeRequest?.abort();
      const controller = new AbortController();
      activeRequest = controller;
      status.textContent = '正在读取原文…';
      retry.hidden = true;
      try {
        const preview = await request(`knowledge-preview?${params}`, null, controller.signal);
        if (!panel.isConnected || controller.signal.aborted) return;
        if (!preview?.content) throw new Error('关联知识原文暂不可用。');
        title.textContent = preview.title || linkTitle;
        content.innerHTML = studyMaterial(preview, detailLink === 'guide');
        status.textContent = '';
        renderMath(content);
      } catch {
        if (!panel.isConnected || controller.signal.aborted) return;
        status.textContent = '暂时无法读取关联知识原文。';
        retry.hidden = false;
      }
    }

    panel.onclick = event => {
      if (event.target.closest('[data-close-knowledge]')) close();
      else if (event.target.closest('[data-retry-knowledge]')) {
        title.focus({ preventScroll: true });
        void load();
      }
    };
    knowledgePreviews.set(parent, { control, panel, close });
    parent.addEventListener('close', closeWithParent, { once: true });
    parent.addEventListener('keydown', onEscape);
    control.setAttribute('aria-controls', panelId);
    control.setAttribute('aria-expanded', 'true');
    detail.append(panel);
    title.focus({ preventScroll: true });
    panel.scrollIntoView({ block: 'nearest' });
    void load();
  }

  function renderMath(root, attempt = 0) {
    if (typeof window.renderMathInElement === 'function') {
      window.renderMathInElement(root, {
        delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }],
        throwOnError: false, strict: false
      });
    } else if (attempt < 8) {
      setTimeout(() => { if (root.isConnected) renderMath(root, attempt + 1); }, 250);
    }
  }

  function studyMaterial(material, guide) {
    const level = material.stage === 'junior' ? '初中前置' : guide && material.stage === 'senior' ? '高中讲义' : '';
    const source = [...new Set([level, material.textbookRef, material.chapter])]
      .filter(value => value && value !== material.title).join(' · ');
    return `${source ? `<p class="art100d-meta">${esc(source)}</p>` : ''}
      <div class="art100d-content">${esc(material.content)}</div>`;
  }

  function microGuideMarkup(group) {
    const seen = new Set();
    const entries = (group.microGuides || []).flatMap(guide => {
      const sources = guide.studyGuide ? [guide.studyGuide] : guide.studyCards || [];
      return guide.points?.length ? [{ ...sources[0], title: sources[0]?.title || guide.topic || group.label, points: guide.points }] : sources;
    }).filter(entry => {
      const key = entry.id || entry.title;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
    if (!entries.length) return '';
    return `<section class="art120d-study-material" aria-labelledby="art120d-micro-guide"><h3 id="art120d-micro-guide">
      ${icon('book-open')} 今日微讲义</h3>${entries.map(entry => `<div><h4>${esc(entry.title)}</h4>${entry.points?.length ?
        `<ul>${entry.points.map(point => `<li class="art100d-content">${esc(point)}</li>`).join('')}</ul>` : studyMaterial(entry, true)}</div>`).join('')}</section>`;
  }

  function readStudyMarks(ui, group) {
    const key = `art-120d:learned:${ui.view.owner}:${ui.data.scheduledDate}:${ui.day}:${group.key}`;
    if (ui.studyMarks?.key !== key) {
      const saved = new Set(group.learnedIds || []);
      ui.studyMarks = { key, ids: new Set(group.items.filter(item => saved.has(item.id)).map(item => item.id)) };
    }
    return ui.studyMarks.ids;
  }

  function updateStudyProgress(ui, group) {
    const progress = ui.dialog.querySelector('[data-study-progress]');
    progress.hidden = !group?.items.length;
    const start = ui.dialog.querySelector('[data-start-training]');
    if (start && group) {
      const complete = ui.studyMarks.ids.size === group.items.length;
      start.innerHTML = icon('play', 18) + (complete ? ' 我已学懂，开始闭卷过关' : ' 直接检测（还有未学题目）');
    }
    progress.textContent = progress.hidden ? '' : `已学懂 ${ui.studyMarks.ids.size}/${group.items.length} 题`;
  }

  function updateStudyRetry(ui) {
    const retry = ui.dialog.querySelector('[data-study-retry-details]');
    if (retry) retry.hidden = !activeGroup(ui)?.items.some(item => ['pending', 'unavailable'].includes(item.detail_analysis_status));
  }

  function studyQuestion(ui, group, item, index, studied) {
    const reference = referenceContent(item);
    const extra=!!document.querySelector?.('meta[name="five-desk"]')&&ui.data.scheduledDate>ui.view.calendar.today;
    return `<li data-study-ref="${esc(item.id)}" class="art120d-study-question art120d-question">
      <h3>第 ${esc(item.sequence ?? index + 1)} 题</h3>${questionContent(item, index)}
      ${extra?'<label>预习试做（不计分）<textarea rows="2" placeholder="先写下思路，再核对答案"></textarea></label><details><summary>核对答案与详解</summary>':''}
      ${reference ? `<section class="art120d-study-reference"><h4>标准答案</h4>${reference}</section>` : ''}
      ${detailPanel(item, { dayIndex: ui.day, subjectKey: group.key, learn: true })}
      ${extra?'</details>':''}
      <div class="art120d-study-mark art100d-actions">${button(studied ? '已看懂' : '标记已看懂',
        `data-study-mark="${esc(item.id)}" aria-label="标记已看懂" aria-pressed="${studied}"`)}
        ${ui.data.canGrade ? reviewTools().markButton(ui, group, item) : ''}</div></li>`;
  }

  function studyPanel(ui, body) {
    const group = activeGroup(ui);
    const subjects = (ui.studyGroups || []).map(entry =>
      button(esc(entry.label), `data-group="${esc(entry.key)}" aria-pressed="${entry.key === ui.groupKey}"`)).join('');
    const focusedSubject = body.contains(document.activeElement) && document.activeElement.dataset.group;
    const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取逐题详解"><span></span><span></span></div>';
    const marks = group ? readStudyMarks(ui, group) : null;
    const panel = group?.items.length ? `<div data-study-micro-guide>${microGuideMarkup(group)}</div><ol class="art120d-study-questions">
      ${group.items.map((item, i) => studyQuestion(ui, group, item, i, marks.has(item.id))).join('')}</ol>
      ${variantLink(group)}<div data-study-retry-details hidden>${button('重新读取未完成的详解', 'data-retry')}</div>` : ui.pending ? skeleton :
      ui.studyGroups?.length || !ui.studyGroups ? button('重新读取', 'data-retry') : '<p>今日暂无基础题。</p>';
    body.innerHTML = `${subjects ? `<div class="art100d-subjects" role="group" aria-label="逐题详解科目">${subjects}</div>` : ''}${panel}`;
    const footer = ui.dialog.querySelector('[data-study-footer]');
    footer.hidden = !group?.items.length || !ui.data.canGrade;
    footer.innerHTML = footer.hidden ? '' : group.progress?.canRetest === false ?
      `<p>正式复测于 ${esc(group.progress.nextReviewAt)} 开放。可先查看结果并订正。</p>` :
      button(`${icon('play', 18)} 我已学懂，开始闭卷过关`, 'data-start-training', true);
    updateStudyProgress(ui, group);
    updateStudyRetry(ui);
    renderMath(body);
    if(ui.opener?.dataset?.fiveRef&&!ui.scrolledToRef){
      const row=[...body.querySelectorAll('[data-study-ref]')].find(x=>x.dataset.studyRef===ui.opener.dataset.fiveRef);
      if(row){ui.scrolledToRef=true;row.scrollIntoView({block:'center'});}
    }
    if (focusedSubject) [...body.querySelectorAll('[data-group]')].find(control => control.dataset.group === focusedSubject)?.focus({ preventScroll: true });
  }

  function renderPanel(ui) {
    knowledgePreviews.get(ui.dialog)?.close(false);
    const body = ui.dialog.querySelector('[data-body]');
    const current = ui.view.calendar.current;
    const day = ui.pane === 'day';
    const review = ui.pane === 'review';
    ui.dialog.toggleAttribute('data-study-pane', ui.pane === 'learn');
    if (ui.view.compact) ui.dialog.querySelector('h2').textContent =
      ui.pane === 'calendar' ? '训练日历' : ui.pane === 'learn' ? '今日逐题详解' : review ? '错题复盘' : '闭卷过关';
    if (ui.pane === 'learn') {
      ui.dialog.querySelector('[data-caption]').textContent = `Day ${ui.day}`;
      studyPanel(ui, body);
      return;
    }
    const footer = ui.dialog.querySelector('[data-study-footer]');
    footer.hidden = true;
    footer.replaceChildren();
    updateStudyProgress(ui);
    const slot = day ? ui.view.calendar.calendar.find(row => row.dayIndex === ui.day) : current;
    ui.dialog.querySelector('[data-caption]').textContent = day ? `Day ${ui.day} · ${slot?.date || ''}` :
      review ? '错题即时收录 · 当堂订正不计分，复测答对后消灯' : '120 天基础题训练安排';
    const nav = ui.view.compact ? '' : `<div class="art100d-actions" aria-label="训练导航">
      ${button('训练日历', `data-pane="calendar" aria-pressed="${ui.pane === 'calendar'}"`)}
      ${current?.dayIndex ? button('今日训练', `data-day="${esc(current.dayIndex)}" aria-pressed="${day && ui.day === current.dayIndex}"`) : ''}
      ${button('本周所学周测', 'data-open-weekly')}
      ${button('错题复盘', `data-pane="review" aria-pressed="${review}"`)}
    </div>`;
    if (ui.pane === 'calendar') {
      body.innerHTML = nav + calendarMarkup(ui.view.calendar);
      window.MingshiV2Components.ArtStudyCycle?.addCalendarJump(body, '120 天训练');
      return;
    }
    if (!ui.data) {
      body.innerHTML = nav + (ui.pending
        ? '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>'
        : button('重新读取', 'data-retry'));
      return;
    }

    const groups = review ? reviewTools().reviewGroups(ui) : ui.data.subjects;
    const group = activeGroup(ui);
    ui.groupKey = group && groupKey(ui, group);
    const groupButtons = groups.map(entry => button(
      `${review ? `Day ${esc(entry.dayIndex)} · ` : ''}${esc(entry.label)} ${review ? `待消 ${entry.items.length} 题 · ` : ''}${badge(entry.progress)}`,
      `data-group="${esc(groupKey(ui, entry))}" aria-pressed="${entry === group}"`
    )).join('');
    const print = day && (!ui.view.compact || ui.mode === 'paper') ? `<div class="art100d-actions">
      ${button('打印各科学生版 A4', 'data-print="student"')}
    </div>` : '';
    const legend = day && !ui.view.compact ? `<div class="art100d-legend" aria-label="四色消灯规则">
      <span class="art100d-badge">灰灯 未测</span><span class="art100d-badge is-green">绿灯 ≥ 90%</span>
      <span class="art100d-badge is-yellow">黄灯 80% 至不足 90%</span><span class="art100d-badge is-red">红灯 &lt; 80%</span>
    </div>` : '';
    const stamp = day && ui.data.sealed ? '<p class="art100d-badge is-green art120d-stamp" role="status">全科绿灯 · 当日通关印章已点亮</p>' : '';
    const note = review && ui.data.rest ? '<p class="art100d-meta art120d-review-note">周一复盘上一轮训练的错题，也可补做更早的待复测题。</p>' : '';
    body.innerHTML = `${nav}${stamp}${legend}${print}${note}${review ? reviewTools().subjectFilter(ui, '题') : ''}${group ? `
      <div class="art100d-subjects" role="group" aria-label="${review ? '错题学习日' : '训练科目'}">${groupButtons}</div>
      ${groupMarkup(ui, group)}` : review ? '<p>当前没有待复盘的基础错题。</p>' : '<p>当天暂无分配题目。</p>'}`;
    renderMath(body);

  }

  function variantLink(group) {
    const level=group?.subjectLevel;
    return level?.configured ? `<section data-variant-box><p class="art100d-meta">${esc(level.label)} · 同考点选练
      · 中高档目标 ${esc(level.policy.dailyMedium)}%，综合题目标 ${esc(level.policy.dailyMixed)}%。选练单独记录，不改变正式成绩。</p>
      ${button('打开分层加练','data-variant-open')}<div data-variant-content></div></section>` : '';
  }

  async function variants(ui,control) {
    const group=activeGroup(ui),box=control.closest('[data-variant-box]');
    const content=box?.querySelector('[data-variant-content]');
    if (!group || !content) return;
    const input={dayIndex:ui.day,subjectKey:group.key};
    if(control.hasAttribute('data-variant-submit')) {
      input.attemptId=control.dataset.variantSubmit;
      input.answers=Object.fromEntries([...content.querySelectorAll('[data-variant-answer]')].map(el=>[el.dataset.variantAnswer,el.value]));
    }
    control.disabled=true;
    try {
      const data=await request('variants',input);
      if(!box.isConnected || !ui.dialog.open || group.key!==activeGroup(ui)?.key || ui.day!==input.dayIndex) return;
      const p=data.levelPolicy;
      content.innerHTML=`<p>${esc(p.label)} · 本组 ${esc(p.total)} 题，其中中高档 ${esc(p.mediumCount)} 题、综合 ${esc(p.mixedCount)} 题。
        ${p.total<p.requested || p.mediumCount<Math.round(p.total*p.mediumTarget/100) || p.mixedCount<Math.round(p.total*p.mixedTarget/100)?
          '已审同考点题不足，按实际可用范围出题。':''}</p>
        <ol class="art100d-item-list">${data.items.map((q,index)=>{
          const result=data.result?.[index];
          return `<li class="art100d-item"><p>${esc(q.stem)}</p>${q.options.map(o=>`<p>${esc(o)}</p>`).join('')}
            ${result?`<p>${result.correct?'答对了':'需要巩固'} · 你的答案 ${esc(result.submitted)} · 参考答案 ${esc(result.expected)}</p>
              <p>${esc(result.analysis)}</p>` :
              `${window.MingshiV2Components.ArtLearning?.flagButton('variant')||''}<label>第 ${index+1} 题作答 <input class="v2-input" data-variant-answer="${esc(q.id)}" maxlength="512"
                placeholder="${q.gradingMode==='choice'?'填写选项字母':'填写答案'}"></label>`}</li>`;
        }).join('')}</ol>
        ${data.result?'':button('提交本组加练',`data-variant-submit="${esc(data.attemptId)}"`,true)}`;
      if(data.result)window.MingshiV2Components.ArtLearning?.refresh();
      content.querySelectorAll('[data-mistake-flag]').forEach((el,i)=>el.onclick=()=>window.MingshiV2Components.ArtLearning.mark(el,{course:'variant'},data,i));
      box.querySelector('[data-variant-open]').hidden=true;
      renderMath(content);
      content.querySelector('input')?.focus();
      status(ui,data.result?'分层加练结果已保存。':'');
    } catch(e) {
      if (box.isConnected) status(ui,e.message || '加练暂时不可用，请稍后再试。',true);
    } finally {control.disabled=false;}
  }

  function groupMarkup(ui, group) {
    const review = ui.pane === 'review';
    const waiting = group.progress?.canRetest === false || review && group.canGrade === false;
    const submittedAllPending = !review && group.progress?.light === 'pending' && group.progress?.hasSubmittedResult;
    const canStart = group.items.length && ui.data.canGrade && !waiting && !submittedAllPending && (!review || group.canGrade !== false);
    const paper = ui.mode === 'paper';
    const controls = group.items.length ? `<div class="art100d-actions" aria-label="作答方式">${Object.entries(modes).map(([mode, label]) =>
      button(label, `data-mode="${mode}" aria-pressed="${ui.mode === mode}"`)).join('')}</div>` : '';
    const list = paper ? `<ol class="art100d-item-list">${group.items.map((item, index) => paperQuestionMarkup(ui, group, item, index)).join('')}</ol>` : '';
    const recordedWrong = review ? group.items : [];
    const refreshWrongDetails = recordedWrong.some(item => ['pending', 'unavailable'].includes(item.detail_analysis_status)) ?
      button('重新读取错题详解', 'data-retry-review-details') : '';
    const wrongList = `<ol class="art100d-item-list">${recordedWrong.map((item, index) => `<li class="art100d-item art120d-question">
        <h4>第 ${esc(item.sequence)} 题</h4>
        ${item.lastMistake?.missedPoints?.length ? `<p class="art-quiz-missed-hint">上次漏点 · ${esc(item.lastMistake.missedPoints.join('、'))}</p>` : ''}
        ${questionContent(item, index)}
        <details open class="art120d-review-details"><summary>四维详解与知识关联</summary>${renderReference(item, group)}</details></li>`).join('')}</ol>
      ${refreshWrongDetails}`;
    const wrongDetails = recordedWrong.length ? ui.view.compact ? `<div data-review-detail-list>${wrongList}</div>` :
      `<details data-review-detail-list><summary>查看错题详解</summary>${wrongList}</details>` : '';
    const quizMode = review ? 'wrong_only' : group.progress.light === 'pending' ? 'initial' : 'full_retry';
    let note = '';
    if (!group.items.length) note = '本科本日无分配题目。';
    else if (review && group.holdReason) note = group.holdReason;
    else if (paper) note = '可核对并打印纸卷，成绩由授课老师录入。';
    else if (submittedAllPending) note = '本科答卷已提交，待老师复核。可点击「查看过关结果」查看作答对比与解析。';
    else if (waiting) note = (group.progress.pendingCount > 0 ? `已完成 ${group.progress.autoGradedCount} 题自动评改（${group.progress.pendingCount} 题待老师复核）。` : '') +
      (group.progress.nextReviewAt ? `正式复测于 ${group.progress.nextReviewAt} 开放。当堂订正不计分、不改变灯色。` : '可先查看错题，正式复测暂未开放。');
    else if (review && canStart) note = '闭卷复测答对后消除对应错题，整科过关需完成整科闭卷。';
    else if (canStart && quizMode === 'initial') note = '建议先学详解，也可以直接检测。多问大题交卷后逐问核对，漏点会自动进入错题复盘。';
    else if (canStart) note = '正式复测计入成绩，按最新正确率更新灯色。';
    else if (!ui.data.canGrade && group.progress.light === 'pending') note = ui.view.calendar.current?.rest ?
      '周一安排错题复盘，训练日可提交新任务。' : '安排的训练日开始后可提交。';
    return `<section class="art100d-group"><h3>${review ? `Day ${esc(group.dayIndex)} · ` : ''}${esc(group.label)}
      ${review && group.thisWeek ? '<span class="art100d-badge">本周复盘</span>' : ''}</h3>
      ${note ? `<p class="art100d-meta">${esc(note)}</p>` : ''}${controls}
      ${list}${wrongDetails}${review?'':variantLink(group)}
      <div class="art100d-actions">
        ${review && group.attemptId ? button('查看错题解析', 'data-open-quiz="wrong-result"') : ''}
        ${!paper && canStart ? button(quizMode === 'full_retry' ? '全科重新过关' : review ? (ui.view.compact ? '重测消灯' : '开始错题闭卷复测') : '开始闭卷作答',
          `data-open-quiz="${quizMode}"`, true) : ''}
        ${!paper && !review && (group.progress.light !== 'pending' || group.progress.hasSubmittedResult) && group.items.length ? button('查看过关结果', 'data-open-quiz="result"', submittedAllPending) : ''}
        ${!review && (group.progress.wrongIds?.length || ['red', 'yellow'].includes(group.progress.light)) ? button('进入错题复盘', 'data-pane="review" data-current-subject', true) : ''}
      </div></section>`;
  }
  async function handleClick(ui, event) {
    const control = event.target.closest('button');
    if (!control) return;
    if (control.hasAttribute('data-close')) { ui.dialog.close(); return; }
    if (control.matches('[data-variant-open],[data-variant-submit]')) return variants(ui,control);
    if (control.hasAttribute('data-review-subject')) {
      ui.reviewSubject = control.dataset.reviewSubject;
      ui.groupKey = '';
      renderPanel(ui);
      ui.dialog.querySelector('[data-review-subject][aria-pressed="true"]')?.focus({ preventScroll: true });
      return;
    }
    if (control.hasAttribute('data-unmastered')) {
      return reviewTools().markUnmastered(ui, control, activeGroup(ui), ui.day, body => request('study-mark', body), status);
    }
    if (control.hasAttribute('data-start-training')) {
      const selected = activeGroup(ui);
      if (selected?.items.length && ui.data?.canGrade) openQuiz(ui, selected,
        selected.progress?.light === 'pending' ? 'initial' : 'full_retry', ui.opener);
      return;
    }
    if (control.hasAttribute('data-study-mark')) {
      const group = activeGroup(ui);
      if (!group) return;
      const { key, ids } = ui.studyMarks;
      const questionId = control.dataset.studyMark;
      const understood = !ids.has(questionId);
      control.disabled = true;
      try {
        await request('study-mark', { dayIndex: ui.day, subjectKey: group.key, itemId: questionId, learned: understood });
        if (!ui.dialog.open || ui.studyMarks?.key !== key) return;
        if (understood) ids.add(questionId);
        else ids.delete(questionId);
        status(ui, '学习进度已同步。');
      } catch (error) {
        status(ui, error.message || '学习进度未保存，请重试。', true);
        return;
      } finally {
        control.disabled = false;
      }
      control.textContent = understood ? '已看懂' : '标记已看懂';
      control.setAttribute('aria-pressed', String(understood));
      updateStudyProgress(ui, group);
      return;
    }
    if (control.hasAttribute('data-open-weekly')) {
      window.MingshiV2Components.ArtWeekly?.open(control);
      return;
    }
    const data = control.dataset;
    const group = activeGroup(ui);
    if (data.day) {
      const selected=Number(data.day);
      const preview=document.querySelector('meta[name="five-desk"]')&&ui.view.calendar.calendar.some(d=>d.dayIndex===selected&&d.date>ui.view.calendar.today);
      await loadPane(ui, preview?'learn':'day', selected);
    } else if (data.pane) {
      if (control.hasAttribute('data-current-subject')) ui.reviewSubject = group?.key;
      await loadPane(ui, data.pane);
    } else if (control.hasAttribute('data-retry')) {
      await loadPane(ui, ui.pane, ui.day, { keepGroup: ui.pane === 'learn' });
    } else if (control.hasAttribute('data-retry-review-details')) {
      await loadPane(ui, 'review', ui.day, { keepGroup: true });
      const details = ui.dialog.querySelector('[data-review-detail-list]');
      if (details) {
        if (details.matches('details')) details.open = true;
        details.querySelector('summary, button')?.focus();
      }
    } else if (ui.pane === 'learn' && data.group) {
      if (ui.groupKey !== data.group) {
        ui.groupKey = data.group;
        ui.dialog.querySelector('[data-body]').scrollTop = 0;
        await loadPane(ui, 'learn', ui.day, { keepGroup: true });
      }
    } else if (data.mode || data.group) {
      if (data.mode) ui.mode = data.mode;
      if (data.group) ui.groupKey = data.group;
      renderPanel(ui);
      ui.dialog.querySelector(data.mode ? `[data-mode="${ui.mode}"]` : '[data-group][aria-pressed="true"]')?.focus();
    } else if (data.openQuiz && group) {
      openQuiz(ui, group, data.openQuiz, control);
    } else if (control.hasAttribute('data-detail-link')) {
      openKnowledgePreview(control);
    } else if (data.print === 'student') {
      await printDay(ui);
    }
  }

  function launchQuiz(view, course, options, onReturn, opener, inputMode = 'online') {
    return window.MingshiV2Components.ArtQuiz?.open({
      course: '120d', owner: view.owner, title: '120 天高考基础题', unit: '题', ...course, opener, inputMode, onReturn,
      submitInk: true, request, renderMath, renderQuestion: questionContent, renderReference, onReviewChange: view.onReviewChange,
      penGuide: '多问大题请在手写板上标明小问编号，交卷后对照标答逐问自查。',
      showAllResults: true, clearResultDuringStart: true,
      onResultRendered: (root, result) => refreshPendingDetails(root, result, course),
      selfCheck: body => request('self-check',body),
      reportAnswerError: body => request('answer-feedback',body),
      readAnswer: (element,item) => item.subquestionCount > 1
        ? [...element.querySelectorAll('[data-subquestion]')].map(field => field.value)
        : element.querySelector('[data-typed]')?.value ??
        [...element.querySelectorAll('[data-option]:checked')].map(option => option.value).join(''),
      selfScore: (attemptId, wrongIds, rightIds = []) => request('self-score',
        { attemptId, wrongIds, rightIds }),
      saveDecision: (attemptId, itemId, decision) => request('self-score', { attemptId, itemId, decision }),
      handleQuestionAction: control => {
        if (control.hasAttribute('data-detail-link')) openKnowledgePreview(control);
      }
    }, options);
  }

  function openQuiz(ui, group, action, opener) {
    const review = ui.pane === 'review';
    const study = ui.pane === 'learn';
    const reviewHeld = review && (!ui.data.canGrade || group.canGrade === false || group.progress?.canRetest === false);
    if (reviewHeld && action === 'wrong_only') return;
    const dayIndex = review ? group.dayIndex : ui.day;
    const subjectKey = review ? group.subjectKey : group.key;
    const subjectLabel = group.label;
    const options = action === 'wrong-result' ? { result: true, resultFilter: 'wrong', attemptId: group.attemptId } :
      action === 'result' ? { result: true } : { mode: action };
    if (study || review) discardLearning(ui);
    const opened = launchQuiz(ui.view, { dayIndex, subjectKey, subjectLabel, reviewHeld },
      options, async () => {
        if (views.get(ui.view.host) !== ui.view) return;
        if (ui.view.compact) cache()?.invalidate(path + 'day?');
        if (study) {
          await loadCalendar(ui.view);
          if (views.get(ui.view.host) === ui.view && !ui.view.dialog?.open) openDialog(ui.view, 'day', opener, subjectKey);
          return;
        }
        if (!ui.dialog.open) return;
        void loadCalendar(ui.view);
        await loadPane(ui, review ? 'review' : 'day', dayIndex, { keepGroup: true });
      }, opener, ui.mode);
    if (study && opened) {
      ui.handoff = true;
      ui.dialog.close();
    } else if ((study || review) && !opened) {
      void loadPane(ui, ui.pane, ui.day, { keepGroup: true });
    }
    return opened;
  }

  async function resumeQuiz(view) {
    if (!view.calendar || views.get(view.host) !== view) return;
    try {
      const { activeQuiz } = await request('quiz/active');
      if (!activeQuiz || views.get(view.host) !== view) return;
      const subjectLabel = view.calendar.subjects?.find(subject => subject.key === activeQuiz.subjectKey)?.label || activeQuiz.subjectKey;
      launchQuiz(view, { ...activeQuiz, subjectLabel }, { activeQuiz }, async () => {
        if (views.get(view.host) !== view) return;
        cache()?.invalidate(path + 'day?');
        await loadCalendar(view);
        if (views.get(view.host) !== view || view.dialog?.open) return;
        const opener = view.getOpener?.() || view.host.querySelector('[data-training-open="day"], [data-training-open="review"]');
        if (opener) openDialog(view, opener.dataset.trainingOpen || (view.calendar.current?.dayIndex ? 'day' : 'review'), opener);
      }, view.getOpener?.() || view.host.querySelector('[data-training-open="day"]'));
    } catch { /* A quiz can still be opened from the task center. */ }
  }

  function printQuestion(item) {
    const images = questionImages(item);
    const source = sourceParts(images, { print: true, questionNumber: item.sequence });
    const stem = source.text(item.stem);
    const options = choiceOptions(item, source).filter(option => !option.inScan);
    const compactStudentQuestion = images.length <= 1;
    return `<li value="${esc(item.sequence)}"${compactStudentQuestion ? ' class="art120d-print-keep"' : ''}>
      <h3 class="art120d-print-number">第 ${esc(item.sequence)} 题</h3>
      <div class="art100d-content">${stem}</div>
      ${options.length ? `<ul class="art120d-options">${options.map(option => `<li class="art100d-content">${option.html}</li>`).join('')}</ul>` : ''}
      ${source.remaining()}<div class="answer-space ${item.gradingMode === 'rubric' ? 'long' : ''}">第 ${esc(item.sequence)} 题作答</div></li>`;
  }

  async function printDay(ui) {
    if (!ui.data || ui.pane !== 'day') return;
    const popup = window.open('', '_blank');
    if (!popup) { status(ui, '请允许本站打开打印弹窗。', true); return; }
    popup.document.body.textContent = '正在准备 A4 打印稿…';
    const day = ui.day;
    try {
      const data = ui.data;
      if (popup.closed) return;
      const title = `Day ${day} · 高考基础题 · 学生版练习卷`;
      const mathCss = document.querySelector('link[href*="katex.min.css"]')?.href;
      popup.document.open();
      popup.document.write(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><title>${esc(title)}</title>
        ${mathCss ? `<link rel="stylesheet" href="${esc(mathCss)}" crossorigin="anonymous" referrerpolicy="no-referrer">` : ''}
        <style>
        @page { size: A4; margin: 13mm; }
        body { color: #182335; font: 10.5pt/1.48 system-ui, "Microsoft YaHei", sans-serif; margin: 0 auto; max-width: 184mm; padding: 8mm; }
        h1 { font-size: 17pt; margin: 0 0 2mm; }
        h2 { font-size: 12pt; margin: 4mm 0 2mm; break-after: avoid; }
        ol { list-style: none; padding-inline-start: 0; }
        .art120d-print-number { font-size: inherit; margin: 0 0 1mm; break-after: avoid; }
        .art120d-print-keep { break-inside: avoid; }
        ol > li { border-bottom: 1px dotted #788393; margin-bottom: 2.5mm; padding-bottom: 2mm; }
        .art120d-options { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); list-style: none; padding: 0; gap: 0 3mm; }
        .art100d-content { white-space: pre-wrap; overflow-wrap: anywhere; }
        .art120d-print-scan { display: block; margin: 1.5mm 0; break-inside: avoid; page-break-inside: avoid; }
        .art120d-print-scan-caption { display: block; font-size: 9pt; color: #46556c; margin-block-end: 1mm; }
        .art120d-print-scan img { display: block; max-width: 100%; max-height: 249mm; width: auto; height: auto; margin: 0 auto; }
        .answer-space { min-height: 5mm; border-bottom: 1px solid #646b78; margin-block: 2.5mm; color: #4c5a6f; break-inside: avoid; }
        .answer-space.long { min-height: 21mm; }
        #art120d-print-status { font-size: 10pt; color: #44546b; }
        @media print { body { max-width: none; padding: 0; } button, #art120d-print-status { display: none; } }
        </style></head><body>
        <button type="button" id="print" disabled>打印 / 保存 PDF</button><p id="art120d-print-status" role="status">正在加载插图与公式…</p>
        <h1>${esc(title)}</h1>
        <p>${esc(data.scheduledDate)}　姓名 __________________</p>
        ${data.subjects.filter(group => group.items.length).map(group => `<section><h2>${esc(group.label)}（${group.items.length} 题）</h2>
          <ol>${group.items.map(printQuestion).join('')}</ol></section>`).join('')}</body></html>`);
      popup.document.close();
      renderMath(popup.document.body);
      const stylesheet = popup.document.querySelector('link[rel="stylesheet"]');
      const styleReady = !stylesheet || stylesheet.sheet ? Promise.resolve() : new Promise(resolve => {
        stylesheet.addEventListener('load', resolve, { once: true });
        stylesheet.addEventListener('error', resolve, { once: true });
      });
      const ready = Promise.allSettled([
        ...Array.from(popup.document.images, image => image.decode()),
        styleReady.then(() => popup.document.fonts?.ready)
      ]);
      await Promise.race([ready, new Promise(resolve => setTimeout(resolve, 5000))]);
      if (popup.closed) return;
      const control = popup.document.getElementById('print');
      control.onclick = () => popup.print();
      control.disabled = false;
      popup.document.getElementById('art120d-print-status').remove();
      popup.focus();
      popup.print();
    } catch (error) {
      if (!popup.closed) popup.document.body.textContent = error.message || '暂时无法生成打印稿。';
    }
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.Art120d = { mount, ready: (host, { fresh = false } = {}) => {
    const view = views.get(host);
    return view && (view.calendar && !fresh ? Promise.resolve() : loadCalendar(view));
  }, open(host, pane, opener) {
    const view = views.get(host);
    if (!view?.calendar) return false;
    openDialog(view, ['day', 'learn'].includes(pane) && !opener?.dataset?.fiveDay && !view.calendar.current?.dayIndex ? 'review' : pane, opener,opener?.dataset?.fiveSubject||'');
    return true;
  }, openReview(host, opener) {
    const view = views.get(host);
    if (view?.calendar) openDialog(view, 'review', opener);
    return Boolean(view?.calendar);
  } };
})();

;
/* frontend/components/art-mock.js */
(() => {
  'use strict';

  const title = '真题模拟考场（21–25金考卷）';
  const subjects = {
    cn: '语文', math: '数学', en: '英语', hist: '历史', geo: '地理',
    politics: '政治', phys: '物理', chem: '化学', bio: '生物'
  };
  const aliases = { physics: 'phys', chemistry: 'chem', biology: 'bio' };
  const defaultSubjects = Object.keys(subjects).slice(0, 6);
  const kinds = { single: '单选题', multiple: '多选题', fill: '填空题', subjective: '主观题', group: '共用材料' };
  const api = () => window.MingshiV2Api;
  const session = () => api().getSessionAuth();
  const esc = text => api().escapeHtml(text);
  const subjectKey = value => aliases[value] || value;
  const subjectName = value => subjects[subjectKey(value)] || value;
  const fmt = value => value != null && Number.isFinite(Number(value)) ? Number(Number(value).toFixed(2)) : '—';
  const choice = q => q.kind === 'single' || q.kind === 'multiple';
  const autoScore = q => q.autoGraded ?? (choice(q) || (q.kind === 'fill' && q.requiresSelfScore !== true));
  const questionNo = q => q.parentNumber && !String(q.number).startsWith(String(q.parentNumber) + '(')
    && !String(q.number).startsWith(String(q.parentNumber) + '（') ? `${q.parentNumber}（${q.number}）` : q.number;
  const values = list => Array.isArray(list) ? list : (list ? [list] : []);
  const scoreable = paper => (paper.questions || []).filter(q => q.kind !== 'group');
  const math = root => window.MingshiV2App?.renderMath(root);
  const request = (path, { staff = false, body, signal } = {}) => api().requestJson(
    `/api/v1/${staff ? 'admin/' : ''}art-mock/${path}`, {
      signal, ...(body === undefined ? {} : { method: 'POST', body, timeoutMs: 45000 }), upgradeOnLocked: false
    });

  function artStudent(state, account = session()) {
    return account?.role === 'student' && Boolean(account.studentId) && !account.trial && !state?.scenePreview &&
      (['art', 'art_culture'].includes(account.gradeBand) || account.stage === 'art_culture' ||
        [account.user_scene, account.userScene, account.learnerCategory, state?.sceneCategory].includes('art_full') ||
        account.subscriptions?.some(grant => grant.allowedBand === 'art'));
  }

  function button(label, attributes = '', primary = false) {
    return `<button type="button" class="v2-btn v2-btn-sm${primary ? ' v2-btn-primary' : ''}" ${attributes}>${esc(label)}</button>`;
  }

  function options(question) {
    if (Array.isArray(question.choices)) return question.choices.map((value, index) => {
      const letter = String.fromCharCode(65 + index);
      if (typeof value === 'string') return [letter, value.replace(new RegExp('^' + letter + '[.．、]\\s*'), '')];
      return [value.key || value.label || value.id || letter, value.text ?? value.content ?? value.value ?? ''];
    });
    return Object.entries(question.choices || {});
  }

  function assetUrl(image) {
    const value = typeof image === 'string' ? image : (image?.url || image?.key || image?.path || '');
    const object = /^jinkaojuan\/[\da-f]{64}\.webp$/.exec(value);
    if (object) {
      const path = '/api/v1/art-mock/images/' + object[0];
      return api().courseAssetPath?.(path) || path;
    }
    if (!value) return '';
    try {
      const url = new URL(value, window.location.origin);
      if (url.origin === window.location.origin &&
          /^\/api(?:\/art\/guest-trial\/course)?\/v1\/(?:admin\/)?(?:art-mock\/(?:images|assets)\/|art-gaokao-weekly\/images$)/.test(url.pathname)) {
        return url.pathname + url.search;
      }
    } catch (_) {}
    return '';
  }

  function images(collection, label) {
    const headerAuth = Boolean(api().getAccessCode());
    return values(collection).map((image, index) => {
      const src = assetUrl(image);
      return src ? `<figure class="art-mock-figure"><img ${headerAuth ? 'data-mock-asset' : 'src'}="${esc(src)}"
        alt="${esc(image?.alt || `${label} ${index + 1}`)}"></figure>` : '';
    }).join('');
  }

  async function authenticateImages(root, objectUrls) {
    const code = api().getAccessCode();
    const credentials = api().getRole() === 'admin' ? 'omit' : 'same-origin';
    const assets = new Map();
    const results = await Promise.allSettled([...root.querySelectorAll('img[data-mock-asset]')].map(async image => {
      const path = image.dataset.mockAsset;
      if (!assets.has(path)) assets.set(path, fetch(path, {
        headers: { 'X-Paper-Access-Code': code }, credentials
      }).then(async response => {
        if (!response.ok) throw new Error('无法读取附图。');
        const objectUrl = URL.createObjectURL(await response.blob());
        objectUrls.push(objectUrl);
        return objectUrl;
      }));
      image.src = await assets.get(path);
    }));
    const failed = results.find(result => result.status === 'rejected');
    if (failed) throw failed.reason;
  }

  function questionContent(q, { showOptions = true, repeats = new Set() } = {}) {
    const media = values(q.images).filter(image => {
      const id = assetUrl(image);
      if (!id || repeats.has(id)) return false;
      repeats.add(id);
      return true;
    });
    return `<div class="art-mock-text">${esc(q.stem)}</div>${images(media, `第 ${questionNo(q)} 题插图`)}
      ${showOptions && options(q).length ? `<ul class="art-mock-options">${options(q).map(([key, value]) =>
        `<li><strong>${esc(key)}.</strong> ${esc(value)}</li>`).join('')}</ul>` : ''}`;
  }

  function sharedMaterial(paper, q) {
    const parent = q.parentNumber && paper.questions.find(item => item.kind === 'group' && item.number === q.parentNumber);
    return parent ? `<section class="art-mock-shared"><h4>第 ${esc(parent.number)} 题共用材料</h4>${questionContent(parent)}</section>` : '';
  }

  function answerText(answer) {
    if (Array.isArray(answer)) return answer.map(answerText).join('、');
    if (answer && typeof answer === 'object') return Object.values(answer).map(answerText).join('；');
    return String(answer ?? '');
  }

  function solution(q, repeats = new Set()) {
    const media = values(q.solutionImages || q.answerImages).filter(image => {
      const id = assetUrl(image);
      if (!id || repeats.has(id)) return false;
      repeats.add(id);
      return true;
    });
    return `<div class="art-mock-solution">${q.answer != null ? `<p class="art-mock-text"><strong>参考答案</strong> ${esc(answerText(q.answer))}</p>` : ''}
      ${q.explanation ? `<p class="art-mock-text"><strong>解析</strong> ${esc(q.explanation)}</p>` : ''}${images(media, `第 ${questionNo(q)} 题答案解析图`)}</div>`;
  }

  let currentDialog;
  function dialog(heading, opener) {
    if (currentDialog?.element.open) return null;
    const element = document.createElement('dialog');
    element.className = 'art-mock-dialog no-print';
    element.setAttribute('aria-labelledby', 'artMockDialogHeading');
    element.innerHTML = `<header class="art-mock-dialog-header"><div><h2 id="artMockDialogHeading">${esc(heading)}</h2>
      <p class="art-mock-message" data-mock-message role="status"></p></div>${button('关闭', 'data-mock-close')}</header>
      <div class="art-mock-dialog-body" data-mock-body></div>`;
    const ui = {
      element, body: element.querySelector('[data-mock-body]'),
      status(message = '', error = false) {
        const target = element.querySelector('[data-mock-message]');
        target.textContent = message;
        target.toggleAttribute('data-error', error);
      }
    };
    currentDialog = ui;
    element.querySelector('[data-mock-close]').onclick = () => element.close();
    element.onclose = () => {
      ui.dispose?.();
      element.remove();
      if (currentDialog === ui) currentDialog = null;
      if (opener?.isConnected) opener.focus({ preventScroll: true });
    };
    document.body.append(element);
    element.showModal();
    return ui;
  }

  function selectOptions(entries, current) {
    return entries.map(([key, label]) =>
      `<option value="${esc(key)}"${String(key) === String(current) ? ' selected' : ''}>${esc(label)}</option>`).join('');
  }

  function catalogFilters(filters, allowed) {
    const choices = Object.entries(subjects).filter(([key]) => !allowed || allowed.has(key));
    return `<form class="art-mock-row" data-mock-filters>
      <label>科目 <select class="v2-select" name="subject">${selectOptions([['', '全部科目'], ...choices], filters.subject)}</select></label>
      <label>年份 <select class="v2-select" name="year">${selectOptions([['', '全部年份'], ...[2025, 2024, 2023, 2022, 2021].map(year => [year, year])], filters.year)}</select></label>
      <label>卷区 <input class="v2-input" name="region" value="${esc(filters.region)}" maxlength="40" placeholder="如新课标Ⅰ卷"></label>
      <button class="v2-btn v2-btn-sm" type="submit">筛选</button></form>`;
  }

  function paperMeta(paper) {
    return [paper.year, subjectName(paper.subject), paper.region, paper.totalPoints > 0 ? `满分 ${fmt(paper.totalPoints)} 分` : '',
      paper.durationMinutes > 0 ? `${fmt(paper.durationMinutes)} 分钟` : ''].filter(Boolean).join(' · ');
  }

  function paperList(papers, label, idAttr = 'data-mock-paper') {
    if (!papers.length) return '<p>当前筛选范围暂无试卷。</p>';
    return `<ul class="art-mock-list">${papers.map(paper => `<li><div><strong>${esc(paper.title)}</strong>
      <span>${esc(paperMeta(paper))}${paper.published === false ? ' · 待核验或未开放' : ''}</span></div>
      ${button(label, `${idAttr}="${esc(paper.id)}"`)}</li>`).join('')}</ul>`;
  }

  function formObject(form) {
    return Object.fromEntries(new FormData(form));
  }

  function authKey() {
    const account = session();
    return account ? [account.role, account.accountId, account.studentId].join('/') : '';
  }

  window.MingshiV2Components ||= {};
  window.MingshiV2Components.ArtMock = { title, subjects, defaultSubjects, kinds, api, session, esc, subjectKey, subjectName, fmt,
    choice, autoScore, questionNo, values, scoreable, math, request, artStudent, button, options, images, questionContent, sharedMaterial,
    answerText, solution, dialog, selectOptions, catalogFilters, paperMeta, paperList, formObject, authKey,
    assetUrl, authenticateImages };
})();

;
/* frontend/components/art-mock-student.js */
(() => {
  'use strict';

  const mock = window.MingshiV2Components.ArtMock;
  const { title, subjects, defaultSubjects, kinds, esc, session, subjectKey, subjectName, fmt, request, button,
    choice, autoScore, options, questionNo, questionContent, answerText, solution, images, dialog, paperMeta, paperList,
    catalogFilters, formObject, math, authKey, artStudent, scoreable, sharedMaterial, authenticateImages } = mock;
  // Capture the entry before the workspace normalizes /student?view=resources.
  const incoming = new URLSearchParams(window.location?.search || '');
  let placementLink = incoming.has('cpExam') && incoming.has('cpRef') && incoming.has('cpSubject');
  async function enterPlacement(host, allowed) {
    const params = new URLSearchParams({subject:incoming.get('cpSubject'),paperId:incoming.get('cpExam'),ref:incoming.get('cpRef')});
    const opener = document.querySelector('[data-placement]') || host;
    if (!allowed) { window.alert('请使用已开通该科摸底卷的学员本人账号打开链接。'); return; }
    const ui = createExamSession(opener, '入学摸底卷', {purpose:'placement'});
    if (!ui) return;
    ui.status('正在核对试卷与学员…');
    try {
      const response = await fetch('/api/v1/cockpit/placement?' + params, {credentials:'same-origin',cache:'no-store'});
      if (!response.ok) throw Error('请使用学员本人账号，并确认该科目和试卷仍然开放。');
      const {data} = await response.json();
      // Check the existing exam entitlement without creating an attempt or starting the clock.
      await request('papers/' + encodeURIComponent(data.id));
      if (!ui.element.open || ui.owner!==authKey()) return;
      ui.status('');
      ui.body.innerHTML = `<section class="art-mock-card"><h3>${esc(data.title)}</h3>
        <p>${esc(subjectName(params.get('subject')))} · ${data.full} 分 · ${data.minutes} 分钟</p>
        <p>首次开卷后开始计时，关闭页面也会继续计时。已有作答将继续原进度。</p>
        ${button('进入摸底卷','data-start-placement',true)}</section>`;
      ui.body.querySelector('[data-start-placement]').onclick = e => {
        if (ui.owner!==authKey() || ui.loadingAttempt) return;
        if (!window.confirm('确认进入本次摸底卷？首次开卷后开始计时。')) return;
        e.currentTarget.disabled=true;
        void loadAttempt(ui,undefined,{paperId:data.id,purpose:'placement'},e.currentTarget);
      };
    } catch (e) { if (ui.element.open) ui.status(e.message || '摸底卷暂时不可用。',true); }
  }

  const studentMounts = new WeakMap();
  const recoverable = new Map();
  let studentOwner = '';
  const draftKey = (owner, id) => `art-mock/${owner}/${id}`;
  const mockTransport = {
    load: (id, body) => request(id ? `attempts/${encodeURIComponent(id)}` : 'attempts', { body }),
    write: (id, action, body) => request(`attempts/${encodeURIComponent(id)}/${action}`, { body })
  };

  function clearMedia(ui) {
    ui.mediaUrls?.forEach(url => URL.revokeObjectURL(url));
    ui.mediaUrls = null;
  }

  function loadMedia(ui) {
    clearMedia(ui);
    const urls = [];
    ui.mediaUrls = urls;
    void authenticateImages(ui.body, urls).catch(error => {
      if (ui.element.open && ui.mediaUrls === urls) ui.status(error.message || '附图暂时无法读取。', true);
    }).finally(() => {
      if (ui.mediaUrls !== urls) urls.forEach(url => URL.revokeObjectURL(url));
    });
  }

  function remember(ui) {
    const key = draftKey(ui.owner, ui.attempt.id);
    const value = { answers: ui.answers, handwriting: ui.handwriting, revision: ui.attempt.revision, updatedAt: Date.now() };
    recoverable.set(key, value);
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch (_) {}
  }

  function recover(owner, id) {
    const key = draftKey(owner, id);
    if (recoverable.has(key)) return recoverable.get(key);
    try { return JSON.parse(sessionStorage.getItem(key)); } catch (_) { return null; }
  }

  function forget(owner, id) {
    const key = draftKey(owner, id);
    recoverable.delete(key);
    try { sessionStorage.removeItem(key); } catch (_) {}
  }

  function mount(host, state, account, { entry = true } = {}) {
    if (!host) return;
    const allowed = artStudent(state, account);
    const owner = allowed ? authKey() : '';
    if (studentOwner !== owner) {
      mock.studentDialog?.element.close();
      recoverable.clear();
      studentOwner = owner;
    }
    if (placementLink && account?.role==='student' && account.studentId && !state?.scenePreview) {
      placementLink=false;
      void enterPlacement(host,allowed);
    }
    host.hidden = !allowed || !entry;
    if (!allowed || !entry) {
      host.replaceChildren();
      studentMounts.delete(host);
      return;
    }
    if (studentMounts.get(host) === owner) return;
    studentMounts.set(host, owner);
    host.innerHTML = `<section class="art-mock-entry" aria-labelledby="artMockWorkspaceTitle">
      <h2 id="artMockWorkspaceTitle">${title}</h2>
      ${button('进入考场', 'data-art-mock-enter', true)}</section>`;
    host.querySelector('[data-art-mock-enter]').onclick = event => openStudent(event.currentTarget);
  }

  function openStudent(opener, purpose = 'stage', initialPane = 'catalog') {
    const account = session();
    if (!artStudent(window.MingshiV2Store?.getState(), account)) return;
    const ui = createExamSession(opener, purpose === 'placement' ? '艺考全脱产摸底卷' : title, { purpose });
    if (!ui) return;
    ui.enrolled = new Set((account.enrolledSubjects?.length ? account.enrolledSubjects : account.allowedSubjectKeys || [])
      .map(subjectKey).filter(key => subjects[key]));
    void showHome(ui, initialPane);
  }

  function createExamSession(opener, heading, { purpose, transport = mockTransport, weekly = false, closesOn = '', onClose, onBack } = {}) {
    studentOwner = authKey();
    const ui = dialog(heading, opener);
    if (!ui) return null;
    mock.studentDialog = ui;
    Object.assign(ui, {
      purpose, transport, weekly, closesOn, onBack, owner: studentOwner, filters: { year: '', subject: '', region: '' },
      allSubjects: false, index: 0, version: 0
    });
    ui.dispose = () => {
      if (ui.attempt?.status === 'in_progress') {
        try { commitInk(ui); } catch (_) {}
        if (ui.dirty) void save(ui, true);
      }
      clearInterval(ui.clock);
      clearTimeout(ui.autosave);
      clearMedia(ui);
      ui.pad?.destroy();
      if (mock.studentDialog === ui) mock.studentDialog = null;
      if (authKey() === ui.owner) onClose?.();
    };
    return ui;
  }

  function openWeeklyExam(opener, { transport, attemptId, week, subjectKey: subject, closesOn, onClose, onBack }) {
    if (!artStudent(window.MingshiV2Store?.getState(), session())) return;
    const ui = createExamSession(opener, `第 ${week} 周 ${subjectName(subject)}周考`, { transport, weekly: true, closesOn, onClose, onBack });
    if (!ui) return;
    void loadAttempt(ui, attemptId, attemptId ? undefined : { week, subjectKey: subject }, opener);
  }

  function paneNav(pane) {
    const panes = [['catalog', '选卷'], ['history', '我的考试'], ['wrong', '真题错题本']];
    return `<nav class="art-mock-row" aria-label="考场导航">${panes.map(([id, label]) =>
      button(label, `data-mock-pane="${id}" aria-pressed="${pane === id}"`)).join('')}</nav>`;
  }

  async function showHome(ui, pane) {
    clearMedia(ui);
    const version = ++ui.version;
    ui.status('正在读取…');
    ui.body.innerHTML = paneNav(pane) + '<div data-mock-pane-body></div>';
    ui.body.querySelectorAll('[data-mock-pane]').forEach(control => {
      control.onclick = () => void showHome(ui, control.dataset.mockPane);
    });
    const body = ui.body.querySelector('[data-mock-pane-body]');
    const current = () => ui.element.open && ui.version === version;
    try {
      if (pane === 'catalog') {
        const params = new URLSearchParams(Object.entries(ui.filters).filter(([, value]) => value));
        const [catalog, schedule] = await Promise.all([request(`papers?${params}`), request('assignments')]);
        if (!current()) return;
        renderCatalog(ui, body, catalog.papers || [], schedule.assignments || [], catalog.subjects || Object.keys(subjects));
      } else if (pane === 'history') {
        const data = await request('attempts');
        if (!current()) return;
        renderHistory(ui, body, data.attempts || []);
      } else {
        const data = await request(`wrong-book?offset=${ui.wrongOffset || 0}`);
        if (!current()) return;
        renderWrongBook(ui, body, data.questions || [], data.nextOffset);
      }
      ui.status();
    } catch (error) {
      if (!current()) return;
      ui.status(error.message || '读取考场失败。', true);
      body.innerHTML = button('重试', 'data-mock-retry');
      body.querySelector('[data-mock-retry]').onclick = () => void showHome(ui, pane);
    }
  }

  function renderCatalog(ui, body, papers, assignments, available) {
    const accessible = new Set(available.map(subjectKey));
    const configured = ui.enrolled.size ? [...ui.enrolled] : ui.allSubjects ? [...accessible] : defaultSubjects;
    const allowed = new Set(configured.filter(key => accessible.has(key)));
    if (!allowed.size && !ui.enrolled.size) accessible.forEach(key => allowed.add(key));
    const filtered = papers.filter(paper => allowed.has(subjectKey(paper.subject)));
    const scope = [...allowed].map(subjectName).join('、');
    body.innerHTML = `${assignments.length ? `<h3>教师已布置</h3>
      <ul class="art-mock-list">${assignments.map(row => `<li><div><strong>${esc(row.title)}</strong>
        <span>${esc(row.scheduledDate)} · ${esc(subjectName(row.subject))} · ${esc(row.mode === 'offline' ? '线下考试' : '线上模考')}</span></div>
        ${row.attemptId ? button(row.status === 'graded' ? '查看成绩' : row.status === 'submitted' ? '继续自评' : '继续作答',
          `data-mock-assignment="${esc(row.id)}"`)
          : row.mode === 'offline' ? '' : button('进入已布置考试', `data-mock-assignment="${esc(row.id)}"`)}
      </li>`).join('')}</ul>` : ''}
      <div class="art-mock-row"><strong>${ui.enrolled.size ? '已选科目' : '当前范围'}</strong>
      <span>${esc(scope)}</span>${ui.enrolled.size || ![...accessible].some(key => !defaultSubjects.includes(key)) ? '' :
        button(ui.allSubjects ? '文化课六科' : '查看所有开放科目', 'data-mock-scope')}</div>
      ${catalogFilters(ui.filters, allowed)}${paperList(filtered, ui.purpose === 'placement' ? '开始模考定级' : '开始计时')}`;
    body.querySelector('[data-mock-filters]').onsubmit = event => {
      event.preventDefault();
      ui.filters = formObject(event.currentTarget);
      void showHome(ui, 'catalog');
    };
    const toggle = body.querySelector('[data-mock-scope]');
    if (toggle) toggle.onclick = () => {
      ui.allSubjects = !ui.allSubjects;
      ui.filters.subject = '';
      void showHome(ui, 'catalog');
    };
    body.onclick = event => {
      const control = event.target.closest('[data-mock-paper],[data-mock-assignment]');
      if (!control) return;
      const assigned = assignments.find(row => row.id === control.dataset.mockAssignment);
      const paper = filtered.find(row => row.id === control.dataset.mockPaper) || assigned;
      if (!paper || ui.loadingAttempt) return;
      if (assigned?.attemptId) {
        control.disabled = true;
        void loadAttempt(ui, assigned.attemptId, undefined, control);
        return;
      }
      const confirmStart = window.confirm(`开始《${paper.title}》？答题时间为 ${paper.durationMinutes} 分钟，关闭窗口也会继续计时。`);
      if (!confirmStart) return;
      control.disabled = true;
      void loadAttempt(ui, undefined, assigned ? { paperId: assigned.paperId, assignmentId: assigned.id, purpose: 'stage' }
        : { paperId: paper.id, purpose: ui.purpose }, control);
    };
  }

  function renderHistory(ui, body, attempts) {
    body.innerHTML = attempts.length ? `<ul class="art-mock-list">${attempts.map(attempt => `<li>
      <div><strong>${esc(attempt.title || '真题模考')}</strong><span>${esc(attempt.scheduledDate || String(attempt.startedAt || '').slice(0, 10))}
        · ${attempt.purpose === 'placement' ? '模考定级' : '阶段模考'} · ${attempt.status === 'graded'
          ? `${fmt(attempt.score)} / ${fmt(attempt.totalPoints)} 分` : attempt.status === 'submitted' ? '待完成自评' : '计时中'}</span></div>
      ${button(attempt.status === 'graded' ? '查看结果' : attempt.status === 'submitted' ? '继续自评' : '继续作答',
        `data-mock-attempt="${esc(attempt.id)}"`)}</li>`).join('')}</ul>` : '<p>暂无考试记录。</p>';
    body.onclick = event => {
      const control = event.target.closest('[data-mock-attempt]');
      if (!control || ui.loadingAttempt) return;
      control.disabled = true;
      void loadAttempt(ui, control.dataset.mockAttempt, undefined, control);
    };
  }

  function renderWrongBook(ui, body, questions, nextOffset) {
    if (!questions.length) {
      body.innerHTML = '<p>暂无真题错题。考试出分后，失分题会自动收录到这里。</p>';
      return;
    }
    body.innerHTML = `<div class="art-mock-result-list">${questions.map(row => {
      const q = row.question || row;
      return `<details class="art-mock-card"><summary>${esc(row.title || row.paperTitle || subjectName(row.subject) || '真题')}
        · 第 ${esc(questionNo(q))} 题${row.score == null ? '' : ` · ${fmt(row.score)} / ${fmt(q.points)} 分`}</summary>
        ${questionContent(q)}<details><summary>核对答案与解析</summary>${solution(q)}</details></details>`;
    }).join('')}</div><div class="art-mock-row">
      ${ui.wrongOffset ? button('上一页', 'data-mock-wrong-prev') : ''}
      ${nextOffset == null ? '' : button('下一页', 'data-mock-wrong-next')}</div>`;
    body.querySelector('[data-mock-wrong-prev]')?.addEventListener('click', () => {
      ui.wrongOffset = Math.max(0, ui.wrongOffset - 60);
      void showHome(ui, 'wrong');
    });
    body.querySelector('[data-mock-wrong-next]')?.addEventListener('click', () => {
      ui.wrongOffset = nextOffset;
      void showHome(ui, 'wrong');
    });
    math(body);
    loadMedia(ui);
  }

  async function loadAttempt(ui, id, body, control) {
    ui.loadingAttempt = true;
    ui.status('正在读取试卷…');
    try {
      const data = await ui.transport.load(id, body);
      if (!ui.element.open) return;
      receiveAttempt(ui, data);
    } catch (error) { ui.status(error.message || '暂时无法打开试卷。', true); }
    finally {
      ui.loadingAttempt = false;
      if (control) control.disabled = false;
    }
  }

  function receiveAttempt(ui, { attempt, paper }) {
    if (!attempt?.id || !paper?.questions?.length) throw new Error('试卷内容缺失，请联系教务。');
    if (ui.weekly && attempt.status === 'active') attempt = { ...attempt, status: 'in_progress' };
    ui.attempt = attempt;
    ui.paper = paper;
    ui.questions = scoreable(paper);
    ui.index = 0;
    ui.strokes = Object.create(null);
    ui.inkQuestions = new Set();
    ui.dirty = false;
    ui.saveError = false;
    if (attempt.status !== 'in_progress') {
      forget(ui.owner, attempt.id);
      renderResult(ui);
      if (attempt.status === 'graded') void refreshLights(ui, attempt.id);
      return;
    }
    const local = recover(ui.owner, attempt.id);
    const pending = local && local.revision === attempt.revision;
    ui.answers = { ...(pending ? local.answers : attempt.answers) };
    ui.handwriting = { ...(pending ? local.handwriting : attempt.handwriting) };
    ui.dirty = Boolean(pending);
    ui.deadline = Date.parse(attempt.deadlineAt || (ui.closesOn ? `${ui.closesOn}T23:59:59+08:00` : ''));
    if (!Number.isFinite(ui.deadline) && !ui.weekly) throw new Error('考试截止时间缺失，请重新打开。');
    renderExam(ui);
    if (ui.dirty) scheduleSave(ui);
    clearInterval(ui.clock);
    ui.clock = setInterval(() => tick(ui), ui.weekly ? 15000 : 500);
    tick(ui);
  }

  async function refreshLights(ui, id) {
    const api = mock.api();
    const store = window.MingshiV2Store;
    if (!api.fetchMyHelpAndDispatches || !store?.syncTeacherClassroomLights || ui.lightsRefreshed === id) return;
    try {
      const result = await api.fetchMyHelpAndDispatches(session()?.studentId);
      if (authKey() !== ui.owner || !Array.isArray(result.classroomLights)) return;
      ui.lightsRefreshed = id;
      store.syncTeacherClassroomLights(result.classroomLights);
    } catch (_) {}
  }

  function remaining(ui) {
    return Number.isFinite(ui.deadline) ? Math.max(0, Math.ceil((ui.deadline - Date.now()) / 1000)) : Infinity;
  }

  function tick(ui) {
    const seconds = remaining(ui);
    if (ui.weekly) {
      if (seconds) return;
      clearInterval(ui.clock);
      const fields = ui.body.querySelector('[data-mock-answers]');
      if (fields) fields.disabled = true;
      const submitter = ui.body.querySelector('[data-mock-submit]');
      if (submitter) submitter.disabled = true;
      ui.status('本周交卷时间已结束。', true);
      return;
    }
    const output = ui.body.querySelector('[data-mock-countdown]');
    if (output) {
      output.textContent = `${String(Math.floor(seconds / 60)).padStart(2, '0')}:${String(seconds % 60).padStart(2, '0')}`;
      output.toggleAttribute('data-urgent', seconds < 300);
    }
    if (!seconds) {
      clearInterval(ui.clock);
      void submit(ui, true);
    }
  }

  function filled(ui, q) {
    return Boolean(ui.answers[q.id]?.length || ui.handwriting[q.id]);
  }

  function renderExam(ui) {
    const { paper, index } = ui;
    const q = ui.questions[index];
    const selected = mock.values(ui.answers[q.id]);
    const expired = !remaining(ui);
    const activeOptions = options(q);
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3><p>${esc(paperMeta(paper))}</p></div>
      ${ui.weekly ? `<p>建议用时 ${fmt(paper.durationMinutes)} 分钟${ui.closesOn ? ` · ${esc(ui.closesOn)} 23:59 截止` : ''}</p>` :
        '<div><span>剩余时间</span> <output data-mock-countdown role="timer"></output></div>'}</div>
      <nav class="art-mock-matrix" aria-label="答题卡">${ui.questions.map((item, position) =>
        button(questionNo(item), `data-mock-jump="${position}" aria-label="第 ${esc(questionNo(item))} 题，${filled(ui, item) ? '已作答' : '未作答'}"
          aria-current="${position === index}" data-answered="${filled(ui, item)}"`)).join('')}</nav>
      <section class="art-mock-card" data-mock-question>
        <header><h3 tabindex="-1" data-mock-question-title>第 ${esc(questionNo(q))} 题</h3>
          <span>${esc([q.section, kinds[q.kind], `${fmt(q.points)} 分`].filter(Boolean).join(' · '))}</span></header>
        ${ui.weekly&&!expired?window.MingshiV2Components.ArtLearning?.flagButton('gaokao')||'':''}
        ${sharedMaterial(paper, q)}${questionContent(q, { showOptions: !choice(q) })}
        <fieldset data-mock-answers ${expired ? 'disabled' : ''}><legend>作答</legend>
          ${choice(q) ? (activeOptions.length ? activeOptions : ['A', 'B', 'C', 'D'].map(letter => [letter, ''])).map(([key, value]) =>
            `<label class="art-mock-choice"><input type="${q.kind === 'multiple' ? 'checkbox' : 'radio'}" name="mock-answer"
              value="${esc(key)}" ${selected.includes(key) ? 'checked' : ''}><strong>${esc(key)}.</strong>
              <span class="art-mock-text">${esc(value)}</span></label>`).join('') :
            `${q.kind === 'fill' ? '<p>有多处填空时，用分号分隔各处答案。</p>' : ''}
              <textarea class="v2-input art-mock-text-answer" rows="${q.kind === 'fill' ? '2' : '4'}" maxlength="8000"
              name="mock-answer" aria-label="第 ${esc(questionNo(q))} 题文字答案">${esc(ui.answers[q.id])}</textarea>`}
          ${q.kind === 'subjective' ? `<div class="art-mock-row">${button('打开手写板', 'data-mock-pen')}
            ${ui.handwriting[q.id] ? button('清除已存手写', 'data-mock-erase') : ''}</div><div data-mock-pen-area></div>` : ''}
        </fieldset></section>
      <footer class="art-mock-exam-actions">${button('上一题', `data-mock-jump="${index - 1}" ${index ? '' : 'disabled'}`)}
        ${button('下一题', `data-mock-jump="${index + 1}" ${index + 1 < ui.questions.length ? '' : 'disabled'}`)}
        ${button('交卷', 'data-mock-submit', true)}</footer>`;
    ui.status(ui.dirty ? '正在保存答题记录…' : `作答自动保存。关闭窗口后可从「${ui.weekly ? '本周全科周考' : '我的考试'}」继续。`);
    ui.body.onclick = async event => {
      const target = event.target.closest('button');
      if (!target || target.disabled || ui.submitting) return;
      if(ui.weekly&&target.hasAttribute('data-mistake-flag')){
        return window.MingshiV2Components.ArtLearning.mark(target,{course:'gaokao'},{attemptId:ui.attempt.id,items:ui.questions},index);
      }
      if (target.hasAttribute('data-mock-jump')) {
        try { commitInk(ui); }
        catch (error) { ui.status(error.message, true); return; }
        ui.pad?.destroy();
        ui.pad = null;
        ui.index = Number(target.dataset.mockJump);
        renderExam(ui);
        tick(ui);
        ui.body.querySelector('[data-mock-question-title]')?.focus();
      } else if (target.hasAttribute('data-mock-pen')) {
        openPen(ui, q, target);
      } else if (target.hasAttribute('data-mock-erase')) {
        if (!await window.MrxuDialogs.ask({
          title: '清除本题手写作答？', detail: '将删除当前题目已保存的全部笔画，其他题不受影响。清除后无法恢复。',
          accept: '清除手写', destructive: true
        }) || !target.isConnected || ui.submitting) return;
        ui.handwriting[q.id] = null;
        delete ui.strokes[q.id];
        ui.inkQuestions.delete(q.id);
        ui.pad?.destroy();
        ui.pad = null;
        scheduleSave(ui);
        renderExam(ui);
        tick(ui);
      } else if (target.hasAttribute('data-mock-submit')) void submit(ui);
    };
    ui.body.querySelector('[data-mock-answers]').oninput = event => {
      if (event.target.name !== 'mock-answer' || ui.submitting || !remaining(ui)) return;
      ui.answers[q.id] = q.kind === 'multiple'
        ? [...ui.body.querySelectorAll('[name="mock-answer"]:checked')].map(input => input.value) : event.target.value;
      updateMatrix(ui, q);
      scheduleSave(ui);
    };
    math(ui.body);
    loadMedia(ui);
  }

  function updateMatrix(ui, q) {
    const target = ui.body.querySelector(`.art-mock-matrix [data-mock-jump="${ui.index}"]`);
    if (!target) return;
    target.dataset.answered = String(filled(ui, q));
    target.setAttribute('aria-label', `第 ${questionNo(q)} 题，${filled(ui, q) ? '已作答' : '未作答'}`);
  }

  function openPen(ui, q, target) {
    const handwriting = window.MingshiHandwritingPad;
    if (!handwriting) { ui.status('手写板加载失败，可以继续输入文字答案。', true); return; }
    const area = ui.body.querySelector('[data-mock-pen-area]');
    target.disabled = true;
    const saved = ui.handwriting[q.id];
    area.innerHTML = `${saved && !ui.strokes[q.id] ? `<details class="art-mock-saved-ink"><summary>查看已保存的手写答案</summary>
      <img alt="已保存的手写答案"></details><p>在下方另写会替换已保存的笔迹。</p>` : ''}
      <div data-hw-wrap><canvas class="art-mock-ink" aria-label="手写作答"></canvas></div>
      <div class="art-mock-row">${button('撤销上一笔', 'data-mock-undo')}${button('保存笔迹', 'data-mock-commit-pen', true)}</div>`;
    if (saved && !ui.strokes[q.id] && safeInk(saved)) area.querySelector('img').src = saved;
    const canvas = area.querySelector('canvas');
    const onStroke = () => {
      ui.inkQuestions.add(q.id);
      ui.dirty = true;
      clearTimeout(ui.autosave);
      ui.autosave = setTimeout(() => void save(ui), 1200);
    };
    ui.pad = handwriting.mount(canvas, { onChange: onStroke });
    const onStrokeEnd = event => {
      if (['pen', 'mouse','touch'].includes(event.pointerType) && !ui.pad.isEmpty()) onStroke();
    };
    canvas.addEventListener('pointerup', onStrokeEnd);
    canvas.addEventListener('pointercancel', onStrokeEnd);
    if (ui.strokes[q.id]) ui.pad.setStrokes(ui.strokes[q.id]);
    area.querySelector('[data-mock-undo]').onclick = () => ui.pad.undo();
    area.querySelector('[data-mock-commit-pen]').onclick = () => void save(ui);
  }

  function safeInk(value) {
    return typeof value === 'string' && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);
  }

  function commitInk(ui) {
    const q = ui.questions[ui.index];
    if (!ui.pad || !ui.inkQuestions.has(q.id)) return;
    if (ui.pad.isEmpty()) {
      ui.handwriting[q.id] = null;
      delete ui.strokes[q.id];
    } else {
      const otherBytes = Object.entries(ui.handwriting).reduce((sum, [id, value]) => sum + (id === q.id ? 0 : value?.length || 0), 0);
      const limit = Math.min(340000, 1370000 - otherBytes);
      let ink;
      for (const maxWidth of [900, 640, 480, 320]) {
        ink = ui.pad.toDataURL({ mimeType: 'image/webp', quality: 0.7, maxWidth });
        if (safeInk(ink) && ink.length <= limit) break;
      }
      if (!safeInk(ink) || ink.length > limit) throw new Error('笔迹超出整卷保存容量，请撤销部分笔迹或改用文字输入。');
      ui.handwriting[q.id] = ink;
      ui.strokes[q.id] = ui.pad.getStrokes();
    }
    ui.inkQuestions.delete(q.id);
    updateMatrix(ui, q);
  }

  function scheduleSave(ui) {
    ui.dirty = true;
    remember(ui);
    clearTimeout(ui.autosave);
    ui.autosave = setTimeout(() => void save(ui), remaining(ui) <= 8 ? 0 : 850);
  }

  async function save(ui, closing = false) {
    if (!ui.dirty || ui.submitting || authKey() !== ui.owner) return;
    if (ui.saving) {
      await ui.saving.catch(() => {});
      if (ui.dirty && closing) await save(ui, true);
      return;
    }
    try { commitInk(ui); }
    catch (error) { if (!closing) ui.status(error.message, true); return; }
    ui.dirty = false;
    const savedId = ui.attempt.id;
    remember(ui);
    ui.saving = ui.transport.write(savedId, 'save', {
      answers: { ...ui.answers }, handwriting: { ...ui.handwriting }, revision: ui.attempt.revision
    });
    try {
      const { attempt } = await ui.saving;
      ui.attempt.revision = attempt.revision;
      if (!ui.dirty && !ui.submitting) {
        forget(ui.owner, savedId);
        if (!closing) ui.status('答题记录已保存。');
      } else if (ui.dirty) remember(ui);
      ui.saveError = false;
    } catch (error) {
      ui.dirty = true;
      ui.saveError = true;
      if (!closing && !ui.submitting) ui.status(`${error.message || '网络暂时中断'}。请重试保存或交卷。`, true);
    } finally {
      ui.saving = null;
    }
    if (ui.dirty && !ui.saveError && !ui.submitting) await save(ui, closing);
  }

  async function submit(ui, automatic = false) {
    if (!ui.attempt || ui.attempt.status !== 'in_progress' || ui.submitting) return;
    if (!automatic && !window.confirm('确认交卷？交卷后作答将锁定。')) return;
    try { commitInk(ui); }
    catch (error) { ui.status(error.message, true); return; }
    ui.submitting = true;
    ui.status(automatic ? '时间到，正在交卷…' : '正在交卷…');
    const fields = ui.body.querySelector('[data-mock-answers]');
    if (fields) fields.disabled = true;
    clearTimeout(ui.autosave);
    if (ui.saving) await ui.saving.catch(() => {});
    try {
      const data = await ui.transport.write(ui.attempt.id, 'submit', {
        answers: ui.answers, handwriting: ui.handwriting, revision: ui.attempt.revision
      });
      clearInterval(ui.clock);
      ui.pad?.destroy();
      ui.pad = null;
      if (ui.element.open) receiveAttempt(ui, data);
      else forget(ui.owner, ui.attempt.id);
    } catch (error) {
      if (fields) fields.disabled = !remaining(ui);
      if (ui.element.open) ui.status(`${error.message || '交卷失败'}。可点击交卷重试。`, true);
    } finally {
      ui.submitting = false;
    }
  }

  function renderResult(ui) {
    if(ui.weekly)window.MingshiV2Components.ArtLearning?.refresh();
    const { attempt, paper } = ui;
    const awaiting = attempt.status === 'submitted' && !attempt.selfAssessed;
    const written = ui.questions.filter(q => q.needsSelfScore === true || !autoScore(q));
    const pending = new Set(attempt.pendingQuestionIds || written.map(q => q.id));
    ui.status(attempt.selfAssessed ? '学生自评已保存，等待教师复核。自评不会更改正式成绩或灯色。' :
      awaiting ? '已交卷，请对照参考答案逐题自评。' : (attempt.gradeSource || '自动核验')+' · 成绩已出分。');
    ui.body.innerHTML = `<div class="art-mock-exam-head"><div><h3>${esc(paper.title)}</h3>
      <p>${esc(paperMeta(paper))}</p></div><div><strong>${attempt.score == null ? '待核对' : fmt(attempt.score)+' / '+fmt(attempt.totalPoints || paper.totalPoints)+' 分'}</strong>
      ${awaiting ? '<span>（当前已判分）</span>' : ''}</div></div>
      ${button(ui.weekly ? '返回全科周考' : '返回我的考试', 'data-mock-back')}
      <form class="art-mock-result-list" data-mock-result>${ui.questions.map(q => {
        const existing = attempt.scores?.[q.id];
        const score = typeof existing === 'number' ? existing : existing?.score;
        const manual = awaiting && pending.has(q.id);
        const ink = attempt.handwriting?.[q.id];
        return `<details class="art-mock-card" ${manual ? 'open' : ''}>
          <summary>第 ${esc(questionNo(q))} 题 · ${score == null ? '满分 ' + fmt(q.points) : fmt(score) + ' / ' + fmt(q.points)} 分</summary>
          ${sharedMaterial(paper, q)}${questionContent(q)}${attempt.answers?.[q.id]?.length ? `<p class="art-mock-text"><strong>作答</strong> ${esc(answerText(attempt.answers[q.id]))}</p>` : ''}
          ${safeInk(ink) ? `<img class="art-mock-result-ink" alt="第 ${esc(questionNo(q))} 题手写答案" data-mock-result-ink="${esc(q.id)}">` : ''}
          ${(attempt.gradingFeedback?.[q.id] || []).map(message => `<p class="art-mock-text">${esc(message)}</p>`).join('')}
          ${solution(q)}${manual ? `<label class="art-mock-row">实得分（0–${fmt(q.points)}） <input class="v2-input" type="number"
            name="${esc(q.id)}" min="0" max="${esc(q.points)}" step="any" required></label>` : ''}</details>`;
      }).join('')}
      ${awaiting ? `<div class="art-mock-row">${button('将空白作答填为 0 分', 'data-mock-fill-zero')}
        <button class="v2-btn v2-btn-primary" type="submit">提交自评并出分</button></div>` : renderNodes(attempt.nodes, ui.weekly)}</form>`;
    ui.body.querySelectorAll('[data-mock-result-ink]').forEach(img => { img.src = attempt.handwriting[img.dataset.mockResultInk]; });
    ui.body.querySelector('[data-mock-back]').onclick = () => {
      if (!ui.weekly) return void showHome(ui, 'history');
      ui.element.addEventListener('close', () => ui.onBack?.(), { once: true });
      ui.element.close();
    };
    const form = ui.body.querySelector('[data-mock-result]');
    form.querySelector('[data-mock-fill-zero]')?.addEventListener('click', () => {
      for (const input of form.querySelectorAll('input')) {
        if (input.value === '' && !attempt.answers?.[input.name]?.length && !attempt.handwriting?.[input.name]) input.value = 0;
      }
    });
    form.onsubmit = async event => {
      event.preventDefault();
      if (!awaiting || ui.submitting) return;
      ui.submitting = true;
      const control = form.querySelector('[type=submit]');
      control.disabled = true;
      ui.status('正在提交自评…');
      try {
        const scores = Object.fromEntries(Object.entries(formObject(form)).map(([id, value]) => [id, Number(value)]));
        const data = await ui.transport.write(attempt.id, 'self-score', { scores });
        if (ui.element.open) receiveAttempt(ui, data);
      } catch (error) { ui.status(error.message || '自评提交失败。', true); }
      finally {
        ui.submitting = false;
        control.disabled = false;
      }
    };
    math(ui.body);
    loadMedia(ui);
  }

  function renderNodes(nodes, weekly) {
    const entries = Array.isArray(nodes) ? nodes : Object.values(nodes || {});
    const labels = { green: '绿灯', yellow: '黄灯', red: '红灯' };
    return entries.length ? `<section class="art-mock-card"><h3>${weekly ? '周考消灯结果' : '大考消灯结果'}</h3><ul class="art-mock-list">
      ${entries.map(row => `<li><div><strong>${esc(row.title || row.nodeTitle || row.nodeId)}</strong>
        <span>${fmt(row.earned)} / ${fmt(row.max)} 分 · 得分率 ${fmt(row.accuracy)}%</span></div>
        <span class="art-mock-light" data-light="${esc(row.nextLight)}">${esc(labels[row.nextLight] || '已记录')}</span></li>`).join('')}
      </ul></section>` : '';
  }

  mock.mountStudent = mount;
  mock.openStudent = openStudent;
  mock.openWeeklyExam = openWeeklyExam;
})();

;
/* frontend/components/art-weekly.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const mock = () => window.MingshiV2Components.ArtMock;
  const quiz = () => window.MingshiV2Components.ArtQuiz;
  const request = (route, body) => api().requestJson('/api/v1/art-weekly/' + route, {
    ...(body === undefined ? {} : { method: 'POST', body, timeoutMs: 120000 }), upgradeOnLocked: false
  });
  const lights = { green: '绿灯', yellow: '黄灯', red: '红灯', pending: '灰灯', gray: '灰灯' };
  const button = (label, attrs, primary = false) => mock().button(label, attrs, primary);
  let activeDialog;

  function normalizeQuestion(item, index) {
    const sequence = item.sequence ?? item.number ?? index + 1;
    const options = Array.isArray(item.options) ? item.options : [];
    return { ...item, sequence, options, blankCount: Math.max(0, Number(item.blankCount) || 0) };
  }

  function normalizedResult(data) {
    const result = data.result || data;
    const exam = data.exam || {};
    const items = (result.items || []).map((item, index) => {
      const row = normalizeQuestion(item, index);
      const values = value => Array.isArray(value) ? value.join('；') : value;
      return { ...row, parts: row.parts || [{ submitted: values(row.submitted), expected: values(row.expected), correct: row.correct }] };
    });
    return { ...result, items, attemptId: exam.id || result.attemptId, light: result.light || 'pending',
      canSelfScore: exam.canSelfScore === true };
  }

  function activeQuiz(exam) {
    if (!exam) return null;
    return { attemptId: exam.id, draft: exam.draft, items: (exam.questions || []).map(normalizeQuestion) };
  }

  function safeImage(value) {
    const href = typeof value === 'string' ? value : value?.url;
    if (!href) return '';
    try {
      const src = new URL(href, window.location.origin);
      return src.origin === window.location.origin && !src.username && !src.password &&
        (src.pathname === '/api/v1/art-weekly/images' || src.pathname === api().courseAssetPath?.('/api/v1/art-weekly/images')) ? src.href : '';
    } catch { return ''; }
  }

  function asset(value, label) {
    const source = safeImage(value);
    const attribute = api().getAccessCode() ? 'data-mock-asset' : 'src';
    return source ? `<img ${attribute}="${esc(source)}" alt="${label}" decoding="async">` : '';
  }

  function renderQuestion(item, index, interactive) {
    const referenced = new Set();
    const image = number => {
      referenced.add(number);
      return asset(item.images?.[number], `本题插图 ${number + 1}`);
    };
    let blanks = 0;
    const blank = () => {
      const label = `第 ${item.sequence} 题第 ${++blanks} 空`;
      return interactive ? `<input type="text" class="v2-input art100d-blank-input" data-weekly-blank aria-label="${esc(label)}"
        maxlength="4096" autocomplete="off" spellcheck="false">` : '<span class="art100d-blank">&nbsp;</span>';
    };
    const content = value => String(value || '').split(/(\{\{blank\}\}|\{\{image:\d+\}\})/g).map(text => {
      if (text === '{{blank}}') return blank();
      const match = /^\{\{image:(\d+)\}\}$/.exec(text);
      return match ? image(Number(match[1]) - 1) : esc(text);
    }).join('');
    const stem = content(item.stem || item.content);
    const paddedBlanks = [];
    while (blanks < item.blankCount) paddedBlanks.push(blank());
    const labels = item.options.map(option => {
      const text = typeof option === 'string' ? option : option?.text || '';
      const code = typeof option === 'object' ? option?.key : /^\s*([A-HＡ-Ｈ])[\s.．、:：)）]/u.exec(text)?.[1];
      return { code: code?.normalize('NFKC'), text };
    });
    const optionControls = interactive && item.gradingMode === 'choice' && labels.length > 1 &&
      labels.every(option => /^[A-H]$/.test(option.code || '')) && new Set(labels.map(option => option.code)).size === labels.length;
    const options = labels.map(option => {
      if (!optionControls) return `<li>${content(option.text)}</li>`;
      const type = item.selectionMode === 'multiple' || item.multipleChoice === true ? 'checkbox' : 'radio';
      return `<li><label><input type="${type}" name="art-weekly-${index}" data-weekly-choice value="${option.code}"> ${content(option.text)}</label></li>`;
    }).join('');
    const tail = item.images?.map((_, part) => referenced.has(part) ? '' : image(part)).join('') || '';
    const textAnswer = interactive && !optionControls && !blanks ? `<label data-quiz-typed-label>第 ${esc(item.sequence)} 题作答
      ${item.gradingMode === 'rubric' ? '<textarea data-weekly-typed class="v2-input" rows="3" maxlength="4096"></textarea>' :
      '<input type="text" data-weekly-typed class="v2-input" maxlength="4096" autocomplete="off">'}</label>` : '';
    const scope = item.sourceType==='qbank' ? '<p class="art-quiz-meta">本周所学 · 同考点题库练习</p>' :
      item.sourceDay ? `<p class="art-quiz-meta">本周已分配 · Day ${esc(item.sourceDay)} · ${item.sourceType === '100d' ? '知识卡' : '基础题'}</p>` : '';
    return `${scope}<div class="art100d-content">${stem}${paddedBlanks.join(' ')}${tail}</div>
      ${options ? `<ul class="art120d-options">${options}</ul>` : ''}${textAnswer}`;
  }

  function readAnswer(element) {
    const blanks = [...element.querySelectorAll('[data-weekly-blank]')];
    if (blanks.length) return blanks.map(input => input.value);
    return element.querySelector('[data-weekly-typed]')?.value ??
      [...element.querySelectorAll('[data-weekly-choice]:checked')].map(input => input.value).join('');
  }

  function renderReference(item) {
    const analysis = item.analysis || item.feedback;
    const solutionImages = (item.solutionImages || []).map((value, index) => asset(value, `答案解析图 ${index + 1}`)).join('');
    if (!item.teacherContent && !analysis && !solutionImages) return '';
    return `<details><summary>老师版答案与解析</summary><div class="art100d-content">${esc(item.teacherContent || '')}
      ${esc(analysis || '')}${solutionImages}</div></details>`;
  }

  function launch(ui, week, subject, action, opener, onReturn) {
    const subjectKey = subject.subjectKey;
    const practice = action === 'practice' || action==='review' || (['resume', 'result'].includes(action) && subject.practice);
    const result = action === 'result';
    const frame = data => data.result ? { report: normalizedResult(data) } : activeQuiz(data.exam);
    const read = async (route, body) => {
      if (route.startsWith('result?')) {
        return normalizedResult(await request('result?attemptId=' + encodeURIComponent(subject.attemptId)));
      }
      if (route === 'quiz/draft') return request(route, body);
      if (route === 'quiz/abandon') return request('abandon', body);
      return normalizedResult(await request(route, body));
    };
    const startAttempt = async (mode, previous) => {
      if (mode === 'wrong_only' || mode === 'full_retry') {
        return frame(await request('retry', { attemptId: previous, mode }));
      }
      if (action === 'review') return frame(await request('retry',{attemptId:subject.attemptId,mode:'wrong_only'}));
      if (action === 'resume') return frame(await request('result?attemptId=' + encodeURIComponent(subject.attemptId)));
      return frame(await request('start', { week, subjectKey, practice }));
    };
    return quiz()?.open({
      course: 'weekly', showAllResults: true, owner: api().getSessionAuth()?.studentId, title: '每周所学检测', unit: '题',
      periodLabel: `第 ${week} 教学周 · ${practice ? '本周随练' : '正式周测'}`, subjectLabel: mock().subjectName(subjectKey),
      dayIndex: week, subjectKey, opener, inputMode: 'online', request: read, startAttempt,
      renderQuestion, readAnswer, renderReference, renderMath: mock().math, loadImages: mock().authenticateImages,
      onReturn: () => ui.element.open && (onReturn ? onReturn() : load(ui, week))
    }, { result, attemptId: subject.attemptId });
  }

  function render(ui) {
    const calendar = ui.calendar;
    const current = calendar.weeks.find(entry => entry.week === ui.week);
    if (!current) { ui.body.innerHTML = '<p>当前没有可选的一轮周测。</p>'; return; }
    const available = current.available === true;
    const practiceOpen = current.practiceAvailable !== false && (current.week <= calendar.currentWeek || Boolean(current.practiceAvailable));
    const active = calendar.active;
    ui.body.innerHTML = `${active ? `<div class="art-mock-row">
      ${button(`继续第 ${active.week} 周${mock().subjectName(active.subjectKey)}${active.practice ? '随练' : '正式周测'}`, 'data-weekly-resume', true)}</div>` : ''}
      <div class="art-mock-row"><label>教学周 <select class="v2-select" data-weekly-week>${calendar.weeks.map(entry =>
      `<option value="${Number(entry.week)}" ${entry.week === ui.week ? 'selected' : ''}>第 ${esc(entry.week)} 周</option>`).join('')}</select></label></div>
      <p>${practiceOpen ? '随练只考已开放的内容，不计入全科周考成绩。' : '该教学周尚未开始。'}
        <span>${available ? '正式周测已开放。' : `正式周测将于 ${esc(current.opensOn || '周日')} 开放。`}</span></p>
      ${current.subjects?.length ? `<ul class="art-mock-list">${current.subjects.map((subject, index) => {
        const status = subject.status;
        const completed = subject.attemptId && ['graded', 'awaiting_review'].includes(status);
        const rate = Number.isFinite(subject.accuracy) ? `${lights[subject.light] || '已出分'} · ${subject.accuracy}%` : '';
        const report = completed ? [rate,status === 'awaiting_review' ? '待老师复核' : ''].filter(Boolean).join(' · ') : '';
        const resultLabel = subject.practice ? '查看随练结果' : '查看结果';
        const canStartFormal = !active && available && (!completed || subject.practice === true);
        const canStartPractice = !active && practiceOpen && status !== 'awaiting_review';
        const p=subject.levelPolicy, pending=subject.pendingReview;
        const policy=p?`<p>${esc(p.label)} · 达标线 ${esc(p.threshold)}%${subject.metTarget===null?'':subject.metTarget?' · 已达标':' · 待达标'}<br>
          共 ${esc(p.total)} 题 · 中高档 ${esc(p.mediumCount)} 题（目标 ${esc(p.mediumTarget)}%） · 综合 ${esc(p.mixedCount)} 题（目标 ${esc(p.mixedTarget)}%）
          ${p.total<p.requested || p.mediumCount<Math.round(p.total*p.mediumTarget/100) || p.mixedCount<Math.round(p.total*p.mixedTarget/100)?
            '<br>已学范围内候选不足，按可用题组卷。':''}</p>`:'';
        return `<li><div><strong id="weekly-subject-${index}">${esc(mock().subjectName(subject.subjectKey))}</strong>${report ? `<span>${esc(report)}</span>` : ''}
          ${policy}${pending?`<p>${pending.priority?'优先':''}待复测 ${esc(pending.count)} 题 · ${esc(pending.due)} 起独立复测</p>`:''}</div>
          <div class="art-mock-row" role="group" aria-labelledby="weekly-subject-${index}">${canStartFormal ? button('开始正式周测', `data-weekly-action="official" data-index="${index}"`, true) : ''}
          ${completed && !active ? button(resultLabel, `data-weekly-action="result" data-index="${index}"`, !canStartFormal) : ''}
          ${pending && pending.due<=calendar.today && !active ? button('错题反刍',`data-weekly-action="review" data-index="${index}"`,true):''}
          ${canStartPractice ? button('本周随练', `data-weekly-action="practice" data-index="${index}"`, !available && !completed) : ''}</div></li>`;
      }).join('')}</ul>` : '<p>本周暂无已分配的周测科目。</p>'}`;
    if(!api().getSessionAuth()?.anonymousCourse && current.week<=calendar.currentWeek && window.MingshiV2Components.ArtGaokaoWeekly){
      ui.body.insertAdjacentHTML('beforeend',button('全科周考 · 家长周报成绩','data-open-full-week'));
      ui.body.querySelector('[data-open-full-week]').onclick=()=>{
        ui.element.close();
        window.MingshiV2Components.ArtGaokaoWeekly.open(ui.opener,current.week,()=>window.MingshiV2Components.ArtLearning?.refresh());
      };
    }
    const resume = ui.body.querySelector('[data-weekly-resume]');
    if (resume) resume.onclick = () => launch(ui, active.week, active, 'resume', resume);
    ui.body.querySelector('[data-weekly-week]').onchange = event => {
      ui.week = Number(event.currentTarget.value);
      render(ui);
      ui.body.querySelector('[data-weekly-week]')?.focus();
    };
    ui.body.querySelectorAll('[data-weekly-action]').forEach(control => control.onclick = () => {
      const subject = current.subjects[Number(control.dataset.index)];
      if (subject) launch(ui, current.week, subject, control.dataset.weeklyAction, control);
    });
  }

  async function load(ui, selected) {
    ui.status('正在读取教学周…');
    try {
      const data = await request('calendar');
      if (!ui.element.open) return;
      ui.calendar = data;
      ui.week = data.weeks.some(entry => entry.week === selected) ? selected :
        data.active?.week ?? data.weeks.find(entry => entry.week === data.currentWeek)?.week ?? data.weeks.at(-1)?.week;
      ui.status();
      render(ui);
    } catch (error) {
      if (!ui.element.open) return;
      ui.status(error.message || '周测排期暂无法读取。', true);
      ui.body.innerHTML = button('重新读取', 'data-weekly-retry');
      ui.body.querySelector('[data-weekly-retry]').onclick = event => {
        event.currentTarget.disabled = true;
        void load(ui, selected);
      };
    }
  }

  function open(opener, week) {
    const ui = mock().dialog('每周所学检测', opener);
    if (!ui) return;
    ui.opener=opener;
    ui.element.classList.add('art-weekly-picker');
    activeDialog = { ui, owner: api().getSessionAuth()?.studentId };
    ui.dispose = () => { if (activeDialog?.ui === ui) activeDialog = null; };
    void load(ui, week);
  }

  window.MingshiV2Components.ArtWeekly = { open, launch, syncOwner(owner) {
    if (activeDialog && activeDialog.owner !== owner) activeDialog.ui.element.close();
  } };
})();

;
/* frontend/components/art-gaokao-weekly.js */
(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const mock = components.ArtMock;
  const { esc, button, authKey, subjectName, fmt, math, questionContent, solution, answerText,
    authenticateImages, selectOptions, formObject } = mock;
  const prefix = '/api/v1/art-gaokao-weekly/';
  const staffPrefix = '/api/v1/admin/art-gaokao-weekly/';
  const statusLabels = { not_started: '待开考', ready: '待开考', active: '作答中 · 草稿可续', in_progress: '作答中 · 草稿可续',
    submitted: '已交卷 · 待核分', awaiting_review: '已交卷 · 待核分', graded: '已出分', unavailable: '卷面待补足',
    locked: '尚未开放', expired: '交卷已截止' };
  const summaries = new Map();

  function request(path, { body, staff = false } = {}) {
    return mock.api().requestJson((staff ? staffPrefix : prefix) + path, {
      timeoutMs: 45000, ...(body === undefined ? {} : { method: 'POST', body }), upgradeOnLocked: false
    });
  }

  function readStatus(week, fresh = false) {
    const owner = authKey();
    const key = `${owner}/${week}`;
    const previous = summaries.get(key);
    if (!fresh && previous && Date.now() - previous.at < 20000) return previous.value;
    const value = request(`calendar?${new URLSearchParams({ week })}`).catch(error => {
      if (summaries.get(key)?.value === value) summaries.delete(key);
      throw error;
    });
    if (summaries.size >= 40) summaries.clear();
    summaries.set(key, { at: Date.now(), value });
    return value;
  }

  function open(opener, week, onChange, { prefetched = false } = {}) {
    const ui = mock.dialog('本周全科周考', opener);
    if (!ui) return;
    const owner = authKey();
    ui.body.innerHTML = '<div class="student-task-skeleton" role="status" aria-label="读取周考"><span></span><span></span></div>';
    void readStatus(week, !prefetched).then(data => {
      if (!ui.element.open || owner !== authKey()) return;
      ui.status();
      renderLobby(ui, data, opener, owner, onChange);
    }).catch(error => {
      if (ui.element.open) {
        ui.body.innerHTML = '';
        ui.status(error.message || '暂时无法读取周考任务。', true);
      }
    });
  }

  function reasonText(row) {
    return typeof row.reason === 'string' ? row.reason : row.reason?.message || '已学范围内的题量或题型暂未凑齐。';
  }

  function renderLobby(ui, data, opener, owner, onChange) {
    const { week, opensOn, closesOn, subjects = [] } = data;
    ui.body.innerHTML = `<div class="gaokao-week-banner"><span>第 ${esc(week)} 教学周</span>
      <strong>${fmt(data.completed ?? 0)} / ${fmt(data.total ?? 6)} 科已完成</strong>
      <p>${esc(opensOn)} 至 ${esc(closesOn)} 23:59 · 六科分开作答，进度自动保存</p></div>
      ${subjects.length ? `<ul class="gaokao-week-subjects">${subjects.map(row => {
        const state = statusLabels[row.status] || '待开考';
        const disabled = ['locked','expired'].includes(row.status) || row.status === 'unavailable' && !row.coverage;
        const action = row.status === 'graded' ? '查看成绩' : ['submitted','awaiting_review'].includes(row.status) ? '查看与核分' :
          ['active','in_progress'].includes(row.status) ? row.canSubmit === false ? '查看已存草稿' : '继续答题' :
            row.coverage ? '重新核对题量' : '开始答题';
        return `<li><div><h3>${esc(subjectName(row.subjectKey) || row.title)}</h3>
          <p>${fmt(row.totalPoints)} 分 · ${fmt(row.questionCount)} 题 · 建议 ${fmt(row.durationMinutes)} 分钟</p>
          ${row.subjectKey === 'en' ? '<p>英语只考笔试，卷面分折算为 150 分。</p>' : ''}
          ${row.reason ? `<p class="gaokao-week-shortage">${esc(reasonText(row))}</p>` : ''}
          ${row.coverage?.shortages?.length ? `<p>缺少 ${row.coverage.shortages.map(item =>
            `${esc(item.section)} ${fmt(item.required - item.available)} 题`).join('、')}</p>` : ''}</div>
          <div><span data-weekly-status="${esc(row.status)}">${esc(state)}</span>
          ${row.score != null ? `<strong>${fmt(row.score)} / ${fmt(row.totalPoints)}</strong>` : ''}
          ${disabled ? '' : button(action, `data-gaokao-subject="${esc(row.subjectKey)}"`, true)}</div></li>`;
      }).join('')}</ul>` : '<p>当前账号还没有完整的六科选科配置。</p>'}
      <p class="gaokao-week-note">试卷只从已学内容中抽取。题量不足的学科，待本周学习推进或薄弱题补足后再开放。</p>
      ${button('周考错题', 'data-gaokao-wrong')}
      ${components.ArtWeekly ? button('本周所学周测', 'data-gaokao-practice') : ''}`;
    ui.body.onclick = async event => {
      if (owner !== authKey()) return;
      if (event.target.closest('[data-gaokao-practice]')) {
        ui.element.close();
        return components.ArtWeekly.open(opener, week);
      }
      if (event.target.closest('[data-gaokao-wrong]')) {
        ui.element.close();
        return showWrongBook(opener);
      }
      const control = event.target.closest('[data-gaokao-subject]');
      const row = subjects.find(item => item.subjectKey === control?.dataset.gaokaoSubject);
      if (!row) return;
      if (!row.attemptId && !window.confirm(`开始第 ${week} 周${subjectName(row.subjectKey)}周考？可暂存后继续，交卷后才能查看解析。`)) return;
      let started;
      if (!row.attemptId) {
        control.disabled = true;
        ui.status(`正在按已学范围生成${subjectName(row.subjectKey)}试卷…`);
        try {
          started = await request('start', { body: { week, subjectKey: row.subjectKey } });
        } catch (error) {
          if (!ui.element.open || owner !== authKey()) return;
          if (error.code === 'weekly_scope_insufficient') {
            const { required, available, shortages } = error.data;
            Object.assign(row, { status: 'unavailable', coverage: { required, available, shortages },
              reason: `当前已学范围可用 ${fmt(available)} / ${fmt(required)} 题。` });
            renderLobby(ui, data, opener, owner, onChange);
          }
          ui.status(error.message || '暂时无法生成本周试卷。', true);
          return;
        } finally { control.disabled = false; }
        if (!ui.element.open || owner !== authKey()) return;
      }
      ui.element.close();
      mock.openWeeklyExam(opener, {
        week, subjectKey: row.subjectKey, attemptId: row.attemptId, closesOn,
        transport: {
          load: (id, body) => started || (id ? request(`attempt?${new URLSearchParams({ id })}`) : request('start', { body })),
          write: (id, action, body) => request(action, { body: { attemptId: id, ...body } })
        },
        onBack: () => open(opener, week, onChange),
        onClose() {
          summaries.delete(`${owner}/${week}`);
          onChange?.();
        }
      });
    };
  }

  function showWrongBook(opener) {
    const ui = mock.dialog('全科周考错题本', opener);
    if (!ui) return;
    const media = [];
    ui.dispose = () => media.splice(0).forEach(url => URL.revokeObjectURL(url));
    ui.status('正在读取已交卷错题…');
    void request('wrong-book').then(data => {
      if (!ui.element.open) return;
      ui.status();
      const questions = data.questions || [];
      ui.body.innerHTML = questions.length ? `<div class="art-mock-result-list">${questions.map(row => `<details class="art-mock-card">
        <summary>${esc(row.title || subjectName(row.subject))} · 第 ${esc(row.number)} 题 · ${fmt(row.score)} / ${fmt(row.points)} 分</summary>
        ${questionContent(row)}${solution(row)}</details>`).join('')}</div>` : '<p>暂无已交卷的全科周考错题。</p>';
      math(ui.body);
      return authenticateImages(ui.body, media).finally(() => { if (!ui.element.open) ui.dispose(); });
    }).catch(error => { if (ui.element.open) ui.status(error.message || '暂时无法读取错题。', true); });
  }

  function openReview(opener, { students = [], week }) {
    const ui = mock.dialog(`第 ${week} 周全科周考复核`, opener);
    if (!ui) return;
    const media = [];
    const clear = () => media.splice(0).forEach(url => URL.revokeObjectURL(url));
    ui.dispose = clear;
    if (!students.length) { ui.body.textContent = '当前班级暂无可复核学员。'; return; }
    const entries = students.map(student => [student.id, student.name]);
    let selectedStudent = entries[0][0];
    let sequence = 0;

    async function loadList() {
      const current = ++sequence;
      clear();
      ui.status('正在读取学员周考…');
      ui.body.innerHTML = `<div class="art-mock-row"><label>学员 <select class="v2-select" data-gaokao-review-student>
        ${selectOptions(entries, selectedStudent)}</select></label></div><div data-gaokao-review-list></div>`;
      ui.body.querySelector('select').onchange = event => { selectedStudent = event.target.value; void loadList(); };
      try {
        const { attempts = [] } = await request(`list?${new URLSearchParams({ studentId: selectedStudent, week })}`, { staff: true });
        if (!ui.element.open || current !== sequence) return;
        const reviewed = attempts.filter(row => ['submitted','awaiting_review','graded'].includes(row.status));
        ui.body.querySelector('[data-gaokao-review-list]').innerHTML = reviewed.length ? `<ul class="art-mock-list">${reviewed.map(row =>
          `<li><div><strong>${esc(subjectName(row.subjectKey) || row.title)}</strong><span>${esc(statusLabels[row.status])}</span></div>
          ${button('查看答卷', `data-gaokao-review-attempt="${esc(row.id || row.attemptId)}"`)}</li>`).join('')}</ul>` : '<p>这位学员本周还没有交卷。</p>';
        ui.body.querySelectorAll('[data-gaokao-review-attempt]').forEach(control => {
          control.onclick = () => void loadAttempt(control.dataset.gaokaoReviewAttempt);
        });
        ui.status();
      } catch (error) { if (ui.element.open && current === sequence) ui.status(error.message || '暂时无法读取周考。', true); }
    }

    async function loadAttempt(id) {
      const current = ++sequence;
      ui.status('正在读取答卷…');
      try {
        const { attempt, paper } = await request(`attempt?${new URLSearchParams({ id, studentId: selectedStudent })}`, { staff: true });
        if (!ui.element.open || current !== sequence) return;
        const scored = (paper.questions || []).filter(q => q.kind !== 'group');
        const pending = new Set(attempt.pendingQuestionIds || []);
        const manual = scored.filter(q => q.needsSelfScore || pending.has(q.id));
        ui.status();
        ui.body.innerHTML = `${button('返回学员周考列表', 'data-gaokao-review-back')}<h3>${esc(paper.title)}</h3>
          <p>当前成绩 ${fmt(attempt.score)} / ${fmt(attempt.totalPoints)} 分</p>
          <form class="art-mock-result-list">${manual.map(q => `<details class="art-mock-card" ${pending.has(q.id) ? 'open' : ''}>
            <summary>第 ${esc(mock.questionNo(q))} 题 · ${fmt(q.points)} 分</summary>${mock.sharedMaterial(paper, q)}${questionContent(q)}
            <p class="art-mock-text">学员作答 ${esc(answerText(attempt.answers?.[q.id]))}</p>
            ${/^data:image\/(?:webp|png|jpeg);base64,[\w+/]+=*$/i.test(attempt.handwriting?.[q.id] || '') ?
            `<img class="art-mock-result-ink" alt="学员手写答案" src="${esc(attempt.handwriting[q.id])}">` : ''}
            ${solution(q)}<label>复核得分 <input class="v2-input" type="number" min="0" max="${esc(q.points)}" step="any"
              name="${esc(q.id)}" value="${esc(attempt.scores?.[q.id] ?? '')}" required> / ${fmt(q.points)} 分</label></details>`).join('')}
            ${manual.length ? '<button class="v2-btn v2-btn-primary" type="submit">保存复核成绩</button>' : '<p>本卷无需人工核分。</p>'}</form>`;
        ui.body.querySelector('[data-gaokao-review-back]').onclick = () => void loadList();
        ui.body.querySelector('form').onsubmit = async event => {
          event.preventDefault();
          if (ui.saving) return;
          const scores = Object.fromEntries(Object.entries(formObject(event.target)).map(([key, value]) => [key, Number(value)]));
          ui.saving = true;
          try {
            await request('review', { staff: true, body: { studentId: selectedStudent, attemptId: id, scores } });
            if (ui.element.open) await loadAttempt(id);
          } catch (error) { if (ui.element.open) ui.status(error.message || '保存复核失败。', true); }
          finally { ui.saving = false; }
        };
        math(ui.body);
        await authenticateImages(ui.body, media);
      } catch (error) { if (ui.element.open && current === sequence) ui.status(error.message || '暂时无法查看答卷。', true); }
    }

    void loadList();
  }

  components.ArtGaokaoWeekly = { readStatus, open, openReview, showWrongBook };
})();

;
/* frontend/components/art-study-cycle.js */
(() => {
  'use strict';

  const components = window.MingshiV2Components;
  const mock = components.ArtMock;
  const views = new WeakMap();
  const todayViews = new WeakMap();
  const dateShanghai = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
  const button = (label, action, primary = false) => mock.button(label, `data-cycle-action="${action}"`, primary);
  const calendarRoutes = {
    recitation: { prefix: '/api/v1/art-100d/', review: 'review?queue=1&summary=1', day: value => `day?day=${value}&stage=test` },
    practice: { prefix: '/api/v1/art-120d/', review: 'review?queue=1&summary=1', day: value => `day?day=${value}` }
  };

  function reviewSize(packet) {
    return packet?.count ?? packet?.groups?.reduce((count, group) => count + group.items.length, 0);
  }

  function progress(calendar, packet) {
    if (packet?.subjects) {
      const assigned = packet.subjects.filter(group => group.items?.length);
      if (!assigned.length) return '暂无内容';
      return `${assigned.filter(group => group.progress?.light === 'green').length}/${assigned.length}`;
    }
    if (!calendar?.current?.dayIndex && calendar?.calendar) {
      const days = calendar.calendar.filter(slot => slot.dayIndex);
      if (!days.length) return '暂无排期';
      return `${days.filter(slot => slot.sealed).length}/${days.length}`;
    }
    return undefined;
  }

  const lightScale = [
    ['gray', '未做', '未检测'],
    ['red', '薄弱', '< 80%'],
    ['yellow', '待巩固', '[80%, 90%)'],
    ['green', '过关', '≥ 90%']
  ];

  // The course API provides counts, not an ordering of knowledge points.
  // Render a count matrix only on demand, without assigning it artificial IDs.
  const matrixObservers = new WeakMap();
  function renderLightMatrix(details, counts) {
    const plot = details.querySelector('svg');
    const total = counts.reduce((sum, n) => sum + n, 0);
    const columns = details.clientWidth < 480 ? 48 : 88;
    const key = [columns, ...counts].join('/');
    if (plot.dataset.counts === key) return;
    plot.dataset.counts = key;
    plot.setAttribute('viewBox', '0 0 ' + columns * 8 + ' ' + Math.ceil(total / columns) * 8);
    let offset = 0;
    const paths = [];
    for (const [index, count] of counts.entries()) {
      if (!count) continue;
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      shape.dataset.tone = lightScale[index][0];
      let squares = '';
      for (let i = 0; i < count; ++i, ++offset) {
        const x = (offset % columns) * 8 + 1;
        const y = Math.floor(offset / columns) * 8 + 1;
        squares += 'M' + x + ' ' + y + 'h6v6h-6Z';
      }
      shape.setAttribute('d', squares);
      paths.push(shape);
    }
    plot.replaceChildren(...paths);
  }

  function addCalendarJump(body, name) {
    const grid = body.querySelector('.art100d-calendar');
    const weeks = [...grid.querySelectorAll('.art100d-week')];
    if (!weeks.length) return;
    const bar = document.createElement('div');
    bar.className = 'course-jump';
    const label = document.createElement('strong');
    label.textContent = name;
    const pick = document.createElement('select');
    pick.setAttribute('aria-label', '跳转至课程周');
    pick.add(new Option('选择周次', ''));
    weeks.forEach((week, i) => pick.add(new Option(week.querySelector('h3').textContent, String(i))));
    function go(target) {
      if (!target) return;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      target.scrollIntoView({ block: 'center', behavior: 'instant' });
      pick.value = '';
    }
    pick.onchange = () => { if (pick.value !== '') go(weeks[Number(pick.value)]); };
    const today = grid.querySelector('[aria-current="date"]');
    const jump = document.createElement('button');
    jump.type = 'button';
    jump.textContent = today ? '回到本周' : '回到首周';
    jump.onclick = event => {
      event.stopPropagation();
      go(today?.closest('.art100d-week') || weeks[0]);
    };
    bar.append(label, pick, jump);
    grid.before(bar);
  }

  function drawLightBoard(root, taskBoard) {
    const list = root.querySelector('.student-today-lights');
    if (!list) return;
    let board = list.closest('.art-light-board');
    if (!board) {
      const overview = document.createElement('div');
      overview.className = 'art-overview';
      board = document.createElement('section');
      board.className = 'art-light-board';
      board.innerHTML = `<header><h2>${taskBoard ? '课程任务进度' : '考点消灯'}</h2><span data-pass-total></span></header>
        <div class="art-light-bar" aria-hidden="true">${lightScale.map(([tone]) => `<i data-tone="${tone}"></i>`).join('')}</div>`;
      list.before(overview);
      overview.append(board);
      board.append(list);
      const detail = document.createElement('details');
      detail.className = 'art-light-matrix';
      detail.innerHTML = '<summary>查看灯盘明细</summary><small>' +
        (taskBoard ? '每格代表日历上的一项学科任务。' : '每格代表 1 个考点，按灯色汇总。') + '</small>' +
        '<svg aria-hidden="true" focusable="false"></svg>';
      board.append(detail);
      for (const [tone, label, threshold] of lightScale) {
        const item = list.querySelector(`li[data-tone="${tone}"]`);
        if (item.querySelector('[data-light-filter]')) continue;
        item.querySelector('span').textContent = label;
        const note = document.createElement('small');
        note.textContent = threshold;
        item.append(note);
        list.append(item);
      }
    }
    const counts = lightScale.map(([tone]) => Number(list.querySelector(`[data-light-count="${tone}"]`).textContent));
    const total = counts.reduce((sum, count) => sum + count, 0);
    const known = Number.isFinite(total) && total > 0;
    board.querySelector('[data-pass-total]').textContent = known ? `已过关 ${counts[3]} / ${total}` : '';
    const detail = board.querySelector('.art-light-matrix');
    detail.hidden = !known || !counts.every(n => Number.isSafeInteger(n) && n >= 0);
    const update = () => {
      matrixObservers.get(detail)?.disconnect();
      matrixObservers.delete(detail);
      if (!detail.open || detail.hidden || !detail.isConnected) return;
      renderLightMatrix(detail, counts);
      if (typeof ResizeObserver !== 'function') return;
      const observer = new ResizeObserver(() => {
        if (!detail.isConnected || !detail.open) return observer.disconnect();
        renderLightMatrix(detail, counts);
      });
      matrixObservers.set(detail, observer);
      observer.observe(detail);
    };
    detail.ontoggle = update;
    update();
    board.querySelectorAll('.art-light-bar i').forEach((segment, index) => {
      segment.style.flexGrow = known ? String(counts[index]) : '0';
    });
  }

  function drawToday(view) {
    const root = view.root;
    if (!root?.querySelector('[data-student-today]') || todayViews.get(view.host) !== view) return;
    const { setMetric, toolButton } = components.StudentToday;
    if (view.anonymousCourse) {
      const calendars = [view.recitationCalendar, view.practiceCalendar];
      const counts = Object.fromEntries(['gray','red','yellow','green'].map(color => {
        const values = calendars.map(calendar => calendar?.lights?.[color]);
        return [color, values.every(Number.isFinite) ? values[0] + values[1] : null];
      }));
      // Calendar lights measure subject-days. Keep the legacy trial's point counts on its own page.
      for (const output of root.querySelectorAll('[data-light-count]')) {
        output.textContent = counts[output.dataset.lightCount] ?? '—';
      }
    }
    drawLightBoard(root, view.anonymousCourse);
    const retry = key => components.StudentToday.metricRetry(view, key, () => {
      if (todayViews.get(view.host) === view) return retryFailed(view,key);
    });
    for (const key of ['recitation', 'practice']) {
      if (view[key + 'Locked']) setMetric(root, key, '未开通');
      else if (view[key + 'Error'] || view[key + 'DayError']) retry(key);
      else setMetric(root, key, progress(view[key + 'Calendar'], view[key + 'Day']));
    }
    const reviews = ['recitation', 'practice'].map(key => view[key + 'Locked'] && !view[key + 'Calendar']
      ? 0 : reviewSize(view[key + 'Review']));
    const wrongCount = reviews.every(Number.isFinite) ? reviews[0] + reviews[1] : undefined;
    const reviewUnavailable = view.recitationReviewError || view.practiceReviewError ||
      (!view.recitationCalendar && !view.recitationLocked && view.recitationError) ||
      (!view.practiceCalendar && !view.practiceLocked && view.practiceError);
    if (view.recitationLocked && view.practiceLocked) setMetric(root, 'review', '未开通');
    else if (reviewUnavailable) retry('review');
    else setMetric(root, 'review', wrongCount);
    const updateTools = (step, markup) => {
      const tools = root.querySelector(`[data-today-tools="${step}"]`);
      if (tools.dataset.markup === markup) return;
      tools.dataset.markup = markup;
      tools.innerHTML = markup;
      tools.hidden = !markup;
    };
    updateTools('recitation', toolButton('recitation-calendar', '过关日历', 'calendar-check') +
      (view.coordination&&!view.recitationLocked?toolButton('classics','古诗文过关','book-open'):''));
    const grid=root.querySelector("[data-art-grid]");
    const weekly = !grid && view.practiceCalendar?.current?.week && !(view.practiceCalendar.current.weeklyFinished ?? view.practiceCalendar.current.finished);
    updateTools('practice', toolButton('practice-calendar', '训练日历', 'calendar-days') +
      (view.coordination?toolButton('materials','讲义与作业','book-open'):'')+
      (weekly ? toolButton('weekly', '全科周考', 'trophy') : ''));
    const phase = view.cycle?.phase;
    const secondRound = phase === 'round2' || phase === 'complete';
    const trialProgress = view.hasTrialProgress ? '<a class="student-today-tool" href="/art">3 天体验记录</a>' : '';
    if(grid){
      updateTools('review', (phase ? toolButton('exam',secondRound?'阶段模考':'全脱产摸底卷','shield-check'):'')+trialProgress);
      return;
    }
    updateTools('review', (view.recitationCalendar ? toolButton('recitation-review',
      Number.isFinite(reviews[0]) ? '背诵错卡 ' + reviews[0] : '背诵错卡', 'book-open') : '') +
      (view.practiceCalendar ? toolButton('practice-review',
        Number.isFinite(reviews[1]) ? '基础错题 ' + reviews[1] : '基础错题', 'clipboard-check') : '') +
      (phase ? toolButton('exam', secondRound ? '阶段模考' : '全脱产摸底卷', 'shield-check') : '') + trialProgress);
  }

  // A single self-assessment or study mark only changes this course's queue.
  // Refresh it independently of the calendar and any in-flight lesson request.
  async function retryFailed(view,metric){
    const keys=metric==='review'?['recitation','practice']:[metric];
    for(const key of keys){
      if(todayViews.get(view.host)!==view||view.retrying.has(key))continue;
      view.retrying.add(key);
      try{
        if(view[key+'Error'] && (metric!=='review'||!view[key+'Calendar'])){
          view[key+'Error']='';
          const module=key==='recitation'?components.Art100d:components.Art120d;
          await module.ready(key==='recitation'?view.recitation:view.training,{fresh:true});
        }else if(metric==='review'&&view[key+'ReviewError']){
          view[key+'ReviewError']=false;
          await refreshReview(view,key,true);
        }else if(metric!=='review'&&view[key+'DayError']){
          view[key+'DayError']=false;
          await readDay(view,key,view.warmGeneration[key],true);
        }
      }finally{view.retrying.delete(key);}
    }
    drawToday(view);
  }

  async function refreshReview(view, key, fresh = false) {
    if (todayViews.get(view.host) !== view) return;
    const { prefix, review } = calendarRoutes[key];
    const cache = components.StudentTaskCache;
    const revision = ++view.reviewGeneration[key];
    const current = () => todayViews.get(view.host) === view && revision === view.reviewGeneration[key];
    if (fresh) cache.invalidate(prefix + 'review');
    try {
      const packet = await cache.read(prefix + review,{fresh});
      if (!current()) return;
      view[key + 'Review'] = packet;
      view[key + 'ReviewError'] = false;
    } catch {
      if (!current()) return;
      view[key + 'ReviewError'] = true;
    }
    drawToday(view);
  }

  async function readDay(view,key,generation,fresh=false){
    const current=()=>todayViews.get(view.host)===view&&view.warmGeneration[key]===generation;
    const day=view[key+'Calendar']?.current?.dayIndex;
    if(!day||!current())return;
    const routes=calendarRoutes[key],cache=components.StudentTaskCache;
    try{
      const packet=await cache.read(routes.prefix+routes.day(day),{fresh});
      if(!current())return;
      view[key+'Day']=packet;
      view[key+'DayError']=false;
      const groups=packet.subjects||packet.groups||[];
      const group=key==='recitation'?groups[0]:groups.find(g=>g.items?.length&&g.progress?.light==='pending')||groups.find(g=>g.items?.length);
      cache.warmImages(...(group?.items?.slice(0,3)||[]));
    }catch(error){
      if(!current())return;
      view[key+'DayError']=true;
      if([402,403].includes(error.status))view[key+'Locked']=true;
    }
    drawToday(view);
  }

  function warmCourse(view, key, calendar) {
    if (!calendar) return;
    const cache = components.StudentTaskCache;
    view[key + 'Day'] = view[key + 'Review'] = undefined;
    view[key + 'DayError'] = view[key + 'ReviewError'] = false;
    const generation = ++view.warmGeneration[key];
    const reviewGeneration = ++view.reviewGeneration[key];
    const current = () => todayViews.get(view.host) === view && view.warmGeneration[key] === generation;
    cache.idle(()=>{
      if(!current())return;
      const enqueue=cache.background||((run)=>run());
      void enqueue(()=>readDay(view,key,generation));
      // The consolidated review card already loads /art-learning/summary.
      if(!view.root?.querySelector('[data-art-grid]'))void enqueue(()=>{
        if(current()&&reviewGeneration===view.reviewGeneration[key])return refreshReview(view,key);
      });
      if(key==='practice'&&calendar.current?.week&&!(calendar.current.weeklyFinished??calendar.current.finished)){
        void enqueue(()=>current()?components.ArtGaokaoWeekly?.readStatus(calendar.current.week).catch(()=>{}):undefined);
      }
    });
  }

  function openCourse(view, kind, action, opener) {
    const [component, host] = kind === 'recitation' ? [components.Art100d, view.recitation] : [components.Art120d, view.training];
    if (component?.open(host, action, opener)) return;
    const ui = mock.dialog(action==='review'?'错题复盘':kind === 'recitation' ? '背诵过关' : '基础训练', opener);
    if (!ui) return;
    const waiting = () => { ui.body.innerHTML = '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>'; };
    async function retry() {
      waiting();
      await component?.ready(host);
      if (!ui.element.open || todayViews.get(view.host) !== view) return;
      if (component?.open(host, action, opener)) {
        ui.element.close();
        return;
      }
      const locked=view[kind+'Locked'];
      ui.body.innerHTML = button('重试', 'retry')+(locked?'<a class="v2-btn" href="/art">免费体验</a><a class="v2-btn" href="/student?redeem=1">开通课程</a>':'');
      ui.status(locked?'当前账号未开通此科，可免费体验或使用激活码。':'任务暂时无法读取。', true);
      ui.body.querySelector('button').onclick = () => void retry();
    }
    void retry();
  }

  function openToday(view, action, opener) {
    switch (action) {
      case 'classics': if(view.coordination)return window.ArtClassics?.open(opener);return;
      case 'materials': {
        if(!view.coordination)return;
        const dialog=mock.dialog('老师的讲义与作业',opener);
        if(dialog) window.ArtTeacherMaterials?.mountStudent(dialog.body);
        return;
      }
      case 'recitation-calendar': return openCourse(view, 'recitation', 'calendar', opener);
      case 'practice-calendar': return openCourse(view, 'practice', 'calendar', opener);
      case 'recitation': return openCourse(view, 'recitation', 'test', opener);
      case 'read': return openCourse(view, 'recitation', 'recite', opener);
      case 'practice': return openCourse(view, 'practice', 'day', opener);
      case 'study': return openCourse(view, 'practice', 'learn', opener);
      case 'recitation-review': return openCourse(view, 'recitation', 'review', opener);
      case 'review': {
        const cards = view.recitationLocked ? 0 : reviewSize(view.recitationReview);
        const questions = view.practiceLocked ? 0 : reviewSize(view.practiceReview);
        // While counts load, let the student choose a source instead of
        // interpreting an unknown recitation count as an empty queue.
        if (cards !== 0 && questions !== 0) {
          const chooser = mock.dialog('选择复盘任务', opener);
          if (!chooser) return;
          chooser.body.innerHTML = button(Number.isFinite(cards) ? '背诵错卡 ' + cards : '背诵错卡', 'recitation') +
            button(Number.isFinite(questions) ? '基础错题 ' + questions : '基础错题', 'practice');
          chooser.body.onclick = event => {
            const kind = event.target.closest('[data-cycle-action]')?.dataset.cycleAction;
            if (!['practice','recitation'].includes(kind)) return;
            chooser.element.close();
            openCourse(view, kind, 'review', opener);
          };
          return;
        }
        if (cards !== 0 || view.practiceLocked) {
          return openCourse(view, 'recitation', 'review', opener);
        }
        return openCourse(view, 'practice', 'review', opener);
      }
      case 'practice-review': return openCourse(view, 'practice', 'review', opener);
      case 'art-weekly': return components.ArtWeekly.open(opener);
      case 'weekly': {
        const week = view.practiceCalendar?.current?.week;
        if (components.ArtGaokaoWeekly && week) return components.ArtGaokaoWeekly.open(opener, week, undefined, { prefetched: true });
        return components.ArtWeekly?.open(opener);
      }
      case 'exam':
        if (view.cycle?.phase === 'round2') return mock.openStudent(opener, 'stage');
        if (view.cycle?.phase === 'complete') return mock.openStudent(opener, 'stage', 'history');
        return mock.openStudent(opener, 'placement');
    }
  }

  function mountToday(host, state, account) {
    const allowed = mock.artStudent(state, account);
    const cache = components.StudentTaskCache;
    cache.sync(account);
    if (!host) return null;
    host.hidden = true;
    const recitation = host.querySelector('#v2Art100dRoot');
    const training = host.querySelector('#v2Art120dRoot');
    const owner = allowed ? account.studentId : '';
    const date = dateShanghai();
    const previous = todayViews.get(host);
    if (previous?.owner === owner && previous.date === date) return previous.public;
    if (previous || !allowed) {
      todayViews.delete(host);
      components.Art100d?.mount(recitation, state, null);
      components.Art120d?.mount(training, state, null);
    }
    components.ArtQuiz?.syncOwner(owner);
    components.ArtWeekly?.syncOwner(owner);
    if (!allowed) return null;
    if (account.membershipStatus==='free' && !account.anonymousCourse && !account.subscriptions?.some(s=>s.allowedBand==='art')) {
      return {
        freeArt:true,
        draw(root) {
          for (const key of ['recitation','practice','review']) components.StudentToday.setMetric?.(root,key,'免费体验');
        },
        open(action) {
          location.assign('/art?activity='+encodeURIComponent(action));
        },
        refresh(){}
      };
    }
    const view = { host, owner, date, recitation, training, retrying:new Set(), anonymousCourse: account.anonymousCourse,
      resumePending:new Set(['recitation', 'practice']), warmGeneration: { recitation: 0, practice: 0 },
      reviewGeneration: { recitation: 0, practice: 0 } };
    view.public = {
      draw(root) {
        view.root = root;
        drawToday(view);
        const task = new URLSearchParams(location.search).get('task');
        if (task === 'art-weekly' && !view.openedFromLink && !view.resumePending.size) {
          const opener = root.querySelector('[data-today-tool="art-weekly"]');
          if (!opener) return;
          view.openedFromLink = true;
          if (!document.querySelector('dialog[open]')) openToday(view, task, opener);
          return;
        }
        const target = task === 'art-100d' ? 'recitation' : task === 'art-120d' ? 'practice' : '';
        if (target && !view.openedFromLink && !view.resumePending.size && view[target + 'Calendar']) {
          view.openedFromLink = true;
          if (document.querySelector('dialog[open]')) return;
          const opener = root.querySelector(target === 'recitation' ? '[data-today-step="read"]' : '[data-today-step="practice"]');
          const day = view[target + 'Calendar'].current;
          const action = day?.rest ? 'review' : !day?.dayIndex ? 'calendar' : target === 'recitation' ? 'recite' : 'day';
          openCourse(view, target, action, opener);
        }
      },
      open: (action, opener) => openToday(view, action, opener),
      refresh() {
        for (const key of ['recitation', 'practice']) {
          view.warmGeneration[key]++;
          view.reviewGeneration[key]++;
          view[key + 'Calendar'] = view[key + 'Day'] = view[key + 'Review'] = undefined;
          view[key + 'Error'] = view[key + 'DayError'] = view[key + 'ReviewError'] = view[key + 'Locked'] = false;
        }
        drawToday(view);
        cache.invalidate(calendarRoutes.recitation.prefix);
        cache.invalidate(calendarRoutes.practice.prefix);
        void components.Art100d?.ready(recitation, { fresh: true });
        void components.Art120d?.ready(training, { fresh: true });
      }
    };
    todayViews.set(host, view);
    for (const [key, component, target] of [['recitation', components.Art100d, recitation], ['practice', components.Art120d, training]]) {
      component?.mount(target, state, account, {
        compact: true,
        onReviewChange: () => {
          components.ArtLearning?.refresh('review');
          if(!view.root?.querySelector('[data-art-grid]'))void refreshReview(view,key,true);
        },
        getOpener: () => view.root?.querySelector(`[data-today-step="${key}"]`),
        onResumeChecked() {
          if (todayViews.get(host) !== view) return;
          view.resumePending.delete(key);
          if (view.root) view.public.draw(view.root);
        },
        onCalendar(calendar, error, status) {
          if (todayViews.get(host) !== view) return;
          view[key + 'Error'] = error;
          view[key + 'Locked'] = [402,403].includes(status);
          if (calendar && view[key + 'Calendar'] !== calendar) {
            view[key + 'Calendar'] = calendar;
            warmCourse(view, key, calendar);
          }
          if (view.root) view.public.draw(view.root);
        }
      });
    }
    void mock.api().requestJson('/api/v1/art-study-cycle/status', { upgradeOnLocked: false }).then(data => {
      if (todayViews.get(host) !== view) return;
      view.cycle = data.cycle;
      view.coordination = data.artCoordination===true && !view.anonymousCourse;
      view.hasTrialProgress = data.hasTrialProgress === true;
      drawToday(view);
    }).catch(() => {});
    return view.public;
  }

  function statusText(cycle) {
    if (cycle.phase === 'upcoming') return `一轮 ${cycle.startDate} 开始`;
    if (cycle.phase === 'complete') return '两轮学习周期已结束';
    const phase = cycle.phase === 'round2' ? '二轮套卷冲刺' : '一轮跟学';
    return `第 ${cycle.week} 教学周 · ${cycle.rest ? '周一错题复盘' : `Day ${cycle.dayIndex}`} · ${phase}`;
  }

  function render(view) {
    if (views.get(view.host) !== view) return;
    const target = view.host.querySelector('[data-cycle-review]');
    const { data } = view;
    const second = data?.phase === 'round2';
    const completed = data?.phase === 'complete';
    view.host.dataset.cyclePhase = data?.phase || '';
    const phase = data ? statusText(data) : view.error || '正在读取学习周期…';
    const notice = second || completed ? '' : '全脱产摸底卷用于入学定级，按科计时作答。二轮真题考场将在 Day 121 解锁。';
    const openMock = second ? button('进入《21–25金考卷》真题考场', 'mock', true) :
      completed ? button('查看真题模考战报', 'history', true) : data ? button('开始全脱产摸底卷', 'placement') : '';
    const focus = target.contains(document.activeElement) ? document.activeElement.dataset.cycleAction : '';
    target.innerHTML = `<section class="art100d-card art-cycle-review" aria-labelledby="art-cycle-review-title">
      <div><h2 id="art-cycle-review-title">③ 错题反刍与二轮真题考场</h2><p role="status">${mock.esc(phase)}</p>
      ${notice ? `<p>${mock.esc(notice)}</p>` : ''}</div>
      <div class="art100d-actions">
        ${button('背诵错卡复盘', 'recite-review')}${button('基础错题复盘', 'training-review')}
        ${components.ArtGaokaoWeekly && data && data.phase !== 'upcoming' ? button('全科周考错题', 'gaokao-wrong') : ''}
        ${openMock}${second || completed ? button('真题错题本', 'wrong-book') : ''}
        ${view.error ? button('重新读取周期', 'retry') : ''}
      </div></section>`;
    if (focus) target.querySelector(`[data-cycle-action="${focus}"]`)?.focus({ preventScroll: true });
  }

  async function load(view) {
    if (view.loading) return;
    view.loading = true;
    view.error = '';
    render(view);
    try {
      const result = await mock.api().requestJson('/api/v1/art-study-cycle/status', { upgradeOnLocked: false });
      if (!result.cycle?.phase) throw new Error('学习周期暂无法读取。');
      view.data = result.cycle;
    } catch (error) {
      view.error = error.message || '学习周期暂无法读取。';
    } finally {
      view.loading = false;
      render(view);
    }
  }

  function mount(host, state, account, visible = true) {
    if (!host) return;
    const eligible = mock.artStudent(state, account);
    const owner = eligible ? account.studentId : '';
    const prior = views.get(host);
    const recitation = host.querySelector('#v2Art100dRoot');
    const training = host.querySelector('#v2Art120dRoot');
    const review = host.querySelector('[data-cycle-review]');
    host.hidden = !eligible || !visible;
    components.ArtQuiz?.syncOwner(owner);
    components.ArtWeekly?.syncOwner(owner);
    components.Art100d?.mount(recitation, state, eligible && (visible || prior?.owner === owner) ? account : null);
    components.Art120d?.mount(training, state, eligible && (visible || prior?.owner === owner) ? account : null);
    if (!eligible) {
      views.delete(host);
      if (prior) {
        review.replaceChildren();
        delete host.dataset.cyclePhase;
      }
      return;
    }
    if (!visible) return;
    if (prior?.owner === owner) {
      if (prior.data?.today && prior.data.today !== dateShanghai()) void load(prior);
      return;
    }
    const view = { host, owner, data: null };
    views.set(host, view);
    review.onclick = event => {
      const opener = event.target.closest('[data-cycle-action]');
      const action = opener?.dataset.cycleAction;
      if (views.get(host) !== view || !action) return;
      if (action === 'retry') void load(view);
      else if (action === 'recite-review' || action === 'training-review') {
        const opened = action === 'recite-review' ? components.Art100d?.openReview(recitation, opener) :
          components.Art120d?.openReview(training, opener);
        if (!opened) window.MingshiV2App?.toast?.('正在读取任务排期，请稍后重试。', 'warn');
      } else if (action === 'placement') mock.openStudent(opener, 'placement');
      else if (action === 'mock') mock.openStudent(opener, 'stage');
      else if (action === 'history') mock.openStudent(opener, 'stage', 'history');
      else if (action === 'wrong-book') mock.openStudent(opener, 'stage', 'wrong');
      else if (action === 'gaokao-wrong') components.ArtGaokaoWeekly?.showWrongBook(opener);
    };
    void load(view);
  }

  components.ArtStudyCycle = { mount, mountToday, addCalendarJump, eligible: mock.artStudent };
})();

