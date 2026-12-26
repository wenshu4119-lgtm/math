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
    const note=ui.dialog.querySelector('[data-feed-count]');
    if(note&&group?.personal?.custom){
      const done=new Set([...ui.studyMarks.ids,...group.personal.submittedIds]);
      note.textContent=group.personal.assignedIds.filter(id=>done.has(id)).length;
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
      <h3>第 ${esc(item.sequence ?? index + 1)} 题${group.personal?.custom&&group.personal.assignedIds.includes(item.id)?' · 个人优先':''}</h3>${questionContent(item, index)}
      ${extra?'<label>预习试做（不计分）<textarea rows="2" placeholder="先写下思路，再核对答案"></textarea></label><details><summary>核对答案与详解</summary>':''}
      ${reference ? `<section class="art120d-study-reference"><h4>标准答案</h4>${reference}</section>` : ''}
      ${detailPanel(item, { dayIndex: ui.day, subjectKey: group.key, learn: true })}
      ${extra?'</details>':''}
      <div class="art120d-study-mark art100d-actions">${button(studied ? '已看懂' : '标记已看懂',
        `data-study-mark="${esc(item.id)}" aria-label="标记已看懂" aria-pressed="${studied}"`)}
        ${ui.data.canGrade ? reviewTools().markButton(ui, group, item) : ''}</div></li>`;
  }

  function feedNote(group){
    const f=group?.personal;
    if(!f)return '';
    if(!f.custom)return '<p class="art100d-meta" data-feed="uniform">暂沿用统一题包，待补齐个人靶点数据</p>';
    return '<div class="art100d-meta" data-feed="custom">目标 '+f.goal+' 分 · 个人优先 <span data-feed-count>'+f.completed+'</span>/'+f.assignedIds.length+
      ' 题 · 闭卷保留整组'+
      (f.review?button('复测 Day '+f.review.day+' 第 '+f.review.seq+' 题','data-feed-review'):'')+(f.prior?button('Day '+f.prior.day+' · '+f.prior.reason+' 第 '+f.prior.seq+' 题','data-feed-prior'):'')+'</div>';
  }

  function studyPanel(ui, body) {
    const group = activeGroup(ui);
    const subjects = (ui.studyGroups || []).map(entry =>
      button(esc(entry.label), `data-group="${esc(entry.key)}" aria-pressed="${entry.key === ui.groupKey}"`)).join('');
    const focusedSubject = body.contains(document.activeElement) && document.activeElement.dataset.group;
    const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取逐题详解"><span></span><span></span></div>';
    const marks = group ? readStudyMarks(ui, group) : null;
    const order=new Map((group?.personal?.custom?group.personal.assignedIds:[]).map((id,i)=>[id,i]));
    const studyRows=[...(group?.items||[])].sort((a,b)=>(order.get(a.id)??Infinity)-(order.get(b.id)??Infinity));
    const panel = group?.items.length ? `${feedNote(group)}<div data-study-micro-guide>${microGuideMarkup(group)}</div><ol class="art120d-study-questions">
      ${studyRows.map((item, i) => studyQuestion(ui, group, item, i, marks.has(item.id))).join('')}</ol>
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
    if((ui.feedRef||ui.opener?.dataset?.fiveRef)&&!ui.scrolledToRef){
      const row=[...body.querySelectorAll('[data-study-ref]')].find(x=>x.dataset.studyRef===(ui.feedRef||ui.opener.dataset.fiveRef));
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
      ${review?'':feedNote(group)}${note ? `<p class="art100d-meta">${esc(note)}</p>` : ''}${controls}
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
    if(control.hasAttribute('data-feed-review')){
      ui.reviewSubject=activeGroup(ui)?.key;
      return loadPane(ui,'review');
    }
    if(control.hasAttribute('data-feed-prior')){
      const group=activeGroup(ui),task=group?.personal?.prior;
      if(task){
        discardLearning(ui);ui.groupKey=group.key;ui.feedRef=task.id;ui.scrolledToRef=false;
        return loadPane(ui,'learn',task.day,{keepGroup:true});
      }
      return;
    }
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
        const receipt=await request('study-mark', { dayIndex: ui.day, subjectKey: group.key, itemId: questionId, learned: understood });
        if(receipt?.itemId!==questionId||receipt.learned!==understood)throw Error('学习进度未确认，请重试。');
        if (!ui.dialog.open || ui.studyMarks?.key !== key) return;
        if(ui.view.compact)cache()?.invalidate(path+'day?');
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
