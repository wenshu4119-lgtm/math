// 考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk)
// 艺考生文化课百日冲刺智能闭环系统 · 完整前端交互（封闭集训排课、三步二次消灯、双轨背诵与划词、阶段模考诊断、多页A4计划书导出）

(() => {
  'use strict';

  const GUEST_ID_KEY = 'mxu_art_guest_id';
  const ACTIVE_PROFILE_KEY = 'mxu_art_active_profile_id';
  const SESSION_CODE_KEY = 'mxu_session_access_code';
  const WORKSPACE_STATE_KEY = 'mxu_workspace_state_v1';

  const SUBJECT_LABELS = {
    cn: '语文',
    math: '数学',
    en: '英语',
    politics: '政治',
    hist: '历史',
    geo: '地理',
    phys: '物理',
    chem: '化学',
    bio: '生物'
  };

  const SUBJECT_MAX_SCORES = {
    cn: 150, math: 150, en: 150, politics: 100, hist: 100, geo: 100, phys: 100, chem: 100, bio: 100
  };

  const COMBO_DEFAULTS = {
    '政史地': ['cn', 'math', 'en', 'politics', 'hist', 'geo'],
    '物化生': ['cn', 'math', 'en', 'phys', 'chem', 'bio'],
    '史地生': ['cn', 'math', 'en', 'hist', 'geo', 'bio'],
    '史政生': ['cn', 'math', 'en', 'hist', 'politics', 'bio'],
    '物化地': ['cn', 'math', 'en', 'phys', 'chem', 'geo'],
    '物化政': ['cn', 'math', 'en', 'phys', 'chem', 'politics']
  };

  const FALLBACK_PROMO = {
    headline: '拒绝“大锅饭”低效陪跑！考点消灯「三步双清 · 靶向过关」艺考文化课冲刺体系',
    lead: '艺考生文化课冲刺，怕的不是基础薄，而是“盲目刷题没重点、听懂就忘不落地、问题越积越多”。本系统将名师 1 对 1 精准破坎与每日高饱和智能训练深度融合，打造“看得到进度、测得出分数、卡点必清零”的四维闭环管理：',
    points: [
      { title: '1. 精算学时，全天候高饱和“填满式”规划', body: '严格执行 08:30 – 21:30 全脱产坐班制（科学预留午休 1.5 小时、晚休 1 小时，每周一固定休整调频）。系统根据学员摸底分数与目标总分，精准测算达标所需的硬性题量与必背总量，并结合预设的 1 对 1 面授总课次（灵活定制，单日≤3 节且绝不排同科防疲劳），自动将剩余全部自习时段精准填满——面授课少则自主攻关任务加密，面授课多则讲练深度结合，确保每天 10.5 小时净学习时间零浪费。' },
      { title: '2. 每日“双清任务单”，线下手写 + 线上秒级诊断', body: '每日生成专属 A4 纸质《双清过关任务单》（清刷题卡点 + 清逐项背诵），杜绝纯看屏幕走神。线下批改后一键录入结果，系统实时生成《每日过关报表》，真正做到“今日事今日毕，不留知识盲区过夜”。' },
      { title: '3. 独创“三步闭环 · 红灯二次靶向消灯”机制', body: '第一步（按网推进）：学生按系统精准配比的任务自主推进，自动暴露真实知识卡点；第二步（面授破坎）：老师在面授前直接调取系统抓取的昨日卡壳记录，只讲不会的，一针见血破除瓶颈；第三步（二次靶向消灯）：凡是触发“红灯预警”的薄弱项，经老师面授讲解后，系统自动派发同考点变式巩固题与必背条目进行二次靶向强化，唯有再次过关方可“消灯”，确保每一个知识点学扎实、真掌握。' },
      { title: '4. 阶段全真模考，动态追踪高考预期分数', body: '每 10 个有效学习日留白 1 天进行“进度匹配全真模考”（只考已学考点），考后自动出具《阶段诊断与高考分数预测报告》，让家长每两周就能清晰看到孩子完成了多少、还剩多少、按当前节奏高考能考多少分。' }
    ]
  };

  const artState = {
    presets: null,
    profile: null,
    tasks: [],
    recentProfiles: [],
    activeTab: 'schedule',
    activeTask: null,
    activeQuestions: [],
    wrongSet: new Set(),
    showAnswers: false,
    calFilter: 'all',
    studyMode: 'full_time',
    returnTo: 'auth',
    recitationData: null,
    prepData: null,
    reclearWrongMap: new Map(), // taskId -> Set(qId)
    mocksList: [],
    activeMock: null,
    mockWrongSet: new Set(),
    pendingSelection: null,
    catalogCache: {},
    draftMastery: { chapters: {}, nodes: {} },
    catalogProgress: null,
    lessonInventory: null,
    masteryModalMode: 'builder',
    masteryActiveSubj: 'math',
    masteryExpandedChaps: new Set(),
    adjustDeltas: {},
    packetDraft: null,
    packetTab: 'practice',
    packetSearchTarget: null,
    packetSearchResults: [],
    packetShowAddCustomQ: false,
    packetShowAddCustomR: false,
    dayEditDraftLessons: [],
    viewedStudySet: new Set(),
    packetSlotFilter: null,
    deepStudyQuestion: null,
    deepStudyNodeData: null,
    packetRecitMode: 'full',
    tabRecitMode: 'full',
    packetRecitEditingIds: new Set(),
    packetCustomRDefaultSubj: 'en',
    handwritingResults: {},
    handwritingStrokes: {},
    sessionVerifiedRecitItems: {},
    lightSummary: null,
    lightSummaryProfileId: '',
    expandedLightSubj: '',
    lightRows: [],
    homeProgress: null,
    homeRecentProfiles: [],
    homeCockpitMode: 'default',
    homeMatrixExpanded: true,
    lastHomeClearedCount: null,
    lastHomeClearedProfileKey: '',
    homePulseDelta: 0,
    homePulseTimer: null,
    yesterdayHub: null,
    wrongBookData: null,
    wbSubjFilter: 'all',
    wbStatusFilter: 'all',
    lightPage: 1,
    lightPageSize: 15,
    lightTotalPages: 1,
    lightTotalFiltered: 0,
    lightFilter: 'pending',
    lightSearch: '',
    lightTableInitialized: false,
    selectedLightNodeIds: new Set(),
    lessonNodeTags: {},
    targetedHandout: null,
    handoutEdition: 'student',
    handoutVerifyState: {},
    lightSearchTimer: null,
    lightCatModalOpen: false,
    lightCatFilter: 'red',
    lightCatSubject: '',
    lightCatRows: [],
    lightCatPage: 1,
    lightCatPageSize: 40,
    lightCatTotalPages: 1,
    lightCatTotalFiltered: 0,
    lightCatSearch: '',
    lightCatSearchTimer: null,
    lightCatLoading: false,
    builderDirty: false,
    subjectBaselines: {},
    subjectBaselinesOpen: false,
    subjectBaselinesCustomized: false,
    customSubjectTargets: null,
    customLessonsBySubject: null,
    strategyExpandedSubjects: new Set(),
    liveStrategyTable: null,
    strategyPreviewTimer: null,
    questionGraphCache: null,
    subjectTargets: {},
    studentQuestionStarts: {},
    studentQuestionTargetOverrides: {},
    qDiagModalOpen: false,
    qDiagActiveSubj: 'cn',
    activeHomePage: '',
    page1Tab: 'questions',
    page1YesterdaySubj: 'all',
    page2Tab: 'strategy',
    scheduleWeekPage: 1,
    page3Tab: 'today',
    motherBank: {
      mode: 'overview',
      subjectKey: 'math',
      chapterId: 'all',
      difficulty: 'all',
      qtype: 'all',
      keyword: '',
      page: 1,
      pageSize: 10,
      total: 0,
      totalPages: 1,
      items: [],
      chapters: [],
      previewOnly: false,
      expandAll: false,
      loading: false
    }
  };

  const $ = id => document.getElementById(id);

  function getOrCreateGuestId() {
    let gid = '';
    try { gid = localStorage.getItem(GUEST_ID_KEY) || ''; } catch (_) {}
    if (!gid) {
      gid = 'art_guest_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
      try { localStorage.setItem(GUEST_ID_KEY, gid); } catch (_) {}
    }
    return gid;
  }

  function getSessionAccessCode() {
    try { return sessionStorage.getItem(SESSION_CODE_KEY) || ''; } catch (_) { return ''; }
  }

  const GUEST_EXPORT_LOCK_MSG = '访客体验模式暂不支持导出，请联系百步亭现代城一区商铺 授课老师 18986280310 解锁完整学员权限';

  function isGuestSession() {
    return !String(getSessionAccessCode() || '').trim();
  }

  function blockIfGuestExport(customMsg = '') {
    if (!isGuestSession()) return false;
    if (window.MingshiDownloads?.showGuestLockModal) {
      window.MingshiDownloads.showGuestLockModal(customMsg || GUEST_EXPORT_LOCK_MSG);
      return true;
    }
    if (typeof window.alert === 'function') {
      window.alert(customMsg || GUEST_EXPORT_LOCK_MSG);
    }
    return true;
  }

  function getWorkspaceMemberInfo() {
    try {
      const parsed = JSON.parse(localStorage.getItem(WORKSPACE_STATE_KEY) || '{}');
      return {
        studentId: parsed?.studentId || '',
        displayName: parsed?.profile?.studentName || '',
        baselineScore: parsed?.profile?.baselineScore ?? null,
        targetScore: parsed?.profile?.requiredCultureTarget || parsed?.profile?.targetCutoffScore || null
      };
    } catch (_) {
      return { studentId: '', displayName: '', baselineScore: null, targetScore: null };
    }
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function showToast(msg, durationMs = 2800) {
    const el = $('enToastNotice');
    if (!el) return;
    el.textContent = msg;
    el.classList.remove('hidden');
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add('hidden'), durationMs);
  }

  function todayShanghaiIso() {
    return new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
  }

  function addDaysIso(isoStr, deltaDays) {
    const m = String(isoStr || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const baseTs = m ? Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : Date.now() + 8 * 3600 * 1000;
    return new Date(baseTs + Math.trunc(Number(deltaDays || 0)) * 86400000).toISOString().slice(0, 10);
  }

  function diffDaysIso(s, e) {
    const sm = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    const em = String(e || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!sm || !em) return 0;
    return Math.round((Date.UTC(+em[1], +em[2] - 1, +em[3]) - Date.UTC(+sm[1], +sm[2] - 1, +sm[3])) / 86400000);
  }

  function classifyTierClient(score) {
    const n = Number(score || 0);
    if (n >= 425) return { tier: '450', suggested: 36, label: '450分档 · 高频中档+压轴拉分', desc: '难度配比：30% 基础 + 55% 中档 + 15% 拔高突破', mix: { '基础': 0.30, '中等': 0.55, '压轴': 0.15 } };
    if (n >= 375) return { tier: '400', suggested: 48, label: '400分档 · 中档提速+专题攻坚', desc: '难度配比：45% 基础 + 50% 中档 + 5% 拔高选填', mix: { '基础': 0.45, '中等': 0.50, '压轴': 0.05 } };
    if (n >= 325) return { tier: '350', suggested: 60, label: '350分档 · 基础稳固+中档突破', desc: '难度配比：65% 基础送分 + 35% 中档规范解题', mix: { '基础': 0.65, '中等': 0.35, '压轴': 0 } };
    return { tier: '300', suggested: 80, label: '300分档 · 基础送分筑基', desc: '难度配比：85% 基础送分题 + 15% 中档题，先稳基础盘', mix: { '基础': 0.85, '中等': 0.15, '压轴': 0 } };
  }

  function computeDynamicDifficultyMixClient(baselineScore, targetScore = null) {
    const tierCfg = classifyTierClient(baselineScore);
    const baseMix = tierCfg.mix || { '基础': 0.85, '中等': 0.15, '压轴': 0 };
    if (targetScore === null || targetScore === undefined || targetScore === '') return { ...baseMix };
    const anchors = { '300': 400, '350': 430, '400': 460, '450': 520 };
    const anchor = anchors[tierCfg.tier] || 400;
    const safeTarget = Number(targetScore);
    if (!Number.isFinite(safeTarget) || safeTarget <= anchor) return { ...baseMix };
    const extra = safeTarget - anchor;
    const shiftHard = safeTarget >= 460
      ? Math.min(0.15, Math.round(((safeTarget - 440) / 120) * 0.10 * 20) / 20)
      : 0;
    const shiftMid = Math.min(0.25, Math.round((extra / 100) * 0.15 * 20) / 20);
    const hard = Math.min(0.30, Number(((baseMix['压轴'] || 0) + shiftHard).toFixed(2)));
    const basic = Math.max(0.25, Number(((baseMix['基础'] || 0) - shiftMid - shiftHard).toFixed(2)));
    const mid = Number(Math.max(0, 1 - basic - hard).toFixed(2));
    return { '基础': basic, '中等': mid, '压轴': hard };
  }

  function formatDifficultyMixText(mix = {}) {
    const basic = Math.round((mix['基础'] || 0) * 100);
    const mid = Math.round((mix['中等'] || 0) * 100);
    const hard = Math.round((mix['压轴'] || 0) * 100);
    return `基础 ${basic}% / 中档 ${mid}%${hard > 0 ? ` / 拔高 ${hard}%` : ''}`;
  }

  function computeProjectedScoreRangeClient({
    baselineTotalScore = 320,
    currentTargetScore = 400,
    progressPct = 0,
    avgAccuracy = null,
    studyMode = 'full_time',
    effectiveStudyDays = 0,
    offlineLessonTotal = 0
  } = {}) {
    const base = Number(baselineTotalScore || 320);
    const target = Math.max(base, Number(currentTargetScore || 400));
    const gap = target - base;
    const isPart = studyMode === 'part_time';
    const safeDays = Number(effectiveStudyDays || 0) > 0 ? Math.trunc(Number(effectiveStudyDays)) : (isPart ? 32 : 142);
    const safeLessons = isPart ? 0 : Math.max(0, Math.min(450, Math.trunc(Number(offlineLessonTotal || 0))));

    const accFactor = avgAccuracy === null || avgAccuracy === undefined
      ? 0.65
      : Math.max(0.2, Math.min(1.05, (Number(avgAccuracy) - 0.35) / 0.55));
    const progressFactor = Math.max(0.2, Math.min(1, Number(progressPct || 0) / 100));
    const neededForTarget = Math.max(40, Math.min(240, Math.round(gap * 1.1)));

    function evalRangeForLessons(lessonsCount) {
      const sLessons = isPart ? 0 : Math.max(0, Math.min(450, Math.trunc(Number(lessonsCount || 0))));
      const maxGain = isPart
        ? Math.round(safeDays * 1.6)
        : Math.round(safeDays * 1.15 + Math.min(240, sLessons) * 0.45);
      const effGap = Math.min(gap, maxGain);

      let lessonBoost = 0.92;
      if (!isPart) {
        if (sLessons >= neededForTarget) {
          lessonBoost = 1.20;
        } else if (neededForTarget <= 60) {
          lessonBoost = 0.90 + 0.30 * (sLessons / Math.max(1, neededForTarget));
        } else if (sLessons <= 60) {
          lessonBoost = 0.90 + 0.06 * (sLessons / 60);
        } else {
          lessonBoost = 0.96 + 0.24 * Math.min(1, (sLessons - 60) / Math.max(1, neededForTarget - 60));
        }
      }

      let low = Math.round(base);
      let high = Math.round(base);
      if (effGap > 0) {
        const rawLow = Math.round(base + effGap * (0.56 + 0.30 * progressFactor) * (0.76 + 0.24 * accFactor) * lessonBoost);
        const rawHigh = Math.round(base + effGap * (0.86 + 0.14 * progressFactor) * (0.84 + 0.16 * accFactor) * lessonBoost);
        const highCap = maxGain < gap ? Math.round(base + maxGain) : Math.round(target + 8);
        low = Math.max(Math.round(base), Math.min(highCap, Math.round(target), rawLow));
        high = Math.min(highCap, Math.max(low + Math.min(15, Math.max(5, Math.round(effGap * 0.25))), rawHigh));
      }
      return { low, high, maxGain };
    }

    const current = evalRangeForLessons(safeLessons);
    const targetRounded = Math.round(target);
    const capacityShortfall = Math.max(0, Math.round(gap - current.maxGain));
    let capacityWarning = '';
    if (capacityShortfall > 0 && current.high < targetRounded) {
      if (isPart) {
        capacityWarning = `走读课时不足，建议切换全脱产或增加面授课次以冲刺 ${targetRounded} 分`;
      } else {
        capacityWarning = `当前周期/面授课次偏紧，建议增加 1 对 1 课次或延长备考天数以冲刺 ${targetRounded} 分`;
      }
    }

    const scoreGapToTarget = Math.max(0, targetRounded - current.high);
    const isTargetCovered = current.high >= targetRounded;
    let recommendedLessons = safeLessons;
    if (!isPart && !isTargetCovered) {
      const maxFeasibleLessons = Math.min(450, Math.max(safeLessons, safeDays * 2));
      const startCand = Math.max(safeLessons + 5, Math.ceil((safeLessons + 1) / 5) * 5);
      let found = null;
      for (let cand = startCand; cand <= maxFeasibleLessons; cand += 5) {
        if (evalRangeForLessons(cand).high >= targetRounded) {
          found = cand;
          break;
        }
      }
      if (found === null && evalRangeForLessons(maxFeasibleLessons).high >= targetRounded) {
        found = maxFeasibleLessons;
      }
      recommendedLessons = found !== null ? found : maxFeasibleLessons;
    }

    let targetGuidance = '';
    if (isPart && !isTargetCovered) {
      targetGuidance = `走读课时不足，建议切换全脱产或增加面授课次以冲刺 ${targetRounded} 分`;
    } else if (!isPart && !isTargetCovered) {
      targetGuidance = `当前 ${safeLessons} 节课次预计达 ${current.low}~${current.high} 分，距 ${targetRounded} 分目标还差约 ${scoreGapToTarget} 分，建议增配至 ${recommendedLessons} 节 1 对 1`;
    } else {
      targetGuidance = `当前排期与课次配置已覆盖 ${targetRounded} 分冲刺目标`;
    }

    return {
      projectedLow: current.low,
      projectedHigh: current.high,
      maxAchievableGain: current.maxGain,
      capacityShortfall,
      capacityWarning,
      scoreGapToTarget,
      recommendedLessons,
      isTargetCovered,
      targetGuidance
    };
  }

  function estimateLightPreviewFromInputs({
    baselineTotalScore = 320,
    targetTotalScore = 400,
    totalNodes = 2467,
    studyMode = 'full_time',
    selectedSubjectCount = 6
  } = {}) {
    const base = Math.max(0, Math.min(750, Number(baselineTotalScore || 320)));
    const target = Math.max(base, Math.min(750, Number(targetTotalScore || 400)));
    const gap = target - base;
    const rawTotal = Math.max(1, Math.trunc(Number(totalNodes || 2467)));
    const total = (studyMode === 'part_time' && selectedSubjectCount > 0 && selectedSubjectCount < 6)
      ? Math.max(1, Math.round(rawTotal * (selectedSubjectCount / 6)))
      : rawTotal;
    const greenRatio = Math.max(0.06, Math.min(0.45, 0.06 + Math.max(0, base - 260) / 700));
    const baseGrayRatio = target < 430 ? 0.14 : (target < 480 ? 0.08 : (target < 520 ? 0.04 : 0.015));
    const grayRatio = Math.min(0.30, baseGrayRatio + (studyMode === 'part_time' ? 0.06 : 0));
    const green = Math.round(total * greenRatio);
    const gray = Math.round(total * grayRatio);
    const remaining = Math.max(0, total - green - gray);
    const redShare = Math.max(0.18, Math.min(0.48, 0.18 + (gap / 240) * 0.28));
    const red = Math.round(remaining * redShare);
    const yellow = Math.max(0, total - green - gray - red);
    return {
      total,
      green,
      yellow,
      red,
      gray,
      activeToConquer: red + yellow
    };
  }

  const GAOKAO_QUESTION_GRAPH_CLIENT = {
    cn: [
      { qKey: 'cn_q1_3', questionNo: '现代文阅读Ⅰ（1-3题单选）', fullScore: 9, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '信息筛选与比对（偷换概念/无中生有/因果倒置） / 论点论据论证分析', catalogChapterIds: ['senior_cn_c14'] },
      { qKey: 'cn_q4_5', questionNo: '现代文阅读Ⅰ（4-5题主观简答）', fullScore: 10, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（4题行文思路/概念概括）', fullScore: 4, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（5题文本观点迁移探究）', fullScore: 6, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '信息类文本分层概括技巧 / 观点迁移与材料互证踩分要点', catalogChapterIds: ['senior_cn_c14'] },
      { qKey: 'cn_q6_7', questionNo: '现代文阅读Ⅱ（6-7题文学单选）', fullScore: 6, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '小说/散文情节内容正误辨析 / 人物心理与艺术特色判定', catalogChapterIds: ['senior_cn_c15'] },
      { qKey: 'cn_q8_9', questionNo: '现代文阅读Ⅱ（8-9题主观鉴赏）', fullScore: 10, step: 1, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（8题人物形象/句段作用）', fullScore: 4, step: 1, difficultyTier: '中档必争' }, { subKey: 'q2', label: '第(2)问（9题深层意蕴与审美探究）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '小说环境描写与人物塑造作用 / 散文主旨意蕴多维探究', catalogChapterIds: ['senior_cn_c15'] },
      { qKey: 'cn_q10_12', questionNo: '文言文客观题（10断句/11常识/12概括）', fullScore: 9, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '高频文言断句标志词 / 古代称谓官职科举文化常识 / 原文细节错位辨析', catalogChapterIds: ['senior_cn_c10', 'senior_cn_c11'] },
      { qKey: 'cn_q13_14', questionNo: '文言文主观题（13翻译/14简答）', fullScore: 11, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（13题两句直译关键字踩分）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（14题事件原因/人物评价简答）', fullScore: 3, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '140个高频文言实词与20个虚词情境直译 / 特殊句式踩分点', catalogChapterIds: ['senior_cn_c10'] },
      { qKey: 'cn_q15_16', questionNo: '古代诗歌鉴赏（15选择+16主观）', fullScore: 9, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（15题理解选择）', fullScore: 3, step: 3, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（16题手法情感简答）', fullScore: 6, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '古诗词常见意象典故 / 借景抒情用典炼字表达技巧答题模板', catalogChapterIds: ['senior_cn_c12', 'senior_cn_c18'] },
      { qKey: 'cn_q17', questionNo: '名篇名句默写（17题情境填空）', fullScore: 6, step: 1, difficultyTier: '基础送分', gaokaoKnowledgeTags: '高中必背60篇古诗文情境理解性默写（通假字/生僻字零失误）', catalogChapterIds: ['senior_cn_c13'] },
      { qKey: 'cn_q18_22', questionNo: '语言文字运用（18-22题综合）', fullScore: 20, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（成语辨析/标点符号/词义语境）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（六大病句修改+逻辑补写句子）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q3', label: '第(3)问（修辞效果与句式表达赏析）', fullScore: 4, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '高频易错成语 / 病句六大类型修改 / 语段逻辑补写 / 修辞表达效果', catalogChapterIds: ['senior_cn_c1', 'senior_cn_c2', 'senior_cn_c3', 'senior_cn_c6', 'senior_cn_c7'] },
      { qKey: 'cn_q23', questionNo: '写作（23题议论文/任务驱动作文）', fullScore: 60, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（审题准确+二类文结构保底分）', fullScore: 45, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（思辨深度+素材亮点冲一类）', fullScore: 15, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '二元/三元思辨审题立意 / 五段三分式议论文模板 / 时代人物素材', catalogChapterIds: ['senior_cn_c16'] }
    ],
    math: [
      { qKey: 'math_q1', questionNo: '单选第1题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '集合的交并补运算与不等式解集 / 复数概念及四则运算', catalogChapterIds: ['senior_math_c1', 'senior_math_c39'] },
      { qKey: 'math_q2', questionNo: '单选第2题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '复数模长与共轭复数 / 充分必要条件与量词命题真假', catalogChapterIds: ['senior_math_c39', 'senior_math_c2'] },
      { qKey: 'math_q3', questionNo: '单选第3题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '平面向量线性与坐标运算 / 数量积与向量夹角垂直条件', catalogChapterIds: ['senior_math_c35', 'senior_math_c36'] },
      { qKey: 'math_q4', questionNo: '单选第4题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '三角恒等变换（诱导公式/二倍角/辅助角） / 已知值求角', catalogChapterIds: ['senior_math_c28', 'senior_math_c29'] },
      { qKey: 'math_q5', questionNo: '单选第5题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '简单几何体表面积与体积 / 等差等比数列基本量或古典概型', catalogChapterIds: ['senior_math_c46', 'senior_math_c41', 'senior_math_c89'] },
      { qKey: 'math_q6', questionNo: '单选第6题', fullScore: 5, step: 5, difficultyTier: '中档必争', gaokaoKnowledgeTags: '函数奇偶单调性与图像识别 / 分段函数与指对数基本运算', catalogChapterIds: ['senior_math_c7', 'senior_math_c9', 'senior_math_c10', 'senior_math_c11'] },
      { qKey: 'math_q7', questionNo: '单选第7题', fullScore: 5, step: 5, difficultyTier: '中档必争', gaokaoKnowledgeTags: '直线与圆相切弦长 / 椭圆双曲线抛物线定义与基本几何性质', catalogChapterIds: ['senior_math_c59', 'senior_math_c60', 'senior_math_c64', 'senior_math_c65', 'senior_math_c66'] },
      { qKey: 'math_q8', questionNo: '单选第8题', fullScore: 5, step: 5, difficultyTier: '压轴拔高', gaokaoKnowledgeTags: '幂指对比较大小构造函数 / 抽象函数对称周期与零点压轴选择', catalogChapterIds: ['senior_math_c12', 'senior_math_c17', 'senior_math_c18'] },
      { qKey: 'math_q9', questionNo: '多选第9题', fullScore: 6, step: 2, difficultyTier: '基础送分', gaokaoKnowledgeTags: '统计图表（均值方差百分位数） / 正态分布 / 线面位置关系基础判断', catalogChapterIds: ['senior_math_c83', 'senior_math_c92', 'senior_math_c47'] },
      { qKey: 'math_q10', questionNo: '多选第10题', fullScore: 6, step: 2, difficultyTier: '中档必争', gaokaoKnowledgeTags: '三角函数图像平移与ω最值 / 三次函数极值零点 / 抛物线焦点弦性质', catalogChapterIds: ['senior_math_c30', 'senior_math_c31', 'senior_math_c20', 'senior_math_c66'] },
      { qKey: 'math_q11', questionNo: '多选第11题', fullScore: 6, step: 2, difficultyTier: '压轴拔高', gaokaoKnowledgeTags: '外接球内切球 / 立体几何动态截面轨迹 / 圆锥曲线离心率多选综合', catalogChapterIds: ['senior_math_c50', 'senior_math_c51', 'senior_math_c67'] },
      { qKey: 'math_q12', questionNo: '填空第12题', fullScore: 5, step: 5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '二项式定理指定项系数 / 向量夹角投影或等比等差基本计算', catalogChapterIds: ['senior_math_c87', 'senior_math_c36', 'senior_math_c42'] },
      { qKey: 'math_q13', questionNo: '填空第13题', fullScore: 5, step: 5, difficultyTier: '中档必争', gaokaoKnowledgeTags: '导数几何意义切线方程 / 基本不等式最值 / 双曲线渐近线离心率', catalogChapterIds: ['senior_math_c14', 'senior_math_c4', 'senior_math_c65'] },
      { qKey: 'math_q14', questionNo: '填空第14题', fullScore: 5, step: 5, difficultyTier: '压轴拔高', gaokaoKnowledgeTags: '全概率与条件概率计数压轴 / 函数零点分布或隐圆范围最值', catalogChapterIds: ['senior_math_c86', 'senior_math_c90', 'senior_math_c25'] },
      { qKey: 'math_q15', questionNo: '解答第15题（解三角形/数列）', fullScore: 13, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（正余弦边角互化求角 / 求数列通项）', fullScore: 6, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（求面积周长 / 裂项错位求和）', fullScore: 7, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '解三角形正弦余弦定理 / 等差等比数列通项公式与前n项和求和', catalogChapterIds: ['senior_math_c32', 'senior_math_c33', 'senior_math_c41', 'senior_math_c43', 'senior_math_c44'] },
      { qKey: 'math_q16', questionNo: '解答第16题（立体几何大题）', fullScore: 15, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（线面平行/垂直几何证明）', fullScore: 6, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（建系空间向量求二面角/线面角）', fullScore: 9, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '线面平行垂直判定与性质定理 / 空间直角坐标系与法向量夹角计算', catalogChapterIds: ['senior_math_c48', 'senior_math_c49', 'senior_math_c54', 'senior_math_c56'] },
      { qKey: 'math_q17', questionNo: '解答第17题（概率统计大题）', fullScore: 15, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（独立性检验/线性回归/基础概率）', fullScore: 6, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（离散型随机变量分布列与数学期望）', fullScore: 9, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '古典概型与相互独立事件 / 离散型随机变量分布列、期望与方差', catalogChapterIds: ['senior_math_c83', 'senior_math_c84', 'senior_math_c90', 'senior_math_c91', 'senior_math_c93'] },
      { qKey: 'math_q18', questionNo: '解答第18题（圆锥曲线压轴）', fullScore: 17, step: 1, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（求椭圆/双曲线/抛物线标准方程）', fullScore: 5, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（常规联立弦长面积与斜率计算）', fullScore: 6, step: 1, difficultyTier: '中档必争' }, { subKey: 'q3', label: '第(3)问（定点定值与范围最值复杂探究）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '椭圆/双曲线标准方程 / 直线与圆锥曲线联立韦达定理 / 定点定值探究', catalogChapterIds: ['senior_math_c64', 'senior_math_c69', 'senior_math_c70', 'senior_math_c71', 'senior_math_c77', 'senior_math_c78'] },
      { qKey: 'math_q19', questionNo: '解答第19题（导数与压轴创新）', fullScore: 17, step: 1, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（求导讨论单调区间与极值）', fullScore: 4, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（含参不等式恒成立与极值点个数）', fullScore: 7, step: 1, difficultyTier: '压轴拔高' }, { subKey: 'q3', label: '第(3)问（极值点偏移/新定义压轴放缩）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '导数求导与单调性讨论 / 含参恒成立分离参数 / 极值点偏移压轴', catalogChapterIds: ['senior_math_c15', 'senior_math_c16', 'senior_math_c21', 'senior_math_c22', 'senior_math_c23', 'senior_math_c24'] }
    ],
    en: [
      { qKey: 'en_read_a', questionNo: '阅读A篇(21-23题应用信息)', fullScore: 7.5, step: 2.5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '应用文广告/指南类细节定位与价格时间条件核对', catalogChapterIds: ['senior_en_c27'] },
      { qKey: 'en_read_b', questionNo: '阅读B篇(24-27题记叙人物)', fullScore: 10, step: 2.5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '记叙文人物态度变化 / 细节因果与故事主旨概括', catalogChapterIds: ['senior_en_c27'] },
      { qKey: 'en_read_c', questionNo: '阅读C篇(28-31题科普说明)', fullScore: 10, step: 2.5, difficultyTier: '中档必争', gaokaoKnowledgeTags: '说明文实验结论对比 / 指代推断与词义猜测高频考点', catalogChapterIds: ['senior_en_c27', 'senior_en_c21'] },
      { qKey: 'en_read_d', questionNo: '阅读D篇(32-35题高难议论说明)', fullScore: 10, step: 2.5, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（32-33题细节与段落词义定位）', fullScore: 5, step: 2.5, difficultyTier: '中档必争' }, { subKey: 'q2', label: '第(2)问（34-35题观点推理与最佳标题）', fullScore: 5, step: 2.5, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '长难复合句拆解 / 作者深层态度推理与最佳标题概括', catalogChapterIds: ['senior_en_c27', 'senior_en_c21', 'senior_en_c36'] },
      { qKey: 'en_7to5', questionNo: '阅读七选五(36-40题)', fullScore: 12.5, step: 2.5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '段首主题句/段中逻辑衔接（转折递进因果）与代词指代复现', catalogChapterIds: ['senior_en_c28'] },
      { qKey: 'en_cloze', questionNo: '完形填空(41-55题)', fullScore: 15, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（高频实词复现与情感线索10空）', fullScore: 10, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（熟词生义与语境微辨析5空）', fullScore: 5, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '动名形副高频词汇语境辨析 / 上下文原词同义复现与情感线推理', catalogChapterIds: ['senior_en_c29', 'senior_en_c2', 'senior_en_c3', 'senior_en_c35'] },
      { qKey: 'en_grammar', questionNo: '语法填空(56-65题)', fullScore: 15, step: 1.5, difficultyTier: '基础送分', gaokaoKnowledgeTags: '谓语时态语态 / 非谓语动词 / 三大从句连词与词性转换', catalogChapterIds: ['senior_en_c30', 'senior_en_c16', 'senior_en_c17', 'senior_en_c18', 'senior_en_c21'] },
      { qKey: 'en_applied', questionNo: '应用文写作(66题)', fullScore: 15, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（书信格式要点齐备+功能句保底）', fullScore: 11, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（高级句式与衔接润色）', fullScore: 4, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '建议信/邀请信/通知/报道核心功能句模板 / 基本句型零语法错误', catalogChapterIds: ['senior_en_c34', 'senior_en_c15'] },
      { qKey: 'en_cont', questionNo: '读后续写(67题)', fullScore: 25, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（紧扣两段首句+动作心理句模板保底）', fullScore: 16, step: 1, difficultyTier: '中档必争' }, { subKey: 'q2', label: '第(2)问（主题升华与地道非谓语倒装描写）', fullScore: 9, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '续写两段协同推进模板 / 情感动作高频句库 / 非谓语倒装修饰加分', catalogChapterIds: ['senior_en_c34', 'senior_en_c18', 'senior_en_c23'] }
    ],
    politics: [
      { qKey: 'pol_mcq_1_6', questionNo: '选择第1-6题（中特与经济）', fullScore: 18, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '社会主义发展与新时代 / 我国基本经济制度与宏观调控高质量发展', catalogChapterIds: ['senior_politics_c1', 'senior_politics_c4', 'senior_politics_c5', 'senior_politics_c6'] },
      { qKey: 'pol_mcq_7_11', questionNo: '选择第7-11题（政治法治与国际）', fullScore: 15, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '党的领导与人民当家作主 / 全面依法治国 / 多极化与经济全球化', catalogChapterIds: ['senior_politics_c7', 'senior_politics_c8', 'senior_politics_c9', 'senior_politics_c14', 'senior_politics_c15'] },
      { qKey: 'pol_mcq_12_16', questionNo: '选择第12-16题（哲学文化与法律逻辑）', fullScore: 15, step: 3, difficultyTier: '中档必争', gaokaoKnowledgeTags: '唯物论辩证法认识论原理判断 / 民事权利与逻辑推理规则', catalogChapterIds: ['senior_politics_c10', 'senior_politics_c11', 'senior_politics_c12', 'senior_politics_c17', 'senior_politics_c22'] },
      { qKey: 'pol_subj_17', questionNo: '主观题第17题（经济与当代国际政治）', fullScore: 16, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（依据材料提炼经济/开放措施踩分）', fullScore: 10, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（国际格局与高质量意义深层分析）', fullScore: 6, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '新发展格局与高水平对外开放 / 市场与政府作用术语规范作答', catalogChapterIds: ['senior_politics_c5', 'senior_politics_c6', 'senior_politics_c14', 'senior_politics_c15'] },
      { qKey: 'pol_subj_18', questionNo: '主观题第18题（政治与法治制度题）', fullScore: 12, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（党/政府/人大/基层自治主体踩分）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（全过程人民民主与法治综合分析）', fullScore: 4, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '党的领导、人民当家作主与依法治国有机统一 / 基层群众自治与严格执法', catalogChapterIds: ['senior_politics_c7', 'senior_politics_c8', 'senior_politics_c9'] },
      { qKey: 'pol_subj_19', questionNo: '主观题第19题（法律与生活/逻辑与思维）', fullScore: 12, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（侵权责任/合同履行/劳动争议法条分析）', fullScore: 7, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（三段论推理/辩证创新思维规则辨析）', fullScore: 5, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '民事权利与侵权举证责任 / 合同违约 / 三段论与假言推理逻辑判定', catalogChapterIds: ['senior_politics_c17', 'senior_politics_c19', 'senior_politics_c20', 'senior_politics_c22', 'senior_politics_c23'] },
      { qKey: 'pol_subj_20', questionNo: '主观题第20题（哲学文化与开放探究）', fullScore: 12, step: 1, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（哲学原理对应+中华文化传承）', fullScore: 8, step: 1, difficultyTier: '中档必争' }, { subKey: 'q2', label: '第(2)问（开放性青年倡议/思维拓展短评）', fullScore: 4, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '联系发展矛盾观与价值选择 / 文化强国与文化自信答题主线', catalogChapterIds: ['senior_politics_c10', 'senior_politics_c11', 'senior_politics_c12', 'senior_politics_c24'] }
    ],
    hist: [
      { qKey: 'hist_mcq_1_5', questionNo: '选择第1-5题（中国古代史）', fullScore: 15, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '先秦至明清政治制度演变、经济重心南移与主流思想文化阶段特征', catalogChapterIds: ['senior_hist_c1', 'senior_hist_c2', 'senior_hist_c3', 'senior_hist_c4', 'senior_hist_c21'] },
      { qKey: 'hist_mcq_6_10', questionNo: '选择第6-10题（中国近现代史）', fullScore: 15, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '晚清救亡图存、辛亥革命、抗战解放及新中国建设与改革开放主干脉络', catalogChapterIds: ['senior_hist_c5', 'senior_hist_c6', 'senior_hist_c7', 'senior_hist_c8', 'senior_hist_c9', 'senior_hist_c10'] },
      { qKey: 'hist_mcq_11_15', questionNo: '选择第11-15题（世界史综合）', fullScore: 15, step: 3, difficultyTier: '中档必争', gaokaoKnowledgeTags: '新航路开辟、资本主义确立与工业革命、二战后冷战与世界格局演变', catalogChapterIds: ['senior_hist_c14', 'senior_hist_c15', 'senior_hist_c16', 'senior_hist_c18', 'senior_hist_c19'] },
      { qKey: 'hist_subj_16', questionNo: '非选择题第16题（中国古代制度与社会）', fullScore: 14, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（依据史料归纳表现与背景原因）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（结合所学分析制度/赋税历史影响）', fullScore: 6, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '古代官僚选拔与基层治理 / 赋税商业与民族关系材料概括模板', catalogChapterIds: ['senior_hist_c22', 'senior_hist_c24', 'senior_hist_c25', 'senior_hist_c26'] },
      { qKey: 'hist_subj_17', questionNo: '非选择题第17题（中国近现代变迁）', fullScore: 15, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（近代/现代阶段特征与材料提炼）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（历史必然性与深层意义评价）', fullScore: 7, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '近代化探索与民族独立 / 社会主义工业化与交通医疗城市变迁', catalogChapterIds: ['senior_hist_c7', 'senior_hist_c8', 'senior_hist_c9', 'senior_hist_c10', 'senior_hist_c30', 'senior_hist_c31'] },
      { qKey: 'hist_subj_18', questionNo: '非选择题第18题（世界史材料比较）', fullScore: 14, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（提取材料核心信息与举措特点）', fullScore: 8, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（跨时代/跨区域因果局限比较）', fullScore: 6, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '两次工业革命与殖民体系 / 战后国际秩序与文明交流互鉴', catalogChapterIds: ['senior_hist_c16', 'senior_hist_c17', 'senior_hist_c18', 'senior_hist_c19', 'senior_hist_c36'] },
      { qKey: 'hist_subj_19', questionNo: '非选择题第19题（开放性历史小论文）', fullScore: 12, step: 1, difficultyTier: '压轴拔高', subQuestions: [{ subKey: 'q1', label: '第(1)问（明确拟定论题+两则准确史实阐释）', fullScore: 8, step: 1, difficultyTier: '中档必争' }, { subKey: 'q2', label: '第(2)问（史论结合与唯物史观升华收尾）', fullScore: 4, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '小论文“标题+两例史实+总结升华”保底结构 / 文明互鉴与改革创新主题', catalogChapterIds: ['senior_hist_c33', 'senior_hist_c34', 'senior_hist_c38'] }
    ],
    geo: [
      { qKey: 'geo_mcq_1_6', questionNo: '选择第1-6题（人文与产业区位）', fullScore: 18, step: 3, difficultyTier: '基础送分', gaokaoKnowledgeTags: '人口城镇空间结构 / 农业工业服务业与交通区位因素动态变化', catalogChapterIds: ['senior_geo_c10', 'senior_geo_c11', 'senior_geo_c12', 'senior_geo_c13'] },
      { qKey: 'geo_mcq_7_12', questionNo: '选择第7-12题（自然环境与区域要素）', fullScore: 18, step: 3, difficultyTier: '中档必争', gaokaoKnowledgeTags: '天气系统气压带风带 / 陆地水补给洋流 / 植被土壤与自然整体性', catalogChapterIds: ['senior_geo_c5', 'senior_geo_c6', 'senior_geo_c8', 'senior_geo_c17', 'senior_geo_c18', 'senior_geo_c19'] },
      { qKey: 'geo_mcq_13_15', questionNo: '选择第13-15题（地球运动与高难推理）', fullScore: 9, step: 3, difficultyTier: '压轴拔高', gaokaoKnowledgeTags: '等高线剖面判读 / 昼夜长短太阳视运动与岩石圈物质循环过程推导', catalogChapterIds: ['senior_geo_c1', 'senior_geo_c3', 'senior_geo_c15', 'senior_geo_c16'] },
      { qKey: 'geo_subj_16', questionNo: '非选择题第16题（产业区位与区域协同）', fullScore: 18, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（自然/人文区位优势规范套答）', fullScore: 10, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（产业升级与区域经济可持续发展措施）', fullScore: 8, step: 1, difficultyTier: '基础送分' }], gaokaoKnowledgeTags: '农业/工业区位分析模板 / 城市辐射与区际联系协同发展对策', catalogChapterIds: ['senior_geo_c12', 'senior_geo_c20', 'senior_geo_c22', 'senior_geo_c23'] },
      { qKey: 'geo_subj_17', questionNo: '非选择题第17题（地貌水文自然演化）', fullScore: 19, step: 1, difficultyTier: '中档必争', subQuestions: [{ subKey: 'q1', label: '第(1)问（空间分布特征与直接水文气候成因）', fullScore: 9, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（内外力地貌演化因果链深度推理）', fullScore: 10, step: 1, difficultyTier: '压轴拔高' }], gaokaoKnowledgeTags: '河流地貌外力作用与地表塑造 / 水循环环节变化与气候成因推理', catalogChapterIds: ['senior_geo_c7', 'senior_geo_c16', 'senior_geo_c17', 'senior_geo_c18'] },
      { qKey: 'geo_subj_18', questionNo: '非选择题第18题（资源环境与国家安全）', fullScore: 18, step: 1, difficultyTier: '基础送分', subQuestions: [{ subKey: 'q1', label: '第(1)问（生态环境问题成因及资源安全意义）', fullScore: 10, step: 1, difficultyTier: '基础送分' }, { subKey: 'q2', label: '第(2)问（流域修复/低碳转型与环保对策）', fullScore: 8, step: 1, difficultyTier: '中档必争' }], gaokaoKnowledgeTags: '自然灾害防御 / 区域生态脆弱治理 / 资源安全与环境安全战略行动', catalogChapterIds: ['senior_geo_c9', 'senior_geo_c14', 'senior_geo_c25', 'senior_geo_c26', 'senior_geo_c27'] }
    ]
  };

  function getActiveQuestionGraphForSubj(sk) {
    if (artState.questionGraphCache?.[sk]?.length) return artState.questionGraphCache[sk];
    return GAOKAO_QUESTION_GRAPH_CLIENT[sk] || GAOKAO_QUESTION_GRAPH_CLIENT.politics || [];
  }

  function getQuickTargetPresetClient(totalTarget, subjects) {
    const list = (Array.isArray(subjects) && subjects.length) ? subjects : getActiveComboSubjectsClient();
    const maxPoss = list.reduce((s, k) => s + (SUBJECT_MAX_SCORES[k] || 100), 0);
    const safeT = Math.max(120, Math.min(maxPoss, Math.round(Number(totalTarget || 450))));
    const lowW = { cn: 0.240, math: 0.145, en: 0.165, politics: 0.155, hist: 0.150, geo: 0.145, phys: 0.140, chem: 0.145, bio: 0.150 };
    const midW = { cn: 0.210, math: 0.156, en: 0.184, politics: 0.158, hist: 0.150, geo: 0.142, phys: 0.145, chem: 0.150, bio: 0.155 };
    const highW = { cn: 0.200, math: 0.185, en: 0.195, politics: 0.146, hist: 0.140, geo: 0.134, phys: 0.155, chem: 0.150, bio: 0.150 };
    const wTbl = safeT < 430 ? lowW : (safeT <= 530 ? midW : highW);
    const wSum = list.reduce((s, k) => s + (wTbl[k] || 0.15), 0) || 1;
    const raw = {}, mins = {}, maxs = {};
    for (const k of list) { mins[k] = 0; maxs[k] = SUBJECT_MAX_SCORES[k] || 100; raw[k] = safeT * ((wTbl[k] || 0.15) / wSum); }
    return allocateIntTotalClient(raw, mins, maxs, safeT);
  }

  function computeLayer1QuestionTargetsClient(subjectKey, subjectTargetScore) {
    const unit = subjectKey === 'en' ? 0.5 : 1;
    const rawQs = getActiveQuestionGraphForSubj(subjectKey);
    const maxS = rawQs.reduce((sum, question) => sum + Number(question.fullScore || 0), 0) || SUBJECT_MAX_SCORES[subjectKey] || 100;
    const target = Math.max(0, Math.min(maxS, Number(subjectTargetScore || 0)));
    const slots = [];
    let order = 0;
    for (const q of rawQs) {
      if (Array.isArray(q.subQuestions) && q.subQuestions.length) {
        for (const sq of q.subQuestions) {
          order += 1;
          slots.push({ slotId: `${q.qKey}__${sq.subKey}`, qKey: q.qKey, subKey: sq.subKey, questionNo: q.questionNo, subLabel: sq.label, fullScore: Number(sq.fullScore || 0), step: Number(sq.step || q.step || 1), difficultyTier: sq.difficultyTier || q.difficultyTier, gaokaoKnowledgeTags: q.gaokaoKnowledgeTags || '', catalogChapterIds: q.catalogChapterIds || [], catalogChapters: q.catalogChapters || [], order, layer1Target: 0 });
        }
      } else {
        order += 1;
        slots.push({ slotId: q.qKey, qKey: q.qKey, subKey: '', questionNo: q.questionNo, subLabel: '', fullScore: Number(q.fullScore || 0), step: Number(q.step || 1), difficultyTier: q.difficultyTier || '基础送分', gaokaoKnowledgeTags: q.gaokaoKnowledgeTags || '', catalogChapterIds: q.catalogChapterIds || [], catalogChapters: q.catalogChapters || [], order, layer1Target: 0 });
      }
    }
    const prio = { '基础送分': 1, '中档必争': 2, '压轴拔高': 3 };
    const idxs = slots.map((s, i) => ({ s, i })).sort((a, b) => ((prio[a.s.difficultyTier] || 2) - (prio[b.s.difficultyTier] || 2)) || (a.s.order - b.s.order)).map(x => x.i);
    let rem = Number(target.toFixed(1));
    const rAdd = v => (subjectKey === 'en' ? Math.round(v * 2) / 2 : Math.round(v));
    for (const i of idxs) {
      if (rem <= 1e-6) break;
      const sl = slots[i];
      const step = Number(sl.step || 1);
      const take = Math.min(sl.fullScore, Math.floor((rem + 1e-6) / step) * step);
      if (take > 0) { sl.layer1Target = Number(take.toFixed(1)); rem = Number((rem - take).toFixed(1)); }
    }
    if (rem > 1e-6) {
      const fine = idxs.filter(i => Number(slots[i].step || 1) <= 1.5 || slots[i].subKey);
      for (const i of [...fine, ...idxs]) {
        if (rem <= 1e-6) break;
        const sl = slots[i];
        const room = Number((sl.fullScore - sl.layer1Target).toFixed(1));
        if (room <= 0) continue;
        const add = Math.min(room, rAdd(rem));
        if (add > 0) { sl.layer1Target = Number((sl.layer1Target + add).toFixed(1)); rem = Number((rem - add).toFixed(1)); }
      }
    }
    const sumNow = Number(slots.reduce((s, x) => s + x.layer1Target, 0).toFixed(1));
    let resd = Number((target - sumNow).toFixed(1));
    for (const i of idxs) {
      if (Math.abs(resd) < unit - 1e-6) break;
      const sl = slots[i];
      if (resd > 0 && sl.layer1Target + unit <= sl.fullScore + 1e-6) {
        const d = Math.min(resd, sl.fullScore - sl.layer1Target);
        sl.layer1Target = Number((sl.layer1Target + d).toFixed(1));
        resd = Number((resd - d).toFixed(1));
      } else if (resd < 0 && sl.layer1Target >= Math.abs(resd)) {
        const d = Math.min(sl.layer1Target, Math.abs(resd));
        sl.layer1Target = Number((sl.layer1Target - d).toFixed(1));
        resd = Number((resd + d).toFixed(1));
      }
    }
    return { subjectKey, fullScore: maxS, targetScore: Number(slots.reduce((s, x) => s + x.layer1Target, 0).toFixed(1)), questions: rawQs, slots };
  }

  function classifyQuestionSlotLampClient(startScore, personalTarget, fullScore = 5) {
    const start = Math.max(0, Number(startScore || 0));
    const target = Math.max(0, Number(personalTarget || 0));
    const full = Math.max(1, Number(fullScore || 5));
    if (target <= 0) return { light: 'gray', icon: '⚪', grade: 'D', tag: '战略放弃', cls: 'is-gray' };
    if (start >= target) return { light: 'green', icon: '🟢', grade: 'A', tag: '巩固保分', cls: 'is-green' };
    if (start <= 0 || (full >= 10 && (target - start) >= Math.ceil(full * 0.6))) return { light: 'red', icon: '🔴', grade: 'C', tag: '重点攻克', cls: 'is-red' };
    return { light: 'yellow', icon: '🟡', grade: 'B', tag: '强化抢分', cls: 'is-yellow' };
  }

  function computeTwoLayerDiagnosisClient(subjects, baseMap, targetMap) {
    const list = (Array.isArray(subjects) && subjects.length) ? subjects : getActiveComboSubjectsClient();
    const bySubject = {};
    const outBaselines = {};
    const outTargets = {};
    const totals = { fullScoreTotal: 0, startTotal: 0, layer1TargetTotal: 0, personalTargetTotal: 0, gainTotal: 0, greenSlots: 0, yellowSlots: 0, redSlots: 0, graySlots: 0 };
    const snap = (v, sk, full) => {
      const c = Math.max(0, Math.min(full, Number(v || 0)));
      return sk === 'en' ? Math.round(c * 2) / 2 : Math.round(c);
    };
    const fmt = v => (Number.isInteger(Math.round(v * 2) / 2) ? String(Math.round(v * 2) / 2) : (Math.round(v * 2) / 2).toFixed(1));

    for (const sk of list) {
      const maxS = SUBJECT_MAX_SCORES[sk] || 100;
      const baseS = Number(baseMap?.[sk] ?? Math.round(maxS * 0.45));
      const targS = Number(targetMap?.[sk] ?? Math.min(maxS, baseS + 15));
      const l1 = computeLayer1QuestionTargetsClient(sk, targS);
      const l1Base = computeLayer1QuestionTargetsClient(sk, baseS);
      const defStartBySlot = Object.fromEntries(l1Base.slots.map(x => [x.slotId, x.layer1Target]));

      const sMap = artState.studentQuestionStarts?.[sk] || {};
      const oMap = artState.studentQuestionTargetOverrides?.[sk] || {};
      let startSum = 0, l1Sum = 0, personalSum = 0;
      const lampCounts = { green: 0, yellow: 0, red: 0, gray: 0 };

      const slots = l1.slots.map(sl => {
        const hasS = sMap[sl.slotId] !== undefined && sMap[sl.slotId] !== null && sMap[sl.slotId] !== '' && Number.isFinite(Number(sMap[sl.slotId]));
        const startScore = hasS ? snap(sMap[sl.slotId], sk, sl.fullScore) : Number(defStartBySlot[sl.slotId] || 0);
        const hasO = oMap[sl.slotId] !== undefined && oMap[sl.slotId] !== null && oMap[sl.slotId] !== '' && Number.isFinite(Number(oMap[sl.slotId]));
        const personalTarget = hasO ? snap(oMap[sl.slotId], sk, sl.fullScore) : Number(sl.layer1Target || 0);
        const lamp = classifyQuestionSlotLampClient(startScore, personalTarget, sl.fullScore);
        lampCounts[lamp.light] += 1;
        startSum += startScore;
        l1Sum += sl.layer1Target;
        personalSum += personalTarget;
        return { ...sl, startScore, personalTarget, isOverridden: hasO && Math.abs(personalTarget - sl.layer1Target) > 1e-6, ...lamp };
      });
      startSum = Number(startSum.toFixed(1));
      l1Sum = Number(l1Sum.toFixed(1));
      personalSum = Number(personalSum.toFixed(1));
      outBaselines[sk] = Math.round(startSum);
      outTargets[sk] = Math.round(personalSum);
      totals.fullScoreTotal += l1.fullScore;
      totals.startTotal += startSum;
      totals.layer1TargetTotal += l1Sum;
      totals.personalTargetTotal += personalSum;
      totals.greenSlots += lampCounts.green;
      totals.yellowSlots += lampCounts.yellow;
      totals.redSlots += lampCounts.red;
      totals.graySlots += lampCounts.gray;

      const slotMap = new Map(slots.map(x => [x.slotId, x]));
      const qRows = (l1.questions || []).map(q => {
        const qSlots = Array.isArray(q.subQuestions) && q.subQuestions.length
          ? q.subQuestions.map(sq => slotMap.get(`${q.qKey}__${sq.subKey}`)).filter(Boolean)
          : [slotMap.get(q.qKey)].filter(Boolean);
        const qStart = Number(qSlots.reduce((a, x) => a + x.startScore, 0).toFixed(1));
        const qPersonal = Number(qSlots.reduce((a, x) => a + x.personalTarget, 0).toFixed(1));
        return { ...q, slots: qSlots, startScore: qStart, personalTarget: qPersonal };
      });
      const activeDesc = qRows.filter(q => q.personalTarget > 0).map(q => {
        if (q.slots.length > 1) {
          const kept = q.slots.filter(sl => sl.personalTarget > 0);
          if (kept.length && kept.length < q.slots.length) {
            return `${q.questionNo}[${kept.map(sl => `${sl.subLabel.replace(/（.*?）/g, '')}(${fmt(sl.personalTarget)}分)`).join('+')}]`;
          }
        }
        return `${q.questionNo}(${fmt(q.personalTarget)}分)`;
      });
      const droppedList = [];
      for (const q of qRows) {
        if (q.personalTarget <= 0) droppedList.push(`${q.questionNo}(${q.fullScore}分)`);
        else {
          const dSubs = q.slots.filter(sl => sl.personalTarget <= 0);
          if (dSubs.length) droppedList.push(`${q.questionNo}${dSubs.map(sl => sl.subLabel.replace(/（.*?）/g, '')).join('/')}`);
        }
      }
      bySubject[sk] = {
        subjectKey: sk,
        subjectLabel: SUBJECT_LABELS[sk] || sk,
        fullScore: maxS,
        startTotal: startSum,
        layer1TargetTotal: l1Sum,
        personalTargetTotal: personalSum,
        gainTotal: Number(Math.max(0, personalSum - startSum).toFixed(1)),
        lampCounts,
        questions: qRows,
        slots,
        mustPassFormulaText: activeDesc.length ? `${activeDesc.join(' + ')} = 锁定 ${fmt(personalSum)}+ 分` : `基础保底 = ${fmt(personalSum)} 分`,
        droppedQuestionText: droppedList.length ? `明确舍弃得 0 分：${droppedList.join('、')}` : '目标冲刺高分档：全卷各题号全面覆盖无舍弃'
      };
    }
    totals.startTotal = Number(totals.startTotal.toFixed(1));
    totals.layer1TargetTotal = Number(totals.layer1TargetTotal.toFixed(1));
    totals.personalTargetTotal = Number(totals.personalTargetTotal.toFixed(1));
    totals.gainTotal = Number(Math.max(0, totals.personalTargetTotal - totals.startTotal).toFixed(1));
    return { bySubject, totals, subjectBaselines: outBaselines, subjectTargets: outTargets };
  }

  async function ensureQuestionGraphLoaded(subjects) {
    if (typeof fetch !== 'function') return;
    const list = (Array.isArray(subjects) && subjects.length) ? subjects : getActiveComboSubjectsClient();
    if (artState.questionGraphCache && list.every(k => artState.questionGraphCache[k])) return;
    try {
      const res = await apiCall(`/api/v1/art-sprint/question-graph?subjects=${encodeURIComponent(list.join(','))}`);
      if (res?.ok && res.graph) {
        artState.questionGraphCache = { ...(artState.questionGraphCache || {}), ...res.graph };
        if (artState.qDiagModalOpen) renderQuestionDiagModal();
      }
    } catch (_) {}
  }

  const CLIENT_BASE_WEIGHTS = {
    cn: 0.255, math: 0.125, en: 0.145, politics: 0.165, hist: 0.160, geo: 0.150, phys: 0.120, chem: 0.140, bio: 0.145
  };
  const CLIENT_GAIN_ROI = {
    cn: 0.72, math: 1.55, en: 1.65, politics: 1.35, hist: 1.25, geo: 1.18, phys: 1.28, chem: 1.30, bio: 1.32
  };
  const CLIENT_PAPER_BLUEPRINTS = {
    cn: {
      maxScore: 150,
      passCriteria: '现代文/文言文选择正答率 ≥ 85% + 必背名篇名句默写 100% 全对 + 作文二类文保底',
      dailyFocusTemplates: ['语文 · 现代文阅读信息筛选选择 + 名篇名句情境默写', '语文 · 文言文高频实词断句与直译踩分专项', '语文 · 语言文字运用（成语/病句/衔接）保底刷题', '语文 · 古代诗歌鉴赏意象手法与二类文审题立意训练'],
      dropLow: '现代文阅读主观简答深层意蕴题（最后2题）、文言文冷僻文化常识辨析',
      dropMid: '现代文阅读审美鉴赏探究难点、复杂修辞辨析微小题',
      dropHigh: '仅舍弃极偏开放探究压轴 1 小问，其余全盘覆盖冲高分',
      sections: [
        { name: '现代文阅读基础选择与信息筛选', max: 21, tier: 'must' },
        { name: '名篇名句默写', max: 6, tier: 'must' },
        { name: '语言文字运用', max: 18, tier: 'must' },
        { name: '文言文断句翻译与理解', max: 22, tier: 'must' },
        { name: '作文保底与立意提升', max: 60, tier: 'must' },
        { name: '古代诗歌鉴赏基础踩分', max: 9, tier: 'breakthrough' },
        { name: '现代文主观简答进阶', max: 14, tier: 'drop' }
      ]
    },
    math: {
      maxScore: 150,
      passCriteria: '前 8 道单选/基础填空变式训练正确率 ≥ 85% + 概率/解三角形/数列前两问解答步骤规范拿满',
      dailyFocusTemplates: ['数学 · 集合/复数/向量/不等式基础选填前8题专项', '数学 · 三角函数与解三角形基础选填 + 大题前两问', '数学 · 数列通项求和与立体几何证明保底抢分', '数学 · 概率统计规范答题 + 选填中档提速训练'],
      dropLow: '圆锥曲线第2问硬算、导数含参恒成立压轴、多选第11题/填空第14题高难选项',
      dropMid: '导数双变量极值点偏移压轴、圆锥曲线定点定值复杂消元第2问',
      dropHigh: '仅舍弃导数/解析几何最后一问高强度纯代数计算（约14分），保住第一问及中档全分',
      sections: [
        { name: '集合/复数/向量/三角/数列/立体几何基础选填', max: 45, tier: 'must' },
        { name: '概率统计/解三角形/数列解答题前两问', max: 43, tier: 'must' },
        { name: '中档选填突破(第7-8/10-11/14题基础项)', max: 22, tier: 'breakthrough' },
        { name: '圆锥曲线与导数第1问保底', max: 16, tier: 'breakthrough' },
        { name: '圆锥曲线第2问与导数恒成立压轴', max: 24, tier: 'drop' }
      ]
    },
    en: {
      maxScore: 120,
      passCriteria: '3500高频核心词群每日默写 100% 通过 + 阅读A/B/C细节定位正确率 ≥ 85% + 作文模板零语法低级错',
      dailyFocusTemplates: ['英语 · 阅读理解A/B/C篇细节定位 + 高频核心词群巩固', '英语 · 七选五逻辑衔接 + 语法填空十大必考词性突破', '英语 · 完形填空高频词义复现与上下文线索定位', '英语 · 应用文高分功能句模板 + 读后续写动作心理描写句套练'],
      dropLow: '阅读理解D篇高难主旨推理与长难句、完形填空熟词生义偏难空、读后续写高阶修辞扩写',
      dropMid: '阅读D篇学术长难句推断 2 题、完形复杂语境情感辨析偏难题',
      dropHigh: '聚焦阅读D篇生僻选项，巩固笔试读写译各模块',
      sections: [
        { name: '阅读理解A/B/C篇细节题', max: 27.5, tier: 'must' },
        { name: '七选五逻辑衔接', max: 12.5, tier: 'must' },
        { name: '语法填空高频考点', max: 15, tier: 'must' },
        { name: '应用文高分模板', max: 15, tier: 'must' },
        { name: '完形填空基础词义复现', max: 15, tier: 'breakthrough' },
        { name: '读后续写保底框架', max: 25, tier: 'breakthrough' },
        { name: '阅读理解D篇高难推理与长难句', max: 10, tier: 'drop' }
      ]
    },
    politics: {
      maxScore: 100,
      passCriteria: '统编教材核心踩分术语 100% 默写过关 + 选择题正答率 ≥ 85% + 主观题“教材术语+材料概括”分点作答',
      dailyFocusTemplates: ['政治 · 经济与当代国际政治选择题排除法专项', '政治 · 必修二/三制度优势与基层治理核心术语默写+材料题', '政治 · 哲学唯物论辩证法原理对应与主观题模板套练', '政治 · 法律与逻辑生活高频错点辨析与大题踩分演练'],
      dropLow: '逻辑与思维形式推理复杂辨析、哲学冷僻引言语义推理选择题',
      dropMid: '高难跨模块复合探究开放题微调扣分点',
      dropHigh: '无明显放弃题型，选择题全保底+主观题踩分规范冲高分',
      sections: [
        { name: '选择题高频必拿(排除法+教材原话)', max: 48, tier: 'must', mcqCount: 16, mcqEach: 3 },
        { name: '经济/政治材料概括与核心术语踩分', max: 28, tier: 'must' },
        { name: '哲学/逻辑/法律主观题模板与原理对应', max: 24, tier: 'breakthrough' }
      ]
    },
    hist: {
      maxScore: 100,
      passCriteria: '核心历史时间轴与阶段特征 100% 过关 + 选择题正答率 ≥ 85% + 材料概括不丢踩分点',
      dailyFocusTemplates: ['历史 · 中国古代史时空定位与制度演变选择题专项', '历史 · 中国近现代史主干时间轴 + 材料概括原因影响模板', '历史 · 世界史资本主义兴起与冷战格局选择题突破', '历史 · 开放性小论文“观点+史实+升华”保底结构演练'],
      dropLow: '开放性小论文高阶史观深化拔高段、冷僻史学考据选择题',
      dropMid: '史学理论辨析冷门选项、小论文高阶跨时空比较得分点',
      dropHigh: '无战略放弃大模块，全面巩固史实链冲刺高分档',
      sections: [
        { name: '选择题高频必拿(时空定位+阶段特征)', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3 },
        { name: '材料概括与原因/影响类踩分模板', max: 43, tier: 'must' },
        { name: '开放性小论文观点提炼与史论结合', max: 12, tier: 'drop' }
      ]
    },
    geo: {
      maxScore: 100,
      passCriteria: '区位分析与生态保护答题模板 100% 默写通过 + 选择题正答率 ≥ 85% + 图表经纬网判读零失误',
      dailyFocusTemplates: ['地理 · 农业/工业/交通区位分析模板 + 选择题读图定位', '地理 · 大气环流/气候成因与水循环基础选择题专项', '地理 · 区域可持续发展与生态问题措施类主观题过关', '地理 · 地质地貌过程推理与等值线图表高频踩分练'],
      dropLow: '自然地理高难微观地形演变推理、局部偏难太阳视运动/昼夜长短计算',
      dropMid: '复杂地貌演变多环节因果链压轴小问',
      dropHigh: '无战略放弃大模块，自然与人文双线冲刺高分',
      sections: [
        { name: '选择题基础必拿(区位/气候/水文/人文)', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3 },
        { name: '人文地理区位与区域可持续发展模板', max: 32, tier: 'must' },
        { name: '自然地理过程推理与成因分析', max: 23, tier: 'drop' }
      ]
    },
    phys: {
      maxScore: 100,
      passCriteria: '前7道基础选择与实验基础题正确率 ≥ 85% + 力学计算题第一问公式踩分拿全',
      dailyFocusTemplates: ['物理 · 直线运动与受力平衡基础选择专项', '物理 · 电学实验读数电路设计与基础大题第一问'],
      dropLow: '带电粒子复合场多阶段运动最后一问、复杂弹簧碰撞多解压轴',
      dropMid: '压轴力学/电磁大题最后一问高维数学消元',
      dropHigh: '仅防压轴计算最后一问小分',
      sections: [
        { name: '单选与基础多选前排', max: 28, tier: 'must', mcqCount: 7, mcqEach: 4 },
        { name: '实验基础读数与常规电路', max: 16, tier: 'must' },
        { name: '力学与电磁学中档大题前两问', max: 34, tier: 'breakthrough' },
        { name: '带电粒子复合场压轴最后一问', max: 22, tier: 'drop' }
      ]
    },
    chem: {
      maxScore: 100,
      passCriteria: '前12道选择题正确率 ≥ 85% + 工艺流程固定术语得分率 ≥ 80%',
      dailyFocusTemplates: ['化学 · 元素周期律与阿伏伽德罗常数选择题专项', '化学 · 工业流程高频设问（除杂/调节pH）保底模板'],
      dropLow: '复杂等效平衡定量计算、陌生有机合成逆推压轴',
      dropMid: '晶胞密度复杂几何计算与陌生多步平衡压轴小问',
      dropHigh: '仅防偏难同分异构体计数',
      sections: [
        { name: '选择题高频必拿', max: 45, tier: 'must', mcqCount: 15, mcqEach: 3 },
        { name: '工艺流程与实验基础空', max: 28, tier: 'must' },
        { name: '反应原理与有机推断基础问', max: 17, tier: 'breakthrough' },
        { name: '复杂平衡定量计算与压轴同分异构体', max: 10, tier: 'drop' }
      ]
    },
    bio: {
      maxScore: 100,
      passCriteria: '教材黑体字核心概念填空 100% 默写通过 + 选择题正答率 ≥ 85%',
      dailyFocusTemplates: ['生物 · 细胞结构代谢与光合呼吸必拿选择题专项', '生物 · 神经/体液/免疫调节教材术语填空过关'],
      dropLow: '自由组合致死偏难概率连乘、多对等位基因连锁互换压轴',
      dropMid: '复杂实验设计对照验证严谨表述压轴空',
      dropHigh: '无大块放弃内容，全线稳拿高分',
      sections: [
        { name: '选择题基础必拿', max: 36, tier: 'must', mcqCount: 18, mcqEach: 2 },
        { name: '代谢/调节/生态必背术语填空', max: 34, tier: 'must' },
        { name: '遗传系谱与生物技术中档分析', max: 20, tier: 'breakthrough' },
        { name: '遗传规律高难概率计算最后一问', max: 10, tier: 'drop' }
      ]
    }
  };

  function getActiveComboSubjectsClient() {
    const combo = $('artComboSelect')?.value || artState.profile?.subjectCombo || '政史地';
    return [...(COMBO_DEFAULTS[combo] || COMBO_DEFAULTS['政史地'])];
  }

  function getActivePlanSubjectsClient() {
    const comboSubjs = getActiveComboSubjectsClient();
    if (artState.studyMode === 'part_time') {
      const checked = [...document.querySelectorAll('#artSubjectCheckChips input:checked')].map(el => el.value).filter(k => SUBJECT_LABELS[k]);
      if (checked.length) return checked;
    }
    return comboSubjs;
  }

  function allocateIntTotalClient(rawValues, minBounds, maxBounds, targetTotal) {
    const keys = Object.keys(rawValues);
    const ints = {};
    const rems = {};
    let sum = 0;
    for (const k of keys) {
      const clamped = Math.max(minBounds[k] ?? 0, Math.min(maxBounds[k] ?? 999, Number(rawValues[k] || 0)));
      ints[k] = Math.floor(clamped);
      rems[k] = clamped - ints[k];
      sum += ints[k];
    }
    let diff = Math.round(targetTotal) - sum;
    if (diff > 0) {
      const order = [...keys].sort((a, b) => rems[b] - rems[a]);
      let guard = 0;
      while (diff > 0 && guard < 1500) {
        let moved = false;
        for (const k of order) {
          if (diff <= 0) break;
          if (ints[k] < maxBounds[k]) { ints[k] += 1; diff -= 1; moved = true; }
        }
        if (!moved) break;
        guard += 1;
      }
    } else if (diff < 0) {
      const order = [...keys].sort((a, b) => rems[a] - rems[b]);
      let guard = 0;
      while (diff < 0 && guard < 1500) {
        let moved = false;
        for (const k of order) {
          if (diff >= 0) break;
          if (ints[k] > minBounds[k]) { ints[k] -= 1; diff += 1; moved = true; }
        }
        if (!moved) break;
        guard += 1;
      }
    }
    return ints;
  }

  function estimateDefaultSubjectBaselinesClient(totalScore, subjects) {
    const list = (Array.isArray(subjects) && subjects.length) ? subjects : getActiveComboSubjectsClient();
    const maxPoss = list.reduce((s, k) => s + (SUBJECT_MAX_SCORES[k] || 100), 0);
    const safeT = Math.max(0, Math.min(maxPoss, Math.round(Number(totalScore || 320))));
    const wSum = list.reduce((s, k) => s + (CLIENT_BASE_WEIGHTS[k] || 0.15), 0) || 1;
    const raw = {};
    const mins = {};
    const maxs = {};
    for (const k of list) {
      mins[k] = 0;
      maxs[k] = SUBJECT_MAX_SCORES[k] || 100;
      raw[k] = safeT * ((CLIENT_BASE_WEIGHTS[k] || 0.15) / wSum);
    }
    return allocateIntTotalClient(raw, mins, maxs, safeT);
  }

  function classifySubjectStrengthClient(subjectKey, score) {
    const ratio = Number(score || 0) / (SUBJECT_MAX_SCORES[subjectKey] || 100);
    if (ratio < 0.30) return { level: 'critical', tag: '严重瘸腿 · 待救火', shortTag: '急需救火', badgeCls: 'is-critical' };
    if (ratio < 0.48) return { level: 'weak', tag: '薄弱急追区', shortTag: '薄弱追分', badgeCls: 'is-weak' };
    if (ratio < 0.66) return { level: 'main', tag: '主力提分区', shortTag: '主力提分', badgeCls: 'is-main' };
    return { level: 'strong', tag: '优势保分区', shortTag: '优势稳保', badgeCls: 'is-strong' };
  }

  function buildSubjectPaperBreakdownClient(subjectKey, targetScore, baselineScore = 0) {
    const bp = CLIENT_PAPER_BLUEPRINTS[subjectKey] || CLIENT_PAPER_BLUEPRINTS.politics;
    const maxS = bp.maxScore || SUBJECT_MAX_SCORES[subjectKey] || 100;
    const safeTarget = Math.max(0, Math.min(maxS, Math.round(Number(targetScore || 0))));
    const unit = subjectKey === 'en' ? 0.5 : 1;
    const items = bp.sections.map((sec, idx) => ({
      index: idx + 1,
      name: sec.name,
      maxScore: sec.max,
      tier: sec.tier,
      mcqCount: sec.mcqCount || 0,
      mcqEach: sec.mcqEach || 0,
      targetFloor: 0
    }));
    const mustIdx = items.map((it, i) => (it.tier === 'must' ? i : -1)).filter(i => i >= 0);
    const breakIdx = items.map((it, i) => (it.tier === 'breakthrough' ? i : -1)).filter(i => i >= 0);
    const dropIdx = items.map((it, i) => (it.tier === 'drop' ? i : -1)).filter(i => i >= 0);

    const mustMax = mustIdx.reduce((s, i) => s + items[i].maxScore, 0);
    const reserveBreak = breakIdx.length ? Math.max(0, Math.min(Math.round(safeTarget * 0.22), safeTarget - Math.round(mustMax * 0.72))) : 0;
    const mustGoal = Math.min(mustMax, Math.max(0, safeTarget - reserveBreak));
    let left = safeTarget;

    if (mustIdx.length && mustGoal > 0) {
      let alloc = 0;
      for (const i of mustIdx) {
        const sec = items[i];
        let val = Math.min(sec.maxScore, Math.floor((mustGoal * (sec.maxScore / mustMax)) / unit) * unit);
        if (sec.mcqEach && val > 0) val = Math.min(sec.mcqCount, Math.floor(val / sec.mcqEach)) * sec.mcqEach;
        sec.targetFloor = val;
        alloc += val;
      }
      let rem = Number((mustGoal - alloc).toFixed(1));
      while (rem >= unit - 1e-6) {
        let moved = false;
        for (const i of mustIdx) {
          if (rem < unit - 1e-6) break;
          if (items[i].targetFloor + unit <= items[i].maxScore + 1e-6) {
            items[i].targetFloor = Number((items[i].targetFloor + unit).toFixed(1));
            rem = Number((rem - unit).toFixed(1));
            moved = true;
          }
        }
        if (!moved) break;
      }
      left = Number((safeTarget - mustIdx.reduce((s, i) => s + items[i].targetFloor, 0)).toFixed(1));
    }
    for (const i of [...breakIdx, ...mustIdx, ...dropIdx]) {
      if (left <= 1e-6) break;
      const room = Number((items[i].maxScore - items[i].targetFloor).toFixed(1));
      if (room <= 0) continue;
      const add = Math.min(room, Math.floor((left + 1e-6) / unit) * unit);
      if (add > 0) {
        items[i].targetFloor = Number((items[i].targetFloor + add).toFixed(1));
        left = Number((left - add).toFixed(1));
      }
    }
    const fmt = v => (Number.isInteger(Math.round(v * 2) / 2) ? String(Math.round(v * 2) / 2) : (Math.round(v * 2) / 2).toFixed(1));
    const parts = items.filter(it => it.targetFloor > 0).map(it => {
      if (it.mcqCount && it.mcqEach) {
        const q = Math.round((it.targetFloor / it.mcqEach) * 10) / 10;
        if (Number.isInteger(q)) return `${it.name}(${q}题×${it.mcqEach}分=${it.targetFloor}分)`;
      }
      return `${it.name}(${fmt(it.targetFloor)}分)`;
    });
    const ratio = safeTarget / maxS;
    const dropZeros = items.filter(it => it.targetFloor <= 0).map(it => `${it.name}(${it.maxScore}分)`);
    let dropText = ratio < 0.65 ? bp.dropLow : (ratio < 0.80 ? bp.dropMid : bp.dropHigh);
    if (ratio < 0.80 && dropZeros.length) dropText += `；暂舍：${dropZeros.slice(0, 2).join('、')}`;

    return {
      items,
      targetTotal: safeTarget,
      mustScoreFormulaText: parts.length ? `${parts.join(' + ')} = 锁定 ${safeTarget}+ 分` : `基础保底 = ${safeTarget}分`,
      strategicDropText: dropText,
      passCriteria: bp.passCriteria,
      focusPhases: bp.dailyFocusTemplates
    };
  }

  function buildSubjectScoreStrategyClient() {
    const p = artState.profile;
    const useDraft = Boolean(artState.builderDirty || !p || artState.customSubjectTargets || artState.customLessonsBySubject);
    if (!useDraft && p?.workloadBudget?.strategyTable?.rows?.length) {
      return p.workloadBudget.strategyTable;
    }
    const sched = computeSchedulePreviewFromInputs();
    const isPart = (useDraft ? sched.studyMode : (p?.studyMode || 'full_time')) === 'part_time';
    const subjects = useDraft ? getActivePlanSubjectsClient() : ((p?.selectedSubjects?.length ? p.selectedSubjects : getActiveComboSubjectsClient()));
    const safeDays = Math.max(1, Number(useDraft ? sched.studyDays : (p?.workloadBudget?.effectiveStudyDays || sched.studyDays || 142)));
    const totalLessons = isPart ? 0 : Math.max(0, Number(useDraft ? sched.offlineLessons : (p?.offlineLessonTotal || 0)));

    const rawBaseTotal = Number($('artBaselineScoreInput')?.value || p?.baselineTotalScore || 320);
    const estBase = estimateDefaultSubjectBaselinesClient(rawBaseTotal, subjects);
    const baseMap = {};
    let baseTotal = 0;
    for (const k of subjects) {
      const maxS = SUBJECT_MAX_SCORES[k] || 100;
      const v = Number.isFinite(Number(artState.subjectBaselines?.[k])) ? Number(artState.subjectBaselines[k]) : estBase[k];
      baseMap[k] = Math.max(0, Math.min(maxS, Math.round(v)));
      baseTotal += baseMap[k];
    }

    const rawTargetTotal = Number($('artTargetScoreInput')?.value || p?.currentTargetScore || Math.max(baseTotal + 40, 450));
    const maxPoss = subjects.reduce((s, k) => s + (SUBJECT_MAX_SCORES[k] || 100), 0);
    const desiredTarget = Math.max(baseTotal, Math.min(maxPoss, Math.round(rawTargetTotal)));

    const targetMap = {};
    const cTarg = artState.customSubjectTargets;
    if (cTarg && subjects.some(k => Number.isFinite(Number(cTarg[k])))) {
      for (const k of subjects) {
        const maxS = SUBJECT_MAX_SCORES[k] || 100;
        targetMap[k] = Number.isFinite(Number(cTarg[k])) ? Math.max(baseMap[k], Math.min(maxS, Math.round(Number(cTarg[k])))) : baseMap[k];
      }
    } else {
      const gap = Math.max(0, desiredTarget - baseTotal);
      const softCaps = {};
      const hardCaps = {};
      const rawT = {};
      let capSum = 0;
      const rw = {};
      let rwSum = 0;
      for (const k of subjects) {
        const maxS = SUBJECT_MAX_SCORES[k] || 100;
        const b = baseMap[k];
        let sc = Math.min(maxS - 2, b + 20);
        if (k === 'math') sc = desiredTarget <= 460 ? Math.min(maxS - 5, Math.max(b + 15, 76)) : (desiredTarget <= 525 ? Math.min(maxS - 5, Math.max(b + 25, Math.min(92, b + 56))) : Math.min(maxS - 4, 112));
        else if (k === 'phys') sc = Math.min(maxS - 4, Math.max(b + 12, desiredTarget <= 500 ? 66 : 82));
        else if (k === 'en') sc = Math.min(maxS - 5, Math.max(b + 20, desiredTarget <= 500 ? 102 : 122));
        else if (k === 'cn') sc = Math.min(maxS - 8, Math.max(b + 12, desiredTarget >= 530 ? 116 : 108));
        else sc = Math.min(maxS - 2, Math.max(b + 10, desiredTarget >= 540 ? 90 : (desiredTarget >= 490 ? 84 : 78)));
        sc = Math.max(b, sc);
        softCaps[k] = sc;
        hardCaps[k] = maxS;
        capSum += Math.max(0, sc - b);
        const ratio = b / maxS;
        rw[k] = Math.max(2, sc - b) * (CLIENT_GAIN_ROI[k] || 1.1) * (ratio < 0.35 ? 1.28 : (ratio < 0.50 ? 1.12 : 1.0));
        rwSum += rw[k];
      }
      const p1 = Math.min(gap, capSum);
      for (const k of subjects) rawT[k] = Math.min(softCaps[k], baseMap[k] + (rwSum > 0 ? p1 * (rw[k] / rwSum) : 0));
      let rem = Math.max(0, gap - p1);
      if (rem > 0) {
        const erSum = subjects.reduce((s, k) => s + Math.max(0, hardCaps[k] - rawT[k]), 0);
        if (erSum > 0) for (const k of subjects) rawT[k] += rem * (Math.max(0, hardCaps[k] - rawT[k]) / erSum);
      }
      Object.assign(targetMap, allocateIntTotalClient(rawT, baseMap, hardCaps, desiredTarget));
    }

    const totalNetHours = Number((safeDays * (isPart ? 2.5 : 10.5)).toFixed(1));
    const hScores = {};
    const lWeights = {};
    for (const k of subjects) {
      const b = baseMap[k];
      const gain = Math.max(0, targetMap[k] - b);
      const st = classifySubjectStrengthClient(k, b);
      const cm = st.level === 'critical' ? 1.38 : (st.level === 'weak' ? 1.20 : 1.0);
      const nf = (k === 'math' || k === 'phys') ? 1.45 : (k === 'en' ? 1.28 : 1.0);
      hScores[k] = Math.max(6, (gain * 1.5 + 8) * cm * (k === 'math' || k === 'en' ? 1.15 : 1.0));
      lWeights[k] = Math.max(2, (gain * 1.6 + 6) * cm * nf);
    }
    const hSum = Object.values(hScores).reduce((s, v) => s + v, 0) || 1;
    const hoursMap = {};
    let runH = 0;
    subjects.forEach((k, idx) => {
      if (idx === subjects.length - 1) hoursMap[k] = Number(Math.max(0, totalNetHours - runH).toFixed(1));
      else { hoursMap[k] = Number((totalNetHours * (hScores[k] / hSum)).toFixed(1)); runH += hoursMap[k]; }
    });

    const lessonsMap = {};
    const cLess = artState.customLessonsBySubject;
    if (isPart) {
      for (const k of subjects) lessonsMap[k] = 0;
    } else if (cLess && subjects.some(k => Number.isFinite(Number(cLess[k])))) {
      for (const k of subjects) lessonsMap[k] = Math.max(0, Math.min(safeDays, Math.trunc(Number(cLess[k] || 0))));
    } else if (totalLessons > 0) {
      const lwSum = Object.values(lWeights).reduce((s, v) => s + v, 0) || 1;
      const rawL = {}, mins = {}, maxs = {};
      for (const k of subjects) { rawL[k] = totalLessons * (lWeights[k] / lwSum); mins[k] = 0; maxs[k] = safeDays; }
      Object.assign(lessonsMap, allocateIntTotalClient(rawL, mins, maxs, totalLessons));
    } else {
      for (const k of subjects) lessonsMap[k] = 0;
    }

    const qDiag = computeTwoLayerDiagnosisClient(subjects, baseMap, targetMap);
    const hasCustomStarts = subjects.some(k => Object.keys(artState.studentQuestionStarts?.[k] || {}).length > 0);
    const hasCustomOverrides = subjects.some(k => Object.keys(artState.studentQuestionTargetOverrides?.[k] || {}).length > 0);
    const effBaseMap = hasCustomStarts ? { ...baseMap, ...qDiag.subjectBaselines } : baseMap;
    const effTargetMap = hasCustomOverrides ? { ...targetMap, ...qDiag.subjectTargets } : targetMap;
    const effBaseTotal = subjects.reduce((s, k) => s + Number(effBaseMap[k] || 0), 0);

    const remoteRowsMap = new Map((artState.liveStrategyTable?.rows || []).map(r => [r.subjectKey, r]));
    const lightSubjMap = new Map((artState.lightSummary?.subjects || []).map(s => [s.subjectKey, s]));
    const profStratMap = new Map((p?.workloadBudget?.strategyTable?.rows || []).map(r => [r.subjectKey, r]));

    const rows = subjects.map(k => {
      const maxS = SUBJECT_MAX_SCORES[k] || 100;
      const b = effBaseMap[k];
      const t = effTargetMap[k];
      const gain = Math.max(0, t - b);
      const st = classifySubjectStrengthClient(k, b);
      const pb = buildSubjectPaperBreakdownClient(k, t, b);
      const qSubj = qDiag.bySubject?.[k] || null;

      const rem = remoteRowsMap.get(k);
      const profR = profStratMap.get(k);
      const ls = lightSubjMap.get(k);
      const estRatio = Math.min(0.95, 0.72 + (t / maxS) * 0.25);
      const fallbackCoreCnt = ls ? Math.max(12, Math.round(Number(ls.totalNodes || 300) * estRatio)) : (profR?.coreNodeCount || 0);
      const coreNodeCount = (rem && rem.targetScore === t) ? rem.coreNodeCount : (profR && profR.targetScore === t ? profR.coreNodeCount : fallbackCoreCnt);
      const coreChapters = (rem?.coreChapters?.length ? rem.coreChapters : (profR?.coreChapters || []));
      const topNames = coreChapters.slice(0, 3).map(c => c.chapterTitle).join('、');
      const coreModulesSummary = (rem && rem.targetScore === t && rem.coreModulesSummary)
        ? rem.coreModulesSummary
        : (coreNodeCount > 0 ? `共锁定 ${coreNodeCount} 个必过关考点${topNames ? `：${topNames}` : ''}` : pb.focusPhases[0]?.replace(/^.*?·\s*/, '') || '核心基础过关模块');

      const less = lessonsMap[k] || 0;
      const hrs = hoursMap[k] || 0;
      return {
        subjectKey: k,
        subjectLabel: SUBJECT_LABELS[k] || k,
        maxScore: maxS,
        baselineScore: b,
        targetScore: t,
        gainScore: gain,
        strengthLevel: st.level,
        strengthTag: st.tag,
        strengthShortTag: st.shortTag,
        strengthBadgeCls: st.badgeCls,
        paperBreakdown: pb,
        questionPlan: qSubj,
        mustScoreFormulaText: qSubj?.mustPassFormulaText || pb.mustScoreFormulaText,
        coreNodeCount,
        coreChapters,
        coreModulesSummary,
        strategicDropText: qSubj?.droppedQuestionText || pb.strategicDropText,
        allocatedHours: hrs,
        offlineLessons: less,
        offlineHours: Number((less * 2).toFixed(1)),
        passCriteria: pb.passCriteria,
        focusPhases: pb.focusPhases
      };
    });

    const actualTargetTotal = rows.reduce((s, r) => s + r.targetScore, 0);
    const actualLessonsTotal = rows.reduce((s, r) => s + r.offlineLessons, 0);
    const critList = rows.filter(r => r.strengthLevel === 'critical' || r.strengthLevel === 'weak').map(r => `${r.subjectLabel}(${r.baselineScore}分)`);
    const mainList = rows.filter(r => r.strengthLevel === 'main' || r.strengthLevel === 'strong').map(r => `${r.subjectLabel}(${r.baselineScore}分)`);
    const gradParts = [];
    if (critList.length) gradParts.push(`待救火/追分弱科：${critList.join('、')}`);
    if (mainList.length) gradParts.push(`主力/保分学科：${mainList.join('、')}`);

    return {
      rows,
      totals: {
        maxScoreTotal: maxPoss,
        baselineTotal: effBaseTotal,
        targetTotal: actualTargetTotal,
        gainTotal: Math.max(0, actualTargetTotal - effBaseTotal),
        allocatedHoursTotal: Number(rows.reduce((s, r) => s + r.allocatedHours, 0).toFixed(1)),
        offlineLessons: actualLessonsTotal,
        offlineHours: Number((actualLessonsTotal * 2).toFixed(1)),
        coreNodeTotal: rows.reduce((s, r) => s + (r.coreNodeCount || 0), 0)
      },
      subjectBaselines: effBaseMap,
      targetMap: effTargetMap,
      lessonsBySubject: lessonsMap,
      questionDiagnosis: qDiag,
      gradientSummary: gradParts.join(' ｜ ') || '六科均衡推进冲刺'
    };
  }

  function renderSubjectBaselinesPanel() {
    const grid = $('artSubjectBaselinesGrid');
    const sumEl = $('artSubjectGradientSummary');
    const subjects = getActiveComboSubjectsClient();
    const rawBase = Number($('artBaselineScoreInput')?.value || 320);
    if (!artState.subjectBaselinesCustomized || subjects.some(k => !Number.isFinite(Number(artState.subjectBaselines?.[k])))) {
      artState.subjectBaselines = estimateDefaultSubjectBaselinesClient(rawBase, subjects);
    }
    const items = subjects.map(k => {
      const maxS = SUBJECT_MAX_SCORES[k] || 100;
      const val = Math.max(0, Math.min(maxS, Math.round(Number(artState.subjectBaselines?.[k] ?? 0))));
      artState.subjectBaselines[k] = val;
      const st = classifySubjectStrengthClient(k, val);
      return { k, label: SUBJECT_LABELS[k] || k, maxS, val, st };
    });

    if (sumEl) {
      const crit = items.filter(x => x.st.level === 'critical' || x.st.level === 'weak').map(x => `${x.label}${x.val}分`);
      const main = items.filter(x => x.st.level === 'main' || x.st.level === 'strong').map(x => `${x.label}${x.val}分`);
      const parts = [];
      if (crit.length) parts.push(`🚨 弱科重点提分：${crit.join(' / ')}`);
      if (main.length) parts.push(`💪 主力/优势学科：${main.join(' / ')}`);
      sumEl.textContent = parts.join(' ｜ ') || '已自动识别六科强弱梯度';
    }
    if (!grid) return;

    grid.innerHTML = items.map(({ k, label, maxS, val, st }) => `
      <div class="art-subj-base-card ${st.badgeCls}">
        <div class="art-subj-base-top">
          <span>${escHtml(label)} <small style="color:var(--muted); font-weight:500;">/${maxS}</small></span>
          <span class="art-subj-grad-pill ${st.badgeCls}">${escHtml(st.shortTag)}</span>
        </div>
        <input type="number" class="input art-subj-base-input" data-art-subj-base="${escHtml(k)}" min="0" max="${maxS}" value="${val}" style="padding:5px 8px; font-weight:700;" aria-label="${escHtml(label)}摸底基础分">
      </div>
    `).join('');
  }

  function toggleSubjectBaselinesPanel(forceOpen = null) {
    artState.subjectBaselinesOpen = forceOpen === null ? !artState.subjectBaselinesOpen : Boolean(forceOpen);
    const panel = $('artSubjectBaselinesPanel');
    const btn = $('artToggleSubjectScoresBtn');
    if (panel) panel.classList.toggle('hidden', !artState.subjectBaselinesOpen);
    if (btn) {
      btn.setAttribute('aria-expanded', artState.subjectBaselinesOpen ? 'true' : 'false');
      btn.textContent = artState.subjectBaselinesOpen ? '📊 收起各科基础分' : '📊 展开填写各科基础分';
    }
    if (artState.subjectBaselinesOpen) renderSubjectBaselinesPanel();
  }

  function renderSubjectTargetsBar() {
    const grid = $('artSubjectTargetsGrid');
    const subjects = getActiveComboSubjectsClient();
    const rawTarget = Number($('artTargetScoreInput')?.value || 400);
    const presetMap = getQuickTargetPresetClient(rawTarget, subjects);
    const useMap = (artState.customSubjectTargets && subjects.some(k => Number.isFinite(Number(artState.customSubjectTargets[k]))))
      ? artState.customSubjectTargets
      : (artState.profile?.workloadBudget?.strategyTable?.targetMap && !artState.builderDirty
        ? artState.profile.workloadBudget.strategyTable.targetMap
        : presetMap);
    artState.subjectTargets = Object.fromEntries(subjects.map(k => {
      const maxS = SUBJECT_MAX_SCORES[k] || 100;
      const b = Math.round(Number(artState.subjectBaselines?.[k] || 0));
      const v = Math.max(b, Math.min(maxS, Math.round(Number(useMap?.[k] ?? presetMap[k] ?? 60))));
      return [k, v];
    }));
    if (!grid) return;
    grid.innerHTML = subjects.map(k => {
      const maxS = SUBJECT_MAX_SCORES[k] || 100;
      const b = Math.round(Number(artState.subjectBaselines?.[k] || 0));
      const t = artState.subjectTargets[k] || b;
      const gain = Math.max(0, t - b);
      return `
        <div class="art-subj-base-card" style="border-color:#86EFAC; background:#FFFFFF;">
          <div class="art-subj-base-top">
            <span>${escHtml(SUBJECT_LABELS[k] || k)}目标 <small style="color:var(--muted);">/${maxS}</small></span>
            <span style="font-size:11px; color:#15803D; font-weight:700;">+${gain}</span>
          </div>
          <input type="number" class="input art-subj-target-input" data-art-subj-target="${escHtml(k)}" min="${b}" max="${maxS}" value="${t}" style="padding:5px 8px; font-weight:700; color:#0F766E;" aria-label="${escHtml(SUBJECT_LABELS[k] || k)}冲刺目标分">
        </div>
      `;
    }).join('');
  }

  function openQuestionDiagModal(subjectKey = '') {
    artState.qDiagModalOpen = true;
    const subjects = getActiveComboSubjectsClient();
    if (subjectKey && subjects.includes(subjectKey)) artState.qDiagActiveSubj = subjectKey;
    else if (!subjects.includes(artState.qDiagActiveSubj)) artState.qDiagActiveSubj = subjects.includes('cn') ? 'cn' : (subjects[0] || 'math');
    if ($('artDiagPaneQuestions')) {
      // 整页模式：直接切到独立页一 Tab 1，绝不弹遮罩弹窗
      if (artState.activeHomePage !== 'diagnose') {
        openHomePage('diagnose', { tab: 'questions', subjectKey: artState.qDiagActiveSubj });
        return;
      }
      switchPage1Tab('questions');
    } else {
      $('artQuestionDiagModalBackdrop')?.classList.remove('hidden');
    }
    renderQuestionDiagModal();
    ensureQuestionGraphLoaded(subjects);
  }

  function closeQuestionDiagModal() {
    artState.qDiagModalOpen = false;
    $('artQuestionDiagModalBackdrop')?.classList.add('hidden');
  }

  function renderQuestionDiagModal() {
    const container = $('artDiagPaneQuestions') || $('artQuestionDiagModalBackdrop');
    if (!container && !$('artQDiagSubjectTabs')) return;
    const subjects = getActiveComboSubjectsClient();
    if (!subjects.includes(artState.qDiagActiveSubj)) artState.qDiagActiveSubj = subjects[0] || 'math';

    const targetMap = (artState.customSubjectTargets && subjects.some(k => Number.isFinite(Number(artState.customSubjectTargets[k]))))
      ? artState.customSubjectTargets
      : getQuickTargetPresetClient(Number($('artTargetScoreInput')?.value || 400), subjects);
    const diag = computeTwoLayerDiagnosisClient(subjects, artState.subjectBaselines, targetMap);
    const sk = artState.qDiagActiveSubj;
    const cur = diag.bySubject[sk] || Object.values(diag.bySubject)[0];
    if (!cur) return;

    const gSum = $('artQDiagGlobalSummary');
    if (gSum) {
      gSum.textContent = `全科汇总：起步 ${diag.totals.startTotal} 分 → 第一层推荐 ${diag.totals.layer1TargetTotal} 分 → 个人微调目标 ${diag.totals.personalTargetTotal} 分（绿保底 ${diag.totals.greenSlots} · 黄抢分 ${diag.totals.yellowSlots} · 红攻克 ${diag.totals.redSlots} · 灰放弃 ${diag.totals.graySlots}）`;
    }

    const tabsEl = $('artQDiagSubjectTabs');
    if (tabsEl) {
      tabsEl.innerHTML = subjects.map(sKey => {
        const sub = diag.bySubject[sKey];
        const act = sKey === cur.subjectKey;
        return `<button type="button" class="art-qdiag-tab${act ? ' active' : ''}" data-art-qdiag-tab="${escHtml(sKey)}">${escHtml(sub.subjectLabel)}（${sub.startTotal}→${sub.personalTargetTotal}）</button>`;
      }).join('');
    }

    const tbEl = $('artQDiagToolbar');
    if (tbEl) {
      tbEl.innerHTML = `
        <div style="font-size:12.5px; color:var(--primary); font-weight:700;">
          ${escHtml(cur.subjectLabel)}（满分 ${cur.fullScore}）：当前起步 <strong>${cur.startTotal} 分</strong> ｜ 第一层标准 <strong>${cur.layer1TargetTotal} 分</strong> ｜ 个人目标 <strong style="color:#0F766E;">${cur.personalTargetTotal} 分</strong>
          <span style="margin-left:6px; font-weight:600;">🟢${cur.lampCounts.green} 🟡${cur.lampCounts.yellow} 🔴${cur.lampCounts.red} ⚪${cur.lampCounts.gray}</span>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap;">
          <button type="button" id="artQDiagPrefillBtn" class="btn btn-outline btn-sm">⚡ 按摸底分预填各题起步</button>
          <button type="button" id="artQDiagResetOverridesBtn" class="btn btn-outline btn-sm">↺ 恢复继承第一层目标</button>
        </div>
      `;
    }

    const bodyEl = $('artQDiagBody');
    if (bodyEl) {
      const unitStep = cur.subjectKey === 'en' ? '0.5' : '1';
      bodyEl.innerHTML = `
        <div class="art-qdiag-table-wrap">
          <table class="art-qdiag-table">
            <thead>
              <tr>
                <th>题号与历年高考常考知识点（点击章节直查对应 D1 考点）</th>
                <th style="width:155px;">当前起步得分（必填）</th>
                <th style="width:105px;">第一层推荐</th>
                <th style="width:190px;">个人目标得分 &amp; 自动判灯</th>
              </tr>
            </thead>
            <tbody>
              ${cur.questions.map(q => {
                const chapChips = (q.catalogChapters && q.catalogChapters.length ? q.catalogChapters : (q.catalogChapterIds || []).map(cid => ({ chapterId: cid, chapterTitle: cid })))
                  .map(c => `<button type="button" class="art-qdiag-chap-chip" data-art-qdiag-chapter="${escHtml(c.chapterId)}" data-art-qdiag-subj="${escHtml(cur.subjectKey)}" data-art-qdiag-chaptitle="${escHtml(c.chapterTitle || '')}">${escHtml(c.chapterTitle || c.chapterId)} ▸</button>`)
                  .join('');

                if (q.slots.length === 1) {
                  const sl = q.slots[0];
                  return `
                    <tr>
                      <td>
                        <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                          <strong style="color:var(--primary);">${escHtml(q.questionNo)}</strong>
                          <span class="badge badge-navy">满分 ${q.fullScore}分</span>
                          <span class="badge ${q.difficultyTier === '基础送分' ? 'badge-green' : (q.difficultyTier === '中档必争' ? 'badge-gold' : '')}">${escHtml(q.difficultyTier)}</span>
                        </div>
                        <div class="art-qdiag-kp-box"><strong>历年常考知识点：</strong>${escHtml(q.gaokaoKnowledgeTags)}</div>
                        ${chapChips ? `<div class="art-qdiag-chap-row">${chapChips}</div>` : ''}
                      </td>
                      <td>
                        <div style="display:flex; align-items:center; gap:4px;">
                          <input type="number" class="art-qdiag-inp" data-art-qdiag-start="${escHtml(sl.slotId)}" data-art-qdiag-max="${sl.fullScore}" min="0" max="${sl.fullScore}" step="${unitStep}" value="${sl.startScore}">
                          <button type="button" class="art-qdiag-mini-chip" data-art-qdiag-qstart="${escHtml(sl.slotId)}" data-val="0">0</button>
                          <button type="button" class="art-qdiag-mini-chip" data-art-qdiag-qstart="${escHtml(sl.slotId)}" data-val="${sl.fullScore}">满</button>
                        </div>
                      </td>
                      <td><strong>${sl.layer1Target} 分</strong></td>
                      <td>
                        <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                          <input type="number" class="art-qdiag-inp" data-art-qdiag-target="${escHtml(sl.slotId)}" data-art-qdiag-max="${sl.fullScore}" min="0" max="${sl.fullScore}" step="${unitStep}" value="${sl.personalTarget}">
                          <span class="art-qdiag-lamp ${sl.cls}">${sl.icon} ${escHtml(sl.tag)}</span>
                          <span style="font-size:10.5px; color:${sl.isOverridden ? '#B45309' : '#64748B'};">${sl.isOverridden ? '已微调' : '继承'}</span>
                        </div>
                      </td>
                    </tr>
                  `;
                }

                return `
                  <tr>
                    <td colspan="4" style="background:#F1F5F9;">
                      <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                        <div>
                          <strong style="color:var(--primary);">${escHtml(q.questionNo)}</strong>
                          <span class="badge badge-navy" style="margin-left:6px;">整题满分 ${q.fullScore}分</span>
                          <span style="margin-left:8px; font-size:12px; color:#334155;"><strong>历年常考：</strong>${escHtml(q.gaokaoKnowledgeTags)}</span>
                        </div>
                        <span style="font-size:12px; font-weight:700; color:var(--primary);">本题小计：${q.startScore} → ${q.personalTarget} 分</span>
                      </div>
                      ${chapChips ? `<div class="art-qdiag-chap-row">${chapChips}</div>` : ''}
                    </td>
                  </tr>
                  ${q.slots.map(sl => `
                    <tr class="art-qdiag-subrow">
                      <td style="padding-left:24px;">
                        <span style="color:#475569; font-weight:700;">↳ ${escHtml(sl.subLabel)}</span>
                        <span class="badge" style="margin-left:6px; background:#E2E8F0; color:#334155;">${sl.fullScore}分 · ${escHtml(sl.difficultyTier)}</span>
                      </td>
                      <td>
                        <div style="display:flex; align-items:center; gap:4px;">
                          <input type="number" class="art-qdiag-inp" data-art-qdiag-start="${escHtml(sl.slotId)}" data-art-qdiag-max="${sl.fullScore}" min="0" max="${sl.fullScore}" step="${unitStep}" value="${sl.startScore}">
                          <button type="button" class="art-qdiag-mini-chip" data-art-qdiag-qstart="${escHtml(sl.slotId)}" data-val="0">0</button>
                          <button type="button" class="art-qdiag-mini-chip" data-art-qdiag-qstart="${escHtml(sl.slotId)}" data-val="${sl.fullScore}">满</button>
                        </div>
                      </td>
                      <td><strong>${sl.layer1Target} 分</strong></td>
                      <td>
                        <div style="display:flex; align-items:center; gap:5px; flex-wrap:wrap;">
                          <input type="number" class="art-qdiag-inp" data-art-qdiag-target="${escHtml(sl.slotId)}" data-art-qdiag-max="${sl.fullScore}" min="0" max="${sl.fullScore}" step="${unitStep}" value="${sl.personalTarget}">
                          <span class="art-qdiag-lamp ${sl.cls}">${sl.icon} ${escHtml(sl.tag)}</span>
                          <span style="font-size:10.5px; color:${sl.isOverridden ? '#B45309' : '#64748B'};">${sl.isOverridden ? '已微调' : '继承'}</span>
                        </div>
                      </td>
                    </tr>
                  `).join('')}
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      `;
    }

    const footEl = $('artQDiagFooterSummary');
    if (footEl) {
      footEl.textContent = `总分守恒：六科起步合计 ${diag.totals.startTotal} 分 → 个人冲刺目标合计 ${diag.totals.personalTargetTotal} 分（净提分 +${diag.totals.gainTotal} 分）`;
    }
  }

  async function applyQuestionDiagAndSync() {
    const subjects = getActiveComboSubjectsClient();
    const targetMap = (artState.customSubjectTargets && subjects.some(k => Number.isFinite(Number(artState.customSubjectTargets[k]))))
      ? artState.customSubjectTargets
      : getQuickTargetPresetClient(Number($('artTargetScoreInput')?.value || 400), subjects);
    const diag = computeTwoLayerDiagnosisClient(subjects, artState.subjectBaselines, targetMap);

    artState.subjectBaselines = { ...diag.subjectBaselines };
    artState.subjectBaselinesCustomized = true;
    artState.customSubjectTargets = { ...diag.subjectTargets };
    if ($('artBaselineScoreInput')) $('artBaselineScoreInput').value = String(Math.round(diag.totals.startTotal));
    if ($('artTargetScoreInput')) $('artTargetScoreInput').value = String(Math.round(diag.totals.personalTargetTotal));

    closeQuestionDiagModal();
    renderSubjectBaselinesPanel();
    renderSubjectTargetsBar();
    artState.builderDirty = true;
    updateTierPreview();
    await generatePlan({ keepBuilderOpen: true });
  }

  function scheduleRemoteStrategyPreview() {
    clearTimeout(artState.strategyPreviewTimer);
    if (typeof fetch !== 'function') return;
    artState.strategyPreviewTimer = setTimeout(async () => {
      try {
        const sched = computeSchedulePreviewFromInputs();
        const res = await apiCall('/api/v1/art-sprint/strategy/preview', {
          method: 'POST',
          body: {
            baselineTotalScore: Number($('artBaselineScoreInput')?.value || 320),
            targetTotalScore: Number($('artTargetScoreInput')?.value || 400),
            subjectCombo: $('artComboSelect')?.value || '政史地',
            selectedSubjects: getActivePlanSubjectsClient(),
            studyMode: sched.studyMode,
            effectiveStudyDays: sched.studyDays,
            offlineLessonTotal: sched.offlineLessons,
            subjectBaselines: artState.subjectBaselines,
            customSubjectTargets: artState.customSubjectTargets || undefined,
            customLessonsBySubject: artState.customLessonsBySubject || undefined,
            studentQuestionStarts: artState.studentQuestionStarts,
            studentQuestionTargetOverrides: artState.studentQuestionTargetOverrides,
            nodeMastery: artState.draftMastery
          }
        });
        if (res?.ok && res.strategyTable) {
          artState.liveStrategyTable = res.strategyTable;
          renderStrategySummaryCard();
        }
      } catch (_) {}
    }, 180);
  }

  function computeSchedulePreviewFromInputs() {
    const mode = artState.studyMode === 'part_time' ? 'part_time' : 'full_time';
    const combo = $('artComboSelect')?.value || '政史地';
    if (mode === 'full_time') {
      const startIso = $('artStartDateInput')?.value || '2026-12-01';
      const endIso = $('artEndDateInput')?.value || '2027-05-31';
      const span = Math.max(11, Math.min(220, diffDaysIso(startIso, endIso) + 1));
      const mondayEl = $('artMondayRestCheck');
      const restMondays = mondayEl ? Boolean(mondayEl.checked) : true;
      let studyDays = 0;
      let mockDays = 0;
      let restDays = 0;
      let streak = 0;
      for (let i = 0; i < span; i++) {
        const iso = addDaysIso(startIso, i);
        const sm = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
        const d = sm ? new Date(Date.UTC(+sm[1], +sm[2] - 1, +sm[3])) : new Date();
        const wd = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
        if (restMondays && wd === 1) { restDays += 1; continue; }
        if (streak > 0 && streak % 10 === 0) {
          streak = 0;
          mockDays += 1;
          continue;
        }
        streak += 1;
        studyDays += 1;
      }
      studyDays = Math.max(1, studyDays);
      const rawVal = $('artOfflineLessonsInput')?.value;
      const rawN = rawVal === undefined ? 60 : (String(rawVal).trim() === '' ? 0 : Number(rawVal));
      const requested = Number.isFinite(rawN) ? Math.max(0, Math.min(450, Math.trunc(rawN))) : 0;
      const offlineLessons = Math.min(requested, studyDays * 3);
      return {
        studyMode: 'full_time',
        subjectCombo: combo,
        studyDays,
        mockDays,
        restDays,
        offlineLessons,
        avgSat: 92.5,
        totalCalendarDays: span
      };
    }

    const startIso = $('artPartStartDateInput')?.value || todayShanghaiIso();
    const span = Math.max(14, Math.min(220, Math.trunc(Number($('artPartSpanInput')?.value || 60))));
    const checkedWeekdays = [...document.querySelectorAll('#artWeekdayChips input:checked')].map(el => Number(el.value)).filter(w => w >= 1 && w <= 7);
    const weekdaySet = new Set(checkedWeekdays.length ? checkedWeekdays : [1, 3, 5, 6]);
    let studyDays = 0;
    let mockDays = 0;
    let streak = 0;
    for (let i = 0; i < span && (studyDays + mockDays) < 220; i++) {
      const iso = addDaysIso(startIso, i);
      const sm = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const d = sm ? new Date(Date.UTC(+sm[1], +sm[2] - 1, +sm[3])) : new Date();
      const wd = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
      if (!weekdaySet.has(wd)) continue;
      if (streak > 0 && streak % 12 === 0) {
        streak = 0;
        mockDays += 1;
      } else {
        streak += 1;
        studyDays += 1;
      }
    }
    return {
      studyMode: 'part_time',
      subjectCombo: combo,
      studyDays: Math.max(1, studyDays),
      mockDays,
      restDays: 0,
      offlineLessons: 0,
      avgSat: 90,
      totalCalendarDays: span
    };
  }

  async function apiCall(path, options = {}) {
    const code = getSessionAccessCode();
    const headers = {
      ...(code ? { 'X-Paper-Access-Code': code } : {}),
      ...(options.body ? { 'Content-Type': 'application/json' } : {})
    };
    const res = await fetch(path, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined
    });
    const text = await res.text();
    let data = {};
    try { data = JSON.parse(text); } catch (_) { data = { raw: text }; }
    if (!res.ok) {
      const error = new Error(data?.message || (data?.code === 'TRIAL_EXHAUSTED'
        ? window.MrxuTrialAccess?.notice?.(data.subject) : data?.error) || `请求失败 (${res.status})`);
      error.status = res.status;
      error.code = data?.code || data?.error || '';
      error.data = data;
      throw error;
    }
    if (res.headers?.get('X-Mrxu-Trial') === '1') data.trial = true;
    return data;
  }

  function isEscapedClientAt(src, idx) {
    let slashCount = 0;
    for (let i = idx - 1; i >= 0 && src[i] === '\\'; i--) slashCount += 1;
    return slashCount % 2 === 1;
  }

  function isLikelyCurrencyClientAt(src, dollarIdx) {
    const after = src.slice(dollarIdx + 1);
    if (!/^\s*\d/.test(after)) return false;
    if (!/^(\d+(?:,\d{3})*(?:\.\d+)?)(?=[\s.,;!?):）\]，。；！？]|$)/.test(after)) return false;
    let nextDollar = -1;
    for (let i = dollarIdx + 1; i < src.length; i++) {
      if (src[i] === '\n' && src[i + 1] === '\n') break;
      if (src[i] === '$' && !isEscapedClientAt(src, i)) { nextDollar = i; break; }
    }
    if (nextDollar === -1) return true;
    const between = src.slice(dollarIdx + 1, nextDollar);
    if (/[\\^_{}=<>+*/|]/.test(between)) return false;
    if (between.length > 24 && /\s+[A-Za-z\u4e00-\u9fff]/.test(between)) return true;
    return false;
  }

  function tokenizeMathSegmentsClient(value) {
    const source = String(value ?? '');
    if (!source) return [];
    const parts = [];
    const openers = /\$\$?|\\\(|\\\[/g;
    const closers = { '$$': '$$', '$': '$', '\\(': '\\)', '\\[': '\\]' };
    let cursor = 0;
    for (let match; (match = openers.exec(source));) {
      if (match.index < cursor) { openers.lastIndex = cursor; continue; }
      if (isEscapedClientAt(source, match.index)) continue;
      const open = match[0];
      if (open === '$' && isLikelyCurrencyClientAt(source, match.index)) continue;
      const close = closers[open];
      const bodyStart = match.index + open.length;
      let depth = 0;
      let matchedEnd = -1;
      for (let i = bodyStart; i < source.length; i++) {
        if (open === '$' && source[i] === '\n' && source[i + 1] === '\n') break;
        if (!depth && source.startsWith(close, i)) {
          if (close === '$' && isEscapedClientAt(source, i)) continue;
          if (i > bodyStart) matchedEnd = i + close.length;
          break;
        }
        if (source[i] === '\\') i += 1;
        else if (source[i] === '{') depth += 1;
        else if (source[i] === '}' && depth > 0) depth -= 1;
      }
      if (matchedEnd !== -1) {
        if (cursor < match.index) parts.push({ text: source.slice(cursor, match.index), isMath: false });
        parts.push({ text: source.slice(match.index, matchedEnd), isMath: true });
        cursor = matchedEnd;
        openers.lastIndex = matchedEnd;
      }
    }
    if (cursor < source.length) parts.push({ text: source.slice(cursor), isMath: false });
    return parts;
  }

  function protectMathBlocksClient(text) {
    const segs = tokenizeMathSegmentsClient(text);
    const blocks = [];
    const protectedText = segs.map(seg => {
      if (!seg.isMath) return seg.text;
      const idx = blocks.length;
      blocks.push(seg.text);
      return `@@MATH_${idx}@@`;
    }).join('');
    return { protectedText, blocks };
  }

  function restoreMathBlocksClient(text, blocks = []) {
    const src = String(text ?? '');
    if (!Array.isArray(blocks) || !blocks.length) return src;
    return src.replace(/@@MATH_(\d+)@@/g, (full, idxStr) => {
      const idx = Number(idxStr);
      return (idx >= 0 && idx < blocks.length) ? blocks[idx] : full;
    });
  }

  function safeSlicePreservingMathClient(text, maxLen = 180, suffix = '') {
    const src = String(text ?? '');
    const limit = Math.max(0, Number(maxLen || 0));
    if (!src || src.length <= limit) return src;
    const segs = tokenizeMathSegmentsClient(src);
    let out = '';
    let truncated = false;
    for (const seg of segs) {
      if (out.length + seg.text.length <= limit) { out += seg.text; continue; }
      if (seg.isMath) {
        if (!out.trim() && seg.text.length <= limit + 32) { out += seg.text; }
        else { truncated = true; break; }
      } else {
        const remain = Math.max(0, limit - out.length);
        if (remain > 0) out += seg.text.slice(0, remain);
        truncated = true;
        break;
      }
    }
    if (!truncated && out.length >= src.length) return src;
    const cleaned = out.replace(/\\+$/, '').trimEnd();
    return suffix ? `${cleaned}${suffix}` : cleaned;
  }

  const EXPOSED_LATEX_CMD_CLIENT_RE = /\\(?:iff\b|implies\b|impliedby\b|frac\b|dfrac\b|tfrac\b|sqrt\b|text\s*\{|mathrm\s*\{|mathbf\s*\{|mathbb\s*\{|leq\b|le\b|geq\b|ge\b|neq\b|ne\b|notin\b|in\b|nsubseteq\b|subseteq\b|subset\b|supseteq\b|supset\b|cup\b|cap\b|complement\b|varnothing\b|emptyset\b|cdot\b|times\b|div\b|pm\b|mp\b|infty\b|forall\b|exists\b|Rightarrow\b|Leftrightarrow\b|Longrightarrow\b|Longleftrightarrow\b|to\b|rightarrow\b|leftarrow\b|mapsto\b|alpha\b|beta\b|gamma\b|delta\b|theta\b|lambda\b|mu\b|pi\b|sigma\b|varphi\b|phi\b|omega\b|Delta\b|Sigma\b|Omega\b|sum\b|prod\b|int\b|left\b|right\b|mid\b|quad\b|qquad\b|circ\b|perp\b|parallel\b|angle\b|triangle\b|sin\b|cos\b|tan\b|ln\b|lg\b|log\b|\{|\})/;

  function hasBalancedBracesClient(s) {
    let depth = 0;
    for (let i = 0; i < s.length; i++) {
      if (s[i] === '\\' && (s[i + 1] === '{' || s[i + 1] === '}')) { i += 1; continue; }
      if (s[i] === '{') depth += 1;
      else if (s[i] === '}') { depth -= 1; if (depth < 0) return false; }
    }
    return depth === 0;
  }

  function hasBrokenLatexOrOddDollarClient(text) {
    const src = String(text ?? '');
    if (!src) return false;
    for (const seg of tokenizeMathSegmentsClient(src)) {
      if (seg.isMath) continue;
      const cleaned = seg.text
        .replace(/\\\$/g, '')
        .replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)(?=[^\\^_{}=<>+*/|A-Za-z]|$)/g, '$1');
      if (cleaned.includes('$') || EXPOSED_LATEX_CMD_CLIENT_RE.test(cleaned)) return true;
    }
    return false;
  }

  function wrapExposedLatexSpansClient(text) {
    const src = String(text || '');
    let out = '';
    let i = 0;
    while (i < src.length) {
      const blankM = src.slice(i).match(/^(?:（\d+）_{4,}|_{4,})/);
      if (blankM) { out += blankM[0]; i += blankM[0].length; continue; }
      const sub = src.slice(i);
      const cmdM = sub.match(EXPOSED_LATEX_CMD_CLIENT_RE);
      if (!cmdM) { out += sub; break; }
      const cmdPos = i + cmdM.index;
      let spanStart = cmdPos;
      let bDepth = 0;
      while (spanStart > i) {
        const ch = src[spanStart - 1];
        if (ch === '\n' || /[：:。；！？【】（()\u4e00-\u9fff]/.test(ch)) {
          if (ch === '(' && spanStart - 2 >= i && /[A-Za-z0-9\s]/.test(src[spanStart - 2])) { spanStart -= 1; continue; }
          break;
        }
        if (ch === '}') bDepth += 1;
        else if (ch === '{' && bDepth > 0) bDepth -= 1;
        if (bDepth === 0 && /[，,;；]/.test(ch)) break;
        spanStart -= 1;
      }
      while (spanStart < cmdPos && /\s/.test(src[spanStart])) spanStart += 1;
      if (spanStart < i) spanStart = i;
      out += src.slice(i, spanStart);
      let spanEnd = cmdPos;
      let braceDepth = 0;
      while (spanEnd < src.length) {
        if (braceDepth === 0 && /^(?:（\d+）_{4,}|_{4,})/.test(src.slice(spanEnd))) break;
        const ch = src[spanEnd];
        if (ch === '\\') { spanEnd += 2; continue; }
        if (ch === '{') { braceDepth += 1; spanEnd += 1; continue; }
        if (ch === '}' && braceDepth > 0) { braceDepth -= 1; spanEnd += 1; continue; }
        if (braceDepth === 0) {
          if (ch === '\n' || /[。；！？【】\u4e00-\u9fff]/.test(ch)) break;
          if ((ch === '，' || ch === '；') && spanEnd + 1 < src.length && /[\u4e00-\u9fff]/.test(src[spanEnd + 1])) break;
        }
        spanEnd += 1;
      }
      while (spanEnd > spanStart && /[\s,，]/.test(src[spanEnd - 1])) spanEnd -= 1;
      const expr = src.slice(spanStart, spanEnd).trim();
      if (expr) out += `$${expr}$`;
      i = spanEnd;
    }
    return out;
  }

  function sanitizeBrokenLatexTextClient(text, { mode = 'display' } = {}) {
    let s = String(text ?? '');
    if (!s) return '';
    s = s.replace(/(（\d+）_{4,}|_{4,})([^\n（$]{1,160}?)\$/g, (full, blank, tail, offset, whole) => {
      if (offset + blank.length + tail.length > 0 && isEscapedClientAt(whole, offset + blank.length + tail.length)) return full;
      const hasCjkProse = /[\u4e00-\u9fff]{2,}/.test(tail.replace(/\\text\{[^}]*\}/g, ''));
      const hasBrokenToken = /\\|\{|\}|[=<>+\-*/^_]|^\s*[,，})\]]/.test(tail);
      return (!hasCjkProse && hasBrokenToken) ? blank : full;
    });
    s = s.replace(/\$([^\n$]{1,140}?)(（\d+）_{4,}|_{4,})/g, (full, head, blank, offset, whole) => {
      if (isEscapedClientAt(whole, offset)) return full;
      const hasCjkProse = /[\u4e00-\u9fff]{2,}/.test(head.replace(/\\text\{[^}]*\}/g, ''));
      const hasBrokenToken = /\\|\{|\}|[=<>+\-*/^_]/.test(head);
      return (!hasCjkProse && hasBrokenToken) ? blank : full;
    });

    return tokenizeMathSegmentsClient(s).map(seg => {
      if (seg.isMath) return seg.text;
      let t = seg.text;
      if (!t) return t;
      t = t.replace(/\$(?:\\?[A-Za-z0-9{}_^]{0,8})?$/g, (m, off, str) => {
        if (isEscapedClientAt(str, off)) return m;
        if (/^\$\d+(?:\.\d+)?$/.test(m) && !/[\\{}]/.test(m)) return m;
        return mode === 'cloze' ? '__________' : '';
      });
      t = t.replace(/(^|[\s：:，,；;（(\u4e00-\u9fff])\$([^\n$]+)$/, (full, pre, body) => {
        if (/^\d+(?:[.,]\d+)?(?:\s|$|[.,;!?)])/.test(body) && !EXPOSED_LATEX_CMD_CLIENT_RE.test(body)) return full;
        const trimmed = body.replace(/[，。；！？、]+$/, '');
        const trail = body.slice(trimmed.length);
        if (trimmed && hasBalancedBracesClient(trimmed) && !/^\s*[,，]/.test(trimmed)) return `${pre}$${trimmed}$${trail}`;
        return mode === 'cloze' ? `${pre}__________${trail}` : `${pre}${trimmed.replace(/^\s*[,，]+\s*/, '')}${trail}`;
      });
      t = t.replace(/([^\n$]{1,160})\$(?=$|[\s，。；！？、）)\n])/g, (full, body, offset, str) => {
        if (isEscapedClientAt(str, offset + body.length)) return full;
        if (/^\d/.test(body) && !EXPOSED_LATEX_CMD_CLIENT_RE.test(body)) return full;
        const mLead = body.match(/^([\s\S]*?[\u4e00-\u9fff：:。；！？（(]\s*)?([^\u4e00-\u9fff\n：:。；！？（$]+)$/);
        const prefix = mLead && mLead[1] ? mLead[1] : '';
        const expr = (mLead && mLead[2] ? mLead[2] : body).trim();
        if (!expr) return prefix;
        if (EXPOSED_LATEX_CMD_CLIENT_RE.test(expr) || /[=<>^_{}]/.test(expr)) {
          if (hasBalancedBracesClient(expr) && !/^[,，}\]]/.test(expr)) return `${prefix}$${expr}$`;
          return mode === 'cloze' ? `${prefix}__________` : `${prefix}${expr.replace(/^[,，}\]\s]+/, '')}`;
        }
        return `${prefix}${expr}`;
      });
      t = t.replace(/\$(?!\d)/g, (m, off, str) => (isEscapedClientAt(str, off) ? m : ''));
      if (EXPOSED_LATEX_CMD_CLIENT_RE.test(t)) t = wrapExposedLatexSpansClient(t);
      return t;
    }).join('');
  }

  function renderMath(el, retryCount = 0) {
    if (!el) return;
    if (typeof window.renderMathInElement === 'function') {
      try {
        window.renderMathInElement(el, {
          delimiters: [
            { left: '$$', right: '$$', display: true },
            { left: '$', right: '$', display: false },
            { left: '\\(', right: '\\)', display: false },
            { left: '\\[', right: '\\]', display: true }
          ],
          throwOnError: false,
          strict: false,
          ignoredTags: ['script', 'noscript', 'style', 'textarea', 'pre', 'code']
        });
      } catch (_) {}
      return;
    }
    if (retryCount < 10) {
      setTimeout(() => renderMath(el, retryCount + 1), 220);
    }
  }

  function computeEffectiveStudyDaysFromInputs() {
    const startIso = $('artStartDateInput')?.value || '2026-12-01';
    const endIso = $('artEndDateInput')?.value || '2027-05-31';
    const span = Math.max(11, Math.min(220, diffDaysIso(startIso, endIso) + 1));
    const mondayEl = $('artMondayRestCheck');
    const restMondays = mondayEl ? Boolean(mondayEl.checked) : true;
    let studyDays = 0;
    let streak = 0;
    for (let i = 0; i < span; i++) {
      const iso = addDaysIso(startIso, i);
      const sm = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
      const d = sm ? new Date(Date.UTC(+sm[1], +sm[2] - 1, +sm[3])) : new Date();
      const wd = d.getUTCDay() === 0 ? 7 : d.getUTCDay();
      if (restMondays && wd === 1) continue;
      if (streak > 0 && streak % 10 === 0) {
        streak = 0;
        continue;
      }
      streak += 1;
      studyDays += 1;
    }
    return Math.max(1, studyDays);
  }

  function updateLessonHintPreview() {
    const hint = $('artLessonHintText');
    if (!hint) return;
    const score = Number($('artBaselineScoreInput')?.value || 320);
    const refLessons = classifyTierClient(score).suggested;
    const rawVal = $('artOfflineLessonsInput')?.value;
    const rawN = rawVal === undefined ? 60 : (String(rawVal).trim() === '' ? 0 : Number(rawVal));
    const N = Number.isFinite(rawN) ? Math.max(0, Math.min(450, Math.trunc(rawN))) : 0;
    const D = computeEffectiveStudyDaysFromInputs();
    const totalHours = N * 2;
    const avgOfflineHours = Math.min(10.5, Math.max(0, Number((totalHours / D).toFixed(1))));
    const avgSelfHours = Number(Math.max(0, 10.5 - avgOfflineHours).toFixed(1));

    if (N >= 160) {
      hint.textContent = `当前已设：${N} 节（共 ${totalHours}h） | 优先按每天 4 小时线下课（2节×2h，绝不同科） + 6.5 小时自主任务排程（本分档参考：${refLessons} 节）`;
    } else {
      hint.textContent = `当前已设：${N} 节（共 ${totalHours}h） | 折合日均 ${avgOfflineHours.toFixed(1)}h 线下课 + ${avgSelfHours.toFixed(1)}h 自主任务排程（本分档参考：${refLessons} 节）`;
    }
  }

  function syncBuilderLessonInputsFromProfile(profile) {
    if (!profile || typeof profile !== 'object') return;
    if ($('artDisplayNameInput') && profile.displayName) {
      $('artDisplayNameInput').value = profile.displayName;
    }
    if ($('artBaselineScoreInput') && Number(profile.baselineTotalScore) > 0) {
      $('artBaselineScoreInput').value = String(Math.round(Number(profile.baselineTotalScore)));
    }
    const targetVal = Number(profile.currentTargetScore || profile.targetTotalScore || 0);
    if ($('artTargetScoreInput') && targetVal > 0) {
      $('artTargetScoreInput').value = String(Math.round(targetVal));
    }
    if ($('artComboSelect') && profile.subjectCombo) {
      $('artComboSelect').value = profile.subjectCombo;
    }
    const mode = profile.studyMode === 'part_time' ? 'part_time' : 'full_time';
    syncModeCards(mode, { fromProfile: true });
    if (mode === 'full_time') {
      if ($('artOfflineLessonsInput') && profile.offlineLessonTotal !== undefined) {
        $('artOfflineLessonsInput').value = String(Math.max(0, Math.min(450, Math.trunc(Number(profile.offlineLessonTotal || 0)))));
      }
      if ($('artStartDateInput') && profile.startDate) $('artStartDateInput').value = profile.startDate;
      const endDate = profile.endDate || profile.examDate;
      if ($('artEndDateInput') && endDate) $('artEndDateInput').value = endDate;
      const totalDays = profile.totalPlannedDays || profile.totalDays;
      if ($('artTotalDaysInput') && totalDays) $('artTotalDaysInput').value = String(totalDays);
      if ($('artMondayRestCheck') && profile.mondayRestEnabled !== undefined) {
        $('artMondayRestCheck').checked = Boolean(profile.mondayRestEnabled);
      }
    } else {
      if ($('artPartStartDateInput') && profile.startDate) $('artPartStartDateInput').value = profile.startDate;
      const spanFromDates = (profile.startDate && profile.endDate) ? (diffDaysIso(profile.startDate, profile.endDate) + 1) : 0;
      const partSpan = spanFromDates > 0 ? spanFromDates : Number(profile.totalPlannedDays || 60);
      if ($('artPartSpanInput') && partSpan > 0) $('artPartSpanInput').value = String(Math.max(14, Math.min(220, Math.trunc(partSpan))));
      const selWrap = $('artSubjectCheckChips');
      if (selWrap && Array.isArray(profile.selectedSubjects) && profile.selectedSubjects.length) {
        const allow = new Set(profile.selectedSubjects);
        selWrap.querySelectorAll('input[type="checkbox"]').forEach(cb => { cb.checked = allow.has(cb.value); });
      }
    }
    artState.builderDirty = false;
    const subjects = getActiveComboSubjectsClient();
    const profBase = profile.subjectBaselines && typeof profile.subjectBaselines === 'object' ? profile.subjectBaselines : {};
    const hasProfBase = subjects.some(k => Number.isFinite(Number(profBase[k])));
    artState.subjectBaselines = hasProfBase
      ? Object.fromEntries(subjects.map(k => [k, Math.max(0, Math.min(SUBJECT_MAX_SCORES[k] || 100, Math.round(Number(profBase[k] || 0))))]))
      : estimateDefaultSubjectBaselinesClient(profile.baselineTotalScore || 320, subjects);
    artState.subjectBaselinesCustomized = hasProfBase;
    artState.customSubjectTargets = null;
    artState.customLessonsBySubject = null;
    artState.studentQuestionStarts = profile.workloadBudget?.studentQuestionStarts
      ? JSON.parse(JSON.stringify(profile.workloadBudget.studentQuestionStarts))
      : {};
    artState.studentQuestionTargetOverrides = profile.workloadBudget?.studentQuestionTargetOverrides
      ? JSON.parse(JSON.stringify(profile.workloadBudget.studentQuestionTargetOverrides))
      : {};
    artState.liveStrategyTable = profile.workloadBudget?.strategyTable || null;
    renderSubjectBaselinesPanel();
    renderSubjectTargetsBar();
    updateTierPreview();
  }

  function buildCatalogDirtyBannerHtml(totalNodes = 2467) {
    if (!artState.builderDirty || !artState.profile) return '';
    const rawBase = Number($('artBaselineScoreInput')?.value || artState.profile.baselineTotalScore || 320);
    const draftBase = Math.max(0, Math.min(750, Math.round(rawBase)));
    const rawTarget = Number($('artTargetScoreInput')?.value || artState.profile.currentTargetScore || Math.max(draftBase + 30, 400));
    const draftTarget = Math.max(draftBase, Math.min(750, Math.round(rawTarget)));
    const totalText = Math.max(1, Math.trunc(Number(totalNodes || 2467))).toLocaleString('en-US');
    return `
      <div id="artLtDirtyBanner" class="art-lt-dirty-banner" role="status">
        <span class="art-lt-dirty-badge">实时预览 · 未保存</span>
        <span>⚠️ 定档参数已调整（${draftBase} → ${draftTarget} 分），点击“生成/更新冲刺方案”后将自动重算全部 ${totalText} 个考点灯色与排期</span>
      </div>
    `;
  }

  function syncCatalogDirtyBanner() {
    if (!artState.profile) return;
    const totalNodes = artState.lightSummary?.totals?.totalNodes || 2467;
    const slot = $('artLtDirtyBannerSlot');
    if (slot) {
      slot.innerHTML = buildCatalogDirtyBannerHtml(totalNodes);
      return;
    }
    if ($('artCatalogProgressCard') && artState.lightSummary && artState.lightSummaryProfileId === artState.profile.profileId) {
      renderCatalogProgressCard();
    }
  }

  function updateTierPreview() {
    const score = Number($('artBaselineScoreInput')?.value || 320);
    const targetVal = Number($('artTargetScoreInput')?.value || 0);
    const info = classifyTierClient(score);
    const mix = computeDynamicDifficultyMixClient(score, targetVal > 0 ? targetVal : null);
    const mixText = formatDifficultyMixText(mix);
    const badge = $('artLiveTierBadge');
    const banner = $('artTierMixBanner');
    if (badge) badge.textContent = info.label;
    if (banner) {
      const targetPart = targetVal > 0 ? `（摸底 ${Math.round(score)} 分 → 目标 ${Math.round(targetVal)} 分）` : '';
      banner.innerHTML = `当前定档：<strong>${escHtml(info.label)}</strong>${escHtml(targetPart)} · 难度配比：<strong>${escHtml(mixText)}</strong>。`;
    }
    const comboSubjs = getActiveComboSubjectsClient();
    if (!artState.subjectBaselinesCustomized || comboSubjs.some(k => !Number.isFinite(Number(artState.subjectBaselines?.[k])))) {
      artState.subjectBaselines = estimateDefaultSubjectBaselinesClient(score, comboSubjs);
    }
    renderSubjectBaselinesPanel();
    renderSubjectTargetsBar();
    updateLessonHintPreview();
    if (artState.profile || artState.builderDirty) {
      renderKpiStrip();
      renderStrategySummaryCard();
      scheduleRemoteStrategyPreview();
    }
    syncCatalogDirtyBanner();
  }

  function markBuilderDirtyAndRefresh() {
    artState.builderDirty = true;
    updateTierPreview();
  }

  function fill4hBaselineLessons() {
    const studyDays = computeEffectiveStudyDaysFromInputs();
    const targetLessons = Math.min(450, Math.max(0, studyDays * 2));
    if ($('artOfflineLessonsInput')) $('artOfflineLessonsInput').value = String(targetLessons);
    artState.customLessonsBySubject = null;
    artState.builderDirty = true;
    updateTierPreview();
    showToast(`⚡ 已按 ${studyDays} 个有效学习日 × 每天 4 小时（2节/天）基准自动填入 ${targetLessons} 节！`, 3000);
  }

  function syncModeCards(mode, { fromProfile = false } = {}) {
    artState.studyMode = mode === 'part_time' ? 'part_time' : 'full_time';
    $('artModeFullCard')?.classList.toggle('selected', artState.studyMode === 'full_time');
    $('artModePartCard')?.classList.toggle('selected', artState.studyMode === 'part_time');
    $('artFullTimeOpts')?.classList.toggle('hidden', artState.studyMode !== 'full_time');
    $('artPartTimeOpts')?.classList.toggle('hidden', artState.studyMode !== 'part_time');
    if (!fromProfile) {
      markBuilderDirtyAndRefresh();
    }
  }

  function syncDatesFromDays() {
    const s = $('artStartDateInput')?.value || '2026-12-01';
    const d = Math.max(11, Math.min(220, Math.trunc(Number($('artTotalDaysInput')?.value || 182))));
    if ($('artStartDateInput') && !$('artStartDateInput').value) $('artStartDateInput').value = s;
    if ($('artEndDateInput')) $('artEndDateInput').value = addDaysIso(s, d - 1);
    updateLessonHintPreview();
  }

  function syncDaysFromDates() {
    const s = $('artStartDateInput')?.value;
    const e = $('artEndDateInput')?.value;
    if (!s || !e || !$('artTotalDaysInput')) return;
    const span = Math.max(11, Math.min(220, diffDaysIso(s, e) + 1));
    $('artTotalDaysInput').value = String(span);
    updateLessonHintPreview();
  }

  function initDefaultDates() {
    if ($('artStartDateInput') && !$('artStartDateInput').value) {
      $('artStartDateInput').value = '2026-12-01';
      $('artEndDateInput').value = '2027-05-31';
      if ($('artTotalDaysInput')) $('artTotalDaysInput').value = '182';
    }
    const today = todayShanghaiIso();
    if ($('artPartStartDateInput') && !$('artPartStartDateInput').value) {
      $('artPartStartDateInput').value = today;
    }
    if ($('artExtExamDate') && !$('artExtExamDate').value) {
      $('artExtExamDate').value = today;
    }
  }

  function applyComboCheckboxes(comboName) {
    const list = COMBO_DEFAULTS[comboName] || COMBO_DEFAULTS['政史地'];
    const wrap = $('artSubjectCheckChips');
    if (!wrap) return;
    const allowed = new Set(list);
    wrap.querySelectorAll('input[type="checkbox"]').forEach(cb => {
      cb.checked = allowed.has(cb.value) && cb.value !== 'cn';
    });
  }

  async function pullSiteBaselineScore() {
    const mem = getWorkspaceMemberInfo();
    const code = getSessionAccessCode();
    let pulledScore = null;
    let sourceDesc = '';

    if (code) {
      try {
        const res = await apiCall(`/api/v1/art-sprint/presets?studentId=${encodeURIComponent(mem.studentId || '')}`);
        artState.presets = res;
        if (res?.existingBaseline?.baselineScore) {
          pulledScore = Number(res.existingBaseline.baselineScore);
          sourceDesc = res.existingBaseline.sourceLabel || '站内档案摸底分';
          if (res.existingBaseline.displayAlias && $('artDisplayNameInput')) {
            $('artDisplayNameInput').value = res.existingBaseline.displayAlias;
          }
          if (res.existingBaseline.requiredCultureTarget && $('artTargetScoreInput')) {
            $('artTargetScoreInput').value = Math.round(Number(res.existingBaseline.requiredCultureTarget));
          }
        }
      } catch (_) {}
    }

    if (pulledScore === null && mem.baselineScore && code) {
      pulledScore = Number(mem.baselineScore);
      sourceDesc = '当前工作台建档摸底总分';
    }

    if (pulledScore !== null && Number.isFinite(pulledScore)) {
      if ($('artBaselineScoreInput')) $('artBaselineScoreInput').value = Math.round(pulledScore);
      updateTierPreview();
      showToast(`已拉取【${sourceDesc}】：${Math.round(pulledScore)} 分`);
      return;
    }
    showToast('当前为游客体验模式或暂无站内摸底分，您可直接手动填写摸底分或点击样例方案。', 3200);
  }

  const HOME_PAGE_TITLES = {
    diagnose: '摸底与昨日核验',
    target: '目标拆解与排期计划',
    lights: '今日作战与消灯总表',
    mother_bank: '九维学母题，胜过好老师'
  };

  function syncTopBarForPage(pageKey) {
    const titleEl = $('artPageHeaderTitle');
    if (titleEl) titleEl.textContent = HOME_PAGE_TITLES[pageKey] || '考点消灯工作区';
    const backOverBtn = $('artMotherBackOverviewBtn');
    if (backOverBtn) {
      backOverBtn.classList.toggle('hidden', !(pageKey === 'mother_bank' && artState.motherBank.mode === 'subject'));
    }
  }

  function renderYesterdaySubjTabs() {
    const el = $('artYesterdaySubjTabs');
    if (!el) return;
    const cur = artState.page1YesterdaySubj || 'all';
    const items = [
      { key: 'all', label: '全部学科' },
      { key: 'cn', label: '语文' },
      { key: 'math', label: '数学' },
      { key: 'en', label: '英语' },
      { key: 'politics', label: '政治' },
      { key: 'hist', label: '历史' },
      { key: 'geo', label: '地理' }
    ];
    el.innerHTML = items.map(it =>
      `<button type="button" class="art-qdiag-tab${cur === it.key ? ' active' : ''}" data-yest-subj="${it.key}">${it.label}</button>`
    ).join('');
  }

  async function switchPage1Tab(tabName = 'questions') {
    artState.page1Tab = tabName === 'yesterday' ? 'yesterday' : 'questions';
    document.querySelectorAll('[data-page1-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.page1Tab === artState.page1Tab);
    });
    $('artDiagPaneQuestions')?.classList.toggle('hidden', artState.page1Tab !== 'questions');
    $('artDiagPaneYesterday')?.classList.toggle('hidden', artState.page1Tab !== 'yesterday');
    if (artState.page1Tab === 'questions') {
      const subjects = getActiveComboSubjectsClient();
      if (!subjects.includes(artState.qDiagActiveSubj)) artState.qDiagActiveSubj = subjects[0] || 'cn';
      renderSubjectBaselinesPanel();
      renderQuestionDiagModal();
      ensureQuestionGraphLoaded(subjects);
    } else {
      renderYesterdaySubjTabs();
      $('artTabRecitation')?.classList.remove('hidden');
      if (artState.profile) await loadRecitationTab();
    }
  }

  function renderWeeklySchedulePager() {
    const card = $('artWeeklyScheduleCard');
    if (!card) return;
    const tasks = Array.isArray(artState.tasks) ? artState.tasks : [];
    if (!tasks.length) {
      card.innerHTML = '<div class="notice-box" style="margin:0;">请点击上方【✨ 生成/重算周排期课表与计划书】生成按周分页的排期课表。</div>';
      return;
    }

    const weeks = [];
    for (let i = 0; i < tasks.length; i += 7) {
      weeks.push(tasks.slice(i, i + 7));
    }
    const totalWeeks = Math.max(1, weeks.length);
    const curWeek = Math.max(1, Math.min(totalWeeks, Number(artState.scheduleWeekPage || 1)));
    artState.scheduleWeekPage = curWeek;
    const weekRows = weeks[curWeek - 1] || [];
    const startDt = weekRows[0]?.taskDate || '';
    const endDt = weekRows[weekRows.length - 1]?.taskDate || '';

    // 构造月份快速跳转胶囊
    const monthMap = new Map();
    weeks.forEach((wk, idx) => {
      const m = String(wk[0]?.taskDate || '').slice(0, 7);
      if (m && !monthMap.has(m)) monthMap.set(m, idx + 1);
    });
    const monthPills = [...monthMap.entries()].map(([m, wkIdx]) => {
      const label = `${Number(m.slice(5, 7))}月`;
      const isCurMonth = String(startDt).startsWith(m);
      return `<button type="button" class="art-filter-btn${isCurMonth ? ' active' : ''}" data-week-page="${wkIdx}">${escHtml(label)}</button>`;
    }).join('');

    const weekdayCn = iso => {
      const m = String(iso || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
      if (!m) return '';
      const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      return ['周日', '周一', '周二', '周三', '周四', '周五', '周六'][d.getUTCDay()];
    };

    card.innerHTML = `
      <div class="card-head" style="flex-wrap:wrap; gap:10px;">
        <div>
          <h3 class="card-title">📅 排期课次表（按周分页 · 第 ${curWeek} 周：${escHtml(startDt)} ~ ${escHtml(endDt)}）</h3>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">每次仅显示 1 周（7天）课表，点击任意学习日可直达【今日作战与面授讲义】。</div>
        </div>
        <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
          ${monthPills}
        </div>
      </div>

      <div class="art-lt-table-wrap">
        <table class="art-lt-table">
          <thead>
            <tr>
              <th style="width:92px;">学习日 / 星期</th>
              <th style="width:104px;">日期</th>
              <th style="width:110px;">日课类型</th>
              <th>主攻科目与 1 对 1 课次安排</th>
              <th style="width:120px;">任务与饱和度</th>
              <th style="width:96px; text-align:right;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${weekRows.map(t => {
              const isRest = t.taskKind === 'rest_day';
              const isMock = t.taskKind === 'mock_day';
              const isRemedy = t.taskKind === 'remedy';
              const lessons = Array.isArray(t.offlineLessons) ? t.offlineLessons : [];
              const subLabels = (t.subjectKeys || []).map(k => SUBJECT_LABELS[k] || k).join(' / ');
              const lessonText = lessons.length
                ? `1对1×${lessons.length}节（${lessons.map(l => SUBJECT_LABELS[l.subjectKey] || l.subjectKey).join('、')}）`
                : '全天自主刷题与背诵';
              const kindBadge = isRest
                ? '<span class="badge" style="background:#E2E8F0;color:#475569;">周一休整</span>'
                : (isMock
                  ? '<span class="badge badge-gold">阶段模考</span>'
                  : (isRemedy ? '<span class="badge" style="background:#FEE2E2;color:#B91C1C;">红灯补救</span>' : '<span class="badge badge-navy">常规冲刺</span>'));
              return `
                <tr class="${isRest ? 'is-row-gray' : ''}">
                  <td><strong>Day ${t.dayIndex}</strong><div style="font-size:11px; color:var(--muted);">${weekdayCn(t.taskDate)}</div></td>
                  <td style="font-size:12.5px; white-space:nowrap;">${escHtml(t.taskDate)}</td>
                  <td>${kindBadge}</td>
                  <td>
                    <div style="font-weight:700; color:var(--primary); font-size:13px;">${isRest ? '休整调频 · 错题复盘' : (isMock ? '阶段模考留白诊断日' : escHtml(subLabels || '综合冲刺'))}</div>
                    ${(!isRest && !isMock) ? `<div style="font-size:11.5px; color:#475569; margin-top:2px;">${escHtml(lessonText)}${t.dayFocus?.focusTitle ? ` · ${escHtml(t.dayFocus.focusTitle)}` : ''}</div>` : ''}
                  </td>
                  <td style="font-size:12px;">${(isRest || isMock) ? '--' : `${t.totalQuestions}题 · ${t.saturationPct || 92}%`}</td>
                  <td style="text-align:right;">
                    <button type="button" class="art-slot-mini-btn is-handout" data-week-jump-day="${escHtml(t.taskId)}">进入当日 →</button>
                  </td>
                </tr>
              `;
            }).join('')}
          </tbody>
        </table>
      </div>

      <div class="art-lt-pager">
        <span>第 <strong>${curWeek}</strong> / ${totalWeeks} 周（共 ${tasks.length} 天排期 · 每页 1 周 7 天）</span>
        <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
          <button type="button" class="btn btn-outline btn-sm" data-week-page="${Math.max(1, curWeek - 1)}" ${curWeek <= 1 ? 'disabled' : ''}>← 上一周</button>
          <select id="artWeekPageJumpSelect" class="select" style="width:auto; padding:4px 8px; font-size:12px;" aria-label="选择周次">
            ${weeks.map((wk, idx) => `<option value="${idx + 1}"${idx + 1 === curWeek ? ' selected' : ''}>第 ${idx + 1} 周 (${wk[0]?.taskDate?.slice(5) || ''})</option>`).join('')}
          </select>
          <button type="button" class="btn btn-outline btn-sm" data-week-page="${Math.min(totalWeeks, curWeek + 1)}" ${curWeek >= totalWeeks ? 'disabled' : ''}>下一周 →</button>
        </div>
      </div>
    `;
  }

  function switchPage2Tab(tabName = 'strategy') {
    artState.page2Tab = tabName === 'schedule' ? 'schedule' : 'strategy';
    document.querySelectorAll('[data-page2-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.page2Tab === artState.page2Tab);
    });
    $('artTargetPaneStrategy')?.classList.toggle('hidden', artState.page2Tab !== 'strategy');
    $('artTargetPaneSchedule')?.classList.toggle('hidden', artState.page2Tab !== 'schedule');
    if (artState.page2Tab === 'strategy') {
      renderSubjectTargetsBar();
      renderStrategySummaryCard();
    } else {
      $('artPlanBuilderCard')?.classList.remove('hidden');
      updateLessonHintPreview();
      renderWeeklySchedulePager();
    }
  }

  function renderDayNavBar() {
    const bar = $('artDayNavBar');
    if (!bar) return;
    const tasks = Array.isArray(artState.tasks) ? artState.tasks : [];
    if (!tasks.length) {
      bar.innerHTML = '<span style="font-size:12.5px; color:var(--muted);">暂无排期日程</span>';
      return;
    }
    const curIdx = Math.max(0, tasks.findIndex(t => t.taskId === artState.activeTask?.taskId));
    const prevTask = curIdx > 0 ? tasks[curIdx - 1] : null;
    const nextTask = curIdx < tasks.length - 1 ? tasks[curIdx + 1] : null;
    const weekStart = Math.floor(curIdx / 7) * 7;
    const weekSlice = tasks.slice(weekStart, weekStart + 7);
    bar.innerHTML = `
      <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
        <button type="button" class="btn btn-outline btn-sm" data-day-nav="${escHtml(prevTask?.taskId || '')}" ${prevTask ? '' : 'disabled'}>← 前一天</button>
        ${weekSlice.map(t => `
          <button type="button" class="art-filter-btn${t.taskId === artState.activeTask?.taskId ? ' active' : ''}" data-day-nav="${escHtml(t.taskId)}">D${t.dayIndex}</button>
        `).join('')}
        <button type="button" class="btn btn-outline btn-sm" data-day-nav="${escHtml(nextTask?.taskId || '')}" ${nextTask ? '' : 'disabled'}>后一天 →</button>
      </div>
    `;
  }

  async function switchPage3Tab(tabName = 'today') {
    artState.page3Tab = tabName === 'light_table' ? 'light_table' : 'today';
    document.querySelectorAll('[data-page3-tab]').forEach(b => {
      b.classList.toggle('active', b.dataset.page3Tab === artState.page3Tab);
    });
    $('artLightsPaneToday')?.classList.toggle('hidden', artState.page3Tab !== 'today');
    $('artLightsPaneTable')?.classList.toggle('hidden', artState.page3Tab !== 'light_table');
    if (artState.page3Tab === 'today') {
      renderDayNavBar();
      await switchArtTab(artState.activeTab === 'teacher_prep' || artState.activeTab === 'mocks' ? artState.activeTab : 'schedule');
    } else {
      renderCatalogProgressCard();
      if (artState.profile && !artState.lightTableInitialized) {
        artState.lightTableInitialized = true;
        await loadExpandedLightSubjectRows({ rowsOnly: Boolean($('artLtTableContainer')) });
      }
    }
  }

  async function switchArtTab(tabName) {
    artState.activeTab = tabName;
    document.querySelectorAll('[data-art-tab]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.artTab === tabName);
    });
    $('artTabSchedule')?.classList.toggle('hidden', tabName !== 'schedule');
    if ($('artPageDiagnose') && !($('artPageDiagnose').classList.contains('hidden'))) {
      $('artTabRecitation')?.classList.remove('hidden');
    } else {
      $('artTabRecitation')?.classList.toggle('hidden', tabName !== 'recitation');
    }
    $('artTabTeacherPrep')?.classList.toggle('hidden', tabName !== 'teacher_prep');
    $('artTabMocks')?.classList.toggle('hidden', tabName !== 'mocks');

    if (!artState.profile) return;
    if (tabName === 'recitation') await loadRecitationTab();
    else if (tabName === 'teacher_prep') await loadTeacherPrepTab();
    else if (tabName === 'mocks') await loadMocksTab();
  }

  async function ensureProfileLoadedForWorkbench(modeOrPreset = 'custom') {
    const mem = getWorkspaceMemberInfo();
    const guestId = getOrCreateGuestId();
    if (!artState.presets) {
      try {
        artState.presets = await apiCall(`/api/v1/art-sprint/presets?studentId=${encodeURIComponent(mem.studentId || '')}`);
      } catch (_) {}
    }
    if (modeOrPreset === 'demo_320_full' || modeOrPreset === 'demo_380_part') {
      await generatePlan({ presetKey: modeOrPreset, keepBuilderOpen: true });
      return;
    }
    if (modeOrPreset === 'member' && mem.baselineScore && $('artBaselineScoreInput')) {
      $('artDisplayNameInput').value = mem.displayName || '已建档艺考生';
      $('artBaselineScoreInput').value = Math.round(Number(mem.baselineScore));
      if (mem.targetScore && $('artTargetScoreInput')) {
        $('artTargetScoreInput').value = Math.round(Math.max(Number(mem.baselineScore) + 30, Number(mem.targetScore)));
      }
      updateTierPreview();
    }
    if (!artState.profile) {
      let savedPid = '';
      try { savedPid = localStorage.getItem(ACTIVE_PROFILE_KEY) || ''; } catch (_) {}
      try {
        const qs = savedPid
          ? `profileId=${encodeURIComponent(savedPid)}&guestId=${encodeURIComponent(guestId)}&studentId=${encodeURIComponent(mem.studentId || '')}`
          : `guestId=${encodeURIComponent(guestId)}&studentId=${encodeURIComponent(mem.studentId || '')}`;
        const profData = await apiCall(`/api/v1/art-sprint/profile?${qs}`);
        if (profData.recentProfiles) artState.recentProfiles = profData.recentProfiles;
        if (profData.profile) {
          artState.profile = profData.profile;
          artState.tasks = profData.tasks || [];
          syncLightStateFromPayload(profData, { resetExpand: false });
          artState.lessonInventory = profData.lessonInventory || null;
          syncBuilderLessonInputsFromProfile(artState.profile);
          renderWorkbenchState();
          const firstStudy = artState.tasks.find(t => t.taskKind === 'study') || artState.tasks[0];
          if (firstStudy) await selectDayTask(firstStudy.taskId);
        }
      } catch (_) {}
    }
    if (!artState.profile) {
      await generatePlan({ presetKey: 'demo_320_full', keepBuilderOpen: true });
    }
  }

  async function openHomePage(pageKey = 'diagnose', opts = {}) {
    const validPages = ['diagnose', 'target', 'lights', 'mother_bank'];
    const targetPage = validPages.includes(pageKey) ? pageKey : 'diagnose';
    const mainApp = $('mainApp');
    const authGate = $('authGate');
    const homeWrap = $('homeCockpitOuterWrap');
    const wb = $('artSprintWorkbench');
    if (!wb) return;

    artState.returnTo = (mainApp && !mainApp.classList.contains('hidden')) ? 'main' : 'auth';
    artState.activeHomePage = targetPage;

    homeWrap?.classList.add('hidden');
    authGate?.classList.add('hidden');
    mainApp?.classList.add('hidden');
    wb.classList.remove('hidden');

    for (const pk of validPages) {
      const elId = pk === 'diagnose' ? 'artPageDiagnose'
        : (pk === 'target' ? 'artPageTarget' : (pk === 'lights' ? 'artPageLights' : 'artPageMotherBank'));
      $(elId)?.classList.toggle('hidden', pk !== targetPage);
    }

    initDefaultDates();
    updateTierPreview();

    const hasAuth = Boolean(getSessionAccessCode());
    const roleBadge = $('artSessionRoleBadge');
    if (roleBadge) {
      roleBadge.textContent = hasAuth ? '已登录学员 / 老师端' : '免登直达体验';
      roleBadge.className = `badge ${hasAuth ? 'badge-green' : 'badge-gold'}`;
    }

    if (targetPage === 'mother_bank') {
      if (opts.subjectKey) {
        await openMotherSubjectBank(opts.subjectKey);
      } else {
        artState.motherBank.mode = 'overview';
        syncTopBarForPage('mother_bank');
        renderMotherOverview();
      }
      if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
      return;
    }

    syncTopBarForPage(targetPage);
    await ensureProfileLoadedForWorkbench(opts.presetKey || 'custom');

    if (targetPage === 'diagnose') {
      if (opts.subjectKey) artState.qDiagActiveSubj = opts.subjectKey;
      await switchPage1Tab(opts.tab || 'questions');
    } else if (targetPage === 'target') {
      switchPage2Tab(opts.tab || 'strategy');
    } else if (targetPage === 'lights') {
      if (opts.subjectKey !== undefined) artState.expandedLightSubj = opts.subjectKey;
      if (opts.lightFilter) artState.lightFilter = opts.lightFilter;
      await switchPage3Tab(opts.tab || 'today');
    }

    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }

  async function openWorkbench(modeOrPreset = 'custom', opts = {}) {
    const mainApp = $('mainApp');
    const wb = $('artSprintWorkbench');
    if (!wb) return;
    artState.returnTo = (modeOrPreset === 'member' || (mainApp && !mainApp.classList.contains('hidden'))) ? 'main' : 'auth';

    if (modeOrPreset === 'diagnose') {
      await openHomePage('diagnose', { tab: 'questions', subjectKey: opts.subjectKey || '' });
      return;
    }
    if (modeOrPreset === 'catalog') {
      await openHomePage('mother_bank', { subjectKey: opts.subjectKey || '' });
      return;
    }
    if (modeOrPreset === 'target') {
      await openHomePage('target', { tab: 'strategy' });
      return;
    }
    if (modeOrPreset === 'execute' || modeOrPreset === 'custom' || modeOrPreset === 'member') {
      await openHomePage('lights', { tab: 'today', presetKey: modeOrPreset });
      return;
    }
    if (modeOrPreset === 'demo_320_full' || modeOrPreset === 'demo_380_part') {
      await openHomePage(artState.activeHomePage || 'diagnose', { presetKey: modeOrPreset });
    }
  }

  function closeWorkbench() {
    artState.activeHomePage = '';
    $('artSprintWorkbench')?.classList.add('hidden');
    if (window.location.hash === '#art-sprint') {
      try { history.replaceState(null, '', window.location.pathname + window.location.search); } catch (_) {}
    }
    const hasAuth = Boolean(getSessionAccessCode());
    if (artState.returnTo === 'main' && hasAuth) {
      $('mainApp')?.classList.remove('hidden');
    } else {
      $('authGate')?.classList.add('hidden');
      $('homeCockpitOuterWrap')?.classList.remove('hidden');
      loadHomeOverallProgress().catch(() => null);
    }
    if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
  }

  async function generatePlan({ presetKey = '', keepBuilderOpen = false } = {}) {
    const btn = $('artGeneratePlanBtn');
    const origText = btn ? btn.textContent : '';
    if (btn) {
      btn.disabled = true;
      btn.textContent = '⏳ 正在精算 10.5h 作息与高饱和排课...';
    }
    try {
      const mem = getWorkspaceMemberInfo();
      const guestId = getOrCreateGuestId();
      let body;

      if (presetKey) {
        body = {
          presetKey,
          guestId,
          studentId: getSessionAccessCode() ? mem.studentId : ''
        };
      } else {
        const isPart = artState.studyMode === 'part_time';
        const selectedWeekdays = [...document.querySelectorAll('#artWeekdayChips input:checked')].map(el => Number(el.value));
        const selectedSubjects = [...document.querySelectorAll('#artSubjectCheckChips input:checked')].map(el => el.value);
        if (isPart && !selectedSubjects.length) {
          showToast('走读模式请至少勾选 1 个主攻科目');
          return;
        }
        if (isPart && !selectedWeekdays.length) {
          showToast('走读模式请至少勾选每周 1 天可学习日');
          return;
        }
        body = {
          displayName: $('artDisplayNameInput')?.value?.trim() || '艺考冲刺学员',
          baselineTotalScore: Number($('artBaselineScoreInput')?.value || 320),
          targetTotalScore: Number($('artTargetScoreInput')?.value || 400),
          subjectCombo: $('artComboSelect')?.value || '政史地',
          studyMode: artState.studyMode,
          startDate: isPart ? ($('artPartStartDateInput')?.value || todayShanghaiIso()) : ($('artStartDateInput')?.value || '2026-12-01'),
          endDate: isPart ? '' : ($('artEndDateInput')?.value || '2027-05-31'),
          totalPlannedDays: Number(isPart ? ($('artPartSpanInput')?.value || 60) : ($('artTotalDaysInput')?.value || 182)),
          offlineLessonTotal: isPart ? 0 : Math.max(0, Math.min(450, Math.trunc(Number($('artOfflineLessonsInput')?.value || 0)))),
          mondayRestEnabled: isPart ? false : Boolean($('artMondayRestCheck')?.checked),
          weekdays: isPart ? selectedWeekdays : undefined,
          daysPerWeek: isPart ? selectedWeekdays.length : 6,
          selectedSubjects: isPart ? selectedSubjects : undefined,
          subjectBaselines: artState.subjectBaselines,
          customSubjectTargets: artState.customSubjectTargets || undefined,
          customLessonsBySubject: artState.customLessonsBySubject || undefined,
          studentQuestionStarts: Object.keys(artState.studentQuestionStarts || {}).length ? artState.studentQuestionStarts : undefined,
          studentQuestionTargetOverrides: Object.keys(artState.studentQuestionTargetOverrides || {}).length ? artState.studentQuestionTargetOverrides : undefined,
          nodeMastery: artState.draftMastery,
          guestId,
          studentId: getSessionAccessCode() ? mem.studentId : ''
        };
      }

      const data = await apiCall('/api/v1/art-sprint/plan/create', { method: 'POST', body });
      artState.profile = data.profile;
      artState.tasks = data.tasks || [];
      artState.activeTask = data.firstDayTask || artState.tasks[0] || null;
      artState.activeQuestions = data.firstDayQuestions || [];
      artState.customSubjectTargets = null;
      artState.customLessonsBySubject = null;
      artState.liveStrategyTable = data.profile?.workloadBudget?.strategyTable || null;
      syncLightStateFromPayload(data, { resetExpand: true });
      artState.lessonInventory = data.lessonInventory || null;
      artState.wrongSet = new Set();
      artState.recitationData = null;
      artState.yesterdayHub = null;
      artState.wrongBookData = null;

      try { localStorage.setItem(ACTIVE_PROFILE_KEY, artState.profile.profileId); } catch (_) {}
      try {
        const listRes = await apiCall(`/api/v1/art-sprint/profile?profileId=${encodeURIComponent(artState.profile.profileId)}&guestId=${encodeURIComponent(guestId)}&studentId=${encodeURIComponent(mem.studentId || '')}`);
        if (listRes.recentProfiles) artState.recentProfiles = listRes.recentProfiles;
      } catch (_) {}

      if (presetKey && !keepBuilderOpen) $('artPlanBuilderCard')?.classList.add('hidden');
      await switchArtTab('schedule');
      syncBuilderLessonInputsFromProfile(artState.profile);
      renderWorkbenchState();
      renderActiveTaskPane();
      loadHomeOverallProgress({ profileId: artState.profile.profileId }).catch(() => null);
      showToast(`已生成【${artState.profile.displayName}】${artState.tasks.length} 天封闭冲刺方案！`);
    } catch (err) {
      showToast(`生成方案失败：${err.message}`, 3600);
    } finally {
      if (btn) {
        btn.disabled = false;
        btn.textContent = origText;
      }
    }
  }

  function renderKpiStrip() {
    const kpiEl = $('artKpiStrip');
    if (!kpiEl) return;
    const p = artState.profile;
    const useDraft = Boolean(artState.builderDirty || !p);
    if (!p && !artState.builderDirty) return;
    kpiEl.classList.remove('hidden');

    const previewSched = computeSchedulePreviewFromInputs();
    const studyCount = useDraft ? previewSched.studyDays : artState.tasks.filter(t => t.taskKind === 'study').length;
    const mockCount = useDraft ? previewSched.mockDays : artState.tasks.filter(t => t.taskKind === 'mock_day').length;
    const restCount = useDraft ? previewSched.restDays : artState.tasks.filter(t => t.taskKind === 'rest_day').length;
    const studyMode = useDraft ? previewSched.studyMode : (p.studyMode || 'full_time');
    const offlineTotal = useDraft ? previewSched.offlineLessons : Number(p.offlineLessonTotal || 0);
    const avgSat = useDraft ? previewSched.avgSat : (p.workloadBudget?.avgSaturationPct || p.planSummary?.avgSaturationPct || 92.5);

    const rawBase = Number($('artBaselineScoreInput')?.value || p?.baselineTotalScore || 320);
    const baseScore = useDraft ? Math.max(0, Math.min(750, Math.round(rawBase))) : Number(p.baselineTotalScore || 320);
    const rawTarget = Number($('artTargetScoreInput')?.value || p?.currentTargetScore || Math.max(baseScore + 30, 400));
    const targetScore = useDraft ? Math.max(baseScore, Math.min(750, Math.round(rawTarget))) : Number(p.currentTargetScore || 400);
    const combo = useDraft ? previewSched.subjectCombo : (p.subjectCombo || '政史地');

    const tierInfo = classifyTierClient(baseScore);
    const tierLabel = useDraft ? tierInfo.tier : (p.baselineTier || tierInfo.tier);
    const mix = useDraft ? computeDynamicDifficultyMixClient(baseScore, targetScore) : (p.difficultyMix || p.tierMix || tierInfo.mix || {});
    const mixText = formatDifficultyMixText(mix);

    const projLive = computeProjectedScoreRangeClient({
      baselineTotalScore: baseScore,
      currentTargetScore: targetScore,
      progressPct: p?.progressPct || 0,
      studyMode,
      effectiveStudyDays: studyCount,
      offlineLessonTotal: offlineTotal
    });
    const projLow = useDraft ? projLive.projectedLow : Number(p.projectedScoreLow ?? projLive.projectedLow);
    const projHigh = useDraft ? projLive.projectedHigh : Number(p.projectedScoreHigh ?? projLive.projectedHigh);
    const targetRounded = Math.round(targetScore);
    const isTargetCoveredNow = projHigh >= targetRounded;
    const scoreGapNow = Math.max(0, targetRounded - projHigh);
    let card2GuidanceHtml = '';
    if (!isTargetCoveredNow) {
      if (studyMode === 'part_time') {
        card2GuidanceHtml = `<div class="art-kpi-warn">⚠️ ${escHtml(`走读课时不足，建议切换全脱产或增加面授课次以冲刺 ${targetRounded} 分`)}</div>`;
      } else {
        const recLessons = Math.max(offlineTotal, Number(projLive.recommendedLessons || offlineTotal));
        const warnText = `当前 ${offlineTotal} 节课次预计达 ${projLow}~${projHigh} 分，距 ${targetRounded} 分目标还差约 ${scoreGapNow} 分，建议增配至 ${recLessons} 节 1 对 1`;
        card2GuidanceHtml = `<div class="art-kpi-warn">⚠️ ${escHtml(warnText)}</div>`;
      }
    } else {
      card2GuidanceHtml = `<div class="art-kpi-ok">✅ ${escHtml(`当前排期与课次配置已覆盖 ${targetRounded} 分冲刺目标`)}</div>`;
    }

    const targetChanged = !useDraft && p && Number(p.currentTargetScore) !== Number(p.targetTotalScore);
    const gradedCount = artState.tasks.filter(t => t.status === 'graded').length;
    const reclearPassedCount = artState.tasks.filter(t => t.reclearPassed).length;
    const redTriggeredCount = artState.tasks.filter(t => t.redLightTriggered).length;
    const summary = (artState.lightSummary && p && artState.lightSummaryProfileId === p.profileId)
      ? artState.lightSummary
      : null;
    const clearPctVal = summary ? Number(summary.clearPct || 0) : Number(p?.progressPct || 0);
    const clearedSummaryPart = summary?.totals
      ? `已消灯 ${summary.totals.clearedFromActiveCount || 0}/${summary.totals.initialActiveCount || 0} 点 · `
      : '';
    const previewPill = (useDraft && p) ? '<span class="art-kpi-live-badge">实时预览</span>' : '';

    let card4Html = '';
    if (useDraft) {
      const selSubjCnt = studyMode === 'part_time'
        ? (document.querySelectorAll('#artSubjectCheckChips input:checked')?.length || 0)
        : 6;
      const estLight = estimateLightPreviewFromInputs({
        baselineTotalScore: baseScore,
        targetTotalScore: targetRounded,
        totalNodes: summary?.totals?.totalNodes || 2467,
        studyMode,
        selectedSubjectCount: selSubjCnt || 6
      });
      card4Html = `
        <div class="art-kpi-card">
          <div class="art-kpi-label">三步闭环进度与靶向消灯${previewPill}</div>
          <div class="art-kpi-val">预计需攻克约 ${estLight.red} 核心考点</div>
          <div class="art-kpi-sub">${baseScore}→${targetRounded} 分档（${escHtml(combo)}）：预计起步绿灯 ${estLight.green} 点 · 重点攻克红灯 ${estLight.red} 点 · 强化黄灯 ${estLight.yellow} 点 · 战略放弃 ${estLight.gray} 点</div>
        </div>
      `;
    } else {
      card4Html = `
        <div class="art-kpi-card">
          <div class="art-kpi-label">三步闭环进度与靶向消灯</div>
          <div class="art-kpi-val">${clearPctVal.toFixed(1)}%</div>
          <div class="art-kpi-sub">${clearedSummaryPart}已核验 ${gradedCount} 天 · 红灯 ${redTriggeredCount} 次 · 二次消灯 ${reclearPassedCount} 次</div>
        </div>
      `;
    }

    kpiEl.innerHTML = `
      <div class="art-kpi-card">
        <div class="art-kpi-label">起点档位与难度配比${previewPill}</div>
        <div class="art-kpi-val">${escHtml(tierLabel)} 分档</div>
        <div class="art-kpi-sub">摸底 ${baseScore} 分 → 目标 ${targetRounded} 分（${escHtml(combo)}） · ${escHtml(mixText)}</div>
      </div>
      <div class="art-kpi-card">
        <div class="art-kpi-label">目标总分 &amp; 预测达成区间${previewPill}</div>
        <div class="art-kpi-val">${targetRounded} 分 ${targetChanged ? `<small style="font-size:12px; color:#b45309;">(原 ${p.targetTotalScore})</small>` : ''}</div>
        <div class="art-kpi-sub">当前预期区间：${projLow} ~ ${projHigh} 分</div>
        ${card2GuidanceHtml}
      </div>
      <div class="art-kpi-card">
        <div class="art-kpi-label">${studyMode === 'full_time' ? '10.5h/天 全脱产冲刺排期 &amp; 1对1课次' : '非全脱产走读排期'}${previewPill}</div>
        <div class="art-kpi-val">${studyCount} 个学习日 · ${offlineTotal} 节 1 对 1</div>
        <div class="art-kpi-sub">模考 ${mockCount} 天 · 休整 ${restCount} 天 · 自习饱和度 ${avgSat}%${!useDraft && p?.extendedDays > 0 ? ` · 顺延+${p.extendedDays}天` : ''}</div>
      </div>
      ${card4Html}
    `;
  }

  function renderStrategySummaryCard() {
    const card = $('artStrategySummaryCard');
    if (!card) return;
    const p = artState.profile;
    if (!p && !artState.builderDirty) {
      card.classList.add('hidden');
      return;
    }
    const table = buildSubjectScoreStrategyClient();
    const rows = Array.isArray(table?.rows) ? table.rows : [];
    const tot = table?.totals || {};
    if (!rows.length) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');

    const isEdited = Boolean(artState.builderDirty || artState.customSubjectTargets || artState.customLessonsBySubject);
    const isPart = artState.studyMode === 'part_time' || (!artState.builderDirty && p?.studyMode === 'part_time');

    card.innerHTML = `
      <div class="art-strat-head">
        <div>
          <strong style="font-size:15.5px; color:var(--primary);">🎯 目标分数逆向拆解与高考试卷拿分策略汇总表（全周期日历与消灯排课驱动中枢）</strong>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">
            基于新课标Ⅰ卷 / 湖北高考真实题型分值、分科强弱梯度及 D1 2,467 考点目录精算拆解，严禁平均分摊。可直接微调各科目标或课次后重算日历。
          </div>
        </div>
        <div class="art-strat-actions">
          <button type="button" class="btn btn-accent btn-sm" data-art-open-qdiag="1">📝 题号级起步与目标微调</button>
          <button type="button" id="artStrategyResetBtn" class="btn btn-outline btn-sm">↻ 恢复智能拆解</button>
          <button type="button" id="artStrategyApplyBtn" class="btn btn-primary btn-sm">✅ 确认策略并生成日历排程</button>
        </div>
      </div>

      <div id="artStrategyConservationBar" class="art-strat-conservation${isEdited ? ' is-edited' : ''}">
        <span>${isEdited ? '⚡ 实时联动预览（参数微调未保存）：' : '✅ 已同步锁定并驱动下方日历：'}</span>
        <span>摸底 <strong>${tot.baselineTotal || 0} 分</strong> → 冲刺目标 <strong>${tot.targetTotal || 0} 分</strong>（净提分 <strong>+${tot.gainTotal || 0} 分</strong>）</span>
        <span>｜ 全周期学时 <strong>${tot.allocatedHoursTotal || 0}h</strong></span>
        <span>｜ 线下 1对1 <strong>${tot.offlineLessons || 0} 节（${tot.offlineHours || 0}h）</strong></span>
        <span style="color:#475569; font-weight:500;">｜ ${escHtml(table.gradientSummary || '')}</span>
      </div>

      <div class="art-strat-table-wrap">
        <table class="art-strat-table">
          <thead>
            <tr>
              <th>学科与分值(满分)</th>
              <th>摸底 → 目标(净提分)</th>
              <th>高考试卷必拿题型与得分底线（可展开细则）</th>
              <th>核心过关知识模块（D1 节点）</th>
              <th>战略放弃 / 低性价比题型</th>
              <th>分配学时 &amp; 1对1课次</th>
              <th>过关验收硬指标</th>
            </tr>
          </thead>
          <tbody>
            ${rows.map(r => {
              const isExp = artState.strategyExpandedSubjects.has(r.subjectKey);
              const items = r.paperBreakdown?.items || [];
              return `
                <tr>
                  <td>
                    <strong style="color:var(--primary); font-size:13.5px;">${escHtml(r.subjectLabel)}</strong>
                    <span style="color:var(--muted); font-size:11.5px;">(${r.maxScore})</span>
                    <div style="margin-top:4px;"><span class="art-subj-grad-pill ${escHtml(r.strengthBadgeCls || 'is-main')}">${escHtml(r.strengthShortTag || '')}</span></div>
                  </td>
                  <td>
                    <div style="display:flex; align-items:center; gap:4px; flex-wrap:wrap;">
                      <span>${r.baselineScore}分 →</span>
                      <input type="number" class="art-strat-inline-inp" data-art-strat-target="${escHtml(r.subjectKey)}" min="${r.baselineScore}" max="${r.maxScore}" value="${r.targetScore}" aria-label="${escHtml(r.subjectLabel)}目标分">
                      <span>分</span>
                    </div>
                    <div style="color:#15803D; font-weight:700; font-size:12px; margin-top:3px;">+${r.gainScore} 分</div>
                  </td>
                  <td>
                    <div style="font-size:12px; color:#0F172A;">${escHtml(r.mustScoreFormulaText)}</div>
                    <button type="button" class="btn btn-outline btn-sm" data-art-strat-expand="${escHtml(r.subjectKey)}" style="margin-top:5px; padding:2px 8px; font-size:11px;">
                      ${isExp ? '▲ 收起题型分值细则' : '▼ 展开各题型拿分细则'}
                    </button>
                  </td>
                  <td>
                    <button type="button" class="art-strat-node-btn" data-art-strat-nodes="${escHtml(r.subjectKey)}" title="点击直接查看该科对应 D1 考点明细">
                      ${escHtml(r.coreModulesSummary || `共锁定 ${r.coreNodeCount || 0} 个必过关考点`)} ▸
                    </button>
                  </td>
                  <td>
                    <div class="art-strat-drop-tag">${escHtml(r.strategicDropText)}</div>
                  </td>
                  <td>
                    <div style="font-weight:700; color:var(--primary);">${r.allocatedHours}h</div>
                    ${isPart ? `<div style="font-size:11.5px; color:var(--muted);">走读不排面授</div>` : `
                      <div style="display:flex; align-items:center; gap:4px; margin-top:4px;">
                        <input type="number" class="art-strat-inline-inp" data-art-strat-lesson="${escHtml(r.subjectKey)}" min="0" max="450" value="${r.offlineLessons}" aria-label="${escHtml(r.subjectLabel)}线下课节数" style="width:52px;">
                        <span style="font-size:11.5px; color:var(--muted);">节(${r.offlineHours}h)</span>
                      </div>
                    `}
                  </td>
                  <td style="font-size:12px; color:#334155;">${escHtml(r.passCriteria)}</td>
                </tr>
                ${isExp && items.length ? `
                  <tr class="art-strat-detail-row">
                    <td colspan="7">
                      <div style="font-weight:700; color:var(--primary); margin-bottom:6px;">
                        📋 ${escHtml(r.subjectLabel)}（${r.maxScore}分制）高考试卷分值结构拆解 · 摸底 ${r.baselineScore} 分 → 锁定 ${r.targetScore}+ 分
                      </div>
                      <table class="art-strat-subtable">
                        <thead>
                          <tr>
                            <th>试卷模块 / 题型</th>
                            <th>卷面满分</th>
                            <th>战略层级</th>
                            <th>目标必拿分值</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${items.map(it => `
                            <tr>
                              <td><strong>${escHtml(it.name)}</strong></td>
                              <td>${it.maxScore} 分</td>
                              <td>${it.tier === 'must' ? '<span class="badge badge-green">保底必拿</span>' : (it.tier === 'breakthrough' ? '<span class="badge badge-gold">抢分突破</span>' : '<span class="badge" style="background:#E2E8F0;color:#475569;">战略舍弃/后置</span>')}</td>
                              <td><strong style="color:${it.targetFloor > 0 ? '#15803D' : '#64748B'};">${it.targetFloor} 分</strong></td>
                            </tr>
                          `).join('')}
                        </tbody>
                      </table>
                    </td>
                  </tr>
                ` : ''}
              `;
            }).join('')}
            <tr class="art-strat-total-row">
              <td>总计 (${tot.maxScoreTotal || 750}分)</td>
              <td>${tot.baselineTotal || 0} → ${tot.targetTotal || 0} 分 (+${tot.gainTotal || 0}分)</td>
              <td>全部题型分值按新课标Ⅰ卷严格守恒求和</td>
              <td>累计锁定 ${tot.coreNodeTotal || 0} 个必过关核心考点</td>
              <td>低性价比压轴题统一战略舍弃</td>
              <td>${tot.allocatedHoursTotal || 0}h · ${tot.offlineLessons || 0}节(${tot.offlineHours || 0}h)</td>
              <td>每日 10.5h 双清核验 100% 驱动日历</td>
            </tr>
          </tbody>
        </table>
      </div>
    `;
  }

  function renderWorkbenchState() {
    const p = artState.profile;
    if (!p) return;
    $('artKpiStrip')?.classList.remove('hidden');
    $('artWorkbenchTabs')?.classList.remove('hidden');
    $('artMainGrid')?.classList.remove('hidden');
    $('artExportProposalBtn')?.classList.remove('hidden');
    $('artOpenMasteryBtn')?.classList.remove('hidden');
    $('artOpenLessonAdjustBtn')?.classList.toggle('hidden', p.studyMode !== 'full_time');

    const sel = $('artRecentProfileSelect');
    if (sel) {
      if (artState.recentProfiles.length > 1) {
        sel.classList.remove('hidden');
        sel.innerHTML = artState.recentProfiles.map(r =>
          `<option value="${escHtml(r.profile_id)}"${r.profile_id === p.profileId ? ' selected' : ''}>${escHtml(r.display_name)} (${r.baseline_tier}档)</option>`
        ).join('');
      } else {
        sel.classList.add('hidden');
      }
    }

    renderKpiStrip();
    renderCatalogProgressCard();
    renderStrategySummaryCard();
    renderCalendarList();
    renderWeeklySchedulePager();
    renderDayNavBar();
  }

  const LIGHT_CAT_META = {
    green: { key: 'green', icon: '🟢', label: '巩固保分', countKey: 'greenCount', btnCls: 'is-green' },
    yellow: { key: 'yellow', icon: '🟡', label: '强化抢分', countKey: 'yellowCount', btnCls: 'is-yellow' },
    red: { key: 'red', icon: '🔴', label: '重点攻克', countKey: 'redCount', btnCls: 'is-red' },
    gray: { key: 'gray', icon: '⚪', label: '战略放弃', countKey: 'grayCount', btnCls: 'is-gray' },
    all: { key: 'all', icon: '📋', label: '全部考点', countKey: 'totalNodes', btnCls: 'is-all' }
  };

  function getLightCategoryCount(obj, catKey) {
    const meta = LIGHT_CAT_META[catKey] || LIGHT_CAT_META.all;
    return Number(obj?.[meta.countKey] || 0);
  }

  function syncLightSelectionCounters() {
    const cnt = artState.selectedLightNodeIds.size;
    if ($('artLtSelCount')) $('artLtSelCount').textContent = String(cnt);
    if ($('artLightCatSelCount')) $('artLightCatSelCount').textContent = String(cnt);
    $('artLightCatClearSelBtn')?.classList.toggle('hidden', cnt === 0);
  }

  function syncLightStateFromPayload(payload, { resetExpand = false, refreshExpanded = false } = {}) {
    if (!payload || typeof payload !== 'object') return Promise.resolve();
    if (payload.catalogProgress) artState.catalogProgress = payload.catalogProgress;
    if (payload.lightSummary) {
      artState.lightSummary = payload.lightSummary;
      artState.lightSummaryProfileId = payload.profile?.profileId || artState.profile?.profileId || artState.lightSummaryProfileId || '';
    }
    if (payload.lessonNodeTags && typeof payload.lessonNodeTags === 'object') {
      artState.lessonNodeTags = payload.lessonNodeTags;
    }
    if (resetExpand) {
      artState.expandedLightSubj = '';
      artState.lightRows = [];
      artState.lightPage = 1;
      artState.lightSearch = '';
      artState.lightFilter = 'pending';
      artState.lightTableInitialized = false;
      artState.selectedLightNodeIds = new Set();
      artState.lightCatModalOpen = false;
      artState.lightCatRows = [];
      artState.lightCatPage = 1;
      artState.lightCatSearch = '';
      $('artLightCategoryModalBackdrop')?.classList.add('hidden');
      syncLightSelectionCounters();
    } else if (refreshExpanded && artState.profile?.profileId) {
      const jobs = [];
      if (artState.expandedLightSubj || artState.lightTableInitialized) jobs.push(loadExpandedLightSubjectRows({ preservePage: true }));
      if (artState.lightCatModalOpen) jobs.push(loadLightCategoryModalRows({ preservePage: true }));
      if (jobs.length) return Promise.all(jobs);
    }
    return Promise.resolve();
  }

  let _lightSummaryFetchingFor = '';
  async function ensureLightSummaryLoaded() {
    const pid = artState.profile?.profileId || '';
    if (!pid) return;
    if (artState.lightSummary && artState.lightSummaryProfileId === pid) return;
    if (_lightSummaryFetchingFor === pid) return;
    _lightSummaryFetchingFor = pid;
    try {
      const res = await apiCall(`/api/v1/art-sprint/light-table?profileId=${encodeURIComponent(pid)}&filter=${encodeURIComponent(artState.lightFilter || 'pending')}&page=1&pageSize=15`);
      if (artState.profile?.profileId === pid && res?.summary) {
        artState.lightSummary = res.summary;
        artState.lightSummaryProfileId = pid;
        if (Array.isArray(res?.nodes)) {
          artState.lightRows = res.nodes;
          artState.lightPage = Number(res.page || 1);
          artState.lightTotalPages = Math.max(1, Number(res.totalPages || 1));
          artState.lightTotalFiltered = Number(res.totalFiltered ?? res.nodes.length ?? 0);
          artState.lightTableInitialized = true;
        }
        renderKpiStrip();
        renderCatalogProgressCard();
      }
    } catch (_) {
    } finally {
      if (_lightSummaryFetchingFor === pid) _lightSummaryFetchingFor = '';
    }
  }

  async function loadExpandedLightSubjectRows({ preservePage = false, rowsOnly = false } = {}) {
    const pid = artState.profile?.profileId || '';
    const subj = artState.expandedLightSubj || '';
    if (!pid) return;
    if (!preservePage) artState.lightPage = 1;
    try {
      const qs = new URLSearchParams({
        profileId: pid,
        subjectKey: subj,
        filter: artState.lightFilter || 'pending',
        search: (artState.lightSearch || '').trim(),
        page: String(artState.lightPage || 1),
        pageSize: String(artState.lightPageSize || 15)
      });
      const res = await apiCall(`/api/v1/art-sprint/light-table?${qs.toString()}`);
      if (artState.profile?.profileId !== pid) return;
      if (res?.summary) {
        artState.lightSummary = res.summary;
        artState.lightSummaryProfileId = pid;
        renderKpiStrip();
      }
      artState.lightRows = Array.isArray(res?.nodes) ? res.nodes : [];
      artState.lightPage = Number(res?.page || 1);
      artState.lightTotalPages = Math.max(1, Number(res?.totalPages || 1));
      artState.lightTotalFiltered = Number(res?.totalFiltered ?? artState.lightRows.length ?? 0);
      artState.lightTableInitialized = true;
      if (rowsOnly && $('artLtTableContainer')) {
        renderLightTableRowsOnly();
      } else {
        renderCatalogProgressCard();
      }
    } catch (err) {
      showToast(`加载考点消灯明细失败：${err.message}`, 3200);
    }
  }

  function formatLightTimeCell(row) {
    if (!row) return '--';
    if (row.currentLight === 'gray') {
      return row.plannedSlotLabel || '—（战略舍弃，不占冲刺时间）';
    }
    if (row.currentLight === 'green') {
      const m = String(row.clearedAt || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return `已于 ${m[2]}-${m[3]} 消灯过关`;
      return row.plannedSlotLabel || '巩固保分 · 低频保温';
    }
    if (row.plannedSlotLabel) {
      const cleaned = String(row.plannedSlotLabel).replace(/（[^）]+）$/, '');
      const m = cleaned.match(/^(\d{1,2})月(\d{1,2})日(\s*·\s*.+)$/);
      if (m) return `${m[1].padStart(2, '0')}月${m[2].padStart(2, '0')}日${m[3]}`;
      return cleaned;
    }
    return row.plannedDate ? `${row.plannedDate.slice(5)} · 自主刷题` : '待排期攻克';
  }

  function getLightTimeCellClass(row) {
    const lbl = String(row?.plannedSlotLabel || '');
    if (lbl.includes('面授正课')) return 'art-lt-time-cell is-offline';
    if (lbl.includes('专项攻坚')) return 'art-lt-time-cell is-focused';
    return 'art-lt-time-cell';
  }

  function buildLightRowsTableHtml() {
    const rows = Array.isArray(artState.lightRows) ? artState.lightRows : [];
    const selSet = artState.selectedLightNodeIds;
    const activeSelectable = rows.filter(r => r && r.nodeId);
    const allPageChecked = activeSelectable.length > 0 && activeSelectable.every(r => selSet.has(r.nodeId));
    const selCntEl = $('artLtSelCount');
    if (selCntEl) selCntEl.textContent = String(selSet.size);

    return `
      <div class="art-lt-table-wrap">
        <table class="art-lt-table">
          <thead>
            <tr>
              <th style="width:34px; text-align:center;">
                <input type="checkbox" id="artLtCheckAllPage" ${allPageChecked ? 'checked' : ''} title="全选当前页考点" />
              </th>
              <th style="width:62px;">学科</th>
              <th style="width:74px;">当前灯色</th>
              <th>章节 · 考点名称（点击查看母题与 9 维精讲）</th>
              <th style="width:86px;">处理策略</th>
              <th style="width:138px;">计划攻克 / 消灯</th>
              <th style="width:142px; text-align:right;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map(r => {
              const checked = selSet.has(r.nodeId);
              const badgeCls = ['green', 'yellow', 'red', 'gray'].includes(r.currentLight) ? r.currentLight : 'yellow';
              const lightText = r.currentLight === 'green' ? '🟢 绿灯'
                : (r.currentLight === 'red' ? '🔴 红灯' : (r.currentLight === 'gray' ? '⚪ 灰灯' : '🟡 黄灯'));
              const lockBadge = r.stubbornLocked
                ? `<span class="art-lock-badge" title="正在特别死磕专区进行第1/2轮复测，通关前不可手动点绿">🔒 死磕红灯锁定</span>`
                : '';
              const subjLbl = r.subjectLabel || SUBJECT_LABELS[r.subjectKey] || r.subjectKey || '';
              return `
                <tr class="${r.currentLight === 'gray' ? 'is-row-gray' : ''}">
                  <td style="text-align:center;">
                    <input type="checkbox" data-art-lt-check="${escHtml(r.nodeId)}" ${checked ? 'checked' : ''} />
                  </td>
                  <td><span class="badge badge-navy">${escHtml(subjLbl)}</span></td>
                  <td style="white-space:nowrap; font-weight:700;">${lightText}${lockBadge}</td>
                  <td class="art-lt-node-cell">
                    <button type="button" class="art-lt-node-link" data-art-node-study="${escHtml(r.nodeId)}">${escHtml(r.nodeTitle || r.nodeId)}</button>
                    ${r.chapterTitle ? `<div class="art-lt-chap-sub">${escHtml(r.chapterTitle)}</div>` : ''}
                  </td>
                  <td><span class="art-lt-badge ${badgeCls}">${escHtml(r.strategyTag || '强化抢分')}</span></td>
                  <td class="${getLightTimeCellClass(r)}">${escHtml(formatLightTimeCell(r))}</td>
                  <td class="art-lt-act-cell">
                    <div class="art-lt-cat-row-actions">
                      <button type="button" class="art-slot-mini-btn" data-art-node-study="${escHtml(r.nodeId)}">📖 解析</button>
                      <button type="button" class="art-slot-mini-btn is-handout" data-art-row-handout="${escHtml(r.nodeId)}">⚡ 讲义</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('') : `
              <tr>
                <td colspan="7" style="text-align:center; padding:18px; color:var(--muted);">${artState.lightTableInitialized ? '当前筛选条件下暂无匹配考点' : '正在加载考点消灯列表（每页 15 条）...'}</td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
      <div class="art-lt-pager">
        <span>共筛选出 <strong>${artState.lightTotalFiltered || 0}</strong> 个考点 · 当前第 <strong>${artState.lightPage}</strong> / ${artState.lightTotalPages} 页（每页 ${artState.lightPageSize || 15} 条）</span>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="btn btn-outline btn-sm" data-art-lt-page="${Math.max(1, artState.lightPage - 1)}" ${artState.lightPage <= 1 ? 'disabled' : ''}>← 上一页</button>
          <button type="button" class="btn btn-outline btn-sm" data-art-lt-page="${Math.min(artState.lightTotalPages, artState.lightPage + 1)}" ${artState.lightPage >= artState.lightTotalPages ? 'disabled' : ''}>下一页 →</button>
        </div>
      </div>
    `;
  }

  function renderLightTableRowsOnly() {
    const box = $('artLtTableContainer');
    if (box) box.innerHTML = buildLightRowsTableHtml();
    syncLightSelectionCounters();
  }

  function buildLightOverviewCountPillsHtml(tot = {}, { activeKey = '', openAttr = 'data-art-lt-cat-open' } = {}) {
    const defs = [
      { key: 'green', text: `🟢 巩固保分 ${tot.greenCount || 0}` },
      { key: 'yellow', text: `🟡 强化抢分 ${tot.yellowCount || 0}` },
      { key: 'red', text: `🔴 重点攻克 ${tot.redCount || 0}` },
      { key: 'gray', text: `⚪ 战略放弃 ${tot.grayCount || 0}` },
      { key: 'all', text: `共 ${tot.totalNodes || 0} 考点` }
    ];
    return defs.map(d => {
      const meta = LIGHT_CAT_META[d.key];
      const isAct = activeKey && activeKey === d.key;
      return `<button type="button" class="art-lt-count-btn ${meta.btnCls}${isAct ? ' is-active' : ''}" ${openAttr}="${d.key}" title="点击查看【${escHtml(meta.label)}】全部考点明细">${d.text}<span class="art-lt-pill-arrow" aria-hidden="true">▸</span></button>`;
    }).join('');
  }

  function renderLightCategoryModalChrome() {
    const summary = (artState.lightSummary && artState.lightSummaryProfileId === artState.profile?.profileId)
      ? artState.lightSummary
      : null;
    const tot = summary?.totals || {};
    const subjs = Array.isArray(summary?.subjects) ? summary.subjects : [];
    const catKey = LIGHT_CAT_META[artState.lightCatFilter] ? artState.lightCatFilter : 'all';
    const meta = LIGHT_CAT_META[catKey];
    const totalInCat = getLightCategoryCount(tot, catKey);

    if ($('artLightCatModalTitle')) {
      $('artLightCatModalTitle').textContent = catKey === 'all'
        ? `📋 全科全部考点明细（共 ${totalInCat} 考点）`
        : `${meta.icon} 全科「${meta.label}」考点明细（共 ${totalInCat} 考点）`;
    }

    if ($('artLightCatModalBreakdown')) {
      if (subjs.length) {
        const sortedSubjs = subjs.slice().sort((a, b) => getLightCategoryCount(b, catKey) - getLightCategoryCount(a, catKey));
        const breakdownStr = sortedSubjs.map(s => `${s.subjectLabel} ${getLightCategoryCount(s, catKey)}`).join(' · ');
        $('artLightCatModalBreakdown').textContent = `${meta.icon} ${meta.label} ${totalInCat}：${breakdownStr}`;
      } else {
        $('artLightCatModalBreakdown').textContent = '正在同步全科六科分布...';
      }
    }

    if ($('artLightCatFilterTabs')) {
      $('artLightCatFilterTabs').innerHTML = buildLightOverviewCountPillsHtml(tot, {
        activeKey: catKey,
        openAttr: 'data-art-ltcat-filter'
      });
    }

    if ($('artLightCatSubjTabs')) {
      const curSubj = artState.lightCatSubject || '';
      const tabsHtml = [
        `<button type="button" class="art-lt-cat-subj-tab${curSubj === '' ? ' active' : ''}" data-art-ltcat-subj="">全部六科 (${totalInCat})</button>`,
        ...subjs.map(s => {
          const cnt = getLightCategoryCount(s, catKey);
          return `<button type="button" class="art-lt-cat-subj-tab${curSubj === s.subjectKey ? ' active' : ''}" data-art-ltcat-subj="${escHtml(s.subjectKey)}">${escHtml(s.subjectLabel)} (${cnt})</button>`;
        })
      ].join('');
      $('artLightCatSubjTabs').innerHTML = tabsHtml;
    }

    syncLightSelectionCounters();
  }

  function buildLightCategoryTableHtml() {
    if (artState.lightCatLoading && !(artState.lightCatRows || []).length) {
      return '<div class="notice-box" style="margin:0;">⏳ 正在从 D1 云端加载跨学科分类考点明细...</div>';
    }
    const rows = Array.isArray(artState.lightCatRows) ? artState.lightCatRows : [];
    const selSet = artState.selectedLightNodeIds;
    const activeSelectable = rows.filter(r => r && r.nodeId);
    const allPageChecked = activeSelectable.length > 0 && activeSelectable.every(r => selSet.has(r.nodeId));
    syncLightSelectionCounters();

    return `
      <div class="art-lt-table-wrap">
        <table class="art-lt-table">
          <thead>
            <tr>
              <th style="width:34px; text-align:center;">
                <input type="checkbox" id="artLightCatCheckAllPage" ${allPageChecked ? 'checked' : ''} title="全选当前页考点" />
              </th>
              <th style="width:58px;">学科</th>
              <th style="width:112px;">灯色与策略</th>
              <th>章节 · 考点名称（点击查看母题精讲）</th>
              <th style="width:138px;">计划攻克 / 消灯</th>
              <th style="width:142px; text-align:right;">操作</th>
            </tr>
          </thead>
          <tbody>
            ${rows.length ? rows.map(r => {
              const checked = selSet.has(r.nodeId);
              const badgeCls = ['green', 'yellow', 'red', 'gray'].includes(r.currentLight) ? r.currentLight : 'yellow';
              const lightIcon = r.currentLight === 'green' ? '🟢'
                : (r.currentLight === 'red' ? '🔴' : (r.currentLight === 'gray' ? '⚪' : '🟡'));
              return `
                <tr class="${r.currentLight === 'gray' ? 'is-row-gray' : ''}">
                  <td style="text-align:center;">
                    <input type="checkbox" data-art-ltcat-check="${escHtml(r.nodeId)}" ${checked ? 'checked' : ''} />
                  </td>
                  <td><span class="badge badge-navy">${escHtml(r.subjectLabel || SUBJECT_LABELS[r.subjectKey] || r.subjectKey || '')}</span></td>
                  <td style="white-space:nowrap;">
                    <span style="margin-right:4px;">${lightIcon}</span>
                    <span class="art-lt-badge ${badgeCls}">${escHtml(r.strategyTag || '强化抢分')}</span>
                  </td>
                  <td class="art-lt-node-cell">
                    <button type="button" class="art-lt-node-link" data-art-node-study="${escHtml(r.nodeId)}">${escHtml(r.nodeTitle || r.nodeId)}</button>
                    ${r.chapterTitle ? `<div class="art-lt-chap-sub">${escHtml(r.chapterTitle)}</div>` : ''}
                  </td>
                  <td class="${getLightTimeCellClass(r)}">${escHtml(formatLightTimeCell(r))}</td>
                  <td class="art-lt-act-cell">
                    <div class="art-lt-cat-row-actions">
                      <button type="button" class="art-slot-mini-btn" data-art-node-study="${escHtml(r.nodeId)}">📖 解析</button>
                      <button type="button" class="art-slot-mini-btn is-handout" data-art-row-handout="${escHtml(r.nodeId)}">⚡ 讲义</button>
                    </div>
                  </td>
                </tr>
              `;
            }).join('') : `
              <tr>
                <td colspan="6" style="text-align:center; padding:22px; color:var(--muted);">当前分类与筛选条件下暂无匹配考点</td>
              </tr>
            `}
          </tbody>
        </table>
      </div>
      <div class="art-lt-pager">
        <span>共筛选出 <strong>${artState.lightCatTotalFiltered || 0}</strong> 个考点 · 当前第 <strong>${artState.lightCatPage}</strong> / ${artState.lightCatTotalPages} 页</span>
        <div style="display:flex; gap:6px; align-items:center;">
          <button type="button" class="btn btn-outline btn-sm" data-art-ltcat-page="${Math.max(1, artState.lightCatPage - 1)}" ${artState.lightCatPage <= 1 ? 'disabled' : ''}>← 上一页</button>
          <button type="button" class="btn btn-outline btn-sm" data-art-ltcat-page="${Math.min(artState.lightCatTotalPages, artState.lightCatPage + 1)}" ${artState.lightCatPage >= artState.lightCatTotalPages ? 'disabled' : ''}>下一页 →</button>
        </div>
      </div>
    `;
  }

  function renderLightCategoryTableOnly() {
    const box = $('artLightCatTableContainer');
    if (box) box.innerHTML = buildLightCategoryTableHtml();
    syncLightSelectionCounters();
  }

  async function loadLightCategoryModalRows({ preservePage = false } = {}) {
    const pid = artState.profile?.profileId || '';
    if (!pid) return;
    if (!preservePage) artState.lightCatPage = 1;
    artState.lightCatLoading = true;
    renderLightCategoryTableOnly();
    try {
      const qs = new URLSearchParams({
        profileId: pid,
        subjectKey: artState.lightCatSubject || '',
        filter: artState.lightCatFilter || 'all',
        search: (artState.lightCatSearch || '').trim(),
        page: String(artState.lightCatPage || 1),
        pageSize: String(artState.lightCatPageSize || 40)
      });
      const res = await apiCall(`/api/v1/art-sprint/light-table?${qs.toString()}`);
      if (artState.profile?.profileId !== pid) return;
      if (res?.summary) {
        artState.lightSummary = res.summary;
        artState.lightSummaryProfileId = pid;
        renderKpiStrip();
        renderCatalogProgressCard();
      }
      artState.lightCatRows = Array.isArray(res?.nodes) ? res.nodes : [];
      artState.lightCatPage = Number(res?.page || 1);
      artState.lightCatTotalPages = Math.max(1, Number(res?.totalPages || 1));
      artState.lightCatTotalFiltered = Number(res?.totalFiltered ?? artState.lightCatRows.length ?? 0);
    } catch (err) {
      showToast(`加载分类考点明细失败：${err.message}`, 3200);
    } finally {
      artState.lightCatLoading = false;
      if (artState.lightCatModalOpen) {
        renderLightCategoryModalChrome();
        renderLightCategoryTableOnly();
      }
    }
  }

  async function openLightCategoryModal(categoryKey = 'red', subjectKey = '') {
    if (!artState.profile?.profileId) {
      showToast('请先生成或加载一位学生的冲刺档案');
      return;
    }
    artState.lightCatModalOpen = true;
    artState.lightCatFilter = LIGHT_CAT_META[categoryKey] ? categoryKey : 'all';
    artState.lightCatSubject = SUBJECT_LABELS[subjectKey] ? subjectKey : '';
    artState.lightCatPage = 1;
    artState.lightCatSearch = '';
    artState.lightCatRows = [];
    if ($('artLightCatSearchInput')) $('artLightCatSearchInput').value = '';
    $('artLightCategoryModalBackdrop')?.classList.remove('hidden');
    renderCatalogProgressCard();
    renderLightCategoryModalChrome();
    await loadLightCategoryModalRows();
  }

  function closeLightCategoryModal() {
    artState.lightCatModalOpen = false;
    $('artLightCategoryModalBackdrop')?.classList.add('hidden');
    renderCatalogProgressCard();
  }

  async function exportLightCategoryDocx(triggerBtn = null) {
    if (!artState.profile?.profileId || !window.MingshiDownloads) {
      showToast('请先生成或加载冲刺学生档案');
      return;
    }
    await window.MingshiDownloads.exportDocx({
      docType: 'light_category_list',
      profileId: artState.profile.profileId,
      filter: artState.lightCatFilter || 'all',
      subjectKey: artState.lightCatSubject || '',
      search: (artState.lightCatSearch || '').trim()
    }, { triggerBtn, loadingText: '⏳ 导出分类清单...' });
  }

  function renderCatalogProgressCard() {
    const card = $('artCatalogProgressCard');
    const p = artState.profile;
    if (!card || !p) {
      card?.classList.add('hidden');
      return;
    }
    const summary = (artState.lightSummary && artState.lightSummaryProfileId === p.profileId)
      ? artState.lightSummary
      : null;

    if (!summary || !Array.isArray(summary.subjects) || !summary.subjects.length) {
      card.classList.remove('hidden');
      card.innerHTML = `<div style="padding:12px; font-size:13px; color:var(--muted);">正在同步全科 2,467 考点目录消灯总表与动态预测数据...</div>`;
      ensureLightSummaryLoaded();
      return;
    }

    card.classList.remove('hidden');
    const tot = summary.totals || {};
    const expSubj = artState.expandedLightSubj || '';
    const filterDefs = [
      { key: 'pending', label: '🔥 待攻红灯 / 待消黄灯' },
      { key: 'red', label: '🔴 仅红灯' },
      { key: 'yellow', label: '🟡 仅黄灯' },
      { key: 'green', label: '🟢 仅绿灯' },
      { key: 'gray', label: '⚪ 战略放弃' },
      { key: 'all', label: '全部状态' }
    ];
    const subjPills = [
      `<button type="button" class="art-filter-btn${expSubj === '' ? ' active' : ''}" data-art-lt-subj="">全部六科</button>`,
      ...summary.subjects.map(s =>
        `<button type="button" class="art-filter-btn${expSubj === s.subjectKey ? ' active' : ''}" data-art-lt-subj="${escHtml(s.subjectKey)}">${escHtml(s.subjectLabel)} (${s.totalNodes})</button>`
      )
    ].join('');

    const scoreGain = Number(summary.scoreGain || 0);
    card.innerHTML = `
      <div class="art-lt-head">
        <div>
          <strong style="font-size:15px; color:var(--primary);">🚦 全科考点目录消灯总表（每页 15 条分页 · 默认待攻红/黄灯）</strong>
          <div style="font-size:12px; color:var(--muted); margin-top:2px;">
            按学科与红/黄/绿灯状态筛选，支持点击考点直查精讲、勾选多考点直出《靶向消灯讲义与过关卷》
          </div>
        </div>
        <div class="art-lt-head-actions">
          <button type="button" id="artInlineEditMasteryBtn" class="btn btn-outline btn-sm">调整 A/B/C/D 定级</button>
          <button type="button" id="artExportLightReportDocxBtn" class="btn btn-primary btn-sm">📥 导出消灯进步报告 Word (.docx)</button>
        </div>
      </div>

      <div id="artLtDirtyBannerSlot">${buildCatalogDirtyBannerHtml(tot.totalNodes || 2467)}</div>

      <div class="art-lt-score-strip">
        <div class="art-lt-score-jump">
          <span>摸底 <strong>${summary.baselineScore ?? p.baselineTotalScore ?? '--'}</strong> 分 → 实时预期 <strong>${summary.currentExpectedScore ?? '--'}</strong> 分</span>
          <span class="art-lt-score-pill">${scoreGain >= 0 ? `+${scoreGain}` : scoreGain} 分 · 消灯完成率 ${Number(summary.clearPct || 0).toFixed(1)}%</span>
        </div>
        <div class="art-lt-count-pills" role="group" aria-label="按消灯分类快速查看全科明细">
          ${buildLightOverviewCountPillsHtml(tot, { activeKey: artState.lightCatModalOpen ? artState.lightCatFilter : '' })}
        </div>
      </div>

      <div class="art-lt-panel">
        <div class="art-lt-subj-pills" style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px;" role="group" aria-label="按学科筛选">
          ${subjPills}
        </div>
        <div class="art-lt-toolbar">
          <div class="art-lt-filters">
            ${filterDefs.map(fd => `
              <button type="button" class="art-filter-btn${(artState.lightFilter || 'pending') === fd.key ? ' active' : ''}" data-art-lt-filter="${fd.key}">${fd.label}</button>
            `).join('')}
          </div>
          <div class="art-lt-controls-right">
            <input type="search" id="artLtSearchInput" class="art-lt-search" value="${escHtml(artState.lightSearch || '')}" placeholder="搜索考点关键词 / 章节名..." />
            <button type="button" id="artLtBatchHandoutBtn" class="btn btn-primary btn-sm">⚡ 打包生成靶向讲义与过关卷 (<span id="artLtSelCount">${artState.selectedLightNodeIds.size}</span>)</button>
          </div>
        </div>
        <div id="artLtTableContainer">${buildLightRowsTableHtml()}</div>
      </div>
    `;
  }

  function renderCalendarList() {
    const listEl = $('artCalendarList');
    if (!listEl) return;
    const filter = artState.calFilter || 'all';
    const filtered = artState.tasks.filter(t => filter === 'all' || t.taskKind === filter);
    if ($('artCalCountBadge')) $('artCalCountBadge').textContent = `${filtered.length} 天`;

    if (!filtered.length) {
      listEl.innerHTML = `<div class="notice-box" style="margin:0;">当前筛选条件下暂无日历条目</div>`;
      return;
    }

    listEl.innerHTML = filtered.map(t => {
      const isActive = artState.activeTask?.taskId === t.taskId;
      const isMock = t.taskKind === 'mock_day';
      const isRest = t.taskKind === 'rest_day';
      const isRemedy = t.taskKind === 'remedy';
      const lessons = Array.isArray(t.offlineLessons) ? t.offlineLessons : [];
      const subLabels = (t.subjectKeys || []).map(k => SUBJECT_LABELS[k] || k).join('/');

      let statusBadge = '<span class="badge badge-navy">待学习</span>';
      if (isRest) statusBadge = '<span class="badge" style="background:#E2E8F0;color:#475569;">周一休整</span>';
      else if (isMock) statusBadge = '<span class="badge badge-gold">阶段模考留白</span>';
      else if (t.reclearPassed) statusBadge = '<span class="badge badge-green">🟢 已二次消灯</span>';
      else if (t.teacherPrepStatus === 'lectured') statusBadge = '<span class="badge badge-gold">待二次巩固</span>';
      else if (t.status === 'red_light_pending') statusBadge = '<span class="badge" style="background:#fee2e2;color:#b91c1c;">🚨 红灯待决策</span>';
      else if (t.status === 'graded' && t.redLightTriggered) {
        const tag = t.redLightChoice === 'extend_days' ? `顺延+${t.redLightDeltaDays}天` : `调分${t.redLightDeltaScore}`;
        statusBadge = `<span class="badge badge-gold">${tag}</span>`;
      } else if (t.status === 'graded') {
        statusBadge = `<span class="badge badge-green">已清 ${Math.round((t.accuracyRate || 1) * 100)}%</span>`;
      } else if (t.status === 'printed') {
        statusBadge = '<span class="badge badge-navy">已打印</span>';
      }

      const lessonTag = lessons.length ? ` · 1对1×${lessons.length}节` : '';
      const clsExtra = isMock ? ' is-mock' : (isRest ? ' is-rest' : (isRemedy ? ' is-remedy' : ''));
      let focusLine = '';
      if (!isRest && !isMock) {
        if (t.dayFocus?.focusTitle) {
          focusLine = t.dayFocus.focusTitle;
        } else {
          const leadKey = lessons[0]?.subjectKey || t.subjectKeys?.[0] || 'math';
          const stratRow = artState.profile?.workloadBudget?.strategyTable?.rows?.find(r => r.subjectKey === leadKey);
          const phases = stratRow?.focusPhases || CLIENT_PAPER_BLUEPRINTS[leadKey]?.dailyFocusTemplates || [];
          focusLine = phases.length
            ? phases[Math.max(0, Number(t.dayIndex || 1) - 1) % phases.length]
            : `${SUBJECT_LABELS[leadKey] || leadKey} · 核心高频题型靶向突破`;
        }
      }

      return `
        <button type="button" class="art-cal-item${isActive ? ' active' : ''}${clsExtra}" data-art-task-id="${escHtml(t.taskId)}">
          <div class="art-cal-head">
            <span>Day ${t.dayIndex} · ${escHtml(t.taskDate)}</span>
            ${statusBadge}
          </div>
          <div class="art-cal-subjects">
            <span>${isRest ? '🛌 周一固定休整调频' : (isMock ? '📌 阶段模考日（不排新题）' : `${escHtml(subLabels)}${lessonTag}`)}</span>
            <span>${isRest || isMock ? '--' : `${t.totalQuestions}题 · ${t.saturationPct || 92}%`}</span>
          </div>
          ${focusLine ? `<div class="art-cal-focus">🎯 ${escHtml(focusLine)}</div>` : ''}
        </button>
      `;
    }).join('');
  }

  async function selectDayTask(taskId) {
    if (!taskId) return;
    try {
      const data = await apiCall(`/api/v1/art-sprint/task-detail?taskId=${encodeURIComponent(taskId)}`);
      if (data.profile) artState.profile = data.profile;
      artState.activeTask = data.task;
      artState.activeQuestions = data.questions || [];
      artState.wrongSet = new Set(data.task?.wrongQIds || []);
      artState.viewedStudySet = new Set(data.viewedStudyQIds || []);
      syncLightStateFromPayload(data);
      if (data.lightSummary) renderCatalogProgressCard();
      renderCalendarList();
      renderActiveTaskPane();
    } catch (err) {
      showToast(`加载任务单失败：${err.message}`, 3200);
    }
  }

  function computeClientTimeSummary(t) {
    if (t?.timeSummary && Number(t.timeSummary.totalNetMinutes) >= 0) return t.timeSummary;
    let offlineMinutes = 0;
    let practiceMinutes = 0;
    let recitationMinutes = 0;
    let reclearMinutes = 0;
    for (const r of (t?.dailySchedule || [])) {
      const m = Number(r?.minutes || 0);
      if (!m) continue;
      if (r.category === 'offline' || r.type === 'offline_lesson') offlineMinutes += m;
      else if (r.category === 'recitation') recitationMinutes += m;
      else if (r.category === 'reclear') reclearMinutes += m;
      else if (r.category === 'practice' || r.type === 'self_study') practiceMinutes += m;
    }
    const h = m => Number((m / 60).toFixed(2));
    const total = offlineMinutes + practiceMinutes + recitationMinutes + reclearMinutes;
    return {
      offlineMinutes, practiceMinutes, recitationMinutes, reclearMinutes,
      offlineHours: h(offlineMinutes),
      practiceHours: h(practiceMinutes),
      recitationHours: h(recitationMinutes),
      reclearHours: h(reclearMinutes),
      totalNetMinutes: total,
      totalNetHours: h(total)
    };
  }

  function renderTimeSummaryBarHtml(t) {
    if (!t || t.taskKind !== 'study') return '';
    const ts = computeClientTimeSummary(t);
    return `
      <div class="art-time-summary-bar">
        <strong style="color:var(--primary);">📊 今日时间分配统计：</strong>
        <span class="art-time-pill is-offline">线下上课 ${ts.offlineHours} 小时</span>
        <span class="art-time-pill is-practice">自主刷题 ${ts.practiceHours} 小时</span>
        <span class="art-time-pill is-recit">背诵记忆 ${ts.recitationHours} 小时</span>
        <span class="art-time-pill is-reclear">二次巩固 ${ts.reclearHours} 小时</span>
        <span class="art-time-pill is-total">合计 ${ts.totalNetHours} 小时</span>
      </div>
    `;
  }

  function renderDailyScheduleCard(t, p) {
    const card = $('artDailyScheduleCard');
    if (!card) return;
    const sched = Array.isArray(t.dailySchedule) ? t.dailySchedule : [];
    const lessons = Array.isArray(t.offlineLessons) ? t.offlineLessons : [];
    if (!sched.length) {
      card.classList.add('hidden');
      return;
    }
    card.classList.remove('hidden');

    const lessonSummary = lessons.length
      ? `今日线下 1 对 1（单节 2h，绝不同科）：${lessons.map(l => `${l.time} ${l.subjectLabel}`).join(' ｜ ')}`
      : (t.taskKind === 'study' ? '今日无线下 1 对 1，10.5h 全部由高饱和自主攻关+双清任务填满' : '');

    const catTag = r => {
      if (r.category === 'offline' || r.type === 'offline_lesson') return '<span class="badge badge-gold">面授1对1</span>';
      if (r.category === 'recitation') return '<span class="badge badge-green">背诵过关</span>';
      if (r.category === 'reclear') return '<span class="badge" style="background:#fee2e2;color:#b91c1c;">二次消灯</span>';
      if (r.type === 'break' || r.type === 'rest') return '<span class="badge" style="background:#e2e8f0;color:#475569;">科学休整</span>';
      return '<span class="badge badge-navy">自主刷题</span>';
    };

    card.innerHTML = `
      <div class="card-head" style="margin-bottom:6px; gap:8px; flex-wrap:wrap;">
        <div>
          <strong style="font-size:15px; color:var(--primary);">⏰ 当日 08:30 – 21:30 精确到分钟作息与执行时间表</strong>
          ${lessonSummary ? `<div style="font-size:12px; color:var(--accent); margin-top:2px;">${escHtml(lessonSummary)}</div>` : ''}
        </div>
        <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
          ${(t.taskKind === 'study' || t.taskKind === 'remedy') ? `
            <button type="button" id="artOpenPacketBtn" class="btn btn-primary btn-sm">📋 查看/编辑今日完整任务与讲义（可多页打印）</button>
            ${p?.studyMode === 'full_time' ? `<button type="button" id="artOpenDayEditBtn" class="btn btn-outline btn-sm">✏️ 调整今日课表与任务</button>` : ''}
          ` : ''}
          <span class="badge ${t.taskKind === 'study' ? 'badge-green' : 'badge-gold'}">
            ${t.taskKind === 'study' ? `自习饱和度 ${t.saturationPct || 92.5}%` : (t.taskKind === 'rest_day' ? '周一调频休整' : '阶段模考留白')}
          </span>
        </div>
      </div>
      ${renderTimeSummaryBarHtml(t)}
      <div class="art-schedule-grid">
        ${sched.map((row, idx) => {
          const isBreak = row.type === 'break' || row.type === 'rest' || row.category === 'rest' || row.type === 'mock' || t.taskKind === 'rest_day' || t.taskKind === 'mock_day';
          const slotKey = String(row.slotId || '');
          const isOffline = (row.category === 'offline' || row.type === 'offline_lesson');
          const clickable = Boolean(slotKey && !isBreak);
          const rawSlotTags = isOffline
            ? (artState.lessonNodeTags?.bySlotId?.[slotKey] || artState.lessonNodeTags?.bySubject?.[row.subjectKey] || [])
            : [];
          // 严格按 nodeId 与规范化标题双保险去重，绝不出现重复靶向考点标签
          const slotTagMap = new Map();
          const slotTitleSet = new Set();
          for (const nd of rawSlotTags) {
            if (!nd || !nd.nodeId || slotTagMap.has(nd.nodeId)) continue;
            const normT = String(nd.nodeTitle || '').replace(/\s+/g, ' ').trim();
            if (normT && slotTitleSet.has(normT)) continue;
            if (normT) slotTitleSet.add(normT);
            slotTagMap.set(nd.nodeId, nd);
          }
          const slotTags = Array.from(slotTagMap.values());
          const cls = isOffline
            ? ' is-lesson'
            : (row.category === 'recitation'
              ? ' is-recit'
              : (row.category === 'reclear'
                ? ' is-reclear'
                : (isBreak ? ' is-break' : '')));
          return `
            <div class="art-sched-row${cls}${clickable ? ' is-clickable' : ''}"${clickable ? ` data-art-slot-row="${escHtml(slotKey)}" title="点击查看或单独打印本时段内容"` : ''}>
              <div class="art-sched-time">${escHtml(row.time || '')}</div>
              <div style="flex:1; min-width:0;">
                <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
                  ${catTag(row)}
                  <strong>${escHtml(row.title || '')}</strong>
                </div>
                ${row.detail ? `<div style="font-size:12px; color:var(--muted); margin-top:2px;">${escHtml(row.detail)}</div>` : ''}
                ${slotTags.length ? `
                  <div class="art-lesson-tags">
                    <span style="font-size:11px; color:#92400E; font-weight:700; align-self:center;">本节靶向考点：</span>
                    ${slotTags.map(nd => `
                      <button type="button" class="art-lesson-node-chip${nd.isPriorityWrongPoint ? ' is-priority-wrong' : ''}" data-art-node-study="${escHtml(nd.nodeId)}" title="点击查看《${escHtml(nd.nodeTitle)}》精讲与母题">
                        <span>${escHtml(nd.lightIcon || (nd.currentLight === 'red' ? '🔴' : '🟡'))}</span>
                        <span>${escHtml(nd.nodeTitle)}</span>
                        ${nd.isPriorityWrongPoint ? '<span class="art-lock-badge" style="margin-left:3px;">优先讲评昨日错题</span>' : ''}
                      </button>
                    `).join('')}
                  </div>
                ` : ''}
              </div>
              <div class="art-sched-right">
                ${row.minutes ? `<span class="badge badge-navy" style="white-space:nowrap;">${row.minutes}m</span>` : ''}
                ${clickable ? `
                  <div class="art-sched-actions">
                    ${isOffline ? `
                      <button type="button" class="art-slot-mini-btn is-handout" data-art-lesson-handout="${escHtml(slotKey)}" data-art-lesson-subj="${escHtml(row.subjectKey || '')}" data-art-lesson-title="${escHtml(row.title || '')}">📖 生成本节讲义与习题</button>
                    ` : ''}
                    <button type="button" class="art-slot-mini-btn" data-art-slot-view="${escHtml(slotKey)}">📋 查看详情</button>
                    <button type="button" class="art-slot-mini-btn is-print" data-art-slot-print="${escHtml(slotKey)}">📄 导出 Word</button>
                  </div>
                ` : ''}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;
    renderMath(card);
  }

  function renderActiveTaskPane() {
    const t = artState.activeTask;
    const p = artState.profile;
    const sheet = $('artPrintSheet');
    if (!t || !p || !sheet) return;

    const subText = (t.subjectKeys || []).map(k => SUBJECT_LABELS[k] || k).join(' + ');
    const kindLabel = t.taskKind === 'rest_day'
      ? '周一固定休整调频日'
      : (t.taskKind === 'mock_day'
        ? '阶段模考自动留白日'
        : (t.taskKind === 'remedy' ? '红灯《薄弱补救包》巩固日' : '每日双清过关任务单'));
    $('artActiveDayTitle').textContent = `Day ${t.dayIndex}（${t.taskDate}）· ${kindLabel}`;
    const focusNote = t.dayFocus?.focusTitle ? ` ｜ 主攻：${t.dayFocus.focusTitle}` : '';
    $('artActiveDayMeta').textContent = `科目：${subText || '--'}${focusNote} ｜ 题量：${t.totalQuestions} 题 ｜ 1对1课：${(t.offlineLessons || []).length} 节${t.printedAt ? ' ｜ 已打印' : ''}`;

    const disableActions = t.taskKind === 'mock_day' || t.taskKind === 'rest_day';
    $('artPrintTaskBtn').disabled = t.taskKind === 'rest_day';
    $('artToggleGradeBtn').disabled = disableActions;
    if (disableActions) $('artGradingPanel')?.classList.add('hidden');

    renderDayNavBar();
    renderDailyScheduleCard(t, p);

    const redPending = Boolean(t.redLightTriggered && t.redLightChoice === 'none');
    const alertBar = $('artRedLightAlertBar');
    if (alertBar) {
      alertBar.classList.toggle('hidden', !redPending);
      if (redPending && $('artRedLightAlertText')) {
        $('artRedLightAlertText').textContent = `🚨 红灯警示：${t.redLightReason || '低于70%或核心母题失分'}，请完成双选决策（并进入面授二次消灯）。`;
      }
    }

    renderGradingChips();

    if (t.taskKind === 'rest_day') {
      sheet.innerHTML = `
        <div class="art-print-header">
          <h3 class="art-print-title">🛌 Day ${t.dayIndex}（${escHtml(t.taskDate)}）· 周一固定休整调频日</h3>
        </div>
        <div class="notice-box" style="margin:0;">
          <strong>全脱产科学休整原则：</strong> 每周一固定留白休整（不排 1 对 1 面授课与新刷题单），用于体能恢复与错题笔记自主整理，保证周二至周日每日 10.5 小时净学高效运转。
        </div>
      `;
      renderMath(sheet);
      return;
    }

    if (t.taskKind === 'mock_day') {
      sheet.innerHTML = `
        <div class="art-print-header">
          <h3 class="art-print-title">📌 Day ${t.dayIndex}（${escHtml(t.taskDate)}）· 阶段全真模考留白日</h3>
          <div class="art-print-meta-row">
            <span><strong>学员：</strong>${escHtml(p.displayName)}</span>
            <span><strong>触发机制：</strong>每 10 个有效学习日自动留白</span>
            <span><strong>当前预期总分：</strong>${p.projectedScoreLow} ~ ${p.projectedScoreHigh} 分</span>
          </div>
        </div>
        <div class="notice-box" style="margin-bottom:12px;">
          <strong>✅ 本日已自动留白，不排常规新题！</strong> 点击下方按钮即可按“截至昨日已学完考点节点”自动生成本阶段全真模考 A4 试卷并出具高考预期分诊断报告。
        </div>
        <button type="button" class="btn btn-primary no-print" id="artQuickGenMockBtn" data-mock-day-id="${escHtml(t.taskId)}">📝 立即生成本日《进度匹配阶段模考卷》 →</button>
      `;
      renderMath(sheet);
      return;
    }

    const groups = [];
    const groupMap = new Map();
    artState.activeQuestions.forEach((q, idx) => {
      const no = idx + 1;
      const gKey = q.subjectKey || 'other';
      if (!groupMap.has(gKey)) {
        const g = { subjectKey: gKey, subjectLabel: q.subjectLabel || SUBJECT_LABELS[gKey] || gKey, items: [] };
        groupMap.set(gKey, g);
        groups.push(g);
      }
      groupMap.get(gKey).items.push({ ...q, no });
    });

    // 按当日挂载靶向考点顺序分组归拢每科试题，并重排全局题号保持与批改区一致
    let seqNo = 0;
    const reorderedActive = [];
    groups.forEach(g => {
      const mountedNodes = artState.lessonNodeTags?.bySubject?.[g.subjectKey] || [];
      const orderMap = new Map(mountedNodes.map((n, idx) => [n.nodeId, idx]));
      if (orderMap.size > 0) {
        g.items.sort((a, b) => {
          const oa = orderMap.has(a.manualNodeId) ? orderMap.get(a.manualNodeId) : 999;
          const ob = orderMap.has(b.manualNodeId) ? orderMap.get(b.manualNodeId) : 999;
          return oa - ob;
        });
      }
      g.mountedSummary = mountedNodes.length
        ? mountedNodes.map(n => n.nodeTitle).filter(Boolean).slice(0, 3).join(' / ')
        : '';
      g.items = g.items.map(q => {
        seqNo += 1;
        const nextQ = { ...q, no: seqNo };
        reorderedActive.push(nextQ);
        return nextQ;
      });
    });
    if (reorderedActive.length === artState.activeQuestions.length) {
      artState.activeQuestions = reorderedActive;
      renderGradingChips();
    }

    const bodyHtml = groups.map(g => `
      <div class="art-print-subj-block">
        <div class="art-print-subj-head">${escHtml(g.subjectLabel)}过关训练（共 ${g.items.length} 题${g.mountedSummary ? ` · 紧扣靶向考点：${escHtml(g.mountedSummary)}` : ''} · 可划选文字【加入明日背诵】）</div>
        ${g.items.map(q => {
          const optsHtml = Array.isArray(q.options) && q.options.length
            ? `<div class="art-print-q-opts">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>`
            : '';
          const svgHtml = q.diagramSvg ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : '';
          return `
            <div class="art-print-q-card" data-art-subject="${escHtml(q.subjectKey)}" data-art-qid="${escHtml(q.qId)}" data-art-node-id="${escHtml(q.manualNodeId || '')}">
              <div class="art-print-q-head" style="justify-content:space-between; width:100%;">
                <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px;">
                  <span>第 ${q.no} 题</span>
                  <span class="badge badge-navy">${escHtml(q.difficulty || '基础')}</span>
                  <span class="badge badge-green">${escHtml(q.questionType || '练测')}</span>
                  ${q.isCoreMother ? '<span class="art-mother-tag">⭐ 核心母题</span>' : ''}
                  ${artState.viewedStudySet.has(q.qId) ? '<span class="art-viewed-badge no-print">👁️ 已查解析</span>' : ''}
                  ${q.manualNodeTitle ? `<span style="color:#0369A1; font-weight:600; font-size:11.5px;">🎯 ${escHtml(q.manualNodeTitle)}</span>` : ''}
                </div>
                <button type="button" class="btn btn-outline btn-sm art-deep-study-btn no-print" data-art-deep-qid="${escHtml(q.qId)}">📖 不会做？先学深度解析</button>
              </div>
              <div class="art-print-q-stem">${escHtml(sanitizeBrokenLatexTextClient(q.stem || '', { mode: 'display' }))}</div>
              ${optsHtml}
              ${svgHtml}
              <div class="art-print-handwriting-box"></div>
            </div>
          `;
        }).join('')}
      </div>
    `).join('');

    const ansHtml = artState.showAnswers ? `
      <div class="art-print-ans-block">
        <div class="art-print-subj-head">老师核对参考答案与解析（支持鼠标划词【加入明日背诵】）</div>
        ${artState.activeQuestions.map((q, idx) => `
          <div class="art-print-ans-row" data-art-subject="${escHtml(q.subjectKey)}" data-art-qid="${escHtml(q.qId)}" style="margin-bottom:8px; font-size:13px; line-height:1.6;">
            <strong>第 ${idx + 1} 题（${escHtml(q.subjectLabel)}）：</strong>
            <span>${escHtml(sanitizeBrokenLatexTextClient(q.answer || '--', { mode: 'display' }))}</span>
            ${q.analysis ? `<div style="color:var(--muted); font-size:12px; margin-top:2px;">${escHtml(sanitizeBrokenLatexTextClient(safeSlicePreservingMathClient(q.analysis, 320, '…'), { mode: 'display' }))}</div>` : ''}
          </div>
        `).join('')}
      </div>
    ` : '';

    const offlineSummary = (t.offlineLessons || []).length
      ? `<span><strong>1对1面授：</strong>${t.offlineLessons.map(l => `${l.time} ${l.subjectLabel}`).join(' / ')}</span>`
      : '';
    const printSchedRows = (t.dailySchedule || []).filter(r => r.minutes > 0 && r.type !== 'break');
    const printTimelineHtml = printSchedRows.length ? `
      <div style="margin:8px 0 12px; border:1px solid #CBD5E1; border-radius:6px; padding:8px 10px; background:#FAFBFD; font-size:12px;">
        <div style="font-weight:700; color:var(--primary); margin-bottom:5px;">📅 今日精确时段执行卡（08:30 – 21:30）：</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(260px, 1fr)); gap:4px 12px;">
          ${printSchedRows.map(r => `<div><strong>${escHtml(r.time)}</strong> ｜ ${escHtml(r.title)}（${r.minutes}m）</div>`).join('')}
        </div>
      </div>
    ` : '';

    sheet.innerHTML = `
      <div class="art-print-header">
        <div class="art-print-header-top">
          <div>
            <h3 class="art-print-title">考点消灯 ·「三步双清」艺考生《今日过关任务单》</h3>
            <div style="font-size:12px; color:var(--muted); margin-top:2px;">mrxu.uk · 第 ${t.dayIndex} 天 · ${escHtml(kindLabel)} · 自主饱和度 ${t.saturationPct || 92}%</div>
          </div>
          <div style="text-align:right; font-size:12.5px; color:var(--primary);">
            <div><strong>日期：</strong>${escHtml(t.taskDate)}</div>
            <div><strong>档位：</strong>${escHtml(p.tierLabel || p.baselineTier + '分档')}</div>
          </div>
        </div>
        <div class="art-print-meta-row">
          <span><strong>学员：</strong>${escHtml(p.displayName)}</span>
          <span><strong>题量：</strong>共 ${artState.activeQuestions.length} 题</span>
          ${offlineSummary}
          <span><strong>错题数：</strong>______ 题</span>
          <span><strong>背诵清零：</strong>[ ] 已核验</span>
          <span><strong>签字：</strong>__________</span>
        </div>
        ${renderTimeSummaryBarHtml(t)}
        ${printTimelineHtml}
      </div>
      ${bodyHtml || '<div class="notice-box">本任务暂无题目，请重新生成排期。</div>'}
      ${ansHtml}
    `;
    renderMath(sheet);
  }

  function renderGradingChips() {
    const grid = $('artGradeChipGrid');
    const summaryEl = $('artGradeLiveSummary');
    if (!grid || !summaryEl) return;

    const qs = artState.activeQuestions || [];
    if (!qs.length) {
      grid.innerHTML = '<span style="color:var(--muted); font-size:13px;">今日无可批改题目。</span>';
      summaryEl.textContent = '';
      return;
    }

    grid.innerHTML = qs.map((q, idx) => {
      const isWrong = artState.wrongSet.has(q.qId);
      const isViewed = artState.viewedStudySet.has(q.qId);
      return `
        <button type="button" class="art-grade-chip${isWrong ? ' is-wrong' : ''}" data-art-grade-qid="${escHtml(q.qId)}" title="${isViewed ? '该生已查看本题深度解析，建议面授抽查独立解答能力' : '点击切换对/错'}">
          <span>第${idx + 1}题 · ${escHtml(q.subjectLabel)}</span>
          ${q.isCoreMother ? '<span class="art-mother-tag">母题</span>' : ''}
          ${isViewed ? '<span title="已查深度解析">👁️</span>' : ''}
          <span>${isWrong ? '✕ 错' : '✓ 对'}</span>
        </button>
      `;
    }).join('');

    const total = qs.length;
    const wrongCnt = [...artState.wrongSet].filter(id => qs.some(q => q.qId === id)).length;
    const accPct = total ? (((total - wrongCnt) / total) * 100).toFixed(1) : '100.0';
    const missedCore = qs.some(q => q.isCoreMother && artState.wrongSet.has(q.qId));
    const willRed = (total > 0 && Number(accPct) < 70) || missedCore;

    if (willRed) {
      summaryEl.style.color = 'var(--red)';
      summaryEl.textContent = `🚨 预警：正确率 ${accPct}%（错 ${wrongCnt}/${total} 题${missedCore ? '，含核心母题' : ''}），提交将亮红灯并纳入面授二次消灯！`;
    } else {
      summaryEl.style.color = 'var(--green)';
      summaryEl.textContent = `✅ 当前预览：正确率 ${accPct}%（错 ${wrongCnt}/${total} 题），达标可绿灯过关${wrongCnt ? '（错题将同步送入面授备课清单）' : ''}。`;
    }
  }

  async function printCurrentTask() {
    if (blockIfGuestExport()) return;
    const t = artState.activeTask;
    if (!t || t.taskKind === 'rest_day') return;
    if (t.taskKind === 'mock_day') {
      await switchArtTab('mocks');
      return;
    }
    if (!window.MingshiDownloads) {
      document.body.classList.add('art-printing-task');
      const cleanup = () => document.body.classList.remove('art-printing-task');
      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(() => { window.print(); setTimeout(cleanup, 1200); }, 60);
      return;
    }
    try {
      await window.MingshiDownloads.exportDocx({
        docType: 'task_packet',
        taskId: t.taskId,
        profileId: artState.profile?.profileId || '',
        options: {
          includePractice: true,
          includeConsolidation: true,
          includeRecitation: true,
          includeLecture: true,
          recitMode: artState.packetRecitMode || 'full'
        }
      }, { triggerBtn: $('artPrintTaskBtn'), loadingText: '⏳ 正在生成 Word...' });
      t.printedAt = t.printedAt || new Date().toISOString();
      if (t.status === 'pending') t.status = 'printed';
      renderCalendarList();
      renderActiveTaskPane();
    } catch (_) {}
  }

  async function submitGrading() {
    const t = artState.activeTask;
    if (!t) return;
    const btn = $('artSubmitGradeBtn');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '同步诊断中...'; }
    try {
      const wrongQIds = [...artState.wrongSet];
      const data = await apiCall('/api/v1/art-sprint/tasks/grade', {
        method: 'POST',
        body: { taskId: t.taskId, wrongQIds }
      });
      if (data.profile) artState.profile = data.profile;
      syncLightStateFromPayload(data, { refreshExpanded: true });
      if (data.task) {
        artState.activeTask = data.task;
        const idx = artState.tasks.findIndex(x => x.taskId === data.task.taskId);
        if (idx >= 0) artState.tasks[idx] = data.task;
      }
      renderWorkbenchState();
      renderActiveTaskPane();
      loadHomeOverallProgress({ profileId: artState.profile?.profileId || '' }).catch(() => null);

      if (data.redLightTriggered) {
        openRedLightModal(data);
      } else {
        $('artGradingPanel')?.classList.add('hidden');
        showToast(`✅ 今日过关打卡成功！正确率 ${Math.round((data.grading?.accuracyRate || 1) * 100)}%！`, 3200);
      }
    } catch (err) {
      showToast(`提交批改失败：${err.message}`, 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  // ==================== 今日完整实体任务包（查看/编辑/搜题换题/自定义加题/多页A4打印/分时段精确切片） ====================
  function computeClientSlotSlices(d) {
    const sched = Array.isArray(d?.task?.dailySchedule) ? d.task.dailySchedule : [];
    const buckets = { practice: [], recitation: [], reclear: [], offline: [] };
    sched.forEach(r => {
      if (!r || !r.slotId) return;
      if (r.category === 'offline' || r.type === 'offline_lesson') buckets.offline.push(r);
      else if (r.category === 'recitation') buckets.recitation.push(r);
      else if (r.category === 'reclear') buckets.reclear.push(r);
      else if (r.category === 'practice' || r.type === 'self_study') buckets.practice.push(r);
    });
    const totals = {
      practice: (d?.practiceQuestions || []).length,
      recitation: (d?.recitationItems || []).length,
      reclear: (d?.consolidationQuestions || []).length
    };
    const slotAssignments = d?.slotAssignments || {};
    const out = {};

    ['practice', 'recitation', 'reclear'].forEach(cat => {
      const rows = buckets[cat];
      if (!rows.length) return;
      const total = totals[cat];
      const saved = Array.isArray(slotAssignments[`${cat}Counts`]) ? slotAssignments[`${cat}Counts`] : null;
      let counts = null;
      if (saved && saved.length === rows.length && saved.every(n => Number.isInteger(Number(n)) && Number(n) >= 0)) {
        const sum = saved.reduce((s, n) => s + Number(n), 0);
        if (sum === total) counts = saved.map(Number);
      }
      if (!counts && cat === 'recitation' && rows.length === 2) {
        const morningCnt = (d?.recitationItems || []).filter(it => {
          const sk = it.sectionKey || it.subjectKey;
          return sk === 'en' || sk === 'cn';
        }).length;
        counts = [Math.min(total, morningCnt), Math.max(0, total - Math.min(total, morningCnt))];
      }
      if (!counts) {
        const totalMins = rows.reduce((s, r) => s + Math.max(1, Number(r.minutes || 30)), 0);
        let used = 0;
        counts = rows.map((r, idx) => {
          if (idx === rows.length - 1) return Math.max(0, total - used);
          const share = Math.min(total - used, Math.max(0, Math.round((total * Math.max(1, Number(r.minutes || 30))) / totalMins)));
          used += share;
          return share;
        });
      }
      let cursor = 0;
      rows.forEach((r, idx) => {
        const count = counts[idx] || 0;
        out[r.slotId] = {
          category: cat,
          bucketIndex: idx,
          start: cursor,
          end: cursor + count,
          count,
          time: r.time || '',
          title: r.title || '',
          ...(r.recitScope ? { recitScope: r.recitScope } : {})
        };
        cursor += count;
      });
    });

    buckets.offline.forEach((r, idx) => {
      out[r.slotId] = {
        category: 'offline',
        offlineIndex: idx,
        time: r.time || '',
        title: r.title || '',
        subjectKey: r.subjectKey || ''
      };
    });
    return out;
  }

  function getSlotFilterForId(slotId) {
    const d = artState.packetDraft;
    if (!d || !slotId) return null;
    const slices = computeClientSlotSlices(d);
    d.slotSlices = slices;
    const s = slices[slotId];
    if (!s) return null;
    const row = (d.task?.dailySchedule || []).find(r => r && r.slotId === slotId);
    return {
      slotId,
      ...s,
      time: s.time || row?.time || '',
      title: s.title || row?.title || ''
    };
  }

  function findOwnerSlotId(cat, globalIdx) {
    const d = artState.packetDraft;
    if (!d) return '';
    const slices = d.slotSlices || computeClientSlotSlices(d);
    for (const [sid, s] of Object.entries(slices)) {
      if (s.category === cat && globalIdx >= s.start && globalIdx < s.end) return sid;
    }
    return '';
  }

  function adjustSlotCountOnMutation(cat, slotId, delta) {
    const d = artState.packetDraft;
    if (!d || !['practice', 'recitation', 'reclear'].includes(cat)) return;
    const sched = Array.isArray(d.task?.dailySchedule) ? d.task.dailySchedule : [];
    const catRows = sched.filter(r => {
      if (!r || !r.slotId) return false;
      if (cat === 'recitation') return r.category === 'recitation';
      if (cat === 'reclear') return r.category === 'reclear';
      return r.category === 'practice' || r.type === 'self_study';
    });
    if (!catRows.length) return;
    const prevSlices = d.slotSlices || computeClientSlotSlices(d);
    const counts = catRows.map(r => Number(prevSlices[r.slotId]?.count || 0));
    const idx = slotId ? catRows.findIndex(r => r.slotId === slotId) : (catRows.length - 1);
    if (idx >= 0) counts[idx] = Math.max(0, counts[idx] + delta);
    d.slotAssignments = d.slotAssignments && typeof d.slotAssignments === 'object' ? d.slotAssignments : {};
    d.slotAssignments[`${cat}Counts`] = counts;
    d.slotSlices = computeClientSlotSlices(d);
    if (artState.packetSlotFilter?.slotId && d.slotSlices[artState.packetSlotFilter.slotId]) {
      artState.packetSlotFilter = { ...artState.packetSlotFilter, ...d.slotSlices[artState.packetSlotFilter.slotId], slotId: artState.packetSlotFilter.slotId };
    }
  }

  async function ensureTaskPacketLoaded(taskId = '') {
    const tid = taskId || artState.activeTask?.taskId;
    if (!tid) throw new Error('请先在日历中选择一个学习日任务');
    if (artState.packetDraft?.task?.taskId === tid) return artState.packetDraft;
    const data = await apiCall(`/api/v1/art-sprint/task-packet?taskId=${encodeURIComponent(tid)}`);
    artState.packetDraft = {
      task: data.task,
      timeSummary: data.timeSummary,
      targets: data.targets || {},
      practiceQuestions: data.practiceQuestions || [],
      consolidationQuestions: data.consolidationQuestions || [],
      recitationItems: data.recitationItems || [],
      lectureHandout: data.lectureHandout || [],
      teacherNotes: data.teacherNotes || {},
      slotAssignments: data.slotAssignments || {},
      slotSlices: data.slotSlices || null,
      viewedStudyLog: data.viewedStudyLog || {},
      viewedStudyQIds: data.viewedStudyQIds || []
    };
    artState.packetDraft.slotSlices = computeClientSlotSlices(artState.packetDraft);
    if (Array.isArray(data.viewedStudyQIds) && (!artState.activeTask || artState.activeTask.taskId === tid)) {
      artState.viewedStudySet = new Set([...artState.viewedStudySet, ...data.viewedStudyQIds]);
    }
    return artState.packetDraft;
  }

  async function openTaskPacketModal(taskId = '', { slotId = '' } = {}) {
    const tid = taskId || artState.activeTask?.taskId;
    if (!tid) { showToast('请先在日历中选择一个学习日任务'); return; }
    artState.packetTab = 'practice';
    artState.packetSlotFilter = slotId ? { slotId } : null;
    artState.packetSearchTarget = null;
    artState.packetShowAddCustomQ = false;
    artState.packetShowAddCustomR = false;
    $('artPacketSearchDrawer')?.classList.add('hidden');
    $('artPacketModalBackdrop')?.classList.remove('hidden');
    if (slotId) {
      $('artPacketModeControls')?.classList.add('hidden');
      $('artPacketSlotBanner')?.classList.remove('hidden');
      if ($('artPacketSlotBannerTitle')) $('artPacketSlotBannerTitle').textContent = '⏰ 正在提取本时段专属任务内容...';
    } else {
      $('artPacketSlotBanner')?.classList.add('hidden');
      $('artPacketModeControls')?.classList.remove('hidden');
    }
    document.querySelectorAll('[data-art-pkt-tab]').forEach(b => b.classList.toggle('active', b.dataset.artPktTab === 'practice'));
    if ($('artPacketTabBody')) $('artPacketTabBody').innerHTML = '<div class="notice-box">正在从 D1 云端水合今日实体刷题卷、全量背诵原文与面授深度讲义...</div>';

    try {
      const data = await apiCall(`/api/v1/art-sprint/task-packet?taskId=${encodeURIComponent(tid)}`);
      artState.packetDraft = {
        task: data.task,
        timeSummary: data.timeSummary,
        targets: data.targets || {},
        practiceQuestions: data.practiceQuestions || [],
        consolidationQuestions: data.consolidationQuestions || [],
        recitationItems: data.recitationItems || [],
        lectureHandout: data.lectureHandout || [],
        teacherNotes: data.teacherNotes || {},
        slotAssignments: data.slotAssignments || {},
        slotSlices: data.slotSlices || null,
        viewedStudyLog: data.viewedStudyLog || {},
        viewedStudyQIds: data.viewedStudyQIds || []
      };
      artState.packetDraft.slotSlices = computeClientSlotSlices(artState.packetDraft);
      if (Array.isArray(data.viewedStudyQIds) && (!artState.activeTask || artState.activeTask.taskId === tid)) {
        artState.viewedStudySet = new Set([...artState.viewedStudySet, ...data.viewedStudyQIds]);
      }

      const f = slotId ? getSlotFilterForId(slotId) : null;
      artState.packetSlotFilter = f;
      if (f) {
        if (f.category === 'offline') artState.packetTab = 'lecture';
        else if (f.category === 'recitation') artState.packetTab = 'recitation';
        else if (f.category === 'reclear') artState.packetTab = 'consolidation';
        else artState.packetTab = 'practice';
      } else {
        artState.packetTab = 'practice';
      }
      document.querySelectorAll('[data-art-pkt-tab]').forEach(b => b.classList.toggle('active', b.dataset.artPktTab === artState.packetTab));

      if ($('artPacketModalTitle')) {
        $('artPacketModalTitle').textContent = f
          ? `⏰ Day ${data.task?.dayIndex || ''}（${f.time || data.task?.taskDate || ''}）${f.title || '时段任务详情'}`
          : `📋 Day ${data.task?.dayIndex || ''}（${data.task?.taskDate || ''}）完整实体任务包与名师面授讲义`;
      }
      renderTaskPacketModal();
    } catch (err) {
      if ($('artPacketTabBody')) $('artPacketTabBody').innerHTML = `<div class="notice-box warn">加载完整任务包失败：${escHtml(err.message)}</div>`;
    }
  }

  function syncPacketEditsFromDom() {
    const d = artState.packetDraft;
    if (!d) return;
    document.querySelectorAll('[data-art-recit-idx]').forEach(rowEl => {
      const idx = Number(rowEl.dataset.artRecitIdx);
      const item = d.recitationItems?.[idx];
      if (!item) return;
      const tInp = rowEl.querySelector('[data-art-recit-field="title"]');
      const cInp = rowEl.querySelector('[data-art-recit-field="contentText"]');
      const tipInp = rowEl.querySelector('[data-art-recit-field="memoryTip"]');
      if (tInp) item.title = tInp.value.trim();
      if (cInp) {
        const nextVal = cInp.value.trim();
        if (nextVal !== item.contentText) item._dirtyEdited = true;
        item.contentText = nextVal;
      }
      if (tipInp) item.memoryTip = tipInp.value.trim();
    });
    document.querySelectorAll('[data-art-lect-note]').forEach(ta => {
      const gIdx = Number(ta.dataset.artLectNote);
      const grp = d.lectureHandout?.[gIdx];
      if (grp) {
        grp.teacherNote = ta.value;
        d.teacherNotes[grp.slotId] = ta.value;
      }
    });
  }

  function updatePacketCountsBadge() {
    const d = artState.packetDraft;
    if (!d) return;
    const lectQCount = (d.lectureHandout || []).reduce((s, g) => s + (g.questions?.length || 0), 0);
    const f = artState.packetSlotFilter;
    if ($('artPacketCountsBadge')) {
      if (f) {
        const slotCnt = f.category === 'offline'
          ? (d.lectureHandout || []).filter((g, gi) => g.slotId === f.slotId || gi === f.offlineIndex).reduce((s, g) => s + (g.questions?.length || 0), 0)
          : Number(f.count || 0);
        const unit = f.category === 'recitation' ? '条' : '题';
        $('artPacketCountsBadge').textContent = `当前时段 ${slotCnt} ${unit} ｜ 全天刷题 ${d.practiceQuestions.length} 题 · 巩固 ${d.consolidationQuestions.length} 题 · 必背 ${d.recitationItems.length} 条`;
      } else {
        $('artPacketCountsBadge').textContent =
          `刷题 ${d.practiceQuestions.length} 题 ｜ 巩固 ${d.consolidationQuestions.length} 题 ｜ 必背 ${d.recitationItems.length} 条 ｜ 讲义 ${lectQCount} 题`;
      }
    }
  }

  function renderPacketQuestionCardHtml(q, displayIdx, listKind, groupIndex = 0, globalIdx = displayIdx) {
    const optsHtml = Array.isArray(q.options) && q.options.length
      ? `<div class="art-print-q-opts">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>`
      : '';
    const svgHtml = q.diagramSvg ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : '';
    const canReplace = listKind === 'practice' || listKind === 'consolidation';
    const isViewed = artState.viewedStudySet.has(q.qId);
    return `
      <div class="art-pkt-q-card${q.isCustom ? ' is-custom' : ''}" data-art-subject="${escHtml(q.subjectKey)}" data-art-qid="${escHtml(q.qId || '')}">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
          <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; font-size:12.5px;">
            <strong style="color:var(--primary);">第 ${displayIdx + 1} 题</strong>
            <span class="badge badge-navy">${escHtml(q.subjectLabel || SUBJECT_LABELS[q.subjectKey] || '')}</span>
            <span class="badge badge-green">${escHtml(q.difficulty || '基础')}</span>
            <span class="badge badge-gold">${escHtml(q.questionType || '精选')}</span>
            ${q.isCoreMother ? '<span class="art-mother-tag">⭐ 核心母题</span>' : ''}
            ${isViewed ? '<span class="art-viewed-badge" title="已查看过深度解析">👁️ 已查解析</span>' : ''}
            ${q.sourceReason ? `<span class="badge" style="background:#FEF3C7; color:#92400E;">${escHtml(q.sourceReason)}</span>` : ''}
            ${q.manualNodeTitle ? `<span style="color:var(--muted);">${escHtml(q.manualNodeTitle)}</span>` : ''}
          </div>
          <div style="display:flex; gap:6px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm art-deep-study-btn" data-art-deep-qid="${escHtml(q.qId)}">📖 不会做？先学深度解析</button>
            ${canReplace ? `<button type="button" class="btn btn-outline btn-sm" data-art-pkt-replace="${listKind}" data-art-pkt-idx="${globalIdx}" data-art-pkt-subj="${escHtml(q.subjectKey || '')}" data-art-pkt-node="${escHtml(q.manualNodeId || '')}">🔄 同考点换一题</button>` : ''}
            <button type="button" class="btn btn-outline btn-sm" style="color:var(--red); border-color:#FCA5A5;" data-art-pkt-del="${listKind}" data-art-pkt-idx="${globalIdx}" data-art-pkt-g="${groupIndex}">🗑️ 删除</button>
          </div>
        </div>
        <div class="art-print-q-stem">${escHtml(q.stem || '')}</div>
        ${optsHtml}
        ${svgHtml}
        ${q.answer ? `<div style="margin-top:6px; font-size:12.5px; color:#166534; background:#F0FDF4; padding:5px 8px; border-radius:6px;"><strong>答案：</strong>${escHtml(q.answer)}</div>` : ''}
        ${(q.deepStudy?.sections?.length) ? (() => {
          const validSecs = q.deepStudy.sections.filter(s => s && String(s.body || '').trim());
          const regularSecs = validSecs.filter(s => !s.isMasterNote);
          const masterSecs = validSecs.filter(s => s.isMasterNote);
          return `
            <div class="art-pkt-deep-box">
              <div style="font-weight:700; color:var(--primary); margin-bottom:6px;">📖 ${escHtml(q.deepStudy.badge || '深度解析')}</div>
              ${regularSecs.map(sec => `
                <div style="margin-bottom:6px;">
                  <strong style="color:#1E40AF;">【${escHtml(sec.heading)}】</strong>
                  <div style="white-space:pre-wrap; line-height:1.6;">${escHtml(sec.body)}</div>
                </div>
              `).join('')}
              ${masterSecs.map(sec => `
                <div class="math-master-note-card" style="margin-top:8px; padding:10px 12px;">
                  <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:6px;">
                    <strong style="color:var(--primary); font-size:13px;">📒 【${escHtml(sec.heading)}】</strong>
                    <button type="button" class="btn btn-primary btn-sm no-print" data-art-quick-save-note-qid="${escHtml(q.qId)}">⭐ 一键收藏微笔记</button>
                  </div>
                  <div style="white-space:pre-wrap; font-size:12.5px; line-height:1.65; color:#1E293B;">${escHtml(sec.body)}</div>
                </div>
              `).join('')}
            </div>
          `;
        })() : (q.analysis ? `<div style="margin-top:4px; font-size:12px; color:var(--muted);"><strong>简析：</strong>${escHtml(q.analysis.slice(0, 320))}</div>` : '')}
      </div>
    `;
  }

  const RECIT_ORDER = ['en', 'cn', 'hist', 'politics', 'geo'];
  const RECIT_SECTION_META = {
    en: { label: '英语必背区', icon: '🇬🇧', quota: '25~30 核心词群（音标/考义/派生/真题搭配）+ 5 组黄金短语/作文万能句型', session: '早间45m' },
    cn: { label: '语文必背区', icon: '📜', quota: '1 组连续上下文古诗文（易错字+题眼）+ 5 组成语病句 + 1 套作文人物素材包', session: '早间45m' },
    hist: { label: '历史必背区', icon: '🏛️', quota: '1 个时间轴阶段专题包（5~6 条精确时间+事件+背景+内容+影响因果链）', session: '晚间45m' },
    politics: { label: '政治必背区', icon: '⚖️', quota: '1 个课本框题采分术语群（5 条）+ 2 组易混概念辨析', session: '晚间45m' },
    geo: { label: '地理必背区', icon: '🌍', quota: '1 套大题答题模板 + 4 条“地理要素→演变过程→地理特征”因果链', session: '晚间45m' }
  };

  function highlightPoemConfusableHtml(escapedLine, confusableChars = []) {
    if (!escapedLine || !Array.isArray(confusableChars) || !confusableChars.length) return escapedLine;
    const tokens = confusableChars
      .map(s => String(s || '').split('（')[0].trim())
      .filter(t => t && /[\u4e00-\u9fff]/.test(t))
      .sort((a, b) => b.length - a.length);
    let out = escapedLine;
    for (const tok of tokens) {
      const safe = tok.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      out = out.replace(new RegExp(safe, 'g'), `<mark class="art-poem-mark" title="高频易错字">${tok}</mark>`);
    }
    return out;
  }

  function buildClientClozeFallback(it) {
    if (!it._dirtyEdited && it.cloze?.clozeText && Array.isArray(it.cloze.answers) && it.cloze.answers.length && !hasBrokenLatexOrOddDollarClient(it.cloze.clozeText)) {
      return {
        ...it.cloze,
        clozeText: sanitizeBrokenLatexTextClient(it.cloze.clozeText, { mode: 'cloze' })
      };
    }
    const text = sanitizeBrokenLatexTextClient(String(it.contentText || it.content_text || '').trim(), { mode: 'display' });
    const { protectedText, blocks } = protectMathBlocksClient(text);
    const answers = [];
    const pushBlank = (label, ansRaw, minLen = 10) => {
      const clean = restoreMathBlocksClient(String(ansRaw || ''), blocks).trim();
      if (!clean) return '__________';
      const no = answers.length + 1;
      answers.push({ no, label, answer: clean });
      return `（${no}）${'_'.repeat(Math.max(minLen, 12))}`;
    };
    const finalize = (clozeProtected, hintText = '') => ({
      clozeText: sanitizeBrokenLatexTextClient(restoreMathBlocksClient(clozeProtected, blocks), { mode: 'cloze' }),
      answers,
      hintText
    });

    const sk = it.sectionKey || it.subjectKey || 'cn';
    if (sk === 'en') {
      const lines = text.split('\n');
      const meaning = lines[0]?.split(/核心考义[:：]/)[1]?.trim() || safeSlicePreservingMathClient(text, 28);
      return finalize(
        `${it.title || 'Core Word'} ｜ 核心释义/搭配：${pushBlank(it.title || '词义', meaning, 12)}`,
        it.memoryTip || ''
      );
    }

    if (blocks.length > 0 && (it.blockType === 'math_formula_card' || blocks.some(b => b.length >= 5))) {
      const substantive = blocks
        .map((b, idx) => ({ idx, len: b.length }))
        .filter(x => x.len >= 5)
        .sort((a, b) => b.len - a.len);
      const chosen = substantive[0] || { idx: 0, len: blocks[0].length };
      const token = `@@MATH_${chosen.idx}@@`;
      if (protectedText.includes(token)) {
        const blank = pushBlank(it.title || '核心公式', token, 12);
        return finalize(protectedText.replace(token, blank), it.memoryTip || '');
      }
    }

    const parts = protectedText.split(/([：:，,。；;\n])/).filter(Boolean);
    if (parts.length >= 3) {
      const target = parts.slice(2, 5).join('').trim();
      if (target.length >= 3) {
        return finalize(
          `${parts[0]}${parts[1]}${pushBlank(it.title || '要点', target, 12)}${parts.slice(5).join('')}`,
          it.memoryTip || ''
        );
      }
    }
    const atomicTokens = protectedText.match(/@@MATH_\d+@@|[\s\S]/g) || [];
    const mid = Math.max(2, Math.floor(atomicTokens.length * 0.4));
    const end = Math.min(atomicTokens.length, mid + 32);
    return finalize(
      `${atomicTokens.slice(0, mid).join('')}${pushBlank(it.title || '背诵核心', atomicTokens.slice(mid, end).join(''), 12)}${atomicTokens.slice(end).join('')}`,
      it.memoryTip || ''
    );
  }

  function formatClozeMarkupHtml(clozeObj, ansCollector, item) {
    const fallbackObj = (!clozeObj?.clozeText || hasBrokenLatexOrOddDollarClient(clozeObj.clozeText))
      ? buildClientClozeFallback({ ...item, _dirtyEdited: true })
      : clozeObj;
    const raw = sanitizeBrokenLatexTextClient(String(fallbackObj?.clozeText || item.contentText || ''), { mode: 'cloze' });
    const escaped = escHtml(raw);
    const localAnswers = Array.isArray(fallbackObj?.answers) ? fallbackObj.answers : [];
    const replaced = escaped.replace(/（(\d+)）(_{4,})/g, (_, noStr) => {
      const localIdx = Math.max(0, Number(noStr) - 1);
      const ansObj = localAnswers[localIdx] || {};
      const globalNo = ansCollector.list.length + 1;
      ansCollector.list.push({
        globalNo,
        subjectLabel: item.subjectLabel || SUBJECT_LABELS[item.sectionKey || item.subjectKey] || '',
        label: ansObj.label || item.title || '',
        answer: ansObj.answer || ''
      });
      return `<span class="art-cloze-blank">(${globalNo}) ____________</span>`;
    });
    return replaced.replace(/\n/g, '<br>');
  }

  function renderRecitItemFullCardHtml(item, globalIdx, localNo, { editable = false, compact = false } = {}) {
    const isEditing = editable && artState.packetRecitEditingIds.has(item.id);
    const bt = item.blockType || '';
    const m = item.meta || {};
    const trackBadge = item.trackType === 'rollover_red'
      ? '<span class="badge" style="background:#fee2e2;color:#b91c1c;">🚨 红灯重背</span>'
      : (item.trackType === 'error_derived'
        ? '<span class="badge badge-gold">⚠️ 错题衍生</span>'
        : (item.trackType === 'user_highlight' ? '<span class="badge badge-green">🧠 划词收藏</span>' : ''));

    const actionBtns = editable ? `
      <div style="display:flex; gap:4px; flex-shrink:0;">
        <button type="button" class="btn btn-outline btn-sm" style="padding:2px 7px; font-size:11px;" data-art-pkt-edit-r="${escHtml(item.id)}">${isEditing ? '✓ 收起' : '✏️ 编辑'}</button>
        <button type="button" class="btn btn-outline btn-sm" style="padding:2px 7px; font-size:11px; color:var(--red);" data-art-pkt-del="recitation" data-art-pkt-idx="${globalIdx}">删除</button>
      </div>
    ` : '';

    const editFormHtml = isEditing ? `
      <div class="art-pkt-recit-edit" data-art-recit-idx="${globalIdx}" style="margin-top:8px; padding-top:8px; border-top:1px dashed #CBD5E1;">
        <input class="input" data-art-recit-field="title" value="${escHtml(item.title || '')}" placeholder="标题" style="width:100%; margin-bottom:5px; font-weight:700; font-size:12.5px;">
        <textarea class="input" data-art-recit-field="contentText" rows="3" style="width:100%; font-size:12.5px; margin-bottom:5px;">${escHtml(item.contentText || '')}</textarea>
        <input class="input" data-art-recit-field="memoryTip" value="${escHtml(item.memoryTip || '')}" placeholder="点拨/易错提示" style="width:100%; font-size:12px;">
      </div>
    ` : '';

    if (bt === 'en_vocab_cluster' && !isEditing) {
      const phon = m.phonetic || '';
      const meaning = m.meaning || '';
      const deriv = m.derivatives || '';
      const coll = m.collocation || '';
      const fallbackLines = (!meaning && item.contentText) ? `<div style="white-space:pre-line; font-size:12px; color:#1E293B; margin-top:3px;">${escHtml(item.contentText)}</div>` : '';
      return `
        <div class="art-en-vocab-card" data-art-subject="en">
          <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:6px;">
            <div>
              <strong style="font-size:13.5px; color:#1E3A8A;">${localNo + 1}. ${escHtml(item.title || m.word || '')}</strong>
              ${phon ? `<span style="color:#475569; font-size:12px; margin-left:4px;">${escHtml(phon)}</span>` : ''}
              ${trackBadge}
            </div>
            ${actionBtns}
          </div>
          ${meaning ? `<div style="margin-top:3px; color:#0F172A; font-weight:600;">考义：${escHtml(meaning)}</div>` : ''}
          ${deriv ? `<div style="margin-top:2px; font-size:11.5px; color:#334155;">派生词族：${escHtml(deriv)}${m.synonyms ? ` ｜ 近义：${escHtml(m.synonyms)}` : ''}</div>` : ''}
          ${coll ? `<div style="margin-top:2px; font-size:11.5px; color:#0F766E; background:#F0FDFA; padding:2px 6px; border-radius:4px;">真题搭配：${escHtml(coll)}</div>` : ''}
          ${fallbackLines}
        </div>
      `;
    }

    if (bt === 'cn_poem_context' && !isEditing && Array.isArray(m.lines) && m.lines.length) {
      const poemLinesHtml = m.lines.map(ln => highlightPoemConfusableHtml(escHtml(ln), m.confusableChars || [])).join('<br>');
      const hintsHtml = (m.examHints || []).map(h => `<div style="font-size:12px; color:#0F766E; background:#F0FDFA; padding:4px 8px; border-radius:6px; margin-top:4px;">💡 ${escHtml(h)}</div>`).join('');
      const confusHtml = (m.confusableChars || []).length
        ? `<div style="margin-top:6px; font-size:12px; color:#B91C1C;"><strong>易错字警示：</strong>${(m.confusableChars || []).map(c => `<span style="margin-right:8px;">⚠️ ${escHtml(c)}</span>`).join('')}</div>`
        : '';
      return `
        <div class="art-pkt-recit-row" data-art-subject="cn">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; margin-bottom:6px; flex-wrap:wrap;">
            <div style="display:flex; align-items:center; gap:6px;">
              <strong style="color:var(--primary); font-size:14px;">📜 ${escHtml(item.title || '')}</strong>
              <span class="badge badge-green">连续上下文语境群</span>
              ${trackBadge}
            </div>
            ${actionBtns}
          </div>
          <div style="font-size:14px; line-height:1.85; color:#0F172A; background:#FFFDF7; border-left:3px solid #0F766E; padding:8px 12px; border-radius:6px;">
            ${poemLinesHtml}
          </div>
          ${hintsHtml}
          ${confusHtml}
        </div>
      `;
    }

    return `
      <div class="art-pkt-recit-row" data-art-subject="${escHtml(item.sectionKey || item.subjectKey || 'cn')}"${compact ? ' style="padding:8px 10px;"' : ''}>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:5px;">
          <div style="display:flex; align-items:center; gap:6px; flex-wrap:wrap;">
            <strong style="color:var(--primary);">#${localNo + 1}</strong>
            ${m.funcTag ? `<span class="badge badge-gold">${escHtml(m.funcTag)}</span>` : ''}
            ${bt === 'hist_timeline_chain' && m.timeLabel ? `<span class="badge badge-gold">⏳ ${escHtml(m.timeLabel)}</span>` : ''}
            <span class="badge badge-navy">${escHtml(item.category || '必背')}</span>
            <strong style="font-size:13px; color:#1E293B;">${escHtml(item.title || '')}</strong>
            ${trackBadge}
          </div>
          ${actionBtns}
        </div>
        <div style="font-size:13px; color:#111827; line-height:1.62; white-space:pre-line;">${escHtml(item.contentText || '')}</div>
        ${item.memoryTip ? `<div style="font-size:11.5px; color:#475569; margin-top:4px;">💡 点拨：${escHtml(item.memoryTip)}</div>` : ''}
        ${editFormHtml}
      </div>
    `;
  }

  function renderFiveSubjectRecitationHtml(itemsWithIdx = [], { mode = 'full', editable = false, printMode = false } = {}) {
    const bySubj = { en: [], cn: [], hist: [], politics: [], geo: [] };
    for (const pair of itemsWithIdx) {
      const sk = RECIT_ORDER.includes(pair.item?.sectionKey || pair.item?.subjectKey)
        ? (pair.item.sectionKey || pair.item.subjectKey)
        : 'cn';
      bySubj[sk].push(pair);
    }

    const activeSubjects = RECIT_ORDER.filter(sk => bySubj[sk].length > 0);
    if (!activeSubjects.length) {
      return '<div class="notice-box">当前范围内暂无五科背诵条目。</div>';
    }

    const ansCollector = { list: [] };
    const navHtml = (!printMode && activeSubjects.length > 1) ? `
      <div style="display:flex; gap:6px; flex-wrap:wrap; margin-bottom:10px; align-items:center;">
        <span style="font-size:12px; color:var(--muted); font-weight:600;">快速定位学科区：</span>
        ${activeSubjects.map(sk => `
          <button type="button" class="art-recit-nav-chip" data-art-recit-jump="${sk}">
            ${RECIT_SECTION_META[sk].icon} ${RECIT_SECTION_META[sk].label} (${bySubj[sk].length})
          </button>
        `).join('')}
      </div>
    ` : '';

    const sectionsHtml = activeSubjects.map((sk, sOrderIdx) => {
      const meta = RECIT_SECTION_META[sk];
      const subjPairs = bySubj[sk];
      const groupsMap = new Map();
      subjPairs.forEach(pair => {
        const gTitle = pair.item.groupTitle || pair.item.category || '专题记忆块';
        if (!groupsMap.has(gTitle)) groupsMap.set(gTitle, []);
        groupsMap.get(gTitle).push(pair);
      });

      const groupsHtml = [...groupsMap.entries()].map(([gTitle, gPairs]) => {
        const firstBt = gPairs[0]?.item?.blockType || '';
        const isVocabGrid = firstBt === 'en_vocab_cluster' && mode === 'full';
        const delGrpBtn = (editable && !printMode) ? `
          <button type="button" class="btn btn-outline btn-sm" style="padding:2px 8px; font-size:11px; color:var(--red);"
            data-art-pkt-del-group="${escHtml(sk)}" data-art-pkt-del-gtitle="${escHtml(gTitle)}">删除整组</button>
        ` : '';

        if (mode === 'cloze') {
          const clozeRows = gPairs.map((pair, localIdx) => {
            const cObj = buildClientClozeFallback(pair.item);
            const markup = formatClozeMarkupHtml(cObj, ansCollector, pair.item);
            return `
              <div class="art-pkt-recit-row" data-art-subject="${sk}" style="margin-bottom:7px; padding:8px 11px;">
                <div style="font-size:12.5px; color:var(--primary); font-weight:700; margin-bottom:4px;">
                  [ ] ${localIdx + 1}. ${escHtml(pair.item.title || '')}
                  ${pair.item.meta?.funcTag ? `<span class="badge badge-gold" style="margin-left:4px;">${escHtml(pair.item.meta.funcTag)}</span>` : ''}
                </div>
                <div style="font-size:13px; color:#0F172A; line-height:1.95;">${markup}</div>
                ${cObj.hintText ? `<div style="font-size:11.5px; color:#64748B; margin-top:3px;">提示：${escHtml(cObj.hintText)}</div>` : ''}
              </div>
            `;
          }).join('');
          return `
            <div class="art-recit-group-block">
              <div class="art-recit-group-head">
                <span>${escHtml(gTitle)}（${gPairs.length} 项）</span>
              </div>
              ${clozeRows}
            </div>
          `;
        }

        const cardsHtml = gPairs.map((pair, localIdx) =>
          renderRecitItemFullCardHtml(pair.item, pair.globalIdx, localIdx, { editable, compact: printMode })
        ).join('');

        return `
          <div class="art-recit-group-block">
            <div class="art-recit-group-head">
              <span>${escHtml(gTitle)}（${gPairs.length} 项）</span>
              ${delGrpBtn}
            </div>
            <div${isVocabGrid ? ' class="art-en-vocab-grid"' : ''}>
              ${cardsHtml}
            </div>
          </div>
        `;
      }).join('');

      return `
        <div class="art-recit-subj-section is-${sk}" data-art-recit-section="${sk}">
          <div class="art-recit-subj-head">
            <div>
              <strong style="font-size:15.5px; color:var(--primary);">${meta.icon} 第${sOrderIdx + 1}板块 · ${meta.label}（共 ${subjPairs.length} 项）</strong>
              <div style="font-size:11.5px; color:var(--muted); margin-top:2px;">🎯 配额与标准：${meta.quota} ｜ 建议时段：${meta.session}</div>
            </div>
            <div style="display:flex; gap:6px; align-items:center;">
              <span class="badge badge-navy">${meta.session}</span>
              ${editable && !printMode ? `<button type="button" class="btn btn-outline btn-sm" data-art-pkt-add-r-subj="${sk}">➕ 向本科追加</button>` : ''}
            </div>
          </div>
          ${groupsHtml}
        </div>
      `;
    }).join('');

    const answerKeyHtml = (mode === 'cloze' && ansCollector.list.length) ? `
      <div class="art-cloze-answer-key">
        <div style="font-weight:700; color:var(--primary); margin-bottom:6px; font-size:12px;">
          📋 【参考核对答案栏】（闭卷默写完成后再逐号对照核查，错空标红列入明日滚入重背 · 共 ${ansCollector.list.length} 空）
        </div>
        <div style="display:grid; grid-template-columns:repeat(auto-fill, minmax(235px, 1fr)); gap:4px 12px;">
          ${ansCollector.list.map(a => `
            <div><strong>(${a.globalNo})</strong> [${escHtml(a.subjectLabel)}] ${escHtml(a.answer)}</div>
          `).join('')}
        </div>
      </div>
    ` : '';

    return `${navHtml}${sectionsHtml}${answerKeyHtml}`;
  }

  function renderTaskPacketModal() {
    const d = artState.packetDraft;
    const body = $('artPacketTabBody');
    if (!d || !body) return;

    const f = artState.packetSlotFilter ? getSlotFilterForId(artState.packetSlotFilter.slotId) : null;
    artState.packetSlotFilter = f;

    const banner = $('artPacketSlotBanner');
    const modeControls = $('artPacketModeControls');
    if (f) {
      banner?.classList.remove('hidden');
      modeControls?.classList.add('hidden');
      if ($('artPacketSlotBannerTitle')) {
        $('artPacketSlotBannerTitle').textContent = `⏰ 当前聚焦时段：${f.time ? f.time + ' · ' : ''}${f.title || '学习时段'}`;
      }
      if ($('artPacketSlotBannerSub')) {
        if (f.category === 'practice') {
          $('artPacketSlotBannerSub').textContent = `仅展示与编辑本时段分配的 ${f.count} 道自主刷题（其余时段题组已隐藏），点击下方【不会做？先学深度解析】可零额度看名师精讲。`;
        } else if (f.category === 'recitation') {
          $('artPacketSlotBannerSub').textContent = `仅展示与编辑本时段分配的 ${f.count} 条必背全文与点拨（含昨日红灯重背滚入），可独立修改文本并打印本段。`;
        } else if (f.category === 'reclear') {
          $('artPacketSlotBannerSub').textContent = `仅展示晚间二次巩固本时段的 ${f.count} 道靶向变式题（目标 100% 全对消灯），支持独立编辑与打印。`;
        } else {
          $('artPacketSlotBannerSub').textContent = `仅展示本节 1 对 1 面授专题讲义、老师授课批注与重点错题深度解析，可直接单独打印成授课讲义。`;
        }
      }
      if ($('artPacketModalTitle')) {
        $('artPacketModalTitle').textContent = `⏰ Day ${d.task?.dayIndex || ''}（${f.time || d.task?.taskDate || ''}）${f.title || '时段专项任务'}`;
      }
    } else {
      banner?.classList.add('hidden');
      modeControls?.classList.remove('hidden');
      if ($('artPacketModalTitle')) {
        $('artPacketModalTitle').textContent = `📋 Day ${d.task?.dayIndex || ''}（${d.task?.taskDate || ''}）完整实体任务包与名师面授讲义`;
      }
    }

    updatePacketCountsBadge();
    const tab = f
      ? (f.category === 'offline' ? 'lecture' : (f.category === 'recitation' ? 'recitation' : (f.category === 'reclear' ? 'consolidation' : 'practice')))
      : (artState.packetTab || 'practice');
    const subjOptsHtml = Object.entries(SUBJECT_LABELS).map(([k, v]) => `<option value="${escHtml(k)}">${escHtml(v)}</option>`).join('');

    if (tab === 'practice') {
      const ts = d.timeSummary || {};
      const pStart = f?.category === 'practice' ? f.start : 0;
      const pEnd = f?.category === 'practice' ? f.end : d.practiceQuestions.length;
      const pSlice = d.practiceQuestions.slice(pStart, pEnd);
      const customFormHtml = `
        <div id="artPktCustomQForm" class="${artState.packetShowAddCustomQ ? '' : 'hidden'}" style="background:#FAFBFD; border:1px solid #93C5FD; border-radius:10px; padding:12px 14px; margin-bottom:12px;">
          <div style="display:grid; grid-template-columns:140px 1fr; gap:8px; margin-bottom:8px;">
            <select id="artPktCQSubj" class="select">${subjOptsHtml}</select>
            <input id="artPktCQTitle" class="input" type="text" placeholder="题型/考点标签（如：椭圆离心率二级结论）">
          </div>
          <textarea id="artPktCQStem" class="input" rows="3" placeholder="请输入完整题干文本（支持 LaTeX 如 $x^2+y^2=1$）..." style="width:100%; margin-bottom:8px;"></textarea>
          <div style="display:grid; grid-template-columns:1fr 1fr; gap:8px; margin-bottom:8px;">
            <input id="artPktCQAns" class="input" type="text" placeholder="参考答案（可选）">
            <input id="artPktCQAna" class="input" type="text" placeholder="老师点拨/解题思路（可选）">
          </div>
          <button type="button" id="artPktCQConfirmBtn" class="btn btn-primary btn-sm">确认加入自主刷题卷</button>
        </div>
      `;

      body.innerHTML = `
        <div class="notice-box" style="margin-bottom:10px; background:#F0FDF4; border-color:#BBF7D0; color:#166534;">
          ${f ? `<strong>⏰ 当前时段（${escHtml(f.time)} · ${escHtml(f.title)}）专属刷题段：</strong> 已精准切分 <strong>${pSlice.length} 道实体题</strong>（全天共 ${d.practiceQuestions.length} 道自主刷题 + ${d.consolidationQuestions.length} 道巩固）。`
              : `<strong>✅ 本日全天实体题量已按真实做题耗时足额配置：</strong> 自主刷题 <strong>${ts.practiceHours || 4} 小时</strong>配 <strong>${d.practiceQuestions.length} 道完整实体题</strong>；晚间二次巩固 <strong>${ts.reclearHours || 1} 小时</strong>配 <strong>${d.consolidationQuestions.length} 道同型变式巩固题</strong>。`}
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <strong style="font-size:14.5px; color:var(--primary);">${f ? `时段自主刷题卷（本段共 ${pSlice.length} 题）` : `板块 ①A · 学生今日自主刷题卷（共 ${d.practiceQuestions.length} 题）`}</strong>
          <div style="display:flex; gap:8px; flex-wrap:wrap;">
            <button type="button" class="btn btn-outline btn-sm" data-art-pkt-append-search="practice">🔍 从题库搜题追加</button>
            <button type="button" class="btn btn-accent btn-sm" id="artPktToggleAddQBtn">➕ 手工自定义录入新题</button>
          </div>
        </div>
        ${customFormHtml}
        ${pSlice.length
          ? pSlice.map((q, localIdx) => renderPacketQuestionCardHtml(q, localIdx, 'practice', 0, pStart + localIdx)).join('')
          : '<div class="notice-box">当前时段自主刷题卷为空，请从题库搜题追加或自定义录入。</div>'}
        ${!f ? `
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin:16px 0 10px; padding-top:12px; border-top:2px dashed #CBD5E1;">
            <strong style="font-size:14.5px; color:var(--primary);">板块 ①B · 晚间 60 分钟二次靶向巩固卷（共 ${d.consolidationQuestions.length} 题）</strong>
            <button type="button" class="btn btn-outline btn-sm" data-art-pkt-append-search="consolidation">🔍 追加巩固变式题</button>
          </div>
          ${d.consolidationQuestions.length
            ? d.consolidationQuestions.map((q, idx) => renderPacketQuestionCardHtml(q, idx, 'consolidation', 0, idx)).join('')
            : '<div class="notice-box">当前晚间巩固卷暂无题目。</div>'}
        ` : ''}
      `;
    } else if (tab === 'consolidation') {
      const cStart = f?.category === 'reclear' ? f.start : 0;
      const cEnd = f?.category === 'reclear' ? f.end : d.consolidationQuestions.length;
      const cSlice = d.consolidationQuestions.slice(cStart, cEnd);
      body.innerHTML = `
        <div class="notice-box" style="margin-bottom:10px; background:#FEF2F2; border-color:#FECACA; color:#991B1B;">
          <strong>🎯 ${escHtml(f?.time || '晚间 60 分钟')} · 二次靶向巩固与消灯过关卷（本段 ${cSlice.length} 题）：</strong>
          聚焦昨日卡壳同考点变式与今日红灯重练，全对即可达成当日清零消灯。
        </div>
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
          <strong style="font-size:14.5px; color:var(--primary);">晚间二次巩固专项卷（共 ${cSlice.length} 题）</strong>
          <button type="button" class="btn btn-outline btn-sm" data-art-pkt-append-search="consolidation">🔍 追加巩固变式题</button>
        </div>
        ${cSlice.length
          ? cSlice.map((q, localIdx) => renderPacketQuestionCardHtml(q, localIdx, 'consolidation', 0, cStart + localIdx)).join('')
          : '<div class="notice-box">当前巩固时段暂无题目，可从题库追加变式题。</div>'}
      `;
    } else if (tab === 'recitation') {
      const rStart = f?.category === 'recitation' ? f.start : 0;
      const rEnd = f?.category === 'recitation' ? f.end : d.recitationItems.length;
      const rSlicePairs = d.recitationItems.slice(rStart, rEnd).map((item, localIdx) => ({ item, globalIdx: rStart + localIdx }));
      const mode = artState.packetRecitMode || 'full';
      const defaultSubj = artState.packetCustomRDefaultSubj || (f?.recitScope === 'evening_wen_review' ? 'hist' : 'en');
      const customSubjOpts = RECIT_ORDER.map(k => `<option value="${escHtml(k)}"${k === defaultSubj ? ' selected' : ''}>${escHtml(SUBJECT_LABELS[k] || k)}</option>`).join('');

      body.innerHTML = `
        <div class="art-recit-mode-bar">
          <div>
            <strong style="font-size:14.5px; color:var(--primary);">${f ? `时段五科专项背诵（${escHtml(f.time)} · 本段 ${rSlicePairs.length} 项）` : `板块 ② · 五科分栏高密度必背体系（共 ${d.recitationItems.length} 项）`}</strong>
            <div style="font-size:12px; color:var(--muted);">严禁五科混编：按【英语词群+句型 → 语文诗文/成语/素材 → 历史因果链 → 政治术语辨析 → 地理模板因果】独立成区。</div>
          </div>
          <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
            <div class="art-recit-mode-pills">
              <button type="button" class="art-recit-mode-pill${mode === 'full' ? ' active' : ''}" data-art-recit-mode="full">👁️ 背诵全文版</button>
              <button type="button" class="art-recit-mode-pill${mode === 'cloze' ? ' active' : ''}" data-art-recit-mode="cloze">✍️ 一键挖空默写版</button>
            </div>
            <button type="button" class="btn btn-outline btn-sm" data-art-recit-print-mode="full">📄 导出背诵全文 Word</button>
            <button type="button" class="btn btn-primary btn-sm" data-art-recit-print-mode="cloze">✍️ 导出挖空默写 Word</button>
            <button type="button" class="btn btn-accent btn-sm" id="artPktToggleAddRBtn">➕ 追加自定义背诵块</button>
          </div>
        </div>
        <div id="artPktCustomRForm" class="${artState.packetShowAddCustomR ? '' : 'hidden'}" style="background:#F0FDF4; border:1px solid #86EFAC; border-radius:10px; padding:12px 14px; margin-bottom:12px;">
          <div style="display:grid; grid-template-columns:130px 1fr; gap:8px; margin-bottom:8px;">
            <select id="artPktCRSubj" class="select">${customSubjOpts}</select>
            <input id="artPktCRTitle" class="input" type="text" placeholder="条目标题（如：核心词 / 必修4 矛盾观主旨句）">
          </div>
          <textarea id="artPktCRText" class="input" rows="2" placeholder="请输入需学生全天背诵/默写的完整原文、因果链或功能句型..." style="width:100%; margin-bottom:8px;"></textarea>
          <input id="artPktCRTip" class="input" type="text" placeholder="易错字/记忆技巧点拨（可选）" style="width:100%; margin-bottom:8px;">
          <button type="button" id="artPktCRConfirmBtn" class="btn btn-primary btn-sm">确认加入对应学科背诵区</button>
        </div>
        ${rSlicePairs.length
          ? renderFiveSubjectRecitationHtml(rSlicePairs, { mode, editable: true, printMode: false })
          : '<div class="notice-box">当前时段暂无背诵条目，可点击右上角追加自定义背诵内容。</div>'}
      `;
    } else {
      const allGroups = (d.lectureHandout || []).map((grp, gIdx) => ({ grp, gIdx }));
      let visibleGroups = allGroups;
      if (f?.category === 'offline') {
        const bySlot = allGroups.filter(x => x.grp.slotId === f.slotId);
        if (bySlot.length) visibleGroups = bySlot;
        else {
          const byIdx = allGroups.filter(x => x.gIdx === f.offlineIndex);
          if (byIdx.length) visibleGroups = byIdx;
        }
      }
      body.innerHTML = `
        <div class="notice-box" style="margin-bottom:10px; background:#FFFBEB; border-color:#FCD34D; color:#92400E;">
          <strong>👨‍🏫 ${f ? `本节面授专题讲义（${escHtml(f.time)} · ${escHtml(f.title)}）` : '板块 ③ · 老师今日面授讲解专用讲义'}：</strong>
          已自动汇总昨日卡壳错题、今日核心母题与对应科目 9维/5维深度解析与采分点，支持课前批注并独立分页打印成老师讲义本。
        </div>
        ${visibleGroups.map(({ grp, gIdx }) => `
          <div class="art-pkt-lecture-card">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:10px;">
              <div>
                <strong style="font-size:15px; color:var(--primary);">${escHtml(grp.subjectLabel)} 专题讲义${grp.time ? `（${escHtml(grp.time)}）` : ''}</strong>
                <span class="badge badge-gold" style="margin-left:6px;">共 ${(grp.questions || []).length} 道重点例题/错题</span>
              </div>
              <button type="button" class="btn btn-outline btn-sm" data-art-pkt-append-search="lecture" data-art-pkt-g="${gIdx}" data-art-pkt-subj="${escHtml(grp.subjectKey === 'all' ? '' : grp.subjectKey)}">🔍 追加本节课讲解题</button>
            </div>
            <div style="margin-bottom:10px;">
              <label class="field-label" style="font-size:12px;">📝 老师授课批注 / 本节重点思路板书提纲（打印随附）：</label>
              <textarea class="input" data-art-lect-note="${gIdx}" rows="2" placeholder="输入本节1对1主攻方向、易错模型口诀或学生个性问题记录..." style="width:100%; font-size:13px;">${escHtml(grp.teacherNote || '')}</textarea>
            </div>
            ${(grp.questions || []).length
              ? grp.questions.map((q, qIdx) => renderPacketQuestionCardHtml(q, qIdx, 'lecture', gIdx, qIdx)).join('')
              : '<div class="notice-box" style="margin:0;">暂无该节讲解例题，请点击右上角【追加本节课讲解题】。</div>'}
          </div>
        `).join('')}
      `;
    }
    renderMath(body);
  }

  function openPacketSearchDrawer(target) {
    artState.packetSearchTarget = target;
    const drawer = $('artPacketSearchDrawer');
    if (!drawer) return;
    drawer.classList.remove('hidden');
    if ($('artPktSearchSubj') && target.subjectKey && SUBJECT_LABELS[target.subjectKey]) {
      $('artPktSearchSubj').value = target.subjectKey;
    }
    if ($('artPktSearchModeTitle')) {
      $('artPktSearchModeTitle').textContent = target.mode === 'replace'
        ? `🔄 同考点/同科搜题替换（第 ${target.index + 1} 题）`
        : '🔍 从校本题库搜题追加到当前板块';
    }
    runPacketQuestionSearch(target.nodeId || '');
  }

  async function runPacketQuestionSearch(preferNodeId = '') {
    const resBox = $('artPktSearchResults');
    if (!resBox || !artState.packetDraft) return;
    resBox.innerHTML = '<div style="font-size:12.5px; color:var(--muted);">正在检索题库...</div>';

    const subj = $('artPktSearchSubj')?.value || '';
    const q = $('artPktSearchInput')?.value?.trim() || '';
    const d = artState.packetDraft;
    const exIds = [
      ...(d.practiceQuestions || []).map(x => x.qId),
      ...(d.consolidationQuestions || []).map(x => x.qId)
    ].slice(0, 80);

    try {
      const qs = new URLSearchParams({
        subjectKey: subj,
        nodeId: q ? '' : preferNodeId,
        q,
        excludeIds: exIds.join(','),
        limit: '12'
      });
      let data = await apiCall(`/api/v1/art-sprint/question-search?${qs.toString()}`);
      if ((!data.items || !data.items.length) && preferNodeId && !q) {
        qs.set('nodeId', '');
        data = await apiCall(`/api/v1/art-sprint/question-search?${qs.toString()}`);
      }
      artState.packetSearchResults = data.items || [];
      if (!artState.packetSearchResults.length) {
        resBox.innerHTML = '<div style="font-size:12.5px; color:var(--muted);">未检索到符合条件的未重复题目，可尝试清空关键词或更换学科。</div>';
        return;
      }
      resBox.innerHTML = artState.packetSearchResults.map((item, idx) => `
        <div style="background:#fff; border:1px solid #CBD5E1; border-radius:8px; padding:8px 10px; display:flex; justify-content:space-between; align-items:flex-start; gap:10px;">
          <div style="flex:1; font-size:12.5px;">
            <div><strong>[${escHtml(item.subjectLabel)} · ${escHtml(item.difficulty)} · ${escHtml(item.questionType)}]</strong> ${escHtml(item.manualNodeTitle || '')}</div>
            <div style="color:#334155; margin-top:3px;">${escHtml(sanitizeBrokenLatexTextClient(safeSlicePreservingMathClient(item.stem || '', 180, (item.stem || '').length > 180 ? '...' : ''), { mode: 'display' }))}</div>
          </div>
          <button type="button" class="btn btn-primary btn-sm" data-art-pkt-pick-search="${idx}">${artState.packetSearchTarget?.mode === 'replace' ? '替换此题' : '加入列表'}</button>
        </div>
      `).join('');
      renderMath(resBox);
    } catch (err) {
      resBox.innerHTML = `<div style="font-size:12.5px; color:var(--red);">搜题失败：${escHtml(err.message)}</div>`;
    }
  }

  async function saveTaskPacketToCloud({ silent = false } = {}) {
    const d = artState.packetDraft;
    if (!d || !d.task) return;
    syncPacketEditsFromDom();

    const btn = $('artPacketSaveBtn');
    const orig = btn ? btn.textContent : '';
    if (btn && !silent) { btn.disabled = true; btn.textContent = '保存云端 D1 中...'; }

    try {
      const bankIds = [];
      const customQs = [];
      for (const q of (d.practiceQuestions || [])) {
        if (q.isCustom || String(q.qId).startsWith('custom_')) customQs.push(q);
        else bankIds.push(q.qId);
      }

      const payload = {
        taskId: d.task.taskId,
        questionIds: bankIds,
        customQuestions: customQs,
        consolidationQuestionIds: (d.consolidationQuestions || []).map(q => q.qId).filter(id => id && !String(id).startsWith('custom_')),
        recitationItems: d.recitationItems || [],
        lectureGroups: (d.lectureHandout || []).map(g => ({
          slotId: g.slotId,
          time: g.time,
          subjectKey: g.subjectKey,
          subjectLabel: g.subjectLabel,
          teacherNote: g.teacherNote || '',
          questionIds: (g.questions || []).filter(q => !q.isCustom && !String(q.qId).startsWith('custom_')).map(q => q.qId),
          customItems: (g.questions || []).filter(q => q.isCustom || String(q.qId).startsWith('custom_'))
        })),
        teacherNotes: d.teacherNotes || {},
        slotAssignments: d.slotAssignments || {}
      };

      const res = await apiCall('/api/v1/art-sprint/task-packet/save', { method: 'POST', body: payload });
      artState.packetDraft = {
        task: res.task,
        timeSummary: res.timeSummary,
        targets: res.targets || {},
        practiceQuestions: res.practiceQuestions || [],
        consolidationQuestions: res.consolidationQuestions || [],
        recitationItems: res.recitationItems || [],
        lectureHandout: res.lectureHandout || [],
        teacherNotes: res.teacherNotes || {},
        slotAssignments: res.slotAssignments || {},
        slotSlices: res.slotSlices || null,
        viewedStudyLog: res.viewedStudyLog || {},
        viewedStudyQIds: res.viewedStudyQIds || []
      };
      artState.packetDraft.slotSlices = computeClientSlotSlices(artState.packetDraft);
      artState.packetDirty = false;
      if (Array.isArray(res.viewedStudyQIds)) {
        artState.viewedStudySet = new Set([...artState.viewedStudySet, ...res.viewedStudyQIds]);
      }
      if (res.task) {
        const idx = artState.tasks.findIndex(x => x.taskId === res.task.taskId);
        if (idx >= 0) artState.tasks[idx] = res.task;
      }
      syncLightStateFromPayload(res, { refreshExpanded: true });
      renderWorkbenchState();
      if (!silent && res.task?.taskId) await selectDayTask(res.task.taskId);
      if (!silent) renderTaskPacketModal();
      if (!silent) showToast('💾 今日完整任务包（刷题/必背/面授讲义）已保存到 D1 云端，打印与在线做题同步更新！', 3600);
    } catch (err) {
      if (!silent) showToast(`保存失败：${err.message}`, 3600);
    } finally {
      if (btn && !silent) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  function printTaskPacketMultiPage(opts = {}) {
    const forceRecitMode = (opts && typeof opts === 'object' && typeof opts.forceRecitMode === 'string') ? opts.forceRecitMode : '';
    const d = artState.packetDraft;
    const printRoot = $('artPacketPrintRoot');
    if (!d || !printRoot) return;
    syncPacketEditsFromDom();

    const p = artState.profile || {};
    const t = d.task || {};
    const f = artState.packetSlotFilter ? getSlotFilterForId(artState.packetSlotFilter.slotId) : null;
    const recitMode = forceRecitMode
      || ($('artPktPrintRecitClozeCheck')?.checked ? 'cloze' : '')
      || (artState.packetTab === 'recitation' ? artState.packetRecitMode : 'full');

    const renderPrintQs = (list, blankHeight = 56) => list.map((q, idx) => `
      <div class="art-print-q-card">
        <div class="art-print-q-head">
          <span>第 ${idx + 1} 题</span>
          <span class="badge badge-navy">${escHtml(q.subjectLabel || '')}</span>
          <span class="badge badge-green">${escHtml(q.difficulty || '基础')}</span>
          ${q.manualNodeTitle ? `<span style="color:var(--muted); font-weight:400;">${escHtml(q.manualNodeTitle)}</span>` : ''}
        </div>
        <div class="art-print-q-stem">${escHtml(q.stem || '')}</div>
        ${Array.isArray(q.options) && q.options.length ? `<div class="art-print-q-opts">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>` : ''}
        ${q.diagramSvg ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : ''}
        <div class="art-print-handwriting-box" style="height:${blankHeight}px;"></div>
      </div>
    `).join('');

    const renderRecitListHtml = list => {
      const pairs = (list || []).map((item, idx) => ({ item, globalIdx: idx }));
      return renderFiveSubjectRecitationHtml(pairs, { mode: recitMode, editable: false, printMode: true });
    };

    const renderLectureGroupsHtml = groups => groups.map(grp => `
      <div class="art-pkt-lecture-card">
        <h3 style="margin:0 0 6px; color:var(--primary); font-size:16px;">📌 ${escHtml(grp.subjectLabel)}（${escHtml(grp.time || '面授破坎')}）</h3>
        ${grp.teacherNote ? `<div class="notice-box" style="margin-bottom:8px;"><strong>老师授课批注：</strong>${escHtml(grp.teacherNote)}</div>` : ''}
        ${(grp.questions || []).map((q, qi) => `
          <div style="border-top:1px dashed #CBD5E1; padding-top:8px; margin-top:8px;">
            <div style="font-weight:700; color:var(--primary); font-size:13px;">例题 ${qi + 1} [${escHtml(q.sourceReason || '核心例题')} · ${escHtml(q.manualNodeTitle || q.subjectLabel)}]</div>
            <div class="art-print-q-stem" style="margin-top:4px;">${escHtml(q.stem || '')}</div>
            ${Array.isArray(q.options) && q.options.length ? `<div class="art-print-q-opts">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>` : ''}
            ${q.diagramSvg ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : ''}
            ${q.answer ? `<div style="margin-top:4px; font-size:12.5px;"><strong>【参考答案】</strong>${escHtml(q.answer)}</div>` : ''}
            ${(q.deepStudy?.sections?.length) ? (() => {
              const validSecs = q.deepStudy.sections.filter(s => s && String(s.body || '').trim());
              return `
                <div class="art-pkt-deep-box">
                  ${validSecs.map(s => `
                    <div style="margin-bottom:5px;${s.isMasterNote ? ' background:#FFFBEB; border:1px solid #FDE68A; border-radius:6px; padding:6px 8px;' : ''}">
                      <strong>${s.isMasterNote ? '📒 ' : ''}【${escHtml(s.heading)}】</strong>
                      <div style="white-space:pre-wrap;">${escHtml(s.body)}</div>
                    </div>
                  `).join('')}
                </div>
              `;
            })() : (q.analysis ? `<div style="font-size:12.5px; color:#334155; margin-top:4px;"><strong>【解题剖析】</strong>${escHtml(q.analysis)}</div>` : '')}
          </div>
        `).join('')}
      </div>
    `).join('');

    const volumes = [];
    if (f) {
      if (f.category === 'practice') {
        const list = d.practiceQuestions.slice(f.start, f.end);
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">单时段专项练习卷 · ${escHtml(f.time)} ${escHtml(f.title)}（Day ${t.dayIndex || ''} · ${escHtml(t.taskDate || '')}）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>时段题量：</strong>共 ${list.length} 道实体题</span>
                <span><strong>复查结果：</strong>[ ] 全部过关 / 错 ______ 题</span>
              </div>
            </div>
            ${renderPrintQs(list, 62)}
          </div>
        `);
      } else if (f.category === 'reclear') {
        const list = d.consolidationQuestions.slice(f.start, f.end);
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">单时段二次巩固消灯卷 · ${escHtml(f.time)} ${escHtml(f.title)}（Day ${t.dayIndex || ''} · ${escHtml(t.taskDate || '')}）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>题量：</strong>共 ${list.length} 道变式巩固题</span>
                <span><strong>目标：</strong>100% 全对消灯过关</span>
              </div>
            </div>
            ${renderPrintQs(list, 68)}
          </div>
        `);
      } else if (f.category === 'recitation') {
        const list = d.recitationItems.slice(f.start, f.end);
        const slotTitle = recitMode === 'cloze'
          ? `《今日必背过关默写检测卷 · ${escHtml(f.time)}》`
          : `《单时段分科必背清单全文 · ${escHtml(f.time)}》`;
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">${slotTitle}（Day ${t.dayIndex || ''} · 共 ${list.length} 项）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>日期：</strong>${escHtml(t.taskDate || '')}</span>
                <span><strong>模式：</strong>${recitMode === 'cloze' ? '闭卷挖空默写过关检测（附参考答案）' : '分科成组块系统背诵全文'}</span>
              </div>
            </div>
            ${renderRecitListHtml(list)}
          </div>
        `);
      } else {
        const allGroups = d.lectureHandout || [];
        let matched = allGroups.filter(g => g.slotId === f.slotId);
        if (!matched.length && f.offlineIndex !== undefined && allGroups[f.offlineIndex]) {
          matched = [allGroups[f.offlineIndex]];
        }
        if (!matched.length) matched = allGroups;
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">1 对 1 面授专用讲义 · ${escHtml(f.time)} ${escHtml(f.title)}（Day ${t.dayIndex || ''} · ${escHtml(t.taskDate || '')}）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>授课专题：</strong>${escHtml(f.title || '')}</span>
                <span><strong>用途：</strong>老师课堂破坎与重难点例题精讲</span>
              </div>
            </div>
            ${renderLectureGroupsHtml(matched)}
          </div>
        `);
      }
    } else {
      const incPractice = Boolean($('artPktPrintPracticeCheck')?.checked);
      const incConsol = Boolean($('artPktPrintConsolCheck')?.checked);
      const incRecit = Boolean($('artPktPrintRecitCheck')?.checked);
      const incLecture = Boolean($('artPktPrintLectureCheck')?.checked);

      if (!incPractice && !incConsol && !incRecit && !incLecture) {
        showToast('请至少勾选 1 个要打印的分卷板块');
        return;
      }

      if (incPractice) {
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">第一卷 · 学生今日自主刷题过关卷（Day ${t.dayIndex || ''} · ${escHtml(t.taskDate || '')}）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>题量：</strong>共 ${d.practiceQuestions.length} 道实体题</span>
                <span><strong>自主刷题时段：</strong>${d.timeSummary?.practiceHours || 4} 小时</span>
                <span><strong>实错题数：</strong>______ 题</span>
              </div>
              ${renderTimeSummaryBarHtml(t)}
            </div>
            ${renderPrintQs(d.practiceQuestions, 62)}
          </div>
        `);
      }

      if (incConsol) {
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">第二卷 · 晚间 60 分钟二次靶向巩固卷（Day ${t.dayIndex || ''} · ${escHtml(t.taskDate || '')}）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>变式巩固题：</strong>共 ${d.consolidationQuestions.length} 题</span>
                <span><strong>目标：</strong>100% 全对消灯过关</span>
              </div>
            </div>
            ${renderPrintQs(d.consolidationQuestions, 68)}
          </div>
        `);
      }

      if (incRecit) {
        const vol3Title = recitMode === 'cloze'
          ? `第三卷 · 《今日五科必背过关默写检测卷》（Day ${t.dayIndex || ''} · 共 ${d.recitationItems.length} 项 · 含答案栏）`
          : `第三卷 · 《今日五科分栏系统必背清单全文》（Day ${t.dayIndex || ''} · 共 ${d.recitationItems.length} 项）`;
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">${vol3Title}</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>时段安排：</strong>早间 45m（英语词群+语文诗文）+ 晚间 45m（政史地+红灯划词）</span>
                <span><strong>模式：</strong>${recitMode === 'cloze' ? '✍️ 挖空闭卷默写过关卷' : '👁️ 五科成组块全文版'}</span>
              </div>
            </div>
            ${renderRecitListHtml(d.recitationItems)}
          </div>
        `);
      }

      if (incLecture) {
        volumes.push(`
          <div class="art-pkt-print-vol">
            <div class="art-print-header">
              <h2 class="art-print-title">第四卷 · 老师 1 对 1 面授讲解专用讲义（含 9维/5维深度解析与授课批注）</h2>
              <div class="art-print-meta-row">
                <span><strong>学员：</strong>${escHtml(p.displayName || '')}</span>
                <span><strong>日期：</strong>${escHtml(t.taskDate || '')}</span>
                <span><strong>讲义用途：</strong>老师课堂直击错题与核心母题专用</span>
              </div>
            </div>
            ${renderLectureGroupsHtml(d.lectureHandout || [])}
          </div>
        `);
      }
    }

    printRoot.innerHTML = volumes.join('');
    renderMath(printRoot);
    if (blockIfGuestExport()) return;
    document.body.classList.add('art-printing-packet');
    const cleanup = () => document.body.classList.remove('art-printing-packet');
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 120);
  }

  async function exportPacketDocx({ forceRecitMode = '', onlyRecitation = false, triggerBtn = null } = {}) {
    const d = artState.packetDraft;
    if (!d?.task?.taskId || !window.MingshiDownloads) {
      printTaskPacketMultiPage({ forceRecitMode });
      return;
    }
    syncPacketEditsFromDom();
    await saveTaskPacketToCloud({ silent: true });

    const f = artState.packetSlotFilter ? getSlotFilterForId(artState.packetSlotFilter.slotId) : null;
    const recitMode = forceRecitMode
      || ($('artPktPrintRecitClozeCheck')?.checked ? 'cloze' : '')
      || (artState.packetTab === 'recitation' ? artState.packetRecitMode : 'full')
      || 'full';

    const btn = triggerBtn || $('artPacketPrintBtn');
    if (f) {
      await window.MingshiDownloads.exportDocx({
        docType: 'slot_task',
        taskId: d.task.taskId,
        profileId: artState.profile?.profileId || '',
        slotId: f.slotId,
        options: { recitMode }
      }, { triggerBtn: btn, loadingText: '⏳ 正在生成 Word...' });
    } else if (onlyRecitation) {
      await window.MingshiDownloads.exportDocx({
        docType: 'recitation_sheet',
        taskId: d.task.taskId,
        profileId: artState.profile?.profileId || '',
        options: { recitMode }
      }, { triggerBtn: btn, loadingText: '⏳ 正在生成 Word...' });
    } else {
      const incRecitCloze = Boolean($('artPktPrintRecitClozeCheck')?.checked);
      const incRecitFull = Boolean($('artPktPrintRecitCheck')?.checked);
      await window.MingshiDownloads.exportDocx({
        docType: 'task_packet',
        taskId: d.task.taskId,
        profileId: artState.profile?.profileId || '',
        options: {
          includePractice: Boolean($('artPktPrintPracticeCheck')?.checked),
          includeConsolidation: Boolean($('artPktPrintConsolCheck')?.checked),
          includeRecitation: incRecitFull || incRecitCloze,
          includeLecture: Boolean($('artPktPrintLectureCheck')?.checked),
          recitMode: incRecitCloze ? 'cloze' : 'full'
        }
      }, { triggerBtn: btn, loadingText: '⏳ 正在生成 Word...' });
    }
    d.task.printedAt = d.task.printedAt || new Date().toISOString();
    renderCalendarList();
  }

  async function printSingleSlotDirect(slotId, triggerBtn = null) {
    const tid = artState.activeTask?.taskId;
    if (!tid || !slotId) return;
    if (window.MingshiDownloads) {
      try {
        if (artState.packetDraft?.task?.taskId === tid) {
          syncPacketEditsFromDom();
          await saveTaskPacketToCloud({ silent: true });
        }
        await window.MingshiDownloads.exportDocx({
          docType: 'slot_task',
          taskId: tid,
          profileId: artState.profile?.profileId || '',
          slotId,
          options: {
            recitMode: artState.packetRecitMode || artState.tabRecitMode || 'full'
          }
        }, { triggerBtn, loadingText: '生成中...' });
        if (artState.activeTask) {
          artState.activeTask.printedAt = artState.activeTask.printedAt || new Date().toISOString();
          if (artState.activeTask.status === 'pending') artState.activeTask.status = 'printed';
          renderCalendarList();
        }
        return;
      } catch (_) {}
    }
    try {
      await ensureTaskPacketLoaded(tid);
      const prevFilter = artState.packetSlotFilter;
      const filter = getSlotFilterForId(slotId);
      artState.packetSlotFilter = filter;
      if (!filter) {
        showToast('未找到精确分段边界，已切换全天任务打印');
      }
      printTaskPacketMultiPage();
      const modalHidden = $('artPacketModalBackdrop')?.classList.contains('hidden');
      if (modalHidden) artState.packetSlotFilter = prevFilter;
    } catch (err) {
      showToast(`准备单段导出失败：${err.message}`, 3200);
    }
  }

  // ==================== ✏️ 调整当日排课与任务（单日即时编辑窗口） ====================
  function parseHmClient(hm) {
    const m = String(hm || '').trim().match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return null;
    const h = Number(m[1]);
    const mm = Number(m[2]);
    if (h < 0 || h > 23 || mm < 0 || mm > 59) return null;
    return h * 60 + mm;
  }

  function openDayEditModal() {
    const t = artState.activeTask;
    const p = artState.profile;
    if (!t || !p) return;
    if (t.taskKind === 'rest_day' || t.taskKind === 'mock_day') {
      showToast('周一休整日或阶段模考日不可排常规面授课');
      return;
    }

    const existing = Array.isArray(t.offlineLessons) ? t.offlineLessons : [];
    artState.dayEditDraftLessons = existing.map(l => {
      let st = l.startTime || '';
      let en = l.endTime || '';
      if ((!st || !en) && typeof l.time === 'string' && l.time.includes('-')) {
        const parts = l.time.split('-').map(x => x.trim());
        st = parts[0] || '08:30';
        en = parts[1] || '10:30';
      }
      return { subjectKey: l.subjectKey || 'math', startTime: st || '08:30', endTime: en || '10:30' };
    });

    if ($('artDayEditTitle')) {
      $('artDayEditTitle').textContent = `✏️ 调整 Day ${t.dayIndex}（${t.taskDate}）排课与自主任务`;
    }
    $('artDayEditModalBackdrop')?.classList.remove('hidden');
    renderDayEditModal();
  }

  function setDayEditLessonCount(targetCnt) {
    const cnt = Math.max(0, Math.min(3, Math.trunc(Number(targetCnt || 0))));
    const comboSubj = (artState.profile?.selectedSubjects?.length) ? artState.profile.selectedSubjects : ['math', 'en', 'cn', 'politics', 'hist', 'geo'];
    const defaultSlots = [
      { startTime: '08:30', endTime: '10:30' },
      { startTime: '13:30', endTime: '15:30' },
      { startTime: '18:30', endTime: '20:30' }
    ];
    const cur = [...artState.dayEditDraftLessons];
    while (cur.length < cnt) {
      const used = new Set(cur.map(x => x.subjectKey));
      const nextSubj = comboSubj.find(s => !used.has(s)) || comboSubj[cur.length % comboSubj.length] || 'math';
      const slot = defaultSlots[cur.length] || defaultSlots[0];
      cur.push({ subjectKey: nextSubj, startTime: slot.startTime, endTime: slot.endTime });
    }
    artState.dayEditDraftLessons = cur.slice(0, cnt);
    renderDayEditModal();
  }

  function renderDayEditModal() {
    const lessons = artState.dayEditDraftLessons || [];
    const cnt = lessons.length;

    document.querySelectorAll('[data-art-day-cnt]').forEach(btn => {
      const active = Number(btn.dataset.artDayCnt) === cnt;
      btn.classList.toggle('btn-primary', active);
      btn.classList.toggle('btn-outline', !active);
    });

    const rowsEl = $('artDayEditRows');
    const comboSubj = (artState.profile?.selectedSubjects?.length)
      ? artState.profile.selectedSubjects
      : Object.keys(SUBJECT_LABELS);

    if (rowsEl) {
      if (cnt === 0) {
        rowsEl.innerHTML = '<div class="notice-box" style="margin:0;">已设为 <strong>0 节面授课</strong>：全天 10.5 小时将全部转为高饱和自主刷题、60 条原文背诵与 12 道夜间消灯巩固。</div>';
      } else {
        rowsEl.innerHTML = lessons.map((l, idx) => `
          <div class="art-day-edit-row">
            <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
              <strong style="color:var(--primary);">第 ${idx + 1} 节线下 1 对 1</strong>
              <div style="display:flex; gap:5px; flex-wrap:wrap;">
                <button type="button" class="art-filter-btn" data-art-de-preset="${idx}" data-st="08:30" data-en="10:30">08:30-10:30</button>
                <button type="button" class="art-filter-btn" data-art-de-preset="${idx}" data-st="10:00" data-en="12:00">10:00-12:00</button>
                <button type="button" class="art-filter-btn" data-art-de-preset="${idx}" data-st="13:30" data-en="15:30">13:30-15:30</button>
                <button type="button" class="art-filter-btn" data-art-de-preset="${idx}" data-st="15:30" data-en="17:30">15:30-17:30</button>
                <button type="button" class="art-filter-btn" data-art-de-preset="${idx}" data-st="19:00" data-en="21:00">19:00-21:00</button>
              </div>
            </div>
            <div style="display:grid; grid-template-columns:1.2fr 1fr 1fr; gap:8px;">
              <select class="select" data-art-de-subj="${idx}">
                ${comboSubj.map(sk => `<option value="${escHtml(sk)}"${l.subjectKey === sk ? ' selected' : ''}>${escHtml(SUBJECT_LABELS[sk] || sk)}</option>`).join('')}
              </select>
              <input class="input" type="time" data-art-de-start="${idx}" value="${escHtml(l.startTime)}">
              <input class="input" type="time" data-art-de-end="${idx}" value="${escHtml(l.endTime)}">
            </div>
          </div>
        `).join('');
      }
    }

    // 实时校验与预测自由时段
    const warnBox = $('artDayEditWarnBox');
    const prevBox = $('artDayEditPreview');
    const saveBtn = $('artDayEditSaveBtn');
    const WINDOWS = [[510, 720], [810, 1050], [1110, 1290]];

    let errMsg = '';
    const parsed = [];
    for (let i = 0; i < lessons.length; i++) {
      const sMin = parseHmClient(lessons[i].startTime);
      const eMin = parseHmClient(lessons[i].endTime);
      if (sMin === null || eMin === null || sMin >= eMin) {
        errMsg = `第 ${i + 1} 节课起止时间格式无效（结束须晚于开始）。`;
        break;
      }
      if (eMin - sMin < 30 || eMin - sMin > 240) {
        errMsg = `第 ${i + 1} 节课时长须在 30 ~ 240 分钟内（当前 ${eMin - sMin}m）。`;
        break;
      }
      const inWin = WINDOWS.some(w => sMin >= w[0] && eMin <= w[1]);
      if (!inWin) {
        errMsg = `第 ${i + 1} 节课（${lessons[i].startTime} - ${lessons[i].endTime}）跨越了午休(12:00-13:30)或晚休(17:30-18:30)，或超出 08:30–21:30 范围。`;
        break;
      }
      parsed.push({ sMin, eMin, mins: eMin - sMin, subj: lessons[i].subjectKey });
    }
    if (!errMsg) {
      const sorted = parsed.slice().sort((a, b) => a.sMin - b.sMin);
      for (let i = 1; i < sorted.length; i++) {
        if (sorted[i].sMin < sorted[i - 1].eMin) {
          errMsg = '各节线下课之间时间存在重叠，请错开安排。';
          break;
        }
      }
    }

    const dupSubj = new Set(lessons.map(l => l.subjectKey)).size < lessons.length;
    if (warnBox) {
      if (errMsg) {
        warnBox.classList.remove('hidden');
        warnBox.textContent = `🚨 ${errMsg}`;
      } else if (dupSubj) {
        warnBox.classList.remove('hidden');
        warnBox.textContent = '⚠️ 温馨提醒：当日内安排了相同科目面授（系统常规原则建议单日各节不同科防疲劳；如系老师特别强化仍允许保存）。';
      } else {
        warnBox.classList.add('hidden');
      }
    }

    const totalOfflineMin = parsed.reduce((s, x) => s + x.mins, 0);
    const totalFreeMin = Math.max(0, 630 - totalOfflineMin);
    if (prevBox) {
      prevBox.innerHTML = errMsg
        ? '请先修正上方冲突时段后即可实时重排全天 10.5 小时。'
        : `⏰ <strong>即时预估：</strong>当日线下上课 <strong>${(totalOfflineMin / 60).toFixed(2)} 小时</strong>，自动避开午休/晚休切分出 <strong>${(totalFreeMin / 60).toFixed(2)} 小时</strong> 自主刷题、背诵与晚间巩固时段（全天净学习合计 <strong>10.5 小时</strong>）。`;
    }
    if (saveBtn) saveBtn.disabled = Boolean(errMsg);
  }

  function confirmRemovedLessons(detail) {
    return window.confirm('即将删除排课记录。\n' + detail + '\n是否继续？') &&
      window.confirm('最终确认删除排课记录？\n' + detail);
  }

  async function saveDayEditToCloud() {
    const t = artState.activeTask;
    if (!t) return;
    const existing = t.offlineLessons || [];
    const next = artState.dayEditDraftLessons || [];
    const reducing = next.length < existing.length;
    if (reducing) {
      const removed = existing.slice(next.length).map(row => [row.subjectLabel || SUBJECT_LABELS[row.subjectKey],
        row.time || [row.startTime, row.endTime].join('–')].join(' ')).join('、');
      if (!confirmRemovedLessons(`${artState.profile?.displayName || t.taskId} · ${t.taskDate} 将移除 ${removed}。当天自主任务将重新安排。`)) return;
    }
    const btn = $('artDayEditSaveBtn');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '重切课表并入库 D1 中...'; }
    try {
      const res = await apiCall('/api/v1/art-sprint/task/update-day-schedule', {
        method: 'POST',
        body: {
          taskId: t.taskId,
          offlineLessons: next,
          ...(reducing && { confirmedPreviousLessons: existing }),
          refreshQuestions: Boolean($('artDayEditRefreshQCheck')?.checked)
        }
      });
      if (res.profile) artState.profile = res.profile;
      if (res.task) {
        artState.activeTask = res.task;
        const idx = artState.tasks.findIndex(x => x.taskId === res.task.taskId);
        if (idx >= 0) artState.tasks[idx] = res.task;
      }
      if (res.questions) artState.activeQuestions = res.questions;
      if (res.lessonInventory) artState.lessonInventory = res.lessonInventory;
      artState.packetDraft = null;
      syncLightStateFromPayload(res, { refreshExpanded: false });
      syncBuilderLessonInputsFromProfile(artState.profile);

      $('artDayEditModalBackdrop')?.classList.add('hidden');
      renderWorkbenchState();
      renderActiveTaskPane();
      loadHomeOverallProgress({ profileId: artState.profile?.profileId || '' }).catch(() => null);
      if (artState.expandedLightSubj) await loadExpandedLightSubjectRows({ preservePage: true });
      showToast(`✅ 今日课表已更新为 ${(res.task?.offlineLessons || []).length} 节面授 + 剩余自主时长精确填满（共 10.5h）！`, 3800);
    } catch (err) {
      showToast(`保存失败：${err.message}`, 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  function openRedLightModal(gradePayload) {
    const g = gradePayload.grading || {};
    const pack = gradePayload.remedyPack || artState.activeTask?.remedyPack || {};
    const optA = gradePayload.optionA || {};
    const optB = gradePayload.optionB || {};

    if ($('artRedReasonSub')) {
      $('artRedReasonSub').textContent = g.redLightReason || artState.activeTask?.redLightReason || '触发红灯条件：正确率 < 70% 或核心母题错';
    }
    if ($('artOptASummary')) $('artOptASummary').textContent = optA.summary || '插入补救包巩固日，后续任务顺延，总目标分不变。';
    if ($('artOptBSummary')) $('artOptBSummary').textContent = optB.summary || '保持原截止日期不变，跳过薄弱进阶分支并动态下调预计目标分。';
    if ($('artChooseOptionABtn')) $('artChooseOptionABtn').textContent = `确认选 A：顺延 +${optA.deltaDays || 1} 天保 ${optA.keepTargetScore || artState.profile?.currentTargetScore || '--'} 分`;
    if ($('artChooseOptionBBtn')) $('artChooseOptionBBtn').textContent = `确认选 B：保总天数，目标调至 ${optB.newTargetScore || '--'} 分`;

    const packBox = $('artRemedyPackBox');
    if (packBox) {
      const nodesHtml = (pack.weakNodes || []).map(n =>
        `<span class="badge badge-navy" style="margin-right:6px;">${escHtml(n.subjectLabel)} · ${escHtml(n.title)}</span>`
      ).join('') || '<span style="color:var(--muted);">已关联今日失分学科基础巩固题</span>';

      const prevHtml = (pack.practicePreviews || []).map(pr =>
        `<li style="margin-bottom:4px;"><strong>[${escHtml(pr.subjectLabel)}·${escHtml(pr.difficulty)}]</strong> ${escHtml(pr.stemSnippet)}...</li>`
      ).join('');

      const recitHtml = (pack.recitationTips || []).map(rc =>
        `<li><strong>【${escHtml(rc.subjectLabel)}·${escHtml(rc.category)}】</strong>${escHtml(rc.title)}：${escHtml(rc.contentText)}</li>`
      ).join('');

      packBox.innerHTML = `
        <div style="font-weight:800; color:var(--red); margin-bottom:6px;">📦 自动生成 ${escHtml(pack.packTitle || '《薄弱补救包》')}（已同步送入【老师面授备课视图】）</div>
        <div style="margin-bottom:8px;"><strong>定位薄弱点：</strong>${nodesHtml}</div>
        ${prevHtml ? `<div style="margin-bottom:6px;"><strong>靶向基础补救题预览：</strong><ul style="margin:4px 0 0 18px; padding:0;">${prevHtml}</ul></div>` : ''}
        ${recitHtml ? `<div style="margin-bottom:6px;"><strong>关联高频必背救命卡：</strong><ul style="margin:4px 0 0 18px; padding:0;">${recitHtml}</ul></div>` : ''}
        <div style="color:#7F1D1D; font-size:12.5px; margin-top:6px;">💡 建议：${escHtml(pack.advice || '')}</div>
      `;
      renderMath(packBox);
    }
    $('artRedLightModalBackdrop')?.classList.remove('hidden');
  }

  async function applyRedLightDecision(choice) {
    const t = artState.activeTask;
    if (!t) return;
    const btnA = $('artChooseOptionABtn');
    const btnB = $('artChooseOptionBBtn');
    if (btnA) btnA.disabled = true;
    if (btnB) btnB.disabled = true;
    try {
      const data = await apiCall('/api/v1/art-sprint/tasks/red-light-decision', {
        method: 'POST',
        body: { taskId: t.taskId, choice }
      });
      if (data.profile) artState.profile = data.profile;
      if (data.tasks) artState.tasks = data.tasks;
      if (data.task) artState.activeTask = data.task;
      artState.packetDraft = null;
      syncLightStateFromPayload(data, { refreshExpanded: false });
      syncBuilderLessonInputsFromProfile(artState.profile);

      $('artRedLightModalBackdrop')?.classList.add('hidden');
      $('artGradingPanel')?.classList.add('hidden');
      renderWorkbenchState();
      if (artState.activeTask?.taskId) {
        await selectDayTask(artState.activeTask.taskId);
      } else {
        renderActiveTaskPane();
      }
      loadHomeOverallProgress({ profileId: artState.profile?.profileId || '' }).catch(() => null);
      if (artState.expandedLightSubj) await loadExpandedLightSubjectRows({ preservePage: true });
      showToast(choice === 'extend_days'
        ? `✅ 已选选项 A：顺延 +${data.decision?.deltaDays || 1} 天保 ${artState.profile.currentTargetScore} 分！`
        : `✅ 已选选项 B：目标总分动态调优至 ${artState.profile.currentTargetScore} 分！`, 4000);
    } catch (err) {
      showToast(`调偏执行失败：${err.message}`, 3600);
    } finally {
      if (btnA) btnA.disabled = false;
      if (btnB) btnB.disabled = false;
    }
  }

  // ==================== 首页【考点消灯 · 艺考生文化课作战指挥舱】 ====================
  async function loadHomeOverallProgress({ profileId = '' } = {}) {
    const box = $('homeCockpitSummaryBox');
    if (!box && !$('homeOverallCockpitSection')) return;
    try {
      const mem = getWorkspaceMemberInfo();
      const guestId = getOrCreateGuestId();
      const forceDemo = profileId === '__demo__';
      let savedPid = forceDemo ? '' : (profileId || artState.profile?.profileId || '');
      if (!forceDemo && !savedPid) {
        try { savedPid = localStorage.getItem(ACTIVE_PROFILE_KEY) || ''; } catch (_) {}
      }
      const qs = new URLSearchParams({
        profileId: savedPid || '',
        studentId: (!forceDemo && getSessionAccessCode()) ? (mem.studentId || '') : '',
        guestId: forceDemo ? '' : (guestId || '')
      });
      const res = await apiCall(`/api/v1/art-sprint/overall-progress?${qs.toString()}`);
      if (Array.isArray(res?.recentProfiles)) {
        artState.homeRecentProfiles = res.recentProfiles;
      }
      if (res?.progress) {
        const prevKey = artState.lastHomeClearedProfileKey;
        const nextKey = res.progress.profileId || '__demo__';
        const nextCleared = Number(res.progress.totals?.clearedNodesTotal || 0);
        if (prevKey === nextKey && artState.lastHomeClearedCount !== null && nextCleared > artState.lastHomeClearedCount) {
          artState.homePulseDelta = nextCleared - artState.lastHomeClearedCount;
          if (artState.homePulseTimer && typeof clearTimeout === 'function') {
            try { clearTimeout(artState.homePulseTimer); } catch (_) {}
          }
          if (typeof setTimeout === 'function') {
            artState.homePulseTimer = setTimeout(() => {
              artState.homePulseDelta = 0;
              const badge = $('homeCmdPulseBadge');
              badge?.remove?.();
            }, 3800);
          }
        }
        artState.lastHomeClearedProfileKey = nextKey;
        artState.lastHomeClearedCount = nextCleared;
        artState.homeProgress = res.progress;
        renderHomeOverallCockpit();
      }
    } catch (_) {
      if (!artState.homeProgress && box) {
        box.innerHTML = '<div class="notice-box" style="margin:0;">正在连接云端加载总体作战进度...</div>';
      }
    }
  }
  window.refreshHomeOverallCockpit = opts => loadHomeOverallProgress(opts);

  function getActiveHomeCockpitView() {
    const base = artState.homeProgress;
    if (!base) return null;
    if (artState.homeCockpitMode === 'normal' && base.normalSnapshot) {
      return {
        ...base,
        ...base.normalSnapshot,
        badgeLabel: '正常达标对照视图 · 各科紧贴时间线'
      };
    }
    if (artState.homeCockpitMode === 'lag' && base.simulatedLagSnapshot) {
      return {
        ...base,
        ...base.simulatedLagSnapshot,
        badgeLabel: '模拟拖拉掉分预警演示'
      };
    }
    return base;
  }

  function renderHomeOverallCockpit() {
    const warnEl = $('homeCockpitWarningBox');
    const nowBody = $('homeCmdCardNowBody');
    const targetBody = $('homeCmdCardTargetBody');
    const lightsBody = $('homeCmdCardLightsBody');
    const targetStratPill = $('homeCmdTargetStrategyPill');
    const lightsProgLine = $('homeCmdLightsProgressLine');
    if (!nowBody && !targetBody && !lightsBody) return;

    const view = getActiveHomeCockpitView();
    if (!view) return;

    const tot = view.totals || {};
    const warn = view.warningSummary || { hasWarning: false, warnings: [], chainSummary: '' };
    const subjs = Array.isArray(view.subjects) ? view.subjects : [];
    const clearedTotal = Number(tot.clearedNodesTotal || 0);
    const isDemo = Boolean(view.isBenchmarkDemo);

    // 卡片一：【我现在多少分】
    if (nowBody) {
      const baseTot = isDemo && Number(view.baselineTotal || 0) === 345 ? 325 : Number(view.baselineTotal || 325);
      const curTot = isDemo && Number(view.baselineTotal || 0) === 345 ? 325 : Number(view.currentExpectedScore || baseTot);
      nowBody.innerHTML = `
        <div class="home-dual-metrics">
          <div class="home-metric-box">
            <div class="home-metric-label">摸底总分</div>
            <div class="home-metric-val">${baseTot} <small>分</small></div>
          </div>
          <div class="home-metric-box">
            <div class="home-metric-label">当前预测</div>
            <div class="home-metric-val is-green">${curTot} <small>分</small></div>
          </div>
        </div>
      `;
    }

    if (warnEl) {
      const lagPts = Math.max(0, Math.round(Number(warn.totalScoreDropHigh || warn.totalScoreDropLow || warn.totalLagPoints || warn.lagScore || 0)));
      if (warn.hasWarning && !isDemo) {
        const lagText = lagPts > 0 ? `⚠️ 落后${lagPts}分 · 点击查看补救` : '⚠️ 进度落后 · 点击查看补救';
        warnEl.innerHTML = `<button type="button" id="homeCockpitFixLagBtn" class="home-status-pill is-warn">${escHtml(lagText)}</button>`;
      } else {
        warnEl.innerHTML = `<div class="home-status-pill is-safe">✅ 节奏正常 · 暂无掉分预警</div>`;
      }
    }

    // 卡片二：【我要考多少分】
    if (targetBody) {
      const baseTot = isDemo && Number(view.baselineTotal || 0) === 345 ? 325 : Number(view.baselineTotal || 325);
      const curTot = isDemo && Number(view.baselineTotal || 0) === 345 ? 325 : Number(view.currentExpectedScore || baseTot);
      const targTot = isDemo && Number(view.targetTotal || 0) === 500 ? 450 : Number(view.targetTotal || 450);
      const netGain = Math.max(0, targTot - curTot);
      targetBody.innerHTML = `
        <div class="home-dual-metrics">
          <div class="home-metric-box">
            <div class="home-metric-label">冲刺目标</div>
            <div class="home-metric-val is-amber">${targTot} <small>分</small></div>
          </div>
          <div class="home-metric-box">
            <div class="home-metric-label">还需提分</div>
            <div class="home-metric-val is-green">+${netGain} <small>分</small></div>
          </div>
        </div>
      `;
    }

    if (targetStratPill) {
      const modeShort = String(view.studyModeLabel || '全脱产冲刺').includes('走读') ? '走读冲刺' : '全脱产冲刺';
      const lessons = isDemo && Number(view.offlineLessonTotal || 0) === 80 ? 135 : Number(view.offlineLessonTotal || 135);
      targetStratPill.textContent = `📌 ${modeShort} · 排期 ${lessons} 节`;
    }

    // 卡片三：【稳绿灯 · 消黄灯 · 攻红灯】
    if (lightsBody) {
      const lb = view.lightBreakdown || {
        greenCount: clearedTotal,
        yellowCount: subjs.reduce((s, r) => s + Number(r.yellowCount || 0), 0),
        redCount: subjs.reduce((s, r) => s + Number(r.redCount || 0), 0)
      };
      const greenVal = isDemo ? 0 : Number(lb.greenCount || 0);
      const yellowVal = isDemo ? 0 : Number(lb.yellowCount || 0);
      const redVal = isDemo ? 0 : Number(lb.redCount || 0);
      lightsBody.innerHTML = `
        <div class="home-light-tiles">
          <button type="button" class="home-light-tile is-green" data-home-light-jump="green">
            <span class="home-light-name">🟢 绿灯</span>
            <strong class="home-light-num">${greenVal}</strong>
          </button>
          <button type="button" class="home-light-tile is-yellow" data-home-light-jump="yellow">
            <span class="home-light-name">🟡 黄灯</span>
            <strong class="home-light-num">${yellowVal}</strong>
          </button>
          <button type="button" class="home-light-tile is-red" data-home-light-jump="red">
            <span class="home-light-name">🔴 红灯</span>
            <strong class="home-light-num">${redVal}</strong>
          </button>
        </div>
      `;
    }

    if (lightsProgLine) {
      const qDone = Number(tot.questionsDoneTotal || 0);
      const qPlan = Number(tot.questionsPlannedTotal || 0);
      const rDone = Number(tot.recitDoneTotal || 0);
      const rPlan = Number(tot.recitPlannedTotal || 0);
      const qPctStr = isDemo ? '2.0%' : (qPlan ? `${((qDone / qPlan) * 100).toFixed(1)}%` : '0.0%');
      const rPctStr = isDemo ? '1.0%' : (rPlan ? `${((rDone / rPlan) * 100).toFixed(1)}%` : '0.0%');
      lightsProgLine.textContent = `刷题进度 ${qPctStr} ｜ 背诵进度 ${rPctStr}`;
    }
  }

  async function openCockpitSubjectLightTable(subjectKey) {
    await openHomePage('lights', { tab: 'light_table', subjectKey: subjectKey || '' });
  }

  async function openCockpitColorModal(lightColor) {
    await openHomePage('lights', { tab: 'light_table', lightFilter: lightColor || 'pending' });
  }

  async function openCockpitRemediation() {
    await openHomePage('diagnose', { tab: 'yesterday' });
  }

  async function handleCockpitAction(action) {
    if (!action) return;
    if (action === 'yesterday_hub') { await openHomePage('diagnose', { tab: 'yesterday' }); return; }
    if (action === 'question_diag') { await openHomePage('diagnose', { tab: 'questions' }); return; }
    if (action === 'strategy_table') { await openHomePage('target', { tab: 'strategy' }); return; }
    if (action === 'schedule_proposal') { await openHomePage('target', { tab: 'schedule' }); return; }
    if (action === 'light_table') { await openHomePage('lights', { tab: 'light_table' }); return; }
    if (action === 'today_battle') { await openHomePage('lights', { tab: 'today' }); return; }
    if (action === 'mother_bank') { await openHomePage('mother_bank'); }
  }

  // ==================== 第二闭环：昨日全任务闭环核验、死磕专区与错题本 ====================
  async function loadRecitationTab({ loadSample = false } = {}) {
    if (!artState.profile) return;
    const pid = artState.profile.profileId;
    const activeTid = artState.activeTask?.taskId || '';
    try {
      const [recitData, hubRes, wbRes] = await Promise.all([
        apiCall(`/api/v1/art-sprint/recitation/today?profileId=${encodeURIComponent(pid)}`),
        apiCall(`/api/v1/art-sprint/yesterday-hub?profileId=${encodeURIComponent(pid)}&activeTaskId=${encodeURIComponent(activeTid)}&loadSample=${loadSample ? '1' : '0'}`).catch(() => null),
        apiCall(`/api/v1/art-sprint/wrong-book?profileId=${encodeURIComponent(pid)}&subjectKey=${encodeURIComponent(artState.wbSubjFilter || 'all')}&status=${encodeURIComponent(artState.wbStatusFilter || 'all')}`).catch(() => null),
        artState.activeTask?.taskId && artState.activeTask?.taskKind === 'study'
          ? ensureTaskPacketLoaded(artState.activeTask.taskId).catch(() => null)
          : Promise.resolve(null)
      ]);
      artState.recitationData = recitData;
      if (hubRes) artState.yesterdayHub = hubRes;
      if (wbRes) artState.wrongBookData = wbRes;
      renderRecitationTab();
      renderYesterdayHub();
      renderStubbornZone();
      renderWrongBookArchive();
    } catch (err) {
      showToast(`加载昨日任务与复盘中枢失败：${err.message}`, 3200);
    }
  }

  function extractRecitationExpectedAnswer(it) {
    const raw = String(it?.content_text || '').replace(/\r\n/g, '\n');
    const cleanText = raw.split(/\n💡\s*记忆要点[:：]/)[0].trim();
    if (String(it?.subject_key || '').toLowerCase() === 'en') {
      const enMatch = cleanText.match(/^([A-Za-z][A-Za-z0-9\s,'\-./()]+?)\s*[:：]\s*[\u4e00-\u9fff]/);
      if (enMatch && enMatch[1]) return enMatch[1].trim();
    }
    return cleanText || String(it?.title || '').trim();
  }

  function resolveMathHandwritingTaskType(questionType = '') {
    return /选择|单选|多选|填空|判断/.test(String(questionType || '')) ? 'math_objective' : 'math_subjective';
  }

  function renderHandwritingResultBanner(resObj) {
    if (!resObj) return '';
    if (resObj.error) {
      return `<div class="art-hw-result is-error">⚠️ ${escHtml(resObj.error)}</div>`;
    }
    const cls = resObj.passed ? 'is-pass' : 'is-fail';
    const badge = resObj.passed ? '✅ AI手写核验通过' : '🔴 AI手写判为未过关';
    return `
      <div class="art-hw-result ${cls}">
        <div class="art-hw-result-head">
          <strong>${badge}</strong>
          ${resObj.overriddenLabel ? `<span class="badge badge-gold">${escHtml(resObj.overriddenLabel)}</span>` : ''}
          ${resObj.recognizedText ? `<span>识别为：<code>${escHtml(resObj.recognizedText)}</code></span>` : ''}
        </div>
        ${resObj.feedback ? `<div class="art-hw-result-fb">${escHtml(resObj.feedback)}</div>` : ''}
      </div>
    `;
  }

  function renderMathHandwritingPadBlock(q, sourceTaskId) {
    if (String(q?.subjectKey || '').toLowerCase() !== 'math') return '';
    const hwType = resolveMathHandwritingTaskType(q.questionType);
    const resKey = `yq:${sourceTaskId}:${q.qId}`;
    const hwRes = artState.handwritingResults?.[resKey] || null;
    if (hwType === 'math_objective') {
      return `
        <div class="art-hw-box" data-hw-container="math" data-hw-qid="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}">
          <div class="art-hw-head">
            <span class="art-hw-label">✍️ 平板手写最终答案区（客观题 · 仅手写笔防误触）</span>
            <div class="art-hw-toolbar">
              <button type="button" class="btn btn-outline btn-sm" data-hw-undo="1">↶ 撤销一笔</button>
              <button type="button" class="btn btn-outline btn-sm" data-hw-clear="1">清空重写</button>
              <button type="button" class="btn btn-primary btn-sm" data-hw-submit="math" data-hw-task-type="math_objective" data-hw-item-id="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}">✨ 提交手写核验</button>
            </div>
          </div>
          <div class="art-hw-canvas-wrap" data-hw-wrap="1" data-hw-empty="1">
            <canvas class="art-hw-canvas is-compact" data-hw-canvas="1" data-hw-role="math_objective" data-hw-qid="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}"></canvas>
            <span class="art-hw-placeholder">请用触控笔（或鼠标调试）在此写出最终答案（如 -15、1.5、A）…</span>
          </div>
          <details class="art-hw-scratch-wrap">
            <summary>📝 展开草稿演算区（本地草稿，不参与判分）</summary>
            <div class="art-hw-scratch-inner" data-hw-scratch-box="1">
              <div class="art-hw-head" style="margin-bottom:4px;">
                <span style="font-size:11.5px; color:#64748B;">草稿纸</span>
                <div class="art-hw-toolbar">
                  <button type="button" class="btn btn-outline btn-sm" data-hw-undo="scratch">↶ 撤销一笔</button>
                  <button type="button" class="btn btn-outline btn-sm" data-hw-clear="scratch">清空草稿</button>
                </div>
              </div>
              <div class="art-hw-canvas-wrap" data-hw-wrap="1" data-hw-empty="1">
                <canvas class="art-hw-canvas is-scratch" data-hw-canvas="1" data-hw-role="scratch"></canvas>
                <span class="art-hw-placeholder">草稿演算区（仅响应手写笔/鼠标，手指可滑动页面）…</span>
              </div>
            </div>
          </details>
          ${renderHandwritingResultBanner(hwRes)}
        </div>
      `;
    }
    return `
      <div class="art-hw-box" data-hw-container="math" data-hw-qid="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}">
        <div class="art-hw-head">
          <span class="art-hw-label">✍️ 平板手写答题区（解答/大题 · 自动诊断步骤错因）</span>
          <div class="art-hw-toolbar">
            <button type="button" class="btn btn-outline btn-sm" data-hw-undo="1">↶ 撤销一笔</button>
            <button type="button" class="btn btn-outline btn-sm" data-hw-clear="1">清空重写</button>
            <button type="button" class="btn btn-primary btn-sm" data-hw-submit="math" data-hw-task-type="math_subjective" data-hw-item-id="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}">✨ 提交手写核验</button>
          </div>
        </div>
        <div class="art-hw-canvas-wrap" data-hw-wrap="1" data-hw-empty="1">
          <canvas class="art-hw-canvas is-tall" data-hw-canvas="1" data-hw-role="math_subjective" data-hw-qid="${escHtml(q.qId)}" data-hw-source-task="${escHtml(sourceTaskId)}"></canvas>
          <span class="art-hw-placeholder">请用触控笔（或鼠标调试）在此写出关键推导步骤与最终答案…</span>
        </div>
        ${renderHandwritingResultBanner(hwRes)}
      </div>
    `;
  }

  function resolveCanvasStorageKey(canvasEl) {
    if (!canvasEl?.dataset) return '';
    const role = canvasEl.dataset.hwRole || '';
    if (role === 'recitation') return canvasEl.dataset.hwLogId ? `recit:${canvasEl.dataset.hwLogId}` : '';
    const qid = canvasEl.dataset.hwQid || canvasEl.closest?.('[data-hw-qid]')?.dataset?.hwQid || '';
    const tid = canvasEl.dataset.hwSourceTask || canvasEl.closest?.('[data-hw-source-task]')?.dataset?.hwSourceTask || '';
    return qid ? `${role}:${tid}:${qid}` : '';
  }

  function captureHandwritingStrokes(containerEl) {
    if (!containerEl || !window.MingshiHandwritingPad?.getController) return;
    containerEl.querySelectorAll('canvas[data-hw-canvas]').forEach(c => {
      const k = resolveCanvasStorageKey(c);
      const pad = window.MingshiHandwritingPad.getController(c);
      if (k && pad && typeof pad.getStrokes === 'function') {
        const list = pad.getStrokes();
        if (list.length) artState.handwritingStrokes[k] = list;
        else delete artState.handwritingStrokes[k];
      }
    });
  }

  function restoreAndMountHandwritingPads(containerEl) {
    if (!containerEl || !window.MingshiHandwritingPad?.mountAllIn) return;
    window.MingshiHandwritingPad.mountAllIn(containerEl);
    containerEl.querySelectorAll('canvas[data-hw-canvas]').forEach(c => {
      const k = resolveCanvasStorageKey(c);
      const saved = k ? artState.handwritingStrokes?.[k] : null;
      const pad = window.MingshiHandwritingPad.getController(c);
      if (pad && saved?.length && typeof pad.setStrokes === 'function') {
        pad.setStrokes(saved);
      }
    });
  }

  function renderYesterdayHub() {
    const hub = artState.yesterdayHub;
    const qEl = $('artYesterdayQuestionsList');
    const srcBadge = $('artYesterdaySourceBadge');
    const qBadge = $('artYesterdayQBadge');
    const bannerEl = $('artYesterdayHandoffBanner');
    if (!qEl) return;

    if (!hub) {
      qEl.innerHTML = '<div class="notice-box" style="margin:0;">正在拉取前一个学习日全部刷题任务...</div>';
      return;
    }

    const rawQs = Array.isArray(hub.yesterdayQuestions) ? hub.yesterdayQuestions : [];
    const subjF = artState.page1YesterdaySubj || 'all';
    const qs = subjF === 'all' ? rawQs : rawQs.filter(q => q.subjectKey === subjF);
    const cnt = hub.counts || { qTotal: rawQs.length, qRight: 0, qWrong: 0, qPending: rawQs.length, rPending: 0 };
    if (srcBadge) {
      srcBadge.textContent = hub.isDay1Preview
        ? 'Day 1 前一日样例预览'
        : `Day ${hub.sourceTask?.dayIndex || 1} · ${hub.sourceTask?.taskDate || ''}`;
    }
    if (qBadge) {
      qBadge.textContent = `昨日刷题 ${cnt.qTotal} 题（对 ${cnt.qRight} / 错 ${cnt.qWrong}）`;
    }
    if (bannerEl) {
      const hInfo = hub.handoffInfo || {};
      const committedTag = hInfo.committedAt ? `（✅ 已提交衔接 · 优先锁定 ${Number(hInfo.wrongCount || 0)} 题对应卡点）` : '';
      bannerEl.textContent = `${hInfo.label || '核验后点击【提交核验并衔接今日环节】立即更新今日课表/突破包。'}${committedTag}`;
    }

    const sourceTaskId = hub.sourceTask?.taskId || '';
    captureHandwritingStrokes(qEl);
    qEl.innerHTML = qs.length
      ? qs.map((q, idx) => {
        const rowCls = q.verifyStatus === 'wrong' ? ' is-wrong' : (q.verifyStatus === 'right' ? ' is-right' : '');
        const wbBadge = q.inWrongBook
          ? `<span class="art-lock-badge">${q.stubbornStatus === 'cleared' ? '🟢 曾错已通关' : `🔴 死磕中 · 连对${q.passStreak || 0}/2`}</span>`
          : '';
        return `
          <div class="art-yq-row${rowCls}" data-yq-card="${escHtml(q.qId)}" data-yq-source-task="${escHtml(sourceTaskId)}">
            <div class="art-yq-top">
              <div style="flex:1; min-width:210px;">
                <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                  <span class="badge badge-navy">第 ${idx + 1} 题</span>
                  <span class="badge badge-gold">${escHtml(q.subjectLabel || SUBJECT_LABELS[q.subjectKey] || q.subjectKey)}</span>
                  <span class="badge badge-navy">${escHtml(q.questionType || '精选')}</span>
                  <strong style="font-size:13px; color:var(--primary);">${escHtml(q.manualNodeTitle || '核心考点')}</strong>
                  ${wbBadge}
                </div>
                <div style="font-size:12.5px; color:#334155; line-height:1.55;">${escHtml(sanitizeBrokenLatexTextClient(q.stem || '', { mode: 'display' }))}</div>
              </div>
              <div style="display:flex; gap:6px; flex-shrink:0; align-items:center;">
                <button type="button" class="art-yq-btn is-right${q.verifyStatus === 'right' ? ' active' : ''}" data-art-yq-verify="${escHtml(q.qId)}" data-art-yq-status="right">✓ 做对</button>
                <button type="button" class="art-yq-btn is-wrong${q.verifyStatus === 'wrong' ? ' active' : ''}" data-art-yq-verify="${escHtml(q.qId)}" data-art-yq-status="wrong">✗ 做错</button>
              </div>
            </div>
            ${renderMathHandwritingPadBlock(q, sourceTaskId)}
          </div>
        `;
      }).join('')
      : '<div class="notice-box" style="margin:0;">暂无昨日刷题任务，可点击右上角【🧪 载入前一日样例】体验全流程闭环核验。</div>';

    renderMath(qEl);
    restoreAndMountHandwritingPads(qEl);
  }

  async function verifyYesterdayQuestion(qId, status) {
    if (!artState.profile || !artState.yesterdayHub?.sourceTask?.taskId || !qId) return;
    const pid = artState.profile.profileId;
    try {
      const res = await apiCall('/api/v1/art-sprint/yesterday-hub/verify-question', {
        method: 'POST',
        body: {
          profileId: pid,
          sourceTaskId: artState.yesterdayHub.sourceTask.taskId,
          qId,
          status,
          todayTaskId: artState.activeTask?.taskId || artState.yesterdayHub.activeTask?.taskId || ''
        }
      });
      if (res.hub) artState.yesterdayHub = res.hub;
      if (res.wrongBook) artState.wrongBookData = res.wrongBook;
      if (res.lightSummary) {
        syncLightStateFromPayload(res, { refreshExpanded: true });
        renderKpiStrip();
        renderCatalogProgressCard();
      }
      if (res.handoff?.todayTask) {
        if (artState.activeTask?.taskId === res.handoff.todayTask.taskId) {
          artState.activeTask = res.handoff.todayTask;
          if (res.handoff.lessonNodeTags) artState.lessonNodeTags = res.handoff.lessonNodeTags;
          renderActiveTaskPane();
        }
      }
      renderYesterdayHub();
      renderStubbornZone();
      renderWrongBookArchive();
      loadHomeOverallProgress({ profileId: pid }).catch(() => null);
      showToast(status === 'wrong'
        ? '🔴 已标记做错！自动入错题本、配发同型变式并锁定该考点红灯！'
        : '✅ 已核验该题做对！', 2800);
    } catch (err) {
      showToast(`逐题核验失败：${err.message}`, 3200);
    }
  }

  async function commitYesterdayHandoff() {
    if (!artState.profile || !artState.yesterdayHub?.sourceTask?.taskId) {
      showToast('请先拉取昨日全部任务');
      return;
    }
    const btn = $('artCommitVerifyHandoffBtn');
    if (btn) btn.disabled = true;
    try {
      const res = await apiCall('/api/v1/art-sprint/yesterday-hub/commit-handoff', {
        method: 'POST',
        body: {
          profileId: artState.profile.profileId,
          sourceTaskId: artState.yesterdayHub.sourceTask.taskId,
          todayTaskId: artState.activeTask?.taskId || artState.yesterdayHub.activeTask?.taskId || ''
        }
      });
      if (res.lightSummary) {
        syncLightStateFromPayload(res, { refreshExpanded: true });
        renderKpiStrip();
        renderCatalogProgressCard();
      }
      if (res.todayTask) {
        artState.activeTask = res.todayTask;
        const idx = artState.tasks.findIndex(x => x.taskId === res.todayTask.taskId);
        if (idx >= 0) artState.tasks[idx] = res.todayTask;
        if (res.lessonNodeTags) artState.lessonNodeTags = res.lessonNodeTags;
        renderCalendarList();
        renderActiveTaskPane();
      }
      await loadRecitationTab();
      const modeMsg = res.handoff?.mode === 'offline_lecture'
        ? '今日有面授正课，已将昨日错题考点置顶标为【优先讲评昨日错题】！'
        : '今日为自主学习日，已在日历与作息表置顶生成【🔴 昨日错题重做 + 同型变式突破专项包】！';
      showToast(`🚀 核验提交完成！${modeMsg}`, 4000);
    } catch (err) {
      showToast(`提交衔接失败：${err.message}`, 3200);
    } finally {
      if (btn) btn.disabled = false;
    }
  }

  function renderStubbornZone() {
    const zoneEl = $('artStubbornZoneList');
    const badgeEl = $('artStubbornCountBadge');
    const wb = artState.wrongBookData;
    if (!zoneEl) return;
    const items = Array.isArray(wb?.stubbornItems) ? wb.stubbornItems : [];
    const redRecits = Array.isArray(wb?.redRecitations) ? wb.redRecitations : [];
    if (badgeEl) badgeEl.textContent = `死磕锁定 ${items.length + redRecits.length} 项`;

    if (!items.length && !redRecits.length) {
      zoneEl.innerHTML = '<div class="notice-box" style="margin:0;">🟢 当前没有死磕红灯锁定项！所有错题与背诵均已连续 2 轮过关并解锁。</div>';
      return;
    }

    const qCards = items.map(it => {
      const origQ = it.origQuestion || {};
      const variants = Array.isArray(it.variantQuestions) ? it.variantQuestions : [];
      const needRound2 = Number(it.passStreak || 0) >= 1;
      return `
        <div class="art-stubborn-card" data-stubborn-card="${escHtml(it.wrongId)}">
          <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:6px;">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="badge badge-gold">${escHtml(it.subjectLabel || it.subjectKey)}</span>
              <strong style="color:#991B1B; font-size:14px;">${escHtml(it.nodeTitle || '核心考点')}</strong>
              <span class="art-lock-badge">🔒 消灯总表红灯锁定</span>
            </div>
            <span class="badge badge-navy">累计错 ${Number(it.wrongCount || 1)} 次 · 连对 ${Number(it.passStreak || 0)}/2 轮</span>
          </div>

          <div class="art-trajectory-bar">
            <strong>演进轨迹：</strong>${escHtml(it.trajectoryText || '')}
            ${it.nextRetestDate ? `<span style="margin-left:8px; color:#B45309; font-weight:700;">（待复测日：${escHtml(it.nextRetestDate)}）</span>` : ''}
          </div>

          <div style="font-size:13px; color:#1E293B; margin:6px 0;">
            <strong>【原错题】</strong>${escHtml(sanitizeBrokenLatexTextClient(origQ.stem || '', { mode: 'display' }))}
            ${(origQ.answer || origQ.analysis) ? `
              <details style="margin-top:4px; font-size:12px; color:#475569;">
                <summary style="cursor:pointer; color:#0F766E; font-weight:700;">查看原题参考答案与解析</summary>
                <div style="padding:6px 8px; background:#F8FAFC; border-radius:6px; margin-top:4px;">
                  <div><strong>答案：</strong>${escHtml(sanitizeBrokenLatexTextClient(origQ.answer || '', { mode: 'display' }))}</div>
                  ${origQ.analysis ? `<div style="margin-top:3px;"><strong>解析：</strong>${escHtml(sanitizeBrokenLatexTextClient(origQ.analysis, { mode: 'display' }))}</div>` : ''}
                </div>
              </details>
            ` : ''}
          </div>

          ${variants.length ? `
            <div style="background:#FFFBEB; border:1px solid #FDE68A; border-radius:8px; padding:8px 10px; margin:6px 0;">
              <strong style="font-size:12.5px; color:#92400E;">⚡ 同型变式过关训练（必须全对才算第1轮过关）：</strong>
              ${variants.map((vq, vi) => `
                <div style="font-size:12.5px; color:#334155; margin-top:5px;">
                  <span>变式 ${vi + 1}：</span>${escHtml(sanitizeBrokenLatexTextClient(vq.stem || '', { mode: 'display' }))}
                  ${(vq.answer || vq.analysis) ? `
                    <details style="margin-top:2px; font-size:11.5px; color:#475569;">
                      <summary style="cursor:pointer; color:#B45309;">查看变式答案</summary>
                      <div style="padding:4px 6px; background:#FFFFFF; border-radius:4px;">答案：${escHtml(sanitizeBrokenLatexTextClient(vq.answer || '', { mode: 'display' }))} ${vq.analysis ? '｜' + escHtml(sanitizeBrokenLatexTextClient(vq.analysis, { mode: 'display' })) : ''}</div>
                    </details>
                  ` : ''}
                </div>
              `).join('')}
            </div>
          ` : ''}

          <div style="display:flex; gap:12px; align-items:center; flex-wrap:wrap; margin-top:8px; padding-top:8px; border-top:1px dashed #FECACA;">
            <label style="font-size:12.5px; display:flex; align-items:center; gap:4px; cursor:pointer;">
              <input type="checkbox" data-art-st-orig /> 原题重做过关
            </label>
            <label style="font-size:12.5px; display:flex; align-items:center; gap:4px; cursor:pointer;">
              <input type="checkbox" data-art-st-var /> 同型变式过关
            </label>
            ${needRound2 ? `
              <label style="font-size:12.5px; color:#B91C1C; font-weight:700; display:flex; align-items:center; gap:4px; cursor:pointer;">
                <input type="checkbox" data-art-st-retest /> 确认已完成第2轮次日复测通关（移出并解锁🟢绿灯）
              </label>
            ` : ''}
            <button type="button" class="btn btn-primary btn-sm" data-art-stubborn-submit="${escHtml(it.wrongId)}">
              ${needRound2 ? '🔓 提交第2轮复测并解锁绿灯' : '✅ 提交第1轮死磕过关'}
            </button>
          </div>
        </div>
      `;
    }).join('');

    const recCards = redRecits.map(r => `
      <div class="art-stubborn-card">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <div>
            <span class="badge badge-gold">${escHtml(SUBJECT_LABELS[r.subject_key] || r.subject_key)}</span>
            <strong style="color:#991B1B; margin-left:4px;">${escHtml(r.title || '')}</strong>
            <span class="art-lock-badge">🔴 背诵未过关红灯锁定</span>
          </div>
          <button type="button" class="btn btn-sm" style="background:var(--green); color:#fff;" data-art-verify-log="${escHtml(r.log_id)}" data-art-verify-status="passed">✓ 本次背熟过关（解锁）</button>
        </div>
        <div style="font-size:12.5px; color:#334155; margin-top:6px;">${escHtml(sanitizeBrokenLatexTextClient(r.content_text || '', { mode: 'display' }))}</div>
      </div>
    `).join('');

    zoneEl.innerHTML = qCards + recCards;
    renderMath(zoneEl);
  }

  async function submitStubbornAttempt(wrongId, cardEl) {
    if (!artState.profile || !wrongId || !cardEl) return;
    const origPassed = Boolean(cardEl.querySelector('[data-art-st-orig]')?.checked);
    const variantPassed = Boolean(cardEl.querySelector('[data-art-st-var]')?.checked);
    const isNextDayRetest = Boolean(cardEl.querySelector('[data-art-st-retest]')?.checked);
    try {
      const res = await apiCall('/api/v1/art-sprint/wrong-book/attempt', {
        method: 'POST',
        body: {
          profileId: artState.profile.profileId,
          wrongId,
          origPassed,
          variantPassed,
          isNextDayRetest
        }
      });
      if (res.wrongBook) artState.wrongBookData = res.wrongBook;
      if (res.lightSummary) {
        syncLightStateFromPayload(res, { refreshExpanded: true });
        renderKpiStrip();
        renderCatalogProgressCard();
      }
      renderStubbornZone();
      renderWrongBookArchive();
      loadHomeOverallProgress({ profileId: artState.profile.profileId }).catch(() => null);
      if (res.roundCompleted === 'round2_cleared') {
        showToast('🎉 连续 2 轮过关！已移出特别死磕专区并自动解锁🟢绿灯！', 3800);
      } else if (res.roundCompleted === 'round1') {
        showToast('✅ 第 1 轮过关！已写入轨迹，待第 2 轮次日复测通过后正式解锁绿灯。', 3600);
      } else {
        showToast('⚠️ 原题与同型变式需全对才算本轮过关，已保留红灯锁定。', 3200);
      }
    } catch (err) {
      showToast(`提交死磕核验失败：${err.message}`, 3600);
    }
  }

  function renderWrongBookArchive() {
    const subjTabsEl = $('artWrongBookSubjTabs');
    const statusTabsEl = $('artWrongBookStatusTabs');
    const listEl = $('artWrongBookArchiveList');
    if (!listEl) return;

    const wb = artState.wrongBookData || { items: [], stats: { total: 0, stubbornCount: 0, clearedCount: 0, bySubject: {} } };
    const st = wb.stats || {};
    const curSubj = artState.wbSubjFilter || 'all';
    const curStat = artState.wbStatusFilter || 'all';

    if (subjTabsEl) {
      const subjKeys = ['all', 'cn', 'math', 'en', 'politics', 'hist', 'geo'];
      subjTabsEl.innerHTML = subjKeys.map(sk => {
        const lbl = sk === 'all' ? `全部学科 (${st.total || 0})` : `${SUBJECT_LABELS[sk] || sk} (${st.bySubject?.[sk] || 0})`;
        return `<button type="button" class="btn btn-sm ${curSubj === sk ? 'btn-primary' : 'btn-outline'}" data-art-wb-subj="${sk}">${escHtml(lbl)}</button>`;
      }).join('');
    }
    if (statusTabsEl) {
      const statDefs = [
        { key: 'all', label: `全部状态 (${st.total || 0})` },
        { key: 'stubborn', label: `🔴 死磕锁定中 (${st.stubbornCount || 0})` },
        { key: 'cleared', label: `🟢 已连续2轮通关 (${st.clearedCount || 0})` }
      ];
      statusTabsEl.innerHTML = statDefs.map(d =>
        `<button type="button" class="btn btn-sm ${curStat === d.key ? 'btn-primary' : 'btn-outline'}" data-art-wb-status="${d.key}">${escHtml(d.label)}</button>`
      ).join('');
    }

    const items = (wb.items || []).filter(it => {
      if (curSubj !== 'all' && it.subjectKey !== curSubj) return false;
      if (curStat !== 'all' && it.status !== curStat) return false;
      return true;
    });

    listEl.innerHTML = items.length
      ? items.map(it => {
        const origQ = it.origQuestion || {};
        return `
          <div class="art-stubborn-card" style="border-color:${it.status === 'cleared' ? '#86EFAC' : '#FCA5A5'};" data-wb-card="${escHtml(it.wrongId)}">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:4px;">
              <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
                <span class="badge badge-navy">${escHtml(it.subjectLabel || it.subjectKey)}</span>
                <strong style="font-size:13.5px; color:var(--primary);">${escHtml(it.nodeTitle || '核心考点')}</strong>
                <span class="badge ${it.status === 'cleared' ? 'badge-green' : 'badge-gold'}">${it.status === 'cleared' ? '🟢 已连续2轮通关' : it.status === 'exam_review' ? '真题错题待复盘' : '🔴 死磕锁定中'}</span>
              </div>
              <span style="font-size:12px; color:#64748B;">首错 ${escHtml(it.firstWrongDate || '--')} · 累计错 ${Number(it.wrongCount || 1)} 次 · 连对 ${Number(it.passStreak || 0)}/2 轮</span>
            </div>
            <div class="art-trajectory-bar"><strong>作答演进轨迹：</strong>${escHtml(it.trajectoryText || '')}</div>
            <div style="font-size:12.5px; color:#334155; margin:4px 0 6px;">${escHtml(sanitizeBrokenLatexTextClient(origQ.stem || '', { mode: 'display' }))}</div>
            <div style="display:flex; gap:8px; align-items:flex-start; flex-wrap:wrap;">
              <textarea data-art-wb-note-input="${escHtml(it.wrongId)}" rows="2" placeholder="填写老师讲评微笔记 / 二轮三轮提醒要点..." style="flex:1; min-width:220px; font-size:12px; padding:6px 8px; border:1px solid #CBD5E1; border-radius:8px;">${escHtml(it.teacherNote || '')}</textarea>
              <button type="button" class="btn btn-outline btn-sm" data-art-wb-save-note="${escHtml(it.wrongId)}">💾 保存微笔记</button>
            </div>
          </div>
        `;
      }).join('')
      : '<div class="notice-box" style="margin:0;">当前筛选条件下暂无错题档案记录。</div>';

    renderMath(listEl);
  }

  async function saveWrongBookNote(wrongId, cardEl) {
    if (!artState.profile || !wrongId || !cardEl) return;
    const txt = cardEl.querySelector(`[data-art-wb-note-input="${wrongId}"]`)?.value || '';
    try {
      await apiCall('/api/v1/art-sprint/wrong-book/note', {
        method: 'POST',
        body: { profileId: artState.profile.profileId, wrongId, teacherNote: txt }
      });
      if (artState.wrongBookData?.items) {
        const hit = artState.wrongBookData.items.find(x => x.wrongId === wrongId);
        if (hit) hit.teacherNote = txt;
      }
      showToast('💾 老师讲评微笔记已保存至云端错题档案！', 2600);
    } catch (err) {
      showToast(`保存微笔记失败：${err.message}`, 3200);
    }
  }

  function formatTrackBadge(track) {
    if (track === 'rollover_red') return '<span class="badge" style="background:#fee2e2;color:#b91c1c;">🚨 红灯滚入重背</span>';
    if (track === 'error_derived') return '<span class="badge badge-gold">📌 错题衍生轨</span>';
    if (track === 'user_highlight') return '<span class="badge badge-green">✍️ 划词入明日</span>';
    return '<span class="badge badge-navy">📖 常规积累轨</span>';
  }

  function renderRecitationTab() {
    const d = artState.recitationData;
    const hub = artState.yesterdayHub;
    if (!d && !hub) return;

    const rawPend = (d?.pendingVerifications && d.pendingVerifications.length)
      ? d.pendingVerifications
      : (hub?.yesterdayRecitations || []);
    const mergedPendMap = new Map();
    for (const it of rawPend) {
      if (it?.log_id) mergedPendMap.set(it.log_id, it);
    }
    for (const [logId, verifiedRow] of Object.entries(artState.sessionVerifiedRecitItems || {})) {
      if (verifiedRow?.log_id) {
        mergedPendMap.set(logId, verifiedRow);
      }
    }
    const pend = [...mergedPendMap.values()];
    const pendingRemainingCount = pend.filter(it => !it.verify_status || it.verify_status === 'pending').length;
    const todayQ = d?.todayQueue || [];
    const tmrQ = d?.tomorrowQueue || [];

    const pktRecit = (artState.packetDraft?.task?.taskId === artState.activeTask?.taskId)
      ? (artState.packetDraft?.recitationItems || [])
      : [];
    const seenMerged = new Set(pktRecit.map(it => String(it.contentText || '').trim()));
    const combinedToday = [...pktRecit];
    for (const r of todayQ) {
      const txt = String(r.content_text || '').trim();
      if (!txt || seenMerged.has(txt)) continue;
      seenMerged.add(txt);
      combinedToday.push({
        id: r.log_id || r.item_id,
        subjectKey: r.subject_key,
        sectionKey: r.subject_key,
        subjectLabel: SUBJECT_LABELS[r.subject_key] || r.subject_key,
        category: r.track_type === 'rollover_red' ? '红灯重背' : '双轨积累',
        title: r.title,
        contentText: txt,
        trackType: r.track_type || 'regular',
        groupTitle: '红灯重背 & 划词专属复盘（归入对应学科巩固）'
      });
    }

    if ($('artRecitPendingBadge')) $('artRecitPendingBadge').textContent = `待逐条核验 ${pendingRemainingCount} 条`;
    if ($('artRecitTodayBadge')) $('artRecitTodayBadge').textContent = `五科系统必背共 ${combinedToday.length} 项`;
    if ($('artRecitTomorrowBadge')) $('artRecitTomorrowBadge').textContent = `明日待背 ${tmrQ.length} 条`;

    document.querySelectorAll('[data-art-tab-recit-mode]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.artTabRecitMode === (artState.tabRecitMode || 'full'));
    });

    const pendEl = $('artRecitPendingList');
    if (pendEl) {
      captureHandwritingStrokes(pendEl);
      pendEl.innerHTML = pend.length
        ? pend.map(it => {
          const vStatus = it.verify_status || 'pending';
          const isPassed = vStatus === 'passed';
          const isFailed = vStatus === 'failed';
          const cardCls = isPassed ? ' is-passed' : ((isFailed || it.is_red_light) ? ' is-red' : '');
          const hwRes = artState.handwritingResults?.[`recit:${it.log_id}`] || null;
          return `
            <div class="art-recit-item${cardCls}" data-recit-card="${escHtml(it.log_id)}">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:10px; flex-wrap:wrap;">
                <div style="flex:1; min-width:240px;">
                  <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
                    <span class="badge badge-navy">${escHtml(SUBJECT_LABELS[it.subject_key] || it.subject_key)}</span>
                    ${formatTrackBadge(it.track_type)}
                    <strong style="color:var(--primary); font-size:14px;">${escHtml(it.title)}</strong>
                    ${isPassed ? '<span class="badge badge-green">🟢 已过关</span>' : (isFailed ? '<span class="art-lock-badge">🔴 未过关 · 已入红灯队列</span>' : '')}
                  </div>
                  <div style="font-size:13px; color:#334155; white-space:pre-wrap; line-height:1.6;">${escHtml(sanitizeBrokenLatexTextClient(it.content_text, { mode: 'display' }))}</div>
                </div>
                <div style="display:flex; gap:8px; flex-shrink:0; flex-wrap:wrap;">
                  <button type="button" class="btn btn-sm art-recit-verify-btn is-pass${isPassed ? ' active' : (isFailed ? ' is-dimmed' : '')}" data-art-verify-log="${escHtml(it.log_id)}" data-art-verify-status="passed">✓ 已过关</button>
                  <button type="button" class="btn btn-sm art-recit-verify-btn is-fail${isFailed ? ' active' : (isPassed ? ' is-dimmed' : '')}" data-art-verify-log="${escHtml(it.log_id)}" data-art-verify-status="failed">✕ 未过关（亮红灯）</button>
                </div>
              </div>
              <div class="art-hw-box is-recit" data-hw-container="recitation" data-hw-log-id="${escHtml(it.log_id)}">
                <div class="art-hw-head">
                  <span class="art-hw-label">✍️ 平板手写默写区（仅响应手写笔 · 手指可正常翻页）</span>
                  <div class="art-hw-toolbar">
                    <button type="button" class="btn btn-outline btn-sm" data-hw-undo="1">↶ 撤销一笔</button>
                    <button type="button" class="btn btn-outline btn-sm" data-hw-clear="1">清空重写</button>
                    <button type="button" class="btn btn-primary btn-sm" data-hw-submit="recitation" data-hw-task-type="recitation" data-hw-item-id="${escHtml(it.log_id)}">✨ 提交手写核验</button>
                  </div>
                </div>
                <div class="art-hw-canvas-wrap" data-hw-wrap="1" data-hw-empty="1">
                  <canvas class="art-hw-canvas is-recit" data-hw-canvas="1" data-hw-role="recitation" data-hw-log-id="${escHtml(it.log_id)}"></canvas>
                  <span class="art-hw-placeholder">请用触控笔（或鼠标调试）在此手写默写核心词句…</span>
                </div>
                ${renderHandwritingResultBanner(hwRes)}
              </div>
            </div>
          `;
        }).join('')
        : '<div class="notice-box" style="margin:0;">🎉 昨日及到期背诵条目已全部逐项核验清零！</div>';
      renderMath(pendEl);
      restoreAndMountHandwritingPads(pendEl);
    }

    const todayEl = $('artRecitTodayList');
    if (todayEl) {
      const pairs = combinedToday.map((item, idx) => ({ item, globalIdx: idx }));
      todayEl.innerHTML = pairs.length
        ? renderFiveSubjectRecitationHtml(pairs, { mode: artState.tabRecitMode || 'full', editable: false, printMode: false })
        : '<div class="notice-box" style="margin:0;">今日五科必背队列为空。</div>';
      renderMath(todayEl);
    }

    const tmrEl = $('artRecitTomorrowList');
    if (tmrEl) {
      tmrEl.innerHTML = tmrQ.length
        ? tmrQ.map(it => `
          <div class="art-recit-item">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap; margin-bottom:4px;">
              <span class="badge badge-navy">${escHtml(SUBJECT_LABELS[it.subject_key] || it.subject_key)}</span>
              ${formatTrackBadge(it.track_type)}
              <strong style="font-size:13.5px;">${escHtml(it.title)}</strong>
            </div>
            <div style="font-size:13px; color:#334155;">${escHtml(sanitizeBrokenLatexTextClient(it.content_text, { mode: 'display' }))}</div>
          </div>
        `).join('')
        : '<div class="notice-box" style="margin:0;">明日待背暂无自定义划词条目（在任意题目解析中划选文字点击【加入明日背诵】即可自动追加到这里）。</div>';
      renderMath(tmrEl);
    }
  }

  async function submitHandwritingVerification(submitBtn) {
    if (!submitBtn || !artState.profile) return;
    const taskType = String(submitBtn.dataset.hwTaskType || '').trim();
    const itemId = String(submitBtn.dataset.hwItemId || '').trim();
    const sourceTaskId = String(submitBtn.dataset.hwSourceTask || '').trim();
    const boxEl = submitBtn.closest('[data-hw-container]');
    const canvasEl = boxEl?.querySelector(`canvas[data-hw-canvas][data-hw-role="${taskType}"]`)
      || boxEl?.querySelector('canvas[data-hw-canvas]:not([data-hw-role="scratch"])');
    const pad = window.MingshiHandwritingPad?.getController(canvasEl);
    if (!pad || pad.isEmpty()) {
      showToast('✍️ 请先用触控笔或鼠标在手写区书写答案后再提交核验。', 2800);
      return;
    }

    const pid = artState.profile.profileId;
    const resKey = taskType === 'recitation' ? `recit:${itemId}` : `yq:${sourceTaskId}:${itemId}`;
    let expectedAnswer = '';
    if (taskType === 'recitation') {
      const pendList = [
        ...(artState.recitationData?.pendingVerifications || []),
        ...(artState.yesterdayHub?.yesterdayRecitations || []),
        ...Object.values(artState.sessionVerifiedRecitItems || {})
      ];
      const recRow = pendList.find(x => x?.log_id === itemId);
      expectedAnswer = extractRecitationExpectedAnswer(recRow);
    } else {
      const qObj = (artState.yesterdayHub?.yesterdayQuestions || []).find(x => x?.qId === itemId);
      expectedAnswer = String(qObj?.answer || '').trim() || String(qObj?.manualNodeTitle || qObj?.stem || '').slice(0, 60);
    }
    if (!expectedAnswer) {
      showToast('未获取到标准答案，请刷新昨日任务或使用右侧人工核验按钮。', 3000);
      return;
    }

    const imageBase64 = taskType === 'math_subjective'
      ? pad.toDataURL({ mimeType: 'image/jpeg', quality: 0.86, maxWidth: 1100 })
      : pad.toDataURL({ mimeType: 'image/png', maxWidth: 1000 });

    const origText = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = '⏳ 识别判分中...';

    try {
      const payload = {
        taskType,
        itemId,
        profileId: pid,
        expectedAnswer,
        imageBase64
      };
      if (taskType !== 'recitation' && sourceTaskId) {
        payload.sourceTaskId = sourceTaskId;
      }
      const res = await apiCall('/api/verify-handwriting', {
        method: 'POST',
        body: payload
      });

      artState.handwritingResults[resKey] = {
        passed: Boolean(res?.passed),
        recognizedText: String(res?.recognizedText || '').trim(),
        feedback: String(res?.feedback || '').trim(),
        imageUrl: res?.imageUrl || null
      };

      if (taskType === 'recitation') {
        const pendList = [
          ...(artState.recitationData?.pendingVerifications || []),
          ...(artState.yesterdayHub?.yesterdayRecitations || [])
        ];
        const baseItem = pendList.find(x => x?.log_id === itemId) || artState.sessionVerifiedRecitItems[itemId];
        if (baseItem) {
          artState.sessionVerifiedRecitItems[itemId] = {
            ...baseItem,
            verify_status: res.passed ? 'passed' : 'failed',
            is_red_light: res.passed ? 0 : 1
          };
        }
        await loadRecitationTab();
        loadHomeOverallProgress({ profileId: pid }).catch(() => null);
        showToast(res.passed
          ? `✅ 手写默写核验通过（识别为：${res.recognizedText || ''}）`
          : `🔴 手写默写未过关（识别为：${res.recognizedText || ''}），已亮红灯；若连笔误判可右侧手动修正`, 3600);
      } else {
        await loadRecitationTab();
        loadHomeOverallProgress({ profileId: pid }).catch(() => null);
        showToast(res.passed
          ? `✅ 手写核验做对！（识别为：${res.recognizedText || ''}）`
          : `🔴 手写核验判为做错，已同步错题本与红灯；若误判可右侧手动覆盖`, 3600);
      }
    } catch (err) {
      artState.handwritingResults[resKey] = { error: err?.message || '手写核验请求失败' };
      if (taskType === 'recitation') renderRecitationTab();
      else renderYesterdayHub();
      showToast(`手写核验提示：${err.message}`, 3500);
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = origText;
    }
  }

  async function verifySingleRecitation(logId, status) {
    try {
      const hasSessionVerified = Boolean(artState.sessionVerifiedRecitItems?.[logId]);
      const res = await apiCall('/api/v1/art-sprint/recitation/verify-item', {
        method: 'POST',
        body: { logId, status, allowOverride: hasSessionVerified }
      });
      if (res.updated && (hasSessionVerified || artState.handwritingResults?.[`recit:${logId}`])) {
        artState.sessionVerifiedRecitItems[logId] = res.updated;
      }
      if (artState.handwritingResults?.[`recit:${logId}`]) {
        artState.handwritingResults[`recit:${logId}`].overriddenLabel = status === 'passed'
          ? '人工已覆盖：✓ 已过关'
          : '人工已覆盖：✕ 未过关';
      }
      if (res.catalogProgress || res.lightSummary) {
        syncLightStateFromPayload(res, { refreshExpanded: true });
        renderKpiStrip();
        renderCatalogProgressCard();
      }
      await loadRecitationTab();
      loadHomeOverallProgress({ profileId: artState.profile?.profileId || '' }).catch(() => null);
      showToast(res.status === 'failed'
        ? '🚨 已标红灯未过关，该卡片已滚入今日补充背诵队列与死磕专区！'
        : '✅ 该背诵项已确认过关！', 3000);
    } catch (err) {
      showToast(`核验失败：${err.message}`, 3200);
    }
  }

  // ==================== 三步闭环：老师面授备课 & 二次靶向消灯 ====================
  async function loadTeacherPrepTab() {
    if (!artState.profile) return;
    try {
      const data = await apiCall(`/api/v1/art-sprint/teacher-prep?profileId=${encodeURIComponent(artState.profile.profileId)}`);
      artState.prepData = data;
      renderTeacherPrepTab();
    } catch (err) {
      showToast(`加载备课视图失败：${err.message}`, 3200);
    }
  }

  function renderTeacherPrepTab() {
    const container = $('artTeacherPrepContainer');
    const data = artState.prepData;
    if (!container || !data) return;

    const items = data.items || [];
    const redRecits = data.redRecitations || [];

    if (!items.length && !redRecits.length) {
      container.innerHTML = '<div class="notice-box" style="margin:0;">当前暂无待面授卡点错题或红灯背诵项（在线下批改录入中勾选任意错题或触发红灯后，系统会自动汇总到老师面授备课台）。</div>';
      return;
    }

    const tasksHtml = items.map(({ task, missedQuestions, reclearQuestions, viewedStudyQIds }) => {
      const isCleared = task.reclearPassed || task.teacherPrepStatus === 'reclear_passed';
      const isLectured = task.teacherPrepStatus === 'lectured';
      const viewedSet = new Set([
        ...(Array.isArray(viewedStudyQIds) ? viewedStudyQIds : []),
        ...(task.taskId === artState.activeTask?.taskId ? [...artState.viewedStudySet] : [])
      ]);
      let badgeHtml = '<span class="badge" style="background:#fee2e2;color:#b91c1c;">待老师 1对1 破坎讲解</span>';
      if (isCleared) badgeHtml = '<span class="badge badge-green">🟢 已完成讲后二次靶向消灯</span>';
      else if (isLectured) badgeHtml = '<span class="badge badge-gold">已讲解 · 待二次巩固过关</span>';

      const wrongMap = artState.reclearWrongMap.get(task.taskId) || new Set(task.reclearWrongQIds || []);
      const missedHtml = (missedQuestions || []).map((q, idx) => `
        <div style="border-left:3px solid var(--red); padding:6px 10px; background:#FFF8F8; border-radius:6px; margin-bottom:6px; font-size:13px;" data-art-subject="${escHtml(q.subjectKey || '')}" data-art-qid="${escHtml(q.qId || '')}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
            <div>
              <strong>错题 ${idx + 1} [${escHtml(q.subjectLabel)} · ${escHtml(q.manualNodeTitle || q.difficulty)}]</strong>
              ${viewedSet.has(q.qId) ? '<span class="art-viewed-badge" style="margin-left:6px;">👁️ 学生已查解析</span>' : ''}
            </div>
            <button type="button" class="btn btn-outline btn-sm art-deep-study-btn" data-art-deep-qid="${escHtml(q.qId)}" data-art-deep-taskid="${escHtml(task.taskId)}">📖 查看原题深度解析</button>
          </div>
          <div style="margin-top:3px; color:#1F2937;">${escHtml(q.stem || '')}</div>
          <div style="margin-top:3px; font-size:12px; color:var(--accent);"><strong>参考答案：</strong>${escHtml(q.answer || '')}</div>
        </div>
      `).join('');

      const reclearHtml = (reclearQuestions || []).length ? `
        <div style="margin-top:10px; padding:10px 12px; background:#F8FAFC; border:1px solid #CBD5E1; border-radius:8px;">
          <strong style="color:var(--primary); font-size:13.5px;">🎯 第三步【讲后二次靶向巩固题】（同考点变式，必须全部做对才算消灯）：</strong>
          ${(reclearQuestions || []).map((rq, idx) => `
            <div style="margin-top:8px; padding:8px 10px; background:#fff; border:1px solid #DCE5EE; border-radius:6px; font-size:13px;" data-art-subject="${escHtml(rq.subjectKey || '')}" data-art-qid="${escHtml(rq.qId || '')}">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:6px;">
                <div>
                  <strong>变式巩固 ${idx + 1} [${escHtml(rq.subjectLabel)} · ${escHtml(rq.manualNodeTitle || rq.difficulty)}]</strong>
                  ${viewedSet.has(rq.qId) ? '<span class="art-viewed-badge" style="margin-left:6px;">👁️ 学生已查解析</span>' : ''}
                </div>
                <button type="button" class="btn btn-outline btn-sm art-deep-study-btn" data-art-deep-qid="${escHtml(rq.qId)}" data-art-deep-taskid="${escHtml(task.taskId)}">📖 不会做？先学深度解析</button>
              </div>
              <div style="margin-top:4px;">${escHtml(rq.stem || '')}</div>
              ${rq.diagramSvg ? `<div class="art-print-svg-box">${rq.diagramSvg}</div>` : ''}
              <div style="margin-top:4px; font-size:12px; color:var(--accent);"><strong>答案：</strong>${escHtml(rq.answer || '')}</div>
              ${!isCleared ? `
                <div style="margin-top:6px;">
                  <button type="button" class="art-grade-chip${wrongMap.has(rq.qId) ? ' is-wrong' : ''}" data-art-reclear-toggle="${escHtml(task.taskId)}" data-art-reclear-qid="${escHtml(rq.qId)}">
                    二次复测标记：${wrongMap.has(rq.qId) ? '✕ 仍做错（保持红灯）' : '✓ 已做对'}
                  </button>
                </div>
              ` : ''}
            </div>
          `).join('')}
          ${!isCleared ? `
            <div style="margin-top:10px; display:flex; justify-content:flex-end;">
              <button type="button" class="btn btn-primary btn-sm" data-art-grade-reclear="${escHtml(task.taskId)}">提交二次巩固结果 · 校验是否消灯 →</button>
            </div>
          ` : ''}
        </div>
      ` : '';

      return `
        <div class="art-prep-card${isCleared ? ' is-cleared' : ''}">
          <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px; margin-bottom:8px;">
            <div>
              <strong style="font-size:15px; color:var(--primary);">Day ${task.dayIndex}（${escHtml(task.taskDate)}）· 昨日卡壳与红灯复盘</strong>
              ${task.redLightReason ? `<div style="font-size:12px; color:var(--red);">${escHtml(task.redLightReason)}</div>` : ''}
            </div>
            <div style="display:flex; gap:8px; align-items:center;">
              ${badgeHtml}
              ${!isLectured && !isCleared ? `<button type="button" class="btn btn-accent btn-sm" data-art-mark-lectured="${escHtml(task.taskId)}">✅ 标记已讲解 · 派发同考点二次巩固包</button>` : ''}
            </div>
          </div>
          ${missedHtml}
          ${reclearHtml}
        </div>
      `;
    }).join('');

    const recitsHtml = redRecits.length ? `
      <div class="art-prep-card">
        <strong style="color:var(--red);">🚨 红灯未过关背诵卡（共 ${redRecits.length} 条，建议面授抽背 5 分钟破坎）：</strong>
        <ul style="margin:8px 0 0 18px; font-size:13px;">
          ${redRecits.map(r => `<li><strong>[${escHtml(SUBJECT_LABELS[r.subject_key] || r.subject_key)}] ${escHtml(r.title)}：</strong>${escHtml(String(r.content_text || '').slice(0, 140))}</li>`).join('')}
        </ul>
      </div>
    ` : '';

    container.innerHTML = tasksHtml + recitsHtml;
    renderMath(container);
  }

  // ==================== 第三闭环：阶段性模考与预期分诊断 ====================
  async function loadMocksTab() {
    if (!artState.profile) return;
    try {
      const data = await apiCall(`/api/v1/art-sprint/mocks/list?profileId=${encodeURIComponent(artState.profile.profileId)}`);
      artState.mocksList = data.mocks || [];
      renderMocksTab();
    } catch (err) {
      showToast(`加载阶段模考失败：${err.message}`, 3200);
    }
  }

  function renderMocksTab() {
    const p = artState.profile;
    if (!p) return;
    const mockSlots = artState.tasks.filter(t => t.taskKind === 'mock_day');
    const slotsEl = $('artMockSlotsBox');
    if (slotsEl) {
      slotsEl.innerHTML = mockSlots.length
        ? `<div style="display:flex; flex-direction:column; gap:8px;">${mockSlots.slice(0, 8).map((m, idx) => `
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; padding:8px 10px; border:1px solid #E5CD96; background:#FBF6EA; border-radius:8px; font-size:13px;">
              <div><strong>第 ${idx + 1} 期留白模考日</strong> · Day ${m.dayIndex}（${escHtml(m.taskDate)}）</div>
              <button type="button" class="btn btn-primary btn-sm" data-art-gen-mock-task="${escHtml(m.taskId)}">📝 生成匹配阶段卷</button>
            </div>
          `).join('')}</div>`
        : '<div class="notice-box" style="margin:0;">当前短期排期尚未跨过模考留白日，您可直接在下方按当前已学进度生成阶段测。</div>';
    }

    const phaseBadge = $('artPhaseModeBadge');
    if (phaseBadge) {
      const is100 = Number(p.progressPct || 0) >= 100 || p.phaseMode === 'external_mock';
      phaseBadge.textContent = is100 ? '✅ 计划100%覆盖 · 实战模式激活' : '可随时录入外部模考校正预期分';
      phaseBadge.className = `badge ${is100 ? 'badge-green' : 'badge-navy'}`;
    }

    const extInputs = $('artExtSubjectInputs');
    if (extInputs && (!extInputs.dataset.renderedFor || extInputs.dataset.renderedFor !== p.profileId)) {
      const subjs = (p.selectedSubjects && p.selectedSubjects.length) ? p.selectedSubjects : ['cn', 'math', 'en', 'politics', 'hist', 'geo'];
      extInputs.dataset.renderedFor = p.profileId;
      extInputs.innerHTML = subjs.map(sk => `
        <div class="field-group">
          <label class="field-label">${escHtml(SUBJECT_LABELS[sk] || sk)}得分（满分${SUBJECT_MAX_SCORES[sk] || 100}）</label>
          <input class="input art-ext-score-input" type="number" min="0" max="${SUBJECT_MAX_SCORES[sk] || 100}" data-ext-subj="${escHtml(sk)}" placeholder="留空不计">
        </div>
      `).join('');
    }

    renderActiveMockWorkspace();

    const histEl = $('artMockHistoryList');
    if (histEl) {
      histEl.innerHTML = `
        <div class="card-head">
          <h3 class="card-title">历史阶段模考与《预期分数诊断报告》台账（共 ${artState.mocksList.length} 次）</h3>
        </div>
        ${artState.mocksList.length ? artState.mocksList.map(m => {
          const rep = m.diagnosticReport || {};
          return `
            <div class="art-recit-item${m.status === 'graded' ? ' is-passed' : ''}">
              <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:8px;">
                <div>
                  <strong>${escHtml(m.examTitle)}</strong>
                  <span class="badge ${m.examMode === 'external_paper' ? 'badge-gold' : 'badge-navy'}" style="margin-left:6px;">
                    ${m.examMode === 'external_paper' ? '市面/联考实战' : '进度匹配阶段测'}
                  </span>
                </div>
                <div style="display:flex; gap:8px; align-items:center; flex-wrap:wrap;">
                  ${m.status === 'graded' ? `<span class="badge badge-green">得分 ${m.totalScore}/${m.maxTotalScore} · 预测 ${m.predictedScoreLow}~${m.predictedScoreHigh} 分</span>` : '<span class="badge badge-gold">待作答录入</span>'}
                  ${m.status === 'graded' ? `<button type="button" class="btn btn-accent btn-sm" data-art-export-mock-report="${escHtml(m.mockId)}">📊 导出诊断报告 (.docx)</button>` : ''}
                  ${m.examMode === 'stage_internal' ? `<button type="button" class="btn btn-outline btn-sm" data-art-open-mock="${escHtml(m.mockId)}">${m.status === 'graded' ? '查看试卷/报告' : '去导出并批改'}</button>` : ''}
                </div>
              </div>
              ${rep.conclusion ? `<div style="margin-top:6px; font-size:13px; color:#334155;">${escHtml(rep.conclusion)}</div>` : ''}
            </div>
          `;
        }).join('') : '<div class="notice-box" style="margin:0;">暂无模考记录，点击上方按钮即可生成第 1 期进度匹配模考卷。</div>'}
      `;
    }
  }

  function renderActiveMockWorkspace() {
    const ws = $('artActiveMockWorkspace');
    const m = artState.activeMock;
    if (!ws) return;
    if (!m) {
      ws.classList.add('hidden');
      return;
    }
    ws.classList.remove('hidden');

    const rep = m.diagnosticReport || {};
    const qs = m.questions || [];
    const snap = m.completedNodesSnapshot || {};

    const reportHtml = m.status === 'graded' && rep.conclusion ? `
      <div class="art-mock-report-box no-print" style="margin-bottom:16px;">
        <h4 style="margin:0 0 8px; color:var(--primary);">📊 《阶段测试诊断与高考预期分数报告》</h4>
        <div style="font-size:13.5px; font-weight:700; color:var(--accent); margin-bottom:8px;">${escHtml(rep.conclusion)}</div>
        <div style="display:grid; grid-template-columns:repeat(auto-fit,minmax(200px,1fr)); gap:8px; margin-bottom:10px;">
          ${(rep.subjectScores || []).map(ss => `
            <div style="background:#fff; border:1px solid ${ss.isRedZone ? '#FCA5A5' : '#CBD5E1'}; border-radius:8px; padding:8px 10px; font-size:12.5px;">
              <strong>${escHtml(ss.subjectLabel)}</strong>：${ss.obtained}/${ss.max} 分（${ss.ratePct}%）
              ${ss.isRedZone ? '<span class="badge" style="background:#fee2e2;color:#b91c1c;margin-left:4px;">红灯区</span>' : '<span class="badge badge-green" style="margin-left:4px;">良好</span>'}
            </div>
          `).join('')}
        </div>
        ${(rep.remainingNodesSample || []).length ? `<div style="font-size:12px; color:var(--muted);"><strong>待学剩余知识点示例（前${rep.remainingNodesSample.length}个）：</strong>${rep.remainingNodesSample.map(r => escHtml(r.title)).join('；')}</div>` : ''}
      </div>
    ` : '';

    ws.innerHTML = `
      <div class="card-head no-print">
        <div>
          <h3 class="card-title">${escHtml(m.examTitle)}</h3>
          <div style="font-size:12px; color:var(--muted);">已严格锁定截至昨日已学完考点（${snap.completedCount || 0}/${snap.totalPlannedNodes || 0} 个节点）精准组卷</div>
        </div>
        <div style="display:flex; gap:8px; flex-wrap:wrap;">
          <button type="button" id="artPrintMockPaperBtn" class="btn btn-primary btn-sm">📄 导出模考试卷 Word (.docx)</button>
          ${m.status === 'graded' ? `<button type="button" id="artExportMockReportBtn" class="btn btn-accent btn-sm">📊 导出诊断报告 Word (.docx)</button>` : ''}
          <button type="button" id="artCloseMockWsBtn" class="btn btn-outline btn-sm">收起</button>
        </div>
      </div>
      ${reportHtml}
      <div id="artMockPrintSheet">
        <div class="art-print-header">
          <h3 class="art-print-title">考点消灯 · ${escHtml(m.examTitle)}</h3>
          <div class="art-print-meta-row">
            <span><strong>考期：</strong>${escHtml(m.scheduledDate)}</span>
            <span><strong>命题范围：</strong>截至昨日已学考点（共 ${snap.completedCount || 0} 个节点）</span>
            <span><strong>满分：</strong>${m.maxTotalScore} 分</span>
            <span><strong>实得：</strong>________ 分</span>
          </div>
        </div>
        ${qs.map((q, idx) => `
          <div class="art-print-q-card" data-art-subject="${escHtml(q.subjectKey)}">
            <div class="art-print-q-head">
              <span>第 ${idx + 1} 题（${q.maxScore} 分）</span>
              <span class="badge badge-navy">${escHtml(q.subjectLabel)}</span>
              <span class="badge badge-green">${escHtml(q.difficulty || '基础')}</span>
              ${q.manualNodeTitle ? `<span style="color:var(--muted); font-weight:400;">${escHtml(q.manualNodeTitle)}</span>` : ''}
            </div>
            <div class="art-print-q-stem">${escHtml(q.stem || '')}</div>
            ${Array.isArray(q.options) && q.options.length ? `<div class="art-print-q-opts">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>` : ''}
            ${q.diagramSvg ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : ''}
            <div class="art-print-handwriting-box"></div>
          </div>
        `).join('')}
      </div>
      ${m.status !== 'graded' && qs.length ? `
        <div class="art-grading-panel no-print">
          <strong style="font-size:13.5px; color:var(--accent);">阶段模考逐题极简录入（默认全对，点选失分题号后生成《阶段诊断报告》）：</strong>
          <div class="art-grade-chip-grid" style="margin-top:8px;">
            ${qs.map((q, idx) => {
              const isWrong = artState.mockWrongSet.has(q.qId);
              return `<button type="button" class="art-grade-chip${isWrong ? ' is-wrong' : ''}" data-art-mock-qid="${escHtml(q.qId)}">第${idx + 1}题(${q.maxScore}分) ${isWrong ? '✕ 错' : '✓ 对'}</button>`;
            }).join('')}
          </div>
          <div style="margin-top:10px; display:flex; justify-content:flex-end;">
            <button type="button" id="artSubmitMockGradeBtn" class="btn btn-primary">提交模考结果并生成《阶段诊断与预期分报告》 →</button>
          </div>
        </div>
      ` : ''}
    `;
    renderMath(ws);
  }

  // ==================== 多页 A4《全脱产个性化冲刺计划书》生成与打印 ====================
  function openProposalModal() {
    const p = artState.profile;
    if (!p) return;
    const promo = artState.presets?.parentPromoCopy || FALLBACK_PROMO;
    const wb = p.workloadBudget || {};
    const subjRows = wb.subjectBreakdown || [];
    const roadmap = wb.monthlyRoadmap || [];
    const strategyRows = p.examStrategy?.bySubject || [];
    const studySample = artState.tasks.find(t => t.taskKind === 'study' && (t.offlineLessons || []).length === 2)
      || artState.tasks.find(t => t.taskKind === 'study' && (t.offlineLessons || []).length > 0)
      || artState.tasks.find(t => t.taskKind === 'study');
    const schedRows = studySample?.dailySchedule || [];

    const sheet = $('artProposalSheet');
    if (!sheet) return;

    const formatStrategyBucket = (items = [], fallbackText = '无') => {
      if (!items.length) return `<span style="color:var(--muted);">${escHtml(fallbackText)}</span>`;
      return `<ul style="margin:0; padding-left:16px; font-size:12px;">${items.slice(0, 6).map(g =>
        `<li><strong>${escHtml(g.chapterTitle)}</strong>（${g.count}考点）${g.sampleTitles?.length ? `：${escHtml(g.sampleTitles.join('、'))}` : ''}</li>`
      ).join('')}</ul>`;
    };

    const strategyHtml = strategyRows.length ? `
      <h3 style="margin:14px 0 8px; color:var(--primary); font-size:16px;">二、高考试卷三类题型战略清单（基于分科考点目录诊断定级）</h3>
      <p style="margin:0 0 8px; font-size:12.5px; color:var(--muted);">
        根据学员考点掌握度（A熟练/B主攻/C目标分流/D放弃），系统将后续每日任务严格锚定以下三类题型边界：
      </p>
      <table class="art-proposal-table art-strategy-table">
        <thead>
          <tr>
            <th style="width:68px;">学科</th>
            <th>① 必得分题型（稳拿保底分 · 高频保温/过关）</th>
            <th>② 重点攻克难度题型（核心提分主战场）</th>
            <th>③ 战略放弃题型（果断舍弃省时高效）</th>
          </tr>
        </thead>
        <tbody>
          ${strategyRows.map(sr => `
            <tr>
              <td><strong>${escHtml(sr.subjectLabel)}</strong><div style="font-size:11px; color:var(--muted);">共${sr.totalNodes}点</div></td>
              <td><div style="color:#15803d; font-weight:700; margin-bottom:4px;">保底共 ${sr.mustScoreCount || 0} 节点</div>${formatStrategyBucket(sr.mustScoreItems, '随节奏滚动过关')}</td>
              <td><div style="color:#b45309; font-weight:700; margin-bottom:4px;">攻坚共 ${sr.keyBreakthroughCount || 0} 节点</div>${formatStrategyBucket(sr.keyBreakthroughItems, '已完成核心基础布局')}</td>
              <td><div style="color:#64748b; font-weight:700; margin-bottom:4px;">放弃共 ${sr.strategicDropCount || 0} 节点</div>${formatStrategyBucket(sr.strategicDropItems, '无放弃项（冲刺高分全覆盖）')}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    ` : '';

    sheet.innerHTML = `
      <!-- 第 1 页：卷首宣传说明页 -->
      <div class="art-proposal-page1">
        <div style="text-align:center; border-bottom:3px solid var(--primary); padding-bottom:14px; margin-bottom:16px;">
          <div style="font-size:12.5px; color:var(--gold); font-weight:700; letter-spacing:1.5px;">考点消灯｜自主提分规划与学习效果检测系统 (mrxu.uk) · 定制冲刺交付文档</div>
          <h2 style="margin:6px 0 4px; color:var(--primary); font-size:22px;">${escHtml(p.displayName)} · 全脱产文化课百日冲刺个性化计划书</h2>
          <div style="font-size:12.5px; color:var(--muted);">卷首说明 ｜ 周期：${escHtml(p.startDate)} 至 ${escHtml(p.endDate)} ｜ 档位：${escHtml(p.tierLabel || p.baselineTier + '分档')}</div>
        </div>

        <div style="background:linear-gradient(135deg,#F8FAFC 0%,#ECF7F1 100%); border:1px solid #CBD5E1; border-left:5px solid var(--gold); border-radius:10px; padding:16px 18px; margin-bottom:14px;">
          <h3 style="margin:0 0 8px; color:var(--primary); font-size:16.5px;">${escHtml(promo.headline)}</h3>
          <p style="margin:0; font-size:13px; color:#334155;">${escHtml(promo.lead)}</p>
        </div>

        ${(promo.points || []).map(pt => `
          <div style="border:1px solid #DCE5EE; border-radius:8px; padding:10px 14px; margin-bottom:10px; background:#fff;">
            <div style="font-weight:800; color:var(--primary); font-size:14px; margin-bottom:4px;">${escHtml(pt.title)}</div>
            <div style="font-size:12.8px; color:#374151; line-height:1.6;">${escHtml(pt.body)}</div>
          </div>
        `).join('')}
      </div>

      <!-- 第 2 页起：专属定制方案 -->
      <div>
        <h3 style="margin:0 0 8px; color:var(--primary); font-size:16px;">一、目标分数逆向拆解与高考试卷拿分策略汇总表</h3>
        <p style="margin:0 0 8px; font-size:12.8px; color:var(--muted);">
          摸底总分 <strong>${p.baselineTotalScore} 分</strong>（归入 <strong>${escHtml(p.tierLabel)}</strong>） → 冲刺目标 <strong>${p.currentTargetScore} 分</strong>（总提分缺口 <strong>+${Math.max(0, Math.round(p.currentTargetScore - p.baselineTotalScore))} 分</strong>），组合：<strong>${escHtml(p.subjectCombo)}</strong>。
        </p>
        ${wb.strategyTable?.rows?.length ? `
          <table class="art-proposal-table">
            <thead>
              <tr>
                <th>学科(满分)</th>
                <th>摸底→目标</th>
                <th>高考试卷必拿题型与得分底线</th>
                <th>核心过关模块</th>
                <th>战略放弃题型</th>
                <th>学时与1对1</th>
                <th>过关验收硬指标</th>
              </tr>
            </thead>
            <tbody>
              ${wb.strategyTable.rows.map(r => `
                <tr>
                  <td><strong>${escHtml(r.subjectLabel)}</strong>(${r.maxScore})</td>
                  <td>${r.baselineScore}→<strong>${r.targetScore}</strong><div style="color:var(--green);font-weight:700;">+${r.gainScore}</div></td>
                  <td style="font-size:11.5px;">${escHtml(r.mustScoreFormulaText)}</td>
                  <td style="font-size:11.5px;">${escHtml(r.coreModulesSummary || `锁定${r.coreNodeCount || 0}点`)}</td>
                  <td style="font-size:11.5px;color:#64748B;">${escHtml(r.strategicDropText)}</td>
                  <td>${r.allocatedHours}h<br>${r.offlineLessons}节(${r.offlineHours}h)</td>
                  <td style="font-size:11.5px;">${escHtml(r.passCriteria)}</td>
                </tr>
              `).join('')}
              <tr>
                <td><strong>总计</strong></td>
                <td><strong>${wb.strategyTable.totals?.baselineTotal || p.baselineTotalScore}→${wb.strategyTable.totals?.targetTotal || p.currentTargetScore}</strong></td>
                <td colspan="3">严格按新课标Ⅰ卷题型分值守恒拆解，驱动全周期日历执行</td>
                <td><strong>${wb.strategyTable.totals?.allocatedHoursTotal || wb.totalNetHours}h · ${wb.strategyTable.totals?.offlineLessons || wb.offlineLessonTotal}节</strong></td>
                <td>日净 10.5h 双清</td>
              </tr>
            </tbody>
          </table>
        ` : `
          <table class="art-proposal-table">
            <thead><tr><th>学科</th><th>满分</th><th>当前摸底估算</th><th>目标拆解</th><th>净提分目标</th><th>预设 1 对 1 课次（每节2h）</th></tr></thead>
            <tbody>
              ${subjRows.map(s => `
                <tr>
                  <td><strong>${escHtml(s.subjectLabel)}</strong></td>
                  <td>${s.maxScore}</td>
                  <td>${s.baselineScore}</td>
                  <td><strong>${s.targetScore}</strong></td>
                  <td style="color:var(--green); font-weight:700;">+${s.gainScore}</td>
                  <td>${s.offlineLessons} 节（${s.offlineHours}h）</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
        `}

        ${strategyHtml}

        <h3 style="margin:14px 0 8px; color:var(--primary); font-size:16px;">三、全周期总盘精算表（扣除周一休整 &amp; 每10天模考留白）</h3>
        <table class="art-proposal-table">
          <tbody>
            <tr>
              <th>冲刺起止日期</th><td>${escHtml(p.startDate)} ~ ${escHtml(p.endDate)}（共 ${wb.totalCalendarDays || p.totalPlannedDays} 自然日）</td>
              <th>每周一固定休整</th><td>${wb.restDaysCount || 0} 天（不排课与刷题，科学调频）</td>
            </tr>
            <tr>
              <th>有效全日制学习日</th><td><strong>${wb.effectiveStudyDays || 0} 天</strong>（日净学 10.5h）</td>
              <th>全真阶段模考日</th><td><strong>${wb.mockDaysCount || 0} 天</strong>（每 10 有效学习日留白 1 天）</td>
            </tr>
            <tr>
              <th>预设 1 对 1 总课次</th><td><strong>${wb.offlineLessonTotal || p.offlineLessonTotal || 0} 节</strong>（共 ${wb.offlineHours || 0} 小时）</td>
              <th>自主高饱和学时</th><td><strong>${wb.selfStudyHours || 0} 小时</strong>（日均饱和度 ${wb.avgSaturationPct || 92.5}%）</td>
            </tr>
            <tr>
              <th>全周期硬性总刷题</th><td><strong>${wb.totalQuestionsPlanned || 0} 题</strong>（按三类清单精抽）</td>
              <th>全周期硬性总背诵</th><td><strong>${wb.totalRecitationPlanned || 0} 条次</strong>（五科双轨背诵+次日核验）</td>
            </tr>
          </tbody>
        </table>

        <h3 style="margin:14px 0 8px; color:var(--primary); font-size:16px;">四、每日 08:30 – 21:30 精确到分钟作息与时间分配基准表</h3>
        ${renderTimeSummaryBarHtml(studySample)}
        <table class="art-proposal-table">
          <thead><tr><th>精确起止时间</th><th>常规/典型执行安排</th><th>时长</th></tr></thead>
          <tbody>
            ${schedRows.map(r => `
              <tr>
                <td><strong>${escHtml(r.time)}</strong></td>
                <td><strong>${escHtml(r.title)}</strong>${r.detail ? ` — ${escHtml(r.detail)}` : ''}</td>
                <td>${r.minutes || 0} 分钟</td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <h3 style="margin:14px 0 8px; color:var(--primary); font-size:16px;">五、分月 / 分阶段攻坚目标与预计提分路径</h3>
        <table class="art-proposal-table">
          <thead><tr><th>月份</th><th>有效学习 / 模考 / 休整</th><th>1 对 1 课次</th><th>配套题量</th><th>核心攻坚主线</th><th>月末预期达成</th></tr></thead>
          <tbody>
            ${roadmap.map(m => `
              <tr>
                <td><strong>${escHtml(m.month)}</strong></td>
                <td>学 ${m.studyDays}天 / 测 ${m.mockDays}天 / 休 ${m.restDays}天</td>
                <td>${m.lessons} 节</td>
                <td>${m.questions} 题</td>
                <td>${escHtml(m.focusLabel)}</td>
                <td><strong style="color:var(--primary);">${m.expectedScore} 分</strong></td>
              </tr>
            `).join('')}
          </tbody>
        </table>

        <div class="art-sign-grid">
          <div class="art-sign-box">
            <strong>考点消灯系统规划方确认：</strong><br>
            <span style="display:inline-block; margin-top:22px;">规划导师签字：________________</span>
          </div>
          <div class="art-sign-box">
            <strong>家长知情与监督确认：</strong><br>
            <span style="display:inline-block; margin-top:22px;">家长签字：____________________</span>
          </div>
          <div class="art-sign-box">
            <strong>学员冲刺承诺签字：</strong><br>
            <span style="display:inline-block; margin-top:22px;">学员签字 / 日期：____________</span>
          </div>
        </div>
      </div>
    `;

    renderMath(sheet);
    $('artProposalModalBackdrop')?.classList.remove('hidden');
  }

  // ==================== 分科考点目录掌握度定级窗口 (A/B/C/D) ====================
  function getActiveMasteryTargetSubjects() {
    let base = [];
    if (artState.masteryModalMode === 'profile' && artState.profile?.selectedSubjects?.length) {
      base = [...artState.profile.selectedSubjects];
    } else {
      const combo = $('artComboSelect')?.value || '政史地';
      if (artState.studyMode === 'part_time') {
        const checked = [...document.querySelectorAll('#artSubjectCheckChips input:checked')].map(el => el.value);
        if (checked.length) base = checked;
      }
      if (!base.length) base = [...(COMBO_DEFAULTS[combo] || COMBO_DEFAULTS['政史地'])];
    }
    if (artState.masteryExtraSubj && !base.includes(artState.masteryExtraSubj)) {
      base.push(artState.masteryExtraSubj);
    }
    return base;
  }

  function resolveMasteryGradeClient(item, masteryObj, targetScore, tier) {
    const raw = masteryObj?.nodes?.[item.nodeId] || masteryObj?.chapters?.[item.chapterId] || 'UNRATED';
    const diff = item.difficultyLevel || 'basic';
    const isLowOrMid = Number(targetScore || 400) < 480 || tier === '300' || tier === '350';
    if (raw === 'A' || raw === 'B' || raw === 'C' || raw === 'D') return { grade: raw, raw };
    if (raw === 'C_AUTO') return { grade: (diff === 'hard' && isLowOrMid) ? 'D' : 'C', raw };
    if (diff === 'hard' && Number(targetScore || 400) < 430) return { grade: 'D', raw: 'UNRATED' };
    if (diff === 'medium') return { grade: 'C', raw: 'UNRATED' };
    return { grade: 'B', raw: 'UNRATED' };
  }

  async function ensureCatalogLoaded(subjects) {
    const missing = subjects.filter(s => !artState.catalogCache[s]);
    if (!missing.length) return;
    const res = await apiCall(`/api/v1/art-sprint/catalog-tree?subjects=${encodeURIComponent(missing.join(','))}`);
    if (res?.subjects) {
      Object.assign(artState.catalogCache, res.subjects);
    }
  }

  function getMasteryContextMeta() {
    if (artState.masteryModalMode === 'profile' && artState.profile) {
      return {
        targetScore: Number(artState.profile.currentTargetScore || 400),
        tier: artState.profile.baselineTier || '300'
      };
    }
    const base = Number($('artBaselineScoreInput')?.value || 320);
    return {
      targetScore: Number($('artTargetScoreInput')?.value || 400),
      tier: classifyTierClient(base).tier
    };
  }

  function syncMasteryQuickBar() {
    const baseInput = $('artMasteryQuickBaseline');
    const comboSel = $('artMasteryQuickCombo');
    const pill = $('artMasteryQuickTierPill');
    const score = Number($('artBaselineScoreInput')?.value || baseInput?.value || 320);
    const combo = $('artComboSelect')?.value || comboSel?.value || '政史地';
    if (baseInput && document.activeElement !== baseInput) baseInput.value = String(score);
    if (comboSel) comboSel.value = combo;
    if (pill) pill.textContent = classifyTierClient(score).label;
  }

  async function openMasteryModal(mode = 'builder', forceSubj = '') {
    artState.masteryModalMode = mode;
    artState.masteryExtraSubj = forceSubj || '';
    if (mode === 'profile' && artState.profile) {
      artState.draftMastery = JSON.parse(JSON.stringify(artState.profile.nodeMastery || { chapters: {}, nodes: {} }));
    }
    if (!artState.draftMastery || typeof artState.draftMastery !== 'object') {
      artState.draftMastery = { chapters: {}, nodes: {} };
    }
    if (!artState.draftMastery.chapters) artState.draftMastery.chapters = {};
    if (!artState.draftMastery.nodes) artState.draftMastery.nodes = {};

    const baseSubjs = getActiveMasteryTargetSubjects();
    const subjs = (forceSubj && !baseSubjs.includes(forceSubj)) ? [...baseSubjs, forceSubj] : baseSubjs;
    artState.masteryActiveSubj = (forceSubj && subjs.includes(forceSubj))
      ? forceSubj
      : (subjs.includes(artState.masteryActiveSubj) ? artState.masteryActiveSubj : (subjs[0] || 'math'));

    syncMasteryQuickBar();
    $('artMasteryModalBackdrop')?.classList.remove('hidden');
    if ($('artMasteryBody')) $('artMasteryBody').innerHTML = '<div class="notice-box">正在加载高考考点过关手册目录树...</div>';
    try {
      await ensureCatalogLoaded(subjs);
      renderMasteryModal();
    } catch (err) {
      if ($('artMasteryBody')) $('artMasteryBody').innerHTML = `<div class="notice-box warn">加载失败：${escHtml(err.message)}</div>`;
    }
  }

  function renderMasteryModal() {
    const subjs = getActiveMasteryTargetSubjects();
    const tabsEl = $('artMasterySubjTabs');
    const bodyEl = $('artMasteryBody');
    const sumEl = $('artMasterySummaryText');
    if (!tabsEl || !bodyEl) return;

    const { targetScore, tier } = getMasteryContextMeta();
    const qFilter = String($('artMasterySearchInput')?.value || '').trim().toLowerCase();

    tabsEl.innerHTML = subjs.map(sk => {
      const cat = artState.catalogCache[sk];
      const active = sk === artState.masteryActiveSubj;
      return `<button type="button" class="art-filter-btn${active ? ' active' : ''}" data-art-m-subj="${escHtml(sk)}">${escHtml(SUBJECT_LABELS[sk] || sk)}${cat ? ` (${cat.totalNodes})` : ''}</button>`;
    }).join('');

    // 计算全局三类汇总
    let cntPass = 0; let cntFocus = 0; let cntDrop = 0;
    for (const sk of subjs) {
      const cat = artState.catalogCache[sk];
      if (!cat) continue;
      for (const ch of (cat.chapters || [])) {
        for (const it of (ch.items || [])) {
          const { grade } = resolveMasteryGradeClient(it, artState.draftMastery, targetScore, tier);
          if (grade === 'D') cntDrop += 1;
          else if (grade === 'A') cntPass += 1;
          else cntFocus += 1;
        }
      }
    }
    if (sumEl) {
      sumEl.textContent = `当前分流预览：已掌握保温(A) ${cntPass} 点 ｜ 重点主攻/必得分(B/C) ${cntFocus} 点 ｜ 战略放弃(D) ${cntDrop} 点`;
    }

    const activeCat = artState.catalogCache[artState.masteryActiveSubj];
    if (!activeCat) {
      bodyEl.innerHTML = '<div class="notice-box">暂无该学科目录数据</div>';
      return;
    }

    const gradeBtns = (kind, targetId, curRaw) => [
      { code: 'A', label: 'A熟练', cls: 'is-A' },
      { code: 'B', label: 'B主攻', cls: 'is-B' },
      { code: 'C_AUTO', label: 'C空白智能', cls: 'is-C' },
      { code: 'D', label: 'D放弃', cls: 'is-D' }
    ].map(b => `<button type="button" class="art-grade-btn ${b.cls}${curRaw === b.code ? ' active' : ''}" data-art-m-set="${escHtml(kind)}" data-art-m-id="${escHtml(targetId)}" data-art-m-grade="${b.code}">${b.label}</button>`).join('');

    const filteredChaps = (activeCat.chapters || []).filter(ch => {
      if (!qFilter) return true;
      if ((ch.title || '').toLowerCase().includes(qFilter)) return true;
      return (ch.items || []).some(it => (it.title || '').toLowerCase().includes(qFilter));
    });

    bodyEl.innerHTML = filteredChaps.map(ch => {
      const chapGrade = artState.draftMastery.chapters?.[ch.chapterId] || '';
      const expanded = artState.masteryExpandedChaps.has(ch.chapterId) || Boolean(qFilter);
      const visibleItems = (ch.items || []).filter(it => !qFilter || (ch.title || '').toLowerCase().includes(qFilter) || (it.title || '').toLowerCase().includes(qFilter));
      return `
        <div class="art-mastery-chapter">
          <div class="art-mastery-chap-head" data-art-m-toggle="${escHtml(ch.chapterId)}">
            <div>
              <strong>${expanded ? '▾' : '▸'} ${escHtml(ch.title)}</strong>
              <span style="font-size:11.5px; color:var(--muted); margin-left:6px;">(${(ch.items || []).length} 个考点)</span>
            </div>
            <div class="art-grade-btn-group">${gradeBtns('chapter', ch.chapterId, chapGrade)}</div>
          </div>
          ${expanded ? `
            <div class="art-mastery-nodes">
              ${visibleItems.map(it => {
                const { grade, raw } = resolveMasteryGradeClient(it, artState.draftMastery, targetScore, tier);
                const diffText = it.difficultyLevel === 'hard' ? '压轴高难' : (it.difficultyLevel === 'medium' ? '中档提分' : '基础送分');
                const resolvedTip = grade === 'D' ? '→ 战略放弃' : (grade === 'A' ? '→ 低频保温' : (it.difficultyLevel === 'basic' ? '→ 必得分保底' : '→ 重点攻坚'));
                return `
                  <div class="art-mastery-node-row">
                    <div style="flex:1;">
                      <span>${escHtml(it.title)}</span>
                      <span class="badge ${it.difficultyLevel === 'hard' ? 'badge-gold' : 'badge-navy'}" style="margin-left:6px; font-size:10.5px;">${diffText}</span>
                      <span style="font-size:11px; color:var(--muted); margin-left:4px;">${resolvedTip}</span>
                    </div>
                    <div class="art-grade-btn-group">${gradeBtns('node', it.nodeId, raw)}</div>
                  </div>
                `;
              }).join('')}
            </div>
          ` : ''}
        </div>
      `;
    }).join('') || '<div class="notice-box">未匹配到相关章节或考点关键词。</div>';
  }

  async function saveMasteryFromModal() {
    if (artState.masteryModalMode === 'builder' || !artState.profile) {
      $('artMasteryModalBackdrop')?.classList.add('hidden');
      const sumBadge = $('artBuilderMasterySummary');
      if (sumBadge) sumBadge.textContent = $('artMasterySummaryText')?.textContent || '已完成自定义考点定级';
      showToast('✅ 考点定级已暂存，点击生成方案即按三类战略清单排题！', 3000);
      return;
    }

    const btn = $('artMasterySaveBtn');
    if (btn) { btn.disabled = true; btn.textContent = '保存定级并重排未来题库...'; }
    try {
      const res = await apiCall('/api/v1/art-sprint/mastery/save', {
        method: 'POST',
        body: {
          profileId: artState.profile.profileId,
          nodeMastery: artState.draftMastery,
          reallocateFutureTasks: true
        }
      });
      if (res.profile) artState.profile = res.profile;
      if (res.tasks) artState.tasks = res.tasks;
      syncLightStateFromPayload(res, { refreshExpanded: true });
      $('artMasteryModalBackdrop')?.classList.add('hidden');
      renderWorkbenchState();
      if (artState.activeTask) await selectDayTask(artState.activeTask.taskId);
      showToast('🎯 定级已入库，三类题型战略清单与后续每日题目已同步更新！', 3400);
    } catch (err) {
      showToast(`保存定级失败：${err.message}`, 3400);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = '💾 保存定级并生成三类题型战略清单'; }
    }
  }

  // ==================== 执行中课次动态增减与剩余计划重排窗口 ====================
  async function openLessonAdjustModal() {
    if (!artState.profile) return;
    artState.adjustDeltas = {};
    $('artLessonAdjustModalBackdrop')?.classList.remove('hidden');
    const tbody = $('artLessonAdjustTableBody');
    if (tbody) tbody.innerHTML = '<tr><td colspan="5">正在读取各科已上课时与剩余排期...</td></tr>';
    try {
      const res = await apiCall(`/api/v1/art-sprint/lessons/inventory?profileId=${encodeURIComponent(artState.profile.profileId)}`);
      artState.lessonInventory = res.inventory;
      renderLessonAdjustModal();
    } catch (err) {
      if (tbody) tbody.innerHTML = `<tr><td colspan="5" style="color:var(--red);">加载失败：${escHtml(err.message)}</td></tr>`;
    }
  }

  function renderLessonAdjustModal() {
    const inv = artState.lessonInventory;
    if (!inv) return;
    const banner = $('artLessonAdjustBanner');
    const tbody = $('artLessonAdjustTableBody');
    const preview = $('artLessonAdjustPreview');
    if (banner) {
      banner.innerHTML = `截止日期 <strong>${escHtml(inv.cutoffDate)}</strong> 之后共有 <strong>${inv.remainingStudyDaysCount} 个待执行学习日</strong>（单日最多 3 节且绝不同科，剩余最大可容纳 <strong>${inv.maxTotalRemaining} 节</strong>）。`;
    }

    let deltaSum = 0;
    let newRemSum = 0;
    if (tbody) {
      tbody.innerHTML = (inv.subjects || []).map(s => {
        const d = Math.trunc(Number(artState.adjustDeltas[s.subjectKey] || 0));
        const nextRem = Math.max(0, Math.min(s.maxRemaining, s.remainingLessons + d));
        const effDelta = nextRem - s.remainingLessons;
        artState.adjustDeltas[s.subjectKey] = effDelta;
        deltaSum += effDelta;
        newRemSum += nextRem;
        return `
          <tr>
            <td>${escHtml(s.subjectLabel)}</td>
            <td>${s.completedLessons} 节（${s.completedLessons * 2}h）</td>
            <td>${s.remainingLessons} 节（上限 ${s.maxRemaining}）</td>
            <td>
              <div class="art-delta-ctrl">
                <button type="button" class="art-delta-btn" data-art-adj-subj="${escHtml(s.subjectKey)}" data-art-adj-step="-1">−</button>
                <strong style="min-width:34px; color:${effDelta > 0 ? 'var(--green)' : (effDelta < 0 ? 'var(--red)' : 'var(--text)')};">${effDelta >= 0 ? `+${effDelta}` : effDelta}</strong>
                <button type="button" class="art-delta-btn" data-art-adj-subj="${escHtml(s.subjectKey)}" data-art-adj-step="1">+</button>
              </div>
            </td>
            <td><strong>${nextRem} 节</strong>（${nextRem * 2}h）</td>
          </tr>
        `;
      }).join('');
    }

    if (preview) {
      if (deltaSum === 0) {
        preview.textContent = `当前保持剩余 ${inv.totalRemainingLessons} 节面授课不变；点击各科 + / - 后将即时重排明日及之后日历。`;
      } else if (deltaSum > 0) {
        preview.textContent = `📈 拟净增加 ${deltaSum} 节（+${deltaSum * 2}h 面授），剩余共 ${newRemSum} 节：系统将插入未来空闲或低于3节的学习日，并相应压缩当日自习为“讲后精准巩固”，保持每日 10.5h 满载。`;
      } else {
        preview.textContent = `📚 拟净减少 ${Math.abs(deltaSum)} 节（释放 ${Math.abs(deltaSum) * 2}h 自主时段），剩余共 ${newRemSum} 节：系统将自动按标准耗时增补对应科目自主刷题与背诵任务量，总达标量绝不缩水。`;
      }
    }
  }

  async function submitLessonAdjust() {
    if (!artState.profile) return;
    const reducing = Object.entries(artState.adjustDeltas || {}).filter(([, n]) => n < 0)
      .map(([subject, n]) => `${SUBJECT_LABELS[subject] || subject} ${-n} 节`);
    if (reducing.length && !confirmRemovedLessons(`${artState.profile.displayName || artState.profile.profileId} 将减少 ${reducing.join('、')}。未上课时段与自主学习任务会重新安排。`)) return;
    const btn = $('artLessonAdjustSubmitBtn');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '重排剩余日历与填满自习中...'; }
    try {
      const res = await apiCall('/api/v1/art-sprint/lessons/adjust', {
        method: 'POST',
        body: {
          profileId: artState.profile.profileId,
          subjectDeltas: artState.adjustDeltas
        }
      });
      if (res.profile) artState.profile = res.profile;
      if (res.tasks) artState.tasks = res.tasks;
      if (res.inventory) artState.lessonInventory = res.inventory;
      artState.packetDraft = null;
      syncLightStateFromPayload(res, { refreshExpanded: false });
      syncBuilderLessonInputsFromProfile(artState.profile);
      $('artLessonAdjustModalBackdrop')?.classList.add('hidden');
      renderWorkbenchState();
      await Promise.all([
        artState.expandedLightSubj ? loadExpandedLightSubjectRows({ preservePage: true }) : Promise.resolve(),
        artState.activeTask ? selectDayTask(artState.activeTask.taskId) : Promise.resolve()
      ]);
      loadHomeOverallProgress({ profileId: artState.profile.profileId }).catch(() => null);
      const sum = res.adjustmentSummary || {};
      showToast(`⚖️ 已重排未来 ${sum.rescheduledDayCount || 0} 个学习日（剩余课次 ${sum.beforeRemaining} → ${sum.afterRemaining}，日均题量 ${sum.beforeAvgQuestions} → ${sum.afterAvgQuestions}）！`, 4200);
    } catch (err) {
      showToast(`动态调课失败：${err.message}`, 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  // ==================== 📖 考点精讲预览 + 零 AI 靶向讲义与过关卷生成 + 验收消灯 ====================
  function formatFriendlyQuestionBadge(q = {}) {
    if (q.yearRegion && String(q.yearRegion).trim()) {
      return `${String(q.yearRegion).trim()} · ${q.questionType || '经典母题'}`;
    }
    const diff = String(q.difficulty || '').trim();
    if (diff === '基础') return '经典母题 · 基础必拿分';
    if (diff === '中等') return '经典母题 · 中档提分题';
    if (diff === '压轴') return '经典母题 · 拔高突破题';
    return `经典母题 · ${q.questionType || '核心必考'}`;
  }

  function renderHandoutConceptCardHtml(conceptCard) {
    const cc = conceptCard || {};
    const blocks = Array.isArray(cc.blocks) ? cc.blocks : [];
    const rendered = blocks.map(b => {
      if (!b || typeof b !== 'object') return '';
      const lines = Array.isArray(b.lines)
        ? b.lines.map(x => String(x || '').trim()).filter(Boolean)
        : String(b.text || '').split('\n').map(x => x.trim()).filter(Boolean);
      if (!lines.length) return '';
      return `
        <div class="art-concept-block">
          ${b.label ? `<div class="art-concept-label">【${escHtml(b.label)}】</div>` : ''}
          <div class="art-concept-lines">
            ${lines.map(ln => `<div class="art-concept-line">• ${escHtml(sanitizeBrokenLatexTextClient(ln, { mode: 'display' }))}</div>`).join('')}
          </div>
        </div>
      `;
    }).filter(Boolean).join('');
    if (!rendered) {
      return `<div style="font-size:12.5px; color:var(--muted);">已同步核心概念框架与题型入门破题口。</div>`;
    }
    return rendered;
  }

  function renderHandoutQuestionHtml(q, idx, edition = 'student') {
    if (!q) return '';
    const opts = Array.isArray(q.options) ? q.options : [];
    const svgHtml = (q.svgDiagram && String(q.svgDiagram).trim().startsWith('<svg'))
      ? `<div class="art-q-svg" style="margin:6px 0; max-width:340px;">${q.svgDiagram}</div>`
      : '';
    const isTeacher = edition === 'teacher';
    const digest = q.deepDigest || {};
    const trapText = Array.isArray(digest.traps) && digest.traps.length
      ? digest.traps.slice(0, 2).map(tr => typeof tr === 'string' ? tr : [tr.trapTitle || tr.title || tr.trap, tr.selfCheckAction || tr.fix || tr.wrongReason].filter(Boolean).join('：')).filter(Boolean).join('；')
      : '';
    const anaText = q.analysis || digest.masterNote || digest.coreMethod || '';

    return `
      <div class="art-handout-q">
        <div style="display:flex; justify-content:space-between; gap:6px; flex-wrap:wrap; margin-bottom:4px;">
          <strong style="color:var(--primary);">第 ${idx + 1} 题 · ${escHtml(q.difficulty || '核心')} · ${escHtml(q.questionType || '必考题型')}</strong>
          <span style="font-size:11.5px; color:var(--muted);">${escHtml(formatFriendlyQuestionBadge(q))}</span>
        </div>
        <div style="white-space:pre-wrap;">${escHtml(sanitizeBrokenLatexTextClient(q.stem || '', { mode: 'display' }))}</div>
        ${svgHtml}
        ${opts.length ? `
          <div class="art-handout-opts">
            ${opts.map((op, i) => `<div><strong>${String.fromCharCode(65 + i)}.</strong> ${escHtml(sanitizeBrokenLatexTextClient(String(op || '').replace(/^[A-D][\.．、\s]+/, ''), { mode: 'display' }))}</div>`).join('')}
          </div>
        ` : ''}
        ${isTeacher ? `
          <div class="art-handout-ans-box">
            <div><strong>【参考答案】</strong>${escHtml(sanitizeBrokenLatexTextClient(q.answer || '略', { mode: 'display' }))}</div>
            ${anaText ? `<div style="margin-top:4px; white-space:pre-wrap;"><strong>【解题通法】</strong>${escHtml(sanitizeBrokenLatexTextClient(safeSlicePreservingMathClient(String(anaText), 600, String(anaText).length > 600 ? '…' : ''), { mode: 'display' }))}</div>` : ''}
            ${trapText ? `<div style="margin-top:4px; color:#991B1B;"><strong>【防错避坑】</strong>${escHtml(sanitizeBrokenLatexTextClient(trapText, { mode: 'display' }))}</div>` : ''}
          </div>
        ` : `<div class="art-handout-blank-lines"></div>`}
      </div>
    `;
  }

  function renderHandoutRecitationHtml(items = [], edition = 'student') {
    if (!Array.isArray(items) || !items.length) {
      return `<div style="font-size:12.5px; color:var(--muted);">本考点以理解母题模板为主，考前复看上方概念卡口诀。</div>`;
    }
    const isTeacher = edition === 'teacher';
    return items.map((it, idx) => {
      const fullBody = sanitizeBrokenLatexTextClient(it.contentText || it.text || it.content || '', { mode: 'display' });
      const rawCloze = (!it.clozeText || hasBrokenLatexOrOddDollarClient(it.clozeText))
        ? buildClientClozeFallback({ ...it, contentText: fullBody, blockType: it.blockType || (it.subjectKey === 'math' ? 'math_formula_card' : ''), _dirtyEdited: true }).clozeText
        : it.clozeText;
      const safeCloze = sanitizeBrokenLatexTextClient(rawCloze || fullBody, { mode: 'cloze' });
      const displayBody = isTeacher ? fullBody : safeCloze;
      return `
        <div style="border-top:${idx > 0 ? '1px dashed #E2E8F0' : 'none'}; padding-top:${idx > 0 ? '6px' : '0'}; margin-top:${idx > 0 ? '6px' : '0'}; font-size:12.5px; line-height:1.6;">
          <div>
            <span class="badge badge-navy" style="font-size:11px; margin-right:4px;">${escHtml(it.category || '必背过关')}</span>
            <strong>${idx + 1}. ${escHtml(sanitizeBrokenLatexTextClient(it.title || '核心考点记忆条', { mode: 'display' }))}</strong>
          </div>
          <div style="margin-top:3px; color:#1E293B; white-space:pre-wrap;">${escHtml(displayBody)}</div>
          ${isTeacher && safeCloze ? `<div style="margin-top:3px; font-size:12px; color:#0369A1;"><strong>[学生挖空版预览]</strong> ${escHtml(safeCloze)}</div>` : ''}
        </div>
      `;
    }).join('');
  }

  function toggleDeepStudyPrintPicker(forceShow = null) {
    const bar = $('artDeepPrintPickerBar');
    if (!bar) return;
    if (forceShow === true) bar.classList.remove('hidden');
    else if (forceShow === false) bar.classList.add('hidden');
    else bar.classList.toggle('hidden');
  }

  function printDeepStudyHandout(edition = 'student') {
    if (blockIfGuestExport()) return;
    const printRoot = $('artDeepStudyPrintRoot');
    const nd = artState.deepStudyNodeData;
    const sq = artState.deepStudyQuestion;
    if (!printRoot || (!nd && !sq)) {
      showToast('请先等待考点解析内容加载完成');
      return;
    }
    const isTeacher = edition === 'teacher';
    const edLabel = isTeacher ? '老师全维解析版' : '学生空白默写与刷题版';
    const node = nd?.node || {
      subjectKey: sq?.subjectKey || 'math',
      subjectLabel: sq?.subjectLabel || SUBJECT_LABELS[sq?.subjectKey] || '',
      chapterTitle: '',
      title: sq?.manualNodeTitle || sq?.questionType || '题目深度解析'
    };
    const qs = nd?.questions || (sq ? [sq] : []);
    const recits = nd?.recitations || [];
    const conceptCard = nd?.conceptCard || null;
    const stuName = artState.profile?.displayName || $('artDisplayNameInput')?.value?.trim() || '艺考冲刺学员';

    printRoot.innerHTML = `
      <div class="art-dp-head">
        <div style="font-size:11.5px; color:#475569;">考点消灯 · 艺考生文化课靶向过关系统 (mrxu.uk) · ${escHtml(edLabel)}</div>
        <h2 style="margin:4px 0 4px; color:#1B365D; font-size:18px;">${escHtml(node.subjectLabel || '')} · ${escHtml(node.title || '考点专题讲义')}</h2>
        <div style="font-size:12px; color:#334155;">
          学员：<strong>${escHtml(stuName)}</strong>${node.chapterTitle ? ` ｜ 所属章节：${escHtml(node.chapterTitle)}` : ''} ｜ 日期：${todayShanghaiIso()}
        </div>
      </div>
      ${conceptCard ? `
        <div class="art-dp-section">
          <div class="art-handout-part-title">① 零基础前置概念卡</div>
          ${renderHandoutConceptCardHtml(conceptCard)}
        </div>
      ` : ''}
      ${recits.length ? `
        <div class="art-dp-section">
          <div class="art-handout-part-title">② 本考点关联高密度必背清单（${recits.length} 条 · ${isTeacher ? '含参考原文' : '闭卷挖空默写版'}）</div>
          ${renderHandoutRecitationHtml(recits, edition)}
        </div>
      ` : ''}
      <div class="art-dp-section">
        <div class="art-handout-part-title">③ 典型题库母题与${isTeacher ? '全维深度解析' : '空白过关演练'}（共 ${qs.length} 题）</div>
        ${qs.length
          ? qs.map((q, idx) => `<div class="art-dp-q-card">${renderHandoutQuestionHtml(q, idx, edition)}</div>`).join('')
          : '<div style="font-size:12.5px; color:#64748B;">暂无匹配母题，请结合上方前置概念卡完成复盘。</div>'}
      </div>
    `;

    toggleDeepStudyPrintPicker(false);
    renderMath(printRoot);
    document.body.classList.add('art-printing-deep-study');
    const cleanup = () => document.body.classList.remove('art-printing-deep-study');
    window.addEventListener('afterprint', cleanup, { once: true });
    setTimeout(() => {
      window.print();
      setTimeout(cleanup, 1200);
    }, 60);
  }

  async function exportDeepStudyDocx(triggerBtn = null) {
    const nd = artState.deepStudyNodeData;
    const sq = artState.deepStudyQuestion;
    if (!nd && !sq) {
      showToast('请先等待考点解析加载完成');
      return;
    }
    if (!window.MingshiDownloads) {
      showToast('Word 导出模块未就绪，请改用打印功能');
      return;
    }
    const payload = {
      docType: 'node_study_handout',
      profileId: artState.profile?.profileId || '',
      displayName: artState.profile?.displayName || $('artDisplayNameInput')?.value?.trim() || '艺考冲刺学员',
      edition: 'teacher'
    };
    if (nd?.node?.nodeId) {
      payload.nodeId = nd.node.nodeId;
    } else if (sq) {
      payload.question = sq;
    }
    await window.MingshiDownloads.exportDocx(payload, { triggerBtn, loadingText: '⏳ 导出 Word...' });
  }

  async function openNodeDeepStudyModal(nodeId) {
    const cleanId = String(nodeId || '').trim();
    if (!cleanId) return;
    const modal = $('artDeepStudyModalBackdrop');
    const body = $('artDeepStudyBody');
    const titleEl = $('artDeepStudyTitle');
    if (!modal || !body) return;

    artState.deepStudyNodeData = null;
    toggleDeepStudyPrintPicker(false);
    if (titleEl) titleEl.textContent = '📖 正在读取考点 9 维精讲与题库母题（零 AI 额度）...';
    body.innerHTML = `<div style="padding:20px; color:var(--muted);">⏳ 正在加载 D1 考点精讲与典型母题...</div>`;
    modal.classList.remove('hidden');

    try {
      const data = await apiCall(`/api/v1/art-sprint/node-study?nodeId=${encodeURIComponent(cleanId)}`);
      const node = data.node || {};
      const subjLabel = node.subjectLabel || SUBJECT_LABELS[node.subjectKey] || node.subjectKey || '';
      if (titleEl) {
        titleEl.textContent = `🎯 ${subjLabel} · ${node.title || cleanId}（零基础精讲与题库母题）`;
      }
      const qs = Array.isArray(data.questions) ? data.questions : [];
      const recits = Array.isArray(data.recitations) ? data.recitations : [];
      artState.deepStudyQuestion = qs[0] || null;
      artState.deepStudyNodeData = { node, conceptCard: data.conceptCard, recitations: recits, questions: qs };

      const conceptHtml = `
        <div class="art-handout-part" style="margin-bottom:12px; background:#EFF6FF; border-color:#BFDBFE;">
          <div class="art-handout-part-title">① 零基础前置概念卡 · ${escHtml(node.chapterTitle || '')}</div>
          ${renderHandoutConceptCardHtml(data.conceptCard)}
        </div>
      `;

      const recitHtml = recits.length ? `
        <div class="art-handout-part" style="margin-bottom:12px; background:#F0FDF4; border-color:#BBF7D0;">
          <div class="art-handout-part-title">📚 本考点关联高密度必背清单（${recits.length} 条）</div>
          ${renderHandoutRecitationHtml(recits, 'teacher')}
        </div>
      ` : '';

      const questionsHtml = qs.length ? qs.map((q, idx) => {
        const qHydrated = { ...q, subjectKey: q.subjectKey || node.subjectKey };
        const richPanel = window.MingshiDeepStudy?.renderQuestionPanel
          ? window.MingshiDeepStudy.renderQuestionPanel(qHydrated, 'art_study')
          : renderHandoutQuestionHtml(qHydrated, idx, 'teacher');
        const svgHtml = (!window.MingshiDeepStudy?.renderQuestionPanel ? '' : ((q.svgDiagram && String(q.svgDiagram).trim().startsWith('<svg')) ? `<div class="art-q-svg" style="margin:6px 0; max-width:340px;">${q.svgDiagram}</div>` : ''));
        return `
          <div style="border:1px solid #CBD5E1; border-radius:10px; padding:12px; margin-bottom:12px; background:#FFFFFF;">
            <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:8px;">
              <strong>📝 题库母题 ${idx + 1} / ${qs.length}（${escHtml(q.difficulty || '核心')}）</strong>
              <span class="badge badge-navy">${escHtml(formatFriendlyQuestionBadge(q))}</span>
            </div>
            <div style="white-space:pre-wrap; font-size:13.5px; margin-bottom:8px;">${escHtml(q.stem || '')}</div>
            ${svgHtml}
            ${richPanel}
          </div>
        `;
      }).join('') : `
        <div class="notice-box" style="margin:0;">该考点暂未检索到完整配图母题，请结合上方《零基础前置概念卡》与背诵清单进行课堂破题。</div>
      `;

      body.innerHTML = `
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap; margin-bottom:10px;">
          <span style="font-size:12.5px; color:var(--muted);">所属章节：${escHtml(node.chapterTitle || '--')} ｜ 检索到 ${qs.length} 道代表母题</span>
          <div style="display:flex; gap:6px; flex-wrap:wrap; align-items:center;">
            <button type="button" class="btn btn-outline btn-sm" data-art-deep-print="1">🖨️ 打印本考点讲义</button>
            <button type="button" class="btn btn-outline btn-sm" data-art-deep-docx="1">📄 导出 Word (.docx)</button>
            <button type="button" class="btn btn-primary btn-sm" data-art-row-handout="${escHtml(cleanId)}">⚡ 立即生成本考点《靶向消灯讲义与过关卷》</button>
          </div>
        </div>
        ${conceptHtml}
        ${recitHtml}
        ${questionsHtml}
      `;
      renderMath(body);
    } catch (err) {
      body.innerHTML = `<div class="notice-box" style="margin:0; color:var(--red);">读取考点精讲失败：${escHtml(err.message)}</div>`;
    }
  }

  async function openTargetedHandoutModal({ nodeIds = [], taskId = '', slotId = '', subjectKey = '', title = '', triggerBtn = null } = {}) {
    if (!artState.profile?.profileId) {
      showToast('请先生成或加载一位学生的冲刺档案');
      return;
    }
    const modal = $('artTargetedHandoutModalBackdrop');
    const body = $('artTargetedHandoutBody');
    const titleEl = $('artTargetedHandoutTitle');
    const subEl = $('artTargetedHandoutSub');
    if (!modal || !body) return;

    if (titleEl) titleEl.textContent = `📖 ${title || '正在生成《考点靶向消灯讲义与过关卷》'}...`;
    if (subEl) subEl.textContent = '零 AI 消耗 · 正在从 D1 题库装配【概念卡 + 精讲母题 + 同型变式 + 挖空默写】四段式讲义...';
    body.innerHTML = `<div style="padding:24px; text-align:center; color:var(--muted);">⏳ 正在实时组卷与抽取双轨背诵卡，请稍候...</div>`;
    modal.classList.remove('hidden');

    const origText = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) { triggerBtn.disabled = true; triggerBtn.textContent = '生成讲义中...'; }

    try {
      const res = await apiCall('/api/v1/art-sprint/targeted-handout/generate', {
        method: 'POST',
        body: {
          profileId: artState.profile.profileId,
          nodeIds: Array.isArray(nodeIds) ? nodeIds : [],
          taskId,
          slotId,
          subjectKey,
          title
        }
      });
      const handout = res?.handout;
      if (!handout || !Array.isArray(handout.nodes)) {
        throw new Error('讲义返回结构异常');
      }
      artState.targetedHandout = handout;
      artState.handoutEdition = 'student';
      const verifyInit = {};
      handout.nodes.forEach(n => {
        verifyInit[n.nodeId] = {
          checked: n.currentLight !== 'green',
          variantPassed: true,
          recitationPassed: true
        };
      });
      artState.handoutVerifyState = verifyInit;
      renderTargetedHandoutModal();
    } catch (err) {
      body.innerHTML = `<div class="notice-box" style="margin:0; color:var(--red);">生成讲义失败：${escHtml(err.message)}</div>`;
    } finally {
      if (triggerBtn) { triggerBtn.disabled = false; triggerBtn.textContent = origText; }
    }
  }

  function renderTargetedHandoutModal() {
    const h = artState.targetedHandout;
    const body = $('artTargetedHandoutBody');
    if (!h || !body) return;

    const edition = artState.handoutEdition || 'student';
    const isTeacher = edition === 'teacher';
    if ($('artTargetedHandoutTitle')) $('artTargetedHandoutTitle').textContent = h.title || '📖 考点靶向消灯讲义与过关卷';
    if ($('artTargetedHandoutSub')) {
      $('artTargetedHandoutSub').textContent = `${h.subtitle || ''} ｜ 当前视图：${isTeacher ? '老师全解备课版（含解题通法、答案与消灯验收核对表）' : '学生空白过关版（隐去答案与解析，含手写演算留白与挖空默写）'}`;
    }
    document.querySelectorAll('[data-art-handout-edition]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.artHandoutEdition === edition);
    });

    const nodesHtml = (h.nodes || []).map((n, nIdx) => {
      const badgeCls = ['green', 'yellow', 'red', 'gray'].includes(n.currentLight) ? n.currentLight : 'yellow';
      return `
        <div class="art-handout-node-card">
          <div class="art-handout-node-head">
            <div>
              <strong style="font-size:15px; color:var(--primary);">
                考点 ${nIdx + 1}：${escHtml(n.lightIcon || '🟡')} ${escHtml(n.subjectLabel || '')} · ${escHtml(n.nodeTitle || '')}
              </strong>
              <div style="font-size:12px; color:var(--muted); margin-top:2px;">
                章节：${escHtml(n.chapterTitle || '--')} ｜ 排期：${escHtml(n.plannedSlotLabel || '自主攻克')}
              </div>
            </div>
            <span class="art-lt-badge ${badgeCls}">${escHtml(n.strategyTag || '强化抢分')}</span>
          </div>

          <div class="art-handout-part">
            <div class="art-handout-part-title">① 零基础前置概念卡</div>
            ${renderHandoutConceptCardHtml(n.conceptCard)}
          </div>

          <div class="art-handout-part">
            <div class="art-handout-part-title">② 老师当堂精讲母题（${(n.lectureExamples || []).length} 题 · 低难度入门/中档必拿分）</div>
            ${(n.lectureExamples || []).length
              ? n.lectureExamples.map((q, i) => renderHandoutQuestionHtml(q, i, edition)).join('')
              : `<div style="font-size:12.5px; color:var(--muted);">该考点暂未检索到完整精讲母题，可先由老师结合概念卡口述举例。</div>`}
          </div>

          <div class="art-handout-part">
            <div class="art-handout-part-title">③ 同型变式过关练习（${(n.variantDrills || []).length} 题 · 与精讲母题不重复）</div>
            ${(n.variantDrills || []).length
              ? n.variantDrills.map((q, i) => renderHandoutQuestionHtml(q, i, edition)).join('')
              : `<div style="font-size:12.5px; color:var(--muted);">当前题库暂无更多同节点不重复变式题，课堂以精讲母题重做巩固。</div>`}
          </div>

          <div class="art-handout-part">
            <div class="art-handout-part-title">④ 双轨背诵与挖空默写条（${(n.recitationItems || []).length} 条）</div>
            ${renderHandoutRecitationHtml(n.recitationItems || [], edition)}
          </div>
        </div>
      `;
    }).join('');

    const verifyHtml = isTeacher ? `
      <div class="art-handout-verify-box">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:10px; flex-wrap:wrap; margin-bottom:10px;">
          <div>
            <strong style="font-size:14.5px; color:#166534;">✅ 【消灯过关验收核对表】双向即时联动总表</strong>
            <div style="font-size:12px; color:#15803D; margin-top:2px;">面授当堂确认变式练习与背诵默写双项过关后，点击下方按钮即可将这些考点一键消为 🟢 绿灯并实时跃升预计高考总分！</div>
          </div>
          <button type="button" id="artHandoutConfirmClearBtn" class="btn btn-primary btn-sm">🟢 一键确认勾选节点消灯</button>
        </div>
        <div class="art-lt-table-wrap">
          <table class="art-lt-table" style="min-width:520px;">
            <thead>
              <tr>
                <th style="width:66px; text-align:center;">本次消灯</th>
                <th>学科 · 考点名称</th>
                <th style="width:94px;">当前状态</th>
                <th style="width:110px; text-align:center;">变式过关</th>
                <th style="width:110px; text-align:center;">背诵过关</th>
              </tr>
            </thead>
            <tbody>
              ${(h.nodes || []).map(n => {
                const st = artState.handoutVerifyState[n.nodeId] || { checked: n.currentLight !== 'green', variantPassed: true, recitationPassed: true };
                const alreadyGreen = n.currentLight === 'green';
                return `
                  <tr>
                    <td style="text-align:center;">
                      <input type="checkbox" data-art-verify-node="${escHtml(n.nodeId)}" ${st.checked ? 'checked' : ''} ${alreadyGreen ? 'disabled' : ''} />
                    </td>
                    <td><strong>${escHtml(n.subjectLabel || '')} · ${escHtml(n.nodeTitle || '')}</strong></td>
                    <td><span class="art-lt-badge ${alreadyGreen ? 'green' : n.currentLight}">${escHtml(n.lightIcon || '')} ${escHtml(n.strategyTag || '')}</span></td>
                    <td style="text-align:center;">
                      <input type="checkbox" data-art-verify-var="${escHtml(n.nodeId)}" ${st.variantPassed ? 'checked' : ''} ${alreadyGreen ? 'disabled' : ''} /> 过关
                    </td>
                    <td style="text-align:center;">
                      <input type="checkbox" data-art-verify-recit="${escHtml(n.nodeId)}" ${st.recitationPassed ? 'checked' : ''} ${alreadyGreen ? 'disabled' : ''} /> 过关
                    </td>
                  </tr>
                `;
              }).join('')}
            </tbody>
          </table>
        </div>
      </div>
    ` : '';

    body.innerHTML = nodesHtml + verifyHtml;
    renderMath(body);
  }

  async function submitHandoutClearNodes() {
    const pid = artState.profile?.profileId || '';
    const h = artState.targetedHandout;
    if (!pid || !h || !Array.isArray(h.nodes)) return;

    const toClearIds = h.nodes
      .filter(n => {
        if (n.currentLight === 'green') return false;
        const st = artState.handoutVerifyState[n.nodeId];
        return Boolean(st && st.checked && st.variantPassed && st.recitationPassed);
      })
      .map(n => n.nodeId);

    if (!toClearIds.length) {
      showToast('请至少勾选 1 个非绿灯考点，并确保「变式过关」与「背诵过关」均已达标');
      return;
    }

    const btn = $('artHandoutConfirmClearBtn');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '消灯同步中...'; }

    try {
      const res = await apiCall('/api/v1/art-sprint/light-table/clear-nodes', {
        method: 'POST',
        body: {
          profileId: pid,
          nodeIds: toClearIds,
          variantPassed: true,
          recitationPassed: true
        }
      });
      if (res.profile) artState.profile = res.profile;
      if (res.summary) {
        artState.lightSummary = res.summary;
        artState.lightSummaryProfileId = pid;
      }
      syncLightStateFromPayload(res, { refreshExpanded: true });

      const todayIso = todayShanghaiIso();
      const clearedSet = new Set(toClearIds);
      h.nodes = h.nodes.map(n => {
        if (!clearedSet.has(n.nodeId)) return n;
        if (artState.handoutVerifyState[n.nodeId]) artState.handoutVerifyState[n.nodeId].checked = false;
        return {
          ...n,
          currentLight: 'green',
          lightIcon: '🟢',
          strategyTag: '巩固保分',
          clearedAt: todayIso
        };
      });

      renderTargetedHandoutModal();
      renderWorkbenchState();
      if (artState.activeTask?.taskId) {
        await selectDayTask(artState.activeTask.taskId);
      }
      loadHomeOverallProgress({ profileId: pid }).catch(() => null);
      const nextExp = res.summary?.currentExpectedScore ?? artState.lightSummary?.currentExpectedScore ?? '--';
      showToast(`🟢 已正式确认 ${res.clearedCount || toClearIds.length} 个考点消为绿灯！实时预期高考总分已同步跃升至 ${nextExp} 分！`, 4200);
    } catch (err) {
      showToast(`消灯提交失败：${err.message}`, 3600);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  // ==================== 📖 不会做？先学深度解析（零 AI 瞬时加载 + 查解析记录 + 微笔记一键收藏） ====================
  function patchViewedStudyBadges(qId) {
    if (!qId) return;
    document.querySelectorAll(`[data-art-qid="${CSS.escape(qId)}"]`).forEach(card => {
      const existing = card.querySelector('.art-viewed-badge');
      if (existing) return;
      const head = card.querySelector('.art-print-q-head > div') || card.querySelector('div > div');
      if (head) {
        const badge = document.createElement('span');
        badge.className = card.closest('#artPrintSheet') ? 'art-viewed-badge no-print' : 'art-viewed-badge';
        badge.textContent = '👁️ 已查解析';
        badge.title = '已查看本题深度解析';
        head.appendChild(badge);
      }
    });
    renderGradingChips();
  }

  async function openDeepStudyModal(qId, explicitTaskId = '', { fromLibrary = false } = {}) {
    if (!qId) return;
    const modal = $('artDeepStudyModalBackdrop');
    const body = $('artDeepStudyBody');
    const titleEl = $('artDeepStudyTitle');
    if (!modal || !body) return;

    artState.deepStudyQuestion = null;
    artState.deepStudyNodeData = null;
    toggleDeepStudyPrintPicker(false);
    if (titleEl) titleEl.textContent = '📖 正在零额度瞬时读取深度解析...';
    body.innerHTML = '<div class="notice-box" style="margin:0;">正在从 D1 题库与教研精讲库读取完整解析（0 AI 额度消耗）...</div>';
    modal.classList.remove('hidden');

    const tid = fromLibrary ? '' : explicitTaskId || artState.packetDraft?.task?.taskId || artState.activeTask?.taskId || '';
    const pid = fromLibrary ? '' : artState.profile?.profileId || '';

    try {
      const qs = new URLSearchParams({ qId });
      if (tid) qs.set('taskId', tid);
      if (pid) qs.set('profileId', pid);
      const res = await apiCall(`/api/v1/art-sprint/question-study?${qs.toString()}`);
      const q = res.question;
      if (!q) throw new Error('未返回题目解析数据');
      artState.deepStudyQuestion = q;
      $('artDeepPrintBtn')?.classList.toggle('hidden', Boolean(res.trial));
      $('artDeepExportDocxBtn')?.classList.toggle('hidden', Boolean(res.trial));

      if (Array.isArray(res.viewedStudyQIds)) {
        if (!tid || tid === artState.activeTask?.taskId) {
          artState.viewedStudySet = new Set([...artState.viewedStudySet, ...res.viewedStudyQIds, qId]);
        }
        if (artState.packetDraft && (!tid || artState.packetDraft.task?.taskId === tid)) {
          artState.packetDraft.viewedStudyQIds = res.viewedStudyQIds;
          artState.packetDraft.viewedStudyLog = res.viewedStudyLog || artState.packetDraft.viewedStudyLog || {};
        }
      } else {
        artState.viewedStudySet.add(qId);
      }
      patchViewedStudyBadges(qId);

      if (titleEl) {
        titleEl.textContent = `📖 ${q.subjectLabel || ''} · ${q.manualNodeTitle || q.questionType || '题目深度解析精学课堂'}`;
      }

      const richPanelHtml = window.MingshiDeepStudy?.renderQuestionPanel
        ? window.MingshiDeepStudy.renderQuestionPanel(q, 'art_study')
        : '';
      const processFigure = window.MingshiV2NineDimensions?.renderProcessFigure?.(q.processFigure);

      const panelHasSvg = Boolean(richPanelHtml && /<svg[\s>]/i.test(richPanelHtml));
      const optsHtml = Array.isArray(q.options) && q.options.length
        ? `<div class="art-print-q-opts" style="margin-top:8px;">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>`
        : '';
      const svgHtml = (!panelHasSvg && q.diagramSvg) ? `<div class="art-print-svg-box">${q.diagramSvg}</div>` : '';
      const imgHtml = q.imageUrl ? `<div style="margin-top:8px;"><img src="${escHtml(q.imageUrl)}" alt="题目配图" style="max-width:100%; border-radius:8px; border:1px solid #DCE5EE;"></div>` : '';

      const fallbackHtml = richPanelHtml ? '' : `
        <div class="art-pkt-deep-box" style="margin-top:12px; font-size:13.5px; line-height:1.7;">
          <div style="font-weight:700; color:var(--primary); margin-bottom:8px;">📖 原生解题精析（零额度直出）</div>
          ${q.answer ? `<div style="background:#F0FDF4; border:1px solid #BBF7D0; padding:8px 10px; border-radius:8px; margin-bottom:8px; color:#166534;"><strong>【参考答案】</strong><div style="white-space:pre-wrap; margin-top:4px;">${escHtml(sanitizeBrokenLatexTextClient(q.answer, { mode: 'display' }))}</div></div>` : ''}
          ${q.analysis ? `<div style="background:#FFFFFF; border:1px solid #E2E8F0; padding:10px 12px; border-radius:8px; color:#1E293B;"><strong>【名师思路剖析与易错点拨】</strong><div style="white-space:pre-wrap; margin-top:4px;">${escHtml(sanitizeBrokenLatexTextClient(q.analysis, { mode: 'display' }))}</div></div>` : '<div class="notice-box" style="margin:0;">该自定义题/简题暂未附带文字解析，可参考上方答案并联系 1 对 1 授课老师拓展。</div>'}
        </div>
      `;

      body.innerHTML = `
        ${window.MrxuTrialAccess?.badge(res.trial) || ''}
        <div data-art-subject="${escHtml(q.subjectKey || 'cn')}" data-art-qid="${escHtml(q.qId || '')}">
          <div style="background:#F8FAFC; border:1px solid #DCE5EE; border-left:4px solid var(--primary); border-radius:10px; padding:12px 14px; margin-bottom:14px;">
            <div style="display:flex; align-items:center; flex-wrap:wrap; gap:6px; margin-bottom:8px;">
              <span class="badge badge-navy">${escHtml(q.subjectLabel || '')}</span>
              <span class="badge badge-green">${escHtml(q.difficulty || '基础')}</span>
              <span class="badge badge-gold">${escHtml(q.questionType || '精选')}</span>
              ${q.manualNodeTitle ? `<span style="font-size:12.5px; color:var(--muted);">${escHtml(q.manualNodeTitle)}</span>` : ''}
            </div>
            <div class="art-print-q-stem" style="font-size:14.5px; line-height:1.7;">${escHtml(sanitizeBrokenLatexTextClient(q.stem || '', { mode: 'display' }))}</div>
            ${optsHtml}
            ${svgHtml}
            ${imgHtml}
          </div>
          ${richPanelHtml || fallbackHtml}
          ${processFigure || ''}
        </div>
      `;
      renderMath(body);
    } catch (err) {
      if (window.MrxuTrialAccess?.openForError(err, { trackBand: 'art' })) {
        modal.classList.add('hidden');
        return;
      }
      body.innerHTML = `<div class="notice-box warn">读取深度解析失败：${escHtml(err.message)}</div>`;
    }
  }

  function buildMicroNotePayloadForQuestion(q, customOverride = null) {
    const member = getWorkspaceMemberInfo();
    const subj = customOverride?.subjectKey || q?.subjectKey || 'math';
    const subjLabel = SUBJECT_LABELS[subj] || q?.subjectLabel || subj;
    const ms = q?.mathStudy && typeof q.mathStudy === 'object' ? q.mathStudy : null;
    const d1 = ms?.dim1_prerequisites || {};
    const d3 = ms?.dim3_motherModel || ms?.dim2_motherModel || {};
    const d6 = ms?.dim6_trapsAndChecks || ms?.dim5_trapsAndChecks || {};
    const d9 = ms?.dim9_masterNote || {};

    const title = customOverride?.title
      || d9.noteTitle
      || `${subjLabel} · ${q?.manualNodeTitle || q?.questionType || '题目深度解析微笔记'}`;

    let md = customOverride?.contentMarkdown || '';
    if (!md && q) {
      const parts = [];
      if (d9.noteMarkdown) {
        parts.push(String(d9.noteMarkdown).trim());
      } else if (d9.coreModel || d9.goldenFormulas || d9.pitfallMnemonic) {
        if (d9.coreModel) parts.push(`【核心模型】${String(d9.coreModel).trim()}`);
        if (d9.goldenFormulas) parts.push(`【黄金公式/通法】${String(d9.goldenFormulas).trim()}`);
        if (d9.pitfallMnemonic) parts.push(`【考场避坑口诀】${String(d9.pitfallMnemonic).trim()}`);
      }
      if (Array.isArray(d1.formulas) && d1.formulas.length) {
        const fLines = d1.formulas.slice(0, 3).map(f => [f.name, f.formula, f.whenToUse ? `何时用：${f.whenToUse}` : ''].filter(Boolean).join(' ｜ ')).filter(Boolean);
        if (fLines.length) parts.push(`【第1维 前置公式】\n${fLines.join('\n')}`);
      }
      if (d3.modelName || d3.mnemonic) {
        parts.push(`【第3维 核心母模】\n${[d3.modelName, d3.mnemonic].filter(Boolean).join('\n')}`);
      }
      if (Array.isArray(d6.traps) && d6.traps.length) {
        const tLines = d6.traps.map(tr => {
          if (typeof tr === 'string') return tr.trim();
          if (!tr || typeof tr !== 'object') return '';
          return [
            String(tr.trapTitle || tr.trap || tr.title || '').trim(),
            String(tr.wrongReason || tr.reason || '').trim(),
            String(tr.selfCheckAction || tr.avoid || tr.fix || '').trim()
          ].filter(Boolean).join(' ｜ ');
        }).filter(Boolean);
        if (tLines.length) parts.push(`【第6维 易错预警】\n${tLines.join('\n')}`);
      }
      if (d6.examChecklistMnemonic) parts.push(`【考场自检口诀】${String(d6.examChecklistMnemonic).trim()}`);
      if (!parts.length && q.stem) parts.push(`【题干】\n${q.stem.slice(0, 500)}`);
      if (q.answer) parts.push(`【参考答案】\n${String(q.answer).slice(0, 500)}`);
      if (!ms && q.analysis) parts.push(`【解析要点】\n${String(q.analysis).slice(0, 800)}`);
      md = parts.filter(Boolean).join('\n\n');
    }

    return {
      studentId: member?.studentId || '',
      guestId: getOrCreateGuestId(),
      subjectKey: subj,
      sourceQuestionId: customOverride?.sourceQuestionId || q?.qId || '',
      title,
      contentMarkdown: md || title,
      contentJson: customOverride?.contentJson || {
        qId: q?.qId || '',
        manualNodeTitle: q?.manualNodeTitle || '',
        difficulty: q?.difficulty || '',
        mathMasterNote: (d9.noteTitle || d9.coreModel || d9.goldenFormulas || d9.noteMarkdown) ? d9 : undefined
      }
    };
  }

  async function saveCurrentDeepStudyMicroNote(customOverride = null, triggerBtn = null) {
    const q = artState.deepStudyQuestion;
    if (!q && !customOverride) {
      showToast('请先打开一道题目的深度解析');
      return;
    }
    const payload = buildMicroNotePayloadForQuestion(q, customOverride);
    const btn = triggerBtn || $('artDeepSaveNoteBtn');
    const orig = btn ? btn.textContent : '';
    if (btn) { btn.disabled = true; btn.textContent = '收藏写入中...'; }
    try {
      const res = await apiCall('/api/v1/art-sprint/question-study/save-note', {
        method: 'POST',
        body: payload
      });
      if (res.duplicate) {
        showToast('📌 该知识点微笔记已存在，已跳过重复收藏', 3200);
      } else {
        showToast('📌 已将本题 9维微笔记收藏到个人笔记库！', 3400);
      }
    } catch (err) {
      showToast(`收藏微笔记失败：${err.message}`, 3400);
    } finally {
      if (btn) { btn.disabled = false; btn.textContent = orig; }
    }
  }

  async function quickSaveMicroNoteForQId(qId, triggerBtn = null) {
    if (!qId) return;
    const orig = triggerBtn ? triggerBtn.textContent : '';
    if (triggerBtn) { triggerBtn.disabled = true; triggerBtn.textContent = '收藏中...'; }
    try {
      let targetQ = artState.deepStudyQuestion?.qId === qId ? artState.deepStudyQuestion : null;
      if (!targetQ) {
        const tid = artState.packetDraft?.task?.taskId || artState.activeTask?.taskId || '';
        const pid = artState.profile?.profileId || '';
        const qs = new URLSearchParams({ qId });
        if (tid) qs.set('taskId', tid);
        if (pid) qs.set('profileId', pid);
        const res = await apiCall(`/api/v1/art-sprint/question-study?${qs.toString()}`);
        targetQ = res.question;
        if (Array.isArray(res.viewedStudyQIds)) {
          artState.viewedStudySet = new Set([...artState.viewedStudySet, ...res.viewedStudyQIds, qId]);
          patchViewedStudyBadges(qId);
        }
      }
      if (!targetQ) throw new Error('未读取到题目微笔记数据');
      artState.deepStudyQuestion = targetQ;
      await saveCurrentDeepStudyMicroNote(null, triggerBtn);
    } catch (err) {
      showToast(`收藏失败：${err.message}`, 3400);
    } finally {
      if (triggerBtn && triggerBtn.textContent === '收藏中...') {
        triggerBtn.disabled = false;
        triggerBtn.textContent = orig;
      }
    }
  }

  // ==================== 通用鼠标划词【加入明日背诵】浮窗引擎 ====================
  function inferSubjectFromSelectionElement(anchorEl) {
    if (!anchorEl) return { subjectKey: 'cn', sourceQId: '' };
    const artCard = anchorEl.closest?.('[data-art-subject]');
    if (artCard) {
      return { subjectKey: artCard.dataset.artSubject || 'cn', sourceQId: artCard.dataset.artQid || '' };
    }
    const mathEl = anchorEl.closest?.('[data-math-ctx], .math-study-panel');
    if (mathEl) return { subjectKey: 'math', sourceQId: '' };
    const polEl = anchorEl.closest?.('[data-pol-ctx]');
    if (polEl) return { subjectKey: 'politics', sourceQId: '' };
    const histEl = anchorEl.closest?.('[data-hist-ctx], .hist-study-card');
    if (histEl) return { subjectKey: 'hist', sourceQId: '' };
    const enEl = anchorEl.closest?.('.en-study-panel, [data-en-section]');
    if (enEl) return { subjectKey: 'en', sourceQId: '' };
    return { subjectKey: 'cn', sourceQId: '' };
  }

  function hideArtSelectionPopover() {
    artState.pendingSelection = null;
    $('artSelectionPopover')?.classList.add('hidden');
  }

  function updateArtSelectionPopover() {
    const pop = $('artSelectionPopover');
    if (!pop) return;
    const sel = window.getSelection();
    if (!sel || sel.isCollapsed || !sel.rangeCount) {
      hideArtSelectionPopover();
      return;
    }
    const text = String(sel.toString() || '').replace(/\s+/g, ' ').trim();
    if (text.length < 2 || text.length > 280) {
      hideArtSelectionPopover();
      return;
    }
    const range = sel.getRangeAt(0);
    const anchor = range.commonAncestorContainer?.nodeType === 1
      ? range.commonAncestorContainer
      : range.commonAncestorContainer?.parentElement;
    const allowedContainer = anchor?.closest?.(
      '.math-study-panel, .hist-study-card, .en-study-panel, #artPrintSheet, #artMockPrintSheet, .art-prep-card, .art-recit-item, #nodeBankQuestionsBody, #artDeepStudyBody, .art-pkt-q-card, .art-pkt-recit-row'
    );
    if (!allowedContainer) {
      hideArtSelectionPopover();
      return;
    }
    const rect = range.getBoundingClientRect();
    if (!rect || (!rect.width && !rect.height)) {
      hideArtSelectionPopover();
      return;
    }

    const inferred = inferSubjectFromSelectionElement(anchor);
    artState.pendingSelection = { text, ...inferred };

    // 浮在选区下方偏左，与英语上方【摘录到笔记】浮窗自然错开互不遮挡
    const topPos = Math.min(window.innerHeight - 44, rect.bottom + 8);
    const leftPos = Math.max(12, Math.min(window.innerWidth - 160, rect.left + Math.min(60, rect.width / 2)));
    pop.style.top = `${Math.round(topPos)}px`;
    pop.style.left = `${Math.round(leftPos)}px`;
    pop.classList.remove('hidden');
  }

  async function saveHighlightedToTomorrow(subjectKey, selectedText, sourceQId = '') {
    const mem = getWorkspaceMemberInfo();
    const guestId = getOrCreateGuestId();
    const res = await apiCall('/api/v1/art-sprint/recitation/highlight-add', {
      method: 'POST',
      body: {
        profileId: artState.profile?.profileId || '',
        guestId,
        studentId: getSessionAccessCode() ? mem.studentId : '',
        subjectKey,
        selectedText,
        sourceQId
      }
    });
    if (artState.activeTab === 'recitation' && artState.profile) {
      await loadRecitationTab();
    }
    showToast(`🧠 已加入【明日背诵清单】(${SUBJECT_LABELS[subjectKey] || subjectKey})！`, 3000);
    return res;
  }

  // ==================== 独立页四：九维学母题，胜过好老师 ====================
  function renderMotherOverview() {
    artState.motherBank.mode = 'overview';
    $('artMotherOverviewView')?.classList.remove('hidden');
    $('artMotherSubjectBankView')?.classList.add('hidden');
    syncTopBarForPage('mother_bank');
  }

  function renderMotherQuickSubjTabs() {
    const el = $('artMotherQuickSubjTabs');
    if (!el) return;
    const cur = artState.motherBank.subjectKey || 'math';
    const subjs = [
      { key: 'cn', label: '语文' },
      { key: 'math', label: '数学' },
      { key: 'en', label: '英语' },
      { key: 'politics', label: '政治' },
      { key: 'hist', label: '历史' },
      { key: 'geo', label: '地理' }
    ];
    el.innerHTML = subjs.map(s =>
      `<button type="button" class="art-qdiag-tab${cur === s.key ? ' active' : ''}" data-mother-quick-subj="${s.key}">${s.label}</button>`
    ).join('');
  }

  function getMotherTypeOptionsForSubject(subjectKey = 'math') {
    const sk = String(subjectKey || 'math').toLowerCase();
    if (sk === 'en') {
      return [
        { value: 'all', label: '全部题型' },
        { value: '阅读理解', label: '阅读理解' },
        { value: '七选五', label: '七选五' },
        { value: '完形填空', label: '完形填空' },
        { value: '语法填空', label: '语法填空' },
        { value: '应用文写作', label: '应用文写作' },
        { value: '读后续写', label: '读后续写' }
      ];
    }
    if (sk === 'hist' || sk === 'geo' || sk === 'politics') {
      return [
        { value: 'all', label: '全部题型' },
        { value: '选择', label: '选择题' },
        { value: '非选择题', label: '非选择题' }
      ];
    }
    return [
      { value: 'all', label: '全部题型' },
      { value: '选择', label: '选择题' },
      { value: '填空', label: '填空题' },
      { value: '大题', label: '解答/大题' }
    ];
  }

  function renderMotherTypeOptions(subjectKey = 'math', selectedVal = 'all') {
    const sel = $('artMotherTypeSelect');
    if (!sel) return 'all';
    const opts = getMotherTypeOptionsForSubject(subjectKey);
    sel.innerHTML = opts.map(o => `<option value="${escHtml(o.value)}">${escHtml(o.label)}</option>`).join('');
    const normalized = opts.some(o => o.value === selectedVal) ? selectedVal : 'all';
    sel.value = normalized;
    return normalized;
  }

  async function openMotherSubjectBank(subjectKey = 'math') {
    const mb = artState.motherBank;
    mb.mode = 'subject';
    mb.subjectKey = SUBJECT_LABELS[subjectKey] ? subjectKey : 'math';
    mb.chapterId = 'all';
    mb.difficulty = 'all';
    mb.qtype = 'all';
    mb.keyword = '';
    mb.page = 1;
    mb.expandAll = false;
    $('artMotherOverviewView')?.classList.add('hidden');
    $('artMotherSubjectBankView')?.classList.remove('hidden');
    syncTopBarForPage('mother_bank');
    if ($('artMotherDiffSelect')) $('artMotherDiffSelect').value = 'all';
    renderMotherTypeOptions(mb.subjectKey, 'all');
    if ($('artMotherSearchInput')) $('artMotherSearchInput').value = '';
    if ($('artMotherToggleAllAnsBtn')) $('artMotherToggleAllAnsBtn').textContent = '📖 展开本页全部多维解析';
    renderMotherQuickSubjTabs();
    await loadMotherBankPage(1, { refreshChapters: true });
  }

  async function loadMotherBankPage(page = 1, { refreshChapters = false } = {}) {
    const mb = artState.motherBank;
    mb.page = Math.max(1, Number(page || 1));
    mb.loading = true;
    const listEl = $('artMotherQuestionsList');
    const statusEl = $('artMotherBankStatusBar');
    if (statusEl) statusEl.textContent = `正在从云端加载【${SUBJECT_LABELS[mb.subjectKey] || mb.subjectKey}】母题多维解析库...`;
    if (listEl) listEl.innerHTML = '<div class="notice-box">⏳ 正在读取真题母题与多维精讲...</div>';

    try {
      const qs = new URLSearchParams({
        subjectKey: mb.subjectKey || 'math',
        chapterId: mb.chapterId || 'all',
        difficulty: mb.difficulty || 'all',
        qtype: mb.qtype || 'all',
        keyword: (mb.keyword || '').trim(),
        page: String(mb.page),
        pageSize: String(mb.pageSize || 10)
      });
      const res = await apiCall(`/api/v1/art-sprint/mother-bank?${qs.toString()}`);
      mb.items = Array.isArray(res?.items) ? res.items : [];
      mb.total = Number(res?.total || 0);
      mb.page = Number(res?.page || 1);
      mb.totalPages = Math.max(1, Number(res?.totalPages || 1));
      mb.previewOnly = Boolean(res?.previewOnly || res?.isGuest);
      if (refreshChapters || !mb.chapters.length) {
        mb.chapters = Array.isArray(res?.chapters) ? res.chapters : [];
        const chapSel = $('artMotherChapterSelect');
        if (chapSel) {
          chapSel.innerHTML = `<option value="all">全部章节目录（共 ${mb.chapters.length} 章）</option>` +
            mb.chapters.map(c => `<option value="${escHtml(c.chapterId)}"${mb.chapterId === c.chapterId ? ' selected' : ''}>${escHtml(c.chapterTitle)}</option>`).join('');
        }
      }
      renderMotherSubjectBank();
    } catch (err) {
      if (listEl) listEl.innerHTML = `<div class="notice-box warn">读取母题库失败：${escHtml(err.message)}</div>`;
    } finally {
      mb.loading = false;
    }
  }

  function renderMotherSubjectBank() {
    const mb = artState.motherBank;
    const statusEl = $('artMotherBankStatusBar');
    const listEl = $('artMotherQuestionsList');
    const pagEl = $('artMotherPaginationBar');
    if (!listEl) return;

    const subjLabel = SUBJECT_LABELS[mb.subjectKey] || mb.subjectKey;
    $('artMotherToggleAllAnsBtn')?.classList.toggle('hidden', mb.previewOnly);
    if (statusEl) {
      statusEl.innerHTML = `📚 <strong>${escHtml(subjLabel)} · 九维母题解析库</strong> ｜ 共检索到 <strong>${mb.total}</strong> 道精选母题（第 ${mb.page} / ${mb.totalPages} 页 · 每页 ${mb.pageSize} 题）`;
    }

    if (!mb.items.length) {
      listEl.innerHTML = '<div class="notice-box">当前筛选条件下暂无匹配母题，请尝试切换章节或清空关键词筛选。</div>';
      if (pagEl) pagEl.innerHTML = '';
      return;
    }

    const baseSeq = (mb.page - 1) * mb.pageSize;
    listEl.innerHTML = mb.items.map((q, idx) => {
      const seq = Number(q.globalIndex || (baseSeq + idx + 1));
      const previewOnly = mb.previewOnly || q.previewOnly || q.locked === true;
      const ctxKey = `mb_${mb.page}_${idx}`;
      const richPanel = !previewOnly && window.MingshiDeepStudy?.renderQuestionPanel
        ? window.MingshiDeepStudy.renderQuestionPanel(q, ctxKey)
        : '';
      const isEn = String(q.subjectKey || '').toLowerCase() === 'en';
      const optsHtml = Array.isArray(q.options) && q.options.length
        ? `<div class="art-print-q-opts" style="margin-top:8px;">${q.options.map(op => `<div>${escHtml(String(op))}</div>`).join('')}</div>`
        : '';
      const panelHasSvg = Boolean(richPanel && /<svg[\s>]/i.test(richPanel));
      const safeSvg = !panelHasSvg ? (q.diagramSvg || '') : '';
      const imgHtml = q.imageUrl
        ? `<div style="margin-top:8px;"><img src="${escHtml(q.imageUrl)}" alt="题目配图" style="max-width:100%; border-radius:8px; border:1px solid #DCE5EE;"></div>`
        : '';
      const stemHtml = (!previewOnly && isEn && window.MingshiDeepStudy?.renderEnglishStemHtml)
        ? window.MingshiDeepStudy.renderEnglishStemHtml(q, ctxKey, { safeSvg, imgHtml, fallbackOptsHtml: optsHtml })
        : `
          <div class="art-print-q-stem" style="font-size:14px; line-height:1.7; white-space:pre-wrap;">${escHtml(sanitizeBrokenLatexTextClient(q.stem || '', { mode: 'display' }))}</div>
          ${safeSvg ? `<div class="art-print-svg-box">${safeSvg}</div>` : ''}
          ${imgHtml}
          ${optsHtml}
        `;

      const fallbackPanel = previewOnly ? '' : richPanel || `
        <div style="margin-top:8px; padding:10px 12px; background:#F8FAFC; border:1px solid #E2E8F0; border-radius:8px; line-height:1.7;">
          ${q.answer ? `<div style="margin-bottom:6px; color:#166534;"><strong>【参考答案】</strong><div>${window.MingshiDeepStudy?.renderQuestionAnswer ? window.MingshiDeepStudy.renderQuestionAnswer(q.answer) : escHtml(sanitizeBrokenLatexTextClient(q.answer, { mode: 'display' }))}</div></div>` : ''}
          ${q.analysis ? `<div style="color:#1E293B;"><strong>【多维解题精析与命题陷阱】</strong><div>${window.MingshiDeepStudy?.renderQuestionExplanation ? window.MingshiDeepStudy.renderQuestionExplanation(q.analysis) : escHtml(sanitizeBrokenLatexTextClient(q.analysis, { mode: 'display' }))}</div></div>` : ''}
        </div>
      `;

      const sumTitle = mb.subjectKey === 'math'
        ? '查看《九维阶梯式深度学习解析》· 零基础推导 · 陷阱扫雷 · 变式'
        : (mb.subjectKey === 'en'
          ? '查看《五维深度解析》· 双模式译文 · 长难句 · 6维词汇'
          : (mb.subjectKey === 'politics' || mb.subjectKey === 'hist'
            ? '查看《多维旗舰解析》· 统编教材页码溯源 · 答题模板'
            : '查看完整标准答案与多维解题精析'));

      return `
        <article class="card mother-q-card" data-art-subject="${escHtml(q.subjectKey || mb.subjectKey)}" data-art-qid="${escHtml(q.qId)}">
          <div class="mother-q-head">
            <div style="display:flex; gap:6px; align-items:center; flex-wrap:wrap;">
              <span class="badge badge-navy">第 ${seq} 题</span>
              <span class="badge badge-gold">${escHtml(q.difficulty || '中等')}</span>
              <span class="badge badge-navy">${escHtml(q.questionType || '母题精讲')}</span>
              ${q.manualNodeTitle ? `<strong style="font-size:13px; color:var(--primary);">${escHtml(q.manualNodeTitle)}</strong>` : ''}
              ${q.chapterTitle ? `<span style="font-size:12px; color:var(--muted);">· ${escHtml(q.chapterTitle)}</span>` : ''}
            </div>
            <div style="display:flex; gap:6px; flex-wrap:wrap;">
              ${previewOnly
                ? `<button type="button" class="btn btn-outline btn-sm" data-art-deep-qid="${escHtml(q.qId)}" data-art-deep-library>查看题目解析</button>`
                : `
              <button type="button" class="btn btn-outline btn-sm" data-art-deep-qid="${escHtml(q.qId)}">📖 全屏精学 / 导出 Word</button>
              <button type="button" class="btn btn-accent btn-sm" data-mother-save-note="${escHtml(q.qId)}">📌 一键笔记</button>`}
            </div>
          </div>

          <div style="margin-top:8px;">${stemHtml}</div>

          ${previewOnly ? '' : `<details class="mother-q-details" style="margin-top:10px;" ${mb.expandAll ? 'open' : ''}>
            <summary style="cursor:pointer; font-weight:700; color:var(--accent); font-size:13px;">${sumTitle}</summary>
            <div style="margin-top:8px;">${fallbackPanel}</div>
          </details>`}
        </article>
      `;
    }).join('');

    if (pagEl) {
      pagEl.innerHTML = `
        <span>第 <strong>${mb.page}</strong> / ${mb.totalPages} 页 · 共 <strong>${mb.total}</strong> 道精选母题（每页 ${mb.pageSize} 题）</span>
        <div style="display:flex; gap:8px; align-items:center;">
          <button type="button" class="btn btn-outline btn-sm" data-mother-page="${Math.max(1, mb.page - 1)}" ${mb.page <= 1 ? 'disabled' : ''}>← 上一页</button>
          <button type="button" class="btn btn-outline btn-sm" data-mother-page="${Math.min(mb.totalPages, mb.page + 1)}" ${mb.page >= mb.totalPages ? 'disabled' : ''}>下一页 →</button>
        </div>
      `;
    }

    renderMath(listEl);
  }

  function bindEvents() {
    document.addEventListener('click', async ev => {
      // 首页三色灯快捷跳入消灯总表对应筛选
      const homeLightBtn = ev.target.closest('[data-home-light-jump]');
      if (homeLightBtn) {
        ev.preventDefault();
        ev.stopPropagation();
        await openHomePage('lights', { tab: 'light_table', lightFilter: homeLightBtn.dataset.homeLightJump || 'pending' });
        return;
      }

      // 首页 4 大卡片、引导条及底部主按钮：点击直接整页切入对应功能页（支持 data-home-tab 指定直达子标签）
      const homePageBtn = ev.target.closest('[data-home-page]');
      if (homePageBtn && !ev.target.closest('#homeCockpitFixLagBtn')) {
        ev.preventDefault();
        const homeTab = homePageBtn.dataset.homeTab || '';
        await openHomePage(homePageBtn.dataset.homePage, homeTab ? { tab: homeTab } : {});
        return;
      }

      // 独立页一：双 Tab + 横向学科筛选
      const p1Tab = ev.target.closest('[data-page1-tab]');
      if (p1Tab) {
        await switchPage1Tab(p1Tab.dataset.page1Tab);
        return;
      }
      const yestSubjBtn = ev.target.closest('[data-yest-subj]');
      if (yestSubjBtn) {
        const sk = yestSubjBtn.dataset.yestSubj || 'all';
        artState.page1YesterdaySubj = sk;
        artState.wbSubjFilter = sk;
        renderYesterdaySubjTabs();
        renderYesterdayHub();
        renderWrongBookArchive();
        return;
      }

      // 独立页二：双 Tab + 周次分页器 + 跳转当日作战
      const p2Tab = ev.target.closest('[data-page2-tab]');
      if (p2Tab) {
        switchPage2Tab(p2Tab.dataset.page2Tab);
        return;
      }
      const wkPageBtn = ev.target.closest('[data-week-page]');
      if (wkPageBtn && !wkPageBtn.disabled) {
        artState.scheduleWeekPage = Math.max(1, Number(wkPageBtn.dataset.weekPage || 1));
        renderWeeklySchedulePager();
        return;
      }
      const wkJumpDay = ev.target.closest('[data-week-jump-day]');
      if (wkJumpDay) {
        const tid = wkJumpDay.dataset.weekJumpDay;
        await openHomePage('lights', { tab: 'today' });
        if (tid) await selectDayTask(tid);
        return;
      }

      // 独立页三：双 Tab + 今日单周快捷切日
      const p3Tab = ev.target.closest('[data-page3-tab]');
      if (p3Tab) {
        await switchPage3Tab(p3Tab.dataset.page3Tab);
        return;
      }
      const dayNavBtn = ev.target.closest('[data-day-nav]');
      if (dayNavBtn && !dayNavBtn.disabled && dayNavBtn.dataset.dayNav) {
        await selectDayTask(dayNavBtn.dataset.dayNav);
        return;
      }

      // 独立页四：九维学母题六科入口 + 单科题库交互
      const motherSubjCard = ev.target.closest('[data-mother-subj]');
      if (motherSubjCard) {
        await openMotherSubjectBank(motherSubjCard.dataset.motherSubj);
        return;
      }
      const motherQuickSubj = ev.target.closest('[data-mother-quick-subj]');
      if (motherQuickSubj) {
        await openMotherSubjectBank(motherQuickSubj.dataset.motherQuickSubj);
        return;
      }
      const motherPageBtn = ev.target.closest('[data-mother-page]');
      if (motherPageBtn && !motherPageBtn.disabled) {
        await loadMotherBankPage(Number(motherPageBtn.dataset.motherPage || 1));
        if (typeof window.scrollTo === 'function') window.scrollTo(0, 0);
        return;
      }
      const motherSaveNoteBtn = ev.target.closest('[data-mother-save-note]');
      if (motherSaveNoteBtn) {
        const qId = motherSaveNoteBtn.dataset.motherSaveNote;
        const foundQ = (artState.motherBank.items || []).find(x => x.qId === qId);
        if (foundQ) {
          motherSaveNoteBtn.disabled = true;
          try {
            const res = await apiCall('/api/v1/art-sprint/question-study/save-note', {
              method: 'POST',
              body: buildMicroNotePayloadForQuestion(foundQ)
            });
            showToast(res.duplicate ? '📌 该母题微笔记已在笔记库中' : '📌 已一键收藏到【我的学习笔记】！');
          } catch (err) {
            showToast(`收藏失败：${err.message}`, 3000);
          } finally {
            motherSaveNoteBtn.disabled = false;
          }
        }
        return;
      }

      const entryBtn = ev.target.closest('[data-art-entry]');
      if (entryBtn) { ev.preventDefault(); openWorkbench(entryBtn.dataset.artEntry); return; }

      const catCardBtn = ev.target.closest('[data-art-catalog-subj]');
      if (catCardBtn) { ev.preventDefault(); openWorkbench('catalog', { subjectKey: catCardBtn.dataset.artCatalogSubj }); return; }

      const openBtn = ev.target.closest('[data-art-open]');
      if (openBtn) { ev.preventDefault(); openWorkbench(openBtn.dataset.artOpen); return; }

      const demoBtn = ev.target.closest('[data-art-demo]');
      if (demoBtn) { ev.preventDefault(); generatePlan({ presetKey: demoBtn.dataset.artDemo }); return; }

      const tabBtn = ev.target.closest('[data-art-tab]');
      if (tabBtn) { switchArtTab(tabBtn.dataset.artTab); return; }

      const modeCard = ev.target.closest('[data-art-mode]');
      if (modeCard) { syncModeCards(modeCard.dataset.artMode); return; }

      const filterBtn = ev.target.closest('[data-art-filter]');
      if (filterBtn) {
        artState.calFilter = filterBtn.dataset.artFilter || 'all';
        document.querySelectorAll('[data-art-filter]').forEach(b => b.classList.toggle('active', b === filterBtn));
        renderCalendarList();
        return;
      }

      const calBtn = ev.target.closest('[data-art-task-id]');
      if (calBtn) { selectDayTask(calBtn.dataset.artTaskId); return; }

      const gradeChip = ev.target.closest('[data-art-grade-qid]');
      if (gradeChip) {
        const qId = gradeChip.dataset.artGradeQid;
        if (artState.wrongSet.has(qId)) artState.wrongSet.delete(qId);
        else artState.wrongSet.add(qId);
        renderGradingChips();
        return;
      }

      const hwUndoBtn = ev.target.closest('[data-hw-undo]');
      if (hwUndoBtn) {
        const isScratch = hwUndoBtn.dataset.hwUndo === 'scratch';
        const scopeEl = isScratch ? hwUndoBtn.closest('[data-hw-scratch-box]') : hwUndoBtn.closest('[data-hw-container]');
        const canvasEl = isScratch
          ? scopeEl?.querySelector('canvas[data-hw-canvas][data-hw-role="scratch"]')
          : scopeEl?.querySelector('canvas[data-hw-canvas]:not([data-hw-role="scratch"])');
        window.MingshiHandwritingPad?.getController(canvasEl)?.undo?.();
        return;
      }

      const hwClearBtn = ev.target.closest('[data-hw-clear]');
      if (hwClearBtn) {
        const label = hwClearBtn.dataset.hwClear === 'scratch' ? '当前草稿' : '本题手写作答';
        if (!window.confirm('将清空' + label + '的全部笔画，其他题目不受影响。继续确认？') ||
            !window.confirm('再次确认清空' + label + '？此操作无法撤销。')) return;
        const isScratch = hwClearBtn.dataset.hwClear === 'scratch';
        const scopeEl = isScratch ? hwClearBtn.closest('[data-hw-scratch-box]') : hwClearBtn.closest('[data-hw-container]');
        const canvasEl = isScratch
          ? scopeEl?.querySelector('canvas[data-hw-canvas][data-hw-role="scratch"]')
          : scopeEl?.querySelector('canvas[data-hw-canvas]:not([data-hw-role="scratch"])');
        window.MingshiHandwritingPad?.getController(canvasEl)?.clear?.();
        return;
      }

      const hwSubmitBtn = ev.target.closest('[data-hw-submit]');
      if (hwSubmitBtn) {
        await submitHandwritingVerification(hwSubmitBtn);
        return;
      }

      const verifyBtn = ev.target.closest('[data-art-verify-log]');
      if (verifyBtn) {
        verifyBtn.disabled = true;
        await verifySingleRecitation(verifyBtn.dataset.artVerifyLog, verifyBtn.dataset.artVerifyStatus);
        return;
      }

      const yqBtn = ev.target.closest('[data-art-yq-verify]');
      if (yqBtn) {
        yqBtn.disabled = true;
        await verifyYesterdayQuestion(yqBtn.dataset.artYqVerify, yqBtn.dataset.artYqStatus);
        return;
      }

      const stubbornBtn = ev.target.closest('[data-art-stubborn-submit]');
      if (stubbornBtn) {
        stubbornBtn.disabled = true;
        const cardEl = stubbornBtn.closest('[data-stubborn-card]');
        await submitStubbornAttempt(stubbornBtn.dataset.artStubbornSubmit, cardEl);
        stubbornBtn.disabled = false;
        return;
      }

      const wbSubjBtn = ev.target.closest('[data-art-wb-subj]');
      if (wbSubjBtn) {
        artState.wbSubjFilter = wbSubjBtn.dataset.artWbSubj || 'all';
        renderWrongBookArchive();
        return;
      }

      const wbStatBtn = ev.target.closest('[data-art-wb-status]');
      if (wbStatBtn) {
        artState.wbStatusFilter = wbStatBtn.dataset.artWbStatus || 'all';
        renderWrongBookArchive();
        return;
      }

      const wbNoteBtn = ev.target.closest('[data-art-wb-save-note]');
      if (wbNoteBtn) {
        wbNoteBtn.disabled = true;
        const cardEl = wbNoteBtn.closest('[data-wb-card]');
        await saveWrongBookNote(wbNoteBtn.dataset.artWbSaveNote, cardEl);
        wbNoteBtn.disabled = false;
        return;
      }

      const cockpitSubjEl = ev.target.closest('[data-cockpit-subj]');
      if (cockpitSubjEl) {
        await openCockpitSubjectLightTable(cockpitSubjEl.dataset.cockpitSubj);
        return;
      }

      const cockpitActEl = ev.target.closest('[data-cockpit-action]');
      if (cockpitActEl) {
        await handleCockpitAction(cockpitActEl.dataset.cockpitAction);
        return;
      }

      const cmdLightEl = ev.target.closest('[data-cmd-light]');
      if (cmdLightEl) {
        await openCockpitColorModal(cmdLightEl.dataset.cmdLight);
        return;
      }

      if (ev.target.closest('#homeCockpitFixLagBtn')) {
        await openCockpitRemediation();
        return;
      }

      const lectBtn = ev.target.closest('[data-art-mark-lectured]');
      if (lectBtn) {
        lectBtn.disabled = true;
        try {
          await apiCall('/api/v1/art-sprint/teacher-prep/mark-lectured', {
            method: 'POST',
            body: { taskId: lectBtn.dataset.artMarkLectured }
          });
          await loadTeacherPrepTab();
          showToast('✅ 已标记老师讲解并派发同考点 1~2 道二次巩固题！', 3200);
        } catch (err) {
          showToast(`操作失败：${err.message}`, 3200);
          lectBtn.disabled = false;
        }
        return;
      }

      const reclearToggle = ev.target.closest('[data-art-reclear-toggle]');
      if (reclearToggle) {
        const tid = reclearToggle.dataset.artReclearToggle;
        const qid = reclearToggle.dataset.artReclearQid;
        if (!artState.reclearWrongMap.has(tid)) artState.reclearWrongMap.set(tid, new Set());
        const s = artState.reclearWrongMap.get(tid);
        if (s.has(qid)) s.delete(qid); else s.add(qid);
        renderTeacherPrepTab();
        return;
      }

      const reclearSubmit = ev.target.closest('[data-art-grade-reclear]');
      if (reclearSubmit) {
        const tid = reclearSubmit.dataset.artGradeReclear;
        const wrongArr = [...(artState.reclearWrongMap.get(tid) || [])];
        reclearSubmit.disabled = true;
        try {
          const res = await apiCall('/api/v1/art-sprint/teacher-prep/grade-reclear', {
            method: 'POST',
            body: { taskId: tid, wrongQIds: wrongArr }
          });
          if (res.profile) artState.profile = res.profile;
          syncLightStateFromPayload(res, { refreshExpanded: true });
          renderWorkbenchState();
          await loadTeacherPrepTab();
          showToast(res.passed
            ? '🟢 恭喜！二次巩固全对，已正式完成靶向消灯！'
            : '🔴 仍有变式巩固题做错，红灯暂未熄灭，请继续复盘重测。', 3500);
        } catch (err) {
          showToast(`提交失败：${err.message}`, 3200);
          reclearSubmit.disabled = false;
        }
        return;
      }

      const genMockTaskBtn = ev.target.closest('[data-art-gen-mock-task], #artQuickGenMockBtn');
      if (genMockTaskBtn) {
        const taskId = genMockTaskBtn.dataset.artGenMockTask || genMockTaskBtn.dataset.mockDayId || '';
        genMockTaskBtn.disabled = true;
        try {
          await switchArtTab('mocks');
          const res = await apiCall('/api/v1/art-sprint/mocks/generate', {
            method: 'POST',
            body: { profileId: artState.profile.profileId, taskId, subjectScope: $('artMockScopeSelect')?.value || 'all' }
          });
          artState.activeMock = res.mockExam;
          artState.mockWrongSet.clear();
          await loadMocksTab();
          showToast('📝 已按截至昨日已学考点生成阶段全真模考卷！');
        } catch (err) {
          showToast(`组卷失败：${err.message}`, 3200);
        } finally {
          genMockTaskBtn.disabled = false;
        }
        return;
      }

      const openMockBtn = ev.target.closest('[data-art-open-mock]');
      if (openMockBtn) {
        const mid = openMockBtn.dataset.artOpenMock;
        const found = artState.mocksList.find(x => x.mockId === mid);
        if (found) {
          artState.activeMock = found;
          artState.mockWrongSet.clear();
          renderActiveMockWorkspace();
        }
        return;
      }

      const mockQChip = ev.target.closest('[data-art-mock-qid]');
      if (mockQChip) {
        const qid = mockQChip.dataset.artMockQid;
        if (artState.mockWrongSet.has(qid)) artState.mockWrongSet.delete(qid);
        else artState.mockWrongSet.add(qid);
        renderActiveMockWorkspace();
        return;
      }

      if (ev.target.id === 'artPrintMockPaperBtn') {
        if (blockIfGuestExport()) return;
        const m = artState.activeMock;
        if (m?.mockId && window.MingshiDownloads) {
          window.MingshiDownloads.exportDocx({
            docType: 'mock_exam',
            mockId: m.mockId,
            profileId: artState.profile?.profileId || ''
          }, { triggerBtn: ev.target, loadingText: '⏳ 正在生成 Word...' });
          return;
        }
        document.body.classList.add('art-printing-mock');
        const cleanup = () => document.body.classList.remove('art-printing-mock');
        window.addEventListener('afterprint', cleanup, { once: true });
        setTimeout(() => { window.print(); setTimeout(cleanup, 1200); }, 60);
        return;
      }

      if (ev.target.id === 'artExportMockReportBtn') {
        const m = artState.activeMock;
        if (m?.mockId && window.MingshiDownloads) {
          window.MingshiDownloads.exportDocx({
            docType: 'mock_report',
            mockId: m.mockId,
            profileId: artState.profile?.profileId || ''
          }, { triggerBtn: ev.target, loadingText: '⏳ 正在生成报告...' });
        }
        return;
      }

      const exportMockRepBtn = ev.target.closest('[data-art-export-mock-report]');
      if (exportMockRepBtn) {
        const mid = exportMockRepBtn.dataset.artExportMockReport;
        if (mid && window.MingshiDownloads) {
          window.MingshiDownloads.exportDocx({
            docType: 'mock_report',
            mockId: mid,
            profileId: artState.profile?.profileId || ''
          }, { triggerBtn: exportMockRepBtn, loadingText: '生成中...' });
        }
        return;
      }

      if (ev.target.id === 'artCloseMockWsBtn') {
        artState.activeMock = null;
        renderActiveMockWorkspace();
        return;
      }

      if (ev.target.id === 'artSubmitMockGradeBtn') {
        const m = artState.activeMock;
        if (!m) return;
        ev.target.disabled = true;
        try {
          const grading = (m.questions || []).map(q => ({ qId: q.qId, correct: !artState.mockWrongSet.has(q.qId) }));
          const res = await apiCall('/api/v1/art-sprint/mocks/grade', {
            method: 'POST',
            body: { mockId: m.mockId, grading }
          });
          artState.activeMock = res.mockExam;
          if (res.profile) artState.profile = res.profile;
          renderWorkbenchState();
          await loadMocksTab();
          showToast('📊 《阶段测试诊断与高考预期分数报告》已生成！', 3400);
        } catch (err) {
          showToast(`评分失败：${err.message}`, 3200);
          ev.target.disabled = false;
        }
        return;
      }

      const mSubjTab = ev.target.closest('[data-art-m-subj]');
      if (mSubjTab) {
        artState.masteryActiveSubj = mSubjTab.dataset.artMSubj;
        renderMasteryModal();
        return;
      }

      const mGradeBtn = ev.target.closest('[data-art-m-set]');
      if (mGradeBtn) {
        ev.stopPropagation();
        const kind = mGradeBtn.dataset.artMSet;
        const id = mGradeBtn.dataset.artMId;
        const grade = mGradeBtn.dataset.artMGrade;
        if (kind === 'chapter') {
          artState.draftMastery.chapters[id] = grade;
          artState.masteryExpandedChaps.add(id);
        } else {
          artState.draftMastery.nodes[id] = grade;
        }
        renderMasteryModal();
        return;
      }

      const mChapHead = ev.target.closest('[data-art-m-toggle]');
      if (mChapHead) {
        const cid = mChapHead.dataset.artMToggle;
        if (artState.masteryExpandedChaps.has(cid)) artState.masteryExpandedChaps.delete(cid);
        else artState.masteryExpandedChaps.add(cid);
        renderMasteryModal();
        return;
      }

      const adjStepBtn = ev.target.closest('[data-art-adj-subj]');
      if (adjStepBtn) {
        const sk = adjStepBtn.dataset.artAdjSubj;
        const step = Number(adjStepBtn.dataset.artAdjStep || 0);
        artState.adjustDeltas[sk] = Math.trunc(Number(artState.adjustDeltas[sk] || 0)) + step;
        renderLessonAdjustModal();
        return;
      }

      const quickNoteBtn = ev.target.closest('[data-art-quick-save-note-qid]');
      if (quickNoteBtn) {
        ev.stopPropagation();
        quickSaveMicroNoteForQId(quickNoteBtn.dataset.artQuickSaveNoteQid, quickNoteBtn);
        return;
      }

      const deepBtn = ev.target.closest('[data-art-deep-qid]');
      if (deepBtn) {
        ev.stopPropagation();
        await openDeepStudyModal(deepBtn.dataset.artDeepQid, deepBtn.dataset.artDeepTaskid || '', {
          fromLibrary: deepBtn.hasAttribute('data-art-deep-library')
        });
        return;
      }

      const lessonHandoutBtn = ev.target.closest('[data-art-lesson-handout]');
      if (lessonHandoutBtn) {
        ev.stopPropagation();
        openTargetedHandoutModal({
          taskId: artState.activeTask?.taskId || '',
          slotId: lessonHandoutBtn.dataset.artLessonHandout || '',
          subjectKey: lessonHandoutBtn.dataset.artLessonSubj || '',
          title: lessonHandoutBtn.dataset.artLessonTitle ? `${lessonHandoutBtn.dataset.artLessonTitle}｜靶向讲义与过关卷` : '',
          triggerBtn: lessonHandoutBtn
        });
        return;
      }

      const nodeStudyBtn = ev.target.closest('[data-art-node-study]');
      if (nodeStudyBtn) {
        ev.stopPropagation();
        openNodeDeepStudyModal(nodeStudyBtn.dataset.artNodeStudy);
        return;
      }

      const deepPrintTrigger = ev.target.closest('[data-art-deep-print]');
      if (deepPrintTrigger) {
        ev.stopPropagation();
        toggleDeepStudyPrintPicker(true);
        return;
      }

      const deepDocxTrigger = ev.target.closest('[data-art-deep-docx]');
      if (deepDocxTrigger) {
        ev.stopPropagation();
        exportDeepStudyDocx(deepDocxTrigger);
        return;
      }

      const deepPrintRunBtn = ev.target.closest('[data-art-deep-print-run]');
      if (deepPrintRunBtn) {
        ev.stopPropagation();
        printDeepStudyHandout(deepPrintRunBtn.dataset.artDeepPrintRun || 'student');
        return;
      }

      const rowHandoutBtn = ev.target.closest('[data-art-row-handout]');
      if (rowHandoutBtn) {
        ev.stopPropagation();
        const nid = rowHandoutBtn.dataset.artRowHandout;
        if (nid) openTargetedHandoutModal({ nodeIds: [nid], triggerBtn: rowHandoutBtn });
        return;
      }

      const ltCatOpenBtn = ev.target.closest('[data-art-lt-cat-open]');
      if (ltCatOpenBtn) {
        openLightCategoryModal(ltCatOpenBtn.dataset.artLtCatOpen || 'all');
        return;
      }

      const ltCatFilterBtn = ev.target.closest('[data-art-ltcat-filter]');
      if (ltCatFilterBtn) {
        artState.lightCatFilter = ltCatFilterBtn.dataset.artLtcatFilter || 'all';
        artState.lightCatPage = 1;
        renderCatalogProgressCard();
        renderLightCategoryModalChrome();
        loadLightCategoryModalRows();
        return;
      }

      const ltCatSubjBtn = ev.target.closest('[data-art-ltcat-subj]');
      if (ltCatSubjBtn) {
        artState.lightCatSubject = ltCatSubjBtn.dataset.artLtcatSubj || '';
        artState.lightCatPage = 1;
        renderLightCategoryModalChrome();
        loadLightCategoryModalRows();
        return;
      }

      const ltCatPageBtn = ev.target.closest('[data-art-ltcat-page]');
      if (ltCatPageBtn && !ltCatPageBtn.disabled) {
        artState.lightCatPage = Math.max(1, Number(ltCatPageBtn.dataset.artLtcatPage || 1));
        loadLightCategoryModalRows({ preservePage: true });
        return;
      }

      const ltSubjCard = ev.target.closest('[data-art-lt-subj]');
      if (ltSubjCard) {
        const sk = ltSubjCard.dataset.artLtSubj || '';
        artState.expandedLightSubj = sk;
        artState.lightPage = 1;
        artState.lightRows = [];
        renderCatalogProgressCard();
        loadExpandedLightSubjectRows({ rowsOnly: true });
        return;
      }

      const ltFilterBtn = ev.target.closest('[data-art-lt-filter]');
      if (ltFilterBtn) {
        artState.lightFilter = ltFilterBtn.dataset.artLtFilter || 'pending';
        artState.lightPage = 1;
        document.querySelectorAll('[data-art-lt-filter]').forEach(b => b.classList.toggle('active', b === ltFilterBtn));
        loadExpandedLightSubjectRows({ rowsOnly: true });
        return;
      }

      const ltPageBtn = ev.target.closest('[data-art-lt-page]');
      if (ltPageBtn && !ltPageBtn.disabled) {
        artState.lightPage = Math.max(1, Number(ltPageBtn.dataset.artLtPage || 1));
        loadExpandedLightSubjectRows({ preservePage: true, rowsOnly: true });
        return;
      }

      const ltBatchBtn = ev.target.closest('#artLtBatchHandoutBtn');
      if (ltBatchBtn) {
        const ids = [...artState.selectedLightNodeIds];
        if (!ids.length) {
          showToast('请先在消灯总表中勾选至少 1 个需要生成讲义的考点');
          return;
        }
        openTargetedHandoutModal({ nodeIds: ids, triggerBtn: ltBatchBtn });
        return;
      }

      const ltExportBtn = ev.target.closest('#artExportLightReportDocxBtn');
      if (ltExportBtn) {
        if (!artState.profile?.profileId || !window.MingshiDownloads) {
          showToast('请先生成或加载冲刺学生档案');
          return;
        }
        await window.MingshiDownloads.exportDocx({
          docType: 'light_progress_report',
          profileId: artState.profile.profileId
        }, { triggerBtn: ltExportBtn, loadingText: '⏳ 生成进步档案 Word...' });
        return;
      }

      const edTabBtn = ev.target.closest('[data-art-handout-edition]');
      if (edTabBtn) {
        artState.handoutEdition = edTabBtn.dataset.artHandoutEdition || 'student';
        renderTargetedHandoutModal();
        return;
      }

      if (ev.target.id === 'artHandoutConfirmClearBtn' || ev.target.closest('#artHandoutConfirmClearBtn')) {
        submitHandoutClearNodes();
        return;
      }

      const slotPrintBtn = ev.target.closest('[data-art-slot-print]');
      if (slotPrintBtn) {
        ev.stopPropagation();
        printSingleSlotDirect(slotPrintBtn.dataset.artSlotPrint, slotPrintBtn);
        return;
      }

      const slotViewBtn = ev.target.closest('[data-art-slot-view]');
      if (slotViewBtn) {
        ev.stopPropagation();
        openTaskPacketModal('', { slotId: slotViewBtn.dataset.artSlotView });
        return;
      }

      const slotRow = ev.target.closest('.art-sched-row.is-clickable[data-art-slot-row]');
      if (slotRow && !ev.target.closest('button, a, input, select, textarea')) {
        openTaskPacketModal('', { slotId: slotRow.dataset.artSlotRow });
        return;
      }

      if (ev.target.id === 'artOpenPacketBtn' || ev.target.closest('#artOpenPacketBtn')) {
        openTaskPacketModal('', { slotId: '' });
        return;
      }
      if (ev.target.id === 'artOpenDayEditBtn' || ev.target.closest('#artOpenDayEditBtn')) {
        openDayEditModal();
        return;
      }

      const pktTabBtn = ev.target.closest('[data-art-pkt-tab]');
      if (pktTabBtn) {
        syncPacketEditsFromDom();
        artState.packetTab = pktTabBtn.dataset.artPktTab;
        document.querySelectorAll('[data-art-pkt-tab]').forEach(b => b.classList.toggle('active', b === pktTabBtn));
        renderTaskPacketModal();
        return;
      }

      if (ev.target.id === 'artPktToggleAddQBtn') {
        artState.packetShowAddCustomQ = !artState.packetShowAddCustomQ;
        renderTaskPacketModal();
        return;
      }
      if (ev.target.id === 'artPktCQConfirmBtn') {
        const stem = $('artPktCQStem')?.value?.trim() || '';
        const sk = $('artPktCQSubj')?.value || 'math';
        if (stem.length < 2) { showToast('请输入至少 2 个字的题目题干'); return; }
        const newQ = {
          qId: `custom_q_${Date.now().toString(36)}`,
          itemKind: 'custom',
          subjectKey: sk,
          subjectLabel: SUBJECT_LABELS[sk] || sk,
          manualNodeTitle: $('artPktCQTitle')?.value?.trim() || '老师自定义补充题',
          difficulty: '基础',
          questionType: '自定义加练',
          stem,
          options: [],
          answer: $('artPktCQAns')?.value?.trim() || '',
          analysis: $('artPktCQAna')?.value?.trim() || '',
          isCustom: true
        };
        const f = artState.packetSlotFilter;
        if (f?.category === 'practice') {
          const insertAt = Math.min(artState.packetDraft.practiceQuestions.length, Math.max(0, Number(f.end || 0)));
          artState.packetDraft.practiceQuestions.splice(insertAt, 0, newQ);
          adjustSlotCountOnMutation('practice', f.slotId, 1);
        } else {
          artState.packetDraft.practiceQuestions.push(newQ);
          adjustSlotCountOnMutation('practice', '', 1);
        }
        artState.packetShowAddCustomQ = false;
        renderTaskPacketModal();
        showToast('✅ 已添加自定义新题到自主刷题卷（记得点顶部【保存修改到云端】生效）');
        return;
      }

      const recitModeBtn = ev.target.closest('[data-art-recit-mode]');
      if (recitModeBtn) {
        syncPacketEditsFromDom();
        artState.packetRecitMode = recitModeBtn.dataset.artRecitMode || 'full';
        renderTaskPacketModal();
        return;
      }

      const recitPrintBtn = ev.target.closest('[data-art-recit-print-mode]');
      if (recitPrintBtn) {
        exportPacketDocx({
          forceRecitMode: recitPrintBtn.dataset.artRecitPrintMode || 'full',
          onlyRecitation: true,
          triggerBtn: recitPrintBtn
        });
        return;
      }

      const tabRecitModeBtn = ev.target.closest('[data-art-tab-recit-mode]');
      if (tabRecitModeBtn) {
        artState.tabRecitMode = tabRecitModeBtn.dataset.artTabRecitMode || 'full';
        renderRecitationTab();
        return;
      }

      const jumpBtn = ev.target.closest('[data-art-recit-jump]');
      if (jumpBtn) {
        const targetSec = $('artPacketTabBody')?.querySelector(`[data-art-recit-section="${jumpBtn.dataset.artRecitJump}"]`);
        targetSec?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        return;
      }

      const addSubjBtn = ev.target.closest('[data-art-pkt-add-r-subj]');
      if (addSubjBtn) {
        syncPacketEditsFromDom();
        artState.packetCustomRDefaultSubj = addSubjBtn.dataset.artPktAddRSubj || 'en';
        artState.packetShowAddCustomR = true;
        renderTaskPacketModal();
        if ($('artPktCRSubj')) $('artPktCRSubj').value = artState.packetCustomRDefaultSubj;
        $('artPktCRTitle')?.focus();
        return;
      }

      const editRecitBtn = ev.target.closest('[data-art-pkt-edit-r]');
      if (editRecitBtn) {
        syncPacketEditsFromDom();
        const rid = editRecitBtn.dataset.artPktEditR;
        if (artState.packetRecitEditingIds.has(rid)) artState.packetRecitEditingIds.delete(rid);
        else artState.packetRecitEditingIds.add(rid);
        renderTaskPacketModal();
        return;
      }

      const delGroupBtn = ev.target.closest('[data-art-pkt-del-group]');
      if (delGroupBtn && artState.packetDraft) {
        syncPacketEditsFromDom();
        const sk = delGroupBtn.dataset.artPktDelGroup;
        const gTitle = delGroupBtn.dataset.artPktDelGtitle;
        if (!window.confirm('从当前任务包删除「' + gTitle + '」整组背诵条目？保存修改后生效。') ||
            !window.confirm('再次确认删除「' + gTitle + '」整组内容？取消将保留本组。')) return;
        const arr = artState.packetDraft.recitationItems || [];
        let delCount = 0;
        for (let i = arr.length - 1; i >= 0; i--) {
          const it = arr[i];
          const itemSk = RECIT_ORDER.includes(it.sectionKey || it.subjectKey) ? (it.sectionKey || it.subjectKey) : 'cn';
          const itemG = it.groupTitle || it.category || '专题记忆块';
          if (itemSk === sk && itemG === gTitle) {
            const ownerSid = findOwnerSlotId('recitation', i);
            arr.splice(i, 1);
            adjustSlotCountOnMutation('recitation', ownerSid || artState.packetSlotFilter?.slotId, -1);
            delCount += 1;
          }
        }
        renderTaskPacketModal();
        showToast(`已整组删除「${gTitle}」（共 ${delCount} 项，点顶部【保存修改到云端】生效）`);
        return;
      }

      if (ev.target.id === 'artPktToggleAddRBtn') {
        syncPacketEditsFromDom();
        artState.packetShowAddCustomR = !artState.packetShowAddCustomR;
        renderTaskPacketModal();
        return;
      }
      if (ev.target.id === 'artPktCRConfirmBtn') {
        syncPacketEditsFromDom();
        const txt = $('artPktCRText')?.value?.trim() || '';
        const sk = $('artPktCRSubj')?.value || 'cn';
        if (txt.length < 2) { showToast('请输入完整背诵正文'); return; }
        const isMorningSubj = sk === 'en' || sk === 'cn';
        const newR = {
          id: `custom_r_${Date.now().toString(36)}`,
          subjectKey: sk,
          sectionKey: sk,
          subjectLabel: SUBJECT_LABELS[sk] || sk,
          slotSession: isMorningSubj ? 'morning' : 'evening',
          groupTitle: '老师自定义追加背诵组块',
          category: '老师追加必背',
          title: $('artPktCRTitle')?.value?.trim() || `${SUBJECT_LABELS[sk]}核心要点`,
          contentText: txt,
          memoryTip: $('artPktCRTip')?.value?.trim() || '',
          trackType: 'regular',
          isCustom: true,
          _dirtyEdited: true
        };
        const arr = artState.packetDraft.recitationItems;
        const targetSubjOrder = RECIT_ORDER.indexOf(sk);
        let insertAt = arr.findIndex(it => RECIT_ORDER.indexOf(it.sectionKey || it.subjectKey) > targetSubjOrder);
        if (insertAt === -1) insertAt = arr.length;
        arr.splice(insertAt, 0, newR);
        const schedRows = (artState.packetDraft.task?.dailySchedule || []).filter(r => r && r.category === 'recitation');
        const targetSlotId = (schedRows.length >= 2 && !isMorningSubj) ? schedRows[1].slotId : (schedRows[0]?.slotId || '');
        adjustSlotCountOnMutation('recitation', targetSlotId, 1);
        artState.packetShowAddCustomR = false;
        renderTaskPacketModal();
        showToast(`✅ 已加入【${RECIT_SECTION_META[sk]?.label || SUBJECT_LABELS[sk]}】`);
        return;
      }

      const pktDelBtn = ev.target.closest('[data-art-pkt-del]');
      if (pktDelBtn && artState.packetDraft) {
        const kind = pktDelBtn.dataset.artPktDel;
        const scope = ({ practice: '基础练习', consolidation: '二次巩固', recitation: '背诵' })[kind] || '任务包';
        if (!window.confirm('将从当前任务包移除这条' + scope + '内容。保存修改后生效。继续确认？') ||
            !window.confirm('再次确认移除这条' + scope + '内容？不会删除题库原题。')) return;
        const idx = Number(pktDelBtn.dataset.artPktIdx);
        const gIdx = Number(pktDelBtn.dataset.artPktG || 0);
        if (kind === 'practice') {
          const ownerSid = findOwnerSlotId('practice', idx);
          artState.packetDraft.practiceQuestions.splice(idx, 1);
          adjustSlotCountOnMutation('practice', ownerSid || artState.packetSlotFilter?.slotId, -1);
        } else if (kind === 'consolidation') {
          const ownerSid = findOwnerSlotId('reclear', idx);
          artState.packetDraft.consolidationQuestions.splice(idx, 1);
          adjustSlotCountOnMutation('reclear', ownerSid || artState.packetSlotFilter?.slotId, -1);
        } else if (kind === 'recitation') {
          syncPacketEditsFromDom();
          const ownerSid = findOwnerSlotId('recitation', idx);
          artState.packetDraft.recitationItems.splice(idx, 1);
          adjustSlotCountOnMutation('recitation', ownerSid || artState.packetSlotFilter?.slotId, -1);
        } else if (kind === 'lecture') {
          syncPacketEditsFromDom();
          artState.packetDraft.lectureHandout?.[gIdx]?.questions?.splice(idx, 1);
        }
        renderTaskPacketModal();
        return;
      }

      const pktReplaceBtn = ev.target.closest('[data-art-pkt-replace]');
      if (pktReplaceBtn) {
        openPacketSearchDrawer({
          mode: 'replace',
          listKind: pktReplaceBtn.dataset.artPktReplace,
          index: Number(pktReplaceBtn.dataset.artPktIdx),
          subjectKey: pktReplaceBtn.dataset.artPktSubj || '',
          nodeId: pktReplaceBtn.dataset.artPktNode || ''
        });
        return;
      }

      const pktAppendSearchBtn = ev.target.closest('[data-art-pkt-append-search]');
      if (pktAppendSearchBtn) {
        openPacketSearchDrawer({
          mode: 'append',
          listKind: pktAppendSearchBtn.dataset.artPktAppendSearch,
          groupIndex: Number(pktAppendSearchBtn.dataset.artPktG || 0),
          subjectKey: pktAppendSearchBtn.dataset.artPktSubj || ''
        });
        return;
      }

      const pktPickBtn = ev.target.closest('[data-art-pkt-pick-search]');
      if (pktPickBtn && artState.packetDraft && artState.packetSearchTarget) {
        const picked = artState.packetSearchResults?.[Number(pktPickBtn.dataset.artPktPickSearch)];
        const tg = artState.packetSearchTarget;
        if (picked) {
          if (tg.mode === 'replace') {
            if (tg.listKind === 'practice') artState.packetDraft.practiceQuestions[tg.index] = picked;
            else if (tg.listKind === 'consolidation') artState.packetDraft.consolidationQuestions[tg.index] = picked;
          } else {
            const f = artState.packetSlotFilter;
            if (tg.listKind === 'practice') {
              if (f?.category === 'practice') {
                const insertAt = Math.min(artState.packetDraft.practiceQuestions.length, Math.max(0, Number(f.end || 0)));
                artState.packetDraft.practiceQuestions.splice(insertAt, 0, picked);
                adjustSlotCountOnMutation('practice', f.slotId, 1);
              } else {
                artState.packetDraft.practiceQuestions.push(picked);
                adjustSlotCountOnMutation('practice', '', 1);
              }
            } else if (tg.listKind === 'consolidation') {
              if (f?.category === 'reclear') {
                const insertAt = Math.min(artState.packetDraft.consolidationQuestions.length, Math.max(0, Number(f.end || 0)));
                artState.packetDraft.consolidationQuestions.splice(insertAt, 0, picked);
                adjustSlotCountOnMutation('reclear', f.slotId, 1);
              } else {
                artState.packetDraft.consolidationQuestions.push(picked);
                adjustSlotCountOnMutation('reclear', '', 1);
              }
            } else if (tg.listKind === 'lecture') {
              syncPacketEditsFromDom();
              artState.packetDraft.lectureHandout?.[tg.groupIndex]?.questions?.push({ ...picked, sourceReason: '老师手动加讲例题' });
            }
          }
          $('artPacketSearchDrawer')?.classList.add('hidden');
          renderTaskPacketModal();
          showToast(tg.mode === 'replace' ? '🔄 已替换该题（请点击顶部【保存修改到云端】）' : '✅ 已加入列表（请点击顶部【保存修改到云端】）');
        }
        return;
      }

      const dayCntBtn = ev.target.closest('[data-art-day-cnt]');
      if (dayCntBtn) {
        setDayEditLessonCount(dayCntBtn.dataset.artDayCnt);
        return;
      }

      const dePresetBtn = ev.target.closest('[data-art-de-preset]');
      if (dePresetBtn) {
        const idx = Number(dePresetBtn.dataset.artDePreset);
        if (artState.dayEditDraftLessons?.[idx]) {
          artState.dayEditDraftLessons[idx].startTime = dePresetBtn.dataset.st;
          artState.dayEditDraftLessons[idx].endTime = dePresetBtn.dataset.en;
          renderDayEditModal();
        }
        return;
      }
    });

    $('artPacketShowAllBtn')?.addEventListener('click', () => {
      syncPacketEditsFromDom();
      const prevCat = artState.packetSlotFilter?.category;
      artState.packetSlotFilter = null;
      if (prevCat === 'offline') artState.packetTab = 'lecture';
      else if (prevCat === 'recitation') artState.packetTab = 'recitation';
      else artState.packetTab = 'practice';
      document.querySelectorAll('[data-art-pkt-tab]').forEach(b => b.classList.toggle('active', b.dataset.artPktTab === artState.packetTab));
      renderTaskPacketModal();
    });
    $('artDeepCloseBtn')?.addEventListener('click', () => {
      toggleDeepStudyPrintPicker(false);
      $('artDeepStudyModalBackdrop')?.classList.add('hidden');
    });
    $('artDeepPrintBtn')?.addEventListener('click', () => toggleDeepStudyPrintPicker());
    $('artDeepExportDocxBtn')?.addEventListener('click', ev => exportDeepStudyDocx(ev.currentTarget));
    $('artDeepPrintPickerCancelBtn')?.addEventListener('click', () => toggleDeepStudyPrintPicker(false));
    $('artDeepSaveNoteBtn')?.addEventListener('click', () => saveCurrentDeepStudyMicroNote());
    $('artDeepStudyBody')?.addEventListener('click', e => {
      if (getWorkspaceMemberInfo()) return;
      const guestSaveBtn = e.target.closest('.knowledge-card-save, [data-save-knowledge-card], [data-en-save-all]');
      if (!guestSaveBtn) return;
      e.preventDefault();
      e.stopPropagation();
      if (artState.deepStudyQuestion?.subjectKey === 'math' && guestSaveBtn.dataset.cardSubject === 'math') {
        saveCurrentDeepStudyMicroNote(null, guestSaveBtn);
        return;
      }
      const cardEl = guestSaveBtn.closest('.knowledge-card, .en-study-panel, .math-study-panel');
      const cardTitle = cardEl?.querySelector('h4, h5, strong')?.textContent?.trim() || '';
      const cardBody = cardEl?.textContent?.replace(/\s+/g, ' ').trim().slice(0, 800) || '';
      saveCurrentDeepStudyMicroNote({
        subjectKey: artState.deepStudyQuestion?.subjectKey || 'math',
        sourceQuestionId: artState.deepStudyQuestion?.qId || '',
        title: cardTitle || undefined,
        contentMarkdown: cardBody || undefined
      }, guestSaveBtn);
    }, true);
    $('artPacketCloseBtn')?.addEventListener('click', () => $('artPacketModalBackdrop')?.classList.add('hidden'));
    $('artPacketSaveBtn')?.addEventListener('click', () => saveTaskPacketToCloud());
    $('artPacketPrintBtn')?.addEventListener('click', () => exportPacketDocx({ triggerBtn: $('artPacketPrintBtn') }));
    $('artPacketWebPrintBtn')?.addEventListener('click', () => printTaskPacketMultiPage());
    $('artPktSearchCloseBtn')?.addEventListener('click', () => $('artPacketSearchDrawer')?.classList.add('hidden'));
    $('artPktSearchGoBtn')?.addEventListener('click', () => runPacketQuestionSearch(''));

    $('artDayEditCloseBtn')?.addEventListener('click', () => $('artDayEditModalBackdrop')?.classList.add('hidden'));
    $('artDayEditCancelBtn')?.addEventListener('click', () => $('artDayEditModalBackdrop')?.classList.add('hidden'));
    $('artDayEditSaveBtn')?.addEventListener('click', saveDayEditToCloud);
    $('artDayEditRows')?.addEventListener('change', e => {
      const idxAttr = e.target.dataset.artDeSubj ?? e.target.dataset.artDeStart ?? e.target.dataset.artDeEnd;
      if (idxAttr === undefined) return;
      const idx = Number(idxAttr);
      const item = artState.dayEditDraftLessons?.[idx];
      if (!item) return;
      if (e.target.dataset.artDeSubj !== undefined) item.subjectKey = e.target.value;
      if (e.target.dataset.artDeStart !== undefined) item.startTime = e.target.value;
      if (e.target.dataset.artDeEnd !== undefined) item.endTime = e.target.value;
      renderDayEditModal();
    });

    const onBaselineTotalInput = () => {
      artState.subjectBaselinesCustomized = false;
      artState.customSubjectTargets = null;
      const total = Number($('artBaselineScoreInput')?.value || 320);
      artState.subjectBaselines = estimateDefaultSubjectBaselinesClient(total, getActiveComboSubjectsClient());
      markBuilderDirtyAndRefresh();
    };
    const onTargetTotalInput = () => {
      artState.customSubjectTargets = null;
      artState.studentQuestionTargetOverrides = {};
      markBuilderDirtyAndRefresh();
    };
    const handleSubjTargetChange = e => {
      const inp = e.target?.closest ? e.target.closest('[data-art-subj-target]') : (e.target?.dataset?.artSubjTarget ? e.target : null);
      const sk = inp?.dataset?.artSubjTarget;
      if (!sk) return;
      const rawStr = String(inp.value ?? '').trim();
      const activeTyping = typeof document !== 'undefined' && document.activeElement === inp && e.type === 'input';
      const maxS = SUBJECT_MAX_SCORES[sk] || 100;
      const minS = Math.min(maxS, Math.round(Number(artState.subjectBaselines?.[sk] || 0)));
      if (activeTyping && (rawStr === '' || Number(rawStr) < minS)) return;
      const subjects = getActiveComboSubjectsClient();
      const curTargets = Object.fromEntries(subjects.map(k => [k, Math.round(Number(artState.subjectTargets?.[k] ?? artState.subjectBaselines?.[k] ?? 0))]));
      curTargets[sk] = Math.max(minS, Math.min(maxS, Math.round(Number(rawStr || minS))));
      artState.customSubjectTargets = curTargets;
      if (artState.studentQuestionTargetOverrides?.[sk]) delete artState.studentQuestionTargetOverrides[sk];
      const sumT = Object.values(curTargets).reduce((s, v) => s + Number(v || 0), 0);
      if ($('artTargetScoreInput')) $('artTargetScoreInput').value = String(sumT);
      if (activeTyping) {
        artState.builderDirty = true;
        renderKpiStrip();
        syncCatalogDirtyBanner();
        return;
      }
      markBuilderDirtyAndRefresh();
    };
    $('artSubjectTargetsGrid')?.addEventListener('input', handleSubjTargetChange);
    $('artSubjectTargetsGrid')?.addEventListener('change', handleSubjTargetChange);
    $('artResetTargetSubjsBtn')?.addEventListener('click', () => {
      artState.customSubjectTargets = null;
      artState.studentQuestionTargetOverrides = {};
      markBuilderDirtyAndRefresh();
      showToast('↻ 已按总分档重新拆解六科第一层目标分');
    });
    $('artTargetTierQuickBtns')?.addEventListener('click', e => {
      const btn = e.target?.closest ? e.target.closest('[data-art-target-preset]') : (e.target?.dataset?.artTargetPreset ? e.target : null);
      const val = Number(btn?.dataset?.artTargetPreset || 0);
      if (!val) return;
      const subjects = getActiveComboSubjectsClient();
      const presetMap = getQuickTargetPresetClient(val, subjects);
      artState.customSubjectTargets = presetMap;
      artState.studentQuestionTargetOverrides = {};
      if ($('artTargetScoreInput')) $('artTargetScoreInput').value = String(val);
      markBuilderDirtyAndRefresh();
      showToast(`⚡ 已按 ${val} 分档反推第一层六科目标分数！`);
    });
    $('artOpenQuestionDiagBtn')?.addEventListener('click', () => openQuestionDiagModal());
    $('artOpenQDiagFromTargetsBtn')?.addEventListener('click', () => openQuestionDiagModal());
    $('artQDiagCloseBtn')?.addEventListener('click', closeQuestionDiagModal);
    $('artQDiagCancelBtn')?.addEventListener('click', closeQuestionDiagModal);
    $('artQDiagApplyBtn')?.addEventListener('click', applyQuestionDiagAndSync);
    const handleQDiagContainerClick = e => {
      const t = e.target;
      if (t === $('artQuestionDiagModalBackdrop')) { closeQuestionDiagModal(); return; }
      const tabBtn = t?.closest ? t.closest('[data-art-qdiag-tab]') : (t?.dataset?.artQdiagTab ? t : null);
      if (tabBtn?.dataset?.artQdiagTab) {
        artState.qDiagActiveSubj = tabBtn.dataset.artQdiagTab;
        renderQuestionDiagModal();
        return;
      }
      if (t?.id === 'artQDiagPrefillBtn' || t?.closest?.('#artQDiagPrefillBtn')) {
        const sk = artState.qDiagActiveSubj;
        if (artState.studentQuestionStarts?.[sk]) delete artState.studentQuestionStarts[sk];
        renderQuestionDiagModal();
        showToast('⚡ 已按当前单科摸底分自动预填各题号起步分');
        return;
      }
      if (t?.id === 'artQDiagResetOverridesBtn' || t?.closest?.('#artQDiagResetOverridesBtn')) {
        const sk = artState.qDiagActiveSubj;
        if (artState.studentQuestionTargetOverrides?.[sk]) delete artState.studentQuestionTargetOverrides[sk];
        renderQuestionDiagModal();
        showToast('↺ 本科已恢复继承第一层系统推荐题号得分');
        return;
      }
      const qStartBtn = t?.closest ? t.closest('[data-art-qdiag-qstart]') : (t?.dataset?.artQdiagQstart ? t : null);
      if (qStartBtn?.dataset?.artQdiagQstart) {
        const sk = artState.qDiagActiveSubj;
        const slotId = qStartBtn.dataset.artQdiagQstart;
        const val = Number(qStartBtn.dataset.val || 0);
        artState.studentQuestionStarts[sk] = artState.studentQuestionStarts[sk] || {};
        artState.studentQuestionStarts[sk][slotId] = val;
        renderQuestionDiagModal();
        return;
      }
      const chapBtn = t?.closest ? t.closest('[data-art-qdiag-chapter]') : (t?.dataset?.artQdiagChapter ? t : null);
      if (chapBtn?.dataset?.artQdiagChapter) {
        const sk = chapBtn.dataset.artQdiagSubj || artState.qDiagActiveSubj;
        if (artState.profile?.profileId) {
          artState.lightCatSubject = sk;
          openLightCategoryModal('all', sk).then(() => {
            const cTitle = chapBtn.dataset.artQdiagChaptitle || '';
            const kw = cTitle.replace(/^第?\d+[讲专题]?\s*/, '').slice(0, 6);
            if (kw && $('artLightCatSearchInput')) {
              $('artLightCatSearchInput').value = kw;
              artState.lightCatSearch = kw;
              loadLightCategoryModalRows();
            }
          });
        } else {
          showToast(`已定位 D1 章节：${chapBtn.dataset.artQdiagChaptitle || chapBtn.dataset.artQdiagChapter}（生成方案后可直查对应考点消灯明细）`);
        }
      }
    };
    $('artQuestionDiagModalBackdrop')?.addEventListener('click', handleQDiagContainerClick);
    $('artDiagPaneQuestions')?.addEventListener('click', handleQDiagContainerClick);
    const handleQDiagScoreInput = e => {
      const startEl = e.target?.dataset?.artQdiagStart ? e.target : null;
      const targetEl = e.target?.dataset?.artQdiagTarget ? e.target : null;
      const sk = artState.qDiagActiveSubj;
      if (startEl) {
        const slotId = startEl.dataset.artQdiagStart;
        const rawStr = String(startEl.value ?? '').trim();
        const activeTyping = typeof document !== 'undefined' && document.activeElement === startEl && e.type === 'input';
        if (activeTyping && rawStr === '') return;
        const maxS = Number(startEl.dataset.artQdiagMax || 100);
        const val = Math.max(0, Math.min(maxS, sk === 'en' ? Math.round(Number(rawStr || 0) * 2) / 2 : Math.round(Number(rawStr || 0))));
        artState.studentQuestionStarts[sk] = artState.studentQuestionStarts[sk] || {};
        artState.studentQuestionStarts[sk][slotId] = val;
        if (!activeTyping) renderQuestionDiagModal();
        return;
      }
      if (targetEl) {
        const slotId = targetEl.dataset.artQdiagTarget;
        const rawStr = String(targetEl.value ?? '').trim();
        const activeTyping = typeof document !== 'undefined' && document.activeElement === targetEl && e.type === 'input';
        if (activeTyping && rawStr === '') return;
        const maxS = Number(targetEl.dataset.artQdiagMax || 100);
        const val = Math.max(0, Math.min(maxS, sk === 'en' ? Math.round(Number(rawStr || 0) * 2) / 2 : Math.round(Number(rawStr || 0))));
        artState.studentQuestionTargetOverrides[sk] = artState.studentQuestionTargetOverrides[sk] || {};
        artState.studentQuestionTargetOverrides[sk][slotId] = val;
        if (!activeTyping) renderQuestionDiagModal();
      }
    };
    $('artQuestionDiagModalBackdrop')?.addEventListener('input', handleQDiagScoreInput);
    $('artQuestionDiagModalBackdrop')?.addEventListener('change', handleQDiagScoreInput);
    $('artDiagPaneQuestions')?.addEventListener('input', handleQDiagScoreInput);
    $('artDiagPaneQuestions')?.addEventListener('change', handleQDiagScoreInput);

    // 独立页四：返回总览、筛选与搜索
    $('artMotherBackOverviewBtn')?.addEventListener('click', renderMotherOverview);
    $('artMotherChapterSelect')?.addEventListener('change', e => {
      artState.motherBank.chapterId = e.target.value || 'all';
      loadMotherBankPage(1);
    });
    $('artMotherDiffSelect')?.addEventListener('change', e => {
      artState.motherBank.difficulty = e.target.value || 'all';
      loadMotherBankPage(1);
    });
    $('artMotherTypeSelect')?.addEventListener('change', e => {
      artState.motherBank.qtype = e.target.value || 'all';
      loadMotherBankPage(1);
    });
    $('artMotherSearchBtn')?.addEventListener('click', () => {
      artState.motherBank.keyword = $('artMotherSearchInput')?.value?.trim() || '';
      loadMotherBankPage(1);
    });
    $('artMotherSearchInput')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        artState.motherBank.keyword = e.target.value?.trim() || '';
        loadMotherBankPage(1);
      }
    });
    $('artMotherToggleAllAnsBtn')?.addEventListener('click', () => {
      if (artState.motherBank.previewOnly) return;
      artState.motherBank.expandAll = !artState.motherBank.expandAll;
      if ($('artMotherToggleAllAnsBtn')) {
        $('artMotherToggleAllAnsBtn').textContent = artState.motherBank.expandAll ? '🔼 收起本页全部解析' : '📖 展开本页全部多维解析';
      }
      renderMotherSubjectBank();
    });
    document.addEventListener('change', e => {
      if (e.target && e.target.id === 'artWeekPageJumpSelect') {
        artState.scheduleWeekPage = Math.max(1, Number(e.target.value || 1));
        renderWeeklySchedulePager();
      }
    });
    const onOfflineTotalInput = () => {
      artState.customLessonsBySubject = null;
      markBuilderDirtyAndRefresh();
    };
    const handleSubjBaselineChange = e => {
      const inp = e.target?.closest ? e.target.closest('[data-art-subj-base]') : (e.target?.dataset?.artSubjBase ? e.target : null);
      const sk = inp?.dataset?.artSubjBase;
      if (!sk) return;
      const rawStr = String(inp.value ?? '').trim();
      const activeTyping = typeof document !== 'undefined' && document.activeElement === inp && e.type === 'input';
      if (activeTyping && rawStr === '') return;
      const maxS = SUBJECT_MAX_SCORES[sk] || 100;
      const val = Math.max(0, Math.min(maxS, Math.round(Number(rawStr || 0))));
      artState.subjectBaselines = { ...(artState.subjectBaselines || {}) };
      artState.subjectBaselines[sk] = val;
      artState.subjectBaselinesCustomized = true;
      artState.customSubjectTargets = null;
      const subjects = getActiveComboSubjectsClient();
      const sum = subjects.reduce((s, k) => s + Math.max(0, Math.min(SUBJECT_MAX_SCORES[k] || 100, Math.round(Number(artState.subjectBaselines[k] || 0)))), 0);
      if ($('artBaselineScoreInput')) $('artBaselineScoreInput').value = String(sum);
      if (activeTyping) {
        artState.builderDirty = true;
        updateLessonHintPreview();
        renderKpiStrip();
        syncCatalogDirtyBanner();
        return;
      }
      markBuilderDirtyAndRefresh();
    };

    $('artBaselineScoreInput')?.addEventListener('input', onBaselineTotalInput);
    $('artBaselineScoreInput')?.addEventListener('change', onBaselineTotalInput);
    $('artTargetScoreInput')?.addEventListener('input', onTargetTotalInput);
    $('artTargetScoreInput')?.addEventListener('change', onTargetTotalInput);
    $('artToggleSubjectScoresBtn')?.addEventListener('click', () => toggleSubjectBaselinesPanel());
    $('artResetSubjectScoresBtn')?.addEventListener('click', () => {
      artState.subjectBaselinesCustomized = false;
      artState.customSubjectTargets = null;
      const total = Number($('artBaselineScoreInput')?.value || 320);
      artState.subjectBaselines = estimateDefaultSubjectBaselinesClient(total, getActiveComboSubjectsClient());
      renderSubjectBaselinesPanel();
      markBuilderDirtyAndRefresh();
      showToast('↻ 已按摸底总分与选科组合重新智能估算各科基础分');
    });
    $('artSubjectBaselinesGrid')?.addEventListener('input', handleSubjBaselineChange);
    $('artSubjectBaselinesGrid')?.addEventListener('change', handleSubjBaselineChange);
    $('artPullBaselineBtn')?.addEventListener('click', pullSiteBaselineScore);
    $('artComboSelect')?.addEventListener('change', e => {
      applyComboCheckboxes(e.target.value);
      artState.customSubjectTargets = null;
      artState.customLessonsBySubject = null;
      artState.subjectBaselinesCustomized = false;
      const total = Number($('artBaselineScoreInput')?.value || 320);
      artState.subjectBaselines = estimateDefaultSubjectBaselinesClient(total, getActiveComboSubjectsClient());
      markBuilderDirtyAndRefresh();
    });
    $('artStartDateInput')?.addEventListener('input', () => { syncDatesFromDays(); markBuilderDirtyAndRefresh(); });
    $('artStartDateInput')?.addEventListener('change', () => { syncDatesFromDays(); markBuilderDirtyAndRefresh(); });
    $('artTotalDaysInput')?.addEventListener('input', () => { syncDatesFromDays(); markBuilderDirtyAndRefresh(); });
    $('artTotalDaysInput')?.addEventListener('change', () => { syncDatesFromDays(); markBuilderDirtyAndRefresh(); });
    $('artEndDateInput')?.addEventListener('input', () => { syncDaysFromDates(); markBuilderDirtyAndRefresh(); });
    $('artEndDateInput')?.addEventListener('change', () => { syncDaysFromDates(); markBuilderDirtyAndRefresh(); });
    $('artMondayRestCheck')?.addEventListener('change', markBuilderDirtyAndRefresh);
    $('artOfflineLessonsInput')?.addEventListener('input', onOfflineTotalInput);
    $('artOfflineLessonsInput')?.addEventListener('change', onOfflineTotalInput);

    const handleStrategyInput = e => {
      const targetAttrEl = e.target?.dataset?.artStratTarget ? e.target : null;
      const lessonAttrEl = e.target?.dataset?.artStratLesson ? e.target : null;
      if (targetAttrEl) {
        const sk = targetAttrEl.dataset.artStratTarget;
        const rawStr = String(targetAttrEl.value ?? '').trim();
        const activeTyping = typeof document !== 'undefined' && document.activeElement === targetAttrEl && e.type === 'input';
        const curTable = buildSubjectScoreStrategyClient();
        const maxS = SUBJECT_MAX_SCORES[sk] || 100;
        const minS = Math.min(maxS, Math.round(Number(curTable.subjectBaselines?.[sk] || 0)));
        if (activeTyping && (rawStr === '' || Number(rawStr) < minS)) return;
        const nextTargets = Object.fromEntries(curTable.rows.map(r => [r.subjectKey, r.targetScore]));
        nextTargets[sk] = Math.max(minS, Math.min(maxS, Math.round(Number(rawStr || minS))));
        artState.customSubjectTargets = nextTargets;
        const sumT = Object.values(nextTargets).reduce((s, v) => s + Number(v || 0), 0);
        if ($('artTargetScoreInput')) $('artTargetScoreInput').value = String(sumT);
        if (activeTyping) {
          artState.builderDirty = true;
          renderKpiStrip();
          syncCatalogDirtyBanner();
          const bar = $('artStrategyConservationBar');
          if (bar) bar.classList.add('is-edited');
          return;
        }
        markBuilderDirtyAndRefresh();
        return;
      }
      if (lessonAttrEl) {
        const sk = lessonAttrEl.dataset.artStratLesson;
        const rawStr = String(lessonAttrEl.value ?? '').trim();
        const activeTyping = typeof document !== 'undefined' && document.activeElement === lessonAttrEl && e.type === 'input';
        if (activeTyping && rawStr === '') return;
        const curTable = buildSubjectScoreStrategyClient();
        const nextLessons = Object.fromEntries(curTable.rows.map(r => [r.subjectKey, r.offlineLessons]));
        nextLessons[sk] = Math.max(0, Math.min(450, Math.trunc(Number(rawStr || 0))));
        artState.customLessonsBySubject = nextLessons;
        const sumL = Math.min(450, Object.values(nextLessons).reduce((s, v) => s + Number(v || 0), 0));
        if ($('artOfflineLessonsInput')) $('artOfflineLessonsInput').value = String(sumL);
        if (activeTyping) {
          artState.builderDirty = true;
          updateLessonHintPreview();
          renderKpiStrip();
          syncCatalogDirtyBanner();
          return;
        }
        markBuilderDirtyAndRefresh();
      }
    };
    $('artStrategySummaryCard')?.addEventListener('input', handleStrategyInput);
    $('artStrategySummaryCard')?.addEventListener('change', handleStrategyInput);
    $('artStrategySummaryCard')?.addEventListener('click', e => {
      const target = e.target;
      if (target?.dataset?.artOpenQdiag || target?.closest?.('[data-art-open-qdiag]')) {
        openQuestionDiagModal();
        return;
      }
      if (target?.id === 'artStrategyResetBtn' || target?.closest?.('#artStrategyResetBtn')) {
        artState.customSubjectTargets = null;
        artState.customLessonsBySubject = null;
        artState.studentQuestionTargetOverrides = {};
        updateTierPreview();
        showToast('↻ 已恢复算法按强弱梯度智能拆解分科目标与课次');
        return;
      }
      if (target?.id === 'artStrategyApplyBtn' || target?.closest?.('#artStrategyApplyBtn')) {
        generatePlan({ keepBuilderOpen: true });
        return;
      }
      const expBtn = target?.closest ? target.closest('[data-art-strat-expand]') : (target?.dataset?.artStratExpand ? target : null);
      if (expBtn?.dataset?.artStratExpand) {
        const sk = expBtn.dataset.artStratExpand;
        if (artState.strategyExpandedSubjects.has(sk)) artState.strategyExpandedSubjects.delete(sk);
        else artState.strategyExpandedSubjects.add(sk);
        renderStrategySummaryCard();
        return;
      }
      const nodeBtn = target?.closest ? target.closest('[data-art-strat-nodes]') : (target?.dataset?.artStratNodes ? target : null);
      if (nodeBtn?.dataset?.artStratNodes) {
        openLightCategoryModal('all', nodeBtn.dataset.artStratNodes);
      }
    });
    $('artPartStartDateInput')?.addEventListener('input', markBuilderDirtyAndRefresh);
    $('artPartStartDateInput')?.addEventListener('change', markBuilderDirtyAndRefresh);
    $('artPartSpanInput')?.addEventListener('input', markBuilderDirtyAndRefresh);
    $('artPartSpanInput')?.addEventListener('change', markBuilderDirtyAndRefresh);
    $('artWeekdayChips')?.addEventListener('change', markBuilderDirtyAndRefresh);
    $('artSubjectCheckChips')?.addEventListener('change', markBuilderDirtyAndRefresh);
    $('artFill4hLessonsBtn')?.addEventListener('click', fill4hBaselineLessons);
    $('artGeneratePlanBtn')?.addEventListener('click', () => generatePlan());
    $('artToggleBuilderBtn')?.addEventListener('click', () => {
      const card = $('artPlanBuilderCard');
      if (!card) return;
      const hiddenNow = card.classList.toggle('hidden');
      if (!hiddenNow) updateLessonHintPreview();
    });
    $('artBackHomeBtn')?.addEventListener('click', closeWorkbench);

    $('artBuilderMasteryBtn')?.addEventListener('click', () => openMasteryModal('builder'));
    $('artOpenMasteryBtn')?.addEventListener('click', () => openMasteryModal('profile'));
    document.addEventListener('click', e => {
      if (e.target.id === 'artInlineEditMasteryBtn') openMasteryModal('profile');
    });
    $('artMasteryCloseBtn')?.addEventListener('click', () => $('artMasteryModalBackdrop')?.classList.add('hidden'));
    $('artMasteryCancelBtn')?.addEventListener('click', () => $('artMasteryModalBackdrop')?.classList.add('hidden'));
    $('artMasterySearchInput')?.addEventListener('input', renderMasteryModal);
    $('artMasteryAutoBtn')?.addEventListener('click', () => {
      artState.draftMastery = { chapters: {}, nodes: {} };
      renderMasteryModal();
      showToast('🤖 已按当前目标分数恢复各科节点智能三类分流！');
    });
    $('artMasterySaveBtn')?.addEventListener('click', saveMasteryFromModal);
    $('artMasteryQuickBaseline')?.addEventListener('input', e => {
      const val = Number(e.target.value || 320);
      if ($('artBaselineScoreInput')) $('artBaselineScoreInput').value = String(val);
      updateTierPreview();
      if ($('artMasteryQuickTierPill')) $('artMasteryQuickTierPill').textContent = classifyTierClient(val).label;
      renderMasteryModal();
    });
    $('artMasteryQuickCombo')?.addEventListener('change', async e => {
      const combo = e.target.value || '政史地';
      if ($('artComboSelect')) $('artComboSelect').value = combo;
      applyComboCheckboxes(combo);
      const subjs = getActiveMasteryTargetSubjects();
      if (!subjs.includes(artState.masteryActiveSubj)) artState.masteryActiveSubj = subjs[0] || 'math';
      await ensureCatalogLoaded(subjs);
      renderMasteryModal();
    });
    $('artMasteryQuickGenBtn')?.addEventListener('click', async () => {
      const val = Number($('artMasteryQuickBaseline')?.value || 320);
      if ($('artBaselineScoreInput')) $('artBaselineScoreInput').value = String(val);
      const combo = $('artMasteryQuickCombo')?.value;
      if (combo && $('artComboSelect')) $('artComboSelect').value = combo;
      updateTierPreview();
      $('artMasteryModalBackdrop')?.classList.add('hidden');
      await generatePlan();
    });

    $('artOpenLessonAdjustBtn')?.addEventListener('click', openLessonAdjustModal);
    $('artLessonAdjustCloseBtn')?.addEventListener('click', () => $('artLessonAdjustModalBackdrop')?.classList.add('hidden'));
    $('artLessonAdjustCancelBtn')?.addEventListener('click', () => $('artLessonAdjustModalBackdrop')?.classList.add('hidden'));
    $('artAdjResetBtn')?.addEventListener('click', () => { artState.adjustDeltas = {}; renderLessonAdjustModal(); });
    $('artAdjQuickPlusBtn')?.addEventListener('click', () => {
      const subjs = (artState.lessonInventory?.subjects || []).map(s => s.subjectKey);
      if (subjs[0]) artState.adjustDeltas[subjs[0]] = Number(artState.adjustDeltas[subjs[0]] || 0) + 1;
      if (subjs[1]) artState.adjustDeltas[subjs[1]] = Number(artState.adjustDeltas[subjs[1]] || 0) + 1;
      renderLessonAdjustModal();
    });
    $('artAdjQuickMinusBtn')?.addEventListener('click', () => {
      const sorted = (artState.lessonInventory?.subjects || [])
        .slice()
        .sort((a, b) => (b.remainingLessons + Number(artState.adjustDeltas[b.subjectKey] || 0)) - (a.remainingLessons + Number(artState.adjustDeltas[a.subjectKey] || 0)));
      if (sorted[0]) artState.adjustDeltas[sorted[0].subjectKey] = Number(artState.adjustDeltas[sorted[0].subjectKey] || 0) - 1;
      if (sorted[1]) artState.adjustDeltas[sorted[1].subjectKey] = Number(artState.adjustDeltas[sorted[1].subjectKey] || 0) - 1;
      renderLessonAdjustModal();
    });
    $('artLessonAdjustSubmitBtn')?.addEventListener('click', submitLessonAdjust);

    $('artRecentProfileSelect')?.addEventListener('change', async e => {
      const pid = e.target.value;
      if (!pid) return;
      try { localStorage.setItem(ACTIVE_PROFILE_KEY, pid); } catch (_) {}
      const profData = await apiCall(`/api/v1/art-sprint/profile?profileId=${encodeURIComponent(pid)}`);
      if (profData.profile) {
        artState.profile = profData.profile;
        artState.tasks = profData.tasks || [];
        syncLightStateFromPayload(profData, { resetExpand: true });
        artState.lessonInventory = profData.lessonInventory || null;
        syncBuilderLessonInputsFromProfile(artState.profile);
        renderWorkbenchState();
        const firstStudy = artState.tasks.find(t => t.taskKind === 'study') || artState.tasks[0];
        if (firstStudy) await selectDayTask(firstStudy.taskId);
        if (artState.activeTab !== 'schedule') await switchArtTab(artState.activeTab);
      }
    });

    $('artPrintTaskBtn')?.addEventListener('click', printCurrentTask);
    $('artToggleGradeBtn')?.addEventListener('click', () => {
      $('artGradingPanel')?.classList.toggle('hidden');
      renderGradingChips();
    });
    $('artToggleAnsBtn')?.addEventListener('click', () => {
      artState.showAnswers = !artState.showAnswers;
      renderActiveTaskPane();
    });
    $('artResetAllRightBtn')?.addEventListener('click', () => {
      artState.wrongSet.clear();
      renderGradingChips();
    });
    $('artSubmitGradeBtn')?.addEventListener('click', submitGrading);

    $('artReopenRedModalBtn')?.addEventListener('click', () => {
      if (!artState.activeTask) return;
      const qs = artState.activeQuestions || [];
      const total = qs.length;
      const wrongCnt = (artState.activeTask.wrongQIds || []).length;
      const acc = total ? (total - wrongCnt) / total : 1;
      const missedCore = (artState.activeTask.coreMotherQIds || []).filter(id => (artState.activeTask.wrongQIds || []).includes(id));
      const deltaDays = (wrongCnt >= 4 || acc < 0.45) ? 2 : 1;
      const penalty = Math.round(Math.max(5, Math.min(18, wrongCnt * 2.5 + missedCore.length * 4)));
      const curTarget = Number(artState.profile?.currentTargetScore || 400);
      const base = Number(artState.profile?.baselineTotalScore || 320);
      const newTarget = Math.max(Math.min(curTarget, Math.round(base + 5)), Math.round(curTarget - penalty));
      openRedLightModal({
        grading: { redLightReason: artState.activeTask.redLightReason },
        remedyPack: artState.activeTask.remedyPack,
        optionA: { deltaDays, keepTargetScore: curTarget, summary: `插入 ${deltaDays} 天《薄弱补救包》巩固，后续未学计划顺延 ${deltaDays} 天，总目标 ${curTarget} 分保持不变。` },
        optionB: { newTargetScore: newTarget, summary: `保持原截止日期不变，跳过薄弱进阶分支，预计达成总分从 ${curTarget} 分调整至 ${newTarget} 分。` }
      });
    });

    $('artChooseOptionABtn')?.addEventListener('click', () => applyRedLightDecision('extend_days'));
    $('artChooseOptionBBtn')?.addEventListener('click', () => applyRedLightDecision('lower_target'));

    $('homeCockpitToggleLagBtn')?.addEventListener('click', () => {
      const base = artState.homeProgress;
      const baseWarn = Boolean(base?.warningSummary?.hasWarning);
      if (artState.homeCockpitMode === 'default') {
        artState.homeCockpitMode = baseWarn ? 'normal' : 'lag';
      } else {
        artState.homeCockpitMode = 'default';
      }
      renderHomeOverallCockpit();
    });
    $('homeCockpitMatrixToggleBtn')?.addEventListener('click', () => {
      artState.homeMatrixExpanded = !artState.homeMatrixExpanded;
      renderHomeOverallCockpit();
    });
    $('homeCockpitProfileSelect')?.addEventListener('change', ev => {
      const val = ev.target?.value || '';
      artState.homeCockpitMode = 'default';
      loadHomeOverallProgress({ profileId: val });
    });

    $('artPullYesterdayBtn')?.addEventListener('click', () => loadRecitationTab({ loadSample: false }));
    $('artLoadYesterdaySampleBtn')?.addEventListener('click', () => loadRecitationTab({ loadSample: true }));
    $('artCommitVerifyHandoffBtn')?.addEventListener('click', commitYesterdayHandoff);
    $('artExportWrongBookBlankBtn')?.addEventListener('click', async e => {
      if (!artState.profile?.profileId || !window.MingshiDownloads) {
        showToast('请先生成方案后再导出专属错题本 Word');
        return;
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'wrong_book_blank',
        profileId: artState.profile.profileId,
        subjectKey: artState.wbSubjFilter || 'all',
        status: artState.wbStatusFilter || 'all'
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成空白重练版...' });
    });
    $('artExportWrongBookFullBtn')?.addEventListener('click', async e => {
      if (!artState.profile?.profileId || !window.MingshiDownloads) {
        showToast('请先生成方案后再导出专属错题本 Word');
        return;
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'wrong_book_full',
        profileId: artState.profile.profileId,
        subjectKey: artState.wbSubjFilter || 'all',
        status: artState.wbStatusFilter || 'all'
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成全解析版...' });
    });

    $('artRefreshRecitBtn')?.addEventListener('click', () => loadRecitationTab());
    $('artExportRecitDocxBtn')?.addEventListener('click', async e => {
      if (!artState.activeTask?.taskId || !window.MingshiDownloads) {
        showToast('请先在每日任务单标签页选择一个有效学习日');
        return;
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'recitation_sheet',
        taskId: artState.activeTask.taskId,
        profileId: artState.profile?.profileId || '',
        options: { recitMode: artState.tabRecitMode || 'full' }
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成 Word...' });
    });
    $('artRefreshPrepBtn')?.addEventListener('click', loadTeacherPrepTab);
    $('artRefreshMocksBtn')?.addEventListener('click', loadMocksTab);

    $('artQuickHighlightBtn')?.addEventListener('click', async () => {
      const txt = $('artQuickHighlightInput')?.value?.trim() || '';
      const subj = $('artQuickHighlightSubj')?.value || 'cn';
      if (txt.length < 2) {
        showToast('请输入至少 2 个字的背诵要点');
        return;
      }
      try {
        await saveHighlightedToTomorrow(subj, txt, '');
        $('artQuickHighlightInput').value = '';
      } catch (err) {
        showToast(`添加失败：${err.message}`, 3200);
      }
    });

    $('artGenerateMockNowBtn')?.addEventListener('click', async () => {
      if (!artState.profile) return;
      const btn = $('artGenerateMockNowBtn');
      btn.disabled = true;
      try {
        const res = await apiCall('/api/v1/art-sprint/mocks/generate', {
          method: 'POST',
          body: { profileId: artState.profile.profileId, subjectScope: $('artMockScopeSelect')?.value || 'all' }
        });
        artState.activeMock = res.mockExam;
        artState.mockWrongSet.clear();
        await loadMocksTab();
        showToast('📝 进度匹配阶段模考卷已生成！');
      } catch (err) {
        showToast(`组卷失败：${err.message}`, 3200);
      } finally {
        btn.disabled = false;
      }
    });

    $('artSubmitExtMockBtn')?.addEventListener('click', async () => {
      if (!artState.profile) return;
      const scores = {};
      document.querySelectorAll('.art-ext-score-input').forEach(inp => {
        if (inp.value !== '') scores[inp.dataset.extSubj] = Number(inp.value);
      });
      if (!Object.keys(scores).length) {
        showToast('请至少填写 1 科外部试卷得分');
        return;
      }
      const btn = $('artSubmitExtMockBtn');
      btn.disabled = true;
      try {
        const res = await apiCall('/api/v1/art-sprint/mocks/external-record', {
          method: 'POST',
          body: {
            profileId: artState.profile.profileId,
            examTitle: $('artExtExamTitle')?.value?.trim() || '市面模拟卷 / 校内联考实战',
            examDate: $('artExtExamDate')?.value || todayShanghaiIso(),
            subjectScores: scores
          }
        });
        if (res.profile) artState.profile = res.profile;
        renderWorkbenchState();
        await loadMocksTab();
        showToast('📊 实战模拟卷分数已录入并更新高考预期分数区间！', 3400);
      } catch (err) {
        showToast(`录入失败：${err.message}`, 3200);
      } finally {
        btn.disabled = false;
      }
    });

    // 计划书导出弹窗与 Word 下载
    $('artExportProposalBtn')?.addEventListener('click', openProposalModal);
    $('artCloseProposalBtn')?.addEventListener('click', () => $('artProposalModalBackdrop')?.classList.add('hidden'));
    $('artProposalAdjustBtn')?.addEventListener('click', () => {
      $('artProposalModalBackdrop')?.classList.add('hidden');
      $('artPlanBuilderCard')?.classList.remove('hidden');
      const targetInp = $('artTargetScoreInput');
      if (targetInp) {
        targetInp.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setTimeout(() => targetInp.focus(), 180);
      }
    });
    $('artPrintProposalNowBtn')?.addEventListener('click', e => {
      if (blockIfGuestExport()) return;
      if (artState.profile?.profileId && window.MingshiDownloads) {
        window.MingshiDownloads.exportDocx({
          docType: 'proposal',
          profileId: artState.profile.profileId
        }, { triggerBtn: e.currentTarget, loadingText: '⏳ 正在生成 Word...' });
        return;
      }
      document.body.classList.add('art-printing-proposal');
      const cleanup = () => document.body.classList.remove('art-printing-proposal');
      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(() => { window.print(); setTimeout(cleanup, 1200); }, 60);
    });
    $('artPrintProposalWebBtn')?.addEventListener('click', () => {
      if (blockIfGuestExport()) return;
      document.body.classList.add('art-printing-proposal');
      const cleanup = () => document.body.classList.remove('art-printing-proposal');
      window.addEventListener('afterprint', cleanup, { once: true });
      setTimeout(() => { window.print(); setTimeout(cleanup, 1200); }, 60);
    });

    // 全局划词加入明日背诵
    let selDebounce = null;
    document.addEventListener('mouseup', () => setTimeout(updateArtSelectionPopover, 25));
    document.addEventListener('touchend', () => setTimeout(updateArtSelectionPopover, 125));
    document.addEventListener('selectionchange', () => {
      if (selDebounce) clearTimeout(selDebounce);
      selDebounce = setTimeout(updateArtSelectionPopover, 180);
    });
    $('artSelectionSaveBtn')?.addEventListener('mousedown', e => e.preventDefault());
    $('artSelectionSaveBtn')?.addEventListener('click', async e => {
      e.preventDefault();
      e.stopPropagation();
      const pending = artState.pendingSelection;
      if (!pending) return;
      hideArtSelectionPopover();
      try { window.getSelection()?.removeAllRanges(); } catch (_) {}
      try {
        await saveHighlightedToTomorrow(pending.subjectKey, pending.text, pending.sourceQId);
      } catch (err) {
        showToast(`加入明日背诵失败：${err.message}`, 3200);
      }
    });

    // 《全科考点目录消灯总表》搜索与多选 & 分类明细弹窗 & 靶向讲义弹窗事件
    $('artLightCatCloseBtn')?.addEventListener('click', closeLightCategoryModal);
    $('artLightCategoryModalBackdrop')?.addEventListener('click', ev => {
      if (ev.target && ev.target.id === 'artLightCategoryModalBackdrop') closeLightCategoryModal();
    });
    $('artLightCatClearSelBtn')?.addEventListener('click', () => {
      artState.selectedLightNodeIds.clear();
      syncLightSelectionCounters();
      if (artState.expandedLightSubj && $('artLtTableContainer')) renderLightTableRowsOnly();
      if (artState.lightCatModalOpen && $('artLightCatTableContainer')) renderLightCategoryTableOnly();
    });
    $('artLightCatBatchHandoutBtn')?.addEventListener('click', ev => {
      const ids = [...artState.selectedLightNodeIds];
      if (!ids.length) {
        showToast('请先在分类明细列表中勾选至少 1 个需要生成讲义的考点');
        return;
      }
      openTargetedHandoutModal({ nodeIds: ids, triggerBtn: ev.currentTarget });
    });
    $('artLightCatExportDocxBtn')?.addEventListener('click', ev => {
      exportLightCategoryDocx(ev.currentTarget);
    });

    $('artTargetedHandoutCloseBtn')?.addEventListener('click', () => {
      $('artTargetedHandoutModalBackdrop')?.classList.add('hidden');
    });
    $('artExportHandoutStudentDocxBtn')?.addEventListener('click', async e => {
      if (!artState.profile?.profileId || !artState.targetedHandout || !window.MingshiDownloads) {
        showToast('请先生成讲义后再导出 Word');
        return;
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'targeted_handout_student',
        profileId: artState.profile.profileId,
        handout: artState.targetedHandout,
        nodeIds: artState.targetedHandout.nodeIds || []
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成学生版 Word...' });
    });
    $('artExportHandoutTeacherDocxBtn')?.addEventListener('click', async e => {
      if (!artState.profile?.profileId || !artState.targetedHandout || !window.MingshiDownloads) {
        showToast('请先生成讲义后再导出 Word');
        return;
      }
      await window.MingshiDownloads.exportDocx({
        docType: 'targeted_handout_teacher',
        profileId: artState.profile.profileId,
        handout: artState.targetedHandout,
        nodeIds: artState.targetedHandout.nodeIds || []
      }, { triggerBtn: e.currentTarget, loadingText: '⏳ 生成老师版 Word...' });
    });

    document.addEventListener('input', ev => {
      if (ev.target && ev.target.id === 'artLtSearchInput') {
        artState.lightSearch = ev.target.value || '';
        artState.lightPage = 1;
        if (artState.lightSearchTimer) clearTimeout(artState.lightSearchTimer);
        artState.lightSearchTimer = setTimeout(() => {
          loadExpandedLightSubjectRows({ rowsOnly: true });
        }, 250);
      } else if (ev.target && ev.target.id === 'artLightCatSearchInput') {
        artState.lightCatSearch = ev.target.value || '';
        artState.lightCatPage = 1;
        if (artState.lightCatSearchTimer) clearTimeout(artState.lightCatSearchTimer);
        artState.lightCatSearchTimer = setTimeout(() => {
          loadLightCategoryModalRows();
        }, 250);
      }
    });

    document.addEventListener('change', ev => {
      const target = ev.target;
      if (!target) return;
      if (target.id === 'artLtCheckAllPage') {
        const checked = Boolean(target.checked);
        (artState.lightRows || []).forEach(r => {
          if (!r?.nodeId) return;
          if (checked) artState.selectedLightNodeIds.add(r.nodeId);
          else artState.selectedLightNodeIds.delete(r.nodeId);
        });
        renderLightTableRowsOnly();
        if (artState.lightCatModalOpen && $('artLightCatTableContainer')) renderLightCategoryTableOnly();
        return;
      }
      if (target.dataset?.artLtCheck) {
        const nid = target.dataset.artLtCheck;
        if (target.checked) artState.selectedLightNodeIds.add(nid);
        else artState.selectedLightNodeIds.delete(nid);
        syncLightSelectionCounters();
        const allChk = $('artLtCheckAllPage');
        if (allChk && Array.isArray(artState.lightRows) && artState.lightRows.length) {
          allChk.checked = artState.lightRows.every(r => artState.selectedLightNodeIds.has(r.nodeId));
        }
        if (artState.lightCatModalOpen && $('artLightCatTableContainer')) renderLightCategoryTableOnly();
        return;
      }
      if (target.id === 'artLightCatCheckAllPage') {
        const checked = Boolean(target.checked);
        (artState.lightCatRows || []).forEach(r => {
          if (!r?.nodeId) return;
          if (checked) artState.selectedLightNodeIds.add(r.nodeId);
          else artState.selectedLightNodeIds.delete(r.nodeId);
        });
        renderLightCategoryTableOnly();
        if (artState.expandedLightSubj && $('artLtTableContainer')) renderLightTableRowsOnly();
        return;
      }
      if (target.dataset?.artLtcatCheck) {
        const nid = target.dataset.artLtcatCheck;
        if (target.checked) artState.selectedLightNodeIds.add(nid);
        else artState.selectedLightNodeIds.delete(nid);
        syncLightSelectionCounters();
        const allChk = $('artLightCatCheckAllPage');
        if (allChk && Array.isArray(artState.lightCatRows) && artState.lightCatRows.length) {
          allChk.checked = artState.lightCatRows.every(r => artState.selectedLightNodeIds.has(r.nodeId));
        }
        if (artState.expandedLightSubj && $('artLtTableContainer')) renderLightTableRowsOnly();
        return;
      }
      if (target.dataset?.artVerifyNode) {
        const nid = target.dataset.artVerifyNode;
        artState.handoutVerifyState[nid] = artState.handoutVerifyState[nid] || { checked: true, variantPassed: true, recitationPassed: true };
        artState.handoutVerifyState[nid].checked = Boolean(target.checked);
        return;
      }
      if (target.dataset?.artVerifyVar) {
        const nid = target.dataset.artVerifyVar;
        artState.handoutVerifyState[nid] = artState.handoutVerifyState[nid] || { checked: true, variantPassed: true, recitationPassed: true };
        artState.handoutVerifyState[nid].variantPassed = Boolean(target.checked);
        return;
      }
      if (target.dataset?.artVerifyRecit) {
        const nid = target.dataset.artVerifyRecit;
        artState.handoutVerifyState[nid] = artState.handoutVerifyState[nid] || { checked: true, variantPassed: true, recitationPassed: true };
        artState.handoutVerifyState[nid].recitationPassed = Boolean(target.checked);
      }
    });
  }

  async function loadHomeCatalogStats() {
    const grid = $('artMotherSubjGrid');
    const summaryBadge = $('motherOverviewSummaryBadge');
    if (!grid && !summaryBadge) return;
    try {
      const data = await apiCall('/api/v1/art-sprint/catalog-stats');
      if (!data?.ok) return;
      if (summaryBadge) {
        summaryBadge.textContent = `全科六科真题母题 ${data.totalQuestions || 0} 题 · ${data.totalNodes || 2467} 考点`;
      }
      if (grid && Array.isArray(data.subjects)) {
        for (const s of data.subjects) {
          const statBadge = grid.querySelector(`[data-mother-stat="${s.key}"]`);
          if (!statBadge) continue;
          const cnt = Number(s.questionCount || 0) > 0
            ? `${s.questionCount} 道母题`
            : `${Number(s.recitationCount || 0)} 条微练`;
          statBadge.textContent = cnt;
        }
      }
    } catch (_) {}
  }

  function init() {
    initDefaultDates();
    renderSubjectBaselinesPanel();
    renderSubjectTargetsBar();
    updateTierPreview();
    bindEvents();
    renderMotherTypeOptions(artState.motherBank.subjectKey, artState.motherBank.qtype || 'all');
    loadHomeCatalogStats();
    loadHomeOverallProgress();
    if (window.location.hash === '#art-sprint') {
      openWorkbench('custom');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
