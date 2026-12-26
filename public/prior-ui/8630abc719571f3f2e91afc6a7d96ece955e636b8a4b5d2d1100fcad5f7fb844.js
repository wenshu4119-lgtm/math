/* frontend/modules/module-scene-planning.js */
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

;
/* frontend/modules/module-scene-study.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const esc = value => api().escapeHtml(value);
  const request = (path, opts) => api().requestJson(path, opts);
  const taskCache = () => window.MingshiV2Components.StudentTaskCache;
  const post = (path, body) => request(path, { method: 'POST', body });
  const art = '/api/v1/art-sprint';
  const subjects = [['en', '英语'], ['cn', '语文'], ['hist', '历史'], ['politics', '政治'], ['geo', '地理']];
  const tabs = [['practice', '刷题实战'], ['recitation', '挖空背诵'], ['yesterday', '昨日核验']];
  const uiByAccount = new Map();
  const pads = new Set();
  let activeRecognition = null;
  const dayFormatter = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Shanghai', year: 'numeric', month: '2-digit', day: '2-digit'
  });
  const day = value => Number.isFinite(value.valueOf()) ? dayFormatter.format(value) : '';

  function btn(label, data, primary = false) {
    return `<button class="v2-btn v2-btn-sm ${primary ? 'v2-btn-primary' : ''}" type="button" ${data}>${label}</button>`;
  }

  function group(label, options, picked, attr) {
    return `<div class="scene-view-controls" role="group" aria-label="${label}">
      ${options.map(([key, caption]) => `<button type="button" class="scene-view-button" ${attr}="${key}"
        aria-pressed="${picked === key}">${caption}</button>`).join('')}
    </div>`;
  }

  const writeStatus = (element, message) => { element.textContent = message; };
  const renderMath = element => window.MingshiV2App?.renderMath?.(element);
  const invalidatePlan = state => window.MingshiV2Modules.ModuleScenePlanning?.invalidateSprintPlan?.(state.studentId);

  function studyView(state) {
    const account = [state.studentId, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview)].join(':');
    if (!uiByAccount.has(account)) uiByAccount.set(account, { tab: 'practice', practiceMode: 'online', recitationOffset: 0 });
    return uiByAccount.get(account);
  }

  function openYesterday(state) {
    studyView(state).tab = 'yesterday';
    store().setActiveModule('daily');
  }

  function textAnswer(value) {
    return String(value ?? '').normalize('NFKC').toLocaleLowerCase('zh-CN').replace(/[\s，。；、！？：,.!?;:'"“”‘’$\\]/g, '');
  }

  function manualMarks(name) {
    return `<div class="scene-actions scene-study-marks">
      <label><input type="radio" name="${name}" value="right"> 做对</label>
      <label><input type="radio" name="${name}" value="wrong"> 做错</label>
    </div>`;
  }

  function writingHtml(label = '手写作答') {
    return `<details class="scene-study-writing">
      <summary>${label}</summary>
      <div class="v2-hw-canvas-wrap" data-hw-wrap data-hw-empty="1">
        <canvas class="v2-hw-canvas" data-study-canvas data-hw-canvas aria-label="${label}"></canvas>
        <div class="v2-hw-placeholder">请用触控笔或鼠标书写</div>
      </div>
      <div class="scene-actions">
        ${btn('全屏手写', 'data-study-fullscreen hidden')}
        ${btn('撤销', 'data-study-undo')}
        ${btn('清空', 'data-study-clear')}
        ${btn('提交手写核验', 'data-study-verify', true)}
      </div>
    </details>`;
  }

  function bindWriting(root, status, verify) {
    const box = root.querySelector('[data-study-canvas]')?.closest('details');
    if (!box) return;
    const canvas = box.querySelector('canvas');
    const getPad = () => {
      if (!canvas.__hwController) {
        const pad = window.MingshiHandwritingPad?.mount(canvas);
        if (pad) pads.add(canvas);
      }
      return canvas.__hwController;
    };
    box.addEventListener('toggle', () => { if (box.open) getPad()?.resize?.(); });
    const fullscreen = box.querySelector('[data-study-fullscreen]');
    if (document.fullscreenEnabled && box.requestFullscreen) {
      fullscreen.hidden = false;
      fullscreen.addEventListener('click', () => {
        const resize = document.fullscreenElement === box ? document.exitFullscreen() : box.requestFullscreen();
        resize.catch(() => writeStatus(status, '未能切换全屏手写。'));
      });
      box.addEventListener('fullscreenchange', () => {
        fullscreen.textContent = document.fullscreenElement === box ? '退出全屏' : '全屏手写';
        getPad()?.resize?.();
      });
    }
    box.querySelector('[data-study-undo]').addEventListener('click', () => getPad()?.undo?.());
    box.querySelector('[data-study-clear]').addEventListener('click', () => getPad()?.clear?.());
    box.querySelector('[data-study-verify]').addEventListener('click', async event => {
      const button = event.currentTarget;
      const pad = getPad();
      if (!pad || pad.isEmpty()) return writeStatus(status, '请先在手写区作答。');
      button.disabled = true;
      writeStatus(status, '正在核验手写答案…');
      try { await verify(pad.toDataURL({ mimeType: 'image/png', maxWidth: 1000 })); }
      catch (error) { writeStatus(status, error.message || '手写核验失败。'); }
      finally { button.disabled = button.hasAttribute('data-study-complete'); }
    });
  }

  function startVoice(input, status, language) {
    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) return;
    activeRecognition?.abort?.();
    const recognition = new Recognition();
    activeRecognition = recognition;
    recognition.lang = language;
    recognition.onstart = () => writeStatus(status, '开始听写，请朗读答案。');
    recognition.onresult = event => {
      if (!input.isConnected) return;
      input.value = event.results[0][0].transcript;
      writeStatus(status, '语音已转写，请核对后提交。');
    };
    recognition.onerror = () => writeStatus(status, '语音转写不可用，请键入或手写。');
    recognition.onend = () => { if (activeRecognition === recognition) activeRecognition = null; };
    try { recognition.start(); }
    catch (_) { writeStatus(status, '语音转写未能启动。'); }
  }

  function normalRecitation(row) {
    return {
      ...row,
      itemId: row.itemId || row.item_id,
      logId: row.logId || row.log_id,
      subjectKey: row.subjectKey || row.subject_key,
      contentText: row.contentText || row.content_text
    };
  }

  function clozeFields(item) {
    const fields = (item.clozeAnswers || []).map(record => typeof record === 'string'
      ? { answer: record } : record).filter(record => String(record.answer ?? '').trim());
    if (fields.length) return { prompt: item.clozeText, fields };
    const original = String(item.contentText || '');
    const segment = original.match(/[\p{L}\p{N}][^\n；。;!?！？]{1,23}/u)?.[0]?.trim();
    if (!segment) return { prompt: item.title, fields: [] };
    return { prompt: original.replace(segment, '〔1〕____'), fields: [{ answer: segment }] };
  }

  function recitationItem(row, state) {
    const item = normalRecitation(row);
    const { prompt, fields } = clozeFields(item);
    const editable = Boolean(fields.length && !state.scenePreview && api().isLoggedIn() && (item.logId || item.itemId));
    return `<details class="v2-question-card scene-study-recit" data-study-recit>
      <summary>${esc(item.title || '背诵条目')}</summary>
      <p class="scene-preline">${esc(prompt || item.title)}</p>
      <div data-study-recit-form></div>
      ${editable ? '' : `<details><summary>查看原文</summary><p class="scene-preline">${esc(item.contentText)}</p></details>`}
    </details>`;
  }

  function bindRecitation(container, rows, state, profileId, onVerified) {
    container.querySelectorAll('[data-study-recit]').forEach((card, index) => {
      const item = normalRecitation(rows[index]);
      const { fields } = clozeFields(item);
      if (!fields.length || state.scenePreview || !api().isLoggedIn() || (!item.logId && !item.itemId)) return;
      const renderForm = () => {
        const target = card.querySelector('[data-study-recit-form]');
        if (!card.open || target.firstChild) return;
        const voiceAvailable = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
        target.innerHTML = `<form data-study-cloze>
          ${fields.map((field, i) => `<div class="scene-study-answer">
            <label>第 ${i + 1} 空<input class="v2-input" name="cloze-${i}" autocomplete="off" required></label>
            ${voiceAvailable ? btn('语音输入', `data-study-voice="${i}"`) : ''}
          </div>`).join('')}
          <div class="scene-actions"><button class="v2-btn v2-btn-primary">核验默写</button></div>
        </form>
        ${writingHtml('手写默写（按空格顺序逐行作答）')}
        <p role="status" data-study-feedback></p>
        <details><summary>核对原文</summary><p class="scene-preline">${esc(item.contentText)}</p></details>`;
        const form = target.querySelector('form');
        const status = target.querySelector('[data-study-feedback]');
        const expected = fields.map(field => field.answer);
        const log = async () => item.logId ? { profileId, item: { log_id: item.logId, verify_status: item.verify_status } }
          : post(`${art}/recitation/claim`, { profileId: profileId || '', itemId: item.itemId });
        let working = false;
        function showResult(passed, message = '') {
          card.classList.toggle('is-passed', passed);
          writeStatus(status, passed ? ['已过关 · 绿灯', message].filter(Boolean).join(' · ') : `未过关，已加入待复习队列。${message || ''}`);
          form.querySelectorAll('input,button').forEach(input => { input.disabled = true; });
          const handwriting = target.querySelector('[data-study-verify]');
          handwriting.setAttribute('data-study-complete', '');
          handwriting.disabled = true;
          invalidatePlan(state);
          onVerified?.(passed);
        }

        target.querySelectorAll('[data-study-voice]').forEach(button => {
          button.addEventListener('click', () => startVoice(form.elements.namedItem(`cloze-${button.dataset.studyVoice}`), status,
            item.subjectKey === 'en' && /[a-z]/i.test(expected[Number(button.dataset.studyVoice)]) ? 'en-US' : 'zh-CN'));
        });
        form.addEventListener('submit', async event => {
          event.preventDefault();
          if (working) return;
          const data = new FormData(form);
          const answers = fields.map((_, index) => String(data.get(`cloze-${index}`) ?? ''));
          working = true;
          try {
            const { gradeSmartFields } = await import('/public/shared/grade-answer-smart.mjs');
            const grade = gradeSmartFields(answers, fields, { subject: item.subjectKey, questionType: '填空', prompt: clozeFields(item).prompt });
            if (!grade.correct) return writeStatus(status, grade.feedback);
            const record = await log();
            if (record.item.verify_status === 'passed') return showResult(true, grade.feedback);
            const saved = await post(`${art}/recitation/offline/grade`, { logId: record.item.log_id, answers });
            showResult(true, saved.feedback || grade.feedback);
          } catch (error) { writeStatus(status, error.message || '核验记录保存失败。'); }
          finally { working = false; }
        });
        bindWriting(target, status, async imageBase64 => {
          if (working) return;
          working = true;
          try {
            const record = await log();
            if (record.item.verify_status === 'passed') return showResult(true);
            const result = await api().verifyHandwriting({
              taskType: 'recitation', itemId: record.item.log_id, profileId: record.profileId, imageBase64,
              expectedAnswer: expected.join('\n')
            });
            if (result.fallbackRequired) throw new Error(result.reason);
            showResult(Boolean(result.passed), result.feedback);
          } finally { working = false; }
        });
        renderMath(target);
      };
      card.addEventListener('toggle', renderForm);
    });
  }

  const skeleton = '<div class="student-task-skeleton" role="status" aria-label="读取任务"><span></span><span></span></div>';

  function recitationPath(state, subject, offset) {
    return `/api/v1/combat/recitation/pack?${new URLSearchParams({ stage: state.stage, subjectKey: subject,
      studentId: state.studentId || '', limit: 12, offset })}`;
  }

  function recitationSubjects(state, scope) {
    const available=state.stage==='junior' ? [...subjects,['phys','物理'],['chem','化学']] : subjects;
    return scope.length ? available.filter(([key]) => scope.includes(key)) : available;
  }

  function mountRecitation(root, state, ui, profileId, scope, { onVerified, compact = false } = {}) {
    const inScope = recitationSubjects(state, scope);
    if (!inScope.length) {
      root.innerHTML = '<section class="v2-card"><h2>挖空背诵</h2><p>当前绑定科目暂无背诵条目。</p></section>';
      return;
    }
    if (!inScope.some(([key]) => key === ui.recitationSubject)) ui.recitationSubject = inScope[0][0];
    const key = ui.recitationSubject;
    const offset = ui.recitationOffset || 0;
    const size = 12;
    root.innerHTML = `<section class="v2-card"><h2>${state.lockedStage === 'junior' ? '中考挖空背诵' : '五科挖空背诵'}</h2>
      ${group('背诵科目', inScope, key, 'data-study-subject')}
      <div data-study-entries>${compact ? skeleton : '<p role="status">正在读取背诵题库…</p>'}</div></section>`;
    root.querySelectorAll('[data-study-subject]').forEach(button => button.addEventListener('click', () => {
      ui.recitationSubject = button.dataset.studySubject;
      ui.recitationOffset = 0;
      mountRecitation(root, state, ui, profileId, scope, { onVerified, compact });
      root.querySelector(`[data-study-subject="${ui.recitationSubject}"]`)?.focus();
    }));
    const panel = root.querySelector('[data-study-entries]');
    const compendiumBar = !compact && state.lockedStage !== 'junior'
      ? `<div class="scene-actions" style="margin:8px 0 12px;flex-wrap:wrap;align-items:center;gap:8px;padding:10px 12px;border:1px solid #CBD5E1;border-radius:10px;background:#FFFFFF;">
          <strong style="font-size:13px;color:#0F172A;">艺考生五科核心必背合集（870 条 · 双版 1:1 对齐）：</strong>
          ${btn('下载完整背诵版 (.docx)', 'data-study-compendium="art_compendium_full"', true)}
          ${btn('下载挖空默写版 (.docx)', 'data-study-compendium="art_compendium_blank"')}
        </div>`
      : '';
    root.querySelector('[data-study-compendium]')?.parentElement?.remove?.();
    panel.insertAdjacentHTML('beforebegin', compendiumBar);
    root.querySelectorAll('[data-study-compendium]').forEach(dlBtn => dlBtn.addEventListener('click', () => {
      const docType = dlBtn.dataset.studyCompendium;
      if (window.MingshiDownloads?.exportDocx) {
        window.MingshiDownloads.exportDocx({ docType }, { triggerBtn: dlBtn, loadingText: '正在导出合集...' }).catch(() => {});
      }
    }));
    const path = recitationPath(state, key, offset);
    const read = compact && taskCache() ? taskCache().read(path) : request(path);
    read.then(data => {
      if (!panel.isConnected) return;
      const items = data.items || [];
      panel.innerHTML = `${!compact && data.bankCount ? `<p class="scene-study-meta">背诵题库共 ${Number(data.bankCount).toLocaleString('zh-CN')} 条</p>` : ''}
        ${items.length ? items.map(item => recitationItem(item, state)).join('') : '<p>暂无背诵条目。</p>'}
        <div class="scene-actions scene-study-pagination">
          ${offset ? btn('上一页', 'data-study-page="prev"') : ''}
          ${data.hasMore ? btn('下一页', 'data-study-page="next"') : ''}
        </div>`;
      bindRecitation(panel, items, state, profileId, onVerified);
      panel.querySelectorAll('[data-study-page]').forEach(button => button.addEventListener('click', () => {
        ui.recitationOffset = Math.max(0, offset + (button.dataset.studyPage === 'prev' ? -size : size));
        mountRecitation(root, state, ui, profileId, scope, { onVerified, compact });
      }));
      renderMath(panel);
    }).catch(error => writeStatus(panel, error.message || '背诵题库读取失败。'));
  }

  function practicePaper(question, index) {
    const stem = question.stem || question.stemText;
    return `<article class="v2-question-card" data-study-question="${index}">
      <p class="scene-preline">${index + 1}. ${esc(stem)}</p>
      ${(question.options || []).map(choice => `<p>${esc(choice?.text ?? choice?.label ?? choice)}</p>`).join('')}
      ${manualMarks(`q-${index}`)}
      <details><summary>核对参考答案</summary><p class="scene-preline">${esc(question.answer)}</p>${window.MingshiV2NineDimensions?.render(question) || ''}</details>
      ${writingHtml()}<p role="status" data-study-feedback></p>
    </article>`;
  }

  function verifyQuestionPad(profileId, taskId, question, imageBase64, persistOriginal = false) {
    const math = question.subjectKey === 'math';
    const objective = Boolean(question.options?.length) || /选择|填空/.test(question.questionType || '');
    const taskType = persistOriginal && math ? (objective ? 'math_objective' : 'math_subjective') : 'practice_general';
    const choice = (question.options || []).length && String(question.answer || '').normalize('NFKC').trim()
      .match(/^(?:答案\s*[:：]\s*)?([A-H](?:[、,，\s]*[A-H])*)(?![A-Z])/i)?.[1];
    const expectedAnswer = choice || (!objective && question.analysis
      ? `${question.answer ?? ''}\n${question.analysis}` : question.answer);
    return api().verifyHandwriting({
      taskType, itemId: question.qId, stem: question.stem, expectedAnswer,
      imageBase64, profileId, sourceTaskId: taskId, gradingMode: objective ? 'objective' : 'subjective'
    });
  }

  function bindPracticeQuestion(root, profileId, taskId, question, onResult, persistOriginal = false) {
    const status = root.querySelector('[data-study-feedback]');
    bindWriting(root, status, async imageBase64 => {
      const data = await verifyQuestionPad(profileId, taskId, question, imageBase64, persistOriginal);
      if (data.fallbackRequired) throw new Error(data.reason);
      const value = data.passed ? 'right' : 'wrong';
      const radio = root.querySelector(`input[value="${value}"]`);
      if (radio && !radio.disabled) radio.checked = true;
      await onResult?.(value, question.subjectKey === 'math');
      writeStatus(status, data.feedback || (data.passed ? '核验通过。' : '答案未通过。'));
    });
  }

  function mountVariantWriting(root, question, onGrade) {
    root.innerHTML = `${writingHtml()}<p role="status" data-study-variant-feedback></p>`;
    const status = root.querySelector('[data-study-variant-feedback]');
    bindWriting(root, status, async imageBase64 => {
      const grade = await verifyQuestionPad(null, null, question, imageBase64);
      if (grade.fallbackRequired) throw new Error(grade.reason);
      onGrade(Boolean(grade.passed));
      writeStatus(status, grade.feedback || (grade.passed ? '本题核验通过。' : '本题答案未通过。'));
    });
  }

  function mountTaskHelp(root, state, profileId, questions, wrongIds = []) {
    if (!['full_time', 'weekend_burst'].includes(state.activeScene)) return;
    const wrong = new Set(wrongIds);
    const nodes = new Map();
    for (const question of questions) {
      const nodeId = question.manualNodeId || question.nodeId;
      if (!nodeId || (!wrong.has(question.qId) && store().getNodeLightInfo(nodeId).light !== 'red')) continue;
      if (!nodes.has(nodeId)) nodes.set(nodeId, {
        nodeId, nodeTitle: question.manualNodeTitle || question.nodeTitle || '红灯考点',
        subjectKey: question.subjectKey, profileId, wrongQIds: []
      });
      if (wrong.has(question.qId)) nodes.get(nodeId).wrongQIds.push(question.qId);
    }
    root.innerHTML = nodes.size ? `<ul class="scene-node-list">${[...nodes.values()].map(node => `
      <li><strong>${esc(node.nodeTitle)}</strong>${btn('呼叫老师讲解', `data-study-help="${esc(node.nodeId)}"`)}</li>`).join('')}</ul>` : '';
    root.querySelectorAll('[data-study-help]').forEach(button => button.addEventListener('click', () => {
      window.MingshiV2Components.CallTeacherModal.open(nodes.get(button.dataset.studyHelp));
    }));
  }

  function mountSprintPractice(root, state, ui, record) {
    const { task, profile, questions = [] } = record;
    const print = ui.practiceMode === 'print';
    if (!questions.length) {
      root.innerHTML = '<section class="v2-card"><p>今日任务暂无可练题目。</p></section>';
      return;
    }
    root.innerHTML = `<section class="v2-card"><h2>第 ${Number(task.dayIndex)} 日练习</h2>
      ${group('练习作答方式', [['online', '线上手写'], ['print', '打印回填']], print ? 'print' : 'online', 'data-study-mode')}
      <form data-study-grade>
        ${print ? `<p>请勾选错题，逐题核对后确认。未勾选题目会记为正确。</p>
          <div class="scene-actions">${btn('打印练习单', 'data-study-print')}</div>
          <fieldset class="scene-study-refill"><legend>错题题号</legend>
            ${questions.map((q, i) => `<label><input type="checkbox" name="wrong" value="${i}"> ${i + 1}</label>`).join('')}
          </fieldset><label><input type="checkbox" name="checked" required> 已核对本卷全部题目</label>` : questions.map(practicePaper).join('')}
        <div class="scene-actions"><button class="v2-btn v2-btn-primary">${print ? '提交回填' : '提交练习'}</button></div>
        <p role="status" data-study-grade-feedback></p>
      </form><div data-study-task-help></div></section>`;
    const helpPanel = root.querySelector('[data-study-task-help]');
    mountTaskHelp(helpPanel, state, profile.profileId, questions, task.wrongQIds);
    root.querySelectorAll('[data-study-mode]').forEach(button => button.addEventListener('click', () => {
      ui.practiceMode = button.dataset.studyMode;
      mountSprintPractice(root, state, ui, record);
      root.querySelector(`[data-study-mode="${ui.practiceMode}"]`)?.focus();
    }));
    root.querySelector('[data-study-print]')?.addEventListener('click', () => {
      api().printHtmlDocument({ title: '今日练习', subtitle: task.taskDate, htmlBody: questions.map((question, i) => `
        <section style="break-inside:avoid"><p>${i + 1}. ${esc(question.stem)}</p>
        ${(question.options || []).map(option => `<p>${esc(option?.text ?? option?.label ?? option)}</p>`).join('')}
        <p style="height:70px">作答区</p></section>`).join('') });
      if (!state.scenePreview) post(`${art}/tasks/mark-printed`, { taskId: task.taskId }).catch(() => {});
    });
    root.querySelectorAll('[data-study-question]').forEach((card, index) => {
      bindPracticeQuestion(card, profile.profileId, task.taskId, questions[index]);
    });
    const form = root.querySelector('[data-study-grade]');
    const submit = form.querySelector('button[type="submit"], button:not([type])');
    const feedback = form.querySelector('[data-study-grade-feedback]');
    const lockResult = () => {
      const missed = new Set(record.task.wrongQIds);
      questions.forEach((question, index) => {
        const wrong = missed.has(question.qId);
        const input = print ? form.querySelector(`input[name="wrong"][value="${index}"]`)
          : form.querySelector(`input[name="q-${index}"][value="${wrong ? 'wrong' : 'right'}"]`);
        if (input) input.checked = wrong || !print;
      });
      if (print) form.elements.namedItem('checked').checked = true;
      for (const field of form.querySelectorAll('input, button:not([data-study-print])')) field.disabled = true;
      writeStatus(feedback, `已保存 · 共 ${questions.length} 题，错 ${missed.size} 题。` +
        (record.task.remediationRequired ? '需完成任务补救，掌握度按实际得分计算。' : ''));
    };
    if (task.gradedAt) lockResult();
    form.addEventListener('submit', async event => {
      event.preventDefault();
      if (submit.disabled || record.task.gradedAt) return;
      if (state.scenePreview) return writeStatus(feedback, '切换到正式学员账号后可保存。');
      const data = new FormData(form);
      if (!print && questions.some((_, i) => !data.has(`q-${i}`))) return writeStatus(feedback, '请先核验或确认每题结果。');
      const wrongIndexes = print ? data.getAll('wrong').map(Number)
        : questions.flatMap((_, i) => data.get(`q-${i}`) === 'wrong' ? [i] : []);
      const wrongQIds = wrongIndexes.map(i => questions[i].qId);
      if (print && !data.has('checked')) return writeStatus(feedback, '请先核对本卷全部题目。');
      submit.disabled = true;
      try {
        const result = await post(`${art}/tasks/grade`, {
          taskId: task.taskId, questionIds: questions.map(question => question.qId), wrongQIds, syncWrongBook: true
        });
        writeStatus(feedback, wrongQIds.length ? `已保存 · ${wrongQIds.length} 道错题进入错题本。` : '已保存 · 本次练习全部正确。');
        feedback.classList.toggle('is-passed', !wrongQIds.length);
        if (result.task) record.task = result.task;
        if (record.task.gradedAt) lockResult();
        invalidatePlan(state);
        mountTaskHelp(helpPanel, state, profile.profileId, questions, wrongQIds);
      } catch (error) { writeStatus(feedback, error.message || '练习结果保存失败。'); }
      finally { submit.disabled = Boolean(record.task.gradedAt); }
    });
    renderMath(root);
  }

  function boundQuestion(q, scope) {
    return !scope.length || scope.includes(q.subjectKey || q.subject_key);
  }

  function mountYesterday(root, state, options, scope) {
    const profileId = options.profile?.profileId || '';
    const activeTask = options.task;
    const today = store().todayShanghaiIso?.() || day(new Date());
    const yesterday = day(new Date(Date.now() - 86400000));
    root.innerHTML = `<section class="v2-card">${options.compact ? '' : '<h2>昨日原题与待核验默写</h2>'}<div data-study-review>${options.compact ? skeleton : '<p role="status">正在读取记录…</p>'}</div></section>`;
    const panel = root.querySelector('[data-study-review]');
    if (state.scenePreview) {
      panel.innerHTML = '<p>正式学习记录将在这里显示。</p>';
      return;
    }
    const rumination = store().isRuminationRequiredNow?.();
    const recitationParams = new URLSearchParams({ date: today, ...(profileId ? { profileId } : {}) });
    const originalsParams = new URLSearchParams({ profileId, date: today, ...(activeTask?.taskId ? { activeTaskId: activeTask.taskId } : {}) });
    const path = `${art}/recitation/today?${recitationParams}`;
    const recitations = (options.compact && taskCache() ? taskCache().read(path) : request(path))
      .catch(error => error.status === 404 ? null : Promise.reject(error));
    const hasEarlierDay = profileId && (!options.tasks || options.tasks.some(task => task.taskDate < today && ['study', 'remedy'].includes(task.taskKind || 'study')));
    const originals = hasEarlierDay ? request(`${art}/yesterday-hub?${originalsParams}`) : Promise.resolve(null);
    Promise.all([recitations, originals]).then(([recitation, hub]) => {
      if (!panel.isConnected) return;
      const sourceTask = hub?.isDay1Preview ? null : hub?.sourceTask;
      const actual = sourceTask ? (hub.yesterdayQuestions || []).filter(item => (!state.lockedStage || !item.stage || item.stage === state.stage || (state.stage === 'art_culture' && item.stage === 'senior')) && boundQuestion(item, scope)) : [];
      const local = actual.length ? [] : (state.wrongBank || []).filter(item => !item.resolved
        && (!item.stage || item.stage === state.stage || (state.stage === 'art_culture' && item.stage === 'senior'))
        && (options.compact || (item.updatedAt || item.addedAt) && day(new Date(item.updatedAt || item.addedAt)) === yesterday)
        && boundQuestion(item, scope)).map(item => ({ ...item, manualNodeId: item.nodeId, manualNodeTitle: item.nodeTitle }));
      const questions = [...actual, ...local];
      const items = (recitation?.pendingVerifications || hub?.yesterdayRecitations || []).filter(item => boundQuestion(item, scope));
      const gate = rumination ? `<div class="scene-actions">${btn('开始早读反刍核验', 'data-study-rumination', true)}</div>` : '';
      panel.innerHTML = `${gate}<h3>${options.compact ? '待消错题' : '昨日原题'}</h3>${questions.length ? questions.map(practicePaper).join('') : '<p>暂无待复习原题。</p>'}
        <h3>待核验默写 · ${items.length} 条</h3>
        ${items.length ? items.map(item => recitationItem(item, state)).join('') : '<p>暂无待核验默写。</p>'}`;
      panel.querySelector('[data-study-rumination]')?.addEventListener('click', () => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded());
      bindRecitation(panel, items, state, recitation?.profileId || profileId);
      panel.querySelectorAll('[data-study-question]').forEach((card, index) => {
        const question = questions[index];
        const status = card.querySelector('[data-study-feedback]');
        const radios = [...card.querySelectorAll('input[type="radio"]')];
        if (question.verifyStatus === 'right' || question.verifyStatus === 'wrong') {
          radios.find(radio => radio.value === question.verifyStatus).checked = true;
        }
        const isD1 = index < actual.length;
        // A lost acknowledgement leaves an immutable pending attempt. Reopen or
        // resubmit the very same answer until the server confirms that event.
        const pending = () => !isD1 && state.trainingPending?.find(item =>
          item.studentId === state.studentId && item.type === 'daily_review' && item.stage === state.stage &&
          item.answers?.length === 1 && item.answers[0].qId === question.qId);
        const reviewId = isD1 ? '' : pending()?.attemptId || crypto.randomUUID();
        let saving = false;
        const save = async (value, recorded = false) => {
          if (isD1) {
            if (!recorded) await post(`${art}/yesterday-hub/verify-question`, {
              profileId, sourceTaskId: sourceTask.taskId, qId: question.qId, status: value,
              todayTaskId: activeTask?.taskId || hub.activeTask?.taskId || ''
            });
            invalidatePlan(state);
          } else {
            const report = await store().submitExamDiagnosis({ attemptId:reviewId, type: 'daily_review', title: '昨日原题核验',
              stage: state.stage, subjectKey: question.subjectKey,
              questionResults: [{ ...question, picked: undefined, nodeId: question.manualNodeId, nodeTitle: question.manualNodeTitle, isCorrect: value === 'right' }] });
            if (!report) throw new Error('同步失败，本次选择已保留。请重试同步。');
            card.dataset.reviewSaved = '1';
          }
        };
        const submit = isD1 ? null : document.createElement('button');
        const commit = async value => {
          if (saving || card.dataset.reviewSaved === '1') return;
          if (!value) return writeStatus(status, '请先选择本题结果。');
          saving = true;
          if (submit) submit.disabled = true;
          radios.forEach(input => { input.disabled = true; });
          try {
            await save(value);
            writeStatus(status, '已保存本题'+(value==='right'?'自评做对':'自评有误')+'，待复核，不直接计为通过。');
          } catch (error) { writeStatus(status, error.message || '未能保存本题核验记录。'); }
          finally {
            const saved = card.dataset.reviewSaved === '1';
            if (saved || pending()) {
              card.querySelector('[data-study-verify]')?.setAttribute('data-study-complete', '');
              card.querySelector('[data-study-verify]')?.setAttribute('disabled', '');
            }
            radios.forEach(input => { input.disabled = saved || Boolean(pending()); });
            if (submit && !saved && pending()) submit.textContent = '重试同步本题';
            if (submit) submit.disabled = saved;
            saving = false;
          }
        };
        if (submit) {
          submit.type = 'button';
          submit.className = 'v2-btn v2-btn-primary';
          submit.textContent = '确认本题核验结果';
          const queued = pending();
          if (queued) {
            card.querySelector('[data-study-verify]')?.setAttribute('disabled', '');
            for (const radio of radios) {
              radio.checked = radio.value === queued.answers[0].selfMark;
              radio.disabled = true;
            }
            submit.textContent = '重试同步本题';
          }
          submit.onclick = () => void commit(radios.find(input => input.checked)?.value);
          status.before(submit);
        }
        for (const radio of radios) radio.addEventListener('change', () => {
          if (isD1) void commit(radio.value);
          else writeStatus(status, '可修改选择，确认后计入本次复盘。');
        });
        bindPracticeQuestion(card, profileId, sourceTask?.taskId, question,
          isD1 ? (value, persistedMath) => save(value, persistedMath) : null, isD1);
      });
      renderMath(panel);
    }).catch(error => {
      if (!panel.isConnected) return;
      panel.innerHTML = `<p role="status">${esc(error.message || '核验记录读取失败。')}</p>`;
      if (rumination) {
        panel.insertAdjacentHTML('beforeend', btn('开始早读反刍核验', 'data-study-rumination', true));
        panel.querySelector('[data-study-rumination]').addEventListener('click', () => window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded());
      }
    });
  }

  function mountWrongBook(root, state, options) {
    const mount = (extra = []) => window.MingshiV2Modules.Module4Exam.render(root, {
      ...state, wrongBank: [...new Map([...(state.wrongBank || []), ...extra].map(item => [item.qId, item])).values()]
    }, { view: 'wrongbook', subjectKey: options.subjectKey });
    if (!options.profile?.profileId || state.scenePreview) return mount();
    root.innerHTML = '<p role="status">正在读取错题本…</p>';
    const params = new URLSearchParams({ profileId: options.profile.profileId, status: 'stubborn' });
    request(`${art}/wrong-book?${params}`).then(data => {
      if (!root.isConnected) return;
      mount((data.items || []).filter(item => item.origQuestion).map(item => ({
        ...item.origQuestion, qId: item.qId, nodeId: item.manualNodeId, nodeTitle: item.nodeTitle,
        subjectKey: item.subjectKey, wrongCount: item.wrongCount, stage: state.stage
      })));
    }).catch(error => {
      if (!root.isConnected) return;
      writeStatus(root, error.message || '错题本读取失败，请检查网络。');
      const retry = document.createElement('button');
      retry.type = 'button';
      retry.className = 'v2-btn';
      retry.textContent = '重新加载错题本';
      retry.onclick = () => mountWrongBook(root, state, options);
      root.append(retry);
    });
  }

  function render(root, state, options = {}) {
    activeRecognition?.abort?.();
    activeRecognition = null;
    for (const canvas of pads) {
      if (!canvas.isConnected || root.contains(canvas)) {
        canvas.__hwController?.destroy();
        pads.delete(canvas);
      }
    }
    const ui = studyView(state);
    if (options.initialTab && !options.practiceOnly) ui.tab = options.initialTab;
    const scope = state.activeScene === 'weekend_burst' ? (state.sceneSubjects || [])
      : state.lockedStage === 'junior' ? store().getSubjectsForStage(state.stage).map(subject => subject.key) : [];
    const hasEnPass = state.stage !== 'junior' && (!scope.length || scope.includes('en')) && window.MingshiV2Components?.EnglishDailyPass;
    const studyTabs = hasEnPass ? [...tabs, ['en_pass', '英语四项过关']] : tabs;
    const panelId = 'sceneStudyPanel';
    root.innerHTML = `<div class="scene-study">
      ${options.practiceOnly ? '' : group('学练背核验', studyTabs, ui.tab, 'data-study-tab')}<div id="${panelId}"></div>
    </div>`;
    root.querySelectorAll('[data-study-tab]').forEach(button => button.addEventListener('click', () => {
      ui.tab = button.dataset.studyTab;
      render(root, state, { ...options, initialTab: '' });
      root.querySelector(`[data-study-tab="${ui.tab}"]`)?.focus();
    }));
    const panel = root.querySelector(`#${panelId}`);
    if (!options.practiceOnly && ui.tab === 'en_pass' && hasEnPass) {
      return window.MingshiV2Components.EnglishDailyPass.render(panel);
    }
    if (!options.practiceOnly && ui.tab === 'recitation') return mountRecitation(panel, state, ui, options.profile?.profileId, scope);
    if (!options.practiceOnly && ui.tab === 'yesterday') return mountYesterday(panel, state, options, scope);
    if (store().isRuminationRequiredNow?.()) {
      panel.innerHTML = `<section class="v2-card"><h2>今日练习待解锁</h2>
        <p>完成昨日错题重做与默写核验后，可领取今日练习。</p>
        ${btn('打开昨日核验', 'data-study-unlock', true)}</section>`;
      panel.querySelector('[data-study-unlock]').addEventListener('click', () => {
        if (options.practiceOnly) return window.MingshiV2Components.RuminationGate.checkAndPromptIfNeeded();
        ui.tab = 'yesterday';
        render(root, state, { ...options, initialTab: '' });
      });
      return;
    }
    panel.innerHTML = `${options.practiceOnly ? '' : `<div class="scene-actions scene-study-secondary">${btn(ui.wrongBook ? '返回刷题' : '自动错题本', 'data-study-wrong')}</div>`}<div data-study-practice></div>`;
    panel.querySelector('[data-study-wrong]')?.addEventListener('click', () => { ui.wrongBook = !ui.wrongBook; render(root, state, options); });
    const active = panel.querySelector('[data-study-practice]');
    if (!options.practiceOnly && ui.wrongBook) return mountWrongBook(active, state, options);
    if (options.task?.taskId && options.profile?.profileId && !state.scenePreview) {
      active.innerHTML = '<section class="v2-card"><p role="status">正在读取今日任务…</p></section>';
      window.MingshiV2Modules.ModuleScenePlanning.loadSprintDay(options.task.taskId)
        .then(record => { if (active.isConnected) mountSprintPractice(active, state, ui, record); })
        .catch(error => { if (active.isConnected) writeStatus(active, error.message || '今日任务未能加载。'); });
      return;
    }
    options.showPractice?.(active);
  }

  function todayScope(state, subjectKey) {
    const account = api().getSessionAuth?.();
    if (account?.scopedMembership && account.enrolledSubjects?.length) {
      return subjectKey && account.enrolledSubjects.includes(subjectKey) ? [subjectKey] : account.enrolledSubjects;
    }
    return subjectKey ? [subjectKey] : state.lockedStage === 'junior' ? store().getSubjectsForStage(state.stage).map(subject => subject.key) : [];
  }

  function renderTodayRecitation(root, state, { subjectKey, onVerified, compact } = {}) {
    mountRecitation(root, state, studyView(state), '', todayScope(state, subjectKey), { onVerified, compact });
  }

  function prefetchTodayRecitation(state, { subjectKey } = {}) {
    const subjects = recitationSubjects(state, todayScope(state, subjectKey));
    const ui = studyView(state);
    const picked = subjects.find(([key]) => key === ui.recitationSubject) || subjects[0];
    if (picked) return taskCache()?.read(recitationPath(state, picked[0], ui.recitationOffset || 0)).catch(() => {});
  }

  function renderTodayReview(root, state, options) {
    mountYesterday(root, state, options, todayScope(state, state.activeScene === 'weekend_burst' ? state.selectedSubject : undefined));
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleSceneStudy = { render, renderTodayRecitation, prefetchTodayRecitation, renderTodayReview, mountVariantWriting, openYesterday };
})();

;
/* frontend/modules/module-family-report.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const endpoint = '/api/v1/combat/family-report';
  const labels = { weekly: '家长已知晓本周学情', replan: '家长已确认重排方案' };
  const weekdays = ['周一', '周二', '周三', '周四', '周五', '周六', '周日'];
  const points = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
  let reportView;
  let phaseView;

  function scopeFor(state) {
    const account = app()?.getSession?.() || api().getSessionAuth?.();
    const isStudent = account?.role === 'student' && Boolean(account.studentId) && !state.scenePreview;
    const stage = state.stage || 'senior';
    return { stage, isStudent, key: [isStudent ? account.studentId : 'demo', stage, state.sceneCategory].join('/') };
  }

  function demoReport() {
    const day = window.MingshiV2Store.todayShanghaiIso();
    const now = new Date(day + 'T00:00:00Z');
    const weekStart = now.getTime() - ((now.getUTCDay() + 6) % 7) * 86400000;
    const days = weekdays.map((_, index) => {
      const date = new Date(weekStart + 86400000 * index).toISOString().slice(0, 10);
      const future = date > day;
      const planned = index === 0 ? 0 : 8 + index;
      const completed = future || !planned ? 0 : index === 3 ? 8 : planned;
      return { date, planned, completed, future, rate: !future && planned ? Math.round(completed * 100 / planned) : null };
    });
    return {
      title: '家长学情周报', alias: '演示学员', demo: true, week: { start: days[0].date, end: days[6].date },
      subjects: [
        { label: '数学', counts: { green: 12, yellow: 4, red: 2, gray: 8 }, deferred: 3, rate: 46, targetScore: 90 },
        { label: '英语', counts: { green: 10, yellow: 5, red: 2, gray: 5 }, deferred: 1, rate: 45, targetScore: 105 }
      ],
      days, lessonsScheduled: 8, lessonsCompleted: 4,
      weekLessons: [{ number: 4, subject: '数学', completedDate: day, minutes: 120, topics: ['一次函数的图像与性质'] }],
      adjustments: [{ subject: '数学', action: 'catchup', before: 90, after: 90, appliedAt: day, catchupDays: [], deferredNodes: 0 }],
      acknowledgement: {}, recentConfirmations: [], tokens: {}, hasLearningData: true
    };
  }

  function adjustmentText(row) {
    const action = row.action === 'catchup' ? '保目标补齐进度' : '保稳妥降低目标';
    const more = row.catchupDays?.length ? ' · 追赶 ' + row.catchupDays.length + ' 个学习日'
      : row.deferredNodes ? ' · 暂缓 ' + row.deferredNodes + ' 个考点' : '';
    return row.subject + ' · ' + action + ' · ' + row.before + ' → ' + row.after + ' 分' + more + ' · ' + row.appliedAt;
  }

  function shortDate(value) {
    return value?.slice(5).replace('-', '/') || '—';
  }

  function formatAck(token) {
    return new Date(token.recordedAt).toLocaleString('zh-CN', { timeZone: 'Asia/Shanghai', hour12: false,
      year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', fractionalSecondDigits: 3 });
  }

  function receiptChannel(token) {
    return token.recordedBy === 'parent_account' ? '家长账号签字' : '升级前学员账号代录';
  }

  function lightsMarkup(report) {
    const colors = [['gray', '未作答'], ['red', '要重点练'], ['yellow', '待巩固'], ['green', '已掌握']];
    return `<section class="family-block"><h3>各科掌握情况</h3><div class="family-subjects">
      ${report.subjects.map(subject => `<article class="family-subject"><header><strong>${esc(subject.label)}</strong>
        <span>${subject.rate == null ? '暂无有效考点' : '过关 ' + subject.rate + '%'}${subject.targetScore == null ? '' : ' · 目标 ' + subject.targetScore + ' 分'}</span></header>
        <div class="family-light-counts">${colors.map(([color, label]) => `<span><i data-family-light="${color}" aria-hidden="true"></i>${label} ${subject.counts[color]}</span>`).join('')}
          <span>战略暂缓 ${subject.deferred || 0}</span></div>
        <progress value="${subject.rate || 0}" max="100" aria-label="${esc(subject.label)}过关率"></progress>
      </article>`).join('')}
    </div></section>`;
  }

  function dailyMarkup(report) {
    return `<section class="family-block"><h3>每天的学习任务完成了多少</h3>
      <div class="family-days">${report.days.map((day, index) => `<article class="family-day">
        <header><strong>${weekdays[(new Date(day.date).getUTCDay()+6)%7]}</strong><time datetime="${esc(day.date)}">${shortDate(day.date)}</time></header>
        <b>${day.future ? '未到' : day.rate == null ? '—' : day.rate + '%'}</b>
        <span>${day.future ? '待执行' : day.planned ? day.completed + ' / ' + day.planned : '无安排'}</span>
      </article>`).join('')}</div>
    </section>`;
  }

  function lessonsMarkup(report) {
    return `<section class="family-block"><h3>本周已上面授课</h3>
      ${report.weekLessons.length ? `<ul class="scene-node-list family-lessons">${report.weekLessons.map(lesson => `<li>
        <span>${esc(lesson.completedDate)} · ${esc(lesson.subject)} · 第 ${lesson.number} 次 · ${lesson.minutes} 分钟</span>
        <strong>${esc(lesson.topics?.join('、') || '已完成')}</strong>
      </li>`).join('')}</ul>` : '<p class="family-muted">本周暂无已完成的面授课记录。</p>'}
    </section>`;
  }

  function confirmMarkup(ui) {
    const report = ui.report;
    return `<section class="family-block" data-family-confirmations><h3>家长知晓与重排确认</h3>
      ${report.adjustments.length ? `<ul class="family-adjustments">${report.adjustments.map(row => `<li>${esc(adjustmentText(row))}</li>`).join('')}</ul>` : '<p class="family-muted">当前暂无已生成的重排方案。</p>'}
      <p class="family-muted">请家长登录独立账号，在家长端全景学情交付中心确认签字。</p>
      ${Object.entries(labels).map(([kind, label]) => {
        const token = report.acknowledgement[kind];
        return token ? `<p class="family-receipt" data-family-receipt="${kind}"><strong>${label}</strong> · ${esc(token.displayName)} · ${esc(formatAck(token))} · ${receiptChannel(token)}</p>` : '';
      }).join('')}
      ${report.recentConfirmations?.length ? `<details class="family-adjustments"><summary>近期确认记录</summary><ul>${report.recentConfirmations.map(token =>
        `<li>${labels[token.kind]} · ${esc(token.displayName)} · ${esc(formatAck(token))} · ${receiptChannel(token)}</li>`).join('')}</ul></details>` : ''}
    </section>`;
  }

  function reportBody(report) {
    return `${lightsMarkup(report)}${dailyMarkup(report)}${lessonsMarkup(report)}`;
  }

  function reportSubtitle(report) {
    return [report.alias, report.category, report.week.start + ' 至 ' + report.week.end].filter(Boolean).join(' · ');
  }

  function receiptsText(report) {
    return Object.entries(labels).flatMap(([kind, label]) => {
      if (kind === 'replan' && !report.adjustments.length) return [];
      const saved = report.acknowledgement[kind];
      return [saved ? label + ' · ' + saved.displayName + ' · ' + formatAck(saved) + ' · ' + receiptChannel(saved) : label + ' · 待签字'];
    });
  }

  function phaseResultLines(report) {
    return (report.phaseScores || []).map(grade => `${grade.number ? `第 ${grade.number} 阶段` : '历史阶段'} · ${grade.subject} · ${grade.verification?'教师复核':'学生自评，待核对'} · ${grade.score} / ${grade.maxScore} 分 · ${formatAck(grade)}`);
  }

  function clearedTopicsText(count) {
    if (count == null) return '完成练习后，这里会更新本周进展。';
    if (count === 0) return '本周还没有薄弱考点通过练习。';
    return `本周有 ${count} 个原来薄弱的考点通过了练习。`;
  }

  function targetScoreText({ subject, currentScore, targetScore }) {
    const remaining = targetScore - currentScore;
    return `${subject}预计 ${points.format(currentScore)} 分，目标 ${points.format(targetScore)} 分，` +
      (remaining > 0 ? `还差 ${points.format(remaining)} 分。` : '预计已达到目标。');
  }

  function progressLines(report) {
    if (!Array.isArray(report.targetProgress)) return [];
    return [clearedTopicsText(report.weeklyClearedRedCount), ...report.targetProgress.map(targetScoreText)];
  }

  function printReport(report) {
    api().printHtmlDocument({
      title: report.title, subtitle: reportSubtitle(report), htmlBody:
        `${progressLines(report).map(line => `<p>${esc(line)}</p>`).join('')}
          <p>累计已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次两小时面授课</p>${reportBody(report)}
          ${report.phaseScores ? `<section class="family-block"><h3>阶段全真模考成绩单</h3>${phaseResultLines(report).map(text => `<p>${esc(text)}</p>`).join('')}</section>` : ''}
          <section class="family-block"><h3>家长知晓与重排确认</h3>
          ${[...report.adjustments.map(adjustmentText), ...receiptsText(report)].map(text => `<p>${esc(text)}</p>`).join('')}</section>`
    });
  }

  function pngRows(report) {
    const block = (label, lines) => [{ text: label, color: '#125c56', weight: 'bold', size: 36, gap: 27 },
      ...lines.map(text => ({ text, color: '#162d31', weight: 'normal', size: 29, gap: 8 }))];
    const progress = progressLines(report);
    return [
      { text: report.title, color: '#162d31', weight: 'bold', size: 55, gap: 0 },
      { text: reportSubtitle(report), color: '#506267', weight: 'normal', size: 30, gap: 14 },
      ...(progress.length ? block('本周进展和提分目标', progress) : []),
      ...block('各科掌握情况', report.subjects.map(({ label, counts, rate, deferred }) =>
        `${label} 未作答 ${counts.gray} · 要重点练 ${counts.red} · 待巩固 ${counts.yellow} · 已掌握 ${counts.green} · 暂缓 ${deferred || 0}${rate == null ? '' : ' · 过关 ' + rate + '%'}`)),
      ...block('每天的学习任务完成了多少', report.days.map((day, index) => `${weekdays[(new Date(day.date).getUTCDay()+6)%7]} ${shortDate(day.date)}   ${day.future ? '未到' :
        day.rate == null ? '无安排' : day.rate + '%（' + day.completed + ' / ' + day.planned + '）'}`)),
      ...block('两小时面授课', [`累计已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次`,
        ...report.weekLessons.map(lesson => `${lesson.completedDate} · ${lesson.subject}第 ${lesson.number} 次 · ${lesson.topics?.join('、') || '已完成'}`)]),
      ...(report.phaseScores ? block('阶段全真模考成绩单', phaseResultLines(report)) : []),
      ...block('家长知晓与重排确认', [...report.adjustments.map(adjustmentText), ...receiptsText(report)])
    ];
  }

  async function downloadImage(report, { preview = false } = {}) {
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    const ctx = canvas.getContext('2d');
    const rows = pngRows(report).map(row => {
      const font = `${row.weight} ${row.size}px "Microsoft YaHei",system-ui,sans-serif`;
      ctx.font = font;
      const lines = [''];
      for (const char of row.text) {
        if (ctx.measureText(lines.at(-1) + char).width > 940) lines.push(char);
        else lines[lines.length - 1] += char;
      }
      return { ...row, lines, font };
    });
    const spacing = row => Math.ceil(row.size * 1.5);
    canvas.height = 122 + rows.reduce((size, row) => size + row.gap + spacing(row) * row.lines.length, 0);
    ctx.fillStyle = '#f8faf7';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = '#16675d';
    ctx.fillRect(0, 0, canvas.width, 16);
    let y = 54;
    ctx.textBaseline = 'top';
    for (const row of rows) {
      y += row.gap;
      ctx.font = row.font;
      ctx.fillStyle = row.color;
      for (const line of row.lines) {
        ctx.fillText(line, 70, y);
        y += spacing(row);
      }
    }
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
    if (!blob) throw new Error('浏览器未能生成长图。');
    const url = URL.createObjectURL(blob);
    const link = Object.assign(document.createElement('a'), { href: url, download: `${report.title}_${report.week.start}.png` });
    const wechat = window.MingshiDownloads?.isWechatBrowser?.();
    if (preview || wechat) {
      const dialog = document.createElement('dialog');
      dialog.className = 'account-dialog family-poster';
      dialog.setAttribute('aria-label', '提分战报长图');
      const image = Object.assign(document.createElement('img'), { src: url, alt: '本周提分战报长图' });
      const heading = document.createElement('p');
      heading.textContent = wechat ? '微信内可以长按图片保存或转发。' : '保存图片后即可在微信中转发。';
      const close = Object.assign(document.createElement('button'), { className: 'v2-btn v2-btn-sm', type: 'button', textContent: '关闭' });
      close.addEventListener('click', () => dialog.close());
      link.className = 'v2-btn v2-btn-primary v2-btn-sm';
      link.textContent = '下载 PNG 长图';
      dialog.append(close, heading);
      if (!wechat) dialog.append(link);
      dialog.append(image);
      dialog.addEventListener('close', () => { URL.revokeObjectURL(url); dialog.remove(); }, { once: true });
      document.body.append(dialog);
      dialog.showModal();
      return;
    }
    document.body.append(link);
    link.click();
    setTimeout(() => { URL.revokeObjectURL(url); link.remove(); }, 1500);
  }

  function redrawReport(ui) {
    if (!ui.root?.isConnected) return;
    const report = ui.report;
    ui.root.innerHTML = `<section class="v2-card family-card" data-family-report>
      <header class="family-report-header"><div><h2 class="v2-card-title">家长端全景学情战报</h2>
      ${report ? `<p>${esc(reportSubtitle(report))}</p>` : ''}</div>
      ${ui.isStudent ? `<button type="button" class="v2-btn v2-btn-sm" data-family-refresh${ui.loading ? ' disabled' : ''}>刷新周报</button>` : ''}</header>
      ${ui.message ? `<p class="notice-box" role="status">${esc(ui.message)}</p>` : ''}
      ${report ? `<p class="family-lesson-banner">两小时面授课 <strong>已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次</strong></p>
        ${!report.hasLearningData ? '<p class="family-muted">保存学习计划或完成一次练习，周报将自动填入真实进度。</p>' : ''}
        ${reportBody(report)}${confirmMarkup(ui)}
        <div class="scene-actions family-actions">
          <button type="button" class="v2-btn v2-btn-primary" data-family-image${!report.hasLearningData ? ' disabled' : ''}>保存周报长图</button>
          <button type="button" class="v2-btn" data-family-print>打印周报</button>
          ${ui.isStudent ? `<button type="button" class="v2-btn" data-family-word${ui.exporting || !report.hasLearningData ? ' disabled' : ''}>${ui.exporting ? '正在归档…' : '导出 Word 周报'}</button>` : ''}
        </div>` : !ui.message ? '<p role="status">正在读取本周学情…</p>' : ''}
    </section>`;
    const root = ui.root;
    root.querySelector('[data-family-refresh]')?.addEventListener('click', () => loadReport(ui, true));
    root.querySelector('[data-family-image]')?.addEventListener('click', () => downloadImage(report)
      .catch(error => app()?.toast?.(error.message, 'warn')));
    root.querySelector('[data-family-print]')?.addEventListener('click', () => printReport(report));
    root.querySelector('[data-family-word]')?.addEventListener('click', async () => {
      ui.exporting = true;
      redrawReport(ui);
      try {
        await api().downloadFamilyReport({ stage: ui.stage }, `家长学情周报_${report.week.start}.docx`);
        app()?.toast?.('已归档至我的下载。', 'success');
      } catch (error) { ui.message = error.message; }
      finally { ui.exporting = false; redrawReport(ui); }
    });
  }

  async function loadReport(ui, refresh = false) {
    if (ui.loading) return;
    ui.loading = true;
    if (refresh) ui.message = '';
    redrawReport(ui);
    try {
      const { report } = await api().requestJson(endpoint + '?' + new URLSearchParams({ stage: ui.stage }));
      ui.report = report;
    } catch (error) {
      ui.message = error.message || '周报暂未读取，请重试。';
    } finally {
      ui.loading = false;
      ui.loadedAt = Date.now();
      redrawReport(ui);
    }
  }

  function render(root, state) {
    if (!root) return;
    const scope = scopeFor(state);
    if (reportView?.key !== scope.key) {
      reportView = { ...scope, report: scope.isStudent ? null : demoReport(), loadedAt: 0 };
    }
    reportView.root = root;
    redrawReport(reportView);
    if (scope.isStudent && Date.now() - reportView.loadedAt > 8000) void loadReport(reportView);
  }

  async function loadPhaseMocks(ui) {
    if (ui.loading) return;
    ui.loading = true;
    ui.message = '';
    redrawPhaseMocks(ui);
    try { ui.data = await api().requestJson(endpoint + '/phase-mocks?' + new URLSearchParams({ stage: ui.stage })); }
    catch (error) { ui.message = error.message || '阶段检测卷未能读取。'; }
    finally { ui.loading = false; ui.loadedAt = Date.now(); redrawPhaseMocks(ui); }
  }

  async function openPhasePaper(ui, checkpoint, part) {
    if (ui.opening) return;
    ui.opening = true;
    ui.message = '';
    redrawPhaseMocks(ui);
    try {
      const questions = await Promise.all(part.questionIds.map(async (qId, index) => {
        const params = new URLSearchParams({ stage: ui.stage, subjectKey: part.key, qId });
        const { question } = await api().requestJson('/api/qbank/question?' + params);
        return { ...question, no: String(index + 1), options: (question.options || []).map(option =>
          typeof option === 'string' ? option : String(option.label || option.text || '')), nodeId: question.manualNodeId,
          nodeTitle: question.manualNodeTitle || '阶段考点' };
      }));
      const title = '第 ' + checkpoint.number + ' 阶段 · ' + part.label + '检测卷';
      ui.onStartPaper?.();
      ui.paper = {
        title, stage: ui.stage, subjectKey: part.key, examType: 'stage_mock', questions,
        saveGrading: async results => {
          const { grade } = await api().requestJson(endpoint + '/phase-mocks/self-check', {
            method: 'POST', body: {studentId:ui.state.studentId, stage: ui.stage, checkpointId: checkpoint.id,
              subjectKey:part.key,expectedVersion:part.grade?.recordedAt||'',
              marks:results.map(q=>({questionId:q.qId,selfMark:q.isCorrect?'right':'wrong'})) }
          });
          part.grade = grade;
          if (ui.data) {
            const current = ui.data.checkpoints.find(entry => entry.id === checkpoint.id)?.parts.find(entry => entry.key === part.key);
            if (current) current.grade = grade;
          }
          return grade;
        }
      };
    } catch (error) { ui.message = error.message; }
    finally { ui.opening = false; redrawPhaseMocks(ui); }
  }

  function redrawPhaseMocks(ui) {
    const root = ui.root;
    if (!root?.isConnected) return;
    const data = ui.data;
    root.innerHTML = `<section class="v2-card family-card" data-family-phase>
      <header class="family-report-header"><div><h3 class="v2-card-title">四次面授阶段检测</h3>
      <p>${!ui.isStudent ? '每完成 4 次两小时面授课，开放对应考点的阶段检测卷。' : data
        ? '已完成 ' + data.completedLessons + ' 次面授课 · 距下阶段检测还差 ' + data.remainingForNext + ' 次'
        : ui.loading ? '正在读取已上课次…' : '完成 4 次两小时面授课后开放对应检测卷。'}</p></div>
        ${ui.isStudent && !ui.paper ? `<button type="button" class="v2-btn v2-btn-sm" data-family-mock-refresh${ui.loading || ui.opening ? ' disabled' : ''}>刷新课次</button>` : ''}
      </header>
      ${ui.message ? `<p class="notice-box" role="status">${esc(ui.message)}</p>` : ''}
      ${ui.paper ? '<button type="button" class="v2-btn v2-btn-sm" data-family-mock-close>返回阶段检测列表</button><div data-family-mock-paper></div>'
        : data?.checkpoints.length ? `<div class="family-checkpoints">${[...data.checkpoints].reverse().map(checkpoint =>
          `<article class="family-checkpoint"><h4>第 ${checkpoint.number} 阶段 · 第 ${checkpoint.firstLesson}–${checkpoint.lastLesson} 次面授</h4>
            ${checkpoint.parts.map(part => `<div><span>${esc(part.label)} · ${part.questionIds.length} 题${part.uncoveredNodes ? ' · ' + part.uncoveredNodes + ' 个考点暂无题' : ''}
              ${part.grade ? ` · <strong>${part.grade.gradingMode==='teacher_verified'?'教师复核':'学生回填，待复核'} ${part.grade.score} / ${part.grade.maxScore}</strong>` : ''}</span>
              <button type="button" class="v2-btn v2-btn-sm" data-family-open-mock="${esc(checkpoint.id)}" data-family-subject="${esc(part.key)}"
                ${part.questionIds.length && !ui.opening&&part.grade?.gradingMode!=='teacher_verified' ? '' : 'disabled'}>${ui.opening ? '组卷中…' : part.grade?.gradingMode==='teacher_verified'?'教师已核验':part.grade?'修订回填':'打开阶段检测卷'}</button></div>`).join('')}
          </article>`).join('')}</div>` : ''}
    </section>`;
    root.querySelector('[data-family-mock-refresh]')?.addEventListener('click', () => loadPhaseMocks(ui));
    root.querySelector('[data-family-mock-close]')?.addEventListener('click', () => { ui.paper = null; redrawPhaseMocks(ui); });
    for (const button of root.querySelectorAll('[data-family-open-mock]')) {
      button.addEventListener('click', () => {
        const checkpoint = data.checkpoints.find(entry => entry.id === button.dataset.familyOpenMock);
        const part = checkpoint?.parts.find(entry => entry.key === button.dataset.familySubject);
        if (part) void openPhasePaper(ui, checkpoint, part);
      });
    }
    if (ui.paper) {
      const exam = window.MingshiV2Modules.Module4Exam;
      exam.render(root.querySelector('[data-family-mock-paper]'), ui.state, { view: 'targeted', paper: ui.paper });
      app()?.renderMath?.(root);
    }
  }

  function renderPhaseMocks(root, state, { onStartPaper } = {}) {
    if (!root) return;
    const scope = scopeFor(state);
    if (phaseView?.key !== scope.key) phaseView = { ...scope, loadedAt: 0 };
    phaseView.root = root;
    phaseView.state = state;
    phaseView.onStartPaper = onStartPaper;
    redrawPhaseMocks(phaseView);
    if (scope.isStudent && !phaseView.paper && Date.now() - phaseView.loadedAt > 8000) void loadPhaseMocks(phaseView);
  }

  function closePhasePaper() {
    if (!phaseView?.paper) return;
    phaseView.paper = null;
    redrawPhaseMocks(phaseView);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleFamilyReport = { render, renderPhaseMocks, closePhasePaper, reportBody, reportSubtitle,
    printReport, downloadImage, formatAck, adjustmentText, demoReport, clearedTopicsText, targetScoreText };
})();


;
/* frontend/components/growth-report.js */
// Two presentations of the same evidence. The case export is built from an
// allowlist of numeric aggregates; it never clones or redacts the live page.
(() => {
  'use strict';
  const subjects={math:'数学',cn:'语文',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const num=value=>Number.isFinite(value)?String(Math.round(value*10)/10):'—';
  const rate=(n,d)=>d?num(100*n/d)+'%':'暂无数据';
  const change=n=>n===0?'持平':Number.isFinite(n)?(n>0?'上升 ':'下降 ')+num(Math.abs(n))+' 个百分点':'缺少可比数据';
  function chart(before,after){
    return `<div class="growth-chart" aria-label="同难度阶段卷得分率" role="group">${[['上一次',before],['本次',after]].map(([name,grade])=>`
      <div><span>${name}</span><progress aria-label="${name}同难度阶段卷得分率" value="${num(grade.rate)}" max="100"></progress>
      <strong>${num(grade.rate)}%</strong></div>`).join('')}</div>`;
  }
  function renderSubject(row){
    const {latest,comparison:pair,projected:project}=row;
    const days=row.independent||[];
    const detail=grade=>`${escape(grade.date)} · ${escape(grade.kind)} · ${escape(grade.source)}${grade.minutes?' · 限时 '+num(grade.minutes)+' 分钟':''}`;
    const topics=grade=>grade.topics?.length?'覆盖 '+grade.topics.map(escape).join('、'):'';
    const previous=days.at(-2),current=days.at(-1);
    const describe=d=>escape(d.date)+'　'+num(d.correct)+' / '+num(d.total)+' 题 · '+rate(d.correct,d.total);
    return `<article class="growth-subject" data-growth-subject="${escape(row.key)}">
      <h3>${escape(subjects[row.key]||row.label)}</h3>
      <div class="growth-figures">
        <section><h4>当前实测 · 本次卷面</h4>${latest?`<strong>${num(latest.score)} / ${num(latest.max)} 分</strong>
          <p>${detail(latest)}</p><p>${escape(latest.label)}${latest.count?' · 本卷共 '+num(latest.count)+' 题，仅代表本次样本。':''}</p>`:'<p>暂无已核验试卷。完成限时卷并由教师核对原卷后显示。</p>'}
          ${row.pending?`<p>学生回填 ${num(row.pending)} 份待核对，不计入实测。</p>`:''}</section>
        <section><h4>预计提升空间</h4>${project?`<strong>距规划目标约 ${num(project.gap)} 分</strong>
          <p>${project.max?'按 '+num(project.max)+' 分制，':''}规划估计 ${num(project.estimate)} 分，目标 ${num(project.target)} 分。差距按整科计划估计，实际变化以复测为准。</p>`:
          '<p>暂无同周期规划估计。设定目标并更新学习进度后显示。</p>'}</section>
      </div>
      <section class="growth-series"><h4>同难度阶段卷</h4>
      ${pair?`<strong>${change(pair.delta)}</strong>
        ${chart(pair.before,pair.after)}
        <p>${escape(pair.before.date)} 与 ${escape(pair.after.date)} · 每卷 ${num(pair.after.count)} 题 · 限时 ${num(pair.after.minutes)} 分钟 · ${escape(pair.after.label)}</p>
        <details><summary>核对试卷范围与可比条件</summary>
          <p>前卷 · ${topics(pair.before)||'暂无考点名称'}</p><p>后卷 · ${topics(pair.after)||'暂无考点名称'}</p>
          <p>按题库难度标签、题型组合、题量、满分和限时匹配，排除重复题和同日重做。各卷考点可能不同，结果只反映两次卷面得分率变化。</p></details>`:
        '<p>还没有两份可比阶段卷。同科需有两次独立限时核验，每卷至少两题，题量、题型与难度组合、满分、限时相同，并排除重题。</p>'}
      </section>
      <section class="growth-series"><h4>隔日独立新题</h4>
      ${current?`<strong>${num(row.independentCorrect)} / ${num(row.independentTotal)} 题 · ${rate(row.independentCorrect,row.independentTotal)}</strong>
        <p>最近一次　${describe(current)}</p>${previous?`<p>上一次　${describe(previous)}</p>`:''}
        <p>按近期复测记录去重，排除当天练习、重复题、不确定作答和未核验自评。单题正确不足以认定稳定掌握。</p>
        ${days.length>2?`<details><summary>查看最近 ${days.length} 个复测日</summary><ol>${[...days].reverse().map(d=>`<li>${describe(d)}</li>`).join('')}</ol></details>`:''}`:
        '<p>尚无可核验的隔日新题。完成首练或收到变式任务后，在下一个复测日独立作答。</p>'}
      </section></article>`;
  }

  function render(report,{allowExport=false}={}){
    const data=report.growth||{},rows=data.subjects||[];
    const enough=rows.some(row=>row.latest||row.independentTotal);
    return `<section class="workbench-card growth-archive" data-growth-archive aria-labelledby="growth-heading" tabindex="-1">
      <header><div><h2 id="growth-heading">阶段成长档案</h2><p>${escape(report.alias||'学员')}${data.through?' · 截至 '+escape(data.through):''}</p></div>
        ${allowExport?`<button type="button" data-growth-export class="v2-btn" ${enough?'':'disabled'}>导出脱敏案例</button>`:''}</header>
      <p role="status" data-export-notice>${allowExport?(enough?'本机生成，只含学科和汇总结果。对外展示前请取得学生及监护人同意。':'有已核验的卷面或隔日新题后可导出。'):''}</p>
      <div class="growth-layout">${rows.map(renderSubject).join('')||'<p>暂无可比较的记录。完成一次独立复测或提交阶段卷供老师核对后，在这里查看变化。</p>'}</div>
    </section>`;
  }

  function anonymized(growth) {
    const items=[];
    for(const row of growth?.subjects||[]){
      if(!Object.hasOwn(subjects,row.key)||!(row.latest||row.independentTotal))continue;
      const current=row.latest,pair=row.comparison;
      items.push(`<section><h2>${subjects[row.key]}</h2>
        <h3>最近实测</h3><p>${current?num(current.score)+' / '+num(current.max)+' 分，得分率 '+num(current.rate)+'%':'暂无已核验试卷'}</p>
        <h3>同难度阶段卷</h3>${pair?`<p>前卷 ${num(pair.before.rate)}%　后卷 ${num(pair.after.rate)}%　${change(pair.delta)}</p>
          ${chart(pair.before,pair.after)}<p>每卷 ${num(pair.after.count)} 题，限时 ${num(pair.after.minutes)} 分钟。</p>`:'<p>样本尚不可比。</p>'}
        <h3>隔日独立新题</h3><p>${row.independentTotal?num(row.independentCorrect)+' / '+num(row.independentTotal)+' 题，正确率 '+rate(row.independentCorrect,row.independentTotal):'尚无隔日独立新题记录。'}</p>
        <h3>预计提升空间</h3><p>${row.projected?'规划估计距目标约 '+num(row.projected.gap)+' 分。此项为规划差距，不能作为已经提高的分数。':'未纳入预测。'}</p></section>`);
    }
    if(!items.length)return '';
    return `<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'">
      <title>阶段学习案例</title><style>
      *{box-sizing:border-box}body{background:#faf9f6;color:#172c3c;font:16px/1.65 system-ui,sans-serif;margin:32px auto;max-width:800px;padding:0 18px}
      h1{font-size:26px}h2{font-size:21px;color:#174d45;margin:0}h3{font-size:16px;margin:14px 0 0}p{margin:4px 0}
      section{padding:22px;margin:18px 0;background:white;border-top:2px solid #174d45;break-inside:avoid}
      .growth-chart>div{display:grid;grid-template-columns:62px 1fr 63px;align-items:center;gap:9px}progress{width:100%;accent-color:#174d45}
      @page{size:A4;margin:18mm}@media print{body{background:white;margin:0;padding:0}section{padding:12px 0}}
      </style><body><h1>阶段学习案例</h1><p>只纳入已核验的成绩。阶段卷按题量、题型、难度标签、满分和限时匹配，排除同日与重复题。</p>
      ${items.join('')}<p>统计反映本次练习样本，不能据此推断升学考试分数。对外展示前须取得学生及监护人同意。</p></body></html>`;
  }

  function download(growth){
    const html=anonymized(growth);
    if(!html)throw Error('暂无可导出的实测样本。');
    const url=URL.createObjectURL(new Blob([html],{type:'text/html;charset=utf-8'}));
    const a=document.createElement('a');
    a.href=url;a.download='阶段学习案例-脱敏版.html';a.hidden=true;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(url),30000);
  }
  window.MrxuGrowth={render,anonymized,download};
})();

;
/* frontend/modules/module-parent-portal.js */
(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const app = () => window.MingshiV2App;
  const family = () => window.MingshiV2Modules.ModuleFamilyReport;
  const study = () => window.MingshiV2Components?.ParentStudyReport;
  const esc = value => api().escapeHtml(value);
  const endpoint = '/api/parent';
  const signLabels = { weekly: '学情周报', replan: '已生效重排方案', lag: '逾期处置选择', phase: '阶段模考成绩' };
  const decisionLabels = { catchup: '保目标 · 补齐进度', lower: '保稳妥 · 申请教务审核降分' };
  let view;

  function getAccount() { return app()?.getSession?.() || api().getSessionAuth?.(); }

  function isCurrent(ui) {
    const account = getAccount();
    return view === ui && ui.root?.isConnected && account?.role === (ui.demo ? 'admin' : 'parent') &&
      (ui.root.dataset?.activeModule ?? 'parent') === 'parent' &&
      (account.accountId || account.studentId) === ui.owner;
  }

  function demoData() {
    const base = family().demoReport();
    const pendingReplan = [{ subject: '数学', targetScore: 90, forecastScore: 84, overdueDays: 2 }];
    return { ...base, completedLessons: base.weekLessons, pendingReplan, tokens: { weekly: 'sample-weekly', replan: 'sample-replan', lag: 'sample-lag' },
      weeklyGains: { since: base.week.start, through: base.week.end, greenCount: 4, yellowCount: 2, clearedRedCount: 4,
        cumulativeGreenPercent: 56, summary: '本周有 4 个考点达到绿灯标准，另有 2 个课堂已懂。下周优先练熟 2 个待练考点。'},
      weeklyClearedRedCount: 4, targetProgress: [{ subject: '数学', startScore: 60, currentScore: 84, targetScore: 90 }],
      phaseScores: [{ number: 1, subject: '数学', score: 84, maxScore: 100, recordedAt: new Date().toISOString(), snapshotId: 'sample-score' }],
      parentAcknowledgement: {}, signatureHistory: [] };
  }

  function receiptMarkup(entry) {
    if (!entry) return '';
    return `<p class="family-receipt" data-parent-receipt="${esc(entry.kind)}"><strong>已签字</strong> · ${esc(entry.displayName)} · ${esc(family().formatAck(entry))}
      ${entry.decision !== 'read' ? ' · ' + esc(decisionLabels[entry.decision]) : ''}</p>`;
  }

  function signatureForm(ui, kind, snapshot, saved) {
    if (saved) return receiptMarkup(saved);
    if (!snapshot || (!ui.demo && getAccount()?.membershipStatus === 'archived')) return '';
    const disabled = ui.saving ? ' disabled' : '';
    return `<form class="family-ack-form parent-signature" data-parent-sign="${kind}" data-snapshot="${esc(snapshot)}">
      ${kind === 'lag' ? `<fieldset${disabled}><legend>请选择重排方案</legend>${Object.entries(decisionLabels).map(([key, label]) =>
        `<label><input type="radio" name="decision" value="${key}" required> ${esc(label)}</label>`).join('')}</fieldset>` : ''}
      <label><input type="checkbox" name="confirmed" required${disabled}> 已核对此${signLabels[kind]}</label>
      <button type="submit" class="v2-btn v2-btn-primary v2-btn-sm"${disabled}>家长知晓并确认签字</button>
    </form>`;
  }

  function lessonsMarkup(report) {
    return `<details class="family-block parent-completed"><summary>查看累计已上课次明细（${report.lessonsCompleted} 次）</summary>
      ${report.completedLessons?.length ? `<ul class="scene-node-list family-lessons">${report.completedLessons.map(lesson => `<li>
        <span>${esc(lesson.completedDate)} · ${esc(lesson.subject)} · 第 ${lesson.number} 次 · ${lesson.minutes} 分钟</span>
        <strong>${esc(lesson.topics?.join('、') || '已完成')}</strong>
      </li>`).join('')}</ul>` : '<p>暂无出勤明细。</p>'}</details>`;
  }

  function gradesMarkup(ui, report) {
    return `<section class="family-block" data-parent-phase-scores><h3>阶段全真模考成绩单</h3>
      ${report.phaseScores.length ? `<div class="family-checkpoints">${report.phaseScores.map(grade => `<article class="family-checkpoint">
        <h4>${grade.number ? `第 ${grade.number} 阶段` : '历史阶段'} · ${esc(grade.subject)}</h4><p><strong>${grade.verification?'教师复核':'学生回填，待复核'} · ${grade.score} / ${grade.maxScore} 分</strong> · ${esc(family().formatAck(grade))}</p>
        ${grade.verification?`<p>限时 ${esc(grade.verification.minutes)} 分钟 · ${esc(grade.verification.profile?.join('、')||'难度待核对')}</p>`:'<p>此项只表示已收到自评，未纳入实测成绩。</p>'}
        ${signatureForm(ui, 'phase', grade.snapshotId, grade.acknowledgement)}</article>`).join('')}</div>` : '<p>暂无出分记录。</p>'}
    </section>`;
  }

  function reportIdentity(report) {
    const week=report.week;
    if (!week?.start||!report.tokens.weekly) return '';
    const taught=report.teachingSummary;
    return `<div class="family-version" data-report-identity><strong>${esc(report.alias)} · ${esc(report.periodTitle||'周报')}</strong>
      <p>${esc(week.start)} 至 ${esc(week.end)} · 版本 ${esc(report.tokens.weekly.slice(0,10))}</p>
      ${taught?`<p>本次按教学周签收。对应自然周 ${esc(report.naturalWeek.start)} 至 ${esc(report.naturalWeek.end)}。</p>
        <p>${taught.daysPlanned?`出勤过关 ${taught.daysCompleted} / ${taught.daysPlanned} 天`:'本周暂无排期'} · ${taught.exam?.completed?`周考已出分 ${taught.exam.completed} 科`:'等待周考成绩'}</p>`:''}
      ${report.weeklyGains?.latestComment?.text?`<p>教师简评　${esc(report.weeklyGains.latestComment.text)}</p>`:''}
      </div>`;
  }

  function confirmationsMarkup(ui, report) {
    const current = report.parentAcknowledgement;
    const pending = Object.entries(report.tokens).filter(([kind]) => !current[kind]).length + report.phaseScores.filter(item => !item.acknowledgement).length;
    return `<section class="workbench-card parent-confirmations" data-parent-confirmations><h2>今日需家长在线确认签字事项</h2>
      <p><strong>${pending}</strong> 项待确认${report.phaseScores.some(item => !item.acknowledgement) ? ' · 模考成绩可在下方签字' : ''}</p>
      ${report.pendingReplan?.length ? `<details class="parent-pending-replan" data-parent-pending-replan><summary>${current.lag ? '查看已确认的逾期处置' : '进度逾期 · 选择处置方案'}</summary>
        <ul>${report.pendingReplan.map(row => `<li>${esc(row.subject)} · 逾期 ${row.overdueDays} 天 · 目标 ${row.targetScore} 分 · 当前预计 ${row.forecastScore} 分</li>`).join('')}</ul>
        <p>签字会记录方案选择。目标分调整由教务审核。</p>${signatureForm(ui, 'lag', report.tokens.lag, current.lag)}
      </details>` : ''}
      ${report.adjustments?.length ? `<article><h4>已生效的重排方案</h4><ul>${report.adjustments.map(row => `<li>${esc(family().adjustmentText(row))}</li>`).join('')}</ul>
        ${signatureForm(ui, 'replan', report.tokens.replan, current.replan)}</article>` : ''}
      ${report.tokens.weekly ? `<article data-parent-weekly-sign tabindex="-1"><h4>学情周报</h4>${reportIdentity(report)}${signatureForm(ui, 'weekly', report.tokens.weekly, current.weekly)}</article>` : ''}
      ${report.signatureHistory?.length ? `<details><summary>我的签字记录（${report.signatureHistory.length} 条）</summary><ul>
        ${report.signatureHistory.map(entry => `<li>${esc(signLabels[entry.kind])}${entry.periodStart?' · '+esc(entry.periodStart)+' 起 · 版本 '+esc(entry.snapshotId.slice(0,10)):''} · ${esc(family().formatAck(entry))}${entry.decision !== 'read' ? ' · ' + esc(decisionLabels[entry.decision]) : ''}
          ${entry.phase ? ` · ${esc(entry.phase.subject)} ${entry.phase.score} / ${entry.phase.maxScore} 分` : ''}</li>`).join('')}
      </ul></details>` : ''}
    </section>`;
  }

  function scoreSummary(report) {
    const lanes = report.targetProgress || [];
    const target = lane => {
      const percent = Math.max(0, Math.min(100, Math.round(100 * lane.currentScore / lane.targetScore)));
      return `<div class="parent-target"><span>${esc(family().targetScoreText(lane))}</span>
        <progress max="100" value="${percent}" aria-label="${esc(lane.subject)}目标分进度"></progress></div>`;
    };
    const total = lanes.reduce((sum, lane) => ({ subject: '已规划学科', currentScore: sum.currentScore + lane.currentScore,
      targetScore: sum.targetScore + lane.targetScore }), { currentScore: 0, targetScore: 0 });
    const targets = lanes.length > 1 ? target(total) + `<details class="parent-target-breakdown"><summary>查看各科目标分</summary>${lanes.map(target).join('')}</details>`
      : lanes.map(target).join('');
    return `<section class="workbench-card"><h2>本周孩子学得怎样</h2>
      <p>${esc(family().clearedTopicsText(report.weeklyClearedRedCount))}</p>
      <h3 class="parent-target-heading">规划估计与目标分</h3>${targets || '<p>确认现在的水平和目标分后，这里会显示进度。</p>'}</section>`;
  }

  function growthMarkup(ui,report){
    if(!window.MrxuGrowth?.render)return '';
    return window.MrxuGrowth.render(report,{allowExport:!ui.demo&&getAccount()?.role==='parent'&&
      getAccount()?.membershipStatus!=='archived'&&ui.selected===report.studentId});
  }

  async function exportGrowth(ui,trigger){
    const {report,selected,version}=ui;
    if(ui.demo||!isCurrent(ui)||!selected||report?.studentId!==selected||ui.busy||trigger.disabled)return;
    const status=trigger.closest('[data-growth-archive]').querySelector('[data-export-notice]');
    const live=()=>trigger.isConnected&&isCurrent(ui)&&ui.version===version&&ui.selected===selected&&ui.report===report;
    trigger.disabled=true;
    status.textContent='正在核对绑定关系和当前报告…';
    try{
      const query=new URLSearchParams({studentId:selected,periodStart:report.week.start});
      const {report:fresh}=await api().requestJson(endpoint+'/report?'+query,{upgradeOnLocked:false});
      if(!live())return;
      if(fresh.studentId!==selected||fresh.week.start!==report.week.start||
        JSON.stringify(fresh.growth)!==JSON.stringify(report.growth)){
        status.textContent='孩子、周期或阶段记录已更新，请刷新报告后重新导出。';return;
      }
      window.MrxuGrowth.download(fresh.growth);
      status.textContent='已生成本地脱敏案例。未上传或公开，请在对外展示前核对并取得同意。';
    }catch(e){if(live())status.textContent='未能核对当前绑定和档案。请刷新后再导出。';}
    finally{if(live())trigger.disabled=false;}
  }

  function gainsMarkup(gains) {
    if (!gains) return '';
    const contactText = '联系专属老师扩科 / 续期';
    const advisor = gains.advisor?.url;
    return `<section class="parent-weekly-gains" aria-labelledby="parentWeeklyGainsTitle">
      <h2 id="parentWeeklyGainsTitle">本周提分战报</h2>
      <p>${esc(gains.summary)}</p>
      <dl class="parent-gain-metrics">
        <div><dt>本周达到绿灯标准</dt><dd>${Number(gains.greenCount)} 个</dd></div>
        <div><dt>课堂已懂待练</dt><dd>${Number(gains.yellowCount)} 个</dd></div>
        <div><dt>当前绿灯占比</dt><dd>${Number(gains.cumulativeGreenPercent)}%</dd></div>
      </dl>
      <div class="parent-lesson-comment"><strong>老师最新课后学情简评</strong>
        <p>${esc(gains.latestComment?.text || '老师提交结课简评后会显示在这里。')}</p>
        ${gains.latestComment ? `<small>${esc(gains.latestComment.subject || '面授课')} · ${esc(family().formatAck(gains.latestComment))}</small>` : ''}
      </div>
      <div class="scene-actions"><button class="v2-btn" type="button" data-parent-gain-poster>生成本周提分打卡海报</button>
        ${advisor ? `<a class="v2-btn v2-btn-primary" href="${esc(advisor)}" target="_blank" rel="noopener noreferrer">${contactText}</a>`
          : `<button class="v2-btn v2-btn-primary" type="button" data-offline-enrollment>${contactText}</button>`}
      </div><p role="status" data-parent-poster-status></p>
    </section>`;
  }

  async function openGainsPoster(ui, button) {
    const gains = ui.report?.weeklyGains;
    if (!gains || button.disabled) return;
    button.disabled = true;
    const status = ui.root.querySelector('[data-parent-poster-status]');
    status.textContent = '正在生成海报…';
    try {
      const { default: createQr } = await import('/public/membership/qrcode.js');
      const qr = createQr(0, 'M');
      qr.addData('https://mrxu.uk/');
      qr.make();
      const canvas = document.createElement('canvas');
      canvas.width = 900;
      canvas.height = 1110;
      const context = canvas.getContext('2d');
      if (!context) throw new Error('当前浏览器无法生成海报。');
      const write = (message, x, y, size, color, weight = 500) => {
        context.fillStyle = color;
        context.font = `${weight} ${size}px "PingFang SC","Microsoft YaHei",sans-serif`;
        context.fillText(message, x, y);
      };
      context.fillStyle = '#e2f4e9';
      context.fillRect(0, 0, 900, 1110);
      context.fillStyle = '#fff';
      context.fillRect(44, 44, 812, 1022);
      context.fillStyle = '#116442';
      context.fillRect(44, 44, 812, 242);
      write('考点消灯', 96, 132, 30, '#ceefdc', 700);
      write('本周提分打卡', 96, 220, 62, '#fff', 700);
      write(`${gains.since} 至 ${gains.through}`, 96, 353, 30, '#295b47');
      write('本周消灯数', 96, 475, 29, '#295b47');
      write(`${gains.clearedRedCount} 个`, 96, 566, 74, '#116442', 700);
      write('累计绿灯占比', 490, 475, 29, '#295b47');
      write(`${gains.cumulativeGreenPercent}%`, 490, 566, 74, '#116442', 700);
      context.fillStyle = '#d3eadc';
      context.fillRect(96, 635, 708, 2);
      write(`本周绿灯 ${gains.greenCount} 个  ·  已懂待练 ${gains.yellowCount} 个`, 96, 719, 35, '#153e2b', 700);
      write('扫码了解考点消灯', 96, 873, 32, '#153e2b', 700);
      write('mrxu.uk', 96, 931, 28, '#295b47');
      const modules = qr.getModuleCount();
      const cell = 6;
      const left = 758 - modules * cell;
      const top = 800;
      context.fillStyle = '#123e2b';
      for (let row = 0; row < modules; row++) for (let column = 0; column < modules; column++) {
        if (qr.isDark(row, column)) context.fillRect(left + column * cell, top + row * cell, cell, cell);
      }
      if (!isCurrent(ui) || ui.report?.weeklyGains !== gains) return;
      const data = canvas.toDataURL('image/png');
      const dialog = document.createElement('dialog');
      dialog.className = 'parent-gains-poster';
      dialog.setAttribute('aria-label', '本周提分打卡海报');
      dialog.innerHTML = '<h2>本周提分打卡海报</h2><p>长按图片即可保存或分享。</p><div class="scene-actions"></div>';
      const image = new Image();
      image.alt = `本周消灯 ${gains.clearedRedCount} 个，累计绿灯占比 ${gains.cumulativeGreenPercent}%`;
      image.src = data;
      dialog.insertBefore(image, dialog.lastElementChild);
      const download = Object.assign(document.createElement('a'), { className: 'v2-btn v2-btn-primary',
        href: data, download: '本周提分打卡海报.png', textContent: '保存图片' });
      const close = Object.assign(document.createElement('button'), { className: 'v2-btn', type: 'button', textContent: '关闭' });
      close.addEventListener('click', () => dialog.close());
      dialog.lastElementChild.append(download, close);
      dialog.addEventListener('close', () => dialog.remove(), { once: true });
      ui.root.append(dialog);
      dialog.showModal();
      status.textContent = '';
    } catch (error) {
      status.textContent = error.message || '暂时无法生成海报。';
    } finally {
      button.disabled = false;
    }
  }

  function evidenceMarkup(report) {
    const events=report.evidence?.events || [];
    if (!events.length) return '<section class="workbench-card"><h3>掌握依据</h3><p>完成独立练习或课堂验收后，这里会显示原答、核验方式和复测进度。</p></section>';
    const grouped=new Map();
    for (const event of events) {
      if (!grouped.has(event.nodeId)) grouped.set(event.nodeId,[]);
      grouped.get(event.nodeId).push(event);
    }
    return `<section class="workbench-card family-evidence" data-mastery-evidence><h3>隔日独立通过 ${report.evidence.stableCount} 个考点</h3>
      <p>绿灯表示当次正确率达到 90%。稳定掌握还需要另一天独立完成至少两道陌生题，且没有标记不确定。</p>
      ${Array.from(grouped.values()).map(history=>`<details><summary>${esc(history[0].title)} · ${esc(history[0].status)}</summary>
        ${history.map(event=>`<article><strong>${esc(event.label)} · ${esc(event.source)}</strong>
        <p>${esc(new Date(event.recordedAt).toLocaleString('zh-CN',{timeZone:'Asia/Shanghai',hour12:false}))}　样本 ${Number(event.sampleSize)} 题 ·
          ${event.denominator?String(event.numerator)+'/'+event.denominator:'尚未计分'} · 核验人 ${esc(event.verifiedBy)}</p>
        <ol>${event.items.map(q=>`<li>${esc(q.prompt || q.id)}<p>${q.judgement?'课堂点灯 · '+lightNames[q.judgement]:q.score!==undefined?'得分 '+q.score+'/'+q.max:'原答　'+esc(q.given || '未作答')+' · '+(q.correct==null?'待核对':q.correct?'答对':'答错')}${q.unsure?' · 不确定':''}</p></li>`).join('')}</ol>
        </article>`).join('')}</details>`).join('')}</section>`;
  }

  function reportMarkup(ui) {
    const report = ui.report;
    if (!report) return ui.busy ? '<p role="status">正在读取学情…</p>' : '';
    if(report.hasLearningData===false&&!report.phaseScores?.length&&!report.growth?.subjects?.length) return '<section class="workbench-card" data-report-empty><h2>等待第一份学习记录</h2><p>排好首周计划或完成第一次练习后，这里会显示学情周报和签字入口。已提交的试卷诊断可在下方档案中查看。</p></section>';
    return `${gainsMarkup(report.weeklyGains)}
      ${scoreSummary(report)}
      ${confirmationsMarkup(ui, report)}
      ${growthMarkup(ui,report)}
      <p class="family-lesson-banner">两小时面授课 <strong>${report.lessonsScheduled?`已上 ${report.lessonsCompleted} / 已安排 ${report.lessonsScheduled} 次`:'尚未排期，正式预约后显示上课时间'}</strong></p>
      ${family().reportBody(report)}${evidenceMarkup(report)}${gradesMarkup(ui, report)}${lessonsMarkup(report)}
      <div class="scene-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-parent-png${report.hasLearningData ? '' : ' disabled'}>查看和保存战报长图</button>
        <button type="button" class="v2-btn" data-parent-print>打印周报</button>
        ${!ui.demo ? `<button type="button" class="v2-btn" data-parent-word${ui.downloading || !report.hasLearningData ? ' disabled' : ''}>${ui.downloading ? '正在导出…' : '导出 Word 周报'}</button>` : ''}
      </div>`;
  }


  const subjectNames = { cn: '语文', math: '数学', en: '英语', phys: '物理', chem: '化学', bio: '生物', politics: '政治', hist: '历史', geo: '地理' };
  const lightNames = { gray:'灰灯',red:'红灯',yellow:'黄灯',green:'绿灯' };

  function diagnosisMarkup(diagnosis) {
    const counts = diagnosis.fourColorSummary?.counts || {};
    const rows = diagnosis.items || diagnosis.recognizedItems || [];
    const handout = diagnosis.trialHandout || {};
    const topics = Array.isArray(handout) ? handout : handout.topics || [];
    return `<p>${Object.entries(lightNames).map(([key, name]) => name + ' ' + (Number(counts[key]) || 0)).join(' · ')}</p>
      ${rows.length ? `<ul>${rows.map(row => `<li>${esc(row.nodeTitle || row.topic || row.questionLabel || row.questionNumber || '试题')} · ${esc(lightNames[row.light || row.color] || '待确认')}</li>`).join('')}</ul>` : ''}
      ${topics.length ? `<h4>试用提高讲义</h4>${topics.map(topic => `<details><summary>${esc(topic.nodeTitle || topic.topicTitle || topic.title || '靶向考点')}</summary>
        ${[topic.summary, topic.explanation].filter(value => typeof value === 'string').map(text => `<p>${esc(text)}</p>`).join('')}
        ${(topic.questions || []).map(question => `<p>${esc(question.stem || question.stemText)}</p>`).join('')}</details>`).join('')}` : ''}`;
  }

  function mountDiagnosisArchive(root, { studentId = '', gradeBand = '', parent = false } = {}) {
    if (!root) return;
    const path = parent ? endpoint + '/diagnoses' : '/api/v1/enrollment/diagnoses';
    const params = new URLSearchParams(parent ? { studentId } : {});
    const list = root.querySelector('[data-diagnosis-rows]');
    const feedback = root.querySelector('[data-diagnosis-feedback]');
    let nextOffset = 0;
    let busy = false;

    async function load(append = false) {
      if (busy) return;
      busy = true;
      feedback.textContent = '正在读取试卷诊断…';
      try {
        const query = new URLSearchParams(params);
        if (append) query.set('offset', nextOffset);
        const { diagnoses = [], nextOffset: next } = await api().requestJson(path + '?' + query);
        if (!append) list.replaceChildren();
        list.querySelector('[data-diagnosis-more]')?.remove();
        for (const record of diagnoses) {
          const details = document.createElement('details');
          details.innerHTML = `<summary>${esc(String(record.createdAt || '').slice(0, 10))} · ${esc(subjectNames[record.subjectKey] || record.subjectKey || '试卷')}诊断</summary><div></div>`;
          details.ontoggle = async () => {
            const target = details.querySelector('div');
            if (!details.open || details.dataset.loaded === 'true' || details.dataset.loading === 'true') return;
            details.dataset.loading = 'true';
            target.textContent = '正在读取报告…';
            try {
              const query = new URLSearchParams(params);
              query.set('diagId', record.diagId);
              const { diagnosis } = await api().requestJson(path + '?' + query);
              target.innerHTML = diagnosisMarkup(diagnosis);
              details.dataset.loaded = 'true';
            } catch (error) { target.textContent = error.message; }
            finally { details.dataset.loading = 'false'; }
          };
          list.append(details);
        }
        if (next != null) {
          nextOffset = next;
          const more = document.createElement('button');
          more.type = 'button';
          more.className = 'v2-btn';
          more.dataset.diagnosisMore = '';
          more.textContent = '查看更多诊断';
          more.onclick = () => void load(true);
          list.append(more);
        }
        feedback.textContent = !append && !diagnoses.length ? '还没有保存的试卷诊断。' : '';
      } catch (error) { feedback.textContent = error.message; }
      finally { busy = false; }
    }
    root.addEventListener('toggle', () => { if (root.open && !list.childNodes.length) void load(); });
    const form = root.querySelector('[data-parent-upload]');
    if (!form) return;
    let attemptId, prepared;
    form.onchange = () => { attemptId = undefined; prepared = undefined; };
    form.onsubmit = async event => {
      event.preventDefault();
      if (busy) return;
      const files = [...form.elements.images.files];
      if (!files.length || files.length > 3) {
        feedback.textContent = '请选择 1 至 3 张试卷照片。';
        return;
      }
      const body = new FormData(form);
      body.set('subdomain', ['junior', 'senior', 'art'].includes(gradeBand) ? gradeBand : form.elements.subdomain.value);
      const fingerprintKey = 'mrxu_parent_device';
      let fingerprint = '';
      try {
        fingerprint = localStorage.getItem(fingerprintKey) || crypto.randomUUID().replaceAll('-', '');
        localStorage.setItem(fingerprintKey, fingerprint);
      } catch { fingerprint = crypto.randomUUID().replaceAll('-', ''); }
      body.set('deviceFingerprint', fingerprint);
      const fields = [...form.elements].filter(input => !input.disabled);
      fields.forEach(input => { input.disabled = true; });
      busy = true;
      feedback.textContent = '正在压缩试卷照片…';
      try {
        const { prepareUploadPhoto } = await import('/public/shared/photo-upload.mjs?v=sha256-ea152690d8fe26a7ddad');
        prepared ||= [];
        body.delete('images');
        for (const [index, file] of files.entries()) {
          prepared[index] ||= (await prepareUploadPhoto(file)).upload;
          body.append('images', prepared[index]);
        }
        if (!form.isConnected) return;
        attemptId ||= crypto.randomUUID();
        body.set('requestId', attemptId);
        feedback.textContent = '正在识别试卷，请稍候…';
        await api().requestJson(path + '/upload?' + params, { method: 'POST', body, timeoutMs: 180000 });
        window.dispatchEvent?.(new Event('mrxu-workbench-update'));
        form.reset();
        attemptId = prepared = undefined;
        busy = false;
        await load();
        if (!feedback.textContent) feedback.textContent = '诊断已保存。';
      } catch (error) { feedback.textContent = error.message; }
      finally { busy = false; fields.forEach(input => { input.disabled = false; }); }
    };
  }

  function archiveMarkup(parent = false, gradeBand = '') {
    const knownGrade = ['junior', 'senior', 'art'].includes(gradeBand);
    return `<details class="workbench-card" data-diagnosis-archive>
      <summary>拍卷诊断与试用提高讲义</summary>
      ${parent ? `<form class="account-form" data-parent-upload>
        ${knownGrade ? '' : '<label>孩子学段<select class="v2-select" name="subdomain"><option value="junior">初中</option><option value="senior">高中</option><option value="art">艺考文化课</option></select></label>'}
        <label>试卷照片（最多 3 张，上传前自动压缩）<input class="v2-input" type="file" name="images" accept="image/jpeg,image/png,image/webp" multiple required></label>
        <p>上传前请遮挡姓名、考号和学校信息。</p>
        <button type="submit" class="v2-btn v2-btn-primary">上传照片并诊断</button></form>` : ''}
      <p role="status" data-diagnosis-feedback></p><div class="account-diagnosis-list" data-diagnosis-rows></div></details>`;
  }

  function openBindDialog(ui, { code = '', redeem = false } = {}) {
    const dialog = document.createElement('dialog');
    dialog.className = 'account-dialog';
    dialog.setAttribute('aria-labelledby', 'parentBindTitle');
    dialog.innerHTML = `<header class="account-dialog-head"><h2 id="parentBindTitle">绑定其他孩子</h2>
      <button type="button" class="account-dismiss" aria-label="关闭绑定">×</button></header>
      <form class="account-form"><label>孩子的 6 位绑定码<input class="v2-input" name="bindCode" pattern="[A-Za-z0-9]{6}" minlength="6" maxlength="6" autocomplete="off" autocapitalize="characters" required></label>
      <label>与孩子关系（选填）<input class="v2-input" name="relationLabel" maxlength="30" placeholder="例如 妈妈"></label>
      <button class="v2-btn v2-btn-primary" type="submit">绑定孩子</button></form><p role="status"></p>`;
    const form = dialog.querySelector('form');
    form.elements.bindCode.value = code;
    if (redeem) dialog.querySelector('[role=status]').textContent = '确认绑定后，将为该学员打开权益兑换。';
    const button = form.querySelector('button');
    dialog.querySelector('.account-dismiss').onclick = () => { if (!button.disabled) dialog.close(); };
    dialog.addEventListener('cancel', event => { if (button.disabled) event.preventDefault(); });
    dialog.addEventListener('close', () => dialog.remove(), { once: true });
    form.onsubmit = async event => {
      event.preventDefault();
      if (button.disabled || !isCurrent(ui)) return;
      button.disabled = true;
      const body = Object.fromEntries(new FormData(form));
      try {
        const result = await api().requestJson(endpoint + '/bind', { method: 'POST', body: { ...body, bindCode: body.bindCode.toUpperCase() }, upgradeOnLocked: false });
        dialog.close();
        if (!isCurrent(ui)) return;
        const selected = result.studentId || result.student?.studentId;
        if (usesStudy(ui)) study().refresh(ui.root.querySelector('[data-parent-study-host]'), selected);
        else ui.studentsRequest = loadStudents(ui, selected);
        if (redeem && selected) app().openMembership({ studentId: selected, manual: true, redeem: true });
      } catch (error) { dialog.querySelector('[role=status]').textContent = error.message; }
      finally { button.disabled = false; }
    };
    document.body.append(dialog);
    dialog.showModal();
  }

  function usesStudy(ui) { return !ui.demo && !ui.classic && !!study(); }

  async function enterWorkspace(ui) {
    const url = new URL(window.location.href);
    const query = url.searchParams;
    const codes = query.getAll('code');
    const code = codes.length === 1 && /^[a-z0-9]{6}$/i.test(codes[0]) ? codes[0].toUpperCase() : '';
    const redeem = query.get('redeem') === '1';
    const sign = query.get('sign') === 'weekly';
    const preferred = sign ? query.get('studentId') : '';
    ui.periodStart=sign?query.get('periodStart')||'':'';
    ui.wantedVersion=sign?query.get('reportVersion')||'':'';
    if (codes.length || redeem || sign) {
      for (const key of ['code','redeem','sign','studentId','periodStart','reportVersion']) query.delete(key);
      window.history.replaceState(window.history.state, '', url.pathname + url.search + url.hash);
    }
    await loadStudents(ui, preferred);
    if (!isCurrent(ui)) return;
    if (codes.length || (redeem && ui.students?.length === 0)) {
      openBindDialog(ui, { code, redeem });
    } else if (redeem) {
      app().openMembership({ studentId: ui.selected, manual: true, redeem: true });
    } else if (sign && (!preferred || preferred === ui.selected)) {
      ui.root.querySelector('[data-parent-weekly-open]')?.click();
    }
  }

  function drawStudy(ui) {
    let host = ui.root.querySelector('[data-parent-study-host]');
    if (!host) {
      ui.root.innerHTML = '<div data-parent-portal data-parent-study-host></div>';
      host = ui.root.querySelector('[data-parent-study-host]');
    }
    study().mount(host, {
      signedIn: true,
      studentId: ui.selected,
      week:ui.report?.teachingSummary?.week,
      onChooseStudent: studentId => {
        if (ui.selected!==studentId) {ui.report=null;ui.periodStart='';ui.wantedVersion='';}
        ui.selected=studentId;
      },
      onBind: () => openBindDialog(ui),
      onClassic: (studentId,periodStart,growth=false) => {
        ui.periodStart=periodStart||'';ui.wantedVersion='';
        study().unmount(host);
        ui.classic = true;
        ui.studentsRequest = loadStudents(ui, studentId);
        if(growth)void ui.studentsRequest.then(()=>{
          if(!isCurrent(ui)||ui.selected!==studentId)return;
          const card=ui.root.querySelector('[data-growth-archive]')||ui.root.querySelector('[data-report-empty]');
          card?.scrollIntoView({block:'start'});
          card?.focus({preventScroll:true});
        });
      }
    });
  }

  function draw(ui) {
    if (!isCurrent(ui)) return;
    if (usesStudy(ui)) { drawStudy(ui); return; }
    const weeklyStatus = ui.report?.parentAcknowledgement?.weekly;
    const archived = getAccount()?.membershipStatus === 'archived';
    const selectedChild = ui.students?.find(student => student.studentId === ui.selected);
    const gradeBand = selectedChild?.gradeBand || (selectedChild?.stage === 'art_culture' ? 'art' : selectedChild?.stage);
    ui.root.innerHTML = `<section class="family-card parent-portal workbench-page" data-parent-portal>
      <header class="family-report-header workbench-page-head"><div><h1>家长工作台</h1>
        ${ui.demo ? '<p>演示数据 · 签字仅在当前演示中可见</p>' : ''}
        ${ui.report ? `<p>${esc(family().reportSubtitle(ui.report))}</p>` : ''}</div>
        ${!archived && ui.report?.tokens.weekly ? `<button type="button" class="v2-btn ${weeklyStatus ? '' : 'v2-btn-primary'}" data-parent-weekly-open>
          ${weeklyStatus ? '查看本周周报签字' : '在线确认签字本周周报'}</button>` : ''}
        ${!ui.demo && ui.students?.length ? `<div class="scene-actions"><label>查看学员 <select class="v2-select" data-parent-student>
          ${ui.selectionBlocked?'<option value="">请核对并选择孩子</option>':''}${ui.students.map(student => `<option value="${esc(student.studentId)}"${student.studentId === ui.selected ? ' selected' : ''}>${esc(student.displayName)}</option>`).join('')}
        </select></label><button class="v2-btn v2-btn-sm" type="button" data-parent-refresh${ui.busy ? ' disabled' : ''}>刷新</button></div>` : ''}
        ${!ui.demo ? `<div class="scene-actions">
          ${study() && ui.selected ? '<button class="v2-btn" type="button" data-parent-study-back>查看日报与周报</button>' : ''}
          <button class="v2-btn" type="button" data-parent-bind>＋ 绑定孩子</button>
          <button class="v2-btn" type="button" data-parent-redeem>兑换权益</button></div>` : ''}
      </header>
      ${ui.notice ? `<p role="status" class="notice-box">${esc(ui.notice)}</p>` : ''}
      ${!ui.demo && ui.report && !ui.report.tokens.weekly ? '<p>本周暂无待签周报，孩子有学习记录后即可在此签字。</p>' : ''}
      ${ui.students?.length === 0 ? '<p>当前没有绑定孩子，可输入孩子账号中的六位绑定码。</p>' : reportMarkup(ui)}
      ${!ui.demo && ui.selected ? '<div data-workbench-archive></div>' + archiveMarkup(!archived, gradeBand) : ''}
      ${!ui.demo && !ui.students && !ui.busy ? '<button type="button" class="v2-btn v2-btn-sm" data-parent-retry>重新读取</button>' : ''}
      ${!document.getElementById('v2WorkspaceLegalFooter') && window.MrxuLegal?.footerMarkup
        ? `<footer class="site-legal-footer no-print" aria-label="合规与公开致谢">${window.MrxuLegal.footerMarkup()}</footer>` : ''}
    </section>`;
    if (!ui.demo && ui.selected) {
      ui.fileArchive = window.MingshiV2Components?.FileArchive?.mount(ui.root.querySelector('[data-workbench-archive]'), { studentId: ui.selected, previous: ui.fileArchive });
    }
    mountDiagnosisArchive(ui.root.querySelector('[data-diagnosis-archive]'), { parent: true, studentId: ui.selected, gradeBand });
    ui.root.querySelector('[data-parent-bind]')?.addEventListener('click', () => openBindDialog(ui));
    ui.root.querySelector('[data-parent-redeem]')?.addEventListener('click', () => {
      if (ui.students?.length === 0) return openBindDialog(ui, { redeem: true });
      app().openMembership({ studentId: ui.selected, manual: true, redeem: true });
    });
    ui.root.querySelector('[data-parent-study-back]')?.addEventListener('click', () => { ui.classic = false; draw(ui); });
    ui.root.querySelector('[data-parent-student]')?.addEventListener('change', event => {
      ui.selected = event.target.value;
      ui.periodStart='';ui.wantedVersion='';ui.selectionBlocked=false;
      ui.report = null;
      ui.notice = '';
      void refreshReport(ui);
    });
    ui.root.querySelector('[data-parent-refresh]')?.addEventListener('click', () => { ui.notice = ''; void refreshReport(ui); });
    ui.root.querySelector('[data-parent-weekly-open]')?.addEventListener('click', () => {
      const target = ui.root.querySelector('[data-parent-weekly-sign]');
      const group=target?.closest('[data-parent-confirmations]');
      const showHeading=group&&target.getBoundingClientRect().bottom-group.getBoundingClientRect().top<window.innerHeight-140;
      (showHeading?group:target)?.scrollIntoView({block:'start'});
      (target?.querySelector('input[name="confirmed"]') || target)?.focus({ preventScroll: true });
    });
    ui.root.querySelector('[data-parent-retry]')?.addEventListener('click', () => void loadStudents(ui));
    ui.root.querySelector('[data-growth-export]')?.addEventListener('click',event=>void exportGrowth(ui,event.currentTarget));
    ui.root.querySelector('[data-parent-gain-poster]')?.addEventListener('click', event => void openGainsPoster(ui, event.currentTarget));
    ui.root.querySelector('[data-parent-png]')?.addEventListener('click', () => family().downloadImage(ui.report, { preview: true }).catch(error => {
      ui.notice = error.message || '周报长图未能导出。';
      draw(ui);
    }));
    ui.root.querySelector('[data-parent-print]')?.addEventListener('click', () => family().printReport(ui.report));
    ui.root.querySelector('[data-parent-word]')?.addEventListener('click', () => void exportWord(ui));
    for (const form of ui.root.querySelectorAll('[data-parent-sign]')) {
      form.addEventListener('submit', event => { event.preventDefault(); void sign(ui, form); });
    }
  }

  async function loadStudents(ui, preferred = ui.selected) {
    const version = ++ui.version;
    ui.busy = true;
    ui.notice = '';
    ui.report = null;
    ui.selected = '';
    ui.students = null;
    draw(ui);
    try {
      const { students } = await api().requestJson(endpoint + '/students', { upgradeOnLocked: false });
      if (!isCurrent(ui) || ui.version !== version) return;
      ui.students = Array.isArray(students) ? students : [];
      if (ui.students.length) {
        const matched = ui.students.some(student => student.studentId === preferred);
        ui.selectionBlocked=Boolean(preferred&&!matched);
        ui.selected = matched ? preferred : ui.selectionBlocked?'':ui.students[0].studentId;
        if (ui.selectionBlocked) {
          ui.periodStart='';ui.wantedVersion='';
          ui.notice = '当前账号未绑定链接中的学员，请先核对孩子姓名。';
          return;
        }
        await refreshReport(ui);
      }
    } catch (error) { if (ui.version === version) ui.notice = error.message || '无法读取绑定的学员。'; }
    finally { if (ui.version === version) { ui.busy = false; draw(ui); } }
  }

  async function refreshReport(ui) {
    if(!ui.selected)return;
    const version = ++ui.version;
    ui.busy = true;
    draw(ui);
    try {
      const { report } = await api().requestJson(endpoint + '/report?' + new URLSearchParams({studentId:ui.selected,...(ui.periodStart?{periodStart:ui.periodStart}:{})}), { upgradeOnLocked: false });
      if (isCurrent(ui) && ui.version === version) {
        if(report.studentId&&report.studentId!==ui.selected || ui.periodStart&&report.week?.start!==ui.periodStart) {
          ui.report=null;ui.periodStart='';throw new Error('孩子或报告周期已变化，请点击刷新核对。');
        }
        ui.report=report;
        if(ui.wantedVersion && report.tokens.weekly!==ui.wantedVersion) {
          ui.notice='报告已经更正，原链接版本已失效。请重新阅读当前版本再签收。';
          ui.wantedVersion='';
        }
      }
    } catch (error) {
      if (ui.version === version) ui.notice = error.message || '无法读取学员学情。';
    } finally {
      if (ui.version === version) { ui.busy = false; draw(ui); }
    }
  }

  async function sign(ui, form) {
    if (ui.saving || !ui.report || !form.reportValidity()) return;
    const data = new FormData(form);
    const selection = ui.selected;
    const body = { studentId: selection, kind: form.dataset.parentSign, snapshotId: form.dataset.snapshot,
      confirmed: data.has('confirmed'), decision: data.get('decision') || 'read',...(ui.report.week?.start?{periodStart:ui.report.week.start}:{}) };
    ui.saving = true;
    ui.notice = '';
    draw(ui);
    try {
      if (ui.demo) {
        const receipt = { ...body, displayName: '演示家长', recordedBy: 'parent_account', recordedAt: new Date().toISOString() };
        ui.report.signatureHistory.unshift(receipt);
        if (body.kind === 'phase') ui.report.phaseScores.find(grade => grade.snapshotId === body.snapshotId).acknowledgement = receipt;
        else ui.report.parentAcknowledgement[body.kind] = receipt;
      } else {
        await api().requestJson(endpoint + (body.kind === 'weekly' ? '/sign-report' : '/sign'), { method: 'POST', body });
        if (isCurrent(ui) && ui.selected === selection) await refreshReport(ui);
      }
      if (ui.selected === selection) ui.notice = '签字记录已保存。';
    } catch (error) {
      if (ui.selected === selection) {
        if (error.status === 409) await refreshReport(ui);
        ui.notice = error.message || '签字未保存，请重试。';
      }
    } finally { ui.saving = false; draw(ui); }
  }

  async function exportWord(ui) {
    if (ui.demo || ui.downloading) return;
    const selected = ui.selected;
    ui.downloading = true;
    draw(ui);
    try {
      const result = await api().downloadBinaryDocx(endpoint + '/report/docx', { method: 'POST', body: { studentId: selected,periodStart:ui.report.week?.start },
        fileName: `家长学情周报_${ui.report.week.start}.docx` });
      if (ui.selected === selected) ui.notice = result?.downloadGuided || result?.blocked
        ? '请在浏览器中打开后下载 Word 周报。' : '已开始下载 Word 周报。';
    } catch (error) { if (ui.selected === selected) ui.notice = error.message || 'Word 周报未能导出。'; }
    finally { ui.downloading = false; draw(ui); }
  }

  function render(root, _state, { demo = false } = {}) {
    const account = getAccount();
    const owner = account?.accountId || account?.studentId;
    if (!owner || account.role !== (demo ? 'admin' : 'parent')) {
      root.innerHTML = '<section class="v2-card"><h1>家长端全景学情交付中心</h1><p>请登录家长账号。</p></section>';
      return;
    }
    if (view?.owner !== owner || view.demo !== demo || !root.querySelector('[data-parent-portal]')) {
      const oldHost = view?.root?.querySelector('[data-parent-study-host]');
      if (oldHost) { study()?.unmount(oldHost); oldHost.remove(); }
      view = { owner, demo, root, version: 0, classic: true, report: demo ? demoData() : null };
      if (!demo) { view.studentsRequest = enterWorkspace(view); return; }
    }
    view.root = root;
    draw(view);
  }

  async function openArchive(fileId, studentId) {
    const ui = view;
    if (!ui || ui.demo || !isCurrent(ui)) return;
    if (usesStudy(ui)) {
      const host = ui.root.querySelector('[data-parent-study-host]');
      if (host) study().unmount(host);
      ui.classic = true;
      ui.studentsRequest = loadStudents(ui, studentId);
    }
    await ui.studentsRequest;
    if (!isCurrent(ui) || !ui.students?.some(student => student.studentId === studentId)) return;
    if (studentId !== ui.selected) {
      ui.selected = studentId;
      ui.report = null;
      ui.notice = '';
      await refreshReport(ui);
    }
    if (isCurrent(ui) && studentId === ui.selected) await window.MingshiV2Components?.FileArchive?.open(ui.fileArchive, fileId);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleParentPortal = { render, archiveMarkup, mountDiagnosisArchive, openArchive };
})();

;
/* frontend/components/classroom-kit.js */
(() => {
  'use strict';
  const api=()=>window.MingshiV2Api;
  const renderMath=node=>window.MingshiV2App?.renderMath?.(node);
  const reader=()=>window.MingshiV2Components.StudentHandouts;
  const create=(tag,text,cls)=>{
    const el=document.createElement(tag);
    if(text!=null)el.textContent=text;
    if(cls)el.className=cls;
    return el;
  };
  function button(label,action,primary=false) {
    const el=create('button',label,'v2-btn'+(primary?' v2-btn-primary':''));
    el.type='button';el.onclick=action;return el;
  }
  const typeName=kind=>({mother:'母题',variant:'变式',practice:'练习'}[kind]||'例题');
  const unique=questions=>[...new Map(questions.map(q=>[q.id||JSON.stringify(q.stem),q])).values()];
  const textOf=value=>typeof value==='string'?value:[value?.title,value?.body,value?.formula,value?.comment].filter(Boolean).join('　');
  const readable=(runs,stem)=>Array.isArray(runs)?reader().rich(runs,stem):create('p',textOf(runs));
  const merged=rows=>(rows||[]).map(textOf).filter(Boolean).join('\n');
  const stages=['仅题干','提示','推导','结论','变式'];
  const originals=[
    {id:'set-union-core',role:'mother',stem:'班里有 36 人，参加绘画的有 21 人，参加合唱的有 17 人，两项都参加的有 6 人。至少参加一项的有多少人？',
      hint:'把两个小组人数相加时，哪些同学被统计了两次？',work:'分别参加两组的人数为 21 和 17。把共同的 6 人减去一次，得到 21 + 17 − 6 = 32。',answer:'32 人'},
    {id:'set-union-inverse',role:'variant',stem:'某班有 40 人，选了摄影的有 26 人，选了书法的有 18 人，两项都没有选的有 5 人。两项都选的有多少人？',
      hint:'先求至少选了一项的人数。',work:'至少一项有 40 − 5 = 35 人。两组共计 44 人次，重复的 44 − 35 = 9 人。',answer:'9 人'},
    {id:'set-union-only',role:'variant',stem:'有 48 人参加至少一个社团，参加甲、乙社团的分别有 31 人和 28 人。只参加一个社团的有多少人？',
      hint:'把总人数分成只选甲、两项都选、只选乙三组。',work:'两项都选有 31 + 28 − 48 = 11 人。只参加一个社团的人数为 48 − 11。',answer:'37 人'}
  ];
  function lessonItems(lesson,title) {
    const items=[];
    const add=(q,role,hint)=>{
      if(!q?.stem)return;
      const steps=q.steps||q.methods?.[0]?.steps||[];
      items.push({id:q.id||q.stem,stem:q.stem,role,options:q.options||[],
        hint:hint||steps[0]?.title||q.thoughtChain?.[0]?.title||'找出题设中已知的条件和需要求出的量。',
        work:merged(steps)||q.explanation||q.scoring,answer:q.answer||q.conclusion,
        more:q.methods?.slice(1).map(m=>m.title+'\n'+merged(m.steps)).join('\n')});
    };
    for(const q of lesson?.deepDive?.examples||[])add(q,'mother');
    for(const t of lesson?.topics||[])add(t.studyGuide?.example,'mother',t.studyGuide?.methods?.conditions);
    for(const m of lesson?.models||[])for(const q of m.authoredPractice||[])add(q,'variant',m.triggers?.[0]);
    if(/集合.*运算|交集与并集|容斥/.test(title))items.push(...originals);
    const seen=new Set();
    return unique(items).filter(q=>{
      const key=String(q.stem).replace(/\s/g,'');
      if(seen.has(key))return false;
      seen.add(key);return true;
    });
  }

  function processOnly(runs) {
    if (!Array.isArray(runs)) return runs;
    const lines=[[]];
    for(const run of runs) {
      if(run.type==='break')lines.push([]);else lines.at(-1).push(run);
    }
    const safe=lines.filter(line=>{
      const text=line.map(r=>r.text||r.latex||'').join('').trim().replace(/^第\s*\d+\s*步[。．、：: ]*/,'');
      return text&&!/^(?:核对结果|参考答案|答案为|解答结果|本题选|所以选|因此选|故选|结论[：:])/u.test(text);
    });
    return safe.flatMap((line,i)=>i?[{type:'break'},...line]:line);
  }

  function question(q,index,level=0) {
    const card=create('article',null,'classroom-question');
    card.dataset.classQuestion=q.id;
    card.append(create('h3',(index+1)+'　'+typeName(q.role)),readable(q.stem));
    const options=create('div',null,'classroom-options');
    const compact=q.options?.every(opt=>JSON.stringify(opt).length<320&&!JSON.stringify(opt).includes('assetId'));
    if(compact)options.classList.add('is-compact');
    for (const opt of q.options||[]) {
      const line=create('div',null,'classroom-option');
      if(typeof opt==='string')line.append(create('span',opt));
      else line.append(create('b',opt.label||''),readable(opt.runs||opt.text));
      options.append(line);
    }
    if(options.childNodes.length)card.append(options);
    if(q.diagramSvg?.trim().startsWith('<svg')&&q.diagramSvg.length<140000){
      const image=create('img');image.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(q.diagramSvg);image.alt='题图';card.append(image);
    }
    const show=(label,body)=>{
      if(body==null||body===''||Array.isArray(body)&&!body.length)return;
      const block=create('section',null,'classroom-explanation');
      block.append(create('h4',label),readable(body,q.stem));card.append(block);
    };
    if(level>=1) show('提示',q.hint||q.explanation?.[1]?.runs||q.explanation?.[0]?.runs||'圈出题设条件，判断有哪些限制。');
    if(level>=2) show('推导',processOnly(q.work||q.explanation?.[2]?.runs||q.analysis));
    if(level>=3) {
      show('结论',q.answerText??q.answer);
      show('核对易错点',q.explanation?.[3]?.runs);
      if(q.more){
        const more=create('details');more.append(create('summary','其他解法'),create('p',q.more));card.append(more);
      }
    }
    return card;
  }

  async function typeset(node) {
    const katex=await reader()?.loadMath?.();
    if(katex)reader().typeset(node,katex);
    renderMath(node);
    for(const img of node.querySelectorAll('img'))img.loading='eager';
  }
  function drawer(title,opener) {
    const dialog=create('dialog',null,'classroom-dialog');
    dialog.setAttribute('aria-label',title);
    const head=create('header'),body=create('div',null,'classroom-body');
    const back=button('关闭',()=>dialog.close());
    back.setAttribute('autofocus','');
    head.append(create('h2',title),back);dialog.append(head,body);
    dialog.addEventListener('close',()=>{dialog.remove();if(opener?.isConnected)opener.focus({preventScroll:true});},{once:true});
    document.body.append(dialog);dialog.showModal();
    return {dialog,head,body};
  }

  function project(title,items,opener) {
    const set=unique(items);
    if(!set.length)return;
    const {dialog,head,body}=drawer('课堂演示模式',opener);
    dialog.classList.add('is-projecting');
    const toolbar=create('nav',null,'classroom-bar');
    toolbar.setAttribute('aria-label','分步展示');
    const select=create('select',null,'v2-select');select.setAttribute('aria-label','选择投屏题');
    for(const [i,q] of set.entries())select.add(new Option((i+1)+' · '+typeName(q.role),String(i)));
    const status=create('span');status.setAttribute('role','status');
    let level=0,idx=0;
    const next=button('显示提示',()=>{if(level===4)return change((idx+1)%set.length);level++;draw();},true);
    const prev=button('上一步',()=>{level=Math.max(0,level-1);draw();});
    const reset=button('只看题干',()=>{level=0;draw();});
    const blank=button('暂时遮屏',()=>{
      const hidden=!body.hidden;
      body.hidden=hidden;blank.textContent=hidden?'继续投屏':'暂时遮屏';
    });
    const change=i=>{idx=i;level=0;select.value=String(i);draw();};
    select.onchange=()=>change(Number(select.value));
    toolbar.append(select,prev,next,reset,blank,status);
    head.after(toolbar);
    function draw(){
      const q=set[idx];
      prev.disabled=level===0;reset.disabled=level===0;
      status.textContent=stages[level]+' · '+(idx+1)+' / '+set.length;
      next.textContent=level===4?'下一题':'显示'+stages[level+1];
      body.replaceChildren(create('p',title,'classroom-title'),question(q,idx,level));
      if(level===4){
        const others=set.filter(row=>row!==q);
        const variants=others.filter(row=>row.role==='variant');
        const visible=(variants.length?variants:others).slice(0,2);
        if(visible.length)body.append(create('h3','换个条件，独立作答'));
        else body.append(create('p','当前只选了一题。返回备课页可加入同类变式。'));
        for(const row of visible){
          const i=set.indexOf(row);
          const tile=question(row,i,0);
          tile.append(button('讲解这道题',()=>change(i)));body.append(tile);
        }
      }
      body.scrollTop=0;
      void typeset(body);
    }
    dialog.onkeydown=e=>{
      if(e.target.tagName==='SELECT'||e.altKey||e.ctrlKey||e.metaKey)return;
      if(e.key==='ArrowRight'){e.preventDefault();next.click();}
      if(e.key==='ArrowLeft'){e.preventDefault();prev.click();}
    };
    draw();
  }

  let defaultPrint=null;
  function printNode(title,items,solutions) {
    const sheet=create('div',null,'classroom-print');
    sheet.dataset.edition=solutions?'teacher':'student';
    sheet.append(create('h1',title),create('p',solutions?'教师版 · 含提示、推导与结论':'学生版　姓名 ______________　日期 ____________'));
    for(const [i,q] of unique(items).entries()){
      const card=question(q,i,solutions?3:0);
      if(!solutions)card.append(create('div',null,'classroom-writing'));
      sheet.append(card);
    }
    return sheet;
  }
  function mountPrint(sheet) {
    endPrint();
    const style=create('style','@page { size:A4 portrait; margin:14mm 16mm; }');
    style.id='classroom-page-rule';
    document.head.append(style);
    document.body.append(sheet);
    document.body.classList.add('classroom-printing');
  }
  function endPrint(){
    document.body.classList.remove('classroom-printing');
    document.getElementById('classroom-page-rule')?.remove();
    document.body.querySelector(':scope > .classroom-print')?.remove();
  }
  async function print(title,items,solutions=false) {
    if(!items.length)return;
    const sheet=printNode(title,items,solutions);mountPrint(sheet);
    await typeset(sheet);
    await Promise.all([...sheet.querySelectorAll('img')].map(img=>img.decode().catch(()=>{})));
    await document.fonts?.ready;
    if(!sheet.isConnected)return;
    if([...sheet.querySelectorAll('img')].some(img=>!img.naturalWidth)){
      endPrint();window.MingshiV2App?.toast?.('题图加载失败，请重试后打印。','warn');return;
    }
    window.print();
  }
  window.addEventListener('afterprint',endPrint);
  window.addEventListener('beforeprint',()=>{
    if(document.body.classList.contains('classroom-printing')||!defaultPrint?.host.isConnected||
      !defaultPrint.host.getClientRects().length||document.querySelector('dialog[open]'))return;
    mountPrint(defaultPrint.sheet.cloneNode(true));
  });

  function mount(host,title,items) {
    if(!host||!items.length)return;
    const group=create('div',null,'classroom-actions');
    const controls=[button('课堂演示模式',e=>project(title,items,e.currentTarget),true),
      button('A4 学生版',()=>print(title,items)),button('A4 教师版',()=>print(title,items,true))];
    group.append(...controls);host.append(group);
    const sheet=printNode(title,items,false);
    defaultPrint={host,sheet};
    void typeset(sheet);
  }
  window.ClassroomKit={mount,lessonItems,project,print,question,drawer,typeset,create,button,originals};
})();

;
/* frontend/components/teacher-preparation.js */
(() => {
  'use strict';
  const base='/api/teacher/prep';
  const names={cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  const types={all:'全部题目',mother:'母题',variant:'变式',practice:'其他练习'};
  const api=()=>window.MingshiV2Api;
  const auth=()=>api().getSessionAuth?.();
  const get=(path,params={})=>api().requestJson(base+'/'+path+'?'+new URLSearchParams(params),{upgradeOnLocked:false});
  async function open(opener) {
    const owner=auth()?.accountId;
    if(!owner||auth()?.role!=='teacher')return;
    const {drawer,project,print,question,typeset,button,create}=window.ClassroomKit;
    const {dialog,body,head}=drawer('只读备课',opener);
    const valid=()=>dialog.open&&auth()?.accountId===owner&&auth()?.role==='teacher';
    const bar=create('div',null,'classroom-bar');
    const tip=create('p','正在核对授课范围…');tip.setAttribute('role','status');
    const scope=create('select',null,'v2-select'),role=create('select',null,'v2-select');
    scope.setAttribute('aria-label','选择备课资料');
    role.setAttribute('aria-label','按母题或变式筛选');
    for(const [k,label] of Object.entries(types))role.add(new Option(label,k));
    const title=create('h3'),summary=create('span');
    const picked=new Map();
    const search=create('input',null,'v2-input prep-query');
    search.type='search';search.placeholder='讲义名称、编号、交并补、容斥';search.setAttribute('aria-label','搜索备课资料');
    const list=create('div',null,'prep-index'),root=create('div'),grid=create('div',null,'prep-grid');
    grid.append(list,root);body.append(search,tip,grid);
    let sequence=0,docs=[],rows=[],current,query='',book=true,runId,offset=0,total=0;
    const chosen=()=>[...picked.values()];
    const setTitle=()=>current?.label||'课堂练习';
    const present=button('投屏',e=>project(setTitle(),chosen(),e.currentTarget),true);
    const student=button('A4 学生版',()=>print(setTitle(),chosen()));
    const teacher=button('A4 教师版',()=>print(setTitle(),chosen(),true));
    function sync(){
      summary.textContent='已选 '+picked.size+' 题';
      for(const btn of [present,student,teacher])btn.disabled=!picked.size;
    }
    function reset(){picked.clear();sync();}
    bar.append(scope,role,present,student,teacher,summary);head.after(bar);sync();
    function matches(doc){
      const text=[doc.label,doc.chapter,doc.title,...(doc.aliases||[])].join(' ').toLowerCase().replace(/\s+/g,'');
      return text.includes(query);
    }
    function showTree(){
      const visible=docs.filter(matches);
      list.replaceChildren();
      for(const doc of visible){
        const item=button(doc.chapter+' · '+doc.label,()=>loadDoc(doc),'');
        item.dataset.prepDoc=doc.id;item.setAttribute('aria-current',String(doc.id===current?.id));
        list.append(item);
      }
      if(!visible.length)list.append(create('p','没有匹配讲义，请换一个关键词。'));
      tip.textContent='高中数学精品 · '+visible.length+' 讲 · 仅供指定学科备课。';
    }
    const link=button('选择 1 道母题和 2 道变式',()=>{
      const mother=rows.find(q=>q.role==='mother'),variants=rows.filter(q=>q.role==='variant').slice(0,2);
      if(!mother||variants.length!==2)return;
      reset();for(const q of [mother,...variants])picked.set(q.id,q);
      role.value='all';showQuestions();
    });
    async function showQuestions(){
      const visible=rows.filter(q=>role.value==='all'||q.role===role.value);
      title.textContent=setTitle()+' · '+visible.length+' 题';
      root.replaceChildren(title);
      if(book){
        link.disabled=!rows.some(q=>q.role==='mother')||rows.filter(q=>q.role==='variant').length<2;
        if(!link.disabled)root.append(link);
      }
      if(!visible.length)root.append(create('p','当前范围没有此类题目。'));
      let cursor=0;
      const more=button('继续显示',batch);
      function batch(){
        more.remove();
        const page=visible.slice(cursor,cursor+10);cursor+=page.length;
        for(const q of page){
          const tile=create('section',null,'prep-card');
          tile.dataset.prepKind=q.role;
          const tick=create('input');tick.type='checkbox';tick.checked=picked.has(q.id);
          const label=create('label');label.append(tick,'加入讲义 · '+types[q.role]+' · 第 '+q.ordinal+' 题');
          tick.onchange=()=>{if(tick.checked)picked.set(q.id,q);else picked.delete(q.id);sync();};
          const stem=question(q,Math.max(0,Math.ceil(Number(q.ordinal)||1)-1));
          const detail=create('details');
          detail.append(create('summary',book?'查看精讲解析':'查看 4+2 解析'));
          detail.ontoggle=async()=>{
            if(!detail.open||detail.dataset.ready)return;
            if(book){
              detail.append(window.MingshiV2Components.StudentHandouts.solution(q));
              detail.dataset.ready='1';await typeset(detail);return;
            }
            const output=create('div');detail.append(output);
            try{
              const data=await get('question',{qId:q.id,stage:q.stage,subjectKey:q.subjectKey,analysis:'1'});
              if(!valid()||!tile.isConnected)return;
              const fresh=data.question;
              Object.assign(q,{answer:fresh.answer,analysis:fresh.analysis});
              window.MingshiV2Modules.ModuleQbank.renderSharedAnalysis(output,fresh);
              detail.dataset.ready='1';
            }catch{output.textContent='解析暂不可用，请核对授课范围后重试。';}
          };
          tile.append(label,stem,detail);root.append(tile);
        }
        if(cursor<visible.length)root.append(more);
        void typeset(root);
      }
      batch();sync();
    }
    async function loadDoc(doc) {
      const turn=++sequence;
      current=doc;rows=[];reset();showTree();
      root.replaceChildren(create('p','正在读取题目…'));
      try{
        const data=await get('questions',{documentId:doc.id,runId});
        if(!valid()||turn!==sequence)return;
        rows=data.questions;
        showQuestions();body.scrollTop=0;
      }catch{if(turn===sequence)root.replaceChildren(create('p','读取讲义失败。'),button('重新读取',()=>loadDoc(doc)));}
    }
    async function loadBank(start=0){
      const turn=++sequence;
      const [stage,subjectKey]=scope.value.split('/');
      const label=names[subjectKey]||subjectKey;
      current={label:(stage==='junior'?'初中':'高中')+label+' · 题库备课'};offset=start;
      list.replaceChildren();root.replaceChildren();tip.textContent='正在检索题库…';
      try{
        const response=await get('bank',{stage,subjectKey,filter:role.value==='practice'?'all':role.value,strict:'1',keyword:search.value.trim(),limit:20,offset});
        if(!valid()||turn!==sequence)return;
        total=response.total;
        const items=response.items||[];
        rows=items.map((q,i)=>({...q,id:q.qId,ordinal:i+1+offset,stage,subjectKey,role:q.isVariant?'variant':q.isMother?'mother':'practice'}));
        tip.textContent=`${total} 题 · 本页 ${rows.length} 题。点击题目下方展开解析。`;
        if(offset)list.append(button('上一页',()=>loadBank(offset-20)));
        if(response.hasMore)list.append(button('下一页',()=>loadBank(offset+20)));
        await showQuestions();
      }catch{if(turn===sequence){tip.textContent='读取失败，请核对学段或科目。';list.append(button('重试',()=>loadBank(start)));}}
    }
    async function completeAnswers(fn) {
      try{
        for(const q of chosen()){
          if(q.answer!==undefined)continue;
          const {question:item}=await get('question',{stage:q.stage,subjectKey:q.subjectKey,qId:q.id,analysis:'1'});
          if(!valid())return;
          Object.assign(q,{answer:item.answer,analysis:item.analysis});
        }
        if(valid())fn();
      }catch{tip.textContent='存在暂不可用的解析，请重新选择题目。';}
    }
    teacher.onclick=()=>completeAnswers(()=>print(setTitle(),chosen(),true));
    present.onclick=()=>completeAnswers(()=>project(setTitle(),chosen(),present));
    let timer;
    async function swap(){
      reset();role.value='all';query='';search.value='';current=null;
      book=scope.value==='handouts';root.replaceChildren();
      role.querySelector('option[value=practice]').disabled=!book;
      search.placeholder=book?'讲义名称、编号、交并补、容斥':'按题干关键词检索';
      if(!book)return loadBank();
      const turn=++sequence;
      try{
        const data=await get('documents');
        if(turn!==sequence||!valid())return;
        runId=data.runId;
        docs=data.documents.map(window.MingshiV2Components.StudentHandouts.documentInfo);
        showTree();root.append(create('p','先选讲次，再选例题和变式，或使用上方筛选。'));
      }catch{tip.textContent='暂时无法读取讲义目录。';root.append(button('重试',swap));}
    }
    role.onchange=()=>book?showQuestions():loadBank();
    scope.onchange=swap;
    search.oninput=()=>{
      query=search.value.trim().toLowerCase().replace(/\s+/g,'');
      clearTimeout(timer);
      if(book)showTree();else timer=setTimeout(()=>loadBank(),240);
    };
    try{
      const {subjects}=await get('access');
      if(!valid())return;
      if(subjects.includes('math'))scope.add(new Option('高中数学精品','handouts'));
      for(const k of subjects){
        if(!names[k])continue;
        scope.add(new Option('高中'+names[k]+'题库','senior/'+k));
        if(['cn','math','en','phys','chem'].includes(k))scope.add(new Option('初中'+names[k]+'题库','junior/'+k));
      }
      if(!scope.options.length){tip.textContent='当前没有有效任教学科，请联系教务核对派师。';return;}
      await swap();
    }catch{tip.textContent='暂时无法确认任教学科，请关闭后重新打开。';}
  }
  window.TeacherPreparation={open};
})();

;
/* frontend/components/teacher-group.js */
// One confirmation writes assessment events for several lessons. Completion
// and parent-visible comments still require their own lesson-level review.
(() => {
  'use strict';
  const key=(...parts)=>JSON.stringify(parts);
  const read=k=>{try {return sessionStorage.getItem(k);}catch {return null;}};
  function save(k,value){
    try {if(value==null) sessionStorage.removeItem(k);else sessionStorage.setItem(k,value);return true;}catch{return false;}
  }
  function open({owner,opener,lessons,request,esc,active,refresh,subjects,gradePreview}){
    const dialog=document.createElement('dialog');
    dialog.className='classroom-dialog group-entry';
    dialog.setAttribute('aria-label','小班连续录分');
    dialog.innerHTML=`<header><h2>小班连续录分</h2>
      <button type="button" class="v2-btn" data-back hidden>选择课次</button><button type="button" class="v2-btn" data-close>关闭</button></header>
      <div class="classroom-body"></div>
      <footer class="classroom-bar"><span role="status" aria-live="polite"></span>
        <button type="button" class="v2-btn v2-btn-primary" data-go>开始录分</button></footer>`;
    document.body.append(dialog);
    const $=s=>dialog.querySelector(s);
    const body=$('.classroom-body'),go=$('[data-go]'),notice=$('[role=status]'),back=$('[data-back]');
    const live=()=>dialog.open&&active();
    let busy=false,changed=false,rows=[],remembered=[],inputs=[];
    const journal=key('classroom-pending',owner);
    const lessonKey=r=>key('teacher-table',owner,r.studentId,r.lessonId);
    const commentKey=r=>key('lesson-comment',owner,r.studentId,r.lessonId);
    dialog.onclose=()=>{
      dialog.remove();
      if(active()){opener.focus({preventScroll:true});if(changed)refresh();}
    };
    $('[data-close]').onclick=()=>dialog.close();
    dialog.showModal();
    const title=r=>esc(r.studentAlias||'学员')+' · '+esc(subjects[r.subjectKey]||r.subjectKey)+' · 第 '+esc(r.lessonNumber)+' 节';
    function pick(){
      body.innerHTML=`<p>选择本次上课的学生和课次，一次最多 8 节。已结课请到原课次更正。</p>
        ${lessons.map((r,i)=>`<label class="group-option"><input type="checkbox" value="${i}" ${remembered.includes(r)?'checked':''}>
          <span>${title(r)}<small>${esc(r.date)} · ${esc(r.startTime||'未预约')} · ${esc(r.lessonId)}</small></span></label>`).join('')||'<p>当前没有可录分的课次。</p>'}`;
      body.scrollTop=0;
      back.hidden=true;
      const select=()=>{
        remembered=[...body.querySelectorAll(':checked')].map(c=>lessons[Number(c.value)]);
        go.disabled=!remembered.length||remembered.length>8;
        notice.textContent='已选 '+remembered.length+' 节'+(remembered.length>8?'，请减少至 8 节以内。':'');
      };
      body.onchange=select;select();
      go.textContent='开始录分';
      go.onclick=load;
    }
    async function load(){
      if(busy||go.disabled)return;
      busy=true;go.disabled=true;body.inert=true;notice.textContent='正在核对各课次的题号与成绩…';
      try{
        const loaded=await Promise.all(remembered.map(async r=>{
          const data=await request('lesson/preview?'+new URLSearchParams({studentId:r.studentId,lessonId:r.lessonId}));
          const units=data.handout.units.filter(u=>!u.revisit&&u.acceptanceQuestions?.length===2);
          if(data.lesson.status!=='pending'||!units.length||data.lesson.lessonId!==r.lessonId)
            throw Error((r.studentAlias||'该学员')+' 本节暂无可录分的两道绑定题，请调整选择。');
          const row={...r,units,date:data.date,revision:data.revision,bookingVersion:data.bookingVersion,
            values:[],original:[],questions:[],stale:false};
          for(const u of units)for(const q of u.acceptanceQuestions){
            const stored=data.latestOutcomes?.[u.nodeId]?.questions?.find(a=>a.qId===q.qId);
            row.original.push(String(stored?.score??''));
            row.questions.push([u.nodeId,q.qId]);
          }
          row.values=[...row.original];
          try{
            const old=JSON.parse(read(lessonKey(r)));
            if(old&&old.revision===row.revision&&old.bookingVersion===row.bookingVersion&&old.date===row.date&&
              key(old.questions)===key(row.questions)&&old.values.length===row.values.length) row.values=old.values;
            else if(old)row.stale=true;
          }catch{}
          return row;
        }));
        if(!live())return;
        rows=loaded;body.inert=false;form();
      }catch(e){if(live())notice.textContent=e.message||'核对课次失败，请重试。';}
      finally{busy=false;body.inert=false;go.disabled=false;}
    }
    function form(){
      back.hidden=false;back.onclick=pick;body.onchange=null;
      body.innerHTML=`<p>输入 0–100 的整数，按 Enter 跳到下一格，Shift + Enter 返回。整行留空可跳过。简评留到结课时再发送。</p>
        ${rows.map((r,i)=>`<section class="group-person"><h3>${title(r)}</h3>
          <small>${esc(r.date)} · ${esc(r.lessonId)}</small>
          ${r.stale?'<p role="alert">课次或成绩已更新，已按最新题号重新载入，请核对后录分。</p>':''}
          ${r.units.map((u,j)=>`<div class="group-unit"><details><summary>${esc(u.nodeTitle)}</summary>
            ${u.acceptanceQuestions.map((q,k)=>`<p>${k+1}. ${esc(q.stem)}</p>`).join('')}</details>
            ${[0,1].map(k=>`<label>第 ${k+1} 题<input class="v2-input" data-score data-row="${i}" data-cell="${2*j+k}"
              aria-label="${esc(r.studentAlias)} · ${esc(u.nodeTitle)} · 题 ${k+1}" value="${esc(r.values[2*j+k])}"
              inputmode="numeric" maxlength="3" autocomplete="off"></label>`).join('')}<output></output></div>`).join('')}
          <label>结课简评草稿<input class="v2-input" data-comment="${i}" maxlength="240" value="${esc(read(commentKey(r))||'')}"></label></section>`).join('')}`;
      inputs=[...body.querySelectorAll('[data-score]')];
      const update=unit=>{
        const pair=[...unit.querySelectorAll('[data-score]')];
        unit.querySelector('output').textContent=pair.every(valid)?gradePreview(Number(pair[0].value)+Number(pair[1].value)):'';
      };
      for(const unit of body.querySelectorAll('.group-unit'))update(unit);
      inputs.forEach((input,idx)=>{
        input.oninput=()=>{
          const row=rows[Number(input.dataset.row)];
          row.values[Number(input.dataset.cell)]=input.value;
          input.setAttribute('aria-invalid',String(!!input.value&&!valid(input)));
          update(input.closest('.group-unit'));
          const {revision,bookingVersion,date,questions,values}=row;
          status(save(lessonKey(row),JSON.stringify({revision,bookingVersion,date,questions,values})));
        };
        input.onkeydown=e=>{
          if(e.isComposing||e.key!=='Enter')return;
          e.preventDefault();
          if(!e.shiftKey&&input.value&&!valid(input)){notice.textContent='请输入 0 至 100 的整数。';return;}
          const next=inputs[idx+(e.shiftKey?-1:1)]||(e.shiftKey?input:go);
          next.focus();next.select?.();
        };
        input.onfocus=()=>input.select();
      });
      for(const field of body.querySelectorAll('[data-comment]'))field.oninput=()=>status(save(commentKey(rows[Number(field.dataset.comment)]),field.value));
      body.scrollTop=0;notice.textContent=rows.length+' 节课，共 '+inputs.length+' 个分值。';
      go.textContent='核对并批量提交';go.onclick=submit;
      window.MingshiV2App?.renderMath?.(body);
      inputs[0]?.focus();
    }
    const valid=input=>/^\d{1,3}$/.test(input.value)&&Number(input.value)<=100;
    function status(ok){
      notice.textContent=inputs.filter(valid).length+'/'+inputs.length+' 个分值 · '+(ok?'已暂存在本标签页':'未能暂存，请勿关闭');
    }
    async function submit(){
      if(busy||!live())return;
      const records=[];
      let total=0;
      for(const [i,r] of rows.entries()){
        const outcomes=[];
        for(const [j,u] of r.units.entries()){
          const pair=inputs.filter(input=>Number(input.dataset.row)===i&&Math.floor(Number(input.dataset.cell)/2)===j);
          if(pair.every(c=>!c.value)||pair.every(c=>c.value===r.original[Number(c.dataset.cell)]))continue;
          const invalid=pair.find(c=>!valid(c));
          if(invalid){notice.textContent='请完整填写这两题，分值为 0 至 100 的整数。';invalid.focus();return;}
          outcomes.push({nodeId:u.nodeId,questions:u.acceptanceQuestions.map((q,k)=>({qId:q.qId,score:Number(pair[k].value)}))});
          total+=2;
        }
        if(outcomes.length)records.push({studentId:r.studentId,lessonId:r.lessonId,date:r.date,revision:r.revision,
          bookingVersion:r.bookingVersion,outcomes,submissionId:crypto.randomUUID()});
      }
      if(!total){notice.textContent='请先录入至少一个考点的两道新成绩。';return;}
      if(!await window.MrxuDialogs.ask({title:'提交这批课堂验收？',accept:'确认提交',
        detail:records.length+' 节课，'+total+' 个分值。会同步灯盘和次日复练，暂不消课或发送简评。'} )||!live())return;
      save(journal,JSON.stringify(records));await deliver(records);
    }
    async function deliver(records){
      if(busy||!live())return;
      busy=true;go.disabled=true;back.hidden=true;body.inert=true;notice.textContent='整批写入中…';
      try{
        const result=await request('acceptance',{records});
        if(result.records?.length!==records.length||!result.records.every((r,i)=>r.assessmentId&&r.lessonId===records[i].lessonId&&r.studentId===records[i].studentId))
          throw Error('暂未取得完整回执。');
        for(const r of records)save(lessonKey(r),null);
        save(journal,null);changed=true;
        if(!live()){if(active())refresh();return;}
        body.innerHTML='<h3>本批已保存</h3>'+result.records.map(r=>`<p>${esc(r.lessonId)} · ${r.outcomes.length} 个考点 · 黄灯 ${r.outcomes.filter(o=>o.nextLight==='yellow').length} 个</p>`).join('');
        notice.textContent='简评草稿已保留，结课前请核对。';
        go.textContent='完成';go.onclick=()=>dialog.close();
      }catch(e){
        if([400,403,404,409,422].includes(e.status)){
          save(journal,null);if(live())pick();
        }else{go.textContent='核对原提交';go.onclick=()=>deliver(records);}
        notice.textContent=e.message||'未取得完整回执，可按原编号重试。';
      }finally{busy=false;go.disabled=false;body.inert=false;}
    }
    let pending;
    try{pending=JSON.parse(read(journal));}catch{}
    if(Array.isArray(pending)&&pending.length){
      notice.textContent='上批 '+pending.length+' 节课尚未取得回执，核对时会沿用原编号。';
      go.textContent='核对原提交';go.onclick=()=>deliver(pending);
    }else pick();
  }
  window.TeacherGroupEntry={open};
})();

;
/* frontend/components/phase-review.js */
(() => {
  'use strict';
  const subjects={cn:'语文',math:'数学',en:'英语',phys:'物理',chem:'化学',bio:'生物',hist:'历史',geo:'地理',politics:'政治'};
  function open({opener,student,request,active,esc}){
    const dialog=document.createElement('dialog');
    dialog.className='classroom-dialog group-entry phase-review';
    dialog.setAttribute('aria-label','阶段卷核验');
    dialog.innerHTML=`<header><h2>阶段卷核验</h2><button type="button" class="v2-btn" data-close>关闭</button></header>
      <div class="classroom-bar"><strong>${esc(student.studentAlias)} · ${esc(student.studentId)}</strong>
      <button type="button" class="v2-btn" data-back hidden>返回列表</button></div>
      <div class="classroom-body"></div>
      <footer class="classroom-bar"><span role="status"></span>
        <button type="submit" form="phase-review" class="v2-btn v2-btn-primary" hidden>确认复核</button></footer>`;
    const $=sel=>dialog.querySelector(sel);
    const body=$('.classroom-body'),status=$('[role=status]'),save=$('[type=submit]'),back=$('[data-back]');
    const studentId=student.studentId;
    let sequence=0;
    const ready=visit=>dialog.open&&active()&&sequence===visit;
    document.body.append(dialog);
    $('[data-close]').onclick=()=>dialog.close();
    dialog.onclose=()=>{dialog.remove();if(opener.isConnected)opener.focus({preventScroll:true});};
    back.onclick=()=>void load();
    dialog.showModal();
    async function load(row,notice=''){
      const visit=++sequence;
      body.replaceChildren();body.scrollTop=0;
      back.hidden=!row;save.hidden=true;
      status.textContent=notice||'正在读取阶段卷…';
      const params={studentId,...(row?{checkpointId:row.checkpointId,subjectKey:row.subjectKey}:{})};
      try{
        const data=await request('stage-review?'+new URLSearchParams(params));
        if(!ready(visit))return;
        status.textContent=notice;
        if(!row){
          body.innerHTML=`<p>学生回填先标为待核对。请拿到原卷，逐题核对独立作答和限时情况后再确认。</p>
            ${data.papers.map((r,i)=>`<button class="phase-list-row" data-paper="${i}">
              <strong>${esc(subjects[r.subjectKey]||r.subjectKey)} · ${r.number?'第 '+Number(r.number)+' 阶段':'历史阶段'}</strong>
              <span>${esc(r.recordedAt.slice(0,10))} · ${Number(r.total)} 题</span>
              <span>${r.reviewed?'已复核 · 查看或更正':'待复核'}</span></button>`).join('')||'<p>暂无回填。每完成 4 次两小时面授后，可由学生在学习资料中打开对应阶段卷。</p>'}`;
          for(const item of body.querySelectorAll('[data-paper]'))item.onclick=()=>load(data.papers[Number(item.dataset.paper)]);
          return;
        }
        const options=q=>Array.isArray(q.options)?q.options.map(v=>esc(typeof v==='string'?v:v.label||v.text||v.value||'')).join('　'):'';
        const heading=esc(subjects[row.subjectKey]||row.subjectKey)+' · '+(row.number?'第 '+Number(row.number)+' 阶段':'历史阶段');
        body.innerHTML=`<form id="phase-review" class="teacher-stack">
          <div><h3>${heading}</h3><p>${esc(data.labels.join('、'))}</p></div>
          <p>请以实际卷面为准。未见原卷时可先关闭，不会改变成绩。</p>
          ${data.questions.map((q,i)=>`<fieldset class="phase-question"><legend>第 ${i+1} 题 · ${esc(q.level)} · ${esc(q.topic)}</legend>
            <p>${esc(q.stem)}</p>${options(q)?`<p>${options(q)}</p>`:''}
            <details><summary>核对答案与解析</summary><p>${esc(q.answer)}</p><p>${esc(q.analysis)}</p></details>
            <div class="phase-marks">
            ${[true,false].map(correct=>`<label><input type="radio" name="q${i}" value="${correct?'1':'0'}" ${q.verified===correct?'checked':''} required>${correct?'正确':'有误'}</label>`).join('')}</div></fieldset>`).join('')}
          <label>限时（分钟）<input class="v2-input" type="number" min="1" max="360" step="1" name="minutes" required value="${Number(data.minutes)||''}"></label>
          ${data.reviewed?'<label>更正原因<input class="v2-input" name="reason" maxlength="240" required></label>':''}
          <label class="phase-confirm"><input type="checkbox" name="confirm" required> 已核对原卷、限时和独立作答情况</label></form>`;
        save.hidden=false;save.disabled=false;
        save.textContent=data.reviewed?'更正并留痕':'确认复核';
        window.MingshiV2App?.renderMath?.(body);
        const form=$('#phase-review');
        const preview=()=>{
          const done=form.querySelectorAll('input[type=radio]:checked').length;
          status.textContent=`已核对 ${done}/${data.questions.length} 题 · 正确 ${form.querySelectorAll('input[type=radio][value="1"]:checked').length} 题`;
        };
        form.oninput=preview;preview();
        form.onsubmit=async event=>{
          event.preventDefault();
          if(save.disabled||!ready(visit)||!form.reportValidity())return;
          const controls=new FormData(form);
          const grades=data.questions.map((q,i)=>({id:q.id,correct:controls.get('q'+i)==='1'}));
          const minutes=Number(controls.get('minutes')),reason=String(controls.get('reason')||'').trim();
          const count=grades.filter(q=>q.correct).length;
          if(!await window.MrxuDialogs.ask({title:data.reviewed?'更正阶段成绩？':'确认教师复核成绩？',
            detail:`${student.studentAlias} · ${heading}，限时 ${minutes} 分钟，正确 ${count}/${grades.length} 题。提交后可在家长档案中查看。${data.reviewed?'原记录留存，需重新签收。':''}`,
            accept:data.reviewed?'确认更正':'确认成绩',destructive:data.reviewed})||!ready(visit))return;
          save.disabled=true;back.disabled=true;form.inert=true;
          try{
            const result=await request('stage-review',{...params,version:data.version,grades,minutes,confirmed:true,
              ...(data.reviewed?{confirmCorrection:true,reason}:{})});
            if(ready(visit))await load(null,`已核验 ${result.score} / ${result.maxScore} 分。`);
          }catch(e){
            if(ready(visit))status.textContent=e.message||'回执未确认，请回列表重新核对。';
          }finally{form.inert=false;save.disabled=false;back.disabled=false;}
        };
      }catch(e){
        if(!ready(visit))return;
        status.textContent=e.message||'阶段卷暂时无法读取。';
        const retry=document.createElement('button');retry.className='v2-btn';retry.textContent='重新读取';retry.onclick=()=>load(row);
        body.append(retry);
      }
    }
    void load();
  }
  window.TeacherPhaseReview={open};
})();

;
/* frontend/components/art-teacher-progress.js */
(() => {
  'use strict';
  const views=new WeakMap();
  const keys=new Set(['cn','math','en','hist','geo','politics']);
  const request=(path,body)=>window.MingshiV2Api.requestJson('/api/teacher/'+path,body?{method:'POST',body}:{});
  const esc=value=>window.MingshiV2Api.escapeHtml(String(value??''));
  const labels={basic:'基础筑基档',advanced:'进阶拔高档'};

  function mount(root,studentId,subjects) {
    if (!root || !studentId) return;
    const allowed=new Set((subjects || []).map(s=>typeof s==='string'?s:s.key || s.subjectKey || s.subject));
    const view={studentId,request:0};
    views.set(root,view);
    const active=()=>root.isConnected && views.get(root)===view;
    const find=selector=>root.querySelector(selector);
    const show=(text)=>{if (active()) find('[data-round-status]').textContent=text;};
    root.innerHTML=`<div class="art-teacher-round"><div data-round-chart></div>
      <div data-round-levels></div><p role="status" data-round-status>正在核对任教学科…</p></div>`;

    async function refresh(preferred='',message='') {
      const number=++view.request;
      try {
        const data=await request('art-round-progress?'+new URLSearchParams({studentId}));
        if (!active() || number!==view.request || data.studentId!==studentId) return;
        const round=data.roundOne;
        const selectable=round.subjects.filter(s=>keys.has(s.subject) && allowed.has(s.subject));
        const render=window.MingshiV2Components?.ParentStudyReport?.progressMarkup;
        if (render) find('[data-round-chart]').innerHTML=render(round,true);
        const area=find('[data-round-levels]');
        if (!selectable.length) { area.replaceChildren();show('');return; }
        area.innerHTML=`<div class="art-level-box">
          <label>调整科目 <select data-round-subject class="v2-select">
          ${selectable.map(s=>`<option value="${esc(s.subject)}"${preferred===s.subject?' selected':''}>${esc(s.label)}</option>`).join('')}
          </select></label><div data-round-form></div></div>`;
        const picker=find('[data-round-subject]');
        picker.onchange=()=>void loadLevel(picker.value);
        await loadLevel(picker.value,message);
      } catch(error) {
        if (!active() || number!==view.request) return;
        if (error.status===403 || error.status===404) {root.replaceChildren();return;}
        show('首轮进度暂不可用，请刷新工作台后重试。');
      }
    }

    async function loadLevel(subjectKey,message='') {
      const number=++view.request;
      const outlet=find('[data-round-form]');
      outlet.replaceChildren();
      show('正在读取单科档位…');
      try {
        const state=await request('art-subject-level?'+new URLSearchParams({studentId,subjectKey}));
        if (!active() || number!==view.request || state.studentId!==studentId || state.subjectKey!==subjectKey) return;
        const evidence=(state.evidence || []).map(item=>'第 '+esc(item.week)+' 周 '+
          (item.status==='graded'?esc(item.points)+' / '+esc(item.total)+' 分':'待复核')).join('　');
        outlet.innerHTML=`<form class="art-level-form">
          <p>当前 · <strong>${esc(state.label)}</strong>${state.effectiveOn?'　'+esc(state.effectiveOn)+' 生效':''}</p>
          <label>能力档位 <select name="level" class="v2-select">
            ${Object.entries(labels).map(([k,v])=>`<option value="${k}"${k===state.level?' selected':''}>${v}</option>`).join('')}
          </select></label>
          <div data-policy></div>
          <label><input type="checkbox" name="locked"${state.locked?' checked':''}> 锁定档位，暂停自动晋级</label>
          <label><input type="checkbox" name="auto"${state.autoPromote?' checked':''}> 连续两次达标后自动晋级</label>
          <small>按当前筑基档连续两次正式首测计算。每次至少 5 题，得分率均达到 90%，未批完的试卷不参与晋级。</small>
          ${evidence?'<p>近期所学周测　'+evidence+'</p>':''}
          <label>调整依据（选填）<input name="reason" class="v2-input" maxlength="300" placeholder="例如，本周语境理解稳定"></label>
          <div class="teacher-actions">
            <button class="v2-btn v2-btn-primary" type="submit">保存本科设置</button>
            ${state.suggested?'<button class="v2-btn" name="suggest" type="submit">采用升档建议</button>':''}
          </div>
        </form>`;
        const form=outlet.querySelector('form');
        const {level,locked,auto,reason}=form.elements;
        const policy=()=>{
          const advanced=level.value==='advanced';
          auto.disabled=advanced || locked.checked;
          find('[data-policy]').textContent=advanced?
            '补充语境理解和易混辨析。日练和所学周测目标为中高档 60%、综合题 30%，周测达标线 90%。':
            '以核心考点和高频句为主。日练中高档目标 20%，所学周测 30%，综合题均为 10%，周测达标线 80%。';
        };
        level.onchange=policy;
        locked.onchange=policy;
        policy();show(message);
        form.onsubmit=async event=>{
          event.preventDefault();
          if (!active() || number!==view.request || view.writing) return;
          const suggest=event.submitter?.name==='suggest';
          const target=suggest?'advanced':level.value;
          const input={studentId,subjectKey,version:state.version,level:target,locked:locked.checked,
            autoPromote:target==='basic' && !locked.checked && auto.checked,
            reason:reason.value.trim() || (suggest?'采用连续两次所学周测升档建议':'教师设置')};
          view.writing=true;
          const picker=find('[data-round-subject]');
          picker.disabled=true;
          const buttons=[...form.querySelectorAll('button')];
          buttons.forEach(b=>b.disabled=true);
          show('正在保存本科设置…');
          try {
            await request('art-subject-level',input);
            if (!active() || number!==view.request) return;
            await refresh(subjectKey,'已保存'+labels[target]+'，已开始的答卷沿用原档位。');
          } catch(error) {
            if (!active() || number!==view.request) return;
            if (error.status===403) {root.replaceChildren();return;}
            if (error.status===409) await refresh(subjectKey,'档位已发生变化。页面已更新，请重新核对。');
            else show(error.message || '未能保存，请重试。');
          } finally {
            view.writing=false;
            picker.disabled=false;
            buttons.forEach(b=>b.disabled=false);
          }
        };
      } catch(error) {
        if (active() && number===view.request) {
          if (error.status===403) root.replaceChildren();
          else show('未能读取该科档位，请切换科目或刷新重试。');
        }
      }
    }
    return refresh();
  }
  window.ArtTeacherProgress={mount};
})();

;
/* frontend/components/art-teacher-materials.js */
(() => {
  'use strict';
  const api=()=>window.MingshiV2Api;
  const labels={cn:'语文',math:'数学',en:'英语',hist:'历史',geo:'地理',politics:'政治'};
  const base='/api/teacher/materials',inbox='/api/art/materials';
  const esc=value=>String(value??'').replace(/[<>"'&]/g,c=>({'<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;','&':'&amp;'}[c]));
  const day=()=>new Date(Date.now()+28800000).toISOString().slice(0,10);
  const request=(path,params,body)=>api().requestJson(path+(params?'?'+new URLSearchParams(params):''),
    body?{method:'POST',body,timeoutMs:45000}:{cache:'no-store'});
  const button=(action,text,value='',kind='')=>`<button type="button" class="v2-btn v2-btn-sm ${kind}" data-am="${action}" data-id="${esc(value)}">${esc(text)}</button>`;
  const option=(value,text,selected=false)=>`<option value="${esc(value)}" ${selected?'selected':''}>${esc(text)}</option>`;
  const fields=(items,selected)=>items.map(k=>option(k,labels[k],selected===k)).join('');
  const sessions=new WeakMap();
  function start(root,title){
    const actor=api().getSessionAuth?.();
    const token={},owner=actor?.accountId||actor?.studentId;
    sessions.set(root,token);
    const current=()=>{
      const session=api().getSessionAuth?.();
      return sessions.get(root)===token&&root.isConnected&&(session?.accountId||session?.studentId)===owner;
    };
    root.innerHTML=`<section class="am-desk v2-card">
      <style>
      .am-desk{--am-edge:#d7e3e1;display:grid;gap:12px;min-width:0;overflow-wrap:anywhere;text-align:left;font-weight:400}
      .am-desk :is(article,details,.am-box){border:1px solid var(--am-edge);border-radius:12px;padding:12px;min-width:0}
      .am-desk summary{cursor:pointer;font-weight:700;padding:5px 0}
      .am-desk h3,.am-desk h4,.am-desk p{margin:4px 0 8px;line-height:1.6}
      .am-desk :is(h3,h4){font-size:16px}.am-desk p{white-space:pre-wrap}
      .am-desk .am-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,190px),1fr));gap:10px}
      .am-desk :is(input:not([type=checkbox]),textarea,select){display:block;width:100%;min-width:0;max-width:100%;box-sizing:border-box;margin:4px 0;padding:8px;border:1px solid #b6ccc7;border-radius:8px;font:inherit;background:white;color:#16403a}
      .am-desk button{margin:3px 5px 3px 0;max-width:100%;white-space:normal;min-height:36px}
      .am-desk .am-primary{background:#105c52;color:white;border-color:transparent}
      .am-desk label{display:block;font-size:14px;margin:6px 0;min-width:0}
      .am-desk .am-flow{display:grid;gap:9px;margin:8px 0;min-width:0}
      .am-desk small,.am-desk .am-note{font-size:13px;color:#486863;line-height:1.6}
      .am-desk .am-alert{color:#9f4b0d;font-weight:600}
      .am-desk .am-mark{color:#125646;background:#eef8f4;padding:8px;border-radius:8px}
      .am-desk [role=status]:empty,.am-desk [hidden]{display:none!important}
      .am-desk [role=status]{padding:9px;border-left:3px solid #178474;background:#eef8f4;color:#14483f}
      .am-desk .am-row{display:flex;flex-wrap:wrap;gap:6px;align-items:center;min-width:0}
      </style><h3>${title}</h3><div role="status" aria-live="polite"></div><div data-shell></div></section>`;
    const find=sel=>root.querySelector(sel);
    const message=text=>{if(current())find('[role=status]').textContent=text};
    const controls=find('[data-shell]');
    let busy=false;
    async function run(action){
      if(!current()||busy)return;
      busy=true;
      controls.inert=true;
      message('正在读取…');
      try{message(await action()||'')}
      catch(error){message(error.message||'连接中断，请稍后再试。')}
      finally{busy=false;controls.inert=false}
    }
    return {run,find,current,controls};
  }
  async function download(path,params,name,current){
    if(window.MingshiWechatDownload?.block())return;
    const code=api().getAccessCode?.();
    const reply=await fetch(path+'?'+new URLSearchParams({...params,download:'1'}),
      {cache:'no-store',headers:code?{'X-Paper-Access-Code':code}:{}});
    if(!reply.ok){const err=await reply.json().catch(()=>({}));if(err.error==='library_download_required')window.MrxuExportPermission?.(err,path+'?'+new URLSearchParams({...params,download:'1'}));throw Error(err.message||'下载失败。')}
    const data=await reply.blob();
    if(!current())return;
    const href=URL.createObjectURL(data),anchor=Object.assign(document.createElement('a'),{download:name,href});
    document.body.append(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(href),10000);
    return '已请求下载。';
  }
  function mount(root,studentId,subjects){
    if(!root||!studentId)return;
    const keys=(subjects||Object.keys(labels)).filter(k=>Object.hasOwn(labels,k));
    if(!keys.length)return;
    const {run,find,current,controls}=start(root,'课前学情与讲义作业');
    let subjectKey=keys[0],classId='',lessonDate=day(),date=day(),library,detail;
    const scope=()=>({studentId,classId,subjectKey});
    const name=id=>library.roster.find(r=>r.id===id)?.name||id;
    const point=id=>library.points.find(r=>r.id===id)?.title||id;
    const drafts=new Map();
    const key=()=>[studentId,classId,subjectKey,lessonDate].join('|');
    const content=()=>drafts.get(key())||{};
    const get=field=>find('[name="'+field+'"]')?.value||'';
    function remember(){
      if(!find('[name="title"]'))return;
      const data={...content(),title:get('title'),body:get('body'),homework:get('homework'),pointId:get('point'),lessonId:get('lesson'),
        file:find('[name="file"]')?.files[0]||content().file,keepAttachment:Boolean(find('[name="keep"]')?.checked)};
      drafts.set(key(),data);
    }
    const paging=(action,offset,more,step)=>`<div class="am-row">${offset>0?button(action,'上一页',offset-step):''}${more?button(action,'下一页',offset+step):''}</div>`;
    async function refresh(offset=0){
      const response=await request(base,{...scope(),lessonDate,offset});
      if(!current())return;
      library=response;
      const model=content();
      const lessonOptions=library.ids.length===1?library.lessons.filter(l=>l.status!=='cancelled'):[];
      controls.innerHTML=`<div class="am-grid">
        <label>科目<select name="subject">${fields(keys,subjectKey)}</select></label>
        <label>查看与派发范围<select name="group">${option('',name(studentId),!classId)}
          ${library.groups.map(c=>option(c.id,c.name+' · '+c.members.length+'人',c.id===classId)).join('')}</select></label>
        <label>授课日期<input type="date" name="lessonDate" value="${lessonDate}"></label></div>
        <p class="am-note">当前范围　${esc(library.ids.map(name).join('、'))}</p>
        <details><summary>新建本科班级</summary>
          <label>班名<input name="className" maxlength="40"></label><div class="am-grid">${library.roster.map(r=>`<label><input type="checkbox" name="member" value="${esc(r.id)}" ${r.id===studentId?'checked':''}> ${esc(r.name)}</label>`).join('')}</div>
          ${button('class','保存班级')}</details>
        <details open><summary>课前学情 · 原答与薄弱点</summary>
          <label>学习日期<input type="date" name="date" value="${date}"></label>
          <small>按北京时间查看提交。另列当前仍需复习的旧错题及薄弱考点。</small>
          <div data-events class="am-flow"></div></details>
        <div class="am-box"><h4>关联课次与考点</h4><div class="am-grid">
          <label>课次<select name="lesson">${option('','仅按日期关联')}
            ${lessonOptions.map(l=>option(l.lesson_id,'第 '+l.lesson_number+' 课 · '+(l.status==='done'?'已完成':'待授课'),l.lesson_id===model.lessonId)).join('')}</select></label>
          <label>考点<select name="point">${option('','请选择现有考点')}
            ${library.points.map(p=>option(p.id,p.title+' · '+p.id,p.id===model.pointId)).join('')}</select></label></div>
          <div data-classic hidden><label>已讲篇目<select name="classic"></select></label></div>
          ${button('taught','确认实际已讲')}
          <small>只影响本科后续任务。已有排课时请逐人选择已完成课次，保存或派发讲义不会触发插队。</small>
          ${library.taught.map(t=>`<p class="am-mark">${esc(name(t.student_id))} 已讲　${esc(point(t.point_id))} ${esc(library.classics?.find(c=>c.id===t.classic_key)?.title||t.classic_key)}</p>`).join('')}</div>
        <details open><summary>新建讲义或作业</summary>
          <label>标题<input name="title" value="${esc(model.title)}" maxlength="120" placeholder="例如，赤壁怀古随堂练"></label>
          <label>讲义文本<textarea name="body" rows="3" maxlength="12000">${esc(model.body)}</textarea></label>
          <label>附件 · 单个文件，最多 10 MB<input name="file" type="file" accept=".pdf,.docx,.jpeg,.jpg,.webp,.png"></label>
          <div data-file>${esc(model.file?.name)}</div>
          ${model.parentFile?`<label><input name="keep" type="checkbox" ${model.keepAttachment?'checked':''}> 沿用原附件 ${esc(model.parentFile)}，另选文件会替代此项</label>`:''}
          <label>作业内容<textarea name="homework" rows="3" maxlength="8000" placeholder="填写后，学员可在线提交文字作答。">${esc(model.homework)}</textarea></label>
          ${button('save','保存新草稿','','am-primary')}
          <small>先保存后派发。复用只复制资料内容，需重新核对课次和收件人。</small></details>
        <section class="am-box"><h4>待加入作业与周测</h4><div data-candidates></div></section>
        <section class="am-box"><h4>本科历史资料</h4><div class="am-flow">${library.history.map(m=>`<article>
          <small>${esc(m.lesson_date)} · ${m.sent_at?'已派发':'草稿'} · ${esc(m.recipients.map(name).join('、'))}</small>
          <h4>${esc(m.title)}</h4><small>${esc(point(m.point_id))}</small>
          <details><summary>查看内容</summary><p>${esc(m.body)}</p><p>${esc(m.homework)}</p></details>
          ${m.file_name?button('file',m.file_name,m.id):''}${button('reuse','复用为新稿',m.id)}
          ${!m.sent_at&&m.ownedSelection?button('publish','核对派发',m.id,'am-primary'):''}</article>`).join('')||'<small>暂无可复用的历史资料。</small>'}</div>
          ${paging('history',library.offset,library.more,20)}</section>`;
      showClassic();
      candidates();
      await timeline();
    }
    function showClassic(){
      const selected=get('point');
      const items=(library.classics||[]).filter(c=>c.nodeId===selected||selected==='senior_cn_c13_i4');
      find('[data-classic]').hidden=subjectKey!=='cn'||!items.length;
      find('[name="classic"]').innerHTML=option('','仅标记考点')+items.map(c=>c.preview
        ?`<option disabled>${esc(c.title)} · 预览，未启用</option>`
        :option(c.id,c.title+(c.tier===2?' · 选背':''))).join('');
    }
    function candidates(){
      find('[data-candidates]').innerHTML=`<small>勾选的作业项只发给对应学员。周测候选需先设置本科档位。出卷时只取已学题或同考点适用题，未匹配的保留在候选清单。</small>
        ${library.drafts.map(d=>`<label>${d.target==='homework'?`<input name="draft" type="checkbox" value="${esc(d.id)}"> 作业`:'周测'} · ${esc(name(d.student_id))}　${esc(d.prompt)}</label>`).join('')||'<p>暂无候选。</p>'}`;
    }
    async function timeline(offset=0){
      const data=await request('/api/teacher/learning-detail',{...scope(),date,offset});
      if(!current())return;
      detail=data;
      find('[data-events]').innerHTML=`<div class="am-note">共 ${data.total} 条 ${data.unavailable.length?' · 部分历史来源未启用或超过单次显示上限':''}</div>${data.events.map((e,i)=>`<article>
        <div><b>${esc(name(e.studentId))} · ${esc(e.label)}</b>　<span class="${e.weak?'am-alert':''}">${esc(e.result)}</span></div>
        <p>${esc(e.prompt)}</p><p class="am-note">原答　${esc(e.answer)}</p>
        ${e.weak&&(e.questionId||e.pointId)?button('homework','加下次作业',i)+button('weekly','加下次周测',i):''}</article>`).join('')||'<small>此日暂无明细。</small>'}
        ${paging('timeline',data.offset,data.total>data.offset+60,60)}`;
    }

    controls.onchange=event=>{
      const field=event.target.name;
      if(field==='point')showClassic();
      if(field==='file'){
        const file=event.target.files[0];
        drafts.set(key(),{...content(),file,requestId:null});
        find('[data-file]').textContent=file?.name||'';
      }
      if(field==='date'&&event.target.value)return run(async()=>{date=get('date');await timeline()});
      if(['subject','group','lessonDate'].includes(field))run(async()=>{
        remember();
        const before={subjectKey,classId,lessonDate},old=controls.innerHTML;
        if(field==='subject'){subjectKey=get('subject');classId=''}
        if(field==='group')classId=get('group');
        if(field==='lessonDate')lessonDate=get('lessonDate')||day();
        try{await refresh()}
        catch(error){
          if(current()&&controls.innerHTML===old){
            subjectKey=before.subjectKey;classId=before.classId;lessonDate=before.lessonDate;
            find('[name="subject"]').value=subjectKey;
            find('[name="group"]').value=classId;
            find('[name="lessonDate"]').value=lessonDate;
          }
          throw error;
        }
      });
    };
    controls.oninput=event=>{
      if(['title','body','homework','lesson','point','keep'].includes(event.target.name))
        drafts.set(key(),{...content(),requestId:null});
    };
    controls.onclick=event=>{
      const el=event.target.closest('[data-am]');
      if(!el)return;
      const {am:action,id}=el.dataset;
      const select=name=>Array.from(root.querySelectorAll('[name="'+name+'"]:checked'),box=>box.value);
      run(async()=>{
        if(action==='load')return refresh();
        remember();
        if(action==='timeline')return timeline(Number(id));
        if(action==='history')return refresh(Number(id));
        if(action==='class'){
          const result=await request(base,null,{...scope(),action,name:get('className'),members:select('member')});
          if(!current())return;
          const previous=classId;
          classId=result.classId;
          try{await refresh()}catch(error){classId=previous;throw error}
          return '已建立班级。';
        }
        if(action==='weekly'||action==='homework'){
          const e=detail.events[Number(id)];
          const payload={...scope(),date:detail.date,offset:detail.offset,target:action,ownerId:e.studentId,kind:e.kind,
            sourceId:e.sourceId,questionId:e.questionId,pointId:e.pointId};
          const saved=await request('/api/teacher/assignment-drafts',null,payload);
          if(!current())return;
          if(!library.drafts.some(d=>d.id===saved.id)){
            const checked=select('draft');
            library.drafts.unshift({id:saved.id,target:action,student_id:e.studentId,prompt:e.prompt});
            candidates();
            for(const box of root.querySelectorAll('[name="draft"]'))box.checked=checked.includes(box.value);
          }
          el.textContent='已加入'+(action==='weekly'?'周测':'作业');
          return '已加入该学员的候选清单，未派发。';
        }
        const form=content();
        if(action==='taught'||action==='save'){
          if(!form.pointId)throw Error('请先选择考点。');
          const common={...scope(),action,lessonDate,lessonId:form.lessonId,pointId:form.pointId};
          if(action==='taught'){
            const classicKey=find('[data-classic]').hidden?'':get('classic');
            const title=library.classics?.find(c=>c.id===classicKey)?.title;
            if(!window.confirm('确认已于 '+lessonDate+' 向 '+library.ids.map(name).join('、')+' 讲授“'+point(form.pointId)+(title?' · '+title:'')+'”吗？'))return;
            await request(base,null,{...common,classicKey});
            if(current())await refresh();
            return '已记录实际授课。';
          }
          if(!form.title.trim())throw Error('请填写标题。');
          if(form.file?.size>10*1024*1024)throw Error('附件不能超过 10 MB。');
          form.requestId ||=crypto.randomUUID();
          const {file,parentFile,...data}=form;
          const body=new FormData();
          body.append('input',JSON.stringify({...data,...common}));
          if(file)body.append('file',file);
          await request(base,null,body);
          if(!current())return;
          drafts.set(key(),{lessonId:form.lessonId,pointId:form.pointId});
          await refresh();
          return '已保存新草稿。请到本科历史资料核对派发。';
        }
        const row=library.history.find(r=>r.id===id);
        if(action==='file')return download(base,{...scope(),id},row.file_name,current);
        if(action==='reuse'){
          if((form.title||form.body||form.homework||form.file)&&!window.confirm('复用将替换本次尚未保存的编辑内容。继续吗？'))return;
          drafts.set(key(),{title:row.title,body:row.body,homework:row.homework,pointId:row.point_id,
            parentId:id,parentFile:row.file_name,keepAttachment:!!row.file_name,lessonId:''});
          await refresh();
          find('[name="title"]')?.focus();
          return '已带入历史内容，请重新选择课次、确认范围并保存为新稿。';
        }
        if(action==='publish'){
          const draftIds=select('draft');
          const names=library.ids.map(name).join('、');
          const desc=labels[subjectKey]+' · '+row.lesson_date+' · '+row.title+'\n收件人 '+names+'\n个人作业候选 '+draftIds.length+' 条';
          if(!window.confirm('请核对即将派发的内容\n'+desc)||!window.confirm('确定正式发送这份资料吗？\n'+desc))return;
          await request(base,null,{...scope(),id,action,draftIds});
          if(current())await refresh();
          return '已按收件人分别派发。';
        }
      });
    };
    controls.innerHTML=button('load','查看学情与讲义','','am-primary');
  }
  function mountStudent(root,subjects){
    if(!root)return;
    const {run,find,current,controls}=start(root,'老师发来的讲义与作业');
    let items=[],offset=0;
    async function refresh(start=0){
      const result=await request(inbox,{offset:start});
      if(!current())return;
      offset=result.offset;
      items=result.materials;
      controls.innerHTML=`<div class="am-flow">${items.map((m,i)=>`<article>
        <small>${esc(labels[m.subject_key])} · ${esc(m.lesson_date)} · ${esc(m.point_title)}</small><h4>${esc(m.title)}</h4>
        ${m.body?`<p>${esc(m.body)}</p>`:''}${m.file_name?button('file','下载 '+m.file_name,i):''}
        ${m.homework||m.extras.length?`<p class="am-mark">作业　${esc([m.homework,...m.extras].filter(Boolean).join('\n'))}</p>
        ${m.submitted_at?`<p>已提交　${esc(m.answer)}</p>`:`<label>文字作答<textarea maxlength="8000" data-answer="${i}" rows="4"></textarea></label>${button('submit','提交作业',i,'am-primary')}`}`:''}
      </article>`).join('')||'<p>暂无收到的资料。</p>'}</div>
      ${offset>0?button('page','上一页',offset-20):''}${result.more?button('page','下一页',offset+20):''}`;
    }
    controls.onclick=event=>{
      const el=event.target.closest('[data-am]');
      if(!el)return;
      const {am:action,id}=el.dataset;
      const index=Number(id),row=items[index];
      run(async()=>{
        if(action==='load')return refresh();
        if(action==='page'){
          if([...root.querySelectorAll('textarea')].some(el=>el.value)&&!window.confirm('翻页将离开本页未提交的作答，确定继续吗？'))return;
          return refresh(index);
        }
        if(action==='file')return download(inbox,{id:row.id},row.file_name,current);
        if(action==='submit'){
          const box=find('[data-answer="'+index+'"]'),answer=box.value.trim();
          if(!answer)throw Error('请先填写作答。');
          if(!window.confirm('确认提交《'+row.title+'》作业？提交后保留这份原答。'))return;
          await request(inbox,null,{id:row.id,answer});
          if(!current())return;
          box.readOnly=true;el.disabled=true;el.textContent='已提交';
          return '老师现在可以看到这份作答。';
        }
      });
    };
    controls.innerHTML=button('load','查看收到的资料','','am-primary');
  }
  window.ArtTeacherMaterials={mount,mountStudent};
})();


