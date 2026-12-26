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
        if(ui.focusSubject&&!ui.focusRef){
          const lane=ui.study.queues.find(q=>q.key===ui.focusSubject);
          if(lane){ui.study.active=lane;lane.position=firstUnlearned(lane);}
          ui.focusSubject=null;
        }
        if(ui.focusRef){
          const i=ui.study.all.cards.findIndex(c=>c.item.id===ui.focusRef);
          if(i>=0){ui.study.active=ui.study.all;ui.study.all.position=i;}
          ui.focusRef=null;
        }
      }
      ui.pending = false;
      if((stage==='test'||!ui.view.compact)&&ui.focusSubject){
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
      if(group.personal?.custom){
        const rank=new Map(group.personal.assignedIds.map((id,i)=>[id,i]));
        cards.sort((a,b)=>(rank.get(a.item.id)??Infinity)-(rank.get(b.item.id)??Infinity));
      }
      return { key: group.key, label: group.label, cards };
    });
    const all = { key: 'all', label: '全部', cards: bySubject.flatMap(subject => subject.cards) };
    const personal = all.cards.filter(({group,item})=>group.personal?.custom&&group.personal.assignedIds.includes(item.id));
    all.position = firstUnlearned(all);
    const focus = {key:'personal',label:'个人优先',cards:personal,position:0};
    focus.position=firstUnlearned(focus);
    return { all, queues: [all, ...(personal.length?[focus]:[]), ...bySubject],
      active:personal.some(c=>!c.learned)?focus:all, back:false,navigation:0 };
  }

  const firstUnlearned = queue => Math.max(0, queue.cards.findIndex(card => !card.learned));
  const learnedCount = queue => queue.cards.filter(card => card.learned).length;
  const currentCard = ui => ui.study?.active.cards[ui.study.active.position];

  function feedNote(group,cards){
    const f=group?.personal;
    if(!f)return '';
    if(!f.custom)return '<div class="art100d-meta" data-feed="uniform">暂沿用统一题包，待补齐个人靶点数据</div>';
    const done=new Set(f.submittedIds);
    for(const card of cards||[])if(card.learned)done.add(card.item.id);
    const n=cards?f.assignedIds.filter(id=>done.has(id)).length:f.completed;
    return '<div class="art100d-meta" data-feed="custom">目标 '+f.goal+' 分 · 个人优先 '+n+'/'+f.assignedIds.length+
      ' 张 · 闭卷保留整组'+
      (f.review?button('复测 Day '+f.review.day+' 第 '+f.review.seq+' 张','data-feed-review'):'')+(f.prior?button('Day '+f.prior.day+' · '+f.prior.reason+' 第 '+f.prior.seq+' 张','data-feed-prior'):'')+'</div>';
  }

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
    return feedNote(group,queues.find(q=>q.key===group.key).cards)+`<div class="art100d-study-total"><span>今日已学 <strong>${done} / ${total}</strong> 张</span><span>还剩 ${total - done} 张</span></div>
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
    const pieceTitle=item=>{
      if(ui.study?.back)return item.title;
      const seq=group.items?.find(card=>card.id===item.itemId)?.sequence;
      return seq?'第 '+seq+' 张卡':'知识卡';
    };
    const priority=queue ? `<div class="art100d-meta">
      ${queue.selected.map(item=>`<div>${escape(item.reason)} · 第 ${escape(item.dayIndex)} 天 · ${escape(pieceTitle(item))} 第 ${escape(item.segment)} 段</div>`).join('')}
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
    // Imported chapter names sometimes include the full definition.
    const heading = item.frontContent?.trim().match(/^【([^】]{1,54})】/)?.[1];
    const tags = [...new Set([back ? item.chapter : heading, item.volume].filter(Boolean))];
    const front = item.frontContent ? { ...item, content: item.frontContent, images: item.frontImages, highlights: [] } : null;
    const content = back ? contentMarkup(item, 'recite') : front ? contentMarkup(front, 'test') : escape(group.label);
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
    if (!failure) {
      card.learned = true;
      if(ui.view.compact)cache()?.invalidate(path+'/day?');
    }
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
        ${day?feedNote(group)+loadOptions(ui,group):''}<p class="art100d-meta">${guide}</p><div class="art100d-actions">${controls}</div>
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
    if(target.hasAttribute('data-feed-review')){
      ui.reviewSubject=(ui.study?currentCard(ui)?.group:activeGroup(ui))?.key;
      return void loadPanel(ui,'review');
    }
    if(target.hasAttribute('data-feed-prior')){
      const group=ui.study?currentCard(ui)?.group:activeGroup(ui);
      const task=group?.personal?.prior;
      if(task){ui.focusRef=task.id;ui.focusSubject=group.key;return void loadPanel(ui,'day','recite',task.day);}
      return;
    }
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
