// 考点消灯学习平台 (mrxu.uk) · 全局状态管理、三元学段（初中/高中/艺考生文化课）与 350->520 零污染演示沙盘
(() => {
  'use strict';

  const STORAGE_KEY = 'mrxu_v2_learning_state_v1';
  const VALID_STAGES = new Set(['junior', 'senior', 'art_culture']);

  const DEFAULT_THRESHOLDS = {
    greenMin: 90,
    yellowMin: 80
  };

  let catalog = JSON.parse(JSON.stringify(window.MingshiV2Data?.FALLBACK_CATALOG || { junior: {}, senior: {} }));
  let subjectOrder = JSON.parse(JSON.stringify(window.MingshiV2Data?.SUBJECT_ORDER || { junior: [], senior: [] }));
  let nodeQuestionCounts = {};
  const listeners = new Set();
  const sendingAttempts = new Map();
  let accountId = '';
  let sceneContext = { activeScene: 'guest_landing', sceneCategory: '', scenePreset: null, lockedStage: '', sceneSubjects: [], enforceSubjectScope: false, scenePreview: false };
  let artDefaultSubject = '';
  let juniorMathBridge = null;
  let catalogFocus = '';

  const VALID_MODULES = new Set(['home', 'dashboard', 'lights', 'planner', 'daily', 'exam', 'quick-test', 'battle-report', 'acceptance', 'member', 'admin', 'qbank', 'knowledge', 'deeptutor']);

  function todayShanghaiIso() {
    try {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'Asia/Shanghai',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).formatToParts(new Date());
      const map = {};
      for (const p of parts) map[p.type] = p.value;
      return `${map.year}-${map.month}-${map.day}`;
    } catch (_) {
      return new Date().toISOString().slice(0, 10);
    }
  }

  function toWholeScore(value) {
    if (typeof value !== 'number' && !(typeof value === 'string' && value.trim())) return null;
    const score = Number(value);
    return Number.isFinite(score) ? Math.round(score) : null;
  }

  function wholeScoreFields(record, fields) {
    const result = { ...record };
    for (const key of fields) {
      if (Object.hasOwn(result, key) && result[key] !== '' && result[key] != null) result[key] = toWholeScore(result[key]);
    }
    return result;
  }

  function wholeSubjectScores(rows = {}) {
    return Object.fromEntries(Object.entries(rows || {}).map(([key, row]) => [key, row && typeof row === 'object'
      ? wholeScoreFields(row, ['current', 'currentScore', 'startScore', 'baselineScore', 'score', 'target', 'targetScore', 'max', 'maxScore'])
      : row === '' ? '' : toWholeScore(row)]));
  }

  function wholeStageBaselines(baselines) {
    return Object.fromEntries(Object.entries(baselines || {}).map(([stage, rows]) => [stage, wholeSubjectScores(rows)]));
  }

  function wholeGoalPlanning(goal) {
    if (!goal || typeof goal !== 'object' || Array.isArray(goal)) return null;
    const result = wholeScoreFields(goal, ['baselineScore', 'startScore', 'targetScore', 'targetScoreTier']);
    if (goal.subjectScores) result.subjectScores = wholeSubjectScores(goal.subjectScores);
    if (goal.calculation && typeof goal.calculation === 'object' && !Array.isArray(goal.calculation)) {
      result.calculation = wholeScoreFields(goal.calculation, ['baselineScore', 'targetScore', 'effectiveTargetScore', 'requiredCultureTarget']);
    }
    for (const stage of VALID_STAGES) if (goal[stage]) result[stage] = wholeGoalPlanning(goal[stage]);
    return result;
  }

  function wholePlanSummaries(plans) {
    return Object.fromEntries(Object.entries(plans || {}).map(([subject, plan]) => [subject,
      wholeScoreFields(plan, ['targetScore', 'startScore', 'maxScore', 'impactedScore', 'forecastScore'])]));
  }

  function createInitialState({ stage = 'art_culture', initializedReal = false } = {}) {
    return {
      studentId: 'stu_v2_local',
      studentAlias: '默认学员',
      initializedReal,
      activeModule: 'lights', // lights | planner | daily | exam | quick-test | battle-report | acceptance | member | admin
      stage: VALID_STAGES.has(stage) ? stage : 'art_culture',
      selectedSubject: 'math',
      lightFilter: 'all',     // all | gray | red | yellow | green | locked_gray | need_teacher
      plannerSubEntry: '',    // '' | 'baseline' | 'quiz'
      examSubTab: 'targeted', // targeted | upload | wrongbook
      targetScoreTier: 400,
      goalPlanning: null,
      studyMode: 'full_time', // full_time | part_time
      lastRuminationDate: '',
      memberInfo: { memberLevel: 'guest', expireAt: '', isActive: false, stuckRedAlerts: [] },
      teacherHelpMap: {},     // nodeId -> { needTeacher, reasonTags, wrongQIds, status, updatedAt }
      activeDispatchId: '',
      sessionBaselineOverview: null,
      thresholds: { ...DEFAULT_THRESHOLDS },
      nodeStats: {},
      qbankNodeProgress: {},
      dynamicSubjectPlans: {},
      dailyTasks: [],
      wrongBank: [],
      examReports: [],
      trainingVersion: 0,
      trainingPending: [],
      externalMockScores: [],
      battleReports: [],
      plannedDraft: [],
      subjectBaselines: {},
      coldStartSubjectAssessments: {},
      catalogSource: 'fallback_local'
    };
  }

  function getStageCatalog(stage = state.stage) {
    if (stage === 'art_culture') {
      return window.MingshiV2Data?.deriveArtCultureCatalog?.(catalog) || {};
    }
    if (stage === 'junior' && juniorMathBridge && catalog.junior?.math) {
      const math = catalog.junior.math;
      const chapters = (math.chapters || []).map(chapter => ({ ...chapter,
        items: (chapter.items || []).filter(node => juniorMathBridge.nodeIds.includes(node.nodeId))
      })).filter(chapter => chapter.items.length);
      return { math: { ...math, chapters } };
    }
    return catalog[stage] || {};
  }

  function getSubjectsForStage(stage = state.stage) {
    const stageCat = getStageCatalog(stage);
    const list = stage === 'art_culture'
      ? (window.MingshiV2Data?.ART_CULTURE_SUBJECT_ORDER || [])
      : (subjectOrder[stage] || []);
    if (list.length > 0) {
      return list.filter(s => Boolean(stageCat[s.key]) && isAllowedSceneSubject(s.key, stage));
    }
    return Object.entries(stageCat).filter(([key]) => isAllowedSceneSubject(key, stage)).map(([key, v]) => ({
      key,
      label: v.label || key,
      short: (v.label || key).replace(/^(初中|中考|高中|高考|艺考)/, ''),
      maxScore: 100
    }));
  }

  function isAllowedSceneSubject(subjectKey, stage = state.stage) {
    if (juniorMathBridge && stage === 'junior') return subjectKey === 'math';
    return isAssignedSceneSubject(subjectKey);
  }

  function isAssignedSceneSubject(subjectKey) {
    const artScope = artDefaultSubject && sceneContext.sceneSubjects.length > 0;
    const scoped = sceneContext.enforceSubjectScope && sceneContext.sceneSubjects.length > 0;
    return !(artScope || scoped || sceneContext.activeScene === 'weekend_burst') || sceneContext.sceneSubjects.includes(subjectKey);
  }

  function isAllowedSceneStage(stage) {
    if (juniorMathBridge) return stage === 'junior' || stage === juniorMathBridge.context.stage;
    return !sceneContext.lockedStage || stage === sceneContext.lockedStage;
  }

  function getJuniorRelatedNodes(sourceNodeId = '') {
    const sourceStage = juniorMathBridge?.context.stage || state.stage;
    if (!['senior', 'art_culture'].includes(sourceStage)
      || (sceneContext.lockedStage && !sceneContext.scenePreset?.allowJuniorMathBridge)) return [];
    const source = sourceNodeId && isAssignedSceneSubject('math')
      ? getAllNodesForStage(sourceStage, 'math').find(node => node.nodeId === sourceNodeId) : null;
    if (sourceNodeId && !source) return [];
    return (catalog.junior?.math?.chapters || []).flatMap(chapter => (chapter.items || []).filter(node =>
      node.nodeId?.startsWith('junior_math_pep_') && node.foundationBridge && node.bridge?.label
      && (!sourceNodeId || node.bridge.nodeIds?.includes(sourceNodeId) || source?.juniorBridgeNodeIds?.includes(node.nodeId))));
  }

  function getAllNodesForStage(stage = state.stage, subjectFilter = 'all') {
    const stageCat = getStageCatalog(stage);
    const out = [];
    for (const [subjKey, subjObj] of Object.entries(stageCat)) {
      if (subjectFilter && subjectFilter !== 'all' && subjKey !== subjectFilter) continue;
      if (!isAllowedSceneSubject(subjKey, stage)) continue;
      for (const ch of (subjObj.chapters || [])) {
        for (const item of (ch.items || [])) {
          out.push({
            ...item,
            subjectKey: subjKey,
            subjectLabel: subjObj.label || item.subjectLabel || subjKey,
            chapterId: ch.chapterId,
            chapterTitle: ch.title
          });
        }
      }
    }
    return out;
  }

  /**
   * 构建“艺考生文化课 350分 ➔ 520分”全链路演示数据（仅存内存，绝不污染真实存储）
   */
  function buildArt350To520DemoState() {
    const demo = createInitialState({ stage: 'art_culture', initializedReal: false });
    demo.selectedSubject = 'math';
    const artNodes = getAllNodesForStage('art_culture', 'all');
    const now = new Date().toISOString();
    const yesterday = new Date(Date.now() - 86400 * 1000).toISOString();

    const bySubject = new Map();
    artNodes.forEach(nd => {
      if (!bySubject.has(nd.subjectKey)) bySubject.set(nd.subjectKey, []);
      bySubject.get(nd.subjectKey).push(nd);
    });

    const examChanges = [];
    const redDemoNodes = [];
    const yellowDemoNodes = [];
    const demoWrongBank = [];

    for (const [subjKey, list] of bySubject.entries()) {
      list.forEach((nd, idx) => {
        const mod = idx % 10;
        // 按 350分基线分布：约30%绿灯、30%黄灯、25%红灯（含大考一票否决）、15%未学灰灯
        if (mod === 0 || mod === 4 || mod === 8) {
          demo.nodeStats[nd.nodeId] = {
            attempts: 4,
            correct: 4,
            wrong: 0,
            source: 'demo_baseline',
            lastUpdatedAt: yesterday,
            lastDailyAt: yesterday,
            lastDailyAccuracy: 100,
            lastExamAt: '',
            examOverride: null,
            examVeto: false,
            baselineLight: null,
            history: [{ at: yesterday, type: 'demo_daily', total: 4, wrong: 0, accuracy: 100 }]
          };
          if (subjKey === 'math' && examChanges.length < 3) {
            demo.nodeStats[nd.nodeId].examOverride = 'green';
            demo.nodeStats[nd.nodeId].lastExamAt = now;
            examChanges.push({
              nodeId: nd.nodeId,
              nodeTitle: nd.title,
              total: 2,
              wrong: 0,
              examAccuracy: 100,
              beforeLight: 'gray',
              afterLight: 'green',
              ruleTag: '试卷直接做对（灰灯直通绿灯）'
            });
          }
        } else if (mod === 1 || mod === 5 || mod === 9) {
          demo.nodeStats[nd.nodeId] = {
            attempts: 6,
            correct: 5,
            wrong: 1,
            source: 'demo_baseline',
            lastUpdatedAt: yesterday,
            lastDailyAt: yesterday,
            lastDailyAccuracy: 83,
            lastExamAt: '',
            examOverride: null,
            examVeto: false,
            baselineLight: null,
            history: [{ at: yesterday, type: 'demo_daily', total: 6, wrong: 1, accuracy: 83 }]
          };
          yellowDemoNodes.push(nd);
        } else if (mod === 2 || mod === 6) {
          const isVeto = (subjKey === 'math' && idx === 2) || (subjKey === 'en' && idx === 2);
          demo.nodeStats[nd.nodeId] = {
            attempts: 5,
            correct: 2,
            wrong: 3,
            source: isVeto ? 'demo_exam_veto' : 'demo_baseline',
            lastUpdatedAt: now,
            lastDailyAt: yesterday,
            lastDailyAccuracy: isVeto ? 100 : 40,
            lastExamAt: isVeto ? now : '',
            examOverride: isVeto ? 'red' : null,
            examVeto: isVeto,
            baselineLight: null,
            history: [{ at: now, type: isVeto ? 'demo_exam' : 'demo_daily', total: 5, wrong: 3, accuracy: 40 }]
          };
          redDemoNodes.push(nd);
          const qs = window.MingshiV2Data?.getQuestionsForNode?.('senior', subjKey, nd.nodeId, nd.title, 1) || [];
          if (qs[0] && demoWrongBank.length < 5) {
            demoWrongBank.push({
              id: `demo_wb_${nd.nodeId}`,
              qId: qs[0].qId,
              stage: 'art_culture',
              subjectKey: subjKey,
              nodeId: nd.nodeId,
              nodeTitle: nd.title,
              questionType: qs[0].questionType || '综合',
              stem: qs[0].stem,
              options: qs[0].options || [],
              answer: qs[0].answer,
              analysis: qs[0].analysis,
              source: isVeto ? '350分摸底考试(大考一票否决)' : '350分基线摸底薄弱点',
              priority: isVeto ? 'critical' : 'high',
              wrongCount: isVeto ? 2 : 1,
              resolved: false,
              addedAt: now
            });
          }
          if (isVeto) {
            examChanges.unshift({
              nodeId: nd.nodeId,
              nodeTitle: nd.title,
              total: 2,
              wrong: 1,
              examAccuracy: 50,
              beforeLight: 'green',
              afterLight: 'red',
              ruleTag: '大考一票否决（绿灯降红灯）'
            });
          }
        }
        // mod === 3 || mod === 7 保持灰灯（未学）
      });
    }

    demo.wrongBank = demoWrongBank;

    // 预置模块三今日可执行演示任务（4科各1个核心红/黄灯考点，含可直接作答与手写批改的题目）
    const demoTaskTargets = [
      redDemoNodes.find(n => n.subjectKey === 'math'),
      redDemoNodes.find(n => n.subjectKey === 'en'),
      redDemoNodes.find(n => n.subjectKey === 'politics') || yellowDemoNodes.find(n => n.subjectKey === 'politics'),
      yellowDemoNodes.find(n => n.subjectKey === 'hist') || redDemoNodes.find(n => n.subjectKey === 'hist')
    ].filter(Boolean);

    demo.dailyTasks = demoTaskTargets.map((nd, idx) => ({
      taskId: `demo_task_${idx + 1}`,
      stage: 'art_culture',
      subjectKey: nd.subjectKey,
      subjectLabel: nd.subjectLabel,
      nodeId: nd.nodeId,
      nodeTitle: nd.title,
      chapterTitle: nd.chapterTitle,
      priority: idx < 2 ? 'critical' : 'high',
      reason: idx < 2 ? '350➔520 红灯攻坚（大考失分重灾区）' : '黄灯待巩固（冲刺 ≥90% 绿灯）',
      mode: 'handwriting',
      status: 'pending',
      createdAt: now,
      questions: window.MingshiV2Data?.getQuestionsForNode?.('senior', nd.subjectKey, nd.nodeId, nd.title, 3) || [],
      result: null
    }));

    // 预置模块四《350分摸底诊断与520分阶段冲刺报告》
    demo.examReports = [{
      reportId: 'demo_art_350_520_report',
      isArtDemoReport: true,
      type: 'school_paper',
      title: '350分摸底诊断与520分阶段冲刺报告（全链路演示）',
      stage: 'art_culture',
      subjectKey: 'math',
      subjectLabel: '艺考六科联考摸底',
      createdAt: now,
      totalQuestions: 24,
      wrongQuestions: 10,
      scoreRate: 58,
      testedNodeCount: examChanges.length || 5,
      vetoDowngradedCount: examChanges.filter(c => c.ruleTag.includes('一票否决')).length,
      directGreenCount: examChanges.filter(c => c.ruleTag.includes('直通绿灯')).length,
      weakNodeIds: redDemoNodes.slice(0, 4).map(n => n.nodeId),
      nodeChanges: examChanges,
      suggestions: [
        '当前总分基线 350 分，距离 520 分目标还有 +170 分冲刺空间；已自动过滤偏难压轴考点，集中火力主攻基础与中档抓分点。',
        '摸底试卷触发 2 个“大考一票否决”红灯（含数学核心基础与英语语法长难句），可以在【② 摸底定级与灯盘】查看。',
        '另有 3 个未刷日常题的考点在模考中直接全对，已直接点亮绿灯，省出宝贵时间专攻红灯短板。'
      ]
    }];

    return demo;
  }

  function getStorageKey() {
    return accountId ? `${STORAGE_KEY}:${accountId}` : STORAGE_KEY;
  }

  function hasSavedRealState() {
    try {
      const raw = localStorage.getItem(getStorageKey());
      if (!raw) return false;
      const parsed = JSON.parse(raw);
      return Boolean(parsed && parsed.initializedReal === true);
    } catch (_) {
      return false;
    }
  }

  function loadRealPersistedState() {
    const base = createInitialState({ stage: 'art_culture', initializedReal: true });
    try {
      const raw = localStorage.getItem(getStorageKey())
        || (accountId === 'stu_v2_local' ? localStorage.getItem(STORAGE_KEY) : null);
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        initializedReal: true,
        stage: VALID_STAGES.has(parsed?.stage) ? parsed.stage : 'art_culture',
        thresholds: { ...DEFAULT_THRESHOLDS },
        nodeStats: parsed?.nodeStats && typeof parsed.nodeStats === 'object' ? parsed.nodeStats : {},
        teacherHelpMap: parsed?.teacherHelpMap && typeof parsed.teacherHelpMap === 'object' ? parsed.teacherHelpMap : {},
        dailyTasks: Array.isArray(parsed?.dailyTasks) ? parsed.dailyTasks : [],
        wrongBank: Array.isArray(parsed?.wrongBank) ? parsed.wrongBank : [],
        examReports: Array.isArray(parsed?.examReports) ? parsed.examReports : [],
        battleReports: Array.isArray(parsed?.battleReports) ? parsed.battleReports : [],
        plannedDraft: Array.isArray(parsed?.plannedDraft) ? parsed.plannedDraft : [],
        goalPlanning: wholeGoalPlanning(parsed?.goalPlanning),
        foundationByStage: wholeGoalPlanning(parsed?.foundationByStage),
        subjectBaselines: wholeStageBaselines(parsed?.subjectBaselines),
        coldStartSubjectAssessments: mergeColdStartAssessments(parsed?.coldStartSubjectAssessments),
        dynamicSubjectPlans: wholePlanSummaries(parsed?.dynamicSubjectPlans),
        targetScoreTier: toWholeScore(parsed?.targetScoreTier) ?? 400,
        studyMode: parsed?.studyMode === 'part_time' ? 'part_time' : 'full_time',
        lastRuminationDate: String(parsed?.lastRuminationDate || ''),
        memberInfo: parsed?.memberInfo && typeof parsed.memberInfo === 'object' ? parsed.memberInfo : { memberLevel: 'guest', expireAt: '', isActive: false, stuckRedAlerts: [] }
      };
    } catch (_) {
      return base;
    }
  }

  let isDemoMode = !window.MingshiV2Api?.isLoggedIn?.() && !hasSavedRealState();
  let savedRealStateBackup = isDemoMode ? null : loadRealPersistedState();
  let state = isDemoMode ? buildArt350To520DemoState() : loadRealPersistedState();

  const localOnlyUpdates = new Set([
    'catalog_loaded', 'nav_change', 'cloud_loaded', 'scene_context', 'member_info_updated', 'help_requests_synced',
    'junior_math_bridge', 'qbank_progress_synced', 'dynamic_plan_synced', 'teacher_classroom_synced', 'student_blind_synced', 'exam_emergency_changed'
  ]);

  function persistState(reason) {
    // 零污染铁律：演示模式下绝不写入 localStorage 或 Cloudflare D1
    if (isDemoMode) return;
    if (reason && !localOnlyUpdates.has(reason)) state.lastLocalChangeAt = new Date().toISOString();
    const durable = durableLearningState(state);
    try {
      localStorage.setItem(getStorageKey(), JSON.stringify({ ...durable, initializedReal: true }));
      return true;
    } catch (_) { return false; }
  }

  function durableLearningState(snapshot) {
    return juniorMathBridge && snapshot.studentId === state.studentId
      ? { ...snapshot, ...juniorMathBridge.context }
      : snapshot;
  }

  function notify(reason = 'update') {
    persistState(reason);
    for (const fn of listeners) {
      try {
        fn(state, reason);
      } catch (err) {
        console.error('[Store listener error]', err);
      }
    }
  }

  function applySceneFields() {
    Object.assign(state, sceneContext);
    if (accountId && !isDemoMode) state.studentId = accountId;
    state.studyMode = sceneContext.activeScene === 'full_time' ? 'full_time' : 'part_time';
    if (!isAllowedSceneStage(state.stage)) {
      state.stage = sceneContext.lockedStage;
      state.lightFilter = 'all';
    }
  }

  async function hydrateSceneProfile(studentId) {
    const response = await window.MingshiV2Api.loadCloudSceneProfile(studentId).catch(() => null);
    if (accountId !== studentId || isDemoMode || !response?.workspace || response.studentId && response.studentId !== studentId) return;
    const cloud = response.workspace;
    const { coldStartSubjectAssessments, ...restored } = cloud.v2State || {};
    const localUpdate = Date.parse(state.lastLocalChangeAt || '') || 0;
    const cloudTimestamp = String(response.updatedAt || '');
    const cloudUpdate = Date.parse(cloudTimestamp.includes('T') ? cloudTimestamp : cloudTimestamp.replace(' ', 'T') + 'Z') || 0;
    if (cloudUpdate >= localUpdate && VALID_STAGES.has(restored.stage)) {
      const { lastRuminationDate, studyMode, ...progress } = restored;
      // 个人设置沿用原有更新时间规则。训练按服务端版本合并，保留本机未交卷和失败重试队列。
      delete progress.trainingPending;
      if (state.trainingVersion || restored.trainingVersion) {
        for (const key of ['trainingVersion','nodeStats','wrongBank','dailyTasks','examReports']) delete progress[key];
      }
      const selectedArtSubject = artDefaultSubject && state.selectedSubject;
      const bridgeLocation = juniorMathBridge ? {
        stage: state.stage, selectedSubject: state.selectedSubject, lightFilter: state.lightFilter
      } : null;
      const qbankWrong = state.wrongBank.filter(item => item.qbankTracked);
      Object.assign(state, progress);
      state.goalPlanning = wholeGoalPlanning(state.goalPlanning);
      state.foundationByStage = wholeGoalPlanning(state.foundationByStage);
      state.subjectBaselines = wholeStageBaselines(state.subjectBaselines);
      state.targetScoreTier = toWholeScore(state.targetScoreTier) ?? 400;
      if (qbankWrong.length) {
        const wrong = new Map((state.wrongBank || []).map(item => [item.qId, item]));
        for (const item of qbankWrong) {
          const current = wrong.get(item.qId);
          if (eventTime(item.qbankLastAttempt) >= eventTime(current?.qbankLastAttempt)) wrong.set(item.qId, item);
        }
        state.wrongBank = [...wrong.values()];
      }
      if (lastRuminationDate && lastRuminationDate > state.lastRuminationDate) state.lastRuminationDate = lastRuminationDate;
      if (selectedArtSubject) state.selectedSubject = selectedArtSubject;
      else if (cloud.manualSubject) state.selectedSubject = cloud.manualSubject;
      if (bridgeLocation) Object.assign(state, bridgeLocation);
    }
    if (restored.trainingVersion) mergeTrainingResults(restored);
    state.coldStartSubjectAssessments = mergeColdStartAssessments(state.coldStartSubjectAssessments, coldStartSubjectAssessments);
    if (cloud.profile?.studentName) state.studentAlias = cloud.profile.studentName;
    applySceneFields();
    ensureValidSelectedSubject();
    notify('cloud_loaded');
  }

  function applySceneContext({ activeScene, sceneCategory = '', scenePreset = null, lockedStage, studentId, stage, studentAlias, sceneSubjects = [], enforceSubjectScope = false, preferredSubject, scenePreview }) {
    const nextId = String(studentId || '');
    const identityChanged = nextId !== accountId;
    const nextDemoMode = Boolean(scenePreview || !nextId);
    const rebuild = identityChanged || nextDemoMode !== isDemoMode;
    const nextLockedStage = VALID_STAGES.has(lockedStage) ? lockedStage : '';
    const nextArtDefault = !nextDemoMode && nextLockedStage === 'art_culture' ? preferredSubject || '' : '';
    const enteringArtScope = nextArtDefault && (rebuild || !artDefaultSubject);
    artDefaultSubject = nextArtDefault;
    if (rebuild || activeScene !== sceneContext.activeScene || sceneCategory !== sceneContext.sceneCategory) {
      if (juniorMathBridge) Object.assign(state, juniorMathBridge.context);
      juniorMathBridge = null;
      catalogFocus = '';
    }
    sceneContext = { activeScene, sceneCategory, scenePreset, lockedStage: nextLockedStage,
      sceneSubjects: nextDemoMode && activeScene === 'weekend_burst' && !sceneSubjects.length ? ['math'] : sceneSubjects,
      enforceSubjectScope: Boolean(enforceSubjectScope),
      scenePreview: Boolean(scenePreview) };
    if (rebuild) {
      accountId = nextId;
      isDemoMode = nextDemoMode;
      savedRealStateBackup = null;
      state = isDemoMode ? buildArt350To520DemoState() : loadRealPersistedState();
      if (!isDemoMode && !hasSavedRealState() && VALID_STAGES.has(stage)) {
        state.stage = activeScene === 'full_time' ? 'art_culture' : stage;
        if (preferredSubject && isAllowedSceneSubject(preferredSubject, state.stage)) state.selectedSubject = preferredSubject;
      }
    }
    if (studentAlias && !isDemoMode) state.studentAlias = studentAlias;
    if (rebuild && !isDemoMode) {
      // 旧版断网时可能缓存过补位示例，不能把它当成仍可提交的正式日练。
      state.dailyTasks = state.dailyTasks.filter(t => t.status === 'completed' || validTrainingQuestions(t.questions));
    }
    applySceneFields();
    if (enteringArtScope) state.selectedSubject = artDefaultSubject;
    ensureValidSelectedSubject();
    if (rebuild && !isDemoMode && accountId !== 'admin') hydrateSceneProfile(accountId);
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function ensureValidSelectedSubject() {
    const list = getSubjectsForStage(state.stage);
    if (!list.some(s => s.key === state.selectedSubject)) {
      const preferred = state.stage === 'art_culture' && artDefaultSubject;
      state.selectedSubject = (preferred && list.some(subject => subject.key === preferred) && preferred)
        || list[0]?.key || preferred || 'math';
    }
  }

  function setCatalogData({ catalog: nextCatalog, subjectOrder: nextOrder, nodeQuestionCounts: nextCounts, source }) {
    if (nextCatalog) catalog = nextCatalog;
    if (nextOrder) subjectOrder = nextOrder;
    if (nextCounts) nodeQuestionCounts = nextCounts;
    if (isDemoMode) {
      const preservedModule = state.activeModule;
      const preservedStage = state.stage;
      const preservedSubj = state.selectedSubject;
      const preservedThresholds = { ...state.thresholds };
      state = buildArt350To520DemoState();
      state.activeModule = preservedModule;
      state.stage = preservedStage;
      state.selectedSubject = preservedSubj;
      state.thresholds = preservedThresholds;
      generateSmartPlan({ stage: 'art_culture', limit: 6, silent: true });
    }
    if (source) state.catalogSource = source;
    applySceneFields();
    ensureValidSelectedSubject();
    notify('catalog_loaded');
  }

  function exitDemoMode({ targetModule, preserveStage = true, fromAuth = false, restoreReal = false } = {}) {
    if (!isDemoMode && !fromAuth) return;
    const prevStage = VALID_STAGES.has(state.stage) ? state.stage : 'art_culture';
    const prevActiveModule = state.activeModule;
    const prevThresholds = { ...state.thresholds };
    isDemoMode = false;

    if ((restoreReal || fromAuth) && (savedRealStateBackup || hasSavedRealState())) {
      state = savedRealStateBackup ? JSON.parse(JSON.stringify(savedRealStateBackup)) : loadRealPersistedState();
      if (!targetModule && restoreReal && ['lights', 'planner', 'daily', 'exam'].includes(prevActiveModule)) {
        state.activeModule = prevActiveModule;
      }
    } else {
      state = createInitialState({
        stage: preserveStage ? prevStage : 'art_culture',
        initializedReal: true
      });
      state.thresholds = prevThresholds;
    }

    if (VALID_MODULES.has(targetModule)) {
      state.activeModule = targetModule;
    }
    applySceneFields();
    ensureValidSelectedSubject();
    notify('exit_demo_mode');
  }

  function enterDemoMode({ preserveActiveModule = true } = {}) {
    if (!isDemoMode) {
      persistState();
      savedRealStateBackup = JSON.parse(JSON.stringify({ ...state, initializedReal: true }));
    }
    const prevActiveModule = state.activeModule;
    const prevThresholds = { ...state.thresholds };
    isDemoMode = true;
    state = buildArt350To520DemoState();
    state.thresholds = prevThresholds;
    if (preserveActiveModule && ['lights', 'planner', 'daily', 'exam'].includes(prevActiveModule)) {
      state.activeModule = prevActiveModule;
    }
    applySceneFields();
    generateSmartPlan({ stage: 'art_culture', limit: 6, silent: true });
    notify('enter_demo_mode');
  }

  function findNodeById(nodeId) {
    for (const stage of ['junior', 'senior', 'art_culture']) {
      const stageCat = getStageCatalog(stage);
      for (const [subjKey, subjObj] of Object.entries(stageCat)) {
        for (const ch of (subjObj.chapters || [])) {
          for (const item of (ch.items || [])) {
            if (item.nodeId === nodeId) {
              return {
                ...item,
                stage,
                subjectKey: subjKey,
                subjectLabel: subjObj.label || subjKey,
                chapterId: ch.chapterId,
                chapterTitle: ch.title
              };
            }
          }
        }
      }
    }
    return null;
  }

  function getSubjectShortLabel(stage, subjectKey) {
    const list = stage === 'art_culture'
      ? (window.MingshiV2Data?.ART_CULTURE_SUBJECT_ORDER || [])
      : (subjectOrder[stage] || []);
    const found = list.find(s => s.key === subjectKey);
    if (found) return found.short || found.label;
    return getStageCatalog(stage)?.[subjectKey]?.label || subjectKey;
  }

  function getWrongCountForNode(nodeId) {
    return (state.wrongBank || []).filter(w => w.nodeId === nodeId && !w.resolved).length;
  }

  function eventTime(value) {
    const time = String(value || '');
    const iso = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/.test(time) ? time.replace(' ', 'T') + 'Z' : time;
    return Date.parse(iso) || 0;
  }

  function gradeColdStartAssessment({ correct, total, assessedAt } = {}) {
    if (!Number.isInteger(correct) || !Number.isInteger(total) || total < 1 || correct < 0 || correct > total || !eventTime(assessedAt)) return null;
    return { correct, total, assessedAt };
  }

  function mergeColdStartAssessments(...snapshots) {
    const merged = {};
    for (const snapshot of snapshots) {
      for (const [stage, records] of Object.entries(snapshot || {})) {
        if (!VALID_STAGES.has(stage)) continue;
        const subjects = merged[stage] ||= {};
        for (const [key, raw] of Object.entries(records || {})) {
          const record = gradeColdStartAssessment(raw || {});
          if (/^[a-z]+$/.test(key) && record && eventTime(record.assessedAt) >= eventTime(subjects[key]?.assessedAt)) {
            subjects[key] = record;
          }
        }
      }
    }
    return merged;
  }

  function scoredColdStartAssessment(subject, assessment) {
    const max = toWholeScore(subject?.maxScore);
    if (!assessment || max === null || max <= 0) return null;
    return { ...assessment, max, current: toWholeScore(max * assessment.correct / assessment.total), source: 'quick_quiz' };
  }

  function getColdStartSubjectScores(stage = state.stage, subjectKeys) {
    if (!VALID_STAGES.has(stage) || !isAllowedSceneStage(stage)) return {};
    const subjects = getSubjectsForStage(stage).filter(subject => !subjectKeys || subjectKeys.includes(subject.key));
    const selected = new Set(subjects.map(subject => subject.key));
    const nodes = new Map(getAllNodesForStage(stage).filter(node => selected.has(node.subjectKey)).map(node => [node.nodeId, node.subjectKey]));
    const historical = new Map();
    for (const [nodeId, record] of Object.entries(state.nodeStats || {})) {
      const subjectKey = nodes.get(nodeId);
      if (!subjectKey || !Array.isArray(record?.history)) continue;
      for (const entry of record.history) {
        if (entry?.type !== 'quick_quiz' || !Number.isInteger(entry.wrong) || (entry.stage && entry.stage !== stage)) continue;
        const event = gradeColdStartAssessment({ total: entry.total, correct: entry.total - entry.wrong, assessedAt: entry.at });
        if (!event) continue;
        if (!historical.has(subjectKey)) historical.set(subjectKey, new Map());
        const attempts = historical.get(subjectKey);
        const previous = attempts.get(event.assessedAt);
        if (previous) {
          previous.correct += event.correct;
          previous.total += event.total;
        } else attempts.set(event.assessedAt, event);
      }
    }
    const stored = state.coldStartSubjectAssessments?.[stage] || {};
    const scores = {};
    for (const subject of subjects) {
      let latest = stored[subject.key];
      for (const record of historical.get(subject.key)?.values() || []) {
        if (eventTime(record.assessedAt) > eventTime(latest?.assessedAt)) latest = record;
      }
      const score = scoredColdStartAssessment(subject, latest);
      if (score) scores[subject.key] = score;
    }
    return scores;
  }

  function syncQbankProgress(result = {}) {
    if (isDemoMode) return;
    const incoming = result.nodeProgress || Object.values(result.nodeStats || {});
    const snapshotTime = incoming.reduce((latest, row) => Math.max(latest, eventTime(row?.lastAttemptAt)), 0);
    const next = { ...state.qbankNodeProgress };
    let changed = false;
    for (const row of incoming) {
      if (!row?.nodeId || !['red','yellow','green'].includes(row.light)) continue;
      const prior = next[row.nodeId];
      if (eventTime(row.lastAttemptAt) < eventTime(prior?.lastAttemptAt)) continue;
      if (prior && row.attempts < prior.attempts) continue;
      if (!prior || row.attempts !== prior.attempts || row.light !== prior.light || row.lastAttemptAt !== prior.lastAttemptAt) {
        next[row.nodeId] = row;
        changed = true;
      }
    }
    state.qbankNodeProgress = next;

    const wrongBank = new Map((state.wrongBank || []).map(row => [row.qId, row]));
    for (const row of result.wrongQuestions || []) {
      if (!row?.qId || !row.nodeId) continue;
      const existing = wrongBank.get(row.qId);
      const lastAttempt = row.updatedAt || row.addedAt || '';
      if (existing?.qbankLastAttempt === lastAttempt && !existing.resolved) continue;
      if (eventTime(lastAttempt) < eventTime(existing?.qbankLastAttempt)) continue;
      wrongBank.set(row.qId, {
        ...existing, ...row, source: existing?.source || '九维题库刷题',
        qbankTracked: true, qbankLastAttempt: lastAttempt,
        wrongCount: Math.max(Number(row.wrongCount || 1), Number(existing?.wrongCount || 0)),
        resolved: false, priority: existing?.priority || 'normal'
      });
      changed = true;
    }
    for (const qId of result.resolvedQuestionIds || []) {
      const existing = wrongBank.get(qId);
      if (!existing?.qbankTracked || existing.resolved || eventTime(existing.qbankLastAttempt) > snapshotTime) continue;
      wrongBank.set(qId, { ...existing, resolved: true });
      changed = true;
    }
    if (changed) {
      state.wrongBank = [...wrongBank.values()].sort((a, b) => eventTime(b.updatedAt || b.addedAt) - eventTime(a.updatedAt || a.addedAt));
      notify('qbank_progress_synced');
    }
  }

  function openQbankLights({ stage, subjectKey, lightFilter = 'green' } = {}) {
    if (stage !== 'junior' && juniorMathBridge && isAllowedSceneStage(stage)) {
      Object.assign(state, juniorMathBridge.context);
      juniorMathBridge = null;
    }
    catalogFocus = '';
    if (VALID_STAGES.has(stage) && isAllowedSceneStage(stage)) state.stage = stage;
    if (subjectKey && isAllowedSceneSubject(subjectKey)) state.selectedSubject = subjectKey;
    ensureValidSelectedSubject();
    setActiveModule('lights', { lightFilter });
  }

  const planMembership = new WeakMap();

  function dynamicStage(stage) {
    return stage === 'art_culture' ? 'senior' : stage;
  }

  function syncDynamicPlans(body = {}, { replace = false } = {}) {
    if (isDemoMode || !body || body.ok === false || !Array.isArray(body.plans)) return;
    const next = replace ? {} : { ...state.dynamicSubjectPlans };
    const ids = values => Array.isArray(values) ? values.map(item => typeof item === 'string' ? item : item?.nodeId).filter(Boolean) : [];
    for (const entry of body.plans) {
      const row = entry.plan || entry;
      const progress = entry.progress || row.progress || {};
      const subject = row.subjectKey || row.subject;
      const stage = dynamicStage(row.stage || entry.stage);
      if (!subject || !['junior','senior'].includes(stage)) continue;
      const updatedAt = row.updatedAt || entry.updatedAt || '';
      const current = state.dynamicSubjectPlans?.[subject];
      if (current && eventTime(current.updatedAt) > eventTime(updatedAt)) {
        next[subject] = current;
        continue;
      }
      const lag = entry.lagStatus || row.lagStatus || progress.lagStatus;
      const warning = progress.warning || entry.warning || row.warning || (typeof lag === 'object' ? lag : {});
      const overdueNodes = warning.overdueNodes || warning.weakNodes || warning.nodes || progress.overdueNodes || progress.weakNodes || [];
      next[subject] = {
        stage, subject, label: row.subjectPlan?.label || row.subjectLabel || row.label || getSubjectShortLabel(stage, subject),
        planId: row.planId || row.id || entry.planId || '', revision: Number(row.revision || entry.revision || 0), updatedAt,
        subjectRevisions: row.subjectRevisions || entry.subjectRevisions || {},
        startScore: toWholeScore(row.startScore) ?? 0, targetScore: toWholeScore(row.targetScore) ?? 0, maxScore: toWholeScore(row.maxScore) ?? 0,
        estimatedScore: toWholeScore(progress.actual?.estimatedScore ?? row.startScore) ?? 0,
        scheduledLessons: Number(row.delivery?.lessonCount || 0),
        completedLessons: Number(row.deliveryProgress?.completedLessons ?? row.delivery?.progress?.completedLessons ?? 0),
        examDate: row.examDate || entry.examDate || '',
        requiredNodeIds: ids(row.requiredNodeIds || entry.requiredNodeIds || row.requiredNodes),
        strategicSkipNodeIds: ids(row.strategicSkipNodeIds || entry.strategicSkipNodeIds || row.strategicSkips || row.skippedNodeIds || row.lockedGrayNodes),
        baselineGreenNodeIds: ids(row.baselineGreenNodeIds || entry.baselineGreenNodeIds || row.greenBaselineNodeIds),
        lagStatus: lag === 'warning' || progress.needsAttention || warning.needsAttention ? 'warning' : 'normal',
        overdueDays: Number(warning.overdueDays ?? progress.overdueDays ?? 0),
        impactedScore: toWholeScore(warning.impactScore ?? warning.impactedScore ?? progress.impactedScore ?? progress.atRiskScore) ?? 0,
        overdueNodeTitles: (Array.isArray(overdueNodes) ? overdueNodes : []).map(item =>
          typeof item === 'string' ? (findNodeById(item)?.title || item) : item?.title || item?.nodeTitle || findNodeById(item?.nodeId)?.title
        ).filter(Boolean).slice(0, 6),
        forecastScore: toWholeScore(progress.forecastScore)
      };
    }
    if (JSON.stringify(next) === JSON.stringify(state.dynamicSubjectPlans || {})) return;
    state.dynamicSubjectPlans = next;
    notify('dynamic_plan_synced');
  }

  function getDynamicPlanSummaries(stage = state.stage) {
    return Object.values(state.dynamicSubjectPlans || {}).filter(plan => !stage || plan.stage === dynamicStage(stage));
  }

  function getDynamicDeliveryStats(stage = state.stage, subjectKeys = []) {
    const totals = getDynamicPlanSummaries(stage).filter(plan => !subjectKeys.length || subjectKeys.includes(plan.subject)).reduce((sum, plan) => {
      sum.startScore += plan.startScore || 0;
      sum.targetScore += plan.targetScore || 0;
      sum.estimatedScore += plan.estimatedScore ?? plan.startScore ?? 0;
      sum.scheduled += plan.scheduledLessons || 0;
      sum.completed += plan.completedLessons || 0;
      sum.count++;
      return sum;
    }, { count: 0, scheduled: 0, completed: 0, startScore: 0, targetScore: 0, estimatedScore: 0 });
    const gap = totals.targetScore - totals.startScore;
    return { ...totals, progressPercent: gap > 0 ? Math.max(0, Math.min(100, Math.round((totals.estimatedScore - totals.startScore) / gap * 100))) : null };
  }

  function isNodeLockedGray(node, tier = state.targetScoreTier) {
    const plan = state.dynamicSubjectPlans?.[node?.subjectKey];
    if (plan && dynamicStage(node?.stage) === plan.stage) {
      if (!planMembership.has(plan)) {
        planMembership.set(plan, {
          required: new Set([...(plan.requiredNodeIds || []), ...(plan.baselineGreenNodeIds || [])]),
          skipped: new Set(plan.strategicSkipNodeIds)
        });
      }
      const selection = planMembership.get(plan);
      if (selection.required.has(node.nodeId)) return false;
      if (selection.skipped.has(node.nodeId)) return true;
    }
    if (!node) return false;
    if (state.stage === 'junior' || node.nodeId?.startsWith('junior_math_pep_')
      || (sceneContext.lockedStage && sceneContext.sceneCategory !== 'art_full')) return false;
    const t = Number(tier || 400);
    const tag = String(node.difficultyTag || '');
    const title = String(node.title || '');
    const sortOrder = Number(node.sortOrder || 0);
    const isUltraHard = /超纲|竞赛|自主招生|压轴大题|压轴综合/.test(title) || tag === '扩展';
    const isHard = tag === '培优' || /压轴|培优|拓展|扩展|创新|导数|圆锥曲线|空间向量|极值|最值|二项式|排列组合/.test(title);
    const isMediumHard = tag === '中等' || /综合|证明|含参|恒成立|零点|放缩|数列求和|概率分布|材料分析|区位因素|辩证/.test(title) || (sortOrder % 5 === 4);
    if (t <= 350) return isUltraHard || isHard || isMediumHard;
    if (t <= 400) return isUltraHard || isHard;
    if (t <= 450) return isUltraHard || tag === '培优' || /压轴|圆锥曲线|导数与/.test(title);
    return isUltraHard;
  }

  let classroomLightsOwner = '';
  let classroomLights = new Map();

  function syncTeacherClassroomLights(rows) {
    if (isDemoMode || !Array.isArray(rows)) return;
    const next = new Map(rows.filter(row => row?.nodeId && ['red','yellow','green'].includes(row.nextLight) && eventTime(row.recordedAt) > 0)
      .map(row => [row.nodeId,row]));
    if (classroomLightsOwner === state.studentId && JSON.stringify([...next]) === JSON.stringify([...classroomLights])) return;
    classroomLights = next;
    classroomLightsOwner = state.studentId;
    notify('teacher_classroom_synced');
  }

  let studentBlindOwner = '';
  let studentBlindLights = new Map();

  function studentBlindEnabled() {
    return !isDemoMode && window.MingshiV2Api?.getSessionAuth?.()?.role === 'student';
  }

  function syncStudentBlindLights(rows, { replace = false } = {}) {
    if (!studentBlindEnabled() || !Array.isArray(rows)) return;
    const prior = studentBlindOwner === state.studentId ? studentBlindLights : new Map();
    const next = replace ? new Map() : new Map(prior);
    for (const row of rows) {
      if (!row?.nodeId || !['red', 'yellow', 'green'].includes(row.light) || !(row.total > 0)) continue;
      if (eventTime(row.updatedAt) < eventTime(prior.get(row.nodeId)?.updatedAt)) next.set(row.nodeId, prior.get(row.nodeId));
      else next.set(row.nodeId, row);
    }
    if (studentBlindOwner === state.studentId && JSON.stringify([...next]) === JSON.stringify([...prior])) return;
    studentBlindOwner = state.studentId;
    studentBlindLights = next;
    notify('student_blind_synced');
  }

  function getExamEmergencyDate() {
    if (isDemoMode) return '';
    const account = window.MingshiV2Api?.getSessionAuth?.();
    if (account?.role !== 'student') return '';
    const subjects = account.enrolledSubjects;
    const goal = state.goalPlanning?.[state.stage] || state.goalPlanning;
    const dates = getDynamicPlanSummaries(state.stage)
      .filter(plan => !Array.isArray(subjects) || subjects.includes(plan.subject))
      .map(plan => plan.examDate).filter(Boolean);
    if (!dates.length && (!goal?.stage || goal.stage === state.stage)) dates.push(goal?.examDate || goal?.deadline || '');
    const today = Date.parse(todayShanghaiIso());
    return dates.filter(value => {
      if (!/^\d{4}-\d\d-\d\d$/.test(value)) return false;
      const days = (Date.parse(value) - today) / 86400000;
      return days >= 0 && days <= 7;
    }).sort()[0] || '';
  }

  function isExamEmergencyMode() {
    const date = getExamEmergencyDate();
    if (!date) return false;
    try { return localStorage.getItem(`${getStorageKey()}_exam_emergency`) === date; }
    catch { return false; }
  }

  function setExamEmergencyMode(enabled) {
    const date = enabled ? getExamEmergencyDate() : '';
    if (isDemoMode || (enabled && !date)) return;
    try { localStorage.setItem(`${getStorageKey()}_exam_emergency`, date); }
    catch {}
    notify('exam_emergency_changed');
  }

  function getNodeLightInfo(nodeId, nodeObj = null) {
    const resolved = nodeObj || findNodeById(nodeId);
    const measured = measuredNodeInfo(nodeId);
    const lockedGray = Boolean(resolved && isNodeLockedGray(resolved, state.targetScoreTier));
    const record = state.nodeStats[nodeId];
    const baseline = record?.baselineType || (record?.source === 'baseline_manual' ? 'manual'
      : record?.baselineLight || record?.source === 'baseline_score' ? 'score' : '');
    if (!lockedGray && !baseline) return measured;
    // A planning decision can exclude an item from assignments and the
    // effective denominator. It must never erase or award a measured result.
    return { ...measured, lockedGray, baseline, needTeacher: !lockedGray && measured.needTeacher,
      badgeNote: [lockedGray && '战略暂缓（不计入计划）',
        baseline && (baseline === 'manual' ? '章节自评' : '基线评估'), measured.badgeNote].filter(Boolean).join(' · ') };
  }

  function measuredNodeInfo(nodeId) {
    const rec = state.nodeStats[nodeId];
    const helpRec = state.teacherHelpMap?.[nodeId] || null;
    const needTeacher = Boolean(helpRec?.needTeacher);
    const teacherHelpTags = Array.isArray(helpRec?.reasonTags) ? helpRec.reasonTags : [];
    const reviewQueueStatus = helpRec?.status || 'none';
    const lastAttempt = rec?.attempts > 0 ? eventTime(rec.lastUpdatedAt) : 0;
    const qbank = state.qbankNodeProgress?.[nodeId];
    const classroom = classroomLightsOwner === state.studentId ? classroomLights.get(nodeId) : null;
    const blind = studentBlindEnabled() && studentBlindOwner === state.studentId ? studentBlindLights.get(nodeId) : null;
    if (classroom && eventTime(classroom.recordedAt) >= Math.max(eventTime(blind?.updatedAt), eventTime(qbank?.lastAttemptAt), lastAttempt)) {
      const light = classroom.nextLight;
      return { light, label:{ green:'已过关', yellow:'待巩固', red:'薄弱红灯' }[light], accuracy:classroom.accuracy,
        attempts:qbank?.attempts || rec?.attempts || 0, wrong:qbank?.wrong || rec?.wrong || 0,
        wrongBankCount:getWrongCountForNode(nodeId),examVeto:false,examDirectGreen:false,
        needTeacher:light === 'red' && needTeacher,teacherHelpTags,reviewQueueStatus,lockedGray:false,badgeNote:'授课老师课堂验收' };
    }
    // A pending blind retest is a separate review state, never a score override.
    if (blind?.total > 0 && eventTime(blind.updatedAt) >= Math.max(eventTime(qbank?.lastAttemptAt), lastAttempt)) {
      const light = globalThis.MrxuAccuracy.accuracyLight(blind.correct, blind.total);
      return { light, label:{ green:'独立过关', yellow:'待巩固', red:'薄弱红灯' }[light],
        accuracy:100 * blind.correct / blind.total, attempts:blind.total, wrong:blind.total - blind.correct,
        wrongBankCount:getWrongCountForNode(nodeId), examVeto:false, examDirectGreen:false,
        needTeacher:light === 'red' && needTeacher, teacherHelpTags, reviewQueueStatus, lockedGray:false,
        badgeNote:light === 'green' ? '变式盲测已通过' : '变式盲测待巩固' };
    }
    if (qbank?.attempts > 0 && eventTime(qbank.lastAttemptAt) >= lastAttempt) {
      // The server grades the latest answer per distinct question. Cumulative
      // attempts include retries and cannot reconstruct that denominator.
      const light = ['green','yellow','red'].includes(qbank.light) ? qbank.light
        : globalThis.MrxuAccuracy.accuracyLight(qbank.correct, qbank.attempts);
      return {
        light, label: { green: '已过关', yellow: '待巩固', red: '薄弱红灯' }[light],
        accuracy: Number(qbank.masteryAccuracy ?? (qbank.correct / Math.max(1, qbank.attempts) * 100)),
        attempts: qbank.attempts, wrong: qbank.wrong, wrongBankCount: getWrongCountForNode(nodeId),
        examVeto: false, examDirectGreen: false, needTeacher: light === 'red' && needTeacher,
        teacherHelpTags, reviewQueueStatus, lockedGray: false,
        badgeNote: '九维题库刷题'
      };
    }

    if (!rec) {
      return {
        light: 'gray',
        label: '未学',
        accuracy: null,
        attempts: 0,
        wrong: 0,
        wrongBankCount: getWrongCountForNode(nodeId),
        examVeto: false,
        examDirectGreen: false,
        needTeacher,
        teacherHelpTags,
        reviewQueueStatus,
        lockedGray: false,
        badgeNote: needTeacher ? '待面授攻坚' : ''
      };
    }

    const attempts = Math.max(0,Number(rec.attempts || 0)-Number(rec.pending||0));
    const correct = Number(rec.correct || 0);
    const wrong = Number(rec.wrong || 0);
    const acc = attempts > 0 ? correct * 100 / attempts : null;
    const wrongBankCount = getWrongCountForNode(nodeId);

    if (attempts > 0 && acc !== null) {
      const light = globalThis.MrxuAccuracy.accuracyLight(correct, attempts);
      const label = { green:'已过关', yellow:'待巩固', red:'薄弱红灯', gray:'未作答' }[light];
      return {
        light,
        label,
        accuracy: acc,
        attempts,
        wrong,
        wrongBankCount,
        examVeto: false,
        examDirectGreen: false,
        needTeacher: light === 'red' ? needTeacher : false,
        teacherHelpTags,
        reviewQueueStatus,
        lockedGray: false,
        badgeNote: (light === 'red' && needTeacher) ? '待面授攻坚' : (rec.source === 'quick_quiz' ? '快速测评定灯' : '')
      };
    }


    return {
      light: 'gray',
      label: '未学',
      accuracy: null,
      attempts: 0,
      wrong: 0,
      wrongBankCount,
      examVeto: false,
      examDirectGreen: false,
      needTeacher,
      teacherHelpTags,
      reviewQueueStatus,
      lockedGray: false,
      badgeNote: ''
    };
  }

  function getStageOverviewStats(stage = state.stage, subjectFilter = 'all') {
    const nodes = getAllNodesForStage(stage, subjectFilter);
    const counts = {
      rawTotal: nodes.length,
      total: 0,
      lockedGray: 0,
      gray: 0,
      red: 0,
      yellow: 0,
      green: 0,
      covered: 0,
      needTeacherCount: 0
    };
    nodes.forEach((nd, idx) => {
      const info = getNodeLightInfo(nd.nodeId, { ...nd, sortOrder: idx });
      if (info.lockedGray) {
        counts.lockedGray += 1;
        return;
      }
      counts.total += 1;
      counts[info.light] = (counts[info.light] || 0) + 1;
      if (info.light !== 'gray') counts.covered += 1;
      if (info.needTeacher) counts.needTeacherCount += 1;
    });
    counts.masteryRate = counts.total > 0 ? Math.round((counts.green / counts.total) * 100) : 0;
    return counts;
  }

  function getArtScoreProgress() {
    const demoCfg = window.MingshiV2Data?.ART_DEMO_PROFILE || { baselineScore: 350, targetScore: 520, gapScore: 170 };
    const overview = getStageOverviewStats('art_culture', 'all');
    const baseline = toWholeScore(demoCfg.baselineScore) ?? 350;
    const target = toWholeScore(demoCfg.targetScore) ?? 520;
    const gap = Math.max(0, target - baseline);
    const ratio = overview.total > 0 ? ((overview.green + overview.yellow * 0.5) / overview.total) : 0;
    const projectedScore = isDemoMode
      ? Math.min(target, Math.round(baseline + ratio * gap * 0.52))
      : Math.min(target, Math.round(baseline + ratio * gap));
    return {
      baselineScore: baseline,
      targetScore: target,
      gapScore: gap,
      projectedScore,
      gainedScore: Math.max(0, projectedScore - baseline),
      remainingGap: Math.max(0, target - projectedScore)
    };
  }

  function setActiveModule(mod, opts = {}) {
    mod = window.MingshiV2App?.resolveModule?.(mod) || mod;
    if (!VALID_MODULES.has(mod)) return;
    if (juniorMathBridge && !['lights', 'daily'].includes(mod)) restoreJuniorMathBridge();
    state.activeModule = mod;
    if (opts.lightFilter) state.lightFilter = opts.lightFilter;
    if (opts.examSubTab) state.examSubTab = opts.examSubTab;
    if (opts.plannerSubEntry !== undefined) state.plannerSubEntry = opts.plannerSubEntry;
    if (opts.dispatchId) state.activeDispatchId = opts.dispatchId;
    if (!opts.skipHashSync && typeof window !== 'undefined' && window.location) {
      const targetHash = window.MingshiV2App?.getRouteHash?.(mod) || (mod === 'lights' ? '#/' : `#/${mod}`);
      if (window.location.hash !== targetHash) {
        try { window.history.replaceState(null, '', targetHash); } catch (_) { window.location.hash = targetHash; }
      }
    }
    notify('nav_change');
  }

  function captureSessionBaselineIfEmpty() {
    if (!state.sessionBaselineOverview) {
      const ov = getStageOverviewStats(state.stage, 'all');
      state.sessionBaselineOverview = {
        red: ov.red,
        yellow: ov.yellow,
        green: ov.green,
        gray: ov.gray,
        total: ov.total,
        capturedAt: new Date().toISOString()
      };
    }
    return state.sessionBaselineOverview;
  }

  function scoreTiers() {
    return sceneContext.sceneCategory === 'senior_full' ? [450, 500, 550, 600, 650] : [300, 350, 400, 450, 520];
  }

  function setTargetScoreTier(tier) {
    const requested = toWholeScore(tier);
    const t = scoreTiers().includes(requested) ? requested : (sceneContext.sceneCategory === 'senior_full' ? 550 : 400);
    state.targetScoreTier = t;
    generateSmartPlan({ stage: state.stage, limit: 6, silent: true });
    notify('target_tier_changed');
    return t;
  }

  function saveGoalPlanning(payload) {
    const source = wholeGoalPlanning(payload) || {};
    const { targetScoreTier, targetScore, baselineScore } = source;
    const tiers = scoreTiers();
    const score = Math.min(900, Math.max(0, toWholeScore(targetScore) ?? state.targetScoreTier));
    const tier = tiers.includes(targetScoreTier) ? targetScoreTier
      : tiers.find(value => value >= score) || tiers.at(-1);
    const previous = state.goalPlanning?.stage && state.goalPlanning.stage !== source.stage ? null : state.goalPlanning;
    state.goalPlanning = { ...previous, ...source, baselineScore: baselineScore ?? previous?.baselineScore ?? null,
      targetScore: score, targetScoreTier: tier };
    setTargetScoreTier(tier);
    return state.goalPlanning;
  }

  function setStudyMode(mode) {
    state.studyMode = state.activeScene === 'full_time' ? 'full_time'
      : state.activeScene === 'guest_landing' && mode === 'full_time' ? 'full_time' : 'part_time';
    notify('study_mode_changed');
    return state.studyMode;
  }

  function markRuminationUnlocked(dateStr = '') {
    state.lastRuminationDate = dateStr || todayShanghaiIso();
    notify('rumination_unlocked');
  }

  function isRuminationRequiredNow() {
    if (state.studyMode !== 'full_time') return false;
    if (isDemoMode) return false;
    if (!window.MingshiV2Api?.isLoggedIn?.() && state.memberInfo?.memberLevel === 'guest') return false;
    const today = todayShanghaiIso();
    return state.lastRuminationDate !== today;
  }

  function markNodeNeedTeacher(nodeId, { needTeacher = true, reasonTags = [], wrongQIds = [], status = 'pending' } = {}) {
    if (!nodeId) return;
    if (needTeacher) {
      state.teacherHelpMap[nodeId] = {
        needTeacher: true,
        reasonTags: Array.isArray(reasonTags) && reasonTags.length ? reasonTags : ['看解析仍不懂'],
        wrongQIds: Array.isArray(wrongQIds) ? wrongQIds : [],
        status: status || 'pending',
        updatedAt: new Date().toISOString()
      };
    } else if (state.teacherHelpMap[nodeId]) {
      state.teacherHelpMap[nodeId] = {
        ...state.teacherHelpMap[nodeId],
        needTeacher: false,
        status: 'passed',
        updatedAt: new Date().toISOString()
      };
    }
    notify('teacher_help_updated');
  }

  function syncMyHelpRequests(requests = []) {
    const nextMap = { ...(state.teacherHelpMap || {}) };
    for (const r of (Array.isArray(requests) ? requests : [])) {
      if (!r?.nodeId) continue;
      nextMap[r.nodeId] = {
        needTeacher: Boolean(r.needTeacher),
        reasonTags: Array.isArray(r.reasonTags) ? r.reasonTags : [],
        wrongQIds: Array.isArray(r.wrongQIds) ? r.wrongQIds : [],
        status: r.status || 'pending',
        dispatchId: r.dispatchId || '',
        updatedAt: r.updatedAt || new Date().toISOString()
      };
    }
    state.teacherHelpMap = nextMap;
    notify('help_requests_synced');
  }

  function applyAcceptanceOutcomes(nodeOutcomes = []) {
    const now = new Date().toISOString();
    for (const oc of (Array.isArray(nodeOutcomes) ? nodeOutcomes : [])) {
      if (!oc?.nodeId) continue;
      const rec = ensureNodeRecord(oc.nodeId);
      rec.attempts += Number(oc.total || 2);
      rec.correct += Number(oc.correct || 0);
      rec.wrong += Math.max(0, Number(oc.total || 2) - Number(oc.correct || 0));
      rec.lastDailyAt = now;
      rec.lastDailyAccuracy = Number(oc.accuracy || 0);
      rec.lastUpdatedAt = now;
      if (oc.passed) {
        rec.examOverride = oc.nextLight === 'green' ? 'green' : null;
        rec.examVeto = false;
        rec.redSinceAt = '';
        state.teacherHelpMap[oc.nodeId] = {
          ...(state.teacherHelpMap[oc.nodeId] || {}),
          needTeacher: false,
          status: 'passed',
          updatedAt: now
        };
      } else {
        rec.examOverride = 'red';
        rec.redSinceAt = rec.redSinceAt || now;
        state.teacherHelpMap[oc.nodeId] = {
          ...(state.teacherHelpMap[oc.nodeId] || {}),
          needTeacher: true,
          status: 'second_review',
          updatedAt: now
        };
      }
    }
    notify('acceptance_applied');
  }

  function setMemberInfo(info = {}) {
    state.memberInfo = {
      memberLevel: info.memberLevel || 'guest',
      expireAt: info.expireAt || '',
      isActive: Boolean(info.isMember || (info.memberLevel && info.memberLevel !== 'guest')),
      stuckRedAlerts: Array.isArray(info.stuckRedAlerts) ? info.stuckRedAlerts : []
    };
    const tier = toWholeScore(info.targetScoreTier);
    if (tier > 0) state.targetScoreTier = tier;
    if (toWholeScore(info.goalPlanning?.targetScore) !== null) state.goalPlanning = wholeGoalPlanning(info.goalPlanning);
    notify('member_info_updated');
  }

  function addBattleReport(report) {
    if (!report) return;
    state.battleReports = [report, ...(state.battleReports || []).filter(r => r.reportId !== report.reportId)].slice(0, 15);
    notify('battle_report_added');
  }

  function recordExternalMockScore(score) {
    state.externalMockScores = [score, ...(state.externalMockScores || [])].slice(0, 24);
    notify('external_mock_recorded');
  }

  function getStuckRedAlerts() {
    const serverAlerts = Array.isArray(state.memberInfo?.stuckRedAlerts) ? state.memberInfo.stuckRedAlerts : [];
    const bySubj = new Map();
    for (const sa of serverAlerts) {
      if (sa?.subjectKey) bySubj.set(sa.subjectKey, sa);
    }
    const isLoggedIn = Boolean(window.MingshiV2Api?.isLoggedIn?.()) || Boolean(state.memberInfo?.isActive);
    if (isLoggedIn && !isDemoMode) {
      const subjects = getSubjectsForStage(state.stage);
      const sevenDaysMs = 7 * 86400 * 1000;
      const nowMs = Date.now();
      for (const s of subjects) {
        if (bySubj.has(s.key)) continue;
        const nodes = getAllNodesForStage(state.stage, s.key);
        let redCount = 0;
        let over7Days = 0;
        for (const nd of nodes) {
          const info = getNodeLightInfo(nd.nodeId, nd);
          if (info.light === 'red') {
            redCount += 1;
            const rec = state.nodeStats[nd.nodeId];
            const refMs = rec?.redSinceAt ? Date.parse(rec.redSinceAt) : (rec?.lastUpdatedAt ? Date.parse(rec.lastUpdatedAt) : 0);
            if (refMs > 0 && (nowMs - refMs) >= sevenDaysMs) {
              over7Days += 1;
            }
          }
        }
        if (redCount > 15 && over7Days > 0) {
          bySubj.set(s.key, {
            subjectKey: s.key,
            subjectLabel: s.short || s.label,
            redCount,
            over7DaysCount: over7Days,
            message: `检测到你【${s.short || s.label}】有多个核心抢分红灯自主突破较慢，可预约线下周末【单科靶向消灯专场】面对面攻克（联系人：授课老师 18986280310）`
          });
        }
      }
    }
    return [...bySubj.values()];
  }

  function setStage(stage) {
    if (!VALID_STAGES.has(stage) || !isAllowedSceneStage(stage)) return;
    if (juniorMathBridge && stage !== 'junior') return returnFromJuniorMathBridge();
    state.stage = stage;
    ensureValidSelectedSubject();
    notify('stage_change');
  }

  function setSelectedSubject(subjectKey) {
    if (!isAllowedSceneSubject(subjectKey)) return;
    state.selectedSubject = subjectKey;
    notify('subject_change');
  }

  function openJuniorMathBridge(nodeId, sourceNodeId = '') {
    const source = juniorMathBridge?.sourceNodeId || sourceNodeId;
    const nodeIds = juniorMathBridge?.nodeIds || getJuniorRelatedNodes(source).map(node => node.nodeId);
    if (!nodeIds.includes(nodeId)) return false;
    if (!juniorMathBridge) {
      const { stage, selectedSubject, lightFilter, activeModule, plannerSubEntry, examSubTab, goalPlanning, targetScoreTier } = state;
      juniorMathBridge = {
        sourceNodeId: source, nodeIds: Object.freeze(nodeIds),
        context: { stage, selectedSubject, lightFilter, activeModule, plannerSubEntry, examSubTab, goalPlanning, targetScoreTier }
      };
    }
    state.stage = 'junior';
    state.selectedSubject = 'math';
    catalogFocus = nodeId;
    setActiveModule('lights', { lightFilter: 'all' });
    return true;
  }

  function returnFromJuniorMathBridge() {
    if (!juniorMathBridge) return false;
    restoreJuniorMathBridge();
    setActiveModule(state.activeModule);
    return true;
  }

  function restoreJuniorMathBridge() {
    const { context, sourceNodeId } = juniorMathBridge;
    juniorMathBridge = null;
    catalogFocus = sourceNodeId;
    Object.assign(state, context);
  }

  function openArtMathBridge(nodeId) {
    if (juniorMathBridge) {
      const sourceStage = juniorMathBridge.context.stage;
      const canFocus = isAssignedSceneSubject('math') && getAllNodesForStage(sourceStage, 'math').some(node => node.nodeId === nodeId);
      restoreJuniorMathBridge();
      if (canFocus) catalogFocus = nodeId;
      setActiveModule(state.activeModule);
      return true;
    }
    if (sceneContext.lockedStage && sceneContext.lockedStage !== 'art_culture') return false;
    const node = getAllNodesForStage('art_culture', 'math').find(entry => entry.nodeId === nodeId);
    if (!node) return false;
    state.stage = 'art_culture';
    state.selectedSubject = 'math';
    catalogFocus = nodeId;
    setActiveModule('lights', { lightFilter: 'all' });
    return true;
  }

  function setLightFilter(lightFilter) {
    state.lightFilter = lightFilter || 'all';
    notify('light_filter_change');
  }

  function setThresholds() {
    state.thresholds = { ...DEFAULT_THRESHOLDS };
    return state.thresholds;
  }

  function ensureNodeRecord(nodeId) {
    if (!state.nodeStats[nodeId]) {
      state.nodeStats[nodeId] = {
        attempts: 0,
        correct: 0,
        wrong: 0,
        source: '',
        lastUpdatedAt: '',
        lastDailyAt: '',
        lastDailyAccuracy: null,
        lastExamAt: '',
        examOverride: null,
        examVeto: false,
        baselineLight: null,
        history: []
      };
    }
    return state.nodeStats[nodeId];
  }

  function applyBaselineScores({ stage = state.stage, subjectScores = {}, masteredChapterIds = [], chapterOnly = false }) {
    if (!isAllowedSceneStage(stage)) return { updatedCount: 0 };
    if (isDemoMode && !state.scenePreview) {
      exitDemoMode({ preserveStage: true });
    }
    state.stage = VALID_STAGES.has(stage) ? stage : 'art_culture';
    ensureValidSelectedSubject();
    const scores = wholeSubjectScores(subjectScores);
    if (!chapterOnly) state.subjectBaselines[state.stage] = scores;
    const masteredSet = new Set(masteredChapterIds || []);
    const now = new Date().toISOString();
    const subjects = getSubjectsForStage(state.stage);
    let updatedCount = 0;

    for (const s of subjects) {
      const scoreCfg = scores[s.key];
      const nodes = getAllNodesForStage(state.stage, s.key);
      if (!scoreCfg && !nodes.some(n => masteredSet.has(n.chapterId))) continue;
      nodes.forEach(nd => {
        const manual = masteredSet.has(nd.chapterId);
        if (!manual && (!scoreCfg || scoreCfg.current === '' || scoreCfg.current == null)) return;
        const rec = ensureNodeRecord(nd.nodeId);
        rec.baselineType = manual ? 'manual' : 'score';
        rec.baselineAt = now;
        rec.baselineLight = null;
        updatedCount += 1;
      });
    }

    generateSmartPlan({ stage: state.stage, subjectFilter: 'all', limit: 6, silent: true });
    state.plannerSubEntry = '';
    notify('baseline_applied');
    return { updatedCount };
  }

  function applyQuickQuizResult({ stage = state.stage, subjectKey, questionResults = [] }) {
    if (!isDemoMode && questionResults.some(q => q.isFallback || q.needsBankReplenish ||
        ['template_supplement','builtin_bank'].includes(q.sourceType) || /^(?:fb_|gen_|seed_|demo_|qz_)/.test(q.qId))) return;
    if (!VALID_STAGES.has(stage) || !/^[a-z]+$/.test(subjectKey || '') || !isAllowedSceneStage(stage) || !isAllowedSceneSubject(subjectKey)) return;
    state.stage = stage;
    if (sceneContext.activeScene === 'weekend_burst') state.selectedSubject = subjectKey;
    const now = new Date().toISOString();
    const graded = questionResults.filter(result => typeof result?.isCorrect === 'boolean');
    const assessment = gradeColdStartAssessment({ total: graded.length, correct: graded.filter(result => result.isCorrect).length, assessedAt: now });
    if (assessment) {
      (state.coldStartSubjectAssessments[state.stage] ||= {})[subjectKey] = assessment;
    }
    const byNode = new Map();
    for (const qr of graded) {
      const nid = qr.nodeId;
      if (!nid) continue;
      if (!byNode.has(nid)) byNode.set(nid, { total: 0, wrong: 0 });
      const b = byNode.get(nid);
      b.total += 1;
      if (!qr.isCorrect) {
        b.wrong += 1;
        upsertWrongBankItem(qr, '快速摸底测评', 'high');
      }
    }

    for (const [nid, stat] of byNode.entries()) {
      const rec = ensureNodeRecord(nid);
      const hadRed = getNodeLightInfo(nid).light === 'red';
      const priorRedSince = hadRed ? rec.redSinceAt || rec.lastUpdatedAt : '';
      if (studentBlindEnabled() && hadRed) rec.studentBlindRequired ||= now;
      rec.attempts += stat.total;
      rec.correct += (stat.total - stat.wrong);
      rec.wrong += stat.wrong;
      rec.source = 'quick_quiz';
      rec.lastUpdatedAt = now;
      rec.redSinceAt = getNodeLightInfo(nid).light === 'red' ? priorRedSince || now : '';
      rec.history.push({ at: now, type: 'quick_quiz', stage: state.stage, total: stat.total, wrong: stat.wrong });
    }

    generateSmartPlan({ stage: state.stage, subjectFilter: subjectKey || 'all', limit: 6, silent: true });
    state.plannerSubEntry = '';
    notify('quick_quiz_applied');
    return scoredColdStartAssessment(getSubjectsForStage(state.stage).find(subject => subject.key === subjectKey), assessment);
  }

  function getNodeQuestionCount(nodeId) {
    return nodeQuestionCounts[nodeId]?.totalCount || 0;
  }

  function getNodeTrainableCount(nodeId) {
    const entry = nodeQuestionCounts[nodeId];
    if (!entry) return 0;
    return entry.trainableCount ?? entry.totalCount ?? 0;
  }

  function generateSmartPlan({ stage = state.stage, subjectFilter = 'all', period = 'today', limit = 6, silent = false } = {}) {
    const nodes = getAllNodesForStage(stage, subjectFilter)
      .filter(node => !node.nodeId.startsWith('junior_math_pep_') || getNodeQuestionCount(node.nodeId) > 0);
    const latestReport = (state.examReports || []).find(r => r.stage === stage) || null;
    const reportWeakSet = new Set(latestReport?.weakNodeIds || []);

    const scored = nodes.map(nd => {
      const info = getNodeLightInfo(nd.nodeId);
      const wc = info.wrongBankCount;
      let score = 0;
      let priority = 'normal';
      let reason = '新知推进（未学灰灯）';

      if (info.light === 'red') {
        score = 100 + (info.examVeto ? 50 : 0) + (reportWeakSet.has(nd.nodeId) ? 30 : 0) + wc * 12;
        priority = 'critical';
        if (info.examVeto) reason = '大考一票否决降级红灯 · 优先重练';
        else if (reportWeakSet.has(nd.nodeId)) reason = '考评诊断失分重灾区 · 红灯攻坚';
        else reason = `红灯薄弱考点（错题 ${wc} 道）`;
      } else if (info.light === 'yellow') {
        score = 60 + wc * 6;
        priority = 'high';
        reason = '黄灯待巩固（冲刺 ≥90% 绿灯）';
      } else if (info.light === 'gray') {
        score = 20;
        priority = 'normal';
        reason = '新知识点推进（灰灯点亮）';
      } else {
        score = -10;
        priority = 'low';
        reason = '已过关绿灯';
      }

      return { node: nd, info, score, priority, reason };
    }).filter(item => !item.info.lockedGray);

    const reds = scored.filter(x => x.info.light === 'red').sort((a, b) => b.score - a.score);
    const yellows = scored.filter(x => x.info.light === 'yellow').sort((a, b) => b.score - a.score);
    const grays = scored.filter(x => x.info.light === 'gray');

    const targetLen = period === 'week' ? Math.min(12, Math.max(limit, 9)) : limit;
    const picked = [];
    const maxGray = Math.max(1, Math.floor(targetLen * 0.25));

    for (const x of reds) {
      if (picked.length >= targetLen) break;
      picked.push(x);
    }
    for (const x of yellows) {
      if (picked.length >= targetLen) break;
      picked.push(x);
    }
    let grayCount = 0;
    for (const x of grays) {
      if (picked.length >= targetLen || grayCount >= maxGray) break;
      picked.push(x);
      grayCount += 1;
    }
    for (const x of grays) {
      if (picked.length >= targetLen) break;
      if (!picked.some(p => p.node.nodeId === x.node.nodeId)) picked.push(x);
    }

    state.plannedDraft = picked.map((x, idx) => ({
      draftId: `draft_${Date.now().toString(36)}_${idx}`,
      selected: true,
      stage,
      subjectKey: x.node.subjectKey,
      subjectLabel: x.node.subjectLabel,
      nodeId: x.node.nodeId,
      nodeTitle: x.node.title,
      chapterTitle: x.node.chapterTitle,
      currentLight: x.info.light,
      priority: x.priority,
      reason: x.reason,
      period
    }));

    if (!silent) notify('plan_generated');
    return state.plannedDraft;
  }

  async function pushPlanToDaily(draftItems = state.plannedDraft) {
    const owner = state;
    const selected = (draftItems || []).filter(d => d.selected !== false);
    if (!selected.length) return [];

    const createdTasks = [];
    for (const item of selected) {
      const existing = state.dailyTasks.find(t => t.nodeId === item.nodeId && t.status === 'pending');
      if (existing) {
        createdTasks.push(existing);
        continue;
      }
      const questions = await window.MingshiV2Api.fetchNodeQuestions(
        item.stage === 'junior' ? 'junior' : 'senior',
        item.subjectKey,
        item.nodeId,
        item.nodeTitle,
        3
      );
      if (state !== owner) return [];
      if (!questions.length || !isDemoMode && !validTrainingQuestions(questions)) continue;
      const task = {
        taskId: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
        stage: item.stage || state.stage,
        subjectKey: item.subjectKey,
        subjectLabel: item.subjectLabel || getSubjectShortLabel(item.stage || state.stage, item.subjectKey),
        nodeId: item.nodeId,
        nodeTitle: item.nodeTitle,
        chapterTitle: item.chapterTitle || '',
        priority: item.priority || 'high',
        reason: item.reason || '智能规划推送',
        mode: 'handwriting',
        status: 'pending',
        createdAt: new Date().toISOString(),
        questions,
        result: null
      };
      state.dailyTasks.unshift(task);
      createdTasks.push(task);
    }

    if (createdTasks.length) state.activeModule = 'daily';
    else window.MingshiV2App?.toast?.('该考点暂无可用真题，请重试。', 'warn');
    notify('plan_pushed_to_daily');
    return createdTasks;
  }

  async function addSingleNodeToDaily(nodeId, { jumpToDaily = false } = {}) {
    const nd = findNodeById(nodeId);
    const targetStage = state.stage;
    const bridge = juniorMathBridge;
    const owner = accountId;
    if (!nd || dynamicStage(nd.stage) !== dynamicStage(targetStage) || !isAllowedSceneSubject(nd.subjectKey)
      || (bridge && !bridge.nodeIds.includes(nodeId))) return null;
    const existing = state.dailyTasks.find(t => t.nodeId === nodeId && t.status === 'pending');
    if (existing) {
      if (jumpToDaily) state.activeModule = 'daily';
      notify('single_task_exists');
      return existing;
    }
    const info = getNodeLightInfo(nodeId);
    const questions = await window.MingshiV2Api.fetchNodeQuestions(
      targetStage === 'junior' ? 'junior' : 'senior',
      nd.subjectKey,
      nd.nodeId,
      nd.title,
      3
    );
    if (accountId !== owner || state.stage !== targetStage || juniorMathBridge !== bridge) return null;
    if (!questions.length || !isDemoMode && !validTrainingQuestions(questions)) {
      window.MingshiV2App?.toast?.('该考点暂无可用真题，请重试。', 'warn');
      return null;
    }
    const task = {
      taskId: `task_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      stage: targetStage,
      subjectKey: nd.subjectKey,
      subjectLabel: getSubjectShortLabel(targetStage, nd.subjectKey),
      nodeId: nd.nodeId,
      nodeTitle: nd.title,
      chapterTitle: nd.chapterTitle,
      priority: info.light === 'red' ? 'critical' : 'high',
      reason: info.light === 'gray' ? '从考点消灯盘点亮学习' : '从考点消灯盘定向加入',
      mode: 'handwriting',
      status: 'pending',
      createdAt: new Date().toISOString(),
      questions,
      result: null
    };
    state.dailyTasks.unshift(task);
    if (jumpToDaily) state.activeModule = 'daily';
    notify('single_task_added');
    return task;
  }

  function setDailyTaskMode(taskId, mode) {
    const task = state.dailyTasks.find(t => t.taskId === taskId);
    if (!task || task.status === 'completed') return;
    task.mode = mode === 'print' ? 'print' : 'handwriting';
    notify('task_mode_changed');
  }

  function upsertWrongBankItem(qr, sourceLabel, priority = 'high') {
    const existing = state.wrongBank.find(w => w.qId === qr.qId || (w.nodeId === qr.nodeId && w.stem === qr.stem));
    const now = new Date().toISOString();
    if (existing) {
      existing.wrongCount = Number(existing.wrongCount || 1) + 1;
      existing.priority = priority === 'critical' ? 'critical' : existing.priority;
      existing.resolved = false;
      existing.source = sourceLabel;
      existing.updatedAt = now;
      if (qr.deepStudy?.kind === 'math_9dim') existing.deepStudy = qr.deepStudy;
      return;
    }
    const nd = findNodeById(qr.nodeId);
    state.wrongBank.unshift({
      id: `wb_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      qId: qr.qId || `wbq_${Date.now().toString(36)}`,
      stage: qr.stage || state.stage,
      subjectKey: qr.subjectKey || nd?.subjectKey || 'math',
      nodeId: qr.nodeId,
      nodeTitle: qr.nodeTitle || nd?.title || qr.nodeId,
      questionType: qr.questionType || '综合',
      stem: qr.stem || `【${qr.nodeTitle || qr.nodeId}】重点错题`,
      options: Array.isArray(qr.options) ? qr.options : [],
      answer: qr.answer || '略',
      analysis: qr.analysis || '请结合考点核心思路重新推导。',
      ...(qr.deepStudy?.kind === 'math_9dim' ? { deepStudy: qr.deepStudy } : {}),
      source: sourceLabel,
      priority,
      wrongCount: 1,
      resolved: false,
      addedAt: now
    });
  }

  function validTrainingQuestions(rows) {
    return Array.isArray(rows) && rows.length > 0 && new Set(rows.map(q => q?.qId)).size === rows.length &&
      rows.every(q => q?.qId && !q.isFallback && !q.needsBankReplenish &&
        !['template_supplement','builtin_bank'].includes(q.sourceType) && !/^(?:fb_|gen_|seed_|demo_)/.test(q.qId));
  }

  function mergeTrainingResults(cloud) {
    if (!cloud.trainingVersion || cloud.trainingVersion < (state.trainingVersion || 0)) return;
    state.trainingVersion = cloud.trainingVersion;
    const reports = new Map((cloud.examReports || []).map(r => [r.reportId, r]));
    const tasks = new Map((cloud.dailyTasks || []).map(t => [t.taskId, t]));
    const previousTasks = new Map(state.dailyTasks.map(t => [t.taskId, t]));
    for (const [id, task] of tasks) {
      const local = previousTasks.get(id);
      if (local?.questions?.length && task.attemptId) tasks.set(id, { ...local, ...task, questions:local.questions });
    }
    state.examReports = [...reports.values(), ...state.examReports.filter(r => !reports.has(r.reportId))]
      .sort((a,b) => eventTime(b.createdAt) - eventTime(a.createdAt));
    state.dailyTasks = [...state.dailyTasks.filter(t => !tasks.has(t.taskId)), ...tasks.values()];
    state.nodeStats = { ...state.nodeStats, ...cloud.nodeStats };
    const wrong = new Map((cloud.wrongBank || []).map(w => [w.qId, w]));
    for (const local of state.wrongBank) {
      const other = wrong.get(local.qId);
      if (!local.trainingSequence && (!other || local.qbankTracked &&
        eventTime(local.qbankLastAttempt) > eventTime(other.updatedAt || other.addedAt))) wrong.set(local.qId, local);
    }
    state.wrongBank = [...wrong.values()];
    state.trainingPending = (state.trainingPending || []).filter(p => {
      const saved = p.type === 'daily' ? tasks.get(p.attemptId) : reports.get('rep_' + p.attemptId);
      return !(saved?.revision >= p.revision);
    });
  }

  function sendAttempt(body) {
    const key = body.studentId + ':' + body.attemptId;
    if (sendingAttempts.has(key)) return sendingAttempts.get(key);
    const owner = state;
    const pending = (state.trainingPending ||= []);
    const index = pending.findIndex(p => p.attemptId === body.attemptId);
    if (index >= 0) pending[index] = body;
    else pending.push(body);
    const durable = persistState('training_pending');
    const request = (async () => {
      try {
        const data = await window.MingshiV2Api.submitTrainingResult(body);
        if (owner !== state || accountId !== data.studentId || isDemoMode) return null;
        if (!data.saved || data.attemptId !== body.attemptId || !data.trainingVersion) throw new Error('云端未确认收卷。');
        mergeTrainingResults(data);
        generateSmartPlan({ stage:state.stage, subjectFilter:'all', limit:6, silent:true });
        const record = body.type === 'daily' ? state.dailyTasks.find(t => t.taskId === body.attemptId)
          : state.examReports.find(r => r.attemptId === body.attemptId);
        if (!record?.revision) throw new Error('未收到成绩。');
        notify('training_saved');
        window.MingshiV2App?.toast?.('已同步云端', 'success');
        return body.type === 'daily' ? { ...record.result, nodeId:record.nodeId, nodeTitle:record.nodeTitle, synced:true } : record;
      } catch (error) {
        if (owner !== state) return null;
        if (error.status === 409) await hydrateSceneProfile(body.studentId);
        const tip = durable ? '本机已存' : '本机空间不足，请勿关闭页面';
        window.MingshiV2App?.toast?.(`同步失败待重试 · ${tip}。${error.message || ''}`, 'warn');
        return null;
      }
    })().finally(() => sendingAttempts.delete(key));
    sendingAttempts.set(key, request);
    return request;
  }

  function mountTrainingRetry(host, refresh) {
    if (!host || isDemoMode) return;
    const pending = (state.trainingPending || []).filter(item => item.studentId === state.studentId &&
      !sendingAttempts.has(item.studentId + ':' + item.attemptId));
    if (!pending.length) return;
    host.innerHTML = `<div class="notice-box warn" role="status">同步失败待重试 · ${pending.length} 份作答
      <button type="button" class="v2-btn v2-btn-sm">重试同步</button></div>`;
    host.querySelector('button').onclick = async event => {
      const button = event.currentTarget;
      button.disabled = true;
      for (const item of pending) {
        if (item.studentId !== state.studentId || isDemoMode) break;
        await sendAttempt(item);
      }
      button.disabled = false;
      if (host.isConnected) refresh();
    };
  }

  function saveTraining({ attemptId, revision = 1, type, stage, subjectKey, questionResults, mode, checked }) {
    const answers = questionResults.map(q => ({
      qId:q.qId, nodeId:q.nodeId || q.manualNodeId, ...(mode !== 'print' && q.picked != null
        ? { choice:q.picked } : { selfMark:q.isCorrect ? 'right' : 'wrong' })
    }));
    return sendAttempt({ studentId:state.studentId, attemptId, revision, type, stage, subjectKey, answers, mode, checked });
  }

  function submitDailyTaskResult({ taskId, mode, questionResults = [], checked = false }) {
    const task = state.dailyTasks.find(t => t.taskId === taskId);
    if (!task || task.status === 'completed' || !questionResults.length || mode === 'print' && !checked ||
      (juniorMathBridge && !juniorMathBridge.nodeIds.includes(task.nodeId))) return null;
    if (!isDemoMode && (!validTrainingQuestions(questionResults) || !validTrainingQuestions(task.questions) ||
        questionResults.length !== task.questions.length || questionResults.some((q,i) => q.qId !== task.questions[i].qId))) return null;
    if (studentBlindEnabled()) return saveTraining({ attemptId:taskId, type:'daily', stage:task.stage,
      subjectKey:task.subjectKey, questionResults, mode, checked });

    const now = new Date().toISOString();
    const prevLight = getNodeLightInfo(task.nodeId).light;
    const total = questionResults.length;
    const wrongItems = questionResults.filter(q => !q.isCorrect);
    const wrongCount = wrongItems.length;
    const correctCount = total - wrongCount;
    const taskAccuracy = 100 * correctCount / total;

    const rec = ensureNodeRecord(task.nodeId);
    if (studentBlindEnabled() && prevLight === 'red') rec.studentBlindRequired ||= now;
    rec.attempts += total;
    rec.correct += correctCount;
    rec.wrong += wrongCount;
    rec.source = mode === 'print' ? 'daily_print_matrix' : 'daily_handwriting';
    rec.lastDailyAt = now;
    rec.lastDailyAccuracy = taskAccuracy;
    rec.lastUpdatedAt = now;
    rec.history.push({ at: now, type: rec.source, total, wrong: wrongCount, accuracy: taskAccuracy });
    const nextCheckInfo = getNodeLightInfo(task.nodeId);
    if (nextCheckInfo.light === 'red') {
      rec.redSinceAt = rec.redSinceAt || now;
    } else {
      rec.redSinceAt = '';
      if (state.teacherHelpMap?.[task.nodeId]) {
        state.teacherHelpMap[task.nodeId].needTeacher = false;
      }
    }

    for (const wq of wrongItems) {
      upsertWrongBankItem(
        {
          ...wq,
          stage: task.stage,
          subjectKey: task.subjectKey,
          nodeId: task.nodeId,
          nodeTitle: task.nodeTitle
        },
        mode === 'print' ? '每日任务(打印回填)' : '每日任务(手写练习)',
        'high'
      );
    }

    for (const rq of questionResults.filter(q => q.isCorrect)) {
      const wb = state.wrongBank.find(w => w.qId === rq.qId && !w.resolved);
      if (wb) wb.resolved = true;
    }

    task.status = 'completed';
    task.mode = mode;
    task.completedAt = now;
    task.result = {
      total,
      correctCount,
      wrongCount,
      accuracy: taskAccuracy,
      wrongQIds: wrongItems.map(w => w.qId)
    };

    const nextLight = getNodeLightInfo(task.nodeId).light;
    notify('daily_task_submitted');
    return {
      nodeId: task.nodeId,
      nodeTitle: task.nodeTitle,
      prevLight,
      nextLight,
      accuracy: taskAccuracy,
      wrongCount
    };
  }

  function submitExamDiagnosis({ type = 'targeted', title = '阶段实战诊断报告', stage = state.stage, subjectKey = 'math',
    questionResults = [], attemptId = crypto.randomUUID(), revision = 1, mode = 'handwriting', checked = false }) {
    if (!questionResults.length || mode === 'print' && !checked || !isDemoMode && !validTrainingQuestions(questionResults)) return null;
    const prior = state.examReports.find(r => r.attemptId === attemptId);
    if (prior && revision <= (prior.revision || 1)) return prior;
    if (studentBlindEnabled() && ['targeted','weekend_burst','daily_review'].includes(type)) {
      return saveTraining({ attemptId, revision, type, stage, subjectKey, questionResults, mode, checked });
    }
    if (prior) return prior;
    const now = new Date().toISOString();

    const byNode = new Map();
    for (const qr of questionResults) {
      const nid = qr.nodeId || `senior_${subjectKey}_c1_i1`;
      if (!byNode.has(nid)) {
        const nd = findNodeById(nid);
        byNode.set(nid, {
          nodeId: nid,
          nodeTitle: qr.nodeTitle || nd?.title || nid,
          total: 0,
          wrong: 0,
          items: []
        });
      }
      const bucket = byNode.get(nid);
      bucket.total += 1;
      if (!qr.isCorrect) {
        bucket.wrong += 1;
        upsertWrongBankItem(
          { ...qr, stage, subjectKey, nodeId: nid, nodeTitle: bucket.nodeTitle },
          type === 'daily_review' ? '错题复盘' : type === 'school_paper' ? '校内试卷诊断' : '阶段靶向检测',
          'critical'
        );
      } else {
        const wb = state.wrongBank.find(w => w.qId === qr.qId && !w.resolved);
        if (wb) wb.resolved = true;
      }
      bucket.items.push(qr);
    }

    const nodeChanges = [];
    const weakNodeIds = [];
    let vetoDowngradedCount = 0;
    let directGreenCount = 0;

    for (const [nid, b] of byNode.entries()) {
      const before = getNodeLightInfo(nid);
      const rec = ensureNodeRecord(nid);
      const priorRedSince = before.light === 'red' ? rec.redSinceAt || rec.lastUpdatedAt : '';
      if (studentBlindEnabled() && before.light === 'red') rec.studentBlindRequired ||= now;
      rec.attempts += b.total;
      rec.correct += (b.total - b.wrong);
      rec.wrong += b.wrong;
      if (type === 'daily_review') rec.lastReviewAt = now;
      else {
        rec.lastExamAt = now;
        rec.examOverride = null;
        rec.examVeto = false;
      }
      rec.lastUpdatedAt = now;
      if (b.wrong) weakNodeIds.push(nid);
      let ruleTag = b.wrong ? '错题待订正' : '本次全部答对';

      rec.history.push({ at: now, type: type === 'daily_review' ? 'review_handwriting' : `exam_${type}`, total: b.total, wrong: b.wrong });
      const after = getNodeLightInfo(nid);
      if (before.light === 'green' && after.light === 'red') vetoDowngradedCount++;
      if (before.light === 'gray' && after.light === 'green') directGreenCount++;
      rec.redSinceAt = after.light === 'red' ? priorRedSince || now : '';
      const examAcc = 100 * (b.total - b.wrong) / b.total;
      nodeChanges.push({
        nodeId: nid,
        nodeTitle: b.nodeTitle,
        total: b.total,
        wrong: b.wrong,
        examAccuracy: examAcc,
        beforeLight: before.light,
        afterLight: after.light,
        ruleTag
      });
    }

    const totalQ = questionResults.length;
    const wrongQ = questionResults.filter(q => !q.isCorrect).length;
    const scoreRate = 100 * (totalQ - wrongQ) / totalQ;

    const suggestions = [];
    if (vetoDowngradedCount > 0) {
      suggestions.push(`发现 ${vetoDowngradedCount} 个原本绿灯的考点在实战考试中失分，触发“大考一票否决”变红灯，可在【② 摸底定级与灯盘】查看。`);
    }
    if (weakNodeIds.length > 0) {
      suggestions.push(`本次失分集中在 ${nodeChanges.filter(n => n.wrong > 0).map(n => `「${n.nodeTitle}」`).slice(0, 3).join('、')}，可在【③ 今日任务与讲义】完成变式训练。`);
    }
    if (directGreenCount > 0) {
      suggestions.push(`有 ${directGreenCount} 个未做日常刷题的考点在试卷中直接全对，已直接点亮绿灯，无需重复刷基础题。`);
    }
    if (!suggestions.length) {
      suggestions.push('本次检测覆盖考点全部过关，可到【② 摸底定级与灯盘】查看未学章节。');
    }

    const report = {
      reportId: `rep_${attemptId}`, attemptId, revision,
      type,
      title,
      stage,
      subjectKey,
      subjectLabel: getSubjectShortLabel(stage, subjectKey),
      createdAt: now,
      totalQuestions: totalQ,
      wrongQuestions: wrongQ,
      scoreRate,
      testedNodeCount: nodeChanges.length,
      vetoDowngradedCount,
      directGreenCount,
      weakNodeIds,
      nodeChanges: nodeChanges.sort((a, b) => b.wrong - a.wrong),
      suggestions
    };

    state.examReports.unshift(report);
    generateSmartPlan({ stage, subjectFilter: 'all', limit: 6, silent: true });
    notify('exam_diagnosis_submitted');
    return report;
  }

  function clearDailyCompleted() {
    state.dailyTasks = state.dailyTasks.filter(t => t.status !== 'completed');
    notify('daily_cleared');
  }

  function resetAllData() {
    isDemoMode = false;
    state = createInitialState({ stage: state.stage, initializedReal: true });
    notify('reset_all');
  }

  /**
   * 一键套用【艺考生 350分 ➔ 520分】规划方案：
   * 清空任何演示状态，写入 350 分六科基线点亮模块一首批红/黄/绿灯，并自动推送今日首批靶向任务到模块三
   */
  async function applyArt350To520BlueprintAndStart() {
    const preset = window.MingshiV2Data?.ART_350_TO_520_BLUEPRINT?.presetScores || {
      cn: { current: 85, target: 108, max: 150 },
      math: { current: 45, target: 88, max: 150 },
      en: { current: 55, target: 92, max: 150 },
      hist: { current: 56, target: 78, max: 100 },
      geo: { current: 54, target: 77, max: 100 },
      politics: { current: 55, target: 77, max: 100 }
    };
    if (isDemoMode) {
      exitDemoMode({ preserveStage: false, restoreReal: false });
    }
    const baseRes = applyBaselineScores({
      stage: 'art_culture',
      subjectScores: preset,
      masteredChapterIds: []
    });
    const draft = generateSmartPlan({
      stage: 'art_culture',
      subjectFilter: 'all',
      period: 'today',
      limit: 6,
      silent: true
    });
    const pushed = await pushPlanToDaily(draft);
    return { updatedCount: baseRes.updatedCount, pushedCount: pushed.length };
  }

  // 初始化时生成一次默认智能任务草案
  if (isDemoMode) {
    generateSmartPlan({ stage: 'art_culture', limit: 6, silent: true });
  }

  window.MingshiV2Store = {
    getState: () => state,
    toWholeScore,
    isDemoMode: () => isDemoMode,
    exitDemoMode,
    enterDemoMode,
    getCatalog: () => catalog,
    getStageCatalog,
    getSubjectsForStage,
    getAllNodesForStage,
    findNodeById,
    getSubjectShortLabel,
    getNodeQuestionCount,
    getNodeTrainableCount,
    isNodeLockedGray,
    getNodeLightInfo,
    getWrongCountForNode,
    getStageOverviewStats,
    getArtScoreProgress,
    getStuckRedAlerts,
    captureSessionBaselineIfEmpty,
    subscribe,
    notify,
    setCatalogData,
    applySceneContext,
    setActiveModule,
    openQbankLights,
    syncQbankProgress,
    syncDynamicPlans,
    getDynamicPlanSummaries,
    getDynamicDeliveryStats,
    setStage,
    setSelectedSubject,
    openJuniorMathBridge,
    returnFromJuniorMathBridge,
    getJuniorRelatedNodes,
    openArtMathBridge,
    getJuniorMathBridge: () => juniorMathBridge,
    getCatalogFocus: () => catalogFocus,
    clearCatalogFocus: () => { catalogFocus = ''; },
    durableLearningState,
    setLightFilter,
    setThresholds,
    setTargetScoreTier,
    saveGoalPlanning,
    setStudyMode,
    markRuminationUnlocked,
    isRuminationRequiredNow,
    markNodeNeedTeacher,
    syncMyHelpRequests,
    syncTeacherClassroomLights,
    syncStudentBlindLights,
    getExamEmergencyDate,
    isExamEmergencyMode,
    setExamEmergencyMode,
    applyAcceptanceOutcomes,
    setMemberInfo,
    addBattleReport,
    recordExternalMockScore,
    todayShanghaiIso,
    applyBaselineScores,
    applyQuickQuizResult,
    getColdStartSubjectScores,
    applyArt350To520BlueprintAndStart,
    generateSmartPlan,
    pushPlanToDaily,
    addSingleNodeToDaily,
    setDailyTaskMode,
    submitDailyTaskResult,
    submitExamDiagnosis,
    validTrainingQuestions,
    mountTrainingRetry,
    clearDailyCompleted,
    resetAllData
  };
})();
