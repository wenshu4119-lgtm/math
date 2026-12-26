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
