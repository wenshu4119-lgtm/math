(() => {
  'use strict';

  const store = () => window.MingshiV2Store;
  const api = () => window.MingshiV2Api;
  const esc = value => api().escapeHtml(value);
  const sprintPath = '/api/v1/art-sprint';
  const sceneHandoutPath = '/api/v1/combat/scene-handout';
  const planCache = new Map();
  const views = new Map();
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  const handoutTitle = '九维母题讲义';
  const lights = { red: '红灯', yellow: '待巩固', gray: '待学', green: '已过关' };
  let nextPreview = 0;

  function button(label, action, { primary, disabled } = {}) {
    return `<button type="button" class="v2-btn ${primary ? 'v2-btn-primary' : ''}" data-plan-action="${action}" ${disabled ? 'disabled' : ''}>${esc(label)}</button>`;
  }

  function bind(root, action, handler) {
    root.querySelector(`[data-plan-action="${action}"]`)?.addEventListener('click', handler);
  }

  function notify(message, type = 'warn') {
    window.MingshiV2App?.toast?.(message, type);
  }

  function currentScope(state, scene) {
    return [state.studentId, state.stage, state.sceneCategory || scene, Boolean(state.scenePreview)].join(':');
  }

  function viewFor(state, scene) {
    const key = currentScope(state, scene);
    if (!views.has(key)) views.set(key, { rows: [], week: null, dayId: '', period: 'today', subjectKey: '', error: '' });
    return views.get(key);
  }

  function sprintResult(result) {
    if (!result?.profile || result.profile.isDemo || result.profile.studyMode !== 'full_time') return null;
    const dailyTasks = result.tasks || [];
    return { ...result, dailyTasks };
  }

  function invalidateSprintPlan(studentId) {
    planCache.delete(studentId);
  }

  async function loadSprintPlan(state, { refresh = false } = {}) {
    if (!state.studentId || state.scenePreview) return null;
    const key = state.studentId;
    const current = planCache.get(key);
    if (current?.promise) return current.promise;
    if (current && !refresh && 'result' in current) return current.result;
    const entry = current && 'result' in current ? { result: current.result } : {};
    entry.promise = api().requestJson(`${sprintPath}/profile?studentId=${encodeURIComponent(key)}`, { timeoutMs: 22000 })
      .then(result => {
        if (result?.profile?.studentId && result.profile.studentId !== key) return null;
        entry.result = sprintResult(result);
        return entry.result;
      })
      .finally(() => { delete entry.promise; });
    planCache.set(key, entry);
    return entry.promise;
  }

  async function loadSprintDay(taskId) {
    return api().requestJson(`${sprintPath}/task-detail?taskId=${encodeURIComponent(taskId)}`, { timeoutMs: 20000 });
  }

  function section(title, content, className = '') {
    return `<section class="v2-card plan-card ${className}"><h2>${esc(title)}</h2>${content}</section>`;
  }

  function fullTimeDayOverview(root, state) {
    const junior = state.sceneCategory === 'zhongkao_full';
    const rows = [
      ['08:30–12:00', '早段 · 210 分钟', '15 分钟昨日错题重做与挖空默写，随后练习基础得分点。'],
      ['13:30–17:00', '午段 · 210 分钟', '按今日定量任务攻克薄弱考点，可预览讲义或到题库练习。'],
      ['18:00–21:30', '晚段 · 210 分钟', '完成剩余任务、课后变灯验收和错题复盘。']
    ];
    root.innerHTML = section(`${junior ? '中考' : ''}学习日时间轴`, `
      <p class="plan-hint">每日净学习 630 分钟（10.5 小时） · 周一休整</p>
      <ol class="plan-timeline" data-full-time-blocks>${rows.map(([time, title, detail]) =>
        `<li><time>${time}</time><div><strong>${title}</strong><p>${detail}</p></div></li>`).join('')}</ol>
      <div class="plan-actions">${button('早读反刍核验', 'rumination')}${button('查看今日练习', 'daily')}
        ${junior ? button('设置中考总分计划', 'lights') : ''}</div>`);
    bind(root, 'rumination', () => window.MingshiV2Modules.ModuleSceneStudy.openYesterday(state));
    bind(root, 'daily', () => store().setActiveModule('daily'));
    bind(root, 'lights', () => store().setActiveModule('lights'));
  }

  function dateLabel(date) {
    const day = new Date(`${date}T00:00:00Z`).getUTCDay();
    return `${date} ${weekdays[day] || ''}`;
  }

  function taskName(task) {
    if (task.taskKind === 'rest_day') return '休整';
    if (task.taskKind === 'mock_day') return '阶段模考';
    if (task.taskKind === 'remedy') return '红灯补救';
    return '靶向学习';
  }

  function taskSubjects(state, task) {
    return (task.subjectKeys || []).map(subject => store().getSubjectShortLabel(state.stage, subject)).join(' · ');
  }

  function timeline(state, task, frozen) {
    const schedule = task.dailySchedule || [];
    const canRead = task.taskKind !== 'rest_day' && !frozen;
    const frozenNotice = frozen ? '<p class="plan-hint">完成今日反刍核验后可阅读与下载当日讲义。</p>' : '';
    return section(`${dateLabel(task.taskDate)} · ${taskName(task)}`, `
      <div class="plan-actions"><strong>${task.timeSummary?.totalNetMinutes ? `净学习 ${task.timeSummary.totalNetMinutes / 60} 小时` : ''}</strong>
        ${canRead ? button('预览当日九维讲义', 'day-handout', { primary: true }) : ''}
        ${canRead ? button('查看当日练习', 'day-study') : ''}
        ${frozen ? button('完成今日反刍核验', 'rumination') : ''}
      </div>
      ${frozenNotice}
      ${schedule.length ? `<ol class="plan-timeline">${schedule.map((slot, index) => `
        <li><time>${esc(slot.time)}</time><div><strong>${esc(slot.title || slot.subjectLabel || '学习任务')}</strong>
          ${slot.detail ? `<p>${esc(slot.detail)}</p>` : ''}</div>
          ${canRead && slot.type !== 'rest' && slot.type !== 'break' && slot.type !== 'meal' && slot.slotId
            ? `<button type="button" class="v2-btn v2-btn-sm" data-plan-slot="${index}">预览讲义</button>` : ''}
        </li>`).join('')}</ol>` : ''}
      ${canRead && Array.isArray(task.plannedNodes) && task.plannedNodes.length ? `
        <details class="plan-topics"><summary>当日考点</summary>
          ${task.plannedNodes.map((node, index) => `<button type="button" class="v2-btn v2-btn-sm" data-plan-day-node="${index}">${esc(node.title || node.nodeTitle || node.nodeId || node)}</button>`).join('')}
        </details>` : ''}`);
  }

  function findAdjustmentTask(tasks, today, warnings) {
    const waiting = tasks.filter(task => !task.redLightChoice || task.redLightChoice === 'none');
    const graded = waiting.filter(task => task.redLightTriggered).at(-1);
    if (graded) return { task: graded, trigger: 'grade' };
    if (!warnings?.length) return null;
    const scheduled = waiting.filter(task =>
      task.taskDate && task.taskDate <= today && ['study', 'remedy'].includes(task.taskKind)).at(-1);
    return scheduled ? { task: scheduled, trigger: 'progress' } : null;
  }

  function sprintSchedule(state, view, plan) {
    const { profile, dailyTasks } = plan;
    const today = store().todayShanghaiIso();
    const active = dailyTasks.find(task => task.taskId === view.dayId)
      || dailyTasks.find(task => task.taskDate === today)
      || dailyTasks.find(task => task.taskKind === 'study')
      || dailyTasks[0];
    if (!active) return section('全脱产冲刺计划', '<p>计划暂无可显示的任务。</p>');
    view.dayId = active.taskId;
    const lastWeek = Math.max(0, Math.ceil(dailyTasks.length / 7) - 1);
    if (view.week === null) view.week = Math.floor(dailyTasks.indexOf(active) / 7);
    const week = Math.min(lastWeek, Math.max(0, view.week));
    const weekRows = dailyTasks.slice(week * 7, week * 7 + 7);
    const adjustment = findAdjustmentTask(dailyTasks, today, view.warnings);
    const alert = adjustment?.trigger === 'grade' ? adjustment.task : null;
    const student = window.MingshiV2App?.getSession?.()?.role === 'student';
    const adjustmentControls = `<div class="plan-actions">${button('顺延排期，保留目标', 'extend', { disabled: view.saving })}
      ${student ? button('查看降目标确认流程', 'family-review') : button('保留排期，下调目标', 'lower', { disabled: view.saving })}</div>`;
    const frozen = active.taskDate === today && store().isRuminationRequiredNow?.();
    const status = view.error ? `<p class="plan-status" role="status">${esc(view.error)}</p>` : '';
    return section('全脱产冲刺排期', `
      <div class="plan-overview">
        <div><span>排期</span><strong>${esc(profile.startDate)} 至 ${esc(profile.endDate)}</strong></div>
        <div><span>总分</span><strong>${store().toWholeScore(profile.baselineTotalScore) ?? '—'} → ${store().toWholeScore(profile.currentTargetScore) ?? '—'} 分</strong></div>
        <div><span>面授</span><strong>${profile.offlineLessonTotal} 节 · 每节 2 小时</strong></div>
      </div>
      ${status}
      <div class="plan-week-nav">
        <label>周次
          <select class="v2-select" data-plan-week>
            ${Array.from({ length: lastWeek + 1 }, (_, weekIndex) =>
              `<option value="${weekIndex}" ${weekIndex === week ? 'selected' : ''}>第 ${weekIndex + 1} 周 · ${esc(dailyTasks[weekIndex * 7].taskDate)}</option>`).join('')}
          </select>
        </label>
        <div class="plan-actions">${button('上一周', 'previous-week', { disabled: week === 0 })}
          ${button('下一周', 'next-week', { disabled: week === lastWeek })}
          ${button('刷新排期', 'refresh')}${button('我的下载', 'downloads')}</div>
      </div>
      <ul class="plan-days">${weekRows.map(task => `
        <li><button type="button" aria-pressed="${task.taskId === active.taskId}" data-plan-day="${esc(task.taskId)}">
          <span><time>${esc(dateLabel(task.taskDate))}</time><strong>${esc(taskName(task))}</strong></span>
          <span>${esc(taskSubjects(state, task))}</span>
          <span>${task.offlineLessons?.length ? `面授 ${task.offlineLessons.length} 节 · ${esc(task.offlineLessons.map(lesson => lesson.subjectLabel || lesson.subjectKey).join('、'))}` : ''}</span>
        </button></li>`).join('')}</ul>`) +
      (alert ? section('任务补救提醒', `
        <p><strong>${esc(dateLabel(alert.taskDate))} ${esc(taskSubjects(state, alert))}</strong> ${esc(alert.redLightReason)}</p>
        <p class="plan-hint">核心母题出错也会安排补救，任务灯色仍按实测正确率计算。</p>
        ${adjustmentControls}`, 'plan-alert') : '') +
      (!alert && view.warnings?.length ? section('任务进度提醒', `
        <ul class="plan-progress-warnings">${view.warnings.map(warning => `<li>${esc(warning.message)}</li>`).join('')}</ul>
        ${adjustment ? '<p class="plan-hint">按进度预警顺延时整周平移排期，保留周一休整。</p>' : ''}
        ${adjustment ? adjustmentControls : '<p class="plan-hint">当前没有可调整的已到期课次。相关学习日到达后，可在这里调整排期或目标。</p>'}`, 'plan-alert') : '') +
      timeline(state, active, frozen);
  }

  function updateFullTime(root, state, view, plan) {
    if (!root.isConnected) return;
    const redraw = () => updateFullTime(root, state, view, plan);
    const renderedWarnings = Boolean(view.warnings?.length);
    root.innerHTML = plan ? sprintSchedule(state, view, plan) : section('已保存的全天排期',
      '<p>暂无已保存的全天排期。可在步骤①测算并生成新的课次和每日任务。</p>');
    bind(root, 'lights', () => store().setActiveModule('lights'));
    bind(root, 'downloads', () => window.MingshiDownloads?.openModal?.());
    bind(root, 'rumination', () => window.MingshiV2Components.RuminationGate?.checkAndPromptIfNeeded());
    bind(root, 'family-review', () => window.MingshiV2App?.navigateModule('battle-report'));
    if (!plan) return;
    const { profile, dailyTasks } = plan;
    const current = dailyTasks.find(task => task.taskId === view.dayId);
    const warningKey = `${profile.profileId}:${profile.updatedAt || ''}:${store().todayShanghaiIso()}`;
    if (view.warningProfile !== warningKey) {
      view.warningProfile = warningKey;
      view.warnings = [];
      view.loadingWarnings = api().requestJson(`${sprintPath}/overall-progress?profileId=${encodeURIComponent(profile.profileId)}`, { timeoutMs: 16000 })
        .then(result => {
          const progress = result?.progress;
          if (view.warningProfile === warningKey && progress?.profileId === profile.profileId && !progress.isBenchmarkDemo) {
            view.warnings = progress.warningSummary?.warnings || [];
          }
        }).catch(() => {}).finally(() => {
          if (view.warningProfile === warningKey) view.loadingWarnings = null;
        });
    }
    view.loadingWarnings?.then(() => { if (renderedWarnings || view.warnings?.length) redraw(); });
    const nextWeek = week => {
      view.week = week;
      if (dailyTasks[week * 7]) view.dayId = dailyTasks[week * 7].taskId;
      redraw();
    };
    bind(root, 'previous-week', () => nextWeek(view.week - 1));
    bind(root, 'next-week', () => nextWeek(view.week + 1));
    root.querySelector('[data-plan-week]')?.addEventListener('change', event => nextWeek(Number(event.target.value)));
    root.querySelectorAll('[data-plan-day]').forEach(day => day.addEventListener('click', () => {
      view.dayId = day.dataset.planDay;
      redraw();
    }));
    bind(root, 'refresh', async event => {
      event.currentTarget.disabled = true;
      try {
        plan = await loadSprintPlan(state, { refresh: true });
        view.warningProfile = '';
        view.error = '';
      } catch (error) {
        view.error = error.message || '刷新排期失败。';
      }
      redraw();
    });
    const decide = async choice => {
      const adjustment = findAdjustmentTask(dailyTasks, store().todayShanghaiIso(), view.warnings);
      if (!adjustment || view.saving) return;
      view.saving = true;
      redraw();
      try {
        const result = await api().requestJson(`${sprintPath}/tasks/red-light-decision`, {
          method: 'POST', timeoutMs: 35000,
          body: { taskId: adjustment.task.taskId, choice, ...(adjustment.trigger === 'progress' ? { trigger: 'progress' } : {}) }
        });
        plan = sprintResult(result) || plan;
        planCache.set(state.studentId, { result: plan });
        view.warningProfile = '';
        view.error = '';
        if (choice === 'lower_target' && store().getState().studentId === state.studentId) {
          const targetScore = store().toWholeScore(plan.profile.currentTargetScore);
          const targetScoreTier = [300, 350, 400, 450, 520].find(tier => tier >= targetScore) || 520;
          store().saveGoalPlanning?.({ ...store().getState().goalPlanning, targetScore, targetScoreTier });
        }
        notify(choice === 'extend_days' ? '补救任务及顺延排期已保存。' : '调低后的阶段目标已保存。', 'success');
      } catch (error) {
        view.error = error.message || '调整排期失败，请重试。';
      } finally {
        view.saving = false;
        redraw();
      }
    };
    bind(root, 'extend', () => decide('extend_days'));
    bind(root, 'lower', () => decide('lower_target'));
    if (!current) return;
    const context = { scene: 'full_time', profile, task: current };
    bind(root, 'day-handout', () => openHandout(state, context));
    bind(root, 'day-study', () => {
      view.studyTaskId = current.taskId;
      store().setActiveModule('daily');
    });
    root.querySelectorAll('[data-plan-slot]').forEach(control => control.addEventListener('click', () => {
      const slot = current.dailySchedule[Number(control.dataset.planSlot)];
      if (slot) openHandout(state, { ...context, slot });
    }));
    root.querySelectorAll('[data-plan-day-node]').forEach(control => control.addEventListener('click', () => {
      const row = current.plannedNodes[Number(control.dataset.planDayNode)];
      const nodeId = typeof row === 'string' ? row : row?.nodeId;
      const node = store().findNodeById(nodeId);
      if (node) openHandout(state, { ...context, node });
      else notify('暂无对应考点的讲义资料。');
    }));
  }

  function mountFullTime(root, state, view) {
    if (state.scenePreview) return updateFullTime(root, state, view, null);
    const entry = planCache.get(state.studentId);
    if (entry && 'result' in entry) return updateFullTime(root, state, view, entry.result);
    root.innerHTML = section('全脱产冲刺排期', '<p role="status">正在读取已保存的计划…</p>');
    loadSprintPlan(state).then(plan => updateFullTime(root, state, view, plan)).catch(error => {
      if (!root.isConnected) return;
      root.innerHTML = section('全脱产冲刺排期', `<p class="plan-status" role="status">${esc(error.message || '读取排期失败。')}</p>
        <div class="plan-actions">${button('重新加载', 'reload')}</div>`);
      bind(root, 'reload', () => mountFullTime(root, state, view));
    });
  }

  function chosenNodes(root, rows) {
    const ids = new Set([...root.querySelectorAll('[data-plan-select]:checked')].map(input => input.dataset.planSelect));
    return rows.filter(node => ids.has(node.nodeId));
  }

  function rowMarkup(rows, selected = new Set()) {
    return `<ul class="plan-topic-list">${rows.map((node, index) => `
      <li><input type="checkbox" aria-label="选择 ${esc(node.title || node.nodeTitle)}" data-plan-select="${esc(node.nodeId)}" ${selected.has(node.nodeId) ? 'checked' : ''}>
        <button type="button" class="plan-topic-button" data-plan-topic="${index}">
          <span><strong>${esc(node.title || node.nodeTitle)}</strong>
            <small>${esc(node.subjectLabel || node.subjectKey)} · ${esc(lights[node.currentLight] || node.reason || '已选考点')}</small></span>
          <span class="plan-topic-open">预览讲义</span>
        </button>
      </li>`).join('')}</ul>`;
  }

  function bindTopics(root, state, rows, scene, subjectKey = 'all') {
    root.querySelectorAll('[data-plan-topic]').forEach(buttonEl => buttonEl.addEventListener('click', () => {
      const node = rows[Number(buttonEl.dataset.planTopic)];
      if (node) openHandout(state, { node, scene });
    }));
    bind(root, 'batch', () => {
      const nodes = chosenNodes(root, rows);
      if (nodes.length < 1 || nodes.length > 10) return notify('每份讲义请选择 1–10 个考点。');
      openHandout(state, { nodes, scene, subjectKey });
    });
    bind(root, 'downloads', () => window.MingshiDownloads?.openModal?.());
    bind(root, 'lights', () => store().setActiveModule('lights'));
  }

  function mountWeekend(root, state, view) {
    const subjects = store().getSubjectsForStage(state.stage).filter(subject => state.sceneSubjects?.includes(subject.key));
    const first = subjects.find(subject => subject.key === view.subjectKey) || subjects[0];
    if (!first) {
      root.innerHTML = section('单科爆破计划', '<p>请联系老师绑定薄弱科目。</p>');
      return;
    }
    view.subjectKey = first.key;
    const rows = store().getAllNodesForStage(state.stage, first.key)
      .filter(node => !store().getNodeLightInfo(node.nodeId, node).lockedGray)
      .map(node => ({ ...node, currentLight: store().getNodeLightInfo(node.nodeId, node).light,
        questionCount: store().getNodeQuestionCount(node.nodeId), wrongCount: store().getWrongCountForNode(node.nodeId) }))
      .filter(node => node.currentLight === 'red')
      .sort((a, b) => b.questionCount - a.questionCount || b.wrongCount - a.wrongCount)
      .slice(0, 10);
    root.innerHTML = section('单科靶向爆破计划', `
      <div class="plan-actions" role="group" aria-label="绑定科目">${subjects.map(subject =>
        `<button type="button" class="v2-btn ${subject.key === first.key ? 'v2-btn-primary' : ''}" data-plan-subject="${esc(subject.key)}" aria-pressed="${subject.key === first.key}">${esc(subject.short || subject.label)}</button>`).join('')}</div>
      <p class="plan-hint">面授讲解 → 同型变式 → 课后消灯。当前安排 ${rows.length} 个高频红灯考点。</p>
      ${rows.length ? rowMarkup(rows, new Set(rows.map(row => row.nodeId))) : '<p>暂无红灯记录，可先做本科目摸底。</p>'}
      <div class="plan-actions">
        ${rows.length ? button('预览单科爆破讲义', 'batch', { primary: true }) : button('返回灯盘定位', 'lights')}
        ${rows.length ? button('进入变式练习', 'practice') : ''}${button('我的下载', 'downloads')}
      </div>`);
    bindTopics(root, state, rows, 'weekend_burst', first.key);
    bind(root, 'practice', () => {
      store().setSelectedSubject(first.key);
      store().setActiveModule('daily');
    });
    root.querySelectorAll('[data-plan-subject]').forEach(control => control.addEventListener('click', () => {
      view.subjectKey = control.dataset.planSubject;
      mountWeekend(root, state, view);
    }));
  }

  function mountOnline(root, state, view) {
    const subjects = store().getSubjectsForStage(state.stage);
    const juniorMath = state.stage === 'junior' && state.selectedSubject === 'math';
    const subjectKey = view.subjectKey || (juniorMath ? 'math' : 'all');
    const version = [state.lastLocalChangeAt, state.catalogSource, state.targetScoreTier, store().todayShanghaiIso()].join(':');
    if (view.version !== version) {
      view.rows = store().generateSmartPlan({ stage: state.stage, subjectFilter: subjectKey, period: view.period,
        limit: view.period === 'week' ? 12 : 6, silent: true });
      view.selectedNodes = new Set((view.rows || []).slice(0, 6).map(row => row.nodeId));
      view.version = version;
    }
    const rows = view.rows || [];
    root.innerHTML = section(juniorMath ? '初中数学学习计划' : '自主学习计划', `
      <div class="plan-actions" role="group" aria-label="计划周期">
        ${[['today', '今日计划'], ['week', '本周计划']].map(([key, label]) =>
          `<button type="button" class="v2-btn ${view.period === key ? 'v2-btn-primary' : ''}" data-plan-period="${key}" aria-pressed="${view.period === key}">${label}</button>`).join('')}
        <select class="v2-select" data-plan-subject-filter aria-label="计划学科">
          <option value="all" ${subjectKey === 'all' ? 'selected' : ''}>全科</option>
          ${subjects.map(subject => `<option value="${esc(subject.key)}" ${subjectKey === subject.key ? 'selected' : ''}>${esc(subject.short || subject.label)}</option>`).join('')}
        </select>${button('自动重排', 'generate')}</div>
      <p class="plan-hint">按当前红灯、错题和待巩固考点安排。${view.period === 'week' ? '勾选本周考点后，可加入练习清单。' : ''}</p>
      ${rows.length ? rowMarkup(rows, view.selectedNodes) : '<p>暂无待学考点。</p>'}
      <div class="plan-actions">${rows.length ? button('预览所选讲义', 'batch', { primary: true }) : ''}
        ${rows.length ? button('加入练习', 'practice') : ''}${button('我的下载', 'downloads')}</div>`);
    const regenerate = () => { view.version = ''; mountOnline(root, state, view); };
    root.querySelectorAll('[data-plan-period]').forEach(buttonEl => buttonEl.addEventListener('click', () => {
      view.period = buttonEl.dataset.planPeriod;
      regenerate();
    }));
    root.querySelector('[data-plan-subject-filter]').addEventListener('change', event => {
      view.subjectKey = event.target.value;
      regenerate();
    });
    bind(root, 'generate', regenerate);
    bindTopics(root, state, rows, state.activeScene || 'online_member', subjectKey);
    root.querySelectorAll('[data-plan-select]').forEach(input => input.addEventListener('change', () => {
      if (input.checked) view.selectedNodes.add(input.dataset.planSelect);
      else view.selectedNodes.delete(input.dataset.planSelect);
    }));
    bind(root, 'practice', async event => {
      const selected = chosenNodes(root, rows);
      if (!selected.length) return notify('请先选择要练习的考点。');
      const control = event.currentTarget;
      control.disabled = true;
      try {
        const tasks = await store().pushPlanToDaily(selected);
        if (juniorMath && !tasks?.length) return notify('所选考点没有可加载的练习题。');
        store().setActiveModule('daily');
      } catch (error) {
        notify(error.message || '添加计划失败，请重试。');
      } finally {
        control.disabled = false;
      }
    });
  }

  function questionImage(question) {
    if (question.diagramSvg) return `<img class="plan-question-image" src="data:image/svg+xml,${esc(encodeURIComponent(question.diagramSvg))}" alt="题目配图">`;
    try {
      const url = new URL(question.imageUrl, window.location.origin);
      if (question.imageUrl && ['https:', 'http:'].includes(url.protocol)) {
        return `<img class="plan-question-image" src="${esc(url.href)}" alt="题目配图" loading="lazy">`;
      }
    } catch (_) {}
    return '';
  }

  function questionMarkup(question, index, print = false, kind = '母题') {
    const panel = window.MingshiV2NineDimensions?.render(question, { print }) || '';
    const deep = panel ? [] : question.deepStudy?.sections || [];
    const options = question.options || [];
    return `<article class="plan-handout-question">
      <h4>${kind} ${index + 1}${question.difficulty ? ` · ${esc(question.difficulty)}` : ''}</h4>
      <p class="plan-copy">${esc(question.stem)}</p>${questionImage(question)}
      ${options.length ? `<ul>${options.map(option => `<li class="plan-copy">${esc(option?.text || option)}</li>`).join('')}</ul>` : ''}
      ${panel && question.answer ? `<p class="plan-copy"><strong>参考答案</strong> ${esc(question.answer)}</p>` : ''}
      ${!panel && (question.answer || question.analysis) ? `
        <details ${print ? 'open' : ''}><summary>参考答案与解析</summary>
          ${question.answer ? `<p class="plan-copy">${esc(question.answer)}</p>` : ''}
          ${question.analysis ? `<p class="plan-copy">${esc(question.analysis)}</p>` : ''}
        </details>` : ''}
      ${panel}${deep.map(section => `<details class="${section.isMasterNote ? 'plan-micro-note' : ''}" ${print ? 'open' : ''}>
        <summary>${esc(String(section.heading || (section.isMasterNote ? '老师微笔记' : '九维解析')).replace(/名师/g, '老师'))}</summary>
        <p class="plan-copy">${esc(section.body)}</p></details>`).join('')}
    </article>`;
  }

  function hasMathStudy(question) {
    return question.deepStudy?.kind === 'math_9dim' || (question.subjectKey === 'math' && Boolean(question.mathStudy));
  }

  function handoutMarkup(handout, print = false, activityType = '') {
    return (handout.nodes || []).map(unit => `
      <section class="plan-handout-unit">
        <h3>${esc(unit.subjectLabel || '')}${unit.subjectLabel ? ' · ' : ''}${esc(unit.nodeTitle)}</h3>
        ${unit.conceptCard?.blocks?.length ? `
          <h4>${unit.catalogStudy && !unit.lectureExamples?.length ? '教材与学习自检' : '零基础公式推导与前置概念'}</h4>
          ${unit.conceptCard.blocks.map(block => `<details ${print || unit.catalogStudy ? 'open' : ''}><summary>${esc(block.label)}</summary>
            <p class="plan-copy">${esc(block.text || block.lines?.join('\n'))}</p></details>`).join('')}` : ''}
        ${unit.lectureExamples?.length ? unit.lectureExamples.map((question, index) => questionMarkup(question, index, print)).join('')
          : unit.catalogStudy ? '' : '<p>该考点的原始母题资料待补充。</p>'}
        ${unit.variantDrills?.length ? `<details ${print || unit.variantDrills.some(hasMathStudy) ? 'open' : ''}><summary>同型变式练习</summary>
          <ol>${unit.variantDrills.map((q, index) => hasMathStudy(q)
            ? `<li>${questionMarkup(q, index, print, '变式')}</li>`
            : `<li class="plan-copy">${esc(q.stem)}${q.options?.length ? `\n${esc(q.options.join('\n'))}` : ''}</li>`).join('')}</ol></details>` : ''}
        ${unit.recitationItems?.length ? `<details ${print || activityType === 'recitation' ? 'open' : ''}><summary>挖空默写条</summary>
          <ol>${unit.recitationItems.map(item => `<li class="plan-copy">${esc(item.title)}\n${esc(item.clozeText || item.contentText)}
            ${unit.catalogStudy && item.clozeText !== item.contentText && item.contentText ? `<details><summary>核对原文</summary><p>${esc(item.contentText)}</p></details>` : ''}</li>`).join('')}</ol></details>` : ''}
      </section>`).join('');
  }

  function previewContext(state, { node, nodes, task, slot, profile, scene = state.activeScene, subjectKey, catalogStudy = false }) {
    const focus = nodes || (node ? [node] : []);
    const ids = focus.map(item => item.nodeId).filter(Boolean);
    const topic = focus.length === 1 ? focus[0].title || focus[0].nodeTitle : '';
    if (profile?.profileId && task?.taskId && !state.scenePreview) {
      const payload = { profileId: profile.profileId, taskId: task.taskId, slotId: slot?.slotId,
        subjectKey: node?.subjectKey || slot?.subjectKey, nodeIds: ids.length ? ids : undefined,
        title: `${task.taskDate}${topic ? ` · ${topic}` : slot?.title ? ` · ${slot.title}` : ''} · ${handoutTitle}` };
      return {
        title: payload.title,
        load: () => api().requestJson(`${sprintPath}/targeted-handout/generate`, { method: 'POST', body: payload, timeoutMs: 25000 }),
        export: control => window.MingshiDownloads.exportDocx({ docType: 'targeted_handout_teacher', ...payload }, { triggerBtn: control })
      };
    }
    const chosenSubject = subjectKey || (focus.length === 1 ? focus[0].subjectKey : 'all');
    const payload = { studentId: state.studentId, stage: state.stage, scene, learnerCategory: state.sceneCategory, subjectKey: chosenSubject, nodeIds: ids, catalogStudy };
    if (state.scenePreview && node?.nodeId) {
      return {
        title: topic || handoutTitle,
        load: () => api().requestJson(`${sprintPath}/node-study?nodeId=${encodeURIComponent(node.nodeId)}`)
          .then(result => ({ handout: { title: `${result.node.title} · ${handoutTitle}预览`,
            nodes: [{ ...result.node, nodeTitle: result.node.title, conceptCard: result.conceptCard,
              lectureExamples: result.questions || [], recitationItems: result.recitations || [] }] } }))
      };
    }
    if (state.scenePreview) {
      const sampleSubject = chosenSubject === 'all' ? focus[0]?.subjectKey || 'math' : chosenSubject;
      return {
        title: `示例${handoutTitle}`,
        load: () => api().fetchGuestSampleHandout(sampleSubject, state.stage, state.targetScoreTier)
          .then(sample => ({ handout: { title: sample.title, nodes: [{ ...sample.nodeInfo, conceptCard: sample.conceptCard, lectureExamples: sample.questions }] } }))
      };
    }
    const materialTitle = catalogStudy ? '考点学习讲义' : handoutTitle;
    return {
      title: topic ? `${topic} · ${materialTitle}` : materialTitle,
      load: () => api().requestJson(`${sceneHandoutPath}/preview`, { method: 'POST', body: payload, timeoutMs: 23000 }),
      export: () => api().downloadSceneHandout(payload, `${topic || '靶向学习'}_${materialTitle}.docx`)
    };
  }

  async function openHandout(state, options = {}) {
    const modalRoot = document.getElementById('v2ModalRoot');
    if (!modalRoot) return;
    if (options.task?.taskDate === store().todayShanghaiIso() && store().isRuminationRequiredNow?.()) {
      await window.MingshiV2Components.RuminationGate?.checkAndPromptIfNeeded();
      return;
    }
    const selection = previewContext(state, options);
    const previousFocus = document.activeElement;
    const request = ++nextPreview;
    modalRoot.innerHTML = `<div class="v2-modal-backdrop plan-preview-backdrop"><div class="v2-modal-box plan-preview-modal" role="dialog" aria-modal="true" aria-labelledby="planPreviewTitle">
      <header><h2 id="planPreviewTitle">${esc(selection.title)}</h2><button type="button" class="v2-btn v2-btn-sm" data-plan-action="close" aria-label="关闭讲义预览">关闭</button></header>
      <div class="plan-preview-body"><p role="status">正在读取结构化母题和原始解析…</p></div>
      </div></div>`;
    const backdrop = modalRoot.querySelector('.plan-preview-backdrop');
    const close = () => {
      if (!backdrop.isConnected) return;
      backdrop.remove();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
    backdrop.addEventListener('click', event => { if (event.target === backdrop) close(); });
    backdrop.addEventListener('keydown', event => {
      if (event.key === 'Escape') close();
      if (event.key !== 'Tab') return;
      const focusable = [...backdrop.querySelectorAll('button:not(:disabled), summary')].filter(element => element.getClientRects().length);
      if (event.shiftKey && document.activeElement === focusable[0]) {
        event.preventDefault();
        focusable.at(-1)?.focus();
      } else if (!event.shiftKey && document.activeElement === focusable.at(-1)) {
        event.preventDefault();
        focusable[0]?.focus();
      }
    });
    bind(backdrop, 'close', close);
    backdrop.querySelector('[data-plan-action="close"]').focus();
    const body = backdrop.querySelector('.plan-preview-body');
    try {
      const { handout } = await selection.load();
      if (request !== nextPreview || !backdrop.isConnected) return;
      if (!handout?.nodes?.length) throw new Error('该任务还没有可预览的结构化讲义。');
      backdrop.querySelector('h2').textContent = handout.title || selection.title;
      body.innerHTML = `<div class="plan-actions plan-preview-tools">
        ${button('打印当前讲义', 'print')}
        ${selection.export ? button('归档并下载 Word', 'export', { primary: true }) : ''}
      </div>${handoutMarkup(handout, false, options.activityType)}`;
      bind(body, 'print', () => {
        document.body.classList.add('plan-printing');
        window.addEventListener('afterprint', () => document.body.classList.remove('plan-printing'), { once: true });
        api().printHtmlDocument({ title: handout.title || selection.title, subtitle: '考点消灯｜自主提分规划与学习效果检测系统',
          htmlBody: handoutMarkup(handout, true) });
      });
      bind(body, 'export', async event => {
        const control = event.currentTarget;
        control.disabled = true;
        try {
          await selection.export(control);
          notify('讲义已开始下载。', 'success');
        } catch (error) {
          notify(error.message || '讲义导出失败，请重试。');
        } finally {
          control.disabled = false;
          if (control.isConnected && document.activeElement === document.body) control.focus({ preventScroll: true });
        }
      });
      window.MingshiV2App?.renderMath?.(body);
    } catch (error) {
      if (request === nextPreview && backdrop.isConnected) {
        body.innerHTML = `<p class="plan-status" role="alert">${esc(error.message || '讲义暂时无法加载。')}</p>`;
      }
    }
  }

  function render(root, state, scene) {
    const view = viewFor(state, scene);
    root.classList.add('scene-planning');
    let legacyRoot = root;
    const dynamic = window.MingshiV2Modules.ModuleDynamicPlan;
    const bridge = Boolean(store().getJuniorMathBridge?.());
    const displayBlocks = scene === 'full_time' && !bridge;
    if (dynamic || displayBlocks) {
      root.innerHTML = `${dynamic ? '<div data-dynamic-plan-progress></div>' : ''}${displayBlocks ? '<div data-scene-day-blocks></div>' : ''}<div data-scene-legacy-plan></div>`;
      if (displayBlocks) fullTimeDayOverview(root.querySelector('[data-scene-day-blocks]'), state);
      dynamic?.renderDashboard(root.querySelector('[data-dynamic-plan-progress]'), state);
      legacyRoot = root.querySelector('[data-scene-legacy-plan]');
    }
    if (scene === 'full_time' && bridge) return mountOnline(legacyRoot, state, view);
    if (scene === 'full_time' && state.sceneCategory === 'zhongkao_full') return;
    if (scene === 'full_time') return mountFullTime(legacyRoot, state, view);
    if (scene === 'weekend_burst') return mountWeekend(legacyRoot, state, view);
    if (scene === 'online_member') return mountOnline(legacyRoot, state, view);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleScenePlanning = { render, loadSprintPlan, loadSprintDay, openHandout, invalidateSprintPlan,
    renderSavedSchedule(root, state) { mountFullTime(root, state, viewFor(state, 'full_time')); },
    getSelectedStudyTask: state => {
      const selected = viewFor(state, 'full_time').studyTaskId;
      return planCache.get(state.studentId)?.result?.dailyTasks.find(task => task.taskId === selected) || null;
    } };
})();
