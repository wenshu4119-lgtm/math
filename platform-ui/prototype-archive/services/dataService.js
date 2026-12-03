/* ==========================================================================
   Frontend Data Service & Local State Engine
   --------------------------------------------------------------------------
   Separates:
   1) Real client-side computation & persistence (screening report math,
      paper human-review validation, flashcard progress, practice grading,
      retest before/after delta, local archive append)
   2) Mock service calls (OCR paper structure simulation, teacher queue,
      parent baseline history, admin overview) — always tagged `_isMock: true`.
   3) Demo UI State Simulator ('normal' | 'loading' | 'empty' | 'error')
      so every module's Loading / Empty / Error / Retry states are inspectable.
   ========================================================================== */
(function (global) {
  'use strict';

  var NS = global.EduPlatform = global.EduPlatform || {};
  var STORAGE_KEY = 'edu_platform_ui_preview_v1';

  var defaultPersisted = {
    theme: 'light',
    role: 'portal', // 'portal' | 'student' | 'parent' | 'teacher' | 'admin'
    route: 'portal_home',
    studyScenario: 'online', // 'online' | 'offline'
    uiStateMode: 'normal', // 'normal' | 'loading' | 'empty' | 'error'
    selectedSubjects: ['math', 'english'],
    selectedGrade: '8',
    selectedSemester: 'shang',
    selectedKps: [],
    screeningMode: 'quiz', // 'quiz' | 'paper'
    screeningAnswers: {},
    screeningReport: null,
    paperState: {
      imageDataUrl: '',
      imageName: '',
      privacyConfirmed: false,
      ocrStatus: 'idle', // 'idle' | 'loading' | 'done' | 'error'
      ocrErrorMsg: '',
      examName: '',
      rows: [],
      allReviewedConfirmed: false,
      isMockOcr: true
    },
    packState: {
      activeTopicId: 'pack_math_quad',
      activeTab: 'explain', // 'explain' | 'flashcards' | 'practice'
      approvalStatus: 'approved', // 'approved' | 'draft' (preview gate for 待教师审核)
      readExplanations: {},
      flashcardIndex: 0,
      flashcardFlipped: false,
      flashcardStatus: {}, // id -> 'mastered' | 'review'
      practiceAnswers: {},
      practiceSubmitted: {}
    },
    retestState: {
      answers: {},
      submitted: false,
      result: null
    },
    localArchiveRecords: [], // Real client-computed records appended here
    teacherDispatches: [],   // Real local interactive dispatches on teacher mock roster
    teacherFeedbacks: [],    // Real local offline classroom feedback records
    teacherNotes: {}         // Real local teacher notes saved in browser
  };

  function loadState() {
    try {
      var raw = global.localStorage.getItem(STORAGE_KEY);
      if (!raw) return JSON.parse(JSON.stringify(defaultPersisted));
      var parsed = JSON.parse(raw);
      return deepMerge(JSON.parse(JSON.stringify(defaultPersisted)), parsed);
    } catch (_) {
      return JSON.parse(JSON.stringify(defaultPersisted));
    }
  }

  function deepMerge(target, src) {
    if (!src || typeof src !== 'object') return target;
    Object.keys(src).forEach(function (k) {
      if (src[k] && typeof src[k] === 'object' && !Array.isArray(src[k]) &&
          target[k] && typeof target[k] === 'object' && !Array.isArray(target[k])) {
        deepMerge(target[k], src[k]);
      } else {
        target[k] = src[k];
      }
    });
    return target;
  }

  function saveState(state) {
    try {
      // Avoid blowing localStorage quota with huge custom uploaded photos
      var clone = JSON.parse(JSON.stringify(state));
      if (clone.paperState && clone.paperState.imageDataUrl && clone.paperState.imageDataUrl.length > 450000) {
        clone.paperState.imageDataUrl = '';
        clone.paperState.imageName = (clone.paperState.imageName || '已上传图片') + '（刷新后需重选大图）';
      }
      global.localStorage.setItem(STORAGE_KEY, JSON.stringify(clone));
    } catch (_) {
      // Ignore storage quota errors in preview
    }
  }

  function resetAllState() {
    try {
      global.localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    return JSON.parse(JSON.stringify(defaultPersisted));
  }

  /* ---------- Real Client-side Diagnostic Calculations ---------- */
  function collectSubjectCatalogKps(subjectList) {
    var out = [];
    var cat = NS.MockData && NS.MockData.CATALOG;
    if (!cat || !cat.modules) return out;
    (subjectList || []).forEach(function (subKey) {
      var subMods = cat.modules[subKey] || {};
      Object.keys(subMods).forEach(function (mk) {
        var mod = subMods[mk];
        if (!mod || !mod.chapters) return;
        Object.keys(mod.chapters).forEach(function (ck) {
          var ch = mod.chapters[ck];
          (ch.kps || []).forEach(function (kp) {
            if (out.every(function (x) { return x.title !== kp || x.subject !== subKey; })) {
              out.push({ subject: subKey, title: kp, chapter: ch.name });
            }
          });
        });
      });
    });
    return out;
  }

  function computeQuizReport(questions, answersMap, allCatalogKps) {
    var modMap = {};
    var kpStats = {};
    var diffMap = {
      '基础': { got: 0, max: 0 },
      '中档': { got: 0, max: 0 },
      '压轴': { got: 0, max: 0 }
    };
    var totalGot = 0;
    var totalMax = 0;
    var details = [];
    var screenedSubjects = [];

    questions.forEach(function (q) {
      if (screenedSubjects.indexOf(q.subject) < 0) screenedSubjects.push(q.subject);
      var chosen = answersMap[q.id];
      var isCorrect = chosen === q.answer;
      var got = isCorrect ? q.maxScore : 0;
      totalGot += got;
      totalMax += q.maxScore;

      var key = q.subject + '|' + q.chapter;
      if (!modMap[key]) {
        modMap[key] = { subject: q.subject, chapter: q.chapter, got: 0, max: 0, kps: [] };
      }
      modMap[key].got += got;
      modMap[key].max += q.maxScore;
      if (modMap[key].kps.indexOf(q.kp) < 0) modMap[key].kps.push(q.kp);

      var kpKey = q.subject + '|' + q.kp;
      if (!kpStats[kpKey]) {
        kpStats[kpKey] = { id: q.id, subject: q.subject, title: q.kp, version: 1, answered: 0, correct: 0, got: 0, max: 0 };
      }
      kpStats[kpKey].answered += 1;
      if (isCorrect) kpStats[kpKey].correct += 1;
      kpStats[kpKey].got += got;
      kpStats[kpKey].max += q.maxScore;

      if (diffMap[q.diff]) {
        diffMap[q.diff].got += got;
        diffMap[q.diff].max += q.maxScore;
      }

      details.push({
        id: q.id,
        subject: q.subject,
        kp: q.kp,
        isCorrect: isCorrect,
        chosen: chosen,
        answer: q.answer,
        explain: q.explain
      });
    });

    var modules = Object.keys(modMap).map(function (k) {
      var m = modMap[k];
      return {
        subject: m.subject,
        name: m.chapter,
        kps: m.kps,
        got: m.got,
        max: m.max,
        lost: m.max - m.got,
        rate: m.max ? Math.round((m.got / m.max) * 100) : 0
      };
    }).sort(function (a, b) { return a.rate - b.rate; });

    var rateAll = totalMax ? Math.round((totalGot / totalMax) * 100) : 0;
    var weakKps = details.filter(function (d) { return !d.isCorrect; }).map(function (d) { return d.kp; });
    var coveredTopics = Object.keys(kpStats).map(function (k) {
      var item = kpStats[k];
      var rate = item.max ? Math.round((item.got / item.max) * 100) : 0;
      return {
        id: item.id,
        subject: item.subject,
        title: item.title,
        version: item.version,
        answered: item.answered,
        correct: item.correct,
        got: item.got,
        max: item.max,
        rate: rate,
        isZeroActual: item.answered > 0 && item.got === 0
      };
    });

    var catalogList = Array.isArray(allCatalogKps) && allCatalogKps.length
      ? allCatalogKps
      : collectSubjectCatalogKps(screenedSubjects);
    var uncoveredTopics = catalogList.filter(function (c) {
      return coveredTopics.every(function (t) { return t.title !== c.title || t.subject !== c.subject; });
    }).map(function (c) {
      return {
        subject: c.subject,
        title: c.title,
        status: 'uncovered',
        rate: null,
        label: '未覆盖 · 不补 0 分'
      };
    });

    var fullLen = (NS.MockData && NS.MockData.SCREENING_QUESTIONS) ? NS.MockData.SCREENING_QUESTIONS.length : questions.length;
    var isPartialScope = questions.length < fullLen;

    return {
      _isMock: false,
      sourceType: 'real-client-quiz',
      sourceLabel: '本地真实作答实时计算',
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      scope: {
        mode: 'selected_topics',
        isPartialScope: isPartialScope,
        subjects: screenedSubjects,
        notice: '仅覆盖本次实际作答知识点，未选或未测知识点标为「未覆盖」，绝不补 0 分',
        topics: coveredTopics
      },
      coveredTopics: coveredTopics,
      uncoveredTopics: uncoveredTopics,
      totalGot: totalGot,
      totalMax: totalMax,
      rateAll: rateAll,
      weighted: true,
      diffRates: {
        '基础': diffMap['基础'].max ? Math.round((diffMap['基础'].got / diffMap['基础'].max) * 100) : null,
        '中档': diffMap['中档'].max ? Math.round((diffMap['中档'].got / diffMap['中档'].max) * 100) : null,
        '压轴': diffMap['压轴'].max ? Math.round((diffMap['压轴'].got / diffMap['压轴'].max) * 100) : null
      },
      modules: modules,
      weakKps: weakKps,
      details: details
    };
  }

  function checkRetestComparability(screeningReport, retestQuestions) {
    if (!screeningReport) {
      return {
        comparable: false,
        reason: 'NO_BASELINE',
        notice: '尚无初筛基线记录，本次复测仅记录实际得分率，不计算提分变化率。'
      };
    }
    if (screeningReport.sourceType === 'real-paper-human-reviewed') {
      return {
        comparable: false,
        reason: 'PAPER_BASELINE_DIFFERENT_MODE',
        notice: '初筛为纸卷人工复核（manual_paper_rows），与在线复测题型及口径不同，按规范不折算提分率、不画前后对比柱状图。'
      };
    }
    var scope = screeningReport.scope || {};
    var coveredSubs = scope.subjects || [];
    var rqs = retestQuestions || [];
    var retestSubs = [];
    rqs.forEach(function (q) {
      if (retestSubs.indexOf(q.subject) < 0) retestSubs.push(q.subject);
    });
    var missingRetestSub = retestSubs.some(function (sub) {
      return coveredSubs.length > 0 && coveredSubs.indexOf(sub) < 0;
    });
    if (scope.isPartialScope || missingRetestSub) {
      var topicCount = Array.isArray(scope.topics) ? scope.topics.length : 0;
      return {
        comparable: false,
        reason: 'SCOPE_MISMATCH',
        notice: '初筛为局部专项范围（仅覆盖 ' + topicCount + ' 个知识点），与复测题目范围不一致，不直接相减宣称能力提升率。'
      };
    }
    return {
      comparable: true,
      reason: 'COMPARABLE_SCOPE',
      notice: '基于同口径示例题作答对比（仅反映已测知识点，未覆盖点不补 0 分）。'
    };
  }

  function judgeRatio(judge) {
    if (judge === 3) return 1;
    if (judge === 2) return 0.72;
    if (judge === 1) return 0.35;
    if (judge === 0) return 0;
    return null;
  }

  function computePaperReport(rows, examName) {
    var allWeighted = rows.every(function (r) {
      return typeof r.maxScore === 'number' && isFinite(r.maxScore) && r.maxScore > 0;
    });

    var modMap = {};
    var diffMap = {
      '基础': { got: 0, max: 0 },
      '中档': { got: 0, max: 0 },
      '压轴': { got: 0, max: 0 },
      '待确认': { got: 0, max: 0 }
    };
    var totalGot = 0;
    var totalMax = 0;
    var weakKps = [];

    rows.forEach(function (r) {
      var unitMax = allWeighted ? r.maxScore : 3;
      var got = 0;
      if (allWeighted && typeof r.actualScore === 'number' && isFinite(r.actualScore)) {
        got = Math.max(0, Math.min(unitMax, r.actualScore));
      } else {
        var ratio = judgeRatio(r.judge);
        got = ratio == null ? 0 : Math.round(unitMax * ratio * 100) / 100;
      }

      totalGot += got;
      totalMax += unitMax;

      var sub = r.subject || 'math';
      var chap = r.chapter || '未分类模块';
      var key = sub + '|' + chap;
      if (!modMap[key]) modMap[key] = { subject: sub, chapter: chap, kps: [], got: 0, max: 0 };
      modMap[key].got += got;
      modMap[key].max += unitMax;
      if (r.kp && modMap[key].kps.indexOf(r.kp) < 0) modMap[key].kps.push(r.kp);

      var df = diffMap[r.diff] ? r.diff : '待确认';
      diffMap[df].got += got;
      diffMap[df].max += unitMax;

      if (unitMax > 0 && got / unitMax < 0.8 && r.kp && weakKps.indexOf(r.kp) < 0) {
        weakKps.push(r.kp);
      }
    });

    var modules = Object.keys(modMap).map(function (k) {
      var m = modMap[k];
      return {
        subject: m.subject,
        name: m.chapter,
        kps: m.kps,
        got: Math.round(m.got * 100) / 100,
        max: Math.round(m.max * 100) / 100,
        lost: Math.round((m.max - m.got) * 100) / 100,
        rate: m.max ? Math.round((m.got / m.max) * 100) : 0
      };
    }).sort(function (a, b) { return a.rate - b.rate; });

    var rateAll = totalMax ? Math.round((totalGot / totalMax) * 100) : 0;

    return {
      _isMock: false,
      sourceType: 'real-paper-human-reviewed',
      sourceLabel: '人工复核试卷逐题计算（' + (examName || '试卷分析') + '）',
      createdAt: new Date().toLocaleString('zh-CN', { hour12: false }),
      scope: {
        mode: 'manual_paper_rows',
        notice: '仅统计本次已人工确认的卷面题目，不等同系统在线选择题成绩',
        topics: rows.map(function (r) { return { id: r.uid || r.no, subject: r.subject || 'math', title: r.kp || '待映射知识点', version: null }; })
      },
      totalGot: Math.round(totalGot * 100) / 100,
      totalMax: Math.round(totalMax * 100) / 100,
      rateAll: rateAll,
      weighted: allWeighted,
      diffRates: {
        '基础': diffMap['基础'].max ? Math.round((diffMap['基础'].got / diffMap['基础'].max) * 100) : null,
        '中档': diffMap['中档'].max ? Math.round((diffMap['中档'].got / diffMap['中档'].max) * 100) : null,
        '压轴': diffMap['压轴'].max ? Math.round((diffMap['压轴'].got / diffMap['压轴'].max) * 100) : null
      },
      modules: modules,
      weakKps: weakKps,
      details: []
    };
  }

  /* ---------- Mock OCR Simulation ---------- */
  function simulateMockPaperOcr(kind, shouldFail) {
    return new Promise(function (resolve, reject) {
      setTimeout(function () {
        if (shouldFail) {
          reject(new Error('模拟识别超时或图片模糊（Mock 失败演示）：未生成结构表，请重新拍摄清晰单页或改用人工建表。'));
          return;
        }
        var tpl = NS.MockData.MOCK_PAPER_OCR[kind === 'english' ? 'english' : 'math'];
        resolve(JSON.parse(JSON.stringify(tpl)));
      }, 650);
    });
  }

  /* ---------- Pack Completion Calculation (Real Client State) ---------- */
  function calcPackCompletion(packState) {
    var topics = NS.MockData.MASTERY_PACK.topics;
    var expTotal = 0, expDone = 0;
    var cardTotal = 0, cardMastered = 0;
    var pracTotal = 0, pracDone = 0, pracCorrect = 0;

    topics.forEach(function (t) {
      t.explanations.forEach(function (_, idx) {
        expTotal++;
        if (packState.readExplanations[t.id + '_' + idx]) expDone++;
      });
      t.flashcards.forEach(function (c) {
        cardTotal++;
        if (packState.flashcardStatus[c.id] === 'mastered') cardMastered++;
      });
      t.practices.forEach(function (p) {
        pracTotal++;
        if (packState.practiceSubmitted[t.id]) {
          pracDone++;
          if (packState.practiceAnswers[p.id] === p.answer) pracCorrect++;
        }
      });
    });

    var totalUnits = expTotal + cardTotal + pracTotal;
    var doneUnits = expDone + cardMastered + pracDone;
    var pct = totalUnits ? Math.round((doneUnits / totalUnits) * 100) : 0;

    return {
      expDone: expDone, expTotal: expTotal,
      cardMastered: cardMastered, cardTotal: cardTotal,
      pracDone: pracDone, pracTotal: pracTotal, pracCorrect: pracCorrect,
      overallPct: pct
    };
  }

  /* ---------- Real Same-Origin Session Probe (v1.4 Contract Readiness) ---------- */
  function probeRealSession() {
    if (typeof global.fetch !== 'function' || global.location.protocol === 'file:') {
      return Promise.resolve({ connected: false, reason: 'STANDALONE_PREVIEW', actorId: null });
    }
    return global.fetch('/api/v1/auth/session', {
      method: 'GET',
      credentials: 'same-origin'
    }).then(function (resp) {
      var actorId = resp.headers ? resp.headers.get('X-Actor-Id') : null;
      if (!resp.ok) {
        return { connected: false, status: resp.status, reason: resp.status === 401 ? 'UNAUTHENTICATED' : 'API_UNAVAILABLE', actorId: actorId };
      }
      return resp.json().then(function (body) {
        return { connected: true, data: body && body.data, actorId: actorId };
      });
    }).catch(function () {
      return { connected: false, reason: 'SAME_ORIGIN_API_UNREACHABLE', actorId: null };
    });
  }

  NS.DataService = {
    loadState: loadState,
    saveState: saveState,
    resetAllState: resetAllState,
    collectSubjectCatalogKps: collectSubjectCatalogKps,
    computeQuizReport: computeQuizReport,
    checkRetestComparability: checkRetestComparability,
    computePaperReport: computePaperReport,
    simulateMockPaperOcr: simulateMockPaperOcr,
    calcPackCompletion: calcPackCompletion,
    probeRealSession: probeRealSession
  };
})(window);
