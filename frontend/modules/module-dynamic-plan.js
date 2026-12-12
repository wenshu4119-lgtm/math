(() => {
  'use strict';

  const api = () => window.MingshiV2Api;
  const store = () => window.MingshiV2Store;
  const app = () => window.MingshiV2App;
  const esc = value => api().escapeHtml(value);
  const shortcuts = [300, 350, 400, 450, 520];
  const learningAbilityLabels = {
    fast: '基础扎实／吸收较快 ×0.95',
    regular: '常规／接受能力一般 ×1.15',
    intensive: '极度薄弱／需反复磨练 ×1.30'
  };
  const seniorCombinations = {
    humanities: { label: '历史 + 地理 + 政治', keys: ['cn', 'math', 'en', 'hist', 'geo', 'politics'] },
    sciences: { label: '物理 + 化学 + 生物', keys: ['cn', 'math', 'en', 'phys', 'chem', 'bio'] }
  };
  const viewByScope = new Map();
  const basePath = '/api/plan';

  function request(path, options) {
    return api().requestJson(`${basePath}/${path}`, options);
  }

  function post(path, body) {
    return request(path, { method: 'POST', body, timeoutMs: 30000 });
  }

  function asNumber(value) {
    if (value === '' || value === null || value === undefined) return null;
    const number = Number(value);
    return Number.isFinite(number) ? number : null;
  }

  function firstNumber(...values) {
    for (const value of values) {
      const number = asNumber(value);
      if (number !== null) return number;
    }
    return null;
  }

  function firstScore(...values) {
    const score = firstNumber(...values);
    return score === null ? null : Math.round(score);
  }

  function showNumber(value, unit = '') {
    const number = unit === '分' ? firstScore(value) : asNumber(value);
    return number === null ? '—' : `${number}${unit ? ` ${unit}` : ''}`;
  }

  const toast = (message, type = 'warn') => app()?.toast?.(message, type);
  const today = () => store().todayShanghaiIso();
  const isAdmin = () => app()?.getSession?.()?.role === 'admin';
  const loggedIn = () => Boolean(api().isLoggedIn() && !isAdmin() && app()?.getSession?.()?.studentId);
  const canEstimate = () => isAdmin() ? api().isLoggedIn() : loggedIn();
  const canWrite = state => loggedIn() && !state.scenePreview;
  const isStudent = () => app()?.getSession?.()?.role === 'student';
  const lockedTotalScore = () => isStudent() ? firstScore(app()?.getSession?.()?.lockedTargetScore) : null;

  function savedCalendarLocked(view) {
    if (!isStudent()) return false;
    const selected = view.draft.subject;
    return Boolean(view.plan?.planId && (selected === 'total' || planScope(view.plan) === selected) ||
      (view.plans || []).some(entry => selected === 'total' || planScope(entry.plan || entry) === selected));
  }

  function singleMembershipSubjects(state, account = app()?.getSession?.()) {
    if (!account || state.scenePreview) return null;
    if (Array.isArray(account.enrolledSubjects)) return new Set(account.enrolledSubjects);
    if (!account.scopedMembership) return null;
    const band = state.stage === 'art_culture' || (state.stage === 'senior' && account.gradeBand === 'art') ? 'art' : state.stage;
    const grants = (account.subscriptions || []).filter(item => item.allowedBand === band || item.allowedBand === 'all');
    if (!grants.length || grants.some(item => !item.allowedSubject && ['full_sprint', 'all_subjects'].includes(item.scopeType))) return null;
    return new Set(grants.map(item => item.allowedSubject).filter(Boolean));
  }

  function subjectIndex(state, granted) {
    const account = app()?.getSession?.();
    const weekend = state.activeScene === 'weekend_burst' || account?.user_scene === 'weekend_burst';
    const bound = state.sceneSubjects?.length ? state.sceneSubjects : account?.subjectKeys || [];
    const fallback = (window.MingshiV2Data?.SUBJECT_ORDER || {})[state.stage === 'art_culture' ? 'senior' : state.stage] || [];
    const subjects = store().getSubjectsForStage(state.stage)
      .filter(subject => granted ? granted.has(subject.key) : !weekend || bound.includes(subject.key));
    return subjects.map(subject => ({
      ...subject, maxScore: firstScore(subject.maxScore, fallback.find(item => item.key === subject.key)?.maxScore,
        state.stage === 'junior' ? ({ cn:120,math:120,en:120,phys:70,chem:50,politics:60,hist:60 })[subject.key]
          : ['cn','math','en'].includes(subject.key) ? 150 : 100)
    }));
  }

  function previousGoal(state) {
    const goal = state.goalPlanning?.[state.stage] || state.goalPlanning;
    return goal?.stage && goal.stage !== state.stage ? {} : goal || {};
  }

  function isSenior(state) {
    return state.stage === 'senior' || state.stage === 'art_culture';
  }

  function subjectsForCombo(subjects, combo) {
    return (seniorCombinations[combo]?.keys || []).filter(key => subjects.some(subject => subject.key === key));
  }

  const sum = values => values.reduce((total, value) => total + value, 0);

  function legacyLaneScores(rows, fraction, total, lowerBounds = {}) {
    const out = {};
    const entries = rows.flatMap(row => {
      const raw = fraction(row);
      if (raw === null) return [];
      const key = row.subjectKey;
      const low = lowerBounds[key] || 0;
      const high = firstScore(row.maxScore) ?? 750;
      out[key] = Math.min(high, Math.max(low, Math.floor(raw)));
      return [{ key, low, high, fraction: raw - Math.floor(raw), raw }];
    });
    let remaining = (firstScore(total) ?? Math.round(sum(entries.map(entry => entry.raw)))) - sum(Object.values(out));
    const ordered = [...entries].sort((a, b) => remaining < 0 ? a.fraction - b.fraction : b.fraction - a.fraction);
    while (remaining) {
      const direction = Math.sign(remaining);
      const next = ordered.filter(row => direction > 0 ? out[row.key] < row.high : out[row.key] > row.low);
      if (!next.length) break;
      for (const row of next) {
        out[row.key] += direction;
        remaining -= direction;
        if (!remaining) break;
      }
    }
    return out;
  }

  function defaultExamDate() {
    return `${Number(today().slice(0, 4)) + 1}-06-07`;
  }

  function draftFor(state, scope, subjects) {
    const goal = previousGoal(state);
    const track = String(goal.subjectCombo || goal.profile?.track || '');
    const combo = track.includes('物') || track === 'sciences' ? 'sciences' : 'humanities';
    const saved = { ...(goal.subjectScores || {}), ...(state.subjectBaselines?.[state.stage] || {}) };
    const baselines = Object.fromEntries(subjects.map(({ key }) => [key, firstScore(saved[key]?.current, saved[key]?.currentScore, saved[key]) ?? '']));
    return {
      subject: scope,
      combo,
      subjectKeys: isSenior(state) ? subjectsForCombo(subjects, combo) : subjects.map(subject => subject.key),
      baselines,
      targetScore: scope === 'total' ? firstScore(lockedTotalScore(), goal.targetScore, state.targetScoreTier) ?? '' : '',
      targets: {},
      manualTargets: new Set(),
      examDate: goal.examDate || goal.deadline || defaultExamDate(),
      learningAbility: 'regular',
      juniorMathMax: 120
    };
  }

  function planScope(plan) {
    if (plan?.subject) return plan.subject === 'all' ? 'total' : plan.subject;
    const subjects = plan?.subjects || plan?.config?.subjects;
    if (plan?.scope === 'single' && subjects?.length === 1) return subjects[0].subjectKey;
    if (plan?.config?.subject) return plan.config.subject === 'all' ? 'total' : plan.config.subject;
    return 'total';
  }

  function viewFor(state, fixedSubject = '') {
    const account = app()?.getSession?.();
    const owner = (account?.role === 'admin' ? account.accountId : account?.studentId || state.studentId) || 'guest';
    const granted = singleMembershipSubjects(state, account);
    const subjects = subjectIndex(state, granted);
    const preferred = subjects.find(item => item.key === state.selectedSubject)?.key || subjects[0]?.key || '';
    if (granted && !subjects.some(item => item.key === fixedSubject)) fixedSubject = subjects.length === 1 ? preferred : '';
    const key = [owner, state.sceneCategory || state.activeScene, state.stage, Boolean(state.scenePreview), fixedSubject,
      granted ? [...granted].sort().join(',') : ''].join(':');
    if (!viewByScope.has(key)) {
      const subject = fixedSubject || (subjects.length === 1 ? preferred : 'total');
      const draft = draftFor(state, subject, subjects);
      if (granted) draft.subjectKeys = subjects.map(item => item.key);
      viewByScope.set(key, {
        key, owner, stage: state.stage, state, subjects, fixedSubject, singleMembership: Boolean(granted),
        draft,
        plan: undefined, progress: null, editing: false, message: '', error: ''
      });
    }
    const view = viewByScope.get(key);
    view.state = state;
    view.subjects = subjects;
    return view;
  }

  function updateInputFromPlan(view) {
    const { plan } = view;
    if (!plan || view.editing) return;
    const config = plan.config || plan;
    const draft = view.draft;
    const rows = config.subjects || plan.subjectPlans || [];
    const scope = planScope(plan);
    if ((view.fixedSubject && scope !== view.fixedSubject) ||
        (view.singleMembership && scope !== 'total' && !view.subjects.some(item => item.key === scope))) return;
    if (view.singleMembership && draft.subject === 'total' && scope !== 'total') {
      for (const entry of view.plans || []) {
        const lane = entry.plan || entry;
        const key = planScope(lane);
        if (!draft.subjectKeys.includes(key)) continue;
        draft.baselines[key] = firstScore(lane.startScore) ?? draft.baselines[key];
        draft.targets[key] = firstScore(lane.targetScore) ?? draft.targets[key];
      }
      return;
    }
    draft.subject = scope;
    const subjectKeys = rows.map(item => item.subjectKey).filter(Boolean);
    if (scope === 'total' && subjectKeys.length && !view.singleMembership) {
      draft.subjectKeys = subjectKeys;
      draft.combo = Object.keys(seniorCombinations).find(key => seniorCombinations[key].keys.length === subjectKeys.length &&
        seniorCombinations[key].keys.every(subject => subjectKeys.includes(subject))) || 'saved';
    }
    const start = firstScore(config.startScore, config.baselineTotal, plan.startScore);
    const target = firstScore(config.targetScore, config.targetTotal, plan.targetTotal, plan.targetScore);
    const starters = legacyLaneScores(rows, row => firstNumber(row.startScore, row.baselineScore, row.currentScore), start);
    Object.assign(draft.baselines, starters);
    Object.assign(draft.targets, legacyLaneScores(rows, row => firstNumber(row.targetScore), target, starters));
    if (scope !== 'total' && !rows.length) draft.baselines[scope] = start ?? draft.baselines[scope];
    draft.targetScore = target ?? draft.targetScore;
    draft.examDate = config.examDate || config.deadline || plan.examDate || plan.deadline || draft.examDate;
    draft.learningAbility = config.learningAbility || plan.learningAbility || plan.delivery?.learningAbility?.key || 'regular';
    if (view.stage === 'junior' && scope === 'math') draft.juniorMathMax = plan.maxScore === 150 ? 150 : 120;
    draft.manualTargets.clear();
  }

  function updateViews(view) {
    if (view.setupRoot?.isConnected) drawSetup(view);
    if (view.dashboardRoot?.isConnected) drawDashboard(view);
  }

  function syncProgress(view, result) {
    if (app()?.getSession?.()?.studentId === view.owner) store().syncDynamicPlans?.(result);
  }

  async function refresh(view, { force = false } = {}) {
    if (!loggedIn()) return;
    const scope = view.fixedSubject || view.dashboardSubject || (view.singleMembership ? view.draft.subject : 'total');
    if (view.loading && view.requestScope === scope) return view.loading;
    if (!force && view.activeScope === scope && view.lastRead && (Date.now() - view.lastRead < 4000)) return;
    view.requestScope = scope;
    const marker = (view.readSequence || 0) + 1;
    view.readSequence = marker;
    view.readError = '';
    view.loading = request(`progress?${new URLSearchParams({ stage: view.stage, subject: scope })}`)
      .then(result => {
        if (view.readSequence !== marker) return;
        view.plan = result.plan || null;
        view.plans = result.plans || view.plans || [];
        view.progress = result.progress || null;
        view.deliveryProgress = result.deliveryProgress || null;
        view.activeScope = scope;
        updateInputFromPlan(view);
        view.lastRead = Date.now();
        syncProgress(view, result);
      })
      .catch(error => {
        if (view.readSequence === marker) view.readError = error.message || '读取动态计划失败。';
      })
      .finally(() => {
        if (view.readSequence !== marker) return;
        view.loading = null;
        updateViews(view);
      });
    return view.loading;
  }

  function markEdited(view) {
    view.editRevision = (view.editRevision || 0) + 1;
    view.editing = true;
    view.preview = null;
    view.message = '';
    view.error = '';
  }

  function selectedSubjects(view) {
    const { draft } = view;
    const keys = draft.subject === 'total' ? draft.subjectKeys : [draft.subject];
    const index = new Map(view.subjects.map(item => [item.key, item]));
    return keys.map(key => index.get(key)).filter(Boolean);
  }

  function scoreRows(view) {
    const { draft } = view;
    const targetScore = firstScore(draft.targetScore);
    const juniorMath = view.stage === 'junior' && draft.subject === 'math';
    return selectedSubjects(view).map(row => ({ ...row, maxScore: juniorMath ? draft.juniorMathMax : row.maxScore,
      start: firstScore(draft.baselines[row.key]),
      target: draft.subject === 'total' ? firstScore(draft.targets[row.key]) : targetScore }));
  }

  function draftAssessment(view) {
    const { draft } = view;
    const rows = scoreRows(view);
    const startScore = sum(rows.map(row => row.start ?? 0));
    const maxScore = sum(rows.map(row => row.maxScore));
    const totalAllocated = sum(rows.map(row => row.target ?? 0));
    const grouped = view.singleMembership && draft.subject === 'total';
    const incomplete = rows.some(row => row.target === null);
    const targetScore = grouped ? incomplete ? null : totalAllocated : firstScore(draft.targetScore);
    const invalidStart = rows.find(row => row.start === null || row.start < 0 || row.start > row.maxScore);
    const invalidTarget = rows.find(row => row.target !== null && (row.target < row.start || row.target > row.maxScore));
    let scoreError = '';
    if (!rows.length) scoreError = '请至少选择一门科目。';
    else if (invalidStart) scoreError = `请填写${invalidStart.short || invalidStart.label}起步分（0–${invalidStart.maxScore}）。`;
    else if (!grouped && draft.subject === 'total' && targetScore !== null && targetScore < (lockedTotalScore() ?? 0)) scoreError = '已锁定的总目标须由教务审核调整。';
    else if ((!grouped || !incomplete) && (targetScore === null || targetScore <= startScore || targetScore > maxScore)) scoreError = `目标分须高于起步分 ${startScore}，且不超过 ${maxScore} 分。`;
    const allocationError = invalidTarget ? `${invalidTarget.short || invalidTarget.label}目标须介于起步分 ${invalidTarget.start} 与满分 ${invalidTarget.maxScore} 之间。`
      : incomplete ? grouped ? '请填写各报名学科的目标分。' : '请先智能拆解或填写各科目标。'
        : targetScore !== totalAllocated ? '各科目标之和须等于目标总分。' : '';
    const timingError = !draft.examDate || draft.examDate <= today() ? '请选择晚于今日的考试截止日。' : '';
    return { rows, startScore, targetScore, maxScore, totalAllocated, scoreError, allocationError, timingError };
  }

  function formPayload(view, model) {
    const { draft, state } = view;
    if (draft.subject !== 'total') {
      return {
        stage: state.stage,
        scope: 'single_subject',
        target_subject: draft.subject,
        current_score: model.startScore,
        target_score: model.targetScore,
        exam_date: draft.examDate,
        ability_level: draft.learningAbility,
        delivery: true,
        ...(view.stage === 'junior' && draft.subject === 'math' ? { juniorMathMax: draft.juniorMathMax } : {})
      };
    }
    return {
      stage: state.stage, subject: draft.subject, startScore: model.startScore, targetScore: model.targetScore,
      ...(view.singleMembership ? { scope: 'enrolled_subjects' } : {}),
      examDate: draft.examDate, delivery: true, learningAbility: draft.learningAbility,
      subjects: model.rows.map(row => ({ subjectKey: row.key, maxScore: row.maxScore, startScore: row.start,
        ...((view.singleMembership || draft.manualTargets.has(row.key)) && row.target !== null ? { targetScore: row.target } : {}) }))
    };
  }

  function previewStats(plan) {
    const feasibility = plan.feasibility || {};
    const capacity = plan.capacity || {};
    const workload = plan.workload || {};
    const plannedTasks = Array.isArray(plan.tasks) ? plan.tasks : [];
    const feasible = feasibility.feasible ?? feasibility.isFeasible ?? plan.feasible;
    const requirement = firstNumber(feasibility.requiredMinutes, workload.requiredMinutes, plan.requiredMinutes);
    return {
      feasible,
      upper: firstNumber(plan.maxFeasibleTargetScore, plan.recommendation?.targetScore, plan.scoreUpperBound,
        feasibility.maxAchievable, feasibility.maxFeasibleTarget, feasibility.highestAchievableTarget,
        capacity.maxAchievable, plan.maxAchievable, plan.highestAchievableTarget),
      requirement: feasible === false ? requirement : firstNumber(plan.estimatedMinutes, requirement),
      capacity: firstNumber(feasibility.availableMinutes, capacity.availableMinutes, plan.availableMinutes),
      nodes: firstNumber(workload.netNodes, workload.requiredNodes, plan.netNodes, plan.requiredNodes,
        Array.isArray(plan.tasks) ? new Set(plannedTasks.flatMap(task => task.nodeId || task.nodeIds || [])).size : null),
      questions: firstNumber(workload.netQuestions, workload.requiredQuestions, plan.netQuestions, plan.requiredQuestions,
        Array.isArray(plan.tasks) ? new Set(plannedTasks.flatMap(questionIds)).size : null),
      mastery: firstNumber(workload.masteryWorkItems, plan.masteryWorkItems,
        Array.isArray(plan.tasks) ? plannedTasks.reduce((total, task) => total + workItems(task).length, 0) : null),
      level: plan.tierLabel || plan.tierProfile?.label || feasibility.tierLabel || ''
    };
  }

  function pointRows(plan) {
    const subjects = plan.subjectPlans || plan.breakdown?.subjects || plan.subjects || [];
    return subjects.map(subject => ({
      label: subject.label || subject.subjectLabel || subject.subjectKey,
      baseline: firstNumber(subject.startScore, subject.baselineScore, subject.currentScore),
      target: firstNumber(subject.targetScore, subject.plannedScore),
      points: subject.questionSlots || subject.questionPoints || subject.examPoints || subject.scorePoints || subject.questionDistribution || []
    }));
  }

  function pointsMarkup(plan, state) {
    const rows = pointRows(plan);
    if (!rows.length) return '';
    const title = state.stage === 'junior' ? '按教材专题估算中考得分' : '高考题号得分分布';
    return `<details class="dyn-points" open><summary>${title}</summary>
      ${rows.map(row => `<details class="dyn-subject-points" ${rows.length === 1 ? 'open' : ''}><summary>${esc(row.label)} ${showNumber(row.baseline, '分')} → ${showNumber(row.target, '分')}</summary>
        ${Array.isArray(row.points) && row.points.length ? renderPaperPoints(row.points) : ''}</details>`).join('')}</details>`;
  }

  function renderPaperPoints(points) {
    const grouped = new Map();
    for (const [index, point] of points.entries()) {
      const key = point.qKey || index;
      if (!grouped.has(key)) grouped.set(key, []);
      grouped.get(key).push(point);
    }
    const label = point => point.title || point.label || point.questionLabel || [point.questionNo, point.subLabel].filter(Boolean).join(' ') || point.no || point.slot || point.type;
    const line = point => {
      const full = firstScore(point.fullScore, point.points, point.targetPoints, point.targetScore, point.plannedScore);
      const plan = firstScore(point.plannedScore, point.targetScore);
      const deferred = point.use === 'locked_gray';
      return `<span>${esc(label(point))} · ${showNumber(full, '分')}${deferred ? '（暂缓）' : ''}</span>
        ${!deferred && plan !== null && full !== null && plan < full ? `<small>计划拿 ${showNumber(plan, '分')}</small>` : ''}`;
    };
    return `<ul>${[...grouped.values()].map(group => {
      const point = group[0];
      if (group.length === 1) return `<li${point.qKey ? ` data-plan-paper-question="${esc(point.qKey)}"` : ''}>${line(point)}</li>`;
      const planned = group.reduce((total, part) => total + (firstScore(part.plannedScore) ?? 0), 0);
      const full = firstScore(point.questionFullScore) ?? group.reduce((total, part) => total + (firstScore(part.fullScore) ?? 0), 0);
      return `<li class="dyn-paper-question" data-plan-paper-question="${esc(point.qKey)}"><details><summary>${esc(point.paperQuestionTitle || point.questionNo || label(point))} · ${showNumber(full, '分')}${!planned ? '（暂缓）' : ''}</summary>
        <ul>${group.map(part => `<li>${line(part)}</li>`).join('')}</ul></details></li>`;
    }).join('')}</ul>`;
  }

  const deliveryPhases = [
    ['faceToFaceMinutes', '面授精讲'],
    ['soloMinutes', '靶向自学'],
    ['closedBookMinutes', '背诵复盘']
  ];

  const lessonQuestionPhases = [
    ['mother', '核心母题'], ['acceptance', '过关验收'], ['homework', '课后巩固'], ['review', '旧错回看']
  ];
  const lessonPhaseLabels = { ...Object.fromEntries(lessonQuestionPhases), stage_mock: '阶段模考' };

  function effortText(minutes) {
    const value = asNumber(minutes);
    if (value === null) return '—';
    const rounded = Math.max(0, Math.ceil(value));
    const hours = Math.floor(rounded / 60);
    const rest = rounded % 60;
    return hours ? `${hours} 小时${rest ? ` ${rest} 分钟` : ''}` : `${rest} 分钟`;
  }

  function deliveryWarnings(delivery) {
    if (!Array.isArray(delivery.workloadWarnings)) return [];
    return delivery.workloadWarnings.map(row => typeof row === 'string' ? row : row?.message).filter(Boolean);
  }

  function deliveryEffortMarkup(delivery, state) {
    if (!delivery) return '';
    const warnings = deliveryWarnings(delivery);
    const daily = firstNumber(delivery.requiredDailyMinutes);
    const actualDaily = firstNumber(delivery.physicalRequiredDailyMinutes, daily);
    const limit = firstNumber(delivery.dailyLimit);
    const relativeLoad = limit > 0 && actualDaily !== null ? actualDaily / limit : null;
    const overloaded = relativeLoad > 1;
    const rating = overloaded ? '超负荷' : relativeLoad === null ? '待评估' : relativeLoad >= .75 ? '紧凑' : '有余量';
    const allocation = delivery.allocation || {};
    const total = asNumber(delivery.requiredMinutes);
    const reserve = asNumber(delivery.mockMinutes);
    const formulaLessons = asNumber(delivery.timeLessonCount);
    const chinese = (delivery.subjectSummaries || []).find(course => course.chineseTrack);
    return `<section class="dyn-delivery-effort" data-dynamic-delivery-effort>
      <div class="dyn-planning-bills">
        <article><h4>总需用小时数</h4><strong>${effortText(total)}</strong>
          ${delivery.prerequisiteMinutes > 0 ? `<p data-dynamic-prerequisite-time>含初中关联知识补充 ${effortText(delivery.prerequisiteMinutes)}</p>` : ''}
          ${reserve > 0 ? `<p>${delivery.mockCount > 0 ? `含 ${delivery.mockCount} 次阶段模考，共 ` : '含阶段测评 '}${effortText(reserve)}</p>` : ''}</article>
        <article data-dynamic-required-daily><h4>日均净学习时间</h4><strong>${showNumber(daily, '分钟')}</strong>
          <p>${showNumber(delivery.effectiveDays, '个有效学习日')}${actualDaily !== daily && actualDaily !== null ? ` · 按完整课表日均 ${showNumber(actualDaily, '分钟')}` : ''}</p></article>
        <article class="dyn-bill-distribution"><h4>净学习时长分配</h4>
          <dl class="dyn-delivery-split">${deliveryPhases.map(([key, label]) => {
            const minutes = asNumber(allocation[key]);
            const share = total > 0 && minutes !== null ? `<span>${Math.round(minutes * 100 / total)}%</span> ` : '';
            return `<div><dt>${share}${label}</dt><dd>${effortText(minutes)}</dd></div>`;
          }).join('')}</dl>
          <p data-dynamic-lesson-count><strong>${showNumber(delivery.lessonCount, '节')}</strong> × 2 小时面授${formulaLessons !== null && formulaLessons !== delivery.lessonCount ? ` · 按学科工作量估算 ${formulaLessons} 节，已按专题编排` : ''}</p>
          ${chinese ? `<p data-dynamic-chinese-track>语文 ${esc(chinese.chineseTrack.label)} · ${showNumber(chinese.lessonCount,'节面授')} · 每有效学习日 ${effortText(chinese.chineseTrack.dailyMinutes)}过关包</p>` : ''}
          ${deliveryQuestionMarkup(delivery) || ''}${lessonBindingsMarkup(delivery.phaseBindings || delivery.questionTotals)}
          ${curriculumMarkup(delivery, state)}
        </article>
        <article class="dyn-bill-pace" data-pace="${overloaded ? 'overload' : 'normal'}"><h4>节奏强度评级</h4><strong>${rating}</strong>
          ${limit > 0 ? `<p>每日学习上限 ${showNumber(limit, '分钟')}</p>` : ''}</article>
      </div>
      ${warnings.length || overloaded ? `<aside class="dyn-risk dyn-delivery-warning" data-dynamic-overload role="alert">
        <h4>学习负荷预警</h4>${warnings.length ? `<ul>${warnings.map(message => `<li>${esc(message)}</li>`).join('')}</ul>` :
          `<p>每日所需 ${effortText(actualDaily)}，超过 ${effortText(limit)} 的建议上限。请延后截止日期或调整目标分。</p>`}
      </aside>` : ''}
    </section>`;
  }

  function deliveryQuestionCounts(source = {}) {
    const counts = source.questionTotals?.total || source.questionTotals || source.questions || source;
    return {
      target: firstNumber(counts.required, counts.target, counts.requested, source.requiredQuestionCount),
      available: firstNumber(counts.bound, counts.available, counts.actual, counts.assigned, source.actualQuestionCount),
      missing: firstNumber(counts.shortfall, counts.missing, counts.gap, source.missingQuestionCount)
    };
  }

  function deliveryQuestionMarkup(source) {
    const counts = deliveryQuestionCounts(source);
    if (Object.values(counts).every(value => value === null)) return '';
    return `<span data-dynamic-question-coverage>计划 ${showNumber(counts.target, '题')} · 已匹配 ${showNumber(counts.available, '题')} · 缺口 ${showNumber(counts.missing, '题')}</span>`;
  }

  function lessonBindingsMarkup(bindings) {
    if (!bindings) return '';
    const phases = lessonQuestionPhases.map(([key, label]) => [key === 'mother' && !bindings.mother ? 'inClass' : key, label]);
    return `<ul class="dyn-lesson-bindings">${phases.flatMap(([key, label]) => bindings[key]
      ? [`<li><strong>${label}</strong>${deliveryQuestionMarkup(bindings[key])}</li>`] : []).join('')}</ul>`;
  }

  function lessonRows(delivery) {
    return (delivery?.lessons || []).map((lesson, index) => ({ ...lesson, ordinal: lesson.lessonNumber || lesson.ordinal || lesson.lessonNo || index + 1 }));
  }

  function lessonTitle(lesson, state) {
    return `第 ${lesson.ordinal} 节 · ${lesson.subjectLabel || store().getSubjectShortLabel(state.stage, lesson.subjectKey) || '面授讲解'}`;
  }

  function curriculumMarkup(delivery, state) {
    const lessons = lessonRows(delivery);
    if (!lessons.length) return '';
    const clusters = (delivery.subjectSummaries || []).flatMap(summary => summary.topicClusters || []);
    return `<details class="dyn-points" data-dynamic-lesson-curriculum><summary>查看面授课程纲要（${lessons.length} 节）</summary>
      ${clusters.length ? `<p data-dynamic-topic-clusters>${clusters.length} 个核心得分专题 · ${clusters.map(cluster => esc(cluster.title || cluster.label)).join('、')}</p>` : ''}
      <ol class="dyn-curriculum-list">${lessons.map(lesson => `<li>
        <strong>${esc(lessonTitle(lesson, state))}</strong>
        <span>${esc(lesson.date || '待排日期')} · ${effortText(lesson.minutes || 120)}</span>
        ${lesson.chineseTrack ? `<p>${esc(lesson.chineseTrack.label)}${lesson.chineseFocus?.length ? ` · ${esc(lesson.chineseFocus.join('、'))}` : ''}</p>` : ''}
        ${lesson.prerequisites?.length ? `<p data-dynamic-foundation-lesson>课前 15 分钟地基唤醒 · ${lesson.prerequisites.map(row => esc(row.title)).join('、')}</p>` : ''}
        ${lesson.stageMock ? `<p>第 ${lesson.stageMock.ordinal} 次阶段模考 · ${esc(lesson.stageMock.date || '待排日期')} · ${effortText(lesson.stageMock.minutes)}</p>` : ''}
        <ul>${(lesson.topics || []).map(topic => `<li>${esc([topic.chapterTitle, topic.nodeTitle].filter(Boolean).join(' · '))}${topic.revisit ? ' · 复讲巩固' : ''}</li>`).join('')}</ul>
        ${lessonBindingsMarkup(lesson.phaseBindings)}
      </li>`).join('')}</ol></details>`;
  }

  function previewBreakdown(plan) {
    const rows = plan.subjectPlans || [];
    if (!rows.length) return '';
    const deliveryBySubject = new Map((plan.delivery?.subjectSummaries || []).map(row => [row.subjectKey, row]));
    return `<div class="dyn-workload-grid" aria-label="各科训练量">${rows.map(row => {
      const gain = firstScore(row.requiredGain, Number(row.targetScore) - Number(row.startScore));
      const details = deliveryBySubject.get(row.subjectKey) || row;
      return `<div><strong>${esc(row.label || row.subjectKey)} · ${showNumber(row.targetScore, '分')}</strong>
        <span>${gain === null ? '提升待测算' : `提升 ${showNumber(gain, '分')}`} · ${showNumber(firstNumber(row.netNodes, row.plannedTaskCount), '考点')}
          · ${showNumber(firstNumber(row.netQuestions, row.netQuestionCount, row.targetQuestionCount), '题')}
          ${asNumber(row.masteryWorkItems) > 0 ? ` · ${showNumber(row.masteryWorkItems, '项学习核验')}` : ''}
          · ${effortText(firstNumber(details.requiredMinutes, row.estimatedMinutes, row.plannedMinutes))}</span>
          ${plan.delivery && asNumber(details.lessonCount) !== null ? `<span>${showNumber(details.lessonCount, '节面授')} · 日均 ${effortText(details.requiredDailyMinutes)}</span>` : ''}
          ${plan.delivery ? deliveryQuestionMarkup(details) || lessonBindingsMarkup(details.phaseBindings || details.questionTotals) : ''}</div>`;
    }).join('')}</div>`;
  }

  function previewSchedule(plan) {
    const workDays = (plan.delivery?.dailySchedule || []).filter(day => day.date && firstNumber(day.usedMinutes, day.minutes) > 0);
    if (workDays.length) return `<details class="dyn-points" data-dynamic-schedule><summary>查看每日落实时间表（${workDays.length} 个学习日）</summary>
      <table class="dyn-compare-table dyn-schedule-table"><thead><tr><th scope="col">日期</th><th scope="col">面授</th><th scope="col">练习 / 背诵</th><th scope="col">学习时长</th></tr></thead><tbody>
      ${workDays.map(day => {
        const passSections = (day.dailyPasses || []).flatMap(pass => pass.sections || []);
        const practice = new Set([...(day.practice || []),...passSections].flatMap(row => row.questionIds || []));
        const recall = new Set([...(day.recitations || []),...passSections].flatMap(row => row.itemIds || []));
        return `<tr><th scope="row">${esc(day.date)}</th><td>${(day.lessonIds || []).length} 节</td><td>${practice.size} 题 · ${recall.size} 项</td>
          <td>${effortText(firstNumber(day.usedMinutes, day.minutes))}</td></tr>`;
      }).join('')}</tbody></table></details>`;
    const days = new Map();
    const dayFor = date => {
      if (!days.has(date)) days.set(date, { dueTopics: 0, questions: 0, activities: 0, minutes: 0 });
      return days.get(date);
    };
    for (const task of plan.tasks || []) {
      if (!task.plannedDate || ['gray', 'locked_gray'].includes(task.status)) continue;
      const dueDay = dayFor(task.plannedDate);
      dueDay.dueTopics++;
      dueDay.questions += questionIds(task).length;
      dueDay.activities += workItems(task).length;
      for (const slice of timeSlices(task)) dayFor(slice.date).minutes += slice.minutes;
    }
    if (!days.size) return '';
    return `<details class="dyn-points" data-dynamic-schedule><summary>查看每日训练时间表（${days.size} 个学习日）</summary>
      <table class="dyn-compare-table dyn-schedule-table"><thead><tr><th scope="col">日期</th><th scope="col">应完成考点</th><th scope="col">应做题 / 核验</th><th scope="col">时间</th></tr></thead>
      <tbody>${[...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, day]) => `<tr><th scope="row">${esc(date)}</th><td>${day.dueTopics}</td><td>${day.questions} 题${day.activities ? ` · ${day.activities} 项` : ''}</td><td>${day.minutes} 分钟</td></tr>`).join('')}</tbody></table></details>`;
  }

  function previewMarkup(view) {
    const { plan, previewToken } = view.preview || {};
    if (!plan) return '';
    const result = previewStats(plan);
    const state = result.feasible === false ? 'alert' : 'ready';
    const baseline = draftAssessment(view).startScore;
    const attainable = firstScore(result.upper) ?? baseline;
    const safeTarget = result.upper === null ? baseline : Math.floor(result.upper);
    const locked = savedCalendarLocked(view);
    const canConfirm = previewToken && canWrite(view.state);
    const message = plan.delivery ? (result.feasible === false ? plan.feasibility?.message || '当前截止日期前无法排下全部训练。可延后日期或调整目标后重新评估。'
      : `可按以下时长与课次安排学习。${canConfirm ? '确认后生成课表和落实任务。' : ''}`)
      : result.feasible === false
      ? `按当前每日可用时间与剩余天数测算，稳步可达成最高目标约为 ${attainable} 分，建议适当增加每日学习时间或调整目标分`
      : '可以在当前学习时间内安排此目标所需的练习与学习任务。';
    return `<section class="dyn-preview dyn-${state}" aria-live="polite">
      <h3>可行性评估</h3>
      <p>${esc(locked ? '课次日历和目标已锁定，教务可审核调整。' : message)}</p>
      ${deliveryEffortMarkup(plan.delivery, view.state)}
      <details class="dyn-points"><summary>查看各科得分与任务明细</summary><dl class="dyn-metrics">
        <div><dt>最高可实现目标</dt><dd>${showNumber(attainable, '分')}</dd></div>
        <div><dt>需用 / 可用学习时间</dt><dd>${showNumber(result.requirement)} / ${showNumber(result.capacity, '分钟')}</dd></div>
        <div><dt>净增量考点与任务</dt><dd>${showNumber(result.nodes, '考点')} · ${showNumber(result.questions, '题')}${result.mastery ? ` · ${showNumber(result.mastery, '项学习核验')}` : ''}</dd></div>
        ${result.level ? `<div><dt>目标档位</dt><dd>${esc(result.level)}</dd></div>` : ''}
      </dl>
      ${previewBreakdown(plan)}</details>
      <div class="dyn-actions">
        ${canConfirm ? `<button type="button" class="v2-btn v2-btn-primary" data-dynamic-confirm
          ${view.saving || locked || result.feasible === false ? 'disabled' : ''}>
          ${view.saving ? '正在保存…' : '确认生成排课与每日任务'}</button>` : ''}
        ${!locked && result.feasible === false && safeTarget > baseline && !view.draft.manualTargets.size
          ? `<button type="button" class="v2-btn" data-dynamic-cap="${safeTarget}">改用 ${safeTarget} 分</button>` : ''}
      </div>
      ${previewSchedule(plan)}
      ${pointsMarkup(plan, view.state)}
    </section>`;
  }

  function currentSetupError(view) {
    const model = draftAssessment(view);
    return model.scoreError || model.allocationError || model.timingError;
  }

  function setupBusy(view) {
    return view.suggesting || view.generating || view.saving;
  }

  function scoreInput(attribute, key, label, value, { min = 0, max } = {}) {
    return `<label>${esc(label)}<input ${attribute}="${esc(key)}" class="v2-input" type="number" inputmode="numeric"
      min="${min}" max="${esc(max)}" step="1" value="${esc(value)}"></label>`;
  }

  function wholeScoreInput(field) {
    const integer = firstScore(field.value);
    if (integer !== null && field.value !== String(integer)) field.value = String(integer);
    return integer ?? '';
  }

  function updateSetupIndicators(view, model = draftAssessment(view)) {
    const { draft, setupRoot: root } = view;
    const baselineTotal = root.querySelector('[data-dynamic-baseline-total]');
    if (baselineTotal) baselineTotal.textContent = `${model.startScore} / ${model.maxScore} 分`;
    const enrolledTotals = root.querySelector('[data-dynamic-enrolled-totals]');
    if (enrolledTotals) enrolledTotals.textContent = `报名学科满分 ${model.maxScore} 分 · 起步合计 ${model.startScore} 分 · 目标合计 ${model.targetScore ?? '—'} 分`;
    const netGain = root.querySelector('[data-dynamic-net-gain]');
    if (netGain) netGain.textContent = model.scoreError ? '—' : `${model.targetScore - model.startScore} 分`;
    const balance = root.querySelector('[data-dynamic-target-balance]');
    if (balance) {
      const gap = (model.targetScore ?? 0) - model.totalAllocated;
      balance.textContent = `已分配 ${model.totalAllocated} / ${model.targetScore ?? '—'} 分${gap > 0 ? ` · 尚差 ${gap} 分` : gap < 0 ? ` · 超出 ${-gap} 分` : model.allocationError ? '' : ' · 已平衡'}`;
      balance.dataset.balanced = String(!model.allocationError && model.targetScore !== null);
    }
    const suggestion = root.querySelector('[data-dynamic-suggest]');
    if (suggestion) suggestion.disabled = Boolean(setupBusy(view) || !canEstimate() || model.scoreError);
    const evaluate = root.querySelector('[data-dynamic-evaluate]');
    evaluate.disabled = Boolean(setupBusy(view) || !canEstimate() || model.scoreError || model.allocationError || model.timingError);
    const guidance = root.querySelector('[data-dynamic-guidance]');
    guidance.textContent = model.scoreError || model.allocationError || model.timingError;
    root.querySelectorAll('[data-dynamic-score]').forEach(button => {
      button.setAttribute('aria-pressed', String(Number(button.dataset.dynamicScore) === Number(draft.targetScore)));
    });
  }

  function editSetup(view) {
    markEdited(view);
    view.setupRoot.querySelector('.dyn-preview')?.remove();
    const status = view.setupRoot.querySelector('[data-dynamic-status]');
    status.hidden = true;
    status.textContent = '';
  }

  function clearFlexibleTargets(draft) {
    draft.targets = Object.fromEntries([...draft.manualTargets].map(key => [key, draft.targets[key]]));
  }

  async function fillBaselines(view, trigger) {
    const keys = selectedSubjects(view).map(row => row.key);
    const evidence = store().getColdStartSubjectScores?.(view.stage, keys) || {};
    const mock = window.MingshiV2Components?.ArtMock;
    let unavailable = false;
    if (mock?.artStudent(view.state)) {
      trigger.disabled = true;
      const owner = mock.authKey();
      try {
        const { scores } = await mock.request('placement');
        if (!view.setupRoot?.isConnected || !trigger.isConnected || mock.authKey() !== owner) return;
        for (const key of keys) {
          if (scores?.[key] && (!evidence[key] || Date.parse(scores[key].assessedAt) >= Date.parse(evidence[key].assessedAt))) {
            evidence[key] = scores[key];
          }
        }
      } catch (_) {
        if (!view.setupRoot?.isConnected || !trigger.isConnected || mock.authKey() !== owner) return;
        unavailable = true;
      } finally { trigger.disabled = false; }
    }
    const blanks = selectedSubjects(view).filter(row => asNumber(view.draft.baselines[row.key]) === null);
    editSetup(view);
    let count = 0;
    for (const row of blanks) {
      const data = evidence[row.key];
      const current = asNumber(data?.current);
      const max = asNumber(data?.max);
      if (current === null || !max || current < 0 || current > max) continue;
      view.draft.baselines[row.key] = Math.round(current / max * row.maxScore);
      count++;
    }
    view.message = count ? `已按冷启动测评填入 ${count} 科起步分。未评估或已填写的科目保留原值。`
      : blanks.length ? '空白科目暂无可用测评。可先做冷启动快测、模考定级或直接填写起步分。' : '已填写的起步分已保留。';
    if (unavailable && blanks.length) view.message += ' 暂时无法读取真题定级成绩。';
    drawSetup(view);
    if (count) scheduleSuggestion(view);
  }

  function setTotalTarget(view, score) {
    view.draft.targetScore = firstScore(score) ?? '';
    clearFlexibleTargets(view.draft);
    editSetup(view);
  }

  function drawSetup(view) {
    const root = view.setupRoot;
    if (!root?.isConnected) return;
    const { draft, state, subjects } = view;
    const previousFocus = root.contains(document.activeElement) && !document.activeElement.closest('[data-dynamic-converter]')
      ? document.activeElement : null;
    const focusField = previousFocus?.dataset.dynamicBaseline !== undefined
      ? `[data-dynamic-baseline="${CSS.escape(previousFocus.dataset.dynamicBaseline)}"]`
      : previousFocus?.dataset.dynamicLaneTarget !== undefined
        ? `[data-dynamic-lane-target="${CSS.escape(previousFocus.dataset.dynamicLaneTarget)}"]`
        : previousFocus?.name ? `[name="${CSS.escape(previousFocus.name)}"]` : '';
    const disabled = setupBusy(view);
    const model = draftAssessment(view);
    const multi = draft.subject === 'total';
    const grouped = multi && view.singleMembership;
    const fullTotal = multi && !grouped;
    const quickScores = multi ? shortcuts : model.maxScore === 100 ? [50,60,75,85] : [0.4, 0.6, 0.75, 0.9].map(ratio => Math.round(model.maxScore * ratio));
    const juniorMath = state.stage === 'junior' && draft.subject === 'math';
    const comboOptions = draft.combo === 'saved' ? { ...seniorCombinations, saved: { label: '已保存的选科' } } : seniorCombinations;
    const configuredOptions = Object.entries(comboOptions).filter(([key]) => key === 'saved' || subjectsForCombo(subjects, key).length === 6);
    const converter = fullTotal && view.setupOptions?.mountConverter;
    root.innerHTML = `<section class="v2-card dyn-panel dyn-setup" data-dynamic-setup aria-label="学情起点与目标分规划总台">
      <header class="dyn-head"><div><h2>学情起点与目标分规划总台</h2></div>
        ${view.plan ? `<span class="dyn-status-pill">已保存 · 目标 ${showNumber(view.plan.targetScore, '分')}</span>` : ''}
      </header>
      ${savedCalendarLocked(view) ? '<p class="dyn-message">已保存的目标与课次日历由教务审核调整。</p>' : ''}
      <form data-dynamic-form novalidate>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第一步 · 录入学情起点</legend>
          <div class="dyn-fields">
            ${view.fixedSubject ? (view.singleMembership ? `<span>单科爆破（${esc(subjects[0]?.short || subjects[0]?.label)}）</span>` : '') : `<label>规划范围<select name="subject" class="v2-select">
              ${subjects.length > 1 ? `<option value="total"${multi ? ' selected' : ''}>${view.singleMembership ? '已报名科目组合' : '全科总分'}</option>` : ''}
              ${subjects.map(item => `<option value="${esc(item.key)}"${draft.subject === item.key ? ' selected' : ''}>单科爆破（${esc(item.short || item.label)}）</option>`).join('')}
            </select></label>`}
            ${fullTotal && isSenior(state) && configuredOptions.length ? `<label>高考选科组合<select name="combo" class="v2-select">
              ${configuredOptions.map(([key, row]) => `<option value="${key}"${draft.combo === key ? ' selected' : ''}>${row.label}</option>`).join('')}</select></label>` : ''}
            ${juniorMath ? `<label>数学卷面满分<select name="juniorMathMax" class="v2-select">
              ${[120,150].map(max => `<option value="${max}"${draft.juniorMathMax === max ? ' selected' : ''}>${max} 分</option>`).join('')}</select></label>` : ''}
          </div>
          ${fullTotal && !isSenior(state) ? `<details class="dyn-total-subjects" data-dynamic-junior-subjects${view.juniorSubjectsOpen ? ' open' : ''}>
            <summary>中考计入科目</summary><div class="dyn-subject-checks">${subjects.map(item => `<label><input type="checkbox"
              name="totalSubject" value="${esc(item.key)}"${draft.subjectKeys.includes(item.key) ? ' checked' : ''}>${esc(item.short || item.label)}</label>`).join('')}</div></details>` : ''}
          <div class="dyn-fields dyn-scores">${model.rows.map(row => scoreInput('data-dynamic-baseline', row.key,
            `${row.short || row.label}起步分 / ${row.maxScore}`, draft.baselines[row.key], { max: row.maxScore })).join('')}</div>
          <div class="dyn-actions dyn-score-summary">${fullTotal ? '<strong>起步总分 <output data-dynamic-baseline-total aria-live="polite"></output></strong>' : ''}
            <button type="button" class="v2-btn v2-btn-sm" data-dynamic-cold-fill>用冷启动测评填分</button></div>
        </fieldset>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第二步 · 设定与分配目标分</legend>
          ${grouped ? '' : `<div class="dyn-fields dyn-target-control"><label>${multi ? '目标总分' : '单科目标分'}
            <input class="v2-input" name="targetScore" type="number" min="${multi ? lockedTotalScore() ?? 0 : 0}" max="${model.maxScore}" step="1" inputmode="numeric" value="${esc(draft.targetScore)}"></label>
            <div class="dyn-shortcuts" role="group" aria-label="目标分快捷档位">${quickScores.filter(score => score > 0 && score <= model.maxScore).map(score =>
              `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-score="${score}">${score} 分</button>`).join('')}</div>
          </div>`}
          ${converter ? '<div data-dynamic-converter></div>' : ''}
          ${multi ? `${fullTotal ? `<div class="dyn-actions dyn-score-summary">
            <button type="button" class="v2-btn v2-btn-sm" data-dynamic-suggest>${view.suggesting ? '正在拆分…' : '智能拆解各科目标'}</button>
            <output class="dyn-balance" data-dynamic-target-balance aria-live="polite"></output></div>` : ''}
            <div class="dyn-fields dyn-scores">${model.rows.map(row => scoreInput('data-dynamic-lane-target', row.key,
              `${row.short || row.label}目标分 / ${row.maxScore}`, draft.targets[row.key], { min: row.start ?? 0, max: row.maxScore })).join('')}</div>
            ${grouped ? '<p><output data-dynamic-enrolled-totals aria-live="polite"></output></p><p>预计净提分 <output data-dynamic-net-gain aria-live="polite"></output></p>' : ''}`
            : '<p>预计净提分 <output data-dynamic-net-gain aria-live="polite"></output></p>'}
        </fieldset>
        <fieldset class="dyn-step" ${disabled ? 'disabled' : ''}>
          <legend>第三步 · 按考试截止日测算</legend>
          <div class="dyn-fields">
            <label>考试截止日<input class="v2-input" name="examDate" type="date" min="${esc(today())}" value="${esc(draft.examDate)}"></label>
            <label>学员接受能力<select name="learningAbility" class="v2-select">
              ${Object.entries(learningAbilityLabels).map(([key, label]) => `<option value="${key}"${draft.learningAbility === key ? ' selected' : ''}>${label}</option>`).join('')}</select></label>
          </div>
          <p class="dyn-message">按目标分和剩余学习日倒推总时长、每日净学习时长和面授课次。</p>
          <div class="dyn-actions"><button type="submit" class="v2-btn v2-btn-primary" data-dynamic-evaluate>${view.generating ? '正在评估…' : '测算用时与课次'}</button></div>
          ${!canEstimate() ? '<p class="dyn-message">登录后可拆分目标并保存训练计划。</p>' : ''}
          <p class="dyn-message" data-dynamic-guidance></p>
        </fieldset>
      </form>
      <p data-dynamic-status class="dyn-message${view.error ? ' dyn-error' : ''}" role="status"${view.error || view.message ? '' : ' hidden'}>${esc(view.error || view.message)}</p>
      ${view.plan ? `<div class="dyn-actions dyn-next" aria-label="前往下一步">
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-next="lights">② 摸底定级与灯盘</button>
        <button type="button" class="v2-btn v2-btn-sm${view.message && !view.error ? ' v2-btn-primary' : ''}" data-dynamic-next="daily">③ 今日任务与讲义</button>
      </div>` : ''}
      ${previewMarkup(view)}
    </section>`;
    const form = root.querySelector('[data-dynamic-form]');
    const junior = root.querySelector('[data-dynamic-junior-subjects]');
    junior?.addEventListener('toggle', () => { if (junior.isConnected) view.juniorSubjectsOpen = junior.open; });
    form.addEventListener('input', event => {
      const field = event.target;
      if (field.closest('[data-dynamic-converter]')) return;
      const { dynamicBaseline, dynamicLaneTarget } = field.dataset;
      if (dynamicBaseline !== undefined) draft.baselines[dynamicBaseline] = wholeScoreInput(field);
      else if (dynamicLaneTarget !== undefined) {
        draft.targets[dynamicLaneTarget] = wholeScoreInput(field);
        if (field.value === '') draft.manualTargets.delete(dynamicLaneTarget);
        else draft.manualTargets.add(dynamicLaneTarget);
      } else if (field.name === 'targetScore') {
        draft.targetScore = wholeScoreInput(field);
        clearFlexibleTargets(draft);
        root.querySelectorAll('[data-dynamic-lane-target]').forEach(input => {
          if (!draft.manualTargets.has(input.dataset.dynamicLaneTarget)) input.value = '';
        });
      } else if (field.name === 'examDate') draft.examDate = field.value;
      else return;
      editSetup(view);
      updateSetupIndicators(view);
      if (dynamicLaneTarget === undefined) scheduleSuggestion(view);
    });
    form.addEventListener('change', event => {
      const field = event.target;
      if (field.name === 'subject') {
        view.targetByScope ||= new Map();
        view.targetByScope.set(draft.subject, draft.targetScore);
        draft.subject = field.value;
        draft.targetScore = view.targetByScope.get(field.value) ?? '';
      } else if (field.name === 'combo') {
        draft.combo = field.value;
        draft.subjectKeys = subjectsForCombo(subjects, field.value);
        clearFlexibleTargets(draft);
      } else if (field.name === 'totalSubject') {
        draft.subjectKeys = [...form.querySelectorAll('[name=totalSubject]:checked')].map(item => item.value);
        clearFlexibleTargets(draft);
      } else if (field.name === 'learningAbility') {
        draft.learningAbility = field.value;
      } else if (field.name === 'juniorMathMax') {
        draft.juniorMathMax = Number(field.value);
        if (firstScore(draft.targetScore) > draft.juniorMathMax) draft.targetScore = '';
        if (firstScore(draft.baselines.math) > draft.juniorMathMax) draft.baselines.math = '';
      } else return;
      editSetup(view);
      drawSetup(view);
      if (field.name === 'subject' && view.singleMembership) {
        view.dashboardSubject = '';
        void refresh(view);
      }
      scheduleSuggestion(view);
    });
    root.querySelectorAll('[data-dynamic-score]').forEach(button => button.addEventListener('click', () => {
      form.elements.targetScore.value = button.dataset.dynamicScore;
      form.elements.targetScore.dispatchEvent(new Event('input', { bubbles: true }));
      form.elements.targetScore.focus();
    }));
    root.querySelector('[data-dynamic-cold-fill]').addEventListener('click', event => void fillBaselines(view, event.currentTarget));
    root.querySelector('[data-dynamic-suggest]')?.addEventListener('click', () => suggest(view));
    form.addEventListener('submit', event => { event.preventDefault(); generate(view); });
    root.querySelector('[data-dynamic-confirm]')?.addEventListener('click', () => confirm(view));
    root.querySelector('[data-dynamic-cap]')?.addEventListener('click', event => {
      setTotalTarget(view, event.currentTarget.dataset.dynamicCap);
      if (multi) suggest(view);
      else generate(view);
    });
    root.querySelectorAll('[data-dynamic-next]').forEach(button => button.addEventListener('click', () => app()?.navigateModule?.(button.dataset.dynamicNext)));
    if (converter) converter(root.querySelector('[data-dynamic-converter]'), {
      getBaseline: () => draftAssessment(view).startScore,
      onApply: score => {
        setTotalTarget(view, score);
        drawSetup(view);
        root.querySelector('[name=targetScore]')?.focus();
        scheduleSuggestion(view);
      }
    });
    updateSetupIndicators(view, model);
    if (focusField) root.querySelector(focusField)?.focus({ preventScroll: true });
  }

  function adoptAllocation(view, rows) {
    const byKey = new Map(rows.map(row => [row.subjectKey, firstScore(row.targetScore)]));
    const active = selectedSubjects(view);
    if (active.some(row => byKey.get(row.key) == null)) throw new Error('系统返回的目标分配不完整。');
    const changed = active.some(row => byKey.get(row.key) !== firstScore(view.draft.targets[row.key]));
    for (const row of active) {
      const score = byKey.get(row.key);
      if (view.draft.manualTargets.has(row.key) && score !== firstScore(view.draft.targets[row.key])) {
        throw new Error('系统返回的分配与手动目标不同，请重新评估。');
      }
    }
    for (const row of active) view.draft.targets[row.key] = byKey.get(row.key);
    return changed;
  }

  function scheduleSuggestion(view) {
    clearTimeout(view.suggestionTimer);
    const model = draftAssessment(view);
    if (view.singleMembership || view.draft.subject !== 'total' || !model.allocationError || model.scoreError || setupBusy(view) || !canEstimate()) return;
    view.suggestionTimer = setTimeout(() => {
      if (view.setupRoot?.isConnected) suggest(view, { automatic: true });
    }, 400);
  }

  async function suggest(view, { automatic = false } = {}) {
    if (setupBusy(view) || !canEstimate()) return;
    const model = draftAssessment(view);
    view.error = model.scoreError;
    if (view.error) return drawSetup(view);
    clearTimeout(view.suggestionTimer);
    const requestId = (view.suggestionRequestId || 0) + 1;
    const editRevision = view.editRevision;
    view.suggestionRequestId = requestId;
    const isCurrent = () => view.suggestionRequestId === requestId && view.editRevision === editRevision;
    view.preview = null;
    view.editing = true;
    if (!automatic) {
      view.message = '';
      view.suggesting = true;
      drawSetup(view);
    }
    try {
      const { suggestion } = await post('generate', { ...formPayload(view, model), suggestOnly: true });
      if (!isCurrent()) return;
      if (!Array.isArray(suggestion?.subjects)) throw new Error('未收到各科目标分配。');
      adoptAllocation(view, suggestion.subjects);
      view.message = '已填入建议目标，各科仍可微调。';
    } catch (error) {
      if (isCurrent()) view.error = error.message || '目标暂时无法拆分。';
    } finally {
      if (!automatic) view.suggesting = false;
      if (isCurrent()) drawSetup(view);
    }
  }

  async function generate(view) {
    if (setupBusy(view) || !canEstimate()) return;
    const model = draftAssessment(view);
    view.error = currentSetupError(view);
    view.message = '';
    view.preview = null;
    if (view.error) return drawSetup(view);
    const payload = formPayload(view, model);
    view.generating = true;
    drawSetup(view);
    try {
      const response = await post('generate', { ...payload, confirm: false });
      const plan = response.preview || response.plan;
      if (!plan) throw new Error('未收到目标可行性评估。');
      if (!view.singleMembership && view.draft.subject === 'total' && previewStats(plan).feasible !== false && plan.subjectPlans?.length && adoptAllocation(view, plan.subjectPlans)) {
        view.message = '已按剩余学习时间更新未手动修改的目标。请核对各科目标后确认。';
      }
      view.preview = { plan, payload, previewToken: response.previewToken, expectedRevision: response.currentRevision,
        expectedRevisions: response.currentRevisions };
    } catch (error) {
      view.error = error.data?.message || error.message || '暂时无法评估此计划。';
    } finally {
      view.generating = false;
      drawSetup(view);
    }
  }


  function applyServerPlan(view, response, { preserveDraft = false } = {}) {
    view.readSequence = (view.readSequence || 0) + 1;
    view.loading = null;
    view.plan = response.plan;
    view.plans = response.plans || view.plans || [];
    view.progress = response.progress || null;
    view.deliveryProgress = response.deliveryProgress || null;
    if (!preserveDraft) view.editing = false;
    view.dashboardSubject = planScope(response.plan);
    view.activeScope = view.dashboardSubject;
    view.lastRead = Date.now();
    updateInputFromPlan(view);
    syncProgress(view, response);
  }

  function activatePlan(state, response) {
    if (!response?.plan) return;
    const view = viewFor(state);
    applyServerPlan(view, response);
    updateViews(view);
  }

  function invalidateProgress(state) {
    const view = viewFor(state);
    view.readSequence = (view.readSequence || 0) + 1;
    view.loading = null;
    view.lastRead = 0;
  }

  async function confirm(view) {
    if (!view.preview?.previewToken || view.saving || !canWrite(view.state) || savedCalendarLocked(view)) return;
    const draft = view.preview;
    view.saving = true;
    view.error = '';
    drawSetup(view);
    try {
      const result = await post('generate', { ...draft.payload, confirm: true, previewToken: draft.previewToken,
        expectedRevision: draft.expectedRevision, expectedRevisions: draft.expectedRevisions });
      if (!result.plan) throw new Error('未收到已保存的计划。');
      applyServerPlan(view, result);
      view.preview = null;
      view.message = '排课与每日任务已生成。可以继续摸底，或进入今日任务。';
      toast(view.message, 'success');
    } catch (error) {
      view.error = error.message || '保存失败，请重试。';
      if (error.status === 409) {
        view.preview = null;
        await refresh(view, { force: true });
      }
    } finally {
      view.saving = false;
      updateViews(view);
    }
  }

  function renderSetup(root, state, options = {}) {
    const view = viewFor(state, options.subjectKey);
    view.setupRoot = root;
    view.setupOptions = options;
    if (!view.editing) updateInputFromPlan(view);
    drawSetup(view);
    if (view.plan === undefined) refresh(view);
  }

  function taskDate(task) {
    return String(task.plannedDate || task.date || task.taskDate || task.scheduledDate || task.studyDate || '');
  }

  function nodeDetails(task, state) {
    const nodes = task.nodes || task.nodeIds || task.targetNodeIds || (task.nodeId ? [task] : []);
    return (Array.isArray(nodes) ? nodes : []).map(row => {
      const nodeId = typeof row === 'string' ? row : row.nodeId || row.id;
      if (!nodeId) return null;
      const entry = store().findNodeById(nodeId);
      return {
        nodeId,
        title: entry?.title || (typeof row === 'object' ? row.title || row.nodeTitle : '') || nodeId,
        subjectKey: entry?.subjectKey || (typeof row === 'object' ? row.subjectKey : '') || task.subjectKey || task.subject || state.selectedSubject
      };
    }).filter(Boolean);
  }

  function questionIds(task) {
    const questions = task.questionIds || task.questions || [];
    return Array.isArray(questions) ? questions.map(row => typeof row === 'string' ? row : row.qId || row.questionId).filter(Boolean) : [];
  }

  function workItems(task) {
    return Array.isArray(task.workItems) ? task.workItems.filter(item => item?.id && ['concept', 'handout', 'recitation'].includes(item.type)) : [];
  }

  function timeSlices(task) {
    return Array.isArray(task.timeSlices) && task.timeSlices.length ? task.timeSlices
      : [{ date: taskDate(task), minutes: firstNumber(task.minutes, task.estimatedMinutes) || 0 }];
  }

  function nextSlice(task, date = today()) {
    return timeSlices(task).find(slot => slot.date >= date);
  }

  function summaryTasks(plan, progress) {
    const rows = plan.tasks || plan.schedule?.tasks || [];
    const date = progress.today || today();
    const upcoming = rows.filter(task => !['gray', 'locked_gray', 'cancelled'].includes(task.status) && nextSlice(task, date))
      .sort((left, right) => nextSlice(left, date).date.localeCompare(nextSlice(right, date).date));
    const overdue = progress.overdueTasks || [];
    const ordered = upcoming.length ? [...overdue.slice(0, 3), ...upcoming] : overdue;
    return [...new Map(ordered.map(task => [task.taskId || task.nodeId, task])).values()].slice(0, 7);
  }

  function clampPercent(value) {
    const number = asNumber(value);
    return number === null ? null : Math.max(0, Math.min(100, number));
  }

  function track(label, amount, tone) {
    const percent = clampPercent(amount);
    return `<div class="dyn-track dyn-track-${tone}">
      <strong>${label}</strong><span>${showNumber(percent, '%')}</span>
      <div class="dyn-track-bg" role="progressbar" aria-label="${label}" aria-valuemin="0" aria-valuemax="100"
        ${percent === null ? 'aria-valuetext="暂无数据"' : `aria-valuenow="${percent}"`}>
        <div style="width:${percent ?? 0}%"></div>
      </div>
    </div>`;
  }

  function activitiesOnly(workCount, questionCount) {
    return Math.max(0, (asNumber(workCount) || 0) - (asNumber(questionCount) || 0));
  }

  function comparisonRows(plan, progress) {
    const metrics = previewStats(plan);
    const actual = progress.actual || {};
    const rows = [
      ['训练题量', firstNumber(progress.plannedQuestions, progress.requiredQuestions, metrics.questions),
        firstNumber(progress.activeEarnedQuestions, progress.earnedQuestions, progress.actualQuestions, actual.questions), '题'],
      ['完成考点', firstNumber(progress.plannedNodes, progress.requiredNodes, metrics.nodes),
        firstNumber(progress.completedNodes, progress.actualNodes, actual.nodes), '个'],
      ['分数', firstNumber(progress.plannedScore, plan.targetScore, plan.targetTotal),
        firstNumber(actual.estimatedScore, progress.estimatedScore, progress.actualScore), '分']
    ];
    if (activitiesOnly(progress.requiredWorkItems, progress.requiredQuestions) > 0 || metrics.mastery > 0) {
      rows.splice(1, 0, ['学习核验', activitiesOnly(progress.plannedWorkItems, progress.plannedQuestions),
        activitiesOnly(progress.activeEarnedWorkItems ?? progress.earnedWorkItems, progress.activeEarnedQuestions ?? progress.earnedQuestions), '项']);
    }
    return rows;
  }

  function compareTable(plan, progress) {
    return `<table class="dyn-compare-table">
      <thead><tr><th scope="col">指标</th><th scope="col">计划</th><th scope="col">实际</th></tr></thead>
      <tbody>${comparisonRows(plan, progress).map(([label, planned, actual, unit]) => `
        <tr><th scope="row">${label}</th><td>${showNumber(planned, unit)}</td><td>${showNumber(actual, unit)}</td></tr>`).join('')}</tbody>
    </table>`;
  }

  function timelineMarkup(plan, progress) {
    const days = progress.timeline || plan.schedule || [];
    const elapsed = days.filter(day => day.date <= (progress.today || today())).slice(-7);
    if (!elapsed.length || !elapsed.some(day => asNumber(day.plannedQuestions) !== null || asNumber(day.completedQuestions) !== null)) return '';
    const hasWork = elapsed.some(day => activitiesOnly(day.plannedWorkItems, day.plannedQuestions) > 0 ||
      activitiesOnly(day.completedWorkItems, day.completedQuestions) > 0);
    return `<details class="dyn-daily-comparison"><summary>查看最近学习日对照</summary>
      <table class="dyn-compare-table">
        <thead><tr><th scope="col">学习日</th><th scope="col">计划题量</th><th scope="col">实际做题</th>${hasWork ? '<th scope="col">核验完成 / 计划</th>' : ''}</tr></thead>
        <tbody>${elapsed.map(day => `<tr><th scope="row">${esc(day.date)}</th>
          <td>${showNumber(day.plannedQuestions, '题')}</td><td>${showNumber(day.completedQuestions, '题')}</td>
          ${hasWork ? `<td>${showNumber(activitiesOnly(day.completedWorkItems, day.completedQuestions))} / ${showNumber(activitiesOnly(day.plannedWorkItems, day.plannedQuestions), '项')}</td>` : ''}</tr>`).join('')}</tbody>
      </table>
    </details>`;
  }

  function riskMarkup(plan, progress, view) {
    const warning = progress.warning || {};
    if (!progress.needsAttention && progress.lagStatus !== 'warning' && !progress.lagStatus?.needsAttention
        && !warning.needsAttention) return '';
    const days = firstNumber(warning.overdueDays, progress.overdueDays, progress.delayDays, progress.lagDays);
    const forecast = firstNumber(progress.forecastScore, progress.actual?.forecastScore);
    const target = firstNumber(plan.targetScore, plan.targetTotal);
    const score = firstNumber(warning.impactScore, warning.impactedScore, progress.impactedScore,
      progress.affectedScore, progress.scoreAtRisk, progress.estimatedScoreLoss, progress.riskScore,
      forecast !== null && target !== null ? Math.max(0, Math.round(target - forecast)) : null);
    const fromTasks = (progress.overdueTasks || []).flatMap(task => nodeDetails(task, view.state).map(node => node.title));
    const explicit = (warning.overdueNodes || warning.nodes || progress.overdueNodes || progress.weakNodes || progress.lagStatus?.weakNodes || []).map(node =>
      typeof node === 'string' ? (store().findNodeById(node)?.title || node) : node.title || node.nodeTitle || node.nodeId);
    const weak = [...new Set([...explicit, ...fromTasks].filter(Boolean))];
    return `<aside class="dyn-risk" role="alert">
      <h3>进度滞后警示</h3>
      <dl class="dyn-metrics">
        <div><dt>落后天数</dt><dd>${showNumber(days, '天')}</dd></div>
        <div><dt>薄弱考点</dt><dd>${weak.length ? esc(weak.join('、')) : '暂无具体考点记录'}</dd></div>
        <div><dt>预计受影响分数</dt><dd>${showNumber(score, '分')}</dd></div>
      </dl>
      <div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-dynamic-resolve="catchup" ${view.adjusting || !canWrite(view.state) || !plan.planId ? 'disabled' : ''}>保目标 · 补齐进度</button>
        ${isStudent() ? '<button type="button" class="v2-btn" data-dynamic-family-review>查看降目标确认流程</button>' :
          `<button type="button" class="v2-btn" data-dynamic-resolve="lower" ${view.adjusting || !canWrite(view.state) || !plan.planId ? 'disabled' : ''}>保稳妥 · 降低目标</button>`}
      </div>
      ${!plan.planId ? '<p class="dyn-message">当前含独立科目计划。选择上方待调整的科目后，可应用其中一个选项。</p>' : ''}
    </aside>`;
  }

  const workLabels = { concept: '复习基础概念与公式', handout: '通读专题讲义', recitation: '挖空默写与背诵' };
  const workHints = {
    concept: '阅读考点、概念和公式，再合上资料复述其用途。',
    handout: '阅读讲义中的步骤和例子，能讲清主要思路后确认完成。',
    recitation: '合上资料完成默写或复述，核对关键条件与术语后确认完成。'
  };

  function activitiesMarkup(view, task, index, items, done) {
    if (!items.length) return '';
    const completed = new Set(task.completedActivityIds || []);
    const doneCount = done ? items.length : items.filter(item => completed.has(item.id)).length;
    return `<details class="dyn-activity-panel" data-dynamic-activities="${index}"${view.openWorkTasks?.has(task.taskId) ? ' open' : ''}>
      <summary>学习核验 · 已完成 ${doneCount} / ${items.length} 项</summary>
      <ol>${items.map((item, itemIndex) => {
        const checked = done || completed.has(item.id);
        return `<li><div><strong>${esc(item.label || workLabels[item.type])}${item.minutes > 0 ? ` · ${showNumber(item.minutes, '分钟')}` : ''}</strong>
          <p>${esc(item.instruction || item.instructions || workHints[item.type])}</p></div>
          <div class="dyn-actions"><button class="v2-btn v2-btn-sm" type="button" data-dynamic-open-activity="${itemIndex}">${item.type === 'recitation' ? '打开背诵资料' : '打开学习资料'}</button>
          ${checked ? '<span class="dyn-status-pill">已完成</span>' : canWrite(view.state) ? `<button class="v2-btn v2-btn-sm v2-btn-primary" type="button" data-dynamic-complete-activity="${itemIndex}"${view.completingActivity ? ' disabled' : ''}>确认自查完成</button>` : ''}</div></li>`;
      }).join('')}</ol></details>`;
  }

  function tasksMarkup(tasks, view, date) {
    if (!tasks.length) return '<p class="dyn-message">当前没有待安排的学习任务。</p>';
    const { state } = view;
    return `<ul class="dyn-task-list">${tasks.map((task, index) => {
      const nodes = nodeDetails(task, state);
      const ids = questionIds(task);
      const items = workItems(task);
      const due = taskDate(task);
      const slice = nextSlice(task, date);
      const day = slice?.date || due;
      const subject = task.subjectKey || task.subject || nodes[0]?.subjectKey;
      const label = subject && subject !== 'total' ? store().getSubjectShortLabel(state.stage, subject) : '综合';
      const done = task.completedAt || ['done', 'completed'].includes(task.status);
      const status = done ? ' · 已完成' : task.catchup ? ' · 追赶任务' : '';
      const workload = items.length ? `${items.length} 项学习核验` : ids.length ? `${ids.length} 道练习题` : '考点学习';
      return `<li><time>${esc(day)}</time>
        <div class="dyn-task-title"><strong>${esc(label)} · ${workload}${status}</strong>
          ${nodes.length ? `<small>${esc(nodes.map(node => node.title).join('、'))}</small>` : ''}
          ${slice?.minutes ? `<small>${showNumber(slice.minutes, '分钟')}${day !== due ? ` · ${esc(due)} 验收` : ''}</small>` : ''}</div>
        <div class="dyn-actions">
          ${ids.length ? `<button class="v2-btn v2-btn-sm" type="button" data-dynamic-qbank="${index}">刷计划题目</button>` : ''}
          ${nodes.length && !items.length ? `<button class="v2-btn v2-btn-sm" type="button" data-dynamic-handout="${index}">预览九维讲义</button>` : ''}
        </div>${activitiesMarkup(view, task, index, items, done)}</li>`;
    }).join('')}</ul>`;
  }

  function planChoices(view) {
    if (view.fixedSubject) return new Map();
    const choices = new Map([['total', '全部动态计划']]);
    for (const plan of view.plans || []) {
      const subject = planScope(plan.plan || plan);
      if (subject !== 'total') choices.set(subject, store().getSubjectShortLabel(view.stage, subject));
    }
    if (view.dashboardSubject && !choices.has(view.dashboardSubject)) {
      choices.set(view.dashboardSubject, store().getSubjectShortLabel(view.stage, view.dashboardSubject));
    }
    return choices;
  }

  function deliveryProgressMarkup(progress, lessons) {
    const completed = firstNumber(progress?.completedLessons, lessons.filter(lesson => lesson.completedAt).length);
    const required = firstNumber(progress?.lessonCount, lessons.length);
    return `<dl class="dyn-metrics" data-dynamic-delivery-progress>
      <div><dt>面授完成</dt><dd>${showNumber(completed)} / ${showNumber(required, '节')}</dd></div>
      <div><dt>已做计划题</dt><dd>${showNumber(progress?.attemptedQuestions ?? 0, '题')}</dd></div>
      <div><dt>答对计划题</dt><dd>${showNumber(progress?.correctQuestions ?? 0, '题')}</dd></div>
    </dl>`;
  }

  function deliveryLessonItem(view, lesson, index) {
    const title = lessonTitle(lesson, view.state);
    const topics = (lesson.topics || []).map(topic => `${topic.nodeTitle || topic.title || ''}${topic.revisit ? '（复讲）' : ''}`).filter(Boolean);
    const finished = Boolean(lesson.completedAt || lesson.status === 'done' || lesson.isCompleted || lesson.completed === true);
    return `<li class="dyn-delivery-lesson" data-dynamic-lesson="${esc(lesson.lessonId)}">
      <div><time>${esc(lesson.date || '待排日期')}</time><h4>${esc(title)}</h4>
        ${topics.length ? `<p>${esc(topics.join('、'))}</p>` : ''}
        <small>${esc(lesson.lessonId)}　${esc(lesson.fulfilment || (finished?'完成':'待约'))}</small>
        ${lesson.teacherName ? `<small>授课老师 ${esc(lesson.teacherName)} · ${esc(lesson.startTime)}–${esc(lesson.endTime)}</small>` : ''}
        ${finished ? '<span class="dyn-status-pill">已完成</span>' : ''}</div>
      <div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-preview="${index}">预览讲义</button>
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-docx="${index}">下载 Word 讲义</button>
        ${!finished && canWrite(view.state) ? `<button type="button" class="v2-btn v2-btn-sm v2-btn-primary" data-dynamic-lesson-complete="${index}"${view.completingLesson || !lesson.bookingVersion || !(Date.parse(lesson.date+'T'+lesson.endTime+':00+08:00')<=Date.now()) ? ' disabled' : ''}>确认已听课</button>` : ''}
      </div></li>`;
  }

  function splitQuestionIds(ids, maximum) {
    const papers = [];
    for (let start = 0; start < ids.length; start += maximum) papers.push(ids.slice(start, start + maximum));
    return papers;
  }

  function deliveryDayItems(view, day, practice, recitations, activities) {
    const subjectLabel = key => store().getSubjectShortLabel(view.stage, key);
    const practiceItems = (day.practice || []).flatMap(group => {
      const questionIds = [...new Set(group.questionIds || [])];
      if (!questionIds.length || !group.subjectKey) return [];
      const index = practice.push({ ...group, questionIds }) - 1;
      const sets = splitQuestionIds(questionIds, 120);
      const papers = splitQuestionIds(questionIds, 30);
      return [`<li><strong>${esc(subjectLabel(group.subjectKey))} · ${esc(lessonPhaseLabels[group.phase] || '计划练习')} ${questionIds.length} 题</strong>
        ${(group.completedQuestionIds || []).length ? `<small>已做 ${group.completedQuestionIds.length} 题 · 答对 ${(group.correctQuestionIds || []).length} 题</small>` : ''}
        <div class="dyn-actions">${sets.map((ids, part) => `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-practice="${index}:${part}">
          在线作答 / 手写${sets.length > 1 ? ` ${part + 1}` : ''}</button>`).join('')}
        ${canWrite(view.state) ? papers.map((ids, part) => `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-paper="${index}:${part}">
          Word 练习卷${papers.length > 1 ? ` ${part + 1}` : ''}</button>`).join('') : ''}</div></li>`];
    });
    const boundRecitations = new Set();
    const recallItems = (day.recitations || []).flatMap(group => {
      const itemIds = [...new Set(group.itemIds || [])];
      if (!itemIds.length || !group.subjectKey) return [];
      boundRecitations.add(`${group.taskId}\n${group.activityId}`);
      const index = recitations.push({ ...group, itemIds }) - 1;
      return [`<li><strong>${esc(subjectLabel(group.subjectKey))} · 闭卷回顾 ${itemIds.length} 项</strong>
        <div class="dyn-actions">${group.done ? '<span class="dyn-status-pill">已完成</span>' : ''}
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-recitation="${index}">打开挖空背诵</button></div></li>`];
    });
    const studyItems = (day.activities || []).flatMap(group => {
      if (!group.taskId || !group.activityId || boundRecitations.has(`${group.taskId}\n${group.activityId}`)) return [];
      const task = (view.plan.tasks || []).find(item => item.taskId === group.taskId);
      if (!task) return [];
      const item = workItems(task).find(item => item.id === group.activityId);
      if (!item) return [];
      const index = activities.push({ task, item }) - 1;
      return [`<li><strong>${esc(subjectLabel(group.subjectKey || task.subjectKey))} · ${esc(group.label || item.label || workLabels[item.type])}</strong>
        <div class="dyn-actions"><button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity="${index}">打开学习资料</button>
        ${group.done ? '<span class="dyn-status-pill">已完成</span>' : canWrite(view.state) ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity-complete="${index}"${view.completingActivity ? ' disabled' : ''}>确认自查完成</button>` : ''}</div></li>`];
    });
    return { practiceItems, recallItems, studyItems };
  }

  function dailyPassMarkup(view, day, practice, recitations, activities) {
    return (day.dailyPasses || []).map(pass => {
      const supplied = pass.sections.every(section => section.missing === 0);
      const canConfirm = supplied && !pass.done && pass.taskId && day.date <= today() && canWrite(view.state);
      const completeIndex = canConfirm ? activities.push({task:{taskId:pass.taskId,subjectKey:pass.subjectKey},
        item:{id:'chinese-daily-pass-complete'}}) - 1 : -1;
      return `<section data-dynamic-chinese-pass class="dyn-task-section"><h3>语文${esc(pass.label)} · ${showNumber(pass.minutes,'分钟')}过关包</h3>
        <ul class="dyn-day-actions">${pass.sections.map(section => {
          const itemIds = section.itemIds || [];
          const questionIds = section.questionIds || [];
          const recite = itemIds.length ? recitations.push({subjectKey:pass.subjectKey,itemIds,label:section.label}) - 1 : -1;
          const question = questionIds.length ? practice.push({subjectKey:pass.subjectKey,questionIds}) - 1 : -1;
          return `<li><strong>${esc(section.label)} · ${showNumber(section.minutes,'分钟')}</strong>
            ${section.missing ? `<small>当前题库缺 ${showNumber(section.missing,'项')}</small>` : ''}
            ${recite >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-recitation="${recite}">打开挖空默写</button>` : ''}
            ${question >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-practice="${question}:0">${section.kind==='essay'?'查看材料并仿写':'打开本项练习'}</button>` : ''}</li>`;
        }).join('')}</ul>
        ${pass.done ? '<span class="dyn-status-pill">已完成自查</span>' : ''}
        ${completeIndex >= 0 ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-delivery-activity-complete="${completeIndex}"${view.completingActivity ? ' disabled' : ''}>确认完成过关包</button>` : ''}
      </section>`;
    }).join('');
  }

  function deliveryAgenda(view, day, lessonsById, practice, recitations, activities) {
    const datedLessons = (day.lessonIds || []).map(id => lessonsById.get(id)).filter(Boolean);
    const { practiceItems, recallItems, studyItems } = deliveryDayItems(view, day, practice, recitations, activities);
    const phases = (day.phases?.length ? day.phases : [
      { label: '缺口补强', minutes: day.remediationMinutes },
      { label: '阶段测评', minutes: day.assessmentMinutes },
      { label: '昨日反刍', minutes: day.ruminationMinutes }
    ]).filter(phase => phase.label && phase.minutes > 0);
    return `<li class="dyn-delivery-day" data-dynamic-delivery-day="${esc(day.date)}">
      <h4><time>${esc(day.date)}</time> <span>${effortText(firstNumber(day.usedMinutes, day.minutes))}</span></h4>
      ${phases.length ? `<ul class="dyn-day-phases">${phases.map(phase => `<li>${esc(phase.label)} ${effortText(phase.minutes)}</li>`).join('')}</ul>` : ''}
      ${datedLessons.length || practiceItems.length || recallItems.length || studyItems.length ? `<ul class="dyn-day-actions">
        ${datedLessons.map(({ lesson, index }) => `<li><strong>${esc(lessonTitle(lesson, view.state))}</strong><button type="button" class="v2-btn v2-btn-sm" data-dynamic-lesson-preview="${index}">面授讲义</button></li>`).join('')}
        ${practiceItems.join('')}${recallItems.join('')}${studyItems.join('')}</ul>` : ''}
      ${dailyPassMarkup(view,day,practice,recitations,activities)}
    </li>`;
  }

  function deliveryToday(view, day, datedLessons, practice, recitations, activities) {
    const onlySelfStudy = view.state.activeScene !== 'full_time';
    const lessonTitle = onlySelfStudy ? '今日讲义' : '今日 2h 面授课与讲义';
    if (view.dashboardOptions?.practiceLocked) return `<div class="dyn-today-workspace" data-dynamic-today data-dynamic-today-locked>
      <section class="dyn-today-lane" data-dynamic-today-lessons><h3>${lessonTitle}</h3><p class="dyn-message">完成今日反刍后可查看讲义。</p></section>
      <section class="dyn-today-lane" data-dynamic-today-practice><h3>今日靶向练习题单</h3><p class="dyn-message">完成今日反刍后可开始练习。</p></section>
      <section class="dyn-today-lane" data-dynamic-today-recall><h3>今日五科挖空默写背诵</h3><p class="dyn-message">完成今日反刍后可打开背诵。</p></section>
    </div>`;
    const { practiceItems, recallItems, studyItems } = deliveryDayItems(view, day || {}, practice, recitations, activities);
    const canRefill = canWrite(view.state);
    return `<div class="dyn-today-workspace" data-dynamic-today>
      <section class="dyn-today-lane" data-dynamic-today-lessons><h3>${lessonTitle}</h3>
        ${datedLessons.length ? `<ol class="dyn-delivery-lesson-list">${datedLessons.map(({ lesson, index }) => deliveryLessonItem(view, lesson, index)).join('')}</ol>`
          : `<p class="dyn-message">${view.plan ? onlySelfStudy ? '今天没有课次讲义安排。' : '今天没有安排面授课。' : '排课确认后会显示当天讲义。'}</p>`}
        ${onlySelfStudy ? '' : '<div data-dynamic-help-host></div>'}
      </section>
      <section class="dyn-today-lane" data-dynamic-today-practice><h3>今日靶向练习题单</h3>
        ${practiceItems.length || studyItems.length ? `<ul class="dyn-day-actions">${practiceItems.join('')}${studyItems.join('')}</ul>`
          : `<p class="dyn-message">${view.plan ? '今天没有已绑定的定量题单。' : '排课确认后会显示当天题单。'}</p>`}
        ${day ? dailyPassMarkup(view,day,practice,recitations,activities) : ''}
        <div class="dyn-actions"><button type="button" class="v2-btn v2-btn-sm" data-dynamic-open-qbank>进入九维题库</button>
          ${canRefill ? '<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refill>纸卷极速回填</button>' : ''}</div>
      </section>
      <section class="dyn-today-lane" data-dynamic-today-recall><h3>今日五科挖空默写背诵</h3>
        ${recallItems.length ? `<ul class="dyn-day-actions">${recallItems.join('')}</ul>` : ''}
        <div data-dynamic-recall-host></div>
      </section>
    </div>`;
  }

  function deliveryDashboard(view, date) {
    const delivery = view.plan?.delivery;
    const { todayWorkspace, practiceLocked } = view.dashboardOptions || {};
    if (!delivery && !todayWorkspace) return { html: '', lessons: [], practice: [], recitations: [], activities: [] };
    const lessons = lessonRows(delivery).filter(lesson => lesson.date && lesson.lessonId).sort((a, b) => a.date.localeCompare(b.date));
    const lessonsById = new Map(lessons.map((lesson, index) => [lesson.lessonId, { lesson, index }]));
    const practice = [];
    const recitations = [];
    const activities = [];
    const days = (delivery?.dailySchedule || []).filter(day => day.date && (day.usedMinutes > 0 || day.minutes > 0));
    const recentDays = days.filter(day => day.date >= date).slice(0, 4);
    const otherDays = days.filter(day => !recentDays.includes(day));
    const activeLessons = lessons.map((lesson, index) => ({ lesson, index })).filter(({ lesson }) => lesson.date >= date).slice(0, 5);
    const otherLessons = lessons.map((lesson, index) => ({ lesson, index })).filter(({ lesson }) => !activeLessons.some(row => row.lesson === lesson));
    const renderLessons = rows => `<ol class="dyn-delivery-lesson-list">${rows.map(({ lesson, index }) => deliveryLessonItem(view, lesson, index)).join('')}</ol>`;
    const renderDays = rows => `<ol class="dyn-delivery-agenda">${rows.map(day => deliveryAgenda(view, day, lessonsById, practice, recitations, activities)).join('')}</ol>`;
    const progress = view.deliveryProgress || view.plan?.deliveryProgress || view.progress?.delivery || delivery?.progress;
    if (todayWorkspace) {
      const day = days.find(day => day.date === date);
      const datedLessons = [...lessonsById.values()].filter(({ lesson }) => lesson.date === date);
      const futureLessons = [...lessonsById.values()].filter(({ lesson }) => lesson.date !== date);
      const futureDays = days.filter(day => day.date !== date);
      return { lessons, practice, recitations, activities, html: `<div class="dyn-delivery-workspace"${delivery ? ' data-dynamic-delivery-schedule' : ''}>
        ${deliveryToday(view, day, datedLessons, practice, recitations, activities)}
        ${delivery ? `<details class="dyn-points"><summary>${practiceLocked ? '查看已安排课次与题量进度' : '课次与其他学习日'}</summary>${deliveryProgressMarkup(progress, lessons)}
          ${!practiceLocked && futureLessons.length ? renderLessons(futureLessons) : ''}${!practiceLocked && futureDays.length ? renderDays(futureDays) : ''}</details>` : ''}
      </div>` };
    }
    return { lessons, practice, recitations, activities, html: `<div class="dyn-delivery-workspace" data-dynamic-delivery-schedule>
      <section><h3>面授课次与讲义</h3>${deliveryProgressMarkup(progress, lessons)}
        ${activeLessons.length ? renderLessons(activeLessons) : '<p class="dyn-message">目前没有待上的面授课。</p>'}
        ${otherLessons.length ? `<details class="dyn-points"><summary>其余课次（${otherLessons.length} 节）</summary>${renderLessons(otherLessons)}</details>` : ''}
      </section>
      <section><h3>每日落实任务</h3>${recentDays.length ? renderDays(recentDays) : '<p class="dyn-message">目前没有待安排的学习日。</p>'}
        ${otherDays.length ? `<details class="dyn-points"><summary>其余日期（${otherDays.length} 天）</summary>${renderDays(otherDays)}</details>` : ''}
      </section>
    </div>` };
  }

  function drawDashboard(view) {
    const root = view.dashboardRoot;
    if (!root?.isConnected) return;
    const state = view.state;
    const { todayWorkspace, practiceLocked, mountHelp, mountRecitation } = view.dashboardOptions || {};
    const { plan } = view;
    const progress = view.progress || {};
    const currentDate = progress.today || today();
    const todayTask = plan?.schedule?.find(day => day.date === currentDate);
    const remainingToday = Math.max(0, (todayTask?.plannedQuestions || 0) - (todayTask?.completedQuestions || 0));
    const remainingWork = Math.max(0, activitiesOnly(todayTask?.plannedWorkItems, todayTask?.plannedQuestions)
      - activitiesOnly(todayTask?.completedWorkItems, todayTask?.completedQuestions));
    const tasks = plan ? summaryTasks(plan, progress) : [];
    const delivery = deliveryDashboard(view, currentDate);
    const choices = planChoices(view);
    const message = view.deliveryMessage || view.activityMessage || view.adjustError || view.readError || view.adjustMessage;
    root.innerHTML = `<section class="v2-card dyn-panel" aria-label="动态计划进度">
      <header class="dyn-head"><div><h2>${todayWorkspace ? '今日三件事' : plan?.delivery ? '课表与落实进度' : '动态计划进度'}</h2>
        ${plan ? `<p>目标 ${showNumber(firstNumber(plan.targetScore, plan.targetTotal), '分')} · 考试截止 ${esc(plan.examDate || plan.deadline || '待定')}</p>` : ''}</div>
        <div class="dyn-actions">
          ${choices.size > 1 ? `<label>查看范围 <select class="v2-select" aria-label="动态计划科目" data-dynamic-scope ${view.adjusting ? 'disabled' : ''}>
            ${[...choices].map(([key, name]) => `<option value="${esc(key)}" ${key === (view.dashboardSubject || 'total') ? 'selected' : ''}>${esc(name)}</option>`).join('')}
          </select></label>` : ''}
          ${plan ? `<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refresh ${view.adjusting ? 'disabled' : ''}>刷新进度</button>` : ''}
        </div>
      </header>
      ${message ? `<p class="dyn-message" role="status">${esc(message)}</p>` : ''}
      ${!plan ? `<p class="dyn-message">${view.loading || view.plan === undefined && !view.readError && loggedIn() ? '正在读取动态计划…' : '可在「起点测算与排课」录入分数、测算用时并确认排课。'}</p>
        <button type="button" class="v2-btn v2-btn-sm" data-dynamic-setup>前往起点测算与排课</button>
        ${view.readError ? '<button type="button" class="v2-btn v2-btn-sm" data-dynamic-refresh>重试</button>' : ''}`
      : `${riskMarkup(plan, progress, view)}
        <p class="dyn-message">${esc(currentDate)}${todayTask && Number.isFinite(progress.elapsedDays) ? ` · 第 ${progress.elapsedDays + 1} 个学习日` : ''}
          ${todayTask?.usedMinutes ? ` · 学习 ${showNumber(todayTask.usedMinutes, '分钟')}` : ''}
          ${remainingToday || !remainingWork ? ` · 待做 ${remainingToday} 题` : ''}${remainingWork ? ` · 待核验 ${remainingWork} 项` : ''}</p>
        ${!todayWorkspace ? '' : delivery.html}
        ${todayWorkspace ? '<details class="dyn-points"><summary>查看计划线与实际进度</summary>' : ''}
        <div class="dyn-tracks">
          ${track('计划线（蓝色）', progress.plannedPct, 'blue')}
          ${track('实际线（绿色）', progress.actualPct, 'green')}
        </div>
        ${compareTable(plan, progress)}
        ${timelineMarkup(plan, progress)}
        ${todayWorkspace ? '</details>' : delivery.html}
        ${!practiceLocked && (!todayWorkspace || !plan.delivery) ? `<div class="dyn-task-section"><h3>近期执行任务</h3>${tasksMarkup(tasks, view, currentDate)}</div>` : ''}`}
      ${todayWorkspace && !plan ? delivery.html : ''}
    </section>`;
    root.querySelector('[data-dynamic-setup]')?.addEventListener('click', () => {
      app()?.navigateModule?.('planner');
      requestAnimationFrame(() => document.querySelector('[data-dynamic-form]')?.scrollIntoView({ block: 'start' }));
    });
    root.querySelector('[data-dynamic-refresh]')?.addEventListener('click', () => refresh(view, { force: true }));
    root.querySelector('[data-dynamic-scope]')?.addEventListener('change', event => {
      view.dashboardSubject = event.target.value;
      view.adjustError = view.adjustMessage = '';
      view.deliveryMessage = '';
      refresh(view, { force: true });
    });
    root.querySelectorAll('[data-dynamic-resolve]').forEach(control =>
      control.addEventListener('click', () => resolveLag(view, control.dataset.dynamicResolve)));
    root.querySelector('[data-dynamic-family-review]')?.addEventListener('click', () => app()?.navigateModule?.('battle-report'));
    bindDeliveryActions(root, view, delivery);
    root.querySelector('[data-dynamic-open-qbank]')?.addEventListener('click', () => app()?.navigateModule?.('qbank'));
    root.querySelector('[data-dynamic-refill]')?.addEventListener('click', () => {
      app()?.navigateModule?.('qbank');
      requestAnimationFrame(() => document.querySelector('#v2ModuleRoot [data-qb-action="offline"]')?.click());
    });
    const helpHost = root.querySelector('[data-dynamic-help-host]');
    if (helpHost) mountHelp?.(helpHost, state);
    const recallHost = root.querySelector('[data-dynamic-recall-host]');
    if (recallHost) mountRecitation?.(recallHost, state);
    root.querySelectorAll('[data-dynamic-qbank]').forEach(control => control.addEventListener('click', () => {
      const task = tasks[Number(control.dataset.dynamicQbank)];
      const nodes = nodeDetails(task, state);
      const subjectKey = task.subjectKey || task.subject || nodes[0]?.subjectKey || state.selectedSubject;
      const qbank = window.MingshiV2Modules.ModuleQbank;
      if (qbank?.openScope) qbank.openScope({ stage: state.stage, subjectKey, questionIds: questionIds(task), nodeId: nodes.length === 1 ? nodes[0].nodeId : undefined });
      else app()?.navigateModule?.('qbank');
    }));
    root.querySelectorAll('[data-dynamic-handout]').forEach(control => control.addEventListener('click', () => {
      const task = tasks[Number(control.dataset.dynamicHandout)];
      openTaskMaterials(state, task);
    }));
    root.querySelectorAll('[data-dynamic-activities]').forEach(panel => {
      const task = tasks[Number(panel.dataset.dynamicActivities)];
      const items = workItems(task);
      view.openWorkTasks ||= new Set();
      panel.addEventListener('toggle', () => {
        if (!panel.isConnected) return;
        if (panel.open) view.openWorkTasks.add(task.taskId);
        else view.openWorkTasks.delete(task.taskId);
      });
      panel.querySelectorAll('[data-dynamic-open-activity]').forEach(control => control.addEventListener('click', () => {
        const item = items[Number(control.dataset.dynamicOpenActivity)];
        view.openWorkTasks.add(task.taskId);
        openTaskMaterials(state, task, item);
      }));
      panel.querySelectorAll('[data-dynamic-complete-activity]').forEach(control => control.addEventListener('click', () => {
        const item = items[Number(control.dataset.dynamicCompleteActivity)];
        view.openWorkTasks.add(task.taskId);
        completeActivity(view, task, item);
      }));
    });
  }

  function writePlanFor(view, subjectKey) {
    if (view.plan?.planId) return view.plan;
    return (view.plans || []).map(entry => entry.plan || entry).find(plan => planScope(plan) === subjectKey);
  }

  function lessonPayload(view, lesson) {
    const plan = writePlanFor(view, lesson.subjectKey);
    if (!plan?.planId) throw new Error('学习计划已变更，请刷新后重试。');
    return { stage: view.stage, subject: planScope(plan), planId: plan.planId, lessonId: lesson.lessonId };
  }

  function materialsDialog(title) {
    document.querySelector('.dyn-material-dialog')?.close();
    const opener = document.activeElement;
    const dialog = document.createElement('dialog');
    dialog.className = 'dyn-material-dialog';
    dialog.setAttribute('aria-label', title);
    dialog.innerHTML = `<header><h2>${esc(title)}</h2><button type="button" class="v2-btn v2-btn-sm" data-dynamic-dialog-close>关闭</button></header>
      <div data-dynamic-dialog-body><p role="status">正在读取资料…</p></div>`;
    dialog.querySelector('[data-dynamic-dialog-close]').onclick = () => dialog.close();
    dialog.addEventListener('close', () => {
      dialog.remove();
      if (opener?.isConnected) opener.focus();
    });
    document.body.append(dialog);
    dialog.showModal();
    return { dialog, body: dialog.querySelector('[data-dynamic-dialog-body]') };
  }

  function lessonQuestionMarkup(question, worked) {
    const svg = question.diagramSvg || question.svg;
    let image = svg ? `data:image/svg+xml,${encodeURIComponent(svg)}` : '';
    if (!image && question.imageUrl) {
      try {
        const url = new URL(question.imageUrl, location.origin);
        if (['http:', 'https:'].includes(url.protocol)) image = url.href;
      } catch (_) {}
    }
    const picture = image ? `<img class="dyn-lesson-figure" alt="题目配图" src="${esc(image)}">` : '';
    const options = question.options || [];
    const explanation = worked && window.MingshiV2NineDimensions?.render(question);
    return `<li>${['chapter','cluster'].includes(question.alignment) ? `<small>${question.alignment === 'chapter' ? '同章练习' : '同专题练习'}${question.manualNodeTitle ? ` · ${esc(question.manualNodeTitle)}` : ''}</small>` : ''}<p>${esc(question.stem || question.stemText || '')}</p>${picture}
      ${options.length ? `<ul>${options.map(option => `<li>${esc(option?.text || option?.label || option)}</li>`).join('')}</ul>` : ''}
      ${worked && question.answer ? `<p>参考答案 ${esc(question.answer)}</p>` : ''}
      ${worked ? explanation || (question.analysis ? `<p>${esc(question.analysis)}</p>` : '') : ''}</li>`;
  }

  function lessonHandoutMarkup(handout) {
    const sections = [
      ['motherQuestions', '九维核心母题', true], ['inClassVariants', '随堂变式', false],
      ['acceptanceQuestions', '过关验收', false], ['homeworkQuestions', '课后巩固', false]
    ];
    return `<section class="dyn-lesson-handout">
      <p>${esc([handout.date, handout.subjectLabel, handout.teacherName && `授课老师 ${handout.teacherName}`].filter(Boolean).join(' · '))}</p>
      ${(handout.segments || []).length ? `<ol>${handout.segments.map(segment => `<li><strong>${esc(segment.title)}</strong> ${esc(segment.clock || '')}</li>`).join('')}</ol>` : ''}
      ${handout.prerequisites?.length ? `<section data-dynamic-handout-foundation><h3>课前 15 分钟地基唤醒</h3>${handout.prerequisites.map(row => `<details><summary>${esc(row.title)}</summary>
        ${(row.conceptCard?.blocks || []).map(block => `<div><strong>${esc(block.label)}</strong><p>${esc(block.text || block.lines?.join('\n') || '')}</p></div>`).join('')}</details>`).join('')}</section>` : ''}
      ${handout.warmupQuestions?.length ? `<section data-dynamic-handout-warmup><h3>课前 15 分钟 · 初中关联知识补充</h3>
        <ol>${handout.warmupQuestions.map(question => lessonQuestionMarkup(question, false)).join('')}</ol></section>` : ''}
      ${lessonBindingsMarkup(handout.phaseCoverage)}
      ${(handout.units || []).map(unit => `<section><h3>${esc(unit.nodeTitle || unit.chapterTitle || '')}</h3>
        ${(unit.conceptCard?.blocks || []).map(block => `<div><strong>${esc(block.label)}</strong><p>${esc(block.text || block.lines?.join('\n') || '')}</p></div>`).join('')}
        ${sections.flatMap(([key, title, worked]) => unit[key]?.length ? [`<details${worked ? ' open' : ''}><summary>${title}（${unit[key].length}）</summary>
          <ol>${unit[key].map(question => lessonQuestionMarkup(question, worked)).join('')}</ol></details>`] : []).join('')}</section>`).join('')}
    </section>`;
  }

  async function downloadLesson(view, lesson, button) {
    button.disabled = true;
    try {
      const body = lessonPayload(view, lesson);
      await api().downloadPlanLessonDocx(body, `第${lesson.ordinal}节_${lesson.subjectLabel || lesson.subjectKey}_面授讲义.docx`);
      toast('讲义已归档到我的下载。', 'success');
    } catch (error) { toast(error.message || '讲义下载失败。'); }
    finally { if (button.isConnected) button.disabled = false; }
  }

  async function openLesson(view, lesson) {
    const { dialog, body } = materialsDialog(lessonTitle(lesson, view.state));
    try {
      const { handout } = await post('lesson-handout/preview', lessonPayload(view, lesson));
      if (!dialog.isConnected) return;
      if (!handout) throw new Error('未收到本节课的讲义资料。');
      dialog.querySelector('header h2').textContent = handout.title || lessonTitle(lesson, view.state);
      body.innerHTML = `${lessonHandoutMarkup(handout)}<div class="dyn-actions">
        <button type="button" class="v2-btn v2-btn-primary" data-dynamic-handout-word>下载可打印 Word</button></div>`;
      body.querySelector('[data-dynamic-handout-word]').onclick = event => downloadLesson(view, lesson, event.currentTarget);
      app()?.renderMath?.(dialog);
    } catch (error) { if (dialog.isConnected) body.textContent = error.message || '无法读取讲义。'; }
  }

  async function saveLessonComplete(view, lesson) {
    if (view.completingLesson || !canWrite(view.state)) return;
    const original = view.plan;
    const lane = writePlanFor(view, lesson.subjectKey);
    if (!lesson.bookingVersion || !await window.MrxuDialogs.ask({title:'确认已听完本课？',accept:'记录本节课',
      detail:lesson.teacherName+' · '+lesson.date+' '+lesson.startTime+'–'+lesson.endTime+'。完成记录将增加 1 节，共 120 分钟。'})) return;
    view.completingLesson = true;
    view.deliveryMessage = '正在记录听课…';
    drawDashboard(view);
    try {
      const result = await post('lesson-complete', {...lessonPayload(view,lesson),confirmUsage:true,bookingVersion:lesson.bookingVersion});
      await acceptProgressResult(view, result, lane === original);
      view.deliveryMessage = '已记录本节课的听课进度。';
    } catch (error) { view.deliveryMessage = error.message || '听课记录暂未保存。'; }
    finally { view.completingLesson = false; updateViews(view); }
  }

  async function exportDeliveryPaper(view, group, part, button) {
    if (window.MingshiWechatDownload?.block()) return;
    button.disabled = true;
    try {
      const questionIds = splitQuestionIds(group.questionIds, 30)[part];
      const data = await api().requestJson('/api/qbank/export', { method: 'POST', timeoutMs: 30000,
        body: { stage: view.stage, subjectKey: group.subjectKey, questionIds } });
      if (!data.file?.downloadUrl) throw new Error('试卷未能归档。');
      if (app()?.getSession?.()?.studentId !== view.owner) return;
      const url = new URL(data.file.downloadUrl, location.origin);
      if (url.origin !== location.origin) throw new Error('试卷下载链接无效。');
      window.MingshiDownloads?.refreshList?.({ silent: true });
      const response = await fetch(url, { headers: { 'X-Paper-Access-Code': api().getAccessCode() } });
      if (!response.ok) throw new Error('试卷已归档，可从「我的下载」重试。');
      const objectUrl = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = data.file.fileName || '计划练习卷.docx';
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
      toast('试卷已归档到我的下载。', 'success');
    } catch (error) { toast(error.message || '计划试卷导出失败。'); }
    finally { if (button.isConnected) button.disabled = false; }
  }

  async function openDeliveryRecitation(view, group) {
    const title = `${store().getSubjectShortLabel(view.stage, group.subjectKey)} · ${group.label || '闭卷回顾'}`;
    const { dialog, body } = materialsDialog(title);
    try {
      const plan = writePlanFor(view, group.subjectKey);
      if (!plan?.planId) throw new Error('学习计划已变更，请刷新后重试。');
      const { items } = await post('recitation', { stage: view.stage, subject: planScope(plan), planId: plan.planId, itemIds: group.itemIds });
      if (!dialog.isConnected) return;
      const task = (view.plan.tasks || []).find(row => row.taskId === group.taskId);
      const checked = group.done || task?.completedActivityIds?.includes(group.activityId);
      const formula = workItems(task || {}).find(item => item.id === group.activityId)?.formulaDrill;
      body.innerHTML = `<section class="dyn-lesson-handout">${formula ? formulaDrillMarkup(formula) : ''}${items?.length ? items.map(item => `<section>
        <h3>${esc(item.title || '计划背诵')}</h3><p>${esc(item.clozeText || item.contentText)}</p>
        ${item.clozeText && item.contentText ? `<details><summary>核对原文</summary><p>${esc(item.contentText)}</p></details>` : ''}
        </section>`).join('') : '<p>这一天没有已绑定的背诵条目。</p>'}
        ${checked ? '<p>已完成本次闭卷回顾。</p>' : group.taskId && group.activityId && canWrite(view.state) && items?.length ? '<button type="button" class="v2-btn v2-btn-primary" data-dynamic-recall-complete>确认完成闭卷回顾</button>' : ''}
      </section>`;
      body.querySelector('[data-dynamic-recall-complete]')?.addEventListener('click', () => {
        dialog.close();
        completeActivity(view, task || { taskId: group.taskId, subjectKey: group.subjectKey }, { id: group.activityId });
      });
      app()?.renderMath?.(dialog);
    } catch (error) { if (dialog.isConnected) body.textContent = error.message || '无法读取背诵资料。'; }
  }

  function formulaDrillMarkup(formula) {
    return `<section><h3>公式挖空默写</h3><p>${esc(formula.prompt)}</p><details><summary>核对公式</summary><p>${esc(formula.answer)}</p></details></section>`;
  }

  function bindDeliveryActions(root, view, delivery) {
    root.querySelectorAll('[data-dynamic-lesson-preview]').forEach(button => button.addEventListener('click', () => openLesson(view, delivery.lessons[Number(button.dataset.dynamicLessonPreview)])));
    root.querySelectorAll('[data-dynamic-lesson-docx]').forEach(button => button.addEventListener('click', () => downloadLesson(view, delivery.lessons[Number(button.dataset.dynamicLessonDocx)], button)));
    root.querySelectorAll('[data-dynamic-lesson-complete]').forEach(button => button.addEventListener('click', () => saveLessonComplete(view, delivery.lessons[Number(button.dataset.dynamicLessonComplete)])));
    root.querySelectorAll('[data-dynamic-delivery-practice]').forEach(button => button.addEventListener('click', () => {
      const [index, part] = button.dataset.dynamicDeliveryPractice.split(':').map(Number);
      const group = delivery.practice[index];
      const questionIds = splitQuestionIds(group.questionIds, 120)[part];
      window.MingshiV2Modules.ModuleQbank?.openScope?.({ stage: view.stage, subjectKey: group.subjectKey, questionIds });
    }));
    root.querySelectorAll('[data-dynamic-delivery-paper]').forEach(button => button.addEventListener('click', () => {
      const [index, part] = button.dataset.dynamicDeliveryPaper.split(':').map(Number);
      exportDeliveryPaper(view, delivery.practice[index], part, button);
    }));
    root.querySelectorAll('[data-dynamic-delivery-recitation]').forEach(button => button.addEventListener('click', () => openDeliveryRecitation(view, delivery.recitations[Number(button.dataset.dynamicDeliveryRecitation)])));
    root.querySelectorAll('[data-dynamic-delivery-activity]').forEach(button => button.addEventListener('click', () => {
      const { task, item } = delivery.activities[Number(button.dataset.dynamicDeliveryActivity)];
      openTaskMaterials(view.state, task, item);
    }));
    root.querySelectorAll('[data-dynamic-delivery-activity-complete]').forEach(button => button.addEventListener('click', () => {
      const { task, item } = delivery.activities[Number(button.dataset.dynamicDeliveryActivityComplete)];
      completeActivity(view, task, item);
    }));
  }

  function openTaskMaterials(state, task, item) {
    if (item?.formulaDrill) {
      const { dialog, body } = materialsDialog('公式挖空默写');
      body.innerHTML = formulaDrillMarkup(item.formulaDrill);
      app()?.renderMath?.(dialog);
      return;
    }
    const nodes = nodeDetails(task, state).slice(0, 10);
    const subjectKeys = [...new Set(nodes.map(node => node.subjectKey))];
    const subjectKey = subjectKeys.length === 1 ? subjectKeys[0] : 'all';
    window.MingshiV2Modules.ModuleScenePlanning?.openHandout?.(state, {
      nodes, subjectKey, activityType: item?.type, catalogStudy: task.kind === 'mastery'
    });
  }

  async function acceptProgressResult(view, response, sameScope) {
    if (!response.plan) throw new Error('暂时无法读取更新后的学习进度。');
    if (sameScope) applyServerPlan(view, response, { preserveDraft: true });
    else {
      syncProgress(view, response);
      view.readSequence = (view.readSequence || 0) + 1;
      view.loading = null;
      await refresh(view, { force: true });
    }
  }

  async function completeActivity(view, task, item) {
    if (!view.plan || !item?.id || view.completingActivity || !canWrite(view.state)) return;
    const original = view.plan;
    const lane = writePlanFor(view, task.subjectKey || task.subject);
    if (!lane?.planId) return toast('学习计划已变更，请刷新后重新确认。');
    view.completingActivity = true;
    view.activityMessage = '正在确认本项自查…';
    drawDashboard(view);
    try {
      const result = await post('complete-activity', {
        stage: view.stage, subject: planScope(lane), planId: lane.planId, taskId: task.taskId, activityId: item.id
      });
      await acceptProgressResult(view, result, lane === original);
      view.activityMessage = '已记录本项自查，学习进度已更新。';
    } catch (error) {
      view.activityMessage = error.message || '确认未保存，请重试。';
    } finally {
      view.completingActivity = false;
      updateViews(view);
    }
  }

  async function resolveLag(view, choice) {
    if (!view.plan || view.adjusting || !canWrite(view.state)) return;
    const plan = view.plan;
    const pending = plan.delivery?.lessons || [];
    if (pending.length && !await window.MrxuDialogs.replaceSchedule(
      (app()?.getSession?.()?.displayName || view.owner) + ' · ' + (plan.label || '学习计划'), pending, planScope(plan))) return;
    if (view.plan !== plan || view.owner !== app()?.getSession?.()?.studentId) return;
    view.adjusting = true;
    view.adjustError = view.adjustMessage = '';
    drawDashboard(view);
    try {
      const result = await post('resolve-lag', {
        stage: view.stage, subject: planScope(plan), planId: plan.planId, expectedRevision: plan.revision,
        expectedRevisions: plan.subjectRevisions || plan.revisions, choice
      });
      if (!result.plan) throw new Error('调整后的计划暂未返回。');
      applyServerPlan(view, result);
      view.adjustMessage = result.message || (choice === 'catchup' ? '已保留目标，补排追赶任务并刷新讲义入口。'
        : `已按最近 7 天实测效率降低目标至 ${showNumber(firstNumber(result.plan.targetScore, result.plan.targetTotal), '分')}，后续任务与讲义已更新。`);
      toast(view.adjustMessage, 'success');
    } catch (error) {
      view.adjustError = error.message || '调整计划失败，请重试。';
      if (error.status === 409) await refresh(view, { force: true });
    } finally {
      view.adjusting = false;
      updateViews(view);
    }
  }

  function renderDashboard(root, state, options = {}) {
    const view = viewFor(state, options.subjectKey);
    view.dashboardRoot = root;
    view.dashboardOptions = options;
    drawDashboard(view);
    refresh(view);
  }

  window.MingshiV2Modules = window.MingshiV2Modules || {};
  window.MingshiV2Modules.ModuleDynamicPlan = { renderSetup, renderDashboard, activatePlan, invalidateProgress, singleMembershipSubjects };
})();
